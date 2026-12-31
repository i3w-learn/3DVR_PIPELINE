/**
 * HOW MANY FROGS SIT ON THE LEAVES, and which: the arithmetic of "Take away: frogs on the pond" (talaiya.js), kept apart from all that is seen, so that a test can ask it
 * (tools/test/talaiya-ginti.test.js). 5 - 2 = 3, 4 - 3 = 1, 5 - 1 = 4.
 *
 * Nothing here runs along with the picture: for step `n` and second `t` the answer follows from three things only: which frogs sat there as the step began (`present`),
 * which ones the child has touched (`touches`), and when the words are said. So a pause, Back and a jump cannot make it wrong. A frog that stays never changes its leaf.
 * Registers nothing.
 */
export const SUMS = [{ a: 5, b: 2, left: 3 }, { a: 4, b: 3, left: 1 }, { a: 5, b: 1, left: 4 }];
/** What each of the ten steps is about: how many there are, how many go, what is left; and which of the three sums. */
export const ACTS = [['come', -1], ['count', 0], ['take', 0], ['sum', 0], ['count', 1], ['take', 1], ['sum', 1], ['count', 2], ['take', 2], ['sum', 2]].map(([act, sum]) => ({ act, sum }));
/** Who goes when nobody is touched: from the right, so that those who stay sit side by side. */
const ORDER = [4, 3, 2, 1, 0];
/** How long a frog crouches before its feet leave the leaf; how long it is in the air; how long the way back on to the leaf takes; how long after the first the next one goes; how long they wait after the number has been said, so that a child can choose. */
export const CROUCH = 0.46, FLIGHT = 0.66, UP = 0.62, NEXT = 0.7, WAIT = 1.8;
const without = (list, gone) => list.filter((i) => !gone.includes(i));

/** Who sits there when a sum begins. `touched`: for each sum the touches [{ i, t }] of its step of taking away. */
export function before(sum, touched) {
  if (sum !== 1) return [0, 1, 2, 3, 4]; const stay = after(0, touched), back = [0, 1, 2, 3, 4].find((i) => !stay.includes(i)); return [...stay, back].sort((a, b) => a - b);
}
/** Who leaves in a sum, and when: a touched frog at once, the rest at the word (`from`), one after the other; never more than the number said. */
export function leaving(sum, touched, from = 0, now = Infinity) {
  const { b } = SUMS[sum], here = before(sum, touched), asked = (touched[sum] ?? []).filter((q) => here.includes(q.i)), out = []; let last = -9; for (let j = 0; j < b; j += 1) { const due = Math.max(from + j * NEXT, last + 0.34), next = asked.find((q) => !out.some((o) => o.i === q.i)); if (next && next.t <= due) out.push({ i: next.i, at: Math.max(next.t, last + 0.12), touched: true }); else out.push({ i: ORDER.find((i) => here.includes(i) && !out.some((o) => o.i === i) && !asked.some((q) => q.i === i && q.t <= now)) ?? ORDER.find((i) => here.includes(i) && !out.some((o) => o.i === i)), at: due }); last = out.at(-1).at; } return out;
}
/** Who is left. Every touch that is remembered was allowed when it was made (mayGo), so it counts, whenever that was: the word is never too early for it. */
export function after(sum, touched) { return without(before(sum, touched), leaving(sum, touched, Infinity).map((l) => l.i)); }
/** Whether a touch on frog `i` in second `t` of the step of taking away sends it off: it must sit there still, and one more must be missing, those counted that were touched and are about to go. */
export function mayGo(sum, touched, i, t, from) { const list = leaving(sum, touched, from, t), begun = list.filter((l) => l.at <= t || l.touched); return begun.length < SUMS[sum].b && before(sum, touched).includes(i) && !begun.some((l) => l.i === i); }

