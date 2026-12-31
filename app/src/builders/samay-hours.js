/**
 * THE TRUTH OF THE CLOCK in "What time is it? O'clock" (samay.js). There is ONE number, H, the hours since the midnight before
 * the story. Both hands, all wheels, the sun, the moon and the lamps are worked out from it and from nothing else, so the short
 * hand can never stand between two numbers while the long one is on twelve, and the light can never say another time.
 *
 *   the long hand   goes round once while H grows by 1
 *   the short hand  goes round once while H grows by 12
 *
 * No drawing here and no THREE: the test (tools/check/samay-hands.js) reads the same sums. Registers nothing.
 */
const TAU = Math.PI * 2, part = (v) => v - Math.floor(v), soft = (k) => { const c = k < 0 ? 0 : k > 1 ? 1 : k; return c * c * (3 - 2 * c); };
/** How far each hand is turned from twelve, the way a clock turns, in parts of a round. */
export const longHand = (H) => part(H), shortHand = (H) => part(H / 12);
/** The turn of a hand's group: a clock turns against the way angles are counted. */
export const angle = (round) => -round * TAU;
/** Which number the short hand points to, 1 to 12, at a full hour. */
export const hourShown = (H) => ((Math.round(H) - 1) % 12 + 12) % 12 + 1;
/** The full hour each step is about, and the hour of the day it means. */
export const TOLD = [6, 6, null, null, 15, 31, 32, 37, 40, 45, 60];

/** How long before the end of step 4 the long hand has been once all the way round. */
export const ROUND_ENDS = 3.3;

/** H runs from `a` to `b` between two seconds: it starts and stops softly. */
const run = (t, keys) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i += 1) { const [q, b] = keys[i], [p, a] = keys[i - 1]; if (t < q) return a + (b - a) * soft((t - p) / (q - p)); } return keys.at(-1)[1]; };
/**
 * H in step `i` (from 0) at its second `t`. `w`: the seconds of its words, `long`: how long it is. Every step begins where the
 * one before ends.
 */
export function hourAt(i, t, w, long) {
  switch (i) {
    case 0: return run(t, [[0, 5.3], [w.clock + 0.5, 6]]);
    case 1: return 6;
    // The short hand goes from number to number and rests on each. The long one has to run round for it every time.
    case 2: { const a = w.hour - 0.1, d = (long - 0.5 - a) / 3; return run(t, [[a, 6], [a + d * 0.62, 7], [a + d, 7], [a + d * 1.62, 8], [a + d * 2, 8], [a + d * 2.62, 9]]); }
    // Once round, slowly; then on to the afternoon.
    // Once round; then it stands at ten long enough to be seen, before the afternoon comes.
    case 3: return run(t, [[w.goes - 0.1, 9], [long - ROUND_ENDS, 10], [long - 1.4, 10], [long, 14]]);
    case 4: return run(t, [[0, 14], [0.95, 15], [long - 2.3, 15], [long, 30]]);
    case 5: return run(t, [[0, 30], [w.told + 0.35, 31]]);
    case 6: return run(t, [[0, 31], [w.told + 0.35, 32]]);
    case 7: return run(t, [[0, 32], [w.told + 0.55, 37]]);
    case 8: return run(t, [[0, 37], [w.told + 0.45, 40], [long - 2.2, 40], [long, 43.6]]);
    // Nine at night; then the night goes by, and it is six in the morning.
    case 9: return run(t, [[0, 43.6], [w.told + 0.55, 45], [long - 2.2, 45], [long, 54]]);
    default: return run(t, [[0, 54], [w.twelve + 0.1, 60]]);
  }
}
/** From when to when both hands stand still at the time that step `i` tells: only then the board may show it. */
export function stands(i, w, long) { return i < 4 ? null : [[0.95, long - 2.3], [w.told + 0.35, long - 1.45] /* she runs in under the board */, [w.told + 0.65, Infinity], [w.told + 0.55, Infinity], [w.told + 0.45, long - 2.2], [w.told + 0.55, long - 2.2], [w.twelve + 0.1, Infinity]][i - 4]; }
/** Step `i` and second `t` as the lesson plays them: after Back or Next the hands run on from where they were (`from`), and are right again in less than a second. */
export const HURRY = 0.85;
export function hourNow(i, t, w, long, from = null) { const H = hourAt(i, t, w, long); if (from === null || t >= HURRY) return H; const gap = from - hourAt(i, 0, w, long); return Math.abs(gap) < 1e-4 ? H : H + gap * (1 - soft(t / HURRY)); }
