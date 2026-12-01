<script setup lang="ts">
/**
 * @file 浏览器本地批量图片处理界面，管理队列、取消、逐项结果和 ZIP 下载。
 */

import { computed, onBeforeUnmount, reactive, ref } from 'vue';
import {
  NButton,
  NSelect,
  NInputNumber,
  NSlider,
  NSwitch,
  NProgress,
} from 'naive-ui';
import JSZip from 'jszip';
import { downloadBlob } from '../toolImages';
import type { BatchOptions } from '../batchGeometry';
const files = ref<File[]>([]),
  busy = ref(false),
  packing = ref(false),
  error = ref(''),
  progress = ref('');
const options = reactive<BatchOptions>({
  mode: 'longest',
  width: 1920,
  height: 1080,
  percent: 100,
  upscale: false,
  format: 'jpg',
  quality: 90,
  background: '#ffffff',
  transparent: true,
});
/** 单张图片处理结果，保留原尺寸、输出尺寸或失败原因供队列展示。 */
interface Result {
  name: string;
  blob?: Blob;
  error?: string;
  width?: number;
  height?: number;
  originalWidth?: number;
  originalHeight?: number;
  sourceSize: number;
}
const results = ref<Result[]>([]);
const modes = [
  { label: '保持原尺寸', value: 'original' },
  { label: '限制最长边', value: 'longest' },
  { label: '指定宽度 · 等比例', value: 'width' },
  { label: '指定高度 · 等比例', value: 'height' },
  { label: '按百分比缩放', value: 'percent' },
  { label: '固定宽高 · 完整图片留白', value: 'contain' },
  { label: '固定宽高 · 居中裁剪', value: 'cover' },
  { label: '固定宽高 · 拉伸', value: 'stretch' },
];
const formats = ['jpg', 'png', 'webp', 'avif', 'bmp', 'tiff'].map((value) => ({
  label: value.toUpperCase(),
  value,
}));
const fixed = computed(() =>
  ['contain', 'cover', 'stretch'].includes(options.mode),
);
const lossy = computed(() => ['jpg', 'webp', 'avif'].includes(options.format));
const successes = computed(() => results.value.filter((r) => r.blob));
const locked = computed(() => busy.value || packing.value);
let worker: Worker | undefined,
  rejectPending: ((error: Error) => void) | undefined;
