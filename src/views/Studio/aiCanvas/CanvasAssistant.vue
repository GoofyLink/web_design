<script setup lang="ts">
/**
 * @file AI 画布描述面板：读取服务能力与推荐描述，向父页面提交排版意图。
 */

import { computed, onMounted, ref } from 'vue';
import { useEditorSettings, type EditorSuggestion } from '../useEditorSettings';
import { NButton, NInput, NSelect, NTag, NAlert, NIcon } from 'naive-ui';
import {
  SparklesOutline,
  ArrowUpOutline,
  ImageOutline,
} from '@vicons/ionicons5';
import { studioRequest } from '../useStudioSession';
import type { LocalLayoutRequest } from './localLayout';
defineProps<{ disabled: boolean; notice: string }>();
const emit = defineEmits<{
  generate: [request: LocalLayoutRequest];
  upload: [];
}>();
const prompt = ref(''),
  layout = ref<LocalLayoutRequest['layout']>('poster'),
  palette = ref<LocalLayoutRequest['palette']>('auto');
const providers = ref<string[]>([]),
  configError = ref(''),
  loading = ref(false);
/** 读取已配置的图片服务名称；配置请求失败不阻止本地排版。 */
async function load() {
  loading.value = true;
  configError.value = '';
  try {
    const data = await studioRequest<{
      providers: { name: string; kind: string }[];
    }>('/job-capabilities');
    providers.value = data.providers
      .filter((p) => p.kind === 'image')
      .map((p) => p.name);
  } catch {
    configError.value = '服务配置读取失败，本地排版仍可使用。';
  } finally {
    loading.value = false;
  }
}
const editorSettings = useEditorSettings();
const defaultSuggestions: EditorSuggestion[] = [
  {
    title: '做一张宣传海报',
    prompt:
      '设计一张蓝色宣传海报，标题“让创意发生”，简洁留白，突出上传的图片。',
    layout: 'poster' as const,
  },
  {
    title: '生成产品展示卡片',
    prompt: '设计一张暖色产品卡片，标题“发现生活之美”，左侧文字右侧产品图片。',
    layout: 'card' as const,
  },
  {
    title: '制作介绍长图',
    prompt:
      '制作一张产品介绍长图，标题“每个细节都值得看见”，保留图片展示区和文字说明。',
    layout: 'detail' as const,
  },
];
const suggestions = computed(
  () => editorSettings.value?.suggestions ?? defaultSuggestions,
);
/** 将后台推荐描述和布局填入表单，等待用户提交。 */
function choose(s: EditorSuggestion) {
  prompt.value = s.prompt;
  layout.value = s.layout;
}
onMounted(load);
</script>
<template>
  <aside class="ai-board-assistant">
    <header>
      <strong>创作助手</strong
      ><NTag size="small" type="info" :bordered="false">本地模式</NTag>
    </header>
    <div class="ai-board-conversation">
      <NIcon :component="SparklesOutline" :size="30" color="#3264ff" />
      <h2>从一个想法，<br />开始你的画布</h2>
      <p>描述内容，选择版式，生成后每一个元素都可以继续编辑。</p>
      <NAlert type="info" :show-icon="false"
        >{{
          providers.length
            ? '已读取配置：' +
              providers.join('、') +
              '。本页当前使用本地排版，不调用外部模型。'
            : '未配置 AI 服务，使用本地排版生成文字、图形和图片布局。'
        }}<br />本地模式不生成照片，也不理解任意复杂指令。</NAlert
      >
      <NAlert v-if="configError" type="warning"
        >{{ configError
        }}<NButton text @click="load" :loading="loading"
          >重试读取</NButton
        ></NAlert
      >
      <div class="ai-board-suggestions">
        <NButton
          v-for="s in suggestions"
          :key="s.title"
          block
          secondary
          :disabled="disabled"
          @click="choose(s)"
          >{{ s.title }}</NButton
        >
      </div>
      <NAlert v-if="notice" type="success" title="本地排版已完成">{{
        notice
      }}</NAlert>
    </div>
    <form
      class="ai-board-composer"
      @submit.prevent="emit('generate', { prompt, layout, palette })"
    >
      <div class="ai-board-form-grid">
        <NSelect
          aria-label="排版类型"
          v-model:value="layout"
          :disabled="disabled"
          :options="[
            { label: '宣传海报', value: 'poster' },
            { label: '展示卡片', value: 'card' },
            { label: '介绍长图', value: 'detail' },
          ]"
        /><NSelect
          aria-label="配色"
          v-model:value="palette"
          :disabled="disabled"
          :options="[
            { label: '自动配色', value: 'auto' },
            { label: '清爽蓝', value: 'blue' },
            { label: '暖色', value: 'warm' },
            { label: '深色', value: 'dark' },
          ]"
        />
      </div>
      <NInput
        v-model:value="prompt"
        :input-props="{ 'aria-label': '创作描述' }"
        type="textarea"
        :autosize="{ minRows: 4, maxRows: 8 }"
        :maxlength="500"
        show-count
        :disabled="disabled"
        placeholder="例如：蓝色科技海报，标题“让创意发生”。用引号指定标题，其他内容作为说明。"
      />
      <footer>
        <NButton :disabled="disabled" @click="emit('upload')"
          ><template #icon><NIcon :component="ImageOutline" /></template
          >上传图片</NButton
        ><NButton
          type="primary"
          attr-type="submit"
          :disabled="disabled || !prompt.trim()"
          ><template #icon><NIcon :component="ArrowUpOutline" /></template
          >本地生成</NButton
        >
      </footer>
      <small
        >再次生成会替换上次的本地排版，手动添加的元素会保留；可撤销。</small
      >
    </form>
  </aside>
</template>
