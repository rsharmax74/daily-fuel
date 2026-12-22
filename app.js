(function () {
  var now = new Date();
  function pickYear() {
    try {
      var s = JSON.parse(localStorage.getItem('df_year') || 'null');
      if (s && s.at === now.getFullYear() && s.y >= 2026 && s.y <= 2100) return s.y;
    } catch (e) {}
    return Math.max(2026, now.getFullYear());
  }
  var YEAR = pickYear(), DAYS = DFC.days(YEAR), SK = 'df' + String(YEAR).slice(2);
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- Saved data (kept on this phone only) ---------- */
  var data = { lang: 'en', done: {}, tasks: {}, notes: {}, badges: {} };
  try {
    var raw = localStorage.getItem(SK);
    if (raw) {
      var p = JSON.parse(raw);
      if (p && typeof p === 'object') {
        data.lang = p.lang === 'hi' ? 'hi' : 'en';
        data.done = p.done || {};
        data.tasks = p.tasks || {};
        data.notes = p.notes || {};
        data.badges = p.badges || {};
        if (p.goals) {
          for (var gk in p.goals) {
            if (p.goals[gk] && !data.tasks[gk]) data.tasks[gk] = [{ t: String(p.goals[gk]), d: p.done && p.done[gk] ? 1 : 0 }];
          }
        }
      }
    }
  } catch (e) {}
  /* Language is shared by every year */
  try {
    var gl = localStorage.getItem('df_lang');
    if (!gl) { var o27 = JSON.parse(localStorage.getItem('df27') || '{}'); gl = o27.lang; }
    if (gl === 'hi' || gl === 'en') data.lang = gl;
  } catch (e) {}
  function save() {
    try { localStorage.setItem(SK, JSON.stringify(data)); localStorage.setItem('df_lang', data.lang); } catch (e) {}
  }

  /* ---------- Which day is it? ---------- */
  var todayDay, daysToStart = 0;
  if (now.getFullYear() < YEAR) {
    todayDay = 1;
    daysToStart = Math.ceil((new Date(YEAR, 0, 1) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  } else if (now.getFullYear() > YEAR) {
    todayDay = DAYS;
  } else {
    todayDay = Math.min(DAYS, Math.round((Date.UTC(YEAR, now.getMonth(), now.getDate()) - Date.UTC(YEAR, 0, 0)) / 86400000));
  }
  var day = todayDay;

  function dateFor(d) {
    return new Date(YEAR, 0, d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  }
  function tasksOf(d) { return data.tasks[d] || []; }
  function isDone(d) {
    var t = tasksOf(d), i;
    if (t.length) { for (i = 0; i < t.length; i++) if (!t[i].d) return false; return true; }
    return !!data.done[d];
  }
  function quote(d) { return DFC.quote(YEAR, d, data.lang === 'hi'); }

  /* ---------- Digital clock ---------- */
  function tick() {
    var n = new Date(), h = n.getHours(), ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    $('hm').textContent = h + ':' + ('0' + n.getMinutes()).slice(-2);
    $('sec').textContent = ('0' + n.getSeconds()).slice(-2);
    $('ampm').textContent = ap;
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- Wallpapers: a different dark scene for every day ---------- */
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var HUES = [222, 266, 342, 18, 166, 142, 204, 34, 302, 0, 190, 250];

  function wallpaper(d) {
    var r = rng(d * 7919 + YEAR);
    var h = (HUES[d % HUES.length] + Math.floor(r() * 18) - 9 + 360) % 360;
    var id = 'w' + d;
    var top = 'hsl(' + h + ',48%,9%)';
    var bot = 'hsl(' + ((h + 24) % 360) + ',55%,3.5%)';
    var glow = 'hsl(' + h + ',75%,42%)';
    var lit = 'hsl(' + h + ',85%,68%)';
    function ridge(l) { return 'hsl(' + h + ',40%,' + l + '%)'; }
    function f(n) { return n.toFixed(1); }
    function stars(n, maxY) {
      var o = '';
      for (var i = 0; i < n; i++) {
        o += '<circle cx="' + f(r() * 400) + '" cy="' + f(r() * maxY) + '" r="' + f(0.3 + r() * 1.1) + '" fill="#fff" opacity="' + f(0.25 + r() * 0.6) + '"/>';
      }
      return o;
    }
    function glowAt(x, y, rad, op) {
      return '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(rad) + '" fill="url(#' + id + 'g)" opacity="' + (op || 1) + '"/>';
    }

    var s = '<defs>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + top + '"/><stop offset="1" stop-color="' + bot + '"/></linearGradient>' +
      '<radialGradient id="' + id + 'g"><stop offset="0" stop-color="' + glow + '" stop-opacity=".6"/><stop offset="1" stop-color="' + glow + '" stop-opacity="0"/></radialGradient>' +
      '</defs><rect width="400" height="800" fill="url(#' + id + 'b)"/>';

    var kind = d % 6, i, k, x, y;

    if (kind === 0) { /* mountains */
      var sx = 80 + r() * 240, sy = 300 + r() * 90;
      s += stars(40, 280) + glowAt(sx, sy, 210) +
        '<circle cx="' + f(sx) + '" cy="' + f(sy) + '" r="' + f(24 + r() * 18) + '" fill="' + lit + '" opacity=".55"/>';
      for (k = 0; k < 3; k++) {
        var base = 480 + k * 90, p = 'M0,800 L0,' + f(base);
        for (x = 0; x <= 400; x += 20) p += ' L' + x + ',' + f(base - (r() * 70 + (2 - k) * 22));
        s += '<path d="' + p + ' L400,800 Z" fill="' + ridge(16 - k * 5.5) + '"/>';
      }
    } else if (kind === 1) { /* city skyline */
      s += stars(50, 340) + '<ellipse cx="200" cy="600" rx="320" ry="170" fill="url(#' + id + 'g)"/>';
      for (k = 0; k < 2; k++) {
        x = -10;
        while (x < 400) {
          var w = 18 + r() * 34, hg = (k === 0 ? 90 : 50) + r() * (k === 0 ? 170 : 120), by = 800 - (k === 0 ? 170 : 0);
          var yy = by - hg;
          s += '<rect x="' + f(x) + '" y="' + f(yy) + '" width="' + f(w) + '" height="' + f(hg + 40) + '" fill="' + ridge(k === 0 ? 11 : 5) + '"/>';
          for (i = 0; i < 5; i++) {
            s += '<rect x="' + f(x + 4 + r() * (w - 9)) + '" y="' + f(yy + 8 + r() * (hg - 16)) + '" width="2" height="3" fill="' + lit + '" opacity="' + f(0.25 + r() * 0.4) + '"/>';
          }
          x += w + 2;
        }
      }
    } else if (kind === 2) { /* night sky and moon */
      s += glowAt(r() * 400, r() * 260, 190, 0.7) + stars(130, 800) + glowAt(290, 190, 120, 0.9) +
        '<circle cx="290" cy="190" r="32" fill="hsl(' + h + ',25%,88%)" opacity=".82"/>';
    } else if (kind === 3) { /* sunset over water */
      var hz = 500;
      s += stars(60, 400) + glowAt(200, hz, 230) +
        '<circle cx="200" cy="' + hz + '" r="46" fill="' + lit + '" opacity=".6"/>' +
        '<rect x="0" y="' + hz + '" width="400" height="300" fill="' + bot + '"/>';
      for (i = 0; i < 8; i++) {
        var bw = 64 - i * 6;
        s += '<rect x="' + f(200 - bw / 2) + '" y="' + f(hz + 8 + i * 14) + '" width="' + f(bw) + '" height="3" fill="' + lit + '" opacity="' + f(0.35 - i * 0.03) + '"/>';
      }
      for (i = 0; i < 14; i++) {
        y = hz + 8 + i * i * 1.9 + i * 4;
        s += '<path d="M0,' + f(y) + ' Q50,' + f(y - 4) + ' 100,' + f(y) + ' T200,' + f(y) + ' T300,' + f(y) + ' T400,' + f(y) + '" fill="none" stroke="hsl(' + h + ',60%,50%)" stroke-width="1" opacity="' + f(Math.max(0.05, 0.3 - i * 0.018)) + '"/>';
      }
    } else if (kind === 4) { /* light beams */
      s += glowAt(r() * 400, 0, 320, 0.9) + stars(30, 800);
      for (i = 0; i < 5; i++) {
        var ox = r() * 400, wd = 30 + r() * 60;
        s += '<polygon points="' + f(ox) + ',-10 ' + f(ox + wd) + ',-10 ' + f(ox + (r() - 0.5) * 380 + wd) + ',810 ' + f(ox + (r() - 0.5) * 380) + ',810" fill="#fff" opacity="' + f(0.025 + r() * 0.035) + '"/>';
      }
    } else { /* rings */
      var cx = 200 + (r() - 0.5) * 160, cy = 300 + r() * 200;
      s += glowAt(cx, cy, 260, 0.8) + stars(25, 800);
      for (i = 0; i < 9; i++) {
        s += '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + (30 + i * 38) + '" fill="none" stroke="hsl(' + h + ',60%,55%)" stroke-width="1" opacity="' + f(Math.max(0.04, 0.24 - i * 0.02)) + '"/>';
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">' + s + '</svg>';
  }

  var wall = $('wall'), wallToken = 0;
  function setWall(d, animate) {
    var layer = document.createElement('div');
    layer.className = 'layer';
    layer.innerHTML = wallpaper(d);
    wall.appendChild(layer);
    var token = ++wallToken;
    requestAnimationFrame(function () { requestAnimationFrame(function () { layer.classList.add('on'); }); });
    setTimeout(function () {
      if (token !== wallToken) return;
      var all = wall.querySelectorAll('.layer');
      for (var i = 0; i < all.length - 1; i++) all[i].remove();
    }, animate ? 800 : 50);
  }

  /* ---------- Evolving wallpaper: the scene grows with your streak ---------- */
  var TIERS = [
    { min: 0, name: 'Unlit' },
    { min: 1, name: 'Spark' },
    { min: 7, name: 'Moon' },
    { min: 30, name: 'Sunrise' },
    { min: 100, name: 'Summit' },
    { min: 365, name: 'Legend' }
  ];
  function tierOf(s) {
    var t = 0, i;
    for (i = 0; i < TIERS.length; i++) if (s >= TIERS[i].min) t = i;
    return t;
  }

  function evoSvg(t, broken, d) {
    var open = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">';
    if (broken) return open + '<rect width="400" height="800" fill="#05060a" opacity=".45"/></svg>';
    if (t < 1) return '';
    var gold = '#e8a93c', r = rng(777), s = '', i, x, y;
    var defs = '<defs>' +
      '<radialGradient id="evh"><stop offset="0" stop-color="#fff3c9" stop-opacity=".55"/><stop offset="1" stop-color="#fff3c9" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="evs" cx=".5" cy="1" r="1"><stop offset="0" stop-color="' + gold + '" stop-opacity=".6"/><stop offset=".55" stop-color="' + gold + '" stop-opacity=".14"/><stop offset="1" stop-color="' + gold + '" stop-opacity="0"/></radialGradient>' +
      '<filter id="evb" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="14"/></filter>' +
      '</defs>';
    for (i = 0; i < 16; i++) {
      s += '<circle cx="' + (r() * 400).toFixed(1) + '" cy="' + (r() * 430).toFixed(1) + '" r="' + (0.7 + r() * 1).toFixed(1) + '" fill="#fff" opacity="' + (0.7 + r() * 0.25).toFixed(2) + '"/>';
    }
    if (t >= 5) {
      for (i = 0; i < 6; i++) {
        var ax = -60 + i * 90;
        s += '<polygon points="195,-20 205,-20 ' + (ax + 40) + ',820 ' + (ax - 20) + ',820" fill="' + gold + '" opacity=".05"/>';
      }
    }
    if (t >= 4) {
      s += '<g filter="url(#evb)" fill="none" stroke-linecap="round" stroke-width="26">' +
        '<path d="M-20,120 C80,60 160,190 260,100 S380,60 430,120" stroke="hsl(160,80%,55%)" opacity=".34"/>' +
        '<path d="M-20,190 C90,140 170,250 270,170 S380,140 430,200" stroke="hsl(270,70%,62%)" opacity=".26"/>' +
        '<path d="M-20,250 C70,210 180,300 280,230 S390,215 430,260" stroke="hsl(190,80%,55%)" opacity=".2"/>' +
        '</g>';
    }
    if (t >= 3) {
      s += '<ellipse cx="200" cy="790" rx="460" ry="380" fill="url(#evs)"/>';
      var p = 'M0,800 L0,660', rr = rng(555);
      for (x = 0; x <= 400; x += 25) { y = 610 + rr() * 60 - (x > 120 && x < 280 ? 35 : 0); p += ' L' + x + ',' + y.toFixed(1); }
      s += '<path d="' + p + ' L400,800 Z" fill="#05060a" opacity=".82"/>';
    }
    if (t >= 2) {
      if (d % 6 === 2) {
        s += '<circle cx="290" cy="190" r="100" fill="url(#evh)"/>';
      } else {
        s += '<circle cx="340" cy="270" r="78" fill="url(#evh)"/><circle cx="340" cy="270" r="17" fill="#f4efe2" opacity=".92"/>';
      }
    }
    return open + defs + s + '</svg>';
  }

  function evoState() {
    var st = stats();
    return { cur: st.cur, total: st.total, best: st.best, t: tierOf(st.cur), broken: st.cur === 0 && st.total > 0 && daysToStart === 0 };
  }

  var lastEvo = null;
  function updateEvo() {
    var e = evoState(), key = e.t + '|' + e.broken + '|' + (day % 6 === 2);
    if (key === lastEvo) return;
    lastEvo = key;
    var box = $('evo');
    box.innerHTML = evoSvg(e.t, e.broken, day);
    box.classList.remove('fade'); void box.offsetWidth; box.classList.add('fade');
  }

  /* ---------- Year grid ---------- */
  function drawYear() {
    var e = evoState(), g = $('yGrid'), m, d;
    g.textContent = '';
    $('yearSub').textContent = e.total + ' of ' + DAYS + ' days done' + (daysToStart === 0 ? ' · best streak ' + e.best : '');
    $('evoName').textContent = 'Scene: ' + TIERS[e.t].name + (e.broken ? ' (dimmed, streak broken)' : '');
    var nx = TIERS[e.t + 1];
    $('evoNext').textContent = nx ? 'Next: ' + nx.name + ' in ' + (nx.min - e.cur) + (nx.min - e.cur === 1 ? ' day' : ' days') : 'Top scene unlocked';
    for (m = 0; m < 12; m++) {
      var row = document.createElement('div');
      row.className = 'mrow';
      var nm = document.createElement('span');
      nm.className = 'mname';
      nm.textContent = new Date(YEAR, m, 1).toLocaleDateString('en-IN', { month: 'short' });
      var dots = document.createElement('div');
      dots.className = 'mdots';
      var dim = new Date(YEAR, m + 1, 0).getDate();
      for (d = 1; d <= dim; d++) {
        var n = Math.round((Date.UTC(YEAR, m, d) - Date.UTC(YEAR, 0, 0)) / 86400000);
        var b = document.createElement('button');
        b.type = 'button';
        var cls = 'dot';
        if (isDone(n)) cls += ' s-done';
        else if (daysToStart === 0 && n < todayDay) cls += ' s-miss';
        else cls += ' s-fut';
        if (daysToStart === 0 && n === todayDay) cls += ' s-now';
        if (n === day) cls += ' s-sel';
        b.className = cls;
        b.setAttribute('aria-label', 'Day ' + n + ', ' + d + ' ' + nm.textContent + (isDone(n) ? ', done' : ''));
        (function (nn) {
          b.addEventListener('click', function () { day = nn; closeSheet(); render(true); });
        })(n);
        dots.appendChild(b);
      }
      row.appendChild(nm); row.appendChild(dots);
      g.appendChild(row);
    }
  }

  /* ---------- Quote card: image you can share or save ---------- */
  function sized(svg) { return svg.replace('<svg ', '<svg width="400" height="800" '); }
  function loadSvgImg(svg) {
    return new Promise(function (res, rej) {
      var img = new Image();
      var url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      img.onload = function () { URL.revokeObjectURL(url); res(img); };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('image')); };
      img.src = url;
    });
  }
  function wrapLines(ctx, text, maxW) {
    var words = text.split(' '), lines = [], cur = '';
    words.forEach(function (w) {
      var t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else { cur = t; }
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function makeCard() {
    var W = 1080, H = 1920;
    var q = quote(day), st = stats(), e = evoState();
    var fontsP = (document.fonts && document.fonts.load)
      ? Promise.all([document.fonts.load('700 100px "Barlow Condensed"'), document.fonts.load('600 100px "Barlow Condensed"'), document.fonts.load('600 30px "Barlow"')]).catch(function () {})
      : Promise.resolve();
    var jobs = [fontsP, loadSvgImg(sized(wallpaper(day)))];
    var es = evoSvg(e.t, e.broken, day);
    if (es) jobs.push(loadSvgImg(sized(es)));
    return Promise.all(jobs).then(function (r) {
      var cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#0b0c10';
      ctx.fillRect(0, 0, W, H);
      function cover(img) {
        var sc = Math.max(W / 400, H / 800), dw = 400 * sc, dh = 800 * sc;
        ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      }
      cover(r[1]);
      if (r[2]) cover(r[2]);
      var g = ctx.createRadialGradient(W / 2, H * 0.52, 60, W / 2, H * 0.52, W * 0.95);
      g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var lg = ctx.createLinearGradient(0, 0, 0, H);
      lg.addColorStop(0, 'rgba(0,0,0,.4)'); lg.addColorStop(0.4, 'rgba(0,0,0,.1)'); lg.addColorStop(1, 'rgba(0,0,0,.65)');
      ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);

      var DISPLAY = '"Barlow Condensed","Arial Narrow",Impact,sans-serif', BODY = '"Barlow",system-ui,sans-serif';
      function ls(px) { if ('letterSpacing' in ctx) ctx.letterSpacing = px + 'px'; }
      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';

      ls(8); ctx.fillStyle = '#e8a93c'; ctx.font = '600 40px ' + BODY;
      ctx.fillText('DAILY FUEL ' + YEAR, 90, 150);

      ls(0); ctx.font = '700 320px ' + DISPLAY; ctx.fillStyle = '#e8a93c';
      ctx.fillText(String(day), 90, 800);
      var nw = ctx.measureText(String(day)).width;
      ls(6); ctx.font = '500 56px ' + DISPLAY; ctx.fillStyle = '#a3a8b3';
      ctx.fillText('OF ' + DAYS, 90 + nw + 28, 800);
      ls(0);

      var maxW = W - 180, size = 140, lines = [];
      for (; size >= 64; size -= 4) {
        ctx.font = '600 ' + size + 'px ' + DISPLAY;
        lines = wrapLines(ctx, q.text, maxW);
        if (lines.length <= 6) break;
      }
      var lh = Math.round(size * 1.12), y0 = 900 + size * 0.85;
      ctx.fillStyle = '#f0ebe1'; ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 24;
      lines.forEach(function (ln, i) { ctx.fillText(ln, 90, y0 + i * lh); });
      ctx.shadowBlur = 0;

      ls(2); ctx.font = '500 40px ' + BODY; ctx.fillStyle = '#a3a8b3';
      ctx.fillText(dateFor(day), 90, H - 170);
      if (st.cur > 0) {
        ctx.fillStyle = '#e8a93c';
        ctx.fillText('Streak ' + st.cur + (st.cur === 1 ? ' day' : ' days') + ' · ' + TIERS[e.t].name, 90, H - 110);
      }
      ls(10); ctx.font = '600 28px ' + BODY; ctx.fillStyle = 'rgba(240,235,225,.62)'; ctx.textAlign = 'center';
      ctx.fillText('SILENT ECHO', W / 2 + 5, H - 56);
      ctx.textAlign = 'left';
      ls(0);
      return new Promise(function (res, rej) {
        cv.toBlob(function (b) { b ? res(b) : rej(new Error('blob')); }, 'image/png');
      });
    });
  }

  var cardUrl = null, cardFile = null;
  function showCard(blob) {
    if (cardUrl) { try { URL.revokeObjectURL(cardUrl); } catch (e) {} }
    cardUrl = URL.createObjectURL(blob);
    $('cardImg').src = cardUrl;
    var dl = $('cardDl');
    dl.href = cardUrl;
    dl.setAttribute('download', 'daily-fuel-day-' + day + '.png');
    var can = false;
    try { can = !!(navigator.canShare && cardFile && navigator.canShare({ files: [cardFile] })); } catch (e) {}
    $('cardShare').hidden = !can;
    openSheet('card', $('share'));
  }

  $('share').addEventListener('click', function () {
    var btn = this, label = btn.textContent;
    btn.textContent = 'Making…';
    btn.disabled = true;
    makeCard().then(function (blob) {
      btn.textContent = label; btn.disabled = false;
      if (window.DFNativeShare) {
        window.DFNativeShare(blob, day).catch(function (err) {
          if (err && /cancel/i.test(String(err.message || err))) return;
          showCard(blob);
        });
        return;
      }
      cardFile = null;
      try { cardFile = new File([blob], 'daily-fuel-day-' + day + '.png', { type: 'image/png' }); } catch (e) {}
      var can = false;
      try { can = !!(navigator.share && navigator.canShare && cardFile && navigator.canShare({ files: [cardFile] })); } catch (e) {}
      if (can) {
        navigator.share({ files: [cardFile], title: 'Daily Fuel ' + YEAR }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          showCard(blob);
        });
      } else {
        showCard(blob);
      }
    }).catch(function () {
      btn.textContent = 'Try again'; btn.disabled = false;
      setTimeout(function () { btn.textContent = label; }, 1800);
    });
  });
  $('cardShare').addEventListener('click', function () {
    if (!cardFile) return;
    try { navigator.share({ files: [cardFile], title: 'Daily Fuel ' + YEAR }).catch(function () {}); } catch (e) {}
  });
  $('openYear').addEventListener('click', function () { openSheet('year', this); });

  /* ---------- Repeat controls for new tasks ---------- */
  var repN = 1;
  function maxRep() { return DAYS - day + 1; }
  function shortDate(d) { return new Date(YEAR, 0, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); }
  function paintRep() {
    var chips = document.querySelectorAll('#repChips .rchip'), i, mx = maxRep();
    for (i = 0; i < chips.length; i++) {
      var v = chips[i].getAttribute('data-n');
      var n = v === 'end' ? mx : parseInt(v, 10);
      chips[i].classList.toggle('on', n === repN && (v !== 'end' || mx > 30));
      chips[i].disabled = n > mx;
    }
    $('repN').max = mx;
    $('repHint').textContent = repN <= 1
      ? 'Only on this day.'
      : 'Repeats on ' + repN + ' days: Day ' + day + ' (' + shortDate(day) + ') to Day ' + (day + repN - 1) + ' (' + shortDate(day + repN - 1) + ').';
  }
  function setRep(n) {
    n = parseInt(n, 10);
    if (!n || n < 1) n = 1;
    if (n > maxRep()) n = maxRep();
    repN = n;
    $('repN').value = n;
    paintRep();
  }
  document.getElementById('repChips').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.rchip') : null;
    if (!b || b.disabled) return;
    var v = b.getAttribute('data-n');
    setRep(v === 'end' ? maxRep() : v);
  });
  $('repN').addEventListener('change', function () { setRep(this.value); });
  $('repN').addEventListener('input', function () {
    var n = parseInt(this.value, 10);
    if (n >= 1 && n <= maxRep()) { repN = n; paintRep(); }
  });

  /* ---------- Milestone badges ---------- */
  var BADGES = [
    { id: 'b1', n: 1, name: 'First Step', desc: 'Finish your first day' },
    { id: 'b3', n: 3, name: 'Spark Starter', desc: '3 days in a row' },
    { id: 'b7', n: 7, name: 'Iron Week', desc: '7 days in a row' },
    { id: 'b21', n: 21, name: 'Habit Formed', desc: '21 days in a row' },
    { id: 'b30', n: 30, name: 'Month Master', desc: '30 days in a row' },
    { id: 'b60', n: 60, name: 'Steadfast', desc: '60 days in a row' },
    { id: 'b100', n: 100, name: 'Centurion', desc: '100 days in a row' },
    { id: 'b200', n: 200, name: 'Relentless', desc: '200 days in a row' },
    { id: 'b365', n: DAYS, name: 'Legend', desc: 'Every day of ' + YEAR }
  ];

  function badgeSvg(b, earned, pre) {
    var id = pre + b.id;
    var fill = earned ? 'url(#' + id + ')' : 'rgba(255,255,255,0.07)';
    var stroke = earned ? '#f6d98f' : 'rgba(255,255,255,0.28)';
    var txt = earned ? '#1c1405' : 'rgba(255,255,255,0.4)';
    return '<svg class="bsvg" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#f8d98a"/><stop offset="1" stop-color="#c47d12"/></linearGradient></defs>' +
      '<path d="M32 4 54 12v18c0 14-10 24-22 30C20 54 10 44 10 30V12z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<text x="32" y="39" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="700" font-size="' + (String(b.n).length > 2 ? 19 : 23) + '" fill="' + txt + '">' + b.n + '</text></svg>';
  }

  var toastOpen = false;
  function confetti() {
    var box = $('confetti'), cols = ['#e8a93c', '#f6d98f', '#ffffff', '#7fd1b9', '#c58cf0'], i;
    box.textContent = '';
    for (i = 0; i < 32; i++) {
      var s = document.createElement('span');
      s.style.left = (Math.random() * 100).toFixed(1) + '%';
      s.style.background = cols[i % cols.length];
      s.style.animationDelay = (Math.random() * 0.5).toFixed(2) + 's';
      s.style.animationDuration = (1.8 + Math.random() * 1.4).toFixed(2) + 's';
      s.style.transform = 'rotate(' + Math.floor(Math.random() * 360) + 'deg)';
      box.appendChild(s);
    }
  }
  function showToast(b, extra) {
    toastOpen = true;
    $('toastIcon').innerHTML = badgeSvg(b, true, 't');
    $('toastName').textContent = b.name;
    $('toastDesc').textContent = b.desc + (extra > 1 ? ' (and ' + (extra - 1) + ' more badge' + (extra > 2 ? 's' : '') + ')' : '');
    $('toast').hidden = false;
    confetti();
    $('toastOk').focus();
  }
  function hideToast() {
    toastOpen = false;
    $('toast').hidden = true;
    $('confetti').textContent = '';
  }
  $('toastOk').addEventListener('click', hideToast);
  $('toastBg').addEventListener('click', hideToast);

  function checkBadges() {
    var st = stats(), fresh = [];
    BADGES.forEach(function (b) {
      if (st.best >= b.n && !data.badges[b.id]) { data.badges[b.id] = todayDay; fresh.push(b); }
    });
    if (fresh.length) {
      save();
      if (!toastOpen) showToast(fresh[fresh.length - 1], fresh.length);
    }
  }

  function drawBadges() {
    var st = stats(), grid = $('bGrid'), got = 0;
    grid.textContent = '';
    BADGES.forEach(function (b) {
      var earned = !!data.badges[b.id];
      if (earned) got++;
      var c = document.createElement('div');
      c.className = 'bcell' + (earned ? ' got' : '');
      var left = b.n - st.best;
      c.innerHTML = badgeSvg(b, earned, 'g') +
        '<b></b><span></span>';
      c.querySelector('b').textContent = b.name;
      c.querySelector('span').textContent = earned ? 'Earned' : (left === 1 ? '1 day to go' : left + ' days to go');
      grid.appendChild(c);
    });
    $('badgeSub').textContent = got + ' of ' + BADGES.length + ' badges earned · best streak ' + st.best + (st.best === 1 ? ' day' : ' days');
  }

  /* ---------- Word of the Day ---------- */
  function drawWord() {
    var w = DFC.word(YEAR, day);
    $('wordDate').textContent = 'Day ' + day + ' · ' + dateFor(day);
    $('wWord').textContent = w.word;
    $('wPos').textContent = w.pos;
    $('wEn').textContent = w.en;
    $('wHi').textContent = w.hi;
  }

  $('openBadges').addEventListener('click', function () { openSheet('badges', this); });
  $('openWord').addEventListener('click', function () { openSheet('word', this); });

  /* ---------- Streak and totals ---------- */
  function stats() {
    var total = 0, best = 0, run = 0, i;
    for (i = 1; i <= DAYS; i++) {
      if (isDone(i)) { total++; run++; if (run > best) best = run; } else { run = 0; }
    }
    var cur = 0;
    if (daysToStart === 0) {
      var d = isDone(todayDay) ? todayDay : todayDay - 1;
      while (d >= 1 && isDone(d)) { cur++; d--; }
    }
    return { cur: cur, best: best, total: total };
  }

  /* ---------- Render ---------- */
  function renderMeta() {
    var left = DAYS - day;
    $('left').textContent = left === 0 ? 'Last day of ' + YEAR : left + (left === 1 ? ' day left' : ' days left');
    var s = stats();
    $('streak').textContent = 'Streak ' + s.cur + (s.cur === 1 ? ' day' : ' days');
    $('fill').style.width = (day / DAYS * 100) + '%';
    updateEvo();
    checkBadges();
  }

  function renderGoalLine() {
    var t = tasksOf(day), el = $('goalline');
    if (!t.length) { el.hidden = true; return; }
    var n = 0, i, next = '';
    for (i = 0; i < t.length; i++) { if (t[i].d) n++; else if (!next) next = t[i].t; }
    el.hidden = false;
    el.textContent = '';
    var b = document.createElement('b');
    b.textContent = 'Tasks ' + n + '/' + t.length;
    el.appendChild(b);
    el.appendChild(document.createTextNode(next ? 'Next: ' + next : 'All done'));
  }

  function render(animate) {
    var q = quote(day);
    $('dayN').textContent = day;
    $('dayOf').textContent = 'of ' + DAYS;
    $('quote').textContent = q.text;
    $('date').textContent = dateFor(day);
    $('today').hidden = (day === todayDay);
    var note = $('note');
    if (daysToStart > 0) {
      note.hidden = false;
      note.textContent = 'Preview. Your ' + YEAR + ' journey starts on 1 Jan (' + daysToStart + (daysToStart === 1 ? ' day' : ' days') + ' to go).';
    } else {
      note.hidden = true;
    }
    renderMeta();
    renderGoalLine();
    setWall(day, animate);
    if (animate) {
      var qe = $('quote');
      qe.classList.remove('swap'); void qe.offsetWidth; qe.classList.add('swap');
    }
  }

  function go(step) {
    day = ((day - 1 + step + DAYS) % DAYS) + 1;
    render(true);
  }

  /* ---------- Sheets: My day and Calendar ---------- */
  var opener = null, calMonth = 0;

  function canMark() { return daysToStart === 0 && day <= todayDay; }

  var pendingDel = -1;
  function futureCopies(it) {
    var c = 0, d, a, j;
    if (!it.s) return 0;
    for (d = day + 1; d <= DAYS; d++) {
      a = tasksOf(d);
      for (j = 0; j < a.length; j++) { if (a[j].s === it.s) { c++; break; } }
    }
    return c;
  }
  function removeHere(idx) {
    var t = data.tasks[day];
    if (!t) return;
    t.splice(idx, 1);
    if (!t.length) delete data.tasks[day];
  }
  function removeSeries(it) {
    var d, a;
    for (d = day; d <= DAYS; d++) {
      a = data.tasks[d];
      if (!a) continue;
      a = a.filter(function (x) { return x.s !== it.s; });
      if (a.length) data.tasks[d] = a; else delete data.tasks[d];
    }
  }

  function drawTasks() {
    var list = $('taskList'), t = tasksOf(day), ok = canMark();
    list.textContent = '';
    t.forEach(function (it, idx) {
      var li = document.createElement('li');
      if (pendingDel === idx) {
        var fc = futureCopies(it);
        li.className = 'task confirm';
        var q = document.createElement('span');
        q.className = 'ttext';
        q.textContent = 'Remove "' + it.t + '" from:';
        var row = document.createElement('div');
        row.className = 'cbtns';
        function mk(label, fn) {
          var b = document.createElement('button');
          b.type = 'button';
          b.textContent = label;
          b.addEventListener('click', fn);
          row.appendChild(b);
        }
        mk('This day', function () { pendingDel = -1; removeHere(idx); save(); afterTaskChange(); });
        mk('Next ' + fc + (fc === 1 ? ' day too' : ' days too'), function () { pendingDel = -1; removeSeries(it); save(); afterTaskChange(); });
        mk('Cancel', function () { pendingDel = -1; drawTasks(); });
        li.appendChild(q); li.appendChild(row);
        list.appendChild(li);
        return;
      }
      li.className = 'task' + (it.d ? ' is-done' : '');
      var chk = document.createElement('button');
      chk.type = 'button';
      chk.className = 'chk';
      chk.disabled = !ok;
      chk.setAttribute('role', 'checkbox');
      chk.setAttribute('aria-checked', it.d ? 'true' : 'false');
      chk.setAttribute('aria-label', (it.d ? 'Mark not done: ' : 'Mark done: ') + it.t);
      chk.innerHTML = '<svg class="ic" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
      chk.addEventListener('click', function () {
        it.d = it.d ? 0 : 1;
        save(); afterTaskChange();
      });
      var tx = document.createElement('span');
      tx.className = 'ttext';
      if (it.s) {
        var ri = document.createElement('span');
        ri.className = 'rep-ic';
        ri.textContent = '\u21BB ';
        ri.title = 'Repeating task';
        tx.appendChild(ri);
      }
      tx.appendChild(document.createTextNode(it.t));
      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'del';
      del.setAttribute('aria-label', 'Delete task: ' + it.t);
      del.innerHTML = '<svg class="ic" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      del.addEventListener('click', function () {
        if (futureCopies(it) > 0) { pendingDel = idx; drawTasks(); return; }
        removeHere(idx);
        save(); afterTaskChange();
      });
      li.appendChild(chk); li.appendChild(tx); li.appendChild(del);
      list.appendChild(li);
    });
  }

  function refreshDone() {
    var btn = $('doneBtn'), hint = $('doneHint'), t = tasksOf(day), ok = canMark();
    if (t.length) {
      btn.hidden = true;
      var n = 0; t.forEach(function (x) { if (x.d) n++; });
      hint.hidden = false;
      hint.textContent = !ok
        ? (daysToStart > 0 ? 'You can tick tasks once ' + YEAR + ' starts on 1 Jan.' : 'You can tick tasks once this day arrives.')
        : (n + ' of ' + t.length + ' tasks done. The day counts as done when all are ticked.');
      return;
    }
    btn.hidden = false;
    var on = !!data.done[day];
    btn.classList.toggle('on', on);
    btn.textContent = on ? 'Done' : 'Mark day as done';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.disabled = !ok;
    if (ok) { hint.hidden = true; }
    else {
      hint.hidden = false;
      hint.textContent = daysToStart > 0 ? 'You can mark days done once ' + YEAR + ' starts on 1 Jan.' : 'You can mark this day done once it arrives.';
    }
  }
  function afterTaskChange() {
    pendingDel = -1;
    drawTasks(); refreshDone(); refreshStats(); renderMeta(); renderGoalLine();
  }
  function refreshStats() {
    var s = stats();
    $('stCur').textContent = s.cur;
    $('stBest').textContent = s.best;
    $('stTotal').textContent = s.total;
  }
  function fillDay() {
    $('sheetTitle').textContent = 'My day ' + day;
    $('dayDate').textContent = dateFor(day);
    $('taskInput').value = '';
    pendingDel = -1;
    setRep(1);
    $('noteText').value = data.notes[day] || '';
    drawTasks();
    refreshDone();
    refreshStats();
  }

  function drawCal() {
    var m = calMonth;
    $('calTitle').textContent = new Date(YEAR, m, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    $('calPrev').disabled = (m === 0);
    $('calNext').disabled = (m === 11);
    var grid = $('calGrid');
    grid.textContent = '';
    var first = new Date(YEAR, m, 1).getDay(), dim = new Date(YEAR, m + 1, 0).getDate(), i;
    for (i = 0; i < first; i++) grid.appendChild(document.createElement('span'));
    for (i = 1; i <= dim; i++) {
      var n = Math.round((Date.UTC(YEAR, m, i) - Date.UTC(YEAR, 0, 0)) / 86400000);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cell';
      b.textContent = i;
      if (isDone(n)) b.classList.add('done');
      if (daysToStart === 0 && n === todayDay) b.classList.add('now');
      if (n === day) b.classList.add('sel');
      b.setAttribute('aria-label', new Date(YEAR, m, i).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }) + ', day ' + n + (isDone(n) ? ', done' : ''));
      (function (nn) {
        b.addEventListener('click', function () { day = nn; closeSheet(); render(true); });
      })(n);
      grid.appendChild(b);
    }
  }

  function openSheet(which, btn) {
    opener = btn;
    $('p-day').hidden = which !== 'day';
    $('p-cal').hidden = which !== 'cal';
    $('p-year').hidden = which !== 'year';
    $('p-card').hidden = which !== 'card';
    $('p-badges').hidden = which !== 'badges';
    $('p-word').hidden = which !== 'word';
    if (which === 'day') { fillDay(); }
    else if (which === 'year') { $('sheetTitle').textContent = 'My ' + YEAR; drawYear(); drawYearChips(); }
    else if (which === 'card') { $('sheetTitle').textContent = 'Quote card'; }
    else if (which === 'badges') { $('sheetTitle').textContent = 'Badges'; drawBadges(); }
    else if (which === 'word') { $('sheetTitle').textContent = 'Word of the Day'; drawWord(); }
    else {
      $('sheetTitle').textContent = 'Calendar';
      calMonth = new Date(YEAR, 0, day).getMonth();
      drawCal();
    }
    $('sheet').hidden = false;
    $('close').focus();
  }
  function closeSheet() {
    $('sheet').hidden = true;
    if (opener) { try { opener.focus(); } catch (e) {} }
  }

  $('openDay').addEventListener('click', function () { openSheet('day', this); });
  $('openCal').addEventListener('click', function () { openSheet('cal', this); });
  $('close').addEventListener('click', closeSheet);
  $('scrim').addEventListener('click', closeSheet);
  $('calPrev').addEventListener('click', function () { if (calMonth > 0) { calMonth--; drawCal(); } });
  $('calNext').addEventListener('click', function () { if (calMonth < 11) { calMonth++; drawCal(); } });

  $('doneBtn').addEventListener('click', function () {
    if (!canMark() || tasksOf(day).length) return;
    if (data.done[day]) delete data.done[day]; else data.done[day] = 1;
    save();
    refreshDone(); refreshStats(); renderMeta(); renderGoalLine();
  });
  $('taskForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var inp = $('taskInput'), v = inp.value.trim();
    if (!v) return;
    var n = Math.min(repN, maxRep()), sid = n > 1 ? 's' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36) : null, i;
    for (i = 0; i < n; i++) {
      var dd = day + i;
      if (!data.tasks[dd]) data.tasks[dd] = [];
      if (data.tasks[dd].length >= 30) continue;
      var item = { t: v, d: 0 };
      if (sid) item.s = sid;
      data.tasks[dd].push(item);
    }
    inp.value = '';
    save(); afterTaskChange();
    inp.focus();
  });
  $('noteText').addEventListener('input', function () {
    var v = this.value;
    if (v.trim()) data.notes[day] = v; else delete data.notes[day];
    save();
  });

  /* ---------- Language ---------- */
  function paintLang() { $('lang').setAttribute('aria-pressed', data.lang === 'hi' ? 'true' : 'false'); }
  $('lang').addEventListener('click', function () {
    data.lang = data.lang === 'hi' ? 'en' : 'hi';
    save(); paintLang(); render(true);
  });

  /* ---------- Controls ---------- */
  $('prev').addEventListener('click', function () { go(-1); });
  $('next').addEventListener('click', function () { go(1); });
  /* ---------- Year chooser ---------- */
  function drawYearChips() {
    var box = $('yearChips'), y, last = Math.max(now.getFullYear() + 2, 2028);
    box.textContent = '';
    for (y = 2026; y <= last; y++) {
      (function (yy) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'rchip' + (yy === YEAR ? ' on' : '');
        b.textContent = yy;
        b.setAttribute('aria-pressed', yy === YEAR ? 'true' : 'false');
        b.addEventListener('click', function () {
          if (yy === YEAR) return;
          try { localStorage.setItem('df_year', JSON.stringify({ y: yy, at: now.getFullYear() })); } catch (e) {}
          location.reload();
        });
        box.appendChild(b);
      })(y);
    }
  }
  $('brandYear').textContent = YEAR;
  document.title = 'Daily Fuel ' + YEAR;
  $('brandBtn').addEventListener('click', function () { $('openYear').click(); });

  $('today').addEventListener('click', function () { day = todayDay; render(true); });

  $('copy').addEventListener('click', function () {
    var q = quote(day), btn = $('copy');
    function done(ok) {
      btn.textContent = ok ? 'Copied' : 'Select and copy';
      setTimeout(function () { btn.textContent = 'Copy quote'; }, 1600);
    }
    function fallback() {
      try {
        var rg = document.createRange();
        rg.selectNodeContents($('quote'));
        var sel = window.getSelection();
        sel.removeAllRanges(); sel.addRange(rg);
      } catch (e) {}
      done(false);
    }
    try {
      navigator.clipboard.writeText(q.text).then(function () { done(true); }, fallback);
    } catch (e) { fallback(); }
  });

  var sx = null, stage = $('stage');
  stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx;
    sx = null;
    if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
  }, { passive: true });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && toastOpen) { hideToast(); return; }
    if (e.key === 'Escape' && !$('sheet').hidden) { closeSheet(); return; }
    if (!$('sheet').hidden) return;
    var t = e.target && e.target.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA') return;
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  });

  window.DailyFuel = { today: function () { return todayDay; }, quoteFor: quote, started: daysToStart === 0 };
  paintLang();
  render(false);
})();
