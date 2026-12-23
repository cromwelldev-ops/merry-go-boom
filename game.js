/* Merry-Go-Boom: the 3D toy, sound and controls. Rules live in engine.js. */
{
const E = window.Engine, T = window.THREE, $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TECH = document.documentElement.dataset.look !== 'toy'; // two looks, one game: modern (default) or toy
const HEX = TECH ? ['#f5324a', '#ff8420', '#ffd23c', '#1fc873', '#35c8f2', '#2d5cf0', '#8f4bf0', '#fa78c4', '#e6eefc', '#8a5337'] : ['#ee3b32', '#ff8a1c', '#ffd730', '#2fb350', '#35c9e6', '#2b62ea', '#8c45d8', '#ff7fb8', '#fbf6ea', '#6b412f'];
const NAMES = ['Red', 'Orange', 'Yellow', 'Green', 'Sky blue', 'Blue', 'Violet', 'Pink', 'White', 'Brown'];
const [INK, SUN, RED, CREAM, SLOT, BAD] = TECH ? ['#10182a', '#0b1220', '#ff3348', '#0d1526', '#080d18', '#c3203a'] : ['#31204f', '#ffc42e', '#e23a26', '#fff1d2', '#271741', '#e23a26'];
const FONT = TECH ? '700 86px "Chakra Petch"' : '84px "Lilita One"';
const H = E.BOARD / 2, OUT = E.OUT, BELT = .88, RIM = OUT + BELT, PARK_Z = 15.2, BAY_Z = 19.4, BAY_X = [-6, 0, 6], ROW = 2.75;
const slotX = s => (s - 3) * 3.05;
const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} };

/* ---------- saved progress ---------- */
const KEY = 'merry-go-boom-1';
let save = { stars: {}, mute: false, fast: false, at: 0, run: null };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const snap = () => ({ ...save, run: G && (G.status === 'play' || G.status === 'stuck') && G.launches ? { n: L.n, g: G } : null });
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
  boom() { tone(120, .5, { to: 34, type: 'sine', v: .5 }); puff(.42, .55, 260); puff(.12, .3, 1400); },
  clang() { tone(1240, .22, { type: 'square', v: .035, to: 1180 }); tone(1870, .3, { v: .06, to: 1810 }); puff(.05, .2, 5200); },
  shown() { tone(880, .1, { to: 1400, v: .05 }); },
  cleared() { [0, 4, 7, 9].forEach((k, i) => tone(note(k + 3), .35, { v: .12, at: i * .06 })); puff(.5, .1, 3000); },
  rescue() { [330, 440, 660].forEach((f, i) => tone(f, .22, { v: .14, at: i * .08, to: f * 1.12 })); },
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
const FX = TECH ? window.Fx(T, R3, S) : null; let film = FX && FX.film; const boardG = new T.Group(); S.add(boardG); // the picture sits in a group, so it can turn at the end
const draw = () => film ? film.render(cam) : R3.render(S, cam);
{ // a little photo studio to reflect: soft boxes above, warm floor below
  const e = new T.Scene(), box = (c, k, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); e.add(m); };
  if (TECH) { box('#31456f', .5, 40, 30, 40, 0, 5, 0); box('#ffffff', 9, 2, .5, 26, -8, 18, 0); box('#cfe6ff', 7, 1.4, .5, 26, 6, 18, 0); box('#ffffff', 3, 22, 1.4, .5, 0, 8, -18); box('#27407a', .7, 38, .5, 38, 0, -9, 0); }
  else { box('#b9a9d8', .55, 40, 30, 40, 0, 5, 0); box('#ffffff', 7, 12, .5, 7, -7, 17, -5); box('#fff0d0', 4.5, 5, .5, 14, 11, 16, 4); box('#ffffff', 3, 18, 3, .5, 0, 9, -18); box('#ffcf80', .9, 38, .5, 38, 0, -9, 0); }
  const g = new T.PMREMGenerator(R3); S.environment = g.fromScene(e, .035).texture; g.dispose(); }
S.add(TECH ? new T.HemisphereLight('#e6eeff', '#1c2740', .7) : new T.HemisphereLight('#ffffff', '#ffe9d0', 1.45));
const sun = TECH ? new T.DirectionalLight('#fff4e6', 2.9) : new T.DirectionalLight('#fff1da', 2.3); sun.position.set(...(TECH ? [-24, 36, -12] : [-17, 40, 3])); sun.target.position.set(0, 0, 5); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 5, far: 90 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; S.add(sun, sun.target);

const lam = (c, o = {}) => new T.MeshLambertMaterial({ color: c, ...o });
const std = (c, rough = .35, metal = 0, env = .55, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, envMapIntensity: env, ...o });
const add = (geo, mat, x = 0, y = 0, z = 0, cast = false) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = cast; S.add(m); return m; };
const flat = g => g.rotateX(-Math.PI / 2);
function rr(w, h, r, S2 = T.Shape) { const s = new S2(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, 1.5 * Math.PI); return s; }
const ring = (w, r, t, d) => { const s = rr(w + 2 * t, w + 2 * t, r + t); s.holes.push(rr(w, w, r, T.Path)); return flat(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .07, bevelThickness: .09, bevelSegments: 2, curveSegments: 14 })); };

const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const world = window.Scenery(T, S, { std, canvas, tex, flat });
const soft = (w, h, r, y, x, z, a) => { const t = tex(canvas(256, 256, c => { c.filter = 'none'; c.shadowColor = '#000'; c.shadowBlur = 26; c.shadowOffsetX = 1000; c.fillStyle = '#000'; c.beginPath(); const m = 34, k = 256 - 2 * m, q = r * k; c.moveTo(m + q - 1000, m); c.arcTo(m + k - 1000, m, m + k - 1000, m + k, q); c.arcTo(m + k - 1000, m + k, m - 1000, m + k, q); c.arcTo(m - 1000, m + k, m - 1000, m, q); c.arcTo(m - 1000, m, m + k - 1000, m, q); c.fill(); }));
  const o = add(flat(new T.PlaneGeometry(w, h)), new T.MeshBasicMaterial({ map: t, color: TECH ? '#01040a' : '#3a1030', transparent: true, opacity: a, depthWrite: false }), x, y, z); o.receiveShadow = false; return o; };
soft(...(TECH ? [58, 58, .2, -8.9, 5, 5, .8] : [40, 40, .16, .0, .6, 1, .34]));
const catches = m => TECH ? FX.patch(m) : m; // surfaces that catch the light of shots and blasts
add(flat(new T.ShapeGeometry(rr(20.7, 20.7, .5))), TECH ? catches(lam('#0a1226')) : lam('#3a2660'), 0, .02, 0);
{ const g = new T.CircleGeometry(TECH ? .07 : .11, 10).rotateX(-Math.PI / 2), m = new T.InstancedMesh(g, lam(TECH ? '#1d2944' : '#5a4488'), 361), M = new T.Matrix4(); m.receiveShadow = true; for (let i = 0; i < 361; i++) m.setMatrixAt(i, M.makeTranslation(i % 19 - 9, .04, Math.floor(i / 19) - 9)); S.add(m); }
add(ring(20.5, .4, .3, .5), TECH ? catches(std('#5d6c8c', .3, .9, .9)) : std('#ffb52a', .22, .55, .9), 0, 0, 0, true);
add(ring(20 + 2 * RIM, RIM, .3, .62), TECH ? catches(std('#1a2338', .26, .8, .9)) : std(RED, .24, 0, .75), 0, 0, 0, true);

// where a point on the lap sits in the world; p in cells. Returns x, z and the inward heading.
function at(p, g, N) {
  const u = E.BOARD / N; p = Math.max(0, p); const side = Math.min(3, Math.floor(p / g.side)), q = p - side * g.side; let x, z, a = 0;
  if (q <= N) { x = -H + q * u; z = H + OUT; } else { a = Math.min(1, (q - N) / g.corner) * Math.PI / 2; x = H + OUT * Math.sin(a); z = H + OUT * Math.cos(a); }
  for (let i = 0; i < side; i++) [x, z] = [z, -x]; return { x, z, a: a + side * Math.PI / 2 };
}
// belt with moving chevrons
const beltTex = tex(canvas(256, 256, TECH ? (x, w) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#18233a'); g.addColorStop(.12, '#111a2d'); g.addColorStop(.88, '#111a2d'); g.addColorStop(1, '#18233a'); x.fillStyle = g; x.fillRect(0, 0, w, w); x.strokeStyle = '#33456c'; x.lineWidth = 11; x.beginPath(); x.moveTo(70, 160); x.lineTo(128, 102); x.lineTo(186, 160); x.stroke(); }
  : (x, w) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#e9cf9c'); g.addColorStop(.12, CREAM); g.addColorStop(.88, CREAM); g.addColorStop(1, '#e9cf9c'); x.fillStyle = g; x.fillRect(0, 0, w, w); x.fillStyle = 'rgba(160,110,40,.13)'; for (let i = 0; i < 4; i++) x.fillRect(0, i * 64, w, 5); x.lineCap = x.lineJoin = 'round';
  for (const [c, d] of [['#fffaf0', 5], ['#efb95c', 0]]) { x.strokeStyle = c; x.lineWidth = 30; x.beginPath(); x.moveTo(62, 172 + d); x.lineTo(128, 92 + d); x.lineTo(194, 172 + d); x.stroke(); } }));
beltTex.wrapS = beltTex.wrapT = T.RepeatWrapping;
{ const g = E.geo(20), P = [], U = [], I = [], n = 960; for (let i = 0; i <= n; i++) { const q = at(Math.min(i / n * 4 * g.side, 4 * g.side - 1e-6), g, 20), ix = -Math.sin(q.a), iz = -Math.cos(q.a);
    P.push(q.x + ix * BELT, .06, q.z + iz * BELT, q.x - ix * BELT, .06, q.z - iz * BELT); U.push(0, i / n * 48, 1, i / n * 48); if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); b.setIndex(I); b.computeVertexNormals(); add(b, TECH ? catches(lam('#cfdcff', { map: beltTex, side: T.DoubleSide })) : lam('#fff', { map: beltTex, side: T.DoubleSide })); }

// fairground bulbs on the outer rail
const bulbAt = [], BULBS = TECH ? 176 : 72, bulbs = new T.InstancedMesh(TECH ? new T.BoxGeometry(.56, .07, .13) : new T.SphereGeometry(.17, 10, 8), new T.MeshBasicMaterial(), BULBS);
{ const M = new T.Matrix4(), w = RIM + .15, c = Math.PI / 2 * w, tot = 4 * (20 + c); for (let i = 0; i < BULBS; i++) { let d = i / BULBS * tot, s = Math.floor(d / (20 + c)); d -= s * (20 + c); let x, z, t = s * Math.PI / 2; if (d < 20) { x = -H + d; z = H + w; } else { const a = (d - 20) / w; t += a; x = H + w * Math.sin(a); z = H + w * Math.cos(a); } while (s--) [x, z] = [z, -x]; bulbs.setMatrixAt(i, M.makeRotationY(t).setPosition(x, .73, z)); bulbs.setColorAt(i, new T.Color('#fff')); bulbAt.push([x, z]); } S.add(bulbs); }

