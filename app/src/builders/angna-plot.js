/**
 * The plot of "चंदा मामा दूर के" from the broken cup to the good night: WHEN each thing
 * happens and WHERE everybody stands, in one place, so that he, the children and the
 * things go by the same seconds. All seconds are bars of the song (`at`), words of it, or
 * the ends of the clips, from the plan.
 */
import { RANGOLI } from './angna-house.js';
import { COT, onCot } from './angna-things.js';
import { G, TAU, after, clamp01, mix, smooth } from './angna-stuff.js';

/** The second of bar `n` of a step. */
export const at = (step, n) => step.first + n * step.bar;
/** A number that goes from one value to the next: [[second, value], …], each reached `over` seconds after its second. */
export const keys = (t, list, over = 0.5) => { let v = list[0][1]; for (const [from, to, long = over] of list.slice(1)) v = mix(v, to, after(t, from, long)); return v; };

/** Step 7: he turns away; a peep; and three times somebody tries, a bit less in vain each time. */
export const sulk = (step) => { const w = step.lines[0].words, B = (n) => at(step, n); return { turns: w[1][0] - 0.12, peep: B(3.7), back: B(4.55), tells: B(5.4), funny: B(8.3), away1: B(11.1), tickle: B(12.2), away2: B(15.1), walks: B(15.9), away3: B(19.2), asks: B(19.7) }; };
/** Step 8: two claps on two strong beats, and the cloud comes down. */
export const calls = (step) => ({ idea: 0.2, claps: [at(step, 1), at(step, 2)], comes: at(step, 2) + 0.12, here: at(step, 5) });
/** Step 10: the bow, the chin, the smile, the laugh, the hug. */
export const cheers = (step) => { const B = (n) => at(step, n); return { bow: step.lines[0].words[0][0], chin: B(4), smile: B(5.6), laugh: B(7.6), hug: B(8.6), lets: step.length - 0.5 }; };
/** Step 11: the cups are taken, raised, clink on a strong beat; they drink; and look at each other. */
export const drinks = (step) => { const B = (n) => at(step, n); return { take: 0.05, raise: B(1.6), clink: B(3), sip: B(3.55), down: B(5.5), laugh: B(6.0), again: step.yours.or > 0 ? Math.max(...Object.values(step.yours)) + 3.2 : 14 }; };
/** Where the three glasses meet. */
export const CLINK = [-0.55, 0.76, -1.47];

/** Step 12. `ring`: the dance in the first bars of the flute; `line(n)`: the n-th line of the poem; `catches`: Munna has the cup again; `home`: they run back to the cot. */
export const whole = (step) => { const L = step.lines, cup = L[3].words, crack = L[4].words[2][0] + (2.5 * step.bar) / 3; return { L, ring: step.at.music[0], quiet: step.at.music[1], chord: step.at.chord, ends: step.at.ends, gives: cup[3][0] + 0.35, slip: L[4].words[1][0] - 0.1, catches: crack, comes: L[6].words[0][0] - 0.4, here: L[6].words[2][0], takes: L[9].words[0][0] - 0.55, clink: L[9].words[2][0] + step.bar / 3, sip: L[9].words[2][0] + 1.1, home: step.at.ends + 0.15 }; };
/**
 * The ring about the lamp: how far each child has gone round at second `t`; 1 Munna, 2 his sister. Seen from above: 0 is the
 * right, a quarter is towards the child. The two run on opposite sides of it, so that they pass each other only before and
 * behind the lamp, where they are fastest: no face is hidden for longer than a fifth of a second. It is wide and not deep, so
 * that behind the lamp nobody runs into the step of the house.
 */
const START = [0, 1.1, 3.3], END = [0, 1.5, 3.2], LEAD = [0, 0, 1.2], WIDE = 1.1, DEEP = 0.52, FORE = 0.36;
export function ringAt(n, t, [from, to]) { const u = clamp01((t - from) / (to - from)), e = mix(u, smooth(u), 0.6), round = END[n] + TAU - START[n], on = round * e + LEAD[n] * Math.sin(Math.PI * u) ** 2, a = START[n] + on, wide = (WIDE + DEEP) / 2; return { x: RANGOLI[0] + Math.cos(a) * WIDE, z: RANGOLI[1] + FORE + Math.sin(a) * DEEP, way: Math.atan2(-Math.sin(a) * WIDE, Math.cos(a) * DEEP), gone: on * wide, far: round * wide, u }; }
/** Meanwhile he swings on his cloud behind them, higher than their heads, from the right to the lamp and back: [x, y, z, turn]. */
export function swingAt(t, [from, to]) { const u = clamp01((t - from) / (to - from)), s = Math.sin(Math.PI * u) ** 2; return [mix(1.08, 0.2, s), 0.8 + 0.07 * Math.sin(TAU * u), -3.62 - 0.4 * s, mix(-0.3, 0.12, s)]; }
/** Where they stand and sing afterwards: so far back that one sees them down to the knees over a caption of three lines. `MEET`: where the three glasses come together there: his, Munna's, hers. */
export const STAND = { mama: [1.18, 0.5, -2.42, -0.44], munna: [0.44, -2.08, -0.05], didi: [-0.03, -2.18, 0.2] }, MEET = [[0.69, 0.79, -1.9], [0.505, 0.72, -1.81], [0.32, 0.77, -1.85]];
/** In front of the cot, where Munna leaps down. */
export const DOWN = [-0.4, -1.5];
/** Seats on the cot, and for the night: close together. */
export const SEAT = [[0.4, COT.deep - 0.075, 0.4], [-0.4, COT.deep - 0.07, 0.34]], NIGHT = [[0.2, COT.deep - 0.08, 0.26], [-0.38, COT.deep - 0.08, 0.22]];
export const seatOf = (list, w) => { const [a, b, turn] = list[w], [x, z] = onCot(a, b); return { x, z, turn }; };
/** Step 13: he goes, he is up there again, he winks; they sleep. */
export const goes = (step, lang) => { const bye = step.at.bye[lang] ?? step.at.bye.en; return { bye, off: bye + 1.6, up: bye + 7.0, wink: bye + 7.9, sleep: bye + 8.6 }; };
export { G };
