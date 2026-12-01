<script setup lang="ts">
/**
 * @file 单图编辑页面，组合调整、滤镜、模板和文字面板，批量处理不在本页面内。
 */

import { onMounted, ref } from 'vue';
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRoute } from 'vue-router';
import {
  NButton,
  NConfigProvider,
  NSelect,
  NSlider,
  NAlert,
  NIcon,
  NModal,
  NCard,
  zhCN,
} from 'naive-ui';
import {
  HomeOutline,
  ArrowUndoOutline,
  ArrowRedoOutline,
  OptionsOutline,
  ColorFilterOutline,
  GridOutline,
  TextOutline,
  DownloadOutline,
  SaveOutline,
} from '@vicons/ionicons5';
import { studioTheme } from './studioTheme';
import PhotoAdjust from './photo/PhotoAdjust.vue';
import PhotoPresets from './photo/PhotoPresets.vue';
import PhotoText from './photo/PhotoText.vue';
import PhotoCrop from './photo/PhotoCrop.vue';
import { usePhotoEditor } from './photo/usePhotoEditor';
import type { PhotoSettings } from './photo/photoModel';
import './photo/photo.css';
const route = useRoute();
const editor = usePhotoEditor(String(route.params.id));
const {
  settings,
  ready,
  busy,
  rendering,
  error,
  notice,
  title,
  original,
  thumbnail,
  thumbnails,
  originalSize,
  zoom,
  selected,
  dirty,
  canUndo,
  canRedo,
} = editor;
const tab = ref('adjust'),
  cropOpen = ref(false),
  downloadOpen = ref(false),
  compare = ref(false);
const canvas = ref<HTMLCanvasElement>(),
  stage = ref<HTMLElement>();
const format = ref('png'),
  quality = ref(92);
