// Hunting: animals notice you before they bolt, a catch struggles in your talons, and then it is yours to eat, take home or drop.
// ---- noticing. An animal looks up and freezes first; how long depends on the animal. Coming from behind, high and quiet gives you more time.
function sees(p, dx, dz, hd, R) { // dx, dz: from the bird to the animal
  if (hd > R * 1.35) return false; const a = Math.abs(wrapPi(Math.atan2(-dx, -dz) - (p.heading || 0))); return hd < R * 1.35 * (a > 2.2 ? 0.6 : a > 1.5 ? 0.85 : 1);
}
function wary(p, seen, dt) { // true when it has seen enough and runs
  if (seen) { if (!p.al) { p.al = 0; p.nerve = 0.3 + rand() * 0.45; } p.al += dt; if (p.al >= p.nerve) { p.al = 0; return true; } } else if (p.al) p.al = Math.max(0, p.al - dt * 0.6);
  return false;
}
const preyMood = p => p.mode === 'run' || p.mode === 'flee' || p.mode === 'fly' || p.mode === 'deep' || p.fleeT > 0 ? 'bolting' : p.al > 0 ? 'has seen you' : '';
const nearYaw = (from, to, max) => from + clamp(wrapPi(to - from), -max, max);

// ---- the catch
const PREY_KG = { bird: 0.3, rabbit: 1.5, fish: 0.9, fox: 4.5, duck: 1, mouse: 0.03, snake: 0.5 }, CARRY_K = { rabbit: 0.36, fox: 0.28, duck: 0.4, fish: 0.32 };
const CAR = { m: null, type: '', t: 0, live: 0, eat: 0, food: 0, pts: 0, load: 0, peck: 0, streak: 0, streakT: 0, stop: 0, falls: [] };
const PREY_MAKE = { bird: makePigeon, rabbit: makeRabbit, fox: makeFox, duck: makeDuck, mouse: makeMouse, snake: makeSnake, fish: makeFish };
const EAT_T = 4; // seconds on the ground to eat a catch
function strikeGrade(p, kmh) { // what made this a good strike
  const sur = !preyMood(p) || p.al > 0; let k = 1; const w = [];
  if (sur) { k *= 1.25; w.push('Ambush'); } if (kmh >= 150) { k *= 1.25; w.push('Stoop'); }
  CAR.streak = clock < CAR.streakT ? Math.min(CAR.streak + 1, 6) : 1; CAR.streakT = clock + 75; if (CAR.streak > 1) { k *= 1 + 0.1 * (CAR.streak - 1); w.push(`${CAR.streak} in a row`); }
  return { k, txt: w.join(' · ') };
}
function carryClear() { if (hunt.carry) hunt.carry.parent?.remove(hunt.carry); hunt.carry = null; CAR.m = null; CAR.load = 0; }
function carryStart(p, food, pts) {
  carryClear(); const m = PREY_MAKE[p.type](), c = m.g; c.scale.multiplyScalar((CARRY_K[p.type] || 0.45) / birdMesh.group.scale.x);
  c.position.set(0, p.type === 'fox' ? -0.45 : p.type === 'fish' ? -0.36 : -0.32, 0.05); birdMesh.body.add(c); hunt.carry = c; c.visible = true;
  Object.assign(CAR, { m, type: p.type, t: 0, live: { mouse: 1, bird: 1.6, fish: 5, snake: 3.5, fox: 3 }[p.type] || 2.4, gnd: 0, eat: 0, food, pts, load: clamp(PREY_KG[p.type] / SPEC.m, 0, 1.1), peck: 0, by: c.position.y });
  CAR.stop = 0.1; preySound(p.type);
  for (const q of prey) if (q !== p && q.alive && q.pos.distanceToSquared(p.pos) < 2025) { if (q.type === 'rabbit') { q.mode = 'run'; q.modeT = 2.5 + rand() * 2; q.heading = Math.atan2(q.pos.x - p.pos.x, q.pos.z - p.pos.z); q.zig = 0.5; } else if (q.type === 'mouse' && q.mode !== 'hide') { q.mode = 'run'; q.modeT = 1; } else if (q.type === 'herd') { q.herd.flee = Math.max(q.herd.flee, 2.5); q.herd.away.set(q.pos.x - p.pos.x, 0, q.pos.z - p.pos.z).normalize(); } } // the neighbours scatter
}
function preySound(t) { const s = sfx.prey; if (s) s(t); }
function poseCatch(m, type, t, k) { // k: 1 fighting, 0 limp
  const g = m.g, b = m.b || {}, w = Math.sin(t * 27) * k, w2 = Math.sin(t * 19 + 1) * k, hang = 1 - k, R = (n, x) => { if (b[n]) b[n].rotation.x = x; };
  if (type === 'bird' || type === 'duck') { g.rotation.set(0.25 * hang + w2 * 0.15, 0, Math.PI + w * 0.22); if (k > 0.05) flapWings(m, t * 34, 0.35 + 0.6 * k); else restWings(m, 0.35 + Math.sin(t * 3) * 0.03); return; }
  if (type === 'fish') { g.rotation.set(0.1 * hang, w * 0.45, w2 * 0.2); return; } // held head first, the way an osprey does
  if (type === 'snake') { m.segs.forEach((s, i) => { const u = i / 13; s.position.x = Math.sin(t * 13 - i * 0.7) * 0.16 * k * Math.min(1, i / 3); s.position.y = 0.04 - u * u * 0.5 * (0.55 + 0.45 * hang) + Math.sin(t * 9 - i * 0.5) * 0.05 * k; }); g.rotation.set(0, Math.PI / 2, 0); return; }
  g.rotation.set(w2 * 0.12 + 0.18 * hang, w * 0.16, w * 0.14);
  R('hL', 0.35 * hang + w * 0.9); R('hR', 0.45 * hang - w * 0.8); R('hkL', 0.2 * hang + Math.max(0, -w) * 0.9); R('hkR', 0.3 * hang + Math.max(0, w) * 0.9); R('fL', 0.3 * hang + w2 * 0.6); R('fR', 0.22 * hang - w2 * 0.6); R('head', 0.55 * hang + w2 * 0.35); R('tail', 0.4 * hang + w * 0.3);
}
const _cw = new THREE.Vector3();
function updateCarry(dt) {
  for (let i = CAR.falls.length - 1; i >= 0; i--) { // things you dropped
    const f = CAR.falls[i], g = f.m.g; f.t += dt;
    if (!f.down) {
      f.v.y -= 9.81 * dt; f.v.multiplyScalar(Math.exp(-0.25 * dt)); g.position.addScaledVector(f.v, dt); g.rotation.x += f.spin * dt; if (f.k > 0) poseLegs(f.m, f.t);
      const gh = terrainH(g.position.x, g.position.z), y = Math.max(gh, SEA); if (g.position.y <= y) { g.position.y = y; f.down = true; f.t = 0; g.rotation.set(0, f.yaw, f.k > 0 ? 0 : Math.PI / 2); if (gh < SEA) { spawnSplash(g.position, 0.4); f.t = 99; } else { spawnSplash(g.position, 0.25, true); if (f.k > 0 && f.v.y > -11) { freed(f); f.t = 99; } } }
    }
    if (f.down && f.t > 14) { g.parent?.remove(g); CAR.falls.splice(i, 1); }
  }
  if (!hunt.carry || !CAR.m) return;
  hunt.carry.getWorldPosition(_cw); creatureLod(hunt.carry, camera.position.distanceTo(_cw)); CAR.t += dt; const k = clamp((CAR.live - CAR.t) / 0.7, 0, 1) * (0.55 + 0.45 * Math.max(0, Math.sin(CAR.t * 5.2))); poseCatch(CAR.m, CAR.type, CAR.t, k);
  CAR.gnd = damp(CAR.gnd || 0, bird.state === 'landed' ? 1 : 0, 8, dt); // on the ground it lies in front of the beak
  hunt.carry.position.set(Math.sin(CAR.t * 23) * 0.025 * k, lerp(CAR.by - 0.03 * clamp((bird.gload || 1) - 1, 0, 3), CAR.type === 'fox' ? -0.2 : -0.13, CAR.gnd), lerp(0.05, 0.4, CAR.gnd));
  const landed = bird.state === 'landed' && !bird.onWater && !input.flap && Math.abs(bird.gs) < 0.6;
  if (landed && playing() && bird.landT > 0.5) { // eat: head down, tearing, a tuft every peck
    CAR.t = Math.max(CAR.t, CAR.live); CAR.eat += dt; CAR.peck -= dt; surv.food = Math.min(1, surv.food + CAR.food * dt / EAT_T); surv.energy = Math.min(1, surv.energy + 0.05 * dt);
    if (CAR.peck <= 0) { CAR.peck = 0.42 + Math.random() * 0.3; hunt.carry.getWorldPosition(_cw); spawnSplash(_cw, 0.1, CAR.type !== 'fish'); sfx.peck?.(); }
    if (CAR.eat >= EAT_T) { const home = bird.perched === 'nest', pts = Math.round(CAR.pts * (home ? 1 : 0.4)); hunt.score += pts; toast(`${home ? 'Brought home and eaten' : 'Eaten'} · +${pts}`, 2.4); sfx.step?.(); huntBest(); carryClear(); }
  }
}
function poseLegs(m, t) { const w = Math.sin(t * 25); if (m.wings) flapWings(m, t * 34, 0.9); else for (const n of ['hL', 'hR', 'fL', 'fR']) if (m.b?.[n]) m.b[n].rotation.x = w * (n[1] === 'L' ? 0.8 : -0.8); }
function huntBest() { if (!settings.bestHunt || hunt.score > settings.bestHunt) { settings.bestHunt = hunt.score; saveSettings(); } }
function carryDrop() {
  if (!hunt.carry || !CAR.m || !playing() || HM.on) return; const g = hunt.carry, m = CAR.m, k = clamp((CAR.live - CAR.t) / 0.7, 0, 1);
  g.getWorldPosition(_cw); const q = new THREE.Quaternion(), s = new THREE.Vector3(); g.getWorldQuaternion(q); g.getWorldScale(s); g.parent.remove(g); g.position.copy(_cw); g.quaternion.copy(q); g.scale.copy(s); world.add(g);
  if (m.wings && k > 0.05) { // a bird let go alive flies off
    const p = prey.find(p => !p.alive && p.type === CAR.type && p.respawnT < 1e4); if (p) { p.alive = true; p.pos.copy(_cw); p.vel.copy(bird.vel).multiplyScalar(0.6); p.fleeT = 4; if (p.type === 'duck') { p.mode = 'fly'; p.modeT = 6; } g.parent.remove(g); toast('It flies free', 1.6); hunt.carry = null; carryClear(); return; }
  }
  CAR.falls.push({ m, type: CAR.type, v: bird.vel.clone(), t: 0, k, spin: 2 + Math.random() * 3, yaw: yawOf(bird.q), down: false }); hunt.carry = null; carryClear(); toast(k > 0 ? 'Let go' : 'Dropped', 1.2);
}
function freed(f) { // still alive and not dropped from high up: it runs for it
  const p = prey.find(p => !p.alive && p.type === f.type); if (!p) return; p.alive = true; p.hidden = false; p.pos.copy(f.m.g.position); p.heading = f.yaw; p.mode = p.type === 'snake' ? 'flee' : 'run'; p.modeT = 4; p.zig = 0.6; f.m.g.visible = false; if (bird.pos.distanceTo(p.pos) < 200) toast('It got away', 1.6);
}
function drawCarry() {
  const e = $('carry'), on = !!hunt.carry && !!CAR.m && started && playing() && !HM.on && !kc.active; if (e.hidden === on) e.hidden = !on; if (!on) return;
  const eat = CAR.eat > 0, t = eat ? `Eating · ${Math.round(CAR.eat / EAT_T * 100)}%` : bird.state === 'landed' ? (bird.onWater ? 'Too wet to eat here' : 'Stand still to eat') : innerWidth < 640 ? 'Land to eat' : 'Land to eat, or take it to your nest';
  const s = preyName(CAR.type) + '|' + t; if (CAR.s === s) return; CAR.s = s; e.querySelector('b').textContent = preyName(CAR.type); e.querySelector('span').textContent = t; e.style.setProperty('--k', eat ? CAR.eat / EAT_T : 0);
}
$('carry').addEventListener('click', e => { e.stopPropagation(); carryDrop(); });
