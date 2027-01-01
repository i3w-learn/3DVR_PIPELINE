#!/usr/bin/env node
/**
 * Makes the eight people of "This and that" out of numbers.
 *
 *   node tools/build/kinara-make.js [who,who] [heads,skin,hair,bodies,cloth]     writes app/assets/textures/kinara_*.bin and kinara_skin_*.webp, kinara_relief_*.webp
 *
 * Who they are: kinara-people.js. How a head is shaped: kinara-form.js, its net: kinara-heads.js, its paint: kinara-skin.js. app/src/builders/kinara.js brings them to life.
 */
import { writeLists } from './kinara-file.js';
import { clamp, clamp01, headForm } from './kinara-form.js';
import { bodyNet } from './kinara-body.js';
import { paintCloth } from './kinara-cloth.js';
import { hairNet } from './kinara-hair.js';
import { FAR, NEAR, doesOf, headNet } from './kinara-heads.js';
import { NAMES, PEOPLE } from './kinara-people.js';
import { paintSkin } from './kinara-skin.js';

const who = (process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : NAMES), what = (process.argv[3] ?? 'heads,skin,hair,bodies,cloth').split(',');
const i16 = (v, s) => clamp(Math.round((v / s) * 32767), -32767, 32767), b8 = (v) => Math.round(255 * clamp01(v)), s8 = (v, s = 1) => clamp(Math.round((v / s) * 127), -127, 127);

/** The whole child `k` times as large: places, and every length that is told with them. */
const smaller = (b, k) => { if (k === 1) return b; const deep = (v, n) => (n === 'bones' || n === 'along' || n === 'thumb' || n === 'palm' || n === 'dirs' || n === 'name' ? v : typeof v === 'number' ? v * k : Array.isArray(v) ? v.map((e) => deep(e)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([m, e]) => [m, deep(e, m)])) : v), by = (l) => l.map((v) => v * k); for (const n of ['near', 'far']) { b[n].at = by(b[n].at); b[n].cloth.at = by(b[n].cloth.at); } b.shade.at = by(b.shade.at); b.head = deep(b.head); return b; };

