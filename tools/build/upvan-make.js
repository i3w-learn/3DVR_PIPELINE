#!/usr/bin/env node
/**
 * Gathers the pictures and shapes of "Picture talk: the park" under its own names, so that this lesson can change without touching another. (upvan: park.)
 *
 *   node tools/build/upvan-make.js      writes app/assets/textures/upvan_*
 *
 * Pictures, trees and the dog are plain copies of files this project already made or took over; whose they are is in raw/textures/upvan.meta.json. The people are
 * copies too, but every one of them gets a third, very light net (`small`) for when they play far away, and a plainer net for their shadow: nine people
 * are in the park at once. A light net uses corners of the finer one (meshoptimizer), so skin, cloth and the moves of the face stay as they were.
 */
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshoptSimplifier } from 'meshoptimizer';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '../../app/assets/textures');
const COPY = {
  dhalaan: ['walls.webp', 'heights.webp', 'cloth_gauri.webp', 'cloth_teacher.webp', ...['guddi', 'monu', 'golu', 'gauri', 'teacher', 'daktar'].flatMap((w) => [`skin_${w}.webp`, `relief_${w}.webp`])], nukkad: ['skin_sipahi.webp', 'relief_sipahi.webp'], osara: ['skin_aman.webp', 'relief_aman.webp', 'skin_tara.webp', 'relief_tara.webp'],
  dulaar: ['moti.bin'], chhaon: ['leaves.webp', 'leafshape.webp', 'bark.webp', 'barkshape.webp', 'mitti.webp', 'ghaas.webp', 'ped_banyan.bin', 'ped_neem.bin', 'ped_door.bin'], vanbhoj: ['grass.webp', 'ped_seb.bin'], savera: ['badal.bin'],
};
/** Who is taken from where; `near: false`: only ever seen from far; `near`: at most so many triangles of the head. */
const FOLK = { dhalaan: { body: { gauri: {}, golu: {}, teacher: {} }, head: { guddi: {}, monu: {}, golu: {}, gauri: {}, teacher: {}, daktar: {} }, hair: { guddi: {}, monu: {}, golu: {}, gauri: {}, teacher: {}, daktar: {} } }, nukkad: { body: { sipahi: {} }, head: { sipahi: {} }, hair: { sipahi: {} } }, osara: { head: { aman: { near: 2600 }, tara: { near: false } }, hair: { aman: {}, tara: { near: false } } } };
/** How many triangles the lightest net has: skin, cloth, head, hair, what is worn in the hair; and the shadow. */
const SMALL = { flesh: 430, cloth: 480, head: 470, hair: 330, worn: 110, shade: 330 };
const KINDS = { Int16Array, Uint16Array, Uint8Array, Int8Array, Float32Array };
await MeshoptSimplifier.ready; let all = 0;

