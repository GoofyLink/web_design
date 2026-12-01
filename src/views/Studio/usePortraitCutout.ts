/**
 * @file 管理单张图片的自动蒙版、手动擦除恢复、历史记录和透明背景导出。
 */
import { computed, onBeforeUnmount, shallowRef, watch } from 'vue';
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router';
import { canvasBlob, decodeImage, downloadBlob } from './toolImages';

/**
 * 在独立蒙版上擦除、恢复和撤销，原图不直接改写。
 * 预览通过 destination-in 合成透明度，羽化和背景在显示/导出时应用。
 */
export function usePortraitCutout() {
  const canvas = shallowRef<HTMLCanvasElement>(),
    loaded = shallowRef(false),
    busy = shallowRef(false);
  const error = shallowRef(''),
    status = shallowRef(''),
    brush = shallowRef(40),
    hardness = shallowRef(75);
  const tool = shallowRef<'erase' | 'restore'>('erase'),
    view = shallowRef<'result' | 'original'>('result');
  const background = shallowRef('transparent'),
    zoom = shallowRef(100),
    feather = shallowRef(0);
  const dimensions = shallowRef(''),
    name = shallowRef('图片'),
    dirty = shallowRef(false),
    drawing = shallowRef(false);
  const historyIndex = shallowRef(0),
    historyLength = shallowRef(0);
  const canUndo = computed(() => historyIndex.value > 0),
    canRedo = computed(() => historyIndex.value < historyLength.value - 1);
  const cursor = shallowRef<{ x: number; y: number; size: number }>();
  let original: ImageBitmap | undefined,
    image: HTMLCanvasElement | undefined,
    mask: HTMLCanvasElement | undefined;
  let snapshots: Uint8Array[] = [],
    previous: { x: number; y: number } | undefined,
    disposed = false,
    frame = 0;
  /** 读取蒙版的二维上下文，开启频繁像素读取提示以适配历史快照操作。 */
  const ctx = () => mask!.getContext('2d', { willReadFrequently: true })!;
  /** 绘制原图或应用蒙版后的结果，羽化仅用于结果合成。 */
  function render() {
    const c = canvas.value;
    if (!c || !image || !mask) return;
    if (c.width !== image.width || c.height !== image.height) {
      c.width = image.width;
      c.height = image.height;
    }
    const context = c.getContext('2d')!;
    context.clearRect(0, 0, c.width, c.height);
    context.drawImage(image, 0, 0);
    if (view.value === 'result') {
      context.save();
      context.globalCompositeOperation = 'destination-in';
      if (feather.value) context.filter = `blur(${feather.value}px)`;
      context.drawImage(mask, 0, 0);
      context.restore();
    }
  }
  /** 把连续笔刷移动合并到下一帧，避免每个指针事件都重绘整张图片。 */
  function scheduleRender() {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        render();
      });
  }
  /** 仅记录蒙版 Alpha 通道；按图片大小限制历史条数以控制内存。 */
  function save() {
    if (!mask) return;
    const data = ctx().getImageData(0, 0, mask.width, mask.height).data;
    const alpha = new Uint8Array(mask.width * mask.height);
    for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3];
    snapshots = snapshots.slice(0, historyIndex.value + 1);
    snapshots.push(alpha);
    const limit = Math.max(
      2,
      Math.min(20, Math.floor((32 * 1024 * 1024) / alpha.length)),
    );
    if (snapshots.length > limit) snapshots.shift();
    historyLength.value = snapshots.length;
    historyIndex.value = snapshots.length - 1;
  }
  /** 移动历史游标并还原蒙版透明度，不改变原始图像。 */
  function history(direction: number) {
    if (busy.value || drawing.value || !mask) return;
    const index = historyIndex.value + direction;
    if (index < 0 || index >= snapshots.length) return;
    const alpha = snapshots[index],
      pixels = ctx().createImageData(mask.width, mask.height);
    for (let i = 0; i < alpha.length; i++) {
      pixels.data[i * 4] =
        pixels.data[i * 4 + 1] =
        pixels.data[i * 4 + 2] =
          255;
      pixels.data[i * 4 + 3] = alpha[i];
    }
    ctx().putImageData(pixels, 0, 0);
    historyIndex.value = index;
    dirty.value = true;
    view.value = 'result';
    render();
  }
  /** 解码原图并生成最大边长 2048 的交互画布，同时保留原始位图供高清导出。 */
  async function choose(event: Event) {
    const input = event.target as HTMLInputElement,
      file = input.files?.[0];
    input.value = '';
    if (
      !file ||
      busy.value ||
      (dirty.value && !confirm('更换图片会丢失未下载的结果，继续吗？'))
    )
      return;
    busy.value = true;
    error.value = '';
    try {
      const bitmap = await decodeImage(file);
      if (disposed) {
        bitmap.close();
        return;
      }
      original?.close();
      original = bitmap;
      const scale = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height));
      image = document.createElement('canvas');
      image.width = Math.max(1, Math.round(bitmap.width * scale));
      image.height = Math.max(1, Math.round(bitmap.height * scale));
      image
        .getContext('2d')!
        .drawImage(bitmap, 0, 0, image.width, image.height);
      mask = document.createElement('canvas');
      mask.width = image.width;
      mask.height = image.height;
      ctx().fillStyle = 'white';
      ctx().fillRect(0, 0, mask.width, mask.height);
      snapshots = [];
      historyIndex.value = 0;
      save();
      loaded.value = true;
      dirty.value = false;
      name.value = file.name.replace(/\.[^.]+$/, '');
      dimensions.value = `${bitmap.width} × ${bitmap.height}`;
      zoom.value = 100;
      view.value = 'result';
      feather.value = 0;
      status.value = '图片已就绪，点击“自动抠人像”开始，也可手动擦除。';
      render();
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  /** 按需运行本地人像分割，成功后替换蒙版并记录历史，失败时保留现有结果。 */
  async function automatic() {
    if (!image || !mask || busy.value || drawing.value) return;
    busy.value = true;
    error.value = '';
    status.value = '正在加载本地模型并识别人像…';
    try {
      await new Promise((resolve) => setTimeout(resolve, 30));
      const { portraitMask } = await import('./portraitSegmentation');
      const result = await portraitMask(image);
      if (disposed) return;
      ctx().clearRect(0, 0, mask.width, mask.height);
      ctx().drawImage(result, 0, 0, mask.width, mask.height);
      save();
      view.value = 'result';
      dirty.value = true;
      render();
      status.value = '自动抠图完成。可放大检查发丝与衣物边缘，用恢复笔刷修补。';
    } catch (e) {
      error.value = `${(e as Error).message}。自动抠图不可用时仍可手动修边。`;
      status.value = '自动抠图未完成，已有结果已保留。';
    } finally {
      busy.value = false;
    }
  }
  /** 将屏幕指针坐标映射到蒙版像素坐标，兼容缩放显示。 */
  function point(e: PointerEvent) {
    const r = canvas.value!.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * mask!.width) / r.width,
      y: ((e.clientY - r.top) * mask!.height) / r.height,
    };
  }
  /** 按工具类型擦除或恢复蒙版，使用径向渐变实现笔刷硬度。 */
  function stamp(x: number, y: number) {
    const context = ctx(),
      radius = brush.value / 2;
    context.save();
    context.globalCompositeOperation =
      tool.value === 'erase' ? 'destination-out' : 'source-over';
    if (hardness.value < 100) {
      const gradient = context.createRadialGradient(
        x,
        y,
        (radius * hardness.value) / 100,
        x,
        y,
        radius,
      );
      gradient.addColorStop(0, 'rgba(255,255,255,1)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      context.fillStyle = gradient;
    } else context.fillStyle = 'white';
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
  /** 沿指针移动路径插值绘制笔刷，防止快速移动时出现断点。 */
  function move(e: PointerEvent) {
    if (!mask || !canvas.value) return;
    const p = point(e),
      r = canvas.value.getBoundingClientRect();
    cursor.value = {
      x: (p.x / mask.width) * 100,
      y: (p.y / mask.height) * 100,
      size: (brush.value * r.width) / mask.width,
    };
    if (!drawing.value) return;
    const from = previous || p,
      steps = Math.max(
        1,
        Math.ceil(
          Math.hypot(p.x - from.x, p.y - from.y) / Math.max(1, brush.value / 8),
        ),
      );
    for (let i = 1; i <= steps; i++)
      stamp(
        from.x + ((p.x - from.x) * i) / steps,
        from.y + ((p.y - from.y) * i) / steps,
      );
    previous = p;
    dirty.value = true;
    scheduleRender();
  }
  /** 开始一次有效笔刷操作并捕获指针，原图对比模式不允许绘制。 */
  function start(e: PointerEvent) {
    if (
      !loaded.value ||
      busy.value ||
      view.value === 'original' ||
      e.button !== 0 ||
      drawing.value
    )
      return;
    drawing.value = true;
    previous = undefined;
    canvas.value!.setPointerCapture(e.pointerId);
    move(e);
  }
  /** 结束笔刷操作并只记录一次历史快照。 */
  function stop() {
    if (!drawing.value) return;
    drawing.value = false;
    previous = undefined;
    save();
    render();
  }
  /** 恢复全不透明蒙版，作为可撤销操作保留在历史中。 */
  function reset() {
    if (!mask || busy.value) return;
    if (!confirm('恢复原图并清除当前抠图效果？此操作可撤销。')) return;
    ctx().clearRect(0, 0, mask.width, mask.height);
    ctx().fillStyle = 'white';
    ctx().fillRect(0, 0, mask.width, mask.height);
    save();
    dirty.value = true;
    view.value = 'result';
    render();
  }
  /** 把蒙版放大应用到原始分辨率图片，按需填充背景后导出 PNG。 */
  async function download(withBackground = false) {
    if (!original || !mask || busy.value || drawing.value) return;
    busy.value = true;
    error.value = '';
    try {
      const output = document.createElement('canvas');
      output.width = original.width;
      output.height = original.height;
      const context = output.getContext('2d')!;
      context.drawImage(original, 0, 0);
      context.save();
      context.globalCompositeOperation = 'destination-in';
      if (feather.value)
        context.filter = `blur(${
          (feather.value * original.width) / mask.width
        }px)`;
      context.drawImage(mask, 0, 0, output.width, output.height);
      context.restore();
      if (withBackground) {
        context.globalCompositeOperation = 'destination-over';
        context.fillStyle =
          background.value === 'transparent' ? '#ffffff' : background.value;
        context.fillRect(0, 0, output.width, output.height);
      }
      downloadBlob(
        await canvasBlob(output),
        `${name.value}-${withBackground ? '换底' : '透明'}.png`,
      );
      dirty.value = false;
      status.value = '已导出 PNG，保留原图尺寸。';
      output.width = output.height = 1;
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  watch([view, feather], () => {
    render();
  });
  watch(feather, () => {
    if (loaded.value) dirty.value = true;
  });
  /** 处理站内离开确认，阻止处理中退出并提示尚未下载的结果。 */
  const canLeave = () =>
    !busy.value && (!dirty.value || confirm('抠图结果尚未下载，确定离开？'));
  onBeforeRouteLeave(canLeave);
  onBeforeRouteUpdate(canLeave);
  /** 存在未下载结果或正在处理时触发浏览器关闭确认。 */
  function beforeUnload(e: BeforeUnloadEvent) {
    if (dirty.value || busy.value) {
      e.preventDefault();
      e.returnValue = '';
    }
  }
  window.addEventListener('beforeunload', beforeUnload);
  onBeforeUnmount(() => {
    disposed = true;
    cancelAnimationFrame(frame);
    original?.close();
    snapshots = [];
    window.removeEventListener('beforeunload', beforeUnload);
  });
  return {
    canvas,
    loaded,
    busy,
    error,
    status,
    brush,
    hardness,
    tool,
    view,
    background,
    zoom,
    feather,
    dimensions,
    name,
    drawing,
    cursor,
    canUndo,
    canRedo,
    choose,
    automatic,
    history,
    move,
    start,
    stop,
    reset,
    download,
  };
}
