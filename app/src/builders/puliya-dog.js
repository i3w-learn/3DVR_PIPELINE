/**
 * THE DOG of "The Greedy Dog" (puliya.js): a young village dog, sand brown with a white
 * breast and white socks, one ear up and one folded, a red cloth and a small bell round his
 * neck. How he stands, sits, walks, trots, sniffs and shows what he feels. His shape is in
 * puliya-dog-shape.js, fur and eyes in puliya-body.js; what he does in each step in puliya-acts.js.
 *
 * A POSE is a record of numbers (STAND), so two of them can be mixed. All places in it are his own: his feet
 * at 0, looking along +z, his left side +x. `paws`: where the ball of each paw is, [across, up, ahead, how far it
 * is tipped up on its toes]: his left fore, right fore, left hind, right hind. `hip` [up, ahead]: how his croup is moved from where
 * it is when he stands; `pitch`: how far his back leans (+ nose down), `arch`: how far it bends down in front; `neck` and `head`: [to his left, down, to a
 * side] counted from how he stands, whatever his back does. `elbow` 1: he lies on his elbows; `grip`: how far the toes of each fore paw bend round an edge. An ear: [laid back, outward, tip folded]. The tail: [raised, curled, to his left].
 */
import { Body, Eye, furStuff } from './puliya-body.js';
import { DOG } from './puliya-dog-shape.js';
import { Limb, gaze, turnTo } from './puliya-rig.js';
import { twin } from './puliya-water.js';
import { TAU, V, blend, clamp01, mix, quiet, shape, smooth, some } from './puliya-stuff.js';

export const HOME = { fl: [0.071, 0, 0.158], fr: [-0.071, 0, 0.158], hl: [0.069, 0, -0.258], hr: [-0.069, 0, -0.258] };
/** At ease on his four feet, tail up. */
export const STAND = {
  x: 0, y: 0, z: 0, yaw: 0, hip: [0, 0, 0], pitch: 0, roll: 0, arch: 0, side: 0, neck: [0, 0], head: [0, 0, 0], paws: [[...HOME.fl, 0], [...HOME.fr, 0], [...HOME.hl, 0], [...HOME.hr, 0]], out: [0.06, 0.06, 0.08, 0.08],
  earL: [0, 0, 0], earR: [0, 0, 0], tail: [0.75, 1.35, 0], wag: 0, quick: 0, jaw: 0, smile: 0.25, tongue: 0, pant: 0, brow: [0, 0], eyes: { lid: 0, happy: 1, wide: 0.15, soft: 0.12, sad: 0, wet: 0 }, belly: 0, puff: 0, bristle: 0, squash: 0, open: 0, lag: [0, 0, 0], elbow: 0, grip: [0, 0], spot: [0, 0.6, 3],
};
/** A pose that is `from` but for what is given. */
export const as = (more, from = STAND) => ({ ...from, ...more, eyes: { ...from.eyes, ...more.eyes } });

/* ------------------------------------------------------------- how he goes -- */

