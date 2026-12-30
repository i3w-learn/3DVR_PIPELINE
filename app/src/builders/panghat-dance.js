/**
 * ALL TOGETHER and BYE-BYE of "Jack and Jill" (steps 7 and 8).
 *
 * They fetch the old pail, the water the class has won is poured into it, and then the whole
 * rhyme is played twice: first on the spot, with hands and feet, so that every child in the
 * class can do it with them; then for real, up the stone steps to the well, and down the hill
 * again, this time on purpose, side by side and laughing. Between the two they whirl round
 * hand in hand. In the golden evening they throw the full pail over the little tree.
 *
 * Every second comes from the words and the music of the clip (`tunes`).
 */
import { palmTo, squash, wave } from './jadu-folk.js';
import { CATCHES, Players } from './panghat-acts.js';
import { BROWS, LINES } from './panghat-fall.js';
import { after, during, look } from './panghat-kids.js';
import { HANGS } from './panghat-pail.js';
import { RIM } from './panghat-well.js';
import { PATH, STEPS, TAU, TOP, V, WELL, YOUNG, land, mix, smooth } from './panghat-stuff.js';

/** Where they stand in the meadow, the pail between them; behind them, on the right, the little tree and the hill. */
export const FRONT = [{ x: -1.6, z: -2.3, turn: 0.12 }, { x: -0.88, z: -2.3, turn: -0.16 }], MID = { x: -1.24, z: -2.34 };
const SEAT = 0.115, TREETOP = [YOUNG.x, land(YOUNG.x, YOUNG.z) + 0.62, YOUNG.z + 0.05], spot = (s) => { const p = PATH.at(s, 0); return [p.x, p.z]; }, Q = new THREE.Quaternion(); void Q; void V;
/** The water over the little tree: how it flies (see `Arc` in panghat-flight.js), and when it leaves the pail in step 8. */
export const POUR = { from: V(MID.x + 0.05, 1.02, MID.z - 0.42), to: V(TREETOP[0], TREETOP[1] + 0.1, TREETOP[2]), high: 1.2, long: 1.15, runs: 0.55, bow: [YOUNG.x - 0.1, 1.75, -4.9, 2.3, 2.3] }, THROW = 5.45;

