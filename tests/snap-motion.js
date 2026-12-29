/* v4.1 动效巡检：入场中段 / 侧栏切换拖尾 / 选对冲击波 */
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'out', 'v4-shots');
const URL = 'file:///' + ROOT + '/index.html';
const EDGE = (process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript({ path: path.join(__dirname, 'preset.js') });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));

  /* 1. 首次进场中段（boot-in 生效时） */
  await page.goto(URL);
  await page.waitForTimeout(330);
  const boot = await page.evaluate(() => ({
    cls: document.documentElement.className,
    side: getComputedStyle(document.querySelector('.side')).animationName,
    brand: getComputedStyle(document.querySelector('.brand')).animationName,
    nv: getComputedStyle(document.querySelector('#nav .nv')).animationName,
    top: getComputedStyle(document.querySelector('.topbar')).animationName,
    view: getComputedStyle(document.querySelector('.view')).animationName
  }));
  await page.screenshot({ path: path.join(OUT, 'fx-boot-mid.png') });

  /* 2. 侧栏选中切换（拖尾 + moving 光带） */
  await page.waitForTimeout(1600);
  await page.evaluate(() => { location.hash = '#/home'; });
  await page.waitForTimeout(900);
  const navPos = await page.evaluate(() => { const a = Array.from(document.querySelectorAll('#nav .nv')).find(x => /单词复习/.test(x.textContent)); const r = a.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.click(navPos.x, navPos.y);
  await page.waitForTimeout(140);
  const navFx = await page.evaluate(() => {
    const ind = document.querySelector('.nv-ind');
    const trail = document.querySelector('.nv-trail');
    const on = document.querySelector('.nv.on');
    return {
      moving: ind.classList.contains('moving'),
      trail: !!trail, trailAnim: trail ? getComputedStyle(trail).animationName : '',
      onAnim: getComputedStyle(on).animationName,
      onAfter: getComputedStyle(on, '::after').animationName,
      wash: !!document.querySelector('.pg-wash')
    };
  });
  await page.screenshot({ path: path.join(OUT, 'fx-nav-trail.png') });
  await page.waitForTimeout(900);

  /* 3. 测验答对冲击波 */
  await page.evaluate(() => { location.hash = '#/quiz'; });
  await page.waitForTimeout(900);
  const start = await page.$('[data-act="quiz-start"]');
  if (start) { await start.click(); }
  await page.waitForTimeout(700);
  const ans = await page.evaluate(() => {
    const opts = Array.from(document.querySelectorAll('.opt'));
    const stem = (document.querySelector('.qz-stem') || {}).textContent || '';
    const right = window.__CORRECT(stem);
    const t = opts.find(o => o.getAttribute('data-v') === right) || opts[0];
    if (t) t.click();
    return { stem, right, picked: t ? t.getAttribute('data-v') : null };
  });
  await page.waitForTimeout(130);
  const quizFx = await page.evaluate(() => ({
    impact: !!document.querySelector('.fx-impact'),
    impactKind: (document.querySelector('.fx-impact') || {}).className || '',
    rings: document.querySelectorAll('.fx-impact .fx-ring').length,
    flash: !!document.querySelector('.fx-flash.ok'),
    punch: !!document.querySelector('.qz-card.punch'),
    same: !!document.querySelector('.pg.same'),
    pgRise: (() => { const q = document.querySelector('.pg-quiz-session > .qz'); return q ? getComputedStyle(q).animationName : ''; })(),
    right: !!document.querySelector('.opt.right')
  }));
  await page.screenshot({ path: path.join(OUT, 'fx-quiz-impact.png') });
  await page.waitForTimeout(900);

  /* 4. 复习记住冲击波（先铺一份有到期词的进度） */
  await page.evaluate(() => window.__PRESET_MID());
  await page.waitForTimeout(1700);
  await page.evaluate(() => { location.hash = '#/words'; });
  await page.waitForTimeout(950);
  const sr = await page.$('[data-act="start-review"]');
  if (sr) await sr.click();
  await page.waitForTimeout(950);
  const show = await page.$('[data-act="flash-show"]');
  if (show) await show.click();
  await page.waitForTimeout(350);
  const g = await page.$('[data-act="flash-grade"][data-ok="1"]');
  if (g) await g.click();
  await page.waitForTimeout(130);
  const revFx = await page.evaluate(() => ({
    impact: !!document.querySelector('.fx-impact'),
    impactKind: (document.querySelector('.fx-impact') || {}).className || '',
    flash: !!document.querySelector('.fx-flash.ok'),
    cardNext: (() => { const w = document.querySelector('.flash-wrap'); return w ? getComputedStyle(w).animationName : ''; })(),
    same: !!document.querySelector('.pg.same')
  }));
  await page.screenshot({ path: path.join(OUT, 'fx-review-impact.png') });
  await page.waitForTimeout(900);

  console.log('BOOT ' + JSON.stringify(boot));
  console.log('NAV ' + JSON.stringify(navFx));
  console.log('QUIZ ' + JSON.stringify(ans) + ' ' + JSON.stringify(quizFx));
  console.log('REVIEW ' + JSON.stringify(revFx));
  console.log('ERRS ' + JSON.stringify(errs));
  await browser.close();
})();
