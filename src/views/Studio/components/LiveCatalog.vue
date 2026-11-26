<script setup lang="ts">
import { useTemplateCatalog } from "../useTemplateCatalog";
import StudioDialog from "./StudioDialog.vue";
import LoginPanel from "./LoginPanel.vue";
const props = defineProps<{ category: string; query: string }>();
const {
  topics,
  topicsPage, topicsTotal, topicsSlot, browseTopics,
  items,
  detail,
  topic,
  page,
  total,
  sort,
  ratio,
  busy,
  acting,
  error,
  notice,
  login,
  load,
  preview,
  useTemplate,
  favorite,
  loggedIn,
  chooseTopic,
} = useTemplateCatalog(props);
const safeCover = (url: string) => (url?.startsWith("/api/v1/") ? url : "");
</script>
<template>
  <section class="live-topics">
    <h2>精选专题</h2><div class="live-topic-controls"><select v-model="topicsSlot" aria-label="专题位置" @change="browseTopics(true)"><option value="">全部专题</option><option value="home">首页专题</option><option value="featured">精选专区</option></select><button @click="browseTopics(true)">查看全部专题</button><button v-if="topicsPage>1" @click="topicsPage--;browseTopics()">上一页专题</button><button v-if="topicsPage*12<topicsTotal" @click="topicsPage++;browseTopics()">下一页专题</button></div>
    <div>
      <button v-for="item in topics" :key="item.id" @click="chooseTopic(item)">
        <strong>{{ item.title }}</strong
        ><span>{{ item.description }}</span
        ><small>查看专题 →</small>
      </button>
    </div>
  </section>
  <section id="template-gallery" class="live-catalog">
    <div class="live-heading">
      <div>
        <h2>
          {{
            topic?.title ||
            (query ? `“${query}”的搜索结果` : "发现适合你的设计")
          }}
        </h2>
        <p>
          {{
            topic?.description || "使用模板开始创作，所有内容均由公司后台维护。"
          }}
        </p>
      </div>
      <button v-if="topic" @click="chooseTopic()">返回模板库</button>
    </div>
    <div v-if="!topic" class="live-filters">
      <label
        >排序<select v-model="sort">
          <option value="latest">最新上架</option>
          <option value="popular">热门使用</option>
        </select></label
      ><label
        >比例<select v-model="ratio">
          <option value="">全部比例</option>
          <option value="portrait">竖版</option>
          <option value="landscape">横版</option>
          <option value="square">正方形</option>
        </select></label
      ><span>{{ total }} 个模板</span>
    </div>
    <p v-if="error" role="alert" class="live-error">
      {{ error }} <button :disabled="busy" @click="load">重试</button>
    </p>
    <p v-if="busy" role="status">正在加载模板…</p>
    <div v-else-if="items.length" class="live-template-grid">
      <button
        v-for="item in items"
        :key="item.id"
        class="live-template"
        :disabled="acting"
        @click="preview(item)"
      >
        <div>
          <img
            v-if="safeCover(item.cover)"
            :src="safeCover(item.cover)"
            :alt="item.title"
            loading="lazy"
          /><span v-else>暂无封面</span>
        </div>
        <strong>{{ item.title }}</strong
        ><small v-if="item.width"
          >{{ item.width }} × {{ item.height }} px</small
        >
      </button>
    </div>
    <div v-else-if="!error" class="live-empty">
      <h3>这里还没有模板</h3>
      <p>试试其他关键词或分类，也可以从空白画布开始。</p>
      <RouterLink to="/tools/create">创建设计</RouterLink>
    </div>
    <div v-if="!topic && total > 24" class="live-pages">
      <button :disabled="page === 1 || busy" @click="page--">上一页</button
      ><span>{{ page }} / {{ Math.ceil(total / 24) }}</span
      ><button :disabled="page * 24 >= total || busy" @click="page++">
        下一页
      </button>
    </div>
  </section>
  <StudioDialog
    v-if="detail && !login"
    :title="detail.title"
    wide
    @close="detail = undefined"
    ><div class="live-preview">
      <img
        v-if="safeCover(detail.cover)"
        :src="safeCover(detail.cover)"
        :alt="detail.title"
      />
      <div>
        <h3>{{ detail.title }}</h3>
        <p>{{ detail.width }} × {{ detail.height }} px</p>
        <p>{{ detail.tags?.join(" / ") }}</p>
        <button class="studio-primary" :disabled="acting" @click="useTemplate">
          {{ acting ? "处理中…" : "使用此模板" }}
        </button>
        <div class="live-favorite">
          <button :disabled="acting" @click="favorite(true)">收藏模板</button
          ><button :disabled="acting" @click="favorite(false)">取消收藏</button>
        </div>
        <p role="status">{{ notice }}</p>
        <p role="alert" class="live-error">{{ error }}</p>
      </div>
    </div></StudioDialog
  >
  <StudioDialog v-if="login" title="登录后继续" @close="login = false"
    ><LoginPanel @success="loggedIn"
  /></StudioDialog>
