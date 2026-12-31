#!/usr/bin/env node
/**
 * The stone of the hill town in "What time is it? O'clock" (app/src/builders/samay*.js): the dry wall of flat stones between
 * beams, and the flagstones of the square. Every stone is cut out of a photograph of rock at a place of its own, has a height
 * of its own, and out of the heights come the shades and the way each spot looks (the second picture).
 *
 *   node tools/build/samay-pictures.js [wall] [floor] [wood]
 *     writes app/assets/textures/samay_<name>.webp and samay_<name>_n.webp (which way each spot looks)
 *
 * Photographs: panghat_stone.webp (CC-BY, see raw/textures/panghat.meta.json), rockmoss_color.jpg, earth_color.jpg (CC0).
 */
import sharp from 'sharp';
import { seeded } from '../../app/src/builders/random.js';

const DIR = 'app/assets/textures/', mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const hash = (x, y, s) => { let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** Soft noise that repeats after `p` steps. */
const noise = (x, y, s, p) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), w = (q) => ((q % p) + p) % p; return mix(mix(hash(w(i), w(j), s), hash(w(i + 1), w(j), s), a), mix(hash(w(i), w(j + 1), s), hash(w(i + 1), w(j + 1), s), a), b); };
const cloud = (u, v, p, s, n = 4) => { let k = 0, a = 0.5, q = p; for (let i = 0; i < n; i += 1) { k += a * noise(u * q, v * q, s + i * 7, q); a *= 0.5; q *= 2; } return k / (1 - 0.5 ** n); };
async function photo(file) { const { data, info } = await sharp(DIR + file).removeAlpha().raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height; let r = 0, g = 0, b = 0; for (let i = 0; i < data.length; i += 3) { r += data[i]; g += data[i + 1]; b += data[i + 2]; } const n = data.length / 3; return { W, H, mean: [r / n, g / n, b / n], /** the colour at a place, as how much lighter or darker than its middle */ at(x, y, out) { const fx = ((x % W) + W) % W, fy = ((y % H) + H) % H, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, I = (i + 1) % W, J = (j + 1) % H; for (let c = 0; c < 3; c += 1) { const p = (a, q) => data[(q * W + a) * 3 + c]; out[c] = mix(mix(p(i, j), p(I, j), u), mix(p(i, J), p(I, J), u), v) / (c === 0 ? r / n : c === 1 ? g / n : b / n); } return out; } }; }
/** Heights to leaning, and to how much sky a spot sees (it lies deeper than what is round it). */
function shape(h, N, strong) {
  const w = (q) => ((q % N) + N) % N, lean = new Float32Array(N * N * 2), wide = (r) => { const a = new Float32Array(N * N), b = new Float32Array(N * N); for (let j = 0; j < N; j += 1) { let s = 0; for (let i = -r; i <= r; i += 1) s += h[j * N + w(i)]; for (let i = 0; i < N; i += 1) { a[j * N + i] = s / (2 * r + 1); s += h[j * N + w(i + r + 1)] - h[j * N + w(i - r)]; } } for (let i = 0; i < N; i += 1) { let s = 0; for (let j = -r; j <= r; j += 1) s += a[w(j) * N + i]; for (let j = 0; j < N; j += 1) { b[j * N + i] = s / (2 * r + 1); s += a[w(j + r + 1) * N + i] - a[w(j - r) * N + i]; } } return b; }, near = wide(5), far = wide(18), sky = new Float32Array(N * N);
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const at = j * N + i; lean[at * 2] = (h[j * N + w(i - 1)] - h[j * N + w(i + 1)]) * strong; lean[at * 2 + 1] = (h[w(j + 1) * N + i] - h[w(j - 1) * N + i]) * strong; sky[at] = clamp01(1 - 1.5 * Math.max(0, near[at] - h[at]) - 0.9 * Math.max(0, far[at] - h[at])); } return { lean, sky };
}
async function write(name, N, color, h, strong) {
  const { lean, sky } = shape(h, N, strong), a = Buffer.alloc(N * N * 3), b = Buffer.alloc(N * N * 3); for (let i = 0; i < N * N; i += 1) { const k = mix(0.6, 1, sky[i]); for (let c = 0; c < 3; c += 1) a[i * 3 + c] = clamp01(color[i * 3 + c] * k) * 255; const l = 1 / Math.hypot(1, lean[i * 2], lean[i * 2 + 1]); b[i * 3] = (lean[i * 2] * l * 0.5 + 0.5) * 255; b[i * 3 + 1] = (lean[i * 2 + 1] * l * 0.5 + 0.5) * 255; b[i * 3 + 2] = (l * 0.5 + 0.5) * 255; }
  await sharp(a, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 88 }).toFile(`${DIR}samay_${name}.webp`); await sharp(b, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 90, smartSubsample: true }).toFile(`${DIR}samay_${name}_n.webp`); console.log('wrote', name);
}

