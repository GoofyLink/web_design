import { readonly, ref } from 'vue';
export interface StudioUser {
  id: string;
  username: string;
  nickname: string;
  avatar?: string;
  status: string;
}
const user = ref<StudioUser | null>(null);
const token = ref(sessionStorage.getItem('design-user-token') || '');
let refreshTask: Promise<void> | undefined;
let initTask: Promise<void> | undefined;
function setToken(value: string) {
  token.value = value;
  if (value) sessionStorage.setItem('design-user-token', value);
  else {
    sessionStorage.removeItem('design-user-token');
    user.value = null;
  }
}
// 多个请求同时过期时共享一次刷新，避免轮换令牌相互覆盖。
async function refresh() {
  if (!refreshTask)
    refreshTask = (async () => {
      const response = await fetch('/api/v1/auth/refresh', {
        method: 'POST',
        credentials: 'same-origin',
      });
      const result = await response.json();
      if (!response.ok || result.code !== 0) {
        setToken('');
        throw new Error(result.message || '请重新登录');
      }
      setToken(result.data.accessToken);
    })().finally(() => {
      refreshTask = undefined;
    });
  return refreshTask;
}
/**
 * 调用用户端 JSON API，返回业务 envelope 中的 data。
 * @param path 相对 /api/v1 的路径，须以 / 开头。
 * @param options fetch 参数；FormData 不手动设置 Content-Type，以保留 boundary。
 * @param retry 非认证接口遇到 401 最多刷新并重试一次，避免循环刷新。
 * @throws 网络、登录或业务错误，由页面统一展示 message。
 */
export async function studioRequest<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (token.value) headers.set('Authorization', `Bearer ${token.value}`);
  if (options.body && !(options.body instanceof FormData))
    headers.set('Content-Type', 'application/json');
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      ...options,
      headers,
      credentials: 'same-origin',
    });
  } catch {
    throw new Error('暂时连接不上服务，请稍后重试');
  }
  if (response.status === 401 && retry && !path.startsWith('/auth/')) {
    await refresh();
    return studioRequest<T>(path, options, false);
  }
  const result = await response
    .json()
    .catch(() => ({ message: '服务返回异常，请检查后端是否已启动' }));
  if (!response.ok || result.code !== 0) {
    if (response.status === 401 && !path.startsWith('/auth/login'))
      setToken('');
    throw new Error(result.message || '请求未完成，请重试');
  }
  return result.data as T;
}
/** 下载二进制结果；认证失败最多刷新一次，不将 Blob 当 JSON envelope 解析。 */
export async function studioDownload(
  path: string,
  retry = true,
): Promise<Blob> {
  const response = await fetch(`/api/v1${path}`, {
    headers: token.value ? { Authorization: `Bearer ${token.value}` } : {},
    credentials: 'same-origin',
  });
  if (response.status === 401 && retry) {
    await refresh();
    return studioDownload(path, false);
  }
  if (!response.ok) {
    if (response.status === 401) setToken('');
    const result = await response.json().catch(() => ({}));
    throw new Error(result.message || '下载失败，请重试');
  }
  return response.blob();
}
/** 各页面共享账户状态与初始化任务；仅通过登录、刷新和退出流程修改令牌。 */
export function useStudioSession() {
  async function init() {
    if (!initTask)
      initTask = (async () => {
        try {
          if (!token.value) await refresh();
          user.value = await studioRequest<StudioUser>('/me');
        } catch {
          setToken('');
        }
      })();
    return initTask;
  }
  async function login(username: string, password: string) {
    await init();
    const data = await studioRequest<{ accessToken: string }>(
      '/auth/login',
      { method: 'POST', body: JSON.stringify({ username, password }) },
      false,
    );
    setToken(data.accessToken);
    try {
      user.value = await studioRequest<StudioUser>('/me');
    } catch (error) {
      setToken('');
      throw error;
    }
  }
  async function logout() {
    await studioRequest('/auth/logout', { method: 'POST' }, false);
    setToken('');
  }
  async function reloadProfile() {
    const me = await studioRequest<StudioUser>('/me');
    user.value = me;
    return me;
  }
  function clearSession() {
    setToken('');
    initTask = undefined;
  }
  return {
    user: readonly(user),
    init,
    login,
    logout,
    reloadProfile,
    clearSession,
  };
}
