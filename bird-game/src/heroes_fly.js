// ================================================================ HERO MODE: you fly exactly as in Free flight
// Every bird in a match, yours and the computer's, goes through the same physicsStep as Free flight, with that bird's own weight, wings and speeds. Nothing is added to the plain flying: only
// abilities change it, and only the osprey can hover. Crashing is replaced by the arena's own walls and landings. moveUnit in heroes_sim.js now only moves practice targets and test birds.
const HFL = { q: new THREE.Quaternion(), state: 'flying', kind: '', out: HV(), on: false, dt: 1 / 120, slide: 0, bot: false, setup: k => hfSpec(k), dodge: d => doRoll(d) };
const _hfq = new THREE.Quaternion(), HFLY = { eagle: 'eagle', harpy: 'eagle', vulture: 'eagle', falcon: 'falcon', osprey: 'osprey', owl: 'owl' }; // the harpy eagle and the vulture are not in Free flight: they fly as the golden eagle
const hfWear = sp => { SPEC = sp; for (const q of ['m', 'S', 'flapForce', 'gMax', 'bodyCdA', 'cd0', 'k']) P[q] = sp[q]; };
const HFOWN = {}, hfSp = k => HFOWN[k] || SPECIES[HFLY[k] || 'eagle']; // birds with wings of their own come with their hero
function hfSpec(kind) { // your hero's bird: weight, wings, speeds and special move
  if (HFL.kind === kind) return; HFL.kind = kind; hfWear(kind ? hfSp(kind) : SPECIES[settings.species] || SPECIES.falcon);
  mvStop(); ab.skill.on = false; ab.roll.t = 0; ab.hover = ab.silent = ab.brake = 0; ab.boost = 1; ab.prev = {}; zoom.on = false; if (kind) abilKeys();
}
const hfDodge = u => u === HM.me && u.fly && ab.roll.t > 0 && ab.roll.T - ab.roll.t < 0.4; // the first part of a roll cannot be hit
function abilKeys() { for (const [k, i] of [['skill', 0], ['rollL', 1], ['rollR', 2], ['brake', 3], ['view', 4], ['zoom', 5]]) { const e = $('abil').querySelectorAll('kbd')[i]; if (e) e.textContent = HM.on ? hkName(hkeys[k]) : 'VQEXGZ'[i]; } }
// once a frame: the same stick, flap and tuck as readInput() in Free flight, with the mouse always free to aim
function hfInput(u, dt) {
  hfSpec(u.H.kind); const n = a => hkOn(a) ? 1 : 0, T = isTouch ? hT.on : null, held = HS.on || !playing(); bird.state = HFL.state; bird.q.copy(HFL.q); bird.pos.copy(u.pos); bird.vel.copy(u.vel); updateTravel();
  let p = n('fwd') - n('back') + (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0) + touchState.y, r = n('right') - n('left') + (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0) + touchState.x; if (settings.invert) p = -p;
  const spare = !Object.values(hkeys).includes('Mouse2'); let flap = hkOn('up') || !!T?.up || gaze.live && gaze.flap, dive = hkOn('boost') || spare && keys.has('Mouse2') || !!T?.boost;
  if (T) { touchState.roll = !!T.roll; touchState.brake = !!T.down; touchState.skill = !!T.skill; touchState.zoom = !!T.zoom; }
  if (gaze.live && Math.abs(gaze.wink) > 0.16 && clock > gaze.winkCd && settings.eyeWink) { gaze.winkCd = clock + 1.2; doRoll(Math.sign(gaze.wink)); }
  if (held) { p = r = 0; flap = dive = false; }
  HFL.p = p; HFL.r = r; HFL.man = Math.abs(p) > 0.05 || Math.abs(r) > 0.05; HFL.flap = flap; HFL.dive = dive;
  if (!HM.frozenMe && u.alive && !u.dash) updateAbilities(dt); else mvIdle(dt); u.vel.copy(bird.vel);
}
// one simulation step, in place of moveUnit
function flyUnit(u, dt) {
  HM.frozenMe = !!(HM.over || HM.mode?.frozen?.(u)); if (!u.flyOk || HM.frozenMe) { // just came back, or waiting for the start: held in the air, then launched at gliding speed
    HFL.state = 'flying'; HFL.q.copy(headingQuat(u.yaw, 0)); bird.pull = null; bird.ext = 1; bird.flapAmp = bird.wAmp = HM.frozenMe ? damp(bird.flapAmp, 0.8, 5, dt) : 1; bird.flapPhase += dt * 6.283 * SPEC.beat; bird.tkAir = 0; bird.climbT = 2; bird.lastGamma = 0; bird.onWater = bird.perched = false; ab.hover = HM.frozenMe ? 1 : 0; input.pitch = input.roll = 0;
    if (HM.frozenMe) { u.vel.multiplyScalar(Math.exp(-6 * dt)); u.pos.addScaledVector(u.vel, dt); hitScenery(u, dt); u.perched = false; HFL.out.copy(u.vel); u.flyOk = 0; return; }
    aimVec(u, u.vel).multiplyScalar(SPEC.vGlide); u.flyOk = 1; HFL.out.copy(u.vel); }
  if (HFL.state === 'landed' && u.vel.distanceToSquared(HFL.out) > 12) { HFL.state = 'flying'; bird.flapAmp = bird.wAmp = 1; bird.ext = 1; } // knocked off your feet
  bird.state = HFL.state; bird.q.copy(HFL.q); bird.pos.copy(u.pos); bird.vel.copy(u.vel); HFL.u = u; HFL.on = true; const e0 = surv.energy, tgt = hunt.target, sH = u.stunT > 0; surv.energy = 1; hunt.target = null; input.strike = false; bird.safeT = 9;
  for (let left = dt; left > 1e-6 && u.alive;) { const h = Math.min(left, 1 / 120); left -= h; HFL.dt = h; updateTravel();
    let p = HFL.p, r = HFL.r; const walk = bird.state === 'landed' && Math.abs(r) < 0.05; aim.yaw = u.yaw; aim.pitch = u.pitch; if (!HFL.man && !(fpvOn() && bird.state === 'flying') || walk) { const a = autopilot(); r = a.r; p = bird.state === 'flying' ? a.p : walk ? p : 0; } HFL.slide = 0; if (ab.hover > 0.4 && bird.state === 'flying') { HFL.slide = sH ? 0 : HFL.r; p = HFL.p; r = clamp(-wrapPi(u.yaw - yawOf(bird.q)) * 2.6, -1, 1); } if (sH) p = r = 0;
    input.yaw = 0; input.pitch = fpvRamp(input.pitch, clamp(p, -1, 1), h); input.roll = fpvRamp(input.roll, clamp(r, -1, 1), h); input.flap = HFL.flap && !sH; input.dive = HFL.dive && !sH; physicsStep(h);
    if (bird.state === 'landed') { hfPlace(u); hitScenery(u, h); bird.pos.x = u.pos.x; bird.pos.z = u.pos.z; if (HFL.top !== null && bird.perched && u.groundY < HFL.top - 1.5) bird.state = 'flying'; } }
  HFL.on = false; surv.energy = e0; hunt.target = tgt; u.pos.copy(bird.pos); u.vel.copy(bird.vel); HFL.state = bird.state; HFL.q.copy(bird.q); if (u.mvS) nhFlown(u, dt);
  const rush = hfForces(u, dt, HFL.state === 'flying');
  u.perched = HFL.state === 'landed'; u.thrust = input.flap ? 1 : 0; u.boosting = ab.skill.t > 0 || rush; u.stam = 1; u.idle = u.perched && !HFL.flap && Math.abs(bird.gs) < 0.2 ? u.idle + dt : 0; HFL.out.copy(u.vel);
}
// what the fight does to a flying bird's speed: slowing fields, a raised shield, a scope, a burst of haste, or the tail wind out of the base
function hfForces(u, dt, fly) {
  const k = u.hasteK * (u.slowT > 0 ? u.slowK : 1) * (u.barOn ? 0.8 : 1) * (1 - 0.45 * u.scope) * (HM.mode?.speedK?.(u) || 1), V = u.vel.length(); if (fly && V > 1 && ab.hover < 0.5) { if (k < 1 && V > 9) u.vel.multiplyScalar(Math.exp(-(1 - k) * 1.7 * dt)); else if (k > 1 && V < SPEC.vFlap * k) u.vel.addScaledVector(u.vel, (k - 1) * 26 * dt / V); }
  const rush = u.rush > 0 && fly && ab.brake < 0.2 && rushOn(u, dt); if (rush && V < u.rushV && V > 1) u.vel.addScaledVector(u.vel, 34 * dt / V); return rush;
}
// ---- computer birds: the same physics with the bird's own copy of everything the step remembers between calls
const FB_K = ['state', 'flapPhase', 'flapAmp', 'wAmp', 'effort', 'ext', 'aoa', 'airspeed', 'fxSpeed', 'landY', 'onWater', 'perched', 'vario', 'lastGamma', 'flapping', 'gs', 'landT', 'tkT', 'tkAir', 'climbT', 'flare', 'gload', 'pull', 'safeT'], FB_A = ['boost', 'brake', 'hover', 'silent'], FB_I = ['pitch', 'roll', 'flap', 'dive', 'strike'];
const fbNew = () => ({ q: new THREE.Quaternion(), out: HV(), ok: false, top: null, B: { state: 'flying', flapPhase: 0, flapAmp: 0, wAmp: 0, effort: 0.5, ext: 1, aoa: 0, airspeed: 0, fxSpeed: 0, landY: 0, onWater: false, perched: false, vario: 0, lastGamma: 0, flapping: false, gs: 0, landT: 9, tkT: 0, tkAir: 0, climbT: 0, flare: 0, gload: 1, pull: null, safeT: 9 }, A: { boost: 1, brake: 0, hover: 0, silent: 0 }, I: { pitch: 0, roll: 0, flap: false, dive: false, strike: false }, skill: { t: 0, T: 1, phase: 0, on: false }, dart: { t: 0, T: 1, hov: false, pk: 0, end: 0, last: 0, d: HV(), c: HV() },
  yaw: 0, pitch: 0, flap: false, dive: false, brake: false, hover: false }); // the last six are its controls: where it wants to fly, and the keys it holds
