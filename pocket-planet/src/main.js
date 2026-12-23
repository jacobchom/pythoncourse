import * as S from './shaders.js';
import { Sound } from './sound.js';
import { buildWorld, makeVolumes, models, clamp, smooth, mix } from './world.js';

const $ = id => document.getElementById(id), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ERAS = ['Molten rock', 'Oceans', 'Green land', 'Forests and animals', 'Villages', 'Cities at night', 'Rockets and satellites'];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
// value that changes along the timeline: one number (or colour) per era, eased between
const along = (T, a) => { const i = Math.min(5, Math.floor(T)), f = smooth(0, 1, T - i), x = a[i], y = a[i + 1]; return Array.isArray(x) ? x.map((v, k) => mix(v, y[k], f)) : mix(x, y, f); };

const canvas = $('view'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false }); } catch (e) { document.body.classList.add('sorry'); throw e; }
renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false;
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => location.reload(), 800); });

const sound = new Sound(), [noiseTex, cellTex] = makeVolumes();
const state = { T: 0, target: 0, name: '', zoom: 1, zoomT: 1, meteors: 0, impacts: 0, frames: 0, fps: 0, reveal: false, moved: false, tier: touch ? 2 : 3, auto: true };

// ---------- shared drawing values ----------
const f = v => ({ value: v });
const U = {
  uCrN: f(0), uTime: f(0), uT: f(0), uSea: f(-.2), uMolten: f(1), uGreen: f(0), uAmp: f(1), uCover: f(.4), uCT: f(0), uNight: f(0), uFlash: f(0), uSpring: f(0), uSun: f(V3(0, 0, 1)), uSunL: f(V3(0, 0, 1)), uAtm: f(V3()), uFlashP: f(V3()),
  uGrassA: f(V3()), uGrassB: f(V3()), uSeaA: f(V3()), uSeaB: f(V3()), uNoise: f(noiseTex), uCell: f(cellTex), uShadowM: f(new THREE.Matrix4()), uShadow: f(null), uCr: f(Array.from({ length: 6 }, () => new THREE.Vector4())), uCrA: f(new Array(6).fill(99)),
  uCamL: f(V3()), uFade: f(1), uSteps: f(12), uPS: f(1), uPx: f(1), uDot: f(1), uTint: f(V3()), uSunVis: f(0), uRing: f(V3(1, 1, 1)),
};
const mat = (s, o = {}, defines = {}) => new THREE.ShaderMaterial({ vertexShader: s.v, fragmentShader: s.f, uniforms: U, defines, ...o });
const shadowRT = new THREE.WebGLRenderTarget(2048, 2048, { depthBuffer: true }); shadowRT.depthTexture = new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType); shadowRT.depthTexture.compareFunction = THREE.LessEqualCompare; shadowRT.depthTexture.minFilter = shadowRT.depthTexture.magFilter = THREE.LinearFilter; U.uShadow.value = shadowRT.depthTexture;
const shadowCam = new THREE.OrthographicCamera(-1.24, 1.24, 1.24, -1.24, .5, 4.6); shadowCam.layers.set(1);

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, .05, 60), planet = new THREE.Group(), space = new THREE.Group(); scene.add(planet, space);
const show = (o, order, parent = planet) => { o.frustumCulled = false; o.renderOrder = order; parent.add(o); return o; };
const add = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };

// backdrop
show(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat(S.sky, { side: THREE.BackSide, depthWrite: false })), -10, scene);
{ const n = 4200, p = [], s = []; for (let i = 0; i < n; i++) { const v = V3().randomDirection(); if (Math.random() < .35) v.addScaledVector(V3(.35, .9, .25).normalize(), -.75 * v.dot(V3(.35, .9, .25).normalize())).normalize(); const b = Math.random() ** 7, w = Math.random(); p.push(v.x, v.y, v.z); const k = .22 + b * 2.2; s.push(k * mix(1, .75, w), k * .88, k * mix(.7, 1.15, w), b ** .6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 4)); show(new THREE.Points(g, mat(S.stars, add)), -9, scene); }

// shells around the planet
const ballGeo = r => new THREE.SphereGeometry(r, 96, 64);
const cloudMesh = show(new THREE.Mesh(ballGeo(1.192), mat(S.clouds, { transparent: true, depthWrite: false })), 20);
const airMesh = show(new THREE.Mesh(ballGeo(1.45), mat(S.atmosphere, { ...add, side: THREE.BackSide })), 5);
const moonMesh = show(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat(S.moon)), 1, space), moonBase = new THREE.Group(); moonMesh.add(moonBase);
const ringMesh = show(new THREE.Mesh(new THREE.RingGeometry(1.5, 2.12, 128, 1).rotateX(-Math.PI / 2), mat(S.ring, { transparent: true, side: THREE.DoubleSide, depthWrite: false })), 21, space);

// sparks, smoke, spray
const PN = 3600, pg = new THREE.BufferGeometry(), pa = { position: 3, aV: 3, aM: 4, aC: 4 }; for (const k in pa) { const a = new THREE.BufferAttribute(new Float32Array(PN * pa[k]).fill(k === 'aM' ? -99 : 0), pa[k]); a.setUsage(THREE.DynamicDrawUsage); pg.setAttribute(k, a); } let pi = 0;
show(new THREE.Points(pg, mat(S.puffs, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })), 25);
// drag 0 = falls back down. alpha 0 = glowing
function puff(p, v, life, size, drag, r, g, b, a) { const i = pi; pi = (pi + 1) % PN; const A = pg.attributes; A.position.setXYZ(i, p.x, p.y, p.z); A.aV.setXYZ(i, v.x, v.y, v.z); A.aM.setXYZW(i, U.uTime.value, life, size, drag); A.aC.setXYZW(i, r, g, b, a); for (const k in pa) { A[k].addUpdateRange(i * pa[k], pa[k]); A[k].needsUpdate = true; } }
const rnd = (a = 1) => (Math.random() * 2 - 1) * a, jit = a => V3(rnd(a), rnd(a), rnd(a));

