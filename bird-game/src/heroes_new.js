// ================================================================ HERO MODE: two heroes who joined later, Snare and Squall. Rules first, then computer players, online, armour, and what you see and hear
// Everything they leave in the world (wire, cage, wind wall, rising air) is a zone, so it ends with the round, the match and its own clock like the other fields do
Object.assign(HEROES, {
  snare: { name: 'Snare', bird: 'Ferruginous hawk', kind: 'hawk', role: 'damage', scale: 1.7, r: 1.05, hp: 225, armor: 0, shield: 0, spd: 19, boost: 1.5, acc: 40, dive: 16, wave: 3, line: 'She measured every way out before you came in.',
    gun: { id: 'bolts', name: 'Net carbine', type: 'proj', dmg: 13, burst: 3, rest: 0.34, rate: 14, mag: 27, reload: 1.45, speed: 165, spread: 0.009, life: 0.5, pr: 0.24, kick: 0.35 },
    a1: { id: 'net', name: 'Net shot', cd: 9, dmg: 15, text: 'Slows whoever it hits for 2 seconds and stops their movement moves for 1.' },
    a2: { id: 'wire', name: 'Tripwire', cd: 10, dmg: 45, text: 'Aim at a surface to string a wire to the next one. The first enemy through is hurt, slowed and marked.' },
    ult: { id: 'lockdown', name: 'Lockdown', cost: 1550, hp: 350, r: 12, life: 4, text: 'A cage where you aim, for 4 seconds. Enemies inside cannot leave or use moves. Its core can be shot.' }, pass: { name: 'Easy prey', text: 'Bolts do 15% more to anyone slowed.' } },
  squall: { name: 'Squall', bird: 'Herring gull', kind: 'gull', role: 'support', scale: 1.6, r: 1.0, hp: 200, armor: 0, shield: 0, spd: 19, boost: 1.45, acc: 40, dive: 12, wave: 3, line: 'Bad weather is only a matter of whose side it is on.',
    gun: { id: 'gust', name: 'Gust caster', type: 'proj', dmg: 20, heal: 27, crit: 1, push: 2.6, rate: 3.5, mag: 20, reload: 1.35, speed: 92, spread: 0.008, life: 0.48, pr: 0.45, hpr: 1.15, kick: 0.3 },
    a1: { id: 'tailwind', name: 'Tailwind', cd: 8, heal: 45, r: 18, text: 'A blast of wind ahead of you. Heals and speeds up teammates, throws enemies back.' },
    a2: { id: 'windwall', name: 'Wind wall', cd: 12, text: 'A wall of wind for 4 seconds. It bends enemy projectiles aside and halves other enemy fire.' },
    ult: { id: 'updraft', name: 'Updraft', cost: 1550, hps: 40, r: 18, life: 5, text: 'Rising air lifts your team, heals 40 a second for 5 seconds and refills every movement move.' }, pass: { name: 'Lee side', text: 'Healing a teammate heals you for a quarter as much.' } }
});
HWAVE = 3;
MOVES.hawk = { id: 'kick', name: 'Wall kick', max: 3, cd: 5 }; MOVES.gull = { id: 'hop', name: 'Updraft hop', max: 3, cd: 5 };
Object.assign(HTUNE.knockout, { snare: 1, squall: 1 }); Object.assign(HTUNE.control, { snare: 1, squall: 1 }); Object.assign(HTUNE.escort, { snare: 1, squall: 1 });
HFOWN.hawk = { ...SPECIES.osprey, roll: 1.0, m: 1.75, vFlap: 33, vGlide: 18, flapForce: 33, beat: 2.9 }; HFOWN.gull = { ...SPECIES.osprey, roll: 1.15, m: 1.15, S: 0.25, vFlap: 31, vGlide: 15, flapForce: 22, beat: 3.0 }; // a hawk is quick on the turn, a gull is light and floats. Neither can hover
// the computer birds' version of the two moves (fbMove spends the charge)
const NHFB = { kick(u, f, d) { const v = kickVel(u, d); u.vel.copy(v); f.q.premultiply(_hfq.setFromUnitVectors(_nh2.copy(f.out).lengthSq() > 1 ? _nh2.normalize() : _nh2.copy(d), _nh3.copy(v).normalize())); f.q.slerp(headingQuat(Math.atan2(v.x, v.z), Math.asin(clamp(v.y / v.length(), -1, 1))), 0.75); u.mvS = { id: 'kick', t: 0.3, d: d.clone() }; }, hop(u) { u.mvS = { id: 'hop', t: NHOP, d: HV(0, 1, 0) }; } };
const NHDASH = { slam: 1, stoop: 1, burner: 1 }, NHFLOW = 3.5, NHTALL = 2.6; // dive abilities a net stops; half the width and height of a wind wall
const _nh1 = HV(), _nh2 = HV(), _nh3 = HV(), _nh4 = HV();
// ---------------------------------------------------------------- Snare's gun: three bolts to a pull, and a pull always finishes
const burstOn = u => u.bst > 0 && HM.t - u.bstT < 0.2;
function burstNext(u, g) { u.bst = (burstOn(u) ? u.bst : g.burst) - 1; u.bstT = HM.t; if (!u.bst) u.fireT += g.rest; }
const burstRest = u => !!u.H.gun.burst && u.bst !== u.H.gun.burst - 1; // online, one message carries the whole pull
function burstNet(u, dt) { u.bstW = (u.bstW ?? 0.07) - dt; if (u.bstW > 0) return; const c = u.cmd; u.bstW = undefined; if (!u.alive || !c.aimPt) { u.bst = 0; return; } u.fireT = 0; u.ammo = 9; u.reloadT = 0; c.fire = true; fireGun(u, 0); c.fire = false; }
// what each new shot does when it lands. s shot, T trace, at place, n surface direction
const NHIT = {
  bolts(s, T, at) { if (T.u) hitUnit(s.u, s.g, s.g.dmg * (T.u.slowT > 0 ? 1.15 : 1), T, 'bolts'); else if (T.bar) hurtBarrier(T.bar, s.g.dmg, s.u, at); else if (T.zone) hurtZone(T.zone, s.g.dmg, s.u); },
  gust(s, T, at) { const g = s.g; if (T.u && !foes(T.u, s.u)) { const q = heal(T.u, g.heal, s.u); if (q > 0) heal(s.u, q * 0.25, null); } else if (T.u) { T.crit = false; const t = T.u, v = _nh1.copy(s.v).normalize(); if (hurt(t, g.dmg, s.u, { kind: 'gust' }) && t.alive) push(t, v.x * g.push, v.y * g.push + 0.6, v.z * g.push); } else if (T.bar) hurtBarrier(T.bar, g.dmg, s.u, at); else if (T.zone) hurtZone(T.zone, g.dmg, s.u); },
  net(s, T, at) { if (T.u) { const t = T.u; if (s.u.own && t.own && hfDodge(t)) return; T.crit = false; hurt(t, HEROES.snare.a1.dmg, s.u, { kind: 'net' }); if (s.u.own) netHit(t, s.u); } else if (T.bar) hurtBarrier(T.bar, 30, s.u, at); else if (T.zone) hurtZone(T.zone, 30, s.u); }
};
// held up in a net, or by a wire: slow for a while, and no movement move. An ultimate already under way tears straight through
function netHit(t, u, wire) {
  if (!t.alive || t.protT > 0) return; if (!t.own) { HM.sendNet?.(t, u, wire); return; } if (t.rampT > 0 || t.channel || t.dash && t.dash.k === 'sonic') { hmEv('ping', { u: t }); return; }
  if (t.dash && !wire) { t.dash = null; t.vel.multiplyScalar(0.35); } t.slowT = Math.max(t.slowT, wire ? 1.6 : 2); t.slowK = Math.min(t.slowK || 1, 0.55);
  if (wire) { t.markT = Math.max(t.markT, 4); t.wireT = 4; } else { t.snagT = 1; mvHold(t, 1); } t.hits.set(u.id, HM.t); hmEv('netted', { u: t, by: u, wire: !!wire });
}
// no charge can be spent for a moment, and a move half done ends here. The person's own bird keeps its rolls and darts in ab
function mvHold(t, s) { t.mvS = null; t.mv.gap = Math.max(t.mv.gap, s); if (t.ch1) t.ch1.gap = Math.max(t.ch1.gap, s); if (t === HM.me && t.fly && !HM.sim) { ab.skill.t = 0; if (ab.dart) ab.dart.t = 0; const c = ab.roll.ch; if (c) c.gap = Math.max(c.gap, s); else ab.roll.cd = Math.max(ab.roll.cd, clock + s); } }
const nhHeld = (u, id) => !!NHDASH[id] && u.snagT > 0;

