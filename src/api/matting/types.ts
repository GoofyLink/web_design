/**
 * @file 旧抠图上传结果及图片尺寸结构。
 */
export interface ImageSize {
  width: number;
  height: number;
}

export interface UploadResult {
  code: number;
  msg: string;
  resultImage: string;
  maskImage: string;
  size: ImageSize;
  time: string;
}
