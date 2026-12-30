/**
 * What Aloo, his mother and the brinjals DO, second by second.
 *
 * Every act is a sum of its own second and nothing else (a pause, Back, Next and a
 * photograph always show the same). A new act is mixed out of the last one going on
 * for about a second, so nothing jumps.
 *
 * Where somebody is, is said of the MIDDLE of the potato, in the set's metres.
 */
import { armBetween, armTo, fingers, palmTo } from './jadu-folk.js';
import { Spud } from './chauka-body.js';
import { Brinjal } from './chauka-baingan.js';
import { BASKET, JAR, POT } from './chauka-tokri.js';
import { TOP } from './chauka-place.js';
import { after, during, FLOW, launch, ring, sceneAt, singing, spring } from './chauka-song.js';
import { LONG } from './chauka-chhuo.js';
import { blend, clamp01, mix, smooth, some, TAU } from './sawan-stuff.js';
import { finished, prints } from './finish-kit.js';
import { Arms } from './chauka-baanh.js';
import { net } from './jadu-face.js';

/** Running stitches in white on the little blanket. */
prints({ chaukaTanka: (u, v) => { const row = Math.abs(((v * 3) % 1) - 0.5), dash = (u * 6 + Math.floor(v * 3) * 0.5) % 1, k = smooth((0.075 - row) / 0.04) * smooth((0.31 - Math.abs(dash - 0.5)) / 0.05); return [0.93, 0.88, 0.76, 0.85 * k]; } });

const V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4();
/** His place in the basket (between the second brinjal and the third), and how high his middle is there: hidden, looking over the rim, asleep. */
export const SLOT = [BASKET.x + 0.14, BASKET.z + 0.07], DEEP = TOP - 0.075, PEEP = TOP + 0.375, SLEEP = TOP + BASKET.bed + 0.315;
/** Where he lands in front of the basket, and how high his middle is when he sits and when he stands. */
export const FRONT = [0.53, -1.76], SITS = TOP + 0.335, STANDS = TOP + 0.452;
/** Where the kick throws him: to the left and forward, near the child, where he covers nobody. There she takes him in her arms. */
export const KICKED = [-0.8, -1.3], CUSHION = 0.13;
/** In the great song (`again`) he and she sit a little further back (two rows of text stand below there) and to the side (so that all three faces are seen whole). */
export const BACK = 0.12, ASIDE = 0.15, landing = (again) => [KICKED[0] - (again ? ASIDE : 0), KICKED[1] - (again ? BACK : 0)];
const HERS = 0.562;
/** A mouth with all its numbers, so that one can be mixed into another. */
const full = (m) => ({ open: 0, wide: 0, up: 0.5, round: 0, pout: 0, quiver: 0, skew: 0, ...m });

/** Eyes are open or they are shut: they pass through half in a moment, for lids that stay half shut look sly. */
const quick = (v) => (v < 0.22 ? v : 0.22 + 0.78 * smooth((v - 0.42) / 0.16));

/** The hug, for both of them: how far she has him in her arms, how high he is lifted, how they rock; where he is and where she is. */
export function cuddle(step, t, again) {
  const w = step.lines[0].words, kiss = w[2][0], laugh = w[4][0], h = after(t, kiss - 0.5, 0.5), lift = after(t, kiss + 0.42, 0.62), rock = Math.sin(((t - laugh) / (step.beat ?? 0.44)) * Math.PI / 2) * after(t, laugh, 0.8), [X, Z] = landing(again);
  return { kiss, laugh, h, lift, rock, him: [X + 0.05 * lift + 0.012 * rock, mix(SITS, TOP + 0.545, lift) + 0.01 * Math.abs(rock), Z], her: [X + mix(0.7, 0.59, h), TOP + HERS, Z - 0.1] };
}
/**
 * The kick, for everybody: in its sleep the brinjal at his right grumbles, leans away
 * (`wind`), and on the word "laat" it throws its whole belly into him (`hit`); a moment
 * both are pressed flat; then he flies (`fly`), and is down (`land`) before "ro".
 */
export function blow(step) { const w = step.lines[0].words, laat = w[2][0]; return { wind: laat - 0.36, swing: laat - 0.03, hit: laat + 0.07, fly: laat + 0.14, land: w[4][0] - 0.06 }; }
/** How flat the two are pressed while they touch: 0 to 1. */
const pressed = (B, t) => smooth((t - B.hit + 0.05) / 0.05) * (1 - smooth((t - B.fly) / 0.14));
/** The basket after it, rocking to a standstill: [aside, turned, how high its foot is lifted]. */
export function rocking(step, t) { const B = blow(step), r = 0.062 * Math.exp(-Math.max(0, t - B.hit) * 2.3) * Math.sin((t - B.hit) * 10.5) * (t > B.hit ? 1 : 0) - 0.012 * during(t, B.wind, B.hit, 0.2); return [-0.35 * r, r, 0.42 * Math.abs(r)]; }

/** The dance, for both: he and she, [x, z, yaw] each, and where their hands meet. They swing side by side; in the long music first he turns once round himself, then she: nobody ever passes before a face. */
export function reel(step, t) {
  const L = step.lines, from = L[3].to + 0.9, turns = [0, 2.15].map((q) => clamp01((t - from - q) / 1.5)), round = during(t, from - 0.35, from + 4.3, 0.4), [X, Z] = [0.34, -1.5], both = (0.5 * Math.PI * (t - step.first)) / step.beat, sway = Math.sin(both);
  const [a, b] = turns.map((q) => Math.sin(Math.PI * q)), him = [X - 0.35 - 0.05 * a - 0.02 * b, Z + 0.07 * a], her = [X + 0.37 + 0.02 * a + 0.05 * b, Z + 0.05 * b];
  /** Hand in hand, `n` 0 for him, 1 for her: always the two hands that are side by side; while one of them turns they are free. */
  const much = 1 - smooth(Math.max(a, b) / 0.3), left = true;
  const hands = (who, n) => { const i = left === (n === 0) ? 1 : 0, up = 0.33 + 0.05 * sway * (1 - round) + 0.12 * round + 0.2 * after(t, step.chord - 0.05, 0.3), p = who.mine(him[0] * 0.55 + her[0] * 0.45, TOP + up, Math.max(him[1], her[1]) * 0.7 + Math.min(him[1], her[1]) * 0.3 + 0.22), q = (left ? 1 : -1) * (n ? -1 : 1); W.set(0.8 * q, 0.1, 0.6).transformDirection(who.set.matrixWorld).transformDirection(M); palmTo(who, i, p.x, p.y, p.z, [W.x, W.y, W.z], n ? [0, 1, 0.15] : [0, -1, 0.15], { much, hold: 'give' }); };
  return { hands, round, sway, bounce: Math.abs(Math.sin(both)), both, him: [...him, 0.1 * sway * (1 - round) + 0.12 * round + TAU * smooth(turns[0])], her: [...her, -0.2 + 0.08 * sway * (1 - round) + TAU * smooth(turns[1])] };
}

