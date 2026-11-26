<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue";
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRouter } from "vue-router";
import {
  createDesign,
  imageContent,
  type DesignContent,
} from "../designDocument";
import { useStudioSession } from "../useStudioSession";
import { decodeImage } from "../toolImages";
import StudioDialog from "./StudioDialog.vue";
import LoginPanel from "./LoginPanel.vue";
const props = defineProps<{ mode: "edit" | "crop" }>();
const router = useRouter(),
  session = useStudioSession();
const file = ref<File>(),
  preview = ref(""),
  error = ref(""),
  busy = ref(false),
  login = ref(false);
let content: DesignContent | undefined,
  key = crypto.randomUUID(),
  destination = "";
async function choose(event: Event) {
  const input = event.target as HTMLInputElement,
    selected = input.files?.[0];
  input.value = "";
  if (!selected) return;
  busy.value = true;
  error.value = "";
  try {
    const bitmap = await decodeImage(selected);
    bitmap.close();
    URL.revokeObjectURL(preview.value);
    preview.value = URL.createObjectURL(selected);
    file.value = selected;
    content = undefined;
    key = crypto.randomUUID();
    destination = "";
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
async function open() {
  if (!file.value || busy.value) return;
  busy.value = true;
  error.value = "";
  try {
    await session.init();
    if (!session.user.value) {
      login.value = true;
      return;
    }
    if (!destination) {
      content ||= await imageContent(file.value);
      destination = (
        await createDesign(
          file.value.name.replace(/\.[^.]+$/, "").slice(0, 100),
          content,
          key
        )
      ).id;
    }
    await router.push({
      path: "/design/" + destination,
      query: props.mode === "crop" ? { tool: "crop" } : {},
    });
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
function loggedIn() {
  login.value = false;
  void open();
}
const canLeave = () => !busy.value || !!destination;
onBeforeRouteLeave(canLeave);
onBeforeRouteUpdate(canLeave);
onBeforeUnmount(() => URL.revokeObjectURL(preview.value));
</script>
<template>
  <div class="image-tool-upload">
    <div class="tool-drop">
      <img v-if="preview" :src="preview" alt="待编辑图片" />
      <div v-else class="upload-symbol">＋</div>
      <h2>{{ file?.name || "从一张图片开始" }}</h2>
      <p>PNG / JPG / WebP · 最大 20 MB · 最大 4000 万像素</p>
      <label class="tool-file"
        >{{ file ? "更换图片" : "选择图片"
        }}<input
          :disabled="busy"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          @change="choose"
      /></label>
    </div>
    <button class="tool-primary" :disabled="!file || busy" @click="open">
      {{
        busy
          ? "正在打开…"
          : mode === "crop"
          ? "进入裁剪编辑器"
          : "进入图片编辑器"
      }}
    </button>
    <p class="tool-error" role="alert">{{ error }}</p>
  </div>
  <StudioDialog v-if="login" title="登录后保存并编辑图片" @close="login = false"
    ><LoginPanel @success="loggedIn"
  /></StudioDialog>
</template>
