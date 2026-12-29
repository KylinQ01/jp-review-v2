const { chromium } = require('playwright-core');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'out', 'after-v3.0');
const URL = 'file:///' + ROOT + '/index.html';
const PRESET = path.join(__dirname, 'preset.js');

const results = [];
function check(name, cond, extra) {
  results.push((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  [' + extra + ']' : ''));
}

(async () => {
  const browser = await chromium.launch({
    executablePath: (process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'),
    headless: true,
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript({ path: PRESET });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  await page.goto(URL);
  await page.waitForTimeout(400);
  await page.evaluate(() => { setTimeout(() => window.__PRESET_MID(), 0); });
  await page.waitForTimeout(1300);

  // 1) 页面错峰入场：去课程页后 80ms 采样
  await page.evaluate(() => { location.hash = '#/lessons'; });
  await page.waitForTimeout(90);
  const early = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('.pg > *')).slice(0, 6);
    return els.map(e => ({ n: getComputedStyle(e).animationName, d: getComputedStyle(e).animationDelay, op: (+getComputedStyle(e).opacity).toFixed(2) }));
  });
  check('页面子块带 pgRise 动画', early.every(x => x.n === 'pgRise'), early.map(x => x.op).join(','));
  check('子块错峰延迟递增', early[1].d !== early[0].d && early[3].d !== early[1].d, early.map(x => x.d).join(' '));
  const earlySomeFading = early.some(x => parseFloat(x.op) < 1);
  check('入场瞬间处于渐入中', earlySomeFading, early.map(x => x.op).join(','));
  await page.waitForTimeout(900);
  const late = await page.evaluate(() => Array.from(document.querySelectorAll('.pg > *')).slice(0, 6).map(e => +getComputedStyle(e).opacity));
  check('入场结束后全部不透明', late.every(o => o === 1), late.join(','));
  // 课程卡错峰
  const lc = await page.evaluate(() => { const e = document.querySelector('.unit .lcard'); const cs = getComputedStyle(e); return cs.animationName + ' ' + cs.animationDelay; });
  check('课程卡错峰入场', /cellIn/.test(lc), lc);

  // 2) 染丸漂浮 / 主按钮扫光
  await page.evaluate(() => { location.hash = '#/home'; });
  await page.waitForTimeout(800);
  const homeAnim = await page.evaluate(() => {
    const maro = document.querySelector('.hero-maro svg') || document.querySelector('.hero svg');
    const cta = document.querySelector('.btn.accent');
    const dye = document.querySelector('.dye');
    const wk = document.querySelector('.wk-bar');
    return {
      maro: maro ? getComputedStyle(maro).animationName : 'none',
      ctaAfter: cta ? getComputedStyle(cta, '::after').animationName : 'none',
      dye: dye ? getComputedStyle(dye).animationName : 'none',
      wk: wk ? getComputedStyle(wk).animationName : 'none',
      count: document.querySelector('.rs-n').textContent
    };
  });
  check('染丸漂浮动画', /floaty/.test(homeAnim.maro), homeAnim.maro);
  check('主按钮扫光伪元素', /sheen/.test(homeAnim.ctaAfter), homeAnim.ctaAfter);
  check('染历格错峰入场', /cellIn/.test(homeAnim.dye), homeAnim.dye);
  check('周柱状图生长', /barUp/.test(homeAnim.wk), homeAnim.wk);
  check('染况数字计数完成', /^\d+$/.test(homeAnim.count.trim()), homeAnim.count.trim());

  // 3) hover / active 态
  const dyeBefore = await page.evaluate(() => getComputedStyle(document.querySelector('.dye')).transform);
  await page.hover('.dye:nth-child(8)');
  await page.waitForTimeout(320);
  const dyeAfter = await page.evaluate(() => getComputedStyle(document.querySelector('.dye:nth-child(8)')).transform);
  check('染历格 hover 抬升', dyeAfter !== 'none' && dyeAfter !== dyeBefore, dyeAfter);
  await page.mouse.move(20, 700);

  const qcBefore = await page.evaluate(() => getComputedStyle(document.querySelector('.qcard')).transform);
  await page.hover('.qcard');
  await page.waitForTimeout(320);
  const qcAfter = await page.evaluate(() => getComputedStyle(document.querySelector('.qcard')).transform);
  check('模块卡 hover 抬升', qcAfter !== 'none' && qcAfter !== qcBefore, qcAfter);
  await page.mouse.move(20, 700);

  // 4) 涟漪
  await page.evaluate(() => { location.hash = '#/quiz'; });
  await page.waitForTimeout(800);
  const box = await page.locator('.qcards .qcard-btn').first().boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(60);
  const rip = await page.evaluate(() => { const r = document.querySelector('.rip'); return r ? { w: r.getBoundingClientRect().width || r.offsetWidth, anim: getComputedStyle(r).animationName } : null; });
  await page.mouse.up();
  check('点击出现涟漪', !!rip && /ripGo/.test(rip.anim), JSON.stringify(rip));
  await page.waitForTimeout(200);
  await page.evaluate(() => { location.hash = '#/quiz'; });
  await page.waitForTimeout(300);
  await page.evaluate(() => { location.hash = '#/home'; });
  await page.waitForTimeout(600);
  if (!(await page.$('.pg-home'))) { await page.evaluate(() => { location.hash = '#/quiz'; }); await page.waitForTimeout(400); }
  // 上一段点击已开始 quiz，直接退出回测验入口
  await page.evaluate(() => { location.hash = '#/home'; });
  await page.waitForTimeout(600);

  // 5) 闪卡入场方向
  await page.evaluate(() => { location.hash = '#/words'; });
  await page.waitForTimeout(600);
  await page.click('[data-act="start-review"]');
  await page.waitForTimeout(600);
  const dir1 = await page.getAttribute('.pg-review', 'data-dir');
  const rvAnim1 = await page.evaluate(() => getComputedStyle(document.querySelector('.flash-wrap')).animationName);
  await page.click('[data-act="flash-show"]');
  await page.waitForTimeout(520);
  await page.click('[data-act="flash-grade"][data-ok="1"]');
  await page.waitForTimeout(120);
  const dir2 = await page.getAttribute('.pg-review', 'data-dir');
  const rvAnim2 = await page.evaluate(() => getComputedStyle(document.querySelector('.flash-wrap')).animationName);
  check('首张闪卡入场 cardInFirst', dir1 === 'first' && /cardInFirst/.test(rvAnim1), dir1 + ' ' + rvAnim1);
  check('下一张闪卡右侧滑入 cardInNext', dir2 === 'next' && /cardInNext/.test(rvAnim2), dir2 + ' ' + rvAnim2);
  // 键盘：空格翻面，2 记为记住
  await page.keyboard.press('Space');
  await page.waitForTimeout(520);
  const flipped = (await page.$('.flash.back')) !== null;
  await page.keyboard.press('2');
  await page.waitForTimeout(200);
  const idxAfterKey = (await page.textContent('.rv-idx')).trim();
  check('闪卡空格翻面', flipped);
  check('闪卡按 2 记为记住进入下一张', idxAfterKey.startsWith('3 /'), idxAfterKey);
  await page.click('[data-act="end-review"]');
  await page.waitForTimeout(600);

  // 6) 测验：选项错峰入场 + 答对 pop + 进度条 + 结算环计数
  await page.evaluate(() => { location.hash = '#/quiz'; });
  await page.waitForTimeout(700);
  await page.click('.qcards [data-type="kana"]');
  await page.waitForTimeout(60);
  const qAnim = await page.evaluate(() => {
    const pg = document.querySelector('.pg-quiz-session');
    const opt = document.querySelector('.opt');
    const card = document.querySelector('.qz-card');
    return { enter: pg.classList.contains('enter'), opt: getComputedStyle(opt).animationName, delay: getComputedStyle(opt).animationDelay, card: getComputedStyle(card).animationName };
  });
  check('新题入场：卡片 + 选项错峰', qAnim.enter && /qzIn/.test(qAnim.card) && /optIn/.test(qAnim.opt), JSON.stringify(qAnim));
  await page.waitForTimeout(600);
  const ans = await page.evaluate(() => {
    const stem = document.querySelector('.qz-stem').textContent;
    return window.__CORRECT(stem);
  });
  await page.click(`.opt[data-v="${ans}"]`);
  await page.waitForTimeout(80);
  const ansState = await page.evaluate(() => {
    const right = document.querySelector('.opt.right');
    const wrong = document.querySelector('.opt.wrong');
    return { rightAnim: right ? getComputedStyle(right).animationName : null, okAnim: right ? getComputedStyle(right.querySelector('.opt-ok')).animationName : null, pgEnter: document.querySelector('.pg-quiz-session').classList.contains('enter') };
  });
  check('答对选项弹跳 + 正确图标', /optRight/.test(ansState.rightAnim || '') && /okPop/.test(ansState.okAnim || ''), JSON.stringify(ansState));
  check('作答后重渲染不重播整页入场', ansState.pgEnter === false);
  await page.screenshot({ path: path.join(OUT, 'qz-right.png') });
  const answered = await page.evaluate(() => window.__ANSWER_ALL());
  await page.waitForTimeout(100);
  const ringEarly = await page.textContent('.ring-n');
  await page.waitForTimeout(900);
  const ringLate = await page.textContent('.ring-n');
  check('结算页正确率环数字滚动', ringEarly !== ringLate && /100/.test(ringLate), ringEarly + ' -> ' + ringLate);
  const sealPct = await page.evaluate(() => document.querySelector('.qdone .seal') !== null);
  check('满分落章', sealPct);
  await page.screenshot({ path: path.join(OUT, 'qz-perfect.png') });

  // 7) 手风琴开合动画中间态
  await page.evaluate(() => { location.hash = '#/grammar'; });
  await page.waitForTimeout(700);
  await page.click('.acc .acc-h');
  await page.waitForTimeout(110);
  const midH = await page.evaluate(() => { const b = document.querySelector('.acc.open .acc-b'); return b ? b.getBoundingClientRect().height : -1; });
  await page.waitForTimeout(400);
  const endH = await page.evaluate(() => document.querySelector('.acc.open .acc-b').getBoundingClientRect().height);
  check('手风琴展开经过中间态', midH > 0 && midH < endH, midH.toFixed(1) + ' -> ' + endH.toFixed(1));
  await page.click('.acc .acc-h');
  await page.waitForTimeout(120);
  const closingH = await page.evaluate(() => document.querySelector('.acc .acc-b').getBoundingClientRect().height);
  await page.waitForTimeout(400);
  const closedH = await page.evaluate(() => document.querySelector('.acc .acc-b').getBoundingClientRect().height);
  check('手风琴收起为 0', closedH < 2 && closingH > closedH, closingH.toFixed(1) + ' -> ' + closedH.toFixed(1));

  // 8) 侧栏 / 底栏 active 动效
  const navAnim = await page.evaluate(() => { const b = document.querySelector('.nv.on'); return getComputedStyle(b, '::before').animationName; });
  check('侧栏选中条生长动画', /navBar/.test(navAnim), navAnim);

  // 9) 数据页清空错题本
  await page.evaluate(() => { location.hash = '#/quiz'; });
  await page.waitForTimeout(600);
  await page.click('.qcards [data-type="mean"]');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__WRONG_ALL());
  await page.waitForTimeout(300);
  let st = await page.evaluate(() => JSON.parse(localStorage.getItem('jph_review_v1')));
  const mc = st.mistakes.length;
  await page.evaluate(() => { location.hash = '#/data'; });
  await page.waitForTimeout(700);
  const clearBtn = await page.$('[data-act="clear-mistakes"]');
  check('数据页出现清空错题本按钮', !!clearBtn && mc > 0, 'mistakes=' + mc);
  if (clearBtn) {
    await clearBtn.click();
    await page.waitForTimeout(300);
    const dtxt = await page.textContent('.dlg');
    check('清空错题本弹确认', /清空错题本/.test(dtxt));
    await page.click('.dlg [data-dlg="ok"]');
    await page.waitForTimeout(400);
    st = await page.evaluate(() => JSON.parse(localStorage.getItem('jph_review_v1')));
    check('清空后 mistakes 为 0', st.mistakes.length === 0);
  }

  // 10) 课程：标记已学 → 染历格动效
  await page.evaluate(() => { location.hash = '#/lesson/8'; });
  await page.waitForTimeout(700);
  const markBtn = await page.$('[data-act="mark-learned"]');
  if (markBtn) {
    await markBtn.click();
    await page.waitForTimeout(200);
    const sealed = await page.$('.qdone .seal, .lhead .seal, .seal');
    check('标记已学出现印章', !!sealed);
    await page.screenshot({ path: path.join(OUT, 'lesson-learned.png') });
    await page.evaluate(() => { location.hash = '#/home'; });
    await page.waitForTimeout(150);
    const dyeIn = await page.evaluate(() => { const d = document.querySelector('.dye.dye-in'); return d ? getComputedStyle(d).animationName : null; });
    check('新染课格有 dyePop 动效', !!dyeIn && /dyePop/.test(dyeIn), dyeIn);
    await page.screenshot({ path: path.join(OUT, 'home-just-dyed.png') });
    await page.waitForTimeout(800);
  } else {
    check('找到标记已学按钮', false);
  }

  // 11) 键盘快捷键：测验 A-D / Enter
  await page.evaluate(() => { location.hash = '#/quiz'; });
  await page.waitForTimeout(600);
  await page.click('.qcards [data-type="word"]');
  await page.waitForTimeout(700);
  const ans2 = await page.evaluate(() => window.__CORRECT(document.querySelector('.qz-stem').textContent));
  const keyIdx = await page.evaluate(a => { const opts = Array.from(document.querySelectorAll('.opt')); return opts.findIndex(o => o.getAttribute('data-v') === a); }, ans2);
  if (keyIdx >= 0) await page.keyboard.press(String(keyIdx + 1));
  await page.waitForTimeout(200);
  const pickedByKey = await page.evaluate(() => document.querySelectorAll('.opt.right').length);
  check('测验键盘 1-4 可作答', pickedByKey > 0);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  const idx2 = await page.textContent('.qz');
  check('测验 Enter 进入下一题', /第\s*2\s*\/\s*10\s*题/.test(idx2.replace(/\s+/g, ' ')), idx2.replace(/\s+/g, ' ').slice(0, 20));

  // 12) 搜索筛选
  await page.evaluate(() => { location.hash = '#/grammar'; });
  await page.waitForTimeout(700);
  await page.fill('#grammar-search, input[type="search"], .searchwrap input', 'ます');
  await page.waitForTimeout(400);
  const gcount = await page.textContent('#gres .gcount, .gcount-row, #gres');
  check('语法搜索可筛选', /14|15|16|17|18|19|20|2[0-9]|3[0-9]/.test(gcount), gcount.replace(/\s+/g, ' ').slice(0, 30));
  await page.screenshot({ path: path.join(OUT, 'grammar-search.png') });

  // 13) 系统开启「减弱动效」但站内未开启：默认仍完整播放动效（修复 Windows MinAnimate=0 导致全站无动画）
  const osctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  await osctx.addInitScript({ path: PRESET });
  const osp = await osctx.newPage();
  osp.on('console', m => { if (m.type() === 'error') errs.push('OS:' + m.text()); });
  osp.on('pageerror', e => errs.push('OS:PAGEERROR ' + e.message));
  await osp.goto(URL);
  await osp.waitForTimeout(300);
  const osRed = await osp.evaluate(() => {
    const root = document.documentElement;
    const first = document.querySelector('.pg > *');
    return { cls: root.className, reduceCls: root.classList.contains('reduce-motion'), anim: first ? getComputedStyle(first).animationName : '', dur: first ? getComputedStyle(first).animationDuration : '' };
  });
  check('系统减弱动效不覆盖站内默认：入场动画照常播放', !osRed.reduceCls && osRed.anim === 'pgRise' && osRed.dur !== '0.01ms', JSON.stringify(osRed));
  await osp.evaluate(() => window.__PRESET_MID());
  await osp.waitForTimeout(700);
  await osp.evaluate(() => { location.hash = '#/data'; });
  await osp.waitForTimeout(700);
  const sw = await osp.$('[data-act="toggle-reduce-motion"]');
  check('设置页出现「减弱动效」开关且默认关闭', !!sw && (await sw.getAttribute('aria-checked')) === 'false');
  if (sw) {
    await sw.click();
    await osp.waitForTimeout(150);
    const on = await osp.evaluate(() => ({ cls: document.documentElement.classList.contains('reduce-motion'), aria: document.querySelector('[data-act="toggle-reduce-motion"]').getAttribute('aria-checked'), pref: JSON.parse(localStorage.getItem('jph_review_v1')).prefs.reduceMotion }));
    check('打开「减弱动效」后立即生效并持久化', on.cls && on.aria === 'true' && on.pref === true, JSON.stringify(on));
    await osp.reload();
    await osp.waitForTimeout(400);
    const on2 = await osp.evaluate(() => ({ cls: document.documentElement.classList.contains('reduce-motion'), op: getComputedStyle(document.querySelector('.pg > *')).opacity }));
    check('刷新后「减弱动效」保持开启且内容直接可见', on2.cls && on2.op === '1', JSON.stringify(on2));
    await osp.evaluate(() => { const b = document.querySelector('[data-act="toggle-reduce-motion"]'); if (b) b.click(); });
    await osp.waitForTimeout(150);
    const off = await osp.evaluate(() => ({ cls: document.documentElement.classList.contains('reduce-motion'), pref: JSON.parse(localStorage.getItem('jph_review_v1')).prefs.reduceMotion }));
    check('再次关闭后恢复完整动效', !off.cls && off.pref === false, JSON.stringify(off));
  }
  await osctx.close();

  check('全程无控制台错误', errs.length === 0, errs.join(' | ').slice(0, 300));

  console.log(results.join('\n'));
  console.log('\nSUMMARY pass=' + results.filter(x => x.startsWith('PASS')).length + ' fail=' + results.filter(x => x.startsWith('FAIL')).length);
  await browser.close();
})().catch(e => { console.error('SCRIPT ERROR', e); console.log(results.join('\n')); process.exit(1); });
