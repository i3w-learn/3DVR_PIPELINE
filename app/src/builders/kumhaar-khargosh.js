/**
 * The grey hare of "व्यंजन" (kumhaar.js), alive: a coat of soft hair over bones, ears, a nose that never rests; and how it hops. As made for "Pets and how we care for
 * them", only this one animal and what it needs. A POSE is a record of numbers: `feet` fore left, fore right, hind left, hind right [across, up, ahead, fold, toe];
 * `hip` [up, ahead]; `pitch` + nose down; `neck` [left, down], `head` [left, down, aside]; an ear [raised, forward, turned]. Registers nothing.
 */
import { Body, Eye, fetchShape, furStuff, quiet, shape } from './kumhaar-fur.js';
import { Leg, blinks, gaze, turnTo } from './kumhaar-rig.js';
import { TAU, clamp01, mix, smooth } from './kumhaar-stuff.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const KIND = { khargosh: { own: 8, layers: 3, fur: { long: 0.0110, fine: 25, gloss: 0.16, lift: 0.85 }, fold: 0.82, eye: { iris: '#5a3214', skin: '#a7a3a0', lash: '#3a2a22', white: '#6a5040', lashes: 0, big: 1.0, flat: 1, ring: 0.2, pupil: 0.52, spark: 1.0 }, breath: 3.6, whiskers: 0.042 } };
export const standing = (home) => ({
  x: 0, y: 0, z: 0, yaw: 0, hip: [0, 0], pitch: 0, roll: 0, arch: 0, side: 0, neck: [0, 0], head: [0, 0, 0], feet: home.map(([x, , z]) => [x, 0, z, 0, 0]), earL: [0, 0, 0], earR: [0, 0, 0], tail: [0, 0], wag: 0.3, flick: 0, jaw: 0, smile: 0.2, tongue: 0, curl: 0, brow: 0, sniff: 0,
  eyes: { lid: 0, happy: 1, wide: 0, soft: 0.1, sad: 0, wet: 0 }, squash: 0, shake: 0, breath: 1, spot: null, wings: [0, 0], flap: 0,
});
/** A pose that is `from` but for what is given. */
export const as = (from, more) => ({ ...from, ...more, eyes: { ...from.eyes, ...more.eyes } });

/** It turns on the spot from `a` to `b`: the feet follow one after the other. */
export function turning(p, home, k, a, b, steps = 2, high = 0.05) {
  const now = mix(a, b, smooth(k)); if (k <= 0 || k >= 1 || Math.abs(b - a) < 0.02) return { ...p, yaw: now };
  const n = Math.max(1, Math.round(steps)); return { ...p, yaw: now, feet: p.feet.map(([x, y, z, fold, toe], i) => { const pair = i === 0 || i === 3 ? 0 : 1, q = clamp01(k) * n, at = Math.min(n - 1, Math.floor(q)), w = clamp01((q - at) * 2 - pair), yaw = mix(a, b, smooth((at + smooth(w)) / n)), d = yaw - now, c = Math.cos(d), s = Math.sin(d), up = Math.sin(Math.PI * w); return [x * c + z * s, y + high * up, z * c - x * s, fold + 0.6 * up, toe + 0.4 * up]; }) };
}
/**
 * A rabbit goes in hops: both hind feet push together, the long back stretches in the air, the fore feet come down first, one a little after the other, and the
 * hind feet swing past them on the outside. `s`: the way gone in metres; `long`: one hop. Between two hops it rests for a moment with a round back.
 */
