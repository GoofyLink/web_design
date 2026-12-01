/**
 * @file 定义单图编辑参数、默认值和预设布局，供面板与渲染 Worker 共享。
 */

/** 可保存的单图调整参数，裁剪、颜色、旋转和排版统一用于预览与最终渲染。 */
export interface PhotoSettings {
  width: number;
  height: number;
  crop: { x: number; y: number; w: number; h: number };
  angle: number;
  flipX: boolean;
  flipY: boolean;
  brightness: number;
  contrast: number;
  saturation: number;
  temperature: number;
  tint: number;
  clarity: number;
  filter: string;
  strength: number;
  overlay: string;
  overlayStrength: number;
  background: string;
  layout: string;
}
/** 根据原图像素尺寸生成独立的默认参数，避免多个作品共享可变设置。 */
export const defaults = (width: number, height: number): PhotoSettings => ({
  width,
  height,
  crop: { x: 0, y: 0, w: 1, h: 1 },
  angle: 0,
  flipX: false,
  flipY: false,
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  tint: 0,
  clarity: 0,
  filter: 'original',
  strength: 100,
  overlay: '#000000',
  overlayStrength: 0,
  background: '',
  layout: 'full',
});
export const filters = [
  {
    id: 'original',
    name: '原图',
    category: '基础',
    saturation: 0,
    contrast: 0,
    brightness: 0,
    temperature: 0,
    tint: 0,
  },
  {
    id: 'fresh',
    name: '清新',
    category: '基础',
    saturation: 16,
    contrast: -8,
    brightness: 8,
    temperature: -8,
    tint: 0,
  },
  {
    id: 'vivid',
    name: '鲜明',
    category: '基础',
    saturation: 35,
    contrast: 18,
    brightness: 2,
    temperature: 0,
    tint: 0,
  },
  {
    id: 'soft',
    name: '柔和',
    category: '人像',
    saturation: -12,
    contrast: -16,
    brightness: 12,
    temperature: 6,
    tint: 3,
  },
  {
    id: 'peach',
    name: '蜜桃',
    category: '人像',
    saturation: 8,
    contrast: -8,
    brightness: 8,
    temperature: 18,
    tint: 12,
  },
  {
    id: 'warm',
    name: '暖阳',
    category: '人像',
    saturation: 10,
    contrast: 6,
    brightness: 5,
    temperature: 32,
    tint: 0,
  },
  {
    id: 'film',
    name: '胶片',
    category: '胶片',
    saturation: -24,
    contrast: -12,
    brightness: 3,
    temperature: 22,
    tint: -12,
  },
  {
    id: 'cinema',
    name: '电影',
    category: '胶片',
    saturation: -18,
    contrast: 28,
    brightness: -6,
    temperature: -20,
    tint: -10,
  },
  {
    id: 'retro',
    name: '复古',
    category: '胶片',
    saturation: -45,
    contrast: 8,
    brightness: 0,
    temperature: 38,
    tint: 8,
  },
  {
    id: 'mono',
    name: '黑白',
    category: '黑白',
    saturation: -100,
    contrast: 12,
    brightness: 0,
    temperature: 0,
    tint: 0,
  },
  {
    id: 'silver',
    name: '银盐',
    category: '黑白',
    saturation: -100,
    contrast: 35,
    brightness: -4,
    temperature: 0,
    tint: 0,
  },
  {
    id: 'matte',
    name: '雾灰',
    category: '黑白',
    saturation: -100,
    contrast: -25,
    brightness: 8,
    temperature: 0,
    tint: 0,
  },
];
export const layouts = [
  { id: 'full', name: '原图排版', color: '#ffffff', title: '' },
  { id: 'polaroid', name: '留白纪念', color: '#ffffff', title: '记录这一刻' },
  { id: 'magazine', name: '杂志封面', color: '#182236', title: '生活的另一面' },
  { id: 'card', name: '品牌卡片', color: '#eff3f9', title: '让美好发生' },
  {
    id: 'warm-card',
    name: '暖色日记',
    color: '#f5eadb',
    title: '日常里的小美好',
  },
];
/** 返回排版中的图片区域（像素）；预览与最终导出共用，避免两者留白比例不同。 */
export function photoBox(s: PhotoSettings) {
  const w = s.width,
    h = s.height;
  if (s.layout === 'polaroid')
    return { x: w * 0.06, y: h * 0.05, w: w * 0.88, h: h * 0.75 };
  if (s.layout === 'card' || s.layout === 'warm-card')
    return { x: w * 0.06, y: h * 0.06, w: w * 0.88, h: h * 0.65 };
  return { x: 0, y: 0, w, h };
}
