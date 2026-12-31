/**
 * The joke of "Patterns" (rangoli.js): the myna has hidden the banana that comes next. While it is asked what comes next only her
 * head looks over the wall; when the voice says it she comes up with the banana in her feet and lays it in its dish. Afterwards
 * she carries it down to the low step, where the child may put it back, and watches from the wall beside its dish. Registers nothing.
 */
import { BENCH, PLACES } from './rangoli-chauki.js';
import { KINDS, late, rest } from './rangoli-katar.js';
import { V, clamp, clamp01, mix, smooth } from './rangoli-stuff.js';

export const POST = [-1.93, BENCH.wall + 0.1, BENCH.back - 0.04];
const HID = [1.68, 1.12, -2.10], PEEK = [1.68, 1.43, -2.08], SIT = [1.70, BENCH.wall + 0.012, BENCH.back - 0.07], GRIP = 0.115;
/** Where she looks after each flight. */
const FACE = [-0.45, -0.45, -0.5, -0.5, -0.5, -0.4, -0.55, 0.75];
/** The flights of one step, one after the other: [from second, to second, through which points]. `slot`: where the banana lies on the low step. */
function flights(kind, w, yours, long, slot) {
  const hollow = rest(kind, PLACES.length - 1), on = [hollow[0], hollow[1] + GRIP, hollow[2]], there = w.answer + late(kind), low = [slot[0], slot[1] + GRIP * 0.75, slot[2]];
  return [[w.ask - 1.0, w.ask + 0.02, [POST, [-1.2, 1.95, -2.5], [1.1, 1.90, -2.6], HID]], [w.ask + 0.14, w.ask + 0.46, [HID, PEEK]], [w.answer - 0.03, there, [PEEK, [1.66, 1.90, -2.0], [1.42, 1.74, -1.66], on]], [there + 0.12, there + 0.66, [on, [1.42, 1.64, -1.62], [1.62, 1.74, -1.78], SIT]], [yours - 0.45, yours - 0.02, [SIT, [1.52, 1.72, -1.7], on]], [yours, yours + 0.95, [on, [mix(on[0], low[0], 0.25), 1.46, -1.36], [mix(on[0], low[0], 0.8), 1.24, -1.22], low]], [yours + 1.05, yours + 1.85, [low, [mix(low[0], SIT[0], 0.4), 1.26, -1.22], [mix(low[0], SIT[0], 0.9), 1.62, -1.55], SIT]], [long - 1.35, long - 0.05, [SIT, [1.1, 1.92, -2.5], [-1.2, 1.95, -2.5], POST]]];
}
const at = new THREE.Vector3(), ahead = new THREE.Vector3();
/** The myna at second `t` of such a step: { at, turn, fly, look } to be laid over her pose at rest, or null; `held`: where the banana is while she carries it. */
export function thief(t, kind, w, yours, long, slot) {
  const all = flights(kind, w, yours, long, slot), i = all.findLastIndex((f) => t >= f[0]); if (i < 0) return null; const [from, to, way] = all[i], k = clamp01((t - from) / (to - from)), q = i === 2 ? k ** 0.85 : smooth(k), curve = new THREE.CatmullRomCurve3(way.map((p) => V(...p)), false, 'centripetal'); curve.getPoint(q, at); curve.getPoint(Math.min(1, q + 0.04), ahead);
  /* she looks where she flies, and turns to the class when she comes down */ const before = i ? FACE[i - 1] : 0.75, dir = i === 1 ? before : clamp(Math.atan2(ahead.x - at.x, ahead.z - at.z), -1.35, 1.35), turn = k >= 1 ? FACE[i] : k < 0.6 ? mix(before, dir, smooth(k * 4)) : mix(dir, FACE[i], smooth((k - 0.6) / 0.4)), out = { at: at.toArray(), turn, fly: i === 1 ? 0 : Math.min(1, k * 7, (1 - k) * 6), held: null }; if ((i === 2 || i === 5) && k < 1) out.held = [out.at[0], out.at[1] - GRIP * (i === 5 ? mix(1, 0.75, q) : 1), out.at[2]];
  /* one eye to this side, one to that, and then at the class: nobody has seen anything */ if (i === 1) { const u = (t - to) / Math.max(0.4, w.answer - to); out.look = [mix(mix(0, -0.8, smooth(u * 5 + 0.6)), mix(0.7, 0, smooth((u - 0.68) * 6)), smooth((u - 0.32) * 6)), 0.12, 0.22 * smooth((u - 0.7) * 5)]; } if (i === 3 && k >= 1) out.look = [0.15 * Math.sin(t * 2), 0.15, 0.2 * Math.sin(t * 3.1)]; return out;
}
