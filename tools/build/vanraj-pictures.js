// The fur of "The Lion and the Mouse" (app/src/builders/vanraj*.js), painted hair by hair. Every hair is one stroke, dark at its
// root and light at its tip, in the colour the animal has at that place and lying the way his fur lies there.
//   app/assets/textures/vanraj_face.webp   the lion's face as rings round his nose (the net of vanraj-form.js); the lower right corner is free
//   app/assets/textures/vanraj_fur.webp    short fur that lies downward and repeats on every side: only light and dark, coloured by what wears it
//   app/assets/textures/vanraj_mane.webp   four locks of long hair, root above, tip below: light and dark, and what is hair (alpha)
//   app/assets/textures/vanraj_sheet.webp  what grows, painted leaf by leaf: two sprays of the banyan (above), two dry leaves of the teak (below left)
//   app/assets/textures/vanraj_far.webp    what lies far behind the clearing, a little out of focus: hills in the haze of a hot afternoon, the edge of the
//                                          dry forest, the golden plain, a small water hole. It covers the half round before the child (180 degrees across,
//                                          from -40 to +70 up); behind the child it is seen again, turned round
//   node tools/build/vanraj-pictures.js [face|fur|mane|sheet|far]
// The leaves of the far trees are the photographed branch ends of the mango tree (mangotree_leaves.webp); nothing else is taken from anybody else's picture.
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { HEAD, JAW, TAU, clamp01, furColour, hairLong, headShape, jawColour, jawShape, mix, ramp, sculpt, smooth } from '../../app/src/builders/vanraj-form.js';
import { seeded } from '../../app/src/builders/random.js';

const OUT = 'app/assets/textures/', only = process.argv[2];
/** A sheet of numbers with colour and cover; `hair` draws one stroke on it. */
class Sheet {
  constructor(W, H, wrap = false) { Object.assign(this, { W, H, wrap, c: new Float32Array(W * H * 4) }); }
  /** `path`: places [x, y] (in points), `wide(k)` half its width, `paint(k)` its colour [r, g, b], `much` how solid. */
  hair(path, wide, paint, much = 1) {
    const { W, H, c, wrap } = this; let long = 0; for (let i = 1; i < path.length; i += 1) long += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); const steps = Math.max(2, Math.ceil(long / 0.7));
    for (let s = 0; s <= steps; s += 1) {
      const k = s / steps, q = k * (path.length - 1), i = Math.min(path.length - 2, Math.floor(q)), x = mix(path[i][0], path[i + 1][0], q - i), y = mix(path[i][1], path[i + 1][1], q - i), r = wide(k), hue = paint(k), a = Math.ceil(r + 1);
      for (let v = Math.floor(y) - a; v <= y + a; v += 1) for (let u = Math.floor(x) - a; u <= x + a; u += 1) {
        const cover = clamp01(r + 0.5 - Math.hypot(u - x, v - y)) * much; if (cover <= 0) continue; let U = u, V = v; if (wrap) { U = ((u % W) + W) % W; V = ((v % H) + H) % H; } else if (u < 0 || v < 0 || u >= W || v >= H) continue; const at = (V * W + U) * 4;
        for (let n = 0; n < 3; n += 1) c[at + n] = mix(c[at + n], hue[n], cover); c[at + 3] += (1 - c[at + 3]) * cover;
      }
    }
  }
  async save(name, { alpha = false, quality = 88 } = {}) {
    const { W, H, c } = this, n = alpha ? 4 : 3, out = Buffer.alloc(W * H * n); for (let i = 0; i < W * H; i += 1) for (let q = 0; q < n; q += 1) out[i * n + q] = Math.round(clamp01(c[i * 4 + q]) * 255);
    const file = `${OUT}${name}`; await sharp(out, { raw: { width: W, height: H, channels: n } }).webp({ quality, alphaQuality: 92, smartSubsample: true, effort: 5 }).toFile(file); console.log(file, W, H, `${Math.round((await fs.stat(file)).size / 1024)} KB`);
  }
}
/** Soft clouds of light and dark. */
const cloud = (x, y, own = 0) => 0.5 + 0.25 * (Math.sin(x * 1.7 + 1.3 * Math.sin(y * 1.1 + own)) + Math.sin(y * 2.3 + 1.1 * Math.sin(x * 1.9 + own * 2)));

