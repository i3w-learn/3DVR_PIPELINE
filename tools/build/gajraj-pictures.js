#!/usr/bin/env node
/**
 * The pictures of Hathi Raja (app/src/builders/gajraj.js), all worked out here from numbers and drawn shapes:
 *
 *   node tools/build/gajraj-pictures.js [hide|paint|jhool|leaves|wall|ghar|small|far|straw]
 *
 *   gajraj_hide.jpg    the skin of an elephant, a tile that repeats: red and green are its slope, blue how deep it lies
 *   gajraj_paint.webp  the chalk flowers painted on his forehead, trunk and ears
 *   gajraj_jhool.webp  his red velvet cloth with gold thread
 *   gajraj_leaves.webp two sprays of neem, a head of gulmohar flowers and its leaves
 *   gajraj_wall.webp, gajraj_ghar.webp   the painted clay of the lane's walls and of the house
 *   gajraj_rangoli.webp, gajraj_genda.webp   the powder picture before the step, and one marigold with two mango leaves
 *   gajraj_straw.webp  the straw of the neighbour's roof
 *   gajraj_far.webp    trees, palms, roofs and a temple far off in the evening haze
 */
import path from 'node:path';

import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

const only = process.argv[2], out = (name) => path.join(TEXTURES_DIR, name);
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const hash = (x, y, s) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wrap = (i, n) => ((i % n) + n) % n;
/** Soft noise that repeats after `n` cells. */
const noise = (x, y, n, s) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), v = (p, q) => hash(wrap(i + p, n), wrap(j + q, n), s); return (v(0, 0) * (1 - a) + v(1, 0) * a) * (1 - b) + (v(0, 1) * (1 - a) + v(1, 1) * a) * b; };
const cloud = (u, v, n, s) => { let sum = 0, k = 0.5; for (let o = 0; o < 4; o += 1) { sum += k * noise(u * n, v * n, n, s + o); n *= 2; k /= 2; } return sum / 0.9375; };

/** How far a point is from the nearest border between two cells, and which cell it is in. */
function cracks(x, y, n, s, loose) {
  const i = Math.floor(x), j = Math.floor(y); let best = 9, bx = 0, by = 0, id = 0;
  const spot = (p, q) => { const a = wrap(p, n), b = wrap(q, n); return [p + 0.5 + (hash(a, b, s) - 0.5) * loose, q + 0.5 + (hash(a, b, s + 7) - 0.5) * loose]; };
  for (let q = -1; q <= 1; q += 1) for (let p = -1; p <= 1; p += 1) { const [a, b] = spot(i + p, j + q), d = (a - x) ** 2 + (b - y) ** 2; if (d < best) { best = d; bx = a; by = b; id = hash(wrap(i + p, n), wrap(j + q, n), s + 13); } }
  let edge = 9;
  for (let q = -2; q <= 2; q += 1) for (let p = -2; p <= 2; p += 1) { const [a, b] = spot(i + p, j + q), dx = a - bx, dy = b - by, l = Math.hypot(dx, dy); if (l < 1e-6) continue; const d = ((bx + a) / 2 - x) * (dx / l) + ((by + b) / 2 - y) * (dy / l); if (d < edge) edge = d; }
  return [Math.max(0, edge), id];
}

async function hide() {
  const N = 1024, h = new Float32Array(N * N);
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    const u = x / N, v = y / N, wx = cloud(u, v, 5, 3) - 0.5, wy = cloud(u, v, 5, 23) - 0.5, fx = cloud(u, v, 16, 43) - 0.5, fy = cloud(u, v, 16, 63) - 0.5;
    // Soft cushions with broad, shallow valleys between them, large and small; the valleys come and go. No line is drawn
    // anywhere: a thin dark line on a skin reads as a crack.
    const [a] = cracks(u * 8 + wx * 1.7 + fx * 0.5, v * 8 + wy * 1.7 + fy * 0.5, 8, 101, 0.86), [b] = cracks(u * 21 + wx * 2.4 + fx * 1.2, v * 21 + wy * 2.4 + fy * 1.2, 21, 201, 0.90);
    const deep = 0.30 + 0.70 * smooth((cloud(u, v, 5, 83) - 0.36) * 3), fine = 0.25 + 0.75 * smooth((cloud(u, v, 7, 113) - 0.38) * 3);
    h[y * N + x] = 0.52 * (1 - deep * Math.exp(-((a / 0.21) ** 2))) + 0.30 * (1 - fine * Math.exp(-((b / 0.27) ** 2))) + 0.42 * (cloud(u, v, 13, 163) - 0.5) + 0.16 * (cloud(u, v, 44, 143) - 0.5);
  }
  const at = (x, y) => h[wrap(y, N) * N + wrap(x, N)], data = Buffer.alloc(N * N * 3); let low = 9, high = -9; for (const q of h) { low = Math.min(low, q); high = Math.max(high, q); }
  // Slope per dot, times what fits: the material knows the same number.
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const i = (y * N + x) * 3, sx = (at(x + 1, y) - at(x - 1, y)) / 2, sy = (at(x, y + 1) - at(x, y - 1)) / 2, put = (q) => Math.round(255 * clamp01(0.5 + q * 4.2)); data[i] = put(sx); data[i + 1] = put(sy); data[i + 2] = Math.round(255 * clamp01(0.36 + 0.64 * ((at(x, y) - low) / (high - low)))); }
  await sharp(data, { raw: { width: N, height: N, channels: 3 } }).jpeg({ quality: 84, chromaSubsampling: '4:4:4', mozjpeg: true }).toFile(out('gajraj_hide.jpg'));
  console.log('gajraj_hide.jpg', low.toFixed(2), high.toFixed(2));
}

/* ------------------------------------------------------ painted and woven -- */

