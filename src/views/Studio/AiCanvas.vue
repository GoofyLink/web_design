<script setup lang="ts">
/**
 * @file AI 画布页面：左侧编辑、右侧描述与本地排版入口，复用作品编辑器保存流程。
 */

import { onMounted, ref } from 'vue';
import { useRoute, onBeforeRouteLeave } from 'vue-router';
import {
  NButton,
  NIcon,
  NAlert,
  NConfigProvider,
  NInputNumber,
  zhCN,
} from 'naive-ui';
import {
  AddOutline,
  TextOutline,
  SquareOutline,
  ArrowUndoOutline,
  ArrowRedoOutline,
  HomeOutline,
  HandLeftOutline,
  MoveOutline,
  ImageOutline,
} from '@vicons/ionicons5';
import { studioTheme } from './studioTheme';
import { useDesignEditor } from './useDesignEditor';
import CanvasAssistant from './aiCanvas/CanvasAssistant.vue';
import CanvasInspector from './aiCanvas/CanvasInspector.vue';
import type { LocalLayoutRequest } from './aiCanvas/localLayout';
import './aiCanvas/aiCanvas.css';
const route = useRoute(),
  e = useDesignEditor(String(route.params.id));
const {
  design,
  busy,
  error,
  dirty,
  ready,
  selected,
  layers,
  zoom,
  canUndo,
  canRedo,
  background,
} = e;
const canvas = ref<HTMLCanvasElement>(),
  stage = ref<HTMLElement>(),
  input = ref<HTMLInputElement>();
const notice = ref(''),
  generating = ref(false),
  hand = ref(false),
  inspector = ref(true),
  assistant = ref(true);
