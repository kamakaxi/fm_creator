import { removeBackground } from "@imgly/background-removal";

const resizePngBlob = (blob, size = 512) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(blob);

    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      canvas.toBlob(
        (resized) => (resized ? resolve(resized) : reject(new Error("Canvas export failed"))),
        "image/png"
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to decode transparent image"));
    };

    img.src = url;
  });

export const makeTransparentPortrait = async (sourceBlob) => {
  const cutoutBlob = await removeBackground(sourceBlob, {
    output: { format: "image/png" }
  });
  return resizePngBlob(cutoutBlob, 512);
};