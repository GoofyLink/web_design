<script setup lang="ts">
/**
 * @file 通用作品编辑页面：组合资源、图层、属性和历史面板，编辑状态由 useDesignEditor 管理。
 */

import { onMounted, ref } from 'vue';
import { onBeforeRouteLeave, useRoute } from 'vue-router';
import { useDesignEditor } from './useDesignEditor';
import DesignHistory from './components/DesignHistory.vue';
import StudioIcon from './components/StudioIcon.vue';
import EditorProperties from './components/EditorProperties.vue';
import EditorAiPanel from './components/EditorAiPanel.vue';
import EditorLayers from './components/EditorLayers.vue';
import EditorResources from './components/EditorResources.vue';
import EditorSelectionToolbar from './components/EditorSelectionToolbar.vue';
import './editor.css';
const route = useRoute();
const historyOpen = ref(false);
const resourcesOpen = ref(false);
const canvasElement = ref<HTMLCanvasElement>(),
  stage = ref<HTMLElement>(),
  imageInput = ref<HTMLInputElement>();
const tool = ref<'select' | 'hand'>('select'),
  panel = ref<'properties' | 'layers' | 'ai'>(
    route.query.tool === 'ai' ? 'ai' : 'properties',
  );
const {
  design,
  busy,
  error,
  dirty,
  ready,
  init,
  save,
  addText,
  addRect,
  remove,
  addImage,
  addAsset,
  applyFont,
  local,
  png,
  restoreHistory,
  updateCover,
  selected,
  layers,
  update,
  flip,
  rotate,
  order,
  crop,
  cropRatio,
  select,
  toggle,
  zoom,
  canUndo,
  canRedo,
  undo,
  redo,
  duplicate,
  applyZoom,
  fit,
  background,
  setBackground,
  resize,
  center,
  adjustImage,
  resetImageAdjustments,
  selectionCount,
  selectAll,
  groupSelection,
  ungroupSelection,
  appearance,
  preset,
  alignCanvas,
  rename,
  copySelection,
  pasteSelection,
  hasClipboard,
} = useDesignEditor(String(route.params.id));
onMounted(() => {
  if (canvasElement.value) void init(canvasElement.value, stage.value);
});
onBeforeRouteLeave(
  () => !dirty.value || window.confirm('还有未保存的修改，确定离开？'),
);
/** 将文件交给统一图片导入流程，并重置文件输入值。 */
function imageSelected(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) void addImage(file);
  input.value = '';
}
/** 画布就绪且空闲时接收单张拖入图片。 */
function dropped(e: DragEvent) {
  if (busy.value || !ready.value) return;
  const files = e.dataTransfer?.files;
  if (files?.length !== 1) {
    error.value = '请一次拖入一张图片';
    return;
  }
  void addImage(files[0]);
}
let drag: { x: number; y: number; left: number; top: number } | undefined;
/** 手型模式下捕获主键指针并记录滚动起点。 */
function panStart(e: PointerEvent) {
  if (tool.value !== 'hand' || !stage.value || busy.value || e.button !== 0)
    return;
  drag = {
    x: e.clientX,
    y: e.clientY,
    left: stage.value.scrollLeft,
    top: stage.value.scrollTop,
  };
  stage.value.setPointerCapture(e.pointerId);
  e.preventDefault();
}
/** 用指针位移更新工作区滚动位置，不移动作品对象。 */
function panMove(e: PointerEvent) {
  if (!drag || !stage.value) return;
  stage.value.scrollLeft = drag.left - (e.clientX - drag.x);
  stage.value.scrollTop = drag.top - (e.clientY - drag.y);
}
</script>
<template>
  <main class="image-editor" :class="{ 'ai-workspace': panel === 'ai' }">
    <header class="editor-header">
      <RouterLink class="editor-brand" to="/my"
        ><span>绘</span>绘作设计</RouterLink
      >
      <div class="editor-document">
        <strong>{{ design?.title || '正在打开作品' }}</strong
        ><span :class="{ unsaved: dirty }">{{
          dirty ? '未保存' : ready ? '已保存到我的作品' : '加载中'
        }}</span>
      </div>
      <div class="history-actions">
        <button
          title="撤销 Ctrl+Z"
          aria-label="撤销"
          :disabled="busy || !canUndo"
          @click="undo"
        >
          <StudioIcon name="undo" /></button
        ><button
          title="重做 Ctrl+Shift+Z"
          aria-label="重做"
          :disabled="busy || !canRedo"
          @click="redo"
        >
          <StudioIcon name="redo" />
        </button>
      </div>
      <div class="editor-file-actions">
        <button
          :disabled="!selected || busy"
          title="复制选中元素 Ctrl+C"
          @click="copySelection"
        >
          复制
        </button>
        <button
          :disabled="!hasClipboard || busy"
          title="粘贴元素 Ctrl+V"
          @click="pasteSelection"
        >
          粘贴
        </button>
        <button :disabled="!ready || busy" @click="selectAll">全选元素</button>
        <button :disabled="!ready || busy" @click="historyOpen = true">
          历史版本
        </button>
        <button :disabled="!ready || busy" @click="updateCover">
          更新封面
        </button>
        <button :disabled="!ready || busy" @click="local">保存到本地</button>
        <details class="export-menu">
          <summary>导出图片 <StudioIcon name="download" :size="16" /></summary>
          <div>
            <button :disabled="!ready || busy" @click="png('png')">
              导出 PNG</button
            ><button :disabled="!ready || busy" @click="png('jpeg')">
              导出 JPG
            </button>
          </div>
        </details>
        <button class="editor-primary" :disabled="!ready || busy" @click="save">
          {{ busy ? '处理中…' : '保存作品' }}
        </button>
      </div>
    </header>
    <p v-if="error" class="editor-error" role="alert">
      {{ error }}<button aria-label="关闭提示" @click="error = ''">×</button>
    </p>
    <div class="editor-layout" :class="{ 'with-resources': resourcesOpen }">
      <nav class="editor-toolrail" aria-label="设计工具">
        <button :class="{ active: tool === 'select' }" @click="tool = 'select'">
          <StudioIcon name="pointer" /><span>选择</span></button
        ><button :class="{ active: tool === 'hand' }" @click="tool = 'hand'">
          <StudioIcon name="hand" /><span>抓手</span>
        </button>
        <div class="rail-separator" />
        <button
          :class="{ active: resourcesOpen }"
          @click="resourcesOpen = !resourcesOpen"
          :aria-expanded="resourcesOpen"
        >
          <StudioIcon name="grid" /><span>素材</span>
        </button>
        <button :disabled="!ready || busy" @click="imageInput?.click()">
          <StudioIcon name="image" /><span>图片</span></button
        ><button :disabled="!ready || busy" @click="addText">
          <span class="text-tool" aria-hidden="true">T</span
          ><span>文字</span></button
        ><button :disabled="!ready || busy" @click="addRect">
          <StudioIcon name="square" /><span>形状</span></button
        ><button
          :class="{ active: panel === 'layers' }"
          @click="panel = panel === 'layers' ? 'properties' : 'layers'"
        >
          <StudioIcon name="layers" /><span>图层</span></button
        ><input
          ref="imageInput"
          hidden
          type="file"
          accept="image/png,image/jpeg,image/webp"
          @change="imageSelected"
        />
      </nav>
      <aside v-if="resourcesOpen" class="editor-resource-sidebar">
        <div class="resource-sidebar-heading">
          <strong>素材与字体</strong
          ><button aria-label="收起素材区" @click="resourcesOpen = false">
            ×
          </button>
        </div>
        <EditorResources
          :disabled="!ready || busy"
          :text-selected="selected?.kind === 'text'"
          @image="addAsset"
          @font="applyFont"
        />
      </aside>
      <section class="editor-stage">
        <EditorSelectionToolbar
          v-if="selectionCount"
          :selected="selected"
          :count="selectionCount"
          :disabled="!ready || busy"
          @properties="panel = 'properties'"
          @order="order"
          @duplicate="duplicate"
          @remove="remove"
          @lock="
            selected && toggle(selected.id, 'locked');
            panel = 'layers';
          "
          @group="groupSelection"
          @ungroup="ungroupSelection"
        />
        <div
          ref="stage"
          class="stage-scroll"
          :class="{ panning: tool === 'hand', working: busy }"
          @dragover.prevent
          @drop.prevent="dropped"
          @pointerdown="panStart"
          @pointermove="panMove"
          @pointerup="drag = undefined"
          @pointercancel="drag = undefined"
        >
          <div class="stage-board"><canvas ref="canvasElement" /></div>
        </div>
        <div v-if="!ready" class="stage-loading">
          <strong>{{ busy ? '正在打开设计…' : '无法打开设计' }}</strong
          ><RouterLink v-if="!busy" to="/my">返回我的作品</RouterLink>
        </div>
        <div class="stage-footer">
          <span>{{
            design
              ? `${design.content.width} × ${design.content.height} px`
              : ''
          }}</span
          ><span class="stage-hint">拖入图片 · 双击修改文字</span>
          <div class="zoom-control">
            <button
              aria-label="缩小"
              :disabled="!ready || busy"
              @click="applyZoom(zoom - 10)"
            >
              −</button
            ><output>{{ zoom }}%</output
            ><button
              aria-label="放大"
              :disabled="!ready || busy"
              @click="applyZoom(zoom + 10)"
            >
              ＋</button
            ><button :disabled="!ready || busy" @click="fit">适应画布</button>
          </div>
        </div>
      </section>
      <div class="editor-right">
        <div class="editor-panel-tabs">
          <button
            :class="{ active: resourcesOpen }"
            @click="resourcesOpen = !resourcesOpen"
          >
            素材库
          </button>
          <button :class="{ active: panel === 'ai' }" @click="panel = 'ai'">
            AI 创作
          </button>
          <button
            :class="{ active: panel === 'properties' }"
            @click="panel = 'properties'"
          >
            编辑属性</button
          ><button
            :class="{ active: panel === 'layers' }"
            @click="panel = 'layers'"
          >
            图层管理
          </button>
        </div>
        <EditorProperties
          :initial-tool="String(route.query.tool || '')"
          v-if="panel === 'properties'"
          :selected="selected"
          :disabled="!ready || busy"
          :width="design?.content.width || 1"
          :height="design?.content.height || 1"
          :background="background"
          @update="update"
          @flip="flip"
          @rotate="rotate"
          @duplicate="duplicate"
          @remove="remove"
          @center="center"
          @crop="crop"
          @crop-ratio="cropRatio"
          @background="setBackground"
          @resize="resize"
          @adjust-image="adjustImage"
          @reset-image="resetImageAdjustments"
          @appearance="appearance"
          @preset="preset"
          @align-canvas="alignCanvas"
        /><EditorLayers
          v-else-if="panel === 'layers'"
          :layers="layers"
          :disabled="!ready || busy"
          @select="select"
          @toggle="toggle"
          @order="order"
          @rename="rename"
        />
        <EditorAiPanel
          v-show="panel === 'ai'"
          :design-id="String(route.params.id)"
          :disabled="!ready || busy"
          @image="addImage"
        />
      </div>
    </div>
    <DesignHistory
      v-if="historyOpen"
      :design-id="String(route.params.id)"
      :busy="busy"
      :restore="restoreHistory"
      :restore-error="error"
      @close="historyOpen = false"
    />
  </main>
</template>
