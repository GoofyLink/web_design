/**
 * @file 读取后台编辑器展示配置，区分未加载、加载失败和管理员主动清空配置。
 */
import { onMounted, ref } from 'vue';
import { studioRequest } from './useStudioSession';
/** 后台维护的 AI 快捷描述及目标布局类型，不代表服务已接入模型。 */
export interface EditorSuggestion {
  title: string;
  prompt: string;
  layout: 'poster' | 'card' | 'detail';
}
/** 前台展示配置；空数组表示主动清空，与配置加载失败不同。 */
export interface EditorSettings {
  disabledFilters: string[];
  disabledLayouts: string[];
  suggestions: EditorSuggestion[];
}
/**
 * 获取前台展示配置。null 表示尚未取得有效配置，允许页面回退内置预设；
 * 成功返回的空数组表示管理员主动清空，不能再按数组长度触发回退。
 * 停用选项只限制列表展示，不影响已经保存的作品。
 */
export function useEditorSettings() {
  const settings = ref<EditorSettings | null>(null);
  onMounted(async () => {
    try {
      const data = await studioRequest<EditorSettings>('/editor-settings');
      if (
        Array.isArray(data.disabledFilters) &&
        Array.isArray(data.disabledLayouts) &&
        Array.isArray(data.suggestions)
      )
        settings.value = data;
    } catch {
      /* Older servers and offline sessions retain built-in presets. */
    }
  });
  return settings;
}
