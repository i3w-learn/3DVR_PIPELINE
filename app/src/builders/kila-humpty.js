/**
 * Humpty Dumpty himself: a real egg, as tall as a small child's chest, with a
 * living face (kila-shell.js, kila-face.js), good clothes and small deft hands.
 *
 * He is made like the people of jadu-folk.js and is moved with the same calls
 * (`palmTo`, `armTo`, `fingers`, `settle`, `stride`): his hips are where the legs
 * begin, his `body` is the egg with all it wears, and it turns, nods and leans as
 * one, for an egg has no neck. `turn` is what he is carried by: its place is the
 * MIDDLE of him, so that he can tumble head over heels round it.
 *
 * Loose things are his own too: the bow tie that flies off (`tie`), and the two
 * parts of the piece that breaks out of the shell (`bits`).
 */
import { thin } from './kila-thin.js';
import { as, finished, fuse, KINDS, prints, softBox, turned } from './finish-kit.js';
import { cardHand, fingers, palmTo } from './jadu-folk.js';
import { dressOf } from './jadu-dress.js';
import { net } from './jadu-face.js';
import { place } from './terrain.js';
import { clamp01, mix, smooth, TAU } from './sawan-stuff.js';
import { EGG, holeShape, onEgg, pieceShapes, round, shellNumbers, shellShape, shellStuff } from './kila-shell.js';
import { Face } from './kila-face.js';

/** Velvet: dark where one looks at it, bright at its rim. */
KINDS.velvet ??= { layer: 0, tile: 0.09, rough: 0.96, metal: 0, fuzz: 1.15, bump: 0.35, grain: 0.22 };
KINDS.leather ??= { layer: 5, tile: 0.12, rough: 0.42, metal: 0, fuzz: 0.08, bump: 0.35, grain: 0.35 };
const near = (a, b) => { const d = a - b; return d - Math.round(d); };
prints({
  // Small gold flowers woven into the velvet.
  kilaButi: (u, v) => { let a = 0; for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]]) { const dx = near(u, x), dy = near(v, y), r = Math.hypot(dx, dy), t = Math.atan2(dy, dx); a = Math.max(a, smooth((0.085 + 0.045 * Math.cos(t * 5 + 1.57) - r) / 0.02) * (r < 0.03 ? 0 : 1), smooth((0.018 - r) / 0.012)); a = Math.max(a, smooth((0.012 - Math.abs(dx + 0.02 * Math.sin(dy * 40))) / 0.008) * (dy < -0.08 && dy > -0.17 ? 1 : 0)); } const k = 0.86 + 0.14 * Math.sin(u * 180) * Math.sin(v * 180); return [0.9 * k, 0.68 * k, 0.28 * k, a * 0.95]; },
  kilaDots: (u, v) => { const r = Math.min(Math.hypot(near(u, 0.25), near(v, 0.25)), Math.hypot(near(u, 0.75), near(v, 0.75))); return [1, 0.9, 0.62, smooth((0.085 - r) / 0.02)]; },
});

/** His measures: how long his legs are, where the middle of the egg is over the hips, his arm and his hand. */
export const LEG = 0.205, MIDDLE = 0.252, ARM = 0.262, PALM = 0.108;
export const TALL = LEG + MIDDLE + EGG.a;
const TEAL = '#0c5a5c', GOLD = '#e0a63c', PLUM = '#5a2438', LINEN = '#fbf1df', TIE = '#e2571f', TAN = '#9a5a2c';
const P = new THREE.Vector3(), Q = new THREE.Vector3(), A = new THREE.Vector3(), Q0 = new THREE.Quaternion();

/* ------------------------------------------------------------ what he wears -- */

/** The upper edge of the waistcoat at angle `f` from the front: a neck cut to a point, two shoulders, and a hollow for each arm. */
const hem = (f) => { const a = Math.abs(Math.atan2(Math.sin(f), Math.cos(f))); const v = mix(-0.166, -0.098, smooth(a / 0.62) ** 0.85), arm = 0.052 * Math.exp(-(((a - 1.5) / 0.36) ** 2)); return mix(v, -0.052, smooth((a - 0.55) / 0.5)) - arm; };
/** Its lower edge, with two short points in front. */
const foot = (f) => { const a = Math.abs(Math.atan2(Math.sin(f), Math.cos(f))); return -0.222 - 0.016 * Math.max(0, 1 - Math.abs(a - 0.2) / 0.22) + 0.004 * smooth((a - 0.5) / 0.6); };
const over = (f, k) => 0.0085 + 0.0045 * Math.sin(Math.PI * k) + 0.002 * Math.sin(f * 9 + 2 * k) * smooth((Math.abs(f) - 0.6) / 0.5) * k;

