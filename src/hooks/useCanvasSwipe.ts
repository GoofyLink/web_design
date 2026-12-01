/**
 * @file 将指针按下、移动和结束转换为画布拖动状态与位移。
 */
import { tryOnScopeDispose } from '@vueuse/shared';
import { reactive, ref, computed } from 'vue';
import { useCanvasEvent } from './useCanvasEvent';
import type { TPointerEventInfo, TPointerEvent, Point } from 'fabric';

/** 补充触摸事件字段的本地包装，不改变浏览器原生 TouchEvent 实现。 */
class TouchEvent extends UIEvent {
  public touches: any;
  public targetTouches: any;
  public changedTouches: any;
  constructor(name: any, initDict: any) {
    super(name, initDict);
    this.touches = initDict.touches;
    this.targetTouches = initDict.targetTouches;
    this.changedTouches = initDict.changedTouches;
  }
}

/** 画布拖动开始、过程和结束回调，载荷沿用 Fabric 指针事件。 */
export interface UseSwipeOptions {
  onSwipeStart?: (e: TPointerEventInfo<TPointerEvent>) => void;
  onSwipe?: (e: TPointerEventInfo<TPointerEvent>) => void;
  onSwipeEnd?: (e: TPointerEventInfo<TPointerEvent>) => void;
}

/** 跟踪画布指针起止位置并调用拖动回调，事件订阅随作用域释放。 */
export default (options: UseSwipeOptions = {}) => {
  const { onSwipe, onSwipeEnd, onSwipeStart } = options;

  const coordsStart = reactive({ x: 0, y: 0 });
  const coordsEnd = reactive({ x: 0, y: 0 });

  const isSwiping = ref(false);
  const isPointerDown = ref(false);

  const diffX = computed(() => coordsEnd.x - coordsStart.x);
  const diffY = computed(() => coordsEnd.y - coordsStart.y);

  const updateCoordsStart = (point: Point) => {
    coordsStart.x = point.x;
    coordsStart.y = point.y;
  };

  const updateCoordsEnd = (point: Point) => {
    coordsEnd.x = point.x;
    coordsEnd.y = point.y;
  };

  const mouseDown = (e: TPointerEventInfo<TPointerEvent>) => {
    if (e.e instanceof TouchEvent && e.e.touches.length !== 1) return;
    isPointerDown.value = true;
    updateCoordsStart(e.viewportPoint);
    updateCoordsEnd(e.viewportPoint);
    onSwipeStart?.(e);
  };
  const mouseMove = (e: TPointerEventInfo<TPointerEvent>) => {
    if (!isPointerDown.value) return;
    if (e.e instanceof TouchEvent && e.e.touches.length !== 1) return;
    updateCoordsEnd(e.viewportPoint);
    isSwiping.value = true;
    onSwipe?.(e);
  };
  const mouseUp = (e: TPointerEventInfo<TPointerEvent>) => {
    if (isSwiping.value) onSwipeEnd?.(e);
    isPointerDown.value = false;
    isSwiping.value = false;
  };

  const stop = useCanvasEvent({
    'mouse:down': mouseDown,
    'mouse:move': mouseMove,
    'mouse:up': mouseUp,
  });

  tryOnScopeDispose(stop);

  return {
    isSwiping,
    coordsStart,
    coordsEnd,
    lengthX: diffX,
    lengthY: diffY,
    stop,
  };
};