// ---------------------------------------------------------------- tripwire: from the surface you aim at to the best one within 14 m of it
const wireOk = k => k !== 'cart' && k !== 'water' && k !== ''; // the cart rolls away and water holds nothing
// shortest distance between two straight pieces, a..b and c..d
function segGap(a, b, c, d) { const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = d.x - c.x, vy = d.y - c.y, vz = d.z - c.z, wx = a.x - c.x, wy = a.y - c.y, wz = a.z - c.z, A = ux * ux + uy * uy + uz * uz, B = ux * vx + uy * vy + uz * vz, C = vx * vx + vy * vy + vz * vz, D = ux * wx + uy * wy + uz * wz, E = vx * wx + vy * wy + vz * wz, q = A * C - B * B; let s = A < 1e-6 || q < 1e-6 ? 0 : clamp((B * E - C * D) / q, 0, 1), t = C < 1e-6 ? 0 : clamp((B * s + E) / C, 0, 1); if (A > 1e-6) s = clamp((B * t - D) / A, 0, 1); return Math.hypot(wx + ux * s - vx * t, wy + uy * s - vy * t, wz + uz * s - vz * t); }
function wireFind(u) {
  const o = eyeOf(u, HV()), a = aimVec(u, HV()), sd = hmRight(u, HV()), up = HV().crossVectors(sd, a), d = HV(), A = HV(), n = HV(), e = HV(), m = HV(), N = u.bot ? 9 : 7, cone = u.bot ? 0.75 : 0.13; let best = null, bs = -1e9;
  for (let i = 0; i < N; i++) { const q = i * 2.4, w = cone * Math.sqrt(i / N); d.copy(a).addScaledVector(sd, Math.cos(q) * w).addScaledVector(up, Math.sin(q) * w * 0.7).normalize(); const L = hmBlock(o, d, 28, false); if (L >= 28 || L < 1.2 || !wireOk(HB.kind)) continue; A.copy(o).addScaledVector(d, L); n.copy(HB.n); if (A.y < SEA + 0.3) continue; const A1 = A.clone().addScaledVector(n, 0.12), nA = n.clone(); A.addScaledVector(n, 0.4);
    for (let k = 0; k < 18; k++) { const y = 1 - (k + 0.5) / 9, r = Math.sqrt(1 - y * y), p = k * 2.39996; e.set(Math.cos(p) * r, y * 0.7, Math.sin(p) * r).normalize(); if (e.dot(n) < 0.12) continue; const M = hmBlock(A, e, 14, false); if (M >= 14 || M < 2.6 || !wireOk(HB.kind)) continue; const nB = HB.n.clone(), B1 = A.clone().addScaledVector(e, M - 0.12); if (B1.y < SEA + 0.2 || nB.dot(nA) > 0.93 && M < 5) continue;
      m.copy(A1).lerp(B1, 0.5); const cl = Math.min(m.y - hmFloor(m.x, m.y, m.z), LAND.length ? landD(m.x, m.y, m.z) : 9, 3); if (cl < 0.7) continue; const s = Math.min(M, 11) * 0.5 + cl * 3 - Math.abs(e.dot(d)) * 4 - i * (u.bot ? 0.3 : 1.6) - Math.abs(m.y - u.pos.y) * 0.12; if (s > bs) { bs = s; best = { A: A1, B: B1, nA, nB }; } } }
  return best;
}
function wirePut(u, w) { for (const z of HM.zones) if (z.k === 'wire' && z.u === u) z.life = 0; const z = { k: 'wire', team: u.team, u, hero: u.hero, pos: w.A.clone().lerp(w.B, 0.5), A: w.A, B: w.B, nA: w.nA, nB: w.nB, r: 0, life: 30, t: 0, chk: 0.5, id: HM.nextId++ }; HM.zones.push(z); return z; }
// still tied at both ends, and nothing standing in it? A wall that has gone or the cart rolling through takes the wire with it
function wireHolds(z) { if (z.nA) for (const [p, n] of [[z.A, z.nA], [z.B, z.nB]]) if (hmBlock(_nh1.copy(p).addScaledVector(n, 0.5), _nh2.copy(n).negate(), 1.4, false) >= 1.4) return false; _nh2.subVectors(z.B, z.A); const L = _nh2.length(); _nh2.divideScalar(L); return hmBlock(_nh1.copy(z.A).addScaledVector(_nh2, 0.5), _nh2, L - 1, false) >= L - 1; }
function stepWire(z, dt) {
  if (!z.u.own || z.t < 0.5) return; if ((z.chk -= dt) <= 0) { z.chk = 0.5; if (!wireHolds(z)) { z.life = 0; hmEv('wireHit', { u: z.u, t: null, z }); return; } }
  for (const t of HM.units) { if (!t.alive || !foes(t, z.u) || t.protT > 0 || t.pos.distanceToSquared(z.pos) > 300) continue; _nh1.copy(t.pos).addScaledVector(t.vel, -dt); if (segGap(_nh1, t.pos, z.A, z.B) > t.H.r * 0.7 + 0.2 || t.own && hfDodge(t)) continue; z.life = 0; hmEv('wireHit', { u: z.u, t, z }); hurt(t, HEROES.snare.a2.dmg, z.u, { kind: 'wire' }); netHit(t, z.u, true); return; }
}
// ---------------------------------------------------------------- the cage
// where it closes: under the crosshair, pulled off the wall and the floor, and never hanging outside the arena
function cageSpot(u) { const o = eyeOf(u, HV()), d = aimVec(u, HV()), L = hmBlock(o, d, 42), c = o.clone().addScaledVector(d, L >= 42 ? 42 : Math.max(0, L - 4)); for (const t of HM.units) if (t.alive && foes(t, u) && !cloaked(t)) { _nh1.subVectors(t.pos, o); const q = _nh1.dot(d); if (q > 4 && q < Math.min(L, 42) && _nh1.addScaledVector(d, -q).length() < 7) { c.copy(o).addScaledVector(d, q); break; } } // someone near the line of the shot: close on them, not on the hill behind
  c.y = clamp(c.y, hmFloor(c.x, c.y, c.z) + 2.5, HM.C.y + HM.ceil - 9); return cageIn(c); }
