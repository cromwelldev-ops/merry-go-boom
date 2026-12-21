/* Merry-Go-Boom: the 3D toy, sound and controls. Rules live in engine.js. */
{
const E = window.Engine, T = window.THREE, $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HEX = ['#ee3b32', '#ff8a1c', '#ffd730', '#2fb350', '#35c9e6', '#2b62ea', '#8c45d8', '#ff7fb8', '#fbf6ea', '#6b412f'];
const NAMES = ['Red', 'Orange', 'Yellow', 'Green', 'Sky blue', 'Blue', 'Violet', 'Pink', 'White', 'Brown'];
const INK = '#31204f', SUN = '#ffc42e', RED = '#e23a26', CREAM = '#fff1d2';
const H = E.BOARD / 2, OUT = E.OUT, PARK_Z = 16.35, BAY_Z = 20.7, BAY_X = [-6, 0, 6], ROW = 2.75;
const slotX = s => (s - 3) * 3.05;

/* ---------- saved progress ---------- */
const KEY = 'merry-go-boom-1';
let save = { stars: {}, mute: false, fast: false, at: 0, run: null };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const snap = () => ({ ...save, run: G && G.status === 'play' && G.launches ? { n: L.n, g: G } : null });
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(snap())); } catch (e) {} };

/* ---------- sound ---------- */
let ac, bus, lastShot = 0, run = 0;
function wake() { if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); bus = ac.createGain(); bus.gain.value = save.mute ? 0 : .8; bus.connect(c); c.connect(ac.destination); } catch (e) { ac = null; } }
function tone(f, d, { type = 'triangle', v = .14, to = f, at = 0 } = {}) { if (!ac || save.mute) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + .02); }
let hiss; function puff(d, v, f, at = 0) { if (!ac || save.mute) return; if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const a = hiss.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; b.type = 'bandpass'; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(bus); s.start(t); s.stop(t + d); }
const PENTA = [0, 2, 4, 7, 9], note = k => 262 * 2 ** ((PENTA[k % 5] + 12 * Math.floor(k / 5)) / 12);
const sfx = {
  hit() { const n = performance.now(); if (n - lastShot < 42) return; run = n - lastShot > 380 ? 0 : run + 1; lastShot = n; tone(note(Math.min(17, run >> 1)), .13, { v: .1 }); puff(.05, .12, 1900); },
  launch() { tone(150, .3, { to: 420, type: 'square', v: .05 }); puff(.16, .3, 500); },
  chain() { for (let i = 0; i < 5; i++) { tone(1500 + 260 * (i % 2), .07, { type: 'square', v: .035, at: i * .055 }); puff(.04, .16, 4200, i * .055); } },
  park(n) { tone(210, .2, { to: 95, v: .25 }); if (n >= 5) { tone(620, .13, { type: 'square', v: .06, at: .12 }); tone(620, .13, { type: 'square', v: .06, at: .32 }); } },
  empty() { tone(note(7), .1, { v: .12 }); tone(note(10), .2, { v: .12, at: .07 }); },
  no() { tone(170, .12, { type: 'square', v: .06 }); tone(130, .16, { type: 'square', v: .06, at: .1 }); },
  won() { [0, 2, 4, 5, 7, 9, 10, 12].forEach((k, i) => { tone(note(k), .45, { v: .16, at: i * .1 }); tone(note(k) / 2, .45, { type: 'sine', v: .12, at: i * .1 }); }); },
  lost() { [392, 330, 262, 165].forEach((f, i) => tone(f, .4, { type: 'sawtooth', v: .08, at: i * .19, to: f * .92 })); },
};

/* ---------- scene ---------- */
let R3;
try { R3 = new T.WebGLRenderer({ canvas: $('stage'), antialias: true }); } catch (e) { $('left').textContent = 'This game needs 3D graphics (WebGL), which this browser has turned off.'; throw e; }
let dpr = Math.min(devicePixelRatio || 1, 2); R3.setPixelRatio(dpr);
R3.shadowMap.enabled = true; R3.shadowMap.type = T.PCFSoftShadowMap;
const S = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 10, 260);
S.background = new T.Color(SUN);
S.add(new T.HemisphereLight('#ffffff', '#ffd9a0', 1.55));
const sun = new T.DirectionalLight('#fff4e2', 2.15); sun.position.set(-17, 40, 3); sun.target.position.set(0, 0, 5); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 5, far: 90 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; S.add(sun, sun.target);

const lam = (c, o = {}) => new T.MeshLambertMaterial({ color: c, ...o });
const add = (geo, mat, x = 0, y = 0, z = 0, cast = false) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = cast; S.add(m); return m; };
const flat = g => g.rotateX(-Math.PI / 2);
function rr(w, h, r, S2 = T.Shape) { const s = new S2(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, 1.5 * Math.PI); return s; }
const ring = (w, r, t, d) => { const s = rr(w + 2 * t, w + 2 * t, r + t); s.holes.push(rr(w, w, r, T.Path)); return flat(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .07, bevelThickness: .09, bevelSegments: 2, curveSegments: 14 })); };

add(flat(new T.PlaneGeometry(400, 400)), lam(SUN), 0, -.02, 0);
add(flat(new T.ShapeGeometry(rr(20.7, 20.7, .5))), lam(INK), 0, .02, 0);
{ const g = new T.CircleGeometry(.1, 8).rotateX(-Math.PI / 2), m = new T.InstancedMesh(g, lam('#4b3773'), 361), M = new T.Matrix4(); for (let i = 0; i < 361; i++) m.setMatrixAt(i, M.makeTranslation(i % 19 - 9, .04, Math.floor(i / 19) - 9)); S.add(m); }
add(ring(20.5, .4, .3, .42), lam(RED), 0, 0, 0, true);
add(ring(20 + 2 * (OUT + 1.2), OUT + 1.2, .42, .55), lam(RED), 0, 0, 0, true);

