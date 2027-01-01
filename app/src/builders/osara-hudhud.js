/**
 * The hoopoe of "Skip counting" (osara.js): a warm buff bird with a long bent bill, wings barred black and white, and a fan of feathers with black ends on his head that opens as he lands. (hudhud: hoopoe.)
 *
 * One mesh on joints (osara-plume.js): a smooth body under small soft feathers, single big ones on wing, tail and crest. `pose()` takes what `stand()` gives.
 */
import { V, blend, clamp, clamp01, mix, smooth, some } from './osara-par.js';
import { KIND, Skin, eye, gaze, plumage, spine } from './osara-plume.js';

const BLACK = '#a3673f', SOOT = '#bd7142', PALE = '#c07a4e', HORN = '#2b2422', LEG = '#5b4a42', PINK = '#a8545a', DEEP = '#4a1720', LID = '#a8694a', RING = '#8a5236';
const BELLY = '#d9b48f', RED = '#efe0cc', QUILL = '#1d1715', QUILLTIP = '#1d1715', COVER = '#1d1715';
/** Everything here is measured with him as tall as one; so much bigger he stands in the set. */
export const SIZE = 0.125;
/** His body from the root of the tail to the neck: height, forward, half width, over and under the line. */
const BODY = spine([[0.3, -0.35, 0.05, 0.04, 0.05], [0.345, -0.255, 0.106, 0.085, 0.1], [0.412, -0.135, 0.172, 0.142, 0.17], [0.49, -0.02, 0.214, 0.178, 0.212], [0.572, 0.078, 0.222, 0.182, 0.222], [0.658, 0.148, 0.202, 0.166, 0.2], [0.738, 0.192, 0.174, 0.148, 0.182], [0.8, 0.212, 0.154, 0.137, 0.166]]);
/** His head: old numbers were for a small one; `T` sets it on this neck, a quarter bigger. */
const BIG = 1.2, HEADAT = [0.8, 0.212], T = (y, z) => [HEADAT[0] + (y - 1.055) * BIG, HEADAT[1] + (z - 0.175) * BIG];
const HEAD = spine([[0.985, 0.155, 0.122, 0.116, 0.126], [1.045, 0.155, 0.139, 0.13, 0.13], [1.084, 0.186, 0.15, 0.139, 0.142], [1.09, 0.234, 0.147, 0.138, 0.142], [1.083, 0.283, 0.128, 0.124, 0.123], [1.067, 0.33, 0.095, 0.096, 0.088], [1.053, 0.376, 0.054, 0.06, 0.044]].map(([y, z, w, a, b]) => [...T(y, z), w * BIG, a * BIG, b * BIG]));
const beak = (list) => spine(list.map(([y, z, ...r]) => [...T(1.04 + (y - 1.04) * 0.95, 0.33 + (z - 0.33) * 0.92), ...r.map((v) => v * BIG * 0.80)]));
const UPPER = beak([[1.050, 0.33, 0.040, 0.046, 0.012], [1.050, 0.42, 0.028, 0.032, 0.010], [1.036, 0.54, 0.020, 0.023, 0.009], [1.008, 0.67, 0.015, 0.017, 0.008], [0.966, 0.79, 0.010, 0.012, 0.006], [0.918, 0.89, 0.001, 0.001, 0.001]]), LOWER = beak([[1.034, 0.33, 0.036, 0.010, 0.030], [1.036, 0.42, 0.024, 0.008, 0.021], [1.023, 0.54, 0.017, 0.007, 0.015], [0.996, 0.67, 0.012, 0.006, 0.011], [0.955, 0.79, 0.008, 0.005, 0.007], [0.914, 0.88, 0.001, 0.001, 0.001]]);
const CREST = 10, FLIGHT = 22, FIRST = 12, EDGE = 10, TAIL = 11, HIP = [0.09, 0.36, -0.012], L1 = 0.205, L2 = 0.185;
/** Where the eye sits on the head, and which way it looks. */
const EYE = (() => { const { p, n } = HEAD.at(4.05, 0.33), r = 0.067; return { at: [p.x - n.x * r * 0.81, p.y - n.y * r * 0.81, p.z - n.z * r * 0.81], r, out: Math.atan2(n.x, n.z) * 0.82, up: n.y * 0.3 }; })();
const SHOULDER = [0.17, 0.655, 0.085], FOLDED = { open: 0, flap: 0.1, sweep: 0, twist: 0, spread: 1, bend: 0 };
/** How he stands when nothing happens. Lengths in his own measure, turns in radians. */
export const REST = {
  x: 0, y: 0, z: 0, yaw: 0, up: 0, fore: 0, side: 0, pitch: 0, roll: 0, chest: 0, neck: 0, long: 0, turn: 0, nod: 0, tilt: 0,
  crest: 0, beak: 0, tongue: 0, blink: 0, glad: 0, brow: 0, quirk: 0, worry: 0, lid: 0, eyeX: 0, eyeY: 0, L: FOLDED, R: FOLDED, tail: { up: 0, fan: 0.12, side: 0 }, ruffle: 0, shiver: 0,
  footL: [0.088, 0, 0.078], footR: [-0.088, 0, -0.022], tuck: 0, grip: 0,
};
export const stand = (more = {}) => ({ ...REST, ...more, L: { ...FOLDED, ...more.L }, R: { ...FOLDED, ...more.R }, tail: { ...REST.tail, ...more.tail } });

/**
 * The folded wing as a surface on his side: `u` from its round front (0) to the tip over the tail (1),
 * `v` from its upper edge (0) to its lower (1). Gives the place, and which way is out.
 */
