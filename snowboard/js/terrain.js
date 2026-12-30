// Course heightfield: generation, baked lighting data and sampling. No rendering here,
// so physics and tests can run it without a GPU. The run goes towards -Z; s = -z.
import { makeNoise, rng, sat, smooth, lerp, clamp } from './noise.js';
import { plan, dig } from './hazards.js';

export const W = 512;          // width of the detailed strip, metres (1 m grid)
export const S0 = -120;        // first row, uphill of the start gate
export const RUNOUT = 260;     // rows kept past the finish line

export class Course {
  constructor(map) {
    this.map = map;
    this.n = makeNoise(map.seed);
    this.rows = map.length - S0 + RUNOUT;
    this.cols = W;
    this.buildProfile();
    this.lakes = map.lakes.map((l) => ({ ...l, x: this.cx(l.s), y: this.base(l.s) - 0.15 }));
    this.kickers = map.kickers.map((k) => ({ ...k, wx: this.cx(k.s) + k.x }));
    this.s0 = S0;
    this.hz = map.hard ? plan(this) : null;
    if (this.hz) this.kickers.push(...this.hz.kickers);
  }

  // Elevation along the fall line, integrated from a varying gradient that goes flat on lakes.
  buildProfile() {
    const { map, n } = this, N = this.rows + 1;
    const g = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const s = i + S0;
      let k = map.grade * (1 + 0.55 * n.noise(s / 210, 3.3) + 0.2 * n.noise(s / 70, 8.1));
      for (const l of map.lakes) k *= smooth(l.len / 2 + 4, l.len / 2 + 48, Math.abs(s - l.s));
      k *= 1 - smooth(map.length - 10, map.length + 90, s);
      if (s < 12) k *= lerp(0.55, 1, smooth(-30, 12, s));
      g[i] = k;
    }
    this.prof = new Float32Array(N);
    for (let i = 1; i < N; i++) this.prof[i] = this.prof[i - 1] - (g[i] + g[i - 1]) / 2;
    const off = this.prof[-S0];
    for (let i = 0; i < N; i++) this.prof[i] -= off;
  }

  base(s) {
    const N = this.prof.length, t = s - S0;
    if (t <= 0) return this.prof[0] - t * 0.3;
    if (t >= N - 1) return this.prof[N - 1] - (t - N + 1) * 0.05;
    const i = Math.floor(t);
    return lerp(this.prof[i], this.prof[i + 1], t - i);
  }

  // Centre line of the run.
  cx(s) {
    const c = this.map.curve, r = this.map.seed;
    return smooth(20, 260, s) * c * (Math.sin(s / 118 + r) * 0.62 + Math.sin(s / 61 + r * 2.7) * 0.3) * (1 - 0.7 * smooth(this.map.length - 200, this.map.length, s));
  }

  // The way down that survival hazards leave open.
  line(s) {
    const r = this.map.seed;
    return this.cx(s) + smooth(30, 140, s) * this.half(s) * 0.62 * (0.62 * Math.sin(s / 43 + r) + 0.38 * Math.sin(s / 26 + r * 1.9));
  }

  half(s) { return this.map.width * (1 + 0.28 * this.n.noise(s / 95, 41)); }

  // Large shapes only: shared with the low-detail distant terrain.
  macro(x, s) {
    const { map, n } = this;
    const d = Math.abs(x - this.cx(s)) - this.half(s);
    let y = this.base(s);
    if (d > 0) {
      y += map.wall * (d * d) / (d + 46);
      const m = smooth(10, 160, d);
      y += m * (n.ridge(x / 170 + 4, s / 170, 4) - 0.4) * 34 * (0.5 + map.wall);
      const M = smooth(150, 2100, d);
      if (M > 0) y += M * map.mountains * (0.15 + 1.15 * n.ridge(x / 2300 + 1.7, s / 2300 + map.seed, 7)) - smooth(700, 5200, d) * (d * map.wall * 0.86);
    }
    // the valley opens out beyond the finish
    const v = smooth(map.length + 200, map.length + 2600, s);
    if (v > 0) y += v * (n.ridge(x / 1900, s / 1900 + 3, 6) - 0.25) * map.mountains * 0.55;
    return y;
  }

  height(x, s) {
    const { map, n } = this;
    const c = this.cx(s), dx = x - c, hw = this.half(s);
    const d = Math.abs(dx) - hw;
    let y = this.macro(x, s);
    const off = smooth(-5, 7, d), piste = 1 - off;
    let roll = map.roll * n.fbm(x / 44, s / 38, 2) * 1.5;
    roll += (0.07 + 0.5 * off + 0.2 * (1 - map.pisted)) * n.noise(x / 9.5, s / 8.5);
    roll += (0.010 + 0.10 * off + 0.05 * (1 - map.pisted)) * n.noise(x / 3.1, s / 3.1);
    for (const m of map.moguls) {
      const k = piste * smooth(m[0], m[0] + 18, s) * (1 - smooth(m[1] - 18, m[1], s));
      if (k > 0) roll += k * 0.42 * (Math.sin(x * 0.95 + Math.sin(s * 0.33)) * Math.sin(s * 0.68) + 0.4);
    }
    // gentle bowl keeps a drifting rider on the run
    roll += piste * 0.0011 * dx * dx;
    let feat = 0, near = 0;
    for (const k of this.kickers) {
      const t = (s - (k.s - k.len)) / k.len;
      if (t < -5 || t > 6) continue;
      const ax = Math.abs(x - k.wx);
      const side = 1 - smooth(k.w / 2 - 0.5, k.w / 2 + 2.2, ax);
      if (t > 0 && s <= k.s) feat = Math.max(feat, k.h * t * t * (1.25 - 0.25 * t) * side);
      // groom the approach and landing so features ride cleanly
      near = Math.max(near, (1 - smooth(k.w / 2, k.w / 2 + 8, ax)) * smooth(-3, -1, t) * (1 - smooth(4, 6, t)));
    }
    for (const r of map.rails) {
      const ax = Math.abs(x - this.cx(r.s) - r.x);
      if (ax < 9 && s > r.s - 26 && s < r.s + r.len + 26) near = Math.max(near, (1 - smooth(2, 8, ax)) * smooth(r.s - 26, r.s - 12, s) * (1 - smooth(r.s + r.len + 8, r.s + r.len + 26, s)));
    }
    y += roll * (1 - 0.85 * near) + feat;
    if (map.pipes) for (const p of map.pipes) {
      const k = smooth(p[0], p[0] + 30, s) * (1 - smooth(p[1] - 30, p[1], s));
      if (k > 0) {
        const a = Math.abs(dx), h = 4.6;
        const u = a < 10 ? h * Math.pow(a / 10, 2.6) : h * (1 - smooth(15, 28, a));
        y = lerp(y, this.base(s) + u + (a > 28 ? this.macro(x, s) - this.base(s) + roll : 0), k);
      }
    }
    y += 1.2 * smooth(-2, 9, d) * (1 - smooth(9, 26, d)) * (0.6 + 0.4 * n.noise(x / 30, s / 30)) * 0.6; // snow banks at the edge
    for (const l of this.lakes || []) {
      const e = this.lakeR(l, x, s);
      if (e < 1.7) y = lerp(l.y, y, smooth(1.0, 1.7, e));
    }
    return y;
  }

  // <1 inside the lake; the wobble makes a natural shoreline.
  lakeR(l, x, s) {
    const a = (x - l.x) / (l.w / 2), b = (s - l.s) / (l.len / 2);
    return Math.hypot(a, b) * (1 + 0.16 * this.n.noise(x / 17, s / 17) + 0.1);
  }

  // Fill the grid and bake normals, occlusion, sun visibility and surface masks.
  *generate(sunDir) {
    const { cols, rows, map, n } = this;
    const H = (this.H = new Float32Array(cols * rows));
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) H[j * cols + i] = this.height(i - cols / 2, j + S0);
      if (j % 220 === 219) yield 0.45 * (j / rows);
    }
    if (this.hz) dig(this);
    this.features();
    yield 0.5;

    // Multi-scale occlusion: how far each point sits below the local average height.
    const blur = (src, r) => {
      const t = new Float32Array(src.length), o = new Float32Array(src.length), k = 1 / (2 * r + 1);
      for (let j = 0; j < rows; j++) {
        let a = 0; const q = j * cols;
        for (let i = -r; i <= r; i++) a += src[q + clamp(i, 0, cols - 1)];
        for (let i = 0; i < cols; i++) { t[q + i] = a * k; a += src[q + Math.min(cols - 1, i + r + 1)] - src[q + Math.max(0, i - r)]; }
      }
      for (let i = 0; i < cols; i++) {
        let a = 0;
        for (let j = -r; j <= r; j++) a += t[clamp(j, 0, rows - 1) * cols + i];
        for (let j = 0; j < rows; j++) { o[j * cols + i] = a * k; a += t[Math.min(rows - 1, j + r + 1) * cols + i] - t[Math.max(0, j - r) * cols + i]; }
      }
      return o;
    };
    const b2 = blur(H, 2); yield 0.55;
    const b9 = blur(H, 9); yield 0.6;

    const surf = (this.surf = new Float32Array(cols * rows * 4)); // nx, nz, ao, curvature
    const mask = (this.mask = new Uint8Array(cols * rows * 4));   // piste, terrain sun, tree sun, rock
    // direction of travel towards the sun on the grid; the sweep finds terrain blocking it
    const hx = sunDir.x, hs = -sunDir.z, hl = Math.hypot(hx, hs) || 1e-3, tan = sunDir.y / hl;
    const ux = hx / hl, us = hs / hl;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const q = j * cols + i, h = H[q];
        const l = H[i ? q - 1 : q], r = H[i < cols - 1 ? q + 1 : q], u = H[j ? q - cols : q], d = H[j < rows - 1 ? q + cols : q];
        const gx = (r - l) / 2, gs = (d - u) / 2, inv = 1 / Math.hypot(gx, 1, gs);
        surf[q * 4] = -gx * inv; surf[q * 4 + 1] = gs * inv;
        const cur = b2[q] - h;
        const ao = 1 - sat(cur * 0.55) * 0.45 - sat((b9[q] - h) * 0.12) * 0.4;
        surf[q * 4 + 2] = ao; surf[q * 4 + 3] = clamp(-cur * 1.6, -1, 1);
        const x = i - cols / 2, s = j + S0;
        const e = Math.abs(x - this.cx(s)) - this.half(s);
        mask[q * 4] = 255 * map.pisted * (1 - smooth(-3.5, 1.5, e + 1.6 * n.noise(x / 6, s / 6)));
        const steep = 1 - inv;
        mask[q * 4 + 3] = 255 * sat(smooth(0.13, 0.32, steep + 0.16 * n.fbm(x / 22, s / 22, 3)) * smooth(6, 24, e) * (0.35 + map.rocks) + 0);
        mask[q * 4 + 2] = 255;
        if (this.cut?.[q] > 0) { const k = sat(this.cut[q] / 2.6); surf[q * 4 + 2] *= 1 - 0.88 * k; mask[q * 4] *= 1 - k; }
        let vis = 1;
        for (let t = 2; t < 260; t *= 1.22) {
          const X = i + ux * t, Y = j + us * t;
          if (X < 0 || Y < 0 || X >= cols - 1 || Y >= rows - 1) break;
          const a = X | 0, b = Y | 0, fx = X - a, fy = Y - b, o = b * cols + a;
          const hh = (H[o] * (1 - fx) + H[o + 1] * fx) * (1 - fy) + (H[o + cols] * (1 - fx) + H[o + cols + 1] * fx) * fy;
          const c = (h + 0.15 + tan * t - hh) / (0.35 + t * 0.035);
          if (c < vis) { vis = c; if (vis <= 0) break; }
        }
        mask[q * 4 + 1] = 255 * sat(vis);
      }
      if (j % 220 === 219) yield 0.6 + 0.3 * (j / rows);
    }
    this.scatter();
    // Stamp soft tree shadows so the forest still casts shade beyond the real-time shadow map.
    for (const t of this.trees) {
      const L = Math.min(60, (t.h * 0.85) / Math.max(tan + 0.2, 0.15));
      for (let k = 0; k < L; k += 0.8) {
        const w = t.h * 0.17 * (1 - k / L) + 0.4;
        const X = t.x - ux * k + cols / 2, Y = t.s - S0 - us * k;
        for (let b = Math.floor(Y - w); b <= Y + w; b++) for (let a = Math.floor(X - w); a <= X + w; a++) {
          if (a < 0 || b < 0 || a >= cols || b >= rows) continue;
          const f = 1 - 0.32 * sat(1.3 - Math.hypot(a - X, b - Y) / w), q = (b * cols + a) * 4 + 2;
          mask[q] = Math.max(38, mask[q] * f);
        }
      }
      const X = Math.round(t.x + cols / 2), Y = Math.round(t.s - S0);
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
        const q = ((Y + b) * cols + X + a) * 4 + 2;
        if (q > 0 && q < surf.length) surf[q] *= 1 - 0.4 * sat(1.2 - Math.hypot(a, b) / 2.4);
      }
    }
    yield 1;
  }

  // Rail endpoints need final heights.
  features() {
    this.rails = this.map.rails.map((r) => {
      const x = this.cx(r.s) + r.x, a = this.h(x, -r.s) + 0.55, b = this.h(x, -(r.s + r.len)) + 0.62;
      return { ...r, x, s0: r.s, s1: r.s + r.len, y0: a, y1: b, w: r.log ? 0.24 : 0.2 };
    });
  }

  scatter() {
    const { map, n } = this, r = rng(map.seed * 7 + 1);
    this.trees = []; this.rocks = []; this.lamps = [];
    const blocked = (x, s, m) => {
      if (this.hz?.pits.some((p) => Math.abs(s - p.s) < p.reach + 2 && x > p.x0 && x < p.x1 && p.inside(x, s) > -1.2)) return true;
      for (const l of this.lakes) if (this.lakeR(l, x, s) < 1.15) return true;
      for (const k of this.kickers) if (Math.abs(x - k.wx) < k.w / 2 + m && s > k.s - 45 && s < k.s + 75) return true;
      for (const k of this.rails) if (Math.abs(x - k.x) < 5 && s > k.s0 - 40 && s < k.s1 + 40) return true;
      if (map.pipes) for (const p of map.pipes) if (s > p[0] - 20 && s < p[1] + 20 && Math.abs(x - this.cx(s)) < 34) return true;
      return false;
    };
    const cell = map.trees > 0.7 ? 6 : 7;
    for (let s = S0 + 4; s < map.length + RUNOUT - 6; s += cell) for (let x = -W / 2 + 4; x < W / 2 - 4; x += cell) {
      const X = x + r() * cell, S = s + r() * cell, p = r(), v = r(), k = r();
      const d = Math.abs(X - this.cx(S)) - this.half(S);
      if (Math.abs(X) > W / 2 - 3 || S > map.length + RUNOUT - 4) continue;
      const steep = 1 - this.normalAt(X, -S)[1];
      if (S < 40 && d < 4) continue;
      let dens = map.trees * sat((map.trees > 0.7 ? 0.8 : 0.55) + 1.5 * n.fbm(X / 60, S / 60, 2)) * smooth(map.trees > 0.7 ? -1 : 1, map.trees > 0.7 ? 5 : 14, d) * (1 - smooth(0.25, 0.42, steep));
      if (d < 0) dens = S > 120 && S < map.length - 60 && Math.abs(X - this.cx(S)) > 4 ? map.treeIn : 0;
      if (p < dens && !blocked(X, S, 6)) {
        this.trees.push({ x: X, s: S, y: this.h(X, -S), h: lerp(5.5, 14.5, v * v * 0.6 + k * 0.4) * (d < 0 ? 0.75 : 1) * (map.treeH || 1), rot: k * 6.283, v: Math.floor(v * 3), tilt: (r() - 0.5) * 0.09 });
      } else if (p > 1 - 0.05 * map.rocks && d > (S < 90 ? 6 : 1.5) && !blocked(X, S, 5)) {
        const R = d < 5 ? lerp(0.5, 1.1, v) : lerp(0.7, 4.2, v * v * v + 0.1);
        this.rocks.push({ x: X, s: S, y: this.h(X, -S), r: R, rot: k * 6.283, v: Math.floor(k * 3), sq: lerp(0.6, 1.1, r()) });
      }
    }
    if (map.lamps) for (let s = 40; s < map.length + 60; s += 62) {
      const side = (Math.round((s - 40) / 62) % 2) * 2 - 1;
      const x = this.cx(s) + side * (this.half(s) + 2.5 + (map.pipes.some((p) => s > p[0] && s < p[1]) ? 4 : 0));
      this.lamps.push({ x, s, y: this.h(x, -s), side });
    }
    if (this.hz) {
      for (const t of this.hz.trees) this.trees.push({ ...t, y: this.h(t.x, -t.s), rot: r() * 6.283, v: Math.floor(r() * 3), tilt: (r() - 0.5) * 0.09 });
      for (const t of this.hz.rocks) this.rocks.push({ ...t, y: this.h(t.x, -t.s), rot: r() * 6.283, v: Math.floor(r() * 3), sq: lerp(0.6, 1, r()) });
      this.logs = this.hz.logs.map((l) => { // rest each trunk on the snow at both ends
        const dx = Math.cos(l.yaw) * l.len / 2, ds = -Math.sin(l.yaw) * l.len / 2, a = this.h(l.x - dx, -(l.s - ds)), b = this.h(l.x + dx, -(l.s + ds));
        const mid = this.h(l.x, -l.s); return { ...l, dx, ds, ya: a, yb: b, y: Math.max((a + b) / 2, mid) + l.r * 0.72 };
      });
    }
    // Spatial hash for collisions.
    this.grid = new Map();
    const add = (o, rad, what) => {
      const c = { x: o.x, z: -o.s, y: o.y, r: rad, h: o.h || o.r * 1.1, what };
      const key = Math.floor(c.x / 8) + ',' + Math.floor(c.z / 8);
      if (!this.grid.has(key)) this.grid.set(key, []);
      this.grid.get(key).push(c);
    };
    this.trees.forEach((t) => add(t, 0.18 + t.h * 0.018, 'Hit a tree'));
    this.rocks.forEach((t) => add(t, t.r * 0.72, 'Hit a rock'));
    this.lamps.forEach((t) => add({ ...t, h: 9 }, 0.2, 'Hit a lamp post'));
  }

  obstacles(x, z) {
    const out = [], a = Math.floor(x / 8), b = Math.floor(z / 8);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const c = this.grid.get(a + i + ',' + (b + j));
      if (c) out.push(...c);
    }
    return out;
  }

  // Height at a world position, interpolated on the same triangles the mesh uses.
  h(x, z) {
    const { cols, rows, H } = this;
    const X = clamp(x + cols / 2, 0, cols - 1.001), Y = clamp(-z - S0, 0, rows - 1.001);
    const i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, q = j * cols + i;
    const a = H[q], b = H[q + 1], c = H[q + cols], d = H[q + cols + 1];
    return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }

  normalAt(x, z, e = 0.6, out = [0, 1, 0]) {
    const gx = (this.h(x + e, z) - this.h(x - e, z)) / (2 * e), gz = (this.h(x, z + e) - this.h(x, z - e)) / (2 * e);
    const l = 1 / Math.hypot(gx, 1, gz);
    out[0] = -gx * l; out[1] = l; out[2] = -gz * l;
    return out;
  }

  // Depth of a dug pit at this point (0 on open snow).
  cutAt(x, z) {
    if (!this.cut) return 0;
    const { cols, rows, cut } = this, X = clamp(x + cols / 2, 0, cols - 1.001), Y = clamp(-z - S0, 0, rows - 1.001), i = X | 0, j = Y | 0, u = X - i, v = Y - j, q = j * cols + i;
    return (cut[q] * (1 - u) + cut[q + 1] * u) * (1 - v) + (cut[q + cols] * (1 - u) + cut[q + cols + 1] * u) * v;
  }

  // Surface under the board: 0..1 weights.
  surface(x, z) {
    const s = -z;
    for (const l of this.lakes) if (this.lakeR(l, x, s) < 1) return { ice: 1, powder: 0, lake: true };
    const d = Math.abs(x - this.cx(s)) - this.half(s);
    return { ice: this.map.ice * sat(0.5 + this.n.noise(x / 14, s / 14)) * 0.7, powder: Math.max(smooth(-3, 4, d), 0.35 * (1 - this.map.pisted)), lake: false };
  }
}
