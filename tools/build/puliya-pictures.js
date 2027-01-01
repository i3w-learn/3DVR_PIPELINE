// The two pictures of the stream of "The Greedy Dog" (app/src/builders/puliya*.js), put together from photographs that lie in the project's own
// models and textures:
//   app/assets/textures/puliya_far.webp     what lies far behind the stream, soft in the haze of a late afternoon: pale blue hills, a wooded slope, a
//                                           few houses, large soft trees at both sides, and in the middle and above it calm light air, where the hero and
//                                           the word stand. It covers the half round before the child (across: 180 degrees, its middle straight ahead; up: from -20 to
//                                           +80); behind the child it is seen again, turned round. The leaves are the photographed branch ends of the mango
//                                           tree (mangotree_leaves.webp), each lit by itself
//   app/assets/textures/puliya_sheet.webp   what is seen close, see TILES: a fern leaf (from "realfern"), tufts of grass (panghat_grass.webp), old planks (panghat_wood.jpg),
//                                           river stone (panghat_stone.webp), mud plaster and thatch (panghat_straw.webp)
//   node tools/build/puliya-pictures.js [far|sheet]
// Who made those models and textures: raw/textures/puliya.meta.json and docs/CREDITS.md.
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { seeded } from '../../app/src/builders/random.js';

const OUT = 'app/assets/textures/', TAU = Math.PI * 2, only = process.argv[2];
const mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const hue = (h) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255)), blend = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
async function inside(model, n) { const b = await fs.readFile(`app/assets/models/${model}.glb`), long = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + long)), v = json.bufferViews[json.images[n].bufferView], at = 28 + long + (v.byteOffset ?? 0); return b.subarray(at, at + v.byteLength); }
async function read(input, change = (s) => s) { const { data, info } = await change(sharp(input).ensureAlpha()).raw().toBuffer({ resolveWithObject: true }), d = new Float32Array(data.length); for (let i = 0; i < data.length; i += 1) d[i] = i % 4 === 3 ? data[i] / 255 : lin(data[i] / 255); return { d, w: info.width, h: info.height }; }
const at = (p, x, y, c) => { const i = Math.max(0, Math.min(p.w - 1.001, x)), j = Math.max(0, Math.min(p.h - 1.001, y)), a = Math.floor(i), b = Math.floor(j), u = i - a, v = j - b, k = (b * p.w + a) * 4 + c, q = k + (a + 1 < p.w ? 4 : 0), r = p.w * 4 * (b + 1 < p.h ? 1 : 0); return mix(mix(p.d[k], p.d[q], u), mix(p.d[k + r], p.d[q + r], u), v); };

/* ------------------------------------------------------------- the far view -- */

