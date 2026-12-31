/**
 * The two who walk to school in "Safe on the road": a girl of six in her checked school frock,
 * two plaits with red ribbons and a school bag on her back; and her grandfather in a white kurta and
 * a sleeveless jacket, white hair, a big white moustache and glasses, with an old walking stick.
 *
 * Here is what they are and what each of them can do: walk, wait, look, laugh, wave, point, hold
 * the other's hand, lean on the stick. What they do in each step is in sadak-acts.js, how a foot is
 * put down in sadak-walk.js. The people themselves (faces, hair, cloth, hands, joints) are those of
 * jadu-folk.js, with the last finish of the accepted lessons.
 *
 * FLOW. A step begins with both of them exactly as the last one left them: for the first second
 * each joint is mixed out of the last step going on.
 */
import { as, finished, softBox } from './finish-kit.js';
import { armBetween, armTo, blink, breathe, faceTo, fingers, glance, gripOf, look as show, palmAt, palmTo, person, rest, squash, turnHand, unmake, wave } from './jadu-folk.js';
import { net } from './jadu-face.js';
import { living } from './manghar-skin.js';
import { lighter, plainShadow, shadowOf } from './bhedbaada-light.js';
import { fringe } from './sawan-kids.js';
import { follow, neck, silver, underJacket, whiskers } from './sadak-hair.js';
import { TAU, after, blend, clamp, clamp01, during, mix, smooth } from './sadak-stuff.js';

const FLOW = 1.0, P = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion();
/** Who is who: 0 the girl, 1 her grandfather. A hand: 0 is somebody's own right one, 1 the left one. */
export const GIRL = 0, GRANDPA = 1, RIGHT = 0, LEFT = 1;

export const FOLK = [
  { pieces: 0.75, leg: 0.392, torso: 0.4, head: 0.224, wide: 0.134, arm: 0.335, dress: 'frock', shoes: 'strap', shoe: '#1d1a1c', sock: '#f7f3ea', hair: 'plaits', skin: '#b67d55', locks: '#20130e', top: '#4f86c4', bottom: '#4f86c4', trim: '#fdf8ee', ribbon: '#d8322f', sash: '#24467c', print: 'checks', printed: 0.075, bangles: true, seed: 0.9,
    face: { broad: 0.95, jaw: 0.15, chin: 0.066, lash: 1, eye: 0.213, tall: 1.13, slant: 0.045, brow: 0.026, arch: 0.066, browTilt: 0.045, iris: 'eyeWarm', nose: 0.094, noseWide: 0.075, mouth: 0.222, lip: '#c9605a', cheek: 0.066, softLips: true } },
  { pieces: 0.75, leg: 0.63, torso: 0.545, head: 0.214, wide: 0.186, arm: 0.54, dress: 'kurta', shoes: 'slip', shoe: '#6d3f24', hair: 'old', skin: '#bb865f', locks: '#eceef2', top: '#f1eadb', bottom: '#ebe3d2', trim: '#7d5a45', brows: '#e9ebf0', glasses: '#5b4634', seed: 3.1,
    face: { iris: 'eyeDark', eye: 0.168, tall: 1.05, eyeX: 0.35, eyeY: 0, slant: -0.09, nose: 0.17, noseWide: 0.096, noseLow: -0.22, bridge: 0.055, brow: 0.012, arch: 0.07, browLong: 0.2, browY: 0.27, ear: 0.24, cheek: 0.085, jaw: 0.07, chin: 0.1, broad: 0.93, long: 1.06, mouth: 0.25, mouthY: -0.52, shades: 'sadakGrandpa', lip: '#b8705c', softLips: true } },
];

