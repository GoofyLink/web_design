/**
 * @file 作品编辑生命周期：资源还原、版本保存、撤销重做、图层编辑和导出，退出时释放资源。
 */
import { computed, onBeforeUnmount, shallowRef } from 'vue';
import { localLayout, type LocalLayoutRequest } from './aiCanvas/localLayout';
import {
  Canvas,
  FabricImage,
  FabricObject,
  Rect,
  Textbox,
  StaticCanvas,
  Point,
  Group,
  ActiveSelection,
  version as fabricVersion,
} from 'fabric';
import { studioRequest } from './useStudioSession';
import { loadDesignFont } from './designFonts';
import {
  checkSize,
  uploadImage,
  type SavedDesign,
  type DesignContent,
} from './designDocument';
import { useCanvasEditing, type EditableObject } from './useCanvasEditing';
FabricObject.customProperties = [
  ...new Set([
    ...FabricObject.customProperties,
    'assetId',
    'fontAssetId',
    'editorId',
    'editorLocked',
    'editorName',
  ]),
];
/**
 * 管理单个作品的 Fabric 实例、资源加载、撤销历史和版本化保存。
 * @param id 服务端作品 ID；作品访问权限由后端校验。
 * 普通设计与 AI 画布共享此状态层，页面卸载时释放画布及临时资源。
 */