// parking tray and launch bays
const before = S.children.length;
if (!TECH) soft(26.5, 6.4, .3, .004, .3, PARK_Z + .5, .34);
add(flat(new T.ExtrudeGeometry(rr(22.2, 3.1, 1.5), { depth: .1, bevelEnabled: true, bevelSize: .12, bevelThickness: .1, bevelSegments: 3, curveSegments: 20 })), TECH ? std('#141d31', .28, .6, .9) : std('#3a2660', .3, 0, .6), 0, .0, PARK_Z, true);
const dimMat = new T.MeshBasicMaterial(), accMat = new T.MeshBasicMaterial(); // the modern look's rings take the colour of the level
const slotMats = []; for (let s = 0; s < 7; s++) { const m = lam(SLOT); slotMats.push(m); add(flat(new T.CircleGeometry(1.24, 36)), m, slotX(s), .215, PARK_Z); add(new T.TorusGeometry(1.26, TECH ? .045 : .07, 8, 44).rotateX(-Math.PI / 2), TECH ? dimMat : std('#6b52a0', .25, .2, .9), slotX(s), .22, PARK_Z); }
const laneMat = lam(INK, { transparent: true, opacity: .2, depthWrite: false });
BAY_X.forEach(x => { add(flat(new T.ShapeGeometry(rr(3.3, 40, 1.6))), laneMat, x, .01, BAY_Z - 1.75 + 20);
  TECH ? add(new T.TorusGeometry(1.62, .06, 8, 56).rotateX(-Math.PI / 2), accMat, x, .1, BAY_Z) : add(new T.TorusGeometry(1.62, .2, 14, 48).rotateX(-Math.PI / 2), std(RED, .22, 0, .8), x, .14, BAY_Z, true); add(flat(new T.CircleGeometry(1.56, 36)), lam(CREAM), x, .05, BAY_Z); });

const tray = S.children.slice(before); // out of the way when the finished picture takes the stage
/* ---------- block and cannon materials: every colour also has its own stamp ---------- */
const shade = (hex, k) => { const c = new T.Color(hex), h = {}; c.getHSL(h, T.SRGBColorSpace); return '#' + new T.Color().setHSL(h.h, h.s, Math.max(0, Math.min(1, h.l + k)), T.SRGBColorSpace).getHexString(); };
const STAMPS = [
  x => { x.beginPath(); x.arc(32, 32, 13, 0, 7); x.fill(); }, x => { x.lineWidth = 9; x.beginPath(); x.moveTo(14, 50); x.lineTo(50, 14); x.stroke(); },
  x => { x.fillRect(27, 13, 10, 38); x.fillRect(13, 27, 38, 10); }, x => { x.lineWidth = 9; x.beginPath(); x.moveTo(14, 42); x.lineTo(32, 22); x.lineTo(50, 42); x.stroke(); },
  x => { x.lineWidth = 7; for (const y of [24, 41]) { x.beginPath(); x.moveTo(11, y); x.bezierCurveTo(22, y - 13, 42, y + 13, 53, y); x.stroke(); } }, x => { x.lineWidth = 8; x.beginPath(); x.arc(32, 32, 14, 0, 7); x.stroke(); },
  x => { x.beginPath(); x.moveTo(32, 11); x.lineTo(53, 32); x.lineTo(32, 53); x.lineTo(11, 32); x.fill(); }, x => { x.beginPath(); x.moveTo(32, 50); x.bezierCurveTo(4, 30, 18, 10, 32, 24); x.bezierCurveTo(46, 10, 60, 30, 32, 50); x.fill(); },
  x => { for (const a of [21, 43]) for (const b of [21, 43]) { x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); } }, x => { x.lineWidth = 8; x.beginPath(); x.moveTo(17, 17); x.lineTo(47, 47); x.moveTo(47, 17); x.lineTo(17, 47); x.stroke(); } ];
const face = k => tex(canvas(128, 128, x => { x.fillStyle = HEX[k]; if (TECH) { const g = x.fillStyle = x.createRadialGradient(64, 58, 6, 64, 64, 84); g.addColorStop(0, shade(HEX[k], .06)); g.addColorStop(.55, HEX[k]); g.addColorStop(1, shade(HEX[k], -.17)); } x.fillRect(0, 0, 128, 128); x.scale(2, 2); x.lineCap = x.lineJoin = 'round'; const dark = shade(HEX[k], k === 8 ? -.17 : k === 9 ? -.09 : -.13);
  for (const [c, d] of TECH ? [[dark, 0]] : [[shade(HEX[k], .13), 2.2], [dark, 0]]) { x.save(); x.translate(0, d); x.globalAlpha = TECH ? .4 : 1; x.fillStyle = x.strokeStyle = c; STAMPS[k](x); x.restore(); } })); // pressed into the plastic
const faces = HEX.map((h, k) => { const t = face(k); t.wrapS = t.wrapT = T.RepeatWrapping; return t; });
const shine = (t, k) => TECH ? { map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: k } : { map: t }; // modern tiles shine from within
const blockMat = faces.map(t => TECH ? FX.patch(std('#fff', .3, 0, .16, { map: t }), true) : std('#fff', .4, 0, .3, { map: t }));
// the cannon's lid: plain colour with its stamp small in the corners
const bodyMat = HEX.map((h, k) => { const t = tex(canvas(256, 256, x => { x.fillStyle = h; x.fillRect(0, 0, 256, 256); x.translate(128, 128); x.scale(1.35, 1.35); x.translate(-32, -32); x.lineCap = x.lineJoin = 'round'; x.fillStyle = x.strokeStyle = shade(h, -.17); STAMPS[k](x); })); t.wrapS = t.wrapT = T.RepeatWrapping; return TECH ? FX.patch(new T.MeshPhysicalMaterial({ color: '#efefef', roughness: .42, envMapIntensity: .4, clearcoat: 1, clearcoatRoughness: .07, map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: .16 }), false, .42) : std('#fff', .16, 0, .6, { map: t }); });
const mysteryMat = TECH ? FX.patch(new T.MeshPhysicalMaterial({ color: '#3b4a74', roughness: .4, metalness: .2, envMapIntensity: .8, clearcoat: 1, clearcoatRoughness: .1 }), false, .7) : std('#8d7f9c', .3, 0, .7);
const fogMat = (TECH ? m => FX.patch(m, true) : m => m)(std('#fff', TECH ? .25 : .5, 0, .4, { map: tex(canvas(128, 128, x => { x.fillStyle = TECH ? '#2b3856' : '#75688c'; x.fillRect(0, 0, 128, 128); x.fillStyle = TECH ? '#a9c2ee' : '#e9e0fa'; x.font = '900 100px "Arial Black",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 64, 70); })) }));

// one block with a two-step rounded edge, unit size, 26 triangles
const blockGeo = (() => { const P = [], U = [], q = (a, b, c, d, t) => { P.push(...a, ...b, ...c, ...a, ...c, ...d); const s = t ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[.03, .03], [.03, .03], [.03, .03], [.03, .03]]; U.push(...s[0], ...s[1], ...s[2], ...s[0], ...s[2], ...s[3]); };
  const sq = b => [[-b, b], [b, b], [b, -b], [-b, -b]], lv = [[.475, 0], [.475, .7], [.435, .82], [.355, .88]].map(([b, y]) => sq(b).map(p => [p[0], y, p[1]]));
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q(lv[k][i], lv[k][j], lv[k + 1][j], lv[k + 1][i]); }
  q(...lv[3], 1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g; })();

function merge(list) { const P = [], Nn = [], C = [], U = []; for (const [g0, col] of list) { const g = g0.index ? g0.toNonIndexed() : g0, c = new T.Color(col); P.push(...g.attributes.position.array); Nn.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return g; }
// The cannon faces -z: a low, rounded square with a wide flat mouth across the front. The lid takes the colour, the trim is shared.
const square = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-4) continue; const k = (Math.abs(x / r) ** 4.5 + Math.abs(z / r) ** 4.5) ** (-1 / 4.5); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); return g; }; // round to rounded square
const lidGeo = (() => { const g = square(new T.LatheGeometry([[1, .3], [1.07, .42], [1.07, .74], [1.02, .92], [.9, 1.06], [.6, 1.13], [0, 1.15]].map(p => new T.Vector2(...p)), 48)), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 1.56, -p.getZ(i) / 1.56); return g; })();
const ball = (r, x, y, z) => new T.SphereGeometry(r, 14, 10).translate(x, y, z), slab = (w, h, d, r, x, y, z) => flat(new T.ExtrudeGeometry(rr(w, d, r), { depth: h, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2, curveSegments: 5 })).translate(x, y, z);
const jaw = (() => { const s = new T.Shape(); s.moveTo(-.78, .82); s.lineTo(.78, .82); s.lineTo(.98, 1.34); s.lineTo(-.98, 1.34); s.closePath(); return flat(new T.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 })).translate(0, .32, 0); })(); // shape y is towards the front
const tintGeo = lidGeo, side = [-1, 1];
const chassis = [square(new T.CylinderGeometry(1.02, 1.08, .26, 48)).translate(0, .24, 0), INK];
const trimGeo = merge(TECH
  ? [chassis, [jaw, '#1c2740'], ...side.map(s => [slab(.34, .4, 1.9, .16, s * 1.24, .1, 0), '#1c2740']), [new T.CapsuleGeometry(.3, .86, 6, 14).rotateZ(Math.PI / 2).scale(1, .62, 1).translate(0, 1.04, -.6), '#070b15']]
  : [chassis, [jaw, INK], ...side.flatMap(s => [.62, -.55].map(z => [new T.CylinderGeometry(.4, .4, .28, 18).rotateZ(Math.PI / 2).translate(s * 1.2, .38, z), '#241640']))]);
const brassGeo = merge([[slab(1.84, .1, .13, .06, 0, .84, -1.3), '#fff'], ...(TECH ? side.map(s => [slab(.07, .03, 1.3, .03, s * 1.24, .53, 0), '#fff']) : [[square(new T.TorusGeometry(1.07, .075, 8, 48).rotateX(-Math.PI / 2)).translate(0, .46, 0), '#fff'], ...side.flatMap(s => [.62, -.55].map(z => [new T.CylinderGeometry(.17, .17, .32, 12).rotateZ(Math.PI / 2).translate(s * 1.2, .38, z), '#fff']))])]);
const eyeGeo = merge(TECH ? side.map(s => [new T.SphereGeometry(.2, 14, 8).scale(1.1, .3, 1).translate(s * .38, .03, 0), '#aef1ff'])
  : [[ball(.31, -.48, 0, 0), '#ffffff'], [ball(.31, .48, 0, 0), '#ffffff'], [ball(.18, -.45, .16, -.11), '#1a1030'], [ball(.18, .45, .16, -.11), '#1a1030'], [ball(.06, -.51, .32, -.1), '#ffffff'], [ball(.06, .39, .32, -.1), '#ffffff']]);
