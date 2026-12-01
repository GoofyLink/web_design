/**
 * @file 解析 PSD 图层并导出可导入位图，限制尺寸及内存规模，结果传回主线程上传。
 */
import {
  readPsd,
  getLayerImageData,
  getCompositeImageData,
  initializeCanvas,
  type Layer,
  type PixelData,
} from 'ag-psd';
import type {
  PsdImportMode,
  PsdImportResult,
  PsdBitmapLayer,
} from './psdImportTypes';

const MAX_PIXELS = 40_000_000;
initializeCanvas(
  () => {
    throw Error('PSD 解析需要像素数据模式');
  },
  (width, height) => new ImageData(width, height),
);
/** 限制 PSD 画布和图层边长及总像素，避免解码或生成超大中间图。 */
function dimensions(width: number, height: number) {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width > 8192 ||
    height > 8192 ||
    width * height > MAX_PIXELS
  )
    throw Error('PSD 画布或图层尺寸超限：宽高最大 8192，总像素最大 4000 万');
}
/** 把 PSD 像素数据转成 PNG，缺少兼容预览或超出单资源限制时明确报错。 */
async function png(pixels: PixelData | undefined): Promise<Blob> {
  if (!pixels)
    throw Error(
      'PSD 没有可用的像素预览，请在 Photoshop 中启用“最大兼容性”后重新保存',
    );
  dimensions(pixels.width, pixels.height);
  // This project's TS DOM library predates OffscreenCanvas.convertToBlob.
  const canvas = new OffscreenCanvas(
    pixels.width,
    pixels.height,
  ) as OffscreenCanvas & {
    convertToBlob(options: { type: string }): Promise<Blob>;
  };
  const context = canvas.getContext(
    '2d',
  ) as OffscreenCanvasRenderingContext2D | null;
  if (!context)
    throw Error('浏览器无法创建图片画布，请使用新版 Chrome 或 Edge');
  context.putImageData(
    new ImageData(
      new Uint8ClampedArray(pixels.data),
      pixels.width,
      pixels.height,
    ),
    0,
    0,
  );
  const blob = await canvas.convertToBlob({ type: 'image/png' });
  canvas.width = canvas.height = 1;
  if (blob.size > 20 * 1024 * 1024)
    throw Error('PSD 转换后的单个图层超过 20 MB，请缩小文件后重试');
  return blob;
}

self.onmessage = async (
  event: MessageEvent<{ buffer: ArrayBuffer; mode: PsdImportMode }>,
) => {
  try {
    const { buffer, mode } = event.data;
    if (buffer.byteLength < 26 || buffer.byteLength > 50 * 1024 * 1024)
      throw Error('请选择 50 MB 以内的有效 PSD 文件');
    const header = new DataView(buffer);
    if (header.getUint32(0) !== 0x38425053 || header.getUint16(4) !== 1)
      throw Error('文件不是 PSD 格式，暂不支持 PSB');
    if (header.getUint16(22) !== 8 || header.getUint16(24) !== 3)
      throw Error('目前支持 RGB、8 位 PSD，请在 Photoshop 中转换后保存');
    dimensions(header.getUint32(18), header.getUint32(14));
    // Decode structure first; validate each bitmap before allocating its pixels.
    const psd = readPsd(buffer, {
      useRawData: true,
      useRawThumbnail: true,
      skipThumbnail: true,
      skipLinkedFilesData: true,
      imageResourcesWhitelist: [],
      totalMemoryLimit: 256 * 1024 * 1024,
    });
    const result: PsdImportResult = {
      width: psd.width,
      height: psd.height,
      layers: [],
    };
    if (mode === 'composite' || !psd.children?.length) {
      result.layers.push({
        name: 'PSD 合成图片',
        left: 0,
        top: 0,
        width: psd.width,
        height: psd.height,
        opacity: 1,
        visible: true,
        blob: await png(getCompositeImageData(psd)),
      });
    } else {
      const records: {
        layer: Layer;
        visible: boolean;
        name: string;
        width: number;
        height: number;
      }[] = [];
      let count = 0,
        pixels = 0;
      /** 按画布堆叠顺序递归图层；限制数量和深度，不支持的混合效果要求使用合成模式。 */
      function visit(
        children: Layer[],
        visible = true,
        prefix = '',
        depth = 0,
      ) {
        if (depth > 16) throw Error('PSD 图层分组超过 16 层，请简化后重试');
        for (const layer of [...children].reverse()) {
          if (++count > 100)
            throw Error(
              '保留图层模式最多支持 100 个图层（含分组），请改用合成图片模式',
            );
          const name = (prefix + (layer.name || '未命名图层')).slice(0, 100);
          if (
            layer.mask ||
            layer.realMask ||
            layer.vectorMask ||
            layer.effects ||
            layer.clipping ||
            layer.adjustment ||
            (layer.fillOpacity !== undefined && layer.fillOpacity !== 1) ||
            (layer.blendMode &&
              !['normal', 'pass through'].includes(layer.blendMode))
          )
            throw Error(
              `“${name}”包含蒙版、效果或混合设置。请改用“合成图片”以保留外观，或先在 Photoshop 中栅格化效果`,
            );
          if (layer.children) {
            if (layer.opacity !== undefined && layer.opacity !== 1)
              throw Error('PSD 分组包含不透明度设置，请改用“合成图片”模式');
            visit(
              layer.children,
              visible && !layer.hidden,
              name + ' / ',
              depth + 1,
            );
          } else {
            const width = (layer.right || 0) - (layer.left || 0),
              height = (layer.bottom || 0) - (layer.top || 0);
            if (!width && !height && !layer.text) continue;
            dimensions(width, height);
            pixels += width * height;
            if (pixels > 50_000_000)
              throw Error('PSD 图层累计像素超过 5000 万，请改用合成图片模式');
            records.push({
              layer,
              name,
              width,
              height,
              visible: visible && !layer.hidden,
            });
          }
        }
      }
      visit(psd.children);
      for (const record of records) {
        const { layer, name, width, height, visible } = record;
        const item: PsdBitmapLayer = {
          name,
          width,
          height,
          visible,
          left: layer.left || 0,
          top: layer.top || 0,
          opacity: layer.opacity ?? 1,
          blob: await png(getLayerImageData(layer)),
        };
        result.layers.push(item);
        self.postMessage({
          progress: `解析图层 ${result.layers.length}/${records.length}`,
        });
      }
      if (!result.layers.length)
        throw Error('PSD 中没有可导入的图层，请尝试合成图片模式');
    }
    if (result.layers.length > 1) {
      const scale = Math.min(1, 512 / Math.max(result.width, result.height));
      const canvas = new OffscreenCanvas(
        Math.max(1, Math.round(result.width * scale)),
        Math.max(1, Math.round(result.height * scale)),
      ) as OffscreenCanvas & {
        convertToBlob(options: { type: string }): Promise<Blob>;
      };
      const context = canvas.getContext(
        '2d',
      ) as OffscreenCanvasRenderingContext2D | null;
      if (!context) throw Error('无法生成 PSD 封面');
      for (const layer of result.layers) {
        if (!layer.visible) continue;
        const bitmap = await createImageBitmap(layer.blob);
        context.globalAlpha = layer.opacity;
        context.drawImage(
          bitmap,
          layer.left * scale,
          layer.top * scale,
          layer.width * scale,
          layer.height * scale,
        );
        bitmap.close();
      }
      result.cover = await canvas.convertToBlob({ type: 'image/png' });
    }
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({
      error:
        error instanceof Error
          ? error.message
          : 'PSD 解析失败，请检查文件是否完整',
    });
  }
};