/** Who should sit there as step `n` begins. */
export function wanted(n, touched) { const { act, sum } = ACTS[n]; return act === 'come' ? [] : act === 'sum' ? after(sum, touched) : before(sum, touched); }
/** Who sits there as step `n` begins when it is jumped to: as if the step before had been seen to its end. */
export function found(n, touched) { const { act, sum } = ACTS[n]; return act === 'count' && sum > 0 ? after(sum - 1, touched) : wanted(n, touched); }

/**
 * Every way of a frog in step `n`: [{ i, how: 'up' | 'away', at }]. `present`: who sat there as the step began; `word`: when the number of those who go is said.
 */
export function moves(n, touched, present, word = 0, now = Infinity) {
  const { act, sum } = ACTS[n], want = wanted(n, touched), out = []; if (act === 'come') return [0, 1, 2, 3, 4].map((i, k) => ({ i: [2, 0, 4, 1, 3][k], how: 'up', at: 0.35 + k * 0.5 }));
  /* who is missing comes back at once; who should not be there goes at once. In a step of taking away the first figure stands from the beginning: there all is right from the first picture */ without(want, present).forEach((i, k) => out.push({ i, how: 'up', at: act === 'count' ? 0.02 + 0.07 * k : -9 })); without(present, want).forEach((i, k) => out.push({ i, how: 'away', at: act === 'take' ? -9 : 0.02 - CROUCH * 0.6 + 0.10 * k }));
  if (act === 'take') for (const l of leaving(sum, touched, word + WAIT, now)) out.push({ i: l.i, how: 'away', at: l.at }); return out;
}
/** What frog `i` does in second `t`: { on: it sits on its leaf and counts, move, s: seconds since its way began }. */
export function state(i, t, list, present) { let on = present.includes(i), move = null; for (const m of list) if (m.i === i && t >= m.at) { move = m; on = m.how === 'up' ? t >= m.at + UP : t < m.at + CROUCH; } return { on, move, s: move ? t - move.at : 0 }; }
/** How many sit on the leaves in second `t`. */
export const sitting = (t, list, present) => [0, 1, 2, 3, 4].filter((i) => state(i, t, list, present).on);
/**
 * The figures that stand over the water in second `t` of step `n`: { a, b, c }, each a number or null; `ask`: a box stands in the place of `c`. The last figure is only
 * shown when that many frogs sit there.
 */
export function figures(n, t, at, count, { ask = Infinity, right = Infinity } = {}) {
  const { act, sum } = ACTS[n]; if (act === 'come') return { a: null, b: null, c: null, ask: false }; const { a, b, left } = SUMS[sum]; if (act === 'count') return { a: t >= at.all && count === a ? a : null, b: null, c: null, ask: false }; if (act === 'take') return { a, b: t >= at.go ? b : null, c: null, ask: false };
  const asked = t >= ask && t < right; return { a, b, c: !asked && t >= (at.show ?? at.left) && count === left ? left : null, ask: asked };
}
/** The free round after the last sum: 5 take away 2? Who slept comes back, and all five wait for the answer; then two go. `start`: when it begins, `right`: when the answer was given. */
export const FREE = { a: 5, b: 2, left: 3 };
export function freeMoves(present, start, right = Infinity) { const out = without([0, 1, 2, 3, 4], present).map((i, k) => ({ i, how: 'up', at: start + 0.5 + 0.1 * k })); if (right < Infinity) for (let k = 0; k < FREE.b; k += 1) out.push({ i: ORDER[k], how: 'away', at: right + 0.6 + k * NEXT }); return out; }
/** Its figures: 5 and 2 stand there when all five sit there again; the answer only when two are gone. */
export function freeFigures(t, start, count, right = Infinity) { const on = t >= start + 1.3 && (count === FREE.a || right < Infinity); return { a: on ? FREE.a : null, b: on ? FREE.b : null, c: on && right < Infinity && count === FREE.left ? FREE.left : null, ask: on && !(right < Infinity && count === FREE.left) }; }
