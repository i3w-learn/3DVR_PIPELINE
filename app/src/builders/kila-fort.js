/**
 * The fort round the court where Humpty sits: a carved gate with a pointed arch
 * and two studded doors that stand open, towers with small domed pavilions,
 * walls with blind arches and a toothed top, two carved balconies on the side
 * wall, pennants in the wind, marigolds over the gate, the morning sky and,
 * through the gate, the road and the hills.
 *
 * All stone is one mesh (kila-stone.js). It is far enough away to throw no
 * shadow; what is dark in it (the depth of an arch, the space under a cornice) is
 * painted into its corners.
 */
import { as, finished } from './finish-kit.js';
import { rod } from './terrain.js';
import { seen } from './kila-thin.js';
import { arch, band, box, clamp01, lathe, lay, mix, place, quiet, reveal, slab, smooth, some, TAU, teeth, U } from './kila-stone.js';

/** The court's floor, and where the gate stands. */
export const G = 0.1, GATE = { x: 2.25, z: -9.6, turn: -0.1 };
const MARBLE = { cut: 2, tint: '#ffffff' };
/** A paler, warmer sandstone for frames and bands. */
const BUFF = { cut: 2, tint: '#f0c49c' };
const HIGH = 3.9, X0 = -6.6, X1 = 9.4, Z1 = 7.5;
/** From the gate's own numbers to the court's. */
export const atGate = (x, z) => { const c = Math.cos(GATE.turn), s = Math.sin(GATE.turn); return [GATE.x + x * c + z * s, GATE.z - x * s + z * c]; };

/* ------------------------------------------------------------- the gate -- */

