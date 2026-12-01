/**
 * @file 旧素材服务的字体列表请求。
 */
import request from '@/utils/request';
import { QueryFont, FontInfoResult } from './types';
import { AxiosPromise } from 'axios';

/** 根据查询参数读取旧服务字体信息，保留 Axios 响应结构。 */
export const getFontInfo = (
  params?: QueryFont,
): AxiosPromise<FontInfoResult> => {
  return request({
    url: 'api/design/font/info',
    method: 'get',
    params,
  });
};