// ---------- swapping planets ----------
let land, woods = [], world, timed = [], solid = [], movers = {}, worldGroup;
function caster(m, s, defines) { m.layers.enable(1); m.userData.main = m.material; m.userData.depth = new THREE.ShaderMaterial({ vertexShader: s.v, fragmentShader: S.depthF, uniforms: U, defines: { ...defines, SHADE: 1 }, side: THREE.DoubleSide }); solid.push(m); }
function crowd(geo, list, defines, parent, shade = true, order = 0) {
  const g = geo.clone(), n = list.length, life = new Float32Array(n * 4), col = new Float32Array(n * 3), m = new THREE.InstancedMesh(g, mat(S.thing, { side: THREE.DoubleSide }, defines), n);
  list.forEach((e, i) => { if (e.m) m.setMatrixAt(i, e.m); life.set(e.life, i * 4); col.set(e.col || [1, 1, 1], i * 3); });
  g.setAttribute('iLife', new THREE.InstancedBufferAttribute(life, 4)); g.setAttribute('iCol', new THREE.InstancedBufferAttribute(col, 3)); show(m, order, parent); if (shade) caster(m, S.thing, defines); m.userData.from = Math.min(...list.map(e => e.life[0])); m.userData.to = Math.max(...list.map(e => e.life[1])) + .3; if (parent === worldGroup) timed.push(m); return m;
}
const alive = (birth, death, k = Math.random(), sp = 1) => [birth, death, k, sp];
function grow(name) {
  if (worldGroup) { for (const g of [worldGroup, spaceGroup]) { g.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); o.userData.depth?.dispose(); o.dispose?.(); } }); g.removeFromParent(); } }
  solid = []; timed = []; const small = touch; world = buildWorld(name, { grid: small ? 120 : 150, trees: small ? 1900 : 2900, lamps: small ? 2000 : 3000, tall: 1 }); const M = models(), W = world, L = W.L;
  worldGroup = new THREE.Group(); planet.add(worldGroup); spaceGroup = new THREE.Group(); space.add(spaceGroup);
  land = show(new THREE.Mesh(W.ground, mat(S.terrain)), 0, worldGroup); land.userData.lite = W.lite; land.userData.full = W.ground; caster(land, S.terrain);
  show(new THREE.Mesh(W.lite, mat(S.ocean, { transparent: true })), 3, worldGroup);
  const lay = { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  show(new THREE.Mesh(W.town, mat(S.town, lay)), 1, worldGroup); show(new THREE.Mesh(W.roads, mat(S.road, lay)), 2, worldGroup); show(new THREE.Points(W.lamps, mat(S.lamps, add)), 4, worldGroup);
  woods = [crowd(M.pine, L.pine, { SWAY: 1 }, worldGroup), crowd(M.oak, L.oak, { SWAY: 1 }, worldGroup), crowd(M.palm, L.palm, { SWAY: 1 }, worldGroup)];
  crowd(M.sheep, L.sheep, {}, worldGroup, false); crowd(M.house, L.house, {}, worldGroup); crowd(M.church, L.church, {}, worldGroup); crowd(M.mill, L.mill, { SPIN: 1 }, worldGroup);
  crowd(M.towerA, L.towerA, { TOWER: 1 }, worldGroup); crowd(M.towerB, L.towerB, { TOWER: 1 }, worldGroup); crowd(M.towerC, L.towerC, { TOWER: 1 }, worldGroup);
  const skin = [[.33, .42, .20], [.46, .36, .22], [.25, .38, .34], [.52, .42, .26]].map(c => c.map(x => x * .9));
  const mv = (geo, list, life, def, parent = worldGroup, sh = true, col) => ({ list, mesh: crowd(geo, list.map((e, i) => ({ life: alive(...life(e, i), e.k ?? i * .37 % 1), col: col?.(e, i) })), def, parent, sh) });
  movers = {
    herd: mv(M.dino, W.herd, (e, i) => [2.35 + (i % 7) * .07, 3.08 + (i % 5) * .05], { LEGS: 1 }, worldGroup, true, (e, i) => skin[(i >> 1) % 4]),
    whales: mv(M.whale, W.whales, () => [2.3, 99], {}), boats: mv(M.boat, W.boats, (e, i) => [3.5 + (i % 6) * .08, 5.0], {}),
    birds: mv(M.bird, W.flocks.flatMap((e, i) => Array.from({ length: 9 }, (_, j) => ({ ...e, j, k: (i * .31 + j * .13) % 1 }))), () => [2.2, 4.8], { WINGS: 1 }, worldGroup, true, () => [.93, .9, .86]),
    planes: mv(M.plane, W.planes, (e, i) => [4.5 + i * .05, 99], {}, worldGroup, false),
    sats: mv(M.sat, W.sats, (e, i) => [5.25 + i * .04, 99], { FREE: 1 }, spaceGroup, false),
    station: mv(M.station, [{ n: V3(.25, 1, .12).normalize(), a: V3(1, -.25, 0).normalize(), r: 1.74, sp: .1, ph: 2.55, k: .4 }], () => [5.35, 99], { FREE: 1 }, spaceGroup, false),
    rockets: mv(M.rocket, [0, 1, 2].map(i => ({ i, ph: i / 3, k: i / 3 })), () => [5.2, 99], { FREE: 1 }, worldGroup, false),
  };
  movers.station.list[0].b = movers.station.list[0].n.clone().cross(movers.station.list[0].a);
  // faint orbit lines
  orbitMat = new THREE.LineBasicMaterial({ color: '#8fb4ff', transparent: true, opacity: 0, depthWrite: false }); for (const s of [...W.sats, movers.station.list[0]]) { const g = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 129 }, (_, i) => s.a.clone().multiplyScalar(Math.cos(i / 64 * Math.PI) * s.r).addScaledVector(s.b, Math.sin(i / 64 * Math.PI) * s.r))); show(new THREE.Line(g, orbitMat), 6, spaceGroup); }
  moonMesh.userData = { ...W.moon, main: moonMesh.material }; moonBase.clear(); { const e = []; for (let i = 0; i < 5; i++) { const d = V3(rnd(.35), .25 + rnd(.3), .95).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d); e.push({ m: new THREE.Matrix4().compose(d.multiplyScalar(.99), q, V3(.075, .075, .075)), life: alive(5.3 + i * .08, 99) }); } crowd(M.base, e, { FREE: 1 }, moonBase, false); }
  ringMesh.visible = !!W.ring; if (W.ring) U.uRing.value.set(...W.ring);
  U.uGrassA.value.set(...W.pal.grassA); U.uGrassB.value.set(...W.pal.grassB); U.uSeaA.value.set(...W.pal.seaA); U.uSeaB.value.set(...W.pal.seaB);
  U.uCr.value.forEach(c => c.set(0, 0, 0, 0)); U.uCrA.value.fill(99); meteors.length = 0;
  spin.setFromUnitVectors(W.best, V3(.12, .16, 1).normalize()); vel.set(0, 0); if (hdr) thin(); state.name = name; state.signature = W.signature;
}
let spaceGroup, orbitMat; const spin = new THREE.Quaternion(), vel = new THREE.Vector2(), meteors = [], AXIS = V3(-.28, 1, .12).normalize();
space.quaternion.setFromUnitVectors(V3(0, 1, 0), AXIS);

