/* Henrix — Inside the Stage. Empty concert stage in three.js: gear, haze, moving-head beams, LED wall,
   all driven by the band's audio (Web Audio analyser). Used by /3d/, /en/3d/ and the /3d/test/ debug page. */
import * as T from './vendor/three-stage.min.js';

const AUDIO_SRC = '/assets/audio/henrix-live.mp3';
const COL = { cyan: 0x3dc6d9, violet: 0x6a4ff6, magenta: 0xd941c8, purple: 0x9b4fe0, warm: 0xffcf9a, white: 0xeef2ff, ink: 0x0a0a14 };
const STAGE_Y = 0.9;           // stage deck height
const RISER_Y = STAGE_Y + 0.4; // drum riser top
const V = (x, y, z) => new T.Vector3(x, y, z);

// Camera viewpoints (position, look-at target). Ids match data-pos on the page's position buttons.
const PRESETS = {
  overview: { pos: V(0, 3.4, 12.5), tgt: V(0, 2.4, -3) },
  audience: { pos: V(0.4, 1.75, 7.2), tgt: V(0, 2.5, -3) },
  vocal:    { pos: V(1.5, 2.15, 1.6), tgt: V(0, 1.95, -1.1) },
  guitar:   { pos: V(-1.1, 2.25, 0.6), tgt: V(-3.2, 1.55, -1.9) },
  bass:     { pos: V(1.1, 2.25, 0.6), tgt: V(3.2, 1.55, -1.9) },
  keys:     { pos: V(-1.3, 2.55, -1.9), tgt: V(-3.4, 1.85, -4.0) },
  drums:    { pos: V(-1.5, 3.0, -1.5), tgt: V(0.1, 1.95, -4.4) },
  onstage:  { pos: V(0.35, 1.85, -1.75), tgt: V(0, 1.35, 6) },
  intro:    { pos: V(0, 1.4, 24), tgt: V(0, 2.6, -3) }
};
const TOUR = ['audience', 'vocal', 'guitar', 'drums', 'onstage', 'keys', 'bass', 'overview'];
// Hotspot anchors (where the clickable marker floats) and click volumes
const SPOTS = {
  vocal:  { at: V(0, 2.55, -1.1), box: [1.6, 2.0, 1.4] },
  guitar: { at: V(-3.2, 2.35, -2.1), box: [1.8, 1.9, 2.0] },
  bass:   { at: V(3.2, 2.45, -2.1), box: [1.8, 2.1, 2.0] },
  keys:   { at: V(-3.4, 2.5, -4.0), box: [1.8, 1.6, 1.4] },
  drums:  { at: V(0, 3.2, -4.3), box: [3.0, 2.2, 2.4] }
};

const MODES = {
  // beams: [front intensity, back intensity], speed, palette (front, back), key = warm vocal spot
  ambient:  { front: 0.32, back: 0.42, speed: 0.22, flash: 0.15, cols: [COL.cyan, COL.violet], back2: [COL.violet, COL.cyan], key: 0.25, wall: 0.55 },
  groove:   { front: 0.55, back: 0.6, speed: 0.6, flash: 0.45, cols: [COL.magenta, COL.cyan], back2: [COL.violet, COL.magenta], key: 0.3, wall: 0.8 },
  peak:     { front: 0.85, back: 0.9, speed: 1.15, flash: 0.8, cols: [COL.cyan, COL.white], back2: [COL.magenta, COL.violet], key: 0.35, wall: 1.0 },
  intimate: { front: 0.06, back: 0.22, speed: 0.12, flash: 0.05, cols: [COL.warm, COL.purple], back2: [COL.purple, COL.violet], key: 1.0, wall: 0.3 }
};

function tierFor() {
  const coarse = matchMedia('(pointer:coarse)').matches;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const lowMem = (navigator.deviceMemory || 8) < 4;
  return coarse || small || lowMem ? 'mobile' : 'desktop';
}
const QUALITY = {
  desktop: { dpr: 1.5, reflector: true, bloomScale: 1, moversPerRow: 6, spots: 4, haze: 70, dust: 700 },
  mobile:  { dpr: 1.0, reflector: false, bloomScale: 0.5, moversPerRow: 4, spots: 2, haze: 34, dust: 300 }
};

