// Builds one planet from a name: the shape of the land, where towns grow, and everything that lives on it.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a + (b - a) * t;
const srgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

export function hashName(s) {
  s = s.trim().toLowerCase().replace(/\s+/g, ' ');
  let h = 2166136261;
  for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return h >>> 0;
}
export function rng(a) {
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- smooth random fields ----------
function makeNoise(R) {
  const p = new Uint8Array(512), q = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = (R() * (i + 1)) | 0; [q[i], q[j]] = [q[j], q[i]]; }
  for (let i = 0; i < 512; i++) p[i] = q[i & 255];
  const g = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); };
  const f = t => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y, z) => {
    let X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; X &= 255; Y &= 255; Z &= 255;
    const u = f(x), v = f(y), w = f(z), A = p[X] + Y, B = p[X + 1] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, BA = p[B] + Z, BB = p[B + 1] + Z;
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(g(p[AA], x, y, z), g(p[BA], x - 1, y, z), u), l(g(p[AB], x, y - 1, z), g(p[BB], x - 1, y - 1, z), u), v),
      l(l(g(p[AA + 1], x, y, z - 1), g(p[BA + 1], x - 1, y, z - 1), u), l(g(p[AB + 1], x, y - 1, z - 1), g(p[BB + 1], x - 1, y - 1, z - 1), u), v), w);
  };
}

// Two small blocks of 3D texture, made once, that give every surface its fine detail.
export function makeVolumes() {
  const N = 64, R = rng(20261), n = N * N * N;
  // rolling noise + its slope
  const grads = [8, 16].map(c => { const a = new Float32Array(c * c * c * 3); for (let i = 0; i < c * c * c; i++) { const z = R() * 2 - 1, t = R() * 6.2832, s = Math.sqrt(1 - z * z); a[i * 3] = s * Math.cos(t); a[i * 3 + 1] = s * Math.sin(t); a[i * 3 + 2] = z; } return a; });
  const val = new Float32Array(n);
  let o = 0; const fd = t => t * t * t * (t * (t * 6 - 15) + 10);
  const oct = (gi, c, x, y, z) => {
    x *= c / N; y *= c / N; z *= c / N; const X = x | 0, Y = y | 0, Z = z | 0, fx = x - X, fy = y - Y, fz = z - Z, u = fd(fx), v = fd(fy), w = fd(fz), G = grads[gi]; let s = 0;
    for (let i = 0; i < 8; i++) { const a = i & 1, b = (i >> 1) & 1, d = i >> 2, k = (((Z + d) % c) * c * c + ((Y + b) % c) * c + (X + a) % c) * 3; s += (a ? u : 1 - u) * (b ? v : 1 - v) * (d ? w : 1 - w) * (G[k] * (fx - a) + G[k + 1] * (fy - b) + G[k + 2] * (fz - d)); }
    return s;
  };
  let lo = 9, hi = -9;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const s = oct(0, 8, x, y, z) + .5 * oct(1, 16, x, y, z); val[o++] = s; if (s < lo) lo = s; if (s > hi) hi = s; }
  const A = new Uint8Array(n * 4), at = (x, y, z) => val[((z & 63) * N + (y & 63)) * N + (x & 63)];
  o = 0;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    A[o * 4] = clamp((val[o] - lo) / (hi - lo)) * 255;
    A[o * 4 + 1] = clamp(.5 + (at(x + 1, y, z) - at(x - 1, y, z)) * 1.5) * 255; A[o * 4 + 2] = clamp(.5 + (at(x, y + 1, z) - at(x, y - 1, z)) * 1.5) * 255; A[o * 4 + 3] = clamp(.5 + (at(x, y, z + 1) - at(x, y, z - 1)) * 1.5) * 255; o++;
  }
  // cell patterns: puffy clouds and cracked plates
  const cell = c => {
    const P = new Float32Array(c * c * c * 3).map(() => R()), F1 = new Float32Array(n), F2 = new Float32Array(n); let i = 0;
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = x * c / N, fy = y * c / N, fz = z * c / N, X = fx | 0, Y = fy | 0, Z = fz | 0; let a = 9, b = 9;
      for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let l = -1; l < 2; l++) {
        const q = (((Z + k + c) % c) * c * c + ((Y + j + c) % c) * c + (X + l + c) % c) * 3, dx = X + l + P[q] - fx, dy = Y + j + P[q + 1] - fy, dz = Z + k + P[q + 2] - fz, d = dx * dx + dy * dy + dz * dz;
        if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      F1[i] = Math.sqrt(a); F2[i++] = Math.sqrt(b);
    } return [F1, F2];
  };
  const [a1] = cell(4), [b1] = cell(9), [c1, c2] = cell(5), B = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const pn = (val[i] - lo) / (hi - lo);
    B[i * 4] = clamp((1 - a1[i]) * .75 + (1 - b1[i]) * .2 + (pn - .5) * .35) * 255; B[i * 4 + 1] = clamp(1.05 - b1[i]) * 255; B[i * 4 + 2] = clamp(c2[i] - c1[i]) * 255; B[i * 4 + 3] = 255;
  }
  return [A, B].map(d => { const t = new THREE.Data3DTexture(d, N, N, N); t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; });
}

