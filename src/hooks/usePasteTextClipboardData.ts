/**
 * @file 识别剪贴板模板或元素结构，必要时按普通文字插入旧编辑器。
 */
import { pasteCustomClipboardString } from '@/utils/clipboard';
import useHandleCreate from '@/hooks/useHandleCreate';
import useAddTemplateElement from '@/hooks/useAddTemplateElement';

/** 限制本次粘贴只处理页面或元素，避免目标区域接收错误结构。 */
interface PasteTextClipboardDataOptions {
  onlySlide?: boolean;
  onlyElements?: boolean;
}

/** 返回统一粘贴入口，区分旧版模板、元素结构及普通文字。 */
export default () => {
  const { createTextElement } = useHandleCreate();
  const { addElementsFromData, addTemplatesFromData } = useAddTemplateElement();

  /**
   * 解析剪贴板内容，根据解析结果选择合适的粘贴方式
   * @param text 剪贴板内容
   * @param options 配置项：onlySlide -- 仅处理页面粘贴；onlyElements -- 仅处理元素粘贴；
   */
  const pasteTextClipboardData = (
    text: string,
    options?: PasteTextClipboardDataOptions,
  ) => {
    const onlySlide = options?.onlySlide || false;
    const onlyElements = options?.onlyElements || false;

    const clipboardData = pasteCustomClipboardString(text);

    // 元素或页面
    if (typeof clipboardData === 'object') {
      const { type, data } = clipboardData;

      if (type === 'elements' && !onlySlide) addElementsFromData(data);
      else if (type === 'templates' && !onlyElements)
        addTemplatesFromData(data);
    }

    // 普通文本
    else if (!onlyElements && !onlySlide) {
      createTextElement(36);
    }
  };

  return {
    pasteTextClipboardData,
  };
};
