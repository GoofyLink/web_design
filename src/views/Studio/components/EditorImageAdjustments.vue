<script setup lang="ts">
/**
 * @file 图片亮度、对比度和饱和度控件，界面百分值由编辑层转换为滤镜数值。
 */

import { NButton } from 'naive-ui';
import type { SelectionInfo } from '../useCanvasEditing';
defineProps<{ selected: SelectionInfo; disabled: boolean }>();
const emit = defineEmits<{
  adjust: [field: 'brightness' | 'contrast' | 'saturation', value: number];
  reset: [];
  preset: [name: string];
}>();
const presets = [
  ['original', '原色'],
  ['mono', '黑白'],
  ['bright', '明亮'],
  ['soft', '柔和'],
  ['vivid', '鲜艳'],
];
const controls = [
  { key: 'brightness', name: '亮度' },
  { key: 'contrast', name: '对比度' },
  { key: 'saturation', name: '饱和度' },
] as const;
</script>
<template>
  <section class="property-section image-adjustments">
    <h3>图片调色</h3>
    <div class="preset-grid">
      <NButton
        v-for="[name, label] in presets"
        :key="name"
        size="small"
        :disabled="disabled"
        @click="emit('preset', name)"
        >{{ label }}</NButton
      >
    </div>
    <div v-for="control in controls" :key="control.key" class="adjustment-row">
      <div>
        <span :id="`image-${control.key}`">{{ control.name }}</span
        ><output>{{ selected[control.key] }}</output>
      </div>
      <input
        type="range"
        :aria-label="control.name"
        :value="selected[control.key]"
        min="-100"
        max="100"
        step="1"
        :disabled="disabled"
        @change="
          emit(
            'adjust',
            control.key,
            Number(($event.target as HTMLInputElement).value),
          )
        "
      />
    </div>
    <NButton size="small" :disabled="disabled" @click="emit('reset')"
      >重置调色</NButton
    >
  </section>
</template>
<style scoped>
.adjustment-row {
  margin-bottom: 16px;
}
.preset-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 18px;
}
.adjustment-row > div {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
  color: #6b7280;
}
.adjustment-row input {
  width: 100%;
  accent-color: #3264ff;
  cursor: pointer;
}
</style>