const W = 2048, H = 1138, LOW = -20.05, HIGH = 80.2, px = (a) => ((a + 90) / 180) * W, py = (e) => ((HIGH - e) / (HIGH - LOW)) * H, DEG = W / 180;
class Layer {
  constructor() { this.p = new Float32Array(W * H * 4); }
  stamp(s, cx, cy, wide, a, tint) {
    const half = wide / 2, c = Math.cos(a), n = Math.sin(a), far = half * 1.42, p = this.p; for (let y = Math.max(0, Math.floor(cy - far)); y <= Math.min(H - 1, cy + far); y += 1) for (let x = Math.floor(cx - far); x <= cx + far; x += 1) {
      const dx = x - cx, dy = y - cy, u = ((c * dx + n * dy) / half + 1) / 2, v = ((-n * dx + c * dy) / half + 1) / 2; if (u < 0 || u > 1 || v < 0 || v > 1) continue; const X = s.x + u * s.w, Y = s.y + v * s.h, k = at(s.of, X, Y, 3); if (k < 0.05) continue; const bright = at(s.of, X, Y, 0) * 0.35 + at(s.of, X, Y, 1) * 0.65, col = tint(bright), q = (y * W + ((x + W) % W)) * 4; for (let i = 0; i < 3; i += 1) p[q + i] = mix(p[q + i], col[i], k); p[q + 3] = Math.max(p[q + 3], k); }
  }
  blur(r) { soften(this.p, r, 4, true); return this; }
}
function soften(p, r, many, premultiply = false) {
  if (premultiply) for (let i = 0; i < p.length; i += 4) for (let c = 0; c < 3; c += 1) p[i + c] *= p[i + 3]; const line = new Float32Array(Math.max(W, H)), R = Math.max(1, Math.round(r)); for (let round = 0; round < 3; round += 1) for (let c = 0; c < many; c += 1) {
    for (let y = 0; y < H; y += 1) { let sum = 0; const g = (x) => p[(y * W + ((x + W) % W)) * many + c]; for (let x = -R; x <= R; x += 1) sum += g(x); for (let x = 0; x < W; x += 1) { line[x] = sum / (2 * R + 1); sum += g(x + R + 1) - g(x - R); } for (let x = 0; x < W; x += 1) p[(y * W + x) * many + c] = line[x]; }
    for (let x = 0; x < W; x += 1) { let sum = 0; const g = (y) => p[(Math.max(0, Math.min(H - 1, y)) * W + x) * many + c]; for (let y = -R; y <= R; y += 1) sum += g(y); for (let y = 0; y < H; y += 1) { line[y] = sum / (2 * R + 1); sum += g(y + R + 1) - g(y - R); } for (let y = 0; y < H; y += 1) p[(y * W + x) * many + c] = line[y]; }
  }
  if (premultiply) for (let i = 0; i < p.length; i += 4) for (let c = 0; c < 3; c += 1) p[i + c] /= Math.max(1e-4, p[i + 3]);
}

