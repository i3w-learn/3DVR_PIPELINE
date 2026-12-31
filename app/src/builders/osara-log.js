/**
 * The five children (osara.js): from what an act says of a person to bones. (log: people.)
 *
 * An act tells, in the metres of the set: where one stands, how hips and back are bent, what is looked at, what each hand does (`at` the wrist, `along` the fingers, `palm`),
 * and what the face does. `numbers()` works that out for one moment as nothing but numbers, so that two moments can be mixed; `wear()` puts them on.
 * The head goes most of the way to what is looked at, the eyes go the rest; lids, breath and the small sway of somebody who stands come from the clock. Registers nothing.
 */
import { iris } from './osara-aankh.js';
import { strands } from './osara-baal.js';
import { HANDS, Vyakti } from './osara-tan.js';
import { clamp, clamp01, drift, mix, some } from './osara-stuff.js';

export { HANDS };
/** How long the hand of each is: the grips are told in it. */
export const HAND = { minu: 0.152, bholu: 0.138, aman: 0.153, tara: 0.157, kabir: 0.150 };
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
/** A hand (0 left, 1 right) closed round something long: `at` a place on its axis, `axis` where the thumb points along it, `palm` where the palm looks; `y`, `z`: where in the hand it lies, in hands. */
export function grip(who, i, { at, axis, palm = [0, -1, 0], hand = HANDS.rod, y = 0.30, z = 0.14, elbow, lift = 0 }) { const k = HAND[who], A = V(axis).normalize(), Z = V(palm).negate(); Z.addScaledVector(A, -Z.dot(A)).normalize(); const along = new THREE.Vector3().crossVectors(Z, A.multiplyScalar(i ? -1 : 1)), W = V(at).addScaledVector(along, -y * k).addScaledVector(Z, z * k); return { at: W.toArray(), along: along.toArray(), palm: Z.negate().toArray(), hand, lift, ...(elbow ? { elbow } : {}) }; }
/** A hand whose finger tips meet at `at`. */
export function tips(who, i, { at, along, palm, hand = HANDS.pinch, elbow, out = 0.50, low = 0.25, side = 0.12, lift = 0 }) { const k = HAND[who], Y = V(along).normalize(), P = V(palm); P.addScaledVector(Y, -P.dot(Y)).normalize(); const X = P.clone().cross(Y); return { at: V(at).addScaledVector(Y, -out * k).addScaledVector(P, -low * k).addScaledVector(X, (i ? 1 : -1) * side * k).toArray(), along: Y.toArray(), palm: P.toArray(), hand, lift, ...(elbow ? { elbow } : {}) }; }

/** How long an arm is from shoulder to wrist, and how high the shoulders are over the hips. */
const ARM = { minu: 0.315, bholu: 0.266, aman: 0.340, tara: 0.326, kabir: 0.290 }, TALL = { minu: 0.26, bholu: 0.23, aman: 0.26, tara: 0.27, kabir: 0.25 }, OWN = { minu: 0, bholu: 3.1, aman: 6.7, tara: 9.2, kabir: 12.9 }, TURN = { minu: 0, bholu: 1, aman: 2, tara: 3, kabir: 4 };
/** Where the child's eyes are, in the garden (moved by each scene, in osara-acts.js). */
export const CHILD = [-0.04, 1.24, 0.75];

