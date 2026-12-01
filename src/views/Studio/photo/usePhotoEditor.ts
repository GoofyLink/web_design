/**
 * @file 单图编辑状态与生命周期，分别管理原图、预览渲染、文字图层、历史和保存导出。
 */
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue';
import {
  Canvas,
  FabricImage,
  FabricObject,
  Textbox,
  StaticCanvas,
} from 'fabric';
import { studioRequest } from '../useStudioSession';
import {
  blankContent,
  checkSize,
  uploadImage,
  type SavedDesign,
} from '../designDocument';
import { defaults, filters, layouts, type PhotoSettings } from './photoModel';

FabricObject.customProperties = [
  ...new Set([...FabricObject.customProperties, 'photoTemplate']),
];

/**
 * 单图编辑状态层：原图 + 非破坏性调整参数 + 独立文字图层。
 * 预览与导出共用 Worker 像素处理管线，导出时按目标尺寸重新渲染。
 * @param id 已上传原图所属的作品 ID。
 */
export function usePhotoEditor(id: string) {
  const settings = ref<PhotoSettings>(defaults(1, 1)),
    ready = ref(false),
    busy = ref(false),
    rendering = ref(false);
  const error = ref(''),
    notice = ref(''),
    title = ref('图片编辑'),
    original = ref(''),
    thumbnail = ref('');
  const thumbnails = ref<Record<string, string>>({});
  const originalSize = ref({ width: 1, height: 1 }),
    zoom = ref(100),
    selected = shallowRef<Record<string, any> | null>(null);
  const dirty = ref(false),
    index = ref(0),
    count = ref(0);
  let canvas: Canvas,
    host: HTMLElement,
    observer: ResizeObserver,
    source: Blob,
    originalAsset: string;
  let design: SavedDesign,
    photo: FabricImage | undefined,
    disposed = false,
    suppress = false,
    saved = '';
  let history: string[] = [],
    generation = 0,
    requestID = 0,
    timer: ReturnType<typeof setTimeout>;
  const worker = new Worker(
    new URL('./photoRender.worker.ts', import.meta.url),
    { type: 'module' },
  );
  const requests = new Map<
    number,
    { resolve: (b: ImageBitmap) => void; reject: (e: Error) => void }
  >();
  worker.onmessage = (e) => {
    const p = requests.get(e.data.id);
    requests.delete(e.data.id);
    if (!p) {
      e.data.bitmap?.close();
      return;
    }
    if (e.data.error) p.reject(new Error(e.data.error));
    else p.resolve(e.data.bitmap);
  };
  worker.onerror = () => {
    for (const p of requests.values())
      p.reject(new Error('图片处理失败，请刷新后重试'));
    requests.clear();
  };
  /** 复制可 JSON 序列化的设置，避免历史和 Worker 参数引用到后续修改。 */
  const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
  /** 筛选独立文字图层，区别于不可选中的照片底图。 */
  const textObjects = () =>
    canvas?.getObjects().filter((o) => o instanceof Textbox) || [];
  /** 把编辑设置与文字图层序列化，作为历史去重及未保存检测的基准。 */
  function snapshot() {
    return JSON.stringify({
      settings: settings.value,
      texts: textObjects().map((o) => o.toObject()),
    });
  }
  /** 记录新的设置和文字快照，限制历史数量与体积；还原时跳过重复记录。 */
  function changed() {
    if (suppress || !ready.value) return;
    const value = snapshot();
    dirty.value = value !== saved;
    notice.value = '';
    if (history[index.value] === value) return;
    history = history.slice(0, index.value + 1);
    history.push(value);
    while (
      history.length > 50 ||
      (history.length > 1 &&
        history.reduce((n, v) => n + v.length, 0) > 10 * 1024 * 1024)
    )
      history.shift();
    index.value = history.length - 1;
    count.value = history.length;
  }
  /** 将选中的文本框映射为文字面板数据，未选中文字时清空面板选区。 */
  function sync() {
    const o = canvas.getActiveObject();
    selected.value = o instanceof Textbox ? o.toObject() : null;
  }
  /** 把原图位图和设置发送给 Worker，按请求 ID 等待结果；退出后关闭新建位图。 */
  async function raster(s: PhotoSettings, limit: number) {
    const bitmap = await createImageBitmap(source);
    if (disposed) {
      bitmap.close();
      throw new Error('编辑器已关闭');
    }
    return new Promise<ImageBitmap>((resolve, reject) => {
      const id = ++requestID;
      requests.set(id, { resolve, reject });
      worker.postMessage({ id, bitmap, settings: copy(s), limit }, [bitmap]);
    });
  }
  /** 按容器大小调整显示缩放，作品宽高仍使用设置中的像素尺寸。 */
  function fit(multiplier = 1) {
    if (!canvas || !host) return;
    const s = settings.value,
      scale = Math.max(
        0.015,
        Math.min(
          (host.clientWidth - 64) / s.width,
          (host.clientHeight - 64) / s.height,
          1,
        ) * multiplier,
      );
    zoom.value = Math.round(scale * 100);
    canvas.setDimensions({
      width: Math.round(s.width * scale),
      height: Math.round(s.height * scale),
    });
    canvas.setViewportTransform([scale, 0, 0, scale, 0, 0]);
    canvas.requestRenderAll();
  }
  // 连续拖动滑块可能产生乱序响应，generation 只允许最新预览写回画布。
  /** 异步渲染低分辨率预览；旧请求或已关闭页面的结果立即释放，避免覆盖新设置。 */
  async function render() {
    const current = ++generation;
    rendering.value = true;
    try {
      const s = copy(settings.value),
        bitmap = await raster(s, 1600);
      if (current !== generation || disposed) {
        bitmap.close();
        return;
      }
      const element = document.createElement('canvas');
      element.width = bitmap.width;
      element.height = bitmap.height;
      element.getContext('2d')!.drawImage(bitmap, 0, 0);
      bitmap.close();
      const next = new FabricImage(element, {
        left: 0,
        top: 0,
        scaleX: s.width / element.width,
        scaleY: s.height / element.height,
        selectable: false,
        evented: false,
      });
      if (photo) {
        canvas.remove(photo);
        photo.dispose();
      }
      photo = next;
      canvas.insertAt(0, next);
      fit();
      const thumb = document.createElement('canvas');
      thumb.width = 180;
      thumb.height = Math.max(
        1,
        Math.round((180 * element.height) / element.width),
      );
      thumb
        .getContext('2d')!
        .drawImage(element, 0, 0, thumb.width, thumb.height);
      thumbnail.value = thumb.toDataURL();
    } catch (e) {
      if (!disposed && current === generation)
        error.value = (e as Error).message;
    } finally {
      if (current === generation) rendering.value = false;
    }
  }
  /** 更新待预览参数并防抖渲染，暂不提交历史记录。 */
  function preview(value: PhotoSettings) {
    if (!ready.value || busy.value) return;
    try {
      checkSize(value.width, value.height);
      resizeTexts(value.width, value.height);
      settings.value = copy(value);
      dirty.value = snapshot() !== saved;
      error.value = '';
      clearTimeout(timer);
      timer = setTimeout(() => void render(), 120);
    } catch (e) {
      error.value = (e as Error).message;
    }
  }
  /** 按画布宽高变化同步缩放文字位置与比例。 */
  function resizeTexts(width: number, height: number) {
    const x = width / settings.value.width,
      y = height / settings.value.height;
    if (x === 1 && y === 1) return;
    for (const text of textObjects()) {
      text.set({
        left: text.left * x,
        top: text.top * y,
        scaleX: text.scaleX * x,
        scaleY: text.scaleY * y,
      });
      text.setCoords();
    }
    sync();
  }
  /** 将当前预览参数提交为可撤销的一次修改。 */
  function apply() {
    changed();
  }
  /** 退回当前历史项中的设置并重新渲染，取消尚未应用的调整。 */
  function cancel() {
    const previous = JSON.parse(history[index.value]);
    resizeTexts(previous.settings.width, previous.settings.height);
    settings.value = previous.settings;
    dirty.value = snapshot() !== saved;
    clearTimeout(timer);
    void render();
  }
  /** 按历史游标还原设置与文字图层；还原期间阻止新的编辑和历史记录。 */
  async function restore(direction: number) {
    if (busy.value || !ready.value) return;
    const next = index.value + direction;
    if (next < 0 || next >= history.length) return;
    busy.value = true;
    suppress = true;
    try {
      const value = JSON.parse(history[next]);
      settings.value = value.settings;
      canvas.discardActiveObject();
      canvas.remove(...textObjects());
      for (const text of value.texts)
        canvas.add(await Textbox.fromObject(text));
      index.value = next;
      dirty.value = snapshot() !== saved;
      sync();
      await render();
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
      suppress = false;
    }
  }
  /** 读取原图资源和已保存设置，创建画布及文字图层，并安装编辑监听。 */
  async function init(element: HTMLCanvasElement, container: HTMLElement) {
    busy.value = true;
    try {
      design = await studioRequest<SavedDesign>(`/designs/${id}`);
      if (disposed) return;
      title.value = design.title;
      const doc = design.content.document;
      const image =
        doc.objects.find((o: any) => o.photoOriginal) ||
        doc.objects.find((o: any) => String(o.type).toLowerCase() === 'image');
      if (!image) throw new Error('这份作品没有原图，请从图片编辑入口上传图片');
      originalAsset = image.assetId;
      const ticket = await studioRequest<{ url: string }>(
        `/assets/${originalAsset}/access-url`,
        { method: 'POST' },
      );
      if (!ticket.url.startsWith('/api/v1/')) throw new Error('图片地址无效');
      const response = await fetch(ticket.url);
      if (!response.ok) throw new Error('原图读取失败');
      source = await response.blob();
      const bitmap = await createImageBitmap(source);
      originalSize.value = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      if (disposed) return;
      original.value = URL.createObjectURL(source);
      settings.value = doc.photoSettings
        ? {
            ...defaults(originalSize.value.width, originalSize.value.height),
            ...doc.photoSettings,
          }
        : defaults(originalSize.value.width, originalSize.value.height);
      checkSize(settings.value.width, settings.value.height);
      host = container;
      canvas = new Canvas(element, {
        preserveObjectStacking: true,
        selection: false,
        enableRetinaScaling: false,
      });
      for (const o of doc.objects)
        if (String(o.type).toLowerCase() === 'textbox')
          canvas.add(await Textbox.fromObject(o));
      canvas.on('selection:created', sync);
      canvas.on('selection:updated', sync);
      canvas.on('selection:cleared', sync);
      canvas.on('object:modified', () => {
        sync();
        changed();
      });
      canvas.on('text:changed', () => {
        sync();
        changed();
      });
      await render();
      ready.value = true;
      saved = snapshot();
      history = [saved];
      count.value = 1;
      observer = new ResizeObserver(() => fit());
      observer.observe(host);
      void makeThumbnails();
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  /** 逐个生成低分辨率滤镜缩略图，每次使用后关闭位图以控制内存。 */
  async function makeThumbnails() {
    try {
      for (const f of filters) {
        if (disposed) return;
        const b = await raster(
          {
            ...defaults(originalSize.value.width, originalSize.value.height),
            filter: f.id,
          },
          140,
        );
        const c = document.createElement('canvas');
        c.width = b.width;
        c.height = b.height;
        c.getContext('2d')!.drawImage(b, 0, 0);
        b.close();
        thumbnails.value = { ...thumbnails.value, [f.id]: c.toDataURL() };
      }
    } catch (e) {
      if (!disposed) error.value = '滤镜预览生成失败：' + (e as Error).message;
    }
  }
  /** 按作品尺寸创建标题或正文文字对象，选中后允许继续编辑。 */
  function addText(style = 'title', text?: string, top?: number) {
    if (!ready.value || busy.value) return;
    const s = settings.value,
      size = Math.max(
        14,
        Math.round(s.width * (style === 'body' ? 0.032 : 0.065)),
      );
    const o = new Textbox(
      text || (style === 'body' ? '双击编辑正文内容' : '双击输入文字'),
      {
        left: s.width * 0.1,
        top: top ?? s.height * 0.15,
        width: s.width * 0.8,
        fontSize: size,
        fontFamily: 'sans-serif',
        fill: style === 'outline' ? '#ffffff' : '#202738',
        fontWeight: style === 'body' ? 'normal' : 'bold',
        textAlign: 'center',
        stroke: style === 'outline' ? '#3264ff' : null,
        strokeWidth: style === 'outline' ? Math.max(1, size * 0.025) : 0,
        paintFirst: 'stroke',
        underline: style === 'underline',
      },
    );
    canvas.add(o);
    canvas.setActiveObject(o);
    sync();
    changed();
    canvas.requestRenderAll();
  }
  /** 仅修改当前文本框，并同步坐标、属性面板与历史。 */
  function updateText(values: Record<string, any>) {
    const object = canvas?.getActiveObject();
    if (!(object instanceof Textbox) || busy.value) return;
    object.set(values);
    object.setCoords();
    canvas.requestRenderAll();
    sync();
    changed();
  }
  /** 删除当前选中的文本框，不删除照片底图。 */
  function removeText() {
    const object = canvas?.getActiveObject();
    if (!(object instanceof Textbox) || busy.value) return;
    canvas.remove(object);
    canvas.discardActiveObject();
    sync();
    changed();
  }
  /** 替换模板自带文字并更新背景布局，保留用户手动添加的其他文字。 */
  function template(layout: string) {
    if (busy.value || !ready.value) return;
    const preset = layouts.find((p) => p.id === layout)!;
    settings.value = {
      ...settings.value,
      layout,
      background: layout === 'full' ? '' : preset.color,
    };
    // Only template-owned text is replaced; user's other text stays editable.
    canvas.remove(...textObjects().filter((o) => (o as any).photoTemplate));
    if (preset.title) {
      suppress = true;
      addText(
        'title',
        preset.title,
        settings.value.height * (layout === 'magazine' ? 0.08 : 0.82),
      );
      const o = canvas.getActiveObject()!;
      (o as any).photoTemplate = true;
      o.set('fill', layout === 'magazine' ? '#ffffff' : '#202738');
      suppress = false;
    }
    sync();
    changed();
    void render();
  }
  /** 合成全尺寸照片和文字为 Blob；JPEG 使用白底，临时导出画布始终释放。 */
  async function composed(format = 'png', quality = 0.92) {
    const s = copy(settings.value),
      bitmap = await raster(s, 8192);
    const element = document.createElement('canvas');
    element.width = bitmap.width;
    element.height = bitmap.height;
    element.getContext('2d')!.drawImage(bitmap, 0, 0);
    bitmap.close();
    const output = new StaticCanvas(undefined, {
      width: s.width,
      height: s.height,
      enableRetinaScaling: false,
    });
    try {
      if (format === 'jpeg') output.backgroundColor = '#ffffff';
      output.add(new FabricImage(element));
      for (const text of textObjects())
        output.add(await Textbox.fromObject(text.toObject()));
      output.renderAll();
      return await new Promise<Blob>((resolve, reject) =>
        output
          .getElement()
          .toBlob(
            (b) => (b ? resolve(b) : reject(new Error('图片导出失败'))),
            `image/${format}`,
            quality,
          ),
      );
    } finally {
      await output.dispose();
    }
  }
  /** 保存原图引用、调整参数、处理图和文字，重开后仍可继续调整原图。 */
  async function save() {
    if (busy.value || !ready.value) return false;
    busy.value = true;
    error.value = '';
    notice.value = '';
    changed();
    try {
      const s = copy(settings.value),
        bitmap = await raster(s, 8192);
      const rasterCanvas = document.createElement('canvas');
      rasterCanvas.width = s.width;
      rasterCanvas.height = s.height;
      rasterCanvas.getContext('2d')!.drawImage(bitmap, 0, 0);
      bitmap.close();
      const blob = await new Promise<Blob>((resolve, reject) =>
        rasterCanvas.toBlob((b) =>
          b ? resolve(b) : reject(new Error('生成图片失败')),
        ),
      );
      const asset = await uploadImage(
        new File([blob], 'photo.png', { type: 'image/png' }),
      );
      const cover = await uploadImage(
        new File([await composed('jpeg', 0.82)], 'cover.jpg', {
          type: 'image/jpeg',
        }),
      );
      /** 生成使用 assetId 的持久化图片节点，不把临时 Blob URL 写入作品。 */
      const node = (assetId: string, width: number, height: number) => ({
        type: 'Image',
        version: '6.7.1',
        assetId,
        src: `asset:${assetId}`,
        width,
        height,
        left: 0,
        top: 0,
        scaleX: 1,
        scaleY: 1,
        originX: 'left',
        originY: 'top',
      });
      const content = blankContent(s.width, s.height);
      content.coverAssetId = cover.id;
      content.document = {
        version: '6.7.1',
        background: s.background,
        editorMode: 'photo',
        photoSettings: s,
        objects: [
          {
            ...node(
              originalAsset,
              originalSize.value.width,
              originalSize.value.height,
            ),
            visible: false,
            photoOriginal: true,
          },
          node(asset.id, s.width, s.height),
          ...textObjects().map((o) => o.toObject(['photoTemplate'])),
        ],
      };
      const result = await studioRequest<{ version: number }>(
        `/designs/${id}/document`,
        {
          method: 'PUT',
          body: JSON.stringify({ version: design.version, content }),
        },
      );
      design.version = result.version;
      saved = snapshot();
      dirty.value = false;
      notice.value = '已保存到我的作品';
      return true;
    } catch (e) {
      error.value = (e as Error).message;
      return false;
    } finally {
      busy.value = false;
    }
  }
  /**
   * quality 使用 10—100 百分比，传入 Canvas 时换算为 0—1。
   * 下载前先保存并校验版本；下载成功只表示浏览器已发起下载。
   * 记录上报失败单独提示，不能把已发起的下载误报为渲染失败。
   */
  async function download(format: string, quality: number) {
    if (busy.value || !ready.value) return;
    if (!['png', 'jpeg', 'webp'].includes(format)) {
      error.value = '请选择 PNG、JPEG 或 WebP 格式';
      return;
    }
    // Persist the exact photo document before requesting an export check.
    if (!(await save())) return;
    busy.value = true;
    error.value = '';
    let checkId = '';
    let downloaded = false;
    const eventId = crypto.randomUUID();
    try {
      const check = await studioRequest<{ checkId: string }>(
        `/designs/${id}/export-check`,
        {
          method: 'POST',
          body: JSON.stringify({ version: design.version, format, scale: 1 }),
        },
      );
      checkId = check.checkId;
      const blob = await composed(format, quality / 100);
      if (blob.type !== `image/${format}`)
        throw new Error('当前浏览器不支持该导出格式，请选择 PNG');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title.value}.${format === 'jpeg' ? 'jpg' : format}`;
      a.click();
      downloaded = true;
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      if (checkId) {
        try {
          await studioRequest('/export-events', {
            method: 'POST',
            body: JSON.stringify({
              eventId,
              checkId,
              status: downloaded ? 'succeeded' : 'failed',
              errorCode: downloaded ? '' : 'browser_export_failed',
            }),
          });
        } catch {
          notice.value = downloaded
            ? '图片已发起下载，但导出记录上报失败'
            : '导出失败，且导出记录未能上报';
        }
      }
      busy.value = false;
    }
  }
  /** 未保存修改存在时提示离开，避免关闭窗口丢失调整。 */
  function unload(e: BeforeUnloadEvent) {
    if (dirty.value) {
      e.preventDefault();
      e.returnValue = '';
    }
  }
  window.addEventListener('beforeunload', unload);
  onBeforeUnmount(() => {
    disposed = true;
    generation++;
    clearTimeout(timer);
    worker.terminate();
    for (const p of requests.values()) p.reject(new Error('编辑器已关闭'));
    requests.clear();
    observer?.disconnect();
    void canvas?.dispose();
    URL.revokeObjectURL(original.value);
    window.removeEventListener('beforeunload', unload);
  });
  return {
    settings,
    ready,
    busy,
    rendering,
    error,
    notice,
    title,
    original,
    thumbnail,
    thumbnails,
    originalSize,
    zoom,
    selected,
    dirty,
    canUndo: computed(() => index.value > 0),
    canRedo: computed(() => index.value < count.value - 1),
    init,
    preview,
    apply,
    cancel,
    undo: () => restore(-1),
    redo: () => restore(1),
    fit,
    addText,
    updateText,
    removeText,
    template,
    save,
    download,
  };
}
