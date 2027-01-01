/**
 * THE WEATHER of "Sunny day and rainy day" (barkha.js): ONE number, and all light, cloud, wind and water follow from it.
 *
 *   0 sun · 1 the great cloud is before the sun · 1.5 wind, dark · 2 the first drops · 3 full rain · 3.5 it rains on, softer ·
 *   4 it thins, light breaks through · 5 the rainbow · 6 half in the sun, half in a thin shining rain
 *
 * It only ever goes on softly (a curve through the keys without a corner), so nothing can jump in brightness.
 *
 * `edge`: how far off the edge of the great cloud is, in metres (less than 0: it stands over us and beyond); `side`: which way it
 * stands, in degrees; `torn`: how wide its edge is; `gaps`: holes in it; `rainFrom`: where its rain begins; `far`, `near`: how much
 * the rain hides, far off and near by; `sun`, `sky`: strength of the sun's light and of the sky's; `face`: soft light from our side;
 * `gold`: how warm the sun is; `dark`: how dark the cloud is below; `haze`: how far one sees; `wind`; `spots`: marks of single drops
 * on dry earth; `wet`; `level`: how full the puddle is, 0 to 1; `rain`: how many drops; `big`: how large they are; `steam`; `bow`:
 * the rainbow; `roof`: how the water runs from the roof; `drip`: how it drips from leaves; `glint`; `heaps`: the small fair clouds.
 */
import { toward } from './barkha-path.js';
import { FEET, U, clamp01, mix, smooth } from './barkha-stuff.js';

const FIELDS = ['edge', 'side', 'torn', 'gaps', 'rainFrom', 'far', 'near', 'sun', 'sky', 'face', 'gold', 'dark', 'haze', 'wind', 'spots', 'wet', 'level', 'rain', 'big', 'steam', 'bow', 'roof', 'drip', 'glint', 'heaps'];
const KEYS = [
  /*        edge  side torn  gaps from   far     near    sun  sky   face  gold dark  haze  wind  spots wet  level rain big  steam bow  roof drip glint heaps */
  [0.0, [5900, 40, 1100, 0.0, 6500, 0.00075, 0.0000, 3.3, 1.00, 0.55, 0.35, 0.60, 9500, 0.22, 0.0, 0.0, 0.0, 0.0, 0.5, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0]],
  [0.5, [4700, 38, 1100, 0.0, 5400, 0.00075, 0.0000, 3.3, 0.98, 0.55, 0.30, 0.70, 9000, 0.42, 0.0, 0.0, 0.0, 0.0, 0.5, 0.0, 0.0, 0.0, 0.0, 0.0, 0.9]],
  [1.0, [2300, 34, 1300, 0.0, 3600, 0.00070, 0.0000, 3.3, 0.88, 0.56, 0.20, 0.90, 8000, 0.85, 0.0, 0.0, 0.0, 0.0, 0.6, 0.0, 0.0, 0.0, 0.0, 0.0, 0.35]],
  [1.5, [-3200, 32, 1300, 0.0, 1500, 0.00062, 0.0010, 3.1, 0.72, 0.60, 0.15, 1.00, 7000, 1.00, 0.02, 0.0, 0.0, 0.0, 0.9, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]],
  [2.0, [-8000, 28, 1300, 0.0, 420, 0.00085, 0.0030, 2.8, 0.68, 0.62, 0.15, 1.00, 6500, 0.75, 0.45, 0.10, 0.04, 0.10, 1.0, 0.0, 0.0, 0.0, 0.1, 0.0, 0.0]],
  [2.5, [-9500, 22, 1300, 0.0, 0, 0.00140, 0.0090, 2.4, 0.66, 0.62, 0.15, 1.00, 6000, 0.60, 1.00, 0.72, 0.38, 0.62, 0.9, 0.0, 0.0, 0.5, 0.6, 0.0, 0.0]],
  [3.0, [-9500, 16, 1300, 0.0, 0, 0.00190, 0.0140, 2.2, 0.70, 0.60, 0.15, 0.95, 6000, 0.50, 1.00, 1.00, 0.80, 1.00, 0.8, 0.0, 0.0, 1.0, 1.0, 0.0, 0.0]],
  [3.5, [-7000, 10, 1300, 0.10, 0, 0.00100, 0.0090, 2.3, 0.78, 0.58, 0.20, 0.85, 6500, 0.38, 1.00, 1.00, 1.00, 0.72, 0.6, 0.0, 0.0, 1.0, 1.0, 0.0, 0.0]],
  [4.0, [-3600, 5, 1500, 0.85, 0, 0.00036, 0.0045, 2.7, 0.86, 0.56, 0.60, 0.78, 8000, 0.28, 1.00, 1.00, 1.00, 0.34, 0.45, 0.5, 0.12, 0.7, 1.0, 0.5, 0.0]],
  [4.5, [-300, 4, 1300, 0.55, 900, 0.00040, 0.0014, 3.1, 0.92, 0.56, 0.85, 0.80, 9000, 0.24, 1.00, 0.97, 1.00, 0.12, 0.35, 0.9, 0.6, 0.4, 1.0, 0.9, 0.1]],
  [5.0, [1700, 4, 700, 0.0, 2600, 0.00070, 0.0004, 3.3, 0.95, 0.56, 0.95, 0.86, 9500, 0.22, 1.00, 0.92, 1.00, 0.05, 0.3, 1.0, 1.0, 0.2, 0.9, 1.0, 0.3]],
  [6.0, [2100, 12, 700, 0.0, 2600, 0.00060, 0.0008, 3.3, 0.96, 0.56, 1.00, 0.80, 9500, 0.25, 1.00, 0.90, 1.00, 0.26, 0.3, 0.8, 0.85, 0.2, 0.9, 1.0, 0.4]],
];
const COL = Object.fromEntries(FIELDS.map((f, i) => [f, i]));
/** Where the sun is seen (degrees to the side and up) and where its light comes from. While the cloud hides it, it goes round: after the rain it stands low behind the child, and what lies before the child is in its full light, with the rainbow over against it. */
const SUN = [[0, -13, 22, -58, 42], [1.4, -14, 21, -60, 41], [3.4, 181, 13, 210, 30], [6, 180, 13, 208, 28]];

