// ================================================================ HERO MODE: upgrades chosen during a match
// Fighting well earns points; at two marks a pair of upgrades opens and you keep one of each pair until the match ends. Nothing here can be bought.
// A hero is one entry in PERKS: [[a, b], [c, d]]. An upgrade can have
//   on.<event>(u, d)   runs on the page that flies u, when u does something: ability, move, fire, slam, stoopHit, hurt (to u), ko (by u)
//   all.<event>(u, d)  runs on every page, for things each page does to its own birds or draws as a zone
//   step(u, dt)        every step while alive     hit(u, t, dmg, o) -> dmg   u's damage on its way out     took(u, dmg, src, o)   u is about to be hurt
//   land(u, t, o)      on the page of the bird u has just hurt     bot(u, b, t, d)   how a computer player makes use of it     g(u) 0..1   a gauge round its icon
// Numbers in the texts are read out of the same constants as the rules, so they can't drift apart.
const PK = { at: [1650, 3900], w: { dmg: 1, heal: 0.8, block: 0.5, obj: 7 }, pace: { bastille: 0.84, redline: 1.45, hush: 1.09, ironclaw: 1.2, longshot: 1.38, patch: 1.07, snare: 1, squall: 1 }, force: null, q: [], tk: 0 }; // force: [{ hero: [0, 1] }, {...}] per team, for tests
const _pk = HV(), _pk2 = HV();
const hasP = (u, id) => !!(u.pkS && u.pkS[id]);
const pkGo = (u, id) => hmEv('perkGo', { u, id }); // an upgrade has just done its work: a pulse on its icon and a small sign in the world
const pkGive = (u, n = 1) => { const c = u.mv; if (!c || c.n >= c.max) return; c.n = Math.min(c.max, c.n + n); if (c.n >= c.max) c.t = 0; if (u === HM.me) hmEv('charge', { u, slot: 'mv' }); }; // movement charges handed back
const pkMates = (u, r, f) => { for (const t of HM.units) if (t !== u && t.alive && t.team === u.team && t.pos.distanceToSquared(u.pos) < r * r) f(t); };
const pkEach = (u, k, dt, T) => { u[k] = (u[k] || 0) + dt; if (u[k] < T) return 0; const q = u[k]; u[k] = 0; return q; };
const pkCone = (u, t, r, c) => { _pk.subVectors(t.pos, u.pos); const L = _pk.length(); return L < r && (L < 2 || _pk.dot(aimVec(u, _pk2)) / L > c); };
// a computer player asks for its movement move, if it has a use to spare and room to go
const pkHop = (u, L = 15, keep = u.bot.keep || 0) => { if (!u.mv || u.mv.n <= keep || u.mv.gap > 0 || u.mvS || u.dash || u.dragBy || u.rush > 0 || u.barOn) return; if (_pk.copy(u.bot.dir).lengthSq() < 0.2) aimVec(u, _pk); _pk.normalize(); if (botRoom(u, _pk.clone(), L)) { u.bot.mvd = _pk.clone(); u.cmd.mv = true; } };
const PERKS = {
  bastille: [[
    { id: 'stored', ic: 'barrier', name: 'Stored thunder', text: 'Your shield saves half of what it stops, up to 90. Your next shell lets it all go.', g: u => (u.pkSt || 0) / 90, step(u) { const q = u.blocked - (u.pkB ?? u.blocked); u.pkB = u.blocked; if (q > 0) u.pkSt = Math.min(90, (u.pkSt || 0) + q * 0.5); },
      on: { fire(u) { const s = HM.shots[HM.shots.length - 1], e = u.pkSt || 0; if (e < 20 || !s || s.u !== u) return; u.pkSt = 0; s.g = { ...s.g, dmg: s.g.dmg + e, splash: s.g.splash + e, sr: s.g.sr + 1 }; pkGo(u, 'stored'); } } },
    { id: 'anvil', ic: 'slam', name: 'Falling anvil', text: 'Each use of your wingbeats takes 3 seconds off Dive slam.', on: { move(u) { if (u.cd2 > 0) pkGo(u, 'anvil'); u.cd2 = Math.max(0, u.cd2 - 3); } }, bot(u, b, t, d) { if (t && u.cd2 > 1 && d < 45) pkHop(u); } }
  ], [
    { id: 'lee', ic: 'support', name: 'In the lee', text: 'Teammates close behind your raised shield mend 18 health a second.', step(u, dt) { if (!u.barOn) return; const q = pkEach(u, 'pkT1', dt, 0.25); if (q) pkMates(u, 10, t => { if (_pk.subVectors(t.pos, u.pos).dot(aimVec(u, _pk2)) < 2.5) heal(t, 18 * q, u); }); } },
    { id: 'after', ic: 'slow', name: 'Aftershock', text: 'Dive slam leaves rough air for 3.5 seconds. Enemies in it fly slower and hit softer.', all: { slam(u, d) { if (d.hit) HM.zones.push({ k: 'slow', team: u.team, u, pos: d.p.clone(), r: 12, life: 3.5, t: 0, id: HM.nextId++ }); } } }
  ]],
  redline: [[
    { id: 'lap', ic: 'smg', name: 'Hot lap', text: 'Power burst also loads 24 rounds, even in the middle of a reload.', on: { move(u) { u.ammo = Math.min(u.H.gun.mag, Math.max(0, u.ammo) + 24); if (u.reloadT > 0) { u.reloadT = 0; hmEv('reloaded', { u }); } pkGo(u, 'lap'); } }, bot(u, b, t, d) { if (t && u.ammo < 10 && d < 40) pkHop(u, 46); } },
    { id: 'bounce', ic: 'stoop', name: 'On the rebound', text: 'A Stoop strike that hits gives back an Afterburner use.', on: { stoopHit(u) { const c = u.ch1; if (!c || c.n >= c.max) return; c.n++; if (c.n >= c.max) c.t = 0; pkGo(u, 'bounce'); } } }
  ], [
    { id: 'finish', ic: 'damage', name: 'Photo finish', text: 'A knockout refills Power burst and mends 50 health.', on: { ko(u) { fillCh(u.mv); heal(u, 50, null); pkGo(u, 'finish'); } } },
    { id: 'spare', ic: 'burner', name: 'Spare gear', text: 'Below a third of your health, every charge comes back and you surge away. Once every 25 seconds.', g: u => clamp(1 - ((u.pkSp || 0) - HM.t) / 25, 0, 1), on: { hurt(u) { if (u.hp <= 0.01 || u.hp > u.H.hp / 3 || HM.t < (u.pkSp || 0)) return; u.pkSp = HM.t + 25; fillCh(u.mv); if (u.ch1) fillCh(u.ch1); u.hasteT = Math.max(u.hasteT, 1.5); u.hasteK = Math.max(u.hasteK, 1.35); pkGo(u, 'spare'); } } }
  ]],
  hush: [[
    { id: 'moon', ic: 'darts', name: 'First light', text: 'The first dart after a Ghost swoop mends 75 or hurts 50.', g: u => u.pkMo > HM.t ? 1 : 0, on: { move(u) { u.pkMo = HM.t + 6; }, fire(u) { const s = HM.shots[HM.shots.length - 1]; if (!(u.pkMo > HM.t) || !s || s.u !== u) return; u.pkMo = 0; s.g = { ...s.g, dmg: 50, heal: 75 }; pkGo(u, 'moon'); } }, bot(u, b) { if (b.heal && frac(b.heal) < 0.6 && !(u.pkMo > HM.t)) pkHop(u, 24); } },
    { id: 'lull', ic: 'slow', name: 'Lullaby', text: 'Hush field also mends you and your teammates inside it, 22 health a second.', step(u, dt) { const q = pkEach(u, 'pkT1', dt, 0.25); if (q) for (const z of HM.zones) if (z.k === 'slow' && z.u === u) for (const t of HM.units) if (t.alive && t.team === u.team && t.pos.distanceTo(z.pos) < z.r) heal(t, 22 * q, t === u ? null : u); }, bot(u, b) { const t = b.heal; if (t && u.cd2 <= 0 && frac(t) < 0.65 && t.pos.distanceTo(u.pos) < 40 && pkCone(u, t, 45, 0.98)) u.cmd.a2 = true; } }
  ], [
    { id: 'pair', ic: 'cloak', name: 'Two in the dark', text: 'Silent cloak also hides and hurries teammates within 14 metres for 4 seconds.', all: { ability(u, d) { if (d.id !== u.H.a1.id) return; pkMates(u, 14, t => { if (!t.own) return; t.cloakT = Math.max(t.cloakT, 4); t.hasteT = Math.max(t.hasteT, 4); t.hasteK = Math.max(t.hasteK, 1.25); for (const q of HM.units) if (q.bot && q.bot.tgt === t) q.bot.tgt = null; }); } }, bot(u, b) { if (u.cd1 > 0) return; let n = 0; pkMates(u, 14, t => { if (t.hurtT < 1 && frac(t) < 0.45) n++; }); if (n) u.cmd.a1 = true; } },
    { id: 'omen', ic: 'talon', name: 'Bad omen', text: 'For 2.5 seconds after you leave the cloak, your darts hurt 35% more.', g: u => u.pkOm > HM.t ? 1 : 0, step(u) { if (u.cloakT > 0) u.pkCl = 1; else if (u.pkCl) { u.pkCl = 0; u.pkOm = HM.t + 2.5; } }, hit: (u, t, dmg, o) => o.kind === 'darts' && u.pkOm > HM.t ? dmg * 1.35 : dmg, bot(u, b, t, d) { if (t && u.cd1 <= 0 && d < 40 && !b.retreat && !b.heal && frac(u) > 0.5) u.cmd.a1 = true; } }
  ]],
  ironclaw: [[
    { id: 'leash', ic: 'grapple', name: 'Short leash', text: 'A grapple that catches loads your scatter guns, and the next blast hits 60% harder.', g: u => u.pkLe ? 1 : 0, hit(u, t, dmg, o) { if (o.kind === 'grapple') { u.ammo = u.H.gun.mag; u.reloadT = 0; u.pkLe = 1; pkGo(u, 'leash'); } return o.kind === 'scatter' && u.pkLe ? dmg * 1.6 : dmg; }, on: { fire(u) { u.pkLe = 0; } } },
    { id: 'barbs', ic: 'plate', name: 'Barbed plates', text: 'While Lock plates holds, 25% of each hit goes back to whoever dealt it.', took(u, dmg, src, o) { if (u.plateT > 0 && src && foes(src, u) && o.kind !== 'plate') PK.q.push([src, dmg * 0.25, u]); } }
  ], [
    { id: 'ram', ic: 'rampage', name: 'Battering ram', text: 'Fly into enemies during your wingbeats to hit them for 45 and throw them aside.', on: { move(u) { u.pkRam = HM.t + 1.6; u.pkHit = new Set(); } }, step(u) { if (!(u.pkRam > HM.t)) return; for (const t of HM.units) if (t.alive && foes(t, u) && !u.pkHit.has(t) && t.pos.distanceTo(u.pos) < u.H.r + t.H.r + 1.1) { u.pkHit.add(t); hurt(t, 45, u, { kind: 'ram' }); _pk.subVectors(t.pos, u.pos).normalize(); push(t, _pk.x * 15, 6, _pk.z * 15); hmEv('ram', { u, t }); pkGo(u, 'ram'); } }, bot(u, b, t, d) { if (t && d < 13 && b.los !== false && !b.retreat) { pkHop(u, Math.max(4, d - 2)); if (u.cmd.mv) u.bot.mvd = t.pos.clone().sub(u.pos).normalize(); } } },
    { id: 'cover', ic: 'tank', name: 'Shared plates', text: 'Lock plates also gives teammates within 14 metres 60 armour for 4 seconds.', all: { ability(u, d) { if (d.id === u.H.a2.id) pkMates(u, 14, t => { if (t.own) { t.extraArmor = Math.max(t.extraArmor, 60); t.pkSh = 4; } }); } } }
  ]],
  longshot: [[
    { id: 'snap', ic: 'rifle', name: 'Snap shot', text: 'After a Hover dash your next shot is at full power, scope or no scope.', g: u => u.pkFull ? 1 : 0, on: { move(u) { u.pkFull = 1; }, fire(u) { if (u.pkFull) pkGo(u, 'snap'); u.pkFull = 0; } }, step(u) { if (u.pkFull && u.held) u.charge = 1; }, bot(u, b, t, d) { if (t && !u.pkFull && b.los !== false && d < 90 && u.scope < 0.3) pkHop(u, 13); } },
    { id: 'string', ic: 'hover', name: 'Clean streak', text: 'Each rifle hit in a row adds 10%, up to 30%. A miss or a Hover dash starts it again.', g: u => (u.pkN || 0) / 3, hit(u, t, dmg, o) { if (o.kind !== 'rifle') return dmg; u.pkOk = 1; return dmg * (1 + 0.1 * (u.pkN || 0)); }, on: { fire(u) { u.pkN = u.pkOk ? Math.min(3, (u.pkN || 0) + 1) : 0; u.pkOk = 0; }, move(u) { u.pkN = 0; } } }
  ], [
    { id: 'web', ic: 'mine', name: 'Sticky mines', text: 'Whoever sets off a Drift mine is slowed and marked for 4 seconds. Marked birds take 15% more.', land(u, t, o) { if (o.kind !== 'mine') return; t.slowT = Math.max(t.slowT, 4); t.slowK = 0.6; t.markT = Math.max(t.markT, 4); } },
    { id: 'cold', ic: 'damage', name: 'Cold blood', text: 'A knockout or a head shot gives back a Hover dash and takes 2 seconds off Drift mine.', hit(u, t, dmg, o) { if (o.crit && o.kind === 'rifle') { pkGive(u); u.cd2 = Math.max(0, u.cd2 - 2); pkGo(u, 'cold'); } return dmg; }, on: { ko(u) { pkGive(u); u.cd2 = Math.max(0, u.cd2 - 2); pkGo(u, 'cold'); } } }
  ]],
  patch: [[
    { id: 'lifts', ic: 'wind', name: 'Kind wind', text: 'Heavy wingbeats also mend teammates within 13 metres by 30.', on: { move(u) { let n = 0; pkMates(u, 13, t => { n += heal(t, 30, u); }); if (n > 0) pkGo(u, 'lifts'); } }, bot(u) { let n = 0; pkMates(u, 12, t => { if (frac(t) < 0.75) n++; }); if (n) pkHop(u); } },
    { id: 'fork', ic: 'beam', name: 'Forked beam', text: 'The beam also mends a second hurt teammate near the first, at 40% strength.', step(u, dt) { const a = u.beam; if (!a || foes(a, u) || !u.cmd.fire) { u.pkF = null; return; } const q = pkEach(u, 'pkT1', dt, 0.1); if (!q) return; let b = null, f = 0.98; for (const t of HM.units) if (t !== u && t !== a && t.alive && t.team === u.team && t.pos.distanceTo(a.pos) < 10 && frac(t) < f) { f = frac(t); b = t; } u.pkF = b; if (b) heal(b, u.H.gun.hps * 0.4 * q, u); } }
  ], [
    { id: 'leech', ic: 'talon', name: 'Carrion luck', text: 'Burning an enemy with the beam mends you, and the most hurt teammate within 20 metres, for half the damage.', hit(u, t, dmg, o) { if (o.kind === 'beam') { heal(u, dmg * 0.5, null); let b = null, f = 0.98; pkMates(u, 20, q => { if (frac(q) < f) { f = frac(q); b = q; } }); if (b) heal(b, dmg * 0.5, u); } return dmg; } },
    { id: 'loyal', ic: 'drone', name: 'Loyal drone', text: 'Your Repair drone follows you, and stays 3 seconds longer.', all: { ability(u, d) { if (d.id !== u.H.a1.id) return; for (const z of HM.zones) if (z.u === u && z.k === 'drone' && !z.fol) { z.fol = true; z.life += 3; } } } }
  ]],
  // Snare's net and tripwire hurt with kind 'net' and 'wire'; Squall's Wind wall is a zone 'windwall'
  snare: [[
    { id: 'spring', ic: 'scatter', name: 'Loaded spring', text: 'A wall kick loads the carbine, and it hits 20% harder for 2 seconds.', g: u => u.pkKi > HM.t ? 1 : 0, on: { move(u) { u.ammo = u.H.gun.mag; u.reloadT = 0; u.pkKi = HM.t + 2; pkGo(u, 'spring'); } }, hit: (u, t, dmg, o) => u.pkKi > HM.t && o.kind === u.H.gun.id ? dmg * 1.2 : dmg, bot(u, b, t, d) { if (t && d < 40 && u.ammo < u.H.gun.mag * 0.3) pkHop(u, 14); } },
    { id: 'patient', ic: 'mine', name: 'Patient hunter', text: 'When your tripwire catches someone, Net shot is ready at once.', hit(u, t, dmg, o) { if (o.kind === 'wire') { u.cd1 = 0; pkGo(u, 'patient'); } return dmg; } }
  ], [
    { id: 'haul', ic: 'grapple', name: 'Hauled in', text: 'Whoever your net catches is also dragged a few metres towards you.', hit(u, t, dmg, o) { if (o.kind === 'net') { _pk.subVectors(u.pos, t.pos).normalize(); push(t, _pk.x * 15, _pk.y * 9 + 3, _pk.z * 15); pkGo(u, 'haul'); } return dmg; } },
    { id: 'runner', ic: 'burner', name: 'Wire runner', text: 'A net or a tripwire that catches someone gives back 2 wall kicks.', hit(u, t, dmg, o) { if (o.kind === 'net' || o.kind === 'wire') { pkGive(u, 2); pkGo(u, 'runner'); } return dmg; } }
  ]],
  squall: [[
    { id: 'thermal', ic: 'wind', name: 'Warm air', text: 'An updraft hop also mends teammates within 12 metres by 28.', on: { move(u) { let n = 0; pkMates(u, 12, t => { n += heal(t, 28, u); }); if (n > 0) pkGo(u, 'thermal'); } }, bot(u) { let n = 0; pkMates(u, 11, t => { if (frac(t) < 0.75) n++; }); if (n) pkHop(u, 12); } },
    { id: 'headwind', ic: 'slow', name: 'Headwind', text: 'Tailwind also slows the enemies it pushes for 2 seconds.', all: { ability(u, d) { if (d.id === u.H.a1.id) for (const t of HM.units) if (t.own && t.alive && foes(t, u) && pkCone(u, t, (u.H.a1.r || 16) + t.H.r, 0.8)) { t.slowT = Math.max(t.slowT, 2); t.slowK = 0.6; } } } }
  ], [
    { id: 'relay', ic: 'burner', name: 'Fresh legs', text: 'Tailwind gives every teammate it touches a movement charge.', all: { ability(u, d) { if (d.id === u.H.a1.id) pkMates(u, 18, t => { if (t.own && pkCone(u, t, 18, 0.8)) pkGive(t); }); } } },
    { id: 'eye', ic: 'barrier', name: 'Out of the wind', text: 'Teammates within 7 metres of your Wind wall mend 18 health a second.', step(u, dt) { const q = pkEach(u, 'pkT1', dt, 0.25); if (q) for (const z of HM.zones) if (z.k === 'windwall' && z.u === u) for (const t of HM.units) if (t.alive && t.team === u.team && t.pos.distanceTo(z.pos) < 7) heal(t, 18 * q, t === u ? null : u); } }
  ]]
};
// ---------------------------------------------------------------- who has what
const pkTiers = u => PERKS[u.hero] || [];
const pkOpen = (u, i) => !!pkTiers(u)[i] && (HM.range || u.pxp >= PK.at[i]);
const pkNext = u => { if (u.pk) for (let i = 0; i < 2; i++) if (u.pk[i] < 0 && pkOpen(u, i)) return i; return -1; };
function pkApply(u) { const L = [], S = {}; u.pk.forEach((c, i) => { const p = c >= 0 && pkTiers(u)[i]?.[c]; if (p) { L.push(p); S[p.id] = p; } }); u.pkL = L.length ? L : null; u.pkS = S; }
const pkClear = u => { u.pkSt = u.pkMo = u.pkOm = u.pkCl = u.pkLe = u.pkRam = u.pkFull = u.pkN = u.pkOk = u.pkSh = u.pkKi = 0; u.pkF = null; }; // what a knockout takes away: things stored up, never the choice itself
function pkReset(u) { u.pk = [-1, -1]; u.pxp ??= 0; pkClear(u); pkApply(u); } // a new hero chooses again. The points stay: they belong to the seat, so somebody who joins late is not behind
function pkPick(u, i, c) { // the only way in for a bird flown on this page
  if (!u || !u.own || !u.pk || HM.over || !pkTiers(u)[i]?.[c] || !pkOpen(u, i) || u.pk[i] >= 0 && !HM.range || u.pk[i] === c) return false;
  u.pk[i] = c; pkApply(u); hmEv('perk', { u, i, c }); return true;
}
// ---------------------------------------------------------------- hooks in the rules: every announced moment, every hit, every step
function pkEv(k, d) {
  if (k === 'swap') { pkReset(d.u); return; } if (k === 'spawn' || k === 'revive') { pkClear(d.u); return; }
  const u = k === 'ko' ? d.src : d.u; if (!u || !u.pkL || k === 'ko' && (d.u === u || !foes(d.u, u))) return;
  for (const p of u.pkL) { p.all?.[k]?.(u, d); if (u.own && (u.alive || k === 'ko')) p.on?.[k]?.(u, d); }
}
function pkHit(t, dmg, src, o) {
  if (src && src !== t && src.pkL && foes(src, t)) for (const p of src.pkL) { if (src.own && !o.net && p.hit) dmg = p.hit(src, t, dmg, o); if (t.own && p.land) p.land(src, t, o); }
  if (t.own && t.pkL) for (const p of t.pkL) p.took?.(t, dmg, src, o); return dmg;
}
const pkSum = u => u.dmgOut * PK.w.dmg + u.healOut * PK.w.heal + u.blocked * PK.w.block, pkEarn = (u, n) => { u.pxp = (u.pxp || 0) + n * (PK.pace[u.hero] || 1); };
const pkAtGoal = u => { const M = HM.mode, g = M.Q && !M.Q.on || M.lock > 0 || M.next > 0 ? null : M.goal?.(u); return !!g && Math.hypot(u.pos.x - g.p.x, u.pos.z - g.p.z) < g.r && Math.abs(u.pos.y - g.p.y) < (g.h || 20); };
function pkStep(dt) {
  const M = HM.mode; if (!M) return; const live = !HM.over && !(M.ready > 0), tick = (PK.tk += dt) >= 0.25 ? PK.tk : 0; if (tick) PK.tk = 0;
  for (const [s, d, by] of PK.q.splice(0)) if (s.alive) hurt(s, d, by, { kind: 'plate' }); // hits given back wait until the blow that caused them is over
  for (const u of HM.units) {
    if (u.dummy || u.stage) continue; if (!u.pk) pkReset(u); const s = pkSum(u);
    // the referee (or a match without one) keeps the points: its own birds from what they did, other people's from the hits and healing it saw go past (pkSeen)
    if (!HM.guest && live && u.own && u.pkLast !== undefined) pkEarn(u, Math.max(0, s - u.pkLast)); u.pkLast = s;
    if (tick && !HM.guest && live && u.alive && pkAtGoal(u)) pkEarn(u, PK.w.obj * tick);
    if (tick && !HM.range && !HM.guest) for (const i of [0, 1]) if (u.pxp >= PK.at[i]) (u.pkAt = u.pkAt || [0, 0])[i] ||= HM.t;
    if (!u.own) continue; if (tick && u.bot && live) for (const i of [0, 1]) if (u.pk[i] < 0 && pkOpen(u, i)) pkPick(u, i, pkChoose(u, i));
    if (u.pkSh > 0) { u.pkSh -= dt; if (u.plateT <= 0 && u.extraArmor > 0) u.extraArmor = Math.min(75, u.extraArmor + 60 * dt); } // lent armour does not fade until its time is up
    if (u.alive && u.pkL) for (const p of u.pkL) p.step?.(u, dt); }
  for (const z of HM.zones) if (z.fol && z.u?.alive) { _pk.copy(z.u.pos); _pk.y += 1.9; z.pos.lerp(_pk, 1 - Math.exp(-6 * dt)); }
}
const pkChoose = (u, i) => { const f = PK.force?.[u.team]?.[u.hero]?.[i]; if (f !== undefined) return f; const [a, b] = pkTiers(u)[i], x = a.w ? a.w(u) : 1, y = b.w ? b.w(u) : 1; return HM.rnd() * (x + y) < x ? 0 : 1; };
function pkBot(u, dt) { const b = u.bot; if (!u.pkL || (b.pkT = (b.pkT || 0) - dt) > 0) return; b.pkT = 0.2; if (u.stunT > 0 || u.dash || u.channel || HM.over || HM.mode?.frozen?.(u) || HM.rnd() > 0.25 + 0.6 * b.L.skill) return; const t = b.tgt, d = t ? t.pos.distanceTo(u.pos) : 999; for (const p of u.pkL) p.bot?.(u, b, t, d); }
// ---------------------------------------------------------------- online. The choice travels with the bird; the points come from the referee, and nobody's page believes a choice the points don't cover
const pkCode = u => u.pk ? u.pk[0] + 1 + 3 * (u.pk[1] + 1) : 0;
function pkRead(u, v) {
  if (!u.pk) pkReset(u); if (!(v >= 0 && v <= 8)) return; const n = [v % 3 - 1, Math.floor(v / 3) - 1]; let ch = false;
  n.forEach((c, i) => { if (c === u.pk[i]) return; if (c >= 0 && (u.pk[i] >= 0 || !(u.pxp >= PK.at[i]))) return; u.pk[i] = c; ch = true; }); if (ch) pkApply(u); // not earned, or changed after choosing: ignored
}
function pkSeen(k, t, s, a) { // referee only: what other people's birds do, counted under the same limits as the damage itself
  if (!HN.host || HM.over || HM.mode?.ready > 0 || !t.alive) return; const n = x => typeof x === 'number' && isFinite(x) ? x : 0;
  if (k === 'h') { if (foes(s, t) && s.pos.distanceTo(t.pos) < (HREACH[String(a[3])] ?? 60) + 25) pkEarn(s, hnAllow('ph' + s.sid, clamp(n(a[6]), 0, 420), 520) * PK.w.dmg); }
  else if (k === 'l') { if (!foes(s, t) && s !== t && wounded(t)) pkEarn(s, hnAllow('pl' + s.sid, clamp(n(a[3]), 0, 160), 320) * PK.w.heal); }
  else if (k === 'b' && !t.own && t.barOn) pkEarn(t, hnAllow('pb' + t.sid, clamp(n(a[3]), 0, 500), 700) * PK.w.block);
}
const pkSend = () => HM.units.map(u => Math.round(u.pxp || 0)), pkLoad = L => { if (HM.guest && hnFin(L)) HM.units.forEach((u, i) => { if (L[i] >= 0) u.pxp = L[i]; }); };
// ---------------------------------------------------------------- on screen: two cards that slide in over the ability bar, two slots by the health bar, names on the scoreboard, the whole list on the hero screen
const PKU = { el: null, key: '', t: 0, tier: -1, was: {}, pulse: 0 };
{ const s = document.createElement('style'); s.textContent = `
#hpk { position: absolute; right: calc(28px + env(safe-area-inset-right, 0px)); bottom: calc(108px + env(safe-area-inset-bottom, 0px)); display: grid; grid-template-columns: 1fr 1fr; gap: 8px; width: 432px; pointer-events: none; } #hpk[hidden] { display: none; }
#hpk h4 { grid-column: 1 / -1; margin: 0; font: 600 13px var(--f-body); text-shadow: 0 1px 5px #000; }
.pkc { position: relative; display: grid; grid-template-columns: 30px 1fr auto; gap: 2px 9px; align-items: center; align-content: start; text-align: left; padding: 10px 11px 11px; border-radius: 9px; color: var(--ink); background: rgba(11,20,33,.8); border: 1px solid var(--glass-edge); font: 13px/1.38 var(--f-body); animation: pkin .3s cubic-bezier(.2,.8,.3,1) both; }
.pkc:last-child { animation-delay: .06s; } .pkc svg { color: var(--gold); } .pkc b { font-size: 15px; line-height: 1.2; } .pkc p { grid-column: 1 / -1; margin: 5px 0 0; } .pkc kbd { font: 600 11px var(--f-data); background: #e9eef5; color: #13202e; border-radius: 3px; padding: 1px 6px; }
#hpk.small { width: auto; grid-template-columns: auto auto; } #hpk.small p { display: none; } #hpk.small .pkc { padding: 5px 9px; animation: none; } #hpk.small .pkc b { font-size: 13px; } #hpk.small .pkc svg { width: 20px; height: 20px; }
#hpk.small .pkc { grid-template-columns: 20px auto auto; } .pkc.got { background: rgba(255,207,90,.92); color: #13202e; border-color: var(--gold); } .pkc.got svg { color: #13202e; } #hpk.done .pkc:not(.got) { opacity: 0; transition: opacity .15s; } #hpk.done .got { animation: pkgot .55s ease-in both; }
@keyframes pkin { from { transform: translateY(26px); opacity: 0; } } @keyframes pkgot { 40% { transform: scale(1.03); opacity: 1; } to { transform: translateY(14px); opacity: 0; } }
#hpks { position: absolute; right: 0; bottom: 100%; margin-bottom: -44px; display: flex; gap: 6px; } #hpks i { position: relative; width: 30px; height: 30px; border-radius: 7px; display: grid; place-items: center; background: conic-gradient(rgba(255,207,90,.85) var(--p, 0%), rgba(255,255,255,.22) 0); } #hpks i::before { content: ""; position: absolute; inset: 2px; border-radius: 5px; background: rgba(12,22,36,.9); }
#hpks svg, #hpks em { position: relative; } #hpks svg { color: var(--ink); } #hpks em { font: 600 12px var(--f-data); color: var(--ink-dim); } #hpks i.open { animation: pkopen 1.1s ease-in-out infinite alternate; } #hpks i.open em { color: var(--gold); } #hpks i.go::before { background: var(--gold); } #hpks i.go svg { color: #13202e; }
@keyframes pkopen { to { box-shadow: 0 0 0 2px var(--gold); } }
.pkn { display: block; font-size: 11px; line-height: 1.25; color: var(--gold); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .pkm { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; } #hsel .pkm button { display: grid; grid-template-columns: 22px 1fr; gap: 3px 7px; align-items: center; align-content: start; text-align: left; padding: 9px 10px; border-radius: 9px; color: var(--ink); background: rgba(255,255,255,.07); border: 1px solid var(--glass-edge); font: 12px/1.38 var(--f-body); }
.pkm b { font-size: 13px; } .pkm p { grid-column: 1 / -1; margin: 0; color: var(--ink-dim); } .pkm button:not(:disabled) { cursor: pointer; } #hsel .pkm button[aria-pressed="true"] { border-color: var(--gold); background: rgba(255,207,90,.18); box-shadow: inset 0 0 0 1px var(--gold); } .hp h3 small { font-weight: 500; }
@media (pointer: coarse) { #hpk { left: calc(50% + 14px); right: auto; transform: translateX(-50%); bottom: calc(10px + env(safe-area-inset-bottom, 0px)); width: min(316px, calc(100vw - 520px)); min-width: 300px; } .pkc { pointer-events: auto; touch-action: none; user-select: none; -webkit-user-select: none; padding: 8px 9px; grid-template-columns: 22px 1fr; font-size: 12px; line-height: 1.3; } .pkc svg { width: 22px; height: 22px; } .pkc b { font-size: 13px; } .pkc kbd { display: none; } #hpk.small { min-width: 0; } #hpk.small .pkc { min-height: 44px; grid-template-columns: 20px auto; } }
@media (pointer: coarse) and (max-width: 640px) { #hpk { top: calc(166px + env(safe-area-inset-top, 0px)); bottom: auto; width: calc(100vw - 24px); } #hpk.small { width: auto; } }
@media (max-width: 760px), (max-height: 460px) { #hpks { margin-bottom: -42px; gap: 4px; } #hpks i { width: 26px; height: 26px; } #hpks svg { width: 16px; height: 16px; } .pkn { font-size: 10px; } }
@media (prefers-reduced-motion: reduce) { .pkc, #hpk.done .got, #hpks i.open { animation: none; } #hpk.done { opacity: 0; } }`; document.head.append(s); }
const pkCard = (p, c, key) => `<button type="button" tabindex="-1" class="pkc" data-c="${c}">${hIcon(p.ic, 28)}<b>${p.name}</b>${key ? `<kbd>${key}</kbd>` : ''}<p>${p.text}</p></button>`;
const pkIcons = u => { const L = u.pk ? u.pk.map((c, i) => c >= 0 && pkTiers(u)[i]?.[c]).filter(Boolean) : []; return L.length ? `<span class="pkn">${L.map(p => p.name).join(' \u00b7 ')}</span>` : ''; };
const pkTake = c => { const u = HM.me, i = PKU.tier; if (i < 0 || !pkPick(u, i, c)) return; if (navigator.vibrate && isTouch) navigator.vibrate(12); };
function pkSounds() { const K = HSND.kinds; if (K.pkOpen) return; // a rising pair of soft bells when a choice opens, a firm click and chord when it is taken: made here, like every other sound in the game
  const n = (o, t, dur, f, g, type = 'triangle') => { const s = o.context.createOscillator(), a = o.context.createGain(); s.type = type; s.frequency.value = f; a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(a).connect(o); s.start(t); s.stop(t + dur + 0.02); };
  K.pkOpen = (o, t) => { n(o, t, 0.5, 523, 0.17); n(o, t + 0.09, 0.6, 784, 0.17); n(o, t + 0.09, 0.4, 1568, 0.04, 'sine'); }; K.pkTake = (o, t) => { n(o, t, 0.05, 260, 0.3, 'square'); for (const [i, f] of [392, 587, 784].entries()) n(o, t + 0.03 + i * 0.035, 0.7, f, 0.15); }; K.pkGo = (o, t) => { n(o, t, 0.12, 880, 0.1); n(o, t + 0.05, 0.16, 1175, 0.08, 'sine'); }; }
