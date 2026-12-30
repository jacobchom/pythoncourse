// Rider simulation: edge grip, carving, jumps, spins, flips, grabs, grinds, crashes and scoring.
import { clamp, sat, lerp, damp, wrapPi } from './noise.js';
import { Crowd } from './hazards.js';

const G = 9.81, H = 1 / 120, TAU = Math.PI * 2;
export const GRABS = { indy: 'Indy', melon: 'Melon', method: 'Method', nose: 'Nose grab', tail: 'Tail grab' };

export class Rider {
  constructor(course) { this.c = course; this.crowd = new Crowd(course); this.hard = !!course.map.hard; this.reset(); }

  reset() {
    const c = this.c; this.crowd.reset(); this.failed = false; this.far = 0;
    this.x = c.cx(0); this.z = 0; this.y = c.h(this.x, 0);
    this.vx = 0; this.vy = 0; this.vz = -3;
    this.yaw = Math.PI / 2;      // board nose is local +X, so PI/2 points it down the hill (-Z)
    this.sw = false;             // riding switch (tail first)
    this.lean = 0; this.yawRate = 0;
    this.mode = 'ground';        // ground | air | rail | crash | done
    this.nx = 0; this.ny = 1; this.nz = 0;
    this.flip = 0; this.flipV = 0; this.spinV = 0; this.spin = 0; this.flipAcc = 0;
    this.grab = null; this.grabT = 0; this.grabSet = {}; this.grabMix = 0;
    this.charge = 0; this.air = 0; this.airMax = 0; this.takeoffY = 0;
    this.tuck = 0; this.brake = 0; this.skid = 0;
    this.susp = 0; this.suspV = 0; // leg compression spring, drives pose and camera
    this.jolt = 0; this.acc = 0; this.crashT = 0; this.crashSpin = 0;
    this.score = 0; this.combo = 1; this.comboT = 0; this.time = 0; this.top = 0; this.bestAir = 0; this.tricks = 0; this.crashes = 0;
    this.rail = null; this.railT = 0; this.trickCount = {};
    this.surf = { ice: 0, powder: 0, lake: false };
    this.events = []; this.started = false; this.slow = 0; this.flipDir = this.yaw;
  }

  get speed() { return Math.hypot(this.vx, this.vy, this.vz); }
  get s() { return -this.z; }
  emit(type, data = {}) { this.events.push({ type, ...data }); }

  update(dt, input) {
    this.acc += Math.min(dt, 0.1); this.crowd.update(Math.min(dt, 0.1), this.s);
    while (this.acc >= H) { this.acc -= H; this.step(H, input); }
  }

  step(dt, inp) {
    // Tucking or braking into a jump must not start a flip: those keys need a fresh press in the air.
    if (this.mode !== 'air') { this.lockUp = inp.up; this.lockDown = inp.down; }
    else { if (!inp.up) this.lockUp = false; if (!inp.down) this.lockDown = false; }
    if (this.mode !== 'done') this.time += dt;
    this.tuck = damp(this.tuck, inp.up && this.mode === 'ground' && !inp.down ? 1 : 0, 6, dt);
    this.brake = damp(this.brake, inp.down && this.mode === 'ground' ? 1 : 0, 9, dt);
    this.susp += this.suspV * dt;
    this.suspV += (-this.susp * 150 - this.suspV * 15) * dt;
    this.susp = clamp(this.susp, -0.16, 0.42);
    if (this.comboT > 0 && this.mode === 'ground') { this.comboT -= dt; if (this.comboT <= 0) this.combo = 1; }
    if (this.mode === 'crash') return this.crashStep(dt);
    if (this.mode === 'rail') this.railStep(dt, inp);
    else if (this.mode === 'air') this.airStep(dt, inp);
    else this.groundStep(dt, inp);
    if (this.mode !== 'crash') this.collide();
    if (this.mode !== 'crash') this.far = Math.max(this.far, this.s);
    this.x = clamp(this.x, -246, 246);
    this.top = Math.max(this.top, this.speed);
    if (this.mode !== 'done' && this.s > this.c.map.length && this.mode === 'ground') { this.mode = 'done'; this.emit('finish'); }
    this.prevJump = inp.jump;
  }

