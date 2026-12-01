<script setup lang="ts">
/**
 * @file 以卡片或列表呈现工作区条目，具体资源操作由父级处理。
 */

import type { WorkspaceItem, WorkspaceTab } from '../useMyWorkspace';
import StudioIcon from './StudioIcon.vue';
import { useAutoAnimate } from '@formkit/auto-animate/vue';
const [fileGrid] = useAutoAnimate({ duration: 180 });
defineProps<{
  items: WorkspaceItem[];
  tab: WorkspaceTab;
  list: boolean;
  busy: boolean;
}>();
defineEmits<{
  (e: 'preview', item: WorkspaceItem): void;
  (
    e: 'action',
    item: WorkspaceItem,
    action: 'delete' | 'restore' | 'rename' | 'copy' | 'move',
  ): void;
}>();
/** 将接口时间转换为列表展示日期，统一处理缺省值。 */
const date = (value?: string) =>
  value ? new Date(value).toLocaleDateString('zh-CN') : '已收藏';
</script>
<template>
  <div ref="fileGrid" class="my-file-grid" :class="{ 'is-list': list }">
    <article v-for="item in items" :key="item.id" class="my-file-card">
      <button
        class="my-file-cover"
        :disabled="busy"
        :aria-label="`预览 ${item.title || item.name}`"
        @click="$emit('preview', item)"
      >
        <span class="file-open-label"
          ><StudioIcon name="image" :size="16" />{{
            tab === '作品' ? '继续编辑' : '查看详情'
          }}</span
        >
        <img v-if="item.thumbnail" :src="item.thumbnail" alt="" />
        <div v-else class="my-file-placeholder">
          <StudioIcon name="image" :size="38" /><span>{{
            item.content
              ? `${item.content.width} × ${item.content.height}`
              : '图片设计'
          }}</span>
        </div>
      </button>
      <div class="my-file-info">
        <h3>{{ item.title || item.name }}</h3>
        <p>
          {{ date(item.updatedAt || item.createdAt)
          }}<span>{{
            tab === '上传' ? '图片素材' : tab === '收藏' ? '模板' : '设计作品'
          }}</span>
        </p>
      </div>
      <div class="my-file-actions">
        <button
          v-if="tab === '作品'"
          :disabled="busy"
          @click="$emit('action', item, 'copy')"
        >
          复制
        </button>
        <button
          v-if="tab === '作品'"
          :disabled="busy"
          @click="$emit('action', item, 'move')"
        >
          移动
        </button>
        <button
          v-if="tab === '作品'"
          :disabled="busy"
          @click="$emit('action', item, 'rename')"
        >
          重命名</button
        ><button
          v-if="tab === '回收站'"
          :disabled="busy"
          @click="$emit('action', item, 'restore')"
        >
          恢复</button
        ><button
          class="file-danger"
          :disabled="busy"
          @click="$emit('action', item, 'delete')"
        >
          {{
            tab === '收藏' ? '取消收藏' : tab === '回收站' ? '永久删除' : '删除'
          }}
        </button>
      </div>
    </article>
  </div>
</template>
