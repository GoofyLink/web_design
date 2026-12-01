/**
 * @file 把 Fabric 选中对象映射为属性表单，并集中执行图层变更、滤镜、裁剪和排序。
 */
import { shallowRef } from 'vue';
import {
  Canvas,
  FabricImage,
  FabricObject,
  Textbox,
  Shadow,
  filters,
} from 'fabric';
/** 为 Fabric 对象补充编辑器名称、锁定状态及持久化编辑 ID。 */
export type EditableObject = FabricObject & {
  editorId?: string;
  editorLocked?: boolean;
  editorName?: string;
};
/** 图层列表的显示模型，顺序与画布堆叠关系转换后供侧栏展示。 */
export interface LayerInfo {
  id: string;
  name: string;
  kind: string;
  visible: boolean;
  locked: boolean;
  selected: boolean;
}
/** 选中对象表单模型，尺寸为缩放后的像素值，透明度使用百分数。 */
export interface SelectionInfo {
  id: string;
  kind: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  opacity: number;
  flipX: boolean;
  flipY: boolean;
  text: string;
  fontSize: number;
  fill: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  lineHeight: number;
  charSpacing: number;
  align: string;
  cropX: number;
  cropY: number;
  cropWidth: number;
  cropHeight: number;
  originalWidth: number;
  originalHeight: number;
  brightness: number;
  contrast: number;
  saturation: number;
  stroke: string;
  strokeWidth: number;
  shadowEnabled: boolean;
  shadowColor: string;
  shadowBlur: number;
  shadowX: number;
  shadowY: number;
}
/**
 * 把 Fabric 选区和图层映射为属性面板状态，不持有作品保存接口。
 * @param getCanvas 获取当前画布，允许初始化前返回 undefined。
 * @param changed 修改后同步脏状态和撤销历史，由作品编辑器提供。
 * @param blocked 判断是否应阻止修改，例如正在保存或尚未就绪。
 * @param report 向页面报告不可执行的编辑操作。
 */
