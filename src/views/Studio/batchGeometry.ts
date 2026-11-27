export type SizeMode =
  | "original"
  | "longest"
  | "width"
  | "height"
  | "percent"
  | "contain"
  | "cover"
  | "stretch";
export type OutputFormat = "jpg" | "png" | "webp" | "avif" | "bmp" | "tiff";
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
export function checkDimensions(w: number, h: number) {
  if (
    ![w, h].every((n) => Number.isInteger(n) && n > 0 && n <= 8192) ||
    w * h > 40_000_000
  )
    throw Error("图片宽高须为 1–8192 像素，总像素不超过 4000 万");
}
export function geometry(w: number, h: number, o: BatchOptions) {
  checkDimensions(w, h);
  let scale = 1;
  if (o.mode === "longest") scale = o.width / Math.max(w, h);
  if (o.mode === "width") scale = o.width / w;
  if (o.mode === "height") scale = o.height / h;
  if (o.mode === "percent") {
    if (!Number.isFinite(o.percent) || o.percent < 1 || o.percent > 400)
      throw Error("缩放比例须为 1–400%");
    scale = o.percent / 100;
  }
  const fixed = ["contain", "cover", "stretch"].includes(o.mode);
  if (fixed) checkDimensions(o.width, o.height);
  if (o.mode === "contain") scale = Math.min(o.width / w, o.height / h);
  if (o.mode === "cover") scale = Math.max(o.width / w, o.height / h);
  if (!o.upscale) scale = Math.min(scale, 1);
  const dw =
    o.mode === "stretch" ? o.width : Math.max(1, Math.round(w * scale));
  const dh =
    o.mode === "stretch" ? o.height : Math.max(1, Math.round(h * scale));
  const width = fixed ? o.width : dw,
    height = fixed ? o.height : dh;
  checkDimensions(width, height);
  return { width, height, dw, dh, x: (width - dw) / 2, y: (height - dh) / 2 };
}
