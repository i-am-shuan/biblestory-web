// 바이블스토리 홈페이지: 오늘의 이야기 · 찾기 · 퀴즈 · 영상. 방문 기록은 모으지 않는다.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // 오늘의 이야기: 날짜로 고른다(누가 보아도 같은 날 같은 이야기, 108일에 한 바퀴)
  var picks = $('#picks'), today = $('#today');
  if (picks && today) {
    var list = JSON.parse(picks.textContent), now = new Date();
    var day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
    var p = list[(day * 5) % list.length]; // 5씩 건너뛰어 날마다 다른 책이 나온다
    today.href = 'stories/' + p.id + '/';
    $('b', today).textContent = p.t; $('.ref', today).textContent = p.r; $('.d', today).textContent = p.d;
    var im = $('#today-img'); im.href = today.href; $('img', im).src = 'img/card/' + p.id + '_' + p.k + '.webp';
  }

  // 함께하는 방법: 홈페이지 주소 보내기(휴대폰은 보내기 창, 컴퓨터는 주소 복사)
  $$('[data-tell]').forEach(function (b) {
    var url = b.dataset.tell, can = !!navigator.share; if (!can && !navigator.clipboard) return;
    if (!can) b.textContent = '홈페이지 주소 복사하기';
    b.hidden = false;
    b.addEventListener('click', function () {
      if (can) { navigator.share({ title: '바이블스토리', text: '그림과 소리로 만나는 성경 이야기', url: url }).catch(function () {}); return; }
      navigator.clipboard.writeText(url).then(function () { b.textContent = '주소를 복사했어요'; }, function () { b.textContent = url.replace(/^https?:\/\/|\/$/g, ''); });
    });
  });

  // 메뉴: 바깥을 누르거나 Esc를 누르거나 다른 쪽에서 되돌아오면 닫혀 있다
  var menu = $('.mn-more');
  if (menu) {
    document.addEventListener('click', function (ev) { if (menu.open && !menu.contains(ev.target)) menu.open = false; });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } });
    addEventListener('pageshow', function () { menu.open = false; });
  }

  // 이야기 찾기
  var find = $('#find');
  if (find) {
    // '창세기 37:3' · '창세기 37장 3절'은 창세기 37장으로. 책과 장은 한 낱말로 견준다('창세기37' 꼴)
    var split = function (s) {
      return s.trim().replace(/요한\s*([123])\s*서/g, function (x, n) { return '요한' + '일이삼'[n - 1] + '서'; }).replace(/(\d+)\s*[-~–—]\s*\d+\s*([장편])/g, '$1$2').replace(/(\d+)\s*(?::|장|편)\s*\d+(?:\s*[-~–—,]\s*\d+)*\s*절?/g, '$1').replace(/([가-힣])\s*(\d+)\s*[장편]?(?=\s|$)/g, '$1$2').split(/\s+/).filter(Boolean);
    };
    var hit = function (t, w, loose) { // 그대로 없으면 조사를 떼고('노아의') 띄어쓰기도 보지 않는다('사자굴')
      var d = t.dataset.w; if (/[가-힣]\d+$/.test(w) || w === '에서') return (' ' + d + ' ').indexOf(' ' + w + ' ') >= 0;
      if (d.indexOf(w) >= 0) return true;
      if (!loose) return false;
      var s = w.length > 2 ? w.replace(/(?:의|과|와|이|가|은|는|을|를)$/, '') : w;
      return d.indexOf(s) >= 0 || d.replace(/\s+/g, '').indexOf(w) >= 0;
    };
    var run = function () {
      var words = split(find.value), any = false;
      var loose = !$$('.tile[data-w]').some(function (t) { return words.every(function (w) { return hit(t, w); }); });
      $$('.group').forEach(function (g) {
        var n = 0;
        $$('.tile', g).forEach(function (t) {
          var ok = words.every(function (w) { return hit(t, w, loose); });
          t.hidden = !ok; if (ok) n++;
        });
        g.hidden = !n; if (n) any = true;
      });
      $('#none').hidden = any;
    };
    var q = new URLSearchParams(location.search).get('q');
    if (q) { find.value = q; run(); }
    find.addEventListener('input', run);
  }

  // 퀴즈: 틀리면 힌트를 보여 주고 다시 고를 수 있다
  $$('.quiz fieldset').forEach(function (f) {
    f.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b || f.dataset.done) return;
      if (b.hasAttribute('data-ok')) {
        b.classList.add('right'); f.dataset.done = 1; $('.hint', f).hidden = true;
        $$('button', f).forEach(function (x) { x.disabled = x !== b; });
      } else { b.classList.add('wrong'); b.disabled = true; $('.hint', f).hidden = false; }
    });
  });

  // 예약해 둔 영상은 공개 시각이 지나면 보인다
  $$('[data-from]').forEach(function (x) { if (Date.now() >= Date.parse(x.dataset.from)) x.hidden = false; });

  // 영상: 누르기 전에는 유튜브에 아무것도 묻지 않는다
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-yt]');
    if (b) {
      var i = document.createElement('iframe');
      i.src = 'https://www.youtube-nocookie.com/embed/' + b.dataset.yt + '?autoplay=1&rel=0&playsinline=1';
      i.title = b.getAttribute('aria-label'); i.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; i.allowFullscreen = true;
      i.referrerPolicy = 'strict-origin-when-cross-origin';
      b.replaceWith(i);
    }
    if (ev.target.closest('[data-print]')) window.print();
  });

  // 말씀 길: 접어 둔 본문도 종이에는 나온다
  addEventListener('beforeprint', function () { document.querySelectorAll('.passage').forEach(function (d) { d.open = true; }); });
})();
