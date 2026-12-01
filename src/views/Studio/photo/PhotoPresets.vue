<script setup lang="ts">
/**
 * @file 展示滤镜或排版预设，按后台配置隐藏选项，并保留基础原图入口。
 */

import { computed, ref } from 'vue';
import { NButton, NSelect, NSlider } from 'naive-ui';
import { filters, layouts, type PhotoSettings } from './photoModel';
import { useEditorSettings } from '../useEditorSettings';
const editorSettings = useEditorSettings();
const visibleLayouts = computed(() =>
  layouts.filter((p) => !editorSettings.value?.disabledLayouts.includes(p.id)),
);
const props = defineProps<{
  mode: 'filters' | 'templates';
  settings: PhotoSettings;
  thumbnails: Record<string, string>;
  thumbnail: string;
}>();
const emit = defineEmits<{
  change: [settings: PhotoSettings];
  template: [id: string];
  apply: [];
  cancel: [];
}>();
const category = ref('全部');
const visible = computed(() =>
  filters.filter(
    (f) =>
      !editorSettings.value?.disabledFilters.includes(f.id) &&
      (category.value === '全部' || f.category === category.value),
  ),
);
</script>
<template>
  <div class="photo-section">
    <template v-if="mode === 'filters'">
      <NSelect
        v-model:value="category"
        :options="
          ['全部', '基础', '人像', '胶片', '黑白'].map((v) => ({
            label: v,
            value: v,
          }))
        "
      />
      <div class="photo-presets">
        <NButton
          quaternary
          v-for="f in visible"
          :key="f.id"
          :aria-label="f.name"
          :class="{ active: settings.filter === f.id }"
          @click="emit('change', { ...settings, filter: f.id })"
        >
          <img
            :src="thumbnails[f.id] || thumbnail"
            :alt="f.name + '效果预览'"
          /><span>{{ f.name }}</span>
        </NButton>
      </div>
      <label
        >滤镜强度<span>{{ settings.strength }}%</span></label
      ><NSlider
        :value="settings.strength"
        @update:value="emit('change', { ...settings, strength: $event })"
      />
      <div class="photo-panel-actions">
        <NButton type="primary" @click="emit('apply')">应用滤镜</NButton
        ><NButton @click="emit('cancel')">取消调整</NButton>
      </div>
    </template>
    <template v-else
      ><p class="photo-hint">
        为当前图片套用排版，文字可继续修改。再次选择模板会替换模板标题。
      </p>
      <div class="photo-layouts">
        <NButton
          quaternary
          v-for="p in visibleLayouts"
          :key="p.id"
          :aria-label="p.name"
          :class="{ active: settings.layout === p.id }"
          @click="emit('template', p.id)"
        >
          <div
            class="photo-layout-preview"
            :class="p.id"
            :style="{ background: p.color }"
          >
            <img :src="thumbnails.original || thumbnail" alt="" /><b
              v-if="p.title"
              >{{ p.title }}</b
            >
          </div>
          <span>{{ p.name }}</span>
        </NButton>
      </div></template
    >
  </div>
</template>
