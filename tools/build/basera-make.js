#!/usr/bin/env node
/**
 * Makes the eight people of "Many kinds of houses" out of numbers.
 *
 *   node tools/build/basera-make.js [who,who] [heads,skin,hair,bodies,cloth]     writes app/assets/textures/basera_*.bin and basera_skin_*.webp, basera_relief_*.webp
 *
 * Who they are: basera-people.js. How a head is shaped: basera-form.js, its net: basera-heads.js, its paint: basera-skin.js. app/src/builders/basera.js brings them to life.
 */
import { writeLists } from './basera-file.js';
import { clamp, clamp01, headForm } from './basera-form.js';
import { bodyNet } from './basera-body.js';
import { paintCloth } from './basera-cloth.js';
import { hairNet } from './basera-hair.js';
import { FAR, NEAR, SMALL, doesOf, headNet } from './basera-heads.js';
import { NAMES, PEOPLE } from './basera-people.js';
import { paintSkin } from './basera-skin.js';

const who = (process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : NAMES), what = (process.argv[3] ?? 'heads,skin,hair,bodies,cloth').split(',');
/** The two children, who stand nearest, have a fine net and a light one; the grown ones a light one, and whoever also stands far off a third, very light. */
const kid = (name) => ['guddi', 'bablu'].includes(name), small = (name) => ['amma', 'kaka', 'dada', 'dadi'].includes(name);
const i16 = (v, s) => clamp(Math.round((v / s) * 32767), -32767, 32767), b8 = (v) => Math.round(255 * clamp01(v)), s8 = (v, s = 1) => clamp(Math.round((v / s) * 127), -127, 127);