let birth = { t: 1, next: null };
function rename(n) { n = n.trim().replace(/\s+/g, ' '); if (!n || n === state.name) return; birth = { t: 0, next: n }; }

// ---------- meteors ----------
const M4 = new THREE.Matrix4(), ray = new THREE.Raycaster();
function hitPoint(x, y) {
  const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), camera); const p = V3(); const s = new THREE.Sphere(V3(), 1.02); return ray.ray.intersectSphere(s, p) ? planet.worldToLocal(p).normalize() : null;
}
function meteor(d, size = 1) { const eye = planet.worldToLocal(camera.position.clone()).normalize(), side = planet.worldToLocal(V3(-.8, 1.1, .35)).normalize(); const from = d.clone().multiplyScalar(1.1).addScaledVector(eye, .55).addScaledVector(side, 1.35); meteors.push({ d: d.clone(), from, t: 0, len: size < 1 ? .9 : .72, size }); if (size === 1) { state.meteors++; sound.whoosh(.72); } }
let shake = 0;
function impact(m) {
  const { d, size } = m, h = world.hAt(d) * U.uAmp.value, sea = U.uSea.value, wet = h < sea, p = d.clone().multiplyScalar(1 + Math.max(h, sea) + .004), lava = U.uMolten.value > .5;
  if (size === 1) {
    state.impacts++; let k = 0; U.uCrA.value.forEach((a, i) => { if (a > U.uCrA.value[k]) k = i; }); U.uCr.value[k].set(d.x, d.y, d.z, mix(.105, .13, Math.random())); U.uCrA.value[k] = 0; if (!calm) shake = 1; sound.boom(wet); navigator.vibrate?.(60);
  }
  U.uFlash.value = Math.max(U.uFlash.value, size * size); U.uFlashP.value.copy(planet.localToWorld(d.clone().multiplyScalar(1.09)));
  const n = Math.round(130 * size), t1 = V3(0, 1, .01).cross(d).normalize(), t2 = d.clone().cross(t1);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, o = .10 + Math.random() * .30, v = d.clone().multiplyScalar(.16 + Math.random() * .52).addScaledVector(t1, Math.cos(a) * o).addScaledVector(t2, Math.sin(a) * o).multiplyScalar(Math.sqrt(size));
    if (wet && i % 3) puff(p, v.multiplyScalar(.85), .9 + Math.random() * .8, .02 + Math.random() * .03, 0, .75, .9, 1, .8);
    else if (i % 2 || lava) puff(p, v, .8 + Math.random() * .9, .010 + Math.random() * .02, 0, 6, 1.9 + Math.random(), .35, 0);
    else puff(p, v.multiplyScalar(.9), 1 + Math.random(), .010 + Math.random() * .016, 0, .12, .09, .08, 1);
  }
  p.addScaledVector(d, .05 * size); puff(p, V3(), .38, .95 * size, 1, 10, 7, 4, 0); puff(p, V3(), .9, .5 * size, 1, 5, 1.6, .4, 0);
  // the fireball: hot in the middle, rising, then cooling to dark smoke
  if (size === 1) for (let i = 0; i < 80; i++) { const u = Math.random(), v = d.clone().multiplyScalar(.12 + u * .8).add(jit(.10 + .16 * (1 - u))); puff(p.clone().add(jit(.035)), v, .8 + Math.random() * 1.1, .11 + Math.random() * .10, 2.0, 2.3, .62 + Math.random() * .4, .07, 0); }
  if (size === 1) for (let i = 0; i < 62; i++) { const a = Math.random() * 6.283, up = i < 34, o = up ? .07 : .46, v = d.clone().multiplyScalar(up ? .25 + Math.random() * .75 : .05).addScaledVector(t1, Math.cos(a) * o).addScaledVector(t2, Math.sin(a) * o), g = wet ? .8 : up ? .10 + Math.random() * .10 : .34 + Math.random() * .16; puff(p.clone().add(jit(.02)), v, 1.6 + Math.random() * 1.6, .07 + Math.random() * .06, 2.4, g * (up && !wet ? 1.5 : 1), g * (wet ? 1.04 : .88), g * (wet ? 1.1 : .78), .55); }
}

