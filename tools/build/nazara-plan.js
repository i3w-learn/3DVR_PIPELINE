/**
 * The plan of the land one sees from the fort in "Land and water forms" (nazara.js): where the snow mountains, the hills, the plain with its river, the desert, the
 * lake, the sea, the island and the fort hill lie, as sums only. x to the right, z towards the child's back, y up, metres; the sea is at 0; the child looks from EYE.
 * Read by nazara-bhoomi.js (which lets rain and rivers cut it) and nazara-chitra.js (which photographs it).
 */
export const EYE = 160, X0 = -4400, Z0 = -5900, SIZE = 8800, RAD = Math.PI / 180;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = k < 0 ? 0 : k > 1 ? 1 : k; return c * c * (3 - 2 * c); }, ramp = (a, b, x) => smooth((x - a) / (b - a));
/* soft noise with a direction in each corner, about -1 to 1 */
const P = new Uint8Array(512), GX = new Float32Array(256), GY = new Float32Array(256); { let s = 20270101; const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i += 1) P[i] = p[i & 255]; for (let i = 0; i < 256; i += 1) { const a = r() * Math.PI * 2; GX[i] = Math.cos(a); GY[i] = Math.sin(a); } }
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10), X = i & 255, Y = j & 255, p0 = P[X] + Y, p1 = P[X + 1] + Y, g0 = P[p0 & 511], g1 = P[p1 & 511], g2 = P[(p0 + 1) & 511], g3 = P[(p1 + 1) & 511], n0 = GX[g0] * u + GY[g0] * v, n1 = GX[g1] * (u - 1) + GY[g1] * v, n2 = GX[g2] * u + GY[g2] * (v - 1), n3 = GX[g3] * (u - 1) + GY[g3] * (v - 1), t = n0 + (n1 - n0) * a; return 1.5 * (t + (n2 + (n3 - n2) * a - t) * b); }
export function fbm(x, y, turns = 5) { let s = 0, k = 0.5, w = 0; for (let i = 0; i < turns; i += 1) { s += k * noise(x, y); w += k; k *= 0.5; const t = x * 1.6 - y * 1.2; y = x * 1.2 + y * 1.6 + 7.3; x = t + 3.1; } return s / w; }
export const hash = (i, j, own = 0) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(own | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
/** The nearest place of a line of points: [how far, how far along (0 to 1), its third number there, which side (-1 left of its way, 1 right)]. */
const out = [0, 0, 0, 0];
export function near(line, x, z) { let d = 1e18, n = line.length - 1; for (let i = 0; i < n; i += 1) { const a = line[i], b = line[i + 1], ux = b[0] - a[0], uz = b[1] - a[1], k = clamp01(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz)), dx = x - a[0] - ux * k, dz = z - a[1] - uz * k, q = dx * dx + dz * dz; if (q < d) { d = q; out[1] = (i + k) / n; out[2] = (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * k; out[3] = ux * dz - uz * dx > 0 ? 1 : -1; } } out[0] = Math.sqrt(d); return out; }
/** A soft line through the points, `n` pieces between two. */
export function curve(P0, n = 10) { const o = []; for (let i = 0; i < P0.length - 1; i += 1) for (let q = 0; q < n; q += 1) { const t = q / n, a = P0[Math.max(0, i - 1)], b = P0[i], c = P0[i + 1], d = P0[Math.min(P0.length - 1, i + 2)]; o.push(b.map((_, e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3))); } o.push(P0.at(-1)); return o; }

/** The coast: the sea is on its left as one walks from far off to the child's back. */
export const COAST = curve([[-3300, -9000], [-2700, -5900], [-1950, -4500], [-1450, -3300], [-1100, -2350], [-860, -1700], [-700, -1250], [-600, -960], [-520, -720], [-430, -520], [-330, -330], [-290, -120], [-330, 180], [-450, 600], [-700, 1300], [-1200, 2900], [-1800, 6000]], 8);
/** The river: x, z and half its width, from the snow to the sea. */
export const RIVER = curve([[-60, -3700, 4], [-40, -3250, 9], [130, -2800, 13], [-40, -2350, 17], [150, -1980, 20], [-90, -1660, 23], [130, -1360, 26], [-70, -1110, 28], [70, -920, 29], [-190, -800, 31], [-150, -620, 33], [-330, -545, 37], [-420, -640, 44], [-560, -700, 62], [-760, -720, 110]], 8);
export const LAKE = { at: [150, -478], r: [158, 112] }, ISLAND = { at: [-690, -372], r: 128 };
/** Metres from the coast, more than nothing at sea; bays and small points along it. */
export function sea(x, z) { const n = near(COAST, x, z), s = n[3] > 0 ? n[0] : -n[0]; return s + 26 * noise(x * 0.0075, z * 0.0075) + 9 * noise(x * 0.026 + 5, z * 0.026) + 3 * noise(x * 0.08, z * 0.08 + 9); }
/** 1 in the middle of the lake, 0 on its shore, less outside. */
export function lake(x, z) { const dx = x - LAKE.at[0], dz = z - LAKE.at[1], a = Math.atan2(dz, dx), r = Math.hypot(dx / LAKE.r[0], dz / LAKE.r[1]) / (1 + 0.13 * Math.sin(a * 2 + 0.6) + 0.09 * Math.sin(a * 3 + 2) + 0.04 * Math.sin(a * 7)); return 1 - r + 0.05 * noise(x * 0.03, z * 0.03); }
export function island(x, z) { const dx = x - ISLAND.at[0], dz = z - ISLAND.at[1], a = Math.atan2(dz, dx); return 1 - Math.hypot(dx, dz * 1.12) / (ISLAND.r * (1 + 0.13 * Math.sin(a * 2 + 2) + 0.1 * Math.sin(a * 3 + 0.4) + 0.05 * Math.sin(a * 8))) + 0.05 * noise(x * 0.035, z * 0.035); }
/** How much of desert there is, 0 to 1: to the far right. */
export function desert(x, z) { const a = Math.atan2(x, -z) / RAD + 5 * noise(x * 0.0021, z * 0.0021) + 2 * noise(x * 0.009, z * 0.009), r = Math.hypot(x, z); return ramp(62, 72, a) * (1 - ramp(128, 142, a)) * ramp(290, 430, r + 40 * noise(x * 0.01, z * 0.01 + 3)); }
/* the lines on which the mountains stand: x, z, how high */
const SNOW = curve([[-1750, -5200, 420], [-1250, -4700, 760], [-820, -4450, 1010], [-470, -4120, 1330], [-150, -4000, 1560], [130, -4180, 1240], [480, -4050, 1420], [900, -4380, 1120], [1350, -4300, 1230], [1950, -4600, 930], [2700, -4500, 800], [3700, -4700, 640]], 6), SPURS = [curve([[-150, -4000, 1450], [-260, -3650, 900], [-330, -3300, 520], [-420, -3000, 260]], 5), curve([[480, -4050, 1350], [420, -3650, 860], [560, -3250, 480], [640, -2900, 250]], 5), curve([[-820, -4450, 950], [-900, -4000, 620], [-900, -3500, 330]], 5), curve([[1350, -4300, 1150], [1250, -3750, 720], [1400, -3200, 380], [1350, -2700, 220]], 5)];
const HILLS = [curve([[430, -800, 150], [640, -900, 265], [900, -980, 345], [1230, -1180, 370], [1650, -1300, 330], [2200, -1500, 260]], 6), curve([[560, -560, 120], [820, -640, 235], [1120, -720, 290], [1500, -800, 230], [1950, -820, 150]], 6), curve([[620, -1350, 160], [980, -1600, 300], [1500, -1850, 340], [2300, -2000, 300], [3300, -2300, 250]], 6), curve([[-560, -2350, 130], [-330, -2650, 220], [150, -3050, 260]], 5)], BACK = [curve([[-150, 900, 90], [250, 820, 170], [700, 700, 190], [1300, 900, 160]], 6), curve([[-300, 1700, 190], [400, 1600, 300], [1400, 1700, 260]], 6)];
/** What the ground wants to be before rain and rivers have worked on it; and how fast it rises. */
export function wish(x, z) { let h = 0; for (const [set, w, p] of [[[SNOW], 0.60, 1.0], [SPURS, 0.72, 1.05], [HILLS, 1.12, 1.35], [BACK, 1.4, 1.35]]) for (const L of set) { const n = near(L, x, z), t = n[2] * (set === HILLS ? 0.84 : 1); h = Math.max(h, t * Math.max(0, 1 - (n[0] * w) / (t + 40)) ** p); } return h; }
/** The hill the fort stands on. */
export function fort(x, z) { const r = Math.hypot(x, z) * (1 + 0.12 * noise(x * 0.012 + 9, z * 0.012)); return (EYE - 3) * (1 - ramp(26, 300, r)) ** 1.25; }
/** How high the water of the river stands, from its spring to the sea. */
export const riverHigh = (k) => 430 * Math.max(0, 1 - k / 0.42) ** 2.0 + 34 * Math.max(0, 1 - k) ** 1.4;
/** Nine round pieces of this land, one for each form: middle, how wide (metres from the middle), how much higher than true; `wide`: how much wider the river is drawn. */
export const FORMS = {
  mountain: { at: [-430, -3300], r: 800, up: 0.85 }, hill: { at: [930, -960], r: 470, up: 1.15 }, plain: { at: [-140, -430], r: 130, up: 1.3 }, desert: { at: [900, 60], r: 330, up: 1.15 },
  river: { at: [-190, -2080], r: 1880, up: 0.95, wide: 3.4 }, lake: { at: [150, -478], r: 232, up: 1.5 }, sea: { at: [-460, 60], r: 230, up: 1.2 }, island: { at: [-690, -372], r: 215, up: 1.25 }, ocean: { at: [-3500, -1500], r: 500, up: 1 },
};
/** From a square (each side -1 to 1) to the round piece, evenly. */
export function round(a, b) { if (a === 0 && b === 0) return [0, 0]; const [r, p] = Math.abs(a) > Math.abs(b) ? [a, (Math.PI / 4) * (b / a)] : [b, Math.PI / 2 - (Math.PI / 4) * (a / b)]; return [r * Math.cos(p), r * Math.sin(p)]; }
