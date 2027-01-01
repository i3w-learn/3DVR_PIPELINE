/**
 * The living face of Bandar Mama: moist amber eyes in which the lamps stand, lids that close over them, short lashes,
 * brows of small hairs, and a mouth of lips, small round teeth and a tongue, that sings the words.
 *
 * Lids and lips are his own skin, bent: at their root they lie on its surface (the table that
 * tools/build/amrai-bandar.js wrote) and are lit as it is, at their edge they are as thick as a lid is. All of it is
 * written anew for every picture out of a few numbers (`show`), so a face at any second is always the same.
 *
 * A LAUGH shuts his eyes to two high arcs (`happy` 1), never half: half-shut lids look sly.
 */
import { clamp01, mix, smooth, some } from './munder-stuff.js';

const quiet = (mesh, takes = false) => { mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = takes; return mesh; };
const strip = (rows, cols, first = 0, flip = false) => { const list = []; for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = first + i * (cols + 1) + j, b = a + cols + 1; list.push(...(flip ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); } return list; };
const live = (count, index, extra) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(index); for (const [k, v, n] of extra) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); return g; };
const P = new THREE.Vector3(), Q = new THREE.Vector3(), N = new THREE.Vector3();

/** The edges of the mouth, the same in his skin's shader as below: `slot` = half width, height, bend, how high over it; `slot2` = how low under it, how crooked, how far its lower lip is drawn up. */
export const SLOT = `float mouthTop(float u) { return slot.y + slot2.y * u + slot.z * u * u - slot.z * 0.35 + slot.w * sqrt(max(0.0, 1.0 - u * u)) * (1.0 - 0.14 * exp(-(u / 0.17) * (u / 0.17))); }
float mouthFoot(float u) { return slot.y + slot2.y * u + slot2.z * (1.0 - u * u) + slot.z * u * u - slot.z * 0.35 - slot2.x * sqrt(max(0.0, 1.0 - pow(abs(u), 2.4))); }`;
/** The front of his face, out of the file. */
class Front {
  constructor(head, lists) { const { N, box, deep } = head.front; Object.assign(this, { N, box, deep, z: lists.rise, n: lists.lean, face: head.face }); }
  spot(x, y) { const { N, box } = this, u = clamp01((x - box[0]) / (box[2] - box[0])) * (N - 1), v = clamp01((y - box[1]) / (box[3] - box[1])) * (N - 1), i = Math.min(N - 2, Math.floor(u)), j = Math.min(N - 2, Math.floor(v)); this.p = u - i; this.q = v - j; return j * N + i; }
  rise(x, y) { const k = this.spot(x, y), { p, q, N, z, deep } = this; return (((z[k] * (1 - p) + z[k + 1] * p) * (1 - q) + (z[k + N] * (1 - p) + z[k + N + 1] * p) * q) / 32767) * deep; }
  lean(x, y, out) { const k = this.spot(x, y), { p, q, N, n } = this, at = (c) => ((n[k * 2 + c] * (1 - p) + n[k * 2 + 2 + c] * p) * (1 - q) + (n[(k + N) * 2 + c] * (1 - p) + n[(k + N) * 2 + 2 + c] * p) * q) / 127, a = at(0), b = at(1); return out.set(a, b, Math.sqrt(Math.max(0.0025, 1 - a * a - b * b))).normalize(); }
}

