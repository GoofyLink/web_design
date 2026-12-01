# 前台注释检查清单

检查日期：2026-12-01。项目：`E:/go/yft-design-main`。修改前基线：`2698bde002cbdae094e869c6e329e7fad9ff17e8`。

## 范围与约定

清点 438 个已跟踪的 Vue、TS、JS 和样式文件；400 个文件补充职责说明，新增 324 处具名声明 JSDoc，以及 15 处旧版匿名默认导出 composable 的入口说明。保留已有准确注释及第三方来源。

Studio 下扫描的 282 个具名函数、方法和类型均有 JSDoc。统计不包含匿名回调，也不代表所有旧编辑器局部函数均有注释。优先说明模块职责、公开契约和关键流程，不逐行翻译明显赋值。具体写法见 [代码规范](../CODE_STYLE.md)。

重点覆盖内部账号与旧 OAuth 接口的区别、画布单位、原图和预览、异步结果、资源清理、PSD 与本地处理的边界。未改变业务逻辑。

## 验证结果

- `npm run format:check`：通过。
- `npm run build`：通过。
- `git diff --check`：通过。
- 去除注释后的对比：435 个文件打印结果一致；其余 3 个构建配置存在格式差异，进一步比较 TypeScript AST 后一致。Vue 模板及样式未改变。
- `vue-tsc --noEmit -p tsconfig.studio.json`：未通过。修改前 HEAD 的独立临时副本和当前代码各有 436 条诊断；归一化路径与行号后完全一致。主要涉及旧编辑器 Fabric 类型兼容与 Vue 声明。本轮没有新增类型错误，也没有修复存量错误。
- 本轮未执行浏览器功能回归；代码规范中较早的回归记录不代表本轮重新执行。

## 逐文件清单

“补充”指职责说明已覆盖，末列只统计本轮新增具名声明注释；15 处匿名默认导出说明另计。

