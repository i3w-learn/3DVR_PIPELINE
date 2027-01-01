/**
 * Who does what in "Simple sentences" (baoli.js), step by step. Everything is a sum of the step's own second and of when a word is SPOKEN (the plan's `at`,
 * from tools/build/sentences-times.json), so a pause, Back and Next are always right.
 *
 * A SENTENCE COMES TRUE when its full stop has dropped in, never before. So each reading step has three such moments, `T.true1`, `T.true2` and `T.true3`: after the first reading,
 * after the second (in the other languages: after its meaning is told), and once more when the child itself has put the stone in its place, or it goes there alone.
 *
 * `scene(i, t)` gives: people { name: how }, pets { name: pose }, print (what baoli-akshar.js shows), hour, ball, alone. Registers nothing.
 */
import { Chaal } from './baoli-qadam.js';
import { as, hop, loaf, sit, turning, walk, paces } from './baoli-chaal.js';
import { HOURS } from './baoli-aasman.js';
import { PLACE } from './baoli-ghar.js';
import { HANDS } from './baoli-tan.js';
import { TAU, after, blend, clamp, clamp01, during, mix, smooth, some, track } from './baoli-stuff.js';

export const SIZE = { billi: 2.05, tota: 2.15, oont: 0.77 }, TALL = { rani: 1.36, gopi: 1.36, bittu: 1.44 };
const WALL = PLACE.wall, WZ = PLACE.wallZ, FLOOR = PLACE.floor, LANE = -2.04, CAMEL = -2.30, LAND = 0.36, IN = 0.42;
const go = (t, a, b, e = 0.2) => { const k = clamp01((t - a) / (b - a)), v = 1 / (1 - e); return k < e ? (v * k * k) / (2 * e) : k > 1 - e ? 1 - (v * (1 - k) ** 2) / (2 * e) : v * (k - e / 2); };
const glad = (p, k) => { p.eyes = { ...p.eyes, happy: 1, lid: Math.max(p.eyes.lid, 0.96 * smooth(clamp01((k - 0.35) / 0.35))) }; return p; };
const kid = (at, more = {}) => ({ at, pose: 'stand', up: 0, lean: 0.04, bow: 0, turn: 0, smile: 0.85, laugh: 0, brow: 0, nod: 0, look: null, hands: [[], []], ...more });
/** How much further apart the two comings-true of a step stand, so that the first has come to its end before the second begins (seconds). */
const LASTS = { boy: 2.75, camel: 2.3, sun: 2.5, ball: 2.75 };
/** From how the boy and the camel stand at the start to where they are after each of their goes. */
const ROUND = { x0: -1.28, x1: 0.98, r: 0.30 }, LOOP = 2 * (ROUND.x1 - ROUND.x0) + TAU * ROUND.r, TRIP = 2.62, GOES = [[-2.20, 1.55, 3, 2.25], [-0.65, 1.05, 3, 1.9], [0.40, 0.78, 3, 1.6]];
/** Something held before the chest of one who stands at `at`: `far` before the body, `high` over the floor. */
const before = ([x, y, z, yaw], far, high, side = 0) => [x + Math.sin(yaw) * far + Math.cos(yaw) * side, y + high, z + Math.cos(yaw) * far - Math.sin(yaw) * side];
const some3 = (n) => some(n, 9) * 2 - 1;

export class Acts {
  constructor(plan) { this.plan = plan; this.lang = 'en'; this.put = {}; this.win = Infinity; }
  act(i) { return this.plan.steps[i].act; }
  said(i) { const a = this.plan.steps[i].at; return a[this.lang] ?? a.en; }
  /** All moments of a reading step. */
  times(i) {
    const s = this.said(i), r1 = s.read1, r2 = s.read2, e1 = r1.at(-1) + IN, true1 = e1 + LAND, true2 = Math.max((r2 ? r2.at(-1) + IN + 0.1 : s.end + 0.35) + 0.30, true1 + (LASTS[this.act(i)] ?? 0)), away = true2 + ({ boy: 2.75, camel: 2.0, ball: 2.0 }[this.act(i)] ?? 2.0), self = away + 3.0, put = Math.min(this.put[i] ?? 1e6, self), true3 = put + 0.72;
    return { r1, r2, e1, true1, true2, away, self, put, true3, mean: s.mean ?? null, quiz: this.plan.steps[i].game ? true3 + ({ boy: 2.75, camel: 1.9, ball: 2.9 }[this.act(i)] ?? 1.7) : Infinity };
  }
  /** Can the stone be touched: it lies on the low wall and waits. */
  waits(i, t) { if (!this.plan.steps[i].line && this.plan.steps[i].line !== 0) return false; if (['hello', 'rules', 'all'].includes(this.act(i))) return false; const T = this.times(i); return t > T.away + 0.75 && t < T.put; }

  scene(i, t, A) { const s = this[this.act(i)](i, t, A); return { hour: [i, i, 0], disc: 0, people: {}, pets: {}, ball: null, alone: null, print: this.print(i, t), ...s }; }