export class Dancers extends Players {
  /** The great seconds of step 7. */
  tunes() {
    return (this.tune ??= (() => { const s = this.plan.steps[6], L = s.lines, m = s.at.music, w = (l, n) => L[l].words[n][0], shift = w(4, 0) - this.plan.steps[1].lines[0].words[0][0]; return { sway: m[0], hill: w(0, 6), wet: w(1, 5), fell: w(2, 1), broke: w(2, 4), crown: w(2, 6), jill: w(3, 1), tumble: w(3, 3), afters: w(3, 4), up: L[3].to - 0.6, ring: [m[1][0] + 0.15, m[1][0] + 3.65], shift, hill2: w(4, 6), wet2: w(5, 5), slip: w(6, 1) - 0.34, land2: w(6, 6), tumble2: w(7, 3), after2: w(7, 4), out: m[2][0], chord: s.at.chord, ends: s.at.ends, L }; })());
  }
  /** Their way in steps 7 and 8. */
  more(w) {
    const u = this.tunes(), T = (t) => this.T(7, t), S = (n) => STEPS[n].s, o = u.shift, a = 6.68, b = 5.93, top = 8.8, along = (s0, s1, l) => l.map((v) => (v - s0) / (s1 - s0)), beats = [0.76, 1.1, 1.42, 1.68, 1.93, 2.24, 2.55].map((t) => T(t + o)), [r0, r1] = u.ring, ring = { from: T(r0), to: T(r1), ring: { x: MID.x, z: FRONT[0].z, turns: 1.5 }, at: { ...FRONT[1 - w], turn: FRONT[w].turn } }, go = r1 + 0.05;
    return w === 0 ? [
      { from: T(0.3), to: T(1.75), via: [[-2.15, -2.5]], at: FRONT[0], n: 4 }, ring, { from: T(go), to: T(0.48 + o), via: [[-0.2, -2.92], spot(6.0)], at: { x: spot(a)[0], z: spot(a)[1], turn: 0.62 }, n: 6 },
      { from: T(0.5 + o), to: T(2.62 + o), path: [a, top], turn: -0.5, on: along(a, top, [S(6), S(7), S(8), S(10), S(11) + 0.03, S(12), top]), times: beats }, { from: T(2.62 + o), to: T(2.95 + o), at: { x: 0.5, z: -4.98, turn: 0.1 }, hop: 0.17 },
      { from: T(u.wet2 + 0.75), to: T(u.slip - 0.12), at: { x: LINES[0].from[0], z: LINES[0].from[1], turn: -0.3 }, n: 3 }, { from: T(u.slip + 0.9), to: T(u.slip + 0.92), at: { x: -2.68, z: -2.68, turn: 0.42 }, n: 1 }, { from: T(u.out + 0.3), to: T(u.out + 2.0), via: [[-2.1, -2.45]], at: FRONT[0], n: 4 },
    ] : [
      { from: T(0.12), to: T(1.62), via: [[-1.45, -2.3]], at: FRONT[1], n: 4 }, ring, { from: T(go + 0.3), to: T(0.48 + o), via: [[-0.95, -2.5], spot(5.1)], at: { x: spot(b)[0], z: spot(b)[1], turn: 0.62 }, n: 5 },
      { from: T(0.5 + o), to: T(3.3 + o), path: [b, S(12)], turn: -0.4, on: along(b, S(12), CATCHES[0]), times: CATCHES[1].map((t) => T(t + o)) }, { from: T(3.3 + o), to: T(3.66 + o), at: { x: 1.12, z: -4.93, turn: -0.1 }, hop: 0.14 },
      { from: T(u.wet2 + 0.7), to: T(u.slip - 0.05), at: { x: LINES[1].from[0] + 0.1, z: LINES[1].from[1], turn: -0.2 }, n: 3 }, { from: T(u.slip + 0.99), to: T(u.slip + 1.01), at: { x: -2.06, z: -2.66, turn: 0.2 }, n: 1 }, { from: T(u.out + 0.25), to: T(u.out + 1.95), via: [[-1.5, -2.4]], at: FRONT[1], n: 5 },
    ];
  }

  /** Where the pail is in steps 7 and 8, and the crown. */
  danced(step, t, p) {
    const { pail, end, crown } = p, G = land(MID.x, MID.z) + HANGS + 0.01; Object.assign(end, { pail: 0 }); Object.assign(crown, { jack: 1, x: LINES[0].to[0], y: 1.42, z: LINES[0].to[1] + 0.3, spin: 4, gap: 0.62 });
    if (step.act === 'together') { const u = this.tunes(), lies = this.flung(9), k = smooth((t - 1.4) / 0.62), j = t - u.wet; Object.assign(pail, lies, { x: mix(lies.x, MID.x, k), y: mix(lies.y, G, k) + 0.12 * Math.sin(Math.PI * k), z: mix(lies.z, MID.z, k), swing: mix(lies.swing, TAU, smooth(k * 1.7)) + (j > 0 ? 0.1 * Math.sin(j * 13) * Math.exp(-j * 2.4) : 0), yaw: mix(lies.yaw, 0.15, k), full: after(t, 2.85, 0.75) }); crown.hands = during(t, u.broke - 0.12, u.tumble + 0.35, 0.2); return p; }
    const back = during(t, 4.75, THROW - 0.02, 0.3), fling = during(t, THROW - 0.28, THROW + 0.75, 0.26); Object.assign(pail, { x: MID.x, y: G, z: MID.z, yaw: 0.15, two: during(t, 4.05, 6.75, 0.3), swing: TAU - 0.55 * back * (1 - fling) + 1.3 * fling, full: 1 - after(t, THROW - 0.04, 0.22) }); return p;
  }
  /** How much the little tree nods: the water has come. */
  waters(t) { const s = t - THROW - 0.95; return this.step?.act === 'bye' && s > 0 ? smooth(s / 0.15) * Math.exp(-s * 1.1) : 0; }

  /* ------------------------------------------- what bodies can do here -- */

