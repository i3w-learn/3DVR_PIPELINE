#!/usr/bin/env node
/**
 * Lighter copies of the models that "व्यंजन" (app/src/builders/kumhaar-cheez.js) puts on the potter's wheel: fewer triangles, smaller pictures, only the one movement that is
 * used. The originals in app/assets/models stay as they are; who made each stands in raw/textures/kumhaar.meta.json.
 *
 *   node tools/build/kumhaar-thin.js [name ...]     writes app/assets/models/kumhaar<name>.glb
 */
import path from 'node:path';
import { createRequire } from 'node:module';
import { dedup, draco, prune, resample, simplify, textureCompress, unweld, weld, normals } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { ROOT } from '../lib/paths.js';
import { readDocument, writeDocument } from '../lib/gltf-io.js';

const sharp = createRequire(import.meta.url)('sharp');
/** name: [original, share of triangles kept, how far a corner may move (of the size), widest picture, the clip that stays, corners get new normals] */
const LIST = {
  thali: ['realthali', 0.36, 0.004, 512], coconut: ['realcoconut', 1, 0, 768], coconuthalf: ['realcoconuthalf', 0.22, 0.03, 768], damru: ['realdamru', 0.34, 0.006, 512], dhol: ['realdhol', 0.42, 0.012, 768],
  fruitcart: ['realfruitcart', 0.48, 0.004, 1024], melonslice: ['realmelonslice', 0.28, 0.004, 1024], fruitbowl: ['realfruitbowl', 0.4, 0.012, 512], elephant: ['realelephant', 1, 0, 1024, 'Loco_WalkSlow'],
  bear: ['realbear', 0.75, 0.002, 1024, 'Stand_Idle_01'], lion: ['reallion', 1, 0, 1024], yak: ['realyak', 1, 0, 1024, null, true],
};
/**
 * The yak came with corners that lie wrong on its own picture (a side view, feet up). Its picture is laid on it anew from the side; the grey about the drawn beast becomes
 * hair, and the whole is a little warmer and darker, as a yak is.
 */
