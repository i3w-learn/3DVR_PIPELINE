/**
 * What Chanda Mama DOES: he winks from the sky, rides down on a path of light, cooks,
 * eats and gives. And with him everything his hands move: ladle, batter, puas, sugar,
 * the big plate and the small cup (`cook`, for Kitchen in angna-things.js).
 *
 * Every act is a sum of the second of its step, in the seconds of the plan (when each
 * word is sung). A step grows out of the last one: for the first FLOW seconds every
 * joint, his place and his face are mixed out of the last step going on.
 */
import { armBetween, fingers, gripOf, palmAt as layAt, palmTo as lay, wave } from './jadu-folk.js';
/** Where the turn of a wrist is cut open: at the back, where no wrist can go; so no hand ever flips over. */
export const CUT = 4.1;
const palmAt = (who, i, x, y, z, f, n, how = {}) => layAt(who, i, x, y, z, f, n, { cut: CUT, ...how }), palmTo = (who, i, x, y, z, f, n, how = {}) => lay(who, i, x, y, z, f, n, { cut: CUT, ...how });
import { place } from './terrain.js';
import { Mama } from './angna-mama.js';
import { BATTER, GHEE, PAN } from './angna-things.js';
import { FAR, TAU, after, clamp01, during, mix, quick, rock, smooth, some, three } from './angna-stuff.js';

export const FLOW = 1.3;
/** Where his seat is and how he is turned, in the acts; and how large he is. */
const AT = { yard: [0.8, 0.5, -2.3, -0.14], cook: [1.1, 0.56, -2.6, 0.18], thali: [0.74, 0.5, -2.25, -0.1], cup: [0.31, 0.52, -2.2, -0.42] }, SIZE = 1.25, SKY = 8.0;
/** Where the middle of his head is over his seat while he has no body. */
const HEAD_ONLY = 0.342;
const W = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** What goes round behind one is looked after less and less: so no head flies from one shoulder to the other. */
export const fold = (a) => (Math.abs(a) < 2 ? a : (Math.sign(a) * 2 * (Math.PI - Math.abs(a))) / (Math.PI - 2));
/** Seconds of the flight: the body comes out of the light, he leaves, he is there. */
export const flight = (step) => { const at = step.wordAt; /* he comes down on a strong beat */ return { out: at - 0.35, go: at - 0.05, land: step.first + Math.round((at + 2.55 - step.first) / step.bar) * step.bar }; };
/** Where he is on the great plate: puas, in its own measure. */
const PILE = [[0.0, 0.017, 0.085], [0.112, 0.017, 0.02], [-0.11, 0.017, 0.03], [0.07, 0.017, -0.1], [-0.068, 0.017, -0.098], [0.035, 0.046, 0.01], [-0.045, 0.048, -0.02]];
/** The pan: where the three swim. */
const SWIM = [[-0.075, 0.035], [0.07, 0.055], [0.01, -0.075]];