function gate() {
  const M = place(GATE.x, G, GATE.z, { ry: GATE.turn }), W = 4.7, H = 6.2, big = arch(0, 3.0, 0, 2.35, 4.15, { n: 13 }), door = arch(0, 2.15, 0, 1.75, 2.95, { n: 16, cusps: 5, deep: 0.075 }), B = -0.8, list = [];
  const put = (...p) => list.push(p.flat().map((o) => ({ ...o, m: o.m ? new THREE.Matrix4().multiplyMatrices(M, o.m) : M })));
  const top = (y0, y1, lo = 0.62) => (_, y) => mix(1, lo, smooth((y - G - y0) / (y1 - y0)));
  // Seven small arches in a row over the great one.
  const small = Array.from({ length: 7 }, (_, i) => arch((i - 3) * 0.56, 0.4, 4.72, 5.12, 5.42, { n: 4 })), front = [[-W / 2, 0], ...big, [W / 2, 0], [W / 2, H], [-W / 2, H]];
  put({ ...slab(front, 0, small.map((s) => [...s].reverse())), cut: 0, ao: (x, y) => mix(0.72, 1, smooth((y - G) / 1.0)) });
  put({ ...reveal(big, 0, -B), ao: (x, y, z) => mix(1, 0.6, smooth((GATE.z - z) / 0.8)), cut: 1 }, small.map((s) => ({ ...reveal([...s, s[0]], 0, 0.12), cut: 1, tint: '#c9b0a4' })), { ...slab([[-2.0, 4.65], [2.0, 4.65], [2.0, 5.5], [-2.0, 5.5]], -0.12), cut: 1, tint: '#8a6a60' });
  // The wall within the arch, and the way through.
  put({ ...slab([[-1.6, 0], ...door, [1.6, 0], [1.6, 4.4], [-1.6, 4.4]], B), cut: 0, own: 0.4, ao: (x, y) => mix(0.86, 0.5, smooth((y - G - 2.2) / 2)) }, { ...reveal(door, B, 1.1), cut: 1, tint: '#a58a80', ao: (x, y, z) => mix(0.8, 0.5, clamp01((GATE.z - 0.8 - z) / 1.1)) });
  // White marble laid in: round the great arch, round the door, a frame, and lines over the small arches.
  const grown = (w, s, t, n = 13) => arch(0, w, 0, s, t, { n }); put({ ...band(grown(3.2, 2.35, 4.27), grown(3.44, 2.35, 4.43), 0.02), ...BUFF }, { ...band(arch(0, 2.34, 0, 1.75, 3.08, { n: 16 }), arch(0, 2.54, 0, 1.75, 3.22, { n: 16 }), B + 0.014), ...BUFF, tint: '#c4aa98' });
  for (const s of [-1, 1]) put({ ...slab([[s * 1.98 - 0.07, 0.3], [s * 1.98 + 0.07, 0.3], [s * 1.98 + 0.07, 4.56], [s * 1.98 - 0.07, 4.56]], 0.012), ...BUFF }); put({ ...slab([[-2.05, 4.44], [2.05, 4.44], [2.05, 4.57], [-2.05, 4.57]], 0.013), ...BUFF }, { ...slab([[-2.05, 5.56], [2.05, 5.56], [2.05, 5.66], [-2.05, 5.66]], 0.013), ...BUFF });
  // A lotus in each corner over the arch.
  for (const s of [-1, 1]) put({ g: lathe([[0.27, 0], [0.26, 0.03], [0.19, 0.045], [0.17, 0.075], [0.1, 0.08], [0.09, 0.11], [0.0005, 0.12]], 24, { ribs: 8, deep: 0.22 }), m: place(s * 1.34, 3.92, 0, { rx: Math.PI / 2 }), cut: 1, tint: '#ffe9df' }, { g: lathe([[0.075, 0.1], [0.06, 0.135], [0.0005, 0.145]], 9), m: place(s * 1.34, 3.92, 0, { rx: Math.PI / 2 }), ...MARBLE });
  // Mouldings and the toothed top.
  const under = (y) => (_, yy, zz, n) => (n.y < -0.5 ? 0.5 : n.y > 0.5 ? 1.12 : mix(0.86, 1.06, clamp01((yy - G - y) / 0.2)));
  for (const [y, h, d, w] of [[5.72, 0.1, 0.16, W + 0.1], [5.82, 0.14, 0.3, W + 0.24], [H - 0.04, 0.12, 0.42, W + 0.36]]) put({ ...box(w, h, d, 0, y + h / 2, d / 2 - 0.05), cut: 1, ao: under(y) }); for (let i = 0; i < 15; i += 1) put({ ...box(0.12, 0.17, 0.2, (i - 7) * 0.325, 6.06, 0.08), cut: 1, ao: under(6) });
  put(teeth([-W / 2 - 0.1, 0.1], [W / 2 + 0.1, 0.1], H + 0.08, { w: 0.4, h: 0.62 })); put({ ...box(W, 0.1, 1.6, 0, H, -0.8), cut: 1 }, { ...box(0.02, H, 1.5, -W / 2, H / 2, -0.75), cut: 0 }, { ...box(0.02, H, 1.5, W / 2, H / 2, -0.75), cut: 0 });
  // Two slim towers, each with a pavilion of six columns under a ribbed dome.
  for (const s of [-1, 1]) {
    const x = s * (W / 2 + 0.34), z = 0.08, on = (o, y = 0) => put({ ...o, m: place(x, y, z, { ry: Math.PI / 8 }) });
    on({ g: lathe([[0.52, 0], [0.52, 0.35], [0.46, 0.42], [0.45, 2.2], [0.5, 2.24], [0.5, 2.36], [0.44, 2.4], [0.43, 4.4], [0.49, 4.44], [0.49, 4.56], [0.42, 4.6], [0.41, 6.3], [0.62, 6.52], [0.64, 6.6], [0.0005, 6.6]], 8), cut: 1, ao: (a, y) => mix(0.72, 1.05, smooth((y - G) / 1.2)) * (y - G > 6.32 && y - G < 6.52 ? 0.7 : 1) }); for (const y of [2.3, 4.5]) on({ g: lathe([[0.512, y - 0.05], [0.518, y + 0.05]], 8), ...BUFF });
    for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU + 0.26; put({ g: lathe([[0.055, 0], [0.055, 0.06], [0.034, 0.1], [0.03, 0.62], [0.075, 0.76]], 6), m: place(x + Math.cos(a) * 0.43, 6.6, z + Math.sin(a) * 0.43), cut: 1 }); }
    on({ g: lathe([[0.4, 7.34], [0.52, 7.36], [0.76, 7.26], [0.77, 7.29], [0.5, 7.46], [0.46, 7.52]], 16), cut: 1, ao: (a, y) => (y - G < 7.35 ? 0.62 : 1.05) }); on({ g: lathe([[0.44, 7.5], [0.5, 7.6], [0.52, 7.74], [0.47, 7.92], [0.34, 8.08], [0.17, 8.2], [0.06, 8.27], [0.0005, 8.3]], 16, { ribs: 8, deep: 0.06 }), cut: 2, tint: '#f6e6d6' }); on({ g: lathe([[0.05, 8.26], [0.075, 8.32], [0.02, 8.37], [0.05, 8.44], [0.016, 8.5], [0.0005, 8.7]], 8), cut: 2, tint: '#e6b253' });
  }
  return list;
}

