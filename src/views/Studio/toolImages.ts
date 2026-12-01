/**
 * @file 图片工具共用的解码、Canvas 转 Blob 和下载函数，调用方负责图片处理流程。
 */
import { checkSize } from './designDocument';
/** 解码并校验图片；返回的 ImageBitmap 由调用方在使用完后 close，避免累积位图内存。 */
export async function decodeImage(file: File) {
  if (
    !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
    file.size > 20 * 1024 * 1024
  )
    throw new Error('请选择 20 MB 以内的 PNG、JPG 或 WebP 图片');
  const image = await createImageBitmap(file);
  try {
    checkSize(image.width, image.height);
  } catch (e) {
    image.close();
    throw e;
  }
  return image;
}
/** 将画布编码为 Blob，quality 为 0—1；toBlob 返回 null 时以异常通知调用方。 */
export function canvasBlob(
  canvas: HTMLCanvasElement,
  type = 'image/png',
  quality = 0.9,
): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('图片导出失败'))),
      type,
      quality,
    ),
  );
}
/** 发起浏览器下载后延迟释放临时 URL，避免立即释放导致下载尚未读取到数据。 */
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
