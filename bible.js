// 한영 성경: 보는 방법 · 발음 듣기 · 낱말 뜻 · 뜻 가리기 · 낱말 시험 · 내 단어장. 고른 것은 이 기기에만 저장한다.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var get = function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  var set = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장을 막은 브라우저: 이번 방문에만 쓴다 */ } };
  var el = function (tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; };
  var root = (document.currentScript || $('script[src*="bible.js"]')).src.replace(/bible\.js.*$/, '') + 'bible/';
  var reader = $('.reader');

  // 낱말 발음: 원어민 낭독에서 잘라 낸 소리(bible/say). 없는 말과 소리를 못 받은 때만 기기에 들어 있는 영어 목소리로 읽는다
  var synth = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
  var voice = function () {
    var v = synth.getVoices().filter(function (x) { return /^en[-_]US/i.test(x.lang); });
    var odd = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Kathy|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox/; // 장난스러운 목소리는 쓰지 않는다
    return v.filter(function (x) { return /Samantha|Ava|Allison|Google US|Aria|Jenny/.test(x.name); })[0] || v.filter(function (x) { return !odd.test(x.name); })[0];
  };
  var speak = function (text, rate) {
    var u = new SpeechSynthesisUtterance(text), v = voice();
    u.lang = 'en-US'; u.rate = rate; if (v) u.voice = v; synth.speak(u);
  };
  if (!synth) document.documentElement.classList.add('mute'); else synth.getVoices();
  var clip = null, rest = function () {}; // rest: 장 듣기를 잠깐 멈춘다
  var say = function (w, c) {
    rest(); if (clip) clip.pause(); if (synth) synth.cancel();
    var own = function () { if (synth) { synth.cancel(); speak(w, .8); } };
    if (!c) return own();
    var a = clip = new Audio(root + 'say/' + c + '.m4a'), p;
    a.addEventListener('error', own); p = a.play(); if (p) p.catch(function () { /* 다른 소리를 눌러 멈춤 */ });
  };

  // 보는 방법: 함께 · 한글 · 영어
  if (reader) {
    var show = function (v) {
      reader.dataset.view = v;
      $$('[data-view]', $('.seg')).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.view === v); });
    };
    if ($('.seg')) {
      show(get('bs-view', 'both'));
      $('.seg').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (b) { show(b.dataset.view); set('bs-view', b.dataset.view); reader.dispatchEvent(new Event('view')); } });
    }
  }

  // 장 듣기: 함께(한글 한 절 → 영어 한 절) · 한글 · 영어. 누를 때만 받는다. 읽는 절에 빛을 비추고, 절 번호를 누르면 그 절부터 읽는다
  var read = $('[data-read]'), bar = $('.player');
  if (read && bar && window.Audio) {
    var au = null, kind = '', src = '', hold = false, was = -1, touched = 0, T = JSON.parse(($('#times') || {}).textContent || '{}');
    var seek = $('input', bar), time = $('.time', bar), slow = $('[data-slow]', bar), fail = $('.fail', bar), mixed = bar.dataset.m && T.b;
    var rowsAt = $$('.verses .v').map(function (x) { return +x.id.slice(1); });
    var rowOf = function (v) { return rowsAt.filter(function (n) { return n <= v; }).pop(); };
    var SEG = { both: T.b || [], ko: (T.b || []).filter(function (x) { return x[1] === 'k'; }), en: (T.e || []).map(function (x) { return [rowOf(x[0]), 'e', x[1], x[2]]; }) };
    var NAME = { both: '함께 듣기', ko: '한글 듣기', en: '영어 듣기' };
    var BY = { both: '한글은 AI 음성, 영어는 미국 성우의 녹음', ko: 'AI 음성', en: '미국 성우 Bob Souer의 녹음' };
    var mode = function () { var v = reader.dataset.view; return v === 'en' || !mixed ? 'en' : v; };
    // 한글만 들을 때는 같은 소리에서 영어를 건너뛴다. 그래서 막대와 시각은 '읽는 곳'만 이어 붙인 시간으로 보인다
    var spans = function () { return kind === 'ko' ? SEG.ko.map(function (x) { return [x[2] - .05, x[3] + .15]; }) : [[0, au && au.duration || 0]]; };
    var total = function () { return spans().reduce(function (n, x) { return n + x[1] - x[0]; }, 0); };
    var toV = function (t) { var n = 0; spans().forEach(function (x) { n += Math.max(0, Math.min(t, x[1]) - x[0]); }); return n; };
    var toT = function (v) { var t = 0; spans().some(function (x) { var d = x[1] - x[0]; t = x[0] + Math.min(v, d); v -= d; return v <= 0; }); return t; };
    var slowly = function () { return slow.getAttribute('aria-pressed') === 'true'; };
    var clock = function (n) { n = Math.floor(n || 0); return Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2); };
    var face = function () { var on = !!au && !au.paused; $('span', read).textContent = on ? '잠깐 멈추기' : au && au.currentTime > .5 ? '이어 듣기' : NAME[mode()]; read.classList.toggle('on', on); };
    var light = function (i) { // 읽는 절(구간 순번)에 빛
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
      if (kind === 'ko' && au && !au.paused && !au.seeking && L.length) { // 영어 차례가 되면 다음 한글로
        if (i >= 0 && t > L[i][3] + .12) { if (L[i + 1]) au.currentTime = L[i + 1][2] - .05; else return end(); }
      }
      if (au) light(i);
      if (!hold) seek.value = d ? toV(t) / d * 1000 : 0;
      time.textContent = clock(hold ? seek.value / 1000 * d : toV(t)) + (d ? ' / ' + clock(d) : ''); seek.setAttribute('aria-valuetext', time.textContent);
    };
    var end = function () { au.pause(); au.currentTime = 0; light(-1); tick(); face(); };
    var tell = function () { $('.by', bar).textContent = BY[mode()] + (SEG[mode()].length ? '. 절 번호를 누르면 거기부터 읽어요.' : ''); };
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
      if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: $('h1').firstChild.textContent.trim(), artist: kind === 'en' ? 'Bob Souer' : NAME[kind], album: '바이블스토리 한영 성경' });
    };
    // 절(줄)부터 듣는다. 보는 방법이 바뀌었으면 그에 맞는 소리로 바꾼다
    var from = function (row, lang) {
      var k = mode(), url = k === 'en' ? bar.dataset.a : bar.dataset.m; if (synth) synth.cancel(); if (clip) clip.pause();
      fail.hidden = true; bar.hidden = false; if (reader.dataset.view === 'ko' && k === 'en') show('both');
      var change = !au || (url !== src && !(k === 'en' && src === bar.dataset.b)); kind = k; tell();
      var g = SEG[k].filter(function (x) { return x[0] === row && (!lang || k !== 'both' || x[1] === lang); })[0] || SEG[k].filter(function (x) { return x[0] >= row; })[0], at = !row ? (k === 'ko' && SEG.ko[0] ? SEG.ko[0][2] - .05 : 0) : g ? Math.max(0, g[2] - .08) : 0;
      if (change) start(url, at); else { was = -1; au.currentTime = at; tick(); if (au.paused) au.play(); }
      $$('.verses .v > b').forEach(function (b) { b.setAttribute('role', 'button'); b.tabIndex = 0; b.title = b.textContent + '절부터 듣기'; b.setAttribute('aria-label', b.title); });
    };
    rest = function () { if (au && !au.paused) au.pause(); };
    read.hidden = false; slow.setAttribute('aria-pressed', get('bs-slow', false)); face();
    read.addEventListener('click', function () { if (!au || (kind !== mode() && au.paused)) { var g = SEG[kind] && SEG[kind][was]; from(g && g[0]); } else if (au.paused) { if (clip) clip.pause(); au.play(); } else au.pause(); });
    reader.addEventListener('view', function () { // 듣다가 보는 방법을 바꾸면 읽던 절부터 이어 듣는다
      if (!au) return face(); if (au.paused || kind === mode()) { if (kind !== mode()) { tell(); } return face(); }
      var g = SEG[kind][was]; from(g ? g[0] : 0);
    });
    seek.addEventListener('input', function () { hold = true; tick(); });
    seek.addEventListener('change', function () { if (au && au.duration) au.currentTime = toT(seek.value / 1000 * total()); hold = false; was = -1; tick(); });
    slow.addEventListener('click', function () { slow.setAttribute('aria-pressed', !slowly()); set('bs-slow', slowly()); if (au) au.playbackRate = slowly() ? .8 : 1; });
    $('[data-back]', bar).addEventListener('click', function () { // 2초 넘게 읽었으면 이 절 처음으로, 아니면 앞 절로
      if (!au) return; var L = SEG[kind], g = L[was]; if (!g) { au.currentTime = Math.max(0, au.currentTime - 10); return tick(); }
      var first = L.filter(function (x) { return x[0] === g[0]; })[0], at = rowsAt.indexOf(g[0]);
      from(au.currentTime - first[2] > 2 || !at ? g[0] : rowsAt[at - 1]);
    });
    var jump = function (ev) { var b = ev.target.closest('.verses .v > b'); if (!b || bar.hidden) return; if (ev.type === 'keydown' && ev.key !== 'Enter' && ev.key !== ' ') return; ev.preventDefault(); from(+b.parentNode.id.slice(1)); };
    reader.addEventListener('click', jump); reader.addEventListener('keydown', jump);
    ['wheel', 'touchmove'].forEach(function (n) { addEventListener(n, function () { touched = Date.now(); }, { passive: true }); });
  }

  // 내 단어장
  var kept = get('bs-words', []);
  var has = function (w) { return kept.some(function (x) { return x.w === w; }); };
  var here = (location.pathname.match(/bible\/([a-z0-9]{3})\/(\d+)\//) || []).slice(1).join('/');
  var paint = function () { $$('.keep').forEach(function (b) { b.setAttribute('aria-pressed', has((b.closest('[data-w]') || b).dataset.w)); }); };
  var keep = function (w) {
    if (has(w)) kept = kept.filter(function (x) { return x.w !== w; }); else kept.unshift({ w: w, at: here });
    set('bs-words', kept); paint();
  };

  // 사전: 처음 필요할 때 한 번 받는다
  var dict = null;
  var load = function () {
    if (!dict) dict = fetch(root + 'lex.json').then(function (r) { return r.json(); }).then(function (d) {
      d.at = {}; d.words.forEach(function (x, i) { d.at[x[0].toLowerCase()] = i; });
      d.snd = function (w) { return d.no.indexOf(w) >= 0 ? '' : d.say[w] || w; }; return d;
    });
    return dict;
  };
  var icon = function (id) { return '<svg><use href="#' + id + '"/></svg>'; };
  var entry = function (w, pos, ipa, ko, savable, snd) {
    var box = el('div', 'entry'); box.dataset.w = w;
    var s = el('button', 'say'); s.type = 'button'; s.dataset.say = w; if (snd) s.dataset.c = snd; s.setAttribute('aria-label', w + ' 발음 듣기'); s.innerHTML = icon('say'); box.appendChild(s);
    var d = el('div'), b = el('b', '', w); b.lang = 'en'; d.appendChild(b);
    if (ipa) { d.appendChild(document.createTextNode(' ')); d.appendChild(el('span', 'ipa', '[' + ipa + ']')); }
    var p = el('p', 'ko'); if (pos) { p.appendChild(el('i', '', pos)); p.appendChild(document.createTextNode(' ')); } p.appendChild(el('span', '', ko)); d.appendChild(p); box.appendChild(d);
    if (savable) { var k = el('button', 'keep'); k.type = 'button'; k.setAttribute('aria-label', w + ' 단어장에 담기'); k.innerHTML = icon('keep'); box.appendChild(k); }
    return box;
  };

  // 영어 본문의 낱말을 누르면 뜻이 뜬다
  var pop = null;
  var close = function () { if (pop) { pop.remove(); pop = null; } };
  var open = function (box, r) {
    close(); pop = box; box.id = 'pop'; box.setAttribute('role', 'status'); document.body.appendChild(box); paint();
    if (innerWidth > 620) {
      var w = box.offsetWidth, x = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 12));
      var below = r.bottom + 10 + box.offsetHeight < innerHeight;
      box.style.left = x + scrollX + 'px'; box.style.top = (below ? r.bottom + 10 : r.top - box.offsetHeight - 10) + scrollY + 'px';
    }
  };
  var wordAt = function (ev) {
    var n, o;
    if (document.caretPositionFromPoint) { var c = document.caretPositionFromPoint(ev.clientX, ev.clientY); if (c) { n = c.offsetNode; o = c.offset; } }
    else if (document.caretRangeFromPoint) { var g = document.caretRangeFromPoint(ev.clientX, ev.clientY); if (g) { n = g.startContainer; o = g.startOffset; } }
    if (!n || n.nodeType !== 3) return null;
    var t = n.data, a = o, z = o;
    while (a > 0 && /[A-Za-z]/.test(t[a - 1])) a--;
    while (z < t.length && /[A-Za-z]/.test(t[z])) z++;
    if (a === z) return null;
    var range = document.createRange(); range.setStart(n, a); range.setEnd(n, z);
    var box = range.getBoundingClientRect();
    if (ev.clientX < box.left - 8 || ev.clientX > box.right + 8 || ev.clientY < box.top - 8 || ev.clientY > box.bottom + 8) return null;
    return { w: t.slice(a, z), r: box };
  };
  var own = JSON.parse(reader && reader.dataset.own || '{}'); // 이 장에서만 개역한글이 다르게 적은 이름
  var look = function (w, r) {
    load().then(function (d) {
      if (d.names[w]) return open(entry(w, '', d.names[w][0], own[w] || d.names[w][1], false, d.snd(w)), r);
      var l = w.toLowerCase(), i = l in d.at ? d.at[l] : d.forms[l], x = d.words[i];
      open(x ? entry(x[0], x[1], x[2], x[3], true, d.snd(x[0])) : entry(w, '', '', '이 사전에는 없는 낱말이에요.'), r);
    }).catch(function () { dict = null; open(entry(w, '', '', '뜻을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'), r); });
  };

  document.addEventListener('click', function (ev) {
    var t = ev.target, b;
    if ((b = t.closest('.say'))) return say(b.dataset.say, b.dataset.c);
    if ((b = t.closest('.keep'))) { keep(b.closest('[data-w]').dataset.w); if ($('#mine') && !pop) mine(); return; }
    if ((b = t.closest('.lex.off .ko'))) { b.classList.toggle('seen'); return; }
    var k = t.closest('.verses a.k'), ph = t.closest('.verses a.ph');
    if (ph) {
      ev.preventDefault(); var li = $(ph.getAttribute('href'));
      return open(entry(li.dataset.w, '숙', '', $('.ko', li).textContent, false, $('.say', li).dataset.c), ph.getBoundingClientRect());
    }
    if (k) { ev.preventDefault(); return look(k.textContent, k.getBoundingClientRect()); }
    if (t.closest('.verses .en') && !String(getSelection())) { var at = wordAt(ev); if (at) return look(at.w, at.r); }
    if (pop && !t.closest('#pop')) close();
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') close(); });

  // 뜻 가리기
  var hide = $('[data-hide]');
  if (hide) hide.addEventListener('click', function () {
    var on = hide.getAttribute('aria-pressed') !== 'true'; hide.setAttribute('aria-pressed', on); hide.textContent = on ? '뜻 보이기' : '뜻 가리기';
    $$('.lex:not(.nam)').forEach(function (u) { u.classList.toggle('off', on); }); $$('.ko.seen').forEach(function (x) { x.classList.remove('seen'); });
  });

  // 낱말 시험: 이 쪽의 낱말에서 뜻을 고른다. 틀리면 다시 고를 수 있다
  var mix = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; };
  var test = $('[data-test]'), box = $('#test');
  if (test) test.addEventListener('click', function () {
    var all = $$('.lex:not(.idi):not(.nam) li').map(function (li) { return { w: li.dataset.w, c: $('.say', li).dataset.c, ipa: ($('.ipa', li) || {}).textContent || '', ko: $('.ko span', li).textContent }; });
    box.hidden = false; box.textContent = '';
    if (all.length < 4) { box.appendChild(el('p', '', '낱말을 네 개 이상 담으면 시험을 볼 수 있어요.')); return; }
    var ask = mix(all).slice(0, 8), n = 0, right = 0;
    var next = function () {
      box.textContent = '';
      if (n >= ask.length) {
        box.appendChild(el('p', 'point', ask.length + '개 가운데 ' + right + '개를 한 번에 맞혔어요.'));
        var a = el('button', 'btn navy', '한 번 더'); a.type = 'button'; a.addEventListener('click', function () { test.click(); }); box.appendChild(a); return;
      }
      var q = ask[n], first = true, f = el('fieldset'), l = el('legend'); l.appendChild(document.createTextNode((n + 1) + '. ')); var b = el('span', 'en', q.w); b.lang = 'en'; l.appendChild(b); l.appendChild(el('span', 'ipa', ' ' + q.ipa)); f.appendChild(l);
      mix(mix(all.filter(function (x) { return x.ko !== q.ko; })).slice(0, 3).concat(q)).forEach(function (x) {
        var o = el('button', '', x.ko); o.type = 'button'; f.appendChild(o);
        o.addEventListener('click', function () {
          if (f.dataset.done) return;
          if (x === q) { f.dataset.done = 1; o.classList.add('right'); if (first) right++; n++; say(q.w, q.c); setTimeout(next, 900); }
          else { first = false; o.classList.add('wrong'); o.disabled = true; }
        });
      });
      box.appendChild(f);
    };
    next(); box.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });

  // 내 단어장 쪽
  var names = { };
  var mine = function () {
    load().then(function (d) {
      var ul = $('#mine'); ul.textContent = '';
      kept.forEach(function (x) {
        var i = d.at[x.w.toLowerCase()], w = d.words[i]; if (!w) return;
        var li = el('li'), en = entry(w[0], w[1], w[2], w[3], true, d.snd(w[0])); li.dataset.w = w[0];
        while (en.firstChild) li.appendChild(en.firstChild);
        if (x.at) { var a = el('a', 'at', '본문'); a.href = root + x.at + '/#w' + i; li.insertBefore(a, li.lastChild); }
        ul.appendChild(li);
      });
      $('#mine-no').hidden = ul.children.length > 0; $('#study .acts').hidden = !ul.children.length; paint();
    });
  };
  if ($('#mine')) mine();
  paint();

  // 성경 찾아가기: '요 3:16', '시편 23편', 'John 3'
  var go = $('#go');
  if (go) {
    var books = JSON.parse($('#books').textContent), norm = function (s) { return s.toLowerCase().replace(/\s+/g, ''); };
    var ALSO = { mt: 'matthew', mk: 'mark', lk: 'luke', jn: 'john', '1jn': '1john', '2jn': '2john', '3jn': '3john', dt: 'deuteronomy', jdg: 'judges', jas: 'james', ezk: 'ezekiel', phm: 'philemon', phlm: 'philemon', songofsolomon: 'songofsongs' };
    var where = function (s) {
      var m = s.trim().replace(/요한\s*([123])\s*서/, function (x, n) { return '요한' + '일이삼'[n - 1] + '서'; }).replace(/(\d)\s*절?\s*[-~–—,]\s*\d.*$/, '$1') // '16-18'은 앞 절로
        .match(/^((?:[1-3]\s*)?[^\d:]+?)(?:\s*(\d+)\s*(?:[장편:.]\s*(\d+)?)?\s*절?)?$/); if (!m) return null;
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