const F = (n) => n.toFixed(1), PINK = '#e2457f', ROSE = '#f39ab8', WHITE = '#fff4e2', YELLOW = '#fbc02d', GREEN = '#3f9e63', BLUE = '#3aa0c8', ORANGE = '#ee7a28';
/** A petal from the middle out, round or pointed. */
const petal = (r0, r, w, tip) => `M0 ${F(-r0)} C ${F(w)} ${F(-r0 - (r - r0) * 0.3)}, ${F(w * (tip ? 0.8 : 1.15))} ${F(-r * (tip ? 0.8 : 0.99))}, 0 ${F(-r)} C ${F(-w * (tip ? 0.8 : 1.15))} ${F(-r * (tip ? 0.8 : 0.99))}, ${F(-w)} ${F(-r0 - (r - r0) * 0.3)}, 0 ${F(-r0)} Z`;
const ringOf = (n, x, y, r0, r, w, fill, line, turn = 0, tip = false, thick = 2.4) => Array.from({ length: n }, (_, i) => `<path d="${petal(r0, r, w, tip)}" transform="translate(${F(x)} ${F(y)}) rotate(${F((i / n) * 360 + turn)})" fill="${fill}" stroke="${line}" stroke-width="${thick}"/>`).join('');
const dot = (x, y, r, c) => `<circle cx="${F(x)}" cy="${F(y)}" r="${F(r)}" fill="${c}"/>`;
const dots = (x, y, R, n, r, c, turn = 0) => Array.from({ length: n }, (_, i) => dot(x + Math.sin((i / n + turn) * 6.2832) * R, y - Math.cos((i / n + turn) * 6.2832) * R, r, c)).join('');
const leaf = (x, y, long, turn, c = GREEN, line = WHITE) => `<g transform="translate(${F(x)} ${F(y)}) rotate(${F(turn)})"><path d="M0 0 C ${F(long * 0.42)} ${F(-long * 0.3)}, ${F(long * 0.3)} ${F(-long * 0.8)}, 0 ${F(-long)} C ${F(-long * 0.3)} ${F(-long * 0.8)}, ${F(-long * 0.42)} ${F(-long * 0.3)}, 0 0 Z" fill="${c}" stroke="${line}" stroke-width="2"/><path d="M0 ${F(-long * 0.12)} L0 ${F(-long * 0.82)}" stroke="${line}" stroke-width="1.6"/></g>`;
/** The small flower of five or more petals, and the large one with rings of them. */
const small = (x, y, r, c = PINK, heart = YELLOW, n = 6, turn = 0) => ringOf(n, x, y, r * 0.18, r, r * 0.42, c, WHITE, turn, false, Math.max(1.4, r * 0.09)) + dot(x, y, r * 0.27, heart) + dots(x, y, r * 0.27, 7, r * 0.05, ORANGE);
const large = (x, y, r) => ringOf(12, x, y, r * 0.5, r, r * 0.2, YELLOW, WHITE, 15, true) + ringOf(12, x, y, r * 0.34, r * 0.86, r * 0.21, PINK, WHITE) + ringOf(8, x, y, r * 0.16, r * 0.54, r * 0.19, ROSE, WHITE, 22) + dot(x, y, r * 0.2, YELLOW) + dots(x, y, r * 0.2, 10, r * 0.035, ORANGE) + dot(x, y, r * 0.09, ORANGE) + dots(x, y, r * 1.09, 24, r * 0.035, WHITE, 0.02);
const line = (d, c = WHITE, w = 3.4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** A line of dots along a curve given by points. */
const along = (points, gap, r, c) => { const o = []; let left = 0; for (let i = 1; i < points.length; i += 1) { const [a, b] = [points[i - 1], points[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let at = left; while (at < l) { o.push(dot(a[0] + ((b[0] - a[0]) * at) / l, a[1] + ((b[1] - a[1]) * at) / l, r, c)); at += gap; } left = at - l; } return o.join(''); };
const curve = (p) => { let d = `M${F(p[0][0])} ${F(p[0][1])}`; for (let i = 0; i < p.length - 1; i += 1) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)]; d += ` C${F(b[0] + (c[0] - a[0]) / 6)} ${F(b[1] + (c[1] - a[1]) / 6)} ${F(c[0] - (e[0] - b[0]) / 6)} ${F(c[1] - (e[1] - b[1]) / 6)} ${F(c[0])} ${F(c[1])}`; } return d; };

