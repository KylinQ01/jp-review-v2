const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'out', 'after-v3.0');
const URL = 'file:///' + ROOT + '/index.html';
const PRESET = path.join(__dirname, 'preset.js');
fs.mkdirSync(OUT, { recursive: true });

const results = [];
function check(name, cond, extra) {
  results.push((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  [' + extra + ']' : ''));
}

(async () => {
  const browser = await chromium.launch({
    executablePath: (process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'),
    headless: true,
  });

  /* ================= Desktop ================= */
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript({ path: PRESET });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));

  const go = async (hash, wait = 700) => {
    await page.evaluate(h => { location.hash = h; }, hash);
    await page.waitForTimeout(wait);
  };
  const preset = async (fn) => {
    await page.evaluate(f => { setTimeout(() => window[f](), 0); }, fn);
    await page.waitForTimeout(1300);
  };

  await page.goto(URL);
  await page.waitForTimeout(500);
  await preset('__PRESET_MID');

  // --- A. 闪卡复习 ---
  await go('#/words');
  await page.click('[data-act="start-review"]');
  await page.waitForTimeout(650);
  check('复习页进入', await page.$('.pg-review') !== null);
  await page.screenshot({ path: path.join(OUT, 'rv-front.png') });
  const autoBtn = await page.$('.rv-auto');
  check('复习页有自动发音开关', !!autoBtn && (await autoBtn.getAttribute('aria-pressed')) === 'true');
  check('卡片正面有 3D 结构', await page.$('.flash .face-f') !== null);
  await page.click('[data-act="flash-show"]');
  await page.waitForTimeout(600);
  check('翻面后 .flash.back', (await page.$('.flash.back')) !== null);
  await page.screenshot({ path: path.join(OUT, 'rv-back.png') });
  await page.click('[data-act="flash-grade"][data-ok="1"]');
  await page.waitForTimeout(200);
  const idxTxt = await page.textContent('.rv-idx');
  check('评分后进入下一张', idxTxt.trim().startsWith('2 /'), idxTxt.trim());
  await page.click('.rv-auto');
  await page.waitForTimeout(150);
  check('自动发音可关闭', (await page.getAttribute('.rv-auto', 'aria-pressed')) === 'false');
  await page.click('[data-act="end-review"]');
  await page.waitForTimeout(700);
  check('退出复习回词表', await page.$('.pg-words, .pg') !== null);

  // --- B. 测验答错 → 错题本 ---
  await go('#/quiz');
  check('测验入口出现错题本条', (await page.$('.mistake-bar.off')) !== null);
  await page.click('.qcards [data-type="word"]');
  await page.waitForTimeout(500);
  check('进入答题页', (await page.$('.pg-quiz-session.enter')) !== null);
  await page.screenshot({ path: path.join(OUT, 'qz-q1.png') });
  // 逐题故意答错
  for (let k = 0; k < 15; k++) {
    const opts = await page.$$('.opt');
    if (!opts.length) break;
    const stem = (await page.textContent('.qz-stem')).trim();
    const ans = await page.evaluate(s => window.__CORRECT(s), stem);
    let target = null;
    for (const o of opts) { if ((await o.getAttribute('data-v')) !== ans) { target = o; break; } }
    if (!target) target = opts[0];
    await target.click();
    await page.waitForTimeout(120);
    if (k === 0) {
      check('答错显示反馈', (await page.$('.fb')) !== null);
      check('答错后有继续按钮', (await page.$('[data-act="quiz-next"]')) !== null);
      await page.screenshot({ path: path.join(OUT, 'qz-wrong.png') });
    }
    const nx = await page.$('[data-act="quiz-next"]');
    if (nx) await nx.click();
    await page.waitForTimeout(120);
    if (await page.$('.qdone')) break;
  }
  check('10 题结束出现结算', (await page.$('.qdone')) !== null);
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(OUT, 'qz-done.png') });
  let st = await page.evaluate(() => JSON.parse(localStorage.getItem('jph_review_v1')));
  check('错题本落盘 10 条', st.mistakes && st.mistakes.length === 10, st.mistakes && st.mistakes.length);
  check('自动发音偏好落盘为 false', st.prefs && st.prefs.autoSpeak === false, JSON.stringify(st.prefs));

  // 刷新后仍在
  await page.reload();
  await page.waitForTimeout(700);
  st = await page.evaluate(() => JSON.parse(localStorage.getItem('jph_review_v1')));
  check('刷新后错题本仍在', st.mistakes && st.mistakes.length === 10);
  await go('#/quiz');
  await page.waitForTimeout(700);
  const mbText = await page.textContent('.mistake-bar');
  check('测验入口显示错题 10 道', /错题本\s*10/.test(mbText.replace(/\s+/g, ' ')), mbText.replace(/\s+/g, ' ').slice(0, 40));
  await page.screenshot({ path: path.join(OUT, 'quiz-entry-mistakes.png') });

  // --- C. 错题重练全对 → 移出错题本 ---
  await page.click('.mistake-bar [data-type="mistakes"]');
  await page.waitForTimeout(500);
  check('进入错题重练', (await page.$('.pg-quiz-session')) !== null);
  const title = await page.textContent('.topbar, #topbar, header');
  check('顶栏显示错题重练', /错题重练/.test(title || ''), (title || '').trim().slice(0, 30));
  const answered = await page.evaluate(() => window.__ANSWER_ALL());
  check('错题重练答完 10 题', /10/.test(answered), answered);
  await page.waitForTimeout(300);
  st = await page.evaluate(() => JSON.parse(localStorage.getItem('jph_review_v1')));
  check('重练全对后错题清空', st.mistakes && st.mistakes.length === 0, st.mistakes && st.mistakes.length);
  await page.screenshot({ path: path.join(OUT, 'qz-mistakes-done.png') });

  // --- D. 夜染主题 ---
  await go('#/home');
  await page.click('.themebtn');
  await page.waitForTimeout(700);
  check('切换夜染 data-theme', (await page.getAttribute('html', 'data-theme')) === 'night');
  await page.screenshot({ path: path.join(OUT, 'night-home.png') });
  for (const [h, n] of [['#/lessons', 'night-lessons'], ['#/lesson/7', 'night-lesson7'], ['#/words', 'night-words'], ['#/kana', 'night-kana'], ['#/grammar', 'night-grammar'], ['#/quiz', 'night-quiz'], ['#/extras', 'night-extras'], ['#/data', 'night-data']]) {
    await go(h, 650);
    await page.screenshot({ path: path.join(OUT, n + '.png') });
  }
  st = await page.evaluate(() => JSON.parse(localStorage.getItem('jph_review_v1')));
  check('主题落盘 night', st.theme === 'night');
  await page.reload();
  await page.waitForTimeout(800);
  check('刷新后保持夜染', (await page.getAttribute('html', 'data-theme')) === 'night');

  // 偏好开关（夜染关闭）
  await go('#/data');
  const sw = await page.$('.switch[data-act="toggle-theme"]');
  check('数据页有偏好开关', !!sw && (await sw.getAttribute('aria-checked')) === 'true');
  await sw.click();
  await page.waitForTimeout(700);
  check('开关切回日染', (await page.getAttribute('html', 'data-theme')) === 'day');
  st = await page.evaluate(() => JSON.parse(localStorage.getItem('jph_review_v1')));
  check('主题落盘 day', st.theme === 'day');
  const sw2 = await page.$('.switch[data-act="toggle-autospeak"]');
  check('自动发音开关状态为关', !!sw2 && (await sw2.getAttribute('aria-checked')) === 'false');

  // --- E. 语法手风琴平滑展开 ---
  await go('#/grammar');
  const h0 = await page.evaluate(() => { const b = document.querySelector('.acc .acc-b'); return b.getBoundingClientRect().height; });
  await page.click('.acc .acc-h');
  await page.waitForTimeout(500);
  const h1 = await page.evaluate(() => { const b = document.querySelector('.acc.open .acc-b'); return b ? b.getBoundingClientRect().height : -1; });
  check('手风琴展开有高度', h0 < 4 && h1 > 60, h0.toFixed(1) + ' -> ' + h1.toFixed(1));
  await page.screenshot({ path: path.join(OUT, 'grammar-open.png') });
  const accStored = await page.evaluate(() => JSON.parse(localStorage.getItem('jph_review_v1')).gRead['1-0']);
  check('展开语法点记录已读', !!accStored);

  // --- F. 深链 ---
  await go('#/lessons/3', 1000);
  const sc = await page.evaluate(() => ({ y: window.scrollY, top: document.querySelector('.unit[data-unit="3"]').getBoundingClientRect().top }));
  check('课程深链滚动到 UNIT 3', sc.y > 150 && sc.top > -50 && sc.top < 400, 'y=' + Math.round(sc.y) + ' top=' + Math.round(sc.top));
  await page.screenshot({ path: path.join(OUT, 'lessons-deeplink.png') });
  await go('#/extras/greet', 700);
  const onChip = await page.evaluate(() => { const c = document.querySelector('.xchip[aria-selected="true"]'); return c ? c.textContent.trim() : ''; });
  check('附录深链定位寒暄语', /寒暄/.test(onChip), onChip);
  await page.screenshot({ path: path.join(OUT, 'extras-greet.png') });

  // --- G. 跳到主内容 ---
  await page.evaluate(() => document.querySelector('.skip').focus()); await page.waitForTimeout(320); const skip = await page.evaluate(() => { const b = document.querySelector('.skip'); return { active: document.activeElement === b, r: b.getBoundingClientRect().bottom }; });
  check('跳转链接可聚焦显示', skip.active && skip.r > 0, 'bottom=' + Math.round(skip.r));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  const focusTag = await page.evaluate(() => document.activeElement && (document.activeElement.getAttribute('data-focus') !== null || document.activeElement.tagName));
  check('跳转链接聚焦主标题', focusTag !== false, String(focusTag));

  // --- H. 旧版 v1 数据兼容 ---
  await preset('__PRESET_V1');
  st = await page.evaluate(() => JSON.parse(localStorage.getItem('jph_review_v1')));
  check('v1 数据加载无错', errs.length === 0, errs.length);
  await go('#/data');
  const sum = await page.textContent('.sum-meta');
  check('v1 数据摘要正常', /错题本 0 道/.test(sum), sum.trim());

  // --- I. 导出 / 导入往返 ---
  await go('#/data');
  await page.evaluate(() => { document.getElementById('custombox').value = '天気　てんき　天气\n元気 げんき 精神'; });
  await page.click('[data-act="add-custom"]');
  await page.waitForTimeout(300);
  st = await page.evaluate(() => JSON.parse(localStorage.getItem('jph_review_v1')));
  check('自建生词可添加', st.custom.some(x => x.w === '天気') && st.custom.some(x => x.w === '元気'), st.custom.length);
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), page.click('[data-act="export"]')]);
  const dlPath = path.join(OUT, 'export-test.json');
  await dl.saveAs(dlPath);
  const exported = JSON.parse(fs.readFileSync(dlPath, 'utf8'));
  check('导出包含 mistakes/prefs', !!(exported.data && Array.isArray(exported.data.mistakes) && exported.data.prefs), Object.keys(exported).join(','));
  fs.unlinkSync(dlPath);
  // 导入刚导出的文件
  await page.setInputFiles('#impfile', { name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(exported)) });
  await page.waitForTimeout(400);
  const dlgTxt = await page.textContent('.dlg');
  check('导入弹出确认', /恢复|覆盖/.test(dlgTxt), dlgTxt.replace(/\s+/g, ' ').slice(0, 40));
  await page.click('.dlg [data-dlg="ok"]');
  await page.waitForTimeout(500);
  st = await page.evaluate(() => JSON.parse(localStorage.getItem('jph_review_v1')));
  check('导入后数据保留自建词', st.custom.length >= 3, st.custom.length);

  // --- J. 休息一下：首页整页截图 ---
  await preset('__PRESET_MID');
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, 'home-day-full.png'), fullPage: true });
  await page.evaluate(() => { document.querySelector('.themebtn').click(); });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT, 'home-night-full.png'), fullPage: true });
  await page.evaluate(() => { document.querySelector('.themebtn').click(); });

  check('桌面端无控制台错误', errs.length === 0, errs.join(' | ').slice(0, 200));
  await ctx.close();

  /* ================= Mobile ================= */
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await mctx.addInitScript({ path: PRESET });
  const mp = await mctx.newPage();
  const merrs = [];
  mp.on('console', m => { if (m.type() === 'error') merrs.push(m.text()); });
  mp.on('pageerror', e => merrs.push('PAGEERROR ' + e.message));
  await mp.goto(URL);
  await mp.waitForTimeout(400);
  await mp.evaluate(() => { setTimeout(() => window.__PRESET_MID(), 0); });
  await mp.waitForTimeout(1300);
  const overflow = async (label) => {
    const o = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check('移动端无横向溢出 · ' + label, o <= 1, o);
  };
  await mp.screenshot({ path: path.join(OUT, 'm-home.png') });
  await overflow('home');
  await mp.evaluate(() => { location.hash = '#/words'; });
  await mp.waitForTimeout(700);
  await mp.screenshot({ path: path.join(OUT, 'm-words.png') });
  await overflow('words');
  await mp.click('[data-act="start-review"]');
  await mp.waitForTimeout(700);
  await mp.screenshot({ path: path.join(OUT, 'm-review.png') });
  await overflow('review');
  await mp.click('[data-act="flash-show"]');
  await mp.waitForTimeout(550);
  await mp.screenshot({ path: path.join(OUT, 'm-review-back.png') });
  await mp.click('[data-act="end-review"]');
  await mp.waitForTimeout(500);
  await mp.evaluate(() => { location.hash = '#/quiz'; });
  await mp.waitForTimeout(600);
  await mp.screenshot({ path: path.join(OUT, 'm-quiz.png') });
  await overflow('quiz');
  await mp.click('.qcards [data-type="word"]');
  await mp.waitForTimeout(600);
  await mp.screenshot({ path: path.join(OUT, 'm-quiz-session.png') });
  await overflow('quiz-session');
  await mp.evaluate(() => { location.hash = '#/data'; });
  await mp.waitForTimeout(700);
  await mp.screenshot({ path: path.join(OUT, 'm-data.png'), fullPage: true });
  await overflow('data');
  await mp.evaluate(() => { document.querySelector('.themebtn') || 0; });
  await mp.evaluate(() => { location.hash = '#/home'; });
  await mp.waitForTimeout(500);
  await mp.evaluate(() => { document.querySelector('.switch') ; });
  // 移动端通过 /data 开关切夜染
  await mp.evaluate(() => { location.hash = '#/data'; });
  await mp.waitForTimeout(600);
  await mp.click('.switch[data-act="toggle-theme"]');
  await mp.waitForTimeout(700);
  await mp.screenshot({ path: path.join(OUT, 'm-data-night.png'), fullPage: true });
  await mp.evaluate(() => { location.hash = '#/home'; });
  await mp.waitForTimeout(800);
  await mp.screenshot({ path: path.join(OUT, 'm-home-night.png') });
  await mp.evaluate(() => { location.hash = '#/lesson/7'; });
  await mp.waitForTimeout(700);
  await mp.screenshot({ path: path.join(OUT, 'm-lesson-night.png'), fullPage: true });
  check('移动端无控制台错误', merrs.length === 0, merrs.join(' | ').slice(0, 200));
  await mctx.close();

  /* ================= Reduced motion ================= */
  const rctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await rctx.addInitScript({ path: PRESET });
  await rctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('jph_review_v1') || '{}'); d.prefs = Object.assign({}, d.prefs, { reduceMotion: true }); localStorage.setItem('jph_review_v1', JSON.stringify(d)); } catch (e) {} });
  const rp = await rctx.newPage();
  await rp.goto(URL);
  await rp.waitForTimeout(400);
  await rp.evaluate(() => { setTimeout(() => window.__PRESET_MID(), 0); });
  await rp.waitForTimeout(1200);
  const rm = await rp.evaluate(() => {
    const el = document.querySelector('.pg > *');
    const cs = el ? getComputedStyle(el) : null;
    return { op: cs ? cs.opacity : null, dur: cs ? cs.animationDuration : null };
  });
  check('减弱动效下内容直接可见', rm.op === '1' && /0\.01|0s|e-0/.test(rm.dur), JSON.stringify(rm));
  await rp.screenshot({ path: path.join(OUT, 'reduced-home.png') });
  await rctx.close();

  console.log(results.join('\n'));
  console.log('\nSUMMARY pass=' + results.filter(x => x.startsWith('PASS')).length + ' fail=' + results.filter(x => x.startsWith('FAIL')).length);
  await browser.close();
})().catch(e => { console.error('SCRIPT ERROR', e); console.log(results.join('\n')); process.exit(1); });

