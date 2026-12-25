# Merry Christmas · To Wendy

[打开圣诞树](https://xieerxuan.github.io/christmas-tree/)

点 **Release Chaos** 让彩球、灯光和照片散开，镜头随之缓慢环绕。拖动可改变视角，滚轮或双指可缩放。点 **Form the Tree** 重新聚成圣诞树。

金线连接 17 张拍立得的上沿，随照片移动。点照片放大，再点一次翻面，点空白处返回。右上角的音符控制《平安夜》。

页面打开后会加载手势识别模型并请求摄像头权限。允许后，向镜头张开手掌即可让雪落下。拒绝不影响其他功能。模型从 jsDelivr 和 Google Storage 加载，画面在浏览器本地处理。

## 开发与发布

使用 Node.js 22 或 24，在仓库根目录运行 `npm ci` 和 `npm run dev`。本地路径为 `/christmas-tree/`。

- `npm run build` 先检查 TypeScript 类型，再将静态文件输出到 `dist/`。
- `npm run preview` 可在本地检查生成的网站。
- `npm run deploy` 将生产构建推送到 `gh-pages`。GitHub Pages 从这个分支的根目录发布。源码保存在 `main`。
- 页面使用 React Three Fiber、Three.js 和 WebGL 2。`utils.ts` 计算原版位置，`components/Polaroid.tsx` 处理照片的朝向与翻面，`components/GoldWire.tsx` 读取挂点绘制金线。

## 资源

- 原照片和字体保留在 `originals/`。替换照片时请按 EXIF 转正，保留宽高比，导出长边不超过 1800 像素的 `编号.webp`，放入 `public/prints/`。
- 拍立得使用原始 TTF 字体。页面标题和副标题使用本地 Great Vibes 和 Pacifico。Pacifico 字体授权见 `public/fonts/Pacifico-OFL.txt`。
- 环境光使用原有 Drei 的 [lobby 贴图](https://raw.githack.com/pmndrs/drei-assets/456060a26bbeb8fdf79326f224b6d99b8bcce736/hdri/st_fagans_interior_1k.hdr)，随页面部署。
- `public/silent-night.mp3` 为 Franz Xaver Gruber 的《平安夜》，据 J. Freeman Young 编《Carols for Christmas Tide》（纽约，1859 年）[第 1 首乐谱](https://www.hymnsandcarolsofchristmas.com/Hymns_and_Carols/Images/JF_Young/C-Tide-03-High.jpg) 演奏，使用钢琴和钢片琴音色。
