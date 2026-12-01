/**
 * @file 旧服务的渐变配色请求；复用旧 Axios 响应约定。
 */
import request from '@/utils/request';
import { AxiosPromise } from 'axios';
/** 查询旧服务渐变底纹配色数据。 */
export function getColorShading(): any {
  return request({
    url: 'resource/color/shading.json',
    method: 'get',
  });
}
