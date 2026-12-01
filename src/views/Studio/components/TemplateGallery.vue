<script setup lang="ts">
/**
 * @file 根据场景及关键词过滤内置示例模板卡片。
 */

import { computed, ref } from 'vue';
import { templates, topics } from '../data';
import type { DesignTemplate } from '../data';
import PosterArt from './PosterArt.vue';
import StudioIcon from './StudioIcon.vue';
const props = defineProps<{ category: string; query: string }>();
defineEmits<{
  (e: 'preview', item: DesignTemplate): void;
  (e: 'category', value: string): void;
}>();
const tab = ref('为你推荐');
const visible = computed(() => {
  const result = templates.filter(
    (item) =>
      (props.category === '全部分类' || item.category === props.category) &&
      (!props.query ||
        `${item.title}${item.category}${item.subtitle}`.includes(props.query)),
  );
  return tab.value === '最新上架'
    ? [...result].reverse()
    : tab.value === '节日热点'
    ? result.filter((item) => [1, 2, 3, 7].includes(item.id))
    : result;
});
/** 按示例 ID 查找内置模板；调用方须传入配置中已有的 ID。 */
const find = (id: number) => templates.find((item) => item.id === id)!;
</script>
<template>
  <section class="topic-section" aria-labelledby="topic-heading">
    <div class="section-heading">
      <h2 id="topic-heading">
        跟着热门话题，找到创作灵感 <span class="heading-spark">✦</span>
      </h2>
      <a href="#template-gallery"
        >发现更多 <StudioIcon name="arrow" :size="14"
      /></a>
    </div>
    <div class="topic-grid">
      <button
        v-for="topic in topics"
        :key="topic.title"
        class="topic-card"
        @click="$emit('preview', find(topic.ids[0]))"
      >
        <div class="topic-art">
          <div
            v-for="(id, index) in topic.ids"
            :key="index"
            class="topic-poster"
          >
            <PosterArt :item="find(id)" compact />
          </div>
          <span class="topic-tag">{{ topic.tag }}</span>
        </div>
        <div class="topic-caption"><span>#</span>{{ topic.title }}</div>
      </button>
    </div>
  </section>
  <section
    id="template-gallery"
    class="template-section"
    aria-labelledby="template-heading"
  >
    <div class="section-heading">
      <h2 id="template-heading">
        {{
          query
            ? `“${query}”的搜索结果`
            : category === '全部分类'
            ? '为你的下一次创作，准备好了'
            : `${category}模板精选`
        }}
      </h2>
      <span class="section-note">精选设计，让灵感即刻发生</span>
    </div>
    <div class="template-toolbar">
      <div class="template-tabs">
        <button
          v-for="name in ['为你推荐', '最新上架', '节日热点']"
          :key="name"
          :class="{ active: tab === name }"
          @click="tab = name"
        >
          {{ name }}
        </button>
      </div>
      <span>{{ visible.length }} 款精选模板</span>
    </div>
    <div v-if="visible.length" class="template-grid">
      <button
        v-for="item in visible"
        :key="item.id"
        class="template-card"
        @click="$emit('preview', item)"
      >
        <div class="template-cover">
          <PosterArt :item="item" /><span class="template-open"
            >预览模板 <StudioIcon name="arrow" :size="15" /></span
          ><span class="template-label">{{ item.category }}</span>
        </div>
        <h3>{{ item.title }}</h3>
        <p>{{ item.size }} px<span>免费使用</span></p>
      </button>
    </div>
    <div v-else class="template-empty">
      <StudioIcon name="search" :size="32" />
      <h3>暂时没有找到合适的模板</h3>
      <p>试试“海报”“咖啡”或切换其他分类。</p>
    </div>
    <footer class="studio-footer">
      <span class="footer-brand">绘作设计</span
      ><span>让每一份创意，都有自己的样子。</span><span>图片设计工作台</span>
    </footer>
  </section>
</template>
