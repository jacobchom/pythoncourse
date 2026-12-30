// Lays out the survival courses. Hazards are scattered around a hidden line that always stays
// rideable, so a course can be brutal without ever being impossible. No rendering here.
import { makeNoise, rng, sat, smooth, lerp } from './noise.js';

const PAD = 15; // ditches reach this far past the edge, so they cannot be ridden around

export function plan(c) {
  const { map } = c, r = rng(map.seed * 31 + 5), n = makeNoise(map.seed + 900), L = map.length;
  const p = { kickers: [], pits: [], logs: [], trees: [], rocks: [], people: [], jumps: [], markers: [] };
  const inLake = (x, s, m = 1.25) => c.lakes.some((l) => c.lakeR(l, x, s) < m);
  const clearOf = (x, s, m) => !inLake(x, s) && s > 70 && s < L - 25 && !p.jumps.some((j) => s > j.s - 14 && s < j.s + j.land && Math.abs(x - c.line(s)) < m + (j.kicker ? 5 : 2.5)) && !p.kickers.some((k) => s > k.s - 26 && s < k.s + 4 && Math.abs(x - k.wx) < k.w / 2 + 2);

  const ditch = (s, w, o = {}) => {
    const hw = c.half(s) + PAD, cx = c.cx(s), slant = o.slant ?? (r() - 0.5) * 0.3, dep = o.depth ?? 3.6;
    // a snow bridge: the brave line for anyone who would rather steer than jump
    const bridge = o.bridge ? cx + (c.line(s) > cx ? -1 : 1) * c.half(s) * (0.35 + 0.3 * r()) : null;
    const mid = (x) => s - slant * (x - c.line(s)) - 1.1 * n.noise(x / 9, s);
    const q = { s, reach: w / 2 + 9, x0: cx - hw, x1: cx + hw, depth: dep, inside: (x, S) => Math.min(w / 2 - Math.abs(S - mid(x)), hw - Math.abs(x - cx), bridge === null ? 99 : Math.abs(x - bridge) - 2.1) };
    p.pits.push(q);
    p.jumps.push({ s, land: 34, front: (x) => mid(x) - w / 2, over: 0.25, kicker: o.kicker });
    for (const e of [-0.92, -0.45, 0.45, 0.92]) { const x = cx + e * c.half(s); if (bridge === null || Math.abs(x - bridge) > 3) p.markers.push([x, mid(x) - w / 2 - 1.6]); }
    if (bridge !== null) for (const e of [-2.6, 2.6]) p.markers.push([bridge + e, mid(bridge + e) - w / 2 - 1.2]);
  };
  const log = (s, x, len, rad, yaw) => {
    p.logs.push({ x, s, len, r: rad, yaw });
    p.jumps.push({ s, land: 26, front: (X) => s - Math.tan(yaw) * (X - x) - rad, over: rad * 2, x0: x - len / 2, x1: x + len / 2 });
  };

  const make = {
    // jump features first: scattered hazards then keep their landings clear
    ditches(a, b, o) { for (let s = a + 12; s < b; s += lerp(o.gap ?? 52, (o.gap ?? 52) + 14, r())) if (!inLake(c.cx(s), s, 2)) ditch(s, lerp(o.w?.[0] ?? 5, o.w?.[1] ?? 7.5, r()), { bridge: o.bridge && r() < o.bridge }); },
    logs(a, b, o) {
      for (let s = a + 10; s < b; s += lerp(o.gap ?? 44, (o.gap ?? 44) + 12, r())) {
        if (inLake(c.cx(s), s, 1.6)) continue;
        const hw = c.half(s), cx = c.cx(s), rad = lerp(0.3, 0.46, r());
        if (r() < (o.wall ?? 0.35)) { // trunks end to end: no way round, only over
          for (let x = cx - hw - 7; x < cx + hw + 7; x += 10.5) p.logs.push({ x: x + 5, s: s + (r() - 0.5) * 1.2, len: 12, r: rad, yaw: (r() - 0.5) * 0.08 });
          p.jumps.push({ s, land: 28, front: () => s - rad - 0.9, over: rad * 2 + 0.1 });
        } else log(s, c.line(s) + (r() - 0.5) * 8, lerp(9, 17, r()), rad, (r() - 0.5) * 0.5);
      }
    },
    // a kicker is the only way across
    canyon(a, b, o) {
      const s = (a + b) / 2, w = o.w ?? 14;
      p.kickers.push({ s, x: c.line(s) - c.cx(s), wx: c.line(s), w: o.kw ?? 11, len: 12, h: o.h ?? 2.6 });
      ditch(s + 2.5 + w / 2, w, { kicker: true, slant: 0, depth: 6 }); p.jumps[p.jumps.length - 1].land = 95;
    },
    kicker(a, b, o) { const s = (a + b) / 2; p.kickers.push({ s, x: c.line(s) - c.cx(s), wx: c.line(s), w: 9, len: 11, h: o.h ?? 2.2 }); },
  };
  const fill = {
    trees(a, b, o) { grid(a, b, o.cell ?? 7.5, (x, s, d) => { const clr = o.clear ?? 2.6; if (r() < (o.d ?? 0.8) && Math.abs(d) > clr && clearOf(x, s, clr)) p.trees.push({ x, s, h: lerp(6.5, 13, r()) }); }); },
    rocks(a, b, o) { grid(a, b, o.cell ?? 7, (x, s, d) => { const R = lerp(0.55, o.r ?? 1.7, r() ** 1.6), clr = (o.clear ?? 1.9) + R; if (r() < (o.d ?? 0.75) && Math.abs(d) > clr && clearOf(x, s, clr)) p.rocks.push({ x, s, r: R }); }); },
    holes(a, b, o) {
      grid(a, b, o.cell ?? 11, (x, s, d) => {
        const R = lerp(1.9, o.r ?? 3.4, r()), clr = (o.clear ?? 1.9) + R;
        if (r() > (o.d ?? 0.85) || Math.abs(d) < clr || !clearOf(x, s, clr)) return;
        p.pits.push({ s, reach: R + 3, x0: x - R - 3, x1: x + R + 3, depth: 3.4, inside: (X, S) => R - Math.hypot(X - x, S - s) * (1 + 0.14 * n.noise(X / 2.5 + s, S / 2.5)) });
        p.markers.push([x, s - R - 1.3]);
      });
    },
    // walkers cross on foot, skiers link turns down the run, groups stand chatting mid-slope
    people(a, b, o) {
      const hw = (s) => c.half(s) * 0.86;
      for (let k = 0; k < (o.walk ?? 0); k++) { const s = lerp(a, b, (k + 0.2 + 0.6 * r()) / o.walk); p.people.push({ kind: 'walk', s, A: hw(s), v: lerp(1.3, 2.3, r()), ph: r() * 4 }); }
      for (let k = 0; k < (o.ski ?? 0); k++) { const s = lerp(a, b - 30, (k + 0.5 * r()) / o.ski); p.people.push({ kind: 'ski', s, end: b, v: lerp(6, 10, r()), A: lerp(0.35, 0.8, r()), wl: lerp(9, 15, r()), ph: r() * 6.28, side: r() < 0.5 ? -1 : 1 }); }
      for (let k = 0; k < (o.stand ?? 0); k++) {
        const s = lerp(a, b, (k + r()) / o.stand), d = (r() < 0.5 ? -1 : 1) * lerp(3.4, 9, r()), m = 2 + Math.floor(r() * 2.4);
        for (let i = 0; i < m; i++) { const x = c.line(s) + d + (i - (m - 1) / 2) * 1.15, S = s + (r() - 0.5) * 1.6; if (Math.abs(x - c.line(S)) > 2.2 && clearOf(x, S, 0)) p.people.push({ kind: 'stand', s: S, x, yaw: r() * 6.28 }); }
      }
    },
  };
  function grid(a, b, cell, f) {
    for (let s = a; s < b; s += cell) { const hw = c.half(s) + 3; for (let x = -hw; x < hw; x += cell) { const S = s + r() * cell * 0.85, X = c.cx(S) + x + r() * cell * 0.85; f(X, S, X - c.line(S)); } }
  }
  for (const pass of [make, fill]) for (const [type, a, b, o = {}] of map.sections) if (pass[type]) pass[type](a, b, o);
  p.jumps.sort((a, b) => a.s - b.s);
  return p;
}

