/* v2.5 回归：页内丝滑过渡（View Transitions：旧内容柔和退场 + 新内容跟进；不支持时回退 9.15 轻量过渡）
   覆盖：五十音 tab / 单词筛选与搜索 / 语法搜索与手风琴 / 附录表分类 / 课程标记 / 数据页刷新 / 减弱动效 / 移动端 / 降级路径
   运行：NODE_PATH=%TEMP%\jpqa\node_modules node _qa\page.js
   截图：_qa/after-v2.5/ */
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
const sec = (s) => { const m = String(s || '').split(',')[0]; return m.endsWith('ms') ? parseFloat(m) / 1000 : parseFloat(m) || 0; };
/* 等 VT 的更新回调把新 DOM 换进来（最多 1.2s）：换入的新页面不带 vt-done，且方向可选校验 */
const waitSwap = (page, tag, dir) => page.waitForFunction(({ tag, dir }) => {
  const pg = document.querySelector('#view .pg.swap');
  if (!pg || pg.classList.contains('vt-done')) return false;
  if (tag && pg.getAttribute('data-swap') !== tag) return false;
  if (dir && pg.getAttribute('data-swapdir') !== dir) return false;
  return true;
}, { tag, dir }, { timeout: 1200 });
/* VT 伪元素动画清单：形如 "::view-transition-old(kpanel)|vtOutL" */
const vtAnims = (page) => page.evaluate(() => document.getAnimations()
  .filter(a => a.effect && a.effect.pseudoElement && /view-transition/.test(a.effect.pseudoElement))
  .map(a => a.effect.pseudoElement.replace(/^::view-transition-/, '') + '|' + a.animationName));
