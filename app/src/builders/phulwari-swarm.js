/**
 * What comes late in "तितली रानी" (phulwari.js): four buds on the twig, of which one opens
 * each time the child has found the right card; the dozen friends that rise out of the
 * grass in the last step; and the gold feather that Titli Rani leaves.
 *
 * THE FRIENDS are one shape drawn twelve times: two thin wings that light shines through,
 * cream, pale gold and pale blue, so that she stays the only strong colour. Each beats its
 * wings in its own time. Where each of them is, is a sum of the second of the step.
 */
import { TAU, U, clamp01, joined, mix, net, quiet, smooth, some, way } from './phulwari-stuff.js';

const V = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = new THREE.Vector3();
const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, to = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));

/* ------------------------------------------------- the buds on the twig -- */

/** Where they sit on the twig, how they are turned, and how large. Where a spark flies to is a little before them. */
export const BUDS = [[1.2, 2.67, -1.95, -0.45, -0.3, 0.12], [1.48, 2.76, -1.99, -0.55, 0.25, 0.125], [1.78, 2.84, -2.04, -0.35, -0.3, 0.12], [2.1, 2.91, -2.1, -0.5, 0.2, 0.125]];
const ROWS = 4, ACROSS = 4, PETALS = 5;
export class Blossoms {
  constructor(set, skin) {
    const RIM = rgb('#ffe9ee'), MID = rgb('#f7b9c8'), HEART = rgb('#c9405f'), GOLD = rgb('#ffc93f'), GREEN = [rgb('#5d7f38'), rgb('#96b35c')]; this.open = BUDS.map(() => -1); this.heads = BUDS.map(([x, y, z, rx, ry]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    this.meshes = BUDS.map((_, n) => { const parts = []; for (let p = 0; p < PETALS; p += 1) parts.push({ g: net(ROWS, ACROSS, (i, j) => [j, i, 0], { tint: (i, j) => to(to(HEART, MID, smooth((i - 0.05) / 0.3)), RIM, smooth((i - 0.3 + 0.2 * Math.abs(j * 2 - 1)) / 0.6)), lets: (i) => [0.4 + 0.6 * i, 0.5] }) }); const petals = parts.reduce((s, q) => s + q.g.getAttribute('position').count, 0); for (let k = 0; k < 7; k += 1) { const a = k * 2.4, r = 0.011 * Math.sqrt(k), g = new THREE.OctahedronGeometry(0.0085, 0); g.setIndex(Array.from({ length: g.getAttribute('position').count }, (__, i) => i)); g.translate(Math.cos(a) * r, Math.sin(a) * r, 0.05); const c = new Float32Array(g.getAttribute('position').count * 3); for (let i = 0; i < c.length; i += 3) c.set(GOLD, i); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.push({ g }); }
      parts.push({ g: net(3, 10, (i, j) => { const a = j * TAU, r = 0.032 * Math.sin(Math.min(1, i * 1.1 + 0.05) * 1.6) * (1 + 0.25 * Math.cos(a * 5) * i); return [Math.cos(a) * r, Math.sin(a) * r, -0.03 + 0.05 * i]; }, { tint: (i) => to(GREEN[0], GREEN[1], i), lets: () => [0.4, 0] }) }); const mesh = quiet(new THREE.Mesh(joined(parts), skin), true); mesh.userData.petals = petals; mesh.matrixAutoUpdate = false; mesh.matrix.copy(this.heads[n]); mesh.frustumCulled = false; set.add(mesh); return mesh; });
  }
  /** `open`: how far each is open, 0 a bud to 1; `clock` for the wind. */
  show(open, clock, warm = [0, 0, 0, 0]) {
    this.meshes.forEach((mesh, n) => {
      const k = Math.round(clamp01(open[n]) * 250) / 250, [x, y, z, rx, ry, R] = BUDS[n], w = 0.05 * Math.sin(clock * 1.4 + n * 1.9), s = 1 + 0.12 * warm[n]; mesh.matrix.compose(V.set(x, y + 0.008 * Math.sin(clock * 1.1 + n), z), Q.setFromEuler(E.set(rx + w, ry + 0.6 * w, w, 'YXZ')), ONE.setScalar(s)); mesh.matrixWorldNeedsUpdate = true; if (k === this.open[n]) return; this.open[n] = k;
      // Each petal stands up round the middle in the bud, wound a little, and lies down as it opens.
      const p = mesh.geometry.getAttribute('position'), r = R * mix(0.52, 1, k); let at = 0; for (let q = 0; q < PETALS; q += 1) { const late = clamp01(k * 1.35 - 0.07 * q), lie = mix(0.1, 1.12, smooth(late)), a0 = (q / PETALS) * TAU + n; for (let i = 0; i <= ROWS; i += 1) for (let j = 0; j <= ACROSS; j += 1, at += 1) { const v = i / ROWS, h = (j / ACROSS) * 2 - 1, wide = mix(1.3, 0.62, late) * Math.sin(Math.min(1, 0.1 + v * 0.86) * Math.PI * 0.68), lean = lie * (0.55 + 0.45 * v), out = r * (0.06 + 0.94 * v * Math.sin(lean)) + (1 - late) * r * 0.36 * Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.04)), up = r * v * Math.cos(lean) * 1.15 + 0.02, notch = 1 - 0.09 * k * smooth((v - 0.7) / 0.3) * (1 - Math.abs(h)), a = a0 + h * wide * mix(1, 0.62, v * late) + (1 - late) * v * 1.1; p.setXYZ(at, Math.cos(a) * out * notch, Math.sin(a) * out * notch, up * notch + 0.12 * r * h * h * late); } } p.needsUpdate = true; mesh.geometry.computeVertexNormals(); });
  }
}

