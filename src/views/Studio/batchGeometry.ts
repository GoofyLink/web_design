/**
 * @file 计算批量图片的目标尺寸、裁剪和留边参数，并限制输出像素规模。
 */

/** 批量尺寸策略，区分边长限制、固定尺寸、比例缩放和原尺寸。 */
export type SizeMode =
  | 'original'
  | 'longest'
  | 'width'
  | 'height'
  | 'percent'
  | 'contain'
  | 'cover'
  | 'stretch';
/** 批量编码格式标识，实际能力取决于浏览器或加载的编码器。 */
export type OutputFormat = 'jpg' | 'png' | 'webp' | 'avif' | 'bmp' | 'tiff';
/** 批量任务统一参数；尺寸为像素，质量与布局策略由 Worker 解释。 */
export interface BatchOptions {
  mode: SizeMode;
  width: number;
  height: number;
  percent: number;
  upscale: boolean;
  format: OutputFormat;
  quality: number;
  background: string;
  transparent: boolean;
}
/** 输入与输出共用像素上限，避免超大位图导致浏览器内存压力。 */
export function checkDimensions(w: number, h: number) {
  if (
    ![w, h].every((n) => Number.isInteger(n) && n > 0 && n <= 8192) ||
    w * h > 40_000_000
  )
    throw Error('图片宽高须为 1–8192 像素，总像素不超过 4000 万');
}
/**
 * 返回输出画布 width/height、图片绘制尺寸 dw/dh 和居中偏移 x/y，单位均为像素。
 * contain 留边，cover 允许负偏移以居中裁切，stretch 独立拉伸两边。
 * upscale 仅限制等比缩放；固定画布仍保留指定大小，stretch 不使用等比限制。
 */
export function geometry(w: number, h: number, o: BatchOptions) {
  checkDimensions(w, h);
  let scale = 1;
  if (o.mode === 'longest') scale = o.width / Math.max(w, h);
  if (o.mode === 'width') scale = o.width / w;
  if (o.mode === 'height') scale = o.height / h;
  if (o.mode === 'percent') {
    if (!Number.isFinite(o.percent) || o.percent < 1 || o.percent > 400)
      throw Error('缩放比例须为 1–400%');
    scale = o.percent / 100;
  }
  const fixed = ['contain', 'cover', 'stretch'].includes(o.mode);
  if (fixed) checkDimensions(o.width, o.height);
  if (o.mode === 'contain') scale = Math.min(o.width / w, o.height / h);
  if (o.mode === 'cover') scale = Math.max(o.width / w, o.height / h);
  if (!o.upscale) scale = Math.min(scale, 1);
  const dw =
    o.mode === 'stretch' ? o.width : Math.max(1, Math.round(w * scale));
  const dh =
    o.mode === 'stretch' ? o.height : Math.max(1, Math.round(h * scale));
  const width = fixed ? o.width : dw,
    height = fixed ? o.height : dh;
  checkDimensions(width, height);
  return { width, height, dw, dh, x: (width - dw) / 2, y: (height - dh) / 2 };
}
