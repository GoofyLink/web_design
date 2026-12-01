/**
 * @file 根据描述和参考图生成确定性的本地排版；输出可编辑图层，不调用 AI 模型。
 */

/** 本地排版输入，包含画布尺寸、描述及可选参考图片资源。 */
export interface LocalLayoutRequest {
  prompt: string;
  layout: 'poster' | 'card' | 'detail';
  palette: 'auto' | 'blue' | 'warm' | 'dark';
}
/**
 * 根据固定版式和关键词生成可编辑的文字、矩形节点，不调用 AI 模型。
 * 引号内的内容优先作为标题；未指定配色时按有限关键词选择色板。
 * width/height 为画布像素尺寸；返回节点坐标由相对布局换算而来。
 */
export function localLayout(
  request: LocalLayoutRequest,
  width: number,
  height: number,
) {
  const prompt = request.prompt.trim();
  if (!prompt) throw new Error('请描述画布内容');
  const palette =
    request.palette === 'auto'
      ? /黑|深色|科技/.test(prompt)
        ? 'dark'
        : /暖|橙|秋|美食/.test(prompt)
        ? 'warm'
        : 'blue'
      : request.palette;
  const colors = {
    blue: ['#eff4ff', '#225be8', '#182945'],
    warm: ['#fff4e6', '#d26932', '#502c22'],
    dark: ['#152438', '#74d9d1', '#ffffff'],
  }[palette];
  const title =
    (
      prompt.match(/[“「"]([^”」"]+)[”」"]/)?.[1] ||
      prompt
        .replace(/^(请|帮我|做一个|生成|设计|一张|一个|海报|卡片|关于)+/g, '')
        .split(/[，。\n]/)[0]
    )
      .trim()
      .slice(0, 36) || '我的创意画布';
  const detail = prompt
    .replace(/[“「"][^”」"]+[”」"]/, '')
    .trim()
    .slice(0, 220);
  const objects: Record<string, any>[] = [];
  /** 生成布局矩形节点，使用作品坐标而非屏幕坐标。 */
  const rect = (x: number, y: number, w: number, h: number, fill: string) =>
    objects.push({
      type: 'Rect',
      left: x * width,
      top: y * height,
      width: w * width,
      height: h * height,
      fill,
      strokeWidth: 0,
    });
  /** 生成可继续编辑的文本节点，本地排版结果保留图层结构。 */
  const text = (
    value: string,
    x: number,
    y: number,
    w: number,
    size: number,
    fill: string,
    bold = false,
  ) =>
    objects.push({
      type: 'Textbox',
      text: value,
      left: x * width,
      top: y * height,
      width: w * width,
      fontFamily: 'sans-serif',
      fontSize: Math.max(12, Math.round(width * size)),
      fill,
      fontWeight: bold ? 'bold' : 'normal',
      lineHeight: 1.25,
    });
  rect(0, 0, 1, 1, colors[0]);
  let imageBox = { x: 0.08, y: 0.36, w: 0.84, h: 0.4 };
  if (request.layout === 'card') {
    rect(0.04, 0.06, 0.92, 0.88, palette === 'dark' ? '#20374f' : '#ffffff');
    rect(0.08, 0.14, 0.05, 0.01, colors[1]);
    text(title, 0.08, 0.2, 0.43, 0.055, colors[2], true);
    text(detail, 0.08, 0.53, 0.39, 0.022, colors[2]);
    imageBox = { x: 0.55, y: 0.18, w: 0.37, h: 0.64 };
  } else if (request.layout === 'detail') {
    rect(0, 0, 1, 0.28, colors[1]);
    text(title, 0.08, 0.08, 0.84, 0.065, '#ffffff', true);
    imageBox = { x: 0.08, y: 0.33, w: 0.84, h: 0.36 };
    text('设计说明', 0.08, 0.75, 0.84, 0.035, colors[2], true);
    text(detail, 0.08, 0.82, 0.84, 0.022, colors[2]);
  } else {
    rect(0.08, 0.08, 0.06, 0.008, colors[1]);
    text(title, 0.08, 0.13, 0.84, 0.075, colors[2], true);
    text(detail, 0.08, 0.82, 0.84, 0.025, colors[2]);
  }
  return { objects, imageBox, accent: colors[1], title };
}
