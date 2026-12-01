<template>
  <div class="file-input" @click="handleClick()">
    <slot></slot>
    <input
      class="input"
      type="file"
      name="upload"
      ref="inputRef"
      :accept="accept"
      @change="($event) => handleChange($event)"
    />
  </div>
</template>

<script lang="ts" setup>
/**
 * @file 包装隐藏文件输入，通过事件向调用方返回选择的文件。
 */

import { ref } from 'vue';

defineProps({
  accept: {
    type: String,
    default: 'image/*',
  },
});

const emit = defineEmits<{
  (event: 'change', payload: FileList): void;
}>();

const inputRef = ref<HTMLInputElement>();

const handleClick = () => {
  if (!inputRef.value) return;
  inputRef.value.value = '';
  inputRef.value.click();
};
const handleChange = (e: Event) => {
  const files = (e.target as HTMLInputElement).files;
  if (files) emit('change', files);
};
</script>

<style lang="scss" scoped>
.input {
  display: none;
}
</style>
