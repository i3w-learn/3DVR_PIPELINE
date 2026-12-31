/**
 * When something is asked in "Our money" (dukaan.js): where the three small trays stand, and what they and the money on them do at any second. (sawaal: question.)
 *
 * The answers are the lesson's own coins and notes themselves: they hop out of their groove, each on a tray of dark velvet with its number below, and hop back when
 * the answer has been found. A `game` is { E: the second it is asked, W: the second of the right answer (it comes by itself too), right: which tray, miss: for each tray
 * the second it was chosen though it did not fit, or Infinity }. All is a sum of the second and of that. Registers nothing.
 */
import { after, clamp01, during, smooth } from './dukaan-stuff.js';

/** A tray: how wide and tall, how far it leans back, where on it the middle of the money is and the middle of the word (from its foot up). In metres at size 1. */
export const TRAY = { w: 0.222, h: 0.262, thick: 0.016, lean: 0.13, money: 0.168, word: 0.044, label: 0.080 };
/** The row of trays in the shop: the middle one, how far apart, how deep, how large. At the lollipop they stand at the left of the jar, which is what is asked about. */
const ROW = { x: 0.155, gap: 0.345, z: -0.24, size: 1.5 }, ROWS = { price: { x: -0.047, gap: 0.2165, z: -0.29, size: 0.935 } };
export const rowOf = (act) => ROWS[act] ?? ROW;
/** How large money is on a tray: coins and notes keep their sizes to each other among themselves. */
export const ON_TRAY = { coin: 6.0, note: 1.30, lolly: 0.62 };
export const RISE = 0.7, LATE = 0.13, STAYS = 1.15;
const pop = (t, from, over) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** What tray `c` does: `up` 0 to 1 how far it is there, `money` how far the money is on it, `no` it shakes its head (an angle), `yes` 0 to 1 its joy, `turn` a whole turn of the money. */
export function trayAt(g, t, c) {
  const mine = c === g.right, miss = g.miss[c], gone = mine ? after(t, g.W + STAYS, 0.45) : Math.max(after(t, g.W, 0.40), after(t, miss + 0.62, 0.45)), up = pop(t, g.E + RISE + c * LATE, 0.5) * (1 - gone), k = smooth((t - g.E - RISE - 0.10 - c * LATE) / 0.55) * (1 - gone), s = t - miss;
  return { up, money: k, no: s > 0 ? 0.42 * Math.sin(s * 11) * Math.exp(-s * 2.4) : 0, yes: mine ? during(t, g.W, g.W + STAYS, 0.2) : 0, turn: mine ? smooth((t - g.W) / 0.85) * Math.PI * 2 : 0 };
}
/** What the people do about it: `ask` while the child may choose, `glad` after the right one, `no` just after one that does not fit. */
export function moodOf(g, t) { const X = Math.max(-9, ...g.miss.filter((m) => m <= t)); return { ask: during(t, g.E + 0.1, g.W + 0.15, 0.4, 0.25), glad: during(t, g.W + 0.15, g.W + 3.6, 0.3, 0.7), no: X > 0 ? during(t, X + 0.1, X + 1.5, 0.2, 0.35) : 0, wrongAt: X }; }
/** The second at which the sweet for a right answer leaves its jar, and how long it flies. */
export const TREAT = { from: 1.35, fly: 1.0 };
