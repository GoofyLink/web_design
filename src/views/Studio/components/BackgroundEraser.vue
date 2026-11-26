<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue";
import { onBeforeRouteLeave, onBeforeRouteUpdate } from "vue-router";
import { canvasBlob, decodeImage, downloadBlob } from "../toolImages";
const canvas = ref<HTMLCanvasElement>(),
  loaded = ref(false),
  busy = ref(false),
  error = ref(""),
  brush = ref(40),
  restore = ref(false),
  dirty = ref(false);
let original: ImageBitmap | undefined,
  name = "图片",
  drawing = false,
  previous: { x: number; y: number } | undefined;
async function choose(event: Event) {
  const input = event.target as HTMLInputElement,
    file = input.files?.[0];
  input.value = "";
  if (
    !file ||
    (dirty.value && !confirm("更换图片会丢失当前擦除结果，确定继续？"))
  )
    return;
  busy.value = true;
  error.value = "";
  try {
    const bitmap = await decodeImage(file);
    original?.close();
    original = bitmap;
    name = file.name.replace(/\.[^.]+$/, "");
    reset();
    loaded.value = true;
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
function reset() {
  if (!canvas.value || !original) return;
  canvas.value.width = original.width;
  canvas.value.height = original.height;
  canvas.value.getContext("2d")!.drawImage(original, 0, 0);
  dirty.value = false;
}
function paint(e: PointerEvent) {
  if (!drawing || !canvas.value || !original) return;
  const c = canvas.value,
    rect = c.getBoundingClientRect(),
    ctx = c.getContext("2d")!;
  const point = {
    x: ((e.clientX - rect.left) * c.width) / rect.width,
    y: ((e.clientY - rect.top) * c.height) / rect.height,
  };
  const radius = (brush.value * c.width) / rect.width / 2;
  ctx.save();
  ctx.beginPath();
  const start = previous || point,
    steps = Math.ceil(
      Math.hypot(point.x - start.x, point.y - start.y) / Math.max(1, radius / 2)
    );
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 1;
    const x = start.x + (point.x - start.x) * t,
      y = start.y + (point.y - start.y) * t;
    ctx.moveTo(x + radius, y);
    ctx.arc(x, y, radius, 0, Math.PI * 2);
  }
  ctx.clip();
  ctx.clearRect(0, 0, c.width, c.height);
  if (restore.value) ctx.drawImage(original, 0, 0);
  ctx.restore();
  previous = point;
  dirty.value = true;
}
function start(e: PointerEvent) {
  if (!loaded.value || busy.value || e.button !== 0) return;
  drawing = true;
  previous = undefined;
  canvas.value!.setPointerCapture(e.pointerId);
  paint(e);
}
function stop() {
  drawing = false;
  previous = undefined;
}
async function download() {
  if (!canvas.value) return;
  busy.value = true;
  try {
    downloadBlob(await canvasBlob(canvas.value), name + "-透明.png");
    dirty.value = false;
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
const canLeave = () =>
  !busy.value && (!dirty.value || confirm("擦除结果尚未下载，确定离开？"));
onBeforeRouteLeave(canLeave);
onBeforeRouteUpdate(canLeave);
function beforeUnload(e: BeforeUnloadEvent) {
  if (dirty.value) {
    e.preventDefault();
    e.returnValue = "";
  }
}
window.addEventListener("beforeunload", beforeUnload);
onBeforeUnmount(() => {
  original?.close();
  window.removeEventListener("beforeunload", beforeUnload);
});
</script>
<template>
  <div class="raster-tool">
    <div class="tool-controls">
      <label class="tool-file"
        >选择图片<input
          :disabled="busy"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          @change="choose" /></label
      ><label
        >画笔 {{ brush }} px<input
          v-model.number="brush"
          type="range"
          min="4"
          max="160" /></label
      ><label><input v-model="restore" type="checkbox" /> 恢复原图笔刷</label
      ><button :disabled="!loaded || busy" @click="reset">重置</button
      ><button
        class="tool-primary"
        :disabled="!loaded || busy"
        @click="download"
      >
        下载透明 PNG
      </button>
    </div>
    <p class="tool-hint">
      手动抠图：按住鼠标或手指涂抹背景即可擦除，勾选恢复笔刷修复边缘。当前未接入
      AI 自动识别人像。下载后可在图片编辑工具中继续排版。
    </p>
    <div class="eraser-stage">
      <p v-if="!loaded">选择图片后，在这里擦除背景</p>
      <canvas
        v-show="loaded"
        ref="canvas"
        aria-label="手动背景擦除画布"
        @pointerdown="start"
        @pointermove="paint"
        @pointerup="stop"
        @pointercancel="stop"
        @lostpointercapture="stop"
      />
    </div>
    <p role="alert" class="tool-error">{{ error }}</p>
  </div>
</template>
