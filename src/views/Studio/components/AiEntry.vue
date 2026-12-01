<script setup lang="ts">
/**
 * @file 首页 AI 创建弹层，展示文字描述和参考图入口，具体状态由 useAiEntry 管理。
 */

import { useAiEntry } from '../useAiEntry';
import StudioDialog from './StudioDialog.vue';
import LoginPanel from './LoginPanel.vue';
import '../ai.css';
const {
  prompt,
  preview,
  file,
  busy,
  error,
  login,
  choose,
  remove,
  enter,
  loggedIn,
} = useAiEntry();
const ideas = [
  '一张蓝白配色的科技宣传海报，留出标题位置',
  '简洁的产品展示图，柔和自然光与浅色背景',
  '公司活动邀请海报，清晰排版与明亮配色',
];
</script>
<template>
  <div class="ai-entry">
    <form class="ai-compose" @submit.prevent="enter">
      <div class="ai-compose-main">
        <div class="ai-reference">
          <img v-if="preview" :src="preview" alt="参考图片" /><label
            :title="file?.name || '导入参考图片'"
            ><span>{{ file ? '更换' : '＋' }}</span
            ><input
              :disabled="busy"
              aria-label="导入 AI 参考图片"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              @change="choose" /></label
          ><button
            v-if="file"
            :disabled="busy"
            type="button"
            aria-label="移除参考图片"
            @click="remove"
          >
            ×
          </button>
        </div>
        <textarea
          v-model="prompt"
          :disabled="busy"
          maxlength="2000"
          aria-label="AI 图片描述"
          placeholder="描述你想要的图片，也可以先导入一张参考图。例如：一张蓝白配色的科技宣传海报…"
          required
        />
      </div>
      <footer>
        <span
          >✧ 图片创作
          <small>参考图可选 · PNG / JPG / WebP，20 MB 以内</small></span
        ><button type="submit" :disabled="busy || !prompt.trim()">
          {{ busy ? '正在打开…' : '进入 AI 编辑页' }}
          <span aria-hidden="true">↑</span>
        </button>
      </footer>
    </form>
    <p class="ai-entry-note">
      先整理创作想法，参考图可继续编辑。AI 服务由管理员配置，本期暂不生成图片。
    </p>
    <div class="ai-ideas">
      <button
        v-for="idea in ideas"
        :key="idea"
        :disabled="busy"
        @click="prompt = idea"
      >
        {{ idea }}
      </button>
    </div>
    <p v-if="error" class="ai-error" role="alert">{{ error }}</p>
    <StudioDialog
      v-if="login"
      title="登录后进入 AI 编辑页"
      @close="login = false"
      ><LoginPanel @success="loggedIn"
    /></StudioDialog>
  </div>
</template>
