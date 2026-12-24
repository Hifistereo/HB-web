/* Setlist engine for /setlists/: picks and orders songs. No DOM, so tools/setlist_test.js can run it in Node.
   build() places every wanted song it has room for, fills the rest from the pool and improves the order
   with simulated annealing over cost(). Same input and seed give the same setlist. */
(function (root) {
  'use strict';
  var PER_SET = 11, SET_MIN = 50, GAP = 0.5;

  // energy the evening should have at position t (0..1) of each set
  var CURVES = { 1: [[2.8, 5]], 2: [[2.4, 4], [3.6, 5]], 3: [[2, 3.4], [3, 4.4], [3.8, 5]] };
  function target(o, s, i, n) {
    var c = CURVES[o.sets][s], t = n > 1 ? i / (n - 1) : 0, v = c[0] + (c[1] - c[0]) * t;
    if (o.mood === 'dance') v += (o.sets - s) / o.sets * 0.9;
    if (o.prog === 'A') v += 0.6;
    if (i === 0) v += 0.6;                              // open a little stronger
    if (n > 6 && Math.abs(t - 0.6) < 0.06) v -= 1.4;    // one breather per set
    return Math.max(1, Math.min(5, v));
  }
  function altOk(s) { return s.prog.charAt(0) === 'A' || s.prog === 'BV'; }
  function bandOk(s) { return s.prog.indexOf('B') >= 0; }
  function inProg(s, p) { return p === 'A' ? altOk(s) : bandOk(s); }
  // tempo as felt on the floor: 212 BPM rock'n'roll is danced at 106
  function feel(s) { var b = s.bpm; return b > 150 ? b / 2 : b; }

  function cost(sets, o, want) {
    var c = 0, lv = 0, total = 0, share = { mix: 0.5, lv: 0.75, en: 0.2, only: 0 }[o.lang];
    for (var k = 0; k < sets.length; k++) {
      var set = sets[k], n = set.length, mins = 0, slow = 0, fast = 0, sameLang = 0;
      for (var i = 0; i < n; i++) {
        var s = set[i], diff = s.e - target(o, k, i, n), mine = want[s.id];
        total++; mins += s.min + GAP;
        c += diff * diff;
        var late = (k + i / n) / sets.length;
        if (late > 0.45 && s.d < 3) c += (3 - s.d) * 0.9;
        if (s.lang === 'LV') lv++;
        if (!mine) {
          if (s.tier > 1) c += 6;
          if (o.prog === 'A' && !(s.prog === 'A' || s.prog === 'AB')) c += 3;
          if (s.hit) c -= 0.4;
        }
        if ((i === 0 || i === n - 1) && !s.hit) c += 3.5;
        slow = s.e <= 2 ? slow + 1 : 0; if (slow > 2) c += 8;
        fast = s.e >= 5 ? fast + 1 : 0; if (fast > 3) c += 8;
        if (i) {
          var p = set[i - 1];
          if (p.a && p.a === s.a) c += 10;
          if (p.style === s.style) c += i > 1 && set[i - 2].style === s.style ? 3 : 0.8;
          sameLang = p.lang === s.lang ? sameLang + 1 : 0;
          if (share > 0) c += sameLang > 2 ? 2 : sameLang ? 0.2 : 0;
          if (p.bpm && s.bpm) { var j = Math.abs(feel(p) - feel(s)); if (j > 35) c += (j - 35) * 0.04; }
          if (i > 1 && s.a && set[i - 2].a === s.a) c += 4;
        }
      }
      var over = Math.abs(mins - SET_MIN) - 3; if (over > 0) c += over * 1.2;
    }
    return c + Math.abs(lv - share * total) * 1.3;
  }

  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function canFill(s, o, want, ban) {
    return !want[s.id] && !ban[s.id] && !s.manual && inProg(s, o.prog) && !(o.lang === 'only' && s.lang === 'LV');
  }

  /* o: {prog:'B'|'A', sets:1..3, mood:'dinner'|'dance', lang:'mix'|'lv'|'en'|'only'}; want: ids in order picked; ban: ids */
  function build(songs, o, wantIds, banIds, seed) {
    var rand = rng(seed || 1), want = {}, ban = {}, byId = {}, N = PER_SET * o.sets;
    songs.forEach(function (s) { byId[s.id] = s; });
    banIds.forEach(function (i) { ban[i] = 1; });
    var must = wantIds.map(function (i) { return byId[i]; }).filter(Boolean);
    var reserve = must.slice(N); must = must.slice(0, N);
    must.forEach(function (s) { want[s.id] = 1; });
    reserve.forEach(function (s) { ban[s.id] = 1; });
    var pool = songs.filter(function (s) { return canFill(s, o, want, ban); });
    pool.sort(function (a, b) { return a.tier - b.tier || rand() - 0.5; });
    var flat = must.concat(pool.splice(0, N - must.length));
    flat.sort(function (a, b) { return a.e - b.e || a.id - b.id; });
    var sets = [], per = Math.ceil(flat.length / o.sets);
    for (var k = 0; k < o.sets; k++) sets.push(flat.slice(k * per, (k + 1) * per));
    var cur = cost(sets, o, want), best = cur, bestSets = sets.map(function (x) { return x.slice(); });
    var steps = 16000;
    for (var it = 0; it < steps && flat.length > 1; it++) {
      var T = 4 * Math.pow(0.02, it / steps);
      var a = Math.floor(rand() * sets.length), i = Math.floor(rand() * sets[a].length);
      if (!sets[a].length) continue;
      var old = sets[a][i], b, j, q = -1, other;
      if (rand() < 0.4 && pool.length && !want[old.id]) {
        q = Math.floor(rand() * pool.length); other = pool[q]; sets[a][i] = other;
      } else {
        b = Math.floor(rand() * sets.length); if (!sets[b].length) continue;
        j = Math.floor(rand() * sets[b].length); other = sets[b][j];
        sets[a][i] = other; sets[b][j] = old;
      }
      var next = cost(sets, o, want);
      if (next <= cur || rand() < Math.exp((cur - next) / T)) {
        cur = next; if (q >= 0) pool[q] = old;
        if (cur < best) { best = cur; bestSets = sets.map(function (x) { return x.slice(); }); }
      } else if (q >= 0) sets[a][i] = old;
      else { sets[b][j] = other; sets[a][i] = old; }
    }
    return { sets: bestSets, reserve: reserve };
  }

  // best unused songs for one position, best first
  function suggest(songs, o, sets, k, i, wantIds, banIds) {
    var want = {}, ban = {}, old = sets[k][i];
    wantIds.forEach(function (x) { want[x] = 1; }); banIds.forEach(function (x) { ban[x] = 1; });
    sets.forEach(function (set) { set.forEach(function (s) { ban[s.id] = 1; }); });
    var out = songs.filter(function (s) { return canFill(s, o, want, ban); }).map(function (s) {
      sets[k][i] = s; return { s: s, c: cost(sets, o, want) };
    });
    sets[k][i] = old;
    return out.sort(function (x, y) { return x.c - y.c; }).map(function (x) { return x.s; });
  }

  // put a wanted song in place of the filler where it fits best; false when every slot is a wanted song
  function place(song, o, sets, wantIds) {
    var want = {}, best = null; wantIds.forEach(function (x) { want[x] = 1; });
    sets.forEach(function (set, k) { set.forEach(function (old, i) {
      if (want[old.id]) return;
      set[i] = song; var c = cost(sets, o, want); set[i] = old;
      if (!best || c < best.c) best = { c: c, k: k, i: i };
    }); });
    if (best) sets[best.k][best.i] = song;
    return !!best;
  }
  function minutes(set) { return Math.round(set.reduce(function (m, s) { return m + s.min + GAP; }, 0)); }

  var api = { build: build, suggest: suggest, place: place, cost: cost, minutes: minutes, inProg: inProg, PER_SET: PER_SET };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HenrixSetlist = api;
})(typeof window !== 'undefined' ? window : this);
