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

  // 이야기 찾기
  var find = $('#find');
  if (find) {
    var run = function () {
      var words = find.value.trim().split(/\s+/).filter(Boolean), any = false;
      $$('.group').forEach(function (g) {
        var n = 0;
        $$('.tile', g).forEach(function (t) {
          var ok = words.every(function (w) { return t.dataset.w.indexOf(w) >= 0; });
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
})();
