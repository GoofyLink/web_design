/**
 * @file 按字体资源申请访问票据并加载 FontFace，以资源 ID 缓存加载任务。
 */
import { studioRequest } from './useStudioSession';
const fonts = new Map<string, Promise<string>>();
/**
 * 将有权访问的字体资产注册到 document.fonts，返回可用于画布的字体族名。
 * 同一 ID 共享加载 Promise；失败时移除缓存，使下一次操作能够重新申请凭证。
 */
export function loadDesignFont(id: string): Promise<string> {
  if (!/^\d+$/.test(id)) return Promise.reject(new Error('字体编号无效'));
  const existing = fonts.get(id);
  if (existing) return existing;
  const pending = (async () => {
    const ticket = await studioRequest<{ url: string }>(
      `/assets/${id}/access-url`,
      { method: 'POST' },
    );
    if (!ticket.url.startsWith('/api/v1/')) throw new Error('字体地址无效');
    const response = await fetch(ticket.url);
    if (!response.ok) throw new Error('字体加载失败，请重试');
    const family = `asset-font-${id}`;
    const font = await new FontFace(
      family,
      await response.arrayBuffer(),
    ).load();
    document.fonts.add(font);
    return family;
  })().catch((error) => {
    fonts.delete(id);
    throw error;
  });
  fonts.set(id, pending);
  return pending;
}
