/* Merry-Go-Boom: who does the shooting. Every kind faces -z, wears its colour on `tint` and is seen mostly from above.
   tint: the coloured part. trim: painted details. brass: lights (modern) or gold (toy). eyes: the part that blinks. */
window.Crew = (T, { merge, flat, rr, side, TECH, robot }) => {
const PI = Math.PI, lathe = (pts, n = 40) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
const egg = (r, x, y, z, sx = 1, sy = 1, sz = 1, turn = 0) => new T.SphereGeometry(r, r > .5 ? 28 : 14, r > .5 ? 16 : 10).scale(sx, sy, sz).rotateY(turn).translate(x, y, z);
const hoop = (R, r, x, y, z, n = 32) => new T.TorusGeometry(R, r, 8, n).rotateX(-PI / 2).translate(x, y, z), rod = (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, n);
const slab = (w, h, d, r, x, y, z) => flat(new T.ExtrudeGeometry(rr(w, d, r), { depth: h, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2, curveSegments: 5 })).translate(x, y, z);
const around = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 2 * PI, i));
// the colour's stamp sits in the four corners, clear of the number
const stamped = g => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 1.56, -p.getZ(i) / 1.56); return g; };
const googly = (r, gap, look = -.3) => side.flatMap(s => [[egg(r, s * gap, 0, 0), '#ffffff'], [egg(r * .58, s * gap * .94, r * .58, look * r), '#131022'], [egg(r * .2, s * gap * .94 - r * .2, r * 1.08, look * r - r * .12), '#ffffff']]);

