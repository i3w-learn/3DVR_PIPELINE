/**
 * The wooden toys of "My toys" (pitara.js), as they are turned and lacquered in an Indian toy town: the top with its cord, the train on its tin rails, the
 * building blocks, the drum with its two sticks, and the chest they all live in. Each is a group whose 0 is the ground under its middle; what moves
 * by itself is a group or a net of its own. True metres.
 */
import { CLOTH, Form, thin, HIDE, LAC, METAL, PLAIN, PRINT, WOOD, YARN, lac, turned } from './pitara-maal.js';
import { TAU, clamp, clamp01, mix, shady, smooth, tint } from './pitara-stuff.js';

const GLOSS = [0.17, 0, 0], BRASS = [0.24, 1, 0], STEEL = [0.26, 1, 0], RAW = [0.55, 0, 0];
const group = (on) => { const g = new THREE.Group(); on?.add(g); return g; };
/** Colour by height: `bands` are [from this height on, colour]. */
const banded = (bands) => (u, v, p) => { let c = bands[0][1]; for (const [y, q] of bands) if (p[1] >= y - 1e-6) c = q; return c; };

/* ------------------------------------------------------------------ top -- */

/** How high its tip-to-knob is, how wide its belly. */
export const TOP = { tall: 0.250, wide: 0.094, cord: [0.052, 0.112] };
export class Lattu {
  constructor(on, stuff) {
    this.group = group(on); this.body = group(this.group); const f = new Form(), R = lac('red'), Y = lac('yellow'), G = lac('green'), K = lac('black'), W = lac('cream'), B = lac('blue');
    // From the nail up: a cone with steps for the cord, a round belly, a shoulder with painted petals, a turned knob.
    const cone = []; for (let i = 0; i < 7; i += 1) { const y = 0.046 + i * 0.0105, r = 0.017 + i * 0.0092; cone.push([r, y], [r + 0.0052, y + 0.0030], [r + 0.0060, y + 0.0072]); }
    const plain = banded([[0, Y], [0.1175, K], [0.1210, R], [0.1455, W], [0.1500, G], [0.1650, K], [0.1682, Y], [0.1932, K], [0.1955, R], [0.2050, Y], [0.2160, R], [0.2370, W], [0.2440, R]]);
    const profile = thin([...turned([[0.0135, 0.034], [0.0165, 0.038], [0.0165, 0.044]], 2), ...turned(cone, 1), ...turned([[0.0830, 0.1215], [0.0905, 0.1330], [0.0940, 0.1470], [0.0925, 0.1580], [0.0890, 0.1665]], 3), [0.0890, 0.1665], ...turned([[0.0862, 0.1680], [0.0740, 0.1790], [0.0560, 0.1880], [0.0400, 0.1935]], 4), [0.0400, 0.1935], ...turned([[0.0385, 0.1950], [0.0300, 0.1985], [0.0190, 0.2040], [0.0155, 0.2110], [0.0200, 0.2185], [0.0262, 0.2265], [0.0270, 0.2350], [0.0215, 0.2440], [0.0110, 0.2490], [0, 0.2500]], 2)], 0.0012, { color: (u, v, p) => (p[1] > 0.1682 && p[1] < 0.1932 ? [p[1], 0, 0] : p[1] > 0.1275 && p[1] < 0.1395 ? [9, 9, 9] : plain(u, v, p)) });
    // Six petals on the shoulder: they show that it turns.
    const petals = (u, p) => { const y = clamp01((p[1] - 0.1682) / 0.0253), a = Math.abs(((u * 6) % 1) - 0.5) * 2, w = Math.sin(Math.PI * clamp01(y * 0.92 + 0.06)) * 0.86; return a < w ? (a < w * 0.45 ? 2 : 1) : 0; };
    f.lathe(profile, { exact: true, across: 48, kind: LAC, trait: GLOSS, tall: 5, color: (u, v, p) => { if (p[1] > 0.1682 && p[1] < 0.1932) { const k = petals(u, p); return k === 2 ? W : k ? R : B; } if (p[1] > 0.1210 && p[1] < 0.1455) { const a = ((u * 12) % 1); return a < 0.5 && p[1] > 0.1275 && p[1] < 0.1395 ? Y : R; } return plain(u, v, p); } });
    f.lathe(turned([[0, 0], [0.0032, 0.0015], [0.0062, 0.010], [0.0085, 0.020], [0.0105, 0.0335], [0.0135, 0.0345]], 2), { across: 16, kind: METAL, color: tint(...['#c9ccd2']), trait: [0.22, 1, 0] });
    this.top = f.mesh(stuff); this.body.add(this.top); const c = this.top.geometry.getAttribute('color'); c.setUsage(THREE.DynamicDrawUsage); this.sharp = Float32Array.from(c.array); this.soft = Float32Array.from(c.array); this.blur = 0;
    // As the eye sees it when it is fast: every ring in the mean of its colours.
    const row = 49; for (let i = 0; i + row <= c.count; i += row) { if (i >= profile.length * row) break; const m = [0, 0, 0]; for (let j = 0; j < 48; j += 1) for (let q = 0; q < 3; q += 1) m[q] += this.sharp[(i + j) * 3 + q] / 48; for (let j = 0; j < row; j += 1) for (let q = 0; q < 3; q += 1) this.soft[(i + j) * 3 + q] = m[q]; }
    // The cord as it is wound on it: one turn beside the other up the cone.
    const w = new Form(), turns = 6.5; w.bar(Array.from({ length: 105 }, (_, i) => { const k = i / 104, a = k * turns * TAU, y = 0.047 + k * 0.068, r = 0.0185 + ((y - 0.046) / 0.0105) * 0.0092 + 0.0052; return [Math.sin(a) * r, y, Math.cos(a) * r]; }), 0.0040, { rows: 130, across: 5, exact: true, kind: YARN, color: tint('#e4d3ab'), trait: [0.9, 0, 0], pitch: 0.008 }); this.cord = w.mesh(stuff); this.body.add(this.cord); this.whole = this.cord.geometry.index.count;
  }
  /** `blur` 0 to 1: how much the eye mixes the colours of a ring; `wound` 0 to 1: how much of the cord is still on it. */
  show({ blur = 0, wound = 0 }) {
    const b = clamp01(blur) * 0.86; if (Math.abs(b - this.blur) > 0.004) { this.blur = b; const c = this.top.geometry.getAttribute('color'), a = c.array; for (let i = 0; i < a.length; i += 1) a[i] = mix(this.sharp[i], this.soft[i], b); c.needsUpdate = true; }
    this.cord.visible = wound > 0.01; this.cord.geometry.setDrawRange(0, Math.floor((this.whole * clamp01(wound)) / 30) * 30);
  }
}

