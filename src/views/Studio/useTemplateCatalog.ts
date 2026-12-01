/**
 * @file 加载模板分类及专题，处理登录后收藏、使用模板和并发请求的旧响应隔离。
 */
import { onMounted, ref, shallowRef, watch } from 'vue';
import { useRouter } from 'vue-router';
import { studioRequest, useStudioSession } from './useStudioSession';
/** 前台模板摘要，不包含后台草稿和可编辑文档。 */
export interface PublicTemplate {
  id: string;
  title: string;
  categoryId?: string;
  tags?: string[];
  width?: number;
  height?: number;
  cover: string;
}
/** 服务端公开模板分类的标识与名称。 */
export interface CatalogCategory {
  id: string;
  name: string;
}
/** 运营专题摘要及可展示的模板列表。 */
export interface CatalogTopic {
  id: string;
  title: string;
  description: string;
  templates?: PublicTemplate[];
}
/** 模板搜索与专题浏览；收藏、套用模板等写入操作在登录后继续执行。 */
export function useTemplateCatalog(props: { category: string; query: string }) {
  const router = useRouter(),
    session = useStudioSession();
  const categories = ref<CatalogCategory[]>([]),
    topics = ref<CatalogTopic[]>([]),
    items = ref<PublicTemplate[]>([]),
    detail = shallowRef<PublicTemplate>(),
    topic = shallowRef<CatalogTopic>();
  const page = shallowRef(1),
    total = shallowRef(0),
    sort = shallowRef('latest'),
    ratio = shallowRef(''),
    busy = shallowRef(false),
    acting = shallowRef(false),
    error = shallowRef(''),
    notice = shallowRef(''),
    login = shallowRef(false);
  let generation = 0,
    pending: (() => Promise<void>) | undefined;
  const keys = new Map<string, string>();
  let topicGeneration = 0;
  /** 补齐专题模板卡片，仅把最新一轮详情请求写回列表。 */
  async function hydrateTopics(values: CatalogTopic[]) {
    const current = ++topicGeneration;
    topics.value = values;
    const cards = await Promise.all(
      values.map(async (item) => {
        try {
          const result = await studioRequest<CatalogTopic>(
            '/topics/' + item.id,
          );
          return { ...item, templates: result.templates || [] };
        } catch {
          return item;
        }
      }),
    );
    if (current === topicGeneration) topics.value = cards;
  }
  const topicsPage = shallowRef(1),
    topicsTotal = shallowRef(0),
    topicsSlot = shallowRef('');
  /** 按展示位置分页加载专题，并异步补齐各专题模板摘要。 */
  async function browseTopics(reset = false) {
    if (reset) topicsPage.value = 1;
    error.value = '';
    try {
      const result = await studioRequest<{
        items: CatalogTopic[];
        total: number;
      }>(
        '/topics?' +
          new URLSearchParams({
            page: String(topicsPage.value),
            pageSize: '12',
            slot: topicsSlot.value,
          }),
      );
      void hydrateTopics(result.items);
      topicsTotal.value = result.total;
    } catch (e) {
      error.value = (e as Error).message;
    }
  }
  /** 按筛选条件或当前专题查询模板，通过请求序号防止旧响应覆盖新列表。 */
  async function load() {
    const current = ++generation;
    busy.value = true;
    error.value = '';
    try {
      if (topic.value) {
        const result = await studioRequest<CatalogTopic>(
          '/topics/' + topic.value.id,
        );
        if (current === generation) {
          topic.value = result;
          items.value = result.templates || [];
          total.value = items.value.length;
        }
        return;
      }
      const categoryId =
        categories.value.find((c) => c.name === props.category)?.id || '';
      const params = new URLSearchParams({
        page: String(page.value),
        pageSize: '24',
        keyword: props.query,
        categoryId,
        sort: sort.value,
        ratio: ratio.value,
      });
      const result = await studioRequest<{
        items: PublicTemplate[];
        total: number;
      }>('/templates?' + params);
      if (current === generation) {
        items.value = result.items;
        total.value = result.total;
      }
    } catch (e) {
      if (current === generation) error.value = (e as Error).message;
    } finally {
      if (current === generation) busy.value = false;
    }
  }
  /** 读取所选模板的公开详情并打开预览状态。 */
  async function preview(item: PublicTemplate) {
    if (acting.value) return;
    error.value = '';
    notice.value = '';
    acting.value = true;
    try {
      detail.value = await studioRequest<PublicTemplate>(
        '/templates/' + item.id,
      );
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      acting.value = false;
    }
  }
  /** 在执行收藏或创建前恢复会话；未登录时暂存操作，等待登录成功继续。 */
  async function authorized(action: () => Promise<void>) {
    if (acting.value) return;
    acting.value = true;
    error.value = '';
    try {
      await session.init();
      if (!session.user.value) {
        pending = action;
        login.value = true;
        return;
      }
      await action();
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      acting.value = false;
    }
  }
  /** 使用当前详情模板创建可编辑的个人作品。 */
  async function useTemplate() {
    const item = detail.value;
    if (item) await editTemplate(item);
  }
  /** 以稳定幂等键提交模板使用请求，成功后进入新作品编辑页。 */
  async function editTemplate(item: PublicTemplate) {
    if (acting.value) return;
    notice.value = '';
    await authorized(async () => {
      acting.value = true;
      error.value = '';
      try {
        let key = keys.get(item.id);
        if (!key) {
          key = crypto.randomUUID();
          keys.set(item.id, key);
        }
        const result = await studioRequest<{ id: string }>(
          '/templates/' + item.id + '/use',
          {
            method: 'POST',
            headers: { 'Idempotency-Key': key },
            body: JSON.stringify({ title: item.title }),
          },
        );
        await router.push('/design/' + result.id);
      } catch (e) {
        error.value = (e as Error).message;
      } finally {
        acting.value = false;
      }
    });
  }
  /** 在登录后添加或移除模板收藏，由服务端检查模板可见性。 */
  async function favorite(add: boolean) {
    const item = detail.value;
    if (!item || acting.value) return;
    await authorized(async () => {
      acting.value = true;
      error.value = '';
      try {
        await studioRequest('/favorites/' + item.id, {
          method: add ? 'PUT' : 'DELETE',
        });
        notice.value = add ? '已加入我的收藏' : '已取消收藏';
      } catch (e) {
        error.value = (e as Error).message;
      } finally {
        acting.value = false;
      }
    });
  }
  /** 关闭登录弹层并恢复之前暂存的操作。 */
  async function loggedIn() {
    login.value = false;
    const action = pending;
    pending = undefined;
    if (action) await authorized(action);
  }
  /** 关闭登录弹层并清除待执行动作，避免下次登录误触旧操作。 */
  function cancelLogin() {
    login.value = false;
    pending = undefined;
  }
  /** 切换专题并重置模板页码，再加载对应内容。 */
  function chooseTopic(value?: CatalogTopic) {
    topic.value = value;
    page.value = 1;
    void load();
  }
  watch(
    () => [props.category, props.query, sort.value, ratio.value],
    () => {
      topic.value = undefined;
      if (page.value !== 1) page.value = 1;
      else void load();
    },
  );
  watch(page, () => void load());
  onMounted(async () => {
    busy.value = true;
    try {
      const home = await studioRequest<{
        categories: CatalogCategory[];
        topics: { items: CatalogTopic[] };
      }>('/home');
      categories.value = home.categories;
      void hydrateTopics(home.topics.items);
      await load();
    } catch (e) {
      error.value = (e as Error).message;
      busy.value = false;
    }
  });
  return {
    topicsPage,
    topicsTotal,
    topicsSlot,
    browseTopics,
    categories,
    topics,
    items,
    detail,
    topic,
    page,
    total,
    sort,
    ratio,
    busy,
    acting,
    error,
    notice,
    login,
    load,
    preview,
    useTemplate,
    editTemplate,
    cancelLogin,
    favorite,
    loggedIn,
    chooseTopic,
  };
}
