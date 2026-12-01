<script setup lang="ts">
/**
 * @file 描边与阴影表单，将参数变更交给编辑器统一校验和记入历史。
 */

import { NButton, NSwitch } from 'naive-ui';
import type { SelectionInfo } from '../useCanvasEditing';
defineProps<{ selected: SelectionInfo; disabled: boolean }>();
const emit = defineEmits<{
  change: [field: string, value: string | number | boolean];
  align: [direction: string];
}>();
const positions = [
  ['left', '左对齐'],
  ['centerX', '水平居中'],
  ['right', '右对齐'],
  ['top', '顶对齐'],
  ['centerY', '垂直居中'],
  ['bottom', '底对齐'],
];
const shadows = [
  ['shadowBlur', '模糊', 0],
  ['shadowX', '水平偏移', -200],
  ['shadowY', '垂直偏移', -200],
] as const;
</script>
<template>
  <section class="property-section">
    <h3>对齐到画布</h3>
    <div class="alignment-grid">
      <NButton
        v-for="[value, label] in positions"
        :key="value"
        size="small"
        :disabled="disabled"
        @click="emit('align', value)"
        >{{ label }}</NButton
      >
    </div>
    <p class="panel-hint">按元素旋转后的外边界对齐；多个元素可先编组。</p>
  </section>
  <section class="property-section">
    <h3>描边与阴影</h3>
    <div class="property-grid">
      <label
        >描边颜色<input
          type="color"
          :value="selected.stroke"
          :disabled="disabled"
          aria-label="描边颜色"
          @change="
            emit('change', 'stroke', ($event.target as HTMLInputElement).value)
          " /></label
      ><label
        >描边宽度<input
          type="number"
          :value="selected.strokeWidth"
          min="0"
          max="200"
          :disabled="disabled"
          aria-label="描边宽度"
          @change="
            emit(
              'change',
              'strokeWidth',
              Number(($event.target as HTMLInputElement).value),
            )
          "
      /></label>
    </div>
    <label class="shadow-switch"
      >投影<NSwitch
        :value="selected.shadowEnabled"
        :disabled="disabled"
        aria-label="投影"
        @update:value="emit('change', 'shadowEnabled', $event)"
    /></label>
    <div v-if="selected.shadowEnabled" class="property-grid">
      <label
        >阴影颜色<input
          type="color"
          :value="selected.shadowColor"
          :disabled="disabled"
          aria-label="阴影颜色"
          @change="
            emit(
              'change',
              'shadowColor',
              ($event.target as HTMLInputElement).value,
            )
          " /></label
      ><label v-for="[field, label, min] in shadows" :key="field"
        >{{ label
        }}<input
          type="number"
          :value="selected[field]"
          :min="min"
          max="200"
          :disabled="disabled"
          :aria-label="`阴影${label}`"
          @change="
            emit(
              'change',
              field,
              Number(($event.target as HTMLInputElement).value),
            )
          "
      /></label>
    </div>
  </section>
</template>
<style scoped>
.alignment-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.shadow-switch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 16px 0;
  font-size: 12px;
}
</style>
