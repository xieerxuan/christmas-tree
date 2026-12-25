# Merry Christmas · To Wendy

[打开圣诞树](https://xieerxuan.github.io/christmas-tree/)

拖动旋转，滚轮或双指缩放。点「展开照片」沿一串灯查看 17 张拍立得。点开照片后，轻点翻面，左右滑动或按方向键换图，按 Esc 或点空白处返回。

右上角的音符控制原创配乐《Snowfall》，雪花切换落雪。点手掌并确认开启摄像头后，张开手掌即可让雪落下。手势模型按需从 jsDelivr 和 Google Storage 加载，画面在本地处理。离开标签页会停止摄像头。

## 开发与发布

使用 Node.js 22 或 24，在仓库根目录运行 `npm ci` 和 `npm run dev`。本地路径为 `/christmas-tree/`。

- `npm run build` 先检查 TypeScript 类型，再将静态文件输出到 `dist/`。
- `npm run preview` 可在本地检查生成的网站。
- `npm run deploy` 将生产构建推送到 `gh-pages`。GitHub Pages 从这个分支的根目录发布。源码保存在 `main`。
- `album.ts` 定义照片顺序、祝福语、相册布局和树上的螺旋线。`scene/` 负责 WebGL 场景，`components/` 负责浏览与交互。

## 资源维护

- 原照片和字体保留在 `originals/`，不随网站构建。网站使用 `public/prints/` 中的 WebP。替换照片时请按 EXIF 转正，导出长边 320 像素的 `编号-small.webp` 与长边不超过 1800 像素的 `编号.webp`，保留宽高比。
- 书法字体按页面现有文字做了子集化。增加文字时可从 `originals/fonts/` 重新导出对应 WOFF2，其他字符由系统字体显示。
- `public/snowfall.mp3` 是带交叉淡化的循环版本，点击音乐按钮才加载。
- 不支持 WebGL 2 的设备直接显示相册。系统开启「减少动态效果」后，页面停止自动旋转并跳过转场。
