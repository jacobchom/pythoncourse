export { damp, clamp, sat, lerp, wrapPi } from './noise.js';
import { makeNoise } from './noise.js';
const n = makeNoise(77);
export const N1 = (t, k) => n.noise(t, k * 7.31) * 1.4; // smooth 1D jitter, channel k
