/* /setlists/ (body[data-client]: pick songs, see an example, send) and /setlists/grupai/ (band: full setlist editor).
   Songs: setlist-songs.js, ordering: setlist-engine.js. The client's e-mail carries a link that opens the choice in the band editor. */
(function () {
  'use strict';
  var E = window.HenrixSetlist, SONGS = window.HENRIX_SONGS, byId = {}, $ = function (id) { return document.getElementById(id); };
  SONGS.forEach(function (s) { byId[s.id] = s; });
  var PREVIEW = document.body.hasAttribute('data-preview'); // copy published outside henrix.lv: nothing can be sent
  var CLIENT = document.body.hasAttribute('data-client'), MAX_WANT = 10, MAX_BAN = 5;
  var KEY = CLIENT ? 'henrix-songs-1' : 'henrix-setlist-1', FIRST = 20;
  function on(id, type, fn) { if ($(id)) $(id).addEventListener(type, fn); }
  function fresh(p) { return { sets: p === 'A' ? 2 : 3, mood: 'dinner', lang: 'mix', want: [], ban: [], own: [], order: null, reserve: [], seed: 1 }; }
  var st = { prog: 'B', B: fresh('B'), A: fresh('A') }, undo = [], filter = 'all', all = false, open = null;
  function cur() { return st[st.prog]; }
  function opt() { var c = cur(); return { prog: st.prog, sets: c.sets, mood: c.mood, lang: c.lang }; }
  function setsOf() { return cur().order.map(function (x) { return x.map(function (i) { return byId[i]; }); }); }
  function store(sets) { cur().order = sets.map(function (x) { return x.map(function (s) { return s.id; }); }); }
  // the client's example is filled only from the current repertoire
  function songs() { return CLIENT ? SONGS.filter(function (s) { return s.tier === 1 || cur().want.indexOf(s.id) >= 0; }) : SONGS; }
  function rebuild() {
    var c = cur(), r = E.build(songs(), opt(), c.want, c.ban, c.seed);
    store(r.sets); c.reserve = r.reserve.map(function (s) { return s.id; }); open = null;
  }

  // ---- saving and links ----
  function ids(v, sep) { return (v || '').split(sep || '-').map(Number).filter(function (i, k, a) { return byId[i] && a.indexOf(i) === k; }); }
  function clean(p, c) {
    var d = fresh(p), n = +c.sets, seen = {};
    d.sets = n >= 1 && n <= (p === 'A' ? 2 : 3) ? n : d.sets;
    if (c.mood === 'dance') d.mood = 'dance';
    if (['mix', 'lv', 'en', 'only'].indexOf(c.lang) >= 0) d.lang = c.lang;
    var ok = function (i) { return byId[i] && E.inProg(byId[i], p); };
    d.want = (c.want || []).filter(ok); d.ban = (c.ban || []).filter(function (i) { return ok(i) && d.want.indexOf(i) < 0; });
    if (CLIENT) { d.want.length = Math.min(d.want.length, MAX_WANT); d.ban.length = Math.min(d.ban.length, MAX_BAN); }
    d.own = (c.own || []).filter(function (x) { return typeof x === 'string' && x.trim(); }).slice(0, 20).map(function (x) { return x.slice(0, 100); });
    d.seed = +c.seed || 1;
    if (Array.isArray(c.order) && c.order.length === d.sets && c.order.every(function (x) {
      return Array.isArray(x) && x.length && x.every(function (i) { var good = ok(i) && !seen[i]; seen[i] = 1; return good; });
    })) { d.order = c.order; d.reserve = d.want.filter(function (i) { return !seen[i]; }); }
    return d;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* private mode */ } }
  function link() {
    var c = cur(), q = new URLSearchParams();
    q.set('p', st.prog); q.set('s', c.sets); q.set('m', c.mood); q.set('l', c.lang);
    q.set('w', c.want.join('-')); q.set('b', c.ban.join('-')); q.set('o', c.order.map(function (x) { return x.join('-'); }).join('_'));
    c.own.forEach(function (x) { q.append('x', x); });
    return location.origin + '/setlists/grupai/#' + q;
  }
  function load() {
    try { var j = JSON.parse(localStorage.getItem(KEY)); if (j && j.B && j.A) st = { prog: j.prog === 'A' ? 'A' : 'B', B: clean('B', j.B), A: clean('A', j.A) }; } catch (e) { /* start fresh */ }
    if (CLIENT) { st.prog = /^\?alternative\b/.test(location.search) || location.hash === '#alternative' ? 'A' : 'B'; return; } // Alternative has its own link
    var h = new URLSearchParams(location.hash.slice(1)), p = h.get('p');
    if (p === 'A' || p === 'B') {
      st.prog = p;
      st[p] = clean(p, { sets: h.get('s'), mood: h.get('m'), lang: h.get('l'), want: ids(h.get('w')), ban: ids(h.get('b')), own: h.getAll('x'),
        order: (h.get('o') || '').split('_').map(function (x) { return ids(x); }) });
    }
  }

  // ---- changes ----
  function change(fn) {
    undo.push(JSON.stringify(st)); if (undo.length > 30) undo.shift();
    fn(); if (!cur().order) rebuild();
    if (location.hash.length > 20) history.replaceState(null, '', location.pathname + location.search);
    save(); render();
  }
  function drop(a, i) { var k = a.indexOf(i); if (k >= 0) a.splice(k, 1); return k >= 0; }
  function find(id) { var o = cur().order; for (var k = 0; k < o.length; k++) { var i = o[k].indexOf(id); if (i >= 0) return [k, i]; } return null; }
  function replace(k, i) {
    var c = cur(), sets = setsOf(), s = E.suggest(songs(), opt(), sets, k, i, c.want, c.ban)[0];
    if (s) c.order[k][i] = s.id; else if (c.order[k].length > 1) c.order[k].splice(i, 1);
  }
  function fromReserve() { // a slot got free: bring in waiting songs
    var c = cur(), sets = setsOf();
    c.reserve = c.reserve.filter(function (id) {
      if (c.want.indexOf(id) < 0) return false;
      var others = c.want.filter(function (x) { return x !== id; });
      return !E.place(byId[id], opt(), sets, others);
    });
    store(sets);
  }
  function toggleWant(id) {
    var c = cur();
    if (drop(c.want, id)) { drop(c.reserve, id); fromReserve(); return; }
    drop(c.ban, id);
    if (!find(id)) c.reserve.push(id);
    c.want.push(id); fromReserve();
  }
  function toggleBan(id) {
    var c = cur(); if (drop(c.ban, id)) return;
    drop(c.want, id); drop(c.reserve, id); c.ban.push(id);
    var at = find(id); if (at) replace(at[0], at[1]);
    fromReserve();
  }
  function move(k, i, d) {
    var o = cur().order, id = o[k][i], j = i + d;
    if (j >= 0 && j < o[k].length) { o[k][i] = o[k][j]; o[k][j] = id; return; }
    var n = o[k + d]; if (!n) return; // over the edge: swap with the neighbour in the next set
    var m = d > 0 ? 0 : n.length - 1; o[k][i] = n[m]; n[m] = id;
  }

  // ---- drawing ----
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(cls, text, act, label, pressed) {
    var b = el('button', cls, text); b.type = 'button'; b.dataset.act = act;
    if (label) b.setAttribute('aria-label', label);
    if (pressed != null) b.setAttribute('aria-pressed', pressed);
    return b;
  }
  var ENERGY = ['', 'Lēna', 'Mierīga', 'Vidēja', 'Enerģiska', 'Kulminācija'];
  function name(s, bpm) {
    var d = el('div', 'sl-name'); d.appendChild(el('b', '', s.t));
    var m = el('small', '', [s.a, ENERGY[s.e], bpm && s.bpm ? (s.est ? '~' : '') + s.bpm + ' BPM' : ''].filter(Boolean).join(' · '));
    if (s.tier > 1) { m.appendChild(document.createTextNode(' ')); m.appendChild(el('em', '', 'Pēc vienošanās')); }
    d.appendChild(m); return d;
  }
  function plain(t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’'.,!?()&-]/g, '').replace(/\s+/g, ' ').trim(); }
  var FILTERS = [['all', 'Visas'], ['lv', 'Latviešu'], ['en', 'Ārzemju'], ['dance', 'Dejām'], ['slow', 'Lēnās'], ['mine', 'Manas']];
  function plural(n, one, many) { return n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? one : many); }

  function renderSongs() {
    var c = cur(), q = plain($('q').value), pool = SONGS.filter(function (s) { return E.inProg(s, st.prog); });
    var list = pool.filter(function (s) {
      var f = filter === 'all' || (filter === 'lv' ? s.lang === 'LV' : filter === 'en' ? s.lang !== 'LV' : filter === 'dance' ? s.d >= 4 : filter === 'slow' ? s.e <= 2 : c.want.indexOf(s.id) >= 0 || c.ban.indexOf(s.id) >= 0);
      if (CLIENT && s.tier > 1 && !q && filter !== 'mine') return false; // older songs only through search
      return f && (!q || plain(s.t + ' ' + s.a).indexOf(q) >= 0);
    }).sort(function (a, b) { return a.tier - b.tier || a.t.replace(/^\(/, '').localeCompare(b.t.replace(/^\(/, ''), 'lv'); });
    var short = !all && !q && filter !== 'mine' && list.length > FIRST, ul = $('songs'); ul.textContent = '';
    (short ? list.slice(0, FIRST) : list).forEach(function (s) {
      var w = c.want.indexOf(s.id) >= 0, b = c.ban.indexOf(s.id) >= 0, li = el('li', b ? 'is-ban' : ''); li.dataset.id = s.id;
      li.appendChild(name(s));
      li.appendChild(btn('t yes', 'Obligāti', 'want', 'Obligāti: ' + s.t, w));
      li.appendChild(btn('t no', 'Nespēlēt', 'ban', 'Nespēlēt: ' + s.t, b));
      ul.appendChild(li);
    });
    if (!list.length) ul.appendChild(el('li', 'sl-empty', filter === 'mine' && !q ? 'Vēl nekas nav atzīmēts.' : 'Tādas dziesmas sarakstā nav. Ierakstiet to zemāk.'));
    $('more').hidden = !short; $('more').textContent = 'Rādīt visas (' + list.length + ')';
    $('count').textContent = CLIENT ? 'Obligāti: ' + c.want.length + ' no ' + MAX_WANT + ', nespēlēt: ' + c.ban.length + ' no ' + MAX_BAN + '.'
      : plural(pool.length, 'dziesma', 'dziesmas') + '. Obligāti: ' + c.want.length + ', nespēlēt: ' + c.ban.length + '.';
    $('bar-count').textContent = plural(c.want.length, 'dziesma izvēlēta', 'dziesmas izvēlētas');
    $('chips').textContent = '';
    FILTERS.forEach(function (f) { var b = btn('', f[1], 'filter', null, filter === f[0]); b.dataset.f = f[0]; $('chips').appendChild(b); });
    var own = $('own-list'); own.textContent = '';
    c.own.forEach(function (x, i) { var li = el('li', '', x), b = btn('t', 'Noņemt', 'own', 'Noņemt: ' + x); b.dataset.i = i; li.appendChild(b); own.appendChild(li); });
  }
  function warnings(sets) {
    var c = cur(), out = [], slow = c.want.filter(function (i) { return byId[i].e <= 2; }).length;
    if (slow > 3 * c.sets) out.push('Izvēlētas daudzas lēnas dziesmas (' + slow + '). Dejām ieteicams ne vairāk kā 3 vienā setā; dažas varat nomainīt pret dziesmām no filtra “Dejām”.');
    if (c.reserve.length) out.push('Visas izvēlētās dziesmas setos nesatilpst. Rezervē: ' + c.reserve.map(function (i) { return byId[i].t; }).join(', ') + '.');
    sets.forEach(function (set, k) {
      var run = 0, long = false, same = false;
      set.forEach(function (s, i) { run = s.e <= 2 ? run + 1 : 0; if (run > 2) long = true; if (i && s.a && s.a === set[i - 1].a) same = true; });
      if (long) out.push((k + 1) + '. setā pēc kārtas ir trīs vai vairāk lēnas dziesmas.');
      if (same) out.push((k + 1) + '. setā viens izpildītājs ir divreiz pēc kārtas.');
    });
    return out;
  }
  function renderSets() {
    var c = cur(), sets = setsOf(), box = $('sets'), w = $('warn'); box.textContent = ''; w.textContent = '';
    if (!CLIENT) warnings(sets).forEach(function (t) { w.appendChild(el('p', 'sl-warn', t)); });
    sets.forEach(function (set, k) {
      var d = el('div', 'sl-set'), h = el('h3', '', (k + 1) + '. sets'); h.appendChild(el('small', '', '~' + E.minutes(set) + ' min')); d.appendChild(h);
      var g = el('div', 'curve'); g.setAttribute('aria-hidden', 'true');
      set.forEach(function (s) { g.appendChild(el('i', 'e' + s.e + (c.want.indexOf(s.id) >= 0 ? ' w' : ''))); }); d.appendChild(g);
      var ol = el('ol');
      set.forEach(function (s, i) {
        var li = el('li', c.want.indexOf(s.id) >= 0 ? 'is-want' : ''), row = el('div', 'sl-row'), a = el('div', 'acts'); li.dataset.k = k; li.dataset.i = i;
        row.appendChild(el('span', 'n', i + 1)); row.appendChild(name(s, !CLIENT)); li.appendChild(row); ol.appendChild(li);
        if (CLIENT) return;
        var up = btn('t sq', '↑', 'up', 'Agrāk: ' + s.t), dn = btn('t sq', '↓', 'down', 'Vēlāk: ' + s.t);
        up.disabled = !k && !i; dn.disabled = k === sets.length - 1 && i === set.length - 1;
        a.appendChild(up); a.appendChild(dn);
        var sw = btn('t', 'Mainīt', 'swap', 'Mainīt: ' + s.t), isOpen = open === s.id; sw.setAttribute('aria-expanded', isOpen); a.appendChild(sw);
        row.appendChild(a);
        if (isOpen) {
          var ul = el('ul', 'sl-alt'), sug = E.suggest(songs(), opt(), sets, k, i, c.want, c.ban).slice(0, 5);
          sug.forEach(function (x) { var l = el('li'), b = btn('', x.t + ' ', 'pick'); b.dataset.to = x.id; b.appendChild(el('small', '', [x.a, ENERGY[x.e], x.tier > 1 ? 'pēc vienošanās' : ''].filter(Boolean).join(' · '))); l.appendChild(b); ul.appendChild(l); });
          if (!sug.length) ul.appendChild(el('li', 'sl-empty', 'Citu piemērotu dziesmu sarakstā nav.'));
          li.appendChild(ul);
        }
      });
      d.appendChild(ol); box.appendChild(d);
    });
    if ($('undo')) $('undo').disabled = !undo.length;
  }
  function render() {
    var c = cur(), alt = st.prog === 'A';
    document.body.classList.toggle('alt', alt); $('brand-name').textContent = alt ? 'Alternative' : 'Band'; if ($('set3')) $('set3').hidden = alt;
    [['prog', st.prog], ['sets', c.sets], ['mood', c.mood], ['lang', c.lang]].forEach(function (x) {
      document.querySelectorAll('input[name=' + x[0] + ']').forEach(function (r) { r.checked = r.value === String(x[1]); });
    });
    renderSongs(); renderSets();
  }

  // ---- events (the lists are redrawn, so focus goes back to the same button) ----
  $('opts').addEventListener('change', function (ev) {
    var n = ev.target.name, v = ev.target.value;
    change(function () { if (n === 'prog') { st.prog = v; open = null; } else { cur()[n] = n === 'sets' ? +v : v; rebuild(); } });
  });
  $('q').addEventListener('input', renderSongs);
  $('more').addEventListener('click', function () { all = true; renderSongs(); });
  $('chips').addEventListener('click', function (ev) {
    var f = ev.target.dataset.f; if (!f) return; filter = f; renderSongs();
    $('chips').querySelector('[data-f=' + f + ']').focus();
  });
  $('songs').addEventListener('click', function (ev) {
    var a = ev.target.dataset.act; if (!a) return; var id = +ev.target.closest('li').dataset.id;
    var c = cur(), list = a === 'want' ? c.want : c.ban, max = a === 'want' ? MAX_WANT : MAX_BAN; $('limit').textContent = '';
    if (CLIENT && list.length >= max && list.indexOf(id) < 0) {
      $('limit').textContent = a === 'want' ? 'Jau izvēlētas ' + max + ' obligātās dziesmas. Lai pievienotu šo, kādu noņemiet.' : 'Var atzīmēt līdz ' + max + ' dziesmām, kuras nespēlēt. Lai pievienotu šo, kādu noņemiet.';
      return;
    }
    change(function () { (a === 'want' ? toggleWant : toggleBan)(id); });
    var again = document.querySelector('#songs [data-id="' + id + '"] [data-act=' + a + ']'); if (again) again.focus({ preventScroll: true });
  });
  $('sets').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]'); if (!b) return;
    var li = b.closest('[data-k]'), k = +li.dataset.k, i = +li.dataset.i, id = cur().order[k][i], a = b.dataset.act;
    if (a === 'swap') { open = open === id ? null : id; renderSets(); }
    else if (a === 'pick') { change(function () { drop(cur().want, id); open = null; cur().order[k][i] = +b.dataset.to; }); id = +b.dataset.to; }
    else change(function () { move(k, i, a === 'up' ? -1 : 1); });
    var at = find(id), t = at && document.querySelector('#sets [data-k="' + at[0] + '"][data-i="' + at[1] + '"]');
    if (t) { var f = t.querySelector('[data-act=' + (a === 'pick' ? 'swap' : a) + ']'); (f.disabled ? t.querySelector('[data-act=swap]') : f).focus({ preventScroll: true }); t.scrollIntoView({ block: 'nearest' }); }
  });
  $('own-form').addEventListener('submit', function (ev) {
    ev.preventDefault(); var v = $('own').value.trim(); if (!v || cur().own.length >= 20) return;
    change(function () { cur().own.push(v); }); $('own').value = '';
  });
  $('own-list').addEventListener('click', function (ev) { var i = ev.target.dataset.i; if (i != null) { change(function () { cur().own.splice(+i, 1); }); $('own').focus(); } });
  on('again', 'click', function () { change(function () { cur().seed++; rebuild(); }); say('Sastādīts cits variants. Obligātās dziesmas palika.'); });
  on('undo', 'click', function () { var s = undo.pop(); if (s) { st = JSON.parse(s); open = null; save(); render(); } });
  on('reset', 'click', function () { change(function () { st[st.prog] = fresh(st.prog); open = null; }); say('Sākts no jauna. Ja tas bija nejauši, spiediet “Atsaukt”.'); });
  function say(t) { $('msg').textContent = t; }
  function copy(text, done) {
    var fail = function () { say('Neizdevās nokopēt. Mēģiniet citā pārlūkā.'); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { say(done); }, fail); else fail();
  }
  function lines(k) { return setsOf()[k].map(function (s, i) { return (i + 1) + '. ' + s.t + (s.a ? ' (' + s.a + ')' : '') + (cur().want.indexOf(s.id) >= 0 ? ' *' : ''); }); }
  function titles(a, note) { return a.map(function (i) { return byId[i].t + (note && byId[i].tier > 1 ? ' (pēc vienošanās)' : ''); }).join('; '); }
  function text() {
    var c = cur(), out = ['Henrix ' + (st.prog === 'A' ? 'Alternative' : 'Band') + ' setlists (* obligātās)'];
    c.order.forEach(function (x, k) { out.push('', (k + 1) + '. sets', lines(k).join('\n')); });
    if (c.reserve.length) out.push('', 'Rezervē: ' + titles(c.reserve));
    if (c.own.length) out.push('', 'Savas dziesmas: ' + c.own.join('; '));
    if (c.ban.length) out.push('', 'Nespēlēt: ' + titles(c.ban));
    return out.join('\n');
  }
  on('copy', 'click', function () { copy(text(), 'Saraksts nokopēts.'); });
  if ($('link')) $('link').hidden = PREVIEW;
  on('link', 'click', function () { copy(link(), 'Saite nokopēta. Pēc tās atvērsies tieši šis setlists.'); });

  // ---- sending (client page) ----
  var form = $('send');
  if (form) initForm();
  function initForm() {
    function chosen(n) { return document.querySelector('input[name=' + n + ']:checked').parentNode.textContent.trim(); }
    function check() {
      var mail = $('f-email').value.trim(), tel = $('f-tel').value.trim(), n = $('f-name').value.trim() ? '' : 'Norādiet savu vārdu.';
      var c = !mail && !tel ? 'Norādiet e-pastu vai tālruni.' : mail && !/^\S+@\S+\.\S+$/.test(mail) ? 'Pārbaudiet e-pasta adresi.' : '';
      $('e-name').textContent = n; $('e-contact').textContent = c;
      $('f-name').setAttribute('aria-invalid', !!n); $('f-email').setAttribute('aria-invalid', !!c);
      if (n) $('f-name').focus(); else if (c) $('f-email').focus();
      return !n && !c;
    }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault(); var out = $('f-status'), b = form.querySelector('[type=submit]'); out.textContent = '';
      if (!check()) return;
      var c = cur(), d = new FormData(form), day = $('f-date').value.split('-').reverse().join('.'), prog = 'Henrix ' + (st.prog === 'A' ? 'Alternative' : 'Band');
      if (!c.want.length && !c.ban.length && !c.own.length) { out.textContent = 'Vispirms atzīmējiet vai ierakstiet vismaz vienu dziesmu.'; return; }
      d.set('Datums', day); d.set('_subject', 'Dziesmu vēlmes — ' + prog + (day ? ' (' + day + ')' : ''));
      d.set('Programma', prog);
      d.set('Obligāti', titles(c.want, true) || '—'); d.set('Nespēlēt', titles(c.ban) || '—'); d.set('Savas dziesmas', c.own.join('; ') || '—');
      d.set('Vakara gaita', chosen('mood')); d.set('Dziesmu valoda', chosen('lang'));
      d.set('Atvērt kārtotājā', link());
      if (PREVIEW) {
        out.textContent = 'Testa kopija: nekas netika nosūtīts. Grupa saņemtu: ' + ['Programma', 'Obligāti', 'Nespēlēt', 'Savas dziesmas', 'Vakara gaita', 'Dziesmu valoda'].map(function (k) { return k + ': ' + d.get(k); }).join('. ') + '. Un saiti, kas to visu atver grupas kārtotājā.';
        return;
      }
      b.disabled = true;
      // only an explicit success counts: FormSubmit can answer 200 with success "false"
      fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), { method: 'POST', body: d, headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (!j || String(j.success) !== 'true') throw new Error('not sent'); form.hidden = true; $('sent').hidden = false; $('sent').focus(); })
        .catch(function () { out.textContent = 'Neizdevās nosūtīt. Mēģiniet vēlreiz vai uzrakstiet mums uz henrixband@gmail.com.'; })
        .then(function () { b.disabled = false; });
    });
  }

  load(); if (!cur().order) rebuild(); render();
})();