export class Log {
  constructor(on) { this.shared = { iris: iris(), hairs: strands() }; this.all = Object.fromEntries(Object.keys(HAND).map((n) => [n, new Vyakti(on, n, this.shared)])); this.ready = Promise.all(Object.values(this.all).map((p) => p.ready)).then(() => { this.here = true; }); }
  get stuffs() { return Object.values(this.all).flatMap((p) => p.stuffs); }
  get pictures() { return Object.values(this.all).every((p) => p.map.userData.ready && p.face.map.userData.ready); }
  /** One moment of a person as plain numbers. */
  numbers(who, how) {
    const p = this.all[who]; if (!p.done) return null; const { stand, hips = {}, back = {}, look = [0, 1.2, 3], tilt = 0, nod = 0, open = 0, arms = [], legs = null, feel = {}, eyes = 1 } = how, h = p.info, [dx, dy, dz] = hips.at ?? [0, 0, 0], H = { at: [dx, h.hip + dy, dz], yaw: hips.yaw ?? 0, pitch: hips.pitch ?? 0, roll: hips.roll ?? 0 }, B = { yaw: back.yaw ?? 0, pitch: back.pitch ?? 0, roll: back.roll ?? 0 };
    p.stands(...stand); let head, gaze, hands; for (let round = 0; round < 12; round += 1) { p.pose({ hips: H, back: B, head: {}, arms: null, legs: legs ?? [] }); const eye = new THREE.Vector3().setFromMatrixPosition(p.headTo), to = V(p.toOwn(look)).sub(eye).applyQuaternion(p.cq.clone().invert()), yaw = Math.atan2(to.x, to.z), up = Math.atan2(to.y, Math.hypot(to.x, to.z)), /* over its work a head is turned a little to the child and less bent, so that the smile is seen; the eyes go the rest */ c = V(p.toOwn([...CHILD])).sub(eye).applyQuaternion(p.cq.clone().invert()), hy = clamp(clamp(yaw * 0.78, -0.95, 0.95) + open * clamp(Math.atan2(c.x, c.z) - yaw * 0.78, -0.26, 0.26), -0.95, 0.95), hu = mix(clamp(up * 0.80, -0.62, 0.60), Math.max(clamp(up * 0.80, -0.62, 0.60) + 0.30, -0.24), open * clamp01(-up * 4)), headTo = { yaw: hy, pitch: -hu + nod, roll: tilt - 0.75 * B.roll }; head = headTo; gaze = [clamp(yaw - hy, -0.34, 0.34) * eyes, clamp(up - hu, -0.26, 0.24) * eyes]; p.nod(head);
    hands = [0, 1].map((i) => { let a = arms[i]; if (typeof a === 'function') a = a(p); if (!a) a = { ...p.hang(i), own: true }; const s = i ? -1 : 1, at = a.own ? p.toRoom(a.at) : a.at, way = (v) => (a.own ? p.wayToRoom(v) : [...v]); return { at: [...at], along: way(a.along), palm: way(a.palm), elbow: a.own ? p.wayToRoom(a.elbow ?? [s * 0.6, -1, -0.35]) : a.elbow ? [...a.elbow] : p.wayToRoom([s * 0.75, -0.8, -0.3]), hand: a.hand ?? HANDS.soft, lift: a.lift ?? 0 }; });
    /* what a hand wants and an arm is too short for, the back gives: it leans there just as far as is missing */ let far = 0; for (const [i, a] of hands.entries()) { const from = p.toRoom(p.arms[i].S.clone().applyMatrix4(p.chestTo)), way = V(a.at).sub(V(from)), miss = way.length() - ARM[who]; if (miss < 0.001) continue; far = Math.max(far, miss); const s = p.wayToOwn(way.normalize().toArray()).map((v) => v * miss * 1.1); B.pitch = Math.min(0.80, B.pitch + clamp((s[2] - 0.25 * s[1]) / TALL[who], -0.12, 0.12)); B.roll = clamp(B.roll - s[0] / TALL[who], -0.45, 0.45); B.yaw = clamp(B.yaw + (i ? 1 : -1) * 0.5 * s[2] / TALL[who], -0.6, 0.6); } if (far < 0.003) break; }
    return { stand: [...stand], hips: H, back: B, head, gaze, arms: hands, legs, lap: how.lap ?? 0, feel: { ...feel } };
  }
  /** Put it on; `clock` runs on for breath and lids. */
  wear(who, n, clock) {
    const p = this.all[who]; if (!p.done || !n) return; const own = OWN[who], breath = 0.010 * Math.sin(clock * 1.5 + own), sway = drift(clock, own); p.lays(n.lap ?? 0); p.stands(...n.stand); p.pose({ hips: { ...n.hips, roll: n.hips.roll + 0.008 * sway }, back: { ...n.back, pitch: n.back.pitch - breath, yaw: n.back.yaw + 0.012 * drift(clock * 0.8, own + 2) }, head: { yaw: n.head.yaw + 0.018 * drift(clock * 0.9, own + 5), pitch: n.head.pitch + breath + 0.012 * drift(clock * 0.7, own + 7), roll: n.head.roll + 0.014 * drift(clock * 0.6, own + 9) }, arms: null, legs: n.legs ?? [] });
    n.arms.forEach((a, i) => p.reach(i, { at: p.toOwn(a.at), along: p.wayToOwn(a.along), palm: p.wayToOwn(a.palm), elbow: p.wayToOwn(a.elbow), hand: a.hand, lift: a.lift }));
    // They blink by turns, each about every four seconds, 0.15 of a second long: seldom two at once.
    const beat = clock / 0.85, k = Math.floor(beat), mine = ((k % 5) + 5) % 5 === TURN[who], d = mine ? (beat - k - 0.2 - 0.6 * some(k, 2)) * 0.85 : 9, lid = Math.max(0, 1 - Math.abs(d) / 0.075), f = { ...n.feel }, glad = Math.max(...[f.glad ?? 0].flat()); f.shut = Math.max(f.shut ?? 0, lid * (1 - glad)); p.feel(f, [[n.gaze[0] - 0.02, n.gaze[1]], [n.gaze[0] + 0.02, n.gaze[1]]]);
  }
  remove() { for (const p of Object.values(this.all)) p.remove(); this.shared.iris.dispose(); this.shared.hairs.dispose(); }
}