/** Two leaves of old wood, iron-bound and studded, standing open. */
function doors() {
  const parts = [], W = 1.02, H = 2.55; for (const s of [-1, 1]) {
    const M = place(s * 1.07, 0.03, -0.76, { ry: s * -(Math.PI - 1.86) + (s < 0 ? 0 : Math.PI) - (s < 0 ? 0 : 0) }), on = (g, x, y, z, color, more = {}) => ({ geometry: g, matrix: new THREE.Matrix4().multiplyMatrices(M, place(s < 0 ? x : -x, y, z)), color, ...more }), wood = [];
    for (let i = 0; i < 5; i += 1) wood.push(on(new THREE.BoxGeometry(W / 5 - 0.008, H, 0.07), (i + 0.5) * (W / 5), H / 2, 0, ['#5b3921', '#694427', '#53331d', '#62401f', '#5a371f'][i], { shade: [0.7, 1.05] })); for (const y of [0.22, 0.86, 1.5, 2.14]) wood.push(on(new THREE.BoxGeometry(W, 0.13, 0.03), W / 2, y, 0.045, '#4a2d19')); parts.push(...as('wood', ...wood)); const iron = []; for (let j = 0; j < 4; j += 1) for (let i = 0; i < 5; i += 1) { iron.push(on(new THREE.ConeGeometry(0.032, 0.05, 5, 1, true).rotateX(Math.PI / 2), (i + 0.5) * (W / 5), 0.22 + j * 0.64, 0.08, '#4b4644')); if (j < 3) iron.push(on(new THREE.ConeGeometry(0.026, 0.04, 5, 1, true).rotateX(Math.PI / 2), (i + 0.5) * (W / 5), 0.54 + j * 0.64, 0.055, '#4b4644')); } iron.push(on(new THREE.TorusGeometry(0.07, 0.014, 4, 10), 0.84, 1.2, 0.08, '#6a5f57')); parts.push(...as('steel', ...iron));
  }
  const m = finished(parts, { casts: false }); m.position.set(GATE.x, G, GATE.z); m.rotation.y = GATE.turn; return m;
}

/* ------------------------------------------------------------ the walls -- */

