/**
 * Where the Sun, the Earth and the Moon stand and how they turn, in "Sun, moon and earth" (antriksh.js): a pure sum of the step and its second.
 *
 * Nothing here says what is lit. Light follows from the places alone (antriksh-gole.js), so this file must be true to nature, and tools/check says so
 * (tools/build/antriksh-true.mjs): seen from the north the Earth turns and the Moon goes round against the clock; the Moon keeps one face to the Earth; the
 * full Moon stands away from the Sun, the new Moon on the side of the Sun; its way is tilted, so that nothing goes through or before anything.
 *
 * Places are told as they are seen on a flat screen of 1280 x 720: `spot(x, y, far)`. A narrower screen and a headset draw them nearer to the middle.
 * +z comes towards the child, +x is to the right, north is up. Not true to nature, and it cannot be: how large they are beside each other and how far apart.
 */
import { TAU, blend, clamp, smooth, track } from './antriksh-stuff.js';

const F = 429.05, EYE = 1.02;
export const spot = (x, y, far) => [((x - 640) / F) * far, EYE - ((y - 360) / F) * far, -far], size = (px, far) => (px / F) * far;
/** How far the Earth has turned when the place `lon` degrees east faces the child. */
export const facing = (lon) => (-(90 + lon) * Math.PI) / 180;
/** The axis of the Earth always leans the same way, by 23.4 degrees: a little to the child, more to the right. */
export const LEAN = { axis: [0.62, 0, -0.785], by: 0.4084 };
/** How far the Moon's way is tilted against the Earth's. In nature 5 degrees; here a little more, for all is so close together. */
const TILT = 0.2;
/** A place on the Moon's way: `a` from the right (0) over behind (a quarter) to the left (a half): against the clock, seen from the north. `P`: all leaned towards the child, who then looks on it from above. */
export const round = (at, R, a, P = 0) => { const y = R * Math.sin(TILT * (1 - Math.min(1, P))) * Math.cos(a), /* seen from above its way lies level, so that Sun, Moon and Earth can stand in one line */ z = -R * Math.sin(a), c = Math.cos(P), s = Math.sin(P); return [at[0] + R * Math.cos(a), at[1] + y * c - z * s, at[2] + y * s + z * c]; };
/** Which way the Moon turns so that it shows the Earth its one face. */
export const oneFace = (moon, earth) => { const x = earth[0] - moon[0], z = earth[2] - moon[2]; return Math.atan2(-z, x); };

const HOME = facing(80), /** So that India looks at the child also from the side at which the Earth stands. */ TO = (x) => HOME + Math.atan((640 - x) / F), UP = { sun: { at: [-1.2, 5.2, -4.5], r: 0.5 }, earth: { at: [0.3, 5.4, -4.6], r: 0.42 }, moon: { at: [1.2, 5.2, -4.4], r: 0.12 } };
/** The Sun beside the picture, to the left and before it: it lights what floats there, and the faces. */
const ASIDE = { at: [-2.5, 2.5, 1.4], r: 0.6 }, /* day: the Sun stands nearer to us than the Earth and lights the side we look at; night: it stands behind */ LEFT = { at: spot(60, 292, 1.1), r: size(140, 1.1) }, LEFT_BACK = { at: spot(24, 285, 3.6), r: size(118, 3.6) };
const ROW = { sun: { at: spot(156, 262, 1.4), r: size(126, 1.4) }, earth: { at: spot(424, 262, 2.45), r: size(86, 2.45) }, moon: { at: spot(640, 262, 2.2), r: size(64, 2.2) } }, BIG = spot(430, 278, 1.95), /* leaned so far that the child looks on it from above: the three never cover each other */ ABOVE = 1, MODEL = { sun: spot(86, 428, 1.75), earth: spot(352, 428, 1.75), R: 0.62 };