  groundStep(dt, inp) {
    const c = this.c, done = this.mode === 'done';
    const n = this.contactNormal();
    // smoothed normal: what the board and body actually follow
    const k = 1 - Math.exp(-22 * dt);
    const ax = this.nx, ay = this.ny, az = this.nz;
    this.nx += (n[0] - this.nx) * k; this.ny += (n[1] - this.ny) * k; this.nz += (n[2] - this.nz) * k;
    this.jolt = damp(this.jolt, Math.hypot(this.nx - ax, this.ny - ay, this.nz - az) / dt * Math.min(1, this.speed / 12), 10, dt);
    this.surf = c.surface(this.x, this.z);

    const sp = this.speed;
    const steer = done ? 0 : inp.steer;
    this.lean = damp(this.lean, steer, steer ? 7 : 9, dt);
    const agility = lerp(2.7, 1.15, sat(sp / 32)) * lerp(1, 0.8, this.surf.ice) * (1 - 0.25 * this.tuck) * (1 + 0.35 * this.brake);
    this.yawRate = -this.lean * agility;
    this.yaw += this.yawRate * dt;
    // With no steering the board seeks the direction it is already moving in.
    const dirYaw = Math.atan2(-this.vz, this.vx) + (this.sw ? Math.PI : 0);
    if (sp > 2) this.yaw += wrapPi(dirYaw - this.yaw) * (1 - Math.exp(-(steer ? 0.6 : 3.5) * dt));

    const t = this.sw ? Math.PI : 0;
    let fx = Math.cos(this.yaw + t), fz = -Math.sin(this.yaw + t), fy = -(fx * n[0] + fz * n[2]) / n[1];
    const fl = 1 / Math.hypot(fx, fy, fz); fx *= fl; fy *= fl; fz *= fl;

    // gravity along the surface
    const gn = -G * n[1];
    this.vx += -gn * n[0] * dt; this.vy += (-G - gn * n[1]) * dt; this.vz += -gn * n[2] * dt;

    // Edge grip bends the velocity towards the board; a clean carve keeps most of the speed.
    const before = this.speed;
    let vf = this.vx * fx + this.vy * fy + this.vz * fz;
    const grip = lerp(6.5, 2.2, this.surf.ice) * (1 - 0.2 * this.surf.powder);
    const kg = 1 - Math.exp(-grip * dt);
    this.skid = before > 1 ? Math.sqrt(Math.max(0, 1 - (vf / before) ** 2)) : 0;
    this.vx += (fx * vf - this.vx) * kg; this.vy += (fy * vf - this.vy) * kg; this.vz += (fz * vf - this.vz) * kg;
    const after = this.speed;
    if (after > 0.5 && vf > 0) { const m = lerp(after, before, 0.86) / after; this.vx *= m; this.vy *= m; this.vz *= m; }

    // friction and air drag
    const mu = lerp(lerp(0.045, 0.012, this.surf.ice), 0.1, this.surf.powder);
    const cd = lerp(0.0044, 0.0021, this.tuck) + (this.charge > 0 ? -0.0004 : 0);
    let dec = mu * G * n[1] + cd * after * after + this.brake * lerp(9, 4, this.surf.ice) + (done ? 7 : 0);
    if (inp.up && after < 9 && !done) dec -= 4.2;                  // skating push on the flats
    const sp2 = Math.max(0, this.speed - dec * dt), m2 = this.speed > 1e-4 ? sp2 / this.speed : 0;
    this.vx *= m2; this.vy *= m2; this.vz *= m2;

    // ollie: hold to load the board, release to pop
    if (inp.jump && !done) this.charge = Math.min(1, this.charge + dt * 1.9);
    let pop = 0;
    if (!inp.jump && this.charge > 0) { pop = 2.1 + 3.3 * this.charge; this.charge = 0; }

    this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
    const h = c.h(this.x, this.z), gap = this.y - h;
    const n2 = this.contactNormal();
    const vn = this.vx * n2[0] + this.vy * n2[1] + this.vz * n2[2];
    if (pop) { this.vx += n2[0] * pop * 0.5; this.vy += pop; this.vz += n2[2] * pop * 0.5; this.y = Math.max(this.y, h) + 0.02; return this.takeOff(true); }
    if (gap <= 0 || (gap < 0.1 && vn < 0.9)) {
      this.y = h;
      if (vn < 0) {
        if (vn < -0.35) this.suspV += -vn * 1.1;
        this.vx -= vn * n2[0]; this.vy -= vn * n2[1]; this.vz -= vn * n2[2];
        const v = this.speed; if (v > 1 && before > 1 && vn > -4) { const m = Math.min(1.02, lerp(1, before / v, 0.6)); this.vx *= m; this.vy *= m; this.vz *= m; }
      } else { this.vx -= vn * n2[0] * 0.7; this.vy -= vn * n2[1] * 0.7; this.vz -= vn * n2[2] * 0.7; this.suspV -= vn * 0.6; }
    } else if (gap > 0.1) this.takeOff(false);
    this.flip = damp(this.flip, 0, 9, dt); this.slip = 0;
    this.grabMix = damp(this.grabMix, 0, 12, dt);
  }

