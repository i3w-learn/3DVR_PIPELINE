/**
 * How the ten animals of wildplay-animals.js move: the walk, the head that
 * turns to the child, ears, tails, breath and blinks, and `aim`, which points
 * one bone (a trunk, a tail, an arm) any way that is asked. Everything is
 * worked out afresh for each moment; nothing is remembered between two.
 * Registers nothing.
 */

import { eyes, openMouth, stand } from './wildplay-clay.js';

export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
export const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
export const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
export const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));

const TAU = Math.PI * 2;
const Q = new THREE.Quaternion(), P = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3();

/** Everything as it stood when it was made, breathing, blinking, looking ahead. */
export function rest(pet, T, seed = 0) {
  stand(pet);
  const b = pet.bones, breath = Math.sin(T * 2.1 + seed);
  b.chest.scale.setScalar(1 + 0.008 * breath);
  eyes(pet, (T + seed * 1.7) % 4.3 > 0.14);
  openMouth(pet, 0);
  if (pet.ears) for (const ear of pet.ears) {
    ear.rotation.copy(ear.userData.home);
    const flick = Math.max(0, Math.sin(T * 1.3 + seed + ear.userData.side)) ** 12;
    ear.rotation.z += -ear.userData.side * 0.22 * flick * Math.sin(T * 18);
  }
  for (let i = 1; b[`tail${i}`]; i += 1) b[`tail${i}`].rotation.y = 0.13 * Math.sin(T * 2.3 + seed - i * 0.6);
}

/** Legs in stride: `phase` counts strides, `k` is 0 standing to 1 at full stride. */
export function walk(pet, phase, k, wide = 0.42) {
  if (k <= 0.001) return;
  const b = pet.bones;
  const OFF = pet.legs.two ? { HL: 0, HR: 0.5 } : { HL: 0, FL: 0.22, HR: 0.5, FR: 0.72 };
  for (const [leg, off] of Object.entries(OFF)) {
    const u = (((phase + off) % 1) + 1) % 1, down = 0.58;
    let hip, knee = 0;
    if (u < down) hip = mix(-wide, wide, u / down);
    else { const v = (u - down) / (1 - down); hip = mix(wide, -wide, smooth(v)); knee = Math.sin(v * Math.PI) * 0.95; }
    b[`leg${leg}`].rotation.x += (hip - knee * 0.32) * k;
    b[`shin${leg}`].rotation.x += knee * k;
  }
  if (pet.legs.two) for (const [side, s] of [['L', 1], ['R', -1]]) {
    b[`legF${side}`].rotation.x += 0.75 * s * Math.sin(phase * TAU) * k;
    b[`shinF${side}`].rotation.x -= 0.35 * k;
  }
  b.body.position.y += 0.012 * k * Math.sin(phase * TAU * 2);
  b.body.rotation.z += 0.025 * k * Math.sin(phase * TAU);
  b.head.rotation.x += 0.05 * k * Math.sin(phase * TAU * 2 + 1);
}

/** Turn neck and head: `side` + is its own left, `up` + lifts the chin. A long neck shares it out. */
export function look(pet, side, up = 0) {
  const b = pet.bones, necks = [];
  for (const key of ['neck', 'neck1', 'neck2', 'neck3', 'neck4']) if (b[key]) necks.push(b[key]);
  for (const n of necks) { n.rotation.y += (side * 0.4) / necks.length; n.rotation.x -= (up * 0.35) / necks.length; }
  b.head.rotation.y += side * 0.6;
  b.head.rotation.x -= up * 0.65;
}

/** Point a bone: what pointed `from` when it was made points `to` now. Both in the animal's own directions; `k` part of the way. */
export function aim(pet, key, from, to, k = 1) {
  if (k <= 0) return;
  const bone = pet.bones[key];
  P.identity();
  for (let o = bone.parent; o && o !== pet.root; o = o.parent) P.premultiply(o.quaternion);
  Q.setFromUnitVectors(A.set(...from).normalize(), B.set(...to).normalize());
  Q.premultiply(P.invert());
  bone.quaternion.slerp(Q, k);
}
/** Point a whole chain (trunk, tail), one direction a bone. */
export function aimChain(pet, key, ways, k = 1) {
  ways.forEach((to, i) => {
    const a = pet.rest[`${key}${i + 1}`], b = pet.rest[`${key}${i + 2}`] ?? pet.ends?.[key];
    aim(pet, `${key}${i + 1}`, b ? b.map((v, j) => v - a[j]) : to, to, k);
  });
}