/** One paw at phase `f` (0 to 1): on the ground for `duty` of it, then up, folded, and forward. `long`: the way of one whole round. */
function foot([x, , z], f, duty, long, high, fold) {
  const p = ((f % 1) + 1) % 1, reach = (long * duty) / 2; if (p < duty) { const k = p / duty; return [x, 0, z + reach - long * p, 0.55 * smooth((k - 0.72) / 0.28)]; }
  const k = (p - duty) / (1 - duty), e = mix(k, smooth(k), 0.75); return [x, high * Math.sin(Math.PI * k ** 0.85) ** 1.2, z - reach + 2 * reach * e, 0.55 * (1 - smooth(k / 0.2)) + fold * Math.sin(Math.PI * clamp01(k / 0.75)) - 0.22 * smooth((k - 0.6) / 0.3)];
}
const WALK = 0.46, TROT = 0.66;
/** A quiet walk: `s` the way gone in metres. Four beats, the head nods with the shoulders. `low`: how sad or how sly. */
export function walk(s, { from = STAND, high = 0.045, long = WALK } = {}) {
  const f = s / long, two = Math.sin(f * TAU * 2 + 0.6), paws = [foot(HOME.fl, f + 0.25, 0.64, long, high, 0.95), foot(HOME.fr, f + 0.75, 0.64, long, high, 0.95), foot(HOME.hl, f, 0.64, long, high * 0.9, 0.6), foot(HOME.hr, f + 0.5, 0.64, long, high * 0.9, 0.6)];
  return as({ paws, hip: [from.hip[0] - 0.006 + 0.005 * two, from.hip[1]], roll: 0.035 * Math.sin(f * TAU), side: 0.05 * Math.sin(f * TAU), pitch: from.pitch + 0.012 * Math.sin(f * TAU * 2 + 2), neck: [from.neck[0], from.neck[1] + 0.05 * Math.sin(f * TAU * 2 - 0.9)], head: [from.head[0], from.head[1] + 0.03 * Math.sin(f * TAU * 2 + 0.4), from.head[2]] }, from);
}
/** A light trot: diagonal pairs, a spring between them. */
export function trot(s, { from = STAND, high = 0.075, long = TROT } = {}) {
  const f = s / long, spring = Math.abs(Math.sin(f * TAU)) ** 1.4, paws = [foot(HOME.fl, f, 0.44, long, high, 1.15), foot(HOME.fr, f + 0.5, 0.44, long, high, 1.15), foot(HOME.hl, f + 0.5, 0.44, long, high * 0.8, 0.75), foot(HOME.hr, f, 0.44, long, high * 0.8, 0.75)];
  return as({ paws, hip: [from.hip[0] - 0.012 + 0.03 * spring, from.hip[1]], roll: 0.03 * Math.sin(f * TAU), side: 0.045 * Math.sin(f * TAU), pitch: from.pitch + 0.02 * Math.sin(f * TAU * 2 + 1.5), neck: [from.neck[0], from.neck[1] - 0.05 + 0.05 * Math.sin(f * TAU * 2 - 0.6)], earL: [from.earL[0] + 0.14 * Math.sin(f * TAU * 2 - 1.2), from.earL[1], from.earL[2] + 0.22 * Math.sin(f * TAU * 2 - 2)], earR: [from.earR[0] + 0.12 * Math.sin(f * TAU * 2 - 1.2), from.earR[1], from.earR[2] + 0.1 * Math.sin(f * TAU * 2 - 2)] }, from);
}
/** He turns on the spot: his body by a soft curve `k` (0 to 1) from `a` to `b`, his paws one diagonal pair after the other, each lifted a little: none of them slides. */
export function turning(pose, k, a, b, steps = 2) {
  const now = mix(a, b, smooth(k)); if (k <= 0 || k >= 1 || Math.abs(b - a) < 0.02) return { ...pose, yaw: now };
  const n = Math.max(1, Math.round(steps)), paws = pose.paws.map(([x, y, z, tip], i) => { const pair = i === 0 || i === 3 ? 0 : 1, q = clamp01(k) * n, at = Math.min(n - 1, Math.floor(q)), w = clamp01((q - at) * 2 - pair), yaw = mix(a, b, smooth((at + smooth(w)) / n)), d = yaw - now, c = Math.cos(d), s = Math.sin(d), up = 0.5 - 0.5 * Math.cos(TAU * w); return [x * c + z * s, y + 0.04 * up, z * c - x * s, tip + 0.6 * up]; }); return { ...pose, paws, yaw: now };
}
/** He turns his head to something: `spot` in the set; `much` 0 to 1, `most` how far round he can look. */
export function regard(p, spot, much = 1, { most = 1.45, nod = 1, tilt = 0 } = {}) {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw), sits = smooth((-p.pitch - 0.1) / 0.8), sit = mix(0.36, 0.12, sits), hx = p.x + s * sit, hy = p.y + 0.404 + p.hip[0] + mix(0.21, 0.47, sits), hz = p.z + c * sit, dx = spot[0] - hx, dy = spot[1] - hy, dz = spot[2] - hz, side = Math.max(-most, Math.min(most, Math.atan2(dx * c - dz * s, dx * s + dz * c))), down = -Math.atan2(dy, Math.hypot(dx, dz)) * nod;
  return { ...p, neck: [mix(p.neck[0], side * 0.42, much), mix(p.neck[1], p.neck[1] * 0.4 + down * 0.25, much)], head: [mix(p.head[0], side, much), mix(p.head[1], down * 0.88, much), mix(p.head[2], tilt, much)], spot: blend(p.spot, spot, much) };
}
/** Sitting: the croup on the ground, the fore legs straight, the back sloping. `y` how high he sits. */
export const SIT = as({ hip: [-0.273, 0.04], pitch: -1.02, arch: 0.14, neck: [0, -0.12], head: [0, 0.02, 0], paws: [[0.062, 0, 0.085, 0], [-0.062, 0, 0.085, 0], [0.104, 0, -0.028, -1.1], [-0.104, 0, -0.028, -1.1]], out: [0.12, 0.12, 0.2, 0.2], tail: [0.55, 0.12, 0.5] });

