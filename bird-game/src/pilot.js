// ================================================================ FPV flight: the stick sets how fast the bird turns, not how far it leans. Nothing levels it or aims it at prey
// Same air, weight and wings as normal flight; only the help is gone, so loops, rolls and flying upside down are possible, and so is a stall
const FPV = { wp: 0, wr: 0, wy: 0, t: -9, ct: -9, cy: 0, x: 0, y: 0, brake: false, up: new THREE.Vector3(0, 1, 0), el: null };
const fpvOn = () => settings.flight === 'fpv' && !gaze.live && !HFL.bot;
const fpvEase = v => v * (0.45 + 0.55 * v * v); // fine near the middle, fast at the edge
const fpvRamp = (c, t, dt) => fpvOn() ? damp(c, t, 13, dt) : ramp(c, t, dt);
function fpvMouse(dx, dy) { FPV.x = clamp(FPV.x + dx / 260, -1, 1); FPV.y = clamp(FPV.y - dy / 260, -1, 1); }
// two sticks, as on a drone controller. Left: W or up flaps, S or down brakes, A and D yaw. Right (arrows, mouse or right thumb): pitch and roll
function fpvInput(dt, pads) {
  const k = c => keys.has(c) ? 1 : 0; let p = k('ArrowUp') - k('ArrowDown') + touchState.y, r = k('ArrowRight') - k('ArrowLeft') + touchState.x, y = k('KeyD') - k('KeyA');
  let flap = !!(k('KeyW') || k('Space') || touchState.flap), dive = !!(k('ShiftLeft') || k('ShiftRight') || touchState.dive || mouseBtn.dive); FPV.brake = !!k('KeyS');
  for (const gp of pads) { if (!gp) continue; const a = i => Math.abs(gp.axes[i] || 0) < 0.08 ? 0 : gp.axes[i], b = i => gp.buttons[i]?.pressed; y += a(0); r += a(2); p -= a(3); if (a(1) < -0.3 || b(0) || b(7)) flap = true; if (a(1) > 0.5) FPV.brake = true; if (b(1) || b(6)) dive = true; }
  if (mouseMode()) { p += FPV.y; r += FPV.x; const e = Math.exp(-1.7 * dt); FPV.x *= e; FPV.y *= e; } else FPV.x = FPV.y = 0;
  if (settings.invert) p = -p;
  usingAim = false; aim.yaw = travel.yaw; aim.pitch = travel.pitch; updateLock(lockDt()); input.strike = false;
  input.pitch = damp(input.pitch, clamp(p, -1, 1), 13, dt); input.roll = damp(input.roll, clamp(r, -1, 1), 13, dt); input.yaw = damp(input.yaw || 0, clamp(y, -1, 1), 11, dt); input.flap = flap; input.dive = dive;
}
// The body has momentum and only moving air turns it. Tail and wings push in proportion to airspeed, the air damps the spin, and the nose is always pulled toward the way the bird is really going,
// like a weathervane. So a pull is limited by the lift the wings can make, a slow bird goes soft and drops its nose, pulling too hard stalls, and with no air over it the bird just tumbles
function fpvTurn(dt, V, aoa, beta, q, Seff) {
  if (Math.abs(clock - FPV.t) > 0.3) FPV.wp = FPV.wr = FPV.wy = 0; FPV.t = clock;
  const Va = Math.hypot(V, input.flap && bird.ext > 0.5 ? 4 : 0), k = Math.min(Va / 21, 1.35), st = smooth(0.3, 0.48, Math.abs(aoa)), hold = 1 - 0.6 * st; // beating wings move some air of their own; stalled ones steer badly
  // hands off, it sets its wings to carry its own weight if they can. Upside down or on its side it cannot, so it falls
  const need = P.m * P.g * Math.max(0, up.y) / Math.max(q * Seff * (0.55 + 0.45 * bird.ext), 0.01), trim = clamp((need - P.cl0) / P.cla, -P.cl0 / P.cla, 0.2);
  const tp = (fpvEase(input.pitch) * 4.6 * hold - Math.sin(aoa - trim) * 6.6) * k, tr = (fpvEase(input.roll) * 5.2 * SPEC.roll * hold + st * 1.5 * Math.sign(beta || FPV.wr || 1)) * k, ty = (fpvEase(input.yaw || 0) * 1.35 - fpvEase(input.roll) * 0.25 + Math.sin(beta) * 3) * k; // a stalled wing drops, and rolling drags the nose the other way
  const e = c => 1 - Math.exp(-(0.4 + c * Va) * dt), g = 1 / Math.sqrt(P.m); FPV.wp += (tp - FPV.wp) * e(0.55 * g); FPV.wr += (tr - FPV.wr) * e(0.6 * g); FPV.wy += (ty - FPV.wy) * e(0.4 * g); // heavier birds answer more slowly
  rotLocal(AX, -FPV.wp * dt); rotLocal(AZ, FPV.wr * dt); rotLocal(AY, -FPV.wy * dt);
  F.addScaledVector(right, -q * Seff * 0.7 * Math.sin(beta)); // a bird turned side-on is pushed sideways by its own body and tail, and slowed by it
}
// the normal camera stays level behind the bird. Over the top of a loop it swings round smoothly instead of flipping
function fpvLook(dt, out) { const v = bird.vel, h = Math.hypot(v.x, v.z), l = Math.max(v.length(), 0.1); if (Math.abs(clock - FPV.ct) > 0.3) FPV.cy = Math.atan2(camFwd.x, camFwd.z); FPV.ct = clock; FPV.cy = wrapPi(FPV.cy + clamp(wrapPi(Math.atan2(v.x, v.z) - FPV.cy) * 4, -3, 3) * smooth(0.12, 0.45, h / l) * dt); const p = Math.asin(clamp(v.y / l, -1, 1)) * 0.6, c = Math.cos(p); return out.set(Math.sin(FPV.cy) * c, Math.sin(p), Math.cos(FPV.cy) * c); }
function fpvCamUp(dt, on) { if (settings.view !== 'roll') return FPV.up.set(0, 1, 0); FPV.up.lerp(on ? up : AY, 1 - Math.exp(-8 * dt)); return FPV.up.lengthSq() < 0.01 ? FPV.up.copy(on ? up : AY) : FPV.up.normalize(); }
function fpvHud() { const e = FPV.el ||= $('fpvstick'), on = fpvOn() && playing() && !HM.on && bird.state === 'flying' && !kc.active; if (e.hidden === on) e.hidden = !on; if (on) e.firstElementChild.style.transform = `translate(${(input.roll * 25).toFixed(1)}px,${(input.pitch * (settings.invert ? 25 : -25)).toFixed(1)}px)`; }
function fpvSet() { // called when the setting changes
  FPV.x = FPV.y = 0; FPV.brake = false; input.yaw = 0; const on = settings.flight === 'fpv';
  toast(on ? 'FPV flight. J to go back, G for other views' : 'Normal flight: the bird levels itself', 2);
}
// ================================================================ wallpaper: while you fly it only notes where everything was. Then the flight is played again and filmed from outside by its own cameras,
// with the opening faded in over the end, so it loops without a jump. Filming takes as long as the film
const REC = { st: 'off', max: 30, cv: null, c: null, mr: null, buf: [], hits: [], T: 0, url: null, blob: null, ext: 'webm', run: 0, dl: null, film: null };
const REC_TYPES = ['video/mp4;codecs=avc1.64002a', 'video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01F', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
const recType = () => typeof MediaRecorder !== 'undefined' && HTMLCanvasElement.prototype.captureStream ? REC_TYPES.find(t => MediaRecorder.isTypeSupported(t)) || '' : '';
function recMake(rate) { const type = recType(), bits = [], m = new MediaRecorder(REC.cv.captureStream(), { mimeType: type, videoBitsPerSecond: rate }); m.ondataavailable = e => { if (e.data.size) bits.push(e.data); }; m.done = new Promise((ok, no) => { m.onstop = () => ok(new Blob(bits, { type: type.split(';')[0] })); m.onerror = e => no(e.error || new Error('recorder')); }); m.done.catch(() => {}); m.start(1000); return m; }
function recStart() {
  if (REC.st !== 'off' || !playing()) return; if (HM.on) { toast('Wallpapers are recorded in free flight', 2); return; } if (!recType()) { toast('This browser cannot record video. Try Chrome, Edge or Safari', 3); return; }
  REC.buf = []; REC.hits = []; REC.T = 0; REC.st = 'rec'; $('recbadge').hidden = false; toast(isTouch ? 'Recording your flight. Tap the red badge to stop' : 'Recording your flight. Press K to stop', 2);
}
function recFrame() { // straight after the world is drawn: note the bird, what is near it and what it carries
  if (REC.st !== 'rec') return; if (!playing()) { recStop(); return; } const b = REC.buf, l = b[b.length - 1], g = birdMesh.group;
  if (l && (l.p.distanceTo(g.position) > 40 + bird.fxSpeed * 0.4 || l.kind !== birdMesh)) { recStop(); return; } // back at the nest or a new start: the film ends where the flight did
  const e = { t: clock, kind: birdMesh, p: g.position.clone(), q: g.quaternion.clone(), pose: birdRig ? { ...birdRig, lift: birdRig.lift.slice() } : null, prey: [], oth: [], c: hunt.carry };
  for (const q of prey) { if (!q.alive || !q.mesh.g.visible || q.pos.distanceToSquared(bird.pos) > 22500) continue; const m = q.mesh.g, w = q.mesh.wings && q.mesh.wings[0]; e.prey.push({ p: q, pos: m.position.clone(), q: m.quaternion.clone(), wing: w ? w.w.rotation.z * w.s : 0 }); }
  for (const pl of net.players.values()) if (pl.mesh) e.oth.push({ m: pl.mesh.group, pos: pl.mesh.group.position.clone(), q: pl.mesh.group.quaternion.clone() });
  b.push(e); REC.T = clock - b[0].t; const s = `${Math.floor(REC.T)} s`, d = $('rectime'); if (d.textContent !== s) d.textContent = s; if (REC.T >= REC.max) recStop();
}
function recStop() {
  if (REC.st !== 'rec') return; $('recbadge').hidden = true; if (REC.T < 3 || REC.buf.length < 8) { REC.st = 'off'; toast('Too short: record at least 3 seconds', 2.5); return; }
  pause(); $('pause').hidden = true; REC.run++; REC.dl = window.claude?.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
  const k = Math.min(1, 1920 / Math.max(canvas.width, canvas.height)), cv = REC.cv = document.createElement('canvas'); cv.width = Math.round(canvas.width * k / 2) * 2; cv.height = Math.round(canvas.height * k / 2) * 2; REC.c = cv.getContext('2d', { alpha: false }); // its own picture, so a change of graphics level cannot break the file
  REC.ext = recType().includes('mp4') ? 'mp4' : 'webm'; filmStart();
}
// ---------------------------------------------------------------- the film crew
const FLM = { A: new THREE.Vector3(), B: new THREE.Vector3(), S: new THREE.Vector3(), D: new THREE.Vector3(), R: new THREE.Vector3(), C: new THREE.Vector3(), V: new THREE.Vector3(), q: new THREE.Quaternion() };
function flmAt(t) { const b = REC.buf; let a = 0, z = b.length - 1; while (z - a > 1) { const m = (a + z) >> 1; if (b[m].t <= t) a = m; else z = m; } const e0 = b[a], e1 = b[z]; return [e0, e1, e1.t > e0.t ? clamp((t - e0.t) / (e1.t - e0.t), 0, 1) : 0]; }
const flmPos = (t, out) => { const [a, b, k] = flmAt(t); return out.lerpVectors(a.p, b.p, k); };
function flmPath(t) { // the bird, its flight line with the bumps taken out, which way that runs, and its right-hand side
  const { A, B, S, D, R, V } = FLM; flmPos(t, B); S.set(0, 0, 0); for (let i = -3; i <= 3; i++) S.addScaledVector(flmPos(t + i * 0.2, A), 1 / 7); flmPos(t - 0.7, V); flmPos(t + 0.7, D).sub(V).setY(0);
  if (D.lengthSq() < 0.5) { D.set(0, 0, 1).applyQuaternion(flmAt(t)[0].q).setY(0); if (D.lengthSq() < 0.01) D.set(0, 0, 1); } D.normalize(); R.set(-D.z, 0, D.x); S.lerp(B, 0.5);
}
const flmGround = (x, z) => Math.max(SEA + 0.4, terrainH(x, z), terrainH(x + 1.5, z), terrainH(x - 1.5, z), terrainH(x, z + 1.5), terrainH(x, z - 1.5));
// where a shot's camera stands at flight time t. Shots that ride along follow the smoothed flight line; the others stay put and turn to watch
const FLM_SHOTS = {
  track: (s, u, z, C) => { C.copy(FLM.S).addScaledVector(FLM.R, s.sd * 3.1 * z).addScaledVector(FLM.D, lerp(-1.1, 1.2, u) * z); C.y += lerp(0.1, 0.6, u) * z; return 40; },
  front: (s, u, z, C) => { C.copy(FLM.S).addScaledVector(FLM.D, lerp(3.7, 2.5, u) * z).addScaledVector(FLM.R, s.sd * lerp(1.7, 1.1, u) * z); C.y += lerp(-0.4, 0.5, u) * z; return 42; },
  wing: (s, u, z, C) => { C.copy(FLM.S).addScaledVector(FLM.R, s.sd * lerp(1.9, 1.5, u) * z).addScaledVector(FLM.D, -lerp(1.3, 1.9, u) * z); C.y += lerp(0.8, 0.45, u) * z; s.ahead = 1.6 * z; return 54; },
  crane: (s, u, z, C) => { const a = s.sd * lerp(0.5, 1.5, u); C.copy(FLM.S).addScaledVector(FLM.D, -Math.cos(a) * 4.6 * z).addScaledVector(FLM.R, Math.sin(a) * 4.6 * z); C.y += lerp(3.2, 1.2, u) * z; return 46; },
  flyby: (s, u, z, C) => { C.copy(s.at); return clamp(2 * Math.atan(1.15 * z / Math.max(C.distanceTo(FLM.B), 1)) * 57.3, 7, 50); },
  wide: (s, u, z, C) => { C.copy(s.at); return clamp(2 * Math.atan(2.3 * z / Math.max(C.distanceTo(FLM.B), 1)) * 57.3, 9, 40); }
};
function flmCam(s, t) { // puts the camera in FLM.C and returns its field of view
  flmPath(t); const z = SPEC.scale / 0.68, u = clamp((t - s.t0) / Math.max(s.t1 - s.t0, 0.1), 0, 1), C = FLM.C; s.ahead = 0; const fov = FLM_SHOTS[s.type](s, u, z, C); C.y = Math.max(C.y, flmGround(C.x, C.z) + 0.7);
  const L = FLM.A.subVectors(C, FLM.B), d = L.length(); if (d < 1.9 * z) C.copy(FLM.B).addScaledVector(L.divideScalar(Math.max(d, 0.01)), 1.9 * z); return fov;
}
function flmScore(s) { // how badly the view is blocked: by the ground, by rock, or by trees and houses
  let bad = 0; for (let i = 0; i < 9; i++) { flmCam(s, lerp(s.t0, s.t1, i / 8)); const C = FLM.C, B = FLM.B, V = FLM.V.subVectors(C, B), d = V.length(); let hid = 0;
    for (let k = 1; k <= 8; k++) { const f = k / 8, x = B.x + V.x * f, y = B.y + V.y * f, w = B.z + V.z * f; if (terrainH(x, w) > y - 0.1) hid = Math.max(hid, 1); nearObstacles(x, w, o => { if (Math.hypot(o.x - x, o.z - w) < o.r + (o.kind === 'roof' ? 3.5 : 0.8) && y < o.top + 0.8) hid = Math.max(hid, k > 6 ? 2 : 1); }); }
    if (!hid && LAND.length && d > 0.5) { V.divideScalar(d); if (landRay(B.x, B.y, B.z, V.x, V.y, V.z, d, null) < d) hid = 1; } bad += hid; } return bad;
}
function flmPlan() {
  const b = REC.buf, t0 = b[0].t, tN = b[b.length - 1].t, ft = [t0], hits = REC.hits.filter(h => h.t > t0 && h.t < tN); // film time to flight time: a catch is shown in slow motion
  for (let t = t0; t < tN;) { let r = 1; for (const h of hits) r = Math.min(r, lerp(0.35, 1, smooth(0.22, 0.75, Math.abs(t - h.t)))); t += r / 60; ft.push(Math.min(t, tN)); }
  const F = (ft.length - 1) / 60, n = Math.max(1, Math.round(F / 3.8)), shots = [], last = [];
  for (let i = 0; i < n; i++) { const a = ft[Math.round((ft.length - 1) * i / n)], z = ft[Math.round((ft.length - 1) * (i + 1) / n)], tm = (a + z) / 2; let best = null, bs = 1e9; const hit = hits.some(h => h.t > a - 0.2 && h.t < z + 0.2);
    for (const type in FLM_SHOTS) for (const sd of [-1, 1]) { flmPath(tm); const z1 = SPEC.scale / 0.68, agl = FLM.B.y - flmGround(FLM.B.x, FLM.B.z), s = { type, sd, t0: a, t1: z };
      if (type === 'flyby' || type === 'wide') { const w = type === 'wide' ? 20 : 5; s.at = FLM.S.clone().addScaledVector(FLM.R, sd * w * z1); s.at.y += (type === 'wide' ? 4 : -0.7) * z1; s.at.y = Math.max(s.at.y, flmGround(s.at.x, s.at.z) + 0.9); }
      let v = -(FLM.R.x * sunDir.x + FLM.R.z * sunDir.z) * sd * 0.45 + Math.random() * 1.1 + (last[0] === type ? 3 : last[1] === type ? 1.6 : 0) + (type === 'flyby' ? agl < 25 ? -0.8 : 0.3 : 0) + ((type === 'crane' || type === 'wide') && agl > 35 ? -0.5 : 0) + (hit && type !== 'track' && type !== 'front' ? 2 : 0); v += flmScore(s) * 1.3; if (v < bs) { bs = v; best = s; } }
    shots.push(best); last.unshift(best.type); }
  return { ft, F, shots, hits, X: Math.min(1.2, F / 4) };
}
function filmStart() {
  const P = REC.film = flmPlan(), see = new Set(), keep = REC.keep = { pos: bird.pos.clone(), q: bird.q.clone(), vel: bird.vel.clone(), vis: [], at: [] };
  for (const e of REC.buf) { for (const r of e.prey) see.add(r.p.mesh.g); for (const r of e.oth) see.add(r.m); } for (const m of see) keep.at.push([m, m.position.clone(), m.quaternion.clone(), m.visible]);
  const hide = o => { if (o) { keep.vis.push([o, o.visible]); o.visible = false; } }; for (const r of rings) hide(r); for (const t of trails) hide(t.line); [air, speedLines, blob, trG, dbgGroup, machCone, scene.getObjectByName('lanes'), AIR.mesh].forEach(hide); for (const r of ringPool) hide(r.m); // game markers and streaks have no place in a film
  keep.see = see; P.f = 0; P.last = performance.now(); P.hit = 0; zoom.on = false; zoom.k = 1; setEyeLayers(false); birdMesh.group.visible = true; clearSplash(); REC.st = 'film'; REC.mr = null; const e = $('film'); e.querySelector('canvas')?.remove(); e.prepend(REC.cv); e.hidden = false; $('filmno').focus();
}
function filmPose(f) { // the world as it was f seconds into the film, and the camera that shoots it
  const P = REC.film, x = clamp(f * 60, 0, P.ft.length - 1), i = Math.floor(x), t = lerp(P.ft[i], P.ft[Math.min(i + 1, P.ft.length - 1)], x - i), [e0, e1, k] = flmAt(t), g = birdMesh.group;
  g.position.lerpVectors(e0.p, e1.p, k); g.quaternion.slerpQuaternions(e0.q, e1.q, k); if (e0.pose && e1.pose) poseRig(birdMesh, lerpRig(e0.pose, e1.pose, k)); bird.pos.copy(g.position); bird.q.copy(g.quaternion); if (hunt.carry) hunt.carry.visible = e0.c === hunt.carry;
  for (const m of REC.keep.see) m.visible = false;
  for (const r of e0.prey) { const r1 = e1.prey.find(q => q.p === r.p) || r, m = r.p.mesh; m.g.visible = true; m.g.position.lerpVectors(r.pos, r1.pos, k); m.g.quaternion.slerpQuaternions(r.q, r1.q, k); if (m.wings) { const w = lerp(r.wing, r1.wing, k); for (const o of m.wings) o.w.rotation.z = o.s * w; } }
  for (const r of e0.oth) { const r1 = e1.oth.find(q => q.m === r.m) || r; r.m.visible = true; r.m.position.lerpVectors(r.pos, r1.pos, k); r.m.quaternion.slerpQuaternions(r.q, r1.q, k); }
  const s = P.shots.find(s => t < s.t1) || P.shots[P.shots.length - 1], fov = flmCam(s, t), C = FLM.C, V = FLM.V; C.x += Math.sin(f * 0.9) * 0.03; C.y += Math.sin(f * 1.3 + 1) * 0.025; // a steady hand, not a machine
  if (LAND.length) { V.subVectors(C, FLM.B); const l = V.length(); if (l > 0.5) { V.divideScalar(l); const d = landRay(FLM.B.x, FLM.B.y, FLM.B.z, V.x, V.y, V.z, l + 0.6, null); if (d < 1e6) C.copy(FLM.B).addScaledVector(V, Math.max(1.4, d - 0.6)); } }
  camera.position.copy(C); camera.up.set(0, 1, 0); camera.lookAt(V.copy(FLM.B).addScaledVector(FLM.D, s.ahead || 0)); if (Math.abs(camera.fov - fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); } P.now = s.type; return t;
}
function filmShoot(f, alpha) {
  const t = filmPose(f); updateTreeLod(camera.position); updateStand(camera.position); updateTreeShadows(camera.position); updateTerrainLod(camera.position); sun.target.position.copy(snapShadowCenter(bird.pos)); sun.position.copy(sun.target.position).addScaledVector(sunDir, 600); updateGrass(); render();
  const c = REC.c; c.globalAlpha = alpha; c.drawImage(canvas, 0, 0, REC.cv.width, REC.cv.height); c.globalAlpha = 1; return t;
}
function filmFrame() {
  const P = REC.film; if (P.stop) return; const now = performance.now(), raw = Math.min((now - P.last) / 1000, 0.5), dt = Math.min(raw, 0.05); P.last = now; P.f = Math.min(P.f + raw, P.F); clock += dt;
  updateWeather(dt); updateFlock(dt); updateMotes(dt); updateDrift(dt); updateLand(); updateLeaves(dt); updateSmoke(); updateWeeds(dt); updateLife(dt); updateParts(dt * 0.6); waterMat.uniforms.uTime.value = clock; swayU.uTime.value = clock;
  const t = filmShoot(P.f, 1); while (P.hit < P.hits.length && t >= P.hits[P.hit].t) { const h = P.hits[P.hit++]; spawnSplash(h.at, 2.4, h.bird); }
  const k = 1 - (P.F - P.f) / P.X; if (k > 0 && P.from !== undefined) filmShoot(P.from - (P.F - P.f), k >= 1 ? 1 : k * k * (3 - 2 * k)); // the opening fades in over the end, and the last picture is the first one recorded
  try { if (!REC.mr && P.f >= P.X) { REC.mr = recMake(20e6); P.from = P.f; REC.c.drawImage(canvas, 0, 0, REC.cv.width, REC.cv.height); } } catch (e) { recClose(false); toast('This browser would not record the film', 2.5); return; }
  $('filmsay').textContent = `Filming your flight: ${Math.floor(P.f)} of ${Math.round(P.F)} s`; if (P.f >= P.F) { P.stop = true; const run = REC.run; setTimeout(() => { if (run === REC.run) filmEnd(run); }, 120); }
}
function filmRestore() { // everything back where the game left it
  const K = REC.keep; if (!K) return; REC.keep = null; bird.pos.copy(K.pos); bird.q.copy(K.q); bird.vel.copy(K.vel); for (const [m, p, q, v] of K.at) { m.position.copy(p); m.quaternion.copy(q); m.visible = v; } for (const [o, v] of K.vis) o.visible = v; for (const t of trails) t.fresh = true; if (hunt.carry) hunt.carry.visible = true; clearSplash(); camSnap = true; $('film').hidden = true; REC.buf = []; kc.buf.length = 0; kc.pend = null;
}
async function filmEnd(run) {
  const m = REC.mr; let out = null; try { m.stop(); out = await m.done; } catch (e) { out = null; } if (run !== REC.run) return; filmRestore(); if (!out || !out.size) { recClose(false); toast('The film failed. Try again', 2.5); return; }
  REC.blob = out; REC.url = URL.createObjectURL(out); const v = $('wallvid'); v.src = REC.url; v.play().catch(() => {}); REC.st = 'view'; $('wall').hidden = false; $('wallhow').textContent = recHow();
  $('wallsay').textContent = `${REC.cv.width} × ${REC.cv.height}, ${(out.size / 1048576).toFixed(1)} MB ${REC.ext.toUpperCase()}${Math.max(REC.cv.width, REC.cv.height) < 1200 ? '. Raise Graphics in the pause menu for a sharper one' : ''}`;
  const d = await REC.dl; if (run === REC.run) { $('wallsave').hidden = !d; if (!d) $('wallsay').textContent += '. Claude does not let people on a shared link save files. Press Full screen and record your screen to keep it'; } $('wallsave').focus();
}
function recHow() {
  const u = navigator.userAgent; return /iPhone|iPad/.test(u) ? 'iPhone and iPad only take a moving wallpaper from a Live Photo, so you need an app that turns a video into one.' : /Android/.test(u) ? 'On many Android phones: open the video in your gallery, then Set as wallpaper. If yours has no such choice, use a video wallpaper app.' : /CrOS/.test(u) ? 'Chromebooks cannot use a video as wallpaper. Full screen here works as a moving background.'
    : /Mac/.test(u) ? 'macOS cannot use a video as wallpaper by itself. Save it, then add it in a live wallpaper app from the App Store.' : /Windows/.test(u) ? 'Windows needs an app for this. Save it, then drag it into Lively Wallpaper (free) or Wallpaper Engine.' : 'Save it, then add it in your desktop’s video wallpaper app.';
}
function recClose(again) { REC.run++; if (REC.mr && REC.mr.state !== 'inactive') REC.mr.stop(); REC.mr = null; filmRestore(); REC.st = 'off'; const v = $('wallvid'); v.pause(); v.removeAttribute('src'); v.load(); if (REC.url) URL.revokeObjectURL(REC.url); REC.url = REC.blob = null; $('wall').hidden = true; $('wall').classList.remove('full'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); resume(); if (again) recStart(); }
async function recSave() {
  const d = await REC.dl; if (!d || !REC.blob) return; try { await d.save({ filename: `updraft-${settings.biome}-loop.${REC.ext}`, data: REC.blob }); $('wallsay').textContent = 'Saved'; }
  catch (e) { const c = e && e.code; $('wallsay').textContent = c === 'declined' ? 'Not saved' : c === 'rate_limited' ? 'A save is already open. Wait a moment and try again' : c === 'too_large' ? 'Too big to save here. Record a shorter loop' : 'This view cannot save files. Press Full screen and record your screen to keep it'; }
}
function recFull() { const v = $('wallvid'), w = $('wall'), css = () => { w.classList.add('full'); }; try { const q = v.requestFullscreen ? v.requestFullscreen() : null; if (q) q.catch(css); else css(); } catch (e) { css(); } }
$('wallsave').addEventListener('click', recSave); $('wallfull').addEventListener('click', recFull); $('wallagain').addEventListener('click', () => recClose(true)); $('wallclose').addEventListener('click', () => recClose(false));
$('wallvid').addEventListener('click', () => $('wall').classList.remove('full')); $('recbadge').addEventListener('click', () => recStop()); $('filmno').addEventListener('click', () => recClose(false));
document.addEventListener('visibilitychange', () => { const m = REC.mr; if (REC.st !== 'film') return; if (document.hidden) { if (m && m.state === 'recording') m.pause(); } else { REC.film.last = performance.now(); if (m && m.state === 'paused') m.resume(); } }); // a hidden tab draws nothing: the film waits $('recgo').addEventListener('click', () => { resume(); recStart(); });
addEventListener('keydown', e => { // before the game's own keys
  if (REC.st === 'film') { e.stopImmediatePropagation(); if (e.code === 'Escape') recClose(false); return; }
  if (!$('wall').hidden) { e.stopImmediatePropagation(); if (e.code === 'Escape') { if ($('wall').classList.contains('full')) $('wall').classList.remove('full'); else if (!document.fullscreenElement) recClose(false); } return; }
  if (e.repeat || HM.on || !playing() || !$('eye').hidden) return; if (e.code === 'KeyK') { if (REC.st === 'rec') recStop(); else recStart(); } else if (e.code === 'KeyJ') setSetting('flight', settings.flight === 'fpv' ? 'normal' : 'fpv');
}, true);