for (const name of who) {
  const person = PEOPLE[name], form = headForm({ ...person.head, seed: person.seed });
  if (what.includes('heads')) {
    const arrays = [], head = { size: person.size * (person.scale ?? 1), eye: form.EYE, mouth: form.MOUTH, nose: form.P.nose.ball, brow: form.P.brow, nets: {} };
    for (const [key, how] of [['near', NEAR], ['far', FAR]]) {
      const n = headNet(form, how), keep = (k, l) => arrays.push([`${key}:${k}`, l]);
      keep('at', Int16Array.from(n.rest.at, (v) => i16(v, 1.6))); keep('normal', Int8Array.from(n.rest.n, (v) => s8(v))); keep('uv', Uint16Array.from(n.uv.flat(), (v) => Math.round(65535 * clamp01(v)))); keep('look', Uint8Array.from(n.look.flat(), b8)); keep('index', Uint16Array.from(n.tris));
      for (const t of n.targets) { keep(`${t.name}:i`, Uint16Array.from(t.list, ([i]) => i)); keep(`${t.name}:p`, Int16Array.from(t.list.flatMap(([, d]) => d), (v) => i16(v, 0.5))); keep(`${t.name}:n`, Int8Array.from(t.list.flatMap(([, , m]) => m), (v) => s8(v, 2))); }
      head.nets[key] = { corners: n.many, lash: n.lash, targets: n.targets.map((t) => t.name) }; head.ear = n.ear; console.log(`${name} ${key}: ${n.many} corners, ${n.tris.length / 3} triangles`);
    }
    const file = await writeLists(`kinara_head_${name}.bin`, head, arrays); console.log(`  kinara_head_${name}.bin ${(file.length / 1024).toFixed(0)} KB`);
  }
  if (what.includes('hair')) {
    const arrays = [], head = { far: 2.8, wraps: 40, nets: {} }, F = head.far; let said = '';
    for (const key of ['near', 'far']) {
      const h = hairNet(name, form, key === 'near'), keep = (k, l) => arrays.push([`${key}:${k}`, l]), c = h.cloth;
      keep('at', Int16Array.from(h.at, (v) => i16(v, F))); keep('normal', Int8Array.from(h.normal, (v) => s8(v))); keep('along', Int8Array.from(h.along, (v) => s8(v))); keep('uv', Int16Array.from(h.uv, (v) => i16(v, head.wraps))); keep('look', Uint8Array.from(h.look, b8)); keep('hold', Uint8Array.from(h.hold, b8)); keep('index', Uint16Array.from(h.index));
      keep('cAt', Int16Array.from(c.at, (v) => i16(v, F))); keep('cNormal', Int8Array.from(c.normal, (v) => s8(v))); keep('cHue', Uint8Array.from(c.hue, (v) => b8(v ** (1 / 2.2)))); keep('cKind', Uint8Array.from(c.kind, (v, i) => (i % 3 === 2 ? v : b8(v)))); keep('cUv', Uint16Array.from(c.uv, (v) => Math.round(65535 * clamp01(v)))); keep('cHold', Uint8Array.from(c.hold, b8)); keep('cIndex', Uint16Array.from(c.index));
      if (h.fur) { const u = h.fur, { REST } = form, DOES = doesOf(form.P.mouth, 1), names = ['smile', 'laugh', 'oh', 'soft', 'kiss', 'browUp', 'browIn', 'puff']; keep('fAt', Int16Array.from(u.at.flat(), (v) => i16(v, F))); keep('fNormal', Int8Array.from(u.normal.flat(), (v) => s8(v))); keep('fAlong', Int8Array.from(u.along.flat(), (v) => s8(v))); keep('fUv', Int16Array.from(u.uv.flat(), (v) => i16(v, head.wraps))); keep('fLook', Uint8Array.from(u.look.flat(), b8)); keep('fIndex', Uint16Array.from(u.index)); for (const n of names) { const s = u.state({ ...REST, ...DOES[n], mouth: { ...REST.mouth, ...DOES[n].mouth } }); keep(`f:${n}`, Int16Array.from(s.P3.flatMap((p, i) => p.map((v, q) => v - u.at[i][q])), (v) => i16(v, 0.5))); } head.fur = names; }
      said += ` ${key} ${h.index.length / 3} + worn ${c.index.length / 3}${h.fur ? ` + fur ${h.fur.index.length / 3}` : ''};`;
    }
    const file = await writeLists(`kinara_hair_${name}.bin`, head, arrays); console.log(`  hair of ${name}:${said} ${(file.length / 1024).toFixed(0)} KB`);
  }
  if (what.includes('bodies')) {
    const b = smaller(bodyNet(name, person, form), person.scale ?? 1), arrays = [], F = 1.9, head = { ...b.head, far: F }, root = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), eights = (l) => { const o = new Uint8Array(l.length); for (let i = 0; i < l.length; i += 4) { let t = 0; for (let j = 1; j < 4; j += 1) { o[i + j] = Math.round(l[i + j] * 255); t += o[i + j]; } o[i] = 255 - t; } return o; };
    for (const key of ['near', 'far']) {
      const h = b[key], c = h.cloth, keep = (k, l) => arrays.push([`${key}:${k}`, l]); keep('at', Int16Array.from(h.at, (v) => i16(v, F))); keep('normal', Int8Array.from(h.normal, (v) => s8(v))); keep('hue', Uint8Array.from(h.hue, (v) => b8(root(v)))); keep('look', Uint8Array.from(h.look, b8)); keep('bone', Uint8Array.from(h.bone)); keep('weight', eights(h.weight)); keep('index', Uint16Array.from(h.index));
      keep('cAt', Int16Array.from(c.at, (v) => i16(v, F))); keep('cNormal', Int8Array.from(c.normal, (v) => s8(v))); keep('cKind', Uint8Array.from(c.kind)); keep('cEdge', Uint8Array.from(c.edge, (v) => b8(v / 0.25))); keep('cShade', Uint8Array.from(c.shade, b8)); keep('cBone', Uint8Array.from(c.bone)); keep('cWeight', eights(c.weight)); keep('cIndex', Uint16Array.from(c.index)); if (c.with.some((v) => v)) { const all = c.at.length / 3, full = (l, n) => Array.from({ length: all * n }, (_, i) => l[i] ?? 0) /* bangles do not sit */; keep('sit', Int16Array.from(full(c.sit, 3), (v) => i16(v, F))); keep('turned', Int8Array.from(full(c.turned, 3), (v) => s8(v))); keep('with', Uint8Array.from(full(c.with, 1), b8)); } console.log(`  body of ${name} ${key}: skin ${h.index.length / 3}, cloth ${c.index.length / 3} triangles`);
    }
    const s = b.shade; arrays.push(['shade:at', Int16Array.from(s.at, (v) => i16(v, F))], ['shade:bone', Uint8Array.from(s.bone)], ['shade:weight', eights(s.weight)], ['shade:index', Uint16Array.from(s.index)]); const file = await writeLists(`kinara_body_${name}.bin`, head, arrays); console.log(`  kinara_body_${name}.bin ${(file.length / 1024).toFixed(0)} KB, shadow ${s.index.length / 3} triangles`);
  }
  if (what.includes('cloth')) console.log(`  cloth of ${name}: ${await paintCloth(name)} KB`);
  if (what.includes('skin')) console.log(`  skin and relief of ${name}: ${(await paintSkin(name, form, person)).join(' and ')} KB`);
}
