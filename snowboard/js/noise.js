// Seeded procedural noise used by everything that is generated on the CPU.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const sat = (x) => clamp(x, 0, 1);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = sat((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// Frame-rate independent easing towards a target.
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
export const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

export function makeNoise(seed) {
  const r = rng(seed);
  const p = new Uint8Array(512);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const gx = new Float32Array(256), gy = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const a = r() * Math.PI * 2;
    gx[i] = Math.cos(a); gy[i] = Math.sin(a);
  }
  // 2D gradient noise, roughly -1..1
  function noise(x, y) {
    const fx = Math.floor(x), fy = Math.floor(y);
    const X = fx & 255, Y = fy & 255;
    x -= fx; y -= fy;
    const u = x * x * x * (x * (x * 6 - 15) + 10);
    const v = y * y * y * (y * (y * 6 - 15) + 10);
    const a = p[p[X] + Y], b = p[p[X + 1] + Y], c = p[p[X] + Y + 1], d = p[p[X + 1] + Y + 1];
    const n0 = gx[a] * x + gy[a] * y, n1 = gx[b] * (x - 1) + gy[b] * y;
    const n2 = gx[c] * x + gy[c] * (y - 1), n3 = gx[d] * (x - 1) + gy[d] * (y - 1);
    const l = n0 + (n1 - n0) * u;
    return (l + (n2 + (n3 - n2) * u - l) * v) * 1.5;
  }
  function fbm(x, y, oct) {
    let s = 0, a = 0.5;
    for (let i = 0; i < oct; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= 0.5; }
    return s;
  }
  // Ridged multifractal, 0..1: sharp alpine crests.
  function ridge(x, y, oct) {
    let s = 0, a = 0.55, w = 1;
    for (let i = 0; i < oct; i++) {
      let n = 1 - Math.abs(noise(x, y));
      n *= n * w; w = sat(n * 1.6);
      s += n * a; a *= 0.48; x = x * 2.07 + 31.3; y = y * 2.07 + 5.9;
    }
    return s;
  }
  return { noise, fbm, ridge };
}