// ---------- little models ----------
// A model is a list of parts merged into one shape. aAnim = [moving part, hinge, glow]
function model(parts) {
  let nv = 0, ni = 0; parts = parts.map(([g, col, o = {}]) => {
    const m = new THREE.Matrix4().compose(V(...(o.p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]))), V(...(o.s ? (Array.isArray(o.s) ? o.s : [o.s, o.s, o.s]) : [1, 1, 1])));
    g = g.clone().applyMatrix4(m); if (o.flat) { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); }
    nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; return [g, srgb(col), o.a || [0, 0, 0]];
  });
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), A = new Float32Array(nv * 3), I = new Uint32Array(ni); let v = 0, i = 0;
  for (const [g, c, a] of parts) {
    const n = g.attributes.position.count; P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3);
    for (let k = 0; k < n; k++) { C.set(c, (v + k) * 3); A.set(a, (v + k) * 3); }
    if (g.index) for (const x of g.index.array) I[i++] = v + x; else for (let k = 0; k < n; k++) I[i++] = v + k;
    v += n;
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('aCol', new THREE.BufferAttribute(C, 3)); G.setAttribute('aAnim', new THREE.BufferAttribute(A, 3)); G.setIndex(new THREE.BufferAttribute(I, 1)); return G;
}
const box = (x = 1, y = 1, z = 1) => new THREE.BoxGeometry(x, y, z).translate(0, y / 2, 0);
const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n).translate(0, h / 2, 0);
const ball = (r, d = 1) => new THREE.SphereGeometry(r, 6 + d * 4, 4 + d * 3);
function blob(r, seed, d = 2) { const g = new THREE.IcosahedronGeometry(r, d), R = makeNoise(rng(seed)), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .45 * R(p.getX(i) * 2.2 / r + 5, p.getY(i) * 2.2 / r + 5, p.getZ(i) * 2.2 / r + 5); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)).normalize(); n.setXYZ(i, mix(n.getX(i), v.x, .6), mix(n.getY(i), v.y, .6), mix(n.getZ(i), v.z, .6)); } return g; }
function tube(pts, rad, seg = 26, n = 9, flat = 1) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), P = [], I = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg, p = c.getPoint(t), T = c.getTangent(t), S = V(0, 0, 1), U = V().crossVectors(S, T).normalize(), f = t * (rad.length - 1), a = f | 0, r = mix(rad[a], rad[Math.min(a + 1, rad.length - 1)], smooth(0, 1, f - a));
    for (let j = 0; j < n; j++) { const q = j / n * 6.2832; P.push(p.x + (U.x * Math.cos(q)) * r, p.y + U.y * Math.cos(q) * r, p.z + Math.sin(q) * r * flat); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; I.push(a, b, a + n, b, b + n, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const prism = (w, h, d) => { const x = w / 2, z = d / 2, P = [-x, 0, z, x, 0, z, 0, h, z, x, 0, -z, -x, 0, -z, 0, h, -z, x, 0, z, x, 0, -z, 0, h, -z, x, 0, z, 0, h, -z, 0, h, z, -x, 0, -z, -x, 0, z, 0, h, z, -x, 0, -z, 0, h, z, 0, h, -z]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };

let kit;
export function models() {
  if (kit) return kit;
  const w = '#ffffff';
  const pine = model([[cyl(.05, .08, .35, 5), '#6b4a32'], [new THREE.ConeGeometry(.34, .55, 8).translate(0, .5, 0), '#2f6b42'], [new THREE.ConeGeometry(.27, .48, 8).translate(0, .78, 0), '#3a7d4c'], [new THREE.ConeGeometry(.18, .4, 8).translate(0, 1.03, 0), '#4c9159']]);
  const oak = model([[cyl(.05, .09, .5, 5), '#6e4d35'], [blob(.36, 3, 1).translate(0, .72, 0), w], [blob(.26, 8, 1).translate(.2, .54, .12), w]]);
  const palmLeaf = tube([[0, 0, 0], [.2, .1, 0], [.4, .02, 0], [.52, -.2, 0]], [.02, .085, .07, .005], 5, 4, 1);
  const palm = model([[tube([[0, 0, 0], [.05, .4, 0], [.16, .85, 0]], [.06, .045, .035], 5, 5), '#8a6a48'], ...[0, 1, 2, 3, 4, 5].map(i => [palmLeaf, i % 2 ? '#5fa045' : '#4c8c3c', { p: [.16, .84, 0], r: [0, i * 1.047, 0] }])]);
  const dinoBody = tube([[-1.75, .42, 0], [-1.25, .5, 0], [-.7, .66, 0], [-.2, .78, 0], [.25, .8, 0], [.6, .95, 0], [.85, 1.3, 0], [1.0, 1.7, 0], [1.16, 1.9, 0], [1.42, 1.86, 0]], [.012, .05, .15, .31, .33, .2, .115, .085, .1, .045], 34, 10);
  const leg = cyl(.095, .085, .62, 7), dino = model([[dinoBody, w], ...[[-.32, .17, 1], [-.32, -.17, 2], [.3, .17, 2], [.3, -.17, 1]].map(([x, z, a]) => [leg, '#d8d8d8', { p: [x, 0, z], a: [a, x, 0] }])]);
  const wing = (s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([.28, 0, 0, -.2, 0, 0, .06, 0, s, -.2, 0, 0, .28, 0, 0, .06, 0, s], 3)); g.computeVertexNormals(); return g; };
  const bird = model([[tube([[-.35, 0, 0], [0, 0, 0], [.4, .05, 0]], [.02, .075, .02], 6, 5), w], [wing(.75), w], [wing(-.75), w]]);
  const whale = model([[tube([[-1.1, .1, 0], [-.6, 0, 0], [0, 0, 0], [.6, .02, 0], [.95, 0, 0]], [.05, .16, .34, .33, .12], 20, 10), '#4a6785'], [ball(.27, 1), '#dfe8ee', { p: [.35, -.13, 0], s: [1.6, .7, .9] }], [blob(.2, 4, 1), '#3f5a76', { p: [-1.18, .12, .2], s: [.8, .16, 1.2], r: [0, .5, 0] }], [blob(.2, 4, 1), '#3f5a76', { p: [-1.18, .12, -.2], s: [.8, .16, 1.2], r: [0, -.5, 0] }], [blob(.2, 4, 1), '#3f5a76', { p: [.2, -.15, .4], s: [.6, .16, 1.4], r: [.4, .3, 0] }], [blob(.2, 4, 1), '#3f5a76', { p: [.2, -.15, -.4], s: [.6, .16, 1.4], r: [-.4, -.3, 0] }]]);
  const sheep = model([[blob(.32, 6, 1), '#f4efe6', { p: [0, .38, 0], s: [1.25, .95, .95] }], [ball(.13, 0), '#3b332f', { p: [.42, .46, 0] }], ...[[-.2, .12], [-.2, -.12], [.2, .12], [.2, -.12]].map(([x, z]) => [cyl(.04, .04, .22, 4), '#3b332f', { p: [x, 0, z] }])]);
  const win = (x, y, z, r) => [box(.13, .16, .02), '#ffc873', { p: [x, y, z], r: [0, r, 0], a: [0, 0, 1] }];
  const house = model([[box(.8, .85, .62).translate(0, -.35, 0), w], [prism(.98, .42, .78).translate(0, .5, 0).rotateY(Math.PI / 2).scale(1, 1, 1.0), '#c4573a', { s: [1.28, 1, .8] }], [box(.11, .32, .11), '#8d6f60', { p: [.22, .62, .1] }], [box(.15, .3, .02), '#5a3b28', { p: [0, 0, .312] }], win(-.25, .2, .312, 0), win(.25, .2, .312, 0), win(-.2, .2, -.312, 0), win(.2, .2, -.312, 0), win(.402, .2, 0, Math.PI / 2), win(-.402, .2, 0, Math.PI / 2)]);
  const church = model([[box(.55, .9, .95).translate(0, -.3, 0), '#efe6d6'], [prism(.68, .42, 1.05).translate(0, .6, 0), '#7c5b4d'], [box(.36, 1.5, .36).translate(0, -.3, 0), '#f4ecdf', { p: [0, 0, .6] }], [new THREE.ConeGeometry(.3, .7, 4).rotateY(.785).translate(0, 1.55, .6), '#5d6f80'], win(.28, .25, .1, Math.PI / 2), win(-.28, .25, .1, Math.PI / 2), win(0, .8, .79, 0)]);
  const blade = box(.1, .82, .025);
  const mill = model([[cyl(.2, .34, 1.1, 8), '#f1e7d6'], [new THREE.ConeGeometry(.27, .32, 8).translate(0, 1.25, 0), '#a0513a'], [cyl(.05, .05, .2, 6), '#5a4030', { p: [0, 1.1, .2], r: [1.57, 0, 0] }], ...[0, 1, 2, 3].map(i => [blade, '#fffaf0', { p: [0, 1.1, .36], r: [0, 0, i * 1.5708], a: [1, 1.1, 0] }]), win(0, .4, .29, 0)]);
  const towerA = model([[box(1, 1.25, 1).translate(0, -.25, 0), w], [box(.45, .05, .5), '#8f979f', { p: [.1, 1, 0] }]]);
  const towerB = model([[box(1, .85, 1).translate(0, -.25, 0), w], [box(.74, .26, .74), w, { p: [0, .6, 0] }], [box(.48, .2, .48), w, { p: [0, .86, 0] }], [cyl(.02, .05, .26, 5), '#c9d2da', { p: [0, 1.06, 0] }], [ball(.05, 0), '#ff4b38', { p: [0, 1.33, 0], s: [1, .3, 1], a: [0, 0, 2] }]]);
  const towerC = model([[new THREE.CylinderGeometry(.42, .56, 1.3, 6).translate(0, .4, 0).toNonIndexed(), w, { flat: 1 }], [new THREE.CylinderGeometry(.03, .42, .34, 6).translate(0, 1.21, 0), '#cfe0ea'], [cyl(.012, .03, .3, 5), '#ffffff', { p: [0, 1.36, 0] }], [ball(.05, 0), '#ff4b38', { p: [0, 1.66, 0], s: [1, .3, 1], a: [0, 0, 2] }]]);
  const sail = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, .15, 0, -.55, .18, .06, 0, 1.05, 0, -.55, .18, .06, 0, .15, 0, 0, 1.05, 0, .06, .15, 0, .06, .9, 0, .5, .16, .04, .06, .9, 0, .06, .15, 0, .5, .16, .04], 3)); g.computeVertexNormals(); return g; })();
  const boat = model([[tube([[-.55, .06, 0], [-.2, .02, 0], [.3, .03, 0], [.68, .14, 0]], [.12, .19, .17, .01], 8, 7), '#8a5434'], [cyl(.02, .025, 1.1, 5), '#5f4330'], [sail, '#fff6e6']]);
  const plane = model([[tube([[-.8, .05, 0], [-.3, 0, 0], [.5, 0, 0], [.85, -.03, 0]], [.03, .1, .1, .02], 10, 8), '#f3f6fa'], [box(.3, .03, 1.7), '#dfe6ee', { p: [0, -.02, 0], r: [0, 0, 0] }], [box(.18, .03, .6), '#dfe6ee', { p: [-.7, .06, 0] }], [box(.22, .3, .03), '#3f86d8', { p: [-.72, .05, 0] }], [ball(.05, 0), '#ff3b30', { p: [0, 0, .86], a: [0, 0, 2] }], [ball(.05, 0), '#46ff7a', { p: [0, 0, -.86], a: [0, 0, 2] }]]);
  const sat = model([[box(.32, .42, .32).translate(0, -.21, 0), '#e9c46a'], ...[-1, 1].flatMap(s => [[box(.86, .015, .36), '#1f4fa8', { p: [s * .72, 0, 0], r: [.35, 0, 0] }], [box(.9, .01, .02), '#cfd8e2', { p: [s * .72, .02, 0], r: [.35, 0, 0] }], [box(.02, .012, .38), '#cfd8e2', { p: [s * .5, .02, 0], r: [.35, 0, 0] }], [box(.02, .012, .38), '#cfd8e2', { p: [s * .94, .02, 0], r: [.35, 0, 0] }]]), [new THREE.SphereGeometry(.2, 10, 5, 0, 6.29, 0, 1.1).rotateX(Math.PI).translate(0, -.1, 0), '#f4f7fa', { p: [0, -.16, 0] }], [ball(.05, 0), '#ff5140', { p: [0, .26, 0], a: [0, 0, 2] }]]);
  const station = model([[new THREE.TorusGeometry(1, .13, 10, 44).rotateX(Math.PI / 2), '#e8edf3'], [new THREE.TorusGeometry(1.0, .05, 6, 44).rotateX(Math.PI / 2), '#ffd89a', { s: [1.115, 1.2, 1.115], a: [0, 0, 1] }], [cyl(.2, .2, .7, 12).translate(0, -.35, 0), '#d5dce4'], ...[0, 1, 2, 3].map(i => [cyl(.05, .05, 1, 6), '#cbd3dc', { r: [Math.PI / 2, 0, i * 1.5708] }]), ...[-1, 1].map(s => [box(.5, .02, 1.7), '#2458b4', { p: [0, s * .75, 0], r: [0, .4, 0] }]), [cyl(.03, .03, 1.7, 6).translate(0, -.85, 0), '#cfd8e2'], [ball(.07, 0), '#ff5140', { p: [0, .95, 0], a: [0, 0, 2] }]]);
  const rocket = model([[cyl(.16, .17, .95, 14), '#f5f7fa'], [tube([[0, .95, 0], [0, 1.15, 0], [0, 1.45, 0]], [.16, .125, .005], 8, 14), '#e4492f'], [cyl(.172, .172, .09, 14), '#22303c', { p: [0, .5, 0] }], ...[0, 1, 2, 3].map(i => [box(.24, .3, .03).translate(.22, -.02, 0), '#e4492f', { r: [0, i * 1.5708, 0] }]), [cyl(.1, .13, .1, 10), '#39424c', { p: [0, -.09, 0] }], [ball(.06, 0), '#7fd0ff', { p: [0, .78, .13], s: [1, 1, .6], a: [0, 0, 1] }]]);
  const base = model([[new THREE.SphereGeometry(1, 14, 7, 0, 6.29, 0, 1.57), '#dce8f2', { a: [0, 0, .5] }], [new THREE.SphereGeometry(.6, 12, 6, 0, 6.29, 0, 1.57), '#dce8f2', { p: [1.5, 0, .4], a: [0, 0, .5] }], [cyl(.05, .05, 2, 5), '#fff', { p: [-1.2, 0, .3] }], [ball(.16, 0), '#ff5140', { p: [-1.2, 2, .3], a: [0, 0, 2] }]]);
  return kit = { pine, oak, palm, dino, bird, whale, sheep, house, church, mill, towerA, towerB, towerC, boat, plane, sat, station, rocket, base };
}