/* --------------------------------------------------------- her friends -- */

export const MANY = 12;
const TINTS = ['#ffe9b0', '#ffcf62', '#a9c4f7', '#fff0d2', '#ffb67c', '#c6d4ff'];
export class Swarm {
  constructor(set) {
    // A fore wing with a round tip and a hind wing under it, that hang together at the body; a slim body; two feelers.
    const parts = [], round = (j, n) => (1 - Math.abs(2 * j - 1) ** n) ** (1 / n), far = (hind, j) => (hind ? 0.108 * (0.62 + 0.38 * round(j, 2.6)) * (1 + 0.05 * Math.sin(j * Math.PI * 5)) : (0.112 + 0.046 * smooth(j * 1.15)) * (0.66 + 0.34 * round(j, 3.2)));
    for (const s of [-1, 1]) for (const hind of [1, 0]) parts.push({ g: net(3, 7, (i, j) => { const k = i, a = hind ? mix(-1.5, 0.1, j) : mix(-0.16, 1.08, j), L = far(hind, j); return [s * (Math.cos(a) * L * k + 0.003), Math.sin(a) * L * k + (hind ? -0.004 : 0.012), hind ? -0.003 : 0]; }, { tint: () => [s, hind, 0] }) });
    parts.push({ g: net(3, 5, (i, j) => { const a = j * TAU, r = 0.0085 * Math.sin(Math.PI * (0.1 + 0.85 * i)) ** 0.6; return [Math.cos(a) * r, 0.05 - 0.118 * i, Math.sin(a) * r]; }, { tint: () => [0, 0, 1] }) });
    for (const s of [-1, 1]) parts.push({ g: net(2, 1, (i, j) => [s * (0.004 + 0.034 * i ** 1.5) + (j - 0.5) * 0.0032, 0.046 + 0.052 * i, 0.002], { tint: () => [0, 0, 1] }) });
    const base = joined(parts), g = this.g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv')); g.setAttribute('kind', base.getAttribute('color')); this.own = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 4), 4).setUsage(THREE.DynamicDrawUsage); this.hue = new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: MANY }, (_, i) => rgb(TINTS[i % TINTS.length])).flat()), 3); this.rows = [0, 1, 2, 3].map(() => new THREE.InstancedBufferAttribute(new Float32Array(MANY * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('own', this.own); g.setAttribute('hue', this.hue); this.rows.forEach((r, i) => g.setAttribute(`m${i}`, r)); g.instanceCount = MANY;
    this.skin = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, fog: false, toneMapped: false, uniforms: { ...U }, vertexShader: `attribute vec4 own; attribute vec3 hue; attribute vec3 kind; attribute vec4 m0; attribute vec4 m1; attribute vec4 m2; attribute vec4 m3; varying vec2 vAt; varying vec3 vHue; varying vec3 vN; varying float vBody; varying float vFade; varying float vHind;
void main() { vAt = uv; vHue = hue; vBody = kind.b; vHind = kind.g; vFade = own.y; vec3 p = position; float a = own.x - 0.18 * kind.g - 0.5 * abs(p.x), s = kind.r; vec3 n = vec3(0.0, 0.0, 1.0); if (vBody < 0.5) { p = vec3(s * abs(p.x) * cos(a), p.y, -abs(p.x) * sin(a)); n = normalize(vec3(s * sin(a), 0.0, cos(a))); } mat4 m = mat4(m0, m1, m2, m3); vN = normalize(mat3(m) * n); gl_Position = projectionMatrix * viewMatrix * modelMatrix * m * vec4(p, 1.0); }`,
      fragmentShader: `precision highp float; varying vec2 vAt; varying vec3 vHue; varying vec3 vN; varying float vBody; varying float vFade; varying float vHind; uniform vec3 sunTo; uniform vec3 sunHue;
void main() { vec3 n = normalize(vN); float lit = 0.62 + 0.5 * abs(dot(n, sunTo)), rim = smoothstep(0.74, 0.9, vAt.y - 0.07 * vAt.x * (1.0 - vHind)), side = smoothstep(0.9, 1.0, abs(vAt.x * 2.0 - 1.0)), rib = smoothstep(0.14, 0.04, abs(fract(vAt.x * 5.0) - 0.5)) * smoothstep(0.1, 0.4, vAt.y), beads = smoothstep(0.2, 0.1, abs(fract(vAt.x * 6.0) - 0.5)) * smoothstep(0.05, 0.02, abs(vAt.y - 0.925)), spot = smoothstep(0.17, 0.1, length((vAt - vec2(0.6, 0.64)) * vec2(1.0, 1.3))) * (1.0 - vHind), root = smoothstep(0.5, 0.0, vAt.y); vec3 c = mix(vHue, vHue * vec3(0.98, 0.74, 0.42), 0.55 * root); c = mix(c, vHue * vec3(0.36, 0.22, 0.17), min(1.0, 0.86 * rim + 0.3 * side + 0.26 * rib)); c = mix(c, vec3(1.0, 0.95, 0.84), 0.8 * beads); c = mix(c, vec3(0.3, 0.17, 0.12), 0.8 * spot); c *= lit; c += vHue * sunHue * 0.12; if (vBody > 0.5) c = vec3(0.33, 0.22, 0.14) * (0.6 + 0.6 * abs(n.z)); gl_FragColor = vec4(min(c, vec3(1.0)), vFade);
  #include <colorspace_fragment>
}` });
    this.mesh = quiet(new THREE.Mesh(g, this.skin)); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 2; set.add(this.mesh); this.at = Array.from({ length: MANY }, () => new THREE.Vector3(0, -9, 0)); this.known = new Map(); this.here = false;
  }
  /** The way of friend `n`: out of the grass, up, round and round with the others, and away into the sun. `T`: byeTimes. */
  path(n, T) {
    const key = `${n}-${T.rise.toFixed(2)}`; if (this.known.has(key)) return this.known.get(key); const r = (q) => some(n, 200 + q), from = T.rise + 0.16 * n + 0.3 * r(1), /* out of the grass in the middle, between the two children */ x0 = (n / (MANY - 1) - 0.5) * 2.0 + 0.14 * (r(2) - 0.5), z0 = -2.5 - 0.9 * r(3), a0 = (n / MANY) * TAU + 0.5, R = 1.1 + 0.5 * r(4), H = 2.36 + 0.5 * (r(5) - 0.5), turns = 1.15, keys = [[from, x0, 0.12, z0], [from + 0.9, x0 * 0.92, 0.9 + 0.3 * r(6), z0 - 0.1], [from + 1.8, x0 * 0.7, 1.75 + 0.2 * r(7), -3.1]], go = T.ring + 0.6 + 0.1 * n, end = T.leaves - 0.6 + 0.24 * n;
    for (let i = 0; i <= 8; i += 1) { const a = a0 + (i / 8) * TAU * turns; keys.push([mix(Math.max(go, from + 2.6), end, i / 8), R * Math.sin(a), H + 0.22 * Math.sin(a * 2 + n), -4.5 - 0.5 * Math.cos(a)]); } keys.push([end + 1.5, 0.6 + 0.8 * (r(8) - 0.5), 2.6 + 0.3 * r(9), -5.4], [end + 3.1, 0.9 + 1.0 * (r(10) - 0.5), 3.0 + 0.5 * r(11), -9.4]); const v = { keys, from, end: end + 3.1 }; this.known.set(key, v); return v;
  }
  show(T, t, clock, touch) {
    this.here = Boolean(T) && t > T.rise; this.mesh.visible = this.here; if (!this.here) return; for (let n = 0; n < MANY; n += 1) {
      const { keys, from, end } = this.path(n, T), p = way(t, keys), q = way(t + 0.12, keys), v = [0, 1, 2].map((c) => (q[c] - p[c]) / 0.12), on = smooth(clamp01((t - from) / 0.5)) * (1 - smooth(clamp01((t - end + 0.9) / 0.9))), c = clock * (0.9 + 0.2 * some(n, 220)) + n * 2.1; p[0] += 0.05 * Math.sin(c * 1.9); p[1] += 0.06 * Math.sin(c * 2.7 + 1); const head = Math.atan2(v[0], Math.max(0.6, Math.abs(v[2]))) * 0.5; let pitch = -0.35, roll = -v[0] * 0.28; touch?.of(`friend${n}`, (k, s) => { const u = clamp01(s / 1.15), a = TAU * smooth(u); p[0] += 0.24 * Math.sin(a); p[1] += 0.24 * (1 - Math.cos(a)); roll -= a * (k ? -1 : 1); }); this.at[n].set(...p);
      M.compose(V.set(...p), Q.setFromEuler(E.set(pitch, head, roll, 'YXZ')), ONE.setScalar(Math.max(0.0001, 2.15 * on))); for (let r = 0; r < 4; r += 1) this.rows[r].setXYZW(n, ...M.elements.slice(r * 4, r * 4 + 4)); this.own.setXYZW(n, 0.22 + 0.72 * Math.sin(clock * (15 + 4 * some(n, 221)) + n), on, 0, 0);
    } this.own.needsUpdate = true; this.rows.forEach((r) => { r.needsUpdate = true; });
  }
  remove() { this.g.dispose(); this.skin.dispose(); this.mesh.removeFromParent(); }
}

