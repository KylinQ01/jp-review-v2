const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'out', 'features');
const URL = 'file:///' + ROOT.replace(/\\/g, '/') + '/index.html';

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
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  await page.goto(URL);
  await page.waitForTimeout(500);

  // ---------- 7 · 测验入口：7 种题型 + 弱项卡 + 模拟考卡 ----------
  await page.evaluate(() => { location.hash = '#/quiz'; });
  await page.waitForTimeout(700);
  const entry = await page.evaluate(() => ({
    cards: Array.from(document.querySelectorAll('.qcards .qcard-btn')).map(b => b.getAttribute('data-type')),
    weak: !!document.querySelector('.weak-card'),
    mock: !!document.querySelector('.mock-card'),
    mockBtn: !!document.querySelector('.mock-go')
  }));
  check('测验入口共 7 种题型，保留前 5 项顺序并追加听写/拼写', entry.cards.length === 7 && entry.cards.slice(0, 5).join(',') === 'kana,sound,word,mean,sentence' && entry.cards.slice(5).join(',') === 'dictation,spell', entry.cards.join(','));
  check('测验入口出现弱项专练卡与 N5 模拟考试卡', entry.weak && entry.mock && entry.mockBtn);
  await page.screenshot({ path: path.join(OUT, 'quiz-entry.png'), fullPage: true });

  // ---------- 3 · 听音写词：输入假名判对 ----------
  await page.click('.qcards [data-type="dictation"]');
  await page.waitForTimeout(600);
  const dict = await page.evaluate(() => {
    const lessonList = [].concat(window.LESSONS_1, window.LESSONS_2, window.LESSONS_3, window.LESSONS_4);
    const all = [];
    lessonList.forEach(l => l.words.forEach((w, i) => all.push({ id: l.n + '-' + i, w: w.w, k: w.k || w.w, m: w.m, lesson: l.n })));
    const spk = document.querySelector('.qz-play') ? document.querySelector('.qz-play').getAttribute('data-text') : '';
    const hit = all.find(x => x.k === spk) || all.find(x => x.w === spk);
    return {
      hasInput: !!document.getElementById('qzInput'),
      inputType: (document.getElementById('qzInput') || {}).type,
      sub: (document.querySelector('.qz-sub') || {}).textContent || '',
      spk, ans: hit ? hit.k : '', w: hit ? hit.w : ''
    };
  });
  check('听音写词题渲染输入框与发音按钮', dict.hasInput && dict.inputType === 'text' && /听发音，写出日文单词/.test(dict.sub), dict.sub);
  await page.fill('#qzInput', dict.ans);
  await page.press('#qzInput', 'Enter');
  await page.waitForTimeout(500);
  const dictAfter = await page.evaluate(() => ({
    ok: !!document.querySelector('.qz-input.ok'),
    fb: (document.querySelector('.fb') || {}).textContent || '',
    mistakes: (JSON.parse(localStorage.getItem('jph_review_v1') || '{}').mistakes || []).length
  }));
  check('听音写词填假名判对并正常反馈', dictAfter.ok && /正确/.test(dictAfter.fb) && dictAfter.mistakes === 0, dictAfter.fb);
  await page.click('[data-act="quiz-next"]');
  await page.waitForTimeout(450);

  // 第二题故意答错 -> 进入错题本与弱项
  await page.fill('#qzInput', 'ぜんぜんちがう');
  await page.press('#qzInput', 'Enter');
  await page.waitForTimeout(450);
  const wrongAfter = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('jph_review_v1') || '{}');
    return { bad: !!document.querySelector('.qz-input.bad'), mistakes: (s.mistakes || []).length, weakWrong: Object.values((s.weak && s.weak.words) || {}).filter(x => x && x.wrong > 0).length };
  });
  check('听音写词答错进入错题本并记入弱项', wrongAfter.bad && wrongAfter.mistakes === 1 && wrongAfter.weakWrong === 1, JSON.stringify(wrongAfter));
  await page.screenshot({ path: path.join(OUT, 'dictation.png') });

  // 重练错题：输入题保留输入模式
  await page.evaluate(() => { location.hash = '#/quiz'; });
  await page.waitForTimeout(650);
  const weakBefore = await page.evaluate(() => {
    const wc = document.querySelector('.weak-card');
    return { txt: wc ? wc.textContent.replace(/\s+/g, ' ') : '', enabled: wc ? !wc.querySelector('button').disabled : false };
  });
  check('弱项卡显示弱项数量并可用', /弱项专练\s*1/.test(weakBefore.txt) && weakBefore.enabled, weakBefore.txt.slice(0, 80));
  await page.click('[data-type="wrong-check"]').catch(() => {});
  // 从错题本重练
  await page.click('.mistake-bar:not(.weak-card) [data-type="mistakes"]').catch(() => {});
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('[data-type="mistakes"]')).pop();
    if (b) b.click();
  });
  await page.waitForTimeout(600);
  const redo = await page.evaluate(() => ({
    hash: location.hash,
    input: !!document.getElementById('qzInput'),
    qtype: (document.querySelector('.qz-card') || {}).getAttribute ? document.querySelector('.qz-card').getAttribute('data-qtype') : ''
  }));
  check('错题本可重练听写输入题', redo.hash === '#/quiz/session' && redo.input && redo.qtype === 'mistakes', JSON.stringify(redo));
  await page.evaluate(() => { location.hash = '#/quiz'; });
  await page.waitForTimeout(500);

  // ---------- 3b · 看中文写日文：汉字/假名都接受 ----------
  await page.click('.qcards [data-type="spell"]');
  await page.waitForTimeout(600);
  const spell = await page.evaluate(() => {
    const lessonList = [].concat(window.LESSONS_1, window.LESSONS_2, window.LESSONS_3, window.LESSONS_4);
    const all = [];
    lessonList.forEach(l => l.words.forEach((w, i) => all.push({ w: w.w, k: w.k || w.w, m: w.m })));
    const stem = document.querySelector('.qz-stem').textContent.replace(/\s+/g, '');
    const hit = all.find(x => x.m === stem);
    return { hasInput: !!document.getElementById('qzInput'), stem, ans: hit ? hit.w : '', kana: hit ? hit.k : '' };
  });
  check('看中文写日文题渲染中文题干与输入框', spell.hasInput && !!spell.stem);
  await page.fill('#qzInput', spell.ans);
  await page.click('[data-act="quiz-input-submit"]');
  await page.waitForTimeout(450);
  const spellOk = await page.evaluate(() => !!document.querySelector('.qz-input.ok'));
  check('看中文写日文写汉字判对', spellOk, spell.stem + ' → ' + spell.ans);
  await page.click('[data-act="quiz-next"]');
  await page.waitForTimeout(400);
  await page.fill('#qzInput', 'xyz');
  await page.press('#qzInput', 'Enter');
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(OUT, 'spell.png') });
  await page.evaluate(() => { location.hash = '#/quiz'; });
  await page.waitForTimeout(600);

  // 弱项专练启动
  await page.click('.weak-card button');
  await page.waitForTimeout(550);
  const weakQ = await page.evaluate(() => ({
    hash: location.hash,
    sub: (document.querySelector('.qz-sub') || {}).textContent || ''
  }));
  check('弱项专练按错词生成专属练习卷', weakQ.hash === '#/quiz/session' && /弱项专练/.test(weakQ.sub), weakQ.sub);
  await page.evaluate(() => { location.hash = '#/quiz'; });
  await page.waitForTimeout(500);

  // ---------- 4/5 · N5 模拟考试 ----------
  await page.click('.mock-go');
  await page.waitForTimeout(650);
  const mock0 = await page.evaluate(() => ({
    hash: location.hash,
    no: document.querySelectorAll('.mock-no').length,
    timer: (document.getElementById('mockTimer') || {}).textContent || '',
    opts: document.querySelectorAll('.mock-opt').length,
    part: (document.querySelector('.pg-mock') || {}).className || ''
  }));
  check('N5 真题模拟：2021.12 卷 43 题答题卡 + 60 分钟倒计时 + 4 选项', mock0.hash === '#/mock/session' && mock0.no === 43 && /^(60|59):\d{2}$/.test(mock0.timer) && mock0.opts === 4 && /pg-mock/.test(mock0.part), JSON.stringify(mock0));
  await page.screenshot({ path: path.join(OUT, 'mock-session.png'), fullPage: true });
  await page.click('.mock-opt');
  await page.waitForTimeout(250);
  const picked = await page.evaluate(() => ({ n: document.querySelectorAll('.mock-opt.picked').length, right: document.querySelectorAll('.mock-opt.right').length, fb: document.querySelectorAll('.fb').length }));
  check('模拟考试可选中选项且不显对错', picked.n === 1 && picked.right === 0 && picked.fb === 0, JSON.stringify(picked));
  await page.click('[data-act="mock-next"]');
  await page.waitForTimeout(300);
  const jumped = await page.evaluate(() => (document.querySelector('.mock-no.cur') || {}).textContent);
  check('下一题按钮切到第 2 题', jumped === '2', String(jumped));
  await page.click('.mock-no[data-i="20"]');
  await page.waitForTimeout(300);
  const part2 = await page.evaluate(() => ({
    text: (document.querySelector('.mock-part') || {}).textContent.replace(/\s+/g, ' '),
    head: (document.querySelector('.pg-mock .h1') || {}).textContent
  }));
  check('答题卡可跳转到第 21 题（文字・語彙末题）', /第 21 \/ 43 题/.test(part2.head) && /文字・語彙/.test(part2.text) && /第 21 \/ 21 题/.test(part2.text), part2.head + ' | ' + part2.text);
  await page.click('.mock-no[data-i="34"]');
  await page.waitForTimeout(300);
  const passage1 = await page.evaluate(() => ({ pass: (document.querySelector('.mock-passage') || {}).textContent || '', sub: (document.querySelector('.qz-sub') || {}).textContent || '' }));
  check('2021.12 文法文章题渲染阅读原文', /サンホさん/.test(passage1.pass) && /文章语法/.test(passage1.sub), JSON.stringify(passage1).slice(0, 120));
  await page.click('.mock-no[data-i="21"]');
  await page.waitForTimeout(300);
  const part2b = await page.evaluate(() => (document.querySelector('.mock-part') || {}).textContent.replace(/\s+/g, ' '));
  check('第 22 题进入文法・読解部分', /文法・読解/.test(part2b) && /第 1 \/ 22 题/.test(part2b), part2b);
  await page.click('.mock-submit-all');
  await page.waitForTimeout(300);
  const dlg = await page.evaluate(() => ({ open: !!document.querySelector('.dlg'), body: (document.querySelector('.dlg-b') || {}).textContent || '' }));
  check('交卷先弹出确认框并提示未答题数', dlg.open && /42 题没有作答/.test(dlg.body), dlg.body);
  await page.click('.dlg [data-dlg="ok"]');
  await page.waitForTimeout(750);
  const mockRes = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('jph_review_v1') || '{}');
    return {
      hash: location.hash,
      resNo: document.querySelectorAll('.mock-res-no').length,
      secs: document.querySelectorAll('.mock-sec-row').length,
      verdict: (document.querySelector('.mock-verdict') || {}).textContent || '',
      paper: (document.querySelector('.mock-paper-name') || {}).textContent || '',
      tips: document.querySelectorAll('.mock-wl-tip').length,
      byPaper: s.mock && s.mock.byPaper && s.mock.byPaper['2021-12'],
      best: s.mock && s.mock.best, taken: s.mock && s.mock.taken, hist: s.mock && s.mock.history ? s.mock.history.length : 0
    };
  });
  check('真题成绩页展示得分、三科分项与 43 题结果', mockRes.hash === '#/mock/result' && mockRes.resNo === 43 && mockRes.secs === 3 && /分/.test(mockRes.verdict) && /2021年12月/.test(mockRes.paper), mockRes.verdict + ' | ' + mockRes.paper);
  check('真题错题解析带解析文字并写入单卷最佳', mockRes.tips >= 40 && mockRes.byPaper && mockRes.byPaper.taken === 1 && mockRes.byPaper.best === mockRes.best, JSON.stringify({ tips: mockRes.tips, byPaper: mockRes.byPaper }));
  check('模拟考试成绩写入存档与历史', mockRes.taken === 1 && typeof mockRes.best === 'number' && mockRes.hist === 1, JSON.stringify({ best: mockRes.best, taken: mockRes.taken }));
  await page.screenshot({ path: path.join(OUT, 'mock-result.png'), fullPage: true });

  // 2018 官方公式真题集：67 题 / 75 分钟 / 読解原文
  await page.evaluate(() => { location.hash = '#/quiz'; });
  await page.waitForTimeout(550);
  const paperBtns = await page.evaluate(() => Array.from(document.querySelectorAll('.mock-go')).map(b => ({ id: b.getAttribute('data-paper'), text: b.textContent.replace(/\s+/g, ' ') })));
  check('测验页列出两套真题卷与各自战绩', paperBtns.length === 2 && paperBtns[0].id === '2021-12' && paperBtns[1].id === '2018-official' && /已考 1 次/.test(paperBtns[0].text) && /尚未作答/.test(paperBtns[1].text), JSON.stringify(paperBtns).slice(0, 260));
  await page.click('.mock-go[data-paper="2018-official"]');
  await page.waitForTimeout(650);
  const mockB = await page.evaluate(() => ({ hash: location.hash, no: document.querySelectorAll('.mock-no').length, sheetSecs: document.querySelectorAll('.mock-sheet-sec').length, timer: (document.getElementById('mockTimer') || {}).textContent || '', bar: (document.querySelector('.mock-paper-bar') || {}).textContent || '' }));
  check('2018 官方卷：67 题答题卡 + 75 分钟倒计时 + 分科答题卡', mockB.hash === '#/mock/session' && mockB.no === 67 && mockB.sheetSecs === 2 && /^(75|74):\d{2}$/.test(mockB.timer) && /真题集 2018/.test(mockB.bar), JSON.stringify(mockB));
  await page.click('.mock-no[data-i="34"]');
  await page.waitForTimeout(280);
  const partB1 = await page.evaluate(() => (document.querySelector('.mock-part') || {}).textContent.replace(/\s+/g, ' '));
  await page.click('.mock-no[data-i="35"]');
  await page.waitForTimeout(280);
  const partB2 = await page.evaluate(() => (document.querySelector('.mock-part') || {}).textContent.replace(/\s+/g, ' '));
  check('2018 官方卷：第 35 题后由文字・語彙切到文法・読解 1 / 32', /第 35 \/ 35 题/.test(partB1) && /文法・読解/.test(partB2) && /第 1 \/ 32 题/.test(partB2), partB1 + ' | ' + partB2);
  await page.click('.mock-no[data-i="61"]');
  await page.waitForTimeout(280);
  const readB = await page.evaluate(() => ({ pass: (document.querySelector('.mock-passage') || {}).textContent || '', sub: (document.querySelector('.qz-sub') || {}).textContent || '', stem: (document.querySelector('.mock-sent') || {}).textContent || '' }));
  check('2018 官方卷：短文阅读渲染原文与题干', /なにも 食べませんでした/.test(readB.pass) && /短文理解/.test(readB.sub) && /何を 食べましたか/.test(readB.stem), JSON.stringify(readB).slice(0, 140));
  await page.click('[data-act="mock-quit"]');
  await page.waitForTimeout(400);

  // ---------- 11 · 学习路线图 ----------
  await page.evaluate(() => { location.hash = '#/roadmap'; });
  await page.waitForTimeout(650);
  const road = await page.evaluate(() => ({
    units: document.querySelectorAll('.rm-unit').length,
    nodes: document.querySelectorAll('.rm-node').length,
    hrefs: Array.from(document.querySelectorAll('.rm-go')).slice(0, 3).map(a => a.getAttribute('href')),
    quizzes: document.querySelectorAll('.rm-quiz').length,
    bar: (document.querySelector('.rm-bar i') || {}).style.width || ''
  }));
  check('学习路线图：6 单元 24 课节点与单词测试入口', road.units === 6 && road.nodes === 24 && road.quizzes === 24 && road.hrefs[0] === '#/lesson/1' && road.hrefs[2] === '#/lesson/3', JSON.stringify(road));
  await page.screenshot({ path: path.join(OUT, 'roadmap.png'), fullPage: true });
  await page.click('.rm-unit .rm-quiz[data-n="2"]');
  await page.waitForTimeout(550);
  const roadQuiz = await page.evaluate(() => ({
    hash: location.hash,
    sub: (document.querySelector('.qz-sub') || {}).textContent || ''
  }));
  check('路线图节点可直达该课单词测试', roadQuiz.hash === '#/quiz/session' && /第 2 课单词/.test(roadQuiz.sub), roadQuiz.sub);
  await page.evaluate(() => { location.hash = '#/roadmap'; });
  await page.waitForTimeout(500);

  // ---------- 7 · 成就与主题皮肤 ----------
  await page.evaluate(() => { location.hash = '#/rewards'; });
  await page.waitForTimeout(650);
  const rw0 = await page.evaluate(() => ({
    themes: document.querySelectorAll('.theme-card').length,
    locked: document.querySelectorAll('.theme-card.locked').length,
    enabled: document.querySelectorAll('.theme-card:not(:disabled)').length,
    achs: document.querySelectorAll('.ach-card').length,
    got: document.querySelectorAll('.ach-card.got').length,
    on: (document.querySelector('.theme-card.on') || {}).getAttribute ? document.querySelector('.theme-card.on').getAttribute('data-id') : ''
  }));
  check('成就与主题页：5 套皮肤，初始仅日染/夜染可用', rw0.themes === 5 && rw0.enabled === 2 && rw0.locked === 3 && rw0.on === 'day', JSON.stringify(rw0));
  check('成就页列出 14 个成就徽章', rw0.achs === 14, String(rw0.achs));
  await page.screenshot({ path: path.join(OUT, 'rewards-locked.png'), fullPage: true });

  // 注入进度：学完 4 课 -> 解锁樱染 + 成就
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('jph_review_v1') || '{}');
    s.learned = { 1: Date.now(), 2: Date.now(), 3: Date.now(), 4: Date.now() };
    s.theme = 'day';
    localStorage.setItem('jph_review_v1', JSON.stringify(s));
  });
  await page.reload();
  await page.waitForTimeout(550);
  await page.evaluate(() => { location.hash = '#/rewards'; });
  await page.waitForTimeout(650);
  const rw1 = await page.evaluate(() => {
    const card = document.querySelector('.theme-card[data-id="sakura"]');
    return {
      locked: card.classList.contains('locked'),
      disabled: card.disabled,
      text: card.textContent.replace(/\s+/g, ' '),
      gotNames: Array.from(document.querySelectorAll('.ach-card.got .ach-t b')).map(b => b.textContent)
    };
  });
  check('学完 4 课后樱染解锁', !rw1.locked && !rw1.disabled && /已解锁/.test(rw1.text), rw1.text.slice(0, 60));
  const rw1lock = await page.evaluate(() => document.querySelector('.theme-card[data-id="yozakura"]').classList.contains('locked'));
  check('学完 4 课仍未解锁夜樱（需 12 课）', rw1lock);
  await page.click('.theme-card[data-id="sakura"]');
  await page.waitForTimeout(500);
  const themeAfter = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('jph_review_v1') || '{}');
    return { attr: document.documentElement.getAttribute('data-theme'), saved: s.theme, on: (document.querySelector('.theme-card.on') || {}).getAttribute ? document.querySelector('.theme-card.on').getAttribute('data-id') : '' };
  });
  check('点击樱染立即切换主题并保存', themeAfter.attr === 'sakura' && themeAfter.saved === 'sakura' && themeAfter.on === 'sakura', JSON.stringify(themeAfter));
  await page.evaluate(() => { location.hash = '#/rewards'; });
  await page.waitForTimeout(500);
  const achAfter = await page.evaluate(() => Array.from(document.querySelectorAll('.ach-card.got .ach-t b')).map(b => b.textContent));
  const rwCheck = await page.evaluate(() => {
    // 成就应在下次答题/事件时由检测函数解锁；此处直接验证存储后的展示或检测入口存在
    return Object.keys(JSON.parse(localStorage.getItem('jph_review_v1') || '{}').ach || {}).length;
  });
  check('成就页进入后自动检测并解锁已达标成就', rwCheck >= 2 && achAfter.indexOf('第一缸布') >= 0 && achAfter.indexOf('首单元全染') >= 0, 'ach=' + rwCheck + ' got=' + achAfter.join(','));
  await page.screenshot({ path: path.join(OUT, 'rewards-sakura.png'), fullPage: true });

  // 主题持久化：刷新后首屏保持樱染
  await page.reload();
  await page.waitForTimeout(500);
  const themeReload = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  check('樱染主题刷新后保持', themeReload === 'sakura', themeReload);
  // 夜樱夜间样式变量
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('jph_review_v1') || '{}'); s.theme = 'yozakura'; s.learned = Object.fromEntries(Array.from({length:12}, (_, i) => [i + 1, Date.now()])); localStorage.setItem('jph_review_v1', JSON.stringify(s)); });
  await page.reload();
  await page.waitForTimeout(500);
  const yozStyle = await page.evaluate(() => ({ th: document.documentElement.getAttribute('data-theme'), bg: getComputedStyle(document.body).backgroundColor, dark: getComputedStyle(document.documentElement).colorScheme }));
  check('夜樱主题应用暗色配色', yozStyle.th === 'yozakura' && yozStyle.dark === 'dark', JSON.stringify(yozStyle));
  await page.screenshot({ path: path.join(OUT, 'rewards-yozakura.png'), fullPage: true });

  // ---------- 13 · 朗读语速 / 重复次数 ----------
  await page.evaluate(() => { location.hash = '#/data'; });
  await page.waitForTimeout(600);
  const pref0 = await page.evaluate(() => ({
    rates: Array.from(document.querySelectorAll('.segbtn[data-act="tts-rate"]')).map(b => b.getAttribute('data-v')),
    reps: document.querySelectorAll('.segbtn[data-act="tts-repeat"]').length
  }));
  check('数据页提供 4 档语速与 3 档重复次数', pref0.rates.length === 4 && pref0.reps === 3, JSON.stringify(pref0.rates));
  await page.click('.segbtn[data-act="tts-rate"][data-v="1.1"]');
  await page.waitForTimeout(200);
  await page.click('.segbtn[data-act="tts-repeat"][data-v="2"]');
  await page.waitForTimeout(250);
  const pref1 = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('jph_review_v1') || '{}');
    return {
      rate: s.prefs && s.prefs.ttsRate, rep: s.prefs && s.prefs.ttsRepeat,
      rateOn: (document.querySelector('.segbtn[data-act="tts-rate"].on') || {}).getAttribute ? document.querySelector('.segbtn[data-act="tts-rate"].on').getAttribute('data-v') : '',
      repOn: (document.querySelector('.segbtn[data-act="tts-repeat"].on') || {}).getAttribute ? document.querySelector('.segbtn[data-act="tts-repeat"].on').getAttribute('data-v') : ''
    };
  });
  check('语速与重复次数写入偏好并同步选中态', pref1.rate === 1.1 && pref1.rep === 2 && pref1.rateOn === '1.1' && pref1.repOn === '2', JSON.stringify(pref1));
  await page.reload();
  await page.waitForTimeout(500);
  const prefSaved = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('jph_review_v1') || '{}');
    return { rate: s.prefs.ttsRate, rep: s.prefs.ttsRepeat };
  });
  check('语音偏好刷新后保留', prefSaved.rate === 1.1 && prefSaved.rep === 2, JSON.stringify(prefSaved));

  // 用假 speechSynthesis 验证重复朗读与课程连读入口
  await page.evaluate(() => { location.hash = '#/lesson/1'; });
  await page.waitForTimeout(700);
  const lessonActs = await page.evaluate(() => ({
    sayAll: !!document.querySelector('[data-act="say-lesson-ex"]'),
    rec: !!document.getElementById('recBox'),
    recOpts: document.querySelectorAll('#recPick option').length
  }));
  check('课程页有「连读本课例句」与跟读录音区', lessonActs.sayAll && lessonActs.rec && lessonActs.recOpts >= 15, JSON.stringify(lessonActs));

  await page.evaluate(() => {
    window.__spoken = [];
    try {
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
        cancel() {}, speak(u) { window.__spoken.push({ text: u.text, rate: u.rate }); setTimeout(() => { if (u.onend) u.onend(); }, 4); }
      } });
    } catch (e) {}
    try {
      window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    } catch (e) {}
  });
  await page.evaluate(() => { const b = document.querySelector('[data-act="say-lesson-ex"]'); b.click(); });
  await page.waitForTimeout(500);
  const spoken = await page.evaluate(() => window.__spoken.slice(0, 4));
  check('连读例句按偏好语速 1.1× 且每句重复 2 遍', spoken.length >= 2 && spoken[0].rate === 1.1 && spoken[0].text === spoken[1].text, JSON.stringify(spoken.map(x => x.rate + ':' + x.text.slice(0, 8))));

  // ---------- 14 · 跟读录音自评（mock MediaRecorder） ----------
  const rec0 = await page.evaluate(() => {
    const box = document.getElementById('recBox');
    return { pick: !!document.getElementById('recPick'), playDisabled: box.querySelector('[data-act="rec-play"]').disabled, status: document.getElementById('recStatus').textContent };
  });
  check('录音区初始回放按钮禁用并显示准备就绪', rec0.pick && rec0.playDisabled && /准备就绪/.test(rec0.status), rec0.status);

  await page.evaluate(() => {
    const fakeStream = { getTracks() { return [{ stop() {} }]; } };
    try { Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: () => Promise.resolve(fakeStream) } }); } catch (e) {}
    window.MediaRecorder = class {
      constructor(stream) { this.stream = stream; this.state = 'inactive'; this.mimeType = 'audio/webm'; }
      start() { this.state = 'recording'; window.__recStarted = true; }
      stop() {
        this.state = 'inactive';
        if (this.ondataavailable) this.ondataavailable({ data: new Blob(['fake-audio'], { type: 'audio/webm' }) });
        if (this.onstop) this.onstop();
      }
    };
  });
  await page.click('#recBox [data-act="rec-toggle"]');
  await page.waitForTimeout(350);
  const rec1 = await page.evaluate(() => ({
    status: document.getElementById('recStatus').textContent,
    label: document.querySelector('#recBox [data-act="rec-toggle"]').textContent,
    on: document.querySelector('#recBox [data-act="rec-toggle"]').classList.contains('rec-on'),
    started: !!window.__recStarted,
    pickDisabled: document.getElementById('recPick').disabled
  }));
  check('开始录音后状态变为正在录音且按钮可停止', rec1.started && rec1.on && /停止录音/.test(rec1.label) && /正在录音/.test(rec1.status) && rec1.pickDisabled, rec1.label + ' | ' + rec1.status);
  await page.screenshot({ path: path.join(OUT, 'recording.png'), fullPage: true });
  await page.click('#recBox [data-act="rec-toggle"]');
  await page.waitForTimeout(450);
  const rec2 = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('jph_review_v1') || '{}');
    const au = document.getElementById('recAudio');
    return {
      status: document.getElementById('recStatus').textContent,
      playDisabled: document.querySelector('#recBox [data-act="rec-play"]').disabled,
      audioShown: au && !au.hidden && !!au.src,
      recordings: s.stats && s.stats.recordings,
      ach: Object.keys(s.ach || {})
    };
  });
  check('停止录音后生成回放并计入统计/解锁成就', /录音完成/.test(rec2.status) && !rec2.playDisabled && rec2.audioShown && rec2.recordings === 1 && rec2.ach.indexOf('record1') >= 0, JSON.stringify({ st: rec2.status.slice(0, 24), rec: rec2.recordings, ach: rec2.ach }));
  await page.screenshot({ path: path.join(OUT, 'recording-done.png'), fullPage: true });

  // 离开课程清理：录音地址释放、无残留 bug
  await page.evaluate(() => { location.hash = '#/data'; });
  await page.waitForTimeout(500);

  // ---------- 12 · PWA：manifest / 图标 / file:// 提示 / HTTP 离线 ----------
  const pwaStatic = await page.evaluate(() => ({
    manifest: !!document.querySelector('link[rel="manifest"]'),
    themeMeta: !!document.querySelector('meta[name="theme-color"]'),
    icon: !!document.querySelector('link[rel="icon"]'),
    pwaCard: !!document.getElementById('pwaCard'),
    body: (document.getElementById('pwaBody') || {}).textContent || ''
  }));
  check('index.html 声明 manifest / theme-color / 图标，数据页有安装卡', pwaStatic.manifest && pwaStatic.themeMeta && pwaStatic.icon && pwaStatic.pwaCard);
  check('file:// 打开时安装卡提示改用 start.bat', /start\.bat/.test(pwaStatic.body) && /file:\/\//.test(pwaStatic.body), pwaStatic.body.slice(0, 50));
  const manifestFiles = ['manifest.webmanifest', 'sw.js', 'assets/icon-192.png', 'assets/icon-512.png'].every(f => fs.existsSync(path.join(ROOT, f)));
  const mf = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  check('PWA 文件齐全且 manifest 合法', manifestFiles && mf.display === 'standalone' && mf.icons.length === 3 && mf.icons[0].sizes === '192x192' && mf.icons[1].sizes === '512x512', JSON.stringify({ name: mf.short_name, icons: mf.icons.map(i => i.sizes) }));
  const swTxt = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  check('Service Worker 预缓存核心页面与全部课程数据', ['index.html', 'style.css', 'app.js', 'data/lessons1.js', 'data/lessons4.js', 'assets/icon-192.png'].every(f => swTxt.indexOf('./' + f) >= 0));

  // ---------- 12b · HTTP 下 Service Worker 注册与断网可用 ----------
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent((req.url || '/').split('?')[0]);
    let fp = path.join(ROOT, u === '/' ? 'index.html' : u);
    if (!fp.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    fs.readFile(fp, (err, buf) => {
      if (err) { res.writeHead(404); res.end('nf'); return; }
      const ext = path.extname(fp);
      const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' }[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store' });
      res.end(buf);
    });
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page2 = await ctx2.newPage();
  const errs2 = [];
  page2.on('pageerror', e => errs2.push(e.message));
  await page2.goto('http://127.0.0.1:' + port + '/index.html');
  await page2.waitForTimeout(600);
  const swState = await page2.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return { ok: false, why: 'no api' };
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 8000))]);
    return { ok: !!reg && !!reg.active, scope: reg && reg.scope ? reg.scope : '', ctrl: !!navigator.serviceWorker.controller };
  });
  check('HTTP 访问时 Service Worker 注册并激活', swState.ok, JSON.stringify(swState));
  await page2.evaluate(() => { location.hash = '#/quiz'; });
  await page2.waitForTimeout(500);
  await page2.evaluate(() => { location.hash = '#/data'; });
  await page2.waitForTimeout(700);
  const pwaHttp = await page2.evaluate(() => ({
    body: (document.getElementById('pwaBody') || {}).textContent || '',
    hasBtn: !!document.querySelector('#pwaBody [data-act="pwa-install"]')
  }));
  check('HTTP 访问时安装卡展示离线就绪与安装入口', /离线缓存已就绪/.test(pwaHttp.body) && pwaHttp.hasBtn, pwaHttp.body.slice(0, 70));
  await page2.screenshot({ path: path.join(OUT, 'pwa-http.png'), fullPage: true });
  await ctx2.setOffline(true);
  await page2.reload();
  await page2.waitForTimeout(900);
  const offline = await page2.evaluate(() => ({
    title: document.title,
    pg: !!document.querySelector('#view .pg'),
    nav: document.querySelectorAll('#nav .nv').length,
    h1: (document.querySelector('#view h1') || {}).textContent || ''
  }));
  check('断网刷新后仍能从离线缓存打开并渲染页面', /蓝染日课/.test(offline.title) && offline.pg && offline.nav >= 8, JSON.stringify(offline));
  await page2.screenshot({ path: path.join(OUT, 'pwa-offline.png'), fullPage: true });
  await ctx2.setOffline(false);
  await ctx2.close();
  await new Promise(r => srv.close(r));

  // ---------- 移动端：新页面无横向溢出 ----------
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const mp = await mctx.newPage();
  const merrs = [];
  mp.on('pageerror', e => merrs.push(e.message));
  await mp.goto(URL);
  await mp.waitForTimeout(500);
  const mOver = {};
  for (const r of ['#/quiz', '#/roadmap', '#/rewards', '#/lesson/1', '#/data']) {
    await mp.evaluate(h => { location.hash = h; }, r);
    await mp.waitForTimeout(650);
    mOver[r] = await mp.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    if (r === '#/roadmap') await mp.screenshot({ path: path.join(OUT, 'mobile-roadmap.png'), fullPage: true });
    if (r === '#/rewards') await mp.screenshot({ path: path.join(OUT, 'mobile-rewards.png'), fullPage: true });
  }
  check('移动端新页面（测验/路线图/成就/课程/数据）无横向溢出', Object.values(mOver).every(x => x.sw <= x.iw + 1), JSON.stringify(mOver));
  await mp.evaluate(() => { location.hash = '#/quiz'; });
  await mp.waitForTimeout(600);
  await mp.click('.mock-go');
  await mp.waitForTimeout(650);
  const mMock = await mp.evaluate(() => ({
    sw: document.documentElement.scrollWidth, iw: window.innerWidth,
    qz: !!document.querySelector('.mock-qz'), sheet: document.querySelectorAll('.mock-no').length,
    timer: !!document.getElementById('mockTimer')
  }));
  check('移动端模拟考试排版正常且无横向溢出', mMock.qz && mMock.sheet === 43 && mMock.timer && mMock.sw <= mMock.iw + 1, JSON.stringify(mMock));
  await mp.screenshot({ path: path.join(OUT, 'mobile-mock.png'), fullPage: true });
  check('移动端新流程无脚本错误', merrs.length === 0, merrs.slice(0, 2).join(' | '));
  await mctx.close();

  check('全流程无控制台错误', errs.length === 0, errs.slice(0, 3).join(' | '));

  console.log(results.join('\n'));
  const pass = results.filter(r => r.startsWith('PASS')).length;
  console.log('\nSUMMARY pass=' + pass + ' fail=' + (results.length - pass));
  await browser.close();
  process.exit(pass === results.length ? 0 : 1);
})().catch(e => { console.error('FATAL', e); process.exit(2); });