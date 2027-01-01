/**
 * THE GIRAFFE of "Describing words" (vanbhoj.js): one skin over its own bones (vanbhoj-body.js), moved by one pose of numbers (vanbhoj-khur.js).
 *
 * Its patches are laid on in the light, not in the net: brown islands with soft notched edges and a paler heart, large on the flank, long on the neck,
 * small down the legs, none on the face and below the knees. Its neck has four joints and bends as one soft arc (`bow`: 0 high up, 1 down to a child).
 * What moves by itself, always: the breath, a blink, an ear that flicks, a tail that swings, the jaw that chews. All a sum of the clock.
 */
import { Body, Eye, fetchShape, furStuff } from './vanbhoj-body.js';
import { standing } from './vanbhoj-khur.js';
import { Leg, blinks, gaze, turnTo } from './vanbhoj-rig.js';
import { TAU, V, clamp01, quiet, shape, mix, smooth, some } from './vanbhoj-stuff.js';

/** It was made 3.2 m high to the tips of its horns; so much larger it stands in the park. */
export const TALL = 1.36;
const OWN = 2, P = V();
/** How far each joint of the neck and the head is tipped down when it bows all the way: counted from how it stands. */
const BOW = [0.80, 1.42, 1.86, 1.96], NODS = 0.66;

const PATCHES = `
precision highp sampler3D; uniform sampler3D seeds; uniform sampler3D mist; // the same chance numbers, once point by point, once softly
vec3 seed(vec3 c) { return texelFetch(seeds, ivec3(mod(c, 16.0)), 0).rgb; } vec3 soft3(vec3 p) { return texture(mist, p / 16.0).rgb; }
// How much of a patch lies here (x), its own tone (y), how near its heart (z).
vec3 patchAt(vec3 p) {
  float legs = smoothstep(1.52, 1.10, p.y), neck = smoothstep(1.80, 2.15, p.y), size = mix(mix(0.250, 0.150, legs), 0.165, neck); vec3 q = p;
  // The room of the patches follows the lean of the neck; there they are longer than broad.
  q.z -= neck * (p.y - 1.9) * 0.40; q.y *= mix(1.0, 0.80, neck); q += 0.036 * (soft3(p * 13.0) - 0.5) + 0.014 * (soft3(p * 38.0) - 0.5);
  q /= size; vec3 b = floor(q) - 1.0; float d1 = 9.0, d2 = 9.0; vec3 who = vec3(0.0), r1 = vec3(0.0), r2 = vec3(0.0);
  for (int k = 0; k < 3; k++) for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) { vec3 c = b + vec3(float(i), float(j), float(k)), r = c + 0.5 + 0.66 * (seed(c) - 0.5) - q; float d = dot(r, r); if (d < d1) { d2 = d1; r2 = r1; d1 = d; r1 = r; who = c; } else if (d < d2) { d2 = d; r2 = r; } }
  float edge = dot(0.5 * (r1 + r2), normalize(r2 - r1 + 1e-5)) * size, w = fwidth(edge) + 0.0022, gap = mix(0.0135, 0.0105, max(legs, neck)); return vec3(smoothstep(gap - w, gap + w, edge), seed(who + 3.0).x, smoothstep(0.0, 0.075, edge));
}`;
/** Sixteen chance numbers each way, as a block that repeats. */
let blocks = null; const seedsOf = () => { if (blocks) return blocks; const N = 16, d = new Uint8Array(N ** 3 * 4); for (let i = 0; i < d.length; i += 1) d[i] = 255 * some(i, 7.3); blocks = [THREE.NearestFilter, THREE.LinearFilter].map((f) => { const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = f; t.needsUpdate = true; return t; }); return blocks; };
const patched = (s) => {
  const [seeds, mist] = seedsOf(); Object.assign(s.uniforms, { seeds: { value: seeds }, mist: { value: mist } });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vBind;${PATCHES}`).replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 p = vBind; float head = smoothstep(2.88, 2.98, p.y + 0.9 * (p.z - 0.88)), low = smoothstep(0.80, 0.52, p.y), under = smoothstep(1.47, 1.36, p.y) * (1.0 - smoothstep(0.075, 0.115, abs(p.x))) * smoothstep(0.55, 0.40, abs(p.z)), tail = smoothstep(-0.655, -0.69, p.z) * smoothstep(0.060, 0.035, abs(p.x)), on = (1.0 - head) * (1.0 - low) * (1.0 - 0.85 * under) * (1.0 - tail) * smoothstep(0.42, 0.60, diffuseColor.g / max(diffuseColor.r, 0.01));
  if (on > 0.01) { vec3 k = patchAt(p); vec3 brown = mix(vec3(0.225, 0.082, 0.026), vec3(0.345, 0.140, 0.047), k.y); brown = mix(brown * 0.86, brown * 1.22, k.z) * (0.9 + 0.2 * soft3(p * 22.0).x); diffuseColor.rgb = mix(diffuseColor.rgb, brown, k.x * on); } }`);
};