const trimMat = TECH ? FX.patch(std('#fff', .26, 0, .75, { vertexColors: true }), false, .35) : std('#fff', .3, 0, .7, { vertexColors: true }), brassMat = TECH ? new T.MeshBasicMaterial({ color: new T.Color('#d7efff').multiplyScalar(1.3) }) : std('#ffc24a', .2, .85, 1.25), lampMat = new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color('#fff').multiplyScalar(TECH ? 1.5 : 1) }), eyeMat = TECH ? new T.MeshPhysicalMaterial({ color: '#fff', vertexColors: true, roughness: .35, envMapIntensity: .25, clearcoat: .5, clearcoatRoughness: .1, emissive: '#26304a', emissiveIntensity: .3 }) : std('#fff', .12, 0, .8, { vertexColors: true });
const CREW = window.Crew(T, { merge, flat, rr, side, TECH }), made = {};
let crew; const setCrew = k => { crew = CREW[k] ? k : 'saucer'; made[crew] = made[crew] || CREW[crew].make(); }; setCrew(save.crew);
const say = s => s.replace(/cannon/g, CREW[crew].word); // texts speak of saucers, frogs and so on
// steel plate with a round window, so the colour under it still shows
const steelGeo = (() => { const s2 = rr(.98, .98, .1); s2.holes.push(new T.Path().absarc(0, 0, .31, 0, Math.PI * 2)); const list = [[flat(new T.ExtrudeGeometry(s2, { depth: .16, bevelEnabled: true, bevelSize: .015, bevelThickness: .04, bevelSegments: 1, curveSegments: 5 })).translate(0, .84, 0), '#fff']]; for (const a of [-.35, .35]) for (const b of [-.35, .35]) list.push([new T.SphereGeometry(.085, 8, 6).translate(a, 1.05, b), '#51607a']); return merge(list); })();
const steelMat = std('#8fa3bf', .3, .55, .8, { vertexColors: true });
const bombGeo = merge([[ball(.5, 0, 1.2, 0), TECH ? '#0c1222' : '#2a2140'], [new T.CylinderGeometry(.17, .2, .16, 12).translate(0, 1.72, -.1), '#ffc24a'], [new T.CylinderGeometry(.05, .05, .3, 6).rotateX(-.5).translate(0, 1.9, -.2), '#fff1d2'], [new T.TorusGeometry(.5, .06, 6, 24).rotateX(-Math.PI / 2).translate(0, 1.2, 0), '#ff5a3c']]);
const bombMat = std('#fff', .18, .1, 1.1, { vertexColors: true });
const numCache = {};
const badge = s => tex(canvas(192, 192, x => { const w = s.length > 1 ? 140 : 96, h = 86, p = (d, r) => { x.beginPath(); x.moveTo(96 - w / 2 + r + d, 96 - h / 2 + d); x.arcTo(96 + w / 2 - d, 96 - h / 2 + d, 96 + w / 2 - d, 96 + h / 2 - d, r); x.arcTo(96 + w / 2 - d, 96 + h / 2 - d, 96 - w / 2 + d, 96 + h / 2 - d, r); x.arcTo(96 - w / 2 + d, 96 + h / 2 - d, 96 - w / 2 + d, 96 - h / 2 + d, r); x.arcTo(96 - w / 2 + d, 96 - h / 2 + d, 96 + w / 2 - d, 96 - h / 2 + d, r); x.closePath(); };
  p(0, 40); x.fillStyle = '#f4f8ff'; x.fill(); p(4, 37); const g = x.createLinearGradient(0, 50, 0, 142); g.addColorStop(0, TECH ? '#1d2748' : '#4a3278'); g.addColorStop(1, TECH ? '#0a0f20' : '#2a1a48'); x.fillStyle = g; x.fill(); x.font = (TECH ? '700 88px "Chakra Petch"' : '80px "Lilita One"') + ',"Arial Black",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffffff'; x.fillText(s, 96, 101); }));
const numTex = s => numCache[s] || (numCache[s] = s ? badge(s) : tex(canvas(128, 128, x => { x.font = FONT + ',"Arial Black",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = TECH ? 16 : 20; x.strokeStyle = TECH ? '#0a101e' : '#24163d'; x.fillStyle = '#fff'; x.strokeText(s, 64, 68); x.fillText(s, 64, 68); })));

/* ---------- particles, shots, chains ---------- */
const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), V1 = new T.Vector3(), V2 = new T.Vector3(), EU = new T.Euler(), COL = HEX.map(h => new T.Color(h)), UP = new T.Vector3(0, 0, 1);
const pool = (geo, mat, n, cast) => { const m = new T.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = !!cast; m.setColorAt(0, COL[0]); S.add(m); return m; };
COL.push(...['#dfe7f2', '#5b4d70', '#ffb02e', '#ffffff'].map(h => new T.Color(h))); const C_STEEL = 10, C_SMOKE = 11, C_FIRE = 12, C_WHITE = 13;
const bitMesh = pool(TECH ? FX.shard : blockGeo.clone().translate(0, -.44, 0), TECH ? catches(std('#fff', .08, 0, 1.6, { side: T.DoubleSide })) : std('#fff', .4, 0, .5), 1100, TECH), shotMesh = pool(new T.SphereGeometry(.24, 12, 10), new T.MeshBasicMaterial(), 160, false), linkMesh = pool(new T.TorusGeometry(.25, .085, 8, 14), TECH ? new T.MeshStandardMaterial({ color: '#ffffff', roughness: .2, metalness: .3, emissive: '#eef5ff', emissiveIntensity: .95 }) : std('#e9e6f4', .2, .9, 1.4), 170, true);
const light = (f, n) => { const m = pool(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tex(canvas(128, 128, f)), blending: T.AdditiveBlending, transparent: true, depthWrite: false, depthTest: !TECH, toneMapped: false }), n, false); m.renderOrder = 3; return m; };
const halo = (x, stops) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([a, c]) => g.addColorStop(a, c)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); };
const glowMesh = light(x => halo(x, [[0, '#fff'], [.25, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]), 420), ringMesh = light(x => halo(x, [[0, 'rgba(255,255,255,0)'], [.62, 'rgba(255,255,255,0)'], [.86, '#fff'], [1, 'rgba(255,255,255,0)']]), 24);
let glows = [], rings = [], later = []; const wait = (t, f) => later.push({ t, f });
const flash = (x, y, z, col, s, d, k = 1) => { if (glows.length < 240) glows.push({ x, y, z, col, s, d, k, t: 0 }); }, wave = (x, z, col, s, d, k = 1) => { if (rings.length < 24) rings.push({ x, z, col, s, d, k, t: 0 }); };
let bits = [], shots = [];
const abs = Math.abs, rnd = (a, b) => a + Math.random() * (b - a);
function burst(x, y, z, col, n, pow, size, px = 0, pz = 0) { for (let i = 0; i < n && bits.length < 1100; i++) { const a = Math.random() * 6.3, s = Math.random() * pow; bits.push({ x: x + Math.cos(a) * size * .5, y, z: z + Math.sin(a) * size * .5, vx: Math.cos(a) * s + px, vy: rnd(.7, 1.7) * pow, vz: Math.sin(a) * s + pz, r: Math.random() * 6, w: rnd(-12, 12), s: size * rnd(.6, 1.2), t: 0, d: TECH ? rnd(.8, 1.7) : rnd(.45, .8), col }); } }

/* ---------- the picture is a light: its colours spill on the track and the floor ---------- */
const amb = !TECH ? { tick() {} } : (() => { const K = 32, W = 40, d = new Uint8Array(K * K * 4), t = new T.DataTexture(d, K, K); t.magFilter = t.minFilter = T.LinearFilter; t.colorSpace = T.SRGBColorSpace; t.flipY = false;
  const m = new T.Mesh(new T.PlaneGeometry(W, W).rotateX(Math.PI / 2).scale(1, -1, 1), new T.MeshBasicMaterial({ map: t, blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide })); m.position.y = .075; m.renderOrder = 1; S.add(m);
  const ker = Array.from({ length: 11 }, (_, i) => Math.exp(-((i - 5) ** 2) / 7)), sum = ker.reduce((a, b) => a + b), A = new Float32Array(K * K * 3), B = new Float32Array(K * K * 3), rgb = HEX.map(h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }), o = { dirty: true, wait: 0, m };
  o.tick = dt => { if (!o.dirty || (o.wait -= dt) > 0) return; o.dirty = false; o.wait = .12; A.fill(0); const N = G.N, q = E.BOARD / N, per = q * q / (W / K) ** 2;
    for (let i = 0; i < live.length; i++) if (live[i]) { const c = rgb[G.kind[i] === E.FOG && extra[i] ? 5 : G.cells[i]]; if (!c) continue; const x = Math.floor((cellX(i) + W / 2) / W * K), z = Math.floor((cellZ(i) + W / 2) / W * K), p = (z * K + x) * 3; for (let k = 0; k < 3; k++) A[p + k] += c[k] * per; }
    for (const [src, dst, sx, sz] of [[A, B, 1, 0], [B, A, 0, 1]]) for (let z = 0; z < K; z++) for (let x = 0; x < K; x++) for (let k = 0; k < 3; k++) { let v = 0; for (let j = -5; j <= 5; j++) { const X = x + j * sx, Z = z + j * sz; if (X >= 0 && Z >= 0 && X < K && Z < K) v += src[(Z * K + X) * 3 + k] * ker[j + 5]; } dst[(z * K + x) * 3 + k] = v / sum; }
    for (let i = 0; i < K * K; i++) { for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.min(255, A[i * 3 + k] * 1.25); d[i * 4 + 3] = 255; } t.needsUpdate = true; }; return o; })();

/* ---------- level state ---------- */
let L, G, u, blocks = [], where, off, vel, lift, live, awake = new Set(), intro = 0, views = new Map(), dying = [], paused = false, over = 0, lit = null, shake = 0, finale = false, vh = false, extra = [], picking = false, slowT = 0, zoomK = 0, sweep = 4, rocket = 0, focus = new T.Vector3(), party = null, partyT = 0, shoutT = 0, rel = null, cine = 0, winT = 0, trophy = false, blasts = [], seenLevel = -1;
const cellX = i => (i % G.N + .5) * u - H, cellZ = i => (Math.floor(i / G.N) + .5) * u - H;
function setBlock(i) { const w = where[i]; if (!w) return; const s = live[i] && off[i] < 50 ? u : 0, e = extra[i], x = cellX(i), z = cellZ(i), y = .05 + off[i] + (rel ? rel.h[i] : 0); M4.makeScale(s, s, s).setPosition(x, y, z); if (e && e.t === E.FOG) { e.m.setMatrixAt(e.k, M4); e.m.instanceMatrix.needsUpdate = true; M4.makeScale(0, 0, 0); } w.m.setMatrixAt(w.k, M4); w.m.instanceMatrix.needsUpdate = true;
  if (e && e.t !== E.FOG) { const q = s * (e.p || 1) * (e.t === E.BOMB ? Math.max(1, G.N / 33) : 1); M4.makeScale(q, q, q).setPosition(x, y, z); e.m.setMatrixAt(e.k, M4); e.m.instanceMatrix.needsUpdate = true; } }
function strip(i) { const e = extra[i]; if (!e) return; M4.makeScale(0, 0, 0); e.m.setMatrixAt(e.k, M4); e.m.instanceMatrix.needsUpdate = true; extra[i] = null; setBlock(i); }

