/**
 * The two children of Twinkle Twinkle: the girl and her friend, the same two as
 * in the magic words and the feelings, in their night clothes on the roof. They
 * play the song with their whole bodies: hop off their beds when the star comes,
 * take hands and bounce, twinkle with their fingers, wonder, point, shade their
 * eyes, dance in a ring; and in the end they yawn one after the other, lie down
 * head by head, and sleep.
 *
 * Everything goes by the plan: `lines` (a line of the rhyme, when its words are
 * sung) and `notes` (every sung note): knees dip on the notes, hops leave the
 * floor on the words. Between the acts they never stand like dolls (`play`).
 *
 * FLOW. A step begins with both of them exactly as the last one left them: for
 * the first second a pose is mixed, joint by joint, out of the last step going on
 * and the new one beginning (`act`).
 */
import { armTo, blink, breathe, faceTo, fingers, look as show, palmAt, palmTo, person, rest, squash, unmake, wave } from './jadu-folk.js';
import { wonder } from './jadu-face.js';
import { living } from './manghar-skin.js';
import { BED, BEDS, F } from './chhatraat-place.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const veer = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
/** A smile here is one of lips that lie on each other. */
const look = (who, eyes, mouth, brow = mouth) => { const kind = (m) => (m === 'smile' ? 'soft' : m); show(who, eyes, kind(mouth), kind(brow)); if (mouth === 'smile') { const w = who.face.want; w.up += 0.034; w.out += 0.03; w.cheek = 0.8; w.brow0 += 0.022; w.brow1 += 0.022; } };

const KID = { leg: 0.372, torso: 0.414, head: 0.228, wide: 0.138, arm: 0.33, dress: 'night', shoes: 'bare' };
const FOLK = [
  { pieces: 0.74, ...KID, hair: 'plaits', print: 'flowers', printed: 0.085, bangles: true, skin: '#c48a62', locks: '#2a1710', top: '#a9c4ea', bottom: '#a9c4ea', trim: '#d3def0', button: '#fff6e0', ribbon: '#e0402f', seed: 0.4,
    face: { lash: 1, eye: 0.21, brow: 0.026, iris: 'eyeWarm', lip: '#c9605a', cheek: 0.06, wisps: 5, softLips: true } },
  { pieces: 0.74, ...KID, hair: 'swept', print: 'dots', printed: 0.1, skin: '#a56d49', locks: '#1d100a', top: '#f0c67c', bottom: '#f0c67c', trim: '#c9843c', button: '#7a4a2c', seed: 1.9,
    face: { eye: 0.195, tall: 1.06, slant: -0.03, brow: 0.034, arch: 0.04, jaw: 0.1, noseWide: 0.088, nose: 0.1, ear: 0.23, mouth: 0.215, lip: '#a9604c', softLips: true } },
];
/** Where each stands, and sits: on the front edge of a bed. `m` is the side the head of the bed is on. */
const STAND = [{ x: -1.02, z: -2.1, yaw: 0.4 }, { x: -0.32, z: -2.14, yaw: 0.24 }], SEAT = [{ x: BEDS[0][0] + 0.26, z: BEDS[0][1] + 0.27, yaw: 0.36, m: -1 }, { x: BEDS[1][0] - 0.42, z: BEDS[1][1] + 0.27, yaw: 0.1, m: 1 }];
/** The hand that is next to the other child, and the one that is free. */
const IN = [1, 0], OUT = [0, 1];
const RING = { x: -0.67, z: -1.96, r: 0.38 }, FLOW = 1.05;
const P = new THREE.Vector3(), V = new THREE.Vector3();

/** In the lamplight of the star a wet eye would turn all white: here only its two small lights shine. */
function darkEyes(who) { for (const { geometry } of who.skinOf.meshes) { const m = geometry.getAttribute('made'); for (let i = 0; i < m.count; i += 1) if (Math.abs(m.getX(i) - 1) < 0.02 && Math.abs(m.getY(i) - 0.12) < 0.01) m.setY(i, 0.95); m.needsUpdate = true; } }

