/**
 * The lion's head (vanraj.js): his skin with short fur, a wet nose, amber eyes with lids, brows of fur, whiskers, round ears that
 * turn, and a mouth with a tongue and two small round teeth. The shape is a sum (vanraj-form.js), and the fur is a picture painted on that very shape.
 *
 * The head's own measure: half the width of the skull is 1; z looks forward, y up, x to his left.
 *
 * A FACE is a record of numbers (`FACE` is the calm one), each may be one number or [his right, his left]:
 *   browIn, browOut   the ends of the brows, up or down      cheek, corner   a smile (or, below 0, the corners of the mouth hang)
 *   puff     the cheeks blown up     snarl   the nose wrinkled
 *   pad      the lips drawn up       jaw     how far the mouth is open, 0 to 1
 *   open     how wide the eyes are: 0 shut, 1 calm, 1.3 wide        arc     how a shut eye lies: 1 a happy arc upward, -1 asleep
 *   cross    the upper lids come down on the inside (angry) or, below 0, on the outside (sad)       look    [to his left, up], -1 to 1
 *   small    how small the black of the eye is       turn, flat     the ears: turned outward, laid back
 */
import { EYE, HEAD, HINGE, JAW, PULLS, egg, furColour, headShape, hollow, jawShape, melt, mix, pushed, ramp, sculpt, smooth } from './vanraj-form.js';
import { Locks, PUSH, furSkin, furred, hairMesh, hairSkin, pulls } from './vanraj-fur.js';
import { TAU, U, clamp, clamp01, picture, quiet, shape, solid, some } from './vanraj-stuff.js';

export const FACE = { browIn: 0.15, browOut: 0.2, cheek: 0.1, corner: 0.35, pad: 0, puff: 0, snarl: 0, jaw: 0, open: 1, arc: 0, cross: 0, look: [0, 0], small: 0, turn: 0, flat: 0, tongue: 0 };
const two = (v) => (Array.isArray(v) ? v : [v, v]);
const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const R = EYE.r, LID = R * 1.055, LID_HUE = [0.80, 0.55, 0.275], FOLD_HUE = [0.52, 0.32, 0.15], GROWN = [0.7, 0.47, 0.26];

