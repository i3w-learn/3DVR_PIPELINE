/**
 * The little red hen: deep chestnut red, golden long feathers on the neck, a red comb, orange eyes, a blue
 * checked scarf, and wings that hold like hands.
 *
 * She is one mesh on joints (fasal-plume.js). A WING has two lives. Folded, each feather lies at its
 * place on her flank (`FOLD`). Used, it is an arm: shoulder, elbow and wrist find their own bend so
 * that the hand is where the work is (`at`); the great feathers hang from the forearm like a wide
 * sleeve, or stand out like a fan when she spreads it (`spread`); and the five feathers of the hand
 * are fingers of three joints each, with a thumb across from them, that close round a handle
 * (`grip`). Every feather goes between its two places by itself, so the wing opens like a fan. Each
 * turn of the wing is a smooth sum of where the arm points, counted from an arm that looks forward.
 *
 * Legs find their own bend too: a foot stays where it stands. Lids meet high on the eye when she is
 * glad (a line curved like a hill) and low when she blinks. How she stands at a moment is `REST`
 * with some numbers changed (fasal-karya.js); `pose()` sets it. Lengths in metres, she is 1.5 high.
 *
 * Registers nothing.
 */
import { V, clamp, clamp01, mix, smooth, some } from './fasal-stuff.js';
import { KIND, Skin, eyeOf, lids, plumage, spine } from './fasal-plume.js';

const COPPER = '#8a2c11', BACK = '#5e1a0b', PALE = '#b0622f', WING = '#6a1d0c', QUILL = '#4a1408', COMB = '#a8080e', BEAK = '#e39a2a', LEG = '#dc962a', LID = '#a8481f', INNER = '#b8434e', GOLD = '#c9822a', STRAW = '#e3a94c';
/** Her body from the root of the tail to the neck: height, forward, half width, over and under the line. */
const BODY = spine([[0.75, -0.4, 0.075, 0.07, 0.08], [0.69, -0.29, 0.16, 0.13, 0.165], [0.63, -0.14, 0.235, 0.175, 0.235], [0.63, 0.02, 0.268, 0.2, 0.262], [0.7, 0.13, 0.252, 0.185, 0.232], [0.8, 0.165, 0.212, 0.16, 0.195], [0.905, 0.165, 0.182, 0.15, 0.165], [1.01, 0.16, 0.16, 0.142, 0.146]]);
/** Her head, from inside the neck up and forward to the root of the beak. */
const HEAD = spine([[0.99, 0.145, 0.13, 0.12, 0.12], [1.08, 0.135, 0.16, 0.146, 0.15], [1.155, 0.165, 0.18, 0.16, 0.168], [1.178, 0.232, 0.178, 0.158, 0.17], [1.165, 0.302, 0.152, 0.134, 0.15], [1.14, 0.358, 0.112, 0.094, 0.11], [1.118, 0.4, 0.074, 0.06, 0.07]]);
const UPPER = spine([[1.126, 0.366, 0.074, 0.06, 0.014], [1.124, 0.418, 0.06, 0.055, 0.014], [1.113, 0.468, 0.041, 0.042, 0.013], [1.096, 0.508, 0.021, 0.022, 0.011], [1.083, 0.526, 0.001, 0.001, 0.001]]), LOWER = spine([[1.112, 0.362, 0.066, 0.012, 0.036], [1.109, 0.41, 0.052, 0.01, 0.031], [1.099, 0.455, 0.033, 0.008, 0.021], [1.087, 0.49, 0.001, 0.001, 0.001]]);
const EYE = { at: [0.104, 1.2, 0.289], r: 0.069, out: 0.47, up: 0.07 }, SHOULDER = [0.2, 0.79, 0.085], HIP = [0.1, 0.44, -0.005], L1 = 0.215, L2 = 0.215, LEGS = 0.03, A1 = 0.21, A2 = 0.225;
const FINGERS = 5, SECOND = 9, CAPS = 7, TAILS = 11;

const _a = V(), _b = V(), _c = V(), _d = V(), _u = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _e = new THREE.Euler();
/** Turned so that +z looks along `dir` and +y as nearly as can be along `up`. */
const facing = (dir, up, out = new THREE.Quaternion()) => { _c.copy(dir).normalize(); _a.crossVectors(up, _c).normalize(); _b.crossVectors(_c, _a); return out.setFromRotationMatrix(_m.makeBasis(_a, _b, _c)); };

