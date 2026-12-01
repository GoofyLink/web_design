<script setup lang="ts">
/**
 * @file 图片工具入口，根据路由选择创建、编辑、裁剪、抠图或批量工具。
 */

import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import CreateDesign from './components/CreateDesign.vue';
import StudioPageHeader from './components/StudioPageHeader.vue';
import StudioIcon from './components/StudioIcon.vue';
import ImageToolUpload from './components/ImageToolUpload.vue';
import BackgroundEraser from './components/BackgroundEraser.vue';
import BatchImages from './components/BatchImages.vue';
import StudioDialog from './components/StudioDialog.vue';
import LoginPanel from './components/LoginPanel.vue';
import { useStudioSession } from './useStudioSession';
import './studio.css';
import './tools.css';
const route = useRoute();
const login = ref(false);
const entries = [
  {
    id: 'create',
    name: '自由创作',
    mark: 'plus',
    detail: '新增画布、导入图片或打开本地设计',
  },
  {
    id: 'edit',
    name: '图片编辑',
    mark: 'image',
    detail: '调整图片，添加文字与图形，管理图层',
  },
  {
    id: 'crop',
    name: '图片裁剪',
    mark: 'crop',
    detail: '按比例或精确尺寸裁剪图片',
  },
  {
    id: 'cutout',
    name: '人像抠图',
    mark: 'cut',
    detail: '自动识别人像、精细修边与背景换色',
  },
  {
    id: 'batch',
    name: '批量处理',
    mark: 'layers',
    detail: '多图等比缩放、格式转换与 ZIP 下载',
  },
];
const current = computed(() => entries.find((e) => e.id === route.params.tool));
onMounted(() => void useStudioSession().init());
</script>
<template>
  <main class="studio-tools">
    <StudioPageHeader />
    <nav aria-label="图片工具" class="tool-navigation">
      <RouterLink to="/tools/all">全部工具</RouterLink
      ><RouterLink
        v-for="entry in entries"
        :key="entry.id"
        :to="'/tools/' + entry.id"
        ><StudioIcon :name="entry.mark" :size="18" />{{
          entry.name
        }}</RouterLink
      >
    </nav>
    <section class="tools-heading">
      <h1>{{ current?.name || '为你的图片，找到合适的工具' }}</h1>
      <p>{{ current?.detail || '从创作到导出，选择适合你的图片工具。' }}</p>
    </section>
    <div v-if="!current" class="tools-directory">
      <RouterLink
        v-for="entry in entries"
        :key="entry.id"
        :to="'/tools/' + entry.id"
        ><i><StudioIcon :name="entry.mark" :size="26" /></i>
        <h2>{{ entry.name }}</h2>
        <p>{{ entry.detail }}</p>
        <b>开始使用 <StudioIcon name="arrow" :size="16" /></b
      ></RouterLink>
    </div>
    <section v-else class="tool-workspace" :key="current.id">
      <CreateDesign v-if="current.id === 'create'" @login="login = true" />
      <ImageToolUpload
        v-else-if="current.id === 'edit' || current.id === 'crop'"
        :mode="current.id"
      />
      <BackgroundEraser v-else-if="current.id === 'cutout'" />
      <BatchImages v-else-if="current.id === 'batch'" />
    </section>
    <StudioDialog v-if="login" title="登录绘作设计" @close="login = false"
      ><LoginPanel @success="login = false"
    /></StudioDialog>
  </main>
</template>