function waistcoat() {
  const parts = [], rows = 7, cols = 54, open = 0.012, at = (i, j) => { const f = open + (j / cols) * (TAU - 2 * open), top = hem(f), low = foot(f), k = clamp01((i - 1) / (rows - 2)), rolled = i === 0 || i === rows; onEgg(f, mix(top, low, k), rolled ? 0.0012 : over(f > Math.PI ? f - TAU : f, k), P); return [P.x, P.y, P.z]; };
  parts.push({ geometry: net(rows, cols, at, { spread: [1.44, 0.15] }), color: TEAL, kind: 'velvet', print: { of: 'kilaButi', w: 0.05, h: 0.05 } });
  // Gold cord along every edge.
  const cord = (points, r = 0.0032, closed = false) => ({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed), Math.round(points.length * 1.15), r, 5, closed), color: GOLD, kind: 'silk' }), edge = (of, n, a0, a1, k) => Array.from({ length: n + 1 }, (_, i) => { const f = mix(a0, a1, i / n); return onEgg(f, of(f), over(f, k) + 0.0008, new THREE.Vector3()); });
  parts.push(cord(edge(hem, 44, 0.012, TAU - 0.012, 0)), cord(edge(foot, 44, 0.012, TAU - 0.012, 1)));
  for (const s of [-1, 1]) parts.push(cord(Array.from({ length: 5 }, (_, i) => onEgg(s * 0.012, mix(hem(0), foot(0), i / 4), over(0, i / 4) + 0.001, new THREE.Vector3())), 0.0024));
  // Two small pockets, and brass buttons.
  for (const s of [-1, 1]) parts.push(cord(Array.from({ length: 5 }, (_, i) => onEgg(s * mix(0.36, 0.62, i / 4), -0.19 - 0.004 * Math.sin((i / 4) * Math.PI), 0.0135, new THREE.Vector3())), 0.0026));
  for (let i = 0; i < 3; i += 1) { const y = -0.176 - 0.0175 * i; onEgg(0.045, y, 0.0125, P); onEgg(0.045, y, 0.05, Q); Q0.setFromUnitVectors(A.set(0, 1, 0), Q.sub(P).normalize()); parts.push({ geometry: turned([[0, 0.0036], [0.0034, 0.0032], [0.0052, 0.0016], [0.0054, 0], [0.0044, -0.002]], { across: 9, rows: 4 }), matrix: new THREE.Matrix4().compose(P.clone(), Q0.clone(), new THREE.Vector3(1, 1, 1)), color: '#f0bb4a', kind: 'brass' }); }
  return parts;
}
/** The shirt in the neck of the waistcoat, with fine tucks, and a soft collar with two points. */
function shirt() {
  const parts = [], g = net(4, 26, (i, j) => { const f = ((j / 26) * 2 - 1) * 0.66, k = i / 4, top = -0.111 + 0.018 * (f / 0.66) ** 2, y = mix(top, Math.min(top - 0.004, hem(f) - 0.012), k); onEgg(f, y, 0.0028 + 0.0012 * Math.cos(f * 62) * smooth((0.42 - Math.abs(f)) / 0.1), P); return [P.x, P.y, P.z]; }, { spread: [0.28, 0.08] }); parts.push({ geometry: g, color: LINEN, kind: 'fine' });
  for (const s of [-1, 1]) {
    // One leaf of the collar: from the back of its fold down to the point.
    const leaf = (i, j) => { const k = j / 9, r = i / 5, f = s * mix(0.03, 0.74, k), top = -0.106 + 0.024 * k ** 1.6, long = mix(0.03, 0.017, k) + 0.014 * Math.exp(-(((k - 0.3) / 0.16) ** 2)), y = top - long * Math.abs(r * 2 - 1 < 0 ? 0 : r * 2 - 1); const up = r < 0.5; onEgg(f + s * 0.05 * (up ? 0 : (r - 0.5) * 2) * Math.exp(-((k / 0.35) ** 2)), up ? top - 0.014 * (1 - r * 2) : y, up ? 0.001 + 0.008 * r * 2 : 0.0092 - 0.0012 * (r - 0.5), P); return [P.x, P.y, P.z]; };
    parts.push({ geometry: net(5, 9, leaf, { spread: [0.16, 0.05] }), color: '#fffaf0', kind: 'fine', shade: [0.94, 1.02] });
  }
  return parts;
}
/** The bow: two soft loops drawn in at the knot, two short ends. Its middle is 0; it hangs on by itself. */
function bow() {
  const parts = [], silk = (geometry, shade = [0.86, 1.08]) => ({ geometry, color: TIE, kind: 'silk', shade, print: { of: 'kilaDots', w: 0.022, h: 0.022 } });
  for (const s of [-1, 1]) {
    parts.push(silk(net(7, 14, (i, j) => { const k = i / 7, a = (j / 14) * TAU, wide = 0.0095 + 0.0175 * smooth(k / 0.75) - 0.004 * smooth((k - 0.8) / 0.2), thick = (0.0068 + 0.0075 * Math.sin(Math.PI * Math.min(1, k * 1.05)) ** 0.8) * (k > 0.97 ? 0.35 : 1), pleat = 0.0022 * Math.cos(a * 5) * (1 - smooth(k / 0.6)), x = s * (0.004 + 0.056 * Math.sin(k * Math.PI * 0.5) ** 0.9), c = Math.cos(a), q = Math.sin(a), e = 2.6, r = (Math.abs(c) ** e + Math.abs(q) ** e) ** (-1 / e); return [x, r * q * (wide + pleat) + 0.0035 * k, r * c * (thick + pleat) * -s * -1 + 0.004 * k - 0.012 * k * k]; }, { ring: true, spread: [0.09, 0.06] })));
    parts.push(silk(net(5, 6, (i, j) => { const k = i / 5, u = (j / 6) * 2 - 1, w = 0.007 + 0.0085 * k; return [s * (0.006 + 0.024 * k) + u * w * 0.9, -0.004 - 0.04 * k - (Math.abs(u)) * 0.007 * (k > 0.9 ? 1 : 0), -0.004 + 0.0025 * Math.cos(u * 4.5) * k - 0.006 * k]; }, { spread: [0.03, 0.045] }), [0.8, 1]));
  }
  parts.push(silk(turned([[0.0005, 0.0125], [0.0075, 0.0105], [0.0098, 0.003], [0.0094, -0.004], [0.0074, -0.0105], [0.0005, -0.0125]], { across: 14, rows: 9, folds: 6 }))); return parts;
}
/** The seat of the trousers: the lower end of the egg in cloth. */
const seat = () => ({ geometry: turned([[round(-0.2) + 0.0045, -0.2], [round(-0.214) + 0.006, -0.214], [round(-0.232) + 0.011, -0.232, 0.006], [round(-0.25) + 0.015, -0.25, 0.008], [round(-0.275) + 0.02, -0.277], [0.075, -0.302], [0.0005, -0.31]], { across: 30, rows: 8, folds: 10 }), color: PLUM, kind: 'cloth', shade: [0.8, 1.02] });