/** Left: forehead and trunk as seen from the front, .72 m by 1.92 m from y = .30 up. Right: an ear, its hinge at the left. */
async function paint() {
  const W = 1024, H = 1365, K = 711, X = (x) => (x + 0.36) * K, Y = (y) => (2.22 - y) * K; let s = '';
  // A large flower between the domes, a small vine over each dome, two leaves and a few dots under it. A hand's width round
  // his eyes and all of his cheeks stay bare: there his face must be read.
  for (const m of [1, -1]) {
    const x = (v) => X(m * v), vine = [[0.055, 1.985], [0.115, 2.065], [0.195, 2.075], [0.262, 2.025]].map(([a, b]) => [x(a), Y(b)]);
    s += line(curve(vine), GREEN, 7) + line(curve(vine), WHITE, 2.2);
    for (const [a, b, l, r] of [[0.095, 2.045, 28, -28], [0.150, 2.078, 27, 40], [0.225, 2.060, 26, 150]]) s += leaf(x(a), Y(b), l, m * r);
    s += small(x(0.140), Y(2.100), 27, WHITE, YELLOW, 6) + small(x(0.212), Y(2.082), 25, YELLOW, PINK, 6, 10) + small(x(0.274), Y(2.012), 21, PINK);
    s += along([[0.030, 1.795], [0.052, 1.765], [0.060, 1.730]].map(([a, b]) => [x(a), Y(b)]), 13, 4, WHITE);
    // The borders down the trunk come nearer to each other as it grows thin.
    const side = [[0.105, 1.50], [0.10, 1.4], [0.088, 1.25], [0.076, 1.1], [0.064, 0.95], [0.052, 0.8], [0.040, 0.7]].map(([a, b]) => [x(a), Y(b)]); s += line(curve(side), YELLOW, 4) + along(side.map(([a, b]) => [a + m * 7.5, b]), 13, 3.3, WHITE) + along(side.map(([a, b]) => [a - m * 8, b]), 19, 3, PINK);
  }
  s += large(X(0), Y(1.925), 70) + leaf(X(0), Y(1.826), 34, 180, BLUE) + leaf(X(-0.035), Y(1.836), 27, 205) + leaf(X(0.035), Y(1.836), 27, 155) + small(X(0), Y(1.735), 24, ORANGE, YELLOW, 8);
  // Down the trunk: a stem with flowers, each a little smaller.
  s += line(`M${F(X(0))} ${F(Y(1.70))} L${F(X(0))} ${F(Y(0.70))}`, GREEN, 5); let y = 1.655; const hue = [PINK, WHITE, YELLOW, PINK, WHITE, ORANGE, PINK, YELLOW, WHITE, PINK, YELLOW]; for (let i = 0; i < 10; i += 1) { const r = 41 - i * 2.7; for (const m of [1, -1]) s += leaf(X(0), Y(y) + r * 0.7, r * 0.95, m * 62, i % 2 ? BLUE : GREEN); s += small(X(0), Y(y), r, hue[i], i % 3 === 1 ? PINK : YELLOW, i % 2 ? 6 : 8, i * 9); y -= (r * 2.35) / K; }
  // The ear: a scalloped border along its rim, a vine and flowers in its middle.
  const U = (o) => 512 + 512 * (0.06 + 0.88 * (o / 0.51)), V = (d) => H * (0.05 + 0.9 * ((d + 0.08) / 0.78)), rim = [[0.14, -0.035], [0.27, -0.03], [0.385, 0.03], [0.425, 0.11], [0.42, 0.21], [0.375, 0.32], [0.31, 0.425], [0.24, 0.52], [0.175, 0.595]].map(([a, b]) => [U(a), V(b)]);
  s += line(curve(rim), PINK, 9) + line(curve(rim), WHITE, 3) + along(rim.map(([a, b]) => [a - 21, b + 3]), 24, 6.5, YELLOW) + along(rim.map(([a, b]) => [a - 38, b + 5]), 24, 4, WHITE);
  const inner = [[0.10, 0.42], [0.155, 0.33], [0.15, 0.22], [0.20, 0.12], [0.28, 0.08]].map(([a, b]) => [U(a), V(b)]); s += line(curve(inner), GREEN, 8) + line(curve(inner), WHITE, 2.4); for (const [a, b, l, r] of [[0.135, 0.37, 34, 40], [0.155, 0.30, 34, -60], [0.15, 0.26, 36, 60], [0.17, 0.17, 34, -50], [0.24, 0.095, 34, 10]]) s += leaf(U(a), V(b), l, r);
  s += small(U(0.225), V(0.20), 62, PINK, YELLOW, 8) + dots(U(0.225), V(0.20), 74, 18, 4.5, WHITE) + small(U(0.30), V(0.075), 35, YELLOW, PINK, 6) + small(U(0.155), V(0.40), 36, WHITE, ORANGE, 6) + small(U(0.115), V(0.475), 26, PINK, YELLOW, 6) + small(U(0.27), V(0.32), 28, WHITE, PINK, 6) + small(U(0.12), V(0.10), 30, ORANGE, YELLOW, 6);
  const { data } = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${s}</svg>`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  await sharp(await chalk(data, W, H), { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 88, alphaQuality: 90 }).toFile(out('gajraj_paint.webp')); console.log('gajraj_paint.webp');
}
/** By hand and with chalk: edges waver a little, the colour is thicker here and thinner there; empty places take the hue of what is near. */
async function chalk(d, W, H) {
  const o = Buffer.alloc(d.length); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const u = x / 256, v = y / 256, a = Math.round(x + 5 * (cloud(u, v, 24, 5) - 0.5)), b = Math.round(y + 5 * (cloud(u, v, 24, 25) - 0.5)), i = (y * W + x) * 4, j = (Math.max(0, Math.min(H - 1, b)) * W + Math.max(0, Math.min(W - 1, a))) * 4, k = 0.86 + 0.22 * cloud(u, v, 60, 45); o[i] = Math.min(255, d[j] * k); o[i + 1] = Math.min(255, d[j + 1] * k); o[i + 2] = Math.min(255, d[j + 2] * k); o[i + 3] = d[j + 3] * (0.80 + 0.2 * smooth((cloud(u, v, 90, 65) - 0.25) * 2.4)); }
  const raw = { raw: { width: W, height: H, channels: 4 } }, near = await sharp(o, raw).blur(7).raw().toBuffer(); for (let i = 0; i < o.length; i += 4) if (o[i + 3] < 40) { const q = near[i + 3] > 2 ? 1 : 0; for (let c = 0; c < 3; c += 1) o[i + c] = q ? near[i + c] : 226; } return o;
}

/** Half of the cloth: left is his tail's side, right his head's; the top lies on his back, the foot is the hem. Alpha says where the thread is gold. */
async function jhool() {
  const W = 1024, H = 1024, G = '#e9ad3c', D = '#b9791f', L = '#ffd878'; let s = `<rect width="${W}" height="${H}" fill="#9c1024"/>`, gold = '';
  const put = (x, both = true) => { s += x; if (both) gold += x; };
  // Rows of small woven drops.
  const drop = (x, y, r) => `<g transform="translate(${x} ${y})">${ringOf(5, 0, 0, r * 0.15, r, r * 0.4, G, D, 0, false, 1.5)}${dot(0, 0, r * 0.24, L)}</g>`; for (let j = 0; j < 9; j += 1) for (let i = 0; i < 12; i += 1) { const x = 60 + i * 86 + (j % 2) * 43, y = 40 + j * 78; if (Math.hypot(x - 512, (y - 440) * 1.1) < 235) continue; put(drop(x, y, 15)); }
  // The large round flower on his side.
  const c = [512, 440]; put(ringOf(24, ...c, 172, 214, 20, G, D, 0, true)); put(`<circle cx="${c[0]}" cy="${c[1]}" r="172" fill="#7d0a1b" stroke="${G}" stroke-width="9"/>`, false); gold += `<circle cx="${c[0]}" cy="${c[1]}" r="172" fill="none" stroke="${G}" stroke-width="9"/>`; put(dots(...c, 153, 40, 5.5, L)); put(ringOf(12, ...c, 62, 140, 27, '#e3417a', L, 0, false, 5), false); gold += ringOf(12, ...c, 62, 140, 27, 'none', L, 0, false, 5); put(ringOf(12, ...c, 40, 98, 18, G, D, 15, true)); put(ringOf(8, ...c, 14, 58, 17, '#1f8a5b', L, 0, false, 4), false); put(dot(...c, 20, L));
  // The border: green silk between gold bands, with flowers and small mirrors.
  const y0 = 806; put(`<rect x="0" y="${y0}" width="${W}" height="16" fill="${G}"/>`); put(`<rect x="0" y="${y0 + 16}" width="${W}" height="112" fill="#0f6a4a"/>`, false); put(`<rect x="0" y="${y0 + 128}" width="${W}" height="18" fill="${G}"/>`); for (let i = 0; i < 12; i += 1) { const x = 43 + i * 85.3; put(ringOf(8, x, y0 + 72, 8, 37, 12, i % 2 ? '#f0a21f' : '#e3417a', L, 0, false, 3), false); put(dot(x, y0 + 72, 11, L)); put(ringOf(4, x + 42.6, y0 + 72, 2, 22, 8, G, D, 45, true)); }
  for (let i = 0; i < 26; i += 1) put(dot(20 + i * 39.4, y0 - 16, 7, L));
  put(`<rect x="0" y="${y0 + 146}" width="${W}" height="30" fill="#c21a30"/>`, false);
  // The fringe at the very edge.
  for (let i = 0; i < 128; i += 1) put(`<rect x="${i * 8 + 0.6}" y="${y0 + 172}" width="6.6" height="60" fill="${i % 2 ? G : '#d1932c'}"/>`);
  const edge = (x) => { put(`<rect x="${x}" y="0" width="30" height="${H}" fill="${G}"/>`); for (let i = 0; i < 28; i += 1) put(dot(x + 15, 18 + i * 37, 7, '#d3204a'), false); }; edge(0); edge(W - 30);
  const svg = (body, back) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${back}${body}</svg>`)), a = await svg(s, '').removeAlpha().raw().toBuffer(), b = await svg(gold, '').ensureAlpha().raw().toBuffer(), o = Buffer.alloc(W * H * 4);
  // Velvet lies in soft light and dark; gold thread shows its weave.
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const i = y * W + x, g = b[i * 4 + 3] / 255, n = cloud(x / W, y / H, 9, 7), weave = 0.84 + 0.22 * (Math.sin(x * 1.7 + y * 0.55) * 0.5 + 0.5), k = g > 0.5 ? weave : 0.78 + 0.44 * n + 0.10 * (hash(x, y, 9) - 0.5); for (let c1 = 0; c1 < 3; c1 += 1) o[i * 4 + c1] = Math.min(255, a[i * 3 + c1] * k); o[i * 4 + 3] = Math.max(3, Math.round(g * 255)); }
  await sharp(o, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 84, alphaQuality: 80, exact: true }).toFile(out('gajraj_jhool.webp')); console.log('gajraj_jhool.webp');
}

