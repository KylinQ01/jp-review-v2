# v2.3 变更记录 · 侧栏导航与页面切换动效重做

> 反馈：点左侧菜单，选项出来的动画太生硬。
> 处理：把「点菜单 → 出内容」拆成三段连贯动作——底块滑过去、内容从点击处晕开并带方向地浮入、到位后收尾。

## 1. 侧栏选中底块滑动（.nv-ind）

- 原来：选中项只有 `background` 硬切 + 3px 金条 `scaleY` 生长。
- 现在：`paintNav()` 里给 `#nav` 注入一块独立的渐变底块 `.nv-ind`，按目标项的行高/偏移做 FLIP 滑动：
  - 起始位置直接写进标签内联样式，插入 DOM 后再切到目标，过渡从**上一项**出发（不会从顶部或 0 开始）；
  - 时长 460ms，缓动 `cubic-bezier(.3,1.22,.42,1)`（带一点过冲回弹）；
  - 滑动中底块内层 `i` 播放 `indStretch`（拉伸高光）；到位后自动移除 `moving`；
  - 行高自适应：桌面 42px、1024–1279 图标轨 46px；窗口宽度变化后 100ms 重排底块；
  - 首次绘制直接摆好位置，不播滑动；`prefers-reduced-motion` 下直接到位（`transition:none`）。
- 选中项本身：图标 `nvIcoOn` 弹跳、文字 `nvLabelOn` 从左侧滑入、角标 `nvBadgeOn` 弹入；金条保留 `navBar` 生长并加金色柔光。
- 悬停/按下：悬停有斜向光带 `nvSweep`；导航项加入涟漪选择器，按下有 `.rip` 扩散。

## 2. 页面切换（router → pageEnterFx）

- **方向感**：记录切换前后的栏目在侧栏的顺序差——往下点菜单，内容从下往上浮入；往上点，内容从上往下落入（`.pg[data-enter="up"]` → `pgRiseUp`）。同栏目子页（课程 → 某一课、单词表 → 闪卡）不反向，沿用默认上浮。
- **入场升级**：`pgRise` 从 `translateY(10px)` 改为 `translate3d(0,24px,0) scale(.982) + blur(7px)` → 清晰归位；时长 540ms，缓动 `cubic-bezier(.16,.84,.3,1)`；子块错峰 40ms 递增、封顶 260ms（全部在 800ms 内结束）。`pgRiseUp` 为 `-22px`。
- **墨染晕开层 `.pg-wash`**（只在 `router` 换页时插入，780ms 自动移除，`pointer-events:none`）：
  - `i`：以当前选中菜单项中心为圆心的径向蓝染光斑，`scale(.2) → 54`、透明度衰减（`inkSpread` 700ms）；
  - `b`：一条斜向光带从左扫到右（`pgSweep` 680ms），和晕开叠加成「染液铺开」的过渡；
  - 移动端侧栏隐藏时回落为视区左上角起晕；夜染主题有对应低亮度配色。
- 减弱动效：不插入 `.pg-wash`，`.pg > *` 直接 `animation:none`，内容瞬时可见。

## 3. 涉及文件

| 文件 | 改动 |
| --- | --- |
| `app.js` | `paintNav` 重写（`.nv-ind` + FLIP 滑动 + 首次直接定位）；新增 `navIndex()`、`pageEnterFx()`；`router()` 记录 `prevNavId` 并在 `paintChrome` 后计算方向、调用 `pageEnterFx`；`resize` 监听重排底块；`RIP_SEL` 加入 `.nv`。 |
| `style.css` | `.nav` 相对定位、`.nv` 溢出裁剪与层级、`.nv.on` 去硬背景；9.1 节 `pgRise/pgRiseUp` 升级；新增 9.14 节（`.nv-ind` / `indStretch` / `nvSweep` / `nvIcoOn` / `nvLabelOn` / `nvBadgeOn` / `.pg-wash` / `inkSpread` / `pgSweep`）；夜染与减弱动效对应规则。 |
| `_qa/nav.js` | 新增 19 条断言 + 截图脚本（`_qa/after-v2.3/`）。 |
| `_qa/after-v2.3/` | `nav-glide-mid.png`（底块途中）、`nav-grammar-in.png`、`nav-kana-up.png`、`nav-night-mid.png`、`nav-rail-mid.png`（图标轨）、`nav-m-lessons.png`（移动端）。 |

## 4. 回归结果（2026-12-25）

```text
flow.js   48/48   功能 / 持久化 / 导入导出 / 移动端 / 减弱动效
motion.js 34/34   v2.1 动效（pgRise 名称、错峰、结束后不透明、侧栏 navBar 均保留）
game.js   46/46   v2.2 游戏化
nav.js    19/19   v2.3 导航与页面切换（新增）
合计 147 条断言全部通过；1440 / 1180（图标轨）/ 390 / 320 无横向溢出、无控制台错误。
```

`nav.js` 覆盖：底块初始位置与缓动、点击涟漪、FLIP 途中位置轮询（视觉 y 严格介于旧/新位置之间）、`indStretch`、选中项图标/文字动画、`.pg-wash` 的 `inkSpread + pgSweep`、`pgRise` 模糊上浮中途状态、到位对齐、780ms 后移除晕染层且内容清晰、往上点菜单切到 `pgRiseUp`、同栏目子页不反向、夜染主题、1180px 图标轨 46px 行高重排、减弱动效无晕染且瞬时可见、移动端底栏切换。