class Player extends Spud {
  constructor(set, kind) { super(set, kind); this.joints = [this.turn, this.hips, this.body, ...this.arms.flatMap((a) => [a.shoulder, a.elbow, a.hand, ...a.digits.flatMap((d) => [d.root, d.mid])])]; this.held = this.joints.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() })); this.steps = [0, 1].map(() => ({ x: 0, y: 0, z: 0, tip: 0 })); this.was = new THREE.Vector3(); this.wasQ = new THREE.Quaternion(); }

  /** At second `t` of step `i`: the pose now, and out of a moment ago how the loose things swing. */
  act(plan, i, t, world) {
    this.world = world; this.pose(plan, i, Math.max(0, t - 0.085)); this.was.copy(this.turn.position); this.wasQ.copy(this.turn.quaternion); this.pose(plan, i, t); this.mood.lids = this.mood.lids.map(quick); if (this.mood.happy > 0) this.mood.happy = Math.max(this.mood.happy, smooth((Math.min(...this.mood.lids) - 0.3) / 0.3) * smooth(this.mood.happy / 0.3));
    this.at = this.turn.position.toArray();
    // The way he has gone in his own directions, and how he has turned.
    V.copy(this.turn.position).sub(this.was).applyQuaternion(this.held[0].q.copy(this.turn.quaternion).invert()); W.set(0, 1, 0).applyQuaternion(this.wasQ).applyQuaternion(this.held[0].q); const hold = (v) => Math.max(-0.75, Math.min(0.75, v * 2.6)); this.flow = { x: hold(V.x - W.x * 0.35), y: hold(V.y), z: hold(V.z - W.z * 0.35) };
  }
  pose(plan, i, t) {
    const { now, last, k } = sceneAt(plan, i, t, this.world.origin), { joints, held, arms } = this; let was = null; this.i = i;
    if (last) { this.raw(last, this.world.clock(i, t)); was = { mood: this.mood, own: this.own, leaf: this.leaf, blush: this.blush }; joints.forEach((o, j) => { held[j].p.copy(o.position); held[j].q.copy(o.quaternion); held[j].s.copy(o.scale); }); this.feet.forEach((f, j) => Object.assign(this.steps[j], f)); }
    this.came = last ? held[0].p : null; this.itself = false; this.raw(now, this.world.clock(i, t)); if (!last) return; const mine = (o) => arms.some((a) => o === a.shoulder || o === a.elbow || o === a.hand), jump = now.act !== last.act || this.leaps(now, last) ? this.leaps(now, last) : null, to = jump ? this.turn.position.clone() : null;
    arms.forEach((a) => armBetween(a, ...[a.shoulder, a.elbow, a.hand].map((o) => held[joints.indexOf(o)].q), k)); joints.forEach((o, j) => { if (j || !this.itself) o.position.lerpVectors(held[j].p, o.position, k); o.scale.lerpVectors(held[j].s, o.scale, k); if (!mine(o)) o.quaternion.copy(held[j].q.slerp(o.quaternion, k)); }); this.feet.forEach((f, j) => { for (const n of ['x', 'y', 'z', 'tip']) f[n] = mix(this.steps[j][n], f[n], k); }); this.mood = blend(was.mood, this.mood, k); this.own = blend(was.own, this.own, k); this.leaf = blend(was.leaf, this.leaf, k); this.blush = mix(was.blush, this.blush, k);
    // In the great song he goes from place to place in a hop, not through things.
    // Into the basket: first over the rim, then down; out of it: first up, then away. So nothing of him goes through the wicker.
    if (jump) { const into = ['where', 'sleep', 'bye'].includes(now.act), q = into ? 1 - (1 - Math.min(1, 1.4 * k)) ** 1.6 : Math.max(0, 1.4 * k - 0.4) ** 1.6; for (const n of ['x', 'z']) this.turn.position[n] = mix(held[0].p[n], to[n], q); this.turn.position.y += jump * 4 * k * (1 - k); }
  }
  /** How high he hops when he goes from one act to the next (0: he does not). */
  leaps() { return 0; }
  raw(part, clock) {
    const { step, t, act } = part; this.part = part; this.clock = clock; this.rest(); this.own = { cloth: 0, bubble: 0, tears: 0, wipe: 0, hold: 0, turned: 0 }; this.late = []; this.mute = 0; (this[`do_${act}`] ?? this.do_dance).call(this, step, t, part); this.answers(part);
    // Alive also when he only stands there: a breath, and blinks of his own.
    this.body.scale.y *= 1 + 0.006 * Math.sin(clock * 1.9 + this.seed); const n = Math.floor(clock / 3.1 + this.seed), at = clock - (n - this.seed) * 3.1 - 0.5 - 1.8 * some(n, this.seed), shut = smooth(1.5 * Math.max(0, 1 - Math.abs(at) / 0.1)); this.mood.lids = this.mood.lids.map((v) => Math.max(v, shut)); for (const f of this.late) f(); this.sing(step, t); this.mood.mouth = full(this.mood.mouth);
  }
  /** What he does when he is touched is laid over what he is doing. */
  answers() {}
  sing(step, t) { if (this.mute >= 1 || !step.notes) return; const s = singing(step.notes, t), k = s.on * (1 - this.mute), m = this.mood.mouth; this.mood.mouth = { ...m, open: mix(m.open, Math.max(m.open * 0.3, s.open * 0.92), k), wide: mix(m.wide, s.wide * 0.8, k), up: mix(m.up, Math.max(0.25, m.up * 0.7), k), round: mix(m.round ?? 0, s.round, k) }; }

  /** His middle there. `sit`: 0 to 1 with his legs out in front; `air`: 0 to 1 in a leap. */
  spot(x, y, z, { yaw = 0, roll = 0, pitch = 0, sit = 0, air = 0 } = {}) {
    this.turn.position.set(x, y, z); this.turn.rotation.set(pitch, yaw, roll, 'YXZ'); this.at = [x, y, z]; const up = this.leg * 0.98; this.feet.forEach((f, i) => { const s = i ? 1 : -1, l = { x: s * 0.045, y: up - this.ankle - 0.052, z: this.half * 1.9, tip: -0.95 }; f.y += 0.07 * air * (i ? 1 : 0.75); f.z += (i ? 0.05 : -0.03) * air; f.tip += 0.45 * air; for (const n of ['x', 'y', 'z', 'tip']) f[n] = mix(f[n], l[n], sit); });
  }
  /** A walk that is a waddle: `gone` metres, `far` in all. */
  waddle(gone, far, much = 1) { const steps = Math.max(1, Math.round(far / 0.17)), a = (gone / Math.max(0.01, far)) * steps * Math.PI, k = much * smooth(Math.min(gone, far - gone) / 0.05); this.turn.rotation.z += 0.085 * k * Math.sin(a); this.turn.position.y += 0.018 * k * Math.abs(Math.sin(a)); this.feet[0].y += 0.045 * k * Math.max(0, Math.sin(a)); this.feet[1].y += 0.045 * k * Math.max(0, -Math.sin(a)); }
  /** A way with stops [second, x, z, yaw]: between them she goes, else she stands. */
  way(t, stops, y) { let i = 0; while (i < stops.length - 1 && t >= stops[i + 1][0]) i += 1; const a = stops[i], b = stops[i + 1] ?? a, long = b[0] - a[0], k = long > 0 ? smooth((t - a[0]) / long) : 0, far = Math.hypot(b[1] - a[1], b[2] - a[2]); this.spot(mix(a[1], b[1], k), y, mix(a[2], b[2], k), { yaw: mix(a[3], b[3], k) }); if (far > 0.06) this.waddle(far * k, far); }

  /** A place of the set as his own body has it. */
  mine(x, y, z) { this.turn.updateWorldMatrix(true, true); this.set.updateWorldMatrix(true, false); return new THREE.Vector3(x, y, z).applyMatrix4(this.set.matrixWorld).applyMatrix4(M.copy(this.body.matrixWorld).invert()); }
  /** Eyes on a place of the set. The eyes go all the way, the body only when it is told. */
  gaze(x, y, z, much = 1) { this.late.push(() => { const p = this.mine(x, y, z), e = this.shape.face.eye, dx = p.x, dy = p.y - this.middle - e.y, dz = Math.max(0.05, p.z - this.shape.b * 0.6), l = this.mood.look; this.mood.look = [mix(l[0], Math.max(-1, Math.min(1, Math.atan2(dx, dz) / 0.62)), much), mix(l[1], Math.max(-0.9, Math.min(0.9, Math.atan2(dy, Math.hypot(dx, dz)) / 0.5)), much)]; }); }
  /** At the child. */
  atChild(much = 1) { const w = this.world.eye; this.gaze(w[0], w[1], w[2], much); }

  /* ---- arms ---- */
  /** A wave: from the elbow, the hand a little late. */
  hail(i, t, much) { if (much <= 0) return; const s = this.arms[i].s, b = Math.sin(t * 8.2), late = Math.sin(t * 8.2 - 0.8), R = this.shape.b; palmTo(this, i, s * (R + 0.125 + 0.028 * b), this.middle + 0.06, 0.1, [s * (0.14 + 0.4 * late), 1, 0.1], [-s * 0.06, 0, 1], { much, hold: 'open' }); this.turn.rotation.z -= s * 0.045 * smooth(much) * (1 + 0.4 * b); }
  /** A small wave from under a blanket: the hand in front, between two faces and before neither. */
  wink(t, much) { if (much <= 0) return; const b = Math.sin(t * 8.2), late = Math.sin(t * 8.2 - 0.8); palmTo(this, 0, -0.225 - 0.02 * b, this.middle - 0.035, 0.37, [-(0.1 + 0.36 * late), 1, 0.12], [0.06, 0, 1], { much, hold: 'open' }); }
  /** Out to both sides like a small bird's; `up` 0 to 1. */
  wings(up, much, each = [1, 1]) { for (const i of [0, 1]) { const s = this.arms[i].s, a = mix(-0.7, 0.95, up), o = this.arms[i].shoulder.position, r = this.reach * 0.88; armTo(this, i, s * Math.abs(o.x) + s * r * Math.cos(a), o.y + r * Math.sin(a), o.z + 0.05, much * each[i]); fingers(this, i, 'open', much * each[i]); } }
  /** Both hands up beside the head, elbows soft, turning on the beat (`a`): the dance. `up`: both high, on the last chord. */
  sways(a, up) { const R = this.shape.b, long = this.reach; for (const i of [0, 1]) { const s = this.arms[i].s, b = Math.sin(a * 2 + i * 1.2), o = this.arms[i].shoulder.position; palmTo(this, i, o.x + s * long * (0.42 + 0.06 * b), o.y + long * (0.34 + 0.1 * b + 0.28 * up), o.z + 0.35 * R, [s * (0.25 + 0.35 * b), 1, 0.15], [-s * 0.25, 0, 1], { much: 1, hold: 'open' }); } }
  /** Both hands on the belly. */
  belly(much, shake = 0) { for (const i of [0, 1]) { const s = this.arms[i].s; palmTo(this, i, s * 0.105, this.middle - 0.168 + shake, this.shape.b * 0.93, [-s * 0.86, -0.1, 0.42], [-s * 0.1, 0.05, -1], { much, hold: 'soft' }); } }
  /** One hand at rest: on the hip, or on the tummy when `in0` is 1. */
  idle(i, much, in0 = 0) { if (much <= 0) return; const s = this.arms[i].s, b = this.shape.b; palmTo(this, i, s * mix(b * 0.9, 0.12, in0), this.middle - 0.165, b * mix(0.52, 0.93, in0), [-s * mix(0.35, 0.86, in0), -0.35, mix(0.75, 0.42, in0)], [-s * mix(0.85, 0.1, in0), 0.05, mix(-0.5, -1, in0)], { much, hold: 'soft' }); }
  /** Palms open to the sky at both sides: where? */
  asks(much) { for (const i of [0, 1]) { const s = this.arms[i].s, o = this.arms[i].shoulder.position; palmTo(this, i, o.x + s * this.reach * 0.6, o.y + 0.035, o.z + this.reach * 0.52, [s * 0.8, 0.12, 0.55], [-s * 0.12, 0.92, 0.36], { much, hold: 'open' }); } }
}

/* ================================================================== Aloo */

