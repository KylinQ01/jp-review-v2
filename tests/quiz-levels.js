const { chromium } = require('playwright-core');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'out', 'quiz-levels');
const URL = 'file:///' + ROOT + '/index.html';
const fs = require('fs');

const results = [];
function check(name, cond, extra) {
  results.push((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  [' + extra + ']' : ''));
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    executablePath: (process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'),
    headless: true,
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));

  // 测试侧复算与站内一致的分档规则，并建立每档 / 每课词集合
  await page.goto(URL);
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const lessons = [].concat(window.LESSONS_1, window.LESSONS_2, window.LESSONS_3, window.LESSONS_4);
    window.__QD = { easy: [], medium: [], hard: [], byLesson: {} };
    for (const l of lessons) {
      window.__QD.byLesson[l.n] = [];
      for (const w of l.words) {
        const k = w.k || w.w || '';
        let mora = 0;
        for (let i = 0; i < k.length; i++) if ('ぁぃぅぇぉゃゅょっー'.indexOf(k.charAt(i)) < 0) mora++;
        const hasKanji = /[\u4e00-\u9fff]/.test(w.w);
        const score = (mora >= 6 ? 2 : (mora >= 5 ? 1 : 0)) + (hasKanji ? 1 : 0) + (l.n > 16 ? 2 : (l.n > 8 ? 1 : 0));
        const d = score >= 3 ? 'hard' : (score === 2 ? 'medium' : 'easy');
        window.__QD[d].push({ w: w.w, m: w.m, lesson: l.n });
        window.__QD.byLesson[l.n].push({ w: w.w, m: w.m });
      }
    }
  });

  await page.evaluate(() => { location.hash = '#/quiz'; });
  await page.waitForTimeout(900);
  const entry = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('.diff-btn'));
    const cards = Array.from(document.querySelectorAll('.qcards .qcard-btn')).map(b => b.textContent.replace(/\s+/g, ' ').trim());
    const lq = Array.from(document.querySelectorAll('.lq-btn'));
    return {
      diffs: btns.map(b => ({ id: b.getAttribute('data-diff'), pressed: b.getAttribute('aria-pressed'), text: b.textContent.replace(/\s+/g, ' ').trim() })),
      cards,
      lqCount: lq.length,
      firstLq: lq[0] ? lq[0].textContent.replace(/\s+/g, ' ').trim() : '',
      lastLq: lq[lq.length - 1] ? lq[lq.length - 1].textContent.replace(/\s+/g, ' ').trim() : ''
    };
  });
  const cnt = await page.evaluate(() => ({ easy: window.__QD.easy.length, medium: window.__QD.medium.length, hard: window.__QD.hard.length }));
  check('测验页出现简单/中等/困难三个难度', entry.diffs.length === 3 && entry.diffs.map(x => x.id).join(',') === 'easy,medium,hard', JSON.stringify(entry.diffs.map(x => x.id)));
  check('三档词数合计 240 且每档足够出 10 题', cnt.easy + cnt.medium + cnt.hard === 240 && cnt.easy >= 10 && cnt.medium >= 10 && cnt.hard >= 10, JSON.stringify(cnt));
  check('难度按钮显示的词数与分档一致', entry.diffs.every(d => d.text.includes(String(cnt[d.id]))), entry.diffs.map(d => d.text).join(' | '));
  check('默认选中简单难度', entry.diffs[0].pressed === 'true' && entry.diffs[1].pressed === 'false' && entry.diffs[2].pressed === 'false');
  check('单词题型卡片显示当前难度与词数', /简单/.test(entry.cards[2]) && new RegExp(cnt.easy + ' 词').test(entry.cards[2]) && /简单/.test(entry.cards[3]), entry.cards[2] + ' / ' + entry.cards[3]);
  check('每课单词测试列出全部 24 课', entry.lqCount === 24 && /01/.test(entry.firstLq) && /24/.test(entry.lastLq), entry.firstLq + ' ... ' + entry.lastLq);
  await page.screenshot({ path: path.join(OUT, 'quiz-entry.png'), fullPage: true });

  // ---- 中等难度 · 日→中 ----
  await page.click('.diff-btn[data-diff="medium"]');
  await page.waitForTimeout(900);
  const midState = await page.evaluate(() => ({
    pressed: Array.from(document.querySelectorAll('.diff-btn')).map(b => b.getAttribute('data-diff') + ':' + b.getAttribute('aria-pressed')),
    hint: document.querySelectorAll('.qcards .qcard-btn')[2].textContent.replace(/\s+/g, ' ')
  }));
  check('切换到中等难度后选中态与卡片提示同步', /medium:true/.test(midState.pressed.join(',')) && /中等/.test(midState.hint), midState.pressed.join(',') + ' | ' + midState.hint);
  await page.click('.qcards [data-type="word"]');
  await page.waitForTimeout(700);
  const midQuiz = await page.evaluate(() => ({
    sub: document.querySelector('.qz-sub') ? document.querySelector('.qz-sub').textContent : '',
    stem: document.querySelector('.qz-stem') ? document.querySelector('.qz-stem').textContent.replace(/\s+/g, '') : '',
    top: document.querySelector('.qz-top') ? document.querySelector('.qz-top').textContent.replace(/\s+/g, ' ') : '',
    card: document.querySelector('.qz-card').getAttribute('data-diff'),
    inMedium: window.__QD.medium.some(x => x.w === document.querySelector('.qz-stem').textContent.replace(/\s+/g, '')),
    inEasy: window.__QD.easy.some(x => x.w === document.querySelector('.qz-stem').textContent.replace(/\s+/g, ''))
  }));
  check('中等单词日→中：标题/副标题标注中等难度且共 10 题', /中等难度/.test(midQuiz.sub) && /\/ 10 题/.test(midQuiz.top) && midQuiz.card === 'medium', midQuiz.sub + ' | ' + midQuiz.top + ' | ' + midQuiz.card);
  check('中等单词日→中：抽到的题确实来自中等词库', midQuiz.inMedium && !midQuiz.inEasy, midQuiz.stem);
  await page.screenshot({ path: path.join(OUT, 'quiz-medium.png') });
  await page.click('[data-act="end-quiz"]');
  await page.waitForTimeout(900);

  // ---- 困难难度 · 中→日 ----
  await page.click('.diff-btn[data-diff="hard"]');
  await page.waitForTimeout(900);
  await page.click('.qcards [data-type="mean"]');
  await page.waitForTimeout(700);
  const hardQuiz = await page.evaluate(() => ({
    sub: document.querySelector('.qz-sub') ? document.querySelector('.qz-sub').textContent : '',
    stem: document.querySelector('.qz-stem') ? document.querySelector('.qz-stem').textContent.replace(/\s+/g, '') : '',
    card: document.querySelector('.qz-card').getAttribute('data-diff'),
    inHard: window.__QD.hard.some(x => x.m === document.querySelector('.qz-stem').textContent.replace(/\s+/g, ''))
  }));
  check('困难单词中→日：标注困难难度且抽到困难词库', /困难难度/.test(hardQuiz.sub) && hardQuiz.card === 'hard' && hardQuiz.inHard, hardQuiz.sub + ' | ' + hardQuiz.stem);
  await page.screenshot({ path: path.join(OUT, 'quiz-hard-mean.png') });
  await page.click('[data-act="end-quiz"]');
  await page.waitForTimeout(900);

  // ---- 每课单词测试：测验页入口 ----
  await page.click('.lq-btn[data-n="7"]');
  await page.waitForTimeout(700);
  const lq7 = await page.evaluate(() => ({
    sub: document.querySelector('.qz-sub') ? document.querySelector('.qz-sub').textContent : '',
    stem: document.querySelector('.qz-stem') ? document.querySelector('.qz-stem').textContent.replace(/\s+/g, '') : '',
    top: document.querySelector('.qz-top') ? document.querySelector('.qz-top').textContent.replace(/\s+/g, ' ') : '',
    title: (document.querySelector('.topbar, #topbar, header') || {}).textContent || '',
    inLesson: window.__QD.byLesson[7].some(x => x.w === document.querySelector('.qz-stem').textContent.replace(/\s+/g, '') || x.m === document.querySelector('.qz-stem').textContent.replace(/\s+/g, ''))
  }));
  check('第 7 课单词测试：共 10 题且只出第 7 课单词', /第 7 课单词/.test(lq7.sub) && /\/ 10 题/.test(lq7.top) && lq7.inLesson, lq7.sub + ' | ' + lq7.top + ' | ' + lq7.stem);
  check('顶栏显示第 7 课单词测试', /第 7 课单词测试/.test(lq7.title), lq7.title.replace(/\s+/g, ' ').slice(0, 40));
  await page.screenshot({ path: path.join(OUT, 'quiz-lesson7.png') });
  await page.click('[data-act="end-quiz"]');
  await page.waitForTimeout(700);

  // ---- 每课单词测试：课程详情页入口 ----
  await page.evaluate(() => { location.hash = '#/lesson/12'; });
  await page.waitForTimeout(800);
  const btn12 = await page.$('[data-act="quiz-start"][data-type="lesson"][data-n="12"]');
  const btn12Text = btn12 ? (await btn12.textContent()).replace(/\s+/g, ' ').trim() : '';
  check('课程页有「本课单词测试」按钮', !!btn12 && /本课单词测试/.test(btn12Text), btn12Text);
  if (btn12) {
    await btn12.click();
    await page.waitForTimeout(700);
    const lq12 = await page.evaluate(() => ({
      sub: document.querySelector('.qz-sub') ? document.querySelector('.qz-sub').textContent : '',
      top: document.querySelector('.qz-top') ? document.querySelector('.qz-top').textContent.replace(/\s+/g, ' ') : '',
      stem: document.querySelector('.qz-stem') ? document.querySelector('.qz-stem').textContent.replace(/\s+/g, '') : '',
      inLesson: window.__QD.byLesson[12].some(x => x.w === document.querySelector('.qz-stem').textContent.replace(/\s+/g, '') || x.m === document.querySelector('.qz-stem').textContent.replace(/\s+/g, ''))
    }));
    check('课程页进入第 12 课单词测试且只出本课词', /第 12 课单词/.test(lq12.sub) && /\/ 10 题/.test(lq12.top) && lq12.inLesson, lq12.sub + ' | ' + lq12.stem);
    await page.click('[data-act="end-quiz"]');
    await page.waitForTimeout(600);
  }

  check('全程无控制台错误', errs.length === 0, errs.join(' | ').slice(0, 300));

  console.log(results.join('\n'));
  console.log('\nSUMMARY pass=' + results.filter(x => x.startsWith('PASS')).length + ' fail=' + results.filter(x => x.startsWith('FAIL')).length);
  await browser.close();
})().catch(e => { console.error('SCRIPT ERROR', e); console.log(results.join('\n')); process.exit(1); });