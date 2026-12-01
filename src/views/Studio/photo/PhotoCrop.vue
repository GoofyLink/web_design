<script setup lang="ts">
/**
 * @file 单图裁剪交互层：以归一化坐标表示选区，拖动结果交给父级处理。
 */

import { computed, ref } from 'vue';
import { NButton, NSelect, NModal, NCard } from 'naive-ui';
import type { PhotoSettings } from './photoModel';
const props = defineProps<{
  src: string;
  size: { width: number; height: number };
  crop: PhotoSettings['crop'];
}>();
const emit = defineEmits<{ apply: [crop: PhotoSettings['crop']]; close: [] }>();
const box = ref({ ...props.crop }),
  ratio = ref(0),
  surface = ref<HTMLElement>();
const style = computed(() => ({
  left: box.value.x * 100 + '%',
  top: box.value.y * 100 + '%',
  width: box.value.w * 100 + '%',
  height: box.value.h * 100 + '%',
}));
/** 把目标像素宽高比换算为归一化裁剪比例，并居中放置选区。 */
function preset(value: number) {
  ratio.value = value;
  if (!value) return;
  const normalized = (value * props.size.height) / props.size.width;
  const w = Math.min(1, normalized),
    h = Math.min(1, 1 / normalized);
  box.value = { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}
/** 捕获指针后安装本次拖动监听，结束或取消时统一解绑。 */
function drag(e: PointerEvent, mode: string) {
  e.preventDefault();
  const target = e.currentTarget as HTMLElement;
  target.setPointerCapture(e.pointerId);
  const start = { ...box.value },
    bounds = surface.value!.getBoundingClientRect(),
    x = e.clientX,
    y = e.clientY;
  /** 把屏幕位移转成归一化选区变化，限制越界并按需维持宽高比。 */
  const move = (event: PointerEvent) => {
    const dx = (event.clientX - x) / bounds.width,
      dy = (event.clientY - y) / bounds.height;
    if (mode === 'move') {
      box.value = {
        ...start,
        x: Math.max(0, Math.min(1 - start.w, start.x + dx)),
        y: Math.max(0, Math.min(1 - start.h, start.y + dy)),
      };
      return;
    }
    const left = mode.includes('w'),
      up = mode.includes('n');
    let w = Math.max(
      0.01,
      Math.min(
        left ? start.x + start.w : 1 - start.x,
        start.w + (left ? -dx : dx),
      ),
    );
    let h = Math.max(
      0.01,
      Math.min(up ? start.y + start.h : 1 - start.y, start.h + (up ? -dy : dy)),
    );
    if (ratio.value) {
      const r = (ratio.value * props.size.height) / props.size.width;
      h = w / r;
      const maxH = up ? start.y + start.h : 1 - start.y;
      if (h > maxH) {
        h = maxH;
        w = h * r;
      }
    }
    box.value = {
      x: left ? start.x + start.w - w : start.x,
      y: up ? start.y + start.h - h : start.y,
      w,
      h,
    };
  };
  /** 释放本次裁剪拖动的移动、抬起和取消监听。 */
  const end = () => {
    target.removeEventListener('pointermove', move);
    target.removeEventListener('pointerup', end);
    target.removeEventListener('pointercancel', end);
  };
  target.addEventListener('pointermove', move);
  target.addEventListener('pointerup', end);
  target.addEventListener('pointercancel', end);
}
</script>
<template>
  <NModal :show="true" :mask-closable="false" @update:show="emit('close')"
    ><NCard
      class="photo-crop-card"
      role="dialog"
      aria-modal="true"
      aria-label="裁剪图片"
      :bordered="false"
    >
      <header>
        <h2>裁剪图片</h2>
        <NButton @click="emit('close')">取消</NButton>
      </header>
      <p>拖动选框移动，拖动四角调整范围。裁剪基于原图，可随时重新调整。</p>
      <NSelect
        aria-label="裁剪比例"
        :value="ratio"
        :options="[
          { label: '自由裁剪', value: 0 },
          { label: '1:1', value: 1 },
          { label: '2:3', value: 2 / 3 },
          { label: '3:2', value: 1.5 },
          { label: '3:4', value: 0.75 },
          { label: '4:3', value: 4 / 3 },
          { label: '9:16', value: 9 / 16 },
          { label: '16:9', value: 16 / 9 },
        ]"
        @update:value="preset"
      />
      <div class="photo-crop-space">
        <div ref="surface" class="photo-crop-surface">
          <img :src="src" alt="原图裁剪" draggable="false" />
          <div
            class="photo-crop-box"
            :style="style"
            @pointerdown="drag($event, 'move')"
          >
            <i /><i /><i /><i /><button
              v-for="corner in ['nw', 'ne', 'sw', 'se']"
              :key="corner"
              :class="corner"
              :aria-label="'裁剪角 ' + corner"
              @pointerdown.stop="drag($event, corner)"
            />
          </div>
        </div>
      </div>
      <footer>
        <span
          >{{ Math.round(box.w * size.width) }} ×
          {{ Math.round(box.h * size.height) }} px</span
        ><NButton type="primary" @click="emit('apply', box)">应用裁剪</NButton>
      </footer>
    </NCard></NModal
  >
</template>