  // Sampled just behind the board, so a kicker lip launches instead of dragging the rider over the edge.
  contactNormal() {
    const v = Math.hypot(this.vx, this.vz), k = v > 0.5 ? 0.5 / v : 0;
    return this.c.normalAt(this.x - this.vx * k, this.z - this.vz * k, 0.45);
  }

  takeOff(popped) {
    if (this.mode === 'done') return;
    this.mode = 'air'; this.air = 0; this.spin = 0; this.flipAcc = 0; this.flip = 0; this.flipV = 0;
    this.spinV = this.yawRate * 0.7; this.takeoffY = this.y; this.airMax = 0; this.grab = null; this.grabT = 0; this.grabSet = {};
    this.charge = 0; this.suspV -= popped ? 2.4 : 1.2;
    this.flipDir = Math.atan2(-this.vz, this.vx); this.landIn = 9; this.popped = popped;
    this.emit('takeoff', { popped });
  }

  airStep(dt, inp) {
    const c = this.c;
    this.air += dt;
    this.vy -= G * dt;
    const v = this.speed, d = 1 - 0.0016 * v * dt;
    this.vx *= d; this.vz *= d;
    this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
    this.lean = damp(this.lean, 0, 5, dt);

    // Time to touchdown, used to level out for the landing.
    if (((this.tick = (this.tick | 0) + 1) & 7) === 1) {
      this.landIn = 4;
      for (let t = 0.05; t < 4; t += 0.08) {
        const X = this.x + this.vx * t, Z = this.z + this.vz * t;
        if (this.y + this.vy * t - 0.5 * G * t * t < c.h(X, Z)) { this.landIn = t; this.ln = c.normalAt(X, Z, 1.2); break; }
      }
    }
    if (this.ln) {
      const k = 1 - Math.exp(-2.6 * dt);
      this.nx += (this.ln[0] - this.nx) * k; this.ny += (this.ln[1] - this.ny) * k; this.nz += (this.ln[2] - this.nz) * k;
    }

    const tuckBoost = this.grab ? 1.12 : 1;
    const wantSpin = -inp.steer * 6.2 * tuckBoost, wantFlip = ((inp.up && !this.lockUp ? 1 : 0) - (inp.down && !this.lockDown ? 1 : 0)) * 5.3 * tuckBoost;
    this.spinV = damp(this.spinV, wantSpin, inp.steer ? 6 : 1.6, dt);
    this.flipV = damp(this.flipV, wantFlip, wantFlip ? 7 : 1.8, dt);
    // Landing assist: once you let go, ease to the nearest clean orientation.
    if (!wantFlip) {
      const e = wrapPi(this.flip), T = clamp(this.landIn, 0.14, 1);
      this.flipV = damp(this.flipV, clamp(-e / (T * 0.55), -7.5, 7.5), 9, dt);
    }
    if (!inp.steer && this.landIn < 0.9) {
      const e = this.yawErr();
      this.spinV = damp(this.spinV, clamp(-e / (clamp(this.landIn, 0.14, 0.9) * 0.6), -7, 7), 10, dt);
    }
    const ds = this.spinV * dt, df = this.flipV * dt;
    this.yaw += ds; this.spin += ds; this.flip += df; this.flipAcc += df;

    if (inp.grab && this.air > 0.12) {
      if (this.grab !== inp.grab) { this.grab = inp.grab; this.grabSet[inp.grab] = this.grabSet[inp.grab] || 0; }
      if (this.grabMix > 0.7) { this.grabT += dt; this.grabSet[inp.grab] += dt; }
    } else this.grab = null;
    this.grabMix = damp(this.grabMix, this.grab ? 1 : 0, 9, dt);

    for (const r of c.rails) {
      const u = (this.s - r.s0) / r.len;
      if (u < -0.02 || u > 0.97 || Math.abs(this.x - r.x) > 0.75) continue;
      const top = lerp(r.y0, r.y1, u);
      if (this.vy < 0.6 && this.y < top + 0.1 && this.y > top - 0.55) return this.startGrind(r);
    }

    const h = c.h(this.x, this.z);
    this.airMax = Math.max(this.airMax, this.y - h);
    if (this.y <= h) this.land(h);
  }