export function weatherOf(at) {
  const h = Math.min(KEYS.at(-1)[0], Math.max(0, at)); let i = 0; while (i < KEYS.length - 2 && h >= KEYS[i + 1][0]) i += 1; const [a, p] = KEYS[i], [b, q] = KEYS[i + 1], w = b - a, k = clamp01((h - a) / w), k2 = k * k, k3 = k2 * k;
  const slope = (m, c) => { if (m <= 0 || m >= KEYS.length - 1) return 0; const u = (KEYS[m][1][c] - KEYS[m - 1][1][c]) / (KEYS[m][0] - KEYS[m - 1][0]), v = (KEYS[m + 1][1][c] - KEYS[m][1][c]) / (KEYS[m + 1][0] - KEYS[m][0]); return u * v <= 0 ? 0 : (2 * u * v) / (u + v); }, out = { at: h };
  for (const f of FIELDS) { const c = COL[f]; out[f] = (2 * k3 - 3 * k2 + 1) * p[c] + (k3 - 2 * k2 + k) * w * slope(i, c) + (3 * k2 - 2 * k3) * q[c] + (k3 - k2) * w * slope(i + 1, c); }
  let j = 0; while (j < SUN.length - 2 && h >= SUN[j + 1][0]) j += 1; const s = smooth((h - SUN[j][0]) / (SUN[j + 1][0] - SUN[j][0])), of = (c) => mix(SUN[j][c], SUN[j + 1][c], s); out.sunTo = toward(of(1), of(2)); out.lightTo = toward(of(3), of(4)); out.sunAz = of(1); out.sunEl = of(2);
  /* how much of the sun is seen just now, 0 to 1, for all that is lit by hand and not by the shader */ const [sx, sy, sz] = out.sunTo, r = FEET / Math.max(sy, 0.12), az = (out.side * Math.PI) / 180, d = sx * r * Math.sin(az) - sz * r * Math.cos(az) - out.edge; out.seen = 1 - smooth((d / out.torn * 0.5 + 0.1) / 0.44 + 0.2) * (1 - 0.55 * out.gaps); return out;
}

/** The colours of the weather, written for every shader. `extra`: how much the light swells just now. */
export function tell(M, clock, swell = 0) {
  const az = (M.side * Math.PI) / 180, set = (u, r, g, b, k = 1) => u.value.set(r * k, g * k, b * k), storm = smooth((3600 - M.edge) / 6000), after = smooth((M.at - 3.7) / 1.1);
  U.front.value.set(Math.sin(az), -Math.cos(az), M.edge, M.torn); U.drift.value.set(-clock * 0.0011, clock * 0.0019); U.gaps.value = M.gaps; U.rainFrom.value = M.rainFrom; U.rainFar.value = M.far; U.rainNear.value = M.near; U.haze.value = M.haze; U.beat.value = clock; U.wind.value = M.wind;
  U.sunTo.value.set(...M.sunTo); U.lightTo.value.set(...M.lightTo); set(U.sunHue, 1, mix(0.95, 0.86, M.gold), mix(0.86, 0.62, M.gold), M.sun * (1 + 0.10 * swell));
  set(U.airLow, mix(0.56, 0.62, after), mix(0.80, 0.80, after), mix(1.02, 0.92, after), mix(1, 0.80, storm)); set(U.airHigh, mix(0.060, 0.085, after), mix(0.235, 0.27, after), mix(0.62, 0.60, after), mix(1, 0.72, storm)); set(U.glow, 1.0, 0.86, 0.60, (0.85 + 0.25 * swell) * (0.25 + 0.75 * M.seen));
  /* light from the whole sky on far things; the underside of the cloud; the grey of the rain */ set(U.skyHue, mix(0.46, 0.50, storm), mix(0.60, 0.58, storm), mix(0.86, 0.68, storm), M.sky); { const k = M.sky * mix(0.72, 0.50, M.dark); set(U.under, mix(0.62, 0.70, after), mix(0.74, 0.74, after), mix(0.90, 0.82, after), k); set(U.rainHue, mix(0.70, 0.74, after), mix(0.79, 0.79, after), mix(0.90, 0.86, after), k * mix(1.02, 1.12, after)); }
  U.spots.value = M.spots; U.wet.value = M.wet; U.rain.value = M.rain; U.sunHere.value = M.seen;
}
