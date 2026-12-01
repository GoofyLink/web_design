/**
 * @file 读取图片尺寸和文件内容，转换 URL、Blob 与像素/毫米单位。
 */
import { DefaultDPI, DefaultRatio } from '@/configs/size';

/** 图片宽高信息，单位为像素。 */
interface ImageSize {
  width: number;
  height: number;
}

/**
 * 获取图片的原始宽高
 * @param src 图片地址
 */
export const getImageSize = (src: string): Promise<ImageSize> => {
  return new Promise((resolve) => {
    const img = document.createElement('img');
    img.src = src;
    img.style.opacity = '0';
    document.body.appendChild(img);

    img.onload = () => {
      const imgWidth = img.clientWidth;
      const imgHeight = img.clientHeight;

      img.onload = null;
      img.onerror = null;

      document.body.removeChild(img);

      resolve({ width: imgWidth, height: imgHeight });
    };

    img.onerror = () => {
      img.onload = null;
      img.onerror = null;
    };
  });
};

/**
 * 读取图片文件的dataURL
 * @param file 图片文件
 */
export const getImageDataURL = (file: File): Promise<string> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      resolve(reader.result as string);
    });
    reader.readAsDataURL(file);
  });
};

/**
 * 按文本读取文件内容，适用于 SVG、JSON 等文本文件。
 * @param file 待读取的文件
 */
export const getImageText = (file: File): Promise<string> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      // console.log(reader.result)
      resolve(reader.result as string);
    });
    reader.readAsText(file);
  });
};

/** 识别可解析的绝对 HTTP(S) 地址，不包含 Blob URL 和相对路径。 */
const isUrl = (src: string) => {
  try {
    const newUrl = new URL(src);
    return newUrl.protocol === 'http:' || newUrl.protocol === 'https:';
  } catch (err) {
    return false;
  }
};

/** 通过 XHR 读取图片 Blob 再转换为 Data URL，跨域请求受浏览器 CORS 限制。 */
const toDataUrl = (url: string): Promise<string | ArrayBuffer | null> => {
  return new Promise(function (resolve) {
    var xhr = new XMLHttpRequest();
    xhr.onload = function () {
      var reader = new FileReader();
      reader.onloadend = function () {
        resolve(reader.result);
      };
      reader.readAsDataURL(xhr.response);
    };
    xhr.open('GET', url);
    xhr.responseType = 'blob';
    xhr.send();
  });
};

/** 将图片 Data URL 或 HTTP(S) 图片转为 Blob，空输入没有返回结果。 */
export const src2blob = async (src: string) => {
  let dataURL = src;
  if (isUrl(src)) {
    dataURL = (await toDataUrl(src)) as string;
  }
  if (!dataURL) return;
  let arr = dataURL.split(',') as any[];
  let mime = arr[0].match(/:(.*?);/)[1],
    bstr = atob(arr[1]),
    n = bstr.length,
    u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
};

// px2mm
/** 按固定 300 DPI 将像素转换为毫米，不读取图片内嵌 DPI。 */
export const px2mm = (value: number) => {
  return (value / 300) * DefaultRatio;
};

// mm2px
/** 按固定 300 DPI 将毫米转换为像素，与 px2mm 使用同一换算基准。 */
export const mm2px = (value: number) => {
  return (value * 300) / DefaultRatio;
};
