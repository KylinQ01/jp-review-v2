# 回归测试与演示录制

本目录是「蓝染日课」的浏览器端自动化检查脚本，使用 [Playwright](https://playwright.dev/) 驱动本机 Edge / Chromium 加载 `file://` 页面，不修改任何学习数据文件（每次启动用全新的临时上下文，并通过 `preset.js` 预置 localStorage 存档）。

## 目录内容

| 文件 | 作用 |
| --- | --- |
| `flow.js` | 全流程可用性回归（导航、课程、单词、语法、测验、附录、导入导出等，48 项断言） |
| `nav.js` | 导航与路由回归（侧栏、移动端底栏、抽屉、深链，19 项断言） |
| `motion.js` | 动效回归（首屏入场、导航拖尾、冲击波、回弹、减弱动效开关与系统设置不影响默认动效，39 项断言） |
| `game.js` | 游戏化回归（XP、等级、连击、里程碑、音效开关，46 项断言） |
| `page.js` | 各页面结构 / 响应式 / 降级路径回归（35 项断言） |
| `quiz-levels.js` | 简单/中等/困难三档分池与抽题、24 课单词测试入口（15 项断言） |
| `features.js` | 听写/拼写输入题、弱项专练、N5 模拟考试、学习路线图、成就与 5 套主题、朗读语速/重复、跟读录音自评、PWA 安装与断网离线、移动端适配（47 项断言，内含本地 HTTP 静态服务器验证 Service Worker 离线） |
| `snap-v4.js` | v4.0「光感靛蓝」桌面 / 移动 / 夜染整页截图 |
| `snap-motion.js` | 动效关键帧截图 |
| `demo-record.js` | 演示动图录屏脚本（输出 webm 到 `tests/out/demo-raw/`） |
| `preset.js` | 测试注入脚本，提供 `__CORRECT` 等辅助函数 |
| `out/` | 运行产物（已忽略，不提交） |

七套回归脚本当前共 **249 条断言，全部通过**（48 + 19 + 39 + 46 + 35 + 15 + 47）。

## 运行环境

- Node.js 18+
- `playwright-core@1.49.1`
- Microsoft Edge（默认路径 `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`，可用环境变量 `EDGE_PATH` 覆盖）
- 无浏览器时，`playwright-core` 需要指向任意 Chromium 内核可执行文件

安装依赖（不需要在项目里生成 `node_modules`）：

```powershell
mkdir "$env:TEMP\jpqa" -Force
Set-Location "$env:TEMP\jpqa"
npm init -y
npm install playwright-core@1.49.1
```

## 运行

```powershell
Set-Location <项目根目录>
$env:NODE_PATH = "$env:TEMP\jpqa\node_modules"
node tests\flow.js
node tests\nav.js
node tests\motion.js
node tests\game.js
node tests\page.js
node tests\quiz-levels.js
node tests\features.js
```

每条脚本结尾输出 `SUMMARY pass=<n> fail=<n>`，任一行 `FAIL` 会附带失败断言与现场信息。截图输出到 `tests/out/after-v3.0/`、`tests/out/v4-shots/`。

## 重新录制演示动图

```powershell
$env:NODE_PATH = "$env:TEMP\jpqa\node_modules"
node tests\demo-record.js
```

脚本会把 7 个场景录成 `tests/out/demo-raw/*.src.webm`（桌面 1440×900、移动 390×844）。GIF 转码需要 ffmpeg（可用 `pip install imageio-ffmpeg` 获取可执行文件），例如：

```powershell
ffmpeg -y -ss 0.1 -t 9.45 -i tests\out\demo-raw\hero.src.webm -vf "fps=9,scale=820:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=80[p];[b][p]paletteuse" assets\demo\hero.gif
```

其余场景的裁剪起点、时长、宽度与色数见 `demo-record.js` 顶部注释与历史提交说明，可按需微调。