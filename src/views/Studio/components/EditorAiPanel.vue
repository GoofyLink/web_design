<script setup lang="ts">
/**
 * @file 通用编辑器的 AI 描述与参考图面板，读取可用服务并向父级发出任务意图。
 */

import { computed, onMounted, shallowRef } from 'vue';
import { readAiDraft, writeAiDraft } from '../aiDraft';
import { studioRequest } from '../useStudioSession';
import '../ai.css';
const props = defineProps<{ designId: string; disabled: boolean }>();
const emit = defineEmits<{ image: [file: File] }>();
const draft = readAiDraft(props.designId);
const prompt = shallowRef(draft.prompt),
  saved = shallowRef(draft.prompt),
  providerId = shallowRef(draft.providerId),
  referenceName = shallowRef(draft.referenceName),
  notice = shallowRef(''),
  error = shallowRef(''),
  loading = shallowRef(false);
const providers = shallowRef<
  { id: string; name: string; model: string; kind: string }[]
>([]);
const selectedProvider = computed(() =>
  providers.value.find((p) => p.id === providerId.value),
);
/** 加载可用图片服务，并修正已经失效的服务选择。 */
async function load() {
  loading.value = true;
  error.value = '';
  try {
    const data = await studioRequest<{ providers: typeof providers.value }>(
      '/job-capabilities',
    );
    providers.value = data.providers.filter((p) => p.kind === 'image');
    if (!providers.value.some((p) => p.id === providerId.value))
      providerId.value = providers.value[0]?.id || '';
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
}
/** 仅将描述暂存到当前标签页，不向 AI 服务发送请求。 */
function save() {
  try {
    writeAiDraft(props.designId, {
      prompt: prompt.value,
      providerId: providerId.value,
      referenceName: referenceName.value,
    });
    saved.value = prompt.value;
    notice.value = '描述已暂存在当前浏览器标签页，未发送给 AI 服务。';
  } catch {
    error.value = '浏览器暂存失败，请复制描述后重试';
  }
}
/** 将选中图片交给父级编辑器处理，重置输入值允许重复选择。 */
function imageSelected(e: Event) {
  const input = e.target as HTMLInputElement,
    file = input.files?.[0];
  input.value = '';
  if (file) emit('image', file);
}
onMounted(load);
</script>
<template>
  <aside class="editor-ai-panel">
    <div class="ai-panel-heading">
      <strong>AI 图片创作</strong><span>待接入</span>
    </div>
    <div class="ai-conversation">
      <div v-if="saved" class="ai-user-message">{{ saved }}</div>
      <div class="ai-system-message">
        <span class="ai-star">✧</span>
        <div>
          <strong>创作想法已就绪</strong>
          <p>
            本期仅开放服务配置和创作草稿。暂不发送生成请求，也不会产生 AI 图片。
          </p>
          <p v-if="referenceName">
            参考图：{{
              referenceName
            }}。画布上的图片是导入的原图，可切换“编辑属性”继续调整。
          </p>
        </div>
      </div>
      <div class="ai-setup-status">
        <strong>{{
          providers.length ? '已读取后台配置' : '暂无可用图片服务'
        }}</strong>
        <p>
          {{
            providers.length
              ? '已配置服务不会自动开始生成。'
              : '请管理员在后台「AI 服务配置」中填写地址、模型及密钥。'
          }}
        </p>
        <button :disabled="loading" @click="load">
          {{ loading ? '正在读取…' : '刷新配置' }}
        </button>
      </div>
    </div>
    <form class="ai-panel-composer" @submit.prevent="save">
      <label
        >图片服务<select
          v-model="providerId"
          :disabled="loading || !providers.length"
        >
          <option v-if="!providers.length" value="">尚未配置</option>
          <option
            v-for="provider in providers"
            :key="provider.id"
            :value="provider.id"
          >
            {{ provider.name }} · {{ provider.model }}
          </option>
        </select></label
      ><small v-if="selectedProvider">所选服务仅用于保存创作意向</small
      ><textarea
        v-model="prompt"
        maxlength="2000"
        aria-label="编辑 AI 图片描述"
        placeholder="描述图片的主题、风格、色彩和构图…"
      /><span class="ai-count">{{ prompt.length }} / 2000</span
      ><label class="ai-add-reference"
        >＋ 导入图片到画布<input
          :disabled="disabled"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          @change="imageSelected"
      /></label>
      <div class="ai-panel-actions">
        <button type="submit">暂存描述</button
        ><button disabled title="本期未接入真实生成服务">
          生成图片（待接入）
        </button>
      </div>
      <p v-if="notice" role="status">{{ notice }}</p>
      <p v-if="error" class="ai-error" role="alert">{{ error }}</p>
      <small
        >描述仅在当前标签页暂存，关闭后可能丢失；图片和画布通过顶部“保存”保存。</small
      >
    </form>
  </aside>
</template>
