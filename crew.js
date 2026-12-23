/* Merry-Go-Boom: who does the shooting. Every kind faces -z, wears its colour on `tint` and is seen mostly from above,
   so the faces look up at the player. The number sits on a badge at the back, clear of the face.
   tint: the coloured part. trim: painted details. brass: lights (modern) or gold (toy). eyes: the part that blinks. glass: a clear dome. */
window.Crew = (T, { merge, flat, rr, side, TECH }) => {
const PI = Math.PI, lathe = (pts, n = 48) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
const egg = (r, x, y, z, sx = 1, sy = 1, sz = 1, turn = 0) => new T.SphereGeometry(r, r > .5 ? 32 : r > .25 ? 22 : 12, r > .5 ? 20 : r > .25 ? 14 : 8).scale(sx, sy, sz).rotateY(turn).translate(x, y, z);
const hoop = (R, r, x, y, z, n = 40) => new T.TorusGeometry(R, r, 10, n).rotateX(-PI / 2).translate(x, y, z), rod = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n);
const round = (w, d, r) => { const P = []; for (let c = 0; c < 4; c++) { const sx = [1, -1, -1, 1][c], sy = [1, 1, -1, -1][c]; for (let i = 0; i <= 8; i++) { const a = (c + i / 8) * PI / 2; P.push(new T.Vector2(sx * (w / 2 - r) + Math.cos(a) * r, sy * (d / 2 - r) + Math.sin(a) * r)); } } return new T.Shape(P); };
const slab = (w, h, d, r, x, y, z, b = .05) => flat(new T.ExtrudeGeometry(round(w - 2 * b, d - 2 * b, Math.max(.02, Math.min(r - b, w / 2 - b - .005, d / 2 - b - .005))), { depth: h, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 8 })).translate(x, y, z);
const around = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 2 * PI, i));
const line = (pts, r, n = 20) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, 8);
// a smile drawn on a rounded head: c centre, s half sizes, from angle a to b, at distance q from (0, z0)
const smile = (c, s, z0, w, d, r) => { const P = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * 2 - 1, x = t * w, z = z0 + d * (1 - t * t), k = Math.max(0, 1 - ((x - c[0]) / s[0]) ** 2 - ((z - c[2]) / s[2]) ** 2); P.push([x, c[1] + s[1] * Math.sqrt(k) + r * .25, z]); } return [line(P, r), ...[0, 8].map(i => new T.SphereGeometry(r * 1.05, 8, 6).translate(...P[i]))]; };
// the colour's stamp sits in the corners
const stamped = g => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 1.56, -p.getZ(i) / 1.56); return g; };
// an eye that looks up: white, iris, pupil, and two glints that make it look wet
const eyeball = (r, x, iris, look = -.12, pupil = .56) => [[egg(r, x, 0, 0, 1, .82, 1), '#ffffff'], [egg(r * .74, x * .97, r * .34, look * r, 1, .7, 1), iris], [egg(r * pupil, x * .97, r * .54, look * r * 1.15, 1, .62, 1), '#0c0a18'], [egg(r * .22, x * .97 - r * .24, r * .87, look * r - r * .26, 1, .5, 1), '#ffffff'], [egg(r * .11, x * .97 + r * .22, r * .87, look * r + r * .2, 1, .5, 1), '#ffffff']];
const NUM = [1.3, .98, 2.05];

