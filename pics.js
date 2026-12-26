// 그림 동화 · 성경 흐름: 큰 그림책으로 넘겨 보기, 책장 넘기기, 이야기 찾기, 약속 짝 찾기 놀이.
// 이 파일이 없어도 쪽을 내리며 모두 읽을 수 있다. 소리와 방문 기록은 없다.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var el = function (tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; };
  var btn = function (cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  if (!window.HTMLDialogElement) return;

  // ── 온 화면 창: 휴대폰의 '뒤로'로도 닫힌다 ──
  function sheet(cls, name, shut) {
    var d = el('dialog', 'pb-view ' + cls), top = el('div', 'pb-top'), pushed = false, done = false;
    d.setAttribute('aria-label', name);
    top.appendChild(el('b', '', name)); top.appendChild(btn('pb-close', '닫기', function () { d.close(); }));
    d.appendChild(top); document.body.appendChild(d);
    var back = function () { pushed = false; d.close(); };
    d.addEventListener('close', function () {
      if (done) return; done = true;
      removeEventListener('popstate', back); document.documentElement.style.overflow = '';
      if (pushed) history.back(); else if (location.hash === '#big') history.replaceState(null, '', location.pathname);
      d.remove(); if (shut) shut();
    });
    d.open_ = function () {
      if (location.hash !== '#big') { history.pushState({ big: 1 }, ''); pushed = true; }
      addEventListener('popstate', back); document.documentElement.style.overflow = 'hidden'; d.showModal();
    };
    return d;
  }

  // ── 큰 그림책 ──
  function pages(ol) {
    var out = [];
    $$('li', ol).forEach(function (li, k) {
      var im = $('img', li), head = $('h2, h3', li);
      $$('p:not([class])', li).forEach(function (p, i) { out.push({ src: im.getAttribute('src'), li: k, head: !i && head ? head.textContent : '', text: p.textContent }); });
    });
    return out;
  }
  function read(ol, at) {
    var list = pages(ol), i = at || 0, d = sheet('pb-book', ol.dataset.title, function () { var li = $$('li', ol)[list[Math.min(i, list.length - 1)].li]; if (li) li.scrollIntoView({ block: 'center', behavior: 'auto' }); });
    var bar = el('i', 'pb-bar'), stage = el('div', 'pb-stage'), pic = el('div', 'pb-frame'), im = el('img'), say = el('div', 'pb-say'), ctl = el('div', 'pb-ctl'), no = el('span', 'pb-no');
    var prev = btn('pb-prev', '‹ 앞', function () { go(i - 1); }), next = btn('pb-next', '다음 ›', function () { go(i + 1); });
    say.setAttribute('aria-live', 'polite'); im.alt = ''; pic.appendChild(im); stage.appendChild(pic); stage.appendChild(say);
    ctl.appendChild(prev); ctl.appendChild(no); ctl.appendChild(next); d.appendChild(bar); d.appendChild(stage); d.appendChild(ctl);
    function go(n) {
      if (n < 0) return;
      if (n > list.length) { if (ol.dataset.next) location.replace(ol.dataset.next + '#big'); else d.close(); return; }
      i = n; var p = list[i]; say.textContent = '';
      d.classList.toggle('end', !p);
      if (p) {
        if (im.getAttribute('src') !== p.src) { im.src = p.src; pic.className = 'pb-frame'; void pic.offsetWidth; pic.className = 'pb-frame in'; }
        im.style.transformOrigin = ['30% 40%', '70% 45%', '50% 70%'][i % 3]; // 같은 그림이 이어질 때도 조금씩 다르게 다가간다
        im.style.transform = i % 2 ? 'scale(1.05)' : 'none';
        if (p.head) say.appendChild(el('b', '', p.head));
        say.appendChild(el('p', '', p.text));
        var q = list[i + 1]; if (q && q.src !== p.src) new Image().src = q.src;
      } else { // 마지막 장: 기억할 한 문장
        if (ol.dataset.key) { say.appendChild(el('b', '', '이것만은 기억해요')); say.appendChild(el('p', '', ol.dataset.key)); }
        else say.appendChild(el('p', '', '이야기를 다 보았어요.'));
        var two = el('div', 'pb-two'); two.appendChild(btn('pb-again', '다시 보기', function () { go(0); next.focus(); })); say.appendChild(two);
        if (ol.dataset.bible) { var a = el('a', 'pb-again', '성경에서 읽기'); a.href = ol.dataset.bible; two.appendChild(a); }
      }
      no.textContent = p ? (i + 1) + ' / ' + list.length : '끝';
      bar.style.width = (Math.min(i + 1, list.length) / list.length * 100) + '%';
      prev.disabled = !i; next.textContent = p ? '다음 ›' : ol.dataset.next ? ol.dataset.label + ' ›' : '닫기';
    }
    var x0 = null, y0 = 0;
    stage.addEventListener('touchstart', function (ev) { x0 = ev.touches.length === 1 ? ev.touches[0].clientX : null; y0 = ev.touches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', function (ev) {
      if (x0 === null) return;
      var dx = ev.changedTouches[0].clientX - x0, dy = ev.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? i + 1 : i - 1);
    }, { passive: true });
    pic.addEventListener('click', function () { if (i < list.length) go(i + 1); });
    d.addEventListener('keydown', function (ev) {
      var k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0 }[ev.key];
      if (k !== undefined) { ev.preventDefault(); if (k <= list.length) go(k); }
    });
    d.open_(); go(i); next.focus();
  }
  $$('.pb-big').forEach(function (p) {
    p.hidden = false; var b = $('button', p);
    b.addEventListener('click', function () { read($('#' + b.dataset.big)); });
  });
  $$('.pb-scenes').forEach(function (ol) { // 그림을 눌러도 그 장면부터 크게 열린다
    $$('li', ol).forEach(function (li, k) {
      var im = $('img', li); im.classList.add('zoom');
      im.addEventListener('click', function () { read(ol, pages(ol).findIndex(function (p) { return p.li === k; })); });
    });
  });
  if (location.hash === '#big' && $('.pb-scenes')) read($('.pb-scenes'));

  // ── 책장: 마우스로도 옆으로 넘기게 단추를 단다 ──
  $$('.pb-row').forEach(function (row) {
    var line = $('.pb-line', row);
    var go = function (d) { return function () { line.scrollBy({ left: d * line.clientWidth * .8, behavior: 'smooth' }); }; };
    var l = btn('pb-l', '‹', go(-1)), r = btn('pb-r', '›', go(1)); l.setAttribute('aria-label', '앞쪽 책 보기'); r.setAttribute('aria-label', '뒤쪽 책 보기');
    var see = function () { l.hidden = line.scrollLeft < 8; r.hidden = line.scrollLeft + line.clientWidth > line.scrollWidth - 8; };
    row.appendChild(l); row.appendChild(r); line.addEventListener('scroll', see, { passive: true }); addEventListener('resize', see); see();
  });

  // ── 이야기 찾기: 제목 · 사람 이름 · '요나 2장' ──
  var find = $('#pb-find');
  if (find) {
    var data = null, input = $('input', find), box = $('#pb-found'), grid = $('.pb-grid', box), none = $('.none', box), all = $('#pb-all'), names = {};
    $$('.pb-cover').forEach(function (a) { names[a.getAttribute('href').split('/').slice(-2)[0]] = $('b', a).textContent; });
    find.hidden = false;
    var show = function () {
      var q = input.value.trim(); box.hidden = !q; all.hidden = !!q; grid.textContent = ''; if (!q || !data) return;
      var ref = /^(.*?)\s*(\d+)\s*(?:장|편)?$/.exec(q), flat = function (s) { return s.replace(/\s+/g, ''); }, words = q.split(/\s+/);
      var hit = data.filter(function (x) {
        if (ref && ref[1]) return names[x[0]].indexOf(flat(ref[1])) === 0 && parseInt(x[1], 10) === +ref[2];
        if (names[x[0]] === flat(q)) return true;
        var t = x[2] + ' ' + x[4]; return words.every(function (w) { return t.indexOf(w) >= 0; }) || flat(t).indexOf(flat(q)) >= 0;
      });
      hit.sort(function (a, b) { return b[5] - a[5]; }); // 자세히 본 대목, 긴 그림책이 있는 이야기를 먼저
      none.hidden = !!hit.length;
      hit.slice(0, 60).forEach(function (x) {
        var a = el('a', 'pb-card'), w = el('span', 'pb-pic'), im = el('img'); a.href = x[0] + '/' + x[1] + '/';
        im.src = '../img/pic/s/' + x[0] + '/' + x[3] + '.webp'; im.alt = ''; im.width = 360; im.height = 202; im.loading = 'lazy'; w.appendChild(im);
        var at = el('span', '', names[x[0]] + ' ' + (x[6] || x[1] + (x[0] === 'psa' ? '편 ' : '장 '))); if (x[5] === 1) at.appendChild(el('i', '', '긴 그림책'));
        a.appendChild(w); a.appendChild(el('b', '', x[2])); a.appendChild(at); grid.appendChild(a);
      });
    };
    input.addEventListener('input', function () {
      if (data) return show();
      if (data === null) { data = 0; fetch('find.json').then(function (r) { return r.json(); }).then(function (d) { data = d; show(); }).catch(function () { data = null; }); }
      show();
    });
  }

  // ── 약속 짝 찾기 놀이: 다섯 번. 점수도 벌도 없다 ──
  var play = $('.fl-play');
  if (play) {
    play.hidden = false;
    var pairs = $$('.fl-pairs > li').map(function (li) {
      var side = function (c) { var s = $('.' + c, li); return { src: $('img', s).getAttribute('src'), text: $('p', s).textContent, ref: $('.at', s).textContent, bible: !!$('[data-bsb]', s) }; };
      return { theme: li.dataset.theme, name: $('h2', li).textContent, a: side('a'), b: side('b') };
    });
    var shuffle = function (l) { for (var i = l.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[k]; l[k] = t; } return l; };
    $('button', play).addEventListener('click', function () {
      var d = sheet('fl-game', '약속 짝 찾기'), box = el('div', 'fl-board'), order = shuffle(pairs.slice()).slice(0, 5), n = 0; d.appendChild(box);
      var turn = function () {
        var p = order[n], seen = {}, pick = [p]; seen[p.theme] = 1; box.textContent = ''; box.scrollTop = 0;
        shuffle(pairs.slice()).forEach(function (x) { if (pick.length < 4 && !seen[x.theme]) { seen[x.theme] = 1; pick.push(x); } });
        var card = el('div', 'fl-ask'), im = el('img'); im.src = p.a.src; im.alt = ''; card.appendChild(im);
        var t = el('div'); t.appendChild(el('b', '', '하나님의 약속 ' + (n + 1) + ' / 5')); t.appendChild(el('p', p.a.bible ? 'bible' : '', p.a.text)); t.appendChild(el('span', '', p.a.ref)); card.appendChild(t); box.appendChild(card);
        box.appendChild(el('h2', '', '이 약속은 어떻게 이루어졌을까요?'));
        var say = el('p', 'fl-tell', '알맞은 그림을 눌러 보세요.'); say.setAttribute('aria-live', 'polite');
        var grid = el('div', 'fl-choose'), next = btn('btn gold', n < 4 ? '다음 약속 ›' : '다 찾았어요!', function () { n++; if (n < 5) turn(); else end(); }); next.hidden = true;
        shuffle(pick).forEach(function (x) {
          var b = btn('', '', function () {
            if (!next.hidden) return;
            if (x !== p) { b.disabled = true; say.className = 'fl-tell'; say.textContent = '그 그림은 「' + x.name + '」의 짝이에요. 다시 찾아볼까요?'; return; }
            b.classList.add('right'); $$('button', grid).forEach(function (o) { if (o !== b) o.disabled = true; });
            say.className = 'fl-tell ok'; say.textContent = '맞아요! ' + p.b.text + ' (' + p.b.ref + ')'; next.hidden = false; next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          });
          var i = el('img'); i.src = x.b.src; i.alt = x.b.text; b.appendChild(i); grid.appendChild(b);
        });
        box.appendChild(say); box.appendChild(grid); box.appendChild(next);
      };
      var end = function () {
        box.textContent = ''; box.scrollTop = 0; var im = el('img', 'fl-fin'); im.src = $('.fl-tabs img').getAttribute('src').replace('flow/tab_map', 'card/newcreation_4'); im.alt = '';
        box.appendChild(im); box.appendChild(el('h2', '', '약속 5개의 짝을 모두 찾았어요!')); box.appendChild(el('p', 'fl-tell ok', '하나님은 하신 약속을 예수님 안에서 이루셨어요.'));
        box.appendChild(btn('btn gold', '한 번 더 하기', function () { order = shuffle(pairs.slice()).slice(0, 5); n = 0; turn(); }));
      };
      d.open_(); turn();
    });
  }
})();
