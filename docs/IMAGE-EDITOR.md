# 图片编辑工作台

入口：创建空白画布、导入图片、本地设计文件 → `/design/:id`；“我的作品”点击作品继续编辑。

## 当前功能

- 图片：拖动、控制点缩放/旋转，精确位置、宽高、比例锁定、角度、90°旋转、水平/垂直翻转、透明度；居中比例裁剪 1:1 / 3:4 / 16:9，自定义原图像素范围裁剪与恢复原图。
- 文字：添加、双击编辑、属性栏内容、字号、加粗、对齐、颜色。形状：矩形及填充色。
- 图层：选择、复制、删除、上移下移、置顶置底、隐藏、锁定；锁定/隐藏状态持久化。
- 画布：背景色、透明背景、宽高调整（不缩放对象）、缩放、适应视口、抓手滚动查看、拖入图片。
- 历史：最多 50 个快照且约 20M 字符限制，包含尺寸、背景、裁剪、图层操作；撤销后修改截断重做分支。历史仅限当前编辑会话。
- 快捷键：Ctrl/Cmd+Z 撤销，Ctrl/Cmd+Shift+Z 或 Ctrl+Y 重做，Ctrl/Cmd+D 复制，Delete/Backspace 删除，Ctrl/Cmd+S 保存；文本输入时不拦截编辑快捷键。
- 保存：沿用 Go 按版本保存和冲突提示，图片保持 assetId + asset:ID，不保存临时 URL。关闭未保存作品有提示。
- 导出：按作品真实尺寸导出 PNG / JPG；PNG 保留透明，JPG 透明处补白；本地 JSON 可从“打开本地”重新导入。

## 实现与参考

参考 GitHub yft-design 的组件职责和交互方式，适配当前 Go 文档协议；项目原 MIT LICENSE 保留。

- https://github.com/dromara/yft-design/blob/main/src/views/Editor/CanvasRight/ElementStylePanel/ImageStylePanel.vue
- https://github.com/dromara/yft-design/blob/main/src/hooks/useHandleElement.ts
- https://github.com/dromara/yft-design/blob/main/src/hooks/useHistorySnapshot.ts

`useCanvasEditing.ts` 管理对象属性和图层；`useDesignEditor.ts` 管理加载、资源、历史、视口、保存和导出；`EditorProperties.vue` 和 `EditorLayers.vue` 负责面板，路由页负责布局。

当前未接 AI 对话/抠图、滤镜、PSD、自定义字体或复杂 yft 私有扩展。截图中的 AI 侧栏替换为图片属性，已实现功能不依赖外部 AI 服务。不改后端接口或数据库结构。

## 验证

Vue 类型检查与生产构建；隔离 MySQL/Go API 浏览器验证图片裁剪、旋转、翻转、透明度、复制、锁定隐藏、撤销重做、保存重新打开、图层排序、文字颜色、画布尺寸撤销；检查 PNG/JPG 导出真实尺寸以及透明/补白像素；390px 窄屏无页面横向溢出。

## 首页图片工具入口（2026-11-26）

六个首页图标现在进入 `/tools/create|edit|crop|cutout|batch|all`。
- 自由创作复用新增画布、图片导入和本地设计导入。
- 编辑/裁剪选择图片后复用 Go 素材与作品接口；未登录保留文件，登录成功自动继续。创建重试复用幂等键，裁剪通过 `?tool=crop` 展开面板。
- 人像抠图当前是手动背景擦除/恢复笔刷，可下载透明 PNG；没有接入 AI 自动抠图。下载文件可再次导入图片编辑器。
- 批量处理在浏览器内等比缩小、转换 PNG/JPG/WebP，质量可调；最多30张、合计200MB，单图20MB，失败逐项显示，成功结果可打包 ZIP。不会自动保存为云端作品。
- 使用 JSZip 打包，新增 @types/node 18 与项目 TypeScript 4.9 保持兼容。

验证：Studio vue-tsc、Vite build；Playwright 真实浏览器测试六个首页入口、双图处理/ZIP下载、擦除和恢复像素透明度、手机宽度。模拟 API 测试登录保留选图、只创建一次、进入裁剪面板；该项不代表本轮重新测试真实数据库上传。无需后端迁移。