export function useCanvasEditing(
  getCanvas: () => Canvas | undefined,
  changed: () => void,
  blocked: () => boolean,
  report: (message: string) => void,
) {
  const selected = shallowRef<SelectionInfo>();
  const selectionCount = shallowRef(0);
  const layers = shallowRef<LayerInfo[]>([]);
  /** 读取 Fabric 当前活动对象，不把对象实例复制进表单状态。 */
  const current = () =>
    getCanvas()?.getActiveObject() as EditableObject | undefined;
  /** 为无编辑 ID 的对象分配稳定标识，供图层列表定位。 */
  function identify(obj: EditableObject) {
    if (!obj.editorId) obj.editorId = crypto.randomUUID();
    return obj.editorId;
  }
  /** 从画布重建图层与选区摘要；多选或锁定对象不作为单对象属性表单编辑。 */
  function sync() {
    const canvas = getCanvas();
    if (!canvas) return;
    const active = current();
    selectionCount.value = canvas.getActiveObjects().length;
    layers.value = canvas
      .getObjects()
      .map((raw, index) => {
        const obj = raw as EditableObject;
        return {
          id: identify(obj),
          name:
            obj.editorName ||
            (obj instanceof Textbox
              ? obj.text.slice(0, 18) || '文字'
              : obj instanceof FabricImage
              ? `图片 ${index + 1}`
              : obj.type === 'rect'
              ? `矩形 ${index + 1}`
              : `图层 ${index + 1}`),
          kind: obj.type,
          visible: obj.visible,
          locked: !!(obj as EditableObject).editorLocked,
          selected: obj === active,
        };
      })
      .reverse();
    if (!active || active.isType('ActiveSelection') || active.editorLocked) {
      selected.value = undefined;
      return;
    }
    const text = active instanceof Textbox ? active : undefined,
      image = active instanceof FabricImage ? active : undefined;
    const element = image?.getElement() as HTMLImageElement | undefined;
    selected.value = {
      id: identify(active),
      kind: image
        ? 'image'
        : text
        ? 'text'
        : active.isType('Group')
        ? 'group'
        : 'shape',
      x: Math.round(active.left),
      y: Math.round(active.top),
      width: Math.round(active.width * Math.abs(active.scaleX)),
      height: Math.round(active.height * Math.abs(active.scaleY)),
      angle: Math.round(active.angle),
      opacity: Math.round(active.opacity * 100),
      flipX: active.flipX,
      flipY: active.flipY,
      text: text?.text || '',
      fontSize: text?.fontSize || 32,
      fill: typeof active.fill === 'string' ? active.fill : '#202536',
      bold: text?.fontWeight === 'bold' || text?.fontWeight === 700,
      italic: text?.fontStyle === 'italic',
      underline: text?.underline || false,
      lineHeight: text?.lineHeight || 1.16,
      charSpacing: text?.charSpacing || 0,
      align: text?.textAlign || 'left',
      cropX: image?.cropX || 0,
      cropY: image?.cropY || 0,
      cropWidth: image?.width || 0,
      cropHeight: image?.height || 0,
      originalWidth: element?.naturalWidth || element?.width || 0,
      originalHeight: element?.naturalHeight || element?.height || 0,
      brightness: Math.round(
        Number(
          (
            image?.filters.find((f) => f.type === 'Brightness') as
              | InstanceType<typeof filters.Brightness>
              | undefined
          )?.brightness || 0,
        ) * 100,
      ),
      contrast: Math.round(
        Number(
          (
            image?.filters.find((f) => f.type === 'Contrast') as
              | InstanceType<typeof filters.Contrast>
              | undefined
          )?.contrast || 0,
        ) * 100,
      ),
      saturation: Math.round(
        Number(
          (
            image?.filters.find((f) => f.type === 'Saturation') as
              | InstanceType<typeof filters.Saturation>
              | undefined
          )?.saturation || 0,
        ) * 100,
      ),
      stroke: typeof active.stroke === 'string' ? active.stroke : '#202536',
      strokeWidth: active.stroke ? active.strokeWidth : 0,
      shadowEnabled: !!active.shadow,
      shadowColor: active.shadow?.color || '#000000',
      shadowBlur: active.shadow?.blur || 0,
      shadowX: active.shadow?.offsetX || 0,
      shadowY: active.shadow?.offsetY || 0,
    };
  }
  /** 统一校验编辑状态和锁定条件，修改后更新坐标、重绘、同步表单并记录历史。 */
  function mutate(fn: (obj: EditableObject, canvas: Canvas) => void) {
    const canvas = getCanvas(),
      obj = current();
    if (
      !canvas ||
      !obj ||
      blocked() ||
      obj.editorLocked ||
      obj.isType('ActiveSelection')
    )
      return;
    try {
      fn(obj, canvas);
      obj.setCoords();
      canvas.requestRenderAll();
      sync();
      changed();
    } catch (e) {
      report((e as Error).message);
    }
  }
  /** 校验表单字段并转换为 Fabric 属性；宽高通过缩放实现，可选择保持比例。 */
  function update(
    field: string,
    value: string | number | boolean,
    ratio = true,
  ) {
    mutate((obj) => {
      const n = Number(value);
      if (
        [
          'x',
          'y',
          'width',
          'height',
          'angle',
          'opacity',
          'fontSize',
          'lineHeight',
          'charSpacing',
        ].includes(field) &&
        !Number.isFinite(n)
      )
        throw Error('请输入有效数值');
      if (field === 'width' || field === 'height') {
        if (n < 1 || n > 32768) throw Error('元素宽高须为 1–32768');
        const key = field === 'width' ? 'scaleX' : 'scaleY',
          base = field === 'width' ? obj.width : obj.height;
        const scale = n / Math.max(1, base),
          factor = scale / obj[key];
        obj.set(key, scale);
        if (ratio)
          obj.set(
            field === 'width' ? 'scaleY' : 'scaleX',
            obj[field === 'width' ? 'scaleY' : 'scaleX'] * factor,
          );
      } else if (field === 'x' || field === 'y') {
        if (Math.abs(n) > 100000) throw Error('坐标超出范围');
        obj.set(field === 'x' ? 'left' : 'top', n);
      } else if (field === 'angle') obj.rotate(((n % 360) + 360) % 360);
      else if (field === 'opacity')
        obj.set('opacity', Math.min(100, Math.max(0, n)) / 100);
      else if (field === 'fill') obj.set('fill', String(value));
      else if (obj instanceof Textbox) {
        if (field === 'text') {
          if (String(value).length > 10000) throw Error('文字最多 10000 字');
          obj.set('text', String(value));
        } else if (field === 'fontSize') {
          if (n < 1 || n > 1000) throw Error('字号须为 1–1000');
          obj.set('fontSize', n);
        } else if (field === 'bold')
          obj.set('fontWeight', value ? 'bold' : 'normal');
        else if (field === 'italic')
          obj.set('fontStyle', value ? 'italic' : 'normal');
        else if (field === 'underline') obj.set('underline', Boolean(value));
        else if (field === 'lineHeight') {
          if (n < 0.5 || n > 5) throw Error('行距须为 0.5–5 倍');
          obj.set('lineHeight', n);
        } else if (field === 'charSpacing') {
          if (n < -200 || n > 2000)
            throw Error('字距须为 -200–2000（千分之一 em）');
          obj.set('charSpacing', n);
        } else if (field === 'align') obj.set('textAlign', String(value));
      }
    });
  }
  /** 切换当前对象的水平或垂直翻转，复用统一变更流程。 */
  function flip(axis: 'X' | 'Y') {
    mutate((obj) =>
      obj.set(
        axis === 'X' ? 'flipX' : 'flipY',
        !obj[axis === 'X' ? 'flipX' : 'flipY'],
      ),
    );
  }
  /** 把 -100 至 100 的界面值转换成滤镜参数，只替换对应色彩调整滤镜。 */
  function adjustImage(
    field: 'brightness' | 'contrast' | 'saturation',
    value: number,
  ) {
    mutate((obj) => {
      if (!(obj instanceof FabricImage)) return;
      if (!Number.isFinite(value) || value < -100 || value > 100)
        throw Error('调整值须为 -100–100');
      const Filter =
        field === 'brightness'
          ? filters.Brightness
          : field === 'contrast'
          ? filters.Contrast
          : filters.Saturation;
      obj.filters = obj.filters.filter((item) => item.type !== Filter.type);
      if (value !== 0) obj.filters.push(new Filter({ [field]: value / 100 }));
      obj.applyFilters();
    });
  }
  /** 移除亮度、对比度和饱和度调整，保留其他效果。 */
  function resetImageAdjustments() {
    mutate((obj) => {
      if (!(obj instanceof FabricImage)) return;
      obj.filters = obj.filters.filter(
        (item) => !['Brightness', 'Contrast', 'Saturation'].includes(item.type),
      );
      obj.applyFilters();
    });
  }
  /** 将当前对象顺时针旋转 90 度，并规范到一周范围。 */
  function rotate() {
    mutate((obj) => obj.rotate((obj.angle + 90) % 360));
  }
  /** 校验描边和阴影参数，再更新对象外观，避免无效颜色或越界数值。 */
  function appearance(field: string, value: string | number | boolean) {
    mutate((obj) => {
      if (field === 'stroke' || field === 'shadowColor') {
        if (!/^#[0-9a-f]{6}$/i.test(String(value)))
          throw Error('请选择有效颜色');
      } else if (field !== 'shadowEnabled') {
        const n = Number(value);
        const min = field === 'shadowX' || field === 'shadowY' ? -200 : 0;
        if (!Number.isFinite(n) || n < min || n > 200)
          throw Error('效果参数超出范围');
      }
      if (field === 'stroke') obj.set('stroke', String(value));
      else if (field === 'strokeWidth')
        obj.set({
          strokeWidth: Number(value),
          stroke: obj.stroke || '#202536',
          strokeUniform: true,
        });
      else {
        const old = obj.shadow;
        const shadow = new Shadow({
          color: old?.color || '#000000',
          blur: old?.blur ?? 12,
          offsetX: old?.offsetX ?? 4,
          offsetY: old?.offsetY ?? 4,
        });
        if (field === 'shadowColor') shadow.color = String(value);
        if (field === 'shadowBlur') shadow.blur = Number(value);
        if (field === 'shadowX') shadow.offsetX = Number(value);
        if (field === 'shadowY') shadow.offsetY = Number(value);
        obj.set('shadow', field === 'shadowEnabled' && !value ? null : shadow);
      }
    });
  }
  /** 应用命名的外观或图片预设，通过统一变更入口同步画布历史。 */
  function preset(name: string) {
    const presets: Record<string, [number, number, number]> = {
      original: [0, 0, 0],
      mono: [0, 10, -100],
      bright: [10, 8, 10],
      soft: [8, -15, -15],
      vivid: [0, 15, 25],
    };
    const values = presets[name];
    if (!values) return;
    mutate((obj) => {
      if (!(obj instanceof FabricImage)) return;
      obj.filters = obj.filters.filter(
        (f) => !['Brightness', 'Contrast', 'Saturation'].includes(f.type),
      );
      if (values[0])
        obj.filters.push(
          new filters.Brightness({ brightness: values[0] / 100 }),
        );
      if (values[1])
        obj.filters.push(new filters.Contrast({ contrast: values[1] / 100 }));
      if (values[2])
        obj.filters.push(
          new filters.Saturation({ saturation: values[2] / 100 }),
        );
      obj.applyFilters();
    });
  }
  /** 以作品画布边界计算对象对齐位置，区别于视口居中。 */
  function alignCanvas(direction: string) {
    mutate((obj, c) => {
      const bounds = obj.getBoundingRect(),
        v = c.viewportTransform;
      const w = c.width / v[0],
        h = c.height / v[3];
      const dx =
        direction === 'left'
          ? -bounds.left
          : direction === 'centerX'
          ? w / 2 - bounds.left - bounds.width / 2
          : direction === 'right'
          ? w - bounds.left - bounds.width
          : 0;
      const dy =
        direction === 'top'
          ? -bounds.top
          : direction === 'centerY'
          ? h / 2 - bounds.top - bounds.height / 2
          : direction === 'bottom'
          ? h - bounds.top - bounds.height
          : 0;
      obj.set({ left: obj.left + dx, top: obj.top + dy });
    });
  }
  /** 修改图层显示名称，不改变对象的资源 ID 或类型。 */
  function rename(id: string, name: string) {
    const c = getCanvas(),
      obj = c
        ?.getObjects()
        .find((o) => (o as EditableObject).editorId === id) as
        | EditableObject
        | undefined;
    if (!obj || blocked()) return;
    const text = name.trim();
    if (!text || text.length > 80) {
      report('图层名称须为 1–80 个字符');
      return;
    }
    obj.editorName = text;
    sync();
    changed();
  }
  /** 调整当前对象的堆叠次序，并更新侧栏图层显示。 */
  function order(direction: 'up' | 'down' | 'top' | 'bottom') {
    mutate((obj, c) => {
      if (direction === 'up') c.bringObjectForward(obj);
      else if (direction === 'down') c.sendObjectBackwards(obj);
      else if (direction === 'top') c.bringObjectToFront(obj);
      else c.sendObjectToBack(obj);
    });
  }
  /** 校验原图裁剪范围并更新图片裁剪参数，保持对象可继续编辑。 */
  function crop(x: number, y: number, width: number, height: number) {
    mutate((obj) => {
      if (!(obj instanceof FabricImage)) return;
      const element = obj.getElement() as HTMLImageElement;
      const w = element.naturalWidth || element.width,
        h = element.naturalHeight || element.height;
      if (
        ![x, y, width, height].every(Number.isInteger) ||
        x < 0 ||
        y < 0 ||
        width < 1 ||
        height < 1 ||
        x + width > w ||
        y + height > h
      )
        throw Error('裁剪范围必须位于原图以内，宽高至少为 1 像素');
      const center = obj.getCenterPoint();
      obj.set({ cropX: x, cropY: y, width, height });
      obj.setPositionByOrigin(center, 'center', 'center');
    });
  }
  /** 根据目标比例计算图片裁剪区域，复用裁剪校验流程。 */
  function cropRatio(ratio: number) {
    const info = selected.value;
    if (!info || info.kind !== 'image') return;
    const w = info.originalWidth,
      h = info.originalHeight;
    const width = ratio === 0 ? w : Math.min(w, Math.round(h * ratio));
    const height = ratio === 0 ? h : Math.min(h, Math.round(w / ratio));
    crop(
      Math.floor((w - width) / 2),
      Math.floor((h - height) / 2),
      width,
      height,
    );
  }
  /** 根据编辑 ID 选择画布对象并同步属性面板。 */
  function select(id: string) {
    const c = getCanvas(),
      obj = c
        ?.getObjects()
        .find((obj) => (obj as EditableObject).editorId === id) as
        | EditableObject
        | undefined;
    if (!c || !obj || blocked()) return;
    if (!obj.visible || obj.editorLocked) {
      report(obj.editorLocked ? '请先解锁此图层' : '请先显示此图层');
      return;
    }
    c.setActiveObject(obj);
    c.requestRenderAll();
    sync();
  }
  /** 切换指定图层的显示或锁定状态，并更新画布交互能力。 */
  function toggle(id: string, key: 'visible' | 'locked') {
    const c = getCanvas(),
      obj = c
        ?.getObjects()
        .find((obj) => (obj as EditableObject).editorId === id) as
        | EditableObject
        | undefined;
    if (!c || !obj || blocked()) return;
    c.discardActiveObject();
    if (key === 'visible') obj.set('visible', !obj.visible);
    else {
      obj.editorLocked = !obj.editorLocked;
      obj.set({ selectable: !obj.editorLocked, evented: !obj.editorLocked });
    }
    c.requestRenderAll();
    sync();
    changed();
  }
  return {
    selected,
    selectionCount,
    layers,
    sync,
    update,
    flip,
    rotate,
    order,
    crop,
    cropRatio,
    select,
    toggle,
    adjustImage,
    resetImageAdjustments,
    appearance,
    preset,
    alignCanvas,
    rename,
  };
}
