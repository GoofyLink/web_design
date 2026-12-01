/**
 * @file 管理我的作品、素材、收藏和回收站列表，并维护预览图片的临时 URL。
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { studioRequest, useStudioSession } from './useStudioSession';

/** 工作区列表类型，决定作品、素材、收藏或回收站查询入口。 */
export type WorkspaceTab = '作品' | '上传' | '收藏' | '回收站';
/** 工作区统一展示条目，允许不同资源保留各自元数据。 */
export interface WorkspaceItem {
  id: string;
  title?: string;
  name?: string;
  version?: number;
  cover?: string;
  createdAt?: string;
  updatedAt?: string;
  width?: number;
  height?: number;
  content?: { width: number; height: number; coverAssetId?: string };
  thumbnail?: string;
}
/** 我的作品、文件夹与回收站状态；预览使用临时 URL，切换或卸载时释放。 */
export function useMyWorkspace() {
  const { user } = useStudioSession();
  const tab = ref<WorkspaceTab>('作品'),
    keyword = ref(''),
    page = ref(1);
  const items = ref<WorkspaceItem[]>([]),
    total = ref(0),
    busy = ref(false),
    error = ref('');
  const sort = ref('recent');
  const folderId = ref('');
  let generation = 0;
  const blobs = new Set<string>();
  /** 释放上一轮预览对象 URL，防止切换列表后持续占用图片内存。 */
  function clearImages() {
    blobs.forEach((url) => URL.revokeObjectURL(url));
    blobs.clear();
  }
  const visible = computed(() => {
    const rows =
      tab.value === '收藏'
        ? items.value.filter((item) =>
            (item.title || '').includes(keyword.value),
          )
        : [...items.value];
    if (sort.value === 'name')
      return [...rows].sort((a, b) =>
        (a.title || a.name || '').localeCompare(b.title || b.name || '', 'zh'),
      );
    return rows;
  });
  /** 读取当前工作区列表并还原图片预览，使用请求序号隔离过期结果。 */
  async function load() {
    const current = ++generation;
    clearImages();
    items.value = [];
    total.value = 0;
    error.value = '';
    if (!user.value) {
      busy.value = false;
      return;
    }
    busy.value = true;
    const path =
      tab.value === '作品' && folderId.value
        ? `/folders/${folderId.value}/designs`
        : {
            作品: '/designs',
            上传: '/assets',
            收藏: '/favorites',
            回收站: '/trash',
          }[tab.value];
    try {
      const data = await studioRequest<{
        items: WorkspaceItem[];
        total: number;
      }>(
        `${path}?page=${page.value}&pageSize=24&keyword=${encodeURIComponent(
          keyword.value,
        )}${tab.value === '上传' ? '&scope=mine&kind=image' : ''}`,
      );
      if (current !== generation) return;
      items.value = data.items;
      total.value = data.total;
      await Promise.all(
        items.value.map(async (item) => {
          const assetID =
            tab.value === '上传' ? item.id : item.content?.coverAssetId;
          try {
            let url = '';
            if (assetID)
              url = (
                await studioRequest<{ url: string }>(
                  `/assets/${assetID}/access-url`,
                  { method: 'POST' },
                )
              ).url;
            else if (item.cover?.startsWith('/api/v1/')) url = item.cover;
            if (!url || !url.startsWith('/api/v1/')) return;
            const response = await fetch(url);
            if (!response.ok) return;
            const blob = await response.blob();
            if (current !== generation) return;
            const objectURL = URL.createObjectURL(blob);
            blobs.add(objectURL);
            item.thumbnail = objectURL;
          } catch {
            /* A missing thumbnail does not hide the file. */
          }
        }),
      );
    } catch (e) {
      if (current === generation) error.value = (e as Error).message;
    } finally {
      if (current === generation) busy.value = false;
    }
  }
  /** 提交关键词检索并回到合适的列表起始状态。 */
  function search() {
    if (page.value !== 1) page.value = 1;
    else void load();
  }
  /** 上传个人素材并刷新列表，上传失败保留错误信息供界面展示。 */
  async function upload(file: File) {
    if (
      !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
      file.size > 20 * 1024 * 1024
    )
      throw new Error('请选择 20 MB 以内的 PNG、JPG 或 WebP 图片');
    const body = new FormData();
    body.append('file', file);
    body.append('kind', 'image');
    await studioRequest('/assets', { method: 'POST', body });
    keyword.value = '';
    if (tab.value === '上传' && page.value === 1) await load();
    else {
      tab.value = '上传';
      page.value = 1;
    }
  }
  /** 执行作品或素材的状态变更，再刷新当前列表以反映服务端状态。 */
  async function mutate(
    item: WorkspaceItem,
    action: 'delete' | 'restore' | 'rename',
    title?: string,
  ) {
    let path: string,
      method = 'DELETE',
      body: string | undefined;
    if (tab.value === '上传') path = `/assets/${item.id}`;
    else if (tab.value === '收藏') path = `/favorites/${item.id}`;
    else {
      path = `${
        tab.value === '回收站' && action === 'delete' ? '/trash' : '/designs'
      }/${item.id}`;
      body = JSON.stringify({ version: item.version });
      if (action === 'restore') {
        path += '/restore';
        method = 'POST';
      }
      if (action === 'rename') {
        method = 'PATCH';
        body = JSON.stringify({ version: item.version, title });
      }
    }
    await studioRequest(path, { method, body });
    if (items.value.length === 1 && page.value > 1) page.value--;
    else await load();
  }
  watch(folderId, () => {
    page.value = 1;
  });
  watch(tab, () => {
    keyword.value = '';
    page.value = 1;
  });
  watch(
    [tab, page, folderId, () => user.value?.id],
    () => {
      void load();
    },
    { immediate: true },
  );
  onBeforeUnmount(() => {
    generation++;
    clearImages();
  });
  return {
    tab,
    folderId,
    keyword,
    page,
    items,
    total,
    busy,
    error,
    sort,
    visible,
    load,
    search,
    upload,
    mutate,
  };
}