const LONG = 0.9;
function side(u, v) {
  const f = u / 0.56, on = (s, a) => BODY.point(s, a), at = (g) => { const s = mix(5.0, 1.45, g), a = mix(mix(0.3, 1.02, smooth(g * 2.6)), mix(-0.3, -0.52, smooth(g * 2.2)) + 0.2 * smooth((g - 0.4) / 0.6), v); return on(s, a); }; let p, n; const e = 0.03;
  const place = (g, w) => { const s = mix(5.0, 1.45, g), a = mix(mix(0.3, 1.02, smooth(g * 2.6)), mix(-0.3, -0.52, smooth(g * 2.2)) + 0.2 * smooth((g - 0.4) / 0.6), w); return on(s, a); };
  if (f <= 1) { p = at(f); n = place(f, v + e).sub(place(f, v - e)).cross(place(f + e, v).sub(place(f - e, v))); } else { const q = (f - 1) / (1 / 0.56 - 1), a = place(1, v), b = place(0.9, v), tip = V(0.052, 0.255 - 0.035 * v, -0.655), slope = a.clone().sub(b).multiplyScalar(10 * 0.75), k = q * q * (3 - 2 * q) * 0.55 + q * 0.45; p = a.clone().addScaledVector(slope, q * (1 - q) * 0.45).lerp(tip, k); n = place(1, v + e).sub(place(1, v - e)).cross(a.clone().sub(b)); n.normalize().lerp(V(0.75, 0.62, 0), smooth(q * 1.4)); }
  n.normalize(); if (n.x < 0) n.negate(); return { p, n };
}
const _a = V(), _b = V(), _c = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion();
const facing = (dir, up, out = new THREE.Quaternion()) => { _c.copy(dir).normalize(); _a.crossVectors(up, _c).normalize(); _b.crossVectors(_c, _a); return out.setFromRotationMatrix(_m.makeBasis(_a, _b, _c)); };
/** A feather on that surface: from (u, v), `long` metres, towards the lane `to`; `off` metres out. */
const lying = (u, v, long, to, off) => { const a = side(u, v), b = side(Math.min(1.02, u + long / LONG), to), m = side(Math.min(1, u + (0.5 * long) / LONG), mix(v, to, 0.5)), p = a.p.clone().addScaledVector(a.n, off); return { p, q: facing(b.p.clone().addScaledVector(b.n, off * 0.7).sub(p), m.n) }; };

/** Every big feather of a wing: how it lies folded, where on the arm it stands when spread, how long it is. */
const QUILLS = Array.from({ length: FLIGHT }, (_, k) => {
  const hand = k >= FIRST, h = hand ? (k - FIRST) / (FLIGHT - 1 - FIRST) : 0, a = Math.min(1, k / (FIRST - 1)), long = hand ? 0.42 + 0.12 * Math.sin(Math.PI * (0.14 + 0.62 * h)) : 0.315 + 0.02 * Math.sin(a * 5) + 0.03 * a;
  return { hand, h, a, long, wide: hand ? mix(0.09, 0.066, h) : 0.1, folded: hand ? lying(mix(0.27, 0.43, h), mix(0.84, 0.74, h), long, mix(0.72, 0.45, h), 0.006 - 0.005 * h) : lying(mix(0.43, 0.2, a), mix(0.14, 0.82, a), long, mix(0.3, 0.86, a), 0.017 - 0.01 * a) };
});
/** The sleeve: ribs across the arm, each with its place on the folded wing. */
const RIBS = Array.from({ length: EDGE }, (_, k) => { const s = k / (EDGE - 1), u = 0.27 * (1 - Math.sin(Math.PI * s) ** 1.05), v = 0.5 - 0.46 * Math.cos(Math.PI * s); return { s, long: mix(0.2, 0.09, smooth((s - 0.5) / 0.4)) * mix(0.8, 1, smooth(s * 4)) * mix(1, 0.3, smooth((s - 0.84) / 0.16)), folded: lying(u, v, 0.22, mix(0.12, 0.9, s), 0.021 * smooth((s - 0.38) / 0.36) * smooth((1.06 - s) / 0.35) - 0.010) }; });

export class Hudhud {
  constructor() {
    const S = this.skin = new Skin(), j = this.j = {}, at = (y, z) => [0, ...T(y, z)]; this.group = S.group; this.material = plumage();
    j.body = S.joint(null, [0, 0.42, -0.06]); j.chest = S.joint(j.body, [0, 0.56, 0.08]); j.neck = S.joint(j.chest, [0, 0.66, 0.15]); j.nape = S.joint(j.neck, [0, 0.735, 0.192]); j.head = S.joint(j.nape, [0, ...HEADAT]); j.jaw = S.joint(j.head, at(1.038, 0.3)); j.tongue = S.joint(j.jaw, at(1.04, 0.36)); j.tip = S.joint(j.tongue, at(1.04, 0.43)); j.tail = S.joint(j.body, [0, 0.312, -0.325]);
    this.trunk(S, j); this.face(S, j); this.sides = [1, -1].map((o) => this.side(S, j, o)); this.tailOf(S, j);
    S.finish(this.material); this.o = Object.fromEntries(Object.entries(j).map(([k, n]) => [k, S.joints[n]])); this.home = Object.fromEntries(Object.entries(this.o).map(([k, o]) => [k, o.position.clone()])); this.triangles = S.triangles; this.eyeAt = [EYE.at[0], EYE.at[1] - HEADAT[0], EYE.at[2] - HEADAT[1]]; this.group.scale.setScalar(SIZE); this.pose(stand());
  }

