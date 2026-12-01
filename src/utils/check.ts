/**
 * @file Fabric 对象类型守卫，用于分支判断和 TypeScript 类型收窄。
 */
import {
  Object as FabricObject,
  ActiveSelection,
  Gradient,
  Pattern,
  Text,
  Group,
  Canvas,
  Circle,
} from 'fabric';
import { util as utilOrgin, Group as NativeGroup } from 'fabric';

/** 识别 Fabric 临时多选容器，区别于已持久化的组合对象。 */
const isActiveSelection = (thing: unknown): thing is ActiveSelection => {
  return thing instanceof ActiveSelection;
};

/** 识别圆形对象以启用对应的半径属性操作。 */
const isCircle = (thing: unknown): thing is Circle => {
  return thing instanceof Circle;
};

/** 识别扩展分组对象，供组合及递归处理使用。 */
const isGroup = (thing?: unknown): thing is Group => {
  return thing instanceof Group;
};

/** 判断对象是否提供集合式子对象操作。 */
const isCollection = (
  thing?: unknown,
): thing is Group | ActiveSelection | Canvas => {
  return !!thing && Array.isArray((thing as Group)._objects);
};

/** 识别 Fabric 原生分组类型，区别于编辑器扩展类。 */
const isNativeGroup = (thing?: unknown): thing is NativeGroup => {
  return thing instanceof NativeGroup;
};

/** 判断填充值是否为渐变对象，避免按颜色字符串处理。 */
const isGradient = (thing: unknown): thing is Gradient<'linear' | 'radial'> => {
  return thing instanceof Gradient;
};

/** 判断填充值是否为图案对象，供图片填充控件处理。 */
const isPattern = (thing: unknown): thing is Pattern => {
  return thing instanceof Pattern;
};

/** 识别可进行文字样式操作的 Fabric 对象。 */
const isTextObject = (thing?: FabricObject): thing is Text => {
  return !!thing && thing.isType('Text', 'IText', 'Textbox', 'ArcText');
};

// const isFiller = (filler: TFiller | string | null): filler is TFiller => {
//     return !!filler && (filler as TFiller).toLive !== undefined
// }

// const isSerializableFiller = (filler: TFiller | string | null): filler is TFiller => {
//     return !!filler && typeof (filler as TFiller).toObject === 'function'
// }

export const check = {
  isCollection,
  isGradient,
  isPattern,
  isActiveSelection,
  isTextObject,
  isGroup,
  isNativeGroup,
  isCircle,
};