/**
 * The gold feather that Titli Rani leaves: her present. A quill, two vanes of fine barbs with a few gaps in them, soft down at its foot; it bows, and a light
 * goes along it. `show`: `p` the foot of the quill, `to` which way its tip points, `long` in metres, `much` 0 to 1.
 */
export class Plume {
  constructor(set) {
    const g = net(26, 10, (i, j) => { const x = j * 2 - 1, k = clamp01((i - 0.13) / 0.87), w = i < 0.13 ? 0.004 + 0.012 * smooth((i - 0.07) / 0.06) : 0.155 * Math.sin(Math.PI * (0.1 + 0.87 * k ** 0.8)) ** 0.62 * (x < 0 ? 0.82 : 1.08), bow = 0.16 * i * i; return [x * w + 0.07 * Math.sin(i * 2.6) - 0.02, i - Math.abs(x) * w * 0.3 * (1 - k), 0.05 * x * x * k - bow + 0.02 * Math.sin(i * 5 + x * 2)]; });
    this.skin = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, fog: false, toneMapped: false, uniforms: { clock: { value: 0 }, much: { value: 0 }, bright: { value: 0 } }, vertexShader: 'varying vec2 vAt; varying vec3 vN; void main() { vAt = uv; vN = normalize(mat3(modelViewMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `precision highp float; varying vec2 vAt; varying vec3 vN; uniform float clock; uniform float much; uniform float bright; float d1(float v) { return fract(sin(v * 127.1) * 43758.5453); }
void main() { float x = vAt.x * 2.0 - 1.0, a = abs(x), v = vAt.y, up = v - 0.17 * a, side = step(0.0, x), row = up * 58.0, n = floor(row), f = abs(fract(row) - 0.5) * 2.0, own = d1(n + 40.0 * side), quill = smoothstep(0.075, 0.035, a * (0.35 + 0.65 * smoothstep(0.1, 0.2, v)) + 0.02 * v), vane = smoothstep(0.1, 0.16, v);
  // The barbs end each at its own length; here and there the vane has parted.
  float edge = 1.0 - smoothstep(0.86 + 0.13 * own, 0.9 + 0.13 * own, a), gap = smoothstep(0.42, 0.6, a) * smoothstep(0.35, 0.12, abs(up * 58.0 - (side > 0.5 ? 21.0 : 33.0)) * 0.5), down = smoothstep(0.34, 0.16, v), fluff = mix(1.0, smoothstep(0.75, 0.25, f) * (0.55 + 0.45 * own), down); float al = max(quill, vane * edge * (1.0 - gap) * fluff);
  float lit = 0.72 + 0.28 * abs(normalize(vN).z), line = mix(0.8, 1.06, smoothstep(1.0, 0.35, f)); vec3 deep = vec3(0.5, 0.17, 0.004), gold = vec3(1.0, 0.47, 0.012), pale = vec3(1.0, 0.7, 0.12); vec3 c = mix(deep, gold, smoothstep(0.02, 0.4, a)); c = mix(c, pale, smoothstep(0.42, 1.0, a) * 0.75 + 0.2 * smoothstep(0.6, 1.0, v)); c = mix(c, deep, 0.75 * smoothstep(0.74, 0.97, a)); c *= line * lit; c = mix(c, vec3(1.0, 0.88, 0.5), quill * 0.9);
  float wave = fract(clock * 0.34) * 1.7 - 0.3, run = exp(-pow((v + 0.18 * x - wave) / 0.09, 2.0)); c += vec3(1.0, 0.86, 0.5) * run * (0.35 + 0.3 * bright); c *= 1.0 + 0.1 * bright; gl_FragColor = vec4(min(c, vec3(1.0)), al * much); if (gl_FragColor.a < 0.02) discard;
  #include <colorspace_fragment>
}` });
    this.mesh = quiet(new THREE.Mesh(g, this.skin)); this.mesh.renderOrder = 7; this.mesh.visible = false; this.mesh.frustumCulled = false; set.add(this.mesh); this.up = new THREE.Vector3(); this.out = new THREE.Vector3(); this.side = new THREE.Vector3();
  }
  /** `eye`: where we are, so that it lies open to us; `turn`: how far it is turned round its quill. */
  show(p, to, long, much, clock, eye, turn = 0, bright = 0) {
    this.mesh.visible = much > 0.01; if (!this.mesh.visible) return; const { up, out, side } = this; up.set(...to).normalize(); out.set(eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]); out.addScaledVector(up, -out.dot(up)).normalize().applyAxisAngle(up, turn); side.crossVectors(up, out); M.makeBasis(side, up, out); this.mesh.position.set(...p); this.mesh.quaternion.setFromRotationMatrix(M); this.mesh.scale.setScalar(long); this.skin.uniforms.clock.value = clock; this.skin.uniforms.much.value = much; this.skin.uniforms.bright.value = bright;
  }
  /** A place on it, `k` along the quill. */
  at(k, out) { return out.copy(this.up).multiplyScalar(k * this.mesh.scale.x).add(this.mesh.position); }
}
