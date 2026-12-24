// ---------------------------------------------------------------- movement abilities, zoom, speed scale
// charges: a move holds several uses. Each use spends one, they come back one at a time, and you are locked out only when all are gone
const mkCh = (max, cd) => ({ n: max, max, cd, t: 0, gap: 0 });
const useCh = c => { if (c.n < 1 || c.gap > 0) return false; if (c.n === c.max) c.t = c.cd; c.n--; c.gap = 0.35; return true; }; // the gap stops one press spending two
const tickCh = (c, dt) => { c.gap = Math.max(0, c.gap - dt); if (c.n >= c.max) return false; c.t -= dt; if (c.t > 0) return false; c.n++; c.t = c.n < c.max ? c.t + c.cd : 0; return true; };
const fillCh = c => { c.n = c.max; c.t = c.gap = 0; return c; };
const MOVES = {
  falcon: { id: 'burst', name: 'Power burst', max: 3, cd: 7 }, eagle: { id: 'beat', name: 'Heavy wingbeats', max: 3, cd: 5 }, harpy: { id: 'beat', name: 'Lunging wingbeats', max: 3, cd: 5 }, vulture: { id: 'beat', name: 'Lifting wingbeats', max: 3, cd: 5 },
  osprey: { id: 'hoverdash', name: 'Hover dash', max: 3, cd: 5 }, owl: { id: 'swoop', name: 'Ghost swoop', max: 3, cd: 6 }
};
const SKILLS = {
  falcon: { id: 'burst', hold: false }, eagle: { id: 'beat', hold: false },
  osprey: { id: 'hover', hold: true }, owl: { id: 'silent', hold: true } // held for as long as you like; the charges pay for the dash or swoop
};
const skillOf = () => SKILLS[SPEC.kind] || SKILLS.falcon;
const BOOST_RATE = { off: 0, normal: Math.LN2 / 4, fast: Math.LN2 / 2, insane: Math.LN2 / 1 };
const ab = { boost: 1, roll: { t: 0, T: 0.6, dir: 1, cd: 0 }, brake: 0, hover: 0, silent: 0, stealthK: 1, kick: 0, flash: 0, mach: 0, machLvl: 0, ringT: 0, skill: { t: 0, T: 1, phase: 0, beatT: 0, beats: 0, uses: 0, on: false, mute: false, ch: null, key: '' }, dart: { t: 0, T: 1, hov: false, pk: 0, end: 0, last: 0, d: new THREE.Vector3(), c: new THREE.Vector3() }, dry: { mv: 0, roll: 0, t: -9 }, prev: {} };
const zoom = { on: false, k: 1, want: 3 };
const rollQ = new THREE.Quaternion(), tiltQ = new THREE.Quaternion(), _prevP = new THREE.Vector3(), _ringN = new THREE.Vector3(), _coneV = new THREE.Vector3();
const mulSpeed = () => { if (HM.on) return 1; if (typeof net !== 'undefined' && net.players && net.players.size) return 1; const m = Number(settings.speedMul); return Math.min((m >= 1.01 ? m : 1) * (ab.boost || 1), 2000); };
function edge(name, now) { const was = ab.prev[name]; ab.prev[name] = !!now; return !!now && !was; }
// expanding shock rings (burst, supersonic flight) and the vapour cone
const ringPool = [];
for (let i = 0; i < 10; i++) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 44), new THREE.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  m.visible = false; m.frustumCulled = false; scene.add(m); ringPool.push({ m, life: 0, L: 1, size: 1 });
}
let ringI = 0;
function spawnRing(pos, dir, size, L, color = 0xcfeaff) {
  const r = ringPool[ringI++ % ringPool.length];
  r.m.position.copy(pos); r.m.quaternion.setFromUnitVectors(AZ, dir); r.m.material.color.set(color); r.life = r.L = L; r.size = size; r.m.visible = true;
}
const machGeo = new THREE.ConeGeometry(1, 3, 28, 1, true); machGeo.translate(0, -1.5, 0);
const machCone = new THREE.Mesh(machGeo, new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
machCone.visible = false; machCone.frustumCulled = false; scene.add(machCone);
function fxPuff(pos, color, n, spd, size, life = 0.7) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    m.position.copy(pos); m.scale.setScalar(size); scene.add(m);
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(spd * (0.4 + Math.random() * 0.6));
    parts.push({ m, v, life: life * (0.6 + Math.random() * 0.4), spin: new THREE.Vector3(Math.random() * 6, Math.random() * 6, 0), feather: false, grav: 0, drag: 2.2 });
  }
}
// ---- charges of the person's own bird
const mvKind = () => HM.on && HM.me ? HM.me.H.kind : SPEC.kind; // Ironclaw and Patch fly as eagles, but have their own moves
// the charge objects that belong to the bird being flown now. In a match the move's charges are the unit's own (u.mv)
function mvSync() {
  const S = ab.skill, u = HM.on ? HM.me : null, k = mvKind(), M = MOVES[k] || MOVES.falcon, key = (u ? u.id + 'm' : 'f') + k;
  if (u) { if (!u.mv || u.mv.kind && u.mv.kind !== k) u.mv = Object.assign(mkCh(M.max, M.cd), { kind: k }); S.ch = u.mv; } else if (S.key !== key) S.ch = mkCh(M.max, M.cd);
  if (S.key !== key) { S.key = key; ab.roll.ch = mkCh(u ? 2 : 1, rollLen() + (u ? 1.8 : 0.6)); mvStop(); }
}
const rollLen = () => clamp(0.62 / Math.sqrt(SPEC.roll), 0.5, 0.95);
function mvStop() { ab.skill.t = ab.dart.t = 0; ab.skill.mute = false; TAP.q = null; TAP.sp = false; TAP.f.on = TAP.f.rest = false; for (const k in TAP.down) delete TAP.down[k]; }
function mvFresh() { mvSync(); mvStop(); ab.roll.t = 0; fillCh(ab.skill.ch); fillCh(ab.roll.ch); } // came back to life: everything refilled, nothing half done
function mvTick(dt) {
  mvSync(); const S = ab.skill, Rl = ab.roll, u = HM.on ? HM.me : null; if (u && HM.noCd) for (const c of [S.ch, Rl.ch]) c.t = Math.min(c.t, 0.4);
  if (tickCh(S.ch, dt)) { mvSnd('back'); if (u) hmEv('charge', { u, slot: 'mv' }); } if (tickCh(Rl.ch, dt) && Rl.ch.max > 1) mvSnd('roll');
}
// time that passes while you cannot steer: dashing, dragged, down. Nothing half done may freeze and carry on later
function mvIdle(dt) { ab.brake = ab.hover = 0; ab.silent = damp(ab.silent, 0, 3, dt); ab.skill.on = false; ab.skill.t = Math.max(0, ab.skill.t - dt); ab.roll.t = Math.max(0, ab.roll.t - dt); ab.dart.t = 0; TAP.q = null; TAP.sp = false; }
function mvUsed() { ab.skill.uses++; if (HM.on) hmEv('move', { u: HM.me, id: MOVES[mvKind()].id }); }
function mvDry(slot) { if (clock - ab.dry.t < 0.25 && clock >= ab.dry.t) return; ab.dry.t = clock; ab.dry[slot]++; mvSnd('dry'); } // nothing left: the button shakes and clicks
function mvSnd(k) { // a charge is back, or there was none
  const K = settings.sound && sfx.kit(); if (!K) return; const t0 = K.ctx.currentTime;
  for (const [f, d, g, at] of { back: [[740, 0.09, 0.05, 0], [1110, 0.14, 0.045, 0.07]], roll: [[620, 0.07, 0.022, 0]], dry: [[150, 0.07, 0.09, 0], [120, 0.08, 0.08, 0.08]] }[k]) { const o = K.ctx.createOscillator(), a = K.ctx.createGain(), t = t0 + at; o.type = k === 'dry' ? 'triangle' : 'sine'; o.frequency.value = f; a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.01); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a).connect(K.master); o.start(t); o.stop(t + d + 0.02); }
}
const mvAim = out => HM.on ? aimVec(HM.me, out) : input.strike ? out.copy(strikeAim) : usingAim ? aimDir(out) : out.copy(fwd); // where you are pointing
// Patch's beats carry friends: a push up and a little speed for teammates within 14 m. Each page moves only its own birds; the others do it when they hear of the move
function mvLift(u) {
  let n = 0; for (const t of HM.units) { if (t === u || !t.alive || !t.own || t.team !== u.team || t.perched || t.dash || t.pos.distanceToSquared(u.pos) > 196) continue; n++;
    { const k = t.fly ? 7 : 13; t.vel.y = Math.max(t.vel.y, Math.min(t.vel.y + k, k + 3)); } if (t.hasteT <= 0 || t.hasteK <= 1.15) { t.hasteT = Math.max(t.hasteT, 1.5); t.hasteK = 1.15; } } // birds that fly by hovering stop themselves sooner, so they get a harder push. Never cuts a stronger haste short
  return n;
}
function doRoll(dir) {
  const Rl = ab.roll; if (bird.state !== 'flying' || Rl.t > 0) return; mvSync(); if (!useCh(Rl.ch)) { if (Rl.ch.n < 1 && HM.on) mvDry('roll'); return; }
  Rl.T = rollLen(); Rl.t = Rl.T; Rl.dir = dir; ab.dart.t = 0;
  axes(); bird.vel.addScaledVector(right, dir * 13); // a real sidestep: 13 m/s out of a bite, a ram or a tree trunk
  fxPuff(bird.pos, 0xdff1ff, 8, 5, 1.1, 0.6);
  sfx.fx('roll'); ab.kick = Math.max(ab.kick, 0.35);
}
function startSkill(sk) {
  const S = ab.skill; if (!useCh(S.ch)) { if (S.ch.n < 1) mvDry('mv'); return; } axes(); mvUsed();
  if (sk.id === 'burst') {
    S.T = 1.0; S.t = S.T; const d = bird.vel.lengthSq() > 4 ? _coneV.copy(bird.vel).normalize() : _coneV.copy(fwd);
    bird.vel.addScaledVector(d, HM.on ? 12 * clamp((80 - bird.vel.length()) / 25, 0, 1) : 12);
    spawnRing(_ringN.copy(bird.pos).addScaledVector(d, -1.5), d, 1.5, 0.8, 0xffe2a8);
    fxPuff(bird.pos, 0xffd9a0, 10, 8, 1.3, 0.7); sfx.fx('boost'); shake = Math.max(shake, 0.3); ab.kick = 1;
  } else if (sk.id === 'beat') { // pressed again during the beats: three more follow, so no charge is wasted
    if (S.t <= 0) { S.t = 0; S.phase = Math.PI / 2; S.beatT = S.beats = 0; } S.t += 1.35; S.T = S.t; ab.kick = 0.5; if (HM.on && mvKind() === 'vulture') mvLift(HM.me);
  }
}
// ---- hover dash and ghost swoop: a short dart with its own speed curve
// free way ahead along d, in metres, so a dash stops short of a wall, a slope or the arena's edge. Leaves what is in the way in _wayN.
// Only what you are heading into counts: a bird hovering against a rock or inside a treetop can still leave
const _wayN = new THREE.Vector3(), _wayP = new THREE.Vector3();
function dartRoom(d, L) {
  const p = bird.pos; _wayN.set(0, 0, 0);
  if (HM.on) {
    const r = HM.me.H.r, C = HM.C; let s = 0, b = hmBlock(p, d, L + r + 1); while (b < 0.05 && HB.kind === 'tree' && s < 6) { s++; b = hmBlock(_wayP.copy(p).addScaledVector(d, s), d, L + r + 1); } // leaves are soft, only the trunk stops a bird
    if (b < L + r + 1) _wayN.copy(HB.n); let q = Math.min(L, s + b - r - 0.5); const r0 = Math.hypot(p.x - C.x, p.z - C.z), r1 = Math.hypot(p.x + d.x * q - C.x, p.z + d.z * q - C.z), lim = HM.R + 5; if (r1 > lim && r1 > r0) q *= clamp((lim - r0) / (r1 - r0), 0, 1); return q;
  }
  const cl = Math.min(0.8, 0.7 * (p.y - Math.max(terrainH(p.x, p.z), SEA))), lc = LAND.length ? Math.min(1, 0.7 * landD(p.x, p.y, p.z)) : 0;
  for (let s = 1; s <= L + 1; s++) {
    const x = p.x + d.x * s, y = p.y + d.y * s, z = p.z + d.z * s, g = terrainH(x, z); let hit = false;
    if (y - Math.max(g, SEA) < cl) { hit = true; if (g < SEA) _wayN.set(0, 1, 0); else terrainNormal(x, z, _wayN); } else if (LAND.length && landD(x, y, z) < lc) { hit = true; landN(x, y, z, _wayN); }
    else nearObstacles(x, z, o => { const ox = x - o.x, oz = z - o.z, q = Math.hypot(ox, oz); if (y < o.top + 0.4 && y > o.base && q < o.r + 0.4 && ox * d.x + oz * d.z < 0) { hit = true; _wayN.set(ox, 0, oz).normalize(); } });
    if (hit) return s - 1.5;
  }
  return L;
}
function startDart(hov, d) {
  const S = ab.skill, D = ab.dart, mul = mulSpeed(), L = hov ? 12 : 16 * mul; if (S.ch.n < 1) { mvDry('mv'); return false; } if (S.ch.gap > 0) return false;
  D.d.copy(d); let room = dartRoom(D.d, L);
  for (let i = 0; i < 2 && room < 0.7 * L; i++) { // a slope or a wall met at an angle: go along it instead of stopping
    const k = D.d.dot(_wayN); if (k > -0.05 || k < -0.8) break; _dartD.copy(D.d); D.d.addScaledVector(_wayN, 0.12 - k).normalize(); const q = dartRoom(D.d, L); if (q < room + 1) { D.d.copy(_dartD); break; } room = q;
  }
  if (room < 2.5) { mvDry('mv'); return false; } useCh(S.ch); mvUsed(); // no room: nothing is spent
  const v0 = bird.vel.length(), T = hov ? 0.35 : 0.45, avg = hov ? L / T / mul : Math.max(L / T / mul, v0 + 10); // a dash is 12 m whatever the speed scale says
  D.hov = hov; D.T = D.t = T * Math.min(1, room / (avg * mul * T)); D.end = hov ? 2 : Math.max(v0, SPEC.vGlide) + 4; D.pk = Math.max(D.end, (avg - D.end / 3) * 1.5); D.last = 0; D.c.copy(hov || v0 < 2 ? D.d : _coneV.copy(bird.vel).normalize());
  ab.kick = Math.max(ab.kick, 0.45); if (hov) { sfx.fx('roll'); spawnRing(_ringN.copy(bird.pos).addScaledVector(D.d, -0.8), D.d, 0.8, 0.45, 0xbfe6ff); fxPuff(bird.pos, 0xdff1ff, 6, 4, 1, 0.45); } else fxPuff(bird.pos, 0x8fa6c8, 5, 2, 0.9, 0.8); // the swoop makes no sound
  return true;
}
// one physics step of a dart, called by physicsStep: it sets the speed itself, so it ends where it should at any frame rate
function dartStep(dt) {
  const D = ab.dart, v = bird.vel.length(); if (D.last && bird.vel.dot(D.c) < D.last * 0.55) { D.t = 0; return; } // hit something: let the bounce stand
  const k = 1 - D.t / D.T, s = lerp(D.pk, D.end, k * k); D.t -= dt;
  if (!D.hov && v > 1) { const a = D.c.angleTo(D.d); if (a > 1e-3) { _ringN.copy(D.c); if (a > 3) _ringN.add(_coneV.set(0, 0.1, 0)); D.c.lerpVectors(_ringN, D.d, Math.min(1, 10 * dt / a)).normalize(); } _rollV.copy(bird.vel).divideScalar(v); bird.q.premultiply(_dartQ.setFromUnitVectors(_rollV, D.c)); } // the body turns with the path, so the wings don't stall
  bird.vel.copy(D.c).multiplyScalar(s); D.last = s;
}
const _dartQ = new THREE.Quaternion(), _dartD = new THREE.Vector3(), _rollV = new THREE.Vector3();
// ---- taps: a dash needs a direction pressed and let go again while already hovering, so flying into a hover with W held, sliding and turning never dash
const TAP = { down: {}, q: null, qt: 0, sp: false, f: { on: false, rest: false, t: 0, pk: 0, x: 0, y: 0 } };
const mvHov = () => ab.skill.on && ab.hover > 0.3 && skillOf().id === 'hover' && bird.state === 'flying' && playing() && !HS.on;
const mvGlide = () => ab.skill.on && ab.silent > 0.15 && skillOf().id === 'silent' && bird.state === 'flying' && playing() && !HS.on;
const mvDir = c => { const K = HM.on ? hkeys : { fwd: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD' }; return c === K.fwd || c === 'ArrowUp' ? [1, 0] : c === K.back || c === 'ArrowDown' ? [-1, 0] : c === K.left || c === 'ArrowLeft' ? [0, -1] : c === K.right || c === 'ArrowRight' ? [0, 1] : null; };
addEventListener('keydown', e => { if (e.repeat) return; if (mvDir(e.code) && mvHov()) TAP.down[e.code] = e.timeStamp; if (e.code === (HM.on ? hkeys.up : 'Space') && mvGlide()) TAP.sp = true; }, true);
addEventListener('keyup', e => { const t = TAP.down[e.code]; if (t === undefined) return; if (e.timeStamp - t < 260 && mvHov()) { let f = 0, r = 0; for (const c in TAP.down) { const d = mvDir(c); if (d) { f += d[0]; r += d[1]; } delete TAP.down[c]; } if (f || r) { TAP.q = [f, r]; TAP.qt = clock; } } else delete TAP.down[e.code]; }, true); // two keys tapped together: one slanting dash. Timed by when the keys moved, not by when a slow frame got to them
function flick(dt) { // the same with the stick on a phone: a quick push that is let go at once
  const F = TAP.f, m = Math.hypot(touchState.x, touchState.y); if (!mvHov()) { F.on = F.rest = false; return; }
  if (!F.on && F.rest && m > 0.25) { F.on = true; F.t = F.pk = 0; } if (F.on) { F.t += dt; if (m > F.pk) { F.pk = m; F.x = touchState.x; F.y = touchState.y; } if (m <= 0.25) { F.on = false; if (F.t < 0.4 && F.pk > 0.6) { TAP.q = [F.y, F.x]; TAP.qt = clock; } } } F.rest = m <= 0.25;
}
function updateAbilities(dt) {
  if (HM.on) mvSync(); else mvTick(dt); // a match ticks its charges once a frame in hmFrame, also while you are dashing
  const fl = bird.state === 'flying' && playing(), Rl = ab.roll, S = ab.skill, sk = skillOf(), D = ab.dart;
  const K = (code, act) => HM.on ? hkOn(act) : keys.has(code);
  const hRoll = edge('rt', touchState.roll), hz = edge('z', K('KeyZ', 'zoom') || touchState.zoom);
  if (playing()) {
    if (edge('rl', K('KeyQ', 'rollL'))) doRoll(-1);
    if (edge('rr', K('KeyE', 'rollR'))) doRoll(1);
    if (hRoll) doRoll(touchState.x < -0.2 ? -1 : 1);
    if (hz) { zoom.on = !zoom.on; sfx.fx('zoom'); }
  }
  Rl.t = Math.max(0, Rl.t - dt);
  const xHeld = fl && (K('KeyX', 'brake') || touchState.brake);
  if (edge('x', xHeld)) sfx.fx('brake');
  ab.brake = damp(ab.brake, xHeld ? 1 : 0, 7, dt);
  const vHeld = fl && (K('KeyV', 'skill') || touchState.skill), vEdge = edge('v', vHeld);
  const wasOn = S.on; S.on = sk.hold && vHeld;
  const still = HM.on && xHeld && (ab.hover > 0.3 || bird.vel.length() < 14); // in a match, braking right down ends in a hover, so you can hold a place and aim
  if (HM.on && !xHeld && !S.on && ab.hover > 0.5 && fl) { axes(); bird.vel.addScaledVector(tmp.set(fwd.x, 0, fwd.z).normalize(), 6); ab.hover = 0.45; bird.climbT = 1.5; }
  ab.hover = damp(ab.hover, S.on && sk.id === 'hover' || still ? 1 : 0, 5, dt);
  ab.silent = damp(ab.silent, S.on && sk.id === 'silent' ? 1 : 0, 3, dt);
  ab.stealthK = lerp(1, 0.3, ab.silent);
  if (!HM.on && wasOn && !S.on && sk.id === 'hover' && bird.state === 'flying') { axes(); bird.vel.addScaledVector(tmp.set(fwd.x, 0, fwd.z).normalize(), 6); }
  if (!fl) { S.t = D.t = 0; TAP.q = null; }
  // hover dash and ghost swoop
  const spc = K('Space', 'up') || (HM.on ? !!hT.on.up : touchState.flap), spEdge = edge('sp', spc); flick(dt); if (D.t > 0 && D.hov && !S.on) { D.t = 0; bird.vel.multiplyScalar(0.4); }
  if (TAP.q && clock - TAP.qt > 0.3) TAP.q = null; if (TAP.q && D.t <= 0 && S.ch.gap <= 0) { const [f, r] = TAP.q, y = HM.on ? HM.me.yaw : yawOf(bird.q), d = tmp.set(Math.sin(y) * f - Math.cos(y) * r, 0, Math.cos(y) * f + Math.sin(y) * r).normalize(); TAP.q = null; startDart(true, d); }
  if ((TAP.sp || spEdge) && wasOn && mvGlide() && D.t <= 0) { axes(); if (startDart(false, mvAim(tmp))) S.mute = spc; } TAP.sp = false; // the press that swoops does not also flap
  if (S.mute) { if (spc && S.on) input.flap = HFL.flap = false; else S.mute = false; }
  if (S.t > 0) {
    S.t -= dt;
    if (sk.id === 'beat') { S.phase += dt * Math.PI * 2 / 0.45; S.beatT -= dt; if (S.beatT <= 0 && S.t > 0.1) { S.beats++; sfx.fx('beat'); S.beatT += 0.45; fxPuff(bird.pos, 0xe8f0ff, 3, 3, 1, 0.5);
      if (S.beats % 3 === 0 && mvKind() === 'harpy') { axes(); const d = mvAim(_coneV); if (d.dot(fwd) < 0.2) d.copy(fwd); bird.vel.addScaledVector(d, 14); spawnRing(_ringN.copy(bird.pos).addScaledVector(d, -1.5), d, 1.6, 0.6, 0xffc9a0); sfx.fx('roll'); ab.kick = Math.max(ab.kick, 0.8); } } } // Ironclaw's third beat lunges where you aim
  }
  if (fl && !sk.hold && vEdge && !(HM.on && HM.me.dragT > 0)) startSkill(sk);
  ab.kick = damp(ab.kick, 0, 3.2, dt);
  // mach: a boom every time the speed doubles past the speed of sound
  const fx = fl ? bird.fxSpeed : 0, mach = fx / 343; ab.mach = mach;
  const steps = [1, 2, 4, 8, 16, 32, 64]; let lvl = 0; while (lvl < steps.length && mach >= steps[lvl]) lvl++;
  if (lvl > ab.machLvl && fl) {
    sfx.fx('boom', Math.min(1, 0.55 + lvl * 0.1)); shake = Math.max(shake, 0.5 + lvl * 0.08); ab.flash = 1; ab.kick = 1;
    toast(lvl === 1 ? 'Mach 1 · faster than sound' : `Mach ${steps[lvl - 1]}`, 1.8);
    spawnRing(_ringN.copy(bird.pos).addScaledVector(travel.dir, -2), travel.dir, 2, 1.1, 0xffffff);
  }
  ab.machLvl = lvl;
  ab.ringT -= dt;
  if (fl && mach >= 1 && ab.ringT <= 0) { const dv = bird.vel.lengthSq() > 4 ? _coneV.copy(bird.vel).normalize() : _coneV.copy(fwd); spawnRing(_ringN.copy(bird.pos).addScaledVector(dv, -3), dv, 1.5 + Math.min(Math.log2(mach), 5) * 0.5, 0.9, mach > 8 ? 0xe2b8ff : 0xcfeaff); ab.ringT = clamp(0.5 / (1 + Math.log2(mach)), 0.1, 0.5); }
  zoom.k = damp(zoom.k, zoom.on ? zoom.want : 1, 6, dt);
}
// ---- charges on screen: a row of pips, the next one filling like a clock. Touched only when something changed
function drawPips(e, c, slot) {
  if (!e) return; if (!c) { if (e._k) { e.innerHTML = ''; e._k = 0; e.parentElement.classList.remove('none'); } return; }
  const g = c.n < c.max ? Math.round(clamp(1 - c.t / c.cd, 0, 1) * 16) : 0, k = 1 + c.max * 1e4 + c.n * 100 + g, dry = slot ? ab.dry[slot] : 0;
  if (e._k !== k) {
    if (e.children.length !== c.max) e.innerHTML = '<i></i>'.repeat(c.max); for (let i = 0; i < c.max; i++) { e.children[i].className = i < c.n ? 'f' : ''; e.children[i].style.setProperty('--f', i === c.n ? g * 6.25 + '%' : '0%'); }
    e.parentElement.classList.toggle('none', c.n < 1); if (e._c === c && c.n === e._n + 1) { e.children[e._n].animate?.([{ transform: 'scale(2.1)', background: '#fff' }, { transform: 'none' }], 380); e.parentElement.animate?.([{ filter: 'brightness(1.7)' }, { filter: 'none' }], 380); } e._k = k; e._n = c.n; e._c = c;
  }
  if (e._d !== dry) { if (e._d !== undefined) e.animate?.([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], 220); e._d = dry; }
}
const abPip = { mv: $('abPip'), roll: $('abRollP'), tmv: null, troll: null };
function drawAbil() { // the strip at the bottom of the screen, and the two phone buttons in Free flight
  mvSync(); const S = ab.skill, sk = skillOf(), M = MOVES[mvKind()], h = k => hkName(hkeys[k]);
  const n = sk.id === 'hover' ? `Hover (hold), tap ${HM.on ? h('fwd') + h('left') + h('back') + h('right') : 'WASD'} to dash` : sk.id === 'silent' ? `Silent glide (hold), ${HM.on ? h('up') : 'Space'} to swoop` : M.name; if (abDom.name.textContent !== n) abDom.name.textContent = n;
  drawPips(abPip.mv, S.ch, 'mv'); drawPips(abPip.roll, ab.roll.ch, 'roll'); abDom.sk.classList.toggle('on', S.on || S.t > 0); if (!isTouch || HM.on) return;
  if (!abPip.tmv) for (const [k, id] of [['tmv', 'tskill'], ['troll', 'troll']]) { const e = document.createElement('u'); e.className = 'chp'; $(id).append(e); abPip[k] = e; }
  const t = $('tskill').firstChild, w = { burst: 'BURST', beat: 'BEAT', hover: 'HOVER', silent: 'GLIDE' }[sk.id]; if (t.data !== w) t.data = w; drawPips(abPip.tmv, S.ch, 'mv'); drawPips(abPip.troll, ab.roll.ch, 'roll');
}