/* ---------------------------------------------------------------- train -- */

/** The rails: a long round, its middle and half sizes, how far the two rails are apart; how high the train stands on them. */
export const RAILS = { at: [-0.20, -0.02], half: [0.68, 0.48], round: 2.5, gauge: 0.104, high: 0.019 };
/** The way of the train as a table: `at(s)` gives [x, z, heading, bend] after `s` metres; `long` is once round. It goes against the clock, seen from above: in front from the left to the right. */
export const line = (() => {
  const N = 720, P = [], S = [0], n = 2 / RAILS.round, side = (v) => Math.sign(v) * Math.abs(v) ** n; for (let i = 0; i <= N; i += 1) { const a = (i / N) * TAU; P.push([RAILS.at[0] + RAILS.half[0] * side(Math.sin(a)), RAILS.at[1] + RAILS.half[1] * side(Math.cos(a))]); if (i) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
  const long = S[N], place = (s) => { const q = ((s % long) + long) % long; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= q) a = m; else b = m; } const k = (q - S[a]) / (S[b] - S[a] || 1); return [mix(P[a][0], P[b][0], k), mix(P[a][1], P[b][1], k)]; };
  return { long, place, at: (s) => { const [x, z] = place(s), e = 0.02, a = place(s - e), b = place(s + e), c = place(s - 3 * e), d = place(s + 3 * e), way = Math.atan2(b[0] - a[0], b[1] - a[1]), w1 = Math.atan2(a[0] - c[0], a[1] - c[1]), w2 = Math.atan2(d[0] - b[0], d[1] - b[1]); let bend = w2 - w1; if (bend > Math.PI) bend -= TAU; if (bend < -Math.PI) bend += TAU; return [x, z, way, bend / (4 * e)]; } };
})();
const wheel = (f, r, wide, hue, hub) => f.lathe([[0, -wide / 2], ...turned([[r * 0.95, -wide / 2], [r, -wide * 0.36], [r, wide * 0.36], [r * 0.93, wide / 2]], 1), [r * 0.93, wide / 2], [r * 0.76, wide / 2], [r * 0.70, wide * 0.28], [r * 0.34, wide * 0.28], [r * 0.30, wide * 0.62], [0, wide * 0.74]], { across: 18, exact: true, kind: LAC, trait: GLOSS, tall: 9, color: (u, v, p) => (Math.hypot(p[0], p[2]) < r * 0.33 ? hub : Math.hypot(p[0], p[2]) < r * 0.72 && (u * 6) % 1 < 0.34 ? hub : hue) });
const SPOKE = 0.034;
export class Gaadi {
  constructor(on, stuff) {
    this.group = group(on); this.cars = []; const R = lac('red'), Y = lac('yellow'), G = lac('green'), B = lac('blue'), K = lac('black'), W = lac('cream'), O = lac('orange'), P = lac('pink'), wood = { kind: WOOD, color: tint('#e2b277'), trait: RAW, on: (u, v) => [u * 0.5, v * 0.25] }, gloss = (color, kind = LAC) => ({ kind, color, trait: GLOSS, on: (u, v) => [u * 0.6, v * 0.8] }), Q = Math.PI / 2;
    const bogie = (f, long, hue) => { f.box([0, 0.050, 0], [0.098, 0.020, long], 0.006, gloss(hue)); f.box([0, 0.0625, 0], [0.108, 0.008, long + 0.008], 0.003, wood); };
    { // The engine: boiler, brass dome, chimney, lamp, cab with a round roof.
      const f = new Form(0.7); bogie(f, 0.300, K); f.at(f.put(0, 0.122, 0.052, [Q, 0, 0]), () => f.lathe([[0, -0.100], [0.050, -0.100], [0.050, -0.100], ...turned([[0.052, -0.094], [0.052, 0.074]], 1), [0.052, 0.074], [0.056, 0.076], [0.056, 0.086], [0.052, 0.088], [0.052, 0.088], ...turned([[0.0505, 0.090], [0.047, 0.098], [0.036, 0.106], [0.018, 0.110], [0, 0.111]], 2)], { across: 32, kind: LAC, trait: GLOSS, tall: 4, color: banded([[-1, R], [-0.052, Y], [-0.044, R], [0.010, Y], [0.018, R], [0.076, Y], [0.0885, K], [0.1065, Y]]) }));
      f.at(f.put(0, 0, 0.114), () => f.lathe(turned([[0.0220, 0.166], [0.0190, 0.180], [0.0165, 0.196], [0.0170, 0.212], [0.0250, 0.226], [0.0305, 0.236], [0.0305, 0.244], [0.0265, 0.247], [0.0200, 0.243], [0.0150, 0.225]], 2), { across: 24, kind: LAC, trait: GLOSS, tall: 6, color: banded([[0, K], [0.222, Y], [0.236, R]]) }));
      f.at(f.put(0, 0, 0.012), () => f.lathe(turned([[0.0250, 0.166], [0.0235, 0.178], [0.0225, 0.188], [0.0165, 0.200], [0.0070, 0.206], [0.0055, 0.212], [0.0045, 0.216], [0, 0.217]], 2), { across: 22, kind: METAL, trait: BRASS, color: tint('#e2ad48') }));
      f.at(f.put(0, 0.150, 0.166, [Q, 0, 0]), () => f.lathe([[0, -0.018], [0.0165, -0.018], [0.0185, 0.004], [0.0185, 0.004], [0.0150, 0.005], [0.0150, 0.001], [0.0150, 0.001], ...turned([[0.0140, 0.002], [0.0080, 0.006], [0, 0.0075]], 2)], { across: 18, kind: METAL, trait: (u, v, p) => (p[1] > 0.0009 && Math.hypot(p[0], p[2]) < 0.0151 ? [0.08, 0, 0] : BRASS), color: (u, v, p) => (p[1] > 0.0009 && Math.hypot(p[0], p[2]) < 0.0151 ? tint('#fff0c4') : tint('#e2ad48')) }));
      // The cab: four posts, low walls, a round roof that stands over.
      for (const x of [-1, 1]) { f.box([x * 0.0520, 0.101, -0.098], [0.010, 0.072, 0.104], 0.003, gloss(G)); for (const z of [-0.145, -0.051]) f.box([x * 0.0520, 0.1595, z], [0.010, 0.056, 0.012], 0.003, gloss(G)); f.box([x * 0.0560, 0.103, -0.098], [0.004, 0.036, 0.066], 0.0015, gloss(Y)); } f.box([0, 0.132, -0.046], [0.106, 0.134, 0.010], 0.003, gloss(G)); f.box([0, 0.098, -0.150], [0.106, 0.066, 0.010], 0.003, gloss(G)); for (const x of [-0.024, 0.024]) f.at(f.put(x, 0.176, -0.0405, [Q, 0, 0]), () => f.lathe([[0, 0], [0.013, 0], [0.013, 0.0015], [0.0165, 0.0025], [0.0165, 0]], { across: 16, kind: LAC, trait: GLOSS, color: (u, v, p) => (Math.hypot(p[0], p[2]) < 0.0132 ? tint('#1b2330') : Y) }));
      const roof = (h, r, hue) => f.net(1, 14, (a, b) => { const w = mix(-1.18, 1.18, b); return [Math.sin(w) * r, h + Math.cos(w) * r * 0.62, mix(-0.166, -0.030, a)]; }, { ...gloss(hue), flip: true, on: (u, v) => [v * 0.6, u] }); roof(0.166, 0.0720, R); f.net(1, 14, (a, b) => { const w = mix(-1.18, 1.18, b); return [Math.sin(w) * 0.066, 0.166 + Math.cos(w) * 0.066 * 0.62, mix(-0.166, -0.030, a)]; }, gloss(W)); for (const [z, s] of [[-0.166, false], [-0.030, true]]) f.net(1, 14, (a, b) => { const w = mix(-1.18, 1.18, b), r = mix(0.066, 0.072, a); return [Math.sin(w) * r, 0.166 + Math.cos(w) * r * 0.62, z]; }, { ...gloss(Y), flip: s });
      // Red bar before, with two buffers; the hook behind.
      f.box([0, 0.052, 0.157], [0.112, 0.028, 0.012], 0.004, gloss(R)); for (const x of [-0.034, 0.034]) f.at(f.put(x, 0.054, 0.163, [Q, 0, 0]), () => f.lathe([[0.006, 0], [0.006, 0.010], [0.013, 0.011], [0.013, 0.015], ...turned([[0.011, 0.017], [0, 0.018]], 1)], { across: 14, kind: METAL, trait: BRASS, color: tint('#e2ad48') })); this.hook(f, -0.158); this.add(f, stuff, 0.300, [[-0.100, SPOKE], [-0.010, SPOKE], [0.082, SPOKE]]);
    }
    { // A wagon with a load of coloured balls.
      const f = new Form(0.7); bogie(f, 0.190, K); for (const x of [-1, 1]) f.box([x * 0.0490, 0.092, 0], [0.010, 0.052, 0.186], 0.003, gloss(B)); for (const z of [-1, 1]) f.box([0, 0.092, z * 0.088], [0.106, 0.052, 0.010], 0.003, gloss(B)); for (const x of [-1, 1]) for (const z of [-0.058, 0, 0.058]) f.at(f.put(x * 0.0538, 0.092, z, [0, 0, -x * Q]), () => f.lathe([[0.013, 0], [0.013, 0.0018], ...turned([[0.011, 0.0032], [0, 0.0040]], 1)], { across: 16, kind: LAC, trait: GLOSS, color: Y }));
      const C = [Y, R, G, O, W, P, R, Y, G]; C.forEach((c, i) => f.egg([((i % 3) - 1) * 0.0285 + (i % 2) * 0.002, 0.108 + 0.007 * ((i * 5) % 3), (Math.floor(i / 3) - 1) * 0.0545 + (i % 3 - 1) * 0.004], 0.0215, { ...gloss(c), rows: 8, across: 12, on: (u, v) => [u, v * 0.3] })); this.hook(f, -0.104); this.ring(f, 0.100); this.add(f, stuff, 0.190, [[-0.056, 0.030], [0.056, 0.030]]);
    }
    { // The last one carries people: windows, a yellow body, a green roof.
      const f = new Form(0.7); bogie(f, 0.190, K); f.box([0, 0.116, 0], [0.104, 0.100, 0.186], 0.010, gloss(Y)); f.box([0, 0.088, 0], [0.1065, 0.014, 0.1885], 0.004, gloss(R)); for (const x of [-1, 1]) for (const z of [-0.056, 0, 0.056]) { f.box([x * 0.0520, 0.132, z], [0.0035, 0.044, 0.040], 0.0017, gloss(W)); f.box([x * 0.0535, 0.132, z], [0.0025, 0.034, 0.030], 0.0012, { kind: PLAIN, trait: [0.08, 0, 0], color: tint('#27394f') }); }
      f.net(1, 14, (a, b) => { const w = mix(-1.12, 1.12, b); return [Math.sin(w) * 0.066, 0.139 + Math.cos(w) * 0.044, mix(-0.103, 0.103, a)]; }, { ...gloss(G), flip: true, on: (u, v) => [v * 0.6, u] }); for (const s of [-1, 1]) f.net(1, 14, (a, b) => { const w = mix(-1.12, 1.12, b); return [Math.sin(w) * 0.066 * a, mix(0.150, 0.139 + Math.cos(w) * 0.044, a), s * 0.103]; }, { ...gloss(G), flip: s < 0 }); f.net(1, 14, (a, b) => { const w = mix(-1.12, 1.12, b); return [Math.sin(w) * 0.066, 0.139 + Math.cos(w) * 0.044 - 0.0005, mix(-0.103, 0.103, a)]; }, gloss(W)); this.hook(f, -0.104); this.ring(f, 0.100); this.add(f, stuff, 0.190, [[-0.056, 0.030], [0.056, 0.030]]);
    }
    // All wheels are one net, drawn once for each.
    const w = new Form(0.7); w.at(w.put(0, 0, 0, [0, 0, -Q]), () => wheel(w, 1, 0.42, Y, R)); const n = this.cars.reduce((a, c) => a + c.wheels.length * 2, 0); this.wheels = shady(new THREE.InstancedMesh(w.geometry(), stuff, n)); this.wheels.frustumCulled = false; this.group.add(this.wheels); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler();
  }
  hook(f, z) { f.bar([[0, 0.052, z + 0.012], [0, 0.052, z - 0.012], [0, 0.056, z - 0.022], [0, 0.066, z - 0.023]], 0.0032, { rows: 8, across: 6, kind: METAL, trait: BRASS, color: tint('#e2ad48') }); }
  ring(f, z) { f.bar(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return [Math.sin(a) * 0.0085, 0.058, z + 0.019 + Math.cos(a) * 0.0100]; }), 0.0026, { ring: true, rows: 16, across: 5, kind: METAL, trait: BRASS, color: tint('#e2ad48') }); f.bar([[0, 0.054, z - 0.008], [0, 0.057, z + 0.010]], 0.0030, { rows: 2, across: 5, kind: METAL, trait: BRASS, color: tint('#e2ad48') }); }
  add(f, stuff, long, wheels) { const g = group(this.group); g.add(f.mesh(stuff)); this.cars.push({ group: g, long, wheels }); }
  /** The whole train with its engine's middle `s` metres on its way (pitara-lakdi.js `line`), or each car where `places` says ([x, y, z, heading, roll]). `fast`: metres a second, for its lean. */
  run(s, { fast = 0, shake = 0, places = null } = {}) {
    let at = s, k = 0; this.cars.forEach((c, i) => {
      if (i) at -= (this.cars[i - 1].long + c.long) / 2 + 0.036; let x, y, z, way, roll; if (places) [x, y, z, way, roll] = places[i]; else { const p = line.at(at); [x, z, way] = p; y = RAILS.high; roll = clamp(p[3] * fast * fast * 0.10, -0.13, 0.13) + shake * 0.012 * Math.sin(at * 62 + i * 2); }
      c.group.position.set(x, y + shake * 0.0009 * Math.sin(at * 118 + i), z); c.group.rotation.set(0, way, roll, 'YXZ'); c.group.updateMatrix(); const turn = places ? 0 : at;
      for (const [dz, r] of c.wheels) for (const side of [1, -1]) { this.q.setFromEuler(this.e.set(turn / r, side < 0 ? Math.PI : 0, 0, 'XYZ')); this.m.compose(new THREE.Vector3(side * 0.052, r - 0.0005, dz), this.q, new THREE.Vector3(r, r, r)).premultiply(c.group.matrix); this.wheels.setMatrixAt(k, this.m); k += 1; } }); this.wheels.instanceMatrix.needsUpdate = true;
  }
  /** Where the smoke comes out, in the set. */
  chimney(out = new THREE.Vector3()) { return out.set(0, 0.246, 0.114).applyMatrix4(this.cars[0].group.matrix); }
}
/** The tin rails with their sleepers. */
export function rails(on, stuff) {
  const f = new Form(), N = 88, steel = tint('#b9c0ca'), prof = [[-0.0042, 0], [-0.0030, 0.0110], [-0.0038, 0.0188], [0.0038, 0.0188], [0.0030, 0.0110], [0.0042, 0]];
  for (const side of [-1, 1]) f.net(N, prof.length - 1, (a, b) => { const [x, z, way] = line.at(a * line.long), [o, y] = prof[Math.round(b * (prof.length - 1))], q = side * RAILS.gauge * 0.5 + o; return [x + Math.cos(way) * q, y, z - Math.sin(way) * q]; }, { kind: METAL, trait: [0.40, 0.30, 0], color: steel, ring: true, on: (u, v) => [u * 40, v], flip: false });
  const n = 54, tin = ['#b8402f', '#b8402f', '#b8402f'].map((h) => tint(h)); for (let i = 0; i < n; i += 1) { const [x, z, way] = line.at(((i + 0.5) / n) * line.long); f.at(f.put(x, 0.0030, z, [0, way, 0]), () => f.box([0, 0, 0], [0.150, 0.0058, 0.0200], 0.0004, { steps: 0, kind: METAL, trait: [0.42, 0.25, 0], color: tin[i % 3], without: [0, 1, 3] })); }
  const m = f.mesh(stuff, false); on.add(m); return m;
}