export class Mamaji extends Mama {
  constructor(set, path) {
    super(set); this.path = path; this.even = true; /* no hand goes half round at once (jadu-folk.js) */ this.joints = [this.turn, this.body, this.head, ...this.shins, ...this.shins.map((s) => s.userData.foot), ...this.arms.flatMap((a) => [a.shoulder, a.elbow, a.hand, ...a.digits.flatMap((d) => [d.root, d.mid])])]; this.was = this.joints.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() })); this.cook = {};
  }
  act(plan, i, t, world) {
    this.world = world; const last = t < FLOW ? world.origin(i) : null, k = smooth(t / FLOW); let had = null;
    if (last) { this.raw(plan, last.i, last.t + t); had = { mood: this.mood, rolled: this.rolled, air: this.air, far: this.far, full: this.full, cloud: this.cloud, cook: this.cook }; this.joints.forEach((o, j) => { this.was[j].p.copy(o.position); this.was[j].q.copy(o.quaternion); this.was[j].s.copy(o.scale); }); }
    this.raw(plan, i, t); if (!had) return; /* the plate is put away, not gone at once */ if (had.cook.thali && !this.cook.thali && t < 0.4) { this.cook.thali = had.cook.thali; this.cook.puas.push(...had.cook.puas.filter((p) => p.in)); const v = 1.001 - smooth(t / 0.4); this.cook.thali.multiply(M.makeScale(v, v, v)); } const at = (o) => this.was[this.joints.indexOf(o)];
    this.joints.forEach((o, j) => { o.position.lerpVectors(this.was[j].p, o.position, k); o.scale.lerpVectors(this.was[j].s, o.scale, k); if (!this.arms.some((a) => o === a.shoulder || o === a.elbow || o === a.hand)) o.quaternion.copy(this.was[j].q.slerp(o.quaternion, k)); }); for (const a of this.arms) armBetween(a, at(a.shoulder).q, at(a.elbow).q, at(a.hand).q, k);
    for (const n of ['rolled', 'air', 'far', 'full', 'cloud']) this[n] = mix(had[n], this[n], k); const a = had.mood, b = this.mood, two = (x, y) => x.map((v, q) => mix(v, y[q], k)); this.mood = { look: two(a.look, b.look), lids: a.lids.map((v, q) => mix(v, b.lids[q], quick(k))), glee: mix(a.glee, b.glee, quick(k)), wide: mix(a.wide, b.wide, k), joy: mix(a.joy, b.joy, k), brow: two(a.brow, b.brow), knit: mix(a.knit, b.knit, k), mouth: Object.fromEntries(['open', 'wide', 'up', 'round'].map((n) => [n, mix(a.mouth[n], b.mouth[n], k)])) };
  }
  raw(plan, i, t) {
    const step = this.step = plan.steps[i]; this.i = i; this.t = t; this.clock = this.world.clock(i, t); this.b = this.world.bars(i, t); this.off = this.set.position; this.rest(); this.full = 0; this.cloud = 1; this.cook = { hot: 0.3, steam: 0.4, puas: [] }; this.eyes = []; this.late = []; const c = this.clock; if (i > 2) this.left(c);
    // He breathes, and his feet swing to the song, one after the other.
    this.body.scale.multiplyScalar(1 + 0.006 * Math.sin(c * 1.9)); this.shins.forEach((g, n) => { g.rotation.x = 0.21 - 0.13 * rock(this.b, n * 0.8); g.userData.foot.rotation.x = 0.16 * rock(this.b, n * 0.8 + 0.22) - 0.05; });
    (this[`do_${step.act}`] ?? this.do_wait).call(this, step, t); this.gaze(); for (const f of this.late) f(); this.sing(step, t); this.blinks(c, t);
  }

  /** What stays in the pan when he has cooked: the ladle, and three that swim on. */
  left(c) { const [px, py, pz] = PAN; this.cook.ladle = place(px - 0.07, py + 0.125, pz + 0.04, { ry: 0.5 }); this.cook.puas = SWIM.map(([x, z], n) => ({ at: [px + x + 0.004 * Math.sin(c * 1.7 + n), py + GHEE + 0.036 + 0.004 * Math.sin(c * 2.6 + n * 2), pz + z], size: 1.22, puff: 1.2, done: 1.15, white: 0.3, tilt: 0.12, turn: n * 2 + 0.2 * Math.sin(c * 0.6), swims: 0.5 })); }

  /* ---- what he can do ---- */
  sits([x, y, z, turn], size = SIZE) { const c = this.clock; this.turn.position.set(x, y + 0.012 * Math.sin(c * 1.1), z); this.turn.rotation.set(0.008 * Math.sin(c * 0.9), turn, 0.012 * Math.sin(c * 0.8)); this.turn.scale.setScalar(size); }
  /** A palm to a place of the set. */
  to(i, [x, y, z], f, n, how = {}) { if ((how.much ?? 1) > 0) palmAt(this, i, x + this.off.x, y, z + this.off.z, f, n, how); }
  /** A place as his body sees it, in the set. */
  own(x, y, z) { this.body.updateWorldMatrix(true, false); W.set(x, y, z).applyMatrix4(this.body.matrixWorld); return [W.x - this.off.x, W.y, W.z - this.off.z]; }
  /** Something that lies in his hand, as a matrix of the set; `turn`: how it is turned in the room. */
  held(i, { off = 0, along = 0.6, rx = 0, ry = 0, rz = 0, of = [0, 0, 0] } = {}) { gripOf(this, i, W, off, along); return new THREE.Matrix4().compose(W.clone().sub(this.off), Q.setFromEuler(E.set(rx, ry, rz)).clone(), ONE).multiply(M.makeTranslation(...of)); }
  /** A direction of the room as his body sees it. */
  way(x, y, z) { this.body.updateWorldMatrix(true, false); return W.set(x, y, z).applyQuaternion(this.body.getWorldQuaternion(Q).invert()).toArray(); }
  look(target, much) { if (much > 0.002) this.eyes.push([target, clamp01(much)]); }
  /** Head and eyes go where the acts want them: the head some of the way, the eyes the rest. */
  gaze() {
    const S = this.turn.scale.x, p = this.turn.position, from = [p.x, p.y + 0.75 * S, p.z], child = [-this.off.x, 1.26, 0.22 - this.off.z], way = (g) => { const to = g === 'child' ? child : g === 'kids' ? this.world.kid(0.5) : g === 'munna' ? this.world.kid(0) : g === 'didi' ? this.world.kid(1) : g, dx = to[0] - from[0], dz = to[2] - from[2]; return [fold(wrap(Math.atan2(dx, dz) - this.turn.rotation.y - this.body.rotation.y)), Math.atan2(to[1] - from[1], Math.hypot(dx, dz))]; }; let [a, b] = way('child'); for (const [g, k] of this.eyes) { const [x, y] = way(g); a = mix(a, x, smooth(k)); b = mix(b, y, smooth(k)); }
    const c = this.clock, yaw = this.turn.rotation.y + this.body.rotation.y, cam = Math.atan2(child[0] - from[0], child[2] - from[2]), hy = Math.max(cam - 0.5 - yaw, Math.min(cam + 0.5 - yaw, Math.max(-0.6, Math.min(0.6, a * 0.72)))), hx = Math.max(-0.34, Math.min(0.3, -b * 0.62)); this.head.rotation.y += hy + 0.02 * Math.sin(c * 0.7); this.head.rotation.x += hx + 0.015 * Math.sin(c * 0.9 + 1); this.head.rotation.z += 0.03 * Math.sin(c * 1.3); const m = this.mood; m.look[0] = Math.max(-1, Math.min(1, m.look[0] + (a - hy) * 2.1)); m.look[1] = Math.max(-1, Math.min(1, m.look[1] + (b + hx) * 2.1));
  }
  /** The mouth is opened by the notes of the song. */
  sing(step, t) {
    let k = 0, n = 0; (step.notes ?? []).forEach(([from, to, much], j) => { if (t > from - 0.08 && t < to + 0.06) { const v = much * after(t, from - 0.05, 0.1) * (1 - after(t, to - 0.09, 0.12)); if (v > k) { k = v; n = j; } } }); k *= 1 - (this.shutUp ?? 0); this.shutUp = 0; if (k <= 0.03) return; const m = this.mood.mouth, round = [0.1, 0.25, 0.85, 0.2][n % 4]; m.open = Math.max(m.open, 0.78 * k); m.round = mix(m.round, round * 0.8, k); m.wide = mix(m.wide, 0.3 * (1 - round), k); this.head.rotation.z += 0.035 * k * (n % 2 ? 1 : -1);
  }
  /** Lids: slow and kind, now and then twice. */
  blinks(c, t) { const n = Math.floor(c / 3.7), at = 0.6 + 1.9 * some(n, 831), a = c - n * 3.7 - at, b = a - 0.32, one = (s) => (s > -0.07 && s < 0.12 ? (s < 0 ? smooth(1 + s / 0.07) : 1 - smooth(s / 0.12)) : 0), k = Math.max(one(a), some(n, 812) > 0.7 ? one(b) : 0); const m = this.mood, open = k * (1 - clamp01(m.wide * 2.2)); /* who is amazed does not blink */ this.shut = open; for (const q of [0, 1]) m.lids[q] = Math.max(m.lids[q], open, 0.07); }
  /** `squeeze`: how far his eyes are pressed shut by it, in bows that go up; if it is not said, for a second now and then, when he laughs aloud. */
  laughs(k, t, squeeze = during(this.clock % 3.6, 0.5, 1.9, 0.12) * quick(2.5 * k - 0.55)) { if (k <= 0) return; this.beams(squeeze); const m = this.mood; m.joy = mix(m.joy, 1, k); m.mouth.open = Math.max(m.mouth.open, k * (0.5 + 0.1 * Math.sin(t * 19))); m.mouth.up = mix(m.mouth.up, 1, k); m.mouth.wide = mix(m.mouth.wide, 0.55, k); m.brow = m.brow.map((v) => mix(v, 0.45, k)); this.body.rotation.x -= 0.05 * k; this.body.position.y += 0.006 * Math.sin(t * 19) * k; m.mouth.open = Math.max(m.mouth.open, 0.72 * squeeze); }
  /** Eyes shut for joy. Lids never stay half way: they pass there as fast as in a blink. */
  beams(k) { const m = this.mood, e = quick(k); if (e <= 0) return; m.glee = Math.max(m.glee, e); m.joy = mix(m.joy, 1, e); m.lids = m.lids.map((v) => Math.max(v, e)); }
  /** Hands on the knees. */
  knees(k = 1) { for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(this, i, s * 0.145, 0.108, 0.27, [-s * 0.28, -0.12, 1], [0, -1, -0.1], { much: k, hold: 'flat' }); } }

  /** Namaste: the palms meet before his heart, high on the dark silk, turned a little, so that a hand is seen and not its edge; and he bows. */
  joins(k, bow = k) {
    const gap = this.reach * 0.3 * (1 - smooth(clamp01((k - 0.25) / 0.7))), a = 0.62, y = this.torso * 0.78, z = this.front + this.palm * 0.34 + 0.05;
    for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(this, i, s * gap * Math.cos(a), y, z - s * gap * Math.sin(a), [-s * 0.02, 1, 0.16], [-s * Math.cos(a), 0, s * Math.sin(a)], { much: k, hold: 'flat' }); } this.head.rotation.x += 0.15 * bow; this.body.rotation.x += 0.13 * bow;
  }

  /* ---- the acts ---- */
  /** Only the moon, far off behind the neem. He opens one eye wide, and winks. */
  do_hello(step, t) {
    this.sits([FAR[0], FAR[1] - HEAD_ONLY * SKY, FAR[2], 0], SKY); this.far = 1; this.cloud = 0; this.turn.rotation.y = Math.atan2(-FAR[0], 0.22 - FAR[2]); const N = this.world.sec(step.at.name), w = N + 1.0, wink = during(t, w, w + 0.95, 0.2), m = this.mood, sees = during(t, 0.4, N + 0.3, 0.6); m.joy = 0.55 + 0.45 * during(t, w - 0.1, w + 2.4, 0.4); m.lids[1] = wink; m.brow = [0.25 + 0.5 * wink, -0.35 * wink]; m.mouth = { open: 0.16 * during(t, w + 0.2, w + 2.2, 0.4), wide: 0.35, up: 0.95, round: 0 }; this.head.rotation.z -= 0.13 * during(t, w - 0.2, w + 1.6, 0.4); this.look([-1.0, 0.9, -1.7], sees);
  }
  /** A path of light; he comes out of the sky on his cloud, sleeves flying, small and then great; and greets them. */
  do_far(step, t) {
    const F = flight(step), u = clamp01((t - F.go) / (F.land - F.go)), k = mix(u, smooth(u), 0.75), home = AT.yard, line = this.path.line, p = line.getPointAt(clamp01(k) * this.path.lands), TINY = 1.75, S = SKY * (TINY / SKY) ** after(t, F.out, 0.75) * (SIZE / TINY) ** smooth(k), body = after(t, F.out + 0.42, 0.5), M0 = step.means?.[this.world.lang], hi = F.land + 0.35, tells = M0 ? M0[0] : F.land + 2.4;
    this.far = 1 - body; this.cloud = body; const end = smooth(clamp01((k - 0.8) / 0.2)), x = mix(mix(FAR[0], p.x, smooth(k * 6)), home[0], end), z = mix(mix(FAR[2], p.z, smooth(k * 6)), home[2], end), y = mix(mix(FAR[1] - mix(HEAD_ONLY, 0.78, body) * S, p.y + 0.4 * S, smooth(k * 3.2)), home[1], end); this.sits([x, y + 0.05 * Math.sin((t - F.land) * 7) * during(t, F.land - 0.1, F.land + 0.9, 0.25), z, mix(Math.atan2(-FAR[0], 0.22 - FAR[2]), home[3], k)], S);
    const flies = during(t, F.go - 0.1, F.land + 0.05, 0.45); this.air = during(t, F.go, F.land + 0.2, 0.6); this.body.rotation.x += 0.16 * flies; this.turn.rotation.z += 0.12 * Math.sin(k * 9 + 1.2) * flies;
    this.knees(after(t, F.land, 0.4)); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(this, i, s * 0.6, 0.44 + 0.05 * Math.sin(t * 6 + i), 0.06, [s, 0.35, 0.05], [0, -0.3, 1], { much: flies, hold: 'open' }); } if (flies > 0.02) { this.mood.joy = mix(this.mood.joy, 1, flies); this.mood.wide = 0.5 * flies; this.mood.mouth.open = 0.62 * flies; this.mood.mouth.up = 1; }
    // There he is. Namaste, children! And he shows how far he has come.
    const nam = during(t, hi, hi + 1.85, 0.4), shows = during(t, Math.max(hi + 1.5, tells + (M0 ? (M0[1] - M0[0]) * 0.42 : 0.3)), M0 ? M0[1] + 0.4 : tells + 2.2, 0.45); this.joins(nam); this.look('kids', Math.max(nam, during(t, F.land - 0.2, tells + 0.3, 0.4))); this.laughs(during(t, hi + 0.7, hi + 1.9, 0.35) * 0.7, t);
    palmTo(this, 1, 0.42, 0.62, 0.12, [0.42, 0.95, -0.05], [-0.35, 0.1, 0.95], { much: shows, hold: 'one' }); this.look([1.8, 3.6, -5.5], shows * 0.62); this.body.rotation.z += 0.05 * shows;
  }
  /** Sleeves up! Batter from the ladle, puas that swell and turn gold, and sugar like snow. */
  do_cook(step, t) {
    this.sits(AT.cook); const W0 = step.lines[0].words, [a, b, c0] = W0.map(([s]) => s), M0 = step.means?.[this.world.lang], c = this.clock, m = this.mood; this.rolled = after(t, 0.1, 0.7); this.knees();
    // Two are poured, one is there already; one leaps.
    const pours = [b - 0.12, b + 0.52], leap = (M0?.[0] ?? c0 + 2.8) - 0.15, snow = [[c0 - 0.08, c0 + 1.75], ...(M0 ? [[mix(...M0, 0.5), M0[1] + 0.9]] : [])], air = clamp01((t - leap) / 0.95), up = Math.sin(Math.PI * air); let falls = 0; for (const [p, q] of snow) falls = Math.max(falls, during(t, p, q, 0.35)); const white = Math.min(1, snow.reduce((s, [p, q]) => s + 0.85 * clamp01((t - p - 0.4) / (q - p)), 0)), [px, py, pz] = PAN, level = py + GHEE + 0.024;
    SWIM.forEach(([x, z], n) => { const from = n < 2 ? pours[n] + 0.12 : -4, g = smooth((t - from) / 0.9), bob = 0.004 * Math.sin(c * 5.1 + n * 2), fly = n === 1 ? up : 0; if (t < from) return; this.cook.puas.push({ at: [px + x + 0.004 * Math.sin(c * 1.7 + n), level + bob + 0.012 * g + 0.52 * fly, pz + z + 0.004 * Math.cos(c * 1.9 + n)], size: 1.22 * mix(0.35, 1, g), puff: mix(0.3, 1.2, smooth((t - from - 0.3) / 1.2)), done: 0.1 + 1.05 * smooth((t - from - 0.5) / 2.6), white: white * (n === 1 && air >= 1 ? 1 : 1), tilt: 0.12 + 0.05 * Math.sin(c * 3 + n) + (n === 1 ? air * TAU : 0), turn: n * 2 + 0.2 * Math.sin(c * 0.6), swims: 1 - fly }); });
    this.cook.hot = 0.6 + 0.4 * during(t, pours[0], pours[1] + 3, 0.6); this.cook.steam = 0.55 + 0.45 * during(t, pours[0], c0 + 3, 0.6);
    // One hand does it all. The ladle: over the pan while it pours; it is laid down in the pan; sugar from the fingers; then the ladle tosses one up, and stirs.
    const pour = Math.max(during(t, pours[0] - 0.02, pours[0] + 0.42, 0.14), during(t, pours[1] - 0.02, pours[1] + 0.42, 0.14)), full = 1 - 0.5 * after(t, pours[0], 0.4) - 0.5 * after(t, pours[1], 0.4), dip = 1 - after(t, 0.42, 0.45), over = [px + mix(SWIM[0][0], SWIM[1][0], after(t, pours[0] + 0.42, 0.24)) - 0.01, py + 0.3, pz + 0.045], rest = after(t, pours[1] + 0.3, 0.32), held = 1 - falls, stir = (TAU * this.b) / 4, low = [px - 0.02 + 0.075 * Math.cos(stir) * held, py + 0.125 + 0.24 * during(t, leap - 0.12, leap + 0.4, 0.16), pz + 0.03 + 0.05 * Math.sin(stir) * held], pot = [BATTER[0] + 0.01, BATTER[1] + 0.17 - 0.05 * during(t, -0.4, 0.4, 0.2), BATTER[2]];
    const laid = after(t, step.length - 1.7, 0.5), off = after(t, step.length - 1.15, 0.55), L = over.map((v, q) => mix(mix(mix(v, low[q], rest), pot[q], dip), [px - 0.07, py + 0.125, pz + 0.04][q], laid)), tip = 0.55 * pour, hx = -0.33, hy = 0.168, R = [Math.cos(tip) * hx - Math.sin(tip) * hy, Math.sin(tip) * hx + Math.cos(tip) * hy], S = [px - 0.03 + 0.05 * Math.sin(c * 3.1), py + 0.47 + 0.015 * Math.sin(c * 6.2), pz + 0.03], two = (a0, b0) => a0.map((v, q) => mix(v, b0[q], falls));
    this.late.push(() => { this.to(1, two([L[0] + R[0], L[1] + R[1], L[2]], S), two([0.45, -0.25, 0.85], [0.8, -0.58, 0.2]), two([-0.42, -0.9, -0.05], [0.4, -0.85, -0.2]), { much: 1 - off, hold: falls > 0.5 ? 'sweet' : 'stick', along: mix(0.42, 0.82, falls), off: 0.008 }); if (falls > 0.02) this.arms[1].digits.forEach(({ root }, f) => { root.rotation.x += 0.16 * Math.sin(c * 15 + f * 1.4) * falls; }); });
    this.cook.ladle = place(...L, { rz: tip, ry: 0.5 * laid }); this.cook.full = clamp01(full) * (1 - dip * 0.2); if (pour > 0.03) { const y = L[1] - 0.012; this.cook.pours = [L[0] + 0.032, y, L[2], (y - level) * after(pour, 0, 0.5), 0.75 + 0.25 * pour]; } if (falls > 0.3) this.cook.sugar = { from: [S[0] + 0.02, S[1] - 0.05, S[2] + 0.02], much: falls, falls: S[1] - 0.05 - level };
    this.body.rotation.y += 0.16 + 0.08 * falls; this.body.rotation.z -= 0.1 + 0.05 * falls; this.body.rotation.x += 0.12 + 0.07 * Math.max(pour, falls) + 0.02 * Math.sin(stir); const looks = 1 - during(t, c0 + 1.9, leap - 0.3, 0.4) * 0.9 - during(t, leap + 1.5, leap + 3.0, 0.4) * 0.8; // While the cards are up he turns from the pan twice, his hand open: well, which one? And he waits.
    const Y = step.yours?.[this.world.lang] ?? step.yours?.en ?? 99, asks = during(t, Y + 0.3, Y + 4.0, 0.5) + during(t, Y + 6.4, Math.min(Y + 9.4, step.length - 1.9), 0.5); this.body.rotation.y -= 0.12 * asks; this.offers(0, [-0.36, 0.2, 0.4], asks);
    this.look([px, py + 0.1 + 0.5 * up, pz], looks * 0.8 * (1 - asks)); this.look('child', Math.max(asks, during(t, a - 0.45, a + 0.55, 0.3))); m.joy = 0.75; m.brow = [0.3, 0.3]; if (air > 0 && air < 1) { m.wide = 0.6 * up; m.mouth = { open: 0.35, wide: 0.1, up: 0.6, round: 0.7 }; m.brow = [0.9, 0.9]; } m.brow = m.brow.map((v) => mix(v, 0.7, asks)); this.laughs(during(t, leap + 0.9, leap + 2.9, 0.35), t);
  }
  /** The big shining plate on his knees. A bite; both cheeks full; the eyes fall shut, so good is it. */
  do_thali(step, t) {
    this.sits(AT.thali); this.rolled = 0.0; const W0 = step.lines[0].words, eat = W0[1][0], big = W0[2][0], M0 = step.means?.[this.world.lang], bites = [eat + 0.02, (M0 ? M0[0] : big + 2.0) + 0.1], c = this.clock, m = this.mood; const shows = during(t, big - 0.22, big + 1.25, 0.32), tilt = 0.27 + 0.24 * shows + 0.02 * Math.sin(c * 1.4), base = [0, 0.112 + 0.03 * shows, 0.46 + 0.01 * shows];
    this.turn.updateMatrix(); const plate = this.cook.thali = this.turn.matrix.clone().multiply(place(...base, { rx: tilt, ...((v) => ({ sx: v, sy: v, sz: v }))(0.94 * after(t, 0.02, 0.45) + 0.001) })); let gone = 0, full = 0;
    for (const [n, b] of bites.entries()) { full = Math.max(full, during(t, b + 0.42, b + (n ? 3.6 : 2.6), 0.35)); } full = Math.min(1, full); this.full = full; this.chew = Math.sin(t * 5.4); this.cook.glint = [...[0.2, 0.05, 0.16].map((v) => v * 0.94), during(t, big + 0.05, big + 0.95, 0.35), plate];
    const take = bites.map((b) => during(t, b - 0.62, b + 0.75, 0.3)), arm = Math.max(...take), n = take[1] > take[0] ? 1 : 0, b = bites[n], lift = after(t, b - 0.38, 0.34) * (1 - after(t, b + 0.5, 0.3)), sizes = [1, 0.62, 0], left = t < b + 0.1 ? 1 : t < b + 0.42 ? 0.7 : 0;
    PILE.forEach(([x, y, z], q) => { const first = q === 5 ? 0 : q === 6 ? 1 : -1; if (first >= 0 && t > bites[first] - 0.36) return; this.cook.puas.push({ in: plate, at: [x, y, z], size: 1.36, puff: 0.9, done: 1.0 + 0.4 * some(q, 821), white: 0.12 + 0.2 * some(q, 822), tilt: 0.1 * (some(q, 823) - 0.5) + (q > 4 ? 0.22 : 0), turn: q * 1.9 }); });
    // Both hands hold it; the right one goes up with a pua.
    const hold = (i, much) => { const s = i ? 1 : -1, P = W.set(s * 0.248, 0.014, 0.1).applyMatrix4(plate); this.to(i, [P.x, P.y, P.z], [-s * 0.4, 0.35, 0.8], [-s * 0.55, 0.8, -0.1], { much, hold: 'give', along: 0.5, off: 0.006 }); };
    this.late.push(() => { hold(0, 1); hold(1, 1); if (arm > 0) { const mouth = this.mouthAt(0.085), P = W.set(0.05, 0.075, 0.03).applyMatrix4(plate), at = [mix(P.x, mouth[0] + 0.025, lift), mix(P.y, mouth[1], lift), mix(P.z, mouth[2], lift)]; this.to(1, at, [-0.72, mix(-0.5, 0.42, lift), mix(0.35, -0.42, lift)], [-0.35, mix(-0.75, 0.15, lift), mix(-0.2, -0.85, lift)], { much: arm, hold: 'sweet', along: 0.86 }); if (left > 0 && t > b - 0.36 && t < b + 0.45) { const g = gripOf(this, 1, new THREE.Vector3(), 0.012, 0.98).sub(this.off); this.cook.puas.push({ at: [g.x - 0.015, g.y + 0.006, g.z + 0.01], size: 1.25 * left, puff: 0.95, done: 1.15, white: 0.2, tilt: mix(0.4, 1.25, lift), turn: 2 }); } } });
    const open = Math.max(...bites.map((x) => during(t, x - 0.18, x + 0.14, 0.13) + during(t, x + 0.22, x + 0.46, 0.1))), bliss = Math.max(...bites.map((x, q) => during(t, x + (q ? 0.75 : 0.55), x + (q ? 3.1 : 2.2), 0.3) * (q ? 1 : 1 - during(t, big - 0.1, big + 0.85, 0.2)))); if (full > 0.02) { m.mouth = { open: 0.13 * full * (0.5 + 0.5 * Math.sin(t * 10.8)), wide: -0.3 * full, up: 0.95, round: 0.3 * full }; this.head.rotation.x += 0.018 * full * Math.sin(t * 10.8); m.joy = 1; } if (open > 0) { m.mouth.open = Math.max(m.mouth.open, 0.85 * Math.min(1, open)); this.shutUp = 0; } else if (full > 0.5) this.shutUp = 0.85;
    this.beams(Math.min(1, bliss)); m.brow = [0.5 * bliss + 0.2, 0.5 * bliss + 0.2]; this.head.rotation.z += 0.09 * rock(this.b) * bliss; this.head.rotation.x -= 0.06 * bliss; const P = W.set(0, 0, 0).applyMatrix4(plate); this.look([P.x, P.y, P.z], during(t, 0.05, eat - 0.1, 0.3) * 0.8); this.look('kids', during(t, (M0?.[1] ?? big + 4.4) - 0.6, step.length, 0.5) * 0.8);
  }
  /** Where his mouth is, `out` before it, in the set. */
  mouthAt(out = 0) { this.head.updateWorldMatrix(true, false); const v = new THREE.Vector3(0, 0.2757 - 0.142, 0.252 + out).applyMatrix4(this.head.matrixWorld).sub(this.off); return [v.x, v.y, v.z]; }
  /** A small one in a small painted cup, for Munna; and a kind hand on his hair. */
  do_cup(step, t) {
    this.sits(AT.cup); const W0 = step.lines[0].words, to = W0[2][0], cup = W0[3][0], M0 = step.means?.[this.world.lang], m = this.mood, c = this.clock, give = after(t, cup - 0.28, 0.5), has = cup + 0.42, drop = clamp01((t - to + 0.12) / 0.34), pat = during(t, has + 1.0, has + 3.9, 0.55), back = after(t, has + 0.02, 0.45), K = this.world.gets(), away = AT.cup[0]; this.knees();
    const from = this.own(-0.16, 0.2, 0.43), way = [0, 1, 2].map((q) => mix(from[q], K[q], smooth(give)) + (q === 1 ? 0.05 * Math.sin(Math.PI * give) : 0)); this.late.push(() => { this.to(0, [way[0] + 0.045, way[1] + 0.0, way[2]], [-0.55, 0.12, 0.62], [-0.62, 0.12, -0.35], { much: 1 - back, hold: 'glass', along: 0.52, off: 0.056 }); });
    this.cook.cupIn = t < has ? 'mama' : 'munna'; if (t < has) this.cook.cup = place(way[0], way[1] - 0.05, way[2], { rz: 0.05 * Math.sin(c * 2), ...((v) => ({ sx: v, sy: v, sz: v }))(1.12 * after(t, 0.3, 0.4) + 0.001) });
    // The other hand lets a small one fall in.
    const over = this.own(-0.15, 0.36, 0.45), pinch = during(t, to - 0.75, to + 0.35, 0.3); this.late.push(() => { this.to(1, over, [-0.62, -0.35, 0.4], [-0.3, -0.85, -0.05], { much: pinch, hold: 'sweet', along: 0.85 }); }); if (t > to - 0.55 && t < has) { const inCup = [way[0], way[1] + 0.066, way[2]], g = [0, 1, 2].map((q) => mix(over[q] - (q === 1 ? 0.035 : 0), inCup[q], drop * drop)); this.cook.puas.push({ at: g, size: 0.8, puff: 1.2, done: 1.15, white: 0.25, tilt: 0.75, turn: 1 }); } else if (t >= has) this.cook.inCup = true;
    /* he floats nearer, up and over the little one */ this.turn.position.x -= 0.05 * pat; this.turn.position.y += 0.1 * pat; this.turn.position.z += 0.33 * pat; this.body.rotation.y -= 0.12 * Math.max(give * (1 - back), pat); this.body.rotation.z += 0.09 * Math.max(give * (1 - back), 0.45 * pat); this.body.rotation.x += 0.1 * Math.max(give * (1 - back), pat * 0.6); this.late.push(() => { /* over the top of the hair, down its side, and up again */ const h = this.world.skull(0), a = 0.6 - 0.4 * Math.cos((t - has - 1.0) * 2.9), R = 0.246; this.to(0, [h[0] + R * Math.sin(a), h[1] + 0.014 + R * Math.cos(a), h[2] + 0.1], this.way(-Math.cos(a), Math.sin(a), 0.12), this.way(-Math.sin(a), -Math.cos(a), -0.36), { much: pat, hold: 'flat', along: 0.5 }); });
    this.look([way[0], way[1], way[2]], during(t, 0.1, to + 0.2, 0.3) * 0.7); this.look('munna', during(t, to + 0.1, has + 4.4, 0.35)); m.joy = 0.7 + 0.3 * after(t, cup, 0.6); m.brow = [0.35, 0.35]; this.laughs(during(t, has + 0.5, has + 1.6, 0.35) * 0.6, t);
  }
  /** Between the acts, and in the steps that are not made yet: he keeps time and is glad. */
  do_wait(step, t) { this.sits(AT.yard); this.knees(); const c = this.clock, hi = during((c % 9), 5.2, 8.0, 0.5); wave(this, 1, c, hi); this.look('kids', during(c % 7, 1, 4, 0.5)); this.mood.joy = 0.75; this.body.rotation.z += 0.035 * rock(this.b); this.head.rotation.x += 0.02 * three(this.b); }
}