// ---------- making everything move ----------
const X = V3(), Y = V3(), Z = V3(), Pq = V3();
function place(mesh, i, p, fwd, up, s) { X.copy(fwd).addScaledVector(up, -fwd.dot(up)).normalize(); Y.copy(up); Z.crossVectors(X, Y); M4.makeBasis(X.multiplyScalar(s), Y.clone().multiplyScalar(s), Z.multiplyScalar(s)); M4.setPosition(p); mesh.setMatrixAt(i, M4); }
const circle = (e, a, out) => out.copy(e.d).addScaledVector(e.a, e.r * Math.cos(a)).addScaledVector(e.b, e.r * Math.sin(a)).normalize();
const F = V3(), Q = V3();
function animate(t, dt, T) {
  for (const m of timed) m.visible = T > m.userData.from && T < m.userData.to;
  const mv = movers, on = (m, a, b) => (m.mesh.visible = T > a && T < b);
  if (on(mv.herd, 2.3, 3.6)) { mv.herd.list.forEach((e, i) => { const a = e.ph + e.dir * t * .028 / e.r * (e.s < .03 ? .92 : 1) * .55; circle(e, a, Pq); circle(e, a + e.dir * .05, Q); F.copy(Q).sub(Pq); const h = world.hAt(Pq), up = Pq.clone(); place(mv.herd.mesh, i, Pq.multiplyScalar(1 + h - .001), F, up, e.s); }); mv.herd.mesh.instanceMatrix.needsUpdate = true; }
  if (on(mv.whales, 2.2, 9)) { mv.whales.list.forEach((e, i) => { const c = (t * .16 + e.k * 9) % 1, j = Math.sin(clamp(c / .32) * Math.PI), a = e.ph + e.dir * t * .10; circle(e, a, Pq); circle(e, a + e.dir * .05, Q); F.copy(Q).sub(Pq).normalize(); const up = Pq.clone(), tilt = Math.cos(clamp(c / .32) * Math.PI) * 1.0; F.addScaledVector(up, tilt).normalize(); const u2 = up.clone().addScaledVector(F, -up.dot(F)).normalize(); place(mv.whales.mesh, i, Pq.multiplyScalar(1 + U.uSea.value - .045 + j * .085), F, u2, .042); if (j > .05 && j < .45 && Math.random() < dt * 40) puff(up.clone().multiplyScalar(1 + U.uSea.value + .004), up.clone().multiplyScalar(.12).add(jit(.07)), .7, .018, 0, .8, .92, 1, .7); }); mv.whales.mesh.instanceMatrix.needsUpdate = true; }
  if (on(mv.boats, 3.4, 5.3)) { mv.boats.list.forEach((e, i) => { const a = e.ph + e.dir * t * .012 / e.r; circle(e, a, Pq); circle(e, a + e.dir * .05, Q); F.copy(Q).sub(Pq).normalize(); const up = Pq.clone(); F.addScaledVector(up, Math.sin(t * 1.3 + i) * .06); up.addScaledVector(e.a, Math.sin(t * .9 + i * 2) * .07).normalize(); place(mv.boats.mesh, i, Pq.multiplyScalar(1.001 + U.uSea.value), F, up, .040); }); mv.boats.mesh.instanceMatrix.needsUpdate = true; }
  const orb = (e, a, r, out) => out.copy(e.a).multiplyScalar(Math.cos(a) * r).addScaledVector(e.b, Math.sin(a) * r);
  if (on(mv.birds, 2.1, 5.1)) { mv.birds.list.forEach((e, i) => { const k = Math.ceil(e.j / 2), sd = e.j % 2 ? 1 : -1, a = e.ph + t * e.sp * .7 - Math.sign(e.sp) * k * .026; orb(e, a, 1, Pq); orb(e, a + Math.sign(e.sp) * .05, 1, Q); F.copy(Q).sub(Pq); Pq.addScaledVector(e.n, sd * k * .021 + Math.sin(t * .3 + e.k) * .01).normalize(); const up = Pq.clone(); place(mv.birds.mesh, i, Pq.multiplyScalar(1.088 + Math.sin(t * .8 + e.j) * .003), F, up, .019); }); mv.birds.mesh.instanceMatrix.needsUpdate = true; }
  const fly = (m, s, spinY) => { m.list.forEach((e, i) => { const a = e.ph + t * e.sp; orb(e, a, e.r, Pq); orb(e, a + Math.sign(e.sp) * .05, e.r, Q); F.copy(Q).sub(Pq); const up = Pq.clone().normalize(); if (spinY) { const c = Math.cos(t * spinY), n = Math.sin(t * spinY); F.normalize(); const z = V3().crossVectors(F, up); F.multiplyScalar(c).addScaledVector(z, n); up.addScaledVector(V3(.5, .3, .2), .7).normalize(); } place(m.mesh, i, Pq, F, up, s); }); m.mesh.instanceMatrix.needsUpdate = true; };
  if (on(mv.planes, 4.4, 9)) fly(mv.planes, .026); if (on(mv.sats, 5.2, 9)) fly(mv.sats, .062); if (on(mv.station, 5.2, 9)) fly(mv.station, .135, .25);
  if (on(mv.rockets, 5.2, 9)) {
    mv.rockets.list.forEach((e, i) => {
      const c = (t / 11 + e.ph), k = Math.floor(c), u = (c - k) * 11, s = world.sites[(k * 5 + i * 7) % Math.min(8, world.sites.length)], up = s.d, x = Math.max(0, u - 1.6), alt = .012 * x * x + .010 * x * x * x * .55, turn = smooth(1.5, 7, x) * .75;
      F.copy(s.a); const pad = Q.copy(s.d).addScaledVector(s.b, s.R * .82).normalize().clone(); const g = world.hAt(pad), dir = pad.clone().addScaledVector(F, turn).normalize(); Pq.copy(pad).multiplyScalar(1 + Math.max(g, .0) + .012 + alt * .8).addScaledVector(F, alt * turn * .7); const sc = .088 * smooth(0, .5, u) * (1 - smooth(5.6, 6.8, u));
      place(mv.rockets.mesh, i, Pq, F.clone().addScaledVector(dir, -F.dot(dir)), dir, sc + 1e-5);
      if (u > 1.1 && u < 6.0 && T > 5.35) { const tail = Pq.clone().addScaledVector(dir, -.007), n = Math.min(4, Math.ceil(dt * 90)); for (let q = 0; q < n; q++) { const b = tail.clone().addScaledVector(dir, -Math.random() * .012); puff(b, dir.clone().multiplyScalar(-.12).add(jit(.015)), .24, .075, 2, 8, 3.6, 1, 0); if (Pq.length() < 1.5) puff(b, dir.clone().multiplyScalar(-.05).add(jit(.03)), 1.8 + Math.random() * 2, .036, 3, .95, .93, .92, .55); } }
    }); mv.rockets.mesh.instanceMatrix.needsUpdate = true;
  }
  // ambience
  const rate = r => Math.random() < dt * r;
  if (U.uMolten.value > .45) { if (rate(9)) { const d = V3().randomDirection(), p = d.clone().multiplyScalar(1.0); const s = .7 + Math.random() * .7; for (let i = 0; i < 12; i++) puff(p, d.clone().multiplyScalar((.16 + Math.random() * .2) * s).add(jit(.07)), .7 + Math.random() * .7, .009 + Math.random() * .012, 0, 5, 1.4, .2, 0); } if (rate(.55) && meteors.length < 3) meteor(V3(rnd(.9), rnd(.9), .8).normalize().applyQuaternion(planet.quaternion.clone().invert()), .5); }
  const steam = smooth(.3, .6, T) * (1 - smooth(.95, 1.3, T)); if (steam > .05) for (let i = 0; i < 2; i++) if (rate(50 * steam)) { const d = V3().randomDirection(); puff(d.clone().multiplyScalar(1.02), d.clone().multiplyScalar(.09).add(jit(.03)), 2.2, .11, .8, .62, .62, .64, .26); }
  if (T > 3.75 && T < 4.6) for (let i = 0; i < 2; i++) if (rate(45)) { const p = world.smokeAt[(Math.random() * world.smokeAt.length) | 0]; if (p) puff(p, p.clone().normalize().multiplyScalar(.028).add(jit(.006)), 2.4, .014, .5, .85, .84, .84, .5); }
  // meteors in flight
  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i], o = Math.min(1, m.t / m.len); m.t += dt; const u = Math.min(1, m.t / m.len), e = x => x * x * .55 + x * .45, end = m.d.clone().multiplyScalar(1.01), n = Math.max(3, Math.round((e(u) - e(o)) * 90)); for (let q = 0; q < n; q++) { const w = mix(e(o), e(u), q / n), p = m.from.clone().lerp(end, w), s = m.size; puff(p, jit(.02), .16, .15 * s, 3, 6, 3.6, 1.6, 0); puff(p.clone().add(jit(.012 * s)), jit(.035), .4 + Math.random() * .35, .065 * s, 3, 4.5, 1.15, .2, 0); if (s === 1 && q % 2) puff(p.clone().add(jit(.012)), jit(.02), 1 + Math.random() * .6, .036, 2, .2, .17, .16, .4); }
    if (u >= 1) { meteors.splice(i, 1); impact(m); }
  }
}

