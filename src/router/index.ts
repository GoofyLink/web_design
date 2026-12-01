/**
 * @file 集中声明 Studio 与旧编辑器路由；页面可进入不代表已取得服务端资源权限。
 */
import { createRouter, createWebHistory } from 'vue-router';
import type { RouteRecordRaw } from 'vue-router';
// 静态路由
export const constantRoutes: RouteRecordRaw[] = [
  {
    path: '/ai-canvas/:id',
    name: 'studio-ai-canvas',
    component: () => import('@/views/Studio/AiCanvas.vue'),
    meta: { title: '绘作设计 · AI画布' },
  },
  {
    path: '/photo/:id',
    name: 'studio-photo',
    component: () => import('@/views/Studio/PhotoEditor.vue'),
    meta: { title: '绘作设计 · 单图编辑' },
  },
  {
    path: '/jobs',
    name: 'studio-jobs',
    component: () => import('@/views/Studio/JobsPage.vue'),
    meta: { title: '任务中心' },
  },
  {
    path: '/account',
    name: 'studio-account',
    component: () => import('@/views/Studio/AccountPage.vue'),
    meta: { title: '账户设置' },
  },
  {
    path: '/tools/:tool(all|create|edit|crop|cutout|batch)',
    component: () => import('@/views/Studio/ToolPage.vue'),
    meta: { title: '绘作设计 · 图片工具' },
  },
  {
    path: '/my',
    name: 'studio-my',
    component: () => import('@/views/Studio/index.vue'),
    meta: { title: '绘作设计 · 我的作品' },
  },
  {
    path: '/design/:id',
    name: 'studio-design',
    component: () => import('@/views/Studio/DesignEditor.vue'),
    meta: { title: '绘作设计 · 图片编辑' },
  },
  {
    path: '/home',
    redirect: '/',
    meta: {
      hidden: true,
      title: 'yft-home',
    },
  },
  {
    path: '/',
    name: '/',

    component: () => import('@/views/Studio/index.vue'),
    meta: { title: '绘作设计 · 让创意发生' },
  },
  {
    path: '/editor',
    name: 'editor',
    component: () => import('@/views/Editor/index.vue'),
    meta: {
      title: 'yft-design',
    },
  },
  {
    path: '/github',
    component: () => import('@/views/OAuth/github.vue'),
    meta: {
      title: 'yft-github',
    },
    // children: [
    //   {
    //     path: "/oauth/callback/github",
    //     component: () => import('@/views/OAuth/github.vue'),
    //     meta: {
    //       "keepAlive": true
    //     }
    //   },
    // ]
  },
  {
    path: '/401',
    component: () => import('@/views/Error/401.vue'),
    meta: { hidden: true },
  },
  {
    path: '/404',
    component: () => import('@/views/Error/404.vue'),
    meta: { hidden: true },
  },
];

/**
 * 创建路由
 */
const router = createRouter({
  history: createWebHistory(),
  routes: constantRoutes,
  // 刷新时，滚动条位置还原
  scrollBehavior: () => ({ left: 0, top: 0 }),
});

router.beforeResolve((to: any, from: any, next: any) => {
  window.document.title = to.meta.title;
  next();
});

/**
 * 重置路由
 */
export const resetRouter = () => {
  router.replace({ path: '/' });
};

export default router;