// where a point on the lap sits in the world; p in cells. Returns x, z and the inward heading.
function at(p, g, N) {
  const u = E.BOARD / N; p = Math.max(0, p); const side = Math.min(3, Math.floor(p / g.side)), q = p - side * g.side; let x, z, a = 0;
  if (q <= N) { x = -H + q * u; z = H + OUT; } else { a = Math.min(1, (q - N) / g.corner) * Math.PI / 2; x = H + OUT * Math.sin(a); z = H + OUT * Math.cos(a); }
  for (let i = 0; i < side; i++) [x, z] = [z, -x]; return { x, z, a: a + side * Math.PI / 2 };
}
// belt with moving chevrons
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const beltTex = tex(canvas(128, 128, (x, w) => { x.fillStyle = CREAM; x.fillRect(0, 0, w, w); x.strokeStyle = '#ecca8a'; x.lineWidth = 17; x.beginPath(); x.moveTo(26, 88); x.lineTo(64, 42); x.lineTo(102, 88); x.stroke(); }));
beltTex.wrapS = beltTex.wrapT = T.RepeatWrapping;
{ const g = E.geo(20), P = [], U = [], I = [], n = 960; for (let i = 0; i <= n; i++) { const q = at(Math.min(i / n * 4 * g.side, 4 * g.side - 1e-6), g, 20), ix = -Math.sin(q.a), iz = -Math.cos(q.a);
    P.push(q.x + ix * 1.2, .06, q.z + iz * 1.2, q.x - ix * 1.2, .06, q.z - iz * 1.2); U.push(0, i / n * 40, 1, i / n * 40); if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); b.setIndex(I); b.computeVertexNormals(); add(b, lam('#fff', { map: beltTex, side: T.DoubleSide })); }

// fairground bulbs on the outer rail
const BULBS = 72, bulbs = new T.InstancedMesh(new T.SphereGeometry(.2, 10, 8), new T.MeshBasicMaterial(), BULBS);
{ const M = new T.Matrix4(), w = OUT + 1.41, c = Math.PI / 2 * w, tot = 4 * (20 + c); for (let i = 0; i < BULBS; i++) { let d = i / BULBS * tot, s = Math.floor(d / (20 + c)); d -= s * (20 + c); let x, z; if (d < 20) { x = -H + d; z = H + w; } else { const a = (d - 20) / w; x = H + w * Math.sin(a); z = H + w * Math.cos(a); } while (s--) [x, z] = [z, -x]; bulbs.setMatrixAt(i, M.makeTranslation(x, .72, z)); bulbs.setColorAt(i, new T.Color('#fff')); } S.add(bulbs); }

// parking tray and launch bays
add(flat(new T.ShapeGeometry(rr(22.4, 3.3, 1.6))), lam(INK), 0, .03, PARK_Z);
const slotMats = []; for (let s = 0; s < 7; s++) { const m = lam('#4b3773'); slotMats.push(m); add(flat(new T.CircleGeometry(1.28, 36)), m, slotX(s), .05, PARK_Z); }
BAY_X.forEach(x => { add(flat(new T.ShapeGeometry(rr(3.3, 40, 1.6))), lam('#f0a91a'), x, .01, BAY_Z - 1.75 + 20);
  add(new T.TorusGeometry(1.5, .2, 10, 40).rotateX(-Math.PI / 2), lam(RED), x, .16, BAY_Z, true); add(flat(new T.CircleGeometry(1.45, 36)), lam(CREAM), x, .05, BAY_Z); });

/* ---------- block and cannon materials: every colour also has its own stamp ---------- */
const shade = (hex, k) => { const c = new T.Color(hex), h = {}; c.getHSL(h, T.SRGBColorSpace); return '#' + new T.Color().setHSL(h.h, h.s, Math.max(0, Math.min(1, h.l + k)), T.SRGBColorSpace).getHexString(); };
const STAMPS = [
  x => { x.beginPath(); x.arc(32, 32, 13, 0, 7); x.fill(); }, x => { x.lineWidth = 9; x.beginPath(); x.moveTo(14, 50); x.lineTo(50, 14); x.stroke(); },
  x => { x.fillRect(27, 13, 10, 38); x.fillRect(13, 27, 38, 10); }, x => { x.lineWidth = 9; x.beginPath(); x.moveTo(14, 42); x.lineTo(32, 22); x.lineTo(50, 42); x.stroke(); },
  x => { x.lineWidth = 7; for (const y of [24, 41]) { x.beginPath(); x.moveTo(11, y); x.bezierCurveTo(22, y - 13, 42, y + 13, 53, y); x.stroke(); } }, x => { x.lineWidth = 8; x.beginPath(); x.arc(32, 32, 14, 0, 7); x.stroke(); },
  x => { x.beginPath(); x.moveTo(32, 11); x.lineTo(53, 32); x.lineTo(32, 53); x.lineTo(11, 32); x.fill(); }, x => { x.beginPath(); x.moveTo(32, 50); x.bezierCurveTo(4, 30, 18, 10, 32, 24); x.bezierCurveTo(46, 10, 60, 30, 32, 50); x.fill(); },
  x => { for (const a of [21, 43]) for (const b of [21, 43]) { x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); } }, x => { x.lineWidth = 8; x.beginPath(); x.moveTo(17, 17); x.lineTo(47, 47); x.moveTo(47, 17); x.lineTo(17, 47); x.stroke(); } ];
