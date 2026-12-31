#!/usr/bin/env node
/**
 * Carves the letters of "Three-letter words" (app/src/builders/nauka-akshar.js) out of wood: every letter one solid with round edges.
 *
 *   node tools/build/nauka-akshar.js        writes app/assets/textures/nauka_akshar.bin (the solids) and nauka_akshar.webp (the carving of their faces)
 *
 * The outlines are those of Noto Sans Devanagari in lib/fonts/letters-3d.json, the same the browser writes with, made a little fatter all round. The top
 * line of a letter is cut straight where the next letter begins (x = 0 and x = its advance), so that letters put side by side at their advances have ONE
 * top line, without a seam and without two solids in one place.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

import { FONTS_DIR, TEXTURES_DIR } from '../lib/paths.js';
import { writeLists } from './nauka-file.js';

export const LETTERS = [...'कमलनबतखगरशहदभव'];
/** In em: how much fatter than the font, how thick the wood, how wide the round edge, how wide the bright rim before the painted face. */
export const FAT = 0.022, DEEP = 0.17, ROUND = 0.02, RIM = 0.001;
const font = JSON.parse(await fs.readFile(path.join(FONTS_DIR, 'letters-3d.json'), 'utf8')), EM = font.unitsPerEm;
const R = 640, X0 = -0.14, Y0 = -0.24, W = Math.round(1.12 * R), H = Math.round(0.98 * R), CELL = 256, COLS = 4, ROWS = 4;
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); };