// every colour has a deep and a bright glass; where a block lands between them follows the light, the depth and a little chance
const DEEP = ['#b80c34', '#e0480a', '#ffbe1a', '#0a8f58', '#18a4d8', '#1a2fc0', '#5f25cc', '#e2409c', '#9db6ea', '#552d1c'], PALE = ['#ff5140', '#ffa23c', '#fff27c', '#5cf29c', '#8cf6ff', '#3d72f6', '#bd8cff', '#ffb4e4', '#ffffff', '#bd7f54'];
const RATIO = HEX.map((h, k) => [DEEP, PALE].map(P => { const a = new T.Color(h), b = new T.Color(P[k]); return ['r', 'g', 'b'].map(q => Math.min(3.2, (b[q] + .012) / (a[q] + .012))); }));
function tone_(i, c) { const N = G.N, r = Math.floor(i / N) / N, q = ((Math.sin(i * 127.1) * 43758.5) % 1 + 1) % 1, slope = -rel.gx[i] * .55 - rel.gz[i] * .6; let t = rel.back[i] ? .84 - r * .62 + .1 * Math.sin(i % N * .33) : .5 + slope * .75; t = clamp01(t + (q - .5) * .34); const [d, p] = RATIO[c], k = 1 - rel.ao[i], f = t < .5 ? j => d[j] + (1 - d[j]) * t * 2 : j => 1 + (p[j] - 1) * (t * 2 - 1); return bc.setRGB(f(0) * k, f(1) * k, f(2) * k); }
// lay the coloured blocks: by[colour] = list of cells
function lay(by) { for (const c in by) { const m = TECH ? FX.bricks(blockMat[c], by[c], rel) : new T.InstancedMesh(blockGeo, blockMat[c], by[c].length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; by[c].forEach((i, k) => { where[i] = { m, k }; const q = .93 + .07 * ((Math.sin(i * 127.1) * 43758.5) % 1 + 1) % 1 * 1; m.setColorAt(k, TECH ? tone_(i, c) : bc.setRGB(q, q, q)); }); boardG.add(m); blocks.push(m); } }
// after the win the whole picture comes back, floats up and turns in the light
function encore() { trophy = true; tray.forEach(o => o.visible = false); views.forEach(v => v.o.visible = false); const pic = E.PICS[L.n] || E.kaleido(L.n), cells = E.paint(pic), n2 = pic.N * pic.N; blocks.forEach(m => { m.removeFromParent(); m.dispose(); }); blocks = []; awake.clear(); extra = []; G.N = pic.N; u = E.BOARD / pic.N; rel = FX.relief(cells, pic.N, u); where = Array(n2); off = new Float32Array(n2).fill(calm ? 0 : 60); vel = new Float32Array(n2); lift = new Float32Array(n2); live = new Uint8Array(n2).fill(1);
  const by = {}; cells.forEach((c, i) => (by[c] = by[c] || []).push(i)); lay(by); for (let i = 0; i < n2; i++) setBlock(i); intro = calm ? 9 : 0; amb.dirty = true; document.body.classList.add('trophy'); }

function load(n, restored) {
  L = E.make(n); G = restored ? E.Game.restore(restored) : new E.Game(L); if (G.peeks === undefined) G.peeks = 3;
  u = E.BOARD / G.N; save.at = n; over = 0; finale = false; lit = null; shots = []; bits = []; glows = []; rings = []; later = []; extra = []; setPicking(false); slowT = zoomK = partyT = 0; party = null; $('shout').className = ''; document.body.classList.remove('fin', 'cine', 'trophy'); cine = winT = 0; trophy = false; blasts = []; tray.forEach(o => o.visible = true); boardG.position.y = boardG.rotation.x = boardG.rotation.y = boardG.t0 = 0; dying.forEach(v => S.remove(v.o)); dying = [];
  views.forEach(v => S.remove(v.o)); views.clear(); blocks.forEach(m => { m.removeFromParent(); m.dispose(); }); blocks = []; awake.clear();
  const n2 = G.N * G.N; where = Array(n2); off = new Float32Array(n2); vel = new Float32Array(n2); lift = new Float32Array(n2); live = new Uint8Array(n2);
  const whole = E.paint(E.PICS[n] || E.kaleido(n)); rel = TECH ? FX.relief(whole.length === n2 ? whole : G.cells, G.N, u) : null;
  const by = {}; G.cells.forEach((c, i) => { if (c >= 0) { (by[c] = by[c] || []).push(i); live[i] = 1; } });
  lay(by);
  for (const [t, geo, mat] of [[E.STEEL, steelGeo, steelMat], [E.BOMB, bombGeo, bombMat], [E.FOG, blockGeo, fogMat]]) { const at = []; G.kind.forEach((k, i) => { if (k === t && live[i]) at.push(i); }); if (!at.length) continue; const m = TECH && t === E.FOG ? FX.bricks(mat, at, rel) : new T.InstancedMesh(geo, mat, at.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; at.forEach((i, k) => extra[i] = { m, k, t, p: 1 }); boardG.add(m); blocks.push(m); }
  const pl = world.set(n), root = document.documentElement.style; root.setProperty('--bg', pl.bg); root.setProperty('--deep', pl.deep); if (TECH) { laneMat.color.set(pl.acc); laneMat.opacity = .035; bW.set(pl.acc); accMat.color.set(pl.acc); dimMat.color.set(pl.acc).multiplyScalar(.28); amb.dirty = true; FX.U.uRim.value.set(pl.acc); root.setProperty('--acc', pl.acc); } else { laneMat.color.set(pl.dark ? '#ffffff' : INK); laneMat.opacity = pl.dark ? .16 : .2; } const tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.content = pl.bg;
  intro = calm ? 9 : 0; if (TECH && !calm && !restored && seenLevel !== n) { cine = 1; document.body.classList.add('cine'); } seenLevel = n; G.cells.forEach((c, i) => { off[i] = intro ? 0 : 60; setBlock(i); });
  $('lvl').textContent = `${n + 1}. ${L.name}`; { const e = $('lvl'); e.style.fontSize = ''; for (let f = parseFloat(getComputedStyle(e).fontSize); f > 10.5 && (r => { r.selectNodeContents(e); return r.getBoundingClientRect().width; })(document.createRange()) > e.clientWidth - 1; f -= .5) e.style.fontSize = f + 'px'; } $('end').classList.remove('on'); hud(); scenery(); store();
  if (!restored && n === 0 && !save.stars[0]) toast('Tap a cannon to send it round the track', 5);
  if (restored && G.N !== L.N) toast('This saved game has fewer blocks. Tap Restart for the new, longer one.', 8);
  $('news').classList.remove('on'); if (G.status === 'stuck') stuck(); else if (!cine) news();
  if (!save.seen5) { save.seen5 = true; if (Object.keys(save.stars).length || restored) toast('New glass look and new crews! Pick yours under Levels.', 9); store(); }
}
const finish = () => { for (let i = 0; i < off.length; i++) if (where[i]) { off[i] = 0; setBlock(i); } };

/* ---------- cannon views ---------- */
const extras = (m, b) => { if (m.glow) b.add(new T.Mesh(m.glow, lampMat)); if (m.glass && TECH) { const g = new T.Mesh(m.glass, FX.dome); g.renderOrder = 4; b.add(g); } };
function view(c) { let v = views.get(c.id); if (v) return v;
  const o = new T.Group(), body = new T.Group(), k = CREW[crew], m = made[crew], tint = new T.Mesh(m.tint, mysteryMat), trim = new T.Mesh(m.trim, trimMat), brass = new T.Mesh(m.brass, brassMat), eyes = new T.Mesh(m.eyes, k.lamp ? lampMat : eyeMat), num = new T.Sprite(new T.SpriteMaterial({ depthTest: false, transparent: true }));
  tint.castShadow = trim.castShadow = true; num.scale.set(k.num[2], k.num[2], 1); num.position.set(0, k.num[0], k.num[1]); num.renderOrder = 5; eyes.position.set(...k.eye); if (k.pivot) tint.position.set(...k.pivot); body.rotation.order = 'YXZ'; body.add(tint, trim, brass, eyes); extras(m, body); o.add(body, num); S.add(o);
  const pool = TECH ? new T.Sprite(new T.SpriteMaterial({ map: glowMesh.material.map, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: .3 })) : null; if (pool) { pool.scale.set(4.6, 4.6, 1); pool.position.set(0, -.2, .1); pool.renderOrder = 1; pool.visible = false; o.add(pool); }
  v = { ns: k.num[2], o, body, pool, tint, num, eyes, brass, move: k.move, seed: c.id * 1.7, wink: rnd(.5, 5), lid: 1, x: 0, y: 0, z: 0, a: 0, s: 1, kick: 0, pop: 0, label: '', fresh: true, mode: '' }; views.set(c.id, v); return v; }
function dress(v, c, seen) { const s = seen ? String(c.ammo) : '?'; if (v.label !== s) { v.label = s; v.num.material.map = numTex(s); v.num.material.needsUpdate = true; }
  if (v.pool) { v.pool.visible = !!seen; v.pool.material.color.copy(COL[c.col]); }
  const m = seen ? bodyMat[c.col] : mysteryMat; if (v.tint.material !== m) { if (!v.fresh) v.pop = 1; v.tint.material = m; } }
const HOP = .42;
function place(dt) {
  const seenIds = new Set(), ease = 1 - Math.exp(-dt * 13), behind = vh ? 2 : 1;
  const go = (v, x, z, a, s) => { if (v.fresh) { v.x = x; v.z = z; v.a = a; v.s = s; v.fresh = false; } v.x += (x - v.x) * ease; v.z += (z - v.z) * ease; v.a += (a - v.a) * ease; v.s += (s - v.s) * ease; };
  G.queues.forEach((q, b) => q.slice(0, behind + 2).forEach((c, i) => { const v = view(c); seenIds.add(c.id); dress(v, c, i === 0 || c.seen); v.mode = 'q'; go(v, BAY_X[b], BAY_Z + i * ROW, 0, i ? (TECH ? .86 : .8) : TECH ? 1.14 : 1.06); v.y += ((i ? 0 : .1) - v.y) * ease; }));
  G.parked.forEach((c, s) => { if (!c) return; const v = view(c); seenIds.add(c.id); dress(v, c, true); if (v.mode === 't') { v.mode = 'h'; v.h = 0; v.fx = v.x; v.fz = v.z; v.fa = v.a; }
    if (v.mode === 'h') { v.h = Math.min(1, v.h + dt / .4); const k = v.h; v.x = v.fx + (slotX(s) - v.fx) * k; v.z = v.fz + (PARK_Z - v.fz) * k; v.y = Math.sin(k * Math.PI) * 4; v.a = v.fa * (1 - k) + 2 * Math.PI * k; v.s += (.93 - v.s) * ease; if (k === 1) { v.mode = 'p'; v.a = 0; v.pop = .6; } }
    else { v.mode = 'p'; v.y = 0; go(v, slotX(s), PARK_Z, 0, .93); } });
  G.track.forEach(c => { const v = view(c); seenIds.add(c.id); dress(v, c, true); if (v.fresh) { v.x = BAY_X[1]; v.z = BAY_Z; v.fresh = false; } if (v.mode !== 't') { v.mode = 't'; v.fx = v.x; v.fz = v.z; v.fy = v.y; }
    const k = 1 + c.pos / (G.speed * HOP), p = at(c.pos, G.g, G.N); v.s += ((TECH ? .88 : .72) - v.s) * ease; if (TECH) { p.x -= Math.sin(p.a) * .3; p.z -= Math.cos(p.a) * .3; }
    v.roll = k; if (k < 1) { const e = Math.max(0, k); v.x = v.fx + (p.x - v.fx) * e; v.z = v.fz + (p.z - v.fz) * e; v.y = Math.sin(e * Math.PI) * 6; v.a = 0; } else { v.x = p.x; v.z = p.z; v.y = TECH ? .3 : .06; v.a = p.a; } });
  views.forEach((v, id) => { if (!seenIds.has(id)) { views.delete(id); if (v.gone) { dying.push(v); v.t = 0; } else S.remove(v.o); return; }
    v.wink -= dt; if (v.wink < 0) v.wink = rnd(1.8, 6); const mood = v.mode === 'p' ? (G.parkedCount() >= 5 ? 1.25 : .45) : v.kick > .3 ? .62 : 1; v.lid += (mood - v.lid) * (1 - Math.exp(-dt * 10)); v.eyes.scale.set(1, 1, v.wink < .13 && !calm ? .12 : v.lid); const breath = calm ? 0 : v.mode === 'q' && v.s > .95 ? .035 * Math.sin(clock * 4.2 + v.x) : v.mode === 'p' ? .025 * Math.sin(clock * 2 + v.x) : 0; if (picking && v.mode === 'p') v.y = calm ? .4 : .35 + .3 * Math.sin(clock * 7 + v.x); v.kick *= Math.exp(-dt * 16); v.pop *= Math.exp(-dt * 7); const s = v.s * (1 + .22 * v.pop); v.o.position.set(v.x, v.y, v.z); v.o.scale.set(s * (1 + .07 * v.kick - breath), s * (1 - .1 * v.kick + 2 * breath), s * (1 + .07 * v.kick - breath)); v.body.rotation.y = v.a; { const q = v.mode === 't' ? v.ns * (TECH ? 1.24 : 1.5) : v.ns; v.num.scale.set(q, q, 1); } v.body.position.set(Math.sin(v.a) * .32 * v.kick, 0, Math.cos(v.a) * .32 * v.kick); if (TECH) { // lean into the bend, rear up at every shot
      const turn = dt > 0 && v.mode === 't' && v.pa !== undefined ? Math.max(-3, Math.min(3, (v.a - v.pa) / dt)) : 0; v.pa = v.a; v.lean = (v.lean || 0) + ((calm ? 0 : turn * .16) - (v.lean || 0)) * (1 - Math.exp(-dt * 7)); }
    v.body.rotation.x = v.body.rotation.z = 0;
    if (!calm && TECH) { const k = v.roll; if (k > 0 && k < 1) { v.body.rotation.x -= Math.PI * 2 * (k * k * (3 - 2 * k)); v.body.position.y += .5 * Math.sin(k * Math.PI); v.num.visible = k > .75; } else v.num.visible = true;
      if (v.mode === 'q' && v.s > 1) v.body.rotation.y += .16 * Math.sin(clock * .8 + v.seed) * Math.max(0, Math.sin(clock * .37 + v.seed)); if (v.mode === 'p' && G.parkedCount() >= 5) v.body.position.x += .035 * Math.sin(clock * 34 + v.seed); }
    if (!calm) v.move(v, clock, dt); if (TECH) { v.body.rotation.z -= v.lean; v.body.rotation.x += .2 * v.kick; v.body.position.x += Math.sin(v.a) * .22 * v.kick; v.body.position.z += Math.cos(v.a) * .22 * v.kick; } });
  dying = dying.filter(v => { v.t += dt * 3.2; if (v.t >= 1) { S.remove(v.o); return false; } v.o.position.y = v.y + v.t * 3; v.o.scale.setScalar(v.s * (1 - v.t * v.t)); v.body.rotation.y += dt * 14; v.num.visible = false; return true; });
}
function chains() { let n = 0; const draw = (a, b, dx = 0) => { const big = TECH ? dx ? 1.25 : 1.95 : 1; V1.set(a.x + dx, a.y + .75 + abs(dx) * .5, a.z); V2.set(b.x + dx, b.y + .75 + abs(dx) * .5, b.z); const d = V1.distanceTo(V2), k = Math.min(56, Math.max(3, Math.round(d / (.4 * big)))); const yaw = Math.atan2(-(b.z - a.z), b.x - a.x);
    for (let i = 1; i < k && n < 170; i++) { const t = i / k; EU.set(i % 2 ? Math.PI / 2 : 0, yaw, 0, 'YXZ'); Q4.setFromEuler(EU); M4.compose(new T.Vector3().lerpVectors(V1, V2, t).add(new T.Vector3(dx * .35 * Math.sin(t * Math.PI), dx ? 0 : -Math.sin(t * Math.PI) * .35, 0)), Q4, new T.Vector3(1.15 * big, .9 * big, big)); linkMesh.setMatrixAt(n, M4); linkMesh.setColorAt(n++, COL[8]); } };
  for (const c of G.track) if (c.mate !== undefined && c.mate !== null && c.id < c.mate) { const m = G.track.find(t => t.id === c.mate); if (m) draw(views.get(c.id), views.get(m.id)); }
  for (const q of G.queues) if (q[0] && q[0].link && q[0].known && q[1]) { const a = views.get(q[0].id), b = views.get(q[1].id); if (a && b) { draw(a, b, 1.15); draw(a, b, -1.15); } }
  linkMesh.count = n; linkMesh.instanceMatrix.needsUpdate = true; }

/* ---------- blocks: ripples, highlight, hits ---------- */
function ripple(i, k) { if (calm) return; const N = G.N, r = Math.floor(i / N), c = i % N, R = k > 1 ? 4 : 2;
  for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const y = r + a, w = c + b, d = Math.hypot(a, b); if (y < 0 || w < 0 || y >= N || w >= N || d > R + .3 || !d) continue; const j = y * N + w; if (live[j]) { vel[j] += 3.4 * k * u / d; awake.add(j); } } }
const topAt = i => .05 + u * .9 + (rel ? rel.h[i] : 0);
function hit(i, col, quiet, dx = 0, dz = 0) { if (!live[i]) return; const e = extra[i], x = cellX(i), z = cellZ(i); if (e) strip(i); live[i] = 0; amb.dirty = true; setBlock(i); burst(x, TECH ? topAt(i) - u * .4 : u * .7, z, col, calm ? 2 : TECH ? 8 : 6, TECH ? 5.2 : 5.4, u * (TECH ? .72 : .4), dx * -3.4, dz * -3.4); flash(x, TECH ? topAt(i) : u, z, col, u * (TECH ? 3.4 : 4.2), TECH ? .26 : .2, TECH ? .8 : .55); if (!quiet) sfx.hit();
  if (e && e.t === E.BOMB) { sfx.boom(); buzz(45); flash(x, 1.4, z, C_FIRE, u * 13, .42, 1.1); flash(x, 1.5, z, C_WHITE, u * 7, .2, 1); wave(x, z, C_FIRE, u * 13, .45); if (!calm) { shake = Math.max(shake, .42); burst(x, 1, z, C_FIRE, 14, 9, u * .5); burst(x, 1.2, z, C_SMOKE, 12, 6, u * .8); } if (TECH && !calm) { blasts.push({ x, z, r: 0 }); if (film) film.shock(x, 1.5, z); burst(x, 1.6, z, col, 26, 11, u * 1.1); flash(x, 1.8, z, C_FIRE, u * 22, .6, .8); } else ripple(i, 3); } else ripple(i, 1); }
function land(s) { const { i, col, gone, shown } = s;
  if (!gone.length) { strip(i); const x = cellX(i), z = cellZ(i); sfx.clang(); burst(x, u, z, C_STEEL, calm ? 3 : 9, 6.5, u * .45); flash(x, u * 1.2, z, C_WHITE, u * 5, .18, .9); ripple(i, 1); }
  else { { const d = Math.hypot(s.tx - s.x, s.tz - s.z) || 1; hit(i, col, false, (s.tx - s.x) / d, (s.tz - s.z) / d); } gone.slice(1).forEach(([k, c], n) => wait(.03 + n * .012, () => hit(k, c, true))); }
  if (shown.length) wait(.09, () => { let any = false; for (const k of shown) if (extra[k] && live[k]) { any = true; strip(k); vel[k] += 4 * u; awake.add(k); flash(cellX(k), u, cellZ(k), C_WHITE, u * 3, .25, .6); } if (any) sfx.shown(); }); }
function cleared(col) { if (over) return; sfx.cleared(); buzz([25, 40, 25]); party = COL[col]; partyT = 1.1; wave(0, 0, col, 34, .8, .5); const el = $('shout'); el.textContent = `${NAMES[col]} cleared!`; el.style.color = HEX[col]; el.className = ''; void el.offsetWidth; el.className = 'on'; shoutT = 1.3;
  if (!calm) for (let k = 0; k < 8; k++) { const p = bulbAt[k * BULBS / 8]; burst(p[0], .9, p[1], col, 9, 9, .38); } }
function blocksTick(dt) {
  // a blast runs outwards through the blocks like a wave through water
  if (blasts.length) blasts = blasts.filter(b => { const r0 = b.r; b.r += 21 * dt; for (let i = 0; i < live.length; i++) if (live[i]) { const d = Math.hypot(cellX(i) - b.x, cellZ(i) - b.z); if (d >= r0 && d < b.r) { vel[i] += 30 * u * Math.exp(-d / 5); awake.add(i); } } return b.r < 13; });
  if (TECH && intro < 5) { intro += dt; const N = G.N, k1 = cine ? 1.55 : .75; let busy = false; // the picture pours in, from the far edge to the near one
    for (let i = 0; i < off.length; i++) if (live[i]) { const c = i % N, w = Math.floor(i / N), h = ((Math.sin(i * 45.17) * 9301.7) % 1 + 1) % 1, t = (intro - (w / N * .8 + Math.abs(c / N - .5) * .35 + h * .22) * k1) / .62; if (t > 1.02) { if (off[i]) { off[i] = 0; setBlock(i); } continue; } busy = true; off[i] = t <= 0 ? 60 : t < .7 ? (1 - (t / .7) ** 2) * 19 : Math.sin((t - .7) / .3 * Math.PI) * .32; setBlock(i); }
    if (!busy) { intro = 9; finish(); if (cine || trophy) FX.U.uSheen.value = -24; } return; }
  if (intro < 2) { intro += dt; const N = G.N; for (let i = 0; i < off.length; i++) if (live[i]) { const t = (intro - Math.hypot(i % N - N / 2, Math.floor(i / N) - N / 2) / N * .95) / .5; const k = Math.max(0, Math.min(1, t)); off[i] = t <= 0 ? 60 : (1 - k) ** 2 * 16 + Math.sin(k * Math.PI * 2) * .35 * (1 - k); setBlock(i); } if (intro >= 2 || intro > 1.35) { intro = 9; finish(); } return; }
  for (const i of awake) { vel[i] += ((lift[i] - off[i]) * 320 - vel[i] * 15) * dt; off[i] += vel[i] * dt; if (Math.abs(vel[i]) < .01 && Math.abs(lift[i] - off[i]) < .003) { off[i] = lift[i]; vel[i] = 0; awake.delete(i); } setBlock(i); }
  if (!calm && !over && (sweep += dt) > 20) { const N = G.N, d = (sweep - 20) * 60; for (let i = 0; i < live.length; i++) if (live[i] && Math.abs(i % N + Math.floor(i / N) - d) < 60 * dt + .5) { vel[i] += (TECH ? 2.5 : 5) * u; awake.add(i); } if (d > 2 * N) sweep = 0; }
  if (!calm) extra.forEach((e, i) => { if (e && e.t === E.BOMB && live[i]) { const p0 = e.p; e.p = TECH ? 1.5 : 1.5 + .12 * Math.sin(clock * 5 + i); if (e.p !== p0) setBlock(i); } });
}
function glow(col) { if (lit === col) return; lit = col; const on = col === null ? new Set() : E.exposed(G.cells, G.N, col); for (let i = 0; i < lift.length; i++) { const v = on.has(i) ? .75 : 0; if (lift[i] !== v) { lift[i] = v; awake.add(i); } } }

/* ---------- controls ---------- */
let toastT = 0; const toast = (s, d = 2.6) => { $('toast').textContent = say(s); $('toast').classList.add('on'); toastT = d; };
function act(kind, k) { wake(); if (paused || over) return; glow(null);
  if (picking) { if (kind !== 'slot') { toast('Tap a parked cannon first', 3); return; } const c = G.parked[k], r = G.rescue(k); if (!r.ok) return; const v = views.get(c.id); if (v) { burst(v.x, 1, v.z, C_WHITE, 12, 6, .3); if (G.queues[r.b].length > (vh ? 4 : 3)) v.gone = true; else v.mode = 'q'; } setPicking(false); sfx.rescue(); buzz(30); toast(`${NAMES[c.col]} goes to the back of the ${['left', 'middle', 'right'][r.b]} queue`, 3.5); hud(); store(); return; }
  const r = kind === 'bay' ? G.launch(k) : G.relaunch(k);
  if (!r.ok) { if (r.why === 'full') { sfx.no(); toast('The track is full. Four cannons at a time.'); } if (r.why === 'chain') { sfx.chain(); toast('This one is chained. It needs two free places on the track.'); } hud(); return; }
  sfx.launch(); if (r.out.length > 1) { sfx.chain(); toast(`Chained! ${NAMES[r.out[1].col]} comes along too`); } else if ($('toast').textContent.startsWith('Tap a')) toastT = 0; hud(); store(); }
const taps = []; function tap(kind, k, pos, w) { const b = document.createElement('button'); b.className = 'tap'; b.id = kind + k; let held = 0, skip = false; const get = () => kind === 'bay' ? G.queues[k][0] : G.parked[k], show = () => { const c = get(); if (c) glow(c.col); };
  b.onpointerenter = e => { if (e.pointerType === 'mouse') show(); }; b.onpointerdown = e => { skip = false; if (e.pointerType !== 'mouse') held = setTimeout(() => { skip = true; show(); }, 330); }; b.onpointerup = b.onpointercancel = () => clearTimeout(held); b.onpointerleave = () => { clearTimeout(held); glow(null); }; b.oncontextmenu = e => e.preventDefault();
  b.onclick = () => { if (skip) { skip = false; glow(null); return; } act(kind, k); }; $('taps').append(b); taps.push({ b, kind, k, pos, w, get }); }
BAY_X.forEach((x, k) => tap('bay', k, [x, .8, BAY_Z], 4)); for (let s = 0; s < 7; s++) tap('slot', s, [slotX(s), .8, PARK_Z], 3);
const more = BAY_X.map(() => { const d = document.createElement('div'); d.className = 'more'; $('taps').append(d); return d; });
function hud() { const pct = Math.floor((1 - G.left / G.total) * 100); $('fill').style.width = pct + '%'; $('left').textContent = `${G.left.toLocaleString()} blocks to go`; [...$('pips').children].forEach((p, i) => p.classList.toggle('on', i < G.track.length));
  $('peek').lastElementChild.textContent = G.peeks; $('peek').disabled = !G.peeks || !G.queued(); $('peek').setAttribute('aria-label', say(`Peek behind the front cannons, ${G.peeks} left`));
  $('rescue').lastElementChild.textContent = G.rescues; $('rescue').disabled = !G.rescues || !G.parkedCount(); $('rescue').setAttribute('aria-label', G.rescues ? say('Rescue: send a parked cannon to the back of a queue') : 'Rescue already used');
  for (const t of taps) { const c = t.get(); t.b.disabled = !c; t.b.setAttribute('aria-label', !c ? `Empty ${t.kind === 'bay' ? 'bay' : 'parking spot'} ${t.k + 1}` : say( `${NAMES[c.col]} cannon, ${c.ammo} shots, ${t.kind === 'bay' ? 'bay' : 'parking spot'} ${t.k + 1}`)); }
  const n = G.parkedCount(); slotMats.forEach((m, s) => m.color.set(n >= 5 && !G.parked[s] ? BAD : SLOT)); G.queues.forEach((q, b) => more[b].textContent = q.length > 1 ? `${q.length - 1} more` : q.length ? 'Last one' : 'Empty'); }
function setPicking(on) { picking = on; $('rescue').setAttribute('aria-pressed', on); if (!on && $('toast').textContent.startsWith('Tap the ')) toastT = 0; }
$('rescue').onclick = () => { wake(); if (paused || over || !G.rescues || !G.parkedCount()) return; if (picking) { if (G.status !== 'stuck') setPicking(false); return; } setPicking(true); toast('Tap the cannon you want to send to the back of a queue', 60); };
function stuck() { paused = true; $('stuck').classList.add('on'); $('stuckGo').focus({ preventScroll: true }); }
$('stuckGo').onclick = () => { $('stuck').classList.remove('on'); paused = false; $('rescue').onclick(); }; $('stuckAlt').onclick = () => { $('stuck').classList.remove('on'); paused = false; load(L.n); };
// a short note the first time a new kind of block turns up
const NEWS = { [E.BOMB]: ['bomb', 'Bomb blocks', 'Hit one with its own colour and it takes its neighbours with it, whatever their colour.'], [E.STEEL]: ['steel', 'Steel blocks', 'These take two shots. The first knocks the steel off, the second breaks the block.'], [E.FOG]: ['fog', 'Mystery blocks', 'You only see their colour once the blocks in front are gone.'] };
function news() { save.met = save.met || []; const list = [E.BOMB, E.STEEL, E.FOG].filter(t => G.kind.includes(t) && !save.met.includes(t)); if (!list.length) return; paused = true; $('newsT').textContent = list.length > 1 ? 'New blocks' : 'New block'; for (const li of $('newsL').children) li.hidden = !list.some(t => NEWS[t][0] === li.dataset.k); for (const t of list) { const li = $('newsL').querySelector(`[data-k=${NEWS[t][0]}]`); li.querySelector('b').textContent = NEWS[t][1]; li.querySelector('span').textContent = NEWS[t][2]; } $('news').classList.add('on'); $('newsGo').focus({ preventScroll: true });
  $('newsGo').onclick = () => { wake(); save.met.push(...list); $('news').classList.remove('on'); paused = false; store(); }; }
const starsNow = () => { const st = G.worst <= 2 ? 3 : G.worst <= 4 ? 2 : 1; return G.rescues ? st : Math.min(2, st); };
$('peek').onclick = () => { wake(); if (paused || over || picking || !G.peeks) return; G.peeks--; G.queues.forEach(q => { if (q[0]) q[0].known = true; if (q[1]) q[1].seen = true; }); tone(700, .25, { to: 1300, v: .1 }); const tied = ['left', 'middle', 'right'].filter((_, b) => G.queues[b][0] && G.queues[b][0].link); toast(tied.length ? `Chained: ${tied.join(' and ')}` : 'No chains on these three'); hud(); store(); };
const speedUi = () => { $('bFast').lastElementChild.textContent = save.fast ? 'Speed 2×' : 'Speed 1×'; $('bFast').setAttribute('aria-pressed', save.fast); $('fastIcon').style.fill = save.fast ? 'currentColor' : 'none'; $('bMute').lastElementChild.textContent = save.mute ? 'Sound off' : 'Sound on'; $('bMute').setAttribute('aria-pressed', !save.mute); $('waves').style.display = save.mute ? 'none' : ''; };
$('bFast').onclick = () => { save.fast = !save.fast; speedUi(); store(); }; $('bMute').onclick = () => { save.mute = !save.mute; wake(); if (bus) bus.gain.value = save.mute ? 0 : .8; speedUi(); store(); };
$('bAgain').onclick = () => { wake(); load(L.n); };
const starSvg = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z"/></svg>`;
function ended() { const won = G.status === 'won', st = starsNow(), m = Math.floor(G.time / 60), s = String(Math.floor(G.time % 60)).padStart(2, '0');
  $('endT').textContent = won ? 'Picture cleared' : 'Parking is full'; $('stars').innerHTML = won ? [0, 1, 2].map(i => starSvg(i < st)).join('') : ''; $('stars').setAttribute('aria-label', won ? `${st} of 3 stars` : '');
  $('endP').textContent = say(won ? `${G.total.toLocaleString()} blocks in ${m}:${s}. ${st === 3 ? 'You never had more than two cannons parked.' : G.worst <= 2 ? 'Clear it without the rescue for 3 stars.' : `You had ${G.worst} cannons parked at worst. Keep it to ${st === 2 ? 2 : 4} for ${st + 1} stars${st === 2 && !G.rescues ? ', without the rescue' : ''}.`}` : `All seven spots are taken with ${G.left.toLocaleString()} blocks to go. Send parked cannons round again as soon as their colour shows.`);
  $('endPic').hidden = !won; if (won) { const c = $('endPic'), pic = E.PICS[L.n] || E.kaleido(L.n); c.width = c.height = pic.N; const x = c.getContext('2d'); E.paint(pic).forEach((k, i) => { x.fillStyle = HEX[k]; x.fillRect(i % pic.N, Math.floor(i / pic.N), 1, 1); }); }
  $('endGo').textContent = won ? 'Next picture' : 'Try again'; $('endAlt').textContent = won ? 'Play again' : 'Choose a level'; $('endGo').onclick = () => load(won ? L.n + 1 : L.n); $('endAlt').onclick = () => won ? load(L.n) : levels();
  $('end').classList.toggle('show', TECH && won); if (TECH && won) $('endPic').hidden = true;
  $('end').classList.add('on'); $('endGo').focus({ preventScroll: true }); }
const thumbs = {}; function levels() { portraits(); $('end').classList.remove('on'); paused = true; const top = Math.max(E.PICS.length, L.n, ...Object.keys(save.stars).map(k => +k + 1)); $('grid').replaceChildren(...Array.from({ length: top + 1 }, (_, n) => { const b = document.createElement('button'), pic = n < E.PICS.length ? E.PICS[n] : E.kaleido(n), c = thumbs[n] = thumbs[n] || canvas(pic.N, pic.N, x => E.paint(pic).forEach((k, i) => { x.fillStyle = HEX[k]; x.fillRect(i % pic.N, Math.floor(i / pic.N), 1, 1); })), s = document.createElement('small');
    const st = save.stars[n]; s.textContent = st ? `${st} of 3 stars` : 'Not cleared yet'; b.append(c, `${n + 1}. ${pic.name}`, s); b.setAttribute('aria-current', n === L.n); b.onclick = () => { wake(); $('levels').classList.remove('on'); paused = false; load(n); }; return b; })); $('levels').classList.add('on'); $('levX').focus({ preventScroll: true }); }
// who shoots: can be changed at any moment, the game goes on
const spoken = [...document.querySelectorAll('#how li, #stuck p, #stuckGo')].map(e => [e, e.textContent]);
function crewUi() { spoken.forEach(([e, s]) => e.textContent = say(s)); $('crew').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === crew)); $('crewName').textContent = CREW[crew].name; }
for (const k in CREW) { const b = document.createElement('button'); b.setAttribute('aria-label', CREW[k].name); b.title = CREW[k].name; b.dataset.k = k; b.onclick = () => { if (k === crew) return; setCrew(k); save.crew = k; views.forEach(v => S.remove(v.o)); views.clear(); crewUi(); hud(); store(); }; $('crew').append(b); } crewUi();
// their portraits, taken from the real models the first time the list opens
let posed = false; function portraits() { if (posed) return; posed = true; const s = new T.Scene(), c = new T.PerspectiveCamera(21, 1, 1, 60), px = 192, sun2 = new T.DirectionalLight('#ffffff', 2), hue = { saucer: 6, frog: 3, monster: 1, catapult: 0, robot: 4 }; s.environment = S.environment; s.background = new T.Color(TECH ? '#0c1428' : '#ffe9b8'); sun2.position.set(-4, 9, 6); s.add(sun2, new T.HemisphereLight('#ffffff', '#8899bb', 1.3)); c.position.set(0, 8.6, 3.9); c.lookAt(0, .7, -.02);
  R3.setPixelRatio(1); R3.setSize(px, px, false);
  for (const k in CREW) { const m = made[k] = made[k] || CREW[k].make(), b = new T.Group(), tint = new T.Mesh(m.tint, bodyMat[hue[k]]), eyes = new T.Mesh(m.eyes, CREW[k].lamp ? lampMat : eyeMat); eyes.position.set(...CREW[k].eye); if (CREW[k].pivot) tint.position.set(...CREW[k].pivot); b.add(tint, new T.Mesh(m.trim, trimMat), new T.Mesh(m.brass, brassMat), eyes); extras(m, b); b.rotation.y = .16; s.add(b); R3.render(s, c);
    $('crew').querySelector(`[data-k=${k}]`).append(canvas(px, px, x => x.drawImage(R3.domElement, 0, 0, px, px))); s.remove(b); }
  R3.setPixelRatio(dpr); fit(); draw(); }