/** How the fingers lie when two hands hold each other: as HANDS of jadu-folk.js. */
const HOLDS = {
  cane: { root: [1.3, 1.34, 1.36, 1.36], mid: [1.62, 1.66, 1.66, 1.62], fan: -0.012, thumb: [0.42, 1.3, 0.95] },
  his: { root: [1.2, 1.22, 1.24, 1.26], mid: [1.3, 1.32, 1.34, 1.36], fan: -0.01, thumb: [0.55, 1.25, 0.7] },
  hers: { root: [0.22, 0.24, 0.26, 0.28], mid: [1.5, 1.52, 1.54, 1.55], fan: 0, thumb: [0.75, 0.55, 0.35] },
};
function curl(who, i, to, much = 1) {
  const arm = who.arms[i], k = much >= 1 ? 1 : smooth(much); if (k <= 0) return;
  arm.digits.forEach(({ root, mid }, f) => { const thumb = f === 4, x = thumb ? 0 : -to.root[f], y = thumb ? -arm.s * to.thumb[1] : 0, z = arm.s * (thumb ? to.thumb[0] : (1.4 - f) * to.fan); root.rotation.set(mix(root.rotation.x, x, k), mix(root.rotation.y, y, k), mix(root.rotation.z, z, k)); mid.rotation.x = mix(mid.rotation.x, -(thumb ? to.thumb[2] : to.mid[f]), k); });
}
/** Out here the light is strong: a wet eye that looks aside would turn all white. Only its two small lights shine. */
function darkEyes(who) { for (const { geometry } of who.skinOf.meshes) { const m = geometry.getAttribute('made'); for (let i = 0; i < m.count; i += 1) if (Math.abs(m.getX(i) - 1) < 0.02 && Math.abs(m.getY(i) - 0.12) < 0.01) m.setY(i, 1); m.needsUpdate = true; } }
const ofHead = (who, j) => { for (let o = j; o; o = o.parent) if (o === who.head) return true; return false; };
/** A smile here is one of lips that lie on each other. */
export const look = (who, eyes, mouth, brow = mouth) => { const kind = (m) => (m === 'smile' ? 'soft' : m); show(who, eyes, kind(mouth), kind(brow)); if (mouth === 'smile') { const w = who.face.want; w.up += 0.034; w.out += 0.03; w.cheek = 0.8; w.brow0 += 0.022; w.brow1 += 0.022; } };

