/**
 * @file 把 Fabric 原点名称或数值转换为相对中心的偏移。
 */
import { TOriginX, TOriginY } from '@/types/typedefs';

const originOffset = {
  left: -0.5,
  top: -0.5,
  center: 0,
  bottom: 0.5,
  right: 0.5,
};
/**
 * Resolves origin value relative to center
 * @private
 * @param {TOriginX | TOriginY} originValue originX / originY
 * @returns number
 */

export const resolveOrigin = (
  originValue: TOriginX | TOriginY | number,
): number =>
  typeof originValue === 'string'
    ? originOffset[originValue]
    : originValue - 0.5;
