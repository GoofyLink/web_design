<script setup lang="ts">
/**
 * @file 我的工作区界面，组合文件夹、作品预览、素材上传和操作确认弹窗。
 */

import { useRouter } from 'vue-router';
import { ref } from 'vue';
import { NButton } from 'naive-ui';
import { useMyWorkspace } from '../useMyWorkspace';
import type { WorkspaceItem, WorkspaceTab } from '../useMyWorkspace';
import { blankContent, createDesign } from '../designDocument';
import WorkspaceFolders from './WorkspaceFolders.vue';
import type { Folder } from './WorkspaceFolders.vue';
import { studioRequest, useStudioSession } from '../useStudioSession';
import StudioIcon from './StudioIcon.vue';
import StudioDialog from './StudioDialog.vue';
import WorkspaceFiles from './WorkspaceFiles.vue';
import '../workspace.css';
const emit = defineEmits<{ (e: 'login'): void; (e: 'create'): void }>();
const router = useRouter();
const { user } = useStudioSession();
const {
  tab,
  folderId,
  keyword,
  page,
  total,
  busy,
  error,
  sort,
  visible,
  load,
  search,
  upload,
  mutate,
} = useMyWorkspace();
const folders = ref<Folder[]>([]),
  targetFolder = ref('');
let copyKey = '';
const tabs: WorkspaceTab[] = ['作品', '上传', '收藏', '回收站'];
const list = ref(false),
  uploadInput = ref<HTMLInputElement>(),
  working = ref(false),
  feedback = ref('');
const selected = ref<WorkspaceItem>(),
  operation = ref(''),
  newTitle = ref('');
