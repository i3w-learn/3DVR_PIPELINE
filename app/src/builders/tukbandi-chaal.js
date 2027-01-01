/**
 * How the goat kid of "Rhyming words" (tukbandi.js) stands, walks, trots, bounds and jumps on its hooves (after the runners of "First, second, third").
 *
 * A POSE is a record of numbers, so two of them can be mixed. All places in it are the animal's own: its feet at 0, looking along
 * +z, its left side +x. `feet`: left fore, right fore, left hind, right hind, each [across, up, ahead, fold, toe]. `hip` [up, ahead]:
 * how the croup is moved; `pitch`: how the back leans (+ nose down); `arch`: how it bends; `side`: how it bends to the left; `neck`
 * [to its left, down] and `head` [to its left, down, to a side] are counted from how it stands, whatever its back does. An ear:
 * [raised, forward, turned]. The tail: [raised, to its left].
 */
import { TAU, blend, clamp01, mix, smooth } from './tukbandi-hisaab.js';

export const standing = (home) => ({
  x: 0, y: 0, z: 0, yaw: 0, hip: [0, 0], pitch: 0, roll: 0, arch: 0, side: 0, neck: [0, 0], head: [0, 0, 0], feet: home.map(([x, , z]) => [x, 0, z, 0, 0]), earL: [0, 0, 0], earR: [0, 0, 0], tail: [0, 0], wag: 0.3, flick: 0, jaw: 0, smile: 0.2, tongue: 0, curl: 0, brow: 0, sniff: 0,
  eyes: { lid: 0, happy: 1, wide: 0, soft: 0.1, sad: 0, wet: 0 }, squash: 0, shake: 0, breath: 1, spot: null, wings: [0, 0], flap: 0, wind: 0, beat: 0, toss: 0,
});
/** A pose that is `from` but for what is given. */
export const as = (from, more) => ({ ...from, ...more, eyes: { ...from.eyes, ...more.eyes } });

