<script setup lang="ts">
/**
 * @file 单图调整面板：编辑尺寸、旋转、背景和色彩参数，通过事件预览或应用。
 */

import { computed, onMounted, ref } from 'vue';
import {
  NButton,
  NInputNumber,
  NSelect,
  NSlider,
  NCheckbox,
  NCollapse,
  NCollapseItem,
  NColorPicker,
  NIcon,
} from 'naive-ui';
import {
  CropOutline,
  ResizeOutline,
  ColorPaletteOutline,
  LayersOutline,
  ImageOutline,
} from '@vicons/ionicons5';
import { defaults, type PhotoSettings } from './photoModel';
import { studioRequest } from '../useStudioSession';
const props = defineProps<{
  settings: PhotoSettings;
  originalSize: { width: number; height: number };
}>();
const emit = defineEmits<{
  change: [value: PhotoSettings];
  crop: [];
  apply: [];
  cancel: [];
}>();
const locked = ref(true);
const presets = ref<{ name: string; width: number; height: number }[]>([]);
const presetsLoaded = ref(false);
const sizeOptions = computed(() =>
  (presetsLoaded.value
    ? presets.value
    : [
        { name: '公众号首图', width: 900, height: 383 },
        { name: '小红书', width: 1242, height: 1660 },
        { name: '方形', width: 1080, height: 1080 },
        { name: '高清横图', width: 1920, height: 1080 },
      ]
  ).map((p) => ({
    label: `${p.name} · ${p.width} × ${p.height}`,
    value: `${p.width},${p.height}`,
  })),
);
onMounted(async () => {
  try {
    presets.value = (
      await studioRequest<{
        items: { name: string; width: number; height: number }[];
      }>('/canvas-presets')
    ).items;
    presetsLoaded.value = true;
  } catch {
    /* Offline fallback keeps custom dimensions usable. */
  }
});
const colors = [
  { key: 'clarity', label: '清晰度' },
  { key: 'saturation', label: '饱和度' },
  { key: 'brightness', label: '亮度' },
  { key: 'contrast', label: '对比度' },
  { key: 'temperature', label: '色温' },
  { key: 'tint', label: '色调' },
] as const;
/** 创建新的设置对象并通知父级预览，不直接修改传入 props。 */
function patch(values: Partial<PhotoSettings>) {
  emit('change', { ...props.settings, ...values });
}
/** 按像素更新宽或高，比例锁启用时同步计算另一边。 */
function size(key: 'width' | 'height', value: number | null) {
  if (!value) return;
  const next = { ...props.settings, [key]: Math.round(value) };
  if (locked.value) {
    const other = key === 'width' ? 'height' : 'width';
    next[other] = Math.round(
      (value * props.settings[other]) / props.settings[key],
    );
  }
  emit('change', next);
}
/** 在当前角度上累加旋转并规范到 -180 至 180 度区间。 */
function rotate(delta: number) {
  rotateTo(((props.settings.angle + delta + 540) % 360) - 180);
}
/** 按旋转前后包围盒比例调整输出尺寸，保持用户已有的缩放程度。 */
function rotateTo(angle: number) {
  const s = props.settings;
  const w = props.originalSize.width * s.crop.w,
    h = props.originalSize.height * s.crop.h;
  /** 计算裁剪后原图在指定角度下的轴对齐包围盒尺寸。 */
  const bounds = (a: number) => {
    const r = (a * Math.PI) / 180;
    return {
      w: Math.abs(w * Math.cos(r)) + Math.abs(h * Math.sin(r)),
      h: Math.abs(w * Math.sin(r)) + Math.abs(h * Math.cos(r)),
    };
  };
  const before = bounds(s.angle),
    after = bounds(angle);
  patch({
    angle,
    width: Math.max(1, Math.round((s.width * after.w) / before.w)),
    height: Math.max(1, Math.round((s.height * after.h) / before.h)),
  });
}
</script>
<template>
  <div class="photo-adjust">
    <NCollapse
      :default-expanded-names="['crop', 'size']"
      arrow-placement="right"
    >
      <NCollapseItem title="裁剪旋转" name="crop"
        ><template #header
          ><NIcon :component="CropOutline" :size="18" /><span
            >裁剪旋转</span
          ></template
        >
        <div class="photo-section">
          <NButton block @click="emit('crop')">裁剪图片</NButton>
          <div class="photo-grid">
            <NButton @click="rotate(-90)">向左 90°</NButton
            ><NButton @click="rotate(90)">向右 90°</NButton
            ><NButton
              :type="settings.flipX ? 'primary' : 'default'"
              @click="patch({ flipX: !settings.flipX })"
              >水平翻转</NButton
            ><NButton
              :type="settings.flipY ? 'primary' : 'default'"
              @click="patch({ flipY: !settings.flipY })"
              >垂直翻转</NButton
            >
          </div>
          <label
            >旋转角度 <span>{{ settings.angle }}°</span></label
          ><NSlider
            :value="settings.angle"
            :min="-180"
            :max="180"
            @update:value="rotateTo"
          />
        </div>
      </NCollapseItem>
      <NCollapseItem title="尺寸调整" name="size"
        ><template #header
          ><NIcon :component="ResizeOutline" :size="18" /><span
            >尺寸调整</span
          ></template
        >
        <div class="photo-section">
          <div class="photo-grid">
            <label
              >宽度<NInputNumber
                :input-props="{ 'aria-label': '图片宽度' }"
                :value="settings.width"
                :min="1"
                :max="8192"
                :show-button="false"
                @update:value="size('width', $event)" /></label
            ><label
              >高度<NInputNumber
                :input-props="{ 'aria-label': '图片高度' }"
                :value="settings.height"
                :min="1"
                :max="8192"
                :show-button="false"
                @update:value="size('height', $event)"
            /></label>
          </div>
          <NCheckbox v-model:checked="locked">锁定宽高比例</NCheckbox>
          <NSelect
            placeholder="常用尺寸"
            :options="sizeOptions"
            @update:value="(v:string)=>patch({width:+v.split(',')[0],height:+v.split(',')[1]})"
          />
          <small>尺寸调整会缩放整张图片。改变比例时可先裁剪，避免拉伸。</small>
        </div>
      </NCollapseItem>
      <NCollapseItem title="色彩调节" name="color"
        ><template #header
          ><NIcon :component="ColorPaletteOutline" :size="18" /><span
            >色彩调节</span
          ></template
        >
        <div class="photo-section">
          <div v-for="item in colors" :key="item.key">
            <label
              >{{ item.label }}<span>{{ settings[item.key] }}</span></label
            ><NSlider
              :aria-label="item.label"
              :value="settings[item.key]"
              :min="-100"
              :max="100"
              @update:value="patch({ [item.key]: $event })"
            />
          </div>
          <NButton
            text
            @click="
              patch({
                brightness: 0,
                contrast: 0,
                saturation: 0,
                temperature: 0,
                tint: 0,
                clarity: 0,
              })
            "
            >重置调色</NButton
          >
        </div>
      </NCollapseItem>
      <NCollapseItem title="颜色叠加" name="overlay"
        ><template #header
          ><NIcon :component="LayersOutline" :size="18" /><span
            >颜色叠加</span
          ></template
        >
        <div class="photo-section">
          <label>叠加颜色</label
          ><NColorPicker
            :value="settings.overlay"
            :show-alpha="false"
            :modes="['hex']"
            :swatches="['#000000', '#ffffff', '#3264ff', '#ffb545', '#ec4899']"
            @update:value="patch({ overlay: $event })"
          /><label
            >叠加强度<span>{{ settings.overlayStrength }}%</span></label
          ><NSlider
            :value="settings.overlayStrength"
            @update:value="patch({ overlayStrength: $event })"
          />
        </div>
      </NCollapseItem>
      <NCollapseItem title="背景" name="background"
        ><template #header
          ><NIcon :component="ImageOutline" :size="18" /><span
            >背景</span
          ></template
        >
        <div class="photo-section photo-grid">
          <NButton @click="patch({ background: '' })">透明背景</NButton
          ><NButton @click="patch({ background: '#ffffff' })">白色背景</NButton
          ><small class="photo-wide">仅填充透明区域，不会移除原图背景。</small>
        </div>
      </NCollapseItem>
    </NCollapse>
    <div class="photo-section">
      <NButton
        block
        @click="
          emit('change', defaults(originalSize.width, originalSize.height))
        "
        >还原原图参数</NButton
      >
    </div>
    <div class="photo-panel-actions">
      <NButton type="primary" @click="emit('apply')">应用调整</NButton
      ><NButton @click="emit('cancel')">取消调整</NButton>
    </div>
  </div>
</template>