/** Fur on a net of `sculpt`: rings round (cx, cy), `R` points wide. */
function onNet(sheet, net, how, { cx, cy, R, colour, long, many, random, lift = 1, lies = null }) {
  const { P, N, rows, cols } = net, turn = []; for (let i = 0; i <= 400; i += 1) turn.push(how.spread(i / 400));
  const back = (q) => { let a = 0, b = 400; while (b - a > 1) { const m = (a + b) >> 1; if (turn[m] < q) a = m; else b = m; } return (a + clamp01((q - turn[a]) / Math.max(1e-6, turn[b] - turn[a]))) / 400; };
  /** What lies at `q` (0 the middle, 1 the rim) and angle `f`. */
  const look = (q, f) => { const t = back(q) * rows, i = Math.min(rows - 1, Math.floor(t)), g = ((((f + Math.PI / 2) / TAU) % 1) + 1) % 1 * cols, j = Math.min(cols - 1, Math.floor(g)), u = t - i, v = g - j, at = (I, J) => (I * (cols + 1) + J) * 3, w = [[at(i, j), (1 - u) * (1 - v)], [at(i, j + 1), (1 - u) * v], [at(i + 1, j), u * (1 - v)], [at(i + 1, j + 1), u * v]], get = (L) => [0, 1, 2].map((k) => w.reduce((s, [a, m]) => s + L[a + k] * m, 0)); return { p: get(P), n: get(N) }; };
  for (let y = Math.floor(cy - R); y < cy + R; y += 1) for (let x = Math.floor(cx - R); x < cx + R; x += 1) { if (x < 0 || y < 0 || x >= sheet.W || y >= sheet.H) continue; const a = (x + 0.5 - cx) / R, b = (cy - y - 0.5) / R, q = Math.hypot(a, b); if (q > 1.02) continue; const { p, n } = look(Math.min(q, 0.98), Math.atan2(b, a)), c = colour(p, n), at = (y * sheet.W + x) * 4; for (let k = 0; k < 3; k += 1) sheet.c[at + k] = c[k] * 0.8; sheet.c[at + 3] = 1; }
  const roots = Array.from({ length: many }, () => ({ q: Math.sqrt(random()) * 0.985, f: random() * TAU, r: random() })).sort((a, b) => b.q - a.q);
  for (const { q, f, r } of roots) {
    const { p, n } = look(q, f), c = colour(p, n), e = 0.012, far = look(Math.min(0.985, q + e), f).p, scale = Math.hypot(far[0] - p[0], far[1] - p[1], far[2] - p[2]) / e, l = (long(p) * (0.65 + 0.7 * r)) / Math.max(0.25, scale), tone = (0.8 + 0.42 * random()) * (0.86 + 0.28 * cloud(p[0] * 9, p[1] * 9 + p[2] * 5)), warm = 0.05 * (random() - 0.5);
    // Away from the nose; on the cheeks it falls a little, and neighbours lie together in small locks.
    const lock = 0.5 * (cloud(p[0] * 14 + 3, p[1] * 14, 2) - 0.5) + 0.42 * (random() - 0.5), fall = -0.3 * Math.cos(f) * ramp(0.25, 0.7, q), a = (lies ? lies(f) : f) + lock + fall, bend = 0.35 * (random() - 0.5), x0 = cx + q * R * Math.cos(f), y0 = cy - q * R * Math.sin(f), path = [0, 0.33, 0.66, 1].map((k) => [x0 + l * R * k * Math.cos(a + bend * k), y0 - l * R * k * Math.sin(a + bend * k)]);
    const w = mix(0.75, 1.15, random()) * lift; sheet.hair(path, (k) => w * (1 - 0.75 * k), (k) => { const b = tone * mix(0.66, 1.16, k ** 0.8); return [c[0] * b * (1 + warm), c[1] * b, c[2] * b * (1 - warm)]; }, 0.8);
  }
}