export class Jiraf {
  constructor(set) { this.space = new THREE.Group(); set.add(this.space); this.ready = fetchShape('jiraf').then((s) => { if (!this.gone) this.build(s); return this; }); }
  build(s) {
    const m = this.marks = s.marks, stuff = furStuff({ long: 0.012, fine: 8.5, gloss: 0.55, lift: 0.45, key: 'jiraf' }); stuff.userData.more = patched; const b = this.body = new Body(s, stuff, { layers: 2 }); this.space.add(b.group); this.u = stuff.userData.u;
    this.legs = [[true, 'L'], [true, 'R'], [false, 'L'], [false, 'R']].map(([front, n]) => new Leg(b, front, n)); this.home = this.legs.map((l) => l.home); this.STAND = { ...standing(this.home), bow: 0, turn: 0, chew: 0 };
    this.eyes = [1, -1].map((side) => new Eye(b, m.eye, side, { iris: '#3f2413', skin: '#e6c795', lashes: 1.9, big: 0.90 })); this.k = m.headSize; this.u.eyeAt.value.set(Math.abs(m.eye.at[0]), m.eye.at[1], m.eye.at[2], m.eye.ball); this.u.eyeOut.value.set(Math.abs(m.eye.out[0]), m.eye.out[1], m.eye.out[2]); this.lidIs(b.geometry, s.corners); this.tongueIs(); this.built = true;
  }
  /** Its lids have the colour of the skin that lies round its eyes. */
  lidIs(g, corners) { const e = this.u.eyeAt.value, at = g.getAttribute('position'), C = g.getAttribute('color'), hue = [0, 0, 0]; let n = 0; for (let i = 0; i < corners; i += 1) { const d = Math.hypot(Math.abs(at.getX(i)) - e.x, at.getY(i) - e.y, at.getZ(i) - e.z) / e.w; if (d < 1.55 || d > 2.15) continue; hue[0] += C.getX(i); hue[1] += C.getY(i); hue[2] += C.getZ(i); n += 1; } if (!n) return; this.u.lidHue.value.setRGB(...hue.map((v) => v / n), THREE.LinearSRGBColorSpace); this.u.lidLow.value.copy(this.u.lidHue.value); for (const eye of this.eyes) { eye.u.skin.value.copy(this.u.lidHue.value); eye.u.skin2.value.copy(this.u.lidHue.value); } }
  /** The long blue-grey tongue, for a leaf or an apple. */
  tongueIs() { const n = 12, w = 6, I = []; for (let i = 0; i < n; i += 1) for (let j = 0; j < w; j += 1) { const a = i * (w + 1) + j, c = a + w + 1; I.push(a, c, a + 1, a + 1, c, c + 1); } const t = this.tongue = quiet(new THREE.Mesh(shape(new Float32Array((n + 1) * (w + 1) * 3), null, I), new THREE.MeshStandardMaterial({ color: '#7d5f70', roughness: 0.42, side: THREE.DoubleSide, envMapIntensity: 0.7 })), true); t.frustumCulled = false; t.geometry.getAttribute('position').setUsage(THREE.DynamicDrawUsage); this.body.fix('jaw', t); }
  lick(out, curl) {
    this.tongue.visible = out > 0.03; if (!this.tongue.visible) return; const { corner, lip, headSize: k } = this.marks, n = 12, m = 6, p = this.tongue.geometry.getAttribute('position'), dir = [lip[1] - corner[1], lip[2] - corner[2]], l0 = Math.hypot(...dir), a0 = Math.atan2(dir[0], dir[1]), long = l0 * 0.9 + 0.22 * k * out; let y = corner[1] - 0.004 * k, z = corner[2] + 0.01 * k, was = 0;
    for (let i = 0; i <= n; i += 1) { const q = 1 - (1 - i / n) ** 1.7, over = clamp01((q * long - l0 * 0.92) / (0.16 * k)), a = a0 + curl * 2.3 * smooth(over * 1.4), s = long * (q - was), wide = 0.036 * k * Math.sqrt(1 - clamp01((q - 0.74) / 0.26) ** 2) * (0.75 + 0.35 * over); if (i) { y += Math.sin(a) * s; z += Math.cos(a) * s; } for (let j = 0; j <= m; j += 1) { const u = (j / m) * 2 - 1; p.setXYZ(i * (m + 1) + j, u * wide, y + (0.006 + 0.012 * over) * k * u * u * Math.cos(a), z - (0.006 + 0.012 * over) * k * u * u * Math.sin(a)); } was = q; } p.needsUpdate = true; this.tongue.geometry.computeVertexNormals();
  }
  /** Take the pose `p`: as `STAND`, with `bow` (0 to 1) and `turn` (how far its neck swings to its left). `far`: 0 near, 1 a few steps off, 2 far. */
  show(p, { clock = 0, far = 0 } = {}) {
    if (!this.built) return; const { body: b, k, eyes } = this, j = b.joint, c = clock + OWN * 1.7; b.rest(); b.group.position.set(p.x, p.y, p.z); b.group.rotation.set(0, p.yaw, 0); b.group.scale.setScalar(TALL * (p.big ?? 1));
    if (this.level !== far) { this.level = far; if (far > 1) b.far(false); else if (far) b.middle(); else b.near(); for (const eye of eyes) { eye.near = !far; eye.mesh.geometry = eye.nets[far ? 1 : 0]; } }
    const breath = p.breath * Math.sin(c * 1.3) * 0.5; j.hips.position.y += p.hip[0]; j.hips.position.z += p.hip[1]; j.hips.rotation.set(p.pitch, 0, p.roll, 'YXZ'); const level = Math.max(-0.35, Math.min(0.35, Math.sin(p.roll))); j.waist.rotation.set(p.arch * 0.5, p.side * 0.5, -level * 0.6, 'YXZ'); j.chest.rotation.set(p.arch * 0.5, p.side * 0.5, -level * 0.4, 'YXZ'); j.waist.scale.set(1 + 0.018 * breath, 1 + 0.012 * breath, 1); j.chest.scale.set((1 + 0.008 * breath) / j.waist.scale.x, (1 + 0.008 * breath) / j.waist.scale.y, 1);
    b.group.updateMatrixWorld(true); const [ny, np] = p.neck, idle = 0.014 * Math.sin(c * 0.8); BOW.forEach((most, i) => { const q = (i + 1) / 4; turnTo(b, `neck${i + 1}`, [(ny + p.turn) * q, np * q + most * p.bow + idle * q, 0]); }); turnTo(b, 'head', [p.head[0] + (ny + p.turn), p.head[1] + NODS * p.bow + idle * 1.4, p.head[2]]);
    p.feet.forEach((f, i) => this.legs[i].reach(f));
    [[p.earL, 'L', 1], [p.earR, 'R', -1]].forEach(([[up, fore, twist], n, s], i) => { const flick = Math.max(0, Math.sin(c * 0.71 + i * 2.3)) ** 34 * Math.sin(clock * 31) * 0.30 + 0.05 * Math.sin(c * 1.3 + i * 2), u = up + flick; j[`ear${n}1`].rotation.set(twist * 0.8, -fore * s, u * s, 'ZYX'); j[`ear${n}2`].rotation.set(twist * 0.5, -fore * 0.35 * s, u * 0.45 * s, 'ZYX'); });
    { const [up, left] = p.tail, whisk = p.wag * (0.12 * Math.sin(c * 1.1) + 0.55 * Math.max(0, Math.sin(c * 0.43 + 0.6)) ** 14 * Math.sin(clock * 6.5)), late = p.wag * (0.12 * Math.sin(c * 1.1 - 0.7) + 0.75 * Math.max(0, Math.sin(c * 0.43 + 0.45)) ** 14 * Math.sin(clock * 6.5 - 1.1)); j.tail1.rotation.set(up * 0.52, 0, (left + whisk) * 0.8, 'ZXY'); j.tail2.rotation.set(up * 0.36, 0, whisk * 0.7, 'ZXY'); for (let i = 3; i <= 6; i += 1) j[`tail${i}`]?.rotation.set(up * (i < 5 ? 0.12 : -0.10), 0, late * 0.8 + left * 0.15, 'ZXY'); }
    const chew = p.chew ?? 0, grind = chew * Math.sin(clock * 5.0); j.jaw.rotation.set(p.jaw * 0.42 - 0.030 + 0.030 * chew * (1 + Math.sin(clock * 10 + 0.6)), 0.05 * grind, 0, 'YXZ'); j.jaw.position.x += 0.010 * k * grind; for (const [n, s] of [['L', 1], ['R', -1]]) { const l = j[`lip${n}`]; l.position.y += 0.013 * k * p.smile - 0.012 * k * p.jaw; l.position.z -= 0.004 * k * p.smile; l.position.x += 0.004 * k * p.smile * s; j[`brow${n}`].position.y += 0.010 * k * p.brow; }
    const sniff = p.sniff * (0.5 + 0.5 * Math.sin(clock * 19)) + 0.15 * Math.max(0, Math.sin(c * 1.3)); j.nose.scale.set(1 + 0.05 * sniff, 1 + 0.03 * sniff, 1); j.nose.position.y += 0.002 * k * sniff; this.lick(p.tongue, p.curl);
    b.group.updateMatrixWorld(true); const e = p.eyes, lid = blinks(clock, OWN), shut = Math.max(e.lid, lid * (1 - e.lid)); for (const eye of eyes) eye.show(e, shut); this.u.shut.value = clamp01(shut * 1.6 - 0.6); this.u.open.value = smooth((p.jaw - 0.06) / 0.30); if (p.spot) { P.set(...p.spot); this.space.localToWorld(P); gaze(eyes, P); } this.u.beat.value = clock;
  }
  glow(k) { if (this.u) this.u.warm.value = k; }
  /** A place of a bone, given as it is when it stands at 0, in the room of the set. */
  spot(name, at, out = V()) { const o = this.body.at[name]; out.set(at[0] - o[0], at[1] - o[1], at[2] - o[2]); this.body.joint[name].localToWorld(out); return this.space.worldToLocal(out); }
  remove() { this.gone = true; this.space.removeFromParent(); if (!this.built) return; this.eyes.forEach((e) => e.remove()); this.tongue.geometry.dispose(); this.tongue.material.dispose(); this.body.mesh.material.dispose(); this.body.remove(); blocks?.forEach((t) => t.dispose()); blocks = null; }
}
void TAU; void mix;
