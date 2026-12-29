# v2.2 变更记录 · 游戏化激励 + 炫酷动效

> 主题：把「复习」做成有反馈、有奖励、有升级感的循环——让用户有持续学下去的动力，而不是只看动画。
> 仍为纯静态站点（原生 HTML/CSS/JS），无外部依赖、无外部音频/图片；localStorage key 仍为 `jph_review_v1`，旧档自动兼容。

## 1. 游戏化数据（新增字段）

存档新增：

```jsonc
{
  "game": { "xp": 0, "comboBest": 0, "dailyBonus": "" },
  "prefs": { "autoSpeak": true, "sfx": true }
}
```

- **老存档迁移**：读档时若没有 `game` 字段，按已有进度折算初始经验，避免老用户从 Lv.1 重来：
  `xp = 已染课数 × 40 + 掌握词数 × 8 + min(答题正确数, 400) × 6`
  （MID 预设折算后为 1164 XP = Lv.6「蓝染师」；v1 老档同样可用）。
- **等级**：`xpNeed(lv) = 100 + (lv - 1) × 50`（Lv.1→2 需 100，Lv.2→3 需 150 …），上限 Lv.30。
- **称号表**：初识蓝染 → 染坊学徒 → 见习染匠 → 小染匠 → 熟练染匠 → 蓝染师 → 染色名匠 → 蓝染大师 → 一代宗匠 → 蓝染传说。

## 2. 经验（XP）规则

| 行为 | 奖励 |
| --- | --- |
| 闪卡「记住了」 | +10 XP |
| 闪卡「还没记住」 | +3 XP（练了就有） |
| 测验答对一题 | +10 XP，连击加成 `min(10, (连击-1)×2)`（×2 +2、×3 +4 … ×6 起 +10 封顶） |
| 测验答错 | 0 XP，连击清零 |
| 标记「读完一课」 | +40 XP |
| 完成一组测验 | +20 XP；满分（10/10）改为 +50 XP |
| 今日日课三项全清 | +50 XP（每天只发一次，`game.dailyBonus` 存当天日期） |

统一入口 `grantXP(amount, label, opt)`：落盘 → +XP 飘字 → 刷新 HUD/等级卡 → 音效 → 若跨级则排队播放升级演出（`pointer-events:none`，约 2.5s 自动退场；多级连升依次播放）。减弱动效模式下跳过所有演出，改用 toast 提示「升级！Lv.X · 称号」。

## 3. 连击（测验）

- `QUIZ.combo` 答对递增、答错清零；`QUIZ.prevCombo` 记录上一题连击；`game.comboBest` 记录历史最高并落盘。
- 测验卡头部（`.qz-top`）出现连击徽章：`连击 ×N`（火焰图标 + 弹簧弹入 `comboPop`，颜色金→朱渐变），答错时显示灰态 `连击中断 ×N`（`comboBroke` 抖动）。
- 测验结果页展示本组获得 XP（`.qdone-xp`，如「+146 XP 本组奖励 / 满分加成」）。

## 4. 视觉与动效

- **全屏彩纸/粒子画布 `#fxc`**（Canvas 2D，粒子上限 420，DPR≤2，无粒子时自动停 rAF、零空闲开销）：
  - 闪卡记住（染阶提升时 26 粒 + 绿色屏幕边缘闪光 `.fx-flash.ok`）、读课标记（30 粒 + 彩纸雨 34 + 印章）、答对选项（15 粒，连击 ≥3 时 26 粒 + 闪光）、答错（红色边缘闪 `.fx-flash.bad` + 少量红橙粒）、满分 / 日课全清 / 升级（彩纸雨 70–100）。
- **+XP 飘字 `.xp-pop`**：金橙大字 + 行为标签胶囊（如「+12 XP · 连击 ×2 · 加成 +2」），连发时自动错开 30px，≤1s 自动清理。
- **首页等级卡 `.lvlcard`**：
  - 旋转 conic 渐变描边（`spinSlow`）、内层光扫（`lvlSheen`）、等级圆徽（虚线旋转环 + 光环脉冲 `orbPing`）、经验条渐变 + 流光（`xpShine`）并用 `--v` 平滑增长、等级提升时 `bump` 弹跳；
  - 右侧「最高连击 ×N」；下方文案提示「再获得 N XP 升到 Lv.X · 称号」。
