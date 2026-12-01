/**
 * @file 旧模板服务的列表、详情及模板内容请求。
 */
import { AxiosPromise } from 'axios';
import request from '@/utils/request';
import { PageParams, infoParams, TemplateResult, TemplateInfo } from './types';

/** 分页获取旧服务模板摘要，区别于 Go Studio 模板目录。 */
export const getTemplateInfoPages = (
  params: PageParams,
): AxiosPromise<TemplateResult> => {
  return request({
    url: '/api/design/template/info/pages',
    method: 'get',
    params,
  });
};

/** 分页获取旧服务模板详情数据。 */
export const getTemplateDetailPages = (
  params: PageParams,
): AxiosPromise<TemplateResult> => {
  return request({
    url: '/api/design/template/detail/pages',
    method: 'get',
    params,
  });
};

/** 按查询参数读取旧服务模板文档内容。 */
export const getTemplateData = (pk: number): AxiosPromise<TemplateInfo> => {
  return request({
    url: `/api/design/template/data/${pk}`,
    method: 'get',
  });
};