export class Aloo extends Player {
  constructor(set) {
    super(set, 'aloo'); const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.04, transparent: true, opacity: 0.28, depthWrite: false }); m.envMapIntensity = 1.6; this.bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), m); this.bubble.userData = { castShadow: false, receiveShadow: false }; this.bubble.renderOrder = 5; this.spud.add(this.bubble); this.bubble.visible = false;
    m.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', `float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.4); outgoingLight += vec3(0.75, 0.86, 1.0) * rim * 0.55; diffuseColor.a = clamp(0.05 + 0.5 * rim + 0.75 * smoothstep(1.0, 2.2, outgoingLight.g), 0.0, 1.0);\n#include <opaque_fragment>`); };
    // The little yellow blanket: over his tummy, its upper edge turned back.
    const { shape } = this, sheet = net(10, 30, (i, j) => { const f = mix(-1.75, 1.75, j / 30), k = i / 10, edge = -0.115 - 0.05 * Math.cos(f * 1.4) ** 2 * 0.4 - 0.05 * Math.abs(f) / 1.75, y = mix(edge, -shape.a * 0.93, k), roll = 0.014 * Math.exp(-(((k - 0.07) / 0.06) ** 2)), fold = 0.006 * Math.sin(f * 9 + 3 * k + Math.sin(k * 5)) * smooth(k / 0.25); const p = shape.on(f, y, 0.034 + roll + fold + 0.035 * k + 0.062 * Math.exp(-(((f - 0.66) / 0.42) ** 2) - (((k - 0.5) / 0.5) ** 2))); return [p.x, p.y, p.z]; }, { spread: [0.8, 0.3] });
    this.quilt = finished([{ geometry: sheet, color: '#e0a030', kind: 'cloth', shade: [0.82, 1.06], print: { of: 'chaukaTanka', w: 0.09, h: 0.09 } }], { casts: false }); this.quilt.material.side = THREE.DoubleSide; this.spud.add(this.quilt); this.quilt.visible = false;
  }
  /** Only for the picture on a card (tools/build/chauka-cards.js): the roti in both hands, before his open mouth. */
  eats(near) { const y = this.middle - 0.155, z = this.shape.b + 0.045; for (const i of [0, 1]) { const q = this.arms[i].s; palmTo(this, i, q * 0.1, y - 0.045, z - 0.005, [-q * 0.35, 0.75, 0.3], [-q * 0.85, 0.1, -0.2], { much: 1, hold: 'give' }); } this.body.updateWorldMatrix(true, false); V.set(0, y - 0.02, z + 0.02).applyMatrix4(this.body.matrixWorld).applyMatrix4(M.copy(this.set.matrixWorld).invert()); near.lay(V.x, V.y, V.z, 1, 0.4); }
  leaps(now, last) { if (now.act === last.act) return 0; const inside = (p) => ['where', 'sleep', 'bye'].includes(p.act); return inside(now) !== inside(last) && !(now.act === 'kick') && !(now.act === 'where' && now.t < 1.2 && !now.again) ? 0.5 : 0; }

  /** A leap from [x, y, z] to [x, y, z], `high` over the straight way; `k` 0 to 1. */
  leap(a, b, k, high) { const q = clamp01(k); return [mix(a[0], b[0], q), mix(a[1], b[1], q) + 4 * high * q * (1 - q), mix(a[2], b[2], q)]; }
  /** A landing: pressed down at once, back with a swing. */
  thump(t, at, much = 0.17) { if (t < at - 0.02) return; const s = t - at; this.press(-much * Math.exp(-s * 6.5) * Math.cos(s * 17) * smooth((s + 0.02) / 0.05)); this.leaf.x += ring(t, at, 0.9, 15, 3.2); this.leaf.z += ring(t, at + 0.03, 0.35, 11, 3); }
  laughs(t, k) {
    const h = Math.abs(Math.sin(t * 9.2)), m = this.mood; m.joy = mix(m.joy, 1, k); m.happy = mix(m.happy, 1, clamp01(k * 1.6)); m.lids = m.lids.map((v) => mix(v, 1, k)); m.knit = mix(m.knit, 0, k); m.damp *= 1 - 0.6 * k; m.brow = m.brow.map((v) => mix(v, 0.5 + 0.12 * h, k)); m.mouth = blend(full(m.mouth), full({ open: 0.68 + 0.24 * h, wide: 0.75, up: 1 }), k); this.turn.rotation.x -= k * (0.09 + 0.05 * Math.sin(t * 4.6)); this.turn.rotation.z += k * 0.05 * Math.sin(t * 3.1); this.turn.position.y += 0.008 * k * h; this.body.scale.y *= 1 + 0.018 * k * Math.sin(t * 18.4); this.leaf.z += 0.18 * k * Math.sin(t * 9.2); this.belly(k, 0.006 * Math.sin(t * 18.4));
  }

  answers(part) {
    const T = this.world.touch, m = this.mood, won = this.world.won(part), a = T.of('aloo', part) ?? (won >= 0 && won < LONG * 1.5 ? { s: won / 1.5, n: this.state === 'cry' || this.state === 'asleep' ? 0 : 1, won } : null), q = T.of('sprout', part), fast = (s) => during(s, 0, LONG, 0.2);
    if (q) {
      // The sprout: it springs, and he looks up at it; the second time it twirls.
      const e = fast(q.s); this.leaf.droop *= 1 - e; if (q.n) { this.leaf.x += 0.75 * e * Math.sin(q.s * 11); this.leaf.z += 0.75 * e * Math.cos(q.s * 11); this.leaf.up *= 1 + 0.22 * e; } else { this.leaf.x += ring(q.s, 0, 1.25, 17, 2.6); this.leaf.z += ring(q.s, 0.04, 0.5, 13, 2.6); this.leaf.up *= 1 + 0.2 * Math.exp(-q.s * 3) * e; }
      if (this.state !== 'asleep' && this.state !== 'hidden') { this.late.push(() => { m.look = [mix(m.look[0], q.n ? 0.5 * Math.cos(q.s * 11) : 0.1, e), mix(m.look[1], 0.95, e)]; }); m.wide = Math.max(m.wide, 0.7 * e); m.brow = m.brow.map((v) => mix(v, 0.75, e)); m.lids = m.lids.map((v) => mix(v, 0, e)); m.knit = mix(m.knit, -0.1, e); m.mouth = blend(m.mouth, { open: 0.24, wide: 0.1, up: 0.7, round: 0.6 }, e); }
    }
    if (!a) return; const e = fast(a.s), s = a.s;
    if (this.state === 'asleep') { this.leaf.x += ring(s, 0, 0.6, 12, 2.6); m.joy = mix(m.joy, 0.85, e); m.mouth = blend(m.mouth, { open: 0.06, wide: 0.6, up: 1, round: 0 }, e); this.own.bubble *= 1 - e; if (a.n) { m.lids = [mix(1, 0.12, e), 1]; m.happy = 0.8 * e; m.brow = [mix(m.brow[0], 0.5, e), m.brow[1]]; this.atChild(e); } else { this.turn.rotation.z += 0.075 * e * Math.sin(s * 11); this.turn.rotation.y += 0.09 * e * Math.sin(s * 7); } return; }
    if (this.state === 'hidden') { const up = spring(s / 0.4) * (1 - after(s, LONG - 0.4, 0.34)); this.turn.position.y += (PEEP - DEEP - 0.05) * up * (1 - (this.part.act === 'where' ? this.peek ?? 0 : 0)); this.at[1] = this.turn.position.y; m.lids = a.n ? [after(s, 0.7, 0.12) * (1 - after(s, 1.0, 0.12)), 0] : [0, 0]; m.wide = 0.8 * up; m.joy = 0.8; m.brow = [0.6 * up, 0.6 * up]; m.mouth = { open: 0.1, wide: 0.7, up: 1, round: 0 }; this.leaf.x += ring(s, 0.05, 0.8, 13, 3); this.atChild(up); return; }
    // The right card says that he is sad, so sad he stays: he looks at the child with wet eyes and nods.
    if (this.state === 'cry' && a.won !== undefined) { m.wide = mix(m.wide, 0.55, e); m.knit = mix(m.knit, -1, e); m.damp = mix(m.damp, 1, e); m.brow = m.brow.map((v) => mix(v, 0.5, e)); m.lids = m.lids.map((v) => mix(v, 0.05, e)); m.mouth = blend(full(m.mouth), full({ open: 0.04, up: -0.85, pout: 1, quiver: 0.6 * Math.sin(s * 40) }), e); this.own.tears = Math.max(this.own.tears, 0.9 * e); this.turn.rotation.x += 0.1 * e * Math.max(0, Math.sin(s * 8)); this.atChild(e); return; }
    if (this.state === 'cry') { this.own.tears *= 1 - 0.85 * e; m.wide *= 1 - 0.5 * e; m.knit = mix(m.knit, -0.6, e); m.mouth = blend(full(m.mouth), full({ open: 0.03, wide: 0.35, up: a.n ? 0.8 : 0.5, pout: 0.2 * (1 - e) }), e); m.joy = 0.4 * e; this.leaf.droop *= 1 - 0.75 * e; this.leaf.x += ring(s, 0, 0.4, 11, 3); this.turn.rotation.z += (a.n ? -0.1 : 0.1) * e; this.atChild(e); if (a.n) this.hail(1, s, e * 0.9); return; }
    if (this.state === 'hug') { this.laughs(s + 1, e); this.leaf.z += 0.3 * e * Math.sin(s * 14); this.turn.position.y += a.n ? 0.05 * Math.sin(Math.PI * clamp01(s / 0.5)) * e : 0; return; }
    if (this.state === 'dance') { this.laughs(s + 1, e); const h = Math.sin(Math.PI * clamp01(s / 0.6)); this.turn.position.y += (a.n ? 0.14 : 0.07) * h; this.leaf.x += ring(s, 0.1, 1.1, 15, 2.8); return; }
    // Good night: he waves back, even out of his sleep; the second time he has to giggle.
    if (this.state === 'cosy') { m.lids = m.lids.map((v, i) => mix(v, a.n || i === 0 ? 0.05 : Math.min(v, 0.6), e)); m.joy = mix(m.joy, 0.9, e); m.brow = [0.6 * e, 0.4 * e]; m.mouth = blend(full(m.mouth), full({ open: 0.1, wide: 0.6, up: 1 }), e); this.leaf.x += ring(s, 0, 0.8, 12, 2.8); this.leaf.droop *= 1 - 0.7 * e; if (a.n) this.laughs(s + 1, e * 0.9); this.late.push(() => this.wink(s, e)); this.atChild(e); return; } if (this.state !== 'free') return;
    // Tickled: he giggles and holds his tummy. The second time he hops up and throws out his arms.
    if (!a.n) { this.late.unshift(() => this.belly(e, 0.006 * Math.sin(s * 19))); this.laughs(s + 1, e); } else { const k = clamp01((s - 0.12) / 0.55), h = Math.sin(Math.PI * k); this.turn.position.y += 0.2 * h; this.press(-0.1 * during(s, 0, 0.2, 0.09) - 0.12 * during(s, 0.64, 0.94, 0.12) + 0.07 * h); this.late.unshift(() => this.wings(0.6 + 0.4 * Math.sin(s * 14), e)); this.turn.rotation.y += TAU * smooth(k); m.joy = mix(m.joy, 1, e); m.brow = [0.6, 0.6]; m.mouth = blend(m.mouth, { open: 0.75, wide: 0.8, up: 1, round: 0 }, e); m.happy = mix(m.happy, 1, clamp01(1.6 * during(s, 0.1, 1.2, 0.2))); m.lids = m.lids.map((v) => mix(v, 1, during(s, 0.1, 1.2, 0.2))); this.leaf.x += ring(s, 0.66, 0.9, 15, 3.4); }
    this.atChild(e);
  }

  do_hello(step, t) {
    this.state = t < 0.9 ? 'hidden' : t < 4.2 ? 'busy' : 'free'; const [x, z] = SLOT, m = this.mood, peep = after(t, 1.0, 0.42), out = 2.92, land = 3.58, laugh = 4.35, up = 5.95, stood = up + 0.62; this.mute = 1;
    if (t < out) {
      // The sprout first; then two eyes; they look about, and see the child.
      const rise = 0.42 * spring((t - 0.42) / 0.5), y = mix(DEEP, DEEP + 0.13, rise) + (PEEP - DEEP - 0.055) * spring((t - 1.0) / 0.62) * (t > 1.0 ? 1 : 0), duck = after(t, out - 0.26, 0.2), yaw = -0.32 * during(t, 1.45, 2.0, 0.22) + 0.38 * during(t, 1.86, 2.42, 0.22); this.spot(x + 0.02 * Math.sin(yaw), y - 0.1 * duck, z, { yaw, roll: 0.05 * Math.sin(t * 5) * (1 - peep) }); this.press(-0.07 * duck);
      m.wide = 0.5 * during(t, 1.1, 2.2, 0.2) + after(t, 2.34, 0.14); m.joy = 0.2 + 0.75 * after(t, 2.5, 0.25); m.brow = [0.35 * peep + 0.5 * after(t, 2.34, 0.14), 0.35 * peep + 0.5 * after(t, 2.34, 0.14)]; m.look = [-0.8 * during(t, 1.38, 1.95, 0.14) + 0.85 * during(t, 1.84, 2.36, 0.14), 0.05]; if (t > 2.3) this.atChild(after(t, 2.3, 0.12)); m.mouth = { open: 0.5 * after(t, 2.36, 0.14), wide: 0.4, up: 0.9, round: 0.3 * during(t, 2.3, 2.7, 0.15) };
      this.leaf.x = ring(t, 0.5, 0.75, 11, 2.4) + ring(t, 1.04, 0.7, 12, 3) + ring(t, 2.36, 0.6, 16, 3.4); this.leaf.z = 0.2 * Math.sin(t * 7) * during(t, 0.5, 1.2, 0.2) - 0.35 * yaw; this.leaf.up = 1 + 0.16 * during(t, 2.34, 2.75, 0.12);
      // Two hands on the rim.
      const hold = peep * (1 - after(t, out - 0.08, 0.12)); if (hold > 0) this.late.push(() => { for (const i of [0, 1]) { const s = i ? 1 : -1, p = this.mine(x + s * 0.2, TOP + BASKET.high + 0.02, BASKET.z + BASKET.d * 0.985); palmTo(this, i, p.x, p.y, p.z, [0, -0.35, 1], [0, -1, -0.25], { much: hold, hold: 'grab' }); } }); return;
    }
    if (t < land) { const k = (t - out) / (land - out), p = this.leap([x, PEEP - 0.12, z], [FRONT[0], SITS, FRONT[1]], k, 0.5), a = Math.sin(Math.PI * k); this.spot(...p, { yaw: 0.35 * a, roll: -0.42 * a * (1 - 0.4 * k), pitch: 0.18 * Math.sin(k * TAU), sit: smooth((k - 0.45) / 0.5), air: a }); this.wings(0.55 + 0.45 * Math.sin(t * 22), smooth(k / 0.2)); this.press(0.09 * a); m.wide = 1; m.joy = 0.5; m.brow = [0.8, 0.8]; m.look = [0.1, -0.35 * k]; m.mouth = { open: 0.75, wide: 0.2, up: 0.4, round: 0.55 }; return; }
    // Plop: he sits there, looks at himself, and has to laugh; then he gets up and waves.
    const rise = after(t, up, stood - up), happy = during(t, laugh, up + 0.1, 0.3), hop = Math.sin(Math.PI * clamp01((t - up - 0.12) / 0.5)); this.spot(FRONT[0], mix(SITS, STANDS, smooth((t - up - 0.1) / 0.45)) + 0.05 * hop, FRONT[1], { sit: 1 - smooth((t - up - 0.08) / 0.4), pitch: 0.24 * during(t, up - 0.08, up + 0.42, 0.18) }); this.thump(t, land);
    const stun = 1 - after(t, laugh - 0.1, 0.25); m.wide = 0.8 * stun; m.brow = [0.7 * stun + 0.25, 0.7 * stun + 0.25]; m.look = [0, -0.7 * during(t, land + 0.1, laugh - 0.12, 0.15)]; m.joy = mix(0.25, 0.75, after(t, laugh, 0.3)); m.mouth = blend({ open: 0.3, wide: 0, up: 0.3, round: 0.8 }, { open: 0.42, wide: 0.7, up: 1, round: 0 }, 1 - stun); this.leaf.droop = 0.35 * during(t, land + 0.1, laugh, 0.2); const props = during(t, land, laugh + 0.1, 0.2); if (t < land + 0.3) this.wings(0.55 + 0.45 * Math.sin(land * 22), 1 - after(t, land, 0.24)); for (const i of [0, 1]) { const s = this.arms[i].s; palmTo(this, i, s * 0.285, 0.0, 0.1, [s * 0.4, -0.12, 1], [0, -1, 0.05], { much: props, hold: 'flat' }); }
    if (happy > 0) this.laughs(t, happy); this.atChild(after(t, laugh - 0.15, 0.2)); if (rise > 0) { this.wings(0.4, during(t, up, stood + 0.1, 0.2)); this.leaf.x += ring(t, stood - 0.1, 0.4, 12, 3); }
    const w = after(t, stood + 0.05, 0.4); this.hail(0, t, w * (1 - after(t, step.length - 0.5, 0.45))); this.idle(1, w); const b = Math.max(0, Math.sin((t - stood) * 7.14)) * w * 0.022; this.turn.position.y += b; this.feet.forEach((f) => { f.y -= 0; }); m.mouth.open = mix(m.mouth.open, 0.32 + 0.12 * Math.sin(t * 7.14), w);
  }

  /** Back into the basket before she turns round: only his sprout is seen, all the time. */
  do_where(step, t, part) {
    this.state = t > 0.75 ? 'hidden' : 'busy'; const [x, z] = SLOT, m = this.mood, off = part.again ? 0 : 0.1, from = this.came?.toArray() ?? [FRONT[0], STANDS, FRONT[1]], there = Math.hypot(from[0] - x, from[2] - z) < 0.3, k = part.again || there ? 1 : Math.max(0, (t - off) / 0.6) ** 1.12; this.mute = 1;
    // He leaps from where he stands at this moment, all the way: over the rim, never through it.
    if (!part.again && !there) this.itself = Boolean(this.came);
    if (k < 1) { const a = Math.sin(Math.PI * clamp01(k)), p = this.leap(from, [x, DEEP + 0.06, z], k, 0.62); this.spot(...p, { yaw: -0.5 * a, roll: 0.3 * a, air: a }); if (k <= 0) this.press(-0.08 * after(t, 0, 0.1)); else this.press(0.06 * a); this.wings(0.6, a); m.joy = 0.9; m.wide = 0.6; m.mouth = { open: 0.2, wide: 0.7, up: 1, round: 0 }; m.brow = [0.5, 0.5]; return; }
    const s = t - off - 0.6, w = step.lines[0].words, call = Math.max(during(t, w[0][0], w[1][1], 0.12), during(t, w[3][0], w[3][1] + 0.3, 0.12)); this.spot(x, DEEP + 0.03 * Math.exp(-s * 5) * Math.cos(s * 12), z, {}); m.lids = [1, 1];
    // It trembles when she calls; it turns after her when she goes by, as if it listened.
    this.leaf.x = ring(t, off + 0.6, 1.0, 13, 2.8) + 0.1 * Math.sin(t * 2.1); this.leaf.z = 0.13 * Math.sin(t * 27) * call + 0.42 * after(t, 5.6, 0.9) - 0.25 * during(t, 3.9, 5.8, 0.5) + 0.05 * Math.sin(t * 1.7); this.leaf.up = 1.12 + 0.12 * call; this.leaf.curl = 0.4 * Math.sin(t * 1.3);
    // While she looks behind the pot he looks over the rim, at the child, and is gone again: it is their secret.
    const peek = this.peek = part.again ? 0 : spring((t - SEARCH.pot[0] - 0.2) / 0.5) * (t > SEARCH.pot[0] + 0.2 ? 1 : 0) * (1 - after(t, SEARCH.pot[1] + 0.35, 0.28)); if (peek > 0) { this.turn.position.y += (PEEP - DEEP - 0.05) * peek; m.lids = [0, 0]; m.wide = 0.7 * peek; m.joy = 0.8; m.brow = [0.6 * peek, 0.6 * peek]; m.mouth = { open: 0.08, wide: 0.7, up: 1, round: 0 }; this.turn.rotation.y = 0.12 * Math.sin((t - SEARCH.pot[0]) * 5) * peek; this.atChild(peek); }
  }

  /** The breath of one asleep: 0 out to 1 in. Four beats in and four beats out. */
  breath(clock) { return 0.5 - 0.5 * Math.cos((clock / (8 * 0.44)) * TAU); }
  do_sleep(step, t) {
    this.state = 'asleep'; const [x, z] = SLOT, m = this.mood, b = this.breath(t + 0.6), up = after(t, 0.05, 1.05), wr = during(t, 0.05, 1.3, 0.3); this.mute = 1;
    this.spot(x + 0.012 * Math.sin(t * 6) * wr, mix(DEEP, SLEEP, up) + 0.012 * b, z - 0.02, { pitch: -0.26 * up, roll: 0.17 * up + 0.05 * Math.sin(t * 6.4) * wr, yaw: 0.06 }); const y = 1 + 0.016 * b; this.body.scale.set(1 + 0.022 * b, y, 1 + 0.035 * b);
    m.lids = [1, 1]; m.joy = 0.32; m.brow = [0.12 + 0.12 * b, 0.12 + 0.12 * b]; m.knit = -0.15; m.mouth = { open: 0.12 + 0.12 * (1 - b), wide: 0.05, up: 0.55, round: 0.55 }; this.leaf.droop = 0.62 - 0.4 * b; this.leaf.x = -0.1; this.leaf.up = 1 + 0.05 * b; this.own.cloth = after(t, 0.55, 0.8); this.own.bubble = after(t, 1.7, 0.6) * smooth(1 - b) ;
    this.late.push(() => { for (const i of [0, 1]) { const s = this.arms[i].s; palmTo(this, i, s * 0.12, this.middle - 0.155 + 0.006 * b, this.shape.b * 0.93 + 0.02 + 0.008 * b, [-s * 0.75, -0.2, 0.5], [0, 0.1, -1], { much: up, hold: 'soft' }); } });
  }

  /** The brinjal's belly throws him out in one high turn, to the left and near the child. In the second round a cushion waits for him there. */
  do_kick(step, t, part) {
    const [x, z] = SLOT, [X, Z] = landing(part.again), m = this.mood, w = step.lines[0].words, B = blow(step), kick = B.fly, land = B.land, b = this.breath(t + 0.6), soft = part.round === 1 ? 1 : 0, y = SITS + soft * (CUSHION - 0.02); this.mute = 1; this.state = t > land + 0.3 ? 'cry' : 'busy';
    if (t < kick) { this.do_sleep(step, t + 3); this.state = 'asleep'; this.own.bubble = 0.4 * (1 - after(t, 0.3, 0.3));
      // Pushed: his side is pressed in, his eyes fly open.
      const q = pressed(B, t); if (q > 0) { this.body.scale.x *= 1 - 0.2 * q; this.body.scale.y *= 1 + 0.07 * q; this.turn.position.x -= 0.045 * q; this.turn.rotation.z += 0.12 * q; m.lids = [1 - q, 1 - q]; m.wide = q; m.brow = [0.9 * q, 0.9 * q]; m.mouth = blend(full(m.mouth), full({ open: 0.55, round: 0.9, up: 0.2 }), q); this.leaf.x += 0.8 * q; } return; }
    if (t < land) { const k = launch((t - kick) / (land - kick)), p = this.leap([x - 0.045, SLEEP, z], [X, y, Z], k, 0.44), a = Math.sin(Math.PI * k); this.spot(...p, { pitch: -0.26 * (1 - k), roll: 0.29 * (1 - k) + TAU * smooth(k), sit: smooth((k - 0.5) / 0.5), air: a, yaw: 0.06 * (1 - k) + 0.3 * k }); if (k < 0.3) for (const i of [0, 1]) { const q = this.arms[i].s; palmTo(this, i, q * 0.12, this.middle - 0.155 + 0.006 * b, this.shape.b * 0.93 + 0.02 + 0.008 * b, [-q * 0.75, -0.2, 0.5], [0, 0.1, -1], { much: 1, hold: 'soft' }); } this.wings(0.75, smooth(k / 0.3)); m.wide = 1; m.brow = [0.9, 0.9]; m.mouth = { open: 0.7, wide: 0, up: 0.2, round: 0.9 }; this.own.cloth = 1 - smooth(k / 0.15); this.press(0.08 * a); { const q = pressed(B, t); this.body.scale.x *= 1 - 0.2 * q; this.body.scale.y *= 1 + 0.07 * q; } return; }
    // Nobody is hurt; but it was so sudden. First he only looks; his lip trembles; and then the tears come.
    const lip = after(t, land + 0.3, 0.25), cry = after(t, land + (part.again ? 0.45 : 0.8), 0.4) * (1 - 0.4 * after(t, land + 6, 2)) * (1 - 0.35 * soft), sob = Math.sin(t * 6.4), wail = cry * Math.max(during(t, w[4][0], w[6][1], 0.3), part.again ? 0 : 0.8 * during(t, land + 4.1, land + 5.6, 0.4)), stun = 1 - after(t, land + 0.12, 0.3); this.spot(X, y + 0.006 * Math.abs(sob) * cry, Z, { sit: 1, yaw: 0.3, pitch: 0.05 * cry, roll: 0.03 * sob * cry }); this.thump(t, land, soft ? 0.13 : 0.2);
    m.wide = Math.max(0.9 * stun, 0.5 * lip); m.brow = [0.35 + 0.1 * cry, 0.35 + 0.1 * cry]; m.knit = -1 * lip; m.joy = 0.16 * cry; m.damp = lip; m.lids = [0.05 + 0.1 * wail * Math.abs(sob), 0.05 + 0.1 * wail * Math.abs(sob)]; const trem = Math.sin(t * 34) * (0.6 + 0.4 * Math.sin(t * 5)); m.mouth = blend(full({ open: 0.2 * stun + 0.05, round: 0.8 * stun, up: mix(-0.8, 0.2, stun), pout: lip, quiver: 0.75 * trem * lip }), full({ open: 0.6 + 0.18 * sob, wide: 0.4, up: -0.6, round: 0.1, pout: 0.35, quiver: 0.4 * trem }), wail);
    this.leaf.droop = 1.05 * after(t, land + 0.3, 0.5); this.leaf.x += 0.06 * sob * cry; this.own.tears = cry; this.blush = 1.35; this.turn.position.y += 0.014 * cry * Math.max(0, Math.sin(t * 3.2)) ** 6;
    this.wings(0.75, 1); for (const i of [0, 1]) { const q = this.arms[i].s; palmTo(this, i, q * 0.285, 0.0, 0.1, [q * 0.4, -0.12, 1], [0, -1, 0.05], { much: after(t, land, 0.24), hold: 'flat' }); palmTo(this, i, q * 0.135, this.middle - 0.175 - 0.008 * sob * cry, this.shape.b * 0.95, [-q * 0.8, 0.12, 0.42], [-q * 0.1, 0.05, -1], { much: after(t, land + 0.5, 0.4), hold: 'soft' }); } this.atChild(after(t, land + 0.25, 0.3));
  }

  /** She wipes a tear, kisses his forehead, takes him up; he has to laugh, and it shakes them both. */
  do_hug(step, t, part) {
    const m = this.mood, C = cuddle(step, t, part.again), { h, lift, laugh, kiss, rock } = C, g = after(t, laugh - 0.12, 0.28), calm = 1 - g, wiped = after(t, kiss - 0.75, 0.3); this.state = 'hug'; this.mute = 1; this.spot(...C.him, { sit: 1 - 0.72 * lift, yaw: 0.3 + 0.12 * h, roll: -0.1 * h - 0.06 * lift + 0.02 * rock });
    this.feet.forEach((f, i) => { f.z += lift * (0.03 + 0.03 * Math.sin(t * 7.14 + i * 2) * g); f.tip += 0.35 * lift; }); m.wide = 0.45 * calm; m.knit = -0.95 * calm; m.damp = 1 - 0.75 * g; m.joy = 0.2 + 0.2 * wiped; m.brow = [0.4, 0.4]; m.mouth = full({ open: 0.05, up: mix(-0.7, 0.55, wiped), wide: 0.25 * wiped, pout: 0.8 * (1 - wiped), quiver: 0.5 * Math.sin(t * 34) * (1 - wiped) }); this.leaf.droop = 0.95 * (1 - after(t, kiss - 0.1, 0.5)); this.leaf.x = ring(t, kiss + 0.1, 0.6, 11, 2.6); this.blush = 1.4; this.own.tears = part.again ? 0 : 0.8 * (1 - after(t, 0.1, 0.5));
    // He laughs out loud; then he lies still in her arms, looks at the child, and laughs again.
    const c = Math.max(0, t - laugh) % 7.6, again = part.again ? 1 : Math.max(1 - after(c, 2.5, 0.6), after(c, 7.1, 0.5)), at = part.again ? 0 : during(c, 3.1, 6.6, 0.4); this.laughs(t, g * again); if (g > 0) { m.happy = Math.max(m.happy, g * (1 - at)); m.joy = Math.max(m.joy, 0.9 * g); m.lids = m.lids.map((v) => mix(v, 1 - at, g * (1 - again))); m.mouth = blend(m.mouth, full({ open: 0.06, wide: 0.7, up: 1 }), g * (1 - again)); }
    this.belly(1 - h, 0); this.late.push(() => { const p = this.mine(C.him[0] + 0.2, C.him[1] - 0.18, C.him[2] + 0.33), q = this.mine(C.him[0] - 0.04, C.him[1] - 0.16, C.him[2] + 0.3); palmTo(this, 1, p.x, p.y, p.z, [-0.8, 0.05, 0.4], [-0.1, 0, -1], { much: h, hold: 'soft' }); palmTo(this, 0, q.x, q.y, q.z, [0.8, 0.05, 0.4], [0.1, 0, -1], { much: h, hold: 'soft' }); if (at > 0.01) this.atChild(at); }); if (h > 0 && at < 1) this.gaze(C.her[0] - 0.05, C.her[1] + 0.14, C.her[2] + 0.35, 0.8 * h * (1 - at));
  }

  /** Hand in hand: from side to side on the beat, in the long music once round, and on the last chord both arms up. */
  do_dance(step, t) {
    const R = reel(step, t), { round, sway, bounce } = R, m = this.mood, end = after(t, step.chord - 0.05, 0.3), [x, z, yaw] = R.him; this.state = 'dance'; this.mute = 1; this.spot(x, STANDS + 0.055 * bounce * (1 - 0.6 * end), z, { yaw, roll: -0.12 * sway * (1 - round), air: 0.5 * bounce }); this.waddle(t, 40, 0.5 * round); m.joy = 0.95; m.brow = [0.5, 0.5]; m.mouth = full({ open: 0.42 + 0.22 * bounce, wide: 0.75, up: 1 }); const shut = Math.max(during(t, step.first + 0.2, step.first + 1.1, 0.2), round, end); m.happy = shut; m.lids = [shut, shut]; this.leaf.z = 0.4 * Math.sin(R.both - 0.7);
    this.late.push(() => { this.sways(R.both, end); R.hands(this, 0); }); this.atChild(1 - round);
  }

  /** Good night, between the brinjals: he waves to the child, yawns, and is asleep. */
  do_bye(step, t) {
    const [x, z] = SLOT, m = this.mood, L = step.length, yawn = during(t, L - 5.6, L - 3.6, 0.55), gone = after(t, L - 3.3, 0.7), b = this.breath(t); this.state = 'cosy'; this.mute = 1; this.spot(x + 0.01 * Math.sin(t * 1.8), SLEEP + 0.095 + 0.01 * b, z, { roll: 0.03 * Math.sin(t * 1.8) + 0.13 * gone, pitch: -0.1 - 0.14 * gone, yaw: 0.05 }); this.wink(t, after(t, 0.7, 0.4) * (1 - after(t, L - 5.9, 0.5))); this.idle(1, after(t, 0.5, 0.5), 1); this.idle(0, after(t, L - 5.6, 0.6), 1);
    m.joy = 0.75 * (1 - yawn) * (1 - 0.5 * gone); m.happy = yawn * 0.9 * (1 - gone); m.lids = [Math.max(0.12, yawn, gone), Math.max(0.12, yawn, gone)]; m.brow = [0.3 + 0.5 * yawn, 0.3 + 0.5 * yawn]; m.mouth = blend(blend(full({ open: 0.24, wide: 0.65, up: 1 }), full({ open: 0.95, wide: 0, up: 0.4, round: 0.75 }), yawn), full({ open: 0.06 + 0.06 * (1 - b), up: 0.75, wide: 0.3 }), gone); this.press(0.05 * yawn); this.own.bubble = after(t, L - 2.4, 0.6) * smooth(1 - b); this.leaf.droop = 0.55 * gone + 0.2 * yawn; this.leaf.x += -0.25 * yawn; this.atChild(1 - Math.max(yawn, gone)); }

  finish(T) {
    super.finish(T); const c = clamp01(((this.own.cloth ?? 0) - 0.3) / 0.7); this.quilt.visible = c > 0.02; for (const e of this.tails) e.visible = c < 0.4; if (this.quilt.visible) { this.quilt.scale.set(mix(0.96, 1, c), c, mix(0.9, 1, c)); this.quilt.position.y = -this.shape.a * 0.93 * (1 - c); } const b = this.own.bubble, { nose } = this.shape.face; this.bubble.visible = b > 0.05; if (this.bubble.visible) { const r = 0.012 + 0.046 * b; this.bubble.scale.setScalar(r); this.bubble.position.set(0.02 + r * 0.55, nose.y - 0.016 - r * 0.35, this.shape.rise(0.02, nose.y) + r * 0.8); }
  }
}

