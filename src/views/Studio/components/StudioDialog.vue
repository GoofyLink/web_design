<script setup lang="ts">
/**
 * @file 基于 Naive UI 的统一弹窗外壳，集中控制可见性、标题和关闭事件。
 */

import { onMounted, ref } from 'vue';
import StudioIcon from './StudioIcon.vue';
defineProps<{ title: string; wide?: boolean }>();
const emit = defineEmits<{ (e: 'close'): void }>();
const dialog = ref<HTMLDialogElement>();
onMounted(() => dialog.value?.showModal());
</script>
<template>
  <dialog
    ref="dialog"
    class="studio-dialog"
    :class="{ wide }"
    :aria-label="title"
    @cancel.prevent="emit('close')"
    @click="$event.target === dialog && emit('close')"
  >
    <div class="dialog-heading">
      <h2>{{ title }}</h2>
      <button aria-label="关闭弹窗" @click="emit('close')">
        <StudioIcon name="close" />
      </button>
    </div>
    <slot />
  </dialog>
</template>
<style scoped>
.studio-dialog {
  border: 0;
  border-radius: 18px;
  width: 440px;
  max-width: calc(100vw - 32px);
  max-height: 90dvh;
  padding: 26px;
  color: #293140;
  box-shadow: 0 24px 100px #19234435;
  background: white;
  overflow: auto;
}
.studio-dialog::backdrop {
  background: #18243a55;
  backdrop-filter: blur(5px);
}
.studio-dialog.wide {
  width: 760px;
}
.dialog-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}
.dialog-heading h2 {
  font-size: 17px;
  font-weight: 650;
}
.dialog-heading button {
  border: 0;
  background: #f6f7fa;
  border-radius: 50%;
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  cursor: pointer;
}
.studio-dialog :deep(button),
.studio-dialog :deep(input) {
  font: inherit;
}
.studio-dialog :deep(button) {
  cursor: pointer;
}
@media (max-width: 600px) {
  .studio-dialog {
    padding: 20px;
  }
}
</style>
