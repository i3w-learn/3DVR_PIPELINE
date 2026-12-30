/**
 * CHANDA MAMA himself: the kind uncle whose head is the moon (angna-moon.js) with
 * a living face (angna-face.js). He sits, always: on a small low cloud that
 * carries him, down the path of moonlight and wherever he likes. So a lap is
 * there for whoever wants it, and he can swing his feet to the song.
 *
 * He is made like the people of jadu-folk.js and is moved with the same calls
 * (`palmTo`, `armTo`, `fingers`): `body` is what bends, `head` turns and nods on
 * his collar, `shins` swing from the knees. Clothes: a kurta of white silk, a
 * silver flower woven in, with a broad silver border; over it a waistcoat of midnight
 * blue silk with fine silver stars, before which his light hands are well seen; narrow trousers with
 * folds at the ankle; shoes with a curled toe. Under the sleeve is a real arm, so
 * a sleeve can be rolled up (`rolled`).
 *
 * The shawl is silver-blue with a border of gold; its ends hang, and
 * stream behind him when he comes down (`air`).
 */
import { KINDS, finished, fuse, prints, softDot, sprites, turned } from './finish-kit.js';
import { cardHand, fingers } from './jadu-folk.js';
import { net } from './jadu-face.js';
import { Face, silver } from './angna-face.js';
import { Puffs } from './angna-cloud.js';
import { MOON, moonNumbers, moonShape, moonStuff } from './angna-moon.js';
import { TAU, U, clamp01, mix, quiet, smooth, some } from './angna-stuff.js';

KINDS.zari ??= { layer: 0, tile: 0.05, rough: 0.4, metal: 0.42, fuzz: 0.3, bump: 0.6, grain: 0.3 };
KINDS.leather ??= { layer: 5, tile: 0.12, rough: 0.42, metal: 0, fuzz: 0.08, bump: 0.35, grain: 0.35 };
const near = (a, b) => { const d = a - b; return d - Math.round(d); };
prints({
  // A small flower in silver thread, with two leaves.
  angnaButi: (u, v) => { let a = 0; for (const [x, y] of [[0.25, 0.28], [0.75, 0.78]]) { const dx = near(u, x), dy = near(v, y), r = Math.hypot(dx, dy), t = Math.atan2(dy, dx); a = Math.max(a, smooth((0.062 + 0.034 * Math.cos(t * 6) - r) / 0.018) * (r < 0.022 ? 0.2 : 1)); for (const s of [-1, 1]) { const p = dx * 0.8 - s * (dy + 0.13) * 0.6, q = dy + 0.13 + s * dx * 0.5; a = Math.max(a, smooth((1 - Math.hypot((dx - s * 0.05) / 0.045, (dy + 0.12 - Math.abs(dx) * 0.6) / 0.02)) / 0.4)); } } const k = 0.9 + 0.1 * Math.sin(u * 190) * Math.sin(v * 190); return [0.62 * k, 0.69 * k, 0.83 * k, a * 0.72]; },
  // Stars on the night: four-rayed ones, small ones, dust.
  angnaStars: (u, v) => { let a = 0; for (const [x, y, r] of [[0.24, 0.26, 0.085], [0.74, 0.72, 0.075], [0.7, 0.2, 0.042], [0.22, 0.76, 0.045]]) { const dx = Math.abs(near(u, x)), dy = Math.abs(near(v, y)); a = Math.max(a, smooth((1 - (Math.sqrt(dx / r) + Math.sqrt(dy / r))) / 0.18), smooth((r * 0.26 - Math.hypot(dx, dy)) / (r * 0.12))); } for (const [x, y] of [[0.48, 0.46], [0.96, 0.44], [0.46, 0.96], [0.94, 0.96]]) a = Math.max(a, 0.75 * smooth((0.017 - Math.hypot(near(u, x), near(v, y))) / 0.008)); return [0.8, 0.86, 1, a * 0.95]; },
  // The border: a row of leaves between two lines.
  angnaZari: (u, v) => { const n = 4, x = near(u * n, 0.5), leaf = smooth((1 - Math.hypot(x / 0.3, (v - 0.5) / 0.27)) / 0.25), vein = smooth((0.05 - Math.abs(x)) / 0.03) * leaf, line = Math.max(smooth((0.035 - Math.abs(v - 0.1)) / 0.02), smooth((0.035 - Math.abs(v - 0.9)) / 0.02)), dot = smooth((0.09 - Math.hypot(near(u * n, 0), (v - 0.5) * 1)) / 0.03), a = Math.max(leaf * (1 - 0.7 * vein), line, dot); return [0.3, 0.42, 0.66, a * 0.62]; },
});

