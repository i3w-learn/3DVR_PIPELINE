#!/usr/bin/env node
/**
 * Photographs the land of "Land and water forms" (nazara-plan.js, cut by nazara-bhoomi.js, coloured by nazara-rang.js) from the bastion of the fort, all round.
 *
 *   node tools/build/nazara-chitra.js                       writes app/assets/textures/nazara_drishya.webp and nazara_paani.webp
 *   node tools/build/nazara-chitra.js try <out.jpg> <az> <el> <fov> <width> <height>     one quick look
 *
 * The picture is a cylinder: `azimuth(u)` tells which way each column looks (more columns to the front), rows go from UP to DOWN degrees. Where the sky begins it is clear.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

import sharp from 'sharp';

import { RAW_DIR, TEXTURES_DIR } from '../lib/paths.js';
import { EYE, RAD, X0, Z0, SIZE } from './nazara-plan.js';
import { Rang, air, calm, develop } from './nazara-rang.js';

const KIT = path.join(RAW_DIR, 'textures/nazara'), PHOTOS = ['aerial_grass_rock', 'rocky_terrain_02', 'cliff_side', 'rock_face_03'];
/** The second picture, for the lake on a flat screen: taken from the air on the other side of the lake, so that its whole shore is seen and the sky over it is clear. */
export const STRIP = { eye: [583, 185, -228], az: -50, half: 56, up: 30, down: -26, wide: 3072, tall: 1536 };
export const WIDE = 8192, TALL = 1536, UP = 22, DOWN = -26;
/** Degrees to the right of straight ahead for column part u (0 to 1): the front three quarters of the columns see 250 degrees. */
export const azimuth = (u) => { const q = u * 2 - 1, a = Math.abs(q), s = Math.sign(q); return s * (a < 0.8 ? a * (125 / 0.8) : 125 + ((a - 0.8) / 0.2) * 55); };
const PAD = 1.001;
function seeing(rang, [EX, EY, EZ] = [0, EYE, 0]) {
  const home = EX === 0 && EZ === 0;
  const o = [0, 0, 0, 0, 0, 0], mask = [0, 0];
  /** One ray: fills `v` with [r, g, b, there is something (0 or 1), water, kind, how far]. */
  return (look, wide, v) => {
    const [dx, dy, dz] = look; let t = home ? 230 : 25, last = t, hit = false; if (home && dy < 0) t = Math.max(t, Math.min(330, (0.5 * EYE) / -dy)); last = t - 1;
    for (let n = 0; n < 900; n += 1) {
      const x = EX + dx * t, y = EY + dy * t, z = EZ + dz * t; if (y > 1750 && dy > 0) break; if (x < X0 + 9 || z < Z0 + 9 || x > X0 + SIZE - 9 || z > Z0 + SIZE - 9) { if (dy < -0.0012 && x < 0) { t = -EY / dy; hit = t < 90000; if (hit) { v[0] = -1; } } break; }
      const g = rang.high(x, z); let h = rang.fine(x, z, g); if (y - h < 15 && y - h > 0) { rang.over(x, z, g, o); h += o[0]; } h = Math.max(h, g < 0 ? 0 : h); const d = y - h; if (d <= 0.02) { let a = last, b = t; for (let q = 0; q < 9; q += 1) { const m = (a + b) / 2, mx = EX + dx * m, mz = EZ + dz * m, my = EY + dy * m, mg = rang.high(mx, mz); let mh = rang.fine(mx, mz, mg); if (my - mh < 15) { rang.over(mx, mz, mg, o); mh += o[0]; } mh = Math.max(mh, mg < 0 ? 0 : mh); if (my - mh > 0) a = m; else b = m; } t = b; hit = true; v[0] = 0; break; }
      last = t; t += Math.max(t * wide * 1.1, Math.min(t * 0.012 + 1, d * 0.42), 0.35);
    }
    if (!hit) { v[3] = 0; return v; } const x = EX + dx * t, z = EZ + dz * t, y = EY + dy * t, px = t * wide; let c; if (v[0] < 0) c = rang.water(x, z, look, t, px, 900, 1, mask); else c = rang.paint(x, y, z, look, t, px, mask); const [k, add] = air(look, t, y); for (let i = 0; i < 3; i += 1) v[i] = c[i] * k[i] + add[i]; calm(v); v[3] = 1; v[4] = mask[0]; v[5] = mask[1]; v[6] = t; return v;
  };
}
/** Rows `from` to `to` of a picture; `cam` tells which way each point looks. */
function rows({ land, pic, W, H, cam, many, from, to }) {
  const rang = new Rang(land, pic), see = seeing(rang, cam.eye), out = new Uint8ClampedArray((to - from) * W * 4), what = new Uint8ClampedArray((to - from) * W * 3), v = [0, 0, 0, 0, 0, 0, 0], full = cam.kind !== 'one', strip = cam.kind === 'strip', top = strip ? STRIP.up : UP, low = strip ? STRIP.down : DOWN, yaw = (cam.az ?? 0) * RAD, pitch = (cam.el ?? 0) * RAD, f = full ? 0 : 0.5 * H / Math.tan((cam.fov * RAD) / 2), wide = full ? ((top - low) / H) * RAD : 1 / f;
  for (let j = from, p = 0, q = 0; j < to; j += 1) for (let i = 0; i < W; i += 1, p += 4, q += 3) {
    let r = 0, g = 0, b = 0, a = 0, w = 0, kind = [0, 0, 0, 0], far = 0; for (let s = 0; s < many * many; s += 1) { const u = i + ((s % many) + 0.5) / many, y = j + (Math.floor(s / many) + 0.5) / many; let look; if (full) { const A = (strip ? STRIP.az + (u / W - 0.5) * 2 * STRIP.half : azimuth(u / W)) * RAD, E = (top + ((low - top) * y) / H) * RAD, c = Math.cos(E); look = [Math.sin(A) * c, Math.sin(E), -Math.cos(A) * c]; } else { const X = (u - W / 2) / f, Y = -(y - H / 2) / f, L = Math.hypot(X, Y, 1), x = X / L, y1 = Y / L, z = -1 / L, y2 = y1 * Math.cos(pitch) - z * Math.sin(pitch), z2 = y1 * Math.sin(pitch) + z * Math.cos(pitch); look = [x * Math.cos(yaw) - z2 * Math.sin(yaw), y2, x * Math.sin(yaw) + z2 * Math.cos(yaw)]; } see(look, wide / many, v); if (v[3]) { r += develop(v[0]); g += develop(v[1]); b += develop(v[2]); a += 1; w += v[4]; if (v[4]) kind[1] += v[5]; else kind[0] += v[5]; far += v[6]; } }
    const n = many * many; if (a) { out[p] = (255 * r) / a; out[p + 1] = (255 * g) / a; out[p + 2] = (255 * b) / a; out[p + 3] = (255 * a) / n; /* red: 0 other land, then crop, snow, sand, water; green: which water (sea 0, lake 0.2, river 0.4 to 1 from its spring); blue: how far */ what[q] = (255 * w + 38 * kind[0]) / a; what[q + 1] = w ? (255 * kind[1]) / w : 0; what[q + 2] = 255 * Math.min(1, Math.log(far / a / 200) / Math.log(60)); } else what[q + 2] = 255;
  }
  return { out, what };
}
if (!isMainThread) { const d = workerData, land = { N: d.N, S: d.S, h: new Float32Array(d.land), flow: new Float32Array(d.flow), sky: new Uint8Array(d.sky) }, pic = Object.fromEntries(Object.entries(d.pic).map(([k, p]) => [k, { w: p.w, h: p.h, data: new Uint8Array(p.data) }])); parentPort.on('message', (m) => { if (!m) { parentPort.close(); return; } const r = rows({ land, pic, W: d.W, H: d.H, cam: d.cam, many: d.many, from: m.from, to: m.to }); parentPort.postMessage({ from: m.from, ...r }, [r.out.buffer, r.what.buffer]); }); }
export async function shoot({ W, H, cam, many = 2, hands = Math.max(2, Math.min(8, os.cpus().length - 4)) }) {
  const file = await fs.readFile(path.join(KIT, 'land.bin')), [N, S] = new Uint32Array(file.buffer.slice(file.byteOffset, file.byteOffset + 8)), share = (from, bytes) => { const s = new SharedArrayBuffer(bytes); new Uint8Array(s).set(file.subarray(from, from + bytes)); return s; }, land = share(8, N * N * 4), flow = share(8 + N * N * 4, N * N * 4), sky = share(8 + N * N * 8, S * S), pic = {}; for (const n of PHOTOS) { const { data, info } = await sharp(path.join(KIT, `${n}.jpg`)).removeAlpha().raw().toBuffer({ resolveWithObject: true }), s = new SharedArrayBuffer(data.length); new Uint8Array(s).set(data); pic[n] = { w: info.width, h: info.height, data: s }; }
  const out = Buffer.alloc(W * H * 4), what = Buffer.alloc(W * H * 3), ROWS = 8; let next = 0; await Promise.all(Array.from({ length: hands }, () => new Promise((done, fail) => { const w = new Worker(new URL(import.meta.url), { workerData: { N, S, land, flow, sky, pic, W, H, cam, many } }), more = () => { if (next >= H) { w.postMessage(null); done(); return; } w.postMessage({ from: next, to: Math.min(H, next + ROWS) }); next += ROWS; }; w.on('error', fail); w.on('message', (m) => { out.set(m.out, m.from * W * 4); what.set(m.what, m.from * W * 3); more(); }); more(); }))); return { out, what };
}
if (isMainThread && process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const [, , how, file, az, el, fov, w, h, many, eye] = process.argv;
  if (how === 'try') { const W = +w, H = +h, { out } = await shoot({ W, H, many: +(many ?? 1), cam: { kind: 'one', az: +az, el: +el, fov: +fov, eye: eye?.split(',').map(Number) } }); await sharp({ create: { width: W, height: H, channels: 3, background: '#a9c8ea' } }).composite([{ input: out, raw: { width: W, height: H, channels: 4 } }]).jpeg({ quality: 90 }).toFile(file); console.log(file); }
  else if (!how) { const { out, what } = await shoot({ W: WIDE, H: TALL, many: 2, cam: { kind: 'round' } }); await sharp(out, { raw: { width: WIDE, height: TALL, channels: 4 } }).png({ compressionLevel: 3 }).toFile(path.join(KIT, 'drishya.png')); await sharp(what, { raw: { width: WIDE, height: TALL, channels: 3 } }).png().toFile(path.join(KIT, 'paani.png')); console.log('photographed'); }
  if (how === 'lake' || !how) { const { wide: W, tall: H } = STRIP, { out, what } = await shoot({ W, H, many: 2, cam: { kind: 'strip', eye: STRIP.eye } }); await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 3 }).toFile(path.join(KIT, 'jheel.png')); await sharp(what, { raw: { width: W, height: H, channels: 3 } }).png().toFile(path.join(KIT, 'jheel-paani.png')); console.log('photographed the lake'); }
} void PAD; void TEXTURES_DIR;
