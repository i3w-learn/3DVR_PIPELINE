/**
 * The people of Hickory Dickory Dock: the girl and her friend, the same two as in the magic words, the feelings and the
 * sheep yard, with all they can do there (`Kids` in bhedbaada-kids.js), and grandmother, who comes in with lunch when the clock has struck.
 *
 * Their star is the mouse: wherever it is, there they look. A head turns by half a right angle at the most, less than that by itself; the eyes do
 * the rest, and for more than that the whole child turns (`gaze`, `Way`). No hand comes before a face. Every act goes by the second its word is sung.
 */
import { BackHair } from './ghadighar-hair.js';
import { breathe, blink, kneel, palmAt, palmTo, rest, squash, stride, wave } from './jadu-folk.js';
import { glance, speak } from './jadu-face.js';
import { FOLK, Kids, look } from './bhedbaada-kids.js';
import { Way, goAlong } from './bhedbaada-way.js';
import { LAMP, SIDE } from './ghadighar-place.js';
import { lighter } from './bhedbaada-light.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), clamp01 = (k) => clamp(k, 0, 1), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const after = (t, from, over = 0.3) => smooth((t - from) / over), during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Where the two stand first; by the round table; at the left, where they see all of the clock; in the song; and in the evening beside the hole. */
const STAND = [{ x: -0.86, z: -2.0, yaw: 0.25 }, { x: -1.56, z: -2.22, yaw: 0.4 }], TABLE_SIDE = [{ x: -0.52, z: -1.84, yaw: 0.4 }, { x: -1.36, z: -2.02, yaw: 0.55 }], SEE = TABLE_SIDE, SONG = TABLE_SIDE.map((s, i) => ({ ...s, yaw: 0.16 + 0.2 * i })), EVE = [{ x: -1.04, z: -1.76, yaw: 0.45 }, { x: -1.7, z: -1.84, yaw: 0.6 }];
/** Hand in hand they whirl round here, as girls and boys do in every courtyard. */
const WHIRL = { x: -0.94, z: -1.96, r: 0.33, turns: 3 };
const OUT = [1, 0];
/** They are the same two; only her hair is rounder, for she comes near, and parted, with a few loose hairs. */
const TWO = FOLK.map((f, i) => ({ ...f, face: { ...f.face, fineHair: i ? 1.6 : 2, ...(i ? {} : { wisps: 11, part: '#a9714e' }) } }));

/** They always stand near here: their heads stay whole and round (in the big yard they are drawn plainer from the fourth step on). */
const near = (crew, size = 0.037) => crew.both.forEach((who) => { who.toLevel(0); who.toLevel = () => {}; lighter(who, size, (j) => ofHead(who, j)); if (who.plaits) lighter(who, 0.015, (j) => !who.plaits.includes(j)); });
const ofHead = (who, j) => { for (let o = j; o; o = o.parent) if (o === who.head) return true; return false; };

/** In the hall a way is two steps long: they step to the side and keep their faces to us, and do not turn about for it. */
class Near extends Way { at(clock) { const p = super.at(clock); if (p.walk && p.walk.far < 0.75) { const w = this.walks.filter((q) => clock >= q.from).at(-1); p.yaw = w.start.yaw + wrap(w.at.yaw - w.start.yaw) * smooth((clock - w.from) / (w.to - w.from)); } return p; } }