  /** The line as it stands at second `t`. */
  print(i, t) {
    const step = this.plan.steps[i], act = step.act, n = step.words.length; if (act === 'hello') return this.greeting(i, t); if (act === 'rules' || act === 'all') return this.whole(i, t);
    const T = this.times(i), lit = (q) => { let k = during(t, T.r1[q] - 0.04, (T.r1[q + 1] ?? T.r1[q] + 0.42), 0.10); if (T.r2) k = Math.max(k, during(t, T.r2[q] - 0.04, (T.r2[q + 1] ?? T.r2[q] + 0.42), 0.10)); return k; }, jump = (q) => { let h = Math.sin(Math.PI * clamp01((t - T.r1[q] - 0.16) / 0.26)); if (T.r2) h = Math.max(h, Math.sin(Math.PI * clamp01((t - T.r2[q]) / 0.30))); return Math.max(0, h); };
    const words = step.words.map((_, q) => ({ up: smooth((t - T.r1[q] + 0.10) / 0.24), lit: Math.max(lit(q), 0.5 * this.joy(t, T)), hop: jump(q) }));
    let beam = null; { const list = t < T.true1 + 0.2 ? T.r1 : T.r2; if (list && t > list[0] - 0.1) { let q = 0; while (q < n - 1 && t > list[q + 1] - 0.04) q += 1; beam = { word: q, k: during(t, list[0] - 0.05, list.at(-1) + 0.55, 0.12) }; } else if (T.mean !== null && t > T.mean) beam = { word: -1, k: 0.8 * during(t, T.mean, T.true2 - 0.35, 0.25) }; }
    /* while something is asked about it, the part that is asked for lies down; with the right answer it stands up again */ const q = step.game, gap = q && t > T.quiz - 0.35 ? after(t, T.quiz - 0.35, 0.35) * (1 - after(t, this.win + 0.35, 0.3)) : 0, hide = q?.hide; if (gap > 0 && Array.isArray(hide)) for (const w of hide) words[w] = { ...words[w], up: words[w].up * (1 - gap) }; const won = this.win < Infinity ? during(t, this.win + 0.3, this.win + 2.2, 0.3) : 0; if (won) { for (const w of Array.isArray(hide) ? hide : []) words[w].lit = Math.max(words[w].lit, 0.8 * won); if (hide === undefined) words.forEach((w) => { w.lit = Math.max(w.lit, 0.45 * won); }); }
    let stop = this.stone(i, t, T); if (hide === 'stop' && t > T.quiz - 0.35) { const s = t - this.win - 0.45; stop = s > 0 ? { at: [0, s < LAND ? 1.05 * (1 - (s / LAND) ** 2) : s < LAND + 0.26 ? 0.17 * Math.sin((Math.PI * (s - LAND)) / 0.26) : 0, 0], flat: Math.max(0, 1 - Math.abs(s - LAND) / 0.06) } : gap < 0.99 ? { at: [0, 1.3 * gap, 0], r: 1 - 0.9 * gap } : null; }
    return { line: step.line, words, stop, cap: (hide === 'cap' ? 0.8 * won : 0) + 0.35 * during(t, T.true1, T.true1 + 0.6, 0.15), red: 0.7 * Math.max(...[T.true1, T.true2, T.true3].map((q) => during(t, q - 0.05, q + 0.5, 0.12))) + (this.waits(i, t) ? 0.30 + 0.25 * Math.sin(t * 4.2) : 0), beam };
  }
  joy(t, T) { return Math.max(...[T.true1, T.true2, T.true3].map((q) => during(t, q, q + 0.55, 0.14))); }
  /** The red stone: it falls, bounces once, and stays; at the second reading it hops; then it jumps down to the low wall and waits for the child. */
  stone(i, t, T) {
    if (t < T.e1) return null; const fall = (s) => (s < LAND ? 1.05 * (1 - (s / LAND) ** 2) : s < LAND + 0.26 ? 0.17 * Math.sin((Math.PI * (s - LAND)) / 0.26) : 0), flat = (s) => Math.max(0, 1 - Math.abs(s - LAND) / 0.06) + 0.5 * Math.max(0, 1 - Math.abs(s - LAND - 0.26) / 0.05);
    if (t < T.away) { const s = t - T.true2 + 0.30, up = s > 0 && s < 0.30 ? 0.30 * Math.sin((Math.PI * s) / 0.30) : 0; return { at: [0, fall(t - T.e1) + up, 0], flat: flat(t - T.e1) + Math.max(0, 1 - Math.abs(s - 0.30) / 0.06) }; }
    const down = clamp01((t - T.away) / 0.75), back = clamp01((t - T.put) / 0.72); if (back >= 1) return { at: [0, 0.13 * Math.max(0, Math.sin((Math.PI * (t - T.true3)) / 0.24)) * (t < T.true3 + 0.24 ? 1 : 0), 0], flat: Math.max(0, 1 - Math.abs(t - T.true3) / 0.06) }; const k = back > 0 ? 1 - smooth(back) : smooth(down);
    return { wait: k, x: { cat: 0.52, bird: 0.15, sun: -0.20, camel: -0.05 }[this.act(i)] ?? 0.10, bow: 0.55 * Math.sin(Math.PI * k), roll: 5 * k, r: 1 + 0.9 * k, flat: back > 0 ? 0 : Math.max(0, 1 - Math.abs(t - T.away - 0.75) / 0.07), hop: back > 0 || down < 1 ? 0 : 0.05 * Math.max(0, Math.sin((t - T.away) * 4.2)) };
  }
  greeting(i, t) { const { few, whole, read } = this.said(i), step = this.plan.steps[i], w = step.words.map((_, q) => { const a = few + q * 0.26, b = read + q * 0.42; return { up: smooth((t - a + 0.1) / 0.3), lit: 0.6 * during(t, whole + 0.36, whole + 1.0, 0.15), hop: 0.7 * Math.max(0, Math.sin(Math.PI * clamp01((t - b) / 0.32))) }; }), s = t - whole + 0.05; return { line: step.line, words: w, stop: s < 0 ? null : { at: [0, s < LAND ? 1.05 * (1 - (s / LAND) ** 2) : s < 0.62 ? 0.17 * Math.sin((Math.PI * (s - LAND)) / 0.26) : 0, 0], flat: Math.max(0, 1 - Math.abs(s - LAND) / 0.06) }, red: 0.6 * during(t, whole + 0.3, whole + 0.9, 0.12), beam: { word: Math.min(step.words.length - 1, Math.max(0, Math.floor((t - read) / 0.42))), k: 0.9 * during(t, read, read + 0.42 * step.words.length + 0.4, 0.15) } }; }
  /** Steps 3 and 9: the sentence stands whole; its capital and its stop take their turn. */
  whole(i, t) {
    const { capital, stop } = this.said(i), step = this.plan.steps[i], rules = step.act === 'rules', c = t - capital, s = t - stop, ring = Math.max(0, Math.sin(c * 9)) * Math.exp(-Math.max(0, c) * 1.6) * (c > 0 ? 1 : 0), dim = rules ? after(t, capital + 0.2, 0.5) : 0;
    const on = rules ? [0, 99, 99] : this.turns(i), k = rules ? 0 : on.filter((q) => t >= q).length - 1, line = rules ? step.line : [0, 2, 5][k], words = this.plan.lines[line], a = t - on[k]; if (!rules && k > 0) { const d = a - 0.55; return { line, words: words.map((_, q) => ({ up: smooth((a - 0.12 * q) / 0.24), lit: k > 1 ? 0.35 * after(t, on[k] + 1.1, 0.4) : 0, hop: 0.7 * Math.max(0, Math.sin(Math.PI * clamp01((a - 1.2 - q * 0.22) / 0.3))) })), stop: d < 0 ? null : { at: [0, (d < LAND ? 1.05 * (1 - (d / LAND) ** 2) : d < LAND + 0.26 ? 0.17 * Math.sin((Math.PI * (d - LAND)) / 0.26) : 0) + (k > 1 ? 0.15 * Math.max(0, Math.sin(d * 6)) * Math.exp(-Math.max(0, d - 1.2)) * (d > 1.2 ? 1 : 0) : 0), 0], flat: Math.max(0, 1 - Math.abs(d - LAND) / 0.06) }, cap: 0.3, red: s > 0 ? 0.55 * Math.exp(-s * 0.6) + 0.15 : 0 }; }
    return { line: step.line, words: step.words.map((_, q) => ({ up: 1, lit: 0, capHop: q ? 0 : ring })), stop: { at: [0, rules ? 0 : s < -0.36 ? 0 : s < 0 ? 0.8 * Math.sin(Math.PI * clamp01((s + 0.36) / 0.36)) : 0.15 * Math.max(0, Math.sin((Math.PI * s) / 0.26)) * (s < 0.26 ? 1 : 0), 0], flat: Math.max(0, 1 - Math.abs(s) / 0.07) }, cap: c > 0 ? 0.55 * Math.exp(-c * 0.5) + (rules ? 0.3 : 0.2) : 0, red: s > 0 ? 0.55 * Math.exp(-s * 0.6) + 0.15 : 0, dim: 0.8 * dim };
  }