/* ================================================================= Mummy */

/** Where she is in the search: the basket's cloth, the brass pot, the clay jar, and in front of all with open hands. */
const BUSY = [1.5, -2.2, -0.46], CALLS = [1.34, -2.12, -0.3], AT_CLOTH = [0.64, -1.72, -0.82], AT_POT = [0.7, -2.44, 0.75], PASS = [1.5, -2.14, 0.9], AT_JAR = [2.4, -2.42, -1.02], ASKS = [1.22, -2.08, -0.12], BENDS = [0.68, -2.3, -0.72], COMES = [-0.12, -1.42, -0.9], TUCKS = [0.6, -2.0, -0.85], reelEnd = [0.71, -1.5, -0.2];
export const SEARCH = { cloth: [4.1, 5.5], pot: [6.5, 7.6], jar: [8.55, 9.75], asks: 10.35 };

export class Mummy extends Player {
  constructor(set) { super(set, 'mummy'); this.round = new Arms(this); }
  /** Her arms go round him (`own.hold`), one hand first to his cheek (`own.turned`). Called when both of them are where they are. */
  embrace(him, t) {
    const k = this.own.hold; if (k < 0.004) { this.round.hide(); return; } const [x, y, z] = him.at, w = this.own.turned, M0 = this.middle, S = this.shape, at = (a, b, c) => this.mine(x + a, y + b, z + c).clone(), on = (f, h, o) => { const p = S.on(f, h, o); p.y += M0; return p; }, up = 0.07 * (1 - clamp01((y - SITS) / 0.2)), two = (a, b) => a.lerp(b, w), dab = 0.035 * Math.abs(Math.sin(t * 5));
    this.round.lay(0, [two(at(0.33, up - 0.22, 0.03), at(0.36, -0.08, 0.02)), two(at(0.31, up - 0.275, 0.2), at(0.34, -0.12, 0.17)), two(at(0.22, up - 0.275, 0.29), at(0.32, -0.08, 0.27)), two(at(0.1, up - 0.255, 0.31), at(0.25, 0.0 - dab, 0.275))], [mix(-0.98, -0.4, w), mix(-0.02, 0.8, w), mix(0.05, -0.15, w)], [mix(-0.12, -0.55, w), 0.05, mix(-1, -0.8, w)], k);
    this.round.lay(1, [on(1.02, -0.17, 0.06), on(0.52, -0.21, 0.075), at(0.34, 1.9 * up - 0.345, 0.32), at(0.21, 1.9 * up - 0.36, 0.26)], [-0.98, 0.06, -0.12], [-0.25, 0.25, -1], k * (1 - w));
  }
  dispose() { this.round.dispose(); super.dispose(); }
  /** She turns to the child and smiles, and shakes her bangles; the second time she lays a hand on her heart and nods, or turns once in her sari. */
  answers(part) {
    const a = this.world.touch.of('mummy', part), m = this.mood; if (!a) return; const s = a.s, e = during(s, 0, LONG, 0.24), away = Math.abs(this.turn.rotation.y) > 1.3; m.joy = mix(m.joy, 0.95, e); m.lids = m.lids.map((v) => mix(v, 0.03, e)); m.happy *= 1 - e; m.knit *= 1 - e; m.brow = m.brow.map((v) => mix(v, 0.55, e)); m.mouth = blend(m.mouth, { open: 0.14, wide: 0.75, up: 1, round: 0 }, e); if (!away || !a.n) this.turn.rotation.y = mix(this.turn.rotation.y, 0.05, e * (away ? 1 : 0.6)); this.atChild(e);
    if (a.n && (away || part.act === 'dance' || part.act === 'bye')) { this.turn.rotation.y += TAU * smooth(clamp01(s / 1.3)); this.turn.position.y += 0.03 * Math.abs(Math.sin(s * 9)) * e; return; }
    if (a.n) { this.turn.rotation.x += 0.1 * e * Math.max(0, Math.sin(s * 8)); this.late.push(() => palmTo(this, 1, 0.13, this.middle - 0.155, this.shape.b * 0.96, [-0.85, 0.12, 0.35], [-0.1, 0, -1], { much: e, hold: 'soft' })); return; }
    this.jingle = e; this.late.push(() => { for (const i of [0, 1]) { const q = this.arms[i].s, o = this.arms[i].shoulder.position; if (part.act === 'hug' || (part.act === 'sleep' && i === 0) || (part.act === 'hello' && i === 0)) continue; palmTo(this, i, o.x + q * 0.12, o.y + 0.1, o.z + 0.2, [q * 0.2, 1, 0.1 + 0.2 * Math.sin(s * 22 + i * 2)], [-q * 0.3, 0, 1], { much: e, hold: 'open' }); } }); this.turn.rotation.z += 0.05 * e * Math.sin(s * 11);
  }
  /** She pats a small roti between her hands, hums with closed happy eyes and sways; now and then she smiles at the child. Where the roti is: `dough`. */
  do_hello(step, t) {
    this.mute = 1; const a = t * 7.14, m = this.mood, hum = Math.max(during(t, 2.0, 5.2, 0.35), during(t, 6.6, 8.3, 0.35)), child = 1 - Math.max(hum, during(t, 5.0, 6.9, 0.3)); this.spot(BUSY[0], TOP + HERS + 0.012 * Math.abs(Math.sin(a / 2)), BUSY[1], { yaw: BUSY[2], roll: 0.05 * Math.sin(a / 2) }); this.pats(1, a); this.gaze(BUSY[0] - 0.12, TOP + 0.45, BUSY[1] + 0.5, 1); this.atChild(child);
    m.joy = 0.9; m.happy = hum; m.lids = [hum, hum]; m.brow = [0.42 + 0.12 * Math.sin(a / 2), 0.42 + 0.12 * Math.sin(a / 2)]; m.knit = -0.18; m.mouth = { open: 0.1 * child, wide: 0.7, up: 1, round: 0 };
  }
  /** Clap, and the roti goes over from one palm to the other: both hands are seen at its two sides. */
  pats(much, a) { if (much <= 0) return; const y = this.middle - 0.2, z = this.shape.b * 0.92 + 0.1, w = Math.sin(a), clap = Math.abs(Math.cos(a)) ** 3; this.ball = [0.03 * w, y + 0.03 + 0.02 * Math.abs(w), z]; for (const i of [0, 1]) { const s = this.arms[i].s; palmTo(this, i, s * (0.158 - 0.05 * clap) + 0.01 * w, y + 0.012 * Math.sin(a + i * Math.PI), z + 0.02, [-s * 0.42, 0.62, 0.62], [-s * 0.8, 0.35, -0.12], { much, hold: 'give' }); } }
  /** The roti in the set: in her hands, then laid on the board in a bow, `home`; how far it is still held upright, and its turn. */
  dough(act, t, home) { const k = act === 'hello' ? 0 : act === 'where' ? smooth(clamp01((t - 0.1) / 0.55)) : 1; if (k >= 1) return [...home, 0, 0]; const b = this.ball ?? [0, 0.3, 0.4]; this.body.updateWorldMatrix(true, false); V.set(...b).applyMatrix4(this.body.matrixWorld).applyMatrix4(M.copy(this.set.matrixWorld).invert()); return [mix(V.x, home[0], k), mix(V.y, home[1], k) + 0.5 * k * (1 - k), mix(V.z, home[2], k), 1 - k, act === 'hello' ? t * 7.14 : 0]; }

