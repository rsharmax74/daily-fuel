/* Content per year. A year with its own pack (pack2028.js ...) uses it; any other year uses the base set. */
window.PACKS = window.PACKS || {};
window.DFC = {
  days: function (y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365; },
  doy: function (dt) {
    return Math.round((Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()) - Date.UTC(dt.getFullYear(), 0, 0)) / 86400000);
  },
  quote: function (y, d, hi) {
    var p = window.PACKS[y], a = p && (hi ? p.hi : p.en);
    if (a && a.length) return { cat: '', text: a[(d - 1) % a.length] };
    return hi ? quoteHi(d) : quoteFor(d);
  },
  word: function (y, d) {
    var p = window.PACKS[y];
    if (p && p.words && p.words.length) {
      var a = p.words[(d - 1) % p.words.length].split('|');
      return { word: a[0], pos: a[1], en: a[2], hi: a[3] };
    }
    return wordFor(d);
  }
};