/** Where the bow sits when it is where it should be. */
export const TIED = (() => { const p = onEgg(0, -0.121, 0.017); return [p.x, p.y + MIDDLE, p.z]; })();

export class Humpty {
  constructor(set) {
    const L = LEG, ankle = 0.05, half = (L - ankle) / 2, hw = 0.074, a = ARM / 2, lr = 0.03, u = this.u = shellNumbers();
    const turn = new THREE.Group(), group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group(), egg = new THREE.Group(); set.add(turn); turn.add(group); group.add(hips); hips.position.y = L; hips.add(body); egg.position.y = MIDDLE; const wear = (joint, parts, casts = true) => { const list = parts.flat(); if (list.length) joint.add(finished(list, { casts })); };
    // On the egg.
    const dressed = new THREE.Group(); dressed.position.y = MIDDLE; body.add(dressed); wear(dressed, [...waistcoat(), ...shirt(), seat()], false); wear(dressed, [{ geometry: turned(Array.from({ length: 13 }, (_, i) => { const y = EGG.a * Math.cos((i / 12) * Math.PI); return [Math.max(0.0005, round(y) * 0.86), y * 0.9]; }), { across: 14, rows: 8 }), matrix: place(0, 0, -0.03), color: '#2a120c' }]);
    // Legs: short trousers over the knee, stockings, shoes.
    const shoes = dressOf({ leg: 0.3, torso: 0.3, wide: 0.14, dress: 'shirt', shoes: 'slip', shoe: TAN, top: TAN, skin: TAN }, { R: 0.1, q: 0.72, lr, half, ankle, footR: 0.05, ar: 0.03, a, wr: 0.02 });
    const legs = [-1, 1].map((s) => {
      const pivot = new THREE.Group(), knee = new THREE.Group(), shoe = new THREE.Group(); pivot.position.set(s * hw, 0, 0); knee.position.y = -half; shoe.position.y = -half;
      const limb = (parts, soft) => { const m = finished(parts); m.userData.limb = { joint: knee, y: -half, soft }; pivot.add(m); };
      limb([{ geometry: turned([[0.0005, 0.045], [lr * 0.9, 0.03], [lr, -half * 0.5], [lr * 0.97, -half], [lr * 1.06, -half * 1.35], [lr * 0.9, -half * 1.75], [lr * 0.84, -half * 2.02], [0.0005, -half * 2.1]], { across: 12, rows: 10 }), color: '#f6e7c9', kind: 'cloth', shade: [0.9, 1.03] }], 0.02);
      const line = [[0.03, 0.05], [0.064, 0.02], [0.066, -half * 0.55, 0.03], [0.0625, -half * 1.05, 0.04], [0.06, -half * 1.27, 0.03], [0.05, -half * 1.27], [0.046, -half * 1.05]]; limb([{ geometry: turned(line, { across: 20, rows: 10, folds: 5 }), color: PLUM, kind: 'cloth', shade: [0.86, 1.04] }, { geometry: turned(line, { from: -half * 0.98, to: -half * 1.24, off: 0.0035, across: 20, rows: 2, folds: 5 }), color: '#7a3650', kind: 'cloth' }], 0.024);
      const S = shoes.leg(s).foot, room = new THREE.Box3(), one = new THREE.Box3(); for (const q of S) { q.geometry.computeBoundingBox(); one.copy(q.geometry.boundingBox); if (q.matrix) one.applyMatrix4(q.matrix); room.union(one); }
      // The shoe is open below: a sole of leather with a stitched edge and a small heel closes it.
      const mid = room.getCenter(new THREE.Vector3()), big = room.getSize(new THREE.Vector3()), sole = (k, y, h, z = 0, l = 1) => ({ geometry: new THREE.CylinderGeometry(1, 0.96, h, 20), matrix: new THREE.Matrix4().makeScale((big.x / 2) * k, 1, (big.z / 2) * k * l).setPosition(mid.x, room.min.y + y, mid.z + z), kind: 'leather' }); wear(shoe, [{ ...sole(0.95, 0.003, 0.01), color: '#7a4a28' }, { ...sole(0.84, -0.001, 0.006), color: '#8f5a32' }, { ...sole(0.62, -0.003, 0.01, -big.z * 0.24, 0.7), color: '#4d2c18' }], false); wear(shoe, S.filter((p) => !p.fine).map((p) => ({ ...p, kind: p.kind === 'plastic' ? 'leather' : p.kind }))); wear(shoe, [...S.filter((p) => p.fine), { geometry: softBox(0.03, 0.021, 0.006, 0.002, 1), matrix: place(0, -0.0085, 0.052, { rx: -0.72 }), color: '#f0bb4a', kind: 'brass' }, { geometry: softBox(0.018, 0.01, 0.007, 0.002, 1), matrix: place(0, -0.0085, 0.0528, { rx: -0.72 }), color: '#6d3c1c', kind: 'leather' }], false);
      pivot.add(knee); knee.add(shoe); pivot.userData = { knee, foot: shoe }; hips.add(pivot); return pivot;
    });
    // Arms: full sleeves of linen, gathered at the wrist, and the hands.
    const arms = [-1, 1].map((s) => {
      const shoulder = new THREE.Group(), elbow = new THREE.Group(); shoulder.position.set(s * 0.217, MIDDLE - 0.088, 0.018); elbow.position.y = -a;
      const sleeve = finished([{ geometry: turned([[0.0005, 0.036], [0.02, 0.032], [0.036, 0.012, 0.03], [0.0385, -a * 0.35, 0.045], [0.0375, -a * 0.8, 0.05], [0.036, -a * 1.05, 0.05], [0.037, -a * 1.4, 0.055], [0.0355, -a * 1.72, 0.06], [0.025, -a * 1.88, 0.05], [0.0185, -a * 1.93], [0.0005, -a * 1.94]], { across: 22, rows: 19, folds: 6 }), color: LINEN, kind: 'fine', shade: [0.92, 1.03] }]); sleeve.userData.limb = { joint: elbow, y: -a, soft: 0.034 }; shoulder.add(sleeve, elbow); body.add(shoulder);
      const h = cardHand(PALM, s, '#d79f74', '#fffaf0'); h.group.position.y = -a; elbow.add(h.group); return { shoulder, elbow, hand: h.group, inner: h.hand, digits: h.digits, s, skinOf: h.skinOf };
    });
    const skinOf = fuse(group, { shades: [[0, L + 0.02, 0, 0.16, 0.7]] });
    // The shell, its hole, the face.
    this.stuff = shellStuff(u); body.add(egg); this.shell = new THREE.Mesh(shellShape(), this.stuff); this.hole = new THREE.Mesh(holeShape(), this.stuff); for (const m of [this.shell, this.hole]) { m.userData.castShadow = false; m.userData.receiveShadow = false; egg.add(m); } this.hole.visible = false; this.face = new Face(egg, u, this.stuff);
    this.tie = finished(bow()); this.tie.position.set(...TIED); body.add(this.tie); this.bits = pieceShapes().map((g) => { const m = new THREE.Mesh(g, this.stuff); m.userData.castShadow = true; m.userData.receiveShadow = true; m.visible = false; set.add(m); return m; });
    const dummy = new THREE.Group(); Object.assign(this, {
      turn, group, hips, body, egg, legs, arms, skinOf, head: dummy, swing: new THREE.Group(), plaits: [], skirt: null, spec: { dress: 'egg' }, seed: 1.4, set,
      leg: L, half, ankle, hipWide: hw, torso: 0.26, R: 0.2, wide: 0.2, reach: ARM, upper: a, palm: PALM, front: 0.24, eyesHigh: LEG + MIDDLE + 0.09, feet: [0, 1].map(() => ({ x: 0, y: 0, z: 0, tip: 0 })),
    }); // The shell and the face need few triangles. His clothes lie close on each other and tear when they have too few: all of them while he is alone with the children, some less in the crowd.
    const clothes = new Set(skinOf.meshes); this.turn.traverse((m) => { if (m.isMesh && m.geometry.index && !clothes.has(m) && m.geometry.index.count > 600) m.geometry.setIndex(thin(m.geometry, 0.42)); });
    const sets = [...clothes].map((m) => { const g = m.geometry, fine = g.index; g.setIndex(thin(g, 0.57)); const plain = g.index; g.setIndex(fine); return [g, fine, plain]; }); this.crowd = false; this.crowded = (yes) => { if (yes === this.crowd) return; this.crowd = yes; for (const [g, fine, plain] of sets) g.setIndex(yes ? plain : fine); };
    this.rest();
  }

