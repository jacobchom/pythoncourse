// Steers down the course around obstacles: rides the title screen and the automated tests.
const none = { steer: 0, up: false, down: false, jump: false, grab: null };
export function autopilot(r, c, up = true) {
  if (c.hz) return survivor(r, c);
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

// Knows the open line, times its jumps and gives way to people. "o" adds human error for the tests.
export function survivor(r, c, o = {}) {
  const v = Math.max(r.speed, 4), look = 5 + v * 0.62, f = r.yaw + (r.sw ? Math.PI : 0), base = c.line(r.s + look) + (o.miss || 0);
  const kick = c.kickers.find((k) => k.s > r.s - 1 && k.s - r.s < 40);
  let best = base, bc = 1e9;
  for (let k = 0; k < 11; k++) {
    const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.3, X = base + off; let cost = Math.abs(off) * 0.22 + (kick ? Math.abs(X - kick.wx) * 0.8 : 0);
    for (let d = 2; d < look + 10; d += 1.5) {
      const S = r.s + d, w = Math.min(1, d / look), px = r.x + (X - r.x) * w + (d > look ? c.line(S) - c.line(r.s + look) : 0);
      const near = 1 + 2 * (1 - d / (look + 10));
      for (const q of c.obstacles(px, -S)) { const e = Math.hypot(q.x - px, q.z + S) - q.r; if (e < 1.3) cost += (1.3 - e) * 4 * near; }
      if (c.cutAt(px, -S) > 0.3 && !c.hz.jumps.some((j) => Math.abs(j.s - S) < 12)) cost += 6 * near;
      for (const p of r.crowd.list) { const t = d / v, e = Math.hypot(p.x + p.vx * t - px, p.s + p.vs * t - S); if (e < 2) cost += (2 - e) * 5 * near; }
    }
    if (cost < bc) { bc = cost; best = X; }
  }
  const e = f - Math.atan2(look, best - r.x), w = e - 2 * Math.PI * Math.round(e / (2 * Math.PI));
  let jump = false;
  if (r.mode === 'ground') for (const j of c.hz.jumps) {
    if (j.kicker || j.s < r.s - 2 || j.s > r.s + 60 || (j.x0 !== undefined && (r.x < j.x0 - 1.5 || r.x > j.x1 + 1.5))) continue;
    const d = j.front(r.x) - r.s + (o.late || 0) * v, rel = j.over > 0.3 ? v * 0.40 + 0.5 : v * 0.18 + 0.5; // logs need height, ditches need distance
    if (d > rel && d < rel + v * 0.62) jump = true;
  }
  const want = o.speed ?? 17;
  return { ...none, up: r.speed < want - 3, down: r.speed > want + 1.5 && r.mode === 'ground' && !jump && !kick, jump, steer: r.mode === 'ground' ? Math.max(-1, Math.min(1, w * 3)) : 0 };
}
