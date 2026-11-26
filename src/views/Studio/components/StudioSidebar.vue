<script setup lang="ts">
import StudioIcon from "./StudioIcon.vue";
defineProps<{ active: string; username?: string }>();
defineEmits<{
  (e: "navigate", value: string): void;
  (e: "login"): void;
  (e: "create"): void;
  (e: "help"): void;
}>();
</script>
<template>
  <aside class="studio-sidebar">
    <button
      class="brand-mark"
      aria-label="绘作设计首页"
      @click="$emit('navigate', '创作')"
    >
      绘<span>作</span>
    </button>
    <nav aria-label="主导航">
      <button
        v-for="(icon, label) in { 创作: 'home', 发现: 'compass', 我的: 'user' }"
        :key="label"
        class="nav-item"
        :class="{ active: active === label }"
        :aria-current="active === label ? 'page' : undefined"
        @click="$emit('navigate', label)"
      >
        <span><StudioIcon :name="icon" /></span>{{ label }}
      </button>
      <div class="nav-rule" />
      <button class="nav-item" @click="$emit('create')">
        <span><StudioIcon name="plus" /></span>创建
      </button>
    </nav>
    <div class="sidebar-bottom">
      <button class="help-button" aria-label="使用帮助" @click="$emit('help')">
        <StudioIcon name="help" :size="20" /></button
      ><button class="rail-login" @click="$emit('login')">
        {{ username ? username.slice(0, 2) : "登录" }}
      </button>
    </div>
  </aside>
</template>
