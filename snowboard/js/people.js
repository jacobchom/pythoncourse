// The other people on the hill: skiers, walkers and bystanders, modelled like the rider but
// lighter, and drawn as instances. Legs and arms swing in the vertex shader.
import * as THREE from '../vendor/three.module.min.js';
import { smin, smax, cone, ell, box, mesh, N as noise } from './sdf.js';

// y up, facing +Z, left side +X
const POSES = {
  ski: { hip: [0.10, 0.74, -0.14], kn: [0.13, 0.47, 0.16], an: [0.13, 0.13, -0.03], waist: [0, 0.80, -0.12], chest: [0, 1.17, 0.07], sh: [0.18, 1.25, 0.09], el: [0.33, 1.02, 0.10], wr: [0.33, 0.95, 0.36], head: [0, 1.50, 0.17] },
  walk: { hip: [0.09, 0.90, 0], kn: [0.105, 0.50, 0.02], an: [0.11, 0.12, -0.01], waist: [0, 0.96, 0], chest: [0, 1.32, 0.01], sh: [0.185, 1.40, 0], el: [0.27, 1.13, -0.02], wr: [0.29, 0.90, 0.09], head: [0, 1.66, 0.03] },
};
const put = (m, r, g, b) => {
  const G = new THREE.BufferGeometry(), n = m.P.length / 3, c = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { c[i * 3] = r; c[i * 3 + 1] = g; c[i * 3 + 2] = b; uv[i * 2] = (m.P[i * 3] + m.P[i * 3 + 2]) * 5; uv[i * 2 + 1] = m.P[i * 3 + 1] * 5; }
  G.setAttribute('position', new THREE.BufferAttribute(m.P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(m.N, 3));
  G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setAttribute('color', new THREE.BufferAttribute(c, 3)); G.setIndex(m.I); return G;
};

function figure(kind) {
  const q = POSES[kind], h = 0.025, H = q.head, wrinkle = (x, y, z) => 0.006 * noise.noise(x * 12 + z * 9, y * 17) + 0.003 * noise.noise(x * 27, y * 30 + z * 20);
  const jacket = (x, y, z) => {
    const X = Math.abs(x);
    let d = cone(x, y, z / 0.76, [0, q.waist[1], q.waist[2] / 0.76], [0, q.chest[1], q.chest[2] / 0.76], 0.165, 0.175) * 0.86;
    d = smin(d, cone(X, y, z, [0, q.sh[1] + 0.01, q.sh[2]], q.sh, 0.09, 0.078), 0.07);
    d = smin(d, smin(cone(X, y, z, q.sh, q.el, 0.074, 0.062), cone(X, y, z, q.el, q.wr, 0.063, 0.050), 0.02), 0.045);
    d = smin(d, cone(x, y, z, [0, q.sh[1] + 0.05, q.sh[2] + 0.01], [0, H[1] - 0.11, H[2] - 0.03], 0.09, 0.076), 0.04);
    return d + wrinkle(x, y, z);
  };
  const pants = (x, y, z) => { const X = Math.abs(x); let d = ell(x, y, z, [0, q.waist[1] - 0.05, q.waist[2]], [0.16, 0.13, 0.13]); d = smin(d, smin(cone(X, y, z, q.hip, q.kn, 0.100, 0.080), cone(X, y, z, q.kn, q.an, 0.080, 0.086), 0.03), 0.05); return smax(d + wrinkle(x + 3, y, z), q.an[1] + 0.03 - y, 0.01); };
  const boots = (x, y, z) => { const X = Math.abs(x) - q.an[0], Z = z - q.an[2]; return smin(cone(X, y, Z, [0, 0.10, -0.01], [0, 0.24, 0.01], 0.058, 0.062), cone(X, y, Z, [0, 0.055, -0.07], [0, 0.05, 0.15], 0.052, 0.045), 0.04); };
  const hands = (x, y, z) => { const X = Math.abs(x); return ell(X, y, z, [q.wr[0], q.wr[1] - (kind === 'walk' ? 0.06 : 0), q.wr[2] + (kind === 'walk' ? 0.02 : 0.05)], [0.045, 0.058, 0.05]); };
  const face = (x, y, z) => smin(ell(x, y, z, [0, H[1], H[2]], [0.076, 0.105, 0.092]), ell(x, y, z, [0, H[1] - 0.02, H[2] + 0.095], [0.014, 0.022, 0.018]), 0.02);
  const hat = (x, y, z) => smax(ell(x, y, z, [0, H[1] + 0.035, H[2] - 0.012], [0.106, 0.112, 0.122]), H[1] + 0.028 + 0.05 * Math.max(0, z - H[2]) * 4 - y, 0.012);
  const goggles = (x, y, z) => smax(ell(x, y, z, [0, H[1] + 0.018, H[2] + 0.008], [0.092, 0.040, 0.106]), H[2] + 0.035 - z, 0.01);
  const lo = [-0.45, 0, -0.42], hi = [0.45, 1.86, 0.55], m = (f, a = lo, b = hi, s = h) => mesh(f, a, b, s);
  const hb = [[-0.15, H[1] - 0.15, H[2] - 0.17], [0.15, H[1] + 0.18, H[2] + 0.17]];
  const rest = [put(m(pants), 0.055, 0.062, 0.075), put(m(boots, [-0.3, -0.02, -0.25], [0.3, 0.36, 0.3], 0.016), 0.05, 0.05, 0.055), put(m(hands, lo, hi, 0.018), 0.03, 0.032, 0.036), put(m(face, ...hb, 0.012), 0.60, 0.36, 0.27), put(m(hat, ...hb, 0.012), kind === 'ski' ? 0.62 : 0.30, kind === 'ski' ? 0.64 : 0.07, kind === 'ski' ? 0.66 : 0.06), put(m(goggles, ...hb, 0.010), 0.02, 0.03, 0.05)];
  if (kind === 'ski') {
    rest.push(put(m((x, y, z) => { const X = Math.abs(x) - q.an[0]; return box(X, y - 0.09 * Math.max(0, (z - 0.62) / 0.25) ** 2, z, [0, 0.0, 0.05], [0.042, 0.010, 0.84], 0.008); }, [-0.22, -0.04, -0.84], [0.22, 0.14, 0.94], 0.013), 0.55, 0.12, 0.05));
    rest.push(put(m((x, y, z) => cone(Math.abs(x), y, z, [q.wr[0], q.wr[1] + 0.05, q.wr[2] + 0.07], [q.wr[0] + 0.10, 0.34, -0.50], 0.012, 0.010), [-0.5, 0.28, -0.56], [0.5, 1.06, 0.5], 0.013), 0.5, 0.52, 0.55));
  } else rest.push(put(m((x, y, z) => box(x, y, z, [0, 1.20, -0.20], [0.125, 0.19, 0.07], 0.05), [-0.2, 0.95, -0.32], [0.2, 1.45, -0.08], 0.02), 0.10, 0.13, 0.12));
  return { jacket: put(m(jacket), 1, 1, 1), rest };
}

const COLORS = [0x1f5f9e, 0xc4342b, 0xe0b32e, 0x2f8f6b, 0xd9dde0, 0x6b3f86, 0xe5762a, 0x25303b, 0x4fa3c7, 0xb23a6a].map((c) => new THREE.Color(c));
let GEO = null;

export class People {
  constructor(scene, U, tex, list, merge) {
    GEO ||= Object.fromEntries(['ski', 'walk'].map((k) => { const f = figure(k); return [k, [f.jacket, merge(f.rest)]]; }));
    this.sets = []; this.M = new THREE.Matrix4(); this.E = new THREE.Euler(); this.Q = new THREE.Quaternion(); this.P = new THREE.Vector3(); this.S = new THREE.Vector3(1, 1, 1);
    for (const kind of ['ski', 'walk']) {
      const idx = list.map((d, i) => [d, i]).filter(([d]) => (d.kind === 'ski') === (kind === 'ski')).map(([, i]) => i); if (!idx.length) continue;
      const swing = new THREE.InstancedBufferAttribute(new Float32Array(idx.length), 1).setUsage(THREE.DynamicDrawUsage);
      const meshes = GEO[kind].map((g0, part) => {
        const g = g0.clone(); g.setAttribute('swing', swing);
        const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: part ? 0.7 : 0.62, normalMap: tex.cloth.normal, normalScale: new THREE.Vector2(0.5, 0.5) });
        mat.onBeforeCompile = (sh) => {
          sh.vertexShader = 'attribute float swing;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
            {float sd=sign(position.x);float leg=smoothstep(.95,.78,position.y)*step(abs(position.x),.21),arm=smoothstep(.17,.25,abs(position.x))*smoothstep(1.46,1.30,position.y);
             float a=swing*sd*(leg-arm*.8);float py=mix(1.40,.92,leg);float kb=max(0.,-swing*sd)*leg*smoothstep(.55,.2,position.y)*.35;
             vec2 q=vec2(transformed.y-py,transformed.z);transformed.y=py+q.x*cos(a)+q.y*sin(a)+kb*.25;transformed.z=q.y*cos(a)-q.x*sin(a)-kb;}`);
        };
        mat.customProgramCacheKey = () => 'people';
        const m = new THREE.InstancedMesh(g, mat, idx.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        if (!part) idx.forEach((_, k) => m.setColorAt(k, COLORS[0]));
        scene.add(m); return m;
      });
      this.sets.push({ idx, swing, meshes });
    }
  }

  update(crowd, time, s, normal) {
    for (const { idx, swing, meshes } of this.sets) {
      let k = 0;
      for (const i of idx) {
        const p = crowd.list[i]; if (p.s < s - 60 || p.s > s + 190) continue; // only those in sight
        const n = normal(p.x, -p.s), size = 0.94 + ((i * 37) % 11) / 90;
        swing.array[k] = p.d.kind === 'walk' && !p.hit ? Math.sin(p.t * p.d.v * 4.1) * 0.5 : 0;
        // skiers lie into the slope; walkers stay upright; anyone hit ends up on their back
        const down = p.down * 1.45, slope = p.d.kind === 'ski' ? Math.atan2(n[0] * Math.sin(p.yaw) + n[2] * Math.cos(p.yaw), n[1]) : 0;
        this.E.set(slope - down, p.yaw, -p.lean, 'YXZ');
        const bob = p.d.kind === 'walk' ? Math.abs(Math.cos(p.t * p.d.v * 4.1)) * 0.03 : p.d.kind === 'stand' ? Math.sin(time * 1.3 + i) * 0.004 : 0;
        this.M.compose(this.P.set(p.x, p.y + 0.02 + bob + p.down * 0.16, -p.s), this.Q.setFromEuler(this.E), this.S.setScalar(size));
        meshes[0].setColorAt(k, COLORS[(i * 7 + 3) % COLORS.length]); for (const m of meshes) m.setMatrixAt(k, this.M);
        k++;
      }
      swing.needsUpdate = meshes[0].instanceColor.needsUpdate = true; for (const m of meshes) { m.count = k; m.instanceMatrix.needsUpdate = true; }
    }
  }
}
