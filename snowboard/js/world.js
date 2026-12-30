// Turns a generated Course into meshes: levelled-detail terrain, distant ranges, forest,
// boulders, frozen lakes, park furniture, chairlift, and the carved-track texture.
import * as THREE from '../vendor/three.module.min.js';
import { rng, smooth, sat, lerp, clamp, makeNoise } from './noise.js';
import { W, S0 } from './terrain.js';
import { rt, Pass } from './gfx.js';
import { People } from './people.js';
import { sharedUniforms, snowMaterial, lakeMaterial, treeMaterial, impostorMaterial, rockMaterial, TRACK_SIZE } from './materials.js';

const CH = 64;                        // chunk size, metres
const v3 = (...a) => new THREE.Vector3(...a);

function merge(list) {
  const names = ['position', 'normal', 'uv', 'color'], out = {}, idx = [];
  let n = 0;
  for (const g of list) n += g.attributes.position.count;
  for (const k of names) if (list[0].attributes[k]) out[k] = new Float32Array(n * list[0].attributes[k].itemSize);
  let o = 0;
  for (const g of list) {
    const c = g.attributes.position.count;
    for (const k in out) out[k].set(g.attributes[k].array, o * g.attributes[k].itemSize);
    if (g.index) for (const i of g.index.array) idx.push(i + o); else for (let i = 0; i < c; i++) idx.push(i + o);
    o += c;
  }
  const g = new THREE.BufferGeometry();
  for (const k in out) g.setAttribute(k, new THREE.BufferAttribute(out[k], list[0].attributes[k].itemSize));
  g.setIndex(idx);
  return g;
}
const tint = (g, r, gg = r, b = r) => {
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = r; a[i * 3 + 1] = gg; a[i * 3 + 2] = b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
const tube = (pts, r, seg = 24, rad = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, rad);

// Atlas: left 3/4 spruce frond with settled snow, right strip bark.
function foliageTexture(seed, aniso) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), r = rng(seed);
  const cx = S * 0.375;
  const needles = (x0, y0, x1, y1, len, dens, layer) => {
    const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
    for (let d = 0; d < L; d += dens) {
      const t = d / L, px = lerp(x0, x1, t), py = lerp(y0, y1, t);
      for (const s of [-1, 1]) {
        const b = a + s * (0.75 + r() * 0.5), l = len * (0.65 + r() * 0.5) * (1 - t * 0.35);
        const g = 22 + r() * 34, k = layer ? 1.25 : 0.8;
        x.strokeStyle = `rgb(${g * 0.62 * k | 0},${g * 1.05 * k + 6 | 0},${g * 0.66 * k | 0})`;
        x.lineWidth = 2.0 + r() * 1.6;
        x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); x.stroke();
      }
    }
  };
  const twigs = [];
  for (let i = 0; i < 26; i++) {
    const t = i / 26, y = S - 14 - t * (S - 70), s = i % 2 ? 1 : -1;
    const l = (S * 0.34) * Math.pow(1 - t, 0.72) * (0.8 + r() * 0.3) + 18;
    twigs.push([cx, y, cx + s * l * 0.86, y - l * (0.42 + r() * 0.2), t]);
  }
  for (const layer of [0, 1]) for (const [a, b, d, e] of twigs) {
    x.strokeStyle = '#2a2018'; x.lineWidth = 5; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke();
    needles(a, b, d, e, 34, layer ? 5 : 4, layer);
    for (let k = 1; k < 4; k++) {
      const px = lerp(a, d, k / 4.2), py = lerp(b, e, k / 4.2), q = Math.hypot(d - a, e - b) * 0.26, s = r() > 0.5 ? 1 : -1;
      needles(px, py, px + (d > a ? 1 : -1) * q * (s > 0 ? 0.95 : 0.25), py - q * (s > 0 ? 0.1 : 1), 26, 6, layer);
    }
  }
  needles(cx, S - 10, cx, 26, 32, 4, 1);
  // Snow settles as overlapping soft clumps along the twigs, brighter towards their tops.
  const clump = (px, py, q) => {
    const g = x.createRadialGradient(px - q * 0.2, py - q * 0.25, q * 0.1, px, py, q);
    g.addColorStop(0, 'rgba(250,252,255,1)'); g.addColorStop(0.62, 'rgba(222,232,243,.97)'); g.addColorStop(0.9, 'rgba(176,196,216,.75)'); g.addColorStop(1, 'rgba(160,184,206,0)');
    x.fillStyle = g; x.beginPath(); x.ellipse(px, py, q, q * (0.55 + r() * 0.4), r() * 3, 0, 7); x.fill();
  };
  for (const [a, b, d, e, t] of twigs) for (let k = 0.08; k < 0.98; k += 0.045) if (r() < 0.70) clump(lerp(a, d, k) + (r() - 0.5) * 16, lerp(b, e, k) - 3 + (r() - 0.5) * 12, (7 + r() * 17) * (1 - k * 0.45) * (1 - t * 0.35));
  for (let y = S - 20; y > 60; y -= 14) if (r() < 0.8) clump(cx + (r() - 0.5) * 14, y, 10 + r() * 14);
  // bark
  const im = x.createImageData(S * 0.25, S), n = makeNoise(seed);
  for (let j = 0; j < S; j++) for (let i = 0; i < S * 0.25; i++) {
    const v = 0.5 + 0.5 * n.fbm(i / 15 + 1.5 * n.noise(i / 60, j / 90), j / 95, 4) * 1.6, q = (j * S * 0.25 + i) * 4;
    const sn = n.fbm(i / 60 + 9, j / 60, 3) + (i / S) * 1.3 - 0.27 > 0.06 ? 1 : 0;
    im.data[q] = sn ? 214 : 34 + 62 * v; im.data[q + 1] = sn ? 224 : 27 + 48 * v; im.data[q + 2] = sn ? 236 : 22 + 38 * v; im.data[q + 3] = 255;
  }
  x.putImageData(im, S * 0.75, 0);
  // Bleed colour under transparent texels so mipmaps do not go dark at the edges.
  const im2 = x.getImageData(0, 0, S * 0.75, S), D = im2.data;
  for (let i = 0; i < D.length; i += 4) if (D[i + 3] < 8) { D[i] = 60; D[i + 1] = 76; D[i + 2] = 70; D[i + 3] = 1; }
  x.putImageData(im2, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true;
  t.premultiplyAlpha = false;
  return t;
}