function cageIn(c) { const x = c.x - HM.C.x, z = c.z - HM.C.z, r = Math.hypot(x, z), m = HM.R - 14; if (r > m) { c.x = HM.C.x + x / r * m; c.z = HM.C.z + z / r * m; } return c; }
function cagePut(u, c) { const L = HEROES.snare.ult, z = { k: 'cage', team: u.team, u, hero: u.hero, pos: c, r: L.r, hp: L.hp, life: L.life + 0.35, t: 0, held: new Set(), id: HM.nextId++ }; HM.zones.push(z); return z; }
function stepCage(z, dt) {
  if (z.t < 0.35) return; const shut = !z.shut; z.shut = true;
  for (const t of HM.units) {
    if (!t.own || !foes(t, z.u)) continue; if (!t.alive || t.protT > 0 || t.dragT > 0) { z.held.delete(t); continue; } _nh1.subVectors(t.pos, z.pos); const d = _nh1.length(), R = z.r - t.H.r * 0.6;
    if (!z.held.has(t)) { if (d < R || shut && d < z.r + 0.5) z.held.add(t); else continue; } else if (d > z.r + 7) { z.held.delete(t); continue; } // carried off by something stronger
    mvHold(t, 0.12); if (d <= R) continue; _nh1.divideScalar(d); t.pos.copy(z.pos).addScaledVector(_nh1, R); const v = t.vel.dot(_nh1); if (v > 0) { t.vel.addScaledVector(_nh1, -v * 1.25); if (t.dash) t.dash.wall = true; if (v > 6) hmEv('cageHit', { u: t, z, p: t.pos.clone() }); }
    { const y = hmFloor(t.pos.x, t.pos.y + 1, t.pos.z) + 0.3 * t.H.scale; if (t.pos.y < y) t.pos.y = y; } if (LAND.length) { const q = landD(t.pos.x, t.pos.y, t.pos.z), r = t.H.r * 0.72; if (q < r) { landN(t.pos.x, t.pos.y, t.pos.z, _nh2); t.pos.addScaledVector(_nh2, Math.min(r - q, 2)); } } // the wire never presses anybody into the rock
    if (t.fly && t === HM.me && !HM.sim && t.vel.lengthSq() > 4 && !t.perched) { const l = t.vel.length(); HFL.q.slerp(headingQuat(Math.atan2(t.vel.x, t.vel.z), Math.asin(clamp(t.vel.y / l, -1, 1))), 0.35); } }
}
// ---------------------------------------------------------------- wind wall
// does the way from a to b go through an enemy's wind? Gives the wall, or null
function windAcross(team, a, b) { for (const z of HM.zones) { if (z.k !== 'windwall' || z.team === team || z.t < 0.12) continue; const n = z.n, s = (a.x - z.pos.x) * n.x + (a.y - z.pos.y) * n.y + (a.z - z.pos.z) * n.z, e = (b.x - z.pos.x) * n.x + (b.y - z.pos.y) * n.y + (b.z - z.pos.z) * n.z; if (s * e > 0 || s === e) continue; const k = s / (s - e), x = lerp(a.x, b.x, k) - z.pos.x, y = lerp(a.y, b.y, k) - z.pos.y, w = lerp(a.z, b.z, k) - z.pos.z; const q = x * z.s.x + y * z.s.y + w * z.s.z, h = x * z.up.x + y * z.up.y + w * z.up.z; if (Math.abs(q) < NHFLOW && Math.abs(h) < NHTALL) { windAcross.q = q; return z; } } return null; }
const windCut = (u, a, b) => HM.nWind && windAcross(u.team, a, b) ? 0.5 : 1;
// a shot in flight: bent out towards the nearer edge of the wall and a little up
function windShot(s, dt) { if (!HM.nWind || s.k === 'mine' && s.t > 1) return s; const z = windAcross(s.team, s.p, _nh1.copy(s.p).addScaledVector(s.v, dt)); if (!z || s.bent === z.id) return s; s.bent = z.id; const l = s.v.length(), k = windAcross.q < 0 ? -1 : 1; s.v.multiplyScalar(0.3 / l).addScaledVector(z.s, k * 0.9).addScaledVector(z.up, 0.28).normalize().multiplyScalar(l * 0.85); hmEv('bent', { p: s.p.clone(), v: s.v.clone(), k: s.k, z }); return s; }
function windPut(u, c, d) { const s = HV(-d.z, 0, d.x); if (s.lengthSq() < 1e-3) s.set(1, 0, 0); s.normalize(); for (const z of HM.zones) if (z.k === 'windwall' && z.u === u) z.life = 0; HM.zones.push({ k: 'windwall', team: u.team, u, hero: u.hero, pos: c, n: d, s, up: HV().crossVectors(s, d).normalize(), r: 0, life: 4, t: 0, id: HM.nextId++ }); if (HM.zones.at(-1).up.y < 0) HM.zones.at(-1).up.negate(); HM.nWind = 1; return HM.zones.at(-1); }
// ---------------------------------------------------------------- Squall's wind
const inBlow = (u, t, d) => { _nh1.subVectors(t.pos, u.pos); const L = _nh1.length(); return L < HEROES.squall.a1.r + t.H.r && (L < 4 || _nh1.dot(d) / L > 0.82) && hmSees(u.pos, t.pos); };
// lift for one of this page's own birds. Under a low roof it is only as strong as the room allows
function riseUp(t, v) { const room = Math.min(hmBlock(t.pos, AY, 8), 8) - t.H.r; t.perched = false; if (room < 0.6) return; t.vel.y = Math.max(t.vel.y, Math.min(v * (t.fly ? 0.75 : 1), room * 2.2)); }
function liftPut(u, c) { const L = HEROES.squall.ult; HM.zones.push({ k: 'updraft', team: u.team, u, hero: u.hero, pos: c, r: L.r, life: L.life, t: 0, id: HM.nextId++ }); for (const t of HM.units) if (t.alive && t.own && t.team === u.team && t.pos.distanceTo(c) < L.r + 1) { fillCh(t.mv); if (t === HM.me && !HM.sim && ab.roll.ch) fillCh(ab.roll.ch); riseUp(t, 10); } return HM.zones.at(-1); }
const inLift = (z, t) => { const y = t.pos.y - z.pos.y; return Math.hypot(t.pos.x - z.pos.x, t.pos.z - z.pos.z) < z.r && y > -z.r && y < z.r + 8; };
Object.assign(HAB, {
  net(u) { const m = clearMuzzle(u, muzzle(u, 0, _mo).clone()), d = shotDir(u, m, 0, HV()); HM.shots.push({ k: 'net', u, team: u.team, p: m, v: d.multiplyScalar(66), grav: 5, life: 0.75, g: { pr: 0.75 }, t: 0, id: HM.nextId++ }); },
  wire(u) { const w = u.wirePre || wireFind(u); u.wirePre = null; if (!w) { if (u === HM.me) hmEv('noWire', { u }); return false; } wirePut(u, w); },
  lockdown(u) { cagePut(u, cageSpot(u)); },
  tailwind(u) { const d = aimVec(u, HV()); for (const t of HM.units) { if (!t.alive || t === u || !inBlow(u, t, d)) continue; if (foes(t, u)) { if (!u.own) continue; _nh1.subVectors(t.pos, u.pos).normalize().add(d).normalize(); push(t, _nh1.x * 17, Math.max(3, _nh1.y * 17), _nh1.z * 17); } else { heal(t, HEROES.squall.a1.heal, u); if (t.own) blowOn(t); } } if (u.own) blowOn(u); },
  windwall(u) { const d = aimVec(u, HV()), L = Math.min(5, hmBlock(u.pos, d, 6) - 0.5); windPut(u, u.pos.clone().addScaledVector(d, Math.max(1.5, L)), d); },
  updraft(u) { liftPut(u, u.pos.clone()); }
});
function blowOn(t) { if (t.hasteT <= 0 || t.hasteK <= 1.35) { t.hasteT = Math.max(t.hasteT, 2); t.hasteK = Math.max(t.hasteK, 1.35); } }
// once a step, after everybody has moved
function nhStep(dt) {
  for (const t of HM.units) { if (t.wireT > 0) t.wireT -= dt; if (t.snagT > 0) { t.snagT -= dt; if (t.slowT <= 0 || !t.alive) t.snagT = 0; } }
  HM.nWind = 0; for (const z of HM.zones) { if (!z.hero) continue; if (z.u.hero !== z.hero && z.life > 0.25) { z.life = z.k === 'wire' ? 0 : 0.25; if (z.k === 'cage') z.hp = 0; continue; } // whoever made it plays someone else now
    if (z.k === 'windwall') HM.nWind++; else if (z.k === 'wire') stepWire(z, dt); else if (z.k === 'cage') { if (z.life > 0 && z.hp > 0.01) stepCage(z, dt); }
    else if (z.k === 'updraft') { const h = HEROES.squall.ult.hps * dt; for (const t of HM.units) if (t.alive && t.team === z.team && inLift(z, t)) { heal(t, h, t === z.u ? null : z.u, { ult: 0 }); if (t.own) { t.hasteT = Math.max(t.hasteT, 0.3); t.hasteK = Math.max(t.hasteK, 1.15); } } } }
}
// ---------------------------------------------------------------- movement moves: the wall kick and the updraft hop
// the nearest surface within 6 m, looking all round. Leaves its direction in "n"
const NHDIRS = (() => { const L = []; for (let i = 0; i < 18; i++) { const y = 1 - (i + 0.5) / 9, r = Math.sqrt(1 - y * y); L.push(HV(Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r)); } L.push(HV(0, -1, 0)); return L; })();
function nearSurf(p, R, n) { let b = R; for (const d of NHDIRS) { const h = hmBlock(p, d, b); if (h < b) { b = h; n.copy(HB.n); } } return b; }
// new speed after a kick along d: 14 m/s straight off the surface and a shove where you are going. In open air there is only the shove, and a weaker one
function kickVel(u, d) { const n = HV(), at = nearSurf(u.pos, 6 + u.H.r * 0.5, n), v = u.vel.clone(), wall = at < 6 + u.H.r * 0.5; if (wall) { const q = v.dot(n); if (q < 0) v.addScaledVector(n, -q); v.addScaledVector(n, 14).addScaledVector(d, 13); if (v.dot(n) < 6) v.addScaledVector(n, 6 - v.dot(n)); u.kickN = n; u.kickD = at; } else { v.addScaledVector(d, 9); u.kickN = null; } const l = v.length(); if (l > 58) v.multiplyScalar(58 / l); return v; }
const NHOP = 0.45, hopV = k => 8 + 37 * k; // 12 m in 0.45 s: hardest at the start
const NHGO = { kick(u, d) { u.vel.copy(kickVel(u, d)); u.mvS = { id: 'kick', t: 0.32, d }; }, hop(u, d) { u.mvS = { id: 'hop', t: NHOP, d }; } };
// the same while it lasts, for birds on the hover flight model. _mw is where they want to go
const NHMVS = {
  kick(u) { _mw.copy(u.vel); return 60; },
  hop(u, S, dt, was, sp) { if (was < NHOP - 0.06 && u.vel.y < 4 || u.pos.y > HM.C.y + HM.ceil - 1) { u.mvS = null; u.vel.y = Math.min(u.vel.y, 4); return sp; } const v = S.t > 0 ? hopV(S.t / NHOP) : 5; u.vel.y = v; if (_mw.lengthSq() < 1) { _mw.x = u.vel.x * 0.9; _mw.z = u.vel.z * 0.9; } _mw.y = v; return 50; }
};
// the person's bird flies on its wings: the hop carries it up beside its flight, so nothing stalls
function nhFlown(u, dt) { const S = u.mvS; if (!S || S.id !== 'hop') { if (S && (S.t -= dt) <= 0) u.mvS = null; return; } S.t -= dt; const s = Math.max(0, hopV(clamp(S.t / NHOP, 0, 1)) * dt), room = hmBlock(u.pos, AY, s + u.H.r + 0.6) - u.H.r * 0.8, top = HM.C.y + HM.ceil - u.pos.y; u.pos.y += clamp(Math.min(room, top), 0, s); if (S.t <= 0 || room < s) { u.mvS = null; u.vel.y = Math.max(u.vel.y, room < s ? 0 : 4); } if (u.fly) HFL.state = 'flying'; }
SKILLS.hawk = { id: 'kick', name: MOVES.hawk.name, hold: false, cd: 5, go(S) { const u = HM.me, d = aimVec(u, HV()), v0 = _nh2.copy(bird.vel); if (v0.lengthSq() < 1) v0.copy(d); u.vel.copy(bird.vel); u.pos.copy(bird.pos); const v = kickVel(u, d); S.T = S.t = 0.3; u.mvS = { id: 'kick', t: 0.3, d }; HFL.q.premultiply(_hfq.setFromUnitVectors(v0.normalize(), _nh3.copy(v).normalize())); HFL.q.slerp(headingQuat(Math.atan2(v.x, v.z), Math.asin(clamp(v.y / v.length(), -1, 1))), 0.75); bird.q.copy(HFL.q); bird.vel.copy(v); ab.kick = 0.9; } };
SKILLS.gull = { id: 'hop', name: MOVES.gull.name, hold: false, cd: 5, go(S) { const u = HM.me; S.T = S.t = NHOP; u.mvS = { id: 'hop', t: NHOP, d: HV(0, 1, 0) }; ab.kick = 0.6; } };

// ================================================================ computer players
Object.assign(BRANGE, { snare: [15, 27], squall: [12, 23] }); Object.assign(MVLEN, { kick: 20, hop: 14 });
Object.assign(BAIM.easy, { snare: 1, squall: 1 }); Object.assign(BAIM.normal, { snare: 1, squall: 1 }); Object.assign(BAIM.hard, { snare: 1, squall: 1 });
const medic = u => u.hero === 'patch' || u.hero === 'squall'; // supports who stay close to whoever they mend
// caught in a cage with nobody better to shoot at: shoot its core
function nhAim(u) { if (!HM.zones.length || u.H.gun.type === 'beam') return null; const b = u.bot; if (b.coreT > HM.t) return b.core && b.core.z.hp > 0.01 && b.core.z.life > 0 ? b.core : null; b.coreT = HM.t + 0.5; b.core = null; for (const z of HM.zones) if (z.k === 'cage' && foes(z, u) && z.hp > 0 && z.t > 0.3 && (z.held.has(u) || z.pos.distanceTo(u.pos) < 26) && !(b.tgt && frac(b.tgt) < 0.45) && HM.rnd() < 0.25 + 0.6 * b.L.skill && hmSees(eyeOf(u, _nh1), z.pos)) b.core = { z, core: true, pos: z.pos, vel: _nhz, H: { r: 0.8, role: '' }, alive: true }; return b.core; }
const _nhz = HV();
// when to spend a wall kick or a hop. Same thinking as botMove: away when hunted, in when chasing, one kept back
const NHMV = {
  kick(u, t, d) { const b = u.bot, L = b.L, c = u.cmd, R = HM.rnd, f = frac(u), hit = u.hurtT < 0.5, spare = u.mv.n > b.keep; let w = 0; if (b.retreat && (u.hurtT < 2.5 || d < 35)) w = 0.2 + 0.7 * L.skill; else if (hit && t && (spare || f < 0.33)) w = 0.1 + 0.3 * L.dodge; else if (!spare || b.retreat) return; else if (t && d > BRANGE.snare[1] + 6 && d < 62) w = 0.1 + 0.3 * L.skill; else if (b.fast && b.dist > 25) w = (u.mv.n === u.mv.max ? 0.4 : 0.12) * (0.4 + L.skill); if (R() > w) return;
    const n = _nh2, wall = nearSurf(u.pos, 6, n) < 6; if (hit && !b.retreat) { hmRight(u, _hbm).multiplyScalar(b.strafe); if (wall && _hbm.dot(n) < 0) _hbm.negate(); } else { if (_hbm.copy(b.dir).lengthSq() < 0.2) return; _hbm.normalize(); } const to = _hbm.clone(); if (wall) { _hbm.multiplyScalar(13).addScaledVector(n, 14); } else if (!hit && b.dist < 60 && R() < 0.5) return; const l = wall ? 20 : 11; _hbm.normalize(); if (botRoom(u, _hbm, l)) { b.mvd = to; c.mv = true; } },
  hop(u, t, d) { const b = u.bot, L = b.L, f = frac(u), hit = u.hurtT < 0.5, spare = u.mv.n > b.keep; let w = 0; if (hit && (spare || f < 0.4)) w = (0.12 + 0.28 * L.dodge) * (f < 0.6 ? 1.6 : 1); else if (b.retreat && d < 14) w = 0.6 * L.skill; else if (spare && b.goal.y - u.pos.y > 8) w = 0.25 + 0.35 * L.skill; else if (spare && t && b.los === false && d < 35) w = 0.15 * L.skill; if (HM.rnd() > w || !botRoom(u, AY, 14)) return; const g = HM.mode?.goal?.(u); if (g && HM.mode.id === 'control' && Math.hypot(u.pos.x - g.p.x, u.pos.z - g.p.z) < g.r && u.pos.y + 13 > g.p.y + g.h) return; u.cmd.mv = true; } // not up and out of the ground we are holding
};
const NHBOT = {
  snare(u, b, c, o) { const { p, t, d, canU, aimed, off } = o;
    if (p && t && u.cd1 <= 0 && d > 5 && d < 34 && off < 0.07 && b.los !== false && t.slowT <= 0 && !t.barOn && t.rampT <= 0 && (d < 22 || t.vel.lengthSq() < 260)) c.a1 = true;
    if (p && u.cd2 <= 0 && HM.t > (b.wireT || 0) && !c.a1) { b.wireT = HM.t + 0.9; const G = HM.mode?.goal?.(u), old = HM.zones.find(z => z.k === 'wire' && z.u === u); if (!(old && old.life > 8 && G && old.pos.distanceTo(G.p) < 45) && (G && u.pos.distanceTo(G.p) < G.r + 40 || b.retreat || t && d < 45)) { const w = wireFind(u); if (w) { u.wirePre = w; c.a2 = true; } } } // near the ground being fought over, or behind it when running
    if (canU && p && d < 42 && off < 0.12 && b.los !== false) { let n = 0, own = 0; for (const q of HM.units) if (q.alive) { if (foes(q, u)) { if (q.protT <= 0 && q.pos.distanceTo(t.pos) < 11) n++; } else if (q.pos.distanceTo(t.pos) < 45) own++; } if (n >= 2 || n && own >= 3 && frac(t) > 0.45 && HM.rnd() < 0.12) c.ult = true; } },
  squall(u, b, c, o) { const { p, t, d, near, E, aimed, off } = o, T = b.heal;
    if (p && u.cd1 <= 0) { aimVec(u, _nh3); let v = 0; for (const q of HM.units) if (q !== u && q.alive && !cloaked(q) && _nh1.subVectors(q.pos, u.pos).lengthSq() < 300) { const l = _nh1.length(); if (l > 4 && _nh1.dot(_nh3) / l < 0.84) continue; if (foes(q, u)) v += l < 9 ? 0.8 : 0.1; else v += frac(q) < 0.8 ? 0.9 : q.boosting ? 0.1 : 0; } if (v >= 0.8) c.a1 = true; }
    if (p && u.cd2 <= 0 && t && d > 9 && d < 75 && u.hurtT < 0.7 && b.los !== false && !c.a1) { const to = _nh1.subVectors(t.pos, u.pos).normalize(); if (to.dot(aimVec(u, _nh3)) > 0.8) c.a2 = true; }
    const hurtN = HM.units.filter(q => q.alive && q.team === u.team && q.pos.distanceTo(u.pos) < 17 && frac(q) < 0.68).length; if (u.ult >= u.H.ult.cost && p && (hurtN >= 2 || hurtN >= 1 && b.seen >= 2 && (frac(u) < 0.5 || HM.rnd() < 0.2))) c.ult = true; }
};