  // Board angle off the direction of travel; either end may lead.
  yawErr() {
    const e = wrapPi(this.yaw - Math.atan2(-this.vz, this.vx));
    return Math.abs(e) > Math.PI / 2 ? wrapPi(e - Math.PI) : e;
  }

  land(h) {
    const c = this.c, n = c.normalAt(this.x, this.z, 0.6);
    const vn = this.vx * n[0] + this.vy * n[1] + this.vz * n[2];
    const fe = Math.abs(wrapPi(this.flip)), ye = Math.abs(this.yawErr());
    this.y = h;
    if (this.air > 0.35 && (fe > 1.15 || (ye > 1.2 && this.speed > 7))) return this.crash(fe > 1.15 ? 'Over-rotated' : 'Caught an edge');
    this.vx -= vn * n[0]; this.vy -= vn * n[1]; this.vz -= vn * n[2];
    this.suspV += clamp(-vn, 0, 13) * 0.62;
    const e = wrapPi(this.yaw - Math.atan2(-this.vz, this.vx));
    this.sw = Math.abs(e) > Math.PI / 2;
    this.flip = wrapPi(this.flip);
    this.mode = 'ground'; this.grab = null;
    this.bestAir = Math.max(this.bestAir, this.air);
    this.emit('land', { impact: -vn, air: this.air });
    this.scoreAir(fe < 0.3 && ye < 0.3);
  }

  scoreAir(clean) {
    const sp = Math.floor((Math.abs(this.spin) + 0.6) / Math.PI) * 180;
    const fl = Math.floor((Math.abs(this.flipAcc) + 0.9) / TAU);
    const parts = []; let pts = 0;
    const many = ['', '', 'Double ', 'Triple ', 'Quad '];
    if (fl) { parts.push((many[Math.min(fl, 4)] || '') + (this.flipAcc > 0 ? 'Frontflip' : 'Backflip')); pts += fl * 600 + (fl - 1) * 400; }
    if (sp) { parts.push((this.spin < 0 ? 'FS ' : 'BS ') + sp); pts += (sp / 180) * 180 + Math.max(0, sp - 360) * 0.8; }
    for (const g in this.grabSet) if (this.grabSet[g] > 0.12) { parts.push(GRABS[g]); pts += 120 + this.grabSet[g] * 260; }
    if (this.air > 1.1) pts += this.air * 80;
    if (!parts.length && this.air > 1.1) parts.push('Big air');
    if (parts.length) this.award(parts.join(' + '), pts * (clean ? 1.25 : 1), clean);
  }

