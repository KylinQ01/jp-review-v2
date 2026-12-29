# v2.5 更新日志 · 页内丝滑过渡（View Transitions）

> 对应反馈：「不流畅，太硬了」。
> v2.4 的问题：旧内容在 `innerHTML` 替换的一瞬间硬切消失，新内容靠 `blur + 大位移 + 长错峰` 重新弹出——没有「退场 → 进场」的衔接，模糊帧看起来还发糊、发跳。
> v2.5 改成**真正的双向连续过渡**：用浏览器原生 View Transitions API 把切换前的旧画面做成快照，动画期间「旧内容滑出/淡出、新内容顺势跟进」，结束后无缝落回真实 DOM。

## 改动总览

| 位置 | v2.4 | v2.5 |
| --- | --- | --- |
| 五十音 · 切分类 | 整行 `blur(6px)` + 28px 位移错峰弹入 | **区域级 VT**：旧表 160ms 向左退场（`vtOutL`），新表 40ms 后从右侧 300ms 滑入（`vtInR`）；反向切回用 `vtOutR`/`vtInL` |
| 附录表 · 切分类 | 面板滑入 + 行错峰 | **区域级 VT**：`#xpanel` 整块左右「旧退新进」，方向随分类前后自动切换 |
| 单词复习 · 切筛选 | 词条逐行浮起 | **根级 VT**：旧列表压底保持稳定，新列表 200ms 轻浮入（`vtRootIn`，仅 8px 位移），无闪白、无叠播 |
| 语法速查 · 清空搜索 | 整组错峰 | **根级 VT**（`vtRootIn`）；边打字边搜仍是 180ms 极轻淡入（`swap-fast`），避免高频闪动 |
| 课程标记 / 取消、数据页刷新 | 卡片错峰 | **根级 VT**（`vtRootIn`） |
| 降级路径（无 VT / 减弱动效） | — | 保留 9.15 但去掉模糊、缩小位移、缩短时长（`--e-prog` 缓动）；减弱动效下 JS 不发起 VT，直接切换 |

## 实现要点

- `app.js` 新增 `vtSwap(fn, dir, after)`：`document.startViewTransition(run)`；`html.vt-run`（+ `vt-fwd` / `vt-back`）标记过渡进行中；`vt.finished` 后给当前 `.pg.swap` / `#gres` 加 `vt-done` 再移除 `vt-run`，防止降级 CSS 动画在 VT 结束后「补播一次」。
- `style.css` 9.16 节：`#kpanel`、`#xpanel` 声明 `view-transition-name`，其余走 `root` 快照；`html.vt-run::view-transition-*` 自定义关键帧覆盖 UA 默认交叉淡化；`html.vt-run .pg.swap ...{animation:none}` 关闭降级动画避免两层叠加；`prefers-reduced-motion` 兜底禁用伪元素动画。
- 选中 chip 回弹（`chipPop`）与计数弹跳（`countPop`）保留，在 VT 新画面里照常播放。
- 单词筛选点击当前已选中的 chip 不再无意义重绘。

## 验证

| 套件 | 结果 |
| --- | --- |
| `_qa/page.js`（v2.5 页内过渡，含 VT / 降级 / 减弱动效 / 移动端） | 35 / 35 |
| `_qa/flow.js` | 48 / 48 |
| `_qa/motion.js` | 34 / 34 |
| `_qa/game.js` | 46 / 46 |
| `_qa/nav.js` | 19 / 19 |

合计 182 / 182，零 console error，1440 / 1180 / 390 无横向溢出。截图在 `_qa/after-v2.5/`。

`page.js` 断言要点：VT 期间 `html.vt-run` 与 `vt-fwd/vt-back`、伪元素动画名（`old(kpanel)|vtOutL`、`new(kpanel)|vtInR`、`new(root)|vtRootIn` 及反向 `vtOutR/vtInL`）、降级动画 `animationName === 'none'` 不叠播、结束后 `vt-run` 移除且无残余动画、行 `opacity === 1`；另外用移除 `startViewTransition` 的上下文验证降级路径仍走轻量行滑入，用 `reducedMotion:'reduce'` 验证不发起 VT 且瞬时可见。