function lines(commands) {
  const out = []; let pen = null, start = null; const to = (p) => { if (pen && (p[0] !== pen[0] || p[1] !== pen[1])) out.push([pen, p]); pen = p; };
  for (const c of commands) {
    const [k, ...n] = Array.isArray(c) ? c : [c.type, ...[c.x1, c.y1, c.x, c.y].filter((v) => v !== undefined)], q = n.map((v, i) => (i % 2 ? -v : v) / EM);
    if (k === 'M') { if (start) to(start); pen = null; start = q; pen = q; } else if (k === 'L') to(q); else if (k === 'Q') { const a = pen; for (let i = 1; i <= 14; i += 1) { const t = i / 14, m = 1 - t; to([m * m * a[0] + 2 * m * t * q[0] + t * t * q[2], m * m * a[1] + 2 * m * t * q[1] + t * t * q[3]]); } } else if (k === 'Z') { to(start); }
  } if (start) to(start); return out;
}
/** How much of every little square is inside (0 to 1): 4 lines a square, each measured exactly. */
function cover(edges) {
  const a = new Float32Array(W * H), S = 4; for (let j = 0; j < H * S; j += 1) {
    const y = Y0 + (j + 0.5) / (R * S), hits = []; for (const [p, q] of edges) if ((p[1] <= y) !== (q[1] <= y)) hits.push([p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]), q[1] > p[1] ? 1 : -1]); hits.sort((m, n) => m[0] - n[0]);
    let wind = 0; for (let i = 0; i < hits.length - 1; i += 1) { wind += hits[i][1]; if (!wind) continue; const from = (hits[i][0] - X0) * R, till = (hits[i + 1][0] - X0) * R, row = Math.floor(j / S) * W; for (let x = Math.max(0, Math.floor(from)); x < Math.min(W, till); x += 1) a[row + x] += Math.max(0, Math.min(x + 1, till) - Math.max(x, from)) / S; }
  } return a;
}
function edt(grid) {
  const one = (f, n) => { const d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < n; q += 1) { let s; do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (2 * (q - r)); } while (s <= z[k] && (k -= 1) > -1); k += 1; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < n; q += 1) { while (z[k + 1] < q) k += 1; d[q] = f[v[k]] + (q - v[k]) ** 2; } return d; };
  for (let x = 0; x < W; x += 1) { const f = new Float64Array(H); for (let y = 0; y < H; y += 1) f[y] = grid[y * W + x]; const d = one(f, H); for (let y = 0; y < H; y += 1) grid[y * W + x] = d[y]; } for (let y = 0; y < H; y += 1) { const d = one(grid.subarray(y * W, y * W + W), W); grid.set(d, y * W); } return grid;
}
/** Distance to the edge in em, more than nothing inside. */
function field(a) { const far = 1e12, out = new Float64Array(W * H), inn = new Float64Array(W * H); for (let i = 0; i < a.length; i += 1) { const c = clamp(a[i], 0, 1); out[i] = c >= 0.999 ? 0 : c <= 0.001 ? far : Math.max(0, 0.5 - c) ** 2; inn[i] = c <= 0.001 ? 0 : c >= 0.999 ? far : Math.max(0, c - 0.5) ** 2; } edt(out); edt(inn); const d = new Float32Array(W * H); for (let i = 0; i < d.length; i += 1) d[i] = (Math.sqrt(inn[i]) - Math.sqrt(out[i])) / R; return d; }
function blur(f, s) { const r = Math.ceil(s * 3), k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * s * s))), sum = k.reduce((p, q) => p + q), g = new Float32Array(f.length), h = new Float32Array(f.length); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { let v = 0; for (let i = -r; i <= r; i += 1) v += f[y * W + clamp(x + i, 0, W - 1)] * k[i + r]; g[y * W + x] = v / sum; } for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { let v = 0; for (let i = -r; i <= r; i += 1) v += g[clamp(y + i, 0, H - 1) * W + x] * k[i + r]; h[y * W + x] = v / sum; } return h; }
const reader = (f) => (x, y) => { const u = clamp((x - X0) * R - 0.5, 0, W - 1.001), v = clamp((y - Y0) * R - 0.5, 0, H - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return mix(mix(f[j * W + i], f[j * W + i + 1], a), mix(f[(j + 1) * W + i], f[(j + 1) * W + i + 1], a), b); };

/** The lines where `f` is nothing, walked with the inside on the left. */
function contours(f) {
  const at = new Map(), key = (i, j, s) => (j * W + i) * 2 + s, P = new Map(), put = (k, i, j, s) => { if (!P.has(k)) { const a = f[j * W + i], b = s ? f[(j + 1) * W + i] : f[j * W + i + 1], t = a / (a - b); P.set(k, [X0 + (i + 0.5 + (s ? 0 : t)) / R, Y0 + (j + 0.5 + (s ? t : 0)) / R]); } return k; };
  for (let j = 0; j < H - 1; j += 1) for (let i = 0; i < W - 1; i += 1) { const a = f[j * W + i] > 0, b = f[j * W + i + 1] > 0, c = f[(j + 1) * W + i + 1] > 0, d = f[(j + 1) * W + i] > 0, n = a + b + c + d; if (n === 0 || n === 4) continue; const lo = () => put(key(i, j, 0), i, j, 0), hi = () => put(key(i, j + 1, 0), i, j + 1, 0), le = () => put(key(i, j, 1), i, j, 1), ri = () => put(key(i + 1, j, 1), i + 1, j, 1), go = (p, q) => at.set(p, q);
    const code = a + 2 * b + 4 * c + 8 * d; switch (code) { case 1: go(lo(), le()); break; case 2: go(ri(), lo()); break; case 3: go(ri(), le()); break; case 4: go(hi(), ri()); break; case 5: go(lo(), le()); go(hi(), ri()); break; case 6: go(hi(), lo()); break; case 7: go(hi(), le()); break; case 8: go(le(), hi()); break; case 9: go(lo(), hi()); break; case 10: go(ri(), lo()); go(le(), hi()); break; case 11: go(ri(), hi()); break; case 12: go(le(), ri()); break; case 13: go(lo(), ri()); break; case 14: go(le(), lo()); break; default: } }
  const loops = []; while (at.size) { const first = at.keys().next().value; let k = first; const loop = []; while (at.has(k)) { loop.push(P.get(k)); const n = at.get(k); at.delete(k); k = n; } if (loop.length > 30) loops.push(loop); } return loops;
}
/** As few points as show the same line within `e` em, and none farther apart than `most`. */
function fewer(loop, e, most) {
  const n = loop.length; let far = 0, k = 0; for (let i = 0; i < n; i += 1) { const d = Math.hypot(loop[i][0] - loop[0][0], loop[i][1] - loop[0][1]); if (d > far) { far = d; k = i; } } const keep = new Set([0, k]), walk = (a, b) => { const p = loop[a % n], q = loop[b % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; let m = 0, w = -1; for (let i = a + 1; i < b; i += 1) { const r = loop[i % n], d = Math.abs((r[0] - p[0]) * dy - (r[1] - p[1]) * dx) / l; if (d > m) { m = d; w = i; } } if (w > 0 && (m > e || l > most)) { const c = m > e ? w : Math.round((a + b) / 2); keep.add(c % n); walk(a, c); walk(c, b); } }; walk(0, k); walk(k, n); return [...keep].sort((a, b) => a - b).map((i) => loop[i]);
}
/** Triangles over a flat shape with holes: `flat` x, y, x, y …, `starts` where each hole begins. A hole is joined to the outside by a bridge, then ears are cut, the roundest first. */
function earcut(flat, starts) {
  const P = (i) => [flat[2 * i], flat[2 * i + 1]], turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), n = flat.length / 2, parts = [0, ...starts].map((from, k, all) => Array.from({ length: (all[k + 1] ?? n) - from }, (_, i) => from + i)); let [ring, ...holes] = parts;
  const meet = (a, b, c, d) => { const [p, q, r, s] = [turn(a, b, c), turn(a, b, d), turn(c, d, a), turn(c, d, b)]; return p * q < 0 && r * s < 0; };
  holes.sort((h, g) => Math.max(...g.map((i) => P(i)[0])) - Math.max(...h.map((i) => P(i)[0])));
  for (const h of holes) { let best = null; for (let i = 0; i < ring.length; i += 1) for (let j = 0; j < h.length; j += 1) { const a = P(ring[i]), b = P(h[j]), d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (best && d >= best.d) continue; const cuts = [ring, h, ...holes.filter((o) => o !== h)].some((l) => l.some((p, k) => { const q = l[(k + 1) % l.length]; return p !== ring[i] && q !== ring[i] && p !== h[j] && q !== h[j] && meet(a, b, P(p), P(q)); })); if (!cuts) best = { d, i, j }; } const { i, j } = best; ring = [...ring.slice(0, i + 1), ...h.slice(j), ...h.slice(0, j + 1), ...ring.slice(i)]; }
  const out = [], A = () => ring.reduce((s, p, i) => { const [a, b] = [P(p), P(ring[(i + 1) % ring.length])]; return s + a[0] * b[1] - b[0] * a[1]; }, 0); const way = Math.sign(A()); let guard = 0;
  while (ring.length > 3 && (guard += 1) < 5000) { let best = null; for (let i = 0; i < ring.length; i += 1) { const ids = [ring[(i + ring.length - 1) % ring.length], ring[i], ring[(i + 1) % ring.length]], [a, b, c] = ids.map(P), t = turn(a, b, c) * way; if (t <= 1e-9) continue; const longest = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(a[0] - c[0], a[1] - c[1])), good = t / longest ** 2; if (best && good <= best.good) continue; if (ring.some((q) => { if (ids.includes(q)) return false; const p = P(q); if ([a, b, c].some((e) => Math.hypot(e[0] - p[0], e[1] - p[1]) < 1e-9)) return false; return turn(a, b, p) * way >= 0 && turn(b, c, p) * way >= 0 && turn(c, a, p) * way >= 0; })) continue; best = { i, good, ids }; } if (!best) { let i = ring.findIndex((q, k) => Math.abs(turn(P(ring[(k + ring.length - 1) % ring.length]), P(q), P(ring[(k + 1) % ring.length]))) <= 1e-9); if (i < 0) i = 0; ring.splice(i, 1); continue; } out.push(...best.ids); ring.splice(best.i, 1); }
  if (ring.length === 3) out.push(...ring); return out;
}

