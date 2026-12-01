<script setup lang="ts">
/**
 * @file 内部账号登录表单，不开放自行注册；账号由公司管理员创建。
 */

import { ref } from 'vue';
import { NButton, NInput } from 'naive-ui';
import { useStudioSession } from '../useStudioSession';
const emit = defineEmits<{ (e: 'success'): void }>();
const session = useStudioSession();
const busy = ref(false);
const username = ref('');
const password = ref('');
const feedback = ref('');
/** 提交内部账号登录，统一展示错误并在成功后通知父级恢复待办操作。 */
async function submit() {
  if (busy.value) return;
  if (!username.value.trim() || !password.value) {
    feedback.value = '请输入账号和密码';
    return;
  }
  busy.value = true;
  feedback.value = '';
  try {
    await session.login(username.value.trim(), password.value);
    password.value = '';
    emit('success');
  } catch (error) {
    feedback.value = (error as Error).message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div class="login-panel">
    <div class="login-brand">绘作<span>让创意，自由发生。</span></div>
    <p class="login-intro">登录后，收藏灵感，保存你的每一份设计。</p>
    <form :aria-busy="busy" @submit.prevent="submit">
      <label
        >用户名<NInput
          v-model:value="username"
          name="username"
          autocomplete="username"
          :disabled="busy"
          maxlength="32"
          :input-props="{ required: true, 'aria-label': '用户名' }"
          placeholder="请输入用户名" /></label
      ><label
        >密码<NInput
          v-model:value="password"
          name="password"
          type="password"
          autocomplete="current-password"
          :disabled="busy"
          show-password-on="click"
          :input-props="{ required: true, 'aria-label': '密码' }"
          placeholder="请输入密码" /></label
      ><NButton
        attr-type="submit"
        type="primary"
        block
        :loading="busy"
        :disabled="busy"
      >
        {{ busy ? '正在登录…' : '登录' }}
      </NButton>
      <p class="login-feedback" :role="feedback ? 'alert' : 'status'">
        {{ feedback || '仅限公司内部账号，不开放自行注册。' }}
      </p>
    </form>
    <div class="login-bottom">
      公司内部设计工作台<span>账号请联系管理员</span>
    </div>
  </div>
</template>