  /** Down on the grass, the legs in front: `e` how far. */
  plop(w, t, e, wide = 0) {
    if (e <= 0) return; this.low[w] = (this.both[w].leg - SEAT) * e; this.sits[w] = e; this.over(w, e, (who) => {
      const q0 = w ? -1 : 1; who.hips.position.set(0, SEAT, 0); who.hips.rotation.set(-0.3, 0, 0); who.body.position.set(0, 0, 0); who.body.rotation.set(0.2, 0, 0.05 * Math.sin(t * 2.6 + w)); who.head.rotation.set(0.02, 0, 0); who.swing.rotation.set(0, 0, 0); who.feet.forEach((o, i) => { const q = i ? 1 : -1, own = i === w ? 1 : 0; o.x = q * 0.045; o.z = mix(0.335, 0.265, own); o.y = mix(0, 0.035, own) + 0.03 * Math.max(0, Math.sin(t * 5 + i * Math.PI)) * wide; o.tip = -1; }); void q0;
      for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(who, i, q * (who.wide + 0.13), who.torso * 0.03, 0.12, [q * 0.6, -0.35, 0.8], [0, -1, 0.1], { hold: 'open' }); }
    });
  }
  /** Up and down on the spot as one marches: a knee for every half beat. */
  march(w, t, from, e) { if (e <= 0) return; const who = this.both[w], a = ((t - from) / 0.375) * Math.PI; who.feet.forEach((f, i) => { const k = Math.max(0, Math.sin(a + (i ? 0 : Math.PI))) * e; f.y += 0.13 * k; f.z += 0.07 * k; f.tip += 0.3 * k; }); who.hips.position.y -= 0.012 * Math.abs(Math.cos(a)) * e; who.body.rotation.z += 0.045 * Math.sin(a) * e; for (const i of [0, 1]) { const q = i ? 1 : -1, s = Math.sin(a) * q; palmTo(who, i, q * (who.wide + 0.09), who.torso * (0.62 - 0.26 * s), 0.17 - 0.12 * s, [q * 0.1, 0.75, 0.6], [-q, 0, 0.1], { much: e, hold: 'fist' }); } }
  /** Pulling a rope that is not there, hand over hand. */
  mimes(w, t, from, e) { if (e <= 0) return; const who = this.both[w], a = ((t - from) / 0.375) * Math.PI, s = Math.sin(a); for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(who, i, q * 0.05, who.torso * (0.78 + 0.32 * s * q), 0.25, [-q * 0.45, 0.6, 0.45], [-q * 0.7, 0, 0.5], { much: e, hold: 'stick' }); } squash(who, 0.5 * Math.abs(s) * e); who.body.rotation.x -= 0.05 * e; who.body.rotation.z += 0.05 * s * e; }
  /** Both hands in the other's hands, and round. */
  whirl(t, e, from) { if (e <= 0) return; for (const w of [0, 1]) { const who = this.both[w], b = Math.abs(Math.sin(((t - from) / 0.375) * Math.PI)); who.body.rotation.x -= 0.13 * e; who.hips.position.y += 0.025 * b * e; who.hips.position.z -= 0.03 * e; for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(who, i, q * 0.17, who.torso * 0.86 + 0.02 * b, 0.35, [-q * 0.1, 0.1, 1], [0, w ? 1 : -1, 0.1], { much: e, hold: 'grab' }); } } }
  /** Both have the pail between them, `up` and `fore` from where it stands. */
  heave(e, up, fore) { if (e <= 0) return; this.between(e, up, fore); }
  /** Whoever is touched jumps and throws up the arms. */
  answers(t) { for (const p of this.world.touches?.() ?? []) { const s = t - p.at; if (s < 0 || s > 1.8) continue; for (const w of p.what === 'tree' ? [0, 1] : [p.what]) { const e = during(s, 0.02, 1.6, 0.22); for (const i of [0, 1]) this.hurrah(w, i, t, e); this.jump(w, s, 0.62, 0.14, 0.44); this.jump(w, s, 1.16, 0.1, 0.38); this.looks[w].push(['child', e]); this.laugh(w, e); } } }

  /* ---------------------------------------------------------- the acts -- */

  /** All together: twice through the whole rhyme. */
  do_together(step, t) {
    const u = this.tunes(), { L } = u, [him, her] = this.both, P = this.props, idle = after(t, u.chord + 2.6, 0.8); this.play(t, [idle, idle]); for (const w of [0, 1]) { this.looks[w].push(['child', 1]); look(this.both[w], 'open', 'laugh'); }
    // They run to the front; he sets the pail up between them, and water comes into it.
    const takes = during(t, 1.18, 2.2, 0.24); if (takes > 0) { him.body.rotation.x += 0.2 * takes; him.body.rotation.y += 0.35 * takes; this.late.push(() => this.hand(0, 1, [P.pail.x, P.pail.y, P.pail.z], [0.3, -1, 0.1], [0, 0, -1], { much: takes, hold: 'stick', along: 0.42 })); }
    this.hurrah(1, 1, t, during(t, 1.4, 2.3, 0.25)); const pours = during(t, 2.15, 3.55, 0.3); for (const w of [0, 1]) { this.looks[w].push([[MID.x, 0.85, MID.z + 0.1], pours * 0.75]); if (pours > 0.4) look(this.both[w], 'open', t < 2.9 ? 'gasp' : 'laugh'); } this.clap(1, t, during(t, 2.75, 3.6, 0.25)); for (const i of [0, 1]) this.hurrah(0, i, t, during(t, 2.85, 3.6, 0.22));
    // The music begins: they sway and clap.
    const sway = during(t, u.sway[0] - 0.05, u.sway[1] - 0.02, 0.3); for (const w of [0, 1]) { const who = this.both[w], a = ((t - u.sway[0]) / 0.75) * Math.PI; this.clap(w, t, sway); who.hips.position.x += 0.045 * Math.sin(a) * sway; who.body.rotation.z -= 0.09 * Math.sin(a) * sway; who.head.rotation.z += 0.06 * Math.sin(a) * sway; who.hips.position.y -= 0.022 * Math.abs(Math.cos(a)) * sway; }
    // 1. Jack … and Jill … march UP the HILL: there it is!
    const goes = during(t, L[0].from - 0.12, u.hill - 0.2, 0.22), there = during(t, u.hill - 0.3, L[1].from + 0.02, 0.22), top = [WELL.x, TOP + 0.9, WELL.z]; for (const w of [0, 1]) { this.march(w, t, L[0].from, goes); this.looks[w].push([top, there * 0.5]); this.jump(w, t, u.hill + 0.34 + 0.05 * w, 0.1, 0.36); } this.point(0, 1, top, there); this.point(1, 1, top, there); this.hurrah(0, 0, t, during(t, L[0].from - 0.1, L[0].from + 0.5, 0.18)); this.hurrah(1, 1, t, during(t, L[0].words[2][0] - 0.1, L[0].words[2][0] + 0.5, 0.18));
    // To fetch a pail of WATER: hand over hand, and it leaps out of the pail.
    for (const w of [0, 1]) this.mimes(w, t, L[1].from, during(t, L[1].from - 0.05, u.wet - 0.08, 0.2)); const wet = during(t, u.wet - 0.14, L[1].to + 0.12, 0.2); for (const w of [0, 1]) { for (const i of [0, 1]) this.hurrah(w, i, t, wet); this.jump(w, t, u.wet + 0.42 + 0.06 * w, 0.12, 0.42); this.looks[w].push([[MID.x, 0.9, MID.z], during(t, u.wet - 0.5, u.wet + 0.35, 0.2) * 0.7]); this.shake(w, t, wet); }
    // Jack FELL down, and broke his CROWN …
    const falls = after(t, u.fell + 0.05, 0.3) * (1 - after(t, u.up, 0.42)), thumps = t - u.fell - 0.33, two = P.crown.hands; this.wheels(0, t, during(t, u.fell - 0.36, u.fell + 0.2, 0.18) * (1 - falls)); if (t > u.fell - 0.3 && t < u.tumble) look(him, 'open', t < u.fell + 0.35 ? 'gasp' : t < u.crown + 0.45 ? 'oh' : 'laugh'); this.plop(0, t, falls, 1); if (thumps > 0 && falls > 0) him.group.position.y += 0.035 * Math.abs(Math.sin(thumps * 11)) * Math.exp(-thumps * 6); this.shows(two, 0.25 + 0.4 * during(t, u.crown - 0.1, u.crown + 0.6, 0.2), 0.19); if (two > 0.2) this.looks[0].push([[him.group.position.x + 0.3, him.group.position.y + 0.5, him.group.position.z + 0.45], during(t, u.broke, u.crown + 0.1, 0.2) * 0.6]);
    const oh = during(t, u.fell - 0.02, u.jill - 0.15, 0.2); if (oh > 0) { for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(her, i, q * her.R * 1.0, her.torso + her.R * 0.5, 0.15, [-q * 0.15, 1, 0.1], [-q, 0, -0.2], { much: oh, hold: 'flat' }); } look(her, 'open', 'gasp'); this.looks[1].push(['other', oh * 0.8]); }
    // … and Jill came TUMBLING after: round and round go the hands, round goes she, and down beside him.
    const spins = smooth((t - u.tumble + 0.06) / 0.72), sat = after(t, u.afters + 0.02, 0.28) * (1 - after(t, u.up + 0.05, 0.42)); for (const i of [0, 1]) this.hurrah(1, i, t, during(t, u.jill - 0.06, u.tumble - 0.12, 0.18)); this.rolls(1, t, during(t, u.tumble - 0.2, u.afters + 0.05, 0.15)); if (spins < 1) { her.group.rotation.y += TAU * spins; if (spins > 0.02) this.free[1] = mix(0.52, 3.2, during(t, u.tumble, u.tumble + 0.62, 0.12)); } this.plop(1, t, sat, 1); const bump = t - u.afters - 0.3; if (bump > 0 && falls > 0) { him.group.position.y += 0.05 * Math.abs(Math.sin(bump * 9)) * Math.exp(-bump * 4); her.group.position.y += 0.03 * Math.abs(Math.sin(bump * 11)) * Math.exp(-bump * 6); }
    const merry = during(t, u.afters + 0.3, u.up + 0.1, 0.25); for (const w of [0, 1]) { this.shake(w, t, merry); this.looks[w].push(['other', during(t, u.afters + 0.35, u.up - 0.1, 0.25) * 0.8]); for (const i of [0, 1]) this.hurrah(w, i, t, merry * (w ? 1 : 1 - two)); }
    // Hand in hand, and round.
    const [r0, r1] = u.ring, round = during(t, r0 + 0.02, r1 + 0.05, 0.28); this.whirl(t, round, r0); if (round > 0) for (const w of [0, 1]) { this.free[w] = mix(0.52, 3.2, round); this.looks[w].push(['other', round]); }
    // 2. And now really: up the stones, hand in hand.
    const runs = during(t, r1 + 0.1, u.slip + 0.1, 0.3), leapt = during(t, u.hill2 - 0.1, L[5].from + 0.05, 0.22), climb = during(t, u.hill2 - 2.4, u.hill2 - 1.45, 0.3); this.point(0, 1, top, during(t, r1 + 0.05, r1 + 0.95, 0.22)); this.hold(1, 0, climb, 0.7 * Math.sin(((t - u.shift) * Math.PI) / 0.75)); for (const w of [0, 1]) { this.free[w] = mix(this.free[w], 0.8, runs); this.looks[w].push([top, during(t, r1 + 0.3, u.hill2 - 0.4, 0.3) * 0.55]); for (const i of [0, 1]) this.hurrah(w, i, t, w ? during(t, u.hill2 + 0.5, L[5].from + 0.62, 0.22) : leapt); if (!w) this.jump(0, t, u.hill2 + 0.5, 0.12, 0.4); }
    const calls = during(t, u.hill2 - 1.4, u.hill2 - 0.6, 0.22); if (calls > 0) palmTo(her, 1, her.wide * 0.7 + 0.04 * Math.sin(t * 9), her.torso * 1.12, 0.29, [0.15 + 0.3 * Math.sin(t * 9), 1, 0.35], [-0.5, 0.1, -0.8], { much: calls, hold: 'open' });
    // WATER: the well itself throws it up behind them.
    const wet2 = during(t, u.wet2 - 0.14, u.wet2 + 0.95, 0.2); for (const w of [0, 1]) { this.mimes(w, t, L[5].from, during(t, L[5].from - 0.02 + 0.42 * w, u.wet2 - 0.08, 0.2)); for (const i of [0, 1]) this.hurrah(w, i, t, wet2); this.jump(w, t, u.wet2 + 0.45 + 0.05 * w, 0.12, 0.42); this.looks[w].push([[WELL.x, RIM + 0.9, WELL.z], during(t, u.wet2 - 0.1, u.wet2 + 0.6, 0.2) * 0.6]); }
    // Down they slide, on purpose, arms high; hay in both arms, and up with it: TUMBLING … AFTER.
    for (const w of [0, 1]) { this.looks[w].push(['child', during(t, u.slip - 0.3, u.out, 0.3)]); if (t > u.slip && t < u.out) { this.shake(w, t, after(t, u.land2, 0.2)); this.free[w] = 0.56; } } if (t > u.land2 && t < u.out + 0.3) { this.tosses(0, t, u.tumble2 + 0.12); this.tosses(1, t, u.after2 + 0.12); this.looks[0].push(['other', during(t, u.after2, u.after2 + 0.9, 0.2) * 0.8]); this.looks[1].push(['other', during(t, u.tumble2, u.tumble2 + 0.7, 0.2) * 0.8]); }
    // Out of the hay, to the front, a turn in the air, and there they are.
    const ta = smooth((t - u.chord + 1.0) / 0.7); if (ta > 0 && ta < 1) for (const w of [0, 1]) { this.both[w].group.rotation.y += TAU * ta * (w ? -1 : 1); this.free[w] = 3.2; this.blind[w] = Math.max(this.blind[w], during(t, u.chord - 1.0, u.chord - 0.3, 0.16)); /* in the turn the head goes with the body */ } for (const w of [0, 1]) { this.jump(w, t, u.chord - 0.28, 0.1, 0.5); this.jump(w, t, u.chord + 0.42, 0.13, 0.44); const pose = during(t, u.chord - 0.45, u.chord + 2.5, 0.25); this.hurrah(w, w, t, pose); } this.hold(1, 0, during(t, u.chord - 0.24, u.chord + 2.5, 0.25)); this.answers(t); // the outer hands high, the inner ones in each other
    void squash; void BROWS;
  }

  /** Well done! Bye-bye! And one great swing: the pail's water over the little tree. */
  do_bye(step, t) {
    const B = this.sec(step.at.bye), P = this.props, idle = after(t, 9.6, 0.6), end = Math.max(B + 1.95, 3.7), both = this.both; void idle; for (const w of [0, 1]) { this.looks[w].push(['child', 1]); look(both[w], 'open', 'laugh'); }
    // Well done, kids!
    const claps = during(t, 0.1, B - 0.08, 0.22); for (const w of [0, 1]) { this.clap(w, t, claps); this.jump(w, t, 0.95 + 0.1 * w, 0.09, 0.36); }
    // Bye-bye: each with the outer hand, the inner ones in each other.
    const waves = during(t, B - 0.16, end, 0.26), again = after(t, 7.9, 0.4); this.hold(1, 0, during(t, B + 0.1, end - 0.05, 0.3)); wave(both[0], 0, t, Math.max(waves, again)); wave(both[1], 1, t * 0.95 + 0.4, Math.max(waves, again)); this.jump(0, t, B + 0.62, 0.08, 0.36); this.jump(1, t, B + 0.86, 0.08, 0.36);
    // One … two … and the water flies.
    const has = P.pail.two, back = during(t, 4.75, THROW - 0.02, 0.3), fling = during(t, THROW - 0.28, THROW + 0.75, 0.26); this.heave(has, 0.1 * back + 0.27 * fling, 0.1 * back * (1 - fling) - 0.16 * fling); const bends = during(t, 3.95, 4.7, 0.28) + during(t, 6.3, 6.95, 0.28); for (const w of [0, 1]) { both[w].body.rotation.x += 0.16 * bends - 0.1 * fling; squash(both[w], 0.5 * back * (1 - fling)); this.looks[w].push([[MID.x, 0.6, MID.z], during(t, 3.95, 5.1, 0.25) * 0.6], [TREETOP, during(t, THROW - 0.2, 7.0, 0.25) * 0.75]); }
    // How it shines! They jump for joy, and wave again.
    const joy = during(t, 6.75, 8.1, 0.25); for (const w of [0, 1]) { this.hurrah(w, w, t, joy); this.jump(w, t, 7.26, 0.13, 0.42); } this.hold(1, 0, after(t, 6.8, 0.4)); this.nudge(0, t, after(t, 9.3, 0.5) * 0.6); this.answers(t);
  }
}
