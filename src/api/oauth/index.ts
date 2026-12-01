/**
 * @file 旧版验证码、注册及第三方 OAuth 接口；不用于公司内部账号开通。
 */
import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import {
  OauthWechatResult,
  ImageCaptchaResult,
  EmailCaptchaResult,
  OauthVerifyData,
  OauthCheckData,
  OauthGithubResult,
  CodeParams,
  EmailData,
  OauthUserResult,
  OauthRegisterResult,
} from './types';

/** 请求旧认证服务的图片验证码。 */
export function imageCaptcha(): AxiosPromise<ImageCaptchaResult> {
  return request({
    url: '/api/oauth/captcha/image',
    method: 'get',
  });
}

/** 向旧认证服务提交邮箱验证码发送请求。 */
export function emailCaptcha(
  data: EmailData,
): AxiosPromise<EmailCaptchaResult> {
  return request({
    url: '/api/oauth/captcha/email',
    method: 'post',
    data,
  });
}

/** 调用旧版注册接口；当前内部账号开通不走此入口。 */
export function oauthRegister(
  data: OauthVerifyData,
): AxiosPromise<OauthRegisterResult> {
  return request({
    url: '/api/oauth/register',
    method: 'post',
    data,
  });
}

/** 调用旧版登录接口，响应遵循旧 Axios 契约。 */
export function oauthLogin(
  data: OauthVerifyData,
): AxiosPromise<OauthUserResult> {
  return request({
    url: '/api/oauth/login',
    method: 'post',
    data,
  });
}

/** 获取旧版微信登录凭据或入口信息。 */
export function oauthWechat(): AxiosPromise<OauthWechatResult> {
  return request({
    url: '/api/oauth/token/wechat',
    method: 'post',
  });
}

/** 获取旧版 GitHub 授权入口所需信息。 */
export function oauthTokenGithub(): AxiosPromise<OauthGithubResult> {
  return request({
    url: '/api/oauth/github/token',
    method: 'get',
  });
}

/** 提交 GitHub 回调参数换取旧版用户会话。 */
export function oauthCallbackGithub(
  params: CodeParams,
): AxiosPromise<OauthUserResult> {
  return request({
    url: '/api/oauth/github/callback',
    method: 'get',
    params,
  });
}
