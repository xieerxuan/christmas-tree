# Merry Christmas · To Wendy

[打开圣诞树](https://xieerxuan.github.io/christmas-tree/)

点 **Release Chaos** 让装饰球和灯点散开，镜头会缓慢环绕，彩球随金线的明暗轻轻起伏。拖动可改变视角，滚轮或双指可缩放。点 **Form the Tree** 重新聚成圣诞树。系统开启“减少动态效果”时，自动环绕和呼吸动画会关闭。

17 张拍立得固定在同一根金线上，正面沿树的中心轴向外。点照片放大并暂停环绕，再点一次翻面。左右按钮和方向键可以切换照片。点空白处或按 Esc 返回。

右上角的音符控制《平安夜》，雪花切换落雪。点手掌并允许使用摄像头后，向镜头张开手掌即可让雪落下。手势模型按需从 jsDelivr 和 Google Storage 加载，画面在本地处理。离开标签页会停止摄像头。

## 开发与发布

使用 Node.js 22 或 24，在仓库根目录运行 `npm ci` 和 `npm run dev`。本地路径为 `/christmas-tree/`。

- `npm run build` 先检查 TypeScript 类型，再将静态文件输出到 `dist/`。
- `npm run preview` 可在本地检查生成的网站。
- `npm run deploy` 将生产构建推送到 `gh-pages`。GitHub Pages 从这个分支的根目录发布。源码保存在 `main`。
- 页面使用 React Three Fiber、Three.js 和 WebGL 2。`constants.tsx` 定义照片和留言，`components/ChristmasTree.tsx` 管理树形与展开状态，`utils.ts` 计算金线、照片朝向和装饰球位置。

## 资源

- 原照片和字体保留在 `originals/`。替换照片时请按 EXIF 转正，导出长边 320 像素的 `编号-small.webp` 与长边不超过 1800 像素的 `编号.webp`，保留宽高比，放入 `public/prints/`。
- 手写字体按现有文字做了子集化。增加文字时可从 `originals/fonts/` 重新导出 WOFF2。Pacifico 字体授权见 `public/fonts/Pacifico-OFL.txt`。
- 环境光使用原有 Drei 的 [lobby 贴图](https://raw.githack.com/pmndrs/drei-assets/456060a26bbeb8fdf79326f224b6d99b8bcce736/hdri/st_fagans_interior_1k.hdr)，随页面部署。
- `public/silent-night.mp3` 为 Franz Xaver Gruber 的《平安夜》，据 J. Freeman Young 编《Carols for Christmas Tide》（纽约，1859 年）[第 1 首乐谱](https://www.hymnsandcarolsofchristmas.com/Hymns_and_Carols/Images/JF_Young/C-Tide-03-High.jpg) 演奏，使用钢琴和钢片琴音色。
