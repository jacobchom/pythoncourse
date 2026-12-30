// Three views. "pov" rides on the head bone; the other two orbit the direction of travel.
import * as THREE from '../vendor/three.module.min.js';
import { damp, clamp, sat, lerp, wrapPi, N1 } from './camnoise.js';

export const VIEWS = ['chase', 'pov', 'front'];
export const VIEW_NAMES = { chase: 'Behind', pov: 'First person', front: 'Front' };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class Cameras {
  constructor() {
    this.cam = new THREE.PerspectiveCamera(65, 1, 0.09, 16000);
    this.view = 'chase'; this.motion = 1; this.reset();
  }
  reset() { this.dir = null; this.q = null; this.k = { p: 0, pv: 0, r: 0, rv: 0, y: 0, yv: 0 }; this.y = null; this.fov = 65; this.last = null; }

  // Sharp events (landings, crashes) shove the head.
  kick(p, r = 0) { this.k.pv += p; this.k.rv += r; }

  update(r, view, c, dt, t) {
    const cam = this.cam, sp = r.speed, s = sat(sp / 38), k = this.k;
    // neck: damped springs excited by terrain chatter, leg compression and impacts
    const j = clamp(r.jolt, 0, 5) * (r.mode === 'ground' ? 1 : 0) + (r.mode === 'rail' ? 0.8 : 0);
    k.pv += (-k.p * 210 - k.pv * 17 + r.suspV * 3.4 + N1(t * 13, 1) * j * 26) * dt; k.rv += (-k.r * 170 - k.rv * 15 + N1(t * 11, 5) * j * 20) * dt; k.yv += (-k.y * 260 - k.yv * 20 + N1(t * 15, 9) * j * 9 - r.suspV * 1.8) * dt;
    k.p = clamp(k.p + k.pv * dt, -0.5, 0.5); k.r = clamp(k.r + k.rv * dt, -0.4, 0.4); k.y = clamp(k.y + k.yv * dt, -0.12, 0.12);

    const vd = Math.atan2(-r.vz, r.vx);
    if (this.dir === null) this.dir = sp > 1 ? vd : Math.PI / 2;
    if (Math.hypot(r.vx, r.vz) > 1.5 && r.mode !== 'crash') this.dir += wrapPi(vd - this.dir) * (1 - Math.exp(-(r.mode === 'air' ? 2.5 : 5) * dt));

    let fov;
    if (this.view === 'pov') {
      const m = this.motion;
      const want = view.eyeQ.clone();
      if (m < 1 && r.mode !== 'crash') { // reduced head motion: stay level, keep only the heading
        const f = V(0, 0, -1).applyQuaternion(want); const lv = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.32, Math.atan2(-Math.cos(this.dir), Math.sin(this.dir)), 0, 'YXZ')); want.slerp(lv, 1 - m);
      }
      this.q = this.q ? this.q.slerp(want, 1 - Math.exp(-(r.mode === 'air' ? 26 : 17) * dt)) : want;
      cam.quaternion.copy(this.q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((-0.045 - k.p * 0.55 - r.susp * 0.32 + N1(t * 0.9, 3) * 0.008) * m, N1(t * 0.7, 7) * 0.010 * m, k.r * 0.6 * m, 'YXZ')));
      cam.position.copy(view.eye); cam.position.y += k.y * 0.5 * m;
      fov = 80 + 11 * s;
    } else {
      this.q = null;
      const front = this.view === 'front', a = this.dir, d = V(Math.cos(a), 0, -Math.sin(a)), air = r.mode === 'air' ? sat((r.y - c.h(r.x, r.z)) / 5) : 0;
      this.air = damp(this.air || 0, air, 3, dt);
      const slope = clamp((r.vy) / Math.max(sp, 4), -0.7, 0.35); this.sl = damp(this.sl ?? slope, slope, 3, dt);
      const back = (front ? 3.4 : 3.5) + 1.3 * this.air + s * 0.8, up = front ? 0.95 - 2.0 * this.air : 1.65 + 0.6 * this.air;
      const P = V(r.x, r.y, r.z), sgn = front ? 1 : -1;
      const p = P.clone().addScaledVector(d, sgn * back); p.y += this.sl * back * sgn * 0.92 + up;
      const side = V(d.z, 0, -d.x); p.addScaledVector(side, (front ? 0.9 : 0.35) + Math.sin(t * 0.23) * 0.25);
      this.yo = damp(this.yo || 0, r.susp * -0.25, 10, dt); p.y += this.yo + N1(t * 9, 2) * 0.012 * s * (1 + j * 0.5);
      p.y = Math.max(p.y, c.h(p.x, p.z) + 0.65);
      cam.position.copy(p); cam.up.set(0, 1, 0);
      const look = P.clone().add(V(0, front ? 0.86 : 1.0, 0)); if (!front) look.addScaledVector(d, 4.5).add(V(0, this.sl * 4.5, 0));
      if (r.mode === 'crash') look.y -= 0.4;
      cam.lookAt(look);
      cam.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-k.p * 0.10, 0, k.r * 0.10 - (front ? -1 : 1) * r.lean * 0.05 * s)));
      fov = (front ? 46 : 58) + (front ? 8 : 17) * s;
    }
    this.fov = this.last === this.view ? damp(this.fov, fov, 4, dt) : fov;
    const cut = this.last !== this.view; this.last = this.view;
    cam.fov = this.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    return cut;
  }
}