return {
  saucer: { name: 'Saucers', word: 'saucer', eye: [0, 1.36, -.56], num: [1.05, .5, 1.85],
    make: () => ({
      tint: stamped(lathe([[0, .2], [.7, .24], [1.2, .42], [1.34, .56], [1.3, .66], [1.05, .8], [.6, .92], [0, .97]], 48)),
      trim: merge([[lathe([[1.3, .5], [1.42, .56], [1.42, .62], [1.3, .68]], 48), TECH ? '#3a4a6e' : '#e8ecf6'], [rod(.62, .66, .16, 32).translate(0, .92, -.54), '#0b1020'], [hoop(.62, .06, 0, .99, -.54), '#dfe9ff'],
        [egg(.45, 0, 1.06, -.52, 1, .72, .9), '#a6f55c'], ...side.flatMap(s => [[rod(.03, .03, .5, 6).rotateZ(-s * .9).rotateX(-.5).translate(s * .5, 1.3, -.78), '#a6f55c'], [egg(.1, s * .7, 1.44, -.9), '#ff6fb5']])]),
      brass: merge(around(10, t => [egg(.1, Math.cos(t) * 1.2, .74, Math.sin(t) * 1.2, 1, .7, 1), '#fff'])),
      eyes: merge(side.flatMap(s => [[egg(.17, s * .19, 0, 0, .8, .5, 1.25, -s * .5), '#10121f'], [egg(.05, s * .19 - .04, .09, -.07), '#ffffff']])) }),
    // it hovers, leans into the ride and spins its lights while it works
    move: (v, t, dt) => { const on = v.mode === 't'; v.body.position.y += .14 + .06 * Math.sin(t * 2.6 + v.seed); v.body.rotation.x = on ? -.1 : 0; v.body.rotation.z = (on ? .12 : .05) * Math.sin(t * (on ? 5 : 1.7) + v.seed); if (on) v.brass.rotation.y -= dt * 2.5; } },

  frog: { name: 'Frogs', word: 'frog', eye: [0, 1.12, -.8], num: [1.2, .56, 1.8],
    make: () => ({
      tint: stamped(merge([[egg(1.02, 0, .62, .08, 1.02, .66, 1.06), '#fff'], ...side.flatMap(s => [[egg(.52, s * .98, .42, .58, .72, .62, 1.15, s * .5), '#fff'], [egg(.36, s * 1.28, .12, 1.08, 1.15, .3, .7, -s * .5), '#fff'], [egg(.3, s * .98, .12, -.86, .8, .35, 1.15, -s * .4), '#fff'], [egg(.42, s * .56, .95, -.74), '#fff']])])),
      trim: merge([...side.flatMap(s => [[egg(.05, s * .13, .86, -.98), '#231338'], [egg(.16, s * .86, .86, -.42, 1, .4, .8), '#ff8fb8']])]),
      brass: merge([[lathe([[.27, 1.2], [.36, 1.5], [.3, 1.5], [.22, 1.24]], 20).translate(0, 0, -.42), '#fff'], ...around(6, t => [egg(.1, Math.cos(t) * .34, 1.55, -.42 + Math.sin(t) * .34), '#fff'])]),
      eyes: merge(side.flatMap(s => [[egg(.33, s * .56, 0, 0), '#ffffff'], [egg(.2, s * .55, .17, -.06, 1.15, .75, .7), '#131022'], [egg(.06, s * .55 - .08, .32, -.1), '#ffffff']])) }),
    // it hops round the track and its throat puffs at every shot
    move: (v, t) => { if (v.mode === 't') { const h = Math.abs(Math.sin(t * 8 + v.seed)); v.body.position.y += .32 * h; v.body.rotation.x = .16 * (h - .5); } v.tint.scale.set(1 + .1 * v.kick, 1, 1 + .06 * v.kick); } },

  monster: { name: 'Monsters', word: 'monster', eye: [0, 1.2, -.52], num: [1.2, .56, 1.8],
    make: () => ({
      tint: stamped(merge([[egg(1.06, 0, .68, .06, 1, .72, 1), '#fff'], ...around(17, (t, i) => { const r = i % 2 ? 1.12 : 1.02; return [new T.ConeGeometry(.24, .5, 7).rotateX(PI / 2).rotateY(PI / 2 - t).translate(Math.cos(t) * r, .5, .06 + Math.sin(t) * r), '#fff']; }), ...side.map(s => [egg(.27, s * 1.22, .5, -.52, 1, .8, 1.25, -s * .5), '#fff'])])),
      trim: merge([...side.flatMap(s => [[new T.ConeGeometry(.2, .62, 12).rotateX(-.85).rotateZ(-s * .75).translate(s * .82, 1.2, -.86), '#fff1d2'], [egg(.33, s * .55, .14, 1.02, .8, .4, 1.1), '#2a2140']])]),
      brass: merge([[hoop(.56, .06, 0, 1.13, -.52), '#fff']]),
      eyes: merge([[egg(.54, 0, 0, 0, 1, .8, 1), '#ffffff'], [egg(.32, 0, .22, -.04, 1, .8, 1), '#ff9a2e'], [egg(.19, 0, .39, -.05, 1, .7, 1), '#131022'], [egg(.07, -.1, .5, -.13), '#ffffff']]) }),
    // it waddles, and its one eye wanders about
    move: (v, t) => { if (v.mode === 't') { v.body.rotation.z = .13 * Math.sin(t * 9 + v.seed); v.body.position.y += .07 * Math.abs(Math.sin(t * 9 + v.seed)); } v.eyes.rotation.set(.3 * Math.sin(t * .9 + v.seed), 0, .42 * Math.sin(t * .63 + v.seed * 2)); } },

  catapult: { name: 'Catapults', word: 'catapult', eye: [0, 1.22, -1.02], num: [1.45, .36, 1.9], pivot: [0, .8, -.72],
    make: () => { const wood = '#b87a3e', dark = '#8a5528'; return {
      // the basket and its short arms swing round the front bar
      tint: stamped(merge([[flat(new T.ExtrudeGeometry(rr(1.5, 1.4, .34), { depth: .2, bevelEnabled: true, bevelSize: .14, bevelThickness: .14, bevelSegments: 4, curveSegments: 10 })).translate(0, .1, 1.08), '#fff'], ...side.map(s => [slab(.2, .12, .8, .06, s * .5, .02, .2), '#fff'])])),
      trim: merge([...side.flatMap(s => [[slab(.24, .24, 2.5, .08, s * 1.02, .3, .05), wood], ...[.82, -.72].map(z => [rod(.42, .42, .24, 18).rotateZ(PI / 2).translate(s * 1.28, .42, z), '#5c3a22']), [slab(.26, .85, .26, .06, s * .98, .3, -.86), dark]]), [slab(2.0, .2, .24, .08, 0, .3, 1.12), dark], [slab(2.0, .18, .24, .08, 0, .3, .1), dark], [rod(.21, .21, 2.3, 16).rotateZ(PI / 2).translate(0, 1.04, -1), wood]]),
      brass: merge([...side.flatMap(s => [.82, -.72].map(z => [rod(.17, .17, .29, 12).rotateZ(PI / 2).translate(s * 1.28, .42, z), '#fff'])), ...side.map(s => [rod(.24, .24, .12, 16).rotateZ(PI / 2).translate(s * .86, 1.04, -1), '#fff'])]),
      eyes: merge(googly(.3, .36)) }; },
    move: (v, t) => { v.tint.rotation.x = -1.05 * Math.min(1, v.kick); if (v.mode === 't') v.body.rotation.z = .035 * Math.sin(t * 14 + v.seed); } },

  robot: { name: 'Robots', word: 'robot', eye: [0, TECH ? 1.22 : 1.12, -.6], num: [1.2, .3, 2.05], make: () => robot, move: () => {} },
};
};
