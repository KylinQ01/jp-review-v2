/* QA 预设脚本（仅测试用，不随站点发布） */
(function () {
  var DAY = 86400000, now = Date.now();
  function key(ts) { var d = new Date(ts); var m = d.getMonth() + 1, dd = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (dd < 10 ? '0' + dd : dd); }

  /* 依据题库反查正确答案 */
  function correctFor(stem) {
    var all = [].concat(window.LESSONS_1 || [], window.LESSONS_2 || [], window.LESSONS_3 || [], window.LESSONS_4 || []);
    var kmap = {};
    if (window.KANA && window.KANA.tabs) {
      window.KANA.tabs.forEach(function (t) {
        t.rows.forEach(function (r) {
          var rs = [], i;
          for (i = 0; i < r.cells.length; i++) if (r.cells[i] && r.cells[i].r) rs.push(r.cells[i].r);
          var out = [], ri = 0;
          i = 0;
          while (i < r.cells.length) {
            var c = r.cells[i];
            if (!c || !c.k) { i++; continue; }
            var nx = r.cells[i + 1];
            if (nx && /^[ゃゅょ]$/.test(nx.k)) { out.push({ k: c.k + nx.k, r: rs[ri++] || '' }); i += 2; }
            else { out.push({ k: c.k, r: rs[ri++] || '' }); i++; }
          }
          out.forEach(function (c) { kmap[c.k] = c.r; });
        });
      });
    }
    stem = String(stem || '').trim();
    if (kmap[stem]) return kmap[stem];
    var i, j, w;
    for (i = 0; i < all.length; i++) for (j = 0; j < all[i].words.length; j++) {
      w = all[i].words[j];
      if (w.w === stem) return w.m;
    }
    for (i = 0; i < all.length; i++) for (j = 0; j < all[i].words.length; j++) {
      w = all[i].words[j];
      if (w.m === stem) return w.w;
    }
    for (i = 0; i < all.length; i++) for (j = 0; j < all[i].grammar.length; j++) {
      var g = all[i].grammar[j];
      for (var e = 0; e < g.ex.length; e++) if (g.ex[e][0] === stem) return g.ex[e][1];
    }
    return null;
  }
  window.__CORRECT = correctFor;
  /* 全部答对（用于验证满分印章） */
  window.__ANSWER_ALL = function () {
    var n = 0;
    for (var k = 0; k < 15; k++) {
      var opts = document.querySelectorAll('.opt');
      if (!opts.length) break;
      var stemEl = document.querySelector('.qz-stem');
      var stem = stemEl ? stemEl.textContent : '';
      var ans = correctFor(stem);
      var target = null;
      for (var i = 0; i < opts.length; i++) if (opts[i].getAttribute('data-v') === ans) target = opts[i];
      if (!target) target = opts[0];
      target.click();
      n++;
      var nx = document.querySelector('[data-act="quiz-next"]');
      if (nx) nx.click();
      if (document.querySelector('.qdone')) break;
    }
    return 'answered ' + n;
  };
  /* 全部答错（用于验证错题清单） */
  window.__WRONG_ALL = function () {
    var n = 0;
    for (var k = 0; k < 15; k++) {
      var opts = document.querySelectorAll('.opt');
      if (!opts.length) break;
      var stemEl = document.querySelector('.qz-stem');
      var stem = stemEl ? stemEl.textContent : '';
      var ans = correctFor(stem);
      var target = null;
      for (var i = 0; i < opts.length; i++) if (opts[i].getAttribute('data-v') !== ans) { target = opts[i]; break; }
      if (!target) target = opts[0];
      target.click();
      n++;
      var nx = document.querySelector('[data-act="quiz-next"]');
      if (nx) nx.click();
      if (document.querySelector('.qdone')) break;
    }
    return 'wronged ' + n;
  };
  /* 闪卡全对直到结算 */
  window.__FLASH_ALL = function () {
    var n = 0;
    for (var k = 0; k < 60; k++) {
      var show = document.querySelector('[data-act="flash-show"]');
      if (show) show.click();
      var g = document.querySelector('[data-act="flash-grade"][data-ok="1"]');
      if (!g) break;
      g.click();
      n++;
    }
    return 'graded ' + n;
  };
  /* 闪卡全错直到结算 */
  window.__FLASH_BAD = function () {
    var n = 0;
    for (var k = 0; k < 60; k++) {
      var show = document.querySelector('[data-act="flash-show"]');
      if (show) show.click();
      var g = document.querySelector('[data-act="flash-grade"][data-ok="0"]');
      if (!g) break;
      g.click();
      n++;
    }
    return 'graded-wrong ' + n;
  };

  /* 进行中：已染 1-7 课，12 词到期，6 天连击（今日未学 → pending），kana 已掌握 10 个 */
  window.__PRESET_MID = function () {
    var S = {
      words: {}, learned: {}, kana: {}, quiz: { taken: 120, right: 94 }, days: {}, notes: { '7': '第 7 课 基本课文：形容词的过去式。\nきのうは 暑かったです。' },
      custom: [{ w: '図書館', k: 'としょかん', m: '图书馆' }],
      v: 2, daily: { date: '', cards: 0, quizzes: 0, goalCards: 0, goalSource: 'none' },
      gRead: {}, gHeard: {}, streakBest: 9, milestones: {}, theme: 'day', lastVisit: 0
    };
    for (var n = 1; n <= 7; n++) S.learned[n] = now - (9 - n) * DAY;
    for (var n2 = 1; n2 <= 7; n2++) {
      for (var gi = 0; gi < 3; gi++) {
        if (n2 === 7 && gi === 2) continue;
        S.gRead[n2 + '-' + gi] = now - (9 - n2) * DAY - 1000;
      }
    }
    /* 第 6 课三块语法今天读过 → 今日「读一课」已完成 */
    for (var gi6 = 0; gi6 < 3; gi6++) S.gRead['6-' + gi6] = now - 3600000;
    S.gHeard['7-0'] = now - 7200000;

    function put(id, box, due) { S.words[id] = { box: box, right: box + 1, wrong: box > 3 ? 0 : 2, due: due }; }
    for (var i = 0; i < 10; i++) put('1-' + i, i < 7 ? 5 : 4, now + 20 * DAY);
    for (var i2 = 0; i2 < 10; i2++) put('2-' + i2, 4, now + 12 * DAY);
    for (var i3 = 0; i3 < 10; i3++) put('3-' + i3, i3 < 8 ? 5 : 4, now + 14 * DAY);
    for (var i4 = 0; i4 < 10; i4++) put('4-' + i4, i4 < 6 ? 5 : 4, now + 16 * DAY);
    for (var i5 = 0; i5 < 10; i5++) put('5-' + i5, 3, now + 5 * DAY);
    for (var i6 = 0; i6 < 6; i6++) put('6-' + i6, 2, now - 3600000);
    for (var i6b = 6; i6b < 10; i6b++) put('6-' + i6b, 1, now + 3 * DAY);
    for (var i7 = 0; i7 < 6; i7++) put('7-' + i7, 2, now - 7200000);
    for (var i7b = 6; i7b < 10; i7b++) put('7-' + i7b, 2, now + 3 * DAY);

    var ks = 'あいうえおかきくけこ';
    for (var k = 0; k < ks.length; k++) S.kana[ks.charAt(k)] = { right: 2, wrong: 0 };
    S.kana['さ'] = { right: 1, wrong: 1 };

    for (var d = 1; d <= 6; d++) S.days[key(now - d * DAY)] = 4 + d;

    localStorage.setItem('jph_review_v1', JSON.stringify(S));
    location.hash = '#/home';
    location.reload();
    return 'preset-mid';
  };

  /* 今日已完成：三项都完成 */
  window.__PRESET_DONE = function () {
    window.__PRESET_MID();
    var S = JSON.parse(localStorage.getItem('jph_review_v1'));
    S.days[key(now)] = 7;
    S.daily = { date: key(now), cards: 12, quizzes: 1, goalCards: 12, goalSource: 'due' };
    /* 12 个到期词挪到明天 */
    for (var i = 0; i < 6; i++) { S.words['6-' + i].due = now + DAY + 3600000; S.words['7-' + i].due = now + DAY + 3600000; }
    localStorage.setItem('jph_review_v1', JSON.stringify(S));
    location.hash = '#/home';
    location.reload();
    return 'preset-done';
  };

  /* 冷启动：全空 */
  window.__PRESET_EMPTY = function () {
    localStorage.removeItem('jph_review_v1');
    location.hash = '#/home';
    location.reload();
    return 'preset-empty';
  };

  /* 旧版 v1 数据（原站导出的形状） */
  window.__PRESET_V1 = function () {
    var S = {
      words: { '1-0': { box: 6, right: 7, wrong: 0, due: now - 1000 }, '1-1': { box: 3, right: 4, wrong: 2, due: now + 86400000 * 4 }, '5-2': { box: 2, right: 3, wrong: 1, due: now - 5000 } },
      learned: { '1': now - 86400000 * 3, '2': now - 86400000 * 2 },
      kana: { 'あ': { right: 3, wrong: 0 }, 'い': { right: 1, wrong: 0 } },
      quiz: { taken: 24, right: 17 },
      days: { '2026-12-21': 3, '2026-12-22': 5, '2026-12-23': 4 },
      notes: { '1': '旧版笔记 v1' },
      custom: [{ w: '図書館', k: 'としょかん', m: '图书馆' }]
    };
    localStorage.setItem('jph_review_v1', JSON.stringify(S));
    location.hash = '#/home';
    location.reload();
    return 'preset-v1';
  };

  /* 补充：大量记录，用于 8 题以上的测验与里程碑 */
  window.__PRESET_MILESTONE = function () {
    var S = {
      words: {}, learned: {}, kana: {}, quiz: { taken: 40, right: 30 }, days: {}, notes: {}, custom: [],
      v: 2, daily: { date: '', cards: 0, quizzes: 0, goalCards: 0, goalSource: 'none' },
      gRead: {}, gHeard: {}, streakBest: 3, milestones: { streak3: now - 86400000, streak7: now - 86400000, streak14: now - 86400000, words50: now - 86400000 }, theme: 'day', lastVisit: 0
    };
    for (var n = 1; n <= 3; n++) S.learned[n] = now - 86400000 * 4;
    for (var n2 = 1; n2 <= 3; n2++) for (var gi = 0; gi < 3; gi++) S.gRead[n2 + '-' + gi] = now - 86400000 * 4;
    for (var i = 0; i < 10; i++) S.words['1-' + i] = { box: 3, right: 3, wrong: 1, due: now + 86400000 * 2 };
    localStorage.setItem('jph_review_v1', JSON.stringify(S));
    location.hash = '#/home';
    location.reload();
    return 'preset-milestone';
  };
})();