/** A band of cloth along a line [x, y, z]: `wide` across, lying on the body whose middle is the line x 0, z 0. */
function strap(line, wide, thick, color, kind = 'cloth') {
  const c = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p))), n = Math.max(6, line.length + 3); const N = new THREE.Vector3(), S = new THREE.Vector3(), T = new THREE.Vector3(), O = new THREE.Vector3();
  return { geometry: net(n, 6, (i, j) => { const k = i / n, p = c.getPoint(k); c.getTangent(k, T); N.set(p.x * 0.6, (p.y - 0.33) * (p.y > 0.33 ? 2.2 : 0), p.z).normalize(); S.crossVectors(T, N).normalize(); N.crossVectors(S, T).normalize(); const a = (j / 6) * TAU, x = Math.cos(a), y = Math.sin(a), q = (Math.abs(x) ** 4 + Math.abs(y) ** 4) ** -0.25; O.copy(p).addScaledVector(S, x * q * wide / 2).addScaledVector(N, y * q * thick / 2); return [O.x, O.y, O.z]; }, { ring: true, spread: [wide * 2, 0.5] }), color, kind, shade: [0.9, 1.05] };
}
/** Her school bag: soft, a little too big for her, with a flap, a front pocket, piping, a buckle and two straps; a small bell of brass hangs on it. */
function schoolBag(who) {
  const T = who.torso, w = 0.235, h = 0.27, d = 0.105, y = T * 0.55, z = -who.front - d / 2 - 0.006, red = '#d5472f', deep = '#a93220', cream = '#f7e6c4', at = (x, yy, zz, rx = 0, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, yy, zz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), new THREE.Vector3(1, 1, sz));
  const puffed = (g, much) => { const p = g.getAttribute('position'); g.computeBoundingBox(); const b = g.boundingBox; for (let i = 0; i < p.count; i += 1) { const x = p.getX(i) / b.max.x, v = p.getY(i) / b.max.y, k = p.getZ(i) / b.max.z; p.setZ(i, p.getZ(i) + Math.sign(k) * much * (1 - x * x) * (1 - v * v)); p.setX(i, p.getX(i) * (1 + 0.05 * (1 - v * v) - 0.06 * Math.max(0, v))); } g.computeVertexNormals(); g.userData.spread = [0.3, 0.3]; return g; };
  const parts = as('cloth',
    { geometry: puffed(softBox(w, h, d, 0.034, 2), 0.014), matrix: at(0, y, z), color: red, shade: [0.84, 1.04] },
    { geometry: puffed(softBox(w * 0.78, h * 0.4, 0.036, 0.016, 2), 0.012), matrix: at(0, y - h * 0.2, z - d / 2 - 0.012), color: '#e2603a', shade: [0.86, 1.05] },
    // The flap comes over the top and ends in a soft curve.
    { geometry: net(8, 12, (i, j) => { const u = j / 12 * 2 - 1, v = i / 8, x = u * w * 0.505 * (1 - 0.04 * v), over = v < 0.35 ? (v / 0.35) * Math.PI / 2 : Math.PI / 2, r = d / 2 + 0.013, long = Math.max(0, v - 0.35) / 0.65 * h * (0.52 - 0.12 * u ** 4); return [x, y + h / 2 - 0.022 + Math.cos(over) * 0.034 - long, z - Math.sin(over) * r - 0.012 * (1 - u * u) * smooth(v * 1.5)]; }, { spread: [w, h * 0.7] }), color: deep, shade: [0.86, 1.06] },
    { geometry: net(1, 12, (i, j) => { const u = j / 12 * 2 - 1; return [u * w * 0.486, y + h / 2 - 0.022 - h * (0.5 - 0.12 * u ** 4) - i * 0.016, z - d / 2 - 0.0155 - 0.012 * (1 - u * u)]; }, { spread: [w, 0.02] }), color: cream, shade: [0.96, 1.04] },
    ...[-1, 1].map((s) => strap([[s * 0.066, y + h * 0.4, z + d * 0.4], [s * 0.08, T * 1.0, -who.front * 0.72], [s * 0.088, T * 1.052, 0.0], [s * 0.088, T * 0.955, who.front * 0.86], [s * 0.086, T * 0.76, who.front * 1.02], [s * 0.092, T * 0.58, who.front * 0.8], [s * 0.113, T * 0.45, who.front * 0.2], [s * 0.105, T * 0.36, -who.front * 0.5], [s * 0.085, T * 0.3, z + d * 0.42]], 0.027, 0.008, deep)),
    strap([[-0.03, y + h * 0.48, z + 0.01], [-0.026, y + h * 0.6, z + 0.006], [0.026, y + h * 0.6, z + 0.006], [0.03, y + h * 0.48, z + 0.01]], 0.014, 0.008, deep));
  parts.push({ geometry: softBox(0.034, 0.028, 0.012, 0.005, 2), matrix: at(0, y + h / 2 - 0.022 - h * 0.47, z - d / 2 - 0.03), color: '#e3b54c', kind: 'brass' }, ...[-1, 1].map((s) => ({ geometry: softBox(0.034, 0.024, 0.01, 0.004, 1), matrix: at(s * 0.0875, T * 0.71, who.front * 0.965 + 0.006), color: '#e3b54c', kind: 'brass' })), { geometry: new THREE.SphereGeometry(0.013, 8, 6), matrix: at(w * 0.34, y - h * 0.02, z - d / 2 - 0.035), color: '#f0c55a', kind: 'brass' });
  const m = shadowOf(finished(parts, { casts: true }), 0.05); m.material = who.skinOf.meshes[0].material; who.body.add(m); return m;
}
/** The stick: dark polished wood, bent over at the top into a crook, a brass ring and a rubber foot. Its foot is the origin, it stands along +y; the crook looks along -z. */
const TALL = 0.8;
function stickOf() {
  const line = [[0, 0.02, 0], [0.002, 0.3, 0.002], [-0.002, 0.56, 0], [0, TALL - 0.085, 0], [0, TALL - 0.03, 0.006], [0, TALL, 0.04], [0, TALL - 0.004, 0.082], [0, TALL - 0.045, 0.106]].map((p) => new THREE.Vector3(p[0], p[1], p[2])), c = new THREE.CatmullRomCurve3(line), n = 26, S = new THREE.Vector3(1, 0, 0), T = new THREE.Vector3(), N = new THREE.Vector3();
  const parts = [{ geometry: net(n, 8, (i, j) => { const k = i / n, p = c.getPoint(k), a = (j / 8) * TAU, r = (0.0115 + 0.0035 * smooth((k - 0.5) / 0.4)) * (i === n ? 0.4 : 1) * (1 + 0.06 * Math.sin(k * 60)); c.getTangent(k, T); N.crossVectors(T, S).normalize(); return [p.x + Math.cos(a) * r, p.y + N.y * Math.sin(a) * r, p.z + N.z * Math.sin(a) * r]; }, { ring: true, spread: [0.08, 0.9] }), color: '#5b2f1b', kind: 'painted', shade: [0.85, 1.12] },
    { geometry: new THREE.CylinderGeometry(0.0155, 0.0155, 0.02, 10), matrix: new THREE.Matrix4().makeTranslation(0, TALL - 0.13, 0), color: '#e0b04a', kind: 'brass' }, { geometry: new THREE.CylinderGeometry(0.014, 0.017, 0.035, 10), matrix: new THREE.Matrix4().makeTranslation(0, 0.017, 0), color: '#26211f', kind: 'plastic' }];
  const m = finished(parts, { casts: true }), g = new THREE.Group(); g.add(m); return g;
}

