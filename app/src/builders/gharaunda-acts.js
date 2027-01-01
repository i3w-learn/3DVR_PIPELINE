/**
 * What the people of "My home" (gharaunda.js) do, and when: one small story in six steps.
 *
 * `Kahani.at(i, t, lang)` gives for step `i` (from 0) and its second `t` how each of them stands, leans, looks, laughs and holds the hands, and what the things
 * of the house do (`props`): doors, lamps, fire, roti, quilt. It is a pure sum of the time. Places are the metres of the house. Registers nothing.
 */
import { BOARD, PIN } from './gharaunda-chulha.js';
import { PERCH, PERCH_TOP, ground } from './gharaunda-bagiya.js';
import { HAATH, lay, rodGrip, tipsAt } from './gharaunda-haath.js';
import { HOUSE } from './gharaunda-dhoop.js';
import { PLACE } from './gharaunda-kamre.js';
import { HANDS } from './gharaunda-tan.js';
import { after, blend, clamp01, drift, during, mix, smooth, some, track } from './gharaunda-stuff.js';

export const WHO = ['meena', 'mother', 'father', 'dadi', 'dada', 'raju', 'rani', 'baby'];
const HALF = { meena: 0.055, rani: 0.062, raju: 0.056, baby: 0.05, mother: 0.07, father: 0.09, dadi: 0.075, dada: 0.082 }, C = 'child', [F0, F1] = HOUSE.floor;
/** Somebody who stands still: both feet under them, the toes a little out. */
export const stand = (who, x, y, z, yaw = 0) => ({ x, y, z, yaw, air: 0, much: 0, swing: 0, feet: [1, -1].map((s) => ({ x: x + Math.cos(yaw) * s * HALF[who], y, z: z - Math.sin(yaw) * s * HALF[who], yaw: yaw + s * 0.16, pitch: 0 })) });
/** Where somebody looks over time: `keys` are [second, where]. */
const eyesTo = (t, keys) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 0; i < keys.length - 1; i += 1) if (t < keys[i + 1][0]) return { mixed: [keys[i][1], keys[i + 1][1], smooth((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))] }; return keys.at(-1)[1]; };
/** How far before the middle of the sofa the baby sits: near its edge, before his sister. */
export const BABY_Z = 0.26;
/** How thick the pad is on which he sits. */
export const PAD = 0.06;
/** Where each one is while the house stands open. */
const ROOMY = { mother: [...PLACE.mother, 0], rani: [-1.86, F1, -8.45, 0.1], raju: [...PLACE.raju, -0.12], father: [2.72, F0, -8.6, -0.3], dadi: [2.62, F0, -8.75, -0.3], baby: [PLACE.sofa[0], F0 + PAD, PLACE.sofa[2] + BABY_Z, 0] };
/** Before the house at dusk. */
/** At whom each one looks when the voice says that they live together. */
const BY = { dada: 'dadi', dadi: 'dada', mother: 'baby', father: 'mother', raju: 'father', rani: 'raju', meena: 'mother' };
const ALL = { dada: [-2.05, -1.8, 0.34], dadi: [-1.52, -1.62, 0.26], mother: [-0.98, -1.72, 0.14], father: [0.66, -1.95, -0.1], rani: [1.78, -1.4, -0.34], raju: [PERCH[0], PERCH[1], -0.2, PERCH_TOP], meena: [-0.52, -1.12, 0.12], baby: [-0.8, -1.6, 0] };
/** Where the sister sits beside the baby. */
const SISTER = [PLACE.sofa[0] + 0.37, F0, PLACE.sofa[2] + 0.07];
/** The middle of the cushion, in the baby's own metres: leaning beside him, before his tummy, before his face. */
export const cushionAt = ({ up, hide }) => { const a = smooth(clamp01(up / 0.42)), b = smooth(hide); return [mix(-0.27, 0, a), mix(0.555 - PAD, mix(0.59, 0.815, b), a), mix(-0.2, mix(0.10, 0.075, b), a)]; };