/* ------------------------------------------------------------------- he -- */

const P = V(), W = V(), Q = new THREE.Quaternion(), E = new THREE.Euler(), EYE = V(0, 1.26, 0.22);
/** Fore paw: from its ball to the wrist; hind paw: from its ball to the heel. */
const HEAD = 1.15, MOVED = DOG.marks.head, joint = (n) => DOG.bones.find((b) => b.name === n).at, WRIST = [joint('pawL')[0] - HOME.fl[0], joint('pawL')[1] - 0.026, joint('pawL')[2] - HOME.fl[2]], HEEL = [joint('footL')[0] - HOME.hl[0], joint('footL')[1] - 0.026, joint('footL')[2] - HOME.hl[2]];

export class Dog {
  constructor(set, { layers = 3 } = {}) {
    const b = this.body = new Body(DOG, furStuff(), { layers }), s = this.space = new THREE.Group(); s.add(b.group); set.add(s); this.u = b.mesh.material.userData.u; this.extras = [];
    this.legs = [['arm', 'fore', 'paw', 'toe', -1], ['thigh', 'shank', 'foot', 'step', 1]].flatMap(([a, c, d, e, way]) => ['L', 'R'].map((n) => ({ limb: new Limb(b, `${a}${n}`, `${c}${n}`, `${d}${n}`, [0, 0, way]), toe: b.joint[`${e}${n}`], way, s: n === 'L' ? 1 : -1 })));
    this.eyes = DOG.marks.eyes.map((e, i) => { const side = i ? -1 : 1, eye = new Eye(DOG.marks.eye, { side }); b.fix('head', eye.mesh, e); eye.mesh.quaternion.setFromEuler(new THREE.Euler(-0.05, 0.5 * side, 0, 'YXZ')); this.extras.push(eye.mesh); return eye; });
    this.mouth(); this.cloth();
  }