/** A length of wall from a to b (places [x, z]) with blind arches in it; it looks to the left of the way from a to b. */
function wall([ax, az], [bx, bz], { bays = true, own = 0 } = {}) {
  const long = Math.hypot(bx - ax, bz - az), M = place(ax, G, az, { ry: Math.atan2(-(bz - az), bx - ax) }), n = bays ? Math.floor(long / 1.75) : 0, step = long / Math.max(1, n), holes = Array.from({ length: n }, (_, i) => arch((i + 0.5) * step, 1.05, 0.62, 1.75, 2.55, { n: 7 })), list = [], put = (...p) => p.flat().forEach((o) => list.push({ ...o, m: o.m ? new THREE.Matrix4().multiplyMatrices(M, o.m) : M }));
  const rise = (x, y) => mix(0.66, 1, smooth((y - G) / 1.1)) * mix(1, 0.8, smooth((y - G - 2.6) / 0.5));
  put({ ...slab([[0, 0], [long, 0], [long, HIGH], [0, HIGH]], 0, holes.map((h) => [...h].reverse())), cut: 0, own, ao: rise });
  if (n) put({ ...slab([[0, 0.5], [long, 0.5], [long, 2.7], [0, 2.7]], -0.2), cut: 0, own: own + 0.37, ao: (_, y) => mix(0.74, 0.46, smooth((y - G - 1.3) / 1.2)) }, holes.map((h) => ({ ...reveal([...h, h[0]], 0, 0.2), cut: 1, ao: (_, y) => mix(0.95, 0.7, smooth((y - G - 1.2) / 1.2)) })), holes.map((_, i) => ({ ...band(arch((i + 0.5) * step, 1.15, 0.62, 1.75, 2.62, { n: 7 }), arch((i + 0.5) * step, 1.33, 0.62, 1.75, 2.76, { n: 7 }), 0.012), cut: 1, tint: '#ffe9de' })));
  put({ ...box(long, 0.1, 0.16, long / 2, 2.98, 0.06), cut: 1, ao: (_, y, z, q) => (q.y < -0.5 ? 0.5 : 1) }, { ...box(long, 0.13, 0.24, long / 2, 3.1, 0.08), cut: 1, ao: (_, y, z, q) => (q.y < -0.5 ? 0.5 : 1.04) }, { ...box(long, 0.1, 0.5, long / 2, HIGH, -0.1), cut: 1 }); put(teeth([0, -0.06], [long, -0.06], HIGH + 0.05)); return list;
}

/** A carved balcony that hangs on the wall: `M` puts its back to the wall, its front to the court. */
function balcony(M) {
  const list = [], W = 1.7, D = 0.72, put = (...p) => p.flat().forEach((o) => list.push({ ...o, m: o.m ? new THREE.Matrix4().multiplyMatrices(M, o.m) : M })), low = (_, y, z, n) => (n.y < -0.5 ? 0.48 : n.y > 0.5 ? 1.08 : 1);
  // It grows out of the wall like a lotus.
  for (let i = 0; i < 6; i += 1) { const k = (i + 1) / 6, w = mix(0.4, W + 0.1, Math.sqrt(k)), d = mix(0.12, D + 0.08, k); put({ ...box(w, 0.11, d, 0, -0.62 + i * 0.105, d / 2), cut: 1, ao: low, tint: i % 2 ? '#ffffff' : '#e8d2c8' }); }
  put({ ...box(W + 0.16, 0.08, D + 0.12, 0, 0.04, (D + 0.12) / 2), cut: 1, ao: low });
  // The rail: panels with small cusped arches, on three sides.
  const niche = (n, w) => Array.from({ length: n }, (_, i) => arch((i - (n - 1) / 2) * (w / n), (w / n) * 0.66, 0.14, 0.3, 0.44, { n: 3 })), rail = (w, T, n) => { const S = place(...T), h = niche(n, w); return [{ ...slab([[-w / 2, 0.08], [w / 2, 0.08], [w / 2, 0.55], [-w / 2, 0.55]], 0, h.map((q) => [...q].reverse())), m: S, cut: 1 }, ...h.map((q) => ({ ...reveal([...q, q[0]], 0, 0.05), m: S, cut: 1, tint: '#c7aba0' })), { ...slab([[-w / 2, 0.08], [w / 2, 0.08], [w / 2, 0.55], [-w / 2, 0.55]], -0.05), m: S, cut: 1, tint: '#8f6c60' }, { ...box(w + 0.06, 0.07, 0.12, 0, 0.57, -0.02), m: new THREE.Matrix4().multiplyMatrices(S, place(0, 0.57, -0.02)), cut: 1, ao: low }]; };
  put(rail(W, [0, 0, D], 5), rail(D, [-W / 2, 0, D / 2, { ry: -Math.PI / 2 }], 2), rail(D, [W / 2, 0, D / 2, { ry: Math.PI / 2 }], 2));
  // Columns, three arches between them, the deep sloping eave, and a ribbed dome.
  for (const x of [-W / 2 + 0.05, -0.28, 0.28, W / 2 - 0.05]) put({ g: lathe([[0.065, 0.58], [0.065, 0.66], [0.036, 0.72], [0.032, 1.26], [0.075, 1.42]], 6), m: place(x, 0, D - 0.05), cut: 1 }); for (const s of [-1, 1]) put({ g: lathe([[0.065, 0.58], [0.036, 0.72], [0.032, 1.26], [0.075, 1.42]], 5), m: place(s * (W / 2 - 0.05), 0, 0.06), cut: 1 });
  const three = [[-0.56, 0.42], [0, 0.46], [0.56, 0.42]].map(([x, w]) => arch(x, w, 1.22, 1.3, 1.62, { n: 8, cusps: 3, deep: 0.035 })), lintel = [[-W / 2, 1.22], ...three.flat(), [W / 2, 1.22], [W / 2, 1.8], [-W / 2, 1.8]]; put({ ...slab(lintel, D - 0.02), cut: 1 }, three.map((t) => ({ ...reveal(t, D - 0.02, 0.09), cut: 1, tint: '#c7aba0' })), { ...box(0.06, 0.5, D, -W / 2, 1.55, D / 2), cut: 1 }, { ...box(0.06, 0.5, D, W / 2, 1.55, D / 2), cut: 1 });
  put({ ...slab([[-W / 2, 0.5], [W / 2, 0.5], [W / 2, 1.8], [-W / 2, 1.8]], 0.02), cut: 1, tint: '#2c1a18' });
  { const g = new THREE.BoxGeometry(W + 0.62, 0.05, D + 0.42, 1, 1, 1), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const out = clamp01((p.getZ(i) + 0.1) / 0.6), side = smooth((Math.abs(p.getX(i)) - 0.5) / 0.6); p.setY(i, p.getY(i) - 0.2 * Math.max(out, side * 0.75)); } g.computeVertexNormals(); put({ g, m: place(0, 1.98, (D + 0.42) / 2), cut: 1, ao: low }); } put({ ...box(W + 0.06, 0.12, D + 0.04, 0, 2.05, D / 2), cut: 1, ao: low });
  put({ g: lathe([[0.5, 0], [0.56, 0.1], [0.55, 0.24], [0.44, 0.4], [0.26, 0.53], [0.09, 0.61], [0.0005, 0.64]], 21, { ribs: 7, deep: 0.06 }), m: place(0, 2.1, D * 0.45, { sx: 1.35 }), cut: 2, tint: '#f0dccb' }, { g: lathe([[0.04, 0.6], [0.06, 0.66], [0.016, 0.72], [0.0005, 0.9]], 7), m: place(0, 2.1, D * 0.45), cut: 2, tint: '#e6b253' }); return list;
}

