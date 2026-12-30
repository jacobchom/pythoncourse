// ---------------------------------------------------------------- carried prey: hung from the talons by where they really grip, every joint a weighted spring (Ultra only)
const GRIP = { s: {}, m: null, top: 0, dip: 0, dv: 0, lv: new THREE.Vector3(), a: new THREE.Vector3(), sw: 0, sr: 0, rope: null, wet: 0, drip: 0, act: 0, tuck: 0, on: false };
const GRIP_AT = { rabbit: { z: -0.01, vt: 26, rp: 0.4 }, fox: { z: 0.06, vt: 34, rp: 0.35 }, mouse: { z: -0.005, vt: 15, rp: 0.7 }, bird: { z: 0.0, vt: 15, rp: 0.7 }, duck: { z: 0.0, vt: 22, rp: 0.55 }, fish: { z: 0.03, vt: 34, rp: 0.22 }, snake: { z: -0.05, vt: 17, rp: 0 } };
const _tg1 = new THREE.Vector3(), _tg2 = new THREE.Vector3(), _tg3 = new THREE.Vector3(), _tgd = new THREE.Vector3(), _tgq = new THREE.Quaternion(), _tgq2 = new THREE.Quaternion(), _tge = new THREE.Euler(), _tgm = new THREE.Matrix4(), BACKZ = new THREE.Vector3(0, 0, -1);
function gspr(k, to, w, z, dt, kick = 0) { const s = GRIP.s[k] || (GRIP.s[k] = { a: to * 0.3, v: 0 }); s.v += (w * w * (to - s.a) - 2 * z * w * s.v + kick) * dt; s.v = clamp(s.v, -30, 30); s.a += s.v * dt; return s.a; }
// the skin height above the grip, read off the animal's own shape so the toes close on it and never sink through
function gripTop(m, z) { const P = m.g.userData.cr?.body.geometry.attributes.position; if (!P) return 0.1; let y = -9; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < 0.025 && Math.abs(P.getZ(i) - z) < 0.035) y = Math.max(y, P.getY(i)); return y < -8 ? 0.1 : y; }
// a carried animal bends over the grip: its back droops ahead of and behind the talons, and a fish flexes side to side
const BEND_U = { uBend: { value: new THREE.Vector4() }, uBendY: { value: 0 } };
const bendPatch = base => sh => { base.onBeforeCompile(sh); Object.assign(sh.uniforms, BEND_U);
  sh.vertexShader = `uniform vec4 uBend; uniform float uBendY; float bAng(float z){ float d = z - uBend.w; return clamp(d * (d > 0. ? uBend.x : uBend.y), -1.45, 1.45); }
    vec3 bendP(vec3 p){ float d = p.z - uBend.w, k = max(d > 0. ? uBend.x : uBend.y, .001), a = bAng(p.z), h = p.y - uBend.z, r = d - a / k; p.y = uBend.z - (1. - cos(a)) / k + h * cos(a) - abs(r) * sin(abs(a)); p.z = uBend.w + sin(a) / k + h * sin(a) + r * cos(a);
      if (uBendY != 0.) { float b = clamp(d * uBendY, -1.2, 1.2); p.x = (1. - cos(b)) / uBendY + p.x * cos(b); p.z = uBend.w + sin(b) / uBendY - p.x * sin(b) * .5; } return p; }
    ` + sh.vertexShader.replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
    { float a = bAng(position.z), c = cos(a), q = sin(a); objectNormal.yz = vec2(objectNormal.y * c - objectNormal.z * q, objectNormal.y * q + objectNormal.z * c); }`).replace('#include <skinning_vertex>', `#include <skinning_vertex>
    transformed = bendP(transformed);`); };
let bendM = null; function bendMats() { if (!bendM) bendM = [coatMat, shellMat].map((m, i) => { const c = m.clone(); c.onBeforeCompile = bendPatch(m); c.customProgramCacheKey = () => 'carry' + i; return c; }); return bendM; }
function gripOff() { if (!GRIP.on) return; GRIP.on = false; GRIP.m = null; GRIP.rope = null; for (const l of birdMesh.legRigs) { l.hip.rotation.z = 0; for (const o of l.toes) o.rotation.set(0, o.userData.base, 0); } }
function gripPose(dt) {
  { const S = GRIP; S.dv += (-62 * S.dip - 6.5 * S.dv) * dt; S.dip += S.dv * dt; } // the drop as the weight comes on, and the recovery
  const c = hunt.carry, m = CAR.m; if (!c || !m || kc.active) { gripOff(); GRIP.lv.copy(bird.vel); return; }
  const T = CAR.type, A = GRIP_AT[T] || GRIP_AT.rabbit, G = GRIP; if (G.m !== m) { G.m = m; G.on = true; G.s = {}; G.rope = null; G.top = gripTop(m, A.z); G.dv -= 1.5 * Math.min(1, CAR.load + 0.15); G.wet = T === 'fish' ? 14 : T === 'duck' ? 5 : 0; G.lv.copy(bird.vel); G.a.set(0, 0, 0); G.tuck = 0; if (T === 'fish') ALV.dunk = 0.3; }
  // where the toes are, in the bird's own frame
  const body = birdMesh.body, L = birdMesh.legRigs; body.updateWorldMatrix(true, false); L[0].foot.getWorldPosition(_tg1); L[1].foot.getWorldPosition(_tg2); _tg1.add(_tg2).multiplyScalar(0.5); body.worldToLocal(_tg1); _tg1.y -= 0.008;
  // what "down" is for something hanging here: gravity, the pull of turning and braking, each wingbeat, and the wind of flying
  _tg2.copy(bird.vel).sub(G.lv).divideScalar(Math.max(dt, 0.004)); G.lv.copy(bird.vel); _tg2.clampLength(0, 30); G.a.lerp(_tg2, 1 - Math.exp(-14 * dt)); const land = bird.state === 'landed', V = land ? 0 : bird.airspeed;
  _tgd.set(0, -9.81, 0).sub(G.a); _tgd.y += Math.sin(bird.flapPhase) * 3.2 * bird.wAmp; body.getWorldQuaternion(_tgq).invert(); _tg3.copy(bird.vel).setLength(Math.min(V * V / (A.vt * A.vt), 2.6) * -9.81 || 0.0001); _tgd.add(_tg3).applyQuaternion(_tgq).normalize();
  { const c = m.g.userData.cr; if (c && c.sk) { const B = bendMats(); c.body.material = B[0]; B[0].roughness = T === 'fish' ? 0.32 : 0.86; if (c.shell) c.shell.material = B[1]; } }
  const vig = clamp((CAR.live - CAR.t) / 0.7, 0, 1), limp = 1 - vig, t = CAR.t, act = G.act = vig * (1 - 0.6 * clamp(t / CAR.live, 0, 1)) * smooth(-0.15, 0.45, Math.sin(t * 4.1 + 1) + 0.5 * Math.sin(t * 9.7)); // bursts, each weaker than the last
  const kick = f => Math.sin(t * f) * act, g = m.g, b = m.b || {}, s = g.scale.x, gnd = CAR.gnd || 0;
  const hangP = Math.atan2(-_tgd.z, -_tgd.y), hangR = Math.atan2(_tgd.x, -_tgd.y);
  const rp = gspr('rp', (hangP * A.rp + (m.wings ? 0.38 * limp : 0)) * (1 - gnd), 7, 0.22, dt, kick(17) * 26), rr = gspr('rr', hangR * 0.6 * (1 - gnd) + 1.3 * gnd * limp, 7.5, 0.2, dt, kick(23) * 30), ry = gspr('ry', 0, 8, 0.25, dt, kick(19) * (T === 'fish' ? 70 : 24)); _tge.set(rp, ry, rr, 'YXZ'); g.quaternion.setFromEuler(_tge);
  _tg2.set(0, G.top * s, A.z * s).applyQuaternion(g.quaternion); _tg3.set(0, CAR.type === 'fox' ? -0.22 : -0.18, 0.36); g.position.copy(_tg1).sub(_tg2).lerp(_tg3, gnd * 0.8); G.sw = rp; G.sr = rr;
  { const u = BEND_U.uBend.value, K = { rabbit: [3.4, 4.2], fox: [1.0, 1.15], mouse: [7, 9], bird: [3.6, 3.4], duck: [2.8, 2.8] }[T], st = clamp(Math.abs(rp) * 1.2, 0, 0.75); u.z = G.top * 0.75; u.w = A.z;
    if (K) { u.x = Math.max(0.01, gspr('bF', K[0] * limp * (1 - gnd * 0.8) * (1 + 0.5 * st), 7, 0.16, dt, kick(16) * 90)); u.y = Math.max(0.01, gspr('bR', K[1] * limp * (1 - gnd * 0.8) * (1 - st), 6.5, 0.14, dt, kick(16) * 120)); } else { u.x = u.y = 0.01; }
    BEND_U.uBendY.value = T === 'fish' ? gspr('by', 0, 14, 0.18, dt, kick(24) * 900) * (1 - gnd * 0.5) : 0; }
  _tgd.applyQuaternion(_tgq2.copy(g.quaternion).invert()); // the same "down" as the animal feels it
  const dx = Math.atan2(-_tgd.z, -_tgd.y), dz = Math.atan2(_tgd.x, -_tgd.y), hd = Math.atan2(-_tgd.y, Math.max(_tgd.z + 0.25, 0.05)), bk = Math.atan2(-_tgd.y, Math.max(-_tgd.z, 0.05));
  const leg = (n, lo, hi, w, live, f, off = 0) => { if (!b[n]) return; b[n].rotation.x = gspr(n, lerp(live, clamp(dx, lo, hi) + off, limp * (1 - gnd)), w, 0.16, dt, kick(f) * 190); b[n].rotation.z = gspr(n + 'z', clamp(dz, -0.6, 0.6) * limp, w, 0.16, dt, act * 40 * Math.sin(t * f * 0.7 + 2)); };
  if (m.wings) { // a bird: held by the back, wings fallen open and trailing, head and tail loose
    if (vig > 0.02) { flapWings(m, t * 30, (0.25 + 0.85 * act)); for (const w of m.wings) { w.w.rotation.y = w.s * 0.35; } } const k = limp;
    if (k > 0) for (const w of m.wings) { const st = clamp(1 - _tgd.y * -1, 0, 1), dr = gspr('w' + w.s, lerp(-1.0, -0.35, st) - w.s * clamp(dz, -0.5, 0.5) * -0.6, 8, 0.15, dt, Math.sin(t * 13 + w.s) * V * 0.8), sw = gspr('y' + w.s, 0.35 + 0.95 * st, 7, 0.2, dt), tp = gspr('t' + w.s, lerp(0.15, 0.5, st), 10, 0.12, dt); if (k > 0.02) { w.w.rotation.z = lerp(w.w.rotation.z, w.s * lerp(Math.max(dr, -1.05), -0.55, gnd), k); w.w.rotation.y = lerp(w.w.rotation.y, w.s * sw, k); w.t.rotation.y = lerp(w.t.rotation.y, tp, k); w.t.rotation.z = lerp(w.t.rotation.z, (dr + 0.6) * 0.5, k); } }
    if (b.head) { b.head.rotation.x = gspr('head', limp * (0.35 + 0.85 * clamp(hd, 0, 1.1)), 8, 0.15, dt, kick(21) * 60); b.head.rotation.y = gspr('heady', clamp(dz, -0.5, 0.5) * limp, 9, 0.18, dt, kick(13) * 60); }
  } else if (T === 'snake' && m.segs) gripSnake(m, g, s, dt, act, limp, V);
  else if (T === 'fish') { if (b.tail) b.tail.rotation.y = gspr('tail', 0, 13, 0.2, dt, kick(24) * 420); }
  else {
    const hang = T === 'rabbit' ? 0.95 : T === 'mouse' ? 0 : 0.12; for (const [n, w, f] of [['hL', 8.5, 26], ['hR', 8.1, T === 'rabbit' ? 26 : 29]]) leg(n, -0.5, 1.2, w, 0.25 + hang * 0.4, f, hang); leg('fL', -0.7, 1.0, 9.5, -0.2, 22, 0.12); leg('fR', -0.7, 1.0, 9.1, -0.1, 25, -0.05); // a rabbit kicks with both hind feet at once
    for (const n of ['hkL', 'hkR', 'fkL', 'fkR']) if (b[n]) b[n].rotation.x = gspr(n, n[0] === 'h' ? (T === 'rabbit' ? 1.05 : 0.35) * limp : -0.25 * limp, 12, 0.14, dt, kick(26) * 170);
    if (b.neck) b.neck.rotation.x = gspr('neck', limp * clamp(hd, 0, 0.7) * 0.8, 8, 0.2, dt, kick(11) * 40);
    if (b.head) { b.head.rotation.x = gspr('head', limp * clamp(hd, 0, 1) * (b.neck ? 0.5 : 0.85), 8, 0.17, dt, kick(15) * 60); b.head.rotation.z = gspr('headz', clamp(dz, -0.5, 0.5) * limp * 0.7, 8, 0.17, dt); }
    const ear = limp * lerp(0.75, -1.15, smooth(4, 13, V)) - (1 - limp) * clamp(V / 26, 0, 0.8); const earT = lerp(ear, -1.35, gnd * limp); for (const n of ['earL', 'earR']) if (b[n]) { b[n].rotation.x = gspr(n, earT, 13, 0.12, dt, (Math.random() - 0.5) * V * 4); b[n].rotation.z = gspr(n + 'z', (n === 'earL' ? -1 : 1) * 0.35 * limp + dz * 0.3, 12, 0.14, dt); }
    if (b.tail) { b.tail.rotation.x = gspr('tail', -clamp(bk, 0, 1.2) * limp * 0.9, 8, 0.14, dt, kick(12) * 50); b.tail.rotation.y = gspr('taily', clamp(dz, -0.6, 0.6), 7, 0.14, dt, (Math.random() - 0.5) * V * 4); }
  }
  // the bird: legs swing with the load, then tuck it back under the tail once it is flying steadily
  G.tuck = damp(G.tuck, !land && t > 1.2 && V > 9 && !bird.flare ? 1 : 0, 1.6, dt); for (const l of L) { l.hip.rotation.x += 0.62 * G.tuck + rp * 0.35 + act * 0.1 * Math.sin(t * 21 + l.s); l.knee.rotation.x -= 0.2 * G.tuck; l.hip.rotation.z = clamp(rr * 0.35, -0.3, 0.3) * (1 - gnd);
    if (!land) { const fp = l.hip.rotation.x + l.knee.rotation.x; for (const o of l.toes) { const h = o.userData.base === Math.PI, z = o.userData.base * (h ? 1 : 1.7); _tge.set(0, z, 0, 'YXZ'); o.quaternion.setFromEuler(_tge); _tge.set((h ? 0.75 : 0.5) + 0.06 * act * Math.sin(t * 19), 0, 0, 'YXZ'); o.quaternion.multiply(_tgq2.setFromEuler(_tge)); _tge.set(rp - fp, 0, 0, 'YXZ'); o.quaternion.premultiply(_tgq2.setFromEuler(_tge)); } } else for (const o of l.toes) o.rotation.z = 0; }
  if (G.wet > 0) { G.wet -= dt; G.drip += dt * (G.wet > 9 ? 26 : 7) * (0.4 + act); while (G.drip > 1) { G.drip--; g.getWorldPosition(_tg1); loose(3, _tg1.x + (Math.random() - 0.5) * 0.2, _tg1.y - 0.05, _tg1.z + (Math.random() - 0.5) * 0.4, bird.vel.x * 0.85 + (Math.random() - 0.5) * (1 + act * 4), bird.vel.y * 0.9 + act * Math.random() * 2, bird.vel.z * 0.85 + (Math.random() - 0.5) * (1 + act * 4), 0.006 + Math.random() * 0.012, 2, 0.8, DROP_C, { dr: 0.7, gr: 9.8 }); } }
}
// a snake is a rope: pinned behind the head, every joint falling, dragging in the wind and keeping its length
function gripSnake(m, g, s, dt, act, limp, V) {
  const N = 14, body = birdMesh.body; g.quaternion.identity(); g.updateWorldMatrix(true, false); const ws = g.getWorldScale(_tg3).x, len = 0.085 * ws; let R = GRIP.rope; if (!R) R = GRIP.rope = Array.from({ length: N }, (_, i) => { const p = g.localToWorld(new THREE.Vector3(0, 0, -i * 0.085)); return { p, q: p.clone() }; });
  g.localToWorld(_tg1.set(0, 0, 0)); g.localToWorld(_tg2.set(0, 0, -0.085)); const sh = _tg1.clone().sub(R[0].p); if (sh.length() > 6) for (const r of R) { r.p.add(sh); r.q.add(sh); } const n = 3, h = dt / n, wind = Math.exp(-h * V * 0.12);
  for (let k = 0; k < n; k++) { const u = (k + 1) / n; for (let i = 0; i < N; i++) { const r = R[i]; if (i < 2) { r.p.lerp(i ? _tg2 : _tg1, u); r.q.copy(r.p); continue; } const vx = (r.p.x - r.q.x) * wind, vy = (r.p.y - r.q.y) * 0.995 * wind, vz = (r.p.z - r.q.z) * wind; r.q.copy(r.p); r.p.x += vx; r.p.y += vy - 9.81 * h * h * 1.6; r.p.z += vz;
      if (act > 0.02) { const w = Math.sin(CAR.t * 11 - i * 0.9) * act * 24 * h * h * Math.min(1, i / 4); r.p.x += right.x * w * 1.6; r.p.z += right.z * w * 1.6; r.p.y += Math.cos(CAR.t * 8 - i * 0.7) * act * 22 * h * h; } }
    for (let j = 0; j < 5; j++) for (let i = 2; i < N; i++) { const a = R[i - 1].p, r = R[i].p; _tg3.copy(r).sub(a); const d = _tg3.length() || 1e-5, e = (d - len) / d; if (i === 2) r.addScaledVector(_tg3, -e); else { r.addScaledVector(_tg3, -e * 0.55); a.addScaledVector(_tg3, e * 0.45); } if (i > 3) { const z = R[i - 2].p, dd = _tg3.copy(r).sub(z).length(), mn = len * 1.75; if (dd < mn) r.addScaledVector(_tg3, (mn - dd) / dd * 0.5); } } }
  _tgm.copy(g.matrixWorld).invert(); for (let i = 0; i < N; i++) { const o = m.segs[i]; o.position.copy(R[i].p).applyMatrix4(_tgm); const a = R[Math.max(0, i - 1)].p, z = R[Math.min(N - 1, i + 1)].p; _tg3.copy(z).sub(a).transformDirection(_tgm); o.quaternion.setFromUnitVectors(BACKZ, _tg3); }
}
