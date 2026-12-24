(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var get = function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  var set = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {  } };
  var el = function (tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; };
  var root = (document.currentScript || $('script[src*="bible.js"]')).src.replace(/bible\.js.*$/, '') + 'bible/';
  var reader = $('.reader');
  var clip = null, rest = function () {}; 
  var say = function (c) {
    if (!c) return; rest(); if (clip) clip.pause();
    var p = (clip = new Audio(root + 'say/' + c + '.m4a')).play(); if (p) p.catch(function () {  });
  };
  if (reader) {
    var show = function (v) {
      reader.dataset.view = v;
      $$('[data-view]', $('.seg')).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.view === v); });
    };
    if ($('.seg')) {
      show(get('bs-view-en', 'en'));
      $('.seg').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (b) { show(b.dataset.view); set('bs-view-en', b.dataset.view); reader.dispatchEvent(new Event('view')); } });
    }
  }
  var read = $('[data-read]'), bar = $('.player');
  if (read && bar && window.Audio) {
    var au = null, kind = '', src = '', hold = false, was = -1, touched = 0, T = JSON.parse(($('#times') || {}).textContent || '{}');
    var seek = $('input', bar), time = $('.time', bar), slow = $('[data-slow]', bar), fail = $('.fail', bar), mixed = bar.dataset.m && T.b;
    var rowsAt = $$('.verses .v').map(function (x) { return +x.id.slice(1); });
    var rowOf = function (v) { return rowsAt.filter(function (n) { return n <= v; }).pop(); };
    var SEG = { both: T.b || [], ko: (T.b || []).filter(function (x) { return x[1] === 'k'; }), en: (T.e || []).map(function (x) { return [rowOf(x[0]), 'e', x[1], x[2]]; }) };
    var NAME = { both: "Listen in both", ko: "Listen in Korean", en: "Listen" };
    var BY = { both: "Korean: AI voice. English: recorded by Bob Souer", ko: "Korean: AI voice", en: "Read by Bob Souer" };
    var mode = function () { var v = reader.dataset.view; return v === 'en' || !mixed ? 'en' : v; };
    var spans = function () { return kind === 'ko' ? SEG.ko.map(function (x) { return [x[2] - .05, x[3] + .15]; }) : [[0, au && au.duration || 0]]; };
    var total = function () { return spans().reduce(function (n, x) { return n + x[1] - x[0]; }, 0); };
    var toV = function (t) { var n = 0; spans().forEach(function (x) { n += Math.max(0, Math.min(t, x[1]) - x[0]); }); return n; };
    var toT = function (v) { var t = 0; spans().some(function (x) { var d = x[1] - x[0]; t = x[0] + Math.min(v, d); v -= d; return v <= 0; }); return t; };
    var slowly = function () { return slow.getAttribute('aria-pressed') === 'true'; };
    var clock = function (n) { n = Math.floor(n || 0); return Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2); };
    var face = function () { var on = !!au && !au.paused; $('span', read).textContent = on ? "Pause" : au && au.currentTime > .5 ? "Keep listening" : NAME[mode()]; read.classList.toggle('on', on); };
    var light = function (i) { 
      if (i === was) return; was = i; $$('.v.now').forEach(function (x) { x.classList.remove('now', 'k', 'e'); });
      var g = SEG[kind][i]; if (!g) return; var row = $('#v' + g[0]); if (!row) return; row.classList.add('now', g[1]);
      var p = (g[1] === 'k' ? $('.ko', row) : $('.en', row)).getBoundingClientRect(), top = $('.tools').getBoundingClientRect().bottom;
      if (Date.now() - touched > 4000 && (p.top < top + 6 || p.bottom > innerHeight - 24)) {
        scrollTo({ top: scrollY + (g[1] === 'k' ? row : $('.en', row)).getBoundingClientRect().top - top - 24, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    };
    var tick = function () {
      var d = au && au.duration ? total() : 0, t = au ? au.currentTime : 0, L = SEG[kind] || [], i = -1;
      while (i + 1 < L.length && L[i + 1][2] <= t + .08) i++;
      if (kind === 'ko' && au && !au.paused && !au.seeking && L.length) { 
        if (i >= 0 && t > L[i][3] + .12) { if (L[i + 1]) au.currentTime = L[i + 1][2] - .05; else return end(); }
      }
      if (au) light(i);
      if (!hold) seek.value = d ? toV(t) / d * 1000 : 0;
      time.textContent = clock(hold ? seek.value / 1000 * d : toV(t)) + (d ? ' / ' + clock(d) : ''); seek.setAttribute('aria-valuetext', time.textContent);
    };
    var end = function () { au.pause(); au.currentTime = 0; light(-1); tick(); face(); };
    var tell = function () { $('.by', bar).textContent = BY[mode()] + (SEG[mode()].length ? ". Tap a verse number to start there." : ''); };
    var start = function (url, at) {
      if (au) { au.pause(); au.gone = true; }
      var a = au = new Audio(url); src = url; a.playbackRate = slowly() ? .8 : 1; was = -1;
      var alive = function (f) { return function () { if (!a.gone) f(); }; };
      a.addEventListener('loadedmetadata', alive(function () { if (at) a.currentTime = at; a.playbackRate = slowly() ? .8 : 1; tick(); }));
      a.addEventListener('timeupdate', alive(tick)); a.addEventListener('play', alive(face)); a.addEventListener('pause', alive(face)); a.addEventListener('ended', alive(end));
      a.addEventListener('error', alive(function () {
        if (url === bar.dataset.a) return start(bar.dataset.b, a.currentTime || at);
        au = null; light(-1); face(); fail.hidden = false;
      }));
      var p = a.play(); if (p) p.catch(alive(face));
      if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: $('h1').firstChild.textContent.trim(), artist: kind === 'en' ? 'Bob Souer' : NAME[kind], album: "Bible Story" });
    };
    var from = function (row, lang) {
      var k = mode(), url = k === 'en' ? bar.dataset.a : bar.dataset.m; if (clip) clip.pause();
      fail.hidden = true; bar.hidden = false; if (reader.dataset.view === 'ko' && k === 'en') show('both');
      var change = !au || (url !== src && !(k === 'en' && src === bar.dataset.b)); kind = k; tell();
      var g = SEG[k].filter(function (x) { return x[0] === row && (!lang || k !== 'both' || x[1] === lang); })[0] || SEG[k].filter(function (x) { return x[0] >= row; })[0], at = !row ? (k === 'ko' && SEG.ko[0] ? SEG.ko[0][2] - .05 : 0) : g ? Math.max(0, g[2] - .08) : 0;
      if (change) start(url, at); else { was = -1; au.currentTime = at; tick(); if (au.paused) au.play(); }
      $$('.verses .v > b').forEach(function (b) { b.setAttribute('role', 'button'); b.tabIndex = 0; b.title = b.textContent + ": listen from this verse"; b.setAttribute('aria-label', b.title); });
    };
    rest = function () { if (au && !au.paused) au.pause(); };
    read.hidden = false; slow.setAttribute('aria-pressed', get('bs-slow', false)); face();
    read.addEventListener('click', function () { if (!au || (kind !== mode() && au.paused)) { var g = SEG[kind] && SEG[kind][was]; from(g && g[0]); } else if (au.paused) { if (clip) clip.pause(); au.play(); } else au.pause(); });
    reader.addEventListener('view', function () { 
      if (!au) return face(); if (au.paused || kind === mode()) { if (kind !== mode()) { tell(); } return face(); }
      var g = SEG[kind][was]; from(g ? g[0] : 0);
    });
    seek.addEventListener('input', function () { hold = true; tick(); });
    seek.addEventListener('change', function () { if (au && au.duration) au.currentTime = toT(seek.value / 1000 * total()); hold = false; was = -1; tick(); });
    slow.addEventListener('click', function () { slow.setAttribute('aria-pressed', !slowly()); set('bs-slow', slowly()); if (au) au.playbackRate = slowly() ? .8 : 1; });
    $('[data-back]', bar).addEventListener('click', function () { 
      if (!au) return; var L = SEG[kind], g = L[was]; if (!g) { au.currentTime = Math.max(0, au.currentTime - 10); return tick(); }
      var first = L.filter(function (x) { return x[0] === g[0]; })[0], at = rowsAt.indexOf(g[0]);
      from(au.currentTime - first[2] > 2 || !at ? g[0] : rowsAt[at - 1]);
    });
    var jump = function (ev) { var b = ev.target.closest('.verses .v > b'); if (!b || bar.hidden) return; if (ev.type === 'keydown' && ev.key !== 'Enter' && ev.key !== ' ') return; ev.preventDefault(); from(+b.parentNode.id.slice(1)); };
    reader.addEventListener('click', jump); reader.addEventListener('keydown', jump);
    ['wheel', 'touchmove'].forEach(function (n) { addEventListener(n, function () { touched = Date.now(); }, { passive: true }); });
  }
  var go = $('#go');
  if (go) {
    var books = JSON.parse($('#books').textContent), norm = function (s) { return s.toLowerCase().replace(/\s+/g, ''); };
    var ALSO = { mt: 'matthew', mk: 'mark', lk: 'luke', jn: 'john', '1jn': '1john', '2jn': '2john', '3jn': '3john', dt: 'deuteronomy', jdg: 'judges', jas: 'james', ezk: 'ezekiel', phm: 'philemon', phlm: 'philemon', songofsolomon: 'songofsongs' };
    var where = function (s) {
      var m = s.trim().replace(/(\d)\s*[-~–—,]\s*\d.*$/, '$1').match(/^((?:[1-3]\s*)?[^\d:]+?)(?:\s*(\d+)\s*(?:[:.]\s*(\d+)?)?)?$/); if (!m) return null;
      var k = norm(m[1]).replace(/\.$/, ''); k = ALSO[k] || k;
      var b = books.filter(function (x) { return norm(x[2]) === k || x[3] === k || norm(x[4]) === k; })[0]
        || books.filter(function (x) { return k.length > 1 && (norm(x[2]).indexOf(k) === 0 || norm(x[4]).indexOf(k) === 0); })[0]
        || books.filter(function (x) { return k.length > 1 && norm(x[2]).indexOf(k) > 0; })[0];
      if (!b || (m[2] && (+m[2] < 1 || +m[2] > b[1]))) return null;
      return b[0] + '/' + (m[2] ? +m[2] + '/' + (m[3] ? '#v' + +m[3] : '') : '');
    };
    go.addEventListener('submit', function (ev) { ev.preventDefault(); var u = where($('#q').value); $('#go-no').hidden = !!u; if (u) location.href = u; });
  }
})();
