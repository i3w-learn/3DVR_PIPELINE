/**
 * What the hill of "Jack and Jill" is measured by: how high the land is at any
 * place, where the path goes, where each stone step lies, where the brook runs;
 * and the numbers that everything out there shares (the clock, the wind, the
 * sun, the haze).
 *
 * THE LAND is one sum (`land`): a meadow, a round green hill with a flat top, the
 * edge where the meadow ends, and the valley far below. The path is cut into
 * the hill; its profile (`PATH.at`) is what feet go by.
 */
import { lumps } from './manghar-sky.js';

export const TAU = Math.PI * 2;
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** A number from 0 to 1 that is always the same for the same two. */
export const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
/** Two sets of numbers, `k` of the way from one to the other. */
export const blend = (a, b, k) => (typeof b === 'number' ? mix(a ?? b, b, k) : Array.isArray(b) ? b.map((v, i) => blend(a?.[i], v, k)) : Object.fromEntries(Object.keys(b).map((n) => [n, blend(a?.[n], b[n], k)])));
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const quiet = (mesh, takes = false, casts = false) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; return mesh; };

/** The meadow, how high the hill is over it, the floor of the valley. */
export const M = 0.36, HIGH = 1.7, TOP = M + HIGH, DEEP = -4.6;
/** The middle of the hill's flat top; the well, its tree, the hay at the foot, the little tree that is watered. */
export const HILL = { x: 0.9, z: -6.6, wide: 1.25, flat: 1.5, foot: 4.1 };
export const WELL = { x: 0.95, z: -6.35, inner: 0.52, outer: 0.76, rim: 0.56, water: 0.16 };
export const TREE = { x: 3.3, z: -7.75 }, HAY = { x: -2.55, z: -3.35 }, YOUNG = { x: 0.24, z: -3.8 };

const wave = lumps(7, 11), small = lumps(23, 31), wide = lumps(5, 5);
/** How far up the hill a place is, 0 at its foot to 1 on the top. */
export const upHill = (x, z) => { const r = Math.hypot((x - HILL.x) / HILL.wide, z - HILL.z), k = clamp01((HILL.foot + 0.5 * (wide(x / 23 + 0.3, z / 23 + 0.7) - 0.5) - r) / (HILL.foot - HILL.flat)); return mix(k, smooth(k), 0.62); };
/** The brook at the foot of the hill, from the right behind to our feet. */
export const BROOK = [[9.5, -8.2], [6.7, -5.7], [4.75, -4.0], [3.3, -3.02], [2.15, -2.5], [1.35, -1.95], [0.62, -1.25], [0.1, -0.3], [-0.35, 1.4], [-1.2, 4.5]];
const brook = new THREE.CatmullRomCurve3(BROOK.map(([x, z]) => V(x, 0, z))).getPoints(90);
/** How far a place is from a line of points, and how far along that is (0 to 1). */
function near(line, x, z) { let best = 1e9, at = 0; for (let i = 0; i < line.length - 1; i += 1) { const a = line[i], b = line[i + 1], dx = b.x - a.x, dz = b.z - a.z, k = clamp01(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)), d = (x - a.x - dx * k) ** 2 + (z - a.z - dz * k) ** 2; if (d < best) { best = d; at = (i + k) / (line.length - 1); } } return [Math.sqrt(best), at]; }
/** How wide the brook is, half; its water stands here. */
export const BANK = 0.27, WATER = M - 0.075;
export const toBrook = (x, z) => { const [d, k] = near(brook, x, z); return d / (1 + 0.35 * Math.sin(k * 31) * 0.6 + 0.2 * Math.sin(k * 67)); };

/** The land without the path: meadow, hill, the edge, the valley. */
function open(x, z) {
  const w = wave(x / 19 + 0.5, z / 19 + 0.5) - 0.5, s = small(x / 13 + 0.5, z / 13 + 0.5) - 0.5, up = upHill(x, z);
  // Where the meadow ends: near us on the left, far off on the right, close behind the hill.
  const left = -4.1 - x + 0.9 * w - 0.12 * (z + 3), back = -z - 6.8 + 1.2 * w, right = x - 9 + w, front = z - 9, q = Math.max(left, back, right, front), fall = smooth(q / 15) ** 0.9 * 0.9 + 0.1 * smooth(q / 3);
  const far = Math.hypot(x, z + 3), hump = wide(x / 90 + 0.5, z / 90 + 0.5) - 0.5, y = mix(M, DEEP, fall) + 1.6 * hump * smooth((far - 18) / 20) + 5.2 * smooth((far - 44) / 40);
  return y + HIGH * up + 0.075 * w * (1 - smooth(up * 4)) + 0.045 * s * smooth(q + 2) + up * (1 - up) * 0.34 * w + 0.03 * s;
}

