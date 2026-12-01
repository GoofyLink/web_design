<script setup lang="ts">
/**
 * @file 显示图层顺序与状态，向父级提交选择、重命名、显隐和锁定操作。
 */

import type { LayerInfo } from '../useCanvasEditing';
defineProps<{ layers: LayerInfo[]; disabled: boolean }>();
const emit = defineEmits<{
  select: [id: string];
  toggle: [id: string, key: 'visible' | 'locked'];
  order: [direction: 'up' | 'down' | 'top' | 'bottom'];
  rename: [id: string, name: string];
}>();
/** 收集新图层名称并发出事件，最终长度校验及修改由编辑层负责。 */
function rename(id: string, name: string) {
  const value = window.prompt('图层名称（最多 80 字）', name);
  if (value !== null) emit('rename', id, value);
}
</script>
<template>
  <section class="editor-layers">
    <div class="panel-title">
      <strong>图层</strong><span>{{ layers.length }} 个元素</span>
    </div>
    <div class="layer-order">
      <button
        :disabled="disabled || !layers.some((l) => l.selected)"
        @click="emit('order', 'up')"
      >
        上移</button
      ><button
        :disabled="disabled || !layers.some((l) => l.selected)"
        @click="emit('order', 'down')"
      >
        下移</button
      ><button
        :disabled="disabled || !layers.some((l) => l.selected)"
        @click="emit('order', 'top')"
      >
        置顶</button
      ><button
        :disabled="disabled || !layers.some((l) => l.selected)"
        @click="emit('order', 'bottom')"
      >
        置底
      </button>
    </div>
    <p v-if="!layers.length" class="panel-hint layer-empty">
      画布还是空的，从左侧添加图片或文字。
    </p>
    <ol class="layer-list">
      <li
        v-for="layer in layers"
        :key="layer.id"
        :class="{ active: layer.selected, hidden: !layer.visible }"
      >
        <button
          class="layer-name"
          :disabled="disabled"
          @click="emit('select', layer.id)"
        >
          <span>{{
            layer.kind === 'image' ? '▧' : layer.kind === 'textbox' ? 'T' : '□'
          }}</span
          >{{ layer.name }}</button
        ><button
          :disabled="disabled"
          :aria-label="'重命名' + layer.name"
          title="重命名图层"
          @click="rename(layer.id, layer.name)"
        >
          改名</button
        ><button
          :disabled="disabled"
          :aria-label="(layer.visible ? '隐藏' : '显示') + layer.name"
          :title="layer.visible ? '隐藏' : '显示'"
          @click="emit('toggle', layer.id, 'visible')"
        >
          {{ layer.visible ? '显示' : '隐藏' }}</button
        ><button
          :disabled="disabled"
          :aria-label="(layer.locked ? '解锁' : '锁定') + layer.name"
          @click="emit('toggle', layer.id, 'locked')"
        >
          {{ layer.locked ? '解锁' : '锁定' }}
        </button>
      </li>
    </ol>
  </section>
</template>
