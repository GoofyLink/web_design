/**
 * @file 首页示例卡片和场景元数据；真实模板内容由模板目录接口加载。
 */

/** 首页示例卡片展示模型，区别于后端真实模板的完整数据。 */
export interface DesignTemplate {
  id: number;
  title: string;
  headline: string;
  subtitle: string;
  theme: string;
  category: string;
  size: string;
  motif: string;
}

export const categories = [
  '全部分类',
  '小红书封面',
  '海报',
  '公众号首图',
  '商品主图',
  '邀请函',
];
export const templates: DesignTemplate[] = [
  {
    id: 1,
    title: '感恩有你 · 温暖主题海报',
    headline: '感恩\n每一份美好',
    subtitle: '把心意，藏进生活的小事里',
    theme: 'thanks',
    category: '海报',
    size: '1080 × 1440',
    motif: 'flower',
  },
  {
    id: 2,
    title: '今日大雪 · 冬日节气海报',
    headline: '大雪',
    subtitle: '冬有冬的来意 · 雪有雪的秘密',
    theme: 'snow',
    category: '海报',
    size: '1080 × 1440',
    motif: 'mountain',
  },
  {
    id: 3,
    title: '圣诞来信 · 节日活动邀请函',
    headline: '圣诞\n奇遇记',
    subtitle: '把惊喜，装进这个冬天',
    theme: 'christmas',
    category: '邀请函',
    size: '1080 × 1440',
    motif: 'tree',
  },
  {
    id: 4,
    title: '年终好物 · 电商促销主图',
    headline: '好物\n放肆购',
    subtitle: '年终礼遇 / 好价不等待',
    theme: 'sale',
    category: '商品主图',
    size: '1080 × 1080',
    motif: 'orb',
  },
  {
    id: 5,
    title: '爱与日常 · 小红书生活封面',
    headline: '把日子\n过成喜欢',
    subtitle: '收集生活里微小的幸福',
    theme: 'pink',
    category: '小红书封面',
    size: '1080 × 1440',
    motif: 'flower',
  },
  {
    id: 6,
    title: '一杯好咖啡 · 门店上新海报',
    headline: '来杯\n好咖啡',
    subtitle: '给忙碌的生活，一点留白',
    theme: 'coffee',
    category: '海报',
    size: '1080 × 1440',
    motif: 'cup',
  },
  {
    id: 7,
    title: '冬日小聚 · 冬至节气邀请函',
    headline: '冬至\n人间小团圆',
    subtitle: '日子暖暖，慢慢向前',
    theme: 'winter',
    category: '邀请函',
    size: '1080 × 1440',
    motif: 'sun',
  },
  {
    id: 8,
    title: '周末出逃 · 旅行生活封面',
    headline: '去山野\n找自己',
    subtitle: '周末计划 / 与自然见一面',
    theme: 'nature',
    category: '小红书封面',
    size: '1080 × 1440',
    motif: 'mountain',
  },
  {
    id: 9,
    title: '灵感不设限 · 品牌公众号首图',
    headline: '灵感\n不设限',
    subtitle: '让每一个想法，都被看见',
    theme: 'blue',
    category: '公众号首图',
    size: '1800 × 760',
    motif: 'orb',
  },
  {
    id: 10,
    title: '橙意满满 · 鲜果商品主图',
    headline: '鲜到\n心坎里',
    subtitle: '自然成熟 / 每一口都是阳光',
    theme: 'orange',
    category: '商品主图',
    size: '1080 × 1080',
    motif: 'sun',
  },
  {
    id: 11,
    title: '美好即将发生 · 活动邀请函',
    headline: '好事\n正在发生',
    subtitle: '相聚的每一刻，都值得纪念',
    theme: 'purple',
    category: '邀请函',
    size: '1080 × 1440',
    motif: 'flower',
  },
  {
    id: 12,
    title: '春日生活提案 · 公众号首图',
    headline: '一起\n慢慢生活',
    subtitle: '用心发现，日常的另一面',
    theme: 'lime',
    category: '公众号首图',
    size: '1800 × 760',
    motif: 'cup',
  },
];

export const topics = [
  { title: '感恩节，把心意画出来', ids: [1, 7, 1], tag: '节日灵感' },
  { title: '今日大雪，收藏冬日浪漫', ids: [2, 8, 2], tag: '二十四节气' },
  { title: '圣诞预热，好设计先出场', ids: [3, 5, 3], tag: '提前准备' },
  { title: '年终好物，氛围感拉满', ids: [4, 10, 4], tag: '营销上新' },
  { title: '小日常，也有大灵感', ids: [5, 11, 5], tag: '生活美学' },
  { title: '餐饮上新，让人一眼心动', ids: [6, 10, 6], tag: '门店经营' },
];