// Unit-height spruce: tapered trunk plus drooping whorls of folded frond cards.
function treeGeometry(seed, slim) {
  const r = rng(seed), P = [], N = [], U = [], C = [], I = [];
  const push = (p, n, u, c) => { P.push(...p); N.push(...n); U.push(...u); C.push(...c); return P.length / 3 - 1; };
  const R = 0.017;
  for (let j = 0; j <= 6; j++) for (let i = 0; i <= 7; i++) {
    const a = (i / 7) * Math.PI * 2, h = j / 6, q = R * (1 - h * 0.93) * (j ? 1 : 1.35);
    push([Math.cos(a) * q, h * 0.97 - 0.03, Math.sin(a) * q], [Math.cos(a), 0.1, Math.sin(a)], [0.76 + 0.23 * (i / 7), h * 3], [0.8, 0.8, 0.8]);
    if (j && i) { const k = P.length / 3 - 1; I.push(k, k - 1, k - 8, k - 1, k - 9, k - 8); }
  }
  const whorls = 19;
  for (let w = 0; w < whorls; w++) {
    const t = w / (whorls - 1), y = lerp(0.085, 0.955, Math.pow(t, 0.92));
    const len = (slim * Math.pow(1 - t, 0.80) + 0.022) * (0.85 + r() * 0.25), cnt = t > 0.8 ? 5 : 7;
    for (let b = 0; b < cnt; b++) {
      const a = ((b + r() * 0.6) / cnt) * Math.PI * 2 + w * 1.31, L = len * (0.78 + r() * 0.4);
      const ca = Math.cos(a), sa = Math.sin(a), droop = lerp(0.62, -0.5, Math.pow(t, 1.4)) + (r() - 0.5) * 0.18, wd = L * 0.50;
      const yy = y + (r() - 0.5) * 0.028, shade = 0.75 + r() * 0.3;
      const seg = 3, base = P.length / 3;
      for (let k = 0; k <= seg; k++) {
        const q = k / seg, out = L * q * (1 - 0.10 * q * Math.abs(droop)), dy = -droop * L * q * (0.55 + 0.35 * q) + 0.10 * L * q * q;
        for (const s of [-1, 0, 1]) {
          const px = ca * out - sa * s * wd, pz = sa * out + ca * s * wd;
          const ao = lerp(0.30, 1.05, Math.pow(q, 0.75)) * shade * lerp(0.78, 1.08, t);
          const nl = Math.hypot(ca * 0.55, 0.9, sa * 0.55);
          push([px, yy + dy - Math.abs(s) * wd * 0.26, pz], [(ca * 0.62 - sa * s * 0.35) / nl, 0.9 / nl, (sa * 0.62 + ca * s * 0.35) / nl], [0.375 + s * 0.36, q * 0.985 + 0.005], [ao, ao, ao]);
        }
        if (k) for (const s of [0, 1]) { const m = base + k * 3 + s; I.push(m, m - 3, m + 1, m - 3, m - 2, m + 1); }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  return g;
}

function rockGeometry(seed) {
  const g0 = new THREE.IcosahedronGeometry(1, 4), n = makeNoise(seed), p = g0.attributes.position, d = v3();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    const a = n.fbm(d.x * 1.3 + 3, d.y * 1.3 + d.z * 1.7, 3) + 0.6 * n.ridge(d.z * 1.1 + 9, d.x * 1.2 + d.y, 3);
    let R = 0.72 + a * 0.55;
    // facet the boulder by cutting it with a few planes
    for (let k = 0; k < 7; k++) { const q = v3(Math.sin(k * 2.4 + seed), Math.sin(k * 1.7 + seed * 2) * 0.8, Math.cos(k * 3.1 + seed)).normalize(), t = d.dot(q); if (t > 0.05) R = Math.min(R, 0.74 / t); }
    d.multiplyScalar(R + 0.025 * n.noise(d.x * 9, d.z * 9 + d.y * 7));
    p.setXYZ(i, d.x, d.y * 0.8, d.z);
  }
  // weld-free smooth normals: average faces that share a position
  g0.deleteAttribute('uv'); g0.computeVertexNormals();
  const acc = new Map(), N = g0.attributes.normal, key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), a = acc.get(k) || v3(); a.add(d.fromBufferAttribute(N, i)); acc.set(k, a); }
  for (let i = 0; i < p.count; i++) { const a = acc.get(key(i)).clone().normalize(); N.setXYZ(i, a.x, a.y, a.z); }
  return g0;
}

export class World {
  constructor(renderer, course, tex, quality) {
    this.c = course; this.map = course.map; this.r = renderer; this.q = quality;
    this.scene = new THREE.Scene();
    this.U = sharedUniforms();
    const U = this.U;
    for (const [k, n] of [['uSnow', 'snow'], ['uCord', 'cord'], ['uRock', 'rock'], ['uIce', 'ice']]) { U[k + 'N'].value = tex[n].normal; U[k + 'R'].value = tex[n].rough; }
    U.uIce.value = this.map.ice; U.uForest.value = this.map.trees > 0.3 ? this.map.trees : 0;
    U.uGrid.value.set(-W / 2, S0, 1 / course.cols, 1 / course.rows);
    this.tex = tex; this.nearLen = quality.trees; this.lodAnchor = v3(1e9, 0, 0); this.disposables = [];
  }

