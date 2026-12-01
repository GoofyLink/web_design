/**
 * @file 旧编辑器的图片、SVG、PDF、PSD 和 JSON 导出，与 Studio 导出预检流程分开维护。
 */
import { ref } from 'vue';
import { saveAs } from 'file-saver';
import { storeToRefs } from 'pinia';
import { useFabricStore, useTemplatesStore } from '@/store';
import {
  WorkSpaceThumbType,
  WorkSpaceClipType,
  WorkSpaceCommonType,
  WorkSpaceSafeType,
  propertiesToInclude,
} from '@/configs/canvas';
import { ImageFormat, StaticCanvas } from 'fabric';
import { downloadSVGFile, downloadLinkFile } from '@/utils/download';
import { changeDpiDataUrl } from 'changedpi';
import useCanvas from '@/views/Canvas/useCanvas';
import useCenter from '@/views/Canvas/useCenter';
import { exportFile } from '@/api/file';
import { ElementNames } from '@/types/elements';

/** 返回旧编辑器导出操作及进行中状态；PDF/PSD 转换依赖旧服务接口。 */
export default () => {
  const Exporting = ref(false);
  const { showClip, showSafe } = storeToRefs(useFabricStore());
  const { currentTemplate, templateCanvas, templates } = storeToRefs(
    useTemplatesStore(),
  );
  // 导出图片
  /** 按当前工作区导出位图，临时调整显示状态和视口后恢复编辑场景。 */
  const exportImage = (
    format: ImageFormat,
    quality: number,
    dpi: number,
    ignoreClip = true,
  ) => {
    Exporting.value = true;
    const [canvas] = useCanvas();
    const { left, top, width, height } = useCenter();
    const zoom = canvas.getZoom();
    const viewportTransform = canvas.viewportTransform;
    const activeObject = canvas.getActiveObject();
    let ignoreObjects = canvas
      .getObjects()
      .filter((obj) => WorkSpaceCommonType.includes(obj.id));
    if (format === 'jpeg') {
      ignoreObjects = canvas
        .getObjects()
        .filter((obj) => WorkSpaceThumbType.includes(obj.id));
    }
    if (ignoreClip) {
      ignoreObjects.map((item) => item.set({ visible: false }));
      canvas.renderAll();
    }
    if (activeObject) canvas.discardActiveObject();
    canvas
      .getObjects()
      .filter(
        (item) =>
          item.type === ElementNames.REFERENCELINE && item.visible === true,
      )
      .map((item) => item.set({ visible: false }));
    canvas.set({ background: 'rgba(255,255,255,0)' });
    canvas.renderAll();
    let result = canvas.toDataURL({
      multiplier: 1 / zoom,
      // multiplier: 2,
      quality: quality,
      format: format,
      width: width * zoom,
      height: height * zoom,
      left: left * zoom + viewportTransform[4],
      top: top * zoom + viewportTransform[5],
    });
    result = changeDpiDataUrl(result, dpi);
    saveAs(result, `yft-design-${Date.now()}.${format}`);
    Exporting.value = false;
    ignoreObjects.map((item) => item.set({ visible: true }));
    canvas
      .getObjects()
      .filter((obj) => obj.id === WorkSpaceClipType)
      .map((item) => item.set({ visible: showClip.value }));
    canvas
      .getObjects()
      .filter((obj) => obj.id === WorkSpaceSafeType)
      .map((item) => item.set({ visible: showSafe.value }));
    if (activeObject) canvas.setActiveObject(activeObject);
    canvas
      .getObjects()
      .filter(
        (item) =>
          item.type === ElementNames.REFERENCELINE && item.visible === false,
      )
      .map((item) => item.set({ visible: true }));
    canvas.renderAll();
  };

  /** 按工作区边界生成 SVG，导出期间隐藏参考线，结束后恢复展示。 */
  const getSVGData = () => {
    const [canvas] = useCanvas();
    const { left, top, width, height } = useCenter();
    canvas
      .getObjects()
      .filter(
        (item) =>
          item.type === ElementNames.REFERENCELINE && item.visible === true,
      )
      .map((item) => item.set({ visible: false }));
    canvas.renderAll();
    const data = canvas.toSVG(
      {
        viewBox: {
          x: left,
          y: top,
          width: width,
          height: height,
        },
        width: width + 'px',
        height: height + 'px',
      },
      (element) => element,
    );
    canvas
      .getObjects()
      .filter(
        (item) =>
          item.type === ElementNames.REFERENCELINE && item.visible === false,
      )
      .map((item) => item.set({ visible: true }));
    canvas.renderAll();
    return data;
  };

  /** 序列化画布并补充工作区、缩放和页面尺寸，保留扩展属性。 */
  const getJSONData = () => {
    const [canvas] = useCanvas();
    const serializer = canvas.toObject(propertiesToInclude);
    serializer.workSpace = currentTemplate.value.workSpace;
    serializer.zoom = currentTemplate.value.zoom;
    serializer.width = currentTemplate.value.width;
    serializer.height = currentTemplate.value.height;
    // console.log(JSON.stringify(serializer));

    return serializer;
  };

  /** 隐藏工作区辅助对象后导出 SVG，再恢复裁切和安全区显示设置。 */
  const exportSVG = () => {
    const [canvas] = useCanvas();
    const ignoreObjects = canvas
      .getObjects()
      .filter((obj) => WorkSpaceThumbType.includes(obj.id));
    ignoreObjects.map((item) => item.set({ visible: false }));
    canvas.renderAll();
    const data = getSVGData();
    downloadSVGFile(data, `yft-design-${Date.now()}.svg`);
    ignoreObjects.map((item) => item.set({ visible: true }));
    canvas
      .getObjects()
      .filter((obj) => obj.id === WorkSpaceClipType)
      .map((item) => item.set({ visible: showClip.value }));
    canvas
      .getObjects()
      .filter((obj) => obj.id === WorkSpaceSafeType)
      .map((item) => item.set({ visible: showSafe.value }));
    canvas.renderAll();
  };

  // 导出PDF
  /** 委托旧服务转换当前页或全部页面为 PDF，不在浏览器直接生成 PDF。 */
  const exportPDF = async (rangeType: string) => {
    convertFile('pdf', rangeType);
  };

  // 导出PSD
  /** 委托旧服务转换为 PSD，与浏览器 PSD 导入实现无关。 */
  const exportPSD = async () => {
    convertFile('psd');
  };

  /** 把页面 SVG 编码后提交旧导出服务，收到结果链接再触发下载。 */
  const convertFile = async (filetype: string, rangeType?: string) => {
    Exporting.value = true;
    const svgData: string[] = [];
    if (rangeType === 'all') {
      for (let i = 0; i < templates.value.length; i++) {
        const template = templates.value[i];
        const width = template.width / template.zoom;
        const height = template.height / template.zoom;
        const thumpCanvas = templateCanvas.value.get(
          template.id,
        ) as StaticCanvas;
        thumpCanvas
          .getObjects()
          .filter(
            (item) =>
              item.type === ElementNames.REFERENCELINE && item.visible === true,
          )
          .map((item) => item.set({ visible: false }));
        const svg = thumpCanvas.toSVG(
          {
            viewBox: {
              x: 0,
              y: 0,
              width: width,
              height: height,
            },
            width: width + 'px',
            height: height + 'px',
          },
          (element) => element,
        );
        svgData.push(btoa(unescape(encodeURIComponent(svg))));
        thumpCanvas
          .getObjects()
          .filter(
            (item) =>
              item.type === ElementNames.REFERENCELINE &&
              item.visible === false,
          )
          .map((item) => item.set({ visible: true }));
      }
    } else {
      svgData.push(btoa(unescape(encodeURIComponent(getSVGData()))));
    }
    const content = {
      data: svgData,
      filetype,
      width: currentTemplate.value.width / currentTemplate.value.zoom,
      height: currentTemplate.value.height / currentTemplate.value.zoom,
    };
    const result = await exportFile(content);
    if (result && result.data.link) {
      downloadLinkFile(
        result.data.link,
        `yft-design-${Date.now()}.${filetype}`,
      );
    }
    Exporting.value = false;
  };

  // 导出json
  /** 导出旧编辑器原生页面 JSON，不是 Studio 的 huizuo-design 文件封装。 */
  const exportJSON = () => {
    const serializer = getJSONData();
    const blob = new Blob([JSON.stringify(serializer)]);
    saveAs(blob, `yft-design-${Date.now()}.json`);
  };

  return {
    exportImage,
    exportPDF,
    exportPSD,
    exportJSON,
    exportSVG,
    getJSONData,
    getSVGData,
    Exporting,
  };
};