/* --------------------------------------------------------------- blocks -- */

export const BLOCK = 0.130, FACES = [['star', 'house', 'sun', 'leaf', 'fish', 'moon'], ['sun', 'leaf', 'mango', 'star', 'boat', 'house'], ['leaf', 'mango', 'star', 'fish', 'house', 'sun'], ['boat', 'fish', 'house', 'moon', 'mango', 'star'], ['moon', 'sun', 'fish', 'boat', 'star', 'mango']];
/** Five blocks, each a net of its own (0 is its middle); before is the first picture of a child's row: fish, boat, house, mango, star. */
export const gutke = (on, stuff) => FACES.map((names) => { const f = new Form(); f.box([0, 0, 0], [BLOCK, BLOCK, BLOCK], 0.0105, { steps: 3, kind: PRINT, trait: [0.30, 0, 0], color: [1, 1, 1], face: (k) => ({ print: names[k] }) }); const m = f.mesh(stuff); on.add(m); return m; });

/* ----------------------------------------------------------------- drum -- */

export const DRUM = { tall: 0.215, wide: 0.142 };
export class Dhol {
  constructor(on, stuff) {
    this.group = group(on); const f = new Form(0.75), { tall: H, wide: R } = DRUM, wood = tint('#d79c58'), rope = tint('#e6d2a4'), n = 10;
    f.lathe([[R * 0.955, 0.030], [R * 0.955, H - 0.030]], { across: 48, kind: PRINT, print: 'drum', trait: GLOSS, on: (u, v) => [u, v] });
    // A hoop of bent wood above and below; the skin is drawn over the upper one.
    for (const y of [0.018, H - 0.022]) f.lathe(turned([[R * 0.955, y - 0.017], [R * 1.012, y - 0.017], [R * 1.034, y - 0.011], [R * 1.034, y + 0.011], [R * 1.012, y + 0.017], [R * 0.955, y + 0.017]], 1), { across: 48, kind: WOOD, trait: [0.34, 0, 0], color: wood, on: (u, v, p) => [p[1] * 6, u * 2.2] }); f.lathe([[0, 0.004], [R * 0.955, 0.004]].reverse(), { across: 32, kind: WOOD, trait: RAW, color: wood, on: (u, v, p) => [p[0] * 3, p[2] * 2] });
    // The rope that draws it tight, to and fro, with a leather ring on each pair.
    const at = (i, up) => { const a = (i / (n * 2)) * TAU, r = R * (up ? 1.046 : 1.046); return [Math.sin(a) * r, up ? H - 0.034 : 0.030, Math.cos(a) * r]; }, line2 = []; for (let i = 0; i < n * 2; i += 1) { const a = at(i, i % 2), b = at(i + 1, (i + 1) % 2); for (let q = 0; q < 4; q += 1) { const k = q / 4, p = a.map((v, c) => mix(v, b[c], k)), l = Math.hypot(p[0], p[2]), r = R * mix(1.046, 0.985, Math.sin(Math.PI * k)); line2.push([(p[0] / l) * r, p[1], (p[2] / l) * r]); } } f.bar(line2, 0.0042, { ring: true, rows: 160, across: 6, kind: YARN, color: rope, trait: [0.9, 0, 0], pitch: 0.010 });
    for (let i = 0; i < n; i += 1) { const a = ((i * 2 + 1) / (n * 2)) * TAU, y = H * 0.60; f.at(f.put(Math.sin(a) * R * 1.006, y, Math.cos(a) * R * 1.006, [0, a, 0]), () => f.box([0, 0, 0], [0.030, 0.020, 0.010], 0.004, { steps: 1, kind: CLOTH, trait: [0.62, 0, 0], color: tint('#8a4a22'), on: (u, v) => [u * 9, v * 6] })); } this.shell = f.mesh(stuff); this.group.add(this.shell);
    const s = new Form(0.75), top = H + 0.0015; s.lathe([...turned([[R * 1.030, H - 0.0190], [R * 1.044, H - 0.0140], [R * 1.040, H - 0.0045], [R * 1.012, H - 0.0002], [R * 0.985, top]], 2), ...[0.94, 0.88, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1, 0].map((k) => [R * k, top])], { across: 48, kind: HIDE, trait: (u, v, p) => [0.48, 0, 0.10 * (Math.hypot(p[0], p[2]) < R * 0.96 ? 1 : 0)], on: (u, v, p) => [p[0] * 3.1 + 0.4, p[2] * 3.1 + 0.2], color: (u, v, p) => { const r = Math.hypot(p[0], p[2]) / R, k = smooth((0.42 - r) / 0.12); return tint('#f3dfb6', '#dcb784', clamp01(0.85 * smooth((r - 0.90) / 0.1) + 0.42 * k)); } }); this.skin = s.mesh(stuff); this.group.add(this.skin); this.skinAt = Float32Array.from(this.skin.geometry.getAttribute('position').array); this.skin.geometry.getAttribute('position').setUsage(THREE.DynamicDrawUsage); this.deep = 0;
    // Two turned sticks; 0 is where a hand holds them, they point along +y.
    this.sticks = [0, 1].map(() => { const q = new Form(0.75); q.lathe(turned([[0, -0.036], [0.0068, -0.034], [0.0085, -0.024], [0.0072, -0.010], [0.0068, 0.030], [0.0058, 0.090], [0.0050, 0.128], [0.0068, 0.136], [0.0120, 0.146], [0.0138, 0.157], [0.0118, 0.168], [0.0060, 0.175], [0, 0.1765]], 2), { across: 14, kind: LAC, trait: GLOSS, tall: 5, color: banded([[-1, lac('red')], [-0.012, lac('yellow')], [-0.006, tint('#e2b277')], [0.112, lac('yellow')], [0.119, lac('green')], [0.133, lac('red')]]) }); const m = q.mesh(stuff); this.group.parent.add(m); return m; });
  }
  /** The skin gives under a stick and shivers: `beats` are [x, z, how deep] from its middle (metres, down is more than 0), `ring`: the whole of it, up and down. */
  beat(beats, ring = 0) {
    const g = this.skin.geometry.getAttribute('position'), a = g.array, o = this.skinAt, { wide: R } = DRUM, deep = Math.abs(ring) + beats.reduce((s, b) => s + Math.abs(b[2]), 0); if (deep < 1e-5 && this.deep < 1e-5) return; this.deep = deep;
    for (let i = 0; i < a.length; i += 3) { const r = Math.hypot(o[i], o[i + 2]) / (R * 0.985); if (r >= 1) continue; const hold = 1 - r * r; let y = ring * hold * Math.cos(r * 4.2); for (const [x, z, d] of beats) y -= d * hold * Math.exp(-((o[i] - x) ** 2 + (o[i + 2] - z) ** 2) / 0.0017); a[i + 1] = o[i + 1] + y; } g.needsUpdate = true; this.skin.geometry.computeVertexNormals();
  }
}