/** The path: a trodden track from beside us to the hill's foot, slanting up to the right, round, and slanting up to the left on to the top. */
const TRACK = [[-2.9, 1.2], [-2.35, -0.4], [-1.85, -1.55], [-1.15, -2.42], [-0.05, -3.12], [1.2, -3.66], [1.95, -4.18], [1.5, -4.74], [0.5, -4.98], [-0.2, -5.42], [0.1, -5.95]];
const curve = new THREE.CatmullRomCurve3(TRACK.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), LONG = curve.getLength(); curve.arcLengthDivisions = 400; curve.updateArcLengths();
const track = curve.getSpacedPoints(120), tall = track.map((p) => open(p.x, p.z));
// Its profile goes evenly: a cart track does not follow every hump.
for (let n = 0; n < 30; n += 1) for (let i = 1; i < tall.length - 1; i += 1) tall[i] = 0.5 * tall[i] + 0.25 * (tall[i - 1] + tall[i + 1]);
const profile = (s) => { const k = clamp01(s / LONG) * (tall.length - 1), i = Math.min(tall.length - 2, Math.floor(k)); return mix(tall[i], tall[i + 1], k - i); };
/** Every stone step: where along the path (metres), how high its top, how it is turned. The path rises between them only a little. */
export const STEPS = (() => {
  const list = []; let last = -1; for (let s = 0; s < LONG; s += 0.01) { const y = profile(s), next = last < 0 ? M + 0.045 : last + 0.118; if (y >= next - 0.03 && y > M + 0.03 && y < TOP - 0.02) { last = y + 0.035; list.push({ s, y: last }); } }
  return list.map((o, i) => { const p = curve.getPointAt(o.s / LONG), t = curve.getTangentAt(o.s / LONG); return { ...o, x: p.x, z: p.z, turn: Math.atan2(t.x, t.z), wide: 0.62 + 0.14 * some(i, 1), deep: 0.3 + 0.07 * some(i, 2) }; });
})();
export const PATH = {
  long: LONG, wide: 0.36,
  /** The path `s` metres along: where, how high a foot stands there (on a stone, or on the earth), which way it goes. */
  at(s, side = 0) { const k = clamp01(s / LONG), p = curve.getPointAt(k), t = curve.getTangentAt(k), turn = Math.atan2(t.x, t.z), x = p.x + t.z * side, z = p.z - t.x * side; return { x, z, y: rise(x, z), turn }; },
};
/** How far a place is from the middle of the path, and how far along (metres). */
export const toPath = (x, z) => { const [d, k] = near(track, x, z); return [d, k * LONG]; };

/** How high the ground is: the land with the path cut in and the brook's bed. Without the stones. */
export function land(x, z) {
  let y = open(x, z);
  if (x > -4 && x < 3.4 && z > -7 && z < 2) { const [d, s] = toPath(x, z), k = 1 - smooth((d - 0.3) / 0.5); if (k > 0) y = mix(y, profile(s) - 0.012 * (1 - smooth(d / 0.3)), k); }
  if (z > -9 && x > -2 && x < 10) { const b = toBrook(x, z); if (b < 0.9) y -= 0.17 * smooth((0.62 - b) / 0.42); }
  const w = Math.hypot(x - WELL.x, z - WELL.z); if (w < 2.2) y = mix(TOP, y, smooth((w - 1.1) / 1.0)); // Level round the well.
  return y;
}
/** How high a foot stands: on a stone step where one is. */
export function rise(x, z) {
  let y = land(x, z);
  for (const o of STEPS) { const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz > 0.3) continue; const c = Math.cos(o.turn), s = Math.sin(o.turn), a = dx * c - dz * s, b = dx * s + dz * c; if (Math.abs(a) < o.wide / 2 && Math.abs(b) < o.deep / 2 + 0.02) y = Math.max(y, o.y); }
  return y;
}
/** Which way the ground leans. */
export function lean(x, z, e = 0.12) { return V(land(x - e, z) - land(x + e, z), 2 * e, land(x, z - e) - land(x, z + e)).normalize(); }

/** What everything out here shares. `sunTo`: where the sun stands; `air`: the colour of the haze as the screen shows it; `thick`: how thick it is. */
export const U = {
  beat: { value: 0 }, wind: { value: 0.35 }, sunTo: { value: V(-0.7, 0.5, 0.4) }, sunHue: { value: new THREE.Color(1, 0.9, 0.7) }, skyHue: { value: new THREE.Color(0.7, 0.8, 1) }, air: { value: new THREE.Color('#e8dcc4') }, blue: { value: new THREE.Color('#a9bfe0') }, thick: { value: 0.5 },
  dew: { value: 1 }, probe: { value: 0 }, low: { value: 0 },
};
/** Haze between us and what is far: `far` metres, seen in direction `d` (world): warmer towards the sun, bluer up and far away. */
export const HAZE = `uniform vec3 air; uniform vec3 blue; uniform float thick; uniform vec3 sunTo;
vec3 hazed(vec3 c, float far, float y) { float k = 1.0 - exp(-max(0.0, far - 12.0) * 0.0125 * (0.5 + thick) * exp(-max(0.0, y + 3.0) * 0.05)); vec3 a = mix(air, blue, clamp((far - 24.0) / 60.0, 0.0, 0.72)); return mix(c, a, clamp(k, 0.0, 0.93)); }`;
