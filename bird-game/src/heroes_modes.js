// ================================================================ HERO MODE: arenas and the rules of each match
const HMODES = {}; let HWAVE = 1; // raised when the second three heroes join
// two bases on opposite sides of the village, as even as the land allows, and three objective spots on the line midway between them
function arenaSetup(R = 300) {
  HM.C.set(village.x, village.y, village.z); HM.R = R; HM.ceil = 130; AR.extra = []; const C = HM.C, key = biomeBuilt; let A = arenaSetup.memo[key];
  if (!A) { const D = 215, side = a => { const x = C.x + Math.sin(a) * D, z = C.z + Math.cos(a) * D, g = hmGround(x, z); let hi = 0; for (let q = 0; q < D; q += 14) hi = Math.max(hi, terrainH(x - Math.sin(a) * q, z - Math.cos(a) * q) - g); return { x, z, g, hi, wet: terrainH(x, z) < 1 ? 1 : 0 }; }; let best = null; for (let i = 0; i < 36; i++) { const a = i / 72 * 6.28318, p = side(a), q = side(a + Math.PI), s = Math.abs(p.g - q.g) * 1.2 + Math.abs(p.hi - q.hi) * 0.8 + Math.max(p.hi, q.hi) * 0.25 + Math.max(0, Math.abs((p.g + q.g) / 2 - C.y) - 10) + (p.wet !== q.wet ? 12 : 0); if (!best || s < best.s) best = { s, a, p, q }; }
    const { a, p, q } = best, mk = (b, y) => ({ p: HV(b.x, Math.max(b.g + 16, C.y + 8), b.z), yaw: y }); A = arenaSetup.memo[key] = { a, bases: [mk(p, a + Math.PI), mk(q, a)], side: HV(Math.sin(a + 1.5708), 0, Math.cos(a + 1.5708)) }; }
  buildArenaGrid(C, R + 60); HM.bases = A.bases; HM.axis = A; const P = (s, l, h) => { const x = C.x + A.side.x * s + Math.sin(A.a) * l, z = C.z + A.side.z * s + Math.cos(A.a) * l; return HV(x, hmFloor(x, 1e4, z) + h, z); }; HM.at = P; HM.packs = [[-70, 62, 0], [-70, -62, 0], [70, 62, 0], [70, -62, 0], [-150, 0, 1], [150, 0, 1]].map(([s, l, b]) => ({ pos: P(s, l, 2.2), t: 0, big: !!b })); return A;
}
arenaSetup.memo = {};
// fill both teams: one of each role first, then whatever is missing. "lineup" fixes the heroes for tests
function fillTeams(hero, o) {
  const n = o.size || 4, R = HM.rnd, by = r => Object.keys(HEROES).filter(h => HEROES[h].role === r && HEROES[h].wave <= HWAVE), names = BNAMES.slice(); const nm = () => names.splice(Math.floor(R() * names.length), 1)[0];
  for (const t of [0, 1]) { const has = [], L = o.lineup?.[t]; if (t === 0 && hero) { HM.me = newUnit(hero, 0, { name: 'You' }); has.push(hero); } if (L) { for (const h of L) { has.push(h); newUnit(h, t, { name: nm(), bot: newBot(o.level || 'normal') }); } continue; }
    const roles = ['tank', 'support', 'damage', 'damage', 'support', 'tank']; for (const h of has) { const i = roles.indexOf(HEROES[h].role); if (i >= 0) roles.splice(i, 1); } while (has.length < n) { const pool = by(roles.shift()), fresh = pool.filter(h => !has.includes(h)), h = (fresh.length ? fresh : pool)[Math.floor(R() * (fresh.length || pool.length))]; has.push(h); newUnit(h, t, { name: nm(), bot: newBot(t === 0 && o.allyLevel || o.level || 'normal') }); } }
  if (!HM.me) HM.me = HM.units[0]; for (const u of HM.units) { u.slot = HM.units.filter(q => q.team === u.team).indexOf(u); spawnUnit(u); }
}
const baseSpawn = u => { const b = HM.bases[HM.mode?.swap ? 1 - u.team : u.team], k = (u.slot || 0) - 1.5; return { p: HV(b.p.x - Math.cos(b.yaw) * k * 6, Math.max(b.p.y, hmFloor(b.p.x, 1e4, b.p.z) + 8) + (u.slot & 1) * 2.5, b.p.z + Math.sin(b.yaw) * k * 6), yaw: b.yaw }; };
const nearBase = u => u.pos.distanceTo(baseSpawn(u).p) < 34;
function finish(w) { if (HM.over) return; HM.over = true; HM.winner = w; hmEv('over', { w }); }
const clockTxt = t => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0')}`;
const strip = () => [0, 1].map(t => `<span class="tm t${t}">${HM.units.filter(u => u.team === t).map(u => `<i class="${u.alive ? '' : 'x'}${u.ult >= u.H.ult.cost && t === HM.me.team ? ' u' : ''}" title="${hEsc(u.name)}">${hIcon(u.H.role, 15)}</i>`).join('')}</span>`);
// anybody who sits in the enemy's base is worn down, so nobody can wait at the door
function guardBases(dt) { for (const u of HM.units) if (u.alive && u.own) { const b = HM.bases[HM.mode?.swap ? u.team : 1 - u.team]; if (u.pos.distanceTo(b.p) < 40) { u.campT = (u.campT || 0) + dt; if (u.campT > 1.2) hurt(u, 60 * dt, null, { kind: 'talon' }); } else u.campT = 0; if (nearBase(u) && u.hurtT > 2) heal(u, 90 * dt, null); } }
// ---------------------------------------------------------------- Team knockout: first to the score, or the most when time runs out
HMODES.knockout = (hero, o = {}) => {
  arenaSetup(280); const N = o.score || 25; const M = HM.mode = { id: 'knockout', name: 'Team knockout', time: o.time || 480, ready: 5, spawn: baseSpawn, nearBase, respawn: () => 5, frozen: () => M.ready > 0,
    onKo(t, src) { if (src && foes(src, t) || !src) HM.score[1 - t.team]++; if (HM.score[1 - t.team] >= N) finish(1 - t.team); },
    step(dt) { if (HM.over) return; if (M.ready > 0) { const a = Math.ceil(M.ready); M.ready -= dt; if (Math.ceil(M.ready) !== a) hmEv('count', { n: Math.ceil(M.ready) }); return; } guardBases(dt); M.time -= dt; if (M.time <= 0) { const [a, b] = HM.score; if (a !== b) finish(a > b ? 0 : 1); else if (M.time < -60) finish(-1); } },
    goal() { return null; },
    hud() { const [a, b] = strip(), s = HM.score; HUD.set('hobj', 'html', `<div class="hs">${a}<b class="t0">${s[0]}</b><small>${M.time > 0 ? clockTxt(M.time) : 'Next knockout wins'}<br>first to ${N}</small><b class="t1">${s[1]}</b>${b}</div>`); } };
  fillTeams(hero, o); return M;
};