export function hopping(p, home, s, { long = 0.24, high = 0.055 } = {}) {
  const f = s / long, k = f - Math.floor(f), back = 0.5 * long, go = (a, b) => smooth((k - a) / (b - a)), air = Math.sin(Math.PI * clamp01((k - 0.12) / 0.70)) ** 1.1, crouch = 1 - smooth(k / 0.12) + smooth((k - 0.86) / 0.14), stretch = Math.sin(Math.PI * clamp01((k - 0.10) / 0.55)), gather = Math.sin(Math.PI * clamp01((k - 0.55) / 0.45));
  // Each foot stands while the body goes over it, and is then carried one hop on: the hind feet leave last and land last.
  const foot_ = ([x, , z], from, to, up, wide, fold) => { const m = go(from, to), u = Math.sin(Math.PI * clamp01((k - from) / (to - from))); return [x + wide * u, up * u, z + back - long * k + long * m - back, fold * u, 0.55 * Math.sin(Math.PI * clamp01((k - from) / (to - from) * 1.2)) * (fold > 0 ? 1 : 0.7)]; };
  const [fl, fr, hl, hr] = home; return as(p, { y: p.y + high * 0.45 * air, hip: [p.hip[0] - 0.012 * crouch + 0.35 * high * stretch, p.hip[1]], pitch: p.pitch - 0.16 * stretch + 0.24 * gather, arch: p.arch + 0.16 * crouch + 0.20 * gather - 0.12 * stretch, neck: [p.neck[0], p.neck[1] - 0.10 * stretch - 0.12 * gather], head: [p.head[0], p.head[1] + 0.12 * stretch - 0.14 * gather, p.head[2]],
    feet: [foot_(fl, 0.04, 0.66, high * 0.75, 0, 0.9), foot_(fr, 0.08, 0.72, high * 0.75, 0, 0.9), foot_(hl, 0.16, 0.90, high * 0.6, 0.012, -0.35), foot_(hr, 0.16, 0.90, high * 0.6, -0.012, -0.35)], earL: [p.earL[0] + 0.05 * air, p.earL[1] - 0.45 * air, p.earL[2]], earR: [p.earR[0] + 0.05 * air, p.earR[1] - 0.50 * air, p.earR[2]] });
}
const P = V(), A = V(), B = V(), T = V(), S = V(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), G = new THREE.Quaternion(), N = new THREE.Matrix4();

export class Khargosh {
  constructor(set, name) { this.name = name; this.kind = KIND[name]; this.space = new THREE.Group(); set.add(this.space); this.extras = []; this.ready = fetchShape(name).then((s) => { if (!this.gone) this.build(s); return this; }); }

  build(s) {
    const { kind } = this, m = this.marks = s.marks, b = this.body = new Body(s, furStuff({ ...kind.fur, key: 'hide' }), { layers: kind.layers }); this.space.add(b.group); this.u = b.mesh.material.userData.u;
    this.legs = (m.bird ? [[false, 'L'], [false, 'R']] : [[true, 'L'], [true, 'R'], [false, 'L'], [false, 'R']]).map(([front, n]) => new Leg(b, front, n)); this.home = this.legs.map((l) => l.home); this.STAND = standing(this.home);
    this.eyes = [1, -1].map((side) => new Eye(b, m.eye, side, kind.eye)); this.k = m.headSize; this.u.eyeAt.value.set(Math.abs(m.eye.at[0]), m.eye.at[1], m.eye.at[2], m.eye.ball); this.u.eyeOut.value.set(Math.abs(m.eye.out[0]), m.eye.out[1], m.eye.out[2]); if (m.lips) { this.u.lipLine.value = kind.fold ?? 0.85; this.u.fold.value = kind.fold ? 1 : 0; this.u.lipHue.value.setRGB(...m.lips, THREE.SRGBColorSpace); } this.lidIs(b.geometry, s.corners); if (kind.whiskers) this.whiskers(kind.whiskers); this.built = true;
  }

