<script setup lang="ts">
/**
 * @file Studio 首页和工作区容器，协调导航、登录、搜索及创建弹层。
 */

import { computed, onMounted, ref } from 'vue';
import { NButton, NInput } from 'naive-ui';
import StudioSidebar from './StudioSidebar.vue';
import StudioHero from './StudioHero.vue';
import LiveCatalog from './LiveCatalog.vue';
import StudioDialog from './StudioDialog.vue';
import LoginPanel from './LoginPanel.vue';
import '../studio.css';
import { useRoute, useRouter } from 'vue-router';
import { useStudioSession } from '../useStudioSession';
import CreateDesign from './CreateDesign.vue';
import MyWorkspace from './MyWorkspace.vue';
const route = useRoute(),
  router = useRouter();
const session = useStudioSession();
const { user } = session;
onMounted(() => {
  void session.init();
});
/** 退出内部用户会话，并更新首页的登录展示状态。 */
async function logout() {
  try {
    await session.logout();
  } catch (error) {
    notice.value = (error as Error).message;
    modal.value = '账号提示';
  }
}
/** 关闭登录弹层后导航到我的工作区。 */
function loggedIn() {
  close();
  void router.push('/my');
}

const active = computed(() =>
  route.path === '/my'
    ? '我的'
    : route.query.view === 'discover'
    ? '发现'
    : '创作',
);
const category = ref('全部分类');
const query = ref('');
const modal = ref('');
const notice = ref('');
/** 等待下一帧后平滑滚动到模板展示区域。 */
function gallery() {
  requestAnimationFrame(() =>
    document
      .getElementById('template-gallery')
      ?.scrollIntoView({ behavior: 'smooth' }),
  );
}
/** 保存去除首尾空白的搜索词，并滚动到模板展示区域。 */
function search(value: string) {
  query.value = value.trim();
  gallery();
}
/** 更新场景分类并滚动到模板展示区域。 */
function chooseCategory(value: string) {
  category.value = value;
  gallery();
}
/** 统一处理侧栏导航意图，协调当前弹层与页面状态。 */
async function navigate(value: string) {
  if (value === '我的') {
    await router.push('/my');
    return;
  }
  await router.push(
    value === '发现' ? { path: '/', query: { view: 'discover' } } : '/',
  );
  if (value === '发现') gallery();
  else
    document
      .querySelector('.studio-main')
      ?.scrollTo({ top: 0, behavior: 'smooth' });
}
/** 按工具入口选择创建弹层或对应工具页面。 */
function tool(value: string) {
  notice.value = '';
  const paths: Record<string, string> = {
    自由创作: 'create',
    图片编辑: 'edit',
    图片裁剪: 'crop',
    人像抠图: 'cutout',
    批量处理: 'batch',
    全部工具: 'all',
  };
  if (paths[value]) void router.push('/tools/' + paths[value]);
}
/** 关闭当前首页弹层并清理其显示状态。 */
function close() {
  modal.value = '';
  notice.value = '';
}
</script>
<template>
  <div class="design-studio">
    <StudioSidebar
      :active="active"
      :username="user?.nickname || user?.username"
      @navigate="navigate"
      @login="user ? navigate('我的') : (modal = '登录绘作设计')"
      @create="tool('自由创作')"
      @help="modal = '使用帮助'"
      @logout="logout"
    />
    <main class="studio-main" :class="{ 'my-main': active === '我的' }">
      <header class="studio-header">
        <a class="wordmark" href="/">绘作设计 <span>灵感，由你定义</span></a>
        <div class="header-actions">
          <RouterLink v-if="user" to="/account">账户设置</RouterLink>
          <RouterLink v-if="user" to="/jobs">任务中心</RouterLink>
          <span class="internal-badge"><i />图片创作工作台</span
          ><template v-if="user"
            ><button class="account-chip" @click="navigate('我的')">
              <span>{{ (user.nickname || user.username).slice(0, 1) }}</span
              >{{ user.nickname || user.username }}</button
            ><button class="logout-button" @click="logout">
              退出
            </button></template
          ><button v-else class="header-login" @click="modal = '登录绘作设计'">
            登录
          </button>
        </div>
      </header>
      <MyWorkspace
        v-if="active === '我的'"
        @login="modal = '登录绘作设计'"
        @create="tool('自由创作')"
      />
      <StudioHero
        v-else-if="active === '创作'"
        :category="category"
        @search="search"
        @category="chooseCategory"
        @tool="tool"
      />
      <form
        v-if="active === '发现'"
        class="discover-search"
        @submit.prevent="search(query)"
      >
        <NInput
          v-model:value="query"
          size="large"
          clearable
          placeholder="搜索图片模板，找到创作灵感"
          aria-label="搜索模板"
        /><NButton type="primary" attr-type="submit">搜索</NButton>
      </form>
      <div v-if="active !== '我的'" class="studio-content">
        <LiveCatalog :category="category" :query="query" />
      </div>
    </main>
    <StudioDialog
      v-if="modal"
      :title="modal"
      :wide="modal === '创建设计'"
      @close="close"
    >
      <LoginPanel v-if="modal === '登录绘作设计'" @success="loggedIn" />
      <p v-else-if="modal === '账号提示'" role="alert">{{ notice }}</p>
      <CreateDesign
        v-else-if="modal === '创建设计'"
        @login="modal = '登录绘作设计'"
      />
      <div v-else-if="modal === '使用帮助'" class="tool-panel">
        <p>搜索或选择分类，找到想要的图片模板。</p>
        <p>点击模板查看预览，使用左侧“创建”选择画布尺寸。</p>
        <p>登录后可创建画布、导入图片，并在“我的”中管理已保存的作品。</p>
      </div>
    </StudioDialog>
  </div>
</template>