// ================================================================ online: what others must see travels as exact places, and is checked on the way in
const nhLast = (u, k) => HM.zones.findLast(z => z.k === k && z.u === u);
// the two points an ability message carries. For the things left in the world: where they really are, not where the bird was aiming
function nhSend(u, id) { const z = HEROES.snare.a2.id === id || id === 'lockdown' || id === 'windwall' || id === 'updraft' ? nhLast(u, id === 'lockdown' ? 'cage' : id) : null; if (!z) return null; if (z.k === 'wire') return [z.A, z.B]; if (z.k === 'windwall') return [z.pos, HV().copy(z.pos).addScaledVector(z.n, 60)]; return [z.pos, u.pos]; }
const NHNET = ['net', 'wire', 'lockdown', 'tailwind', 'windwall', 'updraft'];
function nhTake(u, id, p, q) { // another page's bird used one of the new abilities. Gives false when it cannot be true
  const now = HM.t, W = u.nhW = u.nhW || {}, gap = { net: 6, wire: 7, windwall: 9, tailwind: 5, lockdown: 12, updraft: 12 }[id]; if (now - (W[id] ?? -99) < gap && now >= (W[id] ?? -99) && !HM.noCd) return false; const far = p.distanceTo(u.np || u.pos); if (far > { net: 30, tailwind: 30, windwall: 35, updraft: 30, wire: 60, lockdown: 70 }[id]) return false;
  if (id === 'wire') { if (p.distanceTo(q) > 15.5 || p.distanceTo(q) < 1) return false; wirePut(u, { A: p, B: q }); } else if (id === 'lockdown') cagePut(u, cageIn(p)); else if (id === 'updraft') liftPut(u, p); else if (id === 'windwall') { const d = HV().subVectors(q, p); if (d.lengthSq() < 0.01) return false; windPut(u, p, d.normalize()); }
  else { const o = u.pos.clone(), y = u.yaw, z = u.pitch, d = HV().subVectors(q, p); u.pos.copy(p); u.yaw = Math.atan2(d.x, d.z); u.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); u.cmd.aimPt = q; HAB[id](u); u.pos.copy(o); u.yaw = y; u.pitch = z; }
  W[id] = now; return true;
}
// 'n': one of my birds was caught, by whom, net or wire. 'y': a wire has gone, and who went through it
HM.sendNet = (t, u, wire) => { if (u.own) hnEmit(['n', t.sid, u.sid, wire ? 1 : 0]); };
function nhTap(k, d) { if (k === 'wireHit') hnEmit(['y', d.u.sid, d.t ? d.t.sid : -1]); }
function nhEvent(a, from) {
  const k = a[0]; if (k === 'n') { const t = hnUnit(a[1]), s = hnUnit(a[2]); if (!t || !s || s.own || !hnOwns(from, s) || !t.own || !t.alive || !foes(s, t) || s.hero !== 'snare') return; const w = a[3] === 1; if (!w && s.pos.distanceTo(t.pos) > 85) { HN.drop++; return; } const L = s.nhW = s.nhW || {}, j = w ? 'hitW' : 'hitN'; if (HM.t - (L[j] ?? -99) < 5 && !HM.noCd) { HN.drop++; return; } L[j] = HM.t; netHit(t, s, w); }
  else { const u = hnUnit(a[1]); if (!u || u.own || !hnOwns(from, u)) return; const z = nhLast(u, 'wire'); if (z) { z.life = 0; hmEv('wireHit', { u, t: hnUnit(a[2]), z }); } }
}