  /** Fine white whiskers, five on each cheek, bowed by their own weight. */
  whiskers(long) {
    const Pp = [], I = [], at = this.marks.whiskers, n = 5; at.forEach((p, q) => { const s = q ? -1 : 1; for (let i = 0; i < n; i += 1) { const up = 0.34 - i * 0.17, out = 0.95 + 0.05 * i, l = long * (0.8 + 0.25 * Math.sin(i * 1.9 + 1)), y0 = p[1] + (1.5 - i * 0.75) * long * 0.05, z0 = p[2] - i * long * 0.028; for (let j = 0; j <= 4; j += 1) { const k = j / 4, w = long * 0.0085 * (1 - 0.85 * k), x = p[0] + s * out * l * k, y = y0 + up * l * k - 0.30 * l * k * k, z = z0 + 0.16 * l * k - 0.22 * l * k * k, b = Pp.length / 3; Pp.push(x, y - w, z, x, y + w, z); if (j < 4) I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } });
    const m = quiet(new THREE.Mesh(shape(Pp, null, I), new THREE.MeshBasicMaterial({ color: '#fffaf0', side: THREE.DoubleSide, transparent: true, opacity: 0.85 }))); m.frustumCulled = false; this.body.fix('head', m); this.extras.push(m); this.hairs = m;
  }

  /** Its lids have the colour of the skin that lies round its eyes. */
  lidIs(g, corners) {
    const e = this.u.eyeAt.value, P = g.getAttribute('position'), C = g.getAttribute('color'), hue = [0, 0, 0]; let n = 0; for (let i = 0; i < corners; i += 1) { const d = Math.hypot(Math.abs(P.getX(i)) - e.x, P.getY(i) - e.y, P.getZ(i) - e.z) / e.w; if (this.kind.eye.clear ? d < 1.50 || d > 2.0 || P.getY(i) < e.y + 0.7 * e.w : this.marks.eye.round ? d < 1.10 || d > 1.45 || P.getY(i) < e.y : d < 1.55 || d > 2.15) continue; hue[0] += C.getX(i); hue[1] += C.getY(i); hue[2] += C.getZ(i); n += 1; }
    if (!n) return; this.u.lidHue.value.setRGB(...hue.map((v) => v / n), THREE.LinearSRGBColorSpace); this.u.lidLow.value.copy(this.u.lidHue.value); if (this.kind.eye.clear) { const low = [0, 0, 0]; let m = 0; for (let i = 0; i < corners; i += 1) { const d = Math.hypot(Math.abs(P.getX(i)) - e.x, P.getY(i) - e.y, P.getZ(i) - e.z) / e.w; if (d < 1.15 || d > 1.60 || P.getY(i) > e.y - 0.55 * e.w) continue; low[0] += C.getX(i); low[1] += C.getY(i); low[2] += C.getZ(i); m += 1; } if (m) this.u.lidLow.value.setRGB(...low.map((v) => v / m), THREE.LinearSRGBColorSpace); } /* a cat has light fur under her eyes */ for (const eye of this.eyes) { eye.u.skin.value.copy(this.u.lidHue.value); eye.u.skin2.value.copy(this.u.lidLow.value); }
  }
  /** Take the pose `p`. `lid`: a blink on top of it. */
  show(p, { clock = 0, far = 0 } = {}) {
    if (!this.built) return; const { body: b, kind, k, eyes } = this, j = b.joint, own = kind.own, c = clock + own * 1.7; b.rest(); b.group.position.set(p.x, p.y, p.z); b.group.rotation.set(0, p.yaw, 0); const q = p.squash; const big = this.size ?? 1; b.group.scale.set(big * (1 + 0.05 * q), big * (1 - 0.07 * q), big * (1 + 0.05 * q));
    if (this.level !== far) { this.level = far; if (far > 2) b.far(true); else if (far > 1) b.middle(); else b.near(far ? 0 : 2); if (this.u.bare) this.u.bare.value = far === 1 || far === 2 ? 1 : 0; for (const eye of eyes) eye.near = far < 2; }
    const breath = p.breath * Math.sin(c * kind.breath) * 0.5, shake = p.shake * Math.sin(clock * 27);
    j.hips.position.y += p.hip[0]; j.hips.position.z += p.hip[1]; j.hips.rotation.set(p.pitch, 0, p.roll + 0.05 * shake, 'YXZ'); const level = Math.max(-0.35, Math.min(0.35, Math.sin(p.roll))), turned = Math.sign(p.roll) * Math.sin(p.roll / 2) ** 2; /* its shoulders stay level when the croup sways; when it rolls over, all of it goes over, the neck a little behind */ j.waist.rotation.set(p.arch * 0.5, p.side * 0.5, -level * 0.6 - 0.05 * shake, 'YXZ'); j.chest.rotation.set(p.arch * 0.5, p.side * 0.5, -level * 0.4 + 0.10 * shake, 'YXZ'); j.waist.scale.set(1 + 0.018 * breath, 1 + 0.012 * breath, 1); j.chest.scale.set((1 + 0.008 * breath) / j.waist.scale.x, (1 + 0.008 * breath) / j.waist.scale.y, 1);
    b.group.updateMatrixWorld(true); const [ny, np] = p.neck, idle = 0.012 * Math.sin(c * 0.9); const over = p.roll - level; turnTo(b, 'neck1', [ny * 0.45, np * 0.62 + idle, 0.12 * shake + over - 0.35 * turned]); turnTo(b, 'neck2', [ny * 0.9, np + idle, 0.16 * shake + over - 0.80 * turned]); turnTo(b, 'head', [p.head[0], p.head[1] + idle * 1.4, p.head[2] + 0.34 * shake]);
    p.feet.forEach((f, i) => this.legs[i].reach(f));
    // Ears never rest long: one flicks, then the other; they fly when it jumps.
    [[p.earL, 'L', 1], [p.earR, 'R', -1]].forEach(([[up, fore, twist], n, s], i) => { if (!j[`ear${n}1`]) return; const flick = Math.max(0, Math.sin(c * 0.71 + i * 2.3)) ** 34 * Math.sin(clock * 31) * 0.30 + 0.03 * Math.sin(c * 1.3 + i * 2), u = up + flick + 0.6 * shake * s; j[`ear${n}1`].rotation.set(twist * 0.8, -fore * s, u * s, 'ZYX'); j[`ear${n}2`].rotation.set(twist * 0.5, -fore * 0.35 * s, u * 0.45 * s, 'ZYX'); });
    // The tail hangs and swings; now and then it whisks a fly away. Raised, it stands up in an arc.
    { const [up, left] = p.tail, whisk = p.wag * (0.10 * Math.sin(c * 1.1) + 0.55 * Math.max(0, Math.sin(c * 0.43 + 0.6)) ** 14 * Math.sin(clock * 6.5)), late = p.wag * (0.10 * Math.sin(c * 1.1 - 0.7) + 0.75 * Math.max(0, Math.sin(c * 0.43 + 0.45)) ** 14 * Math.sin(clock * 6.5 - 1.1)), woolly = this.kind.wool ? 0.10 : 0.35, /* the root of a woolly tail lies in the wool: only its end wriggles */ often = TAU * { 5: 2.6, 7: 0.5, 8: 3.6, 9: 1.2 }[own], /* a long tail swings slowly, a lamb's flutters */ quick = p.flick * Math.sin(clock * often), quick2 = p.flick * Math.sin(clock * often - 1.0); j.tail1.rotation.set(up * 0.52, 0, (left + whisk) * 0.8 + quick * woolly, 'ZXY'); j.tail2.rotation.set(up * 0.36, 0, whisk * 0.7 + quick2 * woolly, 'ZXY'); for (let i = 3; i <= 6; i += 1) j[`tail${i}`]?.rotation.set(up * (i < 5 ? 0.12 : -0.10), 0, late * 0.8 + quick2 * (this.kind.wool ? 0.17 : 0.3) + left * 0.15, 'ZXY'); } if (p.hip[0] < -0.02 && !this.marks.bird && Math.abs(Math.sin(p.roll / 2)) < 0.12) this.tailLies(); /* (not while it rolls over) */
    // The mouth: it chews a little, opens, smiles at its corners; the brows go up over the eyes.
    const chew = p.chew ?? 0, grind = chew * Math.sin(clock * 5.4); j.jaw.rotation.set(p.jaw * 0.42 - 0.030 + 0.026 * chew * (1 + Math.sin(clock * 10.8 + 0.6)), 0.05 * grind, 0, 'YXZ'); j.jaw.position.x += 0.006 * k * grind; for (const [n, s] of [['L', 1], ['R', -1]]) { const l = j[`lip${n}`]; if (!l) continue; l.position.y += 0.013 * k * p.smile - 0.012 * k * p.jaw; l.position.z -= 0.004 * k * p.smile; l.position.x += 0.004 * k * p.smile * s; j[`brow${n}`].position.y += 0.010 * k * p.brow; }
    const sniff = p.sniff * (0.5 + 0.5 * Math.sin(clock * 19)) + 0.15 * Math.max(0, Math.sin(c * kind.breath)); j.nose.scale.set(1 + 0.05 * sniff, 1 + 0.03 * sniff, 1); j.nose.position.y += 0.002 * k * sniff;
    b.group.updateMatrixWorld(true); const e = p.eyes, lid = blinks(clock, own), shut = Math.max(e.lid, lid * (1 - e.lid)); for (const eye of eyes) eye.show(e, shut); this.u.shut.value = clamp01(shut * 1.6 - 0.6); this.u.open.value = smooth((p.jaw - 0.06) / 0.30); if (p.spot) { P.set(...p.spot); this.space.localToWorld(P); gaze(eyes, P); } this.u.beat.value = clock;
    for (const x of this.worn ?? []) x(p, clock);
  }
  /** Warm light while a pointer rests on it. */
  glow(k) { this.u.warm.value = k; }
  /** A place of a bone, given as it is when it stands at 0, in the room of the set. */
  spot(name, at, out = V()) { const o = this.body.at[name]; out.set(at[0] - o[0], at[1] - o[1], at[2] - o[2]); this.body.joint[name].localToWorld(out); return this.space.worldToLocal(out); }
  remove() { this.gone = true; this.space.removeFromParent(); if (!this.built) return; this.eyes.forEach((e) => e.remove()); this.extras.forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); this.body.mesh.material.dispose(); this.body.remove(); }
}
