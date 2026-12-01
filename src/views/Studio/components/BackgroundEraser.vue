<script setup lang="ts">
/**
 * @file 人像抠图操作界面，组合工具、背景选项与蒙版预览。
 */

import { computed } from 'vue';
import { NButton, NSlider, NSelect, NSpin } from 'naive-ui';
import { usePortraitCutout } from '../usePortraitCutout';
const {
  canvas,
  loaded,
  busy,
  error,
  status,
  brush,
  hardness,
  tool,
  view,
  background,
  zoom,
  feather,
  dimensions,
  name,
  drawing,
  cursor,
  canUndo,
  canRedo,
  choose,
  automatic,
  history,
  move,
  start,
  stop,
  reset,
  download,
} = usePortraitCutout();
const locked = computed(() => busy.value || drawing.value);
const backgrounds = [
  { name: '透明', value: 'transparent' },
  { name: '白色', value: '#ffffff' },
  { name: '灰色', value: '#64748b' },
  { name: '蓝色', value: '#438edb' },
  { name: '红色', value: '#d74949' },
];
const zoomOptions = [50, 75, 100, 150, 200, 300, 400].map((value) => ({
  label: value === 100 ? '适应画布' : `${value}%`,
  value,
}));
const previewWidth = computed(() =>
  loaded.value && canvas.value
    ? (Math.min(
        680,
        Math.max(180, (canvas.value.width / canvas.value.height) * 520),
      ) *
        zoom.value) /
      100
    : 680,
);
</script>
<template>
  <div class="cutout-tool">
    <aside class="cutout-settings" aria-label="人像抠图工具">
      <div class="cutout-section">
        <h2>保留人物，换个背景</h2>
        <p>自动识别人像，再用笔刷修整细节。</p>
        <label class="cutout-upload" :class="{ disabled: locked }"
          ><span>{{ loaded ? '更换图片' : '选择人像图片' }}</span
          ><input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            :disabled="locked"
            @change="choose"
        /></label>
        <small>JPG / PNG / WebP，单张不超过 20 MB</small>
        <NButton
          type="primary"
          block
          size="large"
          :loading="busy"
          :disabled="!loaded || locked"
          @click="automatic"
          >{{ busy ? '正在处理…' : '自动抠人像' }}</NButton
        >
        <p class="cutout-note">
          在本机识别，不上传图片。适合主体清晰的人像；复杂发丝可用下方工具修整。
        </p>
      </div>
      <div class="cutout-section">
        <h3>手动修边</h3>
        <div class="cutout-segmented">
          <NButton
            :type="tool === 'erase' ? 'primary' : 'default'"
            :disabled="!loaded || locked"
            @click="
              tool = 'erase';
              view = 'result';
            "
            >擦除背景</NButton
          ><NButton
            :type="tool === 'restore' ? 'primary' : 'default'"
            :disabled="!loaded || locked"
            @click="
              tool = 'restore';
              view = 'result';
            "
            >恢复人物</NButton
          >
        </div>
        <label
          >画笔大小 <b>{{ brush }}</b
          ><NSlider
            v-model:value="brush"
            :min="4"
            :max="240"
            :disabled="!loaded || locked"
            aria-label="画笔大小"
        /></label>
        <label
          >画笔硬度 <b>{{ hardness }}%</b
          ><NSlider
            v-model:value="hardness"
            :min="0"
            :max="100"
            :disabled="!loaded || locked"
            aria-label="画笔硬度"
        /></label>
        <label
          >边缘柔化 <b>{{ feather }} px</b
          ><NSlider
            v-model:value="feather"
            :min="0"
            :max="8"
            :step="0.5"
            :disabled="!loaded || locked"
            aria-label="边缘柔化"
        /></label>
        <p class="cutout-note">
          柔边画笔适合发丝，硬边画笔适合衣物轮廓。放大画布后可滚动查看边缘。
        </p>
      </div>
      <div class="cutout-section">
        <h3>预览背景</h3>
        <div class="cutout-swatches">
          <button
            v-for="color in backgrounds"
            :key="color.value"
            :title="color.name"
            :aria-label="`${color.name}背景`"
            :aria-pressed="background === color.value"
            :class="{
              selected: background === color.value,
              checker: color.value === 'transparent',
            }"
            :style="{
              backgroundColor:
                color.value === 'transparent' ? undefined : color.value,
            }"
            :disabled="locked"
            @click="background = color.value"
          /><label title="自定义背景色"
            ><input
              type="color"
              :value="background === 'transparent' ? '#ffffff' : background"
              :disabled="locked"
              aria-label="自定义背景色"
              @input="background = ($event.target as HTMLInputElement).value"
          /></label>
        </div>
        <NButton
          type="primary"
          block
          :disabled="!loaded || locked"
          @click="download(false)"
          >下载透明 PNG</NButton
        ><NButton
          block
          :disabled="!loaded || locked || background === 'transparent'"
          @click="download(true)"
          >下载换底图片</NButton
        >
        <p class="cutout-note">
          透明 PNG 不包含预览底色；换底图片包含选定背景色。均保留原图尺寸。
        </p>
      </div>
    </aside>
    <section class="cutout-workspace" aria-label="抠图预览">
      <div class="cutout-toolbar">
        <div class="cutout-actions">
          <NButton
            size="small"
            :disabled="locked || !canUndo"
            @click="history(-1)"
            >撤销</NButton
          ><NButton
            size="small"
            :disabled="locked || !canRedo"
            @click="history(1)"
            >重做</NButton
          ><NButton size="small" :disabled="locked || !loaded" @click="reset"
            >重置</NButton
          >
        </div>
        <div class="cutout-actions">
          <NButton
            size="small"
            :type="view === 'original' ? 'primary' : 'default'"
            :disabled="!loaded || locked"
            @click="view = view === 'result' ? 'original' : 'result'"
            >{{ view === 'original' ? '返回抠图' : '查看原图' }}</NButton
          ><NSelect
            v-model:value="zoom"
            :options="zoomOptions"
            :disabled="!loaded || locked"
            class="cutout-zoom"
            aria-label="画布缩放"
          />
        </div>
      </div>
      <div
        class="cutout-stage checker"
        :class="{ empty: !loaded }"
        :style="
          background === 'transparent'
            ? {}
            : { backgroundImage: 'none', backgroundColor: background }
        "
      >
        <div v-if="!loaded" class="cutout-empty">
          <div class="portrait-symbol">
            <svg viewBox="0 0 100 120" aria-hidden="true">
              <circle cx="50" cy="35" r="20" />
              <path d="M15 108V96c0-24 15-37 35-37s35 13 35 37v12" /></svg
            ><span>✦</span>
          </div>
          <h3>从一张人像开始</h3>
          <p>选择图片 → 自动抠人像 → 修整边缘 → 下载</p>
          <small>模型随网站提供，无需配置第三方 API</small>
        </div>
        <div
          v-show="loaded"
          class="cutout-canvas-wrap"
          :style="{
            width: `${previewWidth}px`,
            maxWidth: zoom <= 100 ? '100%' : 'none',
          }"
        >
          <canvas
            ref="canvas"
            aria-label="人像抠图画布"
            :class="{ painting: view === 'result' && !busy }"
            @pointerdown="start"
            @pointermove="move"
            @pointerup="stop"
            @pointercancel="stop"
            @lostpointercapture="stop"
            @pointerleave="cursor = undefined"
          />
          <span
            v-if="cursor && view === 'result' && !busy"
            class="cutout-cursor"
            :style="{
              left: `${cursor.x}%`,
              top: `${cursor.y}%`,
              width: `${cursor.size}px`,
              height: `${cursor.size}px`,
            }"
          />
          <span v-if="view === 'original'" class="cutout-original-label"
            >原图预览 · 返回抠图后可继续修边</span
          >
        </div>
        <div v-if="busy" class="cutout-loading">
          <NSpin size="large" /><strong>正在处理图片</strong
          ><span>首次加载本地识别引擎可能需要几秒钟</span>
        </div>
      </div>
      <div class="cutout-footer">
        <span :title="name">{{
          loaded ? `${name} · ${dimensions}` : '支持透明背景与纯色换底'
        }}</span
        ><span>{{
          loaded ? '滚动画布可查看放大区域' : '图片仅在本机处理'
        }}</span>
      </div>
      <p role="status" class="cutout-status">
        {{ status || '上传后可自动抠图，也可直接使用擦除与恢复笔刷。' }}
      </p>
      <p v-if="error" role="alert" class="cutout-error">{{ error }}</p>
    </section>
  </div>