  do_where(step, t, part) {
    const w = step.lines[0].words, S = SEARCH, m = this.mood, turnTo = part.again ? 0 : 0.62, ask = Math.max(during(t, w[3][0] - 0.22, w[5][1] + 0.35, 0.3), after(t, S.asks, 0.35)), call = during(t, w[0][0] - 0.3, w[2][0] + 0.05, 0.25);
    this.way(t, [[0, ...(part.again ? CALLS : BUSY)], [turnTo + 0.05, ...CALLS], [w[5][1] + 0.05, ...CALLS], [S.cloth[0] + 0.5, ...AT_CLOTH], [S.cloth[1] + 0.1, ...AT_CLOTH], [S.pot[0] + 0.15, ...AT_POT], [S.pot[1] + 0.05, ...AT_POT], [mix(S.pot[1], S.jar[0], 0.55), ...PASS], [S.jar[0] + 0.12, ...AT_JAR], [S.jar[1], ...AT_JAR], [S.asks + 0.1, ...ASKS]], TOP + HERS); this.turn.rotation.y += 0.3 * Math.sin((t - w[2][0]) * 5) * during(t, w[2][0], w[3][0] + 0.1, 0.18);
    m.joy = 0.3; m.brow = [0.35 + 0.3 * ask, 0.35 + 0.3 * ask]; m.knit = -0.35 * Math.max(ask, during(t, 4, 10, 0.4)); m.mouth = { open: 0, wide: 0.2, up: 0.35, round: 0 }; if (!part.again || t < w[5][1]) this.atChild(Math.max(ask, 0.5 * call));
    if (!part.again && t < 0.5) this.pats(1 - after(t, 0.12, 0.35), 0);
    // One hand beside her mouth: she calls.
    if (call > 0) { palmTo(this, 0, -0.235, this.middle + 0.0, this.shape.b * 0.86, [0.12, 0.93, 0.35], [0.8, 0, -0.5], { much: call, hold: 'give' }); this.turn.rotation.x += 0.07 * call; this.turn.position.y += 0.02 * call * Math.abs(Math.sin((t - w[0][0]) * 7.1)); }
    if (ask > 0) { this.asks(ask); this.turn.rotation.z += 0.05 * ask * Math.sin(t * 2.6); }
    // Under the cloth.
    const c = during(t, S.cloth[0] + 0.42, S.cloth[1] + 0.12, 0.3); if (c > 0) { this.turn.rotation.x += 0.2 * c; this.turn.rotation.z += 0.06 * c; this.late.push(() => { const p = this.mine(...this.world.corner(this.clothUp(t))); palmTo(this, 0, p.x, p.y + 0.01, p.z, [-0.25, -0.5, 0.8], [-0.5, -0.4, -0.4], { much: c, hold: 'stick' }); }); this.gaze(BASKET.x + 0.62, TOP + 0.2, BASKET.z + 0.45, c); palmTo(this, 1, 0.335, this.middle - 0.26, 0.15, [-0.4, -0.8, 0.4], [-0.9, 0, -0.2], { much: c * 0.9, hold: 'give' }); }
    // Behind the pot.
    const p0 = during(t, S.pot[0], S.pot[1] + 0.12, 0.3); if (p0 > 0) { this.turn.rotation.z -= 0.2 * p0; this.turn.rotation.x += 0.1 * p0; this.late.push(() => { const p = this.mine(POT.x - 0.1, TOP + 0.44, POT.z + 0.1); palmTo(this, 1, p.x, p.y, p.z, [0.3, -0.15, 0.85], [0, -1, 0], { much: p0, hold: 'flat' }); }); this.gaze(POT.x + 0.15, TOP + 0.15, POT.z - 0.3, p0); }
    // Into the jar: she lifts the lid by its knob, and it hops back.
    const j = during(t, S.jar[0] - 0.12, S.jar[1] + 0.12, 0.3); if (j > 0) { this.turn.rotation.z += 0.05 * j; this.turn.rotation.x += 0.16 * j; this.late.push(() => { const [h, , side] = this.lid(t), p = this.mine(JAR.x + side + 0.02, TOP + JAR.lid + h + 0.085, JAR.z + 0.03); palmTo(this, 0, p.x, p.y, p.z, [-0.25, -0.35, 0.85], [-0.1, -1, 0.1], { much: during(t, S.jar[0] - 0.12, S.jar[1] - 0.22, 0.26), hold: 'grab' }); }); this.gaze(JAR.x, TOP + 0.4, JAR.z, j); m.wide = 0.5 * j; }
  }
  clothUp(t) { const [a, b] = SEARCH.cloth; return 0.92 * during(t, a + 0.72, b + 0.02, 0.4); }
  /** The lid: how high, how it tips, how far aside. It falls back a little askew and rattles until it lies. */
  lid(t) { const [a, b] = SEARCH.jar, up = during(t, a + 0.18, b - 0.14, 0.32), s = t - b + 0.14; return [0.24 * up + (s > 0 ? 0.045 * Math.abs(Math.sin(s * 15)) * Math.exp(-s * 5) : 0), 0.32 * up + (s > 0 ? 0.13 * Math.sin(s * 30) * Math.exp(-s * 5) : 0), 0.13 * up]; }

