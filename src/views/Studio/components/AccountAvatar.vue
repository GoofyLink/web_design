<script setup lang="ts">
/**
 * @file 加载当前用户头像并管理临时预览地址，支持无头像时的默认展示。
 */

import { onBeforeUnmount, shallowRef, watch } from 'vue';
import { studioRequest } from '../useStudioSession';
const props = defineProps<{ path: string }>();
const preview = shallowRef(''),
  error = shallowRef('');
let sequence = 0;
watch(
  () => props.path,
  async (path) => {
    const current = ++sequence;
    URL.revokeObjectURL(preview.value);
    preview.value = '';
    error.value = '';
    if (!path) return;
    try {
      const match = /^\/api\/v1\/assets\/(\d+)\/content$/.exec(path);
      if (!match) throw new Error('头像地址无效');
      const { url } = await studioRequest<{ url: string }>(
        `/assets/${match[1]}/access-url`,
        { method: 'POST' },
      );
      if (!url.startsWith('/api/v1/')) throw new Error('头像地址无效');
      const response = await fetch(url);
      if (!response.ok) throw new Error('头像加载失败');
      const blob = await response.blob();
      if (current === sequence) preview.value = URL.createObjectURL(blob);
    } catch (e) {
      if (current === sequence) error.value = (e as Error).message;
    }
  },
  { immediate: true },
);
onBeforeUnmount(() => {
  sequence++;
  URL.revokeObjectURL(preview.value);
});
</script>
<template>
  <div class="account-avatar">
    <img v-if="preview" :src="preview" alt="我的头像" /><span v-else>{{
      path ? '头像预览' : '未设置头像'
    }}</span
    ><small v-if="error" role="alert">{{ error }}</small>
  </div>
</template>
<style scoped>
.account-avatar {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #788297;
  min-height: 72px;
}
.account-avatar img {
  width: 72px;
  height: 72px;
  object-fit: cover;
  border-radius: 50%;
  border: 1px solid #e2e6ef;
}
.account-avatar small {
  color: #b33c4b;
}
</style>