/** 根据工作区条目类型进入作品操作或素材预览。 */
function select(item: WorkspaceItem, action: string) {
  if (action === 'preview' && tab.value === '作品') {
    void router.push(`/design/${item.id}`);
    return;
  }
  copyKey = crypto.randomUUID();
  targetFolder.value = folderId.value;
  selected.value = item;
  operation.value = action;
  newTitle.value = item.title || '';
  feedback.value = '';
}
/** 从收藏模板或预览素材幂等创建个人作品，完成后进入编辑器。 */
async function createFromPreview() {
  if (!selected.value || working.value) return;
  working.value = true;
  feedback.value = '';
  try {
    let result: { id: string };
    if (tab.value === '收藏') {
      await studioRequest(`/templates/${selected.value.id}`);
      result = await studioRequest<{ id: string }>(
        `/templates/${selected.value.id}/use`,
        {
          method: 'POST',
          headers: { 'Idempotency-Key': copyKey },
          body: JSON.stringify({ title: selected.value.title }),
        },
      );
    } else {
      const asset = await studioRequest<{
        id: string;
        width: number;
        height: number;
        name: string;
      }>(`/assets/${selected.value.id}`);
      const content = blankContent(asset.width, asset.height);
      content.coverAssetId = asset.id;
      content.document.objects = [
        {
          type: 'Image',
          assetId: asset.id,
          src: `asset:${asset.id}`,
          left: 0,
          top: 0,
          width: asset.width,
          height: asset.height,
          scaleX: 1,
          scaleY: 1,
          originX: 'left',
          originY: 'top',
        },
      ];
      result = await createDesign(asset.name.slice(0, 100), content, copyKey);
    }
    await router.push(`/design/${result.id}`);
  } catch (e) {
    feedback.value = (e as Error).message;
  } finally {
    working.value = false;
  }
}
/** 执行当前待确认的工作区操作，并更新弹窗与列表状态。 */
async function confirm() {
  if (!selected.value || working.value) return;
  working.value = true;
  feedback.value = '';
  try {
    if (operation.value === 'copy') {
      await studioRequest(`/designs/${selected.value.id}/copy`, {
        method: 'POST',
        headers: { 'Idempotency-Key': copyKey },
        body: JSON.stringify({
          title: (selected.value.title || '作品') + ' 副本',
        }),
      });
      await load();
    } else if (operation.value === 'move') {
      await studioRequest(`/designs/${selected.value.id}/folder`, {
        method: 'PUT',
        body: JSON.stringify({
          version: selected.value.version,
          folderId: targetFolder.value,
        }),
      });
      await load();
    } else
      await mutate(
        selected.value,
        operation.value as 'delete' | 'restore' | 'rename',
        newTitle.value,
      );
    selected.value = undefined;
  } catch (e) {
    feedback.value = (e as Error).message;
  } finally {
    working.value = false;
  }
}
/** 接收素材上传选择并交给工作区上传逻辑。 */
async function selectFile(event: Event) {
  const input = event.target as HTMLInputElement,
    file = input.files?.[0];
  if (!file) return;
  working.value = true;
  feedback.value = '';
  try {
    await upload(file);
    feedback.value = '图片已上传到你的素材库';
  } catch (e) {
    feedback.value = (e as Error).message;
  } finally {
    working.value = false;
    input.value = '';
  }
}
/** 打开工作区上传文件选择入口。 */
function requestUpload() {
  if (!user.value) emit('login');
  else uploadInput.value?.click();
}
</script>
<template>
  <div class="my-workspace">
    <form class="my-search" role="search" @submit.prevent="search">
      <StudioIcon name="search" :size="22" /><input
        v-model="keyword"
        :placeholder="
          tab === '收藏' ? '搜索当前页收藏的模板' : '搜索你的作品与上传图片'
        "
        aria-label="搜索我的文件"
      /><button aria-label="搜索我的文件" type="submit">
        <StudioIcon name="arrow" :size="18" />
      </button>
    </form>
    <div class="my-space-header">
      <div>
        <h1>我的创作空间</h1>
        <span>作品、素材和灵感，都在这里</span>
      </div>
      <div class="workspace-main-actions">
        <NButton
          type="primary"
          class="workspace-create"
          @click="emit('create')"
        >
          <StudioIcon name="plus" :size="18" />创建设计
        </NButton>
        <NButton :loading="working" :disabled="working" @click="requestUpload">
          <StudioIcon name="upload" :size="16" />{{
            working ? '正在处理…' : '上传图片'
          }}</NButton
        ><input
          ref="uploadInput"
          type="file"
          hidden
          accept="image/png,image/jpeg,image/webp"
          @change="selectFile"
        />
      </div>
    </div>
    <div class="my-tabs" role="tablist" aria-label="文件分类">
      <button
        v-for="name in tabs"
        :key="name"
        role="tab"
        :aria-selected="tab === name"
        :class="{ active: tab === name }"
        @click="tab = name"
      >
        {{ name }}
      </button>
    </div>
    <WorkspaceFolders
      v-if="user && tab === '作品'"
      v-model="folderId"
      @changed="folders = $event"
    />
    <div class="my-files-heading">
      <h2>
        {{
          tab === '作品'
            ? '文件'
            : tab === '上传'
            ? '我的上传'
            : tab === '收藏'
            ? '收藏的模板'
            : '回收站'
        }}<span v-if="user">{{ total }} 项</span>
      </h2>
      <div class="my-filters">
        <label
          >排序<select v-model="sort" aria-label="当前页排序">
            <option value="recent">默认顺序</option>
            <option value="name">名称（当前页）</option>
          </select></label
        ><button :disabled="busy" aria-label="刷新文件" @click="load">
          刷新</button
        ><span class="filter-divider" /><button
          :class="{ chosen: !list }"
          aria-label="网格视图"
          :aria-pressed="!list"
          @click="list = false"
        >
          <StudioIcon name="grid" :size="17" /></button
        ><button
          :class="{ chosen: list }"
          aria-label="列表视图"
          :aria-pressed="list"
          @click="list = true"
        >
          <StudioIcon name="layers" :size="18" />
        </button>
      </div>
    </div>
    <p v-if="feedback && !selected" class="my-feedback" role="status">
      {{ feedback }}
    </p>
    <div v-if="!user" class="my-signin-state">
      <div class="my-recent-tile">
        <div class="recent-pages"><i /><i /><i /></div>
        <span>我的创作空间<small>所有灵感，妥善收藏</small></span
        ><StudioIcon name="image" :size="22" />
      </div>
      <div class="my-empty">
        <div class="empty-symbol"><StudioIcon name="user" :size="29" /></div>
        <h3>登录，回到你的创作空间</h3>
        <p>查看作品、管理图片，继续未完成的灵感。</p>
        <button class="studio-primary" @click="emit('login')">
          登录内部账号</button
        ><small>账号由公司管理员统一开通</small>
      </div>
    </div>
    <div v-else-if="error" class="my-empty" role="alert">
      <StudioIcon name="help" :size="32" />
      <h3>文件暂时没有加载出来</h3>
      <p>{{ error }}</p>
      <button class="my-outline-button" @click="load">重新加载</button>
    </div>
    <div v-else-if="busy" class="my-skeleton" aria-label="正在加载文件">
      <div v-for="n in 4" :key="n" />
    </div>
    <template v-else
      ><WorkspaceFiles
        v-if="visible.length"
        :items="visible"
        :tab="tab"
        :list="list"
        :busy="working"
        @preview="(item) => select(item, 'preview')"
        @action="select"
      />
      <div v-else class="my-empty">
        <div class="empty-symbol">
          <StudioIcon :name="tab === '收藏' ? 'heart' : 'image'" :size="32" />
        </div>
        <h3>
          {{
            keyword
              ? '没有找到匹配的文件'
              : tab === '作品'
              ? '你的下一份好设计，从这里开始'
              : tab === '上传'
              ? '把创作需要的图片，放在这里'
              : tab === '收藏'
              ? '喜欢的模板，留给下一次灵感'
              : '回收站是空的'
          }}
        </h3>
        <p>
          {{
            tab === '回收站'
              ? '删除的作品会保留在这里，可在清理前恢复。'
              : '这里仅展示当前账号的内容。'
          }}
        </p>
        <button
          v-if="tab === '上传'"
          class="my-outline-button"
          @click="requestUpload"
        >
          上传第一张图片</button
        ><button
          v-else-if="tab === '作品'"
          class="my-outline-button"
          @click="emit('create')"
        >
          创建新设计
        </button>
      </div>
      <div class="my-pagination">
        <button v-if="page > 1" @click="page--">上一页</button
        ><span>{{
          total > 24
            ? `第 ${page} / ${Math.ceil(total / 24)} 页`
            : '已全部加载完成'
        }}</span
        ><button v-if="page * 24 < total" @click="page++">下一页</button>
      </div></template
    >
    <StudioDialog
      v-if="selected"
      :title="
        operation === 'copy'
          ? '复制作品'
          : operation === 'move'
          ? '移动作品'
          : operation === 'preview'
          ? '文件预览'
          : operation === 'rename'
          ? '重命名作品'
          : operation === 'restore'
          ? '恢复作品'
          : tab === '回收站'
          ? '永久删除作品'
          : tab === '收藏'
          ? '取消收藏'
          : '删除文件'
      "
      @close="!working && (selected = undefined)"
      ><div v-if="operation === 'preview'" class="my-preview">
        <img
          v-if="selected.thumbnail"
          :src="selected.thumbnail"
          :alt="selected.title || selected.name"
        />
        <div v-else class="my-file-placeholder">
          <StudioIcon name="image" :size="48" /><span>暂无封面</span>
        </div>
        <h3>{{ selected.title || selected.name }}</h3>
        <p>图片与文件信息预览。</p>
        <button
          v-if="tab === '收藏' || tab === '上传'"
          class="studio-primary"
          :disabled="working"
          @click="createFromPreview"
        >
          {{ tab === '收藏' ? '使用此模板' : '用这张图片创作' }}
        </button>
        <p v-if="feedback" role="alert">{{ feedback }}</p>
      </div>
      <form v-else class="my-confirm" @submit.prevent="confirm">
        <label v-if="operation === 'rename'"
          >作品名称<input v-model="newTitle" required maxlength="100"
        /></label>
        <label v-else-if="operation === 'move'"
          >目标文件夹<select v-model="targetFolder">
            <option value="">移出文件夹</option>
            <option
              v-for="folder in folders"
              :key="folder.id"
              :value="folder.id"
            >
              {{ folder.name }}
            </option>
          </select></label
        >
        <p v-else-if="operation === 'copy'">复制为独立作品，原作品不受影响。</p>
        <p v-else>
          {{
            operation === 'restore'
              ? '恢复后，这份作品会重新出现在作品列表中。'
              : tab === '回收站'
              ? '永久删除后无法恢复，确认删除这份作品吗？'
              : tab === '作品'
              ? '删除后作品将移入回收站，可以恢复。'
              : `确认${tab === '收藏' ? '取消收藏' : '删除'}“${
                  selected.title || selected.name
                }”吗？`
          }}
        </p>
        <p v-if="feedback" class="my-feedback" role="alert">{{ feedback }}</p>
        <button class="studio-primary" :disabled="working">
          {{ working ? '正在处理…' : '确认' }}
        </button>
      </form></StudioDialog
    >
  </div>
</template>