| 文件 | 处理及职责 | 新增声明注释 |
| --- | --- | ---: |
| `.eslintrc.js` | 补充：项目 ESLint 规则入口，配合 TypeScript、Vue 与 Prettier 检查源码。 | 0 |
| `.stylelintrc.js` | 补充：样式检查规则，覆盖 CSS 及 Vue 样式语法。 | 0 |
| `build/optimize.ts` | 补充：Vite 依赖预构建配置，用于控制开发启动时的模块预处理。 | 0 |
| `build/plugins.ts` | 补充：集中配置 Vue 编译、自动导入、SVG 图标及构建压缩插件。 | 0 |
| `components.d.ts` | 保留：自动生成类型声明。 | — |
| `public/dev-sw.js` | 保留：Service Worker 产物。 | — |
| `public/sw.js` | 保留：Service Worker 产物。 | — |
| `src/App.vue` | 补充：根组件：组合 Element Plus 语言配置、Naive UI 主题和路由出口。 | 0 |
| `src/api/color/index.ts` | 补充：旧服务的渐变配色请求；复用旧 Axios 响应约定。 | 1 |
| `src/api/file/index.ts` | 补充：旧服务的文件上传和服务端转换请求，与 Studio 素材 API 分开维护。 | 0 |
| `src/api/file/types.ts` | 补充：旧服务文件上传、SVG 和导出请求响应结构。 | 0 |
| `src/api/matting/index.ts` | 补充：旧抠图服务的文件及 URL 上传接口；当前浏览器人像分割在 Studio 中实现。 | 0 |
| `src/api/matting/types.ts` | 补充：旧抠图上传结果及图片尺寸结构。 | 0 |
| `src/api/oauth/index.ts` | 补充：旧版验证码、注册及第三方 OAuth 接口；不用于公司内部账号开通。 | 7 |
| `src/api/oauth/types.ts` | 补充：旧版 OAuth 认证、验证码及用户资料结构。 | 0 |
| `src/api/static/font.ts` | 补充：旧素材服务的字体列表请求。 | 1 |
| `src/api/static/image.ts` | 补充：旧素材服务图片与插画的分页和分类请求。 | 4 |
| `src/api/static/types.ts` | 补充：旧素材服务字体、图片及分类请求响应结构。 | 0 |
| `src/api/template/index.ts` | 补充：旧模板服务的列表、详情及模板内容请求。 | 3 |
| `src/api/template/types.ts` | 补充：旧模板服务分页、模板摘要及文档结果结构。 | 0 |
| `src/app/attribute/collect.ts` | 保留：空文件。 | — |
| `src/app/attribute/toRef.ts` | 补充：将 Fabric 对象属性桥接为 Vue 可观察引用，便于属性面板读写。 | 0 |
| `src/app/fabricCanvas.ts` | 补充：旧编辑器 Fabric Canvas 扩展，连接画布实例与界面状态。 | 0 |
| `src/app/fabricCommand.ts` | 补充：封装旧编辑器画布命令，供快捷键和历史记录调用。 | 4 |
| `src/app/fabricControls.ts` | 补充：自定义 Fabric 对象控制点，处理尺寸、曲率、路径等拖动交互。 | 0 |
| `src/app/fabricGuide.ts` | 补充：计算并绘制对象对齐辅助线，支持对象拖动时的吸附。 | 0 |
| `src/app/fabricHistory.ts` | 补充：封装可撤销的画布命令及历史执行入口。 | 5 |
| `src/app/fabricHover.ts` | 补充：在悬停时绘制对象边界提示，不改变作品对象的实际描边。 | 0 |
| `src/app/fabricRuler.ts` | 补充：绘制随画布缩放和平移变化的标尺、刻度及选区高亮。 | 0 |
| `src/app/fabricTool.ts` | 补充：协调旧编辑器画布平移、选择和辅助工具交互。 | 0 |
| `src/app/fabricTouch.ts` | 补充：处理触屏手势的平移与缩放，并限制缩放上下界。 | 0 |
| `src/app/hoverBorders.ts` | 补充：绘制旧编辑器悬停边界的辅助覆盖层。 | 0 |
| `src/app/instantiation/descriptors.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/app/instantiation/extensions.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/app/instantiation/graph.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/app/instantiation/instantiation.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/app/instantiation/instantiationService.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/app/instantiation/serviceCollection.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/app/keybinding.ts` | 补充：注册并分发旧编辑器快捷键命令。 | 0 |
| `src/app/wheelScroll.ts` | 补充：将滚轮事件映射为画布缩放或平移，维护视口变换。 | 0 |
| `src/assets/style/element-plus.scss` | 补充：旧编辑器 Element Plus 组件样式覆盖，修改时关注 Studio 共用组件的影响。 | 0 |
| `src/assets/style/font.scss` | 补充：内置字体加载规则，字体文件名与字体族声明须保持一致。 | 0 |
| `src/assets/style/global.scss` | 补充：全局基础样式与编辑器公共覆盖，避免组件级规则无意影响其他页面。 | 0 |
| `src/assets/style/iconfont/demo.css` | 保留：图标生成代码及样式。 | — |
| `src/assets/style/iconfont/iconfont.css` | 保留：图标生成代码及样式。 | — |
| `src/assets/style/iconfont/iconfont.js` | 保留：图标生成代码及样式。 | — |
| `src/assets/style/mixin.scss` | 补充：旧编辑器可复用的 SCSS 混入定义。 | 0 |
| `src/assets/style/tailwindcss.scss` | 补充：Tailwind 样式层入口，层顺序会影响基础样式和工具类优先级。 | 0 |
| `src/assets/style/variable.scss` | 补充：旧编辑器 SCSS 视觉变量，供样式模块共享。 | 0 |
| `src/components.d.ts` | 保留：自动生成类型声明。 | — |
| `src/components/ColorButton.vue` | 补充：颜色触发按钮，展示当前填充色并接收外部交互。 | 0 |
| `src/components/ColorPicker/Alpha.vue` | 补充：颜色透明度拖动条，将指针位置映射为透明度值。 | 0 |
| `src/components/ColorPicker/Checkboard.vue` | 补充：透明色预览使用的棋盘格底纹。 | 0 |
| `src/components/ColorPicker/EditableInput.vue` | 补充：颜色数值输入框，将编辑结果传回选择器。 | 0 |
| `src/components/ColorPicker/Hue.vue` | 补充：色相选择条，将指针位置映射为色相。 | 0 |
| `src/components/ColorPicker/Saturation.vue` | 补充：饱和度与明度二维选择区域。 | 0 |
| `src/components/ColorPicker/index.vue` | 补充：组合色相、透明度和数值输入的颜色选择器。 | 0 |
| `src/components/Contextmenu/MenuContent.vue` | 补充：右键菜单条目与子菜单展示，执行传入的菜单动作。 | 0 |
| `src/components/Contextmenu/index.vue` | 补充：自定义右键菜单容器，管理展示位置与关闭交互。 | 0 |
| `src/components/Contextmenu/types.ts` | 补充：右键菜单项、状态及动作回调契约。 | 0 |
| `src/components/FileExport/ExportImage.vue` | 补充：旧编辑器位图导出参数面板，通过导出 hook 执行下载或转换。 | 0 |
| `src/components/FileExport/ExportJSON.vue` | 补充：旧编辑器JSON 文档导出参数面板，通过导出 hook 执行下载或转换。 | 0 |
| `src/components/FileExport/ExportPDF.vue` | 补充：旧编辑器PDF导出参数面板，通过导出 hook 执行下载或转换。 | 0 |
| `src/components/FileExport/ExportPSD.vue` | 补充：旧编辑器PSD导出参数面板，通过导出 hook 执行下载或转换。 | 0 |
| `src/components/FileExport/ExportSVG.vue` | 补充：旧编辑器SVG导出参数面板，通过导出 hook 执行下载或转换。 | 0 |
| `src/components/FileExport/index.vue` | 补充：旧编辑器导出弹窗，根据导出类型选择参数面板。 | 0 |
| `src/components/FileInput.vue` | 补充：包装隐藏文件输入，通过事件向调用方返回选择的文件。 | 0 |
| `src/components/FileUpload/index.vue` | 补充：旧编辑器文件导入弹窗，解析文件后加入模板状态。 | 0 |
| `src/components/FullscreenSpin.vue` | 补充：全屏加载遮罩，阻止异步初始化过程中继续操作底层内容。 | 0 |
| `src/components/GPTModal/OpenGpt.vue` | 补充：旧编辑器 AI 文本结果弹窗，展示并复制外部返回内容。 | 0 |
| `src/components/HomePopover.vue` | 补充：旧编辑器主页及文件导入相关弹层入口。 | 0 |
| `src/components/ImageFillColor.vue` | 补充：图片取色与颜色填充操作界面，配合文件读取及画布预览。 | 0 |
| `src/components/ImageMatting/composables/useInitListeners.ts` | 补充：为旧版抠图画板安装绘制和视口变换监听。 | 0 |
| `src/components/ImageMatting/composables/useInitMatting.ts` | 补充：初始化旧版抠图画板尺寸、图像和绘制上下文。 | 0 |
| `src/components/ImageMatting/composables/useMatting.ts` | 补充：管理旧版抠图笔刷状态及输入输出画板，组装初始化与监听配置。 | 0 |
| `src/components/ImageMatting/composables/useMattingCursor.ts` | 补充：根据笔刷大小和工具状态更新旧版抠图鼠标指示。 | 0 |
| `src/components/ImageMatting/constants/index.ts` | 补充：旧版抠图画板尺寸、笔刷、变换及事件常量。 | 0 |
| `src/components/ImageMatting/extraction.vue` | 补充：旧版图像提取界面，负责输入图像与抠图流程衔接。 | 0 |
| `src/components/ImageMatting/helpers/domHelper.ts` | 补充：创建画板 DOM、二维上下文及图像对象的辅助函数。 | 0 |
| `src/components/ImageMatting/helpers/drawingCompute.ts` | 补充：把指针轨迹转换为旧版抠图笔刷的绘制坐标与范围。 | 0 |
| `src/components/ImageMatting/helpers/drawingHelper.ts` | 补充：执行笔刷及蒙版绘制，连接离屏画板与显示画板。 | 0 |
| `src/components/ImageMatting/helpers/initCompute.ts` | 补充：计算画板位置、适配比例与可绘制区域，保留原实现的坐标约定。 | 0 |
| `src/components/ImageMatting/helpers/initDrawingListeners.ts` | 补充：组装笔刷按下、移动和结束的事件处理器。 | 0 |
| `src/components/ImageMatting/helpers/initMatting.ts` | 补充：准备旧版抠图图像、蒙版及输入输出上下文。 | 0 |
| `src/components/ImageMatting/helpers/initTransformListener.ts` | 补充：建立旧版抠图缩放和平移手势处理器。 | 0 |
| `src/components/ImageMatting/helpers/listenerManager.ts` | 补充：统一注册和释放旧版抠图鼠标及滚轮监听，避免重复绑定。 | 0 |
| `src/components/ImageMatting/helpers/maskRenderer.ts` | 补充：将蒙版变化合成到旧版抠图结果画板。 | 0 |
| `src/components/ImageMatting/helpers/transformHelper.ts` | 补充：应用旧版抠图画板缩放和平移参数。 | 0 |
| `src/components/ImageMatting/helpers/util.ts` | 补充：旧版抠图尺寸、精度和图像缩放辅助函数。 | 0 |
| `src/components/ImageMatting/index.vue` | 补充：旧版抠图工具容器，组合图像输入与手动蒙版编辑界面。 | 0 |
| `src/components/ImageMatting/matting.vue` | 补充：旧版双画板抠图界面，展示原图及蒙版处理结果。 | 0 |
| `src/components/ImageMatting/types/common.d.ts` | 补充：旧版抠图模块的尺寸、矩形及变换类型契约。 | 0 |
| `src/components/ImageMatting/types/cursor.d.ts` | 补充：旧版抠图模块的笔刷光标类型契约。 | 0 |
| `src/components/ImageMatting/types/dom.d.ts` | 补充：旧版抠图模块的画板 DOM类型契约。 | 0 |
| `src/components/ImageMatting/types/drawing.d.ts` | 补充：旧版抠图模块的笔刷绘制类型契约。 | 0 |
| `src/components/ImageMatting/types/drawingListeners.d.ts` | 补充：旧版抠图模块的绘制事件类型契约。 | 0 |
| `src/components/ImageMatting/types/initMatting.d.ts` | 补充：旧版抠图模块的画板初始化类型契约。 | 0 |
| `src/components/ImageMatting/types/listenerManager.d.ts` | 补充：旧版抠图模块的事件注册与解绑类型契约。 | 0 |
| `src/components/ImageMatting/types/matting.d.ts` | 补充：旧版抠图模块的抠图状态类型契约。 | 0 |
| `src/components/ImageMatting/types/mattingDrawing.d.ts` | 补充：旧版抠图模块的蒙版绘制类型契约。 | 0 |
| `src/components/ImageMatting/types/transform.d.ts` | 补充：旧版抠图模块的视口变换类型契约。 | 0 |
| `src/components/Lang/index.vue` | 补充：旧编辑器语言选择入口，切换国际化消息。 | 0 |
| `src/components/LinePointMarker.vue` | 补充：显示线段端点形状及方向的 SVG 标记。 | 0 |
| `src/components/LoginDialog/index.vue` | 补充：旧版验证码与 OAuth 登录弹窗；公司内部账号使用 Studio LoginPanel。 | 0 |
| `src/components/ReferencePopover.vue` | 补充：设置参考线方向与距离，并向旧画布添加辅助线。 | 0 |
| `src/components/SvgIcon/index.vue` | 补充：统一渲染本地符号图标与外部 SVG 图标地址。 | 0 |
| `src/components/SwipeInput.vue` | 补充：支持标签拖动调整数值的输入组件，统一处理输入及拖动结果。 | 0 |
| `src/components/TextColorButton.vue` | 补充：文字颜色触发按钮，展示当前文字颜色。 | 0 |
| `src/configs/alignLine.ts` | 补充：对齐参考线的颜色、线宽、间距和吸附容差常量。 | 0 |
| `src/configs/background.ts` | 补充：画布背景类型、填充方式及尺寸限制常量。 | 0 |
| `src/configs/canvas.ts` | 补充：旧编辑器工作区和辅助对象标识，序列化及导出时据此区分业务图层。 | 0 |
| `src/configs/codeStyles.ts` | 补充：二维码与条码的样式选项和预览资源映射。 | 0 |
| `src/configs/colorGradient.ts` | 补充：渐变色预设数据，供背景及图形填充选择器使用。 | 0 |
| `src/configs/colorGrid.ts` | 补充：网格背景颜色与自定义配色预设。 | 0 |
| `src/configs/colorShading.ts` | 补充：渐变底纹调色板和默认配色数据。 | 0 |
| `src/configs/contextMenu.ts` | 补充：旧编辑器画布及缩略图右键菜单项，操作连接到对应编辑 hook。 | 0 |
| `src/configs/fonts.ts` | 补充：系统字体与内置网页字体选项，不包含后端动态上传的字体列表。 | 0 |
| `src/configs/home.ts` | 补充：旧首页场景、工具及素材入口配置。 | 0 |
| `src/configs/hotkey.ts` | 补充：快捷键名称与帮助文案，实际执行逻辑在 useCanvasHotkey 中维护。 | 0 |
| `src/configs/images.ts` | 补充：图片裁剪形状、比例、滤镜及效果选项。 | 0 |
| `src/configs/key.ts` | 补充：浏览器缓存使用的键名约定，修改时注意已有用户数据兼容。 | 0 |
| `src/configs/lines.ts` | 补充：线段及路径样式预设，包含编辑器插入所需的几何信息。 | 0 |
| `src/configs/scale.ts` | 补充：旧编辑器画布缩放范围配置。 | 0 |
| `src/configs/shape.ts` | 补充：基础图形的 SVG 路径和尺寸计算公式。 | 0 |
| `src/configs/size.ts` | 补充：画布默认尺寸、DPI、比例和分页大小常量。 | 0 |
| `src/configs/texts.ts` | 补充：字号、行高和字符间距选项，供文字属性面板使用。 | 0 |
| `src/extension/constants.ts` | 补充：Fabric 扩展使用的版本、矩阵、鼠标按钮及几何常量，保留原引擎约定。 | 0 |
| `src/extension/controls/cropping/cropping.controls.handlers.ts` | 补充：图片裁剪控制点的拖动处理，转换显示坐标与原图裁剪参数。 | 0 |
| `src/extension/controls/cropping/cropping.controls.renders.ts` | 补充：绘制图片裁剪控制点及交互提示。 | 0 |
| `src/extension/controls/cropping/cropping.controls.ts` | 补充：组装裁剪控件位置、绘制与处理器配置。 | 0 |
| `src/extension/controls/scale.ts` | 补充：扩展对象缩放控制点逻辑，处理原点、比例及指针位移。 | 0 |
| `src/extension/controls/util.ts` | 补充：扩展控件共享的坐标与变换辅助函数。 | 0 |
| `src/extension/effects/image.mask.ts` | 补充：为图片对象增加遮罩效果，连接遮罩资源与图像渲染。 | 0 |
| `src/extension/effects/image.stroke.ts` | 补充：图片轮廓及描边效果实现。 | 0 |
| `src/extension/effects/path.mask.ts` | 补充：路径蒙版的几何与绘制实现。 | 0 |
| `src/extension/filters/mask.ts` | 补充：Fabric 图像蒙版滤镜，处理图像像素或着色器所需参数。 | 0 |
| `src/extension/index.ts` | 补充：通过副作用导入注册自定义 Fabric 对象，使反序列化可以识别扩展类型。 | 0 |
| `src/extension/mixins/arctext.mixin.ts` | 补充：弧形文字对象的排版与渲染混入逻辑。 | 0 |
| `src/extension/mixins/cropping.mixin.ts` | 补充：图片裁剪状态与交互方法混入，供扩展 Image 对象使用。 | 0 |
| `src/extension/mixins/verticaltext.mixin.ts` | 补充：竖排文字对象的布局与绘制混入逻辑。 | 0 |
| `src/extension/object/ArcText.ts` | 补充：旧编辑器的弧形文字对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/BarCode.ts` | 补充：旧编辑器的条码对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/Circle.ts` | 补充：旧编辑器的圆形对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/Color.ts` | 补充：旧编辑器的颜色对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/CurvedText.ts` | 补充：旧编辑器的曲线文字对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/GifImage.ts` | 补充：旧编辑器的GIF 图片对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/Group.ts` | 补充：旧编辑器的组合对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/IText.ts` | 补充：旧编辑器的可交互文字对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/Icons.ts` | 补充：旧编辑器的图标对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/Image.ts` | 补充：旧编辑器的图片对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/Line.ts` | 补充：旧编辑器的线段对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/Object.ts` | 补充：旧编辑器的基础对象对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/Path.ts` | 补充：旧编辑器的路径对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/Polygon.ts` | 补充：旧编辑器的多边形对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/Polyline.ts` | 补充：旧编辑器的折线对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/QRCode.ts` | 补充：旧编辑器的二维码对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/ReferenceLine.ts` | 补充：旧编辑器的参考线对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/SVGImage.ts` | 补充：旧编辑器的SVG 图片对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/Table.ts` | 补充：旧编辑器的表格对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/Textbox.ts` | 补充：旧编辑器的文本框对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/object/VerticalText.ts` | 补充：旧编辑器的竖排文字对象扩展；序列化字段与 Fabric 类型注册需同步维护。 | 0 |
| `src/extension/typedefs.ts` | 补充：Fabric 扩展对象和自定义属性的类型契约。 | 0 |
| `src/extension/util/common.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/extension/util/internals/cleanupSvgAttribute.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/extension/util/internals/dom_request.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/extension/util/internals/ifNan.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/extension/util/misc/capValue.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/extension/util/misc/cos.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/extension/util/misc/dom.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/extension/util/misc/matrix.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/extension/util/misc/objectEnlive.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/extension/util/misc/radiansDegreesConversion.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/extension/util/misc/sin.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/extension/util/misc/svgParsing.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/extension/util/misc/toFixed.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/extension/util/transform_matrix_removal.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/hooks/useAddTemplateElement.ts` | 补充：把导入模板或元素加入旧编辑器，处理对象标识和当前页面关系。 | 0 |
| `src/hooks/useCanvasEvent.ts` | 补充：为 Fabric 画布事件提供作用域内注册与自动解绑能力。 | 6 |
| `src/hooks/useCanvasExport.ts` | 补充：旧编辑器的图片、SVG、PDF、PSD 和 JSON 导出，与 Studio 导出预检流程分开维护。 | 8 |
| `src/hooks/useCanvasHotkey.ts` | 补充：旧编辑器键盘及剪贴板事件，协调修饰键、选区操作与浏览器默认行为。 | 0 |
| `src/hooks/useCanvasScale.ts` | 补充：管理旧编辑器视口缩放及工作区适配；视口比例不是文档像素尺寸。 | 0 |
| `src/hooks/useCanvasSwipe.ts` | 补充：将指针按下、移动和结束转换为画布拖动状态与位移。 | 2 |
| `src/hooks/useCanvasZindex.ts` | 补充：变更旧编辑器选中元素的图层顺序并触发画布重绘。 | 0 |
| `src/hooks/useHandleActive.ts` | 补充：连接旧编辑器属性输入与当前活动对象，处理控件值和 Fabric 属性转换。 | 0 |
| `src/hooks/useHandleBackground.ts` | 补充：管理工作区背景图的加载、填充方式和位置参数。 | 0 |
| `src/hooks/useHandleCreate.ts` | 补充：集中创建旧编辑器文字、图形、图片、条码等对象并加入当前画布。 | 0 |
| `src/hooks/useHandleElement.ts` | 补充：旧编辑器对象操作集合：复制粘贴、层级、组合、锁定、显隐及选择。 | 0 |
| `src/hooks/useHandleTemplate.ts` | 补充：管理旧编辑器多页面模板的创建、复制、删除、选择及排序。 | 0 |
| `src/hooks/useHandleTool.ts` | 补充：旧编辑器对象对齐和图层工具，结合当前选区与模板数据执行。 | 0 |
| `src/hooks/useHistorySnapshot.ts` | 补充：包装旧编辑器历史记录，记录使用防抖，撤销重做使用节流以限制连续操作。 | 0 |
| `src/hooks/useI18n.ts` | 补充：统一取得项目国际化实例及响应式语言消息。 | 1 |
| `src/hooks/useLoadTemplates.ts` | 补充：分批提高旧编辑器模板缩略图展示上限，避免大量页面同时初始化。 | 1 |
| `src/hooks/usePasteTextClipboardData.ts` | 补充：识别剪贴板模板或元素结构，必要时按普通文字插入旧编辑器。 | 1 |
| `src/icons/index.ts` | 补充：注册本地 SVG 图标组件，统一图标引用入口。 | 0 |
| `src/main.ts` | 补充：应用启动入口：初始化语言包、路由、Pinia 及编辑器扩展后挂载页面。 | 1 |
| `src/mocks/templates.ts` | 补充：旧编辑器内置示例模板数据，不代表后端已发布的模板目录。 | 0 |
| `src/plugins/component.ts` | 补充：注册旧编辑器共用组件，避免各个属性面板重复注册。 | 0 |
| `src/plugins/directive/clickOutside.ts` | 补充：监听元素外部点击；指令卸载时移除对应事件监听。 | 0 |
| `src/plugins/directive/contextmenu.ts` | 补充：将元素右键行为连接到自定义菜单，并管理菜单的挂载与关闭。 | 0 |
| `src/plugins/directive/dropImage.ts` | 补充：旧编辑器拖放图片和文件的导入入口，使用旧模板状态及上传接口。 | 0 |
| `src/plugins/directive/index.ts` | 补充：统一安装点击外部、右键菜单和图片拖放指令。 | 0 |
| `src/plugins/i18n/index.ts` | 补充：加载并切换界面语言，向应用提供统一的国际化实例。 | 0 |
| `src/plugins/i18n/lang/en.ts` | 补充：英文界面词条；键名须与中文词条及组件调用保持一致。 | 0 |
| `src/plugins/i18n/lang/zh.ts` | 补充：中文界面词条；键名作为稳定的国际化查找标识。 | 0 |
| `src/plugins/icon.ts` | 补充：集中注册编辑器使用的图标组件。 | 0 |
| `src/plugins/trianglify/pattern.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/plugins/trianglify/trianglify.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/plugins/trianglify/utils/colorFunctions.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/plugins/trianglify/utils/colorbrewer.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/plugins/trianglify/utils/debugRender.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/plugins/trianglify/utils/geom.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/plugins/trianglify/utils/getScalingRatio.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/plugins/trianglify/utils/mulberry32.ts` | 保留：库来源实现及现有说明，不批量重写上游注释。 | — |
| `src/router/index.ts` | 补充：集中声明 Studio 与旧编辑器路由；页面可进入不代表已取得服务端资源权限。 | 0 |
| `src/store/index.ts` | 补充：统一导出旧编辑器的 Pinia 状态入口，供组件及画布工具复用。 | 0 |
| `src/store/modules/fabric.ts` | 补充：保存旧编辑器的画布缩放、工作区和交互状态。 | 0 |
| `src/store/modules/index.ts` | 补充：汇总旧编辑器状态模块，避免调用方依赖分散的文件路径。 | 0 |
| `src/store/modules/keyboard.ts` | 补充：记录修饰键与空格键状态，供快捷键和画布拖动共同判断。 | 0 |
| `src/store/modules/main.ts` | 补充：管理旧编辑器选择对象、工具面板和界面状态，与 Studio 会话相互独立。 | 0 |
| `src/store/modules/snapshot.ts` | 补充：管理旧编辑器撤销重做记录及 IndexedDB 快照，维护游标与历史容量。 | 0 |
| `src/store/modules/template.ts` | 补充：管理旧编辑器多页面模板、当前页及页面元素，负责与 Fabric 画布同步。 | 0 |
| `src/store/modules/user.ts` | 补充：保存旧 OAuth 用户资料与登录标志；公司内部用户会话使用 useStudioSession。 | 0 |
| `src/types/EventTypeDefs.ts` | 补充：Fabric 控件、指针和变换事件的类型约定，沿用引擎交互模型。 | 0 |
| `src/types/auto-imports.d.ts` | 保留：自动生成类型声明。 | — |
| `src/types/canvas.ts` | 补充：旧编辑器画布、页面、背景与扩展对象的共享类型契约。 | 0 |
| `src/types/common.ts` | 补充：导出类型、素材面板、字体与效果等跨组件类型。 | 0 |
| `src/types/components.d.ts` | 保留：自动生成类型声明。 | — |
| `src/types/elements.ts` | 补充：图形、路径、文字及特效面板使用的元素类型与枚举。 | 0 |
| `src/types/fabric.ts` | 补充：Fabric 对象与控件的补充类型及角度工具。 | 0 |
| `src/types/history.ts` | 补充：旧编辑器撤销重做快照结构，供历史存储和回放共同使用。 | 0 |
| `src/types/modules.d.ts` | 补充：为缺少类型的外部模块补充声明；声明不代表运行时一定具备对应能力。 | 0 |
| `src/types/pixiFilter.ts` | 补充：旧编辑器 Pixi 滤镜参数的类型约定。 | 0 |
| `src/types/shims-vue.d.ts` | 补充：让 TypeScript 识别 Vue 单文件组件导入。 | 0 |
| `src/types/templates.ts` | 补充：模板瀑布流布局和分页展示的数据结构。 | 0 |
| `src/types/typedefs.ts` | 补充：编辑器对象、填充、坐标和变换使用的基础类型别名。 | 0 |
| `src/utils/async.ts` | 补充：空闲调度及惰性值计算工具，提供可取消的任务包装。 | 0 |
| `src/utils/check.ts` | 补充：Fabric 对象类型守卫，用于分支判断和 TypeScript 类型收窄。 | 8 |
| `src/utils/clipboard.ts` | 补充：封装剪贴板读写，以及自定义模板、表格文本的解析。 | 3 |
| `src/utils/clipper.ts` | 补充：把 Fabric 路径转换为 Clipper 多边形，执行图形布尔运算后恢复坐标。 | 0 |
| `src/utils/common.ts` | 补充：编辑器共用的数值、链接、设备和角度辅助函数。 | 8 |
| `src/utils/common/array.ts` | 补充：随机数组与树结构展开等数据整理辅助函数。 | 0 |
| `src/utils/common/common.ts` | 补充：颜色、图片 Base64、数字补位及设备检测工具。 | 0 |
| `src/utils/common/constant.ts` | 补充：界面主题及演示数据使用的常量和随机值工具。 | 0 |
| `src/utils/common/string.ts` | 补充：字符串标签提取与替换工具，处理结果不代表已完成 HTML 安全过滤。 | 0 |
| `src/utils/crypto.ts` | 补充：旧版文档字符串的 AES 包装和压缩工具；前端固定密钥不应作为敏感信息安全边界。 | 2 |
| `src/utils/database.ts` | 补充：旧编辑器本地画板及历史快照数据库，清理失效的临时数据库记录。 | 3 |
| `src/utils/dom.ts` | 补充：封装可释放的 DOM 事件监听句柄，便于组件退出时统一解绑。 | 0 |
| `src/utils/download.ts` | 补充：创建临时下载链接并回收对象 URL，供旧编辑器文件导出使用。 | 2 |
| `src/utils/drawer.ts` | 补充：绘制 Fabric 控制点图标及辅助图形，使用调用方提供的 Canvas 上下文。 | 0 |
| `src/utils/element.ts` | 补充：计算旋转后元素的边界、偏移和尺寸，供编辑器定位及吸附使用。 | 0 |
| `src/utils/fonts.ts` | 补充：检测浏览器可用字体并加载文字渲染所需字体资源。 | 0 |
| `src/utils/geometry.ts` | 补充：角度顺序及扇形包围盒计算，供弧形文字等几何对象使用。 | 0 |
| `src/utils/image.ts` | 补充：读取图片尺寸和文件内容，转换 URL、Blob 与像素/毫米单位。 | 6 |
| `src/utils/index.ts` | 补充：汇总通用工具导出，保持调用入口稳定。 | 0 |
| `src/utils/lifecycle.ts` | 补充：统一释放监听器和资源集合，防止退出后仍有回调或对象引用。 | 0 |
| `src/utils/local.ts` | 补充：旧编辑器 localStorage 包装及序列化处理。 | 0 |
| `src/utils/objectTransforms.ts` | 补充：保存对象变换信息并计算缩放约束，供控件拖动使用。 | 0 |
| `src/utils/parsePath.ts` | 补充：在路径命令数组、点位与 SVG 路径字符串之间转换。 | 0 |
| `src/utils/request.ts` | 补充：旧版服务的 Axios 封装，使用 code=200 响应约定；Go Studio 接口使用 useStudioSession。 | 0 |
| `src/utils/resolveOrigin.ts` | 补充：把 Fabric 原点名称或数值转换为相对中心的偏移。 | 0 |
| `src/utils/storage.ts` | 补充：JSON 化的 localStorage 与 sessionStorage 包装，不代替令牌安全存储设计。 | 0 |
| `src/utils/utility.ts` | 补充：基础多边形命中判断，供图形编辑交互使用。 | 0 |
| `src/views/Canvas/useCanvas.ts` | 补充：创建并取得旧编辑器 Fabric 实例，安装控件扩展及工作区初始化逻辑。 | 0 |
| `src/views/Canvas/useCenter.ts` | 补充：根据对象或工作区边界计算居中位置，不改变文档画布尺寸。 | 0 |
| `src/views/Canvas/useCommon.ts` | 补充：创建旧编辑器工作区、裁切区和辅助蒙层等非业务图层。 | 0 |
| `src/views/Canvas/usePixi.ts` | 补充：连接旧编辑器画布与 Pixi 滤镜渲染流程。 | 0 |
| `src/views/Editor/CanvasAffix/index.vue` | 补充：旧编辑器浮动操作区域。 | 0 |
| `src/views/Editor/CanvasCenter/index.vue` | 补充：旧编辑器画布中心区域，连接画布初始化与容器尺寸。 | 0 |
| `src/views/Editor/CanvasDom/index.vue` | 补充：旧编辑器画布 DOM 容器与关联交互层。 | 0 |
| `src/views/Editor/CanvasFooter/components/ExportImage.vue` | 补充：旧编辑器位图导出参数面板，通过导出 hook 执行下载或转换。 | 0 |
| `src/views/Editor/CanvasFooter/components/ExportJSON.vue` | 补充：旧编辑器JSON 文档导出参数面板，通过导出 hook 执行下载或转换。 | 0 |
| `src/views/Editor/CanvasFooter/components/ExportPDF.vue` | 补充：旧编辑器PDF导出参数面板，通过导出 hook 执行下载或转换。 | 0 |
| `src/views/Editor/CanvasFooter/components/ExportPSD.vue` | 补充：旧编辑器PSD导出参数面板，通过导出 hook 执行下载或转换。 | 0 |
| `src/views/Editor/CanvasFooter/components/ExportSVG.vue` | 补充：旧编辑器SVG导出参数面板，通过导出 hook 执行下载或转换。 | 0 |
| `src/views/Editor/CanvasFooter/components/index.vue` | 补充：旧编辑器底栏导出面板选择器。 | 0 |
| `src/views/Editor/CanvasFooter/index.vue` | 补充：旧编辑器底栏，提供缩放和文件导出等操作入口。 | 0 |
| `src/views/Editor/CanvasHeader/index.vue` | 补充：旧编辑器顶部工具栏和项目操作入口。 | 0 |
| `src/views/Editor/CanvasICP/index.vue` | 补充：旧编辑器底部备案及站点信息展示。 | 0 |
| `src/views/Editor/CanvasLeft/Label/components/HelpPopover.vue` | 补充：旧编辑器帮助提示弹层。 | 0 |
| `src/views/Editor/CanvasLeft/Label/components/HotkeyDrawer.vue` | 补充：展示旧编辑器快捷键约定。 | 0 |
| `src/views/Editor/CanvasLeft/Label/index.vue` | 补充：旧编辑器素材分类标签和辅助入口。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/ChatgptPool.vue` | 补充：旧编辑器AI 文本面板，连接相关素材或编辑操作。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/CodePool.vue` | 补充：旧编辑器二维码和条码面板，连接相关素材或编辑操作。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/EditorPool.vue` | 补充：旧编辑器编辑工具面板，连接相关素材或编辑操作。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/ImageComponents/IllustrationCategory.vue` | 补充：旧编辑器插画分类展示与选择入口。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/ImageComponents/ImageCategory.vue` | 补充：旧编辑器图片分类展示与选择入口。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/ImageComponents/PixabayWaterfall.vue` | 补充：旧编辑器Pixabay 图片瀑布流展示与选择入口。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/ImagePool.vue` | 补充：旧编辑器图片面板，连接相关素材或编辑操作。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/LayerComponents/LayerDraggableCom.vue` | 补充：旧编辑器图层拖放容器，保持组合结构与画布层级同步。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/LayerComponents/LayerDraggableSelf.vue` | 补充：旧编辑器当前图层条目，保持组合结构与画布层级同步。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/LayerComponents/LayerDraggableSon.vue` | 补充：旧编辑器嵌套子图层列表，保持组合结构与画布层级同步。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/LayerPool.vue` | 补充：旧编辑器图层面板，连接相关素材或编辑操作。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/MaterialComponents/LinePool.vue` | 补充：旧编辑器线段预设素材，选择后创建对应画布对象。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/MaterialComponents/PathPool.vue` | 补充：旧编辑器路径形状预设素材，选择后创建对应画布对象。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/MaterialPool.vue` | 补充：旧编辑器图形素材面板，连接相关素材或编辑操作。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/TemplatePool.vue` | 补充：旧编辑器模板面板，连接相关素材或编辑操作。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/TextboxPool.vue` | 补充：旧编辑器文字面板，连接相关素材或编辑操作。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/components/ToolkitPool.vue` | 补充：旧编辑器辅助工具面板，连接相关素材或编辑操作。 | 0 |
| `src/views/Editor/CanvasLeft/Menu/index.vue` | 补充：根据当前工具选择素材面板。 | 0 |
| `src/views/Editor/CanvasLeft/Thumb/components/Template.vue` | 补充：单个页面缩略图，反映模板内容与选择状态。 | 0 |
| `src/views/Editor/CanvasLeft/Thumb/index.vue` | 补充：旧编辑器多页面缩略图列表及页面操作。 | 0 |
| `src/views/Editor/CanvasLeft/Thumb/mobile.vue` | 补充：移动端多页面缩略图列表。 | 0 |
| `src/views/Editor/CanvasLeft/index.vue` | 补充：旧编辑器左侧面板，组合分类标签、素材菜单与页面缩略图。 | 0 |
| `src/views/Editor/CanvasRight/Backgrounds/ElementFill.vue` | 补充：背景纯色或图片填充相关控件。 | 0 |
| `src/views/Editor/CanvasRight/Backgrounds/GradientFill.vue` | 补充：背景渐变填充参数面板。 | 0 |
| `src/views/Editor/CanvasRight/Backgrounds/GridFill.vue` | 补充：背景网格样式及配色面板。 | 0 |
| `src/views/Editor/CanvasRight/Backgrounds/index.vue` | 补充：旧编辑器背景填充方式选择及参数界面。 | 0 |
| `src/views/Editor/CanvasRight/CanvasStylePanel/Watermark/index.vue` | 补充：旧编辑器水印参数和预览操作面板。 | 0 |
| `src/views/Editor/CanvasRight/CanvasStylePanel/index.vue` | 补充：旧编辑器画布级尺寸和外观设置面板。 | 0 |
| `src/views/Editor/CanvasRight/Components/ElementBlend.vue` | 补充：旧编辑器选中对象的混合模式控件，通过画布状态更新对象。 | 0 |
| `src/views/Editor/CanvasRight/Components/ElementClip.vue` | 补充：旧编辑器选中对象的裁剪控件，通过画布状态更新对象。 | 0 |
| `src/views/Editor/CanvasRight/Components/ElementEffects.vue` | 补充：旧编辑器选中对象的效果控件，通过画布状态更新对象。 | 0 |
| `src/views/Editor/CanvasRight/Components/ElementFilter.vue` | 补充：旧编辑器选中对象的滤镜控件，通过画布状态更新对象。 | 0 |
| `src/views/Editor/CanvasRight/Components/ElementFlip.vue` | 补充：旧编辑器选中对象的翻转控件，通过画布状态更新对象。 | 0 |
| `src/views/Editor/CanvasRight/Components/ElementGradient.vue` | 补充：旧编辑器选中对象的渐变控件，通过画布状态更新对象。 | 0 |
| `src/views/Editor/CanvasRight/Components/ElementMask.vue` | 补充：旧编辑器选中对象的遮罩控件，通过画布状态更新对象。 | 0 |
| `src/views/Editor/CanvasRight/Components/ElementOpacity.vue` | 补充：旧编辑器选中对象的透明度控件，通过画布状态更新对象。 | 0 |
| `src/views/Editor/CanvasRight/Components/ElementOutline.vue` | 补充：旧编辑器选中对象的轮廓控件，通过画布状态更新对象。 | 0 |
| `src/views/Editor/CanvasRight/Components/ElementPatterns.vue` | 补充：旧编辑器选中对象的图案填充控件，通过画布状态更新对象。 | 0 |
| `src/views/Editor/CanvasRight/Components/ElementPosition.vue` | 补充：旧编辑器选中对象的位置控件，通过画布状态更新对象。 | 0 |
| `src/views/Editor/CanvasRight/Components/ElementShadow.vue` | 补充：旧编辑器选中对象的阴影控件，通过画布状态更新对象。 | 0 |
| `src/views/Editor/CanvasRight/Components/ElementStroke.vue` | 补充：旧编辑器选中对象的描边控件，通过画布状态更新对象。 | 0 |
| `src/views/Editor/CanvasRight/Components/ElementText.vue` | 补充：旧编辑器选中对象的文字控件，通过画布状态更新对象。 | 0 |
| `src/views/Editor/CanvasRight/EffectStylePanel/index.vue` | 补充：旧编辑器对象效果选择及参数面板。 | 0 |
| `src/views/Editor/CanvasRight/ElementStylePanel/BarCodeStylePanel.vue` | 补充：旧编辑器条码对象专用属性面板。 | 0 |
| `src/views/Editor/CanvasRight/ElementStylePanel/CircleStylePanel.vue` | 补充：旧编辑器圆形对象专用属性面板。 | 0 |
| `src/views/Editor/CanvasRight/ElementStylePanel/GroupStylePanel.vue` | 补充：旧编辑器组合对象专用属性面板。 | 0 |
| `src/views/Editor/CanvasRight/ElementStylePanel/ImageStylePanel.vue` | 补充：旧编辑器图片对象专用属性面板。 | 0 |
| `src/views/Editor/CanvasRight/ElementStylePanel/LineStylePanel.vue` | 补充：旧编辑器线段对象专用属性面板。 | 0 |
| `src/views/Editor/CanvasRight/ElementStylePanel/PathStylePanel.vue` | 补充：旧编辑器路径对象专用属性面板。 | 0 |
| `src/views/Editor/CanvasRight/ElementStylePanel/QRCodeStylePanel.vue` | 补充：旧编辑器二维码对象专用属性面板。 | 0 |
| `src/views/Editor/CanvasRight/ElementStylePanel/TextboxStylePanel.vue` | 补充：旧编辑器文本框对象专用属性面板。 | 0 |
| `src/views/Editor/CanvasRight/ElementStylePanel/index.vue` | 补充：按当前对象类型分发对应属性面板。 | 0 |
| `src/views/Editor/CanvasRight/LayerStylePanel/components/LayerDraggableCom.vue` | 补充：旧编辑器图层拖放容器，保持组合结构与画布层级同步。 | 0 |
| `src/views/Editor/CanvasRight/LayerStylePanel/components/LayerDraggableSelf.vue` | 补充：旧编辑器当前图层条目，保持组合结构与画布层级同步。 | 0 |
| `src/views/Editor/CanvasRight/LayerStylePanel/components/LayerDraggableSon.vue` | 补充：旧编辑器嵌套子图层列表，保持组合结构与画布层级同步。 | 0 |
| `src/views/Editor/CanvasRight/LayerStylePanel/index.vue` | 补充：旧编辑器图层树视图和层级交互。 | 0 |
| `src/views/Editor/CanvasRight/index.vue` | 补充：旧编辑器右侧属性面板，根据选区类型选择编辑控件。 | 0 |
| `src/views/Editor/CanvasTour/index.vue` | 补充：旧编辑器界面引导步骤与提示。 | 0 |
| `src/views/Editor/computer.vue` | 补充：旧编辑器桌面布局，组合顶部工具、素材区、画布和属性面板。 | 0 |
| `src/views/Editor/index.vue` | 补充：旧编辑器路由容器，选择桌面或移动端布局。 | 0 |
| `src/views/Editor/mobile.vue` | 补充：旧编辑器移动端布局，适配画布与操作面板。 | 0 |
| `src/views/Error/401.vue` | 补充：权限不足时的提示页和返回入口。 | 0 |
| `src/views/Error/404.vue` | 补充：找不到页面时的提示和导航入口。 | 0 |
| `src/views/Home/components/MainScene.vue` | 补充：旧首页的设计场景入口展示。 | 0 |
| `src/views/Home/components/MainSearch.vue` | 补充：旧首页搜索栏及搜索分类选择。 | 0 |
| `src/views/Home/components/MainTools.vue` | 补充：旧首页工具展示区域，展示项不等同于当前 Studio 已接入的工具能力。 | 0 |
| `src/views/Home/index.vue` | 补充：保留的旧版首页容器；当前站点首页由 Studio 路由承载。 | 0 |
| `src/views/OAuth/404.vue` | 补充：旧 OAuth 流程使用的找不到页面提示。 | 0 |
| `src/views/OAuth/github.vue` | 补充：旧 GitHub OAuth 回调页面；与内部账号登录接口分开维护。 | 0 |
| `src/views/Studio/AccountPage.vue` | 补充：账户设置页面：展示当前内部用户资料、存储占用及密码修改操作。 | 4 |
| `src/views/Studio/AiCanvas.vue` | 补充：AI 画布页面：左侧编辑、右侧描述与本地排版入口，复用作品编辑器保存流程。 | 5 |
| `src/views/Studio/DesignEditor.vue` | 补充：通用作品编辑页面：组合资源、图层、属性和历史面板，编辑状态由 useDesignEditor 管理。 | 4 |
| `src/views/Studio/JobsPage.vue` | 补充：异步任务中心页面，展示任务状态、详情和结果下载操作。 | 0 |
| `src/views/Studio/PhotoEditor.vue` | 补充：单图编辑页面，组合调整、滤镜、模板和文字面板，批量处理不在本页面内。 | 3 |
| `src/views/Studio/ToolPage.vue` | 补充：图片工具入口，根据路由选择创建、编辑、裁剪、抠图或批量工具。 | 0 |
| `src/views/Studio/ai.css` | 补充：通用编辑器 AI 入口及描述面板样式。 | 0 |
| `src/views/Studio/aiCanvas/CanvasAssistant.vue` | 补充：AI 画布描述面板：读取服务能力与推荐描述，向父页面提交排版意图。 | 2 |
| `src/views/Studio/aiCanvas/CanvasInspector.vue` | 补充：AI 画布的属性编辑面板，通过事件交给父级修改画布，避免自行保存作品。 | 0 |
| `src/views/Studio/aiCanvas/aiCanvas.css` | 补充：AI 画布三栏布局、工具栏和窄屏适配样式。 | 0 |
| `src/views/Studio/aiCanvas/localLayout.ts` | 补充：根据描述和参考图生成确定性的本地排版；输出可编辑图层，不调用 AI 模型。 | 3 |
| `src/views/Studio/aiDraft.ts` | 补充：在当前浏览器会话暂存 AI 描述及参考图片元数据，供入口与编辑页衔接。 | 2 |
| `src/views/Studio/batchGeometry.ts` | 补充：计算批量图片的目标尺寸、裁剪和留边参数，并限制输出像素规模。 | 3 |
| `src/views/Studio/batchImages.worker.ts` | 补充：在 Worker 内解码、缩放和编码单个批量任务，使用消息 ID 关联返回结果。 | 1 |
| `src/views/Studio/components/AccountAvatar.vue` | 补充：加载当前用户头像并管理临时预览地址，支持无头像时的默认展示。 | 0 |
| `src/views/Studio/components/AiEntry.vue` | 补充：首页 AI 创建弹层，展示文字描述和参考图入口，具体状态由 useAiEntry 管理。 | 0 |
| `src/views/Studio/components/BackgroundEraser.vue` | 补充：人像抠图操作界面，组合工具、背景选项与蒙版预览。 | 0 |
| `src/views/Studio/components/BatchExportForm.vue` | 补充：提交后端批量导出任务的表单，选择服务商和带版本的作品列表。 | 6 |
| `src/views/Studio/components/BatchImages.vue` | 补充：浏览器本地批量图片处理界面，管理队列、取消、逐项结果和 ZIP 下载。 | 7 |
| `src/views/Studio/components/CatalogTemplateCard.vue` | 补充：展示服务端模板摘要，处理封面失败和动效偏好，并向父级发出选择事件。 | 0 |
| `src/views/Studio/components/CreateDesign.vue` | 补充：创建设计弹层，组合三种创建方式及后台推荐画布尺寸。 | 0 |
| `src/views/Studio/components/DesignHistory.vue` | 补充：查询作品历史，预览或恢复旧版本，并提供历史文档本地备份。 | 5 |
| `src/views/Studio/components/DesignPreview.vue` | 补充：只读还原作品画布；素材通过访问票据加载，预览销毁时回收临时资源。 | 1 |
| `src/views/Studio/components/EditorAiPanel.vue` | 补充：通用编辑器的 AI 描述与参考图面板，读取可用服务并向父级发出任务意图。 | 3 |
| `src/views/Studio/components/EditorAppearance.vue` | 补充：描边与阴影表单，将参数变更交给编辑器统一校验和记入历史。 | 0 |
| `src/views/Studio/components/EditorImageAdjustments.vue` | 补充：图片亮度、对比度和饱和度控件，界面百分值由编辑层转换为滤镜数值。 | 0 |
| `src/views/Studio/components/EditorLayers.vue` | 补充：显示图层顺序与状态，向父级提交选择、重命名、显隐和锁定操作。 | 1 |
| `src/views/Studio/components/EditorProperties.vue` | 补充：选中对象属性面板，组合位置、尺寸、文字及图片裁剪相关控件。 | 1 |
| `src/views/Studio/components/EditorResources.vue` | 补充：分页检索公共或个人图片与字体资源，将选中资源交给编辑器插入。 | 3 |
| `src/views/Studio/components/EditorSelectionToolbar.vue` | 补充：选区快捷操作栏；仅发出复制、组合等操作事件，实际能力由父级校验。 | 0 |
| `src/views/Studio/components/ImageToolUpload.vue` | 补充：单图工具上传入口，校验图片并在登录后创建作品、进入对应编辑页面。 | 6 |
| `src/views/Studio/components/JobList.vue` | 补充：任务列表展示组件，分页与操作通过父级任务状态管理。 | 0 |
| `src/views/Studio/components/LiveCatalog.vue` | 补充：真实模板及专题目录视图，组合筛选、预览和登录后使用流程。 | 1 |
| `src/views/Studio/components/LoginPanel.vue` | 补充：内部账号登录表单，不开放自行注册；账号由公司管理员创建。 | 1 |
| `src/views/Studio/components/MyWorkspace.vue` | 补充：我的工作区界面，组合文件夹、作品预览、素材上传和操作确认弹窗。 | 5 |
| `src/views/Studio/components/PosterArt.vue` | 补充：示例海报视觉组件，用于静态展示，不承担真实作品保存。 | 0 |
| `src/views/Studio/components/StudioDialog.vue` | 补充：基于 Naive UI 的统一弹窗外壳，集中控制可见性、标题和关闭事件。 | 0 |
| `src/views/Studio/components/StudioHero.vue` | 补充：首页搜索与图片工具入口，将搜索及创建意图交给首页容器。 | 0 |
| `src/views/Studio/components/StudioHome.vue` | 补充：Studio 首页和工作区容器，协调导航、登录、搜索及创建弹层。 | 8 |
| `src/views/Studio/components/StudioIcon.vue` | 补充：内置 SVG 路径图标集合，统一站点图标尺寸和描边风格。 | 0 |
| `src/views/Studio/components/StudioPageHeader.vue` | 补充：Studio 内页标题与返回导航的公共展示组件。 | 0 |
| `src/views/Studio/components/StudioSidebar.vue` | 补充：站点侧边导航和账号入口，导航显隐不是服务端权限校验。 | 1 |
| `src/views/Studio/components/TemplateGallery.vue` | 补充：根据场景及关键词过滤内置示例模板卡片。 | 1 |
| `src/views/Studio/components/WorkspaceFiles.vue` | 补充：以卡片或列表呈现工作区条目，具体资源操作由父级处理。 | 1 |
| `src/views/Studio/components/WorkspaceFolders.vue` | 补充：文件夹列表与编辑弹窗，保存删除携带版本，加载结果使用序号隔离。 | 5 |
| `src/views/Studio/data.ts` | 补充：首页示例卡片和场景元数据；真实模板内容由模板目录接口加载。 | 1 |
| `src/views/Studio/designDocument.ts` | 补充：定义 Go 后端画布契约，统一空白文档、图片上传和图片作品初始化。 | 1 |
| `src/views/Studio/designFonts.ts` | 补充：按字体资源申请访问票据并加载 FontFace，以资源 ID 缓存加载任务。 | 0 |
| `src/views/Studio/editor.css` | 补充：通用作品编辑器工具栏、画布和属性区布局。 | 0 |
| `src/views/Studio/importPsd.ts` | 补充：协调 PSD Worker 解析、图片资源上传和画布创建，支持取消及进度反馈。 | 2 |
| `src/views/Studio/index.vue` | 补充：Studio 路由入口，仅组合首页容器；具体交互在 components 与 composable 中维护。 | 0 |
| `src/views/Studio/jobs.css` | 补充：任务中心状态展示和列表布局样式。 | 0 |
| `src/views/Studio/photo/PhotoAdjust.vue` | 补充：单图调整面板：编辑尺寸、旋转、背景和色彩参数，通过事件预览或应用。 | 5 |
| `src/views/Studio/photo/PhotoCrop.vue` | 补充：单图裁剪交互层：以归一化坐标表示选区，拖动结果交给父级处理。 | 4 |
| `src/views/Studio/photo/PhotoPresets.vue` | 补充：展示滤镜或排版预设，按后台配置隐藏选项，并保留基础原图入口。 | 0 |
| `src/views/Studio/photo/PhotoText.vue` | 补充：单图文字工具面板：发出添加、更新和删除文字事件，不直接操作文件存储。 | 0 |
| `src/views/Studio/photo/photo.css` | 补充：单图编辑的侧栏、画布、工具和响应式布局样式。 | 0 |
| `src/views/Studio/photo/photoModel.ts` | 补充：定义单图编辑参数、默认值和预设布局，供面板与渲染 Worker 共享。 | 2 |
| `src/views/Studio/photo/photoRender.worker.ts` | 补充：从原图应用裁剪、旋转、色彩与布局，返回渲染位图而不写入服务端。 | 0 |
| `src/views/Studio/photo/usePhotoEditor.ts` | 补充：单图编辑状态与生命周期，分别管理原图、预览渲染、文字图层、历史和保存导出。 | 22 |
| `src/views/Studio/portraitSegmentation.ts` | 补充：按需加载浏览器人像分割模型并生成蒙版；模型输出仍可由用户手工修正。 | 0 |
| `src/views/Studio/psdImport.worker.ts` | 补充：解析 PSD 图层并导出可导入位图，限制尺寸及内存规模，结果传回主线程上传。 | 3 |
| `src/views/Studio/psdImportTypes.ts` | 补充：定义 PSD 主线程与 Worker 的消息数据：导入模式、位图图层及解析结果。 | 3 |
| `src/views/Studio/studio-reference.css` | 补充：Studio 对参考设计布局的细节覆盖，顺序位于基础主题之后。 | 0 |
| `src/views/Studio/studio-theme.css` | 补充：Studio 共享设计变量及组件外观覆盖。 | 0 |
| `src/views/Studio/studio.css` | 补充：Studio 首页、导航及模板展示的基础布局样式。 | 0 |
| `src/views/Studio/studioTheme.ts` | 补充：Naive UI 的 Studio 主题覆盖，统一按钮、表单和弹窗视觉变量。 | 0 |
| `src/views/Studio/toolImages.ts` | 补充：图片工具共用的解码、Canvas 转 Blob 和下载函数，调用方负责图片处理流程。 | 0 |
| `src/views/Studio/tools.css` | 补充：图片工具入口和上传界面样式。 | 0 |
| `src/views/Studio/useAiEntry.ts` | 补充：管理 AI 入口的提示词、参考图和登录衔接，将草稿传递到编辑页面。 | 4 |
| `src/views/Studio/useCanvasEditing.ts` | 补充：把 Fabric 选中对象映射为属性表单，并集中执行图层变更、滤镜、裁剪和排序。 | 21 |
| `src/views/Studio/useCreateDesign.ts` | 补充：管理空白画布、导入图片和本地文件三种创建路径，读取后台推荐尺寸并提交作品。 | 5 |
| `src/views/Studio/useDesignEditor.ts` | 补充：作品编辑生命周期：资源还原、版本保存、撤销重做、图层编辑和导出，退出时释放资源。 | 37 |
| `src/views/Studio/useEditorSettings.ts` | 补充：读取后台编辑器展示配置，区分未加载、加载失败和管理员主动清空配置。 | 2 |
| `src/views/Studio/useJobCenter.ts` | 补充：分页读取任务、查看执行详情和下载结果，处理任务操作后的列表刷新。 | 7 |
| `src/views/Studio/useMyWorkspace.ts` | 补充：管理我的作品、素材、收藏和回收站列表，并维护预览图片的临时 URL。 | 7 |
| `src/views/Studio/usePortraitCutout.ts` | 补充：管理单张图片的自动蒙版、手动擦除恢复、历史记录和透明背景导出。 | 16 |
| `src/views/Studio/useStudioSession.ts` | 补充：公司内部用户的共享会话和 Go API 请求封装，访问令牌与 HttpOnly 刷新会话配合使用。 | 8 |
| `src/views/Studio/useTemplateCatalog.ts` | 补充：加载模板分类及专题，处理登录后收藏、使用模板和并发请求的旧响应隔离。 | 14 |
| `src/views/Studio/workspace.css` | 补充：我的工作区列表、文件夹和预览相关样式。 | 0 |
| `src/worker/pixi.ts` | 补充：处理旧编辑器的 Pixi 图像滤镜和遮罩消息，按任务返回处理结果。 | 0 |
| `tailwind.config.js` | 补充：Tailwind 扫描范围及主题扩展，避免动态类名未被扫描导致样式丢失。 | 0 |
| `tests/ai-canvas.cjs` | 补充：AI 画布浏览器回归，使用内存 API 数据验证创建、编辑、保存重开及窄屏展示。 | 0 |
| `tests/batch-images.cjs` | 补充：本地批量图片处理的浏览器回归，检查格式和尺寸输出。 | 0 |
| `tests/photo-editor.cjs` | 补充：单图编辑浏览器集成回归，依赖脚本指定的隔离 API 服务，不应连接公司业务库。 | 0 |
| `tests/photo-export.cjs` | 补充：使用内存 API 验证单图格式导出、预检、保存失败与导出结果上报。 | 0 |
| `tests/portrait-cutout.cjs` | 补充：人像抠图浏览器回归，检查工具交互和导出行为。 | 0 |
| `vite.config.mts` | 补充：Vite 开发服务器、别名、代理和生产构建入口配置。 | 0 |