/** One foot at phase `f`: on the ground for `duty` of it, then up, folded, and forward. `long`: the way of one whole round. */
function foot([x, , z], f, duty, long, high, fold, wide = 0) {
  const p = ((f % 1) + 1) % 1, reach = (long * duty) / 2; if (p < duty) { const k = p / duty; return [x, 0, z + reach - long * p, 0, 0.42 * smooth((k - 0.84) / 0.16)]; }
  const k = (p - duty) / (1 - duty), back = -Math.min(0.62, (1 - duty) / duty), /* it leaves the ground and comes back to it as fast as the ground goes by: no jerk */ e = (2 * k ** 3 - 3 * k * k + k) * back + 3 * k * k - 2 * k ** 3, up = Math.sin(Math.PI * k ** 0.82) ** 1.15; return [x + wide * Math.sin(Math.PI * k), high * up, z - reach + 2 * reach * e, fold * Math.sin(Math.PI * clamp01(k / 0.86)) ** 1.2, mix(0.42, 0, smooth(k / 0.25)) + 0.75 * Math.sin(Math.PI * clamp01(k / 0.7)) - 0.20 * smooth((k - 0.62) / 0.28)];
}
/** A quiet walk in four beats: hind foot, then the fore foot of the same side. `s`: the way gone, in metres. The head nods with the shoulders, the croup sways. */
export function walk(p, home, s, { long = 1.35, high = 0.09, fold = 0.85, nod = 1, sway = 1 } = {}) {
  const f = s / long, [fl, fr, hl, hr] = home, D = 0.64, two = Math.sin(f * TAU * 2 + 0.7), one = Math.sin(f * TAU + 0.4), k = long / 1.35;
  return as(p, { feet: [foot(fl, f + 0.75, D, long, high, fold), foot(fr, f + 0.25, D, long, high, fold), foot(hl, f, D, long, high * 0.8, fold * 0.45), foot(hr, f + 0.5, D, long, high * 0.8, fold * 0.45)], hip: [p.hip[0] - 0.014 * k + 0.009 * k * two, p.hip[1]], roll: p.roll + 0.030 * sway * one, side: p.side + 0.055 * sway * one, pitch: p.pitch + 0.010 * Math.sin(f * TAU * 2 + 2.2), neck: [p.neck[0], p.neck[1] + 0.060 * nod * Math.sin(f * TAU * 2 - 0.9)], head: [p.head[0], p.head[1] + 0.045 * nod * Math.sin(f * TAU * 2 - 0.3), p.head[2]], tail: [p.tail[0], p.tail[1] + 0.12 * one] });
}
/** A light trot, two and two across: for a sheep in a hurry. */
export function trot(p, home, s, { long = 1.0, high = 0.10, fold = 1.0, spring = 0.03 } = {}) {
  const f = s / long, [fl, fr, hl, hr] = home, D = 0.46, up = Math.abs(Math.sin(f * TAU)) ** 1.4;
  return as(p, { feet: [foot(fl, f, D, long, high, fold), foot(fr, f + 0.5, D, long, high, fold), foot(hl, f + 0.5, D, long, high * 0.8, fold * 0.5), foot(hr, f, D, long, high * 0.8, fold * 0.5)], hip: [p.hip[0] - spring * 0.5 + spring * up, p.hip[1]], roll: p.roll + 0.03 * Math.sin(f * TAU), pitch: p.pitch + 0.018 * Math.sin(f * TAU * 2 + 1.5), neck: [p.neck[0], p.neck[1] + 0.05 * Math.sin(f * TAU * 2 - 0.6)], earL: [p.earL[0] + 0.22 * Math.sin(f * TAU * 2 - 1.4), p.earL[1], p.earL[2]], earR: [p.earR[0] + 0.22 * Math.sin(f * TAU * 2 - 1.4), p.earR[1], p.earR[2]] });
}
/** The rolling gallop of a calf on legs too long for it: hind feet, then fore feet, then for a moment none. Its tail goes up and its ears fly. */
export function gallop(p, home, s, { long = 1.15, high = 0.13, fold = 1.25, wild = 1, lift = 0.075 } = {}) {
  const f = s / long, [fl, fr, hl, hr] = home, D = 0.34, a = f * TAU, m = long / 1.15, w = 0.012 * wild * m, air = Math.max(0, Math.sin(a - 0.5)) ** 1.6;
  return as(p, { feet: [foot(fl, f - 0.50, D, long, high, fold, w), foot(fr, f - 0.38, D, long, high, fold, -w), foot(hl, f, D, long, high, fold * 0.7, w), foot(hr, f - 0.12, D, long, high, fold * 0.7, -w)], y: p.y + lift * air * 0.6, hip: [p.hip[0] + m * (0.02 * Math.sin(a) - 0.012), p.hip[1]], pitch: p.pitch + 0.17 * Math.sin(a + 0.55) * wild, arch: p.arch + 0.12 * Math.sin(a + 2.4) * wild, side: p.side + 0.07 * wild * Math.sin(a * 0.5 + 1), roll: p.roll + 0.05 * wild * Math.sin(a * 0.5), neck: [p.neck[0], p.neck[1] - 0.12 - 0.13 * Math.sin(a + 0.2)], head: [p.head[0], p.head[1] - 0.10 + 0.10 * Math.sin(a - 0.4), p.head[2] + 0.06 * wild * Math.sin(a * 0.5 + 0.7)], earL: [p.earL[0] + 0.45 * Math.sin(a - 1.2), p.earL[1] - 0.2, p.earL[2]], earR: [p.earR[0] + 0.45 * Math.sin(a - 1.4), p.earR[1] - 0.2, p.earR[2]], tail: [Math.max(p.tail[0], 2.0 + 0.35 * Math.sin(a - 0.8)), p.tail[1] + 0.3 * Math.sin(a * 0.5)] });
}
/**
 * One jump for joy at `k` (0 to 1): it gathers itself, all four feet leave the ground, in the air the hind legs kick out behind
 * (`kick`; a lamb keeps all four straight and stiff: `stiff`), and it lands on its fore feet first. `high`: how high, `side`: a twist.
 */
