/**
 * @file 应用启动入口：初始化语言包、路由、Pinia 及编辑器扩展后挂载页面。
 */
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import { setupI18n } from '@/plugins/i18n';

import '@/extension/index';
import 'element-plus/dist/index.css';
import '@icon-park/vue-next/styles/index.css';
import '@/assets/style/global.scss';
import '@/assets/style/font.scss';
import '@/assets/style/element-plus.scss';
import '@/assets/style/tailwindcss.scss';
import '@/views/Studio/studio-theme.css';
import '@/views/Studio/studio-reference.css';

import SvgIcon from '@/icons';
import Icon from '@/plugins/icon';
import Component from '@/plugins/component';
import Directive from '@/plugins/directive';

import 'virtual:svg-icons-register';

/** 等待语言配置就绪后安装应用插件并挂载，避免首屏组件读取到未初始化的语言实例。 */
async function start() {
  const app = createApp(App);
  await setupI18n(app);
  app.use(router);
  app.use(createPinia());
  app.use(Icon);
  app.use(SvgIcon);
  app.use(Component);
  app.use(Directive);
  app.mount('#app');
}

start();
