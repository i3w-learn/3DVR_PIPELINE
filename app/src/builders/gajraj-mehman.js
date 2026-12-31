/**
 * Hathi Raja as a guest (gajraj.js, steps 5 to 9): he eats puri and halwa with his eyes shut for joy; he looks at the
 * chair, at himself, at the child, and sits down very slowly; the chair says चर-चर-चर and folds up under him, and he
 * laughs most of all; the whole song once more, with the girl on his trunk; and he goes home with his ladoos. Each act
 * gives the same numbers as those in gajraj-natak.js, which puts them all into one pose.
 */
import { ALL, BYE, CREAK, EAT, ROUND, SIT, bumps, sits } from './gajraj-katha.js';
import { shaped } from './gajraj-chaal.js';
import { BOWL as DEEP, onPile, onTable } from './gajraj-khana.js';
import { after, clamp01, during, mix, nudge, smooth } from './gajraj-stuff.js';

const PI = Math.PI;
/** Where the boy holds up a puri for him, in the song of the whole class; where the plate of ladoos is held out. */
export const FEEDS = [0.61, 0.69, -2.20], OFFERS = [0.56, 0.79, -2.25];
/** Where her hand takes the tip of his trunk at "come to my house", at her waist; she pulls a little to the beat. */
export const COMES = (c) => [-1.27 - 0.045 * Math.sin((c - 24) * PI / 2) ** 2, 0.62 + 0.012 * Math.sin(c * PI), -2.46];
/** The dance: his trunk goes once round her waist, low (he bows to her) and lifted. The last links lie level, in a ring. */
const RINGS = { side: [-0.21, -0.015, 0.04, -0.836, -0.715], low: { up: [0.032, 0.298, 0.450, -0.141, -0.409], nod: 0.435, yaw: 0.35, down: 0.099 }, high: { up: [-0.066, 0.314, 0.465, -0.231, -0.419], nod: 0.338, yaw: 0.39, down: 0 } };
const dance = (b) => { const y = after(b, ALL.closed - 0.3, ALL.high - ALL.closed + 0.3) * (1 - after(b, ALL.lowers, ALL.down - ALL.lowers)), k = during(b, ALL.rides, ALL.down + 2.6, 1.7), shut = after(b, ALL.closed - 1.2, 1.3) * (1 - after(b, ALL.down, 1.0)), L = RINGS.low, H = RINGS.high; return { k, y, shut, swings: Math.sin((b - ALL.high + 0.5) * PI / 2) * during(b, ALL.high - 1.0, ALL.lowers + 1.0, 1.2), up: L.up.map((v, i) => mix(v, H.up[i], y)), nod: mix(L.nod, H.nod, y), yaw: mix(L.yaw, H.yaw, y), down: mix(L.down, H.down, y) }; };
/** A place that goes softly from one to the next: [beat, [x, y, z]] … */
const route = (keys, b) => { if (b <= keys[0][0]) return keys[0][1]; for (let n = 1; n < keys.length; n += 1) if (b < keys[n][0]) { const k = smooth((b - keys[n - 1][0]) / (keys[n][0] - keys[n - 1][0])); return keys[n][1].map((v, i) => mix(keys[n - 1][1][i], v, k)); } return keys.at(-1)[1]; };
const over = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z], TOP = onPile(8), BOWL = onTable(DEEP[0], 0.15, DEEP[1]);
/** Where he waits and smells while the basket is lifted off: on his own side, clear of the basket and of the boy. */
const SMELLS = over(TOP, -0.74, 0.16, 0.22);
const FIRST = [[2.6, SMELLS], [4.2, over(TOP, -0.30, 0.34, 0.12)], [5.5, over(TOP, 0, 0.045, 0)], [6.0, over(TOP, 0, 0.045, 0)], [6.8, over(TOP, 0.12, 0.30, 0.02)], [7.6, over(BOWL, 0, 0.03, 0)], [8.0, over(BOWL, 0, 0.03, 0)], [9.6, over(BOWL, -0.50, 0.75, 0.15)]];
const THEN = [[0.4, over(TOP, -0.30, 0.50, 0.12)], [2.3, over(onPile(6), -0.03, 0.05, 0.02)], [3.2, over(onPile(3), 0.03, 0.07, 0.02)], [4.1, over(TOP, -0.40, 0.20, 0.10)], [5.0, over(TOP, -0.62, 0.66, 0.14)]];
/** A laugh that shakes the whole of him: 0 to 1 and back, slower than a small one's. */
const ha = (t) => 0.5 + 0.5 * Math.sin(t * 10.5);
/** A mixed shape; what is left over hangs at rest, or, where he sits, curled up a little (`own`), so that the tip never lies in the sand. */
const many = (list, own = 0) => { const left = Math.max(0, 1 - list.reduce((s, [, k]) => s + k, 0)); return shaped([...list, ['rest', left * (1 - own)], ['curl', left * own]]); };

