<script setup lang="ts">
/**
 * @file AI 画布的属性编辑面板，通过事件交给父级修改画布，避免自行保存作品。
 */

import {
  NButton,
  NInput,
  NInputNumber,
  NColorPicker,
  NEmpty,
  NSlider,
} from 'naive-ui';
import type { SelectionInfo, LayerInfo } from '../useCanvasEditing';
defineProps<{
  selected?: SelectionInfo;
  layers: LayerInfo[];
  disabled: boolean;
  background: string;
}>();
const emit = defineEmits<{
  update: [field: string, value: string | number | boolean];
  select: [id: string];
  remove: [];
  duplicate: [];
  background: [value: string];
}>();
</script>
<template>
  <aside class="ai-board-inspector" :inert="disabled">
    <h3>编辑画布</h3>
    <label>背景颜色</label
    ><NColorPicker
      :value="background"
      :show-alpha="false"
      :modes="['hex']"
      @update:value="emit('background', $event)"
    />
    <template v-if="selected"
      ><h3>选中元素</h3>
      <NInput
        v-if="
          selected.kind === 'text' ||
          selected.kind === 'text' ||
          selected.kind === 'i-text'
        "
        :input-props="{ 'aria-label': '画布文字' }"
        type="textarea"
        :value="selected.text"
        @update:value="emit('update', 'text', $event)"
      />
      <div class="ai-board-form-grid">
        <label
          v-for="item in [
            { key: 'x', label: '位置 X' },
            { key: 'y', label: '位置 Y' },
            { key: 'width', label: '宽度' },
            { key: 'height', label: '高度' },
            { key: 'angle', label: '角度' },
          ]"
          :key="item.key"
          >{{ item.label
          }}<NInputNumber
            :input-props="{ 'aria-label': item.label }"
            :value="Number(selected[item.key as keyof SelectionInfo])"
            :show-button="false"
            @update:value="(v) => v !== null && emit('update', item.key, v)"
        /></label>
      </div>
      <template v-if="selected.kind !== 'image'"
        ><label>填充颜色</label
        ><NColorPicker
          :value="selected.fill"
          :show-alpha="false"
          :modes="['hex']"
          @update:value="emit('update', 'fill', $event)"
      /></template>
      <template v-if="selected.text !== undefined && selected.kind === 'text'"
        ><label>字号</label
        ><NInputNumber
          :value="selected.fontSize"
          :min="1"
          :max="1000"
          @update:value="(v) => v && emit('update', 'fontSize', v)"
        /><NButton
          :type="selected.bold ? 'primary' : 'default'"
          @click="emit('update', 'bold', !selected.bold)"
          >加粗</NButton
        ></template
      >
      <label>不透明度</label
      ><NSlider
        :value="selected.opacity"
        :min="0"
        :max="100"
        @update:value="emit('update', 'opacity', $event)"
      />
      <div class="ai-board-form-grid">
        <NButton @click="emit('duplicate')">复制元素</NButton
        ><NButton type="error" secondary @click="emit('remove')"
          >删除元素</NButton
        >
      </div></template
    >
    <NEmpty v-else size="small" description="点击画布元素进行编辑" />
    <h3>图层 · {{ layers.length }}</h3>
    <div class="ai-board-layer-list">
      <NButton
        v-for="layer in layers"
        :key="layer.id"
        block
        :type="layer.selected ? 'primary' : 'default'"
        :secondary="layer.selected"
        @click="emit('select', layer.id)"
        >{{ layer.name }}</NButton
      >
    </div>
  </aside>
</template>