  award(name, pts, clean) {
    const seen = this.trickCount[name] = (this.trickCount[name] || 0) + 1;
    pts = Math.round((pts * this.combo) / (1 + (seen - 1) * 0.35) / 10) * 10; // repeats are worth less
    this.score += pts; this.tricks++;
    this.emit('trick', { name, pts, clean, combo: this.combo });
    this.combo = Math.min(8, this.combo + 1); this.comboT = 6;
  }

  startGrind(r) {
    const sp = Math.floor((Math.abs(this.spin) + 0.6) / Math.PI);
    if (sp || Math.abs(this.flipAcc) > 5 || this.grabT > 0.12) this.scoreAir(true);
    this.mode = 'rail'; this.rail = r; this.railT = 0; this.flip = wrapPi(this.flip); this.grab = null;
    const v = Math.hypot(this.vx, this.vz), dir = this.vz < 0 ? 1 : -1;
    this.vx = 0; this.vz = -v * dir; this.vy = 0; this.suspV += 1.6;
    this.emit('grind');
  }

  railStep(dt, inp) {
    const r = this.rail, g = (r.y1 - r.y0) / r.len;
    this.railT += dt; this.x = damp(this.x, r.x, 12, dt);
    this.vz -= (-g * G - 0.35) * dt;
    this.z += this.vz * dt;
    const u = (this.s - r.s0) / r.len;
    this.y = lerp(r.y0, r.y1, clamp(u, 0, 1));
    this.vy = g * -this.vz;
    this.flip = damp(this.flip, 0, 10, dt); this.nx = damp(this.nx, 0, 8, dt); this.nz = damp(this.nz, g * -1 * -1 * -0.9, 8, dt); this.ny = damp(this.ny, 0.95, 8, dt);
    this.yaw += -inp.steer * 4.2 * dt;
    this.lean = damp(this.lean, 0, 6, dt); this.grabMix = damp(this.grabMix, 0, 10, dt);
    if (inp.jump) this.charge = Math.min(1, this.charge + dt * 2);
    const pop = !inp.jump && this.charge > 0;
    if (pop || u >= 1 || u < 0) {
      const e = Math.abs(this.yawErr());
      this.award(`${e > 0.9 ? 'Boardslide' : '50-50'} ${(this.railT * Math.abs(this.vz)).toFixed(0)} m`, 100 + this.railT * 380, true);
      if (pop) this.vy += 2.4 + 2.6 * this.charge; else this.vy += 0.5;
      this.yawRate = -inp.steer * 2;
      this.rail = null; this.takeOff(pop);
    }
  }

  collide() {
    const c = this.c, hot = this.speed > (this.hard ? 2.6 : 5.5) && this.mode !== 'done';
    if (this.hard && this.mode !== 'done') {
      const cut = c.cutAt(this.x, this.z);
      if (cut > 0.5 && this.y < c.h(this.x, this.z) + cut - 0.45) { this.vx *= 0.35; this.vz *= 0.35; return this.crash('Fell in'); }
      for (const l of c.logs) {
        if (Math.abs(l.s - this.s) > 6 || this.y > l.y + l.r + 0.04) continue;
        const px = this.x - l.x, ps = this.s - l.s, h2 = l.dx * l.dx + l.ds * l.ds, t = clamp((px * l.dx + ps * l.ds) / h2, -1, 1);
        const ex = px - l.dx * t, es = ps - l.ds * t, d = Math.hypot(ex, es);
        if (d < l.r + 0.22) { if (hot) return this.crash('Hit a log', ex / (d || 1), -es / (d || 1)); const k = (l.r + 0.22 - d) / (d || 1); this.x += ex * k; this.z -= es * k; this.vx *= 0.5; this.vz *= 0.5; }
      }
      for (const p of this.crowd.list) {
        const dx = this.x - p.x, dz = this.z + p.s, d = Math.hypot(dx, dz);
        if (p.hit || d > 0.72 || this.y > p.y + 1.7) continue;
        p.hit = true; p.vx = this.vx * 0.35; p.vs = -this.vz * 0.35; return this.crash('Hit someone', dx / (d || 1), dz / (d || 1));
      }
    }
    for (const o of c.obstacles(this.x, this.z)) {
      const dx = this.x - o.x, dz = this.z - o.z, d = Math.hypot(dx, dz);
      if (d > o.r + 0.28 || this.y > o.y + o.h) continue;
      if (hot) return this.crash(o.what || 'Hit something solid', dx / (d || 1), dz / (d || 1));
      const k = (o.r + 0.28 - d) / (d || 1); this.x += dx * k; this.z += dz * k;
      this.vx *= 0.6; this.vz *= 0.6;
    }
  }