/** His measures: how high the collar is over the seat, the middle of the head; his arm, his hand; the knees and the shins. */
export const COLLAR = 0.425, HEAD = COLLAR + MOON * 0.94, ARM = 0.5, PALM = 0.138, KNEE = [0.105, 0.0, 0.325], SHIN = 0.3;
const SILK = '#ccd4e9', ZARI = '#9db1dc', SKIN = '#ebc9a2', CRIMSON = '#a02b43', GOLD = '#e0a63c', NIGHT = '#141d4e', CORD = '#c9d4ee';
const FLAT = 0.88, SPOT = new THREE.Vector3();

/** The kurta below the belt as it lies when he sits: over the thighs, down over the knees in front; on the cloud beside and behind him. `a`: round him, 0 is the front; `k`: from the belt to the hem. */
const WAY = [[0, 0.1, 0.178], [0.16, 0.076, 0.2], [0.4, 0.074, 0.27], [0.62, 0.066, 0.335], [0.76, 0.038, 0.378], [0.88, -0.035, 0.396], [1, -0.115, 0.398]];
const along = (k, c) => { let j = 0; while (j < WAY.length - 2 && k > WAY[j + 1][0]) j += 1; const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((o) => WAY[Math.max(0, Math.min(WAY.length - 1, j + o))][c]), t = clamp01((k - WAY[j][0]) / (WAY[j + 1][0] - WAY[j][0])); return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3); };
function lapAt(a, k, off = 0) {
  const ang = Math.abs(a), front = 1 - smooth((ang - 0.78) / 0.75), s = Math.sin(a), c = Math.cos(a), wide = 0.205;
  // In front: across the two thighs, a soft hollow between them.
  const X = s * mix(wide, 0.262, smooth(k / 0.5)) * 1.12, dip = -0.026 * Math.exp(-((X / 0.05) ** 2)) * smooth((k - 0.15) / 0.3), roundX = -0.075 * smooth((Math.abs(X) - 0.15) / 0.12) * smooth((k - 0.1) / 0.35), fold = 0.006 * Math.cos(a * 17 + 1) * k * k + 0.004 * Math.cos(a * 9);
  const fy = along(k, 1) + dip * (1 - smooth((k - 0.8) / 0.2) * 0.4) + roundX + off * (k < 0.7 ? 1 : 0.2), fz = along(k, 2) - 0.05 * (X / 0.26) ** 4 + dip * 0.4 * smooth((k - 0.7) / 0.2) + fold + off * (k < 0.7 ? 0.2 : 1);
  // Beside and behind: down to the cloud and out on it.
  const r = mix(wide, 0.3, k ** 0.8) + off, sy = 0.1 - 0.17 * smooth(k / 0.62) + 0.012 * Math.cos(a * 11) * k, sx = s * r * (1 + 0.03 * Math.cos(a * 11) * k), sz = c * r * FLAT;
  return [mix(sx, X, front), mix(sy, fy, front), mix(sz, fz, front)];
}
function kurta() {
  const line = [[0.078, COLLAR + 0.004], [0.094, COLLAR - 0.018], [0.13, COLLAR - 0.034], [0.178, COLLAR - 0.058], [0.2, COLLAR - 0.1], [0.203, COLLAR - 0.17, 0.004], [0.212, 0.17, 0.006], [0.216, 0.11, 0.01], [0.212, 0.05, 0.012], [0.19, 0.0]], parts = [], back = (from) => (at, a, b) => Math.max(at[a * 3 + 2], at[b * 3 + 2], at[a * 3 + 5], at[b * 3 + 5]) < from, flat = (g) => { g.scale(1, 1, FLAT); g.computeVertexNormals(); return g; }, buti = { of: 'angnaButi', w: 0.085, h: 0.085 };
  /* what the waistcoat hides is not made, nor anybody's back: nobody sees it */ parts.push({ geometry: turned(line, { across: 40, rows: 9, folds: 12, from: COLLAR + 0.0039, to: COLLAR - 0.165 }).scale(1, 1, FLAT), color: SILK, kind: 'silk', print: buti, shade: [0.93, 1.02] });
  // A standing collar and the strip with the buttons, both of silver; the strip follows the chest.
  parts.push({ geometry: turned([[0.1, COLLAR + 0.012], [0.106, COLLAR - 0.004], [0.108, COLLAR - 0.03], [0.1, COLLAR - 0.036]], { across: 30, rows: 5 }).scale(1, 1, 0.95), color: ZARI, kind: 'zari', print: { of: 'angnaZari', w: 0.17, h: 0.05 } });
  parts.push({ geometry: flat(turned(line, { from: COLLAR - 0.03, to: 0.155, span: 0.34, off: 0.0045, across: 6, rows: 12 })), color: ZARI, kind: 'zari', print: { of: 'angnaZari', w: 0.075, h: 0.075 } });
  for (let i = 0; i < 2; i += 1) { const y = COLLAR - 0.075 - 0.047 * i, r = [0.197, 0.206][i]; parts.push({ geometry: turned([[0, 0.0055], [0.0055, 0.0046], [0.0082, 0.002], [0.0082, -0.001]], { across: 9, rows: 4 }), matrix: new THREE.Matrix4().makeRotationX(Math.PI / 2 - 0.05).setPosition(0, y, r * FLAT + 0.006), color: '#f2f4fb', kind: 'steel' }); }
  // The waistcoat: midnight blue silk with fine silver stars, a deep V at the throat, silver cord round every edge, four silver buttons.
  const R = (y) => { let k = 0; while (k < line.length - 2 && y < line[k + 1][1]) k += 1; const [a, b] = [line[k], line[k + 1]]; return mix(a[0], b[0], smooth(clamp01((a[1] - y) / (a[1] - b[1])))); }, topOf = (a) => COLLAR - 0.045 - 0.075 * (1 - smooth(Math.abs(a) / 0.62)) ** 1.15, HEM = 0.082, coat = (a, y, off) => { const r = R(y) + off + 0.006 * smooth((0.16 - y) / 0.08); return [Math.sin(a) * r, y - 0.02 * Math.exp(-((a / 0.3) ** 2)) * smooth((0.13 - y) / 0.05), Math.cos(a) * r * FLAT]; };
  parts.push({ geometry: net(11, 44, (i, j) => { const a = ((j / 44) * 2 - 1) * Math.PI; return coat(a, mix(topOf(a), HEM, i / 11), 0.0115); }, { spread: [1.32, 0.29], skip: back(-0.14) }), color: NIGHT, kind: 'silk', print: { of: 'angnaStars', w: 0.132, h: 0.132 }, shade: [0.86, 1.12] });
  const cord = (fn, steps, r = 0.0036, color = CORD) => { const pts = Array.from({ length: steps + 1 }, (_, i) => new THREE.Vector3(...fn(i / steps))); parts.push({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps, r, 5), color, kind: 'zari' }); };
  cord((k) => { const a = (k * 2 - 1) * 1.75; return coat(a, topOf(a), 0.0125); }, 30, 0.0042); cord((k) => { const a = (k * 2 - 1) * 1.75; return coat(a, HEM, 0.0125); }, 22, 0.0042); cord((k) => coat(0.03, mix(topOf(0) - 0.002, HEM, k), 0.0125), 5, 0.0026);
  for (let i = 0; i < 5; i += 1) { const y = COLLAR - 0.14 - 0.037 * i, [x, , z] = coat(-0.012, y, 0.0125); parts.push({ geometry: turned([[0, 0.0085], [0.007, 0.0072], [0.0115, 0.003], [0.0115, -0.001]], { across: 11, rows: 4 }), matrix: new THREE.Matrix4().makeRotationX(Math.PI / 2 - 0.05).setPosition(x, y, z), color: '#f0f3fb', kind: 'steel' }); }
  // Below the belt.
  const cols = 46, rows = 13, lap = net(rows, cols, (i, j) => lapAt(((j / cols) * 2 - 1) * Math.PI, i / rows), { spread: [1.7, 0.5], skip: back(-0.17) }); parts.push({ geometry: lap, color: SILK, kind: 'silk', print: buti, shade: [0.86, 1.02] });
  parts.push({ geometry: net(2, cols, (i, j) => lapAt(((j / cols) * 2 - 1) * Math.PI, mix(0.865, 1.004, i / 2), 0.004), { spread: [1.9, 0.065], skip: back(-0.17) }), color: ZARI, kind: 'zari', print: { of: 'angnaZari', w: 0.12, h: 0.065 } });
  // What closes him below.
  parts.push({ geometry: new THREE.SphereGeometry(0.2, 18, 8), matrix: new THREE.Matrix4().makeScale(1, 0.45, 0.9).setPosition(0, -0.01, 0.02), color: '#d8d6d2', kind: 'silk' });
  return parts;
}

