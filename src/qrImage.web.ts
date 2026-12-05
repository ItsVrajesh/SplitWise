import jsQR from "jsqr";
export async function imageCodes(uri: string) {
  const image = new Image();
  image.src = uri;
  await image.decode();
  const scale = Math.min(1, 2048 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Cannot read image");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const result = jsQR(
    ctx.getImageData(0, 0, canvas.width, canvas.height).data,
    canvas.width,
    canvas.height,
  );
  return result ? [result.data] : [];
}
