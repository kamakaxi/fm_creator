import { PROXY_URL } from "../data/constants.js";

export const uploadImageToCloudflare = async (blob, filename = "image.png") => {
  const formData = new FormData();
  formData.append("file", blob, filename);

  const response = await fetch(`${PROXY_URL}/upload`, {
    method: "POST",
    body: formData
  });

  if (!response.ok) throw new Error("Failed to upload image");
  const result = await response.json();
  return result.url;
};