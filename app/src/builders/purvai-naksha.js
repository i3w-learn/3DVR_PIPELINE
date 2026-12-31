/**
 * The plan of the headland in "Air around us" (purvai.js), as sums only: how high the ground is, where the bay begins, where path, cottage, jetty and
 * windmills stand. The painter (tools/build/purvai-zameen.js) and the lesson read the same plan. x to the right, z towards the child's back, metres.
 * Registers nothing.
 */
const TAU = Math.PI * 2, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
export const ramp = (a, b, x) => smooth((x - a) / (b - a));
export const SEA = -1.35, REACH = 900, RAD = Math.PI / 180;
export const COTTAGE = { at: [-11.6, -12.6], yaw: 0.66 }, JETTY = { from: [-1.5, -6.7], to: [-2.5, -12.6], wide: 1.15, top: SEA + 0.62 }, MILLS = [[62, -152], [128, -190], [186, -212]];
/** The pole of the wind sock: where it stands in its own scene and where, seen from farther along the headland, in all others; the line with the washing. */
export const POLES = { near: [-1.12, -2.42], far: [-14.0, -5.6], tall: 2.52 }, LINES = { a: [0.06, -2.28], b: [2.06, -2.26], high: 2.12 };
/** The water, as the line of its shore. */
const BAY = [[-3.6, -9.8], [-1.2, -7.9], [2.5, -7.5], [6.5, -7.2], [10.5, -5.4], [14, -1], [19, 8], [34, 28], [80, 70], [260, 190], [1400, 500], [1400, -1400], [500, -1400], [300, -520], [190, -270], [128, -186], [84, -146], [38, -122], [-4, -116], [-34, -104], [-52, -84], [-50, -62], [-34, -44], [-22, -29], [-13, -18.5]];
/** The paths: from behind the child to the cottage's door, and one down to the jetty. */
const PATHS = [[[6, 30], [3.5, 14], [0.8, 6], [-2.6, 1.8], [-5.2, -2.2], [-6.7, -6.2], [-7.7, -8.3]], [[-5.2, -2.6], [-3.8, -4.7], [-2.2, -5.9], [-1.5, -6.9]]];
export const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); };
export const soft = (x, y, own = 1) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), g = (p, q) => some(p + q * 157.0, own); return mix(mix(g(i, j), g(i + 1, j), a), mix(g(i, j + 1), g(i + 1, j + 1), a), b); };
export const cloud = (x, y, own = 1) => 0.52 * soft(x, y, own) + 0.27 * soft(x * 2.1, y * 2.1, own + 1) + 0.14 * soft(x * 4.3, y * 4.3, own + 2) + 0.07 * soft(x * 8.7, y * 8.7, own + 3);
const near = (x, z, [ax, az], [bx, bz]) => { const ux = bx - ax, uz = bz - az, k = clamp01(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)); return Math.hypot(x - ax - ux * k, z - az - uz * k); };
/** More than nothing where there is water: metres from the shore; less than nothing on land. */
export function wet(x, z) { let d = 1e9, inside = false; for (let i = 0, j = BAY.length - 1; i < BAY.length; j = i, i += 1) { const a = BAY[i], b = BAY[j]; d = Math.min(d, near(x, z, a, b)); if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside; } const r = Math.hypot(x, z), wavy = r < 40 ? 0.7 * (cloud(x * 0.35, z * 0.35, 9) - 0.5) : 9 * (cloud(x * 0.05, z * 0.05, 9) - 0.5); return (inside ? d : -d) + wavy; }
/** How far from the middle of a path. */
export function path(x, z) { let d = 1e9; for (const p of PATHS) for (let i = 0; i < p.length - 1; i += 1) d = Math.min(d, near(x, z, p[i], p[i + 1])); return d + 0.22 * (cloud(x * 0.8, z * 0.8, 15) - 0.5); }
export function high(x, z) {
  const w = wet(x, z), d = -w, r = Math.hypot(x, z); if (w > 0) return SEA - Math.min(3.5, 0.16 * w + 0.02);
  if (r > 58 && z < -20) return SEA + 0.9 * ramp(0, 5, d) + ramp(6, 60, d) * (5 + 13 * cloud(x * 0.014, z * 0.014, 6)); /* the shore over the bay */
  const k = clamp01(d / 4.7), slope = SEA * (1 - k) * (1 - 0.12 * Math.sin(Math.PI * k)), up = ramp(3, 40, z) * 4.2 + ramp(30, 160, r) * 7 * cloud(x * 0.015, z * 0.015, 7), wavy = ramp(3.2, 12, r) * k * 0.75 * (cloud(x * 0.11, z * 0.11, 3) - 0.42), house = ramp(6.5, 3.6, Math.hypot(x - COTTAGE.at[0], z - COTTAGE.at[1])); return mix(slope + k * (0.05 * (cloud(x * 0.7, z * 0.7, 4) - 0.5)) + k * up + wavy, 0.05, house);
}
/** How thick the wood is, 0 to 1. */
export function wood(x, z) { const r = Math.hypot(x, z), d = -wet(x, z); return ramp(0.55, 0.66, cloud(x * 0.03, z * 0.03, 12) + 0.18 * ramp(10, 60, z)) * ramp(4, 12, d) * ramp(15, 30, r) * ramp(2, 4, path(x, z)) * (z < -60 ? ramp(16, 26, Math.min(...MILLS.map(([a, b]) => Math.hypot(x - a, z - b)))) : 1); }
/** Where a place lies on the painted picture: near the child it is drawn larger. */
export const onMap = (x, z) => { const r = Math.hypot(x, z), k = (0.5 * Math.min(1, r / REACH) ** (1 / 3)) / (r || 1); return [0.5 + x * k, 0.5 + z * k]; };
export const fromMap = (u, v) => { const a = (u - 0.5) * 2, b = (v - 0.5) * 2, q = Math.hypot(a, b), r = REACH * q ** 3; return q ? [(a / q) * r, (b / q) * r] : [0, 0]; };
export { TAU };