  trunk(S, j) {
    const stops = [[2.5, j.body], [4.2, j.chest], [5.3, j.neck], [6.2, j.nape], [7, j.head]], bones = (s) => { let i = 0; while (i < stops.length - 1 && s > stops[i + 1][0]) i += 1; if (i === stops.length - 1 || s <= stops[0][0]) return [[stops[i][1], 1]]; const k = smooth((s - stops[i][0]) / (stops[i + 1][0] - stops[i][0])); return [[stops[i][1], 1 - k], [stops[i + 1][1], k]]; };
    // Pale and warm round the neck, darker and darker over the breast to the belly; black on the back and on the bib under his beak.
    const hue = new THREE.Color(), _hue = new THREE.Color(), C = Object.fromEntries(Object.entries({ back: BLACK, breast: PALE, belly: BELLY, red: RED, head: SOOT }).map(([k, v]) => [k, new THREE.Color(v)]));
    const coat = (s, a) => { const up = Math.sin(a), low = smooth((0.42 - up) / 0.5); hue.copy(C.belly).lerp(C.breast, smooth((s - 3.6) / 1.9)); hue.lerp(C.red, smooth((1.55 - s) / 0.55) * smooth((-0.05 - up) / 0.35)); _hue.copy(C.back); return hue.lerp(_hue, 1 - low).lerp(C.head, smooth((s - 6.0) / 0.55)).getHex(); };
    /** How far a place lies under the folded wing. */
    const under = (s, a, in_ = 0) => { const h = Math.asin(clamp(Math.sin(a), -1, 1)); return smooth((s - 1.5) / 0.8) * smooth((4.62 - in_ * 2 - s) / 0.8) * smooth((h + 0.5 - in_) / 0.3) * smooth((1.0 - h) / 0.35); };
    const tone = coat, shine = () => 0;
    S.loft(BODY, { rows: 26, across: 26, color: tone, bones, kind: KIND.coat, sheen: shine, tiles: 5, ruffle: 0.045, inset: (s, a) => 0.024 * under(s, a) });
    // (Under the folded wing he is a little hollow, so that it lies in him and not on him.) Loose tufts, thickest where he is fluffy: breast, belly, flanks. They lie as the coat lies and end in frayed tips.
    S.cover(BODY, { from: 5.95, to: 0.5, gap: (s) => (s > 5 ? [0.042, 0.05] : [0.05, 0.058]), make: (s, a, i) => { const up = Math.sin(a), low = clamp01(0.35 - up), r = some(i * 31 + a * 7, 2); if ((up > 0.55 && s < 4.6) || (s < 4.95 && s > 1.2 && up > -0.46)) return null; return { long: (0.056 + 0.024 * r) * (0.9 + 0.35 * low), wide: 0.036 + 0.014 * r, color: tone(s - 0.3, a), tip: tone(s - 0.6, a), shape: 'soft', bones: bones(s), sheen: 0, cup: 0.3, bend: 0.2, lift: 0.08 + 0.1 * r + 0.1 * low, off: -0.006, ruffle: 0.06, round: BODY.at(s, a).n, turn: (r - 0.5) * 0.5 }; } }); this.hood(S, bones); const open_ = coat; const loose = this.loosen(S, j, bones); this.cuff(S, loose, open_); this.flank(S, loose, open_);
  }

  /** His black hood ends in ragged tips that lie on the pale neck, all the way round: so head and neck are one, however he turns. */
  hood(S, bones) { const b = new THREE.Color(SOOT), p = new THREE.Color(PALE), hue = new THREE.Color(); for (let row = 0; row < 3; row += 1) for (let i = 0; i < 38; i += 1) { const r = some(i + row * 50, 81), a = ((i + row * 0.33 + 0.3 * (r - 0.5)) / 38) * Math.PI * 2, s = 6.9 - 0.2 * row + 0.12 * some(i + row * 50, 82), { p: at, n, t } = BODY.at(s, a), long = (0.045 + 0.022 * r * r) * (1 - 0.12 * row); S.blade({ p: at.addScaledVector(n, 0.005 + 0.003 * (2 - row)), dir: t.clone().multiplyScalar(-1).addScaledVector(n, 0.27).addScaledVector(n.clone().cross(t), 0.24 * (some(i + row * 50, 83) - 0.5)), up: n, long, wide: 0.032 + 0.012 * r, color: SOOT, tip: hue.copy(b).lerp(p, row === 2 ? 0.34 : 0.14).getHex(), shape: 'soft', bones: bones(s - 0.55), sheen: 0, cup: 0.3, bend: 0.13, ruffle: 0.02, round: n, seed: 1 + some(i + row * 50, 84) }); } }

  /** Feathers of the breast that lie over the front edge of the folded wing, so that it grows out of him. */
  cuff(S, bones, tone) { for (let row = 0; row < 3; row += 1) for (let i = 0; i < 34; i += 1) { const o = i % 2 ? 1 : -1, k = Math.floor(i / 2) / 16, r = some(i + row * 40, 71), h = mix(-0.62, 0.86, k), top = smooth((h - 0.05) / 0.3) * (1 - smooth((h - 0.6) / 0.22)), s = 5.42 + 0.3 * top - 0.34 * (h - 0.1) ** 2 - row * 0.15 + 0.12 * (r - 0.5), a = o > 0 ? h : Math.PI - h, { p, n, t } = BODY.at(s, a); S.blade({ p: p.addScaledVector(n, 0.014 + row * 0.004 + 0.009 * top), dir: t.clone().multiplyScalar(-1).addScaledVector(n, (h > 0.62 ? 0.14 : 0.36) + 0.12 * top), up: n, long: 0.084 + 0.036 * r + 0.024 * top, wide: 0.04 + 0.014 * some(i, 72), color: tone(s, a), tip: tone(s - 1.3, a), shape: 'soft', bones: bones(s, o), cup: 0.3, bend: 0.2, round: n, ruffle: 0.03, seed: 1 + some(i + row * 40, 73) }); } }

  /**
   * The feathers that lie over the folded wing (`cuff`, `flank`) hang on joints of their own, two on each side. As soon
   * as the wing leaves its place they lie down into the coat (`wing`): else a half open wing would stand under them and
   * look out between them in small dark pieces.
   */
  loosen(S, j, bones) {
    const at = (up) => [1, -1].map((o) => S.joint(up, [o * 0.1, 0.56, 0.08])), chest = at(j.chest), neck = at(j.neck); this.loose = [0, 1].map((k) => [chest[k], neck[k]]);
    return (s, o) => { const k = o > 0 ? 0 : 1; return bones(s).map(([n, share]) => [n === j.neck ? neck[k] : n === j.chest || n === j.body ? chest[k] : n, share]); };
  }

  /** Loose feathers of his side that lie over the front edge of the folded wing from the shoulder to the belly: no hard line is left there. */
  flank(S, bones, tone) {
    const spots = []; for (let s = 1.4; s < 5.8; s += 0.2) for (let a = -0.9; a < 1.2; a += 0.15) spots.push([s, a, BODY.at(s, a).p]);
    for (let row = 0; row < 2; row += 1) for (let i = 0; i < 15; i += 1) { const k = mix(0.36, 1, (i + row * 0.5) / 14.5) * (EDGE - 1), n = Math.min(EDGE - 2, Math.floor(k)), f = k - n, r = some(i + row * 20, 91), A = RIBS[n].folded, B = RIBS[n + 1].folded, q = A.q.clone().slerp(B.q, f), back = V(0, 0, 1).applyQuaternion(q), up = V(0, 1, 0).applyQuaternion(q), p = A.p.clone().lerp(B.p, f).addScaledVector(back, -0.056 - 0.01 * r - 0.016 * row).addScaledVector(up, 0.007 + 0.003 * row);
      let near = spots[0], best = 9; for (const one of spots) { const d = one[2].distanceToSquared(p); if (d < best) { best = d; near = one; } }
      const [s, a] = near, long = (0.088 + 0.036 * r + 0.012 * row) * (1 - 0.38 * smooth((k / (EDGE - 1) - 0.84) / 0.1)); for (const o of [1, -1]) { const turn = (v) => V(v.x * o, v.y, v.z); S.blade({ p: turn(p), dir: turn(back.clone().addScaledVector(up, 0.4)), up: turn(up), long, wide: 0.044 + 0.012 * some(i, 92), color: tone(s, a), tip: tone(s - 0.5, a), shape: 'soft', bones: bones(s, o), cup: 0.3, bend: 0.2, round: turn(up), ruffle: 0.03, seed: 1 + some(i + row * 20, 93) }); } }
  }

