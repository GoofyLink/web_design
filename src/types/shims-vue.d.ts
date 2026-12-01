/**
 * @file 让 TypeScript 识别 Vue 单文件组件导入。
 */
/* eslint-disable */
declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<{}, {}, any>;
  export default component;
}
