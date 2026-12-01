<script setup lang="ts">
/**
 * @file 展示服务端模板摘要，处理封面失败和动效偏好，并向父级发出选择事件。
 */

import { shallowRef, watch } from 'vue';
import type { PublicTemplate } from '../useTemplateCatalog';
import StudioIcon from './StudioIcon.vue';
import { NButton } from 'naive-ui';
import { motion } from 'motion-v';
import { usePreferredReducedMotion } from '@vueuse/core';
const reducedMotion = usePreferredReducedMotion();

const props = defineProps<{ item: PublicTemplate; disabled: boolean }>();
defineEmits<{
  (e: 'preview', item: PublicTemplate): void;
  (e: 'edit', item: PublicTemplate): void;
}>();
const imageFailed = shallowRef(false);
watch(
  () => props.item.cover,
  () => {
    imageFailed.value = false;
  },
);
</script>

<template>
  <motion.article
    class="live-template"
    :aria-busy="disabled"
    :while-hover="reducedMotion === 'reduce' ? {} : { y: -3 }"
    :transition="{ duration: 0.18 }"
  >
    <div
      class="card-cover"
      :style="{ aspectRatio: `${item.width || 3} / ${item.height || 4}` }"
    >
      <button
        class="card-preview"
        :disabled="disabled"
        :aria-label="`预览模板：${item.title}`"
        @click="$emit('preview', item)"
      >
        <img
          v-if="item.cover?.startsWith('/api/v1/') && !imageFailed"
          :src="item.cover"
          :alt="item.title"
          loading="lazy"
          @error="imageFailed = true"
        />
        <span v-else class="card-placeholder"
          ><StudioIcon name="image" :size="32" />{{
            imageFailed ? '封面暂时无法显示' : '暂无封面'
          }}</span
        >
      </button>
      <NButton
        class="card-edit"
        size="small"
        :disabled="disabled"
        :aria-label="`编辑模板：${item.title}`"
        @click="$emit('edit', item)"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          aria-hidden="true"
        >
          <path d="m15 5 4 4M4 20l5-1L20 8a3 3 0 0 0-4-4L5 15z" />
        </svg>
        {{ disabled ? '处理中…' : '编辑' }}
      </NButton>
    </div>
    <button
      class="card-title"
      :disabled="disabled"
      @click="$emit('preview', item)"
    >
      {{ item.title }}
    </button>
    <p class="card-size" v-if="item.width && item.height">
      {{ item.width }} × {{ item.height }} px
    </p>
  </motion.article>
</template>

<style scoped>
.live-template {
  border: 1px solid #e9edf4;
  border-radius: 12px;
  overflow: hidden;
  background: white;
  padding-bottom: 16px;
  min-width: 0;
}
.card-cover {
  position: relative;
  overflow: hidden;
  height: 230px;
  background: #f0f3f8;
  margin-bottom: 14px;
}
.card-preview {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  min-height: 0;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
}
.card-preview img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  min-height: 0;
}
.card-edit {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 8px 12px;
  border: 1px solid #e4e9f2;
  border-radius: 8px;
  background: white;
  color: #26334a;
  box-shadow: 0 2px 10px #172b4d15;
  opacity: 0;
  transition: opacity 0.15s;
}
.live-template:hover .card-edit,
.live-template:focus-within .card-edit {
  opacity: 1;
}
.card-edit:hover {
  color: #3d5ee8;
  background: #f5f7ff;
}
.card-title {
  display: block;
  width: 100%;
  text-align: left;
  font-weight: 600;
  padding: 0 14px;
  border: 0;
  background: transparent;
  overflow-wrap: anywhere;
}
.card-size {
  color: #8a95a8;
  font-size: 12px;
  margin: 8px 14px 0;
}
.card-placeholder {
  display: grid;
  justify-items: center;
  gap: 10px;
  font-size: 12px;
  color: #7d899c;
}
button {
  font: inherit;
  cursor: pointer;
}
button:disabled {
  cursor: wait;
  opacity: 0.6;
}
button:focus-visible {
  outline: 2px solid #4867ee;
  outline-offset: -3px;
}
@media (hover: none), (max-width: 600px) {
  .card-edit {
    opacity: 1;
    min-height: 44px;
  }
}
@media (max-width: 600px) {
  .card-cover {
    height: 180px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .card-edit {
    transition: none;
  }
}
</style>
