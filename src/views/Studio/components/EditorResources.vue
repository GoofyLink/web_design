<script setup lang="ts">
/**
 * @file 分页检索公共或个人图片与字体资源，将选中资源交给编辑器插入。
 */

import { onMounted, shallowRef } from 'vue';
import { studioRequest } from '../useStudioSession';
defineProps<{ disabled: boolean; textSelected: boolean }>();
const emit = defineEmits<{ image: [id: string]; font: [id: string] }>();
/** 资源选择器使用的图片或字体摘要。 */
interface Asset {
  id: string;
  name: string;
  kind: string;
}
const kind = shallowRef('image'),
  keyword = shallowRef(''),
  page = shallowRef(1),
  total = shallowRef(0);
const items = shallowRef<Asset[]>([]),
  loading = shallowRef(false),
  error = shallowRef('');
let sequence = 0;
/** 分页读取公共图片或字体，并用序号丢弃切换筛选前的响应。 */
async function load() {
  const current = ++sequence;
  loading.value = true;
  error.value = '';
  try {
    const path =
      kind.value === 'font' ? '/fonts' : '/assets?scope=public&kind=image';
    const data = await studioRequest<{ items: Asset[]; total: number }>(
      path +
        (path.includes('?') ? '&' : '?') +
        `page=${page.value}&pageSize=12&keyword=${encodeURIComponent(
          keyword.value,
        )}`,
    );
    if (current !== sequence) return;
    items.value = data.items;
    total.value = data.total;
  } catch (e) {
    if (current === sequence) error.value = (e as Error).message;
  } finally {
    if (current === sequence) loading.value = false;
  }
}
/** 清空当前展示并重置页码后搜索资源。 */
function search() {
  page.value = 1;
  items.value = [];
  void load();
}
onMounted(load);
</script>
<template>
  <aside class="resource-panel">
    <h2>公司素材库</h2>
    <p>使用管理员上传的公共图片和字体。</p>
    <form @submit.prevent="search">
      <select v-model="kind" aria-label="素材类型" @change="search">
        <option value="image">公共图片</option>
        <option value="font">公共字体</option></select
      ><input
        v-model="keyword"
        aria-label="搜索公共素材"
        placeholder="搜索素材名称"
      /><button :disabled="loading">搜索</button>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
    <button v-if="error" @click="load">重试加载</button>
    <template v-if="kind === 'font'"
      ><p>
        {{
          textSelected
            ? '点击字体应用到选中文字'
            : '先在画布中选中文字，再选择字体'
        }}
      </p>
      <button :disabled="disabled || !textSelected" @click="emit('font', '')">
        恢复系统字体 Arial
      </button></template
    >
    <p v-if="loading">正在加载…</p>
    <div class="resource-grid">
      <button
        v-for="asset in items"
        :key="asset.id"
        :disabled="disabled || loading || (kind === 'font' && !textSelected)"
        :title="asset.name"
        @click="
          kind === 'font' ? emit('font', asset.id) : emit('image', asset.id)
        "
      >
        <img
          v-if="kind === 'image'"
          :src="'/api/v1/assets/' + asset.id + '/content'"
          alt=""
          loading="lazy"
        /><span v-else class="font-sample">Aa 字</span
        ><span>{{ asset.name }}</span>
      </button>
    </div>
    <p v-if="!items.length && !loading && !error">暂无符合条件的素材</p>
    <div class="resource-pager">
      <button
        :disabled="loading || page <= 1"
        @click="
          page--;
          load();
        "
      >
        上一页</button
      ><span>{{ page }} / {{ Math.max(1, Math.ceil(total / 12)) }}</span
      ><button
        :disabled="loading || page * 12 >= total"
        @click="
          page++;
          load();
        "
      >
        下一页
      </button>
    </div>
  </aside>
</template>
<style scoped>
.resource-panel {
  padding: 18px;
  overflow-y: auto;
  height: 100%;
  font-size: 13px;
}
.resource-panel h2 {
  font-size: 16px;
  margin-bottom: 10px;
}
.resource-panel p {
  color: #788297;
  margin: 12px 0;
  line-height: 1.6;
}
.resource-panel form {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.resource-panel input {
  width: 100%;
  min-width: 0;
}
.resource-panel button,
.resource-panel select,
.resource-panel input {
  border: 1px solid #dce1ee;
  border-radius: 7px;
  padding: 8px;
  background: white;
  color: #38445e;
}
.resource-panel button {
  cursor: pointer;
}
.resource-panel button:disabled {
  opacity: 0.45;
  cursor: default;
}
.resource-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 16px;
}
.resource-grid button {
  min-width: 0;
  text-align: left;
  overflow: hidden;
}
.resource-grid img {
  width: 100%;
  height: 85px;
  object-fit: contain;
  background: #f3f5f9;
}
.resource-grid span {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-top: 6px;
}
.resource-grid .font-sample {
  font-size: 26px;
  padding: 20px 0;
  text-align: center;
  color: #4965ed;
}
.resource-pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 20px;
  gap: 6px;
}
</style>
