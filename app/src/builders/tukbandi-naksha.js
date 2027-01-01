/**
 * The plan of the river bank in "Rhyming words" (tukbandi.js), as sums only: how high the ground is, where the river runs, how thick the woods are.
 * x to the right, z towards the child's back, metres; the meadow lies at 0. Registers nothing.
 */
const TAU = Math.PI * 2, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
export const ramp = (a, b, x) => smooth((x - a) / (b - a));
/** How high the water stands, and how far the land goes. */
export const RIVER = -0.13, REACH = 900;
export const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); };
export const soft = (x, y, own = 1) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), g = (p, q) => some(p + q * 157.0, own); return mix(mix(g(i, j), g(i + 1, j), a), mix(g(i, j + 1), g(i + 1, j + 1), a), b); };
export const cloud = (x, y, own = 1) => 0.52 * soft(x, y, own) + 0.27 * soft(x * 2.1, y * 2.1, own + 1) + 0.14 * soft(x * 4.3, y * 4.3, own + 2) + 0.07 * soft(x * 8.7, y * 8.7, own + 3);
/** The near shore and the far one, as z over x; before the child the near one makes a small cove. The river comes from behind the trees on the left and goes behind those on the right. The same two lines stand in the shaders (`SHORES`). */
const step = (a, b, x) => smooth((x - a) / (b - a));
export const nearShore = (x) => -1.98 - 1.05 * step(0.85, 1.75, Math.abs(x)) + 0.06 * Math.sin(1.9 * x + 2.0) + 0.25 * Math.sin(0.62 * x + 0.9) * step(2, 5, Math.abs(x)) - 0.0035 * x * x;
export const farShore = (x) => -15.5 + 1.3 * Math.sin(0.19 * x + 0.5) + 0.45 * Math.sin(0.53 * x) - 0.0062 * x * x;
export const SHORES = 'float nearShore(float x) { return -1.98 - 1.05 * smoothstep(0.85, 1.75, abs(x)) + 0.06 * sin(1.9 * x + 2.0) + 0.25 * sin(0.62 * x + 0.9) * smoothstep(2.0, 5.0, abs(x)) - 0.0035 * x * x; } float farShore(float x) { return -15.5 + 1.3 * sin(0.19 * x + 0.5) + 0.45 * sin(0.53 * x) - 0.0062 * x * x; } float wetAt(vec2 p) { return min(nearShore(p.x) - p.y, p.y - farShore(p.x)); }';
/** More than nothing where there is water: about so many metres from the shore; less than nothing on land. */
export const wet = (x, z) => Math.min(nearShore(x) - z, z - farShore(x));
export function high(x, z) {
  const d = -wet(x, z), r = Math.hypot(x, z); if (d < 0) return RIVER - 0.42 * (1 - Math.exp(d * 1.5)) - 0.01; const far = z < -9;
  return RIVER + 0.13 * ramp(0, 0.42, d) + 0.012 * (cloud(x * 1.3, z * 1.3, 4) - 0.5) * ramp(0.1, 0.6, d) + (far ? 0.35 * ramp(0.5, 5, d) + ramp(8, 90, d) * (3 + 9 * cloud(x * 0.014, z * 0.014, 6)) : ramp(4, 30, z) * 1.6 + ramp(24, 150, r) * 7 * cloud(x * 0.015, z * 0.015, 7));
}
/** How thick the wood is, 0 to 1: a belt over the river, groups behind the child. */
export function wood(x, z) { const r = Math.hypot(x, z), d = -wet(x, z); return z < -9 ? ramp(0.38, 0.58, cloud(x * 0.045, z * 0.045, 12) + 0.14 * ramp(4, 30, d)) * ramp(2.5, 8, d) : ramp(0.42, 0.6, cloud(x * 0.05, z * 0.05, 13) + 0.16 * ramp(10, 50, r)) * ramp(10, 17, r) * ramp(1.5, 5, d); }
export { TAU };
