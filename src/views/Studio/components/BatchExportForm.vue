<script setup lang="ts">
/**
 * @file 提交后端批量导出任务的表单，选择服务商和带版本的作品列表。
 */

import { onMounted, shallowRef } from 'vue';
import { studioRequest } from '../useStudioSession';
const emit = defineEmits<{ created: [] }>();
/** 批量任务中的作品摘要，版本用于提交时锁定文档快照。 */
interface Design {
  id: string;
  title: string;
  version: number;
}
const providers = shallowRef<{ id: string; name: string; kind: string }[]>([]);
const provider = shallowRef(''),
  format = shallowRef('png'),
  keyword = shallowRef('');
const designs = shallowRef<Design[]>([]),
  selected = shallowRef<Design[]>([]);
const page = shallowRef(1),
  total = shallowRef(0),
  available = shallowRef(0);
const busy = shallowRef(false),
  error = shallowRef(''),
  notice = shallowRef('');
let previousPayload = '',
  key = crypto.randomUUID();
/** 分页查询可选作品，加载中阻止重复请求。 */
async function load() {
  if (busy.value) return;
  busy.value = true;
  error.value = '';
  try {
    const data = await studioRequest<{ items: Design[]; total: number }>(
      `/designs?page=${page.value}&pageSize=10&keyword=${encodeURIComponent(
        keyword.value,
      )}`,
    );
    designs.value = data.items;
    total.value = data.total;
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
/** 读取渲染服务和可用任务额度，剔除已不可用的服务选择。 */
async function capabilities() {
  error.value = '';
  try {
    const [data, quota] = await Promise.all([
      studioRequest<{ providers: typeof providers.value }>('/job-capabilities'),
      studioRequest<{ availableUnits: number }>('/task-quota'),
    ]);
    providers.value = data.providers.filter((p) => p.kind === 'renderer');
    if (!providers.value.some((p) => p.id === provider.value))
      provider.value = providers.value[0]?.id || '';
    available.value = quota.availableUnits;
  } catch (e) {
    error.value = (e as Error).message;
  }
}
/** 切换作品选择状态，一次最多选择 10 份作品。 */
function toggle(design: Design) {
  if (selected.value.some((d) => d.id === design.id))
    selected.value = selected.value.filter((d) => d.id !== design.id);
  else if (selected.value.length < 10)
    selected.value = [...selected.value, design];
}
/** 重置到第一页并按关键词查询作品。 */
function search() {
  page.value = 1;
  void load();
}
/** 提交带版本的作品集合；相同载荷重试复用幂等键，成功后清空选择并刷新额度。 */
async function submit() {
  if (busy.value || !provider.value || !selected.value.length) return;
  busy.value = true;
  error.value = '';
  notice.value = '';
  try {
    const body = JSON.stringify({
      kind: 'batch-export',
      providerId: provider.value,
      format: format.value,
      items: selected.value.map((d) => ({
        designId: d.id,
        version: d.version,
      })),
    });
    if (body !== previousPayload) {
      key = crypto.randomUUID();
      previousPayload = body;
    }
    await studioRequest('/jobs', {
      method: 'POST',
      headers: { 'Idempotency-Key': key },
      body,
    });
    selected.value = [];
    previousPayload = '';
    notice.value = '批量导出已提交，可在下方刷新查看进度';
    emit('created');
    await capabilities();
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
onMounted(() => {
  void load();
  void capabilities();
});
</script>
<template>
  <details class="job-detail batch-export-form">
    <summary>新建服务端批量导出</summary>
    <p>
      一次选择 1–10
      个已保存作品，按选定版本导出。执行时会调用公司配置的渲染服务。
    </p>
    <p v-if="error" role="alert" class="job-error">{{ error }}</p>
    <p v-if="notice" role="status">{{ notice }}</p>
    <div class="job-toolbar">
      <label
        >渲染服务
        <select v-model="provider" :disabled="busy" aria-label="渲染服务">
          <option value="">请选择服务</option>
          <option v-for="item in providers" :key="item.id" :value="item.id">
            {{ item.name }}
          </option>
        </select></label
      ><label
        >格式
        <select v-model="format" aria-label="格式" :disabled="busy">
          <option value="png">PNG</option>
          <option value="jpeg">JPEG</option>
        </select></label
      ><button :disabled="busy" @click="capabilities">刷新服务与额度</button>
    </div>
    <p v-if="!providers.length">暂无可用渲染服务，请联系管理员配置并启用。</p>
    <p>可用任务额度 {{ available }} · 已选择 {{ selected.length }}/10</p>
    <form class="job-toolbar" @submit.prevent="search">
      <input
        v-model="keyword"
        :disabled="busy"
        aria-label="搜索导出作品"
        placeholder="搜索已保存作品"
      /><button :disabled="busy">搜索作品</button>
    </form>
    <div class="batch-design-options">
      <label v-for="design in designs" :key="design.id"
        ><input
          type="checkbox"
          :checked="selected.some((d) => d.id === design.id)"
          :disabled="
            busy ||
            (selected.length >= 10 && !selected.some((d) => d.id === design.id))
          "
          @change="toggle(design)"
        />{{ design.title }} <small>v{{ design.version }}</small></label
      >
    </div>
    <p v-if="!designs.length && !busy">没有符合条件的作品</p>
    <div class="job-pagination">
      <button
        :disabled="busy || page <= 1"
        @click="
          page--;
          load();
        "
      >
        上一页作品</button
      ><span>{{ page }} / {{ Math.max(1, Math.ceil(total / 10)) }}</span
      ><button
        :disabled="busy || page * 10 >= total"
        @click="
          page++;
          load();
        "
      >
        下一页作品
      </button>
    </div>
    <p v-if="selected.length">
      已选：{{ selected.map((d) => d.title).join('、') }}
    </p>
    <button
      :disabled="
        busy || !provider || !selected.length || available < selected.length
      "
      @click="submit"
    >
      提交批量导出
    </button>
    <p v-if="selected.length > available" class="job-error">
      额度不足，请联系管理员分配。
    </p>
  </details>
</template>
<style scoped>
.batch-export-form {
  margin-bottom: 24px;
}
.batch-export-form summary {
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
}
.batch-design-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 20px;
}
.batch-design-options label {
  display: flex;
  align-items: center;
  gap: 10px;
  overflow-wrap: anywhere;
}
.batch-design-options small {
  color: #788297;
}
.batch-export-form input:not([type='checkbox']) {
  padding: 10px;
  border: 1px solid #dce1ee;
  border-radius: 8px;
  max-width: 100%;
}
@media (max-width: 650px) {
  .batch-design-options {
    grid-template-columns: 1fr;
  }
}
</style>
