// ================================================================ HERO MODE: rules (no drawing in this part, so matches can be simulated at full speed)
// A unit is one armed bird. Its cmd says what it wants to do this step; people, computer players and the network all fill in the same cmd.
const HV = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const HTEAMS = [{ name: 'Azure', css: '#58b4ff', col: 0x3fa4ff }, { name: 'Ember', css: '#ff8a4a', col: 0xff6a26 }];
// range in metres, times in seconds, damage in health points. fall = [full damage up to, least damage from, least share]
const HEROES = {
  bastille: { name: 'Bastille', bird: 'Golden eagle', kind: 'eagle', role: 'tank', scale: 1.95, r: 1.35, hp: 300, armor: 200, shield: 0, spd: 15.5, boost: 1.5, acc: 30, dive: 12, wave: 1, line: 'Walks the wall forward so nobody else has to.',
    gun: { id: 'cannon', name: 'Shoulder cannons', type: 'proj', dmg: 52, splash: 36, sr: 5.6, rate: 1.55, mag: 8, reload: 1.7, speed: 110, spread: 0.006, life: 1.6, pr: 0.35, kick: 1 },
    a1: { id: 'barrier', name: 'Feather-steel shield', hold: true, cd: 0.6, hp: 800, regen: 95, text: 'Hold to raise a shield ahead of the wings. It blocks enemy fire.' },
    a2: { id: 'slam', name: 'Dive slam', cd: 9, text: 'Crash down where you aim. Hurts and throws everyone near the impact.' },
    ult: { id: 'dome', name: 'Iron Sky', cost: 1500, text: 'A dome that no enemy shot can enter, for 9 seconds.' }, pass: { name: 'Heavy frame', text: 'Knocked back half as far.' } },
  redline: { name: 'Redline', bird: 'Peregrine falcon', kind: 'falcon', role: 'damage', scale: 1.5, r: 0.98, hp: 215, armor: 0, shield: 0, spd: 21, boost: 1.55, acc: 44, dive: 22, wave: 1, line: 'If you can read the paint, she has already passed you.',
    gun: { id: 'smg', name: 'Wing guns', type: 'hit', dmg: 10.2, rate: 13, mag: 42, reload: 1.25, range: 160, fall: [42, 95, 0.4], spread: 0.017, kick: 0.25 },
    a1: { id: 'burner', name: 'Afterburner', cd: 7, max: 2, text: 'A hard shove forward and 2.2 seconds of extra speed. Holds two uses.' },
    a2: { id: 'stoop', name: 'Stoop strike', cd: 8, text: 'Dive along your aim. The faster you are going, the harder it hits.' },
    ult: { id: 'sonic', name: 'Sound Barrier', cost: 1650, text: 'One supersonic pass that hits everyone along its line.' }, pass: { name: 'Slipstream', text: 'Wing guns do up to 20% more at speed.' } },
  hush: { name: 'Hush', bird: 'Barn owl', kind: 'owl', role: 'support', scale: 1.6, r: 1.0, hp: 200, armor: 0, shield: 25, spd: 18, boost: 1.45, acc: 38, dive: 12, wave: 1, line: 'You will not hear help coming. Neither will they.',
    gun: { id: 'darts', name: 'Dart caster', type: 'proj', dmg: 21, heal: 27, rate: 3.2, mag: 18, reload: 1.3, speed: 150, spread: 0.007, life: 0.8, pr: 0.22, hpr: 0.85, kick: 0.3 },
    a1: { id: 'cloak', name: 'Silent cloak', cd: 15, text: 'Fade from sight and fly faster for 8 seconds. Shooting ends it.' },
    a2: { id: 'slow', name: 'Hush field', cd: 12, weak: 0.7, text: 'Throw a field. Enemies inside fly slower and hit softer.' },
    ult: { id: 'watch', name: 'Night Watch', cost: 1500, text: 'Heals and speeds up every teammate near you for 6 seconds.' }, pass: { name: 'Soft feathers', text: 'Shield starts to recharge sooner.' } },
  ironclaw: { name: 'Ironclaw', bird: 'Harpy eagle', kind: 'harpy', role: 'tank', scale: 1.95, r: 1.35, hp: 300, armor: 150, shield: 0, spd: 16.5, boost: 1.5, acc: 34, dive: 12, wave: 2, line: 'Comes in close and does not leave.',
    gun: { id: 'scatter', name: 'Scatter guns', type: 'hit', pellets: 9, dmg: 6, rate: 1.7, mag: 7, reload: 1.6, range: 75, fall: [18, 45, 0.25], spread: 0.045, kick: 0.9 },
    a1: { id: 'grapple', name: 'Grapple talon', cd: 8, text: 'Fire a claw on a cable. It drags the first enemy it hits to you.' },
    a2: { id: 'plate', name: 'Lock plates', cd: 11, text: 'Take 45% less damage and gain 75 armour for 3.5 seconds.' },
    ult: { id: 'rampage', name: 'Rampage', cost: 1500, text: 'For 7 seconds: faster, tougher, and ramming throws enemies aside.' }, pass: { name: 'Trophy hunter', text: 'Knocking someone out restores 60 armour.' } },
  longshot: { name: 'Longshot', bird: 'Osprey', kind: 'osprey', role: 'damage', scale: 1.65, r: 1.02, hp: 225, armor: 0, shield: 0, spd: 18, boost: 1.45, acc: 36, dive: 14, wave: 2, line: 'Patience, then one clean line.',
    gun: { id: 'rifle', name: 'Keel rifle', type: 'charge', dmg: 31, full: 107, charge: 0.75, rate: 1.7, mag: 9, reload: 1.7, range: 400, fall: [90, 130, 0.6], spread: 0.003, crit: 1.7, kick: 0.9 },
    a1: { id: 'hover', name: 'Hover aim', hold: true, cd: 0, text: 'Hold to hang still and look down the scope. The rifle charges to full power.' },
    a2: { id: 'mine', name: 'Drift mine', cd: 10, text: 'Leave a floating mine that bursts when an enemy comes near.' },
    ult: { id: 'mark', name: 'Marked', cost: 1550, text: 'See every enemy through cover for 8 seconds and charge twice as fast.' }, pass: { name: 'Steady perch', text: 'Shots are exact when still or perched.' } },
  patch: { name: 'Patch', bird: 'Vulture', kind: 'vulture', role: 'support', scale: 1.8, r: 1.12, hp: 290, armor: 0, shield: 0, spd: 17, boost: 1.45, acc: 34, dive: 12, wave: 2, line: 'Nothing is finished until he says so.',
    gun: { id: 'beam', name: 'Repair beam', type: 'beam', dps: 112, hps: 145, range: 38, lock: 0.2, mag: 100, use: 11, reload: 1.3, rate: 1, kick: 0 },
    a1: { id: 'drone', name: 'Repair drone', cd: 12, hps: 24, text: 'Leave a drone that heals up to two hurt teammates near it for 8 seconds.' },
    a2: { id: 'cleanse', name: 'Clean sweep', cd: 11, heal: 35, text: 'Heals nearby teammates, clears slows and marks, and pushes enemies back.' },
    ult: { id: 'wind', name: 'Second Wind', cost: 1650, text: 'Brings fallen teammates near you back into the fight.' }, pass: { name: 'Scavenger', text: 'Heals 40 when anyone goes down nearby.' } }
};
// how far the area moves reach, in metres. The effects are drawn to the same sizes
const HAREA = { slam: 13, mineTrip: 7.5, mine: 11, slow: 14, drone: 16, cleanse: 16, dome: 17, watch: 32, wind: 36, sonic: 9 };
const HROLE = { tank: 'Tank', damage: 'Damage', support: 'Support' };
const HM = { on: false, sim: false, mode: null, units: [], shots: [], zones: [], barriers: [], packs: [], t: 0, seed: 1, rnd: Math.random, me: null, ev: [], over: false, noCd: false, C: HV(), R: 300, ceil: 150, nextId: 1, score: [0, 0], stats: null };
// everything worth seeing or hearing is announced here; the drawing part listens, and a simulated match simply ignores it
const hmEv = (k, d) => { if (HM.tap) HM.tap(k, d); if (!HM.sim) HM.ev.push([k, d]); pkEv(k, d); };

