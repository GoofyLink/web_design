/**
 * @file 旧编辑器的条码对象扩展；序列化字段与 Fabric 类型注册需同步维护。
 */
import {
  Object as FabricObject,
  Image,
  classRegistry,
  ImageSource,
} from 'fabric';
import { BarcodeProps } from '@/types/canvas';

export class BarCode extends Image {
  constructor(element: ImageSource, options?: FabricObject<BarcodeProps>) {
    super(element, { filters: [], ...options });
  }
}

classRegistry.setClass(BarCode, 'BarCode');