// ================================================================ armour and guns, made with the same kit as the others (heroes_gear.js)
const NHGUNS = {
  bolts: () => { const B = [], S = [], M = []; // three barrels in a triangle, a drum of bolts on top and the wide mouth of the net tube below
    B.push(gBox(0.040, 0.044, 0.135, 7, 0.006), gAt(gBox(0.045, 0.018, 0.10, 1, 0.005), 0, 0.006, 0.0), gAt(gBox(0.0035, 0.006, 0.07, 3, 0.001), 0.0232, 0.006, 0.0), gAt(gBox(0.0035, 0.006, 0.07, 3, 0.001), -0.0232, 0.006, 0.0), gAt(gBox(0.022, 0.034, 0.05, 7, 0.005), 0, -0.004, -0.09), gAt(gBox(0.028, 0.044, 0.012, 4, 0.004), 0, -0.008, -0.119));
    B.push(gAt(gTurn([[-0.02, 0.012], [-0.016, 0.0165], [0.09, 0.0165], [0.112, 0.022], [0.118, 0.022], [0.118, 0.018], [0.06, 0.013]], 0, 18), 0, -0.034, 0.03), gAt(gTurn([[0.02, 0.0172], [0.026, 0.0186], [0.036, 0.0186], [0.042, 0.0172]], 6, 18), 0, -0.034, 0.03)); for (let i = 0; i < 6; i++) { const a = i * 1.0472; B.push(gAt(gTurn([[0, 0.0032], [0.012, 0.0032], [0.016, 0.0012]], 6, 7), Math.cos(a) * 0.0125, -0.034 + Math.sin(a) * 0.0125, 0.134)); } // the net's six weights sit ready in the mouth
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 1.571; S.push(gAt(gBarrel(0.0066, 0.06, 0.215, 7, 0.6, 10), Math.cos(a) * 0.0112, 0.006 + Math.sin(a) * 0.0112, 0)); } for (const z of [0.105, 0.165]) S.push(gAt(gTurn([[z, 0.008], [z, 0.0205], [z + 0.006, 0.0205], [z + 0.006, 0.008]], 0, 6, 0.5236), 0, 0.006, 0)); S.push(gAt(gTurn([[0.2, 0.0145], [0.2005, 0.0222], [0.211, 0.0222], [0.213, 0.0205]], 7, 6, 0.5236), 0, 0.006, 0));
    B.push(gAt(gBox(0.008, 0.014, 0.012, 0, 0.002), 0, 0.033, 0.058), gAt(gBox(0.0035, 0.010, 0.004, 3, 0.001), 0, 0.044, 0.058)); M.push(gAt(gTurn([[-0.016, 0.012], [-0.015, 0.022], [0.015, 0.022], [0.016, 0.012]], 2, 18), 0, 0.040, -0.016, 0, 1.571, 0), gAt(gTurn([[-0.0175, 0.006], [-0.0175, 0.013], [0.0175, 0.013], [0.0175, 0.006]], 6, 14), 0, 0.040, -0.016, 0, 1.571, 0)); return { B, S, M, muz: 0.22, md: [0, 0.07, -0.02] }; },
  gust: () => { const B = [], S = [], M = []; // a ducted fan that breathes in behind and blows out through a brass bell
    B.push(gTurn([[-0.052, 0.0235], [-0.055, 0.027], [-0.045, 0.0305], [0.0, 0.0315], [0.03, 0.028], [0.075, 0.0185], [0.10, 0.0165], [0.115, 0.0185]], 1, 24), gTurn([[-0.0545, 0.0265], [-0.0555, 0.0255], [-0.05, 0.0225], [0.01, 0.0215]], 7, 24), gTurn([[0.112, 0.0175], [0.118, 0.0195], [0.15, 0.0265], [0.1535, 0.0265], [0.1545, 0.0245], [0.12, 0.0155], [0.09, 0.012]], 6, 24), gTurn([[-0.006, 0.0322], [-0.002, 0.0336], [0.006, 0.0336], [0.010, 0.0318]], 0, 24), gTurn([[0.045, 0.0262], [0.049, 0.0262], [0.053, 0.0243]], 3, 24)); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; B.push(gAt(gBox(0.003, 0.044, 0.008, 0, 0.001), 0, 0, -0.046, 0, 0, a)); }
    for (let i = 0; i < 7; i++) { const g = gBox(0.0085, 0.0175, 0.0016, 0, 0.0006); g.applyMatrix4(new THREE.Matrix4().makeRotationY(0.6)); S.push(gAt(gAt(g, 0, 0.0125, -0.034), 0, 0, 0, 0, 0, i * 0.8976)); } S.push(gTurn([[-0.05, 0.001], [-0.044, 0.0055], [-0.028, 0.0062], [-0.028, 0.001]], 6, 12));
    B.push(gAt(gBox(0.012, 0.030, 0.05, 7, 0.003), 0, 0.034, 0.0)); M.push(gAt(gTurn([[-0.036, 0.006], [-0.032, 0.0105], [0.030, 0.0105], [0.036, 0.006]], 2, 14), 0, -0.040, 0.008), gAt(gTurn([[-0.008, 0.0109], [0.008, 0.0109]], 3, 14), 0, -0.040, 0.008)); return { B, S, M, muz: 0.155, spin: 1, md: [0, -0.06, 0] }; }
};
const NHSUIT = {
  // a trapper's rig: boiled leather and dark plate, a drum of cable on one shoulder, the carbine on the other, ground spikes along the flanks
  snare(o) { const { T, hd, arm, hand, both, lames, cuirass, strap, glow, skin, E, sp, wz, wr, hz, hr } = o;
    lames(4, 0.172, -0.165, 0.7, { slots: [1, 4, 1, 4], tip: 0.034, o: { th: 0.0055 } }); cuirass(0.2, 0.055, 1.12, 4, { th: 0.005 }); cuirass(0.186, 0.085, 0.66, 1, { off: 0.0098, th: 0.006, nu: 10 }); cuirass(0.092, 0.0, 0.52, 7, { off: 0.0085, th: 0.005, nu: 8 }); glow(2.42, 2.54, 0.165, 0.085, { off: 0.0168 }); strap(0.035, 0.8, 3.1); strap(-0.07, 0.8, 3.1);
    // the cable drum: flanges, wound turns and a crank plate
    T.push(gAt(gTurn([[-0.026, 0.012], [-0.026, 0.0375], [-0.0215, 0.0375], [-0.0215, 0.028]], 7, 22), 0.052, 0.156, 0.03, 0, 1.571, 0), gAt(gTurn([[0.0215, 0.028], [0.0215, 0.0375], [0.026, 0.0375], [0.026, 0.012]], 7, 22), 0.052, 0.156, 0.03, 0, 1.571, 0)); for (let i = 0; i < 7; i++) T.push(gAt(gTurn([[-0.021 + i * 0.006, 0.0268], [-0.0192 + i * 0.006, 0.0302], [-0.0168 + i * 0.006, 0.0302], [-0.015 + i * 0.006, 0.0268]], i % 3 ? 0 : 6, 20), 0.052, 0.156, 0.03, 0, 1.571, 0)); T.push(gAt(gTurn([[0, 0.013], [0.004, 0.013], [0.006, 0.010]], 6, 6), 0.078, 0.156, 0.03, 0, 1.571, 0), gAt(gBox(0.018, 0.03, 0.06, 7, 0.004), 0.034, 0.122, 0.03), gAt(gBox(0.018, 0.03, 0.06, 7, 0.004), 0.07, 0.116, 0.03, 0, 0, 0.3));
    T.push(gTube([[0.05, 0.185, 0.045], [0.02, 0.193, 0.09], [-0.03, 0.176, 0.085], [-0.052, 0.158, 0.05]], 0.003, 0, 22), gAt(gBox(0.046, 0.018, 0.062, 7, 0.005), -0.052, 0.125, 0.045), gAt(gTurn([[-0.012, 0.0125], [0.012, 0.0125], [0.014, 0.01]], 0, 14), -0.053, 0.143, 0.045, 1.571));
    // spikes that carry the tripwire, in loops along both flanks
    for (let i = 0; i < 4; i++) { skin(1.92, 0.035 - i * 0.03, false, _ga, _gb); const x = _ga.x + 0.009, y = _ga.y - 0.004, z = _ga.z; both(T, gAt(gTurn([[-0.028, 0.0008], [-0.004, 0.0052], [0.016, 0.0052], [0.018, 0.0085], [0.023, 0.0085], [0.024, 0.006]], i & 1 ? 0 : 6, 8), x, y, z, -1.25, 0, 0)); }
    // a hunter's hood: leather over the crown, a brass rim and a stub of plume, cheek plates below
    hd.push(gWrap(skin, -1.35, 1.35, 0.352, 0.245, { head: true, off: 0.004, th: 0.005, nu: 16, nv: 6, slot: 4, tip: gFeather(0.04) }), gWrap(skin, -1.05, 1.05, 0.372, 0.340, { head: true, off: 0.0065, th: 0.0055, nu: 12, nv: 3, slot: 1, tip: gFeather(0.02) }), gWrap(skin, -0.17, 0.17, 0.386, 0.255, { head: true, off: 0.0115, th: 0.005, nu: 4, slot: 7, tip: gFeather(0.03) })); both(hd, gWrap(skin, 1.62, 2.4, 0.352, 0.27, { head: true, off: 0.004, th: 0.005, nu: 6, nv: 5, slot: 1 })); both(hd, gWrap(skin, 1.4, 1.52, 0.335, 0.262, { head: true, off: 0.0055, th: 0.003, nu: 2, slot: 6, bev: 0.002 }));
    skin(0, 0.275, true, _ga, _gb); for (let i = 0; i < 3; i++) hd.push(gAt(gTurn([[0, 0.0052], [0.018, 0.0038], [0.044 - i * 0.008, 0.0008]], i ? 0 : 6, 7), _ga.x, _ga.y + 0.008, _ga.z + 0.012 - i * 0.012, 2.35 + i * 0.16, 0, 0));
    arm.push(gGuard(0.04, E * 0.3, wz, wr, { th: 0.0045, slot: 4 }), gLames(E * 0.06, E * 0.5, 3, t => wz(0.06 + t * 0.44) + 0.004, t => wr(0.06 + t * 0.44) + 0.004, { th: 0.005, slots: [1, 7, 1] }), gLames(E * 0.58, E * 0.96, 3, t => wz(0.58 + t * 0.38), t => wr(0.58 + t * 0.38), { th: 0.0045, slots: [1, 1, 7] })); for (let i = 0; i < 4; i++) arm.push(gGuard(E * (0.505 + i * 0.018), E * (0.516 + i * 0.018), () => wz(0.52) + 0.002, () => wr(0.52) + 0.003, { slot: i & 1 ? 6 : 0, th: 0.0032, nu: 1 })); hand.push(gGuard(0.005, 0.18 * sp, hz, hr, { th: 0.0042 }));
    return [['bolts', -0.053, 0.172, 0.085, 0, 1.18]]; },
  // storm gear: a smooth cowl and overlapping sealed plates, a fan caster under each wing root, twin vanes on the shoulders
  squall(o) { const { T, hd, arm, hand, both, lames, cuirass, strap, glow, skin, E, sp, wz, wr, hz, hr } = o;
    lames(5, 0.168, -0.175, 0.72, { slots: [1, 1, 7], tip: 0.03, o: { th: 0.0045, lift: 0.009 } }); cuirass(0.19, 0.045, 1.0, 1, { th: 0.0055, dome: 0.004, tip: gFeather(0.045) }); cuirass(0.055, -0.06, 0.8, 4, { th: 0.004, off: 0.003 }); cuirass(0.175, 0.075, 0.2, 7, { off: 0.0135, th: 0.005, nu: 4 }); glow(2.42, 2.54, 0.158, 0.075, { off: 0.0135 }); strap(0.02, 0.85, 2.2); strap(-0.085, 0.75, 3.1);
    both(T, gAt(gBox(0.026, 0.022, 0.066, 7, 0.005), 0.078, -0.066, 0.045, 0, 0, 0.7)); both(T, gAt(gTurn([[-0.02, 0.0125], [0.02, 0.0125], [0.022, 0.0095]], 0, 14), 0.094, -0.078, 0.045, 0, 0, 0)); // brackets for the fans
    { const f = gPlate((u, v, p, n) => { const z = lerp(0.105, -0.075, v), h = 0.052 * Math.sin(Math.min(1, v * 1.15 + 0.08) * 2.6); p.set(0.034 + 0.026 * u, 0.108 + h * u, z - 0.03 * u * v); n.set(0.9, -0.42, 0); }, 0.0028, 1, 4, 9, 0.004, [0.05, 0.17]); both(T, f); } both(T, gAt(gBox(0.008, 0.012, 0.11, 7, 0.003), 0.037, 0.115, 0.02, 0.04));
    T.push(gAt(gTurn([[-0.055, 0.006], [-0.05, 0.0165], [0.05, 0.0165], [0.056, 0.0095], [0.064, 0.0095], [0.064, 0.004]], 2, 18), 0, 0.123, -0.02, 0.05), gAt(gTurn([[-0.036, 0.0176], [-0.026, 0.0176]], 6, 18), 0, 0.123, -0.02, 0.05), gAt(gTurn([[0.026, 0.0176], [0.036, 0.0176]], 6, 18), 0, 0.123, -0.02, 0.05)); both(T, gTube([[0.004, 0.128, 0.042], [0.05, 0.128, 0.075], [0.098, 0.06, 0.075], [0.112, -0.03, 0.05]], 0.0042, 4, 24));
    hd.push(gWrap(skin, -1.5, 1.5, 0.330, 0.215, { head: true, off: 0.0045, th: 0.0045, nu: 18, nv: 7, slot: 1, tip: gFeather(0.045) }), gWrap(skin, -0.95, 0.95, 0.262, 0.185, { head: true, off: 0.0105, th: 0.0045, nu: 12, nv: 5, slot: 7, tip: gFeather(0.03) }), gWrap(skin, -0.085, 0.085, 0.342, 0.225, { head: true, off: 0.0105, th: 0.003, nu: 3, slot: 6, bev: 0.002 })); both(hd, gAt(gTurn([[-0.006, 0.0135], [0.005, 0.0135], [0.0075, 0.0105], [0.0075, 0.004]], 7, 16), 0.052, 0.052, 0.255, 0, 1.45, 0)); both(hd, gAt(gTurn([[0.0075, 0.009], [0.008, 0.0062]], 3, 16), 0.052, 0.052, 0.255, 0, 1.45, 0));
    arm.push(gLames(0.035, E * 0.48, 4, t => wz(t * 0.48), t => wr(t * 0.48), { th: 0.004, slots: [1, 1, 7, 1] }), gGuard(E * 0.49, E * 0.56, () => wz(0.5), () => wr(0.5), { slot: 6, th: 0.004, nu: 2 }), gLames(E * 0.58, E * 0.97, 3, t => wz(0.58 + t * 0.39), t => wr(0.58 + t * 0.39), { th: 0.0038, slots: [1, 7, 1] }), gGuard(E * 0.1, E * 0.42, t => wz(0.1 + t * 0.32) + 0.0075, () => 0.008, { slot: 3, th: 0.001, b0: -0.25, b1: 0.25, nv: 1 })); hand.push(gGuard(0.005, 0.2 * sp, hz, hr, { th: 0.0036 }));
    return [['gust', 0.112, -0.098, 0.05, 0, 1.0], ['gust', -0.112, -0.098, 0.05, 0, 1.0]]; }
};
const NHCOLS = { snare: [0x2f5548, 0x6a3f26, 0x2a2f38, 0x7a7f52, 0xc2b8a2], squall: [0xd0a51c, 0x3f8580, 0xe2e4e2, 0x7c3a4a, 0x28405a] };