/* ---------- small helpers ---------- */
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const damp = (cur, to, k, dt) => cur + (to - cur) * (1 - Math.exp(-k * dt));

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function wordmark(ctx, w, h, size, glow) {
  ctx.font = `600 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const parts = [['HENRI', '#F2F1F8'], ['X', null]];
  const total = ctx.measureText('HENRIX').width;
  let x = (w - total) / 2;
  if (glow) { ctx.shadowColor = 'rgba(106,79,246,.9)'; ctx.shadowBlur = size * 0.25; }
  for (const [txt, col] of parts) {
    const tw = ctx.measureText(txt).width;
    if (col) ctx.fillStyle = col;
    else { const g = ctx.createLinearGradient(x, 0, x + tw, 0); g.addColorStop(0, '#3DC6D9'); g.addColorStop(1, '#D941C8'); ctx.fillStyle = g; }
    ctx.fillText(txt, x, h / 2);
    x += tw;
  }
}

/* ---------- audio ---------- */
class StageAudio {
  constructor(src) {
    this.el = new Audio();
    this.el.preload = 'auto';
    this.el.loop = true;
    this.ok = null; // null unknown, true playable, false missing/broken
    this.listeners = new Set();
    this.el.addEventListener('error', () => { this.ok = false; this.emit(); });
    this.el.addEventListener('canplay', () => { this.ok = true; this.emit(); });
    for (const ev of ['play', 'pause', 'timeupdate', 'durationchange', 'volumechange']) this.el.addEventListener(ev, () => this.emit());
    this.setSrc(src);
  }
  on(fn) { this.listeners.add(fn); fn(this); }
  emit() { this.listeners.forEach(fn => fn(this)); }
  setSrc(url) { this.ok = null; this.el.src = url; this.el.load(); this.emit(); }
  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const node = this.ctx.createMediaElementSource(this.el);
      this.an = this.ctx.createAnalyser();
      this.an.fftSize = 1024;
      this.an.smoothingTimeConstant = 0.5;
      node.connect(this.an);
      this.an.connect(this.ctx.destination);
      this.bins = new Uint8Array(this.an.frequencyBinCount);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  play() { this.ensureCtx(); if (this.ok === false) return Promise.resolve(false); return this.el.play().then(() => true, () => false); }
  pause() { this.el.pause(); }
  get playing() { return !this.el.paused && !this.el.ended && this.ok !== false; }
  // raw bands 0..1, or null when nothing is playing
  read() {
    if (!this.an || !this.playing) return null;
    this.an.getByteFrequencyData(this.bins);
    const hz = this.ctx.sampleRate / this.an.fftSize;
    const avg = (a, b) => { let s = 0; const i0 = Math.max(1, Math.round(a / hz)), i1 = Math.max(i0 + 1, Math.round(b / hz)); for (let i = i0; i < i1; i++) s += this.bins[i]; return s / (i1 - i0) / 255; };
    return { bass: avg(30, 180), mid: avg(180, 2200), high: avg(2200, 9000) };
  }
}

/* ---------- shaders ---------- */
const beamVert = `
varying float vLen; varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main(){
  vLen = position.z;
  vec4 w = modelMatrix * vec4(position,1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vV = normalize(cameraPosition - w.xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const beamFrag = `
uniform vec3 uColor; uniform float uIntensity; uniform float uTime;
varying float vLen; varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main(){
  float fres = abs(dot(normalize(vN), normalize(vV)));
  float a = pow(fres, 2.2) * pow(1.0 - vLen, 1.4) * smoothstep(0.0, 0.05, vLen);
  a *= 0.78 + 0.22 * sin(vLen * 22.0 - uTime * 1.3 + vW.x * 1.7 + vW.y);
  a *= uIntensity;
  gl_FragColor = vec4(uColor, a);
}`;
const wallVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const wallFrag = `
uniform float uTime, uBass, uMid, uHigh, uBeat, uInt, uLogoAmt; uniform vec3 uA, uB, uC; uniform vec2 uGrid; uniform sampler2D uLogo;
varying vec2 vUv;
float h1(float n){ return fract(sin(n * 91.345) * 47453.21); }
void main(){
  vec2 g = vUv * uGrid; vec2 cell = floor(g); vec2 f = fract(g) - 0.5;
  float led = smoothstep(0.5, 0.22, length(f));
  vec2 c = (cell + 0.5) / uGrid;
  float n = sin(c.x * 5.0 + uTime * 0.35) + sin(c.y * 3.5 - uTime * 0.27) + sin((c.x - c.y) * 6.0 + uTime * 0.18);
  vec3 col = mix(uA, uB, 0.5 + 0.5 * sin(n * 1.3)) * 0.32;
  float colI = floor(c.x * 28.0);
  float mirror = abs(c.x - 0.5) * 2.0;
  float lvl = mix(uBass, uHigh, mirror) * (0.55 + 0.45 * h1(colI + floor(uTime * 6.0)));
  float bar = step(c.y, 0.06 + lvl * 0.75);
  float topCap = step(abs(c.y - (0.06 + lvl * 0.75)), 0.015);
  col += mix(uC, uB, c.y) * bar * (0.35 + uMid * 0.6) + vec3(1.0) * topCap * 0.4;
  float logo = texture2D(uLogo, c).a;
  col = mix(col, texture2D(uLogo, c).rgb * (1.1 + uBeat * 0.6), logo * uLogoAmt);
  col *= uInt * (0.7 + uBeat * 0.5);
  gl_FragColor = vec4(col * led, 1.0);
}`;
const hazeVert = `
uniform float uTime, uScale, uSize; attribute float aSeed; varying float vSeed;
void main(){
  vec3 p = position;
  p.x += sin(uTime * 0.05 + aSeed * 6.0) * 1.6;
  p.y += sin(uTime * 0.07 + aSeed * 3.0) * 0.5;
  p.z += cos(uTime * 0.04 + aSeed * 5.0) * 1.2;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vSeed = aSeed;
  gl_PointSize = min(uSize * (0.6 + aSeed) * uScale / -mv.z, 900.0);
  gl_Position = projectionMatrix * mv;
}`;
const hazeFrag = `
uniform vec3 uTint; uniform float uOpacity, uTime; varying float vSeed;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d); a *= a;
  a *= uOpacity * (0.6 + 0.4 * sin(uTime * 0.3 + vSeed * 12.0));
  gl_FragColor = vec4(uTint, a);
}`;
const dustVert = `
uniform float uTime, uScale; attribute float aSeed; varying float vA;
void main(){
  vec3 p = position;
  p.y = 0.3 + mod(p.y + uTime * (0.03 + aSeed * 0.05), 6.5);
  p.x += sin(uTime * 0.3 + aSeed * 40.0) * 0.15;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vA = 0.4 + 0.6 * fract(aSeed * 13.7);
  gl_PointSize = clamp(0.035 * uScale / -mv.z, 1.0, 6.0);
  gl_Position = projectionMatrix * mv;
}`;
const dustFrag = `
uniform vec3 uTint; uniform float uOpacity; varying float vA;
void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.1, d) * uOpacity * vA; gl_FragColor = vec4(uTint, a); }`;

/* ---------- the stage ---------- */
export class Stage {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.opts = opts;
    this.tierName = opts.tier || tierFor();
    this.q = { ...QUALITY[this.tierName] };
    this.reduced = !!opts.reducedMotion;
    this.toggles = { reflector: this.q.reflector, bloom: true, fog: true, haze: true, beams: true, markers: true };
    this.params = { gain: 1.0, bloom: 0.75 };
    this.modeOverride = null;
    this.mode = 'ambient';
    this.modeSince = 0;
    this.lv = { bass: 0, mid: 0, high: 0, energy: 0, eLong: 0.6, beat: 0, flash: 0, fastBass: 0, lastBeat: 0, beatCount: 0 };
    this.t = 0;
    this.disposables = [];
    this.hover = null;
    this.listeners = {};
    this.cam = { state: 'intro', tween: null, presetId: 'intro', tourIdx: 0, tourAt: 0, auto: false, base: null };
  }
  on(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  emit(ev, ...a) { (this.listeners[ev] || []).forEach(fn => fn(...a)); }
  track(o) { this.disposables.push(o); return o; }

  async build(progress = () => {}) {
    const r = this.renderer = new T.WebGLRenderer({ canvas: this.canvas, antialias: this.tierName === 'desktop', powerPreference: 'high-performance', alpha: false });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, this.q.dpr));
    r.setSize(innerWidth, innerHeight, false);
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.outputColorSpace = T.SRGBColorSpace;
    r.info.autoReset = false; // count all passes of a frame (reset in frame())
    const s = this.scene = new T.Scene();
    s.background = new T.Color(0x05050b);
    this.fog = new T.FogExp2(0x07070f, 0.028);
    s.fog = this.fog;
    this.camera = new T.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 120);
    this.camera.position.copy(PRESETS.intro.pos);
    this.camera.lookAt(PRESETS.intro.tgt);
    progress(0.1);

    this.buildEnv(); progress(0.2);
    this.mat = this.materials();
    this.rods = [];
    this.buildRoom(); progress(0.3);
    this.buildTruss(); progress(0.4);
    this.buildGear(); progress(0.55);
    this.flushRods();
    this.buildLights(); progress(0.65);
    this.buildMovers(); progress(0.72);
    this.buildAtmosphere(); progress(0.8);
    this.buildHotspots();
    this.buildPost();
    this.buildControls();
    progress(0.88);
    if (r.compileAsync) { try { await r.compileAsync(s, this.camera); } catch (e) { /* fall through: compiles on first frame */ } }
    this.resize();
    progress(1);
    this.bindEvents();
  }

  buildEnv() {
    // tiny emissive "room" baked to an env map so chrome, cymbals and lacquer have something to reflect
    const pm = new T.PMREMGenerator(this.renderer);
    const env = new T.Scene();
    const box = new T.Mesh(new T.BoxGeometry(20, 10, 20), new T.MeshBasicMaterial({ color: 0x07070d, side: T.BackSide }));
    env.add(box);
    const panel = (c, x, y, z, w, h, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; env.add(m); };
    panel(new T.Color(COL.cyan).multiplyScalar(3), -9, 2, 0, 6, 3, Math.PI / 2);
    panel(new T.Color(COL.magenta).multiplyScalar(3), 9, 2, 0, 6, 3, -Math.PI / 2);
    panel(new T.Color(COL.violet).multiplyScalar(2.5), 0, 3, -9, 10, 2, 0);
    panel(new T.Color(0xffffff).multiplyScalar(4), 0, 4.9, 0, 6, 0.6, 0);
    const rt = pm.fromScene(env, 0.04);
    this.scene.environment = rt.texture;
    this.scene.environmentIntensity = 0.55;
    this.track(rt); pm.dispose();
    env.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  }

  materials() {
    const S = p => this.track(new T.MeshStandardMaterial(p));
    const P = p => this.track(new T.MeshPhysicalMaterial(p));
    const kick = canvasTex(512, 512, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
      g.addColorStop(0, '#161628'); g.addColorStop(1, '#07070f');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      wordmark(c, w, h, 120, true);
      c.font = '500 34px "Barlow Condensed", sans-serif'; c.fillStyle = '#9C9BAE'; c.textAlign = 'center';
      c.fillText('B A N D', w / 2, h / 2 + 86);
    });
    return {
      black: S({ color: 0x101016, roughness: 0.55, metalness: 0.25 }),
      deck: S({ color: 0x0b0b12, roughness: 0.7, metalness: 0.1, transparent: true, opacity: this.toggles.reflector ? 0.8 : 1 }),
      deckSolid: S({ color: 0x0c0c13, roughness: 0.38, metalness: 0.55 }),
      skirt: S({ color: 0x08080d, roughness: 1 }),
      floor: S({ color: 0x0a0a10, roughness: 0.82, metalness: 0.15 }),
      metal: S({ color: 0xb9bac6, roughness: 0.28, metalness: 1 }),
      truss: S({ color: 0x4a4b55, roughness: 0.45, metalness: 0.9 }),
      darkMetal: S({ color: 0x2a2a33, roughness: 0.35, metalness: 0.9 }),
      gold: S({ color: 0xc8a050, roughness: 0.26, metalness: 1, side: T.DoubleSide }),
      tolex: S({ color: 0x141419, roughness: 0.92 }),
      grille: S({ color: 0x24242c, roughness: 1 }),
      cone: S({ color: 0x0c0c10, roughness: 0.95 }),
      shell: P({ color: 0x2b1868, roughness: 0.22, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.08 }),
      head: S({ color: 0xb8b3a6, roughness: 0.85 }),
      kickHead: S({ map: kick, roughness: 0.6 }),
      red: P({ color: 0xa3122a, roughness: 0.2, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }),
      bassBody: P({ color: 0x0c0c10, roughness: 0.2, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }),
      wood: P({ color: 0x7a4a24, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
      rosewood: S({ color: 0x2a1a14, roughness: 0.6 }),
      maple: S({ color: 0xd8b98a, roughness: 0.5 }),
      pearl: S({ color: 0xece8de, roughness: 0.3 }),
      keyWhite: S({ color: 0xb9b7b0, roughness: 0.45 }),
      keyBlack: S({ color: 0x0a0a0c, roughness: 0.3 }),
      cable: S({ color: 0x0a0a0d, roughness: 0.6 }),
      ledRed: this.track(new T.MeshBasicMaterial({ color: new T.Color(0xff2a3a).multiplyScalar(3) })),
      ledCyan: this.track(new T.MeshBasicMaterial({ color: new T.Color(COL.cyan).multiplyScalar(1.6) })),
      screen: this.track(new T.MeshBasicMaterial({ color: new T.Color(COL.violet).multiplyScalar(0.9) }))
    };
  }

  add(geo, mat, x = 0, y = 0, z = 0, parent = this.scene) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    this.track(geo);
    return m;
  }
  rod(a, b, r) { this.rods.push([a, b, r]); }
  flushRods() {
    // every thin metal tube (truss chords/diagonals, stands, legs) is one instanced draw call
    const geo = this.track(new T.CylinderGeometry(1, 1, 1, 8, 1));
    const im = new T.InstancedMesh(geo, this.mat.truss, this.rods.length);
    const m = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0), d = V(0, 0, 0), mid = V(0, 0, 0), sc = V(1, 1, 1);
    this.rods.forEach(([a, b, r], i) => {
      d.subVectors(b, a); const len = d.length(); d.normalize();
      q.setFromUnitVectors(up, d); mid.addVectors(a, b).multiplyScalar(0.5); sc.set(r, len, r);
      m.compose(mid, q, sc); im.setMatrixAt(i, m);
    });
    this.scene.add(im);
    this.rods = [];
  }

  buildRoom() {
    const { mat } = this;
    this.add(new T.PlaneGeometry(80, 80), mat.floor, 0, 0, 4).rotation.x = -Math.PI / 2;
    // soft light pool on the audience floor (tinted by the show)
    const pool = this.track(canvasTex(256, 256, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }));
    this.poolMat = this.track(new T.MeshBasicMaterial({ map: pool, color: 0x000000, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
    const poolMesh = this.add(new T.PlaneGeometry(22, 12), this.poolMat, 0, 0.01, 5);
    poolMesh.rotation.x = -Math.PI / 2;
    // stage body + skirt
    this.add(new T.BoxGeometry(12.4, STAGE_Y, 7.2), mat.skirt, 0, STAGE_Y / 2, -3.6);
    // deck: reflector under a semi-transparent rough top (roughness alone gives no reflections)
    const deckGeo = new T.PlaneGeometry(12.4, 7.2);
    if (this.toggles.reflector) {
      const w = Math.round(innerWidth * 0.5), h = Math.round(innerHeight * 0.5);
      this.reflector = new T.Reflector(this.track(new T.PlaneGeometry(12.4, 7.2)), { textureWidth: w, textureHeight: h, color: 0x8a8a96, clipBias: 0.003 });
      this.reflector.rotation.x = -Math.PI / 2;
      this.reflector.position.set(0, STAGE_Y + 0.001, -3.6);
      this.scene.add(this.reflector);
      this.track({ dispose: () => this.reflector.dispose() });
    }
    this.deck = this.add(deckGeo, this.toggles.reflector ? mat.deck : mat.deckSolid, 0, STAGE_Y + 0.004, -3.6);
    this.deck.rotation.x = -Math.PI / 2;
    // front edge LED strip (colour follows the show)
    this.edgeMat = this.track(new T.MeshBasicMaterial({ color: 0x000000 }));
    this.add(new T.BoxGeometry(12.4, 0.03, 0.03), this.edgeMat, 0, STAGE_Y - 0.03, 0.02);
    // stairs, stage left
    for (let i = 0; i < 3; i++) this.add(new T.BoxGeometry(1.1, 0.3 * (i + 1), 0.35), mat.skirt, -5.2, 0.15 * (i + 1), 0.95 - i * 0.35);
    // back wall + LED wall frame
    this.add(new T.PlaneGeometry(30, 14), mat.skirt, 0, 7, -7.6);
    this.add(new T.BoxGeometry(10.4, 4.8, 0.25), mat.black, 0, RISER_Y + 0.15 + 2.4 - 0.1, -6.95);
    this.logoTex = this.track(canvasTex(512, 256, (c, w, h) => { wordmark(c, w, h, 150, false); }));
    this.wallU = {
      uTime: { value: 0 }, uBass: { value: 0 }, uMid: { value: 0 }, uHigh: { value: 0 }, uBeat: { value: 0 }, uInt: { value: 0.6 },
      uLogoAmt: { value: 0.9 }, uA: { value: new T.Color(COL.violet) }, uB: { value: new T.Color(COL.cyan) }, uC: { value: new T.Color(COL.magenta) },
      uGrid: { value: new T.Vector2(176, 80) }, uLogo: { value: this.logoTex }
    };
    const wallMat = this.track(new T.ShaderMaterial({ uniforms: this.wallU, vertexShader: wallVert, fragmentShader: wallFrag, fog: false, toneMapped: false }));
    this.add(new T.PlaneGeometry(10, 4.55), wallMat, 0, RISER_Y + 0.15 + 2.3, -6.81);
    // side PA: ground subs + flown line arrays
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        const sub = this.add(new T.BoxGeometry(1.15, 0.62, 0.85), mat.tolex, sx * 7.4, 0.31 + k * 0.63, -0.2);
        this.add(new T.PlaneGeometry(1.0, 0.5), mat.grille, 0, 0, 0.426, sub);
      }
      for (let k = 0; k < 7; k++) {
        const box = this.add(new T.BoxGeometry(1.0, 0.3, 0.6), mat.tolex, sx * 7.0, 5.9 - k * 0.31, -0.35 + k * 0.02);
        box.rotation.x = -0.04 * k;
        this.add(new T.PlaneGeometry(0.92, 0.24), mat.grille, 0, 0, 0.301, box);
      }
      this.rod(V(sx * 7.0, 6.05, -0.35), V(sx * 7.0, 6.4, -0.6), 0.012);
    }
  }

  buildTruss() {
    const seg = (a, b, w = 0.3) => {
      // square box truss: 4 chords + zig-zag lacing on each face
      const d = new T.Vector3().subVectors(b, a); const len = d.length(); d.normalize();
      const ref = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
      const u = new T.Vector3().crossVectors(d, ref).normalize().multiplyScalar(w / 2);
      const v = new T.Vector3().crossVectors(d, u).normalize().multiplyScalar(w / 2);
      const corners = [u.clone().add(v), u.clone().sub(v), u.clone().negate().sub(v), u.clone().negate().add(v)];
      corners.forEach(c => this.rod(a.clone().add(c), b.clone().add(c), 0.022));
      const n = Math.max(2, Math.round(len / w));
      for (let i = 0; i < n; i++) {
        const p0 = a.clone().addScaledVector(d, (len * i) / n), p1 = a.clone().addScaledVector(d, (len * (i + 1)) / n);
        for (let f = 0; f < 4; f++) {
          const c0 = corners[f], c1 = corners[(f + 1) % 4];
          const z = i % 2 ? [c0, c1] : [c1, c0];
          this.rod(p0.clone().add(z[0]), p1.clone().add(z[1]), 0.009);
        }
      }
    };
    this.frontTrussY = 6.45; this.backTrussY = 6.7;
    seg(V(-7.1, this.frontTrussY, -0.6), V(7.1, this.frontTrussY, -0.6));
    seg(V(-6.6, this.backTrussY, -6.0), V(6.6, this.backTrussY, -6.0));
    for (const x of [-6.6, 6.6]) {
      seg(V(x, 0, -6.0), V(x, this.backTrussY, -6.0));
      seg(V(x, this.frontTrussY, -0.6), V(x, this.backTrussY, -6.0));
      this.add(new T.BoxGeometry(0.7, 0.04, 0.7), this.mat.darkMetal, x, 0.02, -6.0);
    }
  }

  /* ----- gear ----- */
  guitar(kind) {
    const g = new T.Group(); const m = this.mat;
    const s = new T.Shape();
    if (kind === 'acoustic') {
      s.moveTo(0, -0.25); s.bezierCurveTo(0.2, -0.25, 0.21, -0.06, 0.125, 0.0); s.bezierCurveTo(0.16, 0.06, 0.16, 0.22, 0, 0.23);
      s.bezierCurveTo(-0.16, 0.22, -0.16, 0.06, -0.125, 0.0); s.bezierCurveTo(-0.21, -0.06, -0.2, -0.25, 0, -0.25);
    } else {
      s.moveTo(0, -0.24); s.bezierCurveTo(0.17, -0.24, 0.2, -0.1, 0.15, -0.02); s.bezierCurveTo(0.12, 0.03, 0.17, 0.1, 0.13, 0.2);
      s.bezierCurveTo(0.11, 0.25, 0.07, 0.21, 0.05, 0.12); s.lineTo(-0.05, 0.12); s.bezierCurveTo(-0.07, 0.17, -0.1, 0.21, -0.12, 0.17);
      s.bezierCurveTo(-0.16, 0.08, -0.12, 0.03, -0.15, -0.02); s.bezierCurveTo(-0.2, -0.1, -0.17, -0.24, 0, -0.24);
    }
    const depth = kind === 'acoustic' ? 0.085 : 0.04;
    const body = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 24 });
    body.translate(0, 0, -depth / 2);
    const bodyMat = kind === 'acoustic' ? m.wood : kind === 'bass' ? m.bassBody : m.red;
    const sc = kind === 'bass' ? 1.12 : 1;
    const bm = this.add(body, bodyMat, 0, 0, 0, g); bm.scale.setScalar(sc);
    const neckLen = kind === 'bass' ? 0.7 : 0.46;
    const y0 = (kind === 'acoustic' ? 0.21 : 0.11) * sc;
    this.add(new T.BoxGeometry(0.048, neckLen, 0.024), m.maple, 0, y0 + neckLen / 2, 0, g);
    this.add(new T.BoxGeometry(0.05, neckLen, 0.006), m.rosewood, 0, y0 + neckLen / 2, 0.015, g);
    this.add(new T.BoxGeometry(0.075, 0.17, 0.018), kind === 'bass' ? m.bassBody : m.black, 0, y0 + neckLen + 0.085, -0.004, g);
    if (kind === 'acoustic') {
      this.add(new T.CircleGeometry(0.045, 24), m.cone, 0, 0.07, depth / 2 + 0.007, g);
      this.add(new T.BoxGeometry(0.12, 0.02, 0.01), m.rosewood, 0, -0.13, depth / 2 + 0.008, g);
    } else {
      this.add(new T.BoxGeometry(0.075, 0.025, 0.012), m.black, 0, 0.0 * sc, depth / 2 + 0.008, g);
      this.add(new T.BoxGeometry(0.075, 0.025, 0.012), m.black, 0, 0.07 * sc, depth / 2 + 0.008, g);
      this.add(new T.BoxGeometry(0.08, 0.03, 0.012), m.metal, 0, -0.1 * sc, depth / 2 + 0.008, g);
      if (kind === 'bass') this.add(new T.BoxGeometry(0.15, 0.2, 0.004), m.pearl, 0.02, 0.0, depth / 2 + 0.006, g).rotation.z = -0.3;
    }
    return g;
  }
  guitarOnStand(kind, x, z, ry = 0) {
    const g = this.guitar(kind);
    const y = STAGE_Y + 0.33 + (kind === 'acoustic' ? 0.03 : 0);
    g.position.set(x, y, z); g.rotation.set(-0.22, ry, 0);
    this.scene.add(g);
    // A-frame stand
    const base = V(x, STAGE_Y, z), back = V(x, STAGE_Y + 0.7, z - 0.18);
    const fwd = new T.Vector3(Math.sin(ry), 0, Math.cos(ry));
    this.rod(base.clone().addScaledVector(fwd, 0.18).add(V(-0.14, 0, 0)), V(x, y - 0.18, z + 0.05), 0.008);
    this.rod(base.clone().addScaledVector(fwd, 0.18).add(V(0.14, 0, 0)), V(x, y - 0.18, z + 0.05), 0.008);
    this.rod(V(x, STAGE_Y, z - 0.25), back, 0.008);
    return g;
  }
  mic(x, z, { boom = false, height = 1.55, facing = 0 } = {}) {
    const m = this.mat; const g = new T.Group(); g.position.set(x, STAGE_Y, z); g.rotation.y = facing; this.scene.add(g);
    let top;
    if (boom) {
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; this.rod(V(x + Math.cos(a) * 0.3, STAGE_Y, z + Math.sin(a) * 0.3), V(x, STAGE_Y + 0.25, z), 0.008); }
      this.rod(V(x, STAGE_Y + 0.25, z), V(x, STAGE_Y + height - 0.25, z), 0.011);
      const dir = new T.Vector3(Math.sin(facing), 0, Math.cos(facing));
      top = V(x, STAGE_Y + height, z).addScaledVector(dir, 0.55);
      this.rod(V(x, STAGE_Y + height - 0.3, z).addScaledVector(dir, -0.25), top, 0.008);
    } else {
      this.add(new T.CylinderGeometry(0.15, 0.16, 0.025, 28), m.darkMetal, 0, 0.012, 0, g);
      this.rod(V(x, STAGE_Y, z), V(x, STAGE_Y + height, z), 0.011);
      top = V(x, STAGE_Y + height + 0.02, z);
    }
    const mic = new T.Group(); mic.position.copy(top); this.scene.add(mic);
    mic.rotation.set(-1.1, facing, 0, 'YXZ');
    this.add(new T.CylinderGeometry(0.02, 0.014, 0.16, 16), m.black, 0, 0.08, 0, mic);
    this.add(new T.SphereGeometry(0.03, 20, 14), m.metal, 0, 0.18, 0, mic);
    return mic;
  }
  amp(x, z, ry = 0, stack = true) {
    const m = this.mat; const g = new T.Group(); g.position.set(x, STAGE_Y, z); g.rotation.y = ry; this.scene.add(g);
    const cabH = stack ? 0.78 : 0.55;
    this.add(new T.BoxGeometry(0.78, cabH, 0.36), m.tolex, 0, cabH / 2, 0, g);
    this.add(new T.PlaneGeometry(0.7, cabH - 0.08), m.grille, 0, cabH / 2, 0.181, g);
    this.add(new T.BoxGeometry(0.72, 0.26, 0.28), m.tolex, 0, cabH + 0.13, -0.02, g);
    this.add(new T.PlaneGeometry(0.66, 0.08), m.darkMetal, 0, cabH + 0.17, 0.121, g);
    for (let i = 0; i < 6; i++) this.add(new T.CylinderGeometry(0.012, 0.012, 0.02, 10), m.metal, -0.24 + i * 0.075, cabH + 0.17, 0.13, g).rotation.x = Math.PI / 2;
    this.add(new T.SphereGeometry(0.008, 8, 6), m.ledRed, 0.29, cabH + 0.17, 0.125, g);
    return g;
  }
  bassRig(x, z, ry = 0) {
    const m = this.mat; const g = new T.Group(); g.position.set(x, STAGE_Y, z); g.rotation.y = ry; this.scene.add(g);
    this.add(new T.BoxGeometry(0.62, 1.2, 0.45), m.tolex, 0, 0.6, 0, g);
    for (let i = 0; i < 4; i++) {
      const cx = i % 2 ? 0.14 : -0.14, cy = 0.9 - Math.floor(i / 2) * 0.32;
      this.add(new T.CircleGeometry(0.115, 28), m.cone, cx, cy, 0.226, g);
      this.add(new T.TorusGeometry(0.118, 0.008, 6, 28), m.metal, cx, cy, 0.227, g);
    }
    this.add(new T.CircleGeometry(0.17, 28), m.cone, 0, 0.27, 0.226, g);
    this.add(new T.BoxGeometry(0.6, 0.12, 0.35), m.darkMetal, 0, 1.26, -0.02, g);
    this.add(new T.SphereGeometry(0.008, 8, 6), m.ledCyan, 0.24, 1.27, 0.155, g);
    return g;
  }
  wedge(x, z, ry) {
    const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(0.48, 0); s.lineTo(0.48, 0.14); s.lineTo(0.08, 0.34); s.lineTo(0, 0.34); s.lineTo(0, 0);
    const geo = new T.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false }); geo.translate(-0.24, 0, -0.3); geo.rotateY(Math.PI / 2);
    const w = this.add(geo, this.mat.tolex, x, STAGE_Y, z); w.rotation.y = ry;
    return w;
  }
  keyboard(x, z, ry = 0) {
    const m = this.mat; const g = new T.Group(); g.position.set(x, STAGE_Y, z); g.rotation.y = ry; this.scene.add(g);
    // X stand (rods in world space)
    const wp = (lx, ly, lz) => new T.Vector3(lx, ly, lz).applyAxisAngle(V(0, 1, 0), ry).add(V(x, STAGE_Y, z));
    for (const sx of [-0.45, 0.45]) { this.rod(wp(sx, 0, -0.2), wp(sx, 0.86, 0.15), 0.014); this.rod(wp(sx, 0, 0.15), wp(sx, 0.86, -0.2), 0.014); }
    this.rod(wp(-0.45, 0.43, -0.02), wp(0.45, 0.43, -0.02), 0.012);
    const kb = (y, w, ry2 = 0) => {
      const k = new T.Group(); k.position.set(0, y, 0); k.rotation.x = ry2; g.add(k);
      this.add(new T.BoxGeometry(w, 0.09, 0.34), m.black, 0, 0, 0, k);
      const n = Math.floor((w - 0.1) / 0.0235);
      const white = new T.InstancedMesh(this.track(new T.BoxGeometry(0.021, 0.02, 0.14)), m.keyWhite, n);
      const black = new T.InstancedMesh(this.track(new T.BoxGeometry(0.012, 0.022, 0.085)), m.keyBlack, n);
      const M = new T.Matrix4(); let b = 0;
      for (let i = 0; i < n; i++) {
        const kx = -w / 2 + 0.05 + i * 0.0235 + 0.0117;
        white.setMatrixAt(i, M.makeTranslation(kx, 0.05, 0.09));
        const note = i % 7; if (note !== 2 && note !== 6 && i < n - 1) black.setMatrixAt(b++, M.makeTranslation(kx + 0.0117, 0.065, 0.06));
      }
      black.count = b; k.add(white, black);
      this.add(new T.PlaneGeometry(0.16, 0.05), m.screen, w / 2 - 0.2, 0.046, -0.09, k).rotation.x = -Math.PI / 2;
      for (let i = 0; i < 8; i++) this.add(new T.CylinderGeometry(0.008, 0.008, 0.012, 8), m.metal, -w / 2 + 0.12 + i * 0.05, 0.05, -0.1, k);
    };
    kb(0.9, 1.3);
    // second tier synth
    this.rod(wp(-0.4, 0.9, -0.15), wp(-0.4, 1.2, -0.22), 0.01); this.rod(wp(0.4, 0.9, -0.15), wp(0.4, 1.2, -0.22), 0.01);
    kb(1.2, 1.0, 0.28); g.children[g.children.length - 1].position.z = -0.12;
    return g;
  }
  cymbal(r, x, y, z, tilt, stand = true, floorY = RISER_Y) {
    const pts = [V(0.0, 0.035, 0), V(0.03, 0.032, 0), V(0.045, 0.016, 0), V(r * 0.5, 0.008, 0), V(r, 0, 0)].map(p => new T.Vector2(p.x, p.y));
    const c = this.add(new T.LatheGeometry(pts, 40), this.mat.gold, x, y, z); c.rotation.set(tilt, 0, tilt * 0.4);
    if (stand) { this.rod(V(x, floorY, z), V(x, y, z), 0.01); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.3; this.rod(V(x + Math.cos(a) * 0.28, floorY, z + Math.sin(a) * 0.28), V(x, floorY + 0.3, z), 0.008); } }
    return c;
  }
  drum(r, h, x, y, z, rx = 0, rz = 0, kick = false) {
    const m = this.mat; const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(rx, 0, rz); this.scene.add(g);
    this.add(new T.CylinderGeometry(r, r, h, 40, 1, true), m.shell, 0, 0, 0, g);
    const top = this.add(new T.CircleGeometry(r * 0.99, 40), kick ? m.kickHead : m.head, 0, h / 2 + 0.001, 0, g); top.rotation.x = -Math.PI / 2;
    if (kick) { top.scale.x = -1; top.rotation.z = Math.PI; } // wordmark reads correctly from the audience
    const bot = this.add(new T.CircleGeometry(r * 0.99, 40), m.head, 0, -h / 2 - 0.001, 0, g); bot.rotation.x = Math.PI / 2;
    for (const sy of [-1, 1]) this.add(new T.TorusGeometry(r, 0.008, 6, 40), m.metal, 0, sy * h / 2, 0, g).rotation.x = Math.PI / 2;
    return g;
  }
  drumKit(cx, cz) {
    const m = this.mat; const y0 = RISER_Y;
    // riser
    this.add(new T.BoxGeometry(3.2, 0.4, 2.6), m.skirt, cx, STAGE_Y + 0.2, cz);
    this.add(new T.BoxGeometry(3.2, 0.01, 2.6), m.deckSolid, cx, RISER_Y + 0.005, cz);
    this.riserMat = this.track(new T.MeshBasicMaterial({ color: 0x000000 }));
    this.add(new T.BoxGeometry(3.2, 0.025, 0.025), this.riserMat, cx, RISER_Y - 0.02, cz + 1.31);
    const kick = this.drum(0.28, 0.45, cx, y0 + 0.29, cz + 0.15, Math.PI / 2, 0, true);
    this.drum(0.17, 0.14, cx - 0.45, y0 + 0.66, cz + 0.42, 0.18, 0.1);
    this.rod(V(cx - 0.45, y0, cz + 0.42), V(cx - 0.45, y0 + 0.6, cz + 0.42), 0.01);
    this.drum(0.13, 0.17, cx - 0.18, y0 + 0.82, cz + 0.08, 0.4, 0.12);
    this.drum(0.145, 0.19, cx + 0.2, y0 + 0.83, cz + 0.08, 0.4, -0.12);
    this.drum(0.2, 0.4, cx + 0.62, y0 + 0.45, cz + 0.45, 0.05, -0.05);
    for (const [dx, dz] of [[0.48, 0.3], [0.78, 0.3], [0.62, 0.62]]) this.rod(V(cx + dx, y0, cz + dz), V(cx + dx, y0 + 0.3, cz + dz), 0.007);
    // hi-hat, crash, ride, splash
    this.cymbal(0.18, cx - 0.78, y0 + 0.92, cz + 0.36, 0.05);
    this.cymbal(0.18, cx - 0.78, y0 + 0.9, cz + 0.36, 0.05, false).rotation.x = Math.PI + 0.05;
    this.cymbal(0.23, cx - 0.62, y0 + 1.35, cz - 0.15, 0.35);
    this.cymbal(0.27, cx + 0.85, y0 + 1.15, cz - 0.05, 0.3);
    this.cymbal(0.15, cx + 0.3, y0 + 1.45, cz - 0.35, 0.4);
    // throne
    this.add(new T.CylinderGeometry(0.18, 0.17, 0.08, 24), m.black, cx + 0.05, y0 + 0.52, cz + 0.85);
    this.rod(V(cx + 0.05, y0, cz + 0.85), V(cx + 0.05, y0 + 0.48, cz + 0.85), 0.018);
    this.mic(cx - 0.9, cz + 0.4, { boom: true, height: 1.3, facing: 0.6 });
  }
  cableRun(points) {
    const curve = new T.CatmullRomCurve3(points.map(p => V(p[0], STAGE_Y + 0.012, p[1])));
    this.add(new T.TubeGeometry(curve, 48, 0.009, 5, false), this.mat.cable);
  }

  buildGear() {
    // vocal (centre front), acoustic on a stand beside it
    this.mic(0, -1.1, { height: 1.48, facing: 0 });
    this.guitarOnStand('acoustic', 1.05, -1.75, -0.5).scale.setScalar(0.92);
    this.wedge(0, -0.35, Math.PI);
    // electric guitar (stage left from audience view = -x)
    this.amp(-3.75, -3.1, 0.2);
    this.guitarOnStand('electric', -3.0, -1.95, 0.25);
    this.mic(-2.55, -1.4, { boom: true, height: 1.45, facing: -0.3 });
    this.wedge(-2.7, -0.4, Math.PI - 0.15);
    // bass (+x)
    this.bassRig(3.75, -3.1, -0.2);
    this.guitarOnStand('bass', 3.05, -1.95, -0.25);
    this.wedge(2.7, -0.4, Math.PI + 0.15);
    // keys (back left)
    this.keyboard(-3.4, -4.0, 0.35);
    // drums (centre back)
    this.drumKit(0, -4.4);
    // pedalboards
    for (const x of [-2.8, 2.85]) { this.add(new T.BoxGeometry(0.55, 0.05, 0.25), this.mat.darkMetal, x, STAGE_Y + 0.025, -1.45); for (let i = 0; i < 4; i++) this.add(new T.SphereGeometry(0.006, 6, 4), i % 2 ? this.mat.ledRed : this.mat.ledCyan, x - 0.2 + i * 0.13, STAGE_Y + 0.055, -1.5); }
    // cables to a stage box behind the drum riser
    this.add(new T.BoxGeometry(0.4, 0.25, 0.3), this.mat.darkMetal, 1.9, STAGE_Y + 0.125, -5.9);
    this.cableRun([[0, -1.1], [0.4, -2.2], [1.5, -3.0], [1.9, -5.7]]);
    this.cableRun([[-3.0, -1.6], [-3.6, -2.7], [-1.9, -3.2], [1.6, -5.8]]);
    this.cableRun([[3.05, -1.6], [3.5, -2.6], [2.4, -4.5], [2.0, -5.7]]);
    this.cableRun([[-3.4, -4.0], [-2.0, -5.2], [1.7, -5.9]]);
  }

  buildLights() {
    const s = this.scene;
    this.hemi = new T.HemisphereLight(0x3a3a78, 0x07070c, 1.1);
    s.add(this.hemi);
    const aim = [V(0, STAGE_Y, -1.2), V(-3.2, STAGE_Y, -2), V(3.2, STAGE_Y, -2), V(0, RISER_Y, -4.3)];
    this.spots = [];
    for (let i = 0; i < this.q.spots; i++) {
      const sp = new T.SpotLight(0xffffff, 0, 18, 0.45, 0.7, 1.2);
      const t = aim[i % aim.length];
      sp.position.set(t.x * 0.6 + (i % 2 ? 1.5 : -1.5), this.frontTrussY - 0.3, 1.5);
      sp.target.position.copy(t);
      s.add(sp, sp.target);
      this.spots.push(sp);
    }
    // back rim lights
    this.rims = [-3, 3].map(x => { const sp = new T.SpotLight(0xffffff, 0, 18, 0.6, 0.9, 1.2); sp.position.set(x, this.backTrussY - 0.3, -6); sp.target.position.set(x * 0.4, STAGE_Y, -0.5); s.add(sp, sp.target); return sp; });
    // warm key on the vocal mic
    this.key = new T.SpotLight(COL.warm, 0, 16, 0.22, 0.6, 1.2);
    this.key.position.set(0.5, this.frontTrussY - 0.3, 2.2); this.key.target.position.set(0, STAGE_Y + 1.2, -1.1);
    s.add(this.key, this.key.target);
    // LED wall spill
    this.wallLight = new T.PointLight(COL.violet, 0, 9, 1.6);
    this.wallLight.position.set(0, 3.2, -5.6);
    s.add(this.wallLight);
    // audience wash so the floor reads
    this.wash = new T.PointLight(COL.violet, 6, 14, 1.8);
    this.wash.position.set(0, 4, 6);
    s.add(this.wash);
  }

  buildMovers() {
    const m = this.mat; this.movers = [];
    const coneGeo = this.track(new T.ConeGeometry(1, 1, 36, 1, true));
    coneGeo.translate(0, -0.5, 0); coneGeo.rotateX(-Math.PI / 2); // apex at origin, base at +z (z: 0..1)
    const headGeo = this.track(new T.CylinderGeometry(0.13, 0.11, 0.32, 18)); headGeo.rotateX(Math.PI / 2);
    const lensGeo = this.track(new T.CircleGeometry(0.095, 20));
    const baseGeo = this.track(new T.BoxGeometry(0.36, 0.14, 0.3));
    const yokeGeo = this.track(new T.BoxGeometry(0.34, 0.06, 0.08));
    const make = (x, y, z, row, i) => {
      const base = new T.Mesh(baseGeo, m.black); base.position.set(x, y - 0.28, z); this.scene.add(base);
      const yoke = new T.Mesh(yokeGeo, m.black); yoke.position.set(x, y - 0.38, z); this.scene.add(yoke);
      const head = new T.Group(); head.position.set(x, y - 0.6, z); this.scene.add(head);
      head.add(new T.Mesh(headGeo, m.black));
      const lensMat = this.track(new T.MeshBasicMaterial({ color: 0x000000, toneMapped: false }));
      const lens = new T.Mesh(lensGeo, lensMat); lens.position.z = 0.165; head.add(lens);
      const u = { uColor: { value: new T.Color(COL.cyan) }, uIntensity: { value: 0 }, uTime: { value: 0 } };
      const beamMat = this.track(new T.ShaderMaterial({ uniforms: u, vertexShader: beamVert, fragmentShader: beamFrag, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false }));
      const beam = new T.Mesh(coneGeo, beamMat);
      const len = row === 'front' ? 15 : 17;
      beam.scale.set(len * 0.055, len * 0.055, len); beam.position.z = 0.17; beam.frustumCulled = false;
      head.add(beam);
      const mv = { row, i, head, yoke, lensMat, u, beam, aim: V(x, 0, z + 3), col: new T.Color(COL.cyan), inten: 0 };
      this.movers.push(mv);
    };
    const n = this.q.moversPerRow;
    for (let i = 0; i < n; i++) { const x = -5.2 + (10.4 * i) / (n - 1); make(x, this.frontTrussY, -0.6, 'front', i); }
    for (let i = 0; i < n; i++) { const x = -5.6 + (11.2 * i) / (n - 1); make(x, this.backTrussY, -6.0, 'back', i); }
  }

  buildAtmosphere() {
    const scale = innerHeight * 0.5 / Math.tan(T.MathUtils.degToRad(this.camera.fov / 2));
    const mkPoints = (n, spread, vert, frag, extraU) => {
      const pos = new Float32Array(n * 3), seed = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        pos[i * 3] = (Math.random() - 0.5) * spread[0];
        pos[i * 3 + 1] = spread[3] + Math.random() * spread[1];
        pos[i * 3 + 2] = spread[4] + (Math.random() - 0.5) * spread[2];
        seed[i] = Math.random();
      }
      const geo = this.track(new T.BufferGeometry());
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      geo.setAttribute('aSeed', new T.BufferAttribute(seed, 1));
      const u = { uTime: { value: 0 }, uScale: { value: scale }, uTint: { value: new T.Color(COL.violet) }, uOpacity: { value: 0 }, ...extraU };
      const mat = this.track(new T.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
      const p = new T.Points(geo, mat); p.frustumCulled = false; this.scene.add(p);
      return p;
    };
    this.haze = mkPoints(this.q.haze, [18, 5.5, 14, 0.4, -1], hazeVert, hazeFrag, { uSize: { value: 7 } });
    this.dust = mkPoints(this.q.dust, [16, 6.5, 14, 0.3, -1], dustVert, dustFrag, {});
  }

  buildHotspots() {
    const ring = this.track(canvasTex(128, 128, (c, w) => {
      c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.beginPath(); c.arc(w / 2, w / 2, 44, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w / 2, w / 2, 14, 0, Math.PI * 2); c.fill();
    }));
    this.hot = [];
    const hitMat = this.track(new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
    for (const [id, sp] of Object.entries(SPOTS)) {
      const mat = this.track(new T.SpriteMaterial({ map: ring, color: new T.Color(COL.cyan).multiplyScalar(1.4), transparent: true, depthTest: false, opacity: 0.85, toneMapped: false }));
      const spr = new T.Sprite(mat); spr.position.copy(sp.at); spr.scale.setScalar(0.22); spr.renderOrder = 10; spr.userData.pos = id;
      this.scene.add(spr);
      const box = new T.Mesh(this.track(new T.BoxGeometry(...sp.box)), hitMat);
      box.position.set(sp.at.x, STAGE_Y + sp.box[1] / 2, sp.at.z); box.userData.pos = id;
      this.scene.add(box);
      this.hot.push({ id, spr, box, mat });
    }
    this.raycaster = new T.Raycaster();
  }

  buildPost() {
    const r = this.renderer;
    this.composer = new T.EffectComposer(r);
    this.composer.addPass(new T.RenderPass(this.scene, this.camera));
    const bs = this.q.bloomScale;
    this.bloom = new T.UnrealBloomPass(new T.Vector2(innerWidth * bs, innerHeight * bs), this.params.bloom, 0.55, 0.82);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new T.OutputPass());
    this.track(this.composer);
  }

  buildControls() {
    const c = this.controls = new T.OrbitControls(this.camera, this.canvas);
    c.enableDamping = true; c.dampingFactor = 0.07;
    c.minDistance = 1.0; c.maxDistance = 18;
    c.maxPolarAngle = 1.55; c.minPolarAngle = 0.15;
    c.rotateSpeed = 0.6; c.zoomSpeed = 0.7; c.panSpeed = 0.6;
    c.enabled = false;
    c.target.copy(PRESETS.intro.tgt);
    c.addEventListener('start', () => {
      // a drag cancels any tween or the auto tour → free exploration
      if (this.cam.state !== 'free') { this.cam.tween = null; this.cam.state = 'free'; this.emit('userTookControl'); }
    });
    this.track(c);
  }

  /* ----- camera ----- */
  goTo(id, dur = 2.2) {
    const p = PRESETS[id]; if (!p) return;
    this.cam.presetId = id;
    this.cam.tween = { from: this.camera.position.clone(), fromT: this.controls.target.clone(), to: p.pos.clone(), toT: p.tgt.clone(), t: 0, dur: this.reduced ? 0.01 : dur };
    this.cam.state = 'tween';
    // controls stay live during tweens and the tour's hold shots: their 'start' event (any drag, pinch
    // or wheel) cancels the scripted move and hands the camera to the user (see buildControls)
    this.controls.enabled = true;
    this.emit('preset', id);
  }
  setAuto(on) {
    this.cam.auto = on;
    if (on) { this.cam.tourAt = this.t; this.goTo(TOUR[this.cam.tourIdx % TOUR.length], 3.4); }
    else if (this.cam.state === 'hold') { this.cam.state = 'free'; this.controls.enabled = true; }
  }
  nextPreset(dir) {
    const order = ['audience', 'vocal', 'guitar', 'bass', 'keys', 'drums', 'onstage'];
    let i = order.indexOf(this.cam.presetId); if (i < 0) i = 0; else i = (i + dir + order.length) % order.length;
    return order[i];
  }
  updateCamera(dt) {
    const cam = this.cam, c = this.controls;
    if (cam.state === 'intro') {
      const a = this.t * 0.04;
      this.camera.position.set(Math.sin(a) * 15, 3 + Math.sin(this.t * 0.1) * 0.6, 9 + Math.cos(a) * 8);
      c.target.copy(PRESETS.overview.tgt);
      this.camera.lookAt(c.target);
      return;
    }
    if (cam.state === 'tween' && cam.tween) {
      const tw = cam.tween; tw.t = Math.min(1, tw.t + dt / tw.dur); const k = ease(tw.t);
      // arc slightly upward mid-flight so moves feel like a crane shot
      this.camera.position.lerpVectors(tw.from, tw.to, k); this.camera.position.y += Math.sin(k * Math.PI) * 0.6;
      c.target.lerpVectors(tw.fromT, tw.toT, k);
      this.camera.lookAt(c.target);
      if (tw.t >= 1) {
        cam.tween = null;
        if (cam.auto) { cam.state = 'hold'; cam.base = { pos: tw.to.clone(), tgt: tw.toT.clone(), at: this.t }; }
        else { cam.state = 'free'; c.enabled = true; }
      }
      return;
    }
    if (cam.state === 'hold' && cam.base) {
      // slow hand-held drift while the tour holds a shot
      const t = this.t - cam.base.at, m = this.reduced ? 0.2 : 1;
      this.camera.position.set(cam.base.pos.x + Math.sin(t * 0.21) * 0.35 * m, cam.base.pos.y + Math.sin(t * 0.17) * 0.12 * m, cam.base.pos.z + Math.sin(t * 0.13) * 0.4 * m);
      c.target.set(cam.base.tgt.x + Math.sin(t * 0.11) * 0.15 * m, cam.base.tgt.y, cam.base.tgt.z);
      this.camera.lookAt(c.target);
      if (this.t - cam.tourAt > 10) { cam.tourIdx++; cam.tourAt = this.t; this.goTo(TOUR[cam.tourIdx % TOUR.length], 3.4); }
      return;
    }
    if (cam.state === 'free') {
      c.update();
      // keep the camera inside the room, and the target on the stage
      c.target.x = clamp(c.target.x, -6, 6); c.target.y = clamp(c.target.y, 0.6, 4.5); c.target.z = clamp(c.target.z, -6.2, 7);
      const p = this.camera.position; p.x = clamp(p.x, -13, 13); p.y = clamp(p.y, 0.4, 9); p.z = clamp(p.z, -6.4, 20);
    }
  }

  /* ----- show ----- */
  setMode(name) { this.modeOverride = name || null; }
  updateAudio(dt, audio) {
    const lv = this.lv, g = this.params.gain;
    const raw = audio && audio.read();
    let b, mi, h;
    if (raw) { b = raw.bass * g; mi = raw.mid * g; h = raw.high * g; }
    else {
      // idle: soft pulse at 100 bpm so the stage breathes without music
      const ph = (this.t * 100 / 60) % 1; const pulse = Math.exp(-ph * 6);
      b = 0.12 + pulse * 0.16; mi = 0.12 + Math.sin(this.t * 0.7) * 0.04; h = 0.08;
    }
    lv.bass = damp(lv.bass, b, b > lv.bass ? 30 : 8, dt);
    lv.mid = damp(lv.mid, mi, 10, dt);
    lv.high = damp(lv.high, h, 14, dt);
    lv.fastBass = damp(lv.fastBass, b, 6, dt);
    // short (~1 s) vs long (~16 s) energy: sections are judged relative to the track itself,
    // so a mix that is loud throughout still has quieter and bigger moments
    const e = b * 0.55 + mi * 0.45;
    lv.energy = damp(lv.energy, e, 0.8, dt);
    if (raw) lv.eLong = damp(lv.eLong, e, 0.06, dt);
    const minGap = 0.34; // flashes stay under 3 per second (photosensitivity)
    if (raw && b > lv.fastBass * 1.08 && b > 0.25 && this.t - lv.lastBeat > minGap) { lv.lastBeat = this.t; lv.beat = 1; lv.beatCount++; if (!this.reduced) lv.flash = 1; }
    lv.beat *= Math.exp(-dt * 6); lv.flash *= Math.exp(-dt * 9);
    // mode: manual override, else by energy with hysteresis and a minimum hold
    let want = this.modeOverride;
    if (!want) {
      const es = lv.energy, r = es / Math.max(lv.eLong, 0.05); want = this.mode;
      if (!raw) want = 'ambient';
      else if (this.t - this.modeSince > 6) want = r > 1.04 && es > 0.6 ? 'peak' : r > 0.93 && es > 0.3 ? 'groove' : (this.cam.presetId === 'vocal' ? 'intimate' : 'ambient');
    }
    if (want !== this.mode) { this.mode = want; this.modeSince = this.t; this.emit('mode', want); }
  }

  updateShow(dt) {
    const lv = this.lv, md = MODES[this.mode], t = this.t, sp = md.speed * (this.reduced ? 0.35 : 1);
    this.phase = (this.phase || 0) + dt * sp;
    const ph = this.phase; const n = this.q.moversPerRow;
    const swap = Math.floor(lv.beatCount / 8) % 2;
    const tmp = new T.Color();
    for (const mv of this.movers) {
      const i = mv.i, k = i / (n - 1) - 0.5; // -0.5..0.5
      let target, inten, col;
      if (mv.row === 'front') {
        if (this.mode === 'peak') target = V(-k * 14 + Math.sin(ph * 2 + i) * 2.5, 0.2 + Math.abs(Math.sin(ph * 1.6 + i)) * 3.5, 6 + Math.cos(ph + i) * 3);
        else if (this.mode === 'groove') target = V(k * 10 + Math.sin(ph * 1.5) * 3, 0.0, 2 + Math.cos(ph * 1.2 + i * 0.6) * 3.5);
        else target = V(k * 6 + Math.sin(ph + i * 1.3) * 2.2, STAGE_Y, -2.4 + Math.cos(ph * 0.8 + i) * 1.8);
        inten = md.front;
        col = md.cols[(i + swap) % 2];
      } else {
        if (this.mode === 'peak') target = V(k * 18 + Math.sin(ph * 2.2 + i * 2) * 4, 1 + Math.sin(ph * 1.7 + i) * 4, 10);
        else target = V(k * 12 + Math.sin(ph + i) * 3, 1.5 + Math.sin(ph * 0.7 + i * 0.9) * 2.5, 10);
        inten = md.back;
        col = md.back2[(i + swap) % 2];
      }
      inten = inten * (0.75 + lv.bass * 0.5) + lv.flash * md.flash * (mv.row === 'back' ? 1 : 0.6);
      if (!this.toggles.beams) inten = 0;
      mv.aim.lerp(target, 1 - Math.exp(-dt * 2.5));
      mv.head.lookAt(mv.aim);
      mv.yoke.rotation.y = Math.atan2(mv.aim.x - mv.head.position.x, mv.aim.z - mv.head.position.z);
      mv.inten = damp(mv.inten, inten, 6, dt);
      mv.col.lerp(tmp.set(col), 1 - Math.exp(-dt * 3));
      mv.u.uColor.value.copy(mv.col);
      mv.u.uIntensity.value = mv.inten * 0.55;
      mv.u.uTime.value = t;
      mv.lensMat.color.copy(mv.col).multiplyScalar(0.6 + mv.inten * 3.5);
      mv.beam.visible = mv.inten > 0.005;
    }
    // real lights follow the palette
    const cA = tmp.set(md.cols[swap]); const cB = new T.Color(md.cols[1 - swap]);
    this.spots.forEach((s, i) => { s.color.lerp(i % 2 ? cB : cA, 1 - Math.exp(-dt * 3)); s.intensity = damp(s.intensity, (55 + lv.bass * 60 + lv.flash * 60 * md.flash) * (this.mode === 'intimate' ? 0.15 : 1), 8, dt); });
    this.rims.forEach((s, i) => { s.color.set(md.back2[i % 2]); s.intensity = damp(s.intensity, 50 + lv.mid * 60, 6, dt); });
    this.key.intensity = damp(this.key.intensity, md.key * 120, 3, dt);
    const edge = new T.Color(md.cols[swap]).multiplyScalar(0.35 + lv.bass * 0.8 + lv.flash * 0.5);
    this.poolMat.color.copy(this.wallU.uA.value).lerp(this.wallU.uB.value, 0.5).multiplyScalar(0.1 + lv.bass * 0.12);
    this.edgeMat.color.copy(edge); this.riserMat.color.copy(edge).multiplyScalar(0.8);
    // LED wall
    const w = this.wallU; w.uTime.value = t; w.uBass.value = lv.bass; w.uMid.value = lv.mid; w.uHigh.value = lv.high; w.uBeat.value = lv.beat;
    w.uInt.value = damp(w.uInt.value, md.wall, 2, dt);
    const cyc = t % 24; w.uLogoAmt.value = damp(w.uLogoAmt.value, cyc < 9 ? 0.85 : 0.0, 1.5, dt);
    w.uA.value.lerp(tmp.set(md.back2[0]), 1 - Math.exp(-dt)); w.uB.value.lerp(tmp.set(md.cols[0]), 1 - Math.exp(-dt)); w.uC.value.lerp(tmp.set(md.cols[1] === COL.white ? COL.magenta : md.cols[1]), 1 - Math.exp(-dt));
    this.wallLight.color.copy(w.uA.value); this.wallLight.intensity = 6 + lv.bass * 10;
    // haze + dust tint from the beams
    const hz = this.haze.material.uniforms, du = this.dust.material.uniforms;
    hz.uTime.value = t; du.uTime.value = t;
    hz.uTint.value.copy(w.uA.value).lerp(w.uB.value, 0.4);
    hz.uOpacity.value = this.toggles.haze ? 0.045 + lv.mid * 0.03 : 0;
    du.uTint.value.copy(w.uB.value).lerp(new T.Color(1, 1, 1), 0.5);
    du.uOpacity.value = this.toggles.haze ? 0.12 + lv.high * 0.35 : 0;
    this.fog.density = this.toggles.fog ? 0.028 : 0.0001;
    // bloom breathes with the music
    if (this.bloom) this.bloom.strength = this.params.bloom * (0.85 + lv.bass * 0.35);
    // hotspots
    for (const h of this.hot) {
      const act = h.id === this.hover || h.id === this.cam.presetId;
      const pulse = 0.85 + Math.sin(t * 2.4 + h.box.position.x) * 0.15;
      h.spr.visible = this.toggles.markers && this.showMarkers !== false;
      h.spr.scale.setScalar((act ? 0.3 : 0.22) * pulse);
      h.mat.color.set(act ? COL.magenta : COL.cyan).multiplyScalar(act ? 2 : 1.3);
    }
  }

  /* ----- input ----- */
  pick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const v = new T.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(v, this.camera);
    const objs = this.hot.flatMap(h => (h.spr.visible ? [h.spr, h.box] : [h.box]));
    const hit = this.raycaster.intersectObjects(objs, false)[0];
    return hit ? hit.object.userData.pos : null;
  }
  bindEvents() {
    const cv = this.canvas;
    let down = null;
    this.h = {
      down: e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; },
      up: e => {
        if (!down) return;
        const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
        if (moved < 8 && dt < 600) { const id = this.pick(e.clientX, e.clientY); if (id) this.emit('pick', id); }
      },
      move: e => {
        if (e.pointerType !== 'mouse') return;
        const id = this.pick(e.clientX, e.clientY);
        if (id !== this.hover) { this.hover = id; cv.style.cursor = id ? 'pointer' : ''; this.emit('hover', id); }
      },
      resize: () => this.resize(),
      vis: () => { if (document.hidden) this.stop(); else this.start(); },
      lost: e => { e.preventDefault(); this.lost = true; this.stop(); this.emit('contextlost'); },
      restored: () => { this.lost = false; this.resize(); this.start(); this.emit('contextrestored'); }
    };
    cv.addEventListener('pointerdown', this.h.down);
    cv.addEventListener('pointerup', this.h.up);
    cv.addEventListener('pointermove', this.h.move);
    addEventListener('resize', this.h.resize);
    document.addEventListener('visibilitychange', this.h.vis);
    cv.addEventListener('webglcontextlost', this.h.lost);
    cv.addEventListener('webglcontextrestored', this.h.restored);
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.8 ? 64 : 50; // portrait phones: wider lens so the stage fits
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloom.resolution.set(w * this.q.bloomScale, h * this.q.bloomScale);
    const scale = h * 0.5 / Math.tan(T.MathUtils.degToRad(this.camera.fov / 2));
    this.haze.material.uniforms.uScale.value = scale; this.dust.material.uniforms.uScale.value = scale;
    if (this.reflector) this.reflector.getRenderTarget().setSize(Math.round(w * 0.5), Math.round(h * 0.5));
  }

  /* ----- loop ----- */
  frame(now) {
    if (!this.running) return;
    this.raf = requestAnimationFrame(n => this.frame(n));
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now;
    this.t += dt;
    this.updateAudio(dt, this.audio);
    this.updateCamera(dt);
    this.updateShow(dt);
    if (this.reflector) this.reflector.visible = this.toggles.reflector;
    this.deck.material = this.toggles.reflector && this.reflector ? this.mat.deck : this.mat.deckSolid;
    this.renderer.info.reset();
    if (this.toggles.bloom) this.composer.render(dt); else this.renderer.render(this.scene, this.camera);
    this.emit('frame', dt);
  }
  start() { if (this.running || this.lost || document.hidden) return; this.running = true; this.last = 0; this.raf = requestAnimationFrame(n => this.frame(n)); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }

  dispose() {
    this.stop();
    const cv = this.canvas, h = this.h;
    if (h) {
      cv.removeEventListener('pointerdown', h.down); cv.removeEventListener('pointerup', h.up); cv.removeEventListener('pointermove', h.move);
      removeEventListener('resize', h.resize); document.removeEventListener('visibilitychange', h.vis);
      cv.removeEventListener('webglcontextlost', h.lost); cv.removeEventListener('webglcontextrestored', h.restored);
    }
    this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    for (const d of this.disposables) { try { d.dispose(); } catch (e) { /* already gone */ } }
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.listeners = {};
  }
}