const PKGO = { stored: [0xffc070, 4], spare: [0xff9a40, 5], finish: [0xffe2a8, 4], lifts: [0x9dffc0, 13], thermal: [0x9dffc0, 12], moon: [0xbfe4ff, 2.2] }; // the ones worth a ring in the world, so other people can see them too
function pkFx(k, d) {
  if (k === 'perk') { if (d.u === HM.me) { HSND.play('pkTake', null, 0.8); if (!HM.range && PKU.el) { PKU.el.className = 'done'; PKU.el.querySelector(`[data-c="${d.c}"]`)?.classList.add('got'); PKU.gone = clock + 0.55; } PKU.key = ''; } return; }
  if (d.u === HM.me) { PKU.pulse = clock + 0.35; PKU.pid = d.id; HSND.play('pkGo', null, 0.5); } const r = PKGO[d.id]; if (r && (d.u !== HM.me || !HM.view1)) hRing(d.u.pos, AY, r[1], 0.6, r[0]);
}
// every frame of a match on screen
function pkFrame(dt) {
  const u = HM.me; if (!u || !u.pk) return; if (!PKU.el) { PKU.el = document.createElement('div'); PKU.el.id = 'hpk'; PKU.el.hidden = true; $('hh').append(PKU.el); PKU.sl = document.createElement('div'); PKU.sl.id = 'hpks'; PKU.sl.innerHTML = '<i></i><i></i>'; $('hhp').append(PKU.sl); pkSounds(); PKU.el.addEventListener('pointerdown', e => { const b = e.target.closest('.pkc'); if (!b) return; e.preventDefault(); e.stopPropagation(); const c = +b.dataset.c; if (HM.range && PKU.tier < 0) pkSwap(c); else pkTake(c); }); }
  FX.perk ??= d => pkFx('perk', d); FX.perkGo ??= d => pkFx('perkGo', d); const e = PKU.el, tier = HM.over ? -1 : pkNext(u), key = `${u.id}${u.hero}${tier}${HM.range ? u.pk.join() : ''}${hkeys.pk1}${hkeys.pk2}`;
  const down = ['pk1', 'pk2'].map(k => hkOn(k)); if (!HS.on && playing() && !HR.play) down.forEach((v, c) => { if (v && !PKU.was[c]) { if (tier >= 0) { PKU.tier = tier; pkTake(c); } else if (HM.range) pkSwap(c); } }); PKU.was = down;
  if (PKU.gone && clock < PKU.gone && !HM.over) { /* the chosen card is on its way out */ } else if (PKU.key !== key) {
    PKU.gone = 0; PKU.key = key; PKU.tier = tier; PKU.t = 0; const T = pkTiers(u), K = isTouch ? ['', ''] : [hkName(hkeys.pk1), hkName(hkeys.pk2)];
    if (tier >= 0) { e.innerHTML = `<h4>${tier ? 'Second' : 'First'} upgrade: pick one</h4>` + T[tier].map((p, c) => pkCard(p, c, K[c])).join(''); e.className = ''; e.hidden = false; HSND.play('pkOpen', null, 0.8); }
    else if (HM.range && T.length) { e.innerHTML = `<h4>${isTouch ? 'Tap' : 'Press'} to swap an upgrade</h4>` + T.map((p, i) => pkCard(p[u.pk[i]], i, K[i])).join(''); e.className = 'small'; e.hidden = false; }
    else e.hidden = true; } else if (!e.hidden && tier >= 0) { PKU.t += dt; if (PKU.t > 11 && !e.className) { e.className = 'small'; e.querySelector('h4').textContent = 'Upgrade waiting'; } } // it shrinks out of the way, but the choice stays open
  if ((PKU.sT = (PKU.sT || 0) - dt) <= 0) { PKU.sT = 0.1; const T = pkTiers(u); PKU.sl.hidden = !T.length; T.forEach((t, i) => { const p = t[u.pk[i]], s = PKU.sl.children[i], q = p ? p.g ? p.g(u) : 1 : clamp((u.pxp - (i ? PK.at[i - 1] : 0)) / (PK.at[i] - (i ? PK.at[i - 1] : 0)), 0, 1), k = p ? p.id : 'n' + i; s.style.setProperty('--p', (HM.range && !p ? 100 : 100 * q).toFixed(0) + '%'); if (s.dataset.k !== k) { s.dataset.k = k; s.innerHTML = p ? hIcon(p.ic, 18) : `<em>${i + 1}</em>`; s.title = p ? p.name : ''; } const c = p ? clock < PKU.pulse && PKU.pid === p.id ? 'go' : '' : pkOpen(u, i) ? 'open' : ''; if (s.className !== c) s.className = c; }); }
  for (const z of HM.zones) if (z.fol && z.mesh) z.mesh.position.copy(z.pos);
}
const pkSwap = i => { const u = HM.me; if (HM.range && u.pk[i] >= 0) pkPick(u, i, 1 - u.pk[i]); }; // practice range: the other one of the pair
// the hero screen: both pairs, what you have, and buttons wherever a choice is yours to make
function pkMenu(h) {
  const T = PERKS[h]; if (!T) return ''; const u = !HM.menu && HM.me && HM.me.hero === h && HM.me.pk ? HM.me : null, w = i => HM.range && u ? 'Try either one' : u && u.pk[i] >= 0 ? 'Chosen for this match' : u && pkOpen(u, i) ? 'Ready: pick one' : i ? 'Opens about 4\u00bd minutes in' : 'Opens about 2 minutes in';
  return T.map((t, i) => `<h3>${i ? 'Second' : 'First'} upgrade <small>${w(i)}</small></h3><div class="pkm">${t.map((p, c) => `<button type="button" data-pk="${i}${c}" aria-pressed="${!!u && u.pk[i] === c}" ${u && pkOpen(u, i) && (HM.range || u.pk[i] < 0) ? '' : 'disabled'}>${hIcon(p.ic, 20)}<b>${p.name}</b><p>${p.text}</p></button>`).join('')}</div>`).join('');
}
$('hsel').addEventListener('click', e => { const b = e.target.closest('[data-pk]'); if (b && !b.disabled) pkPick(HM.me, +b.dataset.pk[0], +b.dataset.pk[1]); }); // the menu's own click handler redraws it afterwards
HM.PK = Object.assign(PK, { PERKS, pick: pkPick, open: pkOpen, reset: pkReset, ui: PKU });
