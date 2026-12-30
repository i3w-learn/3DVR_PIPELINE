/**
 * The king's three men: a drummer, a round one whose turban is too big, and a
 * long thin one. Red coats, gold waistcoats and sashes, moustaches, polished
 * shoes; one small drum, and no weapon anywhere. They are proud, and kind, and
 * not very good at mending eggs.
 *
 * They are people of jadu-folk.js like the children, and move with the same
 * calls; what they add is here: a march whose feet come down on the beat, the
 * salute, the drum, a turban that slips and flies.
 *
 * Everything is a sum of the second of the step. Where they stand and walk is
 * counted back from where they stop, so they always stop at the right moment.
 */
import { armTo, blink, breathe, onChest, palmAt, palmTo, person, armBetween, rest, squash, unmake, wave } from './jadu-folk.js';
import { as, finished, prints, turned } from './finish-kit.js';
import { living } from './manghar-skin.js';
import { after, during, look } from './sawan-kids.js';
import { Friends } from './kila-kids.js';
import { pieces, thinned } from './kila-thin.js';
import { bitAt, hugTimes, NEST } from './kila-egg.js';
import { clothAt, onCloth, ringAt, songTimes } from './kila-song.js';
import { G } from './kila-fort.js';
import { place } from './terrain.js';
import { blend, clamp01, mix, smooth, TAU } from './sawan-stuff.js';

const near = (a, b) => { const d = a - b; return d - Math.round(d); };
prints({
  // Gold leaves woven into the band of a turban and the hem of a sash.
  kilaZari: (u, v) => { const a = Math.abs(Math.sin(u * Math.PI * 4)), leaf = smooth((0.3 - Math.hypot(near(u * 2, 0.5) * 0.9, (v - 0.5) * 1.3)) / 0.08), edge = Math.max(smooth((0.1 - v) / 0.03), smooth((v - 0.9) / 0.03)); const k = 0.84 + 0.16 * a; return [0.95 * k, 0.72 * k, 0.28 * k, Math.max(leaf, edge)]; },
});

const COAT = '#a31c26', GOLD = '#d99a2b', CREAM = '#f7ecd6';
const MAN = { pieces: 0.42, dress: 'kurta', hair: 'capped', top: COAT, trim: '#c98a1e', bottom: CREAM, shoes: 'slip', shoe: '#2b1610', shoeTrim: GOLD, locks: '#1b0f0a', brows: '#1d120c' };
const FOLK = [
  { ...MAN, leg: 0.6, torso: 0.5, head: 0.212, wide: 0.186, arm: 0.5, skin: '#a06a43', moustache: { color: '#1d120c', big: true }, seed: 3.1, face: { eye: 0.17, slant: -0.04, nose: 0.15, noseWide: 0.1, brow: 0.042, arch: 0.06, ear: 0.23, cheek: 0.09, jaw: 0.1, long: 1.02, lip: '#a35a45', softLips: true } },
  { ...MAN, leg: 0.55, torso: 0.48, head: 0.216, wide: 0.205, arm: 0.47, skin: '#b57d52', moustache: { color: '#241510', big: false }, seed: 5.6, face: { eye: 0.182, slant: 0.0, nose: 0.13, noseWide: 0.11, brow: 0.04, arch: 0.075, ear: 0.24, cheek: 0.12, jaw: 0.03, broad: 1.04, long: 0.98, lip: '#b0604f', softLips: true } },
  { ...MAN, leg: 0.67, torso: 0.52, head: 0.204, wide: 0.168, arm: 0.54, skin: '#8d5a39', moustache: { color: '#160d09', big: true }, seed: 8.3, face: { eye: 0.166, slant: -0.02, nose: 0.18, noseWide: 0.085, brow: 0.038, arch: 0.05, ear: 0.24, cheek: 0.05, jaw: 0.16, long: 1.08, lip: '#96503f', softLips: true } },
];
/** Where they stand in a row, and the way they come: by the gate, past the horses, and each to his place. [x, z] */
export const ROW = [[1.92, -2.62, -0.24], [2.62, -2.7, -0.42], [3.34, -2.62, -0.58]];
const ROAD = [[2.2, -12.5], [2.2, -9.4], [1.86, -6.6], [1.78, -4.4]], LAST = [[1.8, -3.5], [1.95, -3.3], [2.2, -3.15]];
/** Where the round one stands to hold Humpty, and the long one to mend him. */
const HOLD = [1.24, -2.4, -0.05], MEND = [1.76, -1.88, -0.95], ASIDE = [0.34, -2.84, 0.2];
/** While the child plays: near Humpty, left of the cards. And at the hug: farther to both sides. */
const THINK = [ASIDE, [1.12, -2.87, -0.1], [1.56, -2.78, -0.3]], HUGS = [[-0.32, -2.76, 0.35], [1.1, -2.95, 0], [2.14, -2.8, -0.4]];
/** For the hug they stand close together behind him, and look over his head. */

/** While all sing: the drummer to the right, the two others behind the cloth; and in the evening all three behind the wall. */
const SONG = [[1.98, -2.98, -0.3], [0.5, -2.62, 0.12], [1.3, -2.62, -0.12]], DANCE = [[3.2, -2.95, -0.6], [0.4, -2.9, 0.12], [1.12, -2.86, 0.05]], LATE = [[1.72, -2.95, -0.55], [0.58, -2.86, -0.42], [1.14, -2.72, -0.5]];
const FLOW = 1.1, V = new THREE.Vector3();