/** What all people of the hall can do. */
class Folk extends Kids {
  raw(plan, i, t) { this.side = this.set.position.x; const s = plan.steps[i]; this.turn = s.yours?.[this.world.lang()] ?? s.yours?.en ?? s.length; super.raw(plan, i, t); }
  /** Looks: `list` is [target, weight]: 'other', 'child', or a place in the set (z with the set's own shift). The rest goes to the mouse. */
  gaze(w, list = []) {
    const who = this.both[w], o = this.both[w ? 0 : 1]?.group.position, g = who.group, at = [g.position.x + this.side, g.position.y + who.eyesHigh, g.position.z + this.off], way = (x, y, z) => { const dx = x - at[0], dy = y - at[1], dz = z - at[2]; return [Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))]; };
    let [turn, up] = way(this.star.x + this.side, this.star.y, this.star.z + this.off); const body = 2 * Math.atan2(g.quaternion.y, g.quaternion.w) + who.body.rotation.y; turn = body + wrap(turn - body);
    for (const [what, e] of list) { if (e <= 0 || (what === 'other' && !o)) continue; const [a, b] = way(...(what === 'other' ? [o.x + this.side, o.y + 1.08, o.z + this.off + 0.12] : what === 'child' ? [0, 1.26 - this.set.position.y, 0.2] : [what[0] + this.side, what[1], what[2]])), k = clamp01(e); turn = mix(turn, body + wrap(a - body), k); up = mix(up, b, k); }
    const d = turn - body, h = who.head; h.rotation.y = clamp(h.rotation.y + clamp(d * 0.68, -0.54, 0.54), Math.min(0, Math.max(-0.58, -1.1 - body)), Math.max(0, Math.min(0.58, 1.1 - body))); h.rotation.x -= clamp(up, -0.6, 0.7) * 0.62; const see = body + clamp(d, -1.02, 1.02); glance(who, at[0] + Math.sin(see) * Math.cos(up) * 2, at[1] + Math.sin(up) * 2, at[2] + Math.cos(see) * Math.cos(up) * 2, 1);
  }
  /** A hand at a place in the set. */
  reach(w, i, x, y, z, f, n, how) { palmAt(this.both[w], i, x + this.side, y, z + this.off, f, n, how); }
  /** An arm that points to a place in the set, no longer than it is. */
  point(w, i, x, y, z, e, hold = 'one') { if (e <= 0) return; const who = this.both[w], g = who.group.position, s = i ? 1 : -1, yaw = 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w), c = Math.cos(yaw), q = Math.sin(yaw), dx = x - g.x, dy = y - (g.y + who.leg + who.torso * 0.9), dz = z - g.z, l = Math.hypot(dx, dy, dz) || 1, r = Math.min(who.arms[i].long ?? who.leg * 0.9, 0.3) + (who.leg > 0.45 ? 0.12 : 0), v = [(c * dx - q * dz) / l, dy / l, (q * dx + c * dz) / l]; palmTo(who, i, s * who.wide * 0.9 + v[0] * r, who.torso * 0.86 + v[1] * r, Math.max(who.front * 0.6, 0.06 + v[2] * r), v, [0, -1, 0.2], { much: e, hold }); }

  /** Heads and shoulders go with the pendulum. `s` is how far it has swung, -1 to 1. */
  tick(w, s, e) { const who = this.both[w]; who.hips.position.x += 0.03 * s * e; who.body.rotation.z -= 0.1 * s * e; who.head.rotation.z -= 0.1 * s * e; }
  /** One finger up beside the shoulder, going to and fro like the pendulum. */
  finger(w, i, s, e, high = 1.02) { if (e <= 0) return; const who = this.both[w], q = i ? 1 : -1; palmTo(who, i, q * (who.wide + mix(0.13, 0.21, smooth((high - 1) / 0.25))) + 0.07 * s, who.torso * high, who.front + 0.08, [0.45 * s, 1, 0.05], [0, 0, 1], { much: e, hold: 'one' }); }
  /** The hands run up the air as the mouse climbs: `k` from 0, low, to 1, over the head. They stay out at the sides, so that the face is free. */
  climb(w, k, e) { if (e <= 0) return; const who = this.both[w], step = Math.sin(k * Math.PI * 7); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + mix(0.07, 0.2, smooth(k / 0.45))), who.torso * mix(0.42, 1.48, k) + 0.065 * step * s, who.front + mix(0.16, 0.05, k), [s * 0.12, 1, 0.25], [0, 0, 1], { much: e, hold: 'open' }); } who.body.rotation.x -= 0.05 * k * e; }
  /** And down again they flutter, and the knees give. */
  flutter(w, k, e, t) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + mix(0.21, 0.13, k)), who.torso * mix(1.4, 0.12, k), who.front + mix(0.05, 0.17, k), [s * 0.2, mix(0.6, -0.7, k), 0.7], [0, -1, 0.35], { much: e, hold: 'open' }); who.arms[i].hand.rotation.x += 0.35 * Math.sin(t * 17 + i * 2) * e; } squash(who, 1.1 * k * e); }
  up(w, e, high = 1.38, inner = 0.21) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(who, i, q * (who.wide + (i === w % 2 ? inner : 0.21)), who.torso * high, 0.05, [q * 0.4, 1, 0.1], [0, 0, 1], { much: e, hold: 'open' }); } }
  sing(w, t, words, late = 0) { for (const [, p, q] of words) if (t > p && t < q) speak(this.both[w], t + late, 0.8); }

  /** The lines of the whole song: { line 0 to 4, verse, from, to, words }. */
  song(step) { return (step.sings ??= (() => { const long = [3, 6, 4, 4, 3], out = []; let at = 0; for (let n = 0; n < 10; n += 1) { const words = step.words.slice(at, (at += long[n % 5])); out.push({ line: n % 5, verse: n < 5 ? 0 : 1, from: words[0][1], to: words.at(-1)[2], words }); } return out; })()); }
  /** One of them in the whole song; `me`: 0 the girl, 1 the boy, 2 grandmother. */
  together(w, t, me = w) {
    const who = this.both[w], step = this.step, B = step.beat, F0 = step.first, S = this.world.swing(this.clock), old = me === 2, big = old ? 0.6 : 1, [[, a1], [d0, d1], [e0]] = step.music, from = F0 + d0 * B, to = F0 + d1 * B, last = F0 + e0 * B, C = step.lastChord; look(who, 'open', 'smile');
    const hello = during(t, 0.25 + 0.2 * me, F0 - 0.1, 0.35); if (hello > 0) { wave(who, OUT[me % 2], t + me, hello); this.looks[w].push(['child', hello]); look(who, 'open', 'laugh'); }
    // The first bars, and the last ones: they step to the beat and clap.
    for (const [p, q] of [[F0, F0 + a1 * B - 0.35], [last - 0.1, C - 0.35]]) { const e = during(t, p - 0.2, q, 0.3); if (e <= 0) continue; this.tick(w, S, e * big); this.clap(w, t, e); this.looks[w].push(['child', e * 0.85]); look(who, 'open', 'laugh'); if (!old) for (let n = 0; n < 5; n += 1) this.land(w, t, p + (n + 1) * B, 0.05, 0.34); }
    if (old) { const e = during(t, from - 0.2, to - 0.2, 0.4); this.clap(w, t, e); this.tick(w, S, e * 0.7); if (e > 0.3) look(who, 'open', 'laugh'); this.looks[w].push([[-0.94, 1.1, -1.96 + this.off], e * 0.6]); }
    for (const l of this.song(step)) {
      const W = l.words, a = during(t, l.from - 0.28, l.to + 0.1, 0.3); if (a <= 0) continue; const on = (n) => W[n][1], v = l.verse; this.sing(w, t, W, me * 0.3); this.looks[w].push(['child', a * (l.line === 1 || l.line === 3 ? 0.35 : 0.8) * (me === 1 ? 0.85 : 1)]);
      if (l.line === 0 || l.line === 4) { const f = during(t, l.from - 0.28, on(2) - 0.05, 0.28), c = during(t, on(2) - 0.28, l.to + 0.1, 0.25); this.tick(w, S, a * big); this.finger(w, (me + v) % 2, S, f); if (v && !old) this.finger(w, (me + v + 1) % 2, S, f); this.clap(w, t, c, 0.76); if (c > 0.4) look(who, 'open', 'laugh'); this.land(w, t, on(2) + 0.04, 0.09 * big, 0.36); if (v) this.land(w, t, on(2) + 0.04 + B, 0.07 * big, 0.36); }
      if (l.line === 1) { const top = on(5) + 0.3; this.climb(w, smooth((t - on(2)) / (top - on(2))), a * (old ? 0.8 : 1)); look(who, 'open', 'laugh'); this.land(w, t, top + 0.12, 0.1 * big, 0.34); if (v && !old) this.whirl1(w, t, top + 0.1, l.to + 0.2); }
      if (l.line === 2) { const p = during(t, l.from - 0.28, on(3) - 0.02, 0.28), f = during(t, on(3) - 0.12, l.to + 0.14, 0.14); this.point(w, me === 2 ? 0 : 1, 0.8, 1.9, -2.5, p); this.finger(w, OUT[me % 2], 0, f, 1.3); look(who, f > 0.4 ? 'wide' : 'open', f > 0.4 ? 'laugh' : 'smile'); if (f > 0.3) this.looks[w].push(['child', f]); this.land(w, t, on(3) + 0.3, 0.12 * big, 0.4); }
      if (l.line === 3) { this.flutter(w, smooth((t - on(2)) / (l.to - on(2) - 0.1)), a * (old ? 0.7 : 1), t); look(who, 'open', 'laugh'); }
    }
    const end = during(t, C - (old ? 0.4 : 0.14), old ? this.end + 1 : C + 3.4, old ? 0.45 : 0.3); if (end > 0) { this.looks[w].push(['child', end * 0.9]); look(who, 'open', 'laugh'); if (me === 1) this.wide(w, end, 1.05 + 0.03 * Math.sin(t * 7)); else this.up(w, end * (old ? 0.85 : 1), old ? 1.12 : 1.4); if (me === 0) { this.land(w, t, C + 0.05, 0.12, 0.42); this.land(w, t, C + 0.9, 0.08, 0.36); } }
    const hit = t - this.world.touched(['girl', 'boy', 'dadi'][me]); if (hit > 0 && hit < 1.8) { const e = during(hit, 0, 1.7, 0.2); this.clap(w, t, e); look(who, 'open', 'laugh'); this.looks[w].push(['child', e]); this.hop(w, hit, 0.16, 0.11 * big); this.hop(w, hit, 0.72, 0.08 * big); }
  }
  /** Once round on the spot, for joy. */
  whirl1(w, t, from, to) { const k = clamp01((t - from) / (to - from)); if (k > 0 && k < 1) this.both[w].group.rotation.y += TAU * smooth(k); }
}