for (const name of who) {
  const person = PEOPLE[name], form = headForm({ ...person.head, seed: person.seed });
  if (what.includes('heads')) {
    const arrays = [], head = { size: person.size, eye: form.EYE, mouth: form.MOUTH, nose: form.P.nose.ball, brow: form.P.brow, nets: {} };
    for (const [key, how] of [...(kid(name) ? [['near', NEAR]] : []), ['far', FAR], ...(small(name) ? [['small', SMALL]] : [])]) {
      const n = headNet(form, how), keep = (k, l) => arrays.push([`${key}:${k}`, l]);
      keep('at', Int16Array.from(n.rest.at, (v) => i16(v, 1.6))); keep('normal', Int8Array.from(n.rest.n, (v) => s8(v))); keep('uv', Uint16Array.from(n.uv.flat(), (v) => Math.round(65535 * clamp01(v)))); keep('look', Uint8Array.from(n.look.flat(), b8)); keep('index', Uint16Array.from(n.tris));
      for (const t of n.targets) { keep(`${t.name}:i`, Uint16Array.from(t.list, ([i]) => i)); keep(`${t.name}:p`, Int16Array.from(t.list.flatMap(([, d]) => d), (v) => i16(v, 0.5))); keep(`${t.name}:n`, Int8Array.from(t.list.flatMap(([, , m]) => m), (v) => s8(v, 2))); }
      head.nets[key] = { corners: n.many, lash: n.lash, targets: n.targets.map((t) => t.name) }; head.ear = n.ear; console.log(`${name} ${key}: ${n.many} corners, ${n.tris.length / 3} triangles`);
    }
    const file = await writeLists(`basera_head_${name}.bin`, head, arrays); console.log(`  basera_head_${name}.bin ${(file.length / 1024).toFixed(0)} KB`);
  }
  if (what.includes('hair')) {
    const arrays = [], head = { far: 2.8, wraps: 40, nets: {} }, F = head.far; let said = '';
    for (const key of kid(name) ? ['near', 'far'] : small(name) ? ['far', 'small'] : ['far']) {
      const h = hairNet(name, form, key === 'near', key === 'small' ? 0.62 : 1), keep = (k, l) => arrays.push([`${key}:${k}`, l]), c = h.cloth;
      keep('at', Int16Array.from(h.at, (v) => i16(v, F))); keep('normal', Int8Array.from(h.normal, (v) => s8(v))); keep('along', Int8Array.from(h.along, (v) => s8(v))); keep('uv', Int16Array.from(h.uv, (v) => i16(v, head.wraps))); keep('look', Uint8Array.from(h.look, b8)); keep('hold', Uint8Array.from(h.hold, b8)); keep('index', Uint16Array.from(h.index));
      keep('cAt', Int16Array.from(c.at, (v) => i16(v, F))); keep('cNormal', Int8Array.from(c.normal, (v) => s8(v))); keep('cHue', Uint8Array.from(c.hue, (v) => b8(v ** (1 / 2.2)))); keep('cKind', Uint8Array.from(c.kind, (v, i) => (i % 3 === 2 ? v : b8(v)))); keep('cUv', Uint16Array.from(c.uv, (v) => Math.round(65535 * clamp01(v)))); keep('cHold', Uint8Array.from(c.hold, b8)); keep('cIndex', Uint16Array.from(c.index));
      if (h.fur) { const u = h.fur, { REST } = form, DOES = doesOf(form.P.mouth, 1), names = ['smile', 'laugh', 'oh', 'soft', 'kiss', 'browUp', 'browIn', 'puff']; keep('fAt', Int16Array.from(u.at.flat(), (v) => i16(v, F))); keep('fNormal', Int8Array.from(u.normal.flat(), (v) => s8(v))); keep('fAlong', Int8Array.from(u.along.flat(), (v) => s8(v))); keep('fUv', Int16Array.from(u.uv.flat(), (v) => i16(v, head.wraps))); keep('fLook', Uint8Array.from(u.look.flat(), b8)); keep('fIndex', Uint16Array.from(u.index)); for (const n of names) { const s = u.state({ ...REST, ...DOES[n], mouth: { ...REST.mouth, ...DOES[n].mouth } }); keep(`f:${n}`, Int16Array.from(s.P3.flatMap((p, i) => p.map((v, q) => v - u.at[i][q])), (v) => i16(v, 0.5))); } head.fur = names; }
      said += ` ${key} ${h.index.length / 3} + worn ${c.index.length / 3}${h.fur ? ` + fur ${h.fur.index.length / 3}` : ''};`;
    }
    const file = await writeLists(`basera_hair_${name}.bin`, head, arrays); console.log(`  hair of ${name}:${said} ${(file.length / 1024).toFixed(0)} KB`);
  }
  if (what.includes('bodies')) {
    const b = bodyNet(name, person, form), arrays = [], F = 1.9, head = { ...b.head, far: F }, root = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), eights = (l) => { const o = new Uint8Array(l.length); for (let i = 0; i < l.length; i += 4) { let t = 0; for (let j = 1; j < 4; j += 1) { o[i + j] = Math.round(l[i + j] * 255); t += o[i + j]; } o[i] = 255 - t; } return o; };
    for (const key of kid(name) ? ['near', 'far'] : small(name) ? ['far', 'small'] : ['far']) {
      const h = b[key], c = h.cloth, keep = (k, l) => arrays.push([`${key}:${k}`, l]); keep('at', Int16Array.from(h.at, (v) => i16(v, F))); keep('normal', Int8Array.from(h.normal, (v) => s8(v))); keep('hue', Uint8Array.from(h.hue, (v) => b8(root(v)))); keep('look', Uint8Array.from(h.look, b8)); keep('bone', Uint8Array.from(h.bone)); keep('weight', eights(h.weight)); keep('index', Uint16Array.from(h.index));
      keep('cAt', Int16Array.from(c.at, (v) => i16(v, F))); keep('cNormal', Int8Array.from(c.normal, (v) => s8(v))); keep('cKind', Uint8Array.from(c.kind)); keep('cEdge', Uint8Array.from(c.edge, (v) => b8(v / 0.25))); keep('cShade', Uint8Array.from(c.shade, b8)); keep('cBone', Uint8Array.from(c.bone)); keep('cWeight', eights(c.weight)); keep('cIndex', Uint16Array.from(c.index)); if (c.with.some((v) => v)) { const all = c.at.length / 3, full = (l, n) => Array.from({ length: all * n }, (_, i) => l[i] ?? 0) /* bangles do not sit */; keep('sit', Int16Array.from(full(c.sit, 3), (v) => i16(v, F))); keep('turned', Int8Array.from(full(c.turned, 3), (v) => s8(v))); keep('with', Uint8Array.from(full(c.with, 1), b8)); } console.log(`  body of ${name} ${key}: skin ${h.index.length / 3}, cloth ${c.index.length / 3} triangles`);
    }
    if (b.coat) { const c = b.coat, keep = (k, l) => arrays.push([`coat:${k}`, l]); head.coat = c.parts; keep('cAt', Int16Array.from(c.at, (v) => i16(v, F))); keep('cNormal', Int8Array.from(c.normal, (v) => s8(v))); keep('cKind', Uint8Array.from(c.kind)); keep('cEdge', Uint8Array.from(c.edge, (v) => b8(v / 0.25))); keep('cShade', Uint8Array.from(c.shade, b8)); keep('cBone', Uint8Array.from(c.bone)); keep('cWeight', eights(c.weight)); keep('cIndex', Uint16Array.from(c.index)); console.log(`  coat of ${name}: ${JSON.stringify(c.parts)} corners of triangles`); }
    const s = b.shade; arrays.push(['shade:at', Int16Array.from(s.at, (v) => i16(v, F))], ['shade:bone', Uint8Array.from(s.bone)], ['shade:weight', eights(s.weight)], ['shade:index', Uint16Array.from(s.index)]); const file = await writeLists(`basera_body_${name}.bin`, head, arrays); console.log(`  basera_body_${name}.bin ${(file.length / 1024).toFixed(0)} KB, shadow ${s.index.length / 3} triangles`);
  }
  if (what.includes('cloth')) console.log(`  cloth of ${name}: ${await paintCloth(name)} KB`);
  if (what.includes('skin')) console.log(`  skin and relief of ${name}: ${(await paintSkin(name, form, person)).join(' and ')} KB`);
}