/** A turban wound of long cloth, with a band of gold, a jewel and a small stiff feather. `R`: the head it is for. */
function turban(R, color, second) {
  const parts = [{ geometry: turned([[0.001, R * 1.2], [R * 0.55, R * 1.12], [R * 0.98, R * 0.74], [R * 1.08, R * 0.44]], { across: 14, rows: 4, folds: 5 }), color, shade: [0.9, 1.1] }]; for (let i = 0; i < 6; i += 1) { const a = i * 1.05 + 0.3; parts.push({ geometry: new THREE.TorusGeometry(R * (1.12 - i * 0.03), R * 0.155, 5, 18), matrix: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.PI / 2 + 0.22 * Math.sin(a), 0.22 * Math.cos(a), 0)).setPosition(0, R * (0.46 + i * 0.09), -R * 0.03), color: i % 3 === 1 ? second : color, shade: [0.72, 1.12] }); }
  parts.push({ geometry: turned([[R * 1.27, R * 0.52], [R * 1.285, R * 0.6], [R * 1.26, R * 0.68]], { across: 18, rows: 2 }), color: '#8e1420', print: { of: 'kilaZari', w: 0.09, h: R * 0.17 }, kind: 'silk' });
  parts.push({ geometry: new THREE.SphereGeometry(R * 0.12, 9, 7), matrix: place(0, R * 0.7, R * 1.26, { sz: 0.6 }), color: '#1f8f6a', kind: 'plastic' }, { geometry: new THREE.TorusGeometry(R * 0.13, R * 0.03, 5, 14), matrix: place(0, R * 0.7, R * 1.27), color: '#f0bb4a', kind: 'brass' });
  for (const [x, l, c] of [[-0.06, 0.62, '#fff3dc'], [0.06, 0.62, '#fff3dc'], [0, 0.76, '#d2332c']]) parts.push({ geometry: new THREE.SphereGeometry(R, 6, 6), matrix: place(x * R * 1.6, R * (0.86 + l * 0.42), R * 1.2, { sx: 0.075, sy: l * 0.46, sz: 0.05, rx: 0.12, rz: -x * 4 }), color: c, kind: 'fine' });
  const m = finished(as('silk', ...parts), { casts: false }); m.frustumCulled = false; return m;
}
/** What is worn over the coat: a broad sash with hanging ends, epaulettes, cords across the breast. */
function trimmings({ torso: T, wide: W }, sash) {
  const parts = [{ geometry: turned([[W * 1.09, T * 0.2], [W * 1.16, T * 0.17], [W * 1.175, T * 0.08], [W * 1.17, 0], [W * 1.11, -T * 0.035]], { across: 24, rows: 4, folds: 1 }), matrix: place(0, 0, 0, { sz: 0.93 }), color: sash, kind: 'silk', shade: [0.8, 1.1] }];
  for (const [x, l, a] of [[0.055, 0.3, 0.07], [0.1, 0.24, 0.16]]) parts.push({ geometry: new THREE.BoxGeometry(0.052, l, 0.012, 1, 4, 1), matrix: place(x + 0.02, T * 0.05 - l / 2, W * 1.07, { rz: a, rx: -0.1 }), color: sash, kind: 'silk', shade: [0.8, 1.05] }, { geometry: new THREE.BoxGeometry(0.054, 0.035, 0.014), matrix: place(x + 0.02 + l * a * 0.94, T * 0.05 - l + 0.02, W * 1.07 + l * 0.095, { rz: a, rx: -0.1 }), color: '#f0c05a', kind: 'silk' });
  // On each shoulder a stiff board of gold with a cord round it and a button.
  for (const s of [-1, 1]) { const m = (y, k = 1) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, 0, -s * 0.42)).scale(new THREE.Vector3(1.25 * k, 1, k)).setPosition(s * W * 0.84, T * 0.965 + y, 0); parts.push({ geometry: new THREE.CylinderGeometry(0.043, 0.047, 0.014, 18), matrix: m(0), color: '#d79a2c', kind: 'silk' }, { geometry: new THREE.TorusGeometry(0.044, 0.0065, 5, 20).rotateX(Math.PI / 2), matrix: m(0.007), color: '#f4c659', kind: 'silk' }, { geometry: new THREE.SphereGeometry(0.011, 8, 6), matrix: m(0.012), color: '#f0bb4a', kind: 'brass' }); }
  return finished(parts, { casts: false });
}
/** A small drum that hangs before him: painted wood, two skins, cords in a zigzag, and its strap. */
function drum() {
  const parts = [], R = 0.115, L = 0.3; parts.push({ geometry: turned([[R * 0.97, L / 2], [R * 1.1, L * 0.2], [R * 1.12, 0], [R * 1.1, -L * 0.2], [R * 0.97, -L / 2]], { across: 20, rows: 6 }), color: '#c23a24', kind: 'painted', shade: [0.86, 1.1] });
  for (const s of [-1, 1]) parts.push({ geometry: new THREE.CylinderGeometry(R * 0.98, R * 0.98, 0.01, 20), matrix: place(0, s * (L / 2 + 0.002), 0), color: '#f7e8cb', kind: 'fine' }, { geometry: new THREE.TorusGeometry(R * 1.0, 0.013, 6, 20), matrix: place(0, s * L / 2, 0, { rx: Math.PI / 2 }), color: '#f0b440', kind: 'satin' }, { geometry: new THREE.CylinderGeometry(R * 0.4, R * 0.4, 0.012, 14), matrix: place(0, s * (L / 2 + 0.004), 0), color: '#3a2016', kind: 'fine' });
  for (let i = 0; i < 16; i += 1) { const a = (i / 16) * TAU, b = ((i + 1) / 16) * TAU, s = i % 2 ? 1 : -1, p = new THREE.Vector3(Math.cos(a) * R * 1.03, s * L * 0.44, Math.sin(a) * R * 1.03), q = new THREE.Vector3(Math.cos(b) * R * 1.03, -s * L * 0.44, Math.sin(b) * R * 1.03), m = p.clone().add(q).multiplyScalar(0.5), d = q.clone().sub(p); m.setX(m.x * 1.1).setZ(m.z * 1.1); parts.push({ geometry: new THREE.CylinderGeometry(0.0045, 0.0045, d.length(), 4), matrix: new THREE.Matrix4().compose(m, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), color: '#fff3d6', kind: 'cloth' }); }
  const m = finished(parts, { casts: false }); m.rotation.z = Math.PI / 2; const g = new THREE.Group(); g.add(m); return g;
}
/** Under the long coat the trousers are as red as the coat: a knee that comes forward in a step is then a fold of it, and no hole. */
function redUnder(who) { const c = new THREE.Color(COAT), L = who.leg; for (const { geometry: g } of who.skinOf.meshes) { const p = g.getAttribute('position'), dye = g.getAttribute('color'); for (let i = 0; i < p.count; i += 1) if (p.getY(i) > L * 0.46 && p.getY(i) < L * 1.02 && Math.abs(p.getX(i)) < who.wide * 1.02 && dye.getY(i) > 0.45 && dye.getZ(i) > 0.35) dye.setXYZ(i, c.r * 1.05, c.g * 1.05, c.b * 1.05); } }
/** They stand behind: arms, hands, shoes and buttons need fewer triangles; the face and the front of the coat keep all; the pocket goes. */
const plainly = ({ leg: L, torso: T }) => (lo, hi, n) => { const x = (lo[0] + hi[0]) / 2, y = (lo[1] + hi[1]) / 2, wide = hi[0] - lo[0], neck = L + T; if (n === 64 && wide < 0.04 && y < neck) return 0.3; if (y < L * 0.4) return 0.42; if (x > 0.08 && lo[1] > L + T * 0.5 && hi[1] < L + T * 0.88 && lo[2] > 0.1 && wide > 0.02) return 0; if (Math.abs(x) > 0.14 && y < neck) return hi[1] - lo[1] > 0.3 ? 0.4 : 0.42; if (y > neck + 0.06) return hi[2] < 0.1 && n < 150 ? 0.6 : 1; return y > neck - 0.05 ? 0.6 : 1; };
const stick = () => finished([{ geometry: new THREE.CylinderGeometry(0.007, 0.009, 0.24, 6), color: '#8a5a30', kind: 'wood' }, { geometry: new THREE.SphereGeometry(0.017, 8, 6), matrix: place(0, 0.125, 0), color: '#fff3dc', kind: 'fine' }], { casts: false });