export class HallKids extends Folk {
  constructor(set, plan, T, E) { super(set, plan, T, E, TWO, true); near(this); this.back = new BackHair(this.both); }
  plot(plan, T, E) {
    this.T = T; this.E = E; const W = (n) => plan.steps[n - 1].words, up = W(3), { home } = plan.steps[0].at, one = W(4)[3][1], down = W(5), chord = plan.steps[6].lastChord, face = (w, yaw) => ({ ...SEE[w], yaw });
    this.ways = [0, 1].map((w) => { const l = 0.1 * w; return new Near([STAND[w],
      { from: T(1, home - 0.3 + l), to: T(1, home + 0.75 + l), at: TABLE_SIDE[w] },
      // They turn all of themselves to the clock when it climbs, and back to you when it is up there; and so again at each line.
      { from: T(3, up[1][1] + 0.05 + l), to: T(3, up[3][1] + 0.1 + l), at: face(w, w ? 0.95 : 1.05) }, { from: T(3, up[5][1] + 1.0 + l), to: T(3, up[5][1] + 1.6 + l), at: face(w, 0.62) },
      { from: T(4, 0.05 + l), to: T(4, 0.6 + l), at: face(w, w ? 0.75 : 0.8) }, { from: T(4, one + 0.55 + l), to: T(4, one + 1.05 + l), at: face(w, 0.5) },
      { from: T(5, 0.05 + l), to: T(5, 0.6 + l), at: face(w, w ? 0.75 : 0.8) }, { from: T(5, down[3][2] + 0.5 + l), to: T(5, down[3][2] + 1.05 + l), at: { ...face(w, 0.66), x: SEE[w].x + (w ? -0.1 : 0.05) } },
      { from: T(6, 0.15 + l), to: T(6, 1.0 + l), at: TABLE_SIDE[w] }, { from: T(7, 0.45 + l), to: T(7, 1.5 + l), at: SONG[w] }, { from: T(8, 0.5 + l), to: T(8, 1.6 + l), at: EVE[w] }].filter((q) => q)); });
    /** When they are down on their knees: [from, to] on the film's clock. */
    this.knees = [0, 1].map((w) => [[T(1, home + 0.7 + 0.16 * w), T(3, up[1][1] - 0.06)], [T(6, 1.0 + 0.12 * w), T(7, 0.4)], [T(8, 1.75 + 0.15 * w), T(8, plan.steps[7].at.out + 1.6 + 0.15 * w)], ...(w ? [[T(7, chord - 0.32), T(7, chord + 3.2), 0.24]] : [])]);
  }
  /** Where an arm would have to turn over from one frame to the next, it is led softly from how it was before (`a`) to how it is after (`b`). */
  raw(plan, i, t) {
    this.back.show(plan.steps[i].act === 'whole'); const soft = (this.soft ??= this.turns(plan))[i]?.find(([a, b]) => t > a && t < b); if (!soft) { super.raw(plan, i, t); return; }
    const [a, b] = soft, arms = this.both.flatMap((who) => who.arms.flatMap((m) => [m.shoulder, m.elbow, m.hand])), take = (at) => { super.raw(plan, i, at); return arms.map((o) => o.quaternion.clone()); }, from = take(a), to = take(b), k = smooth((t - a) / (b - a)); super.raw(plan, i, t); arms.forEach((o, n) => o.quaternion.slerpQuaternions(from[n], to[n], k));
  }
  turns(plan) { const s = plan.steps[6], [, [d0, d1]] = s.music, x = s.first + d0 * s.beat, y = s.first + d1 * s.beat; return { 6: [[s.first - 0.42, s.first - 0.14], [x + 0.28, x + 0.62], [y - 1.0, y - 0.45]] }; }
  down(w, clock) { return Math.max(...this.knees[w].map(([a, b, deep = 1]) => deep * after(clock, a, 0.6) * (1 - after(clock, b, 0.42)))); }
  /** Under all acts, after the weight goes from foot to foot: whoever kneels, kneels. */
  alive(w, clock) { super.alive(w, clock); const e = this.down(w, clock), who = this.both[w]; if (e > 0) { const s = who.hips.position.x; kneel(who, e); who.hips.position.x = mix(s, s * 0.7, e); } }
  /** Nobody hops on their knees: they bob. */
  hop(w, t, from, high, over) { const e = this.down(w, this.clock); if (e < 0.05) { super.hop(w, t, from, high, over); return; } const k = (t - from) / (over ?? 0.4); if (k > 0 && k < 1) this.both[w].body.position.y += (high ?? 0.09) * 0.45 * 4 * k * (1 - k) * e; }
  /** While the cards are up they play, look at the cards and at you, and jump for joy when it is right. */
  won(step, t) {
    if (!step.game?.cards) return; const E = this.turn, R = this.world.won(this.i), wait = during(t, E - 0.1, Math.min(R, this.end) + 0.3, 0.4); if (wait > 0) this.play(t, wait);
    this.both.forEach((who, w) => { this.looks[w].push([[this.world.cards() - this.side, 1.85, -1.5], during(t, E + 0.3 + 0.2 * w, Math.min(R, E + 2.6 + 0.4 * w), 0.4) * 0.75]); if (R === Infinity) return; const joy = during(t, R + 0.08 * w, R + 2.2, 0.25); if (joy <= 0) return; look(who, 'open', 'laugh'); this.looks[w].push(['child', joy]); if (w) this.clap(w, t, joy); else this.up(w, joy); this.hop(w, t, R + 0.2 + 0.12 * w, 0.1); this.hop(w, t, R + 0.86 + 0.12 * w, 0.07); });
  }

