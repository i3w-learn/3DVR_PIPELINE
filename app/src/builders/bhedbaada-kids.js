/**
 * The two children of the sheep yard: the girl and her friend, the same two as in
 * the magic words and the feelings, in the same clothes. They wave the flock in,
 * bleat to the black sheep, and the girl puts her hand deep into its wool.
 *
 * Everything goes by the plan: `words` (when each word is sung) and `again` (the
 * meaning that is spoken after it: the same act once more, smaller). In the first
 * second of a step a pose is mixed, joint by joint, out of the last step going on (`act`).
 */
import { blink, breathe, faceTo, fingers, look as show, palmAt, palmTo, namaste, person, rest, squash, stride, unmake, wave } from './jadu-folk.js';
import { speak, wonder } from './jadu-face.js';
import { living } from './manghar-skin.js';
import { F } from './bhedbaada-place.js';
import { Way, goAlong } from './bhedbaada-way.js';
import { levels, lighter, plainShadow } from './bhedbaada-light.js';
import { comb } from './bhedbaada-things.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const veer = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
/** A smile here is one of lips that lie on each other. */
export const look = (who, eyes, mouth, brow = mouth) => { const kind = (m) => (m === 'smile' ? 'soft' : m); show(who, eyes, kind(mouth), kind(brow)); if (mouth === 'smile') { const w = who.face.want; w.up += 0.034; w.out += 0.03; w.cheek = 0.8; w.brow0 += 0.022; w.brow1 += 0.022; } };

const KID = { leg: 0.372, torso: 0.414, head: 0.228, wide: 0.138, arm: 0.33 };
export const FOLK = [
  { pieces: 0.6, ...KID, dress: 'frock', hair: 'plaits', print: 'flowers', printed: 0.1, sash: '#d9433a', bangles: true, skin: '#c48a62', locks: '#2a1710', top: '#ffb81f', trim: '#fffaf0', ribbon: '#e0402f', shoe: '#c93328', pocket: '#ffc648', shoes: 'strap', seed: 0.4,
    face: { lash: 1, eye: 0.21, brow: 0.026, iris: 'eyeWarm', lip: '#c9605a', cheek: 0.06, wisps: 7, softLips: true } },
  { pieces: 0.6, ...KID, dress: 'tee', hair: 'swept', print: 'stripes', printed: 0.12, collar: '#fff6e6', sockTop: '#1f8f88', skin: '#a56d49', locks: '#1d100a', top: '#1c9189', bottom: '#2f4a80', trim: '#fff6e6', shoe: '#d9622b', shoeTrim: '#fffaf0', shoes: 'laces', seed: 1.9,
    face: { eye: 0.195, tall: 1.06, slant: -0.03, brow: 0.034, arch: 0.04, jaw: 0.1, noseWide: 0.088, nose: 0.1, ear: 0.23, mouth: 0.215, lip: '#a9604c', softLips: true } },
];
/** Where each stands first; and the girl's place at the side of the black sheep. */
const STAND = [{ x: -0.45, z: -2.35, yaw: 0.42 }, { x: -1.12, z: -2.45, yaw: 0.5 }], BESIDE = { x: -0.06, z: -2.42, yaw: 1.05 };
/** The three sacks on the ground, from the left; their folded pile before they are used. */
export const SACKS = [[-1.44, -2.34], [-0.94, -2.26], [-0.44, -2.3]], PILE = [-1.7, -2.85];
/** The ring they dance round the black sheep: its middle, how wide, and where each of the three is in it. */
const RING = { x: 0.8, z: -2.62, r: 1.06, at: [Math.PI * 0.8, Math.PI, Math.PI * 0.22] };

/** Both arms round a sack before the belly; and where the sack's foot then is. */
export function carry(who, e) { if (e <= 0) return; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * 0.155, who.torso * 0.2, who.front + 0.24, [-s * 0.45, 0.05, 1], [-s, 0.45, 0], { much: e, hold: 'give' }); } who.body.rotation.x -= 0.07 * e; }
export const carried = (who) => { const g = who.group, a = 2 * Math.atan2(g.quaternion.y, g.quaternion.w), d = who.front + 0.2; return { x: g.position.x + Math.sin(a) * d, y: g.position.y + Math.max(0.07, who.leg + who.torso * 0.3 - 0.36), z: g.position.z + Math.cos(a) * d, yaw: a }; };

/** The hand that is next to the other child, and the one that is free. */
const IN = [0, 1], OUT = [1, 0], TAU = Math.PI * 2, MASTER = [-0.12, -2.92];
const smoothly = (k) => k * k * (3 - 2 * k) * 0.35 + k * 0.65;
const FLOW = 0.6;
const P = new THREE.Vector3(), V = new THREE.Vector3();

/** In the low sun a wet eye that looks aside would turn all white: here only its two small lights shine. */
function darkEyes(who) { for (const { geometry } of who.skinOf.meshes) { const m = geometry.getAttribute('made'); for (let i = 0; i < m.count; i += 1) if (Math.abs(m.getX(i) - 1) < 0.02 && Math.abs(m.getY(i) - 0.12) < 0.01) m.setY(i, 1); m.needsUpdate = true; } }

/** Is this joint part of the head? */
const ofHead = (who, j) => { for (let o = j; o; o = o.parent) if (o === who.head) return true; return false; };

