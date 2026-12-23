/* Merry-Go-Boom: the little world around the toy. Each picture has a place with its own ground and props. */
window.Scenery = (T, S, { std, canvas, tex, flat }) => {
const TECH = document.documentElement.dataset.look !== 'toy', hsl = (h, s, l) => '#' + new T.Color().setHSL(h, s, l, T.SRGBColorSpace).getHexString();
const TAU = Math.PI * 2, rng = window.Engine.rng;

/* ---------- props: built once, seen mostly from above, so they are designed as shapes from the top ---------- */
// list of [geometry, colour]; a colour can be a function of the middle of each triangle
function build(list) {
  const P = [], N = [], C = [], c = new T.Color();
  for (const [g0, col] of list) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position.array; P.push(...p); N.push(...g.attributes.normal.array);
    for (let i = 0; i < p.length; i += 9) { c.set(typeof col === 'function' ? col((p[i] + p[i + 3] + p[i + 6]) / 3, (p[i + 1] + p[i + 4] + p[i + 7]) / 3, (p[i + 2] + p[i + 5] + p[i + 8]) / 3) : col); for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
}
const ball = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => new T.SphereGeometry(r, ...(r < .36 ? [8, 5] : r < .8 ? [12, 8] : [18, 12])).scale(sx, sy, sz).translate(x, y, z);
const tube = (a, b, h, y, n = 24) => new T.CylinderGeometry(a, b, h, n).translate(0, y, 0);
const hoop = (R, r, y = 0) => new T.TorusGeometry(R, r, 10, 32).rotateX(-Math.PI / 2).translate(0, y, 0);
const stripes = (n, ...cols) => (x, y, z) => cols[Math.floor((Math.atan2(z, x) / TAU + 1) * n + 1e-6) % cols.length];
const around = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * TAU, i));
const starShape = (R, r, n = 5) => { const s = new T.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + Math.PI / 2, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return s; };
const puffy = (s, d = .3, b = .22) => flat(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4 }));
const PROPS = {
  tent: (a = '#ef3f34', b = '#fff6e0') => build([[tube(2, 2, 1.3, .65, 48), stripes(12, a, b)], [new T.ConeGeometry(2.5, 1.9, 48, 1, true).translate(0, 2.2, 0), stripes(12, a, b)], ...around(24, (t, i) => [ball(.33, Math.cos(t) * 2.4, 1.25, Math.sin(t) * 2.4, 1, .6, 1), i % 2 ? a : b]), [ball(.3, 0, 3.3, 0), '#ffc42e']]),
  umbrella: (a = '#ef3f34', b = '#fff6e0') => build([[new T.SphereGeometry(2.3, 32, 8, 0, TAU, 0, 1.05).scale(1, .75, 1).translate(0, .75, 0), stripes(8, a, b)], [tube(.08, .08, 1.6, .8, 8), '#fff'], [ball(.18, 0, 2.55, 0), b]]),
  donut: (icing = '#ff7fb8') => build([[hoop(1.05, .6, .6), '#e0a35a'], [new T.TorusGeometry(1.05, .62, 10, 32).scale(1, 1, .9).rotateX(-Math.PI / 2).translate(0, .72, 0), (x, y) => y > .72 ? icing : '#e0a35a'], ...around(16, (t, i) => { const r = 1.05 + (i % 3 - 1) * .28; return [new T.CapsuleGeometry(.07, .2, 2, 5).rotateZ(Math.PI / 2).rotateY(i * 2.3).translate(Math.cos(t) * r, 1.3 - Math.abs(i % 3 - 1) * .07, Math.sin(t) * r), ['#ffd730', '#35c9e6', '#fff', '#8c45d8'][i % 4]]; })]),
  cookie: () => build([[tube(1.35, 1.45, .45, .3, 28), '#d99a55'], ...around(9, (t, i) => [ball(.2, Math.cos(t * 2.4) * (.3 + i * .1), .55, Math.sin(t * 2.4) * (.3 + i * .1), 1, .6, 1), '#5a3322'])]),
  candy: (a = '#ef3f34', b = '#fff') => build([[new T.CylinderGeometry(1, 1, .6, 48, 1).translate(0, .4, 0), stripes(12, a, b)], [new T.RingGeometry(0, 1, 36, 6).rotateX(-Math.PI / 2).translate(0, .71, 0), (x, y, z) => stripes(6, a, b)(x * Math.cos(Math.hypot(x, z) * 1.6) - z * Math.sin(Math.hypot(x, z) * 1.6), 0, x * Math.sin(Math.hypot(x, z) * 1.6) + z * Math.cos(Math.hypot(x, z) * 1.6))], ...[-1, 1].map(s => [new T.ConeGeometry(.62, .9, 5).scale(1, 1, .5).rotateZ(s * Math.PI / 2).translate(s * 1.4, .4, 0), a])]),
  tree: (a = '#3fb553', b = '#2b9a48', c = '#6ccf5a') => build([[tube(.28, .38, 1, .5, 10), '#8a5a3a'], ...[[0, 1.9, 0, 1.35, a], [-.85, 1.5, .4, .95, b], [.9, 1.5, .3, .95, b], [.1, 1.45, -.9, .95, b], [-.3, 2.5, .25, .8, c], [.5, 2.2, .5, .6, c]].map(([x, y, z, r, k]) => [new T.IcosahedronGeometry(r, 1).translate(x, y, z), k])]),
  mushroom: (a = '#ef3f34') => build([[tube(.45, .6, 1.1, .5, 16), '#fff1d8'], [new T.SphereGeometry(1.5, 28, 10, 0, TAU, 0, Math.PI / 2).scale(1, .85, 1).translate(0, .85, 0), a], ...[[0, 2.08, 0, .34], [.8, 1.72, .3, .27], [-.6, 1.72, .65, .3], [-.7, 1.75, -.5, .24], [.35, 1.7, -.85, .27], [.25, 1.5, 1.1, .2]].map(([x, y, z, r]) => [ball(r, x, y, z, 1, .5, 1), '#fff'])]),
  flower: (a = '#ff7fb8', b = '#ffd730') => build([...around(6, t => [ball(.5, Math.cos(t) * .68, .5, Math.sin(t) * .68, 1, .4, 1), a]), [ball(.42, 0, .6, 0, 1, .6, 1), b]]),
  cloud: (a = '#ffffff') => build([[0, .8, 0, 1.3], [-1.4, .6, .2, .95], [1.4, .6, .15, 1], [.6, .7, -.7, .9], [-.6, .7, -.6, .85], [2.3, .4, .3, .6], [-2.2, .4, .3, .55]].map(([x, y, z, r]) => [ball(r, x, y, z, 1, .8, 1), a])),
  balloon: (a = '#ef3f34', b = '#ffd730') => build([[new T.SphereGeometry(1.7, 32, 20).scale(1, 1.12, 1).translate(0, 3, 0), stripes(8, a, b)], [tube(.35, .28, .45, .3, 12), '#a8683c'], [tube(.5, .3, .3, 1.25, 16), a]]),
  star: (a = '#ffd730') => build([[puffy(starShape(1.2, .6)), a]]),
  starfish: (a = '#ff8a5c') => build([[puffy(starShape(1.15, .42), .15, .28), a], ...around(5, t => [ball(.1, Math.cos(t + Math.PI / 2) * .7, .44, -Math.sin(t + Math.PI / 2) * .7), '#ffd9b0'])]),
  planet: (a = '#ff8a5c', b = '#ffd9a0') => build([[ball(1.35, 0, 1.5, 0), (x, y, z) => Math.floor((z + x * .45 + 8) * 2.1) % 2 ? a : b], [new T.TorusGeometry(2.05, .2, 8, 56).scale(1, 1, .3).rotateX(-.42).rotateY(.1).rotateZ(-.42).translate(0, 1.5, 0), '#fff1c4']]),
  crystal: (a = '#7de3ff', b = '#b79bff') => build([[0, 0, 1.6, .7], [.75, .3, 1, .45], [-.7, .35, .9, .42]].map(([x, z, h, r], i) => [new T.ConeGeometry(r, h * 1.6, 6).translate(x, h * .8, z).toNonIndexed(), i ? b : a])),
  moon: () => build([[ball(1.7, 0, 1.2, 0, 1, .8, 1), '#ffeec2'], ...[[.5, .5, .4], [-.6, .3, .3], [.1, -.7, .26], [-.35, 1.05, .2]].map(([x, z, r]) => [ball(r, x, 1.2 + 1.36 * Math.sqrt(1 - (x * x + z * z) / 2.89) - .02, z, 1, .22, 1), '#e9cf95'])]),
  duck: () => build([[ball(1, 0, .75, .1, 1, .8, 1.25), '#ffd730'], [ball(.68, 0, 1.7, -.65), '#ffd730'], [ball(.32, 0, 1.6, -1.3, 1.1, .5, 1), '#ff8a1c'], [ball(.11, -.36, 2, -1.1), '#231338'], [ball(.11, .36, 2, -1.1), '#231338'], [ball(.4, 0, 1.15, 1.25, .8, .8, 1), '#ffc21a'], ...[-1, 1].map(s => [ball(.55, s * .85, .95, .25, .4, .6, 1.1), '#ffc21a'])]),
  buoy: (a = '#ef3f34') => build([[hoop(1.15, .46, .45), stripes(8, a, '#fff')]]),
  fish: (a = '#ff8a1c', b = '#ffd730') => build([[ball(1, 0, .6, 0, 1.35, .6, .85), (x) => Math.floor(x * 1.6 + 8) % 2 ? a : b], [new T.ConeGeometry(.75, 1, 4).scale(1, 1, .35).rotateX(Math.PI / 2).rotateY(-Math.PI / 2).translate(1.65, .6, 0), a], [ball(.24, -.85, .95, .25), '#fff'], [ball(.13, -.95, 1.12, .27), '#231338']]),
  palm: () => build([[tube(.2, .34, 2.2, 1.1, 10), '#a8743f'], ...around(8, t => [ball(1, 1.15, 0, 0, 1.25, .14, .36).rotateZ(-.35).rotateY(t).translate(0, 2.55, 0), t % 1.6 < .8 ? '#38b35a' : '#5fcf62']), ...around(3, t => [ball(.28, Math.cos(t) * .3, 2.3, Math.sin(t) * .3), '#8a4f2c'])]),
  yarn: (a = '#8c45d8', b = '#b27bf0') => build([[ball(1.25, 0, 1.2, 0), a], ...[[.3, 0], [.9, .6], [1.5, 1.3], [.5, 2.1], [1.2, 2.8]].map(([p, q]) => [new T.TorusGeometry(1.22, .1, 5, 26).rotateX(p).rotateY(q).translate(0, 1.2, 0), b])]),
};
const COLORS = { // colour variants, picked in turn
  tent: [['#ef3f34'], ['#2b7bea'], ['#8c45d8', '#ffd730']], umbrella: [['#ef3f34'], ['#1fa6c9'], ['#ff8a1c', '#fff6e0'], ['#e0569a']], donut: [['#ff7fb8'], ['#7b4a36'], ['#8fe0d6'], ['#c99bff']], cookie: [[]], candy: [['#ef3f34'], ['#2fb3a5'], ['#ff8a1c', '#fff2c0'], ['#8c45d8']],
  tree: [[], ['#58c04c', '#39a545', '#92d95a']], mushroom: [['#ef3f34'], ['#ff8a1c'], ['#a04fd8']], flower: [['#ff7fb8'], ['#fff', '#ffb52a'], ['#9a6bff'], ['#ff5a4a']], cloud: [[]], balloon: [['#ef3f34'], ['#2b7bea', '#fff6e0'], ['#2fb350', '#fff6e0'], ['#ff7fb8', '#8c45d8']],
  star: [['#ffd730'], ['#ff9ad0'], ['#8fe6ff']], starfish: [['#ff8a5c'], ['#ff6f91']], planet: [[], ['#5ec9ff', '#c9f0ff'], ['#ff7fb8', '#ffd0e6']], crystal: [[], ['#ff9ad0', '#ffd0ee']], moon: [[]], duck: [[]], buoy: [['#ef3f34'], ['#ff8a1c']], fish: [[], ['#ef3f34', '#fff'], ['#2b7bea', '#ffd730']], palm: [[]], yarn: [[], ['#ef3f34', '#ff7d6e'], ['#1fa6a0', '#5fd6cc'], ['#ff8a1c', '#ffbe6b']] };
