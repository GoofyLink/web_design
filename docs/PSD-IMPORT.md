# PSD 导入

入口：创建设计 → 打开本地（也可在“导入图片”选择 PSD）。图片编辑上传页提供“导入 Photoshop PSD 文件”链接。

## 支持范围

- RGB、8 位、PSD v1 文件，最大 50 MB；不支持 PSB、CMYK、16/32 位。
- 画布和单图层宽高最多 8192，单幅不超过 4000 万像素。
- 保留图层：最多 100 个图层和分组、累计 5000 万图层像素；分组展开成独立图片图层，保留名称路径、顺序、坐标、不透明度及显隐。文字、形状、智能对象采用文件中缓存的像素，因此不是可编辑文字或矢量对象。
- 复杂蒙版、剪贴、调整图层、混合模式、图层效果或分组透明度会提示切换“合成图片”，不静默忽略。合成模式使用 PSD 保存的整体预览，请在 Photoshop 开启最大兼容性后保存。
- 原始 PSD 不长期存储；浏览器解析后将各层 PNG 上传到当前用户的素材库，并创建 Fabric 作品。后续保存、导出、权限和额度沿用现有接口。可导出本站 JSON、PNG、JPG，不能回写 PSD。
- 分层模式会生成工作台封面。PSD 色彩配置文件和 Photoshop 字体排版不参与重算，不承诺专业印刷色彩一致。

## 实现与参考

选用 [ag-psd](https://github.com/Agamnentzar/ag-psd) 34.2.3，MIT 代码许可。其 README 的 Browser / Reading 和不可信文件处理章节用于实现参考。未复制仓库中的图片素材。

其他调研案例：

- [WEBTOON PSD 解析库](https://github.com/webtoon/psd)，[浏览器示例源码](https://github.com/webtoon/psd/tree/main/packages/example-browser)，[演示](https://webtoon.github.io/psd)。
- [psd.js](https://github.com/meltingice/psd.js)。

解析器在独立 Worker 中按需加载。先检查文件头、颜色模式与文档尺寸，再以 rawData 模式读取结构，校验图层数量、尺寸和累计像素后逐层解码。Worker 超时或离开导入组件时会终止，上传中止信号同时传给请求。PNG 素材经后端现有验证后使用 asset:ID 写入文档，不保存 blob 或外链地址。

未完成的上传可能留在当前用户的素材库中，可在“我的 → 上传”管理；作品创建请求沿用幂等键，网络异常后重试不会重复创建已成功的作品。

## 验证

后端仓库 `app/design/tests/ui/psd-import.cjs` 在隔离数据库生成原创小型 PSD，用真实浏览器验证导入、分组显隐、名称/位置/透明度/顺序、编辑后保存刷新、封面、PNG 导出像素，以及复杂图层降级和非法文件拒绝。测试不依赖第三方作品。
