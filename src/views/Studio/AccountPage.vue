<script setup lang="ts">
/**
 * @file 账户设置页面：展示当前内部用户资料、存储占用及密码修改操作。
 */

import StudioPageHeader from './components/StudioPageHeader.vue';
import { onMounted, ref } from 'vue';
import { studioRequest, useStudioSession } from './useStudioSession';
import LoginPanel from './components/LoginPanel.vue';
import AccountAvatar from './components/AccountAvatar.vue';
import { uploadImage } from './designDocument';
import './tools.css';
const session = useStudioSession(),
  { user } = session;
const nickname = ref(''),
  avatar = ref(''),
  oldPassword = ref(''),
  newPassword = ref(''),
  confirmation = ref(''),
  busy = ref(false),
  error = ref(''),
  notice = ref('');
const storage = ref<{ usedBytes: number; limitBytes: number }>(),
  quota = ref<{
    availableUnits: number;
    consumedUnits: number;
    reservedUnits: number;
    limitUnits: number;
  }>();
/** 恢复会话后刷新资料，并分别读取存储与任务额度；单项失败不丢弃其他成功结果。 */
async function load() {
  error.value = '';
  try {
    await session.init();
    if (!user.value) return;
    const me = await session.reloadProfile();
    nickname.value = me.nickname;
    avatar.value = me.avatar || '';
    const results = await Promise.allSettled([
      studioRequest<{ usedBytes: number; limitBytes: number }>('/storage'),
      studioRequest<{
        availableUnits: number;
        consumedUnits: number;
        reservedUnits: number;
        limitUnits: number;
      }>('/task-quota'),
    ]);
    if (results[0].status === 'fulfilled') storage.value = results[0].value;
    if (results[1].status === 'fulfilled') quota.value = results[1].value;
    const failed = results.find((r) => r.status === 'rejected');
    if (failed?.status === 'rejected') throw failed.reason;
  } catch (e) {
    error.value = (e as Error).message;
  }
}
/** 提交昵称和头像引用，成功后刷新共享用户资料。 */
async function profile() {
  busy.value = true;
  error.value = '';
  notice.value = '';
  try {
    await studioRequest('/me', {
      method: 'PATCH',
      body: JSON.stringify({
        nickname: nickname.value.trim(),
        avatar: avatar.value,
      }),
    });
    await session.reloadProfile();
    notice.value = '个人资料已保存';
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
/** 上传头像资源但暂不修改用户资料，仍需点击保存后才绑定账号。 */
async function chooseAvatar(e: Event) {
  const input = e.target as HTMLInputElement,
    file = input.files?.[0];
  input.value = '';
  if (!file) return;
  busy.value = true;
  try {
    const asset = await uploadImage(file);
    avatar.value = '/api/v1/assets/' + asset.id + '/content';
    notice.value = '头像已上传，点击保存资料后生效';
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
/** 按 UTF-8 字节数校验新密码，修改成功后清空输入与本地会话，要求重新登录。 */
async function password() {
  error.value = '';
  notice.value = '';
  const length = new TextEncoder().encode(newPassword.value).length;
  if (length < 8 || length > 72) {
    error.value = '密码须为8–72 UTF-8字节';
    return;
  }
  if (newPassword.value !== confirmation.value) {
    error.value = '两次密码不一致';
    return;
  }
  busy.value = true;
  try {
    await studioRequest('/me/password', {
      method: 'PUT',
      body: JSON.stringify({
        oldPassword: oldPassword.value,
        newPassword: newPassword.value,
      }),
    });
    oldPassword.value = '';
    newPassword.value = '';
    confirmation.value = '';
    session.clearSession();
    notice.value = '密码已修改，请使用新密码重新登录';
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
onMounted(load);
</script>
<template>
  <main class="studio-tools">
    <StudioPageHeader />
    <section class="account-page">
      <h1>账户设置</h1>
      <p v-if="error" role="alert" class="tool-error">{{ error }}</p>
      <p v-if="notice" role="status">{{ notice }}</p>
      <LoginPanel v-if="!user" @success="load" /><template v-else
        ><div class="account-summary">
          <div>
            <span>存储空间</span
            ><strong>{{
              storage
                ? `${(storage.usedBytes / 1048576).toFixed(1)} / ${(
                    storage.limitBytes / 1048576
                  ).toFixed(0)} MB`
                : '暂未读取'
            }}</strong
            ><progress
              v-if="storage"
              :value="storage.usedBytes"
              :max="storage.limitBytes"
            />
          </div>
          <div>
            <span>内部任务额度</span
            ><strong>{{
              quota
                ? `${quota.availableUnits} 可用 / ${quota.limitUnits} 总额`
                : '暂未读取'
            }}</strong
            ><small v-if="quota"
              >已用 {{ quota.consumedUnits }} · 预留
              {{ quota.reservedUnits }}</small
            >
          </div>
          <button :disabled="busy" @click="load">刷新额度</button>
        </div>
        <div class="account-forms">
          <form @submit.prevent="profile">
            <h2>个人资料</h2>
            <AccountAvatar :path="avatar" />
            <label>账号<input :value="user.username" disabled /></label
            ><label
              >姓名<input
                v-model="nickname"
                :disabled="busy"
                maxlength="64" /></label
            ><label
              >头像<input
                :disabled="busy"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                @change="chooseAvatar"
            /></label>
            <p>{{ avatar ? '已设置平台头像' : '未设置头像' }}</p>
            <button
              type="button"
              :disabled="busy || !avatar"
              @click="avatar = ''"
            >
              清除头像</button
            ><button class="tool-primary" :disabled="busy">保存资料</button>
          </form>
          <form @submit.prevent="password">
            <h2>修改密码</h2>
            <label
              >当前密码<input
                v-model="oldPassword"
                type="password"
                autocomplete="current-password"
                required
                :disabled="busy" /></label
            ><label
              >新密码<input
                v-model="newPassword"
                type="password"
                autocomplete="new-password"
                required
                :disabled="busy" /></label
            ><label
              >确认新密码<input
                v-model="confirmation"
                type="password"
                autocomplete="new-password"
                required
                :disabled="busy"
            /></label>
            <p>修改后会退出所有登录设备。</p>
            <button class="tool-primary" :disabled="busy">修改密码</button>
          </form>
        </div></template
      >
    </section>
  </main>
</template>
<style scoped>
.account-page {
  max-width: 1000px;
  margin: 40px auto;
  padding: 0 24px;
}
.account-page h1 {
  font-size: 28px;
  margin-bottom: 24px;
}
.account-summary {
  display: flex;
  gap: 32px;
  background: white;
  padding: 24px;
  border-radius: 16px;
  align-items: center;
  flex-wrap: wrap;
}
.account-summary strong,
.account-summary small {
  display: block;
  margin-top: 10px;
}
.account-summary span {
  color: #7d889b;
}
.account-forms {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin-top: 24px;
}
.account-forms form {
  background: white;
  border-radius: 16px;
  padding: 28px;
}
.account-forms h2 {
  font-size: 20px;
  margin-bottom: 22px;
}
.account-forms label {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 18px;
}
.account-forms input {
  padding: 10px;
  border: 1px solid #dce2ef;
  border-radius: 8px;
  min-width: 0;
}
.account-forms p {
  color: #8691a5;
  font-size: 13px;
  margin: 12px 0;
}
.account-forms button {
  margin-right: 8px;
}
@media (max-width: 650px) {
  .account-forms {
    grid-template-columns: 1fr;
  }
}
</style>