const face = k => tex(canvas(64, 64, x => { x.fillStyle = HEX[k]; x.fillRect(0, 0, 64, 64); x.fillStyle = x.strokeStyle = shade(HEX[k], k === 8 ? -.13 : k === 9 ? .13 : -.105); x.lineCap = x.lineJoin = 'round'; STAMPS[k](x); }));
const faces = HEX.map((h, k) => { const t = face(k); t.wrapS = t.wrapT = T.RepeatWrapping; return t; });
const blockMat = faces.map(t => lam('#fff', { map: t })), bodyMat = faces.map(t => new T.MeshPhongMaterial({ map: t, shininess: 70, specular: '#555' }));
const mysteryMat = new T.MeshPhongMaterial({ color: '#8d7f9c', shininess: 30, specular: '#333' });

// one chamfered block, unit size, 18 triangles
const blockGeo = (() => { const P = [], U = [], q = (a, b, c, d, t) => { P.push(...a, ...b, ...c, ...a, ...c, ...d); const s = t ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[.03, .03], [.03, .03], [.03, .03], [.03, .03]]; U.push(...s[0], ...s[1], ...s[2], ...s[0], ...s[2], ...s[3]); };
  const b = .47, t = .37, h = .74, k = .86; const A = [[-b, b], [b, b], [b, -b], [-b, -b]], C = [[-t, t], [t, t], [t, -t], [-t, -t]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q([A[i][0], 0, A[i][1]], [A[j][0], 0, A[j][1]], [A[j][0], h, A[j][1]], [A[i][0], h, A[i][1]]); q([A[i][0], h, A[i][1]], [A[j][0], h, A[j][1]], [C[j][0], k, C[j][1]], [C[i][0], k, C[i][1]]); }
  q([C[0][0], k, C[0][1]], [C[1][0], k, C[1][1]], [C[2][0], k, C[2][1]], [C[3][0], k, C[3][1]], 1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g; })();

function merge(list) { const P = [], Nn = [], C = [], U = []; for (const [g0, col] of list) { const g = g0.index ? g0.toNonIndexed() : g0, c = new T.Color(col); P.push(...g.attributes.position.array); Nn.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return g; }
// the cannon faces -z; the dome takes the colour, the trim is shared
const domeGeo = (() => { const g = new T.LatheGeometry([[1.12, .3], [1.18, .5], [1.14, .8], [.98, 1.1], [.7, 1.34], [.35, 1.46], [0, 1.5]].map(p => new T.Vector2(...p)), 32), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 10, uv.getY(i) * 2.6); return g; })();
const muzzleGeo = new T.CylinderGeometry(.42, .5, .34, 20).rotateX(-Math.PI / 2).translate(0, .82, -1.72);
{ const uv = muzzleGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, .03, .03); }
const tintGeo = merge([[domeGeo, '#fff'], [muzzleGeo, '#fff']]);
const ball = (r, x, y, z) => new T.SphereGeometry(r, 14, 10).translate(x, y, z);
const trimGeo = merge([[new T.CylinderGeometry(1.08, 1.2, .34, 32).translate(0, .2, 0), INK], [new T.CylinderGeometry(.33, .4, .95, 18).rotateX(-Math.PI / 2).translate(0, .82, -1.2), INK], [new T.CylinderGeometry(.27, .27, .02, 18).rotateX(-Math.PI / 2).translate(0, .82, -1.9), '#120a22'],
  [ball(.32, -.5, 1.42, -.62), '#ffffff'], [ball(.32, .5, 1.42, -.62), '#ffffff'], [ball(.17, -.46, 1.6, -.74), '#1a1030'], [ball(.17, .46, 1.6, -.74), '#1a1030']]);