const read = async (name) => { const b = await readFile(join(DIR, name)), long = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + long).toString()), L = new Map(); for (const [n, kind, from, count] of head.arrays) { const K = KINDS[kind], at = 4 + long + from; L.set(n, new K(b.buffer.slice(b.byteOffset + at, b.byteOffset + at + count * K.BYTES_PER_ELEMENT))); } return { head, L }; };
const write = async (name, { head, L }) => { const arrays = [], parts = []; let at = 0; for (const [n, a] of L) { const pad = (4 - (at % 4)) % 4; if (pad) { parts.push(Buffer.alloc(pad)); at += pad; } arrays.push([n, a.constructor.name, at, a.length]); const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); parts.push(b); at += b.length; } let text = JSON.stringify({ ...head, arrays }); while ((4 + Buffer.byteLength(text)) % 4) text += ' '; const start = Buffer.alloc(4); start.writeUInt32LE(Buffer.byteLength(text)); const out = Buffer.concat([start, Buffer.from(text), ...parts]); await writeFile(join(DIR, name), out); all += out.length; };
/** Fewer triangles over the same corners; what shares a place counts as one corner. */
function fewer(at, index, want) {
  const P = Float32Array.from(at, (v) => v / 32767), key = new Map(), one = new Uint32Array(at.length / 3); for (let i = 0; i < one.length; i += 1) { const k = `${at[i * 3]},${at[i * 3 + 1]},${at[i * 3 + 2]}`; if (!key.has(k)) key.set(k, i); one[i] = key.get(k); }
  void one; if (index.length <= want * 3) return Uint32Array.from(index); let out = Uint32Array.from(index); for (const err of [0.02, 0.05, 0.12]) { [out] = MeshoptSimplifier.simplify(Uint32Array.from(index), P, 3, want * 3, err, []); if (out.length <= want * 3 * 1.12) break; } if (out.length > want * 3 * 1.5) [out] = MeshoptSimplifier.simplifySloppy(Uint32Array.from(index), P, 3, null, want * 3, 0.2); return out;
}
/** Makes net `to` of `L` out of net `from`; `names`: the lists that go with the corners, `index`: the name of the triangles; `keep`: [from, many] of the triangles that stay as they are. */
function net(L, from, to, names, index, want, keep = null, targets = []) {
  const at = L.get(`${from}:${names[0]}`), all0 = L.get(`${from}:${index}`), rest = keep ? Uint32Array.from([...all0.subarray(0, keep[0]), ...all0.subarray(keep[0] + keep[1])]) : Uint32Array.from(all0), less = fewer(at, rest, want), stay = keep ? [...all0.subarray(keep[0], keep[0] + keep[1])] : [], list = [...less, ...stay], now = new Map(), old = []; for (const i of list) if (!now.has(i)) { now.set(i, old.length); old.push(i); }
  const many = at.length / 3; for (const n of names) { const a = L.get(`${from}:${n}`), k = a.length / many, o = new a.constructor(old.length * k); old.forEach((i, j) => { for (let q = 0; q < k; q += 1) o[j * k + q] = a[i * k + q]; }); L.set(`${to}:${n}`, o); } L.set(`${to}:${index}`, Uint16Array.from(list, (i) => now.get(i)));
  for (const t of targets) { const i = L.get(`${from}:${t}:i`), p = L.get(`${from}:${t}:p`), m = L.get(`${from}:${t}:n`), I = [], P = [], N = []; i.forEach((v, j) => { if (!now.has(v)) return; I.push(now.get(v)); for (let q = 0; q < 3; q += 1) { P.push(p[j * 3 + q]); N.push(m[j * 3 + q]); } }); L.set(`${to}:${t}:i`, Uint16Array.from(I)); L.set(`${to}:${t}:p`, Int16Array.from(P)); L.set(`${to}:${t}:n`, Int8Array.from(N)); } return { corners: old.length, lash: keep ? [less.length, stay.length] : null, tris: list.length / 3 };
}
const drop = (L, key) => { for (const n of [...L.keys()]) if (n.startsWith(`${key}:`)) L.delete(n); };
const COAT = ['cAt', 'cNormal', 'cKind', 'cEdge', 'cShade', 'cBone', 'cWeight'], FLESH = ['at', 'normal', 'hue', 'look', 'bone', 'weight'], HAIR = ['at', 'normal', 'along', 'uv', 'look', 'hold'], WORN = ['cAt', 'cNormal', 'cHue', 'cKind', 'cUv', 'cHold'];

for (const [who, names] of Object.entries(COPY)) for (const n of names) { await copyFile(join(DIR, `${who}_${n}`), join(DIR, `upvan_${n}`)); all += (await readFile(join(DIR, `upvan_${n}`))).length; }
for (const [from, parts] of Object.entries(FOLK)) for (const [part, who] of Object.entries(parts)) for (const [name, { near = true }] of Object.entries(who)) {
  const f = await read(`${from}_${part}_${name}.bin`), { head, L } = f, said = []; drop(L, 'small'); drop(L, 'coat');
  if (part === 'body') { said.push(net(L, 'far', 'small', FLESH, 'index', SMALL.flesh).tris, net(L, 'far', 'small', COAT, 'cIndex', SMALL.cloth).tris); const s = net(L, 'shade', 'plain', ['at', 'bone', 'weight'], 'index', SMALL.shade); for (const n of ['at', 'bone', 'weight', 'index']) { L.set(`shade:${n}`, L.get(`plain:${n}`)); L.delete(`plain:${n}`); } said.push(s.tris); }
  if (part === 'head') { const far = head.nets.far; delete head.nets.small; const s = net(L, 'far', 'small', ['at', 'normal', 'uv', 'look'], 'index', SMALL.head, far.lash, far.targets); head.nets.small = { ...far, corners: s.corners, lash: s.lash }; said.push(s.tris); if (typeof near === 'number') { const was = head.nets.near, q = net(L, 'near', 'fine', ['at', 'normal', 'uv', 'look'], 'index', near, was.lash, was.targets); drop(L, 'near'); for (const n of [...L.keys()]) if (n.startsWith('fine:')) { L.set(n.replace('fine:', 'near:'), L.get(n)); L.delete(n); } head.nets.near = { ...was, corners: q.corners, lash: q.lash }; said.push(q.tris); } }
  if (part === 'hair') { delete head.nets?.small; said.push(net(L, 'far', 'small', HAIR, 'index', SMALL.hair).tris); if (L.get('far:cIndex')?.length) said.push(net(L, 'far', 'small', WORN, 'cIndex', SMALL.worn).tris); else for (const n of [...WORN, 'cIndex']) if (L.get(`far:${n}`)) L.set(`small:${n}`, L.get(`far:${n}`)); drop(L, 'small:f'); }
  if (!near) { drop(L, 'near'); if (head.nets) delete head.nets.near; } await write(`upvan_${part}_${name}.bin`, f); console.log(part, name, said.join(' '));
}
console.log(`upvan_*: ${(all / 1048576).toFixed(2)} MB`);