  face(S, j) {
    const head = [[j.head, 1]], jaw = [[j.jaw, 1]], e = V(...EYE.at), b = new THREE.Color(SOOT), ring = new THREE.Color(RING), hue = new THREE.Color(), nearEye = (s, a) => { const p = HEAD.point(s, a), d = Math.hypot(Math.abs(p.x) - e.x, p.y - e.y, p.z - e.z); return smooth((0.115 - d) / 0.05); }, pale = new THREE.Color(PALE), nape = () => 0;
    S.loft(HEAD, { rows: 22, across: 30, color: (s, a) => { return hue.copy(b).lerp(ring, 0.42 * nearEye(s, a)).lerp(pale, nape(s, a)).getHex(); }, bones: () => head, kind: KIND.coat, sheen: 0, tiles: 7 });
    // A few tufts: on the crown they stand up when he is startled, at the throat they hang like a small beard.
    S.cover(HEAD, { from: 4.1, to: 0.3, gap: () => [0.05, 0.056], make: (s, a, i) => { const r = some(i * 17 + a * 5, 4), up = Math.sin(a), q = HEAD.at(s, a); if (nearEye(s, a) > 0.02 || up < 0.35 || s < 1.9 || (s > 3.2 && up < 0.5)) return null; const throat = clamp01(-up * 1.4 - 0.3); return { long: 0.06 + 0.02 * r + 0.03 * throat, wide: 0.032 + 0.01 * r, color: hue.copy(b).lerp(pale, nape(s - 0.2, a)).getHex(), tip: hue.copy(b).lerp(pale, nape(s - 0.7, a)).getHex(), shape: 'soft', bones: head, sheen: 0, cup: 0.3, bend: 0.16, lift: 0.08 + 0.12 * r + 0.1 * throat, off: -0.005, ruffle: 0.045, round: q.n, turn: (r - 0.5) * 0.4 }; } });
    // Where the head goes over into the neck, dark tips hang raggedly over the pale: some long, some short.
    for (let i = 0; i < 76; i += 1) { const r = some(i, 6), o = i % 2 ? 1 : -1, back = i >= 50, k = back ? (i - 50) / 26 : i / 50, s = back ? 0.1 + 0.7 * some(i, 7) : mix(0.5, 4.5, k), a = back ? mix(-0.4, Math.PI + 0.4, k) : (o > 0 ? 0 : Math.PI) - o * mix(0.42, 1.02, some(i, 8)), { p, n } = HEAD.at(s, a), d = V(0, -1, back ? -0.75 : -0.42).addScaledVector(n, back ? 0.1 : -0.16); S.blade({ p: p.addScaledVector(n, -0.004), dir: d, up: n, long: 0.045 + 0.028 * r * r + (back ? 0.01 : 0), wide: 0.036 + 0.012 * some(i, 9), color: SOOT, tip: hue.copy(b).lerp(pale, 0.1 + 0.22 * r).getHex(), shape: 'soft', bones: head, sheen: 0, cup: 0.3, bend: 0.16, ruffle: 0.02, round: n, seed: 1 + some(i, 10) }); }
    // A soft pale cheek under the eye and behind it, and over it the small red patch: so his face is read from afar.
    for (const o of [1, -1]) for (let i = 0; i < 58; i += 1) { const red = i >= 42, k = red ? (i - 42) / 15 : i / 41, r = some(i, 61), s = red ? mix(3.45, 2.75, Math.floor(k * 3.99) / 3) + 0.06 * r : mix(4.75, 2.35, Math.floor(k * 6.99) / 6) + 0.08 * r, across = red ? ((i - 42) % 4) / 3 : (i % 6) / 5, low = red ? -0.02 : -0.95, high = red ? 0.30 : mix(-0.30, -0.02, clamp01((4.3 - s) / 1.2)), side = mix(low, high, across), a = o > 0 ? side : Math.PI - side, { p, n, t } = HEAD.at(s, a); S.blade({ p: p.addScaledVector(n, red ? 0.004 : 0.000), dir: t.clone().negate().addScaledVector(n, 0.12), up: n, long: red ? 0.052 : 0.062 + 0.014 * r, wide: red ? 0.026 : 0.040, color: red ? '#c07a50' : '#c98a62', tip: red ? '#cf8f68' : '#dba27c', shape: 'soft', kind: KIND.fine, bones: head, sheen: 0, cup: 0.35, bend: 0.10, round: n, seed: 1 + r }); }
    // The crest: a fan of long feathers with black ends, each on a joint of its own: it lies back, and opens when he lands.
    this.crown = Array.from({ length: CREST }, (_, i) => { const k = i / (CREST - 1), q = HEAD.point(mix(4.35, 1.7, k), Math.PI / 2, -0.02), n = S.joint(j.head, [0, q.y, q.z]); for (const o of [-1, 0, 1]) { const long = (0.30 + 0.15 * Math.sin(Math.PI * (0.15 + 0.7 * k))) * (o ? 0.93 : 1); S.blade({ p: V(o * 0.010, q.y, q.z + o * 0.004), dir: V(o * 0.075, 1, 0), up: V(o * 0.5 + 0.01, 0, 1), long, wide: 0.078, color: '#cf8a5c', tip: '#dc9b6a', shape: 'cover', kind: KIND.quill, bones: [[n, 1]], sheen: -4, cup: 0.25, bend: 0.03, seed: some(i * 3 + o, 41) }); } return { n, k }; });
    // Beak: two halves, horn outside, rose inside; over its thick root lie soft bristles.
    const inside = (up) => (s, a) => (Math.sin(a) * up > 0.72 && s < 3.3 ? (s < 0.9 ? DEEP : PINK) : HORN);
    S.loft(UPPER, { rows: 12, across: 16, color: inside(-1), bones: () => head, kind: KIND.beak }); S.loft(LOWER, { rows: 10, across: 16, color: () => HORN, bones: () => jaw, kind: KIND.beak });
    for (let row = 0; row < 3; row += 1) for (let i = 0; i < 13; i += 1) { const a = mix(0.14, Math.PI - 0.14, (i + (row % 2) * 0.5) / 12.5), r = some(i + row * 20, 3), { p, n, t } = HEAD.at(5.7 - row * 0.42, a); S.blade({ p: p.addScaledVector(n, -0.004), dir: t.clone().addScaledVector(n, 0.1 + 0.08 * r), up: n, long: 0.052 + 0.014 * r, wide: 0.03, color: SOOT, tip: '#d2946c', shape: 'soft', kind: KIND.fine, bones: head, sheen: 0, cup: 0.5, bend: 0.12, round: n }); }
    for (let row = 0; row < 2; row += 1) for (let i = 0; i < 9; i += 1) { const a = mix(Math.PI + 0.35, Math.PI * 2 - 0.35, (i + row * 0.5) / 8.5), r = some(i + row * 20, 23), { p, n, t } = HEAD.at(5.35 - row * 0.4, a); S.blade({ p: p.addScaledVector(n, -0.003), dir: t.clone().addScaledVector(n, 0.12), up: n, long: 0.045 + 0.012 * r, wide: 0.032, color: SOOT, tip: '#d2946c', shape: 'soft', kind: KIND.fine, bones: [[j.head, 0.5], [j.jaw, 0.5]], sheen: 0, cup: 0.5, bend: 0.1, round: n }); }
    S.shape(new THREE.SphereGeometry(1, 12, 8), new THREE.Matrix4().makeTranslation(0, ...T(1.044, 0.328)).scale(V(0.054, 0.042, 0.046)), DEEP, KIND.mouth, head);
    S.tube([[1.036, 0.34, 0.014], [1.038, 0.375, 0.0155], [1.038, 0.4, 0.015], [1.0375, 0.42, 0.014], [1.036, 0.44, 0.0125], [1.035, 0.456, 0.0095], [1.034, 0.466, 0.006], [1.033, 0.471, 0.001]].map(([y, z, r]) => [0, ...T(y, z), r * BIG]), { across: 8, flat: 0.42, color: '#cc6470', kind: KIND.mouth, bones: (k) => (k < 0.35 ? [[j.tongue, 1]] : k < 0.5 ? [[j.tongue, 0.5], [j.tip, 0.5]] : [[j.tip, 1]]) });
  }

