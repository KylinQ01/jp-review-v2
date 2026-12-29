/* v4.2 演示动图录制：Playwright 录屏（webm）→ ffmpeg 转 GIF（仅开发用） */
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..');
const URL = 'file:///' + ROOT + '/index.html';
const EDGE = (process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe');
const RAW = path.join(__dirname, 'out', 'demo-raw');
if (!fs.existsSync(RAW)) fs.mkdirSync(RAW, { recursive: true });

const CURSOR = () => {
  const css = `
  .demo-cursor{position:fixed;z-index:2147483647;left:-60px;top:-60px;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;
    pointer-events:none;background:radial-gradient(circle at 35% 30%,#A5B4FC,#4F46E5 70%);border:2.5px solid #fff;
    box-shadow:0 3px 12px rgba(15,23,42,.4);transition:transform .12s ease, background .2s ease;opacity:0}
  .demo-cursor.on{opacity:1}
  .demo-cursor.down{transform:scale(.68);background:radial-gradient(circle at 35% 30%,#FDE68A,#F59E0B 72%)}
  .demo-cursor::after{content:"";position:absolute;inset:-9px;border-radius:50%;border:2px solid rgba(99,102,241,.85);opacity:0;transform:scale(.4)}
  .demo-cursor.down::after{animation:demoTap .42s ease-out}
  @keyframes demoTap{0%{opacity:.95;transform:scale(.5)}100%{opacity:0;transform:scale(2.3)}}
  `;
  const inject = () => {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const c = document.createElement('div'); c.className = 'demo-cursor'; document.body.appendChild(c);
    window.addEventListener('mousemove', e => { c.classList.add('on'); c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    window.addEventListener('mousedown', () => c.classList.add('down'), true);
    window.addEventListener('mouseup', () => c.classList.remove('down'), true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject); else inject();
};

/* 演示用学习进度（与 qa/preset.js 的 MID 等价，但直接写 localStorage，不触发刷新，录屏更干净） */
const DEMO_PRESET = () => {
  try {
    const now = Date.now(), DAY = 86400000;
    const key = ts => { const d = new Date(ts), m = d.getMonth() + 1, dd = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (dd < 10 ? '0' + dd : dd); };
    const S = {
      words: {}, learned: {}, kana: {}, quiz: { taken: 120, right: 94 }, days: {}, notes: { '7': '第 7 课 基本课文：形容词的过去式。' },
      custom: [{ w: '図書館', k: 'としょかん', m: '图书馆' }], v: 2,
      daily: { date: '', cards: 0, quizzes: 0, goalCards: 0, goalSource: 'none' },
      gRead: {}, gHeard: {}, streakBest: 9, milestones: {}, theme: 'day', lastVisit: 0
    };
    for (let n = 1; n <= 7; n++) S.learned[n] = now - (9 - n) * DAY;
    for (let n = 1; n <= 7; n++) for (let gi = 0; gi < 3; gi++) { if (n === 7 && gi === 2) continue; S.gRead[n + '-' + gi] = now - (9 - n) * DAY - 1000; }
    for (let gi = 0; gi < 3; gi++) S.gRead['6-' + gi] = now - 3600000;
    S.gHeard['7-0'] = now - 7200000;
    const put = (id, box, due) => { S.words[id] = { box, right: box + 1, wrong: box > 3 ? 0 : 2, due }; };
    for (let i = 0; i < 10; i++) put('1-' + i, i < 7 ? 5 : 4, now + 20 * DAY);
    for (let i = 0; i < 10; i++) put('2-' + i, 4, now + 12 * DAY);
    for (let i = 0; i < 10; i++) put('3-' + i, i < 8 ? 5 : 4, now + 14 * DAY);
    for (let i = 0; i < 10; i++) put('4-' + i, i < 6 ? 5 : 4, now + 16 * DAY);
    for (let i = 0; i < 10; i++) put('5-' + i, 3, now + 5 * DAY);
    for (let i = 0; i < 6; i++) put('6-' + i, 2, now - 3600000);
    for (let i = 6; i < 10; i++) put('6-' + i, 1, now + 3 * DAY);
    for (let i = 0; i < 6; i++) put('7-' + i, 2, now - 7200000);
    for (let i = 6; i < 10; i++) put('7-' + i, 2, now + 3 * DAY);
    'あいうえおかきくけこ'.split('').forEach(k => { S.kana[k] = { right: 2, wrong: 0 }; });
    S.kana['さ'] = { right: 1, wrong: 1 };
    for (let d = 1; d <= 6; d++) S.days[key(now - d * DAY)] = 4 + d;
    localStorage.setItem('jph_review_v1', JSON.stringify(S));
  } catch (e) {}
};

const wait = (p, ms) => p.waitForTimeout(ms);

async function glide(page, x, y, steps = 12, stepMs = 20) {
  const from = await page.evaluate(() => ({ x: window.__mx || 640, y: window.__my || 420 }));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, e = 1 - Math.pow(1 - t, 3);
    const cx = from.x + (x - from.x) * e, cy = from.y + (y - from.y) * e;
    await page.mouse.move(cx, cy);
    await page.evaluate(([a, b]) => { window.__mx = a; window.__my = b; }, [cx, cy]);
    await wait(page, stepMs);
  }
}
async function clickAt(page, x, y, after = 0) {
  await glide(page, x, y);
  await page.mouse.down(); await wait(page, 55); await page.mouse.up();
  if (after) await wait(page, after);
}
async function center(page, sel) {
  return await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, sel);
}
async function clickSel(page, sel, after = 0) {
  const p = await center(page, sel);
  if (!p) { await page.click(sel).catch(() => {}); if (after) await wait(page, after); return; }
  await clickAt(page, p.x, p.y, after);
}
async function clickText(page, rootSel, text, after = 0) {
  const p = await page.evaluate(([rs, tx]) => {
    const el = Array.from(document.querySelectorAll(rs)).find(x => x.textContent.includes(tx));
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, [rootSel, text]);
  if (!p) return false;
  await clickAt(page, p.x, p.y, after);
  return true;
}
async function navTo(page, label, after = 1200) {
  return await clickText(page, '#nav .nv', label, after);
}

async function openScene(browser, w, h, withPreset) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, recordVideo: { dir: RAW, size: { width: w, height: h } } });
  if (withPreset) await ctx.addInitScript(DEMO_PRESET);
  await ctx.addInitScript({ path: path.join(__dirname, 'preset.js') });
  await ctx.addInitScript(CURSOR);
  const page = await ctx.newPage();
  const t0 = Date.now();
  await page.goto(URL);
  const v = page.video();
  return { ctx, page, v, t0 };
}
async function finish(ctx, page, v, name) {
  const tmp = path.join(RAW, name + '.src.webm');
  await ctx.close();
  await v.saveAs(tmp);
  return tmp;
}

