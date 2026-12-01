/**
 * @file 旧素材服务图片与插画的分页和分类请求。
 */
import request from '@/utils/request';
import {
  QueryPgaes,
  QueryCategory,
  ImagePageResult,
  ImageCategoryResult,
} from './types';
import { AxiosPromise } from 'axios';

/** 按分页及筛选参数查询旧图片素材服务。 */
export function getImagePages(
  params?: QueryPgaes,
): AxiosPromise<ImagePageResult> {
  return request({
    url: 'api/design/image/page',
    method: 'get',
    params,
  });
}

/** 查询旧图片素材服务的分类列表。 */
export function getImageCategory(
  params?: QueryCategory,
): AxiosPromise<ImageCategoryResult> {
  return request({
    url: 'api/design/image/category',
    method: 'get',
    params,
  });
}

/** 按分页及筛选参数查询旧插画素材服务。 */
export function getIllustrationPages(
  params?: QueryPgaes,
): AxiosPromise<ImagePageResult> {
  return request({
    url: 'api/design/illustration/page',
    method: 'get',
    params,
  });
}

/** 查询旧插画素材服务的分类列表。 */
export function getIllustrationCategory(
  params?: QueryCategory,
): AxiosPromise<ImageCategoryResult> {
  return request({
    url: 'api/design/illustration/category',
    method: 'get',
    params,
  });
}
