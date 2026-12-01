/**
 * @file 从原图应用裁剪、旋转、色彩与布局，返回渲染位图而不写入服务端。
 */
import { filters, photoBox, type PhotoSettings } from './photoModel';
// Pixels stay off the UI thread. Previews and exports share the same pipeline.
self.onmessage = async (
  event: MessageEvent<{
    id: number;
    bitmap: ImageBitmap;
    settings: PhotoSettings;
    limit: number;
  }>,
) => {
  const { id, bitmap, settings: s, limit } = event.data;
  try {
    const ratio = Math.min(1, limit / Math.max(s.width, s.height));
    const width = Math.max(1, Math.round(s.width * ratio)),
      height = Math.max(1, Math.round(s.height * ratio));
    const out = new OffscreenCanvas(width, height),
      ctx = out.getContext('2d', {
        willReadFrequently: true,
      }) as OffscreenCanvasRenderingContext2D;
    const crop = s.crop,
      sw = bitmap.width * crop.w,
      sh = bitmap.height * crop.h;
    const angle = (s.angle * Math.PI) / 180;
    const rw = Math.abs(sw * Math.cos(angle)) + Math.abs(sh * Math.sin(angle));
    const rh = Math.abs(sw * Math.sin(angle)) + Math.abs(sh * Math.cos(angle));
    const box = photoBox(s);
    ctx.save();
    ctx.translate((box.x + box.w / 2) * ratio, (box.y + box.h / 2) * ratio);
    if (s.layout === 'full' || s.layout === 'magazine')
      ctx.scale((box.w * ratio) / rw, (box.h * ratio) / rh);
    else {
      const fit = Math.min(box.w / rw, box.h / rh) * ratio;
      ctx.scale(fit, fit);
    }
    ctx.rotate(angle);
    ctx.scale(s.flipX ? -1 : 1, s.flipY ? -1 : 1);
    ctx.drawImage(
      bitmap,
      bitmap.width * crop.x,
      bitmap.height * crop.y,
      sw,
      sh,
      -sw / 2,
      -sh / 2,
      sw,
      sh,
    );
    ctx.restore();
    const pixels = ctx.getImageData(0, 0, width, height),
      d = pixels.data;
    const f = filters.find((f) => f.id === s.filter) || filters[0],
      mix = s.strength / 100;
    const sat = Math.max(0, 1 + (s.saturation + f.saturation * mix) / 100);
    const contrast = Math.max(0, 1 + (s.contrast + f.contrast * mix) / 100);
    const light = (s.brightness + f.brightness * mix) * 1.25;
    const temp = (s.temperature + f.temperature * mix) * 0.45,
      tint = (s.tint + f.tint * mix) * 0.35;
    const overlay = [1, 3, 5].map((i) =>
      parseInt(s.overlay.slice(i, i + 2), 16),
    );
    const alpha = s.overlayStrength / 100;
    for (let i = 0; i < d.length; i += 4) {
      const lum = d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722;
      for (let c = 0; c < 3; c++) {
        const v =
          (lum + (d[i + c] - lum) * sat - 128) * contrast +
          128 +
          light +
          (c === 0 ? temp + tint / 2 : c === 1 ? -tint : -temp + tint / 2);
        d[i + c] = v * (1 - alpha) + overlay[c] * alpha;
      }
    }
    if (s.clarity !== 0) {
      const original = new Uint8ClampedArray(d),
        amount = s.clarity / 100;
      for (let y = 1; y < height - 1; y++)
        for (let x = 1; x < width - 1; x++) {
          const i = (y * width + x) * 4;
          for (let c = 0; c < 3; c++) {
            const avg =
              (original[i - 4 + c] +
                original[i + 4 + c] +
                original[i - width * 4 + c] +
                original[i + width * 4 + c]) /
              4;
            d[i + c] = original[i + c] + (original[i + c] - avg) * amount * 2;
          }
        }
    }
    ctx.putImageData(pixels, 0, 0);
    if (s.background) {
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = s.background;
      ctx.fillRect(0, 0, width, height);
    }
    const result = out.transferToImageBitmap();
    self.postMessage({ id, bitmap: result }, { transfer: [result] });
  } catch (e) {
    self.postMessage({ id, error: (e as Error).message });
  } finally {
    bitmap.close();
  }
};