// ---------- light, sea and air along the timeline ----------
const SUN = [[-.62, .5, .62], [-.72, .42, .56], [-.58, .5, .66], [-.52, .52, .68], [-.80, .30, .50], [-.31, .13, -.92], [.80, .34, .22]];
const AIR = [[1, .27, .07], [.42, .60, .82], [.28, .58, 1], [.28, .60, 1], [.40, .62, .95], [.16, .34, .95], [.24, .52, 1]];
const COVER = [.28, .45, .35, .33, .31, .25, .30], EXPO = [1.0, 1.02, 1.0, 1.0, 1.05, 1.18, 1.08];
function setTime(T) {
  U.uT.value = T; U.uMolten.value = 1 - smooth(.12, .78, T); U.uAmp.value = mix(.5, 1, smooth(.1, .9, T)); U.uGreen.value = smooth(1.3, 2.05, T);
  const e = world ? world.early : .03; U.uSea.value = T < 1 ? mix(-.13, e, smooth(.42, 1, T)) : mix(e, 0, smooth(1.12, 1.9, T));
  U.uNight.value = smooth(4.25, 4.75, T); U.uCover.value = along(T, COVER); U.uAtm.value.set(...along(T, AIR)); U.uSun.value.set(...along(T, SUN)).normalize(); U.uTint.value.copy(U.uAtm.value); U.uSunVis.value = smooth(4.3, 4.9, T); 
}

