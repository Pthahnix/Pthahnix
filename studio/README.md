# Pthahnix · Motion studies

[观看 40 秒连播视频](https://raw.githubusercontent.com/Pthahnix/Pthahnix/main/studio/preview/motion-studies.mp4)　·　[查看五版对照图](preview/motion-studies.jpg)　·　[打开离线预览文件](index.html)

每版循环 8 秒，英文自述每 4 秒切换一次。想逐帧看细节，可以在 GitHub 的 [index.html](index.html) 页面点 **Download raw file**，用支持 WebGL 2 的浏览器打开下载的文件。Three.js、动画和字体都内置在文件中，无需安装。实时画面为 1600 × 600，连播视频为 1280 × 480。

![五版动画的首帧和视频起始时间](preview/motion-studies.jpg)

## 离线预览

| 按键 | 作用 |
| --- | --- |
| 1 到 5 | 选择版本 |
| ← 和 → | 上一版和下一版 |
| 空格 | 暂停或继续 |
| F | 进入或退出全屏 |

拖动时间轴可逐帧查看。桌面版的「GitHub 宽度」用于模拟 896 像素宽的展示区。系统启用减少动态效果时，页面默认暂停。

## 修改与复现

在 `studio` 目录下用 Node.js 22 或更新版本运行 `npm ci`，修改 `src` 下对应的文件后运行 `npm run build`。每个场景的两句英文都在该文件末尾的 `captions` 调用中。

| 编号 | 场景 | 源文件 |
| --- | --- | --- |
| 01 | Conjunction | [conjunction.js](src/conjunction.js) |
| 02 | Inheritance | [inheritance.js](src/inheritance.js) |
| 03 | The Witness | [witness.js](src/witness.js) |
| 04 | Substrate | [substrate.js](src/substrate.js) |
| 05 | Runaway | [runaway.js](src/runaway.js) |

`npm test` 验证循环衔接、离线加载和交互。脚本会查找 Edge、Chrome 或 Chromium，也可以通过 `BROWSER_PATH` 指定可执行文件。

`npm run review` 通过 FFmpeg 输出五版对照图和带章节的连播视频到 `studio/preview/`，全尺寸视频位于本地的 `presentations/`。若 FFmpeg 未加入 PATH，可将 `FFMPEG_PATH` 设为可执行文件路径。

视频和静帧只取自动画画布。预览控件不会出现在导出的画面中。