// ---------------------------------------------------------------- scenery that stops shots and birds
const AR = { cell: 20, x0: 0, z0: 0, n: 0, grid: [], stamp: 0, all: [], extra: [] };
const hBox = (x, z, w, d, yaw, base, top, kind = 'house', roof = 0) => ({ box: true, x, z, hw: w / 2, hd: d / 2, c: Math.cos(yaw), s: Math.sin(yaw), base, top, roof, kind, st: 0, r: Math.hypot(w, d) / 2 });
function buildArenaGrid(C, R) {
  AR.n = Math.ceil((R + 60) * 2 / AR.cell); AR.x0 = C.x - AR.n * AR.cell / 2; AR.z0 = C.z - AR.n * AR.cell / 2; AR.grid = Array.from({ length: AR.n * AR.n }, () => []); AR.all = [];
  const put = o => { AR.all.push(o); const i0 = Math.floor((o.x - o.r - AR.x0) / AR.cell), i1 = Math.floor((o.x + o.r - AR.x0) / AR.cell), j0 = Math.floor((o.z - o.r - AR.z0) / AR.cell), j1 = Math.floor((o.z + o.r - AR.z0) / AR.cell); for (let j = Math.max(0, j0); j <= Math.min(AR.n - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(AR.n - 1, i1); i++) AR.grid[j * AR.n + i].push(o); };
  const homes = village.homes || [], isHome = o => homes.some(h => Math.abs(h.x - o.x) < 0.1 && Math.abs(h.z - o.z) < 0.1) || Math.hypot(o.x - village.x, o.z - village.z) < 17;
  for (const a of obstacles.values()) for (const o of a) { if (Math.hypot(o.x - C.x, o.z - C.z) > R + 50) continue; if (o.kind === 'roof' && isHome(o)) continue; // houses get true walls instead of a round guess
    put({ x: o.x, z: o.z, r: o.kind === 'tree' && o.leafy ? o.r * 0.8 : o.r, base: o.base, top: o.top, kind: o.kind, st: 0 }); }
  for (const h of homes) if (Math.hypot(h.x - C.x, h.z - C.z) < R + 50) put(hBox(h.x, h.z, h.w + 0.4, h.d + 0.4, h.yaw, h.h - 3, h.h + h.hh, 'house', B.village.roofs ? h.w * 0.45 : 0.5));
  { const y = village.y, a = 0.4, at = (x, z) => [village.x + x * Math.cos(a) + z * Math.sin(a), village.z - x * Math.sin(a) + z * Math.cos(a)]; put(hBox(...at(0, 0), 11.2, 24, a, y - 3, y + 9, 'church', B.dome ? 0.5 : 4.5)); put(hBox(...at(0, 14), 6.2, 6.2, a, y - 3, y + 24, 'church', B.dome ? 3 : 9)); }
  for (const o of AR.extra) put(o);
}
// one oriented box with an optional pitched roof (a prism whose ridge runs along z). Returns the entry distance or Infinity
const _bn = HV();
function rayBox(o, ox, oy, oz, dx, dy, dz, max) {
  const px = ox - o.x, pz = oz - o.z, lx = px * o.c - pz * o.s, lz = px * o.s + pz * o.c, vx = dx * o.c - dz * o.s, vz = dx * o.s + dz * o.c;
  let t0 = 0, t1 = max, ax = 1, sg = 0;
  const slab = (p, v, a, b, k) => { if (Math.abs(v) < 1e-9) return p >= a && p <= b; let q = (a - p) / v, r = (b - p) / v, g = -1; if (q > r) { const w = q; q = r; r = w; g = 1; } if (q > t0) { t0 = q; ax = k; sg = g; } if (r < t1) t1 = r; return t0 <= t1; };
  let best = Infinity; const top = o.roof > 1 ? o.top + o.roof : o.top;
  if (slab(lx, vx, -o.hw, o.hw, 0) && slab(lz, vz, -o.hd, o.hd, 2) && slab(oy, dy, o.base, top, 1)) {
    if (o.roof > 1) { // cut the two slopes off the tall box
      const k = o.roof / o.hw; for (const s of [1, -1]) { const p = oy - o.top - o.roof + s * lx * k, v = dy + s * vx * k; /* inside when p <= 0 */ if (Math.abs(v) < 1e-9) { if (p > 0) return Infinity; continue; } const q = -p / v; if (v < 0) { if (q > t0) { t0 = q; ax = 3 * s; sg = 1; } } else if (q < t1) t1 = q; if (t0 > t1) return Infinity; }
    }
    best = t0;
    if (ax === 0) _bn.set(sg * o.c, 0, -sg * o.s); else if (ax === 2) _bn.set(sg * o.s, 0, sg * o.c); else if (ax === 1) _bn.set(0, sg || 1, 0); else { const s = Math.sign(ax), k = o.roof / o.hw, l = Math.hypot(1, k); _bn.set(s * k / l * o.c, 1 / l, -s * k / l * o.s); }
  }
  return best;
}
function rayCyl(o, ox, oy, oz, dx, dy, dz, max) {
  const px = ox - o.x, pz = oz - o.z, a = dx * dx + dz * dz, b = px * dx + pz * dz, c = px * px + pz * pz - o.r * o.r; let t0 = 0, t1 = max, side = true;
  if (a < 1e-9) { if (c > 0) return Infinity; } else { const D = b * b - a * c; if (D < 0) return Infinity; const q = Math.sqrt(D); t0 = Math.max(0, (-b - q) / a); t1 = Math.min(t1, (-b + q) / a); if (t0 > t1) return Infinity; }
  if (Math.abs(dy) < 1e-9) { if (oy < o.base || oy > o.top) return Infinity; } else { let q = (o.base - oy) / dy, r = (o.top - oy) / dy; if (q > r) { const w = q; q = r; r = w; } if (q > t0) { t0 = q; side = false; } if (r < t1) t1 = r; if (t0 > t1) return Infinity; }
  if (side) { _bn.set(ox + dx * t0 - o.x, 0, oz + dz * t0 - o.z).normalize(); } else _bn.set(0, dy < 0 ? 1 : -1, 0);
  return t0;
}
const HB = { t: Infinity, n: HV(0, 1, 0), kind: '' };
// first thing in the scenery along a ray: ground, water, trees, rocks, houses, cover
function hmBlock(o, d, max, water = true) {
  const ox = o.x, oy = o.y, oz = o.z, dx = d.x, dy = d.y, dz = d.z; let best = max; HB.t = Infinity; HB.kind = '';
  // objects: walk the grid cells the ray crosses
  { const S = ++AR.stamp, n = AR.n, C = AR.cell; let i = Math.floor((ox - AR.x0) / C), j = Math.floor((oz - AR.z0) / C); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, tdx = Math.abs(dx) > 1e-9 ? C / Math.abs(dx) : Infinity, tdz = Math.abs(dz) > 1e-9 ? C / Math.abs(dz) : Infinity;
    let tx = Math.abs(dx) > 1e-9 ? ((i + (si > 0 ? 1 : 0)) * C + AR.x0 - ox) / dx : Infinity, tz = Math.abs(dz) > 1e-9 ? ((j + (sj > 0 ? 1 : 0)) * C + AR.z0 - oz) / dz : Infinity, t = 0;
    while (t < best) { if (i >= 0 && j >= 0 && i < n && j < n) for (const q of AR.grid[j * n + i]) { if (q.st === S) continue; q.st = S; const h = q.box ? rayBox(q, ox, oy, oz, dx, dy, dz, best) : rayCyl(q, ox, oy, oz, dx, dy, dz, best); if (h < best) { best = h; HB.t = h; HB.n.copy(_bn); HB.kind = q.kind; } }
      if (tx < tz) { t = tx; tx += tdx; i += si; } else { t = tz; tz += tdz; j += sj; } if ((si > 0 ? i >= n : i < 0) || (sj > 0 ? j >= n : j < 0)) break; } }
  if (AR.mov) { const h = rayBox(AR.mov, ox, oy, oz, dx, dy, dz, best); if (h < best) { best = h; HB.t = h; HB.n.copy(_bn); HB.kind = 'cart'; } }
  if (LAND.length) { const h = landRay(ox, oy, oz, dx, dy, dz, best, _bn); if (h < best) { best = h; HB.t = h; HB.n.copy(_bn); HB.kind = 'rock'; } }
  // ground and water
  let t = 0, gap = oy - Math.max(terrainH(ox, oz), water ? SEA : -1e9);
  if (gap > 0) while (t < best) { const step = clamp(gap * 0.55, 0.5, 14); let q = Math.min(t + step, best); const g = terrainH(ox + dx * q, oz + dz * q), wet = water && g < SEA, y = oy + dy * q, gg = y - (wet ? SEA : g);
    if (gg <= 0) { let a = t, b = q; for (let k = 0; k < 7; k++) { const m = (a + b) / 2, h = Math.max(terrainH(ox + dx * m, oz + dz * m), water ? SEA : -1e9); if (oy + dy * m - h <= 0) b = m; else a = m; } best = b; HB.t = b; const x = ox + dx * b, z = oz + dz * b; if (water && terrainH(x, z) < SEA) { HB.n.set(0, 1, 0); HB.kind = 'water'; } else { terrainNormal(x, z, HB.n); HB.kind = 'ground'; } break; }
    if (q >= best) break; t = q; gap = gg; if (dy > 0 && y > HM.C.y + 260) break; }
  return HB.t;
}
const _hs = HV(), _hd2 = HV();
function hmSees(a, b) { _hd2.subVectors(b, a); const L = _hd2.length(); if (L < 0.5) return true; _hd2.divideScalar(L); return hmBlock(a, _hd2, L - 0.3) >= L - 0.3; }
const hmGround = (x, z) => Math.max(terrainH(x, z), SEA);
// highest solid thing under a point, for perching and for keeping out of roofs
function hmFloor(x, y, z) { let f = hmGround(x, z); const i = Math.floor((x - AR.x0) / AR.cell), j = Math.floor((z - AR.z0) / AR.cell); if (i >= 0 && j >= 0 && i < AR.n && j < AR.n) for (const o of AR.grid[j * AR.n + i]) { const h = hmTop(o, x, z); if (h > f && h < y + 1.2) f = h; } if (LAND.length) f = Math.max(f, landTop(x, y + 1.2, z, y > 1e3)); return f; }
function hmTop(o, x, z) { const px = x - o.x, pz = z - o.z; if (!o.box) return px * px + pz * pz < o.r * o.r ? o.top : -1e9; const lx = Math.abs(px * o.c - pz * o.s), lz = Math.abs(px * o.s + pz * o.c); return lx > o.hw || lz > o.hd ? -1e9 : o.roof > 1 ? o.top + o.roof * (1 - lx / o.hw) : o.top; }

// ---------------------------------------------------------------- units
const aimVec = (u, out) => { const c = Math.cos(u.pitch); return out.set(Math.sin(u.yaw) * c, Math.sin(u.pitch), Math.cos(u.yaw) * c); };
const hmRight = (u, out) => out.set(-Math.cos(u.yaw), 0, Math.sin(u.yaw));
function newUnit(hero, team, o = {}) {
  const H = HEROES[hero], u = { id: HM.nextId++, hero, H, team, name: H.name, pos: HV(), vel: HV(), yaw: 0, pitch: 0, own: true, bot: null, alive: true, cmd: { f: 0, s: 0, v: 0, yaw: 0, pitch: 0, fire: false, a1: false, a2: false, ult: false, boost: false, mv: false, reload: false, melee: false, aimPt: null }, prev: {}, k: 0, d: 0, as: 0, dmgOut: 0, healOut: 0, blocked: 0, streak: 0, objT: 0, ult: 0, hits: new Map(), ...o };
  resetUnit(u); HM.units.push(u); return u;
}
function resetUnit(u) {
  const H = u.H; Object.assign(u, { hp: H.hp, armor: H.armor, shield: H.shield, ammo: H.gun.mag, reloadT: 0, fireT: 0, charge: 0, bloom: 0, cd1: 0, cd2: 0, stam: 1, barHp: H.a1.hp || 0, barOn: false, dash: null, slowT: 0, slowK: 1, weakT: 0, hasteT: 0, hasteK: 1, protT: 0, cloakT: 0, markT: 0, stunT: 0, plateT: 0, rampT: 0, watchT: 0, revealT: 0, burnT: 0, meleeT: 0, hurtT: 99, shotT: 99, perched: false, beam: null, scope: 0, channel: null, dragBy: null, extraArmor: 0, held: false, beamT: 0, markUlt: 0, lastBy: null, deadT: 0, thrust: 0, groundY: 0, idle: 0 });
  Object.assign(u, { mvS: null, quietT: 0, snagT: 0, wireT: 0, bst: 0 }); if (u.mv && u.mv.kind === H.kind) fillCh(u.mv); else { const M = MOVES[H.kind]; u.mv = mkCh(M.max, M.cd); u.mv.kind = H.kind; } // the same object is kept from life to life: ab.skill.ch may point at it
  u.ch1 = H.a1.max > 1 ? mkCh(H.a1.max, H.a1.cd) : null; u.hits.clear(); u.vel.set(0, 0, 0); skReset(u);
}
const maxHp = u => u.H.hp + u.H.armor + u.H.shield, curHp = u => u.hp + u.armor + u.shield + u.extraArmor;
const eyeOf = (u, out) => out.set(u.pos.x, u.pos.y + 0.32 * u.H.scale, u.pos.z);
const headOf = (u, out) => aimVec(u, out).multiplyScalar(0.36 * u.H.scale).add(u.pos).setY(u.pos.y + Math.sin(u.pitch) * 0.36 * u.H.scale + 0.2 * u.H.scale);
const foes = (a, b) => a.team !== b.team;
const cloaked = u => u.cloakT > 0 && u.revealT <= 0;

// ---------------------------------------------------------------- damage and healing
// each way of playing suits some heroes better, so a hero's damage and healing are nudged per mode. Worked out once, on the page of whoever shoots or heals
const HTUNE = { knockout: { bastille: 1.02, ironclaw: 1.02, redline: 0.84, longshot: 1.01, hush: 0.97, patch: 0.81, snare: 1.25, squall: 1.17 }, control: { bastille: 1.2, ironclaw: 0.91, redline: 0.99, longshot: 1.0, hush: 1.05, patch: 0.91, snare: 0.85, squall: 1.13 }, escort: { bastille: 1.09, ironclaw: 1.06, redline: 1.06, longshot: 1.01, hush: 1.05, patch: 0.86, snare: 0.7, squall: 1.29 }, eggs: { bastille: 1.02, ironclaw: 1.03, redline: 0.66, longshot: 1.54, hush: 0.62, patch: 0.95, snare: 1.13, squall: 1.43 } };
// computer birds get the whole correction (it makes up for how well they fly each hero); a person's bird stays close to what its card says
const tuned = (src, o) => { if (!src || o.net) return 1; const k = HTUNE[HM.mode?.id]?.[src.hero] ?? 1; return src.bot ? k : clamp(k, 0.92, 1.1); };
function hurt(t, dmg, src, o = {}) {
  if (!t.alive || dmg <= 0 || HM.over && !HM.range) return 0;
  if (t.protT > 0) { hmEv('ping', { u: t }); return 0; }
  if (src && foes(src, t) && t.own && hfDodge(t)) { hmEv('ping', { u: t }); if (clock > (HFL.said || 0)) { HFL.said = clock + 1; HUD.say('Dodged!', 0.9); sfx.fx('dodge'); } return 0; }
  if (src && !src.own && !o.net) return 0; // someone else's shot: their page decides what it hit
  if (src && src.weakT > 0 && !o.net) dmg *= HEROES.hush.a2.weak; dmg *= tuned(src, o) * skHit(src, t, o); // muffled: worked out once, on the shooter's page
  dmg = pkHit(t, dmg, src, o); // upgrades
  if (!t.own) { if (src && src.own) { HM.sendHit?.(t, dmg, src, o); if (foes(src, t)) { const q = Math.min(dmg, curHp(t)); src.dmgOut += q; if (o.ult !== 0) charge(src, q); } } if (src === HM.me) hmEv('mark', { crit: o.crit, dmg, u: t }); return dmg; }
  if (t.plateT > 0) dmg *= 0.55; if (t.rampT > 0) dmg *= 0.65; if (t.markT > 0) dmg *= 1.15;
  let left = dmg, done = 0;
  if (t.shield > 0) { const q = Math.min(t.shield, left); t.shield -= q; left -= q; done += q; }
  for (const k of ['extraArmor', 'armor']) if (left > 0 && t[k] > 0) { left = Math.max(left * 0.5, left - 5); const q = Math.min(t[k], left); t[k] -= q; left -= q; done += q; } // armour shaves up to 5 off every hit, at most half
  if (left > 0) { const q = Math.min(t.hp, left); t.hp -= q; done += q; }
  t.hurtT = 0; if (t.cloakT > 0) t.revealT = 0.7;
  if (src && src !== t) { t.lastBy = src; t.hits.set(src.id, HM.t); if (foes(src, t)) { src.dmgOut += done; if (o.ult !== 0) charge(src, done); } }
  hmEv('hurt', { u: t, dmg: done, src, crit: o.crit, kind: o.kind }); if (src === HM.me && src !== t) hmEv('mark', { crit: o.crit, dmg: done, u: t });
  if (t.hp <= 0.01) knockout(t, src, o);
  return done;
}
function push(t, x, y, z) { if (!t.own) { HM.sendPush?.(t, x, y, z); return; } const k = (t.hero === 'bastille' ? 0.5 : 1) * (t.rampT > 0 || t.plateT > 0 ? 0.3 : 1); t.vel.x += x * k; t.vel.y += y * k; t.vel.z += z * k; t.perched = false; }
function heal(t, amt, src, o = {}) {
  if (!t.alive || amt <= 0 || src && !src.own && !o.net) return 0; amt *= tuned(src, o); const H = t.H; let q = Math.min(H.hp - t.hp, amt), r = Math.min(H.armor - t.armor, amt - q); q = Math.max(0, q); r = Math.max(0, r);
  if (q + r <= 0) return 0;
  if (!t.own) { if (src && src.own) { HM.sendHeal?.(t, q + r, src); t.hp += q; t.armor += r; if (src !== t) { src.healOut += q + r; if (o.ult !== 0) charge(src, (q + r) * 0.95); src.helped = src.helped || new Map(); src.helped.set(t.id, HM.t); } } return q + r; }
  t.hp += q; t.armor += r; const d = q + r; if (src && src !== t) { src.healOut += d; if (o.ult !== 0) charge(src, d * 0.95); src.helped = src.helped || new Map(); src.helped.set(t.id, HM.t); }
  hmEv('heal', { u: t, amt: d, src }); return d;
}
const charge = (u, n) => { if (u.own) u.ult = Math.min(u.H.ult.cost, u.ult + n); };
const wounded = u => u.hp + u.armor < u.H.hp + u.H.armor - 0.5;
function knockout(t, src, o = {}) {
  t.alive = false; t.hp = 0; t.deadT = 0; t.d++; t.streak = 0; t.barOn = false; t.beam = null; t.dash = null; t.diedAt = t.pos.clone(); if (src && src !== t) { src.k++; src.streak++; }
  if (src && src.hero === 'ironclaw' && src.alive) src.armor = Math.min(src.H.armor, src.armor + 60);
  const helpers = o.helpers || []; if (!o.helpers) for (const u of HM.units) { if (u === src || u === t) continue; if (foes(u, t) ? (t.hits.get(u.id) || -99) > HM.t - 8 : false) helpers.push(u); else if (src && u.team === src.team && u.helped && (u.helped.get(src.id) || -99) > HM.t - 6) helpers.push(u); }
  for (const u of helpers) u.as++;
  for (const u of HM.units) if (u.hero === 'patch' && u.alive && u.own && u.pos.distanceToSquared(t.pos) < 625) heal(u, 40, null);
  t.respawnT = HM.mode ? HM.mode.respawn(t) : 4;
  hmEv('ko', { u: t, src, how: o.kind || (src ? src.H.gun.id : 'fall'), crit: o.crit, helpers }); HM.mode?.onKo?.(t, src); HM.onKo?.(t, src, o);
}
function blast(pos, r, dmg, src, o = {}) { // splash: full in the middle, 35% at the rim, and only with a clear line
  if (src && !src.own) return;
  for (const t of HM.units) { if (!t.alive || (src && !foes(src, t) && t !== src) || (t === src && !o.self)) continue; const d = Math.max(0, t.pos.distanceTo(pos) - t.H.r); if (d > r || t === o.skip) continue; _hs.copy(pos); if (o.n) _hs.addScaledVector(o.n, 0.4); if (!hmSees(_hs, t.pos)) continue;
    if (barrierBetween(_hs, t.pos, src ? src.team : -1)) continue;
    const k = lerp(1, 0.35, d / r) * (src ? windCut(src, _hs, t.pos) : 1); hurt(t, dmg * k, src, { kind: o.kind }); if (o.knock) { const v = _hd2.subVectors(t.pos, pos).normalize(); push(t, v.x * o.knock * k, Math.max(v.y, 0.35) * o.knock * k, v.z * o.knock * k); } }
}

// ---------------------------------------------------------------- shields and domes
function barrierHit(b, ox, oy, oz, dx, dy, dz, max) {
  if (b.dome) { const px = ox - b.pos.x, py = oy - b.pos.y, pz = oz - b.pos.z, c = px * px + py * py + pz * pz - b.r * b.r; if (c < 0) return Infinity; const h = px * dx + py * dy + pz * dz, D = h * h - c; if (D < 0) return Infinity; const t = -h - Math.sqrt(D); return t > 0 && t < max ? t : Infinity; }
  const dn = dx * b.n.x + dy * b.n.y + dz * b.n.z; if (dn >= -1e-4) return Infinity; /* only stops what comes at its face */ const t = ((b.pos.x - ox) * b.n.x + (b.pos.y - oy) * b.n.y + (b.pos.z - oz) * b.n.z) / dn; if (t < 0 || t > max) return Infinity;
  const x = ox + dx * t - b.pos.x, y = oy + dy * t - b.pos.y, z = oz + dz * t - b.pos.z, up = Math.abs(y / Math.max(0.3, Math.hypot(b.n.x, b.n.z))), sd = Math.sqrt(Math.max(0, x * x + y * y + z * z - up * up)); return sd < b.w && up < b.h ? t : Infinity;
}
function barrierBetween(a, b, team) { const L = a.distanceTo(b); if (L < 0.01) return null; const dx = (b.x - a.x) / L, dy = (b.y - a.y) / L, dz = (b.z - a.z) / L; for (const q of HM.barriers) if (q.team !== team && barrierHit(q, a.x, a.y, a.z, dx, dy, dz, L) < L) return q; return null; }
function hurtBarrier(b, dmg, src, at) { if (b.hp === undefined) return; if (src && !src.own) { hmEv('barHit', { at, b }); return; } if (b.u && !b.u.own) { HM.sendBar?.(b.u, dmg, src); hmEv('barHit', { at, b, src }); return; } b.hp -= dmg; if (b.u) { b.u.barHp = b.hp; b.u.blocked += dmg; charge(b.u, dmg * 0.28); } hmEv('barHit', { at, b, src }); if (b.hp <= 0) { hmEv('barBreak', { b }); if (b.u) { b.u.barOn = false; b.u.cd1 = 5; b.u.barHp = 0; } b.dead = true; } }

// ---------------------------------------------------------------- tracing shots
const HT = { t: 0, u: null, crit: false, bar: null, zone: null, kind: '', n: HV(), p: HV() };
const _hh = HV();
function rayBall(px, py, pz, r, ox, oy, oz, dx, dy, dz, max) { const x = ox - px, y = oy - py, z = oz - pz, b = x * dx + y * dy + z * dz, c = x * x + y * y + z * z - r * r; if (c < 0) return 0; const D = b * b - c; if (D < 0) return Infinity; const t = -b - Math.sqrt(D); return t >= 0 && t < max ? t : Infinity; }
function hmTrace(src, o, d, max, pad = 0, o2 = {}) {
  const t0 = hmBlock(o, d, max); HT.t = Math.min(t0, max); HT.u = HT.bar = HT.zone = null; HT.crit = false; HT.kind = t0 < max ? HB.kind : ''; HT.n.copy(HB.n);
  for (const b of HM.barriers) { if (b.team === src.team) continue; const t = barrierHit(b, o.x, o.y, o.z, d.x, d.y, d.z, HT.t); if (t < HT.t) { HT.t = t; HT.bar = b; HT.kind = 'shield'; HT.n.copy(d).negate(); } }
  for (const z of HM.zones) { if (!z.hp || z.team === src.team) continue; const t = rayBall(z.pos.x, z.pos.y, z.pos.z, 0.7 + pad, o.x, o.y, o.z, d.x, d.y, d.z, HT.t); if (t < HT.t) { HT.t = t; HT.zone = z; HT.bar = null; HT.kind = 'metal'; HT.n.copy(d).negate(); } }
  for (const u of HM.units) { if (!u.alive || u === src || (!foes(u, src) && !(o2.friends && wounded(u)))) continue; const fr = !foes(u, src), R = u.H.r + (fr ? o2.hpad || pad : pad); const t = rayBall(u.pos.x, u.pos.y, u.pos.z, R, o.x, o.y, o.z, d.x, d.y, d.z, HT.t); if (t >= HT.t) continue;
    HT.t = t; HT.u = u; HT.bar = HT.zone = null; HT.kind = 'unit'; HT.n.copy(d).negate(); headOf(u, _hh); HT.crit = !fr && rayBall(_hh.x, _hh.y, _hh.z, 0.27 * u.H.scale + pad * 0.5, o.x, o.y, o.z, d.x, d.y, d.z, max) < max; }
  HT.p.copy(o).addScaledVector(d, HT.t); return HT;
}
const fallOff = (g, t) => g.fall ? lerp(1, g.fall[2], clamp((t - g.fall[0]) / (g.fall[1] - g.fall[0]), 0, 1)) : 1;
const _mo = HV(), _md = HV(), _mr = HV(), _mu = HV();
// where shots leave the bird: guns sit either side of the body and take turns. The line always goes to the point under the crosshair
function muzzle(u, side, out) { hmRight(u, _mr); aimVec(u, _md); return out.copy(u.pos).addScaledVector(_md, 0.42 * u.H.scale).addScaledVector(_mr, side * 0.24 * u.H.scale).setY(u.pos.y + _md.y * 0.42 * u.H.scale + (u.hero === 'longshot' || u.hero === 'patch' ? -0.1 : 0.12) * u.H.scale); }
function shotDir(u, from, spread, out) { if (u.cmd.aimPt) out.subVectors(u.cmd.aimPt, from); else { aimVec(u, out).multiplyScalar(60).add(eyeOf(u, _mu)).sub(from); } if (out.lengthSq() < 4) aimVec(u, out); out.normalize(); if (spread > 0) { const a = HM.rnd() * 6.2832, r = Math.sqrt(HM.rnd()) * spread; _mr.crossVectors(out, AY).normalize(); _mu.crossVectors(_mr, out); out.addScaledVector(_mr, Math.cos(a) * r).addScaledVector(_mu, Math.sin(a) * r).normalize(); } return out; }
function hitUnit(u, g, dmg, T, kind) { const c = T.crit ? g.crit || 1.5 : 1; return hurt(T.u, dmg * c, u, { crit: T.crit, kind }); }
// a shot must not start on the far side of a wall the bird is pressed against
function clearMuzzle(u, m) { eyeOf(u, _hh); _hd2.subVectors(m, _hh); const L = _hd2.length(); _hd2.divideScalar(L || 1); if (hmBlock(_hh, _hd2, L) < L) m.copy(_hh); return m; }
function fireGun(u, dt) {
  const g = u.H.gun, c = u.cmd; u.fireT -= dt; u.bloom = Math.max(0, u.bloom - dt * 2.2);
  if (u.reloadT > 0) { u.reloadT -= dt * (u.watchT > 0 ? 1.3 : 1); if (u.reloadT <= 0) { u.ammo = g.mag; hmEv('reloaded', { u }); } u.charge = 0; u.beam = null; return; }
  const can = u.alive && u.stunT <= 0 && !u.dash && !u.channel && !u.barOn && !u.carry && HM.canFight(u);
  if ((c.reload || u.ammo < (g.type === 'beam' ? 1 : 1)) && u.ammo < g.mag) { u.reloadT = g.reload; u.charge = 0; u.beam = null; hmEv('reload', { u }); return; }
  if (g.type === 'beam') { beamGun(u, g, dt, can); return; }
  if (g.type === 'charge') {
    const rate = (u.markUlt > HM.t ? 2 : 1) / g.charge; if (can && c.fire && u.fireT <= 0) { u.charge = Math.min(1, u.charge + dt * rate * (u.scope > 0.5 ? 1 : 0.6)); u.held = true; if (u.scope <= 0.5) u.charge = Math.min(u.charge, 0.55); return; }
    if (!u.held || !can) { if (!can) { u.held = false; u.charge = 0; } return; } u.held = false;
  } else if (!can || !c.fire && !burstOn(u) || u.fireT > 0) return;
  if (u.cloakT > 0) { u.cloakT = 0; u.hasteT = Math.min(u.hasteT, 2.5); } if (u.protT > 0 && !HM.range) u.protT = 0;
  u.fireT = Math.max(u.fireT, -dt) + 1 / g.rate; if (g.burst) burstNext(u, g); u.ammo--; u.shotT = 0; u.side = -(u.side || 1);
  const still = u.vel.lengthSq() < 9, sp = g.spread * (u.perched ? 0.45 : still ? 0.75 : 1 + 0.25 * smooth(12, 34, u.vel.length())) * (1 + u.bloom) * (u.hero === 'longshot' && (still || u.scope > 0.5) ? 0 : 1);
  const m = clearMuzzle(u, muzzle(u, g.id === 'rifle' ? 0 : u.side, _mo).clone());
  if (g.type === 'proj') { const d = shotDir(u, m, sp, HV()); HM.shots.push({ k: g.id, u, team: u.team, p: m.clone(), v: d.clone().multiplyScalar(g.speed), life: g.life, g, t: 0, id: HM.nextId++ }); hmEv('fire', { u, m, d }); u.bloom = Math.min(1, u.bloom + 0.15); return; }
  const n = g.pellets || 1, ends = []; let ch = 1;
  if (g.type === 'charge') { ch = lerp(g.dmg, g.full, u.charge) / g.dmg; }
  for (let i = 0; i < n; i++) { const d = shotDir(u, m, sp, HV()), T = hmTrace(u, m, d, g.range); const dmg = g.dmg * ch * windCut(u, m, T.p) * fallOff(g, T.t) * (u.hero === 'redline' ? 1 + 0.2 * smooth(18, 36, u.vel.length()) : 1);
    ends.push({ p: T.p.clone(), n: T.n.clone(), kind: T.kind }); if (T.u) hitUnit(u, g, dmg, T, g.id); else if (T.bar) hurtBarrier(T.bar, dmg, u, T.p.clone()); else if (T.zone) hurtZone(T.zone, dmg, u); }
  hmEv('fire', { u, m, ends, ch: g.type === 'charge' ? u.charge : 0 }); u.charge = 0; u.bloom = Math.min(1.4, u.bloom + (g.id === 'smg' ? 0.09 : 0.3));
}
// the repair beam finds its own target near the crosshair: a hurt friend first, else an enemy
function beamGun(u, g, dt, can) {
  if (!can || !u.cmd.fire) { u.beam = null; u.beamT = 0; if (u.ammo < g.mag) u.ammo = Math.min(g.mag, u.ammo + dt * 9); return; }
  if (u.cloakT > 0) u.cloakT = 0; u.protT = HM.range ? u.protT : 0; aimVec(u, _md); eyeOf(u, _mo); let best = null, bs = Infinity;
  for (const t of HM.units) { if (t === u || !t.alive || cloaked(t) && foes(t, u)) continue; const fr = !foes(t, u); _hs.subVectors(t.pos, _mo); const L = _hs.length(); if (L > g.range + (u.beam === t ? 5 : 0)) continue; const a = Math.acos(clamp(_hs.dot(_md) / Math.max(L, 0.01), -1, 1)), lim = (fr ? g.lock * 1.5 : g.lock) + t.H.r / Math.max(L, 2); if (a > lim * (u.beam === t ? 1.8 : 1)) continue; const s = a + (fr ? (wounded(t) ? -1 : 0.5) : 0) - (u.beam === t ? 0.25 : 0); if (s < bs && hmSees(_mo, t.pos) && (fr || !barrierBetween(_mo, t.pos, u.team))) { bs = s; best = t; } }
  if (best !== u.beam) { u.beam = best; if (best) hmEv('beamOn', { u, t: best }); }
  u.ammo -= dt * g.use; u.shotT = 0; if (!best) { u.beamT = 0; return; } u.beamT += dt;
  if (u.beamT > 0.1) { const q = Math.min(u.beamT, 0.2); u.beamT = 0; if (foes(best, u)) hurt(best, g.dps * q * windCut(u, _mo, best.pos), u, { kind: 'beam' }); else heal(best, g.hps * q, u); }
}
function stepShots(dt) {
  for (let i = HM.shots.length - 1; i >= 0; i--) {
    const s = windShot(HM.shots[i], dt), sp = s.v.length(), L = sp * dt; s.t += dt; s.life -= dt; let end = s.life <= 0;
    _md.copy(s.v).divideScalar(sp || 1);
    if (s.k === 'mine') { stepMine(s, dt); if (s.dead) HM.shots.splice(i, 1); continue; }
    if (s.grav) s.v.y -= s.grav * dt;
    const g = s.g, T = hmTrace(s.u, s.p, _md, L, g.pr || 0.2, g.heal ? { friends: true, hpad: g.hpr } : undefined);
    if (T.t < L || T.u) { s.p.copy(T.p); end = true; const n = T.n.clone(), at = T.p.clone();
      if (s.k === 'cannon') { if (T.u) hitUnit(s.u, g, g.dmg, T, 'cannon'); else if (T.bar) hurtBarrier(T.bar, g.dmg + g.splash, s.u, at); else if (T.zone) hurtZone(T.zone, g.dmg, s.u); const sk = T.u; if (!T.bar) blast(at, g.sr, g.splash, s.u, { n, kind: 'cannon', skip: sk }); }
      else if (s.k === 'darts') { if (T.u && !foes(T.u, s.u)) heal(T.u, g.heal, s.u); else if (T.u) hitUnit(s.u, g, g.dmg, T, 'darts'); else if (T.bar) hurtBarrier(T.bar, g.dmg, s.u, at); else if (T.zone) hurtZone(T.zone, g.dmg, s.u); }
      else if (NHIT[s.k]) NHIT[s.k](s, T, at, n);
      else if (s.k === 'slow') landSlow(s, at, n);
      else if (s.k === 'hook') { if (T.u) { hurt(T.u, 30, s.u, { kind: 'grapple' }); dragTo(T.u, s.u); } }
      hmEv('impact', { k: s.k, p: at, n, kind: T.u ? (foes(T.u, s.u) ? 'unit' : 'friend') : T.kind, team: s.team, u: T.u });
    } else s.p.addScaledVector(s.v, dt);
    if (end) { if (s.k === 'slow' && s.life <= 0 && !s.landed) landSlow(s, s.p.clone(), HV(0, 1, 0)); if (s.k === 'cannon' && s.life <= 0) hmEv('impact', { k: s.k, p: s.p.clone(), n: HV(0, 1, 0), kind: 'air', team: s.team }); s.dead = true; HM.shots.splice(i, 1); }
  }
}

// ---------------------------------------------------------------- abilities
function dragTo(t, u, wire) { if (!u.own && !wire) return; if (!t.own) { HM.sendDrag?.(t, u); return; } if (t.rampT > 0) return; t.dragBy = u; t.dragT = 0.75; t.dash = null; t.barOn = false; t.stunT = Math.max(t.stunT, 0.55); hmEv('drag', { u: t, by: u }); }
function landSlow(s, at, n) { s.landed = true; HM.zones.push({ k: 'slow', team: s.team, u: s.u, pos: at.addScaledVector(n, 0.8), r: HAREA.slow, life: 5, t: 0, id: HM.nextId++ }); hmEv('zone', { k: 'slow', p: at }); }
function hurtZone(z, dmg, src) { if (!z.hp || src && !src.own) return; if (z.u && !z.u.own) { HM.sendZone?.(z, dmg, src); return; } z.hp -= dmg; if (src === HM.me) hmEv('mark', { dmg, u: null }); if (z.hp <= 0) { z.life = 0; z.hp = 0.001; hmEv('zoneBreak', { z }); } }
function stepMine(s, dt) {
  s.v.multiplyScalar(Math.exp(-2.5 * dt)); s.p.addScaledVector(s.v, dt); const g = hmFloor(s.p.x, s.p.y + 1, s.p.z) + 0.6; if (s.p.y < g) s.p.y = g;
  if (s.life <= 0 || !HM.units.includes(s.u)) { s.dead = true; return; } if (s.t < 0.9 || !s.u.own) return;
  for (const t of HM.units) if (t.alive && foes(t, s.u) && t.pos.distanceTo(s.p) < HAREA.mineTrip + t.H.r * 0.5 && hmSees(s.p, t.pos)) { s.dead = true; hmEv('impact', { k: 'mine', p: s.p.clone(), n: HV(0, 1, 0), kind: 'air', team: s.team }); blast(s.p, HAREA.mine, 95, s.u, { kind: 'mine', knock: 9 }); return; }
}
const HAB = {
  barrier: { hold(u, on, dt) { const want = on && u.barHp > 0 && u.cd1 <= 0; if (want && !u.barOn) { u.barOn = true; hmEv('ability', { u, id: 'barrier' }); } if (!want && u.barOn) { u.barOn = false; u.cd1 = Math.max(u.cd1, 0.6); } if (!u.barOn) { u.barRest = (u.barRest || 0) + dt; if (u.barRest > 1.5) u.barHp = Math.min(u.H.a1.hp, u.barHp + u.H.a1.regen * dt); } else u.barRest = 0; } },
  slam(u) { u.dash = { k: 'slam', t: 0, T: 1.5, d: aimVec(u, HV()), sp: 40 }; u.dash.d.y = Math.min(u.dash.d.y, 0.1); u.dash.d.normalize(); },
  burner(u) { aimVec(u, _md); u.vel.addScaledVector(_md, 14); u.hasteT = 2.2; u.hasteK = 1.6; u.burnT = 2.2; },
  stoop(u) { u.dash = { k: 'stoop', t: 0, T: 1.15, d: aimVec(u, HV()), sp: Math.max(34, u.vel.length() + 16), hit: false }; },
  cloak(u) { u.cloakT = 8; u.hasteT = 8; u.hasteK = 1.35; for (const t of HM.units) if (t.bot && t.bot.tgt === u) t.bot.tgt = null; },
  slow(u) { const m = clearMuzzle(u, muzzle(u, 0, _mo).clone()), d = shotDir(u, m, 0, HV()); HM.shots.push({ k: 'slow', u, team: u.team, p: m, v: d.multiplyScalar(48), grav: 8, life: 1.1, g: { pr: 0.3 }, t: 0, id: HM.nextId++ }); },
  grapple(u) { const m = clearMuzzle(u, muzzle(u, 0, _mo).clone()), d = shotDir(u, m, 0, HV()); HM.shots.push({ k: 'hook', u, team: u.team, p: m, v: d.multiplyScalar(78), life: 0.46, g: { pr: 0.7 }, t: 0, id: HM.nextId++ }); },
  plate(u) { u.plateT = 3.5; u.extraArmor = 75; },
  hover: { hold(u, on, dt) { u.scope = damp(u.scope, on ? 1 : 0, on ? 9 : 14, dt); } },
  mine(u) { const m = clearMuzzle(u, muzzle(u, 0, _mo).clone()), d = shotDir(u, m, 0, HV()); for (const s of HM.shots) if (s.k === 'mine' && s.u === u) s.old = (s.old || 0) + 1; for (const s of HM.shots) if (s.old > 1) s.life = 0; HM.shots.push({ k: 'mine', u, team: u.team, p: m, v: d.multiplyScalar(26), life: 40, g: { pr: 0.3 }, t: 0, id: HM.nextId++ }); },
  drone(u) { aimVec(u, _md); HM.zones.push({ k: 'drone', team: u.team, u, pos: u.pos.clone().addScaledVector(_md, 1.5).add(HV(0, 1.6, 0)), r: HAREA.drone, life: 8, t: 0, hp: 110, id: HM.nextId++ }); },
  cleanse(u) { for (const t of HM.units) { if (!t.alive) continue; const d = t.pos.distanceTo(u.pos); if (d > HAREA.cleanse) continue; if (foes(t, u)) { _hs.subVectors(t.pos, u.pos).normalize(); push(t, _hs.x * 15, 5, _hs.z * 15); } else { heal(t, HEROES.patch.a2.heal, u); if (t.own) { t.slowT = t.weakT = t.markT = t.stunT = 0; t.slowK = 1; } else HM.sendClean?.(t); } } },
  // ultimates
  dome(u) { HM.barriers.push({ dome: true, team: u.team, pos: u.pos.clone(), r: HAREA.dome, life: 9, t: 0, src: u, id: HM.nextId++ }); },
  sonic(u) { u.channel = { k: 'sonic', t: 0.55 }; },
  watch(u) { u.watchT = 6; u.watchSrc = true; },
  rampage(u) { u.rampT = 7; u.hasteT = 7; u.hasteK = 1.35; u.armor = Math.min(u.H.armor, u.armor + 100); u.ramHit = new Map(); },
  mark(u) { u.markUlt = HM.t + 8; for (const t of HM.units) if (foes(t, u) && t.alive) { if (t.own) t.markT = 8; else HM.sendMark?.(t); } },
  wind(u) { for (const t of HM.units) { if (t.team !== u.team || t === u) continue; if (!t.alive && t.diedAt && t.diedAt.distanceTo(u.pos) < HAREA.wind) { if (t.own) revive(t); else HM.sendRevive?.(t); } else if (t.alive && t.pos.distanceTo(u.pos) < HAREA.wind) heal(t, 120, u, { ult: 0 }); } heal(u, 120, null); }
};
function revive(t) { const p = t.diedAt.clone(); p.y = Math.max(p.y, hmFloor(p.x, p.y + 20, p.z) + 2); resetUnit(t); t.alive = true; t.pos.copy(p); t.hp = t.H.hp * 0.75; t.armor = t.H.armor * 0.5; t.protT = 1.5; hmEv('revive', { u: t }); HM.onRevive?.(t); }
function useAbility(u, slot) {
  const A = u.H[slot], F = HAB[A.id];
  if (slot === 'ult') { if (u.ult < A.cost - 0.01 && !HM.noCd) return; u.ult = 0; F(u); u.ultN = (u.ultN || 0) + 1; hmEv('ult', { u, id: A.id }); return; }
  const cd = slot === 'a1' ? 'cd1' : 'cd2', ch = slot === 'a1' ? u.ch1 : null; if (u[cd] > 0 || nhHeld(u, A.id) || ch && ch.n < 1) return; if (F(u) === false) return; if (ch) useCh(ch); u[cd] = ch ? (ch.n ? 0 : ch.t) : HM.noCd ? 0.4 : A.cd; if (u.cloakT > 0 && A.id !== 'cloak') u.cloakT = 0; hmEv('ability', { u, id: A.id });
}
// charges come back one at a time. For an ability that stacks, cd1 still means 'time until it can be used', so it is 0 while any charge is left
function tickMoves(u, dt) {
  if (!(u === HM.me && u.fly)) { if (HM.noCd) u.mv.n = u.mv.max; if (tickCh(u.mv, dt) && u === HM.me) hmEv('charge', { u, slot: 'mv' }); } // your own flown bird's move is kept by updateAbilities
  if (u.ch1) { if (HM.noCd) u.ch1.n = u.ch1.max; if (tickCh(u.ch1, dt) && u === HM.me) hmEv('charge', { u, slot: 'a1' }); u.cd1 = u.ch1.n ? 0 : u.ch1.t; }
}
function stepAbilities(u, dt) {
  const c = u.cmd, p = u.prev, ok = u.stunT <= 0 && !u.channel && HM.canFight(u);
  u.cd1 = Math.max(0, u.cd1 - dt); u.cd2 = Math.max(0, u.cd2 - dt); tickMoves(u, dt);
  const h1 = HAB[u.H.a1.id]; if (h1.hold) h1.hold(u, ok && c.a1 && !u.dash, dt); else if (ok && c.a1 && !p.a1 && !u.dash) useAbility(u, 'a1');
  if (ok && c.a2 && !p.a2 && !u.dash) useAbility(u, 'a2'); if (ok && c.ult && !p.ult && !u.dash) useAbility(u, 'ult');
  if (ok && c.melee && !p.melee && u.meleeT <= 0 && !u.dash) { u.meleeT = 0.9; hmEv('melee', { u }); aimVec(u, _md); for (const t of HM.units) if (t.alive && foes(t, u)) { _hs.subVectors(t.pos, u.pos); const L = _hs.length(); if (L < 3.2 + t.H.r && _hs.dot(_md) / L > 0.5 && hmSees(u.pos, t.pos)) { hurt(t, 35, u, { kind: 'talon' }); push(t, _md.x * 4, 1.5, _md.z * 4); break; } } }
  p.a1 = c.a1; p.a2 = c.a2; p.ult = c.ult; p.melee = c.melee;
  if (u.channel) { u.channel.t -= dt; if (u.channel.t <= 0) { u.channel = null; aimVec(u, _md); const d = _md.clone(), L = Math.min(190, hmBlock(u.pos, d, 190) - 3); u.dash = { k: 'sonic', t: 0, T: Math.max(0.05, L / 135), d, sp: 135, done: new Set() }; hmEv('ability', { u, id: 'sonicGo' }); } }
  if (u.watchT > 0) { u.watchT -= dt; for (const t of HM.units) if (t.alive && t.team === u.team && t.pos.distanceTo(u.pos) < HAREA.watch) { heal(t, 42 * dt, u, { ult: 0 }); if (t.own && t.hasteK <= 1.25) { t.hasteT = Math.max(t.hasteT, 0.3); t.hasteK = 1.25; } } }
}

// ---------------------------------------------------------------- practice targets and test birds: moved straight where they are told. Players and computer birds fly in heroes_fly.js
const _mw = HV(), _mf = HV(), _ms = HV(), _mq = HV();
// where the controls ask a hovering bird to go, at most 1 long
function wishDir(u, out) { const c = u.cmd; aimVec(u, _mf); hmRight(u, _ms); out.set(0, 0, 0).addScaledVector(_mf, c.f).addScaledVector(_ms, c.s); out.y += c.v * 0.85; const l = out.length(); if (l > 1) out.divideScalar(l); return out; }
// movement moves for birds on the hover flight model. They cover the same ground as the flown ones: a burst gains about 45 m, a dart 12 m, three wingbeats about 10 m of height
const HBEAT = 0.45; // seconds per wingbeat
function startMv(u) {
  if (!useCh(u.mv)) return; const id = MOVES[u.H.kind].id, d = wishDir(u, HV()); if (d.lengthSq() < 0.05) aimVec(u, d); d.normalize(); u.mvN = (u.mvN || 0) + 1; u.perched = false;
  if (id === 'burst') { u.mvS = { id, t: 1, d }; u.vel.addScaledVector(d, 12); } else if (id === 'beat') u.mvS = { id, t: HBEAT * 3, d }; else if (id === 'hoverdash') u.mvS = { id, t: 0.35, d, v: Math.min(u.vel.length(), 12) }; else { u.mvS = { id, t: 0.5, d }; u.quietT = 1.6; }
  if (id === 'beat' && u.H.kind === 'vulture' && typeof mvLift === 'function') mvLift(u); hmEv('move', { u, id });
}
// adds the move to the wanted velocity in _mw. Returns the speed this bird may hold while it lasts
function stepMv(u, dt, sp) {
  const S = u.mvS, d = S.d, was = S.t; S.t -= dt; if (S.t <= 0) u.mvS = null;
  if (S.id !== 'hoverdash' && S.id !== 'beat' && _mw.lengthSq() < 1) _mw.addScaledVector(d, sp); // hands off the controls: it still goes
  if (S.id === 'burst') { u.vel.addScaledVector(d, 28 * Math.min(1, was * 2.2) * dt); return sp; }
  if (S.id === 'swoop') { u.vel.addScaledVector(d, 44 * dt); return sp; }
  if (S.id === 'hoverdash') { u.vel.copy(d).multiplyScalar(S.t > 0 ? 34 : Math.max(S.v, 6)); _mw.copy(u.vel); return 40; }
  const dn = Math.max(0, -Math.cos(Math.PI / 2 + (HBEAT * 3 - was) / HBEAT * 6.2832)); _mw.y += 6 + 9 * dn; _mw.x += d.x * 5; _mw.z += d.z * 5; // lift comes on each downstroke
  if (u.H.kind === 'harpy' && was > HBEAT * 0.7 && S.t <= HBEAT * 0.7) u.vel.addScaledVector(d, 14); // the harpy throws its last beat forwards
  return sp + 9;
}
// the tail wind that carries a bird out of its base and back to the fight. It drops as soon as they shoot, are hit, or come near an enemy
const HRUSH = 47; function rushOn(u, dt) { if (u.rush <= 0 || HM.mode?.frozen?.(u)) return false; u.rush -= dt; if (!u.rushV) { u.rushV = rushSpeed(u); u.rushAt = HM.t; } if (u.shotT < 0.2 || u.hurtT < 0.3 && HM.t - (u.rushAt || 0) > 0.5) u.rush = 0; else for (const t of HM.units) if (t.alive && foes(t, u) && !cloaked(t) && t.pos.distanceToSquared(u.pos) < 4900) { u.rush = 0; break; } const g = HM.mode?.goal?.(u); if (g && Math.hypot(g.p.x - u.pos.x, g.p.z - u.pos.z) < g.r + 30) u.rush = 0; return u.rush > 0; }
function moveUnit(u, dt) {
  const H = u.H, c = u.cmd, turn = u.stunT > 0 ? 0 : 1; if (turn) { u.yaw = c.yaw; u.pitch = clamp(c.pitch, -1.45, 1.45); }
  u.hurtT += dt; u.shotT += dt; for (const k of ['slowT', 'weakT', 'hasteT', 'protT', 'cloakT', 'markT', 'stunT', 'plateT', 'rampT', 'revealT', 'burnT', 'meleeT', 'quietT']) if (u[k] > 0) u[k] -= dt; if (u.hasteT <= 0) u.hasteK = 1; if (u.slowT <= 0) u.slowK = 1; if (u.plateT <= 0 && u.extraArmor > 0) u.extraArmor = Math.max(0, u.extraArmor - 60 * dt);
  if (H.shield && u.hurtT > (u.hero === 'hush' ? 2.2 : 3)) u.shield = Math.min(H.shield, u.shield + 30 * dt);
  charge(u, dt * 4.5);
  if (u.dash || u.dragT > 0 || u.stunT > 0) u.mvS = null; if (u.fb && u.mvS && (u.mvS.t -= dt) <= 0) u.mvS = null; const go = c.mv && !u.prev.mv; u.prev.mv = c.mv;
  if (u.dragT > 0 && u.dragBy) { u.dragT -= dt; const b = u.dragBy; aimVec(b, _mf); _mw.copy(b.pos).addScaledVector(_mf, 4.2); _ms.subVectors(_mw, u.pos); const L = _ms.length(); if (L < 1.2 || !b.alive) u.dragT = 0; u.vel.copy(_ms).multiplyScalar(Math.min(1, 46 / Math.max(L * 6, 1)) * 6); if (u.dragT <= 0) { u.dragBy = null; u.vel.multiplyScalar(0.25); } }
  else if (u.dash) stepDash(u, dt);
  else if (u.fly) { u.dragT = 0; flyUnit(u, dt); hmEdge(u, dt); return; }
  else if (u.bot) { u.dragT = 0; if (go && turn && !u.mvS && HM.canFight(u)) fbMove(u, u.bot.mvd || aimVec(u, _mf)); flyBot(u, dt); hmEdge(u, dt); return; }
  else {
    if (go && turn && !u.mvS && HM.canFight(u)) startMv(u); aimVec(u, _mf); hmRight(u, _ms); const f = turn * c.f, s = turn * c.s, v = turn * c.v;
    _mw.set(0, 0, 0).addScaledVector(_mf, f).addScaledVector(_ms, s); _mw.y += v * 0.85; const wl = _mw.length(); if (wl > 1) _mw.divideScalar(wl);
    const bo = c.boost && (f > 0.1 || s || v) && u.stam > 0.02 && u.slowT <= 0 && u.scope < 0.3; u.boosting = bo; u.stam = clamp(u.stam + (bo && u.burnT <= 0 ? -dt / 3.6 : u.boostRest > 0.6 ? dt / 4.2 : 0), 0, 1); u.boostRest = bo ? 0 : (u.boostRest || 0) + dt; if (u.stam <= 0.02) u.stam = 0;
    let sp = H.spd * (bo ? H.boost : 1) * u.hasteK * (u.slowT > 0 ? u.slowK : 1) * (u.barOn ? 0.72 : 1) * (1 - 0.72 * u.scope) * (f < -0.1 ? 0.85 : 1) * (HM.mode?.speedK?.(u) || 1);
    const dv = f > 0 ? -_mf.y * f : 0; sp *= dv < 0 ? 1 + dv * 0.3 : 1; sp += dv > 0 ? H.dive * dv : 0;
    sp = skSp(u, dt, sp); if (u.rush > 0 && wl > 0.05 && rushOn(u, dt)) { sp = Math.max(sp, u.rushV); u.boosting = true; }
    _mw.multiplyScalar(sp); let mv = !!u.mvS; if (mv) { sp = stepMv(u, dt, sp); u.boosting = true; } const now = u.vel.length(), want = wl > 0.05 || mv; let acc = H.acc * (bo ? 1.25 : 1);
    if (want && now > sp + 1 && _mw.lengthSq() > 0.01) { // carrying speed out of a dive or a burst: turn it quickly, lose it slowly
      const keep = Math.max(sp, now - 11 * dt); _mw.normalize().multiplyScalar(keep); acc *= 1.5; }
    _ms.subVectors(_mw, u.vel); const L = _ms.length(), q = Math.min(L, acc * (want ? 1 : 0.85) * dt * (0.45 + 0.55 * Math.min(1, L / 6))); if (L > 1e-4) u.vel.addScaledVector(_ms, q / L); u.thrust = want ? 1 : 0;
    u.idle = want || c.fire ? 0 : u.idle + dt;
  }
  if (u.fly) { HFL.state = 'flying'; const v = u.vel, l = v.length(); if (l > 2) HFL.q.slerp(headingQuat(Math.atan2(v.x, v.z), Math.asin(clamp(v.y / l, -1, 1))), 1 - Math.exp(-12 * dt)); bird.ext = 1; HFL.out.copy(v); } // thrown or dashing: carry on from there
  else if (u.bot) fbThrown(u, dt);
  hmEdge(u, dt); u.pos.addScaledVector(u.vel, dt); hitScenery(u, dt);
}
// soft walls: the arena edge and the ceiling push back
function hmEdge(u, dt) {
  { const x = u.pos.x - HM.C.x, z = u.pos.z - HM.C.z, r = Math.hypot(x, z), o = r - HM.R; if (o > 0) { const k = Math.min(o, 40) * 2.2 * dt; u.vel.x -= x / r * k; u.vel.z -= z / r * k; const out = (u.vel.x * x + u.vel.z * z) / r; if (o > 25 && out > 0) { u.vel.x -= x / r * out; u.vel.z -= z / r * out; } } u.out = o > 0; const top = HM.C.y + HM.ceil - u.pos.y; if (top < 0) u.vel.y = Math.min(u.vel.y, 0) + top * 0.6 * dt; }
}
const _cartL = [null], _noL = [];
function hitScenery(u, dt) {
  const p = u.pos, R = u.H.r * 0.72, wasPerched = u.perched; u.perched = false;
  const i = Math.floor((p.x - AR.x0) / AR.cell), j = Math.floor((p.z - AR.z0) / AR.cell), seen = ++AR.stamp; let fl = hmGround(p.x, p.z);
  _cartL[0] = AR.mov; // the cart is solid too: nobody hides inside it
  for (let b = 0; b < 2; b++) for (const o of b ? (AR.mov ? _cartL : _noL) : i >= 0 && j >= 0 && i < AR.n && j < AR.n ? AR.grid[j * AR.n + i] : _noL) {
    if (o.st === seen) continue; o.st = seen; const px = p.x - o.x, pz = p.z - o.z; if (p.y < o.base - R) continue;
    if (o.box) { const lx = px * o.c - pz * o.s, lz = px * o.s + pz * o.c, ax = Math.abs(lx), az = Math.abs(lz); if (ax > o.hw + R || az > o.hd + R) continue; const top = o.roof > 1 ? o.top + o.roof * Math.max(0, 1 - ax / o.hw) : o.top; if (p.y > top + R) continue;
      if (p.y > top - 0.9) { fl = Math.max(fl, top); continue; } // came down on it: stand on top
      const dx = o.hw + R - ax, dz = o.hd + R - az; let nx = 0, nz = 0, q; if (dx < dz) { nx = Math.sign(lx) || 1; q = dx; } else { nz = Math.sign(lz) || 1; q = dz; } const wx = nx * o.c + nz * o.s, wz = -nx * o.s + nz * o.c; p.x += wx * q; p.z += wz * q; const vn = u.vel.x * wx + u.vel.z * wz; if (vn < 0) { u.vel.x -= wx * vn; u.vel.z -= wz * vn; bump(u, -vn); }
    } else { const d = Math.hypot(px, pz), rr = o.r * (o.kind === 'tree' ? 0.55 : 1) + R; if (d > rr || p.y > o.top + R) continue; if (p.y > o.top - 1) { fl = Math.max(fl, o.top); continue; } const nx = px / (d || 1), nz = pz / (d || 1), q = rr - d; p.x += nx * q; p.z += nz * q; const vn = u.vel.x * nx + u.vel.z * nz; if (vn < 0) { u.vel.x -= nx * vn; u.vel.z -= nz * vn; bump(u, -vn); } }
  }
  if (LAND.length) { const d = landD(p.x, p.y, p.z); if (d < R) { landN(p.x, p.y, p.z, _bn); if (_bn.y > 0.6) { const h = landTop(p.x, p.y + 1, p.z); if (h > fl) fl = h; } else { p.addScaledVector(_bn, Math.min(R - d, 2.5)); const vn = u.vel.dot(_bn); if (vn < 0) { u.vel.addScaledVector(_bn, -vn); bump(u, -vn); } } } }
  const foot = 0.3 * u.H.scale; u.groundY = fl; if (p.y < fl + foot) { p.y = fl + foot; if (u.vel.y < 0) { if (fl <= SEA + 0.01 || u.vel.y < -14) bump(u, -u.vel.y); u.vel.y = Math.max(u.vel.y * -0.1, 0); } }
  if (p.y < fl + foot + 0.35 && u.vel.lengthSq() < 9 && u.thrust < 0.5 && terrainH(p.x, p.z) > SEA - 0.2 || (wasPerched && u.thrust < 0.5 && p.y < fl + foot + 0.6)) { u.perched = true; p.y = damp(p.y, fl + foot, 10, dt); u.vel.multiplyScalar(Math.exp(-8 * dt)); }
}
function bump(u, v) { if (u.dash) u.dash.wall = true; if (v > 10) hmEv('bump', { u, v }); }
function stepDash(u, dt) {
  const D = u.dash; D.t += dt; if (D.k === 'slam') { D.sp = Math.min(58, D.sp + 30 * dt); D.d.y -= 1.6 * dt; D.d.normalize(); } if (D.k === 'stoop') D.sp = Math.min(78, D.sp + (12 + 40 * Math.max(0, -D.d.y)) * dt);
  u.vel.copy(D.d).multiplyScalar(D.sp); let end = D.t >= D.T;
  if (D.k === 'sonic') { for (const t of HM.units) if (t.alive && foes(t, u) && !D.done.has(t) && t.pos.distanceTo(u.pos) < HAREA.sonic + t.H.r) { D.done.add(t); hurt(t, 165, u, { kind: 'sonic', ult: 0 }); _hs.subVectors(t.pos, u.pos).normalize(); push(t, _hs.x * 16, 8, _hs.z * 16); } if (D.wall && D.t > 0.05) end = true; if (end) { u.dash = null; u.vel.copy(D.d).multiplyScalar(30); hmEv('ability', { u, id: 'sonicEnd' }); } return; }
  const near = u.pos.y - u.groundY < 0.5 * u.H.scale + 0.4;
  for (const t of HM.units) if (t.alive && foes(t, u) && t.pos.distanceTo(u.pos) < u.H.r + t.H.r + (D.k === 'stoop' ? 1.3 : 0.6)) { D.hitU = t; break; }
  if (D.k === 'stoop') {
    if (D.hitU) { const dm = clamp(45 + (D.sp - 34) * 2.1, 45, 125); hurt(D.hitU, dm, u, { kind: 'stoop' }); push(D.hitU, D.d.x * 12, D.d.y * 6 + 3, D.d.z * 12); hmEv('stoopHit', { u, t: D.hitU, sp: D.sp }); u.dash = null; u.vel.set(D.d.x, 0.62, D.d.z).normalize().multiplyScalar(D.sp * 0.62); u.dodgeT = 0.3; }
    else if (end || near || D.wall) { u.dash = null; if (near) u.vel.set(D.d.x, 0.45, D.d.z).normalize().multiplyScalar(D.sp * 0.7); else u.vel.multiplyScalar(D.wall ? 0.25 : 0.7); }
  } else if (D.hitU || near || D.wall || end) { u.dash = null; const p = u.pos.clone(); hmEv('slam', { u, p, n: HV(0, 1, 0), hit: !end || near }); if (D.hitU || near || D.wall) blast(p, HAREA.slam, 85, u, { kind: 'slam', knock: 15, n: HV(0, 1, 0) }); u.vel.multiplyScalar(0.12); u.vel.y = 6; }
}
// ---------------------------------------------------------------- one step of the whole match
function hmStep(dt) {
  HM.t += dt; const M = HM.mode;
  M?.pre?.(dt);
  HM.barriers = HM.barriers.filter(b => b.dome && (b.t += dt) < b.life); for (const u of HM.units) if (u.alive && u.barOn) addShield(u);
  // everybody thinks, then everybody moves, then everybody shoots, in alternating order: nobody gains from being first in the list
  const L = HM.units.slice(); if (HM.flip = !HM.flip) L.reverse(); const act = [];
  for (const u of L) {
    if (!u.own) { u.remote?.(u, dt); continue; }
    if (!u.alive) { u.deadT += dt; u.vel.y -= 14 * dt; u.vel.multiplyScalar(Math.exp(-0.6 * dt)); u.pos.addScaledVector(u.vel, dt); const f = hmFloor(u.pos.x, u.pos.y, u.pos.z) + 0.3; if (u.pos.y < f) { u.pos.y = f; u.vel.multiplyScalar(0.4); u.vel.y = 0; } u.respawnT -= dt; if (u.respawnT <= 0 && !HM.over) spawnUnit(u); continue; }
    if (u.bot) { botThink(u, dt); pkBot(u, dt); } if (u.drive) u.drive(u, dt);
    if (HM.over || M?.frozen?.(u)) { u.cmd.f = u.cmd.s = u.cmd.v = 0; u.cmd.fire = u.cmd.mv = u.cmd.a1 = u.cmd.a2 = u.cmd.ult = u.cmd.melee = false; }
    act.push(u); }
  skStep(dt);
  for (const u of act) if (u.alive) stepAbilities(u, dt);
  for (const u of act) if (u.alive) moveUnit(u, dt);
  for (const u of act) { if (!u.alive) continue; fireGun(u, dt);
    if (u.rampT > 0) for (const t of HM.units) if (t.alive && foes(t, u) && t.pos.distanceTo(u.pos) < u.H.r + t.H.r + 0.8 && ((u.ramHit ||= new Map()).get(t.id) || -9) < HM.t - 1.1) { u.ramHit.set(t.id, HM.t); hurt(t, 48, u, { kind: 'ram' }); _hs.subVectors(t.pos, u.pos).normalize(); push(t, _hs.x * 20, 7, _hs.z * 20); hmEv('ram', { u, t }); }
  }
  // birds do not pass through each other
  const U = HM.units; for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) { const a = U[i], b = U[j]; if (!a.alive || !b.alive) continue; const r = (a.H.r + b.H.r) * 0.8; if (Math.abs(a.pos.x - b.pos.x) > r || Math.abs(a.pos.z - b.pos.z) > r) continue; _hs.subVectors(b.pos, a.pos); const d = _hs.length(); if (d < r && d > 1e-3) { _hs.multiplyScalar((r - d) / d * 0.5 * Math.min(1, dt * 12)); if (a.own) a.pos.sub(_hs); if (b.own) b.pos.add(_hs); } }
  stepShots(dt);
  for (let i = HM.zones.length - 1; i >= 0; i--) { const z = HM.zones[i]; z.t += dt; z.life -= dt; if (z.life <= 0) { HM.zones.splice(i, 1); hmEv('zoneEnd', { z }); continue; }
    let mend = 2; for (const t of HM.units) { if (!t.alive || t.pos.distanceTo(z.pos) > z.r) continue; if (z.k === 'slow' && t.team !== z.team && t.own) { t.slowT = Math.max(t.slowT, 0.35); t.slowK = 0.55; t.weakT = 0.35; if (z.u && !t.hits.has(z.u.id)) t.hits.set(z.u.id, HM.t); } if (z.k === 'drone' && t.team === z.team && mend > 0 && curHp(t) < maxHp(t) && mend--) heal(t, HEROES.patch.a1.hps * dt, z.u); } }
  for (const p of HM.packs) { if (p.t > 0) { p.t -= dt; if (p.t <= 0) hmEv('pack', { p, on: true }); continue; } for (const u of HM.units) if (u.alive && u.own && wounded(u) && u.pos.distanceToSquared(p.pos) < 25) { heal(u, p.big ? 200 : 80, null); p.t = p.big ? 20 : 12; HM.sendPack?.(p); hmEv('pack', { p, on: false, u }); break; } }
  nhStep(dt); // Snare's and Squall's cage, wire and wind
  M?.step?.(dt); pkStep(dt);
}
function addShield(u) { const n = aimVec(u, HV()); HM.barriers.push({ u, team: u.team, n, w: 3.3, h: 2.5, hp: u.barHp, pos: u.pos.clone().addScaledVector(n, 2.1 * u.H.scale * 0.72).add(HV(0, 0.15, 0)) }); }
function spawnUnit(u) { const s = HM.mode ? HM.mode.spawn(u) : { p: HM.C.clone(), yaw: 0 }; if (u.nextHero && u.nextHero !== u.hero) { u.hero = u.nextHero; u.H = HEROES[u.hero]; if (u === HM.me && !HM.sim) u.skin = hSkin(u.hero); u.ult *= 0.3; hmEv('swap', { u }); } u.nextHero = null; resetUnit(u); u.flyOk = 0; if (u.fb) u.fb.ok = false; u.rush = HM.mode && HM.R > 500 ? 9 : 0; u.rushV = 0; u.alive = true; u.pos.copy(s.p); u.yaw = u.cmd.yaw = s.yaw; u.pitch = u.cmd.pitch = 0; u.protT = 3; if (u.bot) botReset(u); hmEv('spawn', { u }); }
HM.canFight = () => true;