/** The way an arm looks forward, the side of a wing that is seen, and where its feathers hang then. All turns are counted from here, so that none of them ever jumps. */
const G = V(0.1, -0.1, 1).normalize(), SEEN = V(1, 0, 0).addScaledVector(G, -G.x).normalize(), HANG = V().crossVectors(SEEN, G), LOOK = facing(V(0, 0, 1), V(1, 0, 0)), AHEAD = V(0, -0.1, 1).normalize();
/** Two turns mixed as they are, without asking which way round is shorter: that question is what makes a wing jump. */
const nlerp = (a, b, k, out) => out.set(mix(a.x, b.x, k), mix(a.y, b.y, k), mix(a.z, b.z, k), mix(a.w, b.w, k)).normalize();
/** How a hand is turned, as numbers that can be mixed: `q` if it is the left, `r` if it is the right one. Its fingers look along `aim`, a handle in it runs along `hold`, `palm` turns it about its length; `seen`: which way the back of the hand looks, as nearly as can be. */
export function handOf(aim, hold = [0, 1, 0], palm = 0, seen = [1, 0.35, 0]) {
  const one = (o) => { const H = V(aim[0] * o, aim[1], aim[2]).normalize(), A = V(hold[0] * o, hold[1], hold[2]); A.addScaledVector(H, -A.dot(H)); if (A.lengthSq() < 1e-4) A.set(0, 1, 0).addScaledVector(H, -H.y); const P = V().crossVectors(H, A.normalize()); if (P.x * seen[0] + P.y * seen[1] + P.z * seen[2] < 0) P.negate(); if (palm) P.applyAxisAngle(H, palm); return signed(H, P); };
  return { q: one(1), r: one(-1) };
}
const signed = (H, P) => { const q = facing(H, P), k = q.dot(LOOK) < 0 ? -1 : 1; return [q.x * k, q.y * k, q.z * k, q.w * k]; };
const FOLDED = { open: 0, at: [0.3, 0.6, 0.2], ...handOf([0, -0.3, 1]), grip: 0, spread: 0, fan: 0.35, out: 1 };
/** How she stands when nothing happens. Turns in radians. */
export const REST = {
  x: 0, y: 0, z: 0, yaw: 0, up: 0, fore: 0, side: 0, pitch: 0, roll: 0, chest: 0, neck: 0, long: 0, turn: 0, nod: 0, tilt: 0,
  beak: 0, blink: 0, glad: 0, sad: 0, eyeX: 0, eyeY: 0, L: FOLDED, R: { ...FOLDED, at: [-0.3, 0.6, 0.2] }, tail: { up: 0, fan: 0.3, side: 0 }, ruffle: 0, shiver: 0, comb: 0, scarf: 0, dust: 0,
  footL: [0.105, 0, 0.02], footR: [-0.105, 0, 0.02], toe: 0,
};
export const stand = (more = {}) => ({ ...REST, ...more, L: { ...REST.L, ...more.L }, R: { ...REST.R, ...more.R }, tail: { ...REST.tail, ...more.tail } });

/** The place of a folded feather on her left flank: `l` metres towards the tail from the shoulder, `d` metres down; `off` metres off the skin; `pull`: how much it points to where the wing ends. */
function flank(l, d) { const s = 4.55 - l * 6.4, a = 0.78 - d * 4.1; return BODY.point(Math.max(0.2, s), a); }
const END = V(0.13, 0.7, -0.5);
const lying = (l, d, off, pull = 0.5) => { const p = flank(l, d), e = 0.012, back = flank(l + e, d).sub(p), down = flank(l, d + e).sub(p), n = down.clone().cross(back).normalize(); if (n.x < 0) n.negate(); p.addScaledVector(n, off); const dir = back.normalize().multiplyScalar(1 - pull).addScaledVector(END.clone().sub(p).normalize(), pull); return { p, q: facing(dir, n) }; };

/** Where the great feathers of the wing lie when it is folded. */
const FOLD = {
  second: Array.from({ length: SECOND }, (_, k) => { const a = k / (SECOND - 1); return lying(mix(0.2, 0.1, a), mix(0.02, 0.2, a), 0.03 - 0.012 * a, 0.5); }),
  finger: Array.from({ length: FINGERS }, (_, k) => { const a = k / (FINGERS - 1); return lying(mix(0.2, 0.27, a), mix(0.215, 0.175, a), 0.012 - 0.006 * a, 0.75); }),
  cap: Array.from({ length: CAPS }, (_, k) => { const a = k / (CAPS - 1); return lying(mix(0.1, 0.015, a) + 0.02 * Math.sin(k * 2.4), mix(-0.02, 0.18, a), 0.044 - 0.01 * a, 0.35); }),
  over: Array.from({ length: CAPS }, (_, k) => { const a = k / (CAPS - 1); return lying(mix(0.0, -0.03, a) + 0.02 * Math.sin(k * 1.7), mix(-0.02, 0.17, a), 0.046 - 0.008 * a, 0.25); }),
  arm: [V(0.14, 0.74, 0.09), V(0.13, 0.68, -0.05), V(0.13, 0.62, 0.05)],
};
// A feather that opens goes the way down, not over her back.
{ const q = new THREE.Quaternion(), minus = (f) => f.q.set(-f.q.x, -f.q.y, -f.q.z, -f.q.w); for (const f of FOLD.finger) if (V(0, 0, 1).applyQuaternion(nlerp(f.q, LOOK, 0.5, q)).y > 0) minus(f); facing(HANG, SEEN, q); for (const f of [...FOLD.second, ...FOLD.cap, ...FOLD.over]) if (f.q.dot(q) < 0) minus(f); }

export class Hen {
  constructor() {
    const S = this.skin = new Skin(), j = this.j = {}; this.group = S.group; this.material = plumage();
    j.body = S.joint(null, [0, 0.6, -0.02]); j.chest = S.joint(j.body, [0, 0.72, 0.08]); j.neck = S.joint(j.chest, [0, 0.86, 0.155]); j.nape = S.joint(j.neck, [0, 0.97, 0.155]); j.head = S.joint(j.nape, [0, 1.07, 0.15]); j.jaw = S.joint(j.head, [0, 1.11, 0.33]); j.tail = S.joint(j.body, [0, 0.74, -0.37]);
    j.comb = S.joint(j.head, [0, 1.31, 0.24]); j.crest = S.joint(j.comb, [0, 1.38, 0.2]); j.knot = S.joint(j.neck, [0.06, 0.88, 0.33]); j.endA = S.joint(j.knot, [0.075, 0.85, 0.345]); j.endB = S.joint(j.knot, [0.03, 0.845, 0.345]);
    this.trunk(S, j); this.face(S, j); this.scarf(S, j); this.tailOf(S, j); this.sides = [1, -1].map((o) => this.side(S, j, o));
    S.finish(this.material); this.o = Object.fromEntries(Object.entries(j).map(([k, n]) => [k, S.joints[n]])); this.home = Object.fromEntries(Object.entries(this.o).map(([k, o]) => [k, o.position.clone()])); this.triangles = S.triangles; this.pose(stand());
  }