export class Folk {
  constructor(set, specs = FOLK) {
    this.set = set; this.sec = this.sec.bind(this); this.both = specs.map((spec) => { const who = person(spec); if (spec.dress === 'kurta') underJacket(who); living(who); who.even = true; darkEyes(who); plainShadow(who, 0.07); { const hand = (j) => { for (let o = j; o; o = o.parent) if (who.arms.some((a) => a.hand === o)) return true; return false; }, face = (j) => ofHead(who, j) && !who.plaits?.includes(j); lighter(who, 0.012, (j) => !hand(j)); lighter(who, 0.019, (j) => hand(j) || face(j)); } who.even = true; set.add(who.group); return who; });
    this.held = []; this.at = new THREE.Vector3(); if (specs !== FOLK) return;
    this.fringe = fringe(this.both[GIRL]); this.silver = [silver(this.both[GRANDPA]), ...whiskers(this.both[GRANDPA]), neck(this.both[GRANDPA], FOLK[GRANDPA].skin)]; this.bag = schoolBag(this.both[GIRL]); this.stick = stickOf(); set.add(this.stick);
    this.joints = this.both.map((w) => [w.group, w.hips, w.body, w.head, w.swing, ...w.arms.flatMap((a) => [a.shoulder, a.elbow, a.hand, ...a.digits.flatMap((d) => [d.root, d.mid])])]);
    this.held = this.joints.map((l) => l.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }))); this.feet = [0, 1].map(() => [0, 1].map(() => ({ x: 0, y: 0, z: 0, tip: 0 }))); this.at = new THREE.Vector3(); this.cane = { x: 0, y: 0, z: 0, tx: 0, tz: 0, turn: 0 };
  }
  remove() { this.both.forEach(unmake); if (!this.fringe) return; this.fringe.geometry.dispose(); this.silver.forEach((m) => m.geometry.dispose()); this.bag.geometry.dispose(); }

  /** Both as they are at second `t` of step `i`. `world`: { origin(i), clock(i, t), lang, … }. */
  act(plan, i, t, world) {
    this.world = world; this.plan = plan; const last = t < FLOW ? world.origin(i) : null, k = smooth(t / FLOW); let had = null;
    if (last) { this.raw(plan, last.i, last.t + t); had = { ...this.cane }; this.joints.forEach((l, w) => { l.forEach((o, j) => { this.held[w][j].p.copy(o.position); this.held[w][j].q.copy(o.quaternion); }); this.both[w].feet.forEach((f, j) => Object.assign(this.feet[w][j], f)); }); }
    this.raw(plan, i, t);
    if (last) this.joints.forEach((l, w) => { if (this.held[w][0].p.distanceTo(l[0].position) > 0.8) return; const h = this.held[w]; l.forEach((o, j) => { if (j > 4 && (j - 5) % 13 < 3) return; o.position.lerpVectors(h[j].p, o.position, k); o.quaternion.copy(h[j].q.slerp(o.quaternion, k)); }); this.both[w].arms.forEach((arm, n) => { const j = 5 + 13 * n; armBetween(arm, h[j].q, h[j + 1].q, h[j + 2].q, k); }); this.both[w].feet.forEach((f, j) => { for (const n of ['x', 'y', 'z', 'tip']) f[n] = mix(this.feet[w][j][n], f[n], k); }); });
    if (had && Math.hypot(had.x - this.cane.x, had.z - this.cane.z) < 0.8) this.cane = blend(had, this.cane, k);
    this.stand();
  }
  raw(plan, i, t) {
    const step = this.step = plan.steps[i]; this.t = t; this.i = i; this.end = step.length; this.clock = this.world.clock(i, t); this.off = this.set.position; this.looks = [[], []]; this.late = []; this.lang = this.world.lang; this.free = [0.52, 0.5]; this.leans = 1; this.joined = 0; this.clasp = null; this.tap = [0, 0];
    this.both.forEach((who, w) => { rest(who); breathe(who, this.clock); blink(who, this.clock * (w ? 0.9 : 1.03) + w * 1.9, 'smile'); who.blink = this.awake(t) > 0.5 ? 0 : smooth((who.blink - 0.4) / 0.2); /* open or shut: a lid that stays half way looks sly */ look(who, 'open', 'smile'); this.go(w, this.world.way(w).at(this.clock, [-this.off.x, 0, 0.22 - this.off.z])); });
    this.world.play(this, step, t); for (const w of [0, 1]) this.gaze(w, this.looks[w]); for (const f of this.late) f(); this.prop(); this.grasp(1); if (this.joined > 0) this.clasp();
  }
  sec(v) { return typeof v === 'number' ? v : v?.[this.lang ?? this.world.lang] ?? v?.en ?? 0; }
  /** No blink on the great words. */
  awake(t) { let k = 0; for (const v of Object.values(this.step.at ?? {})) k = Math.max(k, during(t, this.sec(v) - 0.2, this.sec(v) + 0.7, 0.15)); return k; }

  /** Put one where the way says, each foot on its own spot, and let the body go with it. */
  go(w, p) {
    const who = this.both[w], g = who.group, c = Math.cos(p.turn), s = Math.sin(p.turn), old = w === GRANDPA; g.position.set(p.x, p.y, p.z); g.rotation.set(0, p.turn, 0); this.gone ??= []; this.gone[w] = p; p.feet.forEach((f, i) => { const dx = f.x - p.x, dz = f.z - p.z, to = who.feet[i]; to.x = dx * c - dz * s - (i ? 1 : -1) * who.hipWide; to.z = dx * s + dz * c; to.y = f.y - p.y; to.tip = f.tip * (old ? 0.7 : 1); });
    const m = p.much; if (m > 0) {
      const swing = (p.beat % 2 ? 1 : -1) * Math.cos(Math.PI * p.k), up = Math.sin(Math.PI * p.k), fast = clamp01((p.fast - 0.5) / 1.1), rel = p.way - p.turn, fore = Math.cos(rel), size = who.leg / 0.39;
      who.hips.position.y += (-0.03 + 0.032 * up) * m * (old ? 0.75 : 1) * size; who.body.rotation.x += (0.045 + 0.1 * fast) * m * Math.max(0.25, fore) * (old ? 0.7 : 1); who.body.rotation.y += 0.11 * swing * m * (old ? 0.6 : 1); who.head.rotation.y -= 0.08 * swing * m * (old ? 0.6 : 1); who.body.rotation.z += 0.03 * swing * m; who.hips.position.x -= 0.014 * size * (p.beat % 2 ? 1 : -1) * up * m;
      for (const arm of who.arms) { arm.shoulder.rotation.x += arm.s * swing * (old ? 0.3 : 0.45) * m; arm.elbow.rotation.x -= (0.25 + 0.5 * fast) * m; arm.shoulder.rotation.z += arm.s * 0.06 * m; }
    }
    // Nobody's arms hang like a doll's.
    const loose = 1 - m; if (loose > 0.01) for (const i of [0, 1]) { const q = i ? 1 : -1, b = Math.sin(this.clock * 1.9 + w * 0.8 + i * 1.7); palmTo(who, i, q * (who.wide + (old ? 0.085 : 0.1) + 0.008 * b), who.torso * (old ? 0.1 : 0.28) + 0.01 * b, (old ? 0.05 : 0.075) + 0.012 * Math.sin(this.clock * 1.3 + i * 2 + w), [q * 0.28, -0.8, 0.5], [-q * 0.75, -0.2, -0.1], { much: loose * 0.9, hold: 'soft' }); }
    if (old) { who.body.rotation.x += 0.045; who.head.rotation.x -= 0.03; }
  }
  /** Standing they are never still: a child shifts from foot to foot, an old man hardly. */
  sway(w, e, quick = 1) { if (e <= 0.01) return; const who = this.both[w], o = this.clock * (w === GRANDPA ? 1.05 : 2.3 * quick) + w * 0.5, s = Math.sin(o) * e * (w === GRANDPA ? 0.55 : 1); who.hips.position.x += 0.016 * s; who.hips.position.y -= 0.008 * (0.5 - 0.5 * Math.cos(o * 2)) * e; who.body.rotation.z -= 0.035 * s; who.body.rotation.y += 0.05 * Math.sin(o + 0.6) * e; who.head.rotation.z -= 0.03 * s; }
  /** A small hop on the spot from second `from`. */
  hop(w, t, from, high = 0.07, over = 0.36) { const who = this.both[w], k = (t - from) / over, down = during(t, from - 0.22, from + 0.05, 0.12) + 0.9 * during(t, from + over - 0.03, from + over + 0.28, 0.11); if (down > 0) squash(who, down * 0.9); if (k <= 0 || k >= 1) return; who.group.position.y += 4 * high * k * (1 - k); who.feet.forEach((f, i) => { f.y += 0.05 * Math.sin(Math.PI * k); f.tip += 0.45 * Math.sin(Math.PI * k) * (1 - k); f.z -= (0.03 + 0.02 * i) * Math.sin(Math.PI * k); }); }

  /* ---------------------------------------------------------- eyes -- */

  /** Targets: 'other', 'child', 'dog', or a place of the set. `list` is [target, weight]; the rest goes out over the street. */
  gaze(w, list = [], head = 0.86) {
    const who = this.both[w], o = this.both[1 - w].group.position, h = who.group.position, c = this.clock, { off } = this, at = [h.x + off.x, h.y + who.eyesHigh + off.y, h.z + off.z], dog = this.world.dog ?? [0.3, 0.4, -2];
    const way = (x, y, z) => { const dx = x - at[0], dy = y - at[1], dz = z - at[2]; return [Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))]; }; let [turn, up] = way(0.5 * Math.sin(c * 0.5 + w * 2), 1.4 + 0.2 * Math.sin(c * 0.37 + w), 0.6);
    for (const [what, e] of list) { if (e <= 0) continue; const [a, b] = way(...(what === 'other' ? [o.x + off.x, o.y + this.both[1 - w].eyesHigh + off.y, o.z + off.z + 0.1] : what === 'child' ? [0, 1.24, 0.2] : what === 'dog' ? [dog[0] + off.x, dog[1] + off.y, dog[2] + off.z] : [what[0] + off.x, what[1] + off.y, what[2] + off.z])), k = clamp01(e); turn += Math.atan2(Math.sin(a - turn), Math.cos(a - turn)) * k; up = mix(up, b, k); }
    // The head never goes so low that the face is lost: the eyes go the rest of the way.
    const put = (a) => [at[0] + Math.sin(turn) * Math.cos(a) * 2, at[1] + Math.sin(a) * 2, at[2] + Math.cos(turn) * Math.cos(a) * 2]; faceTo(who, ...put(clamp(up, -0.3, 0.5)), head, 0); who.head.rotation.x -= 0.75 * Math.max(0, who.body.rotation.x); this.show(w, this.free[w]); glance(who, ...put(up), 1);
  }
  /** However far one looks aside, the face stays to be read: the head turns no more than some 30 degrees from the child, and the eyes go the rest. */
  show(w, most = 0.52) {
    const who = this.both[w], g = who.group, to = Math.atan2(-this.off.x - g.position.x, 0.22 - g.position.z - this.off.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), base = g.rotation.y + who.hips.rotation.y + who.body.rotation.y, d = wrap(base + who.head.rotation.y - to), over = Math.abs(d) - most;
    if (over > 0) who.head.rotation.y = clamp(wrap(to + Math.sign(d) * (most + 0.05 * Math.tanh(over * 3)) - base), -1.15, 1.15);
  }
  /** With the back to the child: body and head go round to one side, `side` 1 to the child's right, -1 to its left, and the eyes go ahead. */
  aside(w, side, much = 1) { if (Math.abs(side) < 0.002) return; const who = this.both[w], g = who.group.position, far = much * (g.x + this.off.x < 0 === side < 0 ? 1.14 : 1) /* whoever stands on that side of the picture turns a little further: so his face is seen both times */, a = Math.PI - side * 2.0 * far, to = [g.x + Math.sin(a) * 4, who.eyesHigh - 0.05, g.z + Math.cos(a) * 4]; who.body.rotation.y -= 0.54 * side * far; who.hips.rotation.y -= 0.15 * side * far; this.late.push(() => { who.head.rotation.y = who.head.rotation.y * (1 - Math.min(1, Math.abs(side))) - 1.31 * side * far; who.head.rotation.z -= 0.05 * side; glance(who, to[0] + this.off.x, to[1] + this.off.y, to[2] + this.off.z, 1); }); }
  /** The head only, `turn` to its own left (+) or right, `up` a little raised. Hers to him is to her right. */
  turns(w, turn, up = 0) { if (Math.abs(turn) < 0.002 && Math.abs(up) < 0.002) return; const who = this.both[w], s = w === GIRL ? -1 : 1; this.late.push(() => { who.head.rotation.y += s * Math.abs(turn); who.head.rotation.x -= up; who.body.rotation.y += 0.12 * s * Math.abs(turn); const o = this.both[1 - w].group.position; glance(who, o.x + this.off.x, this.both[1 - w].eyesHigh + this.off.y, o.z + this.off.z, 0.8); }); }
  laugh(w, e = 1) { if (e > 0.35) look(this.both[w], 'open', 'laugh'); }
  /** The shoulders shake in a laugh. */
  shake(w, t, e) { if (e <= 0) return; const who = this.both[w]; who.body.position.y += 0.006 * Math.sin(t * 21 + w) * e; who.body.rotation.x += 0.02 * Math.sin(t * 10.5 + w) * e; who.head.rotation.x -= 0.07 * e; }
  nod(w, t, from, much = 1, times = 2) { const e = during(t, from, from + 0.42 * times + 0.2, 0.2) * much; if (e > 0) this.both[w].head.rotation.x += 0.13 * (0.5 - 0.5 * Math.cos((t - from) * TAU / 0.42)) * e; }

  /* --------------------------------------------------------- hands -- */

  /** A palm at a place of the set. */
  hand(w, i, [x, y, z], f, n, how) { palmAt(this.both[w], i, x + this.off.x, y + this.off.y, z + this.off.z, f, n, how); }
  /** Where a palm is, as the set counts. */
  palmOf(w, i, out = this.at, off = 0.012, along = 0.4) { gripOf(this.both[w], i, out, off, along); return out.sub(this.off); }
  wave(w, i, t, e = 1) { wave(this.both[w], i, t, e); }
  hurrah(w, i, t, e) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.2 + 0.03 * Math.sin(t * 9 + i)), who.torso * 1.36, 0.09, [s * 0.5, 1, 0.1], [0, 0.05, 1], { much: e, hold: 'open' }); }
  /** One finger at a place of the set. */
  point(w, i, to, e, far = 0.95) { if (e <= 0) return; const who = this.both[w], o = who.arms[i].shoulder.position, r = who.reach * far; who.body.updateWorldMatrix(true, false); P.set(to[0] + this.off.x, to[1] + this.off.y, to[2] + this.off.z); who.body.worldToLocal(P); P.sub(o).normalize(); P.z = Math.max(P.z, 0.12); P.normalize(); const way = [P.x, P.y, P.z]; armTo(who, i, o.x + way[0] * r, o.y + way[1] * r, o.z + way[2] * r, e); turnHand(who, i, way, [(i ? -1 : 1) * 0.55, -0.6, 0.2], e); fingers(who, i, 'one', e); }
  /** She greets while she walks past, turned aside: the open hand goes up on the side of the children, clear of her face, and moves from side to side. */
  greet(w, i, t, e, [x, y, z] = [0.37, 0.98, 0.07]) { if (e <= 0) return; const who = this.both[w], g = who.group, a = g.rotation.y + who.hips.rotation.y + who.body.rotation.y, c = Math.cos(a), s = Math.sin(a), to = Math.sin(t * 8.2), late = Math.sin(t * 8.2 - 0.75), local = (p, q, r) => [p * c - r * s, q, p * s + r * c]; this.hand(w, i, [g.position.x + x + 0.022 * to, g.position.y + who.leg + who.torso * y, g.position.z + z], local(0.16 + 0.34 * late, 1, 0.05), local(-0.08, 0.02, 1), { much: e, hold: 'open' }); }
  /** Her hand round the strap of her school bag, the thumb behind it: how a child stands who waits. */
  strap(i, e) { if (e <= 0) return; const who = this.both[GIRL], s = i ? 1 : -1; palmTo(who, i, s * 0.086, who.torso * 0.75, who.front * 1.0 + 0.014, [-s * 0.84, 0.5, 0.1], [-s * 0.12, -0.05, -1], { much: e, hold: 'stick', along: 0.46, off: 0.016 }); }
  /** His hand on her shoulder, light and kind. */
  shoulder(e) { if (e <= 0) return; const who = this.both[GIRL], g = who.group, y = g.rotation.y, c = Math.cos(y), s = Math.sin(y), x = -0.118, z = -0.03, up = g.position.y + who.leg + who.torso * 0.985; this.hand(GRANDPA, LEFT, [g.position.x + x * c + z * s, up + who.hips.position.y - who.leg, g.position.z - x * s + z * c], [0.75, -0.3, 0.5], [0.15, -1, -0.1], { much: e, hold: 'give', along: 0.55, off: 0.01 }); }
  /** An open palm held up before the chest: "stop". */
  halt(w, i, e) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.06), who.torso * 0.98, who.front + 0.2, [s * 0.12, 1, 0.05], [s * 0.1, 0, 1], { much: e, hold: 'flat' }); }
  thumb(w, i, e) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.1), who.torso * 0.94, who.front + 0.16, [-s * 0.9, 0.1, 0.5], [-s * 0.3, 0, -1], { much: e, hold: 'thumb' }); }
  /** A hand laid on something soft: `at` a place of the set, the palm down. */
  pat(w, i, at, e, f = [0, -0.35, 1]) { if (e <= 0) return; this.hand(w, i, at, f, [0, -1, -0.2], { much: e, hold: 'give' }); }
  /**
   * Their hands in each other: his `a`, hers `b`. His hand hangs down with its back to the children who look on; hers lies across
   * in it like a bar, palm to palm, his fingers come round it from below and his thumb over it; her fingers hold on to the rim of his hand.
   */
  hold(a, b, e, swing = 0, up = 0) {
    if (e <= 0) return; const cu = Math.cos(up), su = Math.sin(up); /* swung up, the two hands turn about the shoulders as one thing: the clasp stays as it is */ const list = [this.both[GIRL], this.both[GRANDPA]], [her, him] = list.map((who, w) => { const s = (w ? a : b) ? 1 : -1, y = who.group.rotation.y; return D.clone().set(who.group.position.x + Math.cos(y) * s * who.wide, who.group.position.y + who.leg + who.torso * 0.86, who.group.position.z - Math.sin(y) * s * who.wide); });
    const high = smooth(up / 1.9), at = P.clone().copy(her).lerp(him, mix(0.62, 0.72, high)); at.y = Math.min(him.y - 0.455 * cu + 0.03 * Math.abs(swing), her.y + 0.27); /* swung up they stay beside her face, never before it */ { const a = Math.atan2(her.x - him.x, her.z - him.z), ahead = 0.05 + 0.05 * swing + 0.3 * su * (1 - high) + 0.12 * high; at.x += 0.02 * swing - Math.cos(a) * ahead; at.z += Math.sin(a) * ahead; } /* a little before them, whichever way they go */
    // It is no further from either than their arms are long.
    for (const [from, who] of [[him, this.both[GRANDPA]], [her, this.both[GIRL]], [him, this.both[GRANDPA]], [her, this.both[GIRL]]]) { const far = at.distanceTo(from), most = who.reach * (who === this.both[GIRL] ? 0.92 : 0.93); if (far > most) at.sub(from).multiplyScalar(most / far).add(from); }
    this.grip = at; const A = D.clone().set(her.x - him.x, 0, her.z - him.z).normalize(), B = D.clone().set(-A.z, 0, A.x), small = this.both[GIRL].palm * this.both[GIRL].group.scale.x, big = this.both[GRANDPA].palm * this.both[GRANDPA].group.scale.x;
    for (const w of [0, 1]) {
      const who = this.both[w], y = who.group.rotation.y + who.hips.rotation.y + who.body.rotation.y, c = Math.cos(y), z = Math.sin(y), local = (p, q0, r0) => { const q = q0 * cu + r0 * su, r = r0 * cu - q0 * su, x = A.x * p + B.x * r, k = A.z * p + B.z * r; return [x * c - k * z, q, x * z + k * c]; };
      if (w) { this.hand(w, a, [at.x, at.y, at.z], local(0.22, -1, 0), local(0, 0, -1), { much: e, along: 0.5 - (0.22 * small) / big, off: 0.075 * small }); curl(who, a, HOLDS.his, e); } else { this.hand(w, b, [at.x, at.y, at.z], local(-1, 0.12, 0), local(0, 0, 1), { much: e, along: 0.34, off: -0.082 * small }); curl(who, b, HOLDS.hers, e); }
    }
  }

  /** The face comes back to the child, `k` of the way: from then on it never turns far from it. */
  opens(k) { this.free = [mix(3.2, 0.52, smooth(k)), mix(3.2, 0.5, smooth(k))]; }
  /** He knocks twice with his stick, or lifts it for joy: only while his other hand holds hers. */
  knocks(t, e) { if (this.joined > 0.5) this.tap[0] = 0.075 * e * Math.max(0, Math.sin((t - 0.12) * TAU / 0.5)) ** 0.7 * (t < 1.15 ? 1 : 0); }
  cheer(e) { if (this.joined > 0.5) this.tap[1] = e; }

  /* --------------------------------------------------------- stick -- */

  /** He leans on it with his right hand, always the one that is outside: where its foot stands and where its crook is. While he walks it goes with his left foot, one hand's breadth before the foot of its own side. */
  prop() {
    const who = this.both[GRANDPA], g = who.group, p = this.gone[GRANDPA], y = g.rotation.y, c = Math.cos(y), s = Math.sin(y), [knock, lift] = this.tap, foot = who.feet[1], on = smooth(p.much * 1.2), ahead = clamp(foot.z, -0.2, 0.28) * on, set = (x, z) => [g.position.x + x * c + z * s, g.position.z - x * s + z * c];
    const [x, z] = set(-who.wide - 0.175, 0.17 + ahead + 0.19 * lift), [tx, tz] = set(-who.wide - 0.125, 0.075 + 0.25 * ahead + 0.085 * lift); this.cane = { x, y: p.y + foot.y * 1.2 * on + knock + 0.2 * lift, z, tx, tz, turn: y };
  }
  /** The hand round the crook: the palm lies on it from above, the fingers go over it on the outside and close under it, the thumb lies along it. */
  grasp(e) {
    if (e <= 0 || !this.leans) return; const y = this.cane.turn, c = Math.cos(y), s = Math.sin(y), local = (p, q, r) => [p * c + r * s, q, r * c - p * s]; this.hand(GRANDPA, RIGHT, this.crook(), local(0.78, -0.6, 0.12), local(-0.6, -0.8, 0), { much: e, hold: 'fist', off: 0.013, along: 0.52 }); curl(this.both[GRANDPA], RIGHT, HOLDS.cane, e);
  }
  crook() { const k = this.cane, dx = k.tx - k.x, dz = k.tz - k.z, up = Math.sqrt(Math.max(0.1, TALL * TALL - dx * dx - dz * dz)) / TALL; return [k.x + dx - 0.044 * Math.sin(k.turn), k.y + TALL * up - 0.004, k.z + dz - 0.044 * Math.cos(k.turn)]; } /* the middle of its bow */
  /** Put the stick itself where it is. */
  stand() { const k = this.cane, s = this.stick; s.position.set(k.x, k.y, k.z); D.set(k.tx - k.x, 0, k.tz - k.z); D.y = Math.sqrt(Math.max(0.1, TALL * TALL - D.lengthSq())); D.normalize(); s.quaternion.setFromUnitVectors(P.set(0, 1, 0), D).multiply(Q.setFromAxisAngle(P.set(0, 1, 0), k.turn + Math.PI)); }
}
export { TALL as STICK, after, during };