return {
  saucer: { name: 'Saucers', word: 'saucer', eye: [0, 1.6, -.5], num: NUM,
    make: () => { const head = [0, 1.22, -.42], hs = [.66, .42, .56]; return {
      tint: stamped(merge([[lathe([[.2, .3], [.8, .34], [1.2, .47], [1.42, .62], [1.46, .69], [1.38, .78], [1.16, .88], [.9, .96], [.72, 1.0], [0, 1.0]], 64), '#fff'], ...side.map(s => [egg(.32, s * 1.2, .52, .88, .8, .66, 1.25, s * .5), '#fff'])])),
      trim: merge([[lathe([[0, .1], [.55, .12], [1.0, .32], [1.36, .58]], 48), '#1b2440'], [hoop(1.44, .03, 0, .68, 0, 64), '#f2f6ff'],
        [hoop(.72, .05, 0, 1.0, -.36, 48), '#e9effc'], [rod(.71, .71, .05, 40).translate(0, .99, -.36), '#241a4a'],
        ...side.flatMap(s => [[egg(.19, s * 1.36, .5, 1.16, .9, .7, .8, s * .5), '#e9f0ff']]),
        [egg(1, ...head, ...hs), '#8fe83f'], [egg(.42, 0, 1.3, -.62, 1.15, .84, .7), '#b4fb6a'],
        ...side.flatMap(s => [[line([[s * .28, 1.5, -.78], [s * .42, 1.72, -.98], [s * .6, 1.78, -1.14]], .035, 10), '#8fe83f'], [egg(.12, s * .43, 1.47, -.2, 1.1, .4, .75), '#ff9ac0'], [egg(.16, s * .3, 1.14, .16, 1, .7, .8), '#8fe83f']]),
        ...smile(head, hs, -.2, .17, .1, .026).map(g => [g, '#1d3a10'])]),
      brass: merge([...around(12, t => [egg(.075, 0, 0, 0, .7, .55, 1.2).rotateY(-t).translate(Math.cos(t) * 1.27, .83, Math.sin(t) * 1.27), '#fff'])]),
      glow: merge(side.map(s => [egg(.095, s * .6, 1.78, -1.14), '#ff7ac0'])),
      eyes: merge(side.flatMap(s => [[egg(.235, s * .25, 0, 0, .78, .5, 1.12, -s * .45), '#0b0a1c'], [egg(.15, s * .25, .05, .04, .75, .5, 1, -s * .45), '#3a2a86'], [egg(.07, s * .25 - .05, .11, -.1, 1, .5, 1), '#ffffff'], [egg(.035, s * .25 + .05, .11, .08, 1, .5, 1), '#ffffff']])),
      glass: new T.SphereGeometry(.72, 40, 18, 0, 2 * PI, 0, PI / 2).scale(1, 1.02, 1).translate(0, 1.0, -.36) }; },
    // it hovers, leans into the ride and spins its lights while it works
    move: (v, t, dt) => { const on = v.mode === 't'; v.body.position.y += .14 + .06 * Math.sin(t * 2.6 + v.seed); v.body.rotation.x += on ? -.1 : 0; v.body.rotation.z += (on ? .1 : .05) * Math.sin(t * (on ? 4 : 1.7) + v.seed); if (on) v.brass.rotation.y -= dt * 2.5; } },

  frog: { name: 'Frogs', word: 'frog', eye: [0, 1.3, -.74], num: [1.3, 1.0, 2.05],
    make: () => { const c = [0, .74, -.36], s0 = [1.1, .6, .84]; return {
      tint: stamped(merge([[egg(1.02, 0, .56, .3, 1.02, .6, .98), '#fff'], [egg(1, ...c, ...s0), '#fff'], ...side.flatMap(s => [[egg(.45, s * .58, 1.12, -.74, 1, .95, 1), '#fff'], [egg(.54, s * 1.02, .42, .62, .68, .62, 1.15, s * .5), '#fff'], [egg(.25, s * 1.12, .24, -.12, 1.3, .6, .8, s * .35), '#fff'],
        ...[-.32, 0, .32].flatMap(a => [[egg(.12, s * (1.36 + .1 * Math.cos(a * 4)), .12, -.24 + a * .62, 1.25, .6, .9), '#fff'], [egg(.14, s * 1.24 + a * .62, .1, 1.16 + .08 * Math.cos(a * 3), 1, .6, 1.1), '#fff']])])])),
      trim: merge([...smile(c, s0, -.32, .66, .32, .042).map(g => [g, '#1a1030']), ...side.flatMap(s => [[egg(.2, s * .82, 1.02, -.14, 1.05, .45, .72), '#ff8fb8'], [egg(.045, s * .11, 1.27, -.78), '#1a1030']]),
        ...side.map(s => [new T.ConeGeometry(.2, .36, 18).rotateZ(s * PI / 2).scale(1, .55, 1).translate(s * .2, 1.16, .36), '#ffc83a']), [egg(.1, 0, 1.2, .36, 1, .8, 1), '#ffe79a']]),
      brass: merge([[egg(.035, 0, 1.28, .34), '#fff']]),
      eyes: merge(side.flatMap(s => eyeball(.38, s * .58, '#ffbe2e'))) }; },
    // it hops round the track, its cheeks puff at every shot
    move: (v, t) => { if (v.mode === 't') { const h = Math.abs(Math.sin(t * 7 + v.seed)); v.body.position.y += .32 * h; v.body.rotation.x += .16 * (h - .5); } v.tint.scale.set(1 + .13 * v.kick, 1, 1 + .06 * v.kick); } },

  monster: { name: 'Monsters', word: 'monster', eye: [0, 1.36, -.52], num: [1.35, 1.04, 2.05],
    make: () => { const c = [0, .68, 0], tuft = (a, el, r, len) => { const g = new T.ConeGeometry(r, len, 7).translate(0, len * .32, 0).rotateZ(-PI / 2 + el).rotateY(-a), R = [Math.cos(el) * .98, Math.sin(el) * .74]; return g.translate(Math.cos(a) * R[0], .62 + R[1], Math.sin(a) * R[0]); }; return {
      tint: stamped(merge([[egg(1.06, ...c, 1, .76, 1), '#fff'], ...around(24, (t, i) => [tuft(t, .02, .2, i % 2 ? .62 : .5), '#fff']), ...around(20, (t, i) => [tuft(t + .15, .42, .19, i % 2 ? .5 : .42), '#fff']), ...around(13, t => [tuft(t, .85, .18, .36), '#fff']).filter((_, i) => { const a = i / 13 * 2 * PI; return Math.sin(a) > -.55; }), ...side.map(s => [egg(.27, s * 1.24, .5, -.6, 1, .8, 1.25, -s * .5), '#fff'])])),
      trim: merge([...side.flatMap(s => Array.from({ length: 9 }, (_, i) => { const a = i / 8 * 1.25; return [egg(.235 - i * .023, s * (.62 + .62 * Math.sin(a)), 1.12 + .1 * i / 8, -.62 - .5 * (1 - Math.cos(a)) - i * .035, 1, 1, 1), i % 2 ? '#8b5be0' : '#fff0cf']; })),
        [egg(.36, 0, 1.4, .24, 1.15, .28, .46), '#2a0f2e'], [egg(.2, 0, 1.44, .32, 1.1, .3, .4), '#ff6f8f'], ...[-.26, -.09, .09, .26].map(x => [new T.ConeGeometry(.07, .17, 4).rotateX(PI / 2).translate(x, 1.5, .2), '#ffffff']), ...side.flatMap(s => [-.13, 0, .13].map(a => [new T.ConeGeometry(.05, .16, 6).rotateX(-PI / 2).translate(s * 1.3 + a, .55, -.96), '#fff3d6']))]),
      brass: merge([[hoop(.57, .05, 0, 1.3, -.52), '#fff']]),
      eyes: merge(eyeball(.56, 0, '#19c8d8', -.04, .42)) }; },
    // it waddles, and its one eye wanders about
    move: (v, t) => { if (v.mode === 't') { v.body.rotation.z += .13 * Math.sin(t * 9 + v.seed); v.body.position.y += .07 * Math.abs(Math.sin(t * 9 + v.seed)); } v.eyes.rotation.set(.24 * Math.sin(t * .9 + v.seed), 0, .34 * Math.sin(t * .63 + v.seed * 2)); } },

  catapult: { name: 'Catapults', word: 'catapult', eye: [0, 1.3, -.9], num: [1.6, .84, 2.0], pivot: [0, .8, -.6],
    make: () => { const wood = '#d58f4a', dark = '#96592a', gold = '#ffcb47'; return {
      // the bucket and its short arms swing round the front bar
      tint: stamped(merge([[slab(1.62, .34, 1.62, .5, 0, .04, 1.0, .14), '#fff'], ...side.map(s => [slab(.24, .16, .9, .08, s * .5, .02, .12), '#fff'])])),
      trim: merge([...side.flatMap(s => [[slab(.26, .26, 2.6, .1, s * 1.0, .32, .02), wood], ...[.84, -.66].flatMap(z => [[new T.TorusGeometry(.4, .1, 10, 28).rotateY(PI / 2).translate(s * 1.3, .46, z), '#4a2c18'], ...[0, 1, 2].map(k => [rod(.045, .045, .76, 8).rotateX(k * PI / 3).translate(s * 1.3, .46, z), wood])]), [slab(.3, .84, .3, .08, s * .94, .34, -.72), dark], [egg(.1, s * 1.0, .66, 1.1), gold], [egg(.1, s * 1.0, .66, .3), gold]]),
        [slab(2.0, .2, .26, .09, 0, .34, 1.16), dark], [slab(2.0, .2, .26, .09, 0, .34, .18), dark], [rod(.25, .25, 2.24, 20).rotateZ(PI / 2).translate(0, 1.06, -.88), wood], ...[-.72, -.6, .6, .72].map(x => [new T.TorusGeometry(.26, .04, 8, 22).rotateY(PI / 2).translate(x, 1.06, -.88), '#fff0cc']),
        ...side.map(s => [slab(.44, .07, .13, .05, 0, 0, 0).rotateZ(-s * .1).rotateY(s * .28).translate(s * .36, 1.62, -1.24), dark]), [line([[-.3, 1.24, -.62], [0, 1.2, -.5], [.3, 1.24, -.62]], .035, 10), '#4a2411']]),
      brass: merge([...side.flatMap(s => [.84, -.66].map(z => [egg(.13, s * 1.4, .46, z, .7, 1, 1), '#fff'])), ...side.map(s => [rod(.2, .2, .1, 18).rotateZ(PI / 2).translate(s * 1.16, 1.06, -.88), '#fff'])]),
      eyes: merge(side.flatMap(s => eyeball(.37, s * .37, '#5fc4ff'))) }; },
    move: (v, t) => { v.tint.rotation.x = -1.05 * Math.min(1, v.kick); if (v.mode === 't') v.body.rotation.z += .035 * Math.sin(t * 14 + v.seed); } },

  robot: { name: 'Robots', word: 'robot', eye: [0, 1.3, -.42], num: [1.35, 1.0, 2.05], lamp: true,
    make: () => ({
      tint: stamped(merge([[slab(2.02, .62, 2.1, .62, 0, .34, .06, .2), '#fff'], ...side.map(s => [egg(.2, s * .72, 1.12, -1.02, 1, .8, 1), '#fff'])])),
      trim: merge([[slab(1.66, .1, 1.02, .4, 0, 1.12, -.4, .07), '#f1f5ff'], [slab(1.46, .12, .82, .32, 0, 1.17, -.4, .05), '#0a0f22'], ...side.flatMap(s => [[slab(.44, .5, 2.2, .2, s * 1.2, .08, .04, .07), '#232c48'], ...[-.8, -.48, -.16, .16, .48, .8].map(z => [slab(.48, .06, .13, .04, s * 1.2, .62, z + .04, .02), '#55648c']), [rod(.22, .22, .14, 24).rotateZ(PI / 2).translate(s * 1.02, .92, -.4), '#e9effc']])]),
      brass: merge([...side.map(s => [new T.TorusGeometry(.2, .045, 8, 28).rotateY(PI / 2).translate(s * 1.08, .92, -.4), '#fff']), ...side.map(s => [egg(.09, s * .72, 1.3, -1.02), '#fff'])]),
      eyes: merge([...side.map(s => [slab(.27, .03, .36, .13, s * .35, 0, -.08, .02), '#7ff3ff']), [line([[-.17, .02, .2], [-.09, .02, .27], [.09, .02, .27], [.17, .02, .2]], .03, 12), '#7ff3ff']]) }),
    move: (v, t) => { if (v.mode === 't') v.body.rotation.z += .05 * Math.sin(t * 8 + v.seed); } },
};
};
