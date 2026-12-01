/**
 * @file 管理空白画布、导入图片和本地文件三种创建路径，读取后台推荐尺寸并提交作品。
 */
import { computed, onMounted, onBeforeUnmount, ref, shallowRef } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import type { PsdImportMode } from './psdImportTypes';
import { studioRequest, useStudioSession } from './useStudioSession';
import {
  blankContent,
  createDesign,
  imageContent,
  readLocalDesign,
} from './designDocument';
/** 后台配置的推荐画布尺寸，宽高均以像素计。 */
export interface CanvasPreset {
  id: string;
  name: string;
  category: string;
  width: number;
  height: number;
  enabled: boolean;
}
/** 统一空白画布、图片及本地文档创建，按 editorMode 进入对应编辑器。 */
export function useCreateDesign() {
  const session = useStudioSession(),
    router = useRouter();
  const tab = shallowRef<'blank' | 'image' | 'local'>(
      useRoute().query.import === 'psd' ? 'local' : 'blank',
    ),
    query = shallowRef('');
  const width = ref(1080),
    height = ref(1440),
    title = shallowRef('未命名设计');
  const items = ref<CanvasPreset[]>([]),
    loading = shallowRef(false),
    busy = shallowRef(false),
    error = shallowRef(''),
    presetError = shallowRef('');
  const file = shallowRef<File>();
  const psdMode = shallowRef<PsdImportMode>('layers');
  const progress = shallowRef('');
  const isPsd = computed(
    () => file.value?.name.toLowerCase().endsWith('.psd') || false,
  );
  const controller = new AbortController();
  onBeforeUnmount(() => controller.abort());
  const filtered = computed(() =>
    items.value.filter((p) =>
      `${p.name} ${p.category} ${p.width} ${p.height}`.includes(
        query.value.trim(),
      ),
    ),
  );
  /** 读取后台启用的画布预设并处理加载错误，供创建弹层选择。 */
  async function loadPresets() {
    loading.value = true;
    presetError.value = '';
    try {
      items.value = (
        await studioRequest<{ items: CanvasPreset[] }>(
          '/canvas-presets',
          {},
          false,
        )
      ).items;
    } catch (e) {
      presetError.value = (e as Error).message;
    } finally {
      loading.value = false;
    }
  }
  onMounted(loadPresets);
  /** 打开文件选择器，按当前创建方式限制文件类型。 */
  function choose(p: CanvasPreset) {
    width.value = p.width;
    height.value = p.height;
    title.value = p.name;
    error.value = '';
    progress.value = '';
  }
  /** 验证并接收待导入文件，识别 PSD 以展示对应导入方式。 */
  function selectFile(event: Event) {
    file.value = (event.target as HTMLInputElement).files?.[0];
    error.value = '';
    pending = undefined;
  }
  // Preserve the exact payload/key across an uncertain network result to avoid duplicate designs.
  let pending:
    | {
        signature: string;
        key: string;
        title: string;
        content: Awaited<ReturnType<typeof imageContent>>;
      }
    | undefined;
  /** 根据空白、图片或本地文件模式创建作品，携带幂等键并在成功后跳转。 */
  async function submit() {
    if (busy.value) return;
    busy.value = true;
    error.value = '';
    try {
      await session.init();
      if (!session.user.value) throw new Error('请先登录后再创建设计');
      const signature = JSON.stringify([
        tab.value,
        width.value,
        height.value,
        title.value,
        file.value?.name,
        file.value?.size,
        file.value?.lastModified,
        psdMode.value,
      ]);
      if (!pending || pending.signature !== signature) {
        let content,
          name = title.value.trim() || '未命名设计';
        if (tab.value === 'blank') {
          content = blankContent(Number(width.value), Number(height.value));
          content.document.editorMode = 'ai-canvas';
        } else {
          if (!file.value) throw new Error('请先选择文件');
          if (isPsd.value) {
            const { importPsd } = await import('./importPsd');
            const local = await importPsd(
              file.value,
              psdMode.value,
              (message) => {
                progress.value = message;
              },
              controller.signal,
            );
            content = local.content;
            name = local.title;
          } else if (tab.value === 'image') {
            content = await imageContent(file.value);
            name = file.value.name.replace(/\.[^.]+$/, '').slice(0, 100);
          } else {
            const local = await readLocalDesign(file.value);
            content = local.content;
            name = local.title;
          }
        }
        pending = { signature, key: crypto.randomUUID(), title: name, content };
      }
      if (controller.signal.aborted) return;
      progress.value = '正在创建作品…';
      const result = await createDesign(
        pending.title,
        pending.content,
        pending.key,
      );
      if (!controller.signal.aborted) await router.push(`/design/${result.id}`);
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
      progress.value = '';
    }
  }
  return {
    tab,
    query,
    width,
    height,
    title,
    filtered,
    loading,
    busy,
    error,
    presetError,
    file,
    isPsd,
    psdMode,
    progress,
    choose,
    selectFile,
    submit,
    loadPresets,
  };
}
