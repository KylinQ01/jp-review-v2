/* 临时视觉巡检截图（不参与回归）：宽屏 / 图标轨 / 手机 / 夜染 全页抓图 */
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'out', 'v4-shots');
const URL = 'file:///' + ROOT + '/index.html';
const PRESET = path.join(__dirname, 'preset.js');
fs.mkdirSync(OUT, { recursive: true });

async function preset(page, fn) {
  await page.evaluate((n) => { setTimeout(() => window[n](), 0); }, fn);
  await page.waitForTimeout(1400);
}
async function shot(page, name, full) { await page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: !!full }); }

(async () => {
  const browser = await chromium.launch({ executablePath: (process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'), headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript({ path: PRESET });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  await page.goto(URL);
  await page.waitForTimeout(400);
  await preset(page, '__PRESET_MID');
  await page.waitForTimeout(900);
  const navInfo = await page.evaluate(() => {
    const on = document.querySelector('#nav .nv.on');
    const lbl = on && on.querySelector('.nv-l');
    const cs = lbl ? getComputedStyle(lbl) : null;
    return { on: on && on.textContent, lbl: lbl && lbl.textContent, op: cs && cs.opacity, color: cs && cs.color, anim: cs && cs.animationName, z: on && getComputedStyle(on).zIndex, ind: (() => { const i = document.querySelector('.nv-ind'); const c = getComputedStyle(i); return { z: c.zIndex, bg: c.backgroundImage.slice(0, 60), l: c.left, r: c.right, br: c.borderRadius }; })() };
  });
  console.log('NAVINFO', JSON.stringify(navInfo));
  await shot(page, 'd-home', true);
  const routes = [['#/kana', 'd-kana'], ['#/lessons', 'd-lessons'], ['#/lesson/7', 'd-lesson7'], ['#/words', 'd-words'], ['#/grammar', 'd-grammar'], ['#/quiz', 'd-quiz'], ['#/extras', 'd-extras'], ['#/data', 'd-data']];
  for (const [h, n] of routes) { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(1000); await shot(page, n); }
  await page.evaluate(() => { location.hash = '#/words/review'; });
  await page.waitForTimeout(800);
  await page.evaluate(() => { const b = document.querySelector('[data-act="start-review"]'); if (b) b.click(); });
  await page.waitForTimeout(900);
  await shot(page, 'd-review');
  await page.click('.flash'); await page.waitForTimeout(600); await shot(page, 'd-review-back');
  await page.evaluate(() => { location.hash = '#/grammar'; }); await page.waitForTimeout(900);
  await page.evaluate(() => { const a = document.querySelector('.acc-h'); if (a) a.click(); }); await page.waitForTimeout(700); await shot(page, 'd-grammar-open');
  await page.evaluate(() => { location.hash = '#/quiz'; }); await page.waitForTimeout(900);
  await page.click('[data-act="quiz-start"][data-type="word"]'); await page.waitForTimeout(900); await shot(page, 'd-quiz-session');
  await page.evaluate(() => { const o = document.querySelector('.opt'); if (o) o.click(); }); await page.waitForTimeout(700); await shot(page, 'd-quiz-answered');
  /* 夜染 */
  await page.evaluate(() => { location.hash = '#/home'; }); await page.waitForTimeout(800);
  await page.click('[data-act="toggle-theme"]'); await page.waitForTimeout(900);
  await shot(page, 'n-home', true);
  await page.evaluate(() => { location.hash = '#/kana'; }); await page.waitForTimeout(900); await shot(page, 'n-kana');
  await page.evaluate(() => { location.hash = '#/words'; }); await page.waitForTimeout(900); await shot(page, 'n-words');
  await page.evaluate(() => { location.hash = '#/quiz'; }); await page.waitForTimeout(900); await shot(page, 'n-quiz');
  await page.click('[data-act="toggle-theme"]'); await page.waitForTimeout(600);
  /* 图标轨 1180 */
  await page.setViewportSize({ width: 1180, height: 860 });
  await page.evaluate(() => { location.hash = '#/home'; }); await page.waitForTimeout(1000); await shot(page, 'r-home');
  /* 手机 390 */
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await mctx.addInitScript({ path: PRESET });
  const mp = await mctx.newPage();
  mp.on('console', m => { if (m.type() === 'error') errs.push('M:' + m.text()); });
  mp.on('pageerror', e => errs.push('M:PAGEERROR ' + e.message));
  await mp.goto(URL); await mp.waitForTimeout(400); await preset(mp, '__PRESET_MID'); await mp.waitForTimeout(800);
  await shot(mp, 'm-home', true);
  await mp.evaluate(() => { location.hash = '#/kana'; }); await mp.waitForTimeout(900); await shot(mp, 'm-kana');
  await mp.evaluate(() => { location.hash = '#/words/review'; }); await mp.waitForTimeout(700);
  await mp.evaluate(() => { const b = document.querySelector('[data-act="start-review"]'); if (b) b.click(); });
  await mp.waitForTimeout(800); await shot(mp, 'm-review');
  await mp.evaluate(() => { location.hash = '#/quiz'; }); await mp.waitForTimeout(800);
  await mp.tap('[data-act="quiz-start"][data-type="word"]'); await mp.waitForTimeout(800); await shot(mp, 'm-quiz-session');
  await mp.evaluate(() => { location.hash = '#/home'; }); await mp.waitForTimeout(700);
  await mp.tap('[data-act="open-more"]'); await mp.waitForTimeout(700); await shot(mp, 'm-more');
  console.log('ERRS', JSON.stringify(errs));
  await browser.close();
})();
