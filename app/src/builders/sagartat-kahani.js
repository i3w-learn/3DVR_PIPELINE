/**
 * THE STORY of "Counting back to zero" (sagartat.js): what Tara, her little brother Chintu, the rocket, the crab, the basket and the birds do in each step,
 * second by second. Every act hangs on the moment when its word is spoken in the language that is heard (tools/build/countdown-times.json).
 *
 * `tell(i, t, lang)` is a plain sum of step and second and remembers nothing. While the engine burns both children stand far off behind the wall of sand,
 * their hands over their ears; nobody lights anything: the start goes by itself with the word ZERO. Registers nothing.
 */
import { calm } from './sagartat-bachche.js';
import { Chaal } from './sagartat-chaal.js';
import { GROVE } from './sagartat-nazar.js';
import { HAATH, lay } from './sagartat-haath.js';
import { DECK, STAND } from './sagartat-rocket.js';
import { BASKET, NEST, flight } from './sagartat-cheezein.js';
import { after, clamp01, during, mix, smooth } from './sagartat-stuff.js';
import { HANDS } from './sagartat-tan.js';

const child = 'child', ROCKET = [STAND[0], DECK + 0.85, STAND[1]], EMPTY = [STAND[0], DECK + 0.05, STAND[1]], HEAD = 0.90;
/** Where they stand: by the rocket; behind the wall; behind the crate under the tree; by the nest. */
const AT = { ship: { tara: [-0.12, -1.86, 0.12], chintu: [0.71, -2.10, 1.02] }, wall: { tara: [-1.79, -2.14, 0.32], chintu: [-1.31, -2.18, 0.24] }, crate: { tara: [GROVE[0] - 0.02, GROVE[1] - 0.38, 0.0], chintu: [GROVE[0] + 0.44, GROVE[1] - 0.40, -0.10] }, nest: { tara: [GROVE[0] + 0.00, GROVE[1] - 0.46, 0.34], chintu: [GROVE[0] + 0.36, GROVE[1] - 0.52, 0.30] } };
const WAYS = [{ tara: [{ from: 4.0, to: 7.2, at: AT.wall.tara, via: [[-0.22, -2.40], [-0.58, -2.98], [-1.15, -3.22], [-1.70, -2.90]], run: true }], chintu: [{ from: 4.35, to: 7.75, at: AT.wall.chintu, via: [[0.40, -2.30], [-0.10, -2.78], [-0.68, -3.16], [-1.38, -3.16]], run: true }] }];
WAYS[10] = { tara: [{ from: 0.02, to: 1.1, at: AT.nest.tara, n: 3 }], chintu: [{ from: 0.02, to: 0.7, at: AT.nest.chintu, n: 2 }] };
const PLACES = (i) => (i < 1 ? AT.ship : i < 8 ? AT.wall : i < 10 ? AT.crate : i === 10 ? AT.nest : AT.wall);
/** Arms open, but the one towards the other child stays before its own chest. */
const apart = (p, who, i) => ((who === 'tara') === (i === 0) ? HAATH.near(p[who], i) : HAATH.wide(p[who], i));
const HALF = { tara: 0.056, chintu: 0.057 }, FOOT = { tara: 0.158, chintu: 0.142 };

export class Kahani {
  constructor(plan, kids) { this.plan = plan; this.kids = kids; this.ways = {}; }
  when(i, word, lang) { const w = this.plan.steps[i].at?.[word]; return w?.[lang] ?? w?.en ?? 0; }
  way(who, i, t) { const key = `${who}${i}`; return (this.ways[key] ??= new Chaal(i === 10 ? AT.crate[who] : PLACES(i)[who], WAYS[i]?.[who] ?? [], { half: HALF[who], foot: FOOT[who], high: 0.05 })).at(t); }