async function far() {
  const random = seeded(77), mango = await read('app/assets/textures/mangotree_leaves.webp', (s) => s.resize(512, 512)), ends = [[0, 0], [256, 0], [0, 256]].map(([x, y]) => ({ of: mango, x: x + 6, y: y + 6, w: 244, h: 244 })), out = new Float32Array(W * H * 3);
  // Soft noise, for clouds and slopes.
  const lat = Float32Array.from({ length: 256 * 256 }, () => random()), noise = (u, v) => { const i = Math.floor(u), j = Math.floor(v), a = smooth(u - i), b = smooth(v - j), g = (p, q) => lat[((q & 255) << 8) + (p & 255)]; return mix(mix(g(i, j), g(i + 1, j), a), mix(g(i, j + 1), g(i + 1, j + 1), a), b); }, cloud = (u, v) => { let s = 0, k = 0.5; for (let n = 0; n < 5; n += 1) { s += k * noise(u + n * 17.3, v + n * 9.1); u *= 2.03; v *= 2.03; k *= 0.5; } return s / 0.97; };
  // The air: warm cream low down (lighter on the side of the sun, the left), then a clear pale blue.
  const CREAM = hue('#fde3ae'), PEACH = hue('#fcc983'), MILK = hue('#f6e6c2'), BLUE = hue('#a3cbe6'), HIGHB = hue('#5c98d2'), CLOUD = hue('#fff3dc'), SHADE = hue('#c5cfe2'), HAZE = hue('#ecdcb6');
  for (let y = 0; y < H; y += 1) { const e = HIGH - (y / H) * (HIGH - LOW); for (let x = 0; x < W; x += 1) {
    const a = (x / W) * 180 - 90, left = smooth((20 - a) / 100); let c = blend(blend(CREAM, PEACH, 0.75 * left), MILK, (e - 4) / 13); c = blend(c, BLUE, (e - 11) / 20); c = blend(c, HIGHB, (e - 26) / 40);
    // A few high soft clouds with light on their left, none of them hard; they leave the middle to the right calm.
    const q = cloud(a * 0.045 + 5, e * 0.105 + 1.5), l = cloud((a - 2.2) * 0.045 + 5, (e + 1.6) * 0.105 + 1.5), k = smooth((q - 0.47) / 0.36) * smooth((e - 9) / 9) * (1 - 0.65 * Math.exp(-(((a - 18) / 24) ** 2) - (((e - 22) / 16) ** 2))); c = blend(c, blend(CLOUD, SHADE, 0.6 * smooth((l - 0.5) / 0.34)), 0.62 * k); out.set(c, (y * W + x) * 3); } }
  const lay = (x, y, c, k) => { const q = (y * W + x) * 3; for (let i = 0; i < 3; i += 1) out[q + i] = mix(out[q + i], c[i], k); };
  // Hills: the farther, the paler. `top(a)`: how high the ridge stands; light on slopes that look to the left.
  const ridge = (top, light, dark, foot, soft, grain) => { for (let x = 0; x < W; x += 1) { const a = (x / W) * 180 - 90, h = top(a), slope = clamp01(0.5 + 0.22 * (top(a + 0.7) - top(a - 0.7)) / 1.4 * 3); for (let y = Math.max(0, Math.floor(py(h) - 3)); y < H; y += 1) { const e = HIGH - (y / H) * (HIGH - LOW), k = smooth((h - e) * DEG * 0.35 / soft + 0.5), n = cloud(a * grain, e * grain * 1.7), fold = cloud(a * grain * 0.32 + e * 0.12, e * 0.03 + 4); let c = blend(dark, light, 0.62 * slope + 0.75 * (fold - 0.35) + 0.4 * (n - 0.5)); c = blend(c, foot, smooth((h * 0.75 - e) / (h * 0.75 + 1.5))); lay(x, y, c, k); } } };
  const wave = (a, s, f, o) => cloud(a * f + s, s * 3.1) * o, dip = (a, at0, wide) => 1 - Math.exp(-(((a - at0) / wide) ** 2));
  ridge((a) => 3.2 + wave(a, 3, 0.05, 17) * (0.42 + 0.58 * dip(a, 6, 30)), hue('#c9d3da'), hue('#93b1cd'), hue('#e8dfcb'), 1.6, 0.35);
  ridge((a) => 1.7 + wave(a, 11, 0.062, 13) * (0.3 + 0.7 * dip(a, 4, 26)), hue('#bccaae'), hue('#6d9aa6'), hue('#dcdcc0'), 1.4, 0.5);
  ridge((a) => 0.6 + wave(a, 29, 0.075, 9.5) * (0.22 + 0.78 * dip(a, 2, 24)), hue('#b9c688'), hue('#568877'), hue('#cfd3a4'), 1.2, 0.8);
  // The valley floor, soft: pale fields that lose themselves in the haze.
  for (let y = Math.floor(py(0.6)); y < H; y += 1) { const e = HIGH - (y / H) * (HIGH - LOW), k = smooth((0.6 - e) / 1.6); for (let x = 0; x < W; x += 1) { const a = (x / W) * 180 - 90, n = cloud(a * 0.09, e * 0.8), near = smooth(-e / 14); lay(x, y, blend(blend(hue('#cdd39a'), hue('#e6d79c'), n * 1.4 - 0.2), hue('#8ba458'), near), k); } }
  // Its right end runs over into its left one, so that it can be laid twice round the child without a seam; leaves that stand over the edge go on at the other side (Layer.stamp).
  { const P = Math.round(6 * DEG); for (let y = 0; y < H; y += 1) for (let x = W - P; x < W; x += 1) { const k = smooth((x - W + P) / P), q = (y * W + x) * 3, r = (y * W + (W - 1 - x)) * 3; for (let c = 0; c < 3; c += 1) out[q + c] = mix(out[q + c], out[r + c], k); } }
  const over = (layer, haze, mist = HAZE, low = 0.35) => { for (let i = 0; i < W * H; i += 1) { const a = layer.p[i * 4 + 3]; if (a <= 0.002) continue; const e = HIGH - (Math.floor(i / W) / H) * (HIGH - LOW), h = clamp01(haze + low * Math.exp(-(((e + 0.5) / 2.6) ** 2))); for (let c = 0; c < 3; c += 1) out[i * 3 + c] = mix(out[i * 3 + c], mix(layer.p[i * 4 + c], mist[c], h), a); } };
  const DARK = hue('#1c4636'), LEAF = hue('#5a8f45'), SUN = hue('#e0cf74');
  /** A crown of leaves: heaps [across, up, how large]; the sun comes from the left and above. */
  const crown = (layer, heaps, size, many) => { for (const [a, e, r] of heaps) for (let i = 0; i < many * r; i += 1) { const t = random() * TAU, q = Math.sqrt(random()) * r, dx = Math.cos(t) * q, dy = Math.sin(t) * q * 0.86, lit = clamp01(0.36 + (-dx * 0.42 + dy * 0.62) / r + 0.22 * (random() - 0.5)), own = blend(blend(DARK, LEAF, lit * 1.5), SUN, (lit - 0.55) * 1.6); layer.stamp(ends[Math.floor(random() * 3)], px(a + dx * 1.12), py(e + dy), size * (0.7 + 0.6 * random()) * DEG, random() * TAU, (v) => own.map((w) => w * (0.62 + 1.9 * v))); } };
  const heap = (a, e, r, n, wide = 1) => { const list = [[a, e - r * 0.1, r * 0.62]]; for (let i = 0; i < n; i += 1) { const t = (i / n) * TAU + random(), q = r * (0.45 + 0.5 * random()); list.push([a + Math.cos(t) * q * wide, e + Math.sin(t) * q * 0.72, r * (0.32 + 0.24 * random())]); } return list; };
  /** A trunk with boughs that part into the crown. */
  const limb = (layer, a0, e0, a1, e1, w0, w1, bend) => { const n = Math.ceil(Math.hypot(a1 - a0, e1 - e0) * DEG * 1.2); for (let i = 0; i <= n; i += 1) { const k = i / n, x = px(mix(a0, a1, k) + bend * Math.sin(k * Math.PI)), y = py(mix(e0, e1, k)), r = mix(w0, w1, k) * DEG / 2 * (1 + 0.9 * (1 - k) ** 9); for (let v = Math.floor(y - r); v <= y + r; v += 1) for (let u = Math.floor(x - r); u <= x + r; u += 1) { if (u < 0 || u >= W || v < 0 || v >= H) continue; const d = Math.hypot(u - x, v - y) / Math.max(0.6, r); if (d > 1) continue; layer.p.set([...blend(hue('#8b7f68'), hue('#4b4a42'), 0.5 + 0.5 * (u - x) / Math.max(0.6, r)), 1], (v * W + u) * 4); } } };
  const tree = (layer, a, e, r, w, lean = 0) => { const top = e + r * 0.1; limb(layer, a, -1.2, a + lean, top - r * 0.4, w, w * 0.62, lean * 0.2); for (const [s, h] of [[-0.62, 0.1], [0.58, 0.16], [-0.25, 0.45], [0.28, 0.5]]) limb(layer, a + lean, top - r * 0.55, a + lean + s * r, top + h * r, w * 0.5, w * 0.2, s * 0.6); return heap(a + lean, e + r * 0.2, r, 9, 1.15); };
  // Trees far off along the foot of the hills, small and pale; a gap in the middle where the valley opens.
  let l = new Layer(); { const heaps = []; for (let a = -92; a < 92; a += 2.3) { const open = Math.exp(-(((a - 2) / 17) ** 2)); if (random() < open * 0.92) continue; const r = (1.3 + 1.5 * random()) * (1 - 0.35 * open); heaps.push([a, 0.5 + r * 0.6, r]); if (random() < 0.5) heaps.push([a + r * 0.7, 0.4 + r * 0.45, r * 0.7]); } crown(l, heaps, 1.0, 26); } l.blur(1.6); over(l, 0.42);
  // The village on the right: three houses under their thatch, half hidden.
  { l = new Layer(); const box = (a, e0, wide, high, roof) => { for (let y = Math.floor(py(e0 + high + roof)); y < py(e0); y += 1) for (let x = Math.floor(px(a - wide)); x <= px(a + wide); x += 1) { const u = ((x / W) * 180 - 90 - a) / wide, e = HIGH - (y / H) * (HIGH - LOW), h = (e - e0 - high) / roof; let c = null; if (h > 0 && Math.abs(u) < 1.02 - 0.55 * h) c = blend(hue('#cdb183'), hue('#a68a60'), 0.5 + 0.5 * u); else if (h <= 0 && Math.abs(u) < 0.84) c = blend(hue('#ecd9b4'), hue('#c9ae86'), 0.5 + 0.6 * u); if (h <= 0 && Math.abs(u + 0.1) < 0.14 && e - e0 < high * 0.72) c = hue('#6e5743'); if (c) l.p.set([...c, 1], (y * W + x) * 4); } }; box(33, 0, 2.1, 1.35, 1.25); box(38.6, -0.2, 2.5, 1.55, 1.5); box(27.8, 0.1, 1.5, 1.0, 0.95); l.blur(1.2); over(l, 0.36); }
  l = new Layer(); { const heaps = [...tree(l, 45, 6.4, 4.6, 0.5), ...tree(l, 30.4, 3.7, 2.6, 0.3), ...tree(l, -27, 4.6, 3.2, 0.35), ...tree(l, -35, 6.6, 4.4, 0.5, 0.6), ...tree(l, 63, 8.5, 6, 0.7)]; crown(l, heaps, 1.05, 40); } l.blur(1.1); over(l, 0.2);
  // Large old trees at both sides, nearer: they close the picture like curtains; still soft.
  l = new Layer(); { const heaps = [...tree(l, -49, 15.5, 9.5, 1.15, -1.2), ...tree(l, 70, 17, 11, 1.4, 1.5), ...tree(l, -78, 18, 12, 1.6, 1)]; crown(l, heaps, 1.7, 42); } l.blur(1.1); over(l, 0.05, HAZE, 0.16);
  // A hedge of soft bushes at the end of the meadow.
  l = new Layer(); { const heaps = []; for (let a = -92; a < 92; a += 2.1) { const open = Math.exp(-(((a - 1) / 21) ** 2)); if (random() < open) continue; const r = (1.5 + 1.6 * random()) * (0.6 + 0.4 * smooth((Math.abs(a) - 18) / 30)); heaps.push([a, -1.4 + r * 0.5, r]); } crown(l, heaps, 1.1, 24); } l.blur(1.8); over(l, 0.3, HAZE, 0.12);
  // The haze that lies low over the stream.
  for (let y = 0; y < H; y += 1) { const e = HIGH - (y / H) * (HIGH - LOW), k = 0.26 * Math.exp(-(((e - 0.4) / 2.4) ** 2)); if (k > 0.004) for (let x = 0; x < W; x += 1) { const a = (x / W) * 180 - 90; lay(x, y, CREAM, k * (0.55 + 0.45 * Math.exp(-(((a - 2) / 30) ** 2)))); } }
  soften(out, 1, 3); const data = Buffer.alloc(W * H * 3); for (let i = 0; i < data.length; i += 1) data[i] = Math.max(0, Math.min(255, Math.round(srgb(clamp01(out[i])) * 255 + (random() - 0.5) * 1.6)));
  await sharp(data, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 88, smartSubsample: true }).toFile(`${OUT}puliya_far.webp`); console.log('puliya_far.webp', (await fs.stat(`${OUT}puliya_far.webp`)).size);
}