const SWAY = { balloon: 1, cloud: 1, duck: 1, buoy: 1, fish: 1, planet: 1, star: .6 }; // things that float bob more

/* ---------- places ---------- */
const PLACES = {
  sweets: { bg: '#ff9fc2', two: '#ffb9d3', deep: '#c85f8b', edge: '#e0608f', tile: 'gingham', big: ['donut', 'candy', 'cookie'], small: ['candy', 'cookie'], n: 'pink' },
  picnic: { bg: '#5fd0c6', two: '#86e0d7', deep: '#2b958d', edge: '#1c8f94', tile: 'gingham', big: ['umbrella', 'donut', 'cookie'], small: ['flower', 'cookie'] },
  beach: { bg: '#ffd98c', two: '#ffcc6e', deep: '#c99433', edge: '#f09a3e', tile: 'sand', big: ['umbrella', 'palm', 'buoy'], small: ['starfish', 'starfish'] },
  sea: { bg: '#3fbfe6', two: '#7fdcf5', deep: '#1c81a8', edge: '#1769b0', tile: 'waves', big: ['duck', 'buoy', 'fish'], small: ['fish', 'starfish'] },
  forest: { bg: '#8ccf4e', two: '#a5dd62', deep: '#548f26', edge: '#2f8a45', tile: 'grass', big: ['tree', 'mushroom', 'tree'], small: ['mushroom', 'flower'] },
  dusk: { bg: '#8f6fe0', two: '#c398f5', deep: '#5a3ea8', edge: '#e0578c', tile: 'waves', big: ['palm', 'duck', 'cloud'], small: ['star', 'buoy'] },
  meadow: { bg: '#a9dc5c', two: '#bfe877', deep: '#6c9f2c', edge: '#45a85a', tile: 'grass', big: ['tree', 'flower', 'cloud'], small: ['flower', 'flower'] },
  space: { bg: '#3a2f86', two: '#5a4bb0', deep: '#1d1550', edge: '#170f45', tile: 'stars', big: ['planet', 'moon', 'crystal'], small: ['star', 'crystal'], dark: 1 },
  cosy: { bg: '#ffa98c', two: '#ffbda3', deep: '#cc6446', edge: '#e0604f', tile: 'gingham', big: ['yarn', 'fish', 'yarn'], small: ['yarn', 'star'] },
  sky: { bg: '#7cc6ff', two: '#a9dbff', deep: '#3f86c4', edge: '#3f86e8', tile: 'burst', big: ['cloud', 'balloon', 'cloud'], small: ['cloud', 'star'] },
  garden: { bg: '#c9a6ff', two: '#d9c0ff', deep: '#8566c9', edge: '#8a55d6', tile: 'gingham', big: ['tree', 'mushroom', 'flower'], small: ['flower', 'flower'] },
  fair: { bg: '#3d2a80', two: '#57409f', deep: '#1f1450', edge: '#160c3f', tile: 'burst', big: ['tent', 'balloon', 'tent'], small: ['star', 'candy'], dark: 1 },
};
const ORDER = ['sweets', 'picnic', 'beach', 'sea', 'forest', 'dusk', 'meadow', 'space', 'cosy', 'sky', 'garden', 'fair'], placeOf = n => PLACES[ORDER[n % 12]];