</template>
<style scoped>
.cutout-tool {
  padding: 24px;
  display: grid;
  grid-template-columns: 264px minmax(0, 1fr);
  gap: 24px;
  color: #263244;
}
.cutout-settings {
  border-right: 1px solid #edf0f5;
  padding-right: 22px;
  min-width: 0;
}
.cutout-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-bottom: 22px;
  margin-bottom: 22px;
  border-bottom: 1px solid #edf0f5;
}
.cutout-section:last-child {
  border: 0;
  margin: 0;
}
.cutout-section h2 {
  font-size: 18px;
  font-weight: 600;
  margin: 0;
}
.cutout-section h3 {
  font-size: 14px;
  font-weight: 600;
  margin: 0;
}
.cutout-section p,
.cutout-section small {
  font-size: 12px;
  color: #8590a2;
  line-height: 1.8;
  margin: 0;
}
.cutout-upload {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  height: 42px;
  border: 1px dashed #9db1ed;
  border-radius: 8px;
  color: #456be0;
  background: #f7f9ff;
  cursor: pointer;
}
.cutout-upload input {
  position: absolute;
  inset: 0;
  opacity: 0;
  width: 100%;
  cursor: pointer;
}
.cutout-upload:focus-within {
  outline: 2px solid #456be0;
  outline-offset: 2px;
}
.disabled {
  opacity: 0.5;
}
.cutout-segmented {
  display: flex;
  gap: 8px;
}
.cutout-segmented > * {
  flex: 1;
}
.cutout-section label:not(.cutout-upload) {
  font-size: 12px;
  line-height: 2;
}
.cutout-section label b {
  float: right;
  color: #7e899b;
  font-weight: 400;
}
.cutout-swatches {
  display: flex;
  gap: 8px;
  align-items: center;
}
.cutout-swatches button,
.cutout-swatches input {
  width: 30px;
  height: 30px;
  border: 1px solid #d5dce7;
  border-radius: 50%;
  cursor: pointer;
  padding: 0;
}
.cutout-swatches button.selected {
  outline: 2px solid #446aff;
  outline-offset: 3px;
}
.cutout-swatches input {
  border-radius: 6px;
}
.cutout-workspace {
  min-width: 0;
}
.cutout-toolbar {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.cutout-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}
.cutout-zoom {
  width: 120px;
}
.checker {
  background-color: #fff;
  background-image: linear-gradient(45deg, #e9edf4 25%, transparent 25%),
    linear-gradient(-45deg, #e9edf4 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #e9edf4 75%),
    linear-gradient(-45deg, transparent 75%, #e9edf4 75%);
  background-size: 20px 20px;
  background-position: 0 0, 0 10px, 10px -10px, -10px 0;
}
.cutout-stage {
  position: relative;
  min-height: 480px;
  max-height: 650px;
  overflow: auto;
  border: 1px solid #e6ebf3;
  border-radius: 12px;
  padding: 24px;
}
.cutout-stage.empty {
  display: grid;
  place-items: center;
  background: #f5f7fc;
}
.cutout-empty {
  text-align: center;
  color: #7d899d;
}
.cutout-empty h3 {
  color: #36445b;
  font-size: 18px;
  margin: 24px 0 12px;
}
.cutout-empty p {
  font-size: 12px;
  line-height: 2;
}
.cutout-empty small {
  font-size: 11px;
  color: #9ba5b6;
}
.portrait-symbol {
  position: relative;
  width: 100px;
  height: 120px;
  margin: auto;
  color: #9db1de;
}
.portrait-symbol svg {
  fill: #dfe7f8;
  stroke: #9db1de;
  stroke-width: 2;
  width: 100%;
}
.portrait-symbol span {
  position: absolute;
  right: -10px;
  top: 0;
  font-size: 30px;
  color: #597be5;
}
.cutout-canvas-wrap {
  position: relative;
  margin: auto;
  line-height: 0;
  flex-shrink: 0;
}
.cutout-canvas-wrap canvas {
  display: block;
  width: 100%;
  height: auto;
  touch-action: none;
}
.cutout-canvas-wrap canvas.painting {
  cursor: crosshair;
}
.cutout-cursor {
  position: absolute;
  border: 1px solid white;
  box-shadow: 0 0 0 1px #233553;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
}
.cutout-original-label {
  position: absolute;
  top: 12px;
  left: 12px;
  background: #fffdf0;
  color: #68593d;
  padding: 8px 10px;
  border-radius: 5px;
  font-size: 12px;
  line-height: 1.5;
  pointer-events: none;
}
.cutout-loading {
  position: absolute;
  inset: 0;
  min-height: 100%;
  background: #f8faffea;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  z-index: 2;
}
.cutout-loading span {
  font-size: 12px;
  color: #7d899d;
}
.cutout-footer {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  font-size: 11px;
  color: #9aa4b4;
  padding: 12px 0;
}
.cutout-footer span:first-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cutout-status {
  font-size: 12px;
  line-height: 1.8;
  color: #6d7f9d;
  margin: 12px 0;
}
.cutout-error {
  font-size: 12px;
  line-height: 1.8;
  color: #bd4545;
  overflow-wrap: anywhere;
}
@media (max-width: 900px) {
  .cutout-tool {
    grid-template-columns: 1fr;
  }
  .cutout-settings {
    border-right: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;
  }
  .cutout-section {
    margin: 0;
  }
  .cutout-workspace {
    grid-row: 1;
  }
  .cutout-stage {
    min-height: 320px;
    max-height: 500px;
    padding: 12px;
  }
}
@media (max-width: 520px) {
  .cutout-tool {
    padding: 14px;
  }
  .cutout-settings {
    grid-template-columns: 1fr;
  }
  .cutout-toolbar {
    gap: 8px;
  }
  .cutout-footer {
    flex-direction: column;
    gap: 6px;
  }
  .cutout-stage {
    min-height: 280px;
  }
  .cutout-empty p {
    max-width: 210px;
  }
}
</style>