  /* ---------------------------------------------------------------- 1: two friends wave; "We play ball" */
  hello(i, t) {
    const { few, whole } = this.said(i), L = whole + 0.36, X = 0.84, s = t - L - 0.25, turn = after(t, L - 0.35, 0.45), A = [-X, FLOOR, LANE, 0.16 + 0.72 * turn], B = [X, FLOOR, LANE, -0.16 - 0.72 * turn], hold = 0.27, ball = this.tossed(s, before(A, hold, 0.70), before(B, hold, 0.72), 1.25), got = s > 1.25;
    /* thrown, caught, and held out to the child: "let us read some!" */ const look = t < few ? null : t < L - 0.3 ? [0, 2.9, -3.2] : t < L + 0.3 ? [(X) * 0.9, 1.72, LANE] : t < L + 2.1 ? ball.at : null, laugh = Math.max(0.8 * during(t, 0.3, 1.6, 0.3), 0.9 * during(t, L + 0.3, 99, 0.4)), free = after(t, L + 0.42, 0.3);
    return { people: { rani: kid(A, { look, laugh, holds: { ball: ball.at, k: 1 - after(t, L + 0.25, 0.15) }, hands: [[{ fn: 'clap', k: during(t, L + 1.5, L + 3.4, 0.3) }, { wave: 1, k: during(t, L + 3.5, 99, 0.4) }], [{ fn: 'clap', k: during(t, L + 1.5, L + 3.4, 0.3) }]] }), gopi: kid(B, { look: t > L - 0.3 && t < L + 0.3 ? [-X * 0.9, 1.6, LANE] : look, laugh: laugh * 0.9, hands: [[{ fn: 'ready', k: during(t, L - 0.2, L + 1.5, 0.35) }], [{ wave: 1, k: during(t, 0.25, few, 0.35) }, { fn: 'ready', k: during(t, L - 0.2, L + 1.5, 0.35) }]], holds: { ball: got ? ball.at : before(B, hold, 0.72), k: smooth((s - 0.95) / 0.28) } }) }, ball, free };
  }
  /** A ball in the air: from hand to hand with one bounce on the floor; `s` seconds after it left. */
  tossed(s, a, b, long = 1.2) {
    const k = clamp01(s / long), R = 0.135, low = FLOOR + R; if (k <= 0) return { at: a, spin: 0 }; if (k >= 1) return { at: b, spin: 5 }; const q = 0.58, x = mix(a[0], b[0], k), z = mix(a[2], b[2], k); const y = k < q ? mix(a[1], low, (k / q) ** 2) + 0.22 * Math.sin((Math.PI * k) / q) * (1 - k / q) : low + (b[1] + 0.18 - low) * Math.sin((Math.PI / 2) * ((k - q) / (1 - q)) ** 0.8) - 0.18 * smooth(((k - q) / (1 - q) - 0.6) / 0.4); return { at: [x, y, z], spin: k * 5, flat: Math.max(0, 1 - Math.abs(k - q) / 0.04) };
  }