  /** Eye, lids, brow, mouth corner, wing and leg of one side: `o` is 1 for his left. */
  side(S, j, o) {
    const out = { o, eye: eye(S, j.head, o, { ...EYE, lid: LID, rim: '#0f0b0a' }) }, { at, look } = out.eye, e = V(...at), n = V(0, 0, 1).applyMatrix4(look), side_ = V(1, 0, 0).applyMatrix4(look), up = V(0, 1, 0).applyMatrix4(look), R = EYE.r;
    out.brow = S.joint(j.head, [at[0] + side_.x * 0 , at[1] + R, at[2]]); out.corner = S.joint(j.head, [o * 0.09, ...T(1.045, 0.31)]);
    // A soft paler ring of small feathers; over the eye they are his brow and move.
    for (let row = 0; row < 2; row += 1) for (let i = 0; i < 26; i += 1) { const a = ((i + row * 0.5) / 26) * Math.PI * 2, r = some(i + row * 40, 5), c = Math.cos(a), s = Math.sin(a), p = e.clone().addScaledVector(side_, c * R * (0.98 + row * 0.2)).addScaledVector(up, s * R * (0.98 + row * 0.2)).addScaledVector(n, R * (0.42 - row * 0.12)), d = side_.clone().multiplyScalar(c).addScaledVector(up, s).addScaledVector(n, -0.5).addScaledVector(V(0, -0.1, -1), 0.55); if (s > 0.35 && row) continue; S.blade({ p, dir: d, up: n.clone().addScaledVector(d, 0.5), long: 0.044 * (0.8 + 0.4 * r), wide: 0.017, color: row ? '#b5714a' : '#8a5236', tip: row ? '#c9835a' : '#b5714a', shape: 'soft', kind: KIND.fine, bones: [[j.head, 1]], sheen: 0.15, cup: 0.3, bend: 0.1, round: n.clone().addScaledVector(d, 0.5).normalize() }); }
    // His brow: a soft paler bow of longer feathers, brushed back.
    const back = side_.clone().multiplyScalar(o), brow = [[out.brow, 1]]; for (let row = 0; row < 3; row += 1) for (let i = 0; i < 13; i += 1) { const k = (i + (row % 2) * 0.5) / 12.5, a = mix(-0.95, 1.05, k), r = some(i + row * 20, 15), high = R * (1.12 + 0.13 * row), at_ = e.clone().addScaledVector(back, Math.sin(a) * high).addScaledVector(up, Math.cos(a) * high * 1.02).addScaledVector(n, R * (0.3 - 0.16 * row + 0.1 * (1 - Math.abs(a)))), d = back.clone().multiplyScalar(0.9).addScaledVector(up, 0.5 - 0.75 * Math.max(0, a)).addScaledVector(n, -0.55); S.blade({ p: at_, dir: d, up: n.clone().addScaledVector(up, 0.5), long: (0.046 + 0.014 * r) * (1 - 0.2 * Math.abs(a)), wide: 0.017, color: ['#a5633f', '#b5714a', '#c07a50'][row], tip: ['#b5714a', '#c07a50', '#c9835a'][row], shape: 'soft', kind: KIND.fine, bones: brow, sheen: 0.12, cup: 0.4, bend: 0.12, round: n.clone().addScaledVector(up, 0.7).normalize() }); }
    S.tube(Array.from({ length: 7 }, (_, i) => { const k = i / 6, q = HEAD.at(mix(5.8, 4.72, k), mix(-0.2, -0.02, k ** 1.7)), r = 0.0046 * Math.sin(Math.PI * mix(0.3, 0.99, k)) + 0.0004, in_ = r * 0.72; return [o * (q.p.x - q.n.x * in_), q.p.y - q.n.y * in_, q.p.z - q.n.z * in_, r]; }), { across: 6, color: '#0b0a0d', bones: (k) => [[j.head, 1 - k], [out.corner, k]], kind: KIND.skin });

    // Wing. Each flight feather is built along +z at its own joint, with a broad short one over its foot.
    const y = V(0, 1, 0), z = V(0, 0, 1); out.quills = QUILLS.map((w, k) => { const p = [o * 0.4, 0.7, 0], n_ = S.joint(j.chest, p), b = [[n_, 1]], lean = o * (w.hand ? mix(0.6, 0.95, w.h) : 0.4);
      S.blade({ p: V(...p), dir: z, up: y, long: w.long, wide: w.wide, color: QUILL, tip: QUILLTIP, shape: 'flight', kind: KIND.quill, bones: b, sheen: -1, lean: -lean, bend: w.hand ? 0.06 : 0.1, cup: 0.2, seed: some(k, 9) });
      S.blade({ p: V(p[0], p[1] + 0.007, p[2] - 0.01), dir: z.clone().addScaledVector(y, 0.03), up: y, long: w.long * (w.hand ? 0.4 : 0.54), wide: w.wide * 1.1, color: COVER, tip: COVER, shape: 'cover', kind: KIND.quill, bones: b, sheen: -2, cup: 0.08, bend: 0.1, lean: -lean * 0.3, seed: some(k, 19) }); return n_; });
    this.sleeve(S, j, o, out);

    // Leg: thigh in soft feathers, scaly shin, three toes in front and one behind, each with a claw.
    const hip = [o * HIP[0], HIP[1], HIP[2]], ankle = [hip[0], HIP[1] - L1, HIP[2]], foot = [hip[0], ankle[1] - L2, HIP[2]]; out.thigh = S.joint(j.body, hip); out.shin = S.joint(out.thigh, ankle); out.foot = S.joint(out.shin, foot); const th = [[out.thigh, 1]], sh = [[out.shin, 1]];
    const trouser = spine([[hip[1] - L1 * 0.95, HIP[2], 0.02, 0.022, 0.022], [hip[1] - L1 * 0.7, HIP[2], 0.038, 0.044, 0.044], [hip[1] - L1 * 0.34, HIP[2], 0.066, 0.082, 0.08], [hip[1] + 0.04, HIP[2], 0.084, 0.104, 0.1]]), moved = { ...trouser, at: (s, a) => { const q = trouser.at(s, a); q.p.x += hip[0]; return q; } }, dusk = new THREE.Color('#cbbda6').getHex();
    S.loft(moved, { rows: 7, across: 12, color: dusk, bones: () => th, kind: KIND.coat, sheen: 0, tiles: 3 }); S.cover(moved, { from: 2.7, to: 0.5, gap: () => [0.045, 0.05], make: (s, a, i) => { const r = some(i * 5 + a, 3); return { long: 0.066 + 0.022 * r, wide: 0.044, color: dusk, tip: '#e2d6c1', shape: 'soft', bones: th, sheen: 0, cup: 0.3, bend: 0.12, lift: 0.14 + 0.08 * r, off: -0.004, ruffle: 0.03, round: moved.at(s, a).n, turn: (r - 0.5) * 0.4 }; } });
    S.tube([[ankle[0], ankle[1] + 0.045, ankle[2], 0.018], [ankle[0], ankle[1], ankle[2] - 0.003, 0.0225], [ankle[0], ankle[1] - 0.045, ankle[2], 0.016], [ankle[0], foot[1] + 0.045, foot[2], 0.0155], [ankle[0], foot[1] + 0.012, foot[2], 0.021]], { across: 8, color: LEG, kind: KIND.scale, bones: (k) => (k < 0.2 ? th : sh) });
    out.toes = [[0.06, 0.135], [0.56, 0.112], [-0.52, 0.112], [Math.PI, 0.09]].map(([a, long]) => { const d = V(Math.sin(a * o), 0, Math.cos(a)), root = [foot[0] + d.x * 0.008, foot[1] + 0.016, foot[2] + d.z * 0.008], mid = [foot[0] + d.x * long * 0.5, foot[1] + 0.014, foot[2] + d.z * long * 0.5], one = S.joint(out.foot, root), two = S.joint(one, mid), q = (k, y_, r) => [foot[0] + d.x * long * k, foot[1] + y_, foot[2] + d.z * long * k, r]; S.tube([q(0, 0.018, 0.017), q(0.2, 0.021, 0.0145), q(0.42, 0.016, 0.016), q(0.52, 0.016, 0.0135), q(0.8, 0.014, 0.0145), q(0.86, 0.016, 0.0115), q(1, 0.013, 0.007), q(1.12, 0.001, 0.0015)], { across: 7, color: (k) => (k > 0.72 ? '#17161b' : LEG), kind: KIND.scale, bones: (k) => (k < 0.38 ? [[one, 1]] : [[two, 1]]) }); return { one, two, axis: V(d.z, 0, -d.x) }; });
    return out;
  }

