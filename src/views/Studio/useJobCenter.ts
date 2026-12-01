/**
 * @file 分页读取任务、查看执行详情和下载结果，处理任务操作后的列表刷新。
 */
import { onMounted, shallowRef } from 'vue';
import {
  studioDownload,
  studioRequest,
  useStudioSession,
} from './useStudioSession';
/** 任务列表与详情模型，状态和额度由服务端维护。 */
export interface StudioJob {
  id: string;
  kind: string;
  status: string;
  units: number;
  attempts: number;
  errorCode: string;
  completedItems: number;
  totalItems: number;
  createdAt: string;
  results?: { id: string; name: string }[];
}
export const jobLabels: Record<string, string> = {
  queued: '排队中',
  running: '执行中',
  succeeded: '已完成',
  failed: '失败',
  cancelled: '已取消',
};
/** 查询用户任务及结果，取消/重试的合法状态与额度结算以服务端为准。 */
export function useJobCenter() {
  const session = useStudioSession();
  const rows = shallowRef<StudioJob[]>([]),
    detail = shallowRef<StudioJob>();
  const page = shallowRef(1),
    total = shallowRef(0),
    status = shallowRef('');
  const busy = shallowRef(false),
    error = shallowRef(''),
    notice = shallowRef('');
  let sequence = 0;
  /** 分页读取任务列表，避免旧请求写回新的筛选结果。 */
  async function load() {
    const current = ++sequence;
    busy.value = true;
    error.value = '';
    try {
      await session.init();
      if (!session.user.value) {
        rows.value = [];
        total.value = 0;
        return;
      }
      const data = await studioRequest<{ items: StudioJob[]; total: number }>(
        `/jobs?page=${page.value}&pageSize=12&status=${encodeURIComponent(
          status.value,
        )}`,
      );
      if (current !== sequence) return;
      rows.value = data.items;
      total.value = data.total;
      if (!rows.value.length && page.value > 1) {
        page.value--;
        await load();
      }
    } catch (e) {
      if (current === sequence) error.value = (e as Error).message;
    } finally {
      if (current === sequence) busy.value = false;
    }
  }
  /** 读取单个任务详情，展示状态、错误及可访问的结果资源。 */
  async function inspect(id: string) {
    if (busy.value) return;
    busy.value = true;
    error.value = '';
    try {
      detail.value = await studioRequest<StudioJob>('/jobs/' + id);
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  /** 执行取消、重试或删除任务，并刷新列表及当前详情。 */
  async function act(job: StudioJob, action: 'cancel' | 'retry' | 'delete') {
    if (busy.value || (action === 'retry' && job.kind === 'ai-image')) return;
    const prompt =
      action === 'delete'
        ? '删除任务记录？已生成的图片仍保留在素材库。'
        : action === 'retry'
        ? '重新执行批量导出？这会重新预留任务额度并调用已配置的渲染服务。'
        : '取消这个任务？';
    if (!window.confirm(prompt)) return;
    busy.value = true;
    error.value = '';
    notice.value = '';
    try {
      await studioRequest(
        '/jobs/' + job.id + (action === 'delete' ? '' : '/' + action),
        { method: action === 'delete' ? 'DELETE' : 'POST' },
      );
      detail.value = undefined;
      notice.value = '任务已更新';
      await load();
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  /** 下载当前用户有权读取的任务结果，响应错误不作为文件保存。 */
  async function download(job: StudioJob) {
    if (busy.value || job.kind !== 'batch-export' || job.status !== 'succeeded')
      return;
    busy.value = true;
    error.value = '';
    notice.value = '';
    try {
      const blob = await studioDownload('/jobs/' + job.id + '/download');
      const url = URL.createObjectURL(blob),
        anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'design-job-' + job.id + '.zip';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      notice.value = '已开始下载，请查看浏览器下载列表';
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      busy.value = false;
    }
  }
  /** 切换任务状态筛选并重新加载列表。 */
  function filter() {
    page.value = 1;
    void load();
  }
  /** 切换任务页码并加载对应数据。 */
  function paginate(next: number) {
    page.value = next;
    void load();
  }
  onMounted(load);
  return {
    user: session.user,
    rows,
    detail,
    page,
    total,
    status,
    busy,
    error,
    notice,
    load,
    inspect,
    act,
    download,
    filter,
    paginate,
  };
}
