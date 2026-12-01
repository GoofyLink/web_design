# 单图工作台

入口：图片编辑、裁剪工具上传一张图片后进入 `/photo/:id`。`/design/:id` 读取到 `document.editorMode = photo` 时转回单图工作台。海报和 PSD 继续使用原来的编辑器。

- `PhotoEditor.vue` 组合页面；`PhotoAdjust`、`PhotoPresets`、`PhotoText`、`PhotoCrop` 分别负责四类工具和裁剪交互。
- `usePhotoEditor` 管理 Fabric 文字、历史记录、原图资源、预览及保存。
- `photoRender.worker` 在工作线程处理裁剪、旋转、翻转、尺寸、颜色及滤镜。预览最长边 1600，导出使用目标尺寸。
- `photoModel` 定义参数、滤镜和内置模板。

保存复用现有 `/assets` 和 `/designs/:id/document`，不需要数据库迁移：隐藏的原图 Image 保存资产引用，处理后的 Image 支持通用渲染，文字保持 Textbox；`photoSettings` 保存可再次编辑的参数。模板文字带 `photoTemplate` 标记，换模板不删除用户额外添加的文字。原图始终保留，颜色叠加不会移除原图背景。

当前提供 12 个本地滤镜、5 个内置排版，PNG/JPG/WebP 导出。没有批量操作、AI 消除、边框、元素和水印入口。模板不是后台海报模板库。图片仍遵循现有 20 MB、8192 边长、4000 万像素限制；透明导出选择 PNG/WebP，JPG 自动铺白底。

验证：`npm run build`；隔离测试 API 18888 / 代理 18889 启动后执行 `node tests/photo-editor.cjs`。脚本只创建隔离库测试账号，检查裁剪、灰度像素、保存重开、模板文字、撤销重做、导出尺寸与移动端布局。
