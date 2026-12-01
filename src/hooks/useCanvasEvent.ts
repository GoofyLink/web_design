/**
 * @file 为 Fabric 画布事件提供作用域内注册与自动解绑能力。
 */
import type { Fn } from '@vueuse/shared';
import { tryOnScopeDispose } from '@vueuse/shared';
import { CanvasEvents, ObjectEvents } from 'fabric';
import useCanvas from '@/views/Canvas/useCanvas';

/** 画布事件处理器的类型约束，事件载荷由事件名推导。 */
type TEventCallback<T = any> = (options: T) => any;
/** 合并画布与对象事件名称，供统一订阅接口使用。 */
type IEvent = CanvasEvents & ObjectEvents;

/** 订阅 Fabric 事件并返回主动解绑函数；Vue 作用域销毁时也会自动解绑。 */
export function useCanvasEvent<K extends keyof IEvent, E extends IEvent[K]>(
  eventName: K,
  handler: TEventCallback<E>,
): Fn;

/** 订阅 Fabric 事件并返回主动解绑函数；Vue 作用域销毁时也会自动解绑。 */
export function useCanvasEvent<K extends keyof IEvent, E extends IEvent[K]>(
  handlers: Record<K, TEventCallback<E>>,
): Fn;

/** 订阅 Fabric 事件并返回主动解绑函数；Vue 作用域销毁时也会自动解绑。 */
export function useCanvasEvent(eventName: any, handler?: any) {
  const [canvas] = useCanvas();

  canvas.on(eventName, handler);

  /** 移除本次注册的事件处理器，防止组件退出后继续响应画布事件。 */
  const stop = () => {
    canvas.off(eventName, handler);
  };

  tryOnScopeDispose(stop);

  return stop;
}