// ================================================================ what you see
// woven wire: a net or a cage as one shell. Cables wind both ways round it, thick enough to read as metal up close and never thinner than the screen can show
const wireMat = (n, w, col) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: HP.uT, uA: { value: 1 }, uC: { value: new THREE.Color(col) }, uHp: { value: 1 }, uH: { value: new THREE.Vector4(0, 0, 0, -9) }, uL: { value: HV(0.3, 0.9, 0.2) } },
  vertexShader: 'varying vec3 vL, vW, vN; void main(){ vL = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uT, uA, uHp; uniform vec3 uC, uL; uniform vec4 uH; varying vec3 vL, vW, vN;
    vec2 cab(float x, float W){ float d = abs(fract(x) - .5), p = max(fwidth(x), 1e-4); if (p > .5) p = 1.; float hw = max(W, p * .7), a = smoothstep(hw + p, hw, d) * min(1., W / hw * 1.35); return vec2(a, clamp(d / hw, 0., 1.)); }
    void main(){ vec3 q = normalize(vL); float la = asin(clamp(q.y, -.999, .999)), lo = atan(q.z, q.x), m = log(tan(.7854 + la * .5)); if (abs(la) > 1.42) discard;
      float N = ${n.toFixed(1)}, u = (lo + m) * N / 6.28318, v = (lo - m) * N / 6.28318; vec2 A = cab(u, ${w.toFixed(3)}), B = cab(v, ${w.toFixed(3)}); float a = max(A.x, B.x), r = A.x > B.x ? A.y : B.y; float kn = smoothstep(.16, .11, length(vec2(fract(u) - .5, fract(v) - .5))) * step(max(fwidth(u), fwidth(v)), .3); a = max(a, kn);
      vec3 V = normalize(cameraPosition - vW), n = normalize(vN); if (!gl_FrontFacing) n = -n; float sh = .35 + .65 * max(0., dot(n, normalize(uL))), tw = .8 + .2 * sin((A.x > B.x ? v : u) * 95.); vec3 c = vec3(.34, .33, .32) * sh * tw * (1. - .55 * r * r); c += vec3(.55) * pow(max(0., dot(reflect(-V, n), normalize(uL))), 18.) * (1. - r);
      float pul = smoothstep(.9, 1., sin((A.x > B.x ? v : u) * 1.3 - uT * 6.)); c += uC * (.16 + .8 * pul * (1. - r) + 1.5 * kn) * uHp; float hit = max(0., 1. - (uT - uH.w) * 2.2), d = distance(vL, uH.xyz); c += (uC + .3) * hit * exp(-d * d * 9.) * 3.;
      gl_FragColor = vec4(c, a * uA);
#include <tonemapping_fragment>
#include <colorspace_fragment>
    }` });
// moving air: thin threads that run along the surface, pinched and broken by noise. mode 0 wall, 1 column, 2 cone
const windMat = (mode, col) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: HP.uT, uA: { value: 1 }, uC: { value: new THREE.Color(col) }, uHits: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, -9)) } }, vertexShader: 'varying vec2 vU; varying vec3 vL, vW, vN; void main(){ vU = uv; vL = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uT, uA; uniform vec3 uC; uniform vec4 uHits[4]; varying vec2 vU; varying vec3 vL, vW, vN; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
    float thr(vec2 p, float k){ float w = n(p * vec2(.6, 1.6)) * 1.1, y = p.y * k + w * 2.; float i = floor(y), d = abs(fract(y) - .5), l = n(vec2(p.x * .55 + h(vec2(i, 3.)) * 40., i * 7.)); return smoothstep(.17, .02, d) * smoothstep(.46, .82, l); }
    void main(){ float a = 0., e = 1.; ${mode === 0 ? 'vec2 p = vec2(vU.x * 7. - uT * 5.5, vU.y * 5.); a = thr(p, 3.) + .55 * thr(p * vec2(1.7, 1.) + vec2(-uT * 3., 9.), 5.); float lf = n(vec2(vU.x * 2.6 - uT * 2.4, vU.y * 2.2)); a = a * .5 + smoothstep(.42, .95, lf) * .16 + .025; e = smoothstep(0., .13, vU.x) * smoothstep(1., .87, vU.x) * smoothstep(0., .2, vU.y) * smoothstep(1., .8, vU.y); for (int i = 0; i < 4; i++) { float q = max(0., 1. - (uT - uHits[i].w) * 2.6), d = distance(vL.xy, uHits[i].xy); a += q * exp(-pow((d - (1. - q) * 2.6) * 2.6, 2.)) * .8; }' : mode === 1 ? 'float an = atan(vL.z, vL.x) * 5.7296; vec2 p = vec2(vL.y * 9. - uT * 6.5, an * .5 + vL.y * 2.2); a = thr(p, 1.) * .55 + .35 * thr(p * 1.6 + 5., 1.); e = smoothstep(0., .16, vU.y) * smoothstep(1., .45, vU.y);' : 'float an = vU.x * 22.; vec2 p = vec2(vU.y * 5. - uT * 11., an); a = thr(p, 1.) * .7 + .3 * thr(p * 1.5 + 3., 1.); e = smoothstep(0., .12, vU.y) * smoothstep(1., .35, vU.y);'} a *= e * uA; vec3 c = mix(vec3(.92, .97, 1.), uC, .45); gl_FragColor = vec4(c * a * 1.15, a * .5);
#include <tonemapping_fragment>
#include <colorspace_fragment>
    }` });