const arrays = [], head = { em: 1, fat: FAT, deep: DEEP, round: ROUND, rim: RIM, letters: {}, cell: { cols: COLS, rows: ROWS, x0: 0, y0: 0, wide: 0 } }, sheet = Buffer.alloc(CELL * COLS * CELL * ROWS * 3, 128); let all = 0;
const CX = -0.1, CY = -0.2, CW = 1.0; head.cell.x0 = CX; head.cell.y0 = CY; head.cell.wide = CW;
LETTERS.forEach((ch, n) => {
  const g = font.glyphs[ch], adv = g.advance / EM, edges = lines(g.commands), raw = reader(field(cover(edges)));
  /* where its top line meets the neighbours: on the right always, on the left where there is one */ const run = (x) => { let lo = null, hi = null; for (let y = 0.7; y > 0.3; y -= 0.0005) { const on = raw(x, y) > 0; if (on && hi === null) hi = y; if (!on && hi !== null) { lo = y; break; } } return hi === null || hi - lo > 0.15 ? null : [lo, hi]; };
  const right = run(adv - 0.004), left = run(0.006), box = (x0, x1, [y0, y1]) => [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]].map((e) => e), sign = (() => { let a = 0; for (const [p, q] of edges) a += p[0] * q[1] - q[0] * p[1]; return a > 0; })(), turned = (es) => (sign ? es : es.map(([p, q]) => [q, p]));
  const long = [...edges, ...(right ? turned(box(adv - 0.05, adv + 0.2, right)) : []), ...(left ? turned(box(-0.2, 0.05, left)) : [])], d0 = field(cover(long)), wide = blur(d0, 1.1); for (let i = 0; i < wide.length; i += 1) wide[i] += FAT; const D = reader(wide);
  /* cut straight at the neighbours, only the top line */ const cut = Float32Array.from(wide), band = (right ?? left)[0] - FAT - 0.03; for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const x = X0 + (i + 0.5) / R, y = Y0 + (j + 0.5) / R; if (y < band) continue; if (right) cut[j * W + i] = Math.min(cut[j * W + i], adv - x); if (left) cut[j * W + i] = Math.min(cut[j * W + i], x); }
  /* once for the river, once with few corners for the small words of the last picture */ for (const [tag, close, most, bow] of [['', 0.0009, 0.075, [1, 0.5, 0]], ['small', 0.0030, 0.30, [1, 0]]]) {
  const loops = contours(cut).map((l) => { const q = fewer(l, close, most); return q.map(([x, y]) => [left && Math.abs(x) < 0.0012 && y > band ? 0 : right && Math.abs(x - adv) < 0.0012 && y > band ? adv : x, y]); });
  const grad = (x, y) => { const e = 0.003, a = D(x + e, y) - D(x - e, y), b = D(x, y + e) - D(x, y - e), l = Math.hypot(a, b) || 1; return [a / l, b / l]; };
  const inset = ([x, y], b) => { const side = (left && x === 0) || (right && x === adv); let p = [x, y]; for (let k = 0; k < 24; k += 1) { const need = b - D(...p); if (need < 0.0002) break; const [a, c] = grad(...p); p = side ? [x, p[1] + Math.sign(c) * need * 0.8] : [p[0] + a * need * 0.6, p[1] + c * need * 0.6]; } return p; };
  /* rings from the middle of the back round to the middle of the front */ const Q = bow.map((k) => (k * Math.PI) / 2), half = DEEP / 2, rings = [...Q.map((q) => [ROUND * (1 - Math.cos(q)), -(half - ROUND + ROUND * Math.sin(q))]), ...Q.toReversed().map((q) => [ROUND * (1 - Math.cos(q)), half - ROUND + ROUND * Math.sin(q)])];
  const tri = [], corner = (p, z) => [p[0], p[1], z]; const inner = [];
  for (const loop of loops) { const all = rings.map(([b, z]) => loop.map((p) => corner(b ? inset(p, b) : p, z))), m = loop.length; inner.push([all[0], all.at(-1)]); for (let r = 0; r < all.length - 1; r += 1) for (let i = 0; i < m; i += 1) { const k = (i + 1) % m, a = all[r][i], b = all[r][k], c = all[r + 1][k], d = all[r + 1][i]; tri.push([a, b, c], [a, c, d]); } }
  /* the flat front and back */ const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, outer = inner.filter(([, f]) => area(f) > 0), holes = inner.filter(([, f]) => area(f) < 0), inside = (p, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i, i += 1) if ((l[i][1] > p[1]) !== (l[j][1] > p[1]) && p[0] < ((l[j][0] - l[i][0]) * (p[1] - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
  for (const o of outer) for (const s of [0, 1]) { const mine = holes.filter((h) => inside(h[1][0], o[1])), pts = [...o[s]], starts = []; for (const h of mine) { starts.push(pts.length); pts.push(...h[s]); } const t = earcut(pts.flatMap((p) => [p[0], p[1]]), starts); for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [pts[t[i]], pts[t[i + 1]], pts[t[i + 2]]], up = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0; tri.push(up === (s === 1) ? [a, b, c] : [a, c, b]); } }
  /* soft normals, but a hard corner where the wood is cut */ const cross = ([a, b, c]) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; }, name = (p) => p.map((v) => Math.round(v * 20000)).join(), faces = tri.map(cross), near = new Map(); tri.forEach((t, i) => t.forEach((p) => { const k = name(p); if (!near.has(k)) near.set(k, []); near.get(k).push(i); }));
  const at = [], normal = [], index = [], known = new Map(); let bad = 0; tri.forEach((t, i) => { const f = faces[i], l = Math.hypot(...f); if (l < 1e-10) { bad += 1; return; } const ids = t.map((p) => { const s = [0, 0, 0]; for (const j of near.get(name(p))) { const g2 = faces[j], m = Math.hypot(...g2); if (m > 1e-10 && (f[0] * g2[0] + f[1] * g2[1] + f[2] * g2[2]) / (l * m) > 0.6) for (let q = 0; q < 3; q += 1) s[q] += g2[q] / Math.sqrt(m); } const m = Math.hypot(...s), flat = near.get(name(p)).some((j) => Math.abs(faces[j][2]) > 0.9999 * Math.hypot(...faces[j]) && Math.hypot(...faces[j]) > 1e-10) && Math.abs(s[2] / m) > 0.6, nn = flat ? [0, 0, Math.sign(s[2])] : s.map((v) => v / m), k = `${name(p)}|${nn.map((v) => Math.round(v * 30)).join()}`; if (!known.has(k)) { known.set(k, at.length / 3); at.push(...p); normal.push(...nn); } return known.get(k); }); index.push(...ids); });
  arrays.push([`${ch}:${tag}at`, Int16Array.from(at, (v) => Math.round(v * 32767 / 1.2))], [`${ch}:${tag}normal`, Int8Array.from(normal, (v) => Math.round(v * 127))], [`${ch}:${tag}index`, Uint16Array.from(index)]); all += index.length / 3; if (tag) { console.log(ch, tag, index.length / 3); continue; }
  head.letters[ch] = { n, advance: adv, left: Boolean(left), right: Boolean(right), top: (right ?? left)[1] + FAT, line: (right ?? left).map((v, q) => v + (q ? FAT : -FAT)), low: Math.min(...at.filter((_, i) => i % 3 === 1)), x: [Math.min(...at.filter((_, i) => i % 3 === 0)), Math.max(...at.filter((_, i) => i % 3 === 0))] };
  /* the face: how far from the edge, and how the painted field inside the rim swells */ const ramp = (d) => { const rise = ROUND + RIM, k = (d - rise) / 0.05; return d < rise - 0.004 ? 0 : d < rise ? -0.0052 * ease((d - rise + 0.004) / 0.004) : -0.0052 + 0.0135 * Math.sin((clamp(k, 0, 1) * Math.PI) / 2); }, hgt = new Float32Array(W * H); for (let i = 0; i < hgt.length; i += 1) hgt[i] = ramp(wide[i]); const soft = reader(blur(hgt, 1.6)), ox = (n % COLS) * CELL, oy = Math.floor(n / COLS) * CELL;
  for (let j = 0; j < CELL; j += 1) for (let i = 0; i < CELL; i += 1) { const x = CX + ((i + 0.5) / CELL) * CW, y = CY + ((CELL - j - 0.5) / CELL) * CW, e = 0.0028, gx = (soft(x + e, y) - soft(x - e, y)) / (2 * e), gy = (soft(x, y + e) - soft(x, y - e)) / (2 * e), o = ((oy + j) * CELL * COLS + ox + i) * 3; sheet[o] = clamp(Math.round(128 + (D(x, y) / 0.12) * 127), 0, 255); sheet[o + 1] = clamp(Math.round(128 - gx * 150), 0, 255); sheet[o + 2] = clamp(Math.round(128 - gy * 150), 0, 255); }
  console.log(ch, 'line', head.letters[ch].line.map((v) => v.toFixed(3)).join('..'), left ? 'joins left' : 'free left', 'loops', loops.map((l) => l.length).join('+'), 'triangles', index.length / 3, 'corners', at.length / 3, bad ? `dropped ${bad}` : ''); }
});
const file = await writeLists('nauka_akshar.bin', head, arrays), out = path.join(TEXTURES_DIR, 'nauka_akshar.webp'); await sharp(sheet, { raw: { width: CELL * COLS, height: CELL * ROWS, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(out);
console.log(`${all} triangles in all, ${(file.length / 1024).toFixed(0)} KB, faces ${((await fs.stat(out)).size / 1024).toFixed(0)} KB`);
