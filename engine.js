/* Merry-Go-Boom: rules, pictures and level builder. No DOM, so node can run it too. */
(function (root) {
'use strict';
const CAP = 4, SLOTS = 7, GAP = 1;           // cannons on the track, parking spots
const LAP_SECONDS = 6.2;
// world size shared with the renderer: the board is 20 units wide, the track sits 1.4 units out
const BOARD = 20, OUT = 1.4;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const geo = N => { const corner = Math.PI / 2 * OUT / (BOARD / N), side = N + corner;
  return { corner, side, end: 4 * N + 3 * corner, gap: 3.1 / (BOARD / N), tow: 5.4 / (BOARD / N) }; };

// First surviving block seen from lane j of a side (0 bottom, 1 right, 2 top, 3 left). -1 if none.
function look(cells, N, side, j) {
  if (side === 0) { for (let r = N - 1; r >= 0; r--) if (cells[r * N + j] >= 0) return r * N + j; }
  else if (side === 1) { const r = N - 1 - j; for (let c = N - 1; c >= 0; c--) if (cells[r * N + c] >= 0) return r * N + c; }
  else if (side === 2) { const c = N - 1 - j; for (let r = 0; r < N; r++) if (cells[r * N + c] >= 0) return r * N + c; }
  else { for (let c = 0; c < N; c++) if (cells[j * N + c] >= 0) return j * N + c; }
  return -1;
}
/* A board is { N, cells, hp, kind }. cells: colour or -1. hp: hits a block still needs. */
const PLAIN = 0, STEEL = 1, BOMB = 2, FOG = 3; // kinds; steel turns plain after its first hit, fog when a lane can see it
const plainHp = cells => cells.map(c => c >= 0 ? 1 : 0), plainKind = cells => cells.map(() => PLAIN);
const copy = B => ({ N: B.N, cells: B.cells.slice(), hp: B.hp.slice(), kind: B.kind.slice() });
// Hit block i. Returns every block that goes, as [index, colour]; empty when steel only cracks.
function strike(B, i) {
  const { cells, hp, kind, N } = B, out = [], next = [i];
  if (hp[i] > 1) { hp[i]--; kind[i] = PLAIN; return out; }
  while (next.length) {
    const k = next.shift(); if (cells[k] < 0) continue;
    out.push([k, cells[k]]); const boom = kind[k] === BOMB; cells[k] = -1; hp[k] = 0; kind[k] = PLAIN;
    if (boom) { const r = Math.floor(k / N), c = k % N; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (r + a >= 0 && r + a < N && c + b >= 0 && c + b < N) next.push((r + a) * N + c + b); }
  }
  return out;
}
// Run one full lap for a colour. Returns shots used; changes the board.
function lap(B, col, ammo) {
  const N = B.N; let hits = 0;
  for (let s = 0; s < 4 && hits < ammo; s++) for (let j = 0; j < N && hits < ammo; j++) {
    const i = look(B.cells, N, s, j);
    if (i >= 0 && B.cells[i] === col) { strike(B, i); hits++; }
  }
  return hits;
}
const reach = (B, col, ammo) => lap(copy(B), col, ammo);
function exposed(cells, N, col) {
  const out = new Set();
  for (let s = 0; s < 4; s++) for (let j = 0; j < N; j++) { const i = look(cells, N, s, j); if (i >= 0 && cells[i] === col) out.add(i); }
  return out;
}
// Mystery blocks that a lane can see now show their colour. Returns the ones just revealed.
function reveal(B) {
  const out = []; if (!B.kind.includes(FOG)) return out;
  for (let s = 0; s < 4; s++) for (let j = 0; j < B.N; j++) { const i = look(B.cells, B.N, s, j); if (i >= 0 && B.kind[i] === FOG) { B.kind[i] = PLAIN; out.push(i); } }
  return out;
}

/* ---------- the game ---------- */
class Game {
  constructor(level) {
    Object.assign(this, { N: level.N, cells: level.cells.slice(), hp: (level.hp || plainHp(level.cells)).slice(), kind: (level.kind || plainKind(level.cells)).slice(), rescues: 1, queues: level.queues.map(q => q.map(c => ({ ...c }))),
      track: [], parked: Array(SLOTS).fill(null), status: 'play', worst: 0, left: 0, time: 0, launches: 0 });
    this.left = this.cells.filter(c => c >= 0).length; this.total = this.left; reveal(this);
    this.g = geo(this.N); this.speed = this.g.end / LAP_SECONDS;
  }
  static restore(o) { const g = Object.create(Game.prototype); Object.assign(g, o);
    if (!g.hp) { g.hp = plainHp(g.cells); g.kind = plainKind(g.cells); } if (g.rescues === undefined) g.rescues = 1; return g; } // games saved by version 1
  parkedCount() { return this.parked.filter(Boolean).length; }
  queued() { return this.queues.reduce((a, q) => a + q.length, 0); }
  room() { return CAP - this.track.length; }
  _enter(c, gap = this.g.gap) {
    let min = Infinity; for (const t of this.track) min = Math.min(min, t.pos);
    c.pos = Math.min(-this.speed * 0.42, min - gap); this.track.push(c); this.launches++;
  }
  // Launch the front cannon of a bay. A chained partner is dragged out with it.
  launch(q) {
    if (this.status !== 'play') return { ok: false, why: 'over' };
    const Q = this.queues[q]; if (!Q.length) return { ok: false, why: 'empty' };
    const n = Q[0].link && Q.length > 1 ? 2 : 1;
    if (this.room() < n) { if (n === 2 && this.room() === 1) Q[0].known = true; return { ok: false, why: n === 2 && this.room() === 1 ? 'chain' : 'full' }; }
    const out = Q.splice(0, n); out.forEach((c, i) => this._enter(c, i ? this.g.tow || this.g.gap * 1.75 : undefined)); // the partner follows on a long chain
    if (n === 2) { out[0].mate = out[1].id; out[1].mate = out[0].id; }
    return { ok: true, out };
  }
  relaunch(s) {
    if (this.status !== 'play') return { ok: false, why: 'over' };
    const c = this.parked[s]; if (!c) return { ok: false, why: 'empty' };
    if (!this.room()) return { ok: false, why: 'full' };
    this.parked[s] = null; this._enter(c); return { ok: true, out: [c] };
  }
  // Once a level: send a parked cannon to the back of the shortest queue. It also undoes a full car park.
  rescue(s) {
    if (this.status !== 'play' && this.status !== 'stuck') return { ok: false, why: 'over' };
    const c = this.parked[s]; if (!c) return { ok: false, why: 'empty' }; if (!this.rescues) return { ok: false, why: 'used' };
    this.rescues--; this.parked[s] = null; c.seen = true; c.link = false; c.known = false;
    const b = this.queues.reduce((m, q, i) => q.length < this.queues[m].length ? i : m, 0); this.queues[b].push(c); this.status = 'play'; return { ok: true, c, b };
  }
  // A bomb can use up a colour before its cannons are empty: those cannons have nothing to do, so they go home.
  _retire(col, ev) {
    for (const c of this.track.filter(c => c.col === col)) { this.track.splice(this.track.indexOf(c), 1); ev.push({ t: 'home', c }); }
    this.parked.forEach((c, s) => { if (c && c.col === col) { this.parked[s] = null; ev.push({ t: 'home', c }); } });
    this.queues.forEach((q, b) => { for (let i = q.length - 1; i >= 0; i--) if (q[i].col === col) { if (i) q[i - 1].link = false; ev.push({ t: 'home', c: q[i] }); q.splice(i, 1); } if (q.length) q[q.length - 1].link = false; });
  }
  advance(dt, ev) {
    let d = dt * this.speed; this.time += dt;
    while (d > 0 && this.status === 'play') { const s = Math.min(d, 0.5); d -= s; this._step(s, ev); }
  }
  _step(s, ev) {
    const { N, g, cells } = this;
    for (const c of this.track.slice()) {
      if (!this.track.includes(c)) continue; // sent home by another cannon's bomb
      const p0 = c.pos, p1 = c.pos = p0 + s;
      if (p1 > 0) {
        const side = Math.floor(p1 / g.side), j = Math.floor(p1 - side * g.side - 0.5), at = side * g.side + j + 0.5;
        if (side < 4 && j >= 0 && j < N && p0 < at) {
          const i = look(cells, N, side, j);
          if (i >= 0 && cells[i] === c.col) {
            c.ammo--; const gone = strike(this, i); this.left -= gone.length;
            ev.push({ t: 'shot', c, i, side, j, gone, shown: reveal(this) });
            if (!c.ammo) { this.track.splice(this.track.indexOf(c), 1); ev.push({ t: 'empty', c }); }
            if (!this.left) { this.status = 'won'; ev.push({ t: 'won', i }); return; }
            for (const col of new Set(gone.map(g => g[1]))) if (!cells.includes(col)) { ev.push({ t: 'cleared', col, i }); this._retire(col, ev); }
            if (!this.track.includes(c)) continue;
          }
        }
      }
      if (p1 >= g.end) {
        this.track.splice(this.track.indexOf(c), 1);
        const slot = this.parked.indexOf(null); this.parked[slot] = c; c.mate = null;
        const n = this.parkedCount(); this.worst = Math.max(this.worst, n);
        ev.push({ t: 'park', c, slot, n });
        if (n >= SLOTS) { this.status = this.rescues ? 'stuck' : 'lost'; ev.push({ t: this.status }); return; }
      }
    }
  }
  // Nothing left to choose and no way to lose: the last few can finish by themselves.
  canFinish() { return this.status === 'play' && !this.queued() && this.track.length + this.parkedCount() < SLOTS; }
}

/* ---------- pictures ---------- */
// R red, O orange, Y yellow, G green, C sky, B blue, P violet, K pink, W white, D cocoa
const COLS = 'ROYGCBPKWD';
const { hypot, abs, sin, cos, atan2, floor, max, min, PI } = Math;
const circ = (x, y, cx, cy, r) => hypot(x - cx, y - cy) < r;
const ell = (x, y, cx, cy, a, b) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 < 1;
const heart = (x, y, s) => { x /= s; y = -y / s + 0.12; const a = x * x + y * y - 0.42; return a * a * a - x * x * y * y * y * 0.9 < 0; };
const edge = (x, y) => max(abs(x), abs(y));
const mod = (a, b) => ((a % b) + b) % b;
// each picture: f(x, y, col, row, N) with x,y in -1..1, y down
const PICS = [
  { name: 'Sweetheart', N: 36, f(x, y) {
    if (heart(x, y, .52)) return 'W'; if (heart(x, y, .78)) return 'K'; if (heart(x, y, 1.12)) return 'R';
    return edge(x, y) > .86 ? 'Y' : 'C'; } },
  { name: 'Sunny side up', N: 36, f(x, y, c, r) {
    if (circ(x, y, -.13, -.13, .15)) return 'W';
    if (circ(x, y, 0, 0, .34)) return x + y > .28 ? 'O' : 'Y';
    const a = atan2(y, x); if (hypot(x, y) < .68 + .08 * sin(3 * a + 1) + .05 * sin(5 * a)) return 'W';
    return (floor(c / 3) + floor(r / 3)) % 2 ? 'R' : 'C'; } },
  { name: 'Watermelon', N: 40, f(x, y, c, r) {
    const h = hypot(x, y + .55);
    if (y > -.55) { if (h < 1.02) { if (h > .3 && h < .8 && mod(c + (floor(r / 4) % 2) * 3, 6) < 2 && mod(r, 4) < 2) return 'D'; return 'R'; }
      if (h < 1.12) return 'W'; if (h < 1.32) return mod(floor(atan2(x, y + .55) * 9), 2) ? 'G' : 'C'; }
    return mod(c + r, 10) < 5 ? 'Y' : 'K'; } },
  { name: 'Goldfish', N: 40, f(x, y, c, r) {
    if (circ(x, y, -.47, -.1, .07)) return 'D'; if (circ(x, y, -.45, -.1, .17)) return 'W';
    if (ell(x, y, -.15, 0, .62, .42)) return mod(floor((x + .02 * r) * 6), 2) && x > -.25 ? 'Y' : 'O';
    if (x > .35 && x < .88 && abs(y) < (x - .3) * .95) return 'R';
    if (ell(x, y, -.1, -.42, .3, .18) || ell(x, y, -.05, .42, .2, .16)) return 'R';
    if (circ(x, y, -.8, -.55, .12) || circ(x, y, -.6, -.82, .09)) return 'W';
    return y + .07 * sin(x * 9) > .66 ? 'G' : mod(floor((y + .05 * sin(x * 7)) * 5), 2) ? 'C' : 'B'; } },
  { name: 'Toadstool', N: 42, f(x, y, c, r) {
    const cap = ell(x, y, 0, -.08, .82, .68) && y < .05;
    if (cap) { for (const [a, b, q] of [[-.38, -.22, .17], [.1, -.48, .16], [.45, -.18, .15], [-.02, -.1, .1]]) if (circ(x, y, a, b, q)) return 'W'; return 'R'; }
    if (y >= .05 && y < .15 && abs(x) < .6) return 'K';
    if (y >= .15 && abs(x) < .26 + .12 * max(0, y - .3) && y < .84) { if (y < .48 && y > .3 && abs(abs(x) - .12) < .05) return 'D'; return 'W'; }
    if (y > .7 + .06 * sin(x * 11)) return mod(c, 4) < 2 ? 'G' : 'Y';
    return edge(x, y) > .9 ? 'P' : 'B'; } },
  { name: 'Harbour sunset', N: 44, f(x, y, c, r) {
    if (y > .22) { if (abs(x) < .5 - .4 * (y - .22) && r % 3 === 0) return 'Y'; return mod(floor((y + .04 * sin(x * 8)) * 9), 2) ? 'B' : 'C'; }
    if (x > .3 && x < .36 && y > -.38) return 'D';
    if (x > .36 && x < .82 && y > -.36 && y < .06 && x - .36 < (y + .36) * 1.15) return 'W';
    if (y > .08 && abs(x - .4) < .38 - (y - .08) * .9) return 'D';
    if (circ(x, y, -.1, .1, .3)) return 'Y'; if (circ(x, y, -.1, .1, .5)) return 'O'; if (circ(x, y, -.1, .1, .74)) return 'R';
    return hypot(x + .1, y - .1) < 1 ? 'K' : 'P'; } },
  { name: 'Ladybird', N: 44, f(x, y, c, r) {
    if (circ(x, y, -.17, -.64, .07) || circ(x, y, .17, -.64, .07)) return 'W';
    if (y < -.36 && circ(x, y, 0, -.44, .33)) return 'D';
    if (ell(x, y, 0, .1, .64, .66)) { if (abs(x) < .045) return 'D';
      for (const [a, b, q] of [[.32, -.12, .14], [.2, .3, .13], [.46, .28, .1], [.14, .58, .08]]) if (circ(abs(x), y, a, b, q)) return 'D'; return x + y < -.32 ? 'O' : 'R'; }
    const v = abs(mod(x * 2.4 + .3 * sin(y * 5), 1) - .5); return v < .1 ? 'Y' : (x + y > .1) ? 'G' : 'C'; } },
  { name: 'Ringed planet', N: 46, f(x, y, c, r) {
    const u = x * .92 + y * .39, v = -x * .39 + y * .92, e = hypot(u / .92, v / .27), p = hypot(x, y);
    if (e > .78 && e < 1.05 && (v > 0 || p > .56)) return e > .93 ? 'Y' : 'O';
    if (p < .56) { const b = v + .05 * sin(u * 7); return b < -.28 ? 'K' : b < -.08 ? 'P' : b < .12 ? 'K' : b < .3 ? 'R' : 'P'; }
    if (circ(x, y, .7, -.68, .16)) return 'W';
    if (mod(c * 7 + r * 13, 37) < 3) return 'W';
    return p > 1.08 ? 'C' : 'B'; } },
  { name: 'Alley cat', N: 46, f(x, y, c, r) {
    const X = abs(x);
    const head = ell(x, y, 0, .12, .68, .58), ear = y < -.1 && y > -.8 && X > .2 && X < .66 && y > -.8 + abs(X - .5) * 2.1;
    if (head && circ(X, y, .29, .02, .06)) return 'D'; if (head && ell(X, y, .29, .02, .17, .14)) return 'G';
    if (head && ell(x, y, 0, .25, .08, .055)) return 'K'; if (head && X < .04 && y > .28 && y < .5) return 'D'; if (head && ell(X, y, .16, .43, .15, .12)) return 'W';
    if (ear && y > -.55 + abs(X - .48) * 2.4) return 'K';
    if (head || ear) return (y < -.12 && X < .3 && mod(floor(x * 9 + .5), 2)) || (X > .46 && mod(floor(y * 8), 2)) ? 'D' : 'O';
    return edge(x, y) > .88 ? 'Y' : mod(floor((x - y) * 4), 2) ? 'P' : 'C'; } },
  { name: 'Balloon day', N: 48, f(x, y, c, r) {
    const h = hypot(x, y + .26);
    if (h < .62 || (y > -.0 && y < .42 && abs(x) < .56 - (y) * .98)) { const k = abs(x) / Math.sqrt(max(.02, .42 - (y + .26) ** 2)); if (y > -.34 && y < -.2) return 'W'; return k < .22 ? 'Y' : k < .55 ? 'R' : k < .8 ? 'O' : 'P'; }
    if (y > .56 && y < .8 && abs(x) < .15) return r % 2 ? 'D' : 'O'; if (y >= .4 && y <= .57 && abs(abs(x) - .12) < .03) return 'D';
    if (ell(x, y, -.75, .28, .22, .1) || ell(x, y, -.66, .2, .12, .1) || ell(x, y, .76, -.6, .2, .1) || ell(x, y, .72, .46, .24, .1)) return 'W';
    return y > .84 + .06 * sin(x * 6) ? 'G' : (y > .3 + .1 * sin(x * 4) ? 'C' : 'B'); } },
  { name: 'Butterfly', N: 50, f(x, y, c, r) {
    const X = abs(x);
    if (X < .06 && abs(y) < .55) return 'D'; if (y < -.5 && y > -.86 && abs(X - (-.5 - y) * .7 - .03) < .045) return 'D';
    const up = ell(X * .9 + y * .35, y - X * .32, .34, -.42, .44, .36), lo = ell(X, y, .38, .42, .32, .34);
    if (up) { if (circ(X, y, .55, -.32, .1)) return 'W'; if (circ(X, y, .55, -.32, .2)) return 'B'; return ell(X * .9 + y * .35, y - X * .32, .34, -.42, .34, .26) ? 'O' : 'R'; }
    if (lo) { if (circ(X, y, .4, .44, .12)) return 'Y'; return ell(X, y, .38, .42, .22, .24) ? 'K' : 'P'; }
    return (mod(c, 8) < 2 && mod(r, 8) < 2) ? 'Y' : mod(floor((X + y) * 3.2), 2) ? 'G' : 'C'; } },
  { name: 'Big top', N: 50, f(x, y, c, r) {
    if (y < -.72 && y > -.94 && x > 0 && x < .3 - (y + .83) * (y + .83) * 9) return 'G'; if (abs(x) < .04 && y < -.6 && y > -.94) return 'D';
    const w = .1 + (y + .66) * 1.12;
    if (y > -.66 && y < .02 && abs(x) < w) return mod(floor((x / w) * 4.5 + .5), 2) ? 'W' : 'R';
    if (y >= .02 && y < .14 && abs(x) < .9) return mod(floor(c / 2), 2) ? 'Y' : 'O';
    if (y >= .14 && y < .82 && abs(x) < .78) { if (abs(x) < .24 * (1 - max(0, .5 - y)) && y > .26) return abs(x) < .12 ? 'D' : 'P'; return mod(floor(x * 6 + .5), 2) ? 'K' : 'B'; }
    if (y >= .82) return mod(floor(c / 4) + floor(r / 2), 2) ? 'G' : 'Y';
    return hypot(x, y - .1) > 1.05 ? 'B' : 'C'; } },
];
// Endless levels: kaleidoscope mosaics with irregular seams.
function kaleido(seed) {
  const R = rng(seed * 7919 + 17), pick = COLS.split('').sort(() => R() - .5).slice(0, 6 + floor(R() * 2));
  const a = 2 + R() * 4, b = 2 + R() * 5, k = 3 + floor(R() * 5), w = .1 + R() * .3, sq = R() < .4, N = 46 + 2 * floor(R() * 3);
  return { name: 'Mystery mosaic', N, f(x, y) {
    const X = abs(x), Y = abs(y), t = atan2(Y, X), h = sq ? edge(x, y) * 1.1 : hypot(x, y);
    const v = h * a + w * sin(t * k * 2) * 2 + .25 * sin(X * b * 3) * cos(Y * b * 3);
    return pick[mod(floor(v * 1.7 + 20), pick.length)]; } };
}
function paint(pic) {
  const { N, f } = pic, cells = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) cells.push(COLS.indexOf(f((c + .5) / N * 2 - 1, (r + .5) / N * 2 - 1, c, r, N)));
  for (;;) { // a colour with under 10 blocks can't fill a cannon: melt it into its neighbours
    const n = Array(10).fill(0); cells.forEach(c => n[c]++); const k = n.findIndex(v => v > 0 && v < 10); if (k < 0) return cells;
    cells.forEach((c, i) => { if (c === k) cells[i] = cells[i % N ? i - 1 : i + 1] === k ? n.indexOf(max(...n)) : cells[i % N ? i - 1 : i + 1]; });
  }
}

/* ---------- cannon supply ---------- */
// Peel the picture lap by lap to get a sensible order, then disturb it and hide chains in it.
// Bombs are left out of the sum: they only ever make a level easier.
function supply(B0, o) {
  const R = rng(o.seed), B = { ...copy(B0), kind: plainKind(B0.cells) }, cells = B.cells, left = Array(10).fill(0), order = [], waiting = [];
  cells.forEach((c, i) => left[c] += B.hp[i]); // shots not yet given to a cannon
  let guard = 0;
  while (cells.some(c => c >= 0) && guard++ < 4000) {
    for (let i = waiting.length - 1; i >= 0; i--) { const w = waiting[i]; w.ammo -= lap(B, w.col, w.ammo); if (!w.ammo) waiting.splice(i, 1); }
    const opts = [];
    for (let k = 0; k < 10; k++) if (left[k] > 0) { const y = reach(B, k, 999); if (y > 0) opts.push([k, y]); }
    if (!opts.length) { if (waiting.length) continue; break; }
    let sum = opts.reduce((a, b) => a + b[1] ** .7, 0) * R(), p = opts[0]; for (const q of opts) { sum -= q[1] ** .7; if (sum <= 0) { p = q; break; } }
    const [k, y] = p, greedy = R() < o.hunger && waiting.length < o.wait;
    let a = greedy ? y + 3 + floor(R() * 14) : 10 + floor(R() * max(1, y - 9)); a = max(10, min(40, a));
    if (left[k] - a < 10) a = left[k] <= 40 ? left[k] : left[k] - 10 - floor(R() * 5);
    a = min(a, 40); left[k] -= a; order.push({ col: k, ammo: a });
    const w = { col: k, ammo: a - lap(B, k, a) }; if (w.ammo) waiting.push(w);
  }
  for (let i = 0; i < order.length - 1; i++) if (R() < o.shuffle) { const j = min(order.length - 1, i + 1 + floor(R() * o.reach)); [order[i], order[j]] = [order[j], order[i]]; }
  const queues = [[], [], []];
  order.forEach((c, id) => { const m = min(...queues.map(q => q.length)), ok = queues.filter(q => q.length <= m + 1); ok[floor(R() * ok.length)].push({ id, ...c }); });
  for (const q of queues) for (let i = o.first || 1; i < q.length - 1; i++) if (R() < o.links) { q[i].link = true; i++; }
  return queues;
}

/* ---------- robot players, used to prove levels are fair ---------- */
// skill 1: thinks before every launch but knows nothing about hidden chains. skill 0: taps any colour it can see.
function bot(level, skill, seed, together = 1) {
  const R = rng(seed), g = new Game(level); let guard = 0; g.rescues = 0;
  while (g.status === 'play' && guard++ < 12000) {
    if (g.track.length < together) {
      const C = [];
      g.parked.forEach((c, s) => { if (c) C.push({ s, c, y: reach(g, c.col, c.ammo) }); });
      g.queues.forEach((q, b) => { if (q.length) C.push({ b, c: q[0], y: reach(g, q[0].col, q[0].ammo) }); });
      let m;
      if (skill) { const v = o => o.y >= o.c.ammo ? 1000 + (o.b === undefined ? 100 : 0) + R() * 40 : o.b === undefined ? (o.y ? 500 + o.y : -1000) : 100 - (o.c.ammo - o.y) + (o.y ? 20 : 0) + R() * 3;
        m = C.sort((a, b) => v(b) - v(a))[0]; if (m && m.b === undefined && !m.y) m = null; }
      else { const f = C.filter(o => o.y > 0); m = f.length ? f[floor(R() * f.length)] : C.filter(o => o.b !== undefined)[0]; }
      if (m) { const r = m.b === undefined ? g.relaunch(m.s) : g.launch(m.b); if (!r.ok && !g.track.length) break; }
    }
    g.advance(.25, []);
  }
  return g;
}

/* ---------- special blocks ---------- */
// Steel comes in mirrored plates, bombs are spread out, and one irregular cloud of mystery blocks hides the middle.
const EXTRAS = [{}, {}, { bombs: 8 }, { bombs: 10 }, { steel: 4 }, { steel: 4, bombs: 9 }, { fog: .3 }, { fog: .34, bombs: 10 }, { steel: 5, fog: .3 }, { steel: 6, bombs: 10, fog: .3 }, { steel: 6, bombs: 13, fog: .34 }, { steel: 7, bombs: 14, fog: .36 }];
function special(cells, N, x, seed) {
  const R = rng(seed * 31 + 7), hp = plainHp(cells), kind = plainKind(cells), deep = (r, c, d) => min(r, c, N - 1 - r, N - 1 - c) >= d;
  if (x.fog) { const p = R() * 6.3, k = 3 + floor(R() * 3), q = R() * 6.3; for (let i = 0; i < N * N; i++) { const r = floor(i / N), c = i % N, X = (c + .5) / N * 2 - 1, Y = (r + .5) / N * 2 - 1, t = atan2(Y, X); if (deep(r, c, 4) && hypot(X, Y) < x.fog * (1 + .28 * sin(k * t + p) + .16 * sin((k + 2) * t + q))) kind[i] = FOG; } }
  for (let n = x.steel || 0, t = 0; n > 0 && t < 200; t++) { const w = 2 + floor(R() * 4), h = 2 + floor(R() * 3), r = 3 + floor(R() * (N - 8)), c = 3 + floor(R() * (N / 2 - w - 3)), at = [];
    for (let a = 0; a < h; a++) for (let b = 0; b < w; b++) if (!((a === 0 || a === h - 1) && (b === 0 || b === w - 1) && R() < .6)) at.push((r + a) * N + c + b, (r + a) * N + N - 1 - c - b);
    if (at.some(i => kind[i] || i >= N * N)) continue; at.forEach(i => { kind[i] = STEEL; hp[i] = 2; }); n--; }
  const put = []; for (let n = x.bombs || 0, t = 0; n > 0 && t < 400; t++) { const r = 2 + floor(R() * (N - 4)), c = 2 + floor(R() * (N - 4)), i = r * N + c; if (kind[i] || put.some(([a, b]) => hypot(a - r, b - c) < 5.5)) continue; put.push([r, c]); kind[i] = BOMB; n--; }
  return { hp, kind };
}
const extras = n => { if (n < EXTRAS.length) return EXTRAS[n]; const R = rng(n * 131 + 5); return { steel: R() < .7 ? 3 + floor(R() * 5) : 0, bombs: 8 + floor(R() * 6), fog: R() < .65 ? .26 + R() * .12 : 0 }; };

const RULES = [ // how hidden chains, oversized cannons and shuffling grow from level to level
  { hunger: .05, wait: 1, shuffle: 0, reach: 1, links: 0 }, { hunger: .1, wait: 1, shuffle: .1, reach: 2, links: .12 },
  { hunger: .15, wait: 2, shuffle: .2, reach: 2, links: .15 }, { hunger: .2, wait: 2, shuffle: .25, reach: 3, links: .18 },
  { hunger: .25, wait: 2, shuffle: .3, reach: 3, links: .2 }, { hunger: .25, wait: 3, shuffle: .3, reach: 4, links: .22 },
  { hunger: .3, wait: 3, shuffle: .35, reach: 4, links: .25 }, { hunger: .3, wait: 3, shuffle: .4, reach: 4, links: .25 },
  { hunger: .35, wait: 3, shuffle: .4, reach: 5, links: .28 }, { hunger: .35, wait: 3, shuffle: .45, reach: 5, links: .3 },
  { hunger: .05, wait: 1, shuffle: .15, reach: 2, links: .2 }, { hunger: .2, wait: 2, shuffle: .25, reach: 3, links: .22 } ]; // the last two pictures are hard by themselves
// picked so that a careful robot that cannot see chains always wins, and a careless one wins a little less each level
const SEEDS = [19, 1002, 2052, 3002, 4019, 5007, 6001, 7007, 8002, 9020, 10024, 11015,
  12026, 13029, 14003, 15017, 16019, 17003, 18015, 19008, 20005, 21015, 22012, 23006]; // the second row is for the first twelve mosaics
function make(n, seed) { // n counts from 0
  const pic = n < PICS.length ? PICS[n] : kaleido(n), cells = paint(pic), x = special(cells, pic.N, extras(n), n + 1), o = { ...RULES[min(n, RULES.length - 1)] };
  const build = s => ({ n, name: pic.name, N: pic.N, cells, ...x, seed: s, queues: supply({ N: pic.N, cells, ...x }, { ...o, seed: s }) });
  if (seed || SEEDS[n]) return build(seed || SEEDS[n]);
  let last; for (let s = n * 1000 + 1, t = 0; t < 60; s++, t++) { last = build(s); if (t === 40) o.shuffle = o.links = .1; if ([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].every(k => bot(last, 1, k + 50, 1 + k % 3).status === 'won')) break; }
  return last;
}
const api = { RULES, PLAIN, STEEL, BOMB, FOG, extras, copy, strike, reveal, CAP, SLOTS, BOARD, OUT, COLS, PICS, SEEDS, LAP_SECONDS, Game, geo, look, lap, reach, exposed, paint, kaleido, supply, bot, make, rng };
if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
