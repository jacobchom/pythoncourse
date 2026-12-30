// Steers down the course around obstacles: rides the title screen and the automated tests.
const none = { steer: 0, up: false, down: false, jump: false, grab: null };
export function autopilot(r, c, up = true) {
  const look = 10 + r.speed * 0.9, s = r.s + look, f = r.yaw + (r.sw ? Math.PI : 0);
  const kick = c.kickers.find((k) => k.s > r.s - 1 && k.s - r.s < 130), aim = kick ? kick.wx : c.cx(s);
  let tx = aim;
  for (let k = 0; k < 7; k++) {
    const X = aim + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 3; let ok = true;
    for (let d = 3; d < look + 14 && ok; d += 4) {
      const px = r.x + (X - r.x) * Math.min(1, d / look), pz = r.z - d;
      ok = !c.obstacles(px, pz).some((o) => Math.hypot(o.x - px, o.z - pz) < o.r + 1.6);
    }
    if (ok) { tx = X; break; }
  }
  const e = f - Math.atan2(look, tx - r.x), w = e - 2 * Math.PI * Math.round(e / (2 * Math.PI));
  return { ...none, up, steer: r.mode === 'ground' ? Math.max(-1, Math.min(1, w * 3)) : 0 };
}
