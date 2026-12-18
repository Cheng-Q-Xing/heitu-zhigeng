# 厚土知耕 · 吉林黑土地保护与智慧农业平台

课程《静态网站设计》期末作品，纯静态多页站点。

**线上访问：** https://cheng-q-xing.github.io/heitu-zhigeng/

## 打开方式

解压后进入本文件夹，双击 `index.html` 即可浏览，无需安装任何环境。

## 目录结构

```
heitu-zhigeng/
├── index.html      首页（轮播、数据、业务、图带、基地预览）
├── about.html      黑土之困（剖面图示、退化信号、政策时间线）
├── tech.html       技术体系（作业链条、七项技术、参数表）
├── data.html       数据看板（三张 Canvas 图表、基地数据表）
├── bases.html      示范基地（拼块布局、筛选重排、档案抽屉、键盘浏览）
├── learn.html      知耕课堂（三个页签、两个计算器）
├── gallery.html    影像档案（图带、网格灯箱、解说音频）
├── join.html       合作申请（表单校验、编号回显）
├── css/style.css   全站样式（配色变量、组件、响应式断点）
├── js/data.js      数据层（指标、图表数据、基地、影像、课程）
├── js/main.js      交互层（轮播、计数、图表、筛选、页签、计算器、表单）
├── images/         十一张田间配图（JPG）
├── media/          田间解说音频（WAV）
└── .nojekyll       用于 GitHub Pages 部署
```

## 技术说明

原生 HTML / CSS / JavaScript，无框架、无外链。图表用 Canvas 手绘，交互统一走事件委托，支持键盘操作（方向键、Enter、Esc）与窄屏自适应。

部署到 GitHub Pages：把本文件夹内所有文件上传到仓库根目录即可访问。

站内数据为课程作业整理的教学演示数据，配图为 AI 生成素材，不含他人水印。