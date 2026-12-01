<script setup lang="ts">
/**
 * @file 创建设计弹层，组合三种创建方式及后台推荐画布尺寸。
 */

import { useCreateDesign } from '../useCreateDesign';
import StudioIcon from './StudioIcon.vue';
const emit = defineEmits<{ login: [] }>();
const {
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
  isPsd,
  psdMode,
  progress,
  choose,
  selectFile,
  submit,
  loadPresets,
} = useCreateDesign();
const entries = [
  { id: 'blank' as const, label: 'AI画布', icon: 'plus' },
  { id: 'image' as const, label: '导入图片', icon: 'image' },
  { id: 'local' as const, label: '打开本地', icon: 'folder' },
];
</script>
<template>
  <div class="creation-layout">
    <aside class="creation-nav">
      <h3>让灵感<br />从这里开始</h3>
      <button
        v-for="entry in entries"
        :key="entry.id"
        :class="{ chosen: tab === entry.id }"
        :disabled="busy"
        @click="
          tab = entry.id;
          file = undefined;
          error = '';
        "
      >
        <StudioIcon :name="entry.icon" />{{ entry.label }}
      </button>
      <p>专注每一张图片的创作</p>
    </aside>
    <section class="creation-body" :aria-busy="busy">
      <template v-if="tab === 'blank'">
        <input
          v-model="query"
          class="creation-search"
          aria-label="搜索画布尺寸"
          placeholder="搜索海报、用途或尺寸"
        />
        <form @submit.prevent="submit">
          <h4>自定义尺寸</h4>
          <label class="creation-title"
            >作品名称<input v-model="title" maxlength="100" :disabled="busy"
          /></label>
          <div class="creation-dimensions">
            <label
              >宽<input
                v-model.number="width"
                type="number"
                min="1"
                max="8192"
                step="1"
                required
                :disabled="busy" /></label
            ><span>×</span
            ><label
              >高<input
                v-model.number="height"
                type="number"
                min="1"
                max="8192"
                step="1"
                required
                :disabled="busy" /></label
            ><span>px</span
            ><button class="studio-primary" :disabled="busy">
              {{ busy ? '创建中…' : '创建' }}
            </button>
          </div>
        </form>
        <div class="recommend-heading">
          <h4>推荐尺寸</h4>
          <span>选择尺寸后点击创建</span>
        </div>
        <p v-if="loading">正在加载推荐尺寸…</p>
        <p v-else-if="presetError" role="alert">
          {{ presetError }} <button @click="loadPresets">重试</button>
        </p>
        <div v-else class="preset-grid">
          <button
            v-for="preset in filtered"
            :key="preset.id"
            :disabled="busy"
            :class="{
              selected: width === preset.width && height === preset.height,
            }"
            @click="choose(preset)"
          >
            <span class="preset-shape"
              ><i
                :style="{
                  aspectRatio: `${preset.width}/${preset.height}`,
                  width: preset.width >= preset.height ? '26px' : '18px',
                }" /></span
            ><span
              ><strong>{{ preset.name }}</strong
              ><small>{{ preset.width }} × {{ preset.height }} px</small></span
            >
          </button>
        </div>
        <p
          v-if="!loading && !presetError && !filtered.length"
          class="creation-muted"
        >
          暂无匹配的推荐尺寸，可以使用自定义尺寸创建。
        </p>
      </template>
      <template v-else
        ><h4>{{ tab === 'image' ? '从一张图片开始' : '继续本地的设计' }}</h4>
        <p class="creation-muted">
          {{
            tab === 'image'
              ? '上传图片或 PSD 后，将按文件尺寸创建画布。'
              : '选择 PSD 或本站导出的设计 JSON，将另存为一份新作品。'
          }}
        </p>
        <label class="creation-upload"
          ><StudioIcon
            :name="tab === 'image' ? 'image' : 'folder'"
            :size="40" /><strong>{{ file?.name || '点击选择文件' }}</strong
          ><span>{{
            tab === 'image'
              ? 'PNG / JPG / WebP 最大 20 MB · PSD 最大 50 MB'
              : 'PSD 最大 50 MB · 设计 JSON 最大 5 MB'
          }}</span
          ><input
            :key="tab"
            type="file"
            :accept="
              tab === 'image'
                ? 'image/png,image/jpeg,image/webp,.psd'
                : '.json,.psd'
            "
            :disabled="busy"
            @change="selectFile"
        /></label>
        <div v-if="isPsd" class="psd-import-options">
          <label
            >PSD 导入方式
            <select
              v-model="psdMode"
              :disabled="busy"
              aria-label="PSD 导入方式"
            >
              <option value="layers">保留图层，可分别编辑</option>
              <option value="composite">合成图片，保留整体外观</option>
            </select>
          </label>
          <p class="creation-muted">
            支持 RGB、8 位 PSD，最多 100
            个图层。文字、形状和智能对象按图片图层导入；分组展开，保留名称、位置、透明度和显隐。复杂蒙版、效果或混合模式请选择合成图片。
          </p>
        </div>
        <p v-else-if="tab === 'local'" class="creation-muted">
          JSON 文件引用的图片和字体需仍在当前账号可访问的素材库中。
        </p>
        <button
          class="studio-primary"
          :disabled="busy || !file"
          @click="submit"
        >
          {{
            busy
              ? progress || '正在创建…'
              : tab === 'image'
              ? '导入并创建'
              : '打开设计'
          }}
        </button></template
      >
      <p v-if="error" class="creation-error" role="alert">
        {{ error
        }}<button v-if="error.includes('登录')" @click="emit('login')">
          去登录
        </button>
      </p>
    </section>
  </div>
