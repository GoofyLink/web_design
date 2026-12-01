<script setup lang="ts">
/**
 * @file 单图文字工具面板：发出添加、更新和删除文字事件，不直接操作文件存储。
 */

import {
  NButton,
  NInput,
  NInputNumber,
  NSelect,
  NSlider,
  NColorPicker,
} from 'naive-ui';
defineProps<{ selected: Record<string, any> | null }>();
const emit = defineEmits<{
  add: [style: string];
  update: [values: Record<string, any>];
  remove: [];
}>();
</script>
<template>
  <div class="photo-section">
    <NButton type="primary" block @click="emit('add', 'title')"
      >＋ 添加文字</NButton
    >
    <p class="photo-hint">双击画布文字编辑，拖动边角缩放或旋转。</p>
    <div class="photo-text-presets">
      <NButton secondary @click="emit('add', 'title')"
        ><strong>标题文字</strong></NButton
      ><NButton secondary @click="emit('add', 'body')">正文内容</NButton
      ><NButton secondary class="outlined" @click="emit('add', 'outline')"
        >描边文字</NButton
      ><NButton secondary @click="emit('add', 'underline')"
        ><u>强调文字</u></NButton
      >
    </div>
    <template v-if="selected"
      ><h3>文字属性</h3>
      <NInput
        :input-props="{ 'aria-label': '文字内容' }"
        type="textarea"
        :value="selected.text"
        @update:value="emit('update', { text: $event })"
      />
      <NSelect
        aria-label="字体"
        :value="selected.fontFamily"
        :options="[
          { label: '无衬线体', value: 'sans-serif' },
          { label: '衬线体', value: 'serif' },
          { label: '等宽字体', value: 'monospace' },
        ]"
        @update:value="emit('update', { fontFamily: $event })"
      />
      <label
        >字号<NInputNumber
          :input-props="{ 'aria-label': '文字字号' }"
          :min="1"
          :max="1000"
          :value="selected.fontSize"
          @update:value="(v) => v && emit('update', { fontSize: v })"
      /></label>
      <label>文字颜色</label
      ><NColorPicker
        :value="selected.fill"
        :modes="['hex']"
        :show-alpha="false"
        :swatches="['#202738', '#ffffff', '#3264ff', '#ffb545', '#ec4899']"
        @update:value="emit('update', { fill: $event })"
      />
      <div class="photo-grid">
        <NButton
          :type="selected.fontWeight === 'bold' ? 'primary' : 'default'"
          @click="
            emit('update', {
              fontWeight: selected.fontWeight === 'bold' ? 'normal' : 'bold',
            })
          "
          >加粗</NButton
        ><NButton
          :type="selected.fontStyle === 'italic' ? 'primary' : 'default'"
          @click="
            emit('update', {
              fontStyle: selected.fontStyle === 'italic' ? 'normal' : 'italic',
            })
          "
          >斜体</NButton
        >
      </div>
      <NSelect
        aria-label="文字对齐"
        :value="selected.textAlign"
        :options="[
          { label: '左对齐', value: 'left' },
          { label: '居中', value: 'center' },
          { label: '右对齐', value: 'right' },
        ]"
        @update:value="emit('update', { textAlign: $event })"
      />
      <label
        >不透明度<span>{{ Math.round(selected.opacity * 100) }}%</span></label
      ><NSlider
        :value="Math.round(selected.opacity * 100)"
        @update:value="emit('update', { opacity: $event / 100 })"
      />
      <NButton type="error" secondary @click="emit('remove')"
        >删除选中文字</NButton
      ></template
    >
    <p v-else class="photo-hint">选中文字后，可修改内容、字体、颜色与样式。</p>
  </div>
</template>
