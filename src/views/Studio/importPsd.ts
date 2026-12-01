/**
 * @file 协调 PSD Worker 解析、图片资源上传和画布创建，支持取消及进度反馈。
 */
import { blankContent, uploadImage } from './designDocument';
import type { PsdImportMode, PsdImportResult } from './psdImportTypes';

/**
 * 在 Worker 中解析不超过 50 MiB 的 PSD，再上传图层素材并组装画布文档。
 * @param mode 按图层导入或使用合成预览，兼容范围由解析 Worker 决定。
 * @param progress 页面阶段提示，不代表精确完成百分比。
 * @param signal 取消解析流程，不自动删除此前已经上传的素材。
 */
export async function importPsd(
  file: File,
  mode: PsdImportMode = 'layers',
  progress: (message: string) => void = () => {},
  signal?: AbortSignal,
) {
  if (!file.name.toLowerCase().endsWith('.psd') || file.size > 50 * 1024 * 1024)
    throw Error('请选择 50 MB 以内的 PSD 文件');
  if (signal?.aborted) throw Error('已取消导入');
  progress('正在解析 PSD…');
  const buffer = await file.arrayBuffer();
  if (signal?.aborted) throw Error('已取消导入');
  const result = await new Promise<PsdImportResult>((resolve, reject) => {
    const worker = new Worker(
      new URL('./psdImport.worker.ts', import.meta.url),
      { type: 'module' },
    );
    const timeout = setTimeout(
      () => finish(undefined, 'PSD 解析超时，请缩小文件或减少图层'),
      60_000,
    );
    /** 把取消信号交给统一结束流程，防止 Worker 继续占用资源。 */
    const abort = () => finish(undefined, '已取消导入');
    /** 结束 PSD 解析等待，清除超时、取消监听与 Worker，再完成或拒绝 Promise。 */
    function finish(value?: PsdImportResult, error?: string) {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', abort);
      worker.terminate();
      if (value) resolve(value);
      else reject(Error(error));
    }
    signal?.addEventListener('abort', abort, { once: true });
    worker.onmessage = (event) => {
      if (event.data.progress) progress(event.data.progress);
      else finish(event.data.result, event.data.error);
    };
    worker.onerror = () =>
      finish(
        undefined,
        'PSD 解析失败，请使用新版 Chrome 或 Edge，或检查文件是否损坏',
      );
    worker.postMessage({ buffer, mode }, [buffer]);
  });
  const content = blankContent(result.width, result.height);
  content.document.background = 'transparent';
  for (const [index, layer] of result.layers.entries()) {
    if (signal?.aborted) throw Error('已取消导入');
    progress(`正在上传图层 ${index + 1}/${result.layers.length}`);
    const asset = await uploadImage(
      new File(
        [layer.blob],
        `${layer.name.replace(/[\\/:*?"<>|]/g, '_')}.png`,
        { type: 'image/png' },
      ),
      signal,
    );
    content.document.objects.push({
      type: 'Image',
      version: content.engineVersion,
      assetId: asset.id,
      src: `asset:${asset.id}`,
      editorName: layer.name,
      editorId: crypto.randomUUID(),
      left: layer.left,
      top: layer.top,
      width: layer.width,
      height: layer.height,
      opacity: layer.opacity,
      visible: layer.visible,
      originX: 'left',
      originY: 'top',
      scaleX: 1,
      scaleY: 1,
    });
    if (result.layers.length === 1) content.coverAssetId = asset.id;
  }
  if (result.cover) {
    if (signal?.aborted) throw Error('已取消导入');
    progress('正在保存 PSD 封面…');
    const cover = await uploadImage(
      new File([result.cover], 'PSD封面.png', { type: 'image/png' }),
      signal,
    );
    content.coverAssetId = cover.id;
  }
  return {
    title: file.name.replace(/\.psd$/i, '').slice(0, 100) || 'PSD 设计',
    content,
  };
}
