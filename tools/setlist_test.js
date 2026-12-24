// Checks the /setlists/ song pool and engine: node tools/setlist_test.js [--show]
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
global.window = {}; eval(fs.readFileSync(path.join(root, 'assets/setlist-songs.js'), 'utf8'));
const songs = window.HENRIX_SONGS; delete global.window;
const E = require('../assets/setlist-engine.js');
let bad = 0; const fail = m => { bad++; console.log('FAIL', m); };
if (new Set(songs.map(s => s.id)).size !== songs.length) fail('duplicate song id');
if (new Set(songs.map(s => (s.t + s.a).toLowerCase())).size !== songs.length) fail('duplicate song');
for (const s of songs) if (!s.t || !(s.e >= 1 && s.e <= 5) || !(s.d >= 1 && s.d <= 5) || !(s.min > 1) || !/^(B|A|AB|BV|AV)$/.test(s.prog) || !s.style) fail('bad row ' + JSON.stringify(s));
let runs = 0, soft = 0;
for (const prog of ['B', 'A']) for (const sets of [1, 2, 3]) for (const mood of ['dinner', 'dance']) for (const lang of ['mix', 'lv', 'en', 'only']) {
  if (prog === 'A' && sets === 3) continue;
  const usable = songs.filter(s => E.inProg(s, prog));
  for (const n of [0, 5, 15, 40]) {
    const want = usable.filter((s, i) => (i * 7 + n) % 11 < 4).slice(0, n).map(s => s.id), ban = usable.filter(s => !want.includes(s.id)).slice(0, 3).map(s => s.id);
    const o = { prog, sets, mood, lang }, r = E.build(songs, o, want, ban, 1), flat = r.sets.flat(), ids = flat.map(s => s.id), tag = JSON.stringify(o) + ' want ' + n;
    runs++;
    if (ids.length !== sets * E.PER_SET) fail(tag + ' has ' + ids.length + ' songs');
    if (new Set(ids).size !== ids.length) fail(tag + ' repeats a song');
    if (ids.some(i => ban.includes(i))) fail(tag + ' plays a banned song');
    if (want.some(i => !ids.includes(i) && !r.reserve.some(s => s.id === i))) fail(tag + ' lost a wanted song');
    if (lang === 'only' && flat.some(s => s.lang === 'LV' && !want.includes(s.id))) fail(tag + ' adds Latvian songs');
    if (n <= 5) for (const set of r.sets) {
      for (let i = 2; i < set.length; i++) if (set.slice(i - 2, i + 1).every(s => s.e <= 2)) fail(tag + ' 3 slow songs in a row');
      for (let i = 3; i < set.length; i++) if (set.slice(i - 3, i + 1).every(s => s.e >= 5)) { soft++; }
      for (let i = 1; i < set.length; i++) if (set[i].a && set[i].a === set[i - 1].a) fail(tag + ' same artist twice in a row');
    }
  }
}
if (process.argv.includes('--show')) for (const o of [{ prog: 'B', sets: 3, mood: 'dinner', lang: 'mix' }, { prog: 'A', sets: 2, mood: 'dance', lang: 'en' }]) {
  console.log('\n' + JSON.stringify(o));
  E.build(songs, o, [], [], 1).sets.forEach((s, k) => { console.log(' set', k + 1, E.minutes(s) + ' min'); s.forEach(x => console.log('  ', x.e, String(x.bpm || '-').padStart(3), x.lang, x.tier, x.t, '·', x.a)); });
}
console.log(songs.length + ' songs, ' + runs + ' setlists, ' + soft + ' with 4 peak songs in a row, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