  trunk(S, j) {
    const stops = [[2.6, j.body], [4.1, j.chest], [5.5, j.neck], [6.4, j.nape], [7, j.head]], bones = (s) => { let i = 0; while (i < stops.length - 1 && s > stops[i + 1][0]) i += 1; if (i === stops.length - 1 || s <= stops[0][0]) return [[stops[i][1], 1]]; const k = smooth((s - stops[i][0]) / (stops[i + 1][0] - stops[i][0])); return [[stops[i][1], 1 - k], [stops[i + 1][1], k]]; };
    // Dark red on the back, copper on the sides, warm on the breast and pale fluff below.
    const back = new THREE.Color(BACK), side = new THREE.Color(COPPER), breast = new THREE.Color('#98340f'), fluff = new THREE.Color(PALE), c = new THREE.Color(), tone = (s, a, up = 0) => { const h = Math.sin(a); c.copy(side).lerp(back, smooth((h - 0.1) / 0.7)).lerp(breast, smooth((-h - 0.05) / 0.7) * smooth((s - 2.4) / 1.2)).lerp(fluff, 0.75 * smooth((-h - 0.35) / 0.5) * smooth((3.0 - s) / 1.4)); if (up) c.lerp(_g.set('#c25a22'), up); return c.getHex(); }, _g = new THREE.Color();
    S.solid(() => S.loft(BODY, { rows: 13, across: 14, color: (s, a) => tone(s, a), bones, inset: 0.012 }));
    S.cover(BODY, { from: 5.2, to: 0.15, gap: (s) => (s > 4 ? [0.058, 0.074] : [0.066, 0.086]), make: (s, a, i, { p }) => {
      // Under the folded wing no feather is ever seen.
      const h = Math.sin(a), wing = Math.abs(p.x) > 0.12 && s < 4.2 && s > 1.7 && h < 0.52 && h > -0.42 && Math.cos(a) !== 0; if (wing && (i % 2)) return null; const r = some(i * 31 + a * 7, 2), low = smooth((-h - 0.2) / 0.5) * smooth((3.2 - s) / 1.4), size = s > 4 ? 0.15 : 0.168;
      return { long: size * (0.92 + 0.22 * r) * (1 + 0.15 * low), wide: size * (0.8 + 0.1 * r), color: tone(s, a), tip: tone(s, a, 0.2 + 0.12 * r), bones: bones(s), sheen: 0.55 * (1 - low), cup: 0.7, bend: 0.24, lift: 0.12 + 0.05 * r + 0.1 * low, ruffle: 0.07, turn: (r - 0.5) * 0.2 }; } });
    // The hackle: long golden feathers with a dark heart that fall from the neck over breast and shoulders.
    const hack = { from: 6.95, to: 4.75, gap: (s) => [s > 6 ? 0.042 : 0.056, 0.05], make: (s, a, i) => { const r = some(i * 13 + a * 5, 7), k = clamp01((6.9 - s) / 1.9); return { long: mix(0.13, 0.22, k) * (0.9 + 0.24 * r), wide: 0.074, kind: KIND.hackle, color: k > 0.7 ? '#8e3a12' : '#a5541a', tip: r > 0.5 ? GOLD : STRAW, bones: bones(s - 0.3), sheen: 0.8, cup: 0.5, bend: 0.12, lift: 0.1 + 0.05 * r, ruffle: 0.06, off: 0.012, turn: (r - 0.5) * 0.24 }; } }; S.cover(BODY, hack);
    // The saddle: the same on the back before the tail.
    S.cover(BODY, { from: 2.1, to: 0.3, gap: () => [0.07, 0.06], make: (s, a, i) => { const h = Math.sin(a), r = some(i * 11 + a * 9, 3); if (h < 0.15) return null; return { long: 0.18 * (0.9 + 0.3 * r), wide: 0.072, kind: KIND.hackle, color: '#7a260d', tip: r > 0.5 ? '#b8651f' : '#9a4214', bones: bones(s), sheen: 0.8, cup: 0.5, bend: 0.3, lift: 0.16, off: 0.02, ruffle: 0.05, turn: (r - 0.5) * 0.3 }; } });
  }

