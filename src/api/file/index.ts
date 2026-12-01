/**
 * @file 旧服务的文件上传和服务端转换请求，与 Studio 素材 API 分开维护。
 */
import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { UploadResult, ExportData, ExportResult } from './types';

/**
 * 上传文件
 *
 * @param file
 */
export function uploadFile(
  file: File,
  type: string,
): AxiosPromise<UploadResult> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('type', type);
  return request({
    url: '/api/design/parse/file',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
}

/**
 * 导出文件
 *
 * @param file
 */
export function exportFile(data: ExportData): AxiosPromise<ExportResult> {
  return request({
    url: '/api/design/export/file',
    method: 'post',
    data,
  });
}