  crash(why, bx = 0, bz = 0) {
    this.mode = 'crash'; this.crashT = 0; this.crashes++; this.combo = 1; this.comboT = 0;
    this.crashSpin = clamp(this.speed * 0.42, 3, 10) * (this.flipV < 0 ? -1 : 1);
    if (bx || bz) { const v = this.speed; this.vx = this.vx * 0.15 + bx * v * 0.25; this.vz = this.vz * 0.15 + bz * v * 0.25; this.crashSpin *= 0.5; }
    this.vy = Math.max(1.6, this.speed * 0.13); this.grab = null; this.charge = 0; this.rail = null;
    this.flipDir = Math.atan2(-this.vz, this.vx);
    this.emit('crash', { why, speed: this.speed });
  }

  crashStep(dt) {
    const c = this.c;
    this.crashT += dt; this.vy -= G * dt;
    this.x = clamp(this.x + this.vx * dt, -246, 246); this.y += this.vy * dt; this.z += this.vz * dt;
    const h = c.h(this.x, this.z) + 0.12;
    if (this.y < h) {
      const n = c.normalAt(this.x, this.z), vn = this.vx * n[0] + this.vy * n[1] + this.vz * n[2];
      this.y = h;
      if (vn < 0) { const b = vn < -2 ? 1.3 : 1; this.vx -= b * vn * n[0]; this.vy -= b * vn * n[1]; this.vz -= b * vn * n[2]; if (vn < -2) this.emit('thud', { impact: -vn }); }
      const f = Math.exp(-1.5 * dt); this.vx *= f; this.vz *= f; this.vy *= f;
      this.crashSpin *= Math.exp(-1.3 * dt);
    }
    this.flip += this.crashSpin * dt; this.yaw += this.crashSpin * 0.35 * dt;
    this.grabMix = damp(this.grabMix, 0, 8, dt);
    // Survival courses give one life: the run is over and the next attempt starts at the top.
    if (this.hard) { if (this.crashT > 1.7 && !this.failed) { this.failed = true; this.emit('fail'); } return; }
    if (this.crashT > 2.3) this.recover();
  }

  // Back on the board, on the run, pointed downhill.
  recover() {
    const c = this.c, s = clamp(this.s, 0, c.map.length - 20), hw = c.half(s);
    let x = clamp(this.x, c.cx(s) - hw * 0.7, c.cx(s) + hw * 0.7);
    for (let i = 0; i < 24; i++) {
      const X = x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.2;
      if (!c.obstacles(X, -s).concat(c.obstacles(X, -s - 6)).some((o) => Math.abs(o.x - X) < o.r + 1.4 && Math.abs(-s - 3 - o.z) < 9)) { x = X; break; }
    }
    this.x = x; this.z = -s; this.y = c.h(x, -s);
    this.vx = 0; this.vy = 0; this.vz = -4; this.yaw = Math.PI / 2; this.sw = false;
    this.flip = 0; this.flipV = 0; this.spinV = 0; this.lean = 0; this.mode = 'ground'; this.susp = 0.2; this.suspV = 0; this.yawRate = 0;
    this.emit('recover');
  }
}