- **顶栏 HUD `.lvlchip`**：`Lv.6 + 迷你经验条`，点击回概览，获得经验时弹跳；<768px 隐藏（移动端侧栏底部 `.sf-lv` 与首页等级卡仍可见）。
- **任务卡奖励标签 `.task-xp`**（+10 XP/词、+40 XP、+10 XP/题）；冷启动首页 `.cold-xp` 说明奖励规则。
- **3D 倾斜 `.tilt`**：`.qcard / .qcard-btn / .flash / .lvlcard` 在鼠标移动时做 `perspective(900px) rotateX/rotateY` 跟随（仅 `(hover:hover) and (pointer:fine)` 且非减弱动效），指针离开/页面切换即复位。
- 夜染主题 (`html[data-theme="night"]`) 下等级卡、HUD、飘字均有对应配色覆盖。
- `prefers-reduced-motion: reduce`：`#fxc / .fx-flash / .xp-pop / .lvl-overlay` 全部不显示，`.tilt` 不生效，经验、等级、连击、音效开关逻辑照常。

## 5. 音效（Web Audio 合成，无外部文件）

- `ensureAudio()` 在首次 `pointerdown` / `keydown` 时创建并 resume `AudioContext`（遵守浏览器自动播放策略，不会提前报错）。
- `sfx(name)` 全部用振荡器 + 增益包络合成，音量峰值 ≤0.08，`try/catch` 兜底：
  `flip 翻卡 / grade 记住且升阶 / good 答对 / combo 连击（音高随连击 ×1.06 递增）/ bad 答错 / soft 没记住 / seal 落章 / finish 完成 / levelup 升级琶音`。
- 偏好开关：`导入导出` 页「游戏音效」`data-act="toggle-sfx"`（`prefs.sfx`，默认开启），`syncPrefs()` 同步所有开关状态；关闭后立即静音。

## 6. 涉及文件

| 文件 | 改动 |
| --- | --- |
| `app.js` | 第 2 节：`blank/norm` 增加 `game`、`prefs.sfx` 与经验折算；`syncPrefs`；第 4.9 节：等级/XP/连击/粒子/飘字/升级演出/音效/3D 倾斜；挂接 `renderHome / heroCold / taskRow / paintTop / paintFoot / markLearned / flipCard / gradeFlash / renderReviewDone / startQuiz / renderQuizSession / answerQuiz / quizNext / renderQuizDone / renderData`；事件委托新增 `toggle-sfx`；`keydown/pointerdown` 解锁音频；`boot` 初始化画布。 |
| `style.css` | 新增 9.13 节「游戏化」样式、夜染覆盖、减弱动效补充规则（`#fxc/.fx-flash/.xp-pop/.lvl-overlay/.tilt`）。 |
| `_qa/game.js` | 新增 46 条断言 + 截图脚本。 |
| `_qa/after-v2.2/` | v2.2 验收截图：`g-home-level / g-home-tilt / g-review-correct / g-quiz-combo / g-quiz-combo3 / g-quiz-broke / g-quiz-done / g-lesson-done / g-levelup / g-home-alldone / g-home-night / g-data-prefs / g-m-home / g-m-quiz / g-m320-home / g-reduced`。 |
| `_qa/README.md` | 补充 `game.js` 运行方式与截图目录。 |

## 7. 回归结果（2026-12-25）

```text
node _qa/flow.js    → SUMMARY pass=48 fail=0   （功能 / 持久化 / 导入导出 / 移动端 / 减弱动效）
node _qa/motion.js  → SUMMARY pass=34 fail=0   （v2.1 动效全部保留，未回归）
node _qa/game.js    → SUMMARY pass=46 fail=0   （v2.2 游戏化）
合计 128 条断言全部通过，桌面 1440 / 移动 390 / 320 均无横向溢出、全程无 console error。
```

`game.js` 覆盖要点：老档折算（MID=1164→Lv.6 蓝染师；V1 折算→Lv.2）、等级卡/HUD/侧栏数据与动画、任务卡 XP 标签、3D 倾斜与复位、闪卡 +10/+3、彩纸粒子像素采样、+XP 飘字、连击徽章与开关动画、连击加成（+12/+14）、连击中断徽章与红闪、最高连击落盘、本组 XP 结算、读课 +40、跨级全屏升级演出（文案/指针穿透/自动退场/入档）、日课全清 +50 且刷新不重复、夜染主题、音效开关持久化、移动端 390/320 布局、减弱动效不播演出但入档、无控制台错误。