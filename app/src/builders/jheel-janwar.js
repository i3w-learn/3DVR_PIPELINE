/**
 * THE ANIMALS of "Day and night" (jheel.js): the calf of the house and the rooster. One skin each over its own bones (jheel-body.js), moved by one pose of
 * numbers (jheel-chaal.js); what they do in each step is in jheel-herd.js. The breath in the flank, a blink, an ear that flicks, a tail that swings: all of it
 * is a sum of the clock, so a pause and a photograph hold it still. Registers nothing.
 */
import { Body, Eye, fetchShape, furStuff } from './jheel-body.js';
import { standing } from './jheel-chaal.js';
import { Leg, blinks, gaze, turnTo } from './jheel-rig.js';
import { TAU, V, clamp01, mix, quiet, shape, smooth } from './jheel-stuff.js';
import { feathers } from './jheel-pankh.js';

/** What each is: its coat and its eyes. `own`: a number of its own, so that no two blink or breathe together. */
export const KINDS = {
  bachhda: { own: 2, layers: 2, fur: { long: 0.020, fine: 8.5, gloss: 0.32, lift: 0.60 }, eye: { iris: '#5a3216', skin: '#a07252', lashes: 0.95, big: 0.88 }, breath: 2.2, often: 2.8 },
  murga: { own: 9, layers: 1, fur: { long: 0.0050, fine: 34, gloss: 0.3, lift: 0.4 }, eye: { iris: '#c9701c', rim: '#2a0e06', skin: '#c4584a', lash: '#3a1512', lashes: 0, big: 1.12, flat: 1, ring: 0.35 }, breath: 2.6, often: 3.0 },
};
const P = V(), A = V(), B = V(), T = V(), S = V(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), G = new THREE.Quaternion(), E = new THREE.Euler(), N = new THREE.Matrix4();

export class Janwar {
  constructor(set, name) { this.name = name; this.kind = KINDS[name]; this.space = new THREE.Group(); set.add(this.space); this.extras = []; this.ready = fetchShape(name).then((s) => { if (!this.gone) this.build(s); return this; }); }

  build(s) {
    const { kind } = this, m = this.marks = s.marks, b = this.body = new Body(s, furStuff({ ...kind.fur, key: 'hide' }), { layers: kind.layers }); this.space.add(b.group); this.u = b.mesh.material.userData.u;
    this.legs = (m.bird ? [[false, 'L'], [false, 'R']] : [[true, 'L'], [true, 'R'], [false, 'L'], [false, 'R']]).map(([front, n]) => new Leg(b, front, n)); this.home = this.legs.map((l) => l.home); this.STAND = standing(this.home);
    this.eyes = [1, -1].map((side) => new Eye(b, m.eye, side, kind.eye)); this.k = m.headSize; this.u.eyeAt.value.set(Math.abs(m.eye.at[0]), m.eye.at[1], m.eye.at[2], m.eye.ball); this.u.eyeOut.value.set(Math.abs(m.eye.out[0]), m.eye.out[1], m.eye.out[2]); this.lidIs(b.geometry, s.corners); this.tongueIs(); if (m.bird && !m.young) { this.coat = feathers(s, b); this.extras.push(this.coat); } this.built = true;
  }