// ---------- screen ----------
const thin = () => { const q = TIERS[state.tier]; for (const m of woods) m.count = Math.ceil(m.instanceMatrix.count * q.tr); if (land) { land.userData.full = state.tier ? world.ground : world.lite; land.geometry = land.userData.full; } };
let W = 1, H = 1, hdr, mips = [], quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
const pass = (s, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: s.v, fragmentShader: s.f, uniforms: u, depthTest: false, depthWrite: false, ...o });
const mDown = pass(S.down, { uTex: f(null), uPix: f(new THREE.Vector2()), uFirst: f(0) }), mUp = pass(S.upsample, { uTex: f(null), uPix: f(new THREE.Vector2()), uK: f(1) }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true }), mFinal = pass(S.final, { uTex: f(null), uBloom: f(null), uTime: U.uTime, uExp: f(1), uFadeIn: f(0), uWhite: f(0), uAsp: f(1) });
const TIERS = [{ pr: .75, st: 5, sh: 4, ms: 0, tr: .3 }, { pr: 1, st: 7, sh: 2, ms: 0, tr: .55 }, { pr: 1.5, st: 9, sh: 1, ms: 4, tr: 1 }, { pr: 2, st: 12, sh: 1, ms: 4, tr: 1 }];
function resize() {
  W = innerWidth; H = innerHeight; const q = TIERS[state.tier]; let pr = Math.min(devicePixelRatio || 1, q.pr); pr = Math.min(pr, Math.sqrt(3.6e6 / (W * H))); renderer.setPixelRatio(pr); renderer.setSize(W, H, false); const w = Math.max(2, Math.round(W * pr)), h = Math.max(2, Math.round(H * pr));
  hdr?.dispose(); mips.forEach(m => m.dispose()); hdr = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: q.ms, depthBuffer: true }); mips = []; for (let i = 1, a = w, b = h; i <= 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); mips.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false })); }
  U.uSteps.value = q.st; camera.aspect = W / H; U.uPx.value = h / 2 / Math.tan(camera.fov * Math.PI / 360); thin(); state.pr = pr; U.uDot.value = Math.max(1, pr);
}
function draw(m, to) { quad.material = m; renderer.setRenderTarget(to); renderer.render(qs, qc); }
let shiftX = 0, shiftY = 0;
function look(dt) {
  state.zoom += (state.zoomT - state.zoom) * (1 - Math.exp(-dt * 9)); const wide = W / H, t = Math.tan(camera.fov * Math.PI / 360), base = 1 / (t * Math.min(.66, wide * .86)), z = state.zoom, d = 1.0 + (base - 1.0) / z, k = smooth(1.15, 2.6, z) * .82;
  const open = $('reveal').classList.contains('on') ? 1 : 0, big = W > 820, e = 1 - Math.exp(-dt * 3); shiftX += ((big ? open * -.17 : 0) - shiftX) * e; shiftY += ((big ? .115 : .075 + open * .06) * (1 - k * .8) - shiftY) * (state.frames < 3 ? 1 : e);
  camera.position.set(0, k * .75, Math.max(d, 1.42 + k * .1)); const s = shake * shake * .018; camera.position.x += Math.sin(U.uTime.value * 71) * s; camera.position.y += Math.cos(U.uTime.value * 83) * s; shake = Math.max(0, shake - dt * 1.7);
  camera.lookAt(0, k * .80, 0); camera.setViewOffset(W, H, shiftX * W, shiftY * H, W, H); camera.updateMatrixWorld(); U.uFade.value = 1 - smooth(1.7, 2.9, z) * .75;
}
let last = performance.now(), slow = [], warm = 0, gone = false, intro = 0, sat = 0; const clock = [];
document.addEventListener('visibilitychange', () => { last = performance.now(); warm = 0; slow = []; if (document.hidden) sound.ctx?.suspend(); else if (sound.ctx) sound.ctx.resume(); });
function frame(now) {
  requestAnimationFrame(frame); const real = now - last; last = now; const dt = Math.min(.1, Math.max(.001, real / 1000)); state.frames++; clock.push(now); while (clock.length > 60) clock.shift(); state.fps = clock.length > 1 ? 1000 * (clock.length - 1) / (now - clock[0]) : 0;
  // slower machine? draw fewer dots, keep the motion smooth
  if (state.auto && ++warm > 20) { slow.push(real); if (slow.length >= (real > 70 ? 10 : 40)) { slow.sort((a, b) => a - b); if (slow[slow.length >> 1] > 25 && state.tier > 0) { state.tier--; resize(); } slow = []; warm = 5; } }
  U.uTime.value += dt; const t = U.uTime.value, prev = state.T; state.T += (state.target - state.T) * (1 - Math.exp(-dt * (dragging ? 11 : 4.2))); if (Math.abs(state.target - state.T) < .0008) state.T = state.target; const T = state.T;
  if (Math.round(prev) !== Math.round(T)) sound.tick();
  // new planet: shrink, swap, spring back
  let ps = 1, white = 0; if (birth.t < 1) { const was = birth.t; birth.t += dt / 1.7; if (was < .28 && birth.t >= .28) { grow(birth.next); birth.t = .28; sound.born(); } const b = birth.t; if (b < .28) ps = Math.max(.02, 1 - smooth(0, .28, b)); else { const x = clamp((b - .28) / .72); ps = Math.max(.02, 1 - Math.exp(-x * 6.5) * Math.cos(x * 10)); } }
  intro = Math.min(1, intro + dt / 1.3); setTime(T);
  for (let i = 0; i < 6; i++) U.uCrA.value[i] += dt + Math.abs(T - prev) * 7; U.uCrN.value = U.uCr.value.filter((c, i) => c.w > 0 && U.uCrA.value[i] < 28).length; U.uFlash.value *= Math.exp(-dt * 2.3); U.uCT.value += dt * .012;
  // spin
  if (!holding) { spin.premultiply(new THREE.Quaternion().setFromAxisAngle(AXIS, dt * (calm ? .015 : .045))); if (vel.lengthSq() > 1e-7) turn(vel.x * dt, vel.y * dt); vel.multiplyScalar(Math.exp(-dt * 2.6)); }
  planet.quaternion.copy(spin.normalize()); planet.scale.setScalar(ps); space.scale.setScalar(ps); U.uPS.value = ps; look(dt); planet.updateMatrixWorld(true);
  U.uSunL.value.copy(U.uSun.value).applyQuaternion(planet.quaternion.clone().invert()); U.uCamL.value.copy(camera.position).divideScalar(ps).applyQuaternion(planet.quaternion.clone().invert());
  { const m = moonMesh.userData, a = m.ph + t * .035; moonMesh.position.set(Math.cos(a) * m.d, .25 + Math.sin(a) * 1.35, Math.sin(a) * m.d * .8); moonMesh.scale.setScalar(Math.max(.001, m.r * smooth(.15, .7, T))); moonMesh.lookAt(0, 0, 0); }
  animate(t, dt, T); orbitMat.opacity = .11 * smooth(5.3, 5.8, T); cloudMesh.visible = ps > .1; sound.update(T); ui(T, dt); renderer.info.reset();
  // shadows
  if (state.frames % TIERS[state.tier].sh === 0 || birth.t < 1) { shadowCam.position.copy(U.uSun.value).multiplyScalar(2.5); shadowCam.up.set(0, 1, .01); shadowCam.lookAt(0, 0, 0); shadowCam.updateMatrixWorld(); for (const m of solid) { m.material = m.userData.depth; if (m.userData.lite) m.geometry = m.userData.lite; } const hide = [cloudMesh, airMesh]; hide.forEach(h => h.userData.v = h.visible); renderer.setRenderTarget(shadowRT); renderer.clear(); renderer.render(scene, shadowCam); for (const m of solid) { m.material = m.userData.main; if (m.userData.full) m.geometry = m.userData.full; } U.uShadowM.value.multiplyMatrices(shadowCam.projectionMatrix, shadowCam.matrixWorldInverse).multiply(planet.matrixWorld); }
  renderer.setRenderTarget(hdr); renderer.clear(); renderer.render(scene, camera);
  // glow around bright things
  let src = hdr; mips.forEach((m, i) => { mDown.uniforms.uTex.value = src.texture; mDown.uniforms.uPix.value.set(1 / src.width, 1 / src.height); mDown.uniforms.uFirst.value = i ? 0 : 1; draw(mDown, m); src = m; });
  for (let i = mips.length - 1; i > 0; i--) { mUp.uniforms.uTex.value = mips[i].texture; mUp.uniforms.uPix.value.set(1 / mips[i].width, 1 / mips[i].height); mUp.uniforms.uK.value = .82; draw(mUp, mips[i - 1]); }
  const u = mFinal.uniforms; u.uTex.value = hdr.texture; u.uBloom.value = mips[0].texture; u.uExp.value = along(T, EXPO); u.uFadeIn.value = smooth(0, 1, intro); u.uWhite.value = Math.min(.35, U.uFlash.value * U.uFlash.value * .3) + white; u.uAsp.value = W / H; draw(mFinal, null);
  state.calls = renderer.info.render.calls; state.tris = renderer.info.render.triangles;
}

