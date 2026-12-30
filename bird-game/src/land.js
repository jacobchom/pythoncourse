// ================================================================ LANDFORMS: arches, caves, overhangs and floating islands.
// Each is a density field on its own small grid (metres to the surface, negative inside rock). The mesh, collisions, lines of fire and
// landing surfaces all read that one field, so what you see is what you hit. Ravines are cut into the ground itself (carveLand).
const LAND = []; let landSpec = null;
// Only matches have them. Free flight keeps plain, natural ground: LAND is empty there, so nothing is drawn and nothing can be hit, and plants grow where the rock would stand.
// all: this map's landforms; tiles, obs: the plants and boulders on them; fill: plants of the open ground that make way for the rock
const LANDB = { all: [], on: true, built: false, tiles: [], obs: [], fill: [] };
const lH = (x, y, z) => { let q = Math.imul(x, 374761393) + Math.imul(y, 1103515245) + Math.imul(z, 668265263); q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967295; };
function ln3(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w); const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(lH(i, j, k), lH(i + 1, j, k), u), L(lH(i, j + 1, k), lH(i + 1, j + 1, k), u), v), L(L(lH(i, j, k + 1), lH(i + 1, j, k + 1), u), L(lH(i, j + 1, k + 1), lH(i + 1, j + 1, k + 1), u), v), w) * 2 - 1; }
const lSmin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
// distance to a line of points, each with its own radius; along = how far along (0..1)
function lPath(P, x, y, z, ys = 1) { let m = 1e9; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = (b[1] - a[1]) * ys, dz = b[2] - a[2], px = x - a[0], py = (y - a[1]) * ys, pz = z - a[2], t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1), d = Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - lerp(a[3], b[3], t); if (d < m) m = d; } return m; }
// broken rock: big soft swells, chiselled slabs and beds that stick out
function lRough(x, y, z, k, bed) { return k * (ln3(x * 0.045, y * 0.05, z * 0.045) * 3.2 + ln3(x * 0.13, y * 0.11, z * 0.13) * 1.3 - crags(x + y * 0.55, z - y * 0.4, 15, 5) * 3.4 + (Math.abs(((y + ln3(x * 0.03, 7, z * 0.03) * 5) / bed) % 1 + 1) % 1 < 0.42 ? 0.55 : -0.35)); }
// ---- shapes. Each returns { b: [x0, y0, z0, x1, y1, z1], f(x, y, z) }
const LSHAPE = {
  // an arch standing on the ground: a -> b are its feet, up = how high the crown rises above them
  arch(o) {
    const { a, b, up, r = 6, foot = 10 } = o, P = []; const ga = terrainH(...a), gb = terrainH(...b), n = 12, sx = b[1] - a[1], sz = a[0] - b[0], sl = Math.hypot(sx, sz), sk = o.skew || 0;
    for (let i = 0; i <= n; i++) { const t = i / n, h = Math.pow(Math.sin(Math.PI * t), 0.62), w = Math.sin(Math.PI * t) * sk; P.push([lerp(a[0], b[0], t) + sx / sl * w, lerp(ga, gb, t) - 7 * (1 - h) + up * h, lerp(a[1], b[1], t) + sz / sl * w, lerp(foot, r, Math.pow(h, 0.8)) * (1 + 0.24 * ln3(t * 5.3, up, a[0] * 0.1))]); }
    const R = foot + 9, x0 = Math.min(a[0], b[0]) - R - Math.abs(sk), x1 = Math.max(a[0], b[0]) + R + Math.abs(sk), z0 = Math.min(a[1], b[1]) - R - Math.abs(sk), z1 = Math.max(a[1], b[1]) + R + Math.abs(sk);
    return { b: [x0, Math.min(ga, gb) - 10, z0, x1, Math.max(ga, gb) + up + r + 7, z1], f: (x, y, z) => lPath(P, x, y, z, 1.12) - 1.2 + lRough(x, y, z, 1, o.bed || 5.5) - crags(x - y * 0.3, z + y * 0.6, 8, 4) * 1.7 };
  },
  // a hill of rock with a passage through it: tun = points of the passage, sky = holes in its roof
  cave(o) {
    const { at, w, d, h, yaw = 0, tun, r = 11 } = o, c = Math.cos(yaw), s = Math.sin(yaw), g0 = terrainH(...at), T = tun.map(([x, z, q]) => [x, terrainH(x, z) + (q ?? r) * 0.62, z, q ?? r]), R = Math.max(w, d) + 8; let lo = g0; for (let i = 0; i < 16; i++) lo = Math.min(lo, terrainH(at[0] + Math.sin(i * 0.3927) * w, at[1] + Math.cos(i * 0.3927) * d));
    const hx = Math.abs(w * c) + Math.abs(d * s) + 20, hz = Math.abs(w * s) + Math.abs(d * c) + 20;
    return { b: [at[0] - hx, lo - 8, at[1] - hz, at[0] + hx, g0 + h * 1.25 + 10, at[1] + hz], f: (x, y, z) => {
      const wq = 1 + 0.2 * ln3(x * 0.021, y * 0.02, z * 0.021), px = (x - at[0]) * wq, pz = (z - at[1]) * wq, u = (px * c - pz * s) / w, v = (px * s + pz * c) / d, q = Math.pow(Math.abs(u) ** 2.6 + Math.abs(v) ** 2.6, 1 / 2.6), sm = Math.min(w, d);
      const side = (q - 1) * sm * 0.9 + Math.max(0, y - g0) * 0.3 - 5, crown = (y - g0 - h * (1 - (o.flat ? 0.05 : 0.42) * q * q + (o.flat ? 0.08 : 0.24) * ln3(x * 0.026 + 4, 2, z * 0.026))) * 0.8; let m = -lSmin(-side, -crown, 9) + lRough(x, y, z, 1.25, o.bed || 6.5) - crags(x + y * 0.2, z + y * 0.35, 27, 9) * 5;
      let t = lPath(T, x, y, z, 1.12) + ln3(x * 0.09, y * 0.09, z * 0.09) * 1.7 - crags(x - y * 0.3, z + y * 0.5, 9, 8) * 1.3; for (const k of o.sky || []) t = lSmin(t, Math.max(Math.hypot(x - k[0], z - k[1]) - k[2] + ln3(x * 0.1, y * 0.06, z * 0.1) * 2, terrainH(x, z) + 6 - y), 6); t = Math.max(t, terrainH(x, z) + 1.3 + ln3(x * 0.16, 1, z * 0.16) * 0.7 - y); return Math.max(m, -t); } };
  },
  // a column of rock left standing: hoodoos with a hard cap, or stacks in the sea
  stack(o) {
    const { at, r, h, cap = 0, sd = 1 } = o, g0 = Math.max(terrainH(...at), -8), R = r * 1.9 + 7, lx = o.lean || 0;
    return { b: [at[0] - R, g0 - 6, at[1] - R, at[0] + R + lx, g0 + h + 7, at[1] + R], f: (x, y, z) => {
      const t = clamp((y - g0) / h, -0.2, 1.1), px = x - at[0] - lx * t * t, pz = z - at[1], neck = cap ? 1 - 0.5 * smooth(0.3, 0.72, t) + 0.62 * smooth(0.76, 0.82, t) : 1 - 0.32 * t, rad = r * (neck + 0.4 * Math.max(0, 0.22 - t) + 0.16 * ln3(sd * 7, y * 0.16, 1) + 0.1 * Math.sin(y * 0.9 + sd));
      return Math.max((Math.hypot(px * (1 + 0.15 * ln3(sd, y * 0.05, 4)), pz) - rad) * 0.85, (y - g0 - h * (1 - 0.05 * ln3(x * 0.2, sd, z * 0.2))) * 0.9) + lRough(x, y, z, 0.42, 3.2) + 0.4; } };
  },
  // a floating island: level top with hollows and knolls, hanging rock underneath
  isle(o) {
    const { at, y: Y, r, dep = r * 0.95, sd = 1 } = o, sqx = o.sq || 1, R = r * 1.22 + 5;
    return { b: [at[0] - R * Math.max(1, sqx), Y - dep - 8, at[1] - R, at[0] + R * Math.max(1, sqx), Y + r * 0.22 + 8, at[1] + R], float: true, f: (x, y, z) => {
      const px = (x - at[0]) / sqx, pz = z - at[1], a = Math.atan2(pz, px), e = 1 + 0.2 * ln3(Math.cos(a) * 1.3 + sd * 9, sd, Math.sin(a) * 1.3) + 0.09 * ln3(Math.cos(a) * 3.7, sd * 5, Math.sin(a) * 3.7), q = Math.hypot(px, pz) / (r * e);
      const top = Y + r * (0.1 * ln3(x * 1.7 / r + sd, 3, z * 1.7 / r) + 0.07 * (1 - q * q)) + ln3(x * 0.12, sd, z * 0.12) * 0.7 - Math.max(0, q - 0.86) * 9;
      const hang = Math.max(0, 1 - Math.pow(q, 1.55)), low = Y - 3.2 - dep * hang * (0.62 + 0.38 * ln3(x * 4.2 / r, sd * 3, z * 4.2 / r)) - Math.max(0, ln3(x * 0.11, sd * 7, z * 0.11)) * dep * 0.32 * hang;
      return Math.max((q - 1) * r * 0.75, (y - top) * 0.9, (low - y) * 0.52 + lRough(x, y, z, 0.62, 4.5) * smooth(Y + 0.5, Y - 5, y)); } };
  }
};
// the field is the same at every quality, so everyone online flies round the same rock; only the drawn surface is coarser on Lite (landThin)
function landBuildField(S) {
  const s = LSHAPE[S.k](S), c = S.c || 2.1, [x0, y0, z0, x1, y1, z1] = s.b, nx = Math.ceil((x1 - x0) / c) + 1, ny = Math.ceil((y1 - y0) / c) + 1, nz = Math.ceil((z1 - z0) / c) + 1, g = new Float32Array(nx * ny * nz); let i = 0;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let q = 0; q < nx; q++) { const e = !q || !j || !k || q === nx - 1 || j === ny - 1 || k === nz - 1; g[i++] = e ? c : s.f(x0 + q * c, y0 + j * c, z0 + k * c); }
  return { S, T: S.tun, g, nx, ny, nz, c, x0, y0, z0, x1: x0 + (nx - 1) * c, y1: y0 + (ny - 1) * c, z1: z0 + (nz - 1) * c, float: !!s.float };
}
function landThin(L, far) { // the same rock on a coarser grid, for drawing with fewer triangles
  const c = L.c * far, nx = Math.ceil((L.x1 - L.x0) / c) + 1, ny = Math.ceil((L.y1 - L.y0) / c) + 1, nz = Math.ceil((L.z1 - L.z0) / c) + 1, g = new Float32Array(nx * ny * nz); let i = 0; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let q = 0; q < nx; q++) g[i++] = Math.min(!q || !j || !k || q === nx - 1 || j === ny - 1 || k === nz - 1 ? c : lfAt(L, L.x0 + q * c, L.y0 + j * c, L.z0 + k * c), 40);
  return { g, nx, ny, nz, c, x0: L.x0, y0: L.y0, z0: L.z0, x1: L.x0 + (nx - 1) * c, y1: L.y0 + (ny - 1) * c, z1: L.z0 + (nz - 1) * c };
}
function lfAt(L, x, y, z) { // the field between its grid points; just outside the box it is at least the distance to the box
  const u = (x - L.x0) / L.c, v = (y - L.y0) / L.c, w = (z - L.z0) / L.c; if (u < 0 || v < 0 || w < 0 || u >= L.nx - 1 || v >= L.ny - 1 || w >= L.nz - 1) return 1e3;
  const i = u | 0, j = v | 0, k = w | 0, a = u - i, b = v - j, c = w - k, g = L.g, n = L.nx, m = n * L.ny, o = k * m + j * n + i;
  const p = g[o] + (g[o + 1] - g[o]) * a, q = g[o + n] + (g[o + n + 1] - g[o + n]) * a, r = g[o + m] + (g[o + m + 1] - g[o + m]) * a, s = g[o + m + n] + (g[o + m + n + 1] - g[o + m + n]) * a; return (p + (q - p) * b) * (1 - c) + (r + (s - r) * b) * c;
}
function landD(x, y, z) { let m = 1e3; for (const L of LAND) if (x > L.x0 && x < L.x1 && y > L.y0 && y < L.y1 && z > L.z0 && z < L.z1) { const d = lfAt(L, x, y, z); if (d < m) m = d; } return m; }
function landN(x, y, z, out) { const e = 0.9, f = (a, b) => (a > 500 ? 3 : a) - (b > 500 ? 3 : b); out.set(f(landD(x + e, y, z), landD(x - e, y, z)), f(landD(x, y + e, z), landD(x, y - e, z)), f(landD(x, y, z + e), landD(x, y, z - e))); return out.lengthSq() > 1e-8 ? out.normalize() : out.set(0, 1, 0); }
// the highest rock surface at or below y, or -1e9
function landTop(x, y, z, noFloat = false) { let best = -1e9; for (const L of LAND) { if (x <= L.x0 || x >= L.x1 || z <= L.z0 || z >= L.z1 || y < L.y0 || noFloat && L.float) continue; let h = Math.min(y, L.y1 - 0.01), d = lfAt(L, x, h, z); if (d < 0) continue; while (h > L.y0 && h > best) { const st = Math.max(0.35, Math.min(d, 6) * 0.6), n = h - st, e = lfAt(L, x, n, z); if (e < 0) { h -= st * d / (d - e); if (h > best) best = h; break; } h = n; d = e; } } return best; }
// the ground under a bird's feet at y; a rock wall right there counts as far too high to step onto
function footH(x, y, z) { const t = terrainH(x, z); if (!LAND.length) return t; for (const s of [1.1, 0.6, 0.3]) if (landD(x, y + s, z) > 0) return Math.max(t, landTop(x, y + s, z)); return y + 9; }
// first hit of a ray, or Infinity; the surface direction goes into n
function landRay(ox, oy, oz, dx, dy, dz, max, n) {
  let best = max, hit = false; for (const L of LAND) { let t0 = 0, t1 = best; const ax = (o, d, a, b) => { if (Math.abs(d) < 1e-9) return o > a && o < b; let p = (a - o) / d, q = (b - o) / d; if (p > q) [p, q] = [q, p]; if (p > t0) t0 = p; if (q < t1) t1 = q; return t0 < t1; };
    if (!ax(ox, dx, L.x0, L.x1) || !ax(oy, dy, L.y0, L.y1) || !ax(oz, dz, L.z0, L.z1)) continue; let t = t0 + 0.01, p = t;
    while (t < t1) { const d = lfAt(L, ox + dx * t, oy + dy * t, oz + dz * t); if (d <= 0) { let a = p, b = t; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (lfAt(L, ox + dx * m, oy + dy * m, oz + dz * m) <= 0) b = m; else a = m; } if (b < best) { best = b; hit = true; } break; } p = t; t += clamp(Math.min(d, 12) * 0.7, 0.4, 8); } }
  if (!hit) return Infinity; if (n) landN(ox + dx * best, oy + dy * best, oz + dz * best, n); return best;
}
// ---- surface: one vertex per crossed cell, pulled onto the surface; quads between neighbours
function landMesh(L) {
  const { g, nx, ny, nz, c } = L, m = nx * ny, id = new Int32Array(g.length).fill(-1), P = [], I = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const o = k * m + j * nx + i; let X = 0, Y = 0, Z = 0, n = 0; const E = (a, b, x, y, z, q) => { const u = g[a], v = g[b]; if (u < 0 === v < 0) return; const t = u / (u - v); X += x + (q === 0 ? t : 0); Y += y + (q === 1 ? t : 0); Z += z + (q === 2 ? t : 0); n++; };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { E(o + a * nx + b * m, o + a * nx + b * m + 1, 0, a, b, 0); E(o + a + b * m, o + a + b * m + nx, a, 0, b, 1); E(o + a + b * nx, o + a + b * nx + m, a, b, 0, 2); }
    if (n) { id[o] = P.length / 3; P.push(L.x0 + (i + X / n) * c, L.y0 + (j + Y / n) * c, L.z0 + (k + Z / n) * c); } }
  const quad = (a, b, d, e, f) => { if (f) I.push(a, b, d, a, d, e); else I.push(a, d, b, a, e, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = k * m + j * nx + i, s = g[o] < 0; if (s !== g[o + 1] < 0) quad(id[o - nx - m], id[o - m], id[o], id[o - nx], s); if (s !== g[o + nx] < 0) quad(id[o - m - 1], id[o - 1], id[o], id[o - m], s); if (s !== g[o + m] < 0) quad(id[o - 1 - nx], id[o - nx], id[o], id[o - 1], s); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals();
  const N = G.attributes.normal, n = P.length / 3, A = new Float32Array(n * 2); // x: how much sky the point sees, y: height above the ground
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N.getX(i), b = N.getY(i), d = N.getZ(i); let o = 0; for (const [r, w] of [[2.5, 0.3], [6, 0.35], [13, 0.35]]) o += w * clamp(Math.min(lfAt(L, x + a * r, y + b * r + r * 0.25, z + d * r), y + b * r + r * 0.25 - terrainH(x + a * r, z + d * r) + 1) / r, 0, 1); let up = 1; for (let h = 3; h < 60; h += 4) if (lfAt(L, x + a * 2 + h * 0.18, y + h, z + d * 2) < 0) { up = 0.45; break; } A[i * 2] = clamp(0.16 + o * 1.05, 0, 1) * up; A[i * 2 + 1] = y - terrainH(x, z); }
  G.setAttribute('aL', new THREE.BufferAttribute(A, 2)); G.computeBoundingSphere(); return G;
}
let _landM = {}, _landK = '';
function landMat(ice) {
  if (_landK !== settings.biome) { _landM = {}; _landK = settings.biome; } if (_landM[+ice]) return _landM[+ice]; const D = B === BIOMES.desert, A = B === BIOMES.arctic, T = B === BIOMES.tropics;
  const turf = D ? 'vec3(.40, .22, .12)' : A ? 'vec3(.74, .78, .84)' : T ? 'vec3(.075, .135, .028)' : 'vec3(.115, .15, .038)', rock = ice ? 'vec3(.34, .55, .68)' : D ? 'vec3(.46, .20, .105)' : A ? 'vec3(.23, .235, .245)' : T ? 'vec3(.215, .195, .17)' : 'vec3(.27, .245, .205)';
  const m = _landM[+ice] = LITE ? new THREE.MeshLambertMaterial() : new THREE.MeshStandardMaterial({ roughness: 0.94, envMapIntensity: 0.6 }); // Lite: one layer of detail and plain light
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, PHOTO, { uWet: WET_U, uCrag: { value: cragTexture() }, uTShadow: TS_U.uTShadow });
    sh.vertexShader = 'attribute vec2 aL; varying vec2 vL; varying vec3 vTW, vLN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = aL; vTW = position; vLN = normal;');
    sh.fragmentShader = PH_GLSL + `uniform sampler2D uCrag; uniform sampler2D uTShadow; uniform vec2 uWet; varying vec2 vL; varying vec3 vTW, vLN; vec3 lG; float lTurf;
      float lh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float ln(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(lh(i), lh(i + vec3(1,0,0)), f.x), mix(lh(i + vec3(0,1,0)), lh(i + vec3(1,1,0)), f.x), f.y), mix(mix(lh(i + vec3(0,0,1)), lh(i + vec3(1,0,1)), f.x), mix(lh(i + vec3(0,1,1)), lh(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float l1(float y, float s){ float i = floor(y), f = y - i; f = f * f * (3. - 2. * f); return mix(fract(sin(i * 12.9898 + s) * 43758.55), fract(sin((i + 1.) * 12.9898 + s) * 43758.55), f); } // beds only change with height
      ${CRAG_GLSL}\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 dX = dFdx(vTW), dY = dFdy(vTW), N = normalize(vLN), w = abs(N); w /= w.x + w.y + w.z; float rd = length(vViewPosition), n1 = ln(vTW * .11), n2 = ${LITE ? 'n1' : 'ln(vTW * .031 + 9.)'}, n4 = ${LITE ? '.5' : 'rd < 240. ? mix(ln(vTW * 1.3), .5, smoothstep(140., 240., rd)) : .5'}; lG = vec3(0.);
        vec4 rk = vec4(0.); vec2 wa = w.xz / max(w.x + w.z, 1e-3); wa = smoothstep(.2, .8, wa); wa /= max(wa.x + wa.y, 1e-3); float ft = smoothstep(.55, .9, w.y);
        ${LITE ? 'crag(rk, lG, wa, ft, 17., 0., 1., dX, dY);' : 'crag(rk, lG, wa, ft, 11., 0., .8, dX, dY); crag(rk, lG, wa, ft, 41., .37, .7, dX, dY); rk.xy /= 1.5;'}
        float sy = vTW.y + n1 * 5. + rk.x * 3., bed = l1(sy * ${D ? '.16' : '.3'}, 3.7) * .65 + l1(sy * ${D ? '.6' : '1.1'}, 9.2) * .35, run = ${LITE ? '.5' : 'w.y < .5 ? ln(vec3(vTW.x * .3, vTW.y * .03, vTW.z * .3)) : .5'};
        vec3 c = ${rock} * (.5 + .95 * rk.x) * (1. - .5 * rk.y) * (.82 + .36 * n2) * mix(1., .62 + .7 * run, smoothstep(.5, .1, w.y)); c *= ${D ? 'mix(vec3(.68, .56, .55), vec3(1.5, 1.55, 1.6), smoothstep(.3, .75, bed))' : 'mix(vec3(.8, .8, .82), vec3(1.16, 1.13, 1.08), smoothstep(.3, .7, bed))'};
        ${ice ? 'c = mix(c, vec3(.10, .33, .50), .45 * smoothstep(.6, .2, bed + rk.x * .3)); c = mix(vec3(dot(c, vec3(.33))) * vec3(.62, .95, 1.2), c, .6); if (false)' : 'if (uPhOn > .5)'} { vec2 ph; float pn = 1. - smoothstep(${LITE ? '15., 60.' : '60., 200.'}, rd), pf = smoothstep(40., 120., rd); ph = phT(lG, 0., vTW, w, 23., 0., dX, dY); c *= mix(vec3(1.), .35 + .65 * vec3(ph.x), .35 + .4 * pf); if (pn > .01) { ph = phT(lG, 0., vTW, w, 4.7, .6 * pn, dX, dY); c *= mix(vec3(1.), (.14 + .86 * ph.x) * (1. + uPhA[0] * ph.y), pn); } }
        lG -= N * dot(lG, N); vec3 rn = normalize(N - lG); float upw = rn.y * .55 + N.y * .45;
        float cav = smoothstep(.42, .2, vL.x) * smoothstep(.5, .8, N.y); c = mix(c, vec3(.15, .12, .085) * (.55 + .5 * n4 + .5 * n1), cav * .7); lTurf = smoothstep(${A ? '.42, .66' : D ? '.62, .84' : '.60, .78'}, upw + (n1 - .5) * .28 + (n4 - .5) * .1) * smoothstep(.3, .62, vL.x); float th = smoothstep(.5, 0., vL.x);
        vec3 t = ${turf} * (.62 + .5 * n1 + .35 * n4) * (.8 + .5 * n2); if (uPhOn > .5 && lTurf > .01) { float L = ${D ? '1.' : '2.'}; vec4 a = phG(L, vec2(vTW.x, -vTW.z), 5.3, vec2(dX.x, -dX.z), vec2(dY.x, -dY.z)); float k = 1. - smoothstep(40., 220., rd); t *= mix(1., .3 + .75 * a.x, k); lG = mix(lG, vec3(-a.y, 0., -a.z) * .3 * k, lTurf); }
        ${A || D || ice ? '' : `float mo = smoothstep(.52, .74, ${LITE ? 'n1' : 'ln(vTW * .19 + 4.)'} * .6 + n4 * .25 + run * .15) * smoothstep(-.35, .5, upw) * (1. - .5 * th); c = mix(c, vec3(.085, .105, .03) * (.6 + .8 * n4), mo * .75); float so = smoothstep(.0, .5, N.y + .55) * smoothstep(.5, .15, abs(N.y - .28)) ; c = mix(c, vec3(.13, .085, .05) * (.6 + .8 * n4), so * .35 * step(.2, vL.x));`}
        c = mix(c, t, lTurf); c *= mix(1., .62, uWet.x * (1. - lTurf)); c *= mix(vec3(.55, .6, .72), vec3(1.), smoothstep(.0, .6, vL.x)); diffuseColor.rgb = c; }`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal - (viewMatrix * vec4(lG, 0.)).xyz);')
      .replace('#include <aomap_fragment>', `{ float ao = vL.x, tsm = 1. - texture2D(uTShadow, (vTW.xz + ${HALF.toFixed(1)}) / ${WORLD.toFixed(1)}).r * .9 * smoothstep(30., 0., vL.y); reflectedLight.indirectDiffuse *= .14 + .95 * ao; reflectedLight.indirectDiffuse += diffuseColor.rgb * smoothstep(.1, -.7, vLN.y) * smoothstep(2., 14., vL.y) * (.25 + .75 * ao) * directionalLights[0].color * max(directionalLights[0].direction.y * .5 + .5, 0.) * vec3(.15, .15, .1); reflectedLight.directDiffuse *= tsm * smoothstep(.02, .4, ao); reflectedLight.directSpecular *= tsm * ao; reflectedLight.indirectSpecular *= ao * ao;${ice ? ' reflectedLight.indirectDiffuse += vec3(.012, .05, .085) * (.5 + .8 * (1. - ao)) * (.4 + directionalLights[0].color.g);' : ''} }`);
    if (ice && !LITE) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.24, .95, lTurf);');
  }; const key = 'land' + settings.biome + LITE + !!ice; m.customProgramCacheKey = () => key; return m;
}
// roots, vines or icicles hanging from the undersides
function landHang(L, R) {
  const P = [], N = [], I = [], C = new THREE.Color(), K = [], ice = B === BIOMES.arctic, n = Math.round(80 * (L.x1 - L.x0) / 100);
  for (let q = 0; q < n; q++) { const x = lerp(L.x0, L.x1, R()), z = lerp(L.z0, L.z1, R()); let y = L.y0; while (y < L.y1 && lfAt(L, x, y, z) > 0) y += 0.8; if (y >= L.y1 || lfAt(L, x, y + 1, z) > -0.2 || L.float === false && y - terrainH(x, z) < 6) continue;
    const len = (ice ? 1.5 + R() * 5 : 3 + R() * R() * 15), w = ice ? 0.25 + R() * 0.35 : 0.05 + R() * 0.09, a = R() * 6.28, sw = ice ? 0 : 0.5 + R() * 1.4, m = ice ? 2 : 6, b = P.length / 3; if (B === BIOMES.desert) return null; C.set(ice ? 0xbcd6ea : R() < 0.5 ? 0x3a2c1c : 0x3f4a1e); if (LITE && q % 3) continue; // a third of them, but the same random numbers used
    for (let i = 0; i <= m; i++) { const t = i / m, r = w * (1 - t * 0.9), X = x + Math.sin(a + t * 2.4) * sw * t, Z = z + Math.cos(a + t * 1.9) * sw * t; for (let j = 0; j < 4; j++) { const e = j * 1.571, c = Math.cos(e), s = Math.sin(e); P.push(X + c * r, y + 0.7 - len * t, Z + s * r); N.push(c, 0, s); K.push(C.r, C.g, C.b); if (i) { const o = b + (i - 1) * 4 + j, u = b + (i - 1) * 4 + (j + 1) % 4; I.push(o, u, o + 4, u, u + 4, o + 4); } } } }
  if (!I.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: ice ? 0.15 : 0.9, side: THREE.DoubleSide })); o.castShadow = !LITE; o.receiveShadow = true; return o;
}
// ---- where they stand. Places are metres from the village; [x, z]
const LANDS = {
  island: { rav: [{ p: [[-640, -350], [-500, -190], [-410, -20], [-425, 160], [-330, 330], [-190, 470]], fl: -2.2, w: 15, wall: 25, rim: 5 }], at: [
    { k: 'arch', a: [-463, -20], b: [-357, -26], up: 30, r: 6.5, foot: 13, skew: 7 }, { k: 'arch', a: [-374, 366], b: [-292, 288], up: 21, r: 5.2, foot: 11, skew: -5 },
    { k: 'cave', at: [395, -30], w: 62, d: 84, h: 52, tun: [[372, -140, 13], [396, -86], [382, -30, 14], [410, 28], [392, 84, 13]], r: 11.5, sky: [[384, -26, 8]], c: 2.4 },
    { k: 'isle', at: [-95, -225], y: 128, r: 40, sd: 1, sq: 1.15 }, { k: 'isle', at: [-215, -320], y: 158, r: 25, sd: 2 }, { k: 'isle', at: [35, -345], y: 104, r: 20, sd: 3 }, { k: 'isle', at: [120, 240], y: 120, r: 35, sd: 4 } ] },
  desert: { rav: [{ p: [[170, -590], [250, -430], [365, -315], [345, -175], [425, -60], [535, 50]], fl: 6, w: 6, wall: 17, rim: 27, rs: 34, open: 1 }], at: [
    { k: 'arch', a: [280, -345], b: [398, -420], up: 25, r: 8, foot: 12, skew: 4, bed: 4 }, { k: 'arch', a: [320, -100], b: [430, -150], up: 28, r: 6.5, foot: 11, skew: -5, bed: 4 },
    { k: 'arch', a: [-345, 352], b: [-262, 392], up: 47, r: 9.5, foot: 14, skew: 5, bed: 4 }, { k: 'arch', a: [-222, 398], b: [-160, 424], up: 34, r: 7.4, foot: 12, skew: -4, bed: 4 }, { k: 'arch', a: [-118, 436], b: [-66, 446], up: 25, r: 6.2, foot: 10, bed: 3.4 },
    { k: 'cave', at: [-432, -110], w: 66, d: 92, h: 74, flat: 1, bed: 8, tun: [[-452, -226, 14], [-430, -170], [-446, -108, 15], [-420, -50], [-440, 12, 14]], r: 12, sky: [[-444, -112, 9]], c: 2.5 },
    { k: 'stack', at: [95, 405], r: 7, h: 42, cap: 1, sd: 1, lean: 3 }, { k: 'stack', at: [142, 452], r: 9, h: 58, cap: 1, sd: 2 }, { k: 'stack', at: [58, 478], r: 5.5, h: 31, cap: 1, sd: 3, lean: -2 }, { k: 'stack', at: [205, 418], r: 6.5, h: 37, cap: 1, sd: 4 }, { k: 'stack', at: [-130, -430], r: 8, h: 47, cap: 1, sd: 5, lean: 4 }, { k: 'stack', at: [-185, -475], r: 6, h: 33, cap: 1, sd: 6 },
    { k: 'isle', at: [10, -245], y: 118, r: 37, dep: 23, sd: 5, sq: 1.2 }, { k: 'isle', at: [130, 255], y: 124, r: 30, dep: 18, sd: 6 }, { k: 'isle', at: [-300, -330], y: 150, r: 24, dep: 17, sd: 7 } ] },
  arctic: { rav: [{ p: [[-640, 40], [-480, 140], [-335, 225], [-190, 330], [-50, 410], [90, 465], [240, 520]], fl: -2.5, w: 9, wall: 19, rim: 13, rs: 24, open: 1 }], at: [
    { k: 'arch', a: [-372, 280], b: [-296, 170], up: 21, r: 6, foot: 12, skew: 6, ice: 1 }, { k: 'arch', a: [-78, 470], b: [-20, 350], up: 24, r: 5.4, foot: 12, skew: -7, ice: 1 }, { k: 'arch', a: [300, 330], b: [385, 395], up: 40, r: 6.5, foot: 12, skew: 6, ice: 1 },
    { k: 'cave', at: [-425, -50], w: 60, d: 86, h: 50, ice: 1, bed: 5, tun: [[-440, -160, 13], [-416, -102], [-436, -48, 14], [-412, 8], [-428, 66, 13]], r: 11.5, sky: [[-434, -52, 8]], c: 2.4 },
    { k: 'isle', at: [385, 85], y: 104, r: 32, dep: 44, sd: 8 }, { k: 'isle', at: [235, -115], y: 146, r: 29, dep: 38, sd: 9 }, { k: 'isle', at: [225, 370], y: 122, r: 17, dep: 34, sd: 10, ice: 1 }, { k: 'isle', at: [-262, 108], y: 126, r: 28, dep: 32, sd: 11 } ] },
  tropics: { rav: [{ p: [[430, 470], [310, 350], [165, 310], [30, 345], [-85, 430], [-200, 540]], fl: -2.5, w: 14, wall: 42, rim: 4, rs: 26 }], at: [
    { k: 'arch', a: [20, 405], b: [50, 285], up: 16, r: 6.5, foot: 13, skew: 8 }, { k: 'arch', a: [262, 385], b: [345, 292], up: 14, r: 6, foot: 13, skew: -6 },
    { k: 'cave', at: [-425, -20], w: 58, d: 84, h: 48, tun: [[-440, -128, 13], [-414, -72], [-434, -18, 14], [-410, 38], [-424, 94, 13]], r: 11.5, sky: [[-432, -20, 8]], c: 2.4 },
    { k: 'arch', a: [-62, -372], b: [28, -420], up: 52, r: 7.5, foot: 15, skew: 6 }, { k: 'stack', at: [-128, -470], r: 11, h: 54, sd: 1 }, { k: 'stack', at: [96, -505], r: 9, h: 40, sd: 2, lean: 3 }, { k: 'stack', at: [-20, -540], r: 13, h: 66, sd: 3 }, { k: 'stack', at: [55, -345], r: 6, h: 23, sd: 4 },
    { k: 'isle', at: [-105, -225], y: 112, r: 35, sd: 12, sq: 1.15 }, { k: 'isle', at: [70, -600], y: 128, r: 25, sd: 13 }, { k: 'isle', at: [-70, 220], y: 166, r: 30, sd: 14 }, { k: 'isle', at: [103, 18], y: 172, r: 28, dep: 25, sd: 15 } ] }
};
const LAND_AT = { island: [-1061.5, -849.2], arctic: [-693.5, 1755.2], desert: [1816.2, -819.3], tropics: [-202.4, -706.6] };
// smooth line through the points
function lCurve(p, st = 14) { const c = new THREE.CatmullRomCurve3(p.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = Math.ceil(c.getLength() / st); return c.getSpacedPoints(n).map(v => [v.x, v.z]); }
const landCut = new Set(); // ground points that became ravine walls
// ---- the ground round the village is the same at every quality. FINE holds it twice: P at High's 15.65 m spacing (every placement is decided on it) and
// A six times finer, where the ravine walls get real rock relief. Outside the walls the two are the same surface. Lite's own coarse ground only starts beyond it.
const FN = 6, FH = 100, HSTEP = WORLD / 1150, FINE = { on: 0, x0: 0, z0: 0, i0: 0, j0: 0, P0: new Float32Array((FH + 1) ** 2), P: new Float32Array((FH + 1) ** 2), A: new Float32Array((FH * FN + 1) ** 2), rock: new Uint8Array(FH * FH), tex: { value: null }, box: { value: new THREE.Vector4(0, 0, 1, 0) } };
const PLACING = LITE ? 1 : 0; // the ground plants, fields and lift are placed on: High keeps its own unrounded grid, so nothing it grows has moved
const LANDCODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
// numbers packed as text: zigzag, 5 bits a letter, bit 6 = more to come
function unpackN(t) { const o = []; let v = 0, s = 1; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i), q = c > 96 ? c - 71 : c > 64 ? c - 65 : c > 47 ? c + 4 : c === 43 ? 62 : 63; v += (q & 31) * s; if (q & 32) s *= 32; else { o.push(v & 1 ? -(v + 1) / 2 : v / 2); v = 0; s = 1; } } return o; }
function packN(L) { let t = ''; for (let n of L) { n = Math.round(n); let v = n < 0 ? -2 * n - 1 : 2 * n; do { const q = v % 32; v = Math.floor(v / 32); t += LANDCODE[v ? q + 32 : q]; } while (v); } return t; }
function fineH(x, z) { // terrainH inside the patch, NaN outside it
  const f = FINE, two = f.on === 2, n = two ? FH * FN : FH, k = two ? FN / HSTEP : 1 / HSTEP, u = (x - f.x0) * k, v = (z - f.z0) * k; if (!(u >= 0 && v >= 0 && u < n && v < n)) return NaN;
  const i = u | 0, j = v | 0, a = u - i, b = v - j, D = two ? f.A : f.P, o = j * (n + 1) + i, h = D[o + 1], w = D[o + n + 1]; if (a + b <= 1) { const q = D[o]; return q + (h - q) * a + (w - q) * b; } const q = D[o + n + 2]; return q + (w - q) * (1 - a) + (h - q) * (1 - b);
}
// one point of ground after the ravine went through it. al = how far along, d = metres from its middle line, fine = with rock relief on the walls
const _cut = [0, 0];
function cutAt(r, x, z, d, al, h, fine) {
  const end = smooth(0, 0.13, al) * (r.open ? 1 : smooth(1, 0.87, al)), wob = noise(x * 0.012, z * 0.012) * 7; let e = d + wob, k = 1 - smooth(r.w + 4, r.w + r.wall, e); const bed = r.fl - 4 + e * 0.42, rim = (r.rim || 0) * Math.exp(-(((d - r.w - r.wall - 8) / (r.rs || 18)) ** 2)) * end;
  if (fine) { // buttresses and clefts push the wall in and out, and on wide walls a broken ledge runs along it
    const m = smooth(r.w + 1, r.w + 9, e) * smooth(r.w + r.wall + 26, r.w + r.wall + 4, e), W = r.wall - 4; e += m * (crags(x, z, 31, 21) * 13 + crags(x + 7, z - 3, 13, 8) * 5 + noise(x * 0.07, z * 0.07) * 2.5); const t = (e - r.w - 4) / W, q = 0.42 + 0.3 * noise(x * 0.018 + 5, z * 0.018), s = smooth(13, 24, W); k = 1 - lerp(smooth(0.04, 0.96, t), q * smooth(0, 0.42, t) + (1 - q) * smooth(0.56, 1, t), s); }
  _cut[0] = lerp(h + rim, Math.min(h, bed), k * end); _cut[1] = k * end; return _cut[0];
}
const ravNear = (C, x, z) => { let d = 1e9, al = 0; for (let i = 0; i < C.length - 1; i++) { const [ax, az] = C[i], bx = C[i + 1][0] - ax, bz = C[i + 1][1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz), 0, 1), q = Math.hypot(x - ax - bx * t, z - az - bz * t); if (q < d) { d = q; al = (i + t) / (C.length - 1); } } return [d, al]; };
function carveLand() {
  landCut.clear(); const f = FINE, N = FH + 1, F = FH * FN, [vx, vz] = LAND_AT[settings.biome], LS = WORLD / 575, bk = LITE && LAND_BAKED[settings.biome], ci = Math.round((vx + HALF) / LS) * 2 - FH / 2, cj = Math.round((vz + HALF) / LS) * 2 - FH / 2, k0 = LITE ? 0.5 : 1; f.on = 0; f.i0 = ci; f.j0 = cj; f.x0 = -HALF + ci * HSTEP; f.z0 = -HALF + cj * HSTEP; f.rock.fill(0);
  // the ground before the ravines. High has it; Lite unpacks it (the desert is a plain formula) and eases into its own ground over the last 94 m
  if (!LITE) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) f.P0[j * N + i] = Math.round(heights[(cj + j) * NV + ci + i] * 100) / 100;
  else { if (B === BIOMES.desert) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) f.P0[j * N + i] = Math.round(Math.fround(rawHeight(-HALF + (ci + i) * HSTEP, -HALF + (cj + j) * HSTEP)) * 100) / 100; else { const L = unpackN(bk.h), Q = new Int32Array(N * N); for (let i = 0; i < N * N; i++) { const l = i % N ? Q[i - 1] : 0, u = i >= N ? Q[i - N] : 0, c = i % N && i >= N ? Q[i - N - 1] : 0; Q[i] = L[i] + l + u - c; f.P0[i] = Q[i] / 100; } }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const w = Math.min(i, j, FH - i, FH - j) / 6; if (w < 1) f.P0[j * N + i] = lerp(terrainH(f.x0 + i * HSTEP, f.z0 + j * HSTEP), f.P0[j * N + i], w * w * (3 - 2 * w)); } }
  f.P.set(f.P0); const P = f.P, A = f.A, near = [];
  for (const r of LANDS[settings.biome].rav) { const C = lCurve(r.p.map(([x, z]) => [x + vx, z + vz])), R = r.w + r.wall + 40 + (r.rs || 18) * 1.6; near.push([r, C]);
    for (let j = 1; j < FH; j++) for (let i = 1; i < FH; i++) { const x = f.x0 + i * HSTEP, z = f.z0 + j * HSTEP, [d, al] = ravNear(C, x, z); if (d > R) continue; const o = j * N + i; P[o] = cutAt(r, x, z, d, al, P[o], false); if (_cut[1] > 0.02) landCut.add(o); if (!LITE) { const g = (cj + j) * NV + ci + i; heights[g] = cutAt(r, x, z, d, al, heights[g], false); } for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (d < r.w + r.wall + 30 && smooth(0, 0.13, al) * (r.open ? 1 : smooth(1, 0.87, al)) > 0.02) f.rock[(j + b) * FH + i + a] = 1; } }
  // every second point of the patch is one of Lite's own
  if (LITE) for (let j = 0; j <= FH; j += 2) for (let i = 0; i <= FH; i += 2) heights[(cj + j) * k0 * NV + (ci + i) * k0] = P[j * N + i]; 
  // the fine copy: flat between the points of P, except in the cells the walls run through
  const M = F + 1, at = (i, j) => f.P0[clamp(j, 0, FH) * N + clamp(i, 0, FH)], cr = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const cx = Math.min(FH - 1, i / FN | 0), cz = Math.min(FH - 1, j / FN | 0), u = i / FN - cx, v = j / FN - cz, o = cz * N + cx, a = P[o], b = P[o + 1], c = P[o + N], d = P[o + N + 1]; A[j * M + i] = u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); }
  for (let j = 1; j < F; j++) for (let i = 1; i < F; i++) { const cx = i / FN | 0, cz = j / FN | 0; if (!f.rock[cz * FH + cx]) continue; const u = i % FN, v = j % FN; if (!u && !f.rock[cz * FH + cx - 1] || !v && !f.rock[(cz - 1) * FH + cx] || !u && !v && !f.rock[(cz - 1) * FH + cx - 1]) continue; const x = f.x0 + i * HSTEP / FN, z = f.z0 + j * HSTEP / FN, a = u / FN, b = v / FN; let h = cr(...[-1, 0, 1, 2].map(q => cr(at(cx - 1, cz + q), at(cx, cz + q), at(cx + 1, cz + q), at(cx + 2, cz + q), a)), b); for (const [r, C] of near) { const [d, al] = ravNear(C, x, z); h = cutAt(r, x, z, d, al, h, true); } A[j * M + i] = h; }
  if (f.tex.value) f.tex.value.dispose(); const t = f.tex.value = new THREE.DataTexture(A, M, M, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; f.box.value.set(f.x0, f.z0, FN / HSTEP, F);
}
// ground cells the patch draws instead of the big ground, while the big ground is at its finest. High only hands over the rock walls
const fineCell = (ix, iz) => LITE ? ix * 2 >= FINE.i0 && ix * 2 < FINE.i0 + FH && iz * 2 >= FINE.j0 && iz * 2 < FINE.j0 + FH : ix >= FINE.i0 && ix < FINE.i0 + FH && iz >= FINE.j0 && iz < FINE.j0 + FH && FINE.rock[(iz - FINE.j0) * FH + ix - FINE.i0] > 0;
// the patch as a mesh, one per ground tile. ink(x, z, h, slope, mean height around, colour, rock bytes) paints a point; G holds the big ground's normals and colours, taken over at the seam
function fineMesh(sp, mat, ink, G) {
  const f = FINE, M = FH * FN + 1, id = new Map(), P = [], N = [], C = [], K = [], I = [], c = new THREE.Color(), rk = [0, 0, 0, 0], q = LITE ? 2 : 1, x0 = Math.max(0, sp.x0 * q - f.i0), x1 = Math.min(FH, sp.x1 * q - f.i0), z0 = Math.max(0, sp.z0 * q - f.j0), z1 = Math.min(FH, sp.z1 * q - f.j0), S = HSTEP / FN, A = f.A; if (x0 >= x1 || z0 >= z1) return null;
  const drawn = (i, j) => i >= 0 && j >= 0 && i < FH && j < FH && (LITE || f.rock[j * FH + i] > 0), hat = (i, j) => A[clamp(j, 0, M - 1) * M + clamp(i, 0, M - 1)];
  const vert = (i, j) => { const key = j * M + i; let k = id.get(key); if (k !== undefined) return k; k = P.length / 3; id.set(key, k); const x = f.x0 + i * S, z = f.z0 + j * S, h = A[key]; let w = 0, r = 0; for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const u = Math.floor((i + a * 0.01) / FN), v = Math.floor((j + b * 0.01) / FN); if (drawn(u, v)) w++; if (u >= 0 && v >= 0 && u < FH && v < FH && f.rock[v * FH + u]) r++; }
    const e = r === 4 ? 1 : FN, sx = (hat(i + e, j) - hat(i - e, j)) / (2 * e * S), sz = (hat(i, j + e) - hat(i, j - e)) / (2 * e * S), l = Math.hypot(sx, 1, sz); let n = [-sx / l, 1 / l, -sz / l]; const u = clamp((x + HALF) / STEP, 0, SEG - 0.001), v = clamp((z + HALF) / STEP, 0, SEG - 0.001), o = (v | 0) * NV + (u | 0), a = u % 1, b = v % 1, mix = (T, m, y) => (T[o * m + y] * (1 - a) + T[(o + 1) * m + y] * a) * (1 - b) + (T[(o + NV) * m + y] * (1 - a) + T[(o + NV + 1) * m + y] * a) * b;
    if (w < 4) { n = [0, 1, 2].map(y => mix(G.n, 3, y)); c.setRGB(mix(G.c, 3, 0), mix(G.c, 3, 1), mix(G.c, 3, 2)); for (let y = 0; y < 4; y++) rk[y] = mix(G.r, 4, y); } else ink(x, z, h, Math.max(Math.hypot(sx, sz), r === 4 ? Math.hypot(hat(i + 3, j) - hat(i - 3, j), hat(i, j + 3) - hat(i, j - 3)) / (6 * S) : 0), mix(G.avg, 1, 0), c, rk); // grass only on real ledges, not on every tooth of the rim
    P.push(x, h, z); N.push(...n); C.push(c.r, c.g, c.b); K.push(...rk); return k; };
  const skirt = (i, j, i2, j2) => { const a = vert(i, j), b = vert(i2, j2), k = P.length / 3; for (const q of [a, b]) { P.push(P[q * 3], P[q * 3 + 1] - 1.5, P[q * 3 + 2]); N.push(N[q * 3], N[q * 3 + 1], N[q * 3 + 2]); C.push(C[q * 3], C[q * 3 + 1], C[q * 3 + 2]); K.push(K[q * 4], K[q * 4 + 1], K[q * 4 + 2], K[q * 4 + 3]); } I.push(a, k, b, b, k, k + 1, a, b, k, b, k + 1, k); }; // a short lip under the seam, so no pixel of sky shows through it
  for (let j = z0; j < z1; j++) for (let i = x0; i < x1; i++) { if (!drawn(i, j)) continue; const st = f.rock[j * FH + i] ? 1 : FN; for (let b = 0; b < FN; b += st) for (let a = 0; a < FN; a += st) { const X = i * FN + a, Z = j * FN + b, p = vert(X, Z), r = vert(X + st, Z), s = vert(X, Z + st), t = vert(X + st, Z + st); I.push(p, s, r, r, s, t); }
    const X = i * FN, Z = j * FN, me = f.rock[j * FH + i], off = (a, b) => !drawn(a, b) || me && !f.rock[b * FH + a]; if (off(i, j - 1)) skirt(X, Z, X + FN, Z); if (off(i, j + 1)) skirt(X + FN, Z + FN, X, Z + FN); if (off(i - 1, j)) skirt(X, Z + FN, X, Z); if (off(i + 1, j)) skirt(X + FN, Z, X + FN, Z + FN); }
  if (!I.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aRock', new THREE.BufferAttribute(new Uint8Array(K), 4, true)); g.setIndex(I); g.computeBoundingSphere(); g.computeBoundingBox(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
// Lite grows far fewer plants of its own, so inside the arena it swaps the solid ones for the very trees and boulders High has there
const ARENA_IN = 690, solidPlant = (geo, H) => geo === 'rock' ? H > 2.5 : H > 3;
function arenaPlants(geo) { const t = LITE && LAND_BAKED[settings.biome].t[geo], o = []; if (!t) return o; const L = unpackN(t); let x = 0, z = 0; for (let i = 0; i + 4 < L.length; i += 5) { x += L[i]; z += L[i + 1]; const X = village.x + x / 32, Z = village.z + z / 32; o.push({ x: X, z: Z, h: terrainH(X, Z), H: L[i + 2] / 50, rot: L[i + 4] / 10, w: L[i + 3] / 100 }); } return o; }
function shapeLand() { // the fields, before anything grows: plants keep out of the rock
  FINE.on = 1; LAND.length = 0; LANDB.on = true; LANDB.built = false; LANDB.tiles = []; LANDB.obs = []; LANDB.fill = []; _landM = {}; _landK = ''; const [ox, oz] = LAND_AT[settings.biome], T = p => [p[0] + ox, p[1] + oz, ...p.slice(2)]; for (const s of LANDS[settings.biome].at) { const S = { ...s }; for (const k of ['at', 'a', 'b']) if (S[k]) S[k] = T(S[k]).slice(0, 2); for (const k of ['tun', 'sky']) if (S[k]) S[k] = S[k].map(T); LAND.push(landBuildField(S)); }
  LANDB.all = LAND.slice();
}
function landShow(on) { // the landforms come with a match and go with it. Their meshes are only made the first time a match needs them
  if (on === LANDB.on && (LANDB.built || !on)) return; LANDB.on = on; LAND.length = 0; if (on) LAND.push(...LANDB.all);
  if (on && !LANDB.built) { LANDB.built = true; const n = treeTiles.length; obLog = LANDB.obs; try { buildLand(); } finally { obLog = null; } LANDB.tiles = treeTiles.slice(n); if (!building) try { primeShaders(); } catch (e) { /* they compile when first seen */ } }
  else if (LANDB.built) { if (on) { treeTiles.push(...LANDB.tiles); for (const o of LANDB.obs) addObstacle(o); } else { const T = new Set(LANDB.tiles), O = new Set(LANDB.obs); treeTiles.splice(0, treeTiles.length, ...treeTiles.filter(t => !T.has(t))); for (const [k, l] of obstacles) if (l.some(o => O.has(o))) obstacles.set(k, l.filter(o => !O.has(o))); } }
  if (!on) for (const L of LANDB.all) for (const m of [L.mesh, L.far, L.hang]) if (m) m.visible = false;
  for (const f of LANDB.fill) { const o = f.i * 16; for (let a = 0; a < 16; a++) if (a < 12) f.e.M[o + a] = on ? f.M[a] * 1e-4 : f.M[a]; f.e.state = ''; if (f.o) { const k = Math.floor(f.o.x / OB_CELL) + ',' + Math.floor(f.o.z / OB_CELL), l = obstacles.get(k) || []; if (on) obstacles.set(k, l.filter(q => q !== f.o)); else addObstacle(f.o); } }
  PF.wait = true; _tsX = 1e9; SKL.key = '';
}
const nearMouth = (L, x, z) => { if (!L.T) return false; const P = L.T, n = P.length - 1, ex = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); return [a[0] + (a[0] - b[0]) / l * 45, a[1] + (a[1] - b[1]) / l * 45]; }, Q = [ex(P[0], P[1]), ...P, ex(P[n], P[n - 1])]; for (let i = 0; i <= n + 1; i++) { const [ax, az] = Q[i], bx = Q[i + 1][0] - ax, bz = Q[i + 1][1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz), 0, 1); if (Math.hypot(x - ax - bx * t, z - az - bz * t) < 17) return true; } return false; };
const onCut = (x, z) => landCut.size > 0 && landCut.has(Math.round((z - FINE.z0) / HSTEP) * (FH + 1) + Math.round((x - FINE.x0) / HSTEP)) && terrainNormal(x, z, _ln).y < 0.74; // nothing stands on a sheer wall
const inLand = (x, z) => onCut(x, z) || LAND.some(L => nearMouth(L, x, z) || !L.float && x > L.x0 && x < L.x1 && z > L.z0 && z < L.z1 && (lfAt(L, x, terrainH(x, z) + 1, z) < 2.5 || lfAt(L, x, terrainH(x, z) + 6, z) < 2.5));
function buildLand() {
  if (!LAND.length) return; let R = mulberry32(5150); const isl = B === BIOMES.island, L4 = { big: [], pine: [], low: [], fern: [], rock: [] }, tr = B === BIOMES.tropics, cold = B === BIOMES.arctic;
  for (const L of LAND) { const o = new THREE.Mesh(landMesh(LITE ? landThin(L, 1.3) : L), landMat(!!L.S.ice)); o.castShadow = o.receiveShadow = true; world.add(fixed(o)); L.mesh = o; const h = landHang(L, R); if (h) world.add(fixed(h)); L.hang = h;
    { const f = new THREE.Mesh(landMesh(landThin(L, LITE ? 2.73 : 2.1)), o.material); f.castShadow = f.receiveShadow = true; f.visible = false; world.add(fixed(f)); L.far = f; } // a quarter of the triangles, for when it is a long way off
    const area = (L.x1 - L.x0) * (L.z1 - L.z0), put = (n, l, H0, H1, gap, flat) => { for (let i = 0, k = 0; i < n * 14 && k < n; i++) { const x = lerp(L.x0, L.x1, R()), z = lerp(L.z0, L.z1, R()), h = landTop(x, 1e4, z); if (h < terrainH(x, z) + 1 || L.T && h < terrainH(x, z) + 12 && nearMouth(L, x, z)) continue; landN(x, h + 0.1, z, _ln); if (_ln.y < flat || lfAt(L, x + 1.5, h - 1, z) > 0 || lfAt(L, x - 1.5, h - 1, z) > 0 || lfAt(L, x, h - 1, z + 1.5) > 0 || lfAt(L, x, h - 1, z - 1.5) > 0) continue; if (gap && l.some(q => Math.hypot(q.x - x, q.z - z) < gap)) continue; l.push({ x, z, h, H: lerp(H0, H1, R()), rot: R() * 6.28, w: 0.85 + R() * 0.5 }); k++; } };
    if (isl || B === BIOMES.tropics) { const f = L.float ? 1 : 0.35; put(Math.round(area * f / 620), L4.big, 5, 11, 6, 0.86); if (isl) put(Math.round(area * f / 1500), L4.pine, 7, 13, 5, 0.86); put(Math.round(area * f / 190), L4.low, 1.1, 2.4, 2, 0.8); { const was = R; if (!LITE) { R = mulberry32(977 + LAND.indexOf(L)); put(Math.round(area * f / 34), L4.fern, 0.5, 1.15, 0, 0.78); R = was; } } put(Math.round(area * f / 700), L4.rock, 1, 2.6, 4, 0.7); } else if (cold) { if (L.float && !L.S.ice) { put(Math.round(area / 420), L4.pine, 5, 11, 4, 0.8); put(Math.round(area / 500), L4.rock, 1, 2.8, 4, 0.7); } } else { put(Math.round(area / 260), L4.low, 1.2, 2.4, 3, 0.75); put(Math.round(area / 420), L4.rock, 1, 3, 4, 0.7); } }
  for (const L of LAND) if (!L.float) for (let i = 0, n = Math.round((L.x1 - L.x0) / 2.4); i < n * 5 && n > 0; i++) { const x = lerp(L.x0 - 8, L.x1 + 8, R()), z = lerp(L.z0 - 8, L.z1 + 8, R()), h = terrainH(x, z), d = lfAt(L, x, h + 1, z); if (h < 0.5 || d > 900 || d < 0.5 || d > 9 || nearMouth(L, x, z)) continue; const q = { x, z, h, H: 0.8 + R() * R() * 4.2, rot: R() * 6.28, w: 0.85 + R() * 0.5 }; if (!LITE || q.H > 2.5 || i % 3 === 0) (L.rocks = L.rocks || []).push(q); } // Lite keeps every boulder that stops a bird
  const own = rand; rand = R; try { const l = isl ? [['broad', L4.big], ['pine', L4.pine], ['hedge', L4.low, 1], ['fern', L4.fern, 1], ['rock', L4.rock, 0, 0x7b766c]] : tr ? [['broad', L4.big], ['fern', L4.fern, 1], ['banana', L4.low.map(q => ({ ...q, H: q.H * 1.5 })), 1], ['rock', L4.rock, 0, 0x55504c]] : cold ? [['snowpine', L4.pine], ['rock', L4.rock, 0, 0x7a7b7e]] : [['shrub', L4.low], ['rock', L4.rock, 0, 0xb27452]]; const s = l.filter(q => q[1].length).map(([geo, list, soft, col]) => ({ geo, list, soft: !!soft, col, land: true })); if (s.length) buildTrees(s); const col = isl ? 0x7b766c : tr ? 0x55504c : cold ? 0x7a7b7e : 0xb27452; for (const L of LAND) if (L.rocks) buildTrees([{ geo: 'rock', list: L.rocks, soft: false, col, land: true, deco: true }]); } finally { rand = own; }
}
function updateLand() { const p = camera.position; for (const L of LAND) { if (!L.far) continue; const d = Math.hypot(p.x - (L.x0 + L.x1) / 2, p.y - (L.y0 + L.y1) / 2, p.z - (L.z0 + L.z1) / 2) * camera.fov / 62, near = d < (L.mesh.visible ? 560 : 520); L.mesh.visible = near; L.far.visible = !near; if (L.hang) L.hang.visible = d < 420; } }
const _ln = new THREE.Vector3(), _ln2 = new THREE.Vector3();
// the stream that drops over the wall of the gorge: the tallest clean fall anywhere along it
function gorgeFall() {
  if (B !== BIOMES.tropics || !LANDS.tropics.rav.length) return null; const [ox, oz] = LAND_AT.tropics, nv = new THREE.Vector3(); let best = null;
  for (const r of LANDS.tropics.rav) { const C = lCurve(r.p.map(([x, z]) => [x + ox, z + oz]), 9); for (let i = 3; i < C.length - 3; i++) for (const s of [-1, 1]) for (let o = 18; o < 90; o += 6) { const tx = C[i + 1][0] - C[i - 1][0], tz = C[i + 1][1] - C[i - 1][1], l = Math.hypot(tx, tz) || 1; let x = C[i][0] - tz / l * o * s, z = C[i][1] + tx / l * o * s, h = terrainH(x, z), n = 0, ok = false; const h0 = h, pts = [[x, h, z]];
    for (; n < 40; n++) { terrainNormal(x, z, nv); const m = Math.hypot(nv.x, nv.z); if (m < 0.08) break; x += nv.x / m * 3; z += nv.z / m * 3; h = Math.min(h, terrainH(x, z)); if (inRock(x, h + 2, z)) break; pts.push([x, h, z]); if (h <= SEA - 0.6) { ok = true; break; } }
    const drop = h0 - Math.max(h, 0), steep = drop / (n * 3 + 3); if (!ok || drop < 22 || steep < 0.7) continue; const sc = drop * steep; if (!best || sc > best.v) best = { v: sc, pts, dry: false, h: drop, sc: 1e6 }; } }
  return best;
}
const inRock = (x, y, z) => LAND.length > 0 && landD(x, y, z) < 4;