export class Kids {
  /** `two`: these are the two children themselves (in the same clothes or with small changes), so they have the comb, and are drawn plainer when they are far. */
  constructor(set, plan, T, E, folk = FOLK, two = folk === FOLK) {
    this.set = set; this.moving = []; this.both = folk.map((spec) => { const who = person(spec); living(who); darkEyes(who); plainShadow(who, 0.075); if (two) levels(who, [() => lighter(who, 0.02, (j) => ofHead(who, j) && !who.plaits?.includes(j)), () => lighter(who, 0.032, (j) => j !== who.skull && ofHead(who, j) && !who.plaits?.includes(j))]); else lighter(who, 0.036, (j) => j !== who.skull && ofHead(who, j)); set.add(who.group); return who; });
    this.joints = this.both.map((w) => [w.group, w.hips, w.body, w.head, ...w.arms.flatMap((a) => [a.shoulder, a.elbow, a.hand, ...a.digits.flatMap((d) => [d.root, d.mid])])]);
    this.held = this.joints.map((l) => l.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }))); this.feet = folk.map(() => [0, 1].map(() => ({ x: 0, y: 0, z: 0, tip: 0 }))); this.plot(plan, T, E);
    if (two) { this.comb = comb(); const h = this.both[0].arms[1].hand; h.add(this.comb); this.comb.position.set(0, -this.both[0].palm * 0.42, this.both[0].palm * 0.14); this.comb.rotation.set(0, 0, Math.PI / 2); this.comb.visible = false; }
  }
  /** The ways of the two through all eight steps, on the film's own clock: `T(step, second)`, `E(step, seconds before its end)`. */
  plot(plan, T, E) {
    const w = plan.steps[1].words; this.T = T; this.E = E; this.ways = [
      new Way([STAND[0], { from: T(2, w[2][1] - 0.1), to: T(2, w[7][1] - 0.5), at: BESIDE }, { from: E(3, 4.4), to: E(3, 2.0), by: [[-0.8, -2.72]], at: { x: -1.72, z: -2.72, yaw: 0.55 } }, { from: E(4, 2.7), to: E(4, 0.4), by: [[-1.05, -3.02]], at: { x: -0.22, z: -2.95, yaw: -0.1 } }, { from: T(5, 2.5), to: T(5, 3.6), at: { x: -0.92, z: -2.8, yaw: 0.35 } }, { from: T(7, 0.3), to: T(7, 1.7), at: { x: -0.26, z: -2.42, yaw: 0.3 } }, { from: T(8, 0.9), to: T(8, 2.0), at: { x: -0.12, z: -2.28, yaw: 0.95 } }, { from: T(8, plan.steps[7].at.leave - 1.1), to: T(8, plan.steps[7].at.leave - 0.1), at: { x: -0.33, z: -2.24, yaw: 0.35 } }]),
      new Way([STAND[1], { from: T(3, 0.2), to: T(3, 1.3), at: { x: -0.86, z: -3.06, yaw: 0.35 } }, { from: E(3, 2.0), to: E(3, 0.9), at: { x: -1.02, z: -2.68, yaw: -0.6 } }, { from: T(4, 0.35), to: T(4, 1.8), at: { x: -0.72, z: -2.72, yaw: 1.5 } }, { from: E(4, 1.0), to: E(4, 0.4), at: { x: -0.74, z: -2.68, yaw: 0 } }, { from: T(5, 0.35), to: T(5, 1.7), by: [[-1.2, -2.5]], at: { x: -1.84, z: -2.62, yaw: -2.5 } }, { from: T(5, 2.5), to: T(5, 5.2), by: [[-1.3, -2.15], [-0.5, -1.92], [0.0, -2.35]], at: { x: 0.3, z: -3.4, yaw: -0.1 } }, { from: T(7, 0.2), to: T(7, 1.9), by: [[-0.2, -3.25]], at: { x: -0.76, z: -2.62, yaw: 0.4 } }, { from: T(8, 1.2), to: T(8, 2.2), at: { x: -0.64, z: -2.38, yaw: 0.6 } }, { from: T(8, plan.steps[7].at.leave - 0.9), to: T(8, plan.steps[7].at.leave), at: { x: -0.8, z: -2.35, yaw: 0.4 } }]),
    ];
  }
  remove() { this.both.forEach(unmake); }

  /**
   * Both as they are at second `t` of step `i` of the plan. `world`: { head(i, t): where the black sheep's head is, wool(i, t): the place on its fleece for a hand, clock(i, t) }.
   */
  act(plan, i, t, world) {
    this.world = world; const last = t < FLOW ? world.origin(i) : null, k = smooth(t / FLOW);
    if (last) { this.raw(plan, last.i, last.t + t); this.joints.forEach((l, w) => { l.forEach((o, j) => { this.held[w][j].p.copy(o.position); this.held[w][j].q.copy(o.quaternion); }); this.both[w].feet.forEach((f, j) => Object.assign(this.feet[w][j], f)); }); }
    this.raw(plan, i, t);
    // Somebody who was elsewhere is simply here: nobody glides through the yard.
    if (last) { this.joints.forEach((l, w) => { if (this.held[w][0].p.distanceTo(l[0].position) > 0.9) return; l.forEach((o, j) => { o.position.lerpVectors(this.held[w][j].p, o.position, k); o.quaternion.copy(this.held[w][j].q.slerp(o.quaternion, k)); }); this.both[w].feet.forEach((f, j) => { for (const n of ['x', 'y', 'z', 'tip']) f[n] = mix(this.feet[w][j][n], f[n], k); }); }); }
  }

  raw(plan, i, t) {
    const step = this.step = plan.steps[i]; this.both.forEach((who) => who.toLevel?.(i > 2 || (i === 2 && t > (step.yours?.en ?? 99)) ? 1 : 0)); this.t = t; this.i = i; this.end = step.length; this.clock = this.world.clock(i, t); this.star = this.world.head(i, t); this.wool = this.world.wool(i, t); this.comb.visible = false; this.off = this.set.position.z;
    this.both.forEach((who, w) => { rest(who); this.moving[w] = goAlong(who, this.ways[w].at(this.clock)); this.alive(w, this.clock); breathe(who, this.clock); blink(who, this.clock * (w ? 0.93 : 1) + w * 1.7, 'soft'); });
    this.open(); (this[`do_${step.act}`] ?? this.do_wait).call(this, step, t); this.won(step, t); this.close();
  }

  /** Looks: `list` is [target, weight], the rest goes to the black sheep. Targets: 'other', 'child'. */
  gaze(w, list = [], head = 0.78) {
    const who = this.both[w], o = this.both[w ? 0 : 1].group.position, h = who.group.position, at = [h.x, h.y + who.eyesHigh, h.z + this.off];
    // The way it looks is turned, never the point moved: so the head goes round by the front, evenly.
    const way = (x, y, z) => { const dx = x - at[0], dy = y - at[1], dz = z - at[2]; return [Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))]; }; let [turn, up] = way(this.star.x, this.star.y, this.star.z + this.off);
    for (const [what, e] of list) { if (e <= 0) continue; const [a, b] = way(...(what === 'other' ? [o.x, o.y + 1.08, o.z + this.off + 0.12] : what === 'child' ? [0, 1.26, 0.2] : what)), k = clamp01(e); turn = mix(turn, a, k); up = mix(up, b, k); }
    faceTo(who, at[0] + Math.sin(turn) * Math.cos(up) * 2, at[1] + Math.sin(up) * 2, at[2] + Math.cos(turn) * Math.cos(up) * 2, head, 1);
  }
  /** A hop with weight: the knees go down first, the feet leave the floor, and it lands softly. */
  hop(w, t, from, high = 0.09, over = 0.4) {
    const who = this.both[w], k = (t - from) / over, h = k > 0 && k < 1 ? high * 4 * k * (1 - k) : 0; who.group.position.y += h; squash(who, Math.max(during(t, from - 0.22, from + 0.06, 0.13), 0.85 * during(t, from + over - 0.04, from + over + 0.32, 0.13)));
    if (h > 0) for (const foot of who.feet) { foot.tip = Math.max(foot.tip, Math.min(0.6, h * 7)); foot.y -= h * 0.14; }
  }
  /** Swaying side by side: both the same way. */
  sway(e) { const s = Math.sin((this.count(this.t) * Math.PI) / 2) * e; this.both.forEach((who) => { who.hips.position.x += 0.03 * s; who.body.rotation.z -= 0.075 * s; who.head.rotation.z -= 0.05 * s; }); return s; }
  /** Their inner hands in each other. */
  hold(e, swing = 0) { if (e <= 0) return; const [a, b] = this.both.map((k) => k.group.position); for (const w of [0, 1]) { const x = w ? -1 : 1; palmAt(this.both[w], IN[w], (a.x + b.x) / 2 - x * 0.004, (a.y + b.y) / 2 + 0.475 + 0.05 * Math.abs(swing), (a.z + b.z) / 2 + 0.05 + 0.07 * swing + this.off, [0, -0.55, 0.85], [x, 0, 0.1], { much: e, hold: 'soft' }); } }
  /** Face to face, both hands joined. */
  join(e, up = 0) { if (e <= 0) return; const [a, b] = this.both.map((k) => k.group.position), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; for (const w of [0, 1]) for (const i of [0, 1]) { const s = i ? 1 : -1, d = w ? -1 : 1, side = -s * d * 0.13; palmAt(this.both[w], i, (a.x + b.x) / 2 - (dz / l) * side, (a.y + b.y) / 2 + 0.6 + up, (a.z + b.z) / 2 + (dx / l) * side + this.off, [-s * 0.35, 0.15, 1], [0, w ? 1 : -1, 0], { much: e, hold: 'soft' }); } }
  clap(w, t, e, high = 0.72) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1, gap = 0.022 + 0.062 * (0.5 - 0.5 * Math.cos((this.count(t) + w * 0.03) * Math.PI * 2)); palmTo(who, i, s * gap, who.torso * high, who.front + 0.12, [-s * 0.1, 1, 0.35], [-s, 0, 0], { much: e, hold: 'flat' }); } }
  /** Open arms: joy, or a thing too great to say. */
  wide(w, e, high = 0.8) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.19), who.torso * high, 0.14, [s * 0.8, 0.55, 0.3], [-s * 0.1, 0.35, 1], { much: e, hold: 'open' }); } }
  laugh(w, much = 1) { if (much > 0.35) look(this.both[w], 'open', 'laugh'); }

  open() { this.looks = this.both.map(() => []); this.late = []; }
  /** Put a hand at a place that belongs to the face, given as the head sees it: it is done when the head has turned (`close`). */
  byHead(w, i, x, y, z, f, n, how) { this.late.push(() => { const who = this.both[w], h = who.head; P.set(x, y, z).applyQuaternion(h.quaternion).add(h.position); const p = P.toArray(), a = V.set(...f).applyQuaternion(h.quaternion).toArray(), b = V.set(...n).applyQuaternion(h.quaternion).toArray(); palmTo(who, i, ...p, a, b, how); }); }
  /** Turns of the beat since the song's first one: 1 is one beat. */
  count(t) { return (t - (this.step.first ?? 0)) / (this.step.beat ?? 0.66); }
  /** A hop that comes down ON a beat. */
  land(w, t, at, high, over = 0.4) { this.hop(w, t, at - over, high, over); }
  close(head) { for (const w of this.both.keys()) if (this.both[w].group.visible) this.gaze(w, this.looks[w], head); for (const f of this.late) f(); }
  yaw(w, to, e) { const g = this.both[w].group; g.rotation.y = veer(g.rotation.y, to, clamp01(e)); }

  /** A hand on the rail beside him. */
  rail(w, i, e) { if (e > 0) palmAt(this.both[w], i, -1.5, F + 0.75, -2.72 + this.off, [-0.3, -0.1, 1], [0, -1, 0], { much: e, hold: 'soft' }); }
  /** Both hands round the mouth: baa! */
  bleat(w, e) { if (e <= 0) return; const who = this.both[w], { R } = who; for (const i of [0, 1]) { const s = i ? 1 : -1; this.byHead(w, i, s * R * 0.56, R * 0.24, R * 0.98, [-s * 0.16, 1, 0.42], [-s, 0, -0.35], { much: e, hold: 'flat' }); } }
  /** The girl's hand goes into the wool and strokes: `deep` how far in. */
  stroke(e, deep, t) { if (e <= 0 || !this.wool) return; const [x, y, z, nx, nz] = this.wool, d = 0.05 - 0.085 * deep, along = 0.045 * Math.sin(t * 2.6) * deep; palmAt(this.both[0], 1, x + nx * d - nz * along, y + 0.05 + 0.02 * Math.cos(t * 2.6) * deep, z + nz * d + nx * along + this.off, [0.35, 0.3, 1], [0.8, -0.3, 0.1], { much: e, hold: 'open' }); }
  /** Under all acts: nobody ever only stands. The weight goes from foot to foot and the bent arms swing with it, each in a way of their own; in the song it is a dance on the beat. */
  alive(w, clock) {
    const who = this.both[w], crew = this.both.length > 2, me = crew ? w + 2 : w, song = this.step.act === 'whole' && this.t > (this.step.first ?? 0) - 0.3, e = this.ways[w].still(clock) * (crew && w === 1 ? 1 - after(clock, this.E(4, 0.45), 0.9) : 1); if (e <= 0.01) return;
    const o = song ? (this.count(this.t) * Math.PI) / 2 : clock * (3.1 + 0.25 * me) + me * 1.9, s = Math.sin(o), big = (song ? 1.5 : 1) * e; who.hips.position.x += 0.02 * s * big; who.hips.position.y -= 0.012 * (0.5 - 0.5 * Math.cos(o * 2)) * big; who.body.rotation.z -= 0.045 * s * big; who.body.rotation.y += 0.1 * Math.sin(o + 0.6) * big; who.head.rotation.z -= 0.04 * s * big;
    for (const i of [0, 1]) { const q = i ? 1 : -1, v = Math.sin(o + (me % 2 ? i * Math.PI : 0) - 0.3); if (me % 2) palmTo(who, i, q * (who.wide + 0.07), who.torso * (0.5 + 0.14 * v * big), who.front + 0.06 + 0.05 * v * big, [-q * 0.25, 0.45, 1], [-q, 0.1, 0], { much: e, hold: 'soft' }); else palmTo(who, i, q * (who.wide + 0.09) + 0.03 * s * big, who.torso * (0.4 + 0.07 * v * big), 0.09 + 0.04 * v * big, [q * 0.55, -0.35, 0.6], [0, -1, 0.2], { much: e, hold: 'soft' }); }
  }
  /**
   * Between the acts nobody stands idle: each has a round of little acts of their own, never the same as the other's at the same
   * time, with a moment of rest between two. `e` is how free they are for it.
   */
  play(t, e = 1) {
    const c = this.clock; this.both.forEach((who, w) => {
      look(who, 'open', 'smile'); const free = (typeof e === 'number' ? e : e[w]) * this.ways[w].still(this.clock); if (free <= 0.01) return; const long = 2.7, at = c / long + w * 0.46, n = Math.floor(at), k = (at - n) * long, a = free * during(k, 0.0, 2.62, 0.36), what = (w ? [0, 3, 1, 5, 2, 4] : [2, 4, 5, 0, 3, 1])[((n % 6) + 6) % 6], o = OUT[w], s = o ? 1 : -1, child = [2, 3, 5].includes(what); this.looks[w].push(['child', child ? a : 0], ['other', what === 1 ? a * 0.8 : 0]);
      if (what === 0) { palmTo(who, 1, who.wide + 0.2, who.torso * 0.98, 0.26, [0.75, 0.22, 0.62], [0, -1, 0], { much: a, hold: 'one' }); who.body.rotation.y += 0.14 * a; who.hips.position.y -= 0.0; }
      if (what === 1) { this.clap(w, t, a); who.hips.position.x += 0.025 * Math.sin(k * 5.2) * a; who.head.rotation.z += 0.08 * Math.sin(k * 5.2) * a; }
      if (what === 2) wave(who, o, k, a);
      if (what === 3) { for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(who, i, q * (who.wide + 0.13), who.torso * 1.32, 0.08, [q * 0.35, 1, 0.1], [0, 0, 1], { much: a, hold: 'open' }); } for (let h = 0; h < 2; h += 1) this.hop(w, k, 0.55 + h * 0.6, 0.085 * free, 0.36); }
      if (what === 4) { for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(who, i, q * (who.wide + 0.02), who.torso * 0.16, 0.055, [-q * 0.75, -0.35, 0.5], [-q * 0.7, 0, -0.5], { much: a, hold: 'soft' }); } const b = Math.sin(k * 4.4) * a; who.hips.position.x += 0.035 * b; who.body.rotation.z -= 0.08 * b; who.head.rotation.z -= 0.07 * b; }
      if (what === 5) { this.wide(w, a, 0.62); who.head.rotation.z += 0.1 * s * a; who.hips.position.y -= 0.018 * Math.abs(Math.sin(k * 5)) * a; }
      if (a > 0.3 && [2, 3].includes(what)) look(who, 'open', 'laugh');
    });
  }
  /** When it is the child's turn they look at the cards and at you; when the answer is right they jump for joy. */
  won(step, t) {
    if (!step.game?.cards) return; const E = step.yours[this.world.lang()] ?? step.yours.en, R = this.world.won(this.i); this.both.forEach((who, w) => { if (!who.group.visible) return; this.looks[w].push([[0.1, 1.85, -1.5], during(t, E + 0.3 + 0.2 * w, Math.min(R, E + 2.6 + 0.4 * w), 0.4) * 0.8]); if (R === Infinity) return; const joy = during(t, R + 0.08 * w, R + 1.9, 0.25) * this.ways[w].still(this.clock); if (joy <= 0) return; look(who, 'open', 'laugh'); this.looks[w].push(['child', joy]);
      if (w) this.clap(w, t, joy); else for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(who, i, q * (who.wide + 0.13), who.torso * 1.3, 0.1, [q * 0.35, 1, 0.1], [0, 0, 1], { much: joy, hold: 'open' }); } this.hop(w, t, R + 0.2 + 0.12 * w, 0.1); this.hop(w, t, R + 0.86 + 0.12 * w, 0.07); });
  }
  /** Is it free for its little acts: 1 before `from`, 0 while the line is acted, 1 again after `to`. */
  free(t, from, to) { return Math.max(1 - after(t, from - 0.4, 0.4), after(t, to, 0.5)); }

  /* ---- the acts ---- */

  do_wait(step, t) { this.play(t); }

  /** Morning: they wave to you; the door opens and he points at each that comes out while she claps; the black one comes: they jump; it shakes its fleece and they duck and laugh. */
  do_hello(step, t) {
    const { door, black, home, shake } = step.at, [girl, boy] = this.both; this.play(t, after(t, shake + 0.95, 0.45));
    if (t < shake + 1.4) for (const w of [0, 1]) look(this.both[w], t > black - 0.3 && t < black + 0.8 ? 'wide' : 'open', t > black - 0.3 && t < black + 0.8 ? 'oh' : 'laugh');
    wave(girl, OUT[0], t + 0.4, during(t, -0.6, door + 0.9, 0.4)); wave(boy, OUT[1], t, during(t, 0.2, door + 1.1, 0.4));
    for (const w of [0, 1]) this.looks[w].push([[0.1, 1.0, -5.5], during(t, door + 0.3 + 0.2 * w, black + 0.5, 0.5) * 0.9], ['child', 1 - after(t, door + 0.2 * w, 0.5)]);
    // Out they come: he counts them with his finger and bobs, she claps and hops.
    const count = during(t, door + 1.3, black - 0.1, 0.35), beat = Math.sin((t - door) * 6.5); palmTo(boy, 1, boy.wide + 0.19, boy.torso * (0.95 + 0.06 * beat), 0.27, [0.6, 0.15, 0.75], [0, -1, 0], { much: count, hold: 'one' }); boy.hips.position.y -= 0.02 * Math.abs(beat) * count; boy.body.rotation.y += 0.12 * count;
    this.clap(0, t, during(t, door + 1.2, black + 0.1, 0.35)); this.hop(0, t, door + 1.6, 0.07); this.hop(0, t, door + 2.3, 0.06);
    // The black one: she throws up her arms, he beckons with open arms and jumps.
    const up = during(t, black + 0.5, shake + 0.1, 0.35); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(girl, i, s * (girl.wide + 0.14), girl.torso * 1.28, 0.1, [s * 0.35, 1, 0.1], [0, 0, 1], { much: up, hold: 'open' }); } for (let n = 0; n < 4; n += 1) this.hop(0, t, black + 0.75 + n * 0.66, 0.085, 0.38); this.wide(1, during(t, black + 0.8, shake + 0.15, 0.35), 0.72 + 0.1 * Math.sin(t * 7)); this.hop(1, t, black + 1.1, 0.1, 0.42); this.hop(1, t, black + 2.4, 0.09, 0.42);
    this.both.forEach((who, w) => { const duck = during(t, shake - 0.05, shake + 1.3, 0.25); who.body.rotation.x -= 0.14 * duck; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (w ? 0.1 : 0.16), who.torso * (w ? 0.95 : 0.8), who.front + 0.16, [-s * 0.25, 1, 0.1], [0, 0, 1], { much: duck, hold: 'open' }); } if (duck > 0.3) look(who, w ? 'shut' : 'open', 'laugh'); });
  }

  /** "Baa, baa": they bleat to it, hands round their mouths; "have you any": open hands; "wool": her hand sinks into the fleece. */
  do_ask(step, t) {
    const w1 = step.words.map(([, from, to]) => [from, to]), wool = w1[7], [m0, m1] = step.again; this.play(t, [0, Math.min(this.free(t, 0.2, wool[1] - 0.1), 1 - during(t, step.call + 0.2, step.call + 2.4, 0.3), 1 - during(t, m0 + 0.8, m1 - 0.1, 0.3))]); const pass = (w1, small) => {
      const [baa, baa2, , sheep, have, , , wool] = w1, call = during(t, baa[0] - 0.25, baa2[1] + 0.05, 0.25), ask = during(t, have[0] - 0.2, wool[0] + 0.1, 0.35);
      for (const w of [0, 1]) { const who = this.both[w]; this.bleat(w, call * small); const lean = during(t, baa[0] - 0.05, baa[1], 0.2) + during(t, baa2[0] - 0.02, baa2[1], 0.2); who.body.rotation.x += 0.17 * lean * small; if (call > 0.3) this.looks[w].push(['other', 0]); if (!small || lean > 0.25) { look(who, 'open', lean > 0.25 ? 'oh' : 'smile'); who.face.want.jaw = 0.55 * lean; }
        else if (t > w1[0][0] && t < wool[1]) { look(who, 'open', 'smile'); if (w1.some(([a, b]) => t > a && t < b)) speak(who, t + w * 0.4, 0.8); } }
      // The boy asks with open hands, a brow up.
      const boy = this.both[1]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(boy, i, s * (boy.wide + 0.1), boy.torso * 0.62, 0.2, [s * 0.5, 0.1, 0.8], [0, 1, 0.25], { much: ask * small, hold: 'give' }); } if (ask > 0.4) { boy.head.rotation.z -= 0.12 * ask; wonder(boy, 1); }
      return wool;
    };
    pass(w1, 1);
    // The hand on the fleece: it goes in on the word, and strokes to the end.
    const on = after(t, wool[0] - 0.6, 0.55), deep = after(t, wool[0] - 0.02, 0.35) * (1 - 0.5 * during(t, step.call - 0.1, step.call + 1, 0.2)); this.stroke(on, deep, t); this.looks[0].push([this.wool ? [this.wool[0], this.wool[1] + 0.05, this.wool[2] + this.off] : 'child', during(t, wool[0] - 0.4, wool[1] + 0.1, 0.4) * 0.8], ['child', during(t, wool[1] + 0.9, wool[1] + 2.2, 0.35)]); if (t > wool[0] + 0.1) look(this.both[0], 'open', 'laugh');
    // It answers: the boy jumps and claps; at the meaning he bleats once more, softly, and asks again.
    const joy = during(t, step.call + 0.45, step.call + 2.2, 0.35); this.clap(1, t, joy); this.hop(1, t, step.call + 0.6, 0.1); this.hop(1, t, step.call + 1.25, 0.08); if (joy > 0.3) for (const w of [0, 1]) look(this.both[w], 'open', 'laugh');
    const boy = this.both[1], baa = during(t, m0 + 0.9, m0 + 1.9, 0.3), give = during(t, m0 + 2.0, m1, 0.4); this.bleat(1, baa * 0.9); if (baa > 0.3) look(boy, 'open', 'oh'); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(boy, i, s * (boy.wide + 0.08), boy.torso * 0.6, 0.18, [s * 0.4, 0.1, 0.8], [0, 1, 0.25], { much: give, hold: 'give' }); }
  }
  /** "Yes sir": she combs the wool out with the wide comb; he sends the empty sacks to their places; "three, bags, full": he counts them on; then it skips and they are glad. */
  do_bags(step, t) {
    const w = step.words, [, m1] = step.again, m0 = step.again[0], [girl, boy] = this.both, three = [w[4][1], w[5][1], w[6][1]], combs = during(t, 0.15, w[6][1] + 0.5, 0.35); this.play(t, [this.free(t, 0, w[6][2] + 0.7) * (1 - during(t, m0, m1, 0.4)), Math.min(this.free(t, 0, w[6][2] + 0.5), 1 - during(t, m0 + 0.6, m1 + 0.2, 0.3))]);
    this.comb.visible = combs > 0.35 || t < 0.35; if (this.wool && combs > 0) { const [x, y, z, nx, nz] = this.wool, k = (t * 1.15) % 1, down = k < 0.62 ? smooth(k / 0.62) : 1 - smooth((k - 0.62) / 0.38), off = k < 0.62 ? 0.035 : 0.035 + 0.07 * Math.sin(((k - 0.62) / 0.38) * Math.PI); palmAt(girl, 1, x + nx * off, y + 0.15 - 0.24 * down, z + nz * off + this.off, [0.4, 0.15, 1], [0.8, -0.3, 0.1], { much: combs, hold: 'stick' }); palmAt(girl, 0, x - 0.1 + nx * 0.05, y - 0.02, z + 0.1 + this.off, [0.6, 0.2, 1], [0.8, -0.2, 0.1], { much: combs * 0.9, hold: 'open' }); girl.body.rotation.x += 0.05 * down * combs; }
    this.looks[0].push([this.wool ? [this.wool[0], this.wool[1], this.wool[2] + this.off] : 'child', combs * 0.5 * (0.5 + 0.5 * Math.sin(t * 1.6))]); if (t < w[6][2]) look(girl, 'open', 'laugh');
    // Each nod of the sheep he answers with a nod; he throws the sacks out, and then it is one, two, three.
    [w[1], w[3]].forEach(([, a, b]) => { boy.head.rotation.x += 0.2 * during(t, a - 0.1, b, 0.25); }); const toss = during(t, 1.2, 2.4, 0.3), beat = Math.max(...[0, 1, 2].map((n) => during(t, 1.4 + n * 0.32, 1.7 + n * 0.32, 0.13))); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(boy, i, s * 0.14, boy.torso * (0.5 + 0.25 * beat), boy.front + 0.16 + 0.1 * beat, [s * 0.1, 0.35, 1], [0, 1, 0], { much: toss, hold: 'give' }); }
    this.count3(1, t, three, 1); this.looks[1].push([[-0.75, 0.75, -2.0 + this.off], during(t, 1.3, w[6][2] + 0.4, 0.4) * 0.85]); if (t > w[4][1] - 0.2 && t < w[6][2] + 1) look(boy, 'open', 'laugh'); for (const [, a, b] of w) if (t > a && t < b) speak(boy, t, 0.8);
    this.count3(1, t, [0, 1, 2].map((n) => m0 + 1.2 + n * 0.75), 0.8 * (m1 > m0 + 3 ? 1 : 0)); const skip = w[6][2] + 0.45; for (const q of [0, 1]) this.hop(q, t, skip + 0.1 * q, 0.09); this.clap(0, t, during(t, skip - 0.1, skip + 2, 0.3));
    // Then the sack for the farmer: he bends to it and lifts.
    this.lift(1, this.clock, this.E(3, 0.75), this.T(4, 0.1));
  }
  /** A finger for each of the three sacks, and a small hop for each. */
  count3(w, t, at, e) { const who = this.both[w]; if (e <= 0) return; const all = during(t, at[0] - 0.35, at[2] + 0.75, 0.3) * e, k = at.reduce((s, a) => s + after(t, a - 0.12, 0.22), -1), x = clamp(k, 0, 2) - 1; palmAt(who, 1, -0.92 + 0.48 * x, F + 0.72 + 0.08 * Math.max(...at.map((a) => during(t, a - 0.2, a + 0.12, 0.13))), -2.62 + this.off, [0.15 * x, -0.45, 1], [0, -1, -0.4], { much: all, hold: 'one' }); for (const a of at) this.hop(w, t, a - 0.32, 0.06 * e, 0.32); }
  /** Down with bent knees, the arms round it, and up again. */
  lift(w, c, from, to) { const who = this.both[w], k = during(c, from, to + 0.5, 0.35), low = during(c, from, to, 0.28); if (k <= 0) return; squash(who, 1.6 * low); who.body.rotation.x += 0.3 * low; carry(who, k); }

  do_master(step, t) {
    const { T, E } = this, c = this.clock, has = during(c, T(4, -0.1), T(4, 2.5), 0.3), take = T(4, 2.1), [m0, m1] = step.again; this.play(t, [this.free(t, 0.2, 5.2), this.free(t, 0, 6.4) * (1 - during(c, E(4, 1.6), E(4, -1), 0.4))]); carry(this.both[1], has); const boy = this.both[1], girl = this.both[0];
    const give = during(c, T(4, 1.8), T(4, 2.6), 0.25); boy.body.rotation.x += 0.12 * give; this.looks[1].push([[MASTER[0], 1.6, MASTER[1] + this.off], during(t, 0.6, 4.6, 0.4)]); this.looks[0].push([[MASTER[0], 1.55, MASTER[1] + this.off], during(t, 0.2, 3.2, 0.4)], ['child', during(t, 3.4, 5, 0.4)]);
    // She shows him to you: "the master"; and both answer his thanks.
    palmTo(girl, 1, girl.wide + 0.2, girl.torso * 0.8, 0.25, [0.8, 0.2, 0.6], [0, 0.9, 0.4], { much: during(t, step.words[3][1] - 0.4, step.words[3][2] + 0.5, 0.35), hold: 'give' }); namaste(boy, during(t, m0 + 0.5, m0 + 2.3, 0.4)); if (t < 5) look(boy, 'open', 'laugh'); this.lift(1, c, E(4, 0.4), T(5, 0.05));
  }
  do_dame(step, t) {
    const { T } = this, c = this.clock, boy = this.both[1], [m0] = step.again; this.play(t, [this.free(t, 0.2, 5), this.free(t, 0, 5.4)]); carry(boy, during(c, T(5, -0.1), T(5, 2.2), 0.35)); const down = during(c, T(5, 1.6), T(5, 2.4), 0.35); squash(boy, 1.5 * down); boy.body.rotation.x += 0.3 * down; const see = [-1.6, 1.0, -3.3 + this.off]; for (const w of [0, 1]) this.looks[w].push([see, during(t, 0.4, 4.4, 0.4)]);
    palmTo(this.both[0], 0, -this.both[0].wide - 0.2, this.both[0].torso * 0.75, 0.2, [-0.85, 0.15, 0.5], [0, 0.9, 0.4], { much: during(t, step.words[3][1] - 0.4, step.words[3][2] + 0.5, 0.35), hold: 'give' }); this.clap(0, t, during(t, 3.2, m0 + 1.4, 0.35)); this.wide(1, during(t, 3.3, 5.2, 0.4), 0.7);
  }
  do_boy(step, t) {
    const c = this.clock, { T, E } = this, b = this.world.little(), gone = during(c, T(6, 3.2), T(6, 9.6), 0.5); this.play(t, [this.free(t, 0, 10.6), this.free(t, 0.3, 10.2)]); for (const w of [0, 1]) this.looks[w].push([[b.x, b.y + 0.8, b.z + this.off], during(c, T(6, -1), T(6, 9.8 - w * 0.6), 0.4)]); const [girl, boy] = this.both; wave(boy, 1, t, gone * during(t, 4.4, 9.6, 0.4)); wave(girl, 1, t + 0.3, during(t, 6.6, 10.4, 0.4));
    this.clap(0, t, during(t, 0.2, 2.6, 0.35)); this.wide(1, during(t, -0.5, 2.4, 0.4), 0.7); this.hop(1, t, 0.4, 0.08); // "down the lane": her arm shows the way
    palmTo(girl, 1, girl.wide + 0.21, girl.torso * 1.0, 0.24, [0.7, 0.3, 0.55], [0, -1, 0], { much: during(t, step.words[8][1] - 0.3, 6.2, 0.4), hold: 'one' }); if (t < 9) for (const who of this.both) look(who, 'open', 'laugh');
  }

  /** The lines of the whole song: { line 0 to 4, verse, from, to, words }. */
  song(step) { return (step.sings ??= (() => { const long = [8, 7, 4, 4, 11], out = []; let at = 0; for (let n = 0; n < 10; n += 1) { const words = step.words.slice(at, (at += long[n % 5])); out.push({ line: n % 5, verse: n < 5 ? 0 : 1, from: words[0][1], to: words.at(-1)[2], words }); } return out; })()); }
  /** All together: each line with its act; in the music they dance; the second time everything hops along. */
  do_whole(step, t) { this.play(t, Math.max(during(t, step.lastChord + 2.2, this.end + 2, 0.5), 0)); for (const w of [0, 1]) this.together(w, t); }
  together(w, t) {
    const who = this.both[w], step = this.step, crew = this.both.length > 2, me = crew ? w + 2 : w, B = step.beat, F0 = step.first, [, [d0, d1]] = step.music, from = F0 + d0 * B, to = F0 + d1 * B, still = this.ways[w].still(this.clock), hello = during(t, 0.4 + 0.15 * me, F0 - 0.1, 0.35) * still, sits = me === 3; look(who, 'open', 'smile');
    if (hello > 0) { wave(who, me % 2 ? 1 : 0, t + me, hello); this.looks[w].push(['child', hello]); look(who, 'open', 'laugh'); }
    const dance = Math.max(during(t, F0, F0 + 3.7 * B, 0.3), during(t, from - 0.2, to + 0.3, 0.4)), beat = (t - F0) / B, s = Math.sin((beat * Math.PI) / 2); if (dance > 0) { who.hips.position.x += (sits ? 0.012 : 0.034) * s * dance; who.body.rotation.z -= 0.08 * s * dance; who.head.rotation.z -= 0.06 * s * dance; if (!sits) who.hips.position.y -= 0.02 * Math.abs(Math.cos((beat * Math.PI) / 2)) * dance; look(who, 'open', 'laugh'); this.looks[w].push(['child', dance * 0.8]); this.clap(w, t, during(t, F0, F0 + 3.7 * B, 0.3) * still); if (me === 2 || me === 3) this.clap(w, t, during(t, from - 0.2, to + 0.3, 0.4)); }
    if (me < 2 || me === 4) this.ring(w, me === 4 ? 2 : me, t, from - 0.5, to + 0.6);
    for (const l of this.song(step)) {
      const a = during(t, l.from - 0.3, l.to + 0.14, 0.36); if (a <= 0) continue; const v = l.verse, W = l.words, at = (n) => W[n][1], on = (n, m = n) => during(t, W[n][1] - 0.28, W[m][2] + 0.1, 0.32); if (W.some(([, p, q]) => t > p && t < q)) speak(who, t + me * 0.3, 0.8);
      const mine = l.line === me && me > 1; if (!sits && me !== 2) for (const n of [0, Math.floor(W.length / 2)]) this.hop(w, t, at(n) + 0.02 * me - 0.3, v ? 0.055 : 0.035, 0.32);
      if (l.line === 0) { if (me < 2 || me === 4) { this.bleat(w, on(0, 1)); who.body.rotation.x += 0.14 * (on(0) + on(1)); if (on(0, 1) > 0.4) look(who, 'open', 'oh'); } this.wide(w, on(4, 7), me % 2 ? 0.6 : 0.8); }
      if (l.line === 1) { [1, 3].forEach((n) => { who.head.rotation.x += 0.26 * on(n - 1, n); }); if (me % 2) namaste(who, on(0, 3) * (sits ? 0 : 1), 0); else palmTo(who, 1, who.wide * 0.3, who.torso * 0.72, who.front, [-1, 0.35, 0], [0, 0, -1], { much: on(0, 3), hold: 'flat' }); this.clap(w, t, on(4, 6)); if (!sits) for (const n of [4, 5, 6]) this.hop(w, t, at(n) - 0.3, me === 2 ? 0.03 : 0.07, 0.3); }
      if (l.line > 1) { const p = l.line === 2 ? this.world.who(0) : l.line === 3 ? this.world.who(1) : this.world.who(2); if (mine) { this.looks[w].push(['child', a]); look(who, 'open', 'laugh'); if (v || me === 4) wave(who, 1, t, a); else if (me === 2) namaste(who, a, a); if (me === 4) { this.hop(w, t, at(4) - 0.3, 0.08, 0.34); this.hop(w, t, at(7) - 0.3, 0.08, 0.34); } } else if (p) { const x = p.x - who.group.position.x, z = p.z - who.group.position.z, y = Math.atan2(x, z), g = who.group.rotation.y, side = Math.sin(y - g) >= 0 ? 1 : 0, q = side ? 1 : -1; this.looks[w].push([[p.x, p.y + 1.1, p.z + this.off], a * 0.85]); if (me !== 3 || v) palmTo(who, side, q * (who.wide + 0.17), who.torso * 0.86, 0.2, [Math.sin(y - g), 0.15, Math.max(0.25, Math.cos(y - g))], [0, 0.8, 0.5], { much: a, hold: 'give' }); } }
    }
    const end = during(t, step.lastChord - 0.1, step.lastChord + 2.7, 0.38); if (end > 0) { for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(who, i, q * (who.wide + 0.13), who.torso * 1.3, 0.1, [q * 0.35, 1, 0.1], [0, 0, 1], { much: end, hold: 'open' }); } this.looks[w].push(['child', end]); look(who, 'open', 'laugh'); if (!sits) { this.hop(w, t, step.lastChord + 0.05, me === 2 ? 0.05 : 0.11); this.hop(w, t, step.lastChord + 0.8 + 0.1 * me, me === 2 ? 0.04 : 0.08); } }
  }
  /** Once round the black sheep, one behind the other, skipping. */
  ring(w, n, t, from, to) {
    const e = during(t, from, to, 0.75); if (e <= 0) return; const who = this.both[w], g = who.group, k = clamp01((t - from) / (to - from)), a = RING.at[n] - TAU * smoothly(k), far = TAU * RING.r, x = RING.x + Math.cos(a) * RING.r, z = RING.z + Math.sin(a) * RING.r; g.position.x = mix(g.position.x, x, e); g.position.z = mix(g.position.z, z, e); { /* Always round by the same side, never back. */ const face0 = Math.atan2(Math.sin(RING.at[n]), -Math.cos(RING.at[n])), d = Math.atan2(Math.sin(face0 - g.rotation.y), Math.cos(face0 - g.rotation.y)) + TAU * smoothly(k) - (k > 0.5 ? TAU : 0); g.rotation.y += d * e; } stride(who, far * smoothly(k), far, 0, 1, 1); g.position.y += 0.045 * Math.abs(Math.sin((this.count(t) + n * 0.5) * Math.PI)) * e;
    for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(who, i, q * (who.wide + 0.18), who.torso * (0.95 + 0.1 * Math.sin(t * 6 + n)), 0.05, [q * 0.8, 0.6, 0.1], [0, 0, 1], { much: e * 0.95, hold: 'open' }); } look(who, 'open', 'laugh');
  }

  /** Evening: they go to the black sheep and put their arms round it; it goes home last, and all wave. */
  do_bye(step, t) {
    const { hug, leave } = step.at, [girl, boy] = this.both, e = during(t, hug, leave - 0.9, 0.5); this.play(t, [0, this.free(t, hug - 0.4, hug + 3) * (1 - after(t, leave + 0.4, 0.5))]); wave(boy, 0, t, during(t, 0.2, 1.3, 0.35)); wave(girl, 0, t + 0.3, during(t, -0.3, 0.9, 0.3));
    if (this.wool && e > 0) { const [x, y, z] = this.wool; palmAt(girl, 1, x + 0.14, y + 0.12, z + 0.02 + this.off, [0.5, 0.2, 1], [0.6, -0.3, 0.4], { much: e, hold: 'open' }); palmAt(girl, 0, x + 0.02, y - 0.06, z + 0.16 + this.off, [0.9, 0.1, 0.5], [0.3, -0.1, -1], { much: e, hold: 'open' }); girl.body.rotation.x += 0.1 * e; girl.head.rotation.z -= 0.2 * e; if (e > 0.4) look(girl, t % 4 < 2.4 ? 'shut' : 'open', 'laugh'); }
    this.wide(1, during(t, hug, hug + 2.4, 0.4), 0.7); const go = after(t, leave + 0.9, 0.5) * (1 - after(t, this.end - 0.4, 0.4)); wave(girl, 1, t, go); wave(boy, 1, t + 0.35, go * after(t, leave + 1.3, 0.4)); this.both.forEach((who, w) => { this.looks[w].push(['child', Math.max(1 - after(t, 1.2, 0.4), during(t, this.end - 1.9 + 0.2 * w, this.end + 1, 0.4), w ? during(t, hug + 1, hug + 3, 0.4) : 0)]); if (t < 1.4 || t > leave) look(who, 'open', 'laugh'); });
  }
  /** The little boy at the same time: his cheek at its neck, then he waves with both hands. */
  byeLittle(t) { const { hug, leave } = this.step.at, b = this.both[2], e = during(t, hug + 0.3, leave - 1.1, 0.5); if (this.world.wool() && e > 0) { for (const i of [0, 1]) palmAt(b, i, 1.03, F + 0.56 + 0.1 * i, (i ? -2.42 : -2.18) + this.off, [-0.6, 0.5, -0.4], [-1, 0, 0], { much: e, hold: 'open' }); if (e > 0.4) look(b, t % 3.7 < 2 ? 'shut' : 'open', 'laugh'); } wave(b, 1, t, Math.max(during(t, 0.05, 0.85, 0.3), after(t, leave + 0.6, 0.4))); for (let n = 0; n < 3; n += 1) this.hop(2, t, leave + 1.2 + n * 0.9, 0.06); this.looks[2].push(['child', Math.max(1 - after(t, 1.3, 0.4), after(t, this.end - 1.6, 0.4))]); }
}