const NHG = {}; // shapes shared by every match
const nhGeo = (k, f) => NHG[k] || (NHG[k] = f());
const wallGeo = () => nhGeo('wall', () => { const g = new THREE.PlaneGeometry(NHFLOW * 2, NHTALL * 2, 18, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / NHFLOW, y = p.getY(i) / NHTALL; p.setZ(i, -x * x * 0.7 - y * y * 0.35); } g.computeVertexNormals(); return g; });
const tubeGeo = () => nhGeo('tube', () => new THREE.CylinderGeometry(1, 0.82, 1, 40, 1, true));
const coneGeo = () => nhGeo('cone', () => { const g = new THREE.ConeGeometry(0.62, 1, 28, 1, true); g.rotateX(-Math.PI / 2).translate(0, 0, 0.5); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); return g; });
// small things in the same metalwork as the birds' armour: the flying net, the wire's spikes, the cage's core
function nhProp(k, team) {
  const g = nhGeo(k, () => { const L = [];
    if (k === 'net') { for (let i = 0; i < 6; i++) { const a = i * 1.0472, c = Math.cos(a), s = Math.sin(a), a2 = a + 1.0472, c2 = Math.cos(a2), s2 = Math.sin(a2); L.push(gTube([[0, 0, 0.12], [c * 0.4, s * 0.4, 0.05], [c * 0.92, s * 0.92, -0.16]], 0.013, 0, 8), gAt(gTurn([[-0.05, 0.02], [-0.035, 0.05], [0.035, 0.05], [0.05, 0.02]], 6, 8), c * 0.95, s * 0.95, -0.17)); for (const [r, z, q] of [[0.3, 0.07, 0.94], [0.55, 0, 0.92], [0.78, -0.09, 0.9]]) L.push(gTube([[c * r, s * r, z], [(c + c2) * r * 0.5 * q, (s + s2) * r * 0.5 * q, z - 0.015], [c2 * r, s2 * r, z]], 0.010, i & 1 ? 0 : 7, 5)); } L.push(gTurn([[0.09, 0.01], [0.1, 0.045], [0.14, 0.045], [0.15, 0.02]], 3, 10)); }
    else if (k === 'spike') L.push(gTurn([[-0.16, 0.012], [0.0, 0.034], [0.02, 0.075], [0.055, 0.075], [0.065, 0.05], [0.13, 0.042], [0.16, 0.052], [0.19, 0.052], [0.2, 0.03]], 7, 14), gTurn([[0.075, 0.049], [0.105, 0.046]], 3, 14), gTurn([[0.165, 0.054], [0.185, 0.054]], 6, 14));
    else { L.push(gAt(gTurn([[-0.42, 0.1], [-0.36, 0.3], [-0.2, 0.4], [0.2, 0.4], [0.36, 0.3], [0.42, 0.1]], 7, 24), 0, 0, 0, 1.571), gAt(gTurn([[-0.13, 0.415], [-0.1, 0.44], [0.1, 0.44], [0.13, 0.415]], 1, 24), 0, 0, 0, 1.571), gAt(gTurn([[-0.03, 0.445], [0.03, 0.445]], 3, 24), 0, 0, 0, 1.571)); for (const y of [0.42, -0.42]) L.push(gAt(gTurn([[-0.03, 0.16], [0.02, 0.2], [0.05, 0.12]], 6, 16), 0, y, 0, y > 0 ? -1.571 : 1.571)); for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.4, up = i & 1 ? 0.24 : -0.24; L.push(gAt(gTurn([[0.3, 0.05], [0.46, 0.04], [0.5, 0.055], [0.54, 0.055], [0.56, 0.02]], i & 1 ? 0 : 6, 10), 0, up * 0.6, 0, -up, a)); } }
    return mergeGeometries(L); });
  const key = 'nh' + team, m = _propMats[key] || (_propMats[key] = gearMat({ hero: 'snare', team, skin: 0 })), o = new THREE.Mesh(g, m); o.castShadow = k !== 'spike'; return o;
}
const nhDrop = z => { z.mesh?.traverse(o => { if (o.material && !Object.values(_propMats).includes(o.material)) o.material.dispose(); }); };
// one of our zones. False means it is somebody else's kind and is drawn the usual way
function nhZone(z, dt) {
  if (!z.hero) return false; const T = HP.uT.value, col = HTEAMS[z.team].col;
  if (!z.mesh) { const g = z.mesh = new THREE.Group(); g.position.copy(z.pos); HG.add(g);
    if (z.k === 'cage') { z.sh = new THREE.Mesh(domeGeo, wireMat(LITE ? 14 : 20, 0.035, col)); z.sh.renderOrder = 4; z.core = nhProp('core', z.team); z.core.scale.setScalar(1.35); g.add(z.sh, z.core); hRing(z.pos, AY, z.r, 0.6, col); }
    else if (z.k === 'windwall') { z.wm = new THREE.Mesh(wallGeo(), windMat(0, col)); z.wm.renderOrder = 5; g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(HV().copy(z.s).negate(), z.up, z.n)); z.wb = new THREE.Mesh(wallGeo(), windMat(0, 0xffffff)); z.wb.position.z = -0.45; z.wb.rotation.z = Math.PI; z.wb.renderOrder = 5; g.add(z.wm, z.wb); }
    else if (z.k === 'updraft') { z.wm = new THREE.Mesh(tubeGeo(), windMat(1, col)); z.wb = new THREE.Mesh(tubeGeo(), windMat(1, 0xffffff)); for (const [m, r, h] of [[z.wm, z.r, 24], [z.wb, z.r * 0.55, 19]]) { m.scale.set(r, h, r); m.position.y = h / 2 - 7; m.renderOrder = 5; g.add(m); } }
    else if (z.k === 'wire') { g.position.set(0, 0, 0); for (const [p, q] of [[z.A, z.B], [z.B, z.A]]) { const s = nhProp('spike', z.team); s.position.copy(p); s.quaternion.setFromUnitVectors(AZ, _uv.subVectors(q, p).normalize()); s.scale.setScalar(1.25); g.add(s); } } }
  if (z.k === 'cage') { const k = smooth(0, 0.35, z.t), end = clamp(z.life * 5, 0, 1), U = z.sh.material.uniforms; z.sh.scale.setScalar(z.r * (0.12 + 0.88 * k)); z.sh.rotation.y = (1 - k) * 2.2 + T * 0.03; U.uA.value = end * (0.55 + 0.45 * k); U.uHp.value = 0.45 + 0.55 * clamp(z.hp / HEROES.snare.ult.hp, 0, 1); U.uL.value.copy(sunDir); z.core.rotation.y = T * 1.1; if (z.hp < 200 && Math.random() < dt * 14) puffs(1, z.pos, HV(0, 1, 0), { col: 0xffc070, hot: 3, a: 1, s0: 0.1, s1: 0.02, life: 0.5, spread: 6, kind: 2, g: 7 });
    if (!LITE || z.t < 1) for (let i = 0; i < 6; i++) { const a = i * 1.047 + z.sh.rotation.y, y = i & 1 ? 0.5 : -0.5, c = Math.sqrt(1 - y * y); streak(z.pos, _uv.set(Math.cos(a) * c, y, Math.sin(a) * c).multiplyScalar(z.r * (0.12 + 0.88 * k)).add(z.pos), 0.035, 0x8c8c8c, 0.85 * end, 2, 0.8); } }
  else if (z.k === 'windwall') { const k = Math.min(1, z.t * 5) * Math.min(1, z.life * 3); z.wm.material.uniforms.uA.value = k; z.wb.material.uniforms.uA.value = k * 0.6; z.mesh.scale.set(0.35 + 0.65 * smooth(0, 0.25, z.t), 1, 1); if (Math.random() < dt * (LITE ? 9 : 26)) { const q = (Math.random() - 0.5) * 2; _uv.copy(z.pos).addScaledVector(z.s, q * NHFLOW * 0.9).addScaledVector(z.up, (Math.random() - 0.6) * NHTALL * 1.6); puff(_uv, _uw.copy(z.s).multiplyScalar(-7).addScaledVector(z.up, 1), { col: Math.random() < 0.3 ? 0x8a7a50 : 0xe6eef4, a: 0.35, s0: 0.12, s1: 0.5, life: 0.55, kind: Math.random() < 0.25 ? 3 : 1, add: 0, drag: 1.4 }); } }
  else if (z.k === 'updraft') { const k = Math.min(1, z.t * 3) * Math.min(1, z.life * 1.5); z.wm.material.uniforms.uA.value = k * 0.8; z.wb.material.uniforms.uA.value = k * 0.6; if (Math.random() < dt * (LITE ? 14 : 40)) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * z.r; _uv.set(z.pos.x + Math.cos(a) * r, z.pos.y - 5 + Math.random() * 6, z.pos.z + Math.sin(a) * r); puff(_uv, _uw.set(-Math.sin(a) * 3, 9 + Math.random() * 5, Math.cos(a) * 3), { col: Math.random() < 0.5 ? 0xb8ffd8 : 0xf2f7fa, hot: 1.4, a: 0.5, s0: 0.1, s1: 0.3, life: 1.5, drag: 0.5, kind: Math.random() < 0.2 ? 3 : 0, add: 0.6 }); } }
  else { const on = z.t > 0.5, mine = HM.me && z.team === HM.me.team; streak(z.A, z.B, on ? 0.028 : 0.02, on ? 0xa8a8a8 : 0x707070, 1, 2, 0.9); streak(z.A, z.B, 0.05, col, (mine ? 0.34 : 0.2) + 0.12 * Math.sin(T * 5 + z.id), 1, 1.3); const q = fract1(T * 0.45 + z.id * 0.37); if (on) { _uv.lerpVectors(z.A, z.B, q); puff(_uv, _uw.set(0, 0, 0), { col, hot: 2.6, a: 0.8 * Math.sin(q * 3.14159), s0: 0.24, s1: 0.1, life: 0.06 }); } }
  return true;
}
const fract1 = x => x - Math.floor(x);
// shots of the new guns, in place of the shapes drawProps draws for the rest
function nhShot(s) {
  if (s.k === 'bolts') { _uv.copy(s.v).normalize(); _uw.copy(s.p).addScaledVector(_uv, -2.4); streak(_uw, s.p, 0.05, 0xffd2a0, 0.85, 0, 2.4); streak(_uv.multiplyScalar(-0.55).add(s.p), s.p, 0.035, 0x9a9a9a, 1, 2, 1); return true; }
  if (s.k === 'gust') { _uv.copy(s.v).normalize(); _uw.copy(s.p).addScaledVector(_uv, -1.7); streak(_uw, s.p, 0.2, 0xd6f2f2, 0.5, 0, 1.1); puff(s.p, _uw.copy(s.v).multiplyScalar(0.2), { col: 0xe6f6f4, a: 0.3, s0: 0.42, s1: 0.95, life: 0.26, jit: 0.12, kind: 1, add: 0.3, drag: 3 }); if (!LITE && Math.random() < 0.5) puff(s.p, _uw.multiplyScalar(0.6), { col: HTEAMS[s.team].col, hot: 1.4, a: 0.4, s0: 0.14, s1: 0.05, life: 0.25, spread: 3 }); return true; }
  if (s.k === 'net') { let m = s.mesh; if (!m) { m = s.mesh = nhProp('net', s.team); HG.add(m); HM.props.push(s); } m.position.copy(s.p); m.quaternion.setFromUnitVectors(AZ, _uv.copy(s.v).normalize()); m.rotateZ(s.t * 9); m.scale.setScalar(0.2 + 1.0 * smooth(0, 0.28, s.t)); if (s.t < 0.2) streak(muzzle(s.u, 0, HV()), s.p, 0.02, 0x9a9a9a, 0.6, 2, 0.8); return true; }
  return false;
}
// what shows on a bird itself: the net round it, a mark from a wire, air under it
function nhBird(u, dt) {
  const V = u.V, on = u.alive && (u.snagT > 0 || V.snK > 0 && u.slowT > 0); V.snK = clamp((V.snK || 0) + (u.snagT > 0 && u.alive ? dt * 9 : -dt * 3), 0, 1);
  if (V.snK > 0.01) { if (!V.sn) { V.sn = new THREE.Mesh(domeGeo, wireMat(16, 0.05, 0xffb060)); V.sn.renderOrder = 4; u.mesh.group.add(V.sn); } const k = V.snK * (u.snagT > 0 ? 1 : 1); V.sn.visible = true; V.sn.scale.set(0.58, 0.34, 0.62).multiplyScalar(u.H.scale * (1.35 - 0.35 * k)); V.sn.material.uniforms.uA.value = k; V.sn.material.uniforms.uL.value.copy(sunDir); } else if (V.sn) V.sn.visible = false;
  if (u.alive && u.mvS?.id === 'hop' && Math.random() < dt * 70) puff(u.pos, _uw.set(0, -5, 0), { col: 0xe8f6f6, a: 0.3, s0: 0.3, s1: 1.2, life: 0.5, jit: u.H.r * 1.6, kind: 1, add: 0.2, drag: 2 });
}
const NHFX = {
  impact(d) { if (d.k === 'bolts') { impactFx(d.p, d.n, d.kind, false, d.team); HSND.play(d.kind === 'unit' ? 'thud' : d.kind === 'shield' ? 'shield' : 'tick', d.p, 0.55); } else if (d.k === 'gust') { const f = d.kind === 'friend'; puffs(f ? 7 : 5, d.p, HV(0, f ? 2 : 0.5, 0), { col: f ? 0xa8ffd0 : 0xe6f2f4, hot: f ? 1.6 : 1, a: 0.45, s0: 0.2, s1: 0.9, life: 0.4, spread: 6, kind: f ? 0 : 1, add: f ? 1 : 0.2, drag: 4 }); hRing(d.p, d.n, 0.9, 0.3, f ? 0xa0ffc8 : 0xdff1ff); HSND.play(f ? 'mend' : 'puffhit', d.p, f ? 1 : 0.7); } else if (d.k === 'net') { puffs(8, d.p, d.n, { col: 0xd8d0c0, a: 0.6, s0: 0.08, s1: 0.04, life: 0.5, spread: 6, kind: 2, add: 0, g: 8 }); HSND.play('snag', d.p, 1); } },
  ability(d) { const u = d.u, p = u === HM.me ? null : u.pos; if (d.id === 'net') { HSND.play('netgo', p, 1); if (u.V) u.V.kick = 1.3; } else if (d.id === 'wire') { const z = nhLast(u, 'wire'); HSND.play('wire', z ? z.pos : p, 1); if (z) for (const q of [z.A, z.B]) { puffs(6, q, HV(), { col: 0xffd9a0, hot: 2.4, a: 1, s0: 0.1, s1: 0.02, life: 0.3, spread: 6, kind: 2, g: 6 }); puffs(3, q, HV(), { col: 0x9a948a, a: 0.4, s0: 0.15, s1: 0.6, life: 0.6, spread: 2, kind: 1, add: 0 }); } }
    else if (d.id === 'windwall') { HSND.play('gale', p, 1); aimVec(u, _uv); hRing(u.pos, _uv, 3, 0.4, 0xdff1ff); } else if (d.id === 'tailwind') { HSND.play('gale', p, 1.2); aimVec(u, _uv); if (u.V) u.V.kick = 1; hRing(HV().copy(u.pos).addScaledVector(_uv, 2), _uv, 2.4, 0.35, 0xdff1ff); hRing(HV().copy(u.pos).addScaledVector(_uv, 8), _uv, 6, 0.55, 0xdff1ff); const m = new THREE.Mesh(coneGeo(), windMat(2, HTEAMS[u.team].col)); m.position.copy(u.pos); m.quaternion.setFromUnitVectors(AZ, _uv); m.scale.set(18, 18, 18); m.renderOrder = 5; HG.add(m); NHBL.push({ m, t: 0 }); for (let i = 0; i < (LITE ? 14 : 34); i++) { const v = _uw.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.9).add(_uv).multiplyScalar(26 + Math.random() * 16); puff(_nh4.copy(u.pos).addScaledVector(_uv, 1.5), v, { col: i % 3 ? 0xe8f2f4 : 0xa8ffd0, hot: i % 3 ? 1 : 1.5, a: 0.34, s0: 0.3, s1: 1.7, life: 0.6, kind: i % 3 ? 1 : 0, add: 0.3, drag: 2 }); } } },
  move(d) { const u = d.u, p = u === HM.me ? null : u.pos; if (d.id === 'kick') { const n = HV(), at = nearSurf(u.pos, 8, n), v = _uw.copy(u.vel).normalize(); HSND.play(at < 8 ? 'kick' : 'puffhit', p, 1); if (at < 8) { _uv.copy(u.pos).addScaledVector(n, -at); hRing(_uv, n, 2.2, 0.4, 0xe8dcc8); impactFx(_uv, n, HB.kind && SURF[HB.kind] ? HB.kind : 'rock', true, u.team); } else hRing(u.pos, v, 1.6, 0.35, 0xdff1ff); } else if (d.id === 'hop') { HSND.play('hop', p, 1); _uv.copy(u.pos).setY(u.pos.y - 0.6); hRing(_uv, AY, 3.2, 0.5, 0xdff6f6); hRing(_uv.setY(_uv.y - 1), AY, 2, 0.4, 0xffffff); puffs(14, _uv, HV(0, -4, 0), { col: 0xe8f4f6, a: 0.34, s0: 0.4, s1: 1.8, life: 0.7, spread: 8, kind: 1, add: 0.15, drag: 3 }); } },
  zoneBreak(d) { if (d.z.k !== 'cage') return; HSND.play('snap', d.z.pos, 1.4); for (let i = 0; i < 30; i++) { const v = HV(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); puff(_uv.copy(d.z.pos).addScaledVector(v, d.z.r), v.multiplyScalar(-2), { col: 0xb8b8b8, a: 0.9, s0: 0.2, s1: 0.1, life: 0.9, kind: 2, add: 0.4, g: 9 }); } }
};
const NHBL = []; // blasts of wind still on their way
Object.assign(NHFX, {
  netted(d) { HSND.play('snag', d.u === HM.me ? null : d.u.pos, 1.1); if (d.u === HM.me) { HUD.say(d.wire ? 'Tripwire!' : 'Netted: no moves for a moment', 1.2); shake = Math.max(shake, 0.4); } },
  wireHit(d) { const z = d.z; HSND.play('snap', z.pos, 1.2); for (let i = 0; i <= 10; i++) puffs(1, _uv.lerpVectors(z.A, z.B, i / 10), HV(0, 1, 0), { col: 0xffd9a0, hot: 2.2, a: 0.9, s0: 0.1, s1: 0.03, life: 0.45, spread: 5, kind: 2, g: 8 }); if (d.t) boomFx(d.t.pos, 1.1, HTEAMS[z.team].col); if (d.u === HM.me) HUD.say(d.t ? `Your wire caught ${d.t.name}` : 'Your wire came loose', 1.4); },
  cageHit(d) { const m = d.z.sh; if (m) { const l = m.worldToLocal(d.p.clone()); m.material.uniforms.uH.value.set(l.x, l.y, l.z, HP.uT.value); } HSND.play('clang', d.p, 0.8); puffs(5, d.p, HV(), { col: HTEAMS[d.z.team].col, hot: 2.4, a: 0.9, s0: 0.12, s1: 0.03, life: 0.3, spread: 6, kind: 2 }); if (d.u === HM.me) shake = Math.max(shake, 0.25); },
  bent(d) { const m = d.z.wm; if (m) { const l = m.worldToLocal(d.p.clone()), h = m.material.uniforms.uHits.value; m.hi = ((m.hi || 0) + 1) % 4; h[m.hi].set(l.x, l.y, l.z, HP.uT.value); } HSND.play('puffhit', d.p, 0.8); HL.live.push({ a: d.p, b: d.p.clone().addScaledVector(d.v, 0.05), t: 0, T: 0.18, w: 0.05, col: 0xe0f4ff }); },
  noWire() { HSND.play('empty', null, 0.8); HUD.say('No second surface close enough for a wire', 1.4); }
});
function nhBlasts(dt) { for (let i = NHBL.length - 1; i >= 0; i--) { const b = NHBL[i]; b.t += dt; const k = b.t / 0.55; if (k >= 1) { HG.remove(b.m); b.m.material.dispose(); NHBL.splice(i, 1); continue; } b.m.material.uniforms.uA.value = Math.sin(Math.min(1, k * 1.6) * 1.571) * (1 - k) * 1.6; b.m.scale.setScalar(18 * (0.35 + 0.65 * Math.sqrt(k))); } }
// ---------------------------------------------------------------- icons, sounds and words, put into the shared lists once those exist
function nhInstall() {
  Object.assign(HICON, { bolts: 'M3 9h15M3 16h15M3 23h15M18 9l4-3v6zM18 16l4-3v6zM18 23l4-3v6zM27 6v20', net: 'M16 4l10 6v12l-10 6-10-6V10zM16 4v24M6 10l20 12M26 10L6 22M11 7v18M21 7v18', wire: 'M4 5v22M28 5v22M4 12c8 4 16 4 24 0M4 20c8-4 16-4 24 0M9 9l2 3M21 9l-2 3', lockdown: 'M6 27V13a10 10 0 0120 0v14zM16 3v24M11 5v22M21 5v22M6 18h20', kick: 'M5 4v24M5 16l12-9M17 7l-6 0M17 7l-1 6M12 24l14-4', gust: 'M4 12h13a4 4 0 10-4-4M4 18h20a4 4 0 11-4 4M8 24h6M27 9h2', tailwind: 'M3 10h12l-4-4M15 10l-4 4M3 20h12M10 26h8a4 4 0 004-4M19 5l10 11-10 11', windwall: 'M8 4c-3 8 3 16 0 24M16 4c-3 8 3 16 0 24M24 4c-3 8 3 16 0 24M2 16h3M27 13l3 3-3 3', updraft: 'M16 28V9M10 14l6-6 6 6M6 27c-3-6 2-8 0-14M26 27c3-6-2-8 0-14M11 4h10', hop: 'M16 24V7M9 14l7-7 7 7M7 28h18' });
  Object.assign(GUNS, NHGUNS); Object.assign(gearCols, NHCOLS); Object.assign(MUZ, { bolts: [0xffc890, 0.36, 4], gust: [0xe2f6f6, 0.42, 3] });
  Object.assign(HGTXT, { bolts: 'Three quick bolts to a pull. Best at middle range.', gust: 'Slow puffs of wind. Heal teammates, hurt and push enemies.' }); Object.assign(HVIS, { netted: 1, wireHit: 1, move: HVIS.move });
  for (const k in NHFX) { const f = FX[k]; FX[k] = f ? d => { NHFX[k](d); f(d); } : NHFX[k]; }
  const { noise, osc, kinds: S } = HSND, J = () => 0.94 + Math.random() * 0.12;
  Object.assign(S, {
    bolts: (o, t) => { noise(o, t, 0.03, 5200 * J(), 2200, 'bandpass', 0.6, 1.4); osc(o, t, 0.06, 420 * J(), 130, 'triangle', 0.42); noise(o, t, 0.09, 1500, 420, 'lowpass', 0.3); osc(o, t + 0.012, 0.05, 1900 * J(), 1500, 'square', 0.045); },
    gust: (o, t) => { noise(o, t, 0.24, 380 * J(), 1500, 'bandpass', 0.7, 1.1, 0.02); noise(o, t, 0.3, 2600, 700, 'highpass', 0.05, 0.6, 0.03); osc(o, t, 0.16, 190 * J(), 95, 'sine', 0.3, 0.01); },
    puffhit: (o, t) => { noise(o, t, 0.2, 900 * J(), 260, 'bandpass', 0.5, 0.9, 0.012); osc(o, t, 0.1, 150, 70, 'sine', 0.25); },
    netgo: (o, t) => { osc(o, t, 0.16, 240, 70, 'sine', 0.7); noise(o, t, 0.12, 1800, 500, 'lowpass', 0.7); for (let i = 0; i < 5; i++) noise(o, t + 0.06 + i * 0.045, 0.05, 2400 + i * 260, 1600, 'bandpass', 0.16, 5); },
    snag: (o, t) => { for (let i = 0; i < 6; i++) { osc(o, t + i * 0.022 + Math.random() * 0.01, 0.12, 900 + Math.random() * 1500, 700, 'triangle', 0.07); } noise(o, t, 0.16, 2600, 900, 'bandpass', 0.5, 2); osc(o, t, 0.2, 170, 80, 'triangle', 0.35); },
    wire: (o, t) => { noise(o, t, 0.04, 3600, 1800, 'bandpass', 0.6, 3); osc(o, t + 0.02, 0.5, 330, 660, 'triangle', 0.12, 0.05); noise(o, t + 0.16, 0.04, 3200, 1500, 'bandpass', 0.6, 3); osc(o, t + 0.17, 0.7, 880, 874, 'sine', 0.1); },
    snap: (o, t) => { noise(o, t, 0.05, 6200, 2400, 'bandpass', 0.8, 1.2); osc(o, t, 0.5, 1500, 260, 'triangle', 0.2); osc(o, t + 0.01, 0.35, 2300, 500, 'triangle', 0.1); },
    kick: (o, t) => { osc(o, t, 0.13, 190, 60, 'sine', 0.8); noise(o, t, 0.09, 1600, 500, 'lowpass', 0.7); noise(o, t + 0.03, 0.4, 700, 2400, 'bandpass', 0.35, 0.8, 0.04); },
    hop: (o, t) => { noise(o, t, 0.5, 320, 2400, 'bandpass', 0.75, 0.9, 0.04); osc(o, t, 0.35, 120, 330, 'sine', 0.25, 0.03); },
    gale: (o, t) => { noise(o, t, 0.9, 260, 1300, 'bandpass', 0.95, 0.8, 0.07); noise(o, t + 0.05, 1.1, 1900, 420, 'bandpass', 0.3, 1.6, 0.12); osc(o, t, 0.6, 85, 130, 'sine', 0.35, 0.06); }
  });
}
