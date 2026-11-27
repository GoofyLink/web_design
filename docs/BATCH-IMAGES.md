# 批量图片处理

入口：`/tools/batch`，前端本地 Web Worker 处理，不调用上传接口。

## 功能

- 输入：JPG / PNG / WebP / AVIF / BMP / TIFF / GIF。动态图片仅首帧，TIFF 仅第一页。
- 输出：JPG / PNG / WebP / AVIF / BMP / TIFF。检查浏览器实际返回 MIME，避免改扩展名冒充编码转换。
- 尺寸：原尺寸、最长边、指定宽度、指定高度、百分比、固定宽高居中留白、居中裁剪、拉伸。
- 默认不放大小图；需要放大可开启开关。拉伸始终按指定宽高输出。禁止放大时，裁剪模式中的小图可能留白。
- JPEG / BMP 不支持透明，以选定背景色填充。其他格式可保留透明。
- JPEG / WebP / AVIF 可调质量；BMP / TIFF 未压缩，可能比原文件大。
- 显示原始与输出尺寸、大小；逐张下载、成功结果 ZIP 打包；取消时保留完成结果。
- 最多 30 张、总输入 200 MB、单张 20 MB，输出宽高最多 8192、总像素 4000 万，结果累计不超过 300 MB。
- 不保留 EXIF、ICC、动画、分层等原文件元数据；不适合作为印刷色彩保真转换器。非正常方向 TIFF 提示先旋转后导入。
- PSD 使用“创建设计”的独立分层导入流程。

## 参考与依赖

参考以下开源项目的浏览器本地处理、编码与缩放思路，界面及队列逻辑按本项目实现：

- Squoosh：https://github.com/GoogleChromeLabs/squoosh
- jSquash：https://github.com/jamsinclair/jSquash （实际使用 AVIF 单线程 WASM 编码，无需跨源隔离响应头）
- Pica：https://github.com/nodeca/pica （缩放参考；本次未引入，使用 Canvas 高质量平滑）
- UTIF.js：https://github.com/photopea/UTIF.js （实际使用 TIFF 解码与编码）

BMP 使用标准 24 位 BGR 编码；PNG/JPEG/WebP 使用浏览器编码器。

## 验证

`tests/batch-images.cjs` 使用 Playwright + Edge 验证真实文件输出、尺寸模式、TIFF 回读、透明留白、无效文件、像素上限、ZIP、取消和移动端溢出。

如果项目未安装 Playwright，可通过 `PLAYWRIGHT_MODULE` 指定已有的 `playwright/test` 模块绝对路径，再执行 `node tests/batch-images.cjs`。
设置 `BATCH_URL` 可验证 production preview（从首页通过前端路由进入批量处理）。项目现有 Vite `base: './'` 在静态部署中直接刷新深层路由需要另行处理资源路径/服务器配置。

本次生产构建通过。全项目 vue-tsc 仍有旧 Editor、pixi 等模块的既有错误；本次 batch 模块无类型报错。
