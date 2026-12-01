<script setup lang="ts">
/**
 * @file Studio 内页标题与返回导航的公共展示组件。
 */

import StudioIcon from './StudioIcon.vue';
</script>

<template>
  <header class="studio-page-header">
    <RouterLink to="/" class="tools-brand"
      ><span class="page-brand-icon"
        ><StudioIcon name="layers" :size="22" /></span
      >绘作设计</RouterLink
    >
    <nav aria-label="工作台导航" class="page-header-links">
      <RouterLink to="/">模板发现</RouterLink>
      <RouterLink to="/tools/all">图片工具</RouterLink>
      <RouterLink to="/my">我的作品</RouterLink>
      <RouterLink to="/jobs">任务中心</RouterLink>
      <RouterLink to="/account" aria-label="账户设置" class="page-account"
        ><StudioIcon name="user" :size="20"
      /></RouterLink>
    </nav>
  </header>
</template>
