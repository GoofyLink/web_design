/**
 * @file 在当前浏览器会话暂存 AI 描述及参考图片元数据，供入口与编辑页衔接。
 */

/** AI 入口暂存的描述和参考图信息，供编辑页面继续使用。 */
export interface AiDraft {
  prompt: string;
  providerId: string;
  referenceName: string;
}
/** 按作品 ID 生成会话缓存键，避免不同作品的描述相互覆盖。 */
const key = (id: string) => `design-ai-draft:${id}`;
/** 读取当前标签页的作品描述草稿；损坏或缺失的缓存回退为空，不阻止打开作品。 */
export function readAiDraft(id: string): AiDraft {
  try {
    const data = JSON.parse(sessionStorage.getItem(key(id)) || '{}');
    return {
      prompt: typeof data.prompt === 'string' ? data.prompt.slice(0, 2000) : '',
      providerId: typeof data.providerId === 'string' ? data.providerId : '',
      referenceName:
        typeof data.referenceName === 'string' ? data.referenceName : '',
    };
  } catch {
    return { prompt: '', providerId: '', referenceName: '' };
  }
}
/** 仅写 sessionStorage，不等于保存服务端作品，也不会发起模型调用。 */
export function writeAiDraft(id: string, draft: AiDraft) {
  sessionStorage.setItem(key(id), JSON.stringify(draft));
}