/* ---------- page wiring ---------- */
export function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}

const fmt = s => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

// Resolves with the stage API, or null when a fallback is shown. opts.onStart(api) is called whenever a
// stage comes up, including a later forced start from the reduced-motion fallback ("show 3D anyway").
export async function start(opts = {}) {
  const $ = id => document.getElementById(id);
  const body = document.body;
  const canvasHolder = $('s3d-canvas-wrap');
  const fallback = msgKey => {
    body.dataset.state = 'fallback';
    const msg = $('fb-msg'); if (msg && msg.dataset[msgKey]) msg.textContent = msg.dataset[msgKey];
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced && !opts.force) {
    fallback('reduced');
    const f = $('force3d'); if (f) { f.hidden = false; f.addEventListener('click', () => { f.hidden = true; start({ ...opts, force: true, reducedMotion: true }); }, { once: true }); }
    return null;
  }
  if (!webglOK()) { fallback('nowebgl'); return null; }

  body.dataset.state = 'loading';
  const bar = $('load-bar'), enter = $('enter');
  const setP = p => { if (bar) bar.style.transform = `scaleX(${p})`; };
  const audio = opts.audio || new StageAudio(opts.audioSrc || AUDIO_SRC);

  let stage;
  try {
    await Promise.race([document.fonts?.load('600 64px "Barlow Condensed"'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
    const canvas = document.createElement('canvas');
    canvas.className = 's3d-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvasHolder.replaceChildren(canvas);
    stage = new Stage(canvas, { tier: opts.tier, reducedMotion: opts.reducedMotion || reduced });
    stage.audio = audio;
    await stage.build(setP);
    stage.start();
  } catch (err) {
    console.error('3D stage failed', err);
    try { stage?.dispose(); } catch (e) { /* ignore */ }
    fallback('error');
    return null;
  }
  body.dataset.state = 'ready';
  const ui = wireUI(stage, audio, opts);
  if (enter) { enter.disabled = false; if (!opts.skipIntro) enter.focus({ preventScroll: true }); }
  if (opts.skipIntro) ui.enter(false);
  const api = { stage, audio, ui, StageAudio, PRESETS, MODES };
  opts.onStart?.(api);
  return api;
}

function wireUI(stage, audio, opts) {
  const $ = id => document.getElementById(id);
  const body = document.body;
  const enterBtn = $('enter'), playBtn = $('play'), seek = $('seek'), vol = $('vol'), time = $('time');
  const card = $('card'), cardName = $('card-name'), cardDesc = $('card-desc'), cardClose = $('card-close');
  const posNav = $('positions'), hint = $('hint'), status = $('status');
  const modeBtns = [...document.querySelectorAll('[data-mode]')];
  const posBtns = [...document.querySelectorAll('[data-pos]')];
  const L = k => body.dataset['l' + k[0].toUpperCase() + k.slice(1)] || '';
  let mode = 'listen';
  const ac = new AbortController(); const sig = { signal: ac.signal };

  const setMode = m => {
    mode = m;
    modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
    posNav.hidden = m !== 'stage';
    stage.showMarkers = m !== 'listen';
    hint.textContent = L('hint' + m[0].toUpperCase() + m.slice(1));
    if (m === 'listen') { closeCard(); stage.setAuto(true); }
    else { stage.setAuto(false); if (m === 'explore' && stage.cam.state !== 'tween') { stage.cam.state = 'free'; stage.controls.enabled = true; } }
  };
  const showCard = id => {
    const b = posBtns.find(x => x.dataset.pos === id);
    posBtns.forEach(x => x.setAttribute('aria-current', String(x.dataset.pos === id)));
    if (!b) return;
    cardName.textContent = b.querySelector('.pos-name').textContent;
    cardDesc.textContent = b.querySelector('.pos-desc').textContent;
    card.hidden = false;
  };
  const closeCard = () => { card.hidden = true; posBtns.forEach(x => x.setAttribute('aria-current', 'false')); };
  const goPos = id => { if (mode !== 'stage') setMode('stage'); stage.goTo(id); showCard(id); };

  const enter = (withAudio = true) => {
    body.dataset.state = 'live';
    $('ui').hidden = false;
    stage.cam.tourIdx = 0;
    setMode('listen'); // flies to the first tour shot (audience view), then the tour runs
    if (withAudio) audio.play();
    playBtn.focus({ preventScroll: true });
  };
  enterBtn?.addEventListener('click', () => enter(true), sig);

  // player
  playBtn.addEventListener('click', () => { if (audio.playing) audio.pause(); else audio.play(); }, sig);
  seek.addEventListener('input', () => { const d = audio.el.duration; if (isFinite(d)) audio.el.currentTime = (seek.value / 1000) * d; }, sig);
  vol.addEventListener('input', () => { audio.el.volume = vol.value / 100; }, sig);
  const renderPlayer = a => {
    const missing = a.ok === false;
    body.classList.toggle('s3d-noaudio', missing);
    playBtn.disabled = missing;
    playBtn.setAttribute('aria-pressed', String(a.playing));
    playBtn.setAttribute('aria-label', missing ? L('missing') : a.playing ? L('pause') : L('play'));
    const d = a.el.duration;
    time.textContent = missing ? L('missing') : `${fmt(a.el.currentTime)} / ${fmt(d)}`;
    if (isFinite(d) && d > 0 && document.activeElement !== seek) seek.value = String(Math.round((a.el.currentTime / d) * 1000));
    seek.disabled = missing || !isFinite(d);
  };
  audio.on(renderPlayer);

  modeBtns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode), sig));
  posBtns.forEach(b => b.addEventListener('click', () => goPos(b.dataset.pos), sig));
  cardClose.addEventListener('click', closeCard, sig);
  stage.on('pick', id => goPos(id));
  stage.on('userTookControl', () => { if (mode === 'listen') setMode('explore'); });
  stage.on('contextlost', () => { status.textContent = L('lost'); body.classList.add('s3d-lost'); });
  stage.on('contextrestored', () => { status.textContent = ''; body.classList.remove('s3d-lost'); });

  // YouTube promo in a dialog: pauses our audio, resumes on close
  const dlg = $('vdlg'), frameBox = $('vframe');
  let resume = false;
  $('video-btn').addEventListener('click', () => {
    resume = audio.playing; audio.pause();
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/CZxHxjbiefg?autoplay=1&playsinline=1&rel=0&modestbranding=1';
    f.title = L('videoTitle'); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
    frameBox.replaceChildren(f);
    dlg.showModal();
  }, sig);
  dlg.addEventListener('close', () => { frameBox.replaceChildren(); if (resume) audio.play(); }, sig);
  $('vdlg-close').addEventListener('click', () => dlg.close(), sig);

  // keyboard: ←/→ positions, space play/pause, Esc closes the card
  document.addEventListener('keydown', e => {
    if (body.dataset.state !== 'live' || dlg.open) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      if (tag === 'input') return;
      e.preventDefault(); goPos(stage.nextPreset(e.key === 'ArrowRight' ? 1 : -1));
    } else if (e.key === ' ' && tag !== 'button' && tag !== 'input' && tag !== 'a') {
      e.preventDefault(); playBtn.click();
    } else if (e.key === 'Escape' && !card.hidden) closeCard();
  }, sig);

  return { enter, setMode, goPos, destroy: () => ac.abort() };
}

export { StageAudio, PRESETS, MODES, AUDIO_SRC };
