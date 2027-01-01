/**
 * The plan of the land in "Things that fly" (tekri.js), as sums only: how high the ground is, where the river, the sea, the fields, the woods, the town and
 * the airfield lie. The painter (tools/build/tekri-dharti.js) and the lesson read the same plan. x to the right, z towards the child's back, metres. Registers nothing.
 */
const TAU = Math.PI * 2, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
export const ramp = (a, b, x) => smooth((x - a) / (b - a));
export const DEEP = 17, REACH = 900, RAD = Math.PI / 180;
/** Things on the hill, and far ones. */
export const TREE = [10.2, -7.6], BENCH = [-3.3, -4.4], PAD = [24, -104], RUNWAY = { at: [-52, -98], yaw: 0.13, long: 96, wide: 7 }, TOWN = [-62, -142, 44];
const RIVER = [[-420, -235], [-250, -170], [-150, -106], [-92, -70], [-40, -64], [4, -69], [40, -82], [72, -100], [98, -122], [120, -150]];
const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); };
export const soft = (x, y, own = 1) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), g = (p, q) => some(p * 1.0 + q * 157.0, own); return mix(mix(g(i, j), g(i + 1, j), a), mix(g(i, j + 1), g(i + 1, j + 1), a), b); };
export const cloud = (x, y, own = 1) => 0.52 * soft(x, y, own) + 0.27 * soft(x * 2.1, y * 2.1, own + 1) + 0.14 * soft(x * 4.3, y * 4.3, own + 2) + 0.07 * soft(x * 8.7, y * 8.7, own + 3);
/** How far a place is from the middle of the river. */
export function river(x, z) { let d = 1e9; for (let i = 0; i < RIVER.length - 1; i += 1) { const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1], ux = bx - ax, uz = bz - az, k = clamp01(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)); d = Math.min(d, Math.hypot(x - ax - ux * k, z - az - uz * k)); } return d + 5 * (cloud(x * 0.03, z * 0.03, 5) - 0.5); }
export const wideAt = (x) => mix(3.6, 8, ramp(-80, 110, x));
/** The sea: more than nothing in it, metres from the shore. */
export function sea(x, z) { const far = -z, a = far - 116 - 9 * Math.sin(x * 0.045) - 6 * Math.sin(x * 0.11 + 1), b = x + 6 + (far - 116) * 0.10 + 5 * Math.sin(far * 0.06), c = far * 1.7 - x + 30; return Math.min(a, b, c) + 6 * (cloud(x * 0.05, z * 0.05, 9) - 0.5); }
/** More than nothing where there is water: metres in from the bank. */
export const water = (x, z) => Math.max(sea(x, z), wideAt(x) - river(x, z));
export function high(x, z) {
  const r2 = x * x + z * z, r = Math.sqrt(r2), back = ramp(-0.35, 0.9, z / (r + 0.01)), k = mix(0.024, 0.006, back) + 0.004 * Math.sin(Math.atan2(x, -z) * 3 + 1), y = -DEEP * (r2 / (r2 + DEEP / k)), wavy = ramp(3, 16, r) * (1 - 0.6 * ramp(60, 130, r)); let h = y + wavy * 1.5 * (cloud(x * 0.06, z * 0.06, 3) - 0.5) + 0.05 * (cloud(x * 0.7, z * 0.7, 4) - 0.5);
  if (r > 45) { const wet = water(x, z), flat = ramp(-16, 2, wet), w = Math.hypot(x - RUNWAY.at[0], (z - RUNWAY.at[1]) * 2.4), even = Math.max(flat, 1 - ramp(58, 78, w), 1 - ramp(TOWN[2] * 0.9, TOWN[2] * 1.4, Math.hypot(x - TOWN[0], z - TOWN[1]))); h = mix(h, -DEEP + 0.4 - 0.4 * flat, even); h += (1 - even) * 9 * ramp(170, 330, r) * cloud(x * 0.012, z * 0.012, 6) * (1 - ramp(-40, 0, sea(x, z))); } return h;
}
/** Fields lie in crooked rows: which one is it, how near is its edge, along which way is it ploughed. */
export function field(x, z) { const b = soft(x * 0.008, z * 0.008, 21) * 1.6, c = Math.cos(b), s = Math.sin(b), u = (x * c - z * s) / 21 + 0.5 * soft(x * 0.02, z * 0.02, 22), v = (x * s + z * c) / 12 + 0.5 * soft(x * 0.02, z * 0.02, 23), i = Math.floor(u), j = Math.floor(v + (((i % 2) + 2) % 2) * 0.4), fu = u - i, fv = v + (((i % 2) + 2) % 2) * 0.4 - j; return { own: some(i * 1.0 + j * 91.0, 31), edge: Math.min(fu * 21, (1 - fu) * 21, fv * 12, (1 - fv) * 12), row: some(i + j * 91, 33) < 0.5 ? u * 21 : v * 12 }; }
/** How thick the wood is, 0 to 1. */
export function wood(x, z) { const r = Math.hypot(x, z), wet = water(x, z); return ramp(0.52, 0.62, cloud(x * 0.017, z * 0.017, 12) + 0.16 * ramp(20, 70, x - Math.abs(z) * 0.5) + 0.12 * ramp(0, 60, z) + 0.05 * ramp(200, 360, r)) * (1 - ramp(-7, -2, wet)) * ramp(24, 40, r) * (1 - onRunway(x, z, 16)) * ramp(TOWN[2] * 0.7, TOWN[2] * 1.15, Math.hypot(x - TOWN[0], z - TOWN[1])) * ramp(9, 16, Math.hypot(x - PAD[0], z - PAD[1])); }
/** In the runway's own space: along it and across it. */
export function runway(x, z) { const { at, yaw } = RUNWAY, c = Math.cos(yaw), s = Math.sin(yaw), a = x - at[0], b = z - at[1]; return [a * c - b * s, a * s + b * c]; }
export function onRunway(x, z, more = 0) { const [a, b] = runway(x, z); return Math.min(1 - ramp(RUNWAY.long / 2 + more - 0.4, RUNWAY.long / 2 + more + 0.4, Math.abs(a)), 1 - ramp(RUNWAY.wide / 2 + more - 0.3, RUNWAY.wide / 2 + more + 0.3, Math.abs(b))); }
/** Where a place lies on the painted picture: near the hill it is drawn larger. */
export const onMap = (x, z) => { const r = Math.hypot(x, z), k = 0.5 * Math.min(1, r / REACH) ** 0.5 / (r || 1); return [0.5 + x * k, 0.5 + z * k]; };
export const fromMap = (u, v) => { const a = (u - 0.5) * 2, b = (v - 0.5) * 2, q = Math.hypot(a, b), r = REACH * q * q; return q ? [(a / q) * r, (b / q) * r] : [0, 0]; };
export { some, TAU };