// ---------- the planet ----------
const PALETTES = [ // grass A, grass B, sea deep, sea shallow, leaves
  ['#3f9367', '#7cc48a', '#10376e', '#38c9b8', ['#2f8f6e', '#55b38a', '#f2a7c3', '#ee8fb4']],
  ['#5d9a3c', '#8fbf4d', '#0b3f7a', '#2fb6c4', ['#4f9a43', '#6cb04c', '#3f8747']],
  ['#7d9a35', '#b4bb48', '#0c4a78', '#41bcd0', ['#d9822b', '#c9502e', '#e3a72f', '#7f9d3a']],
  ['#3d8a4a', '#6fb65a', '#122f78', '#3aa5e0', ['#8a5fc0', '#b07fd8', '#4f9a4e', '#6fb35a']],
  ['#4b9a4e', '#a2cf5a', '#064a66', '#27c2ae', ['#58ab3f', '#8cc63f', '#ffd34d', '#4c9546']],
  ['#5b8f3a', '#9cb84a', '#1a2f6b', '#4cb3e8', ['#e36a6a', '#f29a8e', '#5b9c45', '#78b04e']],
];

export function buildWorld(name, detail) {
  const seed = hashName(name), R = rng(seed), noise = makeNoise(R), pick = a => a[(R() * a.length) | 0], M = models();
  const pal = PALETTES[seed % PALETTES.length];
  const o = [R() * 50 + 9, R() * 50 + 9, R() * 50 + 9], fc = mix(.95, 1.75, R()), wat = mix(.44, .60, R()), ridgeF = mix(1.9, 3.1, R()), warp = mix(.25, .6, R());
  const fbm = (x, y, z, n) => { let a = .5, s = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); x = x * 2.03 + 3.1; y = y * 2.03 + 1.7; z = z * 2.03 + 5.3; a *= .5; } return s; };
  const cont = (x, y, z) => { const a = noise(x * 1.6 + o[1], y * 1.6 + o[2], z * 1.6 + o[0]) * warp, b = noise(x * 1.6 + o[2] + 7, y * 1.6 + o[0], z * 1.6 + o[1]) * warp; return fbm(x * fc + a + o[0], y * fc + b + o[1], z * fc - a + o[2], 5); };
  const ridge = (x, y, z) => { let a = .55, s = 0, q = ridgeF; for (let i = 0; i < 4; i++) { const n = 1 - Math.abs(noise(x * q + o[2], y * q + o[0], z * q + o[1])) * 2; s += a * n * n; q *= 2.1; a *= .48; } return s; };
  const samp = []; for (let i = 0; i < 3000; i++) { const y = 1 - 2 * (i + .5) / 3000, r = Math.sqrt(1 - y * y), t = i * 2.39996; samp.push([Math.cos(t) * r, y, Math.sin(t) * r]); }
  const cs = samp.map(p => cont(...p)).sort((a, b) => a - b), c0 = cs[(wat * 3000) | 0], cHi = cs[2990], cLo = cs[10];
  const raw = (x, y, z) => {
    const c = cont(x, y, z);
    if (c < c0) { const l = (c0 - c) / (c0 - cLo); return -.012 * smooth(0, .12, l) - .085 * l; }
    const l = clamp((c - c0) / (cHi - c0), 0, 1.15), r = ridge(x, y, z);
    return .009 * smooth(0, .10, l) + .014 * l + smooth(.12, .62, l) * Math.pow(Math.max(r - .34, 0), 1.45) * .24;
  };
  // Towns settle on gentle land near water
  const cand = []; for (let i = 0; i < 2600; i++) { const z = R() * 1.5 - .75, t = R() * 6.2832, r = Math.sqrt(1 - z * z), d = V(r * Math.cos(t), z, r * Math.sin(t)), h = raw(d.x, d.y, d.z); if (h < .010 || h > .034) continue; const a = V(0, 1, 0).cross(d).normalize(), b = d.clone().cross(a); let land = 0, dev = 0; for (let k = 0; k < 8; k++) { const q = d.clone().addScaledVector(a, .13 * Math.cos(k * .785)).addScaledVector(b, .13 * Math.sin(k * .785)).normalize(), g = raw(q.x, q.y, q.z); if (g > .004) land++; dev += Math.abs(g - h); } if (land < 4) continue; cand.push({ d, h, a, b, s: land * .1 - dev * 2.2 + R() * .25 }); }
  cand.sort((a, b) => b.s - a.s); const sites = [];
  for (const c of cand) { if (sites.length >= 17) break; if (sites.every(s => s.d.distanceTo(c.d) > .40)) sites.push(Object.assign(c, { R: mix(.13, .20, R()), h: clamp(c.h, .012, .024), id: sites.length + R() })); }
  const height = (x, y, z) => { let h = raw(x, y, z); if (h > 0) for (const s of sites) { const dx = x - s.d.x, dy = y - s.d.y, dz = z - s.d.z, q = dx * dx + dy * dy + dz * dz; if (q < s.R * s.R * 2.4) { const w = smooth(1.5, .95, Math.sqrt(q) / s.R) * smooth(0, .008, h); h = mix(h, s.h, w); } } return h; };
  const hAt = d => height(d.x, d.y, d.z); let sum = 0; for (const p of samp) sum = (Math.imul(sum, 31) + ((height(...p) * 1e5) | 0)) | 0;

  // Ground mesh: a cube blown up into a ball, so there are no pinched poles
  const N = detail.grid, W = N + 3, pos = new Float32Array(6 * (N + 1) ** 2 * 3), aH = new Float32Array(6 * (N + 1) ** 2), aG = new Float32Array(pos.length), idx = new Uint32Array(6 * N * N * 6);
  const D = new Float32Array(W * W * 3), Hh = new Float32Array(W * W); let vi = 0, ii = 0;
  const F = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
  const pt = (i, k) => (1 + Hh[i]) * D[i * 3 + k];
  for (const [n, a, b] of F) {
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const u = Math.tan(((i - 1) / N * 2 - 1) * Math.PI / 4), v = Math.tan(((j - 1) / N * 2 - 1) * Math.PI / 4), k = j * W + i; let x = n[0] + a[0] * u + b[0] * v, y = n[1] + a[1] * u + b[1] * v, z = n[2] + a[2] * u + b[2] * v; const l = 1 / Math.sqrt(x * x + y * y + z * z); D[k * 3] = x *= l; D[k * 3 + 1] = y *= l; D[k * 3 + 2] = z *= l; Hh[k] = height(x, y, z); }
    const st = vi;
    for (let j = 1; j <= N + 1; j++) for (let i = 1; i <= N + 1; i++) {
      const k = j * W + i, ux = pt(k + 1, 0) - pt(k - 1, 0), uy = pt(k + 1, 1) - pt(k - 1, 1), uz = pt(k + 1, 2) - pt(k - 1, 2), wx = pt(k + W, 0) - pt(k - W, 0), wy = pt(k + W, 1) - pt(k - W, 1), wz = pt(k + W, 2) - pt(k - W, 2);
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, dx = D[k * 3], dy = D[k * 3 + 1], dz = D[k * 3 + 2], q = 1 / (nx * dx + ny * dy + nz * dz);
      pos[vi * 3] = dx; pos[vi * 3 + 1] = dy; pos[vi * 3 + 2] = dz; aH[vi] = Hh[k]; aG[vi * 3] = dx - nx * q; aG[vi * 3 + 1] = dy - ny * q; aG[vi * 3 + 2] = dz - nz * q; vi++;
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const p = st + j * (N + 1) + i; idx[ii++] = p; idx[ii++] = p + 1; idx[ii++] = p + N + 1; idx[ii++] = p + 1; idx[ii++] = p + N + 2; idx[ii++] = p + N + 1; }
  }
  const ground = new THREE.BufferGeometry(); ground.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ground.setAttribute('aH', new THREE.BufferAttribute(aH, 1)); ground.setAttribute('aG', new THREE.BufferAttribute(aG, 3)); ground.setIndex(new THREE.BufferAttribute(idx, 1)); 
  // a lighter version of the same mesh for water and shadows
  const lite = new THREE.BufferGeometry(); for (const k of ['position', 'aH', 'aG']) lite.setAttribute(k, ground.attributes[k]); { const q = [], s = N + 1; for (let f = 0; f < 6; f++) for (let j = 0; j < N; j += 2) for (let i = 0; i < N; i += 2) { const p = f * s * s + j * s + i; q.push(p, p + 2, p + 2 * s, p + 2, p + 2 * s + 2, p + 2 * s); } lite.setIndex(q); }

  // ---- things that stand on the ground ----
  const things = [], tmp = { m: new THREE.Matrix4(), x: V(), z: V(), s: V() };
  const put = (list, d, h, size, birth, death, col = [1, 1, 1], extra = 1, turn = R() * 6.2832, facing, dice = R) => {
    const f = facing ? facing.clone() : V(Math.sin(turn * 3.1), Math.cos(turn * 1.7), Math.sin(turn)); const x = f.addScaledVector(d, -f.dot(d)).normalize(), z = V().crossVectors(x, d), s = Array.isArray(size) ? size : [size, size, size];
    const m = new THREE.Matrix4().makeBasis(x.multiplyScalar(s[0]), d.clone().multiplyScalar(s[1]), z.multiplyScalar(s[2])); m.setPosition(d.x * (1 + h), d.y * (1 + h), d.z * (1 + h)); list.push({ m, life: [birth, death, dice(), extra], col });
  };
  const near = (d, k) => { let b = 9; for (const s of sites) b = Math.min(b, s.d.distanceTo(d) / (s.R * k)); return b; };
  const L = { pine: [], oak: [], palm: [], sheep: [], house: [], church: [], mill: [], towerA: [], towerB: [], towerC: [] };
  const leaves = pal[4].map(srgb), bark = (c, T) => { const k = mix(.8, 1.2, T()); return [c[0] * k, c[1] * k, c[2] * k]; };
  const T = rng(seed ^ 0x5bd1e995);
  let trees = 0; for (let i = 0; i < 60000 && trees < detail.trees; i++) {
    const y = T() * 2 - 1, t = T() * 6.2832, r = Math.sqrt(1 - y * y), d = V(r * Math.cos(t), y, r * Math.sin(t)), dens = noise(d.x * 3.3 + 40, d.y * 3.3 + 40, d.z * 3.3 + 40) + .16; if (dens < T() * .34 || Math.abs(y) > .9) continue;
    const h = hAt(d); if (h < .0075 || h > .058) continue; const nr = near(d, 1), lat = Math.abs(y), sc = mix(.022, .064, T() ** 2.1), death = nr < .5 ? mix(3.4, 3.7, T()) : nr < 1.12 ? mix(4.05, 4.5, T()) : 99, b = mix(2.12, 2.85, T());
    const cold = lat + h * 6 + (T() - .5) * .3;
    if (cold > .78) put(L.pine, d, h - .002, [sc, sc * mix(1, 1.45, T()), sc], b, death, bark([1, 1, 1], T), 1, T() * 6.2832, null, T); else if (lat < .34 && h < .012 && T() < .6) put(L.palm, d, h - .001, mix(.030, .046, T()), b, death, [1, 1, 1], 1, T() * 6.2832, null, T); else put(L.oak, d, h - .002, sc, b, death, bark(leaves[(T() * leaves.length) | 0], T), 1, T() * 6.2832, null, T); trees++;
  }
  const reach = (s, a) => clamp(.80 + .62 * noise(Math.cos(a) * 1.5 + s.id * 7.3, Math.sin(a) * 1.5 + 3.1, s.id) + .22 * noise(Math.cos(a) * 4 + 5, Math.sin(a) * 4, s.id * 3), .42, 1.12);
  const loc = (s, x, y) => s.d.clone().addScaledVector(s.a, x).addScaledVector(s.b, y).normalize();
  const wall = ['#f6ecd9', '#efe0c4', '#f7f3ea', '#e8cfae', '#f2d9c9'].map(srgb), glass = ['#cfd9e4', '#9fb4c8', '#e8e2d6', '#7f98b0', '#c7b8a6', '#dfe7ee', '#8fa9a6'].map(srgb), smokeAt = [];
  for (const s of sites) {
    const n = Math.round(mix(9, 17, R())), used = [];
    put(L.church, s.d, s.h, .046, 3.55, 4.45); used.push([0, 0, .042]);
    for (let i = 0, k = 0; i < n && k < 200; k++) { const a = R() * 6.2832, q = mix(.045, s.R * .72, Math.sqrt(R())), x = Math.cos(a) * q, y = Math.sin(a) * q; if (used.some(u => Math.hypot(u[0] - x, u[1] - y) < u[2])) continue; const d = loc(s, x, y), h = hAt(d); if (h < .006) continue; used.push([x, y, .040]); put(L.house, d, h, mix(.032, .042, R()), mix(3.35, 3.8, i / n), mix(4.35, 4.65, R()), pick(wall)); if (R() < .4) smokeAt.push(d.clone().multiplyScalar(1 + h + .03)); i++; }
    for (let i = 0; i < 2; i++) { const a = R() * 6.2832, d = loc(s, Math.cos(a) * s.R * .8, Math.sin(a) * s.R * .8), h = hAt(d); if (h > .006) put(L.mill, d, h, .05, 3.6, 4.5); }
    for (let i = 0; i < 9; i++) { const a = R() * 6.2832, q = s.R * mix(.6, 1.05, R()), d = loc(s, Math.cos(a) * q, Math.sin(a) * q), h = hAt(d); if (h > .006) put(L.sheep, d, h, .013, 3.6, 4.5); }
    // city blocks on a street grid, inside a ragged outline
    const P = .027, C = Math.ceil(s.R / P), big = mix(.75, 1.25, R()); let first = 1;
    for (let i = -C; i < C; i++) for (let j = -C; j < C; j++) { const x = (i + .5) * P, y = (j + .5) * P, q = Math.hypot(x, y) / (s.R * reach(s, Math.atan2(y, x))), park = noise(x * 26 + s.id * 9, y * 26, 1.5) > .30; if (q > .92 || R() < q * .6 || (park && q > .2)) continue; const d = loc(s, x, y), h = hAt(d); if (h < .006) continue;
      const core = Math.exp(-((q / .36) ** 2)), H = (.018 + .022 * R() + core * (.03 + .10 * R() * big)) * detail.tall, wdt = mix(.0135, .0185, R()), b = mix(4.35, 4.75, q) + R() * .15, k = R();
      if (core > .55 && first) { first = 0; put(L.towerC, d, h, [.019, .125 * big, .019], 4.6, 99, pick(glass), 1, 0, s.a); } else put(k < .62 ? L.towerA : L.towerB, d, h, [wdt, H, mix(.0135, .0185, R())], b, 99, pick(glass), 1, 0, s.a); }
  }
  // farmland and streets: a disc laid over each town
  const tp = [], tu = [], tid = [], tix = []; for (const s of sites) { const st = tp.length / 3, A = 48, Q = 16; for (let q = 0; q <= Q; q++) for (let a = 0; a < A; a++) { const r = q / Q * s.R * 1.12, x = Math.cos(a / A * 6.2832) * r, y = Math.sin(a / A * 6.2832) * r, d = loc(s, x, y), h = hAt(d); tp.push(d.x * (1 + h + .0014), d.y * (1 + h + .0014), d.z * (1 + h + .0014)); tu.push(x, y, h > .0055 ? s.R * reach(s, a / A * 6.2832) : .0); tid.push(s.id); if (q < Q) { const b = st + q * A, a2 = (a + 1) % A; tix.push(b + a, b + A + a, b + a2, b + a2, b + A + a, b + A + a2); } } }
  // drop faces that touch the shore
  const tix2 = []; for (let i = 0; i < tix.length; i += 3) if (tu[tix[i] * 3 + 2] && tu[tix[i + 1] * 3 + 2] && tu[tix[i + 2] * 3 + 2]) tix2.push(tix[i], tix[i + 1], tix[i + 2]);
  const town = new THREE.BufferGeometry(); town.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); town.setAttribute('aUV', new THREE.Float32BufferAttribute(tu, 3)); town.setAttribute('aId', new THREE.Float32BufferAttribute(tid, 1)); town.setIndex(tix2);
  // roads between neighbours
  const rp = [], ru = [], rx = [], seen = new Set(), lampP = [], lampS = [], lamp = (d, h, b, w, k) => { lampP.push(d.x * (1 + h + .004), d.y * (1 + h + .004), d.z * (1 + h + .004)); lampS.push(b, w, k, (lampS.length * .137) % 1); };
  sites.forEach((s, i) => sites.map((t, j) => [t.d.distanceTo(s.d), j]).sort((a, b) => a[0] - b[0]).slice(1, 4).forEach(([dist, j]) => {
    const key = Math.min(i, j) + '_' + Math.max(i, j); if (dist > 1 || seen.has(key)) return; seen.add(key); const t = sites[j], n = Math.ceil(dist / .009), side = V().crossVectors(s.d, t.d).normalize(), wig = (R() - .5) * .12; let prev = -1;
    for (let k = 0; k <= n; k++) { const f = k / n, d = s.d.clone().lerp(t.d, f).addScaledVector(side, Math.sin(f * 3.1416) * wig + Math.sin(f * 14 + i) * .006 * Math.sin(f * 3.1416)).normalize(), h = hAt(d), ok = h > .004 && h < .05 && Math.min(d.distanceTo(s.d) / s.R, d.distanceTo(t.d) / t.R) > .12 ? 1 : 0, b = rp.length / 3; for (const u of [-1, 1]) { const q = d.clone().addScaledVector(side, u * .0036).normalize(), hh = Math.max(hAt(q), h) + .0026; rp.push(q.x * (1 + hh), q.y * (1 + hh), q.z * (1 + hh)); ru.push(u, f * dist, ok); } if (k) rx.push(b - 2, b - 1, b, b - 1, b + 1, b); if (ok && R() < .35) lamp(d, h, 4.5 + R() * .3, R(), .1 + R() * .2); }
  }));
  const roads = new THREE.BufferGeometry(); roads.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); roads.setAttribute('aUV', new THREE.Float32BufferAttribute(ru, 3)); roads.setIndex(rx);
  const K = rng(seed ^ 0x1b873593);
  for (let i = 0; i < 26000 && lampP.length < detail.lamps * 3; i++) { const y = K() * 1.7 - .85, t = K() * 6.2832, r = Math.sqrt(1 - y * y), d = V(r * Math.cos(t), y, r * Math.sin(t)), nr = near(d, 1); if (nr < .75) continue; const h = hAt(d); if (h < .004 || h > .04) continue; const pull = Math.exp(-(nr - .7) * 1.3) + (h < .012 ? .28 : .02) + .06 * smooth(.1, .4, noise(d.x * 4 + 9, d.y * 4 + 9, d.z * 4 + 9)); if (K() < pull) lamp(d, h, 4.35 + K() * .5, K(), K() * K()); }
  const lamps = new THREE.BufferGeometry(); lamps.setAttribute('position', new THREE.Float32BufferAttribute(lampP, 3)); lamps.setAttribute('aS', new THREE.Float32BufferAttribute(lampS, 4));

  // ---- things that move: each follows a small circle that stays on its own turf ----
  const walk = (n, rad, ok, tries = 4000) => { const out = []; for (let i = 0; i < tries && out.length < n; i++) { const y = R() * 1.5 - .75, t = R() * 6.2832, q = Math.sqrt(1 - y * y), d = V(q * Math.cos(t), y, q * Math.sin(t)), a = V(0, 1, 0).cross(d).normalize(), b = d.clone().cross(a), r = mix(rad[0], rad[1], R()); let good = 1; for (let k = 0; k < 14 && good; k++) { const p = d.clone().addScaledVector(a, r * Math.cos(k * .449)).addScaledVector(b, r * Math.sin(k * .449)).normalize(); if (!ok(hAt(p))) good = 0; } if (good && out.every(e => e.d.distanceTo(d) > r * 1.6)) out.push({ d, a, b, r, ph: R() * 6.2832, k: R(), dir: R() < .5 ? -1 : 1 }); } return out; };
  const dinos = walk(15, [.05, .10], h => h > .008 && h < .046), whales = walk(6, [.10, .14], h => h < -.02), boats = walk(16, [.10, .2], h => h < -.014);
  // herd: a baby follows each parent
  const herd = dinos.flatMap(d => [{ ...d, s: mix(.040, .052, d.k) }, { ...d, ph: d.ph - d.dir * .75, s: .021, r: d.r * 1.12 }]);
  const orbitOf = (r, sp) => { const n = V(R() - .5, R() * .8 + .35, R() - .5).normalize(), a = V(1, .1, 0).cross(n).normalize(); return { n, a, b: n.clone().cross(a), r, sp: sp * (R() < .5 ? -1 : 1), ph: R() * 6.2832, k: R() }; };
  const planes = Array.from({ length: 9 }, () => orbitOf(1.205, .05)), sats = Array.from({ length: 11 }, (_, i) => orbitOf(mix(1.31, 1.56, i / 10), mix(.24, .13, i / 10))), flocks = Array.from({ length: 5 }, () => orbitOf(1.10, .09));

  // face the camera with the busiest side
  let best = V(0, 0, 1), bs = -1; for (const s of sites) { let q = 0; for (const t of sites) q += Math.max(0, s.d.dot(t.d) - .35) * (1 + t.R); if (q > bs) { bs = q; best = s.d.clone(); } }
  const c2 = V(); for (const t of sites) if (t.d.dot(best) > .5) c2.add(t.d); if (c2.lengthSq()) best = c2.normalize();
  return {
    name, seed, lite, signature: (sum >>> 0).toString(16) + '-' + (seed % PALETTES.length) + '-' + sites.length + '-' + Math.round(L.towerA.length + L.house.length * 1000), ground, town, roads, lamps, L, herd, whales, boats, planes, sats, flocks, sites, smokeAt, hAt, best,
    pal: { grassA: srgb(pal[0]), grassB: srgb(pal[1]), seaA: srgb(pal[2]), seaB: srgb(pal[3]) }, early: (() => { const l = samp.map(p => raw(...p)).sort((a, b) => a - b); return l[Math.floor(3000 * .93)]; })(),
    ring: seed % 5 === 2 ? pick([[.95, .82, .62], [.75, .85, 1], [1, .72, .66]]) : null, moon: { r: mix(.14, .2, R()), d: mix(2.2, 2.5, R()), ph: R() * 6.28 }, put,
  };
}