// Digs the pits into the finished heightfield. "cut" remembers how much snow was removed, which
// is how the simulation knows the rider has dropped below the rim.
export function dig(c) {
  const { H, cols, rows } = c, cut = (c.cut = new Float32Array(cols * rows));
  for (const q of c.hz.pits) {
    const j0 = Math.max(0, Math.floor(q.s - q.reach - c.s0)), j1 = Math.min(rows - 1, Math.ceil(q.s + q.reach - c.s0));
    const i0 = Math.max(0, Math.floor(q.x0 + cols / 2)), i1 = Math.min(cols - 1, Math.ceil(q.x1 + cols / 2));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = q.depth * smooth(-0.15, 1.25, q.inside(i - cols / 2, j + c.s0)), o = j * cols + i;
      if (k > cut[o]) cut[o] = k;
    }
  }
  for (let i = 0; i < H.length; i++) H[i] -= cut[i];
}

// Other people on the hill. Positions depend only on the clock and where the rider is.
export class Crowd {
  constructor(c) { this.c = c; this.list = (c.hz?.people || []).map((d) => ({ d })); this.reset(); }
  reset() { this.t = 0; for (const p of this.list) { Object.assign(p, { t: 0, s: p.d.s, down: 0, hit: false, lean: 0, vx: 0, vs: 0, x: p.d.x ?? this.c.cx(p.d.s), yaw: p.d.yaw ?? 0 }); this.place(p, 0); } }
  place(p, dt) {
    const { c } = this, d = p.d, x0 = p.x, s0 = p.s;
    if (d.kind === 'walk') { const u = (((p.t * d.v) / (2 * d.A) + d.ph) % 2 + 2) % 2, k = u < 1 ? 1 : -1; p.x = c.cx(p.s) + d.A * (u < 1 ? u * 2 - 1 : 3 - u * 2); p.yaw = k * Math.PI / 2; }
    if (d.kind === 'ski') {
      const left = sat((d.end - p.s) / 30); p.s += d.v * Math.min(1, p.t * 0.8) * left * dt;
      const a = (p.s - d.s) / d.wl + d.ph, k = smooth(0, 1, left); // pulls over at the edge when done
      p.x = c.cx(p.s) + c.half(p.s) * lerp(d.side * 1.02, d.A * Math.sin(a), k); p.lean = Math.sin(a) * 0.3 * k * Math.min(1, p.t);
    }
    if (dt > 0) { p.vx = (p.x - x0) / dt; p.vs = (p.s - s0) / dt; if (d.kind === 'ski' && p.vs > 0.6) p.yaw = Math.atan2(p.vx, -p.vs) ; }
    else if (d.kind === 'ski') p.yaw = Math.PI;
    p.y = c.h(p.x, -p.s);
  }
  update(dt, rs) {
    for (const p of this.list) {
      if (p.hit) { p.down = Math.min(1, p.down + dt * 3); p.s += p.vs * dt; p.x += p.vx * dt; const f = Math.exp(-2.2 * dt); p.vs *= f; p.vx *= f; p.y = this.c.h(p.x, -p.s); continue; }
      if (p.d.kind === 'ski' && !p.t && rs < p.d.s - 75) continue; // sets off as the rider comes into view
      p.t += dt; this.place(p, dt);
    }
  }
}