/* ------------------------------------------------------------ the village -- */

const rnd = (i, k) => hash(Math.round(i), Math.round(k), 77), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), tint = (a, b, k) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join(',')})`; };
const draw = (W, H, body, defs = '') => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>${defs}</defs>${body}</svg>`));
/** Empty places take the hue of what is near them, or every edge would get a dark rim from afar. */
async function bled(img, W, H) { const d = await img.ensureAlpha().raw().toBuffer(), near = await sharp(d, { raw: { width: W, height: H, channels: 4 } }).blur(9).raw().toBuffer(); let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n += 1; } for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 60) { const q = near[i + 3] > 3; d[i] = q ? near[i] : r / n; d[i + 1] = q ? near[i + 1] : g / n; d[i + 2] = q ? near[i + 2] : b / n; } return d; }

/** Four photographs' worth of leaves: two sprays of neem, a head of gulmohar flowers, its feathered leaves with a few flowers. */
async function leaves() {
  const N = 512, W = N * 2; let s = '';
  // One neem leaf: narrow, bent like a sickle, light on the sunny side of its rib.
  const blade = (x, y, long, turn, k, a = '#2f5a1c', b = '#a5b83e') => { const c = tint(a, b, k), d = tint(a, b, Math.max(0, k - 0.22)), w = long * 0.17; return `<g transform="translate(${F(x)} ${F(y)}) rotate(${F(turn)})"><path d="M0 0 C ${F(w * 1.5)} ${F(-long * 0.25)}, ${F(w * 1.3)} ${F(-long * 0.7)}, ${F(w * 0.5)} ${F(-long)} C ${F(w * 0.2)} ${F(-long * 0.6)}, ${F(w * 0.15)} ${F(-long * 0.3)}, 0 0 Z" fill="${c}"/><path d="M0 0 C ${F(-w * 0.9)} ${F(-long * 0.25)}, ${F(-w * 0.9)} ${F(-long * 0.7)}, ${F(w * 0.5)} ${F(-long)} C ${F(w * 0.2)} ${F(-long * 0.6)}, ${F(w * 0.15)} ${F(-long * 0.3)}, 0 0 Z" fill="${d}"/></g>`; };
  const spray = (ox, oy, seed) => { let o = ''; for (let q = 0; q < 17; q += 1) { const a = -165 + (q / 16) * 330 + 16 * (rnd(q, seed) - 0.5), L = 150 + 78 * rnd(q, seed + 1), bend = 26 * (rnd(q, seed + 2) - 0.5), lit = 0.18 + 0.7 * rnd(q, seed + 3) * (0.6 + 0.4 * Math.cos((a / 180) * Math.PI)), cx = N / 2 + 26 * (rnd(q, seed + 4) - 0.5), cy = N / 2 + 26 * (rnd(q, seed + 5) - 0.5), n = 8, ang = (t) => ((a + bend * t) / 180) * Math.PI; let x = cx, y = cy, st = ''; for (let i = 0; i < n; i += 1) { const t = i / (n - 1), A = ang(t); x += Math.sin(A) * (L / n); y -= Math.cos(A) * (L / n); st += ` L${F(x)} ${F(y)}`; if (i > 0) for (const m of [1, -1]) o += blade(x, y, (54 - 18 * t) * (0.9 + 0.25 * rnd(i + q * 9, seed + 6)), (A / Math.PI) * 180 + m * (58 - 22 * t) + 12 * (rnd(i * m + q * 7, seed + 7) - 0.5), clamp01(lit + 0.35 * (rnd(i * 3 + q, seed + 8 + m) - 0.5))); } o += blade(x, y, 40, (ang(1) / Math.PI) * 180, clamp01(lit + 0.1)); o = `<path d="M${F(cx)} ${F(cy)}${st}" fill="none" stroke="#5a5a24" stroke-width="2.6"/>${o}`; } return `<g transform="translate(${ox} ${oy})">${o}</g>`; };
  s += spray(0, 0, 11) + spray(N, 0, 51);
  // Gulmohar: five scarlet petals with frilled edges, one of them pale and spotted; long threads; many heads close together.
  const bloomAt = (x, y, r, k, turn) => { let o = ''; for (let i = 0; i < 5; i += 1) { const a = turn + i * 72, c = i === 0 ? tint('#e8602c', '#ffd9a0', 0.4 + 0.3 * k) : tint('#8f1408', '#ff5a22', clamp01(k + 0.3 * (rnd(i + x, y) - 0.5))); o += `<g transform="translate(${F(x)} ${F(y)}) rotate(${F(a)})"><path d="M0 0 C ${F(-r * 0.12)} ${F(-r * 0.35)}, ${F(-r * 0.52)} ${F(-r * 0.55)}, ${F(-r * 0.40)} ${F(-r * 0.88)} C ${F(-r * 0.25)} ${F(-r * 1.02)}, ${F(-r * 0.12)} ${F(-r * 0.90)}, 0 ${F(-r * 1.0)} C ${F(r * 0.14)} ${F(-r * 0.90)}, ${F(r * 0.27)} ${F(-r * 1.02)}, ${F(r * 0.42)} ${F(-r * 0.86)} C ${F(r * 0.52)} ${F(-r * 0.55)}, ${F(r * 0.12)} ${F(-r * 0.35)}, 0 0 Z" fill="${c}"/><path d="M0 ${F(-r * 0.2)} L0 ${F(-r * 0.85)}" stroke="${tint('#6d0d06', '#c9341a', k)}" stroke-width="1.6"/></g>`; } for (let i = 0; i < 6; i += 1) { const a = (turn + 20 + i * 57) / 57.3; o += `<path d="M${F(x)} ${F(y)} q ${F(Math.sin(a) * r * 0.3)} ${F(-Math.cos(a) * r * 0.2)} ${F(Math.sin(a) * r * 0.55)} ${F(-Math.cos(a) * r * 0.55)}" stroke="#ffc46a" stroke-width="1.4" fill="none"/>`; } return o; };
  const feather = (x, y, long, turn, k) => { let o = `<g transform="translate(${F(x)} ${F(y)}) rotate(${F(turn)})"><path d="M0 0 Q ${F(long * 0.06)} ${F(-long * 0.5)} 0 ${F(-long)}" stroke="#6d7a2c" stroke-width="2" fill="none"/>`; for (let i = 1; i < 15; i += 1) { const t = i / 15, w = long * 0.30 * Math.sin(Math.PI * (0.12 + 0.82 * t)) ** 0.7; for (const m of [1, -1]) o += `<ellipse cx="${F(m * w * 0.5)}" cy="${F(-long * t - w * 0.2)}" rx="${F(w * 0.52)}" ry="${F(long * 0.022)}" transform="rotate(${F(-m * 24)} ${F(m * w * 0.5)} ${F(-long * t - w * 0.2)})" fill="${tint('#33561a', '#aec24a', clamp01(k + 0.3 * (rnd(i * m, long) - 0.5)))}"/>`; } return `${o}</g>`; };
  let h = ''; for (let i = 0; i < 9; i += 1) h += feather(N / 2, N / 2 + 10, 190 + 40 * rnd(i, 5), -160 + i * 40, 0.2 + 0.4 * rnd(i, 6)); for (let i = 0; i < 62; i += 1) { const a = i * 2.4, r = 176 * Math.sqrt(i / 62); h += bloomAt(N / 2 + Math.sin(a) * r, N / 2 - Math.cos(a) * r * 0.86, 34 + 13 * rnd(i, 8), clamp01(0.34 + 0.5 * rnd(i, 9) + 0.25 * Math.cos(a) * (r / 176)), 360 * rnd(i, 10)); } s += `<g transform="translate(0 ${N})">${h}</g>`;
  h = ''; for (let i = 0; i < 17; i += 1) h += feather(N / 2 + 30 * (rnd(i, 21) - 0.5), N / 2 + 30 * (rnd(i, 22) - 0.5), 170 + 64 * rnd(i, 23), i * 21.2 + 14 * rnd(i, 24), 0.15 + 0.65 * rnd(i, 25)); for (let i = 0; i < 13; i += 1) { const a = i * 2.4, r = 130 * Math.sqrt((i + 1) / 13); h += bloomAt(N / 2 + Math.sin(a) * r, N / 2 - Math.cos(a) * r, 30 + 10 * rnd(i, 28), 0.3 + 0.6 * rnd(i, 29), 360 * rnd(i, 30)); } s += `<g transform="translate(${N} ${N})">${h}</g>`;
  await sharp(await bled(draw(W, W, s), W, W), { raw: { width: W, height: W, channels: 4 } }).webp({ quality: 84, alphaQuality: 88, exact: true }).toFile(out('gajraj_leaves.webp')); console.log('gajraj_leaves.webp');
}

