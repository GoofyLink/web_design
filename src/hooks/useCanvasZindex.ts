/**
 * @file 变更旧编辑器选中元素的图层顺序并触发画布重绘。
 */
import {
  WorkSpaceClipType,
  WorkSpaceDrawType,
  WorkSpaceMaskType,
  WorkSpaceSafeType,
} from '@/configs/canvas';
import { CanvasElement } from '@/types/canvas';
import { Canvas } from 'fabric/fabric-impl';

/** 返回图层排序操作，使用工作区辅助对象规则维护可编辑层级。 */
export default () => {
  const setZindex = (canvas: Canvas) => {
    canvas.sendObjectToBack(
      canvas
        .getObjects()
        .filter((ele) => (ele as CanvasElement).id === WorkSpaceDrawType)[0],
    );
    canvas.bringObjectToFront(
      canvas
        .getObjects()
        .filter((ele) => (ele as CanvasElement).id === WorkSpaceMaskType)[0],
    );
    canvas.bringObjectToFront(
      canvas
        .getObjects()
        .filter((ele) => (ele as CanvasElement).id === WorkSpaceClipType)[0],
    );
    canvas.bringObjectToFront(
      canvas
        .getObjects()
        .filter((ele) => (ele as CanvasElement).id === WorkSpaceSafeType)[0],
    );
  };
  return {
    setZindex,
  };
};
