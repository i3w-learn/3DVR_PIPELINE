/**
 * Aloo and his mother: two real potatoes (chauka-spud.js) with living faces
 * (chauka-face.js), soft arms and legs of the same skin, small deft hands, and what
 * they wear: he a checked blue scarf, she a pink cotton sari with a gold border,
 * a bindi, silver bangles, and jasmine round the bun of her hair (chauka-baal.js).
 *
 * They are moved with the calls of jadu-folk.js (`palmTo`, `armTo`, `fingers`,
 * `settle`). `turn` is what one is carried by: its place is the MIDDLE of the
 * potato, so that he can roll head over heels round it.
 *
 * The SPROUT on top shows his mood: `leaf` { x, z: which way it leans, droop, up }.
 */
import { finished, fuse, prints, smoothLine, turned } from './finish-kit.js';
import { cardHand, fingers } from './jadu-folk.js';
import { net } from './jadu-face.js';
import { place } from './terrain.js';
import { clamp01, mix, smooth, some, TAU } from './sawan-stuff.js';
import { bodyNumbers, Shape, skinStuff } from './chauka-spud.js';
import { Face } from './chauka-face.js';
import { hairOf } from './chauka-baal.js';

const V = () => new THREE.Vector3(), P = V(), Q = V();
const near = (a, b) => { const d = a - b; return d - Math.round(d); };
prints({
  // His scarf: a cotton towel's fine checks, white and a thread of red.
  chaukaGamcha: (u, v) => { const line = (x) => smooth((0.055 - Math.abs(near(x, 0.5))) / 0.02) * 0.8 + smooth((0.012 - Math.abs(near(x, 0.36))) / 0.008) * 0.75 + smooth((0.012 - Math.abs(near(x, 0.64))) / 0.008) * 0.75, a = line(u * 2), b = line(v * 2), red = Math.max(smooth((0.018 - Math.abs(near(u * 2, 0))) / 0.01), smooth((0.018 - Math.abs(near(v * 2, 0))) / 0.01)), w = clamp01(a * 0.62 + b * 0.62); return red > w ? [0.86, 0.22, 0.16, red * 0.85] : [0.95, 0.96, 0.98, w * 0.86]; },
  // Her sari: small woven dots, and the border with its row of little temples.
  chaukaButi: (u, v) => { let a = 0; for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]]) { const dx = near(u, x), dy = near(v, y); a = Math.max(a, smooth((0.055 - (Math.abs(dx) + Math.abs(dy) * 0.8)) / 0.02)); } const k = 0.9 + 0.1 * Math.sin(u * 200); return [0.96 * k, 0.76 * k, 0.36 * k, a * 0.9]; },
  chaukaZari: (u, v) => { const x = Math.abs(near(u * 4, 0.5)) * 2, top = v > 0.5 ? smooth((x - (v - 0.55) * 2.6) / 0.12) : 1, line = smooth((0.03 - Math.abs(v - 0.3)) / 0.015), weave = 0.86 + 0.14 * Math.sin(u * 260) * Math.sin(v * 90); return line > 0.5 ? [0.72, 0.16, 0.24, 1] : [0.93 * weave, 0.69 * weave, 0.27 * weave, top]; },
});
const BLUE = '#2b5fa8', PINK = '#dd8b9f', GOLD = '#c4923a', SILVER = '#d8dadd';

/* ------------------------------------------------------------ the sprout -- */