  /** Standing, his hands loose beside him. Each act moves what it needs. */
  rest() {
    this.turn.position.set(0, LEG + MIDDLE, 0); this.turn.rotation.set(0, 0, 0); this.group.position.set(0, -LEG - MIDDLE, 0); this.hips.position.set(0, LEG * 0.985, 0); this.hips.rotation.set(0, 0, 0); this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0); this.body.scale.set(1, 1, 1); this.swing.scale.set(1, 1, 1);
    for (const f of this.feet) Object.assign(f, { x: 0, y: 0, z: 0, tip: 0 }); this.arms.forEach((arm, i) => { arm.shoulder.rotation.set(-0.12, 0, arm.s * 0.42); arm.elbow.rotation.set(-0.5, 0, -arm.s * 0.2); arm.hand.rotation.set(-0.05, -arm.s * 1.1, 0); fingers(this, i, 'soft'); });
    this.mood = { look: [0, 0], lids: [0, 0], wide: 0, joy: 0.3, brow: [0, 0], knit: 0, mouth: { open: 0, wide: 0.2, up: 0.6, round: 0 } };
  }
  /** Stand him at a place of the set, turned `yaw`. */
  stand(x, y, z, yaw = 0) { this.turn.position.set(x, y + LEG + MIDDLE, z); this.turn.rotation.set(0, yaw, 0, 'YXZ'); }
  /** Hands on where his waist would be: a small gentleman. */
  proud(much, only = [0, 1]) { for (const i of only) { const s = this.arms[i].s; palmTo(this, i, s * 0.215, MIDDLE - 0.185, 0.095, [-s * 0.55, -0.62, 0.62], [-s, 0.05, -0.62], { much, hold: 'give', off: 0.006 }); } }
  /** `crack`: 0 whole to 1 broken; `out`: the piece is gone. */
  broken(crack, out = crack > 0.12) { this.u.crack.value = crack; this.u.fallen.value = out ? 1 : 0; this.hole.visible = out; }
  light(color) { this.face.eyeU.lit.value.copy(color); }
  dispose() { this.face.dispose(); this.skinOf.dispose(); for (const a of this.arms) a.skinOf.dispose(); this.turn.removeFromParent(); for (const m of this.bits) m.removeFromParent(); this.u.cracks.value.dispose(); this.u.pores.value.dispose(); this.stuff.dispose(); }
}
