/**
 * @file 分批提高旧编辑器模板缩略图展示上限，避免大量页面同时初始化。
 */
import { ref, onMounted, onUnmounted } from 'vue';
import { storeToRefs } from 'pinia';
import { useTemplatesStore } from '@/store';

/** 控制模板缩略图分批展示数量，组件卸载时清除待执行定时器。 */
export default () => {
  const { templates } = storeToRefs(useTemplatesStore());

  const timer = ref<number | null>(null);
  const templatesLoadLimit = ref(50);

  /** 每 600 毫秒扩大可展示模板数量，避免大量缩略图同时初始化。 */
  const loadTemplate = () => {
    if (templates.value.length > templatesLoadLimit.value) {
      timer.value = window.setTimeout(() => {
        templatesLoadLimit.value = templatesLoadLimit.value + 20;
        loadTemplate();
      }, 600);
    } else templatesLoadLimit.value = 9999;
  };

  onMounted(loadTemplate);

  onUnmounted(() => {
    if (timer.value) clearTimeout(timer.value);
  });

  return {
    templatesLoadLimit,
  };
};