/** 将字节大小转成界面可读的 KB 或 MB。 */
function size(n: number) {
  return n < 1024 * 1024
    ? `${(n / 1024).toFixed(1)} KB`
    : `${(n / 1024 / 1024).toFixed(2)} MB`;
}
/** 接收文件集合并限制数量和总字节数，选择新文件后清空旧结果。 */
function choose(event: Event) {
  const input = event.target as HTMLInputElement,
    selected = Array.from(input.files || []);
  input.value = '';
  if (!selected.length) return;
  if (
    selected.length > 30 ||
    selected.reduce((n, f) => n + f.size, 0) > 200 * 1024 * 1024
  ) {
    error.value = '一次最多 30 张，总大小不超过 200 MB';
    return;
  }
  files.value = selected;
  results.value = [];
  error.value = '';
  progress.value = '';
}
/** 终止当前 Worker 并拒绝等待中的 Promise，使队列能退出等待。 */
function cancel() {
  worker?.terminate();
  worker = undefined;
  rejectPending?.(Error('已取消'));
  rejectPending = undefined;
}
onBeforeUnmount(cancel);
/** 为单张图片创建 Worker，完成或失败后统一终止并清理待取消回调。 */
function convert(
  file: File,
  snapshot: BatchOptions,
): Promise<Omit<Result, 'name' | 'sourceSize'>> {
  return new Promise<Omit<Result, 'name' | 'sourceSize'>>((resolve, reject) => {
    worker = new Worker(new URL('../batchImages.worker.ts', import.meta.url), {
      type: 'module',
    });
    rejectPending = reject;
    worker.onmessage = (e) => resolve(e.data);
    worker.onerror = (e) => {
      e.preventDefault();
      reject(Error('图片处理失败，请检查图片或更换格式'));
    };
    worker.postMessage({ file, options: snapshot });
  }).finally(() => {
    worker?.terminate();
    worker = undefined;
    rejectPending = undefined;
  });
}
/** 使用同一参数快照串行处理图片，控制结果总大小，失败或取消后保留已有成功项。 */
async function process() {
  busy.value = true;
  results.value = [];
  error.value = '';
  const snapshot = { ...options };
  let bytes = 0;
  try {
    for (const [index, file] of files.value.entries()) {
      progress.value = `正在处理 ${index + 1} / ${files.value.length}：${
        file.name
      }`;
      const result = await convert(file, snapshot);
      if (result.blob) {
        bytes += result.blob.size;
        if (bytes > 300 * 1024 * 1024)
          throw Error(
            '处理结果已达 300 MB，请先下载已有结果，再分批处理剩余图片',
          );
      }
      results.value.push({
        ...result,
        sourceSize: file.size,
        name: `${index + 1}-${file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[\\/:*?"<>|]/g, '_')}.${snapshot.format}`,
      });
    }
    progress.value = `处理完成：${successes.value.length} 张成功，${
      results.value.length - successes.value.length
    } 张失败`;
  } catch (e) {
    progress.value = `${(e as Error).message}；已保留 ${
      successes.value.length
    } 张成功结果`;
  } finally {
    busy.value = false;
  }
}
/** 仅把成功结果加入 ZIP，并复用 Blob 下载入口。 */
async function downloadAll() {
  packing.value = true;
  error.value = '';
  try {
    const zip = new JSZip();
    successes.value.forEach((r) => zip.file(r.name, r.blob!));
    downloadBlob(
      await zip.generateAsync({ type: 'blob' }),
      '绘作-批量图片.zip',
    );
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    packing.value = false;
  }
}
</script>
<template>
  <div class="batch-tool">
    <div class="batch-heading">
      <div>
        <h2>批量图片处理</h2>
        <p>一次设置，统一转换格式与尺寸。图片在浏览器本地处理。</p>
      </div>
      <span class="local-tag">本地处理 · 无需上传</span>
    </div>
    <div class="batch-layout">
      <section class="batch-settings" aria-label="处理设置">
        <h3>01 <span>输出格式</span></h3>
        <label
          >保存为<NSelect
            v-model:value="options.format"
            :options="formats"
            :disabled="locked"
            aria-label="输出格式"
        /></label>
        <label v-if="lossy"
          >图片质量 <b>{{ options.quality }}%</b
          ><NSlider
            v-model:value="options.quality"
            :min="10"
            :max="100"
            :disabled="locked"
            aria-label="图片质量"
        /></label>
        <p class="note">
          {{
            lossy
              ? '质量越高，细节越清晰，文件通常越大。AVIF 编码需要更长时间。'
              : 'PNG 无损压缩；BMP / TIFF 为未压缩输出，文件可能明显变大。'
          }}
        </p>
        <h3>02 <span>调整尺寸</span></h3>
        <label
          >缩放方式<NSelect
            v-model:value="options.mode"
            :options="modes"
            :disabled="locked"
            aria-label="缩放方式"
        /></label>
        <div class="dimensions">
          <label v-if="fixed || ['longest', 'width'].includes(options.mode)"
            >{{ options.mode === 'longest' ? '最长边 / px' : '宽度 / px'
            }}<NInputNumber
              v-model:value="options.width"
              :min="1"
              :max="8192"
              :precision="0"
              :disabled="locked"
              :clearable="false"
              aria-label="宽度"
          /></label>
          <label v-if="fixed || options.mode === 'height'"
            >高度 / px<NInputNumber
              v-model:value="options.height"
              :min="1"
              :max="8192"
              :precision="0"
              :disabled="locked"
              :clearable="false"
              aria-label="高度"
          /></label>
          <label v-if="options.mode === 'percent'"
            >缩放比例 / %<NInputNumber
              v-model:value="options.percent"
              :min="1"
              :max="400"
              :disabled="locked"
              :clearable="false"
              aria-label="缩放比例"
          /></label>
        </div>
        <div v-if="fixed" class="presets">
          <NButton
            v-for="p in [
              [1080, 1080],
              [1080, 1440],
              [1920, 1080],
            ]"
            :key="p.join()"
            size="tiny"
            :disabled="locked"
            @click="
              options.width = p[0];
              options.height = p[1];
            "
            >{{ p[0] }} × {{ p[1] }}</NButton
          >
        </div>
        <label
          v-if="!['original', 'stretch'].includes(options.mode)"
          class="switch-row"
          >允许放大小图<NSwitch
            v-model:value="options.upscale"
            :disabled="locked"
            aria-label="允许放大小图"
        /></label>
        <p class="note">
          {{
            options.mode === 'stretch'
              ? '拉伸会改变图片比例，可能导致变形。'
              : options.mode === 'cover'
              ? '居中裁剪超出画布的区域；关闭放大时，小图不足的区域会留白。'
              : '默认不放大小图。固定宽高时，图片居中放置；每张最多 4000 万像素。'
          }}
        </p>
        <h3>03 <span>背景设置</span></h3>
        <label
          v-if="!['jpg', 'bmp'].includes(options.format)"
          class="switch-row"
          >保留透明背景<NSwitch
            v-model:value="options.transparent"
            :disabled="locked"
            aria-label="保留透明背景"
        /></label>
        <label
          v-if="!options.transparent || ['jpg', 'bmp'].includes(options.format)"
          class="switch-row"
          >透明区域 / 留白填充<input
            v-model="options.background"
            type="color"
            :disabled="locked"
            aria-label="背景颜色"
        /></label>
        <NButton
          type="primary"
          block
          size="large"
          :disabled="locked || !files.length"
          @click="process"
          >开始批量处理{{
            files.length ? ` · ${files.length} 张` : ''
          }}</NButton
        >
        <NButton v-if="busy" block @click="cancel"
          >取消处理，保留已完成结果</NButton
        >
      </section>
      <section class="batch-workspace" aria-label="图片队列">
        <label class="batch-drop" :class="{ disabled: locked }"
          ><span class="upload-symbol">＋</span
          ><strong>{{
            files.length ? '重新选择图片' : '选择需要处理的图片'
          }}</strong
          ><span>支持 JPG、PNG、WebP、AVIF、BMP、TIFF、GIF</span
          ><small>最多 30 张 / 合计 200 MB / 单张 20 MB</small
          ><input
            type="file"
            multiple
            :disabled="locked"
            accept=".jpg,.jpeg,.png,.webp,.avif,.bmp,.tif,.tiff,.gif"
            @change="choose"
        /></label>
        <p class="note">
          GIF / 动态图片只处理首帧，TIFF
          只处理第一页；不保留动画和原文件元数据。PSD 分层导入请使用“创建设计”。
        </p>
        <div class="queue-heading">
          <h3>
            处理队列 <small>{{ files.length }} 张</small>
          </h3>
          <NButton
            v-if="files.length"
            text
            :disabled="locked"
            @click="
              files = [];
              results = [];
              progress = '';
            "
            >清空</NButton
          >
        </div>
        <p role="status" class="batch-status">
          {{ progress || '添加图片后，选择左侧参数即可开始。' }}
        </p>
        <NProgress
          v-if="busy"
          type="line"
          :percentage="Math.round((results.length / files.length) * 100)"
          :show-indicator="false"
        />
        <ul class="batch-items">
          <li v-for="(file, index) in files" :key="index">
            <span class="file-number">{{
              String(index + 1).padStart(2, '0')
            }}</span>
            <div class="file-info">
              <strong :title="file.name">{{ file.name }}</strong
              ><small
                >{{ size(file.size)
                }}<template v-if="results[index]?.blob">
                  · {{ results[index].originalWidth }} ×
                  {{ results[index].originalHeight }} →
                  {{ results[index].width }} × {{ results[index].height }} ·
                  输出 {{ size(results[index].blob!.size) }}</template
                ></small
              ><span v-if="results[index]?.error" class="failure">{{
                results[index].error
              }}</span>
            </div>
            <NButton
              v-if="results[index]?.blob"
              size="small"
              @click="downloadBlob(results[index].blob!, results[index].name)"
              >下载</NButton
            ><NButton
              v-else-if="!results.length"
              text
              :disabled="locked"
              @click="files.splice(index, 1)"
              >移除</NButton
            >
          </li>
        </ul>
        <NButton
          v-if="successes.length"
          type="primary"
          :loading="packing"
          :disabled="locked"
          @click="downloadAll"
          >打包下载 {{ successes.length }} 张图片（ZIP）</NButton
        >
        <p v-if="error" role="alert" class="failure">{{ error }}</p>
      </section>
    </div>
  </div>
