import { computed, onMounted, ref, shallowRef } from "vue";
import { useRouter } from "vue-router";
import { studioRequest, useStudioSession } from "./useStudioSession";
import {
  blankContent,
  createDesign,
  imageContent,
  readLocalDesign,
} from "./designDocument";
export interface CanvasPreset {
  id: string;
  name: string;
  category: string;
  width: number;
  height: number;
  enabled: boolean;
}
export function useCreateDesign() {
  const session = useStudioSession(),
    router = useRouter();
  const tab = shallowRef<"blank" | "image" | "local">("blank"),
    query = shallowRef("");
  const width = ref(1080),
    height = ref(1440),
    title = shallowRef("未命名设计");
  const items = ref<CanvasPreset[]>([]),
    loading = shallowRef(false),
    busy = shallowRef(false),
    error = shallowRef(""),
    presetError = shallowRef("");
  const file = shallowRef<File>();
  const filtered = computed(() =>
    items.value.filter((p) =>
      `${p.name} ${p.category} ${p.width} ${p.height}`.includes(
        query.value.trim()
      )
    )
  );
  async function loadPresets() {
    loading.value = true;
    presetError.value = "";
    try {
      items.value = (
        await studioRequest<{ items: CanvasPreset[] }>(
          "/canvas-presets",
          {},
          false
        )
      ).items;
    } catch (e) {
      presetError.value = (e as Error).message;
    } finally {
      loading.value = false;
    }
  }
  onMounted(loadPresets);
  function choose(p: CanvasPreset) {
    width.value = p.width;
    height.value = p.height;
    title.value = p.name;
    error.value = "";
  }
  function selectFile(event: Event) {
    file.value = (event.target as HTMLInputElement).files?.[0];
    error.value = "";
  }
  // Preserve the exact payload/key across an uncertain network result to avoid duplicate designs.
  let pending:
    | {
        signature: string;
        key: string;
        title: string;
        content: Awaited<ReturnType<typeof imageContent>>;
      }
    | undefined;
  async function submit() {
    if (busy.value) return;
    busy.value = true;
    error.value = "";
    try {
      await session.init();
      if (!session.user.value) throw new Error("请先登录后再创建设计");
      const signature = JSON.stringify([
        tab.value,
        width.value,
        height.value,
        title.value,
        file.value?.name,
        file.value?.size,
        file.value?.lastModified,
      ]);
      if (!pending || pending.signature !== signature) {
        let content,
          name = title.value.trim() || "未命名设计";
        if (tab.value === "blank")
          content = blankContent(Number(width.value), Number(height.value));
        else {
          if (!file.value) throw new Error("请先选择文件");
          if (tab.value === "image") {
            content = await imageContent(file.value);
            name = file.value.name.replace(/\.[^.]+$/, "").slice(0, 100);
          } else {
            const local = await readLocalDesign(file.value);
            content = local.content;
            name = local.title;
          }
        }
        pending = { signature, key: crypto.randomUUID(), title: name, content };
      }
      const result = await createDesign(
        pending.title,
        pending.content,
        pending.key
      );
      await router.push(`/design/${result.id}`);
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  return {
    tab,
    query,
    width,
    height,
    title,
    filtered,
    loading,
    busy,
    error,
    presetError,
    file,
    choose,
    selectFile,
    submit,
    loadPresets,
  };
}