/** One small shoot: a pale stem, violet at its root, and curled young leaves. Written anew from its bend for each picture. */
class Sprout {
  constructor(joint, { tall = 0.13, thick = 0.0085, leaves = 3 } = {}) {
    this.tall = tall; const rows = 9, sides = 7, at = [], index = [], color = [], c = new THREE.Color(), put = (s, x, y, z, leaf, paint, k = 1) => { at.push([s, x, y, z, leaf]); c.set(paint).multiplyScalar(k); color.push(c.r, c.g, c.b); };
    for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= sides; j += 1) { const s = i / rows, a = (j / sides) * TAU, r = thick * (1.35 - 0.75 * s + 0.5 * Math.exp(-((s / 0.12) ** 2))) * (i === rows ? 0.3 : 1); put(s, Math.sin(a) * r, 0, Math.cos(a) * r, 0, s < 0.16 ? '#8a5a78' : s < 0.45 ? '#c9d28a' : '#8dbb4a'); }
    for (let i = 0; i < rows; i += 1) for (let j = 0; j < sides; j += 1) { const a = i * (sides + 1) + j, b = a + sides + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
    // Leaves: small hollow spoons, each with a middle vein.
    const leaf = (s, turn, long, wide, open) => { const n = at.length, R = 7, C = 6, ct = Math.cos(turn), st = Math.sin(turn); for (let i = 0; i <= R; i += 1) for (let j = 0; j <= C; j += 1) { const k = i / R, u = (j / C) * 2 - 1, w = wide * Math.sin(Math.PI * Math.min(1, 0.08 + k * 0.92)) ** 0.75 * (1 - 0.25 * k), out = long * (k - 0.2 * k * k * open), y = long * (open * 0.75 * k - (0.75 - 0.2 * open) * k * k * 0.9) + w * 0.45 * u * u, x = u * w, z = out; put(s, x * ct + z * st, y, z * ct - x * st, 1, Math.abs(u) < 0.2 ? '#b9d777' : k > 0.75 ? '#5f9c35' : '#6fae3c', 0.82 + 0.3 * k + 0.1 * Math.cos(u * 9)); } for (let i = 0; i < R; i += 1) for (let j = 0; j < C; j += 1) { const a = n + i * (C + 1) + j, b = a + C + 1; index.push(a, b, a + 1, b, b + 1, a + 1); } };
    const kinds = [[0.97, 0.5, 0.075, 0.021, 1.15], [0.97, -1.9, 0.062, 0.018, 1.0], [0.9, 2.5, 0.05, 0.015, 0.8], [0.6, 1.4, 0.032, 0.01, 0.7]]; for (const [s, a, l, w, o] of kinds.slice(0, leaves)) leaf(s, a, l * (tall / 0.13), w * (tall / 0.13), o);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at.length * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); g.setIndex(index); this.at = at;
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, shadowSide: THREE.FrontSide })); this.mesh.frustumCulled = false; this.mesh.userData = { castShadow: true, receiveShadow: false }; joint.add(this.mesh); this.show({});
  }
  /** `x`, `z`: leaning; `droop`: hanging over; `up`: how long. */
  show({ x = 0, z = 0, droop = 0, up = 1, curl = 0 }) {
    const key = [x, z, droop, up, curl].map((v) => Math.round(v * 400)).join(); if (key === this.key) return; this.key = key;
    const N = 12, line = [[0, 0, 0, 0, 0]], h = (this.tall * up) / N; let px = 0, py = 0, pz = 0; for (let i = 1; i <= N; i += 1) { const s = i / N, ax = (0.22 + x * 1.5) * s ** 1.2 + droop * 1.5 * s * s, az = z * 1.5 * s ** 1.2 + 0.5 * curl * Math.sin(s * 5) - droop * 0.6 * s; px += Math.sin(az) * h; pz += Math.sin(ax) * Math.cos(az) * h; py += Math.cos(ax) * Math.cos(az) * h; line.push([px, py, pz, ax, az]); }
    const p = this.mesh.geometry.getAttribute('position'); this.at.forEach(([s, a, b, c, leaf], i) => { const k = s * N, n = Math.min(N - 1, Math.floor(k)), f = k - n, l = line[n], m = line[n + 1], ax = mix(l[3], m[3], f), az = mix(l[4], m[4], f), hang = leaf * droop * 0.9, y1 = b * Math.cos(hang) - Math.hypot(a, c) * Math.sin(hang), y2 = y1 * Math.cos(ax) - c * Math.sin(ax), z2 = y1 * Math.sin(ax) + c * Math.cos(ax); p.setXYZ(i, mix(l[0], m[0], f) + a * Math.cos(az) + y2 * Math.sin(az), mix(l[1], m[1], f) + y2 * Math.cos(az) - a * Math.sin(az), mix(l[2], m[2], f) + z2); }); p.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/* -------------------------------------------------------- what they wear -- */

/** A band of cloth round the body: `y(f)` its middle at angle `f`, `h` half its height; soft folds along it. */
function band(shape, { y, h = 0.03, off = 0.008, thick = 0.012, cols = 48, from = 0, to = TAU, folds = 3, seed = 0 }) {
  const ring = to - from > TAU - 1e-3; return net(7, cols, (i, j) => { const f = mix(from, to, j / cols), k = (i / 7) * 2 - 1, half = typeof h === 'function' ? h(f) : h, roll = Math.sqrt(Math.max(0, 1 - k ** 4)), fold = 0.0035 * Math.sin(k * folds * 2.6 + Math.sin(f * 3 + seed) * 1.4 + seed) * roll; shape.on(f, y(f) - k * half, 0.0015 + off * roll + thick * roll * (0.35 + 0.25 * Math.sin(f * 5 + seed)) * 0.6 + fold, P); return [P.x, P.y, P.z]; }, { ring, spread: [shape.b * (to - from), 0.09] });
}
/** One hanging end of a cloth, from its root down: `long`, `wide`. */
const tail = (long, wide, lean, seed) => net(8, 6, (i, j) => { const k = i / 8, u = (j / 6) * 2 - 1, w = wide * (0.34 + 0.66 * smooth(k / 0.55)); return [u * w + lean * k * k, -long * k - 0.006 * Math.abs(u) * k, 0.008 * Math.cos(u * 4.2 + seed) * smooth(k / 0.3) + 0.004 * Math.sin(k * 5 + seed)]; }, { spread: [wide * 2, long] });

function scarf(shape, body, tails) {
  const y = (f) => -0.208 + 0.012 * Math.cos(f - 0.6), cloth = (geometry, shade = [0.84, 1.05], w = 0.058) => ({ geometry, color: BLUE, kind: 'cloth', shade, print: { of: 'chaukaGamcha', w, h: w } });
  body.push(cloth(band(shape, { y, h: 0.034, off: 0.009, thick: 0.016 }))); body.push(cloth(band(shape, { y: (f) => y(f) + 0.02 + 0.006 * Math.sin(f * 2), h: 0.02, off: 0.012, thick: 0.014, seed: 2 })));
  // The knot, in front and to his left; the two ends hang from it by joints of their own.
  const f = 0.62, at = shape.on(f, y(f), 0.022), knot = turned([[0.0005, 0.024], [0.017, 0.02], [0.024, 0.006], [0.023, -0.008], [0.015, -0.021], [0.0005, -0.024]], { across: 14, rows: 9, folds: 5 }); body.push({ ...cloth(knot, [0.9, 1.05]), matrix: place(at.x, at.y, at.z, { ry: f, rz: 0.5 }) });
  tails.forEach((t, i) => { t.position.set(at.x + (i ? 0.012 : -0.01), at.y - 0.012, at.z - 0.003); t.rotation.set(-0.22, f + (i ? 0.25 : -0.3), i ? 0.34 : -0.26, 'YXZ'); t.userData.home = t.rotation.clone(); }); return [cloth(tail(0.125, 0.034, 0.006, 0)), cloth(tail(0.1, 0.03, -0.004, 2))];
}

/** The sari: a skirt with its pleats in front, a waist, and the end that goes over her shoulder and hangs behind. */
function sari(shape, L, middle) {
  const cloth = (geometry, shade = [0.86, 1.05], extra = {}) => ({ geometry, color: PINK, kind: 'fine', shade, print: { of: 'chaukaButi', w: 0.07, h: 0.07 }, ...extra }), gold = (geometry, w = 0.05) => ({ geometry, color: GOLD, kind: 'silk', shade: [0.92, 1.06], print: { of: 'chaukaZari', w, h: 0 } }), cord = (geometry) => ({ geometry, color: GOLD, kind: 'silk', shade: [0.9, 1.08] });
  const low = -middle - L + 0.028, waist = -shape.a * 0.5, r0 = shape.round(waist) * 1.02, line = [[r0 + 0.012, waist + 0.03, 0.004], [r0 + 0.02, waist, 0.012], [shape.b * 0.93, -shape.a * 0.72, 0.02], [shape.b * 0.84, -shape.a * 0.95, 0.035], [shape.b * 0.82, mix(-shape.a, low, 0.5), 0.05], [shape.b * 0.87, low, 0.055]];
  const skirt = [cloth(turned(line, { across: 70, rows: 10, folds: 14 }), [0.8, 1.04]), gold(turned(line, { from: low + 0.05, to: low - 0.0005, off: 0.003, across: 70, rows: 2, folds: 14 }))];
  const fine = smoothLine(line, 60), lineAt = (y) => { for (let i = 0; i < 60; i += 1) if (fine[i][1] >= y && fine[i + 1][1] <= y) return mix(fine[i][0], fine[i + 1][0], (fine[i][1] - y) / (fine[i][1] - fine[i + 1][1])); return y > waist ? r0 + 0.012 : fine[60][0]; };
  // Pleats: a narrow fan of folds in front, tucked in at the waist.
  const flat = shape.deep; skirt.push({ ...cloth(net(9, 26, (i, j) => { const k = i / 9, u = (j / 26) * 2 - 1, y = mix(waist + 0.012, low - 0.002, k), t = clamp01((waist + 0.03 - y) / (waist + 0.03 - low)), side = 1 - Math.abs(u) ** 5, R = lineAt(y) + 0.004 + (0.012 + 0.0095 * Math.cos(u * 21) * smooth(k / 0.3)) * side, w = 0.05 + 0.055 * k; return [u * w, y, Math.sqrt(Math.max(0, R * R - (u * w) ** 2)) * 1]; }, { spread: [0.2, low * -1 + waist] }), [0.78, 1.06]) }); skirt.push(gold(net(2, 26, (i, j) => { const u = (j / 26) * 2 - 1, y = mix(low + 0.05, low - 0.003, i / 2), side = 1 - Math.abs(u) ** 5, R = lineAt(y) + 0.0075 + (0.012 + 0.0095 * Math.cos(u * 21)) * side, w = 0.106; return [u * w, y, Math.sqrt(Math.max(0, R * R - (u * w) ** 2))]; }, { spread: [0.24, 0.05] })));
  for (const s of skirt) s.geometry.scale(1, 1, flat);
  // Over the shoulder: `s` goes along it, from the waist at her right, across in front under her chin, over her left shoulder and down the back.
  const way = [[-3.05, waist - 0.05], [-2.5, waist - 0.03], [-1.8, waist - 0.012], [-1.1, waist + 0.012], [-0.45, waist + 0.034], [0.2, waist + 0.06], [0.75, -0.105], [1.2, -0.02], [1.6, 0.03], [2.05, 0.05], [2.5, -0.02], [2.76, -0.16], [2.86, -0.32], [2.9, -0.47]].map(([f, y]) => new THREE.Vector3(f, y, 0)), curve = new THREE.CatmullRomCurve3(way), N = 38, C = 8, wide = (s) => mix(0.034, 0.078, smooth((s - 0.26) / 0.34)) * (1 + 0.95 * smooth((s - 0.62) / 0.26));
  const drape = (a, b, cols, rows, off, from = 0, to = 1) => net(rows, cols, (i, j) => { const s = mix(from, to, i / rows); curve.getPoint(s, P); curve.getTangent(s, Q); const v = mix(a, b, j / cols), l = Math.hypot(Q.x * 0.34, Q.y) || 1, w = wide(s), f = P.x - (Q.y / l) * v * w / 0.34, y = P.y + ((Q.x * 0.34) / l) * v * w, fold = 0.0042 * Math.sin(v * 9 + 2.2 * Math.sin(s * 5)) + 0.002 * Math.sin(v * 21 + s * 9); shape.on(f, Math.max(-shape.a * 0.97, y), 0.017 + 0.014 * (1 - smooth((y - waist - 0.02) / 0.06)) + fold * smooth(s / 0.1) + off, P);
    // Behind, it hangs free over the skirt, in soft folds.
    const hang = smooth((s - 0.69) / 0.13); if (hang > 0) { const R = lineAt(y) + 0.02 + off + 0.011 * Math.sin(v * 7.5 + 0.6) * smooth((s - 0.75) / 0.2), have = Math.hypot(P.x, P.z / flat), r = Math.max(have, mix(have, R, hang)); P.set(mix(P.x, r * Math.sin(f), hang), y, mix(P.z, r * Math.cos(f) * flat, hang)); } return [P.x, P.y, P.z]; }, { spread: [0.09 * Math.abs(b - a), 1.2] });
  const over = [cloth(drape(-1, 1, C + 3, N, 0), [0.92, 1.04]), cord(drape(0.76, 1.02, 3, N, 0.0028)), cord(drape(-1.02, -0.76, 3, N, 0.0028)), cord(drape(-1, 1, C + 3, 4, 0.0032, 0.955, 1.0))]; return { skirt, over };
}

/* ------------------------------------------------------------ the people -- */

const ALOO = {
  shape: { a: 0.345, b: 0.258, deep: 0.94, k: 0.07, full: 2.3, bend: 0.04, lumps: [[0.95, 0.6, 0.5, 0.1], [2.4, 0.2, 0.55, 0.09], [-2.2, -0.3, 0.6, 0.08], [-1.35, 0.3, 0.42, -0.085], [1.5, -0.5, 0.5, 0.08], [3.1, 0.7, 0.4, -0.08], [-0.8, 0.88, 0.32, 0.09], [-1.5, -0.62, 0.42, 0.08], [1.45, 0.1, 0.35, -0.05], [0.2, 0.98, 0.3, -0.05]],
    face: { eye: { x: 0.099, y: 0.062, w: 0.067, up: 0.07, low: 0.055, ball: [0.082, 0.089, 0.075], turn: 0.3 }, nose: { y: -0.004, w: 0.025, out: 0.021 }, mouth: { y: -0.084, w: 0.063 }, cheek: { x: 0.148, y: -0.034, out: 0.016 }, chin: -0.152 } },
  buds: [[0.95, 0.2, 0.028], [-0.5, 0.262, 0.023], [-1.15, -0.05, 0.026], [1.24, -0.1, 0.022], [2.4, 0.1, 0.03]], skin: { tile: 1.9, tint: [0.74, 0.69, 0.635], dirt: 1, dimple: 1, belt: [-0.205, 0.07, 0.4] },
  look: { lash: 0.0115, brow: 1.05, brown: '#4b2a15', iris: 0.78, dye: [0.12, 0.048, 0.015] }, leg: 0.15, middle: 0.302, arm: 0.212, palm: 0.114, thick: 0.037, hip: 0.085, shoulder: [0.226, -0.098, 0.05], foot: 0.056,
};
const MUMMY = {
  shape: { a: 0.43, b: 0.352, deep: 0.92, k: 0.14, full: 2.06, bend: -0.03, lumps: [[1.2, -0.35, 0.6, 0.07], [-1.3, -0.4, 0.55, 0.08], [2.6, 0.3, 0.6, 0.07], [-2.3, 0.1, 0.5, -0.05], [-0.95, 0.72, 0.4, 0.04], [1.35, 0.42, 0.42, -0.06], [3.0, -0.5, 0.5, 0.06]],
    face: { eye: { x: 0.106, y: 0.118, w: 0.064, up: 0.06, low: 0.046, ball: [0.079, 0.082, 0.071], turn: 0.24 }, nose: { y: 0.05, w: 0.027, out: 0.024 }, mouth: { y: -0.036, w: 0.066 }, cheek: { x: 0.165, y: 0.02, out: 0.018 }, chin: -0.112 } },
  buds: [[-0.62, 0.3, 0.026], [1.16, 0.18, 0.026], [-1.3, 0.02, 0.028], [2.5, 0.2, 0.03], [-2.3, 0.1, 0.03]], skin: { tile: 1.7, tint: [0.88, 0.755, 0.64], dirt: 0.12, dimple: 0, belt: [-0.12, 0.08, 0.34] },
  look: { lash: 0.0185, under: 1, brow: 0.8, brown: '#38200f', iris: 0.76, dye: [0.085, 0.034, 0.012], lip: [0.56, 0.13, 0.1] }, leg: 0.17, middle: 0.392, arm: 0.42, palm: 0.108, thick: 0.038, hip: 0.1, shoulder: [0.318, -0.085, 0.045], foot: 0.06,
};

export class Spud {
  /** `kind`: 'aloo' or 'mummy'. */
  constructor(set, kind) {
    const S = kind === 'mummy' ? MUMMY : ALOO, mother = kind === 'mummy', shape = this.shape = new Shape(S.shape), L = S.leg, M = S.middle, ankle = 0.036, half = (L - ankle) / 2, hw = S.hip, a = S.arm / 2, lr = S.thick * 1.2, u = this.u = bodyNumbers(shape, { ...S.skin, buds: S.buds.map(([f, y, r]) => [...shape.on(f, y).toArray(), r]) });
    const turn = new THREE.Group(), group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group(), spud = new THREE.Group(); set.add(turn); turn.add(group); group.add(hips); hips.position.y = L; hips.add(body); spud.position.y = M; body.add(spud);
    // Arms and legs of the same skin, each one soft piece that bends.
    const legs = [-1, 1].map((s) => {
      const pivot = new THREE.Group(), knee = new THREE.Group(), shoe = new THREE.Group(); pivot.position.set(s * hw, 0, 0); knee.position.y = -half; shoe.position.y = -half; const m = finished([{ geometry: turned([[lr * 1.5, 0.05], [lr * 1.35, 0.01], [lr * 1.08, -half * 0.6], [lr, -half], [lr * 1.0, -half * 1.5], [lr * 0.92, -half * 2.05], [0.0005, -half * 2.2]], { across: 14, rows: 9 }), color: '#ffffff' }]); m.userData.limb = { joint: knee, y: -half, soft: 0.022 }; pivot.add(m);
      // A small bare foot: a soft pad, a heel, five round toes.
      const F = S.foot, foot = new THREE.SphereGeometry(1, 16, 11), p = foot.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 0.62 + 0.16 * z, top = y > 0 ? 0.62 - 0.26 * Math.max(0, z) : 0.5; p.setXYZ(i, x * w * F, Math.max(-ankle, y * top * F - 0.006), z * F * 1.08 + F * 0.42); } foot.computeVertexNormals(); const toes = Array.from({ length: mother ? 0 : 5 }, (_, i) => { const k = i / 4, x = s * mix(-0.56, 0.6, k) * F, r = F * mix(0.24, 0.155, k); return { geometry: new THREE.SphereGeometry(r, 7, 5), matrix: place(x, -ankle + r * 0.92, F * (1.5 - 0.3 * k - 0.1 * Math.abs(k - 0.3))), color: '#fff' }; }); shoe.add(finished([{ geometry: foot, color: '#fff' }, ...toes]));
      pivot.add(knee); knee.add(shoe); pivot.userData = { knee, foot: shoe }; hips.add(pivot); return pivot;
    });
    const arms = [-1, 1].map((s) => {
      const shoulder = new THREE.Group(), elbow = new THREE.Group(), r = S.thick; shoulder.position.set(s * S.shoulder[0], M + S.shoulder[1], S.shoulder[2]); elbow.position.y = -a; const m = finished([{ geometry: turned([[0.0005, 0.04], [r * 0.9, 0.032], [r * 1.22, 0.008], [r * 1.12, -a * 0.35], [r * 0.98, -a * 0.8], [r * 0.96, -a], [r * 1.0, -a * 1.25], [r * 0.86, -a * 1.65], [S.palm * 0.2, -a * 1.93], [S.palm * 0.19, -a * 2.1]], { across: 14, rows: 14 }), color: '#fff' }]); m.userData.limb = { joint: elbow, y: -a, soft: 0.03 }; shoulder.add(m, elbow); body.add(shoulder); return { shoulder, elbow, s };
    });
    this.stuff = skinStuff(u); this.limbStuff = skinStuff({ ...u, limb: { value: 1 } }); const limbs = fuse(group, {}); for (const m of limbs.meshes) { m.material = this.limbStuff; m.removeFromParent(); }
    // What they wear.
    const wear = (joint, parts, casts = true) => joint.add(finished(parts.flat(), { casts })), dressed = new THREE.Group(); dressed.position.y = M; body.add(dressed); this.tails = [];
    if (!mother) { const tails = this.tails = [new THREE.Group(), new THREE.Group()], round = [], ends = scarf(shape, round, tails); wear(dressed, round, false); tails.forEach((t, i) => { dressed.add(t); wear(t, [ends[i]]); }); }
    else {
      const { skirt, over } = sari(shape, L, M), swing = this.robe = new THREE.Group(); swing.position.y = M; body.add(swing); wear(swing, skirt, false); { const low = -M - L + 0.03, shade = new THREE.Mesh(new THREE.CylinderGeometry(shape.b * 0.86, shape.b * 0.84, -low - shape.a * 0.4, 20, 1).translate(0, (low - shape.a * 0.4) / 2, 0), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); shade.userData = { castShadow: true, receiveShadow: false }; this.shade = shade; } wear(dressed, over, false);
      this.bangles = arms.map((arm) => { const g = new THREE.Group(); arm.elbow.add(g); g.position.y = -a * 0.72; return g; }); this.jingle = 0; for (const g of this.bangles) for (let i = 0; i < 4; i += 1) wear(g, [{ geometry: new THREE.TorusGeometry(S.thick * (0.93 + 0.03 * some(i, 3)), 0.0034, 5, 16), matrix: place(0, -a * (0.085 * i - 0.12), 0, { rx: Math.PI / 2 + 0.14 * (some(i, 4) - 0.5) }), color: i === 1 ? GOLD : SILVER, kind: i === 1 ? 'brass' : 'steel' }], false);
      // A bindi, and the jasmine in her hair.
      shape.on(0, 0.205, 0.0015, P); shape.on(0, 0.205, 0.05, Q); const m = new THREE.Matrix4().lookAt(Q, P, new THREE.Vector3(0, 1, 0)); m.setPosition(P.x, P.y, P.z); dressed.add(finished([{ geometry: new THREE.SphereGeometry(0.0125, 14, 8).scale(1, 1, 0.3), matrix: m, color: '#b3121f', kind: 'satin' }], { casts: false }));
      this.hair = hairOf(shape, u.glow); wear(dressed, this.hair.flowers, false);
    }
    const clothes = fuse(group, {}); if (this.shade) this.robe.add(this.shade); if (this.hair) dressed.add(this.hair.mesh); for (const m of limbs.meshes) group.add(m); this.skinOf = { meshes: [...limbs.meshes, ...clothes.meshes], sync() { limbs.sync(); clothes.sync(); }, dispose() { limbs.dispose(); clothes.dispose(); } };
    this.arms = arms.map((arm) => { const h = cardHand(S.palm, arm.s, '#c08a55', '#c08a55'); h.group.position.y = -a; h.hand.scale.set(1.16, 1.02, 1.3); arm.elbow.add(h.group); for (const m of h.skinOf.meshes) m.material = this.limbStuff; return { ...arm, hand: h.group, inner: h.hand, digits: h.digits, skinOf: h.skinOf }; });
    // The potato itself, its shadow, its face, its sprout.
    this.skin = new THREE.Mesh(shape.body(), this.stuff); this.skin.userData = { castShadow: false, receiveShadow: true }; spud.add(this.skin, shape.core()); this.face = new Face(spud, shape, u, this.stuff, S.look);
    if (!mother) { const top = this.crown = new THREE.Group(); shape.on(0.3, shape.a * 0.975, -0.006, P); top.position.copy(P); spud.add(top); this.sprout = new Sprout(top, { tall: 0.135 }); }
    this.light = { value: 1 }; const dummy = new THREE.Group(); Object.assign(this, { turn, group, hips, body, spud, dressed, legs, head: dummy, swing: new THREE.Group(), plaits: [], skirt: null, spec: { dress: 'spud' }, seed: mother ? 2.7 : 1.4, set, kind, even: true, leg: L, middle: M, half, ankle, hipWide: hw, torso: 0.3, R: 0.2, wide: 0.2, reach: S.arm, thick: S.thick, upper: a, palm: S.palm, tall: L + M + shape.a, eyesHigh: L + M + S.shape.face.eye.y, feet: [0, 1].map(() => ({ x: 0, y: 0, z: 0, tip: 0 })) });
    this.rest();
  }

  /** Standing, hands loose. Each act moves what it needs. */
  rest() {
    const { leg: L, middle: M } = this; this.turn.position.set(0, L + M, 0); this.turn.rotation.set(0, 0, 0, 'YXZ'); this.group.position.set(0, -L - M, 0); this.hips.position.set(0, L * 0.98, 0); this.hips.rotation.set(0, 0, 0); this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0); this.body.scale.set(1, 1, 1);
    for (const f of this.feet) Object.assign(f, { x: 0, y: 0, z: 0, tip: 0 }); this.arms.forEach((arm, i) => { arm.shoulder.rotation.set(-0.12, 0, arm.s * 0.46); arm.elbow.rotation.set(this.kind === 'mummy' ? -1.15 : -0.45, 0, -arm.s * 0.22); arm.hand.rotation.set(-0.05, -arm.s * 1.1, 0); arm.hand.position.set(0, -this.upper, 0); fingers(this, i, 'soft'); });
    this.mood = { look: [0, 0], lids: [0, 0], wide: 0, joy: 0.35, brow: [0, 0], knit: 0, damp: 0, happy: 0, mouth: { open: 0, wide: 0.2, up: 0.6, round: 0, pout: 0, quiver: 0, skew: 0 } }; this.leaf = { x: 0, z: 0, droop: 0, up: 1, curl: 0 }; this.flow = { x: 0, y: 0, z: 0 }; this.blush = 1; this.jingle = 0;
  }
  stand(x, y, z, yaw = 0) { this.turn.position.set(x, y + this.leg + this.middle, z); this.turn.rotation.set(0, yaw, 0, 'YXZ'); }
  /** Volume stays: lower is wider. `k` below 0 is pressed down, above 0 stretched. */
  press(k) { const y = 1 + k, w = 1 / Math.sqrt(y); this.body.scale.set(w, y, w); }
  /** All that hangs on him goes after him; the face is written. Call it last. */
  finish(T) {
    const { flow, leaf } = this; this.tails.forEach((t, i) => { const h = t.userData.home; t.rotation.set(h.x - flow.z * 0.9 - Math.max(0, -flow.y) * 0.8 + 0.03 * Math.sin(T * 1.7 + i), h.y, h.z + flow.x * 0.9 + 0.03 * Math.sin(T * 1.3 + i * 2) + flow.y * (i ? 0.5 : -0.5), 'YXZ'); }); this.bangles?.forEach((g, i) => { if (g.userData.laid) { g.userData.laid = false; return; } g.position.set(0, -this.upper * 0.72, 0); g.rotation.set(0.1 * Math.sin(T * 1.9 + i) + this.jingle * 0.42 * Math.sin(T * 25 + i), this.jingle * 0.5 * Math.sin(T * 17), this.jingle * 0.4 * Math.cos(T * 22 + i * 2)); g.position.y = -this.upper * (0.72 + 0.12 * this.jingle * Math.sin(T * 25 + 1)); }); if (this.robe) { this.robe.rotation.set(-flow.z * 0.16, 0, flow.x * 0.16); }
    this.sprout?.show({ x: leaf.x - flow.z * 0.8, z: leaf.z - flow.x * 0.8, droop: leaf.droop, up: leaf.up * (1 + 0.12 * Math.max(-0.6, Math.min(0.8, -flow.y))), curl: leaf.curl }); this.u.blush.value = this.blush; this.face.show(this.mood); this.skinOf.sync();
  }
  lit(color) { this.face.eyeU.lit.value.copy(color); }
  dispose() { this.face.dispose(); this.sprout?.dispose(); this.skinOf.dispose(); for (const a of this.arms) a.skinOf.dispose(); this.turn.removeFromParent(); this.stuff.dispose(); this.limbStuff.dispose(); }
}
export { Sprout };
