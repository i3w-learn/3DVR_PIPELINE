/**
 * The two people of "Tens and ones" (baans.js): from what the play says of a person to bones. (log: people.)
 *
 * The play tells, in the metres of the veranda: where one stands or sits, how hips and back are bent, what is looked at, what each hand does (`at` the wrist, `along` the
 * fingers, `palm`), and what the face does. The head goes most of the way to what is looked at, the eyes go the rest; what an arm is too short for the back
 * gives; lids, breath and a small sway come from the clock. Registers nothing.
 */
import { iris } from './baans-aankh.js';
import { strands } from './baans-baal.js';
import { HANDS, Vyakti } from './baans-tan.js';
import { clamp, clamp01, drift, mix, some } from './baans-stuff.js';

export { HANDS };
export const WHO = ['kanu', 'dada'];
/** How long a hand is, an arm to the wrist, and how high the shoulders are over the hips, in metres of the veranda. */
export const HAND = { kanu: 0.138 * 1.28, dada: 0.226 }; const ARM = { kanu: 0.262 * 1.28, dada: 0.515 }, TALL = { kanu: 0.23 * 1.28, dada: 0.42 }, OWN = { kanu: 0, dada: 3.1 };
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
/** A hand (0 left, 1 right) closed round something long: `at` a place on its axis, `axis` where the thumb points along it, `palm` where the palm looks; `y`, `z`: where in the hand it lies, in hands. */
export function grip(who, i, { at, axis, palm = [0, -1, 0], hand = HANDS.rod, y = 0.30, z = 0.14, elbow = [i ? -0.75 : 0.75, -0.8, -0.3], lift = 0 }) { const k = HAND[who], A = V(axis).normalize(), Z = V(palm).negate(); Z.addScaledVector(A, -Z.dot(A)).normalize(); const along = new THREE.Vector3().crossVectors(Z, A.multiplyScalar(i ? -1 : 1)), W = V(at).addScaledVector(along, -y * k).addScaledVector(Z, z * k); return { at: W.toArray(), along: along.toArray(), palm: Z.negate().toArray(), hand, lift, elbow }; }
/** A hand whose finger tips meet at `at`. */
export function tips(who, i, { at, along, palm, hand = HANDS.pinch, elbow = [i ? -0.75 : 0.75, -0.8, -0.3], out = 0.50, low = 0.25, side = 0.12, lift = 0 }) { const k = HAND[who], Y = V(along).normalize(), P = V(palm); P.addScaledVector(Y, -P.dot(Y)).normalize(); const X = P.clone().cross(Y); return { at: V(at).addScaledVector(Y, -out * k).addScaledVector(P, -low * k).addScaledVector(X, (i ? 1 : -1) * side * k).toArray(), along: Y.toArray(), palm: P.toArray(), hand, lift, elbow }; }

