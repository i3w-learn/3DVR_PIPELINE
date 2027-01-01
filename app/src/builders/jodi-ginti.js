/**
 * One for one, as plain sums (ginti: counting): which pair is made at which word of "Count and match" (jodi.js).
 *
 * In every step of pairs three words of ONE and three of the OTHER are said in turn (`a1`, `b1`, `a2`, …: tools/build/countmatch-times.json). At `a` one comes
 * forward, at `b` its partner comes to it and they fit: from then on that pair stands. So the pairs that stand are always as many as the number just said.
 *
 * A child may touch one that still waits. Then that one is the NEXT to come: it steps up at once and waits, eager, for its word. So a touch changes who comes, never how many:
 * whatever is touched, in whatever order, the count stays true. All of it is a sum of the second of the step and of the touches before it, so Back, a jump and a pause are right too.
 * Nothing here knows of pictures; tools/check/jodi-pairs.js tries it out in four languages. Registers nothing.
 */
/** How long before its word one sets out, and how long after the word of its partner the two have met. */
export const EARLY = 0.14, MEETS = 0.16;

/** The words of a step of pairs in language `lang`, as two lists. */
export function words(times, lang) { const l = times[lang] ?? times.en, a = [], b = []; times.names.forEach((n, i) => { if (/^a\d$/.test(n)) a.push(l[i]); if (/^b\d$/.test(n)) b.push(l[i]); }); return { a, b }; }
/** Any word of a step by its name. */
export const word = (times, name, lang) => (times[lang] ?? times.en)[times.names.indexOf(name)];

/**
 * What each of the pairs does at second `t`. `touches`: [{ j, t }], which was touched when (seconds of this step). Gives for each pair `j`: { turn: which number it is (0 the first),
 * out: when it sets out, a: its word, b: its partner's word, meets: when they fit, called: when it was touched before its turn, or Infinity }.
 */
export function pairs({ a, b }, touches, t) {
  const n = a.length, before = touches.filter((q) => q.t <= t && q.j >= 0 && q.j < n).sort((p, q) => p.t - q.t), out = Array(n), used = new Set();
  for (let k = 0; k < n; k += 1) {
    const from = a[k] - EARLY, asked = before.find((q) => q.t < from && !used.has(q.j)); let j = asked?.j; if (j === undefined) for (j = 0; used.has(j); ) j += 1;
    used.add(j); out[j] = { turn: k, out: from, a: a[k], b: b[k], meets: b[k] + MEETS, called: asked ? asked.t : Infinity };
  } return out;
}
/** How many pairs stand at second `t`. */
export const standing = (list, t) => list.filter((p) => t >= p.meets).length;
/** The number just said at second `t`: of the partner's word, once it is out. */
export const said = ({ b }, t) => b.filter((w) => t >= w + MEETS).length;