  /** The start: seconds of step 7 when the engine begins and how long after it the rocket leaves the stand. */
  start(lang) { const zero = this.when(6, 'n0', lang), blast = this.when(6, 'blast', lang), up = this.when(6, 'up', lang), on = Math.max(blast - 0.05, zero + 0.65); return { on, off: Math.max(1.35, up - on) }; }
  /** Where the rocket is `e` seconds after its engine began: slowly and heavily at first, then up and away over the sea. */
  lift(e, off) { const s = Math.max(0, e - off), go = smooth(s / 2.8), up = 0.084 * s * s, away = 0.122 * s * s * (1 + 0.05 * s) * go; return { up, away, aside: 0.46 * away, lean: 0.62 * smooth((s - 1.2) / 3.6) }; }
  /** The rocket at second `t` of step `i`: { there, up, away, aside, lean, shake, lamp, warm, arm, hiss, power, e }. */
  rocket(i, t, lang) {
    const N = (q, w) => this.when(q, w, lang), out = { there: i < 7, up: 0, away: 0, aside: 0, lean: 0, shake: 0, lamp: 0, warm: 0.45, arm: 0, hiss: 0, power: 0, e: -1, soot: 0, smoke: 0, small: 1 }, been = (q, w, over = 0.4) => (i > q ? 1 : i < q ? 0 : after(t, N(q, w), over)), blink = (s) => 0.55 + 0.45 * Math.cos(s * 4.2);
    /* 10: the lamp wakes; 9: it is warm in the window; 8 and 7: it breathes steam; 6: more; 5: the arm swings away; 4 to 1: it trembles, a little more each time */ const ten = been(3, 'n10', 0.15); out.lamp = ten * blink(i * 3 + t); out.warm = mix(0.40, 1, been(3, 'n9', 0.6)); out.hiss = 0.55 * been(3, 'n8', 0.4) + 0.25 * been(4, 'n7') + 0.20 * been(4, 'n6'); out.arm = i > 4 ? 1 : i < 4 ? 0 : smooth((t - N(4, 'n5')) / 1.7); out.shake = 0.10 * been(4, 'n4') + 0.14 * been(5, 'n3') + 0.18 * been(5, 'n2') + 0.22 * been(5, 'n1');
    const L = this.start(lang), T = i === 6 ? t : i === 7 ? this.plan.steps[6].length + t : -1; if (T >= 0) { const e = out.e = T - L.on, hush = during(T, N(6, 'n0'), L.on + 0.1, 0.15, 0.2); out.shake *= 1 - 0.95 * hush; out.power = 0.75 * smooth(e / 1.1) + 0.25 * smooth((e - 0.6) / (L.off)); if (e > 0) { Object.assign(out, this.lift(e, L.off)); out.shake = 0.9 * smooth(e / 0.8) * (1 - smooth((e - L.off - 1.2) / 1.5)); out.hiss *= 1 - smooth(e / 0.6); } out.soot = smooth((e - 0.5) / 2.2); } if (i > 6) { out.arm = 1; out.soot = 1; } if (i === 7) { out.power = 0; out.smoke = 1 - 0.55 * smooth(t / 12); } return out;
  }

  tell(i, t, lang) {
    const N = (w) => this.when(i, w, lang), all = {}; for (const who of ['tara', 'chintu']) all[who] = calm(who === 'chintu' ? 2 : 1, t, this.way(who, i, t)); const said = this.plan.steps[i].count.map(([, s]) => s[lang] ?? s.en), out = { all, ship: this.rocket(i, t, lang), crab: { up: 0 }, grove: { here: i >= 8 && i <= 10, basket: i === 8 || i === 9, nest: i === 10 }, press: i === 6 ? during(t, this.when(6, 'n0', lang) - 0.03, this.when(6, 'n0', lang) + 0.9, 0.07, 0.4) : 0 }; for (const s of said) out.crab.up = Math.max(out.crab.up, during(t, s - 0.12, s + 0.45, 0.12, 0.25));
    this[`s${i + 1}`]?.(t, all, out, N, lang, said); return out;
  }
  each(all, other, k) { const [a, b] = [all.tara, all.chintu]; a.gaze = { mixed: [a.gaze, { who: 'chintu', up: HEAD }, k] }; b.gaze = { mixed: [b.gaze, { who: 'tara', up: HEAD }, k] }; void other; }
  joy(s, k) { s.face.laugh = Math.max(s.face.laugh, 0.85 * k); s.face.smile = Math.max(s.face.smile, 0.9 * k); }