/** Clay with straw in it, smoothed by hand: light and dark of it, for every wall. */
const clayAt = (x, y, n = 512) => { const u = x / n, v = y / n, a = cloud(u, v, 4, 301), b = cloud(u, v, 17, 311), c = cloud(u * 1, v, 60, 321), sweep = 0.5 + 0.5 * Math.sin((v * 9 + 1.6 * cloud(u, v, 6, 331)) * 6.2832 + 3 * Math.sin(u * 6.2832)); return 0.80 + 0.20 * (a - 0.5) * 2 + 0.12 * (b - 0.5) * 2 + 0.10 * (c - 0.5) * 2 + 0.035 * sweep; };
/** Paint laid over clay: `body` is what is painted, thin where the brush was dry. */
async function painted(W, H, base, body, name, quality = 84, n = 512) { const a = await draw(W, H, `<rect width="${W}" height="${H}" fill="${base}"/>${body}`).removeAlpha().raw().toBuffer(), o = Buffer.alloc(W * H * 3), under = rgb(base); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const i = (y * W + x) * 3, k = clayAt(x, y, n), dry = smooth((cloud(x / n, y / n, 34, 341) - 0.60) * 6) * 0.42; for (let c = 0; c < 3; c += 1) o[i + c] = Math.max(0, Math.min(255, (a[i + c] * (1 - dry) + under[c] * dry) * k)); } await sharp(o, { raw: { width: W, height: H, channels: 3 } }).webp({ quality }).toFile(out(name)); console.log(name); }
const chalkRow = (y, step, W, one) => Array.from({ length: Math.round(W / step) }, (_, i) => `<g transform="translate(${F((i + 0.5) * step)} ${y})">${one(i)}</g>`).join('');