(async () => {
  const only = process.argv[2] || '';
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const errs = [];

  /* 1. hero：首屏入场 + 侧栏选中切换（拖尾/高光）+ 页面过渡 */
  if (!only || only === 'hero') {
    const { ctx, page, v } = await openScene(browser, 1280, 800, false);
    page.on('pageerror', e => errs.push('hero:' + e.message));
    await wait(page, 2300);
    await navTo(page, '五十音', 1450);
    await navTo(page, '课程', 1200);
    await navTo(page, '单词复习', 1450);
    await navTo(page, '语法速查', 1250);
    console.log('hero', await finish(ctx, page, v, 'hero'));
  }

  /* 2. quiz：答题正确冲击波 + 连击 + XP 飘字 */
  if (!only || only === 'quiz') {
    const { ctx, page, v } = await openScene(browser, 1280, 800, false);
    page.on('pageerror', e => errs.push('quiz:' + e.message));
    await wait(page, 1700);
    await page.evaluate(() => { location.hash = '#/quiz'; });
    await wait(page, 1400);
    await clickSel(page, '[data-act="quiz-start"][data-type="kana"]', 1500);
    async function answerOne() {
      const p = await page.evaluate(() => {
        const stem = (document.querySelector('.qz-stem') || {}).textContent || '';
        const ans = window.__CORRECT(stem);
        const t = Array.from(document.querySelectorAll('.opt')).find(o => o.getAttribute('data-v') === ans) || document.querySelector('.opt');
        if (!t) return null;
        const r = t.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      if (!p) return;
      await clickAt(page, p.x, p.y, 1500);
    }
    await answerOne();
    await clickSel(page, '[data-act="quiz-next"]', 800);
    await answerOne();
    await wait(page, 700);
    console.log('quiz', await finish(ctx, page, v, 'quiz'));
  }

  /* 3. review：闪卡翻面 + 记住了冲击波 + 下一张卡滑入 */
  if (!only || only === 'review') {
    const { ctx, page, v } = await openScene(browser, 1280, 800, true);
    page.on('pageerror', e => errs.push('review:' + e.message));
    await wait(page, 1900);
    await page.evaluate(() => { location.hash = '#/words'; });
    await wait(page, 1400);
    await clickSel(page, '[data-act="start-review"]', 1500);
    await clickSel(page, '[data-act="flash-show"]', 1050);
    await clickSel(page, '[data-act="flash-grade"][data-ok="1"]', 1700);
    console.log('review', await finish(ctx, page, v, 'review'));
  }

  /* 4. extras：附录表分类平滑切换 + 敬体简体对照表 */
  if (!only || only === 'extras') {
    const { ctx, page, v } = await openScene(browser, 1280, 800, false);
    page.on('pageerror', e => errs.push('extras:' + e.message));
    await wait(page, 1700);
    await page.evaluate(() => { location.hash = '#/extras/polite'; });
    await wait(page, 1500);
    await clickSel(page, '.xchip[data-id="verbs"]', 1500);
    await clickSel(page, '.xchip[data-id="adj"]', 1500);
    await clickSel(page, '.xchip[data-id="polite"]', 1400);
    await page.mouse.wheel(0, 430);
    await wait(page, 900);
    console.log('extras', await finish(ctx, page, v, 'extras'));
  }

  /* 5. kana：五十音点读 + 浊音/拗音平滑切换 */
  if (!only || only === 'kana') {
    const { ctx, page, v } = await openScene(browser, 1280, 800, false);
    page.on('pageerror', e => errs.push('kana:' + e.message));
    await wait(page, 1700);
    await page.evaluate(() => { location.hash = '#/kana'; });
    await wait(page, 1600);
    const cell = await center(page, '.krow:nth-child(2) .kcell:nth-child(2)');
    if (cell) await clickAt(page, cell.x, cell.y, 850);
    const cellB = await center(page, '.krow:nth-child(3) .kcell:nth-child(1)');
    if (cellB) await clickAt(page, cellB.x, cellB.y, 750);
    await clickSel(page, '[data-act="kana-tab"][data-tab="dakuon"]', 1500);
    const cell2 = await center(page, '.krow:nth-child(1) .kcell:nth-child(3)');
    if (cell2) await clickAt(page, cell2.x, cell2.y, 1000);
    console.log('kana', await finish(ctx, page, v, 'kana'));
  }

  /* 6. theme：日染 → 夜染主题切换 */
  if (!only || only === 'theme') {
    const { ctx, page, v } = await openScene(browser, 1280, 800, true);
    page.on('pageerror', e => errs.push('theme:' + e.message));
    await wait(page, 2100);
    await clickSel(page, '[data-act="toggle-theme"]', 2100);
    await clickSel(page, '[data-act="toggle-theme"]', 1900);
    console.log('theme', await finish(ctx, page, v, 'theme'));
  }

  /* 7. mobile：移动端首页 + 更多抽屉 + 底部导航 */
  if (!only || only === 'mobile') {
    const { ctx, page, v } = await openScene(browser, 390, 844, true);
    page.on('pageerror', e => errs.push('mobile:' + e.message));
    await wait(page, 1700);
    await page.mouse.wheel(0, 400);
    await wait(page, 700);
    await page.mouse.wheel(0, -400);
    await wait(page, 550);
    await clickSel(page, '[data-act="open-more"]', 1050);
    await clickText(page, '.sheetc', '语法速查', 1200);
    await clickText(page, '.tb-item', '单词', 2200);
    console.log('mobile', await finish(ctx, page, v, 'mobile'));
  }

  console.log('ERRS ' + JSON.stringify(errs));
  await browser.close();
})();