const tabs = [
  { id: 'adjust', label: '调整', icon: OptionsOutline },
  { id: 'filters', label: '滤镜', icon: ColorFilterOutline },
  { id: 'templates', label: '模板', icon: GridOutline },
  { id: 'text', label: '文字', icon: TextOutline },
];
/** 把归一化选区转换为原图像素范围，并依据旋转角度更新输出包围盒尺寸。 */
function crop(value: PhotoSettings['crop']) {
  const w = Math.max(1, Math.round(originalSize.value.width * value.w)),
    h = Math.max(1, Math.round(originalSize.value.height * value.h));
  const radians = (settings.value.angle * Math.PI) / 180;
  editor.preview({
    ...settings.value,
    crop: value,
    width: Math.round(
      Math.abs(w * Math.cos(radians)) + Math.abs(h * Math.sin(radians)),
    ),
    height: Math.round(
      Math.abs(w * Math.sin(radians)) + Math.abs(h * Math.cos(radians)),
    ),
  });
  editor.apply();
  cropOpen.value = false;
}
/** 切换工具前应用当前预览，避免离开调整面板后状态与历史不一致。 */
function switchTab(value: string) {
  editor.apply();
  tab.value = value;
}
/** 处理中阻止退出，存在未保存修改时请求离开确认。 */
function leave() {
  return (
    !busy.value &&
    (!dirty.value || window.confirm('还有未保存的修改，确定离开吗？'))
  );
}
onBeforeRouteLeave(leave);
onBeforeRouteUpdate(leave);
onMounted(async () => {
  await editor.init(canvas.value!, stage.value!);
  if (ready.value && route.query.tool === 'crop') cropOpen.value = true;
});
</script>
<template>
  <NConfigProvider :theme-overrides="studioTheme" :locale="zhCN"
    ><div class="photo-editor">
      <header class="photo-topbar">
        <RouterLink to="/my" custom v-slot="{ navigate, href }"
          ><NButton
            tag="a"
            :href="href"
            quaternary
            circle
            aria-label="返回我的作品"
            @click="navigate"
            ><template #icon
              ><NIcon :component="HomeOutline" /></template></NButton
        ></RouterLink>
        <div class="photo-title">
          <strong>{{ title }}</strong
          ><span>单图编辑</span>
        </div>
        <div class="photo-history">
          <NButton
            aria-label="撤销"
            :disabled="!canUndo || busy"
            @click="editor.undo"
            ><NIcon :component="ArrowUndoOutline" /></NButton
          ><NButton
            aria-label="重做"
            :disabled="!canRedo || busy"
            @click="editor.redo"
            ><NIcon :component="ArrowRedoOutline"
          /></NButton>
        </div>
        <span class="photo-save-status">{{
          notice || (dirty ? '有未保存的修改' : '已保存')
        }}</span
        ><NButton
          :disabled="!ready || busy"
          :loading="busy"
          @click="editor.save"
          ><template #icon><NIcon :component="SaveOutline" /></template
          >保存作品</NButton
        ><NButton
          type="primary"
          :disabled="!ready || busy"
          @click="downloadOpen = !downloadOpen"
          ><template #icon><NIcon :component="DownloadOutline" /></template
          >下载图片</NButton
        >
      </header>
      <NAlert v-if="error" type="error" closable @close="error = ''">{{
        error
      }}</NAlert>
      <div class="photo-body">
        <nav class="photo-rail" aria-label="图片工具">
          <NButton
            quaternary
            v-for="t in tabs"
            :key="t.id"
            :class="{ active: tab === t.id }"
            :aria-pressed="tab === t.id"
            :disabled="!ready || busy"
            @click="switchTab(t.id)"
          >
            <NIcon :component="t.icon" :size="23" /><span>{{ t.label }}</span>
          </NButton>
        </nav>
        <aside class="photo-panel" :inert="!ready || busy">
          <h2>{{ tabs.find((t) => t.id === tab)?.label }}</h2>
          <PhotoAdjust
            v-if="tab === 'adjust'"
            :settings="settings"
            :original-size="originalSize"
            @change="editor.preview"
            @crop="cropOpen = true"
            @apply="editor.apply"
            @cancel="editor.cancel"
          />
          <PhotoPresets
            v-else-if="tab === 'filters' || tab === 'templates'"
            :mode="tab"
            :settings="settings"
            :thumbnails="thumbnails"
            :thumbnail="thumbnail"
            @change="editor.preview"
            @template="editor.template"
            @apply="editor.apply"
            @cancel="editor.cancel"
          />
          <PhotoText
            v-else
            :selected="selected"
            @add="editor.addText"
            @update="editor.updateText"
            @remove="editor.removeText"
          />
        </aside>
        <main class="photo-workspace">
          <div class="photo-stage-label">
            <span>{{ settings.width }} × {{ settings.height }} px</span
            ><span v-if="rendering">正在更新预览…</span
            ><span v-else>双击文字编辑 · 拖动调整位置</span>
          </div>
          <div
            ref="stage"
            class="photo-stage"
            :class="{ 'is-busy': busy }"
            :inert="busy"
          >
            <div class="photo-artboard" v-show="!compare">
              <canvas ref="canvas" />
            </div>
            <img
              v-if="compare"
              class="photo-original"
              :src="original"
              alt="原始图片"
            />
            <div v-if="!ready" class="photo-loading">
              {{ error ? '图片载入失败' : '正在载入图片…' }}
            </div>
          </div>
          <footer class="photo-statusbar">
            <span>{{ compare ? '正在查看原图' : '原图保留，可反复调整' }}</span>
            <div>
              <NButton
                :disabled="!ready || busy"
                :type="compare ? 'primary' : 'default'"
                @click="compare = !compare"
                >{{ compare ? '返回编辑' : '对比原图' }}</NButton
              ><NButton :disabled="!ready" @click="editor.fit()"
                >适应窗口</NButton
              ><span>{{ zoom }}%</span>
            </div>
          </footer>
        </main>
      </div>
      <PhotoCrop
        v-if="cropOpen"
        :src="original"
        :size="originalSize"
        :crop="settings.crop"
        @apply="crop"
        @close="cropOpen = false"
      />
      <NModal
        v-model:show="downloadOpen"
        :mask-closable="!busy"
        :close-on-esc="!busy"
        ><NCard
          class="photo-export"
          role="dialog"
          aria-modal="true"
          aria-label="下载图片"
          :bordered="false"
        >
          <header>
            <h3>下载图片</h3>
            <NButton text @click="downloadOpen = false">关闭</NButton>
          </header>
          <p>{{ settings.width }} × {{ settings.height }} px</p>
          <NSelect
            v-model:value="format"
            :options="[
              { label: 'PNG · 保留透明背景', value: 'png' },
              { label: 'JPG · 白色底图', value: 'jpeg' },
              { label: 'WebP · 体积更小', value: 'webp' },
            ]"
          /><template v-if="format !== 'png'"
            ><label>质量 {{ quality }}%</label
            ><NSlider v-model:value="quality" :min="10" :max="100" /></template
          ><NButton
            type="primary"
            block
            :loading="busy"
            :disabled="busy"
            @click="editor.download(format, quality)"
            >导出并下载</NButton
          >
        </NCard></NModal
      >
    </div></NConfigProvider
  >
</template>
