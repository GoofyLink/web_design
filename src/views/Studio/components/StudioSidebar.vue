<script setup lang="ts">
/**
 * @file 站点侧边导航和账号入口，导航显隐不是服务端权限校验。
 */

import StudioIcon from './StudioIcon.vue';
import { NAvatar, NButton, NDivider, NPopover } from 'naive-ui';
import { ref } from 'vue';
import { useRouter } from 'vue-router';
const accountOpen = ref(false);
const router = useRouter();
/** 关闭账号菜单并导航到账户设置页面。 */
function accountPage(path: string) {
  accountOpen.value = false;
  void router.push(path);
}
defineProps<{ active: string; username?: string }>();
defineEmits<{
  (e: 'navigate', value: string): void;
  (e: 'login'): void;
  (e: 'create'): void;
  (e: 'help'): void;
  (e: 'logout'): void;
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
      ><NPopover
        v-if="username"
        v-model:show="accountOpen"
        trigger="click"
        placement="right-end"
        :width="264"
        class="studio-account-popover"
      >
        <template #trigger
          ><NButton text class="rail-account" aria-label="打开账户菜单"
            ><NAvatar round :size="36" color="#e4f2eb" text-color="#38735b">{{
              username.slice(0, 1)
            }}</NAvatar></NButton
          ></template
        >
        <div class="studio-account-menu">
          <div class="account-menu-heading">
            <NAvatar round :size="44" color="#e4f2eb" text-color="#38735b">{{
              username.slice(0, 1)
            }}</NAvatar>
            <div>
              <strong>{{ username }}</strong
              ><small>公司内部账号</small>
            </div>
          </div>
          <NDivider />
          <NButton quaternary block @click="accountPage('/my')"
            >我的作品</NButton
          >
          <NButton quaternary block @click="accountPage('/account')"
            >账户设置与额度</NButton
          >
          <NButton quaternary block @click="accountPage('/jobs')"
            >任务中心</NButton
          >
          <NButton
            quaternary
            block
            @click="
              accountOpen = false;
              $emit('help');
            "
            >使用帮助</NButton
          >
          <NDivider />
          <NButton
            quaternary
            block
            type="error"
            @click="
              accountOpen = false;
              $emit('logout');
            "
            >退出登录</NButton
          >
        </div> </NPopover
      ><NButton v-else size="small" class="rail-login" @click="$emit('login')"
        >登录</NButton
      >
    </div>
  </aside>
</template>
