/**
 * The flock of the yard (Baa Baa Black Sheep): the black sheep, three white ones,
 * each of its own size, tint and temper, and a lamb. What each does at a second
 * of a step: the way out of the shed on planted feet, grazing, chewing, an ear that
 * flicks, a look up when somebody sings; and the black one's own play.
 * All of it is a sum of the step's own time, mixed out of the last step while a step begins (`act`).
 */
import { Herd, Sheep } from './bhedbaada-sheep.js';
import { F } from './bhedbaada-place.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
const turnTo = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** The black sheep's own place, three-quarter to the child, its head next to the children. */
export const HOME = { x: 0.8, z: -2.45, yaw: -0.62, size: 1.12 };
/** The others: where each grazes, which way it stands, its size, its tint, when it comes out, how it comes. */
const FLOCK = [
  { x: 3.85, z: -4.1, yaw: -0.95, size: 0.98, tip: '#ddcfb6', sun: '#fff6e2', out: 0.0, by: [[1.0, -4.9], [2.4, -4.1]] },
  { x: -1.25, z: -5.2, yaw: 0.62, size: 0.92, tip: '#d6c8ac', sun: '#fbf0d8', out: 0.62, by: [[-0.6, -5.9]] },
  { x: 1.35, z: -5.35, yaw: -0.5, size: 0.88, tip: '#cfbf9f', sun: '#f4e6c6', out: 1.3, by: [[0.8, -5.9]] },
  { x: 1.88, z: -2.7, yaw: -0.5, size: 0.52, tip: '#e8dfcc', sun: '#fffdf6', out: 1.8, young: 1, by: [[0.9, -5.0], [1.75, -3.9]] },
];
const DOOR = [[0.05, -8.3], [0.05, -7.2], [0.05, -6.1]];
/** The way of one sheep out of the shed to its place: it arrives the way it will stand. */
const wayOut = ({ x, z, yaw, by = [], size = 1 }) => new THREE.CatmullRomCurve3([...DOOR, ...by, [x - Math.sin(yaw) * 0.5 * size, z - Math.cos(yaw) * 0.5 * size], [x, z]].map(([a, b]) => new THREE.Vector3(a, 0, b)), false, 'centripetal');