  face(S, j) {
    const head = [[j.head, 1]], jaw = [[j.jaw, 1]], eye = V(...EYE.at), toEye = (p) => Math.hypot(Math.abs(p.x) - eye.x, p.y - eye.y, p.z - eye.z);
    // Bare rosy skin round the eyes and at the root of the beak, feathers everywhere else.
    S.solid(() => S.loft(HEAD, { rows: 12, across: 18, color: '#84290f', bones: () => head, inset: 0.004 }));
    S.cover(HEAD, { from: 5.75, to: 0.5, gap: (s) => (s > 3.5 ? [0.021, 0.026] : [0.026, 0.03]), make: (s, a, i, { p }) => { const r = some(i * 17 + a * 5, 4); if (toEye(p) < 0.074) return null; const crown = smooth((Math.sin(a) + 0.1) / 0.9), k = clamp01((3 - s) / 3), c = _k.set('#8f3010').lerp(_l.set('#b3581c'), smooth((-Math.sin(a) + 0.1) / 0.8) * 0.8).lerp(_l.set('#742009'), crown * 0.75).lerp(_l.set('#a8501a'), k * 0.7); return { long: (s > 3.5 ? 0.054 : 0.072) * (0.85 + 0.4 * r), wide: s > 3.5 ? 0.033 : 0.038, color: c.getHex(), tip: c.lerp(_l.set('#d98a3c'), 0.2).getHex(), kind: KIND.fine, bones: head, sheen: 0.35, cup: 0.3, bend: 0.12, lift: 0.08 + 0.04 * r, ruffle: 0.04, turn: (r - 0.5) * 0.2 }; } });
    const inside = (up) => (s, a) => (Math.sin(a) * up > 0.72 && s < 3.2 ? INNER : BEAK);
    S.solid(() => S.loft(UPPER, { rows: 9, across: 14, color: inside(-1), bones: () => head, kind: KIND.beak })); S.loft(LOWER, { rows: 8, across: 14, color: inside(1), bones: () => jaw, kind: KIND.beak });
    // Where the beak grows out of the face: a soft rosy fold that goes up at the corners, so that she looks kind even when she is firm.
    for (const o of [1, -1]) S.tube([[o * 0.03, 1.1, 0.4, 0.008], [o * 0.058, 1.106, 0.39, 0.0105], [o * 0.082, 1.12, 0.366, 0.0105], [o * 0.094, 1.142, 0.346, 0.006]], { across: 6, color: '#c8542e', bones: () => [[j.head, 0.6], [j.jaw, 0.4]], kind: KIND.comb });
    for (const o of [1, -1]) S.shape(new THREE.SphereGeometry(0.0065, 6, 5), new THREE.Matrix4().makeTranslation(o * 0.034, 1.158, 0.446).scale(V(0.5, 0.7, 1.3)), '#6a3a14', KIND.nose, head);
    this.comb(S, j);
    // Two wattles under the beak, each on its own joint.
    this.wattles = [1, -1].map((o) => { const top = [o * 0.036, 1.062, 0.385], n = S.joint(j.jaw, top), g = new THREE.SphereGeometry(1, 10, 10), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const y = p.getY(i), k = (1 - y) / 2; p.setXYZ(i, p.getX(i) * 0.013 * (0.7 + 0.7 * k) + o * 0.008 * k, -0.115 * k, p.getZ(i) * mix(0.016, 0.04, smooth(k * 1.4))); } g.computeVertexNormals(); S.shape(g, new THREE.Matrix4().makeTranslation(...top), COMB, KIND.comb, [[n, 1]]); return n; });
  }

  /** A single comb with five points, thick at its foot, thin and a little wavy at the tips. */
  comb(S, j) {
    const N = 26, H = 5, root = (u) => { const a = mix(0.78, 2.5, u); return [1.178 + 0.155 * Math.sin(a), 0.225 + 0.165 * Math.cos(a)]; }, tooth = (u) => { const x = u * 5 - 0.5, i = clamp(Math.round(x), 0, 4), d = Math.abs(x - i), high = [0.055, 0.092, 0.115, 0.1, 0.066][i]; return 0.032 + high * Math.max(0, 1 - (d / 0.52) ** 1.7) * smooth(clamp01(u * 14)) * smooth(clamp01((1 - u) * 14)); };
    const wavy = (u, v) => 0.026 * v * v * Math.sin(u * 8.5 + 0.4) + 0.022 * v * v, thick = (v) => 0.029 * (1 - v ** 2.6) + 0.006, lean = (u) => mix(0.72, 2.45, u), g = [];
    for (const o of [1, -1]) S.cloth(N, H, (u, v) => { const [y0, z0] = root(u), h = tooth(u) * v - 0.02 * (1 - v), a = lean(u), n = V(o, 0.35 * v ** 3 * Math.sin(a), 0.35 * v ** 3 * Math.cos(a)).normalize(), k = clamp01(h / 0.12); return { p: V(o * thick(v) + wavy(u, v), y0 + h * Math.sin(a), z0 + h * Math.cos(a)), n, color: v > 0.7 ? '#ba0f12' : COMB, u, v, bones: k < 0.15 ? [[j.head, 1]] : k < 0.6 ? [[j.head, 1 - (k - 0.15) / 0.45], [j.comb, (k - 0.15) / 0.45]] : [[j.comb, 1 - 0.8 * (k - 0.6) / 0.4], [j.crest, 0.8 * (k - 0.6) / 0.4]] }; }, KIND.comb); void g;
  }

  /** The blue checked scarf: a soft roll round her neck, a knot before her breast, two ends that swing. */
  scarf(S, j) {
    const ring = 26, across = 9, b = [[j.neck, 1]], round = (a) => { const s = 5.72 - 0.22 * Math.sin(a), { p, n } = BODY.at(s, a); return { p: p.addScaledVector(n, 0.03 + 0.006 * Math.sin(a * 5)), n, up: V(0, 1, 0.12) }; };
    S.solid(() => S.cloth(ring, across, (u, v) => { const a = u * Math.PI * 2, { p, n, up } = round(a), w = v * Math.PI * 2, fold = 1 + 0.12 * Math.sin(w * 3 + a * 2) + 0.07 * Math.sin(a * 7 + w), r = 0.043 * fold, o = n.clone().multiplyScalar(Math.cos(w)).addScaledVector(up, -Math.sin(w) * 1.15); return { p: p.addScaledVector(o, r), n: o.clone().normalize(), u: u * 1.12, v: v * 0.3, bones: b }; }));
    const kn = [[j.knot, 1]], q = V(0.05, 0.87, 0.35); S.shape(new THREE.SphereGeometry(1, 12, 9), new THREE.Matrix4().compose(q, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 0.2, 0.5)), V(0.05, 0.038, 0.034)), '#ffffff', KIND.cloth, kn, { uv: (p, u, v) => [u * 0.24, v * 0.12] });
    for (const [joint, x, turn, long] of [[j.endA, 0.075, 0.5, 0.19], [j.endB, 0.035, -0.1, 0.16]]) S.cloth(6, 4, (v, u) => { const k = v * long, w = mix(0.022, 0.062, v ** 0.8), e = (u - 0.5) * 2, d = V(Math.sin(turn), -Math.cos(turn), 0.24), side = V(Math.cos(turn), Math.sin(turn), 0), ripple = 0.012 * Math.sin(e * 3.2 + v * 3) * v, tip = v * long * (1 + 0.14 * e * e * v); void k; return { p: V(x, 0.862, 0.357 + ripple).addScaledVector(d, tip).addScaledVector(side, e * w), n: V(-0.25 * Math.cos(e * 3.2 + v * 3) * v, 0.25, 1).normalize(), u: e * w + 0.1, v: tip, bones: v < 0.2 ? [[j.knot, 1]] : [[joint, smooth((v - 0.1) / 0.5)], [j.knot, 1 - smooth((v - 0.1) / 0.5)]] }; });
  }

  tailOf(S, j) {
    // Two leaves of tall dark feathers that lean together like a tent, green and violet in the light; copper ones over their feet.
    this.fan = Array.from({ length: TAILS }, (_, k) => { const c = k - (TAILS - 1) / 2, side = Math.sign(c) || 1, q = Math.abs(c) / 5, p = [c * 0.009, 0.75 - 0.012 * q, -0.385], n = S.joint(j.tail, p); S.solid(() => S.blade({ p: V(...p), dir: V(side * (0.06 + 0.5 * q), 0.94 - 0.24 * q, -0.42 - 0.2 * q), up: V(side * (0.75 - 0.35 * q), 0.2, 0.5 + 0.3 * q), long: 0.52 - 0.07 * q, wide: 0.115, color: '#4a130a', tip: '#12211d', rows: 'long', kind: KIND.quill, bones: [[n, 1]], sheen: 1.6, lean: side * 0.3, bend: -0.12 - 0.05 * q, cup: 0.4 })); return { n, c }; });
    for (let r = 0; r < 3; r += 1) for (let i = 0; i < 9; i += 1) for (const o of [1, -1]) { const k = i / 8, a = some(r * 9 + i + o, 21), q = 0.3 + 0.7 * k; S.blade({ p: V(o * (0.035 + 0.035 * Math.sin(k * 3) + 0.01 * r), 0.8 - 0.13 * k - 0.01 * r, -0.36 + 0.03 * r - 0.02 * k), dir: V(o * (0.12 + 0.34 * q), 0.95 - 0.55 * k, -0.45 - 0.4 * k), up: V(o, 0.25, -0.1), long: (0.25 - 0.055 * r) * (0.9 + 0.25 * a), wide: 0.075, color: r ? '#7a230d' : '#4a150a', tip: r ? '#a33c14' : '#6a1f0c', bones: [[j.tail, 1]], sheen: r ? 0.8 : 1.6, cup: 0.6, bend: 0.12, ruffle: 0.03 }); }
  }

  /** Eye, lids, wing and leg of one side: `o` is 1 for her left. */
  side(S, j, o) {
    const out = { o, eye: eyeOf(S, j.head, EYE, o, { iris: '#d06a10', lid: LID, rim: '#9c2c18' }) };
    this.wingOf(S, j, o, out); this.legOf(S, j, o, out); return out;
  }

  /** The wing. Every part is built along +z at its own joint; `wing()` puts them in their places. */
  wingOf(S, j, o, out) {
    const p = [o * 0.6, 0.7, 0], z = V(0, 0, 1), y = V(0, 1, 0), P = (x, h, d) => V(p[0] + x, p[1] + h, p[2] + d), piece = () => S.joint(j.chest, p);
    // The arm under the feathers.
    out.upper = piece(); out.fore = piece(); out.hand = piece(); const limb = (joint, r0, r1, long) => { const b = [[joint, 1]], body = spine([[p[1], -0.03, r0 * 0.8, r0 * 0.8, r0 * 0.8], [p[1], long * 0.3, r0, r0, r0], [p[1], long * 0.8, r1, r1, r1], [p[1], long + 0.02, r1 * 0.7, r1 * 0.7, r1 * 0.7]], p[0]); S.solid(() => S.loft(body, { rows: 4, across: 8, color: WING, bones: () => b })); S.cover(body, { from: 0.15, to: 2.95, toward: 1, gap: () => [0.05, 0.05], make: (s, a, i) => { const r = some(i * 7 + a * 3, 11); return { long: 0.085, wide: 0.056, color: '#74220b', tip: '#98390f', bones: b, sheen: 0.5, cup: 0.7, bend: 0.2, lift: 0.14, ruffle: 0.02, turn: (r - 0.5) * 0.3 }; } }); };
    limb(out.upper, 0.054, 0.044, A1); limb(out.fore, 0.044, 0.033, A2);
    // The palm: a small soft ball that hides the feet of the fingers.
    S.solid(() => S.shape(new THREE.SphereGeometry(1, 9, 7), new THREE.Matrix4().compose(P(0, 0.006, -0.018), new THREE.Quaternion(), V(0.052, 0.024, 0.04)), '#74200c', KIND.fine, [[out.hand, 1]], { uv: () => [0, 0.6] }));
    out.second = Array.from({ length: SECOND }, (_, k) => { const n = piece(), b = [[n, 1]], lean = -o * 0.45, r = some(k, 9); S.solid(() => S.blade({ p: P(0, 0, 0), dir: z, up: y, long: 0.2 - 0.006 * k, wide: 0.08, color: '#3c0e06', tip: k % 2 ? '#70220d' : '#7e2b10', rows: 'long', kind: KIND.quill, bones: b, sheen: 0.5, lean, bend: 0.1, cup: 0.4, seed: r })); S.blade({ p: P(0, 0.008, -0.01), dir: z.clone().addScaledVector(y, 0.04), up: y, long: 0.125, wide: 0.09, color: WING, tip: '#8f3212', bones: b, sheen: 0.7, cup: 0.55, bend: 0.14, ruffle: 0.02 }); return n; });
    // Two rows of small feathers over the feet of the great ones.
    const cap = (dark, tip, long) => Array.from({ length: CAPS }, (_, k) => { const n = piece(), b = [[n, 1]]; for (let r = 0; r < 2; r += 1) for (let i = 0; i < 2; i += 1) { const q = some(k * 9 + r * 3 + i, 6), w = some(k * 9 + r * 3 + i, 16), x = (i - 0.5 + (r % 2) * 0.5) * 0.048 + 0.014 * (w - 0.5); S.blade({ p: P(x, 0.004 * r + 0.004 * w, 0.03 - r * 0.036 + 0.02 * (q - 0.5)), dir: V(x * 1.2 + 0.3 * (w - 0.5), 0.06, 1), up: y, long: long * (0.9 + 0.2 * q), wide: 0.078, color: dark, tip, bones: b, sheen: 0.8, cup: 0.6, bend: 0.2, ruffle: 0.03 }); } return n; });
    out.cap = cap('#74220b', '#9c3e17', 0.095); out.over = cap('#842a0d', '#a94a1b', 0.095);
    // Five fingers of three joints, a feather each with a small one over its foot, and the thumb.
    const finger = (long, wide, tone) => { const one = piece(), two = S.joint(one, [p[0], p[1], p[2] + long * 0.34]), three = S.joint(two, [p[0], p[1], p[2] + long * 0.64]), b = (v) => { const k = [smooth((v - 0.26) / 0.16), smooth((v - 0.56) / 0.16)]; return [[one, 1 - k[0]], [two, k[0] * (1 - k[1])], [three, k[0] * k[1]]]; }; S.solid(() => S.blade({ p: P(0, 0, 0), dir: z, up: y, long, wide, color: tone[0], tip: tone[1], rows: 'finger', kind: KIND.quill, bones: b, sheen: 0.55, bend: 0.0, cup: 0.75, lean: -o * 0.2 })); S.blade({ p: P(0, 0.007, -0.03), dir: z.clone().addScaledVector(y, 0.03), up: y, long: long * 0.36, wide: wide * 1.08, color: WING, tip: '#a03c16', bones: [[one, 1]], sheen: 0.7, cup: 0.7, bend: 0.12 }); return [one, two, three]; };
    out.finger = Array.from({ length: FINGERS }, (_, k) => finger(0.19 - 0.012 * Math.abs(k - 1.5), 0.058, [QUILL, k % 2 ? '#862e11' : '#933a14'])); out.thumb = finger(0.12, 0.052, [QUILL, '#933a14']);
  }

  legOf(S, j, o, out) {
    const hip = [o * HIP[0], HIP[1], HIP[2]], ankle = [hip[0], HIP[1] - L1, HIP[2]], foot = [hip[0], ankle[1] - L2, HIP[2]]; out.thigh = S.joint(j.body, hip); out.shin = S.joint(out.thigh, ankle); out.foot = S.joint(out.shin, foot); const th = [[out.thigh, 1]], sh = [[out.shin, 1]], soft = (k) => { const q = smooth((k - 0.1) / 0.3); return [[out.thigh, 1 - q], [out.shin, q]]; };
    const breeches = spine([[hip[1] - L1 * 0.95, HIP[2], 0.024, 0.026, 0.026], [hip[1] - L1 * 0.66, HIP[2], 0.05, 0.055, 0.052], [hip[1] - L1 * 0.25, HIP[2], 0.085, 0.1, 0.09], [hip[1] + 0.06, HIP[2], 0.1, 0.12, 0.1]], hip[0]);
    S.loft(breeches, { rows: 4, across: 9, color: PALE, bones: () => th }); S.cover(breeches, { from: 2.9, to: 0.35, gap: () => [0.046, 0.056], make: (s, a, i) => ({ long: 0.088, wide: 0.06, color: '#97431a', tip: PALE, bones: th, sheen: 0.3, cup: 0.6, bend: 0.2, lift: 0.14, ruffle: 0.03, turn: (some(i + a, 3) - 0.5) * 0.3 }) });
    S.solid(() => { S.tube([[ankle[0], ankle[1] + 0.05, ankle[2], 0.02], [ankle[0], ankle[1], ankle[2] - 0.002, 0.024], [ankle[0], ankle[1] - 0.05, ankle[2], 0.0185], [ankle[0], foot[1] + 0.06, foot[2], 0.0185], [ankle[0], foot[1] + 0.012, foot[2], 0.025]], { across: 8, color: LEG, kind: KIND.scale, bones: soft });
      out.toes = [[0.04, 0.145], [0.6, 0.12], [-0.52, 0.12], [Math.PI, 0.085]].map(([a, long]) => { const d = V(Math.sin(a * o), 0, Math.cos(a)), one = S.joint(out.foot, [foot[0] + d.x * 0.008, foot[1] + 0.016, foot[2] + d.z * 0.008]), q = (k, y, r) => [foot[0] + d.x * long * k, foot[1] + y, foot[2] + d.z * long * k, r]; S.tube([q(0, 0.02, 0.02), q(0.3, 0.02, 0.0165), q(0.55, 0.015, 0.0165), q(0.82, 0.012, 0.0145), q(1, 0.008, 0.008), q(1.12, -0.004, 0.0015)], { across: 6, color: (k) => (k > 0.74 ? '#7a4a1c' : LEG), kind: KIND.scale, bones: () => [[one, 1]] }); return { one, axis: V(d.z, 0, -d.x) }; }); }); void sh;
  }

  /** Sets every joint for how she stands at this moment (see REST). */
  pose(p) {
    const { o, home, group, skin } = this, J = skin.joints, u = this.material.userData.uniforms; this.now = p; group.position.set(p.x, p.y, p.z); group.rotation.set(0, p.yaw, 0); u.ruffle.value = p.ruffle; u.shiver.value = p.shiver; u.dust.value = p.dust;
    o.body.position.copy(home.body); o.body.position.x += p.side; o.body.position.y += p.up; o.body.position.z += p.fore; o.body.rotation.set(p.pitch, 0, p.roll); o.chest.rotation.set(p.chest, 0, 0);
    /* her neck is short; it grows long when she looks out */ const tall = p.long - 0.15; o.neck.position.copy(home.neck); o.nape.position.copy(home.nape); o.head.position.copy(home.head); o.nape.position.multiplyScalar(1 + tall * 2.4); o.head.position.multiplyScalar(1 + tall * 2.6);
    const lean = p.chest + p.pitch; o.neck.rotation.set(p.neck * 0.6 + p.nod * 0.14, p.turn * 0.22, 0, 'YXZ'); o.nape.rotation.set(p.neck * 0.4 + p.nod * 0.22, p.turn * 0.32, p.tilt * 0.25, 'YXZ');
    // The head stays level whatever the body does: turn and nod are counted from upright.
    o.head.rotation.set(p.nod * 0.64 - p.neck - lean, p.turn * 0.46, p.tilt * 0.75 - p.roll * 0.7, 'YXZ'); o.jaw.rotation.x = p.beak * 0.5;
    // Comb, wattles and scarf hang and swing.
    o.comb.rotation.set(-p.comb * 0.12, 0, p.comb * 0.3); o.crest.rotation.set(0, 0, p.comb * 0.38); this.wattles.forEach((n, i) => J[n].rotation.set(clamp(-(p.nod + lean * 0.2) - p.beak * 0.4, -1.2, 1) + 0.16 * p.comb, 0, 0.3 * p.comb * (i ? 0.8 : 1.1))); o.knot.rotation.set(-lean * 0.5, 0, 0.1 * p.scarf); o.endA.rotation.set(-lean * 0.5 - 0.18 * Math.abs(p.scarf), 0, 0.35 * p.scarf); o.endB.rotation.set(-lean * 0.5 - 0.1 * Math.abs(p.scarf), 0, 0.28 * p.scarf);
    this.group.updateMatrix(); o.body.updateMatrix(); o.chest.updateMatrix(); (this._chest ??= new THREE.Matrix4()).multiplyMatrices(o.body.matrix, o.chest.matrix); (this._back ??= new THREE.Matrix4()).copy(this._chest).invert(); (this._turn ??= new THREE.Quaternion()).copy(o.chest.quaternion).premultiply(o.body.quaternion).invert();
    for (const s of this.sides) {
      lids(J, s.eye, p);
      this.wing(s, s.o > 0 ? p.L : p.R); this.leg(s, s.o > 0 ? p.footL : p.footR, p.toe);
    }
    o.tail.rotation.set(p.tail.up, p.tail.side, 0); for (const { n, c } of this.fan) J[n].rotation.set(0, 0, -c * p.tail.fan * 0.075);
  }

  /** One wing (see the head of this file). All sums in her own space, for her left side; the right is its mirror. */
  wing(s, w) {
    const J = this.skin.joints, base = this.skin.rest[this.j.chest], k0 = clamp01(w.open), o = s.o, T = (this._v ??= Array.from({ length: 14 }, () => V())), [S, W, E, f, N, H, A, P, pos, face, q0, mid, pole, last] = T, Q = (this._w ??= Array.from({ length: 6 }, () => new THREE.Quaternion())), [qh, qw, qf, qg, qt, qs] = Q, M = this._chest, B = this._back, flip = (v) => { v.x *= o; return v; };
    // The arm in her space: shoulder, hand, and the elbow that finds its place between them, below and outside.
    S.set(SHOULDER[0] * o, SHOULDER[1], SHOULDER[2]).sub(base).applyMatrix4(M); W.set(...w.at); mid.subVectors(W, S); const far = clamp(mid.length(), 0.12, A1 + A2 - 0.004); mid.normalize(); W.copy(S).addScaledVector(mid, far);
    pole.set(o * 0.42 * w.out, -0.8, -0.1); pole.addScaledVector(AHEAD, -pole.dot(AHEAD)).normalize().applyQuaternion(qt.setFromUnitVectors(AHEAD, mid)); const a = (A1 * A1 - A2 * A2 + far * far) / (2 * far), h = Math.sqrt(Math.max(0, A1 * A1 - a * a)); E.copy(S).addScaledVector(mid, a).addScaledVector(pole, h);
    // From here on as if it were her left wing, in the space of her chest.
    for (const v of [S, W, E]) flip(v.applyMatrix4(B).add(base)); f.subVectors(W, E).normalize();
    qt.copy(this._turn); if (o < 0) qt.set(qt.x, -qt.y, -qt.z, qt.w); qh.set(...(o > 0 ? w.q : w.r)).normalize().premultiply(qt); A.set(1, 0, 0).applyQuaternion(qh); P.set(0, 1, 0).applyQuaternion(qh); H.set(0, 0, 1).applyQuaternion(qh);
    const place = (n, fold, k, turn, bow = 0.05) => { if (fold) { nlerp(fold.q, turn, k, qg); q0.lerpVectors(fold.p, pos, k); q0.x += bow * 4 * k * (1 - k); } else { qg.copy(turn); q0.copy(pos); } if (o < 0) { q0.x = -q0.x; qg.set(qg.x, -qg.y, -qg.z, qg.w); } J[n].position.copy(q0).sub(base); J[n].quaternion.copy(qg); };
    const kArm = smooth(k0 * 1.15), bone = (n, from, to, i) => { pos.lerpVectors(FOLD.arm[i], from, kArm); last.lerpVectors(FOLD.arm[i + 1], to, kArm).sub(pos).normalize(); place(n, null, 1, qf.setFromUnitVectors(G, last).multiply(facing(G, SEEN, qs))); };
    bone(s.upper, S, E, 0); bone(s.fore, E, W, 1); pos.lerpVectors(FOLD.arm[2], W, kArm); place(s.hand, null, 1, qh);
    // The great feathers go with the forearm: they hang from it like a sleeve, or it is turned about its length and they stand out like a fan.
    qw.setFromUnitVectors(G, f).multiply(qt.setFromAxisAngle(G, clamp01(w.spread) * 1.5)); N.copy(HANG).applyQuaternion(qw); face.copy(SEEN).applyQuaternion(qw); const plume = (lean) => qf.copy(qw).multiply(facing(mid.copy(HANG).addScaledVector(G, lean), SEEN, qs)), fold0 = (q) => { if (qs.dot(q) < 0) qf.set(-qf.x, -qf.y, -qf.z, -qf.w); return qf; };
    s.second.forEach((n, i) => { const c = i / (SECOND - 1), k = smooth(clamp01(k0 * 1.25 - 0.2 * c)); if (c < 0.25) pos.lerpVectors(S, E, 0.62 + 1.5 * c); else pos.lerpVectors(E, W, (c - 0.25) / 0.75 * 0.96); pos.addScaledVector(face, 0.012 - 0.0022 * i); plume(mix(-0.42, 0.5, c) * (0.6 + 0.6 * w.fan)); place(n, FOLD.second[i], k, fold0(FOLD.second[i].q)); });
    s.cap.forEach((n, i) => { const c = i / (CAPS - 1), k = smooth(k0 * 1.1); if (c < 0.4) pos.lerpVectors(S, E, 0.35 + 1.5 * c); else pos.lerpVectors(E, W, (c - 0.4) / 0.6 * 0.9); pos.addScaledVector(face, 0.034).addScaledVector(N, -0.005); plume(mix(-0.35, 0.3, c)); place(n, FOLD.cap[i], k, fold0(FOLD.cap[i].q)); });
    s.over.forEach((n, i) => { const c = i / (CAPS - 1), k = smooth(k0 * 1.05); if (c < 0.6) pos.lerpVectors(S, E, 0.05 + 1.5 * c); else pos.lerpVectors(E, W, (c - 0.6) / 0.4 * 0.85); pos.addScaledVector(face, 0.046).addScaledVector(N, -0.035); plume(0.1); place(n, FOLD.over[i], k, fold0(FOLD.over[i].q)); });
    // The fingers stand side by side along the handle and close round it.
    const g = clamp01(w.grip), wide = mix(0.021, 0.026, g), bend = (n, v) => J[n].quaternion.setFromAxisAngle(_a.set(1, 0, 0), v); s.finger.forEach(([one, two, three], i) => { const c = i - (FINGERS - 1) / 2, k = smooth(clamp01(k0 * 1.3 - 0.06 * i)); pos.copy(W).addScaledVector(A, c * wide).addScaledVector(P, 0.012 - 0.0012 * i + 0.012 * g).addScaledVector(H, -0.014 - 0.005 * Math.abs(c)); place(one, FOLD.finger[i], k, qf.copy(qh).multiply(qt.setFromAxisAngle(_a.set(0, 1, 0), Math.atan(c * w.fan * 0.24 * (1 - g))))); J[one].quaternion.multiply(_q.setFromAxisAngle(_a.set(1, 0, 0), k * mix(0.06, 0.14, g))); bend(two, k * mix(0.12, 1.75, g)); bend(three, k * mix(0.12, 1.7, g)); });
    { const [one, two, three] = s.thumb, k = smooth(clamp01(k0 * 1.3)); pos.copy(W).addScaledVector(A, -2.7 * wide).addScaledVector(P, mix(0.004, 0.012, g)); facing(_d.set(mix(-0.55, 0.12, g), -0.9 * g, 0.8), _u.set(0, 1, 0.9 * g), qs); if (qs.w < 0) qs.set(-qs.x, -qs.y, -qs.z, -qs.w); place(one, FOLD.finger[0], k, qf.copy(qh).multiply(qs)); bend(two, mix(0.1, 0.9, g) * k); bend(three, mix(0.1, 0.9, g) * k); }
  }

  /** One leg: the foot is where it is; thigh and shin find their bend, the ankle always behind. `foot`: [x, y, z, how far its heel is lifted]. */
  leg(s, foot, toe) {
    const J = this.skin.joints, body = this.o.body, hip = _a.set(s.o * HIP[0], HIP[1], HIP[2]).sub(this.skin.rest[this.j.body]).applyQuaternion(body.quaternion).add(body.position), x = foot[0] - hip.x, y = foot[1] + LEGS - 0.02 - hip.y, z = foot[2] - hip.z, far = clamp(Math.hypot(x, y, z), 0.1, L1 + L2 - 0.002), lean = Math.atan2(-z, -y), out = Math.atan2(x, Math.hypot(y, z)), bend = Math.acos(clamp((L1 * L1 + far * far - L2 * L2) / (2 * L1 * far), -1, 1)), knee = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - far * far) / (2 * L1 * L2), -1, 1));
    _q.copy(body.quaternion).invert(); J[s.thigh].quaternion.setFromEuler(_e.set(lean + bend, 0, out, 'ZXY')).premultiply(_q); J[s.shin].rotation.set(-knee, 0, 0); _r.setFromEuler(_e.set(lean + bend - knee, 0, out, 'ZXY')).invert(); const lift = foot[3] ?? 0; J[s.foot].quaternion.copy(_r).multiply(_q.setFromEuler(_e.set(lift * 0.9, s.o * 0.2, 0)));
    for (const t of s.toes) J[t.one].quaternion.setFromAxisAngle(t.axis, lift * 0.7 + toe * 0.3);
  }

  /** Where the middle of what a hand holds is, seen from its wrist: `at` so that a handle through `c` along `axis` lies in the closed fingers. */
  static grasp(c, axis, aim, side) { const H = V(aim[0] * side, aim[1], aim[2]), A = V(axis[0] * side, axis[1], axis[2]).normalize(); H.addScaledVector(A, -H.dot(A)).normalize(); const P = V().crossVectors(A, H), q = signed(H, P), at = V(c[0] * side, c[1], c[2]).addScaledVector(H, -0.024).addScaledVector(P, 0.019); return { at: [at.x * side, at.y, at.z], q, r: q }; }
  /** Where a joint is in the set, for things that go with her. */
  where(name, out = V()) { return this.o[name].getWorldPosition(out); }
  remove() { this.skin.mesh.geometry.dispose(); this.material.dispose(); this.skin.skeleton.dispose(); }
}
const _k = new THREE.Color(), _l = new THREE.Color();
