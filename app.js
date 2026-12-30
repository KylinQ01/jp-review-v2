/* ==========================================================================
   蓝染日课 · app.js
   1 常量与数据 · 2 状态 · 3 派生计算 · 4 工具 · 5 语音 · 6 SRS
   7 图标与图形 · 8 路由与骨架 · 9 视图 · 10 交互与会话 · 11 事件委托 · 12 启动
   ========================================================================== */
(function () {
  'use strict';

  /* =====================================================================
     1 · 常量与数据
     ===================================================================== */
  var LESSONS = [].concat(
    window.LESSONS_1 || [], window.LESSONS_2 || [],
    window.LESSONS_3 || [], window.LESSONS_4 || []
  );
  var UNITS = [
    { id: 1, name: '判断句与指示词', from: 1, to: 4 },
    { id: 2, name: '动词基础与形容词', from: 5, to: 8 },
    { id: 3, name: '形容词运用与比较', from: 9, to: 12 },
    { id: 4, name: '数量词与て形', from: 13, to: 16 },
    { id: 5, name: 'ない形・基本形・た形', from: 17, to: 20 },
    { id: 6, name: '原因・引用・条件・敬语', from: 21, to: 24 }
  ];
  /* 单元 1→6 的靛蓝梯度（越学越深） */
  var UNIT_TOKENS = ['--ai-300', '--ai-400', '--ai-500', '--ai-600', '--ai-700', '--ai-800'];
  var LESSON_MAP = {};
  LESSONS.forEach(function (l) { LESSON_MAP[l.n] = l; });
  var TOTAL_GRAMMAR = LESSONS.reduce(function (s, l) { return s + l.grammar.length; }, 0);
  var INTERVAL = [0, 1, 2, 4, 7, 15, 30, 60];
  var LS = 'jph_review_v1';

  var NAV = [
    { id: 'home', name: '概览', icon: 'home', href: '#/home' },
    { id: 'kana', name: '五十音', icon: 'kana', href: '#/kana' },
    { id: 'lessons', name: '课程 · 24', icon: 'lessons', href: '#/lessons' },
    { id: 'words', name: '单词复习', icon: 'words', href: '#/words' },
    { id: 'grammar', name: '语法速查', icon: 'grammar', href: '#/grammar' },
    { id: 'quiz', name: '测验', icon: 'quiz', href: '#/quiz' },
    { id: 'extras', name: '附录表', icon: 'extras', href: '#/extras' },
    { id: 'data', name: '导入导出', icon: 'data', href: '#/data' }
  ];
  var TABS = [
    { id: 'home', label: '概览', icon: 'home', href: '#/home' },
    { id: 'lessons', label: '课程', icon: 'lessons', href: '#/lessons' },
    { id: 'words', label: '单词', icon: 'words', href: '#/words' },
    { id: 'quiz', label: '测验', icon: 'quiz', href: '#/quiz' },
    { id: 'more', label: '更多', icon: 'more' }
  ];
  var MORE_ITEMS = [
    { id: 'kana', name: '五十音', icon: 'kana', href: '#/kana' },
    { id: 'grammar', name: '语法速查', icon: 'grammar', href: '#/grammar' },
    { id: 'extras', name: '附录表', icon: 'extras', href: '#/extras' },
    { id: 'data', name: '导入导出', icon: 'data', href: '#/data' }
  ];
  var QUIZ_MODES = [
    { type: 'kana', name: '假名识读', icon: 'kana', desc: '看假名，选出对应的罗马音' },
    { type: 'sound', name: '听音选字', icon: 'speaker', desc: '听发音，从四个假名里选出正确的一个' },
    { type: 'word', name: '单词日→中', icon: 'words', desc: '看日文单词，选出中文释义' },
    { type: 'mean', name: '单词中→日', icon: 'grammar', desc: '看中文，选出对应的日文' },
    { type: 'sentence', name: '例句理解', icon: 'quiz', desc: '看例句，选出正确的中文翻译' }
  ];
  var QUIZ_TYPE_NAME = { kana: '假名识读', sound: '听音选字', word: '单词日→中', mean: '单词中→日', sentence: '例句理解', lesson: '本课单词测试', mistakes: '错题重练' };
  var WORD_DIFFS = [
    { id: 'easy', name: '简单', desc: '短假名、基础词与入门课' },
    { id: 'medium', name: '中等', desc: '较长读音、汉字词与进阶课' },
    { id: 'hard', name: '困难', desc: '长词、汉字词与高阶课次' }
  ];
  var WORD_DIFF_NAME = { easy: '简单', medium: '中等', hard: '困难' };
  var XC_LABEL = {
    particles: '助词速查', verbs: '动词变形规则表', adj: '形容词变形表', polite: '敬体 · 简体对照表', question: '疑问词速查',
    greet: '常用寒暄语', counter: '数量词 · 助数词', time: '时间表达', demonstrative: '指示词体系'
  };
  var STREAK_MSG = {
    3: '连击 3 天 · 火没断', 7: '连续 7 天，染缸稳了', 14: '14 天 · 你已经染过半缸',
    30: '30 天 · 这块布是你的了', 60: '连续 60 天 · 染缸已经烧成习惯', 100: '连续 100 天 · 百日火没断'
  };
  var SOURCE_NOTE = '本页面的语法讲解、例句与词表均为对照初级日语教学大纲独立编写的学习材料，不含教材原文。教材的课文、对话与官方单词表受版权保护，请使用你手头的纸质书或正版电子版；需要对照时，把原文粘贴到对应课次的「原文录入」里即可，只保存在你自己的浏览器。';

  /* =====================================================================
     2 · 状态
     ===================================================================== */
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function num0(v) { v = +v; return isFinite(v) && v > 0 ? Math.floor(v) : 0; }

  function blank() {
    return {
      /* 原有字段（v1 语义完全保留） */
      words: {}, learned: {}, kana: {}, quiz: { taken: 0, right: 0 }, days: {}, notes: {}, custom: [],
      /* 新增 */
      v: 2,
      daily: { date: '', cards: 0, quizzes: 0, goalCards: 0, goalSource: 'none' },
      gRead: {}, gHeard: {}, streakBest: 0, milestones: {}, theme: 'day', lastVisit: 0,
      /* v2.1 新增：错题本 + 偏好；v2.2 新增：游戏化（经验 / 连击 / 音效） */
      mistakes: [], prefs: { autoSpeak: true, sfx: true },
      game: { xp: 0, comboBest: 0, dailyBonus: '' }
    };
  }

  /* 容错归一：旧数据（v1）直接可用，不丢任何字段 */
  function norm(raw) {
    var s = Object.assign(blank(), raw || {});
    if (!s.words || typeof s.words !== 'object') s.words = {};
    if (!s.learned || typeof s.learned !== 'object') s.learned = {};
    if (!s.kana || typeof s.kana !== 'object') s.kana = {};
    if (!s.quiz || typeof s.quiz !== 'object') s.quiz = { taken: 0, right: 0 };
    s.quiz.taken = num0(s.quiz.taken);
    s.quiz.right = num0(s.quiz.right);
    if (!s.days || typeof s.days !== 'object') s.days = {};
    if (!s.notes || typeof s.notes !== 'object') s.notes = {};
    if (!Array.isArray(s.custom)) s.custom = [];
    s.custom = s.custom.filter(function (c) { return c && typeof c === 'object'; }).map(function (c) {
      return { w: String(c.w == null ? '' : c.w), k: String(c.k == null ? '' : c.k), m: String(c.m == null ? '' : c.m) };
    });
    if (!s.gRead || typeof s.gRead !== 'object') s.gRead = {};
    if (!s.gHeard || typeof s.gHeard !== 'object') s.gHeard = {};
    if (!s.milestones || typeof s.milestones !== 'object') s.milestones = {};
    s.streakBest = num0(s.streakBest);
    s.lastVisit = num0(s.lastVisit);
    s.theme = (raw && raw.theme === 'night') ? 'night' : 'day';
    /* 错题本：只保留结构完整的条目，最多 100 条 */
    s.mistakes = Array.isArray(s.mistakes) ? s.mistakes.filter(function (m) {
      return m && typeof m === 'object' && typeof m.ans === 'string' && Array.isArray(m.opts) && !!(m.q || m.speak);
    }).slice(0, 100).map(function (m) {
      return {
        k: String(m.k || ''), q: String(m.q || ''), sub: String(m.sub || ''), ans: String(m.ans),
        opts: m.opts.map(String), speak: String(m.speak || ''), kind: String(m.kind || 'word'),
        lesson: num0(m.lesson), ts: num0(m.ts)
      };
    }) : [];
    var pr = (raw && raw.prefs && typeof raw.prefs === 'object') ? raw.prefs : {};
    s.prefs = { autoSpeak: pr.autoSpeak !== false, sfx: pr.sfx !== false, reduceMotion: pr.reduceMotion === true };
    /* 游戏化：老存档没有 game 字段时，按已有进度折算经验，避免老用户从 Lv.1 重来 */
    var rawG = (raw && raw.game && typeof raw.game === 'object') ? raw.game : null;
    if (rawG) {
      s.game = {
        xp: Math.max(0, Math.min(9999999, num0(rawG.xp))),
        comboBest: num0(rawG.comboBest),
        dailyBonus: typeof rawG.dailyBonus === 'string' ? rawG.dailyBonus : ''
      };
    } else {
      var retro = Object.keys(s.learned).length * 40 + masteredCount(s) * 8 + Math.min(400, s.quiz.right) *6;
      s.game = { xp: retro, comboBest: 0, dailyBonus: '' };
    }
    var d = (s.daily && typeof s.daily === 'object') ? s.daily : {};
    s.daily = {
      date: typeof d.date === 'string' ? d.date : '',
      cards: num0(d.cards), quizzes: num0(d.quizzes), goalCards: num0(d.goalCards),
      goalSource: (d.goalSource === 'due' || d.goalSource === 'new') ? d.goalSource : 'none'
    };
    s.v = 2;
    return s;
  }

  function load() {
    try {
      var raw = localStorage.getItem(LS);
      if (!raw) return blank();
      return norm(JSON.parse(raw));
    } catch (e) { return blank(); }
  }
  var S = load();

  /* 主题：日染 / 夜染（data-theme 挂在 <html>，切换时短暂开启全站颜色过渡） */
  var _themeT = null;
  function applyTheme(animate) {
    var root = document.documentElement;
    root.setAttribute('data-theme', S.theme === 'night' ? 'night' : 'day');
    if (animate && !reduced()) {
      root.classList.add('theme-anim');
      clearTimeout(_themeT);
      _themeT = setTimeout(function () { root.classList.remove('theme-anim'); }, 520);
    }
  }
  function autoSpeakOn() { return !(S.prefs && S.prefs.autoSpeak === false); }
  function sfxOn() { return !(S.prefs && S.prefs.sfx === false); }
  function syncPrefs() {
    var night = S.theme === 'night';
    $$('.switch[data-act="toggle-theme"]').forEach(function (b) { b.setAttribute('aria-checked', String(night)); });
    $$('.switch[data-act="toggle-autospeak"]').forEach(function (b) { b.setAttribute('aria-checked', String(autoSpeakOn())); });
    $$('.switch[data-act="toggle-sfx"]').forEach(function (b) { b.setAttribute('aria-checked', String(sfxOn())); });
    $$('.switch[data-act="toggle-reduce-motion"]').forEach(function (b) { b.setAttribute('aria-checked', String(reduced())); });
    $$('.themebtn').forEach(function (b) {
      b.innerHTML = icon(night ? 'sun' : 'moon');
      b.setAttribute('aria-label', night ? '切换到日染主题' : '切换到夜染主题');
      b.setAttribute('title', night ? '切换到日染主题' : '切换到夜染主题');
    });
    $$('.rv-auto').forEach(function (b) {
      var on = autoSpeakOn();
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      var lb = b.querySelector('span');
      if (lb) lb.textContent = on ? '自动发音 开' : '自动发音 关';
    });
  }

  /* 落盘（lastVisit 随之刷新；不设 pagehide 落盘，避免陈旧快照覆盖新数据） */
  function save() {
    S.lastVisit = Date.now();
    try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {}
  }

  /* 跨天只重置 daily，不动 days / learned / words */
  function rollDay() {
    var t = dayKey();
    if (!S.daily || S.daily.date !== t) {
      S.daily = { date: t, cards: 0, quizzes: 0, goalCards: 0, goalSource: 'none' };
      save();
    }
  }
  function ensureGoal() {
    if (S.daily.goalSource !== 'none' || S.daily.goalCards > 0) return;
    var due = dueWords().length;
    if (due > 0) { S.daily.goalCards = Math.min(due, 20); S.daily.goalSource = 'due'; save(); return; }
    var nw = newWords().length;
    if (nw > 0) { S.daily.goalCards = Math.min(nw, 4); S.daily.goalSource = 'new'; save(); return; }
    S.daily.goalSource = 'none';
  }
  /* 唯一计数入口：days[today]++ / streakBest / 里程碑 */
  function markActive() {
    rollDay();
    var t = dayKey();
    S.days[t] = (S.days[t] || 0) + 1;
    var si = streakInfo();
    if (si.current > (S.streakBest || 0)) S.streakBest = si.current;
    save();
    checkMilestones(si);
  }

  /* ---------- 假名数据归一：拗音的小假名并回前一个假名 ---------- */
  var _KTABS = null;
  /* 原始数据里拗音是「き + ゃ」两个 cell，罗马音按前 3 格错位排列；
     这里按「前一字 + 小假名」两两合并，并把罗马音按出现顺序重新配对。 */
  function mergeKanaRow(cells) {
    var rs = [], i;
    for (i = 0; i < cells.length; i++) if (cells[i] && cells[i].r) rs.push(cells[i].r);
    var out = [], ri = 0;
    i = 0;
    while (i < cells.length) {
      var c = cells[i];
      if (!c || !c.k) { out.push({ k: '', r: '' }); i++; continue; }   /* 保留空位，维持行内列对齐 */
      var nx = cells[i + 1];
      if (nx && /^[ゃゅょ]$/.test(nx.k)) {
        out.push({ k: c.k + nx.k, r: rs[ri++] || '' });
        i += 2;
      } else {
        out.push({ k: c.k, r: rs[ri++] || '' });
        i++;
      }
    }
    return out;
  }
  function KTABS() {
    if (_KTABS) return _KTABS;
    var tabs = (window.KANA && window.KANA.tabs) || [];
    _KTABS = tabs.map(function (t) {
      return {
        id: t.id, name: t.name,
        rows: t.rows.map(function (r) { return { label: r.label, cells: mergeKanaRow(r.cells) }; })
      };
    });
    return _KTABS;
  }
  function allKana() {
    var out = [];
    KTABS().forEach(function (t) {
      t.rows.forEach(function (r) { r.cells.forEach(function (c) { if (c.k) out.push({ k: c.k, r: c.r }); }); });
    });
    return out;
  }

  /* =====================================================================
     3 · 派生计算
     ===================================================================== */
  function wordDiffOf(x) {
    /* 综合「假名长度 + 是否含汉字 + 课次进度」给每个词定档：
       简单 = 0-1 分，中等 = 2 分，困难 = 3 分及以上 */
    var k = String((x && (x.k || x.w)) || '');
    var mora = 0;
    for (var i = 0; i < k.length; i++) {
      if ('ぁぃぅぇぉゃゅょっー'.indexOf(k.charAt(i)) < 0) mora++;
    }
    var hasKanji = /[\u4e00-\u9fff]/.test(String((x && x.w) || ''));
    var lesson = +(x && x.lesson) || 0;
    var score = (mora >= 6 ? 2 : (mora >= 5 ? 1 : 0)) +
      (hasKanji ? 1 : 0) +
      (lesson > 16 ? 2 : (lesson > 8 ? 1 : 0));
    return score >= 3 ? 'hard' : (score === 2 ? 'medium' : 'easy');
  }
  function wordDiffCounts() {
    var c = { easy: 0, medium: 0, hard: 0 };
    wordList().forEach(function (x) { if (x.m) c[wordDiffOf(x)]++; });
    return c;
  }
  function wordList() {
    var out = [];
    LESSONS.forEach(function (l) {
      l.words.forEach(function (w, i) {
        var item = { id: l.n + '-' + i, w: w.w, k: w.k || '', m: w.m || '', t: w.t || '', lesson: l.n };
        item.diff = wordDiffOf(item);
        out.push(item);
      });
    });
    (S.custom || []).forEach(function (c, i) {
      var item = { id: 'c' + i, w: c.w, k: c.k || '', m: c.m || '', t: '自建', lesson: 0 };
      item.diff = wordDiffOf(item);
      out.push(item);
    });
    return out;
  }
  function dueWords() {
    var now = Date.now();
    return wordList().filter(function (x) {
      var r = S.words[x.id];
      return r && r.due <= now;
    });
  }
  function newWords() {
    return wordList().filter(function (x) { return !S.words[x.id]; }).slice(0, 10);
  }
  function dueSoon() {
    var now = Date.now();
    return wordList().filter(function (x) {
      var r = S.words[x.id];
      return r && r.due <= now + 86400000;
    }).length;
  }
  function statusOf(id) {
    var r = S.words[id];
    if (!r) return 'new';
    if (r.box >= 4) return 'mastered';
    return 'learning';
  }
  function dyeLevel(box) {
    box = +box || 0;
    if (box <= 0) return 0;
    return Math.min(5, box);
  }
  function masteredCount(st) {
    st = st || S;
    var n = 0;
    LESSONS.forEach(function (l) {
      l.words.forEach(function (w, i) {
        var r = st.words[l.n + '-' + i];
        if (r && r.box >= 4) n++;
      });
    });
    (st.custom || []).forEach(function (c, i) {
      var r = st.words['c' + i];
      if (r && r.box >= 4) n++;
    });
    return n;
  }
  function grammarDye(n, gi) {
    var k = n + '-' + gi;
    if (S.gHeard[k]) return 2;
    if (S.gRead[k]) return 1;
    return 0;
  }
  function grammarDyeByKey(key) {
    if (S.gHeard[key]) return 2;
    if (S.gRead[key]) return 1;
    return 0;
  }
  function lessonDye(n) {
    var l = LESSON_MAP[n];
    if (!l) return { g: 0, w: 0, gn: 0, wn: 0 };
    var g = 0, w = 0;
    l.grammar.forEach(function (_, gi) { if (S.gRead[n + '-' + gi]) g++; });
    l.words.forEach(function (_, i) { if (S.words[n + '-' + i]) w++; });
    return { g: g, w: w, gn: l.grammar.length, wn: l.words.length };
  }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function dayCount(k) { var v = +S.days[k]; return isFinite(v) && v > 0 ? v : 0; }
  /* 连击三态：active（今天已学）/ pending（今天未学但昨天学过）/ broken */
  function streakInfo() {
    var today = new Date();
    var t = dayKey(today);
    var n = 0, d, cold = 0;
    if (dayCount(t) > 0) {
      d = today;
      while (dayCount(dayKey(d)) > 0) { n++; d = addDays(d, -1); }
      return { state: 'active', current: n, pending: false, broken: false, best: Math.max(S.streakBest || 0, n) };
    }
    var y = addDays(today, -1);
    if (dayCount(dayKey(y)) > 0) {
      d = y;
      while (dayCount(dayKey(d)) > 0) { n++; d = addDays(d, -1); }
      return { state: 'pending', current: n, pending: true, broken: false, best: Math.max(S.streakBest || 0, n) };
    }
    /* 已断：找最近一次学习距今几天 */
    for (var i = 1; i <= 400; i++) {
      if (dayCount(dayKey(addDays(today, -i))) > 0) { cold = i; break; }
    }
    return { state: 'broken', current: 0, pending: false, broken: true, cold: cold, best: S.streakBest || 0 };
  }
  function nextLesson() {
    for (var i = 0; i < LESSONS.length; i++) {
      if (!S.learned[LESSONS[i].n]) return { n: LESSONS[i].n, done: false, theme: LESSONS[i].theme };
    }
    return { n: 1, done: true, theme: LESSONS[0] ? LESSONS[0].theme : '' };
  }
  function learnedToday() {
    var t = dayKey();
    var ks = Object.keys(S.learned);
    for (var i = 0; i < ks.length; i++) if (dayKey(new Date(S.learned[ks[i]])) === t) return true;
    return false;
  }
  function readLessonToday() {
    var t = dayKey();
    for (var i = 0; i < LESSONS.length; i++) {
      var l = LESSONS[i], ok = true;
      for (var gi = 0; gi < l.grammar.length; gi++) {
        var ts = S.gRead[l.n + '-' + gi];
        if (!ts || dayKey(new Date(ts)) !== t) { ok = false; break; }
      }
      if (ok) return true;
    }
    return false;
  }
  function isColdStart() {
    return !Object.keys(S.learned).length && !Object.keys(S.words).length && !Object.keys(S.days).length;
  }
  function dailyPlan() {
    rollDay();
    ensureGoal();
    var si = streakInfo();
    var next = nextLesson();
    var goal = S.daily.goalCards, src = S.daily.goalSource;
    var cardMin = Math.max(1, Math.round(goal * 10 / 60));
    var item1 = {
      key: 'cards', name: '复习闪卡',
      detail: goal === 0 ? '今天没有到期的词' : (src === 'new' ? '新词 ' + goal + ' 张' : goal + ' 张'),
      done: goal > 0 && S.daily.cards >= goal,
      disabled: goal === 0,
      mid: goal > 0 && S.daily.cards > 0 && S.daily.cards < goal,
      minutes: cardMin
    };
    var ld = lessonDye(next.n);
    var lessonDone = next.done || learnedToday() || readLessonToday();
    var item2 = {
      key: 'lesson', name: '读一课',
      detail: next.done ? '24 课已全部盖印'
        : ('第 ' + next.n + ' 课 · ' + (LESSON_MAP[next.n] ? LESSON_MAP[next.n].grammar.length : 3) + ' 个语法点'),
      href: '#/lesson/' + next.n,
      done: lessonDone,
      mid: !lessonDone && !next.done && ld.g > 0,
      minutes: 3
    };
    var item3 = {
      key: 'quiz', name: '测一组', detail: '10 题 · 约 3 分钟', href: '#/quiz',
      done: S.daily.quizzes >= 1, mid: false, minutes: 3
    };
    var items = [item1, item2, item3];
    var active = items.filter(function (it) { return !it.disabled; });
    var remaining = active.filter(function (it) { return !it.done; });
    var totalMin = remaining.reduce(function (s, it) { return s + it.minutes; }, 0);
    var allDone = remaining.length === 0;
    var cta = null;
    if (!allDone) {
      if (!item1.disabled && !item1.done) cta = { kind: 'review', label: '开始今日复习 · ' + goal + ' 词 · 约 ' + cardMin + ' 分钟' };
      else if (!item2.done) cta = { kind: 'link', label: '接着读 第 ' + next.n + ' 课 · 约 3 分钟', href: '#/lesson/' + next.n };
      else cta = { kind: 'link', label: '测一组 · 约 3 分钟', href: '#/quiz' };
    }
    return {
      goal: goal, src: src, cardMin: cardMin, items: items, count: active.length,
      doneCount: active.length - remaining.length, remaining: remaining.length,
      minutes: totalMin, allDone: allDone, cta: cta, next: next, si: si
    };
  }

  /* =====================================================================
     4 · 工具
     ===================================================================== */
  function h(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pick(a, n) { return shuffle(a).slice(0, n); }
  function stripTags(s) { return String(s == null ? '' : s).replace(/<[^>]*>/g, ''); }
  function reduced() {
    return !!(S && S.prefs && S.prefs.reduceMotion === true);
  }
  function applyMotion() {
    document.documentElement.classList.toggle('reduce-motion', reduced());
  }
  /* 高亮：先转义再包裹，防注入 */
  function hl(text, q) {
    var s = h(text);
    if (!q) return s;
    var pat = h(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!pat) return s;
    try { return s.replace(new RegExp(pat, 'gi'), function (m) { return '<mark class="hl">' + m + '</mark>'; }); }
    catch (e) { return s; }
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1900);
  }
  function live(msg) {
    var el = $('#live');
    if (el) el.textContent = msg;
  }

  /* 确认对话框：role=dialog + aria-modal，焦点默认在「取消」 */
  var DIALOG = null;
  function closeDialog(silent) {
    if (!DIALOG) return;
    var d = DIALOG;
    DIALOG = null;
    if (d.wrap && d.wrap.parentNode) d.wrap.parentNode.removeChild(d.wrap);
    if (!silent && d.prev && d.prev.focus && document.contains(d.prev)) {
      try { d.prev.focus({ preventScroll: true }); } catch (e) { d.prev.focus(); }
    }
  }
  function dialog(opt) {
    closeDialog(true);
    var prev = document.activeElement;
    var wrap = document.createElement('div');
    wrap.className = 'dlg-wrap';
    wrap.innerHTML =
      '<div class="dlg-mask" data-dlg="cancel"></div>' +
      '<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t" aria-describedby="dlg-b">' +
        '<h2 class="dlg-t" id="dlg-t">' + h(opt.title || '请确认') + '</h2>' +
        '<p class="dlg-b" id="dlg-b">' + h(opt.body || '') + '</p>' +
        '<div class="dlg-a">' +
          '<button type="button" class="btn ghost" data-dlg="cancel">取消</button>' +
          '<button type="button" class="btn ' + (opt.danger ? 'danger' : 'primary') + '" data-dlg="ok">' + h(opt.ok || '确定') + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);
    DIALOG = { wrap: wrap, prev: prev, onOk: opt.onOk, onCancel: opt.onCancel };
    var cancel = wrap.querySelector('[data-dlg="cancel"].btn');
    if (cancel) cancel.focus();
  }
  function dialogAnswer(ok) {
    if (!DIALOG) return;
    var d = DIALOG;
    closeDialog(true);
    if (d.prev && d.prev.focus && document.contains(d.prev)) {
      try { d.prev.focus({ preventScroll: true }); } catch (e) { d.prev.focus(); }
    }
    if (ok) { if (d.onOk) d.onOk(); }
    else if (d.onCancel) d.onCancel();
  }

  /* =====================================================================
     5 · 语音
     ===================================================================== */
  var jaVoice = null;
  function loadVoices() {
    try {
      var vs = window.speechSynthesis.getVoices() || [];
      for (var i = 0; i < vs.length; i++) {
        if (/^ja/i.test(vs[i].lang)) { jaVoice = vs[i]; break; }
      }
    } catch (e) {}
  }
  if ('speechSynthesis' in window) {
    try {
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    } catch (e) {}
  }
  var SPK_EL = null, SPK_T = null;
  function clearSpk() {
    if (SPK_EL) {
      SPK_EL.classList.remove('playing');
      var ex = SPK_EL.closest ? SPK_EL.closest('.ex') : null;
      if (ex) ex.classList.remove('playing');
    }
    if (SPK_T) { clearTimeout(SPK_T); SPK_T = null; }
    SPK_EL = null;
  }
  function speak(text, btn) {
    if (!text) return;
    if (!('speechSynthesis' in window)) { toast('当前浏览器不支持语音朗读'); return; }
    try {
      window.speechSynthesis.cancel();
      clearSpk();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ja-JP';
      u.rate = 0.92;
      if (jaVoice) u.voice = jaVoice;
      var done = function () { clearSpk(); };
      u.onend = done;
      u.onerror = done;
      if (btn && btn.classList) {
        SPK_EL = btn;
        btn.classList.add('playing');
        var ex = btn.closest ? btn.closest('.ex') : null;
        if (ex) ex.classList.add('playing');
        SPK_T = setTimeout(done, Math.min(14000, 1400 + String(text).length * 300));
      }
      window.speechSynthesis.speak(u);
    } catch (e) {
      clearSpk();
      toast('朗读失败，请检查系统日语语音包');
    }
  }

  /* =====================================================================
     6 · SRS
     ===================================================================== */
  function gradeWord(id, ok) {
    var r = S.words[id];
    if (!r || typeof r !== 'object') r = S.words[id] = { box: 0, right: 0, wrong: 0, due: 0 };
    r.box = +r.box || 0; r.right = +r.right || 0; r.wrong = +r.wrong || 0;
    if (ok) { r.right++; r.box = Math.min(r.box + 1, 7); }
    else { r.wrong++; r.box = 1; }
    r.due = Date.now() + INTERVAL[Math.min(r.box, 7)] * 86400000;
    return r;
  }
  function kanaRec(k) {
    var r = S.kana[k];
    if (!r || typeof r !== 'object') return null;
    return r;
  }
  function isKanaMastered(k) {
    var r = kanaRec(k);
    return !!(r && (+r.right || 0) >= 2);
  }

  /* ---------- 错题本：答错收进，重练/测验答对移出 ---------- */
  function mistakeKey(q) {
    return (q.kind || '') + '|' + (q.q || ('~' + (q.speak || ''))) + '|' + q.ans;
  }
  function addMistake(q) {
    if (!q || typeof q.ans !== 'string' || !Array.isArray(q.opts)) return;
    var key = mistakeKey(q);
    S.mistakes = (S.mistakes || []).filter(function (m) { return m && m.k !== key; });
    S.mistakes.unshift({
      k: key, q: q.q || '', sub: q.sub || '', ans: q.ans, opts: q.opts.slice(0, 6),
      speak: q.speak || '', kind: q.kind || 'word', lesson: q.lesson || 0, ts: Date.now()
    });
    if (S.mistakes.length > 100) S.mistakes.length = 100;
  }
  function removeMistake(q) {
    var key = mistakeKey(q);
    var before = (S.mistakes || []).length;
    S.mistakes = (S.mistakes || []).filter(function (m) { return m && m.k !== key; });
    return before !== (S.mistakes || []).length;
  }

  /* =====================================================================
     7 · 图标与图形（全部内联 SVG，20×20，stroke 1.75，无填充）
     ===================================================================== */
  var ICON_PATHS = {
    home: '<path d="M3.2 9.6 10 3.6l6.8 6V16a.9.9 0 0 1-.9.9h-3.3v-4.3H7.4v4.3H4.1a.9.9 0 0 1-.9-.9z"/>',
    kana: '<rect x="3.2" y="3.2" width="5.6" height="5.6" rx="1.6"/><rect x="11.2" y="3.2" width="5.6" height="5.6" rx="1.6"/><rect x="3.2" y="11.2" width="5.6" height="5.6" rx="1.6"/><rect x="11.2" y="11.2" width="5.6" height="5.6" rx="1.6"/>',
    lessons: '<path d="M4.4 4.6A1.4 1.4 0 0 1 5.8 3.2H16v13.6H5.8a1.4 1.4 0 0 0-1.4 1.4z"/><path d="M4.4 16.4a1.4 1.4 0 0 1 1.4-1.4H16"/>',
    words: '<rect x="3.4" y="6.2" width="10" height="10.2" rx="2.2"/><path d="M7 4.4h7.4a1.6 1.6 0 0 1 1.6 1.6v7.4"/>',
    grammar: '<path d="M6.6 5.4h9.6M6.6 10h9.6M6.6 14.6h6.4"/><path d="M3.4 5.4h.01M3.4 10h.01M3.4 14.6h.01"/>',
    quiz: '<rect x="3.4" y="3.4" width="13.2" height="13.2" rx="3.2"/><path d="M6.9 10.2l2.1 2.1 4.2-4.6"/>',
    extras: '<rect x="3" y="4" width="14" height="12" rx="2"/><path d="M3 8.2h14M8.2 8.2v7.8"/>',
    data: '<ellipse cx="10" cy="5.4" rx="6.2" ry="2.5"/><path d="M3.8 5.4v9c0 1.4 2.8 2.5 6.2 2.5s6.2-1.1 6.2-2.5v-9"/><path d="M3.8 9.9c0 1.4 2.8 2.5 6.2 2.5s6.2-1.1 6.2-2.5"/>',
    more: '<path d="M5 10h.01M10 10h.01M15 10h.01" stroke-width="2.2"/>',
    search: '<circle cx="9" cy="9" r="5.6"/><path d="M13.2 13.2 17 17"/>',
    close: '<path d="M5.2 5.2l9.6 9.6M14.8 5.2 5.2 14.8"/>',
    chevDown: '<path d="M5.6 8.2 10 12.6l4.4-4.4"/>',
    arrowRight: '<path d="M4 10h11.4M11.4 5.6 15.8 10l-4.4 4.4"/>',
    check: '<path d="M4.4 10.4l3.6 3.6 7.6-8"/>',
    speaker: '<path d="M4 8.2v3.6h2.6L11 15.6V4.4L6.6 8.2H4z"/><path d="M13.6 7.8a3.2 3.2 0 0 1 0 4.4"/><path d="M15.9 5.6a6.4 6.4 0 0 1 0 8.8"/>',
    plus: '<path d="M10 4.6v10.8M4.6 10h10.8"/>',
    moon: '<path d="M16 12.1A6.6 6.6 0 0 1 7.9 4a6.8 6.8 0 1 0 8.1 8.1z"/>',
    sun: '<circle cx="10" cy="10" r="3.3"/><path d="M10 2.8v1.6M10 15.6v1.6M2.8 10h1.6M15.6 10h1.6M4.9 4.9l1.1 1.1M14 14l1.1 1.1M15.1 4.9 14 6M6 14l-1.1 1.1"/>',
    undo: '<path d="M4.4 8.2h7.2a4 4 0 0 1 0 8H7.2"/><path d="M7.2 4.8 4 8.2l3.2 3.4"/>',
    flame: '<path d="M10.4 2.3c.3 2.8 3.5 4.1 3.5 8a3.9 3.9 0 0 1-7.8 0c0-1.9.9-3 1.7-3.9.2 1.2.7 1.9 1.4 2.2-.3-2.3.5-4.4 1.2-6.3z"/><path d="M10 16.5c1 0 1.8-.8 1.8-1.8 0-1.1-.9-1.7-1.5-2.7-.5 1-2 1.5-2 2.7 0 1 .8 1.8 1.7 1.8z" fill="currentColor" stroke="none" opacity=".55"/>'
  };
  function icon(name, cls) {
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 20 20" width="20" height="20" fill="none" ' +
      'stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICON_PATHS[name] || '') + '</svg>';
  }
  var SPK_SVG = icon('speaker');
  var CHECK_SVG = icon('check');

  var MARO_SEQ = 0;
  function maro(mood, size) {
    size = size || 48;
    var gid = 'maroG' + (++MARO_SEQ);
    var mouth;
    if (mood === 'done') mouth = '<path d="M25.4 43.2c2.4 5 10.8 5 13.2 0"/>';
    else if (mood === 'ganba') mouth = '<path d="M27.8 43.4h8.4c0 3.6-1.8 5.6-4.2 5.6s-4.2-2-4.2-5.6z"/>';
    else mouth = '<circle cx="32" cy="46.2" r="2.2" fill="#141C33" stroke="none"/>';
    return '<svg class="maro" width="' + size + '" height="' + size + '" viewBox="0 0 64 64" role="img" aria-label="染丸">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#22D3EE"/><stop offset=".52" stop-color="#6366F1"/><stop offset="1" stop-color="#7C3AED"/></linearGradient></defs>' +
      '<path d="M32 3.5C32 3.5 55 25 55 39.5A23 23 0 0 1 9 39.5C9 25 32 3.5 32 3.5Z" fill="url(#' + gid + ')"/>' +
      '<ellipse cx="21.5" cy="26" rx="5" ry="3.2" fill="#FFFFFF" opacity=".22" transform="rotate(-26 21.5 26)"/>' +
      '<circle cx="24.4" cy="37" r="3.4" fill="#FFFFFF"/><circle cx="39.6" cy="37" r="3.4" fill="#FFFFFF"/>' +
      '<circle cx="25.4" cy="38" r="1.5" fill="#141C33"/><circle cx="40.6" cy="38" r="1.5" fill="#141C33"/>' +
      '<g fill="none" stroke="#141C33" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + mouth + '</g>' +
      '</svg>';
  }
  function seal(ch, cls) {
    return '<span class="seal' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + ch + '</span>';
  }
  function dyePoints(id) {
    var r = S.words[id];
    var lvl = dyeLevel(r ? r.box : 0);
    var out = '<span class="dp" role="img" aria-label="染阶 ' + lvl + ' / 5">';
    for (var i = 1; i <= 5; i++) out += '<i' + (i <= lvl ? ' class="on"' : '') + '>' + '</i>';
    return out + '</span>';
  }
  var RING_C = 2 * Math.PI * 42;
  function ring(pct, label, big) {
    pct = Math.max(0, Math.min(100, Math.round(pct)));
    var off = RING_C * (1 - pct / 100);
    return '<div class="ringwrap' + (big ? ' big' : '') + '">' +
      '<div class="ringbox">' +
      '<svg class="ring" viewBox="0 0 96 96" role="img" aria-label="' + h(label) + ' ' + pct + '%">' +
      '<defs><linearGradient id="dyeGrad" x1="0" y1="1" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#22D3EE"/><stop offset=".55" stop-color="#6366F1"/><stop offset="1" stop-color="#A855F7"/></linearGradient></defs>' +
      '<circle cx="48" cy="48" r="42" fill="none" stroke="var(--ring-track)" stroke-width="8"/>' +
      '<circle class="ring-f" cx="48" cy="48" r="42" fill="none" stroke="url(#dyeGrad)" stroke-width="8" ' +
      'stroke-linecap="round" transform="rotate(-90 48 48)" stroke-dasharray="' + RING_C.toFixed(1) + '" ' +
      'stroke-dashoffset="' + off.toFixed(1) + '" data-off="' + off.toFixed(1) + '"/>' +
      '</svg>' +
      '<span class="ring-n">' + pct + '<i>%</i></span>' +
      '</div>' +
      '<span class="ring-l">' + h(label) + '</span>' +
      '</div>';
  }
  function animateRings() {
    if (reduced()) return;
    $$('.ring-f').forEach(function (f) {
      var target = f.getAttribute('data-off');
      f.style.strokeDashoffset = RING_C.toFixed(1);
      requestAnimationFrame(function () {
        f.style.transition = 'stroke-dashoffset 600ms cubic-bezier(.22,.61,.36,1)';
        f.style.strokeDashoffset = target;
      });
    });
    /* 环内数字从 0 滚到目标值 */
    $$('.ringwrap .ring-n').forEach(function (el) {
      if (el._cnt) return;
      var m = /^\s*(\d+)/.exec(el.textContent || '');
      if (!m) return;
      var target = parseInt(m[1], 10);
      el._cnt = 1;
      var t0 = performance.now(), dur = 720;
      function step(t) {
        var p = Math.min(1, (t - t0) / dur);
        var e = 1 - Math.pow(1 - p, 3);
        el.innerHTML = Math.round(target * e) + '<i>%</i>';
        if (p < 1) requestAnimationFrame(step);
        else el.innerHTML = target + '<i>%</i>';
      }
      el.innerHTML = '0<i>%</i>';
      requestAnimationFrame(step);
    });
  }
  function burstFrom(el, n) {
    if (reduced() || !el) return;
    var fx = $('#fx');
    if (!fx) return;
    var r = el.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var cols = ['var(--kin-500)', 'var(--kin-500)', 'var(--kin-500)', 'var(--ai-400)', 'var(--ai-400)', 'var(--seiji-500)'];
    var frag = document.createDocumentFragment();
    for (var i = 0; i < n; i++) {
      var s = document.createElement('i');
      var ang = (Math.PI * 2) * (i / n) + Math.random() * 0.6;
      var dist = 34 + Math.random() * 48;
      s.style.left = cx + 'px';
      s.style.top = cy + 'px';
      s.style.background = cols[i % cols.length];
      s.style.width = s.style.height = (6 + Math.round(Math.random() * 2)) + 'px';
      s.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      s.style.setProperty('--up', (-Math.abs(Math.sin(ang)) * dist * 0.55 - 10).toFixed(1) + 'px');
      s.style.setProperty('--dy', (Math.abs(Math.sin(ang)) * dist * 0.7 + 26).toFixed(1) + 'px');
      s.style.animationDelay = (Math.random() * 0.12).toFixed(2) + 's';
      frag.appendChild(s);
    }
    fx.appendChild(frag);
    setTimeout(function () { if (fx) fx.innerHTML = ''; }, 1150);
  }
  function caption(text) {
    var cap = document.createElement('div');
    cap.className = 'cap';
    cap.textContent = text;
    document.body.appendChild(cap);
    setTimeout(function () { if (cap.parentNode) cap.parentNode.removeChild(cap); }, 1750);
  }

  /* =====================================================================
     4.9 游戏化：等级 / 经验 / 连击 / 彩纸粒子 / 合成音效
     ===================================================================== */
  var LEVEL_TITLES = ['初识蓝染', '染坊学徒', '见习染匠', '小染匠', '熟练染匠', '蓝染师', '染色名匠', '蓝染大师', '一代宗匠', '蓝染传说'];
  function xpNeed(lv) { return 100 + (lv - 1) * 50; }
  function levelInfo(xp) {
    xp = Math.max(0, Math.floor(+xp || 0));
    var lv = 1, rest = xp, need = xpNeed(1);
    while (rest >= need && lv < 30) { rest -= need; lv++; need = xpNeed(lv); }
    return {
      lv: lv, into: rest, need: need, pct: lv >= 30 ? 1 : Math.min(1, rest / need),
      title: LEVEL_TITLES[Math.min(lv - 1, LEVEL_TITLES.length - 1)],
      nextTitle: LEVEL_TITLES[Math.min(lv, LEVEL_TITLES.length - 1)], total: xp
    };
  }
  function gameSafe() {
    if (!S.game || typeof S.game !== 'object') S.game = { xp: 0, comboBest: 0, dailyBonus: '' };
    if (typeof S.game.xp !== 'number' || !isFinite(S.game.xp) || S.game.xp < 0) S.game.xp = 0;
    S.game.comboBest = +S.game.comboBest || 0;
    S.game.dailyBonus = String(S.game.dailyBonus || '');
    return S.game;
  }

  /* ---- 合成音效（Web Audio，无外部音频文件） ---- */
  var AC = null;
  function ensureAudio() {
    try {
      if (!AC) {
        var Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        AC = new Ctor();
      }
      if (AC.state === 'suspended' && AC.resume) { try { var p = AC.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    } catch (e) { AC = null; }
    return AC;
  }
  function tone(freq, dur, opt) {
    opt = opt || {};
    if (!AC) return;
    try {
      var t0 = AC.currentTime + (opt.at || 0);
      var osc = AC.createOscillator();
      var g = AC.createGain();
      osc.type = opt.type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (opt.to) osc.frequency.exponentialRampToValueAtTime(Math.max(40, opt.to), t0 + dur);
      var vol = opt.vol == null ? 0.05 : opt.vol;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(AC.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.04);
    } catch (e) {}
  }
  function sfx(name, n) {
    if (!sfxOn() || !AC) return;
    try {
      if (name === 'tap') { tone(520, 0.05, { type: 'triangle', vol: 0.025 }); }
      else if (name === 'flip') { tone(440, 0.08, { type: 'sine', vol: 0.045, to: 640 }); }
      else if (name === 'good') { tone(784, 0.09, { type: 'triangle', vol: 0.055 }); tone(1175, 0.16, { type: 'triangle', vol: 0.05, at: 0.07 }); }
      else if (name === 'combo') {
        var base = 784 * Math.pow(1.06, Math.min(8, Math.max(0, (n || 2) - 2)));
        tone(base, 0.08, { type: 'triangle', vol: 0.055 });
        tone(base * 1.5, 0.16, { type: 'triangle', vol: 0.05, at: 0.06 });
        tone(base * 2, 0.2, { type: 'sine', vol: 0.035, at: 0.12 });
      }
      else if (name === 'bad') { tone(196, 0.2, { type: 'sawtooth', vol: 0.045, to: 98 }); }
      else if (name === 'grade') { tone(660, 0.08, { type: 'triangle', vol: 0.05 }); tone(990, 0.14, { type: 'triangle', vol: 0.05, at: 0.06 }); }
      else if (name === 'soft') { tone(330, 0.14, { type: 'sine', vol: 0.035, to: 262 }); }
      else if (name === 'seal') { tone(140, 0.16, { type: 'sine', vol: 0.08, to: 70 }); tone(660, 0.22, { type: 'triangle', vol: 0.055, at: 0.05 }); tone(990, 0.3, { type: 'triangle', vol: 0.045, at: 0.14 }); }
      else if (name === 'levelup') {
        [523, 659, 784, 1047, 1319].forEach(function (f, i) {
          tone(f, 0.26, { type: 'triangle', vol: 0.06, at: i * 0.09 });
          tone(f / 2, 0.3, { type: 'sine', vol: 0.04, at: i * 0.09 });
        });
        tone(1568, 0.5, { type: 'sine', vol: 0.045, at: 0.5 });
      }
      else if (name === 'finish') { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.2, { type: 'triangle', vol: 0.055, at: i * 0.08 }); }); }
    } catch (e) {}
  }

  /* ---- 彩纸 / 粒子画布 ---- */
  var FXC = null, FCX = null, PARTS = [], FX_RAF = 0;
  var FX_COLS = ['#6366F1', '#818CF8', '#A855F7', '#22D3EE', '#FBBF24', '#F59E0B', '#34D399', '#F9A8D4'];
  function fxResize() {
    if (!FXC) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    FXC.width = Math.round(window.innerWidth * dpr);
    FXC.height = Math.round(window.innerHeight * dpr);
    FXC.style.width = window.innerWidth + 'px';
    FXC.style.height = window.innerHeight + 'px';
    if (FCX) FCX.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function fxInit() {
    if (FXC || reduced()) return FXC;
    try {
      FXC = document.createElement('canvas');
      FXC.id = 'fxc';
      FXC.setAttribute('aria-hidden', 'true');
      document.body.appendChild(FXC);
      FCX = FXC.getContext('2d');
      fxResize();
      window.addEventListener('resize', fxResize);
    } catch (e) { FXC = null; FCX = null; }
    return FXC;
  }
  function fxTick() {
    FX_RAF = 0;
    if (!FCX || !FXC) { PARTS.length = 0; return; }
    var w = window.innerWidth, h = window.innerHeight;
    FCX.clearRect(0, 0, w, h);
    for (var i = PARTS.length - 1; i >= 0; i--) {
      var p = PARTS[i];
      p.t += 1 / 60;
      if (p.t >= p.life || p.y > h + 50) { PARTS.splice(i, 1); continue; }
      p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      var k = 1 - p.t / p.life;
      FCX.save();
      FCX.globalAlpha = Math.max(0, Math.min(1, k * 1.6));
      FCX.translate(p.x, p.y);
      FCX.rotate(p.rot);
      FCX.fillStyle = p.col;
      if (p.shape === 'circle') { FCX.beginPath(); FCX.arc(0, 0, p.w * 0.55, 0, 6.283); FCX.fill(); }
      else FCX.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * (0.45 + 0.55 * Math.abs(Math.cos(p.rot * 1.7))));
      FCX.restore();
    }
    if (PARTS.length) FX_RAF = requestAnimationFrame(fxTick);
    else FCX.clearRect(0, 0, w, h);
  }
  function fxSpawn(x, y, n, opt) {
    opt = opt || {};
    var cols = opt.colors || FX_COLS;
    var spread = opt.spread == null ? Math.PI * 2 : opt.spread;
    var base = opt.angle == null ? -Math.PI / 2 : opt.angle;
    for (var i = 0; i < n; i++) {
      if (PARTS.length > 420) break;
      var a = base + (Math.random() - 0.5) * spread;
      var sp = (opt.speed || 7) * (0.45 + Math.random() * 0.85);
      PARTS.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opt.lift || 0),
        g: opt.gravity == null ? 0.22 : opt.gravity, drag: opt.drag || 0.985,
        w: 4 + Math.random() * 6, h: 6 + Math.random() * 8,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.35,
        col: cols[i % cols.length], t: 0, life: (opt.life || 0.95) * (0.7 + Math.random() * 0.6),
        shape: opt.shape || (Math.random() < 0.32 ? 'circle' : 'rect')
      });
    }
    if (!FX_RAF && PARTS.length) FX_RAF = requestAnimationFrame(fxTick);
  }
  function fxBurstAt(x, y, n, opt) {
    if (reduced()) return;
    if (!fxInit()) return;
    fxSpawn(x, y, n || 18, opt || {});
  }
  function fxBurstEl(el, n, opt) {
    if (!el) return;
    var r = el.getBoundingClientRect();
    if (!r.width && !r.height) return;
    fxBurstAt(r.left + r.width / 2, r.top + r.height / 2, n || 18, opt);
  }
  function fxRain(n) {
    if (reduced()) return;
    if (!fxInit()) return;
    var w = window.innerWidth;
    for (var i = 0; i < (n || 90); i++) {
      if (PARTS.length > 420) break;
      PARTS.push({
        x: Math.random() * w, y: -20 - Math.random() * 160,
        vx: (Math.random() - 0.5) * 2.4, vy: 2 + Math.random() * 4.5, g: 0.045, drag: 0.995,
        w: 5 + Math.random() * 7, h: 8 + Math.random() * 10,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3,
        col: FX_COLS[i % FX_COLS.length], t: 0, life: 2.6 + Math.random() * 1.6,
        shape: Math.random() < 0.3 ? 'circle' : 'rect'
      });
    }
    if (!FX_RAF) FX_RAF = requestAnimationFrame(fxTick);
  }
  /* 答对 / 记住的冲击波：扩散光环 + 白核爆闪 + 第二道靛蓝环 */
  function fxImpact(el, kind) {
    if (reduced()) return;
    var r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    var x = r && (r.width || r.height) ? r.left + r.width / 2 : window.innerWidth / 2;
    var y = r && (r.width || r.height) ? r.top + r.height / 2 : window.innerHeight * 0.4;
    var d = document.createElement('div');
    d.className = 'fx-impact ' + (kind || 'ok');
    d.style.left = Math.round(x) + 'px';
    d.style.top = Math.round(y) + 'px';
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<i class="fx-ring"></i><i class="fx-ring r2"></i><b class="fx-burst"></b><span class="fx-hit"></span>';
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 900);
  }
  /* 冲击反馈时让卡片整体「吃一下力」 */
  function punchEl(el) {
    if (!el || reduced()) return;
    el.classList.remove('punch');
    void el.offsetWidth;
    el.classList.add('punch');
    setTimeout(function () { el.classList.remove('punch'); }, 520);
  }
  function fxFlash(kind) {
    if (reduced()) return;
    var d = document.createElement('div');
    d.className = 'fx-flash ' + (kind === 'bad' ? 'bad' : 'ok');
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 560);
  }
  /* 飘字：+XP */
  function xpPop(amount, label, x, y) {
    if (reduced() || !(amount > 0)) return;
    var alive = document.querySelectorAll('.xp-pop');
    if (alive.length > 4) return;
    var d = document.createElement('div');
    d.className = 'xp-pop';
    d.setAttribute('aria-hidden', 'true');
    if (x == null) x = window.innerWidth - 118;
    if (y == null) y = 72;
    y -= alive.length * 30;
    d.style.left = Math.round(x) + 'px';
    d.style.top = Math.round(y) + 'px';
    d.innerHTML = '<b>+' + amount + ' XP</b>' + (label ? '<span>' + h(label) + '</span>' : '');
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 1000);
  }
  /* 升级演出（排队播放，pointer-events:none 不挡操作） */
  var LVL_QUEUE = [], LVL_SHOWING = false;
  function queueLevelUp(info) {
    if (LVL_QUEUE.length > 2) return;
    LVL_QUEUE.push(info);
    if (!LVL_SHOWING) showNextLevel();
  }
  function showNextLevel() {
    if (!LVL_QUEUE.length) { LVL_SHOWING = false; return; }
    LVL_SHOWING = true;
    var info = LVL_QUEUE.shift();
    sfx('levelup');
    if (reduced()) { toast('升级！Lv.' + info.lv + ' · ' + info.title); setTimeout(showNextLevel, 1200); return; }
    fxInit();
    fxRain(100);
    var d = document.createElement('div');
    d.className = 'lvl-overlay';
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML =
      '<div class="lvl-rays"></div>' +
      '<div class="lvl-ring"></div>' +
      '<div class="lvl-box">' +
        '<span class="lvl-kicker">LEVEL UP</span>' +
        '<span class="lvl-big">Lv.<b>' + info.lv + '</b></span>' +
        '<span class="lvl-name">' + h(info.title) + '</span>' +
        '<span class="lvl-sub">新称号解锁 · 继续染下去</span>' +
      '</div>';
    document.body.appendChild(d);
    setTimeout(function () { fxRain(60); }, 420);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2480);
    setTimeout(showNextLevel, 1700);
  }
  /* 发经验：统一入口（落盘 + 更新 HUD + 飘字 + 升级） */
  function grantXP(amount, label, opt) {
    amount = Math.round(+amount || 0);
    if (amount <= 0) return;
    var g = gameSafe();
    var before = levelInfo(g.xp);
    g.xp = Math.min(9999999, g.xp + amount);
    var after = levelInfo(g.xp);
    save();
    xpPop(amount, label || '', opt && opt.x != null ? opt.x : undefined, opt && opt.y != null ? opt.y : undefined);
    refreshLevelUI(true);
    if (after.lv > before.lv) queueLevelUp(after);
  }
  function refreshLevelUI(bump) {
    var info = levelInfo(gameSafe().xp);
    var g = gameSafe();
    $$('.lvlchip').forEach(function (el) {
      el.innerHTML = '<b>Lv.' + info.lv + '</b><i class="lvl-mini"><b style="width:' + Math.round(info.pct * 100) + '%"></b></i>';
      el.setAttribute('aria-label', '等级 ' + info.lv + '，' + info.title + '，经验 ' + info.into + ' / ' + info.need);
      if (bump && !reduced()) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    });
    $$('.lvlcard').forEach(function (el) {
      var q = function (s) { return el.querySelector(s); };
      var n = q('[data-lvl-num]'); if (n) n.textContent = info.lv;
      var t = q('[data-lvl-title]'); if (t) t.textContent = info.title;
      var bar = q('[data-xp-bar]'); if (bar) bar.style.setProperty('--v', info.pct.toFixed(3));
      var txt = q('[data-xp-text]'); if (txt) txt.textContent = info.into + ' / ' + info.need + ' XP';
      var sub = q('[data-xp-sub]');
      if (sub) sub.textContent = info.lv >= 30 ? '已满级 · 蓝染传说' : ('再获得 ' + (info.need - info.into) + ' XP 升到 Lv.' + (info.lv + 1) + ' · ' + info.nextTitle);
      var cb = q('[data-combo-best]'); if (cb) cb.textContent = '×' + (+g.comboBest || 0);
      if (bump && !reduced()) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    });
  }
  function levelCardHTML() {
    var g = gameSafe();
    var info = levelInfo(g.xp);
    return '<section class="blk lvlcard tilt" aria-label="染匠等级">' +
      '<div class="lvl-in">' +
        '<div class="lvl-orb"><span>Lv</span><b data-lvl-num>' + info.lv + '</b></div>' +
        '<div class="lvl-main">' +
          '<div class="lvl-h"><b class="lvl-title" data-lvl-title>' + h(info.title) + '</b>' +
            '<span class="lvl-xp" data-xp-text>' + info.into + ' / ' + info.need + ' XP</span></div>' +
          '<div class="xpbar"><i data-xp-bar style="--v:' + info.pct.toFixed(3) + '"></i></div>' +
          '<div class="lvl-sub" data-xp-sub>' + (info.lv >= 30 ? '已满级 · 蓝染传说' : ('再获得 ' + (info.need - info.into) + ' XP 升到 Lv.' + (info.lv + 1) + ' · ' + h(info.nextTitle))) + '</div>' +
        '</div>' +
        '<div class="lvl-combo"><span>最高连击</span><b data-combo-best>×' + (+g.comboBest || 0) + '</b></div>' +
      '</div>' +
    '</section>';
  }

  /* =====================================================================
     8 · 路由与骨架
     ===================================================================== */
  var CUR = null;
  var kanaTab = 'seion';
  var wordFilter = 'all';
  var wordQuery = '';
  var gramQuery = '';
  var openItem = null;
  var secId = 'particles';
  var REVIEW = null;
  var QUIZ = null;
  var quizDiff = 'easy';
  var IMPORT_RESULT = null;
  var JUST = null;          /* 刚染的课：{n, from} */
  var FOCUS_AFTER = null;
  var NEXT_SWAP = null;     /* 页内内容切换：{tag, dir}，由 setView 消费，给 .pg 挂 .swap 让骨架静止、内容做过渡 */
  var SAME_VIEW = false;    /* 同页原地重绘（答题判定 / 翻到下一张闪卡）：不重播整页入场，避免模糊遮住反馈动效 */

  function go(hash) {
    if (location.hash === hash) router();
    else location.hash = hash;
  }
  function swapMark(tag, dir) { NEXT_SWAP = { tag: tag, dir: dir || 0 }; }
  function bumpEl(el) {
    if (!el || reduced()) return;
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  }
  /* ---- 页内丝滑切换（v2.5）：优先用 View Transition 让「旧内容柔和退场 + 新内容跟进」，
     不支持 / 减弱动效时同步执行，退回 9.15 的轻量 CSS 过渡。fn 在两条路径下都恰好执行一次 ---- */
  var VT_RUN = false, VT_TIMER = null;
  function vtSwap(fn, dir, after) {
    var root = document.documentElement;
    function run() { fn(); if (after) after(); }
    if (reduced() || typeof document.startViewTransition !== 'function' || VT_RUN) { run(); return false; }
    VT_RUN = true;
    var dirCls = dir ? (dir > 0 ? 'vt-fwd' : 'vt-back') : '';
    root.classList.add('vt-run');
    if (dirCls) root.classList.add(dirCls);
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      VT_RUN = false;
      clearTimeout(VT_TIMER);
      /* 标记本次页内切换已演完：去掉 vt-run 后 9.15 的降级动画不再补播一次 */
      var pgEl = document.querySelector('#view .pg.swap');
      if (pgEl) pgEl.classList.add('vt-done');
      var gEl = document.querySelector('#gres.swap,#gres.swap-fast');
      if (gEl) gEl.classList.add('vt-done');
      root.classList.remove('vt-run');
      root.classList.remove('vt-fwd', 'vt-back');
    }
    VT_TIMER = setTimeout(finish, 1400);
    try {
      var vt = document.startViewTransition(run);
      vt.finished.then(finish, finish);
    } catch (e) { finish(); run(); return false; }
    return true;
  }
  function setView(html) {
    if (TILT_CUR) { TILT_CUR.style.transform = ''; TILT_CUR = null; }
    var sw = NEXT_SWAP; NEXT_SWAP = null;
    if (sw && typeof html === 'string') {
      /* 页内切换（tab / 筛选 / 附录分类）：页面骨架原地保留，只让内容区沿方向滑入 */
      html = html.replace(/^<div class="pg([^"]*)"/, function (_, cls) {
        return '<div class="pg' + cls + ' swap" data-swap="' + sw.tag + '"' + (sw.dir ? ' data-swapdir="' + (sw.dir > 0 ? 'fwd' : 'back') + '"' : '');
      });
    }
    $('#view').innerHTML = html;
    if (SAME_VIEW) {
      SAME_VIEW = false;
      var samePg = document.querySelector('#view .pg');
      if (samePg) samePg.classList.add('same');
    }
    if (FOCUS_AFTER) {
      var sel = FOCUS_AFTER; FOCUS_AFTER = null;
      var el = document.querySelector(sel);
      if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
    }
  }
  function focusHeading() {
    var el = document.querySelector('#view [data-focus]') || document.querySelector('#view h1');
    if (!el) return;
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  }
  function metaOf(cur) {
    switch (cur.name) {
      case 'kana': return { nav: 'kana', title: '五十音', pre: null };
      case 'lessons': return { nav: 'lessons', title: '课程 · 24 课', pre: null };
      case 'lesson': {
        var l = LESSON_MAP[parseInt(cur.arg, 10)];
        return { nav: 'lessons', title: '第 ' + cur.arg + ' 课', pre: { label: '课程', href: '#/lessons' } };
      }
      case 'words':
        if (cur.arg === 'review') return { nav: 'words', title: '闪卡', pre: { label: '单词复习', href: '#/words' } };
        return { nav: 'words', title: '单词复习', pre: null };
      case 'grammar': return { nav: 'grammar', title: '语法速查', pre: null };
      case 'quiz':
        if (cur.arg === 'session') {
          var qTitle = '答题';
          if (QUIZ) {
            qTitle = QUIZ_TYPE_NAME[QUIZ.type] || '答题';
            if (QUIZ.type === 'word' || QUIZ.type === 'mean') qTitle += ' · ' + (WORD_DIFF_NAME[QUIZ.diff] || '简单');
            else if (QUIZ.type === 'lesson' && QUIZ.lessonN) qTitle = '第 ' + QUIZ.lessonN + ' 课单词测试';
          }
          return { nav: 'quiz', title: qTitle, pre: { label: '测验', href: '#/quiz' } };
        }
        return { nav: 'quiz', title: '测验', pre: null };
      case 'extras': return { nav: 'extras', title: '附录表', pre: null };
      case 'data': return { nav: 'data', title: '导入导出', pre: null };
      default: return { nav: 'home', title: '概览', pre: null };
    }
  }
  function streakLabel(si) { return si.state === 'active' ? '连续' : (si.state === 'pending' ? '待续' : '连击'); }

  var NAV_IND = { y: null };
  function paintNav(meta) {
    var due = dueWords().length;
    var nav = $('#nav');
    if (!nav) return;
    var idx = navIndex(meta.nav);
    /* 先按现有行高算目标位置：把起始位置写进标签，插进 DOM 后再切到目标，过渡才从旧项出发 */
    var sample = nav.querySelector('.nv');
    var padTop = parseFloat(getComputedStyle(nav).paddingTop) || 0;
    var itemH = sample && sample.offsetHeight ? sample.offsetHeight : 42;
    var y = Math.round(padTop + Math.max(0, idx) * itemH);
    var prev = NAV_IND.y;
    var glide = !!sample && prev != null && Math.abs(prev - y) > 1 && !reduced();
    var y0 = glide ? prev : y;
    nav.innerHTML = '<span class="nv-ind" aria-hidden="true" style="height:' + itemH + 'px;transform:translate3d(0,' + y0 + 'px,0)"><i></i></span>' + NAV.map(function (n) {
      var on = meta.nav === n.id;
      var badge = (n.id === 'words' && due) ? '<span class="nv-b">' + due + '</span>' : '';
      return '<a class="nv' + (on ? ' on' : '') + '" href="' + n.href + '"' + (on ? ' aria-current="page"' : '') +
        ' title="' + h(n.name) + '" aria-label="' + h(n.name) + '">' +
        '<span class="nv-ico">' + icon(n.icon) + '</span>' +
        '<span class="nv-l">' + h(n.name) + '</span>' + badge + '</a>';
    }).join('');
    var ind = nav.querySelector('.nv-ind');
    var act = nav.querySelector('.nv.on');
    if (!ind || !act) return;
    if (!sample) {
      /* 首次绘制：按真实尺寸直接摆好，不做滑动 */
      var nr0 = nav.getBoundingClientRect(), ar0 = act.getBoundingClientRect();
      if (ar0.height) {
        y = Math.round(ar0.top - nr0.top);
        ind.style.height = Math.round(ar0.height) + 'px';
        ind.style.transform = 'translate3d(0,' + y + 'px,0)';
      }
      NAV_IND.y = y;
      return;
    }
    if (glide) {
      void ind.offsetWidth;
      ind.classList.add('moving');
      ind.style.transform = 'translate3d(0,' + y + 'px,0)';
      setTimeout(function () { ind.classList.remove('moving'); }, 680);
      /* 选择光带：从旧位置拖到新位置并渐隐，强化侧栏切换的位移感 */
      var trail = document.createElement('span');
      trail.className = 'nv-trail';
      trail.setAttribute('aria-hidden', 'true');
      trail.style.height = itemH + 'px';
      trail.style.setProperty('--y0', y0 + 'px');
      trail.style.setProperty('--y1', y + 'px');
      ind.parentNode.insertBefore(trail, ind);
      setTimeout(function () { if (trail.parentNode) trail.parentNode.removeChild(trail); }, 720);
    }
    NAV_IND.y = y;
  }
  function navIndex(id) {
    for (var i = 0; i < NAV.length; i++) if (NAV[i].id === id) return i;
    return -1;
  }
  /* 页面切换：方向感（从上/往下点菜单）+ 墨染晕开 + 光带扫过 */
  var WASH_T = null;
  function pageEnterFx(dir) {
    var pgEl = document.querySelector('#view .pg');
    if (pgEl) {
      if (dir < 0) pgEl.setAttribute('data-enter', 'up');
      else pgEl.removeAttribute('data-enter');
    }
    if (reduced()) return;
    var view = document.querySelector('.view');
    if (!view) return;
    var old = view.querySelector('.pg-wash');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var wash = document.createElement('div');
    wash.className = 'pg-wash';
    wash.setAttribute('aria-hidden', 'true');
    var item = document.querySelector('#nav .nv.on') || document.querySelector('#tabbar .tb-item.on');
    var x = 60, y = 60;
    if (item) {
      var r = item.getBoundingClientRect();
      if (r.width && r.height) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
    }
    wash.innerHTML = '<i style="--x:' + Math.round(x) + 'px;--y:' + Math.round(y) + 'px"></i><b></b>';
    view.appendChild(wash);
    clearTimeout(WASH_T);
    WASH_T = setTimeout(function () { if (wash.parentNode) wash.parentNode.removeChild(wash); }, 780);
  }
  function paintFoot() {
    var si = streakInfo();
    var done = Object.keys(S.learned).length;
    var lv = levelInfo(gameSafe().xp);
    var el = $('#sidefoot');
    if (!el) return;
    el.innerHTML =
      '<p class="sf-r sf-lv"><span class="sf-t">染匠</span><b>Lv.' + lv.lv + '</b><span class="sf-t">· ' + h(lv.title) + '</span></p>' +
      '<p class="sf-r"><span class="bubble ' + si.state + '"></span><span class="sf-t">连击</span><b>' + si.current + '</b><span class="sf-t">天</span></p>' +
      '<p class="sf-r"><span class="sf-t">已染</span><b>' + done + ' / ' + LESSONS.length + '</b></p>' +
      '<div class="pbar"><i style="--v:' + (done / LESSONS.length).toFixed(3) + '"></i></div>';
  }
  function paintTop(meta) {
    var due = dueWords().length;
    var si = streakInfo();
    var lv = levelInfo(gameSafe().xp);
    var crumb = '<a class="tb-brand" href="#/home" aria-label="蓝染日课">あ</a>' +
      (meta.pre ? '<a href="' + meta.pre.href + '">' + h(meta.pre.label) + '</a><span class="cr-sep" aria-hidden="true">›</span>' : '') +
      '<b>' + h(meta.title) + '</b>';
    $('#crumb').innerHTML = crumb;
    var night = S.theme === 'night';
    $('#topright').innerHTML =
      '<a class="lvlchip" href="#/home" aria-label="等级 ' + lv.lv + '，' + h(lv.title) + '，经验 ' + lv.into + ' / ' + lv.need + '" title="' + h('Lv.' + lv.lv + ' · ' + lv.title + ' · ' + lv.into + ' / ' + lv.need + ' XP') + '">' +
        '<b>Lv.' + lv.lv + '</b><i class="lvl-mini"><b style="width:' + Math.round(lv.pct * 100) + '%"></b></i></a>' +
      '<button type="button" class="icbtn themebtn" data-act="toggle-theme" aria-label="' +
        (night ? '切换到日染主题' : '切换到夜染主题') + '" title="' + (night ? '切换到日染主题' : '切换到夜染主题') + '">' +
        icon(night ? 'sun' : 'moon') + '</button>' +
      '<button type="button" class="duechip' + (due ? ' has' : '') + '" data-act="due-chip" aria-label="' +
        (due ? '待复习 ' + due + ' 个单词，点击开始复习' : '暂无待复习的单词') + '">' +
        (due ? '待复习 <b>' + due + '</b>' : '暂无待复习') + '</button>' +
      '<button type="button" class="streakchip' + (si.state === 'broken' ? ' is-broken' : '') + '" data-act="streak-chip" aria-label="' +
        (si.state === 'active' ? '连续 ' + si.current + ' 天' : (si.state === 'pending' ? '待续 ' + si.current + ' 天' : '连击已断')) + '">' +
        '<span class="bubble ' + si.state + '" id="topbubble"></span>' +
        '<span class="sc-t">' + streakLabel(si) + '</span><b>' + si.current + '</b><span>天</span>' +
      '</button>';
  }
  function paintTabs(meta) {
    var due = dueWords().length;
    var el = $('#tabbar');
    if (!el) return;
    var activeTab = (meta.nav === 'home' || meta.nav === 'lessons' || meta.nav === 'words' || meta.nav === 'quiz') ? meta.nav : 'more';
    el.innerHTML = TABS.map(function (t) {
      var inner = '<span class="tb-ico">' + icon(t.icon) + (t.id === 'words' && due ? '<span class="tb-badge">' + due + '</span>' : '') + '</span>' +
        '<span class="tb-l">' + h(t.label) + '</span>';
      if (t.id === 'more') {
        return '<button type="button" class="tb-item only-more' + (activeTab === 'more' ? ' on' : '') + '" data-act="open-more" aria-haspopup="dialog" aria-expanded="false">' + inner + '</button>';
      }
      return '<a class="tb-item' + (activeTab === t.id ? ' on' : '') + '" href="' + t.href + '"' + (activeTab === t.id ? ' aria-current="page"' : '') + '>' + inner + '</a>';
    }).join('');
  }
  function paintChrome() {
    if (!CUR) return;
    var meta = metaOf(CUR);
    paintNav(meta);
    paintFoot();
    paintTop(meta);
    paintTabs(meta);
  }
  function routeLive(name, arg) {
    if (name === 'home') {
      var p = dailyPlan();
      return p.allDone ? '概览，今日日课 3 项已完成' : '概览，今日 ' + p.count + ' 项，已完成 ' + p.doneCount + ' 项';
    }
    if (name === 'lesson') {
      var l = LESSON_MAP[parseInt(arg, 10)];
      if (!l) return '第 ' + arg + ' 课';
      return '第 ' + l.n + ' 课，' + l.theme + '，' + l.grammar.length + ' 个语法点，' + lessonDye(l.n).g + ' 个已读';
    }
    var meta = metaOf({ name: name, arg: arg });
    return meta.title;
  }
  function teardownReview() {
    if (!REVIEW) return;
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); clearSpk(); } catch (e) {}
    var n = REVIEW.idx, m = REVIEW.queue.length - REVIEW.idx;
    if (n > 0) toast(m > 0 ? ('已保存 ' + n + ' 张，还剩 ' + m + ' 张下次继续') : ('已保存 ' + n + ' 张'));
    REVIEW = null;
  }
  function teardownQuiz() {
    if (!QUIZ) return;
    if (!QUIZ.done) {
      var n = QUIZ.idx + (QUIZ.picked !== null ? 1 : 0);
      if (n > 0) toast('已作答 ' + n + ' 题，进度已保存');
    }
    QUIZ = null;
  }

  var ROUTES = { home: 1, kana: 1, lessons: 1, lesson: 1, words: 1, grammar: 1, quiz: 1, extras: 1, data: 1 };
  function router() {
    NEXT_SWAP = null;
    var raw = String(location.hash || '').replace(/^#\/?/, '');
    var parts = raw.split('/');
    var name = parts[0] || 'home';
    var arg = parts[1] || '';
    if (!ROUTES[name]) { name = 'home'; arg = ''; }
    if (name === 'words' && arg !== 'review') arg = '';
    if (name === 'quiz' && arg !== 'session') arg = '';
    if (name === 'lessons') arg = /^[1-6]$/.test(arg) ? arg : '';
    if (name === 'extras') arg = (window.EXTRAS || []).some(function (s) { return s.id === arg; }) ? arg : '';

    if (name === 'lesson') {
      var ln = parseInt(arg, 10);
      if (!(ln >= 1 && ln <= LESSONS.length) || !LESSON_MAP[ln]) { toast('没有这一课'); go('#/lessons'); return; }
      arg = ln;
    }
    if (name === 'quiz' && arg === 'session' && !QUIZ) { go('#/quiz'); return; }
    if (name === 'words' && arg === 'review' && !REVIEW) { go('#/words'); return; }

    if (REVIEW && !(name === 'words' && arg === 'review')) teardownReview();
    if (QUIZ && !(name === 'quiz' && arg === 'session')) teardownQuiz();
    if (DRAWER_OPEN) closeDrawer(true);
    if (DIALOG) closeDialog(true);

    var prevNavId = CUR ? metaOf(CUR).nav : null;
    CUR = { name: name, arg: arg };
    disconnectGrammar();

    switch (name) {
      case 'home': renderHome(); break;
      case 'kana': renderKana(); break;
      case 'lessons': renderLessons(arg); break;
      case 'lesson': renderLesson(arg); break;
      case 'words': if (arg === 'review') renderReview(); else renderWords(); break;
      case 'grammar': renderGrammar(); break;
      case 'quiz': if (arg === 'session') renderQuizSession(); else renderQuizEntry(); break;
      case 'extras': renderExtras(arg); break;
      case 'data': renderData(); break;
    }
    window.scrollTo(0, 0);
    if (name === 'lessons' && arg) {
      var target = document.querySelector('.unit[data-unit="' + arg + '"]');
      if (target) {
        var ty = target.getBoundingClientRect().top + (window.pageYOffset || 0) - 84;
        try { window.scrollTo({ top: Math.max(0, ty), behavior: reduced() ? 'auto' : 'smooth' }); }
        catch (e) { window.scrollTo(0, Math.max(0, ty)); }
      }
    }
    paintChrome();
    var newNavId = metaOf(CUR).nav;
    var navDir = 0;
    if (prevNavId && prevNavId !== newNavId) {
      var ai = navIndex(prevNavId), bi = navIndex(newNavId);
      if (ai >= 0 && bi >= 0) navDir = bi > ai ? 1 : -1;
    }
    pageEnterFx(navDir);
    focusHeading();
    live(routeLive(name, arg));
  }

  /* ---- 底部「更多」抽屉 ---- */
  var DRAWER_OPEN = false, DRAWER_PREV = null;
  function buildDrawer() {
    var d = $('#drawer');
    if (!d) return;
    d.innerHTML =
      '<div class="drawer-mask" data-act="close-more"></div>' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-t">' +
        '<h2 class="sheet-t" id="sheet-t">更多</h2>' +
        MORE_ITEMS.map(function (m) {
          return '<a class="sheetc" href="' + m.href + '">' + icon(m.icon) + '<span>' + h(m.name) + '</span></a>';
        }).join('') +
        '<button type="button" class="sheet-close" data-act="close-more">' + icon('close') + '<span>关闭</span></button>' +
      '</div>';
  }
  function openDrawer() {
    var d = $('#drawer');
    if (!d || DRAWER_OPEN) return;
    DRAWER_PREV = document.querySelector('[data-act="open-more"]') || document.activeElement;
    d.hidden = false;
    DRAWER_OPEN = true;
    requestAnimationFrame(function () { d.classList.add('show'); });
    document.body.classList.add('no-scroll');
    var first = d.querySelector('.sheetc');
    if (first) first.focus();
    var btn = document.querySelector('[data-act="open-more"]');
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }
  function closeDrawer(silent) {
    var d = $('#drawer');
    if (!d || !DRAWER_OPEN) return;
    d.classList.remove('show');
    DRAWER_OPEN = false;
    document.body.classList.remove('no-scroll');
    var prev = DRAWER_PREV;
    DRAWER_PREV = null;
    setTimeout(function () { if (!DRAWER_OPEN) d.hidden = true; }, 220);
    var btn = document.querySelector('[data-act="open-more"]');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (!silent && prev && prev.focus && document.contains(prev)) {
      try { prev.focus({ preventScroll: true }); } catch (e) { prev.focus(); }
    }
  }
  function trapTab(container, e) {
    var items = Array.prototype.slice.call(container.querySelectorAll('a[href],button:not([disabled]),input,textarea,select,[tabindex]:not([tabindex="-1"])'))
      .filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* =====================================================================
     9 · 视图
     ===================================================================== */

  /* ---------- 9.1 概览 ---------- */
  function weekChart() {
    var today = new Date();
    var cols = [];
    var vals = [];
    for (var i = 6; i >= 0; i--) {
      var d = addDays(today, -i);
      cols.push(d);
      vals.push(dayCount(dayKey(d)));
    }
    var max = Math.max.apply(null, vals.concat([1]));
    var tk = dayKey(today);
    var html = '<div class="week">';
    cols.forEach(function (d, i) {
      var c = vals[i];
      var isT = dayKey(d) === tk;
      var hgt = c ? Math.max(6, Math.round(c / max * 88)) : 3;
      var label = (d.getMonth() + 1) + '月' + d.getDate() + '日 · ' + c + ' 次';
      html += '<div class="wk-col' + (isT ? ' today' : '') + '" style="--i:' + i + '" title="' + h(label) + '" aria-label="' + h(label) + '">' +
        '<span class="wk-cnt">' + (c || '') + '</span>' +
        '<span class="wk-bar" style="height:' + hgt + 'px"></span>' +
        '<span class="wk-lbl">' + (isT ? '今天' : (d.getMonth() + 1) + '/' + d.getDate()) + '</span>' +
        '</div>';
    });
    return html + '</div>';
  }
  function dyeCal() {
    return '<div class="dyecal">' + LESSONS.map(function (l) {
      var g = lessonDye(l.n);
      var done = !!S.learned[l.n];
      var ratio = done ? 1 : (g.g / Math.max(1, l.grammar.length));
      var pct = Math.round(ratio * 100);
      var state = done ? '已染' : (pct > 0 ? '染到 ' + g.g + '/' + g.gn : '未染');
      var cls = 'dye' + (done ? ' done' : '') + (pct > 0 ? ' part' : '') + (ratio >= 0.5 ? ' half' : '');
      var style = '--p:' + ratio.toFixed(2) + ';--i:' + (l.n - 1);
      if (JUST && JUST.n === l.n) { cls += ' dye-in'; style += ';--p0:' + (+JUST.from || 0).toFixed(2); }
      var tip = '第 ' + l.n + ' 课 ' + l.theme + ' · ' + state;
      return '<a class="' + cls + '" href="#/lesson/' + l.n + '" style="' + style + '" data-tip="' + h('第 ' + l.n + ' 课 · ' + l.theme + ' · ' + state) + '"' +
        ' title="' + h(tip) + '" aria-label="' + h(tip + '，' + pct + '%') + '">' +
        '<span class="dye-fill"></span><span class="dye-n">' + pad2(l.n) + '</span></a>';
    }).join('') + '</div>';
  }
  function taskRow(it) {
    if (it.disabled) {
      return '<div class="task task-off"><span class="tick tick-off"></span>' +
        '<span class="task-t"><b>' + h(it.name) + '</b><i>' + h(it.detail) + '</i></span></div>';
    }
    var st = it.done ? 'done' : (it.mid ? 'mid' : 'todo');
    var xpMap = { cards: '+10 XP/词', lesson: '+40 XP', quiz: '+10 XP/题' };
    var xpTag = xpMap[it.key] ? '<span class="task-xp">' + xpMap[it.key] + '</span>' : '';
    var inner = '<span class="tick tick-' + st + '"></span>' +
      '<span class="task-t"><b>' + h(it.name) + '</b><i>' + h(it.detail) + '</i></span>' + xpTag +
      '<span class="task-go" aria-hidden="true">' + icon('arrowRight') + '</span>';
    if (it.key === 'cards') return '<button type="button" class="task ' + st + '" data-act="start-review">' + inner + '</button>';
    return '<a class="task ' + st + '" href="' + it.href + '">' + inner + '</a>';
  }
  function heroLive(plan) {
    var si = plan.si;
    var note;
    if (si.state === 'active') note = '今天已浸，连击续上了';
    else if (si.state === 'pending') note = '今天还没浸。连击 ' + si.current + ' 天在等你。';
    else if (si.cold > 0) note = '染缸凉了 ' + si.cold + ' 天，重新起火只要一张卡。';
    else note = '今天还没浸。';
    var cta = '';
    if (plan.cta) {
      cta = plan.cta.kind === 'review'
        ? '<button type="button" class="btn accent cta" data-act="start-review">' + h(plan.cta.label) + '</button>'
        : '<a class="btn accent cta" href="' + plan.cta.href + '">' + h(plan.cta.label) + '</a>';
    }
    return '<section class="hero hero-live">' +
      '<div class="hero-h"><span class="eyebrow">今日日课</span>' +
      '<span class="hero-meta">' + plan.count + ' 项 · 约 ' + plan.minutes + ' 分钟</span></div>' +
      '<div class="tasks">' + plan.items.map(taskRow).join('') + '</div>' +
      '<div class="hero-foot">' + cta + '<p class="hero-note' + (si.pending ? ' warn' : '') + '">' + h(note) + '</p></div>' +
      '<div class="hero-maro">' + maro('ganba', 48) + '</div>' +
      '</section>';
  }
  function heroDone(plan) {
    return '<section class="hero hero-done">' +
      '<div class="hero-h"><span class="eyebrow">今日日课</span>' +
      '<span class="hero-meta">' + plan.count + ' 项 · 已完成</span></div>' +
      '<div class="hero-done-msg">' + CHECK_SVG + '<span>今日已染</span></div>' +
      '<p class="hero-done-sub">明天有 ' + dueSoon() + ' 个词到期，颜色已经配好。</p>' +
      '<div class="hero-done-acts">' +
        '<button type="button" class="btn ghost" data-act="quiz-start" data-type="word">多染一层 · 再来一组测验</button>' +
        '<a class="btn quiet" href="#/grammar">随便翻翻语法</a>' +
      '</div>' +
      seal('了', 'seal-lg seal--drop') +
      '<div class="hero-maro">' + maro('done', 48) + '</div>' +
      '</section>';
  }
  function heroCold() {
    return '<section class="hero hero-cold">' +
      '<div class="hero-h"><span class="eyebrow">从这里开始</span></div>' +
      '<h2 class="hero-title">从第 1 课开始，三步就能开口说一句日语。</h2>' +
      '<ol class="cold-steps">' +
        '<li><span class="step-n">①</span><span>读 3 个语法点 · 约 2 分钟</span></li>' +
        '<li><span class="step-n">②</span><span>看 10 个单词 · 约 1 分钟</span></li>' +
        '<li><span class="step-n">③</span><span>做一组 10 题小测 · 约 3 分钟</span></li>' +
      '</ol>' +
      '<p class="cold-xp"><b>研习有奖</b>：记住一张卡 +10 XP · 读完一课 +40 · 答对一题 +10（连击再加成）· 日课全清 +50，升级解锁染匠称号。</p>' +
      '<div class="hero-acts">' +
        '<a class="btn accent" href="#/lesson/1">开始第 1 课</a>' +
        '<a class="btn ghost" href="#/kana">先翻翻五十音</a>' +
      '</div>' +
      '<div class="hero-maro">' + maro('expect', 48) + '</div>' +
      '</section>';
  }
  function renderHome() {
    var cold = isColdStart();
    var plan = dailyPlan();
    var si = plan.si;
    var learnedN = Object.keys(S.learned).length;
    var mastered = masteredCount(S);
    var gReadN = Object.keys(S.gRead).length;
    var hour = new Date().getHours();
    var greet = (hour >= 5 && hour < 11) ? 'おはようございます' : ((hour >= 11 && hour < 18) ? 'こんにちは' : 'こんばんは');
    var now = new Date();
    var dateLine = '<span class="mono">' + now.getFullYear() + '·' + pad2(now.getMonth() + 1) + '·' + pad2(now.getDate()) + '</span> 星期' + '日一二三四五六'[now.getDay()];
    var sub;
    if (cold) sub = '今日一浸，日后再看。';
    else if (plan.allDone) sub = '今日已染。明天有 ' + dueSoon() + ' 个词到期，颜色已经配好。';
    else if (plan.goal > 0 && S.daily.cards < plan.goal) {
      var left = plan.goal - S.daily.cards;
      sub = '今天也染一层。还剩 ' + left + ' 个词，约 ' + Math.max(1, Math.round(left * 10 / 60)) + ' 分钟。';
    } else sub = '没有要复习的词，正好往下走一课。';

    var hero = cold ? heroCold() : (plan.allDone ? heroDone(plan) : heroLive(plan));
    var next = plan.next;
    var nextHref = next.done ? '#/quiz' : '#/lesson/' + next.n;
    var nextTxt = next.done ? '24 课都染过了 · 去测验里复习一遍' : ('第 ' + next.n + ' 课 · ' + next.theme);

    setView('<div class="pg pg-home">' +
      '<p class="eyebrow">' + dateLine + '</p>' +
      '<h1 class="h1 h1-jp" data-focus>' + greet + '</h1>' +
      '<p class="sub">' + h(sub) + '</p>' +
      hero +
      levelCardHTML() +
      '<section class="blk">' +
        '<div class="blk-h"><h2 class="h2">染历 · 24 课</h2><span class="blk-meta">已染 ' + learnedN + ' / ' + LESSONS.length + '</span></div>' +
        dyeCal() +
        (cold ? '<p class="hint" style="margin-top:12px">24 块布等着下缸，第一块只用 6 分钟。</p>' : '') +
      '</section>' +
      '<section class="blk">' +
        '<div class="rowstats">' +
          '<div class="rs"><span class="rs-n" data-cnt="' + si.current + '">' + si.current + '</span><span class="rs-l">' + (si.pending ? '连击 · 待续' : '连击 · 天') + '</span></div>' +
          '<div class="rs"><span class="rs-n" data-cnt="' + mastered + '">' + mastered + '</span><span class="rs-l">掌握单词</span></div>' +
          '<div class="rs"><span class="rs-n" data-cnt="' + gReadN + '">' + gReadN + '<i class="rs-s">/ ' + TOTAL_GRAMMAR + '</i></span><span class="rs-l">已读语法</span></div>' +
        '</div>' +
      '</section>' +
      '<section class="blk two">' +
        '<div class="blk-week"><h2 class="h3">最近 7 天</h2>' + weekChart() +
          (cold ? '<p class="hint" style="margin-top:8px">今天学完第一张卡，这里就会长出一根柱</p>' : '') +
        '</div>' +
        '<div class="blk-next"><h2 class="h3">接着走</h2>' +
          '<a class="nextlink" href="' + nextHref + '"><span class="nl-t">' + h(nextTxt) + '</span>' + icon('arrowRight') + '</a>' +
        '</div>' +
      '</section>' +
      '<section class="blk">' +
        '<h2 class="h3">模块入口</h2>' +
        '<div class="quick">' +
          '<a class="qcard" style="--i:0" href="#/kana">' + icon('kana') + '<b>五十音</b><span>清音・浊音・拗音点读与测验</span></a>' +
          '<a class="qcard" style="--i:1" href="#/lessons">' + icon('lessons') + '<b>24 课课程</b><span>语法点 + 单词表 + 原文录入</span></a>' +
          '<a class="qcard" style="--i:2" href="#/grammar">' + icon('grammar') + '<b>语法速查</b><span>全部 72 个语法点按课索引</span></a>' +
          '<a class="qcard" style="--i:3" href="#/extras">' + icon('extras') + '<b>附录表</b><span>助词 / 变形 / 敬简 / 数量词 / 寒暄语</span></a>' +
        '</div>' +
      '</section>' +
      '</div>');
    JUST = null;
    countUpNumbers();
    /* 今日日课全部完成：每天一次的全清奖励（+50 XP + 彩纸雨） */
    if (!cold && plan.allDone && gameSafe().dailyBonus !== dayKey()) {
      gameSafe().dailyBonus = dayKey();
      grantXP(50, '今日日课全清');
      sfx('finish');
      fxRain(70);
      setTimeout(function () {
        var orb = document.querySelector('.lvl-orb');
        if (orb) fxBurstEl(orb, 26);
      }, 360);
    }
  }
  /* 染况三数滚动计数（仅首页进入时一次） */
  function countUpNumbers() {
    if (reduced()) return;
    $$('.rs-n[data-cnt]').forEach(function (el) {
      var target = parseInt(el.getAttribute('data-cnt'), 10) || 0;
      if (!target) return;
      var sufEl = el.querySelector('.rs-s');
      var suffix = sufEl ? sufEl.outerHTML : '';
      var t0 = performance.now(), dur = 680;
      function step(t) {
        var p = Math.min(1, (t - t0) / dur);
        var e = 1 - Math.pow(1 - p, 3);
        el.innerHTML = Math.round(target * e) + suffix;
        if (p < 1) requestAnimationFrame(step);
      }
      el.innerHTML = '0' + suffix;
      requestAnimationFrame(step);
    });
  }

  /* ---------- 9.2 五十音 ---------- */
  function renderKana() {
    rollDay();
    var tabs = KTABS();
    if (!tabs.length) {
      setView('<div class="pg"><h1 class="h1" data-focus>五十音</h1><div class="empty">' + maro('expect', 72) +
        '<p>五十音数据没有加载出来，刷新试试</p></div></div>');
      return;
    }
    var tab = tabs.filter(function (t) { return t.id === kanaTab; })[0] || tabs[0];
    if (tab.id !== kanaTab) kanaTab = tab.id;
    var cells = [];
    tab.rows.forEach(function (r) { r.cells.forEach(function (c) { if (c.k) cells.push(c); }); });
    var masteredTab = cells.filter(function (c) { return isKanaMastered(c.k); }).length;
    var allCells = allKana();
    var masteredAll = allCells.filter(function (c) { return isKanaMastered(c.k); }).length;
    var ratio = cells.length ? masteredTab / cells.length : 0;

    var rows = tab.rows.map(function (r, ri) {
      var ci = 0;
      var cs = r.cells.map(function (c) {
        if (!c.k) return '<span class="kcell off" aria-hidden="true"></span>';
        var rec = kanaRec(c.k);
        var ok = !!(rec && (+rec.right || 0) >= 2);
        var extra = ok ? '，已掌握' : ((rec && (+rec.right || 0) === 1) ? '，已答对 1 次' : '');
        return '<button type="button" class="kcell' + (ok ? ' ok' : '') + '" style="--i:' + (ri * 5 + ci++) + '" data-act="kana-say" data-k="' + h(c.k) + '"' +
          ' aria-label="' + h(c.k + '，罗马音 ' + c.r + extra) + '" title="点击朗读">' +
          '<span class="kcell-k">' + h(c.k) + '</span>' +
          '<span class="kcell-r">' + h(c.r) + '</span>' +
          '<span class="kcell-c" aria-hidden="true">' + CHECK_SVG + '</span>' +
          '</button>';
      }).join('');
      return '<div class="krow" style="--ri:' + ri + '"><span class="krow-l">' + h(r.label) + '</span>' +
        '<div class="kcells" style="--cols:' + Math.max(1, r.cells.length) + '">' + cs + '</div></div>';
    }).join('');

    setView('<div class="pg pg-kana">' +
      '<h1 class="h1" data-focus>五十音</h1>' +
      '<p class="sub">点格子听发音，认识的字会染上靛蓝。复习顺序：清音 → 浊音・半浊音 → 拗音。</p>' +
      '<div class="kbar">' +
        '<div class="ktabs" role="tablist" aria-label="五十音分类">' +
          tabs.map(function (t) {
            var on = t.id === tab.id;
            return '<button type="button" class="tab" role="tab" id="kt-' + t.id + '" data-act="kana-tab" data-tab="' + t.id + '"' +
              ' aria-selected="' + on + '" aria-controls="kpanel" tabindex="' + (on ? '0' : '-1') + '">' + h(t.name) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="kprog"><span>已染 ' + masteredTab + ' / ' + cells.length + '</span>' +
          '<div class="pbar"><i style="--v:' + ratio.toFixed(3) + '"></i></div></div>' +
      '</div>' +
      '<div class="khintrow">' +
        '<span class="hint">' + (masteredAll === 0
          ? '整张表还是白布，先从あ行开始点听'
          : '点格子听发音；测验里答对两次的假名会染成靛蓝（全部 ' + masteredAll + ' / ' + allCells.length + '）。') + '</span>' +
        '<button type="button" class="btn ghost" data-act="quiz-start" data-type="kana">假名识读测验</button>' +
      '</div>' +
      '<div class="kmatrix" id="kpanel" role="tabpanel" aria-labelledby="kt-' + tab.id + '">' + rows + '</div>' +
      '<p class="note">提示：朗读依赖系统自带的日语语音包（Windows 10/11 一般已内置）。若没有声音，打开「设置 → 时间和语言 → 语言 → 日语 → 语音」安装即可。</p>' +
      '</div>');
  }
  function kanaSay(btn) {
    var k = btn.getAttribute('data-k');
    if (!k) return;
    speak(k, btn);
    btn.classList.remove('tap');
    void btn.offsetWidth;
    btn.classList.add('tap');
    clearTimeout(btn._tapT);
    btn._tapT = setTimeout(function () { btn.classList.remove('tap'); }, 1300);
  }

  /* ---------- 9.3 课程列表 ---------- */
  function renderLessons(unitArg) {
    rollDay();
    var allDone = Object.keys(S.learned).length >= LESSONS.length;
    var targetUnit = parseInt(unitArg, 10) || 0;
    var html = '<div class="pg pg-lessons">' +
      '<h1 class="h1" data-focus>课程 · 24 课</h1>' +
      '<p class="sub">' + (allDone
        ? '24 课已全部染过，去测验巩固。'
        : '6 个单元、24 课，每课 3 个语法点 + 10 个单词。读完语法点再「标记已学」，染度自动记录。') + '</p>';
    UNITS.forEach(function (u) {
      var list = LESSONS.filter(function (l) { return l.n >= u.from && l.n <= u.to; });
      var done = list.filter(function (l) { return S.learned[l.n]; }).length;
      html += '<div class="unit' + (u.id <= 2 ? ' u-light' : '') + (u.id === targetUnit ? ' unit-focus' : '') + '" data-unit="' + u.id + '" style="--uc:var(' + UNIT_TOKENS[u.id - 1] + ')">' +
        '<div class="uhead" id="unit-' + u.id + '" tabindex="-1"><span class="uhead-t">UNIT ' + u.id + '</span>' +
        '<span class="uhead-n">' + h(u.name) + '</span>' +
        '<span class="uhead-c"><span class="mono">' + done + ' / ' + list.length + ' 已染</span>' +
        '<span class="ubar"><i style="--v:' + (done / list.length).toFixed(3) + '"></i></span></span></div>' +
        '<div class="lcards">';
      list.forEach(function (l) {
        var isDone = !!S.learned[l.n];
        var g = lessonDye(l.n);
        var state = isDone ? 'done' : (g.g > 0 ? 'mid' : 'new');
        var right;
        if (isDone) right = '<span class="lstate">已学</span>' + seal('了', 'seal-sm');
        else if (g.g > 0) right = '<span class="lmid">染到 ' + g.g + '/3</span>';
        else right = '<span class="lnone">未开始</span>';
        html += '<a class="lcard ' + state + '" style="--i:' + (l.n - u.from) + '" href="#/lesson/' + l.n + '">' +
          '<span class="lnum">' + pad2(l.n) + '</span>' +
          '<span class="lbody"><b class="ltitle">' + h(l.theme) + '</b>' +
          '<span class="lmeta">' + l.grammar.length + ' 语法 · ' + l.words.length + ' 词</span></span>' +
          '<span class="lright">' + right + '</span>' +
          '</a>';
      });
      html += '</div></div>';
    });
    setView(html + '</div>');
    if (targetUnit) {
      var uh = document.getElementById('unit-' + targetUnit);
      if (uh) {
        try { uh.focus({ preventScroll: true }); } catch (e) {}
      }
    }
  }

  /* ---------- 9.4 课程详情 ---------- */
  var G_OBS = null, G_TIMERS = {};
  function disconnectGrammar() {
    if (G_OBS) { try { G_OBS.disconnect(); } catch (e) {} G_OBS = null; }
    Object.keys(G_TIMERS).forEach(function (k) { clearTimeout(G_TIMERS[k]); delete G_TIMERS[k]; });
  }
  function sqClass(d) { return d >= 2 ? 'sq sq2' : (d >= 1 ? 'sq sq1' : 'sq sq0'); }
  function updateLessonHead(n) {
    var l = LESSON_MAP[n];
    if (!l) return;
    var sq = document.querySelector('[data-lsq]');
    if (sq) sq.innerHTML = l.grammar.map(function (_, i) { return '<i class="' + sqClass(grammarDye(n, i)) + '"></i>'; }).join('');
    var cnt = document.querySelector('[data-gcount]');
    if (cnt) {
      var g = 0;
      l.grammar.forEach(function (_, i) { if (S.gRead[n + '-' + i]) g++; });
      cnt.textContent = String(g);
    }
  }
  function paintGState(key) {
    var d = grammarDyeByKey(key);
    var dot = document.querySelector('.gdot[data-gkey="' + key + '"]');
    if (dot) {
      dot.className = 'gdot ' + sqClass(d);
      void dot.offsetWidth;
      dot.classList.add('pop');
      dot.setAttribute('data-state', String(d));
    }
    updateLessonHead(parseInt(String(key).split('-')[0], 10));
  }
  function lightGRead(key) {
    if (S.gRead[key]) return;
    S.gRead[key] = Date.now();
    markActive();
    paintGState(key);
  }
  function observeGrammar(n) {
    disconnectGrammar();
    if (!('IntersectionObserver' in window)) return;
    try {
      G_OBS = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var key = en.target.getAttribute('data-key');
          if (!key) return;
          if (en.isIntersecting && en.intersectionRatio >= 0.5) {
            if (G_TIMERS[key]) return;
            G_TIMERS[key] = setTimeout(function () {
              delete G_TIMERS[key];
              lightGRead(key);
            }, 800);
          } else if (G_TIMERS[key]) {
            clearTimeout(G_TIMERS[key]);
            delete G_TIMERS[key];
          }
        });
      }, { threshold: [0.5] });
      $$('.gm[data-key]').forEach(function (el) {
        if (S.gRead[el.getAttribute('data-key')]) return;
        G_OBS.observe(el);
      });
    } catch (e) { G_OBS = null; }
  }
  /* 例句块：gkey 传入时朗读会同时记「已听」档（课程详情） */
  function exsHTML(g, q, gkey) {
    var act = gkey ? ('data-act="say-ex" data-key="' + gkey + '"') : 'data-act="speak"';
    return g.ex.map(function (e) {
      var jp = q ? hl(e[0], q) : h(e[0]);
      var zh = e[1] ? '<p class="ex-zh">' + (q ? hl(e[1], q) : h(e[1])) + '</p>' : '';
      return '<div class="ex"><div class="ex-t"><p class="ex-jp">' + jp + '</p>' + zh + '</div>' +
        '<button type="button" class="spk" ' + act + ' data-text="' + h(e[0]) + '" aria-label="朗读例句">' + SPK_SVG + '</button></div>';
    }).join('');
  }
  function wordTableHTML(l, n) {
    if (window.innerWidth < 768) {
      return '<div class="wtable">' + l.words.map(function (w, i) {
        var id = n + '-' + i;
        return '<div class="wcard">' +
          '<button type="button" class="spk wc-a" data-act="speak" data-text="' + h(w.k || w.w) + '" aria-label="朗读 ' + h(w.w) + '">' + SPK_SVG + '</button>' +
          '<div class="wc-l1"><span class="wc-w">' + h(w.w) + '</span><span class="wc-k">' + h(w.k || '') + '</span></div>' +
          '<div class="wc-l2"><span class="pos">' + h(w.t || '') + '</span><span class="wc-m">' + h(w.m || '') + '</span></div>' +
          '<div class="wc-l3">' + dyePoints(id) + '</div>' +
          '</div>';
      }).join('') + '</div>';
    }
    return '<div class="wtable">' +
      '<div class="wrow whead"><span>单词</span><span>读音</span><span>词性</span><span>中文</span><span>染阶</span><span></span><span></span></div>' +
      l.words.map(function (w, i) {
        var id = n + '-' + i;
        return '<div class="wrow">' +
          '<span class="c-w">' + h(w.w) + '</span>' +
          '<span class="c-r">' + h(w.k || '') + '</span>' +
          '<span><span class="pos">' + h(w.t || '') + '</span></span>' +
          '<span class="c-m">' + h(w.m || '') + '</span>' +
          '<span class="c-d">' + dyePoints(id) + '</span>' +
          '<span></span>' +
          '<span class="c-a"><button type="button" class="spk" data-act="speak" data-text="' + h(w.k || w.w) + '" aria-label="朗读 ' + h(w.w) + '">' + SPK_SVG + '</button></span>' +
          '</div>';
      }).join('') + '</div>';
  }
  function renderLesson(n) {
    rollDay();
    var l = LESSON_MAP[n];
    if (!l) { go('#/lessons'); return; }
    var unit = UNITS.filter(function (u) { return n >= u.from && n <= u.to; })[0] || UNITS[0];
    var g = lessonDye(n);
    var isDone = !!S.learned[n];
    var sq = l.grammar.map(function (_, i) { return '<i class="' + sqClass(grammarDye(n, i)) + '"></i>'; }).join('');
    var prev = LESSON_MAP[n - 1], nextL = LESSON_MAP[n + 1];

    setView('<div class="pg pg-lesson" style="--uc:var(' + UNIT_TOKENS[unit.id - 1] + ')">' +
      '<section class="lhead">' +
        '<p class="eyebrow"><span class="mono">LESSON ' + pad2(n) + '</span> · <span class="mono">UNIT ' + unit.id + '</span> · ' + h(unit.name) + '</p>' +
        '<h1 class="h1" data-focus>' + h(l.theme) + '</h1>' +
        '<p class="sub">' + h(l.summary) + '</p>' +
        '<div class="ldye">' +
          '<span class="ldye-sq" data-lsq>' + sq + '</span>' +
          '<span class="ldye-t">语法 <b data-gcount>' + g.g + '</b>/' + l.grammar.length + ' · 单词 <b>' + g.w + '</b>/' + l.words.length + '</span>' +
        '</div>' +
        '<div class="lacts">' +
          (isDone
            ? '<button type="button" class="btn ghost" data-act="mark-learned" data-n="' + n + '">已学 · 点击取消</button>'
            : '<button type="button" class="btn primary" data-act="mark-learned" data-n="' + n + '">标记为已学</button>') +
          '<button type="button" class="btn ghost" data-act="quiz-start" data-type="lesson" data-n="' + n + '">本课单词测试</button>' +
          '<button type="button" class="btn ghost" data-act="say-grammar" data-n="' + n + '">朗读本课语法</button>' +
        '</div>' +
        (isDone ? seal('了', 'seal-lg seal--head seal--drop') : '') +
      '</section>' +
      '<section class="blk">' +
        '<h2 class="h2">语法点 · ' + l.grammar.length + '</h2>' +
        l.grammar.map(function (gm, gi) {
          var key = n + '-' + gi;
          return '<article class="gm" data-key="' + key + '">' +
            '<div class="gm-head">' +
              '<span class="gdot ' + sqClass(grammarDye(n, gi)) + '" data-gkey="' + key + '" data-state="' + grammarDye(n, gi) + '" aria-hidden="true"></span>' +
              '<span class="gm-idx">' + pad2(gi + 1) + '</span>' +
              '<h3 class="gm-p">' + h(gm.p) + '</h3>' +
            '</div>' +
            '<p class="gm-con"><span class="chip">' + h(gm.con) + '</span></p>' +
            '<div class="gm-note">' + gm.note + '</div>' +
            '<div class="exs">' + exsHTML(gm, '', key) + '</div>' +
            '</article>';
        }).join('') +
      '</section>' +
      '<section class="blk">' +
        '<h2 class="h2">单词表 · ' + l.words.length + '</h2>' +
        wordTableHTML(l, n) +
      '</section>' +
      '<section class="blk">' +
        '<h2 class="h2">原文录入（自用）</h2>' +
        '<div class="notebox">' +
          '<p class="hint">把你手头纸质教材的课文、对话或笔记粘贴到这里，只保存在你自己的浏览器里，方便对照朗读与复习。</p>' +
          '<textarea class="noteta" data-note="' + n + '" placeholder="例：第 ' + n + ' 课 基本课文…" aria-label="第 ' + n + ' 课原文笔记">' + h(S.notes[n] || '') + '</textarea>' +
          '<div class="note-foot"><span class="hint">自动保存在本机</span>' +
          '<button type="button" class="btn quiet sm" data-act="say-note" data-n="' + n + '">朗读这里的全文</button></div>' +
        '</div>' +
      '</section>' +
      '<div class="pager">' +
        (prev ? '<a class="pager-a" href="#/lesson/' + prev.n + '"><span class="pa-k">← 上一课</span><span class="pa-t">第 ' + prev.n + ' 课 · ' + h(prev.theme) + '</span></a>' : '<span class="pager-ph"></span>') +
        (nextL ? '<a class="pager-a right" href="#/lesson/' + nextL.n + '"><span class="pa-k">下一课 →</span><span class="pa-t">第 ' + nextL.n + ' 课 · ' + h(nextL.theme) + '</span></a>' : '<span class="pager-ph"></span>') +
      '</div>' +
      '</div>');
    observeGrammar(n);
  }
  function markLearned(n) {
    if (S.learned[n]) return;
    var before = lessonDye(n);
    S.gRead = S.gRead || {};
    S.learned[n] = Date.now();
    JUST = { n: n, from: before.g / Math.max(1, before.gn) };
    var card0 = document.querySelector('.lhead');
    var cr = card0 ? card0.getBoundingClientRect() : null;
    markActive();
    vtSwap(function () {
      swapMark('lesson', 0);
      renderLesson(n);
      paintChrome();
      caption('第 ' + n + ' 课 · 已染');
      live('第 ' + n + ' 课 · 已染');
      grantXP(40, '读完第 ' + n + ' 课', cr ? { x: cr.left + cr.width / 2, y: cr.top + 36 } : null);
      sfx('seal');
      var card = document.querySelector('.lhead');
      if (card) burstFrom(card, 12);
      if (cr && !reduced()) fxBurstAt(cr.left + cr.width / 2, cr.top + cr.height / 2, 30);
      if (!reduced()) fxRain(34);
    });
  }
  function unmarkLearned(n) {
    if (!S.learned[n]) return;
    delete S.learned[n];
    JUST = { n: n, from: 1 };
    save();
    toast('已取消标记 · 进度已收回');
    vtSwap(function () { swapMark('lesson', 0); renderLesson(n); paintChrome(); });
  }

  /* ---------- 9.5 单词复习（词表 / 闪卡） ---------- */
  function wordRowHTML(x, now, idx) {
    var st = statusOf(x.id);
    var r = S.words[x.id];
    var isDue = r && r.due <= now;
    var tagCls = isDue ? 'due' : (st === 'mastered' ? 'mastered' : (st === 'learning' ? 'learning' : 'new'));
    var tagTxt = isDue ? '到期' : (st === 'mastered' ? '已掌握' : (st === 'learning' ? '学习中' : '新词'));
    var sig = h((x.w + ' ' + x.k + ' ' + x.m).toLowerCase());
    var rowI = ' style="--i:' + Math.min(idx || 0, 11) + '"';
    if (window.innerWidth < 768) {
      return '<div class="wcard" data-s="' + sig + '"' + rowI + '>' +
        '<button type="button" class="spk wc-a" data-act="speak" data-text="' + h(x.k || x.w) + '" aria-label="朗读 ' + h(x.w) + '">' + SPK_SVG + '</button>' +
        '<div class="wc-l1"><span class="wc-w">' + h(x.w) + '</span><span class="wc-k">' + h(x.k) + '</span></div>' +
        '<div class="wc-l2"><span class="pos">' + h(x.t) + '</span><span class="wc-m">' + h(x.m) + '</span></div>' +
        '<div class="wc-l3">' + dyePoints(x.id) + '<span class="tag ' + tagCls + '">' + tagTxt + '</span></div>' +
        '</div>';
    }
    return '<div class="wrow" data-s="' + sig + '"' + rowI + '>' +
      '<span class="c-w">' + h(x.w) + '</span>' +
      '<span class="c-r">' + h(x.k) + '</span>' +
      '<span><span class="pos">' + h(x.t) + '</span></span>' +
      '<span class="c-m">' + h(x.m) + '</span>' +
      '<span class="c-d">' + dyePoints(x.id) + '</span>' +
      '<span class="c-s"><span class="tag ' + tagCls + '">' + tagTxt + '</span></span>' +
      '<span class="c-a"><button type="button" class="spk" data-act="speak" data-text="' + h(x.k || x.w) + '" aria-label="朗读 ' + h(x.w) + '">' + SPK_SVG + '</button></span>' +
      '</div>';
  }
  function renderWords() {
    rollDay();
    var all = wordList(), now = Date.now();
    var counts = { all: all.length, due: 0, new: 0, learning: 0, mastered: 0 };
    all.forEach(function (x) {
      counts[statusOf(x.id)]++;
      var r = S.words[x.id];
      if (r && r.due <= now) counts.due++;
    });
    var rows = all.filter(function (x) {
      if (wordFilter === 'all') return true;
      if (wordFilter === 'due') { var r = S.words[x.id]; return !!(r && r.due <= now); }
      return statusOf(x.id) === wordFilter;
    });
    var filters = [
      ['all', '全部', counts.all], ['due', '到期', counts.due], ['new', '未学', counts.new],
      ['learning', '学习中', counts.learning], ['mastered', '已掌握', counts.mastered]
    ];
    var mob = window.innerWidth < 768;
    var emptyHTML = '<div class="empty" id="wempty"><img alt="" style="display:none">' + maro('expect', 72) +
      '<p>这一档还没有词，换个筛选看看</p>' +
      '<button type="button" class="btn ghost" data-act="word-filter" data-f="all">看全部</button></div>';

    setView('<div class="pg pg-words">' +
      '<h1 class="h1" data-focus>单词复习</h1>' +
      '<p class="sub">共 ' + all.length + ' 个词，今天到期 ' + counts.due + ' 个，未学 ' + counts['new'] + ' 个。</p>' +
      '<div class="taskrow">' +
        '<div class="taskrow-t"><b>今日任务</b>' +
          '<p>到期复习 ' + counts.due + ' 个' + (counts['new'] ? ' + 抽取最多 10 个新词' : '') + '</p></div>' +
        '<button type="button" class="btn primary" data-act="start-review">开始闪卡复习</button>' +
        '<button type="button" class="btn ghost" data-act="quiz-start" data-type="word">单词测验</button>' +
      '</div>' +
      '<div class="wtools">' +
        '<div class="searchwrap">' +
          '<span class="s-ico" aria-hidden="true">' + icon('search') + '</span>' +
          '<input id="wordsearch" class="search" type="text" placeholder="搜索单词 / 假名 / 中文…" value="' + h(wordQuery) + '" autocomplete="off" aria-label="搜索单词">' +
          '<button type="button" class="s-clear" data-act="clear-word" aria-label="清空搜索"' + (wordQuery ? '' : ' hidden') + '>' + icon('close') + '</button>' +
        '</div>' +
        '<div class="fchips" role="group" aria-label="单词筛选">' +
          filters.map(function (f) {
            return '<button type="button" class="fchip" data-act="word-filter" data-f="' + f[0] + '" aria-pressed="' + (wordFilter === f[0]) + '">' +
              f[1] + ' <b>' + f[2] + '</b></button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="wcountrow"><span class="hint">按间隔重复安排复习 · 到期优先</span><span class="blk-meta" id="wcount"></span></div>' +
      '<div class="wtable" id="wrows"' + (mob ? '' : '') + '>' +
        (mob ? '' : '<div class="wrow whead"><span>单词</span><span>读音</span><span>词性</span><span>中文</span><span>染阶</span><span>状态</span><span></span></div>') +
        rows.map(function (x, i) { return wordRowHTML(x, now, i); }).join('') +
      '</div>' +
      '<div class="wexp" id="wemptywrap"' + (rows.length ? ' hidden' : '') + '>' + emptyHTML + '</div>' +
      '</div>');
    applyWordSearch();
  }
  function applyWordSearch() {
    var q = String(wordQuery || '').trim().toLowerCase();
    var nodes = $$('#wrows [data-s]');
    var shown = 0;
    nodes.forEach(function (el) {
      var ok = !q || (el.getAttribute('data-s') || '').indexOf(q) >= 0;
      var wasHidden = el.style.display === 'none';
      el.style.display = ok ? '' : 'none';
      if (ok) {
        shown++;
        /* 从隐藏重新出现的行：轻轻浮起，而不是硬切出来 */
        if (wasHidden && !reduced()) {
          el.classList.remove('ws-in');
          void el.offsetWidth;
          el.classList.add('ws-in');
        }
      }
    });
    var head = $('#wrows .whead');
    if (head) head.style.display = shown ? '' : (q ? 'none' : '');
    var c = $('#wcount');
    if (c) {
      var txt = shown + ' / ' + wordList().length;
      if (c.textContent !== txt) { c.textContent = txt; bumpEl(c); }
    }
    var wrap = $('#wemptywrap');
    if (wrap) {
      var wasEmpty = wrap.hidden;
      wrap.hidden = shown > 0;
      if (shown === 0) {
        var p = wrap.querySelector('p');
        if (p) p.textContent = q ? ('没有匹配「' + wordQuery.trim() + '」的单词，换个关键词试试') : '这一档还没有词，换个筛选看看';
        if (wasEmpty && !reduced()) {
          var em = wrap.querySelector('.empty');
          if (em) { em.classList.remove('ws-in'); void em.offsetWidth; em.classList.add('ws-in'); }
        }
      }
    }
    var clr = $('.s-clear');
    if (clr && clr.getAttribute('data-act') === 'clear-word') clr.hidden = !wordQuery;
  }

  /* ---------- 9.5b 闪卡会话 ---------- */
  function startReview() {
    var all = wordList(), now = Date.now();
    var due = all.filter(function (x) { var r = S.words[x.id]; return !!(r && r.due <= now); });
    var news = all.filter(function (x) { return !S.words[x.id]; }).slice(0, 10);
    due.forEach(function (x) { x.fresh = false; });
    news.forEach(function (x) { x.fresh = true; });
    var queue = shuffle(due).concat(news);
    if (!queue.length) { toast('暂时没有要复习的单词'); return false; }
    REVIEW = { queue: queue, idx: 0, revealed: false, right: 0, wrong: 0, levelUp: 0 };
    go('#/words/review');
    return true;
  }
  function gradeBtnsHTML() {
    return '<button type="button" class="btn ghost" data-act="flash-grade" data-ok="0">还没记住</button>' +
      '<button type="button" class="btn primary" data-act="flash-grade" data-ok="1">记住了</button>';
  }
  function renderReview() {
    if (!REVIEW) { go('#/words'); return; }
    rollDay();
    if (REVIEW.idx >= REVIEW.queue.length) { renderReviewDone(); return; }
    var q = REVIEW.queue[REVIEW.idx];
    var total = REVIEW.queue.length;
    var isNew = !!q.fresh;
    var src = q.lesson ? ('第 ' + q.lesson + ' 课') : '自建生词';
    var auto = autoSpeakOn();
    SAME_VIEW = REVIEW.idx > 0;
    setView('<div class="pg pg-review" data-dir="' + (REVIEW.idx > 0 ? 'next' : 'first') + '">' +
      '<div class="rv-top">' +
        '<span class="rv-idx">' + (REVIEW.idx + 1) + ' / ' + total + '</span>' +
        '<div class="pbar"><i style="--v:' + (REVIEW.idx / total).toFixed(3) + '"></i></div>' +
        '<span class="tag ' + (isNew ? 'new' : 'learning') + '">' + (isNew ? '新词' : '复习') + '</span>' +
        '<button type="button" class="rv-auto' + (auto ? ' on' : '') + '" data-act="toggle-autospeak" aria-pressed="' + auto + '" aria-label="闪卡自动发音" title="翻到新卡时自动朗读日文">' +
          icon('speaker') + '<span>' + (auto ? '自动发音 开' : '自动发音 关') + '</span></button>' +
      '</div>' +
      '<div class="flash-wrap">' +
        '<div class="flash' + (REVIEW.revealed ? ' back' : '') + '" data-act="flip" role="group" aria-label="闪卡">' +
          '<div class="flash-in">' +
            '<div class="face face-f">' +
              '<div class="f-top"><span class="chip">' + h(q.t || '词') + '</span>' + dyePoints(q.id) + '</div>' +
              '<div class="f-word">' + h(q.w) + '</div>' +
              '<div class="f-kana">' + h(q.k || '') + '</div>' +
              '<div class="f-foot"><span class="f-src">' + h(src) + '</span>' +
              '<button type="button" class="spk f-spk" data-act="speak" data-text="' + h(q.k || q.w) + '" aria-label="朗读">' + SPK_SVG + '</button></div>' +
            '</div>' +
            '<div class="face face-b">' +
              '<div class="b-mean">' + h(q.m || '（未填写释义）') + '</div>' +
              '<div class="b-kana">' + h(q.k || '') + '</div>' +
              '<div class="b-row"><span class="chip dark">' + h(q.t || '词') + '</span><span class="b-src">' + h(src) + '</span></div>' +
              '<div class="b-dye">' + dyePoints(q.id) + '</div>' +
              '<button type="button" class="spk b-spk" data-act="speak" data-text="' + h(q.k || q.w) + '" aria-label="朗读">' + SPK_SVG + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="rv-acts' + (REVIEW.revealed ? '' : ' single') + '" id="rvacts">' +
          (REVIEW.revealed ? gradeBtnsHTML()
            : '<button type="button" class="btn primary" data-act="flash-show">显示答案</button>') +
        '</div>' +
        '<p class="hint rv-hint">' + (REVIEW.revealed ? '按 1 还没记住 · 按 2 记住了' : '按空格翻面') + '</p>' +
        '<button type="button" class="btn quiet rv-exit" data-act="end-review">退出复习，回到列表</button>' +
      '</div>' +
      '</div>');
    autoSpeakCard(q);
  }
  /* 翻到新卡自动朗读（偏好可关） */
  function autoSpeakCard(q) {
    if (!q || !autoSpeakOn()) return;
    if (!('speechSynthesis' in window)) return;
    try { speak(q.k || q.w); } catch (e) {}
  }
  function flipCard() {
    if (!REVIEW || REVIEW.revealed) return;
    REVIEW.revealed = true;
    var f = document.querySelector('.flash');
    if (f) f.classList.add('back');
    sfx('flip');
    var acts = $('#rvacts');
    if (acts) {
      acts.classList.remove('single');
      acts.innerHTML = gradeBtnsHTML();
      var first = acts.querySelector('.btn');
      if (first) { try { first.focus({ preventScroll: true }); } catch (e) {} }
    }
    var hint = document.querySelector('.rv-hint');
    if (hint) hint.textContent = '按 1 还没记住 · 按 2 记住了';
  }
  function gradeFlash(ok) {
    if (!REVIEW || !REVIEW.revealed) return;
    var q = REVIEW.queue[REVIEW.idx];
    if (!q) return;
    var before = S.words[q.id] ? (+S.words[q.id].box || 0) : 0;
    var r = gradeWord(q.id, ok);
    if (ok) REVIEW.right++; else REVIEW.wrong++;
    if (r.box > before) REVIEW.levelUp++;
    S.daily.cards = (+S.daily.cards || 0) + 1;
    REVIEW.idx++;
    REVIEW.revealed = false;
    var fw = document.querySelector('.flash-wrap') || document.querySelector('.rv-card') || document.querySelector('.flash');
    var fr = fw ? fw.getBoundingClientRect() : null;
    markActive();
    live(ok ? ('记住了，染阶 ' + dyeLevel(r.box) + ' 级') : ('还没记住，' + (q.k || q.w) + ' 排进明天的队列'));
    renderReview();
    paintChrome();
    var nfw = document.querySelector('.flash-wrap');
    var nr = nfw ? nfw.getBoundingClientRect() : fr;
    grantXP(ok ? 10 : 3, ok ? '记住一张' : '再练一次', nr ? { x: nr.left + nr.width / 2, y: Math.max(64, nr.top + 24) } : null);
    if (ok) {
      sfx(r.box > before ? 'grade' : 'good');
      fxFlash('ok');
      fxImpact(nfw || fw, r.box > before ? 'gold' : 'ok');
      if (nr && !reduced()) {
        fxBurstAt(nr.left + nr.width / 2, nr.top + nr.height * 0.42, r.box > before ? 34 : 22, { speed: 9.5, lift: 2.2, gravity: 0.24 });
      }
    } else {
      sfx('soft');
    }
  }
  function hasReviewable() {
    var now = Date.now();
    var due = wordList().filter(function (x) { var r = S.words[x.id]; return !!(r && r.due <= now); }).length;
    return due + newWords().length > 0;
  }
  function renderReviewDone() {
    var total = REVIEW.queue.length;
    var right = REVIEW.right, wrong = REVIEW.wrong, lvl = REVIEW.levelUp;
    var pct = Math.round(right / Math.max(1, total) * 100);
    var say = wrong === 0
      ? (lvl > 0 ? (total + ' 张全中，染阶往前挪了 ' + lvl + ' 格。') : (total + ' 张全中，染阶已经满格，稳稳的。'))
      : ('错的那 ' + wrong + ' 个已经排进明天的队里。');
    var again = hasReviewable();
    setView('<div class="pg pg-review pg-review-done">' +
      '<h1 class="h1" data-focus>这一轮完成了</h1>' +
      '<div class="res">' +
        '<div style="position:relative">' + ring(pct, '认识率', false) + (pct === 100 ? seal('済', 'seal seal-lg seal-ring seal--drop') : '') + '</div>' +
        maro('done', 96) +
        '<p class="res-line">认识 ' + right + ' · 待再见 ' + wrong + ' · 染阶提升 ' + lvl + '</p>' +
        '<p class="res-say">' + h(say) + '</p>' +
        '<div class="res-acts">' +
          (again ? '<button type="button" class="btn accent" data-act="start-review">再来一轮</button>' : '') +
          '<a class="btn ghost" href="#/words">返回单词表</a>' +
        '</div>' +
      '</div>' +
      '</div>');
    animateRings();
    live('这一轮完成了，认识 ' + right + ' 张，待再见 ' + wrong + ' 张');
    if (pct === 100 && !REVIEW.celebrated) {
      REVIEW.celebrated = true;
      sfx('finish');
      fxRain(80);
    }
  }

  /* ---------- 9.6 语法速查 ---------- */
  function grammarItemHTML(l, gi, q) {
    var g = l.grammar[gi];
    var key = l.n + '-' + gi;
    var plain = (g.p + ' ' + g.con + ' ' + stripTags(g.note) + ' ' + g.ex.map(function (e) { return e.join(' '); }).join(' ')).toLowerCase();
    if (q && plain.indexOf(q) < 0) return '';
    var open = q ? true : (openItem === key);
    return '<div class="acc' + (open ? ' open' : '') + '" data-key="' + key + '">' +
      '<button type="button" class="acc-h" id="ah-' + key + '" data-act="acc-toggle" data-key="' + key + '" aria-expanded="' + open + '" aria-controls="ab-' + key + '">' +
        '<span class="acc-idx">' + pad2(gi + 1) + '</span>' +
        '<span class="acc-t">' + (q ? hl(g.p, q) : h(g.p)) + '</span>' +
        '<span class="acc-chev" aria-hidden="true">' + icon('chevDown') + '</span>' +
      '</button>' +
      '<div class="acc-b" id="ab-' + key + '" role="region" aria-labelledby="ah-' + key + '">' +
        '<div class="acc-in"><div class="acc-pad">' +
        '<p class="gm-p">' + (q ? hl(g.p, q) : h(g.p)) + '</p>' +
        '<p class="gm-con"><span class="chip">' + (q ? hl(g.con, q) : h(g.con)) + '</span></p>' +
        '<div class="gm-note">' + g.note + '</div>' +
        '<div class="exs">' + exsHTML(g, q) + '</div>' +
        '</div></div>' +
      '</div>' +
      '</div>';
  }
  function paintGrammarResults(fast) {
    var q = String(gramQuery || '').trim().toLowerCase();
    var html = '', total = 0, gi0 = 0;
    LESSONS.forEach(function (l) {
      var items = '', n = 0;
      l.grammar.forEach(function (_, gi) {
        var s = grammarItemHTML(l, gi, q);
        if (s) { items += s; n++; }
      });
      if (!n) return;
      total += n;
      html += '<section class="ggroup" id="gg-' + l.n + '" style="--gi:' + (gi0++) + '">' +
        '<h2 class="ghead" id="gh-' + l.n + '" tabindex="-1"><span class="gh-n">第 ' + l.n + ' 课</span> · ' + h(l.theme) +
        (q ? '<span class="gh-c">' + n + ' 条命中</span>' : '') + '</h2>' +
        '<div class="gitems">' + items + '</div>' +
        '</section>';
    });
    if (!total) {
      html = '<div class="empty">' + maro('expect', 72) +
        '<p>没有匹配「' + h(gramQuery.trim()) + '」的语法点，试试「好き」「～て」「て形」</p>' +
        '<button type="button" class="btn ghost" data-act="gram-clear">清空搜索</button></div>';
    }
    var res = $('#gres');
    var had = !!(res && res.firstChild);
    if (res) {
      res.innerHTML = html;
      if (had && !reduced()) {
        /* 结果区整体换血：组按顺序错峰浮现；边打字边搜时用轻量快速过渡避免闪跳 */
        res.classList.remove('swap', 'swap-fast');
        void res.offsetWidth;
        res.classList.add(fast ? 'swap-fast' : 'swap');
      }
    }
    var c = $('#gcount');
    if (c) {
      var ctxt = total + ' / ' + TOTAL_GRAMMAR;
      if (c.textContent !== ctxt) {
        c.textContent = ctxt;
        if (had && !fast) bumpEl(c);
      }
    }
    var clr = $('#gram-clear');
    if (clr) clr.hidden = !gramQuery;
  }
  function renderGrammar() {
    rollDay();
    setView('<div class="pg pg-grammar">' +
      '<h1 class="h1" data-focus>语法速查</h1>' +
      '<p class="sub">全部 ' + TOTAL_GRAMMAR + ' 个语法点，按课折叠。输入关键词可以瞬间筛出来。</p>' +
      '<div class="wtools" style="margin-top:20px">' +
        '<div class="searchwrap">' +
          '<span class="s-ico" aria-hidden="true">' + icon('search') + '</span>' +
          '<input id="gramsearch" class="search" type="text" placeholder="搜索语法 / 例句 / 中文含义…" value="' + h(gramQuery) + '" autocomplete="off" aria-label="搜索语法点">' +
          '<button type="button" class="s-clear" id="gram-clear" data-act="gram-clear" aria-label="清空搜索"' + (gramQuery ? '' : ' hidden') + '>' + icon('close') + '</button>' +
        '</div>' +
        '<div class="lchips" role="group" aria-label="按课定位">' +
          LESSONS.map(function (l) {
            return '<button type="button" class="lchip" data-act="gram-lesson" data-n="' + l.n + '" title="第 ' + l.n + ' 课 · ' + h(l.theme) + '" aria-label="跳到第 ' + l.n + ' 课">' + pad2(l.n) + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="gcount-row"><span id="gcount"></span></div>' +
      '<div id="gres"></div>' +
      '</div>');
    paintGrammarResults();
  }
  function toggleAcc(btn) {
    var key = btn.getAttribute('data-key');
    var item = btn.closest ? btn.closest('.acc') : null;
    if (!item) return;
    var isOpen = item.classList.contains('open');
    if (gramQuery) {
      item.classList.toggle('open', !isOpen);
      btn.setAttribute('aria-expanded', String(!isOpen));
    } else {
      $$('.acc.open').forEach(function (o) {
        if (o !== item) {
          o.classList.remove('open');
          var hb = o.querySelector('.acc-h');
          if (hb) hb.setAttribute('aria-expanded', 'false');
        }
      });
      item.classList.toggle('open', !isOpen);
      btn.setAttribute('aria-expanded', String(!isOpen));
      openItem = isOpen ? null : key;
    }
  }
  function gramGotoLesson(n) {
    gramQuery = '';
    openItem = null;
    var inp = $('#gramsearch');
    if (inp) inp.value = '';
    var goHead = function () {
      var head = document.getElementById('gh-' + n);
      if (!head) return;
      var y = head.getBoundingClientRect().top + (window.pageYOffset || 0) - 82;
      try { window.scrollTo({ top: Math.max(0, y), behavior: reduced() ? 'auto' : 'smooth' }); }
      catch (e) { window.scrollTo(0, Math.max(0, y)); }
      try { head.focus({ preventScroll: true }); } catch (e) { head.focus(); }
    };
    vtSwap(function () { paintGrammarResults(); }, 0, goHead);
  }

  /* ---------- 9.7 测验 ---------- */
  function buildQuiz(type, lessonN, diff) {
    var qs = [];
    var K = allKana();
    var wd = (diff === 'easy' || diff === 'medium' || diff === 'hard') ? diff : quizDiff;
    if (type === 'mistakes') {
      var ms = (S.mistakes || []).slice();
      pick(ms, Math.min(10, ms.length)).forEach(function (m) {
        var opts = (m.opts || []).slice();
        if (opts.indexOf(m.ans) < 0) opts.push(m.ans);
        qs.push({
          q: m.q || '', sub: m.sub || (m.kind === 'kana' && !m.q ? '听发音，选出正确的假名' : ''),
          ans: m.ans, opts: shuffle(opts), speak: m.speak || '',
          kind: m.kind || 'word', lesson: m.lesson || 0
        });
      });
      return qs;
    }
    if (type === 'kana') {
      var kn = K.filter(function (c) { return c.k; });
      pick(kn, 10).forEach(function (c) {
        var cands = shuffle(kn.filter(function (x) { return x.r !== c.r; })).slice(0, 3).map(function (x) { return x.r; });
        qs.push({ q: c.k, sub: '选出正确的罗马音', ans: c.r, opts: shuffle([c.r].concat(cands)), speak: c.k, kind: 'kana', kana: c.k });
      });
    } else if (type === 'sound') {
      var kn2 = K.filter(function (c) { return c.k; });
      pick(kn2, 10).forEach(function (c) {
        var cands2 = shuffle(kn2.filter(function (x) { return x.k !== c.k; })).slice(0, 3).map(function (x) { return x.k; });
        qs.push({ q: '', sub: '听发音，选出正确的假名', ans: c.k, opts: shuffle([c.k].concat(cands2)), speak: c.k, kind: 'kana', kana: c.k });
      });
    } else if (type === 'word' || type === 'mean' || type === 'lesson') {
      var allWords = wordList().filter(function (x) { return x.m; });
      var src = allWords;
      var lessonObj = null;
      if (type === 'lesson') {
        lessonObj = LESSON_MAP[parseInt(lessonN, 10)];
        if (lessonObj) src = allWords.filter(function (x) { return x.lesson === lessonObj.n; });
      } else {
        src = allWords.filter(function (x) { return wordDiffOf(x) === wd; });
      }
      var poolSrc = src.length >= 4 ? src : allWords;
      pick(src, Math.min(10, src.length)).forEach(function (x, qi) {
        var mode = type === 'lesson' ? ((qi % 3 === 2) ? 'mean' : 'word') : (type === 'mean' ? 'mean' : 'word');
        var pool = shuffle(poolSrc.filter(function (y) { return y.id !== x.id; }));
        var field = mode === 'word' ? 'm' : 'w';
        var ans = mode === 'word' ? x.m : x.w;
        var cands = [];
        for (var i = 0; i < pool.length && cands.length < 3; i++) {
          var v = pool[i][field];
          if (v !== ans && cands.indexOf(v) < 0) cands.push(v);
        }
        var sub;
        if (type === 'lesson' && lessonObj) {
          sub = '第 ' + lessonObj.n + ' 课单词 · ' + (mode === 'word' ? '日→中，选出中文意思' : '中→日，选出日文');
        } else {
          sub = (mode === 'word' ? '选出正确的中文意思' : '选出正确的日文') + ' · ' + WORD_DIFF_NAME[wd] + '难度';
        }
        qs.push({
          q: mode === 'word' ? x.w : x.m,
          sub: sub,
          ans: ans, opts: shuffle([ans].concat(cands)),
          speak: mode === 'word' ? (x.k || x.w) : '',
          srcId: x.id, lesson: x.lesson, kind: 'word', diff: x.diff || wd
        });
      });
    } else if (type === 'sentence') {
      var exs = [];
      LESSONS.forEach(function (l2) {
        l2.grammar.forEach(function (g) {
          g.ex.forEach(function (e) { if (e[1]) exs.push({ jp: e[0], zh: e[1], lesson: l2.n }); });
        });
      });
      pick(exs, 10).forEach(function (e) {
        var cands3 = [];
        var pool2 = shuffle(exs);
        for (var i = 0; i < pool2.length && cands3.length < 3; i++) {
          if (pool2[i].zh !== e.zh && cands3.indexOf(pool2[i].zh) < 0) cands3.push(pool2[i].zh);
        }
        qs.push({ q: e.jp, sub: '这句日文是什么意思？', ans: e.zh, opts: shuffle([e.zh].concat(cands3)), speak: e.jp, lesson: e.lesson, kind: 'sent' });
      });
    }
    return qs;
  }
  function startQuiz(type, lessonN, diff) {
    var wd = (diff === 'easy' || diff === 'medium' || diff === 'hard') ? diff : quizDiff;
    if (type === 'word' || type === 'mean') quizDiff = wd;
    var qs = [];
    try { qs = buildQuiz(type, lessonN, wd); } catch (e) { qs = []; }
    if (!qs.length) { toast(type === 'mistakes' ? '错题本已经清空了，去测一组新的吧' : '题目不足，换个类型试试'); return; }
    QUIZ = {
      type: type, lessonN: lessonN ? parseInt(lessonN, 10) : 0, diff: wd, qs: qs,
      idx: 0, picked: null, right: 0, wrong: 0, done: false, results: [], celebrated: false, enter: true,
      combo: 0, prevCombo: 0, xpEarned: 0
    };
    go('#/quiz/session');
  }
  function renderQuizEntry() {
    rollDay();
    var taken = +S.quiz.taken || 0, right = +S.quiz.right || 0;
    var rate = taken ? Math.round(right / taken * 100) : 0;
    var mc = (S.mistakes || []).length;
    var dc = wordDiffCounts();
    var diffHTML = '<div class="quiz-block diff-block">' +
      '<div class="quiz-block-h"><b>单词难度</b><span>简单 ' + dc.easy + ' · 中等 ' + dc.medium + ' · 困难 ' + dc.hard + ' 词</span></div>' +
      '<div class="diff-seg" role="group" aria-label="单词难度">' +
        WORD_DIFFS.map(function (d) {
          return '<button type="button" class="diff-btn' + (quizDiff === d.id ? ' on' : '') + '" data-act="quiz-diff" data-diff="' + d.id + '" aria-pressed="' + (quizDiff === d.id) + '">' +
            '<b>' + d.name + '</b><i>' + dc[d.id] + ' 词</i><small>' + h(d.desc) + '</small></button>';
        }).join('') +
      '</div>' +
      '<p class="diff-note">按假名长度、是否含汉字和课次进度自动归类；难度只影响「单词日→中」「单词中→日」的抽题范围。</p>' +
      '</div>';
    var lessonHTML = '<div class="quiz-block lesson-quiz-block">' +
      '<div class="quiz-block-h"><b>每课单词测试</b><span>' + LESSONS.length + ' 课 · 每课 ' + (LESSONS[0] ? LESSONS[0].words.length : 10) + ' 词 · 日→中 / 中→日混合</span></div>' +
      '<div class="lq-grid">' +
        LESSONS.map(function (l) {
          return '<button type="button" class="lq-btn" data-act="quiz-start" data-type="lesson" data-n="' + l.n + '" title="第 ' + l.n + ' 课 · ' + h(l.theme) + '">' +
            '<span class="lq-num mono">' + pad2(l.n) + '</span>' +
            '<span class="lq-theme">' + h(l.theme) + '</span>' +
            '<span class="lq-go" aria-hidden="true">测</span></button>';
        }).join('') +
      '</div>' +
      '</div>';
    setView('<div class="pg pg-quiz">' +
      '<h1 class="h1" data-focus>测验</h1>' +
      '<p class="sub">每组 10 题，答完立刻给反馈。答错的题回课程里再补一遍效果最好。</p>' +
      diffHTML +
      '<div class="qcards">' +
        QUIZ_MODES.map(function (m, mi) {
          var isWord = m.type === 'word' || m.type === 'mean';
          var hint = isWord ? ('10 题 · ' + WORD_DIFF_NAME[quizDiff] + ' · ' + dc[quizDiff] + ' 词') : '10 题 · 约 3 分钟';
          return '<button type="button" class="qcard-btn" style="--i:' + mi + '" data-act="quiz-start" data-type="' + m.type + '">' +
            icon(m.icon) + '<b>' + h(m.name) + '</b><i>' + h(hint) + '</i><span>' + h(m.desc) + '</span></button>';
        }).join('') +
      '</div>' +
      lessonHTML +
      '<div class="mistake-bar' + (mc ? '' : ' off') + '">' +
        '<span class="mb-ico" aria-hidden="true">' + icon('undo') + '</span>' +
        '<div class="mb-t"><b>错题本 <span class="mono">' + mc + '</span></b>' +
          '<p>' + (mc ? '答错过的题会自动收进这里；重练或测验里答对，就移出错题本。' : '还没有错题。做一组测验，答错的题会自动收进来。') + '</p></div>' +
        '<button type="button" class="btn ' + (mc ? 'primary' : 'ghost') + '" data-act="quiz-start" data-type="mistakes"' + (mc ? '' : ' disabled') + '>' +
          '重练错题' + (mc ? ' · ' + Math.min(10, mc) + ' 题' : '') + '</button>' +
      '</div>' +
      '<p class="quizstat">累计已做 ' + taken + ' 题' + (taken ? ' · 正确率 ' + rate + '%' : '') + '</p>' +
      '</div>');
  }
  function renderQuizSession() {
    if (!QUIZ) { go('#/quiz'); return; }
    rollDay();
    if (QUIZ.done) { renderQuizDone(); return; }
    var q = QUIZ.qs[QUIZ.idx];
    if (!q) { QUIZ.done = true; renderQuizDone(); return; }
    var total = QUIZ.qs.length;
    var picked = QUIZ.picked;
    var answered = picked !== null;
    var correct = answered && picked === q.ans;

    var bars = '';
    for (var i = 0; i < total; i++) {
      var st = (typeof QUIZ.results[i] === 'boolean') ? (QUIZ.results[i] ? 'right' : 'wrong') : (i === QUIZ.idx ? 'cur' : '');
      bars += '<span' + (st ? ' class="' + st + '"' : '') + '></span>';
    }

    var stem;
    var isKanaStem = q.kind === 'kana' && !!q.q;
    var isSoundStem = q.kind === 'kana' && !q.q;
    if (isKanaStem) {
      stem = '<div class="qz-stem qz-kana">' + h(q.q) + '</div>';
    } else if (isSoundStem) {
      stem = '<div class="qz-stem qz-sound">' +
        '<button type="button" class="qz-play" data-act="speak" data-text="' + h(q.speak) + '" aria-label="播放发音">' + SPK_SVG + '</button>' +
        '<span>点击喇叭听发音</span></div>';
    } else {
      stem = '<div class="qz-stem">' + h(q.q) +
        (q.speak ? '<button type="button" class="spk qz-inline-spk" data-act="speak" data-text="' + h(q.speak) + '" aria-label="朗读">' + SPK_SVG + '</button>' : '') +
        '</div>';
    }

    var opts = q.opts.map(function (o, oi) {
      var cls = '';
      if (answered) {
        if (o === q.ans) cls = ' right';
        else if (o === picked) cls = ' wrong';
        else cls = ' dim';
      }
      return '<button type="button" class="opt' + cls + '" style="--i:' + oi + '" data-act="quiz-opt" data-v="' + h(o) + '"' + (answered ? ' disabled' : '') + '>' +
        '<span class="opt-k">' + 'ABCD'[oi] + '</span>' +
        '<span class="opt-v">' + h(o) + '</span>' +
        (answered && o === q.ans
          ? '<span class="opt-ok" aria-hidden="true">' + CHECK_SVG + '</span>' +
            (correct ? seal('了', 'seal-sm seal--drop') : '')
          : '') +
        '</button>';
    }).join('');

    var combo = QUIZ.combo || 0;
    var comboHTML = '';
    if (answered && !correct && (QUIZ.prevCombo || 0) >= 2) {
      comboHTML = '<span class="combo-chip broke" role="status">' + icon('flame') + '连击中断 ×' + QUIZ.prevCombo + '</span>';
    } else if (combo >= 2) {
      comboHTML = '<span class="combo-chip" role="status" aria-label="连击 ' + combo + '">' + icon('flame') + '连击 ×' + combo + '</span>';
    }

    SAME_VIEW = !QUIZ.enter;
    setView('<div class="pg pg-quiz-session' + (QUIZ.enter ? ' enter' : '') + '"><div class="qz">' +
      '<div class="qbars" aria-hidden="true">' + bars + '</div>' +
      '<div class="qz-card tilt' + (correct ? ' flash-gold' : '') + (answered && !correct ? ' flash-wrong' : '') + '" data-diff="' + h(QUIZ.diff || quizDiff) + '" data-qtype="' + h(QUIZ.type || '') + '">' +
        (correct ? '<span class="plus" aria-hidden="true">+1</span>' : '') +
        '<div class="qz-top"><span class="mono">第 ' + (QUIZ.idx + 1) + ' / ' + total + ' 题</span>' +
        '<span class="qz-top-r"><span class="mono">答对 ' + QUIZ.right + '</span>' + comboHTML + '</span></div>' +
        (q.sub ? '<p class="qz-sub">' + h(q.sub) + '</p>' : '') +
        stem +
        '<div class="qz-opts">' + opts + '</div>' +
        '<div class="qz-foot">' +
          '<span class="fb' + (answered ? (correct ? ' ok' : ' bad') : '') + '">' +
            (!answered ? '选择一个答案' : (correct ? '正确' : '正确答案：' + h(q.ans))) + '</span>' +
          (answered
            ? '<button type="button" class="btn primary" data-act="quiz-next">' + (QUIZ.idx + 1 >= total ? '查看结果' : '下一题') + '</button>'
            : '') +
        '</div>' +
      '</div>' +
      '<button type="button" class="btn quiet qz-exit" data-act="end-quiz">退出测验</button>' +
      '</div></div>');
  }
  function answerQuiz(v) {
    if (!QUIZ || QUIZ.done || QUIZ.picked !== null) return;
    var q = QUIZ.qs[QUIZ.idx];
    if (!q) return;
    QUIZ.picked = v;
    var ok = v === q.ans;
    QUIZ.results[QUIZ.idx] = ok;
    if (ok) QUIZ.right++; else QUIZ.wrong++;
    /* 连击：答对递增，答错清零；最高连击写入存档 */
    var prevCombo = QUIZ.combo || 0;
    QUIZ.prevCombo = prevCombo;
    if (ok) {
      QUIZ.combo = prevCombo + 1;
      if (QUIZ.combo > (+gameSafe().comboBest || 0)) gameSafe().comboBest = QUIZ.combo;
    } else QUIZ.combo = 0;
    var outBook = false;
    if (ok) outBook = removeMistake(q); else addMistake(q);
    S.quiz.taken = (+S.quiz.taken || 0) + 1;
    if (ok) S.quiz.right = (+S.quiz.right || 0) + 1;
    if (q.kind === 'kana') {
      var rec = S.kana[q.speak];
      if (!rec || typeof rec !== 'object') rec = S.kana[q.speak] = { right: 0, wrong: 0 };
      rec.right = +rec.right || 0;
      rec.wrong = +rec.wrong || 0;
      if (ok) rec.right++; else rec.wrong++;
    }
    markActive();
    QUIZ.enter = false;
    renderQuizSession();
    paintChrome();
    var cardEl = document.querySelector('.qz-card');
    var cardR = cardEl ? cardEl.getBoundingClientRect() : null;
    var popX = cardR ? cardR.left + cardR.width / 2 : null;
    var popY = cardR ? Math.max(70, cardR.top + 18) : null;
    if (ok) {
      var bonus = Math.min(10, Math.max(0, QUIZ.combo - 1) * 2);
      QUIZ.xpEarned = (QUIZ.xpEarned || 0) + 10 + bonus;
      grantXP(10 + bonus, bonus ? ('连击 ×' + QUIZ.combo + ' · 加成 +' + bonus) : '答对一题', { x: popX, y: popY });
      sfx(QUIZ.combo >= 2 ? 'combo' : 'good', QUIZ.combo);
      var re = document.querySelector('.opt.right');
      fxFlash('ok');
      if (re) {
        fxImpact(re, QUIZ.combo >= 2 ? 'gold' : 'ok');
        fxBurstEl(re, QUIZ.combo >= 3 ? 36 : 24, { speed: 9.5, lift: 2.6, gravity: 0.24 });
      }
      punchEl(cardEl);
    } else {
      sfx('bad');
      fxFlash('bad');
      var we = document.querySelector('.opt.wrong');
      if (we) fxBurstEl(we, 8, { colors: ['#FB7185', '#F43F5E', '#F59E0B'], speed: 5 });
    }
    live(ok ? ('正确，答案是 ' + q.ans + (outBook ? '，已移出错题本' : '')) : ('错误，正确答案是 ' + q.ans + '，已收进错题本'));
  }
  function quizNext() {
    if (!QUIZ || QUIZ.picked === null) return;
    if (QUIZ.idx + 1 >= QUIZ.qs.length) {
      QUIZ.done = true;
      S.daily.quizzes = (+S.daily.quizzes || 0) + 1;
      save();
      var totalQ = QUIZ.qs.length;
      var perfectQ = QUIZ.right === totalQ && totalQ >= 5;
      QUIZ.xpEarned = (QUIZ.xpEarned || 0) + (perfectQ ? 50 : 20);
      grantXP(perfectQ ? 50 : 20, perfectQ ? '满分通关' : '完成一组');
      sfx(perfectQ ? 'seal' : 'finish');
      if (perfectQ) fxRain(90);
      renderQuizSession();
      paintChrome();
      return;
    }
    QUIZ.idx++;
    QUIZ.picked = null;
    QUIZ.enter = true;
    renderQuizSession();
    live('第 ' + (QUIZ.idx + 1) + ' 题');
  }
  function wrongLink(q) {
    if (q.kind === 'kana') return { href: '#/kana', label: '去五十音' };
    if (q.lesson) return { href: '#/lesson/' + q.lesson, label: '第 ' + q.lesson + ' 课' };
    return null;
  }
  function renderQuizDone() {
    var total = QUIZ.qs.length;
    var right = QUIZ.right, wrong = QUIZ.wrong;
    var pct = Math.round(right / Math.max(1, total) * 100);
    var perfect = right === total && total >= 5;
    var say = pct >= 90 ? '很稳，可以推进下一课了。' : (pct >= 70 ? '基本掌握，错题再回顾一遍。' : '建议回到对应课程重看语法点。');
    var wrongItems = [];
    QUIZ.qs.forEach(function (q, i) {
      if (QUIZ.results[i] === false) wrongItems.push({ q: q, i: i });
    });
    var wl = wrongItems.length
      ? '<div class="wlist"><h2 class="wlist-h">错题 · ' + wrongItems.length + '</h2>' +
        wrongItems.map(function (it, wi) {
          var q = it.q;
          var link = wrongLink(q);
          var stem = q.q || ('听音 ' + (q.speak || ''));
          return '<div class="wl" style="--i:' + wi + '">' +
            '<span class="wl-t"><span class="wl-q">' + h(stem) + '</span>' +
            '<span class="wl-a">正确答案：' + h(q.ans) + '</span></span>' +
            (link ? '<a class="wl-go" href="' + link.href + '">' + h(link.label) + ' →</a>' : '') +
            '</div>';
        }).join('') + '</div>'
      : '';

    setView('<div class="pg pg-quiz-done">' +
      '<h1 class="h1" data-focus>测验结果</h1>' +
      '<div class="qdone">' +
        '<div style="position:relative">' + ring(pct, '正确率', true) + (perfect ? seal('全', 'seal seal-lg seal-ring seal--drop') : '') + '</div>' +
        maro(pct >= 70 ? 'done' : 'ganba', 96) +
        '<p class="res-line">答对 ' + right + ' · 答错 ' + wrong + '</p>' +
        ((QUIZ.xpEarned || 0) > 0 ? '<p class="qdone-xp"><b>+' + QUIZ.xpEarned + ' XP</b>' + (perfect ? '满分加成' : '本组奖励') + '</p>' : '') +
        '<p class="res-say">' + h(say) + '</p>' +
        wl +
        '<div class="res-acts">' +
          '<button type="button" class="btn accent" data-act="quiz-again">再来一组</button>' +
          '<a class="btn ghost" href="#/quiz">换一种题型</a>' +
        '</div>' +
      '</div>' +
      '</div>');
    animateRings();
    live('测验结果，答对 ' + right + ' 题，答错 ' + wrong + ' 题');
    if (perfect && !QUIZ.celebrated) {
      QUIZ.celebrated = true;
      var sealEl = document.querySelector('.qdone .seal');
      if (sealEl) burstFrom(sealEl, 12);
      caption('满分 · 全');
      sfx('finish');
      fxRain(70);
    }
  }

  /* ---------- 9.8 附录表 ---------- */
  /* 敬体 · 简体对照表：按词类分组，「敬 → 简」成对展示，多种说法叠行，要点单列 */
  function politeHTML(sec) {
    function forms(txt) {
      return String(txt).split('\n').map(function (x, i) {
        return '<b' + (i ? ' class="pv-alt"' : '') + '>' + h(x) + '</b>';
      }).join('');
    }
    return '<div class="pv-list">' + sec.groups.map(function (g, gi) {
      return '<section class="pv-group" style="--gi:' + gi + '">' +
        '<div class="pv-head"><h3>' + h(g.name) + '</h3><span>' + h(g.ex || '') + '</span></div>' +
        '<div class="pv-rows">' + g.rows.map(function (r) {
          return '<div class="pv-row">' +
            '<span class="pv-tense">' + h(r[0]) + '</span>' +
            '<div class="pv-pair">' +
              '<span class="pv-pol"><i>敬</i><span class="pv-forms">' + forms(r[1]) + '</span></span>' +
              '<span class="pv-arrow" aria-hidden="true">→</span>' +
              '<span class="pv-plain"><i>简</i><span class="pv-forms">' + forms(r[2]) + '</span></span>' +
            '</div>' +
            '<span class="pv-note">' + h(r[3] || '') + '</span>' +
          '</div>';
        }).join('') + '</div></section>';
    }).join('') + '</div>';
  }
  function renderExtras(arg) {
    rollDay();
    var secs = window.EXTRAS || [];
    if (!secs.length) {
      setView('<div class="pg pg-extras"><h1 class="h1" data-focus>附录速查表</h1>' +
        '<div class="empty">' + maro('expect', 72) + '<p>附录没有加载出来，刷新试试</p></div></div>');
      return;
    }
    if (arg && secs.some(function (s) { return s.id === arg; })) secId = arg;
    var sec = secs.filter(function (s) { return s.id === secId; })[0] || secs[0];
    secId = sec.id;
    var serifLead = (sec.id === 'particles' || sec.id === 'question');
    var greet = sec.id === 'greet';
    var polite = sec.id === 'polite' && sec.groups;
    var mob = window.innerWidth < 768;
    var table, cards = '';
    var rowCount = sec.rows ? sec.rows.length : 0;

    if (polite) {
      table = politeHTML(sec);
      rowCount = sec.groups.reduce(function (n, g) { return n + g.rows.length; }, 0);
    } else if (greet) {
      table = '<div class="xtable-wrap"><table class="xtable"><thead><tr><th class="xspk"></th>' +
        sec.head.map(function (x) { return '<th>' + h(x) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        sec.rows.map(function (r, ri) {
          return '<tr style="--ri:' + Math.min(ri, 14) + '"><td class="xspk"><button type="button" class="spk" data-act="speak" data-text="' + h(r[0]) + '" aria-label="朗读 ' + h(r[0]) + '">' + SPK_SVG + '</button></td>' +
            r.map(function (c, ci) { return '<td' + (ci === 0 ? ' class="xc0"' : '') + '>' + h(c) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>';
    } else {
      table = '<div class="xtable-wrap"><table class="xtable' + (serifLead ? ' serif-lead' : '') + '"><thead><tr>' +
        sec.head.map(function (x) { return '<th>' + h(x) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        sec.rows.map(function (r, ri) {
          return '<tr style="--ri:' + Math.min(ri, 14) + '">' + r.map(function (c, ci) { return '<td' + (ci === 0 ? ' class="xc0"' : '') + '>' + h(c) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>';
    }

    if (!polite) {
      cards = '<div class="xcards">' + sec.rows.map(function (r, ri) {
        var rest = r.slice(1).map(function (c, i) {
          var lab = sec.head[i + 1] || '';
          return '<div class="xcr"><dt>' + h(lab) + '</dt><dd>' + h(c) + '</dd></div>';
        }).join('');
        return '<div class="xcard" style="--ri:' + Math.min(ri, 10) + '">' +
          (greet ? '<button type="button" class="spk xcard-spk" data-act="speak" data-text="' + h(r[0]) + '" aria-label="朗读 ' + h(r[0]) + '">' + SPK_SVG + '</button>' : '') +
          '<div class="xcard-lead' + (serifLead ? ' serif-lead' : '') + '">' + h(r[0]) + '</div>' +
          '<dl>' + rest + '</dl></div>';
      }).join('') + '</div>';
    }

    setView('<div class="pg pg-extras">' +
      '<h1 class="h1" data-focus>附录速查表</h1>' +
      '<p class="sub">助词、动词变形、形容词变形、敬体简体、疑问词、数量词、寒暄语——复习时卡住了就翻这里。</p>' +
      '<div class="xchips" role="tablist" aria-label="附录分类">' +
        secs.map(function (s) {
          var on = s.id === sec.id;
          return '<button type="button" class="xchip" role="tab" id="xt-' + s.id + '" data-act="x-sec" data-id="' + s.id + '"' +
            ' aria-selected="' + on + '" aria-controls="xpanel" tabindex="' + (on ? '0' : '-1') + '">' + h(XC_LABEL[s.id] || s.title) + '</button>';
        }).join('') +
      '</div>' +
      '<div id="xpanel" role="tabpanel" aria-labelledby="xt-' + sec.id + '">' +
        '<p class="xdesc">' + h(sec.desc || '') + '</p>' +
        (polite || !mob ? table : cards) +
        '<p class="xfoot">共 ' + rowCount + ' 行</p>' +
      '</div>' +
      '</div>');
  }

  /* ---------- 9.9 导入导出 ---------- */
  function renderData() {
    rollDay();
    var learnedN = Object.keys(S.learned).length;
    var mastered = masteredCount(S);
    var si = streakInfo();
    var notesN = Object.keys(S.notes).filter(function (k) { return String(S.notes[k] || '').trim(); }).length;
    var customN = (S.custom || []).length;
    var mistakesN = (S.mistakes || []).length;
    var today = new Date();
    var dateStr = today.getFullYear() + '-' + pad2(today.getMonth() + 1) + '-' + pad2(today.getDate());
    var imp = IMPORT_RESULT;

    setView('<div class="pg pg-data">' +
      '<h1 class="h1" data-focus>导入 · 导出 · 备份</h1>' +
      '<p class="sub">所有数据只存在你这台设备的浏览器里，不会上传。换设备前先导出备份。</p>' +
      (imp ? '<div class="impcard">已恢复备份 · 已染 ' + imp.after.learned + ' 课（' + (imp.after.learned - imp.before.learned >= 0 ? '+' : '') +
        (imp.after.learned - imp.before.learned) + '）· 掌握 ' + imp.after.mastered + ' 词</div>' : '') +
      '<div class="sumcard">' +
        '<p class="eyebrow">当前进度</p>' +
        '<p class="sum-line">已染 ' + learnedN + ' 课 · 掌握 ' + mastered + ' 词 · 连击 ' + si.current + ' 天 · 笔记 ' + notesN + ' 条</p>' +
        '<p class="sum-meta">数据生成于 <span class="mono">' + dateStr + '</span> · 共 ' + wordList().length + ' 个单词（含 ' + customN + ' 条自建）· 错题本 ' + mistakesN + ' 道</p>' +
      '</div>' +
      '<div class="datagrid">' +
        '<div class="card dcard">' +
          '<h2 class="dcard-h">备份与恢复</h2>' +
          '<p class="hint">导出文件包含：学习进度、单词复习记录、自建生词本、各课原文笔记、错题本与偏好设置。</p>' +
          '<button type="button" class="btn primary block" data-act="export">导出全部数据 (.json)</button>' +
          '<label class="btn ghost block" for="impfile">从备份文件恢复</label>' +
          '<input type="file" id="impfile" class="file" accept=".json,application/json" aria-label="选择备份文件">' +
        '</div>' +
        '<div class="card dcard">' +
          '<h2 class="dcard-h">生词本导入</h2>' +
          '<p class="hint">每行一个词，用空格或 Tab 分隔：<span class="mono">日文　假名　中文</span>；只有两段时会自动判断。适合把教材单词表按课录进来。</p>' +
          '<textarea class="noteta" id="custombox" placeholder="例：&#10;図書館　としょかん　图书馆&#10;読みます　よみます　读" aria-label="生词本导入内容"></textarea>' +
          '<div class="cust-foot">' +
            '<button type="button" class="btn ghost" data-act="add-custom">添加到生词本</button>' +
            '<span class="hint">当前共 ' + customN + ' 条自建生词</span>' +
          '</div>' +
        '</div>' +
        '<div class="card dcard prefcard">' +
          '<h2 class="dcard-h">偏好设置</h2>' +
          '<div class="prefrow">' +
            '<div class="pref-t"><b>夜染主题</b><span>深色护眼，晚上复习不刺眼。也可以点顶栏的月亮按钮快速切换。</span></div>' +
            '<button type="button" class="switch" role="switch" aria-checked="' + (S.theme === 'night') + '" data-act="toggle-theme" aria-label="夜染主题"><i></i></button>' +
          '</div>' +
          '<div class="prefrow">' +
            '<div class="pref-t"><b>闪卡自动发音</b><span>翻到新卡时自动朗读日文（依赖系统日语语音包，可在闪卡页右上角随时开关）。</span></div>' +
            '<button type="button" class="switch" role="switch" aria-checked="' + autoSpeakOn() + '" data-act="toggle-autospeak" aria-label="闪卡自动发音"><i></i></button>' +
          '</div>' +
          '<div class="prefrow">' +
            '<div class="pref-t"><b>游戏音效</b><span>答对、升级、落章时的合成提示音（浏览器实时合成，不加载外部文件）。</span></div>' +
            '<button type="button" class="switch" role="switch" aria-checked="' + sfxOn() + '" data-act="toggle-sfx" aria-label="游戏音效"><i></i></button>' +
          '</div>' +
          '<div class="prefrow">' +
            '<div class="pref-t"><b>减弱动效</b><span>关闭入场、冲击波、粒子彩纸、翻卡与 3D 倾斜等装饰动效，只保留必要状态变化。默认关闭，保持完整动效演出。</span></div>' +
            '<button type="button" class="switch" role="switch" aria-checked="' + reduced() + '" data-act="toggle-reduce-motion" aria-label="减弱动效"><i></i></button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="danger">' +
        '<h2 class="danger-h">危险区</h2>' +
        '<p class="hint" style="margin-top:6px">以下操作不可恢复，建议先导出备份。清空自建生词只会移除你自己录入的词，不影响 24 课进度。</p>' +
        '<div class="danger-acts">' +
          (mistakesN ? '<button type="button" class="btn danger" data-act="clear-mistakes">清空错题本</button>' : '') +
          (customN ? '<button type="button" class="btn danger" data-act="clear-custom">清空自建生词</button>' : '') +
          '<button type="button" class="btn danger" data-act="reset">清空全部学习数据</button>' +
        '</div>' +
      '</div>' +
      '<div class="srcbox">' +
        '<h2 class="dcard-h">关于内容来源</h2>' +
        '<p>' + h(SOURCE_NOTE) + '</p>' +
      '</div>' +
      '</div>');
  }
  function exportData() {
    try {
      var payload = { v: 2, exportedAt: new Date().toISOString(), data: S };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'jp-review-backup-' + dayKey() + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1500);
      toast('已导出备份文件');
    } catch (e) {
      toast('导出失败，请换一个浏览器试试');
    }
  }
  function handleImportFile(input) {
    var f = input.files && input.files[0];
    if (!f) return;
    var fr = new FileReader();
    fr.onload = function () {
      input.value = '';
      var d = null;
      try {
        var p = JSON.parse(String(fr.result));
        d = (p && p.data) || p;
        if (!d || typeof d !== 'object' || !('words' in d)) throw new Error('bad');
      } catch (e) {
        toast('文件格式不正确，恢复失败');
        return;
      }
      var next = norm(d);
      var before = { learned: Object.keys(S.learned).length, mastered: masteredCount(S) };
      var after = { learned: Object.keys(next.learned).length, mastered: masteredCount(next) };
      dialog({
        title: '从备份文件恢复',
        body: '导入会用备份覆盖当前进度（现在已染 ' + before.learned + ' 课，备份里 ' + after.learned + ' 课），继续？',
        ok: '导入并覆盖',
        danger: true,
        onOk: function () {
          S = next;
          save();
          IMPORT_RESULT = { before: before, after: after };
          toast('已恢复备份');
          refreshData();
        }
      });
    };
    fr.onerror = function () { input.value = ''; toast('文件格式不正确，恢复失败'); };
    try { fr.readAsText(f); } catch (e) { toast('文件格式不正确，恢复失败'); }
  }
  /* 数据页的页内刷新：在导入导出页就地丝滑换入，否则回数据页 */
  function refreshData() {
    if (CUR && CUR.name === 'data') {
      vtSwap(function () { swapMark('data', 0); renderData(); paintChrome(); });
    } else {
      go('#/data');
      paintChrome();
    }
  }
  function addCustom() {
    var box = $('#custombox');
    if (!box) return;
    var text = box.value || '';
    var added = 0, dup = 0;
    var seen = {};
    (S.custom || []).forEach(function (c) {
      seen[c.w + '\u0001' + (c.k || '') + '\u0001' + (c.m || '')] = 1;
    });
    String(text).split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (!line) return;
      var parts = line.split(/[\t,，]+|\s+/).filter(Boolean);
      if (!parts.length) return;
      var w = parts[0], k = '', m = '';
      if (parts.length >= 3) { k = parts[1]; m = parts.slice(2).join(' '); }
      else if (parts.length === 2) {
        if (/^[\u3040-\u30ffー]+$/.test(parts[1])) k = parts[1]; else m = parts[1];
      }
      var sig = w + '\u0001' + k + '\u0001' + m;
      if (seen[sig]) { dup++; return; }
      seen[sig] = 1;
      S.custom.push({ w: w, k: k, m: m });
      added++;
    });
    if (!added && !dup) { toast('没有识别到可添加的单词'); return; }
    save();
    toast('已添加 ' + added + ' 个生词' + (dup ? '，跳过 ' + dup + ' 个重复' : ''));
    refreshData();
  }
  function clearCustom() {
    var n = (S.custom || []).length;
    if (!n) return;
    dialog({
      title: '清空自建生词',
      body: '确定要清空 ' + n + ' 条自建生词吗？此操作不可恢复。',
      ok: '清空自建生词',
      danger: true,
      onOk: function () {
        S.custom = [];
        Object.keys(S.words).forEach(function (k) { if (k.charAt(0) === 'c') delete S.words[k]; });
        save();
        toast('已清空自建生词');
        refreshData();
      }
    });
  }
  function clearMistakes() {
    var n = (S.mistakes || []).length;
    if (!n) return;
    dialog({
      title: '清空错题本',
      body: '确定要清空 ' + n + ' 道错题吗？此操作不可恢复。',
      ok: '清空错题本',
      danger: true,
      onOk: function () {
        S.mistakes = [];
        save();
        toast('已清空错题本');
        refreshData();
      }
    });
  }
  function resetAll() {
    dialog({
      title: '清空全部学习数据',
      body: '确定要清空全部学习数据吗？包括已学课程、单词复习记录、语法点亮与笔记。建议先导出备份。',
      ok: '清空全部数据',
      danger: true,
      onOk: function () {
        S = blank();
        save();
        IMPORT_RESULT = null;
        JUST = null;
        toast('已重置');
        go('#/home');
      }
    });
  }

  /* =====================================================================
     10 · 里程碑与庆祝（仅 3 类：落章 / 满分 / 里程碑）
     ===================================================================== */
  function checkMilestones(si) {
    var fired = [];
    function hit(key, msg) {
      if (S.milestones[key]) return;
      S.milestones[key] = Date.now();
      fired.push(msg);
    }
    if (STREAK_MSG[si.current]) hit('streak' + si.current, STREAK_MSG[si.current]);
    UNITS.forEach(function (u) {
      var done = LESSONS.filter(function (l) { return l.n >= u.from && l.n <= u.to; })
        .every(function (l) { return !!S.learned[l.n]; });
      if (done) hit('unit' + u.id, '第 ' + u.id + ' 单元四块布全部入缸');
    });
    if (Object.keys(S.learned).length >= LESSONS.length) hit('all24', '24 课全染完，可以开始巩固了');
    var mastered = masteredCount(S);
    if (mastered >= 50) hit('words50', '掌握 50 词 · 染透了一半');
    if (mastered >= 100) hit('words100', '掌握 100 词 · 染透了一整缸');
    if (Object.keys(S.gRead).length >= TOTAL_GRAMMAR) hit('grammar72', '72 个语法点全部读过，底子打好了');
    if (!fired.length) return;
    save();
    if (CUR) paintChrome();
    fired.forEach(function (msg, i) {
      setTimeout(function () {
        toast(msg);
        live(msg);
        var b = document.getElementById('topbubble');
        if (b) { b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
        if (b) burstFrom(b, 12);
      }, i * 2100);
    });
  }

  /* =====================================================================
     11 · 事件委托
     ===================================================================== */
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');

    switch (act) {
      case 'speak':
        e.preventDefault();
        speak(el.getAttribute('data-text') || '', el);
        return;
      case 'kana-say':
        kanaSay(el);
        return;
      case 'kana-tab': {
        var tab = el.getAttribute('data-tab');
        if (!tab || tab === kanaTab) return;
        var ktabs = KTABS();
        var ki0 = 0, ki1 = 0;
        ktabs.forEach(function (t, i) { if (t.id === kanaTab) ki0 = i; if (t.id === tab) ki1 = i; });
        var kdir = ki1 >= ki0 ? 1 : -1;
        kanaTab = tab;
        FOCUS_AFTER = '#kt-' + tab;
        vtSwap(function () { swapMark('kana', kdir); renderKana(); }, kdir);
        return;
      }
      case 'start-review':
        startReview();
        return;
      case 'end-review':
        go('#/words');
        return;
      case 'flip':
        flipCard();
        return;
      case 'flash-show':
        flipCard();
        return;
      case 'flash-grade':
        gradeFlash(el.getAttribute('data-ok') === '1');
        return;
      case 'word-filter': {
        var f = el.getAttribute('data-f') || 'all';
        if (f === wordFilter) return;
        wordFilter = f;
        FOCUS_AFTER = '.fchip[data-f="' + f + '"]';
        vtSwap(function () { swapMark('words', 0); renderWords(); }, 0);
        return;
      }
      case 'clear-word': {
        wordQuery = '';
        var inp = $('#wordsearch');
        if (inp) inp.value = '';
        applyWordSearch();
        if (inp) inp.focus();
        return;
      }
      case 'due-chip':
        if (dueWords().length) startReview(); else go('#/words');
        return;
      case 'streak-chip':
        if (location.hash === '#/home') gotoDyeCal(); else { go('#/home'); setTimeout(gotoDyeCal, 90); }
        return;
      case 'mark-learned': {
        var n = parseInt(el.getAttribute('data-n'), 10);
        if (!n) return;
        if (S.learned[n]) unmarkLearned(n); else markLearned(n);
        return;
      }
      case 'say-grammar': {
        var ln = parseInt(el.getAttribute('data-n'), 10);
        var l = LESSON_MAP[ln];
        if (l) speak(l.grammar.map(function (g) { return String(g.p).replace(/～/g, ''); }).join('、'), el);
        return;
      }
      case 'say-ex': {
        var key = el.getAttribute('data-key');
        speak(el.getAttribute('data-text') || '', el);
        if (key && !S.gHeard[key]) {
          S.gHeard[key] = Date.now();
          markActive();
          paintGState(key);
        }
        return;
      }
      case 'say-note': {
        var nn = el.getAttribute('data-n');
        var txt = String(S.notes[nn] || '');
        if (!txt.trim()) { toast('这里还没有内容'); return; }
        speak(txt.slice(0, 400), el);
        return;
      }
      case 'quiz-start':
        startQuiz(el.getAttribute('data-type') || 'word', el.getAttribute('data-n'), el.getAttribute('data-diff') || quizDiff);
        return;
      case 'quiz-diff': {
        var qd = el.getAttribute('data-diff');
        if (!qd || !WORD_DIFF_NAME[qd] || qd === quizDiff) return;
        quizDiff = qd;
        vtSwap(function () { renderQuizEntry(); }, 0, function () {
          var nb = document.querySelector('.diff-btn[data-diff="' + qd + '"]');
          if (nb) { try { nb.focus({ preventScroll: true }); } catch (e) { nb.focus(); } }
        });
        live('单词难度已切换为' + WORD_DIFF_NAME[qd]);
        return;
      }
      case 'quiz-opt':
        answerQuiz(el.getAttribute('data-v'));
        return;
      case 'quiz-next':
        quizNext();
        return;
      case 'quiz-again':
        if (QUIZ) startQuiz(QUIZ.type, QUIZ.lessonN, QUIZ.diff);
        return;
      case 'end-quiz':
        go('#/quiz');
        return;
      case 'acc-toggle':
        toggleAcc(el);
        return;
      case 'gram-lesson':
        gramGotoLesson(parseInt(el.getAttribute('data-n'), 10));
        return;
      case 'gram-clear': {
        gramQuery = '';
        var gi = $('#gramsearch');
        if (gi) gi.value = '';
        vtSwap(function () { paintGrammarResults(); });
        if (gi) gi.focus();
        return;
      }
      case 'x-sec': {
        var id = el.getAttribute('data-id');
        if (!id || id === secId) return;
        var xs = window.EXTRAS || [];
        var xi0 = 0, xi1 = 0;
        xs.forEach(function (s, i) { if (s.id === secId) xi0 = i; if (s.id === id) xi1 = i; });
        var xdir = xi1 >= xi0 ? 1 : -1;
        secId = id;
        FOCUS_AFTER = '#xt-' + id;
        vtSwap(function () { swapMark('extras', xdir); renderExtras(); }, xdir);
        return;
      }
      case 'export':
        exportData();
        return;
      case 'add-custom':
        addCustom();
        return;
      case 'clear-custom':
        clearCustom();
        return;
      case 'clear-mistakes':
        clearMistakes();
        return;
      case 'toggle-theme': {
        S.theme = S.theme === 'night' ? 'day' : 'night';
        save();
        applyTheme(true);
        syncPrefs();
        toast(S.theme === 'night' ? '已切换到夜染主题' : '已切换到日染主题');
        return;
      }
      case 'toggle-autospeak': {
        S.prefs = S.prefs || {};
        S.prefs.autoSpeak = !autoSpeakOn();
        save();
        syncPrefs();
        toast(autoSpeakOn() ? '已开启闪卡自动发音' : '已关闭闪卡自动发音');
        if (autoSpeakOn() && CUR && CUR.name === 'words' && CUR.arg === 'review' && REVIEW && !REVIEW.revealed) {
          var cq = REVIEW.queue[REVIEW.idx];
          if (cq) autoSpeakCard(cq);
        }
        return;
      }
      case 'toggle-sfx': {
        S.prefs = S.prefs || {};
        S.prefs.sfx = !sfxOn();
        save();
        syncPrefs();
        if (sfxOn()) { ensureAudio(); sfx('good'); }
        toast(sfxOn() ? '已开启游戏音效' : '已关闭游戏音效');
        return;
      }
      case 'toggle-reduce-motion': {
        S.prefs = S.prefs || {};
        S.prefs.reduceMotion = !reduced();
        save();
        applyMotion();
        syncPrefs();
        toast(reduced() ? '已开启减弱动效' : '已恢复完整动效演出');
        return;
      }
      case 'skip-main': {
        var target = document.querySelector('#view [data-focus]') || document.querySelector('#view h1') || $('#view');
        if (target) { if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1'); try { target.focus(); } catch (e) {} }
        return;
      }
      case 'reset':
        resetAll();
        return;
      case 'open-more':
        openDrawer();
        return;
      case 'close-more':
        closeDrawer();
        return;
    }
  });

  /* 对话框按钮 */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-dlg]') : null;
    if (!t) return;
    if (t.getAttribute('data-dlg') === 'ok') dialogAnswer(true);
    else dialogAnswer(false);
  });

  /* 输入事件 */
  var gTimer = null, gWordTimer = null;
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t) return;
    if (t.getAttribute && t.getAttribute('data-note') !== null && t.getAttribute('data-note') !== undefined && t.tagName === 'TEXTAREA') {
      var n = t.getAttribute('data-note');
      if (n) { S.notes[n] = t.value; save(); }
      return;
    }
    if (t.id === 'wordsearch') {
      wordQuery = t.value;
      clearTimeout(gWordTimer);
      gWordTimer = setTimeout(applyWordSearch, 120);
      var clr = document.querySelector('.s-clear[data-act="clear-word"]');
      if (clr) clr.hidden = !wordQuery;
      return;
    }
    if (t.id === 'gramsearch') {
      gramQuery = t.value;
      var gc = $('#gram-clear');
      if (gc) gc.hidden = !gramQuery;
      clearTimeout(gTimer);
      gTimer = setTimeout(function () { paintGrammarResults(true); }, 120);
      return;
    }
  });

  /* 文件选择（导入） */
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t && t.id === 'impfile') handleImportFile(t);
  });

  /* 键盘 */
  document.addEventListener('keydown', function (e) {
    ensureAudio();
    var key = e.key;
    var tag = (e.target && e.target.tagName) ? e.target.tagName : '';
    var typing = (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT');
    var isSearch = (e.target && (e.target.id === 'wordsearch' || e.target.id === 'gramsearch'));

    /* 对话框：Esc 取消 + 焦点锁 */
    if (DIALOG) {
      if (key === 'Escape') { e.preventDefault(); dialogAnswer(false); return; }
      if (key === 'Tab') { trapTab(DIALOG.wrap, e); return; }
    }
    /* 抽屉：Esc 关闭 + 焦点锁 */
    if (DRAWER_OPEN) {
      if (key === 'Escape') { e.preventDefault(); closeDrawer(); return; }
      if (key === 'Tab') { var sh = document.querySelector('#drawer .sheet'); if (sh) trapTab(sh, e); return; }
    }
    if (DIALOG || DRAWER_OPEN) return;

    /* / 聚焦搜索 */
    if (key === '/' && !typing && CUR) {
      var s = (CUR.name === 'words') ? $('#wordsearch') : (CUR.name === 'grammar' ? $('#gramsearch') : null);
      if (s) { e.preventDefault(); s.focus(); return; }
    }

    /* Photoshop 闪卡 */
    if (CUR && CUR.name === 'words' && CUR.arg === 'review' && REVIEW && !typing) {
      if (key === 'Escape') { e.preventDefault(); go('#/words'); return; }
      if (key === ' ' || key === 'Spacebar') {
        e.preventDefault();
        if (!REVIEW.revealed) flipCard();
        return;
      }
      if (REVIEW.revealed && (key === '1' || key === '2')) {
        e.preventDefault();
        gradeFlash(key === '2');
        return;
      }
    }

    /* 测验 */
    if (CUR && CUR.name === 'quiz' && CUR.arg === 'session' && QUIZ && !QUIZ.done && !typing) {
      if (key === 'Escape') { e.preventDefault(); go('#/quiz'); return; }
      if (!QUIZ.done && QUIZ.picked === null && /^[1-4]$/.test(key)) {
        var q = QUIZ.qs[QUIZ.idx];
        if (q && q.opts[+key - 1] !== undefined) { e.preventDefault(); answerQuiz(q.opts[+key - 1]); return; }
      }
      if (key === 'Enter' && QUIZ.picked !== null) { e.preventDefault(); quizNext(); return; }
    }
  });

  /* 按下涟漪（只作用于可点控件，不拦截原有点击委托） */
  var RIP_SEL = '.btn,.nv,.qcard-btn,.opt,.fchip,.xchip,.tab,.lchip,.kcell,.sheetc,.qcard,.lcard,.pager-a,.nextlink,.acc-h,.switch,.spk,.task';
  document.addEventListener('pointerdown', function (e) {
    ensureAudio();
    if (reduced() || !e.clientX) return;
    var host = e.target && e.target.closest ? e.target.closest(RIP_SEL) : null;
    if (!host || host.disabled) return;
    var r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var size = Math.round(Math.max(r.width, r.height) * 2.1);
    var sp = document.createElement('span');
    sp.className = 'rip';
    sp.setAttribute('aria-hidden', 'true');
    sp.style.width = sp.style.height = size + 'px';
    sp.style.left = (e.clientX - r.left - size / 2) + 'px';
    sp.style.top = (e.clientY - r.top - size / 2) + 'px';
    host.appendChild(sp);
    setTimeout(function () { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 620);
  }, { passive: true });

  /* 3D 倾斜：鼠标跟随的轻微立体旋转（仅精细指针 + 非减弱动效） */
  var TILT_SEL = '.qcard,.qcard-btn,.flash,.lvlcard';
  var TILT_CUR = null;
  var TILT_OK = false;
  try { TILT_OK = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  document.addEventListener('pointermove', function (e) {
    if (!TILT_OK || reduced() || (e.pointerType && e.pointerType !== 'mouse')) return;
    var el = e.target && e.target.closest ? e.target.closest(TILT_SEL) : null;
    if (el && el.closest('.lvl-overlay')) el = null;
    if (TILT_CUR && TILT_CUR !== el) { TILT_CUR.style.transform = ''; TILT_CUR = null; }
    if (!el) return;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var px = (e.clientX - r.left) / r.width - 0.5;
    var py = (e.clientY - r.top) / r.height - 0.5;
    TILT_CUR = el;
    el.style.transform = 'perspective(900px) rotateX(' + (-py * 9).toFixed(2) + 'deg) rotateY(' + (px * 11).toFixed(2) + 'deg) translateY(-2px)';
  }, { passive: true });
  document.addEventListener('pointerout', function (e) {
    if (TILT_CUR && !(e.relatedTarget && TILT_CUR.contains(e.relatedTarget))) {
      TILT_CUR.style.transform = '';
      TILT_CUR = null;
    }
  }, { passive: true });

  /* 卡片光标跟随高光：把指针坐标写进 --mx / --my，由 CSS 做径向光斑 */
  var SPOT_SEL = '.card,.gm,.qcard,.qcard-btn,.acc,.res,.qdone,.sumcard,.blk-week,.blk-next,.rs';
  document.addEventListener('pointermove', function (e) {
    if (reduced() || (e.pointerType && e.pointerType !== 'mouse')) return;
    var el = e.target && e.target.closest ? e.target.closest(SPOT_SEL) : null;
    if (!el) return;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    el.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
    el.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
  }, { passive: true });

  /* 滚动：顶栏底边 */
  window.addEventListener('scroll', function () {
    var tb = $('#topbar');
    if (tb) tb.classList.toggle('scrolled', (window.scrollY || window.pageYOffset || 0) > 8);
  }, { passive: true });

  /* 断点切换重渲染（表格 ⇄ 卡列表） */
  var lastBp = -1, bpTimer = null, navResizeT = null;
  function breakpoint() { return window.innerWidth < 768 ? 0 : (window.innerWidth < 1024 ? 1 : 2); }
  window.addEventListener('resize', function () {
    /* 侧栏底块几何随宽度变化（42px ↔ 46px 行高），重排一次直接到位 */
    if (CUR) {
      clearTimeout(navResizeT);
      navResizeT = setTimeout(function () {
        if (!CUR) return;
        NAV_IND.y = null;
        paintNav(metaOf(CUR));
      }, 100);
    }
    var b = breakpoint();
    if (b === lastBp) return;
    lastBp = b;
    clearTimeout(bpTimer);
    bpTimer = setTimeout(function () {
      if (CUR && !REVIEW && !QUIZ) router();
    }, 120);
  }, { passive: true });

  /* =====================================================================
     12 · 启动
     ===================================================================== */
  function gotoDyeCal() {
    var el = document.querySelector('.dyecal');
    if (!el) return;
    var y = el.getBoundingClientRect().top + (window.pageYOffset || 0) - 90;
    try { window.scrollTo({ top: Math.max(0, y), behavior: reduced() ? 'auto' : 'smooth' }); }
    catch (e) { window.scrollTo(0, Math.max(0, y)); }
  }

  function boot() {
    var prevVisit = S.lastVisit || 0;
    var cold = isColdStart();
    /* 首次进场：侧栏滑入 + 导航逐项落位 + 顶栏/底栏入场（1.5s 后撤掉标记，避免影响后续切换） */
    var rootEl = document.documentElement;
    applyMotion();
    if (!reduced()) {
      rootEl.classList.add('boot-in');
      setTimeout(function () { rootEl.classList.remove('boot-in'); }, 1500);
    }
    applyTheme(false);
    rollDay();
    buildDrawer();
    lastBp = breakpoint();
    fxInit();

    window.addEventListener('hashchange', router);
    if (!location.hash || location.hash === '#' || location.hash === '#/') {
      try { history.replaceState(null, '', '#/home'); }
      catch (e) { location.hash = '#/home'; }
    }
    router();

    if (!cold && prevVisit && dayKey(new Date(prevVisit)) !== dayKey()) {
      setTimeout(function () { toast('欢迎回来，今天的颜色配好了。'); }, 700);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})();