  /** A nose, broad above and narrow below, wet and round, with its two commas; and a tongue that can hang out. No teeth: he is a child among dogs. */
  mouth() {
    const b = this.body, W0 = 18, H0 = 12, N = [], K = [], F = []; for (let i = 0; i <= H0; i += 1) for (let k = 0; k <= W0; k += 1) { const u = (i / H0) * Math.PI, v = (k / W0) * TAU + Math.PI, y = Math.cos(u), x = Math.sin(u) * Math.sin(v), z = Math.sin(u) * Math.cos(v), wide = 0.62 + 0.38 * smooth((y + 0.75) / 1.0), hole = z > 0 ? Math.exp(-(((Math.abs(x) - 0.47 - 0.22 * Math.max(0, -y)) / 0.17) ** 2) - (((y + 0.12 - 0.35 * (Math.abs(x) - 0.45)) / 0.24) ** 2)) : 0, split = z > 0 ? Math.exp(-((x / 0.07) ** 2)) * smooth((0.25 - y) / 0.5) : 0, r = 1 - 0.2 * hole - 0.05 * split; N.push(0.0268 * x * wide * r, 0.6375 + 0.0196 * y * (1 - 0.1 * hole), 0.4625 + 0.0185 * z * r * (0.9 + 0.1 * y)); const c = 1 - 0.86 * smooth(hole * 1.5) - 0.4 * split; K.push(0.021 * c, 0.0165 * c, 0.0165 * c); }
    for (let i = 0; i < H0; i += 1) for (let k = 0; k < W0; k += 1) { const a = i * (W0 + 1) + k, c = a + W0 + 1; if (i) F.push(a, c, a + 1); if (i < H0 - 1) F.push(a + 1, c, c + 1); } this.snout = b.fix('nose', quiet(new THREE.Mesh(shape(N, null, F, { color: [K, 3] }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.27, envMapIntensity: 0.8 })), true), MOVED);
    const n = 12, m = 6, I = []; for (let i = 0; i < n; i += 1) for (let j = 0; j < m; j += 1) { const a = i * (m + 1) + j, c = a + m + 1; I.push(a, c, a + 1, a + 1, c, c + 1); } this.tongue = b.fix('jaw', quiet(new THREE.Mesh(shape(new Float32Array((n + 1) * (m + 1) * 3), null, I), new THREE.MeshStandardMaterial({ color: '#dd6f72', roughness: 0.36, side: THREE.DoubleSide, envMapIntensity: 0.8 })), true), MOVED); this.tongue.frustumCulled = false; this.tongue.geometry.getAttribute('position').setUsage(THREE.DynamicDrawUsage); this.lick(0, 0, 0); this.extras.push(this.snout, this.tongue);
  }
  /** Lay the tongue: `out` 0 in the mouth to 1 hanging over the side of the lip; `pant` moves it. */
  lick(out, clock, side, open = 0) {
    const down = Math.cos(open), ahead = Math.sin(open);
    const p = this.tongue.geometry.getAttribute('position'), n = 12, m = 6; for (let i = 0; i <= n; i += 1) { const k = 1 - (1 - i / n) ** 1.7, long = 0.07 + 0.056 * out, s = k * long, over = Math.max(0, s - 0.073), w = 0.0165 * (1 - 0.12 * k) * Math.sqrt(1 - clamp01((k - 0.8) / 0.2) ** 2) * (1 + 0.15 * out * smooth(k * 2 - 0.8)); for (let j = 0; j <= m; j += 1) { const u = (j / m) * 2 - 1, z = 0.385 + Math.min(s, 0.073) + 0.0165 * Math.sin(Math.min(1, over / 0.013) * 1.5) + over * ahead, y = 0.5995 + 0.004 * (1 - k) - over * down + 0.0045 * u * u * (1 - 0.4 * k) + 0.004 * out + 0.0145 * smooth(out * 3) * smooth((s - 0.028) / 0.03) * (1 - 0.35 * smooth(over / 0.03)) /* over the lip, not through it */ - 0.003 * smooth(over / 0.02) * (1 - u * u); p.setXYZ(i * (m + 1) + j, u * w + side * 0.012 * k * k * out, y, z); } }
    p.needsUpdate = true; this.tongue.geometry.computeVertexNormals();
  }
  /** The red cloth round his neck, half sunk in the fur, with a knot and a small brass bell. */
  cloth() {
    const b = this.body, C = [0, 0.522, 0.222], up = V(0, 0.826, 0.563), fore = V(0, -0.563, 0.826), R0 = [0.0895, 0.0945], AT = DOG.marks.band, n = 32, m = 6, P0 = [], I = [], color = [], red = new THREE.Color('#c3202b'), dark = new THREE.Color('#7e1019'), c = new THREE.Color();
    for (let i = 0; i <= n; i += 1) for (let j = 0; j <= m; j += 1) { const a = (i / n) * TAU, q = (j / m) * TAU, wide = 0.0135 + 0.002 * Math.sin(a * 3 + 1), fold = 0.0022 * Math.sin(q * 3 + a * 5) + 0.0012 * Math.sin(q * 5 - a * 9), thick = 0.0062 + fold, r = Math.cos(q) * thick, h = Math.sin(q) * wide - 0.004 * Math.cos(a), x = Math.sin(a) * (R0[0] + r), f = Math.cos(a) * (R0[1] + r) + 0.002; P0.push(C[0] + x, C[1] + up.y * h + fore.y * f, C[2] + up.z * h + fore.z * f); c.copy(dark).lerp(red, clamp01(0.55 + 0.45 * Math.cos(q) + fold * 130)); color.push(c.r, c.g, c.b); if (i < n && j < m) { const k = i * (m + 1) + j; I.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); } }
    // Two short ends of the cloth, tied at the side.
    for (const [lean, l] of [[0.5, 0.05], [-0.25, 0.042]]) { const at = P0.length / 3, a0 = 0.62; for (let i = 0; i <= 5; i += 1) for (let j = 0; j <= 2; j += 1) { const k = i / 5, u = j - 1, w = 0.0055 + 0.0085 * k, sx = Math.sin(a0) * (R0[0] + 0.0085 + 0.007 * Math.sin(k * 2.6)), sf = Math.cos(a0) * (R0[1] + 0.0085 + 0.006 * Math.sin(k * 2.6)), x = sx + Math.cos(a0) * u * w + lean * l * k * 0.6, f = sf - Math.sin(a0) * u * w, h = -l * k + 0.002 * u * u; P0.push(x, C[1] + up.y * h * 0.75 + fore.y * f - 0.35 * l * k, C[2] + up.z * h * 0.5 + fore.z * f + 0.002 * Math.sin(k * 7 + u)); c.copy(dark).lerp(red, 0.7 + 0.3 * Math.sin(k * 5 + u)); color.push(c.r, c.g, c.b); if (i < 5 && j < 2) { const q = at + i * 3 + j; I.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); } } }
    this.band = b.fix('neck', quiet(new THREE.Mesh(shape(P0, null, I, { color: [color, 3] }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.4 })), true, false), AT);
    const profile = [[0, 0.0135], [0.005, 0.0132], [0.0095, 0.0105], [0.0118, 0.005], [0.0122, -0.002], [0.0138, -0.0075], [0.0132, -0.0105], [0.0085, -0.0095], [0, -0.007]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), bell = new THREE.LatheGeometry(profile, 16); this.bell = quiet(new THREE.Mesh(bell, new THREE.MeshStandardMaterial({ color: '#d99a2b', metalness: 0.85, roughness: 0.28, envMapIntensity: 1.3 })), true, false); this.hang = new THREE.Group(); this.hang.add(this.bell); this.bell.position.y = -0.0155; b.fix('neck', this.hang, [0, C[1] + AT[1] + fore.y * (R0[1] + 0.0075) - 0.008, C[2] + AT[2] + fore.z * (R0[1] + 0.0075) + 0.001]); this.extras.push(this.band, this.bell);
  }

  /** His mirror picture: the same meshes on the same bones, drawn as the water shows them. The coat has fewer shells there. */
  mirror() {
    const { mesh, one, layers } = this.body, g = new THREE.BufferGeometry(), all = mesh.geometry.index.array, { from } = mesh.geometry.userData, coat = all.subarray(from[layers - 1], from[layers]), index = new Uint32Array(one + coat.length); for (const [k, a] of Object.entries(mesh.geometry.attributes)) g.setAttribute(k, a); index.set(all.subarray(0, one)); index.set(coat, one); g.setIndex(new THREE.BufferAttribute(index, 1)); this.g2 = g;
    this.twins = [twin(mesh, furStuff({ u: this.u, key: 'dog2' }), { geometry: g, strong: 1, lift: 0.34, tint: 0.12 }), ...this.eyes.map((e) => twin(e.mesh, e.stuff(), { strong: 1, tint: 0 })), twin(this.band, this.band.material.clone(), { flip: false, strong: 1, tint: 0.1 }), twin(this.bell, this.bell.material.clone(), { strong: 1, tint: 0.1 }), twin(this.tongue, this.tongue.material.clone(), { flip: false, strong: 1, tint: 0.1 }), twin(this.snout, this.snout.material.clone(), { strong: 1, tint: 0 })]; this.twins.forEach((m, i) => { m.renderOrder = i ? 3.3 : 3.2; }); /* he lies before the mirrored planks, as he stands before the real ones */ /* the coat first: what lies behind it (the cloth) never shines through, however thin the picture is */
  }

  /** Take the pose `p`. `lid`: a blink on top of it. In the pose: `lag`: [ears back, ears to a side, tips] left behind by the way he moves; `spot`: what his eyes look at, in the set; `open` 1: he does not blink now. */
  show(p, { lid = 0, clock = 0, child = null } = {}) {
    const { lag } = p;
    // Seen from the side an ear that stands turns its broad inner side to the child, as dogs' ears do: never a thin horn.
    const to = child ? Math.atan2(child[0] - p.x, child[2] - p.z) - p.yaw - p.head[0] : 0, aside = Math.atan2(Math.sin(to), Math.cos(to));
    const b = this.body, j = b.joint; b.rest(); b.group.position.set(p.x, p.y, p.z); b.group.rotation.set(0, p.yaw, 0); const q = p.squash; b.group.scale.set(1 + 0.08 * q, 1 - 0.1 * q, 1 + 0.08 * q);
    const breath = Math.sin(clock * (2.0 + 0)) * 0.5 + (p.pant > 0 ? p.pant * 0.6 * Math.sin(clock * 17) : 0);
    j.hips.position.set(p.hip[2] ?? 0, b.home.hips.y + p.hip[0], b.home.hips.z + p.hip[1]); j.hips.rotation.set(p.pitch, 0, p.roll, 'YXZ'); j.waist.rotation.set(p.arch * 0.5, p.side * 0.5, -p.roll * 0.5, 'YXZ'); j.chest.rotation.set(p.arch * 0.5, p.side * 0.5, -p.roll * 0.5, 'YXZ'); j.waist.scale.set(1 - 0.12 * p.belly + 0.012 * breath, 1 - 0.14 * p.belly + 0.012 * breath, 1); j.chest.scale.set((1 + 0.014 * breath + 0.05 * p.puff) / j.waist.scale.x, (1 + 0.014 * breath + 0.05 * p.puff) / j.waist.scale.y, 1);
    b.group.updateMatrixWorld(true); turnTo(b, 'neck', [p.neck[0], p.neck[1]]); turnTo(b, 'head', p.head); j.head.scale.setScalar(HEAD); { const s = j.chest.scale.x * j.waist.scale.x; j.neck.scale.setScalar(1 / s); }
    p.paws.forEach(([x, y, z, tip], i) => { const { limb, toe, way, s } = this.legs[i], o = way < 0 ? WRIST : HEEL, turn = p.out[i] * s; Q.setFromEuler(E.set(tip, turn, 0, 'YXZ')); P.set(o[0] * s, o[1], o[2]).applyQuaternion(Q); P.x += x; P.y += y + 0.026; P.z += z; W.set(s * (way < 0 ? 0.12 : 0.22 + p.out[i]), way < 0 ? mix(0.05, -1.1, p.elbow) : 0.3, way).normalize(); limb.reach(P, W, Q); toe.rotation.x = Math.max(0, -tip) - clamp01(tip / 1.2) * 1.0 * smooth(1 - y / 0.05) + 0.35 * clamp01(tip) * smooth(y / 0.05) + (way < 0 ? 0.95 * p.grip[i] : 0); });
    // The ears speak: laid back, outward, the tips after them.
    [[p.earL, 'L', 1], [p.earR, 'R', -1]].forEach(([[back, out, fold], n, s], i) => { const quiver = 0.02 * Math.sin(clock * 1.7 + i * 2) + 0.12 * Math.max(0, Math.sin(clock * 0.77 + i * 1.9)) ** 40 * Math.sin(clock * 34); const round = smooth((aside * s - 0.45) / 0.75); j[`ear${n}1`].scale.y = 1 - 0.14 * round * (s < 0 ? 1 : 0); j[`ear${n}1`].rotation.set(-back * 0.95 - lag[0] * 0.5 + quiver, (-0.25 * back + 1.15 * round) * s, -(out + 0.6 * Math.max(0, back)) * s + lag[1] * 0.4, 'ZXY'); j[`ear${n}2`].rotation.set((s > 0 ? 1 : -1) * fold * (s > 0 ? 0.7 : 0.9) - lag[0] * 0.7 - (s > 0 ? lag[2] : 0), 0, lag[1] * 0.6 - 0.35 * fold * s * (s > 0 ? 0 : 1), 'ZXY'); });
    // The tail says everything: raised, curled over his back, beating.
    { const [up, curl, left] = p.tail, beat = p.wag * Math.sin(clock * TAU * 2.6) + p.quick * Math.sin(clock * TAU * 4.6), late = p.wag * Math.sin(clock * TAU * 2.6 - 0.8) + p.quick * Math.sin(clock * TAU * 4.6 - 0.9); j.tail1.rotation.set(up * 0.7, left * 0.5 + beat * 0.42, 0, 'YXZ'); for (let i = 2; i <= 5; i += 1) j[`tail${i}`].rotation.set(curl * 0.44 + (up - 0.75) * 0.05, (left + late) * 0.24, late * 0.1, 'YXZ'); }
    // Mouth, brows, nose.
    j.jaw.rotation.x = p.jaw * 0.62 - 0.016 * (1 - smooth(p.jaw * 8)); const sm = p.smile + p.jaw * 0.3; j.lipL.position.x += 0.004 * sm; j.lipR.position.x -= 0.004 * sm; for (const n of ['lipL', 'lipR']) { j[n].position.y += (sm < 0 ? 0.021 : 0.0095) * sm; j[n].position.z -= 0.006 * sm; }
    for (const [n, s] of [['L', 1], ['R', -1]]) { const [inner, outer] = [].concat(p.brow[0])[0] === undefined ? [0, 0] : s > 0 || !p.browR ? p.brow : p.browR; j[`browI${n}`].position.y += 0.0105 * inner; j[`browI${n}`].position.x -= 0.002 * inner * s; j[`browO${n}`].position.y += 0.0105 * outer; }
    const sniff = (0.5 + 0.5 * Math.sin(clock * 15)) * smooth(Math.sin(clock * 0.83) * 2) + (p.sniff ?? 0) * (0.5 + 0.5 * Math.sin(clock * 24)); j.nose.position.y += 0.0016 * sniff; j.nose.scale.set(1 + 0.05 * sniff, 1, 1);
    this.lick(Math.max(p.tongue, 0), clock, 0.6, p.jaw * 0.62); this.tongue.visible = p.jaw > 0.12 || p.tongue > 0.05; this.tongue.rotation.x = 0.02 * p.pant * Math.sin(clock * 17); this.hang.rotation.z = 0.35 * lag[1] + 0.05 * Math.sin(clock * 2.3); 
    b.group.updateMatrixWorld(true); const e = p.eyes; for (const eye of this.eyes) { const { u } = eye, shut = smooth((Math.max(e.lid, lid * (1 - e.lid)) - 0.3) / 0.4); /* never half shut for longer than a blink: that looks sly */ u.lid.value = shut; u.happy.value = e.happy * clamp01(e.lid * 4); u.wide.value = e.wide; u.soft.value = e.soft; u.sad.value = e.sad; u.wet.value = e.wet; eye.mesh.scale.z = 1 - 0.2 * shut; } if (p.spot) { P.set(...p.spot); this.space.localToWorld(P); gaze(this.eyes, P); } this.u.beat.value = clock; this.u.bristle.value = p.bristle;
    // The bell always hangs down.
    this.hang.parent.getWorldQuaternion(Q).invert(); this.hang.quaternion.copy(Q).multiply(W.set(0, 0, 0) && new THREE.Quaternion().setFromEuler(E.set(0.06 * Math.sin(clock * 3.1) + lag[0] * 0.3, p.yaw, lag[1] * 0.5, 'YXZ')));
  }
  /** A place of a bone, given as it is when he stands at 0, in the space of the set. */
  spot(name, at, out = V()) { const o = this.body.at[name], m = /head|jaw|nose|lip/.test(name) ? MOVED : [0, 0, 0]; out.set(at[0] + m[0] - o[0], at[1] + m[1] - o[1], at[2] + m[2] - o[2]); this.body.joint[name].localToWorld(out); return this.space.worldToLocal(out); }
  remove() { this.twins?.forEach((m) => m.material.dispose()); this.g2?.dispose(); this.extras.forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); this.body.mesh.material.dispose(); this.body.remove(); }
}
export { EYE, blend, some };