/* ------------------------------------------------ pennants and marigolds -- */

function pennants() {
  const at = [], paint = [], wave = [], index = [], c = new THREE.Color(), poles = [], list = [[...atGate(-1.9, -0.3), 7.0, '#f39a1c'], [...atGate(1.9, -0.3), 7.0, '#c22a5a'], [...atGate(0, -0.4), 7.15, '#1f8f86'], [-5.9, GATE.z - 0.15, 4.5, '#c22a5a'], [6.6, GATE.z - 0.15, 4.5, '#f39a1c'], [X0 - 0.1, -5.7, 4.5, '#e8b521'], [X0 - 0.1, -2.6, 4.5, '#1f8f86']];
  list.forEach(([x, z, y, color], q) => {
    const b = at.length / 3, N = 9, L = 1.05, H = 0.44; poles.push(rod([x, y - 0.5, z], [x, y + 1.05, z], 0.022, '#6b4a30', 6)); poles.push({ geometry: new THREE.SphereGeometry(0.045, 8, 6), matrix: place(x, y + 1.08, z), color: '#e0ab46' });
    for (let i = 0; i <= N; i += 1) for (const v of [-1, 0, 1]) { const k = i / N; at.push(x + 0.02, y + 0.78, z); wave.push(k * L, v * (H / 2) * (1 - k * 0.94), q * 1.7, k); c.set(color).multiplyScalar(v === 0 ? 1.04 : 0.9); paint.push(c.r, c.g, c.b); }
    for (let i = 0; i < N; i += 1) for (const v of [0, 1]) { const a = b + i * 3 + v; index.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); g.setAttribute('wave', new THREE.Float32BufferAttribute(wave, 4)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(at.length), 3)); g.setIndex(index);
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, air: { value: new THREE.Color('#ecd2ac') } }, vertexColors: true, side: THREE.DoubleSide, fog: false, toneMapped: false,
    vertexShader: `attribute vec4 wave; varying vec3 vC; varying float vL; uniform float beat; uniform float wind;
void main() { float k = wave.w, t = beat * (2.6 + wind) - wave.x * 6.5 + wave.z, a = 0.1 * k * (0.6 + wind); vec3 p = position; float yaw = 0.42 + 0.18 * sin(beat * 0.6 + wave.z); p.x += wave.x * cos(yaw); p.z += wave.x * sin(yaw) + sin(t) * a; p.y += wave.y - 0.13 * k * k * (1.0 - 0.5 * wind) + 0.03 * sin(t * 0.7) * k; vL = 0.5 + 0.5 * cos(t) * min(1.0, k * 3.0); vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec3 vC; varying float vL; uniform float gold; uniform vec3 air; void main() { vec3 c = vC * mix(0.55, 1.12, vL) * mix(vec3(1.0, 0.98, 0.92), vec3(1.0, 0.72, 0.5), gold); gl_FragColor = vec4(mix(c, air, 0.1), 1.0);\n#include <colorspace_fragment>\n}` });
  const flags = quiet(new THREE.Mesh(g, m), false); flags.frustumCulled = false; const wood = finished(as('wood', ...poles), { casts: false }); return [flags, wood];
}
/** Strings of marigolds over the gate, in three bows and hanging ends. */
function marigolds() {
  const spots = [], hang = (x0, y0, x1, y1, sag, n) => { for (let i = 0; i <= n; i += 1) { const k = i / n; spots.push([mix(x0, x1, k), mix(y0, y1, k) - sag * 4 * k * (1 - k), 0.09]); } };
  hang(-1.5, 3.2, -0.5, 3.62, 0.34, 16); hang(-0.5, 3.62, 0.5, 3.62, 0.4, 16); hang(0.5, 3.62, 1.5, 3.2, 0.34, 16); for (const x of [-1.5, -0.5, 0.5, 1.5]) hang(x, x * x > 1 ? 3.2 : 3.62, x, x * x > 1 ? 2.1 : 2.95, 0, x * x > 1 ? 16 : 10);
  const g = new THREE.OctahedronGeometry(0.057, 0), m = new THREE.MeshStandardMaterial({ roughness: 0.95 }), mesh = quiet(new THREE.InstancedMesh(g, m, spots.length), false), o = new THREE.Object3D(), c = new THREE.Color(); spots.forEach(([x, y, z], i) => { const [wx, wz] = atGate(x, z); o.position.set(wx, y + G, wz); o.scale.setScalar(0.85 + 0.35 * some(i, 5)); o.rotation.set(some(i, 6) * 6, some(i, 7) * 6, 0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.set(i % 7 === 3 ? '#fff0b0' : i % 2 ? '#f08a12' : '#e36a08')); }); mesh.frustumCulled = false; return mesh;
}

