<script setup lang="ts">
/**
 * @file 选区快捷操作栏；仅发出复制、组合等操作事件，实际能力由父级校验。
 */

import { NButton } from 'naive-ui';
import type { SelectionInfo } from '../useCanvasEditing';
defineProps<{ selected?: SelectionInfo; count: number; disabled: boolean }>();
const emit = defineEmits<{
  duplicate: [];
  remove: [];
  lock: [];
  properties: [];
  group: [];
  ungroup: [];
  order: [direction: 'up' | 'down' | 'top' | 'bottom'];
}>();
</script>

<template>
  <div class="selection-toolbar" role="toolbar" aria-label="选中元素快捷操作">
    <template v-if="!selected && count > 1">
      <span>已选 {{ count }} 个元素</span
      ><NButton size="small" :disabled="disabled" @click="emit('group')"
        >组合元素</NButton
      >
    </template>
    <template v-if="selected">
      <NButton
        v-if="selected.kind === 'group'"
        size="small"
        :disabled="disabled"
        @click="emit('ungroup')"
        >取消组合</NButton
      >
      <NButton size="small" :disabled="disabled" @click="emit('properties')">{{
        selected.kind === 'text'
          ? '编辑文字'
          : selected.kind === 'image'
          ? '编辑图片'
          : '编辑元素'
      }}</NButton>
      <span class="toolbar-divider" />
      <NButton
        quaternary
        size="small"
        :disabled="disabled"
        @click="emit('order', 'up')"
        >上移一层</NButton
      >
      <NButton
        quaternary
        size="small"
        :disabled="disabled"
        @click="emit('order', 'down')"
        >下移一层</NButton
      >
      <NButton
        quaternary
        size="small"
        :disabled="disabled"
        @click="emit('lock')"
        >锁定</NButton
      >
      <NButton
        quaternary
        size="small"
        :disabled="disabled"
        title="创建副本 Ctrl+D"
        @click="emit('duplicate')"
        >创建副本</NButton
      >
      <NButton
        quaternary
        size="small"
        type="error"
        :disabled="disabled"
        @click="emit('remove')"
        >删除</NButton
      >
    </template>
  </div>
</template>

<style scoped>
.selection-toolbar {
  position: absolute;
  z-index: 4;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px;
  border: 1px solid #e7e9ee;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 4px 20px #20293912;
  max-width: calc(100% - 24px);
  overflow-x: auto;
}
.selection-toolbar > * {
  flex-shrink: 0;
}
.toolbar-divider {
  width: 1px;
  height: 20px;
  background: #e7e9ee;
  margin-inline: 4px;
}
</style>