/** The wall: courses of flat stones of many heights, laid dry; a small stone here and there in a gap. 2 m on 2 m. */
async function wall() {
  const N = 1024, random = seeded(4711), rock = await photo('rockmoss_color.jpg'), soft = await photo('panghat_stone.webp'), stones = [], rows = []; let y = 0; while (y < N) { let tall = 34 + 54 * random() ** 1.3; if (N - y - tall < 40) tall = N - y; rows.push([y, tall]); y += tall; }
  for (const [top, tall] of rows) { const from = random() * N, list = []; let x = 0; while (x < N) { let wide = tall * (1.1 + 2.6 * random()); if (N - x - wide < tall * 1.1) wide = N - x; list.push([x, wide]); x += wide; } for (const [a, wide] of list) { const split = tall > 66 && random() < 0.3, one = (t, h) => stones.push({ x: from + a + wide / 2, y: t + h / 2, w: wide / 2, h: h / 2 }); if (split) { const k = 0.4 + 0.2 * random(); one(top, tall * k); one(top + tall * k, tall * (1 - k)); } else one(top, tall); } }
  const HUES = [[0.50, 0.475, 0.44], [0.44, 0.43, 0.42], [0.56, 0.52, 0.46], [0.47, 0.42, 0.365], [0.40, 0.41, 0.42], [0.60, 0.56, 0.50], [0.52, 0.45, 0.38]], color = new Float32Array(N * N * 3), h = new Float32Array(N * N), p = [0, 0, 0], q = [0, 0, 0]; for (let i = 0; i < N * N; i += 1) { const d = 0.27 + 0.07 * hash(i, 3, 1); color[i * 3] = d; color[i * 3 + 1] = d * 0.9; color[i * 3 + 2] = d * 0.78; h[i] = -0.55; }
  stones.forEach((s, n) => { const hue = HUES[Math.floor(random() * HUES.length)], light = 0.86 + 0.32 * random(), sx = random() * 1024, sy = random() * 1024, gap = 0.2 + 0.9 * random(), r = 3 + 6 * random(), tilt = [(random() - 0.5) * 0.5, (random() - 0.5) * 0.7], out = 0.75 + 0.5 * random(), moss = random() < 0.2 ? 0.5 : 0;
    for (let j = Math.floor(s.y - s.h - 6); j <= s.y + s.h + 6; j += 1) for (let i = Math.floor(s.x - s.w - 6); i <= s.x + s.w + 6; i += 1) {
      const u = i / N, v = j / N, wob = (cloud(u + n * 0.013, v, 22, 5, 3) - 0.5) * 13, wob2 = (cloud(u, v + n * 0.017, 26, 9, 3) - 0.5) * 9, dx = Math.abs(i - s.x + wob2 * 0.6) - (s.w - gap - r), dy = Math.abs(j - s.y + wob * 0.7) - (s.h - gap - r), d = r - Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - Math.min(Math.max(dx, dy), 0); /* > 0 inside */ if (d < 0) continue; const at = ((j % N) + N) % N * N + (((i % N) + N) % N), edge = smooth(d / 9), rough = cloud(u, v, 32, 31, 5) - 0.5, grain = cloud(u, v, 128, 41, 3) - 0.5, layer = Math.sin((j + 5 * cloud(u, v, 8, 3, 2) * 6 + s.y) * 0.55) * 0.05;
      const top = out * (1 - (1 - edge) ** 2) + tilt[0] * (i - s.x) / s.w * 0.3 + tilt[1] * (j - s.y) / s.h * 0.22 + rough * 0.55 + grain * 0.3 + layer * edge; rock.at(sx + (i - s.x) * 0.9, sy + (j - s.y) * 0.9, p); soft.at(sx + (i - s.x), sy + (j - s.y), q); const g = 0.5 * (p[0] + p[1]) * 0.5 + 0.5 * q[1], tone = clamp01(0.28 + 0.72 * g) * 1.06 * light * mix(0.78, 1, smooth(d / 4)) * (1 + 0.34 * rough + 0.25 * grain), green = moss * smooth((cloud(u, v, 10, 77, 4) - 0.5) * 5);
      if (d < 1.4 && h[at] > top) continue; const k = smooth(d / 1.6); h[at] = mix(h[at], top, k); for (let c = 0; c < 3; c += 1) color[at * 3 + c] = mix(color[at * 3 + c], mix(hue[c], [0.33, 0.36, 0.17][c], green) * tone, k);
    } });
  await write('wall', N, color, h, 1.25);
}
/** The square: flagstones of all shapes, worn by feet, with earth and short grass between them. 2.8 m on 2.8 m. */
async function floor() {
  const N = 1024, random = seeded(92), soft = await photo('panghat_stone.webp'), rock = await photo('rockmoss_color.jpg'), earth = await photo('earth_color.jpg'), G = 7, pts = []; for (let j = 0; j < G; j += 1) for (let i = 0; i < G; i += 1) pts.push({ x: (i + 0.5 + (random() - 0.5) * 0.78 + (j % 2) * 0.5) / G, y: (j + 0.5 + (random() - 0.5) * 0.7) / G });
  const HUES = [[0.585, 0.54, 0.475], [0.53, 0.505, 0.465], [0.62, 0.57, 0.49], [0.55, 0.50, 0.43], [0.50, 0.49, 0.47], [0.60, 0.53, 0.45]]; for (const p of pts) { p.hue = HUES[Math.floor(random() * HUES.length)]; p.light = 0.92 + 0.2 * random(); p.sx = random() * 1000; p.sy = random() * 1000; p.high = (random() - 0.5) * 0.35; p.lean = [(random() - 0.5) * 0.5, (random() - 0.5) * 0.5]; }
  const color = new Float32Array(N * N * 3), h = new Float32Array(N * N), a = [0, 0, 0], b = [0, 0, 0], e = [0, 0, 0], near = (d) => d - Math.round(d);
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const at = j * N + i, u = i / N, v = j / N, U = u + (cloud(u, v, 9, 3, 3) - 0.5) * 0.034, V = v + (cloud(u, v, 9, 17, 3) - 0.5) * 0.034; let one = null, f = 9, dx = 0, dy = 0; for (const p of pts) { const x = near(U - p.x), y = near(V - p.y), d = x * x + y * y; if (d < f) { f = d; one = p; dx = x; dy = y; } } /* how far to the nearest border */ let edge = 9; for (const p of pts) { if (p === one) continue; const x = near(p.x - one.x), y = near(p.y - one.y), l = Math.hypot(x, y); if (l > 0.45) continue; edge = Math.min(edge, l / 2 - (dx * x + dy * y) / l); }
    const d = edge * N - 3.0 - 2.6 * cloud(u, v, 20, 23, 2), in1 = smooth(d / 3), dome = smooth(d / 16), rough = cloud(u, v, 24, 31, 5) - 0.5, grain = cloud(u, v, 128, 41, 3) - 0.5; soft.at(one.sx + i * 0.8, one.sy + j * 0.8, a); rock.at(one.sy + i, one.sx + j, b); earth.at(i, j, e); const g = 0.62 * a[1] + 0.19 * (b[0] + b[1]), tone = (0.42 + 0.58 * g) * one.light * (1 + 0.24 * rough + 0.22 * grain) * mix(0.78, 1, smooth(d / 7)), grass = smooth((cloud(u, v, 12, 57, 3) - 0.42) * 6);
    h[at] = mix(-0.75 + 0.5 * grain + 0.35 * grass * cloud(u, v, 128, 88, 2), one.high * 0.5 + 0.5 * dome + one.lean[0] * dx * 3 + one.lean[1] * dy * 3 + 0.4 * rough + 0.16 * grain, in1); const low = [mix(0.27, 0.27, grass), mix(0.215, 0.33, grass), mix(0.15, 0.115, grass)]; for (let c = 0; c < 3; c += 1) color[at * 3 + c] = mix(low[c] * (0.55 + 0.6 * e[c]) * (1 + 0.5 * grain), one.hue[c] * tone, in1);
  }
  await write('floor', N, color, h, 1.05);
}
/** Old deodar wood: the photograph of the planks (panghat_wood.jpg), with its lights and darks as heights. 0.5 m on 1 m; it repeats. */
async function wood() { const N = 1024, p = await photo('panghat_wood.jpg'), color = new Float32Array(N * N * 3), h = new Float32Array(N * N), a = [0, 0, 0]; for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { p.at(i * 0.5, j, a); const g = (a[0] + a[1] + a[2]) / 3; h[j * N + i] = Math.min(1.5, g) ** 0.7 * 1.1; for (let c = 0; c < 3; c += 1) color[(j * N + i) * 3 + c] = [0.72, 0.62, 0.52][c] * mix(g, a[c], 0.5) ** 0.42; } await write('wood', N, color, h, 0.8); }

const want = process.argv.slice(2), ALL = { wall, floor, wood }; for (const n of want.length ? want : Object.keys(ALL)) await ALL[n]();
