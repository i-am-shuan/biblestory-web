// 한영 성경: 보는 방법 · 발음 듣기 · 낱말 뜻 · 뜻 가리기 · 낱말 시험 · 내 단어장. 고른 것은 이 기기에만 저장한다.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var get = function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  var set = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장을 막은 브라우저: 이번 방문에만 쓴다 */ } };
  var el = function (tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; };
  var root = (document.currentScript || $('script[src$="bible.js"]')).src.replace(/bible\.js.*$/, '') + 'bible/';
  var reader = $('.reader');

  // 낱말 발음: 기기에 들어 있는 영어 목소리로 읽는다(장 전체는 아래의 녹음)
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

  // 보는 방법: 함께 · 한글 · 영어
  if (reader) {
    var show = function (v) {
      reader.dataset.view = v;
      $$('[data-view]', $('.seg')).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.view === v); });
    };
    if ($('.seg')) {
      show(get('bs-view', 'both'));
      $('.seg').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (b) { show(b.dataset.view); set('bs-view', b.dataset.view); } });
    }
  }

  // 영어 듣기: 미국 성우 Bob Souer가 BSB를 읽은 녹음(CC0). 누를 때만 받고, 앞 주소가 안 되면 원래 배포처에서 받는다
  var read = $('[data-read]'), bar = $('.player');
  if (read && bar && window.Audio) {
    var au = null, hold = false, seek = $('input', bar), time = $('.time', bar), slow = $('[data-slow]', bar), fail = $('.fail', bar);
    var slowly = function () { return slow.getAttribute('aria-pressed') === 'true'; };
    var clock = function (n) { n = Math.floor(n || 0); return Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2); };
    var face = function () { var on = !!au && !au.paused; $('span', read).textContent = on ? '잠깐 멈추기' : au ? '이어 듣기' : '영어 듣기'; read.classList.toggle('on', on); };
    var tick = function () {
      var d = au && au.duration || 0; if (!hold) seek.value = d ? au.currentTime / d * 1000 : 0;
      time.textContent = clock(hold ? seek.value / 1000 * d : au && au.currentTime) + (d ? ' / ' + clock(d) : ''); seek.setAttribute('aria-valuetext', time.textContent);
    };
    var start = function (src, at) {
      var a = au = new Audio(src); a.playbackRate = slowly() ? .8 : 1;
      a.addEventListener('loadedmetadata', function () { if (at) a.currentTime = at; tick(); });
      a.addEventListener('timeupdate', tick); a.addEventListener('play', face); a.addEventListener('pause', face);
      a.addEventListener('ended', function () { a.currentTime = 0; tick(); face(); });
      a.addEventListener('error', function () {
        if (src !== bar.dataset.b) return start(bar.dataset.b, a.currentTime);
        au = null; face(); fail.hidden = false;
      });
      var p = a.play(); if (p) p.catch(face);
      if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: $('h1 [lang=en]').textContent, artist: 'Bob Souer', album: 'Berean Standard Bible' });
    };
    read.hidden = false; slow.setAttribute('aria-pressed', get('bs-slow', false));
    read.addEventListener('click', function () {
      if (synth) synth.cancel(); fail.hidden = true; bar.hidden = false; if (reader.dataset.view === 'ko') show('both');
      if (!au) start(bar.dataset.a, 0); else if (au.paused) au.play(); else au.pause();
    });
    seek.addEventListener('input', function () { hold = true; tick(); });
    seek.addEventListener('change', function () { if (au && au.duration) au.currentTime = seek.value / 1000 * au.duration; hold = false; tick(); });
    slow.addEventListener('click', function () { slow.setAttribute('aria-pressed', !slowly()); set('bs-slow', slowly()); if (au) au.playbackRate = slowly() ? .8 : 1; });
    $$('[data-jump]', bar).forEach(function (b) { b.addEventListener('click', function () { if (au) { au.currentTime = Math.max(0, au.currentTime + Number(b.dataset.jump)); tick(); } }); });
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
      d.at = {}; d.words.forEach(function (x, i) { d.at[x[0].toLowerCase()] = i; }); return d;
    });
    return dict;
  };
  var icon = function (id) { return '<svg><use href="#' + id + '"/></svg>'; };
  var entry = function (w, pos, ipa, ko, savable) {
    var box = el('div', 'entry'); box.dataset.w = w;
    var s = el('button', 'say'); s.type = 'button'; s.dataset.say = w; s.setAttribute('aria-label', w + ' 발음 듣기'); s.innerHTML = icon('say'); box.appendChild(s);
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
  var look = function (w, r) {
    load().then(function (d) {
      if (d.names[w]) return open(entry(w, '', d.names[w][0], d.names[w][1]), r);
      var l = w.toLowerCase(), i = l in d.at ? d.at[l] : d.forms[l], x = d.words[i];
      open(x ? entry(x[0], x[1], x[2], x[3], true) : entry(w, '', '', '이 사전에는 없는 낱말이에요.'), r);
    }).catch(function () { dict = null; open(entry(w, '', '', '뜻을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'), r); });
  };

  document.addEventListener('click', function (ev) {
    var t = ev.target, b;
    if ((b = t.closest('.say'))) { if (synth) { synth.cancel(); speak(b.dataset.say, .8); } return; }
    if ((b = t.closest('.keep'))) { keep(b.closest('[data-w]').dataset.w); if ($('#mine') && !pop) mine(); return; }
    if ((b = t.closest('.lex.off .ko'))) { b.classList.toggle('seen'); return; }
    var k = t.closest('.verses a.k'), ph = t.closest('.verses a.ph');
    if (ph) {
      ev.preventDefault(); var li = $(ph.getAttribute('href'));
      return open(entry(li.dataset.w, '숙', '', $('.ko', li).textContent), ph.getBoundingClientRect());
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
    var all = $$('.lex:not(.idi):not(.nam) li').map(function (li) { return { w: li.dataset.w, ipa: ($('.ipa', li) || {}).textContent || '', ko: $('.ko span', li).textContent }; });
    box.hidden = false; box.textContent = '';
    if (all.length < 4) { box.appendChild(el('p', '', '낱말을 네 개 넘게 담으면 시험을 볼 수 있어요.')); return; }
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
          if (x === q) { f.dataset.done = 1; o.classList.add('right'); if (first) right++; n++; if (synth) { synth.cancel(); speak(q.w, .8); } setTimeout(next, 900); }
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
        var li = el('li'), en = entry(w[0], w[1], w[2], w[3], true); li.dataset.w = w[0];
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
    var where = function (s) {
      var m = s.trim().match(/^((?:[1-3]\s*)?[^\d:]+?)(?:\s*(\d+)\s*(?:[장편:]\s*(\d+)?)?\s*절?)?$/); if (!m) return null;
      var k = norm(m[1]), b = books.filter(function (x) { return norm(x[2]) === k || x[3] === k || norm(x[4]) === k; })[0]
        || books.filter(function (x) { return k.length > 1 && (norm(x[2]).indexOf(k) === 0 || norm(x[4]).indexOf(k) === 0); })[0];
      if (!b || (m[2] && (+m[2] < 1 || +m[2] > b[1]))) return null;
      return b[0] + '/' + (m[2] ? +m[2] + '/' + (m[3] ? '#v' + +m[3] : '') : '');
    };
    go.addEventListener('submit', function (ev) { ev.preventDefault(); var u = where($('#q').value); $('#go-no').hidden = !!u; if (u) location.href = u; });
  }
})();
