/* v2.2 游戏化回归：等级 / 经验 / 连击 / 彩纸 / 音效开关 / 升级演出 / 减弱动效
   运行：NODE_PATH=%TEMP%\jpqa\node_modules node _qa\game.js
   截图输出：_qa/after-v2.2/ */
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
const store = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('jph_review_v1') || '{}'));
const canvasDots = (page) => page.evaluate(() => {
  const c = document.querySelector('#fxc');
  if (!c) return -1;
  const g = c.getContext('2d');
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let n = 0;
  for (let i = 3; i < d.length; i += 4 * 37) if (d[i] > 8) n++;
  return n;
});
const loadPreset = async (page, fn) => {
  await page.evaluate((f) => { setTimeout(() => window[f](), 0); }, fn);
  await page.waitForTimeout(1400);
};
const quizStart = async (page, type) => {
  await page.evaluate((t) => { location.hash = '#/quiz'; }, type);
  await page.waitForTimeout(500);
  await page.click('[data-act="quiz-start"][data-type="' + type + '"]');
  await page.waitForTimeout(500);
};
/* 回答当前题：正确 / 错误 */
const answer = async (page, right) => {
  await page.evaluate((ok) => {
    const opts = Array.from(document.querySelectorAll('.opt'));
    const stemEl = document.querySelector('.qz-stem');
    const ans = window.__CORRECT(stemEl ? stemEl.textContent : '');
    let target = opts.find(o => o.getAttribute('data-v') === ans);
    if (!ok || !target) target = opts.find(o => o.getAttribute('data-v') !== ans) || opts[0];
    target.click();
  }, right);
  await page.waitForTimeout(120);
};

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

  /* ---------- A. 老存档折算 + 首页等级卡 / HUD ---------- */
  await loadPreset(page, '__PRESET_MID');
  let s = await store(page);
  check('老存档自动折算经验（7 课/掌握/答题）', s.game && s.game.xp === 7 * 40 + 40 * 8 + 94 * 6, s.game && s.game.xp);
  await page.waitForTimeout(500);
  const home = await page.evaluate(() => {
    const cs = (sel, pe) => { const e = document.querySelector(sel); return e ? (pe ? getComputedStyle(e, pe) : getComputedStyle(e)) : null; };
    const card = document.querySelector('.lvlcard');
    return {
      card: !!card,
      lv: (document.querySelector('[data-lvl-num]') || {}).textContent,
      title: (document.querySelector('[data-lvl-title]') || {}).textContent,
      xpText: (document.querySelector('[data-xp-text]') || {}).textContent,
      sub: (document.querySelector('[data-xp-sub]') || {}).textContent,
      bar: (document.querySelector('[data-xp-bar]') || {}).style.getPropertyValue('--v'),
      chip: (document.querySelector('.lvlchip') || {}).textContent,
      chipDisplay: cs('.lvlchip').display,
      foot: (document.querySelector('.sf-lv') || {}).textContent,
      borderAnim: cs('.lvlcard', '::before').animationName,
      orbRing: cs('.lvl-orb', '::before').animationName,
      orbPing: cs('.lvl-orb', '::after').animationName,
      sheen: cs('.lvl-in', '::after').animationName,
      barShine: cs('.xpbar i', '::after').animationName,
      taskXp: Array.from(document.querySelectorAll('.task-xp')).map(e => e.textContent),
      canvas: !!document.querySelector('#fxc')
    };
  });
  check('首页等级卡出现', home.card);
  check('等级与称号正确（Lv.6 蓝染师）', home.lv === '6' && home.title === '蓝染师', home.lv + ' / ' + home.title);
  check('经验文本与进度条一致', home.xpText === '164 / 350 XP' && Math.abs(parseFloat(home.bar) - 164 / 350) < 0.002, home.xpText + ' · ' + home.bar);
  check('升级提示文案', /再获得 186 XP 升到 Lv\.7 · 染色名匠/.test(home.sub), home.sub);
  check('顶栏 HUD 徽章显示等级', /Lv\.6/.test(home.chip) && home.chipDisplay !== 'none', home.chip);
  check('侧栏底部显示染匠等级', /Lv\.6/.test(home.foot) && /蓝染师/.test(home.foot), home.foot);
  check('等级卡旋转渐变描边动画', /spinSlow/.test(home.borderAnim), home.borderAnim);
  check('等级徽章虚线环 + 光环脉冲', /spinSlow/.test(home.orbRing) && /orbPing/.test(home.orbPing), home.orbRing + ' / ' + home.orbPing);
  check('等级卡光扫 + 经验条流光', /lvlSheen/.test(home.sheen) && /xpShine/.test(home.barShine), home.sheen + ' / ' + home.barShine);
  check('任务卡带 XP 奖励标签', home.taskXp.length === 3 && /\+40 XP/.test(home.taskXp.join('|')), home.taskXp.join(' | '));
  check('粒子画布已挂载', home.canvas);
  await page.screenshot({ path: path.join(OUT, 'g-home-level.png') });

  /* 3D 倾斜 */
  const lc = await page.locator('.lvlcard').boundingBox();
  await page.mouse.move(lc.x + lc.width * 0.15, lc.y + lc.height * 0.2);
  await page.mouse.move(lc.x + lc.width * 0.85, lc.y + lc.height * 0.8, { steps: 6 });
  await page.waitForTimeout(120);
  const tiltOn = await page.evaluate(() => document.querySelector('.lvlcard').style.transform);
  check('等级卡鼠标跟随 3D 倾斜', /perspective\(900px\) rotateX\(-?[\d.]+deg\) rotateY\(-?[\d.]+deg\)/.test(tiltOn), tiltOn);
  await page.screenshot({ path: path.join(OUT, 'g-home-tilt.png') });
  await page.mouse.move(30, 600, { steps: 4 });
  await page.waitForTimeout(200);
  const tiltOff = await page.evaluate(() => document.querySelector('.lvlcard').style.transform);
  check('鼠标移出后倾斜复位', tiltOff === '', JSON.stringify(tiltOff));

  /* ---------- B. 闪卡：记住 +10 / 没记住 +3 / 粒子 ---------- */
  let xp0 = (await store(page)).game.xp;
  await page.click('[data-act="start-review"]');
  await page.waitForTimeout(700);
  await page.click('.flash');
  await page.waitForTimeout(450);
  await page.click('[data-act="flash-grade"][data-ok="1"]');
  await page.waitForTimeout(160);
  const fps = await page.evaluate(() => {
    const p = document.querySelector('.xp-pop');
    return { txt: p ? p.textContent : '', anim: p ? getComputedStyle(p).animationName : 'none' };
  });
  const dots1 = await canvasDots(page);
  await page.screenshot({ path: path.join(OUT, 'g-review-correct.png') });
  s = await store(page);
  check('闪卡记住 +10 XP', s.game.xp === xp0 + 10, xp0 + ' -> ' + s.game.xp);
  check('出现 +XP 飘字', /\+10 XP/.test(fps.txt) && /xpFloat/.test(fps.anim), fps.txt);
  check('记住一张卡有彩纸粒子', dots1 > 3, dots1);
  await page.waitForTimeout(900);
  await page.click('.flash');
  await page.waitForTimeout(450);
  await page.click('[data-act="flash-grade"][data-ok="0"]');
  await page.waitForTimeout(200);
  s = await store(page);
  check('闪卡没记住 +3 XP', s.game.xp === xp0 + 13, s.game.xp);

  /* ---------- C. 测验：连击加成 / 连击中断 / 完成奖励 ---------- */
  await quizStart(page, 'word');
  xp0 = (await store(page)).game.xp;
  await answer(page, true);
  const combo1 = await page.evaluate(() => ({ chip: !!document.querySelector('.combo-chip'), xp: document.querySelector('.xp-pop') ? document.querySelector('.xp-pop').textContent : '' }));
  check('第 1 题答对 +10 XP，未显示连击徽章', /\+10 XP/.test(combo1.xp) && !combo1.chip, combo1.xp);
  await page.click('[data-act="quiz-next"]');
  await page.waitForTimeout(300);
  await answer(page, true);
  const combo2 = await page.evaluate(() => {
    const c = document.querySelector('.combo-chip');
    return { txt: c ? c.textContent : '', cls: c ? c.className : '', anim: c ? getComputedStyle(c).animationName : '' };
  });
  const dots2 = await canvasDots(page);
  await page.waitForTimeout(60);
  await page.screenshot({ path: path.join(OUT, 'g-quiz-combo.png') });
  s = await store(page);
  check('连击 ×2 徽章出现且带弹跳动画', /连击 ×2/.test(combo2.txt) && /comboPop/.test(combo2.anim), combo2.txt + ' / ' + combo2.anim);
  check('连击加成：第 2 题 +12 XP', s.game.xp === xp0 + 10 + 12, xp0 + ' -> ' + s.game.xp);
  check('答对出现彩纸粒子', dots2 > 3, dots2);
  await page.click('[data-act="quiz-next"]');
  await page.waitForTimeout(300);
  await answer(page, true);
  await page.waitForTimeout(80);
  const combo3 = await page.evaluate(() => { const ps = document.querySelectorAll('.xp-pop'); return { txt: (document.querySelector('.combo-chip') || {}).textContent, flash: !!document.querySelector('.fx-flash.ok'), pop: ps.length ? ps[ps.length - 1].textContent : '' }; });
  check('连击 ×3：第 3 题 +14 XP + 屏幕边缘闪光', /连击 ×3/.test(combo3.txt) && /\+14 XP/.test(combo3.pop) && combo3.flash, combo3.txt + ' | ' + combo3.pop);
  await page.screenshot({ path: path.join(OUT, 'g-quiz-combo3.png') });
  await page.click('[data-act="quiz-next"]');
  await page.waitForTimeout(300);
  await answer(page, false);
  await page.waitForTimeout(100);
  const broke = await page.evaluate(() => ({ txt: (document.querySelector('.combo-chip') || {}).textContent, broke: !!document.querySelector('.combo-chip.broke'), flash: !!document.querySelector('.fx-flash.bad'), pop: !!document.querySelector('.xp-pop') }));
  await page.screenshot({ path: path.join(OUT, 'g-quiz-broke.png') });
  check('答错：连击中断徽章 + 红闪，不加经验', broke.broke && /连击中断 ×3/.test(broke.txt) && broke.flash && !broke.pop, broke.txt);
  s = await store(page);
  check('最高连击写入存档', s.game.comboBest === 3, s.game.comboBest);
  xp0 = s.game.xp;
  await page.waitForTimeout(650);
  /* 剩余 6 题：全对，连击 1..6 → 10+12+14+16+18+20 = 90，完成 +20 */
  for (let i = 0; i < 6; i++) {
    await page.click('[data-act="quiz-next"]');
    await page.waitForTimeout(240);
    await answer(page, true);
  }
  await page.waitForTimeout(150);
  await page.click('[data-act="quiz-next"]');
  await page.waitForTimeout(500);
  s = await store(page);
  const doneUI = await page.evaluate(() => ({
    done: !!document.querySelector('.qdone'), xp: (document.querySelector('.qdone-xp') || {}).textContent,
    ring: !!document.querySelector('.qdone .ringwrap'), bars: document.querySelectorAll('.qbar,.qbars span').length
  }));
  await page.screenshot({ path: path.join(OUT, 'g-quiz-done.png') });
  check('完成一组：连击累加 + 结算 +20 XP（共 +110）', s.game.xp === xp0 + 90 + 20, xp0 + ' -> ' + s.game.xp);
  check('结果页展示本组获得的 XP（10+12+14+90+20）', doneUI.done && /\+146 XP/.test(doneUI.xp || ''), doneUI.xp);

  /* ---------- D. 选课：标记已学 +40 ---------- */
  await page.evaluate(() => { location.hash = '#/lesson/8'; });
  await page.waitForTimeout(600);
  xp0 = (await store(page)).game.xp;
  await page.click('[data-act="mark-learned"]');
  await page.waitForTimeout(180);
  const markUI = await page.evaluate(() => ({ pop: (document.querySelector('.xp-pop') || {}).textContent, cap: !!document.querySelector('.cap') }));
  const dots3 = await canvasDots(page);
  await page.screenshot({ path: path.join(OUT, 'g-lesson-done.png') });
  s = await store(page);
  check('标记读完一课 +40 XP', s.game.xp === xp0 + 40, xp0 + ' -> ' + s.game.xp);
  check('落章同时飘 +40 XP 与彩纸', /\+40 XP/.test(markUI.pop || '') && markUI.cap && dots3 > 3, (markUI.pop || '') + ' / dots=' + dots3);

  /* ---------- E. 升级演出（把经验调到 96，答对一题跨过 Lv.1 → Lv.2） ---------- */
  await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('jph_review_v1'));
    d.game.xp = 96;
    localStorage.setItem('jph_review_v1', JSON.stringify(d));
  });
  await page.reload();
  await page.waitForTimeout(900);
  await quizStart(page, 'kana');
  await answer(page, true);
  await page.waitForTimeout(380);
  const lvl = await page.evaluate(() => {
    const o = document.querySelector('.lvl-overlay');
    if (!o) return { exists: false };
    return {
      exists: true, txt: o.textContent, pe: getComputedStyle(o).pointerEvents,
      ring: getComputedStyle(o.querySelector('.lvl-ring')).animationName,
      box: getComputedStyle(o.querySelector('.lvl-box')).animationName,
      dots: 0
    };
  });
  const dots4 = await canvasDots(page);
  await page.screenshot({ path: path.join(OUT, 'g-levelup.png') });
  check('跨级触发全屏升级演出', lvl.exists && /LEVEL UP/.test(lvl.txt) && /Lv\.2/.test(lvl.txt) && /染坊学徒/.test(lvl.txt), lvl.txt);
  check('升级演出不拦截点击 + 旋转光环 + 弹簧入场', lvl.pe === 'none' && /spinSlow/.test(lvl.ring) && /lvlBoxIn/.test(lvl.box), lvl.pe + ' / ' + lvl.ring);
  await page.evaluate(() => { window.__LVL_DOTS = 0; });
  check('升级时彩纸雨粒子', dots4 > 5, dots4);
  await page.waitForTimeout(2700);
  const gone = await page.evaluate(() => !document.querySelector('.lvl-overlay'));
  check('升级演出约 2.5s 后自动退场', gone);
  s = await store(page);
  check('升级后经验正确入档（96+10=106 → Lv.2 余 6）', s.game.xp === 106, s.game.xp);

  /* ---------- F. 今日日课全清 +50（每天只发一次） ---------- */
  await page.evaluate(() => { location.hash = '#/quiz'; });
  await page.waitForTimeout(300);
  await loadPreset(page, '__PRESET_DONE');
  await page.waitForTimeout(600);
  s = await store(page);
  const dk = await page.evaluate(() => { const d = new Date(); const p = n => (n < 10 ? '0' + n : n); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); });
  check('日课全清奖励 +50 XP（每天一次）', s.game.dailyBonus === dk && s.game.xp === 1164 + 50, s.game.dailyBonus + ' · ' + s.game.xp);
  const dots5 = await canvasDots(page);
  await page.waitForTimeout(220);
  await page.screenshot({ path: path.join(OUT, 'g-home-alldone.png') });
  check('日课全清触发彩纸雨', dots5 > 5, dots5);
  await page.reload();
  await page.waitForTimeout(1300);
  s = await store(page);
  check('刷新后不重复发放全清奖励', s.game.xp === 1214, s.game.xp);

  /* ---------- G. 夜染主题 + 音效开关 ---------- */
  await page.click('[data-act="toggle-theme"]');
  await page.waitForTimeout(800);
  await page.mouse.move(30, 640);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, 'g-home-night.png') });
  const nightOk = await page.evaluate(() => document.documentElement.getAttribute('data-theme') === 'night');
  check('夜染主题下等级卡正常显示', nightOk);
  await page.click('[data-act="toggle-theme"]');
  await page.waitForTimeout(600);
  await page.evaluate(() => { location.hash = '#/data'; });
  await page.waitForTimeout(600);
  const sw0 = await page.evaluate(() => { const b = document.querySelector('[data-act="toggle-sfx"]'); return b ? b.getAttribute('aria-checked') : null; });
  await page.click('[data-act="toggle-sfx"]');
  await page.waitForTimeout(200);
  s = await store(page);
  const swOff = await page.evaluate(() => ({ a: document.querySelector('[data-act="toggle-sfx"]').getAttribute('aria-checked'), toast: (document.querySelector('.toast') || {}).textContent }));
  check('偏好页有游戏音效开关且可关闭', sw0 === 'true' && s.prefs.sfx === false && swOff.a === 'false' && /已关闭游戏音效/.test(swOff.toast || ''), JSON.stringify(s.prefs) + ' / ' + swOff.toast);
  await page.screenshot({ path: path.join(OUT, 'g-data-prefs.png') });
  await page.click('[data-act="toggle-sfx"]');
  await page.waitForTimeout(200);
  s = await store(page);
  check('音效开关可重新开启', s.prefs.sfx === true);

  /* ---------- H. 旧版 v1 存档迁移 ---------- */
  await loadPreset(page, '__PRESET_V1');
  s = await store(page);
  const v1ui = await page.evaluate(() => ({ chip: (document.querySelector('.lvlchip') || {}).textContent, card: !!document.querySelector('.lvlcard') }));
  check('v1 老档也能折算经验并显示等级', s.game && s.game.xp === 2 * 40 + 8 + 17 * 6 && /Lv\.\d/.test(v1ui.chip || '') && v1ui.card, (s.game && s.game.xp) + ' / ' + v1ui.chip);

  /* ---------- I. 移动端 390 / 320 ---------- */
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await mctx.addInitScript({ path: PRESET });
  const mp = await mctx.newPage();
  mp.on('console', m => { if (m.type() === 'error') errs.push('M:' + m.text()); });
  mp.on('pageerror', e => errs.push('M:PAGEERROR ' + e.message));
  await mp.goto(URL);
  await mp.waitForTimeout(400);
  await loadPreset(mp, '__PRESET_MID');
  await mp.waitForTimeout(700);
  const mHome = await mp.evaluate(() => ({
    ov: document.documentElement.scrollWidth - window.innerWidth,
    chip: getComputedStyle(document.querySelector('.lvlchip')).display,
    card: (() => { const r = document.querySelector('.lvlcard').getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); })(),
    orb: (() => { const r = document.querySelector('.lvl-orb').getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.top); })()
  }));
  check('移动端首页无横向溢出且等级卡完整', mHome.ov <= 0 && mHome.chip === 'none' && mHome.card !== '0x0', JSON.stringify(mHome));
  await mp.screenshot({ path: path.join(OUT, 'g-m-home.png') });
  await mp.evaluate(() => { location.hash = '#/quiz'; });
  await mp.waitForTimeout(500);
  await mp.tap('[data-act="quiz-start"][data-type="word"]');
  await mp.waitForTimeout(500);
  await answer(mp, true);
  await mp.click('[data-act="quiz-next"]');
  await mp.waitForTimeout(320);
  await answer(mp, true);
  await mp.waitForTimeout(120);
  const mQuiz = await mp.evaluate(() => ({ ov: document.documentElement.scrollWidth - window.innerWidth, combo: (document.querySelector('.combo-chip') || {}).textContent || '', pop: (document.querySelector('.xp-pop') || {}).textContent || '' }));
  await mp.screenshot({ path: path.join(OUT, 'g-m-quiz.png') });
  check('移动端测验连击徽章显示且不溢出', /连击 ×2/.test(mQuiz.combo) && mQuiz.ov <= 0, JSON.stringify(mQuiz));
  await mp.setViewportSize({ width: 320, height: 640 });
  await mp.evaluate(() => { location.hash = '#/home'; });
  await mp.waitForTimeout(900);
  const m320 = await mp.evaluate(() => {
    const card = document.querySelector('.lvlcard');
    const cr = card.getBoundingClientRect();
    const kids = ['.lvl-orb', '.lvl-main', '.lvl-combo'].map(s => {
      const r = card.querySelector(s).getBoundingClientRect();
      return { s, l: Math.round(r.left - cr.left), r: Math.round(cr.right - r.right), w: Math.round(r.width) };
    });
    return { ov: document.documentElement.scrollWidth - window.innerWidth, cw: Math.round(cr.width), kids };
  });
  const kidsInside = m320.kids.every(k => k.l >= -1 && k.r >= -1 && k.w > 0);
  check('320px 首页无横向溢出（等级卡内容不越界）', m320.ov <= 0 && kidsInside, JSON.stringify(m320));
  await mp.evaluate(() => { document.querySelector('.lvlcard').scrollIntoView({ block: 'center' }); });
  await mp.waitForTimeout(350);
  await mp.screenshot({ path: path.join(OUT, 'g-m320-home.png') });
  await mctx.close();

  /* ---------- J. 减弱动效：记录经验但不播粒子/飘字/升级演出 ---------- */
  const rctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  await rctx.addInitScript({ path: PRESET });
  await rctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('jph_review_v1') || '{}'); d.prefs = Object.assign({}, d.prefs, { reduceMotion: true }); localStorage.setItem('jph_review_v1', JSON.stringify(d)); } catch (e) {} });
  const rp = await rctx.newPage();
  rp.on('console', m => { if (m.type() === 'error') errs.push('R:' + m.text()); });
  rp.on('pageerror', e => errs.push('R:PAGEERROR ' + e.message));
  await rp.goto(URL);
  await rp.waitForTimeout(400);
  await rp.evaluate(() => {
    window.__PRESET_MID();
  });
  await rp.waitForTimeout(300);
  await rp.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('jph_review_v1'));
    d.game.xp = 96;
    localStorage.setItem('jph_review_v1', JSON.stringify(d));
    location.hash = '#/quiz';
    location.reload();
  });
  await rp.waitForTimeout(900);
  await rp.click('[data-act="quiz-start"][data-type="kana"]');
  await rp.waitForTimeout(500);
  await answer(rp, true);
  await rp.waitForTimeout(250);
  const red = await rp.evaluate(() => ({
    overlay: !!document.querySelector('.lvl-overlay'),
    pop: (() => { const p = document.querySelector('.xp-pop'); return p ? getComputedStyle(p).display : 'absent'; })(),
    cvs: (() => { const c = document.querySelector('#fxc'); return c ? getComputedStyle(c).display : 'absent'; })()
  }));
  s = await store(rp);
  check('减弱动效：不播升级演出/粒子，但经验照常入档', !red.overlay && red.pop !== 'block' && red.cvs !== 'block' && s.game.xp === 106, JSON.stringify(red) + ' xp=' + (s.game && s.game.xp));
  await rp.screenshot({ path: path.join(OUT, 'g-reduced.png') });
  await rctx.close();

  check('全程无控制台错误', errs.length === 0, JSON.stringify(errs));
  await browser.close();
  console.log(results.join('\n'));
  const pass = results.filter(r => r.startsWith('PASS')).length;
  const fail = results.length - pass;
  console.log('\nSUMMARY pass=' + pass + ' fail=' + fail);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('SCRIPT ERROR', e); process.exit(2); });