export class Kahani {
  constructor(plan, P) { this.plan = plan; this.P = P; this.starts = plan.steps.reduce((l, s) => [...l, l.at(-1) + s.length], [0]); }
  when(i, name, lang) { const v = this.plan.steps[i]?.at; return v?.[lang]?.[name] ?? v?.en?.[name] ?? 0; }
  asks(i, lang) { const y = this.plan.steps[i].yours; return this.plan.steps[i].game ? y?.[lang] ?? y?.en ?? 1e6 : 1e6; }
  at(i, t, lang) {
    const all = {}, T = this.starts[i] + t, W = (n) => this.when(i, n, lang), L = this.plan.steps[i].length; for (const who of WHO) { const own = who.length + who.charCodeAt(1); all[who] = { who, here: false, near: false, way: stand(who, 0, 0, 0), fly: null, sink: 0, lean: 0, side: 0, swivel: 0, twist: 0, bow: 0, tilt: 0, turn: 0, nod: 0, roll: 0.03 * drift(T * 0.7, own), gaze: C, follow: 0.78, stoop: 0.62, seat: 0, perch: null, face: { smile: 0.7, laugh: 0, glad: 0, wide: 0, oh: 0, soft: 0, kiss: 0, browUp: 0.1 + 0.08 * drift(T * 0.6, own + 3), browIn: 0, puff: 0, shut: 0 }, arms: [[], []], legs: null }; }
    const out = { i, t, all, T, props: { opens: [0, 0], door: 0, lit: [0, 0, 0, 0], flame: 1, turn: 0, roll: 0, dough: 0.3, pin: null, puff: 0, cook: 0.35, blister: 0, steam: 1, quilt: 0, curtain: 0, foam: 0, towel: 0, knock: 0 } }; const put = (who, x, y, z, yaw) => { all[who].here = true; all[who].way = stand(who, x, y, z, yaw); return all[who]; };
    this[`s${i + 1}`](t, all, out.props, W, lang, L, put); for (const who of WHO) { const F = all[who].face; if (who === 'dadi' || who === 'dada') F.smile = Math.max(F.smile, 1.6); F.laugh = Math.max(F.laugh, (who === 'meena' ? 0.24 : who.startsWith('dad') ? 0.3 : 0.15) * (1 - Math.min(1, F.oh + F.kiss + F.puff))); } return out;
  }
  /** Mother at the board: `go`: from which second she rolls; the pin and both hands follow from it. */
  #rolls(t, m, o, k, stroke) {
    const p = this.P.mother, [bx, by, bz] = PLACE.board, wide = mix(0.0285, 0.1, k), V0 = (4 / 3) * 0.0285 ** 3, round = Math.max(0, 1 - k * 3.2) ** 1.2, tall = 2 * Math.min(0.0285, V0 / (wide * wide) / (4 / 3 + (2 / 3) * (1 - round))), swing = Math.sin(t * Math.PI * 2 * 0.78) * stroke, z = bz + 0.005 + swing * mix(0.024, 0.056, k), y = by + BOARD.top + PIN.r + tall * 0.8, turn = 0.24 * Math.sin(t * 0.9); o.pin = [bx, y, z, turn, -(z - bz) / PIN.r]; o.dough = k; void p;
    const tip = (s) => [bx + s * 0.137 * Math.cos(turn), y, z - s * 0.137 * Math.sin(turn)]; for (const i of [0, 1]) { const s = i ? -1 : 1; m.arms[i].push([1, () => rodGrip(this.P.mother, i, { at: tip(s), axis: [-s * Math.cos(turn), 0, s * Math.sin(turn)], palm: [0, -1, 0.12], elbow: [s * 0.9, -0.5, -0.55] })]); } m.bow = 0.22 + 0.05 * swing; m.lean = 0.10 + 0.02 * swing; m.twist = 0.4 * turn;
  }
  #cooks(t, all, o, put) { const m = put('mother', ...PLACE.mother, 0); this.#rolls(t, m, o, 0.35 + 0.65 * smooth(t / 6), 1); return m; }

  /** 1  This is my home. I live here with my family: she waves, turns to the house and shows it; the door opens, then the whole front; a light goes on in every room. */
  s1(t, all, o, W, lang, L, put) {
    const N = W('name'), F = W('family'), m = put('meena', PERCH[0], PERCH_TOP, PERCH[1], -0.42), p = this.P.meena, wave = during(t, -0.3, N + 0.75, 0.25, 0.4), show = during(t, N + 0.7, 9.4, 0.5, 0.6), glad = after(t, 8.4, 0.5); m.near = true;
    m.arms[1].push([wave, HAATH.wave(p, 1, t)], [show, (play) => play.toward('meena', 1, [0.2, 1.7, -6.5])], [during(t, 9.8, L, 0.5, 0.3), HAATH.wave(p, 1, t, { high: 0.5, wide: 0.36 })]); m.arms[0].push([during(t, F - 0.35, F + 1.5, 0.35), HAATH.heart(p, 0)], [during(t, 6.7, 8.8, 0.35), HAATH.up(p, 0)]);
    m.gaze = eyesTo(t, [[0, C], [N + 0.55, C], [N + 1.0, [0, 1.6, -6.5]], [F - 0.6, [0, 1.6, -6.5]], [F - 0.2, C], [F + 0.8, C], [F + 1.2, [0, 2.0, -6.5]], [8.9, [0, 2.0, -6.5]], [9.4, C]]); m.twist = -0.34 * show; m.swivel = -0.12 * show; m.side = 0.03 * Math.sin(t * 3.2) * wave; m.roll += 0.09 * Math.sin(t * 2.6) * wave; m.face.laugh = 0.55 * Math.max(wave, during(t, 6.2, 9, 0.4), glad); m.face.oh = 0.35 * during(t, 5.0, 6.1, 0.3); m.face.browUp += 0.4 * during(t, 4.6, 7, 0.4); m.sink = 0.02 * during(t, 7.4, 9.2, 0.3) * (0.5 - 0.5 * Math.cos(t * 10));
    o.door = smooth((t - F - 0.35) / 1.0); const k = clamp01((t - F - 1.25) / 2.6), swing = (q) => smooth(clamp01(q)) + 0.012 * Math.sin(clamp01((q - 0.86) / 0.5) * Math.PI * 2) * (1 - clamp01((q - 0.86) / 0.5)); o.opens = [swing(k * 1.0), swing((t - F - 1.45) / 2.6)]; const on = F + 3.55; o.lit = [0, 1, 2, 3].map((n) => { const q = t - on - [0, 1, 2, 3][n] * 0.55; return after(q, 0, 0.18) * (1 + 0.35 * Math.exp(-((q - 0.2) ** 2) * 30)); });
    if (o.opens[0] > 0.001 || o.door > 0.01) { const w = (who, from) => during(t, from, 99, 0.3); { const q = this.#cooks(t, all, o, put); const h = w('mother', on + 0.3); q.face.laugh = 0.4 * h; q.gaze = h > 0 ? C : [...PLACE.board]; } o.puff = 0.8; o.cook = 0.7; o.blister = 1;
      for (const [who, n] of [['rani', 2], ['raju', 3], ['father', 1]]) { const q = put(who, ...ROOMY[who]), h = w(who, on + n * 0.55 + 0.35), a = this.P[who]; q.arms[who === 'father' ? 0 : 1].push([h, HAATH.wave(a, who === 'father' ? 0 : 1, t + n)]); q.face.laugh = 0.5 * h; } const b = put('baby', ...ROOMY.baby); b.seat = 1; const h = w('baby', on + 0.9); for (const j of [0, 1]) b.arms[j].push([1, HAATH.lap(this.P.baby, j, { y: 0.6, z: 0.05, wide: 0.055 })], [h, HAATH.clap(this.P.baby, j, t)]); b.face.laugh = 0.6 * h; }
  }
  /** 2  This is a gas stove. We cook our food on it: the flame leaps up under pot and iron, mother rolls the next roti, and the one on the iron fills like a balloon. */
  s2(t, all, o, W, lang, L, put) {
    const N = W('name'), K = W('cook'), p = this.P.mother, m = put('mother', ...PLACE.mother, 0), up = K + 0.1, Q = this.asks(1, lang), rolls = 1 - after(t, 5.6, 0.5) + after(t, 9.3, 0.6), S = PLACE.stove; m.near = true; o.lit = [0.75, 0, 0, 0];
    const first = smooth(t / 5.2), again = smooth((t - 9.6) / 5); this.#rolls(t, m, o, t < 9.3 ? 0.3 + 0.7 * first : 0.3 + 0.7 * Math.max(again, 1 - after(t, 9.2, 0.35)), Math.min(1, rolls) * smooth((t + 0.6) / 0.4));
    const turn = during(t, N - 0.5, N + 0.75, 0.32, 0.4); o.flame = mix(0.42, 1, after(t, N + 0.0, 0.3)); o.turn = mix(0.35, 1, after(t, N + 0.0, 0.3)); m.arms[1].push([turn, () => tipsAt(this.P.mother, 1, { at: [S[0] + 0.266, S[1] + 0.112, S[2] - 0.078], along: [-0.35, -0.75, 0.42], palm: [0.15, -0.5, 0.8], elbow: [-1.1, -0.2, -0.4] })]);
    o.blister = smooth((t - up + 0.8) / 1.0); o.puff = smooth((t - up) / 1.7) * (1 - 0.25 * smooth((t - 7.5) / 3)); o.cook = mix(0.3, 0.72, smooth((t - up + 1) / 2.8)); o.stir = 1;
    const joy = during(t, up + 1.1, 5.4, 0.35), call = during(t, 5.9, 8.4, 0.5, 0.6); m.gaze = eyesTo(t, [[0, C], [N - 0.4, C], [N, [S[0] + 0.1, S[1] + 0.15, S[2]]], [N + 0.7, [S[0] + 0.1, S[1] + 0.15, S[2]]], [N + 1.1, C], [up + 0.2, C], [up + 0.6, [S[0] + 0.1, S[1] + 0.2, S[2]]], [up + 1.5, [S[0] + 0.1, S[1] + 0.2, S[2]]], [up + 1.9, C], [8.6, C], [9.4, PLACE.board], [Q + 1.6, PLACE.board], [Q + 2.1, C]]); m.stoop = 0.75;
    m.face.browUp += 0.5 * during(t, up + 0.3, up + 1.7, 0.3); m.face.laugh = 0.5 * joy + 0.3 * call + 0.25; m.face.oh = 0.25 * during(t, up + 0.3, up + 1.1, 0.3); m.arms[0].push([call, HAATH.offer(p, 0, 1)]); m.bow -= 0.12 * call; m.roll += 0.06 * call; o.steam = 1;
  }
  /** 3  It is bedtime. She feels sleepy: her sister sits in bed under the quilt; she yawns behind her hand, stretches, and rests her head. */
  s3(t, all, o, W, lang, L, put) {
    const N = W('name'), S = W('sleepy') - 0.15, bx = PLACE.sleeper[0], r = put('rani', bx, F1, PLACE.sleeper[1], 0), p = this.P.rani, yawn = during(t, S, S + 1.9, 0.5, 0.55), stretch = during(t, S + 2.0, S + 3.8, 0.55, 0.6), low = o.lies = after(t, L - 3.5, 1.5), rest = after(t, S + 4.1, 0.9) * (1 - low); r.near = true; o.lit = [0, 0, 1 - 0.35 * after(t, L - 1.7, 0.8), 0]; o.bed = 1;
    /* her legs lie straight under the quilt; at the end she slides down, the knees to one side */ r.perch = { at: [0, 0.60 - 0.02 * low, 0.32 * low], legs: [1, -1].map((s) => ({ at: [s * 0.07 + 0.03 * low, 0.562, mix(0.598, 0.70, low)], toe: { yaw: s * 0.06 + 0.3 * low, pitch: -0.1 }, knee: [mix(s * 0.1, 1, low), mix(1, 0.3, low), 0.1] })) }; r.lean = mix(-0.16, -1.02, low); r.bow = mix(0.18 - 0.14 * yawn - 0.16 * stretch, 0.12, low); r.roll += 0.10 * Math.sin(t * 1.2) * (1 - rest) * (1 - low) * 0.5 - 0.2 * rest + 0.16 * low; r.tilt = -0.07 * rest; r.nod = -0.14 * yawn - 0.06 * stretch + 0.05 * rest + 0.42 * low;
    r.arms[0].push([1, this.#edge(0, low)]); r.arms[1].push([1, this.#edge(1, low)], [yawn, () => HAATH.touch(p, 1, [-0.12, p.face.head.mouth.y - 0.06, 1.22], [0.75, 0.62, 0.1], [0.2, 0.1, -1], HANDS.soft, 0.62)], [during(t, 0.1, N + 0.9, 0.3, 0.4), HAATH.wave(p, 1, t, { wide: 0.3, high: 0.2 })]); for (const i of [0, 1]) { const s = i ? -1 : 1; r.arms[i].push([stretch, { ...HAATH.up(p, i), hand: HANDS.fist, at: ((a) => [a[0] + s * 0.05, a[1] - 0.02, a[2] - 0.08])(HAATH.up(p, i).at) }]); }
    r.face.oh = 0.95 * during(t, S + 0.1, S + 1.75, 0.45, 0.5); r.face.shut = Math.max(during(t, S + 0.35, S + 1.6, 0.35, 0.35), after(t, L - 2.3, 0.9)); r.face.browUp += 0.5 * yawn; r.face.smile = 0.8; r.face.laugh = (0.25 + 0.2 * stretch) * (1 - low); r.gaze = eyesTo(t, [[0, C], [N + 0.5, C], [N + 0.9, [PLACE.pane[0] + 0.4, PLACE.pane[2] + 0.5, -9.9]], [S - 0.2, [PLACE.pane[0] + 0.4, PLACE.pane[2] + 0.5, -9.9]], [S + 0.2, C]]); r.follow = 0.7 * (1 - low);
  }
  /** Both hands on the edge of the quilt; `low`: when she has lain down. */
  #edge(i, low = 0) { const s = i ? -1 : 1; return () => lay(this.P.rani, [PLACE.sleeper[0] + s * 0.16, F1 + mix(0.735, 0.79, low), -9.17], [0, 1, 0.12], [-s * 0.5, 0, 0.85], { hand: HANDS.soft, reach: 0.4, gap: 0.004, elbow: [s * 0.8, -0.6, -0.4] }); }
  /** 4  We take a bath every day and dry ourselves with a towel: her brother, in vest and shorts behind the bucket, foam in his hair, pours the mug over it; then the big towel swings round him, he rubs his hair, and it stands up in tufts. */
  s4(t, all, o, W, lang, L, put) {
    const D = W('dry'), r = put('raju', ...PLACE.raju, -0.06), p = this.P.raju, [bx, by, bz] = PLACE.bucket, [rx, ry, rz] = PLACE.raju, over = during(t, -1, 1.62, 0.3, 0.35), take = during(t, 0.6, D + 0.45, 0.4, 0.4) * (1 - over), wrap = clamp01((t - D - 0.1) / 1.25), hold = after(t, D + 0.55, 0.55), hood = during(t, D + 1.6, 6.9, 0.5, 0.55), Q = this.asks(3, lang); r.near = true; o.lit = [0, 0, 0, 0.8]; void take;
    const pour = during(t, 0.1, 1.45, 0.3, 0.25); o.bath = { foam: 1 - smooth((t - 0.9) / 1.6), wrap, hood, rub: Math.sin(t * 13) * hood, tuft: after(t, 6.35, 0.35), bubbles: 1, pour: pour > 0.01 ? { much: pour, to: [rx - 0.085, ry + 0.52, rz + 0.17] } : null };
    /* the mug: over his head, then back into the bucket */ const down = after(t, 1.4, 0.75), arc = Math.sin(Math.PI * down); o.mug = { at: [mix(rx - 0.165, bx - 0.03, down), mix(ry + 0.93, by + 0.235, down) + 0.03 * arc, mix(rz + 0.15, bz - 0.03, down) + 0.06 * arc], tilt: 1.25 * pour + 0.12 * (1 - pour) * (1 - down) }; this.#mug(r, o, 1 - after(t, 2.2, 0.4));
    r.arms[0].push([during(t, -1, D - 0.35, 0.3, 0.4), HAATH.touch.bind(null, p, 0, [0.72, 0.86 + 0.08 * Math.sin(t * 9), 0.15], [-0.5, 0.8, 0], [-0.8, -0.4, -0.2], HANDS.cup, 0.7)], [during(t, D - 0.4, D + 0.7, 0.4, 0.4), () => lay(p, [PLACE.rail[0] - 0.12, PLACE.rail[1] + 0.02, PLACE.rail[2] + 0.03], [0, 0.6, 0.8], [1, 0.2, 0], { hand: HANDS.hold, elbow: [0.6, -0.8, -0.3] })]);
    for (const i of [0, 1]) this.#towel(r, i, hold, hood, t); r.bow = 0.16 * over + 0.05 + 0.06 * hood; r.roll += -0.16 * over + 0.07 * Math.sin(t * 13) * hood + 0.05 * Math.sin(t * 2.1) * hold * (1 - hood); r.nod = 0.10 * over; r.side = 0.02 * Math.sin(t * 13) * hood; r.sink = 0.012 * (0.5 - 0.5 * Math.cos(t * 9)) * hold * (1 - hood) * during(t, 7, Q, 0.3);
    r.face.shut = Math.max(during(t, 0.35, 0.85, 0.16), 0); r.face.laugh = 0.55 + 0.25 * hood + 0.2 * during(t, 7, Q, 0.3); r.face.browUp += 0.3 * during(t, 6.8, 8.2, 0.3); r.gaze = eyesTo(t, [[0, C], [1.5, C], [1.8, [bx, by + 0.3, bz]], [D - 0.3, [bx, by + 0.3, bz]], [D, PLACE.rail], [D + 0.4, PLACE.rail], [D + 0.9, C]]); r.follow = 0.6;
  }
  /** His right hand on the mug, as much as `k`. */
  #mug(r, o, k) { r.arms[1].push([k, () => { const { at, tilt } = o.mug, up = [Math.sin(tilt) * 0.93, Math.cos(tilt), -Math.sin(tilt) * 0.2]; return rodGrip(this.P.raju, 1, { at: [at[0] + up[0] * 0.045, at[1] + up[1] * 0.045, at[2] + up[2] * 0.045], axis: up, palm: [0.55, 0, -0.8], hand: HANDS.hold, y: 0.42, z: 0.36, elbow: [-1, -0.7, 0.1] }); }]); }
  /** Both hands on the towel: `hold` its edges before the chest, `hood` rubbing the hair through it. */
  #towel(r, i, hold, hood, t) { const p = this.P.raju, s = i ? -1 : 1, S = p.info.arms[i].shoulder, w = Math.sin(t * 13) * 0.16; r.arms[i].push([hold, { at: [s * 0.088, S[1] - 0.15, 0.15], along: [-s * 0.55, 0.62, 0.25], palm: [-s * 0.3, 0, -1], elbow: [s * 0.9, -1, 0], hand: HANDS.hold }], [hood, () => HAATH.touch(p, i, [s * 0.9 + w, 1.02 - s * w * 0.5, 0.12], [-s * 0.62, 0.7, -0.1], [-s * 0.75, -0.6, -0.1], HANDS.cup, 0.62)]); }
  /** What a touch adds in the bath: he rubs his hair once more, or lets water run out of the mug. */
  rubs(s, k, t) { const r = s.all.raju, b = s.props.bath; b.hood = Math.max(b.hood, k); b.wrap = Math.max(b.wrap, k > 0.01 ? 1 : b.wrap); b.rub = Math.sin(t * 13) * k; this.#towel(r, 0, 0, k, t); this.#towel(r, 1, 0, k, t); r.roll += 0.07 * Math.sin(t * 13) * k; }
  spills(s, k, pour) { const o = s.props, [bx, by, bz] = PLACE.bucket, was = o.mug.at; o.mug = { at: [bx - 0.10, mix(was[1], by + 0.46, k), bz - 0.02], tilt: 1.3 * pour }; o.bath.pour = pour > 0.01 ? { much: pour, to: [bx + 0.03, by + 0.27, bz + 0.01] } : null; this.#mug(s.all.raju, o, smooth(k * 1.6)); s.all.raju.bow += 0.1 * k; }

  /** 5  This is our baby. He is sitting on the sofa: her sister sits close by with an arm round him; he claps, pats the seat, and plays peekaboo behind a cushion. */
  s5(t, all, o, W, lang, L, put) {
    const b = put('baby', ...ROOMY.baby), p = this.P.baby, S = W('sits'), Q = this.asks(4, lang), r = put('rani', ...SISTER, -0.16), q = this.P.rani, clap = Math.max(during(t, 0.1, S - 0.1, 0.2, 0.3), during(t, 7.2, Q + 0.4, 0.3)), pat = during(t, S, S + 1.7, 0.3); b.near = r.near = true; b.seat = 1; o.lit = [0, 0.8, 0, 0];
    const hide = Math.max(during(t, 4.3, 5.3, 0.4, 0.22), during(t, 5.9, 6.7, 0.35, 0.22)); o.cushion = { up: Math.max(hide, 0.42 * during(t, 4.2, 7.0, 0.5, 0.4)), hide }; for (const j of [0, 1]) b.arms[j].push([1, HAATH.lap(p, j, { y: 0.6, z: 0.05, wide: 0.055 })], [clap, HAATH.clap(p, j, t)], [pat, HAATH.lap(p, j, { y: 0.545 + 0.05 * Math.max(0, Math.sin(t * 11 + j * 3)), z: 0.0, wide: 0.135 })]); this.#holds(b, o);
    const boo = Math.max(during(t, 5.15, 5.9, 0.15, 0.2), during(t, 6.5, 7.6, 0.15, 0.3)); b.face.laugh = 0.45 + 0.4 * clap + 0.5 * boo; b.face.oh = 0; b.roll += 0.1 * Math.sin(t * 5) * clap + 0.05 * boo * Math.sin(t * 12); b.bow = 0.08 * hide;
    /* the sister */ this.#beside(r, q); r.gaze = eyesTo(t, [[0, C], [0.6, C], [1.0, { who: 'baby' }], [S + 0.4, { who: 'baby' }], [S + 0.9, C], [3.9, C], [4.4, { who: 'baby' }], [7.6, { who: 'baby' }], [8.1, C]]); r.arms[0].push([1, HAATH.lap(q, 0, { y: 0.60, z: 0.17, wide: 0.075 })], [during(t, 0.5, S + 0.3, 0.4), (play) => play.toward('rani', 0, [PLACE.sofa[0] + 0.12, F0 + 0.66, PLACE.sofa[2] + 0.34], 0.7)]); r.face.laugh = 0.3 + 0.45 * boo + 0.2 * clap; r.face.oh = 0.3 * hide; r.face.browUp += 0.3 * hide; r.follow = 0.6;
  }
  /** She sits on the sofa, feet over its edge, her right arm round the baby. */
  #beside(r, q) { r.lap = 1; r.perch = { at: [0, 0.505, 0], legs: [1, -1].map((s) => ({ at: [s * 0.07, 0.205, 0.345], toe: { yaw: s * 0.12, pitch: 0.12 }, knee: [s * 0.08, 1, 0.6] })) }; r.lean = -0.12; r.bow = -0.46; r.tilt = 0.2; r.nod += 0.24; r.arms[1].push([1, () => lay(q, [PLACE.sofa[0] + 0.115, F0 + 0.68 + PAD, PLACE.sofa[2] + BABY_Z - 0.06], [1, 0.1, 0.05], [-0.25, 0.25, 0.9], { hand: HANDS.soft, reach: 0.45, elbow: [-0.2, -0.3, -1] })]); }
  /** Both small hands on the cushion while it is up. */
  #holds(b, o) { const p = this.P.baby, { up } = o.cushion; for (const j of [0, 1]) { const s = j ? -1 : 1; b.arms[j].push([smooth(up * 2.6), () => { const [x, y, z] = cushionAt(o.cushion); return { own: true, at: [x + s * 0.125, y - 0.055, z - 0.05], along: [-s * 0.12, 0.75, 0.6], palm: [-s, 0, 0.15], elbow: [s * 0.8, -0.8, 0], hand: HANDS.flat }; }]); } }
  /** Peekaboo once more, after a touch. */
  hides(s, k, hide) { const o = s.props; o.cushion = { up: Math.max(o.cushion.up, 0.42 * k, hide), hide: Math.max(o.cushion.hide, hide) }; this.#holds(s.all.baby, o); }

  /** 6  This is my family. We all live together: the whole family before the house at dusk, the baby on mother's arm; they wave; three things go back to their rooms; they wave once more. */
  s6(t, all, o, W, lang, L, put) {
    const N = W('name'), A = W('all'), end = L - 2.7; o.lit = [0, 0, 0, 0]; o.opens = [0, 0]; o.things = [{}, {}, {}];
    for (const [who, a] of Object.entries(ALL)) {
      const y = a[3] ?? ground(a[0], a[1]), q = put(who, a[0], y, a[1], a[2]), p = this.P[who], own = who.length + who.charCodeAt(1), first = N + 0.15 + 0.35 * some(own, 1), wave = Math.max(during(t, first, 5.4 + 0.5 * some(own, 2), 0.35), after(t, end + 0.3 * some(own, 3), 0.35)), near = during(t, A, A + 1.6, 0.4); q.near = false; if (who === 'baby') continue;
      const hand = who === 'rani' ? 0 : 1, close = who === 'dadi' || who === 'mother'; q.arms[hand].push([wave, HAATH.wave(p, hand, t + some(own, 4), { fast: 1.3 + 0.4 * some(own, 5), wide: close ? 0.02 : 0.3, high: close ? 0.06 : 0.42 })]); q.face.laugh = 0.45 + 0.3 * wave; q.roll += 0.06 * Math.sin(t * 2.3 + own) * wave; q.gaze = eyesTo(t, [[0, C], [A - 0.2, C], [A + 0.2, { who: BY[who] }], [A + 1.0, { who: BY[who] }], [A + 1.4, C]]); q.tilt = 0.05 * near * (a[0] < 0 ? -1 : 1); if (who === 'raju' || who === 'meena') q.sink = 0.02 * (0.5 - 0.5 * Math.cos(t * 9)) * after(t, end, 0.3);
    }
    /* the baby sits on mother's left arm */ const m = all.mother, b = all.baby, [mx, mz, my] = ALL.mother, c = this.P.baby, seat = [mx + 0.222, ground(mx, mz) + 0.97, mz + 0.07]; b.way = stand('baby', seat[0], seat[1] - 0.255, seat[2], my - 0.12); b.perch = { at: [0, 0.255, 0], legs: [1, -1].map((s) => ({ at: [s * 0.07, 0.10, 0.10], toe: { yaw: s * 0.2, pitch: 0.2 }, knee: [s * 0.5, 0.6, 0.8] })) }; m.arms[0].push([1, () => lay(this.P.mother, [seat[0] + 0.02, seat[1] - 0.075, seat[2] + 0.03], [0, -1, 0], [0.12, 0.05, 1], { hand: HANDS.cup, reach: 0.35, gap: 0.0, elbow: [0.5, -0.6, -0.7] })]); m.side = -0.03;
    const bw = Math.max(during(t, N + 0.3, 5.2, 0.3), after(t, end + 0.2, 0.3)); b.arms[1].push([1, HAATH.lap(c, 1, { y: 0.33, z: 0.09, wide: 0.05 })]); b.arms[0].push([1, HAATH.lap(c, 0, { y: 0.33, z: 0.09, wide: 0.05 })], [bw, HAATH.wave(c, 0, t, { wide: 0.35, high: 0.4, fast: 1.9 })]); b.face.laugh = 0.4 + 0.4 * bw;
  }
}
void blend; void track; void clamp01;