  /** The sleeve of small feathers over the arm: a skin from rib to rib, round in front, thin behind, and it ends in strands. At the shoulder its front is as pale as the breast, over the edge and under it too, so that no dark line stands there when he lifts it. Ruffled feathers rise only behind that edge: else it would gape. */
  sleeve(S, j, o, out) {
    const ROLL = 0.034, chord = 8, belly = new THREE.Color('#a48d78').getHex(), ink = new THREE.Color(BLACK), pale = new THREE.Color(PALE), low = new THREE.Color('#a48d78'), mantle = new THREE.Color(), first = S.size, n = chord * 2, p = [o * 0.4, 0.7, 0], over = (c) => 0.012 * smooth(c / 0.4) * (1 - 0.6 * smooth((c - 0.4) / 0.6)) - ROLL * (1 - Math.min(1, c / 0.42)) ** 2.4; out.edges = RIBS.map((w, k) => { const soft = (c) => smooth((0.46 - c) / 0.3) * smooth((w.s - 0.2) / 0.14) * smooth((1.2 - w.s) / 0.2), breast = pale.clone().lerp(low, 0.8 * smooth((w.s - 0.5) / 0.4)), joint = S.joint(j.chest, p), b = [[joint, 1]], thick = mix(1, 0.5, smooth((w.s - 0.4) / 0.4)) * mix(1, 0.15, smooth((w.s - 0.84) / 0.16));
      for (let q = 0; q <= n; q += 1) { const under = q > chord, c = (under ? n - q : q) / chord, z = w.long * c ** 1.6 - 0.02, y = under ? (-0.02 - (ROLL - 0.02) * (1 - Math.min(1, c / 0.3)) - 0.012 * Math.sin(Math.PI * Math.min(1, c * 2))) * thick * (1 - c) ** 1.2 : over(c) * thick, e = 0.02, slope = (over(Math.min(1, c + e)) - over(Math.max(0, c - e))) * thick / (w.long * (Math.min(1, c + e) ** 1.6 - Math.max(0, c - e) ** 1.6)); S.corner(V(p[0], p[1] + y, p[2] + z), under ? V(0, -1, -1.6 * (1 - Math.min(1, c * 3)) - 0.1).normalize().lerp(V(0, 1, -0.3), soft(c) * smooth((0.4 - c) / 0.3)).normalize() : V(0, 1, -clamp(slope, -0.3, mix(3, 0.3, soft(c)))).normalize(), under && c > 0.05 ? mantle.set(belly).lerp(breast, soft(c)).getHex() : mantle.copy(ink).lerp(breast, soft(c)).getHex(), KIND.coat, (w.s * 2.2 + 0.1) * o, -(w.long * c) / 0.17 + k * 0.01, b, 0, under ? 0 : 0.02 * smooth(c / 0.3), under ? c * 1.3 : c); } return joint; });
    for (let i = 0; i < EDGE - 1; i += 1) for (let q = 0; q < n; q += 1) { const a = first + i * (n + 1) + q, b = a + n + 1; if (o < 0) S.index.push(a, a + 1, b, b, a + 1, b + 1); else S.index.push(a, b, a + 1, b, b + 1, a + 1); }
  }