/** How far the Moon has gone from full when just half of it is lit. The small Sun is near, so this is a little more than a quarter of its way. */
export const HALF = (() => { let a = 1, b = 3; for (let n = 0; n < 40; n += 1) { const c = (a + b) / 2, m = round(MODEL.earth, MODEL.R, c, ABOVE), S = MODEL.sun.map((v, q) => v - m[q]), E = MODEL.earth.map((v, q) => v - m[q]); if (S.reduce((s, v, q) => s + v * E[q], 0) > 0) a = c; else b = c; } return a; })();
/** One step's own places. `c(name)`: the second a word is said. A Moon that goes round is told as `way`: { R, a }. */
const SCENES = [
  /* 1: the sky comes down to them */ (t, c) => { const on = (from, to) => smooth((t - from) / (to - from)), come = (one, far, from, to) => ({ at: blend(far, one.at, on(from, to)), r: one.r * (0.35 + 0.65 * on(from, to)) }), s = Math.min(0.5, c('sun') - 1.9); return { sun: come(ROW.sun, [-5.5, 5.2, -9], s, c('sun') + 0.25), earth: { ...come(ROW.earth, [-1.5, 6.4, -10], s + 0.5, c('earth') + 0.1), spin: TO(424) - 0.3 + 0.03 * t }, moon: { ...come(ROW.moon, [2.6, 6.2, -9], s + 0.25, c('moon') + 0.2) } }; },
  /* 2: the Sun */ (t, c, L) => ({ sun: { at: spot(430, 280, 1.95), r: size(182, 1.95) }, earth: { ...UP.earth, /* high up and not seen: it turns on */ spin: HOME + 0.3 + (TAU - 1.25) * clamp(t / L, 0, 1) }, moon: UP.moon }),
  /* 3: light, and heat */ (t) => ({ sun: { at: spot(196, 280, 1.6), r: size(142, 1.6) }, earth: { at: spot(596, 262, 2.5), r: size(88, 2.5), spin: HOME - 0.6 + 0.05 * t }, moon: UP.moon }),
  /* 4: the Earth, large: sea, clouds and the edge of the night */ (t) => ({ sun: { at: [-3.0, 1.3, 1.7], r: 0.6 }, earth: { at: spot(404, 284, 2.15), r: size(192, 2.15), spin: TO(404) - 0.42 + 0.05 * t }, moon: UP.moon }),
  /* 5: India: the ball comes so near that our country is large */ (t) => ({ sun: { at: [-2.5, 2.5, 1.7], r: 0.6 }, earth: { at: spot(392, 304, 1.95), r: size(224, 1.95), spin: TO(392) + 0.03 + 0.012 * t }, moon: UP.moon }),
  /* 6: it spins: three calm turns */ (t, c, L) => { const from = c('spin') - 0.25, to = L - 1.1, k = clamp((t - from) / (to - from), 0, 1), soft = 0.12, go = k < soft ? (k * k) / (2 * soft) : k > 1 - soft ? 1 - soft - (1 - k) ** 2 / (2 * soft) : k - soft / 2; return { sun: { at: [-3.4, 2.2, 0.1], r: 0.6 }, earth: { at: spot(446, 250, 2.9), r: size(154, 2.9), spin: TO(446) + 0.3 + (go / (1 - soft)) * (3 * TAU - 1.5) }, moon: UP.moon }; },
  /* 7: day */ (t) => ({ sun: LEFT, earth: { at: spot(500, 280, 2.4), r: size(172, 2.4), spin: TO(500) - 0.3 + 0.016 * t }, moon: UP.moon }),
  /* 8: night */ (t, c) => ({ sun: LEFT_BACK, earth: { at: spot(476, 280, 2.2), r: size(188, 2.2), spin: TO(476) + track(t, [[0, 0.02], [1.3, 0.46], [c('night') + 0.2, 0.62], [99, 6]]) }, moon: { ...UP.moon, at: [-1.6, 5.2, -3.2] } }),
  /* 9: the Moon, near; then on its way round the Earth, twice */ (t, c, L) => {
    const go = c('goes') - 0.3, k = smooth((t - go) / 1.5), E = blend(spot(700, 262, 3.1), spot(432, 282, 2.35), k), near = spot(400, 280, 1.8), R = 1.2, P = 1, /* leaned towards us: dark sky is seen between the two nearly all the way */ end = c('turn'), /* twice round while it is told; then calmly on */ a = Math.PI + 0.6 + (t > go ? (Math.min(t, end) - go) / (end - go) : 0) * (2 * TAU + 0.5) + /* and it ends low before the Earth, out of its way */ 6.75 * Math.max(0, (t - end) / (L - end)); return { sun: { at: [-2.9, 2.2, 0.7], r: 0.6 }, earth: { at: E, r: size(86, 2.35) * (0.7 + 0.3 * k), spin: TO(500) + 1.02 + 0.3 * t }, moon: k < 1 ? { at: blend(near, round(E, R, a, P), k), r: blend(size(150, 1.8), 0.155, k) } : { way: { R, a, P }, r: 0.155 } }; },
  /* 10: dark by itself; then the Sun's light comes round to it */ (t, c) => { const k = smooth((t - c('light') + 0.5) / (c('shine') - c('light') + 0.9)), b = -0.6 + 1.95 * k; return { sun: { at: [BIG[0] - 3.3 * Math.cos(b), 1.75 + 0.3 * k, BIG[2] + 3.3 * Math.sin(b)], r: 0.42 + 0.15 * k }, earth: { at: UP.earth.at, r: UP.earth.r, spin: HOME + Math.PI / 2 - 1.1 }, moon: { at: BIG, r: size(184, 1.95) } }; },
  /* 11, 12, 13: the small ones show why; the Moon over the roofs shows how it looks */ (t, c) => model(smooth((t - 0.2) / (c('word') - 0.5)) * 1.1 - 1.1),
  (t, c) => model(smooth((t - 0.15) / (c('half') - 0.3)) * HALF),
  (t, c) => model(HALF + smooth((t - 0.3) / (c('none') + 0.5)) * (TAU / 2 - HALF)),
  /* 14: all three again; the Moon goes once round, near, and comes back to its place */ (t, c) => { /* it stands over its word while it is named, and then goes */ const go = c('goes') + 0.6, a = smooth((t - go) / 3.9) * TAU, s = smooth((t - c('spin') + 0.2) / 2.6) * TAU, close = smooth((t - go - 0.1) / 0.9) * (1 - smooth((t - go - 3.2) / 1.0)); return { sun: { at: spot(126, 262, 1.5), r: size(112, 1.5) }, earth: { at: spot(452, 262, 2.45), r: size(78, 2.45), spin: HOME + TAU + s + 0.03 * t }, moon: { way: { R: 1.07 - 0.45 * close, a: a + 0.1, near: 1 }, r: 0.24 - 0.125 * close } }; },
];
const model = (a) => ({ sun: { at: MODEL.sun, r: size(72, 1.75) }, earth: { at: MODEL.earth, r: size(54, 1.75), pitch: ABOVE, /* India looks to the Moon: there it is night, and people look up */ spin: HOME + Math.PI / 2 + a }, moon: { way: { R: MODEL.R, a, P: ABOVE }, r: 0.092 }, real: 1 });