/** The eyeball: warm brown amber with fine rays, a dark ring, a large round black, and two soft lights in it; hardly any white. */
const eyeSkin = () => new THREE.ShaderMaterial({
  uniforms: { sunTo: U.sunTo, glow: U.glow, small: { value: 0 }, edge: { value: new THREE.Vector2(0.6, -0.5) }, day: { value: new THREE.Color('#ffffff') } },
  vertexShader: 'varying vec3 vO; varying vec3 vN; varying vec3 vE; varying vec3 vL; void main() { vO = normalize(position); vN = normalize(normalMatrix * normal); vec4 v = modelViewMatrix * vec4(position, 1.0); vE = -v.xyz; vL = normalize(transpose(normalMatrix) * normalize(vE)); gl_Position = projectionMatrix * v; }',
  fragmentShader: `precision highp float; varying vec3 vO; varying vec3 vN; varying vec3 vE; varying vec3 vL; uniform vec3 sunTo; uniform float small; uniform vec3 day; uniform float glow;
float n1(float x) { return fract(sin(x * 91.7) * 43758.5); } float n2(float x) { float i = floor(x), f = fract(x); return mix(n1(i), n1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
void main() { vec3 o = normalize(vO), e = normalize(vE), n = normalize(vN), l = normalize((viewMatrix * vec4(sunTo, 0.0)).xyz + vec3(0.0, 0.1, 0.5));
  // The coloured disc lies a little deeper than the clear front of the eye.
  vec2 p = o.xy - vL.xy * 0.09 * smoothstep(0.75, 0.3, length(o.xy)); float r = length(p) / 0.89, a = atan(p.y, p.x), black = mix(0.56, 0.36, small);
  vec3 white = mix(vec3(0.17, 0.085, 0.036), vec3(0.075, 0.032, 0.012), smoothstep(0.8, 1.0, length(o.xy)));
  float ray = n2(a * 14.0) * 0.6 + n2(a * 37.0 + 5.0) * 0.4; vec3 iris = mix(vec3(0.72, 0.25, 0.02), vec3(0.36, 0.10, 0.008), smoothstep(0.5, 0.96, r + 0.2 * (ray - 0.5))); iris *= 0.74 + 0.46 * ray; iris = mix(iris, vec3(0.86, 0.46, 0.11), 0.4 * smoothstep(0.16, 0.0, abs(r - black - 0.08)) * ray);
  // Light that falls in from above gathers below.
  iris *= 0.72 + 0.72 * smoothstep(0.5, -0.7, dot(p / 0.89, normalize(vec2(-0.3, 0.9)))); iris = mix(iris, vec3(0.13, 0.055, 0.02), smoothstep(0.8, 0.98, r)); iris = mix(vec3(0.012, 0.008, 0.008), iris, smoothstep(black - 0.03, black + 0.04, r));
  vec3 c = mix(iris, white, smoothstep(0.97, 1.05, r)); c *= mix(0.5, 1.0, clamp(dot(n, l) * 0.6 + 0.5, 0.0, 1.0)); c *= 0.62 + 0.38 * smoothstep(0.55, 0.05, o.y);
  c *= day; vec2 q = n.xy; float w = fwidth(q.x) * 1.5; c += vec3(1.0, 0.98, 0.92) * smoothstep(0.135 + w, 0.135 - w, length((q - vec2(-0.24, 0.3)) * vec2(1.0, 0.9))) * 0.96 + vec3(1.0, 0.86, 0.6) * smoothstep(0.075 + w, 0.075 - w, length(q - vec2(0.26, -0.24))) * 0.5;
  c += vec3(0.62, 0.5, 0.36) * pow(1.0 - clamp(dot(n, e), 0.0, 1.0), 3.0) * 0.08;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
});

/** The lids of both eyes: a net that is laid new for every look. Its last rows are the dark rim. */
class Lids {
  constructor(on) {
    this.rows = 7; this.cols = 14; const n = 4 * (this.rows + 1) * (this.cols + 1), index = [], uv = [], color = [], ink = rgb('#33190e'), tone = new THREE.Color();
    for (let e = 0; e < 4; e += 1) for (let i = 0; i <= this.rows; i += 1) for (let j = 0; j <= this.cols; j += 1) { uv.push((j / this.cols) * 1.1 + e * 2, (i / this.rows) * 0.5 * (e % 2 ? 1 : -1)); const k = i / this.rows, a0 = (j / this.cols) * 2 - 1, face = furColour([EYE.at[0] + 0.3 * a0, EYE.at[1] + (e % 2 ? -0.32 : 0.3), 0.92 - 0.12 * a0], [0, 0, 1]); /* the tawny gold of his forehead; the fold over the ball and the corners are a little deeper */ /* where the lid grows out of the face it has the face's own colour */ const own = ramp(0, 0.5, k) * (1 - a0 ** 4); tone.setRGB(...face.map((v, q) => mix(mix(mix(v, GROWN[q], 0.6), LID_HUE[q], own), FOLD_HUE[q], 0.3 * ramp(0.1, 0.3, k) * ramp(0.6, 0.35, k)) * 1.04), THREE.SRGBColorSpace); const c = i >= this.rows - 2 ? ink : [tone.r, tone.g, tone.b]; color.push(...c); if (i < this.rows && j < this.cols) { const a = e * (this.rows + 1) * (this.cols + 1) + i * (this.cols + 1) + j, b = a + this.cols + 1; index.push(...((e % 2 === 1) === (e > 1) ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); } }
    const g = this.g = shape(new Float32Array(n * 3), new Float32Array(n * 3), index, { uv: [uv, 2], color: [color, 3] }); g.getAttribute('position').setUsage(THREE.DynamicDrawUsage); /* the same short fur as round the eye, so that a shut eye is a part of the face; none on the line of the lashes */
    this.mesh = furred(g, furSkin({ map: picture('vanraj_fur.webp', { repeat: true }), long: '0.05 * smoothstep(0.06, 0.2, color.r) * smoothstep(0.0, 0.4, abs(uv.y) * 2.0) * smoothstep(0.0, 0.25, fract(uv.x * 0.5) * 1.818) * smoothstep(1.0, 0.75, fract(uv.x * 0.5) * 1.818)', comb: 'vec3(position.x * 0.25, -1.0, 0.25)', rim: 0.3 }), 2, false); on.add(this.mesh);
  }
  set(f) {
    const P = this.g.getAttribute('position').array, N = this.g.getAttribute('normal').array, open = two(f.open), cross = two(f.cross), arc = two(f.arc), { rows, cols } = this, look = two(f.look)[1]; let k = 0;
    for (let e = 0; e < 4; e += 1) {
      const side = e < 2 ? -1 : 1, s = e < 2 ? 0 : 1, below = e % 2, o = clamp(open[s], 0, 1.4), /* a shut eye lies deeper and its fur is lit like the face round it: no ball under the lid */ shut = smooth(1 - o / 0.5), sunk = 1 - 0.13 * shut, turn = side * EYE.out, ct = Math.cos(turn), st = Math.sin(turn);
      for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1, k += 3) {
        // `a`: across the eye, -1 at the nose, 1 outside. The two edges meet in the corners.
        const a = (j / cols) * 2 - 1, round = 1 - Math.abs(a) ** 2.3, tilt = 0.12 * a, inner = cross[s] < 0 ? ramp(-0.5, 0.9, a) : ramp(0.35, -0.9, a), lo = Math.min(1, o), wide = Math.max(0, o - 1);
        const line = arc[s] >= 0 ? mix(-0.14, 0.4, arc[s]) * (1 - a * a) + mix(0.02, -0.12, arc[s]) : mix(-0.14, -0.5, -arc[s]) * (1 - a * a) + mix(0.05, 0.12, -arc[s]);
        const up = mix(line, (0.7 + 0.42 * wide + 0.1 * look) * round - Math.abs(cross[s]) * (0.5 * inner + 0.12) * round, lo) + tilt, low = mix(line, -(0.54 + 0.16 * wide - 0.06 * look) * round, lo) + tilt, edge = below ? Math.min(low, up - 0.004) : up, start = below ? -1.25 : 1.3;
        let el = edge, r = LID; if (i <= rows - 3) { el = mix(start, edge, (i / (rows - 3)) ** 0.8); r = LID + 0.012 * (i / (rows - 3)); } else if (i === rows - 2) { r = LID + 0.02 + 0.035 * shut; el = edge + (below ? -0.02 - 0.03 * shut * round : 0.03 + 0.034 * ramp(-0.4, 0.9, a) + 0.02 * shut * round); } else if (i === rows - 1) { r = LID + 0.014 + 0.04 * shut; } else r = R * 0.985;
        const az = a * 1.24, ce = Math.cos(el), x = Math.sin(az) * ce * side, y = Math.sin(el), z = Math.cos(az) * ce, X = x * ct + z * st, Z = -x * st + z * ct;
        r *= sunk; P[k] = EYE.at[0] * side + X * r; P[k + 1] = EYE.at[1] + y * r; P[k + 2] = EYE.at[2] + Z * r; { const f = 0.62 * shut, nx = mix(X, 0.3 * side, f), ny = mix(y, 0.22, f), nz = mix(Z, 0.93, f), l = Math.hypot(nx, ny, nz) || 1; N[k] = nx / l; N[k + 1] = ny / l; N[k + 2] = nz / l; }
      }
    }
    this.g.getAttribute('position').needsUpdate = this.g.getAttribute('normal').needsUpdate = true;
  }
}
const mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

export class LionHead {
  /** `swing`: what makes the brows and tufts swing with the mane. */
  constructor(on) {
    const group = this.group = new THREE.Group(); on.add(group); this.pull = pulls(); const face = picture('vanraj_face.webp'), fur = picture('vanraj_fur.webp', { repeat: true });
    /* The skin of the head. What lies far back under the mane is not drawn in layers. */
    const net = sculpt({ shape: headShape, ...HEAD }), away = 'normalize(p - vec3(0.0, -0.1, 2.1)) - vec3(0.0, 0.25, 0.0)', long = `(0.022 + 0.05 * smoothstep(1.2, 0.4, p.z)) * smoothstep(0.27, 0.42, length(vec3(abs(p.x), p.yz) - vec3(${EYE.at.join()})))`;
    this.skinMap = furSkin({ map: face, own: true, long, comb: away, face: this.pull }); this.skin = furred(shape(net.P, net.N, net.index, { uv: [net.uv, 2] }), this.skinMap, 2, /* the mane's plain body throws the shadow of the head */ false); group.add(this.skin);
    /* The jaw, with the tongue on it. */
    const jaw = this.jaw = new THREE.Group(); jaw.position.set(...HINGE); group.add(jaw); const low = sculpt({ shape: jawShape, ...JAW }), n = low.P.length / 3; for (let i = 0; i < n; i += 1) { low.P[i * 3] -= HINGE[0]; low.P[i * 3 + 1] -= HINGE[1]; low.P[i * 3 + 2] -= HINGE[2]; low.uv[i * 2] = 0.925 + (low.uv[i * 2] - 0.5) * 0.144; low.uv[i * 2 + 1] = 0.075 + (low.uv[i * 2 + 1] - 0.5) * 0.144; }
    this.chin = furred(shape(low.P, low.N, low.index, { uv: [low.uv, 2] }), furSkin({ map: face, own: true, long: '0.06 * smoothstep(0.55, 0.0, n.y)', comb: 'vec3(0.0, -0.8, -0.6)' }), 2, false); jaw.add(this.chin);
    const wet = new THREE.MeshStandardMaterial({ color: '#c4504a', roughness: 0.4 }), tongue = this.tongue = solid(new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), wet), false); { const p = tongue.geometry.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * 0.2 * (1 - 0.25 * z), y * 0.055 - 0.05 * Math.exp(-((x / 0.22) ** 2)) * (y > 0 ? 0.6 : 0) + 0.03 * z * z, z * 0.42); } tongue.geometry.computeVertexNormals(); } tongue.position.set(0, -0.2, 0.7); jaw.add(tongue); /* the dark red of an open mouth, behind the tongue: nothing else is ever seen through it */ this.throat = quiet(new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshLambertMaterial({ color: '#6e2320', side: THREE.DoubleSide })), true); on.add(this.throat); this.floor = quiet(new THREE.Mesh(this.throat.geometry, new THREE.MeshLambertMaterial({ color: '#551a18' })), true); this.floor.position.set(0, -0.35, 0.68); this.floor.scale.set(0.31, 0.13, 0.4); jaw.add(this.floor);
    const bone = new THREE.MeshStandardMaterial({ color: '#fbf3de', roughness: 0.35 }), tooth = (x, y, z, w, h) => { const g = new THREE.SphereGeometry(1, 8, 8), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const k = 1 - 0.3 * clamp01((0.2 - p.getY(i)) / 1.2); p.setXYZ(i, p.getX(i) * w * k + x, p.getY(i) * h + y, p.getZ(i) * w * k + z); } return g; };
    const merge = (list) => { const P = [], I = []; for (const g of list) { const at = P.length / 3; P.push(...g.getAttribute('position').array); for (const i of g.index.array) I.push(i + at); g.dispose(); } return shape(P, null, I); };
    /* Only two, small and round like a cub's: he never shows a row of teeth. */
    this.teeth = quiet(new THREE.Mesh(merge([-1, 1].map((s) => tooth(s * 0.215, -0.675, 1.19, 0.042, 0.062))), bone), true); group.add(this.teeth);
    this.makeNose(group); this.makeEars(group, fur);
    /* Eyes. */
    this.lids = new Lids(group); const ball = new THREE.SphereGeometry(R, 20, 14); this.eyes = [-1, 1].map((side) => { const eye = quiet(new THREE.Mesh(ball, eyeSkin())); eye.position.set(EYE.at[0] * side, EYE.at[1], EYE.at[2]); group.add(eye); return eye; });
    this.makeHair(group);
  }
  /** A broad nose of soft leather, with two nostrils that open. */
  makeNose(group) {
    const form = (q) => { const p = [Math.abs(q[0]), q[1], q[2]], d = melt(egg(p, [0.12, 0.03, 0], [0.25, 0.165, 0.2]), egg(p, [0, -0.14, 0.0], [0.11, 0.12, 0.18]), 0.1); return hollow(d, Math.hypot((p[0] - 0.2) / 1.35, (p[1] + 0.045) * 1.1, p[2] - 0.21) - 0.062, 0.05); };
    const net = sculpt({ shape: form, rows: 16, cols: 34, from: () => [0, -0.02, 0], wide: (t) => 0.01 + 1.75 * t, far: 1 }), color = []; for (let i = 0; i < net.P.length; i += 3) { const x = Math.abs(net.P[i]), y = net.P[i + 1], z = net.P[i + 2], hole = smooth((0.105 - Math.hypot((x - 0.2) / 1.35, y + 0.045)) / 0.05), rim = ramp(0.12, 0.02, z); color.push(...mix3(mix3(rgb('#6e4238'), rgb('#341c16'), 0.9 * rim + 0.25 * ramp(0.0, 0.03, 0.03 - x) * ramp(0.05, -0.1, y)), rgb('#1c0b08'), hole)); }
    const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, bumpMap: this.leather = leather(), bumpScale: 1.2, envMapIntensity: 0.8 }); this.nose = solid(new THREE.Mesh(shape(net.P, net.N, net.index, { uv: [net.uv.map((v) => v * 5), 2], color: [color, 3] }), skin), false); this.nose.position.set(0, -0.19, 1.43); this.nose.rotation.x = -0.12; group.add(this.nose);
  }
  /** Round ears: a cup of fur, pale tufts before its hollow. */
  makeEars(group, fur) {
    const rows = 7, cols = 18, P = [], uv = [], color = [], index = [], gold = rgb('#b87c3a'), pale = rgb('#d6a868'), dark = rgb('#5e341a'), flesh = rgb('#8a5236');
    // From the middle of the hollow out to the rim, over it, and down the back.
    for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { const t = i / rows, a = (j / cols) * TAU, front = t < 0.5, k = front ? t * 2 : (1 - t) * 2, x = Math.cos(a) * 0.36 * k, y = 0.3 + Math.sin(a) * 0.36 * k, deep = 0.2 * (1 - k * k); P.push(x, y, front ? 0.035 - deep : -0.035 - deep * 1.15); uv.push(x * 1.4, y * 1.4); const c = front ? mix3(flesh, pale, ramp(0.35, 0.8, k)) : mix3(dark, gold, ramp(0.35, 0.95, k)); color.push(...(front ? mix3(c, gold, ramp(0.85, 1, k)) : c)); if (i < rows && j < cols) { const p = i * (cols + 1) + j, q = p + cols + 1; index.push(p, q, q + 1, p, q + 1, p + 1); } }
    const g = shape(P, null, index, { uv: [uv, 2], color: [color, 3] }), skin = furSkin({ map: fur, long: '0.05', comb: 'normalize(vec3(p.x, p.y - 0.05, 0.1))', rim: 0.7 }), tufts = new Locks();
    for (let i = 0; i < 9; i += 1) { const u = (i / 8) * 2 - 1, x = u * 0.2, y = 0.05 + 0.1 * (1 - u * u); tufts.add({ path: [0, 0.35, 0.7, 1].map((k) => [x - u * 0.05 * k + 0.02 * (some(i, 7) - 0.5), y + 0.34 * k * (0.75 + 0.4 * some(i, 8)), 0.02 + 0.06 * Math.sin(Math.PI * k * 0.7)]), out: [0, 0, 1], wide: (k) => 0.15 * (1 - 0.3 * k), hue: (k) => mix3(rgb('#c79a62'), rgb('#ecd2a0'), k), tile: i % 4, own: some(i, 9), loose: 0.4 }); }
    const hair = hairSkin({ sway: 0.012, shine: 0.1 }); this.ears = [-1, 1].map((side) => { const base = new THREE.Group(), ear = furred(g, skin, 1, false); base.position.set(0.72 * side, 0.74, 0.28); base.add(ear, hairMesh(tufts, hair)); group.add(base); return base; });
  }
  /** Brows and whiskers: they grow on the skin and go with it. */
  makeHair(group) {
    const brows = new Locks(), rust = rgb('#7d4a20'), gold = rgb('#cd9550');
    for (const side of [-1, 1]) for (let i = 0; i < 22; i += 1) { const u = i / 21, row = i % 2, x = mix(0.17, 0.74, u), y = 0.49 + 0.08 * Math.sin(Math.PI * (0.15 + 0.8 * u)) + 0.055 * row, z = mix(0.98, 0.6, u ** 1.35) - 0.05, l = mix(0.2, 0.3, u) + 0.07 * some(i, 11), up = mix(0.62, 0.02, u); brows.add({ path: [0, 0.3, 0.65, 1].map((k) => [side * (x + l * k * mix(0.62, 0.98, u)), y + l * up * k * (1 - 0.5 * k), z + 0.075 * Math.sin(k * 2.2) - l * k * mix(0.12, 0.66, u)]), out: [side * x * 0.35, 0.5, 1], wide: (k) => 0.125 * (1 - 0.3 * k), hue: (k) => mix3(rust, gold, 0.1 + 0.7 * k), tile: i % 4, own: some(i, 12), loose: 0.25, bow: 0.4 }); }
    this.brows = hairMesh(brows, hairSkin({ face: this.pull, shine: 0.18, thin: 0.3, sway: 0.004 })); group.add(this.brows);
    const P = [], N = [], more = [], root = [], index = []; for (const side of [-1, 1]) for (let i = 0; i < 8; i += 1) { const row = i % 3, x = 0.3 + 0.075 * Math.floor(i / 3) + 0.03 * row, y = -0.38 - 0.085 * row, z = 1.4 - 0.07 * Math.floor(i / 3), l = 0.95 - 0.22 * Math.floor(i / 3), base = P.length / 3; for (let s = 0; s <= 7; s += 1) { const k = s / 7, w = 0.0085 * (1 - k * 0.85); for (const e of [-1, 1]) { P.push(side * (x + l * k * 0.92), y + e * w + (0.12 - 0.16 * row) * l * k - 0.26 * l * k * k, z - l * k * 0.12 - 0.2 * l * k * k); N.push(0, 0.6, 0.8); more.push(k, some(i, side + 20), 1); root.push(side * x, y, z); } if (s < 7) { const b = base + s * 2; index.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } } }
    const g = shape(P, N, index, { more: [more, 3], root: [root, 3] }), m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { ...U, pull: this.pull, lie: this.lie = { value: 0 }, day: { value: new THREE.Color('#fff6e4') } }, vertexShader: `attribute vec3 more; attribute vec3 root; uniform float beat; uniform float lie; varying float vK; ${PUSH} void main() { vec3 p = position + push(root) - root; float k = more.x; p += vec3(0.0, 1.0, 0.3) * k * k * (0.02 * sin(beat * 2.1 + more.y * 9.0) + 0.012 * sin(beat * 7.0 + more.y * 20.0)); p.z -= lie * k * 0.5; vK = k; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`, fragmentShader: `varying float vK; uniform vec3 day; void main() { gl_FragColor = vec4(day, 0.85 * smoothstep(1.0, 0.75, vK));\n #include <colorspace_fragment>\n }` });
    this.whiskers = quiet(new THREE.Mesh(g, m)); this.whiskers.frustumCulled = false; this.whiskers.renderOrder = 2; group.add(this.whiskers);
  }
  /** Shows a face. */
  set(f) {
    const v = this.pull.value; PULLS.forEach(({ name }, i) => { const [r, l] = two(f[name]); v[i].set(r, l); });
    this.jaw.rotation.x = -0.1 + 0.54 * f.jaw; this.jaw.position.z = HINGE[2] - 0.03 * f.jaw; this.tongue.rotation.x = -0.12 * f.jaw + 0.1 * f.tongue; this.tongue.position.z = 0.7 + 0.16 * f.tongue; this.tongue.position.y = -0.22 + 0.05 * f.jaw + 0.05 * f.tongue; this.tongue.visible = this.throat.visible = this.floor.visible = f.jaw > 0.03; this.throat.position.set(0, -0.4 - 0.21 * f.jaw, 0.56); this.throat.scale.set(0.27, 0.05 + 0.24 * f.jaw, 0.4); this.throat.rotation.x = 0.25 * f.jaw; this.teeth.visible = f.jaw > 0.12;
    this.lids.set(f); const [x, y] = f.look; const open = two(f.open); this.eyes.forEach((eye, i) => { eye.scale.setScalar(1 - 0.13 * smooth(1 - open[i] / 0.5)); eye.rotation.set(-0.4 * y, (i ? 1 : -1) * EYE.out * 0.55 + 0.46 * x, 0); eye.material.uniforms.small.value = f.small; });
    const turn = two(f.turn), flat = two(f.flat); this.ears.forEach((ear, i) => { const s = i ? 1 : -1; ear.rotation.set(-0.12 - 0.75 * flat[i], s * (0.3 + 0.8 * turn[i]), -s * (0.55 + 0.55 * flat[i]), 'YXZ'); });
    this.nose.scale.set(0.8 + 0.05 * f.pad, 0.8, 0.8); this.nose.position.y = -0.2 + 0.03 * two(f.pad)[0];
  }
  /** Where a place of the skin is now, in the head's measure. */
  onSkin(p, f) { return pushed(p, Object.fromEntries(PULLS.map(({ name }) => [name, two(f[name])]))); }
  dispose() { this.leather.dispose(); this.group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
}
/** Fine wrinkles of a wet nose. */
function leather() { const S = 128, d = new Uint8Array(S * S * 4), own = Array.from({ length: 90 }, (_, i) => [some(i, 31) * S, some(i, 32) * S]); for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) { let a = 99, b = 99; for (const [u, v] of own) { let p = Math.abs(u - x), q = Math.abs(v - y); p = Math.min(p, S - p); q = Math.min(q, S - q); const r = Math.hypot(p, q); if (r < a) { b = a; a = r; } else if (r < b) b = r; } const h = 255 * clamp01((b - a) / 5); d.set([h, h, h, 255], (y * S + x) * 4); } const m = new THREE.DataTexture(d, S, S); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.magFilter = THREE.LinearFilter; m.minFilter = THREE.LinearMipmapLinearFilter; m.generateMipmaps = true; m.needsUpdate = true; return m; }