/** His eyes. */
function eyeStuff(u) {
  return new THREE.ShaderMaterial({
    uniforms: u, fog: false, toneMapped: false,
    vertexShader: `attribute vec4 at; varying vec4 vAt; varying vec3 vN; varying vec3 vV; varying vec3 vE; uniform float turn;
void main() { vAt = at; vec4 m = modelViewMatrix * vec4(position, 1.0); vE = -m.xyz; vN = normalMatrix * normal; vec3 v = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - position; float c = cos(turn), s = sin(turn) * at.w; vV = vec3(v.x * c - v.z * s, v.y, v.x * s + v.z * c); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `precision highp float; varying vec4 vAt; varying vec3 vN; varying vec3 vV; varying vec3 vE; uniform vec2 look; uniform float wide; uniform vec3 lit; uniform vec4 lid; uniform vec4 eye; uniform vec3 dye; uniform float damp; uniform float wake;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  // p: metres across (to the child's right) and up from the middle of the ball. The iris lies a little below the clear front of the eye.
  float s = vAt.w, W = eye.x; vec2 p = vAt.xy, mid = vec2(1.20 * sin(look.x * 0.23 - s * 0.215), look.y * 0.22 - 0.02) * W; float R = W * eye.z; vec2 in0 = p - clamp(vV.xy / max(0.2, vV.z), -0.8, 0.8) * W * 0.13 * smoothstep(1.15, 0.7, length(p - mid) / R), q = in0 - mid; q.x /= 1.0 - 0.10 * abs(look.x); float r = length(q) / R, a = atan(q.y, q.x);
  float us = p.x * s / W, out0 = length(p / vec2(W, eye.y * 1.1)); vec3 n = normalize(vN), v = normalize(vE); float side = 0.5 + 0.5 * dot(n, normalize(vec3(-0.6, 0.35, 0.72)));
  vec3 white = mix(vec3(0.34, 0.235, 0.15), vec3(0.17, 0.095, 0.06), smoothstep(0.60, 1.12, out0) * 0.85) * mix(0.56, 1.04, side); white = mix(white, vec3(0.30, 0.15, 0.11), 0.75 * smoothstep(0.17, 0.05, length((p - vec2(-s * W * 0.93, -0.006)) / vec2(W, W * 0.8))));
  // Fine rays, a dark ring outside, and the light that has gone through the front of the eye and falls on the far side of the iris.
  float ray = 0.55 * n2(vec2(a * 14.0, r * 2.2)) + 0.45 * n2(vec2(a * 34.0, r * 3.0 + 7.0)), ring = smoothstep(0.78, 1.0, r); vec3 iris = dye * (0.55 + 0.75 * ray); iris = mix(iris, dye * vec3(1.9, 1.5, 1.1) * (0.6 + 0.6 * ray), 0.45 * smoothstep(0.75, 0.5, r));
  float far = dot(q / R, normalize(vec2(0.55, -0.83))); iris += dye * vec3(3.6, 3.1, 2.2) * smoothstep(0.15, 0.85, far) * smoothstep(0.42, 0.62, r) * smoothstep(0.99, 0.72, r) * (0.6 + 0.6 * ray); iris *= mix(1.0, 0.22, ring);
  float hole = 0.40 + 0.05 * (1.0 - wide); vec3 c = mix(vec3(0.0055, 0.0035, 0.003), iris, smoothstep(hole - 0.05, hole + 0.06, r)); c = mix(c, white, smoothstep(0.95, 1.07, r));
  // The upper lid throws its soft shade; the ball turns away at its sides.
  float line = lid.x + lid.y * pow(max(0.0, 1.0 - us * us), 0.6), low = lid.w - lid.z * pow(max(0.0, 1.0 - pow(abs(us), 2.3)), 0.6); c *= mix(vec3(0.34, 0.25, 0.21), vec3(1.0), smoothstep(0.0, W * 0.3, line - p.y)); c *= 0.66 + 0.34 * smoothstep(0.1, 0.8, dot(n, v)); c *= lit;
  // The lamps in the eye: a large warm one high on the left, a small one low on the other side.
  vec2 g = (p - mid * 0.72 - vec2(-0.30, 0.34) * R) / R; float big0 = smoothstep(0.235, 0.165, length(g * vec2(1.0, 0.92))); c = mix(c, lit * vec3(1.0, 0.955, 0.86), 0.97 * big0); vec2 g2 = (p - mid * 0.72 - vec2(0.34, -0.34) * R) / R; c += lit * vec3(1.0, 0.72, 0.42) * 0.40 * smoothstep(0.17, 0.06, length(g2 * vec2(1.0, 1.3))); vec2 g3 = (p - mid * 0.72 - vec2(0.10, 0.52) * R) / R; c += lit * vec3(1.0, 0.85, 0.62) * 0.35 * smoothstep(0.09, 0.03, length(g3));
  float clear = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0); c += lit * vec3(0.9, 0.8, 0.66) * (0.32 * clear + 0.025 * smoothstep(-0.2, 1.0, p.y / W));
  // It is wet where it lies on the lower lid; more so before he weeps.
  float edge = (p.y - low) / W, wet0 = (edge - 0.045 - 0.05 * damp) / (0.022 + 0.03 * damp); c += lit * vec3(1.0, 0.93, 0.84) * (0.4 + 0.6 * damp) * exp(-wet0 * wet0) * (0.35 + 0.65 * n2(vec2(p.x / W * 5.0, 1.0)));
  { float g0 = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(mix(vec3(g0), c, 0.36), c, wake); } gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
}

const SOFTPINK = [0.38, 0.175, 0.125], LIPS = [0.36, 0.135, 0.105];

export class Mukh {
  /**
   * `root`: a place in the measure of the whole body; `head`, `lists`: the file; `u`: his numbers; `stuff`: his skin.
   * `look`: { lash: how long, under: lashes below too, brow: how thick, brown: its colour, dye: the iris, iris: its size, fine: how many corners, lip, pink }
   */
  constructor(root, head, lists, u, stuff, { lash = 0.0030, under = 0, brow = 1.5, brown = '#5c4029', dye = [0.44, 0.185, 0.032], iris = 1.0, fine = 1.0, lip = LIPS, pink = SOFTPINK, teeth = 1 } = {}) {
    const shape = new Front(head, lists), E = shape.face.eye; this.stuff = stuff; Object.assign(this, { shape, u, E, M0: shape.face.mouth, lash, under, brow, q: E.w / 0.051, m: shape.face.mouth.w / 0.071, teeth0: teeth }); const [RX, RY, RZ] = E.ball; Object.assign(this, { RX, RY, RZ, CT: Math.cos(E.turn), ST: Math.sin(E.turn) }); this.Z = shape.rise(E.x, E.y) + 0.0118 * this.q - RZ;
    this.eyeU = { look: { value: new THREE.Vector2() }, wide: { value: 0 }, lit: { value: new THREE.Color(1, 1, 1) }, lid: { value: new THREE.Vector4() }, eye: { value: new THREE.Vector4(E.w, E.up, iris, 0) }, dye: { value: new THREE.Vector3(...dye) }, turn: { value: E.turn }, damp: { value: 0 }, wake: u.wake };
    this.LR = Math.round(4 + 3 * fine); this.LC = Math.round(18 * fine); this.LN = (this.LR + 2) * (this.LC + 1); this.LIP = { rows: 5, cols: Math.round(22 * fine) }; const { LR, LC, LN, LIP } = this;
    this.eyes = quiet(new THREE.Mesh(this.eyeShape(fine), eyeStuff(this.eyeU)));
    // Lids (four) and lips (two), all of the skin's stuff.
    const index = [], own = []; for (let k = 0; k < 4; k += 1) { index.push(...strip(LR + 1, LC, k * LN, (k % 2 === 1) === (k > 1))); for (let r = 0; r <= LR + 1; r += 1) for (let c = 0; c <= LC; c += 1) own.push(...pink, r > LR ? 1.46 : r === LR ? 1.17 : 1); }
    this.lipFrom = 4 * LN; const kinds = [1, 1.2, 1.32, 1.38, 1.44, 1.46]; for (let k = 0; k < 2; k += 1) { const first = this.lipFrom + k * (LIP.rows + 1) * (LIP.cols + 1); index.push(...strip(LIP.rows, LIP.cols, first, k === 1)); for (let r = 0; r <= LIP.rows; r += 1) for (let c = 0; c <= LIP.cols; c += 1) { const e = 1 - 0.55 * Math.abs((c / LIP.cols) * 2 - 1) ** 5; own.push(...(r > 3 ? [0.32, 0.075, 0.05] : lip), 1 + (kinds[r] - 1) * (r < 4 ? e : 1)); } }
    this.soft = quiet(new THREE.Mesh(live(this.lipFrom + 2 * (LIP.rows + 1) * (LIP.cols + 1), index, [['own', own, 4]]), stuff), true);
    // Fine dark things: brow hairs, the dark line at the root of the lashes, and the lashes.
    const di = [], dc = []; let n = 0; const tone = new THREE.Color(), hair = (many, paint, dark) => { for (let i = 0; i < many; i += 1) { di.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4); tone.set(paint).multiplyScalar(dark * (0.75 + 0.5 * some(i, 501))); for (let v = 0; v < 5; v += 1) dc.push(tone.r, tone.g, tone.b); n += 5; } };
    this.BROW = brow ? Math.round(46 * fine) : 0; for (let k = 0; k < 2; k += 1) hair(this.BROW, brown, 1); this.lineFrom = n; for (let k = 0; k < 2; k += 1) { di.push(...strip(2, LC, n)); for (let q = 0; q < 3 * (LC + 1); q += 1) dc.push(0.03, 0.014, 0.009); n += 3 * (LC + 1); }
    this.lashFrom = n; this.LASH = lash ? Math.round(17 * fine) : 0; this.UNDER = under ? 9 : 0; hair(2 * (this.LASH + this.UNDER), '#1a0d07', 1);
    this.fine = quiet(new THREE.Mesh(live(n, di, [['color', dc, 3]]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }))); this.fine.material.envMapIntensity = 0.6;
    const mi = [], mc = [], V = 8, C = 18; mi.push(...strip(V, C, 0)); for (let v = 0; v <= V; v += 1) for (let c = 0; c <= C; c += 1) { const k = Math.sin((v / V) * Math.PI) * (1 - ((c / C) * 2 - 1) ** 4); mc.push(mix(0.3, 0.03, k), mix(0.05, 0.004, k), mix(0.036, 0.004, k)); }
    this.teethFrom = (V + 1) * (C + 1); const T = 24; mi.push(...strip(2, T, this.teethFrom)); for (let r = 0; r <= 2; r += 1) for (let c = 0; c <= T; c += 1) { const gap = c % 4 === 0 ? 0.5 : 0.94, g = gap * mix(0.5, 1, r / 2); mc.push(0.84 * g, 0.77 * g, 0.64 * g); }
    this.tongueFrom = this.teethFrom + 3 * (T + 1); mi.push(...strip(5, 10, this.tongueFrom)); for (let r = 0; r <= 5; r += 1) for (let c = 0; c <= 10; c += 1) { const k = 1 - 0.3 * Math.exp(-((((c / 10) * 2 - 1) / 0.13) ** 2)); mc.push(0.55 * k, 0.15 * k, 0.11 * k); }
    this.in = quiet(new THREE.Mesh(live(this.tongueFrom + 66, mi, [['color', mc, 3]]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }))); this.sizes = { V, C, T }; this.in.material.envMapIntensity = 0.45;
    for (const m of [this.fine.material, this.in.material]) { m.onBeforeCompile = (s) => { s.uniforms.wake = u.wake; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float wake;').replace('#include <dithering_fragment>', '{ float g0 = dot(gl_FragColor.rgb, vec3(0.3, 0.55, 0.15)); gl_FragColor.rgb = mix(mix(vec3(g0 * 0.80, g0 * 0.83, g0 * 0.88), gl_FragColor.rgb, 0.36), gl_FragColor.rgb, wake); }\n#include <dithering_fragment>'); }; m.customProgramCacheKey = () => 'munder-mukh-fine'; }
    root.add(this.eyes, this.soft, this.fine, this.in);
  }

  /* ---- the eye's ball ---- */
  /** From the ball's own place (l across to the outside, h up, d out) to the body's. `s`: which side. */
  place(s, l, h, d, out) { const { E, CT, ST, Z } = this; return out.set(s * (E.x + l * CT + d * ST - 0.002), E.y + h, Z + d * CT - l * ST); }
  /** Push a place out to where it lies `t` over the ball. */
  over(s, p, t) { const { E, CT, ST, Z, RX, RY, RZ } = this, x = s * p.x - E.x + 0.002, z = p.z - Z, h = p.y - E.y, l = x * CT - z * ST, d = x * ST + z * CT, q = Math.sqrt((l / (RX + t)) ** 2 + (h / (RY + t)) ** 2 + (d / (RZ + t)) ** 2); if (q < 1 && d > 0) this.place(s, l / q, h / q, d / q, p); return p; }
  bulge(l, h) { return this.RZ * Math.sqrt(Math.max(0, 1 - (l / this.RX) ** 2 - (h / this.RY) ** 2)); }
  eyeShape(fine) {
    const { E, RX, RY, RZ, CT, ST } = this, at = [], own = [], normal = [], index = [], rows = Math.round(12 * fine), cols = Math.round(16 * fine);
    for (const s of [-1, 1]) { const first = at.length / 3; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { const a = (j / cols) * 2 - 1, l = a * E.w * 1.09, h = ((i / rows) * 2 - 1) * E.up * 1.24 * Math.sqrt(Math.max(0.03, 1 - a * a)), d = this.bulge(l, h); this.place(s, l, h, d, P); at.push(P.x, P.y, P.z); own.push(s * l, h, d, s); const n = P.set(l / RX ** 2, h / RY ** 2, d / RZ ** 2).normalize(); normal.push(s * (n.x * CT + n.z * ST), n.y, n.z * CT - n.x * ST); } index.push(...strip(rows, cols, first, s > 0)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(own, 4)); g.setIndex(index); return g;
  }

  /**
   *   look [x, y] -1 to 1 · lids [left, right] 0 open to 1 shut · wide 0 to 1 · joy 0 to 1 (cheeks and lower lids come up)
   *   brow [left, right] up or down, -1 to 1 · knit -1 (sad: the inner ends up) to 1 (cross) · damp 0 to 1 (tears stand in the eyes)
   *   happy 0 to 1: how shut lids meet: 0 in a sleeper's low bow, 1 in the high arc of one who laughs
   *   mouth { open, wide, up, round }: 0 to 1; `up` below 0 is a mouth drawn down; { pout }: the lower lip pushed out; { quiver } -1 to 1: it trembles; { skew } -1 to 1: crooked
   */
  show(mood) {
    const { look = [0, 0], lids = [0, 0], wide = 0, joy = 0, brow = [0, 0], knit = 0, damp = 0, happy = 0, mouth = {} } = mood, { E } = this, now = [...lids, wide, joy, ...brow, knit, mouth.open ?? 0, mouth.wide ?? 0, mouth.up ?? 0.5, mouth.round ?? 0, happy, mouth.pout ?? 0, mouth.quiver ?? 0, mouth.skew ?? 0, mouth.out ?? 0], was = this.was; this.out = clamp01(mouth.out ?? 0);
    this.eyeU.look.value.set(...look.map((v) => Math.max(-1, Math.min(1, v)))); this.eyeU.wide.value = wide; this.eyeU.damp.value = damp; if (was && now.every((v, i) => Math.abs(v - was[i]) < 0.0015)) return; this.was = now;
    this.u.joy.value = joy; const up = this.u.slot.value, low = this.u.slot2.value, M = this.mouth(mouth); up.set(M.w, M.y, M.bend, M.high); this.u.jaw.value = M.jaw; low.set(M.low, M.skew, 0.003 * M.pout * this.m + M.quiver, 0); const shut = (lids[0] + lids[1]) / 2; this.eyes.visible = shut < 0.995;
    this.eyeU.lid.value.set(0.001, mix(E.up + 0.004 * wide, mix(-E.low * 0.55, E.up * 0.34, happy), shut), mix(E.low - 0.0085 * joy, mix(E.low * 0.5, -E.up * 0.34, happy), shut), 0);
    this.lidsOf(lids, wide, joy, happy); this.lipsOf(M); this.browsOf(brow, knit, wide); this.inside(M);
    const s = this.soft.geometry; s.getAttribute('position').needsUpdate = true; s.computeVertexNormals(); this.rooted(s); this.fine.geometry.getAttribute('position').needsUpdate = true; this.fine.geometry.computeVertexNormals();
  }

  lidsOf(lids, wide, joy, happy = 0) {
    const { E, LR, LC, LN, CT, q: big, shape } = this, at = this.soft.geometry.getAttribute('position'), line = this.fine.geometry.getAttribute('position'); let f = this.lineFrom, h0 = this.lashFrom;
    [-1, 1].forEach((s, e) => [1, -1].forEach((v, k) => {
      const shut = clamp01(lids[e]), first = (e * 2 + k) * LN, corner = (u) => (0.0012 * u - 0.001 * (u < 0 ? u * u : 0)) * big, meet = mix(-E.low * 0.5, E.up * 0.4, happy), sink = 0.2 * E.low * happy * shut;
      const edge = (u) => { const a = Math.min(1, Math.abs(u)), arc = v > 0 ? Math.max(0, 1 - a ** 2.2) ** 0.58 : Math.max(0, 1 - a ** 2.3) ** 0.6, m = v > 0 ? mix(E.up + (0.005 * wide - 0.002 * joy) * big, meet, shut) : mix(-E.low + (-0.0015 * wide + 0.0088 * joy) * big, meet - 0.0004, shut); return corner(u) - sink + (m + sink) * arc + (v > 0 ? 0.0012 * u * arc * big : 0); };
      const rim = (u) => (v > 0 ? E.up * 1.36 : -E.low * 1.46) * Math.sqrt(Math.max(0, 1 - (u / 1.17) ** 2));
      for (let r = 0; r <= LR + 1; r += 1) for (let c = 0; c <= LC; c += 1) {
        const u = ((c / LC) * 2 - 1) * 1.13, k0 = Math.min(1, r / LR), ed = edge(u), h = mix(rim(u), ed, k0), wd = E.w * u, inner = r > LR;
        this.place(s, wd, h, this.bulge(wd, h) + (inner ? 0.0002 : 0.0034 * big), P); const X = s * (E.x + wd * CT * 0.985), Y = E.y + h, ends = 1 - smooth((Math.abs(u) - 0.9) / 0.17), a = smooth(Math.min(1, k0 * 1.2)) * ends; Q.set(X, Y, shape.rise(X, Y) + 0.0004);
        P.lerpVectors(Q, P, inner ? ends : a); if (inner) P.y -= v * 0.0008 * ends; else {
          // The fold over the lid; and nowhere does the ball come through.
          P.z -= (v > 0 ? 0.003 : 0.0014 + 0.0022 * joy) * big * Math.exp(-(((k0 - (v > 0 ? 0.42 : 0.5)) / 0.12) ** 2)) * (1 - 0.75 * shut * (v > 0 ? 1 : 0)) * ends; if (r > 0) this.over(s, P, 0.0031 * big * Math.min(1, r / 2));
        }
        at.setXYZ(first + r * (LC + 1) + c, P.x, P.y, P.z);
      }
      if (v > 0) for (let r = 0; r < 3; r += 1) for (let c = 0; c <= LC; c += 1) { const u = ((c / LC) * 2 - 1) * 1.0, w = 0.0036 * big * (1 + 1.5 * happy * shut) * (1 - 0.8 * u ** 4) * (1 + 0.35 * u) * smooth((u + 1.02) / 0.4), h = edge(u) + w * (r / 2 - 0.42), wd = E.w * u; this.place(s, wd, h, this.bulge(wd, h) + (r === 1 ? 0.0044 : 0.0036) * big, P); line.setXYZ(f, P.x, P.y, P.z); f += 1; }
      // The lashes: from the edge out and round, longer to the outside. On shut lids they lie down on the cheek.
      const many = v > 0 ? this.LASH : this.UNDER, long = v > 0 ? this.lash : this.lash * 0.42; for (let i = 0; i < many; i += 1) {
        const u = mix(-0.8, 0.98, (i + 0.35 * some(i, 7)) / Math.max(1, many - 1)), root = edge(u) + (v > 0 ? -0.0006 : 0.0004), wd = E.w * u, l = long * (0.62 + 0.42 * smooth((u + 0.7) / 1.5)) * (0.86 + 0.28 * some(i + 40 * k, 8)), rise = v > 0 ? mix(1, mix(-0.42, 0.3, happy), shut) : -0.9, side = 0.55 * u + 0.16 + 0.18 * (some(i, 9) - 0.5), half = 0.00085 * big * (v > 0 ? 1 : 0.7);
        for (let p = 0; p < 3; p += 1) { const t = p / 2, d = this.bulge(wd, root) + 0.0032 * big + l * (0.85 * t - 0.25 * t * t), h = root + l * rise * (0.12 * t + 0.72 * t * t), w = wd + l * side * t; if (p < 2) for (const o of [-1, 1]) { this.place(s, w + o * half * (1 - 0.35 * t), h, d, P); line.setXYZ(h0, P.x, P.y, P.z); h0 += 1; } else { this.place(s, w, h, d, P); line.setXYZ(h0, P.x, P.y, P.z); h0 += 1; } }
      }
    }));
  }

  /** At its root a lid is lit as the face is there; so is the skin round the lips. */
  rooted(g) {
    const { LR, LC, LN, LIP, shape } = this, at = g.getAttribute('position'), n = g.getAttribute('normal'); const soften = (i, k) => { if (k <= 0) return; shape.lean(at.getX(i), at.getY(i), N); const z = n.getZ(i) < 0 ? -1 : 1; Q.set(n.getX(i) * z, n.getY(i) * z, n.getZ(i) * z).lerp(N, k).normalize(); n.setXYZ(i, Q.x, Q.y, Q.z); };
    for (let k = 0; k < 4; k += 1) for (let r = 0; r <= LR; r += 1) for (let c = 0; c <= LC; c += 1) soften(k * LN + r * (LC + 1) + c, 1 - smooth((r - 0.4) / 2.4));
    for (let k = 0; k < 2; k += 1) for (let r = 0; r < LIP.rows; r += 1) for (let c = 0; c <= LIP.cols; c += 1) soften(this.lipFrom + k * (LIP.rows + 1) * (LIP.cols + 1) + r * (LIP.cols + 1) + c, r === 0 ? 1 : r === 1 ? 0.35 : 0);
  }

  /** The mouth's few numbers out of how it is told to be. */
  mouth({ open = 0, wide = 0, up = 0.5, round = 0, pout = 0, quiver = 0, skew = 0 }) { const o = clamp01(open), { m, M0 } = this; return { w: M0.w * (1 + 0.24 * wide - 0.42 * round + 0.05 * Math.max(0, up)), y: M0.y + 0.004 * o * m, bend: 0.031 * up * m, high: (0.007 * o + 0.007 * round * o) * m, low: 0.030 * o * (1 - 0.1 * round) * m, jaw: o * (1 - 0.25 * round), o, up, pout, quiver: 0.0042 * quiver * m, skew: 0.012 * skew * m }; }
  lipsOf(M) {
    const { shape, m } = this, at = this.soft.geometry.getAttribute('position'), { rows, cols } = this.LIP;
    for (let k = 0; k < 2; k += 1) for (let r = 0; r <= rows; r += 1) for (let c = 0; c <= cols; c += 1) {
      const u = (c / cols) * 2 - 1, a = Math.abs(u), end = Math.sqrt(Math.max(0, 1 - a ** 2.6)), top = M.y + M.skew * u + M.bend * u * u - M.bend * 0.35 + M.high * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.14 * Math.exp(-((u / 0.17) ** 2))), foot = M.y + M.skew * u + (0.003 * M.pout * m + M.quiver * Math.cos(u * 4.5)) * end + M.bend * u * u - M.bend * 0.35 - M.low * Math.sqrt(Math.max(0, 1 - a ** 2.4));
      const y0 = k ? foot : top, fat = ((k ? 0.0052 * end * (1 + 0.75 * M.pout) : 0.0036 * end) * (1 - 0.18 * M.o) + 0.0012) * m, full = k ? 1 + 1.1 * M.pout : 1, dir = k ? -1 : 1;
      // From the skin outside over the full of the lip to its wet inner side.
      const [d, h] = [[1.5, 0.0002], [1.0, 0.0011 * end * m], [0.62, (0.0066 * end * full + 0.0006) * m], [0.22, (0.0074 * end * full + 0.0002) * m], [-0.02, (0.0012 - 0.003 * (1 - end)) * m], [-0.1, -0.0085 * m]][r], X = u * M.w * (r < 2 ? 1 + 0.05 * (2 - r) * a ** 3 : 1), Y = y0 + dir * d * fat; at.setXYZ(this.lipFrom + k * (rows + 1) * (cols + 1) + r * (cols + 1) + c, X, Y, shape.rise(X, Y) + h);
    }
  }
  inside(M) {
    const shown = M.low > 0.002, { shape, m } = this; this.in.visible = shown; if (!shown) return; const at = this.in.geometry.getAttribute('position'), { V, C, T } = this.sizes, edges = (u) => { const a = Math.min(1, Math.abs(u)), b = M.y + M.skew * u + M.bend * u * u - M.bend * 0.35; return [b + M.high * Math.sqrt(1 - a * a), b - M.low * Math.sqrt(Math.max(0, 1 - a ** 2.4))]; }; let i = 0;
    for (let v = 0; v <= V; v += 1) for (let c = 0; c <= C; c += 1) { const u = (c / C) * 2 - 1, [a, b] = edges(u), k = v / V, X = u * M.w * 1.03, Y = mix(a + 0.003, b - 0.003 - 0.021 * M.jaw, k), deep = Math.sin(k * Math.PI) ** 0.6 * (1 - u ** 4); at.setXYZ(i, X * (1 - 0.18 * deep), Y, shape.rise(X, M.y) - (0.0045 + 0.042 * deep * (0.4 + 0.6 * M.o)) * m); i += 1; }
    const show = smooth((M.o - 0.12) / 0.25) * this.teeth0; for (let r = 0; r <= 2; r += 1) for (let c = 0; c <= T; c += 1) { const u = ((c / T) * 2 - 1) * 0.74, [a] = edges(u), high = 0.0088 * m * show * (1 - 0.25 * Math.abs(u)) * (c % 4 === 0 ? 0.9 : 1), X = u * M.w; at.setXYZ(i, X * 0.98, a + 0.002 - high * (r / 2) - 0.001 * r * (1 - show), shape.rise(X, M.y) - (0.0062 + 0.012 * u * u + (c % 4 === 0 ? 0.0014 : c % 4 === 2 ? -0.0006 : 0)) * m); i += 1; }
    for (let r = 0; r <= 5; r += 1) for (let c = 0; c <= 10; c += 1) { const u = (c / 10) * 2 - 1, k = r / 5, [, b] = edges(u * 0.6), X = u * 0.6 * M.w, dome = Math.sqrt(Math.max(0, 1 - u * u)) * Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, k * 1.6)) ** 2)); P.set(X, b - 0.019 * M.jaw + (0.0005 + 0.019 * M.o * dome - 0.0022 * M.o * Math.exp(-((u / 0.15) ** 2)) * dome) * m, shape.rise(X, M.y) - 0.006 * M.jaw - (0.0135 + 0.022 * k) * m);
      // Put out: from inside over the lower lip and down before the chin, broad and round at its end.
      if (this.out > 0.001) { const q = (5 - r) / 5, [, lip] = edges(0), hang = Math.max(0, q - 0.4) / 0.6, wide = 0.56 * M.w * (q > 0.75 ? Math.sqrt(Math.max(0.02, 1 - ((q - 0.75) / 0.262) ** 2)) : 1), x = u * wide, y = lip + 0.0045 * m * Math.sin(Math.PI * Math.min(1, q * 1.4)) - 0.040 * m * hang ** 1.15 * this.out, round = 0.0042 * m * (1 - u * u) - 0.0020 * m * Math.exp(-((u / 0.16) ** 2)); Q.set(x, y + (q < 0.5 ? round : 0), mix(shape.rise(X, M.y) - 0.034 * m, shape.rise(x, Math.min(y, lip)) + 0.0125 * m, smooth(q / 0.45)) + (q >= 0.5 ? round : 0)); P.lerp(Q, smooth(this.out * 1.6)); }
      at.setXYZ(i, P.x, P.y, P.z); i += 1; }
    at.needsUpdate = true; this.in.geometry.computeVertexNormals();
  }

  /** Small hairs in a soft arch, each lying over the next. */
  browsOf(brow, knit, wide) {
    if (!this.BROW) return; const { E, q: big, shape, brow: thick } = this, at = this.fine.geometry.getAttribute('position'); let n = 0;
    [-1, 1].forEach((s, e) => {
      const lift = (0.014 * brow[e] + 0.006 * wide) * big, arch = (t) => [E.x + (-0.034 + 0.071 * t) * big, E.y + E.up + (0.0135 + 0.0135 * (1 - 0.6 * Math.max(0, knit)) * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.06)) + 0.001 * t + (knit < 0 ? -knit * 0.014 * Math.max(0, 1 - t) ** 1.6 : knit * (0.011 * t - 0.03 * Math.max(0, 1 - t) ** 1.4))) * big + lift];
      for (let i = 0; i < this.BROW; i += 1) {
        const t = clamp01((i + 0.8 * (some(i, 11) - 0.5)) / this.BROW), over = (some(i, 12) * 2 - 1) * Math.min(1, 0.5 + t * 2.2) * (1 - 0.62 * t * t), long = (0.0125 + 0.006 * some(i, 13)) * big * (1 - 0.25 * t), [x0, y0] = arch(t), [x1, y1] = arch(t + 0.05), l = Math.hypot(x1 - x0, y1 - y0) || 1, turn = Math.atan2((y1 - y0) / l, (x1 - x0) / l) + mix(0.85, -0.1, Math.min(1, t * 2.3)) - 0.35 * over, c = Math.cos(turn), z = Math.sin(turn), half = 0.00155 * big * thick, ox = x0 - ((y1 - y0) / l) * over * 0.0058 * big * thick, oy = y0 + ((x1 - x0) / l) * over * 0.0058 * big * thick;
        for (let p = 0; p < 3; p += 1) { const k = p / 2, bx = ox + c * long * k + z * long * 0.13 * k * k, by = oy + z * long * k - c * long * 0.13 * k * k, up = (0.0012 + 0.0022 * Math.sin(Math.PI * Math.min(1, k * 0.8 + 0.1)) + 0.0008 * some(i, 14)) * big; for (const o of p < 2 ? [-1, 1] : [0]) { const X = s * (bx - z * half * o), Y = by + c * half * o; at.setXYZ(n, X, Y, shape.rise(X, Y) + up); n += 1; } }
      }
    });
  }

  dispose() { for (const m of [this.eyes, this.soft, this.fine, this.in]) { m.removeFromParent(); m.geometry.dispose(); } }
}