</template>
<style scoped>
.batch-tool {
  max-width: 1200px;
  margin: auto;
  color: #263244;
}
.batch-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}
.batch-heading h2 {
  font-size: 24px;
  margin: 0 0 8px;
}
.batch-heading p,
.note {
  color: #7b8595;
  font-size: 12px;
  line-height: 1.8;
}
.local-tag {
  padding: 7px 12px;
  border-radius: 20px;
  background: #eaf6f1;
  color: #388266;
  font-size: 12px;
  white-space: nowrap;
}
.batch-layout {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  gap: 24px;
}
.batch-settings,
.batch-workspace {
  background: white;
  border: 1px solid #e9ecf1;
  border-radius: 16px;
  padding: 24px;
  min-width: 0;
}
.batch-settings {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.batch-settings h3 {
  font-size: 12px;
  color: #959fb0;
  margin: 8px 0 0;
}
.batch-settings h3 span {
  font-size: 14px;
  color: #263244;
  margin-left: 10px;
}
.batch-settings label {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 12px;
}
.batch-settings .switch-row {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}
.dimensions {
  display: flex;
  gap: 10px;
}
.dimensions label {
  min-width: 0;
  flex: 1;
}
.presets {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.note {
  margin: 0;
}
.batch-drop {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 210px;
  border: 1px dashed #bfc9e3;
  border-radius: 12px;
  background: #f7f9ff;
  text-align: center;
  padding: 16px;
  cursor: pointer;
}
.batch-drop input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
  width: 100%;
  height: 100%;
}
.batch-drop:focus-within {
  outline: 2px solid #5678df;
  outline-offset: 3px;
}
.batch-drop span,
.batch-drop small {
  font-size: 12px;
  color: #7b8595;
}
.batch-drop .upload-symbol {
  font-size: 32px;
  color: #5878dc;
}
.batch-drop.disabled {
  opacity: 0.6;
}
.batch-workspace > .note {
  margin-top: 12px;
}
.queue-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 24px;
}
.queue-heading h3 {
  font-size: 15px;
}
.queue-heading small {
  color: #919aaa;
  font-weight: 400;
  margin-left: 8px;
}
.batch-status {
  font-size: 12px;
  color: #7b8595;
  overflow-wrap: anywhere;
}
.batch-items {
  padding: 0;
  list-style: none;
  max-height: 540px;
  overflow: auto;
  margin: 12px 0 20px;
}
.batch-items li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 0;
  border-bottom: 1px solid #f0f2f5;
}
.file-number {
  font-size: 12px;
  color: #9ca8bc;
}
.file-info {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.file-info strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 500;
}
.file-info small {
  color: #8a94a4;
  font-size: 11px;
}
.failure {
  color: #c34646;
  font-size: 12px;
}
.switch-row input {
  width: 36px;
  height: 28px;
  border: 0;
  padding: 0;
  background: none;
}
@media (max-width: 850px) {
  .batch-layout {
    grid-template-columns: 1fr;
  }
  .batch-heading {
    align-items: flex-start;
    flex-direction: column;
  }
  .batch-settings,
  .batch-workspace {
    padding: 18px;
  }
}
</style>