// ---------- touching the planet ----------
let holding = false, dragging = false; const ptr = new Map(); let pinch = 0, down = null;
function turn(dx, dy) { spin.premultiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), dx)); spin.premultiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), dy)); }
const zoomTo = z => { state.zoomT = clamp(z, .72, 4); };
const wake = () => { sound.start(); state.sound = true; };
for (const e of ['pointerdown', 'pointerup', 'keydown', 'touchend']) addEventListener(e, wake, { passive: true });
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if ($('name') === document.activeElement) $('name').blur(); if (ptr.size === 1) { down = { x: e.clientX, y: e.clientY, t: performance.now(), far: false }; holding = true; vel.set(0, 0); } else { down = null; const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
canvas.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoomTo(state.zoomT * d / pinch); pinch = d; return; }
  if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.far = true; if (down && !down.far) return;
  const k = 2.1 / Math.min(W, H) / Math.max(1, state.zoom * .85); turn(dx * k, dy * k); const n = performance.now(), el = Math.max(8, n - (p.t || n - 16)); p.t = n; vel.lerp(new THREE.Vector2(dx * k / el * 1000, dy * k / el * 1000).clampLength(0, 6), .45);
});
const lift = e => { if (!ptr.delete(e.pointerId)) return; if (down && !down.far && e.type === 'pointerup' && performance.now() - down.t < 600) { const d = hitPoint(e.clientX, e.clientY); if (d && birth.t >= 1) meteor(d); } if (!ptr.size) holding = false; pinch = 0; down = null; };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('wheel', e => { e.preventDefault(); zoomTo(state.zoomT * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0014))); }, { passive: false });
for (const e of ['gesturestart', 'gesturechange', 'contextmenu']) document.addEventListener(e, x => x.preventDefault());