</template>
<style scoped>
.psd-import-options {
  margin: 16px 0;
}
.psd-import-options label {
  display: grid;
  gap: 8px;
}
.psd-import-options select {
  padding: 10px;
  border: 1px solid #dce2ed;
  border-radius: 8px;
  background: #fff;
}
.creation-layout {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr);
  margin: 0 -26px -26px;
  min-height: 480px;
}
.creation-nav {
  padding: 28px 16px;
  background: linear-gradient(155deg, #4d5df5, #8b91ff);
  color: white;
  display: flex;
  flex-direction: column;
  gap: 12px;
  border-bottom-left-radius: 22px;
}
.creation-nav h3 {
  font-size: 26px;
  line-height: 1.5;
  margin: 0 8px 24px;
  font-weight: 700;
}
.creation-nav button {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 15px 18px;
  border-radius: 14px;
  text-align: left;
  color: inherit;
  background: transparent;
  border: 0;
  cursor: pointer;
}
.creation-nav button.chosen {
  background: #f0f1ff;
  color: #26314f;
}
.creation-nav p {
  margin-top: auto;
  font-size: 12px;
  opacity: 0.8;
  padding: 20px 8px 0;
}
.creation-body {
  padding: 24px;
  max-height: 65vh;
  overflow: auto;
  min-width: 0;
}
.creation-body h4 {
  font-size: 15px;
  font-weight: 650;
  margin: 22px 0 12px;
}
.creation-search,
.creation-title input,
.creation-dimensions input {
  border: 1px solid #e2e5ed;
  border-radius: 9px;
  padding: 10px;
  background: white;
  color: #26314f;
  min-width: 0;
}
.creation-search {
  width: 100%;
}
.creation-title {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 13px;
}
.creation-title input {
  flex: 1;
}
.creation-dimensions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
}
.creation-dimensions label {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.creation-dimensions input {
  width: 82px;
}
.creation-dimensions .studio-primary {
  width: auto;
  flex: 0 0 auto;
  white-space: nowrap;
  margin-left: auto;
}
.recommend-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.recommend-heading span,
.creation-muted {
  font-size: 12px;
  color: #7d8799;
  line-height: 1.8;
}
.preset-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.preset-grid button {
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
  background: #f6f7fa;
  border: 1px solid transparent;
  padding: 10px;
  border-radius: 13px;
  cursor: pointer;
}
.preset-grid button.selected {
  border-color: #6575ff;
  background: #f0f2ff;
}
.preset-grid strong {
  display: block;
  font-size: 13px;
}
.preset-grid small {
  display: block;
  color: #7d8799;
  font-size: 12px;
  margin-top: 5px;
}
.preset-shape {
  height: 48px;
  width: 44px;
  background: white;
  display: grid;
  place-items: center;
  border-radius: 8px;
  flex-shrink: 0;
}
.preset-shape i {
  border: 1.5px solid #6575ff;
  max-height: 36px;
}
.creation-upload {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
  padding: 42px 12px;
  border: 1px dashed #bcc5e2;
  border-radius: 16px;
  margin: 24px 0;
  color: #6677e9;
  cursor: pointer;
  overflow-wrap: anywhere;
}
.creation-upload input {
  max-width: 100%;
  font-size: 12px;
}
.creation-upload span {
  font-size: 12px;
  color: #7d8799;
}
.creation-error {
  color: #c63838;
  font-size: 13px;
  margin-top: 16px;
}
.creation-error button {
  margin-left: 12px;
  text-decoration: underline;
}
button:disabled {
  opacity: 0.6;
  cursor: wait;
}
button:focus-visible,
input:focus-visible {
  outline: 2px solid #6273fa;
  outline-offset: 3px;
}
@media (max-width: 650px) {
  .creation-layout {
    display: flex;
    flex-direction: column;
    margin: 0 -20px -20px;
  }
  .creation-nav {
    flex-direction: row;
    padding: 10px;
    gap: 4px;
    border-radius: 0;
  }
  .creation-nav h3,
  .creation-nav p {
    display: none;
  }
  .creation-nav button {
    padding: 10px;
    font-size: 13px;
    gap: 5px;
  }
  .creation-body {
    padding: 18px;
    max-height: 60vh;
  }
  .creation-dimensions {
    flex-wrap: wrap;
  }
  .preset-grid {
    grid-template-columns: 1fr;
  }
}
</style>