  do_sleep(step, t) {
    const w = step.lines[0].words, m = this.mood, found = w[2][0], see = after(t, found - 0.1, 0.35), sweet = after(t, w[4][0] - 0.1, 0.5); this.way(t, [[0, ...ASKS], [1.05, ...BENDS]], TOP + HERS); this.turn.rotation.x += 0.15 * see; this.turn.rotation.z += 0.07 * sweet + 0.02 * Math.sin(t * 1.78); this.gaze(SLOT[0], TOP + 0.5, SLOT[1] + 0.2, after(t, 0.5, 0.3)); m.wide = 0.8 * during(t, found - 0.1, found + 0.6, 0.15); m.brow = [0.3 + 0.4 * m.wide, 0.3 + 0.4 * m.wide]; m.joy = mix(0.35, 0.8, see); m.lids = [0.22 * sweet, 0.22 * sweet]; m.knit = -0.35 * sweet; m.mouth = { open: 0.04, wide: 0.5, up: 0.9, round: 0 };
    // There he is! She shares it with the child, and looks at him again.
    const share = during(t, w[5][0] + 2.2, w[5][0] + 4.6, 0.4); this.atChild(share); this.turn.rotation.y += 0.34 * share; m.joy = mix(m.joy, 1, share); m.lids = m.lids.map((v) => mix(v, 0.12, share));
    // Oh! — and her hand goes to her heart.
    palmTo(this, 1, 0.13, this.middle - 0.155, this.shape.b * 0.96, [-0.85, 0.12, 0.35], [-0.1, 0, -1], { much: see, hold: 'soft' }); this.late.push(() => { const p = this.mine(BASKET.x + 0.7, TOP + BASKET.high + 0.03, BASKET.z - 0.05); palmTo(this, 0, p.x, p.y, p.z, [-0.35, -0.2, 0.8], [0, -1, 0], { much: after(t, 0.8, 0.4), hold: 'flat' }); });
  }
  do_kick(step, t, part) {
    // What does that one mutter? Oh! She starts back; then she is on her way to him, with open arms.
    const w = step.lines[0].words, B = blow(step), land = w[4][0], q = part.again ? 1 : 1.75, [KX, KZ] = landing(part.again), off = part.again ? BACK : 0, set = part.again ? land + 0.5 : land + 1.0, m = this.mood, o = after(t, B.hit - 0.02, 0.13), go = after(t, set, 0.5), near = after(t, land + (part.again ? 1.7 : 3.0), 0.6); this.mute = o; this.way(t, [[0, ...BENDS], [B.wind, ...BENDS], [B.hit + 0.36, BENDS[0] + 0.24, BENDS[1] + 0.1, -0.75], [set, BENDS[0] + 0.24, BENDS[1] + 0.1, -0.75], [set + 0.7 * q, 0.62, -1.62 - 0.5 * off, -1.0], [set + 1.6 * q, COMES[0], COMES[1] - off, COMES[2]]], TOP + HERS); this.gaze(BASKET.x + 0.6, TOP + 0.5, BASKET.z, after(t, B.wind - 0.35, 0.25) * (1 - o)); this.gaze(KX, TOP + 0.42, KZ + 0.1, o); m.wide = 0.8 * o * (1 - go); m.brow = [0.6 * o, 0.6 * o]; m.knit = -0.95 * o; m.joy = 0.2 + 0.2 * near; m.mouth = { open: 0.35 * o * (1 - go) + 0.05 * near, wide: 0.1 + 0.25 * near, up: mix(0.1, 0.6, near), round: 0.6 * o * (1 - near) };
    for (const i of [0, 1]) { const s = this.arms[i].s; palmTo(this, i, s * 0.24, this.middle - 0.12, this.shape.b * 0.98, [-s * 0.4, 0.8, 0.3], [-s * 0.75, 0, -0.5], { much: o * (1 - go), hold: 'soft' }); palmTo(this, i, s * 0.3, this.middle - 0.12, 0.44, [-s * 0.1, 0.15, 1], [-s * 0.5, 0.75, 0], { much: go * (i ? 1 : 1 - near), hold: 'open' }); }
    if (near > 0) { this.late.push(() => { const p = this.mine(KX + 0.27, SITS + 0.05 + 0.02 * Math.max(0, Math.sin(t * 3.57)), KZ - 0.06); palmTo(this, 0, p.x, p.y, p.z, [-0.35, 0.25, 0.85], [-0.7, -0.6, 0.1], { much: near, hold: 'soft' }); }); this.idle(1, near, 1); }
    // What shall we do? She asks the child with a look.
    if (!part.again) { const ask = during(t, land + 5.0, land + 7.4, 0.45); this.atChild(ask); this.turn.rotation.y += 0.55 * ask; }
  }
  /** The end of her sari for his tear; a kiss on his forehead at the word "love"; then she lifts him up, forehead to forehead. */
  do_hug(step, t, part) {
    const C = cuddle(step, t, part.again), { h, lift, kiss, laugh, rock } = C, m = this.mood, g = after(t, laugh, 0.4), wipe = during(t, kiss - 1.05, kiss - 0.2, 0.28), lips = during(t, kiss - 0.16, kiss + 0.42, 0.18), look = part.again || t < laugh ? 0 : during((t - laugh) % 7.6, 4.3, 7.0, 0.5), way = after(t, -0.35, 0.62); this.mute = 1; this.spot(mix(COMES[0], C.her[0], way), C.her[1], mix(COMES[1] - (part.again ? BACK : 0), C.her[2], way), { yaw: mix(mix(COMES[2], -0.5, way), -0.52, h) + 0.12 * look, roll: 0.11 * h + 0.09 * lips + 0.05 * lift + 0.02 * rock + 0.012 * Math.sin(t * 18.4) * g * (1 - after(t, laugh + 2.4, 0.6)), pitch: 0.05 * h + 0.13 * lips }); if (way < 1) this.waddle(way * 0.5, 0.5, 0.8);
    const shut = Math.max(lips, after(t, laugh - 0.35, 0.4)) * (1 - look); m.joy = 0.5 + 0.45 * h; m.happy = shut; m.lids = [Math.max(0.08, shut), Math.max(0.08, shut)]; m.brow = [0.42, 0.42]; m.knit = -0.6 * (1 - after(t, kiss, 0.5)); m.mouth = blend(full({ open: 0.2 * g * (1 - after(Math.max(0, t - laugh) % 7.6, 2.4, 0.8)), wide: 0.7, up: 1 }), full({ open: 0.05, round: 1, up: 0.6, pout: 0.4 }), lips); this.gaze(C.him[0] + 0.05, C.him[1] + 0.1, C.him[2] + 0.25, 1); this.own.wipe = part.again ? 0 : wipe;
    const dry = this.own.wipe; this.own.hold = Math.max(part.again ? after(t, kiss - 1.05, 1.1) : h, dry); this.own.turned = dry; if (look > 0) this.atChild(look);
  }
  do_dance(step, t) {
    const R = reel(step, t), { round, sway, bounce } = R, m = this.mood, end = after(t, step.chord - 0.05, 0.3), [x, z, yaw] = R.her; this.mute = 1; this.spot(x, TOP + HERS + 0.022 * bounce, z, { yaw, roll: 0.075 * sway * (1 - round) }); this.waddle(t, 40, 0.4 * round); const shut = Math.max(during(t, step.first + 1.0, step.first + 1.9, 0.2), 0.9 * round, end); m.joy = 0.95; m.happy = shut; m.lids = [Math.max(0.06, shut), Math.max(0.06, shut)]; m.brow = [0.45, 0.45]; m.mouth = full({ open: 0.2 + 0.14 * bounce, wide: 0.75, up: 1 }); this.jingle = 0.35 * bounce;
    this.late.push(() => { this.sways(R.both + 0.6, end); R.hands(this, 1); }); this.atChild(1 - round);
  }
  /** She draws the blanket up over them all, pats him softly on the beat, and waves good night. */
  do_bye(step, t) {
    this.mute = 1; const m = this.mood, draw = during(t, 0.7, 2.7, 0.35), pat = after(t, 2.6, 0.4), wave = during(t, 3.4, 6.6, 0.45), see = during(t, 3.2, 6.8, 0.4); this.way(t, [[0, ...reelEnd], [0.75, ...TUCKS]], TOP + HERS); this.turn.rotation.x += 0.16 * draw + 0.06 * pat; this.turn.rotation.z += 0.1 * draw + 0.03 * Math.sin(t * 3.57) * pat; this.turn.rotation.y += 0.3 * see; m.joy = 0.85; m.happy = 1 - see; const shut = (1 - see) * after(t, 7.2, 0.6); m.lids = [Math.max(0.1, shut), Math.max(0.1, shut)]; m.brow = [0.4, 0.4]; m.mouth = { open: 0.08 * see, wide: 0.6, up: 1, round: 0 }; this.gaze(SLOT[0], TOP + 0.5, SLOT[1] + 0.2, 1); this.atChild(see);
    // Her near hand draws the blanket up by its corner, and pats it softly.
    this.late.push(() => { const k = drawn(t), p = this.mine(0.07, TOP + mix(0.33, 0.455, k) + 0.02 * pat * Math.max(0, Math.sin(t * 7.14)), BASKET.z + 0.5); palmTo(this, 0, p.x, p.y, p.z, [-0.8, -0.2, 0.5], [0, -1, -0.15], { much: Math.max(draw, pat), hold: 'soft' }); }); this.hail(1, t * 0.8, wave);
  }
}
/** The great blanket in step 7: how far it is drawn up, 0 to 1. */
export const drawn = (t) => after(t, 0.95, 1.5);

