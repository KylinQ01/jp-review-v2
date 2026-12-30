const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'out', 'storage');
const PORT = 18765;
const BASE = 'http://127.0.0.1:' + PORT;
const DATA_DIR = path.join(os.tmpdir(), 'jp-review-storage-test-' + Date.now());
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const PS = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');

const results = [];
function check(name, cond, extra) {
  results.push((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  [' + extra + ']' : ''));
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
async function waitFor(fn, timeout) {
  const end = Date.now() + (timeout || 6000);
  while (Date.now() < end) {
    try { const v = await fn(); if (v) return v; } catch (e) {}
    await sleep(100);
  }
  return null;
}
function request(method, p, body) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: PORT, path: p, method, headers: body ? { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) } : {} }, res => {
      let data = '';
      res.on('data', c => { data += c; });
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}
function readFileState() {
  try { return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch (e) { return null; }
}

let server = null;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  server = spawn(PS, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(ROOT, 'server.ps1'), '-Port', String(PORT), '-NoBrowser', '-DataDir', DATA_DIR], { windowsHide: true, stdio: 'ignore' });
  const up = await waitFor(async () => { const r = await request('GET', '/api/state'); return r.status === 200; }, 10000);
  if (!up) throw new Error('local server did not start');

  const browser = await chromium.launch({
    executablePath: (process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'),
    headless: true,
  });

  // ---------- A：旧 localStorage 数据在首次打开本地服务时自动迁移进文件 ----------
  const ctxA = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  await ctxA.addInitScript(() => {
    try {
      if (!localStorage.getItem('jph_review_v1')) {
        localStorage.setItem('jph_review_v1', JSON.stringify({ words: {}, learned: {}, game: { xp: 1234, comboBest: 7, dailyBonus: '' } }));
      }
    } catch (e) {}
  });
  const pageA = await ctxA.newPage();
  const errsA = [];
  pageA.on('pageerror', e => errsA.push('PAGEERROR ' + e.message));
  await pageA.goto(BASE + '/index.html');
  const migrated = await waitFor(() => {
    const s = readFileState();
    return s && s.game && s.game.xp === 1234 ? s : null;
  }, 6000);
  check('首次打开本地服务会把旧 localStorage 进度（等级经验/最高连击）迁移到 local-data 文件', !!migrated && migrated.game.xp === 1234 && migrated.game.comboBest === 7 && migrated.words && migrated.learned, migrated ? 'xp=' + migrated.game.xp : 'no file');
  check('自动生成的数据文件是格式化 JSON（便于直接打开查看）', fs.existsSync(STATE_FILE) && fs.readFileSync(STATE_FILE, 'utf8').indexOf('\n') > 0, STATE_FILE);
  await pageA.evaluate(() => { location.hash = '#/data'; });
  await pageA.waitForTimeout(600);
  const dataA = await pageA.evaluate(() => {
    const text = (document.querySelector('.pg-data .sumcard') || {}).textContent || '';
    const sub = (document.querySelector('.pg-data .sub') || {}).textContent || '';
    return { text, sub };
  });
  check('导入导出页显示本地文件存储路径与当前等级', /本地文件/.test(dataA.text) && /state\.json/.test(dataA.text) && /Lv\./.test(dataA.text) && dataA.text.indexOf(DATA_DIR.replace(/\\/g, '\\')) >= 0, dataA.text.slice(0, 160));
  check('导入导出页说明数据写入 local-data 文件夹', /local-data/.test(dataA.sub) && /state\.json/.test(dataA.sub));
  await pageA.screenshot({ path: path.join(OUT, 'data-file-storage.png'), fullPage: true });
  await ctxA.close();

  // ---------- B：换全新浏览器上下文后从文件恢复，并验证改动写回文件 ----------
  const ctxB = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const pageB = await ctxB.newPage();
  const errsB = [];
  pageB.on('pageerror', e => errsB.push('PAGEERROR ' + e.message));
  await pageB.goto(BASE + '/index.html');
  const restored = await waitFor(async () => {
    const v = await pageB.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('jph_review_v1') || '{}');
      return s && s.game ? { xp: s.game.xp, combo: s.game.comboBest } : null;
    });
    return v && v.xp === 1234 ? v : null;
  }, 6000);
  check('全新浏览器上下文打开页面会从文件恢复等级经验等数据', !!restored && restored.xp === 1234 && restored.combo === 7, JSON.stringify(restored));

  await pageB.evaluate(() => { location.hash = '#/data'; });
  await pageB.waitForTimeout(600);
  await pageB.click('[data-act="toggle-theme"]');
  const saved = await waitFor(() => { const s = readFileState(); return s && s.theme === 'night' ? s : null; }, 5000);
  check('页面内修改后会自动写回数据文件', !!saved && saved.theme === 'night' && saved.game.xp === 1234, saved ? 'theme=' + saved.theme : 'not saved');

  const apiGet = await request('GET', '/api/state');
  let apiJson = null;
  try { apiJson = JSON.parse(apiGet.body); } catch (e) {}
  check('GET /api/state 返回文件存储状态与完整进度', apiGet.status === 200 && apiJson && apiJson.ok === true && apiJson.storage === 'file' && apiJson.exists === true && apiJson.data && apiJson.data.game.xp === 1234 && apiJson.data.theme === 'night');

  const bad = await request('POST', '/api/state', '{bad json');
  check('POST /api/state 拒绝非法 JSON', bad.status === 400, 'status=' + bad.status);
  const blocked = await request('GET', '/local-data/state.json');
  check('静态服务禁止直接下载 local-data 文件夹里的进度文件', blocked.status === 403, 'status=' + blocked.status);

  // 刷新当前页（此时 SW 已接管，仍应读取最新文件而不是缓存）
  await pageB.reload();
  await pageB.waitForTimeout(700);
  const afterReload = await pageB.evaluate(() => ({
    theme: document.documentElement.getAttribute('data-theme'),
    xp: (JSON.parse(localStorage.getItem('jph_review_v1') || '{}').game || {}).xp
  }));
  check('刷新页面后仍保持文件中的主题与等级数据', afterReload.theme === 'night' && afterReload.xp === 1234, JSON.stringify(afterReload));
  await ctxB.close();

  // ---------- C：又换一个全新上下文，确认跨浏览器持久化 ----------
  const ctxC = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const pageC = await ctxC.newPage();
  await pageC.goto(BASE + '/index.html');
  const crossBrowser = await waitFor(async () => {
    const v = await pageC.evaluate(() => ({
      theme: document.documentElement.getAttribute('data-theme'),
      xp: (JSON.parse(localStorage.getItem('jph_review_v1') || '{}').game || {}).xp
    }));
    return v.theme === 'night' && v.xp === 1234 ? v : null;
  }, 6000);
  check('再次换全新上下文仍能从文件恢复主题与等级', !!crossBrowser && crossBrowser.theme === 'night' && crossBrowser.xp === 1234, JSON.stringify(crossBrowser));
  check('本地文件存储流程无脚本错误', errsA.length === 0 && errsB.length === 0, errsA.concat(errsB).slice(0, 2).join(' | '));
  await ctxC.close();
  await browser.close();

  console.log(results.join('\n'));
  const pass = results.filter(r => r.startsWith('PASS')).length;
  console.log('\nSUMMARY pass=' + pass + ' fail=' + (results.length - pass));
  console.log('PASSCOUNT ' + pass);
  process.exitCode = pass === results.length ? 0 : 1;
})().catch(e => { console.error('FATAL', e); process.exitCode = 2; }).finally(async () => {
  if (server) { try { server.kill(); } catch (e) {} }
  await sleep(300);
  try { fs.rmSync(DATA_DIR, { recursive: true, force: true }); } catch (e) {}
});