/* ---------- the deep: a living scene far below the board, a function so it exists before the ground does ---------- */
function deepMat() { return new T.ShaderMaterial({ uniforms: { t: { value: 0 }, kind: { value: 0 }, lo: { value: new T.Color() }, mid: { value: new T.Color() }, hi: { value: new T.Color() }, two: { value: new T.Color() }, edge: { value: new T.Color() } },
  vertexShader: 'varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `varying vec2 p;uniform float t,kind;uniform vec3 lo,mid,hi,two,edge;
  float hs(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
  float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 q){return .53*ns(q)+.28*ns(q*2.03+7.1)+.14*ns(q*4.1+3.3);}
  float net(vec2 u,float s){vec2 q=mod(u*6.2832,6.2832)-250.,i=q;float c=1.;for(int n=0;n<4;n++){float k=s*(1.-3.5/float(n+1));i=q+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(q.x/(sin(i.x+k)/.005),q.y/(cos(i.y+k)/.005)));}c=1.17-pow(c/4.,1.4);return pow(abs(c),8.);}
  void main(){vec2 q=p-vec2(-6.,-5.);float d=length(p-vec2(0.,6.)),near=exp(-dot(q,q)/780.);vec3 c=mix(lo,mid,near);
    float fog=fb(p*.055+vec2(t*.012,-t*.008));c=mix(c,two,.55*smoothstep(.35,.8,fb(p*.035+9.)));c*=.65+.8*fog;
    if(kind<.5){float a=net(p/26.+fog*.12,t*.32+20.),b=net(p/15.+4.,t*.26);c+=hi*(a*.5+b*.12)*(.35+.9*near);
      float ray=pow(ns(vec2(dot(p,vec2(.83,-.55))*.16+t*.03,2.)),3.);c+=hi*ray*.3*smoothstep(46.,-20.,dot(p,vec2(.55,.83)));}
    else if(kind<1.5){c+=two*pow(fb(p*.07+fog*1.6),3.)*2.4;for(float k=1.;k<3.;k++){vec2 g=p*(.55*k),i=floor(g),f=fract(g)-.5;float h=hs(i+k*17.);vec2 o=vec2(hs(i+3.),hs(i+8.))*.6-.3;c+=hi*step(.86,h)*smoothstep(.11,.0,length(f-o))*(.5+h);}}
    else{float w=fb(p*.05+vec2(fog*2.2,t*.015));c+=hi*pow(smoothstep(.3,.85,w),2.)*.34;c+=hi*.05*smoothstep(.018,.0,abs(fract(w*7.)-.5)*.12);}
    c=mix(c,edge,smoothstep(26.,62.,d));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` }); }

/* ---------- ground ---------- */
const TILES = {
  gingham: (x, p) => { x.fillStyle = p.bg; x.fillRect(0, 0, 256, 256); x.fillStyle = p.two; x.globalAlpha = .75; x.fillRect(0, 0, 128, 256); x.fillRect(0, 0, 256, 128); },
  waves: (x, p) => { x.fillStyle = p.bg; x.fillRect(0, 0, 256, 256); x.strokeStyle = p.two; x.lineWidth = 11; x.lineCap = 'round'; x.globalAlpha = .6; for (const [a, b] of [[20, 64], [148, 192]]) { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 22, b - 26, a + 44, b); x.quadraticCurveTo(a + 66, b + 26, a + 88, b); x.stroke(); } },
  grass: (x, p) => { x.fillStyle = p.bg; x.fillRect(0, 0, 256, 256); x.fillStyle = p.two; x.fillRect(0, 0, 128, 256); x.strokeStyle = p.deep; x.lineWidth = 6; x.lineCap = 'round'; x.globalAlpha = .3; for (const [a, b] of [[50, 60], [180, 130], [90, 200], [220, 230]]) for (const d of [-9, 0, 9]) { x.beginPath(); x.moveTo(a + d * .5, b); x.lineTo(a + d * 1.4, b - 17 + Math.abs(d)); x.stroke(); } },
  sand: (x, p) => { x.fillStyle = p.bg; x.fillRect(0, 0, 256, 256); const R = rng(5); x.fillStyle = p.deep; x.globalAlpha = .3; for (let i = 0; i < 46; i++) { x.beginPath(); x.arc(8 + R() * 240, 8 + R() * 240, 1.5 + R() * 2.5, 0, 7); x.fill(); } x.fillStyle = '#fff'; x.globalAlpha = .5; for (let i = 0; i < 24; i++) { x.beginPath(); x.arc(8 + R() * 240, 8 + R() * 240, 1.5 + R() * 2.5, 0, 7); x.fill(); } },
  stars: (x, p) => { x.fillStyle = p.bg; x.fillRect(0, 0, 256, 256); const R = rng(11); x.fillStyle = '#fff'; for (let i = 0; i < 34; i++) { x.globalAlpha = .25 + R() * .7; x.beginPath(); x.arc(6 + R() * 244, 6 + R() * 244, .9 + R() * R() * 4, 0, 7); x.fill(); } },
  burst: (x, p, w) => { x.fillStyle = p.bg; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2); x.fillStyle = p.two; x.globalAlpha = .7; for (let i = 0; i < 20; i++) { x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, w, i / 10 * Math.PI, (i + .5) / 10 * Math.PI); x.fill(); } },
};
const cache = {}, R0 = 80, groundMat = TECH ? deepMat() : new T.MeshLambertMaterial(), ground = new T.Mesh(flat(new T.CircleGeometry(R0, 48)), groundMat); ground.position.y = TECH ? -9 : -.03; ground.receiveShadow = true; S.add(ground);
const rim = new T.Mesh(flat(new T.PlaneGeometry(110, 110)), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex(canvas(256, 256, x => { const g = x.createRadialGradient(128, 128, 34, 128, 128, 112); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); })) })); rim.position.set(0, -.02, 4); rim.renderOrder = -1; S.add(rim);
const pad = new T.InstancedMesh(flat(new T.PlaneGeometry(1, 1)), new T.MeshBasicMaterial({ ...(TECH ? { color: '#fff', opacity: .3, blending: T.AdditiveBlending } : { color: '#1c0b33', opacity: .34 }), transparent: true, depthWrite: false, map: tex(canvas(64, 64, x => { const g = x.createRadialGradient(32, 32, 6, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); })) }), 90); pad.frustumCulled = false; pad.count = 0; S.add(pad);

/* ---------- placing ---------- */
// modern look: the same props as holograms
const propMat = !TECH ? std('#fff', .42, 0, .5, { vertexColors: true }) : new T.ShaderMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { acc: { value: new T.Color() } },
  vertexShader: 'varying vec3 vC,vN,vV;varying float vY;void main(){mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vY=w.y;vC=color;vN=normalize(mat3(viewMatrix)*mat3(m)*normal);vec4 v=viewMatrix*w;vV=-normalize(v.xyz);gl_Position=projectionMatrix*v;}',
  fragmentShader: 'uniform vec3 acc;varying vec3 vC,vN,vV;varying float vY;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),1.7);float s=.62+.38*smoothstep(.25,.5,abs(fract(vY*4.5)-.5));gl_FragColor=vec4(mix(acc,vC,.55)*s,(.07+.6*f));\n#include <colorspace_fragment>\n}' }),
  geos = {}, D = new T.Object3D(), V = new T.Vector3();
let place = PLACES.sweets, seed = 1, meshes = [], items = [];
function setToy(n) { place = placeOf(n); seed = n * 97 + 13; const key = place.tile + place.bg; if (!cache[key]) { const w = place.tile === 'burst' ? 1024 : 256, t = cache[key] = tex(canvas(w, w, x => TILES[place.tile](x, place, w))); if (w === 256) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(R0 * 2 / 7, R0 * 2 / 7); } }
  groundMat.map = cache[key]; groundMat.needsUpdate = true; ground.rotation.y = 0; rim.material.color.set(place.edge); rim.material.opacity = place.dark ? .85 : .5; S.background.set(place.edge); return place; }
// small life around the board: fish and bubbles under water, drifting sparks elsewhere
const life = TECH && (() => { const fg = new T.BufferGeometry(), o = [[0, -1.25], [.3, -.75], [.38, -.1], [.22, .55], [.06, .95], [.42, 1.5], [0, 1.3], [-.42, 1.5], [-.06, .95], [-.22, .55], [-.38, -.1], [-.3, -.75]], P = [], q = o.length; for (let k = 0; k < q; k++) { const a = o[k], b = o[(k + 1) % q]; P.push(0, .12, .1, b[0], 0, b[1], a[0], 0, a[1]); } fg.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  const fishMat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: { value: 0 }, col: { value: new T.Color() }, hi: { value: new T.Color() } }, vertexShader: 'uniform float t;varying float k;void main(){vec3 p=position;float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z;p.x+=sin(t*5.-p.z*2.2+ph)*.13*(p.z+1.3);k=position.y*8.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(p,1.);}', fragmentShader: 'uniform vec3 col,hi;varying float k;void main(){gl_FragColor=vec4(mix(col,hi,k*.8),1.);\n#include <colorspace_fragment>\n}' });
  const fish = new T.InstancedMesh(fg, fishMat, 26), dots = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { col: { value: new T.Color() }, ring: { value: 1 } }, vertexShader: 'varying vec2 v;varying float f;void main(){v=uv*2.-1.;vec4 c=viewMatrix*modelMatrix*vec4(instanceMatrix[3].xyz,1.);f=instanceMatrix[1].y;c.xy+=position.xy*instanceMatrix[0].x;gl_Position=projectionMatrix*c;}', fragmentShader: 'varying vec2 v;varying float f;uniform vec3 col;uniform float ring;void main(){float r=length(v);if(r>1.)discard;float b=mix(pow(1.-r,2.4),smoothstep(.55,.93,r)*smoothstep(1.,.95,r)*.75+.05+.9*smoothstep(.24,.0,length(v-vec2(-.38,.42))),ring);gl_FragColor=vec4(col*b*f,1.);\n#include <colorspace_fragment>\n}' }), 46);
  for (const m of [fish, dots]) { m.frustumCulled = false; S.add(m); } dots.renderOrder = 1;
  const A = Array.from({ length: 26 }, (_, i) => { const g = Math.floor(i / 7), k = i % 7; return { r: 17.5 + g * 4.2 + (k % 3) * 1.1, a: g * 1.9 + k * .13 + (k % 2) * .05, w: (g % 2 ? -1 : 1) * (.05 + .012 * g), y: -4.5 - g * .8, s: .62 + (k * 37 % 10) / 18, z: g * 1.7 }; }), B = Array.from({ length: 46 }, (_, i) => ({ x: Math.sin(i * 91.7) * 24, z: 6 + Math.cos(i * 47.3) * 26, h: (i * .618) % 1, v: .02 + (i * 7 % 10) / 380, s: .22 + (i * 13 % 10) / 16 })), O = new T.Object3D(), M = new T.Matrix4(); let water = true;
  return { fish, dots, set(w, col, hi) { water = w; fish.visible = w; fishMat.uniforms.col.value.set(col); fishMat.uniforms.hi.value.set(hi); dots.material.uniforms.col.value.set(hi); dots.material.uniforms.ring.value = w ? 1 : 0; this.tick(0); },
    tick(t) { fishMat.uniforms.t.value = t; if (water) { A.forEach((f, i) => { const a = f.a + t * f.w, R = f.r + Math.sin(a * 3 + f.z) * 1.6; O.position.set(Math.cos(a) * R, f.y, 5 + Math.sin(a) * R * 1.25); O.rotation.y = -a + (f.w > 0 ? Math.PI : 0); O.scale.setScalar(f.s); O.updateMatrix(); fish.setMatrixAt(i, O.matrix); }); fish.instanceMatrix.needsUpdate = true; }
      B.forEach((b, i) => { const k = (b.h + t * b.v) % 1, s = b.s * (water ? 1 : 1.5); M.makeScale(s, Math.sin(k * Math.PI) * (water ? .8 : .55), 1).setPosition(b.x + Math.sin(t * .5 + i) * .5, -8 + k * 7.5, b.z); dots.setMatrixAt(i, M); }); dots.instanceMatrix.needsUpdate = true; } }; })();
function setTech(n) { const p0 = placeOf(n), q = {}, U = groundMat.uniforms; new T.Color(p0.bg).getHSL(q, T.SRGBColorSpace); const h = q.h; place = { ...p0, bg: hsl(h, .5, .13), deep: hsl(h, .5, .06), edge: hsl(h, .6, .035), acc: hsl(h, .95, .72), dark: 1, tile: '' }; seed = n * 97 + 13; const wet = p0.tile === 'waves';
  U.kind.value = wet ? 0 : p0.tile === 'stars' ? 1 : 2; U.lo.value.set(hsl((h + .06) % 1, .75, .12)); U.mid.value.set(hsl(h, .8, .33)); U.two.value.set(hsl((h + (wet ? .09 : .14)) % 1, .75, .24)); U.hi.value.set(hsl(h, .85, .74)); U.edge.value.set(place.edge);
  life.set(wet, hsl((h + .03) % 1, .7, .2), hsl(h, .8, .7)); rim.visible = false; S.background.set(place.edge); pad.material.color.set(place.acc); return place; }
// free: is this point of the world clear of the toy, and its picture on screen clear of the buttons?
function lay(cam, w, h, rects) {
  meshes.forEach(m => { S.remove(m); m.dispose(); }); meshes = []; items = []; const R = rng(seed), px = (x, y, z) => { V.set(x, y, z).project(cam); return [(V.x + 1) / 2 * w, (1 - V.y) / 2 * h]; }, unit = Math.abs(px(1, 0, 6)[0] - px(0, 0, 6)[0]);
  const clear = (x, z, r) => { const X = Math.abs(x); if (X < 12.9 + r && Math.abs(z) < 12.9 + r) return false; if (X < 12.2 + r && z > 0 && z < 17.2 + r) return false; if (X < 8.4 + r && z > 0) return false;
    const [a, b] = px(x, r * .5, z), q = r * unit; if (a < -q || a > w + q || b < -q || b > h + q * 1.5) return false; return !rects.some(k => a > k.left - q && a < k.right + q && b > k.top - q && b < k.bottom + q); };
  const put = (kinds, r, gap, tries, cap) => { let c = 0; for (let t = 0; t < tries && c < cap; t++) { const x = (R() * 2 - 1) * 44, z = -30 + R() * 80, s = r * (.85 + R() * .4); if (!clear(x, z, s) || items.some(i => Math.hypot(i.x - x, i.z - z) < (i.r + s) * gap)) continue; const kind = kinds[c % kinds.length], v = COLORS[kind]; items.push({ kind, v: Math.floor(R() * v.length), x, z, r: s, s: s / ({ cloud: 2.4, balloon: 1.8, tent: 2.5, umbrella: 2.2, palm: 2.1, flower: 1.15, star: 1.25, starfish: 1.25, crystal: 1.2, planet: 2 }[kind] || 1.6), a: (R() - .5) * 1.1 + (kind === 'duck' ? Math.PI + (R() < .5 ? .7 : -.7) : 0), p: R() * 6 }); c++; } };
  if (!TECH) { put(place.big, 2.3, 1.02, 2600, 34); put(place.small, .95, 1.1, 1500, 34); }
  const by = {}; items.forEach(i => (by[i.kind + i.v] = by[i.kind + i.v] || []).push(i));
  for (const k in by) { const l = by[k], i = l[0], g = geos[k] = geos[k] || PROPS[i.kind](...COLORS[i.kind][i.v]), m = new T.InstancedMesh(g, propMat, l.length); m.frustumCulled = false; l.forEach((q, n) => { q.m = m; q.k = n; }); S.add(m); meshes.push(m); }
  pad.count = items.length; items.forEach((i, n) => { D.position.set(i.x + .35, .0 + n * 1e-4, i.z + .3); D.rotation.set(0, 0, 0); D.scale.setScalar(i.r * 2.9); D.updateMatrix(); pad.setMatrixAt(n, D.matrix); }); pad.instanceMatrix.needsUpdate = true; tick(0, 0, true);
}
function tick(dt, clock, still) { if (TECH) { if (!still) { groundMat.uniforms.t.value = clock; life.tick(clock); } return; } if (still === undefined && !dt) return; if (place.tile === 'burst') ground.rotation.y += dt * .015;
  for (const i of items) { const f = SWAY[i.kind] || 0, w = still ? 0 : Math.sin(clock * (f ? 1.3 : 1.9) + i.p); D.position.set(i.x, f ? .25 * (1 + w) * f : 0, i.z); D.rotation.set(.34 + (f ? .05 * w : 0), i.a + (f ? .12 * w : 0), f ? 0 : .045 * w); D.scale.setScalar(i.s); D.updateMatrix(); i.m.setMatrixAt(i.k, D.matrix); } meshes.forEach(m => m.instanceMatrix.needsUpdate = true); }
return { set: TECH ? setTech : setToy, lay, tick, placeOf };
};
