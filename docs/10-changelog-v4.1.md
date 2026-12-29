# v4.1 动效增强更新日志（2026-12-29）

在 v4.0「光感靛蓝」视觉体系上保留全部功能与动效契约，只补强用户点名的三类动效，并修掉一处会遮挡反馈的旧问题。

## 1. 每次进入网页的入场动效

- 启动时给 `<html>` 加 `boot-in` 类（1.5s 后自动移除，`prefers-reduced-motion` 下不加），首屏同步编排：
  - 左侧栏整体左滑淡入（`sideIn` .68s）
  - 品牌「あ」标记缩放旋转弹出（`brandIn` 带回弹）
  - 8 个导航项逐项左滑错峰落位（`nvIn`，延迟 .22s→.57s）
  - 侧栏底部等级/连击卡片跟进入场
  - 顶栏下探（`topIn`）、主内容整页揭幕（`viewIn` 带轻微模糊消散）、移动端底栏上浮弹入（`tabbarIn`）
- 整页内容入场 `pgRise / pgRiseUp` 加强：位移 18/16px→26/24px，模糊 6px→11px，并带 `scale(.975)` 回弹。

## 2. 左侧菜单选中切换动效

- 指示块滑动时新增「选择光带拖尾」`.nv-trail`：从旧位置拉到新位置并渐隐（`nvTrail`），由 `paintNav` 在滑动时动态创建、720ms 后移除。
- 选中项 `.nv.on` 新增：光晕脉冲（`nvGlow`）、整行渐变扫光（`::after` `nvOnFlash`，使用 `background-position` 不改变布局与几何）、文字微光；图标/标签沿用 `nvIcoOn` / `nvLabelOn`。
- 指示块滑动中 `.nv-ind.moving` 叠加青紫双色辉光。
- 移动端底栏选中图标新增弹跳（`.tb-item.on .tb-ico` → `tbPop`）。
- 未对 `.nv.on` 本身加 `transform`，保证导航 QA 对行高与底块坐标的测量不受影响。

## 3. 测验 / 速查 / 复习选对冲击动效

- 新增 `fxImpact(el, kind)`：在命中元素中心生成双层扩散光环（绿 + 靛蓝 / 连击或升阶为金色 + 白）、白核爆闪与中心高光扩散（`.fx-impact` + `fxRing / fxBurstCore / fxHit`）。
- 新增 `punchEl(el)`：卡片「受力回弹」（`cardPunch`：1 → 1.032 → .994 → 1）。
- 测验 `answerQuiz` 答对：必出 `fxFlash('ok')` 全屏绿光、`fxImpact`（连击≥2 为金色）、粒子由 15/26 颗加量提速至 24/36 颗、答对选项冲击、卡片 punch；保留 `.opt.right` `optRight`、`.opt-ok` `okPop`。
- 复习 `gradeFlash(ok)`：必出 `fxFlash('ok')`、`fxImpact`（升阶为金色）、粒子加量至 22/34 颗，并改为在切到下一张卡之后再触发，冲击波与 XP 飘字落在新卡上。
- 速查类页面同源：假名识读 / 听音 / 单词 / 例句测验全部走 `answerQuiz`，五十音自测同一反馈。

## 4. 顺带修复

- 同页原地重绘（答题判定、翻到下一张闪卡）此前会重播整页 `.pg > *` 的模糊上浮入场，把冲击动效糊住。新增 `SAME_VIEW` 标记与 `.pg.same > *:not(.flash-wrap)` 规则：骨架不再重播入场，只保留选项/闪卡自身的局部动画（`.flash-wrap` 的 `cardInNext` 仍生效）。
- 降级路径（无 View Transition）五十音行滑入时长 .4s→.34s、延迟步长 28→22ms（最多 6 档），消除 600ms 收尾断言的临界抖动。

## 5. 验证

- 五套回归全绿：flow 48/48、nav 19/19、motion 34/34、game 46/46、page 35/35（合计 182/182，page 连续两次通过）。
- 新增 `_qa/snap-motion.js`：巡检首屏入场中段、侧栏切换拖尾、测验答对、复习记住四个状态并截图到 `_qa/v4-shots/fx-*.png`，`ERRS []`。
- `_qa/snap-v4.js` 复跑通过，`ERRS []`。

## 文件改动

- `style.css`：新增「11.5 进场 / 切换 / 选对冲击」段；加强 `pgRise / pgRiseUp`；新增 `.pg.same` 静默重绘规则；调整降级行滑入节奏。
- `app.js`：`boot` 加 `boot-in`；`paintNav` 加拖尾；新增 `fxImpact / punchEl`；`answerQuiz / gradeFlash` 接入冲击反馈；`setView` 支持 `SAME_VIEW`；`renderReview / renderQuizSession` 标记同页重绘。
- `_qa/snap-motion.js`（新增）、`_qa/page.js`（降级断言补充失败明细）。