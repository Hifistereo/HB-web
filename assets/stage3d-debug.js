/* /3d/test/ only: the same stage plus a tuning panel (quality, effects, light modes, camera, local audio, gains). */
import { start } from './stage3d.js?v=20261220d';

// the panel works only once a stage exists: either right away, or after "show 3D anyway" in the
// reduced-motion fallback (start() then resolves null and reports the forced stage via onStart)
let api = null;
const onStart = a => { api = a; window.henrix3d = a; bind(); };

const panel = document.createElement('section');
panel.className = 'dbg';
panel.setAttribute('aria-label', 'Debug');
panel.innerHTML = `
  <header><strong>3D test</strong><button type="button" data-act="fold" aria-expanded="true">–</button></header>
  <div class="dbg-body">
    <p class="dbg-stats" id="dbg-stats">…</p>
    <fieldset><legend>Quality</legend>
      <button type="button" data-tier="desktop">Desktop</button><button type="button" data-tier="mobile">Mobile</button>
    </fieldset>
    <fieldset><legend>Effects</legend>
      ${['reflector', 'bloom', 'fog', 'haze', 'beams', 'markers'].map(k => `<label><input type="checkbox" data-tog="${k}"> ${k}</label>`).join('')}
    </fieldset>
    <fieldset><legend>Light mode</legend>
      ${['auto', 'ambient', 'groove', 'peak', 'intimate'].map(m => `<button type="button" data-light="${m}">${m}</button>`).join('')}
      <p class="dbg-mode">now: <span id="dbg-mode"></span></p>
    </fieldset>
    <fieldset><legend>Camera</legend>
      ${['overview', 'audience', 'vocal', 'guitar', 'bass', 'keys', 'drums', 'onstage'].map(p => `<button type="button" data-cam="${p}">${p}</button>`).join('')}
      <button type="button" data-act="copycam">copy camera</button>
      <p class="dbg-cam" id="dbg-cam"></p>
    </fieldset>
    <fieldset><legend>Audio</legend>
      <label class="dbg-file">Local file <input type="file" accept="audio/*" id="dbg-file"></label>
      <label>Reactivity gain <input type="range" min="0" max="300" value="100" id="dbg-gain"> <output id="dbg-gain-o">1.00</output></label>
      <label>Bloom <input type="range" min="0" max="200" value="75" id="dbg-bloom"> <output id="dbg-bloom-o">0.75</output></label>
      <p class="dbg-bands"><i id="b-bass"></i><i id="b-mid"></i><i id="b-high"></i></p>
    </fieldset>
    <fieldset><legend>Robustness</legend>
      <button type="button" data-act="lose">lose GL context</button><button type="button" data-act="restore">restore</button>
    </fieldset>
  </div>`;
document.body.append(panel);
const $ = s => panel.querySelector(s);
// folded while the intro is up (it would cover the Enter button), opens once the stage is live
const fold = f => { panel.classList.toggle('folded', f); const b = $('[data-act=fold]'); b.setAttribute('aria-expanded', String(!f)); b.textContent = f ? '+' : '–'; };
fold(document.body.dataset.state !== 'live');
new MutationObserver(() => { if (document.body.dataset.state === 'live') fold(false); }).observe(document.body, { attributes: true, attributeFilter: ['data-state'] });

function bind() {
  const st = api.stage;
  panel.querySelectorAll('[data-tog]').forEach(cb => { cb.checked = !!st.toggles[cb.dataset.tog]; cb.disabled = cb.dataset.tog === 'reflector' && !st.reflector; });
  panel.querySelectorAll('[data-tier]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tier === st.tierName)));
  $('#dbg-gain').value = st.params.gain * 100; $('#dbg-bloom').value = st.params.bloom * 100;
  let acc = 0, frames = 0;
  st.on('frame', dt => {
    acc += dt; frames++;
    if (acc > 0.5) {
      const i = st.renderer.info;
      $('#dbg-stats').textContent = `${Math.round(frames / acc)} fps · ${i.render.calls} calls · ${Math.round(i.render.triangles / 1000)}k tris · ${i.memory.geometries} geo · ${i.memory.textures} tex · ${st.tierName}`;
      acc = 0; frames = 0;
      const p = st.camera.position, t = st.controls.target;
      $('#dbg-cam').textContent = `pos ${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)} · tgt ${t.x.toFixed(2)}, ${t.y.toFixed(2)}, ${t.z.toFixed(2)}`;
    }
    $('#dbg-mode').textContent = st.mode + (st.modeOverride ? ' (manual)' : ' (auto)');
    const lv = st.lv;
    $('#b-bass').style.width = `${Math.min(100, lv.bass * 100)}%`; $('#b-mid').style.width = `${Math.min(100, lv.mid * 100)}%`; $('#b-high').style.width = `${Math.min(100, lv.high * 100)}%`;
  });
}

panel.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.act === 'fold') fold(!panel.classList.contains('folded'));
  if (!api) return;
  const st = api.stage;
  if (b.dataset.light) st.setMode(b.dataset.light === 'auto' ? null : b.dataset.light);
  if (b.dataset.cam) { api.ui.setMode('explore'); st.goTo(b.dataset.cam); }
  if (b.dataset.act === 'copycam') { const p = st.camera.position, t = st.controls.target; navigator.clipboard?.writeText(`{ pos: V(${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}), tgt: V(${t.x.toFixed(2)}, ${t.y.toFixed(2)}, ${t.z.toFixed(2)}) }`); }
  if (b.dataset.act === 'lose') { window.__lose = st.renderer.getContext().getExtension('WEBGL_lose_context'); window.__lose?.loseContext(); }
  if (b.dataset.act === 'restore') window.__lose?.restoreContext();
  if (b.dataset.tier) {
    // full teardown and rebuild: also exercises dispose()
    const audio = api.audio, keep = { toggles: { ...st.toggles }, params: { ...st.params }, override: st.modeOverride };
    api.ui.destroy(); st.dispose(); audio.listeners.clear();
    await start({ tier: b.dataset.tier, audio, skipIntro: true, force: true, reducedMotion: st.reduced, onStart });
    if (api && api.stage !== st) {
      // onStart has bound the panel to the new stage; carry the tuning over
      Object.assign(api.stage.params, keep.params); api.stage.setMode(keep.override);
      $('#dbg-gain').value = keep.params.gain * 100; $('#dbg-bloom').value = keep.params.bloom * 100;
    }
  }
});
panel.addEventListener('change', e => {
  if (!api) return;
  const st = api.stage;
  if (e.target.dataset.tog) st.toggles[e.target.dataset.tog] = e.target.checked;
  if (e.target.id === 'dbg-file' && e.target.files[0]) { api.audio.setSrc(URL.createObjectURL(e.target.files[0])); api.audio.play(); }
});
panel.addEventListener('input', e => {
  if (!api) return;
  const st = api.stage;
  if (e.target.id === 'dbg-gain') { st.params.gain = e.target.value / 100; $('#dbg-gain-o').textContent = st.params.gain.toFixed(2); }
  if (e.target.id === 'dbg-bloom') { st.params.bloom = e.target.value / 100; $('#dbg-bloom-o').textContent = st.params.bloom.toFixed(2); }
});

start({ onStart });