export const Mehman = {
  /** Beats since the question of this step was answered; far below 0 while it is not. */
  since(s, b) { const w = this.won ? this.won(s) : Infinity; return Number.isFinite(w) ? b - (w - s.beat0) / s.beat : -99; },

  /** One puri with the finger of his trunk, a dip in the halwa, eyes shut for joy; after the answer the whole pile. */
  eat(s, t, b, eyes) {
    const w = this.since(s, b), gone = b - w, reaches = (v) => Math.max(after(v, 0.2, 1.8) * (1 - after(v, 8.0, 2.2)), after(v - gone, 0.3, 1.9) * (1 - after(v - gone, 3.8, 1.6))), feeds = (v) => Math.max(after(v, 8.0, 2.1) * (1 - after(v, 10.7, 1.9)), after(v - gone, 3.8, 1.8) * (1 - after(v - gone, 7.5, 1.8)));
    const r = reaches(b), f = feeds(b), joy = Math.max(during(b, 9.7, 13.0, 0.8), during(w, 5.4, 9.2, 0.8)), chew = Math.max(during(b, 10.4, 14.2, 0.6), during(w, 6.6, 12.0, 0.8)), smell = during(b, 0.6, 4.4, 0.8), kid = Math.max(during(b, 13.2, 19, 0.9), after(w, 9.2, 0.9), after(b, 13.2, 0.9) * (1 - after(w, 0, 1.3)));
    return { trunk: (u) => { const v = this.beat(s, u), q = reaches(v), e = feeds(v), a = during(v, 0.8, 4.2, 0.8) * (1 - q); return { up: many([['offer', q], ['feed', e], ['sniff', a * 0.75]], 0.45), side: [0, 0, 0.01, 0.02, 0.03].map((n) => n * Math.sin(u * 1.9) * (1 - q) * (1 - e) + a * 0.06) }; },
      hold: [...(w > 0 ? route(THEN, w) : route(FIRST, b)), r], head: [0.03 + 0.10 * r - 0.17 * f - 0.05 * joy + 0.03 * Math.sin(b * 2.9) * chew, this.toward(this.way(s), b, onTable(0, 0, 0), 0.85 * Math.max(r, smell) * (1 - kid)) + this.toward(this.way(s), b, eyes.child, kid, 0.55), 0.05 * Math.sin(b * 0.8) * joy], jaw: Math.max(0.72 * during(b, 8.6, 10.2, 0.6), 0.78 * during(w, 4.2, 7.2, 0.7), chew * 0.17 * Math.abs(Math.sin(b * 1.45))),
      shut: 0.94 * joy, joy: 0.35 + 0.65 * Math.max(joy, 0.6 * kid), smile: 0.8 + 0.2 * joy, wide: 0.55 * smell * (1 - joy), brow: [0.25 + 0.6 * smell, 0.25 + 0.6 * smell], ears: 0.30 * smell + 0.35 * joy, finger: Math.max(0.2, 0.9 * during(b, 4.6, 5.8, 0.4), 0.8 * during(w, 1.6, 2.6, 0.4)), look: kid > 0.5 ? eyes.child : b < 0.4 ? eyes.child : r > 0.2 || smell > 0.3 ? onTable(-0.05, 0.12, -0.04) : eyes.child, sway: 0.02 * Math.sin(b * PI / 2) * joy };
  },

  /** He looks at the chair, down at himself, at the child: well … Then he turns round and lets himself down. */
  sit(s, t, b, eyes) {
    const sees = during(b, 1.8, 5.4, 0.8), self = during(b, 5.2, 7.3, 0.7), doubt = during(b, 7.0, 11.0, 0.8), down = during(b, SIT.sinks - 0.5, SIT.sits, 1.2), done = after(b, SIT.sits - 0.6, 1.0), way = this.way(s), k = sits('sit', b), look = 1 - sees - self;
    const p = way(b), belly = [p.x + Math.sin(p.turn) * 0.95, 0.55, p.z + Math.cos(p.turn) * 0.95], peek = during(b, SIT.sinks + 1.2, SIT.sinks + 3.6, 0.7);
    return { trunk: (u) => { const v = this.beat(s, u), d = during(v, SIT.sinks - 0.5, SIT.sits, 1.2), q = during(v, 5.2, 11.0, 0.8); return { up: many([['feed', 0.92 * during(v, 0.2, 12.0, 1.3)], ['tuck', after(v, 10.6, 1.8) * (1 - after(v, SIT.sinks + 1, 4))]], 0.30 + 0.55 * after(v, SIT.sinks - 1, 2)), side: [0.01, 0.02, 0.03, 0.03, 0.03].map((n) => n * Math.sin(u * 1.7)) }; },
      head: [0.02 + 0.30 * self - 0.05 * doubt + 0.05 * down - 0.06 * done, this.toward(way, b, eyes.chair, sees + 0.5 * peek) + this.toward(way, b, eyes.child, Math.max(0, look - 0.5 * peek), 0.62), 0.10 * doubt * (1 - after(b, 10, 2)) + 0.03 * Math.sin(b * 1.6) * down], roll: 0.022 * Math.sin(b * 1.7) * down, sway: 0.03 * Math.sin(b * 1.7 + 0.5) * down,
      wide: 0.45 * doubt + 0.75 * down, brow: [0.2 + 0.95 * doubt * (1 - done) + 0.5 * down, 0.2 + 0.25 * doubt + 0.6 * down], smile: 0.75 - 0.45 * doubt - 0.45 * down + 0.5 * done, joy: 0.25 + 0.6 * done, ears: 0.15 * sees + 0.45 * down, look: self > 0.5 ? belly : sees > 0.4 || peek > 0.5 ? eyes.chair : eyes.child, jaw: 0.10 * down, calm: 1 - down, tail: 0 * k };
  },

  /** Three times the chair cries, and every time he is stiller, his eyes on the child. Then down, a bump, silence, and he laughs. */
  creak(s, t, b, eyes) { return this.cries(s, t, b, eyes, CREAK, { stills: CREAK.laughs, laughs: CREAK.laughs + 11.5 }); },
  cries(s, t, b, eyes, C, { stills, laughs }) {
    const jolt = C.cries.map((c) => { const a = b - c; return a <= 0 ? 0 : Math.exp(-a * 3.0) * Math.min(1, a * 14); }), J = Math.max(...jolt), stiff = during(b, C.cries[0] - 0.1, stills, 0.28), fall = during(b, C.folds, C.lands, 0.6), bump = after(b, C.lands, 0.12) * Math.exp(-Math.max(0, b - C.lands) * 1.2), laugh = during(b, stills, laughs, 1.0), proud = 1 - after(b, C.cries[0] - 0.2, 0.2), way = this.way(s), waits = after(b, laughs - 0.8, 1.2), seen = during(b, C.cries[2] + 1.3, C.folds - 0.7, 0.5);
    const [q1, q2] = [during(b, C.lands + 0.5, C.lands + 1.7, 0.4), during(b, C.lands + 1.6, stills + 0.1, 0.4)], h = ha(t);
    return { trunk: (u) => { const v = this.beat(s, u), f = during(v, C.cries[0] - 0.1, stills, 0.28) * (1 - during(v, C.folds, C.lands, 0.6)), d = during(v, C.folds, C.lands + 0.3, 0.6), l = during(v, stills, laughs, 1.5), a = after(v, laughs - 1.5, 1.5); return { up: many([['curl', 0.2 * f + 0.85 * d], ['hail', 0.92 * l]], 0.85).map((n, i) => n + l * [0.21, 0.15, 0.02, 0, 0][i] + l * 0.030 * (i + 1) * Math.sin(u * 10.5 - i * 0.5)), side: [0.02, 0.03, 0.03, 0.03, 0.03].map((n, i) => n * Math.sin(u * 1.7) * (1 - f) + l * [0.06, 0.07, 0.04, -0.02, -0.08][i] + l * 0.02 * i * Math.sin(u * 5.2 - i * 0.5)) }; },
      head: [-0.05 * proud + 0.06 * J + 0.10 * bump - (0.14 + 0.05 * h) * laugh + 0.03 * Math.sin(b * 0.8) * waits, this.toward(way, b, eyes.child, (1 - seen) * (1 - 0.4 * q1 - 0.4 * q2) * 0.95, 0.62) + this.toward(way, b, eyes.girl, 0.5 * q1) + this.toward(way, b, eyes.boy, 0.5 * q2) + this.toward(way, b, eyes.chair, 0.6 * seen), 0.05 * proud * Math.sin(b * 1.5) + 0.06 * (jolt[0] - jolt[1]) + 0.05 * Math.sin(t * 5.2) * laugh], roll: -0.050 * jolt[0] + 0.060 * jolt[1] - 0.045 * jolt[2] + 0.02 * Math.sin(t * 10.5) * laugh, down: 0.05 * bump + 0.012 * h * laugh, pitch: 0.02 * J - 0.015 * h * laugh,
      wide: stiff * (1 - laugh), brow: [0.35 + 0.65 * stiff, 0.35 + 0.65 * stiff], smile: mix(mix(0.95, 0.12, stiff), 1, laugh), joy: Math.max(0.55 * proud, laugh, 0.75 * waits) * (1 - stiff), jaw: 0.16 * stiff * (1 - fall) + (0.36 + 0.26 * h) * laugh, ears: 0.55 * stiff * (0.8 + 0.4 * J) * (1 - fall) + 0.35 * fall + (0.18 + 0.22 * h) * laugh, calm: 1 - during(b, C.cries[0] - 0.4, C.lands + 0.6, 0.2), shut: Math.max(nudge(b, C.lands + 0.15, 0.7), nudge(b, C.lands + 1.5, 0.6), 0.95 * laugh * during(((t * 0.42) % 1), 0.05, 0.42, 0.10)), crown: 0.17 * after(b, C.lands, 0.25) * (1 - after(b, laughs - 3, 1.6)) + 0.05 * Math.sin(t * 10.5 - 0.6) * laugh, look: seen > 0.5 ? eyes.chair : q1 > 0.4 ? eyes.girl : q2 > 0.4 ? eyes.boy : eyes.child, finger: 0.3 * stiff };
  },

  /** The whole song, twice, a little quicker; between the rounds the girl swings on his trunk. */
  together(s, t, b, eyes) {
    const two = b > 60, c = two ? b - ROUND : b, way = this.way(s), C = { cries: ALL.cries.map((n) => n + (two ? 0 : 0)), folds: ALL.folds, lands: ALL.lands }, on = (v, from, to, fade) => during(two ? v - ROUND : v, from, to, fade), end = after(b, 114.9, 0.7), rest = after(b, 121, 2.5), h = ha(t);
    // The first time the chair cries as before; the second time he waits for it, three times, and it holds.
    if (!two && b > 45.5 && b < 57.2) { const o = this.cries(s, t, b, eyes, C, { stills: ALL.lands + 1.1, laughs: ALL.up + 2.2 }), k = after(b, 45.5, 0.8) * (1 - after(b, 56.2, 1)); return k > 0.999 ? o : this.mixed(this.verse(s, t, b, eyes, c, two, on, end, rest, h, way), o, k); }
    return this.verse(s, t, b, eyes, c, two, on, end, rest, h, way);
  },
  /** One act mixed with another: the same names in both. */
  mixed(a, z, k) { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(z)])) { const p = a[n] ?? (n === 'lag' ? 0.06 : undefined), q = z[n] ?? (n === 'lag' ? 0.06 : undefined); o[n] = n === 'trunk' ? (u) => { const x = p(u), y = q(u); return { up: x.up.map((v, i) => mix(v, y.up[i], k)), side: x.side.map((v, i) => mix(v, y.side[i], k)) }; } : typeof (p ?? q) === 'number' ? mix(p ?? 0, q ?? 0, k) : p && q ? q.map((v, i) => mix(p[i], v, k)) : q ?? p; } return o; },
  verse(s, t, b, eyes, c, two, on, end, rest, h, way) {
    const ask = on(b, 8, 12.4, 0.8), wide = on(b, 12.2, 20.2, 1.2), S = Math.sin(c * PI / 2) * wide, bow = on(b, 21.6, 26.2, 1.6), kind = on(b, 20, 29.0, 1), r = after(c, 29.2, 1.9) * (1 - after(c, 31.7, 1.7)), f = after(c, 31.7, 1.8) * (1 - after(c, 34.4, 1.8)), joy = on(b, 33.2, 36.6, 0.8), chew = on(b, 34, 38, 0.6), down = on(b, ALL.sinks - 0.4, ALL.sits, 1), rises = b < 10 ? during(b, ALL.rises, ALL.stands, 1) : during(b, ALL.up, ALL.free, 1), D = dance(b), ride = D.k, holds = two ? during(c, 47.4, 51.2, 0.5) : 0, [J1, J2, J3] = ALL.cries.map((n) => { const a = c - n; return two && a > 0 ? Math.exp(-a * 3.0) * Math.min(1, a * 14) : 0; }), glad = two ? after(c, 50.6, 0.8) : 0;
    return { lag: 0.07, trunk: (u) => { const v = this.beat(s, u), x = two ? v - ROUND : v, q = during(x, 12.2, 20.2, 1.2), w = Math.sin(x * PI / 2) * q, a = after(x, 29.2, 1.9) * (1 - after(x, 31.7, 1.7)), e = after(x, 31.7, 1.8) * (1 - after(x, 34.4, 1.8)), k = during(x, 23.1, 27.6, 1.1), d = during(x, ALL.sinks - 0.4, ALL.sits, 1), R = dance(v), z = R.k, n = after(v, 114.9, 0.7) * (1 - after(v, 121, 2.5)), m = Math.cos(x * PI / 2) * during(x, 4, 12.2, 1);
        return { up: many([['hang', 0.30 * q], ['curl', 0.70 * q + 0.42 * during(x, v > 60 ? 7.6 : 1.8, 13.0, 1.2)], ['led', k], ['offer', a], ['feed', e], ['tuck', 0.62 * during(x, 19.2, 24.0, 1.1) + during(x, ALL.turns - 0.4, ALL.sinks + 3, 1.6) + (1 - z) * during(v, ALL.down + 0.9, 73.0, 1.7)], [R.up.map((g, i) => g + [0.055, 0.045, 0, 0, 0][i] * (R.swings + 0.6 * R.y)), z], ['hail', n]], 0.30 + 0.32 * during(x, 12, 33, 1.5) + 0.50 * clamp01(sits('together', v)) * (1 - during(x, 12, 33, 1.5))).map((g, i) => g + n * [0.10, 0.08, 0.02, 0, 0][i] + n * 0.03 * i * Math.sin(u * 10.5 - i * 0.5)), side: [0.084, 0.092, 0.082, 0.070, 0.085].map((g, i) => 0.58 * g * w + e * [0.06, 0.06, 0.04, 0, 0][i] + 0.05 * m * (0.4 + 0.2 * i) + z * RINGS.side[i] * (i < 3 ? 1 : R.shut) + n * [0.05, 0.06, 0.04, 0, -0.06][i]) }; },
      high: Math.max(ride, f), hold: c < 28.5 ? [...COMES(c), after(c, 22.2, 2.0) * (1 - after(c, 26.5, 1.1))] : [...FEEDS, r], sway: 0.045 * S + 0.03 * D.swings * ride, roll: -0.022 * S - 0.012 * D.swings * ride - 0.03 * J1 + 0.03 * J2 - 0.02 * J3, down: 0.045 * bow + D.down * ride, pitch: 0.02 * bow + 0.6 * D.down * ride,
      head: [0.02 * (1 - ride) + D.nod * ride + 0.22 * bow - 0.05 * Math.abs(S) + 0.05 * r - 0.16 * f + 0.05 * (J1 + J2 + J3) - 0.05 * Math.sin(c * PI) * on(b, 4, 12, 1) - (0.10 + 0.04 * h) * end * (1 - rest) + 0.10 * rises, 0.07 * S + D.yaw * ride + this.toward(way, b, eyes.girl, 0.8 * Math.max(ask, 0.6 * kind), 0.4) + this.toward(way, b, eyes.boy, 0.7 * r) + this.toward(way, b, eyes.child, 0.9 * (1 - Math.max(ask, 0.6 * kind, r)) * (1 - ride) * (1 - 0.85 * during(b, 56.4, 73.4, 2.1)), 0.62), 0.085 * S + 0.04 * Math.sin(t * 5.2) * end], jaw: Math.max(0.70 * during(c, 32.2, 34.2, 0.6), 0.16 * chew * Math.abs(Math.sin(b * 1.45)), (0.36 + 0.2 * h) * end * (1 - 0.8 * rest)),
      shut: 0.94 * joy, joy: Math.min(1, 0.4 + 0.5 * joy + 0.4 * ride + 0.6 * glad), smile: (0.9 - 0.7 * holds) * (1 - glad) + glad, wide: Math.max(holds * (1 - glad), 0.6 * down), brow: [0.3 + 0.6 * Math.max(holds, 0.6 * ask, down), 0.3 + 0.6 * Math.max(holds, down)], ears: 0.12 * Math.abs(S) + 0.35 * down + 0.5 * holds + (0.2 + 0.2 * h) * end, look: ask > 0.5 || (kind > 0.5 && c < 24) ? eyes.girl : r > 0.3 ? FEEDS : ride > 0.6 ? eyes.girl : eyes.child, finger: 0.2 + 0.7 * during(c, 30, 31.6, 0.4) };
  },
  /** On the last chord two great steps, though he sits. */
  chord(p, b) { p.feet = p.feet.map((f) => [...f]); for (const [n, at] of [[0, 115.5], [1, 116]]) { const a = b - at, f = p.feet[n]; f[2] += 0.24 * (a < -0.35 ? smooth((a + 1.7) / 1.35) : a < 0 ? Math.cos(((a + 0.35) / 0.35) * PI / 2) : 0); f[3] += 0.3 * during(b, at - 1.6, at, 0.5); if (a > 0) { const w = Math.exp(-a * 1.8) * clamp01(a * 5); f[4] = Math.max(f[4], w); p.down += 0.02 * w; p.bell[0] += 0.3 * Math.sin(a * 5.3) * w; } } },

  /** He waves from his throne, gets up, has his ladoos, and walks into the evening; one last wave at the bend. */
  bye(s, t, b, eyes) {
    const wave = (u) => during(u, BYE.waves, BYE.waved, 0.7), last = (u) => after(u, BYE.goes + 4.0, 0.9), reaches = (u) => after(u, BYE.takes - 1.05, 0.95) * (1 - after(u, BYE.takes + 0.35, 0.8)), feeds = (u) => after(u, BYE.takes + 0.4, 0.8) * (1 - after(u, BYE.eats + 0.9, 0.8)), W = wave(t), L = last(t), r = reaches(t), f = feeds(t), joy = during(t, BYE.eats, BYE.eats + 1.3, 0.35), way = this.way(s), going = after(t, BYE.goes, 0.8);
    return { trunk: (u) => { const a = wave(u), l = last(u), q = reaches(u), e = feeds(u), k = Math.max(a, l), w = Math.sin((u - BYE.waves) * 5.0) * k; return { up: many([['hail', k], ['offer', q], ['feed', e], ['tuck', 0.9 * Math.max(during(u, BYE.waved - 0.5, BYE.takes - 0.4, 0.7) * (1 - q), during(u, BYE.goes - 0.6, BYE.goes + 3.6, 0.8)) * (1 - k) * (1 - e)]], 0.6 * (1 - after(u, BYE.stands, 1)) + 0.2).map((n, i) => n + k * [0.10, 0.09, 0.02, 0, 0][i] + l * [0.20, 0.20, 0.06, 0, 0][i]), side: [0, 0, 0.05, 0.15, 0.27].map((n, i) => n * w + a * [0.10, 0.11, 0.07, 0, -0.08][i] + 0.03 * i * 0.3 * Math.sin(u * 1.8) * (1 - k)) }; },
      hold: [...OFFERS, r], head: [0.02 - 0.15 * W - 0.18 * L + 0.10 * r - 0.16 * f, this.toward(way, b, eyes.child, 0.9 * (1 - r) * (1 - going), 0.62) + this.toward(way, b, OFFERS, 0.6 * r) + this.toward(way, b, eyes.child, 0.9 * L, 0.55), 0.06 * Math.sin(t * 2.5) * Math.max(W, L)], jaw: Math.max(0.5 * W * (0.6 + 0.4 * Math.sin(t * 5) ** 2), 0.72 * during(t, BYE.takes + 0.7, BYE.eats + 0.5, 0.3), 0.16 * during(t, BYE.eats + 0.5, BYE.goes + 0.8, 0.3) * Math.abs(Math.sin(t * 3.3)), 0.4 * L),
      shut: 0.94 * joy, joy: 0.45 + 0.5 * Math.max(W, joy), smile: 1, wide: 0.3 * r, brow: [0.4, 0.4], ears: 0.35 * W + 0.3 * joy + 0.25 * L, look: r > 0.3 ? OFFERS : eyes.child, finger: 0.2 + 0.7 * during(t, BYE.takes - 0.6, BYE.takes, 0.2) };
  },
};
void bumps; void clamp01;