  tailOf(S, j) {
    this.fan = Array.from({ length: TAIL }, (_, k) => { const c = k - (TAIL - 1) / 2, p = [0, 0.315, -0.325], n = S.joint(j.tail, p), top = 0.016 - Math.abs(c) * 0.003; S.blade({ p: V(c * 0.006, p[1] + top, p[2]), dir: V(0, 0, -1), up: V(0, 1, 0), long: 0.4 - Math.abs(c) * 0.01, wide: 0.084, color: '#1d1715', tip: '#1d1715', shape: 'tail', kind: KIND.quill, bones: [[n, 1]], sheen: -3, lean: Math.sign(c) * 0.35, bend: 0.05, cup: 0.3, seed: some(k, 29) }); return { n, c }; });
    for (let r = 0; r < 3; r += 1) for (let i = 0; i < 5; i += 1) for (const up of [1, -1]) { const c = i - 2 + (r % 2) * 0.5; S.blade({ p: V(c * 0.02, 0.315 + up * (0.02 + r * 0.009), -0.275 - 0.035 * (2 - r)), dir: V(c * 0.07, up * 0.02 - 0.02, -1), up: V(c * 0.12, up, 0), long: 0.15 - r * 0.012, wide: 0.066, color: up > 0 ? BLACK : RED, tip: up > 0 ? '#e9d6bf' : '#f6ecdc', shape: 'soft', bones: [[j.tail, 1]], sheen: 0, cup: 0.35, bend: 0.1, ruffle: 0.02 }); }
  }

  /** Sets every joint for how he stands at this moment (see REST). */
  pose(p) {
    const { o, home, group, skin } = this, J = skin.joints, u = this.material.userData.uniforms; this.now = p; group.position.set(p.x, p.y, p.z); group.rotation.set(0, p.yaw, 0); u.ruffle.value = p.ruffle; u.shiver.value = p.shiver; u.glad.value = clamp01(p.glad) * (1 - p.blink);
    o.body.position.copy(home.body); o.body.position.x += p.side; o.body.position.y += p.up; o.body.position.z += p.fore; o.body.rotation.set(p.pitch, 0, p.roll);
    o.chest.rotation.set(p.chest, 0, 0); const part = p.turn;
    o.neck.position.copy(home.neck); o.nape.position.copy(home.nape); o.head.position.copy(home.head); o.nape.position.multiplyScalar(1 + p.long * 4.6); o.head.position.multiplyScalar(1 + p.long * 5.4);
    o.neck.rotation.set(p.neck * 0.6 + p.nod * 0.16, part * 0.2, 0, 'YXZ'); o.nape.rotation.set(p.neck * 0.4 + p.nod * 0.24, part * 0.3, p.tilt * 0.25, 'YXZ');
    // The head stays level whatever the body does: turn and nod are counted from upright.
    o.head.rotation.set(p.nod * 0.6 - p.neck - p.chest - p.pitch, part * 0.5, p.tilt * 0.75 - p.roll * 0.7, 'YXZ');
    for (const { n, k } of this.crown) J[n].rotation.x = mix(-1.52 - 0.10 * k, mix(0.40, -1.35, k), clamp01(p.crest)); o.jaw.rotation.x = p.beak * 0.16; o.tongue.rotation.x = -p.beak * 0.14; o.tongue.position.copy(home.tongue); o.tongue.position.z += p.tongue * 0.085; o.tongue.position.y += p.beak * 0.012; o.tip.rotation.x = p.tongue * 0.75;
    for (const s of this.sides) {
      const glad = gaze(J, s.eye, { ...p, slant: p.worry, lid: Math.max(0, p.lid + s.o * p.quirk * 0.22) }), b = J[s.brow]; b.position.y = EYE.at[1] + EYE.r - HEADAT[0] + (p.brow - s.o * p.quirk) * 0.007 + glad * 0.003 - p.lid * 0.01; b.quaternion.copy(s.eye.out).multiply(_q.setFromAxisAngle(_z, -s.o * 0.42 * p.worry)).multiply(_r.copy(s.eye.out).invert()); const c = J[s.corner]; c.position.y = T(1.045, 0.31)[0] - HEADAT[0] + 0.016 * glad - 0.012 * p.worry;
      this.wing(s, s.o > 0 ? p.L : p.R); this.leg(s, s.o > 0 ? p.footL : p.footR, p);
    }
    o.tail.rotation.set(p.tail.up - 0.36, p.tail.side, 0); for (const { n, c } of this.fan) { J[n].rotation.set(0, -c * (0.012 + p.tail.fan * 0.12), c * 0.03 * p.tail.fan); }
  }

