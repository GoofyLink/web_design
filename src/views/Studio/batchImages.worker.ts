/**
 * @file 在 Worker 内解码、缩放和编码单个批量任务，使用消息 ID 关联返回结果。
 */
import * as UTIF from 'utif';
import factory from '@jsquash/avif/codec/enc/avif_enc.js';
import wasmUrl from '@jsquash/avif/codec/enc/avif_enc.wasm?url';
import { defaultOptions } from '@jsquash/avif/meta.js';
import { geometry, checkDimensions, type BatchOptions } from './batchGeometry';

/** 编码 24 位 BMP：像素按 BGR 顺序、行从底部开始，并对齐到四字节边界。 */
function bmp(data: ImageData) {
  const { width: w, height: h } = data,
    stride = (w * 3 + 3) & ~3;
  const buffer = new ArrayBuffer(54 + stride * h),
    v = new DataView(buffer),
    bytes = new Uint8Array(buffer);
  v.setUint16(0, 0x4d42, true);
  v.setUint32(2, buffer.byteLength, true);
  v.setUint32(10, 54, true);
  v.setUint32(14, 40, true);
  v.setInt32(18, w, true);
  v.setInt32(22, h, true);
  v.setUint16(26, 1, true);
  v.setUint16(28, 24, true);
  v.setUint32(34, stride * h, true);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const src = (y * w + x) * 4,
        dst = 54 + (h - 1 - y) * stride + x * 3;
      bytes[dst] = data.data[src + 2];
      bytes[dst + 1] = data.data[src + 1];
      bytes[dst + 2] = data.data[src];
    }
  return new Blob([buffer], { type: 'image/bmp' });
}
self.onmessage = async (
  event: MessageEvent<{ file: File; options: BatchOptions }>,
) => {
  let bitmap: ImageBitmap | undefined;
  try {
    const { file, options: o } = event.data;
    if (file.size > 20 * 1024 * 1024) throw Error('单张图片不能超过 20 MB');
    if (!/\.(png|jpe?g|webp|avif|bmp|tiff?|gif)$/i.test(file.name))
      throw Error('不支持此文件格式；PSD 请使用创建设计中的 PSD 导入');
    if (/\.tiff?$/i.test(file.name)) {
      const buffer = await file.arrayBuffer(),
        page = UTIF.decode(buffer)[0];
      if (!page) throw Error('TIFF 中没有图片');
      const w = Number((page.t256 as number[])?.[0]),
        h = Number((page.t257 as number[])?.[0]);
      checkDimensions(w, h);
      if (page.t274 && Number((page.t274 as number[])[0]) !== 1)
        throw Error('请先将 TIFF 方向转为正常方向再导入');
      UTIF.decodeImage(buffer, page);
      bitmap = await createImageBitmap(
        new ImageData(new Uint8ClampedArray(UTIF.toRGBA8(page)), w, h),
      );
    } else bitmap = await createImageBitmap(file);
    const g = geometry(bitmap.width, bitmap.height, o);
    const canvas = new OffscreenCanvas(g.width, g.height) as OffscreenCanvas & {
      convertToBlob(o: { type: string; quality: number }): Promise<Blob>;
    };
    const ctx = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D;
    if (!ctx) throw Error('请使用新版 Chrome 或 Edge 浏览器');
    if (!o.transparent || o.format === 'jpg' || o.format === 'bmp') {
      ctx.fillStyle = /^#[0-9a-f]{6}$/i.test(o.background)
        ? o.background
        : '#ffffff';
      ctx.fillRect(0, 0, g.width, g.height);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, g.x, g.y, g.dw, g.dh);
    let blob: Blob;
    if (o.format === 'avif') {
      // Explicit single-thread module: works without cross-origin isolation headers.
      const codec = await factory({ locateFile: () => wasmUrl });
      const data = ctx.getImageData(0, 0, g.width, g.height);
      const encoded = codec.encode(data.data, g.width, g.height, {
        ...defaultOptions,
        quality: o.quality,
        speed: 8,
      });
      if (!encoded) throw Error('AVIF 编码失败');
      blob = new Blob([encoded], { type: 'image/avif' });
    } else if (o.format === 'bmp' || o.format === 'tiff') {
      const data = ctx.getImageData(0, 0, g.width, g.height);
      blob =
        o.format === 'bmp'
          ? bmp(data)
          : new Blob(
              [
                UTIF.encodeImage(
                  new Uint8Array(data.data.buffer),
                  g.width,
                  g.height,
                ),
              ],
              { type: 'image/tiff' },
            );
    } else {
      const mime = o.format === 'jpg' ? 'image/jpeg' : `image/${o.format}`;
      blob = await canvas.convertToBlob({
        type: mime,
        quality: o.quality / 100,
      });
      if (blob.type !== mime) throw Error('浏览器不支持该输出格式，请更换格式');
    }
    self.postMessage({
      blob,
      width: g.width,
      height: g.height,
      originalWidth: bitmap.width,
      originalHeight: bitmap.height,
    });
  } catch (e) {
    self.postMessage({
      error: e instanceof Error ? e.message : '图片解码失败',
    });
  } finally {
    bitmap?.close();
  }
};
