/**
 * @file 管理 AI 入口的提示词、参考图和登录衔接，将草稿传递到编辑页面。
 */
import { onBeforeUnmount, shallowRef } from 'vue';
import { onBeforeRouteLeave, useRouter } from 'vue-router';
import {
  blankContent,
  createDesign,
  imageContent,
  type DesignContent,
} from './designDocument';
import { decodeImage } from './toolImages';
import { useStudioSession } from './useStudioSession';
import { writeAiDraft } from './aiDraft';
/** 收集描述及参考图并创建作品，把描述交给编辑页，不在入口调用模型。 */
export function useAiEntry() {
  const prompt = shallowRef(''),
    preview = shallowRef(''),
    file = shallowRef<File>(),
    busy = shallowRef(false),
    error = shallowRef(''),
    login = shallowRef(false);
  const router = useRouter(),
    session = useStudioSession();
  let content: DesignContent | undefined,
    destination = '',
    key = crypto.randomUUID();
  /** 释放参考图预览并重置草稿创建状态，生成新的幂等键。 */
  function remove() {
    URL.revokeObjectURL(preview.value);
    preview.value = '';
    file.value = undefined;
    content = undefined;
    destination = '';
    key = crypto.randomUUID();
  }
  /** 解码验证参考图后替换预览，校验位图使用后立即关闭。 */
  async function choose(event: Event) {
    const input = event.target as HTMLInputElement,
      selected = input.files?.[0];
    input.value = '';
    if (!selected || busy.value) return;
    busy.value = true;
    error.value = '';
    try {
      const bitmap = await decodeImage(selected);
      bitmap.close();
      remove();
      file.value = selected;
      preview.value = URL.createObjectURL(selected);
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  /** 登录后幂等创建草稿，暂存描述并进入 AI 工具面板，不直接请求图片生成。 */
  async function enter() {
    if (busy.value) return;
    if (!prompt.value.trim()) {
      error.value = '先描述你想创作的图片';
      return;
    }
    busy.value = true;
    error.value = '';
    try {
      await session.init();
      if (!session.user.value) {
        login.value = true;
        return;
      }
      if (!destination) {
        content ||= file.value
          ? await imageContent(file.value)
          : blankContent(1024, 1024);
        destination = (await createDesign('AI 创作草稿', content, key)).id;
      }
      writeAiDraft(destination, {
        prompt: prompt.value.trim(),
        providerId: '',
        referenceName: file.value?.name || '',
      });
      await router.push({
        path: '/design/' + destination,
        query: { tool: 'ai' },
      });
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  /** 登录完成后继续之前的草稿创建流程。 */
  function loggedIn() {
    login.value = false;
    void enter();
  }
  onBeforeRouteLeave(() => !busy.value || !!destination);
  onBeforeUnmount(() => URL.revokeObjectURL(preview.value));
  return {
    prompt,
    preview,
    file,
    busy,
    error,
    login,
    choose,
    remove,
    enter,
    loggedIn,
  };
}
