// ================================================================ HERO MODE: you fly exactly as in Free flight
// Your bird runs through the same physics step, moves and keys as Free flight; only crashing is replaced by the arena's own walls and landings.
// Computer players, and anyone who picks "Hover" under Controls, use the simpler moveUnit in heroes_sim.js.
const HFL = { q: new THREE.Quaternion(), state: 'flying', kind: '', out: HV(), on: false, dt: 1 / 120, slide: 0, turn: 1.1, hov: 20, brk: 1.7, setup: k => hfSpec(k), dodge: d => doRoll(d) };
const _hfq = new THREE.Quaternion(), HFLY = { eagle: ['eagle', {}], harpy: ['eagle', { roll: 0.8, vFlap: 31 }], vulture: ['eagle', { roll: 0.8, vFlap: 31, vGlide: 18, flapForce: 72 }], falcon: ['falcon', {}], osprey: ['osprey', {}], owl: ['owl', { vFlap: 24, flapForce: 13 }] };
const hfWants = () => settings.hfly !== 'hover';
function hfSpec(kind) { // your hero's bird: weight, wings, speeds and special move
  if (HFL.kind === kind) return; HFL.kind = kind; const k = kind ? HFLY[kind] || HFLY.eagle : null; SPEC = k ? { ...SPECIES[k[0]], ...k[1] } : SPECIES[settings.species] || SPECIES.falcon; for (const q of ['m', 'S', 'flapForce', 'gMax', 'bodyCdA']) P[q] = SPEC[q];
  Object.assign(ab.skill, { t: 0, cd: 0, on: false }); ab.roll.t = ab.roll.cd = 0; ab.hover = ab.silent = ab.brake = 0; ab.boost = 1; ab.prev = {}; zoom.on = false; if (kind) abilKeys();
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
  if (!HM.frozenMe && u.alive && !u.dash) updateAbilities(dt); else ab.brake = ab.hover = 0; u.vel.copy(bird.vel);
}
// one simulation step, in place of moveUnit
function flyUnit(u, dt) {
  HM.frozenMe = !!(HM.over || HM.mode?.frozen?.(u)); if (!u.flyOk || HM.frozenMe) { // just came back, or waiting for the start: held in the air, then launched at gliding speed
    HFL.state = 'flying'; HFL.q.copy(headingQuat(u.yaw, 0)); bird.pull = null; bird.ext = 1; bird.flapAmp = HM.frozenMe ? damp(bird.flapAmp, 0.8, 5, dt) : 1; bird.flapPhase += dt * 6.283 * SPEC.beat; bird.tkAir = 0; bird.climbT = 2; bird.lastGamma = 0; bird.onWater = bird.perched = false; ab.hover = HM.frozenMe ? 1 : 0; input.pitch = input.roll = 0;
    if (HM.frozenMe) { u.vel.multiplyScalar(Math.exp(-6 * dt)); u.pos.addScaledVector(u.vel, dt); hitScenery(u, dt); u.perched = false; HFL.out.copy(u.vel); u.flyOk = 0; return; }
    aimVec(u, u.vel).multiplyScalar(SPEC.vGlide); u.flyOk = 1; HFL.out.copy(u.vel); }
  if (HFL.state === 'landed' && u.vel.distanceToSquared(HFL.out) > 12) { HFL.state = 'flying'; bird.flapAmp = 1; bird.ext = 1; } // knocked off your feet
  bird.state = HFL.state; bird.q.copy(HFL.q); bird.pos.copy(u.pos); bird.vel.copy(u.vel); HFL.u = u; HFL.on = true; const e0 = surv.energy, tgt = hunt.target, sH = u.stunT > 0; surv.energy = 1; hunt.target = null; input.strike = false; bird.safeT = 9;
  for (let left = dt; left > 1e-6 && u.alive;) { const h = Math.min(left, 1 / 120); left -= h; HFL.dt = h; updateTravel();
    let p = HFL.p, r = HFL.r; const walk = bird.state === 'landed' && Math.abs(r) < 0.05; aim.yaw = u.yaw; aim.pitch = u.pitch; if (!HFL.man || walk) { const a = autopilot(); r = a.r; p = bird.state === 'flying' ? a.p : walk ? p : 0; } HFL.slide = 0; if (ab.hover > 0.4 && bird.state === 'flying') { HFL.slide = sH ? 0 : HFL.r; p = HFL.p; r = clamp(-wrapPi(u.yaw - yawOf(bird.q)) * 2.6, -1, 1); } if (sH) p = r = 0;
    input.pitch = ramp(input.pitch, clamp(p, -1, 1), h); input.roll = ramp(input.roll, clamp(r, -1, 1), h); input.flap = HFL.flap && !sH; input.dive = HFL.dive && !sH; physicsStep(h);
    if (bird.state === 'landed') { hfPlace(u); hitScenery(u, h); bird.pos.x = u.pos.x; bird.pos.z = u.pos.z; if (HFL.top !== null && bird.perched && u.groundY < HFL.top - 1.5) bird.state = 'flying'; } }
  HFL.on = false; surv.energy = e0; hunt.target = tgt; u.pos.copy(bird.pos); u.vel.copy(bird.vel); HFL.state = bird.state; HFL.q.copy(bird.q);
  if (HFL.state === 'flying' && ab.brake > 0.3) { const kb = Math.exp(-HFL.brk * ab.brake * dt); u.vel.x *= kb; u.vel.z *= kb; if (u.vel.y < 0) u.vel.y *= kb; } // arenas are small: the brake bites harder than in Free flight
  if (HFL.state === 'flying' && ab.hover < 0.5) { axes(); const t = -HFL.turn * Math.sin(clamp(bankAngle(), -1.5, 1.5)) * dt; u.vel.applyAxisAngle(AY, t); HFL.q.premultiply(_hfq.setFromAxisAngle(AY, t)); } // and the same bank turns you tighter
  // what the fight does to your speed: slowing fields, a raised shield, a scope, or a burst of haste
  const k = u.hasteK * (u.slowT > 0 ? u.slowK : 1) * (u.barOn ? 0.8 : 1) * (1 - 0.45 * u.scope) * (HM.mode?.speedK?.(u) || 1), V = u.vel.length(); if (HFL.state === 'flying' && V > 1) { if (k < 1 && V > 9) u.vel.multiplyScalar(Math.exp(-(1 - k) * 1.7 * dt)); else if (k > 1 && V < SPEC.vFlap * k) u.vel.addScaledVector(u.vel, (k - 1) * 26 * dt / V); }
  const rush = u.rush > 0 && HFL.state === 'flying' && ab.brake < 0.2 && rushOn(u, dt); if (rush && V < u.rushV && V > 1) u.vel.addScaledVector(u.vel, 34 * dt / V);
  u.perched = HFL.state === 'landed'; u.thrust = input.flap ? 1 : 0; u.boosting = ab.skill.t > 0 || rush; u.stam = 1; u.idle = u.perched && !HFL.flap && Math.abs(bird.gs) < 0.2 ? u.idle + dt : 0; if (u.mvS) nhFlown(u, dt); HFL.out.copy(u.vel);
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
  V.flapA = u.perched ? bird.tkT > 0.12 ? 1 : 0 : beat ? 1 : bird.flapAmp; V.ph = beat ? sk.phase : bird.flapPhase; V.ext = bird.ext;
}