  /** They wave to you; out of the hole comes a nose: they point, and hush; it runs to the table: they run too, kneel, and wave to it. */
  do_hello(step, t) {
    const { nose, out, home } = step.at, [girl, boy] = this.both; this.play(t, 0); for (const w of [0, 1]) { this.looks[w].push(['child', Math.max(1 - after(t, nose + 0.12 * w, 0.4), during(t, home + 2.3 + 0.5 * w, home + 3.7 + 0.5 * w, 0.4))]); look(this.both[w], 'open', t < nose || t > home + 0.6 ? 'laugh' : 'smile'); }
    wave(girl, OUT[0], t + 0.4, during(t, -0.6, nose + 0.1, 0.4)); wave(boy, OUT[1], t, during(t, 0.15, nose + 0.3, 0.4));
    const see = during(t, nose + 0.25, out + 0.4, 0.3); if (see > 0.3) for (const who of this.both) look(who, 'wide', 'oh'); this.reach(1, 1, -0.72, this.star.y + 0.32, -2.1, [0.7, -0.35, 0.3], [0, -1, 0], { much: see, hold: 'one' }); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(girl, i, s * 0.05, girl.torso * 0.66, girl.front + 0.09, [-s * 0.12, 1, 0.1], [-s, 0, 0.1], { much: see, hold: 'soft' }); } this.hop(1, t, out + 0.05, 0.07);
    for (const w of [0, 1]) { const who = this.both[w], e = during(t, home + 1.1 + 0.2 * w, this.end + 3, 0.4); wave(who, OUT[w], t + w, during(t, home + 1.3 + 0.35 * w, home + 3.4 + 0.4 * w, 0.4)); this.clap(w, t, during(t, home + 3.5 + 0.4 * w, this.end + 3, 0.4) * 0.9, 0.68); who.head.rotation.z += 0.09 * Math.sin(t * 2.4 + w) * e; }
  }

  /** "Hickory", "dickory": they go left and right with the pendulum, a finger ticking; "dock": a clap. Then again to the meaning, smaller. */
  do_tick(step, t) {
    const [a, b, c] = step.words, [m0, m1] = step.again, S = this.world.swing(this.clock), end = this.turn; for (const w of [0, 1]) {
      const who = this.both[w]; look(who, 'open', 'smile'); this.tick(w, S, during(t, 0.05, end + 0.3, 0.4) * (t < step.songEnds ? 1 : 0.75)); this.looks[w].push(['child', during(t, c[1], c[1] + 1.3, 0.3)], [[0.8, 1.6, -2.5 + this.off], during(t, 0, b[1], 0.4) * 0.45 * (w ? 1 : 0.4)]);
      this.finger(w, OUT[w], S, Math.max(during(t, a[1] - 0.35, c[1] - 0.05, 0.3), during(t, m0, m1 + 0.3, 0.4)));
      const near = Math.abs(t - c[1] - 0.06), clap = during(t, c[1] - 0.34, c[1] + 1.35, 0.26); for (const i of [0, 1]) { const q = i ? 1 : -1, gap = 0.02 + 0.13 * smooth(Math.min(near, Math.abs(t - c[1] - 0.86)) / 0.26); palmTo(who, i, q * gap, who.torso * 0.74, who.front + 0.14, [-q * 0.1, 1, 0.3], [-q, 0, 0], { much: clap, hold: 'flat' }); }
      if (clap > 0.4) look(who, 'open', 'laugh'); this.hop(w, t, c[1] - 0.12, 0.08, 0.3); this.sing(w, t, step.words, w * 0.4);
    }
  }

  /** "The mouse": they start and jump up; "ran up": they turn to the clock and their hands run up the air with it; "the clock": they turn back to you, arms high. */
  do_up(step, t) {
    const [, mouse, , up, , clock] = step.words, [m0] = step.again, top = clock[1] + 0.8, end = this.turn; for (const w of [0, 1]) {
      const who = this.both[w]; look(who, t < up[1] ? 'wide' : 'open', t < up[1] ? 'oh' : 'laugh'); this.climb(w, smooth((t - up[1]) / (top - up[1])), during(t, up[1] - 0.2, top + 0.35, 0.3)); squash(who, 0.7 * during(t, mouse[1], mouse[1] + 0.4, 0.15)); this.hop(w, t, top + 0.12 + 0.1 * w, 0.1);
      this.up(w, during(t, top + 0.1, top + 1.15 + 0.2 * w, 0.3), 1.38, w ? 0.21 : 0.09); this.hop(w, t, top + 0.72 + 0.1 * w, 0.07); this.looks[w].push(['child', during(t, top + 0.35 + 0.2 * w, Math.max(m0, top + 1.6), 0.35) * 0.9]);
      // The meaning: he points to it, up there; she waves up to it, and claps.
      const show = during(t, Math.max(m0, top + 1.0), end + 0.2, 0.4); if (w) this.point(1, 1, 0.55, 2.5, -2.5, show); else this.wave1(0, 1, t, during(t, Math.max(m0, top + 1.1), end - 0.6, 0.35)); this.looks[w].push(['child', during((t * 0.4 + w * 0.5) % 1, 0.45, 0.95, 0.12) * show * 0.8]); this.sing(w, t, step.words, w * 0.4);
    }
  }
  /** A wave with a high arm, out at the side. */
  wave1(w, i, t, e) { wave(this.both[w], i, t, e); }

  /** They listen, finger to the clock; "ONE": they start, and jump; then one finger goes up, for you. */
  do_one(step, t) {
    const [, clock, , one] = step.words, hit = one[1], end = this.turn; for (const w of [0, 1]) {
      const who = this.both[w], start = during(t, hit - 0.02, hit + 0.75, 0.12), f = during(t, hit + 0.65 + 0.12 * w, end + 0.3, 0.3); look(who, start > 0.3 ? 'wide' : 'open', start > 0.3 ? 'oh' : t > hit ? 'laugh' : 'smile');
      if (w) this.point(1, 1, 0.8, 2.0, -2.45, during(t, 0.2, hit - 0.05, 0.3)); else { const e = during(t, 0.1, hit - 0.05, 0.3); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * 0.045, who.torso * 0.62, who.front + 0.1, [-s * 0.15, 1, 0.1], [-s, 0, 0.1], { much: e, hold: 'soft' }); } }
      this.tick(w, this.world.swing(this.clock), 0.6 * (1 - start)); this.wide(w, start, 0.95); this.hop(w, t, hit + 0.02, 0.13, 0.42); who.body.rotation.x -= 0.1 * start;
      const beat = Math.sin((t - hit) * 7.85 / 2); this.finger(w, OUT[w], 0.35 * beat, f, 1.28); this.looks[w].push([[0.8, 2.0, -2.5 + this.off], during(t, clock[1] - 0.6, hit, 0.3) * 0.6], ['child', during(t, hit + 0.7 + 0.15 * w, end + 0.3, 0.3) * 0.92]); this.land(w, t, hit + 1.55 + 0.1 * w, 0.07); this.sing(w, t, step.words, w * 0.4);
    }
  }

  /** Down it runs: their hands flutter down with it, their knees give; then they point to it, on the rug, and laugh. */
  do_down(step, t) {
    const [, , ran, dn] = step.words, land = dn[2], end = this.turn; for (const w of [0, 1]) {
      const who = this.both[w]; look(who, t < ran[1] ? 'wide' : 'open', t < ran[1] ? 'smile' : 'laugh'); this.up(w, during(t, 0.1, ran[1] + 0.1, 0.25), 1.3); this.flutter(w, smooth((t - ran[1]) / (land - ran[1])), during(t, ran[1] - 0.1, land + 0.3, 0.25), t);
      this.hop(w, t, land + 0.35 + 0.12 * w, 0.09); const show = during(t, land + 0.4, end + 0.2, 0.35); if (w) this.point(1, 1, 0.3, 0.55, -2.1, show); else this.clap(0, t, show, 0.7); this.looks[w].push(['child', during(t, land + 0.7 + 0.4 * w, end, 0.35) * during((t * 0.42 + w * 0.4) % 1, 0.1, 0.7, 0.12) * 0.9]); this.sing(w, t, step.words, w * 0.4);
    }
  }

  /** On their knees round the table again; they go with the pendulum; grandmother comes, and they laugh to her and show her who is here. */
  do_tock(step, t) {
    const [a, b, c] = step.words, S = this.world.swing(this.clock), end = this.turn, p = this.world.who(), come = during(t, c[1] + 0.9, end + 0.4, 0.4); for (const w of [0, 1]) {
      const who = this.both[w]; look(who, 'open', 'laugh'); this.tick(w, S, during(t, 0.1, c[1] + 1.2, 0.4)); this.finger(w, OUT[w], S, during(t, a[1] - 0.2, c[1] - 0.05, 0.3)); this.clap(w, t, during(t, c[1] - 0.28, c[1] + 1.1, 0.25), 0.68); this.hop(w, t, c[1] - 0.2, 0.08, 0.3);
      if (p) this.looks[w].push([[p.x, p.y + 1.35, p.z + this.off], come * during(t, c[1] + 0.9 + 0.2 * w, c[1] + 2.4 + 0.4 * w, 0.35) * 0.85]); if (w) wave(who, 1, t, come * during(t, c[1] + 1.1, c[1] + 2.6, 0.35)); else { const e = during(t, c[1] + 1.2, end + 0.2, 0.35); palmTo(who, 1, who.wide + 0.16, who.torso * 0.6, 0.26, [0.35, 0.05, 0.9], [0, 0.95, 0.3], { much: e, hold: 'give' }); } if (w) this.clap(1, t, during(t, c[1] + 2.6, end + 0.3, 0.35), 0.68);
      this.looks[w].push(['child', during(t, c[1], c[1] + 0.9, 0.25) * 0.8 + during(t, c[1] + 2.6 + 0.3 * w, end, 0.35) * 0.7]); this.sing(w, t, step.words, w * 0.4);
    }
  }

  /** All together: each line with its act; in the long music they whirl round hand in hand; the last pose stands on the last chord. */
  do_whole(step, t) {
    this.play(t, during(t, step.lastChord + 3.0, this.end + 2, 0.5)); for (const w of [0, 1]) this.together(w, t); const B = step.beat, [, [d0, d1]] = step.music, from = step.first + d0 * B - 0.1, to = step.first + d1 * B - 0.15, e = during(t, from, to, 0.7); if (e <= 0) return;
    const k = clamp01((t - from) / (to - from)), run = 0.22 * smooth(k) + 0.78 * k; this.both.forEach((who, w) => { const g = who.group, a = (w ? Math.PI : 0) + TAU * WHIRL.turns * run, x = WHIRL.x + Math.cos(a) * WHIRL.r, z = WHIRL.z + Math.sin(a) * WHIRL.r; g.position.x = mix(g.position.x, x, e); g.position.z = mix(g.position.z, z, e); const to_ = Math.atan2(-Math.cos(a), -Math.sin(a)), yaw = g.rotation.y; g.rotation.y = yaw + wrap(to_ - yaw) * e; stride(who, TAU * WHIRL.r * WHIRL.turns * run, TAU * WHIRL.r * WHIRL.turns, w ? -1 : -1, 0, e); who.body.rotation.x -= 0.17 * e; g.position.y += 0.035 * Math.abs(Math.sin(this.count(t) * Math.PI)) * e; look(who, 'open', 'laugh'); this.looks[w].push(['other', e]); });
    this.join(e, 0.02);
  }

  /** Evening: they wave; the mouse goes home with its last crumb; they stretch and yawn, and wave good night. */
  do_bye(step, t) {
    const { hole, night: bed } = step.at, end = this.end, gold = this.world.won(this.i), [girl, boy] = this.both; this.play(t, during(t, this.turn, bed - 0.4, 0.5) * 0.9); for (const w of [0, 1]) {
      const who = this.both[w]; look(who, 'open', 'laugh'); wave(who, 0, t + w, during(t, 0.1 + 0.2 * w, 1.7, 0.35)); this.looks[w].push(['child', Math.max(1 - after(t, 1.8 + 0.3 * w, 0.4), during(t, hole + 1.6 + 0.4 * w, this.turn, 0.4), during(t, end - 2.6, end + 1, 0.4))]);
      wave(who, 1, t + w * 0.4, during(t, hole + 0.2 + 0.2 * w, hole + 2.0, 0.35)); if (gold < Infinity) { const joy = during(t, gold + 0.1, gold + 2.6, 0.3); this.looks[w].push([[0.8, 1.3, -2.5 + this.off], joy * 0.8]); if (w) this.clap(1, t, joy); else this.up(0, joy); this.hop(w, t, gold + 0.25 + 0.1 * w, 0.09); }
      // A big yawn, arms wide and high, no hand before the mouth.
      const yawn = during(t, bed + 0.3 + 1.1 * w, bed + 2.0 + 1.1 * w, 0.45); if (yawn > 0) { this.up(w, yawn, 1.25); who.body.rotation.x -= 0.1 * yawn; if (yawn > 0.35) { look(who, 'shut', 'oh'); who.face.want.jaw = 0.75 * yawn; } } wave(who, 1, t + w * 0.5, during(t, bed + 2.2 + 0.9 * w, end + 2, 0.35)); if (t > bed + 2.4) who.head.rotation.z += 0.1 * Math.sin(t * 1.5) * (w ? -1 : 1);
    }
    void girl; void boy;
  }
}

