/* Daily Fuel: native Android features (daily quote notifications, share card, back button).
   Runs only inside the Capacitor app. In a normal browser it does nothing. */
(function () {
  var C = window.Capacitor;
  if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform()) return;

  var P = C.Plugins || {};
  var LN = P.LocalNotifications, FS = P.Filesystem, SH = P.Share, APP = P.App;
  var $ = function (id) { return document.getElementById(id); };
  var YEAR = 2027, WINDOW_DAYS = 150, TKEY = 'df27_time', CHANNEL = 'daily-quote';

  function lang() {
    try { return JSON.parse(localStorage.getItem('df27') || '{}').lang === 'hi' ? 'hi' : 'en'; } catch (e) { return 'en'; }
  }
  function hasTime() { try { return /^\d\d:\d\d$/.test(localStorage.getItem(TKEY) || ''); } catch (e) { return false; } }
  function getTime() {
    try { var t = localStorage.getItem(TKEY); if (/^\d\d:\d\d$/.test(t || '')) return t; } catch (e) {}
    return '07:00';
  }
  function setTime(t) { try { localStorage.setItem(TKEY, t); } catch (e) {} }
  function pretty(t) {
    var a = t.split(':'), h = +a[0], ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + a[1] + ' ' + ap;
  }

  var msgTimer;
  function msg(text) {
    var el = $('nmsg');
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { el.hidden = true; }, 3600);
  }

  function dayNumber(dt) {
    return Math.round((Date.UTC(YEAR, dt.getMonth(), dt.getDate()) - Date.UTC(YEAR, 0, 0)) / 86400000);
  }

  /* One notification per day, each carrying that day's quote. */
  function build() {
    var t = getTime().split(':'), hh = +t[0], mm = +t[1], now = new Date(), list = [], hi = lang() === 'hi', i;
    var start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var first = new Date(YEAR, 0, 1);
    if (start < first) start = first;
    for (i = 0; i < WINDOW_DAYS; i++) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, hh, mm, 0);
      if (d.getFullYear() !== YEAR) break;
      if (d <= now) continue;
      var n = dayNumber(d), q = hi ? quoteHi(n) : quoteFor(n);
      list.push({
        id: n,
        title: 'Daily Fuel \u00B7 Day ' + n,
        body: q.text,
        largeBody: q.text,
        summaryText: 'Day ' + n + ' of 365',
        channelId: CHANNEL,
        smallIcon: 'ic_stat_icon',
        iconColor: '#E8A93C',
        schedule: { at: d, allowWhileIdle: true }
      });
    }
    return list;
  }

  function schedule(ask) {
    if (!LN) return Promise.reject(new Error('plugin missing'));
    return LN.checkPermissions().then(function (p) {
      if (p.display === 'granted') return p;
      if (!ask) throw new Error('denied');
      return LN.requestPermissions();
    }).then(function (p) {
      if (p.display !== 'granted') throw new Error('denied');
      if (LN.createChannel) {
        return LN.createChannel({ id: CHANNEL, name: 'Daily quote', description: 'Your quote of the day', importance: 4, visibility: 1 }).catch(function () {});
      }
    }).then(function () {
      return LN.getPending();
    }).then(function (pend) {
      var items = (pend && pend.notifications) || [];
      if (items.length) return LN.cancel({ notifications: items.map(function (n) { return { id: n.id }; }) });
    }).then(function () {
      var list = build();
      if (!list.length) return 0;
      return LN.schedule({ notifications: list }).then(function () { return list.length; });
    });
  }

  /* Bell: pick a time, then schedule */
  var bell = $('bell');
  function refreshBell() {
    if (!bell || !LN) return;
    LN.checkPermissions().then(function (p) {
      var on = p.display === 'granted' && hasTime();
      bell.classList.toggle('on', on);
      bell.setAttribute('aria-pressed', on ? 'true' : 'false');
      bell.title = on ? 'Reminder at ' + pretty(getTime()) : 'Set a daily reminder';
    }).catch(function () {});
  }

  if (bell && LN) {
    bell.hidden = false;
    var input = document.createElement('input');
    input.type = 'time';
    input.id = 'ntime';
    input.tabIndex = -1;
    input.setAttribute('aria-hidden', 'true');
    input.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;';
    document.body.appendChild(input);

    bell.addEventListener('click', function () {
      input.value = getTime();
      try { if (input.showPicker) { input.showPicker(); return; } } catch (e) {}
      input.focus(); input.click();
    });
    input.addEventListener('change', function () {
      var v = input.value;
      if (!/^\d\d:\d\d$/.test(v)) return;
      setTime(v);
      schedule(true).then(function (n) {
        refreshBell();
        msg(n ? 'Reminder set for ' + pretty(v) + ' every day.' : 'No upcoming days left to schedule.');
      }).catch(function (e) {
        refreshBell();
        msg(String(e && e.message).indexOf('denied') >= 0
          ? 'Notifications are blocked. Allow them in Phone Settings > Apps > Daily Fuel.'
          : 'Could not set the reminder. Please try again.');
      });
    });

    function quiet() { if (hasTime()) schedule(false).then(refreshBell).catch(refreshBell); else refreshBell(); }
    quiet();
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') quiet(); });
    var lb = $('lang');
    if (lb) lb.addEventListener('click', function () { setTimeout(quiet, 50); });
  }

  /* Share card: write the PNG to cache, then open the Android share sheet */
  if (FS && SH) {
    window.DFNativeShare = function (blob, day) {
      return new Promise(function (resolve, reject) {
        var r = new FileReader();
        r.onerror = function () { reject(new Error('read failed')); };
        r.onload = function () {
          var b64 = String(r.result).split(',')[1];
          FS.writeFile({ path: 'daily-fuel-day-' + day + '.png', data: b64, directory: 'CACHE' })
            .then(function (f) { return SH.share({ title: 'Daily Fuel 2027', dialogTitle: 'Share quote card', files: [f.uri] }); })
            .then(resolve, reject);
        };
        r.readAsDataURL(blob);
      });
    };
  }

  /* Android back button: close popups first, then leave the app */
  if (APP && APP.addListener) {
    APP.addListener('backButton', function () {
      var toast = $('toast'), sheet = $('sheet');
      if (toast && !toast.hidden) { $('toastOk').click(); return; }
      if (sheet && !sheet.hidden) { $('close').click(); return; }
      if (APP.exitApp) APP.exitApp();
    });
  }
})();
