/**
 * What answers a touch in "This and that" (kinara.js): the two children, the boat, the crab, every shell, the sail, the lighthouse, every ship, the gulls, the wave, the bucket, the rock, and the hens behind us. An answer is laid over what is seen anyway and goes back to
 * nothing, so it can never change the voice or the step; a second touch has another answer than the first. (jawab: answer.) Registers nothing.
 */
import { hold, swing } from './kinara-chhuo.js';
import { masti } from './kinara-masti.js';
import { rim } from './kinara-naav.js';
import { SLAB } from './kinara-patthar.js';
import { SEA } from './kinara-dher.js';
import { arc, clamp01, smooth } from './kinara-stuff.js';

/** Make the balls. `P`: the play. */
export function listen(P) {
  const { touch, set } = P, put = (out, a) => (a ? (set.localToWorld(out.set(a[0], a[1], a[2])), P.el.object3D.worldToLocal(out), undefined) : false);
  for (const w of ['mahi', 'bittu']) touch.add(w, 0.15, (out) => { const p = P.log.all[w]; return P.q?.[w] && p.done ? put(out, p.toRoom(p.onHead(0, -0.5, 0.2).toArray())) : false; });
  touch.add('boat', 0.34, (out) => put(out, rim(0.80, 1, -0.16))); touch.add('crab', 0.17, (out) => (P.q?.crab ? put(out, [P.q.crab.at[0], P.q.crab.at[1] + 0.09, P.q.crab.at[2]]) : false)); for (let k = 0; k < 7; k += 1) touch.add(`shell${k}`, 0.085, (out) => { const o = P.q?.shells[k]; return o && o.size > 0.5 ? put(out, [o.at[0], o.at[1] + 0.03, o.at[2]]) : false; });
  listenMore(P, put); touch.add('sail', 3.6, (out) => put(out, [P.q?.sail.at[0] ?? 0, 2.8, P.q?.sail.at[2] ?? -44])); touch.add('light', 10, (out) => put(out, [P.q?.light.at[0] ?? 0, 9.5, P.q?.light.at[2] ?? -112])); for (let k = 0; k < 5; k += 1) touch.add(`ship${k}`, 7.2, (out) => { const o = P.q?.ships?.[k]; return o ? put(out, [o.at[0], 6 + SEA, o.at[2]]) : false; });
}
/** The rest of the shore. */
export function listenMore(P, put) {
  const { touch } = P; for (let k = 0; k < 6; k += 1) touch.add(`gull${k}`, k < 3 ? 0.85 : 2.4, (out) => put(out, P.door.gullAt[k]?.slice(0, 3))); touch.add('wave', 0.55, (out) => put(out, [0.72, 0.15, -7.4])); touch.add('wave2', 0.55, (out) => put(out, [-1.2, 0.15, -8.0]));
  touch.add('bucket', 0.115, (out) => { const m = P.stone.pail; return m.visible ? put(out, new THREE.Vector3(0, 0.10, 0).applyQuaternion(m.quaternion).add(m.position).toArray()) : false; }); touch.add('rock', 0.15, (out) => put(out, [SLAB.x + 0.06, 0.13, SLAB.z + 0.26])); for (let k = 0; k < 3; k += 1) touch.add(`hen${k}`, 0.24, (out) => (P.gaon.back ? put(out, P.gaon.hens[k].at) : false));
}
/** Lay the answers over the moment `q`. */
export function answer(P, q) {
  const { touch } = P, all = P.log.all, FUN = { mahi: ['giggle', 'twirl'], bittu: ['hop', 'cheeks'] }; q.boatRock = 0; q.boatHop = 0; q.sailUp = 0; q.lightLit = 0;
  for (const w of ['mahi', 'bittu']) touch.of(w, (n, t) => { if (q[w] && all[w].done) masti(q[w], all[w], FUN[w][n], t, { keep: q[w].arms }); });
  touch.of('boat', (n, t) => { if (n) q.boatHop += 0.05 * Math.abs(swing(t, 1.6, 2.2)); else q.boatRock += 0.075 * swing(t, 1.3, 1.2); });
  touch.of('crab', (n, t) => { if (!q.crab) return; if (n) { const x = 0.16 * Math.sin(Math.PI * clamp01(t / 2.4)); q.crab.at = [q.crab.at[0] - x, q.crab.at[1], q.crab.at[2]]; q.crab.walk += x; q.crab.go = Math.max(q.crab.go, hold(t, 0.1, 2.0, 0.4)); } else { q.crab.wave = Math.max(q.crab.wave, hold(t, 0.15, 2.2, 0.5)); q.crab.snap = Math.max(q.crab.snap, hold(t, 0.1, 2.0, 0.4) * (0.5 + 0.5 * Math.sin(t * 14))); } });
  for (let k = 0; k < 7; k += 1) touch.of(`shell${k}`, (n, t) => { const o = q.shells[k]; if (!o) return; o.at = [o.at[0], o.at[1] + (n ? 0.05 : 0.10) * arc(clamp01(t / 0.5)), o.at[2]]; if (n) o.yaw += Math.PI * 2 * clamp01(t / 0.9); else o.roll = 0.3 * swing(t, 2.2, 2.0); });
  touch.of('sail', (n, t) => { if (n) q.sailTurn = (q.sailTurn ?? 0) + 0.5 * Math.sin(Math.PI * clamp01(t / 2.4)); else q.sailUp += 0.7 * Math.abs(swing(t, 1.2, 1.4)); q.sail.k = Math.max(q.sail.k, hold(t, 0.1, 1.6, 0.6)); }); touch.of('light', (n, t) => { q.light.k = Math.max(q.light.k, hold(t, 0.1, 2.4, 0.6)); q.lightLit = Math.max(q.lightLit, hold(t, 0.1, n ? 2.8 : 1.4, 0.5)); });
  q.gullGo = []; q.gullUp = []; for (let k = 0; k < 6; k += 1) touch.of(`gull${k}`, (n, t) => { if (n) q.gullGo[k] = (q.gullGo[k] ?? 0) + (Math.PI * 2 / 1.5) * smooth(t / 3.9); else q.gullUp[k] = (q.gullUp[k] ?? 0) + (k < 3 ? 0.55 : 1.5) * Math.sin(Math.PI * clamp01(t / 1.8)); });
  q.surge = 0; q.spark = 0; for (const w of ['wave', 'wave2']) touch.of(w, (n, t) => { if (n) q.spark = Math.max(q.spark, hold(t, 0.15, 2.0, 1.2)); else q.surge = Math.max(q.surge, Math.sin(Math.PI * clamp01(t / 2.8))); });
  q.rock = 0; q.ripple = 0; touch.of('rock', (n, t) => { if (n) q.ripple = Math.max(q.ripple, hold(t, 0.1, 1.4, 1.0)); else q.rock = Math.max(q.rock, hold(t, 0.12, 1.0, 0.8)); });
  q.hens = [0, 1, 2].map(() => ({ hop: 0, peck: 0 })); q.hens.forEach((o, k) => touch.of(`hen${k}`, (n, t) => { if (n) o.peck = Math.max(o.peck, hold(t, 0.15, 2.4, 0.5)); else o.hop += 0.16 * arc(clamp01(t / 0.45)) + 0.10 * arc(clamp01((t - 0.5) / 0.4)); }));
  for (let k = 0; k < 5; k += 1) touch.of(`ship${k}`, (n, t) => { const o = q.ships?.[k]; if (!o) return; if (n) o.yaw += 0.35 * swing(t, 0.7, 1.1); else o.up = (o.up ?? 0) + 2.2 * arc(clamp01(t / 0.7)); });
}
/** The bucket, after everything else has said where it is: it swings, or turns once round itself. */
export function pail(P, o) { if (!o) return; P.touch.of('bucket', (n, t) => { o.q = (o.q ?? new THREE.Quaternion()).clone().multiply(new THREE.Quaternion().setFromAxisAngle(n ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1), n ? Math.PI * 2 * smooth(t / 1.1) : (o.grip ? 0.34 : 0.10) * swing(t, 1.5, 1.3))); }); }