export class Men {
  constructor(set) {
    this.set = set; this.both = FOLK.map((spec) => { const who = person(spec); who.even = true; living(who); redUnder(who); for (const one of who.skinOf.meshes) pieces(one.geometry, plainly(who)); set.add(who.group); for (const m of who.skinOf.meshes) m.userData.receiveShadow = false; return who; }); this.both[-1] = this.both[1]; const at = [['#f0a01e', '#d9791a'], ['#e8ddc4', '#c22a34'], ['#f0a01e', '#d9791a']];
    this.hats = this.both.map((who, w) => { const hat = thinned(turban(who.R, ...at[w]), 0.42), hold = new THREE.Group(); hold.add(hat); who.skull.add(hold); who.body.add(thinned(trimmings(who, ['#1c6f6a', '#e3a534', '#1c6f6a'][w]), 0.45)); return hold; });
    const [d] = this.both; this.drum = thinned(drum(), 0.55); this.drum.position.set(0, d.torso * 0.16, d.front + 0.15); d.body.add(this.drum); this.sticks = [0, 1].map((i) => { const s = stick(); s.position.set(0, -d.palm * 0.42, d.palm * 0.16); s.rotation.set(Math.PI / 2 + 0.2, 0, 0); s.position.z += 0.08; d.arms[i].hand.add(s); return s; });
    this.joints = this.both.map((w) => [w.group, w.hips, w.body, w.head, ...w.arms.flatMap((a) => [a.shoulder, a.elbow, a.hand, ...a.digits.flatMap((q) => [q.root, q.mid])])]); this.points = this.both.map((w) => new Set(w.arms.flatMap((a) => [a.shoulder, a.elbow, a.hand]))); this.held = this.joints.map((l) => l.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }))); this.steps = this.both.map(() => [0, 1].map(() => ({ x: 0, y: 0, z: 0, tip: 0 }))); this.palm = new THREE.Vector3(); this.seen = false; this.free = [false, false, false]; this.shades = this.both.map(() => 1);
  }
  remove() { this.both.forEach(unmake); }

  act(plan, i, t, world) {
    this.world = world; this.plan = plan; this.seen = this.here(plan, i, t); for (const who of this.both) who.group.visible = this.seen; if (!this.seen) return; const last = t < FLOW ? world.origin(i) : null, was = last && this.here(plan, last.i, last.t + t), k = smooth(t / FLOW); this.late0 = Boolean(last && !was); let props = null;
    if (was) { this.raw(plan, last.i, last.t + t); props = this.props; this.joints.forEach((l, w) => { l.forEach((o, j) => { this.held[w][j].p.copy(o.position); this.held[w][j].q.copy(o.quaternion); }); this.both[w].feet.forEach((f, j) => Object.assign(this.steps[w][j], f)); }); } this.raw(plan, i, t);
    if (was) { this.joints.forEach((l, w) => { l.forEach((o, j) => { o.position.lerpVectors(this.held[w][j].p, o.position, k); if (!this.points[w].has(o)) o.quaternion.copy(this.held[w][j].q.slerp(o.quaternion, k)); }); this.both[w].arms.forEach((a) => armBetween(a, ...[a.shoulder, a.elbow, a.hand].map((o) => this.held[w][l.indexOf(o)].q), k)); this.both[w].feet.forEach((f, j) => { for (const n of ['x', 'y', 'z', 'tip']) f[n] = mix(this.steps[w][j][n], f[n], k); }); }); this.props = blend(props, this.props, k); }
    this.props.hats.forEach(([slip, up, spin, tip], w) => { const h = this.hats[w], R = this.both[w].R; h.position.set(0, -0.62 * R * slip + up, 0.16 * R * slip); h.rotation.set(0.2 * slip + tip + spin, 0, 0.1 * slip * Math.sin(this.clock * 3)); });
  }
  /** They are heard and seen from the end of the horses' step on. */
  here(plan, i, t) { return i > 3 || (i === 3 && t > plan.steps[3].length - 2.6); }

  raw(plan, i, t) {
    const step = this.step = plan.steps[i]; this.t = t; this.i = i; this.end = step.length; this.clock = this.world.clock(i, t); this.off = this.set.position.z; this.lang = this.world.lang; this.looks = [[], [], []]; this.late = []; this.free = [false, false, false]; this.props = { hats: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] };
    let shut = this.world.shut(); this.both.forEach((who, w) => { rest(who); breathe(who, this.clock); blink(who, this.clock * (0.9 + 0.07 * w) + w * 2.7, 'smile'); who.blink = (who.blink ?? 0) * (1 - Math.min(1, shut * 2)); shut = Math.max(shut, who.blink); });
    (this[`do_${step.act}`] ?? this.do_wait).call(this, step, t); for (const w of [0, 1, 2]) this.gaze(w, this.looks[w]); for (const f of this.late) f();
  }

  /* ---- where they are ---- */
  /** `back`: so many metres before his place in the row, on the way from the gate. `beat`: how long one pace is. */
  come(w, back, pace = 0.6) {
    const line = this.lines?.[w] ?? ((this.lines ??= [])[w] = this.road(w)), long = line.getLength(), k = clamp01(1 - back / long), p = line.getPointAt(k, V), who = this.both[w], x = p.x, z = p.z, d = line.getTangentAt(k, V), way = Math.atan2(d.x, d.z), to = Math.atan2(-this.set.position.x - x, 0.22 - z - this.off), side = Math.atan2(Math.sin(way - to), Math.cos(way - to)), go = smooth(back / 0.5), yaw = mix(ROW[w][2], to + Math.max(-1.1, Math.min(1.1, side)), go);
    this.stand(w, [x, z, yaw]); this.march(w, back, pace, way - yaw, smooth(back / 0.25));
  }
  road(w) { const line = new THREE.CatmullRomCurve3([...ROAD, LAST[w], ROW[w]].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); line.arcLengthDivisions = 300; return line; }
  stand(w, [x, z, yaw]) { const g = this.both[w].group; g.position.set(x, G, z); g.rotation.set(0, yaw, 0); this.arms0(w, 1); }
  /** The feet of a march: each comes down on its own place on the ground, one a half beat, and stays there until it is lifted, the knee high. */
  march(w, back, pace, turn, much) {
    const who = this.both[w]; if (much <= 0) return; who.feet.forEach((f, p) => { const q = (back / pace - p) / 2, c = q - Math.round(q); let off, up; if (Math.abs(c) <= 0.25) { off = c * 2 * pace; up = 0; } else { const u = c < 0 ? (-c - 0.25) / 0.5 : 1 - (c - 0.25) / 0.5; off = mix(-0.5, 0.5, smooth(u)) * pace; up = Math.sin(Math.PI * u); } f.x += Math.sin(turn) * off; f.z += Math.cos(turn) * off; f.y += 0.13 * up * much; f.tip += 0.3 * up * much; });
    const a = Math.cos((back / pace) * Math.PI), lift = Math.abs(Math.sin((back / pace) * Math.PI)); who.hips.position.y -= who.leg * 0.035 * (1 - lift) * much; who.hips.position.y -= 0.01 * much; who.body.rotation.z += 0.03 * a * much; who.body.rotation.y += 0.07 * a * much;
    for (const i of [0, 1]) if (w || i > 1) { const s = i ? 1 : -1, g = s * a; palmTo(who, i, s * (who.wide + 0.09), who.torso * (0.16 + 0.12 * Math.max(0, g)), 0.05 + 0.24 * g, [s * 0.1, -0.8, 0.25 + 0.5 * g], [-s, 0, 0], { much: much * 0.95, hold: 'fist' }); }
  }
  /** Walking from one place to another between two seconds: softly on, softly off. */
  walk(w, t, t0, t1, a, b, round = 0) { const k = clamp01((t - t0) / (t1 - t0)), e = smooth(k), far = Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.abs(round) * 0.6, bend = round * 4 * e * (1 - e), way = Math.atan2(b[0] - a[0], b[1] - a[1] + round * 4 * (1 - 2 * e)), n = Math.max(2, Math.round(far / 0.42)), yaw = mix(a[2], b[2], smooth(k)); this.stand(w, [mix(a[0], b[0], e), mix(a[1], b[1], e) + bend, yaw]); if (k > 0 && k < 1) this.march(w, far * (1 - e), far / n, way - yaw, smooth(Math.min(k, 1 - k) / 0.24) * 0.7); }

  /* ---- what arms can say ---- */
  arms0(w, e) { const who = this.both[w]; if (!w) { this.drums(0, e, 0); return; } for (const i of [0, 1]) { const s = i ? 1 : -1, b = Math.sin(this.clock * 2.1 + w + i * 1.7); palmTo(who, i, s * (who.wide + 0.085), who.torso * 0.12 + 0.008 * b, 0.05 + 0.01 * b, [s * 0.16, -1, 0.22], [-s, 0, -0.1], { much: e * 0.95, hold: 'soft' }); } }
  /** The sticks on the two skins: `hit` counts the strokes, right, left, right. */
  drums(hit, e, high = 1) { const who = this.both[0]; for (const i of [0, 1]) { const s = i ? 1 : -1, k = Math.abs(Math.sin((hit + i) * Math.PI / 2)), up = high * k; palmTo(who, i, s * (0.265 + 0.03 * up), who.torso * (0.32 + 0.2 * up), who.front + 0.1 + 0.02 * up, [-s * 0.5, -0.45 + 0.7 * up, 0.75], [-s * 0.5, -0.8, -0.2], { much: e, hold: 'stick' }); } who.body.rotation.z += 0.03 * Math.sin(hit * Math.PI / 2) * e * high; }
  /** The flat hand at the edge of the turban, the elbow out, the back straight. */
  salute(w, e) { if (e <= 0) return; const who = this.both[w], R = who.R; palmTo(who, 1, R * 1.12, who.torso + R * 1.32, R * 0.62, [-0.72, 0.68, 0.06], [0.28, 0.05, 1], { much: e, hold: 'flat', along: 0.7 }); if (w) palmTo(who, 0, -(who.wide + 0.07), who.torso * 0.02, 0.02, [-0.04, -1, 0.02], [1, 0, 0], { much: e, hold: 'flat' }); who.body.rotation.x -= 0.05 * smooth(e); who.body.position.y += 0.008 * smooth(e); }
  /** What now? A finger goes round and round behind the ear. */
  scratch(w, e, t) { if (e <= 0) return; const who = this.both[w], R = who.R, a = t * 9 + w; palmTo(who, 1, R * 1.2 + 0.008 * Math.cos(a), who.torso + R * 1.55 + 0.02 * Math.sin(a), -R * 0.08, [-0.5, 0.75, -0.3], [-0.85, -0.2, -0.2], { much: e, hold: 'grab', along: 0.75, cut: 4 }); who.head.rotation.z -= 0.1 * e; this.props.hats[w][3] += 0.035 * Math.sin(a) * e; }
  stamps(w, t, at, foot = 1, big = 1) { const who = this.both[w], k = (t - at + 0.34) / 0.34; if (k > 0 && k < 1) { const up = Math.sin(Math.PI * Math.min(1, k * 0.5 + (k > 0.5 ? (k - 0.5) : 0))) * big; who.feet[foot].y += 0.2 * up; who.feet[foot].z += 0.1 * up; } squash(who, 0.4 * during(t, at - 0.02, at + 0.24, 0.09) * big); }
  laughs(w, e = 1) { if (e > 0.4) look(this.both[w], 'open', 'laugh'); }

  /* ---- the acts ---- */
  do_wait(step, t) { ROW.forEach((p, w) => this.stand(w, p)); this.easy(t, 1); }
  /** Only their drum and their feet: they come. */
  do_horses(step, t) { const left = step.length - t, walk = 1.3; for (const w of [0, 1, 2]) this.come(w, walk * (this.plan.steps[4].at.stop + left)); this.drums(this.beats(4, -left), 1); }
  /** Two strokes a beat, as step `i` counts. */
  beats(i, t) { const step = this.plan.steps[i]; return (t - 0.66) / (step.beat / 2); }

  /** They march in on the beat, stop with a stamp, and salute. The turban of the round one slips over his eyes; he salutes all the same. */
  do_men(step, t) {
    const { stop } = step.at, M = step.means?.[this.lang], from = this.late0 ? 3.6 * (1 - smooth(t / FLOW)) : 0, back = 1.3 * Math.max(0, stop - t), up = stop + 0.32, down = Math.max(stop + 2.2, M ? M[1] - 0.2 : 0), slip = after(t, stop + 0.06, 0.16) * (1 - after(t, down - 0.35, 0.4)), calm = down + 1.1; const yours = this.sec(step.yours) - 0.35; for (const w of [0, 1, 2]) { if (t < yours) this.come(w, back + from); else this.walk(w, t, yours + 0.12 * w, yours + 1.9 + 0.12 * w, ROW[w], THINK[w]); this.stamps(w, t, stop + 0.3, 1); }
    this.drums(this.beats(4, t), 1 - after(t, stop + 0.28, 0.25), 1 + 0.35 * during(t, stop - 0.5, stop + 0.4, 0.2)); for (const w of [0, 1, 2]) { this.salute(w, during(t, up, down, 0.26)); this.looks[w].push(['child', Math.max(during(t, stop, down + 0.3, 0.3), 0.5 * during(t, 0.6, stop, 0.5))]); if (t > stop + 0.2 && t < down) look(this.both[w], 'open', w === 1 ? 'smile' : 'smile'); }
    // Up with it again: a grin.
    this.props.hats[1][0] = slip; const lifts = during(t, down - 0.62, down + 0.35, 0.2), b = this.both[1]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(b, i, s * b.R * 1.16, b.torso + b.R * (1.15 + 0.35 * after(t, down - 0.38, 0.36)), b.R * 0.35, [-s * 0.25, 0.9, 0.1], [-s, 0, 0], { much: lifts, hold: 'give' }); } this.looks[1].push(['child', during(t, down, down + 1.4, 0.2)]); this.laughs(1, during(t, down, down + 1.5, 0.2)); for (const w of [0, 2]) { this.looks[w].push(['other', during(t, down - 0.2, down + 0.9, 0.25)]); this.laughs(w, during(t, down + 0.1, down + 1.4, 0.2)); }
    if (slip > 0.3) { b.head.rotation.x -= 0.12 * slip; b.head.rotation.y += 0.22 * Math.sin(t * 2.6) * slip; } this.easy(t, after(t, calm, 0.6)); this.won(t);
  }
  /** Waiting: one drums softly, one pushes his turban straight, one looks how Humpty is; now and then they wave. */
  easy(t, e) {
    if (e <= 0) return; const c = this.clock, J = [0, 1, 2].map((w) => this.turn(c + w * 3.7, w ? [['him', 2.1], ['wave', 2.2], ['hat', 2.0], ['other', 1.8], ['child', 1.6]] : [['drum', 3.7], ['him', 1.7], ['drum', 2.6], ['child', 1.7]])), much = (w, k) => (J[w][k] ?? 0) * e;
    this.both.forEach((who, w) => { const b = Math.abs(Math.sin(c * 1.707 * 1 + w * 0.5)); who.hips.position.y -= 0.014 * b * e; who.body.rotation.z += 0.03 * Math.sin(c * 1.707 + w) * e; if (w) { wave(who, 1, t + w, much(w, 'wave')); palmTo(who, 1, who.R * 1.18, who.torso + who.R * 1.5, who.R * 0.3, [-0.3, 0.9, 0], [-1, 0, 0], { much: much(w, 'hat'), hold: 'give' }); this.props.hats[w][3] += 0.09 * Math.sin(t * 4) * much(w, 'hat'); } this.looks[w].push(['other', much(w, 'other')], ['child', Math.max(much(w, 'child'), much(w, 'wave'))]); if (e > 0.5 && ((J[w].wave ?? 0) > 0.4 || (J[w].drum ?? 0) > 0.4)) this.laughs(w); });
    this.drums(this.clock / 0.46, much(0, 'drum'), 0.8);
  }
  /** Found: their arms go up, the drum rolls. */
  won(t) { const at = this.world.won(this.i); if (!(t > at)) return; const e = during(t, at, at + 2.6, 0.3); this.drums((t - at) * 7, e); for (const w of [1, 2]) { for (const i of [0, 1]) this.hurrah(w, i, t + w, e); this.jump(w, t, at + 0.6 + 0.15 * w, 0.09); } for (const w of [0, 1, 2]) { this.looks[w].push(['child', e]); this.laughs(w, e); } }

  /**
   * COULDN'T PUT HUMPTY TOGETHER AGAIN. The round one holds him; the long one takes the piece and puts it on, upside down: on "again" it falls.
   * Then the round one tries, from above, like a hat: down it slides. And all three scratch their heads.
   */
  do_together(step, t) {
    const { one, press, drop, two, set, slide } = step.at, M = step.means?.[this.lang], calm = Math.max(slide + 3.4, (M?.[1] ?? 0) + 0.3), [d, r, l] = this.both, X = this.set.position.x; const yours = this.sec(step.yours) - 0.35; this.stand(0, ASIDE); if (t < yours) { this.walk(1, t, 0.05, 0.8, THINK[1], HOLD); this.walk(2, t, 0.05, 1.05, THINK[2], MEND); } else { this.walk(1, t, yours, yours + 1.0, HOLD, THINK[1]); this.walk(2, t, yours + 0.1, yours + 1.5, MEND, THINK[2]); }
    // The hands of the long one are where the piece is.
    const p0 = bitAt(step, t, 0), p1 = bitAt(step, t, 1), with0 = during(t, one - 0.35, drop - 0.02, 0.3), with1 = during(t, two - 0.35, two + 1.1, 0.3), bow = Math.max(during(t, one - 0.3, one + 0.5, 0.3), during(t, two - 0.3, two + 1.0, 0.35)); l.body.rotation.x += 0.5 * bow + 0.1 * with0; l.hips.position.z -= 0.06 * bow;
    this.late.push(() => { for (const [p, e] of [[p0, with0], [p1, with1]]) palmAt(l, 0, p[0] + X + 0.055, p[1] + 0.012, p[2] + this.off + 0.02, [-0.85, 0.25, -0.2], [-0.2, -0.5, -0.85], { much: e, hold: 'sweet', along: 0.98, cut: 4 }); });
    // The round one: both palms on the shell; then his turn, from above.
    const [ex, ey, ez] = [NEST[0], NEST[1], NEST[2]], holds = during(t, 0.85, drop + 0.3, 0.3), takes = during(t, two + 0.6, slide + 0.02, 0.3), tada = during(t, set + 0.2, slide - 0.05, 0.2); r.body.rotation.x += 0.2 * Math.max(holds, takes); this.late.push(() => { for (const i of [0, 1]) { const s = i ? 1 : -1; palmAt(r, i, ex + X + s * 0.2, ey + 0.1, ez + this.off - 0.1, [-s * 0.25, -0.5, 0.8], [-s, -0.1, 0.1], { much: holds, hold: 'give', along: 0.5 }); } /* With the hand on the far side, so that his own face stays free. */ palmAt(r, 0, p1[0] + X - 0.05, p1[1] + 0.03, p1[2] + this.off - 0.045, [0.45, -0.35, 0.8], [-0.1, -1, -0.1], { much: takes * (1 - tada), hold: 'sweet', along: 0.98 }); });
    for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(r, i, s * (r.wide + 0.2), r.torso * 0.95, 0.16, [s * 0.7, 0.6, 0.4], [0, 0.6, 0.8], { much: tada, hold: 'open' }); }
    // The drummer: a roll while it holds, and then none.
    this.drums(t * 6.5, Math.max(during(t, press - 0.5, drop - 0.05, 0.25), during(t, set - 0.7, slide - 0.05, 0.25)), 0.55); const oh = Math.max(during(t, drop, drop + 0.85, 0.12), during(t, slide, slide + 0.85, 0.12)), hope = Math.max(during(t, press, drop, 0.2), during(t, set, slide, 0.2)), think = during(t, slide + 0.8, calm + 0.4, 0.4); for (const w of [0, 1, 2]) { if (oh > 0.3) look(this.both[w], 'wide', 'oh'); else if (hope > 0.4) this.laughs(w); else if (think > 0.4) look(this.both[w], 'open', 'sad'); this.scratch(w, during(t, slide + 0.85 + 0.22 * w, slide + 3.0 + 0.2 * w, 0.35), t); this.looks[w].push([[p0[0], p0[1], p0[2] + this.off], w === 2 ? Math.max(with0, oh * (t < slide ? 1 : 0)) : oh * (t < slide ? 1 : 0)], [[p1[0], p1[1], p1[2] + this.off], Math.max(with1 * (w === 2 ? 1 : 0), takes * (w === 1 ? 1 : 0), t > slide ? oh : 0)], ['child', Math.max(during(t, set + 0.1, slide, 0.15) * (w === 1 ? 1 : 0), during(t, slide + 2.2 + 0.2 * w, slide + 3.4, 0.3))], ['other', during(t, slide + 0.9, slide + 1.9, 0.3)]); }
    if (M) for (const w of [0, 1, 2]) this.both[w].head.rotation.y += 0.13 * Math.sin((t - M[0]) * 6.2) * during(t, Math.max(M[0], slide + 1), M[1], 0.3);
    onChest(d, 1, during(t, calm, calm + 0.1, 0.05)); this.ponder(t, after(t, calm, 0.6)); this.won(t);
  }
  /** They make room; the hug: hands on their hearts; and when he smiles again their turbans fly. */
  do_hug(step, t) {
    const T = hugTimes(step, (v) => this.sec(v)), { hug, he, smiled } = T; const yours = this.sec(step.yours) - 0.3; for (const w of [0, 1, 2]) { if (t < yours) this.walk(w, t, 0.05, 1.0, THINK[w], HUGS[w]); else this.walk(w, t, yours, yours + 1.1, HUGS[w], THINK[w]); } const aww = during(t, hug - 0.1, T.lets + 0.2, 0.35), sees = during(t, T.lets, smiled, 0.3), up = smiled + 0.2;
    this.both.forEach((who, w) => { onChest(who, 1, aww); if (w) onChest(who, 0, aww, 0.52); who.head.rotation.z += (w - 1 || 0.6) * 0.1 * aww; who.body.rotation.x += 0.08 * sees; if (aww > 0.4) look(who, w === 1 ? 'shut' : 'open', 'smile'); this.throws(w, t, up + 0.09 * w); if (t > smiled) this.laughs(w); this.jump(w, t, up + 1.5 + 0.12 * w, 0.08); this.looks[w].push(['child', during(t, smiled + 1.4, T.end + 1, 0.3)]); }); this.drums((t - up) * 7, during(t, up + 1.2, T.calm, 0.3)); this.easy(t, after(t, T.calm, 0.6)); this.won(t);
  }
  /** Up goes the turban, turns over in the air, and comes down where it was. */
  throws(w, t, at) { const f = (t - at) / 0.95, e = during(t, at - 0.3, at + 0.95 + 0.3, 0.25), who = this.both[w]; if (e <= 0) return; for (const i of w ? [0, 1] : [1]) { const s = i ? 1 : -1, high = after(t, at - 0.12, 0.2); palmTo(who, i, s * who.R * mix(1.1, 1.35, high), who.torso + who.R * mix(1.3, 2.5, high), who.R * 0.25, [-s * 0.2, 1, 0.1], [-s * 0.7, 0, 0.7], { much: e, hold: 'open' }); } if (f > 0 && f < 1) { const h = this.props.hats[w]; h[1] = 4 * (0.62 + 0.1 * w) * f * (1 - f); h[2] = TAU * smooth(f); } }
  /** NOW ALL TOGETHER. The drum goes through it all; the two others clap, catch him in the cloth, show the horses, stamp and salute, scratch their heads; and in the dance their arms fly up, first one and then the other. */
  do_all(step, t) {
    const S = songTimes(step), n = t < S.ring.b ? 0 : 1, V = S.verses[n], R = ringAt(step, t), half = S.beat / 2, beat = (t - S.first) / S.beat, bob = Math.abs(Math.sin(beat * Math.PI)), X = this.set.position.x, last = n && t > V.to + 0.2, state = clothAt(step, t), sings = during(t, S.first - 0.3, S.chord + 0.4, 0.4), L = S.leaves + 0.9, joy = n ? during(t, V.to + 0.1, S.leaves + 0.6, 0.35) : 0;
    for (const w of [0, 1, 2]) { if (t < S.ring.in - 0.3) this.walk(w, t, 0.15 + 0.15 * w, (w ? 1.6 : 2.7) + 0.15 * w, THINK[w], SONG[w], w ? 0 : -0.5); else if (t < S.ring.b) this.walk(w, t, S.ring.in - 0.2, S.ring.in + 1.35, SONG[w], DANCE[w]); else if (t < L) this.walk(w, t, S.ring.b + 0.3, S.ring.b + 1.9, DANCE[w], SONG[w]); else this.walk(w, t, L + 0.2 * w, L + 1.7 + 0.2 * w, SONG[w], LATE[w]); }
    this.drums(t / (half / 1) - S.first / half, Math.max(during(t, 2.6, S.chord + 0.4, 0.3)), 1); const come = during(t, 0.5, 2.6, 0.35), holds = during(t, V.sees - 0.35, V.second[1] + 0.75, 0.3), horses = during(t, V.gallop + 0.35, V.march - 0.02, 0.2), men = during(t, V.men - 0.32, V.put - 0.05, 0.2), think = during(t, V.put, V.together - 0.25, 0.22), aww = during(t, V.together - 0.15, V.again + 0.05, 0.22), hands = during(t, V.again, V.to + 0.4, 0.2), dance = R.on * 1;
    for (const w of [0, 1, 2]) {
      const who = this.both[w]; who.hips.position.y -= 0.02 * (1 - bob) * sings; who.body.rotation.z += 0.03 * Math.sin(beat * Math.PI + w) * sings; this.laughs(w); this.looks[w].push(['child', Math.max(come, hands, joy, during(t, 3.4 + 0.5 * w, 5.4, 0.3))]);
      if (w) {
        wave(who, 1, t + w, come); this.claps(w, t, during(t, n ? S.ring.b + 0.4 : S.first - 0.4, V.sees - 0.4, 0.3) * (1 - holds), S.first, half); this.late.push(() => { for (const i of [0, 1]) { const [x, y, z] = onCloth(state, w === 2 ? (i ? 0.95 : 0.66) : (i ? 0.34 : 0.05), 0.015); palmAt(who, i, x + X, y - 0.01, z + this.off, [0, -0.1, 1], [0, 1, 0], { much: holds, hold: 'grab', along: 0.6 }); } }); squash(who, 4 * Math.max(0, state.press) * holds); who.body.rotation.x += 0.16 * holds * (1 - state.rise * 0.7);
        this.shows(w, 1, [3.6, 1.5, -4.0], horses); this.salute(w, men); for (let j = 0; j < 3; j += 1) this.stamps(w, t, V.march + 0.35 + j * half * 1.0, j % 2, 0.8 * during(t, V.march, V.put, 0.2)); this.scratch(w, think, t); if (think > 0.4) look(who, 'open', 'smile'); onChest(who, 1, aww); for (const i of [0, 1]) this.hurrah(w, i, t + w, Math.max(hands, joy * 0.9));
        // Up with one arm, up with the other, a knee with each; and each turns once about himself.
        if (dance > 0) { const a = beat * Math.PI + w; for (const i of [0, 1]) { const s = i ? 1 : -1, up = 0.5 + 0.5 * Math.sin(a + (i ? 0 : Math.PI)); palmTo(who, i, s * (who.wide + mix(0.14, 0.2, up)), who.torso * mix(0.75, 1.42, up), mix(0.2, 0.06, up), [s * mix(0.3, 0.1, up), mix(0.4, 1, up), 0.2], [0, 0, 1], { much: dance, hold: 'open' }); who.feet[i].y += 0.12 * Math.max(0, Math.sin(a + (i ? 0 : Math.PI))) * dance; } who.body.rotation.z += 0.09 * Math.sin(a) * dance; const from = S.ring.a + (w === 1 ? 0.92 : 1.84); who.group.rotation.y += TAU * smooth((t - from) / 1.3) * (w === 1 ? 1 : -1) * (t < S.ring.b + 0.5 ? 1 : 0); who.group.position.y += 0.03 * bob * dance; }
      } else { this.shows(0, 0, [3.6, 1.5, -4.0], horses * 0.0); if (dance > 0) who.group.position.y += 0.025 * bob * dance; }
      const felt = this.world.touch(['drummer', 'round', 'long'][w], t); if (felt >= 0) { this.jump(w, t, t - felt + 0.62, 0.1); this.looks[w].push(['child', during(felt, 0, 1.4, 0.2)]); }
      const e = this.world.egg(this.i, t); this.looks[w].push([[e[0], e[1] + 0.05, e[2] + this.off + 0.1], during(t, V.sees + 0.2, V.lands + 0.2, 0.25)], [[3.6, 1.5, -4.0 + this.off], horses], ['child', Math.max(men, 0.8 * dance * (Math.sin(t * 1.3 + w * 2) > 0 ? 1 : 0))]); if (t > V.had - 0.05 && t < V.fall + 0.05) look(who, 'wide', 'oh'); if (last) for (let j = 0; j < 4; j += 1) this.jump(w, t, V.to + 0.95 + j * S.beat + 0.1 * w, 0.07);
    }
    // At the last chord their turbans fly.
    if (last) for (const w of [1, 2]) this.throws(w, t, S.chord + 0.05 + 0.1 * w); if (t > L + 1.8) this.easy(t, after(t, L + 2.0, 0.6));
  }
  /** Good night: they wave, and salute once more; the drum is soft. */
  do_bye(step, t) {
    LATE.forEach((p, w) => this.stand(w, p)); const B0 = this.sec(step.at.bye), hi = during(t, 0.2, B0 + 2.6, 0.35), sal = during(t, B0 + 2.9, B0 + 4.8, 0.3), more = during(t, B0 + 6.4, step.length + 9, 0.4); this.drums(t / 0.46, during(t, B0 + 2.4, B0 + 6.6, 0.4), 0.45); this.both.forEach((who, w) => { who.body.rotation.z += 0.03 * Math.sin(this.clock * 1.7 + w); wave(who, 1, t + 0.4 * w, Math.max(hi, more)); if (w) this.salute(w, sal); this.looks[w].push(['child', Math.max(hi, sal, more)]); if (Math.max(hi, more) > 0.4) this.laughs(w); });
  }
  /** Still thinking. */
  ponder(t, e) { if (e <= 0) return; const c = this.clock; [0, 1, 2].forEach((w) => { const J = this.turn(c + w * 2.9, [['him', 2.2], ['scratch', 2.3], ['child', 1.8], ['other', 1.7]]), much = (k) => (J[k] ?? 0) * e; if (w) this.scratch(w, much('scratch'), t); else this.drums(c / 0.46, much('scratch') * 0.8, 0.5); this.looks[w].push(['other', much('other')], ['child', much('child')]); if (e > 0.5) look(this.both[w], 'open', (J.child ?? 0) > 0.4 ? 'smile' : 'sad'); }); }
}
for (const n of ['sec', 'gaze', 'show', 'turn', 'shake', 'claps', 'shows', 'hurrah', 'jump', 'splash', 'humpty', 'palmOf']) Men.prototype[n] = Friends.prototype[n];
