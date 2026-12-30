/**
 * Humpty's living face, set into the shell of kila-shell.js: brown wet eyes that
 * look where they are told, lids that close over them, lashes, brows of many
 * fine hairs, and a mouth of lips, teeth and tongue that sings the words.
 *
 * Lids and lips are the shell itself, bent: at their root they lie on its
 * surface and are lit as it is, at their edge they are as thick as a lid is.
 * They are written anew for every picture out of a few numbers (`show`), so a
 * face at any second is always the same.
 */
import { clamp01, mix, smooth, some } from './sawan-stuff.js';
import { EYE, MOUTH, lean, rise } from './kila-shell.js';

const quiet = (mesh, takes = false) => { mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = takes; return mesh; };
const strip = (rows, cols, first = 0, flip = false) => { const list = []; for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = first + i * (cols + 1) + j, b = a + cols + 1; list.push(...(flip ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); } return list; };
const live = (count, index, extra) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(index); for (const [k, v, n] of extra) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); return g; };

/* -------------------------------------------------------------- the eyes -- */

const [RX, RY, RZ] = EYE.ball, CT = Math.cos(EYE.turn), ST = Math.sin(EYE.turn);
/** Where the ball stands: its front a hair before the bare egg. */
const EYE_Z = rise(EYE.x, EYE.y) + 0.0118 - RZ;
/** From the ball's own place (l across to the outside, h up, d out) to the egg's. `s`: which side. */
const place = (s, l, h, d, out) => out.set(s * (EYE.x + l * CT + d * ST - 0.002), EYE.y + h, EYE_Z + d * CT - l * ST);
/** Push a place out to where it lies `t` over the ball. */
function over(s, p, t) { const x = s * p.x - EYE.x + 0.002, z = p.z - EYE_Z, h = p.y - EYE.y, l = x * CT - z * ST, d = x * ST + z * CT, q = Math.sqrt((l / (RX + t)) ** 2 + (h / (RY + t)) ** 2 + (d / (RZ + t)) ** 2); if (q < 1 && d > 0) place(s, l / q, h / q, d / q, p); return p; }
const bulge = (l, h) => RZ * Math.sqrt(Math.max(0, 1 - (l / RX) ** 2 - (h / RY) ** 2));