  /** Its lids have the colour of the skin that lies round its eyes. */
  lidIs(g, corners) {
    const e = this.u.eyeAt.value, P = g.getAttribute('position'), C = g.getAttribute('color'), hue = [0, 0, 0]; let n = 0; for (let i = 0; i < corners; i += 1) { const d = Math.hypot(Math.abs(P.getX(i)) - e.x, P.getY(i) - e.y, P.getZ(i) - e.z) / e.w; if (d < 1.55 || d > 2.15) continue; hue[0] += C.getX(i); hue[1] += C.getY(i); hue[2] += C.getZ(i); n += 1; }
    if (!n) return; this.u.lidHue.value.setRGB(...hue.map((v) => v / n), THREE.LinearSRGBColorSpace); for (const eye of this.eyes) eye.u.skin.value.copy(this.u.lidHue.value);
  }
  /** A broad soft tongue that can come out, curl up and lick. */
  tongueIs() {
    const n = 12, w = 6, I = []; for (let i = 0; i < n; i += 1) for (let j = 0; j < w; j += 1) { const a = i * (w + 1) + j, c = a + w + 1; I.push(a, c, a + 1, a + 1, c, c + 1); } const t = this.tongue = quiet(new THREE.Mesh(shape(new Float32Array((n + 1) * (w + 1) * 3), null, I), new THREE.MeshStandardMaterial({ color: '#d07f7c', roughness: 0.42, side: THREE.DoubleSide, envMapIntensity: 0.7 })), true); t.frustumCulled = false; t.geometry.getAttribute('position').setUsage(THREE.DynamicDrawUsage); this.body.fix('jaw', t); this.extras.push(t);
  }
  /** Lay the tongue: `out` 0 in the mouth to 1 far out; `curl` above 0: its tip rolls up, below 0: it hangs. */
  lick(out, curl) {
    this.tongue.visible = out > 0.03; if (!this.tongue.visible) return; const { corner, lip, headSize: k } = this.marks, n = 12, m = 6, p = this.tongue.geometry.getAttribute('position'), dir = [lip[1] - corner[1], lip[2] - corner[2]], l0 = Math.hypot(...dir), a0 = Math.atan2(dir[0], dir[1]), long = l0 * 0.9 + 0.165 * k * out; let y = corner[1] - 0.004 * k, z = corner[2] + 0.01 * k;
    for (let i = 0; i <= n; i += 1) { const q = i / n, over = clamp01((q * long - l0 * 0.92) / (0.16 * k)), a = a0 + curl * 2.3 * smooth(over * 1.4), s = long / n, wide = 0.046 * k * Math.sqrt(1 - clamp01((q - 0.74) / 0.26) ** 2) * (0.75 + 0.35 * over); if (i) { y += Math.sin(a) * s; z += Math.cos(a) * s; } for (let j = 0; j <= m; j += 1) { const u = (j / m) * 2 - 1; p.setXYZ(i * (m + 1) + j, u * wide, y + (0.006 + 0.016 * over) * k * u * u * Math.cos(a), z - (0.006 + 0.016 * over) * k * u * u * Math.sin(a)); } }
    p.needsUpdate = true; this.tongue.geometry.computeVertexNormals();
  }

  /** When it sits or lies, its tail does not hang into the ground: from where it comes down to it, it lies on it, curled round its haunch. */
  tailLies() {
    const { body: { group, joint: j }, k } = this, up = N.copy(group.matrixWorld).invert(), low = 0.045 * k; let long = 0; for (let i = 1; j[`tail${i}`]; i += 1) {
      const t = j[`tail${i}`], next = j[`tail${i + 1}`]; t.updateWorldMatrix(true, false); if (next) P.copy(next.position); else P.normalize().multiplyScalar(long * 1.5); long = P.length(); A.setFromMatrixPosition(t.matrixWorld).applyMatrix4(up); B.copy(P).applyMatrix4(t.matrixWorld).applyMatrix4(up).sub(A); const l = B.length(), over = A.y + B.y - low; if (over >= 0) continue;
      const y = Math.max(-l, Math.min(l, low - A.y)), round = Math.PI - 0.62 * (i - 1.5), bx = Math.sin(round) + 0.7 * B.x / l, bz = Math.cos(round), flat = Math.hypot(bx, bz) || 1, wide = Math.sqrt(Math.max(0, l * l - y * y)), hx = bx / flat, hz = bz / flat; /* it curls round its haunch */ T.set(hx * wide, y, hz * wide).normalize(); Q.setFromUnitVectors(B.normalize(), T); t.matrixWorld.decompose(A, R, S); group.matrixWorld.decompose(A, G, S); Q.premultiply(G).multiply(G.invert()); t.quaternion.premultiply(t.parent.getWorldQuaternion(G).invert().multiply(Q).multiply(t.parent.getWorldQuaternion(R)));
    }
  }