if (!only || only === 'face') {
  const random = seeded(71), W = 1536, sheet = new Sheet(W, W), t0 = Date.now();
  onNet(sheet, sculpt({ shape: headShape, ...HEAD }), HEAD, { cx: W / 2, cy: W / 2, R: W / 2, colour: furColour, long: hairLong, many: 210000, random });
  // The jaw is small; it has its own round in the free corner below.
  onNet(sheet, sculpt({ shape: jawShape, ...JAW, rows: 24, cols: 40 }), JAW, { cx: W * 0.925, cy: W * 0.925, R: W * 0.072, colour: jawColour, long: () => 0.1, many: 9000, random, lift: 0.8, lies: (f) => Math.atan2(-1 + 0.25 * Math.sin(f), 0.5 * Math.cos(f)) });
  console.log(`face: ${((Date.now() - t0) / 1000).toFixed(1)} s`); await sheet.save('vanraj_face.webp');
}
if (!only || only === 'fur') {
  const random = seeded(23), S = 512, sheet = new Sheet(S, S, true); for (let i = 0; i < S * S; i += 1) sheet.c.set([0.36, 0.36, 0.36, 1], i * 4);
  for (let round = 0; round < 3; round += 1) for (let i = 0; i < 9000; i += 1) {
    const x = random() * S, y = (1 - i / 9000) * S, l = 26 + 26 * random(), lock = 0.7 * (cloud((x / S) * TAU * 2, (y / S) * TAU * 1, 0) - 0.5) + 0.3 * (random() - 0.5), tone = 0.72 + 0.3 * random() + 0.14 * (cloud((x / S) * TAU * 3, (y / S) * TAU * 2, 1) - 0.5), bend = 0.5 * (random() - 0.5), path = [0, 0.33, 0.66, 1].map((k) => [x + l * k * Math.sin(lock + bend * k), y + l * k * Math.cos(lock + bend * k)]), w = 0.8 + 0.6 * random();
    sheet.hair(path, (k) => w * (1 - 0.7 * k), (k) => { const v = tone * mix(0.5, 1.02, k ** 0.7); return [v, v, v]; }, 0.75);
  }
  await sheet.save('vanraj_fur.webp', { quality: 84 });
}
if (!only || only === 'mane') {
  const random = seeded(9), W = 1024, H = 1024, sheet = new Sheet(W, H), one = W / 4;
  for (let n = 0; n < 4; n += 1) {
    // A lock is a dozen thin strands that lie together at the root and part toward the tip, each ending where it likes; and some hairs that go their own way.
    const cx = (n + 0.5) * one, many = 11 + n, parts = Array.from({ length: many }, (_, i) => { const u = i / (many - 1) - 0.5; return { x: u * 0.8, tip: u * mix(0.5, 1.0, random()) + (random() - 0.5) * 0.22, l: mix(1, 0.62, Math.abs(u) * 2) * (0.78 + 0.22 * random()), a: random() * TAU, z: random(), tone: 0.8 + 0.4 * random(), split: 0.3 + 0.35 * random() }; });
    parts[Math.floor(many / 2)].l = 0.99; const hairs = Array.from({ length: 1900 }, () => { const g = parts[Math.floor(random() * many)], u = (random() + random() + random()) / 1.5 - 1; return { g, u, z: g.z * 0.75 + 0.25 * random(), stray: random() < 0.05 }; }).sort((a, b) => a.z - b.z);
    for (const { g, u, z, stray } of hairs) {
      const own = random(), l = stray ? 0.5 + 0.48 * random() : g.l * (0.72 + 0.28 * (1 - Math.abs(u)) * (0.6 + 0.4 * own)), round = Math.sqrt(Math.max(0, 1 - u * u)), tone = mix(0.34, 0.92, z) * g.tone * mix(0.62, 1.05, round) * (0.9 + 0.2 * own), path = [], off = stray ? (random() - 0.5) * 0.5 : 0;
      for (let s = 0; s <= 12; s += 1) { const k = s / 12, wave = 0.035 * Math.sin(g.a + k * 5.2) + 0.012 * Math.sin(own * 9 + k * 10), pinch = mix(0.13, 0.008, smooth((k - g.split * 0.5) / (1 - g.split * 0.5))), x = mix(g.x * 0.92, g.tip * 0.8, smooth(k)) + u * pinch + wave * k + off * k * k; path.push([cx + x * one * 0.86, k * l * (H - 6) - 3]); }
      sheet.hair(path, (k) => mix(1.35, 0.5, k), (k) => { const v = tone * mix(0.6, 1.1, smooth(k * 1.5)) * (0.94 + 0.08 * Math.sin(k * 11 + g.a)); return [v, v, v]; }, stray ? 0.7 : 0.92);
    }
  }
  // Under what is no hair lies the colour of the hair beside it, so that small copies have no dark rim.
  const { c } = sheet; for (let i = 0; i < W * H; i += 1) if (c[i * 4 + 3] > 0.02) { const a = c[i * 4 + 3]; for (let q = 0; q < 3; q += 1) c[i * 4 + q] = Math.min(1, c[i * 4 + q] / a); } else c.fill(0.6, i * 4, i * 4 + 3);
  await sheet.save('vanraj_mane.webp', { alpha: true, quality: 82 });
}