export function leap(p, home, k, { high = 0.30, kick = 1, stiff = 0, side = 0 } = {}) {
  if (k <= 0 || k >= 1) return p; const down = smooth(k / 0.16) * (1 - smooth((k - 0.16) / 0.12)) + 0.8 * smooth((k - 0.80) / 0.08) * (1 - smooth((k - 0.88) / 0.12)), a = clamp01((k - 0.20) / 0.64), up = Math.sin(Math.PI * a) ** 1.4, /* it swells into the jump and out of it: no jerk */ out = Math.sin(Math.PI * clamp01((a - 0.18) / 0.72)) ** 1.3 * kick, tuck = Math.sin(Math.PI * clamp01(a / 0.95)), l = home[0][1] || 1;
  return as(p, { y: p.y + high * up, hip: [p.hip[0] - 0.16 * high * 2.2 * down + 0.10 * high * out, p.hip[1]], pitch: p.pitch - 0.20 * smooth(a / 0.2) * (1 - smooth((a - 0.25) / 0.3)) * (1 - stiff) + 0.42 * out, arch: p.arch - 0.10 * out + 0.10 * stiff * tuck, roll: p.roll + side * tuck * 0.35, side: p.side + side * tuck * 0.4,
    feet: home.map(([x, , z], i) => { const fore = i < 2, q = fore ? tuck * (1 - stiff) * (1 - smooth((a - 0.55) / 0.3)) : tuck * (1 - stiff) * (1 - out); return [x * (1 + 0.12 * stiff * tuck), (fore ? 0.20 : 0.10) * q * high * 2 + (fore ? 0 : 0.55 * high * out) - 0.02 * stiff * tuck, z + (fore ? 0.05 * q + 0.05 * stiff * tuck : -0.62 * high * 1.9 * out - 0.05 * stiff * tuck), (fore ? 1.15 : 0.55) * q + (fore ? 0 : 0.35 * out), 0.6 * tuck * (1 - 0.3 * stiff) + (fore ? 0 : 0.7 * out)]; }),
    neck: [p.neck[0], p.neck[1] - 0.18 * tuck + 0.12 * down], head: [p.head[0], p.head[1] - 0.10 * tuck, p.head[2] + side * 0.25 * tuck], earL: [p.earL[0] + 0.6 * Math.sin(k * 14) * tuck, p.earL[1], p.earL[2]], earR: [p.earR[0] + 0.6 * Math.sin(k * 14 + 0.5) * tuck, p.earR[1], p.earR[2]], tail: [mix(p.tail[0], Math.max(p.tail[0], 2.2), smooth(tuck)), p.tail[1] + 0.5 * Math.sin(k * 18) * tuck], squash: p.squash + 0.45 * down, l });
}
/** From one stand of the feet to another: each foot in its turn is lifted, carried over and set down, none slides. */
export function stepOver(a, b, k, order = [3, 1, 2, 0], high = 0.05) {
  if (k <= 0) return a; if (k >= 1) return b; return a.map((p, i) => { const n = order[i], w = clamp01((k * (order.length + 1.2) - n) / 2.2), q = b[i], far = Math.hypot(q[0] - p[0], q[2] - p[2]), u = Math.sin(Math.PI * w) * clamp01(far / 0.05); return blend(p, q, smooth(w)).map((v, c) => v + (c === 1 ? high * u : c === 3 ? 0.55 * u : c === 4 ? 0.35 * u : 0)); });
}
/** It turns on the spot from `a` to `b`: the feet follow one after the other. */
export function turning(p, home, k, a, b, steps = 2, high = 0.05) {
  const now = mix(a, b, smooth(k)); if (k <= 0 || k >= 1 || Math.abs(b - a) < 0.02) return { ...p, yaw: now };
  const n = Math.max(1, Math.round(steps)); return { ...p, yaw: now, feet: p.feet.map(([x, y, z, fold, toe], i) => { const pair = i === 0 || i === 3 ? 0 : 1, q = clamp01(k) * n, at = Math.min(n - 1, Math.floor(q)), w = clamp01((q - at) * 2 - pair), yaw = mix(a, b, smooth((at + smooth(w)) / n)), d = yaw - now, c = Math.cos(d), s = Math.sin(d), up = Math.sin(Math.PI * w); return [x * c + z * s, y + high * up, z * c - x * s, fold + 0.6 * up, toe + 0.4 * up]; }) };
}
/** Lying at rest, `k` 0 to 1 from standing: first the fore knees go down, then the haunches; the fore hooves are folded under, the hind ones lie ahead beside the belly. `drop`: how far the body sinks. */
export function lying(p, home, k, drop) {
  if (k <= 0) return p; const a = smooth(k / 0.62), b = smooth((k - 0.30) / 0.70), both = (a + b) / 2;
  return as(p, { hip: [p.hip[0] - drop * b, p.hip[1]], pitch: p.pitch + 0.42 * (a - b), roll: p.roll + 0.05 * b, feet: p.feet.map(([x, y, z, fold, toe], i) => (i < 2 ? [mix(x, x * 0.95, a), mix(y, 0.035, a), mix(z, z - 0.16 * drop, a), mix(fold, 1.52, a), mix(toe, 1.35, a)] : [mix(x, x * 1.35 + (i === 2 ? 0.10 : 0.02) * drop, b), mix(y, 0.03, b), mix(z, z + 0.52 * drop, b), mix(fold, -1.42, b), mix(toe, -1.15, b)])), wag: p.wag * (1 - 0.6 * both) });
}