/** The low walls of the lane: two metres of ochre clay, red earth at the foot, white patterns drawn with the finger. */
async function wall() {
  const W = 1024, H = 512, LIME = '#f6ead4', RED = '#8e3a22'; let s = `<rect y="352" width="${W}" height="160" fill="${RED}"/><path d="M0 352 ${Array.from({ length: 33 }, (_, i) => `L${i * 32} ${F(350 + 5 * Math.sin(i * 1.9) * (i % 32 ? 1 : 0))}`).join(' ')} L${W} 352 L${W} 366 L0 366 Z" fill="${LIME}"/>`;
  // Under the line: triangles; over it: a row of peacocks' eyes, vines and small elephants of dots.
  s += chalkRow(420, 64, W, (i) => (i % 2 ? `<path d="M-24 26 L0 -28 L24 26 Z" fill="none" stroke="${LIME}" stroke-width="5"/><circle r="5" cy="10" fill="${LIME}"/>` : `<path d="M-20 -20 L0 24 L20 -20" fill="none" stroke="${LIME}" stroke-width="4"/><circle r="5" cy="-14" fill="${LIME}"/>`));
  s += chalkRow(474, 32, W, () => `<circle r="4.5" fill="${LIME}"/>`);
  s += chalkRow(262, 256, W, (i) => (i % 2 ? `${ringOf(10, 0, 0, 14, 52, 13, 'none', LIME, 0, false, 4.5)}<circle r="9" fill="${LIME}"/>${dots(0, 0, 66, 20, 4, LIME)}` : `<g fill="none" stroke="${LIME}" stroke-width="5" stroke-linecap="round"><path d="M0 62 C -8 20, 8 -10, 0 -62"/>${[-1, 1].map((m) => [40, 14, -12, -36].map((y, j) => `<path d="M0 ${y} q ${m * 26} -6 ${m * (40 - j * 5)} -30 q ${m * -26} 4 ${m * (-40 + j * 5)} 30"/>`).join('')).join('')}</g><circle cy="-70" r="8" fill="${LIME}"/>`));
  s += `<path d="M0 150 ${Array.from({ length: 65 }, (_, i) => `L${i * 16} ${F(150 + 11 * Math.sin((i / 64) * 6.2832 * 8))}`).join(' ')}" fill="none" stroke="${LIME}" stroke-width="4.5"/>` + chalkRow(150, 64, W, (i) => `<circle cx="16" cy="${i % 1 ? 12 : 13}" r="4" fill="${LIME}"/><circle cx="-16" cy="-13" r="4" fill="${LIME}"/>`);
  await painted(W, H, '#c9965c', s, 'gajraj_wall.webp');
}

/** The front of the house: 4.4 m by 2.3 m, a soft indigo wash gone pale in the sun, one band of petals round door and window, red earth at the foot. Where a child's face stands before it the wall is plain. */
async function ghar() {
  const W = 1024, H = 536, K = W / 4.4, LIME = '#cfd8e6', INDIGO = '#6783b3', RED = '#a9604a', PALE = '#d9b7a2', X = (x) => (x + 2.2) * K, Y = (y) => (2.3 - y) * K; let s = `<rect y="${F(Y(0.36))}" width="${W}" height="${H}" fill="${RED}"/><rect y="${F(Y(0.385))}" width="${W}" height="6" fill="${PALE}"/>` + chalkRow(Y(0.10), 26, W, () => `<circle r="3" fill="${PALE}"/>`);
  const frame = (x0, x1, y0, y1) => { let o = `<rect x="${F(X(x0) - 11)}" y="${F(Y(y1) - 11)}" width="${F((x1 - x0) * K + 22)}" height="${F((y1 - y0) * K + 22)}" fill="none" stroke="${LIME}" stroke-width="4"/>`; const go = (a, b, c, d) => { const l = Math.hypot(c - a, d - b), n = Math.round(l / 25); for (let i = 0; i < n; i += 1) { const t = (i + 0.5) / n; o += small(a + (c - a) * t, b + (d - b) * t, 8.2, LIME, '#e6c27c', 6).replaceAll('stroke="#fff4e2"', `stroke="${INDIGO}"`); } }; const p = 23; go(X(x0) - p, Y(y0), X(x0) - p, Y(y1) - p); go(X(x1) + p, Y(y0), X(x1) + p, Y(y1) - p); go(X(x0), Y(y1) - p, X(x1), Y(y1) - p); return o; };
  s += frame(-1.02, -0.12, 0.36, 1.78) + frame(0.92, 1.62, 0.92, 1.66) + `<rect x="${F(X(0.92) - 30)}" y="${F(Y(0.92) + 8)}" width="${F(0.70 * K + 60)}" height="5" fill="${LIME}"/>`;
  s += ringOf(16, X(-1.64), Y(1.52), 22, 42, 5, 'none', LIME, 0, true, 2.6) + `<circle cx="${F(X(-1.64))}" cy="${F(Y(1.52))}" r="19" fill="none" stroke="${LIME}" stroke-width="3.4"/>` + dot(X(-1.64), Y(1.52), 8, LIME) + `<rect y="${F(Y(2.0))}" width="${W}" height="3" fill="${LIME}"/>`;
  await painted(W, H, INDIGO, s, 'gajraj_ghar.webp', 86);
}

