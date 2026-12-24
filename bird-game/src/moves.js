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
  falcon: { id: 'burst', name: 'Power burst', hold: false, cd: 7 },
  eagle: { id: 'beat', name: 'Heavy wingbeats', hold: false, cd: 5 },
  osprey: { id: 'hover', name: 'Hover (hold)', hold: true, cd: 0 },
  owl: { id: 'silent', name: 'Silent glide (hold)', hold: true, cd: 0 }
};
const skillOf = () => HM.on && HM.me && SKILLS[HM.me.H.kind] || SKILLS[SPEC.kind] || SKILLS.falcon; // the hawk and the gull of the fights borrow another bird's wings, not its move
const BOOST_RATE = { off: 0, normal: Math.LN2 / 4, fast: Math.LN2 / 2, insane: Math.LN2 / 1 };
const ab = { boost: 1, roll: { t: 0, T: 0.6, dir: 1, cd: 0 }, brake: 0, hover: 0, silent: 0, stealthK: 1, kick: 0, flash: 0, mach: 0, machLvl: 0, ringT: 0, skill: { t: 0, T: 1, cd: 0, phase: 0, beatT: 0, on: false }, prev: {} };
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
function doRoll(dir) {
  const Rl = ab.roll;
  if (bird.state !== 'flying' || Rl.t > 0 || clock < Rl.cd) return;
  Rl.T = clamp(0.62 / Math.sqrt(SPEC.roll), 0.5, 0.95); Rl.t = Rl.T; Rl.dir = dir; Rl.cd = clock + Rl.T + (HM.on ? 1.8 : 0.6);
  axes(); bird.vel.addScaledVector(right, dir * 13); // a real sidestep: 13 m/s out of a bite, a ram or a tree trunk
  fxPuff(bird.pos, 0xdff1ff, 8, 5, 1.1, 0.6);
  sfx.fx('roll'); ab.kick = Math.max(ab.kick, 0.35);
}
function startSkill(sk) {
  const S = ab.skill; S.cd = clock + sk.cd; axes();
  if (sk.id === 'burst') {
    S.T = 1.0; S.t = S.T; const d = bird.vel.lengthSq() > 4 ? _coneV.copy(bird.vel).normalize() : _coneV.copy(fwd);
    bird.vel.addScaledVector(d, 12);
    spawnRing(_ringN.copy(bird.pos).addScaledVector(d, -1.5), d, 1.5, 0.8, 0xffe2a8);
    fxPuff(bird.pos, 0xffd9a0, 10, 8, 1.3, 0.7); sfx.fx('boost'); shake = Math.max(shake, 0.3); ab.kick = 1;
  } else if (sk.go) sk.go(S); else if (sk.id === 'beat') {
    S.T = 1.35; S.t = S.T; S.phase = Math.PI / 2; S.beatT = 0; ab.kick = 0.5;
  }
}
function updateAbilities(dt) {
  const fl = bird.state === 'flying' && playing(), Rl = ab.roll, S = ab.skill, sk = skillOf();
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
  if (!fl) { S.t = 0; }
  if (S.t > 0) {
    S.t -= dt;
    if (sk.id === 'beat') { S.phase += dt * Math.PI * 2 / 0.45; S.beatT -= dt; if (S.beatT <= 0) { sfx.fx('beat'); S.beatT = 0.45; fxPuff(bird.pos, 0xe8f0ff, 3, 3, 1, 0.5); } }
  }
  if (fl && !sk.hold && vEdge && S.t <= 0 && clock >= S.cd) startSkill(sk);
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
