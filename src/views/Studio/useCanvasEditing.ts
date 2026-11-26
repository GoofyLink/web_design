import { shallowRef } from "vue";
import { Canvas, FabricImage, FabricObject, Textbox } from "fabric";
export type EditableObject = FabricObject & {
  editorId?: string;
  editorLocked?: boolean;
};
export interface LayerInfo {
  id: string;
  name: string;
  kind: string;
  visible: boolean;
  locked: boolean;
  selected: boolean;
}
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
  align: string;
  cropX: number;
  cropY: number;
  cropWidth: number;
  cropHeight: number;
  originalWidth: number;
  originalHeight: number;
}
export function useCanvasEditing(
  getCanvas: () => Canvas | undefined,
  changed: () => void,
  blocked: () => boolean,
  report: (message: string) => void
) {
  const selected = shallowRef<SelectionInfo>();
  const layers = shallowRef<LayerInfo[]>([]);
  const current = () =>
    getCanvas()?.getActiveObject() as EditableObject | undefined;
  function identify(obj: EditableObject) {
    if (!obj.editorId) obj.editorId = crypto.randomUUID();
    return obj.editorId;
  }
  function sync() {
    const canvas = getCanvas();
    if (!canvas) return;
    const active = current();
    layers.value = canvas
      .getObjects()
      .map((raw, index) => {
        const obj = raw as EditableObject;
        return {
          id: identify(obj),
          name:
            obj instanceof Textbox
              ? obj.text.slice(0, 18) || "文字"
              : obj instanceof FabricImage
              ? `图片 ${index + 1}`
              : obj.type === "rect"
              ? `矩形 ${index + 1}`
              : `图层 ${index + 1}`,
          kind: obj.type,
          visible: obj.visible,
          locked: !!(obj as EditableObject).editorLocked,
          selected: obj === active,
        };
      })
      .reverse();
    if (!active || active.isType("ActiveSelection") || active.editorLocked) {
      selected.value = undefined;
      return;
    }
    const text = active instanceof Textbox ? active : undefined,
      image = active instanceof FabricImage ? active : undefined;
    const element = image?.getElement() as HTMLImageElement | undefined;
    selected.value = {
      id: identify(active),
      kind: image ? "image" : text ? "text" : "shape",
      x: Math.round(active.left),
      y: Math.round(active.top),
      width: Math.round(active.width * Math.abs(active.scaleX)),
      height: Math.round(active.height * Math.abs(active.scaleY)),
      angle: Math.round(active.angle),
      opacity: Math.round(active.opacity * 100),
      flipX: active.flipX,
      flipY: active.flipY,
      text: text?.text || "",
      fontSize: text?.fontSize || 32,
      fill: typeof active.fill === "string" ? active.fill : "#202536",
      bold: text?.fontWeight === "bold" || text?.fontWeight === 700,
      align: text?.textAlign || "left",
      cropX: image?.cropX || 0,
      cropY: image?.cropY || 0,
      cropWidth: image?.width || 0,
      cropHeight: image?.height || 0,
      originalWidth: element?.naturalWidth || element?.width || 0,
      originalHeight: element?.naturalHeight || element?.height || 0,
    };
  }
  function mutate(fn: (obj: EditableObject, canvas: Canvas) => void) {
    const canvas = getCanvas(),
      obj = current();
    if (
      !canvas ||
      !obj ||
      blocked() ||
      obj.editorLocked ||
      obj.isType("ActiveSelection")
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
  function update(
    field: string,
    value: string | number | boolean,
    ratio = true
  ) {
    mutate((obj) => {
      const n = Number(value);
      if (
        ["x", "y", "width", "height", "angle", "opacity", "fontSize"].includes(
          field
        ) &&
        !Number.isFinite(n)
      )
        throw Error("请输入有效数值");
      if (field === "width" || field === "height") {
        if (n < 1 || n > 32768) throw Error("元素宽高须为 1–32768");
        const key = field === "width" ? "scaleX" : "scaleY",
          base = field === "width" ? obj.width : obj.height;
        const scale = n / Math.max(1, base),
          factor = scale / obj[key];
        obj.set(key, scale);
        if (ratio)
          obj.set(
            field === "width" ? "scaleY" : "scaleX",
            obj[field === "width" ? "scaleY" : "scaleX"] * factor
          );
      } else if (field === "x" || field === "y") {
        if (Math.abs(n) > 100000) throw Error("坐标超出范围");
        obj.set(field === "x" ? "left" : "top", n);
      } else if (field === "angle") obj.rotate(((n % 360) + 360) % 360);
      else if (field === "opacity")
        obj.set("opacity", Math.min(100, Math.max(0, n)) / 100);
      else if (field === "fill") obj.set("fill", String(value));
      else if (obj instanceof Textbox) {
        if (field === "text") {
          if (String(value).length > 10000) throw Error("文字最多 10000 字");
          obj.set("text", String(value));
        } else if (field === "fontSize") {
          if (n < 1 || n > 1000) throw Error("字号须为 1–1000");
          obj.set("fontSize", n);
        } else if (field === "bold")
          obj.set("fontWeight", value ? "bold" : "normal");
        else if (field === "align") obj.set("textAlign", String(value));
      }
    });
  }
  function flip(axis: "X" | "Y") {
    mutate((obj) =>
      obj.set(
        axis === "X" ? "flipX" : "flipY",
        !obj[axis === "X" ? "flipX" : "flipY"]
      )
    );
  }
  function rotate() {
    mutate((obj) => obj.rotate((obj.angle + 90) % 360));
  }
  function order(direction: "up" | "down" | "top" | "bottom") {
    mutate((obj, c) => {
      if (direction === "up") c.bringObjectForward(obj);
      else if (direction === "down") c.sendObjectBackwards(obj);
      else if (direction === "top") c.bringObjectToFront(obj);
      else c.sendObjectToBack(obj);
    });
  }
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
        throw Error("裁剪范围必须位于原图以内，宽高至少为 1 像素");
      const center = obj.getCenterPoint();
      obj.set({ cropX: x, cropY: y, width, height });
      obj.setPositionByOrigin(center, "center", "center");
    });
  }
  function cropRatio(ratio: number) {
    const info = selected.value;
    if (!info || info.kind !== "image") return;
    const w = info.originalWidth,
      h = info.originalHeight;
    const width = ratio === 0 ? w : Math.min(w, Math.round(h * ratio));
    const height = ratio === 0 ? h : Math.min(h, Math.round(w / ratio));
    crop(
      Math.floor((w - width) / 2),
      Math.floor((h - height) / 2),
      width,
      height
    );
  }
  function select(id: string) {
    const c = getCanvas(),
      obj = c
        ?.getObjects()
        .find((obj) => (obj as EditableObject).editorId === id) as
        | EditableObject
        | undefined;
    if (!c || !obj || blocked()) return;
    if (!obj.visible || obj.editorLocked) {
      report(obj.editorLocked ? "请先解锁此图层" : "请先显示此图层");
      return;
    }
    c.setActiveObject(obj);
    c.requestRenderAll();
    sync();
  }
  function toggle(id: string, key: "visible" | "locked") {
    const c = getCanvas(),
      obj = c
        ?.getObjects()
        .find((obj) => (obj as EditableObject).editorId === id) as
        | EditableObject
        | undefined;
    if (!c || !obj || blocked()) return;
    c.discardActiveObject();
    if (key === "visible") obj.set("visible", !obj.visible);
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
  };
}
