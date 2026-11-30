// cloudflare-worker.js
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const allowedOrigin = env.ALLOWED_ORIGIN || url.origin;

    const corsHeaders = {
      "Access-Control-Allow-Origin": origin === allowedOrigin ? origin : allowedOrigin,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Vary": "Origin"
    };

    const jsonResponse = (body, status = 200, extraHeaders = {}) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { ...corsHeaders, "Content-Type": "application/json", ...extraHeaders }
      });

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // Block cross-origin API calls from unauthorized domains
    if (
      origin &&
      origin !== allowedOrigin &&
      (url.pathname.startsWith("/api") || url.pathname === "/upload")
    ) {
      return jsonResponse({ error: "Forbidden origin" }, 403);
    }

    // Require client-provided Bearer token (no server key fallback)
    const getClientApiKey = () => {
      const authHeader = request.headers.get("Authorization");
      if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
      const token = authHeader.slice(7).trim();
      return token || null;
    };

    // POST /upload - Cloudflare Images foreground cutout for regen faces
    if (url.pathname === "/upload" && request.method === "POST") {
      if (!env.CF_IMAGES_ACCOUNT_ID || !env.CF_IMAGES_API_TOKEN) {
        return jsonResponse({ error: "Cloudflare Images not configured" }, 500);
      }

      try {
        const formData = await request.formData();
        const imageFile = formData.get("file");
        if (!imageFile || typeof imageFile === "string") {
          return jsonResponse({ error: "No file provided" }, 400);
        }

        const imageBlob = new File(
          [await imageFile.arrayBuffer()],
          imageFile.name || "image.png",
          { type: imageFile.type || "image/png" }
        );

        const uploadFormData = new FormData();
        uploadFormData.append("file", imageBlob);

        const uploadUrl = `https://api.cloudflare.com/client/v4/accounts/${env.CF_IMAGES_ACCOUNT_ID}/images/v1`;
        const uploadResponse = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Authorization": `Bearer ${env.CF_IMAGES_API_TOKEN}` },
          body: uploadFormData
        });

        const uploadResult = await uploadResponse.json();
        if (!uploadResult.success) {
          console.error("Cloudflare Images upload failed:", uploadResult);
          return jsonResponse({
            error: "Upload failed",
            details: uploadResult.errors || uploadResult.messages
          }, 500);
        }

        const baseUrl = uploadResult.result.variants[0].split("/public")[0];
        const customUrl = `${baseUrl}/segment=foreground,width=512,format=png`;

        return jsonResponse({
          success: true,
          id: uploadResult.result.id,
          url: customUrl,
          variants: uploadResult.result.variants
        });
      } catch (error) {
        console.error("Upload error:", error);
        return jsonResponse({ error: "Upload error", message: error.message }, 500);
      }
    }

    // GET /api - Pollinations image generation proxy (requires client Bearer token)
    if (url.pathname === "/api" && url.searchParams.has("prompt") && request.method === "GET") {
      const apiKey = getClientApiKey();
      if (!apiKey) {
        return new Response("Unauthorized: Please connect your Pollinations account", {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "text/plain" }
        });
      }

      const prompt = (url.searchParams.get("prompt") || "").trim();
      if (!prompt) {
        return new Response("Missing prompt parameter", {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "text/plain" }
        });
      }

      const params = new URLSearchParams({
        model: url.searchParams.get("model") || "flux",
        width: url.searchParams.get("width") || "1024",
        height: url.searchParams.get("height") || "1024",
        nologo: url.searchParams.get("nologo") || "true",
        enhance: url.searchParams.get("enhance") || "true",
        quality: url.searchParams.get("quality") || "hd",
        safe: url.searchParams.get("safe") || "false"
      });

      const seed = url.searchParams.get("seed");
      const negativePrompt = url.searchParams.get("negative_prompt");
      if (seed) params.set("seed", seed);
      if (negativePrompt) params.set("negative_prompt", negativePrompt);

      const pollinationsUrl = `https://gen.pollinations.ai/image/${encodeURIComponent(prompt)}?${params.toString()}`;

      try {
        const response = await fetch(pollinationsUrl, {
          headers: { "Authorization": `Bearer ${apiKey}` }
        });

        if (!response.ok) {
          return new Response(`Pollinations Error: ${response.status}`, {
            status: response.status,
            headers: { ...corsHeaders, "Content-Type": "text/plain" }
          });
        }

        const imageArrayBuffer = await response.arrayBuffer();
        return new Response(imageArrayBuffer, {
          headers: {
            ...corsHeaders,
            "Content-Type": response.headers.get("Content-Type") || "image/png",
            "Cache-Control": "private, max-age=3600"
          }
        });
      } catch (error) {
        return new Response(`Worker Error: ${error.message}`, {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "text/plain" }
        });
      }
    }

    return env.ASSETS.fetch(request);
  }
};