addEventListener('pointerdown', () => skip()); addEventListener('keydown', () => skip());
const LOOK = TECH ? 'modern' : 'toy'; for (const b of $('looks').querySelectorAll('button')) { b.setAttribute('aria-pressed', b.dataset.look === LOOK); b.onclick = () => { if (b.dataset.look === LOOK) return; save.look = b.dataset.look; save.seen5 = true; store(); location.reload(); }; }
const closeLevels = () => { $('levels').classList.remove('on'); paused = false; if (over && G.status !== 'play') ended(); };
$('bLevels').onclick = levels; $('levX').onclick = closeLevels;
addEventListener('keydown', e => { if (e.key === 'Escape' && $('levels').classList.contains('on')) return closeLevels(); if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.veil.on')) return; const k = e.key.toLowerCase(), s = 'asdfghj'.indexOf(k); if ('123'.includes(k)) act('bay', k - 1); else if (s >= 0) act('slot', s); else if (k === 'p') $('peek').click(); });

/* ---------- camera ---------- */
const V3s = new T.Vector2(); function fit() { const w = innerWidth, h = innerHeight; vh = w / h < 1.1; R3.setSize(w, h, false); cam.aspect = w / h; const bot = BAY_Z + (vh ? 3.9 : 1.25) * ROW, X = H + RIM + .4, pts = []; for (const x of [-X, X]) pts.push([x, .5, -X], [x, .5, X]); pts.push([-8, 0, bot], [8, 0, bot], [-11.4, 0, PARK_Z], [11.4, 0, PARK_Z]);
  const el = (vh ? 77 : 65) * Math.PI / 180, dir = new T.Vector3(0, Math.sin(el), Math.cos(el)), up = new T.Vector3(0, Math.cos(el), -Math.sin(el)), tgt = new T.Vector3(0, 0, 6); let d = 90; const topI = vh ? 78 : 14, side = vh ? 1 : 14, lowI = vh ? 14 : 8;
  const box = { t: 1 - 2 * topI / h, b: -1 + 2 * lowI / h, w: 1 - 2 * side / w };
  for (let i = 0; i < 40; i++) { cam.position.copy(tgt).addScaledVector(dir, d); cam.lookAt(tgt); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); let x = 0, t = -9, b = 9; for (const p of pts) { V1.set(...p).project(cam); x = Math.max(x, Math.abs(V1.x)); t = Math.max(t, V1.y); b = Math.min(b, V1.y); }
    d *= 1 + .7 * (Math.max(x / box.w, (t - b) / (box.t - box.b)) - 1); tgt.addScaledVector(up, ((t + b) / 2 - (box.t + box.b) / 2) * d * Math.tan(cam.fov * Math.PI / 360) * .8); }
  cam.position.copy(tgt).addScaledVector(dir, d); cam.lookAt(tgt); cam.updateMatrixWorld(); base.copy(cam.position); P0.splice(0, 6, 0, el, d, tgt.x, tgt.y, tgt.z); if (film) { R3.getDrawingBufferSize(V3s); film.size(V3s.x, V3s.y); }
  const px = (x, y, z) => { V1.set(x, y, z).project(cam); return [(V1.x + 1) / 2 * w, (1 - V1.y) / 2 * h]; }, put = (e, p) => { e.style.left = p[0] + 'px'; e.style.top = p[1] + 'px'; };
  const unit = px(1, 0, PARK_Z)[0] - px(0, 0, PARK_Z)[0]; for (const t of taps) { put(t.b, px(...t.pos)); t.b.style.width = Math.max(t.w * unit, 40) + 'px'; t.b.style.height = Math.max(t.w * unit, 44) + 'px'; }
  more.forEach((m, b) => put(m, vh ? px(BAY_X[b], 0, BAY_Z + 3 * ROW + 2.1) : px(BAY_X[b] + 2.75, 0, BAY_Z + ROW + .1))); { const q = px(11.2, 0, BAY_Z + .3); if (vh) { q[0] = Math.min(q[0], w - 34); put($('peek'), q); put($('rescue'), [q[0], q[1] + 72]); } else { q[1] = Math.min(q[1], h - 38); put($('peek'), q); put($('rescue'), [Math.min(w - 38, q[0] + 70), q[1]]); } } { const q = px(0, 0, -.5); put($('shout'), q); $('shout').style.fontSize = Math.min(64, Math.max(30, unit * 2.4)) + 'px'; } { const q = px(-11.2, 0, BAY_Z + .3); put($('cap'), [Math.max(q[0], $('cap').offsetWidth / 2 + 7), vh ? q[1] : Math.min(q[1], h - $('cap').offsetHeight / 2 - 8)]); } $('toast').style.top = (vh ? Math.max(114, px(0, 0, -H - OUT)[1] - 62) : Math.max(34, px(0, 0, -H - OUT)[1])) + 'px'; }
const scenery = () => world.lay(cam, innerWidth, innerHeight, [...document.querySelectorAll('#info,#tools,#peek,#rescue,#cap,.more')].map(e => e.getBoundingClientRect()).filter(r => r.width));
const base = new T.Vector3(); addEventListener('resize', () => { fit(); scenery(); });

/* ---------- main loop ---------- */
const heat = new Float32Array(BULBS), bW = new T.Color(TECH ? '#7fd8ff' : '#ffc65c'), clamp01 = x => Math.max(0, Math.min(1, x)); let badK = 0; const evs = []; let last = 0, clock = 0, slow = 0, frames = 0; const bc = new T.Color(), bA = new T.Color(TECH ? '#ffffff' : '#fff8d8'), bR = new T.Color('#ffffff'), bD = new T.Color('#4a0d06');
function events() { for (const e of evs) { const v = e.c && views.get(e.c.id);
    if (e.t === 'shot') { if (!v) continue; const p = at(e.c.pos, G.g, G.N); v.kick = 1; const x = p.x - Math.sin(p.a) * 1.3, z = p.z - Math.cos(p.a) * 1.3, tx = cellX(e.i), tz = cellZ(e.i); shots.push({ x, z, tx, tz, i: e.i, col: e.c.col, gone: e.gone, shown: e.shown, t: 0, d: Math.max(.05, Math.hypot(tx - x, tz - z) / 95) }); flash(x, 1, z, e.c.col, TECH ? 1.9 : 2.6, .11, .8); }
    else if (e.t === 'empty') { if (v) { v.gone = true; v.kick = 0; } sfx.empty(); burst(v ? v.x : 0, 1.2, v ? v.z : 0, e.c.col, calm ? 4 : 16, 8, .32); store(); }
    else if (e.t === 'park') { sfx.park(e.n); if (e.n === 1 && !save.told) { save.told = true; toast('Shots left over, so it parks. Tap it to send it round again. Fill all seven spots and you lose.', 6); } if (e.n >= 5) buzz(35); if (e.n === 5) toast(G.rescues ? 'Two spots left. The life ring can send one cannon back.' : 'Two spots left', 3.5); if (e.n === 6) toast(G.rescues ? 'One spot left. The life ring can still help.' : 'One spot left. The next one to park ends the game.', 3.5); if (!calm) shake = Math.max(shake, .12); store(); }
    else if (e.t === 'won') { over = .001; document.body.classList.add('fin'); toastT = 0; save.stars[L.n] = Math.max(save.stars[L.n] || 0, starsNow()); glow(null); focus.set(cellX(e.i), 0, cellZ(e.i)); if (!calm) { slowT = TECH ? 2.1 : 1.15; const l = shots.find(s => s.i === e.i); if (l) l.d = .3; } wait(.32, () => { if (TECH && !calm) burst(focus.x, .5, focus.z, e.c ? e.c.col : C_WHITE, 46, 7, .5); sfx.won(); if (film && !calm) film.shock(focus.x, .5, focus.z, 1.8); buzz([40, 60, 40, 60, 120]); wave(focus.x, focus.z, C_FIRE, 30, .7, .4); flash(focus.x, 1.5, focus.z, C_WHITE, 14, .5); }); store(); }
    else if (e.t === 'cleared') wait(.22, () => cleared(e.col));
    else if (e.t === 'home') { if (v) { v.gone = true; burst(v.x, 1.2, v.z, e.c.col, 8, 6, .3); } if (!save.home) { save.home = true; toast('That bomb finished off a colour, so its spare cannons go home', 4); } }
    else if (e.t === 'stuck') { sfx.lost(); buzz([60, 50, 60]); if (!calm) shake = .5; wait(.7, stuck); store(); }
    else if (e.t === 'lost') { over = .001; sfx.lost(); if (!calm) shake = .7; store(); } }
  if (evs.length) { hud(); evs.length = 0; } }
// everything that glows: bulbs, shots, fuses, flashes, shock waves. They all face the camera.
function lights(dt) { let n = 0; const put = (m, k, x, y, z, s, c, a, q) => { M4.compose(V1.set(x, y, z), q, V2.set(s, s, s)); m.setMatrixAt(k, M4); m.setColorAt(k, bc.copy(c).multiplyScalar(a)); }, q = cam.quaternion;
  if (TECH) { const l = []; for (const s of shots) l.push({ x: s.x + (s.tx - s.x) * s.t, y: 1.1, z: s.z + (s.tz - s.z) * s.t, r: 3, k: 1.5, c: COL[s.col] }); for (const g of glows) l.push({ x: g.x, y: g.y, z: g.z, r: Math.min(9, g.s * 1.5 + 1), k: g.k * 1.9 * (1 - g.t) ** 1.5, c: COL[g.col] }); FX.shine(l);
    FX.trails(G.track.map(c => { const len = 9 / u; return { c: COL[c.col], at: t => c.pos - t * len > 0 ? at(c.pos - t * len, G.g, G.N) : null }; })); }
  for (let i = 0; i < BULBS; i++) if (!TECH || heat[i] > .03) { bulbs.getColorAt(i, bL); put(glowMesh, n++, bulbAt[i][0], .95, bulbAt[i][1], 1.5, bL, TECH ? .16 * heat[i] : .13 + .42 * heat[i], q); }
  for (const s of shots) if (n < 400) put(glowMesh, n++, s.x + (s.tx - s.x) * s.t, .9, s.z + (s.tz - s.z) * s.t, TECH ? 1.1 : 1.7, COL[s.col], .9, q);
  extra.forEach((e, i) => { if (e && e.t === E.BOMB && live[i] && n < 400) put(glowMesh, n++, cellX(i), off[i] + (rel ? rel.h[i] + u * .6 : 0) + u * 2.3, cellZ(i) - u * .35, u * (TECH ? .95 : calm ? 1.5 : 1.3 + .5 * Math.abs(Math.sin(clock * 11 + i))), COL[C_FIRE], TECH ? 1.5 : 1, q); });
  glows = glows.filter(g => (g.t += dt / g.d) < 1); for (const g of glows) if (n < 420) put(glowMesh, n++, g.x, g.y, g.z, g.s * (.55 + .45 * Math.sqrt(g.t)), COL[g.col], g.k * (1 - g.t) ** 1.5, q);
  rings = rings.filter(g => (g.t += dt / g.d) < 1); rings.forEach((g, k) => put(ringMesh, k, g.x, 1.1, g.z, g.s * (.1 + .9 * (1 - (1 - g.t) ** 3)), COL[g.col], g.k * (1 - g.t), FLAT));
  glowMesh.count = n; ringMesh.count = rings.length; for (const m of [glowMesh, ringMesh]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
const FLAT = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0)), bL = new T.Color();
function tick(dt) { const real = dt;
  if (slowT > 0) { slowT -= dt; zoomK += (1 - zoomK) * (1 - Math.exp(-dt * 5)); dt *= .28; } else zoomK *= Math.exp(-dt * 3.5);
  clock += dt; if (later.length) { const now = later; later = []; for (const w of now) (w.t -= dt) <= 0 ? w.f() : later.push(w); } const rate = (save.fast ? 2 : 1) * (finale ? 1.5 : 1);
  if (!paused && !over && !picking) { if (intro > .9 && !cine) G.advance(dt * rate, evs); events();
    if (!over && G.canFinish()) { if (!finale) { finale = true; if (G.parkedCount()) toast('Grand finale'); } G.parked.forEach((c, s) => { if (c && G.room() && E.reach(G, c.col, 1)) { G.relaunch(s); hud(); } }); } }
  if (over) { const was = over; over += dt; if (TECH && G.status === 'won' && !trophy && was > (calm ? .4 : .95)) encore();
    if (!TECH && G.status === 'won' && !calm && was > .34 && was < 1.6) for (let i = 0; i < 9; i++) { const a = Math.random() * 6.3; burst(Math.cos(a) * rnd(2, 12), 1, Math.sin(a) * rnd(2, 12), Math.floor(Math.random() * 9), 1, 15, .5); }
    if (G.status === 'won' && !calm && was > (TECH ? 2.4 : .5) && was < (TECH ? 5 : 4) && (rocket -= dt) < 0) { rocket = TECH ? rnd(.4, .7) : rnd(.16, .34); const c = [0, 1, 2, 4, 6, 7][Math.floor(Math.random() * 6)], x = rnd(-11, 11), z = rnd(-11, 12); flash(x, 4, z, c, 11, .7, 1.1); flash(x, 4.2, z, C_WHITE, 4, .25, 1); wave(x, z, c, 9, .6, .7); burst(x, 4, z, c, 26, 10, .4); tone(rnd(300, 700), .2, { to: 90, v: .06 }); puff(.3, .12, rnd(700, 1800)); } { const T1 = TECH && G.status === 'won' && !calm ? 5 : 1.7; if (was < T1 && over >= T1 && !paused) ended(); } }
  place(dt); amb.tick(dt); if (TECH) amb.m.material.color.setScalar(.85 * (trophy ? .5 : intro > 5 ? 1 : clamp01(intro / (cine ? 2.6 : 1.4)) ** 2)); chains(); blocksTick(Math.min(dt, .025));
  shots = shots.filter(s => { s.t += dt * Math.max(1, rate) / s.d; if (s.t >= 1) { land(s); return false; } return true; });
  shotMesh.count = Math.min(160, shots.length); shots.slice(0, 160).forEach((s, i) => { V1.set(s.x + (s.tx - s.x) * s.t, rel ? .8 + (topAt(s.i) - u * .4 - .8) * s.t : .8, s.z + (s.tz - s.z) * s.t); V2.set(s.tx - s.x, 0, s.tz - s.z).normalize(); Q4.setFromUnitVectors(UP, V2); M4.compose(V1, Q4, TECH ? V2.set(.5, .5, 8) : V2.set(1, 1, 4.5)); shotMesh.setMatrixAt(i, M4); shotMesh.setColorAt(i, TECH ? bc.copy(COL[s.col]).multiplyScalar(2.6).addScalar(.35) : COL[s.col]); }); shotMesh.instanceMatrix.needsUpdate = true; shotMesh.instanceColor.needsUpdate = true;
  lights(dt);
  bits = bits.filter(b => { b.t += dt; b.vy -= 30 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (TECH) { const N = G.N, c = Math.floor((b.x + H) / u), w = Math.floor((b.z + H) / u), i = w * N + c, top = c >= 0 && w >= 0 && c < N && w < N && live[i] ? topAt(i) : .1;
      if (b.y < top) { if (top - b.y > .3 && top > .1) { b.x -= b.vx * dt; b.z -= b.vz * dt; b.vx *= -.45; b.vz *= -.45; } else { b.y = top; if (b.vy < 0) b.vy *= -.36; b.vx *= .8; b.vz *= .8; b.w *= .7; } } }
    else if (b.y < .1 && b.vy < 0) { b.y = .1; b.vy *= -.4; } return b.t < b.d * (over && !TECH ? 2 : 1); });
  bitMesh.count = bits.length; bits.forEach((b, i) => { const s = b.s * (1 - (b.t / (b.d * (over && !TECH ? 2 : 1))) ** (TECH ? 5 : 3)); TECH ? EU.set(b.q = (b.q === undefined ? b.r : b.q) + b.w * dt, b.r * 2, b.q * .7) : EU.set(b.r + b.w * b.t, b.r * 2, b.w * b.t); M4.compose(V1.set(b.x, b.y, b.z), Q4.setFromEuler(EU), V2.set(s, s, s)); bitMesh.setMatrixAt(i, M4); bitMesh.setColorAt(i, COL[b.col]); }); bitMesh.instanceMatrix.needsUpdate = true; bitMesh.instanceColor.needsUpdate = true;
  const bad = G.parkedCount() >= 5 || G.status === 'lost', won = G.status === 'won' && !calm && !TECH; badK += ((bad ? 1 : 0) - badK) * (1 - Math.exp(-dt * 4)); const pk = calm ? 0 : clamp01(partyT / .7), rolling = [...views.values()].filter(v => v.mode === 't');
  // The lights are steady. They brighten as a cannon rolls by, take the colour of a cleared colour, and only the win makes them run.
  for (let i = 0; i < BULBS; i++) { let t = won ? .5 + .5 * Math.sin(i * Math.PI / 6 - clock * 5) : pk; if (!won && !calm) for (const v of rolling) t = Math.max(t, 1 - Math.hypot(v.x - bulbAt[i][0], v.z - bulbAt[i][1]) / 4.5); heat[i] += (t - heat[i]) * (1 - Math.exp(-dt * (t > heat[i] ? 9 : 1.8)));
    bc.copy(bW).lerp(bA, heat[i]); if (TECH) bc.multiplyScalar(.8 + 1.5 * heat[i]); if (badK > .01) bc.lerp(i % 2 ? bR : bD, badK); if (pk > 0) bc.lerp(party, pk); bulbs.setColorAt(i, bc); } partyT -= dt; if (shoutT > 0 && (shoutT -= dt) <= 0) $('shout').className = ''; bulbs.instanceColor.needsUpdate = true;
  if (!calm && !paused && !picking) beltTex.offset.y -= dt * rate * .55; if (!calm) world.tick(dt, clock);
  shake *= Math.exp(-dt * 6); cam.position.set(base.x + (Math.random() - .5) * shake, base.y, base.z + (Math.random() - .5) * shake); if (TECH) film_(real); else if (zoomK > .002) cam.position.lerp(focus, .3 * zoomK);
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on'); else if (toastT <= 0) $('toast').classList.remove('on');
}
// the camera only ever leaves its place at the start of a level and after the last block
const P0 = [0, 0, 0, 0, 0, 0], ease2 = k => (k = clamp01(k), k * k * k * (k * (k * 6 - 15) + 10)), mixP = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function pose(p) { const [az, el, d, x, y, z] = p; cam.position.set(x + d * Math.cos(el) * Math.sin(az), y + d * Math.sin(el), z + d * Math.cos(el) * Math.cos(az)); cam.lookAt(x, y, z); }
const skip = () => { if (cine) cine = Math.min(cine, .12); else if (trophy && intro > 5 && over < 4.9) over = 4.9; };
function film_(dt) { if (film) film.flow(dt, cam); const sh = FX.U.uSheen; if (sh.value > -90) sh.value = sh.value > 30 ? -99 : sh.value + dt * 26;
  if (cine) { cine = Math.max(0, cine - dt / 3.9); const k = 1 - cine; pose(mixP([-.95 + .35 * k, .3, P0[2] * (vh ? .72 : .66), 0, vh ? 3 : 1, vh ? 1 : 2], P0, ease2((k - .3) / .7))); if (!cine) { document.body.classList.remove('cine'); pose(P0); news(); } return; }
  if (over && G.status === 'won' && !calm) { winT += dt; const a = mixP(P0, [.45, .62, P0[2] * .42, focus.x * .8, .5, focus.z * .8], ease2(winT / 1.7)), b = [.0, vh ? .9 : .82, P0[2] * (vh ? 1.06 : 1), 0, 0, vh ? 6.2 : 3.4]; pose(mixP(a, b, ease2((winT - 2.6) / 2.2))); }
  else if (cam.rotation.x !== P0.rx) { pose(P0); P0.rx = cam.rotation.x; }
  // one full turn, then it sways gently so the picture stays the right way up; a gleam runs over it now and then
  if (trophy && intro > 5 && !calm) { const t = boardG.t0 += dt, k = ease2(t / 1.8); boardG.position.y = 3.4 * k; boardG.rotation.x = .2 * k; boardG.rotation.y = Math.PI * 2 * ease2(t / 6.5) + (t > 5 ? .42 * Math.sin((t - 5) * .55) * clamp01((t - 5) / 2) : 0); if (t % 7 < dt) sh.value = -24; } }
// Too slow? Step the effects down one at a time. If a step does not help, the phone itself limits the speed (low power mode), so take it back.
const DPR = dpr, film0 = film; let grade = 0, paceWas = 0, settled = false;
function setGrade(g) { grade = g; dpr = Math.min(DPR, [2, 1.5, 1.25, 1][g]); film = g < 3 ? film0 : null; const m = g < 2 ? 2048 : 1024; if (sun.shadow.mapSize.x !== m) { sun.shadow.mapSize.set(m, m); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } R3.setPixelRatio(dpr); fit(); }
function pace(t) { if (settled || cine || document.visibilityState !== 'visible') return; if (paceWas && t > paceWas * .93) { settled = true; return setGrade(grade - 1); } if (t > .0215 && grade < 3) { paceWas = t; setGrade(grade + 1); } else paceWas = 0; }
function loop(t) { requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; tick(Math.min(.05, Math.max(0, raw)));
  draw(); if (raw < .2) { frames++; slow += raw; if (frames === 90) { pace(slow / 90); frames = slow = 0; } } }

/* ---------- start ---------- */
addEventListener('pagehide', store); document.addEventListener('visibilitychange', () => { if (document.hidden) store(); });
async function start(d) { if (d && d.stars) save = { ...save, ...d }; try { await Promise.race([document.fonts.load(FONT), new Promise(r => setTimeout(r, 1800))]); } catch (e) {} speedUi(); const r = save.run; fit(); load(r ? r.n : save.at || 0, r && r.g); window.mgb = { get G() { return G; }, get L() { return L; }, load, act, tick, E, FX, S, cam, draw, pace, get grade() { return grade; }, get film() { return film; }, get intro() { return intro; }, get cine() { return cine; }, get over() { return over; }, get trophy() { return trophy; }, views, get save() { return save; } }; requestAnimationFrame(t => { last = t; loop(t); }); }
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(snap);
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
}