const trimMat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: '#444' });
const numCache = {};
const numTex = s => numCache[s] || (numCache[s] = tex(canvas(128, 128, x => { x.font = '84px "Lilita One","Arial Black",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 20; x.strokeStyle = '#24163d'; x.fillStyle = '#fff'; x.strokeText(s, 64, 68); x.fillText(s, 64, 68); })));

/* ---------- particles, shots, chains ---------- */
const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), V1 = new T.Vector3(), V2 = new T.Vector3(), EU = new T.Euler(), COL = HEX.map(h => new T.Color(h)), UP = new T.Vector3(0, 0, 1);
const pool = (geo, mat, n, cast) => { const m = new T.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = !!cast; m.setColorAt(0, COL[0]); S.add(m); return m; };
const bitMesh = pool(new T.BoxGeometry(1, 1, 1), lam('#fff'), 1100, false), shotMesh = pool(new T.SphereGeometry(.2, 10, 8), new T.MeshBasicMaterial(), 160, false), linkMesh = pool(new T.TorusGeometry(.25, .085, 6, 12), new T.MeshPhongMaterial({ color: '#e6e1ee', shininess: 90 }), 170, true);
let bits = [], shots = [];
const abs = Math.abs, rnd = (a, b) => a + Math.random() * (b - a);
function burst(x, y, z, col, n, pow, size) { for (let i = 0; i < n && bits.length < 1100; i++) { const a = Math.random() * 6.3, s = Math.random() * pow; bits.push({ x, y, z, vx: Math.cos(a) * s, vy: rnd(.7, 1.7) * pow, vz: Math.sin(a) * s, r: Math.random() * 6, w: rnd(-12, 12), s: size * rnd(.6, 1.2), t: 0, d: rnd(.45, .8), col }); } }

/* ---------- level state ---------- */
let L, G, u, blocks = [], where, off, vel, lift, live, awake = new Set(), intro = 0, views = new Map(), dying = [], paused = false, over = 0, lit = null, shake = 0, finale = false, vh = false;
const cellX = i => (i % G.N + .5) * u - H, cellZ = i => (Math.floor(i / G.N) + .5) * u - H;
function setBlock(i) { const w = where[i]; if (!w) return; const s = live[i] ? u : 0; M4.makeScale(s, s, s).setPosition(cellX(i), .05 + off[i], cellZ(i)); w.m.setMatrixAt(w.k, M4); w.m.instanceMatrix.needsUpdate = true; }

function load(n, restored) {
  L = E.make(n); G = restored ? E.Game.restore(restored) : new E.Game(L); if (G.peeks === undefined) G.peeks = 3;
  u = E.BOARD / G.N; save.at = n; over = 0; finale = false; lit = null; shots = []; bits = []; dying.forEach(v => S.remove(v.o)); dying = [];
  views.forEach(v => S.remove(v.o)); views.clear(); blocks.forEach(m => { S.remove(m); m.dispose(); }); blocks = []; awake.clear();
  const n2 = G.N * G.N; where = Array(n2); off = new Float32Array(n2); vel = new Float32Array(n2); lift = new Float32Array(n2); live = new Uint8Array(n2);
  const by = {}; G.cells.forEach((c, i) => { if (c >= 0) { (by[c] = by[c] || []).push(i); live[i] = 1; } });
  for (const c in by) { const m = new T.InstancedMesh(blockGeo, blockMat[c], by[c].length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; by[c].forEach((i, k) => where[i] = { m, k }); S.add(m); blocks.push(m); }
  intro = calm ? 9 : 0; G.cells.forEach((c, i) => { off[i] = intro ? 0 : 40; setBlock(i); });
  $('lvl').textContent = `${n + 1}. ${L.name}`; $('end').classList.remove('on'); hud(); store();
  if (!restored && n === 0 && !save.stars[0]) toast('Tap a cannon to send it round the track', 5);
}
const finish = () => { for (let i = 0; i < off.length; i++) if (where[i]) { off[i] = 0; setBlock(i); } };

/* ---------- cannon views ---------- */
function view(c) { let v = views.get(c.id); if (v) return v;
  const o = new T.Group(), body = new T.Group(), tint = new T.Mesh(tintGeo, mysteryMat), trim = new T.Mesh(trimGeo, trimMat), num = new T.Sprite(new T.SpriteMaterial({ depthTest: false, transparent: true }));
  tint.castShadow = trim.castShadow = true; num.scale.set(2.05, 2.05, 1); num.position.set(0, 1.45, .42); num.renderOrder = 5; body.add(tint, trim); o.add(body, num); S.add(o);
  v = { o, body, tint, num, x: 0, y: 0, z: 0, a: 0, s: 1, kick: 0, pop: 0, label: '', fresh: true, mode: '' }; views.set(c.id, v); return v; }
function dress(v, c, seen) { const s = seen ? String(c.ammo) : '?'; if (v.label !== s) { v.label = s; v.num.material.map = numTex(s); v.num.material.needsUpdate = true; }
  const m = seen ? bodyMat[c.col] : mysteryMat; if (v.tint.material !== m) { if (!v.fresh) v.pop = 1; v.tint.material = m; } }
const HOP = .42;
function place(dt) {
  const seenIds = new Set(), ease = 1 - Math.exp(-dt * 13), behind = vh ? 2 : 1;
  const go = (v, x, z, a, s) => { if (v.fresh) { v.x = x; v.z = z; v.a = a; v.s = s; v.fresh = false; } v.x += (x - v.x) * ease; v.z += (z - v.z) * ease; v.a += (a - v.a) * ease; v.s += (s - v.s) * ease; };
  G.queues.forEach((q, b) => q.slice(0, behind + 2).forEach((c, i) => { const v = view(c); seenIds.add(c.id); dress(v, c, i === 0 || c.seen); v.mode = 'q'; go(v, BAY_X[b], BAY_Z + i * ROW, 0, i ? .8 : 1.06); v.y += ((i ? 0 : .1) - v.y) * ease; }));
  G.parked.forEach((c, s) => { if (!c) return; const v = view(c); seenIds.add(c.id); dress(v, c, true); if (v.mode === 't') { v.mode = 'h'; v.h = 0; v.fx = v.x; v.fz = v.z; v.fa = v.a; }
    if (v.mode === 'h') { v.h = Math.min(1, v.h + dt / .4); const k = v.h; v.x = v.fx + (slotX(s) - v.fx) * k; v.z = v.fz + (PARK_Z - v.fz) * k; v.y = Math.sin(k * Math.PI) * 4; v.a = v.fa * (1 - k) + 2 * Math.PI * k; v.s += (.93 - v.s) * ease; if (k === 1) { v.mode = 'p'; v.a = 0; v.pop = .6; } }
    else { v.mode = 'p'; v.y = 0; go(v, slotX(s), PARK_Z, 0, .93); } });
  G.track.forEach(c => { const v = view(c); seenIds.add(c.id); dress(v, c, true); if (v.fresh) { v.x = BAY_X[1]; v.z = BAY_Z; v.fresh = false; } if (v.mode !== 't') { v.mode = 't'; v.fx = v.x; v.fz = v.z; v.fy = v.y; }
    const k = 1 + c.pos / (G.speed * HOP), p = at(c.pos, G.g, G.N); v.s += (.92 - v.s) * ease;
    if (k < 1) { const e = Math.max(0, k); v.x = v.fx + (p.x - v.fx) * e; v.z = v.fz + (p.z - v.fz) * e; v.y = Math.sin(e * Math.PI) * 6; v.a = 0; } else { v.x = p.x; v.z = p.z; v.y = .06; v.a = p.a; } });
  views.forEach((v, id) => { if (!seenIds.has(id)) { views.delete(id); if (v.gone) { dying.push(v); v.t = 0; } else S.remove(v.o); return; }
    v.kick *= Math.exp(-dt * 16); v.pop *= Math.exp(-dt * 7); const s = v.s * (1 + .22 * v.pop); v.o.position.set(v.x, v.y, v.z); v.o.scale.set(s * (1 + .07 * v.kick), s * (1 - .1 * v.kick), s * (1 + .07 * v.kick)); v.body.rotation.y = v.a; v.body.position.set(Math.sin(v.a) * .32 * v.kick, 0, Math.cos(v.a) * .32 * v.kick); });
  dying = dying.filter(v => { v.t += dt * 3.2; if (v.t >= 1) { S.remove(v.o); return false; } v.o.position.y = v.y + v.t * 3; v.o.scale.setScalar(v.s * (1 - v.t * v.t)); v.body.rotation.y += dt * 14; v.num.visible = false; return true; });
}
function chains() { let n = 0; const draw = (a, b, dx = 0) => { V1.set(a.x + dx, a.y + .75 + abs(dx) * .5, a.z); V2.set(b.x + dx, b.y + .75 + abs(dx) * .5, b.z); const d = V1.distanceTo(V2), k = Math.min(56, Math.max(3, Math.round(d / .4))); const yaw = Math.atan2(-(b.z - a.z), b.x - a.x);
    for (let i = 1; i < k && n < 170; i++) { const t = i / k; EU.set(i % 2 ? Math.PI / 2 : 0, yaw, 0, 'YXZ'); Q4.setFromEuler(EU); M4.compose(new T.Vector3().lerpVectors(V1, V2, t).add(new T.Vector3(dx * .35 * Math.sin(t * Math.PI), dx ? 0 : -Math.sin(t * Math.PI) * .35, 0)), Q4, new T.Vector3(1.15, .9, 1)); linkMesh.setMatrixAt(n, M4); linkMesh.setColorAt(n++, COL[8]); } };
  for (const c of G.track) if (c.mate !== undefined && c.mate !== null && c.id < c.mate) { const m = G.track.find(t => t.id === c.mate); if (m) draw(views.get(c.id), views.get(m.id)); }
  for (const q of G.queues) if (q[0] && q[0].link && q[0].known && q[1]) { const a = views.get(q[0].id), b = views.get(q[1].id); if (a && b) { draw(a, b, 1.15); draw(a, b, -1.15); } }
  linkMesh.count = n; linkMesh.instanceMatrix.needsUpdate = true; }

/* ---------- blocks: ripples, highlight, hits ---------- */
function hit(i, col) { live[i] = 0; setBlock(i); const x = cellX(i), z = cellZ(i); burst(x, u * .7, z, col, calm ? 2 : 5, 5.2, u * .42); sfx.hit(); if (calm) return; const N = G.N, r = Math.floor(i / N), c = i % N;
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const y = r + a, w = c + b, d = Math.hypot(a, b); if (y < 0 || w < 0 || y >= N || w >= N || d > 2.3 || !d) continue; const j = y * N + w; if (live[j]) { vel[j] += 3.4 * u / d; awake.add(j); } } }
function blocksTick(dt) {
  if (intro < 2) { intro += dt; const N = G.N; for (let i = 0; i < off.length; i++) if (live[i]) { const t = (intro - Math.hypot(i % N - N / 2, Math.floor(i / N) - N / 2) / N * .95) / .5; const k = Math.max(0, Math.min(1, t)); off[i] = t <= 0 ? 60 : (1 - k) ** 2 * 16 + Math.sin(k * Math.PI * 2) * .35 * (1 - k); setBlock(i); } if (intro >= 2 || intro > 1.35) { intro = 9; finish(); } return; }
  for (const i of awake) { vel[i] += ((lift[i] - off[i]) * 320 - vel[i] * 15) * dt; off[i] += vel[i] * dt; if (Math.abs(vel[i]) < .01 && Math.abs(lift[i] - off[i]) < .003) { off[i] = lift[i]; vel[i] = 0; awake.delete(i); } setBlock(i); }
}
function glow(col) { if (lit === col) return; lit = col; const on = col === null ? new Set() : E.exposed(G.cells, G.N, col); for (let i = 0; i < lift.length; i++) { const v = on.has(i) ? .75 : 0; if (lift[i] !== v) { lift[i] = v; awake.add(i); } } }

/* ---------- controls ---------- */
let toastT = 0; const toast = (s, d = 2.6) => { $('toast').textContent = s; $('toast').classList.add('on'); toastT = d; };
function act(kind, k) { wake(); if (paused || over) return; glow(null); const r = kind === 'bay' ? G.launch(k) : G.relaunch(k);
  if (!r.ok) { if (r.why === 'full') { sfx.no(); toast('The track is full. Four cannons at a time.'); } if (r.why === 'chain') { sfx.chain(); toast('This one is chained. It needs two free places on the track.'); } hud(); return; }
  sfx.launch(); if (r.out.length > 1) { sfx.chain(); toast(`Chained! ${NAMES[r.out[1].col]} comes along too`); } else if ($('toast').textContent.startsWith('Tap a')) toastT = 0; hud(); store(); }
const taps = []; function tap(kind, k, pos, w) { const b = document.createElement('button'); b.className = 'tap'; b.id = kind + k; let held = 0, skip = false; const get = () => kind === 'bay' ? G.queues[k][0] : G.parked[k], show = () => { const c = get(); if (c) glow(c.col); };
  b.onpointerenter = e => { if (e.pointerType === 'mouse') show(); }; b.onpointerdown = e => { skip = false; if (e.pointerType !== 'mouse') held = setTimeout(() => { skip = true; show(); }, 330); }; b.onpointerup = b.onpointercancel = () => clearTimeout(held); b.onpointerleave = () => { clearTimeout(held); glow(null); }; b.oncontextmenu = e => e.preventDefault();
  b.onclick = () => { if (skip) { skip = false; glow(null); return; } act(kind, k); }; $('taps').append(b); taps.push({ b, kind, k, pos, w, get }); }
BAY_X.forEach((x, k) => tap('bay', k, [x, .8, BAY_Z], 4)); for (let s = 0; s < 7; s++) tap('slot', s, [slotX(s), .8, PARK_Z], 3);
const more = BAY_X.map(() => { const d = document.createElement('div'); d.className = 'more'; $('taps').append(d); return d; });
function hud() { const pct = Math.floor((1 - G.left / G.total) * 100); $('fill').style.width = pct + '%'; $('left').textContent = `${G.left.toLocaleString()} blocks to go`; [...$('pips').children].forEach((p, i) => p.classList.toggle('on', i < G.track.length));
  $('peek').lastElementChild.textContent = G.peeks; $('peek').disabled = !G.peeks || !G.queued(); $('peek').setAttribute('aria-label', `Peek behind the front cannons, ${G.peeks} left`);
  for (const t of taps) { const c = t.get(); t.b.disabled = !c; t.b.setAttribute('aria-label', c ? `${NAMES[c.col]} cannon, ${c.ammo} shots, ${t.kind === 'bay' ? 'bay' : 'parking spot'} ${t.k + 1}` : `Empty ${t.kind === 'bay' ? 'bay' : 'parking spot'} ${t.k + 1}`); }
  const n = G.parkedCount(); slotMats.forEach((m, s) => m.color.set(n >= 5 && !G.parked[s] ? '#e23a26' : '#4b3773')); G.queues.forEach((q, b) => more[b].textContent = q.length > 1 ? `${q.length - 1} more` : q.length ? 'Last one' : 'Empty'); }
$('peek').onclick = () => { wake(); if (paused || over || !G.peeks) return; G.peeks--; G.queues.forEach(q => { if (q[0]) q[0].known = true; if (q[1]) q[1].seen = true; }); tone(700, .25, { to: 1300, v: .1 }); const tied = ['left', 'middle', 'right'].filter((_, b) => G.queues[b][0] && G.queues[b][0].link); toast(tied.length ? `Chained: ${tied.join(' and ')}` : 'No chains on these three'); hud(); store(); };
const speedUi = () => { $('bFast').lastElementChild.textContent = save.fast ? 'Speed 2×' : 'Speed 1×'; $('bFast').setAttribute('aria-pressed', save.fast); $('fastIcon').style.fill = save.fast ? 'currentColor' : 'none'; $('bMute').lastElementChild.textContent = save.mute ? 'Sound off' : 'Sound on'; $('bMute').setAttribute('aria-pressed', !save.mute); $('waves').style.display = save.mute ? 'none' : ''; };
$('bFast').onclick = () => { save.fast = !save.fast; speedUi(); store(); }; $('bMute').onclick = () => { save.mute = !save.mute; wake(); if (bus) bus.gain.value = save.mute ? 0 : .8; speedUi(); store(); };
$('bAgain').onclick = () => { wake(); load(L.n); };
const starSvg = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z"/></svg>`;
function ended() { const won = G.status === 'won', st = G.worst <= 2 ? 3 : G.worst <= 4 ? 2 : 1, m = Math.floor(G.time / 60), s = String(Math.floor(G.time % 60)).padStart(2, '0');
  $('endT').textContent = won ? 'Picture cleared' : 'Parking is full'; $('stars').innerHTML = won ? [0, 1, 2].map(i => starSvg(i < st)).join('') : ''; $('stars').setAttribute('aria-label', won ? `${st} of 3 stars` : '');
  $('endP').textContent = won ? `${G.total.toLocaleString()} blocks in ${m}:${s}. ${st === 3 ? 'You never had more than two cannons parked.' : `You had ${G.worst} cannons parked at worst. Keep it to ${st === 2 ? 2 : 4} for ${st + 1} stars.`}` : `All seven spots are taken with ${G.left.toLocaleString()} blocks to go. Send parked cannons round again as soon as their colour shows.`;
  $('endGo').textContent = won ? 'Next picture' : 'Try again'; $('endAlt').textContent = won ? 'Play again' : 'Choose a level'; $('endGo').onclick = () => load(won ? L.n + 1 : L.n); $('endAlt').onclick = () => won ? load(L.n) : levels();
  $('end').classList.add('on'); $('endGo').focus({ preventScroll: true }); }
const thumbs = {}; function levels() { $('end').classList.remove('on'); paused = true; const top = Math.max(E.PICS.length, L.n, ...Object.keys(save.stars).map(k => +k + 1)); $('grid').replaceChildren(...Array.from({ length: top + 1 }, (_, n) => { const b = document.createElement('button'), pic = n < E.PICS.length ? E.PICS[n] : E.kaleido(n), c = thumbs[n] = thumbs[n] || canvas(pic.N, pic.N, x => E.paint(pic).forEach((k, i) => { x.fillStyle = HEX[k]; x.fillRect(i % pic.N, Math.floor(i / pic.N), 1, 1); })), s = document.createElement('small');
    const st = save.stars[n]; s.textContent = st ? `${st} of 3 stars` : 'Not cleared yet'; b.append(c, `${n + 1}. ${pic.name}`, s); b.setAttribute('aria-current', n === L.n); b.onclick = () => { wake(); $('levels').classList.remove('on'); paused = false; load(n); }; return b; })); $('levels').classList.add('on'); $('levX').focus({ preventScroll: true }); }
const closeLevels = () => { $('levels').classList.remove('on'); paused = false; if (over && G.status !== 'play') ended(); };
$('bLevels').onclick = levels; $('levX').onclick = closeLevels;
addEventListener('keydown', e => { if (e.key === 'Escape' && $('levels').classList.contains('on')) return closeLevels(); if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.veil.on')) return; const k = e.key.toLowerCase(), s = 'asdfghj'.indexOf(k); if ('123'.includes(k)) act('bay', k - 1); else if (s >= 0) act('slot', s); else if (k === 'p') $('peek').click(); });

/* ---------- camera ---------- */
function fit() { const w = innerWidth, h = innerHeight; vh = w / h < 1.1; R3.setSize(w, h, false); cam.aspect = w / h; const bot = BAY_Z + (vh ? 3.9 : 1.55) * ROW, X = OUT + H + 1.9, pts = []; for (const x of [-X, X]) pts.push([x, .5, -X], [x, .5, X]); pts.push([-8, 0, bot], [8, 0, bot], [-12.6, 0, BAY_Z], [12.6, 0, BAY_Z]);
  const el = (vh ? 73 : 63) * Math.PI / 180, dir = new T.Vector3(0, Math.sin(el), Math.cos(el)), up = new T.Vector3(0, Math.cos(el), -Math.sin(el)), tgt = new T.Vector3(0, 0, 6); let d = 90; const topI = vh ? 78 : 14, side = vh ? 4 : 14, lowI = vh ? 14 : 8;
  const box = { t: 1 - 2 * topI / h, b: -1 + 2 * lowI / h, w: 1 - 2 * side / w };
  for (let i = 0; i < 40; i++) { cam.position.copy(tgt).addScaledVector(dir, d); cam.lookAt(tgt); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); let x = 0, t = -9, b = 9; for (const p of pts) { V1.set(...p).project(cam); x = Math.max(x, Math.abs(V1.x)); t = Math.max(t, V1.y); b = Math.min(b, V1.y); }
    d *= 1 + .7 * (Math.max(x / box.w, (t - b) / (box.t - box.b)) - 1); tgt.addScaledVector(up, ((t + b) / 2 - (box.t + box.b) / 2) * d * Math.tan(cam.fov * Math.PI / 360) * .8); }
  cam.position.copy(tgt).addScaledVector(dir, d); cam.lookAt(tgt); cam.updateMatrixWorld(); base.copy(cam.position);
  const px = (x, y, z) => { V1.set(x, y, z).project(cam); return [(V1.x + 1) / 2 * w, (1 - V1.y) / 2 * h]; }, put = (e, p) => { e.style.left = p[0] + 'px'; e.style.top = p[1] + 'px'; };
  const unit = px(1, 0, PARK_Z)[0] - px(0, 0, PARK_Z)[0]; for (const t of taps) { put(t.b, px(...t.pos)); t.b.style.width = Math.max(t.w * unit, 40) + 'px'; t.b.style.height = Math.max(t.w * unit, 44) + 'px'; }
  more.forEach((m, b) => put(m, vh ? px(BAY_X[b], 0, BAY_Z + 3 * ROW + 2.1) : px(BAY_X[b] + 2.75, 0, BAY_Z + ROW + .1))); put($('peek'), px(11.2, 0, BAY_Z + .3)); put($('cap'), px(-11.2, 0, BAY_Z + .3)); $('toast').style.top = (vh ? Math.max(98, px(0, 0, -H - OUT)[1] - 62) : Math.max(34, px(0, 0, -H - OUT)[1])) + 'px'; }
const base = new T.Vector3(); addEventListener('resize', () => fit());

/* ---------- main loop ---------- */
const evs = []; let last = 0, clock = 0, slow = 0, frames = 0; const bc = new T.Color(), bA = new T.Color('#fff8d8'), bB = new T.Color('#ff9d1f'), bR = new T.Color('#ffffff'), bD = new T.Color('#4a0d06');
function events() { for (const e of evs) { const v = e.c && views.get(e.c.id);
    if (e.t === 'shot') { if (!v) continue; const p = at(e.c.pos, G.g, G.N); v.kick = 1; const x = p.x - Math.sin(p.a) * 1.7, z = p.z - Math.cos(p.a) * 1.7, tx = cellX(e.i), tz = cellZ(e.i); shots.push({ x, z, tx, tz, i: e.i, col: e.c.col, t: 0, d: Math.max(.05, Math.hypot(tx - x, tz - z) / 95) }); }
    else if (e.t === 'empty') { if (v) { v.gone = true; v.kick = 0; } sfx.empty(); burst(v ? v.x : 0, 1.2, v ? v.z : 0, e.c.col, calm ? 4 : 16, 8, .32); store(); }
    else if (e.t === 'park') { sfx.park(e.n); if (e.n === 1 && !save.told) { save.told = true; toast('Shots left over, so it parks. Tap it to send it round again. Fill all seven spots and you lose.', 6); } if (e.n === 5) toast('Two spots left'); if (e.n === 6) toast('One spot left. The next one to park ends the game.'); if (!calm) shake = Math.max(shake, .12); store(); }
    else if (e.t === 'won') { over = .001; save.stars[L.n] = Math.max(save.stars[L.n] || 0, G.worst <= 2 ? 3 : G.worst <= 4 ? 2 : 1); setTimeout(sfx.won, 250); store(); }
    else if (e.t === 'lost') { over = .001; sfx.lost(); if (!calm) shake = .7; store(); } }
  if (evs.length) { hud(); evs.length = 0; } }
function tick(dt) {
  clock += dt; const rate = (save.fast ? 2 : 1) * (finale ? 1.5 : 1);
  if (!paused && !over) { if (intro > .9) G.advance(dt * rate, evs); events();
    if (!over && G.canFinish()) { if (!finale) { finale = true; if (G.parkedCount()) toast('Grand finale'); } G.parked.forEach((c, s) => { if (c && G.room() && E.reach(G.cells, G.N, c.col, 1)) { G.relaunch(s); hud(); } }); } }
  if (over) { const was = over; over += dt; if (G.status === 'won' && !calm && was < 1.6) for (let i = 0; i < 9; i++) { const a = Math.random() * 6.3; burst(Math.cos(a) * rnd(2, 12), 1, Math.sin(a) * rnd(2, 12), Math.floor(Math.random() * 9), 1, 15, .5); } if (was < 1.7 && over >= 1.7 && !paused) ended(); }
  place(dt); chains(); blocksTick(Math.min(dt, .025));
  shots = shots.filter(s => { s.t += dt * Math.max(1, rate) / s.d; if (s.t >= 1) { hit(s.i, s.col); return false; } return true; });
  shotMesh.count = Math.min(160, shots.length); shots.slice(0, 160).forEach((s, i) => { V1.set(s.x + (s.tx - s.x) * s.t, .8, s.z + (s.tz - s.z) * s.t); V2.set(s.tx - s.x, 0, s.tz - s.z).normalize(); Q4.setFromUnitVectors(UP, V2); M4.compose(V1, Q4, V2.set(1, 1, 4.5)); shotMesh.setMatrixAt(i, M4); shotMesh.setColorAt(i, COL[s.col]); }); shotMesh.instanceMatrix.needsUpdate = true; shotMesh.instanceColor.needsUpdate = true;
  bits = bits.filter(b => { b.t += dt; b.vy -= 30 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < .1 && b.vy < 0) { b.y = .1; b.vy *= -.4; } return b.t < b.d * (over ? 2 : 1); });
  bitMesh.count = bits.length; bits.forEach((b, i) => { const s = b.s * (1 - (b.t / (b.d * (over ? 2 : 1))) ** 3); EU.set(b.r + b.w * b.t, b.r * 2, b.w * b.t); M4.compose(V1.set(b.x, b.y, b.z), Q4.setFromEuler(EU), V2.set(s, s, s)); bitMesh.setMatrixAt(i, M4); bitMesh.setColorAt(i, COL[b.col]); }); bitMesh.instanceMatrix.needsUpdate = true; bitMesh.instanceColor.needsUpdate = true;
  const parked = G.parkedCount(), bad = parked >= 5 || G.status === 'lost', step = calm ? 0 : Math.floor(clock * (G.status === 'won' ? 14 : bad ? 7 : 5)); for (let i = 0; i < BULBS; i++) { const on = (i - step) % 3 === 0 || (G.status === 'won' && (i + step) % 2 === 0); bulbs.setColorAt(i, bc.copy(bad ? (on ? bR : bD) : on ? bA : bB)); } bulbs.instanceColor.needsUpdate = true;
  if (!calm && !paused) beltTex.offset.y -= dt * rate * .55;
  shake *= Math.exp(-dt * 6); cam.position.set(base.x + (Math.random() - .5) * shake, base.y, base.z + (Math.random() - .5) * shake);
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on'); else if (toastT <= 0) $('toast').classList.remove('on');
}
function loop(t) { requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; tick(Math.min(.05, Math.max(0, raw)));
  R3.render(S, cam); if (raw < .2) { frames++; slow += raw; if (frames === 90) { if (slow / 90 > .026 && document.visibilityState === 'visible') { if (dpr > 1) { dpr = Math.max(1, dpr - .5); R3.setPixelRatio(dpr); fit(); } else if (sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map && sun.shadow.map.dispose(); sun.shadow.map = null; } } frames = slow = 0; } } }

/* ---------- start ---------- */
addEventListener('pagehide', store); document.addEventListener('visibilitychange', () => { if (document.hidden) store(); });
async function start(d) { if (d && d.stars) save = { ...save, ...d }; try { await Promise.race([document.fonts.load('84px "Lilita One"'), new Promise(r => setTimeout(r, 1800))]); } catch (e) {} speedUi(); const r = save.run; fit(); load(r ? r.n : save.at || 0, r && r.g); window.mgb = { get G() { return G; }, get L() { return L; }, load, act, tick, E, get save() { return save; } }; requestAnimationFrame(t => { last = t; loop(t); }); }
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(snap);
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
}