/* ---------------------------------------------------------------- chest -- */

/** The chest: where its middle stands, how it is turned, its size (without the lid). */
export const CHEST = { at: [-0.24, -0.20], turn: 0.10, size: [0.56, 0.255, 0.300], thick: 0.016 };
export class Sandook {
  constructor(on, stuff) {
    this.group = group(on); this.group.position.set(CHEST.at[0], 0, CHEST.at[1]); this.group.rotation.y = CHEST.turn; const f = new Form(0.65), [w, h, d] = CHEST.size, t = CHEST.thick, foot = 0.028, wood = { kind: WOOD, trait: [0.38, 0, 0], color: tint('#a8612c'), on: (u, v) => [u * 0.5, v * 0.5] }, along = { ...wood, on: (u, v) => [v * 0.4, u * 0.9] }, y = foot + h / 2, brass = { kind: METAL, trait: BRASS, color: tint('#dfa845') };
    f.box([0, y, d / 2 - t / 2], [w, h, t], 0.005, { ...along, face: (k) => (k === 4 ? { kind: PRINT, print: 'chest', color: [1, 1, 1], trait: [0.32, 0, 0], on: (u, v) => [u, v] } : null) }); f.box([0, y, -d / 2 + t / 2], [w, h, t], 0.005, along); for (const s of [-1, 1]) f.box([s * (w / 2 - t / 2), y, 0], [t, h, d - 2 * t + 0.004], 0.004, { ...along, face: (k) => (k === (s > 0 ? 0 : 1) ? { kind: PRINT, print: 'chest', color: [1, 1, 1], trait: [0.32, 0, 0], on: (u, v) => [0.24 + u * 0.52, v] } : null) }); f.box([0, foot + t / 2, 0], [w - 2 * t, t, d - 2 * t], 0.002, along);
    // A wooden rail below and above, four turned feet, brass at the corners.
    for (const yy of [foot + 0.013, foot + h - 0.012]) { f.box([0, yy, d / 2 + 0.003], [w + 0.014, 0.024, 0.012], 0.004, along); for (const s of [-1, 1]) f.box([s * (w / 2 + 0.003), yy, 0], [0.012, 0.024, d + 0.012], 0.004, along); f.box([0, yy, -d / 2 - 0.003], [w + 0.014, 0.024, 0.012], 0.004, along); } for (const x of [-1, 1]) for (const z of [-1, 1]) { f.at(f.put(x * (w / 2 - 0.030), 0, z * (d / 2 - 0.030)), () => f.lathe(turned([[0, 0], [0.017, 0.001], [0.024, 0.009], [0.023, 0.018], [0.015, 0.025], [0.018, 0.031]], 2), { across: 16, kind: LAC, trait: GLOSS, tall: 6, color: banded([[0, lac('maroon')], [0.020, lac('yellow')]]) })); f.box([x * (w / 2 - 0.004), y, z * (d / 2 - 0.004) + z * 0.002], [0.022, h - 0.054, 0.022], 0.003, brass); for (const q of [-0.075, 0, 0.075]) f.egg([x * (w / 2 - 0.004), y + q, z * (d / 2 + 0.0085)], [0.0042, 0.0042, 0.0028], { ...brass, rows: 5, across: 8 }); }
    for (const s of [-1, 1]) f.bar([[s * (w / 2 + 0.006), y + 0.040, -0.050], [s * (w / 2 + 0.030), y + 0.034, -0.040], [s * (w / 2 + 0.034), y + 0.026, 0], [s * (w / 2 + 0.030), y + 0.034, 0.040], [s * (w / 2 + 0.006), y + 0.040, 0.050]], 0.0060, { rows: 14, across: 8, ...brass }); this.body = f.mesh(stuff); this.group.add(this.body);
    // The lid: boards bent to a round, on hinges behind. 0 is the hinge.
    this.lid = group(this.group); this.lid.position.set(0, foot + h + 0.001, -d / 2 + 0.002); const l = new Form(0.65), hi = 0.072, D = d + 0.012, W = w + 0.018, arc = (b) => { const a = Math.PI * (1 - b); return [0.5 * D * (1 - Math.cos(a) * -1) - 0.006, Math.sin(a) ** 0.82 * hi + 0.020]; }, round = (r) => (b) => { const [z, yy] = arc(b), c = D / 2 - 0.006; return [c + (z - c) * r, 0.0 + yy * r]; };
    const skin = (r, how) => l.net(1, 24, (a, b) => { const [z, yy] = round(r)(b); return [mix(-W / 2, W / 2, a), yy, D - 0.012 - z]; }, how); skin(1, { ...wood, on: (u, v) => [v * 1.4, u * 1.1], kind: WOOD, color: tint('#a8612c') }); skin(0.90, { ...wood, flip: true, on: (u, v) => [v * 1.2, u * 1.1], color: tint('#c98a4a') }); for (const s of [-1, 1]) l.net(1, 24, (a, b) => { const [z, yy] = round(mix(0.90, 1, a))(b); return [s * W / 2, yy, D - 0.012 - z]; }, { ...wood, flip: s > 0 }); for (const s of [-1, 1]) l.net(1, 24, (a, b) => { const [z, yy] = round(0.9 * a)(b); return [s * (W / 2 - 0.004), a ? yy : 0.004, D - 0.012 - z]; }, { kind: LAC, trait: GLOSS, color: lac('teal'), flip: s > 0 }); for (const s of [-1, 1]) l.net(1, 24, (a, b) => { const [z, yy] = round(0.9 * a)(b); return [s * (W / 2 - 0.012), a ? yy : 0.004, D - 0.012 - z]; }, { ...wood, flip: s < 0 });
    for (const x of [-0.19, 0.19]) for (const e of [1.022]) l.net(1, 24, (a, b) => { const [z, yy] = round(e)(b); return [x + (a - 0.5) * 0.030, yy, D - 0.012 - z]; }, brass); l.net(1, 24, (a, b) => { const [z, yy] = round(1.012)(b); return [(a - 0.5) * 0.30, yy, D - 0.012 - z]; }, { kind: PRINT, print: 'border', color: [1, 1, 1], trait: [0.32, 0, 0], on: (u, v) => [v, u] }); l.box([0, 0.010, D - 0.012 + 0.004], [W + 0.004, 0.022, 0.012], 0.004, along); for (const s of [-1, 1]) l.box([s * (W / 2 + 0.001), 0.010, D / 2 - 0.006], [0.012, 0.022, D], 0.004, along); l.box([0, 0.004, D - 0.012 + 0.012], [0.050, 0.052, 0.006], 0.003, brass); l.egg([0, -0.008, D + 0.006], [0.011, 0.011, 0.008], { ...brass, rows: 7, across: 12 }); this.top = l.mesh(stuff); this.lid.add(this.top);
  }
  /** How far the lid is open: 0 shut to 1 leaning back. */
  open(k) { this.lid.rotation.x = -1.92 * k; }
}
