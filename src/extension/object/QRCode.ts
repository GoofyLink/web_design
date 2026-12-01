/**
 * @file 旧编辑器的二维码对象扩展；序列化字段与 Fabric 类型注册需同步维护。
 */
import {
  Object as FabricObject,
  Image,
  classRegistry,
  ImageSource,
} from 'fabric';
import { QRCodeProps } from '@/types/canvas';

export class QRCode extends Image {
  constructor(element: ImageSource, options?: FabricObject<QRCodeProps>) {
    super(element, { filters: [], ...options });
  }
}

classRegistry.setClass(QRCode, 'QRCode');
