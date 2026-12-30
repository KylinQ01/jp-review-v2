/* v2.3 回归：侧栏导航底块滑动 / 页面切换（墨染晕开 + 方向入场）
   运行：NODE_PATH=%TEMP%\jpqa\node_modules node _qa\nav.js
   截图：_qa/after-v2.3/ */
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'out', 'after-v3.0');
const URL = 'file:///' + ROOT + '/index.html';
const PRESET = path.join(__dirname, 'preset.js');
const EDGE = (process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

const results = [];
function check(name, cond, extra) {
  results.push((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  [' + extra + ']' : ''));
}
const indState = (page) => page.evaluate(() => {
  const nav = document.querySelector('#nav');
  const ind = nav.querySelector('.nv-ind');
  const act = nav.querySelector('.nv.on');
  const nr = nav.getBoundingClientRect(), ar = act.getBoundingClientRect();
  const cs = getComputedStyle(ind);
  return {
    label: act.querySelector('.nv-l').textContent,
    target: Math.round(ar.top - nr.top),
    transform: ind.style.transform.replace(/\s+/g, ''),
    computedTy: (() => {
      const m = getComputedStyle(ind).transform.match(/matrix(?:3d)?\((.+)\)/);
      if (!m) return null;
      const v = m[1].split(',').map(Number);
      return Math.round(v.length === 16 ? v[13] : v[5]);
    })(),
    moving: ind.classList.contains('moving'),
    innerAnim: getComputedStyle(ind.querySelector('i')).animationName,
    transDur: cs.transitionDuration,
    icoAnim: getComputedStyle(act.querySelector('.nv-ico')).animationName,
    lblAnim: getComputedStyle(act.querySelector('.nv-l')).animationName
  };
});
const at = (y) => 'translate3d(0px,' + y + 'px,0px)';

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript({ path: PRESET });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  await page.goto(URL);
  await page.waitForTimeout(400);
  await page.evaluate(() => { setTimeout(() => window.__PRESET_MID(), 0); });
  await page.waitForTimeout(1400);

  /* A. 初始位置 */
  let st = await indState(page);
  check('首页：底块停在「概览」', st.label === '概览' && st.transform === at(6), JSON.stringify(st));
  check('底块具备弹性缓动过渡', /0\.46s/.test(st.transDur), st.transDur);

  /* B. 点击「语法速查」（第 6 项）：底块滑过去 + 页面墨染进入 */
  const before = await page.evaluate(() => {
    const nav = document.querySelector('#nav');
    const items = Array.from(nav.querySelectorAll('.nv'));
    const idx = items.findIndex(a => /语法速查/.test(a.textContent));
    const r = items[idx].getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.move(before.x, before.y);
  await page.mouse.down();
  await page.waitForTimeout(40);
  const rip = await page.evaluate(() => !!document.querySelector('#nav .nv .rip'));
  await page.mouse.up();
  await page.waitForTimeout(110);
  st = await indState(page);
  const mid = await page.evaluate(() => {
    const w = document.querySelector('.pg-wash');
    const pg = document.querySelector('#view .pg');
    const first = pg.querySelector(':scope > *');
    const cs = first ? getComputedStyle(first) : null;
    const nvAfter = getComputedStyle(document.querySelector('#nav .nv'), '::after');
    return {
      wash: !!w,
      inkAnim: w ? getComputedStyle(w.querySelector('i')).animationName : '',
      inkScale: w ? getComputedStyle(w.querySelector('i')).transform : '',
      sweepAnim: w ? getComputedStyle(w.querySelector('b')).animationName : '',
      enter: pg.getAttribute('data-enter'),
      childAnim: cs ? cs.animationName : '',
      childFilter: cs ? cs.filter : '',
      childOp: cs ? (+cs.opacity).toFixed(2) : '',
      pgClass: pg.className,
      sweepCss: nvAfter.animationName
    };
  });
  check('导航项按下有涟漪反馈', rip);
  /* 无头环境过渡启动有 ~100ms 帧延迟：轮询采样，确认视觉位置确实经过「途中」 */
  let midTy = null;
  for (let i = 0; i < 22; i++) {
    const ty = await page.evaluate(() => {
      const m = getComputedStyle(document.querySelector('.nv-ind')).transform.match(/matrix(?:3d)?\((.+)\)/);
      if (!m) return null;
      const v = m[1].split(',').map(Number);
      return Math.round(v.length === 16 ? v[13] : v[5]);
    });
    if (ty != null && ty > 7 && ty < 215) { midTy = ty; break; }
    await page.waitForTimeout(20);
  }
  await page.screenshot({ path: path.join(OUT, 'nav-glide-mid.png') });
  check('底块从旧位置滑动中（视觉位置在途中）', st.moving && st.transform === at(st.target) && midTy != null && st.label === '语法速查', '途中 y=' + midTy + ' -> ' + st.target);
  check('滑动中底块带拉伸高光动画', /indStretch/.test(st.innerAnim), st.innerAnim);
  check('选中项图标弹跳 + 文字滑入', /nvIcoOn/.test(st.icoAnim) && /nvLabelOn/.test(st.lblAnim), st.icoAnim + ' / ' + st.lblAnim);
  check('页面出现墨染晕开层', mid.wash && /inkSpread/.test(mid.inkAnim) && /pgSweep/.test(mid.sweepAnim), mid.inkAnim + ' / ' + mid.sweepAnim);
  check('页面切到「语法速查」并处于模糊上浮入场', /pg-grammar/.test(mid.pgClass) && mid.childAnim === 'pgRise' && /blur/.test(mid.childFilter) && parseFloat(mid.childOp) < 1, mid.childAnim + ' ' + mid.childFilter + ' op=' + mid.childOp);
  await page.waitForTimeout(160);
  await page.screenshot({ path: path.join(OUT, 'nav-grammar-in.png') });
  await page.waitForTimeout(620);
  st = await indState(page);
  const afterMath = await page.evaluate(() => {
    const first = document.querySelector('#view .pg > *');
    const cs = first ? getComputedStyle(first) : null;
    return { wash: !!document.querySelector('.pg-wash'), op: cs ? cs.opacity : '', filter: cs ? cs.filter : '', focusing: document.activeElement ? document.activeElement.tagName : '' };
  });
  check('滑到位：底块对齐「语法速查」', st.transform === at(st.target) && st.computedTy === st.target && st.target === 6 + 42 * 5 && !st.moving, st.transform + ' 视觉 y=' + st.computedTy + ' / target ' + st.target);
  check('入场结束：内容完全清晰且晕染层已移除', afterMath.op === '1' && /^(none|blur\(0px\))$/.test(afterMath.filter) && !afterMath.wash, JSON.stringify(afterMath));

  /* C. 往上点「五十音」：内容从上方落下（data-enter=up / pgRiseUp） */
  const kanaPos = await page.evaluate(() => {
    const a = Array.from(document.querySelectorAll('#nav .nv')).find(x => /五十音/.test(x.textContent));
    const r = a.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.click(kanaPos.x, kanaPos.y);
  await page.waitForTimeout(110);
  const up = await page.evaluate(() => {
    const pg = document.querySelector('#view .pg');
    const kids = Array.from(pg.querySelectorAll(':scope > *')).slice(0, 6);
    return {
      enter: pg.getAttribute('data-enter'),
      anims: kids.map(k => getComputedStyle(k).animationName),
      ok: /pg-kana/.test(pg.className)
    };
  });
  await page.screenshot({ path: path.join(OUT, 'nav-kana-up.png') });
  check('往上点菜单：内容改为从上方落入（pgRiseUp）', up.enter === 'up' && up.ok && up.anims.every(n => n === 'pgRiseUp'), up.enter + ' ' + up.anims.join(','));
  st = await indState(page);
  check('往上点：底块反向滑回「五十音」', st.moving && st.label === '五十音', JSON.stringify(st));
  await page.waitForTimeout(800);

  /* D. 点击同组子页面（课程→第 3 课）不误判方向 */
  await page.evaluate(() => {
    const a = Array.from(document.querySelectorAll('#nav .nv')).find(x => /课程/.test(x.textContent));
    a.click();
  });
  await page.waitForTimeout(800);
  await page.click('.unit .lcard');
  await page.waitForTimeout(140);
  const sub = await page.evaluate(() => ({ enter: document.querySelector('#view .pg').getAttribute('data-enter'), cls: document.querySelector('#view .pg').className }));
  check('同栏目子页（课程→某一课）沿用默认上浮，不反向', sub.enter === null && /pg-lesson/.test(sub.cls), JSON.stringify(sub));
  await page.waitForTimeout(500);

  /* E. 夜染主题下截图 + 抽屉/移动端 */
  await page.evaluate(() => { location.hash = '#/home'; });
  await page.waitForTimeout(900);
  await page.click('[data-act="toggle-theme"]');
  await page.waitForTimeout(650);
  await page.mouse.click(kanaPos.x, kanaPos.y + 42);
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(OUT, 'nav-night-mid.png') });
  const nightOv = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('夜染下切换正常且无溢出', nightOv <= 0, nightOv);
  await page.waitForTimeout(700);
  await page.click('[data-act="toggle-theme"]');
  await page.waitForTimeout(500);

  /* F. 1024–1279 图标轨 */
  await page.setViewportSize({ width: 1180, height: 820 });
  await page.waitForTimeout(600);
  const rail = await page.evaluate(() => {
    const ind = document.querySelector('.nv-ind');
    const act = document.querySelector('.nv.on');
    const nr = document.querySelector('#nav').getBoundingClientRect(), ar = act.getBoundingClientRect();
    return { y: ind.style.transform.replace(/\s+/g, ''), target: Math.round(ar.top - nr.top), h: ind.style.height, actH: Math.round(ar.height), ov: document.documentElement.scrollWidth - window.innerWidth };
  });
  check('图标轨（1180px）：底块高度/位置随 46px 行高自适应', rail.y === 'translate3d(0px,' + rail.target + 'px,0px)' && rail.h === rail.actH + 'px' && rail.actH === 46 && rail.ov <= 0, JSON.stringify(rail));
  const railPos = await page.evaluate(() => { const a = Array.from(document.querySelectorAll('#nav .nv')).find(x => /单词复习/.test(x.textContent)); const r = a.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.click(railPos.x, railPos.y);
  await page.waitForTimeout(130);
  await page.screenshot({ path: path.join(OUT, 'nav-rail-mid.png') });
  await page.waitForTimeout(700);
  st = await indState(page);
  check('图标轨点击可切换且底块到位', st.label === '单词复习' && st.transform === at(st.target), st.transform + ' / ' + st.target);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(500);

  /* G. 减弱动效：无晕染层、内容瞬时可见、底块直接到位 */
  const rctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  await rctx.addInitScript({ path: PRESET });
  await rctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('jph_review_v1') || '{}'); d.prefs = Object.assign({}, d.prefs, { reduceMotion: true }); localStorage.setItem('jph_review_v1', JSON.stringify(d)); } catch (e) {} });
  const rp = await rctx.newPage();
  rp.on('console', m => { if (m.type() === 'error') errs.push('R:' + m.text()); });
  rp.on('pageerror', e => errs.push('R:PAGEERROR ' + e.message));
  await rp.goto(URL);
  await rp.waitForTimeout(300);
  await rp.evaluate(() => window.__PRESET_MID());
  await rp.waitForTimeout(1200);
  await rp.evaluate(() => { const a = Array.from(document.querySelectorAll('#nav .nv')).find(x => /测验/.test(x.textContent)); a.click(); });
  await rp.waitForTimeout(90);
  const red = await rp.evaluate(() => {
    const pg = document.querySelector('#view .pg');
    const first = pg.querySelector(':scope > *');
    const ind = document.querySelector('.nv-ind');
    return { wash: !!document.querySelector('.pg-wash'), anim: getComputedStyle(first).animationName, op: getComputedStyle(first).opacity, moving: ind.classList.contains('moving'), transform: ind.style.transform.replace(/\s+/g, ''), target: (() => { const nr = document.querySelector('#nav').getBoundingClientRect(), ar = document.querySelector('.nv.on').getBoundingClientRect(); return Math.round(ar.top - nr.top); })() };
  });
  check('减弱动效：无晕染层、内容瞬时可见、底块直接到位', !red.wash && red.anim === 'none' && red.op === '1' && !red.moving && red.transform === 'translate3d(0px,' + red.target + 'px,0px)', JSON.stringify(red));
  await rctx.close();

  /* H. 移动端底栏切换不溢出 */
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await mctx.addInitScript({ path: PRESET });
  const mp = await mctx.newPage();
  mp.on('console', m => { if (m.type() === 'error') errs.push('M:' + m.text()); });
  mp.on('pageerror', e => errs.push('M:PAGEERROR ' + e.message));
  await mp.goto(URL);
  await mp.waitForTimeout(300);
  await mp.evaluate(() => { setTimeout(() => window.__PRESET_MID(), 0); });
  await mp.waitForTimeout(1400);
  await mp.tap('#tabbar a[href="#/lessons"]');
  await mp.waitForTimeout(130);
  const mob = await mp.evaluate(() => ({ ov: document.documentElement.scrollWidth - window.innerWidth, wash: !!document.querySelector('.pg-wash'), cls: document.querySelector('#view .pg').className, active: (document.querySelector('#tabbar .tb-item.on') || {}).textContent || '' }));
  await mp.screenshot({ path: path.join(OUT, 'nav-m-lessons.png') });
  check('移动端底栏切换：墨染层正常且无横向溢出', mob.ov <= 0 && mob.wash && /pg-lessons/.test(mob.cls) && /课程/.test(mob.active), JSON.stringify(mob));
  await mctx.close();

  check('全程无控制台错误', errs.length === 0, JSON.stringify(errs));
  await browser.close();
  console.log(results.join('\n'));
  const pass = results.filter(r => r.startsWith('PASS')).length;
  console.log('\nSUMMARY pass=' + pass + ' fail=' + (results.length - pass));
  process.exit(pass === results.length ? 0 : 1);
})().catch(e => { console.error('SCRIPT ERROR', e); process.exit(2); });