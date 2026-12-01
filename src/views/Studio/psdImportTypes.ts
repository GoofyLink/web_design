/**
 * @file 定义 PSD 主线程与 Worker 的消息数据：导入模式、位图图层及解析结果。
 */

/** 选择保留可导入图层或使用合成图的导入方式。 */
export type PsdImportMode = 'layers' | 'composite';
/** PSD 图层栅格化后的位图、位置及显示信息。 */
export interface PsdBitmapLayer {
  name: string;
  left: number;
  top: number;
  width: number;
  height: number;
  opacity: number;
  visible: boolean;
  blob: Blob;
}
/** Worker 返回的画布尺寸、合成图及可导入图层集合。 */
export interface PsdImportResult {
  width: number;
  height: number;
  layers: PsdBitmapLayer[];
  cover?: Blob;
}
