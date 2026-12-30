import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../js/maps.js';
import { Course } from '../js/terrain.js';
import { Rider } from '../js/physics.js';
import { autopilot as bot } from '../js/autopilot.js';

const none = { steer: 0, up: false, down: false, jump: false, grab: null };
const build = (m) => {
  const c = new Course(m), e = (m.sun.el * Math.PI) / 180, a = (m.sun.az * Math.PI) / 180;
  for (const _ of c.generate({ x: Math.sin(a) * Math.cos(e), y: Math.sin(e), z: -Math.cos(a) * Math.cos(e) }));
  return c;
};
for (const m of MAPS.filter((m) => !m.hard)) test(`${m.id}: rideable from gate to finish`, () => {
  const t0 = performance.now(), c = build(m), gen = performance.now() - t0;
  const r = new Rider(c); let air = 0, big = 0, t = 0, ev = {};
  while (r.mode !== 'done' && t < 240) {
    r.update(1 / 60, bot(r, c, true)); t += 1 / 60;
    if (r.mode === 'air') air += 1 / 60;
    for (const e of r.events) { const n = e.type + (e.why ? ':' + e.why + '@' + (r.s | 0) : ''); ev[n] = (ev[n] || 0) + 1; }
    r.events.length = 0; big = Math.max(big, r.bestAir);
    assert.ok(Number.isFinite(r.x + r.y + r.z + r.vx + r.vy + r.vz + r.yaw), 'state stays finite');
    assert.ok(r.y >= c.h(r.x, r.z) - 0.3, 'never falls through the snow');
  }
  console.log(m.id, { gen: gen | 0, t: t.toFixed(1), top: (r.top * 3.6) | 0, air: air.toFixed(1), big: big.toFixed(2), score: r.score, trees: c.trees.length, rocks: c.rocks.length, drop: -c.base(m.length) | 0 }, JSON.stringify(ev));
  assert.equal(r.mode, 'done');
  assert.ok(r.top * 3.6 > 70, 'gets properly fast');
  assert.ok(big > 0.9, 'kickers give real air time');
});

// Flat-out jump on a hand-placed rider, so tricks are tested without steering luck.
const jump = (c, inp, secs = 4, vy = 12) => {
  const r = new Rider(c); r.z = -60; r.x = c.cx(60); r.y = c.h(r.x, r.z) + 1; r.vz = -18; r.vy = vy; r.takeOff(true); r.vy = vy;
  const ev = []; r.step(1 / 120, none);
  for (let t = 0; t < secs; t += 1 / 60) { r.update(1 / 60, inp(t, r)); ev.push(...r.events); r.events = []; if (ev.some((e) => e.type === 'land' || e.type === 'crash')) break; }
  return { r, ev };
};
test('tricks: flip, spin and grab score; bad landings crash', () => {
  const c = build(MAPS[3]);
  let o = jump(c, (t) => ({ ...none, down: t < 1.0 }));
  assert.match(o.ev.find((e) => e.type === 'trick')?.name || JSON.stringify(o.ev), /Backflip/);
  o = jump(c, (t) => ({ ...none, up: t < 1.0 }));
  assert.match(o.ev.find((e) => e.type === 'trick').name, /Frontflip/);
  o = jump(c, (t) => ({ ...none, steer: t < 1.0 ? 1 : 0, grab: t > 0.3 && t < 1.5 ? 'indy' : null }));
  assert.match(o.ev.find((e) => e.type === 'trick').name, /FS (360|540).*Indy/);
  o = jump(c, (t, r) => ({ ...none, down: Math.abs(r.flip) < Math.PI * 0.9 || r.landIn < 0.3 }), 6, 5);
  assert.ok(o.ev.some((e) => e.type === 'crash'), 'landing on your head is a crash');
});
test('steering right moves right; brake stops; rails grind', () => {
  const c = build(MAPS[0]);
  let r = new Rider(c); r.vz = -14; const x0 = r.x;
  for (let i = 0; i < 90; i++) r.update(1 / 60, { ...none, steer: 1 });
  assert.ok(r.x > x0 + 3, `moved right ${r.x - x0}`);
  r = new Rider(c); r.vz = -14;
  for (let i = 0; i < 260; i++) r.update(1 / 60, { ...none, down: true });
  assert.ok(r.speed < 4, `slowed to ${r.speed}`);
  r = new Rider(c); const q = c.rails[0]; r.x = q.x + 0.3; r.z = -(q.s0 + 1); r.y = q.y0 + 0.4; r.vz = -14; r.takeOff(false); r.vy = -2;
  const names = [];
  for (let i = 0; i < 200; i++) { r.update(1 / 60, none); names.push(...r.events.filter((e) => e.type === 'trick').map((e) => e.name)); r.events = []; }
  assert.ok(names.some((s) => /50-50|Boardslide/.test(s)), names.join());
});
