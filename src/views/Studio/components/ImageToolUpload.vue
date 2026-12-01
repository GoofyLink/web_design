<script setup lang="ts">
/**
 * @file 单图工具上传入口，校验图片并在登录后创建作品、进入对应编辑页面。
 */

import { onBeforeUnmount, ref } from 'vue';
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRouter } from 'vue-router';
import {
  createDesign,
  imageContent,
  type DesignContent,
} from '../designDocument';
import { useStudioSession } from '../useStudioSession';
import { decodeImage } from '../toolImages';
import StudioDialog from './StudioDialog.vue';
import LoginPanel from './LoginPanel.vue';
import StudioIcon from './StudioIcon.vue';
import { NButton } from 'naive-ui';
const props = defineProps<{ mode: 'edit' | 'crop' }>();
const router = useRouter(),
  session = useStudioSession();
const file = ref<File>(),
  preview = ref(''),
  error = ref(''),
  busy = ref(false),
  login = ref(false);
const dragging = ref(false),
  fileInput = ref<HTMLInputElement>();
const dimensions = ref('');
let content: DesignContent | undefined,
  key = crypto.randomUUID(),
  destination = '';
/** 接收文件输入并复用统一校验入口。 */
async function choose(event: Event) {
  const input = event.target as HTMLInputElement,
    selected = input.files?.[0];
  input.value = '';
  if (selected) await selectFile(selected);
}
/** 解码并校验选中图片，记录尺寸及预览状态，及时释放校验位图。 */
async function selectFile(selected: File) {
  if (busy.value) return;
  busy.value = true;
  error.value = '';
  try {
    const bitmap = await decodeImage(selected);
    dimensions.value = `${bitmap.width} × ${bitmap.height} px`;
    bitmap.close();
    URL.revokeObjectURL(preview.value);
    preview.value = URL.createObjectURL(selected);
    file.value = selected;
    content = undefined;
    key = crypto.randomUUID();
    destination = '';
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
/** 把拖入文件交给图片选择流程，沿用同一校验规则。 */
function drop(event: DragEvent) {
  dragging.value = false;
  if (busy.value) return;
  const files = event.dataTransfer?.files;
  if (files?.length !== 1) {
    error.value = '请一次拖入一张图片';
    return;
  }
  void selectFile(files[0]);
}
/** 完成登录检查和作品创建后进入对应图片工具页面。 */
async function open() {
  if (!file.value || busy.value) return;
  busy.value = true;
  error.value = '';
  try {
    await session.init();
    if (!session.user.value) {
      login.value = true;
      return;
    }
    if (!destination) {
      content ||= await imageContent(file.value);
      content.document.editorMode = 'photo';
      destination = (
        await createDesign(
          file.value.name.replace(/\.[^.]+$/, '').slice(0, 100),
          content,
          key,
        )
      ).id;
    }
    await router.push({
      path: '/photo/' + destination,
      query: props.mode === 'crop' ? { tool: 'crop' } : {},
    });
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
/** 关闭登录弹层并继续之前的图片创建流程。 */
function loggedIn() {
  login.value = false;
  void open();
}
/** 创建期间阻止离开；已有目标作品时允许成功后的路由跳转。 */
const canLeave = () => !busy.value || !!destination;
onBeforeRouteLeave(canLeave);
onBeforeRouteUpdate(canLeave);
onBeforeUnmount(() => URL.revokeObjectURL(preview.value));
</script>
<template>
  <div class="image-tool-upload">
    <div
      class="tool-drop"
      :class="{ 'is-dragging': dragging, 'has-preview': preview }"
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="drop"
    >
      <img v-if="preview" :src="preview" alt="待编辑图片" />
      <div v-else class="upload-symbol">
        <StudioIcon name="image" :size="36" /><span
          ><StudioIcon name="plus" :size="16"
        /></span>
      </div>
      <h2>{{ file?.name || '把图片拖到这里' }}</h2>
      <p>{{ file ? dimensions : '或从电脑中选择一张图片，开始你的创作' }}</p>
      <NButton
        type="primary"
        attr-type="button"
        class="upload-choose"
        :disabled="busy"
        @click="fileInput?.click()"
      >
        <StudioIcon name="upload" :size="18" />{{
          file ? '更换图片' : '选择图片'
        }}
      </NButton>
      <input
        ref="fileInput"
        hidden
        :disabled="busy"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        @change="choose"
      />
      <small class="upload-formats"
        >支持 PNG、JPG、WebP，最大 20 MB / 4000 万像素</small
      >
      <RouterLink class="psd-import-link" to="/tools/create?import=psd"
        >导入 Photoshop PSD 文件</RouterLink
      >
    </div>
    <div class="upload-footer">
      <span
        ><StudioIcon name="layers" :size="18" />{{
          file
            ? '图片已就绪，可进入编辑器继续处理'
            : '选择图片后，可编辑文字、图片和图层'
        }}</span
      >
      <NButton
        type="primary"
        :loading="busy"
        :disabled="!file || busy"
        @click="open"
      >
        {{
          busy
            ? '正在打开…'
            : mode === 'crop'
            ? '进入裁剪编辑器'
            : '进入图片编辑器'
        }}
      </NButton>
    </div>
    <p class="tool-error" role="alert">{{ error }}</p>
  </div>
  <StudioDialog v-if="login" title="登录后保存并编辑图片" @close="login = false"
    ><LoginPanel @success="loggedIn"
  /></StudioDialog>
</template>