  /** Take the pose `p`. `lid`: a blink on top of it. */
  show(p, { clock = 0, far = 0 } = {}) {
    if (!this.built) return; const { body: b, kind, k, eyes } = this, j = b.joint, own = kind.own, c = clock + own * 1.7; b.rest(); b.group.position.set(p.x, p.y, p.z); b.group.rotation.set(0, p.yaw, 0); const q = p.squash; b.group.scale.set(1 + 0.05 * q, 1 - 0.07 * q, 1 + 0.05 * q);
    if (this.level !== far) { this.level = far; if (far === 0.5) b.soft(); else if (far > 2) b.far(true); else if (far > 1) b.middle(); else b.near(far ? 0 : undefined); if (this.u.bare) this.u.bare.value = far >= 1 && far <= 2 ? 1 : 0; for (const eye of eyes) eye.near = far < 2; }
    const breath = p.breath * Math.sin(c * kind.breath) * 0.5, shake = p.shake * Math.sin(clock * 27);
    j.hips.position.y += p.hip[0]; j.hips.position.z += p.hip[1]; j.hips.rotation.set(p.pitch, 0, p.roll + 0.05 * shake, 'YXZ'); const level = Math.max(-0.35, Math.min(0.35, Math.sin(p.roll))), turned = Math.sign(p.roll) * Math.sin(p.roll / 2) ** 2; /* its shoulders stay level when the croup sways; when it rolls over, all of it goes over, the neck a little behind */ j.waist.rotation.set(p.arch * 0.5, p.side * 0.5, -level * 0.6 - 0.05 * shake, 'YXZ'); j.chest.rotation.set(p.arch * 0.5, p.side * 0.5, -level * 0.4 + 0.10 * shake, 'YXZ'); j.waist.scale.set(1 + 0.018 * breath, 1 + 0.012 * breath, 1); j.chest.scale.set((1 + 0.008 * breath) / j.waist.scale.x, (1 + 0.008 * breath) / j.waist.scale.y, 1);
    b.group.updateMatrixWorld(true); const [ny, np] = p.neck, idle = 0.012 * Math.sin(c * 0.9); const over = p.roll - level; turnTo(b, 'neck1', [ny * 0.45, np * 0.62 + idle, 0.12 * shake + over - 0.35 * turned]); turnTo(b, 'neck2', [ny * 0.9, np + idle, 0.16 * shake + over - 0.80 * turned]); turnTo(b, 'head', [p.head[0], p.head[1] + idle * 1.4, p.head[2] + 0.34 * shake]);
    p.feet.forEach((f, i) => this.legs[i].reach(f));
    // Ears never rest long: one flicks, then the other; they fly when it jumps.
    [[p.earL, 'L', 1], [p.earR, 'R', -1]].forEach(([[up, fore, twist], n, s], i) => { if (!j[`ear${n}1`]) return; const flick = Math.max(0, Math.sin(c * 0.71 + i * 2.3)) ** 34 * Math.sin(clock * 31) * 0.30 + 0.03 * Math.sin(c * 1.3 + i * 2), u = up + flick + 0.6 * shake * s; j[`ear${n}1`].rotation.set(twist * 0.8, -fore * s, u * s, 'ZYX'); j[`ear${n}2`].rotation.set(twist * 0.5, -fore * 0.35 * s, u * 0.45 * s, 'ZYX'); });
    // The tail hangs and swings; now and then it whisks a fly away. Raised, it stands up in an arc.
    { const [up, left] = p.tail, whisk = p.wag * (0.10 * Math.sin(c * 1.1) + 0.55 * Math.max(0, Math.sin(c * 0.43 + 0.6)) ** 14 * Math.sin(clock * 6.5)), late = p.wag * (0.10 * Math.sin(c * 1.1 - 0.7) + 0.75 * Math.max(0, Math.sin(c * 0.43 + 0.45)) ** 14 * Math.sin(clock * 6.5 - 1.1)), often = TAU * kind.often, quick = p.flick * Math.sin(clock * often), quick2 = p.flick * Math.sin(clock * often - 1.0); j.tail1.rotation.set(up * 0.52, 0, (left + whisk) * 0.8 + quick * 0.35, 'ZXY'); j.tail2.rotation.set(up * 0.36, 0, whisk * 0.7 + quick2 * 0.35, 'ZXY'); for (let i = 3; i <= 6; i += 1) j[`tail${i}`]?.rotation.set(up * (i < 5 ? 0.12 : -0.10), 0, late * 0.8 + quick2 * 0.3 + left * 0.15, 'ZXY'); } if (p.hip[0] < -0.02 && !this.marks.bird) this.tailLies();
    // A bird's wings lie close; `wings` opens them (left, right), `flap` beats them; comb and wattles shake after her head.
    if (j.wingL1) for (const [n, s, i] of [['L', 1, 0], ['R', -1, 1]]) { const o = p.wings?.[i] ?? 0, f = (p.flap ?? 0) * Math.sin(clock * 34 + 0.4 * i); j[`wing${n}1`].rotation.set(-0.12 * o, -s * 0.50 * o, s * (0.80 * o + 0.55 * f), 'ZYX'); j[`wing${n}2`].rotation.set(0.28 * o, -s * 0.10 * o, s * 0.15 * f, 'ZYX'); if (j[`wattle${n}`]) j[`wattle${n}`].rotation.set(-p.head[1] * 0.6 + 0.05 * Math.sin(c * 2.3), 0, 0.12 * Math.sin(c * 1.9 + i) + 0.5 * shake, 'YXZ'); } if (j.comb) j.comb.rotation.set(0.03 * Math.sin(c * 3.1), 0, 0.05 * Math.sin(c * 1.7) + 0.3 * shake, 'YXZ');
    // Under her neck the fold swings after her steps.
    if (j.dewlap) j.dewlap.rotation.set(0.03 * Math.sin(c * 1.6), 0, 0.05 * Math.sin(c * 1.27) + (p.sway ?? 0) * 0.22 + 0.5 * shake, 'YXZ'); if (j.udder) j.udder.rotation.z = (p.sway ?? 0) * 0.10;
    // The mouth: it chews a little, opens, smiles at its corners; the brows go up over the eyes.
    const chew = p.chew ?? 0, grind = chew * Math.sin(clock * 5.4); j.jaw.rotation.set(p.jaw * 0.42 - 0.030 + 0.026 * chew * (1 + Math.sin(clock * 10.8 + 0.6)), 0.05 * grind, 0, 'YXZ'); j.jaw.position.x += 0.006 * k * grind; for (const [n, s] of [['L', 1], ['R', -1]]) { const l = j[`lip${n}`]; if (!l) continue; l.position.y += 0.013 * k * p.smile - 0.012 * k * p.jaw; l.position.z -= 0.004 * k * p.smile; l.position.x += 0.004 * k * p.smile * s; j[`brow${n}`].position.y += 0.010 * k * p.brow; }
    const sniff = p.sniff * (0.5 + 0.5 * Math.sin(clock * 19)) + 0.15 * Math.max(0, Math.sin(c * kind.breath)); j.nose.scale.set(1 + 0.05 * sniff, 1 + 0.03 * sniff, 1); j.nose.position.y += 0.002 * k * sniff; this.lick(p.tongue, p.curl);
    b.group.updateMatrixWorld(true); const e = p.eyes, lid = blinks(clock, own), shut = Math.max(e.lid, lid * (1 - e.lid)); for (const eye of eyes) eye.show(e, shut); this.u.shut.value = clamp01(shut * 1.6 - 0.6); this.u.open.value = smooth((p.jaw - 0.06) / 0.30); if (p.spot) { P.set(...p.spot); this.space.localToWorld(P); gaze(eyes, P); } this.u.beat.value = clock;
    for (const x of this.worn ?? []) x(p, clock);
  }
  /** Warm light while a pointer rests on it. */
  glow(k) { this.u.warm.value = k; }
  /** A place of a bone, given as it is when it stands at 0, in the room of the set. */
  spot(name, at, out = V()) { const o = this.body.at[name]; out.set(at[0] - o[0], at[1] - o[1], at[2] - o[2]); this.body.joint[name].localToWorld(out); return this.space.worldToLocal(out); }
  remove() { this.gone = true; this.space.removeFromParent(); if (!this.built) return; this.eyes.forEach((e) => e.remove()); this.extras.forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); this.body.mesh.material.dispose(); this.body.remove(); }
}
void Q; void E; void mix;