  *build() {
    const c = this.c, U = this.U, { cols, rows } = c;
    const half = new Uint16Array(c.surf.length);
    for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(c.surf[i]);
    const st = new THREE.DataTexture(half, cols, rows, THREE.RGBAFormat, THREE.HalfFloatType);
    const mt = new THREE.DataTexture(c.mask, cols, rows, THREE.RGBAFormat, THREE.UnsignedByteType);
    for (const t of [st, mt]) { t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.disposables.push(t); }
    U.uSurf.value = st; U.uMask.value = mt;
    c.surf = null; // the GPU copy is all that is needed from here on
    yield 0.1;

    this.snow = snowMaterial(U, false); this.snowFar = snowMaterial(U, true);
    this.terrain = new THREE.Group(); this.scene.add(this.terrain);
    this.chunks = [];
    for (let s = S0; s < S0 + rows - 1; s += CH) for (let x = -W / 2; x < W / 2; x += CH) this.chunks.push({ x, s, lod: -1, mesh: null, cache: [] });
    this.buildFar(); yield 0.3;
    this.buildLakes(); yield 0.35;
    yield* this.buildTrees(); yield 0.7;
    this.buildRocks(); yield 0.8;
    if (c.logs) this.buildLogs();
    if (c.hz?.people.length) this.people = new People(this.scene, U, this.tex, c.hz.people, merge);
    this.buildProps(); yield 0.9;
    this.buildTracks();
    this.setLight();
    this.updateLod(v3(c.cx(0), 0, 0)); yield 1;
  }

  setLight() {
    const m = this.map.sun, e = (m.el * Math.PI) / 180, a = (m.az * Math.PI) / 180;
    const d = v3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    const col = new THREE.Color(...m.color);
    const L = (this.sun = new THREE.DirectionalLight(col, m.power));
    L.castShadow = true;
    const S = L.shadow, R = this.q.shadowRange;
    S.mapSize.set(this.q.shadow, this.q.shadow); S.camera.left = S.camera.bottom = -R; S.camera.right = S.camera.top = R; S.camera.near = 1; S.camera.far = 420;
    S.bias = -0.00035; S.normalBias = 0.045; S.radius = 1.6;
    this.scene.add(L, L.target);
    this.sunDir = d; this.U.uSun.value.copy(d); this.U.uSunCol.value.set(col.r, col.g, col.b).multiplyScalar(m.power);
    this.U.uShadowFar.value = R * 1.45;
  }