/** 执行本地排版并提示用户继续编辑；此入口不把描述发送给真实 AI 服务。 */
async function generate(request: LocalLayoutRequest) {
  generating.value = true;
  notice.value = '';
  try {
    if (await e.generateLocal(request))
      notice.value =
        '文字、图形和图片布局已加入画布。可在左侧调整，满意后保存作品。';
  } catch (err) {
    error.value = (err as Error).message;
  } finally {
    generating.value = false;
  }
}
/** 将选中的单张图片交给作品编辑器上传，重置输入以允许再次选择同一文件。 */
async function upload(event: Event) {
  const el = event.target as HTMLInputElement;
  const file = el.files?.[0];
  el.value = '';
  if (file) await e.addImage(file);
}
/** 接收单张拖入图片，生成或保存期间不启动新的导入。 */
function drop(event: DragEvent) {
  if (busy.value || generating.value) return;
  const files = event.dataTransfer?.files;
  if (files?.length === 1) void e.addImage(files[0]);
  else error.value = '请一次上传一张图片';
}
let drag: { x: number; y: number; left: number; top: number } | undefined;
/** 手型模式下记录滚动起点并捕获指针，移动的是视口而非画布内容。 */
function start(event: PointerEvent) {
  if (!hand.value || !stage.value) return;
  drag = {
    x: event.clientX,
    y: event.clientY,
    left: stage.value.scrollLeft,
    top: stage.value.scrollTop,
  };
  stage.value.setPointerCapture(event.pointerId);
  event.preventDefault();
}
/** 根据指针位移平移滚动容器，保持对象文档坐标不变。 */
function move(event: PointerEvent) {
  if (!drag || !stage.value) return;
  stage.value.scrollLeft = drag.left - event.clientX + drag.x;
  stage.value.scrollTop = drag.top - event.clientY + drag.y;
}
onMounted(() => e.init(canvas.value!, stage.value));
onBeforeRouteLeave(
  () =>
    !busy.value &&
    !generating.value &&
    (!dirty.value || confirm('还有未保存的修改，确定离开吗？')),
);
</script>
<template>
  <NConfigProvider :theme-overrides="studioTheme" :locale="zhCN"
    ><main class="ai-board">
      <header class="ai-board-header">
        <RouterLink to="/my" custom v-slot="{ href, navigate }"
          ><NButton
            tag="a"
            :href="href"
            text
            aria-label="返回我的作品"
            @click="navigate"
            ><NIcon :component="HomeOutline" :size="22" /></NButton></RouterLink
        ><strong>AI画布</strong
        ><span class="ai-board-title">{{ design?.title || '正在加载' }}</span
        ><NButton
          aria-label="撤销"
          :disabled="!canUndo || busy || generating"
          @click="e.undo"
          ><NIcon :component="ArrowUndoOutline" /></NButton
        ><NButton
          aria-label="重做"
          :disabled="!canRedo || busy || generating"
          @click="e.redo"
          ><NIcon :component="ArrowRedoOutline" /></NButton
        ><span class="ai-board-saved">{{ dirty ? '未保存' : '已保存' }}</span
        ><NButton @click="inspector = !inspector">编辑面板</NButton
        ><NButton @click="assistant = !assistant">创作助手</NButton
        ><NButton :disabled="!ready || busy || generating" @click="e.save"
          >保存作品</NButton
        ><NButton
          type="primary"
          :disabled="!ready || busy || generating"
          @click="e.png"
          >导出图片</NButton
        >
      </header>
      <NAlert v-if="error" type="error" closable @close="error = ''">{{
        error
      }}</NAlert>
      <div class="ai-board-body">
        <nav class="ai-board-tools">
          <NButton
            aria-label="上传图片"
            :disabled="!ready || busy"
            @click="input?.click()"
            ><NIcon :component="AddOutline" :size="24" /></NButton
          ><NButton
            aria-label="选择工具"
            :type="!hand ? 'primary' : 'default'"
            @click="hand = false"
            ><NIcon :component="MoveOutline" :size="21" /></NButton
          ><NButton
            aria-label="移动画布"
            :type="hand ? 'primary' : 'default'"
            @click="hand = true"
            ><NIcon :component="HandLeftOutline" :size="21" /></NButton
          ><NButton
            aria-label="添加文字"
            :disabled="!ready || busy || generating"
            @click="e.addText"
            ><NIcon :component="TextOutline" :size="22" /></NButton
          ><NButton
            aria-label="添加矩形"
            :disabled="!ready || busy || generating"
            @click="e.addRect"
            ><NIcon :component="SquareOutline" :size="21" /></NButton
          ><input
            ref="input"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            @change="upload"
          />
        </nav>
        <CanvasInspector
          v-if="inspector"
          :selected="selected"
          :layers="layers"
          :disabled="!ready || busy || generating"
          :background="background"
          @update="(field, value) => e.update(field, value, false)"
          @select="e.select"
          @remove="e.remove"
          @duplicate="e.duplicate"
          @background="e.setBackground"
        />
        <section class="ai-board-workspace">
          <div
            ref="stage"
            class="ai-board-stage"
            :class="{ 'is-hand': hand }"
            @dragover.prevent
            @drop.prevent="drop"
            @pointerdown.capture="start"
            @pointermove="move"
            @pointerup="drag = undefined"
            @pointercancel="drag = undefined"
          >
            <div class="ai-board-sheet"><canvas ref="canvas" /></div>
            <div v-if="ready && !layers.length" class="ai-board-empty">
              <NIcon :component="ImageOutline" :size="34" />
              <h2>上传图片，或从一个想法开始</h2>
              <p>左侧自由编辑，右侧描述内容生成本地排版</p>
              <NButton type="primary" @click="input?.click()">本地上传</NButton>
            </div>
          </div>
          <footer class="ai-board-footer">
            <span
              >{{ design?.content.width }} ×
              {{ design?.content.height }} px</span
            ><NButton size="small" @click="e.fit">适应窗口</NButton
            ><NInputNumber
              aria-label="缩放"
              :value="zoom"
              :min="1"
              :max="400"
              @update:value="(v) => v && e.applyZoom(v)"
            /><span>%</span>
          </footer>
        </section>
        <CanvasAssistant
          v-if="assistant"
          :disabled="!ready || busy || generating"
          :notice="notice"
          @generate="generate"
          @upload="input?.click()"
        />
      </div></main
  ></NConfigProvider>
</template>
