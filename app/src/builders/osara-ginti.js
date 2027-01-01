/**
 * The count of "Skip counting" as plain sums (ginti: counting): which number is reached when. Everything that is seen of a number asks here: the bird, the pair that comes, the stone, the figure.
 * So they can never tell four different things. Nothing here knows of pictures (tested by tools/check/osara-count.js). Registers nothing.
 */
export const BY = { twos: 2, fives: 5, tens: 10 };
/** The seconds of step `s` in language `lang`. */
export const times = (s, lang) => s.at[lang] ?? s.at.en;
/** What was counted at second `t` of step `s`: how many groups lie there, which stone the bird is on (-1: before the first), which number is said (0: none). */
export function count(s, lang, t) {
  const at = times(s, lang), by = BY[s.part]; if (s.act === 'count') { const k = t >= at[0] ? s.k + 1 : s.k; return { groups: k, stone: k - 1, said: t >= at[0] || s.k ? k * by : 0 }; }
  if (s.act === 'recap') { let n = 0; while (n < 10 && t >= at[n]) n += 1; return { groups: 10, stone: n - 1, said: n * by, total: t >= at[10] }; } return { groups: s.act === 'bye' ? 10 : 0, stone: -1, said: 0 };
}
/** How many stones are lit at second `t` (parts of one: just being lit). When all is counted once more they turn pale first, from the last to the first, and each is lit again at its word. */
export function lit(s, lang, t) {
  const at = times(s, lang), n = count(s, lang, t); if (s.act !== 'recap') return n.groups; if (t < at[0]) return 10 * (1 - Math.min(1, t / Math.min(0.26, at[0] - 0.04)));
  const k = n.stone; return k + Math.min(1, (t - at[k] + 0.02) / 0.16);
}
/** A jump lasts so long, and ends at its number. */
export const JUMP = 0.50;
/** From which stone to which at second `t`, and how far (0 to 1); `since`: seconds since he landed. */
export function jump(s, lang, t) {
  const at = times(s, lang); if (s.act === 'count') { const k = (t - at[0] + JUMP) / JUMP; return { from: s.k - 1, to: s.k, k: Math.min(1, Math.max(0, k)), since: t - at[0] }; }
  if (s.act === 'recap') { let n = 0; while (n < 9 && t >= at[n]) n += 1; const long = Math.min(JUMP, n ? (at[n] - at[n - 1]) * 0.86 : at[0]), k = Math.min(1, Math.max(0, (t - at[n] + long) / long)); return { from: n - 1, to: n, k, since: k < 1 && n ? t - at[n - 1] : t - at[n] }; } return { from: -1, to: -1, k: 1, since: 9 };
}