const FB_S = { B: {}, A: {}, I: {}, q: new THREE.Quaternion(), pos: HV(), vel: HV() };
function flyBot(u, dt) {
  const f = u.fb ||= fbNew(), S = FB_S, me = HM.me === u, held = HM.over || HM.mode?.frozen?.(u);
  for (const k of FB_K) { S.B[k] = bird[k]; bird[k] = f.B[k]; } for (const k of FB_A) { S.A[k] = ab[k]; ab[k] = f.A[k]; } for (const k of FB_I) { S.I[k] = input[k]; input[k] = f.I[k]; } S.q.copy(bird.q); S.pos.copy(bird.pos); S.vel.copy(bird.vel);
  const sp0 = SPEC, sk0 = ab.skill, dt0 = ab.dart, as0 = settings.assist, e0 = surv.energy, tg0 = hunt.target, u0 = HFL.u, top0 = HFL.top, ay = aim.yaw, ap = aim.pitch;
  hfWear(hfSp(u.H.kind)); ab.skill = f.skill; ab.dart = f.dart; settings.assist = 'easy'; surv.energy = 1; hunt.target = null; input.strike = false; bird.safeT = 9; bird.pull = null; HFL.u = u; HFL.bot = true; HFL.top = f.top;
  if (held || !f.ok) { bird.state = 'flying'; f.q.copy(headingQuat(u.yaw, 0)); bird.ext = 1; bird.flapAmp = bird.wAmp = held ? 0.8 : 1; bird.tkAir = 0; bird.climbT = 2; bird.lastGamma = 0; bird.onWater = bird.perched = false; ab.hover = ab.brake = 0; input.pitch = input.roll = 0; f.skill.t = f.dart.t = 0; f.yaw = u.yaw; f.pitch = 0; }
  if (held) { bird.flapPhase += dt * 6.283 * SPEC.beat; u.vel.multiplyScalar(Math.exp(-6 * dt)); u.pos.addScaledVector(u.vel, dt); hitScenery(u, dt); u.perched = false; f.ok = false; }
  else {
    if (!f.ok) { aimVec(u, u.vel).multiplyScalar(SPEC.vGlide); f.ok = true; f.out.copy(u.vel); }
    if (bird.state === 'landed' && u.vel.distanceToSquared(f.out) > 12) { bird.state = 'flying'; bird.flapAmp = bird.wAmp = 1; bird.ext = 1; }
    bird.q.copy(f.q); bird.pos.copy(u.pos); bird.vel.copy(u.vel); const stun = u.stunT > 0, K = f.skill; aim.yaw = f.yaw; aim.pitch = f.pitch;
    ab.brake = damp(ab.brake, f.brake && !stun && bird.state === 'flying' ? 1 : 0, 7, dt); { const h = f.hover && !stun && u.H.kind === 'osprey' && bird.state === 'flying', was = K.on; K.on = h; ab.hover = damp(ab.hover, h ? 1 : 0, 5, dt); if (was && !h && bird.state === 'flying') { axes(); bird.vel.addScaledVector(tmp.set(fwd.x, 0, fwd.z).normalize(), 6); } }
    if (K.t > 0) { K.t -= dt; K.phase += dt * Math.PI * 2 / 0.45; if (u.H.kind === 'harpy' && K.lunge && K.t <= 0.32) { K.lunge = false; bird.vel.addScaledVector(f.dart.d, 14); } }
    for (let left = dt; left > 1e-6 && u.alive;) { const h = Math.min(left, 1 / 60 + 1e-6); left -= h; updateTravel(); let { r, p } = autopilot(); HFL.slide = 0; if (bird.state === 'landed') p = 0; if (ab.hover > 0.4 && bird.state === 'flying') { r = clamp(-wrapPi(u.yaw - yawOf(bird.q)) * 2.6, -1, 1); p = clamp(f.lift || 0, -1, 1); HFL.slide = f.slide || 0; } if (stun) p = r = 0;
      input.pitch = ramp(input.pitch, p, h); input.roll = ramp(input.roll, r, h); input.flap = f.flap && !stun && ab.hover < 0.4; input.dive = f.dive && !stun; physicsStep(h);
      if (bird.state === 'landed') { hfPlace(u); hitScenery(u, h); bird.pos.x = u.pos.x; bird.pos.z = u.pos.z; if (HFL.top !== null && bird.perched && u.groundY < HFL.top - 1.5) bird.state = 'flying'; } }
    u.pos.copy(bird.pos); u.vel.copy(bird.vel); f.q.copy(bird.q); if (u.mvS) nhFlown(u, dt); const rush = hfForces(u, dt, bird.state === 'flying'); u.perched = bird.state === 'landed'; u.thrust = input.flap ? 1 : 0; u.boosting = K.t > 0 || f.dart.t > 0 || rush; u.stam = 1; u.idle = 0; f.out.copy(u.vel); axes(); f.bank = bankAngle(); f.top = HFL.top; }
  for (const k of FB_K) { f.B[k] = bird[k]; bird[k] = S.B[k]; } for (const k of FB_A) { f.A[k] = ab[k]; ab[k] = S.A[k]; } for (const k of FB_I) { f.I[k] = input[k]; input[k] = S.I[k]; } bird.q.copy(S.q); bird.pos.copy(S.pos); bird.vel.copy(S.vel);
  hfWear(sp0); ab.skill = sk0; ab.dart = dt0; settings.assist = as0; surv.energy = e0; hunt.target = tg0; HFL.u = u0; HFL.top = top0; HFL.bot = false; aim.yaw = ay; aim.pitch = ap; updateTravel();
}
// thrown, dragged or dashing: the wings carry on from wherever that leaves the bird
function fbThrown(u, dt) { const f = u.fb ||= fbNew(), l = u.vel.length(); f.ok = true; f.B.state = 'flying'; f.B.ext = 1; f.A.hover = 0; f.skill.t = f.dart.t = 0; if (l > 2) f.q.slerp(headingQuat(Math.atan2(u.vel.x, u.vel.z), Math.asin(clamp(u.vel.y / l, -1, 1))), 1 - Math.exp(-12 * dt)); f.out.copy(u.vel); }
// a computer bird's own move, with the same numbers as startSkill and startDart
function fbMove(u, d) {
  const f = u.fb ||= fbNew(), id = MOVES[u.H.kind].id, D = f.dart, v0 = u.vel.length(); if (u.perched || id === 'hoverdash' && f.A.hover < 0.3 || !useCh(u.mv)) return; u.mvN = (u.mvN || 0) + 1;
  if (NHFB[id]) { NHFB[id](u, f, d); hmEv('move', { u, id }); return; }
  if (id === 'burst') { f.skill.t = f.skill.T = 1; _hfv.copy(u.vel).normalize(); u.vel.addScaledVector(_hfv, 12 * clamp((80 - v0) / 25, 0, 1)); }
  else if (id === 'beat') { f.skill.t = f.skill.T = 1.35; f.skill.phase = Math.PI / 2; f.skill.lunge = true; D.d.copy(d); if (u.H.kind === 'vulture') mvLift(u); }
  else { const hov = id === 'hoverdash', L = hov ? 12 : 16, T = hov ? 0.35 : 0.45, avg = hov ? L / T : Math.max(L / T, v0 + 10); D.hov = hov; D.t = D.T = T; D.end = hov ? 2 : Math.max(v0, SPECIES.owl.vGlide) + 4; D.pk = Math.max(D.end, (avg - D.end / 3) * 1.5); D.last = 0; D.d.copy(d); D.c.copy(hov || v0 < 2 ? d : _hfv.copy(u.vel).divideScalar(v0)); if (!hov) u.quietT = 1.6; }
  u.mvS = { id, t: id === 'beat' ? 1.35 : id === 'burst' ? 1 : D.T, d: D.d.clone() }; hmEv('move', { u, id });
}
const _hfv = HV();
// a computer bird on screen: its body goes where it is flying, its head and guns where it is aiming
function fbPose(u, V, g) {
  const f = u.fb, d = _uv.set(0, 0, 1).applyQuaternion(f.q); V.yaw = Math.atan2(d.x, d.z); V.pitch = Math.asin(clamp(d.y, -1, 1)); V.roll = f.bank || 0; V.hov = f.A.hover; g.quaternion.copy(f.q); if (V.kick > 0.01) g.rotateX(-V.kick * 0.13); const beat = f.skill.t > 0 && MOVES[u.H.kind].id === 'beat';
  abilityXform(g, 0, 1, u.perched ? 0 : -0.6 * f.A.hover - 0.42 * f.A.brake - 0.6 * f.B.flare * (1 - f.A.brake)); V.flapA = u.perched ? 0 : beat ? 1 : f.B.wAmp; V.ph = beat ? f.skill.phase : f.B.flapPhase; V.ext = f.B.ext;
}
const hfPlace = u => { u.pos.copy(bird.pos); u.vel.copy(bird.vel); };
// called by physicsStep after every small move: arena walls instead of crashing, and the usual slow touch-down
function heroHit(dt) {
  const u = HFL.u, v0 = bird.vel.length(), low = bird.vel.y; hfPlace(u); hitScenery(u, dt); const fl = u.groundY, foot = 0.3 * u.H.scale, v1 = u.vel.length(); bird.pos.copy(u.pos); bird.vel.copy(u.vel);
  if (v1 < v0 * 0.55 && v0 > 6 && bird.pos.y > fl + foot + 0.3) { axes(); const q = _hs.copy(fwd).setY(0).normalize(); bird.vel.addScaledVector(q, -3.5).y += 2.5; bird.q.slerp(headingQuat(yawOf(bird.q), 0.15), 0.5); } // flew nose first into a wall: pushed back off it, wings level
  if (bird.pos.y > fl + foot + 0.02) return;
  const ter = Math.max(terrainH(bird.pos.x, bird.pos.z), SEA), water = fl <= SEA + 0.02, top = fl > ter + 0.4;
  if (v0 < vLand() + 2 && low <= 0.5 && !input.flap && !input.dive) { HFL.top = top ? fl : null; landAt(fl, water, top ? 'roof' : false); return; }
  bird.vel.y = Math.max(bird.vel.y, input.flap ? 2 : 0.6); axes(); if (fwd.y < 0.05) bird.q.slerp(headingQuat(yawOf(bird.q), 0.12), 1 - Math.exp(-10 * dt)); // too fast to land: skim along, nose up
  bird.vel.multiplyScalar(Math.exp(-(water ? 0.9 : 0.6) * dt));
}
// your bird on screen, posed the way updateBirdVisual poses it
function hfPose(u, V, g, dt) {
  const f = _uv.set(0, 0, 1).applyQuaternion(HFL.q), sk = ab.skill, beat = sk.t > 0 && skillOf().id === 'beat'; V.yaw = Math.atan2(f.x, f.z); V.pitch = Math.asin(clamp(f.y, -1, 1)); g.quaternion.copy(HFL.q); bird.q.copy(HFL.q); axes(); V.roll = bankAngle(); V.hov = ab.hover;
  if (V.kick > 0.01) g.rotateX(-V.kick * 0.13); abilityXform(g, ab.roll.t > 0 ? 1 - ab.roll.t / ab.roll.T : 0, ab.roll.dir, u.perched ? 0 : -0.6 * ab.hover - 0.42 * ab.brake - 0.6 * bird.flare * (1 - ab.brake) + (beat ? -0.25 * Math.max(0, Math.sin(sk.phase)) : 0));
  V.flapA = u.perched ? bird.tkT > 0.12 ? 1 : 0 : beat ? 1 : bird.wAmp; V.ph = beat ? sk.phase : bird.flapPhase; V.ext = bird.ext;
}