/* ------------------------------------------------------------- the close sheet -- */

/** Where each picture lies: [x, y, wide, high] in points of the sheet of 1024 x 1024. */
const TILES = { wood: [0, 0, 512, 512], fern: [512, 0, 512, 256], tuft: [512, 256, 256, 256], tuftB: [768, 256, 256, 256], stone: [0, 512, 256, 256], mud: [256, 512, 256, 256], thatch: [512, 512, 256, 256], fringe: [768, 512, 256, 256], soil: [0, 768, 256, 256], bone: [256, 768, 256, 256], front: [512, 768, 512, 256] };
async function sheet() {
  const S = 1024, d = new Float32Array(S * S * 4), T = 'app/assets/textures/', put = ([x0, y0, w, h], f) => { for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) d.set(f((x + 0.5) / w, (y + 0.5) / h, x, y), ((y0 + y) * S + x0 + x) * 4); };
  const whole = (p, [x, y, w, h] = [0, 0, 1, 1]) => (u, v) => [0, 1, 2, 3].map((c) => at(p, (x + u * w) * p.w, (y + v * h) * p.h, c)), loud = (c) => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15, mean = (p, f) => { let s = 0; for (let i = 0; i < 900; i += 1) s += loud(f((i % 30 + 0.5) / 30, (Math.floor(i / 30) + 0.5) / 30)); return s / 900; };
  // Old planks, washed grey brown by rain: four strips, each out of another part of the photograph.
  const wood = await read(`${T}panghat_wood.jpg`), W1 = whole(wood); put(TILES.wood, (u, v) => { const n = Math.floor(u * 4), f = u * 4 - n, c = W1(0.04 + 0.21 * n + 0.2 * f, (v * 0.5 + 0.13 * n * 1.7) % 1), l = loud(c), edge = 0.78 + 0.22 * smooth(Math.min(f, 1 - f) / 0.06), k = 0.62 + (l - 0.13) * 3.1; return [0.40 * k * edge, 0.315 * k * edge, 0.215 * k * edge, 1]; });
  const fern = await read(await inside('realfern', 0)); put(TILES.fern, (u, v) => { const c = whole(fern)(u, v); return [c[0] * 0.62, c[1] * 0.78, c[2] * 0.95 + 0.012, c[3]]; });
  const grass = await read(`${T}panghat_grass.webp`), g1 = whole(grass, [0.012, 0.012, 0.476, 0.482]), g2 = whole(grass, [0.512, 0.012, 0.476, 0.482]), calm = (c) => { const l = loud(c); return [mix(c[0], l * 0.95, 0.35) * 1.5, mix(c[1], l * 1.05, 0.25) * 1.38, mix(c[2], l * 0.5, 0.45) * 1.15, c[3]]; }; put(TILES.tuft, (u, v) => calm(g1(u, v))); put(TILES.tuftB, (u, v) => calm(g2(u, v)));
  // A river stone: grey, a little warm and a little blue; mud plaster with straw in it; dug earth.
  const stone = await read(`${T}panghat_stone.webp`, (s) => s.removeAlpha().ensureAlpha()), s1 = whole(stone), ms = mean(stone, s1); put(TILES.stone, (u, v) => { const a = s1(u, v), l = loud(a) / ms, m = clamp01(0.5 + (a[0] - a[2]) / ms); return [mix(0.33, 0.40, m) * l, 0.345 * l, mix(0.335, 0.285, m) * l, 1]; });
  const mud = await read(`${T}plaster_color.jpg`, (s) => s.resize(512, 512)).catch(() => stone), m1 = whole(mud), mm = mean(mud, m1), straw = await read(`${T}panghat_straw.webp`), st = whole(straw, [0.2, 0.2, 0.6, 0.6]); put(TILES.mud, (u, v) => { const l = 0.5 + 0.5 * loud(m1(u, v)) / mm, q = st(u, v), k = 0.1 * q[3] * smooth((loud(q) - 0.3) / 0.3); return [0.62 * l + k, 0.43 * l + k * 0.9, 0.255 * l + k * 0.5, 1]; });
  // Thatch: straw that lies down the roof: the photograph drawn long.
  put(TILES.thatch, (u, v) => { let s = [0, 0, 0]; for (let i = 0; i < 14; i += 1) { const q = st(u, clamp01(0.08 + 0.05 * v + 0.05 * i)), k = 1 / 14; s = s.map((c, n) => c + q[n] * k); } const l = loud(s), hair = loud(st(u, 0.3)) - 0.3, k = 0.55 + l * 0.9 + 0.7 * hair; return [0.58 * k, 0.43 * k, 0.215 * k, 1]; });
  // One layer of the roof: straw beside straw, its lower end loose, every straw as long as it likes.
  const stalk = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }; put(TILES.fringe, (u, v) => { const n = u * 64, i = Math.floor(n), lean = 0.9 * (stalk(i, 4) - 0.5) * smooth((v - 0.55) / 0.45), m = n - lean * 2.2, j = Math.floor(m), f = m - j, q = st(clamp01(0.04 + 0.92 * u), 0.12 + 0.5 * v), end = 0.7 + 0.28 * stalk(j, 1) * (0.55 + 0.45 * stalk(Math.floor(j / 5), 9)), round = 0.62 + 0.5 * Math.sin(Math.PI * f), tone = 0.7 + 0.5 * stalk(j, 2), k = round * tone * (0.72 + 0.55 * loud(q)) * mix(0.62, 1.12, smooth(v / 0.75)); return [0.66 * k, 0.475 * k * mix(1, 0.93, stalk(j, 3)), 0.215 * k, v < end - 0.02 ? 1 : v > end ? 0 : (end - v) / 0.02]; });
  // The painted front of the house, 2.5 m wide and 1.32 m high: a band of red earth, white lines, triangles and dots, a border round door and window, and two flowers.
  { const RED = [0.30, 0.095, 0.05], WHITE = [0.86, 0.80, 0.66], OCHRE = [0.74, 0.475, 0.245], line = (d, w) => 1 - smooth((Math.abs(d) - w) / 0.004), disc = (x, y, r) => 1 - smooth((Math.hypot(x, y) - r) / 0.004), around = (x, y, [ax, ay, bx, by], far) => { const dx = Math.max(ax - x, x - bx), dy = Math.max(ay - y, y - by); return Math.max(dx, dy) - far; }, per = (x, w) => (((x / w) % 1) + 1) % 1 - 0.5;
    const paint = (x, y, l) => { let c = OCHRE.map((v) => v * l), lay = (k, col, s = 1) => { c = c.map((v, i) => mix(v, col[i] * (0.72 + 0.28 * l) * s, clamp01(k))); }; lay(1 - smooth((y - 0.24) / 0.004), RED); lay(line(y - 0.25, 0.011), WHITE); { const p = per(x, 0.1), h = (y - 0.275) / 0.075; if (h > 0 && h < 1) lay(1 - smooth((Math.abs(p) * 2 - (1 - h)) / 0.06), WHITE); } lay(line(y - 0.365, 0.007), WHITE); lay(disc(per(x + 0.05, 0.05) * 0.05, y - 0.392, 0.0095), WHITE); lay(line(y - 1.1, 0.007), WHITE); lay(disc(per(x, 0.06) * 0.06, y - 1.125, 0.011), WHITE);
      for (const box of [[0.13, 0, 0.71, 1.05], [-0.78, 0.46, -0.26, 0.99]]) { const d = around(x, y, box, 0); if (d > -0.05 && d < 0.09 && y > 0.262) { lay(1 - smooth((d - 0.075) / 0.004), RED); lay(line(d - 0.075, 0.0065), WHITE); lay(line(d - 0.012, 0.005), WHITE); const along = Math.abs(x - (box[0] + box[2]) / 2) > (box[2] - box[0]) / 2 ? y : x; if (d > 0.02 && d < 0.07) lay(disc(per(along, 0.052) * 0.052, d - 0.044, 0.012), WHITE); } }
      for (const [fx, fy, r] of [[-1.03, 0.74, 0.115], [1.02, 0.78, 0.125]]) { const dx = x - fx, dy = y - fy, q = Math.hypot(dx, dy), a = Math.atan2(dy, dx), petal = Math.abs(Math.cos(a * 4)); lay(1 - smooth((q - r * (0.52 + 0.48 * petal)) / 0.005), WHITE); lay(1 - smooth((q - r * (0.36 + 0.42 * petal)) / 0.005), RED); lay(disc(dx, dy, r * 0.3), WHITE); lay(disc(dx, dy, r * 0.17), [0.8, 0.36, 0.05]); lay(Math.abs(q - r * 1.22) < 0.02 ? disc(per(a, TAU / 18) * (TAU / 18) * q, q - r * 1.22, 0.009) : 0, WHITE); }
      for (const fx of [-0.07]) { const dx = x - fx, up = (y - 0.42) / 0.5; if (up > 0 && up < 1) { lay(line(dx, 0.006), WHITE); for (let n = 0; n < 4; n += 1) { const h = 0.12 + 0.2 * n, ly = (up - h) * 0.5; for (const s of [-1, 1]) { const px2 = dx * s - 0.05, py2 = ly - 0.035; const e = Math.hypot((px2 * 0.8 + py2 * 0.6) / 0.05, (py2 * 0.8 - px2 * 0.6) / 0.016); lay(1 - smooth((e - 1) / 0.12), WHITE); } } } lay(disc(dx, y - 0.935, 0.03), WHITE); lay(disc(dx, y - 0.935, 0.017), RED); }
      return c; };
    put(TILES.front, (u, v, X, Y) => { void X; void Y; const s = [0, 0, 0]; for (let j = 0; j < 3; j += 1) for (let i = 0; i < 3; i += 1) { const x = (u + (i - 1) / 3 / 512) * 2.5 - 1.25, y = (1 - v + (j - 1) / 3 / 256) * 1.32, l = 0.55 + 0.45 * loud(m1((u * 1.7) % 1, v)) / mm, c = paint(x, y, l); for (let q = 0; q < 3; q += 1) s[q] += c[q] / 9; } return [...s, 1]; }); }

  const earth = await read(`${T}drymud_color.jpg`, (s) => s.resize(512, 512).blur(1.2)), e1 = whole(earth), me = mean(earth, e1), sand = await read(`${T}sand_color.jpg`, (s) => s.resize(512, 512)), a1 = whole(sand), ma = mean(sand, a1); put(TILES.soil, (u, v) => { const l = 0.62 * loud(e1(u * 0.5, v * 0.5)) / me + 0.38 * loud(a1(u, v)) / ma; return [0.36 * l, 0.215 * l, 0.115 * l, 1]; });
  put(TILES.bone, (u, v) => { const l = 0.7 + 0.3 * loud(s1(u, v)) / ms, q = 0.75 + 0.25 * loud(m1(v, u)) / mm; return [0.90 * l * q, 0.84 * l * q, 0.70 * l * q, 1]; });
  // Under what is cut out the colour of the nearest leaf goes on, so that no edge has a dark or white line.
  for (const name of ['fern', 'tuft', 'tuftB', 'fringe']) { const [x0, y0, w, h] = TILES[name]; let empty = []; for (let y = y0; y < y0 + h; y += 1) for (let x = x0; x < x0 + w; x += 1) if (d[(y * S + x) * 4 + 3] < 0.4) empty.push([x, y]); const known = (x, y) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h && (d[(y * S + x) * 4 + 3] >= 0.4 || done.has(y * S + x)), done = new Set(); for (let turn = 0; turn < 90 && empty.length; turn += 1) { const next = [], now = []; for (const [x, y] of empty) { let s = [0, 0, 0], n = 0; for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (known(x + p, y + q)) { const k = ((y + q) * S + x + p) * 4; for (let c = 0; c < 3; c += 1) s[c] += d[k + c]; n += 1; } if (n) now.push([x, y, s.map((v) => v / n)]); else next.push([x, y]); } for (const [x, y, c] of now) { d.set(c, (y * S + x) * 4); done.add(y * S + x); } empty = next; } }
  const out = Buffer.alloc(S * S * 4); for (let i = 0; i < S * S; i += 1) { for (let c = 0; c < 3; c += 1) out[i * 4 + c] = Math.round(srgb(clamp01(d[i * 4 + c])) * 255); out[i * 4 + 3] = Math.round(clamp01(d[i * 4 + 3]) * 255); }
  await sharp(out, { raw: { width: S, height: S, channels: 4 } }).webp({ quality: 86, alphaQuality: 90, exact: true, smartSubsample: true }).toFile(`${OUT}puliya_sheet.webp`); console.log('puliya_sheet.webp', (await fs.stat(`${OUT}puliya_sheet.webp`)).size);
}

if (!only || only === 'far') await far(); if (!only || only === 'sheet') await sheet();
