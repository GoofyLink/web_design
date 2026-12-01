<script setup lang="ts">
/**
 * @file 任务列表展示组件，分页与操作通过父级任务状态管理。
 */

import { jobLabels, type StudioJob } from '../useJobCenter';
defineProps<{ items: StudioJob[]; busy: boolean }>();
defineEmits<{
  detail: [id: string];
  action: [job: StudioJob, action: 'cancel' | 'retry' | 'delete'];
  download: [job: StudioJob];
}>();
</script>
<template>
  <div class="job-list">
    <article v-for="job in items" :key="job.id" class="job-card">
      <div class="job-card-title">
        <strong>{{ job.kind === 'ai-image' ? 'AI 图片' : '批量导出' }}</strong
        ><span :data-status="job.status">{{
          jobLabels[job.status] || job.status
        }}</span>
      </div>
      <p class="job-id">任务 {{ job.id }}</p>
      <p>
        {{ job.completedItems }} / {{ job.totalItems }} 项完成 · 执行
        {{ job.attempts }} 次
      </p>
      <time>{{ new Date(job.createdAt).toLocaleString() }}</time>
      <p v-if="job.errorCode" class="job-error">错误码：{{ job.errorCode }}</p>
      <div class="job-actions">
        <button :disabled="busy" @click="$emit('detail', job.id)">详情</button>
        <button
          v-if="['queued', 'running'].includes(job.status)"
          :disabled="busy"
          @click="$emit('action', job, 'cancel')"
        >
          取消任务
        </button>
        <button
          v-if="job.status === 'failed' && job.kind === 'batch-export'"
          :disabled="busy"
          @click="$emit('action', job, 'retry')"
        >
          重试导出
        </button>
        <button
          v-if="job.status === 'succeeded' && job.kind === 'batch-export'"
          :disabled="busy"
          @click="$emit('download', job)"
        >
          下载 ZIP
        </button>
        <button
          v-if="['failed', 'succeeded', 'cancelled'].includes(job.status)"
          :disabled="busy"
          class="job-delete"
          @click="$emit('action', job, 'delete')"
        >
          删除记录
        </button>
      </div>
    </article>
  </div>
</template>
