// ================================================================ HERO MODE: arenas and the rules of each match
const HMODES = {}; let HWAVE = 2; // raised when the second three heroes join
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
// ---------------------------------------------------------------- Control: hold the ground. Best of three, each round somewhere else
const ZSET = { island: ['Church green', 'West court', 'East court'], desert: ['Mission yard', 'West adobes', 'East adobes'], arctic: ['Church hill', 'West stockade', 'East stockade'], tropics: ['Chapel green', 'West ruins', 'East ruins'] };
// the objective on screen: a diamond with a letter or number, pushed to the edge when it is out of view
function hMarker(cx, project, T, p, up, txt, own, cap, faint, capT) {
  const q = project(p.x, p.y + up, p.z), W = T.W, H = T.H, d = HM.me.pos.distanceTo(p); let x = q.x, y = q.y; if (!q.on || x < 40 || x > W - 40 || y < 70 || y > H - 120) { let dx = x - W / 2, dy = y - H / 2; if (!q.on) { dx = -dx; dy = Math.abs(dy); } const l = Math.hypot(dx, dy) || 1, k = Math.min((W / 2 - 50) / Math.abs(dx / l || 1e-6), (H / 2 - 120) / Math.abs(dy / l || 1e-6)); x = W / 2 + dx / l * k; y = H / 2 + dy / l * k; }
  const col = own < 0 ? '#ffffff' : HTEAMS[own].css, s = txt.length > 2 ? 19 : 15; cx.globalAlpha = faint ? 0.45 : 0.95; cx.save(); cx.translate(x, y); cx.rotate(0.785); cx.fillStyle = 'rgba(8,14,22,.55)'; cx.fillRect(-s, -s, s * 2, s * 2); cx.strokeStyle = col; cx.lineWidth = 3; cx.strokeRect(-s, -s, s * 2, s * 2); cx.restore(); T.text(txt, x, y + 5, `700 ${txt.length > 2 ? 12 : 16}px sans-serif`, col); if (cap > 0) { cx.strokeStyle = HTEAMS[capT]?.css || '#fff'; cx.lineWidth = 4; cx.beginPath(); cx.arc(x, y, 27, -1.571, -1.571 + 6.283 * cap); cx.stroke(); } T.text(Math.round(d) + ' m', x, y + s + 23, T.FM, '#ffffff'); cx.globalAlpha = 1;
}
const _zc = new THREE.Color();
HMODES.control = (hero, o = {}) => {
  const A = arenaSetup(290), full = o.full || 90, zones = [{ p: HM.C.clone(), r: 31, h: 34, lay: 'green' }, { p: openSpot(-135, -75, 22), r: 22, h: 28, lay: 'court' }, { p: openSpot(75, 135, 22), r: 22, h: 28, lay: 'court' }]; zones.forEach((z, i) => { z.id = i + 1; z.name = (ZSET[biomeBuilt] || ZSET.island)[i]; }); buildSet(zones);
  const order = HM.rnd() < 0.5 ? [1, 0, 2] : [2, 0, 1]; let Z = zones[order[0]]; HM.score = [0, 0];
  const M = HM.mode = { id: 'control', name: 'Control', ready: 6, round: 0, wins: [0, 0], pct: [0, 0], own: -1, cap: 0, capT: -1, n: [0, 0], over: 0, Z, spawn: baseSpawn, nearBase, respawn: () => 6, frozen: () => M.ready > 0, lens: [],
    start() { Z = M.Z = zones[order[M.round]]; Object.assign(M, { ready: 6, pct: [0, 0], own: -1, cap: 0, capT: -1, lock: 9, next: 0, ot: false }); HM.zones.length = HM.shots.length = 0; HM.barriers.length = 0; for (const z of zones) { if (z.ring) z.ring.visible = z === Z; } if (M.round) for (const u of HM.units) if (u.own) { const q = u.ult; spawnUnit(u); u.ult = q; } hmEv('round', { n: M.round + 1, z: Z }); },
    inside: u => u.alive && Math.hypot(u.pos.x - Z.p.x, u.pos.z - Z.p.z) < Z.r && u.pos.y < Z.p.y + Z.h,
    step(dt) { if (HM.over) return; if (M.next > 0) { M.next -= dt; if (M.next <= 0) { M.round++; M.start(); } return; }
      if (M.ready > 0) { const a = Math.ceil(M.ready); M.ready -= dt; if (Math.ceil(M.ready) !== a && a <= 6) hmEv('count', { n: Math.ceil(M.ready) }); return; } guardBases(dt); if (HM.guest) return;
      if (M.lock > 0) { M.lock -= dt; if (M.lock <= 0) hmEv('zoneOpen', { z: Z }); return; }
      const n = M.n = [0, 0]; for (const u of HM.units) if (M.inside(u)) { n[u.team]++; u.objT += dt; if (u.own && n[u.team]) charge(u, dt * 3); }
      const t = n[0] && !n[1] ? 0 : n[1] && !n[0] ? 1 : -1;
      if (t >= 0 && t !== M.own) { if (M.capT !== t) { M.cap = Math.max(0, M.cap - dt * 0.5); if (M.cap <= 0) M.capT = t; } else M.cap += dt * 0.2 * Math.min(3, 1 + (n[t] - 1) * 0.5); if (M.cap >= 1) { M.own = t; M.cap = 0; M.capT = -1; hmEv('captured', { t, z: Z }); } } else if (t === M.own || !n[0] && !n[1]) M.cap = Math.max(0, M.cap - dt * 0.12);
      if (M.own >= 0) { const e = 1 - M.own, cont = n[e] > 0 || M.cap > 0.02 && M.capT === e; let p = M.pct[M.own] + dt * 100 / full; if (p >= 99.9 && cont) { p = 99.9; if (!M.ot) { M.ot = true; hmEv('overtime', {}); } } else if (!cont) M.ot = false; M.pct[M.own] = p; if (p >= 100) { M.pct[M.own] = 100; M.wins[M.own]++; HM.score = M.wins.slice(); hmEv('roundWon', { t: M.own }); if (M.wins[M.own] >= 2) finish(M.own); else M.next = 5; } } },
    goal: () => ({ p: Z.p, r: Z.r, h: Z.h, id: Z.id }), stat: () => ({ w: M.wins, r: M.round + 1 }), state: () => [M.round, +M.ready.toFixed(1), +(M.lock || 0).toFixed(1), M.own, +M.cap.toFixed(3), M.capT, +M.pct[0].toFixed(1), +M.pct[1].toFixed(1), M.wins[0], M.wins[1], M.ot ? 1 : 0, +(M.next || 0).toFixed(1)],
    load(s) { if (s[0] !== M.round) { M.round = s[0]; M.start(); } [, M.ready, M.lock, M.own, M.cap, M.capT, M.pct[0], M.pct[1], M.wins[0], M.wins[1]] = s; M.ot = !!s[10]; M.next = s[11]; HM.score = M.wins.slice(); },
    view(dt) { const c = _zc.set(M.own < 0 ? 0xffffff : HTEAMS[M.own].col); if (M.n[0] && M.n[1] && Math.sin(clock * 9) > 0) c.set(0xffcf5a); if (Z.ring) { Z.ring.material.uniforms.c.value.lerp(c, 1 - Math.exp(-8 * dt)); Z.ring.material.uniforms.k.value = M.cap; } for (const z of zones) { const h = z === Z ? c : _pc.set(0x9a917f); if (z.banM) z.banM.color.lerp(h, 1 - Math.exp(-5 * dt)).multiplyScalar(1); if (z.lens) z.lens.material.color.copy(z === Z ? c : _pc.set(0x302c28)).multiplyScalar(z === Z ? 2.4 : 1); } },
    draw(cx, project, T) { if (M.lock > 0 && M.ready > 0) return; hMarker(cx, project, T, Z.p, Math.min(Z.h * 0.55, 14), M.lock > 0 ? String(Math.ceil(M.lock)) : 'ABC'[M.round], M.own, M.cap, M.inside(HM.me), M.capT); },
    hud() { const [a, b] = strip(), P = M.pct, pip = t => `<span class="pips">${[0, 1].map(i => `<i class="${M.wins[t] > i ? 'f' : ''}"></i>`).join('')}</span>`, mid = M.ready > 0 ? `Round ${M.round + 1}` : M.lock > 0 ? `${Z.name} opens in ${Math.ceil(M.lock)}` : M.ot ? 'Overtime!' : M.n[0] && M.n[1] ? 'Contested' : M.own < 0 ? `Take ${Z.name}` : M.own === HM.me.team ? 'Hold it' : 'Take it back'; HUD.set('hobj', 'html', `<div class="hs">${a}<b class="t0">${Math.floor(P[0])}%</b>${pip(0)}<small class="mid">${mid}</small>${pip(1)}<b class="t1">${Math.floor(P[1])}%</b>${b}</div><div class="cbar"><i style="width:${P[0] / 2}%"></i><i style="width:${P[1] / 2}%"></i></div>`); } };
  fillTeams(hero, o); M.start(); return M;
};
