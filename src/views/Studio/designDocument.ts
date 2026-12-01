/**
 * @file 定义 Go 后端画布契约，统一空白文档、图片上传和图片作品初始化。
 */
import { studioRequest } from './useStudioSession';
/** 服务端保存的画布文档；资源引用使用资产 ID，不持久化临时访问凭证。 */
export interface DesignContent {
  width: number;
  height: number;
  engine: string;
  engineVersion: string;
  schemaVersion: number;
  coverAssetId?: string;
  document: Record<string, any>;
}
/** 后端返回的作品及版本；更新必须携带该版本以检查并发冲突。 */
export interface SavedDesign {
  id: string;
  title: string;
  version: number;
  content: DesignContent;
}
/** 校验整数像素尺寸：单边不超过 8192，总像素不超过 4000 万；后端仍会复验。 */
export function checkSize(width: number, height: number) {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width > 8192 ||
    height > 8192 ||
    width * height > 40000000
  )
    throw new Error('宽高须为 1–8192 的整数，总像素不超过 4000 万');
}
/** 创建 schemaVersion=1 的白底空画布，宽高单位为像素。 */
export function blankContent(width: number, height: number): DesignContent {
  checkSize(width, height);
  return {
    width,
    height,
    engine: 'fabric',
    engineVersion: '6.7.1',
    schemaVersion: 1,
    document: { version: '6.7.1', background: '#ffffff', objects: [] },
  };
}
/**
 * 上传前解码检查图片尺寸，接受不超过 20 MiB 的 PNG/JPEG/WebP。
 * 返回资产 ID 和实际宽高；signal 取消上传请求，不代表回滚已完成的服务器存储。
 */
export async function uploadImage(file: File, signal?: AbortSignal) {
  if (
    !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
    file.size > 20 * 1024 * 1024
  )
    throw new Error('请选择 20 MB 以内的 PNG、JPG 或 WebP 图片');
  const bitmap = await createImageBitmap(file);
  const width = bitmap.width,
    height = bitmap.height;
  bitmap.close();
  checkSize(width, height);
  const body = new FormData();
  body.append('file', file);
  body.append('kind', 'image');
  const asset = await studioRequest<{ id: string }>('/assets', {
    method: 'POST',
    body,
    signal,
  });
  return { id: asset.id, width, height };
}
/** 上传图片并构建原尺寸画布，同一资产用于初始图片图层与封面。 */
export async function imageContent(file: File) {
  const asset = await uploadImage(file);
  const content = blankContent(asset.width, asset.height);
  content.coverAssetId = asset.id;
  content.document.objects = [
    {
      type: 'Image',
      version: '6.7.1',
      assetId: asset.id,
      src: `asset:${asset.id}`,
      left: 0,
      top: 0,
      width: asset.width,
      height: asset.height,
      scaleX: 1,
      scaleY: 1,
      originX: 'left',
      originY: 'top',
    },
  ];
  return content;
}
/**
 * 创建作品。同一次提交重试应复用 key，修改提交内容后须使用新 key，
 * 否则服务端会将同一幂等键对应不同请求内容判为冲突。
 */
export async function createDesign(
  title: string,
  content: DesignContent,
  key: string,
) {
  return studioRequest<{ id: string; version: number }>('/designs', {
    method: 'POST',
    headers: { 'Idempotency-Key': key },
    body: JSON.stringify({ title, content }),
  });
}
/**
 * 读取本站导出的 JSON，仅进行格式和尺寸初检，不信任文件中的资源引用。
 * 资源仍须由服务端校验当前用户访问权，不支持把本地文件中的任意 URL 作为素材。
 */
export async function readLocalDesign(
  file: File,
): Promise<{ title: string; content: DesignContent }> {
  if (!file.name.toLowerCase().endsWith('.json') || file.size > 5 * 1024 * 1024)
    throw new Error('请选择本站导出的设计 JSON 文件，最大 5 MB');
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error('设计文件不是有效的 JSON');
  }
  if (
    data?.format !== 'huizuo-design' ||
    data?.version !== 1 ||
    !data?.content?.document ||
    !Array.isArray(data.content.document.objects)
  )
    throw new Error('不是本站支持的设计文件，请使用“保存到本地”导出的文件');
  checkSize(data.content.width, data.content.height);
  return {
    title: String(data.title || '本地设计').slice(0, 100),
    content: data.content,
  };
}