  /* ---------------------------------------------------------------- 2: the cat comes along the wall and sits */
  /** How she sits, at the child's side of the wall. */
  sits(a, t, at, k = 1, tail = 0.4) { const [x, z, yaw] = at, hips = a.body.at.hips[1], p = as(a.STAND, { x, y: WALL, z, yaw, smile: 0.7, wag: 0.5 }); return { ...sit(p, a.home, k, hips * 0.60, 0.74), tail: [-0.95 * k, tail], neck: [0.08 * Math.sin(t * 0.37), 0], head: [0.06 * Math.sin(t * 0.5), 0, 0.05 * Math.sin(t * 0.7)], eyes: { ...p.eyes, soft: 0.2 } }; }
  /** She licks her fore paw and strokes it over her ear. */
  washes(p, t, k) { if (k <= 0) return p; const w = (t * 1.25) % 1, up = 0.5 - 0.5 * Math.cos(w * TAU), f = p.feet.map((q) => [...q]), l = f[0]; f[0] = [mix(l[0], 0.012, k), mix(l[1], 0.175 + 0.055 * up, k), mix(l[2], l[2] + 0.055 + 0.01 * up, k), mix(l[3], 1.5, k), mix(l[4], 1.3, k)]; return { ...p, feet: f, head: [mix(p.head[0], 0.18, k), mix(p.head[1], 0.36 + 0.10 * up, k), mix(p.head[2], 0.30 * up, k)], neck: [mix(p.neck[0], 0.10, k), mix(p.neck[1], 0.22, k)], tongue: 0.8 * k * (1 - up), curl: 0.5, jaw: 0.35 * k * (1 - up), eyes: { ...p.eyes, happy: 1, lid: Math.max(p.eyes.lid, 0.9 * smooth((k - 0.4) / 0.4)) } }; }
  cat(i, t, A) {
    const a = A.billi, H = a.home, T = this.times(i), X0 = -2.35, X1 = -0.12, Z = SIZE.billi, end = T.true1 - 0.05, k = go(t, -0.9, end, 0.10), s = (X1 - X0) * k, side = Math.PI / 2, gait = { long: 0.33, high: 0.030, fold: 0.7, nod: 0.5 }; let p = as(a.STAND, { x: X0 + s, y: WALL, z: WZ, yaw: side - 0.0, smile: 0.7, tail: [1.45, 0.12 * Math.sin(t * 3)], wag: 0.4 });
    const on = 1 - after(t, end - 0.12, 0.2); if (on > 0) p = blend(p, walk(p, H, s / Z, gait), on); const FACE = 0.42, up2 = during(t, T.true2 - 0.95, T.true2 - 0.02, 0.42), up3 = t > T.put ? during(t, T.put - 0.1, T.true3 - 0.02, 0.34) : 0, turn1 = (t - T.true1 + 0.02) / 0.42;
    if (t > end - 0.02) { const at = [X1, WZ, mix(side, FACE, smooth(turn1))], q = clamp01(after(t, T.true1 - 0.02, 0.45) - Math.max(up2, up3)); p = q > 0.001 ? this.sits(a, t, at, q) : turning(as(p, { yaw: at[2], tail: [1.2, 0.1] }), H, clamp01(turn1), side, FACE, 2, 0.02); /* the tail comes down once, slowly, and lies still */ { const e = after(t, T.true1 - 0.1, 0.9); p.tail = [mix(1.3, -0.95, e), mix(0.1, 0.35, e)]; p.wag = 0.12; } if (turn1 > 0 && turn1 < 1) { const w = turning(p, H, turn1, side, FACE, 2, 0.02); p.yaw = w.yaw; } p = this.washes(p, t, during(t, T.true1 + 0.45, T.true2 - 0.95, 0.25)); if (T.true2 - T.true1 < 1.7) p = this.washes(p, 0, 0); p = this.washes(p, t, during(t, T.true2 + 0.7, T.away + 0.4, 0.3)); if (t > T.away + 0.5) { p.look = 'stone'; p.head[1] += 0.12 * during(t, T.away + 0.5, T.put, 0.4); p.head[0] -= 0.35 * during(t, T.away + 0.5, T.put, 0.4); } glad(p, during(t, T.true3 + 0.5, T.true3 + 1.6, 0.4)); }
    return { pets: { billi: p } };
  }