/* ------------------------------------------------------------ grandmother -- */

const DADI = [{ pieces: 0.6, leg: 0.55, torso: 0.47, head: 0.205, wide: 0.176, arm: 0.45, dress: 'saree', hair: 'bun', bangles: true, skin: '#b9845f', locks: '#e4e0da', top: '#f2e6cc', blouse: '#8f2f2b', ribbon: '#ffb13d', shoe: '#8a5230', shoes: 'sandal', bindi: '#b3202a', earrings: '#e2b04a', brows: '#b5aea6', glasses: '#4a3626', seed: 7.3,
  face: { shades: 'faceGrown', lash: 0.6, eye: 0.17, slant: -0.05, brow: 0.026, arch: 0.07, nose: 0.14, noseWide: 0.085, jaw: 0.14, cheek: 0.1, lips: 0.036, lip: '#a34d49', long: 1.0, fineHair: 1.6, wisps: 6, softLips: true } }];
const ROAD = { out: { x: 3.7, z: -3.95, yaw: -1.4 }, in: { x: 1.98, z: -2.6, yaw: -0.42 }, lamp: { x: 2.22, z: -2.62, yaw: 0.75 } };

export class Dadi extends Folk {
  constructor(set, plan, T, E) { super(set, plan, T, E, DADI, true); near(this, 0.036); this.who = this.both[0]; }
  plot(plan, T, E) { const c = plan.steps[5].words[2][1]; this.T = T; this.E = E; this.come = T(6, -0.1); this.ways = [new Way([ROAD.out, { from: this.come, to: T(6, c + 0.85), by: [[2.75, -3.8], [2.16, -3.3]], at: ROAD.in }, { from: T(8, 1.2), to: T(8, 2.3), at: ROAD.lamp }, { from: T(8, 4.2), to: T(8, 5.0), at: { ...ROAD.lamp, yaw: -0.5 } }])]; }
  /** Is she here at all? */
  here(clock) { return clock > this.come + 0.05; }
  raw(plan, i, t) {
    const step = this.step = plan.steps[i]; this.side = this.set.position.x; this.off = this.set.position.z; this.turn = step.yours?.[this.world.lang()] ?? step.yours?.en ?? step.length; this.t = t; this.i = i; this.end = step.length; const c = this.clock = this.world.clock(i, t), who = this.who; this.star = this.world.head(i, t); this.open(); rest(who); who.group.visible = this.here(c); if (!who.group.visible) return;
    this.moving[0] = goAlong(who, this.ways[0].at(c)); this.alive(0, c); breathe(who, c); blink(who, c * 0.86 + 0.7, 'soft'); look(who, 'open', 'smile'); this.acts(step, t, c); this.close();
  }
  acts(step, t, c) {
    const { T, E, who } = this, dock = T(6, this.world.dock()), put = E(6, 2.4), n = step.act, holds = 1 - after(c, put + 0.45, 0.3), gone = this.plateOn = c > put + 0.5;
    // She carries the plate before her; sees who sits on the table: her brows go up, she leans back, a hand goes to her heart; then she laughs. Then the plate goes on the little stool.
    const oh = during(c, dock + 1.15, dock + 2.5, 0.25), down = during(c, put - 0.35, put + 0.95, 0.35); if (holds > 0) { palmTo(who, 0, -0.1, who.torso * 0.56, who.front + 0.17, [0.5, 0.05, 0.85], [0, 1, 0], { much: holds, hold: 'give' }); palmTo(who, 1, 0.12, who.torso * 0.56, who.front + 0.17, [-0.5, 0.05, 0.85], [0, 1, 0], { much: holds, hold: 'give' }); }
    if (oh > 0) { palmTo(who, 1, 0.02, who.torso * 0.8, who.front * 1.05, [-1, 0.35, 0], [0, 0, -1], { much: oh, hold: 'flat' }); who.body.rotation.x -= 0.09 * oh; look(who, 'wide', 'oh'); } if (c > dock + 2.4 && c < T(7, 0.2)) { look(who, 'open', 'laugh'); who.body.rotation.x += 0.025 * Math.sin(t * 9) * during(c, dock + 2.4, dock + 4.2, 0.4); }
    if (down > 0) { this.reach(0, 0, SIDE.x + 0.07, 0.3 + SIDE.h + 0.05, SIDE.z + 0.06, [-0.6, 0, 0.8], [0, 1, 0], { much: down, hold: 'give' }); who.body.rotation.x += 0.16 * down; who.body.rotation.y -= 0.3 * down; this.looks[0].push([[SIDE.x, 0.85, SIDE.z + this.off], down]); }
    this.looks[0].push(['child', Math.max(during(c, dock + 3.0, dock + 4.6, 0.4), 0.8 * during((c * 0.11) % 1, 0.25, 0.65, 0.08) * (n === 'tock' && t < this.turn ? 0 : 1))]);
    if (n === 'tock' && t > this.turn) { const R = this.world.won(this.i), e = during(c, put + 1.1, E(6, -0.4), 0.4); this.clap(0, t, R < Infinity ? during(t, R, this.end + 0.4, 0.3) : e * during((t * 0.2) % 1, 0.1, 0.8, 0.1)); if (R < t) look(who, 'open', 'laugh'); }
    if (n === 'whole') { this.together(0, t, 2); }
    if (n === 'bye') { const light = during(t, 2.3, 3.9, 0.45), g = this.world.won(this.i); this.reach(0, 1, LAMP.x - 0.1, LAMP.y + 1.12, LAMP.z + 0.1, [0.7, 0.2, 0.3], [0, -0.4, 0.8], { much: light, hold: 'sweet' }); this.looks[0].push([[LAMP.x, LAMP.y + 1.1, LAMP.z + this.off], light], ['child', during(t, 4.6, this.turn, 0.4)]); wave(who, 0, t, Math.max(during(t, 5.0, 7.0, 0.4), during(t, this.end - 3.6, this.end + 2, 0.4))); if (t > this.end - 3.6) this.looks[0].push(['child', 1]); if (g < t) this.clap(0, t, during(t, g, g + 2.4, 0.3)); }
    void gone;
  }
}
