/**
 * How the giraffe of "Describing words" (vanbhoj.js) stands and walks on its hooves.
 *
 * A POSE is a record of numbers, so two of them can be mixed. All places in it are the animal's own: its feet at 0, looking along
 * +z, its left side +x. `feet`: left fore, right fore, left hind, right hind, each [across, up, ahead, fold, toe]. `hip` [up, ahead]:
 * how the croup is moved; `pitch`: how the back leans (+ nose down); `neck` [to its left, down] and `head` [to its left, down, to a side] are counted
 * from how it stands. An ear: [raised, forward, turned]. The tail: [raised, to its left]. Registers nothing.
 */
import { TAU, clamp01, mix, smooth } from './vanbhoj-stuff.js';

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