</template>
<style scoped>
.live-catalog,
.live-topics {
  margin: 30px 0;
}
.live-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
}
.live-heading h2,
.live-topics h2 {
  font-size: 22px;
  margin-bottom: 10px;
}
.live-heading p {
  color: #8490a5;
  font-size: 13px;
}
.live-filters,
.live-pages,
.live-favorite {
  display: flex;
  gap: 16px;
  align-items: center;
  margin: 24px 0;
}
.live-filters label {
  display: flex;
  gap: 10px;
  align-items: center;
}
.live-filters select,
button {
  font: inherit;
}
.live-filters select,
.live-pages button,
.live-heading button,
.live-favorite button {
  border: 1px solid #e4e9f2;
  padding: 9px 14px;
  border-radius: 8px;
  background: white;
}
.live-filters > span {
  margin-left: auto;
  color: #8d96a6;
}
.live-template-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
  gap: 24px;
}
.live-template {
  border: 1px solid #e9edf4;
  border-radius: 12px;
  padding: 0 0 16px;
  overflow: hidden;
  background: white;
  text-align: left;
  cursor: pointer;
}
.live-template > div {
  height: 230px;
  background: #f0f3f8;
  display: grid;
  place-items: center;
  margin-bottom: 14px;
}
.live-template img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.live-template strong,
.live-template small {
  display: block;
  padding: 0 14px;
  overflow-wrap: anywhere;
}
.live-template small {
  color: #8a95a8;
  margin-top: 8px;
}
.live-empty {
  padding: 70px 20px;
  text-align: center;
  background: #f7f9fc;
  border-radius: 18px;
  margin: 25px 0;
  color: #8b95a7;
}
.live-empty h3 {
  color: #4c5c70;
}
.live-empty p {
  margin: 16px 0;
}
.live-empty a {
  color: #5572df;
}
.live-error {
  color: #c65353;
}
.live-pages {
  justify-content: center;
}
.live-preview {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 30px;
  line-height: 2;
}
.live-preview > img {
  width: 100%;
  max-height: 460px;
  object-fit: contain;
  background: #f5f6fa;
}
.live-preview h3 {
  font-size: 22px;
}
.live-topics > div {
  display: flex;
  gap: 16px;
  overflow: auto;
}
.live-topics button {
  min-width: 230px;
  max-width: 320px;
  text-align: left;
  border: 1px solid #e4eaf1;
  border-radius: 14px;
  padding: 24px;
  background: #f2f6fb;
  color: #435973;
  cursor: pointer;
}
.live-topic-controls {margin-bottom:16px;flex-wrap:wrap}.live-topic-controls button{min-width:0;padding:8px 14px}.live-topic-controls select{border:1px solid #e4eaf1;background:white;border-radius:8px;padding:8px;color:#63758a}
.live-topics span,
.live-topics small {
  display: block;
  margin-top: 12px;
  line-height: 1.7;
}
.live-topics span {
  font-size: 13px;
  color: #7f90a5;
}
button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
@media (max-width: 600px) {
  .live-preview {
    grid-template-columns: 1fr;
  }
  .live-filters {
    flex-wrap: wrap;
  }
  .live-template-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .live-template > div {
    height: 180px;
  }
}
</style>