/** Before the step: a rangoli of coloured powder. And one marigold, seen from any side. */
async function small2() {
  const N = 512, c = N / 2; let s = `<circle cx="${c}" cy="${c}" r="236" fill="none" stroke="#fff6e8" stroke-width="9"/>` + dots(c, c, 222, 40, 6.5, '#ffd23c') + ringOf(16, c, c, 150, 214, 26, '#e7356f', '#fff6e8', 0, false, 5) + `<circle cx="${c}" cy="${c}" r="152" fill="#f7a81b" stroke="#fff6e8" stroke-width="7"/>` + ringOf(16, c, c, 92, 146, 19, '#d8301f', '#fff6e8', 11, true, 4) + `<circle cx="${c}" cy="${c}" r="94" fill="#1d8f7a" stroke="#fff6e8" stroke-width="6"/>` + ringOf(8, c, c, 20, 88, 27, '#fff0d8', '#e7356f', 0, false, 5) + ringOf(8, c, c, 12, 50, 13, '#f7a81b', '#fff6e8', 22, false, 3) + dot(c, c, 17, '#e7356f'); const d = await draw(N, N, s).ensureAlpha().raw().toBuffer(); for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const i = (y * N + x) * 4, k = 0.82 + 0.3 * hash(x, y, 5) * cloud(x / N, y / N, 30, 7); for (let q = 0; q < 3; q += 1) d[i + q] = Math.min(255, d[i + q] * k); d[i + 3] *= 0.62 + 0.38 * smooth((hash(x, y, 15) * 0.4 + cloud(x / N, y / N, 48, 27) - 0.36) * 4); }
  await sharp(d, { raw: { width: N, height: N, channels: 4 } }).webp({ quality: 86, alphaQuality: 90 }).toFile(out('gajraj_rangoli.webp')); console.log('gajraj_rangoli.webp');
  // Left the marigold: many rows of small ruffled petals, each with a wavy end, deep orange between them, the light on its
  // upper left, its rim ragged. Right two mango leaves on one stalk.
  const M = 256, o = M / 2; let m = `<circle cx="${o}" cy="${o}" r="76" fill="#7c2a02"/>`;
  for (let r = 0; r < 10; r += 1) { const k = r / 9, R = 103 * (1 - k) ** 0.86 + 7, n = Math.max(4, Math.round(31 * (1 - k) + 4)); for (let i = 0; i < n; i += 1) { const own = r * 40 + i, a = ((i + 0.5 * (r % 2) + 0.5 * (rnd(own, 1) - 0.5)) / n) * 360, long = R * (0.86 + 0.22 * rnd(own, 2)), w = (15.5 - 6.5 * k) * (0.8 + 0.5 * rnd(own, 3)), side = Math.cos(((a + 42) / 180) * Math.PI), lit = clamp01(0.40 + 0.34 * side * (1 - 0.5 * k) + 0.20 * k + 0.26 * (rnd(own, 4) - 0.5)), deep = Math.max(0, long - 34);
    // The end of a petal is a small frill of four waves.
    const f = (q, up) => `${F(w * q)} ${F(-long * up)}`; m += `<g transform="translate(${o} ${o}) rotate(${F(a)}) skewX(${F(14 * (rnd(own, 5) - 0.5))})"><path d="M0 ${F(-deep)} C ${f(0.7, 0.80)} ${f(1.15, 0.90)} ${f(1.0, 0.97)} Q ${f(0.82, 1.045)} ${f(0.55, 0.985)} Q ${f(0.30, 1.075)} ${f(0.02, 1.0)} Q ${f(-0.28, 1.08)} ${f(-0.52, 0.985)} Q ${f(-0.85, 1.04)} ${f(-1.0, 0.96)} C ${f(-1.15, 0.90)} ${f(-0.7, 0.80)} 0 ${F(-deep)} Z" fill="${tint('#a83c00', '#ffc526', lit)}" stroke="${tint('#6d2000', '#d87404', lit)}" stroke-width="1.7"/><path d="M0 ${F(-deep - 8)} L${F(w * 0.1)} ${F(-long * 0.93)}" stroke="${tint('#8a2e00', '#f09a10', lit)}" stroke-width="1.5"/></g>`; } }
  const mango = (turn, k) => { const a = tint('#2c5a18', '#7ea53a', k), b = tint('#1d4212', '#5c8a2a', k); return `<g transform="translate(${M + 128} 22) rotate(${turn})"><path d="M0 0 C 34 40, 38 130, 4 222 C 2 150, 2 70, 0 0 Z" fill="${a}"/><path d="M0 0 C -34 40, -34 130, 4 222 C 2 150, 2 70, 0 0 Z" fill="${b}"/><path d="M0 0 C 2 70, 2 150, 4 218" fill="none" stroke="#b9cc78" stroke-width="3"/>${Array.from({ length: 8 }, (_, i) => `<path d="M2 ${30 + i * 19} q 10 3 ${20 - Math.abs(i - 3) * 2.6} 16 M2 ${30 + i * 19} q -10 3 ${-19 + Math.abs(i - 3) * 2.6} 16" fill="none" stroke="#9fb865" stroke-opacity=".5" stroke-width="1.5"/>`).join('')}</g>`; }; m += mango(17, 0.35) + mango(-15, 0.75);
  await sharp(await bled(draw(M * 2, M, m), M * 2, M), { raw: { width: M * 2, height: M, channels: 4 } }).webp({ quality: 88, exact: true }).toFile(out('gajraj_genda.webp')); console.log('gajraj_genda.webp');
}