function eyeStuff(u) {
  return new THREE.ShaderMaterial({
    uniforms: u, fog: false, toneMapped: false,
    vertexShader: 'attribute vec4 at; varying vec4 vAt; varying vec3 vN; varying vec3 vE;\nvoid main() { vAt = at; vec4 m = modelViewMatrix * vec4(position, 1.0); vE = -m.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * m; }',
    fragmentShader: `precision highp float; varying vec4 vAt; varying vec3 vN; varying vec3 vE; uniform vec2 look; uniform float wide; uniform vec3 lit; uniform vec4 cut0; uniform vec4 cut1;
const float W0 = ${EYE.w.toFixed(5)}, UP0 = ${(EYE.up * 1.1).toFixed(5)};
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  // p: metres across (to the child's right) and up from the middle of the ball. The ball is turned outwards, so a look straight on lies a little inwards.
  // All eyes of this lesson are of one kind: large, dark brown and warm, one soft big light in each, no veins and no rays.
  float s = vAt.w; vec2 p = vAt.xy; vec2 mid = vec2(-s * 0.008 + look.x * 0.0165, look.y * 0.012 + 0.003), q = p - mid; q.x /= 1.0 - 0.2 * abs(look.x + s * 0.12); float R = 0.0355, r = length(q) / R, a = atan(q.y, q.x);
  float us = p.x * s / W0, out0 = length(p / vec2(W0, UP0)); vec3 white = mix(vec3(0.9, 0.87, 0.82), vec3(0.7, 0.55, 0.45), smoothstep(0.6, 1.2, out0) * 0.7);
  float ray = n2(vec2(a * 9.0, r * 2.0)); vec3 iris = mix(vec3(0.2, 0.078, 0.026), vec3(0.075, 0.026, 0.01), smoothstep(0.45, 0.95, r)) * (0.86 + 0.28 * ray);
  iris += vec3(0.34, 0.15, 0.045) * smoothstep(-0.05, -0.85, q.y / R) * smoothstep(0.4, 0.62, r) * smoothstep(1.02, 0.72, r); iris *= mix(1.0, 0.4, smoothstep(0.86, 1.0, r));
  float hole = 0.47 + 0.05 * (1.0 - wide); vec3 c = mix(vec3(0.006, 0.0035, 0.003), iris, smoothstep(hole - 0.05, hole + 0.07, r)); c = mix(c, white, smoothstep(0.96, 1.05, r));
  // The upper lid throws its soft shade on the ball.
  float lidline = cut0.x + cut0.y * pow(max(0.0, 1.0 - us * us), 0.6), under = smoothstep(0.0, 0.014, lidline - p.y); c *= mix(vec3(0.42, 0.34, 0.3), vec3(1.0), under);
  float round0 = clamp(dot(normalize(vN), normalize(vE)), 0.0, 1.0); c *= 0.62 + 0.38 * smoothstep(0.1, 0.75, round0); c *= lit;
  // One big soft light, and a small one low on the other side.
  float win = smoothstep(0.0112, 0.0086, length((q - vec2(-0.0108, 0.0132)) * vec2(1.0, 0.92))), low = smoothstep(0.0056, 0.002, length(q - vec2(0.0112, -0.0125)));
  c = mix(c, lit * vec3(1.0, 0.985, 0.95), 0.97 * win); c += lit * vec3(1.0, 0.85, 0.62) * 0.3 * low;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
}
function eyeShape() {
  const at = [], own = [], normal = [], index = [], P = new THREE.Vector3(), rows = 14, cols = 18;
  for (const s of [-1, 1]) { const first = at.length / 3; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { const a = (j / cols) * 2 - 1, l = a * EYE.w * 1.09, h = ((i / rows) * 2 - 1) * EYE.up * 1.24 * Math.sqrt(Math.max(0.03, 1 - a * a)), d = bulge(l, h); place(s, l, h, d, P); at.push(P.x, P.y, P.z); own.push(s * l, h, d, s); const n = P.set(l / RX ** 2, h / RY ** 2, d / RZ ** 2).normalize(); normal.push(s * (n.x * CT + n.z * ST), n.y, n.z * CT - n.x * ST); } index.push(...strip(rows, cols, first, s > 0)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(own, 4)); g.setIndex(index); return g;
}

/* ------------------------------------------------------------- the face -- */

const LR = 7, LC = 18, LN = (LR + 2) * (LC + 1), LIP = { rows: 5, cols: 22 }, BROW = 14;
const SOFTPINK = [0.7, 0.33, 0.25], LIPS = [0.62, 0.24, 0.17];
const P = new THREE.Vector3(), Q = new THREE.Vector3(), N = new THREE.Vector3(), D = new THREE.Vector3();

export class Face {
  /** `root`: the egg's own place; `u`: the shell's numbers; `stuff`: what the shell is made of. */
  constructor(root, u, stuff) {
    this.u = u; this.eyeU = { look: { value: new THREE.Vector2() }, wide: { value: 0 }, lit: { value: new THREE.Color(1, 1, 1) }, cut0: { value: new THREE.Vector4() }, cut1: { value: new THREE.Vector4() } };
    this.eyes = quiet(new THREE.Mesh(eyeShape(), eyeStuff(this.eyeU)));
    // Lids (four) and lips (two), all of the shell's stuff.
    const index = [], own = []; for (let k = 0; k < 4; k += 1) { index.push(...strip(LR + 1, LC, k * LN, (k % 2 === 1) === (k > 1))); for (let r = 0; r <= LR + 1; r += 1) for (let c = 0; c <= LC; c += 1) own.push(...SOFTPINK, r > LR ? 1.46 : r === LR ? 1.2 : 1); }
    this.lipFrom = 4 * LN; const kinds = [1, 1.24, 1.4, 1.42, 1.46, 1.46]; for (let k = 0; k < 2; k += 1) { const first = this.lipFrom + k * (LIP.rows + 1) * (LIP.cols + 1); index.push(...strip(LIP.rows, LIP.cols, first, k === 1)); for (let r = 0; r <= LIP.rows; r += 1) for (let c = 0; c <= LIP.cols; c += 1) { const e = 1 - 0.55 * Math.abs((c / LIP.cols) * 2 - 1) ** 5; own.push(...(r > 3 ? [0.42, 0.11, 0.08] : LIPS), 1 + (kinds[r] - 1) * (r < 4 ? e : 1)); } }
    const total = this.lipFrom + 2 * (LIP.rows + 1) * (LIP.cols + 1); this.soft = quiet(new THREE.Mesh(live(total, index, [['own', own, 4]]), stuff), true);
    // Fine dark things: brows, lashes; and the inside of the mouth.
    const di = [], dc = []; let n = 0; const tint = new THREE.Color();
    // Brows: short and soft, one piece each, a little lighter where the hairs begin.
    for (let k = 0; k < 2; k += 1) { di.push(...strip(4, BROW, n)); for (let r = 0; r <= 4; r += 1) for (let c = 0; c <= BROW; c += 1) { tint.set('#6b4022').multiplyScalar((r === 0 || r === 4 ? 1.25 : 0.95) * (0.9 + 0.2 * some(r * 31 + c, 501))); dc.push(tint.r, tint.g, tint.b); } n += 5 * (BROW + 1); }
    this.lineFrom = n; for (let k = 0; k < 2; k += 1) { di.push(...strip(2, LC, n)); for (let q = 0; q < 3 * (LC + 1); q += 1) dc.push(0.035, 0.016, 0.01); n += 3 * (LC + 1); }
    this.fine = quiet(new THREE.Mesh(live(n, di, [['color', dc, 3]]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide })));
    const mi = [], mc = [], V = 8, C = 18; mi.push(...strip(V, C, 0)); for (let v = 0; v <= V; v += 1) for (let c = 0; c <= C; c += 1) { const k = Math.sin((v / V) * Math.PI) * (1 - ((c / C) * 2 - 1) ** 4); mc.push(mix(0.34, 0.035, k), mix(0.055, 0.004, k), mix(0.04, 0.004, k)); }
    this.teethFrom = (V + 1) * (C + 1); const T = 24; mi.push(...strip(2, T, this.teethFrom)); for (let r = 0; r <= 2; r += 1) for (let c = 0; c <= T; c += 1) { const gap = c % 4 === 0 ? 0.52 : 0.94, g = gap * mix(0.5, 1, r / 2); mc.push(0.86 * g, 0.78 * g, 0.64 * g); }
    this.tongueFrom = this.teethFrom + 3 * (T + 1); mi.push(...strip(5, 10, this.tongueFrom)); for (let r = 0; r <= 5; r += 1) for (let c = 0; c <= 10; c += 1) { const k = 1 - 0.3 * Math.exp(-((((c / 10) * 2 - 1) / 0.13) ** 2)); mc.push(0.6 * k, 0.17 * k, 0.13 * k); }
    this.in = quiet(new THREE.Mesh(live(this.tongueFrom + 66, mi, [['color', mc, 3]]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }))); this.sizes = { V, C, T };
    root.add(this.eyes, this.soft, this.fine, this.in);
  }

  /**
   *   look [x, y] -1 to 1 · lids [left, right] 0 open to 1 shut · wide 0 to 1 · joy 0 to 1 (cheeks and lower lids come up)
   *   brow [left, right] up or down, -1 to 1 · knit -1 (sad: the inner ends up) to 1 (cross)
   *   mouth { open, wide, up, round }: 0 to 1; `up` below 0 is a mouth drawn down
   */
  show({ look = [0, 0], lids = [0, 0], wide = 0, joy = 0, brow = [0, 0], knit = 0, mouth = {} }) {
    this.eyeU.look.value.set(...look.map((v) => Math.max(-1, Math.min(1, v)))); this.eyeU.wide.value = wide; this.u.joy.value = joy;
    const up = this.u.slot.value, low = this.u.slot2.value, M = this.mouth(mouth); up.set(M.w, M.y, M.bend, M.high); low.x = M.low; const shut = (lids[0] + lids[1]) / 2;
    this.eyeU.cut0.value.set(0.001, mix(EYE.up + 0.004 * wide, -EYE.low * 0.55, shut), EYE.low * (1 - 0.4 * joy), 0.0005);
    this.lidsOf(lids, wide, joy); this.lipsOf(M); this.browsOf(brow, knit, wide); this.inside(M);
    const s = this.soft.geometry; s.getAttribute('position').needsUpdate = true; s.computeVertexNormals(); this.rooted(s); this.fine.geometry.getAttribute('position').needsUpdate = true; this.fine.geometry.computeVertexNormals();
  }

  lidsOf(lids, wide, joy) {
    const at = this.soft.geometry.getAttribute('position'), line = this.fine.geometry.getAttribute('position'); let f = this.lineFrom;
    [-1, 1].forEach((s, e) => [1, -1].forEach((v, k) => {
      const shut = clamp01(lids[e]), first = (e * 2 + k) * LN, corner = (u) => 0.0012 * u - 0.001 * (u < 0 ? u * u : 0), meet = -EYE.low * 0.5;
      const edge = (u) => { const a = Math.min(1, Math.abs(u)), arc = v > 0 ? Math.max(0, 1 - a ** 2.2) ** 0.58 : Math.max(0, 1 - a ** 2.3) ** 0.6, m = v > 0 ? mix(EYE.up + 0.005 * wide - 0.002 * joy, meet, shut) : mix(-EYE.low - 0.0015 * wide + 0.0085 * joy, meet - 0.0004, shut); return corner(u) + m * arc + (v > 0 ? 0.0012 * u * arc : 0); };
      const rim = (u) => (v > 0 ? EYE.up * 1.36 : -EYE.low * 1.46) * Math.sqrt(Math.max(0, 1 - (u / 1.17) ** 2));
      for (let r = 0; r <= LR + 1; r += 1) for (let c = 0; c <= LC; c += 1) {
        const u = ((c / LC) * 2 - 1) * 1.13, k = Math.min(1, r / LR), ed = edge(u), h = mix(rim(u), ed, k), wd = EYE.w * u, inner = r > LR;
        place(s, wd, h, bulge(wd, h) + (inner ? 0.0002 : 0.0031), P); const X = s * (EYE.x + wd * CT * 0.985), Y = EYE.y + h, ends = 1 - smooth((Math.abs(u) - 0.9) / 0.17), a = smooth(Math.min(1, k * 1.2)) * ends; Q.set(X, Y, rise(X, Y) + 0.0004);
        P.lerpVectors(Q, P, inner ? ends : a); if (inner) P.y -= v * 0.0008 * ends; else {
          // The fold over the lid; and nowhere does the ball come through.
          P.z -= (v > 0 ? 0.0024 : 0.0014 + 0.0016 * joy) * Math.exp(-(((k - (v > 0 ? 0.42 : 0.5)) / 0.12) ** 2)) * (1 - 0.75 * shut * (v > 0 ? 1 : 0)) * ends; if (r > 0) over(s, P, 0.0029 * Math.min(1, r / 2));
        }
        at.setXYZ(first + r * (LC + 1) + c, P.x, P.y, P.z);
      }
      if (v < 0) return;
      // The dark line at the root of the lashes, and the lashes: short, bent up, longer to the outside.
      for (let r = 0; r < 3; r += 1) for (let c = 0; c <= LC; c += 1) { const u = ((c / LC) * 2 - 1) * 1.0, w = 0.0046 * (1 - 0.8 * u ** 4) * (1 + 0.35 * u) * smooth((u + 1.02) / 0.4), h = edge(u) + w * (r / 2 - 0.42), wd = EYE.w * u; place(s, wd, h, bulge(wd, h) + (r === 1 ? 0.0041 : 0.0033), P); line.setXYZ(f, P.x, P.y, P.z); f += 1; }
    }));
  }

  /** At its root a lid is lit as the face is there; so is the skin round the lips. */
  rooted(g) {
    const at = g.getAttribute('position'), n = g.getAttribute('normal'); const soften = (i, k) => { if (k <= 0) return; lean(at.getX(i), at.getY(i), N); const z = n.getZ(i) < 0 ? -1 : 1; Q.set(n.getX(i) * z, n.getY(i) * z, n.getZ(i) * z).lerp(N, k).normalize(); n.setXYZ(i, Q.x, Q.y, Q.z); };
    for (let k = 0; k < 4; k += 1) for (let r = 0; r <= LR; r += 1) for (let c = 0; c <= LC; c += 1) soften(k * LN + r * (LC + 1) + c, 1 - smooth((r - 0.4) / 2.4));
    for (let k = 0; k < 2; k += 1) for (let r = 0; r < LIP.rows; r += 1) for (let c = 0; c <= LIP.cols; c += 1) soften(this.lipFrom + k * (LIP.rows + 1) * (LIP.cols + 1) + r * (LIP.cols + 1) + c, r === 0 ? 1 : r === 1 ? 0.35 : 0);
  }

  /** The mouth's few numbers out of how it is told to be. */
  mouth({ open = 0, wide = 0, up = 0.5, round = 0 }) { const o = clamp01(open); return { w: MOUTH.w * (1 + 0.24 * wide - 0.42 * round + 0.05 * Math.max(0, up)), y: MOUTH.y + 0.004 * o, bend: 0.031 * up, high: 0.007 * o + 0.007 * round * o, low: 0.05 * o * (1 - 0.1 * round), o, up }; }
  lipsOf(M) {
    const at = this.soft.geometry.getAttribute('position'), { rows, cols } = LIP;
    for (let k = 0; k < 2; k += 1) for (let r = 0; r <= rows; r += 1) for (let c = 0; c <= cols; c += 1) {
      const u = ((c / cols) * 2 - 1), a = Math.abs(u), end = Math.sqrt(Math.max(0, 1 - a ** 2.6)), top = M.y + M.bend * u * u - M.bend * 0.35 + M.high * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.14 * Math.exp(-((u / 0.17) ** 2))), foot = M.y + M.bend * u * u - M.bend * 0.35 - M.low * Math.sqrt(Math.max(0, 1 - a ** 2.4));
      const y0 = k ? foot : top, fat = (k ? 0.0085 * end : 0.0058 * end) * (1 - 0.18 * M.o) + 0.0012, dir = k ? -1 : 1;
      // From the skin outside over the full of the lip to its wet inner side.
      const [d, h] = [[1.5, 0.0002], [1.0, 0.0011 * end], [0.62, 0.0046 * end + 0.0006], [0.22, 0.0052 * end + 0.0002], [-0.02, 0.0012 - 0.003 * (1 - end)], [-0.1, -0.0085]][r], X = u * M.w * (r < 2 ? 1 + 0.05 * (2 - r) * a ** 3 : 1), Y = y0 + dir * d * fat; at.setXYZ(this.lipFrom + k * (rows + 1) * (cols + 1) + r * (cols + 1) + c, X, Y, rise(X, Y) + h);
    }
  }
  inside(M) {
    const shown = M.low > 0.0022; this.in.visible = shown; if (!shown) return; const at = this.in.geometry.getAttribute('position'), { V, C, T } = this.sizes, edges = (u) => { const a = Math.min(1, Math.abs(u)), b = M.y + M.bend * u * u - M.bend * 0.35; return [b + M.high * Math.sqrt(1 - a * a), b - M.low * Math.sqrt(Math.max(0, 1 - a ** 2.4))]; }; let i = 0;
    for (let v = 0; v <= V; v += 1) for (let c = 0; c <= C; c += 1) { const u = (c / C) * 2 - 1, [a, b] = edges(u), k = v / V, X = u * M.w * 1.03, Y = mix(a + 0.003, b - 0.003, k), deep = Math.sin(k * Math.PI) ** 0.6 * (1 - u ** 4); at.setXYZ(i, X * (1 - 0.18 * deep), Y, rise(X, M.y) - 0.0045 - 0.042 * deep * (0.4 + 0.6 * M.o)); i += 1; }
    const show = smooth((M.o - 0.12) / 0.25); for (let r = 0; r <= 2; r += 1) for (let c = 0; c <= T; c += 1) { const u = ((c / T) * 2 - 1) * 0.74, [a] = edges(u), high = 0.0088 * show * (1 - 0.25 * Math.abs(u)) * (c % 4 === 0 ? 0.9 : 1), X = u * M.w; at.setXYZ(i, X * 0.98, a + 0.002 - high * (r / 2) - 0.001 * r * (1 - show), rise(X, M.y) - 0.0062 - 0.012 * u * u + (c % 4 === 0 ? -0.0014 : c % 4 === 2 ? 0.0006 : 0)); i += 1; }
    for (let r = 0; r <= 5; r += 1) for (let c = 0; c <= 10; c += 1) { const u = (c / 10) * 2 - 1, k = r / 5, [, b] = edges(u * 0.6), X = u * 0.6 * M.w, dome = Math.sqrt(Math.max(0, 1 - u * u)) * Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, k * 1.6)) ** 2)); at.setXYZ(i, X, b + 0.0005 + 0.019 * M.o * dome - 0.0022 * M.o * Math.exp(-((u / 0.15) ** 2)) * dome, rise(X, M.y) - 0.0135 - 0.022 * k); i += 1; }
    at.needsUpdate = true; this.in.geometry.computeVertexNormals();
  }

  browsOf(brow, knit, wide) {
    const at = this.fine.geometry.getAttribute('position'); let n = 0;
    [-1, 1].forEach((s, e) => {
      const lift = 0.014 * brow[e] + 0.006 * wide; for (let r = 0; r <= 4; r += 1) for (let c = 0; c <= BROW; c += 1) {
        const t = c / BROW, a = (r / 4) * 2 - 1, fat = 0.0062 * Math.min(1, 0.35 + t * 3.4) * Math.sqrt(Math.max(0.02, 1 - t ** 2.6)), x = EYE.x - 0.031 + 0.066 * t, y = EYE.y + EYE.up + 0.019 + lift + 0.011 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) - 0.006 * t + (knit < 0 ? -knit * 0.014 * (1 - t) ** 1.6 : -knit * 0.013 * (1 - t) ** 1.8) + a * fat;
        lean(s * x, y, N); const up = 0.0002 + 0.0034 * (1 - a * a) * Math.min(1, fat / 0.004); at.setXYZ(n, s * x + N.x * up, y + N.y * up, rise(s * x, y) + N.z * up); n += 1;
      }
    });
  }

  dispose() { for (const m of [this.eyes, this.soft, this.fine, this.in]) { m.removeFromParent(); m.geometry.dispose(); } }
}
