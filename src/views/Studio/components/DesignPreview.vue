<script setup lang="ts">
/**
 * @file 只读还原作品画布；素材通过访问票据加载，预览销毁时回收临时资源。
 */

import { onBeforeUnmount, onMounted, ref } from 'vue';
import { StaticCanvas } from 'fabric';
import type { DesignContent } from '../designDocument';
import { loadDesignFont } from '../designFonts';
import { studioRequest } from '../useStudioSession';
const props = defineProps<{ content: DesignContent }>();
const element = ref<HTMLCanvasElement>(),
  error = ref(''),
  loading = ref(true);
let canvas: StaticCanvas | undefined,
  disposed = false;
const urls: string[] = [];
/** 递归还原图片及字体引用；临时地址只用于本次预览并加入回收列表。 */
async function hydrate(node: any): Promise<void> {
  if (!node || typeof node !== 'object') return;
  if (node.fontAssetId)
    node.fontFamily = await loadDesignFont(node.fontAssetId);
  if (String(node.type).toLowerCase() === 'image') {
    const data = await studioRequest<{ url: string }>(
      `/assets/${node.assetId}/access-url`,
      { method: 'POST' },
    );
    if (!data.url.startsWith('/api/v1/')) throw new Error('素材地址无效');
    const response = await fetch(data.url);
    if (!response.ok) throw new Error('预览素材读取失败');
    const blob = await response.blob();
    if (disposed) return;
    node.src = URL.createObjectURL(blob);
    urls.push(node.src);
  }
  await Promise.all(
    Object.values(node)
      .filter((v) => typeof v === 'object')
      .map(hydrate),
  );
}
onMounted(async () => {
  try {
    const document = JSON.parse(JSON.stringify(props.content.document));
    await hydrate(document);
    if (disposed || !element.value) return;
    const scale = Math.min(
      1,
      640 / props.content.width,
      400 / props.content.height,
    );
    canvas = new StaticCanvas(element.value, {
      width: props.content.width * scale,
      height: props.content.height * scale,
    });
    await canvas.loadFromJSON(document);
    if (disposed) return;
    canvas.setViewportTransform([scale, 0, 0, scale, 0, 0]);
    canvas.renderAll();
  } catch (e) {
    if (!disposed) error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
});
onBeforeUnmount(() => {
  disposed = true;
  if (canvas)
    void canvas.dispose().finally(() => urls.forEach(URL.revokeObjectURL));
  else urls.forEach(URL.revokeObjectURL);
});
</script>
<template>
  <div class="design-preview">
    <p v-if="loading">正在生成预览…</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <canvas ref="element" aria-label="历史版本画布预览" />
  </div>
</template>
<style scoped>
.design-preview {
  margin: 16px 0;
  overflow: auto;
  max-width: 100%;
  background: repeating-conic-gradient(#eef0f4 0% 25%, #fff 0% 50%) 0/16px 16px;
}
.design-preview canvas {
  display: block;
  max-width: 100%;
  height: auto !important;
}
.design-preview p {
  padding: 12px;
  background: white;
}
</style>
