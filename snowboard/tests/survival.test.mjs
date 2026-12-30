// Survival courses must be beatable, but only by someone who steers, jumps and keeps moving.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../js/maps.js';
import { Course } from '../js/terrain.js';
import { Rider } from '../js/physics.js';
import { survivor } from '../js/autopilot.js';

const none = { steer: 0, up: false, down: false, jump: false, grab: null };
const ride = (c, bot) => {
  const r = new Rider(c); let t = 0, why = '';
  while (r.mode !== 'done' && !r.failed && t < 200) { r.update(1 / 60, bot(r)); t += 1 / 60; for (const e of r.events) { if (e.type === 'crash') why = e.why; assert.notEqual(e.type, 'recover', 'one life'); } r.events = []; }
  return { r, ok: r.mode === 'done', why };
};
for (const m of MAPS.filter((m) => m.hard)) test(`${m.id}: beatable, but not for free`, () => {
  const c = new Course(m); for (const _ of c.generate({ x: 0.3, y: 0.6, z: -0.7 }));
  const win = ride(c, (r) => survivor(r, c, { speed: 15 }));
  assert.ok(win.ok, `a clean line exists (${win.why} at ${win.r.far | 0} m)`);
  for (const [name, bot] of [['hands off', () => none], ['never jumping', (r) => ({ ...survivor(r, c), jump: false })], ['creeping on the brake', (r) => ({ ...survivor(r, c, { speed: 3.5 }), jump: false })]]) assert.ok(!ride(c, bot).ok, name + ' must fail');
  const r = win.r; r.reset(); assert.equal(r.far, 0); assert.ok(r.crowd.list.every((p) => !p.hit), 'a new attempt starts clean');
});
