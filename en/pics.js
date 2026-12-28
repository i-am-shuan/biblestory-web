(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var el = function (tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; };
  var btn = function (cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  if (!window.HTMLDialogElement) return;
  function sheet(cls, name, shut) {
    var d = el('dialog', 'pb-view ' + cls), top = el('div', 'pb-top'), pushed = false, done = false;
    d.setAttribute('aria-label', name);
    top.appendChild(el('b', '', name)); top.appendChild(btn('pb-close', "Close", function () { d.close(); }));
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
  function pages(ol) {
    var out = [];
    $$('li', ol).forEach(function (li, k) {
      var im = $('img', li), head = $('h2, h3', li);
      $$('p:not([class])', li).forEach(function (p, i) { 
        var at = p.nextElementSibling, bible = $('[data-bsb]', p); out.push({ src: im.getAttribute('src'), li: k, head: !i && head ? head.textContent : '', text: p.textContent, at: bible && at && at.className === 'at' ? at.textContent : '' });
      });
    });
    return out;
  }
  function read(ol, at) {
    var list = pages(ol), i = at || 0, d = sheet('pb-book', ol.dataset.title, function () { var li = $$('li', ol)[list[Math.min(i, list.length - 1)].li]; if (li) li.scrollIntoView({ block: 'center', behavior: 'auto' }); });
    var bar = el('i', 'pb-bar'), stage = el('div', 'pb-stage'), pic = el('div', 'pb-frame'), im = el('img'), say = el('div', 'pb-say'), ctl = el('div', 'pb-ctl'), no = el('span', 'pb-no');
    var prev = btn('pb-prev', "‹ Back", function () { go(i - 1); }), next = btn('pb-next', "Next ›", function () { go(i + 1); });
    say.setAttribute('aria-live', 'polite'); im.alt = ''; pic.appendChild(im); stage.appendChild(pic); stage.appendChild(say);
    ctl.appendChild(prev); ctl.appendChild(no); ctl.appendChild(next); d.appendChild(bar); d.appendChild(stage); d.appendChild(ctl);
    function go(n) {
      if (n < 0) return;
      if (n > list.length) { if (ol.dataset.next) location.replace(ol.dataset.next + '#big'); else d.close(); return; }
      i = n; var p = list[i]; say.textContent = '';
      d.classList.toggle('end', !p);
      if (p) {
        if (im.getAttribute('src') !== p.src) { im.src = p.src; pic.className = 'pb-frame'; void pic.offsetWidth; pic.className = 'pb-frame in'; }
        im.style.transformOrigin = ['30% 40%', '70% 45%', '50% 70%'][i % 3]; 
        im.style.transform = i % 2 ? 'scale(1.05)' : 'none';
        if (p.head) say.appendChild(el('b', '', p.head));
        say.appendChild(el('p', p.at ? 'bible' : '', p.text)); if (p.at) say.appendChild(el('cite', '', p.at));
        var q = list[i + 1]; if (q && q.src !== p.src) new Image().src = q.src;
      } else { 
        if (ol.dataset.key) { say.appendChild(el('b', '', "Remember this")); say.appendChild(el('p', '', ol.dataset.key)); }
        else say.appendChild(el('p', '', "You have seen the whole story."));
        var two = el('div', 'pb-two'); two.appendChild(btn('pb-again', "See it again", function () { go(0); next.focus(); })); say.appendChild(two);
        if (ol.dataset.bible) { var a = el('a', 'pb-again', "Read it in the Bible"); a.href = ol.dataset.bible; two.appendChild(a); }
      }
      no.textContent = p ? (i + 1) + ' / ' + list.length : "The end";
      bar.style.width = (Math.min(i + 1, list.length) / list.length * 100) + '%';
      prev.disabled = !i; next.textContent = p ? "Next ›" : ol.dataset.next ? ol.dataset.label + ' ›' : "Close";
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
  $$('.pb-scenes').forEach(function (ol) { 
    $$('li', ol).forEach(function (li, k) {
      var im = $('img', li); im.classList.add('zoom');
      im.addEventListener('click', function () { read(ol, pages(ol).findIndex(function (p) { return p.li === k; })); });
    });
  });
  if (location.hash === '#big' && $('.pb-scenes')) read($('.pb-scenes'));
  $$('.pb-row').forEach(function (row) {
    var line = $('.pb-line', row);
    var go = function (d) { return function () { line.scrollBy({ left: d * line.clientWidth * .8, behavior: 'smooth' }); }; };
    var l = btn('pb-l', '‹', go(-1)), r = btn('pb-r', '›', go(1)); l.setAttribute('aria-label', "See the ones before"); r.setAttribute('aria-label', "See more");
    var see = function () { l.hidden = line.scrollLeft < 8; r.hidden = line.scrollLeft + line.clientWidth > line.scrollWidth - 8; };
    row.appendChild(l); row.appendChild(r); line.addEventListener('scroll', see, { passive: true }); addEventListener('resize', see); see();
  });
  var find = $('#pb-find');
  if (find) {
    var data = null, input = $('input', find), box = $('#pb-found'), grid = $('.pb-grid', box), none = $('.none', box), all = $('#pb-all'), names = {};
    $$('.pb-cover').forEach(function (a) { names[a.getAttribute('href').split('/').slice(-2)[0]] = $('b', a).textContent; });
    find.hidden = false;
    var show = function () {
      var q = input.value.trim(); box.hidden = !q; all.hidden = !!q; grid.textContent = ''; if (!q || !data) return;
      var flat = function (s) { return s.toLowerCase().replace(/\s+/g, '').replace(/^psalm(?=\d|$)/, 'psalms'); }, ref = /^(.*[a-z])[\s.]*(\d+)(?:\s*:.*)?$/i.exec(q), words = q.toLowerCase().split(/\s+/);
      var hit = data.filter(function (x) {
        if (ref) return flat(names[x[0]]).indexOf(flat(ref[1])) === 0 && parseInt(x[1], 10) === +ref[2];
        if (flat(names[x[0]]) === flat(q)) return true;
        var t = ' ' + (x[2] + ' ' + x[4]).toLowerCase(); return words.every(function (w) { return t.indexOf(' ' + w) >= 0; });
      });
      hit.sort(function (a, b) { return b[5] - a[5]; }); 
      none.hidden = !!hit.length;
      hit.slice(0, 60).forEach(function (x) {
        var a = el('a', 'pb-card'), w = el('span', 'pb-pic'), im = el('img'); a.href = x[0] + '/' + x[1] + '/';
        im.src = '../../img/pic/s/' + x[0] + '/' + x[3] + '.webp'; im.alt = ''; im.width = 360; im.height = 202; im.loading = 'lazy'; w.appendChild(im);
        var ref2 = (x[0] === 'psa' ? 'Psalm' : names[x[0]]) + ' ' + (x[6] || x[1]), at = el('span', '', ref2 === x[2] ? '' : ref2 + ' '); if (x[5] === 1) at.appendChild(el('i', '', "Long picture book"));
        a.appendChild(w); a.appendChild(el('b', '', x[2])); a.appendChild(at); grid.appendChild(a);
      });
    };
    input.addEventListener('input', function () {
      if (data) return show();
      if (data === null) { data = 0; fetch('find.json').then(function (r) { return r.json(); }).then(function (d) { data = d; show(); }).catch(function () { data = null; }); }
      show();
    });
    var asked = new URLSearchParams(location.search).get('q'); if (asked) { input.value = asked; input.dispatchEvent(new Event('input')); } 
  }
  var play = $('.fl-play');
  if (play) {
    play.hidden = false;
    var pairs = $$('.fl-pairs > li').map(function (li) {
      var side = function (c) { var s = $('.' + c, li); return { src: $('img', s).getAttribute('src'), text: $('p', s).textContent, ref: $('.at', s).textContent, bible: !!$('[data-bsb]', s) }; };
      return { theme: li.dataset.theme, name: $('h2', li).textContent, a: side('a'), b: side('b') };
    });
    var shuffle = function (l) { for (var i = l.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[k]; l[k] = t; } return l; };
    $('button', play).addEventListener('click', function () {
      var d = sheet('fl-game', "Promise Match"), box = el('div', 'fl-board'), order = shuffle(pairs.slice()).slice(0, 5), n = 0; d.appendChild(box);
      var turn = function () {
        var p = order[n], seen = {}, pick = [p]; seen[p.theme] = 1; box.textContent = ''; box.scrollTop = 0;
        shuffle(pairs.slice()).forEach(function (x) { if (pick.length < 4 && !seen[x.theme]) { seen[x.theme] = 1; pick.push(x); } });
        var card = el('div', 'fl-ask'), im = el('img'); im.src = p.a.src; im.alt = ''; card.appendChild(im);
        var t = el('div'); t.appendChild(el('b', '', "God’s promise " + (n + 1) + ' / 5')); t.appendChild(el('p', p.a.bible ? 'bible' : '', p.a.text)); t.appendChild(el('span', '', p.a.ref)); card.appendChild(t); box.appendChild(card);
        box.appendChild(el('h2', '', "How did this promise come true?"));
        var say = el('p', 'fl-tell', "Tap the picture that fits."); say.setAttribute('aria-live', 'polite');
        var grid = el('div', 'fl-choose'), next = btn('btn gold', n < 4 ? "Next promise ›" : "I found them all!", function () { n++; if (n < 5) turn(); else end(); }); next.hidden = true;
        shuffle(pick).forEach(function (x) {
          var b = btn('', '', function () {
            if (!next.hidden) return;
            if (x !== p) { b.disabled = true; say.className = 'fl-tell'; say.textContent = "That picture goes with “" + x.name + "”. Want to try again?"; return; }
            b.classList.add('right'); $$('button', grid).forEach(function (o) { if (o !== b) o.disabled = true; });
            say.className = 'fl-tell ok'; say.textContent = "Yes! " + p.b.text + ' (' + p.b.ref + ')'; next.hidden = false; next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          });
          var i = el('img'); i.src = x.b.src; i.alt = x.b.text; b.appendChild(i); grid.appendChild(b);
        });
        box.appendChild(say); box.appendChild(grid); box.appendChild(next);
      };
      var end = function () {
        box.textContent = ''; box.scrollTop = 0; var im = el('img', 'fl-fin'); im.src = $('.fl-tabs img').getAttribute('src').replace('flow/tab_map', 'card/newcreation_4'); im.alt = '';
        box.appendChild(im); box.appendChild(el('h2', '', "You matched all 5 promises!")); box.appendChild(el('p', 'fl-tell ok', "God kept his promises in Jesus."));
        box.appendChild(btn('btn gold', "Play again", function () { order = shuffle(pairs.slice()).slice(0, 5); n = 0; turn(); }));
      };
      d.open_(); turn();
    });
  }
})();
