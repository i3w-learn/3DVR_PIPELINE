/**
 * What answers a touch in "Skip counting" (osara.js; jawab: answer): every pair, print and note that was counted, every child, the bird, and the stone he will jump to. A touched thing hops, and all
 * that were counted up to it hop and light one after another, with their stones: so one can count again with a finger. An answer is laid over what is seen anyway; it can never change the count,
 * the voice or the step. Registers nothing.
 */
import { PLACE, SLOT, X } from './osara-ghar.js';
import { PRINTS } from './osara-acts.js';
import { SIDE } from './osara-manch.js';
import { hold, swing } from './osara-chhuo.js';
import { arc, blend, clamp01 } from './osara-stuff.js';

const LAUGH = { laugh: 0.95, smile: 0.45, glad: 0.10, browUp: 0.32, wide: 0.2 }, OH = { smile: 0.6, oh: 0.45, browUp: 0.75, wide: 0.8 };
/** Make the balls. `P`: the play. */
export function listen(P, who) {
  const { touch, set } = P, put = (out, a) => (a ? (set.localToWorld(out.set(a[0], a[1], a[2])), P.el.object3D.worldToLocal(out), undefined) : false), part = () => P.acts.part(P.now?.i ?? 0), lies = (k) => { const s = P.acts.step(P.now?.i ?? 0); return P.counted > k && s.part; }, big = () => P.set.scale.x;
  for (let k = 0; k < 10; k += 1) touch.add(`thing${k}`, 0.066, (out) => { const p = part(), q = P.q; if (!q || p === 'wide' || !lies(k)) return false; const o = p === 'twos' ? q.shoes[k][0] && [0, 1, 2].map((n) => (q.shoes[k][0].at[n] + q.shoes[k][1].at[n]) / 2 + (n === 1 ? 0.03 : 0)) : p === 'fives' ? PRINTS[k] : q.notes[k]?.at; return put(out, o); });
  for (const w of who) touch.add(w, 0.105, (out) => { const o = P.q?.[w], p = P.log.all[w]; if (!o || !p.done || o.stand[1] < P.acts.step(P.now.i).part?.length * -0.2) return false; const h = p.toRoom(p.onHead(0, 0, 0.3).toArray()); return P.sunk?.(w) ? false : put(out, h); });
  touch.add('bird', 0.085, (out) => (P.bird.group.visible ? put(out, [P.bird.group.position.x, P.bird.group.position.y + 0.42 * P.bird.group.scale.x, P.bird.group.position.z]) : false));
  touch.add('stone', 0.052, (out) => { const p = part(), n = P.nextStone; if (p === 'wide' || n === null || n === undefined || n > 9) return false; const path = P.paths[p]; return put(out, [X(p, SLOT(n), PLACE[p].path), path.top - path.high * 0.5, -PLACE[p].path + 0.04]); });
  for (const [name, x, y, z, r] of [['shoes', -SIDE, 0.12, 0.95, 0.30], ['notes', SIDE, 0.12, 0.95, 0.30], ['prints', 0, 1.13, -1.35, 0.42]]) touch.add(name, r, (out) => (P.acts.step(P.now?.i ?? 0).act === 'bye' ? put(out, [x, y, z]) : false)); void big;
}
/** Lay the answers over the moment `q`. Gives how bright each stone is besides, and what the bird and the next stone do. */
export function answer(P, q, who) {
  const { touch, acts } = P, i = P.now.i, s = acts.step(i), part = acts.part(i), shine = Array(10).fill(0), out = { shine, bird: { sing: 0, up: 0, turn: 0, crest: 0 }, stone: 0 };
  if (part !== 'wide') for (let k = 0; k < 10; k += 1) touch.of(`thing${k}`, (n, t) => { if (n === 0) for (let j = 0; j <= k; j += 1) { const w = t - (k - j) * 0 - j * 0.09 * (j === k ? 0 : 1), late = j === k ? t : w, hop = late > 0 && late < 0.42 ? arc(late / 0.42) : 0, lit = hold(Math.max(0, late), 0.08, 0.9 + 0.09 * k, 0.4); shine[j] = Math.max(shine[j], lit); lift(q, part, j, 0.030 * hop, 0); if (part === 'fives' && q.prints?.[j]?.here) q.prints[j].lit = Math.max(q.prints[j].lit, 5.6 * lit); } else { lift(q, part, k, 0.018 * Math.abs(swing(t, 1.6, 2.2)), 0.42 * swing(t, 1.8, 2.0)); shine[k] = Math.max(shine[k], hold(t, 0.08, 0.7, 0.4)); if (part === 'fives' && q.prints?.[k]?.here) q.prints[k].lit = Math.max(q.prints[k].lit, 5.6 * clamp01(t / 0.9) * hold(t, 0.05, 1.5, 0.4)); } });
  for (const w of who) touch.of(w, (n, t) => { const o = q[w]; if (!o) return; const k = hold(t, 0.12, 1.3, 0.4); o.feel = blend(o.feel, n ? OH : LAUGH, k); o.look = blend(o.look, acts.child(part), k); o.tilt = (o.tilt ?? 0) + (n ? 0.16 * Math.sin(t * 5) : 0.09 * Math.sin(t * 8)) * k; if (n) o.nod = (o.nod ?? 0) + 0.05 * Math.sin(t * 9) * k; });
  touch.of('bird', (n, t) => { const b = out.bird; b.crest = Math.max(b.crest, hold(t, 0.12, 1.4, 0.4)); if (n) { b.up += 0.10 * Math.max(0, swing(t, 1.1, 1.2)); b.turn += 0; b.sing = Math.max(b.sing, 0.5 * hold(t, 0.1, 0.5, 0.3)); } else b.sing = Math.max(b.sing, hold(t, 0.12, 1.2, 0.3)); });
  touch.of('stone', (n, t) => { out.stone += n ? -0.004 * Math.abs(swing(t, 2.2, 2.0)) : -0.012 * arc(clamp01(t / 0.4)); out.bird.crest = Math.max(out.bird.crest, hold(t, 0.12, 0.9, 0.4)); });
  if (s.act === 'bye') { touch.of('shoes', (n, t) => { q.heapUp = (q.heapUp ?? 0) + 0.035 * Math.abs(swing(t, n ? 1.6 : 1.1, 2.0)); q.stands[0] = Math.max(q.stands[0], hold(t, 0.1, 1, 0.4)); }); touch.of('notes', (n, t) => { for (let k = 0; k < 10; k += 1) { const w = t - (n ? k : 9 - k) * 0.05; if (w > 0) q.notes[k].at = [q.notes[k].at[0], q.notes[k].at[1] + 0.03 * arc(clamp01(w / 0.4)), q.notes[k].at[2]]; } q.stands[1] = Math.max(q.stands[1], hold(t, 0.1, 1, 0.4)); }); touch.of('prints', (n, t) => { q.prints.forEach((p, k) => { const w = t - (n ? 9 - k : k) * 0.06; if (w > 0) p.lit = Math.max(p.lit, 5.6 * hold(w, 0.1, 0.9, 0.4)); }); }); }
  return out;
}
/** Thing j goes `up` metres and turns by `turn`. */
function lift(q, part, j, up, turn) { const Q = (o) => o.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...(part === 'twos' ? [0, 1, 0] : [0, 0, 1])), turn)); if (part === 'twos') q.shoes[j].forEach((o, m) => { if (o) q.shoes[j][m] = { at: [o.at[0], o.at[1] + up, o.at[2] + up * 0.3], q: turn ? Q(o) : o.q }; }); else if (part === 'tens' && q.notes[j]) q.notes[j] = { ...q.notes[j], at: [q.notes[j].at[0], q.notes[j].at[1] + up, q.notes[j].at[2] + up * 0.4], q: turn ? Q(q.notes[j]) : q.notes[j].q }; }