// ---------- the time slider ----------
const bar = $('bar'), range = $('time');
const goTo = T => { state.target = clamp(T, 0, 6); range.value = state.target; if (state.target > .12) { state.moved = true; document.body.classList.add('moved'); } };
const fromX = x => { const r = bar.getBoundingClientRect(), p = 34; return clamp((x - r.left - p) / (r.width - p * 2)) * 6; };
bar.addEventListener('pointerdown', e => { bar.setPointerCapture(e.pointerId); const x = fromX(e.clientX); dragging = { off: Math.abs(x - state.target) < .55 ? state.target - x : 0 }; bar.classList.add('held'); goTo(x + dragging.off); range.focus({ preventScroll: true }); e.preventDefault(); });
bar.addEventListener('pointermove', e => { if (dragging) goTo(fromX(e.clientX) + dragging.off); });
for (const n of ['pointerup', 'pointercancel']) bar.addEventListener(n, () => { dragging = false; bar.classList.remove('held'); });
range.addEventListener('input', () => goTo(+range.value));
range.addEventListener('keydown', e => { const k = { ArrowRight: .25, ArrowUp: .25, ArrowLeft: -.25, ArrowDown: -.25, PageUp: 1, PageDown: -1 }[e.key]; if (k) { e.preventDefault(); goTo(Math.round((state.target + k) * 4) / 4); } });

// ---------- words on screen ----------
const YEARS = [4e9, 3e9, 4.5e8, 1.5e8, 5000, 1];
function when(T) {
  if (T > 5.45) return 'Tomorrow'; if (T > 4.8) return 'Today'; const i = Math.min(4, Math.floor(T)), y = Math.exp(mix(Math.log(YEARS[i]), Math.log(YEARS[i + 1]), i === 3 ? (T - i) ** 2.2 : T - i));
  const r = x => { const k = 10 ** (Math.floor(Math.log10(x)) - 1); return Math.round(x / k) * k; };
  return y >= 995e6 ? (r(y) / 1e9).toFixed(1).replace('.0', '') + ' billion years ago' : y >= 995e3 ? Math.round(r(y) / 1e6) + ' million years ago' : Math.round(r(y)).toLocaleString('en-US') + ' years ago';
}
const eraAt = T => Math.min(6, Math.floor(T + .3)); // a title appears once its era is mostly there
let eraShown = -1, whenShown = '', rest = 0, closed = false;
function ui(T, dt) {
  const i = eraAt(T); if (i !== eraShown) { eraShown = i; $('era').textContent = ERAS[i]; $('era').getAnimations?.().forEach(a => a.cancel()); if (!calm) $('era').animate?.([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); [...$('stops').children].forEach((s, k) => s.classList.toggle('on', k === i)); }
  const w = when(T); if (w !== whenShown) { whenShown = w; $('when').textContent = w; range.setAttribute('aria-valuetext', ERAS[i] + ', ' + w); } bar.style.setProperty('--p', state.T / 6);
  rest = T > 5.93 ? rest + dt : 0; if (T < 4) closed = false; const on = T > 5.6 && (state.reveal || rest > 1.5) && !closed; if (on && !state.reveal && state.zoomT > 1) state.zoomT = 1; if (on !== state.reveal) { state.reveal = on; $('reveal').classList.toggle('on', on); $('reveal').inert = !on; document.body.classList.toggle('revealing', on); }
}
const fit = () => { $('size').textContent = $('name').value || ' '; $('name').style.width = Math.ceil($('size').getBoundingClientRect().width) + 6 + 'px'; };
let typing; $('name').addEventListener('input', () => { fit(); clearTimeout(typing); typing = setTimeout(() => rename($('name').value), 700); }); $('name').addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(typing); rename($('name').value); $('name').blur(); } }); $('name').addEventListener('focus', () => $('name').select()); $('name').addEventListener('blur', () => { if (!$('name').value.trim()) { $('name').value = birth.t < 1 ? birth.next : state.name; fit(); } }); $('title').addEventListener('submit', e => e.preventDefault());
$('mute').addEventListener('click', () => { const m = !sound.muted; sound.mute(m); $('mute').setAttribute('aria-pressed', m); $('mute').setAttribute('aria-label', m ? 'Turn sound on' : 'Turn sound off'); });
$('ask').addEventListener('click', () => $('request').showModal()); $('back').addEventListener('click', () => { closed = true; }); $('close').addEventListener('click', () => $('request').close()); $('request').addEventListener('click', e => { if (e.target === $('request')) $('request').close(); });

addEventListener('resize', resize); fit(); grow($('name').value.trim()); goTo(0); resize(); setTime(0); requestAnimationFrame(frame);
// for the automated checks
window.pocketPlanet = { state, sound, get spin() { return spin.toArray(); }, get craters() { return U.uCrA.value.filter(a => a < 15).length; }, quality(t) { state.auto = false; state.tier = t; resize(); }, jump(T) { goTo(T); state.T = state.target; }, get era() { return ERAS[eraAt(state.T)]; } };
