#!/usr/bin/env node
/**
 * The deodars of the flower valley of "गिनती 1 से 20" (app/src/builders/ghati*.js), drawn needle by needle.
 *
 *   node tools/build/ghati-deodar.js
 *     app/assets/textures/ghati_deodar.webp   three whole trees side by side, 384 x 768 each, for the woods farther off
 *     app/assets/textures/ghati_daal.webp     one bough from the side, 1024 x 512, its foot at the left: for the tree that stands near
 *
 * A deodar has level boughs in layers, broad below and short above; their ends hang a little, and light lies on the top of each layer.
 * So every tree is drawn from the back to the front: dark boughs, then lighter ones, and in each bough twigs with tufts of needles.
 * Licence: our own work, raw/textures/ghati.meta.json.
 */
import path from 'node:path';
import sharp from 'sharp';

import { ROOT } from '../lib/paths.js';

const OUT = path.join(ROOT, 'app/assets/textures'), mix = (a, b, k) => a + (b - a) * k, hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const seeded = (n) => { let s = n >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hue = (a, b, k) => `rgb(${hex(a).map((v, i) => Math.round(mix(v, hex(b)[i], Math.max(0, Math.min(1, k))))).join()})`, n1 = (v) => v.toFixed(1);
/** Lines of one colour and thickness are one path: a tree has some twenty thousand needles. */
class Pen { constructor() { this.order = []; this.lists = new Map(); } line(x0, y0, x1, y1, color, wide) { const k = `${color}|${wide}`; let l = this.lists.get(k); if (!l) { l = []; this.lists.set(k, l); this.order.push(k); } l.push(`M${n1(x0)} ${n1(y0)}L${n1(x1)} ${n1(y1)}`); } flush() { const s = this.order.map((k) => { const [c, w] = k.split('|'); return `<path d="${this.lists.get(k).join('')}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`; }).join(''); this.order = []; this.lists.clear(); return s; } }

function tree(X, W, H, own) {
  const r = seeded(own), pen = new Pen(), mid = X + W / 2, foot = H * 0.985, top = H * 0.02, tiers = 19, out = [], lean = (r() - 0.5) * 10, axis = (y) => mid + lean * Math.sin((y / H) * 5 + own);
  const trunk = (y0, y1, c) => { for (let i = 0; i < 7; i += 1) { const k = i / 6 - 0.5, w = mix(3, 15, (y0 + y1) / 2 / H); pen.line(axis(y0) + k * w, y0, axis(y1) + k * w, y1, hue('#5b4534', '#2f231c', Math.abs(k - 0.25) + c), 3.4); } };
  /** One bough: `s` its side (-1 the sunny left), `far` how long, `deep` 0 at the back to 1 in front. */
  const bough = (y, s, far, deep) => { const drop = far * (0.12 + 0.14 * r()), n = Math.max(4, Math.round(far / 4.6)), lit = 0.5 - 0.5 * s; pen.line(axis(y), y, axis(y) + s * far * 0.6, y - 5 + drop * 0.3, '#2a231b', 1.8); for (let i = 0; i < n; i += 1) { const k = (i + 0.4 + 0.5 * r()) / n, x = axis(y) + s * far * (k * 1.14 - 0.14 * deep), up = -6 * Math.sin(k * 2.2), by = y + up + drop * k ** 2.4 + (r() - 0.5) * 4, thick = mix(1, 0.42, k) * (10 + far * 0.125), tufts = 11; for (let q = 0; q < tufts; q += 1) { const h = ((q + r() * 0.8) / (tufts - 1)) * 2 - 1, long = 5 + 6 * r(), a = s * (0.25 + 0.7 * r()), tx = x + (r() - 0.5) * 10, ty = by + h * thick * 0.6, light = Math.max(0, 0.55 - h * 0.62) * (0.42 + 0.58 * lit) * (0.30 + 0.70 * deep) + 0.16 * r() - 0.05, c = light > 0.62 ? hue('#6d9457', '#a3b86c', Math.round((light - 0.62) * 12) / 5) : hue('#122823', '#4f7d4b', Math.round(light * 15.5) / 10); pen.line(tx, ty, tx + Math.sin(a) * long, ty + (0.35 + 0.65 * r()) * long * (h < -0.3 ? -0.30 : 0.8), c, h < -0.4 ? 1.5 : 1.9); } } };
  const at = (i) => mix(top + 14, H * 0.90, (i / (tiers - 1)) ** 0.93), wide = (y) => W * 0.485 * Math.min(1, ((y - top) / (H * 0.86)) ** 0.80);
  trunk(top, foot, 0.35); out.push(pen.flush()); const own1 = Array.from({ length: tiers * 2 }, () => mix(0.66, 1.0, r() ** 0.7));
  for (const deep of [0, 0.5, 1]) for (let i = 0; i < tiers; i += 1) { const y = at(i) + (deep - 0.5) * 20 + (r() - 0.5) * 12; for (const s of [-1, 1]) if (deep !== 1 || r() < 0.86) bough(y, s, Math.max(9, wide(y) * own1[i * 2 + (s > 0)] * [1, 0.84, 0.50][deep * 2] * mix(0.86, 1, r())), deep); out.push(pen.flush()); }
  for (let q = 0; q < 26; q += 1) { const y = top + 2 + q * 1.4; pen.line(axis(y), y, axis(y) + (r() - 0.5) * 13, y + 7 + 4 * r(), hue('#3d6a44', '#8fb068', r()), 1.7); } out.push(pen.flush()); return out.join('');
}
/** One bough from the side: its stem rises a little and then hangs; short twigs stand on it in the light, long ones hang from it, needles in tufts all along; dark behind, light in front and above. */
function branch(W, H, own) {
  const r = seeded(own), pen = new Pen(), out = [], stem = (k) => [W * (0.012 + 0.93 * k), H * (0.30 - 0.10 * Math.sin(k * 2.5) + 0.36 * k ** 2.7)];
  for (const deep of [0, 0.5, 1]) { const n = [44, 40, 34][deep * 2]; for (let i = 0; i < n; i += 1) { const k = 0.05 + 0.94 * ((i + r()) / n), [x, y] = stem(k), up = r() < 0.30, far = (up ? H * 0.13 : H * 0.42 * (1 - 0.55 * k)) * (0.45 + 0.65 * r()) * (deep === 1 ? 0.78 : 1) * Math.min(1, 0.35 + k * 2.5), m = Math.max(3, Math.round(far / 7)); let a = up ? -0.55 - 0.5 * r() : 0.35 + 0.5 * r(), px = x, py = y; for (let q = 0; q < m; q += 1) { const e = q / m, step = far / m; a += up ? 0.10 : (1.38 - a) * 0.16; const qx = px + Math.cos(a) * step, qy = py + Math.sin(a) * step; pen.line(px, py, qx, qy, deep ? '#4d3e2a' : '#231f18', n1(2.4 * (1 - e) + 0.7)); for (let w = 0; w < 8; w += 1) { const b = a + (w / 7 - 0.5) * 3.3, long = (7 + 8 * r()) * (1 - 0.25 * e), high = 1 - (py - H * 0.1) / (H * 0.8), light = 0.06 + 0.34 * deep + 0.34 * high + 0.20 * r() - 0.12 * e + (Math.sin(b) < 0 ? 0.10 : 0); pen.line(qx, qy, qx + Math.cos(b) * long, qy + Math.sin(b) * long, light > 0.74 ? hue('#648f52', '#9db56c', Math.round((light - 0.74) * 20) / 5) : hue('#10251f', '#4c7a48', Math.round(light * 13.5) / 10), 2); } px = qx; py = qy; } } out.push(pen.flush()); if (deep < 1) { for (let i = 0; i < 60; i += 1) { const [a, b] = stem(i / 60), [c, d] = stem((i + 1) / 60), w = mix(13, 2.4, i / 60); pen.line(a, b, c, d, '#33271c', n1(w)); pen.line(a, b - w * 0.25, c, d - w * 0.25, '#6f563c', n1(w * 0.35)); } out.push(pen.flush()); } }
  return out.join('');
}
/** Under what is clear lies the green of the nearest needles, so that no edge is dark or pale from afar. */
const save = async (svg, W, H, small, file) => { const line = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${svg}</svg>`), { unlimited: true }).ensureAlpha().raw().toBuffer(), px = new Float32Array(W * H * 4); for (let i = 0; i < W * H; i += 1) { const a = line[i * 4 + 3] / 255; for (let q = 0; q < 3; q += 1) px[i * 4 + q] = line[i * 4 + q] * a; px[i * 4 + 3] = a; }
  const out = Buffer.from(line), blur = await sharp(Buffer.from(Uint8Array.from(px, (v, i) => (i % 4 === 3 ? v * 255 : v))), { raw: { width: W, height: H, channels: 4 } }).blur(9).raw().toBuffer(); for (let i = 0; i < W * H; i += 1) { const a = line[i * 4 + 3], b = blur[i * 4 + 3]; if (a < 250) for (let q = 0; q < 3; q += 1) { const soft = b > 2 ? Math.min(255, (blur[i * 4 + q] / b) * 255) : [44, 84, 58][q]; out[i * 4 + q] = Math.round(mix(soft, line[i * 4 + q], a / 255)); } }
  await sharp(out, { raw: { width: W, height: H, channels: 4 } }).resize({ width: Math.round(W * small) }).webp({ quality: 82, alphaQuality: 90, exact: true }).toFile(path.join(OUT, file)); console.log(file); };
await save([0, 1, 2].map((i) => tree(i * 512, 512, 1024, 7 + i * 5)).join(''), 1536, 1024, 0.75, 'ghati_deodar.webp');
await save(branch(1024, 512, 5), 1024, 512, 1, 'ghati_daal.webp');