async function coat(doc) {
  const root = doc.getRoot(), p = root.listMeshes()[0].listPrimitives()[0], pos = p.getAttribute('POSITION').getArray(), n = pos.length / 3, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i += 1) { lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]); }
  const line = [[0, 0.06], [0.10, 0.15], [0.316, 0.405], [0.655, 0.69], [0.79, 0.83], [1, 0.955]], uv = new Float32Array(n * 2); for (let i = 0; i < n; i += 1) { const a = (pos[i * 3 + 1] - lo[1]) / (hi[1] - lo[1]), k = Math.min(line.length - 2, line.findIndex((q, j) => j === line.length - 2 || a <= line[j + 1][0])), [x0, y0] = line[k], [x1, y1] = line[k + 1]; uv.set([y0 + ((a - x0) / (x1 - x0)) * (y1 - y0), 0.05 + ((pos[i * 3 + 2] - lo[2]) / (hi[2] - lo[2])) * 0.86], i * 2); } p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setBuffer(root.listBuffers()[0]).setArray(uv));
  const t = root.listTextures()[0], { data: d, info } = await sharp(Buffer.from(t.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info; let empty = new Uint8Array(w * h); for (let i = 0; i < w * h; i += 1) { const [r, g, b] = d.subarray(i * 3, i * 3 + 3); empty[i] = Math.abs(r - 128) < 14 && Math.abs(g - 128) < 14 && Math.abs(b - 128) < 14 && Math.max(r, g, b) - Math.min(r, g, b) < 8 ? 1 : 0; } { /* only what hangs together with the rim is ground */ const seen = new Uint8Array(w * h), todo = []; for (let x = 0; x < w; x += 1) todo.push(x, (h - 1) * w + x); for (let y = 0; y < h; y += 1) todo.push(y * w, y * w + w - 1); while (todo.length) { const i = todo.pop(); if (seen[i] || !empty[i]) continue; seen[i] = 1; const x = i % w; if (x) todo.push(i - 1); if (x < w - 1) todo.push(i + 1); if (i >= w) todo.push(i - w); if (i < w * (h - 1)) todo.push(i + w); } const wide = seen.slice(); for (let y = 2; y < h - 2; y += 1) for (let x = 2; x < w - 2; x += 1) if (!seen[y * w + x]) for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) if (seen[(y + b) * w + x + a]) wide[y * w + x] = 1; empty = wide; }
  const o = Buffer.from(d); for (let i = 0; i < w * h; i += 1) if (empty[i]) { /* hair from the nearest place of the beast */ const x = i % w, y = (i - x) / w; let best = -1; for (let r = 2; r < 460 && best < 0; r += 3) for (let a = 0; a < 16; a += 1) { const u = Math.round(x + Math.cos(a * 0.3927) * r), v = Math.round(y + Math.sin(a * 0.3927) * r); if (u >= 0 && v >= 0 && u < w && v < h && !empty[v * w + u]) { const u2 = Math.min(w - 1, Math.max(0, Math.round(u + (u - x) * 0.6))), v2 = Math.min(h - 1, Math.max(0, Math.round(v + (v - y) * 0.6))); best = empty[v2 * w + u2] ? v * w + u : v2 * w + u2; break; } } if (best >= 0) for (let c = 0; c < 3; c += 1) o[i * 3 + c] = d[best * 3 + c]; }
  for (let i = 0; i < o.length; i += 3) { const l = 0.3 * o[i] + 0.59 * o[i + 1] + 0.11 * o[i + 2], k = 1.15 * (l / 255) ** 1.12 * 255; for (let c = 0; c < 3; c += 1) o[i + c] = Math.min(235, Math.round((0.45 * k + 0.55 * k * (o[i + c] / Math.max(1, l))) * [1.05, 0.84, 0.68][c])); }
  t.setImage(await sharp(o, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 82 }).toBuffer());
}
await MeshoptSimplifier.ready;
const names = process.argv.slice(2);
for (const [name, [from, keep, off, wide, clip, fresh]] of Object.entries(LIST)) {
  if (names.length && !names.includes(name)) continue;
  const doc = await readDocument(path.join(ROOT, `app/assets/models/${from}.glb`)), root = doc.getRoot(), count = () => root.listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3, 0), was = count();
  if (clip) for (const a of root.listAnimations()) if (a.getName() !== clip) { for (const q of [...a.listChannels(), ...a.listSamplers()]) q.dispose(); a.dispose(); }
  if (clip) for (const a of root.listAnimations()) for (const q of a.listSamplers()) { /* every third key is enough for a slow beast, and a bone that only turns needs no places */ const i = q.getInput(), o = q.getOutput(), n = i.getCount(), w = o.getElementSize(), pick = Array.from({ length: n }, (_, k) => k).filter((k) => k % 3 === 0 || k === n - 1); if (n < 6 || q.getInterpolation() === 'CUBICSPLINE') continue; const A = i.getArray(), B = o.getArray(), old = [i, o]; q.setInput(doc.createAccessor().setType('SCALAR').setBuffer(root.listBuffers()[0]).setArray(new Float32Array(pick.map((k) => A[k])))); q.setOutput(doc.createAccessor().setType(o.getType()).setNormalized(o.getNormalized()).setBuffer(root.listBuffers()[0]).setArray(B.constructor.from(pick.flatMap((k) => Array.from(B.subarray(k * w, k * w + w)))))); for (const a of old) if (a.listParents().every((p) => p.propertyType === 'Root')) a.dispose(); }
  if (fresh) for (const p of root.listMeshes().flatMap((m) => m.listPrimitives())) { p.setAttribute('NORMAL', null); p.setAttribute('TANGENT', null); const m = p.getMaterial(); m.setBaseColorFactor([1, 1, 1, 1]).setExtension('KHR_materials_unlit', null).setRoughnessFactor(0.8); }
  if (keep < 1) for (const p of root.listMeshes().flatMap((m) => m.listPrimitives())) p.setAttribute('TANGENT', null);
  const steps = [dedup(), weld()]; if (fresh) steps.push(normals({ overwrite: true })); if (keep < 1) steps.push(simplify({ simplifier: MeshoptSimplifier, ratio: keep, error: off })); if (clip) steps.push(resample({ tolerance: 0.002 })); steps.push(prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [wide, wide], quality: 78 }), draco({ method: 'edgebreaker' }));
  await doc.transform(...steps); if (name === 'yak') await coat(doc); const now = count(); await writeDocument(doc, path.join(ROOT, `app/assets/models/kumhaar${name}.glb`)); console.log(name, Math.round(was), '->', Math.round(now));
}
void unweld;
