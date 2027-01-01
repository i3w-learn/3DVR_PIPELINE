/**
 * How the camel of the lane (munder-cheez2.js) stands, kneels and goes, on hooves, on paws and on two legs: each in its own way, as the real ones do.
 *
 * A POSE is a record of numbers, so two of them can be mixed. All places in it are the animal's own: its feet at 0, looking along
 * +z, its left side +x. `feet`: left fore, right fore, left hind, right hind, each [across, up, ahead, fold, toe]. `hip` [up, ahead]:
 * how the croup is moved; `pitch`: how the back leans (+ nose down); `arch`: how it bends; `side`: how it bends to the left; `neck`
 * [to its left, down] and `head` [to its left, down, to a side] are counted from how it stands, whatever its back does. An ear:
 * [raised, forward, turned]. The tail: [raised, to its left].
 */
import { TAU, blend, clamp01, mix, smooth } from './munder-oont-stuff.js';

export const standing = (home) => ({
  x: 0, y: 0, z: 0, yaw: 0, hip: [0, 0], pitch: 0, roll: 0, arch: 0, side: 0, neck: [0, 0], head: [0, 0, 0], feet: home.map(([x, , z]) => [x, 0, z, 0, 0]), earL: [0, 0, 0], earR: [0, 0, 0], tail: [0, 0], wag: 0.3, flick: 0, jaw: 0, smile: 0.2, tongue: 0, curl: 0, brow: 0, sniff: 0,
  eyes: { lid: 0, happy: 1, wide: 0, soft: 0.1, sad: 0, wet: 0 }, squash: 0, shake: 0, breath: 1, spot: null, wings: [0, 0], flap: 0, coil: 0,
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

/* ---------------------------------------------------------- on paws -- */

/** It sits, `k` 0 to 1: the haunches go down, the fore legs stay straight. `drop`: how far the hips sink (metres), `up`: how steep the back stands. */
export function sit(p, home, k, drop, up = 0.72) {
  if (k <= 0) return p; const e = smooth(k), l = home[0][2] - home[2][2]; return as(p, { hip: [p.hip[0] - drop * e, p.hip[1] - 0.02 * l * e], pitch: p.pitch - up * e, arch: p.arch + 0.18 * e, neck: [p.neck[0], p.neck[1] + 0.10 * e], feet: p.feet.map(([x, y, z, fold, toe], i) => (i < 2 ? [x * mix(1, 0.86, e), y, z - 0.16 * l * e, fold, toe] : [x * mix(1, 1.45, e), y, z + 0.44 * l * e, mix(fold, -1.02, e), toe])), tail: [p.tail[0] - 0.9 * e, p.tail[1]] });
}
/** It lies on its belly, fore legs stretched out ahead, hind legs folded at its sides, head up. */
export function loaf(p, home, k, drop, ahead = 0.50) {
  if (k <= 0) return p; const a = smooth(k / 0.7), b = smooth((k - 0.25) / 0.75), l = home[0][2] - home[2][2]; return as(p, { hip: [p.hip[0] - drop * b, p.hip[1]], pitch: p.pitch + 0.22 * (a - b) + 0.04 * b, feet: p.feet.map(([x, y, z, fold, toe], i) => (i < 2 ? [x * mix(1, 1.10, a), y, z + ahead * l * a, mix(fold, 0, a), toe] : [x * mix(1, 1.75, b), y, z + 0.46 * l * b, mix(fold, -1.22, b), toe])), tail: [p.tail[0] - 1.2 * b, p.tail[1] + 0.5 * b] });
}
/** It throws itself on its back and lies there with all four paws in the air: `k` 0 to 1, `s` to which side. `high`: how far its middle is above the ground then. */
export function belly(p, home, k, high, tall, s = 1, t = 0) {
  if (k <= 0) return p; const e = smooth(k), q = Math.sin(Math.PI * e), r = 2.75 * e * s; return as(p, { roll: p.roll + r, hip: [mix(p.hip[0], high - tall, e) - 0.10 * tall * q, p.hip[1]], arch: p.arch + 0.25 * e, feet: home.map(([x, , z], i) => { const fore = i < 2, up = high + tall * ((fore ? 1.02 : 0.84) + 0.10 * Math.sin(t * 7 + i * 1.7)); const from = p.feet[i], to = [-x * (fore ? 0.95 : 1.35) + 0.02 * Math.sin(t * 5 + i), up, z * (fore ? 0.86 : 0.80) + 0.05 * tall * Math.sin(t * 6 + i * 2), fore ? 1.0 : -0.6, fore ? 1.1 : 0.7], g = blend(from, to, e), a0 = Math.atan2(from[1] - tall, from[0]), a1 = Math.atan2(to[1] - high, to[0]), turn = s > 0 ? (a1 - a0 + 4 * Math.PI) % (2 * Math.PI) : -((a0 - a1 + 4 * Math.PI) % (2 * Math.PI)), l = mix(Math.hypot(from[0], from[1] - tall), Math.hypot(to[0], to[1] - high), e); /* the paws go round with the body, never through it */ g[0] = l * Math.cos(a0 + turn * e); g[1] = Math.max(0, mix(tall, high, e) - 0.10 * tall * q + l * Math.sin(a0 + turn * e)); return g; }), neck: [p.neck[0], p.neck[1] - 0.12 * e], head: [p.head[0], p.head[1] + 0.02 * e, p.head[2] + 0.52 * r], tail: [mix(p.tail[0], -1.5, e), p.tail[1]] });
}

/* ------------------------------------------------------ on two legs -- */

/** A bird walks: one foot after the other, high lifted with closed toes, and at each step its head stays where it is and then darts ahead. */
export function strut(p, home, s, { long = 0.22, high = 0.045, nod = 1, wag = 1 } = {}) {
  const f = s / long, D = 0.60, step = (((f * 2) % 1) + 1) % 1, dart = (step < 0.7 ? step / 0.7 : 1 - smooth((step - 0.7) / 0.3)) - 0.5; return as(p, { feet: home.map((h, i) => foot(h, f + 0.5 * i, D, long, high, 0.9)), roll: p.roll + 0.05 * wag * Math.sin(f * TAU), y: p.y, hip: [p.hip[0] + 0.05 * high * Math.sin(f * TAU * 2), p.hip[1]], neck: [p.neck[0], p.neck[1] - 0.42 * nod * dart], head: [p.head[0], p.head[1] + 0.12 * nod * dart, p.head[2]] });
}
/** It pecks: `k` 0 standing to 1 with its beak on the ground. `low`: how far it goes down in its knees. */
export const peck = (p, k, low = 0.045) => (k <= 0 ? p : as(p, { hip: [p.hip[0] - low * k, p.hip[1] - 0.2 * low * k], pitch: p.pitch + 0.62 * k, neck: [p.neck[0], p.neck[1] + 1.55 * k], head: [p.head[0], p.head[1] + 1.10 * k, p.head[2]], tail: [p.tail[0] + 0.25 * k, p.tail[1]] }));
/** One hop on both legs, wings a little open. */
export const hop = (p, home, k, high = 0.05, wings = 0.6) => { if (k <= 0 || k >= 1) return p; const up = Math.sin(Math.PI * clamp01((k - 0.15) / 0.7)), a = Math.max(0, up), low = smooth(k / 0.12) * (1 - smooth((k - 0.12) / 0.1)) + smooth((k - 0.84) / 0.06) * (1 - smooth((k - 0.9) / 0.1)); return as(p, { y: p.y + high * a, hip: [p.hip[0] - 0.22 * high * low, p.hip[1]], feet: home.map(([x, , z]) => [x, 0.10 * high * a, z - 0.12 * high * a, 0.3 * a, 0.7 * a]), wings: p.wings.map((w) => Math.max(w, wings * a)), flap: Math.max(p.flap, 0.6 * a), squash: p.squash + 0.5 * low }); };
/** A hen sits down on her breast. */
export const brood = (p, home, k, drop) => (k <= 0 ? p : as(p, { hip: [p.hip[0] - drop * smooth(k), p.hip[1]], feet: p.feet.map(([x, y, z, fold, toe]) => [x, y, z + 0.10 * drop * k, fold + 0.35 * k, toe]) }));

/* ------------------------------------------- what only these animals do -- */

/** A camel kneels, `k` 0 to 1: it drops on its fore knees, then the hind legs fold and the croup comes down, last the breast. `drop`: how far it sinks. */
export function kneel(p, home, k, drop = 0.98) {
  if (k <= 0) return p; const a = smooth(k / 0.42), b = smooth((k - 0.32) / 0.46), c = smooth((k - 0.60) / 0.40);
  return as(p, { hip: [p.hip[0] - drop * b, p.hip[1]], pitch: p.pitch + 0.52 * a * (1 - 0.86 * c) - 0.44 * b * (1 - c) + 0.02 * c, feet: p.feet.map(([x, y, z, fold, toe], i) => (i < 2 ? [x, mix(y, 0.07, a), mix(z, z - 0.34, a), mix(fold, 1.50, a), mix(toe, 1.45, a)] : [mix(x, x * 1.55, b), mix(y, 0.05, b), mix(z, z + 0.62, b), mix(fold, -1.40, b), mix(toe, -1.1, b)])), neck: [p.neck[0], p.neck[1] - 0.16 * a * (1 - c)], head: [p.head[0], p.head[1] + 0.05 * c, p.head[2]] });
}
/** A fox asleep, curled up, its nose on its tail: `k` 1 asleep, 0 standing. `s`: to which side it is curled. */
export function curled(p, home, k, { drop = 0.142, s = 1, tail = 1 } = {}) {
  if (k <= 0) return p; const e = smooth(k), q = smooth(k * 1.6), l = home[0][2] - home[2][2];
  // Where the feet lie: inside the ring its body makes, the fore paws under its chin.
  const to = [[0.62, 0.02, 0.62], [0.42, 0.02, 0.78], [0.46, 0.02, -0.02], [0.34, 0.02, 0.10]];
  return as(p, { hip: [p.hip[0] - drop * e, p.hip[1]], pitch: p.pitch + 0.10 * e, roll: p.roll, side: p.side + 1.25 * s * e, neck: [p.neck[0] + 2.0 * s * e, p.neck[1] + 0.85 * e], head: [p.head[0] + 2.75 * s * e, p.head[1] + 0.42 * e, p.head[2] - 0.10 * s * e], feet: p.feet.map(([x, y, z, fold, toe], i) => { const w = s > 0 ? to[i] : to[i ^ 1]; return [mix(x, w[0] * l * s, q), mix(y, w[1] * l, q), mix(z, w[2] * l - 0.4 * l, q), mix(fold, i < 2 ? 1.2 : -1.2, q), mix(toe, 0, q)]; }), tail: [p.tail[0] - 0.40 * tail * e, p.tail[1]], coil: -0.60 * s * tail * e, wag: p.wag * (1 - e) });
}
/** A bear sits down on its behind like a child: its back upright, hind legs out before it, fore paws in its lap. `t`: they pat its belly a little. */
export function sitUp(p, home, k, { drop = 0.62, up = 1.02, lap = 1 } = {}) {
  if (k <= 0) return p; const a = smooth(k / 0.75), b = smooth((k - 0.45) / 0.55) * lap, l = home[0][2] - home[2][2]; return as(p, { hip: [p.hip[0] - drop * a, p.hip[1] - 0.10 * l * a], pitch: p.pitch - up * a, arch: p.arch + 0.30 * a, neck: [p.neck[0], p.neck[1] + 0.10 * a], head: [p.head[0], p.head[1] + 0.06 * a, p.head[2]], feet: p.feet.map(([x, y, z, fold, toe], i) => (i < 2 ? [mix(x, x * 0.80, b), mix(y, 0.52, b), mix(z - 0.42 * l * a, 0.02 * l, b), mix(fold, 0.55, b), mix(toe, 0.7, b)] : [x * mix(1, 1.75, a), mix(y, 0.10, a), z + 0.86 * l * a, mix(fold, -1.35, a), mix(toe, -1.25, a)])) });
}
/** A penguin goes: short steps with stiff legs, and at each it leans to that side, its flippers a little out. */
export function waddle(p, home, s, { long = 0.30, high = 0.045, sway = 1 } = {}) {
  const f = s / long, one = Math.sin(f * TAU + 0.9); return as(p, { feet: home.map((h, i) => { const q = foot(h, f + 0.5 * i, 0.60, long, high, 0.25); q[4] *= 0.4; return q; }), roll: p.roll + 0.13 * sway * one, x: p.x, hip: [p.hip[0] + 0.006 * Math.abs(one), p.hip[1]], head: [p.head[0] + 0.05 * one, p.head[1], p.head[2] - 0.10 * sway * one], wings: [0.42 + 0.14 * one, 0.42 - 0.14 * one] });
}
/** A penguin on its belly, `k` 0 to 1: it lets itself fall forward and glides; its feet push behind. `push`: a beat of the feet. In water the same pose swims: `row` beats the flippers. */
export function glide(p, home, k, { low = 0.185, push = 0, row = 0 } = {}) {
  if (k <= 0) return p; const e = smooth(k); return as(p, { hip: [p.hip[0] - (0.360 - low) * e, p.hip[1]], pitch: p.pitch + 1.48 * e, neck: [p.neck[0], p.neck[1] - 0.95 * e], head: [p.head[0], p.head[1] - 0.10 * e, p.head[2]], feet: home.map(([x, y, z], i) => [mix(x, x * 1.1, e), mix(y, low + 0.03 + 0.03 * push * (i ? 1 : -1), e), mix(z, -0.36 - 0.03 * push, e), 1.35 * e, 1.7 * e]), wings: [mix(p.wings[0], 0.75 + 0.5 * row, e), mix(p.wings[1], 0.75 + 0.5 * row, e)] });
}
/** A lizard runs: two feet across at a time, its body and tail bend from side to side. `s`: the way gone. */
export function dart(p, home, s, { long = 0.085, wild = 1 } = {}) {
  const f = s / long, w = Math.sin(f * TAU) * wild; return as(p, { feet: home.map((h, i) => { const q = foot(h, f + (i === 0 || i === 3 ? 0 : 0.5), 0.48, long, 0.012, 0); return [q[0], q[1], q[2], 0, 0]; }), hip: [p.hip[0] + 0.004, p.hip[1]], side: p.side + 0.42 * w, yaw: p.yaw - 0.12 * w, neck: [p.neck[0] - 0.20 * w, p.neck[1] - 0.10], head: [p.head[0], p.head[1], p.head[2]], tail: [0.15, p.tail[1] - 0.5 * w] });
}