export class Log {
  constructor(on, sun) { this.eye = [0, 0.8, 0]; this.shared = { iris: iris(), hairs: strands(), sun }; this.all = Object.fromEntries(WHO.map((n) => [n, new Vyakti(on, n, this.shared)])); this.ready = Promise.all(Object.values(this.all).map((p) => p.ready)).then(() => { this.here = true; }); }
  get pictures() { return Object.values(this.all).every((p) => p.map.userData.ready && p.face.map.userData.ready && p.face.relief.userData.ready); }
  /** One moment of a person as plain numbers. */
  numbers(who, how) {
    const p = this.all[who]; if (!p.done) return null; const { stand, hips = {}, back = {}, look = 'child', tilt = 0, nod = 0, shake = 0, open = 0, chin = 0.3, arms = [], legs = null, feel = {}, eyes = 1 } = how, h = p.info, [dx, dy, dz] = hips.at ?? [0, 0, 0], H = { at: [dx, h.hip + dy, dz], yaw: hips.yaw ?? 0, pitch: hips.pitch ?? 0, roll: hips.roll ?? 0 }, B = { yaw: back.yaw ?? 0, pitch: back.pitch ?? 0, roll: back.roll ?? 0 }, see = (l) => (l === 'child' ? this.eye : Array.isArray(l) ? l : l.mixed ? [0, 1, 2].map((q) => mix(see(l.mixed[0])[q], see(l.mixed[1])[q], l.mixed[2])) : p.toRoom([0, 1, 2])), to0 = see(look);
    p.stands(...stand); let head, gaze, hands; for (let round = 0; round < 10; round += 1) { p.pose({ hips: H, back: B, head: {}, arms: null, legs: legs ?? [] }); const eye = new THREE.Vector3().setFromMatrixPosition(p.headTo), to = V(p.toOwn(to0)).sub(eye).applyQuaternion(p.cq.clone().invert()), yaw = Math.atan2(to.x, to.z), up = Math.atan2(to.y, Math.hypot(to.x, to.z)), /* over its work a head is less bent, so that the smile is seen; the eyes go the rest */ c = V(p.toOwn(this.eye)).sub(eye).applyQuaternion(p.cq.clone().invert()), hy = clamp(yaw * 0.78 + open * clamp(Math.atan2(c.x, c.z) - yaw * 0.78, -0.26, 0.26), -0.95, 0.95), base = clamp(up * 0.74, -0.62, 0.7), hu0 = mix(base, Math.max(base + 0.30, -0.24), open * clamp01(-up * 4)), low = H.pitch + B.pitch - hu0, hu = low > chin ? hu0 + low - chin : hu0; head = { yaw: hy, pitch: -hu + nod, roll: tilt }; gaze = [clamp(yaw - hy, -0.34, 0.34) * eyes, clamp(up - hu, -0.36, 0.24) * eyes]; head.yaw += shake; p.nod(head); /* however the back is bent, the line of the eyes stays nearly level */ for (let e = 0; e < 2; e += 1) { head.roll -= 0.85 * (Math.asin(clamp(p.headWay(1, 0, 0)[1], -1, 1)) - tilt); p.nod(head); }
      hands = [0, 1].map((i) => { let a = arms[i]; if (typeof a === 'function') a = a(p); if (!a) a = { ...p.hang(i), own: true }; const s = i ? -1 : 1, at = a.own ? p.toRoom(a.at) : a.at, way = (v) => (a.own ? p.wayToRoom(v) : [...v]); return { at: [...at], along: way(a.along), palm: way(a.palm), elbow: a.own ? p.wayToRoom(a.elbow ?? [s * 0.6, -1, -0.35]) : a.elbow ?? [s * 0.75, -0.8, -0.3], hand: a.hand ?? HANDS.soft, lift: a.lift ?? 0, own: a.own }; });
      let far = 0; if (how.stiff) break; for (const [i, a] of hands.entries()) { if (a.own) continue; const from = p.toRoom(p.arms[i].S.clone().applyMatrix4(p.chestTo)), way = V(a.at).sub(V(from)), miss = way.length() - ARM[who]; if (miss < 0.001) continue; far = Math.max(far, miss); const s = p.wayToOwn(way.normalize().toArray()).map((v) => v * miss * 1.1); B.pitch = Math.min(0.80, B.pitch + clamp((s[2] - 0.25 * s[1]) / TALL[who], -0.12, 0.12)); B.roll = clamp(B.roll - s[0] / TALL[who], -0.45, 0.45); B.yaw = clamp(B.yaw + (i ? 1 : -1) * 0.5 * s[2] / TALL[who], -0.6, 0.6); } if (far < 0.003) break; this.missed = far; }
    return { far: Math.hypot(...p.toOwn(to0).map((v, q) => v - new THREE.Vector3().setFromMatrixPosition(p.headTo).toArray()[q])), stand: [...stand], hips: H, back: B, head, gaze, arms: hands, legs, lap: how.lap ?? 0, feel: { ...feel } };
  }
  /** Put it on; `clock` runs on for breath and lids. */
  wear(who, n, clock) {
    const p = this.all[who]; if (!p.done || !n) return; const own = OWN[who], breath = 0.010 * Math.sin(clock * 1.5 + own), sway = drift(clock, own); p.lays(n.lap, n.hips.at[1] + (n.lap ? 0.02 : 0)); p.stands(...n.stand); p.pose({ hips: { ...n.hips, roll: n.hips.roll + 0.008 * sway }, back: { ...n.back, pitch: n.back.pitch - breath, yaw: n.back.yaw + 0.012 * drift(clock * 0.8, own + 2) }, head: { yaw: n.head.yaw + 0.018 * drift(clock * 0.9, own + 5), pitch: n.head.pitch + breath + 0.012 * drift(clock * 0.7, own + 7), roll: n.head.roll + 0.014 * drift(clock * 0.6, own + 9) }, arms: null, legs: n.legs ?? [] });
    n.arms.forEach((a, i) => p.reach(i, { at: p.toOwn(a.at), along: p.wayToOwn(a.along), palm: p.wayToOwn(a.palm), elbow: p.wayToOwn(a.elbow), hand: a.hand, lift: a.lift }));
    /* they blink by turns, each about every four seconds: never two at once */ const beat = clock / 2.1, k = Math.floor(beat), mine = ((k % 2) + 2) % 2 === WHO.indexOf(who), d = mine ? (beat - k - 0.2 - 0.6 * some(k, 2)) * 2.1 : 9, lid = Math.max(0, 1 - Math.abs(d) / 0.075), f = { ...n.feel }, glad = Math.max(...[f.glad ?? 0].flat()); f.shut = Math.max(f.shut ?? 0, lid * (1 - glad)); const open = (f.laugh ?? 0) + (f.oh ?? 0) + (f.kiss ?? 0); if (open > 1) for (const e of ['laugh', 'oh', 'kiss']) f[e] = (f[e] ?? 0) / open; f.smile = (f.smile ?? 0) * (1 - Math.min(1, open)); p.feel(f, (() => { /* both eyes meet at what is looked at */ const near = Math.min(0.03, 0.02 / Math.max(0.35, n.far ?? 2)); return [[n.gaze[0] - near, n.gaze[1]], [n.gaze[0] + near, n.gaze[1]]]; })());
  }
  /** Where a finger's tip is (0 thumb ... 4 little finger), in the veranda. */
  tip(who, i, f) { const p = this.all[who], k = p.info.hand; return new THREE.Vector3(0, 0.085 * k, 0).applyMatrix4(p.bones[p.arms[i].fingers[f].ids[2]].matrixWorld).applyMatrix4(p.group.matrix); }
  remove() { for (const p of Object.values(this.all)) p.remove(); this.shared.iris.dispose(); this.shared.hairs.dispose(); }
}