  /* ---------------------------------------------------------------- 3: the capital and the stop, alone and big */
  rules(i, t, A) {
    const { capital, stop } = this.said(i), a = A.billi, c = t - capital + 0.55, s = t - stop + 0.45; let p = this.sits(a, t, [mix(-0.12, 1.02, 0) + 1.10, WZ, -0.50], 1); const watch = after(t, capital - 0.2, 0.4), pat = Math.max(0, Math.sin(Math.PI * clamp01((t - stop - 1.35) / 0.55))); p.head = [p.head[0] - 0.34 * watch, p.head[1] - 0.06 * watch, p.head[2]]; if (pat > 0) { p.feet = p.feet.map((q) => [...q]); p.feet[1] = [p.feet[1][0] - 0.05 * pat, p.feet[1][1] + 0.10 * pat, p.feet[1][2] + 0.12 * pat, 0.6 * pat, 0.2 * pat]; }
    return { pets: { billi: p }, alone: { cap: { at: [-0.62, WALL, WZ - 0.0], k: smooth(c / 0.55), ring: c > 0.55 ? Math.sin((c - 0.55) * 15) * Math.exp(-(c - 0.55) * 2.4) : 0 }, stone: { at: [0.30 - 0.03 * pat, WALL, WZ], k: smooth(s / 0.45), hop: s > 0.45 ? 0.14 * Math.abs(Math.sin((s - 0.45) * 7)) * Math.exp(-(s - 0.45) * 2.6) : 0, roll: -0.4 * pat } } };
  }

