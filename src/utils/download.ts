/**
 * @file 创建临时下载链接并回收对象 URL，供旧编辑器文件导出使用。
 */

/** 将 SVG 文本打包为 Blob 并触发下载，随后移除链接和临时对象 URL。 */
export const downloadSVGFile = (str: string, name: string) => {
  const blob = new Blob([str], { type: 'image/svg+xml' });
  const href = URL.createObjectURL(blob);
  const alink = document.createElement('a');
  alink.style.display = 'none';
  alink.download = name; // 下载后文件名
  alink.href = href;
  document.body.appendChild(alink);
  alink.click();
  document.body.removeChild(alink); // 下载完成移除元素
  URL.revokeObjectURL(href); // 释放掉blob对象
};

/** 使用给定地址触发浏览器下载，之后尝试回收该地址的对象 URL。 */
export const downloadLinkFile = (link: string, name: string) => {
  // const blob = new Blob([str], { type: "image/svg+xml" })
  // const href = URL.createObjectURL(blob)
  const alink = document.createElement('a');
  alink.style.display = 'none';
  alink.download = name; // 下载后文件名
  alink.href = link;
  document.body.appendChild(alink);
  alink.click();
  document.body.removeChild(alink); // 下载完成移除元素
  URL.revokeObjectURL(link); // 释放掉blob对象
};
