<script setup lang="ts">
/**
 * @file 选中对象属性面板，组合位置、尺寸、文字及图片裁剪相关控件。
 */

import { reactive, ref, watch } from 'vue';
import type { SelectionInfo } from '../useCanvasEditing';
import EditorImageAdjustments from './EditorImageAdjustments.vue';
import EditorAppearance from './EditorAppearance.vue';
const props = defineProps<{
  initialTool?: string;
  selected?: SelectionInfo;
  disabled: boolean;
  width: number;
  height: number;
  background: string;
}>();
const emit = defineEmits<{
  update: [field: string, value: string | number | boolean, ratio: boolean];
  flip: [axis: 'X' | 'Y'];
  rotate: [];
  duplicate: [];
  remove: [];
  center: [];
  crop: [x: number, y: number, width: number, height: number];
  cropRatio: [ratio: number];
  background: [value: string];
  resize: [width: number, height: number];
  adjustImage: [field: 'brightness' | 'contrast' | 'saturation', value: number];
  resetImage: [];
  appearance: [field: string, value: string | number | boolean];
  alignCanvas: [direction: string];
  preset: [name: string];
}>();
const ratio = ref(true),
  cropOpen = ref(props.initialTool === 'crop');
const crop = reactive({ x: 0, y: 0, width: 1, height: 1 });
const size = reactive({ width: props.width, height: props.height });
watch(
  () => props.selected,
  (v) => {
    if (v) {
      Object.assign(crop, {
        x: v.cropX,
        y: v.cropY,
        width: v.cropWidth,
        height: v.cropHeight,
      });
    }
  },
  { immediate: true },
);
watch(
  () => [props.width, props.height],
  () => Object.assign(size, { width: props.width, height: props.height }),
);
/** 将输入文本转为数值并附带比例锁状态交给编辑层校验。 */
function number(field: string, e: Event) {
  emit(
    'update',
    field,
    Number((e.target as HTMLInputElement).value),
    ratio.value,
  );
}
</script>
<template>
  <aside class="editor-properties">
    <div class="panel-title">
      <strong>{{
        selected?.kind === 'image'
          ? '图片编辑'
          : selected?.kind === 'text'
          ? '文字编辑'
          : selected
          ? '元素编辑'
          : '画布设置'
      }}</strong
      ><span>{{ selected ? '选中元素' : '整张作品' }}</span>
    </div>
    <fieldset :disabled="disabled">
      <template v-if="selected">
        <EditorImageAdjustments
          v-if="selected.kind === 'image'"
          :selected="selected"
          :disabled="disabled"
          @adjust="(field, value) => emit('adjustImage', field, value)"
          @reset="emit('resetImage')"
          @preset="emit('preset', $event)"
        />
        <EditorAppearance
          :selected="selected"
          :disabled="disabled"
          @change="(field, value) => emit('appearance', field, value)"
          @align="emit('alignCanvas', $event)"
        />
        <section class="property-section">
          <h3>
            位置与尺寸
            <label class="ratio-toggle"
              ><input v-model="ratio" type="checkbox" />锁定比例</label
            >
          </h3>
          <div class="property-grid">
            <label
              >X<input
                aria-label="位置 X"
                type="number"
                :value="selected.x"
                @change="number('x', $event)" /></label
            ><label
              >Y<input
                aria-label="位置 Y"
                type="number"
                :value="selected.y"
                @change="number('y', $event)" /></label
            ><label
              >宽<input
                aria-label="元素宽度"
                type="number"
                min="1"
                max="32768"
                :value="selected.width"
                @change="number('width', $event)" /></label
            ><label
              >高<input
                aria-label="元素高度"
                type="number"
                min="1"
                max="32768"
                :value="selected.height"
                @change="number('height', $event)" /></label
            ><label
              >旋转<input
                aria-label="旋转角度"
                type="number"
                :value="selected.angle"
                @change="number('angle', $event)" /></label
            ><button @click="emit('center')">画布居中</button>
          </div>
          <div class="property-buttons">
            <button @click="emit('rotate')">旋转 90°</button
            ><button
              :class="{ active: selected.flipX }"
              @click="emit('flip', 'X')"
            >
              水平翻转</button
            ><button
              :class="{ active: selected.flipY }"
              @click="emit('flip', 'Y')"
            >
              垂直翻转
            </button>
          </div>
        </section>
        <section v-if="selected.kind === 'image'" class="property-section">
          <h3>
            图片裁剪
            <button @click="cropOpen = !cropOpen">
              {{ cropOpen ? '收起' : '精确裁剪' }}
            </button>
          </h3>
          <p class="panel-hint">按原图居中裁剪，可随时恢复。</p>
          <div class="property-buttons">
            <button @click="emit('cropRatio', 1)">1:1</button
            ><button @click="emit('cropRatio', 3 / 4)">3:4</button
            ><button @click="emit('cropRatio', 16 / 9)">16:9</button
            ><button @click="emit('cropRatio', 0)">恢复原图</button>
          </div>
          <div v-if="cropOpen" class="crop-fields">
            <p class="panel-hint">
              原图 {{ selected.originalWidth }} ×
              {{ selected.originalHeight }} px
            </p>
            <div class="property-grid">
              <label
                >起点 X<input
                  v-model.number="crop.x"
                  aria-label="裁剪 X"
                  type="number"
                  min="0" /></label
              ><label
                >起点 Y<input
                  v-model.number="crop.y"
                  aria-label="裁剪 Y"
                  type="number"
                  min="0" /></label
              ><label
                >宽<input
                  v-model.number="crop.width"
                  aria-label="裁剪宽度"
                  type="number"
                  min="1" /></label
              ><label
                >高<input
                  v-model.number="crop.height"
                  aria-label="裁剪高度"
                  type="number"
                  min="1"
              /></label>
            </div>
            <button
              class="full-button"
              @click="emit('crop', crop.x, crop.y, crop.width, crop.height)"
            >
              应用裁剪
            </button>
          </div>
        </section>
        <section v-if="selected.kind === 'text'" class="property-section">
          <h3>文字内容</h3>
          <textarea
            aria-label="文字内容"
            :value="selected.text"
            rows="3"
            maxlength="10000"
            @change="
              emit(
                'update',
                'text',
                ($event.target as HTMLTextAreaElement).value,
                false,
              )
            "
          />
          <div class="property-grid">
            <label
              >字号<input
                aria-label="字号"
                type="number"
                min="1"
                max="1000"
                :value="selected.fontSize"
                @change="number('fontSize', $event)" /></label
            ><button
              :class="{ active: selected.bold }"
              @click="emit('update', 'bold', !selected.bold, false)"
            >
              加粗
            </button>
          </div>
          <div class="property-buttons">
            <button
              :aria-pressed="selected.italic"
              :class="{ active: selected.italic }"
              @click="emit('update', 'italic', !selected.italic, false)"
            >
              斜体
            </button>
            <button
              :aria-pressed="selected.underline"
              :class="{ active: selected.underline }"
              @click="emit('update', 'underline', !selected.underline, false)"
            >
              下划线
            </button>
          </div>
          <div class="property-grid">
            <label
              >行距 / 倍<input
                aria-label="文字行距"
                type="number"
                min="0.5"
                max="5"
                step="0.1"
                :value="selected.lineHeight"
                @change="number('lineHeight', $event)"
            /></label>
            <label
              >字距 / ‰em<input
                aria-label="文字字距"
                type="number"
                min="-200"
                max="2000"
                step="10"
                :value="selected.charSpacing"
                @change="number('charSpacing', $event)"
            /></label>
          </div>
          <div class="property-buttons">
            <button
              v-for="(label, key) in {
                left: '左对齐',
                center: '居中',
                right: '右对齐',
              }"
              :key="key"
              :class="{ active: selected.align === key }"
              @click="emit('update', 'align', key, false)"
            >
              {{ label }}
            </button>
          </div>
        </section>
        <section class="property-section">
          <h3>外观</h3>
          <label v-if="selected.kind !== 'image'" class="color-field"
            >填充颜色<input
              aria-label="填充颜色"
              type="color"
              :value="selected.fill"
              @change="
                emit(
                  'update',
                  'fill',
                  ($event.target as HTMLInputElement).value,
                  false,
                )
              " /></label
          ><label class="opacity-field"
            >不透明度 <output>{{ selected.opacity }}%</output
            ><input
              aria-label="不透明度"
              type="range"
              min="0"
              max="100"
              :value="selected.opacity"
              @change="number('opacity', $event)"
          /></label>
        </section>
        <section class="property-section">
          <div class="property-buttons">
            <button @click="emit('duplicate')">复制元素</button
            ><button class="danger" @click="emit('remove')">删除元素</button>
          </div>
        </section>
      </template>
      <section v-else class="property-section">
        <p class="panel-hint">
          点击画布中的图片或文字，即可编辑。锁定或隐藏的元素可在图层中恢复。
        </p>
        <details class="panel-hint">
          <summary>常用快捷键</summary>
          <p>
            Ctrl+C / V：复制与粘贴当前元素（仅当前编辑器内，多个元素请先编组）
          </p>
          <p>
            Ctrl+D：创建副本<br />方向键：移动 1 px；Shift + 方向键：移动 10
            px<br />Ctrl+G / Ctrl+Shift+G：组合 / 解组<br />Ctrl+Z /
            Ctrl+Shift+Z：撤销 / 重做<br />Delete：删除；Esc：取消选择<br />Ctrl+S：保存作品
          </p>
          <p>
            Mac 使用 Command 替代 Ctrl。编辑文字或输入数值时保留原生输入快捷键。
          </p>
        </details>
      </section>
      <section class="property-section">
        <h3>画布设置</h3>
        <div class="property-grid">
          <label
            >宽 / px<input
              v-model.number="size.width"
              aria-label="画布宽度"
              type="number"
              min="1"
              max="8192" /></label
          ><label
            >高 / px<input
              v-model.number="size.height"
              aria-label="画布高度"
              type="number"
              min="1"
              max="8192"
          /></label>
        </div>
        <button
          class="full-button"
          @click="emit('resize', size.width, size.height)"
        >
          调整画布大小
        </button>
        <p class="panel-hint">仅调整画布边界，元素尺寸保持不变。</p>
        <label class="color-field"
          >画布背景<input
            type="color"
            aria-label="画布背景"
            :value="background || '#ffffff'"
            @change="
              emit('background', ($event.target as HTMLInputElement).value)
            "
        /></label>
        <div class="property-buttons">
          <button @click="emit('background', '')">设为透明背景</button>
          <button @click="emit('background', '#ffffff')">设为白色背景</button>
        </div>
      </section>
    </fieldset>
  </aside>
</template>