export class Flock {
  constructor(set, scene) {
    this.herd = new Herd(scene); this.black = new Sheep(this.herd, { kind: 'black', layers: 8, size: HOME.size }); this.black.bell();
    this.others = FLOCK.map((f, i) => { const s = new Sheep(this.herd, { kind: 'white', size: f.size, layers: f.young || !i ? 3 : 2, young: f.young ?? 0, casts: Boolean(f.young || !i) }); s.own.tip.value.set(f.tip); s.own.sunny.value.set(f.sun); s.spec = f; s.way = wayOut(f); s.long = s.way.getLength(); s.seed = i * 1.7 + 0.6; return s; });
    Object.assign(this.black, { spec: HOME, way: wayOut({ ...HOME, by: [[0.55, -5.0], [1.35, -3.9]] }), seed: 0.2 }); this.black.long = this.black.way.getLength();
    this.all = [this.black, ...this.others]; for (const s of this.all) set.add(s.group);
    this.joints = this.all.map((s) => [s.group, s.inner, ...Object.values(s.bones)]); this.held = this.joints.map((l) => l.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }))); this.feet = this.all.map((s) => s.feet.map(() => ({ x: 0, y: 0, z: 0, tip: 0 }))); this.faces = this.all.map(() => ({}));
  }
  remove() { for (const s of this.all) s.remove(); this.herd.remove(); }

  act(plan, i, t, world) {
    this.world = world; this.plan = plan; const over = 1.1, last = t < over ? world.origin(i) : null, k = smooth(t / over);
    if (last) { this.raw(plan, last.i, last.t + t); this.joints.forEach((l, w) => { l.forEach((o, j) => { this.held[w][j].p.copy(o.position); this.held[w][j].q.copy(o.quaternion); }); this.all[w].feet.forEach((f, j) => Object.assign(this.feet[w][j], f)); Object.assign(this.faces[w], this.all[w].now); }); }
    this.raw(plan, i, t);
    if (last) this.joints.forEach((l, w) => { if (this.held[w][0].p.distanceTo(l[0].position) > 0.9) return; l.forEach((o, j) => { o.position.lerpVectors(this.held[w][j].p, o.position, k); o.quaternion.copy(this.held[w][j].q.slerp(o.quaternion, k)); }); const s = this.all[w]; s.feet.forEach((f, j) => { for (const n of ['x', 'y', 'z', 'tip']) f[n] = mix(this.feet[w][j][n], f[n], k); }); for (const n of Object.keys(s.now)) s.now[n] = mix(this.faces[w][n] ?? 0, s.now[n], k); });
    { const a = plan.steps[i].act, near = ['hello', 'ask'].includes(a) || (a === 'bags' && t < (plan.steps[i].yours?.en ?? 99)); this.black.lays(near ? 8 : 5, near || a === 'bye'); } for (const s of this.all) { s.settle(); s.group.updateMatrixWorld(true); s.dress(); }
  }

  raw(plan, i, t) {
    const step = plan.steps[i], clock = this.world.clock(i, t); this.i = i; this.t = t; this.off = this.black.group.parent.position.z;
    for (const s of this.all) { s.rest(clock + s.seed); s.group.visible = true; s.group.position.set(s.spec.x, F, s.spec.z); s.group.rotation.set(0, s.spec.yaw, 0); }
    this.others.forEach((s, n) => this.idle(s, n, clock, this.heard(step, t)));
    (this[`do_${step.act}`] ?? this.do_wait).call(this, step, t, clock); this.touched(t);
  }

  /** How much they listen: heads come up while the line is sung. */
  heard(step, t) { const w = step.words; return w ? during(t, w[0][1] - 0.2, w.at(-1)[2] + 1.6, 0.7) : 0; }

  /** Along its way out: `k` 0 to 1 of the time, quick at first, calm at the end. */
  come(s, t, from, over, trot = 0.7) {
    const k = clamp01((t - from) / over); if (k >= 1) return 1; const e = 1 - (1 - k) ** 1.7, gone = s.long * e, speed = k <= 0 ? 0 : (1.7 * (1 - k) ** 0.7 * s.long) / over, p = s.way.getPointAt(clamp01(e)), d = s.way.getTangentAt(clamp01(e));
    s.group.position.set(p.x, F, p.z); s.group.rotation.y = Math.atan2(d.x, d.z); s.rest(s.clock); s.walk(gone, smooth(speed / 0.5), trot * smooth((speed - 0.7) / 0.8)); return k;
  }

  /** A calm sheep: it grazes, chews, looks up, flicks an ear at a fly. */
  idle(s, n, clock, up) {
    const long = 9 + 2.3 * some(n, 1), k = ((clock / long + some(n, 2)) % 1), down = during(k, 0.05, 0.05 + 0.5 + 0.2 * some(n, 3), 0.11) * (1 - up) * (s.young ? 0.5 : 1); s.graze(down);
    if (down > 0.5) { s.bones.head.rotation.x += 0.05 * Math.sin(clock * 6.5 + n) * down; s.bones.neck2.rotation.y += 0.1 * Math.sin(clock * 0.9 + n * 2) * down; }
    const look = (1 - down) * (0.4 * Math.sin(clock * 0.42 + n * 2.1)); s.turn(mix(look, this.facing(s, [0, 1.2, 0]) * 0.8, up), 0.06 * up, 0.05 * Math.sin(clock * 0.7 + n)); this.flick(s, clock, n); s.bones.tail1.rotation.y += 0.5 * Math.sin(clock * 11) * during((clock * 0.17 + n * 0.3) % 1, 0.4, 0.52, 0.03);
  }
  flick(s, clock, n) { for (const e of [0, 1]) { const k = (clock * (0.31 + 0.05 * e) + n * 0.37 + e * 0.5) % 1, f = k < 0.12 ? Math.sin((k / 0.12) * Math.PI * 3) * (1 - k / 0.12) : 0; s.ears(e ? 0 : 0.5 * f, e ? 0.5 * f : 0); } }
  /** The turn of its neck that looks at a place of the room (radians). */
  facing(s, [x, , z]) { const g = s.group; return clamp(turnTo(Math.atan2(x - g.position.x, z - this.off - g.position.z) - g.rotation.y), -1.1, 1.1); }

  /** The black one between its acts: it looks from the children to you and back, chews, moves its ears. */
  star(clock, to = 0) {
    const s = this.black, k = (clock * 0.13) % 1, us = Math.max(to, during(k, 0.3, 0.72, 0.07)), kids = this.facing(s, [-0.5, 1.2, -2.0]), me = this.facing(s, [0, 1.26, 0.2]); s.turn(mix(kids * 0.8, me * 0.92, us), 0.05 + 0.02 * Math.sin(clock * 0.8), 0.06 * Math.sin(clock * 0.6)); s.now.gx = 0.25 * Math.sin(clock * 0.7); s.now.joy = 0.35; this.flick(s, clock, 5);
    s.bones.jaw.rotation.y += 0.05 * Math.sin(clock * 5.2) * during((clock * 0.11 + 0.4) % 1, 0.1, 0.5, 0.05); s.bones.tail1.rotation.y += 0.3 * Math.sin(clock * 9) * during((clock * 0.19) % 1, 0.2, 0.4, 0.05); return us;
  }

  /* ---- the acts ---- */
  do_wait(step, t, clock) { this.star(clock); }

  /** The door opens, out they trot one after another, the lamb hops; and last the black one, right up to us: it shakes its fleece and looks at you. */
  do_hello(step, t, clock) {
    const { door, black, home, shake } = step.at;
    this.others.forEach((s) => { const from = door + 0.35 + s.spec.out, over = 2.0 + s.long * 0.36; const k = this.come(s, t, from, over, 1); if (s.young) { if (k < 1) for (let n = 0; n < 5; n += 1) s.hop((t - from - 0.9 - n * 0.5) / 0.4, 0.2); else for (const at of [1.2, 2.0, 4.4]) s.hop((t - from - over - at) / 0.42, 0.24); } });
    const s = this.black, k = this.come(s, t, black, home - black, 0.6); if (k < 1) { s.now.joy = 0.5; s.now.gx = 0.1; s.turn(0.12 * Math.sin(t * 2), 0.08, 0); s.ears(0.15 * Math.sin(t * 9), -0.15 * Math.sin(t * 9)); return; }
    this.star(clock, during(t, shake + 0.9, this.end ?? 99, 0.4)); const w = during(t, shake, shake + 1.15, 0.22); s.shake(t, w); s.now.lids = Math.max(s.now.lids, w); s.now.joy = 0.3 + 0.5 * after(t, shake + 1.1, 0.4);
    // A little proud: the head goes high after it.
    s.turn(0, 0.1 * during(t, shake + 1.2, shake + 3.0, 0.4), 0.14 * during(t, shake + 2.6, shake + 4.4, 0.5));
  }

  /** Each "baa" of the children goes into its ears; it tilts its head; at the word "wool" it looks round at the hand; then it answers, head up. */
  do_ask(step, t, clock) {
    const s = this.black, w = step.words, call = step.call, [m0, m1] = step.again; this.star(clock, Math.max(during(t, w[4][1], call + 1.8, 0.5), after(t, m1, 0.6)));
    [w[0], w[1]].forEach(([, from, to], n) => { const k = during(t, from, to + 0.1, 0.18); s.ears(n ? 0.1 * k : 0.5 * k, n ? 0.5 * k : 0.1 * k); s.turn(0, 0.1 * k, (n ? -0.2 : 0.2) * k); s.now.wide = k; });
    const feel = during(t, w[7][1] - 0.1, w[7][2] + 0.05, 0.35); s.turn(0.06 * feel, 0.05 * feel, 0.13 * feel); s.now.joy = Math.max(s.now.joy, 0.95 * feel, 0.8 * after(t, call + 0.9, 0.4)); s.now.lids = Math.max(s.now.lids, 0.45 * feel);
    // The bleat itself: the head goes up and forward, the mouth opens and trembles, as long as the sound is.
    const up = during(t, call - 0.28, call + 1.05, 0.26), baa = during(t, call - 0.03, call + 0.8, 0.09); s.turn(0, 0.07 * up, 0); s.now.joy *= 1 - 0.7 * up; s.now.jaw = Math.max(s.now.jaw, baa * (0.5 + 0.08 * Math.sin(t * 60))); s.bones.neck3.rotation.z += 0.012 * Math.sin(t * 60) * baa; s.ears(-0.25 * up, -0.25 * up, 0.2 * up); s.now.wide = 0.45 * up; s.now.lids *= 1 - up;
    // At the meaning: one nod.
    s.turn(0, -0.2 * during(t, m0 + 2.4, m0 + 3.1, 0.3), 0); this.glad(t);
  }

  /** Up it goes with joy when the answer is right. */
  glad(t) { const R = this.world.won(this.i); if (R === Infinity) return; const s = this.black, k = during(t, R, R + 2.6, 0.35); s.now.joy = Math.max(s.now.joy, 0.95 * k); s.turn(0, 0.2 * during(t, R + 1.5, R + 3.2, 0.4), 0.12 * Math.sin((t - R) * 5) * k); s.hop((t - R - 0.15) / 0.46, 0.15); s.hop((t - R - 0.75) / 0.42, 0.1); s.ears(0.3 * k * Math.sin(t * 11), 0.3 * k * Math.sin(t * 11)); for (const o of this.others) if (o.young) { o.hop((t - R - 0.5) / 0.4, 0.22); o.hop((t - R - 1.05) / 0.4, 0.2); } }
  /** Whoever is touched in the whole song hops, and bleats without a sound. */
  touched(t) { this.all.forEach((s, i) => { const at = this.world.touched(i ? (s.young ? 'lamb' : `w${i - 1}`) : 'black'); if (at === Infinity || this.plan?.steps[this.i].act === 'bye') return; s.hop((t - at) / 0.46, s.young ? 0.26 : 0.15); const baa = during(t, at + 0.35, at + 1.5, 0.15); s.turn(0, 0.1 * baa, 0); s.now.jaw = Math.max(s.now.jaw, baa * 0.55); }); }
  /** It says yes: the head goes up, and down in a proud nod with an open mouth. */
  yes(t, w, much = 1) { const s = this.black; [[w[0], w[1]], [w[2], w[3]]].forEach(([a, b]) => { const up = during(t, a[1] - 0.22, a[2] + 0.06, 0.2), down = during(t, b[1] - 0.08, b[2] - 0.04, 0.2); s.turn(0, (0.2 * up - 0.42 * down) * much, 0); for (const q of [a, b]) s.now.jaw = Math.max(s.now.jaw, 0.55 * much * during(t, q[1] + 0.02, q[2] - 0.08, 0.11)); s.now.joy = Math.max(s.now.joy, 0.9 * Math.max(up, down)); }); }

  /** "Yes sir, yes sir": two proud nods; the comb feels good; then it is light, and skips. */
  do_bags(step, t, clock) {
    const s = this.black, w = step.words, [m0, m1] = step.again, light = w[6][2] + 0.5; this.star(clock, 0.55 + 0.3 * Math.max(during(t, -1, w[3][2] + 0.2, 0.3), during(t, light - 0.2, light + 2.4, 0.4))); this.yes(t, w); const enjoys = during(t, w[3][2] + 0.1, w[6][2] + 0.3, 0.4); s.now.lids = Math.max(s.now.lids, 0.6 * enjoys); s.now.joy = Math.max(s.now.joy, enjoys); s.turn(0.05 * enjoys, 0.12 * enjoys, 0.12 * Math.sin(t * 2.2) * enjoys);
    s.shake(t, during(t, light - 0.3, light + 0.35, 0.15) * 0.7); for (const [n, h] of [[0.4, 0.17], [0.95, 0.2], [1.5, 0.14]]) s.hop((t - light - n) / 0.46, h); s.now.joy = Math.max(s.now.joy, 0.9 * after(t, light, 0.4)); const again = [0, 0.6].map((n) => during(t, m0 + 0.2 + n, m0 + 0.75 + n, 0.22)); s.turn(0, -0.3 * Math.max(...again), 0); this.resting(t - light - 2.6); for (const o of this.others) if (o.young) for (const n of [0.6, 1.1, 1.7]) o.hop((t - light - n) / 0.4, 0.24); this.glad(t);
  }
  do_master(step, t, clock) { this.resting(99); this.star(clock, 1); const s = this.black, k = during(t, 0.6, 4.4, 0.5); s.now.gx += -0.5 * k; s.turn(0, 0.05 * k, 0.1 * Math.sin(t * 1.4) * k); this.glad(t); }
  do_dame(step, t, clock) { this.resting(99); this.star(clock, 0.75); this.glad(t); }
  /** The two at the back go in to rest when the sacks are full; the others stay for the song. */
  resting(t) { [1, 2].forEach((n) => { const o = this.others[n]; this.goHome(o, t, n === 1 ? 0 : 1.6, 2.2 + o.long * 0.8, o.group.position.clone()); }); }
  do_boy(step, t, clock) { this.resting(99); this.star(clock, 0.85); const s = this.black, k = during(t, 0, 3.2, 0.5); s.now.joy = Math.max(s.now.joy, 0.7 * k); this.glad(t); }

  /** The whole song: it answers for itself; in the music it treads on the spot, the lamb hops on every other beat, the flock sways. */
  do_whole(step, t, clock) {
    this.resting(99); const s = this.black, B = step.beat, F0 = step.first, [[a0, a1], [d0, d1]] = step.music, dance = Math.max(during(t, F0 + a0 * B, F0 + a1 * B - 0.1, 0.3), during(t, F0 + d0 * B - 0.2, F0 + d1 * B + 0.4, 0.4), during(t, step.lastChord - 0.1, step.lastChord + 2.4, 0.3)), beat = (t - F0) / B, sway = Math.sin((beat * Math.PI) / 2); this.star(clock, 0.7);
    for (const v of [0, 17 + 17]) { const w = step.words.slice(v, v + 34); this.yes(t, w.slice(8, 12)); const ask = during(t, w[0][1], w[7][2], 0.3), wool = during(t, w[7][1] - 0.1, w[7][2], 0.2); s.turn(0, 0.05 * ask, 0.12 * Math.sin((beat * Math.PI) / 2) * ask); s.now.joy = Math.max(s.now.joy, 0.6 * ask); s.shake(t, wool * 0.45); if (v) s.hop((t - w[14][1] - 0.05) / 0.44, 0.13); }
    s.now.joy = Math.max(s.now.joy, dance); s.turn(0.14 * sway * dance, 0.1 * dance, 0.16 * sway * dance); s.bones.hips.rotation.z += 0.04 * sway * dance; s.feet.forEach((f, i) => { const u = (((beat / 2 + [0, 0.5, 0.5, 0][i]) % 1) + 1) % 1, h = u < 0.36 ? Math.sin((u / 0.36) * Math.PI) : 0; f.y += 0.06 * h * dance; f.tip = Math.max(f.tip, 0.35 * h * dance); });
    this.others.forEach((o, i) => { o.turn(0.16 * sway * dance * (i % 2 ? -1 : 1), 0.1 * dance, 0.14 * sway * dance); o.bones.hips.rotation.z += 0.035 * sway * dance; if (!o.young) return; const k = after(t, 0.4, 1.5); o.group.position.x += 0.4 * k; o.group.position.z -= 0.36 * k; if (k < 1) o.hop(((t - 0.4) % 0.5) / 0.46, 0.14); if (dance > 0.5) { const q = (((beat / 2) % 1) + 1) % 1; o.hop(q / 0.62, 0.24 * dance); o.group.rotation.y += 0.35 * sway * dance; } });
    const end = during(t, step.lastChord - 0.1, step.lastChord + 2, 0.25); s.turn(0, 0.12 * end, 0); s.now.jaw = Math.max(s.now.jaw, 0.55 * during(t, step.lastChord, step.lastChord + 1.1, 0.15));
  }

  /** Evening. The flock walks home one after another; they hug the black one; it nuzzles you; then it goes, last of all, turns in the door, and says baa once more without a sound. */
  do_bye(step, t, clock) {
    const { hug, leave, home, alone } = step.at, s = this.black; this.others.forEach((o, i) => { if (o.young) { o.group.position.x += 0.4; o.group.position.z -= 0.36; } const from = [1.2, -99, -99, 2.4][i], p0 = o.group.position.clone(), over = 2.2 + o.long * 0.85; this.goHome(o, t, from, over, p0); if (o.young) for (let n = 0; n < 7; n += 1) o.hop((t - from - 1.1 - n * 0.62) / 0.4, 0.16); });
    const e = during(t, hug + 0.2, leave - 1.0, 0.6); this.star(clock, Math.max(0.72, 1 - after(t, 1.6, 0.6), during(t, hug + 2.6, 99, 0.8))); s.now.joy = Math.max(s.now.joy, 0.9 * e); s.now.lids = Math.max(s.now.lids, 0.55 * during(t, hug + 0.4, hug + 2.6, 0.5)); s.turn(0.1 * e, -0.06 * e, 0.12 * e * Math.sin(t * 0.9));
    // Touched, it stretches its neck to you, right up, and rubs its nose up and down.
    const at = Math.min(this.world.touched('black'), alone), k = during(t, at + 0.05, at + 2.9, 0.6), b = s.bones; if (k > 0) { const rub = Math.sin((t - at) * 6.5) * k; b.chest.rotation.x += 0.08 * k; b.neck1.rotation.x += 0.3 * k; b.neck2.rotation.x += 0.12 * k; b.neck3.rotation.x -= 0.14 * k; b.head.rotation.x += -0.22 * k + 0.09 * rub; b.head.rotation.z += 0.1 * Math.sin((t - at) * 3.2) * k; s.now.lids = Math.max(s.now.lids, 0.5 * k); s.now.joy = Math.max(s.now.joy, k); s.group.position.z += 0.12 * k; s.group.position.x -= 0.06 * k; s.ears(0.2 * rub, 0.2 * rub); }
    if (t > leave) { const w = this.lastWay ??= (() => { const c = new THREE.CatmullRomCurve3([[HOME.x, HOME.z], [HOME.x - 0.07, HOME.z + 0.05], [HOME.x - 0.2, HOME.z - 0.12], [HOME.x - 0.14, HOME.z - 0.55], [HOME.x + 0.02, HOME.z - 1.4], [0.7, -4.7], [0.12, -5.6], [0.05, -6.35]].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); return { c, long: c.getLength() }; })(), q = clamp01((t - leave) / (home - leave)), a = 0.1, v = 1 / (1 - a), e2 = q < a ? (v * q * q) / (2 * a) : q > 1 - a ? 1 - (v * (1 - q) ** 2) / (2 * a) : v * (q - a / 2), p = w.c.getPointAt(clamp01(e2)), d = w.c.getTangentAt(clamp01(e2)), fast = Math.min(1, q / 0.06, (1 - q) / 0.05); let yaw = Math.atan2(d.x, d.z); s.group.position.set(p.x, F, p.z);
      // In the door it turns round to us, stepping on the spot.
      const round = after(t, home - 0.1, 1.7); yaw += turnTo(0.12 - yaw) * round; s.group.rotation.y = yaw; s.rest(clock + s.seed); if (q < 1) { s.walk(w.long * e2, clamp01(fast), 0); s.now.joy = 0.6; s.turn(0.12 * Math.sin(t * 1.1), 0.05, 0); } else if (round < 1) s.feet.forEach((f, i) => { const u = (((t - home) * 1.6 + [0, 0.5, 0.5, 0][i]) % 1), h = u < 0.5 ? Math.sin(u * 2 * Math.PI) : 0; f.y += 0.06 * h; }); if (round >= 0.6) { this.star(clock, 1); const c = during(t, home + 1.9, home + 3.3, 0.25); s.turn(0, 0.12 * c, 0); s.now.jaw = Math.max(s.now.jaw, 0.55 * c); s.now.joy = 0.9; } }
  }
  /** Back the way it came: it turns on small steps, walks, and is gone in the dark of the shed. */
  goHome(s, t, from, over, p0) { const k = clamp01((t - from) / over); if (k <= 0) return; const e = k * k * (3 - 2 * k) * 0.4 + k * 0.6, u = clamp01(1 - e), p = s.way.getPointAt(u), d = s.way.getTangentAt(u), near = after(t, from, 0.9), g = s.group, old = s.spec.yaw; g.visible = k < 1; g.position.set(mix(p0.x, p.x, near), F, mix(p0.z, p.z, near)); g.rotation.y = old + turnTo(Math.atan2(-d.x, -d.z) - old) * near; s.rest(s.clock); s.walk(s.long * e, Math.min(1, (t - from) / 0.3, (1 - k) * 12), s.young ? 0.8 : 0.15); }
}
