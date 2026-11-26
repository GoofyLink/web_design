<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import CreateDesign from "./components/CreateDesign.vue";
import ImageToolUpload from "./components/ImageToolUpload.vue";
import BackgroundEraser from "./components/BackgroundEraser.vue";
import BatchImages from "./components/BatchImages.vue";
import StudioDialog from "./components/StudioDialog.vue";
import LoginPanel from "./components/LoginPanel.vue";
import { useStudioSession } from "./useStudioSession";
import "./studio.css";
import "./tools.css";
const route = useRoute();
const login = ref(false);
const entries = [
  {
    id: "create",
    name: "自由创作",
    mark: "＋",
    detail: "新增画布、导入图片或打开本地设计",
  },
  {
    id: "edit",
    name: "图片编辑",
    mark: "▧",
    detail: "调整图片，添加文字与图形，管理图层",
  },
  {
    id: "crop",
    name: "图片裁剪",
    mark: "⌗",
    detail: "按比例或精确尺寸裁剪图片",
  },
  {
    id: "cutout",
    name: "人像抠图",
    mark: "✂",
    detail: "手动擦除背景，导出透明 PNG",
  },
  {
    id: "batch",
    name: "批量处理",
    mark: "▤",
    detail: "多图等比缩放、格式转换与 ZIP 下载",
  },
];
const current = computed(() => entries.find((e) => e.id === route.params.tool));
onMounted(() => void useStudioSession().init());
</script>
<template>
  <main class="studio-tools">
    <header>
      <RouterLink to="/" class="tools-brand">绘作设计</RouterLink
      ><RouterLink to="/my">我的作品</RouterLink>
    </header>
    <nav aria-label="图片工具">
      <RouterLink to="/tools/all">全部工具</RouterLink
      ><RouterLink
        v-for="entry in entries"
        :key="entry.id"
        :to="'/tools/' + entry.id"
        >{{ entry.name }}</RouterLink
      >
    </nav>
    <section class="tools-heading">
      <span>IMAGE STUDIO</span>
      <h1>{{ current?.name || "让每一张图片，更进一步" }}</h1>
      <p>{{ current?.detail || "从创作到导出，选择适合你的图片工具。" }}</p>
    </section>
    <div v-if="!current" class="tools-directory">
      <RouterLink
        v-for="entry in entries"
        :key="entry.id"
        :to="'/tools/' + entry.id"
        ><i>{{ entry.mark }}</i>
        <h2>{{ entry.name }}</h2>
        <p>{{ entry.detail }}</p>
        <b>开始使用 →</b></RouterLink
      >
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
