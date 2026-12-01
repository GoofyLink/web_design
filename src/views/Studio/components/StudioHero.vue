<script setup lang="ts">
/**
 * @file 首页搜索与图片工具入口，将搜索及创建意图交给首页容器。
 */

import { ref, onMounted } from 'vue';
import { NButton } from 'naive-ui';
import { studioRequest } from '../useStudioSession';
const categories = ref(['全部分类']);
onMounted(async () => {
  try {
    categories.value = [
      '全部分类',
      ...(await studioRequest<{ name: string }[]>('/categories')).map(
        (c) => c.name,
      ),
    ];
  } catch {
    /* Catalog displays the API error and retry action. */
  }
});
import AiEntry from './AiEntry.vue';
import '../ai.css';
import StudioIcon from './StudioIcon.vue';
defineProps<{ category: string }>();
const emit = defineEmits<{
  (e: 'search', value: string): void;
  (e: 'category', value: string): void;
  (e: 'tool', value: string): void;
}>();
const query = ref('');
const mode = ref('search');
const tools = [
  { name: '自由创作', icon: 'plus', color: 'blue', tip: '从空白画布开始' },
  { name: '图片编辑', icon: 'image', color: 'orange', tip: '让图片更出彩' },
  { name: '图片裁剪', icon: 'crop', color: 'green', tip: '调整构图与尺寸' },
  { name: '人像抠图', icon: 'cut', color: 'violet', tip: '轻松替换背景' },
  { name: '批量处理', icon: 'layers', color: 'rose', tip: '让创作更高效' },
  { name: '全部工具', icon: 'grid', color: 'gray', tip: '探索更多可能' },
];
</script>
<template>
  <section class="studio-hero">
    <div class="hero-copy">
      <h1>好创意，从这里开始<span class="title-spark">✳</span></h1>
      <p>让每一个想法，都变成好看的设计</p>
    </div>
    <div class="hero-mode-tabs" role="tablist" aria-label="创作方式">
      <button
        role="tab"
        :aria-selected="mode === 'search'"
        @click="mode = 'search'"
      >
        搜索</button
      ><button role="tab" :aria-selected="mode === 'ai'" @click="mode = 'ai'">
        ✧ AI 生成
      </button>
    </div>
    <AiEntry v-show="mode === 'ai'" />
    <form
      v-show="mode === 'search'"
      class="studio-search"
      role="search"
      @submit.prevent="emit('search', query)"
    >
      <StudioIcon name="search" :size="23" /><input
        v-model="query"
        aria-label="搜索模板"
        placeholder="搜索你想要的模板，开启今天的灵感"
      /><button
        type="button"
        class="image-search"
        aria-label="上传图片"
        @click="emit('tool', '图片编辑')"
      >
        <StudioIcon name="image" :size="21" /></button
      ><NButton
        class="search-submit"
        type="primary"
        attr-type="submit"
        size="large"
        >搜索</NButton
      >
    </form>
    <div class="hero-categories">
      <button
        v-for="(item, index) in categories"
        :key="item"
        :class="{ selected: category === item }"
        @click="emit('category', item)"
      >
        <StudioIcon v-if="index === 0" name="grid" :size="14" /><span
          v-else
          class="category-dot"
          :class="`dot-${index}`"
        />{{ item }}
      </button>
    </div>
    <div class="hero-tools">
      <button
        v-for="tool in tools"
        :key="tool.name"
        @click="emit('tool', tool.name)"
      >
        <span class="tool-symbol" :class="tool.color"
          ><StudioIcon :name="tool.icon" :size="27" /></span
        ><strong>{{ tool.name }}</strong
        ><small>{{ tool.tip }}</small>
      </button>
    </div>
  </section>
</template>