/* ------------------------------------------------------------ what grows -- */

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), blend = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
/** One leaf: its stalk at (x, y), its tip `long` points further in the direction `a`; `ratio`: how broad; `look(s, w, side)` gives its colour at `s` (0 stalk, 1 tip) and `w` (0 the rib, 1 the edge). */
function leaf(sheet, x, y, long, a, ratio, look, { bend = 0, shape = (s) => Math.sin(Math.PI * s ** 0.82) ** 0.72 } = {}) {
  const { W, H, c } = sheet, half = long * ratio * 0.5, ca = Math.cos(a), sa = Math.sin(a), far = long + half; for (let v = Math.max(0, Math.floor(y - far)); v <= Math.min(H - 1, y + far); v += 1) for (let u = Math.max(0, Math.floor(x - far)); u <= Math.min(W - 1, x + far); u += 1) {
    const dx = u - x, dy = v - y, s = (dx * ca + dy * sa) / long; if (s < 0 || s > 1) continue; const w = (-dx * sa + dy * ca) - bend * long * s * s, h = half * shape(s), k = clamp01(h - Math.abs(w) + 0.5); if (k <= 0) continue; const col = look(s, Math.abs(w) / Math.max(1, h), w < 0 ? -1 : 1, Math.abs(w)), at = (v * W + u) * 4; for (let q = 0; q < 3; q += 1) c[at + q] = mix(c[at + q], col[q], k); c[at + 3] = Math.max(c[at + 3], k);
  }
}
/** Side veins that run forward from the rib. */
const veins = (s, w, many, lean) => { const q = (s - w * lean) * many, f = Math.abs(q - Math.round(q)); return Math.exp(-((f / 0.09) ** 2)) * (1 - w * 0.6); };
function banyan(sheet, cx, cy, R, random) {
  const DEEP = hex('#2f5524'), GREEN = hex('#5d8d36'), YOUNG = hex('#a3bf55'), RIB = hex('#d9dc92'), list = []; for (let i = 0; i < 26; i += 1) { const a = (i / 26) * TAU * 2.6 + random() * 0.5, q = R * (-0.12 + 0.6 * Math.sqrt(i / 26)); list.push({ a, x: cx + Math.cos(a) * q, y: cy + Math.sin(a) * q * 0.9, l: R * (0.42 + 0.16 * random()), own: random(), q: i / 26 }); } list.sort((a, b) => b.q - a.q);
  for (const { a, x, y, l, own, q } of list) { const base = blend(blend(DEEP, GREEN, 0.25 + 0.9 * own), YOUNG, own > 0.8 ? 0.7 : 0.12), dark = mix(1.06, 0.66, q * 0.6 + 0.4 * random()); leaf(sheet, x + 5, y + 9, l, a + 0.03, 0.6, () => [0.09, 0.15, 0.06]); leaf(sheet, x, y, l, a, 0.6, (s, w, side, px) => { const vein = veins(s, w, 7.5, 0.24), rib = Math.exp(-((px / (3.4 * (1.15 - s))) ** 2)); let c = blend(base, DEEP, 0.3 * (side > 0 ? 1 : 0) + 0.35 * w ** 3); c = blend(c, [0.86, 0.93, 0.74], 0.24 * Math.exp(-(((w - 0.45) / 0.26) ** 2)) * (side < 0 ? 1 : 0.25) * Math.sin(Math.PI * s)); c = blend(c, RIB, 0.42 * vein + 0.85 * rib); return c.map((v) => v * dark); }, { bend: 0.12 * (own - 0.5) }); }
}
if (!only || only === 'sheet') {
  const lot = seeded(45), cells = Float32Array.from({ length: 64 * 64 }, () => lot()), speck = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), g = (u, v) => cells[(v & 63) * 64 + (u & 63)]; return mix(mix(g(i, j), g(i + 1, j), a), mix(g(i, j + 1), g(i + 1, j + 1), a), b); };
  const random = seeded(44), S = 2048, sheet = new Sheet(S, S), q = S / 4; banyan(sheet, q, q, q * 0.98, random); banyan(sheet, q * 3, q, q * 0.98, random);
  for (const [n, [hueA, hueB]] of [['#a9713a', '#6b4020'], ['#c08a48', '#7d4d26']].entries()) { const A = hex(hueA), B = hex(hueB), RIB = hex('#e2b878'), x = q * (0.5 + n), y = q * 3.94; leaf(sheet, x, y, q * 1.84, -Math.PI / 2, 0.5, (s, w, side, px) => { const vein = veins(s, w, 10.5, 0.3), rib = Math.exp(-((px / (7 * (1.15 - s))) ** 2)), blot = clamp01(speck(s * 9 + n * 5, w * side * 2.6 + 7) * 0.65 + speck(s * 31, w * side * 9 + 40) * 0.45), curl = Math.exp(-(((w - 0.98) / 0.16) ** 2)); let c = blend(A, B, 0.55 * blot + 0.45 * w * (side > 0 ? 1 : 0.5)); c = blend(c, [0.2, 0.11, 0.05], 0.5 * curl + 0.5 * ramp(0.62, 0.82, blot)); c = blend(c, RIB, 0.5 * vein + 0.85 * rib); return c.map((v) => v * (0.9 + 0.22 * (0.5 - Math.abs(((s - w * 0.3) * 10.5) % 1 - 0.5)))); }, { bend: n ? -0.05 : 0.06, shape: (s) => Math.sin(Math.PI * s ** 0.74) ** 0.7 * (1 + 0.035 * Math.sin(s * 47) + 0.03 * Math.sin(s * 23 + 1)) }); }
  const { c } = sheet, out = Buffer.alloc(S * S * 4); /* what is no leaf has the colour of leaves, so that small copies have no dark rim */ for (let i = 0; i < S * S; i += 1) { const a = c[i * 4 + 3], low = i > (S * S) / 2, f = low ? [0.5, 0.32, 0.17] : [0.26, 0.4, 0.16]; for (let k = 0; k < 3; k += 1) out[i * 4 + k] = Math.round(255 * clamp01(mix(f[k], c[i * 4 + k], Math.min(1, a * 1.2)))); out[i * 4 + 3] = Math.round(255 * clamp01(a)); }
  await sharp(out, { raw: { width: S, height: S, channels: 4 } }).resize(1024, 1024, { kernel: 'lanczos3' }).webp({ quality: 84, alphaQuality: 90, effort: 5 }).toFile(`${OUT}vanraj_sheet.webp`); console.log('vanraj_sheet.webp', Math.round((await fs.stat(`${OUT}vanraj_sheet.webp`)).size / 1024), 'KB');
}

