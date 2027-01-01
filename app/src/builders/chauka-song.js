/**
 * What the players of "Aloo Kachaloo" need to know about the song: which act is on
 * at a second of the lesson (`sceneAt`), and how a mouth stands on each vowel.
 */
import { clamp01, smooth } from './sawan-stuff.js';

export const after = (t, from, over = 0.3) => smooth((t - from) / over);
export const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** A thing that has been struck and swings out. */
export const ring = (t, at, much = 1, fast = 13, calm = 3.4) => (t > at ? much * Math.exp(-(t - at) * calm) * Math.sin((t - at) * fast) : 0);
/** Up to 1 with a little too much, and back. */
export const spring = (k) => { const q = clamp01(k); return q >= 1 ? 1 : (1 - Math.exp(-6.5 * q) * Math.cos(9.5 * q) * (1 - q)) * smooth(q / 0.26); };

/** How long one act is mixed out of the last one. */
export const FLOW = 1.05;
/**
 * In the step that sings the whole rhyme twice, each line plays the act of its own
 * step again, and while there is only music they dance. Gives { act, step, t }.
 */
function partOf(plan, i, t) {
  const step = plan.steps[i]; if (step.act !== 'all') return { act: step.act, step, t, from: 0, i, real: t };
  const L = step.lines; let n = -1; while (n + 1 < L.length && t >= L[n + 1].from - 0.35) n += 1; if (n < 0 || t > L[n].to + 0.35) return { act: 'dance', step, t, i, real: t, from: n < 0 ? 0 : L[n].to + 0.35, round: n < 0 ? 0 : n < 4 ? 1 : 2 };
  const own = plan.steps[1 + (n % 4)]; return { act: own.act, step: own, t: t - L[n].from + own.lines[0].from, from: L[n].from - 0.35, i, real: t, again: true, round: n < 4 ? 0 : 1 };
}
/** The act of now, and what it comes out of: { now, last, k }. `origin(i)`: the step before, and its second when it was left. */
export function sceneAt(plan, i, t, origin) {
  const now = partOf(plan, i, t), since = t - now.from; if (since >= FLOW) return { now, last: null, k: 1 }; const k = smooth(since / FLOW);
  if (now.from > 0) { const last = partOf(plan, i, now.from - 0.001); return { now, last: { ...last, t: last.t + since, real: t }, k }; } const b = origin(i); if (!b) return { now, last: null, k: 1 }; const last = partOf(plan, b.i, b.t); return { now, last: { ...last, t: last.t + since, real: last.real + since }, k };
}

/** How the mouth stands on a vowel: [open, wide, round]. */
const VOWEL = { A: [0.86, 0.35, 0], a: [0.5, 0.25, 0], u: [0.3, 0, 0.85], o: [0.46, 0, 0.72], e: [0.42, 0.55, 0], E: [0.58, 0.5, 0], i: [0.24, 0.8, 0] };
/** The singing mouth: `notes` of [from, to, vowels]. Gives { on, open, wide, round }. */
export function singing(notes, t) {
  let on = 0, open = 0, wide = 0, round = 0; for (const [from, to, vowels] of notes ?? []) { if (t < from - 0.1 || t > to + 0.16) continue; const n = vowels.length, long = (to - from) / n; for (let k = 0; k < n; k += 1) { const a = from + k * long, w = smooth((t - a + 0.07) / 0.1) * (1 - smooth((t - a - long + 0.05) / 0.1)), [o, d, r] = VOWEL[vowels[k]]; on = Math.max(on, w); open += o * w; wide += d * w; round += r * w; } } return { on, open: Math.min(1, open), wide: Math.min(1, wide), round: Math.min(1, round) };
}
/** Something is thrown: from rest it is fast within a moment (`soft` of its way), then it flies evenly. */
export const launch = (k, soft = 0.24) => { const q = clamp01(k); return (q < soft ? (q * q) / (2 * soft) : q - soft / 2) / (1 - soft / 2); };