  /** One wing. First the arm as it would be when spread; then each feather between its folded and its open place. */
  wing(s, w) {
    const J = this.skin.joints, base = this.skin.rest[this.j.chest], R = (this._R ??= new THREE.Matrix4()), H = (this._H ??= new THREE.Matrix4()), M_ = (this._T ??= new THREE.Matrix4()), pos = (this._p ??= V()), dir = (this._d ??= V()), up = (this._u ??= V()), q = (this._q ??= new THREE.Quaternion()), f = (this._f ??= new THREE.Quaternion());
    const open = clamp01(w.open), arm = mix(0.6, 1, open), lie = 0.085 * smooth(open / 0.06); for (const n of this.loose[s.o > 0 ? 0 : 1]) J[n].position.x = s.o * (0.1 - lie); R.makeRotationZ(w.flap).multiply(M_.makeRotationY(w.sweep)).multiply(M_.makeRotationX(-w.twist)); H.copy(R).multiply(M_.makeRotationZ(w.bend)).multiply(M_.makeRotationY(w.sweep * 0.5 + 0.25 * (1 - w.spread)));
    const elbow = (this._e ??= V()).set(0.155 * arm, 0, -0.08).applyMatrix4(R), wrist = (this._w ??= V()).set(0.32 * arm, 0, 0.04).applyMatrix4(R), tip = (this._t ??= V()).set(0.13 * arm, 0, -0.012).applyMatrix4(H).add(wrist);
    const QR = (this._qr ??= new THREE.Quaternion()).setFromRotationMatrix(R), QH = (this._qh ??= new THREE.Quaternion()).setFromRotationMatrix(H), part = (this._pt ??= new THREE.Quaternion());
    // A feather goes from its folded place to where it lies in a wing spread level, and with that turns the wing's own turn, as far as it is open: so it never takes a short cut round the other side.
    const place = (n, fold, k, turn) => { pos.set(pos.x + SHOULDER[0], pos.y + SHOULDER[1], pos.z + SHOULDER[2]); facing(dir, up, f); q.copy(fold.q).slerp(f, k).premultiply(part.identity().slerp(turn, k)); pos.lerpVectors(fold.p, pos, k).addScaledVector(_a.set(1, 0.1, 0), 0.045 * k * (1 - k) * 4); if (s.o < 0) { pos.x = -pos.x; q.set(q.x, -q.y, -q.z, q.w); } J[n].position.copy(pos).sub(base); J[n].quaternion.copy(q); };
    QUILLS.forEach((fe, i) => { const k = smooth(clamp01(open * 1.25 - 0.25 * (fe.hand ? fe.h : 0))), a = fe.a;
      if (fe.hand) { pos.lerpVectors(wrist, tip, 0.04 + 0.96 * fe.h); const fan = mix(0.2, 1.42, fe.h ** 0.92) * mix(0.42, 1, w.spread); dir.set(Math.sin(fan), 0.05 * fe.h, -Math.cos(fan)); pos.addScaledVector(up.set(0, 1, 0).applyMatrix4(H), -0.0016 * i); }
      else { if (a < 0.25) pos.lerpVectors(elbow, _b.set(0.0, 0, -0.05).applyMatrix4(R), 1 - a / 0.25); else pos.lerpVectors(elbow, wrist, (a - 0.25) / 0.75); const fan = mix(-0.12, 0.18, a); dir.set(Math.sin(fan), -0.03, -Math.cos(fan)); pos.addScaledVector(up.set(0, 1, 0).applyMatrix4(R), -0.0016 * i); } up.set(0, 1, 0); place(s.quills[i], fe.folded, k, fe.hand ? QH : QR); });
    RIBS.forEach((fe, i) => { const at = fe.s * 3, k = smooth(open * 1.1); if (at < 1) pos.lerpVectors(_b.set(-0.03, 0, 0.0), elbow, at); else if (at < 2) pos.lerpVectors(elbow, wrist, at - 1); else pos.lerpVectors(wrist, tip, at - 2); const M = at < 2 ? R : H; pos.addScaledVector(up.set(0, 0, 1).applyMatrix4(M), 0.05 * Math.sin(Math.PI * clamp01(at / 2)) + 0.012); dir.set(0.02 + 0.5 * Math.max(0, at - 2), -0.02, -1); up.set(0, 1, 0); place(s.edges[i], fe.folded, k, at < 2 ? QR : QH); });
  }

  /** One leg: the foot is where it is; thigh and shin find their bend, the ankle always behind. */
  leg(s, foot, p) {
    const J = this.skin.joints, body = this.o.body, hip = _a.set(s.o * HIP[0], HIP[1], HIP[2]).sub(this.skin.rest[this.j.body]).applyQuaternion(body.quaternion).add(body.position), aim = _b.set(mix(foot[0], s.o * 0.085, p.tuck), mix(foot[1], hip.y - 0.2, p.tuck), mix(foot[2], hip.z - 0.17, p.tuck));
    const x = aim.x - hip.x, y = aim.y - hip.y, z = aim.z - hip.z, far = clamp(Math.hypot(x, y, z), 0.09, L1 + L2 - 0.003), lean = Math.atan2(-z, -y), out = Math.atan2(x, Math.hypot(y, z)), bend = Math.acos(clamp((L1 * L1 + far * far - L2 * L2) / (2 * L1 * far), -1, 1)), knee = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - far * far) / (2 * L1 * L2), -1, 1));
    _q.copy(body.quaternion).invert(); J[s.thigh].quaternion.setFromEuler(_e.set(lean + bend, 0, out, 'ZXY')).premultiply(_q); J[s.shin].rotation.set(-knee, 0, 0); _r.setFromEuler(_e.set(lean + bend - knee, 0, out, 'ZXY')).invert(); J[s.foot].quaternion.copy(_r).multiply(_q.setFromEuler(_e.set(p.tuck * 1.1, (1 - p.tuck) * s.o * 0.16, 0)));
    const curl = p.grip * 0.5 + p.tuck * 0.9; for (const t of s.toes) { J[t.one].quaternion.setFromAxisAngle(t.axis, curl * 0.35); J[t.two].quaternion.setFromAxisAngle(t.axis, curl); }
  }
  /** Where a joint is in the set, for things that go with him. */
  where(name, out = V()) { return this.o[name].getWorldPosition(out); }
  remove() { this.skin.mesh.geometry.dispose(); this.material.dispose(); this.skin.skeleton.dispose(); }
}
const _e = new THREE.Euler(), _z = V(0, 0, 1);
export { blend };
