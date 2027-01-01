/**
 * WHICH NUMBER WAS JUST SAID in "Counting back to zero" (sagartat.js). One plain sum of step, second and language, with nothing remembered: so the lit
 * lamp is right after Back, after a jump, in a pause and whatever a child touches. Tested by tools/test/countdown-lit.test.js. Registers nothing.
 */
/** A light comes on so long before its word is quite there: the eye wants it with the first sound. */
export const EARLY = 0.04;
const of = (s, lang) => s[lang] ?? s.en;
/** { n, i, at }: the number, the step in which it was said, and its second there; null before the first. */
export function lastSaid(steps, i, t, lang) {
  for (let q = i; q >= 0; q -= 1) { const said = steps[q].count.filter(([, s]) => q < i || t >= of(s, lang) - EARLY); if (said.length) { const [n, s] = said.at(-1); return { n, i: q, at: of(s, lang) }; } } return null;
}
/** The numbers of the steps 1 to 8 and 12 stand on the beam; those of the basket and the nest are counted there and not on the beam. */
export const ONBEAM = [1, 2, 3, 4, 5, 6, 7, 11];
/** The lamp that is lit: the number just said. In the last step the light runs from ten to zero once more while "we counted back from ten to zero" is said, and is at zero with the word. */
export function litAt(steps, i, t, lang) {
  if (i === 11) { const from = of(steps[11].at.back, lang), to = of(steps[11].at.n0, lang) - EARLY; if (t < from) return 0; return t >= to ? 0 : Math.max(1, 10 - Math.floor(((t - from) / (to - from)) * 10)); }
  return lastSaid(steps, i, t, lang)?.n ?? null;
}
/** Which way is counted: 1 forward, -1 back; and between, while the arrow turns, a number between them. */
export function wayAt(steps, i, t, lang) { if (i < 2) return 1; if (i > 2) return -1; const s = of(steps[2].at.turn, lang), k = Math.min(1, Math.max(0, (t - s + 0.1) / 1.1)); return 1 - 2 * k * k * (3 - 2 * k); }
/** What is shown: { lit, since, before }: the number just said, for how many seconds already, and the one before it (from there the arrow comes). */
export function shownAt(steps, i, t, lang) {
  const lit = litAt(steps, i, t, lang); let since = 9, before = null;
  if (i === 11) { const a = of(steps[11].at.back, lang), one = (of(steps[11].at.n0, lang) - EARLY - a) / 10; if (t >= a && lit !== null) { since = Math.max(0, t - a - (10 - lit) * one); before = lit < 10 ? lit + 1 : 0; } return { lit, since, before }; }
  const last = lastSaid(steps, i, t, lang); if (!last) return { lit, since, before }; since = last.i === i ? t - last.at + EARLY : 9;
  const said = steps.slice(0, i + 1).flatMap((s, q) => s.count.filter(([, x]) => q < i || t >= of(x, lang) - EARLY).map(([n]) => n)); return { lit, since, before: said.at(-2) ?? null };
}
/** How lamp `n` looks: { on, big }. Red, light and large belong to the one lit lamp and to no other, from its first moment to its last. */
export function lampAt(n, { lit, since }) {
  if (n !== lit) return { on: 0, big: 1 }; const k = Math.min(1, Math.max(0, since / 0.14)); return { on: 1, big: 1.20 + 0.17 * k * k * (3 - 2 * k) * (1 + 0.16 * Math.exp(-since * 5) * Math.sin(since * 16)) };
}
/** The big figure in the sky: the same number and no second one; null where no number has been said in this step's own place. */
export function figureAt(steps, i, t, lang) {
  if (i === 0) return null; const lit = litAt(steps, i, t, lang), last = lastSaid(steps, i, t, lang); if (lit === null || (i === 9 && lit === 3) || ((i === 8 || i === 10) && last?.i !== i)) return null; return lit;
}