const mixed = (a = 0, b = 0, k) => a + (b - a) * k;
/** Where a place on the Earth looks, out of the ground. */
export const ground = (lon, lat, spin) => { const a = (lon * Math.PI) / 180 + spin, b = (lat * Math.PI) / 180, v = [Math.cos(b) * Math.cos(a), Math.sin(b), -Math.cos(b) * Math.sin(a)], l = Math.hypot(...LEAN.axis), k = LEAN.axis.map((q) => q / l), c = Math.cos(LEAN.by), s = Math.sin(LEAN.by), x = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]], d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2]; return v.map((q, i) => q * c + x[i] * s + k[i] * d * (1 - c)); };
/** While a card is looked for the sky makes room: all three grow small together and go up, about the one that is asked for. Nothing between them changes, so the light stays true. */
const ROOM = { 2: { of: ['sun', 'earth'], to: [330, 150], f: 0.55 }, 6: { of: ['earth'], to: [480, 150], f: 0.52 }, 8: { of: ['earth'], to: [330, 160], f: 0.62 }, 10: { of: ['earth'], to: [236, 170], f: 0.6 }, 13: { of: ['earth'], to: [330, 150], f: 0.62 } };
/** All of a scene in places: a Moon on its way is laid there. */
const NONE = { push: 0, close: 0 }, laid = (s, x = NONE) => (s.moon.way ? { ...s, tied: s.tied ?? 1, moon: { r: s.moon.r + (Math.min(0.088, s.moon.r) - s.moon.r) * x.close * (s.moon.way.near ?? 0), at: round(s.earth.at, s.moon.way.R - (s.moon.way.R - Math.min(s.moon.way.R, 0.575)) * x.close * (s.moon.way.near ?? 0), s.moon.way.a + x.push, s.moon.way.P) } } : s);
/** The next turn after `a` that shows the same as `b`: the Earth and the Moon never go back. */
export const onward = (b, a) => b + TAU * Math.ceil((a - b - 0.012) / TAU);
/** A change begins in the end of the step before and is over just after the new one has begun. */
const EDGE = { 5: [1.5, 0], /* day from the first word of step 7 to its last moment; then, in the first second of step 8, the Earth turns away from the Sun */ 6: [0, 1.3], 7: [0.3, 1.0] }, edge = (i) => EDGE[i] ?? [1.15, 0.35];