export class Kids {
  constructor(set) {
    this.set = set; this.both = FOLK.map((spec) => { const who = person(spec); living(who); darkEyes(who); set.add(who.group); who.swing.visible = false; return who; }); this.lying = [0, 0]; this.cover = [0, 0]; this.tuck = [0, 0];
    this.joints = this.both.map((w) => [w.group, w.hips, w.body, w.head, ...w.arms.flatMap((a) => [a.shoulder, a.elbow, a.hand, ...a.digits.flatMap((d) => [d.root, d.mid])])]);
    this.held = this.joints.map((l) => l.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }))); this.feet = [0, 1].map(() => [0, 1].map(() => ({ x: 0, y: 0, z: 0, tip: 0 })));
  }
  remove() { this.both.forEach(unmake); }

  /**
   * Both as they are at second `t` of step `i` of the plan. `world`: { star(i, t): where the star is, clock(i, t), won(t): how glad the game makes them }.
   */
  act(plan, i, t, world) {
    this.world = world; const last = t < FLOW ? world.origin(i) : null, k = smooth(t / FLOW);
    if (last) { this.raw(plan, last.i, last.t + t); this.joints.forEach((l, w) => { l.forEach((o, j) => { this.held[w][j].p.copy(o.position); this.held[w][j].q.copy(o.quaternion); }); this.both[w].feet.forEach((f, j) => Object.assign(this.feet[w][j], f)); }); this.was = [...this.lying, ...this.cover, ...this.tuck]; }
    this.raw(plan, i, t);
    if (last) { this.joints.forEach((l, w) => { l.forEach((o, j) => { o.position.lerpVectors(this.held[w][j].p, o.position, k); o.quaternion.copy(this.held[w][j].q.slerp(o.quaternion, k)); }); this.both[w].feet.forEach((f, j) => { for (const n of ['x', 'y', 'z', 'tip']) f[n] = mix(this.feet[w][j][n], f[n], k); }); }); }
  }

  raw(plan, i, t) {
    const step = this.step = plan.steps[i]; this.t = t; this.i = i; this.end = step.length; this.clock = this.world.clock(i, t); this.star = this.world.star(i, t); this.off = this.set.position.z; this.lying = [0, 0]; this.cover = [0, 0]; this.tuck = [0, 0]; this.seats = [1, 1];
    this.both.forEach((who, w) => { rest(who); const s = STAND[w]; who.group.position.set(s.x, F, s.z); who.group.rotation.set(0, s.yaw, 0); for (const l of who.legs) l.visible = true; who.arms.forEach((a) => { a.shoulder.visible = true; }); breathe(who, this.clock); blink(who, this.clock * (w ? 0.93 : 1) + w * 1.7, 'soft'); who.blink *= 1 - this.awake(t); });
    this[`do_${step.act}`]?.(step, t);
  }

  /** No blink while a big word is sung, nor in the second after it. */
  awake(t) { let k = 0; for (const l of this.step.lines ?? []) for (const [from] of l.words) k = Math.max(k, during(t, from - 0.35, from + 1.3, 0.2)); return k; }

  /* ---- what they can do; `w` is which child, `e` how much ---- */

  /** Looks: `list` is [target, weight], the rest goes to the star. Targets: 'other', 'child'. */
  gaze(w, list = [], head = 0.78) {
    const who = this.both[w], o = this.both[1 - w].group.position, h = who.group.position, at = [h.x, h.y + who.eyesHigh, h.z + this.off];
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
  /** On every sung note the knees give a little, and the head goes with it. */
  beat(t, much = 1) {
    let k = 0; for (const [from, , loud] of this.step.notes ?? []) if (Math.abs(t - from) < 0.4) k = Math.max(k, loud * during(t, from - 0.1, from + 0.3, 0.17));
    this.both.forEach((who) => squash(who, 0.42 * k * much)); return k;
  }
  /** Swaying side by side: both the same way. */
  sway(e) { const s = Math.sin((this.count(this.t) * Math.PI) / 2) * e; this.both.forEach((who) => { who.hips.position.x += 0.03 * s; who.body.rotation.z -= 0.075 * s; who.head.rotation.z -= 0.05 * s; }); return s; }
  /** Their inner hands in each other. */
  hold(e, swing = 0) { if (e <= 0) return; const [a, b] = this.both.map((k) => k.group.position); for (const w of [0, 1]) { const x = w ? -1 : 1; palmAt(this.both[w], IN[w], (a.x + b.x) / 2 - x * 0.004, (a.y + b.y) / 2 + 0.475 + 0.05 * Math.abs(swing), (a.z + b.z) / 2 + 0.05 + 0.07 * swing + this.off, [0, -0.55, 0.85], [x, 0, 0.1], { much: e, hold: 'soft' }); } }
  /** Face to face, both hands joined. */
  join(e, up = 0) { if (e <= 0) return; const [a, b] = this.both.map((k) => k.group.position), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; for (const w of [0, 1]) for (const i of [0, 1]) { const s = i ? 1 : -1, d = w ? -1 : 1, side = -s * d * 0.13; palmAt(this.both[w], i, (a.x + b.x) / 2 - (dz / l) * side, (a.y + b.y) / 2 + 0.6 + up, (a.z + b.z) / 2 + (dx / l) * side + this.off, [-s * 0.35, 0.15, 1], [0, w ? 1 : -1, 0], { much: e, hold: 'soft' }); } }
  /** "Twinkle": both hands up beside the face, the fingers opening and closing like the light of a star. */
  twinkle(w, t, e, high = 0) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1, open = 0.5 + 0.5 * Math.cos((this.count(t) - i * 0.12) * Math.PI * 2); palmTo(who, i, s * (who.wide + 0.11 + 0.05 * high), who.torso * (0.86 + 0.42 * high) + 0.012 * Math.sin(t * 5.5 + i * 3), 0.17, [s * 0.16, 1, 0.12], [-s * 0.12, 0, 1], { much: e, hold: 'open' }); fingers(who, i, 'grab', e * (1 - open)); who.arms[i].hand.rotation.z += 0.18 * Math.sin(t * 5.5 + i * 1.3) * e; } }
  clap(w, t, e, high = 0.72) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1, gap = 0.022 + 0.062 * (0.5 - 0.5 * Math.cos((this.count(t) + w * 0.03) * Math.PI * 2)); palmTo(who, i, s * gap, who.torso * high, who.front + 0.12, [-s * 0.1, 1, 0.35], [-s, 0, 0], { much: e, hold: 'flat' }); } }
  /** Chin on hand: the finger along the cheek, the other arm under the elbow. */
  chin(w, e) {
    if (e <= 0) return; const who = this.both[w], i = OUT[w], s = i ? 1 : -1, { R, torso: T, front } = who;
    this.byHead(w, i, s * R * 0.36, R * 0.13, R * 1.0, [-s * 0.12, 1, 0.05], [-s * 0.4, 0.25, -1], { much: e, hold: 'one' }); palmTo(who, 1 - i, s * 0.03, T * 0.5, front + 0.07, [s, 0.1, 0.1], [0, 0, -1], { much: e, hold: 'soft' });
    who.head.rotation.z -= s * 0.15 * e; who.body.rotation.z -= s * 0.03 * e; if (e > 0.3) { look(who, 'open', 'smile'); wonder(who, 1); }
  }
  /** "What are you?": shoulders and open hands go up. */
  shrug(w, e) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; const near = i === IN[w] ? 1 : 0; palmTo(who, i, s * (who.wide + 0.14 - 0.07 * near), who.torso * 0.6, 0.17 + 0.03 * near, [s * (0.75 - 0.5 * near), 0.2, 0.6], [0, 1, 0.25], { much: e, hold: 'give' }); } who.body.position.y += 0.008 * e; who.head.rotation.z += (w ? -0.1 : 0.1) * e; if (e > 0.35) look(who, 'open', 'oh'); }
  /** The arm goes long towards the star, one finger out. */
  point(w, e, i = IN[w]) {
    if (e <= 0) return; const who = this.both[w], o = who.arms[i].shoulder.position, r = who.reach * 0.97; who.body.updateWorldMatrix(true, false); P.set(this.star.x, this.star.y, this.star.z + this.off); who.body.worldToLocal(P); P.sub(o).normalize(); if (Math.abs(P.x) < 0.3) P.x = Math.sign(P.x || 1) * 0.3; P.y = Math.max(P.y, 0.72); if (!w) { P.x *= 0.5; P.y += 0.35; } P.normalize();
    armTo(who, i, o.x + P.x * r, o.y + P.y * r, o.z + P.z * r, e); fingers(who, i, 'one', e); who.arms[i].hand.quaternion.slerp(Q0.setFromEuler(E0.set(0, i ? -0.5 : 0.5, 0)), smooth(e));
  }
  /** A flat hand over the eyes: how it sparkles! */
  shade(w, e) { if (e <= 0) return; const who = this.both[w], i = OUT[w], s = i ? 1 : -1, { R } = who; this.byHead(w, i, s * R * 0.8, R * 1.12, R * 0.84, [-s * 0.8, 0.5, 0.25], [0.1 * s, -0.75, 0.6], { much: e, hold: 'flat' }); who.head.rotation.x += 0.04 * e; who.body.rotation.x -= 0.05 * e; }
  /** Open arms: joy, or a thing too great to say. */
  wide(w, e, high = 0.8) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.19), who.torso * high, 0.14, [s * 0.8, 0.55, 0.3], [-s * 0.1, 0.35, 1], { much: e, hold: 'open' }); } }
  laugh(w, much = 1) { if (much > 0.35) look(this.both[w], 'open', 'laugh'); }

  /** Between the acts, and while the game waits: hand in hand they sway, look at the star, at each other, at you, and hop when they cannot stand still. */
  play(t, e, sings = 0) {
    if (e <= 0) return; const c = this.clock, s = this.sway(e); this.hold(e * 0.999, s);
    this.both.forEach((who, w) => { const k = (c * 0.16 + w * 0.13) % 1; this.looks[w].push(['other', during(k, 0.34, 0.58, 0.085) * e], ['child', during(k, 0.66, 0.92, 0.085) * e]); if (e > 0.5 && ((k > 0.38 && k < 0.6) || k > 0.7)) look(who, 'open', 'laugh'); const each = 5.2, n = Math.floor((c + w * 2.4) / each), at = n * each - w * 2.4 + 1.1; if (e > 0.98) this.hop(w, c, at, 0.055, 0.34); });
    if (sings) this.beat(t, sings);
  }
  /** The game was won, or the star was touched: they jump and clap. */
  cheer(t) { const at = this.world.won(this.i); if (at === Infinity || t < at) return 0; const e = during(t, at, at + 3.2, 0.62); if (e > 0) this.both.forEach((who, w) => { this.hop(w, t, at + 0.18 + 0.12 * w, 0.12, 0.44); this.hop(w, t, at + 0.95 + 0.12 * w, 0.1, 0.42); this.hop(w, t, at + 1.7 + 0.12 * w, 0.08, 0.4); this.clap(w, t, e); this.laugh(w, e); this.looks[w].push(['child', during(t, at + 1.4, at + 2.7, 0.3)]); }); return e; }

  /** From the bed (0) to the floor (1): the weight goes forward, then up; and back again. */
  seat(w, up) {
    this.seats[w] = up; const who = this.both[w], g = who.group, tall = who.leg * 0.985, sit = 1 - up, lean = Math.sin(Math.PI * up), hips = mix(BED.top + 0.125, tall, smooth(up * 1.15 - 0.1)), a = SEAT[w], b = STAND[w]; if (sit <= 0) return;
    g.position.set(mix(a.x, b.x, up), F + hips - tall + 0.03 * lean, mix(a.z, b.z, up)); g.rotation.y = mix(a.yaw, b.yaw, up); who.body.rotation.x += 0.38 * lean + 0.04 * sit;
    who.feet.forEach((foot, i) => { foot.y = mix(tall - hips, tall - who.half - who.ankle + 0.01, smooth(sit * 1.1)); foot.z = sit * (who.half - 0.01) + (i ? 1 : -1) * 0.06 * Math.sin(this.clock * 2.6 + w) * sit; foot.tip = 0.3 * sit; });
    for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.085), 0.0, 0.05, [s * 0.25, -0.25, 1], [0, -1, -0.15], { much: smooth(sit), hold: 'flat' }); }
  }
  open() { this.looks = [[], []]; this.late = []; }
  /** Put a hand at a place that belongs to the face, given as the head sees it: it is done when the head has turned (`close`). */
  byHead(w, i, x, y, z, f, n, how) { this.late.push(() => { const who = this.both[w], h = who.head; P.set(x, y, z).applyQuaternion(h.quaternion).add(h.position); const p = P.toArray(), a = V.set(...f).applyQuaternion(h.quaternion).toArray(), b = V.set(...n).applyQuaternion(h.quaternion).toArray(); palmTo(who, i, ...p, a, b, how); }); }
  /** Turns of the beat since the song's first one: 1 is one beat. */
  count(t) { return (t - (this.step.first ?? 0)) / (this.step.beat ?? 0.66); }
  /** A hop that comes down ON a beat. */
  land(w, t, at, high, over = 0.4) { this.hop(w, t, at - over, high, over); }
  close(head) { for (const w of [0, 1]) this.gaze(w, this.looks[w], head); for (const f of this.late) f(); }
  yaw(w, to, e) { const g = this.both[w].group; g.rotation.y = veer(g.rotation.y, to, clamp01(e)); }

  /* ---- the acts ---- */

  /** They wave from their beds; the star peeps and comes; down they hop, take each other's hands and bounce. */
  do_hello(step, t) {
    this.open(); const { peep, comes } = step.at, up = [after(t, comes - 0.1, 0.62), after(t, comes + 0.1, 0.66)];
    this.both.forEach((who, w) => { this.seat(w, up[w]); const hi = during(t, 0.3 + 0.2 * w, peep - 0.1, 0.45); look(who, 'open', t < peep - 0.6 ? 'laugh' : 'smile'); wave(who, OUT[w], t + w * 0.35, hi); if (up[w] < 0.05) this.hop(w, t, 1.2 + 0.25 * w, 0.02, 0.3); this.looks[w].push(['child', 1 - after(t, peep + 0.12 * w, 0.4)], ['other', during(t, comes - 1.0 + 0.2 * w, comes - 0.35, 0.22)]); if (t > peep && t < comes) look(who, 'wide', 'oh'); if (t > comes) this.laugh(w); });
    const near = during(t, comes + 0.75, comes + 4.1, 0.45), first = comes + 1.25; this.yaw(0, 1.1, near * 0.85); this.yaw(1, -0.85, near * 0.85); this.join(near, 0.03 * Math.sin((t - first) * 8));
    for (let n = 0; n < 4; n += 1) for (const w of [0, 1]) this.hop(w, t, first + n * 0.62 + 0.03 * w, 0.1, 0.4); if (near > 0.4) for (const w of [0, 1]) this.looks[w].push(['other', near * (0.25 + 0.75 * during(t, first - 0.3, first + 1.5, 0.3))]);
    this.play(t, after(t, comes + 3.8, 0.7)); const bye = during(t, comes + 4.7, this.end - 0.7, 0.5); for (const w of [0, 1]) { wave(this.both[w], OUT[w], t + w * 0.3, bye); this.laugh(w, bye); this.looks[w].push(['child', bye]); } this.close();
  }

  /** One line of the song, acted: `l` the line, `big` how large. Gives how much of them it takes. */
  sing(l, t, big = 0) {
    if (l.act === 'twinkle') {
      const [one, two, star] = l.words, up = during(t, one[0] - 0.2, star[0] + 0.05, 0.4), bow = during(t, star[0] + 0.12, star[1] + 0.55, 0.42);
      this.both.forEach((who, w) => { this.twinkle(w, t, up, big); for (const at of [one[0], two[0]]) this.land(w, t, at + 0.04 * w, 0.075 + 0.04 * big, 0.38); if (up > 0.4) this.laugh(w); this.looks[w].push(['other', during(t, two[0] - 0.3, two[1] + 0.1, 0.5)]); who.body.rotation.z += (w ? -1 : 1) * 0.07 * Math.sin((t - one[0]) * 4.2) * up * (0.5 + big);
        // The star bows; so do they, looking at it.
        who.head.rotation.x += 0.16 * bow; who.body.rotation.x += 0.2 * bow; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * 0.03, who.torso * 0.78, who.front + 0.09, [-s * 0.4, 1, 0.1], [-s, 0, -0.25], { much: bow, hold: 'soft' }); } if (bow > 0.3) { who.blink = 0; look(who, 'open', 'smile'); } });
      return Math.max(up, bow);
    }
    if (l.act === 'wonder') {
      const [how, , what] = l.words, chin = during(t, how[0] - 0.1, what[0] + 0.15, 0.45), ask = during(t, what[0] - 0.05, l.words.at(-1)[1] + 0.35, 0.4);
      for (const w of [0, 1]) { this.chin(w, chin); this.shrug(w, ask); this.looks[w].push(['other', during(t, what[0] - 0.05, what[0] + (what[1] - what[0]) * 0.62, 0.3)]); this.yaw(w, w ? -0.25 : 0.75, 0.75 * during(t, what[0] - 0.1, what[1], 0.45)); } return Math.max(chin, ask);
    }
    if (l.act === 'high') {
      const [up, high] = l.words, e = during(t, up[0] + 0.05, Math.min(l.to, high[1] + 2.2), 0.5); this.point(0, e, 1); this.point(1, e, 1); const toes = during(t, high[0] - 0.4, high[1] + 1.4, 0.4);
      // One jumps up to be nearer, the other stands on the tips of the toes.
      { const b = this.step.beat; this.land(0, t, up[0] + b, 0.13, 0.46); this.land(1, t, up[0] + b, 0.11, 0.44); this.land(0, t, up[0] + b * 4, 0.1, 0.42); this.land(0, t, high[0], 0.12, 0.44); } const b = this.both[1]; b.group.position.y += 0.035 * toes; b.feet.forEach((f) => { f.tip = Math.max(f.tip, 0.55 * toes); f.y -= 0.018 * toes; }); b.body.rotation.z += 0.03 * toes * Math.sin(t * 6);
      this.both.forEach((who, w) => { look(who, 'wide', t > high[0] ? 'laugh' : 'oh'); if (e < 0.4) look(who, 'open', 'smile'); }); return e;
    }
    const [like, gem, sky] = l.words, veil = during(t, gem[0] - 0.4, sky[0] + 0.1, 0.6), oh = during(t, like[0] + 0.1, sky[1], 0.4), wide = during(t, sky[0] - 0.05, Math.min(l.to, sky[1] + 1.2), 0.4);
    this.both.forEach((who, w) => { if (oh > 0.3) look(who, w && t < gem[1] ? 'open' : 'wide', 'laugh'); this.shade(w, veil); this.wide(w, wide); this.land(w, t, sky[0] + 0.04 * w, 0.1, 0.42); if (w) who.body.rotation.x -= 0.06 * veil; this.looks[w].push([this.world.gem ?? 'child', this.world.gem ? 0.75 * oh : 0]); }); return Math.max(veil, wide, 0.6 * oh);
  }
  /** Steps 2 to 5: the line, then a clap on what comes after it, then play while the game waits. */
  line(step, t) { this.open(); this.aside(t); const l = step.lines[0], end = l.words.at(-1)[1]; this.play(t, 1, t < end ? 0.7 : 0); this.sing(l, t); const joy = during(t, end + 0.5, end + 2.7, 0.6); if (joy > 0 && step.act !== 'wonder') for (const w of [0, 1]) { this.clap(w, t, joy); this.laugh(w, joy); this.hop(w, t, end + 0.95 + 0.1 * w, 0.08); } this.cheer(t); this.close(step.act === 'high' ? 0.7 : 0.78); }
  /** Room for the cards: two happy steps to the side, and two back when it is won. */
  aside(t) { const k = this.world.room(this.i, t); if (k <= 0) return; const s = 0.3 * k, up = 0.045 * Math.abs(Math.sin(k * Math.PI * 2)); this.both.forEach((who, w) => { who.group.position.x -= s; who.group.position.y += up * (w ? 1 : 0.9); const step = Math.sin(k * Math.PI * 2); who.feet[step > 0 ? 0 : 1].y += 0.035 * Math.abs(step); who.body.rotation.z += 0.05 * Math.sin(k * Math.PI); }); }
  do_twinkle(step, t) { this.line(step, t); }
  do_wonder(step, t) { this.line(step, t); }
  do_high(step, t) { this.line(step, t); }
  do_diamond(step, t) { this.line(step, t); }

  /** The first two lines again, bigger; then the small stars answer, and they find them one by one. */
  do_again(step, t) {
    this.open(); const end = step.lines.at(-1).words.at(-1)[1]; this.play(t, 1, t < end ? 0.8 : 0); for (const l of step.lines) if (t > l.from - 0.5 && t < l.to + 0.5) this.sing(l, t, 1);
    const find = during(t, end + 0.6, end + 2.7, 0.4); if (find > 0) { const at = [[-1.95, 5.5, -5.5], [1.45, 5.05, -5.5]]; for (const w of [0, 1]) { const was = this.star; this.star = { x: at[w][0], y: at[w][1], z: at[w][2] - this.off }; this.point(w, find, OUT[w]); this.star = was; this.looks[w].push([at[w], find * 0.8]); this.laugh(w, find); this.hop(w, t, end + 1.2 + 0.4 * w, 0.09); } }
    this.cheer(t); this.close();
  }

  /**
   * The whole song. They call you, clap it in, take hands on the harp's four beats; each line has its play; on the eight beats
   * without words they dance once round in a ring; the first lines again, bigger; and on the last chord their arms fly up.
   */
  do_together(step, t) {
    this.open(); const L = step.lines, { first, beat } = step, { dance, chord } = step.at, last = this.end - 0.5; this.play(t, 1, t > first - 0.2 && t < chord ? 0.8 : 0);
    const call = during(t, 0.4, first - 1.7, 0.45), claps = during(t, first - 1.75, first - 0.25, 0.4), hands = during(t, first - 0.35, L[0].from - 0.15, 0.4);
    for (const w of [0, 1]) { this.wide(w, call, 0.72); this.clap(w, t, claps); this.laugh(w, Math.max(call, claps, hands)); this.looks[w].push(['child', Math.max(call, claps * 0.75)], ['other', hands * 0.9]); this.yaw(w, w ? -0.95 : 1.15, hands * 0.85); for (let n = 1; n < 4; n += 1) this.land(w, t, first + n * beat, 0.07, 0.36); } this.join(hands, 0.02);
    L.forEach((l, n) => { if (t > l.from - 0.5 && t < l.to + 0.6) this.sing(l, t, n ? 1 : 0.5); });
    // Hand in hand, once round, a hop on every beat, and home again. They pass before each other quickly, so that both are seen nearly all the time.
    const e = during(t, dance[0] - 0.45, dance[1] - 0.1, 0.5), k = clamp01((t - dance[0]) / (dance[1] - dance[0] - beat)) * 2, half = (x) => 0.3 * x + 0.7 * smooth((x - 0.25) / 0.5), turn = Math.PI * (k < 1 ? half(k) : 1 + half(k - 1));
    if (e > 0) { this.both.forEach((who, w) => { const a = turn + w * Math.PI, g = who.group.position, x = RING.x - Math.cos(a) * RING.r, z = RING.z + Math.sin(a) * RING.r; g.x = mix(g.x, x, e); g.z = mix(g.z, z, e); const front = smooth(Math.sin(a) * 1.3); this.yaw(w, Math.atan2(RING.x - x, RING.z - z) + (w ? 1 : 1) * 0.75 * front * (Math.sin(Math.atan2(RING.x - x, RING.z - z)) < 0 ? -1 : 1) * -1, e); this.looks[w].push(['other', e * 0.9 * (1 - front)]); this.laugh(w, e); for (let n = 1; n < 8; n += 1) this.land(w, t, dance[0] + n * beat, 0.06, 0.34); }); this.join(e, 0.02); }
    const joy = during(t, chord + beat * 2, last, 0.45), up = Math.max(during(t, chord - 0.25, chord + beat * 2.2, 0.3), during(t, last - 2.0, last, 0.4)); for (const w of [0, 1]) { this.clap(w, t, joy); this.wide(w, up, 1.12); this.laugh(w, Math.max(joy, up)); this.looks[w].push(['child', Math.max(joy, up) * 0.8]); this.land(w, t, chord + beat * 0.5, 0.13, 0.46); for (let n = 4; chord + n * beat < last - 0.4; n += 2) this.land(w, t, chord + (n + 0.03 * w) * beat, 0.08, 0.42); }
    this.close();
  }

  /** "Well done, kids! Good night, little star!": a clap, a wave; the energy goes down: back to bed, a yawn that jumps from one to the other, quilts, and sleep. */
  do_night(step, t) {
    this.open(); const { night } = step.at, sit = night + 1.5; this.play(t, 1 - after(t, sit - 0.9, 0.6));
    this.both.forEach((who, w) => {
      const praise = during(t, 0.25, night - 0.1, 0.4), bye = during(t, night - 0.05, sit - 0.1, 0.4); this.clap(w, t, praise); this.laugh(w, praise + bye); this.hop(w, t, 0.7 + 0.12 * w, 0.07); wave(who, OUT[w], t + 0.3 * w, bye); this.looks[w].push(['child', praise]);
      const down = after(t, sit + 0.15 * w, 0.95); this.seat(w, 1 - down); if (t > sit + 0.5) look(who, 'open', 'smile');
      // The yawn: a breath in, the head back, the hand before the mouth; the other one catches it.
      const y0 = sit + 1.25 + 0.95 * w, y = during(t, y0, y0 + 1.9, 0.55), go = clamp01((t - y0 - 1.75) / 1.55), tired = after(t, y0 - 0.2, 0.8); if (tired > 0.5) look(who, 'heavy', 'smile'); if (y > 0.2) look(who, y > 0.75 ? 'shut' : 'heavy', 'yawn'); who.head.rotation.x -= 0.16 * y; who.body.scale.y *= 1 + 0.03 * y;
      { const i = OUT[w], s = i ? 1 : -1, much = during(t, y0 + 0.2, y0 + 1.8, 0.45); this.byHead(w, i, s * who.R * 0.2, who.R * 0.4, who.R * 1.32, [-s * 0.7, 1, 0.1], [0, 0.05, -1], { much, hold: 'give' }); } this.looks[w].push(['other', w ? during(t, y0 - 0.9, y0 + 0.1, 0.3) : 0]);
      if (go > 0) this.lie(w, go, t, clamp01((t - y0 - 3.0) / 1.5));
    });
    this.close(1 - 0.9 * after(t, sit + 3.4, 0.8));
  }

  /**
   * She lets herself down on her side, `e` 0 (on the edge of the bed) to 1 (asleep): first she leans on her arm and her
   * shoulders go down, the hips roll after them, the legs come up last, and the head sinks into the pillow. `k`: how far the quilt is drawn up.
   */
  lie(w, e, t, k) {
    const who = this.both[w], { m } = SEAT[w], [bx, bz] = BEDS[w], g = who.group, up = who.leg * 0.985, roll = 1.6 * smooth(e * 1.12 - 0.06), hang = 1 - smooth(e * 1.5 - 0.42), lead = Math.sin(Math.PI * smooth(e)), s = smooth(e);
    const hx = mix(SEAT[w].x, bx + m * (0.42 - up * Math.sin(1.6)), s), hy = mix(BED.top + 0.125, BED.top + 0.215 + up * Math.cos(1.6), s) + 0.02 * lead, hz = mix(SEAT[w].z, bz + 0.03, s); this.lying[w] = s;
    g.position.set(hx + m * up * Math.sin(roll), F + hy - up * Math.cos(roll), hz); g.rotation.set(0, mix(SEAT[w].yaw, 0, s), m * roll); who.body.rotation.z += m * 0.42 * lead; who.head.rotation.z -= m * (0.3 * lead + 0.04 * s);
    who.feet.forEach((f) => { f.x = 0; f.y = hang * (up - who.half - who.ankle) ; f.z = hang * who.half; f.tip = 0.25 * hang; });
    const low = m > 0 ? 0 : 1, a = low ? 1 : -1, under = after(e, 0.36, 0.45); who.head.rotation.x += 0.06 * s; who.head.rotation.y += m * 0.3 * s; if (e > 0.4) look(who, k > 0.55 ? 'shut' : 'heavy', 'smile', 'soft'); who.face.want.out *= 1 - s;
    palmTo(who, low, a * (who.wide + 0.1), who.torso * 0.15, 0.1, [a * 0.6, -0.3, 0.6], [a, -0.5, 0], { much: during(e, 0.02, 0.56, 0.22), hold: 'flat' }); palmTo(who, low, a * who.R * 0.5, who.torso + 0.02 + who.R * 0.62, who.R * 1.03, [a * 0.35, 1, -0.1], [-a * 0.55, 0.1, -1], { much: under, hold: 'flat' });
    // The other hand draws the quilt up, and stays under it.
    const pull = during(k, 0.02, 1.4, 0.2), b = -a; palmTo(who, 1 - low, b * 0.03, who.torso * mix(0.05, 0.55, smooth(k)), 0.16, [-b * 0.6, -0.6, 0.1], [0, 0, -1], { much: Math.max(under * 0.8, pull), hold: 'soft' });
    who.body.scale.z *= 1 + 0.04 * Math.sin(this.clock * 2.0 + w) * s; this.cover[w] = smooth(k); this.tuck[w] = after(e, 0.45, 0.5); if (k > 0.45) for (const l of who.legs) l.visible = false; if (k > 0.8) who.arms[1 - low].shoulder.visible = false;
  }
}
const Q0 = new THREE.Quaternion(), E0 = new THREE.Euler();
