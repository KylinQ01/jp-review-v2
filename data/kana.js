/* 假名数据：清音 / 浊音·半浊音 / 拗音 */
window.KANA = (function () {
  function row(label, chars, romaji) {
    var cs = Array.from(chars), rs = romaji.split(' ');
    return {
      label: label,
      cells: cs.map(function (c, i) {
        return c === '*' ? { k: '', r: '' } : { k: c, r: rs[i] || '' };
      })
    };
  }
  var seion = [
    row('あ行', 'あいうえお', 'a i u e o'),
    row('か行', 'かきくけこ', 'ka ki ku ke ko'),
    row('さ行', 'さしすせそ', 'sa shi su se so'),
    row('た行', 'たちつてと', 'ta chi tsu te to'),
    row('な行', 'なにぬねの', 'na ni nu ne no'),
    row('は行', 'はひふへほ', 'ha hi fu he ho'),
    row('ま行', 'まみむめも', 'ma mi mu me mo'),
    row('や行', 'や*ゆ*よ', 'ya * yu * yo'),
    row('ら行', 'らりるれろ', 'ra ri ru re ro'),
    row('わ行', 'わ***を', 'wa * * * wo'),
    row('ん', 'ん****', 'n * * * *')
  ];
  var dakuon = [
    row('が行', 'がぎぐげご', 'ga gi gu ge go'),
    row('ざ行', 'ざじずぜぞ', 'za ji zu ze zo'),
    row('だ行', 'だぢづでど', 'da ji zu de do'),
    row('ば行', 'ばびぶべぼ', 'ba bi bu be bo'),
    row('ぱ行', 'ぱぴぷぺぽ', 'pa pi pu pe po'),
    row('ゔ', 'ゔ****', 'vu * * * *')
  ];
  var youon = [
    row('き', 'きゃきゅきょ', 'kya kyu kyo'),
    row('し', 'しゃしゅしょ', 'sha shu sho'),
    row('ち', 'ちゃちゅちょ', 'cha chu cho'),
    row('に', 'にゃにゅにょ', 'nya nyu nyo'),
    row('ひ', 'ひゃひゅひょ', 'hya hyu hyo'),
    row('み', 'みゃみゅみょ', 'mya myu myo'),
    row('り', 'りゃりゅりょ', 'rya ryu ryo'),
    row('ぎ', 'ぎゃぎゅぎょ', 'gya gyu gyo'),
    row('じ', 'じゃじゅじょ', 'ja ju jo'),
    row('び', 'びゃびゅびょ', 'bya byu byo'),
    row('ぴ', 'ぴゃぴゅぴょ', 'pya pyu pyo')
  ];
  return {
    tabs: [
      { id: 'seion', name: '清音', rows: seion },
      { id: 'dakuon', name: '浊音 · 半浊音', rows: dakuon },
      { id: 'youon', name: '拗音', rows: youon }
    ],
    all: function () {
      var out = [];
      [seion, dakuon, youon].forEach(function (rows) {
        rows.forEach(function (r) {
          r.cells.forEach(function (c) { if (c.k) out.push(c); });
        });
      });
      return out;
    }
  };
})();
