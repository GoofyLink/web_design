<script setup lang="ts">
import LoginPanel from "./components/LoginPanel.vue";
import JobList from "./components/JobList.vue";
import BatchExportForm from "./components/BatchExportForm.vue";
import { jobLabels, useJobCenter } from "./useJobCenter";
import "./tools.css";
import "./jobs.css";
const {
  user,
  rows,
  detail,
  page,
  total,
  status,
  busy,
  error,
  notice,
  load,
  inspect,
  act,
  download,
  filter,
  paginate,
} = useJobCenter();
</script>
<template>
  <main class="studio-tools">
    <header>
      <RouterLink class="tools-brand" to="/">绘作设计</RouterLink
      ><RouterLink to="/my">返回我的作品</RouterLink>
    </header>
    <section class="tools-heading">
      <span>MY TASKS</span>
      <h1>任务中心</h1>
      <p>查看导出进度、下载处理结果，管理你的任务记录。</p>
    </section>
    <section class="jobs-content">
      <p v-if="error" role="alert" class="job-error">{{ error }}</p>
      <p v-if="notice" role="status">{{ notice }}</p>
      <LoginPanel v-if="!user && !busy" @success="load" />
      <template v-if="user">
        <BatchExportForm @created="load" />
        <div class="job-toolbar">
          <label
            >任务状态
            <select v-model="status" :disabled="busy" @change="filter">
              <option value="">全部状态</option>
              <option
                v-for="(label, value) in jobLabels"
                :key="value"
                :value="value"
              >
                {{ label }}
              </option>
            </select></label
          ><button :disabled="busy" @click="load">
            {{ busy ? "加载中…" : "刷新任务" }}</button
          ><RouterLink to="/account">查看内部额度</RouterLink>
        </div>
        <p class="job-hint">
          AI 图片目前仅支持配置与草稿，不提交生成任务或重试。
        </p>
        <JobList
          :items="rows"
          :busy="busy"
          @detail="inspect"
          @action="act"
          @download="download"
        />
        <div v-if="!rows.length && !busy && !error" class="job-empty">
          <h2>暂无任务</h2>
          <p>
            提交的服务端批量导出任务会显示在这里。浏览器本地导出不产生任务记录。
          </p>
          <RouterLink to="/my">前往我的作品</RouterLink>
        </div>
        <div class="job-pagination">
          <button :disabled="busy || page <= 1" @click="paginate(page - 1)">
            上一页</button
          ><span>第 {{ page }} 页 · 共 {{ total }} 项</span
          ><button
            :disabled="busy || page * 12 >= total"
            @click="paginate(page + 1)"
          >
            下一页
          </button>
        </div>
        <section v-if="detail" class="job-detail" aria-label="任务详情">
          <div class="job-card-title">
            <h2>任务详情</h2>
            <button @click="detail = undefined">关闭详情</button>
          </div>
          <p>编号：{{ detail.id }}</p>
          <p>
            状态：{{ jobLabels[detail.status] || detail.status }} · 任务单位：{{
              detail.units
            }}
          </p>
          <p v-if="detail.errorCode">错误码：{{ detail.errorCode }}</p>
          <h3>输出图片</h3>
          <ul v-if="detail.results?.length">
            <li v-for="asset in detail.results" :key="asset.id">
              {{ asset.name }}
            </li>
          </ul>
          <p v-else>尚无输出图片</p>
          <RouterLink to="/my">前往我的素材查看图片</RouterLink>
        </section>
      </template>
    </section>
  </main>
</template>