/* ---------------------------------------------------- how each one runs -- */

/** One stride at this might, metres: the ground goes by just as fast, so no foot slides. */
const strideOf = (m) => mix(0.78, 1.55, m);
const wave = (a, k = 0) => Math.sin(a + k), rest = (d) => ({ pitch: 0, roll: 0, ...d });
/** The goat bounds: both hind feet push, all four fly, both fore feet come down. */
export function bound(p, home, s, { might = 1, long = 1.55, turns = null } = {}) {
  const f = turns ?? s / long, [fl, fr, hl, hr] = home, D = 0.27, a = f * TAU, m = might, L = strideOf(m), air = Math.max(0, wave(a, -1.35)) ** 1.25;
  return as(p, { y: p.y + 0.17 * m * air, feet: [foot(fl, f - 0.52, D, L, 0.13 * m, 1.55 * m), foot(fr, f - 0.47, D, L, 0.13 * m, 1.55 * m), foot(hl, f, D, L, 0.11 * m, 0.70 * m), foot(hr, f - 0.04, D, L, 0.11 * m, 0.70 * m)].map(([x, y, z, fold, toe]) => [x, y + 0.10 * m * air * (y > 0.02 ? 1 : 0), z, fold, toe]), hip: [p.hip[0] + m * (0.015 * wave(a) - 0.020), p.hip[1]], pitch: p.pitch + 0.17 * m * wave(a, 0.35), arch: p.arch + 0.13 * m * wave(a, 2.3), neck: [p.neck[0], p.neck[1] - 0.06 * m - 0.10 * m * wave(a, 0.1)], head: [p.head[0], p.head[1] + 0.06 * m * wave(a, -0.6), p.head[2]], earL: [p.earL[0] + m * (0.45 + 0.65 * wave(a, -2.2)), p.earL[1] - 0.2 * m, 0], earR: [p.earR[0] + m * (0.45 + 0.65 * wave(a, -2.4)), p.earR[1] - 0.2 * m, 0], tail: [p.tail[0] + 0.25 * wave(a, -1) * m, p.tail[1]], wind: 0.7 * m, beat: f, toss: 0.8 * m });
}
