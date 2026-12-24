/* Henrix Alternative — header (scrolled state + mobile menu, same behaviour as main.js), motion and hero clip. The booking form is in form.js. */
document.documentElement.classList.add('js');
(function () {
  'use strict';
  var hdr = document.getElementById('hdr'), menu = document.getElementById('alt-menu');
  var btn = hdr && hdr.querySelector('.menu-btn');
  if (!hdr || !menu || !btn) return;
  var EN = document.documentElement.lang === 'en';   // en/alternative/ mirrors alternative/; Latvian is the fallback
  var lbl = btn.querySelector('.menu-lbl'), open = false;
  var mq = window.matchMedia('(max-width: 860px)'), reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function setMenu(o) {
    open = o && mq.matches;
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    lbl.textContent = open ? (EN ? 'Close' : 'Aizvērt') : (EN ? 'Menu' : 'Izvēlne');
    hdr.classList.toggle('menu-open', open);
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (open && !reduced.matches && Element.prototype.animate) all('[data-menu-item]', menu).forEach(function (el, i) {
      el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 40 + i * 50, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'backwards' });
    });
    if (open) { var first = menu.querySelector('[data-menu-item]'); if (first) first.focus({ preventScroll: true }); }
  }
  btn.addEventListener('click', function () { setMenu(!open); });
  all('a', menu).concat(all('.brand', hdr)).forEach(function (a) { a.addEventListener('click', function () { if (open) setMenu(false); }); });
  window.addEventListener('keydown', function (e) {
    if (!open) return;
    if (e.key === 'Escape') { setMenu(false); btn.focus(); return; }
    if (e.key !== 'Tab') return;
    // aria-modal menu: keep Tab inside the header controls and the menu
    var f = all('a[href], button', hdr).concat(all('a[href], button', menu)).filter(function (el) { return el.offsetParent !== null; });
    var i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
  });
  (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(function () { if (!mq.matches && open) setMenu(false); });
  // language switch: keep the current section (#ids are the same on both pages)
  all('.lang a').forEach(function (a) {
    a.addEventListener('click', function () {
      if (a.getAttribute('aria-current') || !location.hash) return;
      a.href = a.getAttribute('href').split('#')[0] + location.hash;
    });
  });
  var sc = null;
  function onScroll() { var s = window.scrollY > 8; if (s !== sc) { sc = s; hdr.classList.toggle('scrolled', s); } }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
})();

/* motion — ported from main.js: scroll reveals, parallax, word fade, stage light */
(function () {
  'use strict';
  var doc = document, mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  function all(sel) { return Array.prototype.slice.call(doc.querySelectorAll(sel)); }
  function reduced() { return mq.matches; }

  // quote: one span per word, faded in with scroll
  var quote = doc.querySelector('[data-quote]'), words = [];
  if (quote) (function split(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = doc.createDocumentFragment();
        n.textContent.split(/( +)/).forEach(function (w) {
          if (!w) return;
          if (/^ +$/.test(w)) { frag.appendChild(doc.createTextNode(w)); return; }
          var s = doc.createElement('span'); s.className = 'w'; s.textContent = w; words.push(s); frag.appendChild(s);
        });
        n.parentNode.replaceChild(frag, n);
      } else if (n.nodeType === 1) split(n);
    });
  })(quote);

  var io = null, light = doc.querySelector('.hero-light');
  function applyMotionMode() {
    var els = all('[data-reveal]');
    if (io) io.disconnect();
    if (reduced() || !window.IntersectionObserver) {
      els.forEach(function (el) { el.classList.remove('pre'); el.style.transitionDelay = ''; });
      all('[data-parallax]').forEach(function (el) { el.style.transform = ''; });
      words.forEach(function (w) { w.style.opacity = '1'; });
      if (light) light.style.opacity = '0';
      return;
    }
    var vh = window.innerHeight;
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        el.style.transitionDelay = (+(el.dataset.revealDelay || 0)) + 'ms';
        el.classList.add('in'); el.classList.remove('pre');
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (el) {
      if (el.getBoundingClientRect().top < vh * 0.94) return;
      el.classList.add('pre'); io.observe(el);
    });
  }

  var px = all('[data-parallax]'), raf = 0;
  function tick() {
    raf = 0;
    if (reduced()) return;
    var vh = window.innerHeight;
    px.forEach(function (el) {
      var f = parseFloat(el.dataset.parallax), box = el.parentElement.getBoundingClientRect();
      if (box.bottom < -100 || box.top > vh + 100) return;
      var off = el.dataset.parallaxMode === 'top' ? -box.top * f : -(box.top + box.height / 2 - vh / 2) * f;
      el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
    });
    if (quote) {
      var q = quote.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (vh * 0.82 - q.top) / (q.height + vh * 0.3))), n = words.length;
      words.forEach(function (w, i) { var v = Math.min(1, Math.max(0, p * (n + 2) - i)); w.style.opacity = (0.18 + 0.82 * v).toFixed(2); });
    }
  }
  var onScroll = function () { if (!raf) raf = requestAnimationFrame(tick); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  if (mq.addEventListener) mq.addEventListener('change', function () { applyMotionMode(); tick(); });
  applyMotionMode(); tick();

  // stage light follows the mouse over the hero
  var hero = doc.querySelector('.r-hero');
  if (hero && light) {
    hero.addEventListener('pointermove', function (e) {
      if (reduced() || e.pointerType !== 'mouse') return;
      var r = hero.getBoundingClientRect();
      light.style.opacity = '1'; light.style.transform = 'translate3d(' + (e.clientX - r.left) + 'px,' + (e.clientY - r.top) + 'px,0)';
    });
    hero.addEventListener('pointerleave', function () { light.style.opacity = '0'; });
  }
})();