  chunkGeometry(ch, lod) {
    const c = this.c, st = 1 << lod, n = CH / st, m = n + 3, pos = new Float32Array(m * m * 3), idx = [];
    // one extra ring drops down as a skirt to hide seams between detail levels
    let q = 0;
    for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) {
      const a = clamp(i, 0, n), b = clamp(j, 0, n), sk = a !== i || b !== j;
      const X = Math.min(ch.x + a * st, W / 2 - 1), S = Math.min(ch.s + b * st, S0 + c.rows - 1);
      const y = c.H[(S - S0) * c.cols + (X + W / 2)];
      pos[q++] = X; pos[q++] = sk ? y - 1.5 - st * 1.5 : y; pos[q++] = -S;
    }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i, b = a + 1, d = a + m, e = d + 1; idx.push(a, b, d, b, e, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const nn = new Float32Array(pos.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
    g.setIndex(idx); g.computeBoundingSphere();
    return g;
  }

  buildFar() {
    const c = this.c, L = this.map.length, NX = this.q.far, NS = Math.round(NX * 1.25);
    const xs = [], ss = [];
    for (let i = 0; i <= NX; i++) { const u = (i / NX) * 2 - 1, a = Math.abs(u); xs.push(Math.sign(u) * (a * 330 + 7200 * Math.pow(a, 3.4))); }
    const mid = Math.round(NS * 0.5);
    for (let i = 0; i <= NS; i++) {
      if (i < NS * 0.2) { const t = 1 - i / (NS * 0.2); ss.push(S0 - 10 - 3800 * Math.pow(t, 1.8) - t * 60); }
      else if (i < NS * 0.62) ss.push(S0 - 10 + ((i - NS * 0.2) / (NS * 0.42)) * (L + 400 - S0));
      else { const t = (i - NS * 0.62) / (NS * 0.38); ss.push(L + 390 + 60 * t + 9500 * Math.pow(t, 2.0)); }
    }
    const P = [], I = [];
    for (let j = 0; j <= NS; j++) for (let i = 0; i <= NX; i++) {
      const x = xs[i], s = ss[j];
      const inside = smooth(W / 2 - 4, W / 2 - 34, Math.abs(x)) * smooth(S0 - 2, S0 + 25, s) * smooth(S0 + c.rows - 2, S0 + c.rows - 30, s);
      P.push(x, c.macro(x, s) - inside * 45 - (Math.abs(x) < W / 2 + 40 && s > S0 && s < S0 + c.rows ? 1 : 0), -s);
      if (i < NX && j < NS) { const a = j * (NX + 1) + i, b = a + 1, d = a + NX + 1, e = d + 1; I.push(a, b, d, b, e, d); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    this.far = new THREE.Mesh(g, this.snowFar); this.far.receiveShadow = false; this.far.frustumCulled = false;
    this.scene.add(this.far);
  }

  buildLakes() {
    this.lakes = this.c.lakes.map((l) => {
      const n = 56, P = [], E = [], I = [];
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
        const x = l.x + (i / n - 0.5) * l.w * 1.15, s = l.s + (j / n - 0.5) * l.len * 1.15;
        P.push(x, 0, -s); E.push(this.c.lakeR(l, x, s));
        if (i < n && j < n) { const a = j * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1; I.push(a, b, d, b, e, d); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('edge', new THREE.Float32BufferAttribute(E, 1));
      g.setIndex(I); g.computeVertexNormals();
      const mat = lakeMaterial(this.U), m = new THREE.Mesh(g, mat);
      m.position.y = l.y + 0.03; m.receiveShadow = true; m.renderOrder = 2; this.scene.add(m);
      return { ...l, mesh: m, mat };
    });
    const w = this.q.reflect; // planar reflection target with mips, so rough ice can blur it
    this.refl = rt(w, w * 0.5625, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.reflCam = new THREE.PerspectiveCamera();
  }

  *buildTrees() {
    const c = this.c, aniso = 4;
    this.inst = [];
    if (!c.trees.length) return;
    const tex = foliageTexture(5, aniso); this.disposables.push(tex);
    yield 0.45;
    const mat = treeMaterial(this.U, tex), slim = [0.185, 0.225, 0.16];
    mat.alphaToCoverage = this.q.msaa > 0;
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.42, side: THREE.DoubleSide });
    this.treeGeo = slim.map((s, i) => treeGeometry(11 + i * 7, s));
    const cap = Math.min(c.trees.length, 1100);
    this.treeMesh = this.treeGeo.map((g) => {
      const m = new THREE.InstancedMesh(g, mat, cap); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.customDepthMaterial = depth; m.count = 0;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(m); return m;
    });
    yield 0.55;

    // Photograph each variant into an atlas for the distant cards.
    const at = rt(3 * 256, 512, { type: THREE.UnsignedByteType, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: aniso });
    const s = new THREE.Scene(), cm = new THREE.OrthographicCamera(-0.75, 0.75, 1, 0, -2, 2);
    const flat = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: 0.3, side: THREE.DoubleSide, toneMapped: false });
    this.treeGeo.forEach((g, i) => { const m = new THREE.Mesh(g, flat); m.position.x = -0.5 + i * 0.5; s.add(m); });
    const r = this.r, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha();
    r.setRenderTarget(at); r.setClearColor(0x232b28, 0); r.clear(); r.render(s, cm); r.setRenderTarget(null); r.setClearColor(cc, ca);
    this.disposables.push(at);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.25, 0, 0, 0.25, 0, 0, 0.25, 1, 0, -0.25, 1, 0], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.impA = new THREE.InstancedBufferAttribute(new Float32Array(c.trees.length * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.impK = new THREE.InstancedBufferAttribute(new Float32Array(c.trees.length * 2), 2).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('inst', this.impA); g.setAttribute('kind', this.impK); g.instanceCount = 0;
    const im = impostorMaterial(this.U, at.texture); im.alphaToCoverage = this.q.msaa > 0;
    this.imp = new THREE.Mesh(g, im); this.imp.frustumCulled = false; this.scene.add(this.imp);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (const t of c.trees) { E.set(t.tilt, t.rot, t.tilt * 0.6); t.m = M.compose(v3(t.x, t.y - 0.1, -t.s), Q.setFromEuler(E), v3(t.h, t.h, t.h)).clone(); }
  }

  buildRocks() {
    this.rockMeshes = []; const c = this.c, mat = rockMaterial(this.U), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
    for (let v = 0; v < 3; v++) {
      const list = c.rocks.filter((r) => r.v === v); if (!list.length) continue;
      const m = new THREE.InstancedMesh(rockGeometry(3 + v * 5), mat, list.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
      list.forEach((r) => { Q.setFromEuler(new THREE.Euler(0, r.rot, 0)); r.m = M.compose(v3(r.x, r.y + r.r * 0.12, -r.s), Q, v3(r.r, r.r * r.sq, r.r)).clone(); });
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(m); this.rockMeshes.push({ m, list });
    }
  }

  // Storm-felled trunks: tapered, knotted, with snapped branches and a torn end.
  buildLogs() {
    if (!this.c.logs.length) return;
    const parts = [];
    this.c.logs.forEach((l, i) => {
      const n = makeNoise(i + 50), r = rng(i * 13 + 9), one = [], g = new THREE.CylinderGeometry(1, 1, l.len, 16, 30, false).toNonIndexed(), p = g.attributes.position;
      const dir = v3(l.dx, (l.yb - l.ya) / 2, -l.ds).normalize(), q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), dir), flip = i % 2 ? 1 : -1;
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k), y = p.getY(k), z = p.getZ(k), u = y / l.len, e = Math.hypot(x, z), a = Math.atan2(z, x), torn = Math.abs(u) > 0.499 ? 0.22 * n.noise(x * 3, z * 3) : 0;
        const R = l.r * (1 - 0.22 * u * flip) * (1 + 0.10 * n.noise(Math.cos(a) * 1.4 + 5, y * 0.8 + Math.sin(a)) + 0.05 * n.noise(a * 3, y * 4)) * (e > 0.01 ? 1 : 0);
        p.setXYZ(k, Math.cos(a) * R + 0.10 * Math.sin(u * 5 + i), y + torn, Math.sin(a) * R);
      }
      one.push(g);
      for (let k = 0; k < 7; k++) { // branch stubs
        const L = 0.25 + r() * 0.7, y = (r() - 0.5) * l.len * 0.9, a = r() * 6.28, b = new THREE.CylinderGeometry(0.018, 0.05, L, 6, 1).toNonIndexed();
        b.translate(0, L / 2 + l.r * 0.8, 0).rotateX(Math.PI / 2 - 0.5 * flip).rotateY(a).translate(0, y, 0); if (Math.cos(a) * 0 + r() < 0.9) one.push(b);
      }
      for (const b of one) { b.deleteAttribute('uv'); b.applyQuaternion(q).translate(l.x, l.y, -l.s); b.computeVertexNormals(); }
      parts.push(...one);
    });
    const g = merge(parts), p = g.attributes.position, N = g.attributes.normal, acc = new Map(), key = (i) => `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
    for (let i = 0; i < p.count; i++) { const k = key(i), a = acc.get(k) || v3(); a.x += N.getX(i); a.y += N.getY(i); a.z += N.getZ(i); acc.set(k, a); } // round off the facets
    for (let i = 0; i < p.count; i++) { const a = acc.get(key(i)), L = a.length() || 1; N.setXYZ(i, a.x / L, a.y / L, a.z / L); }
    const m = new THREE.Mesh(g, rockMaterial(this.U, true)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m);
  }

  buildProps() {
    const c = this.c, map = this.map, scene = this.scene;
    const std = (o) => new THREE.MeshStandardMaterial(o);
    const add = (g, m, sh = true) => { const x = new THREE.Mesh(g, m); x.castShadow = sh; x.receiveShadow = true; scene.add(x); return x; };
    const steel = std({ color: 0x8c949b, metalness: 0.85, roughness: 0.38 }), dark = std({ color: 0x23282c, metalness: 0.6, roughness: 0.5 });
    const box = (w, h, d, x, y, z, rx = 0, ry = 0) => new THREE.BoxGeometry(w, h, d).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0)).setPosition(x, y, z));

    // rails and logs
    for (const r of c.rails) {
      const a = v3(r.x, r.y0 - 0.06, -r.s0), b = v3(r.x, r.y1 - 0.06, -r.s1), mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b), pitch = Math.atan2(r.y1 - r.y0, r.len);
      if (r.log) {
        const g = new THREE.CylinderGeometry(0.21, 0.26, len, 14, 6).rotateX(Math.PI / 2);
        const m = add(g, std({ color: 0x4a3526, roughness: 0.95, normalMap: this.barkN || null })); m.position.copy(mid); m.position.y -= 0.16; m.rotation.x = pitch;
        for (const u of [0.12, 0.5, 0.88]) { const p = a.clone().lerp(b, u); add(box(0.9, 0.22, 0.22, p.x, p.y - 0.5, p.z), m.material); }
      } else {
        const m = add(new THREE.BoxGeometry(0.34, 0.1, len), std({ color: 0xc8421c, metalness: 0.35, roughness: 0.32 })); m.position.copy(mid); m.rotation.x = pitch;
        for (const sx of [-0.18, 0.18]) { const p = add(new THREE.CylinderGeometry(0.03, 0.03, len, 8).rotateX(Math.PI / 2), steel); p.position.copy(mid); p.position.x += sx; p.position.y += 0.045; p.rotation.x = pitch; }
        for (let u = 0.06; u < 1; u += 0.22) { const p = a.clone().lerp(b, u); add(box(0.24, 0.9, 0.09, p.x, p.y - 0.48, p.z), dark); }
      }
    }
    // piste markers and kicker edge flags: instanced poles
    const poles = [], flags = [];
    if (map.pisted > 0.2) for (let s = 40, i = 0; s < map.length; s += 34, i++) for (const side of [-1, 1]) {
      const x = c.cx(s) + side * (c.half(s) - 1); if (map.pipes?.some((p) => s > p[0] - 20 && s < p[1] + 20) || c.lakes.some((l) => c.lakeR(l, x, s) < 1.1)) continue;
      poles.push([x, c.h(x, -s), -s, side]);
    }
    for (const k of c.kickers) for (const side of [-1, 1]) { const x = k.wx + side * (k.w / 2 + 0.9); flags.push([x, c.h(x, -k.s + 0.8), -k.s + 0.8, side]); }
    const poleG = merge([new THREE.CylinderGeometry(0.022, 0.022, 1.7, 6).translate(0, 0.75, 0), new THREE.CylinderGeometry(0.026, 0.026, 0.28, 6).translate(0, 1.5, 0)]);
    const pm = new THREE.InstancedMesh(poleG, std({ color: 0xd8481a, roughness: 0.5 }), poles.length + flags.length), M = new THREE.Matrix4();
    [...poles, ...flags].forEach((p, i) => pm.setMatrixAt(i, M.makeRotationZ(p[3] * -0.05).setPosition(p[0], p[1], p[2]))); pm.castShadow = true; pm.frustumCulled = false; scene.add(pm);
    const fg = new THREE.PlaneGeometry(0.75, 0.42, 8, 3).translate(0.39, 1.4, 0);
    this.flagMat = std({ color: 0xffffff, roughness: 0.75, side: THREE.DoubleSide });
    this.flagMat.onBeforeCompile = (sh) => { sh.uniforms.uTime = this.U.uTime; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z+=sin(position.x*8.-uTime*9.+instanceMatrix[3].x)*.09*position.x;transformed.y-=position.x*.08;'); };
    const fm = new THREE.InstancedMesh(fg, this.flagMat, flags.length); flags.forEach((p, i) => { fm.setMatrixAt(i, M.makeRotationY(-0.6).setPosition(p[0], p[1], p[2])); fm.setColorAt(i, new THREE.Color(i % 4 < 2 ? 0x0c6fb8 : 0xd8481a)); }); fm.castShadow = true; fm.frustumCulled = false; scene.add(fm);

    // crossed poles: the ski patrol's sign for a hole or crevasse
    if (c.hz?.markers.length) {
      const cane = (a) => tint(new THREE.CylinderGeometry(0.045, 0.045, 2.3, 8).translate(0, 0.9, 0).rotateZ(a), 1), tape = (a) => tint(new THREE.CylinderGeometry(0.054, 0.054, 0.36, 8).translate(0, 1.72, 0).rotateZ(a), 0.06);
      const xg = merge([cane(0.42), cane(-0.42), tape(0.42), tape(-0.42)].map((g, i) => g.translate(i % 2 ? -0.38 : 0.38, 0, i % 2 ? 0.05 : -0.05)));
      const xm = new THREE.InstancedMesh(xg, std({ color: 0xff5a10, vertexColors: true, roughness: 0.5, emissive: 0xff4a08, emissiveIntensity: map.lamps ? 0.12 : 0.3 }), c.hz.markers.length);
      c.hz.markers.forEach(([x, s], i) => xm.setMatrixAt(i, M.makeRotationY((i % 5 - 2) * 0.08).setPosition(x, c.h(x, -s), -s))); xm.castShadow = xm.receiveShadow = true; xm.frustumCulled = false; scene.add(xm);
    }

    // finish arch
    {
      const s = map.length, x = c.cx(s), y = c.h(x, -s), w = 11;
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const g = cv.getContext('2d');
      g.fillStyle = '#0b4f86'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#fff'; g.font = '700 92px "Saira Condensed","Arial Narrow",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('F I N I S H', 512, 70);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#fff' : '#10161b'; g.fillRect(i * 32, j * 32, 32, 32); g.fillRect(1024 - 192 + i * 32, j * 32, 32, 32); }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.disposables.push(t);
      const b = add(new THREE.BoxGeometry(w * 2, 1.7, 0.25), std({ map: t, roughness: 0.6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: map.lamps ? 0.25 : 0 })); b.position.set(x, y + 5.3, -s);
      for (const q of [-1, 1]) add(merge([box(0.3, 7, 0.3, x + q * w, y + 3, -s - 0.5), box(0.3, 7, 0.3, x + q * w, y + 3, -s + 0.5), box(1.4, 0.4, 2.4, x + q * w, y + 0.1, -s)]), steel);
    }
    this.buildLift(steel, dark, add, box);
    if (c.lamps.length) this.buildLamps(dark, add, box);
  }

  buildLift(steel, dark, add, box) {
    const c = this.c, map = this.map, side = map.sun.az > 0 ? -1 : 1;
    const X = side * (map.width + map.curve + 34), tops = [], tw = [];
    if (Math.abs(X) > W / 2 - 14) return;
    for (let s = -40; s < map.length + 120; s += 130) {
      const y = c.h(X, -s), top = y + 12.5; tops.push(v3(X, top, -s));
      tw.push(new THREE.CylinderGeometry(0.28, 0.42, 14, 12).translate(X, y + 5.6, -s), box(5.6, 0.32, 0.4, X, top, -s));
      for (const q of [-1, 1]) tw.push(box(0.16, 0.3, 2.8, X + q * 2.6, top - 0.28, -s));
    }
    const m = add(merge(tw), steel); m.frustumCulled = false;
    this.cables = [-1, 1].map((q) => {
      const pts = [];
      tops.forEach((p, i) => { pts.push(v3(p.x + q * 2.6, p.y - 0.4, p.z)); if (tops[i + 1]) for (const u of [0.25, 0.5, 0.75]) pts.push(p.clone().lerp(tops[i + 1], u).add(v3(q * 2.6, -0.4 - 3.2 * 4 * u * (1 - u) * 0.75, 0))); });
      const cv = new THREE.CatmullRomCurve3(pts); const k = add(new THREE.TubeGeometry(cv, 420, 0.035, 5), dark); k.frustumCulled = false; return cv;
    });
    // four-seat chairs riding the cable
    const seat = merge([tube([v3(0, 0, 0), v3(0, -0.9, -0.12), v3(0, -1.7, -0.1)], 0.04, 10, 6), box(2.1, 0.07, 0.5, 0, -2.45, 0.1), box(2.1, 0.62, 0.06, 0, -2.1, -0.2, 0.15), tube([v3(-1.05, -1.75, 0.05), v3(-1.1, -2.1, 0.4), v3(-1.05, -2.45, 0.3)], 0.03, 8, 5), tube([v3(1.05, -1.75, 0.05), v3(1.1, -2.1, 0.4), v3(1.05, -2.45, 0.3)], 0.03, 8, 5), box(2.2, 0.05, 0.05, 0, -1.72, -0.05), box(2.0, 0.09, 0.42, 0, -2.38, 0.08)]);
    this.chairN = 74; this.chairs = new THREE.InstancedMesh(seat, new THREE.MeshStandardMaterial({ color: 0x2c343a, roughness: 0.5, metalness: 0.4 }), this.chairN * 2);
    this.chairs.castShadow = true; this.chairs.frustumCulled = false; this.scene.add(this.chairs);
    this.lut = this.cables.map((cv) => cv.getSpacedPoints(1500));
  }

  buildLamps(dark, add, box) {
    const c = this.c, parts = [], heads = [], cones = [];
    for (const l of c.lamps) {
      const hx = l.x - l.side * 1.6, hy = l.y + 9.2;
      parts.push(new THREE.CylinderGeometry(0.07, 0.12, 10, 8).translate(l.x, l.y + 4.5, -l.s), box(1.9, 0.09, 0.09, l.x - l.side * 0.85, l.y + 9.4, -l.s), box(0.75, 0.14, 0.5, hx, hy + 0.1, -l.s));
      heads.push(new THREE.PlaneGeometry(0.66, 0.42).rotateX(Math.PI / 2).translate(hx, hy + 0.02, -l.s));
      l.lx = hx; l.ly = hy; l.tx = c.cx(l.s + 6);
      const g = new THREE.CylinderGeometry(0.35, 6.5, 13, 28, 1, true).translate(0, -6.5, 0); const d = v3(l.tx - hx, -9.5, -7).normalize();
      cones.push(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, -1, 0), d)).translate(hx, hy, -l.s));
    }
    add(merge(parts), dark).frustumCulled = false;
    const hm = add(merge(heads), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.86, 0.66).multiplyScalar(22), side: THREE.DoubleSide, toneMapped: false }), false); hm.frustumCulled = false;
    // Light shafts through the freezing air: view-dependent soft cones
    const cm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { t: this.U.uTime },
      vertexShader: 'varying vec3 n,w;varying vec2 u;void main(){n=normal;u=uv;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 n,w;varying vec2 u;uniform float t;void main(){float f=pow(abs(dot(normalize(n),normalize(cameraPosition-w))),2.2);float d=pow(u.y,2.4);float k=.8+.2*sin(w.y*1.3+t*.7+w.x);gl_FragColor=vec4(vec3(1.,.82,.58)*f*d*.55*k*smoothstep(1.5,6.,distance(cameraPosition,w)),1.);}',
    });
    const cone = new THREE.Mesh(merge(cones.map((g) => g)), cm); cone.frustumCulled = false; cone.renderOrder = 20; this.scene.add(cone);
    // The nearest lamps are real lights.
    this.lampLights = Array.from({ length: 5 }, () => { const s = new THREE.SpotLight(new THREE.Color(1.0, 0.8, 0.56), 0, 60, 0.92, 0.9, 1.75); this.scene.add(s, s.target); return s; });
  }

  buildTracks() {
    const N = 2048;
    this.track = rt(N, N, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    this.r.setRenderTarget(this.track); const cc = this.r.getClearColor(new THREE.Color()), ca = this.r.getClearAlpha();
    this.r.setClearColor(0, 0); this.r.clear(); this.r.setRenderTarget(null); this.r.setClearColor(cc, ca);
    this.U.uTrack.value = this.track.texture;
    // Draws a soft-edged capsule in wrapped texture space; "max" blending keeps old grooves.
    this.stampPass = new Pass(`uniform vec2 a,b;uniform vec4 k;void main(){vec2 p=vUv-a;p-=floor(p+.5);vec2 d=b-a;d-=floor(d+.5);float t=clamp(dot(p,d)/max(dot(d,d),1e-9),0.,1.);
      float r=length(p-d*t)*${TRACK_SIZE.toFixed(1)};float v=k.y*smoothstep(k.x,k.x*.55,r)+k.z*smoothstep(k.x*.45,0.,abs(r-k.x*1.05));gl_FragColor=vec4(v);}`,
      { a: new THREE.Vector2(), b: new THREE.Vector2(), k: new THREE.Vector4() },
      { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    this.track.scissorTest = true; this.tPrev = null;
  }

  // Leave a groove from the previous board position to this one and clear snow ahead of the window.
  stampTrack(p, on, width, depth) {
    const T = TRACK_SIZE, N = 2048, r = this.r, f = this.trackFocus || (this.trackFocus = v3().copy(p));
    const wipe = (axis, from, to) => {
      const a = Math.floor((Math.min(from, to) / T) * N), n = Math.min(N, Math.ceil((Math.abs(to - from) / T) * N) + 2); let o = ((a % N) + N) % N, left = n;
      while (left > 0) { const k = Math.min(left, N - o); axis ? this.track.scissor.set(0, o, N, k) : this.track.scissor.set(o, 0, k, N); r.setRenderTarget(this.track); r.clear(true, false, false); left -= k; o = 0; }
    };
    const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(); r.setClearColor(0, 0);
    const H = T / 2;
    if (p.z !== f.z) { const s = Math.sign(p.z - f.z); wipe(1, f.z + s * H, p.z + s * H); }
    if (p.x !== f.x) { const s = Math.sign(p.x - f.x); wipe(0, f.x + s * H, p.x + s * H); }
    r.setClearColor(cc, ca); f.copy(p);
    if (on && this.tPrev && this.tPrev.distanceTo(p) < 6) {
      const u = this.stampPass.u; u.a.value.set(this.tPrev.x / T, this.tPrev.z / T); u.b.value.set(p.x / T, p.z / T); u.k.value.set(width, depth, depth * 0.25, 0);
      const lo = v3().copy(p).min(this.tPrev), hi = v3().copy(p).max(this.tPrev), pad = width * 1.6;
      const x0 = Math.floor(((lo.x - pad) / T) * N), x1 = Math.ceil(((hi.x + pad) / T) * N), z0 = Math.floor(((lo.z - pad) / T) * N), z1 = Math.ceil(((hi.z + pad) / T) * N);
      const mod = (a) => ((a % N) + N) % N;
      for (const [ox, wx] of mod(x0) + x1 - x0 > N ? [[mod(x0), N - mod(x0)], [0, x1 - x0 - N + mod(x0)]] : [[mod(x0), x1 - x0]])
        for (const [oz, wz] of mod(z0) + z1 - z0 > N ? [[mod(z0), N - mod(z0)], [0, z1 - z0 - N + mod(z0)]] : [[mod(z0), z1 - z0]]) {
          this.track.scissor.set(ox, oz, wx, wz); this.stampPass.render(r, this.track);
        }
    }
    this.tPrev = on ? (this.tPrev || v3()).copy(p) : null;
    r.setRenderTarget(null);
  }

  resetTracks(p) { this.trackFocus = v3().copy(p); this.tPrev = null; this.track.scissor.set(0, 0, 2048, 2048); this.r.setRenderTarget(this.track); const cc = this.r.getClearColor(new THREE.Color()), ca = this.r.getClearAlpha(); this.r.setClearColor(0, 0); this.r.clear(); this.r.setClearColor(cc, ca); this.r.setRenderTarget(null); this.U.uFocus.value.set(p.x, p.z, 0, 0); }

  // Terrain detail and near/far trees follow the camera; done in small steps as it moves.
  updateLod(p) {
    if (this.lodAnchor.distanceTo(p) < 9) return;
    this.lodAnchor.copy(p);
    const s = -p.z, K = this.q.lod;
    for (const ch of this.chunks) {
      const dx = Math.max(ch.x - p.x, 0, p.x - ch.x - CH), ds = Math.max(ch.s - s, 0, s - ch.s - CH), d = Math.hypot(dx, ds);
      const lod = d < 75 * K ? 0 : d < 190 * K ? 1 : d < 420 * K ? 2 : 3;
      if (lod === ch.lod) continue;
      if (!ch.cache[lod]) ch.cache[lod] = this.chunkGeometry(ch, lod);
      if (!ch.mesh) { ch.mesh = new THREE.Mesh(ch.cache[lod], this.snow); ch.mesh.receiveShadow = true; this.terrain.add(ch.mesh); }
      ch.mesh.geometry = ch.cache[lod];
      if (ch.lod === 0) { ch.cache[0].dispose(); ch.cache[0] = null; } // the big one is rebuilt if needed again
      ch.lod = lod;
    }
    for (const { m, list } of this.rockMeshes) { // small stones vanish into the snow with distance
      let i = 0; for (const r of list) if (Math.hypot(r.x - p.x, r.s - s) < 60 + r.r * 130 * K) r.m.toArray(m.instanceMatrix.array, i++ * 16);
      m.count = i; m.instanceMatrix.needsUpdate = true;
    }
    if (!this.treeMesh) return;
    const n = [0, 0, 0], R = this.nearLen, A = this.impA.array, B = this.impK.array; let k = 0;
    for (const t of this.c.trees) {
      const d = Math.hypot(t.x - p.x, t.s - s - R * 0.35), m = this.treeMesh[t.v];
      if (d < R && n[t.v] < m.instanceMatrix.count) t.m.toArray(m.instanceMatrix.array, n[t.v]++ * 16);
      else { A[k * 4] = t.x; A[k * 4 + 1] = t.y - 0.1; A[k * 4 + 2] = -t.s; A[k * 4 + 3] = t.h; B[k * 2] = t.v; B[k * 2 + 1] = t.rot > 3 ? 1 : -1; k++; }
    }
    this.treeMesh.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; });
    this.impA.needsUpdate = this.impK.needsUpdate = true; this.imp.geometry.instanceCount = k;
  }

  update(time, rider, cam) {
    this.U.uTime.value = time;
    this.updateLod(rider);
    if (this.people && this.crowd) this.people.update(this.crowd, time, -rider.z, (x, z) => this.c.normalAt(x, z, 0.8));
    this.U.uFocus.value.set(rider.x, rider.z, 0, 0);
    // Shadow frustum follows the rider, snapped to whole texels so edges do not crawl.
    const f = this._f || (this._f = v3()); f.copy(rider).add(v3(0, 0, -this.q.shadowRange * 0.45));
    const L = this.sun, R = this.q.shadowRange, tx = (2 * R) / this.q.shadow;
    const z = this.sunDir, x = v3(0, 1, 0).cross(z).normalize(), y = v3().crossVectors(z, x);
    const a = Math.round(f.dot(x) / tx) * tx, b = Math.round(f.dot(y) / tx) * tx, c = f.dot(z);
    f.copy(x).multiplyScalar(a).addScaledVector(y, b).addScaledVector(z, c);
    L.target.position.copy(f); L.position.copy(f).addScaledVector(z, 210); L.target.updateMatrixWorld(); L.updateMatrixWorld();
    if (this.chairs) {
      const M = this._m || (this._m = new THREE.Matrix4()); let i = 0;
      this.lut.forEach((P, q) => { for (let k = 0; k < this.chairN; k++) { const u = ((k / this.chairN + (q ? 1 : -1) * time * 0.0012) % 1 + 1) % 1, F = u * 1499, j = F | 0, A = P[j], B = P[Math.min(1499, j + 1)], w = F - j; M.makeRotationY(q ? 0 : Math.PI); M.setPosition(A.x + (B.x - A.x) * w, A.y + (B.y - A.y) * w, A.z + (B.z - A.z) * w); this.chairs.setMatrixAt(i++, M); } });
      this.chairs.instanceMatrix.needsUpdate = true;
    }
    if (this.lampLights) {
      const s = -rider.z + 22, near = this.c.lamps.map((l) => [Math.abs(l.s - s), l]).sort((p, q) => p[0] - q[0]);
      this.lampLights.forEach((S, i) => { const [d, l] = near[i]; S.position.set(l.lx, l.ly, -l.s); S.target.position.set(l.tx, l.ly - 9.5, -l.s - 6); S.target.updateMatrixWorld(); S.intensity = 340 * smooth(150, 95, d); });
    }
  }

  // Mirror the camera in the nearest visible lake and render it.
  renderReflection(cam, sky) {
    let best = null, bd = 260;
    for (const l of this.lakes) { const d = Math.max(0, Math.abs(-cam.position.z - l.s) - l.len / 2); l.mat.userData.u.uReflOn.value = 0; if (d < bd && cam.position.y > l.y + 0.1 && -cam.position.z < l.s + l.len) { bd = d; best = l; } }
    this.activeLake = best;
    if (!best) return;
    const y = best.y + 0.03, rc = this.reflCam;
    rc.fov = cam.fov; rc.aspect = cam.aspect; rc.near = cam.near; rc.far = cam.far; rc.projectionMatrix.copy(cam.projectionMatrix);
    // Reflect position and basis across y = level.
    const p = cam.position, d = v3(0, 0, -1).applyQuaternion(cam.quaternion), u = v3(0, 1, 0).applyQuaternion(cam.quaternion);
    rc.position.set(p.x, 2 * y - p.y, p.z); rc.up.set(u.x, -u.y, u.z);
    rc.lookAt(p.x + d.x, 2 * y - p.y - d.y, p.z + d.z); rc.updateMatrixWorld(); rc.matrixWorldInverse.copy(rc.matrixWorld).invert();
    const U = best.mat.userData.u;
    U.uReflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
    // Oblique near plane: nothing below the ice leaks into the reflection.
    const pl = new THREE.Plane(v3(0, 1, 0), -y + 0.02).applyMatrix4(rc.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), pm = rc.projectionMatrix, q = new THREE.Vector4();
    q.x = (Math.sign(cp.x) + pm.elements[8]) / pm.elements[0]; q.y = (Math.sign(cp.y) + pm.elements[9]) / pm.elements[5]; q.z = -1; q.w = (1 + pm.elements[10]) / pm.elements[14];
    cp.multiplyScalar(2 / cp.dot(q)); pm.elements[2] = cp.x; pm.elements[6] = cp.y; pm.elements[10] = cp.z + 1; pm.elements[14] = cp.w;
    rc.projectionMatrixInverse.copy(pm).invert();
    const auto = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false;
    for (const l of this.lakes) l.mesh.visible = false;
    this.r.setRenderTarget(this.refl); this.r.clear(); this.r.render(this.scene, rc); this.r.setRenderTarget(null);
    for (const l of this.lakes) l.mesh.visible = true;
    this.r.shadowMap.autoUpdate = auto;
    U.uRefl.value = this.refl.texture; U.uReflOn.value = 1;
  }

  dispose() {
    this.scene.traverse((o) => { o.geometry?.dispose(); if (o.material) [].concat(o.material).forEach((m) => m.dispose()); if (o.isInstancedMesh) o.dispose(); });
    for (const ch of this.chunks) ch.cache.forEach((g) => g?.dispose());
    this.disposables.forEach((d) => d.dispose()); this.track?.dispose(); this.refl?.dispose(); this.sun?.shadow.map?.dispose(); this.stampPass?.dispose();
  }
}
