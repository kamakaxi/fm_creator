// cloudflare-worker.js
const ALLOWED_LOGO_HOSTS = new Set(["assets.football-logos.cc", "flagcdn.com"]);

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

    // GET /api/logo?url=... - Edge + browser cached logo proxy
    if (url.pathname === "/api/logo" && request.method === "GET") {
      const target = url.searchParams.get("url");
      if (!target) {
        return new Response("Missing url parameter", { status: 400 });
      }

      let parsedTarget;
      try {
        parsedTarget = new URL(target);
      } catch {
        return new Response("Invalid url", { status: 400 });
      }

      if (parsedTarget.protocol !== "https:" || !ALLOWED_LOGO_HOSTS.has(parsedTarget.hostname)) {
        return new Response("Host not allowed", { status: 403 });
      }

      const cache = caches.default;
      const cacheKey = new Request(url.toString(), { method: "GET" });
      const cached = await cache.match(cacheKey);
      if (cached) {
        return cached;
      }

      try {
        const upstream = await fetch(parsedTarget.toString(), {
          cf: { cacheTtl: 2592000, cacheEverything: true }
        });

        if (!upstream.ok) {
          return new Response("Logo not found", {
            status: upstream.status,
            headers: { "Cache-Control": "public, max-age=3600" }
          });
        }

        const response = new Response(upstream.body, {
          status: 200,
          headers: {
            "Content-Type": upstream.headers.get("Content-Type") || "image/png",
            "Cache-Control": "public, max-age=2592000, immutable",
            "Access-Control-Allow-Origin": "*"
          }
        });

        ctx.waitUntil(cache.put(cacheKey, response.clone()));
        return response;
      } catch {
        return new Response("Logo fetch failed", { status: 502 });
      }
    }

    // GET /api/search - FM27 D1 database search
    if (url.pathname === "/api/search" && request.method === "GET") {
      const type = (url.searchParams.get("type") || "players").toLowerCase();
      const q = (url.searchParams.get("q") || "").trim();

      if (q.length < 2) {
        return jsonResponse([]);
      }

      try {
        if (type === "players") {
          const cleanQ = q.replace(/["*^():-]/g, " ").trim();
          if (!cleanQ) return jsonResponse([]);

          const ftsQuery = cleanQ
            .split(/\s+/)
            .map((term) => `"${term}"*`)
            .join(" ");

          const { results } = await env.fm27_db
            .prepare(`
              SELECT p.id, p.name, p.club_id, p.club, p.nation_id, p.nation, p.positions
              FROM players_fts f
              JOIN players p ON p.rowid = f.rowid
              WHERE players_fts MATCH ?
              ORDER BY rank
              LIMIT 25
            `)
            .bind(ftsQuery)
            .all();

          return jsonResponse(results, 200, { "Cache-Control": "public, max-age=3600" });
        }

        if (type === "staff") {
          const cleanQ = q.replace(/["*^():-]/g, " ").trim();
          if (!cleanQ) return jsonResponse([]);

          const ftsQuery = cleanQ
            .split(/\s+/)
            .map((term) => `"${term}"*`)
            .join(" ");

          const { results } = await env.fm27_db
            .prepare(`
              SELECT s.id, s.name, s.club_id, s.club, s.nation_id, s.nation, s.job
              FROM staff_fts f
              JOIN staff s ON s.rowid = f.rowid
              WHERE staff_fts MATCH ?
              ORDER BY rank
              LIMIT 25
            `)
            .bind(ftsQuery)
            .all();

          return jsonResponse(results, 200, { "Cache-Control": "public, max-age=3600" });
        }

        const allowedTables = {
          clubs: "clubs",
          competitions: "competitions",
          nations: "nations",
          stadiums: "stadiums"
        };
        const table = allowedTables[type];
        if (!table) {
          return jsonResponse({ error: "Invalid search type" }, 400);
        }

        if (type === "clubs") {
          const { results } = await env.fm27_db
            .prepare(`
              SELECT * FROM clubs
              WHERE name LIKE ? OR longName LIKE ?
              ORDER BY CASE WHEN name LIKE ? THEN 0 ELSE 1 END, name, CAST(id AS INTEGER) ASC
              LIMIT 25
            `)
            .bind(`%${q}%`, `%${q}%`, `${q}%`)
            .all();

          return jsonResponse(results, 200, { "Cache-Control": "public, max-age=3600" });
        }

        const { results } = await env.fm27_db
          .prepare(`SELECT * FROM ${table} WHERE name LIKE ? ORDER BY name, CAST(id AS INTEGER) ASC LIMIT 25`)
          .bind(`%${q}%`)
          .all();

        return jsonResponse(results, 200, { "Cache-Control": "public, max-age=3600" });
      } catch (error) {
        return jsonResponse({ error: `Database Error: ${error.message}` }, 500);
      }
    }

    // Require client-provided Bearer token (no server key fallback)
    const getClientApiKey = () => {
      const authHeader = request.headers.get("Authorization");
      if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
      const token = authHeader.slice(7).trim();
      return token || null;
    };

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