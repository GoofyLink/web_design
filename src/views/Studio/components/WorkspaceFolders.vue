<script setup lang="ts">
/**
 * @file 文件夹列表与编辑弹窗，保存删除携带版本，加载结果使用序号隔离。
 */

import { computed, ref, watch } from 'vue';
import { studioRequest, useStudioSession } from '../useStudioSession';
import StudioDialog from './StudioDialog.vue';
/** 文件夹摘要，版本用于名称修改和删除时的并发检查。 */
export interface Folder {
  id: string;
  name: string;
  version: number;
}
const props = defineProps<{ modelValue: string }>();
const emit = defineEmits<{
  'update:modelValue': [id: string];
  changed: [folders: Folder[]];
}>();
const { user } = useStudioSession();
const folders = ref<Folder[]>([]),
  busy = ref(false),
  error = ref(''),
  dialog = ref(false),
  editing = ref<Folder>(),
  name = ref('');
const current = computed(() =>
  folders.value.find((f) => f.id === props.modelValue),
);
let generation = 0;
/** 读取文件夹列表，使用请求序号避免旧结果覆盖新状态。 */
async function load() {
  const seq = ++generation;
  error.value = '';
  try {
    const result = user.value ? await studioRequest<Folder[]>('/folders') : [];
    if (seq !== generation) return;
    folders.value = result;
    emit('changed', result);
    if (props.modelValue && !result.some((f) => f.id === props.modelValue))
      emit('update:modelValue', '');
  } catch (e) {
    if (seq === generation) error.value = (e as Error).message;
  }
}
/** 打开新增或重命名弹窗，并准备对应名称与版本。 */
function edit(folder?: Folder) {
  editing.value = folder;
  name.value = folder?.name || '';
  dialog.value = true;
}
/** 新增或按版本修改文件夹，成功后刷新列表。 */
async function save() {
  if (busy.value || !name.value.trim()) return;
  busy.value = true;
  error.value = '';
  try {
    await studioRequest(
      '/folders' + (editing.value ? '/' + editing.value.id : ''),
      {
        method: editing.value ? 'PUT' : 'POST',
        body: JSON.stringify({
          name: name.value.trim(),
          version: editing.value?.version || 0,
        }),
      },
    );
    dialog.value = false;
    await load();
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
/** 确认后按版本删除当前文件夹；其中作品仍保留，移出当前文件夹筛选。 */
async function remove() {
  const folder = current.value;
  if (!folder || !confirm('删除这个文件夹？其中的作品会保留。')) return;
  busy.value = true;
  try {
    await studioRequest('/folders/' + folder.id, {
      method: 'DELETE',
      body: JSON.stringify({ version: folder.version }),
    });
    emit('update:modelValue', '');
    await load();
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
watch(() => user.value?.id, load, { immediate: true });
</script>
<template>
  <div class="workspace-folders">
    <label
      >文件夹<select
        :value="modelValue"
        :disabled="busy"
        @change="
          emit('update:modelValue', ($event.target as HTMLSelectElement).value)
        "
      >
        <option value="">全部作品</option>
        <option v-for="folder in folders" :key="folder.id" :value="folder.id">
          {{ folder.name }}
        </option>
      </select></label
    ><button :disabled="busy" @click="edit()">新建文件夹</button
    ><button v-if="current" :disabled="busy" @click="edit(current)">
      重命名文件夹</button
    ><button v-if="current" :disabled="busy" @click="remove">删除文件夹</button
    ><button :disabled="busy" @click="load">刷新</button>
    <p v-if="error" role="alert">{{ error }}</p>
  </div>
  <StudioDialog
    v-if="dialog"
    :title="editing ? '重命名文件夹' : '新建文件夹'"
    @close="!busy && (dialog = false)"
    ><form class="my-confirm" @submit.prevent="save">
      <label
        >文件夹名称<input
          v-model="name"
          required
          maxlength="100"
          :disabled="busy"
      /></label>
      <p v-if="error" role="alert">{{ error }}</p>
      <button class="studio-primary" :disabled="busy">保存</button>
    </form></StudioDialog
  >
</template>
<style scoped>
.workspace-folders {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin: 24px 0;
}
.workspace-folders label {
  display: flex;
  gap: 10px;
  align-items: center;
}
.workspace-folders button,
.workspace-folders select {
  border: 1px solid #e0e6f1;
  background: white;
  padding: 8px 12px;
  border-radius: 8px;
  font: inherit;
  color: #66768c;
}
.workspace-folders select {
  max-width: 230px;
}
.workspace-folders p {
  color: #c65353;
  width: 100%;
}
</style>
