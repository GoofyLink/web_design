import { checkSize } from "./designDocument";
export async function decodeImage(file: File) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 20 * 1024 * 1024
  )
    throw new Error("请选择 20 MB 以内的 PNG、JPG 或 WebP 图片");
  const image = await createImageBitmap(file);
  try {
    checkSize(image.width, image.height);
  } catch (e) {
    image.close();
    throw e;
  }
  return image;
}
export function canvasBlob(
  canvas: HTMLCanvasElement,
  type = "image/png",
  quality = 0.9
): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("图片导出失败"))),
      type,
      quality
    )
  );
}
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