  /* 1: the rocket stands ready: he polishes it, she waves and shows it; then both run behind the wall, before the counting begins. */
  s1(t, all, out, N) {
    const { tara: m, chintu: g } = all, p = this.kids.P, a = N('rocket'), b = N('ready'), hi = during(t, -0.3, a - 0.15, 0.3), show = during(t, a - 0.35, b + 1.3, 0.4), rub = 1 - during(t, b - 0.1, 60, 0.4), w = t * 4.6;
    m.arms = [[[show, () => HAATH.show(p.tara, 0, p.tara.toOwn([ROCKET[0], ROCKET[1] + 0.22, ROCKET[2] + 0.1]))], [during(t, b + 0.9, 3.95, 0.35), () => HAATH.thumb(p.tara, 0)]], [[hi, () => HAATH.wave(p.tara, 1, t)]]]; m.gaze = { mixed: [child, ROCKET, during(t, a - 0.3, b + 0.5, 0.35)] }; m.face.laugh = 0.75 * Math.max(hi, during(t, b, 60, 0.4)); m.face.smile = 0.9; m.roll += 0.05 * hi; m.twist = 0.12 * show;
    g.arms = [[[during(t, b + 0.1, 4.2, 0.4), () => HAATH.thumb(p.chintu, 0)]], [[rub, () => lay(p.chintu, [STAND[0] - 0.292 + 0.03 * Math.cos(w), DECK + 0.33 + 0.04 * Math.sin(w), STAND[1] + 0.044], [0.09, 0, 1], [0.8, 0.6, 0], { hand: HANDS.flat, gap: 0.01, reach: 0.5, elbow: [-0.6, -0.9, 0.1] })]]]; g.gaze = { mixed: [[STAND[0] - 0.29, DECK + 0.34, STAND[1] + 0.06], child, Math.max(during(t, 0.7, a, 0.35), after(t, b - 0.2, 0.4))] }; g.face.smile = 0.9; g.face.laugh = 0.75 * after(t, b, 0.4); g.lean = 0.06 * rub; g.roll += 0.03 * Math.sin(w) * rub; g.turn = 0;
  }
  /* 2: one to ten: safe behind the wall, they count with their hands. */
  s2(t, all, out, N, lang, said) {
    const { tara: m, chintu: g } = all, p = this.kids.P, last = said.at(-1); for (const [s, who, from] of [[m, 'tara', -0.3], [g, 'chintu', -0.2]]) { const on = after(t, from, 0.4), beat = Math.max(...said.map((q) => during(t, q - 0.12, q + 0.35, 0.12, 0.22))); s.gaze = { mixed: [child, [-0.2, 0.45, -1.2], 0.6 * on * (1 - after(t, last + 0.3, 0.4))] }; s.nod = 0.10 * beat; s.face.smile = 0.85; s.face.laugh = 0.55 * (1 - on) + 0.35 * beat * on + 0.7 * after(t, last, 0.3); s.arms = [0, 1].map((i) => [[on * (i ? 1 : 0) * (1 - after(t, last, 0.3)), () => { const h = HAATH.near(p[who], i); return { ...h, at: [h.at[0], h.at[1] + 0.10 + 0.05 * beat, h.at[2]], hand: HANDS.open }; }], [after(t, last - 0.05, 0.3), () => apart(p, who, i)]]); s.air = 0; }
  }
  /* 3: "let us count back": both turn a hand round, the way the arrow turns. */
  s3(t, all, out, N) { const { tara: m, chintu: g } = all, p = this.kids.P, a = N('turn'), k = during(t, a - 0.35, a + 2.0, 0.35); for (const [s, who, d] of [[m, 'tara', 0], [g, 'chintu', 0.12]]) { s.arms = [[[1 - after(t, 0, 0.6), () => apart(p, who, 0)]], [[1 - after(t, 0, 0.5), () => apart(p, who, 1)], [k, () => { const h = HAATH.near(p[who], 1), q = (t - a - d) * 5.2; return { ...h, at: [h.at[0] - 0.02 + 0.075 * Math.cos(q), h.at[1] + 0.14 + 0.075 * Math.sin(q), h.at[2] + 0.05], hand: HANDS.open }; }]]]; s.gaze = { mixed: [child, [-0.1, 0.4, -1.2], during(t, a - 0.2, a + 1.6, 0.4)] }; s.face.smile = 0.9; s.face.laugh = 0.6 * after(t, a + 1.0, 0.4); s.face.browUp += 0.4 * k; } }
  /** Counting back: they look from the child to the rocket at each number. */
  counts(t, all, said, ends) { const { tara: m, chintu: g } = all, p = this.kids.P, beat = Math.max(0, ...said.map((q) => during(t, q - 0.12, q + 0.4, 0.12, 0.25))), on = during(t, -0.2, said.at(-1) + 0.9, 0.3, 0.4); for (const [s, who] of [[m, 'tara'], [g, 'chintu']]) { s.gaze = { mixed: [child, ROCKET, 0.85 * during(t, said[0] + 0.1, ends, 0.4)] }; s.nod = 0.09 * beat; s.face.smile = 0.82; s.face.oh = 0.30 * beat; s.face.browUp += 0.35 * on; s.face.wide = 0.2 * on; s.bow = 0.04 * on; } m.arms = [[], [[on, () => { const h = HAATH.near(p.tara, 1); return { ...h, at: [h.at[0], h.at[1] + 0.10 + 0.06 * beat, h.at[2]], hand: HANDS.open }; }]]]; g.arms = [[], [[on, () => { const h = HAATH.near(p.chintu, 1); return { ...h, at: [h.at[0], h.at[1] + 0.08 + 0.05 * beat, h.at[2]], hand: HANDS.fist ?? HANDS.soft }; }]]]; }
  s4(t, all, out, N, lang, said) { this.counts(t, all, said, said.at(-1) + 1.0); }
  s5(t, all, out, N, lang, said) { this.counts(t, all, said, said.at(-1) + 1.0); }
  /* 6: three, two, one: hands go to the ears; they duck a little. */
  s6(t, all, out, N, lang, said) { this.counts(t, all, said, 60); const k = after(t, said.at(-1) + 0.25, 0.7), { tara: m, chintu: g } = all; out.crab.duck = k; for (const [s, who] of [[m, 'tara'], [g, 'chintu']]) { s.arms = s.arms.map((a, i) => [...a, [k, () => HAATH.ears(this.kids.P[who], i)]]); s.sink = 0.05 * k; s.bow = 0.04 + 0.06 * k; s.face.oh *= 1 - k; s.face.smile = 0.8; s.face.wide = 0.35 * k; } }
  /* 7: ZERO: a breath of silence, then fire and cloud; they hold their ears, and then their hands fly up. */
  s7(t, all, out, N, lang) {
    const { on, off } = this.start(lang), up = on + off, free = after(t, up + 2.1, 0.6), { tara: m, chintu: g } = all, r = out.ship, to = [STAND[0] + r.aside, DECK + 0.8 + r.up, STAND[1] - r.away]; out.crab.duck = 1 - after(t, up + 1.6, 0.6); out.crab.up = 0; out.crab.both = during(t, up + 2.0, up + 6, 0.4);
    for (const [s, who, d] of [[m, 'tara', 0], [g, 'chintu', 0.2]]) { const ears = 1 - after(t, up + 1.6 + d, 0.6), hop = during(t, up + 2.3 + d, up + 5.5, 0.4), point = during(t, up + 5.3 + d, 60, 0.5); s.arms = [0, 1].map((i) => [[ears, () => HAATH.ears(this.kids.P[who], i)], [hop, () => apart(this.kids.P, who, i)], [point * ((who === 'tara') === (i === 1) ? 1 : 0), () => (who === 'tara' ? HAATH.wave(this.kids.P.tara, 1, t) : HAATH.show(this.kids.P[who], i, this.kids.P[who].toOwn(to)))]]); s.gaze = to; s.follow = 0.9; s.sink = 0.05 * (1 - free) + 0.03 * hop * (0.5 + 0.5 * Math.sin(t * 9 + d * 9)); s.bow = 0.10 * (1 - free); s.face.wide = 0.5 * during(t, on, up + 2, 0.4); s.face.oh = 0.65 * during(t, on + 0.2, up + 1.7, 0.4); s.face.laugh = 0.9 * free; s.face.smile = 0.85; s.face.browUp += 0.6 * during(t, on, up + 3, 0.4); } this.each(all, null, during(t, up + 7.6, up + 9.2, 0.4));
  }
  /* 8: where is it? Up. The stand is empty: nothing. */
  s8(t, all, out, N) {
    const { tara: m, chintu: g } = all, p = this.kids.P, gone = N('gone'), now = N('now'), none = N('nothing'), sky = [2.6, 4.2, -14]; for (const [s, who, d] of [[m, 'tara', 0], [g, 'chintu', 0.15]]) { const ask = during(t, 0.2, gone - 0.4, 0.3), up = during(t, gone - 0.35, now - 0.2, 0.35), here = during(t, now - 0.2, none - 0.1, 0.4), nil = during(t, none - 0.25, none + 2.4, 0.35); s.gaze = { mixed: [{ mixed: [{ mixed: [child, EMPTY, ask] }, sky, up] }, { mixed: [EMPTY, child, after(t, none - 0.2, 0.35)] }, after(t, now - 0.3 + d, 0.35)] }; s.arms = [0, 1].map((i) => [[up * (who === 'chintu' && i === 0 ? 1 : 0), () => HAATH.show(p[who], i, p[who].toOwn(sky))], [here * (who === 'chintu' && i === 0 ? 1 : 0), () => HAATH.show(p[who], 0, p[who].toOwn(EMPTY), 0.85)], [nil, () => apart(p, who, i)]]); s.face.smile = 0.8; s.face.oh = 0.4 * during(t, 0.1, 1.0, 0.25); s.face.browUp += 0.5 * Math.max(ask, nil); s.face.laugh = 0.6 * Math.max(up, after(t, none + 0.6, 0.5)); s.roll += 0.06 * nil; }
  }
  /* 9: three mangoes in the basket: each is touched as it is counted. */
  s9(t, all, out, N, lang, said) {
    const { tara: m, chintu: g } = all, p = this.kids.P, b = N('basket'), at = (n) => () => { const q = this.mangoes?.[n]; return q ? lay(p.tara, [q.x, q.y + 0.055, q.z + 0.01], [0, 1, 0.2], [-0.45, -0.35, 0.6], { hand: HANDS.point ?? HANDS.flat, gap: 0.006, reach: 1.0, elbow: [-0.8, -0.7, 0] }) : HAATH.near(p.tara, 1); }; out.grove.hop = said.map((s) => { const k = clamp01((t - s + 0.02) / 0.42); return 4 * k * (1 - k) * 0.75; });
    m.arms = [[], [[during(t, b - 0.4, said[0] - 0.7, 0.35), () => HAATH.show(p.tara, 1, p.tara.toOwn([BASKET[0], 0.60, BASKET[2]]), 0.8)], ...said.map((s, n) => [during(t, s - 0.40, (said[n + 1] ?? s + 0.9) - 0.12, 0.28), at(n)])]]; const see = during(t, b - 0.3, said[2] + 0.7, 0.4); for (const s of [m, g]) { s.gaze = { mixed: [child, [BASKET[0], 0.55, BASKET[2]], see] }; s.face.smile = 0.88; s.face.laugh = 0.7 * after(t, said[2] + 0.2, 0.4) + 0.3 * during(t, 0, 1.2, 0.3); s.bow = 0.10 * see; } g.arms = [[[during(t, said[2] + 0.4, 60, 0.4), () => HAATH.thumb(p.chintu, 0)]], []]; this.each(all, null, during(t, said[2] + 1.2, said[2] + 2.8, 0.4));
  }
  /* 10: they are taken out, one by one; then the basket is tipped: nothing in it. */
  s10(t, all, out, N, lang, said) {
    const { tara: m, chintu: g } = all, p = this.kids.P, over = [[Math.max(0.5, said[0] - 1.05), said[0] - 0.08], [Math.max(said[0] + 0.02, said[1] - 0.85), said[1] + 0.02], [Math.max(said[1] + 0.02, said[2] - 0.85), said[2] + 0.02]]; /* at "two" there are two in it, at "one" one */ out.grove.out = over.map(([a, b]) => clamp01((t - a) / (b - a))); const tip = out.grove.tip = after(t, said[2] + 0.35, 0.8), who = ['tara', 'chintu', 'tara'], hand = [1, 1, 1]; const take = (n) => () => { const q = this.mangoes?.[n], P = p[who[n]]; return q ? lay(P, [q.x, q.y + 0.055, q.z], [0, 1, 0.1], [0, -0.3, 0.9], { hand: HANDS.hold ?? HANDS.cup, gap: 0.0, reach: 0.75, elbow: [hand[n] ? -0.8 : 0.8, -0.6, -0.1] }) : HAATH.near(P, hand[n]); };
    const rim = () => lay(p.tara, [BASKET[0] + 0.20, 0.66, BASKET[2] - 0.02], [1, 0.25, 0], [-0.2, -0.35, 0.9], { hand: HANDS.cup, gap: 0.004, reach: 0.6, elbow: [-0.9, -0.6, -0.1] }), mine = (n) => [during(t, over[n][0] - (n ? 0.12 : 0.45), over[n][1] + 0.2, n ? 0.14 : 0.4), take(n)]; m.arms = [[], [[tip, rim], mine(0), mine(2)]]; g.arms = [[], [mine(1)]]; for (const s of [m, g]) { s.gaze = { mixed: [[mix(BASKET[0], GROVE[0] + 0.3, 0.3), 0.52, GROVE[1] + 0.05], child, Math.max(during(t, -1, 0.5, 0.3), after(t, N('empty') + 0.2, 0.4))] }; s.bow = 0.12 * (1 - after(t, said[2] + 1.2, 0.5)); s.face.smile = 0.85; s.face.oh = 0.45 * during(t, said[2] - 0.05, said[2] + 0.8, 0.2); s.face.browUp += 0.4 * tip; s.face.laugh = 0.65 * after(t, N('empty') + 0.3, 0.4); }
  }
  /* 11: two birds; one flies; the other flies; the nest shows its inside. */
  s11(t, all, out, N, lang, said) {
    const { tara: m, chintu: g } = all, p = this.kids.P, one = N('n1') + 0.12, two = N('other') + 0.12, zero = N('n0'); out.grove.fly = [t - one, t - two]; out.grove.lean = after(t, zero + 0.15, 0.9); out.grove.wag = [during(t, 0.1, 1.2, 0.2), during(t, 0.5, 1.6, 0.2)]; const air = (e, s) => flight(e, s), a = Math.max(0, Math.min(2.2, t - one)), b = Math.max(0, Math.min(2.2, t - two)), to = t < two ? air(a, -1) : air(b, 1), nest = [NEST[0], NEST[1] + 0.05, NEST[2]], fly = Math.max(during(t, one, one + 1.5, 0.3), during(t, two, two + 1.3, 0.3)); void said;
    for (const [s, who] of [[m, 'tara'], [g, 'chintu']]) { s.gaze = { mixed: [{ mixed: [nest, to, fly] }, child, after(t, N('empty') + 0.4, 0.4)] }; s.face.smile = 0.85; s.face.oh = 0.4 * fly; s.face.browUp += 0.4 * fly; s.face.laugh = 0.65 * after(t, zero + 0.6, 0.4); s.arms = [[[during(t, 0.2, one - 0.2, 0.4) * (who === 'tara' ? 0 : 1), () => HAATH.show(p[who], 0, p[who].toOwn(nest), 0.75)]], [[(who === 'tara' ? 1 : 0) * Math.max(during(t, one + 0.3, one + 1.6, 0.35), during(t, two + 0.3, two + 1.5, 0.35)), () => HAATH.wave(p[who], 1, t)]]]; }
  }
  /* 12: well done: they clap, the lights run back once more, they bow. */
  s12(t, all, out, N) {
    const { tara: m, chintu: g } = all, p = this.kids.P, back = N('back'), zero = N('n0'), clap = during(t, -0.2, back + 0.1, 0.3), bow = during(t, zero + 1.2, zero + 2.7, 0.5), nil = during(t, zero - 0.1, zero + 1.2, 0.3); out.ship.there = false; out.crab.both = Math.max(clap, after(t, zero, 0.3)); for (const [s, who, d] of [[m, 'tara', 0], [g, 'chintu', 0.3]]) { const b = Math.abs(Math.sin((t + d) * 8.2)); s.arms = [0, 1].map((i) => { const q = i ? -1 : 1; return [[clap, () => { const h = HAATH.namaste(p[who], i); return { ...h, at: [h.at[0] + q * 0.055 * b, h.at[1] + 0.03, h.at[2] + 0.02], along: [-q * 0.10, 0.85, 0.5] }; }], [nil, () => apart(p, who, i)], [bow, () => HAATH.namaste(p[who], i)], [after(t, zero + 2.7, 0.35) * i, () => HAATH.wave(p[who], i, t + d)]]; }); s.gaze = { mixed: [child, [0, 0.42, -1.2], 0.9 * during(t, back, zero - 0.2, 0.4)] }; s.lean = 0.22 * bow; s.bow = 0.22 * bow; s.face.smile = 0.95; s.face.laugh = 0.8 * Math.max(clap, after(t, zero + 0.3, 0.4) * (1 - bow)); }
  }
}