export class Rasta {
  constructor(plan) { this.steps = plan.steps; this.long = plan.steps.map((s) => s.length); }
  when(i, name, lang) { const v = this.steps[i]?.at?.[name]; return typeof v === 'object' ? v[lang] ?? v.en : v ?? 0; }
  told(i, t, lang) { return (SCENES[i](t, (n) => this.when(i, n, lang), this.long[i])); }
  scene(i, t, lang, x) { return laid(this.told(i, t, lang), x); }
  /** How everything stands in step `i` (from 0) at second `t`. `wide`: how wide the picture is against 16 to 9; `worn`: in a headset. */
  at(i, t, lang, { wide = 1, worn = false, push = 0, close = 0, turn = 0, up = 0 } = {}) {
    const L = this.long[i], x = { push, close }; let s; if (i > 0 && t < edge(i - 1)[1]) s = this.#over(i - 1, this.long[i - 1] + t, lang, x); else if (i < SCENES.length - 1 && t > L - edge(i)[0]) s = this.#over(i, t, lang, x); else s = this.scene(i, t, lang, x);
    const real = s.real ?? 0, tied = s.tied ?? 0, out = { real }; for (const n of ['sun', 'earth', 'moon']) out[n] = this.#fit(s[n], wide, worn);
    // What goes round the Earth keeps its true place beside it, however the whole is moved: else its light would no longer be right.
    const k = worn ? 0.86 : 0.35 + 0.65 * wide, beside = (one) => one.at.map((v, q) => out.earth.at[q] + (v - s.earth.at[q]) * k); if (tied > 0) out.moon.at = blend(out.moon.at, beside(s.moon), tied); if (real > 0) out.sun.at = blend(out.sun.at, beside(s.sun), real);
    out.earth.spin += turn; const m = ROOM[i]; if (up > 0 && m) { const c = [0, 1, 2].map((q) => m.of.reduce((v, n) => v + out[n].at[q], 0) / m.of.length), to = this.#fit({ at: spot(...m.to, Math.hypot(...c.map((v, q) => v - (q === 1 ? EYE : 0))) * (worn ? 0.86 : 0.93)), r: 1 }, wide, worn).at, f = 1 + (m.f - 1) * up; for (const n of ['sun', 'earth', 'moon']) { out[n].at = out[n].at.map((v, q) => c[q] + (to[q] - c[q]) * up + (v - c[q]) * f); out[n].r *= f; } } return out;
  }
  #over(i, t, lang, x_ = NONE) {
    const L = this.long[i], [BEFORE, AFTER] = edge(i), a = this.told(i, t, lang), b = this.told(i + 1, Math.max(0, t - L), lang), x = (t - L + BEFORE) / (BEFORE + AFTER), k = smooth(x); /* a Moon that was pushed hurries to its place before the Earth goes up */ if (i === 8 && x_.push % TAU) x_ = { ...x_, push: x_.push + (TAU - (x_.push % TAU)) * smooth(x / 0.35) }; const spin = onward(b.earth.spin, a.earth.spin), out = blend({ sun: a.sun, earth: { ...a.earth, pitch: a.earth.pitch ?? 0 } }, { sun: b.sun, earth: { ...b.earth, pitch: b.earth.pitch ?? 0, spin } }, k); if (i === 7) { /* night stays night to the end of its step */ const from = BEFORE / (BEFORE + AFTER); out.sun = blend(a.sun, b.sun, smooth((x - from) / (1 - from))); } if (a.moon.way && b.moon.way) out.moon = { r: a.moon.r + (b.moon.r - a.moon.r) * k, way: { near: Math.max(a.moon.way.near ?? 0, b.moon.way.near ?? 0), P: mixed(a.moon.way.P, b.moon.way.P, k), R: a.moon.way.R + (b.moon.way.R - a.moon.way.R) * k, a: a.moon.way.a + (onward(b.moon.way.a, a.moon.way.a) - a.moon.way.a) * k } };
    else { const A = laid(a, x_).moon, B = laid(b, x_).moon, /* one goes first, so that they never meet */ late = i === 7 ? smooth((x - 0.2) / 0.62) : i === 8 ? smooth((x - 0.42) / 0.58) : k; out.moon = blend({ at: A.at, r: A.r }, { at: B.at, r: B.r }, late); } out.real = (a.real ?? 0) + ((b.real ?? 0) - (a.real ?? 0)) * k; out.tied = (a.moon.way ? 1 - k : 0) + (b.moon.way ? k : 0); return laid(out, x_);
  }
  /** A narrower picture draws all nearer to the middle; in a headset it stands a little farther off and nearer to straight ahead. */
  #fit(one, wide, worn) { const [x, y, z] = one.at; if (worn) { const f = Math.hypot(x, z), A = Math.atan2(x, -z), a = A - 0.3 * clamp(A, -1.05, 1.05), d = f * 1.18; return { ...one, at: [Math.sin(a) * d, EYE + (y - EYE) * 1.05 + 0.03, -Math.cos(a) * d], r: one.r * 0.86 }; } const k = 0.35 + 0.65 * wide; return { ...one, at: [x * wide, EYE + (y - EYE) * (0.5 + 0.5 * wide), z], r: one.r * k }; }
}
