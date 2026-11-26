<script setup lang="ts">
import { ref } from "vue";
import { onBeforeRouteLeave, onBeforeRouteUpdate } from "vue-router";
import JSZip from "jszip";
import { canvasBlob, decodeImage, downloadBlob } from "../toolImages";
const files = ref<File[]>([]),
  width = ref(1920),
  format = ref("image/jpeg"),
  quality = ref(90),
  busy = ref(false),
  error = ref(""),
  progress = ref("");
const results = ref<{ name: string; blob?: Blob; error?: string }[]>([]);
function choose(event: Event) {
  const input = event.target as HTMLInputElement,
    selected = Array.from(input.files || []);
  input.value = "";
  if (
    selected.length > 30 ||
    selected.reduce((n, f) => n + f.size, 0) > 200 * 1024 * 1024
  ) {
    error.value = "一次最多 30 张，总文件大小不超过 200 MB";
    return;
  }
  files.value = selected;
  results.value = [];
  error.value = "";
}
async function process() {
  if (!Number.isInteger(width.value) || width.value < 1 || width.value > 8192) {
    error.value = "最长边请输入 1–8192 的整数";
    return;
  }
  busy.value = true;
  error.value = "";
  results.value = [];
  const edge = width.value,
    mime = format.value,
    q = quality.value / 100;
  try {
    for (let i = 0; i < files.value.length; i++) {
      const file = files.value[i];
      progress.value = `正在处理 ${i + 1} / ${files.value.length}`;
      let bitmap: ImageBitmap | undefined;
      try {
        bitmap = await decodeImage(file);
        const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(bitmap.width * scale));
        c.height = Math.max(1, Math.round(bitmap.height * scale));
        const ctx = c.getContext("2d")!;
        if (mime === "image/jpeg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, c.width, c.height);
        }
        ctx.drawImage(bitmap, 0, 0, c.width, c.height);
        const blob = await canvasBlob(c, mime, q);
        const ext =
          blob.type === "image/jpeg"
            ? "jpg"
            : blob.type === "image/webp"
            ? "webp"
            : "png";
        results.value.push({
          name: `${i + 1}-${file.name
            .replace(/\.[^.]+$/, "")
            .replace(/[\\/:*?"<>|]/g, "_")}.${ext}`,
          blob,
        });
        c.width = 0;
        c.height = 0;
      } catch (e) {
        results.value.push({ name: file.name, error: (e as Error).message });
      } finally {
        bitmap?.close();
      }
    }
    progress.value = `处理完成：${
      results.value.filter((r) => r.blob).length
    } / ${files.value.length} 张成功`;
  } finally {
    busy.value = false;
  }
}
async function downloadAll() {
  busy.value = true;
  error.value = "";
  try {
    const zip = new JSZip();
    for (const result of results.value)
      if (result.blob) zip.file(result.name, result.blob);
    downloadBlob(
      await zip.generateAsync({ type: "blob" }),
      "绘作-批量图片.zip"
    );
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
const canLeave = () => !busy.value;
onBeforeRouteLeave(canLeave);
onBeforeRouteUpdate(canLeave);
</script>
<template>
  <div class="raster-tool">
    <div class="tool-controls">
      <label class="tool-file"
        >选择多张图片<input
          :disabled="busy"
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp"
          @change="choose" /></label
      ><label
        >最长边 / px<input
          v-model.number="width"
          :disabled="busy"
          type="number"
          min="1"
          max="8192" /></label
      ><label
        >格式<select v-model="format" :disabled="busy">
          <option value="image/jpeg">JPG</option>
          <option value="image/png">PNG</option>
          <option value="image/webp">WebP</option>
        </select></label
      ><label v-if="format !== 'image/png'"
        >质量 {{ quality }}%<input
          v-model.number="quality"
          :disabled="busy"
          type="range"
          min="10"
          max="100" /></label
      ><button
        class="tool-primary"
        :disabled="busy || !files.length"
        @click="process"
      >
        {{ busy ? "处理中…" : "开始批量处理" }}
      </button>
    </div>
    <p class="tool-hint">
      本地处理，不上传原图。最多 30 张 / 合计 200 MB，单张 20
      MB。等比例缩小，不放大小图；JPG 透明区域填充白色。
    </p>
    <p role="status">{{ progress || `已选择 ${files.length} 张图片` }}</p>
    <ul class="batch-list">
      <li v-for="(file, index) in files" :key="index">
        <span>{{ file.name }}</span
        ><small>{{ (file.size / 1024).toFixed(0) }} KB</small>
      </li>
    </ul>
    <div v-if="results.length">
      <h3>处理结果</h3>
      <ul class="batch-list">
        <li v-for="result in results" :key="result.name">
          <span>{{ result.name }}</span
          ><span v-if="result.error" class="tool-error">{{ result.error }}</span
          ><button
            v-else-if="result.blob"
            @click="downloadBlob(result.blob, result.name)"
          >
            下载 · {{ (result.blob.size / 1024).toFixed(0) }} KB
          </button>
        </li>
      </ul>
      <button
        class="tool-primary"
        :disabled="busy || !results.some((r) => r.blob)"
        @click="downloadAll"
      >
        打包下载成功结果（ZIP）
      </button>
    </div>
    <p class="tool-error" role="alert">{{ error }}</p>
  </div>
</template>