  /* ---------------------------------------------------------------- 4: a parakeet comes down on the wall; the girl sees it */
  perched(a, t, at, k3 = 0) { const [x, y, z, yaw] = at, q = Math.floor(t * 0.62), u = smooth(clamp01((t * 0.62 - q) / 0.22)), side = mix(some3(q - 1), some3(q), u); return as(a.STAND, { x, y, z, yaw, head: [0.45 * side * (1 - k3), 0.03, 0.22 * side], smile: 0, wag: 0.4 }); }
  /** It flies from `a` to `b` in `long` seconds and folds its wings as it lands. */
  flies(A, s, long, a, b, bow, t) { const u = clamp01(s / long), k = 1 - (1 - u) ** 1.6, on = smooth(u / 0.08) * (1 - smooth((u - 0.90) / 0.10)), w = t * 7.4 * TAU * 0.62, x = mix(a[0], b[0], k), y = mix(a[1], b[1], k) + bow * Math.sin(Math.PI * k), z = mix(a[2], b[2], k), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]); const brake = smooth((u - 0.62) / 0.2) * on, p = as(A.STAND, { x, y: y - 0.02 * on * Math.cos(w), z, yaw: mix(yaw, b[3], smooth((u - 0.7) / 0.3)), pitch: 0.75 * on * (1 - brake) - 0.15 * brake, span: on, beat: Math.cos(w), beat2: Math.sin(w), wings: [0, 0], head: [0, -0.5 * on * (1 - brake), 0], tail: [0.3 * brake, 0], smile: 0 }); p.feet = p.feet.map(([fx, fy, fz, fold, toe]) => [fx, fy + 0.012 * on, fz - 0.02 * on * (1 - brake) + 0.02 * brake, fold + 0.8 * on * (1 - brake), toe]); return p; }
  bird(i, t, A) {
    const a = A.tota, T = this.times(i), P = [1.22, WALL, WZ + 0.0, -0.55], S0 = T.true1 - 1.05; let p = null; if (t > S0 - 0.35) p = t < T.true1 + 0.1 ? this.flies(a, t - S0 + 0.35, 1.45, [2.9, 2.3, -2.0], P, 0.10, t) : this.perched(a, t, P);
    if (t > T.true1 + 0.1) { const h = clamp01((t - T.true2) / 0.5); if (h > 0 && h < 1) p = hop(p, a.home, h, 0.05); const open = during(t, T.true2 + 0.05, T.true2 + 1.3, 0.25); p.span = 0.75 * open; p.beat = 0.7 * Math.sin(t * 15) * open; p.jaw = Math.max(p.jaw, 0.8 * during(t, T.true1 + 0.5, T.true1 + 0.75, 0.08), 0.9 * during(t, T.true2 + 0.5, T.true2 + 0.8, 0.08)); const r = t - T.put; if (r > 0 && r < 1.9) { const w = r / 1.9; p = this.flies(a, r, 1.9, P, P, 0, t); const c = w * TAU; p.x = P[0] - 0.42 * Math.sin(c); p.y = WALL + 0.34 * Math.sin(Math.PI * w) ** 0.8; p.z = P[2] - 0.16 * (1 - Math.cos(c)); p.yaw = mix(P[3], P[3] - TAU, smooth(w)); } }
    const B = p ? [p.x, p.y + 0.30, p.z] : [1.2, 2.2, -2.2], see = after(t, T.true1 - 0.75, 0.35), awe = during(t, T.true1 - 0.7, T.true1 + 0.5, 0.25), point = Math.max(during(t, T.true1 + 0.15, T.true2 - 0.4, 0.35), during(t, T.true2 + 0.1, T.away + 0.8, 0.35), during(t, T.true3 - 0.3, 99, 0.35)), eyeUp = [0.2 + 0.5 * Math.sin(t * 1.3), 2.3, -2.6];
    return { pets: p ? { tota: p } : {}, people: { rani: kid([-1.22, FLOOR, LANE, 0.62], { look: blend(eyeUp, B, see), brow: 0.9 * awe, laugh: 0.9 * Math.max(during(t, T.true1 - 0.2, T.away + 0.3, 0.3), during(t, T.true3 - 0.2, 99, 0.3)), lean: 0.04 + 0.08 * see, hands: [[{ k: point, fn: 'point', to: [B[0], B[1] - 0.04, B[2]] }], [{ k: during(t, T.true1 - 0.5, T.away, 0.4), fn: 'heart' }]] }) } };
  }

  /* ---------------------------------------------------------------- 5: he runs across, turns, and comes back to where he stood */
  /** Where he is `far` metres along his round: to the right in front, a bow, back behind, a bow. */
  along(far) { const { x0, x1, r } = ROUND, S = x1 - x0, B = Math.PI * r, k = clamp(far, 0, LOOP); if (k < S) return [x0 + k, LANE, Math.PI / 2]; if (k < S + B) { const a = (k - S) / r; return [x1 + r * Math.sin(a), LANE - r + r * Math.cos(a), Math.PI / 2 + a]; } if (k < 2 * S + B) return [x1 - (k - S - B), LANE - 2 * r, 1.5 * Math.PI]; const a = (k - 2 * S - B) / r; return [x0 - r * Math.sin(a), LANE - r - r * Math.cos(a), 1.5 * Math.PI + a]; }
  boy(i, t) {
    const T = this.times(i), goes = [T.true1, T.true2, T.true3, ...(this.win < Infinity ? [this.win + 0.9] : [])], n = goes.filter((q) => t > q - 0.06).length, s = n ? t - goes[n - 1] + 0.06 : 99, run = n && s < TRIP, k = clamp01(s / TRIP), FACE = 0.34;
    if (run) { const far = LOOP * go(s, 0, TRIP, 0.13), [x, z, yaw] = this.along(far), on = smooth(s / 0.22) * (1 - smooth((s - TRIP + 0.26) / 0.26)), face = yaw > Math.PI ? FACE + TAU : FACE, turn = k < 0.5 ? smooth(s / 0.20) : 1 - smooth((s - TRIP + 0.30) / 0.30); return { people: { gopi: kid([x, FLOOR, z, mix(face, yaw, turn)], { pose: 'run', far, amount: on, laugh: 0.62 + 0.3 * Math.sin(t * 3) ** 2, smile: 1 }) } }; }
    /* he stands: looks at the words, gets ready, and after a run he puffs and laughs */ const puffed = n ? 1 - smooth((s - TRIP) / 1.6) : 0, set = Math.max(during(t, T.true1 - 0.75, T.true1, 0.25), during(t, T.true2 - 0.55, T.true2, 0.2), during(t, T.true3 - 0.6, T.true3, 0.2)), wait = this.waits(i, t) ? 1 : 0;
    return { people: { gopi: kid([ROUND.x0, FLOOR, LANE, FACE], { smile: 1, look: wait ? [0.10, WALL + 0.1, WZ] : t < T.true1 - 0.7 ? [0, 2.9, -3.2] : null, laugh: 0.75 * puffed, lean: 0.04 + 0.16 * set + 0.05 * puffed * (0.5 + 0.5 * Math.sin(t * 7)), crouch: 0.035 * set, hands: [[{ k: set, fn: 'set', q: 1 }, { k: wait, fn: 'point', to: [0.10, WALL + 0.1, WZ] }], [{ k: set, fn: 'set', q: -1 }]] }) } };
  }

  /* ---------------------------------------------------------------- 6: the sun comes up over the well and is hot */
  sun(i, t, A) {
    const T = this.times(i), a = A.billi, rise = smooth((t - T.true1 + 0.3) / 1.5), h = HOURS[i], az = (h.side * Math.PI) / 180, el = (h.up * Math.PI) / 180, sun = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)], X0 = 0.20, X1 = 1.16, t0 = T.true2 - 0.6, t1 = t0 + 2.0;
    const wipe = Math.max(during(t, T.true1 + 0.9, T.true1 + 2.3, 0.35), during(t, T.true3 + 0.1, T.true3 + 1.5, 0.35)), puff = Math.max(during(t, T.true1 + 2.1, T.true1 + 2.9, 0.2), during(t, T.true3 + 1.4, T.true3 + 2.1, 0.2), this.win < Infinity ? during(t, this.win + 1.0, this.win + 1.8, 0.2) : 0), fan = after(t, T.true1 + 0.7, 0.5), k = go(t, t0, t1, 0.15), gait = { long: 0.33, high: 0.03, fold: 0.7, nod: 0.6 };
    /* the cat sits in the sun; it is too hot for her; she goes into the shade of the parasol and lies down there */ let c = as(a.STAND, { x: mix(X0, X1, k), y: WALL, z: WZ, yaw: Math.PI / 2, smile: 0.3, tail: [0.7, 0], wag: 0.15 }); const up = (t - t0 + 0.45) / 0.45; if (k > 0 && k < 1) { const on = smooth(k / 0.1) * (1 - smooth((k - 0.9) / 0.1)); c = blend(c, walk(c, a.home, ((X1 - X0) * k) / SIZE.billi, gait), on); } if (k <= 0) { c = this.sits(a, t, [X0, WZ, mix(0.3, Math.PI / 2, smooth(up))], 1 - smooth(up * 1.2)); c.jaw = Math.max(c.jaw, 0.35 * during(t, T.true1 + 0.8, t0 - 0.3, 0.3)); c.tongue = 0.5 * during(t, T.true1 + 0.8, t0 - 0.3, 0.3); } if (k >= 1) { const d = after(t, t1, 0.8), turn = (t - t1) / 0.5; c = { ...loaf(as(c, { yaw: mix(Math.PI / 2, 0.62, smooth(turn)), tail: [mix(0.7, -0.15, d), 0.2 * d], pitch: -0.17 * d }), a.home, d, a.body.at.hips[1] * 0.74, 0.40) }; glad(c, Math.max(during(t, t1 + 0.9, T.true3 + 0.2, 0.5), during(t, T.true3 + 1.6, T.true3 + 3, 0.5))); }
    const wait = this.waits(i, t) ? 1 : 0;
    return { disc: 1, rise, heat: fan, shade: { at: [X1 + 0.02, WALL + 0.10, WZ], sun }, pets: { billi: c }, people: { gopi: kid([-1.40, FLOOR, LANE, 0.42], { look: t < T.true1 + 0.7 ? [2.6, 2.1, -6] : null, smile: 0.8, laugh: 0.55 * during(t, T.true2 + 0.2, T.true2 + 1.6, 0.3), lean: 0.02 - 0.05 * puff, nod: 0, brow: 0.8 * Math.max(wipe, puff), puff, hands: [[{ k: 1, fn: 'fan', much: fan }], [{ k: wipe, fn: 'brow' }, { k: wait, fn: 'point', to: [-0.20, WALL + 0.1, WZ] }]], fan }) } };
  }

  /* ---------------------------------------------------------------- 7: three friends and a ball, from hand to hand and back */
  ball(i, t) {
    const T = this.times(i), ONE = 1.38, FLY = 1.0, spot = [[-1.50, FLOOR, LANE, 0.72], [0.0, FLOOR, LANE - 0.42, 0.0], [1.50, FLOOR, LANE, -0.72]], from = [before(spot[0], 0.27, 0.71), before(spot[1], 0.27, 0.73), before(spot[2], 0.27, 0.72)], ORDER = [0, 1, 2, 1];
    /* their game goes on as long as the sentence is whole; while its stop is away they hold the ball and wait */ const first = Math.ceil((T.away + 0.5 - T.true1) / ONE), q = t < T.true1 ? 0 : t < T.true3 ? Math.min(first, (t - T.true1) / ONE) : first + (t - T.true3) / ONE, j = Math.floor(q), s = (q - j) * ONE, a = ORDER[j % 4], b = ORDER[(j + 1) % 4], going = t > T.true1 && !(t < T.true3 && q >= first), ball = going ? this.tossed(s - 0.10, from[a], from[b], FLY) : { at: from[a], spin: 0 }, gone = going ? after(s, 0.08, 0.14) : 0, come = going ? smooth((s - 0.78) / 0.28) : 0, wait = this.waits(i, t) ? 1 : 0;
    const one = (w, n) => { const has = w === a ? 1 - gone : w === b ? come : 0, next = w === b && going ? smooth(s / 0.25) * (1 - come) : 0, cheer = going && w !== b && w !== a ? 1 : going && w === a ? after(s, 0.35, 0.25) * (1 - after(s, 1.22, 0.16)) : 0, hops = cheer * Math.abs(Math.sin(((t * 1.9 + w * 0.3) % 1) * Math.PI)) * 0.075, [x, y, z, yaw] = spot[w]; return kid([x, y + hops, z, yaw], { look: t < T.true1 - 0.4 ? [0, 2.9, -3.2] : wait ? null : /* their eyes go with the ball, but no chin sinks to the chest */ [mix(ball.at[0], 0, 0.15), Math.max(1.42, ball.at[1] + 0.25), mix(ball.at[2], 0, 0.22)], laugh: going ? 0.62 + 0.3 * Math.sin(t * 2.3 + w * 2) ** 2 : 0.5 * (1 - wait), smile: 0.95, holds: { ball: has > 0.5 && w === a ? ball.at : from[w], k: has }, hands: [[{ fn: 'ready', k: next }, { fn: 'clap', k: cheer }], [{ fn: 'ready', k: next }, { fn: 'clap', k: cheer }]], n }); };
    return { ball, people: { rani: one(0), bittu: one(1), gopi: one(2) } };
  }

  /* ---------------------------------------------------------------- 8: a camel walks past, both legs of one side together */
  camel(i, t, A) {
    const a = A.oont, T = this.times(i), goes = [T.true1, T.true2, T.true3], n = goes.filter((q) => t > q - 0.05).length, g = GOES[Math.max(0, n - 1)], s = n ? t - goes[n - 1] + 0.05 : 0, q = n ? s / g[3] : 0, base = as(a.STAND, { y: FLOOR, z: CAMEL, yaw: Math.PI / 2, smile: 0.8, chew: 0.6, tail: [-0.16, 0] }), { s: far, pose } = paces(base, a.home, q, g[1] / SIZE.oont, g[2]), p = { ...pose, x: g[0] + far * SIZE.oont };
    /* standing, it turns its head to the child and blinks */ const rest = n ? after(s, g[3] - 0.25, 0.6) : 1 - after(t, T.true1 - 0.45, 0.4), to = rest * (t > T.true2 - 0.5 && t < T.true2 ? 1 - after(t, T.true2 - 0.5, 0.45) : 1) * (t > T.true3 - 0.5 && t < T.true3 ? 1 - after(t, T.true3 - 0.5, 0.45) : 1); p.neck = [p.neck[0] - 0.42 * to, p.neck[1]]; p.head = [p.head[0] - 0.62 * to, p.head[1] + 0.05 * to, p.head[2] - 0.05 * to]; p.eyes = { ...p.eyes, soft: 0.25 }; if (this.win < Infinity) { const w = t - this.win; p.neck = [p.neck[0], p.neck[1] + 0.16 * Math.sin(w * 6) * during(w, 0.2, 2.0, 0.3)]; glad(p, during(w, 0.3, 2.4, 0.4)); } return { pets: { oont: p } };
  }

  /* ---------------------------------------------------------------- 9: all of them in the evening; three sentences come back, and those they tell of answer */
  all(i, t, A) {
    const { capital, stop, well } = this.said(i), glee = after(t, well - 0.2, 0.4), c = A.oont, on = this.turns(i), at = (k) => t - on[k], now = (k) => during(t, on[k] + 0.3, k < 2 ? on[k + 1] : 99, 0.3); void capital; void stop;
    /* the camel goes two steps on the spot of its turn */ const o = as(c.STAND, { x: 0.50, y: FLOOR, z: CAMEL, yaw: 1.20, smile: 0.9, chew: 0.5, tail: [-0.16, 0] }), { pose, s } = paces(o, c.home, (at(2) - 0.35) / 1.7, 0.42, 3, { high: 0.16 }), camel = { ...pose, x: 0.19 + Math.sin(1.2) * s * SIZE.oont, z: CAMEL - 0.10 + Math.cos(1.2) * s * SIZE.oont }; camel.head = [camel.head[0] - 0.45, camel.head[1], camel.head[2]]; glad(camel, during(t, on[2] + 2.0, on[2] + 3.4, 0.4));
    const cat = this.washes(this.sits(A.billi, t, [-0.43, WZ, 0.18], 1), t, now(0) * 0.999), wave = (q, d) => [{ wave: 1, k: during(t, well + q, 99, 0.35) }, ...(d ?? [])], run = now(1) * (1 - glee), hopB = Math.abs(Math.sin(at(1) * 7.2)) * 0.05 * run;
    return { pets: { billi: cat, tota: this.perched(A.tota, t, [0.84, WALL, WZ, -0.25]), oont: camel }, people: { rani: kid([-1.80, FLOOR, LANE, 0.40], { laugh: 0.8 * glee, hands: [wave(0), []] }), gopi: kid([-1.16, FLOOR + hopB, LANE - 0.02, 0.26], { laugh: 0.8 * Math.max(glee, run), jog: run, hands: [[{ k: run, fn: 'set', q: Math.sin(at(1) * 7.2) }], wave(0.15, [{ k: run, fn: 'set', q: -Math.sin(at(1) * 7.2) }])] }), bittu: kid([1.84, FLOOR, LANE, -0.40], { laugh: 0.8 * glee, hands: [[], wave(0.3)] }) } };
  }
  /** When each of the three sentences of the last step stands up. */
  turns(i) { const { capital, stop, well } = this.said(i), c = Math.max(0, capital); return [0, Math.max(c + 1.0, stop - 0.55), Math.max(stop + 1.25, well - 0.1)]; }
}
void clamp; void track; void Chaal; void HANDS;