/** His head is larger than the measures say: a moon is great. */
const GREAT = 1.24;

export class Mama {
  constructor(set) {
    const u = this.u = moonNumbers(U.spots, U.fires), a = ARM / 2, turn = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), ball = new THREE.Group(); set.add(turn); turn.add(body); body.add(head); head.position.y = COLLAR - 0.02; ball.position.y = HEAD - COLLAR + 0.02; head.add(ball); head.scale.setScalar(GREAT);
    const wear = (joint, parts, casts = false) => { const m = finished(parts, { casts }); joint.add(m); return m; };
    body.add(...[kurta()].map((p) => finished(p, { casts: false })));
    // What throws his shadow: plain balls in him.
    wear(body, [{ geometry: new THREE.SphereGeometry(0.19, 12, 8), matrix: new THREE.Matrix4().makeScale(1, 1.2, 0.85).setPosition(0, 0.2, 0), color: SILK }], true); wear(head, [{ geometry: new THREE.SphereGeometry(MOON * 0.96, 16, 10), matrix: new THREE.Matrix4().setPosition(0, HEAD - COLLAR + 0.02, -0.01), color: SILK }], true);
    const hair = silver(ball);
    // Shins: they hang from the knees. Narrow silk with folds at the ankle, and the shoe.
    const shins = [-1, 1].map((s) => {
      const g = new THREE.Group(); g.position.set(s * KNEE[0], KNEE[1], KNEE[2]); turn.add(g); const rings = Array.from({ length: 9 }, (_, i) => [0.043 - 0.0012 * i + 0.0021 * (i % 2) + 0.0012 * Math.sin(i * 2.3), -SHIN * (0.62 + 0.042 * i)]);
      wear(g, [{ geometry: turned([[0.0005, 0.05], [0.05, 0.036], [0.062, 0], [0.06, -SHIN * 0.2], [0.057, -SHIN * 0.42], [0.048, -SHIN * 0.58], ...rings, [0.03, -SHIN * 1.02], [0.0005, -SHIN * 1.04]], { across: 12, rows: 30 }), color: '#efece4', kind: 'silk', shade: [0.82, 1.03] }], true);
      const foot = new THREE.Group(); foot.position.y = -SHIN; g.add(foot);
      // The shoe: a low slipper with a long toe that curls up and back, gold thread on red.
      const shoe = net(16, 14, (i, j) => { const k = i / 16, q = (j / 14) * TAU, heel = -0.062, toe = 0.128, z = mix(heel, toe, k), w = 0.043 * Math.sin(Math.PI * Math.min(1, 0.1 + k * 0.92)) ** 0.62 * (k > 0.62 ? 1 - 0.72 * smooth((k - 0.62) / 0.38) : 1), up = k > 0.78 ? 0.062 * ((k - 0.78) / 0.22) ** 2 : 0, top = 0.03 + 0.012 * Math.exp(-(((k - 0.5) / 0.2) ** 2)) - 0.016 * smooth((k - 0.7) / 0.3), c = Math.cos(q), n = Math.sin(q), open = k > 0.1 && k < 0.5 && n > 0.2 ? -0.018 * smooth((n - 0.2) / 0.5) : 0; return [c * w, -0.062 + up + (n > 0 ? n * (top + open) : n * 0.012), z - (k > 0.92 ? 0.012 * (k - 0.92) / 0.08 : 0)]; }, { ring: true, spread: [0.2, 0.22] });
      wear(foot, [{ geometry: shoe, color: CRIMSON, kind: 'silk', shade: [0.8, 1.05] }, { geometry: new THREE.TorusGeometry(0.034, 0.0042, 5, 22), matrix: new THREE.Matrix4().makeRotationX(Math.PI / 2 - 0.12).scale(new THREE.Vector3(1, 1.42, 1)).setPosition(0, -0.031, -0.008), color: GOLD, kind: 'zari' }, { geometry: new THREE.SphereGeometry(0.0085, 8, 6), matrix: new THREE.Matrix4().setPosition(0, 0.0, 0.112), color: GOLD, kind: 'brass' }, { geometry: turned([[0.0005, 0.004], [0.011, 0.003], [0.014, 0], [0.0005, -0.001]], { across: 12, rows: 3, folds: 6 }), matrix: new THREE.Matrix4().makeRotationX(0.42).setPosition(0, -0.0245, 0.062), color: GOLD, kind: 'brass' }], true);
      g.userData.foot = foot; return g;
    });
    // Arms: a wide sleeve to the elbow, the arm in it, and the lower half of the sleeve, which can be pushed up.
    const arms = [-1, 1].map((s) => {
      const shoulder = new THREE.Group(), elbow = new THREE.Group(), cuff = new THREE.Group(); shoulder.position.set(s * 0.174, COLLAR - 0.112, 0.0); elbow.position.y = -a; body.add(shoulder);
      const top = finished([{ geometry: turned([[0.0005, 0.05], [0.036, 0.042], [0.056, 0.014], [0.0605, -a * 0.35, 0.02], [0.059, -a * 0.75, 0.03], [0.0575, -a, 0.03], [0.058, -a * 1.16, 0.03], [0.05, -a * 1.2]], { across: 18, rows: 12, folds: 5 }), color: SILK, kind: 'silk', print: { of: 'angnaButi', w: 0.085, h: 0.085 }, shade: [0.9, 1.02] }]); top.userData.limb = { joint: elbow, y: -a, soft: 0.045 }; shoulder.add(top, elbow);
      wear(elbow, [{ geometry: turned([[0.0005, 0.03], [0.036, 0.01], [0.037, -a * 0.25], [0.034, -a * 0.6], [0.026, -a * 0.9], [0.021, -a * 1.02], [0.0005, -a * 1.05]], { across: 12, rows: 10 }), color: SKIN, kind: 'skin' }]);
      cuff.position.y = -a * 0.04; elbow.add(cuff); wear(cuff, [{ geometry: turned([[0.052, 0.02], [0.0575, -a * 0.1, 0.03], [0.0615, -a * 0.45, 0.06], [0.067, -a * 0.86, 0.055], [0.058, -a * 0.86, 0.03], [0.05, -a * 0.5]], { across: 18, rows: 11, folds: 5 }), color: SILK, kind: 'silk', print: { of: 'angnaButi', w: 0.085, h: 0.085 }, shade: [0.9, 1.02] }, { geometry: turned([[0.0636, -a * 0.66, 0.033], [0.068, -a * 0.88, 0.035]], { across: 18, rows: 2, folds: 5 }), color: ZARI, kind: 'zari', print: { of: 'angnaZari', w: 0.1, h: 0.05 } }]);
      const h = cardHand(PALM, s, SKIN, SILK); h.group.position.y = -a; return { shoulder, elbow, cuff, hand: h.group, inner: h.hand, digits: h.digits, s, skinOf: h.skinOf };
    });
    // The hands come after the body is made one: they are figures of their own, and inside it their fingers would be stiff.
    this.skinOf = fuse(turn, { shades: [[0, HEAD, 0, MOON * 0.98, 0.72]] }); for (const arm of arms) arm.elbow.add(arm.hand); for (const m of this.skinOf.meshes) m.userData.receiveShadow = false; for (const arm of arms) for (const m of arm.skinOf.meshes) m.userData.receiveShadow = false;
    this.stuff = moonStuff(u); this.moon = quiet(new THREE.Mesh(moonShape(), this.stuff)); ball.add(this.moon); this.face = new Face(ball, u, this.stuff, hair);
    Object.assign(this, { set, turn, group: turn, body, head, ball, arms, shins, upper: a, palm: PALM, reach: ARM, torso: COLLAR, wide: 0.2, front: 0.2, R: MOON, even: true, spec: {}, seed: 2.2 });
    this.scarf = this.shawl(); body.add(this.scarf); this.puffs = new Puffs(48, { order: 3 }); this.near = new Puffs(24, { order: 5 }); this.halo = sprites(4, softDot(), { order: 2, glow: 1 }); set.add(this.halo.mesh, this.puffs.mesh, this.near.mesh); this.rest();
  }
  /** Sitting at ease: hands on the knees. */
  rest() {
    this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0); this.body.scale.set(1, 1, 1); this.head.rotation.set(0, 0, 0); this.head.scale.setScalar(GREAT); this.turn.scale.setScalar(1); this.shins.forEach((g) => { g.rotation.set(0.1, 0, 0); g.userData.foot.rotation.set(0, 0, 0); });
    this.arms.forEach((arm, i) => { arm.shoulder.rotation.set(-0.2, 0, arm.s * 0.3); arm.elbow.rotation.set(-0.7, 0, -arm.s * 0.2); arm.hand.rotation.set(0, -arm.s * 1.1, 0); fingers(this, i, 'soft'); }); this.rolled = 0; this.air = 0; this.far = 0;
    this.mood = { look: [0, 0], lids: [0, 0], wide: 0, joy: 0.72, glee: 0, brow: [0.15, 0.15], knit: -0.45, mouth: { open: 0, wide: 0.25, up: 0.9, round: 0 } };
  }
  /** The shawl: a long strip; `at` gives the line it lies on, and which way is across. */
  shawl() {
    const rows = 44, cols = 5, n = (rows + 1) * (cols + 1), g = new THREE.BufferGeometry(), uv = [], index = []; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) uv.push(j / cols, i / rows); for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = i * (cols + 1) + j, b = a + cols + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.userData = { rows, cols };
    const m = new THREE.MeshLambertMaterial({ color: '#8fa9dd', side: THREE.DoubleSide, transparent: true, depthWrite: true, emissive: '#31457f', emissiveIntensity: 0.32 }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { spots: U.spots, beat: U.beat }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vStrip;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvStrip = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vStrip; uniform sampler2D spots; uniform float beat;').replace('#include <color_fragment>', `#include <color_fragment>
  { float e = min(vStrip.x, 1.0 - vStrip.x) * 0.15, end = min(vStrip.y, 1.0 - vStrip.y) * 1.7, n = texture2D(spots, vec2(vStrip.x * 0.35, vStrip.y * 1.9 - beat * 0.008)).r, weave = 0.93 + 0.07 * sin(vStrip.y * 900.0) * sin(vStrip.x * 90.0); diffuseColor.rgb *= (0.8 + 0.34 * n) * weave;
  // A border of gold: a band with a row of small lozenges, and a fringe of light at the two ends.
  float band = max(smoothstep(0.002, 0.004, e) * smoothstep(0.0185, 0.0165, e), smoothstep(0.012, 0.016, end) * smoothstep(0.085, 0.08, end)), q = abs(fract((e < end * 0.4 ? vStrip.y * 62.0 : vStrip.x * 7.0)) - 0.5) + abs((e < end * 0.4 ? (e - 0.0102) / 0.012 : (end - 0.048) / 0.05)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.86, 0.52, 0.13), vec3(1.0, 0.8, 0.36), smoothstep(0.5, 0.36, q)), band);
  diffuseColor.a = smoothstep(0.0, 0.0022, e) * smoothstep(0.0, 0.01, end); if (diffuseColor.a < 0.05) discard; }`); }; m.customProgramCacheKey = () => 'angna-shawl';
    const mesh = quiet(new THREE.Mesh(g, m)); mesh.renderOrder = 4; return mesh;
  }
  /** Lay the shawl anew. `clock` moves its ends; `air`: how much it streams behind him. */
  drape(clock) {
    const g = this.scarf.geometry, p = g.getAttribute('position'), { rows, cols } = g.userData, P = new THREE.Vector3(), Q = new THREE.Vector3(), air = this.air, LINE = [[-0.2, -0.05, 0.42], [-0.19, 0.06, 0.4], [-0.178, 0.118, 0.31], [-0.165, 0.2, 0.216], [-0.168, 0.335, 0.13], [-0.16, 0.392, 0.01], [0, 0.418, -0.145], [0.16, 0.392, 0.01], [0.168, 0.335, 0.13], [0.165, 0.2, 0.218], [0.18, 0.118, 0.32], [0.195, 0.05, 0.408], [0.21, -0.085, 0.43]];
    const pts = LINE.map(([x, y, z], i) => { const free = Math.max(0, Math.abs(i - 6) - 3) / 3, s = i < 6 ? -1 : 1, w = 0.012 * Math.sin(clock * 1.7 + i * 1.1) * free; return new THREE.Vector3(x + w + air * s * free * (0.3 + 0.05 * Math.sin(clock * 6 + i)), y + air * free * (0.62 + 0.07 * Math.sin(clock * 7.3 + i * 1.7)), z + 0.6 * w + air * free * (-0.5 + 0.07 * Math.sin(clock * 8.1 + i * 2.1))); }), line = this.line ??= new THREE.CatmullRomCurve3(pts, false, 'centripetal'); line.points = pts;
    for (let i = 0; i <= rows; i += 1) { const t = i / rows; line.getPoint(t, P); const m = Math.abs(t - 0.5) * 2, s = Math.sign(t - 0.5), wide = 0.058 + 0.018 * smooth((m - 0.5) / 0.5) + 0.02 * air * m; /* across: over the shoulders it lies from the neck outwards, in front it hangs flat to who looks */ const flat = smooth((m - 0.42) / 0.22), out = Q.set(mix(s * 0.35, 1, flat) * (m < 0.12 ? 0.15 : 1), mix(-0.72, 0.05 * s, flat), mix(m < 0.3 ? -0.55 : 0.1, 0, flat)).normalize(); for (let j = 0; j <= cols; j += 1) { const c = (j / cols) * 2 - 1, wave = 0.013 * Math.cos(c * 6.5 + 0.6) * (0.4 + 0.6 * flat) + 0.012 * (1 - c * c); p.setXYZ(i * (cols + 1) + j, P.x + out.x * c * wide * (flat > 0.5 ? 1 : 1), P.y + out.y * c * wide + (1 - flat) * wave, P.z + out.z * c * wide + flat * wave); } }
    p.needsUpdate = true; g.computeVertexNormals();
  }
  /** After the pose: the face, the shawl, the cloud under him. `size`: how large the cloud is; `lit`: his own light. */
  finish(clock, { cloud = 1, dim = 1 } = {}) {
    for (const arm of this.arms) { const k = smooth(this.rolled); arm.cuff.scale.set(1 + 0.12 * k, mix(1, 0.56, k), 1 + 0.12 * k); }
    const small = mix(1, 0.004, smooth(this.far)); this.body.scale.multiplyScalar(small); this.head.scale.divideScalar(small); this.head.position.y = (COLLAR - 0.02) ; for (const g of this.shins) g.scale.setScalar(small); this.scarf.visible = small > 0.5; { const f = this.full ?? 0, c = this.chew ?? 0; this.u.full.value.set(f * (0.7 + 0.3 * c), f * (0.7 - 0.3 * c)); this.set.getWorldPosition(this.u.home.value); } this.u.far.value = smooth((this.far - 0.6) / 0.4) * 0.55; this.face.twirl = this.twirl; this.face.show(this.mood); this.drape(clock); this.skinOf.sync(); const { puffs, near: close, turn, halo } = this, o = turn.position, S = turn.scale.x, c = Math.cos(turn.rotation.y), s = Math.sin(turn.rotation.y); puffs.begin(); close.begin(); halo.begin();
    // The light round his head.
    if (dim > 0.01) { const h = this.ball.getWorldPosition(SPOT); this.set.worldToLocal(h); dim *= mix(0.16, 1, smooth((h.z + 3.7) / 1.5)); /* a wall close behind him would burn white */ const b = 1 + 0.03 * Math.sin(clock * 1.1); halo.add(h.x - s * 0.25 * S, h.y, h.z - 0.3 * S, 3.5 * S * b, 3.5 * S * b, '#8fb2ff', 0.29 * dim, 0); halo.add(h.x - s * 0.25 * S, h.y, h.z - 0.27 * S, 2.0 * S * b, 2.0 * S * b, '#b9cbff', 0.3 * dim, 0); halo.add(h.x, h.y, h.z - 0.22 * S, 1.16 * S, 1.16 * S, '#ffe9bd', 0.5 * dim, 0); }
    if (cloud > 0.01) { const put = (to, x, y, z, w, h, light, dark, much, i, warm = 0) => { const b = 1 + 0.025 * Math.sin(clock * 0.8 + i * 1.7); to.add(o.x + (x * c + z * s) * S, o.y + (y + 0.008 * Math.sin(clock * 0.9 + i)) * S, o.z + (z * c - x * s) * S, w * b * S * cloud, h * b * S * cloud, light, dark, much * dim * (1 - smooth((o.x + (x * c + z * s) * S - 1.16) / 0.22) * smooth((o.z + 4) / 1)), i * 1.37 + 0.2, { warm }); };
      for (let i = 0; i < 9; i += 1) { const k = i / 8 - 0.5; put(puffs, k * 1.12, -0.2 + 0.05 * Math.cos(k * 3), -0.24, 0.5, 0.36, '#a9bde8', '#3f5796', 0.95, i); }
      for (let i = 0; i < 11; i += 1) { const k = i / 10 - 0.5; put(puffs, k * 1.02, -0.05 + 0.13 * Math.cos(k * 3.1) * (0.5 + some(i, 701)), -0.2 + 0.06 * some(i, 702), 0.36 + 0.16 * some(i, 703), 0.32 + 0.12 * some(i, 705), '#f2f6ff', '#7f98d2', 0.96, i + 20, 0.05); }
      for (let i = 0; i < 9; i += 1) { const k = i / 8 - 0.5; put(puffs, k * 0.96, -0.19 + 0.02 * Math.cos(k * 9), 0.0, 0.36, 0.25, '#e3ebff', '#6880c0', 0.92, i + 31, 0.1); }
      for (let i = 0; i < 12; i += 1) { const side = i % 2 ? 1 : -1, q = Math.floor(i / 2) / 5; put(close, side * (0.37 + 0.2 * q), -0.12 + 0.06 * Math.sin(q * 3) + 0.05 * (some(i, 706) - 0.5), 0.1 - 0.08 * q, 0.25 + 0.09 * some(i, 704), 0.23 + 0.07 * some(i, 707), '#fbfcff', '#8ba2da', 0.9, i + 40, side > 0 ? 0.13 : 0.05); } }
    puffs.end(); close.end(); halo.end();
  }
  /** Where a place of his own is, in the set. */
  dispose() { this.face.dispose(); this.skinOf.dispose(); for (const a of this.arms) a.skinOf.dispose(); this.turn.removeFromParent(); this.puffs.dispose(); this.near.dispose(); this.halo.dispose(); this.scarf.geometry.dispose(); this.scarf.material.dispose(); this.u.moonMap.value.dispose(); this.stuff.dispose(); this.moon.geometry.dispose(); }
}
