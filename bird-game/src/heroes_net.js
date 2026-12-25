// ================================================================ HERO MODE: online matches over the page's own room connection
// Every page flies its own bird and applies damage to it. One page is the referee: it runs the computer players, the objective, the clock and who sits where.
// If the referee leaves, the next page takes over from what it already knows. Everything travels as presence: a full state plus a short log of numbered moments.
const HN = { on: false, room: null, me: '', peers: new Map(), seq: 0, log: [], agg: new Map(), sendT: 0, refT: 0, ep: 0, host: false, id: '', seed: 0, idx: 1, code: '', off: null, noRef: 0, nextT: 0, apply: false, cap: new Map(), sent: 0, bytes: 0, drop: 0, over: -2 };
const HKEYS = Object.keys(HEROES), hr1 = x => Math.round(x * 10) / 10, hr2 = x => Math.round(x * 100) / 100, hnNow = () => performance.now();
const hnUnit = i => HM.units.find(u => u.sid === i) || null, hnFin = a => Array.isArray(a) && a.every(x => typeof x === 'number' && isFinite(x));
const hnFresh = p => hnNow() - p.t < 5000 && !p.z;
const HF = { alive: 1, bar: 2, perch: 4, boost: 8, fire: 16, cloak: 32, plate: 64, ramp: 128, watch: 256, scope: 512, burn: 1024, thrust: 2048, chan: 4096, prot: 32768, reveal: 65536, slow: 131072, reload: 262144, mark: 524288, quiet: 1048576, snag: 2097152, wired: 4194304, amb: 16777216 }, HDASH = ['', 'slam', 'stoop', 'sonic'];
// ---------------------------------------------------------------- one bird as a row of numbers
// charges travel too (last number of the row: uses left, and tenths of a second to the next), so whoever flies this bird next knows what it has left
const hnCh = c => c ? clamp(c.n, 0, 7) + 8 * clamp(Math.round(c.t * 10), 0, 127) : 0, hnUnCh = (c, v) => { if (!c) return; c.n = Math.min(c.max, v & 7); c.t = c.n < c.max ? clamp((v >> 3) / 10, 0.05, c.cd) : 0; };
function hnPack(u) {
  let f = (u.alive ? HF.alive : 0) | (u.barOn ? HF.bar : 0) | (u.perched ? HF.perch : 0) | (u.boosting ? HF.boost : 0) | (u.cloakT > 0 ? HF.cloak : 0) | (u.plateT > 0 ? HF.plate : 0) | (u.rampT > 0 ? HF.ramp : 0) | (u.watchT > 0 ? HF.watch : 0) | (u.scope > 0.5 ? HF.scope : 0) | (u.burnT > 0 ? HF.burn : 0) | (u.thrust > 0.5 ? HF.thrust : 0) | (u.channel ? HF.chan : 0) | (u.protT > 0 ? HF.prot : 0) | (u.revealT > 0 ? HF.reveal : 0) | (u.slowT > 0 ? HF.slow : 0) | (u.reloadT > 0 ? HF.reload : 0) | (u.markT > 0 ? HF.mark : 0) | (u.amb ? HF.amb : 0) | (u.snagT > 0 ? HF.snag : 0) | (u.wireT > 0 ? HF.wired : 0) | (u.quietT > 0 || u === HM.me && u.fly && ab.silent > 0.5 ? HF.quiet : 0) | (u.dash ? Math.max(1, HDASH.indexOf(u.dash.k)) << 13 : 0);
  const gun = u.H.gun.id === 'smg' && u.shotT < 0.15 && u.alive && u.reloadT <= 0; if (gun) f |= HF.fire;
  const r = [u.sid, HKEYS.indexOf(u.hero), f, hr1(u.pos.x), hr1(u.pos.y), hr1(u.pos.z), hr1(u.vel.x), hr1(u.vel.y), hr1(u.vel.z), hr2(wrapPi(u.yaw)), hr2(u.pitch), Math.round(u.hp), Math.round(u.armor), Math.round(u.shield), Math.round(u.extraArmor), Math.round(u.barHp || 0), u.beam ? u.beam.sid ?? -1 : -1, hr2(u.charge || 0), Math.round(100 * u.ult / u.H.ult.cost), u.k, u.d, u.as, Math.round(u.dmgOut), Math.round(u.healOut), Math.round(u.blocked), Math.round(u.objT)];
  if (gun) { const a = u.cmd.aimPt || aimVec(u, HV()).multiplyScalar(60).add(u.pos); r.push(hr1(a.x), hr1(a.y), hr1(a.z)); } r.push(hnCh(u.mv) + 1024 * hnCh(u.ch1) + 1048576 * pkCode(u)); return r;
}
function hnRead(r, from) {
  if (!hnFin(r) || r.length < 26) return; const u = hnUnit(r[0]); if (!u || u.own || !hnOwns(from, u)) return; const f = r[2], t = hnNow(), hero = HKEYS[r[1]];
  if (hero && hero !== u.hero) { u.hero = hero; u.H = HEROES[hero]; resetUnit(u); hmEv('swap', { u }); }
  if (Math.abs(r[3] - HM.C.x) > 900 || Math.abs(r[5] - HM.C.z) > 900 || Math.abs(r[4]) > 1500) return; const cl = (x, a, b) => clamp(x, a, b), H = u.H;
  u.np = u.np || HV(); u.nv = u.nv || HV(); u.np.set(r[3], r[4], r[5]); u.nv.set(cl(r[6], -160, 160), cl(r[7], -160, 160), cl(r[8], -160, 160)); u.nt = t; u.nyaw = r[9]; u.npitch = cl(r[10], -1.45, 1.45);
  const al = !!(f & HF.alive); if (al && !u.alive && t - (u.koAt || 0) > 700) { u.alive = true; u.deadT = 0; u.hits.clear(); u.pos.copy(u.np); u.vel.copy(u.nv); u.yaw = u.nyaw; hmEv('spawn', { u }); } else if (!al && u.alive && t - (u.upAt || 0) > 700) { u.offT = (u.offT || 0) + 1; if (u.offT > 6) { u.alive = false; u.deadT = 0; u.offT = 0; u.diedAt = u.pos.clone(); u.beam = null; u.barOn = false; } } else u.offT = 0;
  u.hp = cl(r[11], 0, H.hp); u.armor = cl(r[12], 0, H.armor); u.shield = cl(r[13], 0, H.shield); u.extraArmor = cl(r[14], 0, 80); u.barHp = cl(r[15], 0, 5000); u.beam = r[16] >= 0 && u.alive ? hnUnit(r[16]) : null; u.charge = cl(r[17], 0, 1); u.ult = cl(r[18], 0, 100) / 100 * H.ult.cost;
  u.k = r[19] | 0; u.d = r[20] | 0; u.as = r[21] | 0; u.dmgOut = r[22]; u.healOut = r[23]; u.blocked = r[24]; u.objT = r[25];
  const T = (k, b, s = 0.35) => { u[k] = f & b ? Math.max(u[k], s) : 0; }; T('cloakT', HF.cloak); T('plateT', HF.plate); T('rampT', HF.ramp); T('watchT', HF.watch); T('burnT', HF.burn); T('protT', HF.prot); T('revealT', HF.reveal); T('slowT', HF.slow); T('reloadT', HF.reload); T('quietT', HF.quiet); T('markT', HF.mark); T('snagT', HF.snag); T('wireT', HF.wired);
  u.barOn = !!(f & HF.bar) && u.alive; u.perched = !!(f & HF.perch); u.boosting = !!(f & HF.boost); u.nscope = f & HF.scope ? 1 : 0; u.thrust = f & HF.thrust ? 1 : 0; u.channel = f & HF.chan ? { k: 'sonic', t: 1 } : null;
  skNet(u, !!(f & HF.amb)); const dk = HDASH[(f >> 13) & 3]; if (dk) { if (!u.dash || u.dash.k !== dk) u.dash = { k: dk, t: 0, T: 2, d: HV(), sp: 40 }; u.dash.sp = u.nv.length(); u.dash.d.copy(u.nv).normalize(); } else u.dash = null;
  if (r.length === 27 || r.length === 30) { const q = r[r.length - 1] | 0; hnUnCh(u.mv, q & 1023); hnUnCh(u.ch1, q >> 10 & 1023); if (u.ch1) u.cd1 = u.ch1.n ? 0 : u.ch1.t; pkRead(u, q >> 20 & 15); } u.nfire = !!(f & HF.fire) && r.length >= 29; if (u.nfire) { u.cmd.aimPt = u.cmd.aimPt || HV(); u.cmd.aimPt.set(r[26], r[27], r[28]); }
}
// between messages: carry on along the last known course and ease out the difference
const _hnp = HV();
function hnMove(u, dt) {
  u.hurtT += dt; u.shotT += dt; for (const k of ['slowT', 'hasteT', 'protT', 'cloakT', 'markT', 'stunT', 'plateT', 'rampT', 'revealT', 'burnT', 'meleeT', 'watchT', 'quietT']) if (u[k] > 0) u[k] -= dt; tickCh(u.mv, dt); if (u.ch1) tickCh(u.ch1, dt);
  if (!u.alive) { u.deadT += dt; u.vel.y -= 14 * dt; u.vel.multiplyScalar(Math.exp(-0.6 * dt)); u.pos.addScaledVector(u.vel, dt); const f = hmFloor(u.pos.x, u.pos.y, u.pos.z) + 0.3; if (u.pos.y < f) { u.pos.y = f; u.vel.multiplyScalar(0.4); u.vel.y = 0; } u.respawnT = Math.max(0, (u.respawnT || 0) - dt); return; }
  if (!u.np) return; const age = Math.min((hnNow() - u.nt) / 1000 + 0.05, 0.35); _hnp.copy(u.np).addScaledVector(u.nv, u.perched ? 0 : age); const f = hmGround(_hnp.x, _hnp.z) + 0.3 * u.H.scale; if (_hnp.y < f) _hnp.y = f; const d = u.pos.distanceTo(_hnp);
  if (d > 25) u.pos.copy(_hnp); else { u.pos.addScaledVector(u.nv, u.perched ? 0 : dt); u.pos.lerp(_hnp, 1 - Math.exp(-11 * dt)); } u.vel.lerp(u.nv, 1 - Math.exp(-16 * dt)); u.yaw += wrapPi(u.nyaw - u.yaw) * (1 - Math.exp(-16 * dt)); u.pitch = damp(u.pitch, u.npitch, 16, dt); u.scope = damp(u.scope, u.nscope || 0, 9, dt); u.groundY = hmFloor(u.pos.x, u.pos.y, u.pos.z); u.cmd.yaw = u.yaw; u.cmd.pitch = u.pitch;
  if (u.nfire) { u.cmd.fire = true; u.ammo = u.H.gun.mag; u.reloadT = 0; fireGun(u, dt); u.cmd.fire = false; } else { u.fireT = 0; if (u.beam) u.shotT = 0; if (u.bst > 0) burstNet(u, dt); }
  if (u.watchT > 0) for (const t of HM.units) if (t.own && t.alive && t.team === u.team && t.hasteK <= 1.25 && t.pos.distanceTo(u.pos) < HAREA.watch) { t.hasteT = Math.max(t.hasteT, 0.3); t.hasteK = 1.25; }
}
// ---------------------------------------------------------------- moments: numbered, repeated for about 1.5 seconds, each counted once
function hnEmit(a) { if (HN.on) HN.log.push({ t: hnNow(), n: ++HN.seq, a }); }
const hnV = v => [hr1(v.x), hr1(v.y), hr1(v.z)], hnG = a => hnFin(a) && a.length === 3 ? HV(a[0], a[1], a[2]) : null;
const HMODEV = { zoneOpen: 1, captured: 1, overtime: 1, roundWon: 1, halfOver: 1, checkpoint: 1 };
HM.tap = (k, d) => {
  if (!HN.on || HN.apply) return; const u = d.u; if (k === 'wireHit') { if (u.own) nhTap(k, d); return; }
  if (HMODEV[k]) { if (HN.host) hnEmit(['m', k, d.t ?? d.s ?? -1, d.n ?? 0]); return; }
  if (k === 'impact' && d.k === 'mine') { hnEmit(['x', ...hnV(d.p)]); return; } if (k === 'zoneBreak') { if (d.z.u?.own) hnEmit(['q', d.z.u.sid]); return; }
  if (!u || !u.own || u.sid === undefined) return;
  const at2 = (k === 'ability' || k === 'ult') && nhSend(u, d.id); if (at2) hnEmit(['a', u.sid, k === 'ult' ? 1 : 0, d.id, ...hnV(at2[0]), ...hnV(at2[1])]);
  else if (k === 'ability' || k === 'ult') hnEmit(['a', u.sid, k === 'ult' ? 1 : 0, d.id, ...hnV(u.pos), ...hnV(u.cmd.aimPt || aimVec(u, HV()).multiplyScalar(60).add(u.pos))]);
  else if (k === 'fire') { if (u.H.gun.id !== 'smg' && !burstRest(u)) { const p = d.ends ? d.ends[0].p : HV().copy(d.m).addScaledVector(d.d, 70); hnEmit(['f', u.sid, ...hnV(d.ends && d.ends.length > 1 && u.cmd.aimPt || p), hr2(d.ch || 0)]); } }
  else if (k === 'move') hnEmit(['o', u.sid]); else if (k === 'melee') hnEmit(['e', u.sid]); else if (k === 'slam') hnEmit(['s', u.sid, ...hnV(d.p), d.hit ? 1 : 0]); else if (k === 'stoopHit') hnEmit(['t', u.sid, d.t.sid, Math.round(d.sp)]);
  else if (k === 'ko') hnEmit(['k', u.sid, d.src ? d.src.sid : -1, String(d.how), d.crit ? 1 : 0, d.helpers.map(q => q.sid), ...hnV(u.pos)]); else if (k === 'spawn') hnEmit(['w', u.sid, ...hnV(u.pos)]); else if (k === 'revive') hnEmit(['v', u.sid, ...hnV(u.pos)]);
};
const hnAgg = (key, a, d, n = 1) => { const q = HN.agg.get(key); if (q) { q.d += d; q.n += n; } else HN.agg.set(key, { a, d, n }); };
HM.sendHit = (t, dmg, src, o) => { if (HN.on) hnAgg('h' + t.sid + '|' + src.sid + '|' + (o.kind || '') + (o.crit ? 1 : 0), ['h', t.sid, src.sid, String(o.kind || ''), o.crit ? 1 : 0, o.ult === 0 ? 1 : 0], dmg); };
HM.sendHeal = (t, amt, src) => { if (HN.on) hnAgg('l' + t.sid + '|' + src.sid, ['l', t.sid, src.sid], amt); };
HM.sendBar = (t, dmg, src) => { if (HN.on && src?.own) hnAgg('b' + t.sid + '|' + src.sid, ['b', t.sid, src.sid], dmg); if (HN.on && src?.own) pkSeen('b', t, src, ['b', t.sid, src.sid, dmg]); };
HM.sendZone = (z, dmg, src) => { if (HN.on && src?.own && z.u) hnAgg('z' + z.u.sid + '|' + src.sid, ['z', z.u.sid, src.sid], dmg); };
HM.sendPush = (t, x, y, z) => hnEmit(['p', t.sid, hr1(x), hr1(y), hr1(z)]); HM.sendDrag = (t, u) => { if (u.own) hnEmit(['d', t.sid, u.sid]); }; HM.sendPing = (u, k, p, t) => hnEmit(['u', u.sid, k, hr1(p.x), hr1(p.y), hr1(p.z), t ? t.sid : -1]); HM.sendMark = t => hnEmit(['i', t.sid]); HM.sendRevive = t => hnEmit(['r', t.sid]); HM.sendClean = t => hnEmit(['c', t.sid]); HM.sendPack = p => hnEmit(['g', HM.packs.indexOf(p)]);
const hnOwns = (peer, u) => u.peer ? u.peer === peer : HN.refPeer === peer;
// nobody can do more to you per second than the strongest honest burst, from further than their weapon reaches
function hnAllow(k, amt, per) { const t = hnNow() / 1000, c = HN.cap.get(k) || { v: per, t }; c.v = Math.min(per, c.v + (t - c.t) * per * 0.6); c.t = t; HN.cap.set(k, c); const q = Math.min(amt, Math.max(0, c.v)); c.v -= q; return q; }
const HREACH = { cannon: 175, smg: 175, darts: 150, scatter: 80, rifle: 430, beam: 45, grapple: 60, mine: 9999, slam: 45, stoop: 45, sonic: 60, ram: 30, talon: 25, bolts: 130, gust: 85, net: 85, wire: 9999, lockdown: 85 };
function hnEvent(a, from) {
  if (!Array.isArray(a) || typeof a[0] !== 'string') return; const k = a[0], N = i => typeof a[i] === 'number' && isFinite(a[i]) ? a[i] : 0;
  if (k === 'm') { if (from !== HN.refPeer || !Object.hasOwn(HMODEV, a[1])) return; const Z = HM.mode.Z, v = N(2); FXq(a[1], { t: v, s: v, n: N(3), z: Z, p: HM.mode.pos || HM.C }); return; }
  if (k === 'n' || k === 'y') return nhEvent(a, from);
  if (k === 'x') { const p = hnG(a.slice(1, 4)); if (!p) return; let b = null, bd = 6; for (const s of HM.shots) if (s.k === 'mine' && !s.u.own && s.p.distanceTo(p) < bd) { bd = s.p.distanceTo(p); b = s; } if (b) { HM.shots.splice(HM.shots.indexOf(b), 1); hmEv('impact', { k: 'mine', p, n: HV(0, 1, 0), kind: 'air', team: b.team }); } return; }
  if (k === 'j') { const u = hnUnit(N(1)); if (u && !u.own && hnOwns(from, u)) HM.mode?.netLet?.(u, a); return; }
  if (k === 'g') { const p = HM.packs[N(1)]; if (p && p.t <= 0) { p.t = p.big ? 20 : 12; hmEv('pack', { p, on: false, u: null }); } return; }
  const u = hnUnit(N(1)); if (!u) return; const s = 'hlbzd'.includes(k) ? hnUnit(N(2)) : null; if ('hlbzd'.includes(k) && (!s || s.own || !hnOwns(from, s))) return; if (s && HN.host) pkSeen(k, u, s, a); // the referee counts towards upgrades
  if ('hlbzdpircv'.includes(k) && k !== 'v') { // things done to one of my birds
    if (!u.own) return;
    if (k === 'r') { if (!u.alive && u.diedAt && HM.units.some(q => q.hero === 'patch' && q.team === u.team && !q.own && hnOwns(from, q))) revive(u); return; } if (!u.alive) return;
    if (k === 'h') { const kind = String(a[3]).slice(0, 12), n = clamp(N(7) | 0, 1, 14); if (!foes(s, u) || s.pos.distanceTo(u.pos) > (HREACH[kind] ?? 60) + 25) { HN.drop++; return; } let d = hnAllow('h' + s.sid, clamp(N(6), 0, 420), 520); for (let i = 0; i < n && u.alive; i++) hurt(u, d / n, s, { net: true, kind, crit: !!a[4], ult: a[5] ? 0 : undefined }); }
    else if (k === 'l') { if (!foes(s, u) && s.pos.distanceTo(u.pos) < 170) heal(u, hnAllow('l' + s.sid, clamp(N(3), 0, 160), 320), s, { net: true }); }
    else if (k === 'b') { const q = hnAllow('b' + s.sid, clamp(N(3), 0, 500), 700); if (u.barOn && foes(s, u)) hurtBarrier(HM.barriers.find(b => b.u === u) || { u, team: u.team, hp: u.barHp, pos: u.pos.clone() }, q, null, u.pos.clone()); }
    else if (k === 'z') { const z = HM.zones.find(z => z.u === u && z.hp > 0); if (z && foes(s, u)) hurtZone(z, hnAllow('b' + s.sid, clamp(N(3), 0, 500), 700), null); }
    else if (k === 'd') { if (foes(s, u) && s.pos.distanceTo(u.pos) < 70 && u.protT <= 0) dragTo(u, s, true); }
    else if (k === 'p') { if (u.protT > 0) return; const x = clamp(N(2), -26, 26), y = clamp(N(3), -26, 26), z = clamp(N(4), -26, 26), l = Math.hypot(x, y, z); if (l > 0.1) { const q = hnAllow('p' + u.sid, l, 80) / l; push(u, x * q, y * q, z * q); } }
    else if (k === 'i') u.markT = 8; else if (k === 'c') { u.slowT = u.markT = u.stunT = 0; u.slowK = 1; }
    return; }
  if (u.own || !hnOwns(from, u)) return; if (k === 'u') { if (HM.units.includes(u) && !u.bot) tmNet(u, a); return; } // the rest: things others' birds do, shown here
  if (k === 'a') { if (hnAllow('a' + u.sid, 1, 8) < 1) return; const id = String(a[3]), p = hnG(a.slice(4, 7)), q = hnG(a.slice(7, 10)); if (!p || !q || ![u.H.a1.id, u.H.a2.id, u.H.ult.id, 'sonicGo', 'sonicEnd'].includes(id)) return; if (NHNET.includes(id)) { if (!nhTake(u, id, p, q)) { HN.drop++; return; } } else if (['slow', 'grapple', 'mine', 'drone', 'dome'].includes(id)) { const o = u.pos.clone(), y = u.yaw, z = u.pitch, d = HV().subVectors(q, p); if (p.distanceTo(o) < 30) u.pos.copy(p); u.yaw = Math.atan2(d.x, d.z); u.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); u.cmd.aimPt = q; HAB[id](u); u.pos.copy(o); u.yaw = y; u.pitch = z; } if (id === 'mark') u.markUlt = HM.t + 8; hmEv(a[2] ? 'ult' : 'ability', { u, id }); }
  else if (k === 'f') { const p = hnG(a.slice(2, 5)); if (!p || !u.alive || u.H.gun.type === 'beam') return; const c = u.cmd, d = u.dash, h = u.channel; c.aimPt = p; u.ammo = 9; u.reloadT = 0; u.fireT = 0; u.bloom = 0; u.stunT = 0; u.dash = u.channel = null; const b = u.barOn; u.barOn = false; if (u.H.gun.type === 'charge') { u.held = true; u.charge = clamp(N(5), 0, 1); c.fire = false; } else c.fire = true; fireGun(u, 0); c.fire = false; u.dash = d; u.channel = h; u.barOn = b; }
  else if (k === 'o') { hmEv('move', { u, id: MOVES[u.H.kind].id }); if (u.H.kind === 'vulture' && typeof mvLift === 'function') mvLift(u); } // the sound, and a lift for my own birds near it
  else if (k === 'e') hmEv('melee', { u }); else if (k === 's') { const p = hnG(a.slice(2, 5)); if (p) hmEv('slam', { u, p, n: HV(0, 1, 0), hit: !!a[5] }); } else if (k === 't') { const t = hnUnit(N(2)); if (t) hmEv('stoopHit', { u, t, sp: N(3) }); } else if (k === 'q') { const z = HM.zones.find(z => z.u === u && z.hp); if (z) { z.life = 0; hmEv('zoneBreak', { z }); } }
  else if (k === 'w' || k === 'v') { const p = hnG(a.slice(2, 5)); if (!p) return; const h = u.hero; resetUnit(u); u.alive = true; u.upAt = hnNow(); u.pos.copy(p); u.np = p.clone(); u.nv = HV(); u.nt = hnNow(); u.nyaw = u.yaw; u.npitch = 0; if (k === 'w') u.protT = 3; hmEv(k === 'w' ? 'spawn' : 'revive', { u }); }
  else if (k === 'k') { const p = hnG(a.slice(6, 9)), src = hnUnit(N(2)); if (p && p.distanceTo(u.pos) < 60) u.pos.copy(p); if (!u.alive) return; u.koAt = hnNow(); const d = u.d, sk = src ? src.k : 0; knockout(u, src, { kind: String(a[3]).slice(0, 12), crit: !!a[4], helpers: (Array.isArray(a[5]) ? a[5] : []).map(hnUnit).filter(q => q && q !== u).slice(0, 7) }); u.d = d + 1; if (src && !src.own) src.k = sk + 1; if (src === HM.me) HN.kos = (HN.kos || 0) + 1; }
}
function FXq(k, d) { HM.ev.push([k, d]); }
// ---------------------------------------------------------------- who is here, who referees
function hnPeers(ch) {
  for (const p of ch.peers) if (p.sameTab) HN.me = p.peer;
  for (const p of ch.left) HN.peers.delete(p.peer);
  for (const p of [...ch.joined, ...ch.updated]) { if (p.sameTab || p.kind !== 'viewer') continue; const d = p.presence || {}; let q = HN.peers.get(p.peer); if (!q) { q = { peer: p.peer, seen: -1 }; HN.peers.set(p.peer, q); } q.by = p.by; q.t = hnNow(); q.z = !!d.z; q.skin = Number.isInteger(d.c) && d.c >= 0 && d.c < 5 ? d.c : 0; q.want = HKEYS.includes(d.w) ? d.w : null; q.ref = d.ref && typeof d.ref === 'object' && typeof d.ref.ep === 'number' && typeof d.ref.id === 'string' ? d.ref : null; q.d = d; if (HM.on && HM.mode && HN.id && d.id === HN.id) hnTake(q, d); }
  hnElect();
}
function hnTake(q, d) {
  if (Array.isArray(d.u)) for (const r of d.u.slice(0, 8)) hnRead(r, q.peer);
  if (Array.isArray(d.e)) { let top = q.seen; HN.apply = true; try { for (const e of d.e.slice(-80)) { if (!Array.isArray(e) || typeof e[0] !== 'number' || e[0] <= q.seen && q.seen >= 0) continue; top = Math.max(top, e[0]); if (q.seen >= 0) { HN.apply = !'hlbzdpirc'.includes(e[1]); hnEvent(e.slice(1), q.peer); } } } finally { HN.apply = false; } q.seen = Math.max(top, 0); }
}
function hnElect() {
  let best = HN.host ? { ep: HN.ep, peer: HN.me } : null; for (const q of HN.peers.values()) if (q.ref && hnFresh(q) && (!best || q.ref.ep > best.ep || q.ref.ep === best.ep && q.peer < best.peer)) best = { ep: q.ref.ep, peer: q.peer, q };
  if (!best) { HN.refPeer = null; return; } HN.noRef = hnNow(); HN.refPeer = best.peer; if (!best.q) return; HN.ep = best.ep; if (HN.host) hnYield(); hnFollow(best.q);
}
function hnGive(u) { u.own = u.fly = false; u.bot = null; u.remote = hnMove; u.np = null; u.nfire = false; u.cmd.fire = false; u.dragBy = null; }
function hnYield() { HN.host = false; HM.guest = true; for (const u of HM.units) if (!u.peer) hnGive(u); HN.room?.presence({ ref: null }).catch(() => {}); }
// take over from the last known state: the computer players wake up where they are
function hnClaim() { HN.host = true; HM.guest = false; HN.ep++; HN.refPeer = HN.me; HN.noRef = hnNow(); for (const u of HM.units) if (!u.peer) hnBot(u); if (!HM.over && HM.mode) HUD.say('You are the referee now', 1.6); }
function hnBot(u) { u.peer = null; u.own = true; u.remote = null; u.dash = u.channel = null; u.bot = newBot(HN.lvl || 'normal'); botReset(u); u.name = BNAMES[(u.sid * 5 + HN.seed) % BNAMES.length]; u.cmd.aimPt = null; u.nfire = false; if (u.alive && u.np && u.pos.distanceTo(u.np) > 30) u.pos.copy(u.np); if (!u.alive && !(u.respawnT > 0)) u.respawnT = 2; }
const hnRoster = () => HM.units.map(u => [u.sid, u.team, HKEYS.indexOf(u.hero), u.peer || '']);
const hnHumans = () => HM.units.filter(u => u.peer).length;
function hnFollow(q) {
  const R = q.ref, ro = Array.isArray(R.ro) ? R.ro.filter(r => Array.isArray(r) && Number.isInteger(r[0]) && (r[1] === 0 || r[1] === 1) && HKEYS[r[2]] && typeof r[3] === 'string').slice(0, 8) : []; const mine = ro.find(r => r[3] === HN.me); if (!(typeof R.mode === 'string' && Object.hasOwn(HMODES, R.mode)) || R.mode === 'range') return;
  if (R.id !== HN.id || !HM.on) { if (!mine || ro.length < 2 || hnNow() < (HN.hold || 0)) return; HN.id = R.id; HN.seed = R.seed >>> 0; HN.lvl = typeof R.lvl === 'string' && Object.hasOwn(HLVL, R.lvl) ? R.lvl : 'normal'; HN.mode = R.mode; HM.guest = true; HN.over = -2; for (const p of HN.peers.values()) p.seen = -1; hnEnter(ro); }
  for (const r of ro) { const u = hnUnit(r[0]); if (!u) continue; if (r[3] === HN.me && !u.own) { hnMine(u); } else if (r[3] !== HN.me && u.own) hnGive(u); if (u.peer !== (r[3] || null)) { u.peer = r[3] || null; u.np = null; u.nfire = false; } }
  pkLoad(R.px); if (Array.isArray(R.ms) && HM.mode.load && hnFin(R.ms) && !HM.over) { HN.apply = true; try { HM.mode.load(R.ms); } finally { HN.apply = false; } } HN.nextT = typeof R.nx === 'number' ? R.nx : 0; if (typeof R.ov === 'number' && R.ov > -2 && !HM.over) finish(R.ov);
}
function hnMine(u) { const old = HM.me; u.own = true; u.bot = null; u.remote = null; u.peer = HN.me; HM.me = u; u.nextHero = HN.hero; pkReset(u); if (old && old !== u && old.own && old.peer !== HN.me) hnGive(old); spawnUnit(u); HM.lookYaw = u.yaw; HM.lookPitch = 0; HM.camSnap = true; HUD.reset(); }
function hnEnter(ro) { if (HM.menu) closeMenu(); HM.unlock = false; hmEnter(HN.mode, null, { seed: HN.seed, level: HN.lvl, roster: ro, online: true }); HN.log = HN.log.filter(e => e.a[0] === 'w'); }
// the referee opens a match: people first, computer players in the gaps
function hnOpen() {
  const old = HM.on && HM.mode && HN.id ? HM.units.filter(u => u.peer) : [], people = [[HN.me, HN.hero, old.find(u => u.peer === HN.me)?.team]]; for (const q of HN.peers.values()) if (q.want && hnFresh(q) && people.length < 8) people.push([q.peer, q.want, old.find(u => u.peer === q.peer)?.team]);
  HN.seed = (Math.random() * 4294967296) >>> 0; HN.id = HN.seed.toString(36) + HN.ep; HN.host = true; HM.guest = false; HN.refPeer = HN.me; HN.ep = Math.max(1, HN.ep); HN.nextT = 0; HN.over = -2; const T = [[], []]; for (const [p, h, t] of people) { const k = t !== undefined && T[t].length <= T[1 - t].length && T[t].length < 4 ? t : T[0].length <= T[1].length ? 0 : 1; T[k].push([h, p]); }
  const ro = [], R = mulberry32(HN.seed); for (const t of [0, 1]) { const roles = ['tank', 'support', 'damage', 'damage', 'support', 'tank']; for (const [h] of T[t]) { const i = roles.indexOf(HEROES[h].role); if (i >= 0) roles.splice(i, 1); } while (T[t].length < 4) { const r = roles.shift(), P = HKEYS.filter(h => HEROES[h].role === r), F = P.filter(h => !T[t].some(q => q[0] === h)), L = F.length ? F : P; T[t].push([L[Math.floor(R() * L.length)], '']); } T[t].forEach(([h, p], i) => ro.push([t * 4 + i, t, HKEYS.indexOf(h), p])); }
  for (const p of HN.peers.values()) p.seen = Math.max(p.seen, 0); hnEnter(ro);
}
// seats: a newcomer replaces a computer player, a leaver is replaced by one
function hnSeats() {
  for (const u of HM.units) if (u.peer && u.peer !== HN.me) { const q = HN.peers.get(u.peer); if (!q || !hnFresh(q) || !q.want) { const nm = u.name; hnBot(u); HUD.say(`${nm} left. A computer player steps in`, 1.8); } }
  for (const q of HN.peers.values()) { if (!q.want || !hnFresh(q) || HM.units.some(u => u.peer === q.peer)) continue; const n = [0, 1].map(t => HM.units.filter(u => u.team === t && u.peer).length), t = n[0] === n[1] ? (HM.score[0] <= HM.score[1] ? 0 : 1) : n[0] < n[1] ? 0 : 1, F = HM.units.filter(u => !u.peer && u.team === t), G = F.length ? F : HM.units.filter(u => !u.peer); if (!G.length) continue; const u = G.find(u => u.H.role === HEROES[q.want].role) || G[0]; u.peer = q.peer; hnGive(u); hnNames(); HUD.say(`${u.name} joined`, 1.8); }
}
function hnNames() { for (const u of HM.units) { if (!u.peer) { if (!u.bname) u.bname = BNAMES[(u.sid * 5 + HN.seed) % BNAMES.length]; if (u !== HM.me) u.name = u.bname; continue; } if (u.peer === HN.me) { u.name = 'You'; continue; } const q = HN.peers.get(u.peer), id = q?.by; if (q && (u.skin | 0) !== q.skin) { u.skin = q.skin; dropMesh(u); } if (id && net.user && !(id in net.names)) { net.names[id] = ''; net.user.profiles?.([id]).then(ps => { net.names[id] = (ps && ps[id] && ps[id].name) || ''; }).catch(() => {}); } u.name = (id && net.names[id] || '').split(' ')[0].slice(0, 16) || 'Player ' + (u.sid + 1); } }
// ---------------------------------------------------------------- every frame, and 20 times a second on the wire
function hnFrame(dt) {
  if (!HN.on || !HN.room || HN.hid && document.hidden) return; const now = hnNow(); if (!HN.host) { hnElect(); if (!HN.refPeer && now - HN.noRef > (HM.on && HN.id ? 1200 : 1800) && HN.me) { const C = [...HN.peers.values()].filter(q => hnFresh(q) && q.want && (!HN.id || q.d.id === HN.id)).map(q => q.peer).concat(HN.me).sort(); if (C[0] === HN.me) { if (HM.on && HN.id) hnClaim(); else hnOpen(); } else if (now - HN.noRef > 5000) { if (HM.on && HN.id) hnClaim(); else hnOpen(); } } }
  if (!HM.on || !HN.id) { HN.sendT -= dt; if (HN.sendT <= 0) { HN.sendT = 0.3; hnSend({ w: HN.hero, z: null, id: null, u: null, e: null, n: Math.round(now) }); const f = [...HN.peers.values()].find(q => q.ref && hnFresh(q)); if (f && f.ref.ro?.filter?.(r => r[3]).length >= 8 && now - HN.t0 > 4000) hnJoin(HN.idx + 1); } return; }
  if (HN.host) { hnSeats(); if (HM.over) { HN.nextT = Math.max(0, (HN.nextT || 20) - dt); if (HN.nextT <= 0.05) { hnOpen(); return; } } }
  HN.nameT = (HN.nameT || 0) - dt; if (HN.nameT <= 0) { HN.nameT = 1; hnNames(); }
  HN.sendT -= dt; if (HN.sendT > 0) return; HN.sendT = 0.05; for (const { a, d, n } of HN.agg.values()) hnEmit([...a, hr1(d), n]); HN.agg.clear(); HN.log = HN.log.filter(e => now - e.t < 1500);
  const p = { w: HN.hero, z: null, c: HM.me.skin | 0, id: HN.id, n: Math.round(now), u: HM.units.filter(u => u.own).map(hnPack) }; let L = 0; const e = []; for (let i = HN.log.length - 1; i >= 0; i--) { const s = [HN.log[i].n, ...HN.log[i].a]; L += JSON.stringify(s).length + 1; if (L > 1700) break; e.push(s); } p.e = e.reverse(); HN.refT -= 0.05; if (HN.host && HN.refT <= 0) { HN.refT = 0.2; p.ref = { ep: HN.ep, id: HN.id, seed: HN.seed, mode: HN.mode, lvl: HN.lvl, ro: hnRoster(), ms: HM.mode.state ? HM.mode.state() : null, px: pkSend(), ov: HM.over ? HM.winner : -2, nx: hr1(HN.nextT || 0) }; } hnSend(p);
}
function hnSend(p) { HN.sent++; HN.last = p; HN.room.presence(p).catch(e => { HN.fail = (HN.fail || 0) + 1; if (HN.fail < 3) console.warn('online', e && e.code); }); }
async function hnJoin(idx = 1) {
  const nm = `hero-${biomeBuilt}-${HN.mode}-${(HN.code || 'open').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'open'}-${idx}`; if (HN.off) HN.off(); HN.off = null; const old = HN.room; HN.room = null; if (old) { try { await old.leave(); } catch (e) { /* gone */ } } if (!HN.on) return; let r = null; try { r = await net.room.join(nm); } catch (e) { r = null; }
  if (!r || !HN.on) { if (r) r.leave?.().catch?.(() => {}); HN.on = false; hnStatus('Could not connect. You can still play against the computer.'); return; } Object.assign(HN, { room: r, hid: false, idx, peers: new Map(), log: [], id: '', ep: 0, host: false, refPeer: null, noRef: hnNow(), t0: hnNow(), sendT: 0 }); HN.off = r.onPeers(hnPeers, () => { HN.lost = true; hnLost(); });
}
// the line dropped: carry on alone with computer players
function hnLost() { if (!HN.on) return; HN.on = false; HN.room = null; HM.guest = false; if (HM.on) { for (const u of HM.units) if (u !== HM.me) hnBot(u); HUD.say('Connection lost. Playing on with computer players', 3); } }
function hnStop() { if (HN.off) HN.off(); HN.off = null; const r = HN.room; Object.assign(HN, { on: false, room: null, host: false, id: '', peers: new Map(), log: [] }); HN.agg.clear(); HM.guest = false; if (r) { r.presence({ w: null, ref: null, u: null, e: null }).catch(() => {}); r.leave?.().catch?.(() => {}); } }
const hnStatus = t => { const e = $('hnst'); if (e) e.textContent = t; };
async function hnStart() { if (HN.on) return; await netStart(); if (!net.room) { hnStatus('Online play is not available in this view.'); return; } HN.on = true; HN.mode = hcfg.mode; HN.lvl = hcfg.level; HN.hero = okHero(settings.hero); hnStatus('Looking for a match...'); await hnJoin(1); hnLoop(); }
// before a match is on screen there is no hero frame, so the search keeps its own clock
function hnLoop() { if (!HN.on || HM.on) return; hnFrame(0.1); setTimeout(hnLoop, 100); }
document.addEventListener('visibilitychange', () => { if (!HN.on || !HN.room) return; if (document.hidden) { if ([...HN.peers.values()].some(q => q.want && hnFresh(q))) { if (HN.host) { HN.host = false; HM.guest = true; HN.noRef = hnNow(); for (const u of HM.units) if (!u.peer) hnGive(u); } HN.hid = true; HN.room.presence({ z: 1, ref: null }).catch(() => {}); } } else { HN.hid = false; HN.noRef = hnNow(); HN.sendT = 0; } });
nhInstall(); // Snare's and Squall's icons, sounds, effects and guns join the lists above
