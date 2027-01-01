#!/usr/bin/env node
/**
 * The great model of a child's teeth in "Our teeth" (app/src/builders/muskaan-namoona.js), worked out from numbers. (jabda: jaw.)
 *
 *   node tools/build/muskaan-jabda.js       writes app/assets/textures/muskaan_jabda.bin
 *
 * Two gums and twenty teeth, each its own body; one more milk tooth with its short root (it falls out) and the large new one that comes in its place. In millimetres; the
 * upper jaw's y grows downward from the gum, the lower jaw's upward. Shapes: muskaan-daant.js.
 */
import { NEW, gum, placed, row, tooth, vault } from './muskaan-daant.js';
import { writeLists } from './muskaan-file.js';
import { clamp, clamp01, egg, melt, mix, slope } from './muskaan-form.js';
import { openness, right, surface, thin } from './muskaan-net.js';

const F = 40, i16 = (v) => clamp(Math.round((v / F) * 32767), -32767, 32767), arrays = [], head = { far: F, teeth: [] }; let total = 0;
function keep(name, f, low, high, h, count, around = f, far = 4) {
  const n = thin(f, surface(f, low, high, h), count, 0.25, 0.08, 0.5, false), at = n.at, normal = at.map((p) => slope(f, p, 0.05)), flat = at.flat(), I = n.list; right(flat, normal.flat(), I);
  const deep = at.map((p, i) => mix(0.3, 1, openness(around, p, normal[i], far))); arrays.push([`${name}:at`, Int16Array.from(flat, i16)], [`${name}:normal`, Int8Array.from(normal.flat(), (v) => Math.round(v * 127))], [`${name}:open`, Uint8Array.from(deep, (v) => Math.round(255 * clamp01(v)))], [`${name}:index`, Uint16Array.from(I)]); total += I.length / 3; return I.length / 3;
}
for (const up of [true, false]) {
  const J = up ? 'up' : 'low', { teeth } = row(up), gone = up ? [1, 0] : null, soft = gum(up), open = gone ? gum(up, { gone }) : soft, V = vault(), all = [1, -1].flatMap((m) => teeth.map((t) => placed(t, m, tooth(t.size, !up)))), whole = (x, y, z) => { let d = up ? Math.min(soft(x, y, z), V(x, y, z)) : soft(x, y, z); for (const f of all) d = Math.min(d, f(x, y, z)); return d; };
  const gums = up ? (f) => (x, y, z) => melt(f(x, y, z), V(x, y, z), 2.5) : (f) => f; console.log(J, 'gum', keep(`${J}:gum`, gums(soft), [-27, -12.5, -37], [27, 3.5, 7], 0.6, 2600, whole, 6)); if (gone) console.log(J, 'gum with a gap', keep(`${J}:gap`, gums(open), [-27, -12.5, -37], [27, 3.5, 7], 0.6, 2600, (x, y, z) => Math.min(whole(x, y, z), open(x, y, z)), 6));
  for (const [i, t] of teeth.entries()) { const f = tooth(t.size, !up), [k, W, H, D] = t.size, n = keep(`${J}:${i}`, f, [-W / 2 - 1, -1.6, -D / 2 - 1.5], [W / 2 + 1, H + 1.5, D / 2 + 1.5], 0.3, k === 'mill' ? 330 : 200, (x, y, z) => { /* in its own space: the gum and its neighbours */ const c = Math.cos(t.turn), s = Math.sin(t.turn); return whole(x * c + z * s + t.at[0], y, -x * s + z * c + t.at[1]); }, 3); head.teeth.push({ jaw: J, i, kind: k, at: t.at, turn: t.turn, size: [W, H, D] }); console.log(J, i, k, n); }
}
{ /* the milk tooth that falls: its crown and what is left of its root, a short hollow stump; and the new one */ const S = row(true).teeth[0].size, crown = tooth(S), stump = (x, y, z) => melt(crown(x, y, z), egg(x, y, z, [0, -1.0, -0.2], [S[1] * 0.36, 2.4, S[3] * 0.36]), 1.2); keep('falls', stump, [-5, -5, -5], [5, S[2] + 2, 5], 0.3, 300, stump, 3); const f = tooth(NEW); keep('new', f, [-6, -2, -5], [6, NEW[2] + 2, 5], 0.3, 320, f, 3); head.new = NEW; }
const file = await writeLists('muskaan_jabda.bin', head, arrays); console.log(`muskaan_jabda.bin ${(file.length / 1024).toFixed(0)} KB, ${total} triangles in all`);