/* ============================================================== brinjals */

/** How each stands in the basket: [x, z, how it leans over, turned]. */
const PLACES = [[-0.545, 0.05, 0.19, 0.22], [-0.262, -0.12, 0.08, 0.06], [0.575, 0.0, -0.2, -0.24]];
export class Three {
  constructor(set) { this.all = PLACES.map((_, n) => new Brinjal(set, n)); }
  act(plan, i, t, world) {
    const { now, last, k } = sceneAt(plan, i, t, world.origin); this.all.forEach((b, n) => { let was = null; if (last) { this.raw(b, n, last, world); was = { mood: b.mood, p: b.turn.position.clone(), q: b.turn.quaternion.clone() }; } this.raw(b, n, now, world); if (was) { b.mood = blend(was.mood, b.mood, k); b.mood.lids = b.mood.lids.map(quick); b.turn.position.lerpVectors(was.p, b.turn.position, k); b.turn.quaternion.copy(was.q.slerp(b.turn.quaternion, k)); } b.finish(); });
  }
  raw(b, n, part, world) {
    const { act, step, t } = part, [x, z, roll, yaw] = PLACES[n], m = (b.rest(), b.mood), beat = 0.44, shake = world.shake; let px = x, py = 0, pz = z, r = roll, tilt = -0.13, y = yaw, low = 0; const hangs = (k) => { low = k; tilt = mix(tilt, 0.95, k); py -= 0.15 * k; r *= 1 - 0.5 * k; };
    // They breathe one after the other: each has a beat of its own. The one in the middle whistles as it breathes out.
    const c = t / (beat * 6) - n / 3, breath = 0.5 - 0.5 * Math.cos(c * TAU), M = m.mouth, set = (o, k) => { m.mouth = blend(m.mouth, full(o), k); }; b.breathe(breath); M.open += 0.12 * (1 - breath) - 0.05; if (n === 1) { M.round = mix(0.35, 1, 1 - breath); M.open = mix(0.02, 0.2, 1 - breath); M.pout = 0.7 * (1 - breath); } if (n === 2) M.quiver = 0.35 * (1 - breath) * Math.sin(t * 40); r += 0.012 * Math.sin(c * TAU) + shake[1] * 1.5; py += (shake[2] ?? 0) + x * shake[1] * (shake[2] ? 1 : 0); px += shake[0] - (shake[2] ? 0.4 * shake[1] : 0);
    const to = Math.atan2(KICKED[0] - BASKET.x - x, KICKED[1] - BASKET.z - z) * 0.75;
    // The place beside it is free now: in its sleep it rolls over there, and nobody waves before its face.
    if (act === 'hello' && n === 2) { const q = after(t, 3.75, 1.1), h = Math.sin(Math.PI * q); px -= 0.24 * q; py += 0.035 * h; r += 0.17 * q + 0.1 * h; }
    if (act === 'where' && n === 1) { const w = step.lines[0].words, e = during(t, w[3][0] + 0.2, w[5][1] + 0.9, 0.35); m.lids = [1 - 0.62 * e, 1 - 0.3 * e]; m.brow = [0.3 + 0.3 * e, 0.3]; m.look = [0.7, 0]; }
    if (act === 'sleep') { const lean = during(t, 0.1, 1.2, 0.35); r += n === 2 ? -0.05 * lean : n === 1 ? 0.06 * lean : 0; }
    if (act === 'kick') {
      // The one at his right does it, asleep: it grumbles, leans away, and throws its whole belly over. The other two hop, and roll into the free place.
      // Then those two wake and see it. It sleeps on for a beat, starts, and is sorry. Before the two in front hide them they hang their heads.
      const B = blow(step), it = n === 2, late = part.again ? 0.45 : 0.85, wake = after(t, B.land + (it ? late : 0.22 + 0.14 * n), 0.3), hung = after(t, B.land + (part.again ? [1.15, 1.05, 0.95][n] : [2.7, 2.45, 1.95][n]), 0.45), flat = pressed(B, t);
      if (it) {
        const mutter = during(t, B.wind - 0.5, B.swing, 0.14), away = smooth((t - B.wind) / 0.27) * (1 - smooth((t - B.swing) / 0.09)), over = smooth((t - B.swing) / 0.1), back = after(t, B.fly + 0.12, 0.6), top = smooth((t - B.fly + 0.02) / 0.16) * (1 - back); r += -0.32 * away - 0.16 * over * (1 - top) * (1 - back) + 0.52 * top + 0.06 * mutter * Math.sin(t * 30) * (1 - away); px += 0.045 * away - 0.165 * over * (1 - back) - 0.07 * back; py += 0.03 * over * (1 - back) - 0.015 * away; pz += 0.17 * Math.max(0.25 * away, over * (1 - back)); y += 0.25 * away - 0.2 * over * (1 - back);
        b.body.scale.x *= (1 + 0.05 * away) * (1 - 0.17 * flat); b.body.scale.y *= (1 - 0.05 * away) * (1 + 0.07 * flat); m.knit = mix(m.knit, 1, mutter); m.brow = m.brow.map((v) => mix(v, -0.6, mutter)); set({ open: 0.14 + 0.1 * Math.sin(t * 26), wide: 0.2, up: -0.7, round: 0.1, pout: 0.7, skew: 0.5 }, mutter); set({ open: 0.05, wide: 0.6, up: 1, skew: 0.3 }, back * (1 - wake)); r += ring(t, B.fly + 0.2, 0.1, 9, 3);
      } else { const at = B.hit + 0.05 + 0.07 * (1 - n), u = clamp01((t - at) / 0.36), w = clamp01((t - at - 0.36) / 0.24), roll1 = after(t, at, 0.55); py += 4 * (0.1 * u * (1 - u) + 0.035 * w * (1 - w)); r += ring(t, at, 0.16, 12, 3.4) - 0.07 * roll1; px += (n ? 0.33 : 0.32) * roll1; const p = Math.exp(-(((t - at - 0.37) / 0.06) ** 2)); b.body.scale.y *= 1 - 0.09 * p; b.body.scale.x *= 1 + 0.05 * p; }
      const start = Math.sin(Math.PI * clamp01((t - B.land - (it ? late : 0.22 + 0.14 * n)) / 0.36)), sorry = after(t, B.land + (it ? late + 0.35 : 0.9), 0.4); py += (it ? 0.07 : 0.03) * start; m.lids = [1 - 0.96 * wake, 1 - 0.96 * wake]; m.wide = (it ? 1 : 0.7) * wake * (1 - sorry); m.knit = mix(m.knit, -0.95, wake); m.brow = m.brow.map((v) => mix(v, 0.5, wake));
      // The two look at the one who did it, and then all three at him.
      const see = it ? 0 : during(t, B.land + 0.5, B.land + (part.again ? 0.9 : 1.5), 0.25); m.look = [mix(0.15, 0.95, see) * wake, mix(-0.25, 0, see) * wake]; set({ open: 0.1, up: -0.35, round: 0.5, pout: 0.4 }, wake); y = mix(y, mix(to, 0.55, see), wake); r += 0.05 * wake * Math.sin(t * 2 + n); if (hung > 0) hangs(hung);
      if (part.round === 1) r += -0.14 * during(t, B.wind + 0.2, B.fly + 0.5, 0.2) * (n === 0 ? 1 : 0);
    }
    if (act === 'hug') {
      // Behind the two they still hang their heads: no half face looks out beside a cheek. When he laughs their green caps shake with it.
      const l = step.lines[0].words[4][0] + n * 0.15, a = after(t, l, 0.45), ha = Math.abs(Math.sin(t * 7.14 + n)) * a * (1 - after(t, l + 3, 1)); m.lids = [1, 1]; m.happy = a; m.joy = 0.9 * a; m.brow = [0.4, 0.4]; set({ open: 0.1, wide: 0.45 * a, up: mix(-0.35, 1, a) }, 1); y = to; px += [0.32, 0.33, -0.07][n]; r += 0.05 * a * Math.sin(t * 3.57 + n * 0.7); hangs(1); py += 0.018 * ha;
    }
    if (act === 'dance') {
      // In a row, one after the other: over to one side, over to the other; in the long music each turns once round itself on its own beat.
      const q = (t - step.first) / step.beat, s0 = Math.sin((q * Math.PI) / 2 + n * 0.7), from = step.lines[3].to + 1.2, spin = clamp01((t - from - n * 0.44) / 0.85), more = clamp01((t - from - 3.1 - (2 - n) * 0.44) / 0.85), hop = Math.sin(Math.PI * spin) + Math.sin(Math.PI * more), up = after(t, 0.1 + n * 0.15, 0.4), shut = during((q + n * 1.3) % 8, 2, 4.4, 0.5); r = mix(r, roll * 0.6 + 0.17 * s0, up); py += (0.035 * Math.abs(s0) + 0.13 * hop) * up; y = yaw + TAU * (smooth(spin) - smooth(more)); m.lids = [mix(1, Math.max(0.04, shut), up), mix(1, Math.max(0.04, shut), up)]; m.happy = up * shut; m.joy = 0.9 * up; m.knit = 0; m.brow = [0.4, 0.4]; m.look = [0.1, 0]; set({ open: 0.24 + 0.2 * Math.abs(s0), wide: 0.5, up: 1 }, up);
    }
    if (act === 'bye') { const k = after(t, 2.4 + n * 0.9, 0.9); m.lids = [mix(0.12, 1, k), mix(0.12, 1, k)]; m.joy = mix(0.8, 0.2, k); m.look = [0.4, 0.1]; set({ open: 0.08, wide: 0.5, up: 1 }, 1 - k); r = mix(roll * 0.6, r, k); py += n === 2 ? 0.1 : 0.06; const room = during(t, 0.3, 7.6, 0.6); if (n < 2) { px -= (n ? 0.075 : 0.045) * room; r += 0.05 * room; } }
    // Touched: one eye opens, it grumbles and rolls over to the other side; the next time it starts, puffs itself up and drops off again.
    const a = world.touch.of(`brinjal${n}`, part);
    // With its head hung it stays so: its cap shakes; the next time it hops and turns once round.
    if (a && low > 0.5) { const e = during(a.s, 0, LONG, 0.2), q = a.s; r += 0.16 * e * Math.sin(q * 17); py += 0.1 * Math.sin(Math.PI * clamp01(q / 0.4)) * (a.n ? 1.3 : 0.7); if (a.n) y += TAU * smooth(clamp01(q / 0.9)); } else if (a) { const e = during(a.s, 0, LONG, 0.22), q = a.s; if (!a.n) { const over = during(q, 0.45, LONG, 0.35); m.lids = [mix(m.lids[0], 0.3, e), mix(m.lids[1], 0.8, e)]; m.knit = mix(m.knit, 1, e); m.brow = m.brow.map((v) => mix(v, -0.55, e)); m.look = [0.2, 0.1]; m.happy *= 1 - e; set({ open: 0.16 + 0.12 * Math.sin(q * 24), wide: 0.15, up: -0.5, round: 0.2, pout: 0.5, skew: 0.5 }, e); y += (n === 2 ? 0.95 : -0.95) * over; r += (n === 2 ? 0.1 : -0.1) * over + 0.03 * e * Math.sin(q * 25); py += 0.035 * Math.sin(Math.PI * clamp01((q - 0.4) / 0.45)); } else { const h = Math.sin(Math.PI * clamp01(q / 0.38)), puff = during(q, 0.3, LONG, 0.3); py += 0.1 * h; m.lids = [mix(m.lids[0], 0.05, e), mix(m.lids[1], 0.05, e)]; m.wide = e; m.brow = [0.8 * e, 0.8 * e]; m.knit = mix(m.knit, 0, e); m.happy *= 1 - e; set({ open: 0.05, up: 0, round: 1, pout: 0.6 }, e); b.body.scale.x *= 1 + 0.07 * puff; b.body.scale.z *= 1 + 0.07 * puff; r += 0.05 * Math.sin(q * 30) * during(q, 0.35, 0.9, 0.15); } }
    b.turn.position.set(BASKET.x + px, TOP + BASKET.bed + b.shape.a * 0.97 + 0.02 + py, BASKET.z + pz); b.turn.rotation.set(tilt, y, r, 'YXZ'); m.lids = m.lids.map(quick); m.mouth = full(m.mouth);
  }
  lit(c) { for (const b of this.all) b.lit(c); }
  dispose() { for (const b of this.all) b.dispose(); }
}
export { FLOW };