export function useDesignEditor(id: string) {
  const design = shallowRef<SavedDesign>(),
    busy = shallowRef(false),
    error = shallowRef(''),
    dirty = shallowRef(false),
    ready = shallowRef(false);
  let canvas: Canvas | undefined;
  let clipboard: FabricObject | undefined;
  const hasClipboard = shallowRef(false);
  let disposed = false;
  let scale = 1;
  const zoom = shallowRef(100),
    historyIndex = shallowRef(0),
    historyCount = shallowRef(0);
  const canUndo = computed(() => historyIndex.value > 0);
  const canRedo = computed(() => historyIndex.value < historyCount.value - 1);
  const background = shallowRef('#ffffff');
  let suppress = false;
  let history: string[] = [],
    savedJSON = '';
  let host: HTMLElement | undefined;
  let resizeObserver: ResizeObserver | undefined;
  const editing = useCanvasEditing(
    () => canvas,
    changed,
    () => busy.value || !ready.value,
    (message) => {
      error.value = message;
    },
  );
  const blobs: string[] = [];
  const assetCache = new Map<string, string>();
  /** 把当前规范化文档加入本地历史，更新未保存状态；还原期间不额外记录历史。 */
  function changed() {
    if (suppress || !ready.value) return;
    editing.sync();
    const value = JSON.stringify(canonical());
    dirty.value = value !== savedJSON;
    if (history[historyIndex.value] !== value) {
      history = history.slice(0, historyIndex.value + 1);
      history.push(value);
      while (
        history.length > 1 &&
        (history.length > 50 ||
          history.reduce((sum, item) => sum + item.length, 0) >
            20 * 1024 * 1024)
      )
        history.shift();
      historyIndex.value = history.length - 1;
      historyCount.value = history.length;
    }
  }
  /** 存在未保存修改时触发浏览器离开确认，避免关闭标签页丢失编辑。 */
  function unload(e: BeforeUnloadEvent) {
    if (dirty.value) {
      e.preventDefault();
      e.returnValue = '';
    }
  }
  window.addEventListener('beforeunload', unload);
  /** 申请资源访问票据并生成可供 Fabric 读取的临时地址，复用当前编辑会话缓存。 */
  async function assetURL(assetId: string) {
    if (assetCache.has(assetId)) return assetCache.get(assetId)!;
    const ticket = await studioRequest<{ url: string }>(
      `/assets/${assetId}/access-url`,
      { method: 'POST' },
    );
    if (!ticket.url.startsWith('/api/v1/')) throw new Error('素材地址无效');
    const response = await fetch(ticket.url);
    if (!response.ok) throw new Error('图片已失效，请重新打开作品');
    const blob = await response.blob();
    if (disposed) throw new Error('编辑器已关闭');
    const url = URL.createObjectURL(blob);
    blobs.push(url);
    assetCache.set(assetId, url);
    return url;
  }
  /** 将持久化资源标识还原为可显示的图片地址和已加载字体，不把临时地址当作资源身份。 */
  async function hydrate(node: any): Promise<void> {
    if (!node || typeof node !== 'object') return;
    if (node.editorLocked) {
      node.selectable = false;
      node.evented = false;
    }
    if (node.fontAssetId)
      node.fontFamily = await loadDesignFont(node.fontAssetId);
    if (String(node.type).toLowerCase() === 'image') {
      node.src = await assetURL(node.assetId);
    }
    await Promise.all(
      Object.values(node)
        .filter((v) => typeof v === 'object')
        .map(hydrate),
    );
  }
  /** 读取作品并初始化画布、资源及监听；异步完成时检查编辑器是否已退出。 */
  async function init(element: HTMLCanvasElement, container?: HTMLElement) {
    host = container;
    busy.value = true;
    try {
      const data = await studioRequest<SavedDesign>(`/designs/${id}`);
      if (
        data.content.document.editorMode === 'ai-canvas' &&
        !location.pathname.startsWith('/ai-canvas/')
      ) {
        const { default: router } = await import('@/router');
        await router.replace('/ai-canvas/' + id);
        return;
      }
      if (data.content.document.editorMode === 'photo') {
        const { default: router } = await import('@/router');
        await router.replace({
          path: '/photo/' + id,
          query: router.currentRoute.value.query,
        });
        return;
      }
      const document = structuredClone(data.content.document);
      await hydrate(document);
      if (disposed) return;
      design.value = data;
      scale = 1;
      canvas = new Canvas(element, {
        width: data.content.width * scale,
        height: data.content.height * scale,
        backgroundColor: '#ffffff',
        preserveObjectStacking: true,
      });
      await canvas.loadFromJSON(document);
      if (disposed) return;
      fit();
      canvas.requestRenderAll();
      canvas.on('selection:created', editing.sync);
      canvas.on('selection:updated', editing.sync);
      canvas.on('selection:cleared', editing.sync);
      canvas.on('text:changed', changed);
      canvas.on('object:modified', changed);
      canvas.on('object:added', changed);
      canvas.on('object:removed', changed);
      ready.value = true;
      background.value =
        typeof canvas.backgroundColor === 'string'
          ? canvas.backgroundColor || '#ffffff'
          : '#ffffff';
      editing.sync();
      savedJSON = JSON.stringify(canonical());
      history = [savedJSON];
      historyCount.value = 1;
      const first = canvas
        .getObjects()
        .find(
          (obj) =>
            obj instanceof FabricImage &&
            !(obj as EditableObject).editorLocked &&
            obj.visible,
        );
      if (first) canvas.setActiveObject(first);
      editing.sync();
      if (host) {
        resizeObserver = new ResizeObserver(() => {
          if (!busy.value) fit();
        });
        resizeObserver.observe(host);
      }
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  // 保存与撤销使用同一种文档结构，资源按 assetId 持久化，避免保存临时 URL。
  /** 生成适合保存的画布文档，保留资源 ID 并清除临时显示地址。 */
  function canonical(): DesignContent {
    if (!canvas || !design.value) throw new Error('画布尚未就绪');
    const document = canvas.toObject();
    if (design.value.content.document.editorMode)
      document.editorMode = design.value.content.document.editorMode;
    /** 遍历序列化对象及分组，规范化嵌套资源字段，避免仅处理顶层图片。 */
    const walk = (node: any) => {
      if (!node || typeof node !== 'object') return;
      if (String(node.type).toLowerCase() === 'image') {
        if (!node.assetId) throw new Error('图片缺少素材标识');
        node.src = `asset:${node.assetId}`;
      }
      Object.values(node)
        .filter((v) => typeof v === 'object')
        .forEach(walk);
    };
    walk(document);
    return { ...design.value.content, engineVersion: fabricVersion, document };
  }
  /** 按当前作品版本提交文档并更新本地基准；冲突或失败保留未保存状态供用户处理。 */
  async function save() {
    if (busy.value || !ready.value) return;
    busy.value = true;
    error.value = '';

    try {
      const content = canonical();
      const result = await studioRequest<{ version: number }>(
        `/designs/${id}/document`,
        {
          method: 'PUT',
          body: JSON.stringify({ version: design.value!.version, content }),
        },
      );
      design.value = { ...design.value!, version: result.version, content };
      savedJSON = JSON.stringify(content);
      dirty.value = JSON.stringify(canonical()) !== savedJSON;
    } catch (e) {
      error.value = (e as Error).message + '；当前画布仍保留，可先保存到本地。';
    } finally {
      busy.value = false;
    }
  }
  /** 本地排版替换上次生成的节点，保留手动元素，并合并为一次撤销操作。 */
  async function generateLocal(request: LocalLayoutRequest) {
    if (!canvas || !design.value || busy.value || !ready.value) return false;
    const { width, height } = design.value.content;
    const plan = localLayout(request, width, height);
    const nodes: FabricObject[] = plan.objects.map(({ type, ...options }) =>
      type === 'Textbox'
        ? new Textbox(options.text, options as any)
        : new Rect(options as any),
    );
    if (disposed || !canvas || busy.value) return false;
    suppress = true;
    canvas.discardActiveObject();
    const images = canvas
      .getObjects()
      .filter(
        (o) =>
          o instanceof FabricImage &&
          o.visible &&
          !(o as EditableObject).editorLocked,
      );
    canvas.remove(
      ...canvas
        .getObjects()
        .filter((o) =>
          (o as EditableObject).editorName?.startsWith('本地排版 ·'),
        ),
    );
    nodes.forEach((node, i) => {
      (node as EditableObject).editorName =
        '本地排版 · ' +
        (i === 0
          ? '背景'
          : node instanceof Textbox
          ? node.text.slice(0, 12)
          : '装饰');
      canvas!.insertAt(i, node);
    });
    const box = plan.imageBox;
    images.forEach((image, i) => {
      const cell = (box.w * width) / images.length;
      image.scale(
        Math.min((cell * 0.94) / image.width, (box.h * height) / image.height),
      );
      image.set({
        left: box.x * width + i * cell + (cell - image.getScaledWidth()) / 2,
        top: box.y * height + (box.h * height - image.getScaledHeight()) / 2,
        angle: 0,
      });
      image.setCoords();
    });
    if (!images.length) {
      const shape = new Rect({
        left: box.x * width,
        top: box.y * height,
        width: box.w * width,
        height: box.h * height,
        fill: plan.accent,
        rx: Math.min(width, height) * 0.035,
        ry: Math.min(width, height) * 0.035,
        opacity: 0.16,
      });
      (shape as EditableObject).editorName = '本地排版 · 色块';
      canvas.add(shape);
      const hint = new Textbox('在左侧上传图片，或直接编辑此区域', {
        left: (box.x + 0.05) * width,
        top: (box.y + box.h / 2) * height,
        width: (box.w - 0.1) * width,
        fontFamily: 'sans-serif',
        fontSize: Math.max(12, width * 0.025),
        fill: plan.accent,
        textAlign: 'center',
      });
      (hint as EditableObject).editorName = '本地排版 · 图片提示';
      canvas.add(hint);
    }
    canvas.setActiveObject(nodes.find((n) => n instanceof Textbox)!);
    suppress = false;
    changed();
    canvas.requestRenderAll();
    return true;
  }
  /** 添加可编辑文字对象并选中，后续修改通过画布事件进入历史。 */
  function addText() {
    if (!canvas || busy.value) return;
    const text = new Textbox('双击编辑文字', {
      left: 40,
      top: 40,
      width: Math.max(1, Math.min(400, design.value!.content.width - 50)),
      fontSize: Math.max(20, Math.round(design.value!.content.width / 25)),
      fontFamily: 'sans-serif',
      fill: '#202536',
    });
    canvas.add(text);
    canvas.setActiveObject(text);
  }
  /** 添加基础矩形对象，为本地排版提供可编辑图形。 */
  function addRect() {
    if (!canvas || busy.value) return;
    const rect = new Rect({
      left: 40,
      top: 40,
      width: 160,
      height: 160,
      fill: '#6374ff',
    });
    canvas.add(rect);
    canvas.setActiveObject(rect);
  }
  /** 删除允许操作的选中对象，锁定对象不参与删除。 */
  function remove() {
    if (!canvas || busy.value) return;
    const active = canvas
      .getActiveObjects()
      .filter((obj) => !(obj as EditableObject).editorLocked);
    suppress = true;
    canvas.discardActiveObject();
    canvas.remove(...active);
    suppress = false;
    changed();
    canvas.requestRenderAll();
  }
  /** 先上传图片得到资源 ID，再插入可持久化的图片对象。 */
  async function addImage(file: File) {
    if (!canvas || busy.value) return;
    busy.value = true;
    error.value = '';
    try {
      const asset = await uploadImage(file);
      const image = await FabricImage.fromURL(await assetURL(asset.id));
      Object.assign(image, { assetId: asset.id });
      image.scale(
        Math.min(
          1,
          design.value!.content.width / asset.width,
          design.value!.content.height / asset.height,
        ),
      );
      canvas.add(image);
      canvas.setActiveObject(image);
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  /** 读取已有图片资源并插入当前画布，保留资源 ID 供保存时验证引用。 */
  async function addAsset(assetId: string) {
    if (!canvas || busy.value || !ready.value) return;
    busy.value = true;
    error.value = '';
    try {
      const image = await FabricImage.fromURL(await assetURL(assetId));
      if (disposed || !canvas) return;
      Object.assign(image, { assetId });
      image.scale(
        Math.min(
          1,
          design.value!.content.width / image.width,
          design.value!.content.height / image.height,
        ),
      );
      canvas.add(image);
      canvas.setActiveObject(image);
      canvas.requestRenderAll();
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  /** 加载选中的资源字体后应用到文字对象，避免仅设置字体名导致渲染回退。 */
  async function applyFont(assetId: string) {
    const object = canvas?.getActiveObject() as
      | (Textbox & { fontAssetId?: string; editorLocked?: boolean })
      | undefined;
    if (!canvas || busy.value || !ready.value) return;
    if (!(object instanceof Textbox) || object.editorLocked) {
      error.value = '请先选中一个可编辑的文字图层';
      return;
    }
    busy.value = true;
    error.value = '';
    try {
      const family = assetId ? await loadDesignFont(assetId) : 'Arial';
      if (disposed) return;
      if (assetId) object.fontAssetId = assetId;
      else delete object.fontAssetId;
      object.set('fontFamily', family);
      object.initDimensions();
      object.setCoords();
      changed();
      canvas.requestRenderAll();
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  /** 创建本地备份下载，生成的对象 URL 在使用后回收。 */
  function download(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  /** 导出当前作品文档作为本地备份，不等同于保存到后端。 */
  function local() {
    try {
      download(
        new Blob(
          [
            JSON.stringify({
              format: 'huizuo-design',
              version: 1,
              title: design.value!.title,
              content: canonical(),
            }),
          ],
          { type: 'application/json' },
        ),
        `${design.value!.title}.json`,
      );
    } catch (e) {
      error.value = (e as Error).message;
    }
  }
  /** 修改视口比例和显示尺寸，保持作品的原始像素尺寸。 */
  function applyZoom(value: number) {
    if (!canvas || !design.value) return;
    scale = Math.min(4, Math.max(0.01, value / 100));
    zoom.value = Math.round(scale * 100);
    canvas.setDimensions({
      width: design.value.content.width * scale,
      height: design.value.content.height * scale,
    });
    canvas.setViewportTransform([scale, 0, 0, scale, 0, 0]);
    canvas.requestRenderAll();
  }
  /** 根据编辑区可用空间计算适配缩放，不修改文档宽高。 */
  function fit() {
    if (!design.value) return;
    const width = host?.clientWidth || window.innerWidth - 420,
      height = host?.clientHeight || window.innerHeight - 180;
    applyZoom(
      Math.min(
        1,
        Math.max(40, width - 96) / design.value.content.width,
        Math.max(40, height - 96) / design.value.content.height,
      ) * 100,
    );
  }
  /** 从本地撤销历史还原文档，抑制还原过程产生的重复历史事件。 */
  async function restore(index: number) {
    if (!canvas || busy.value || index < 0 || index >= history.length) return;
    busy.value = true;
    suppress = true;
    error.value = '';
    try {
      const activeId = (canvas.getActiveObject() as EditableObject | undefined)
        ?.editorId;
      const content = JSON.parse(history[index]) as DesignContent;
      const doc = structuredClone(content.document);
      await hydrate(doc);
      if (disposed) return;
      await canvas.loadFromJSON(doc);
      design.value = { ...design.value!, content };
      background.value =
        typeof canvas.backgroundColor === 'string'
          ? canvas.backgroundColor || '#ffffff'
          : '#ffffff';
      fit();
      historyIndex.value = index;
      const active = canvas
        .getObjects()
        .find(
          (obj) =>
            (obj as EditableObject).editorId === activeId &&
            !(obj as EditableObject).editorLocked &&
            obj.visible,
        );
      if (active) canvas.setActiveObject(active);
      editing.sync();
      dirty.value = JSON.stringify(canonical()) !== savedJSON;
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      suppress = false;
      busy.value = false;
    }
  }
  /** 向前移动本地历史游标并还原对应文档。 */
  function undo() {
    return restore(historyIndex.value - 1);
  }
  /** 向后移动本地历史游标并还原对应文档。 */
  function redo() {
    return restore(historyIndex.value + 1);
  }
  /** 克隆选中对象并偏移位置，重新生成编辑标识避免图层 ID 冲突。 */
  async function duplicate() {
    const obj = canvas?.getActiveObject();
    if (
      !canvas ||
      !obj ||
      busy.value ||
      obj.isType('ActiveSelection') ||
      (obj as EditableObject).editorLocked
    )
      return;
    busy.value = true;
    try {
      const copy = await obj.clone();
      if (disposed) return;
      freshIds(copy);
      copy.set({ left: obj.left + 20, top: obj.top + 20 });
      canvas.add(copy);
      canvas.setActiveObject(copy);
      editing.sync();
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  /** 递归重建克隆对象及组合子对象的编辑 ID。 */
  function freshIds(object: FabricObject) {
    (object as EditableObject).editorId = crypto.randomUUID();
    if (object instanceof Group) object.getObjects().forEach(freshIds);
  }
  /** 克隆当前可编辑对象到编辑器内存剪贴板，不覆盖系统剪贴板。 */
  async function copySelection() {
    const obj = canvas?.getActiveObject();
    if (
      !obj ||
      busy.value ||
      obj.isType('ActiveSelection') ||
      (obj as EditableObject).editorLocked
    )
      return;
    busy.value = true;
    try {
      clipboard = await obj.clone();
      hasClipboard.value = true;
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  /** 克隆内存剪贴板对象，更新各层 ID 并逐次偏移粘贴位置。 */
  async function pasteSelection() {
    if (!canvas || !clipboard || busy.value || !ready.value) return;
    busy.value = true;
    try {
      const copy = await clipboard.clone();
      if (disposed) return;
      freshIds(copy);
      copy.set({ left: clipboard.left + 20, top: clipboard.top + 20 });
      clipboard.set({ left: copy.left, top: copy.top });
      canvas.add(copy);
      canvas.setActiveObject(copy);
      canvas.requestRenderAll();
      editing.sync();
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  /** 按画布坐标微移选区；锁定对象或包含锁定对象的选区不移动。 */
  function nudge(dx: number, dy: number) {
    const obj = canvas?.getActiveObject();
    if (
      !canvas ||
      !obj ||
      busy.value ||
      !ready.value ||
      (obj as EditableObject).editorLocked
    )
      return;
    if (
      canvas.getActiveObjects().some((o) => (o as EditableObject).editorLocked)
    )
      return;
    obj.set({ left: obj.left + dx, top: obj.top + dy });
    obj.setCoords();
    canvas.requestRenderAll();
    changed();
  }
  /** 更新画布底色；AI 画布还同步本地排版背景对象，确保视觉一致。 */
  function setBackground(value: string) {
    if (!canvas || busy.value) return;
    if (design.value?.content.document.editorMode === 'ai-canvas') {
      const backdrop = canvas
        .getObjects()
        .find((o) => (o as EditableObject).editorName === '本地排版 · 背景');
      backdrop?.set('fill', value);
    }
    canvas.backgroundColor = value;
    background.value = value;
    canvas.requestRenderAll();
    changed();
  }
  /** 只选择可见且未锁定的对象，并同步属性面板。 */
  function selectAll() {
    if (!canvas || busy.value || !ready.value) return;
    const objects = canvas
      .getObjects()
      .filter((obj) => obj.visible && !(obj as EditableObject).editorLocked);
    canvas.discardActiveObject();
    if (objects.length === 1) canvas.setActiveObject(objects[0]);
    else if (objects.length > 1)
      canvas.setActiveObject(new ActiveSelection(objects, { canvas }));
    canvas.requestRenderAll();
    editing.sync();
  }
  /** 按现有层级组合选中对象，将多步操作合并为一条历史记录。 */
  function groupSelection() {
    if (!canvas || busy.value || !ready.value) return;
    const objects = canvas.getActiveObjects();
    if (
      objects.length < 2 ||
      objects.some((obj) => (obj as EditableObject).editorLocked)
    )
      return;
    const ordered = canvas.getObjects().filter((obj) => objects.includes(obj));
    const index = canvas.getObjects().indexOf(ordered[0]);
    suppress = true;
    try {
      canvas.discardActiveObject();
      canvas.remove(...ordered);
      const group = new Group(ordered);
      canvas.insertAt(index, group);
      canvas.setActiveObject(group);
      canvas.requestRenderAll();
    } finally {
      suppress = false;
    }
    changed();
  }
  /** 解除普通分组并恢复子对象层级，避免把临时多选当作持久分组处理。 */
  function ungroupSelection() {
    const group = canvas?.getActiveObject();
    if (
      !canvas ||
      busy.value ||
      !ready.value ||
      !(group instanceof Group) ||
      group instanceof ActiveSelection ||
      (group as EditableObject).editorLocked
    )
      return;
    const index = canvas.getObjects().indexOf(group);
    suppress = true;
    try {
      canvas.discardActiveObject();
      const objects = group.removeAll();
      canvas.remove(group);
      canvas.insertAt(index, ...objects);
      canvas.setActiveObject(new ActiveSelection(objects, { canvas }));
      canvas.requestRenderAll();
    } finally {
      suppress = false;
    }
    changed();
  }
  /** 校验新画布尺寸后调整工作区；不自动缩放已有对象。 */
  function resize(width: number, height: number) {
    if (!canvas || busy.value || !design.value) return;
    try {
      checkSize(width, height);
      design.value = {
        ...design.value,
        content: { ...design.value.content, width, height },
      };
      fit();
      changed();
    } catch (e) {
      error.value = (e as Error).message;
    }
  }
  /** 按作品实际尺寸将当前对象居中，不使用屏幕视口尺寸定位。 */
  function center() {
    const obj = canvas?.getActiveObject();
    if (!canvas || !obj || busy.value || (obj as EditableObject).editorLocked)
      return;
    obj.setPositionByOrigin(
      new Point(
        design.value!.content.width / 2,
        design.value!.content.height / 2,
      ),
      'center',
      'center',
    );
    obj.setCoords();
    canvas.requestRenderAll();
    changed();
  }
  /** 让后端把历史快照保存为新版本，再重新加载并重置本地撤销历史。 */
  async function restoreHistory(historyId: string) {
    if (!canvas || busy.value || !design.value) return false;
    busy.value = true;
    error.value = '';
    try {
      await studioRequest(`/designs/${id}/history/${historyId}/restore`, {
        method: 'POST',
        body: JSON.stringify({ version: design.value.version }),
      });
      const data = await studioRequest<SavedDesign>(`/designs/${id}`);
      const document = structuredClone(data.content.document);
      await hydrate(document);
      suppress = true;
      await canvas.loadFromJSON(document);
      design.value = data;
      background.value =
        typeof canvas.backgroundColor === 'string'
          ? canvas.backgroundColor
          : '';
      savedJSON = JSON.stringify(canonical());
      history = [savedJSON];
      historyIndex.value = 0;
      historyCount.value = 1;
      dirty.value = false;
      fit();
      editing.sync();
      canvas.requestRenderAll();
      return true;
    } catch (e) {
      error.value =
        (e as Error).message + '；恢复后如加载失败，请刷新页面核对最新版本。';
      return false;
    } finally {
      suppress = false;
      busy.value = false;
    }
  }
  // 先保存当前版本再申请导出检查，确保上报记录对应实际导出的作品。
  /** 先保存未提交修改，再预检并渲染导出；下载触发和结果上报失败分别提示。 */
  async function png(format: 'png' | 'jpeg' = 'png') {
    if (!canvas || !ready.value || busy.value) return;
    if (dirty.value) {
      await save();
      if (dirty.value) return;
    }
    busy.value = true;
    error.value = '';
    let output: StaticCanvas | undefined,
      checkId = '',
      exported = false;
    const eventId = crypto.randomUUID();
    try {
      const check = await studioRequest<{ checkId: string }>(
        `/designs/${id}/export-check`,
        {
          method: 'POST',
          body: JSON.stringify({
            version: design.value!.version,
            format,
            scale: 1,
          }),
        },
      );
      checkId = check.checkId;
      const document = canvas.toObject();
      const content = design.value!.content;
      output = new StaticCanvas(undefined, {
        width: content.width,
        height: content.height,
        enableRetinaScaling: false,
      });
      await output.loadFromJSON(document);
      if (format === 'jpeg' && !output.backgroundColor)
        output.backgroundColor = '#ffffff';
      documentLink(
        output.toDataURL({ format, quality: 0.95, multiplier: 1 }),
        `${design.value!.title}.${format === 'jpeg' ? 'jpg' : 'png'}`,
      ).click();
      exported = true;
      await studioRequest('/export-events', {
        method: 'POST',
        body: JSON.stringify({ eventId, checkId, status: 'succeeded' }),
      });
    } catch (e) {
      error.value = exported
        ? '图片已导出，但导出记录保存失败：' + (e as Error).message
        : (e as Error).message;
      if (checkId && !exported) {
        try {
          await studioRequest('/export-events', {
            method: 'POST',
            body: JSON.stringify({
              eventId,
              checkId,
              status: 'failed',
              errorCode: 'browser_render_failed',
            }),
          });
        } catch {
          /* Preserve the render error. */
        }
      }
    } finally {
      await output?.dispose();
      busy.value = false;
    }
  }
  /** 生成缩略封面资源并按版本绑定到作品，刷新本地版本号和保存基准。 */
  async function updateCover() {
    if (!canvas || !ready.value || busy.value) return;
    if (dirty.value) {
      await save();
      if (dirty.value) return;
    }
    busy.value = true;
    error.value = '';
    let output: StaticCanvas | undefined;
    try {
      const content = design.value!.content;
      output = new StaticCanvas(undefined, {
        width: content.width,
        height: content.height,
        enableRetinaScaling: false,
      });
      await output.loadFromJSON(canvas.toObject());
      const url = output.toDataURL({
        format: 'png',
        multiplier: Math.min(1, 800 / Math.max(content.width, content.height)),
      });
      const blob = await (await fetch(url)).blob();
      const asset = await uploadImage(
        new File([blob], '作品封面.png', { type: 'image/png' }),
      );
      const result = await studioRequest<{ version: number }>(
        `/designs/${id}/cover`,
        {
          method: 'POST',
          body: JSON.stringify({
            version: design.value!.version,
            assetId: asset.id,
          }),
        },
      );
      design.value = {
        ...design.value!,
        version: result.version,
        content: { ...content, coverAssetId: asset.id },
      };
      savedJSON = JSON.stringify(canonical());
      dirty.value = false;
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      await output?.dispose();
      busy.value = false;
    }
  }
  /** 构造带文件名的下载链接，由调用方决定何时触发下载。 */
  function documentLink(href: string, name: string) {
    const link = document.createElement('a');
    link.href = href;
    link.download = name;
    return link;
  }
  /** 处理保存、撤销、选区及方向键操作；文字输入场景保留正常键盘行为。 */
  function keyboard(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      void save();
      return;
    }
    if (
      target.closest('input,textarea,select,[contenteditable="true"]') ||
      (canvas?.getActiveObject() instanceof Textbox &&
        (canvas.getActiveObject() as Textbox).isEditing)
    )
      return;
    if (event.ctrlKey || event.metaKey) {
      const key = event.key.toLowerCase();
      if (key === 'z') {
        event.preventDefault();
        void (event.shiftKey ? redo() : undo());
      } else if (key === 'y') {
        event.preventDefault();
        void redo();
      } else if (key === 'd') {
        event.preventDefault();
        void duplicate();
      } else if (key === 'a') {
        event.preventDefault();
        selectAll();
      } else if (key === 'g') {
        event.preventDefault();
        if (event.shiftKey) ungroupSelection();
        else groupSelection();
      } else if (
        key === 'c' &&
        canvas?.getActiveObject() &&
        !canvas.getActiveObject()?.isType('ActiveSelection')
      ) {
        event.preventDefault();
        void copySelection();
      } else if (key === 'v' && hasClipboard.value) {
        event.preventDefault();
        void pasteSelection();
      }
    } else if (
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key) &&
      canvas?.getActiveObject()
    ) {
      event.preventDefault();
      const step = event.shiftKey ? 10 : 1;
      nudge(
        event.key === 'ArrowLeft'
          ? -step
          : event.key === 'ArrowRight'
          ? step
          : 0,
        event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0,
      );
    } else if (event.key === 'Escape') {
      canvas?.discardActiveObject();
      canvas?.requestRenderAll();
      editing.sync();
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      remove();
    }
  }
  window.addEventListener('keydown', keyboard);
  onBeforeUnmount(() => {
    disposed = true;
    resizeObserver?.disconnect();
    window.removeEventListener('keydown', keyboard);
    window.removeEventListener('beforeunload', unload);
    if (canvas)
      void canvas.dispose().finally(() => blobs.forEach(URL.revokeObjectURL));
    else blobs.forEach(URL.revokeObjectURL);
  });
  return {
    generateLocal,
    ...editing,
    copySelection,
    pasteSelection,
    hasClipboard,
    zoom,
    canUndo,
    canRedo,
    undo,
    redo,
    duplicate,
    applyZoom,
    fit,
    background,
    setBackground,
    resize,
    center,
    selectAll,
    groupSelection,
    ungroupSelection,
    design,
    busy,
    error,
    dirty,
    ready,
    init,
    save,
    addText,
    addRect,
    remove,
    addImage,
    addAsset,
    applyFont,
    local,
    png,
    restoreHistory,
    updateCover,
  };
}