/* ---------------------------------------------------------- the far view -- */

if (!only || only === 'far') {
  const random = seeded(77), W = 2048, H = 1024, LOW = -40, HIGH = 70, DEG = W / 180, px = (a) => (a + 90) * DEG, py = (e) => ((HIGH - e) / (HIGH - LOW)) * H, out = new Float32Array(W * H * 3), lin = (h) => hex(h).map((v) => v ** 2.2);
  const grid = Float32Array.from({ length: 256 * 256 }, () => random()), noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), g = (u, v) => grid[((v & 255) << 8) | (u & 255)]; return mix(mix(g(i, j), g(i + 1, j), a), mix(g(i, j + 1), g(i + 1, j + 1), a), b); }, rough = (x, y) => 0.5 * noise(x, y) + 0.3 * noise(x * 2.1 + 7, y * 2.1) + 0.2 * noise(x * 4.3, y * 4.3 + 3);
  // The sky of a hot day: white with haze low down, a thin blue above; the light comes from the left.
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const e = HIGH - (y / H) * (HIGH - LOW), a = x / DEG - 90; let c = blend(lin('#f6e3b4'), lin('#dfe3cf'), (e - 3) / 17); c = blend(c, lin('#a8cbd8'), (e - 16) / 40); c = blend(c, lin('#ffeec2'), 0.5 * Math.exp(-(((a + 62) / 42) ** 2) - ((e - 30) / 34) ** 2)); const thin = ramp(0.52, 0.8, rough(a * 0.055 + 4, e * 0.17)) * ramp(6, 18, e) * ramp(60, 36, e); c = blend(c, lin('#fff7e6'), 0.42 * thin); out.set(c, (y * W + x) * 3); }
  // Three ranges of hills, each paler than the one before it, with woods on them.
  for (const [n, [base, high, wide, near, dark, haze]] of [[7.6, 5.4, 0.052, '#a9b08e', '#8f9a86', 0.66], [4.6, 4.6, 0.083, '#a7a56a', '#7f8658', 0.42], [2.2, 3.2, 0.13, '#a8984f', '#6f713c', 0.22]].entries()) for (let x = 0; x < W; x += 1) { const a = x / DEG - 90, top = base + high * (rough(a * wide + 11 * n, 3 + n) - 0.42) * 1.6 + 0.35 * noise(a * 2.6, n) + 0.22 * noise(a * 7.5, n + 5); for (let y = Math.floor(py(top)); y < py(-2); y += 1) { const e = HIGH - (y / H) * (HIGH - LOW), k = (top - e) / 6, wood = rough(a * 1.6 + n * 9, e * 3.2), slope = rough(a * 0.22 + n * 3 + 0.12 * e, e * 0.25), at = (y * W + x) * 3, c = blend(blend(blend(lin(near), lin(dark), 0.9 * wood + 0.7 * (slope - 0.4)), lin('#e9cd8c'), 0.3 * ramp(0.5, 0.8, slope)), lin('#f2e0b2'), haze + 0.3 * k), edge = clamp01((y - py(top)) / 2); for (let q = 0; q < 3; q += 1) out[at + q] = mix(out[at + q], c[q], edge); } }
  // The plain: dry grass, gold where the sun lies on it, in long soft bands; and the water hole with its damp edge.
  const POND = { a: -31, e: -4.4, w: 8.4, h: 1.25 }; for (let y = Math.floor(py(-0.6)); y < H; y += 1) { const e = HIGH - (y / H) * (HIGH - LOW); for (let x = 0; x < W; x += 1) { const a = x / DEG - 90, far = 1 / Math.max(0.02, Math.tan((-e * Math.PI) / 180 + 0.012)), band = rough(a * 0.05 * Math.min(far, 14) ** 0.5 + 3, far * 0.55), fine = rough(a * 1.9, e * 6), k = ramp(-0.6, -1.3, e); let c = blend(lin('#e8cd8a'), lin('#c79f56'), band * 1.1); c = blend(c, lin('#a07a3c'), 0.5 * ramp(0.52, 0.8, fine)); c = blend(c, lin('#8e8a44'), 0.4 * ramp(0.56, 0.8, rough(a * 0.35 + 30, e * 1.6))); c = blend(c, lin('#f4e2b2'), 0.45 * ramp(-4, -1, e)); c = blend(c, lin('#a98550'), ramp(-9, -30, e) * 0.6);
    const u = (a - POND.a) / POND.w, v = (e - POND.e) / POND.h, r = Math.hypot(u, v) + 0.12 * (noise(a * 1.1, 60) - 0.5) + 0.1 * (noise(a * 3.3, 61) - 0.5); if (r < 1.5) { c = blend(c, lin('#7c8a3e'), 0.75 * ramp(1.5, 1.2, r)); c = blend(c, lin('#6d5230'), 0.8 * ramp(1.16, 1.04, r)); const water = blend(blend(lin('#dfe6d2'), lin('#9fbcb4'), 0.5 - 0.5 * v), lin('#6f7f56'), 0.62 * ramp(0.25, 0.85, v) * (0.5 + 0.6 * noise(a * 1.7, 71))); c = blend(c, blend(water, lin('#fff6d8'), 0.7 * ramp(0.62, 0.8, rough(a * 0.9, e * 16))), ramp(1.03, 0.98, r)); }
    const at = (y * W + x) * 3; for (let q = 0; q < 3; q += 1) out[at + q] = mix(out[at + q], c[q], k); } }
  // Trees: crowns of many small leaves, each lit from the left above; stems; their shade on the grass.
  const dab = (x, y, r, c, k) => { for (let v = Math.max(0, Math.floor(y - r)); v <= Math.min(H - 1, y + r); v += 1) for (let u = Math.max(0, Math.floor(x - r)); u <= Math.min(W - 1, x + r); u += 1) { const d = Math.hypot(u - x, (v - y) * 1.25) / r; if (d > 1) continue; const m = k * ramp(1, 0.45, d), at = (v * W + u) * 3; for (let q = 0; q < 3; q += 1) out[at + q] = mix(out[at + q], c[q], m); } };
  // A branch end with all its leaves, turned and lit: `v` is how light the photograph is there.
  const { data: ends, info } = await sharp('app/assets/textures/mangotree_leaves.webp').ensureAlpha().resize(512, 512).raw().toBuffer({ resolveWithObject: true }), stamp = (x, y, r, kind, a, tint, k) => { const [ox, oy] = [[4, 4], [260, 4], [4, 260]][kind], ca = Math.cos(a), sa = Math.sin(a); for (let v = Math.max(0, Math.floor(y - r)); v <= Math.min(H - 1, y + r); v += 1) for (let u = Math.max(0, Math.floor(x - r)); u <= Math.min(W - 1, x + r); u += 1) { const dx = (u - x) / r, dy = (v - y) / r, s = Math.round(ox + 124 + 124 * (dx * ca + dy * sa)), t = Math.round(oy + 124 + 124 * (dy * ca - dx * sa)); if (s < ox || t < oy || s > ox + 248 || t > oy + 248) continue; const i = (t * info.width + s) * 4, m = (ends[i + 3] / 255) * k; if (m < 0.05) continue; const light = 0.42 + 2.3 * ((ends[i] * 0.4 + ends[i + 1] * 0.6) / 255) ** 1.4, at = (v * W + u) * 3; for (let q = 0; q < 3; q += 1) out[at + q] = mix(out[at + q], tint[q] * light, m); } };
  const HUES = [['#41431f', '#7f8136', '#c9bb62'], ['#4b4420', '#94833a', '#dcc06a'], ['#4d3219', '#a06a32', '#dda45a'], ['#36431f', '#6c7f38', '#b7bb63']], HAZE = lin('#ecd9a4');
  const tree = (a, foot, tall, wide, kind, haze) => { const [D, M, L] = HUES[kind].map(lin), crown = foot + tall * 0.62; for (let i = 0; i < 40; i += 1) dab(px(a + wide * (0.35 + (random() - 0.2) * 1.5)), py(foot - 0.12 - 0.35 * random() * wide * 0.2), wide * DEG * 0.28, blend(lin('#8a6a34'), HAZE, haze), 0.16); for (let e = foot; e < crown; e += 0.06) { const k = (e - foot) / (crown - foot), w = Math.max(0.7, wide * DEG * 0.05 * (1.3 - 0.6 * k)); for (const s of [-1, 0, 1]) dab(px(a + 0.12 * wide * Math.sin(k * 2.6 + kind) + s * k * k * wide * 0.32), py(e), w, blend(blend(lin('#4a3420'), lin('#b08a58'), 0.4), HAZE, haze), 0.8); }
    const heaps = Array.from({ length: 7 }, (_, i) => [(random() - 0.5) * wide * 1.1, crown + (random() - 0.35) * tall * 0.42, wide * (0.26 + 0.2 * random()), i]); for (const [x, e, r] of heaps.sort((p, q) => p[1] - q[1])) for (let i = 0; i < 46; i += 1) { const t = random() * TAU, q = Math.sqrt(random()), dx = Math.cos(t) * q, dy = Math.sin(t) * q, lit = clamp01(0.42 - 0.42 * dx + 0.5 * dy + 0.4 * (random() - 0.5)), c = blend(blend(blend(D, M, lit * 1.7), L, (lit - 0.55) * 1.9), HAZE, haze); stamp(px(a + x + dx * r), py(e + dy * r * 0.72), Math.max(4, Math.min(26, wide * DEG * 0.12) * (0.7 + 0.7 * random())), Math.floor(random() * 3), random() * TAU, c, 0.95); } };
  for (let a = -92; a < 92; a += 1.5) tree(a + random(), -0.9, 2.6 + 2.2 * random(), 2.4 + 1.2 * random(), Math.floor(random() * 4), 0.46); for (let a = -92; a < 92; a += 5.2) { const x = a + 3 * random(); if (Math.abs(x + 31) > 9 || random() < 0.35) tree(x, -1.7 - 0.7 * random(), 5 + 3.4 * random(), 5 + 2 * random(), Math.floor(random() * 4), 0.26); } for (const [a, f, t, w, k] of [[-74, -3.2, 25, 20, 1], [-52, -2.6, 13, 11, 3], [-15.5, -2.3, 8, 7.5, 1], [31, -2.5, 12, 11, 0], [55, -3, 19, 16, 3], [80, -3.4, 27, 22, 1]]) tree(a, f, t, w, k, 0.13);
  // Tall grass on the plain.
  for (let i = 0; i < 9000; i += 1) { const a = -92 + 184 * random(), d = random() ** 1.6, e = -1.7 - 12 * d, u = (a - POND.a) / (POND.w * 1.12), v = (e - POND.e) / (POND.h * 1.2); if (u * u + v * v < 1) continue; const l = (0.3 + 1.0 * d) * (0.6 + 0.8 * random()), c = blend(blend(lin('#c39b52'), lin('#efd590'), random()), HAZE, 0.62 * (1 - d) ** 2), lean = (random() - 0.5) * 0.5; for (let k = 0; k <= 1; k += 0.12) dab(px(a + lean * l * k * k), py(e + l * k), 1.5 * (1.2 - k), c.map((q) => q * mix(0.72, 1.1, k)), 0.6); }
  // A little out of focus, as what is far.
  const line = new Float32Array(Math.max(W, H)), R = 1; for (let round = 0; round < 2; round += 1) for (let q = 0; q < 3; q += 1) { for (let y = 0; y < H; y += 1) { for (let x = 0; x < W; x += 1) line[x] = out[(y * W + x) * 3 + q]; for (let x = 0; x < W; x += 1) out[(y * W + x) * 3 + q] = (line[Math.max(0, x - R)] + line[x] + line[Math.min(W - 1, x + R)]) / 3; } for (let x = 0; x < W; x += 1) { for (let y = 0; y < H; y += 1) line[y] = out[(y * W + x) * 3 + q]; for (let y = 0; y < H; y += 1) out[(y * W + x) * 3 + q] = (line[Math.max(0, y - R)] + line[y] + line[Math.min(H - 1, y + R)]) / 3; } }
  const b = Buffer.alloc(W * H * 3); for (let i = 0; i < b.length; i += 1) b[i] = Math.max(0, Math.min(255, Math.round(255 * clamp01(out[i]) ** (1 / 2.2) + (random() - 0.5)))); await sharp(b, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 86, smartSubsample: true, effort: 5 }).toFile(`${OUT}vanraj_far.webp`); console.log('vanraj_far.webp', Math.round((await fs.stat(`${OUT}vanraj_far.webp`)).size / 1024), 'KB');
}