/** The far side of the fields: three rows of trees in golden haze, palms, a few roofs and the white tower of a temple. It repeats all round. */
async function far() {
  const W = 2048, H = 256, d = new Float32Array(W * H * 4), haze = [1.0, 0.80, 0.55];
  const puff = (x, y, r, c0, c1, fade) => { for (let j = Math.floor(-r); j <= r; j += 1) for (let i = Math.floor(-r); i <= r; i += 1) { const u = i / r, v = j / r, e = u * u + v * v; if (e >= 1) continue; const Y = Math.round(y + j), X1 = wrap(Math.round(x + i), W); if (Y < 0 || Y >= H) continue; const lit = clamp01(0.42 - 0.52 * u - 0.55 * v + 0.35 * (hash(X1, Y, 3) - 0.5)), k = (Y * W + X1) * 4, a = clamp01((1 - e) * 5); for (let c = 0; c < 3; c += 1) { const h = (c0[c] + (c1[c] - c0[c]) * lit); d[k + c] = d[k + c] * (1 - a) + (h * (1 - fade) + haze[c] * fade) * a; } d[k + 3] = Math.max(d[k + 3], a); } };
  const tree = (x, foot, tall, wide, c0, c1, fade, seed) => { for (let i = 0; i < 90; i += 1) { const a = rnd(i, seed) * 6.2832, q = Math.sqrt(rnd(i, seed + 1)), px = x + Math.cos(a) * q * wide, py = foot - tall * (0.62 + 0.36 * Math.sin(a) * q), k = i / 90; puff(px, py + (1 - k) * 4, (0.16 + 0.12 * rnd(i, seed + 2)) * wide * 0.8 + 1.4, c0, c1, fade); } };
  const palm = (x, foot, tall, fade, seed) => { const c0 = [0.12, 0.14, 0.06], c1 = [0.62, 0.55, 0.20]; for (let i = 0; i < tall; i += 1) puff(x + 5 * Math.sin((i / tall) * 1.4 + seed), foot - i, 1.7, [0.24, 0.16, 0.10], [0.75, 0.52, 0.30], fade); const tx = x + 5 * Math.sin(1.4 + seed), ty = foot - tall; for (let l = 0; l < 13; l += 1) { const a = (l / 13) * 6.2832 + seed, L = 20 + 6 * rnd(l, seed); for (let i = 0; i < L; i += 1) { const t = i / L, X1 = tx + Math.cos(a) * i, Y = ty + Math.sin(a) * i * 0.5 - 7 * Math.sin(t * 2.2) + 15 * t * t; puff(X1, Y, 2.6 * (1 - t * 0.7), c0, c1, fade); } } };
  const block = (x0, x1, y0, y1, c, fade) => { for (let y = Math.round(y0); y < y1; y += 1) for (let x = Math.round(x0); x < x1; x += 1) { const k = (Math.max(0, Math.min(H - 1, y)) * W + wrap(x, W)) * 4, s = x < x0 + (x1 - x0) * 0.62 ? 1.08 : 0.72; for (let q = 0; q < 3; q += 1) d[k + q] = Math.min(1, c[q] * s) * (1 - fade) + haze[q] * fade; d[k + 3] = 1; } };
  const roof = (x, foot, w, h, c, fade) => { block(x - w * 0.42, x + w * 0.42, foot - h * 0.6, foot, c, fade); for (let i = 0; i < h * 0.55; i += 1) block(x - w * 0.55 + i * 0.7, x + w * 0.55 - i * 0.7, foot - h * 0.6 - i, foot - h * 0.6 - i + 1, [0.62, 0.30, 0.18], fade); };
  const temple = (x, foot, fade) => { block(x - 15, x + 15, foot - 34, foot, [0.98, 0.92, 0.82], fade); for (let i = 0; i < 74; i += 1) { const t = i / 74, w = 14 * (1 - t ** 1.7) + 1.4; block(x - w, x + w, foot - 34 - i, foot - 33 - i, i % 9 < 2 ? [0.80, 0.70, 0.58] : [1.0, 0.94, 0.84], fade); } block(x - 1, x + 1, foot - 122, foot - 106, [0.95, 0.72, 0.2], fade * 0.5); for (let i = 0; i < 12; i += 1) block(x + 1, x + 13 - i, foot - 122 + i * 0.7, foot - 121 + i * 0.7, [0.95, 0.40, 0.08], fade * 0.5); };
  const g0 = [0.10, 0.15, 0.05], g1 = [0.62, 0.60, 0.20], base = 222;
  for (let i = 0; i < 70; i += 1) tree((i + rnd(i, 1)) * (W / 70), base - 12, 26 + 26 * rnd(i, 2), 17 + 15 * rnd(i, 3), g0, g1, 0.66 + 0.06 * rnd(i, 4), i * 5 + 1000);
  temple(1130, base - 6, 0.34); for (const [x, t] of [[250, 92], [285, 74], [770, 88], [1330, 96], [1362, 70], [1720, 84], [1905, 78]]) palm(x, base - 6, t, 0.42, x);
  for (let i = 0; i < 34; i += 1) tree((i + 0.2 + 0.8 * rnd(i, 11)) * (W / 34), base - 4, 34 + 34 * rnd(i, 12), 22 + 22 * rnd(i, 13), g0, g1, 0.44 + 0.06 * rnd(i, 14), i * 5 + 3000);
  for (const [x, w, h] of [[430, 70, 44], [505, 56, 38], [935, 66, 42], [1230, 60, 40], [1560, 74, 44], [1640, 58, 38]]) roof(x, base + 6, w, h, [[0.90, 0.78, 0.58], [0.72, 0.80, 0.86], [0.94, 0.86, 0.72]][x % 3], 0.34);
  for (let i = 0; i < 26; i += 1) if (![5, 6, 11, 12, 15, 19, 20].includes(i)) tree((i + rnd(i, 21)) * (W / 26), base + 8, 30 + 26 * rnd(i, 22), 24 + 20 * rnd(i, 23), g0, g1, 0.26 + 0.05 * rnd(i, 24), i * 5 + 5000);
  const o = Buffer.alloc(W * H * 4); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const k = (y * W + x) * 4, a = y > base - 4 ? Math.max(d[k + 3], smooth((y - base + 4) / 8)) : d[k + 3], low = smooth((y - base + 18) / 26); for (let c = 0; c < 3; c += 1) { const f = [0.86, 0.68, 0.36][c], v = d[k + 3] > 0.02 ? d[k + c] : f; o[k + c] = Math.round(255 * clamp01(v * (1 - low * 0.75) + f * low * 0.75)); } o[k + 3] = Math.round(255 * clamp01(a)); }
  const f2 = await sharp(o, { raw: { width: W, height: H, channels: 4 } }).blur(0.7).raw().toBuffer(); await sharp(f2, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 86, alphaQuality: 90, exact: false }).toFile(out('gajraj_far.webp')); console.log('gajraj_far.webp');
}

/** The straw of a roof: thousands of stalks that lie one over the other, a tile that repeats both ways. */
async function straw() {
  const N = 512, tones = ['#7a5a30', '#94703d', '#b08a4e', '#c9a262', '#e0bd7c', '#6a4b26', '#a57f45'], line = []; for (let i = 0; i < 2600; i += 1) { const r = (k) => hash(i, k, 77), x = r(1) * N, y = r(2) * N, long = 50 + 130 * r(3), lean = (r(4) - 0.5) * 16, wide = 1.4 + 2.4 * r(5), tone = i < 700 ? tones[[0, 5, 6][i % 3]] : tones[Math.floor(r(6) * tones.length)]; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { if (x + dx < -20 || x + dx > N + 20 || y + dy < -long || y + dy > N) continue; line.push(`<path d="M${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}l${lean.toFixed(1)} ${long.toFixed(1)}" stroke="#2c1b0c" stroke-opacity=".45" stroke-width="${(wide + 1.6).toFixed(1)}"/><path d="M${(x + dx - 0.6).toFixed(1)} ${(y + dy).toFixed(1)}l${lean.toFixed(1)} ${long.toFixed(1)}" stroke="${tone}" stroke-width="${wide.toFixed(1)}"/>`); } }
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}"><rect width="${N}" height="${N}" fill="#5a3f20"/><g fill="none" stroke-linecap="round">${line.join('')}</g></svg>`)).webp({ quality: 74 }).toFile(out('gajraj_straw.webp')); console.log('gajraj_straw.webp');
}

const all = { hide, paint, jhool, leaves, wall, ghar, small: small2, far, straw };
for (const [name, make] of Object.entries(all)) if (!only || only === name) await make();