/* hero clip (YouTube Short, id in data-yt). Same pattern as the main.js video card: a muted loop starts
   when the card is on screen (not with reduced motion; browsers block autoplay with sound), the button
   toggles sound. Before the loop has started, a click starts the video directly with sound. */
(function () {
  'use strict';
  var vid = document.getElementById('alt-vid'), btn = vid && vid.querySelector('button');
  if (!btn || !vid.dataset.yt) return;
  var hint = vid.querySelector('.hint'), id = vid.dataset.yt;
  var EN = document.documentElement.lang === 'en';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ORIGIN = 'https://www.youtube-nocookie.com';
  var SRC = ORIGIN + '/embed/' + id + '?autoplay=1&{m}loop=1&playlist=' + id + '&controls=0&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&enablejsapi=1';
  var S = { frame: null, sound: false, unmutedOnce: false, ready: false, queue: [], ping: 0 };

  function post(msg) { if (S.frame && S.frame.contentWindow) S.frame.contentWindow.postMessage(JSON.stringify(msg), ORIGIN); }
  // commands sent before onReady are dropped by the player, so hold them until it is ready
  function yt(func, args) {
    var msg = { event: 'command', func: func, args: args || [] };
    if (S.ready) post(msg); else S.queue.push(msg);
  }
  function mount(muted) {
    var f = document.createElement('iframe');
    f.title = EN ? 'Henrix Alternative rehearsal — video' : 'Henrix Alternative mēģinājums — video';
    f.allow = 'autoplay; encrypted-media; picture-in-picture';
    f.tabIndex = -1;
    f.src = SRC.replace('{m}', muted ? 'mute=1&' : '');
    f.addEventListener('load', function () {
      setTimeout(function () { f.classList.add('ready'); }, 400);
      // IFrame API handshake: announce we're listening until the player reports onReady
      var tries = 0;
      S.ping = setInterval(function () {
        if (S.ready || ++tries > 60) { clearInterval(S.ping); return; }
        post({ event: 'listening', id: 1, channel: 'widget' });
      }, 250);
    });
    S.frame = f;
    vid.insertBefore(f, vid.querySelector('.scrim'));
  }
  window.addEventListener('message', function (e) {
    if (e.origin !== ORIGIN || !S.frame || e.source !== S.frame.contentWindow || S.ready) return;
    var d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (err) { return; }
    if (!d || (d.event !== 'onReady' && d.event !== 'initialDelivery' && d.event !== 'infoDelivery')) return;
    S.ready = true; clearInterval(S.ping);
    var q = S.queue; S.queue = [];
    q.forEach(post);
  });
  function render() {
    vid.classList.toggle('sound', S.sound);
    hint.textContent = S.sound ? (EN ? 'Sound off' : 'Izslēgt skaņu') : S.frame ? (EN ? 'Sound on' : 'Ieslēgt skaņu') : (EN ? 'Play' : 'Atskaņot');
    btn.setAttribute('aria-label', S.sound ? (EN ? 'Turn the video sound off' : 'Izslēgt video skaņu') : (EN ? 'Play the rehearsal video with sound' : 'Atskaņot mēģinājuma video ar skaņu'));
    btn.setAttribute('aria-pressed', S.sound ? 'true' : 'false');
  }
  btn.addEventListener('click', function () {
    if (!S.frame) { S.sound = S.unmutedOnce = true; mount(false); render(); return; }
    if (S.sound) { yt('mute'); S.sound = false; }
    else {
      if (!S.unmutedOnce) { yt('seekTo', [0, true]); S.unmutedOnce = true; }
      yt('unMute'); yt('setVolume', [100]); yt('playVideo'); S.sound = true;
    }
    render();
  });
  if (reduced.matches || !window.IntersectionObserver) return;
  var io = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    io.disconnect();
    if (!S.frame && !reduced.matches) { mount(true); render(); }
  }, { threshold: 0.25 });
  io.observe(vid);
})();