/* --------------------------------------------------------------- the sky -- */

function sky() {
  const m = new THREE.ShaderMaterial({ uniforms: { ...U }, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'varying vec3 vD;\nvoid main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `precision highp float; varying vec3 vD; uniform sampler2D spots; uniform float beat; uniform float gold;
float hill(float a, float k) { return texture2D(spots, vec2(a * 0.35 + k, 0.31 + k)).r * 0.65 + texture2D(spots, vec2(a * 1.3 + k * 3.0, 0.7 + k)).r * 0.35; }
void main() {
  vec3 d = normalize(vD); float h = d.y, a = atan(d.x, -d.z);
  // Morning: gold low down, clear blue above. Evening: rose and amber.
  vec3 day = mix(mix(vec3(0.97, 0.82, 0.6), vec3(0.62, 0.76, 0.86), smoothstep(0.02, 0.26, h)), vec3(0.2, 0.42, 0.72), smoothstep(0.2, 0.85, h)), eve = mix(mix(vec3(1.0, 0.56, 0.24), vec3(0.8, 0.42, 0.36), smoothstep(0.03, 0.3, h)), vec3(0.2, 0.18, 0.36), smoothstep(0.22, 0.85, h)); vec3 c = mix(day, eve, gold);
  vec3 sun = normalize(mix(vec3(-0.75, 0.62, -0.55), vec3(-0.62, 0.16, -0.8), gold)); float s = max(dot(d, sun), 0.0); c += mix(vec3(1.0, 0.85, 0.55), vec3(1.0, 0.55, 0.2), gold) * (0.32 * pow(s, 7.0) + 0.3 * pow(s, 60.0));
  // Fair-weather clouds with a lit side; they go slowly.
  vec2 q = d.xz / (h + 0.24); q = vec2(q.x * 0.17 + beat * 0.0011, q.y * 0.17); float n = texture2D(spots, q).r * 0.6 + texture2D(spots, q * 2.7 + 0.2).r * 0.28 + texture2D(spots, q * 6.1).g * 0.12, n2 = texture2D(spots, q + vec2(-0.02, 0.012)).r * 0.6 + texture2D(spots, (q + vec2(-0.02, 0.012)) * 2.7 + 0.2).r * 0.28 + 0.06; float cloud = smoothstep(0.53, 0.72, n) * smoothstep(0.05, 0.22, h); vec3 lit = mix(vec3(0.76, 0.78, 0.84), vec3(1.0, 0.97, 0.91), smoothstep(-0.05, 0.09, n - n2 + 0.02)); lit = mix(lit, lit * vec3(1.05, 0.66, 0.5), gold); c = mix(c, lit, cloud * 0.9);
  // Hills, three behind one another in the haze.
  vec3 haze = mix(vec3(0.93, 0.79, 0.6), vec3(0.95, 0.52, 0.27), gold); for (int i = 0; i < 3; i += 1) { float k = float(i), top = 0.1 - k * 0.026 + 0.1 * (hill(a, k * 0.23 + 0.1) - 0.45); vec3 g = mix(haze, mix(vec3(0.3, 0.34, 0.24), vec3(0.3, 0.16, 0.13), gold), 0.2 + 0.24 * k); g *= 0.94 + 0.16 * texture2D(spots, vec2(a * 5.0, h * 9.0) + k).g; c = mix(c, g, smoothstep(0.004, -0.004, h - top)); }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` });
  const mesh = quiet(new THREE.Mesh(new THREE.SphereGeometry(110, 20, 12), m), false); mesh.position.y = 1.2; mesh.renderOrder = -20; mesh.frustumCulled = false; return mesh;
}

export class Fort {
  /** `far` stands still; `set` is what glides nearer in a close moment. */
  constructor(far, set) {
    this.sky = sky(); far.add(this.sky); const [lx, lz] = atGate(-2.7, -0.2), [rx, rz] = atGate(2.7, -0.2), stones = [gate(), wall([X0, lz + 0.05], [lx, lz + 0.05], { own: 0.1 }), wall([rx, rz], [X1, rz], { own: 0.55 }), wall([X0, -1.2], [X0, lz], { own: 0.3 })], beside = [wall([X1, rz], [X1, Z1], { own: 0.8 })], behind = [wall([X0, Z1], [X0, -1.2], { own: 0.3 }), wall([X1, Z1], [X0, Z1], { own: 0.6 })];
    for (const z of [-7.15, -4.25]) stones.push(balcony(place(X0 + 0.02, 2.15, z, { ry: Math.PI / 2 })));
    // In three parts, so that what is out of sight is not drawn.
    this.stone = lay(stones, { takes: false }); this.more = [beside, behind].map((l) => lay(l, { takes: false })); this.doors = doors(); this.flags = pennants(); this.flowers = marigolds(); for (const m of [this.stone, ...this.more, this.doors]) seen(m); set.add(this.stone, ...this.more, this.doors, ...this.flags, this.flowers);
  }
}
