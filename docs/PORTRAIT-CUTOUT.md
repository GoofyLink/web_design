# 人像抠图

入口 `/tools/cutout`。使用 MediaPipe Selfie Segmenter 在浏览器本机推理，无外部图片上传或 AI 服务调用。模型与 WASM 随网站发布，适合内部部署。

## GitHub 调研

2026-11-27 查询：

| 项目                                           | Stars（约） | 适用性                                                 |
| ---------------------------------------------- | ----------- | ------------------------------------------------------ |
| https://github.com/google-ai-edge/mediapipe    | 37.9k       | Apache-2.0；浏览器人像分割，本次采用                   |
| https://github.com/imgly/background-removal-js | 7.4k        | 浏览器通用去背景；AGPL-3.0，本次仅参考功能，不引入代码 |
| https://github.com/danielgatis/rembg           | 25.7k       | MIT；Python/ONNX 后端，需要额外运行环境，本次未引入    |

## 功能与约束

- 自动识别人像、擦除与恢复笔刷，笔刷大小和硬度可调。
- 撤销/重做针对蒙版编辑，包括自动抠图、笔刷与重置。最多 20 步；大图按 32 MB 历史预算减少步数。
- 原图/结果切换，50–400% 缩放，放大后滚动查看细节。
- 边缘柔化是独立的非破坏性导出参数，不属于蒙版撤销历史。
- 透明棋盘、预设底色、自定义颜色。透明 PNG 不带底色，换底 PNG 包含所选底色。
- 输入 JPG/PNG/WebP，20 MB，原图宽高不超过 8192、像素不超过 4000 万（沿用图片工具限制）。
- 修边蒙版最长边限制 2048，导出使用原图与放大后的蒙版，保留原图尺寸。超大原图的精细边缘受蒙版分辨率限制。
- 自拍分割模型适合主体清晰的人像，不是通用商品抠图或高精度发丝 matting 模型。复杂边缘需要手动修复。
- 加载失败/超时不修改当前蒙版，可以继续手动处理。未下载更改离开时提示。

## 代码分工

- `components/BackgroundEraser.vue`：Naive UI 工具面板、预览与导出操作。
- `usePortraitCutout.ts`：蒙版状态、画笔、历史、生命周期和原尺寸导出。
- `portraitSegmentation.ts`：懒加载 MediaPipe、本地 WASM/模型与识别结果转换。

## 模型与依赖

`@mediapipe/tasks-vision` 0.10.32；实际使用依赖包中的 SIMD / 非 SIMD WASM，Vite 作为静态资源打包，不依赖公网 CDN。
模型来源、校验值和许可证见 `src/assets/models/README.md`。

## 验证

`tests/portrait-cutout.cjs` 使用 Playwright + Edge。通过 `PLAYWRIGHT_MODULE` 指定已安装的 `playwright/test` 路径，通过 `PORTRAIT_FIXTURE` 指定真实人像 JPEG。
测试素材可取 Google MediaPipe 官方示例： https://storage.googleapis.com/mediapipe-assets/portrait.jpg （仅用于测试，不作为产品内置素材）。
默认测试 `http://localhost:5174/tools/cutout`；通过 `CUTOUT_URL` 指定 production preview，测试会从首页进入前端路由，避开现有相对 base 的深层地址刷新问题。

验证自动分割真实人像、透明/换底 PNG、蒙版撤销恢复、原图只读、识别失败保留已有结果、移动端宽度；生产构建通过。项目旧编辑器仍有既有 vue-tsc 报错，本次模块单独核对。