const htmlCls = (page) => page.evaluate(() => document.documentElement.className);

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

  /* ============ A. 五十音：旧表滑出 → 新表跟进（区域级 View Transition） ============ */
  await page.evaluate(() => { location.hash = '#/kana'; });
  await page.waitForTimeout(950);
  const k0 = await page.evaluate(() => ({ swap: document.querySelector('#view .pg').classList.contains('swap'), tab: document.querySelector('.ktabs .tab[aria-selected="true"]').id, rows: document.querySelectorAll('.krow').length }));
  check('五十音初始进入：正常整页入场（无 swap 标记）', !k0.swap && k0.tab === 'kt-seion', JSON.stringify(k0));

  await page.click('[data-act="kana-tab"][data-tab="dakuon"]');
  await waitSwap(page, 'kana', 'fwd');
  await page.waitForTimeout(50);
  const k1 = await page.evaluate(() => {
    const pg = document.querySelector('#view .pg');
    const rows = Array.from(document.querySelectorAll('.krow'));
    return {
      cls: pg.className, dir: pg.getAttribute('data-swapdir'),
      rowAnim: getComputedStyle(rows[0]).animationName,
      cellAnim: getComputedStyle(rows[0].querySelector('.kcell')).animationName,
      tabOn: document.getElementById('kt-dakuon').getAttribute('aria-selected'),
      focus: document.activeElement ? document.activeElement.id : '',
      first: rows[0].querySelector('.kcell-k') ? rows[0].querySelector('.kcell-k').textContent : '',
      rows: rows.length
    };
  });
  const kA = await vtAnims(page);
  const kCls = await htmlCls(page);
  await page.screenshot({ path: path.join(OUT, 'kana-vt-mid.png') });
  check('五十音切浊音：新表已换入 + 选中 tab / 焦点归位', / swap/.test(k1.cls) && k1.dir === 'fwd' && k1.tabOn === 'true' && k1.focus === 'kt-dakuon' && /が|ぎ|ぐ/.test(k1.first) && k1.rows === 6, JSON.stringify(k1));
  check('五十音切浊音：旧表 vtOutL 退场 + 新表 vtInR 跟进 + 全局 vtRootIn', /vt-fwd/.test(kCls) && /vt-run/.test(kCls) && kA.includes('old(kpanel)|vtOutL') && kA.includes('new(kpanel)|vtInR') && kA.includes('new(root)|vtRootIn'), kCls + ' :: ' + kA.join(', '));
  check('五十音切浊音：降级动画被接管（行/格子不叠播）', k1.rowAnim === 'none' && k1.cellAnim === 'none', k1.rowAnim + ' / ' + k1.cellAnim);
  await page.waitForTimeout(700);
  const k2 = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('.krow'));
    const pg = document.querySelector('#view .pg');
    return {
      cls: document.documentElement.className, done: pg.classList.contains('vt-done'),
      ops: rows.map(r => +getComputedStyle(r).opacity),
      anims: document.getAnimations().map(a => a.animationName).filter(n => /vt|swapIn|rowIn|view-transition/.test(n))
    };
  });
  check('五十音切浊音收尾：VT 结束、无二次补播、行全部清晰', k2.cls === '' && k2.done && k2.ops.every(o => o === 1) && k2.anims.length === 0, JSON.stringify(k2));

  await page.click('[data-act="kana-tab"][data-tab="seion"]');
  await waitSwap(page, 'kana', 'back');
  await page.waitForTimeout(50);
  const kBack = await page.evaluate(() => ({ dir: document.querySelector('#view .pg').getAttribute('data-swapdir'), first: document.querySelector('.krow .kcell-k').textContent }));
  const kBackA = await vtAnims(page);
  const kBackCls = await htmlCls(page);
  check('五十音往回切清音：反向过渡（vtOutR / vtInL）', kBack.dir === 'back' && /vt-back/.test(kBackCls) && kBackA.includes('old(kpanel)|vtOutR') && kBackA.includes('new(kpanel)|vtInL') && /あ/.test(kBack.first), kBack.dir + ' :: ' + kBackA.join(', '));
  await page.waitForTimeout(700);

  /* ============ B. 单词复习：筛选整表柔和换代 + 搜索行柔和起落 ============ */
  await page.evaluate(() => { location.hash = '#/words'; });
  await page.waitForTimeout(950);
  const w0 = await page.evaluate(() => ({ swap: document.querySelector('#view .pg').classList.contains('swap'), rows: document.querySelectorAll('#wrows [data-s]').length, dueTxt: document.querySelector('.fchip[data-f="due"] b').textContent }));
  check('单词页初始进入：正常整页入场 + 词条齐全', !w0.swap && w0.rows > 100 && +w0.dueTxt > 0, JSON.stringify(w0));

  await page.click('.fchip[data-f="due"]');
  await waitSwap(page, 'words');
  await page.waitForTimeout(50);
  const w1 = await page.evaluate(() => {
    const pg = document.querySelector('#view .pg');
    const rows = Array.from(document.querySelectorAll('#wrows [data-s]'));
    return {
      cls: pg.className, rows: rows.length,
      rowAnim: rows[0] ? getComputedStyle(rows[0]).animationName : '',
      headAnim: getComputedStyle(document.querySelector('#wrows .whead')).animationName,
      pressed: document.querySelector('.fchip[data-f="due"]').getAttribute('aria-pressed'),
      focus: document.activeElement ? document.activeElement.getAttribute('data-f') : ''
    };
  });
  const wA = await vtAnims(page);
  const wCls = await htmlCls(page);
  await page.screenshot({ path: path.join(OUT, 'words-vt-mid.png') });
  check('筛选「到期」：新列表已换入 + 选中 chip / 焦点归位', w1.pressed === 'true' && w1.focus === 'due' && w1.rows === +w0.dueTxt, JSON.stringify(w1));
  check('筛选「到期」：整表走 VT 柔和换代（vtRootIn），不与降级动画叠播', /vt-run/.test(wCls) && wA.includes('new(root)|vtRootIn') && w1.rowAnim === 'none' && w1.headAnim === 'none', wCls + ' :: ' + wA.join(', '));
  await page.waitForTimeout(700);
  const wEnd = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('#wrows [data-s]'));
    return { cls: document.documentElement.className, done: document.querySelector('#view .pg').classList.contains('vt-done'), ok: rows.every(r => +getComputedStyle(r).opacity === 1), n: rows.length, anims: document.getAnimations().map(a => a.animationName).filter(n => /vt|swapIn|rowIn|view-transition/.test(n)) };
  });
  check('筛选结束：VT 收尾、词条清晰、无残余动画', wEnd.cls === '' && wEnd.done && wEnd.ok && wEnd.n > 0 && wEnd.anims.length === 0, JSON.stringify(wEnd));

  await page.click('.fchip[data-f="all"]');
  await waitSwap(page, 'words');
  await page.waitForTimeout(650);
  /* 搜索：页面不重建（输入框节点保持），行硬切 → 柔和出现 */
  await page.evaluate(() => { window.__wsRef = document.getElementById('wordsearch'); });
  await page.fill('#wordsearch', 'zzzz');
  await page.waitForTimeout(480);
  const ws1 = await page.evaluate(() => {
    const shown = Array.from(document.querySelectorAll('#wrows [data-s]')).filter(e => e.style.display !== 'none').length;
    const c = document.getElementById('wcount');
    return { same: document.getElementById('wordsearch') === window.__wsRef, shown, count: c.textContent, bump: c.classList.contains('bump'), bumpAnim: getComputedStyle(c).animationName, emptyHidden: document.getElementById('wemptywrap').hidden };
  });
  check('单词搜索无结果：不重建页面 + 计数弹跳 + 呈现空状态', ws1.same && ws1.shown === 0 && /^0 \/ \d+$/.test(ws1.count) && ws1.bump && ws1.bumpAnim === 'countPop' && !ws1.emptyHidden, JSON.stringify(ws1));
  await page.click('[data-act="clear-word"]');
  const ws2 = await page.evaluate(() => {
    const ins = Array.from(document.querySelectorAll('#wrows [data-s].ws-in'));
    return { n: ins.length, anim: ins[0] ? getComputedStyle(ins[0]).animationName : '', count: document.getElementById('wcount').textContent };
  });
  check('清空搜索：重新出现的词条走 ws-in 轻浮起而非硬切', ws2.n > 100 && ws2.anim === 'rowIn' && /^\d+ \/ \d+$/.test(ws2.count), JSON.stringify(ws2));
  await page.waitForTimeout(450);

  /* ============ C. 语法速查：搜索轻淡入 / 清空整组柔和换代 / 手风琴展开 ============ */
  await page.evaluate(() => { location.hash = '#/grammar'; });
  await page.waitForTimeout(950);
  await page.evaluate(() => { window.__gsRef = document.getElementById('gramsearch'); });
  await page.fill('#gramsearch', 'て形');
  await page.waitForTimeout(300);
  const g1 = await page.evaluate(() => {
    const res = document.getElementById('gres');
    const grp = res.querySelector('.ggroup');
    const c = document.getElementById('gcount');
    return { same: document.getElementById('gramsearch') === window.__gsRef, fast: res.classList.contains('swap-fast'), groups: res.querySelectorAll('.ggroup').length, anim: grp ? getComputedStyle(grp).animationName : '', count: c.textContent, vt: document.documentElement.classList.contains('vt-run') };
  });
  check('语法搜索「て形」：输入框不重建 + 边打字只做轻淡入（不走 VT 不闪）', g1.same && g1.fast && g1.groups > 0 && g1.anim === 'rowIn' && !g1.vt && !/^72 \/ 72$/.test(g1.count), JSON.stringify(g1));
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(OUT, 'grammar-search.png') });

  await page.click('#gram-clear');
  await page.waitForFunction(() => { const r = document.getElementById('gres'); return r && r.classList.contains('swap') && !r.classList.contains('swap-fast'); }, null, { timeout: 1200 });
  await page.waitForTimeout(50);
  const g2 = await page.evaluate(() => {
    const res = document.getElementById('gres');
    const grp = res.querySelector('.ggroup');
    const c = document.getElementById('gcount');
    return { swap: res.classList.contains('swap'), anim: grp ? getComputedStyle(grp).animationName : '', groups: res.querySelectorAll('.ggroup').length, count: c.textContent, bump: c.classList.contains('bump'), bumpAnim: getComputedStyle(c).animationName };
  });
  const gA = await vtAnims(page);
  const gCls = await htmlCls(page);
  await page.screenshot({ path: path.join(OUT, 'grammar-vt-mid.png') });
  check('清空语法搜索：整组走 VT 柔和换代 + 命中数弹跳', g2.swap && g2.groups === 24 && g2.count === '72 / 72' && g2.bump && g2.bumpAnim === 'countPop' && /vt-run/.test(gCls) && gA.includes('new(root)|vtRootIn'), gCls + ' :: ' + gA.join(', '));
  check('清空语法搜索：降级组动画不叠播', g2.anim === 'none', g2.anim);
  await page.waitForTimeout(700);
  const gEnd = await page.evaluate(() => ({ cls: document.documentElement.className, all: Array.from(document.querySelectorAll('#gres .ggroup')).every(e => +getComputedStyle(e).opacity === 1), anims: document.getAnimations().map(a => a.animationName).filter(n => /vt|swapIn|view-transition/.test(n)) }));
  check('清空语法搜索收尾：24 组清晰、无二次补播', gEnd.cls === '' && gEnd.all && gEnd.anims.length === 0, JSON.stringify(gEnd));

  /* 手风琴展开：内容逐块落位 + 箭头回弹 */
  await page.click('.acc .acc-h');
  await page.waitForTimeout(90);
  const acc1 = await page.evaluate(() => {
    const acc = document.querySelector('.acc.open');
    const pad = acc ? acc.querySelector('.acc-pad') : null;
    const kids = pad ? Array.from(pad.children) : [];
    return { open: !!acc, n: kids.length, anims: kids.map(k => getComputedStyle(k).animationName), delays: kids.map(k => getComputedStyle(k).animationDelay), chevDur: acc ? getComputedStyle(acc.querySelector('.acc-chev')).transitionDuration : '', bDur: acc ? getComputedStyle(acc.querySelector('.acc-b')).transitionDuration : '' };
  });
  check('手风琴展开：各内容块依次落位 + 箭头弹性缓动', acc1.open && acc1.n >= 3 && acc1.anims.every(a => a === 'accStagger') && acc1.delays.slice(1).some((d, i) => sec(d) > sec(acc1.delays[i])) && /0\.32s/.test(acc1.chevDur), JSON.stringify(acc1));
  await page.waitForTimeout(580);
  const acc2 = await page.evaluate(() => {
    const acc = document.querySelector('.acc.open');
    const b = acc.querySelector('.acc-b');
    const pad = acc.querySelector('.acc-pad');
    return { h: Math.round(b.getBoundingClientRect().height), padOp: +getComputedStyle(pad).opacity, kidsOk: Array.from(pad.children).every(k => +getComputedStyle(k).opacity === 1), chev: getComputedStyle(acc.querySelector('.acc-chev')).transform };
  });
  check('手风琴展开完成：高度撑开、内容完全可见、箭头转 180°', acc2.h > 80 && acc2.padOp === 1 && acc2.kidsOk && /^matrix\(-1/.test(acc2.chev), JSON.stringify(acc2));
  await page.screenshot({ path: path.join(OUT, 'grammar-acc-open.png') });

  /* ============ D. 附录表：分类面板整块「旧退新进」 ============ */
  await page.evaluate(() => { location.hash = '#/extras'; });
  await page.waitForTimeout(950);
  await page.click('.xchip[data-id="greet"]');
  await waitSwap(page, 'extras', 'fwd');
  await page.waitForTimeout(50);
  const x1 = await page.evaluate(() => {
    const pg = document.querySelector('#view .pg');
    const panel = document.getElementById('xpanel');
    const trs = Array.from(panel.querySelectorAll('tbody tr'));
    return {
      dir: pg.getAttribute('data-swapdir'),
      panelAnim: getComputedStyle(panel).animationName,
      trAnim: trs[0] ? getComputedStyle(trs[0]).animationName : '',
      chipOn: document.getElementById('xt-greet').getAttribute('aria-selected'),
      focus: document.activeElement ? document.activeElement.id : '',
      trs: trs.length
    };
  });
  const xA = await vtAnims(page);
  const xCls = await htmlCls(page);
  await page.screenshot({ path: path.join(OUT, 'extras-vt-mid.png') });
  check('附录表切「寒暄语」：正向过渡（vtOutL / vtInR）+ 选中 chip / 焦点归位', x1.dir === 'fwd' && /vt-fwd/.test(xCls) && xA.includes('old(xpanel)|vtOutL') && xA.includes('new(xpanel)|vtInR') && xA.includes('new(root)|vtRootIn') && x1.chipOn === 'true' && x1.focus === 'xt-greet' && x1.trs > 3, xCls + ' :: ' + xA.join(', '));
  check('附录表切换：面板/行不叠播降级动画', x1.panelAnim === 'none' && x1.trAnim === 'none', x1.panelAnim + ' / ' + x1.trAnim);
  await page.waitForTimeout(700);
  const xEnd = await page.evaluate(() => {
    const panel = document.getElementById('xpanel');
    const trs = Array.from(panel.querySelectorAll('tbody tr'));
    return { cls: document.documentElement.className, panelOp: +getComputedStyle(panel).opacity, trsOk: trs.every(t => +getComputedStyle(t).opacity === 1), anims: document.getAnimations().map(a => a.animationName).filter(n => /vt|swapIn|rowIn|view-transition/.test(n)) };
  });
  check('附录表切换收尾：面板与全部行清晰、无残余动画', xEnd.cls === '' && xEnd.panelOp === 1 && xEnd.trsOk && xEnd.anims.length === 0, JSON.stringify(xEnd));

  await page.click('.xchip[data-id="particles"]');
  await waitSwap(page, 'extras', 'back');
  await page.waitForTimeout(50);
  const xBack = await page.evaluate(() => ({ dir: document.querySelector('#view .pg').getAttribute('data-swapdir') }));
  const xBackA = await vtAnims(page);
  const xBackCls = await htmlCls(page);
  check('附录表往回切「助词」：反向过渡（vtOutR / vtInL）', xBack.dir === 'back' && /vt-back/.test(xBackCls) && xBackA.includes('old(xpanel)|vtOutR') && xBackA.includes('new(xpanel)|vtInL'), xBack.dir + ' :: ' + xBackA.join(', '));
  await page.waitForTimeout(700);

  /* ============ E. 课程详情：标记 / 取消已学柔和换代 ============ */
  await page.evaluate(() => { location.hash = '#/lessons'; });
  await page.waitForTimeout(900);
  const lessonHref = await page.evaluate(() => { const a = document.querySelector('.lcard:not(.done)'); return a ? a.getAttribute('href') : ''; });
  await page.evaluate((h) => { location.hash = h; }, lessonHref);
  await page.waitForTimeout(950);
  await page.click('[data-act="mark-learned"]');
  await waitSwap(page, 'lesson');
  await page.waitForTimeout(50);
  const l1 = await page.evaluate(() => {
    const pg = document.querySelector('#view .pg');
    return { dir: pg.getAttribute('data-swapdir'), blkAnim: getComputedStyle(pg.querySelector(':scope > .blk')).animationName, headAnim: getComputedStyle(pg.querySelector('.lhead')).animationName, btn: document.querySelector('[data-act="mark-learned"]').textContent };
  });
  const lA = await vtAnims(page);
  const lCls = await htmlCls(page);
  check('标记已学：走 VT 柔和换代且正文/课头不叠播降级动画', /vt-run/.test(lCls) && lA.includes('new(root)|vtRootIn') && l1.blkAnim === 'none' && l1.headAnim === 'none' && /取消/.test(l1.btn), lCls + ' :: ' + lA.join(', ') + ' btn=' + l1.btn);
  await page.waitForTimeout(700);
  const l2 = await page.evaluate(() => ({ cls: document.documentElement.className, op: +getComputedStyle(document.querySelector('.lhead')).opacity, seal: !!document.querySelector('.lhead .seal') }));
  check('标记已学收尾：VT 结束、课头清晰且印章落位', l2.cls === '' && l2.op === 1 && l2.seal, JSON.stringify(l2));
  await page.click('[data-act="mark-learned"]');
  await waitSwap(page, 'lesson');
  await page.waitForTimeout(50);
  const l3 = await page.evaluate(() => ({ anims: document.getAnimations().map(a => a.animationName), btn: document.querySelector('[data-act="mark-learned"]').textContent, cls: document.documentElement.className }));
  const l3A = await vtAnims(page);
  check('取消已学：同样走 VT 柔和换代', /vt-run/.test(l3.cls) && l3A.includes('new(root)|vtRootIn') && /标记/.test(l3.btn), l3.cls + ' :: ' + l3A.join(', '));
  await page.waitForTimeout(700);

  /* ============ F. 数据页：生词本变动柔和刷新 ============ */
  await page.evaluate(() => { location.hash = '#/data'; });
  await page.waitForTimeout(950);
  await page.fill('#custombox', '図書館2　としょかん2　图书馆2');
  await page.evaluate(() => { document.querySelector('[data-act="add-custom"]').click(); });
  await waitSwap(page, 'data');
  await page.waitForTimeout(50);
  const d1 = await page.evaluate(() => {
    const pg = document.querySelector('#view .pg');
    const card = pg.querySelector('.datagrid .dcard');
    return { cardAnim: card ? getComputedStyle(card).animationName : '', sumAnim: getComputedStyle(pg.querySelector('.sumcard')).animationName };
  });
  const dCls = await htmlCls(page);
  const dA = await vtAnims(page);
  check('导入导出页新增生词：走 VT 柔和刷新且卡片不叠播', /vt-run/.test(dCls) && dA.includes('new(root)|vtRootIn') && d1.cardAnim === 'none' && d1.sumAnim === 'none', dCls + ' :: ' + dA.join(', '));
  await page.waitForTimeout(650);
  const d2 = await page.evaluate(() => ({ cls: document.documentElement.className, sumOp: +getComputedStyle(document.querySelector('.sumcard')).opacity }));
  check('导入导出页刷新收尾：VT 结束、内容清晰', d2.cls === '' && d2.sumOp === 1, JSON.stringify(d2));

  /* ============ G. 降级路径：没有 View Transition 的浏览器仍走 9.15 轻量过渡 ============ */
  const fctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await fctx.addInitScript({ path: PRESET });
  await fctx.addInitScript(() => { try { Object.defineProperty(document, 'startViewTransition', { value: undefined, configurable: true }); } catch (e) {} });
  const fp = await fctx.newPage();
  fp.on('console', m => { if (m.type() === 'error') errs.push('F:' + m.text()); });
  fp.on('pageerror', e => errs.push('F:PAGEERROR ' + e.message));
  await fp.goto(URL);
  await fp.waitForTimeout(300);
  await fp.evaluate(() => window.__PRESET_MID());
  await fp.waitForTimeout(1300);
  await fp.evaluate(() => { location.hash = '#/kana'; });
  await fp.waitForTimeout(300);
  await fp.click('[data-act="kana-tab"][data-tab="dakuon"]');
  const f1 = await fp.evaluate(() => {
    const pg = document.querySelector('#view .pg');
    const rows = Array.from(document.querySelectorAll('.krow'));
    return {
      cls: document.documentElement.className, swap: pg.getAttribute('data-swap'), dir: pg.getAttribute('data-swapdir'),
      rowAnim: getComputedStyle(rows[0]).animationName, d0: getComputedStyle(rows[0]).animationDelay, d2: getComputedStyle(rows[2]).animationDelay,
      cellAnim: getComputedStyle(rows[0].querySelector('.kcell')).animationName,
      h1Anim: getComputedStyle(pg.querySelector(':scope > *')).animationName
    };
  });
  check('降级路径（无 View Transition）：同步换入 + 轻量行滑入且逐行错峰', f1.swap === 'kana' && f1.dir === 'fwd' && !/vt-run/.test(f1.cls) && f1.rowAnim === 'swapInR' && f1.cellAnim === 'none' && f1.h1Anim === 'none' && sec(f1.d2) > sec(f1.d0), JSON.stringify(f1));
  await fp.waitForTimeout(600);
  const f2 = await fp.evaluate(() => { const rows = Array.from(document.querySelectorAll('.krow')); return { all: rows.every(r => +getComputedStyle(r).opacity === 1 && getComputedStyle(r).transform === 'none'), bad: rows.map(r => [getComputedStyle(r).opacity, getComputedStyle(r).transform, getComputedStyle(r).animationName]).filter(x => parseFloat(x[0]) !== 1 || x[1] !== 'none') }; });
  check('降级路径结束：全部行清晰归位', f2.all, JSON.stringify(f2.bad));
  await fctx.close();

  /* ============ H. 减弱动效：页内切换全部瞬时完成（不发起 VT） ============ */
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
  await rp.evaluate(() => { location.hash = '#/kana'; });
  await rp.waitForTimeout(250);
  await rp.click('[data-act="kana-tab"][data-tab="youon"]');
  await rp.waitForTimeout(40);
  const rk = await rp.evaluate(() => { const pg = document.querySelector('#view .pg'); const row = document.querySelector('.krow'); return { cls: document.documentElement.className, swap: pg.classList.contains('swap'), anim: getComputedStyle(row).animationName, op: getComputedStyle(row).opacity }; });
  check('减弱动效·五十音：直接切换（无 VT、无位移动画）', !/vt-run/.test(rk.cls) && rk.swap && rk.anim === 'none' && rk.op === '1', JSON.stringify(rk));
  await rp.evaluate(() => { location.hash = '#/words'; });
  await rp.waitForTimeout(250);
  await rp.click('.fchip[data-f="due"]');
  await rp.waitForTimeout(40);
  const rw = await rp.evaluate(() => { const row = document.querySelector('#wrows [data-s]'); const pg = document.querySelector('#view .pg'); return { cls: document.documentElement.className, swap: pg.classList.contains('swap'), anim: row ? getComputedStyle(row).animationName : '', op: row ? getComputedStyle(row).opacity : '' }; });
  check('减弱动效·单词筛选：词条瞬时显示', !/vt-run/.test(rw.cls) && rw.swap && rw.anim === 'none' && rw.op === '1', JSON.stringify(rw));
  await rp.evaluate(() => { location.hash = '#/grammar'; });
  await rp.waitForTimeout(250);
  await rp.fill('#gramsearch', 'て形');
  await rp.waitForTimeout(300);
  await rp.click('#gram-clear');
  await rp.waitForTimeout(50);
  const rg = await rp.evaluate(() => { const grp = document.querySelector('#gres .ggroup'); return { cls: document.documentElement.className, anim: grp ? getComputedStyle(grp).animationName : '', op: grp ? getComputedStyle(grp).opacity : '', g: document.querySelectorAll('#gres .ggroup').length }; });
  check('减弱动效·语法清空搜索：结果组瞬时显示', !/vt-run/.test(rg.cls) && rg.anim === 'none' && rg.op === '1' && rg.g === 24, JSON.stringify(rg));
  await rctx.close();

  /* ============ I. 移动端：词卡筛选过渡 + 无横向溢出 ============ */
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await mctx.addInitScript({ path: PRESET });
  const mp = await mctx.newPage();
  mp.on('console', m => { if (m.type() === 'error') errs.push('M:' + m.text()); });
  mp.on('pageerror', e => errs.push('M:PAGEERROR ' + e.message));
  await mp.goto(URL);
  await mp.waitForTimeout(300);
  await mp.evaluate(() => { setTimeout(() => window.__PRESET_MID(), 0); });
  await mp.waitForTimeout(1400);
  await mp.evaluate(() => { location.hash = '#/words'; });
  await mp.waitForTimeout(900);
  await mp.tap('.fchip[data-f="mastered"]');
  await waitSwap(mp, 'words');
  await mp.waitForTimeout(50);
  const m1 = await mp.evaluate(() => {
    const card = document.querySelector('#wrows [data-s]');
    return { cls: document.documentElement.className, isCard: card ? card.classList.contains('wcard') : false, anim: card ? getComputedStyle(card).animationName : '', ov: document.documentElement.scrollWidth - window.innerWidth };
  });
  const mA = await vtAnims(mp);
  await mp.screenshot({ path: path.join(OUT, 'm-words-vt-mid.png') });
  check('移动端单词筛选：词卡走 VT 柔和换代 + 无横向溢出', /vt-run/.test(m1.cls) && mA.includes('new(root)|vtRootIn') && m1.isCard && m1.anim === 'none' && m1.ov <= 0, m1.cls + ' :: ' + mA.join(', ') + ' ov=' + m1.ov);
  await mp.waitForTimeout(700);
  const m2 = await mp.evaluate(() => ({ cls: document.documentElement.className, all: Array.from(document.querySelectorAll('#wrows [data-s]')).every(e => +getComputedStyle(e).opacity === 1) }));
  check('移动端单词筛选收尾：全部词卡清晰', m2.cls === '' && m2.all, JSON.stringify(m2));
  await mctx.close();

  check('全程无控制台错误', errs.length === 0, JSON.stringify(errs));
  await browser.close();
  console.log(results.join('\n'));
  const pass = results.filter(r => r.startsWith('PASS')).length;
  console.log('\nSUMMARY pass=' + pass + ' fail=' + (results.length - pass));
  process.exit(pass === results.length ? 0 : 1);
})().catch(e => { console.error('SCRIPT ERROR', e); console.log(results.join('\n')); process.exit(2); });