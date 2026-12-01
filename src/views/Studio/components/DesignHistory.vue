<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { studioRequest } from '../useStudioSession';
import type { DesignContent } from '../designDocument';
import StudioDialog from './StudioDialog.vue';
import DesignPreview from './DesignPreview.vue';
const props = defineProps<{
  designId: string;
  busy: boolean;
  restoreError: string;
  restore: (id: string) => Promise<boolean>;
}>();
const emit = defineEmits<{ close: [] }>();
interface History {
  id: string;
  version: number;
  createdAt: string;
  content?: DesignContent;
}
const rows = ref<History[]>([]),
  selected = ref<History>(),
  error = ref(''),
  loading = ref(false);
async function load() {
  loading.value = true;
  try {
    rows.value = await studioRequest<History[]>(
      '/designs/' + props.designId + '/history',
    );
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
}
async function detail(id: string) {
  error.value = '';
  loading.value = true;
  try {
    selected.value = await studioRequest<History>(
      '/designs/' + props.designId + '/history/' + id,
    );
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
}
async function restore(id: string) {
  if (!confirm('将历史内容恢复为一个新版本？当前未保存的编辑会被替换。'))
    return;
  if (await props.restore(id)) emit('close');
}
function local() {
  if (!selected.value?.content) return;
  const url = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify({
          format: 'huizuo-design',
          version: 1,
          title: '历史设计',
          content: selected.value.content,
        }),
      ],
      { type: 'application/json' },
    ),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = '历史设计-v' + selected.value.version + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
onMounted(load);
</script>
<template>
  <StudioDialog title="历史版本" wide @close="!busy && emit('close')"
    ><p>保留最近 20 次已保存文档的历史内容，恢复后产生新版本。</p>
    <p v-if="loading">正在读取…</p>
    <p v-if="error || restoreError" role="alert">{{ error || restoreError }}</p>
    <div class="design-history">
      <div>
        <div v-for="row in rows" :key="row.id" class="history-row">
          <span
            >版本 {{ row.version
            }}<small>{{
              new Date(row.createdAt).toLocaleString()
            }}</small></span
          ><button :disabled="busy || loading" @click="detail(row.id)">
            详情</button
          ><button :disabled="busy || loading" @click="restore(row.id)">
            恢复
          </button>
        </div>
        <p v-if="!rows.length && !loading">
          还没有保存历史。修改画布并保存后会记录上一个版本。
        </p>
      </div>
      <div v-if="selected?.content" class="history-detail">
        <h3>版本 {{ selected.version }}</h3>
        <p>{{ selected.content.width }} × {{ selected.content.height }} px</p>
        <p>{{ selected.content.document.objects?.length || 0 }} 个图层</p>
        <DesignPreview :key="selected.id" :content="selected.content" />
        <ul>
          <li
            v-for="(object, index) in selected.content.document.objects"
            :key="index"
          >
            {{ object.type }} {{ object.text || '' }}
          </li>
        </ul>
        <button @click="local">下载历史设计 JSON</button>
      </div>
    </div></StudioDialog
  >
</template>
<style scoped>
.design-history {
  max-height: 60vh;
  overflow: auto;
  margin-top: 20px;
}
.history-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px solid #e6eaf2;
}
.history-row span {
  flex: 1;
}
.history-row small {
  display: block;
  color: #8c96a5;
  margin-top: 6px;
}
.history-detail {
  padding: 20px;
  background: #f6f8fc;
  line-height: 2;
  margin-top: 20px;
  overflow-wrap: anywhere;
}
.history-detail ul {
  max-height: 130px;
  overflow: auto;
}
</style>
