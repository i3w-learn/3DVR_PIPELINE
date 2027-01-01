/**
 * What the girl and her grandfather do in each step of "Safe on the road": where they go, whom they look
 * at, what their hands say. Every act lies on its spoken word (`sec`), in the language the class hears.
 *
 * `answers` are what a touch on one of them does: the first and the second answer are never the same. A touch
 * is laid over the act and taken away again softly, so a story step is never spoiled by it.
 */
import { palmTo } from './jadu-folk.js';
import { GIRL, GRANDPA, LEFT, RIGHT, look } from './sadak-folk.js';
import { mix, LOW, POST, TAU, after, clamp01, during, smooth } from './sadak-stuff.js';
import { Way } from './sadak-walk.js';

/** Where the two of them wait for the light, and the dog beside them. */
export const WAIT = { girl: { x: -0.4, z: -2.16, turn: 0.14 }, grandpa: { x: -1.03, z: -2.24, turn: 0.2 }, dog: { x: 0.15, z: -1.92, turn: 0.35 } };
/** By the light, to look up at it; at the left side of the crossing; before the crossing, with their backs to the child, who looks the same way; and over the street, at the school gate. */
export const BY = { girl: { x: -0.5, z: -2.56, turn: 0.62 }, grandpa: { x: -1.16, z: -2.56, turn: 0.5 } }, SIDE = { girl: { x: -2.3, z: -2.52, turn: 0.72 }, grandpa: { x: -2.96, z: -2.44, turn: 0.78 } };
export const EDGE = { girl: { x: -1.38, z: -2.55, turn: Math.PI }, grandpa: { x: -0.74, z: -2.49, turn: Math.PI }, dog: { x: -2.02, z: -2.42, turn: Math.PI } }, OVER = { girl: { x: -1.38, z: -7.58, turn: Math.PI }, grandpa: { x: -0.74, z: -7.58, turn: Math.PI }, dog: { x: -2.24, z: -8.25, turn: Math.PI } };
/** Over there they turn round without letting go: he goes round behind her on a bow, she turns before him almost on the spot. So the two hands that held on the road still hold, and his stick stays outside. */
export const GATE = { girl: { x: -0.66, z: -7.58, turn: 0.1 }, grandpa: { x: -1.42, z: -7.58, turn: -0.06 } }, ROUND = 1.9;
const bow = (w) => { const near = 0.17, far = 0.47, wide = 0.12 /* and a little further apart, so that the held hands are seen between them */, from = OVER.girl.x + near, to = GATE.girl.x - near, own = w ? GATE.grandpa.turn : GATE.girl.turn; return { n: w ? 5 : 4, at: w ? GATE.grandpa : GATE.girl, path: (q) => { const r = w ? -far - wide * q : near; return [mix(from, to, q) - Math.cos(Math.PI * q) * r, OVER.girl.z + Math.sin(Math.PI * q) * r]; }, face: (q) => Math.PI + (Math.PI + own) * q }; };
/** The hopscotch on the footpath: where the sun spots lie, and what each of her hops takes. */
export const HOPS = { z: -1.7, from: 0.98, long: 0.43, n: 5, every: 0.62, over: 0.4 };
/** How long the first look of a cut is still the old picture; how long it takes to cross; the three quick looks of the last step. */
export const CUT = 0.22, CROSSING = 5.9, LAST = 4.7, QUICK = 0.44;
/** The second at which they step off the kerb in the last step: on "cross", but never before the third look. */
export const goes = (sec, at) => Math.max(sec(at.cross) - 0.1, sec(at.look) + 3 * QUICK + 0.05);
/** When the hops begin: when all is said. */
export const hopsAt = (sec, at) => Math.max(sec(at.road), sec(at.not)) + 1.5;
/** The lamps of the near light, for eyes and fingers. */
const LAMP = [POST.x, 1.95, POST.z + 0.12];

/** The ways of both through the film, in the language that is heard. `starts`: the second at which each step begins, `at(i)`: the words of step i, `sec`: their second. */
export function ways(both, starts, steps, sec) {
  const s = starts, turn = (from, to, at) => ({ from, to, n: 1, at }), at = (i) => steps[i].at, away = { straight: true }, walk = s[7] + sec(at(7).walk) - 0.12, last = s[10] + goes(sec, at(10)), hop = s[8] + hopsAt(sec, at(8)), five = s[5], jump = (i, place) => ({ from: s[i] + CUT - 0.01, to: s[i] + CUT - 0.01, jump: true, at: place });
  const back = (p, z) => ({ ...p, z: p.z + z }), round = (p, t) => ({ ...p, turn: t }), spots = Array.from({ length: HOPS.n }, (_, k) => ({ from: hop + k * HOPS.every, to: hop + k * HOPS.every + HOPS.over, hop: 0.13, at: { x: HOPS.from - HOPS.long * (k + 1), z: HOPS.z, turn: -0.75 } }));
  const girl = new Way(both[GIRL].hipWide, { x: -1.72, z: -1.98, turn: 1.0 }, [
    { from: s[0] - 0.4, to: s[0] + 2.7, n: 5, at: WAIT.girl },
    { from: s[1] + 0.2, to: s[1] + 1.3, n: 2, at: BY.girl }, { from: s[2] + 0.1, to: s[2] + 1.2, n: 2, at: { ...WAIT.girl, turn: 0.5 } },
    { from: five - 2.9, to: five - 0.2, n: 6, at: SIDE.girl },
    jump(6, EDGE.girl), { from: walk, to: walk + CROSSING, n: 13, at: OVER.girl, ...away }, { from: walk + CROSSING + 0.12, to: walk + CROSSING + 0.12 + ROUND, ...bow(GIRL) },
    jump(8, { x: 1.75, z: HOPS.z, turn: -1.2 }), { from: s[8] + CUT, to: s[8] + CUT + 1.9, n: 3, at: { x: HOPS.from, z: HOPS.z, turn: -0.85 } }, ...spots, turn(hop + HOPS.n * HOPS.every + 0.1, hop + HOPS.n * HOPS.every + 0.7, { x: HOPS.from - HOPS.long * HOPS.n, z: HOPS.z, turn: 0.1 }),
    jump(10, back(EDGE.girl, 0.26)), { from: s[10] + CUT, to: s[10] + CUT + 0.42, n: 1, at: EDGE.girl, ...away }, { from: last, to: last + LAST, n: 12, at: OVER.girl, ...away }, { from: last + LAST + 0.1, to: last + LAST + 0.1 + ROUND, ...bow(GIRL) },
  ], { high: 0.06 });
  const old = new Way(both[GRANDPA].hipWide, { x: -2.36, z: -2.06, turn: 1.0 }, [
    { from: s[0] - 0.4, to: s[0] + 2.8, n: 4, at: WAIT.grandpa },
    { from: s[1] + 0.35, to: s[1] + 1.5, n: 2, at: BY.grandpa }, { from: s[2] + 0.25, to: s[2] + 1.4, n: 2, at: WAIT.grandpa },
    { from: five - 3.0, to: five - 0.1, n: 5, at: SIDE.grandpa },
    jump(6, EDGE.grandpa), { from: walk + 0.1, to: walk + CROSSING + 0.1, n: 12, at: OVER.grandpa, ...away }, { from: walk + CROSSING + 0.12, to: walk + CROSSING + 0.12 + ROUND, ...bow(GRANDPA) },
    jump(8, { x: 2.42, z: -2.02, turn: -1.2 }), { from: s[8] + CUT, to: s[8] + CUT + 2.1, n: 3, at: { x: 1.62, z: -2.02, turn: -0.85 } }, { from: hop + 0.5, to: hop + 0.5 + 3.2, n: 6, at: { x: -0.3, z: -2.02, turn: -0.15 } },
    jump(10, back(EDGE.grandpa, 0.26)), { from: s[10] + CUT, to: s[10] + CUT + 0.46, n: 1, at: EDGE.grandpa, ...away }, { from: last + 0.08, to: last + LAST + 0.08, n: 12, at: OVER.grandpa, ...away }, { from: last + LAST + 0.1, to: last + LAST + 0.1 + ROUND, ...bow(GRANDPA) },
  ], { high: 0.045 });
  return [girl, old];
}

/** The two hold hands, `e` how far they have found each other, `swing` to and fro, `up` how high the held hands are swung (radians). It is laid over all else: nothing takes these two hands apart. */
const joined = (f, e, swing = 0, up = 0) => { f.joined = e; f.clasp = () => f.hold(LEFT, RIGHT, e, swing, up); };

const ACTS = {
  /** They come out of the lane hand in hand, she waves with her free hand; the dog comes running. */
  hello(f, step, t) {
    const { at } = step, hi = f.sec(at.hello), road = f.sec(at.road), walk = f.gone[GIRL].much, wave = after(t, hi - 0.75, 0.6) * (1 - after(t, Math.max(hi + 1.5, 2.0), 0.5)), dog = f.world.joins ?? 3.4;
    joined(f, 1, walk * Math.sin(f.clock * 4.2)); f.late.push(() => f.greet(GIRL, LEFT, t, wave)); if (wave > 0.3) f.laugh(GIRL);
    f.looks[GIRL].push(['child', 1], ['dog', during(t, dog - 0.5, dog + 1.5, 0.3)], ['other', during(t, road + 0.9, road + 2.2, 0.3) * 0.8]); f.looks[GRANDPA].push(['child', during(t, 0, 2.6, 0.4)], ['dog', during(t, dog - 0.2, dog + 1.2, 0.4)], ['child', after(t, dog + 1.1, 0.4)]);
    if (during(t, dog - 0.3, dog + 1.3) > 0.4) f.laugh(GIRL); f.sway(GIRL, 1 - walk); f.sway(GRANDPA, 1 - walk); f.nod(GRANDPA, t, road - 0.1, 0.8);
  },
  /** She shows the light; on each colour her eyes go from lamp to lamp. */
  light(f, step, t) {
    const { at } = step, s = f.sec(at.light), words = [at.red, at.yellow, at.green].map((v) => f.sec(v)), show = during(t, s - 0.55, words[0] - 0.4, 0.4);
    f.point(GIRL, LEFT, LAMP, show); let lamp = [...LAMP]; words.forEach((w, n) => { const k = after(t, w - 0.1, 0.2); lamp[1] = (1 - k) * lamp[1] + k * (LAMP[1] + 0.26 - 0.26 * n); });
    f.looks[GIRL].push(['child', 0.5 * during(t, s + 0.2, words[0] - 0.7, 0.3)], [lamp, Math.max(show * 0.7, during(t, words[0] - 0.3, words[2] + 0.9, 0.3))], ['child', after(t, words[2] + 1.0, 0.4)]); f.looks[GRANDPA].push([LAMP, during(t, 0.2, words[2] + 0.4, 0.4) * 0.9], ['other', during(t, words[2] + 0.4, words[2] + 1.7, 0.4)], ['child', after(t, words[2] + 1.6, 0.4)]);
    if (t > words[2]) f.laugh(GIRL); f.sway(GIRL, 0.8); f.sway(GRANDPA, 1);
  },
  /** Red: her open hand says it too. */
  stop(f, step, t) {
    const { at } = step, s = f.sec(at.stop), cars = f.sec(at.cars), halt = during(t, s - 0.42, s + 1.2, 0.36); f.halt(GIRL, LEFT, halt);
    f.looks[GIRL].push([LAMP, during(t, 0, s - 0.45, 0.3)], ['child', halt], [[1.4, 0.6, -3.9], during(t, s + 1.0, cars + 1.7, 0.35)], ['child', after(t, cars + 1.6, 0.4)]); f.looks[GRANDPA].push([[1.6, 0.7, -3.9], during(t, 0.3, cars + 1.0, 0.4)], ['child', after(t, cars + 1.0, 0.4)]);
    f.nod(GRANDPA, t, cars + 1.1); f.sway(GIRL, 1 - halt); f.sway(GRANDPA, 1);
  },
  /** Yellow: she gets ready to see them go, up on her toes with both fists before her. */
  ready(f, step, t) {
    const { at } = step, s = f.sec(at.ready), e = during(t, s - 0.35, step.length - 0.4, 0.35), who = f.both[GIRL], up = 0.5 - 0.5 * Math.cos((t - s) * TAU / 0.55);
    if (e > 0) { palmTo(who, LEFT, 0.105, who.torso * 0.74, who.front + 0.15, [-0.5, 0.35, 0.8], [-0.7, 0, -0.5], { much: e, hold: 'fist' }); palmTo(who, RIGHT, -0.105, who.torso * 0.74, who.front + 0.15, [0.5, 0.35, 0.8], [0.7, 0, -0.5], { much: e, hold: 'fist' }); who.hips.position.y -= 0.016 * up * e; who.body.rotation.x += 0.08 * e; }
    f.looks[GIRL].push([LAMP, during(t, 0, s - 0.4, 0.3)], [[1.3, 0.8, -3.9], during(t, s - 0.3, s + 1.3, 0.3)], ['child', after(t, s + 1.2, 0.35)]); f.looks[GRANDPA].push([LAMP, during(t, 0.2, s, 0.4)], ['other', during(t, s, s + 1.6, 0.4)], ['child', after(t, s + 1.7, 0.4)]);
    if (t > s) f.laugh(GIRL); f.sway(GRANDPA, 1);
  },
  /** Green: the cars go, and she waves after them; nobody leaves the footpath. */
  go(f, step, t) {
    const { at } = step, s = f.sec(at.go), cars = f.sec(at.cars), bye = during(t, cars - 0.2, cars + 2.2, 0.45), run = -2.2 + 0; f.wave(GIRL, LEFT, t, bye);
    f.looks[GIRL].push([LAMP, during(t, 0, s, 0.3)], [[1.0 - 1.1 * Math.max(0, t - s), 0.7, -3.9], during(t, s, cars + 1.2, 0.3)], ['child', after(t, cars + 1.3, 0.4)]); f.looks[GRANDPA].push([[1.2 + run * 0.4 * Math.max(0, t - s), 0.7, -3.9], during(t, 0.3, cars + 1.0, 0.4)], ['other', during(t, cars + 1.0, cars + 2.4, 0.4) * 0.8], ['child', after(t, cars + 2.4, 0.4)]);
    if (t > s && t < cars + 2.6) f.laugh(GIRL); f.sway(GIRL, 1 - bye * 0.5); f.sway(GRANDPA, 1);
  },
  /** The crossing: her finger goes from stripe to stripe while they shine; the toes stay before the kerb. */
  zebra(f, step, t) {
    const { at } = step, z = f.sec(at.zebra), again = f.sec(at.again), show = Math.max(during(t, z - 0.5, z + 2.3, 0.4), during(t, again - 0.45, again + 1.3, 0.4)), far = (n) => [-1.2, LOW, -3.1 - 3.6 * clamp01((t - n) / 1.7)], to = t < again - 0.5 ? far(z) : far(again - 0.6);
    f.point(GIRL, LEFT, to, show); f.looks[GIRL].push(['child', 0.7], [to, during(t, z - 0.4, z + 1.9, 0.3)], ['child', during(t, z + 1.9, again - 0.5, 0.3)], [to, during(t, again - 0.4, again + 0.7, 0.25)], ['child', after(t, again + 0.8, 0.4)]);
    f.looks[GRANDPA].push([[-1.2, LOW, -4.2], during(t, 0.6, z + 1.8, 0.4)], ['child', after(t, z + 1.7, 0.4)]); f.nod(GRANDPA, t, again - 0.1); if (t > again) f.laugh(GIRL); f.sway(GIRL, 0.8); f.sway(GRANDPA, 1);
  },
  /** Right, left and right again: body, head and eyes go the whole way round. He does the same a moment later. */
  look(f, step, t) { const side = looking(f.sec, step, t), ahead = during(t, f.sec(step.at.right1) - 0.95, f.sec(step.at.right2) + 1.75, 0.5); f.free = [9, 9]; for (const w of [0, 1]) f.looks[w].push([[f.both[w].group.position.x, f.both[w].eyesHigh - 0.1, -8], ahead]); f.aside(GIRL, side); f.aside(GRANDPA, looking(f.sec, step, t - 0.12), 0.94); f.turns(GIRL, 0.55 * after(t, f.sec(step.at.right2) + 1.35, 0.4)); f.turns(GRANDPA, -0.6 * after(t, f.sec(step.at.right2) + 1.35, 0.4)); f.sway(GIRL, 0.4); },
  /** Hand in hand, stripe by stripe; now and then she looks up to him. At the school gate they turn round. */
  hands(f, step, t) {
    const { at } = step, walk = f.sec(at.walk) - 0.12, end = walk + CROSSING, hold = Math.min(f.sec(at.hold), f.sec(at.hand), walk - 0.4) - 0.25, pace = f.gone[GIRL].much, s0 = Math.max(-9, t - f.world.won(f.i)), high = after(s0, 0.15, 0.75), still = after(t, end + ROUND, 0.6); f.free = [9, 9];
    // From before the first step to the end of the question nobody lets go; after the right card the held hands swing up.
    joined(f, after(t, hold, 0.5), 0.6 * pace * Math.sin(f.clock * 4.4) + 0.35 * still * Math.sin(t * 2.4), high * (2.0 + 0.3 * Math.sin((s0 - 0.9) * 5.2) * after(s0, 0.8, 0.3)));
    const turned = after(t, end + 0.75, 0.95), up = during(t, hold - 0.2, walk + 0.5, 0.35) + during(t, walk + 1.9, walk + 3.5, 0.45) + during(t, walk + 4.4, end + 0.1, 0.4); f.turns(GIRL, 0.85 * up * (1 - turned), 0.3 * up * (1 - turned)); f.turns(GRANDPA, -0.8 * (during(t, hold, walk + 0.7, 0.4) + during(t, walk + 2.1, walk + 3.8, 0.5) + during(t, walk + 4.5, end + 0.2, 0.4)) * (1 - turned), -0.16 * (1 - turned));
    f.both[GIRL].hips.position.x += 0.035 * high; /* she leans a little away, so that her face is free beside the hands */
    const asks = f.sec(step.yours), hi = during(t, end + ROUND - 0.1, asks + 0.3, 0.5); f.wave(GIRL, LEFT, t, hi); f.nod(GRANDPA, t, end + ROUND + 0.2); f.looks[GIRL].push(['child', turned]); f.looks[GRANDPA].push(['child', turned]); f.opens(turned); if (turned > 0.5) f.laugh(GIRL, hi); f.sway(GIRL, turned); f.sway(GRANDPA, turned);
  },
  /** Along the footpath; "not on the road": her finger says no to the road; then she hops from one sun spot to the next. */
  footpath(f, step, t) {
    const { at } = step, no = Math.min(f.sec(at.not), f.sec(at.road)), hop = hopsAt(f.sec, at), end = hop + HOPS.n * HOPS.every, e = during(t, Math.max(no - 0.35, 1.5), hop - 0.35, 0.35), who = f.both[GIRL], fly = during(t, hop - 0.1, end, 0.25); f.free = [0.75, 0.6];
    if (e > 0) palmTo(who, LEFT, who.wide + 0.15, who.torso * 1.05, who.front + 0.2, [0.25 * Math.sin(t * 9), 1, 0.05], [0.1, 0, 1], { much: e, hold: 'one' }); who.head.rotation.y += 0.12 * Math.sin(t * 9 - 0.6) * e; for (const i of [0, 1]) if (fly > 0) palmTo(who, i, (i ? 1 : -1) * (who.wide + 0.2), who.torso * (0.82 + 0.12 * Math.sin((t - hop) * TAU / HOPS.every)), 0.06, [(i ? 1 : -1), 0.3, 0.2], [0, -0.6, 0.6], { much: 0.9 * fly, hold: 'open' });
    f.looks[GIRL].push(['child', during(t, 0, no - 0.2, 0.3) * 0.7], [[0.4, 0.3, -3.9], during(t, no - 0.5, no + 0.35, 0.25)], ['child', during(t, no + 0.3, hop - 0.2, 0.3)], [[-1.2, 0, HOPS.z + 0.5], 0.6 * during(t, hop - 0.2, end - 0.3, 0.3)], ['child', after(t, end - 0.3, 0.3)]); f.looks[GRANDPA].push(['other', 0.7], ['child', during(t, no, hop, 0.4)]); if (t > hop - 0.2) { f.laugh(GIRL); f.laugh(GRANDPA, during(t, hop + 0.4, end + 1.2, 0.3)); } f.nod(GRANDPA, t, no, 0.8); f.sway(GRANDPA, 0.6 * (1 - f.gone[GRANDPA].much)); f.hurrah(GIRL, LEFT, t, during(t, end + 0.15, step.length + 1, 0.4)); f.world.hops = 0;
  },
  /** The scooter has this step for itself (sadak-ride.js). */
  helmet() {},
  /** All three once more, small and quick; then the school gate. */
  safe(f, step, t) {
    const { at } = step, look = f.sec(at.look), go = goes(f.sec, at), end = go + LAST, side = quick(t, look), turned = after(t, end + 0.75, 0.95), pace = f.gone[GIRL].much, still = after(t, end + ROUND, 0.6); f.free = [9, 9]; for (const w of [0, 1]) f.looks[w].push([[f.both[w].group.position.x, f.both[w].eyesHigh - 0.1, -8], during(t, look - 0.5, look + 3.4 * QUICK, 0.35)]); f.aside(GIRL, side); f.aside(GRANDPA, quick(t - 0.05, look), 0.9); joined(f, after(t, go - 0.5, 0.45), 0.6 * pace * Math.sin(f.clock * 4.4) + 0.5 * still * Math.sin(t * 3.1));
    const up = during(t, go + 1.3, go + 3.2, 0.45); f.turns(GIRL, 0.8 * up, 0.28 * up); f.turns(GRANDPA, -0.75 * during(t, go + 1.5, go + 3.4, 0.45), -0.12);
    const hi = after(t, end + ROUND - 0.1, 0.55); f.wave(GIRL, LEFT, t, hi); f.nod(GRANDPA, t, end + ROUND + 0.1); f.looks[GIRL].push(['child', turned]); f.looks[GRANDPA].push(['child', turned]); f.opens(turned); if (turned > 0.5) { f.laugh(GIRL); f.laugh(GRANDPA); } f.hop(GIRL, t, end + ROUND + 0.5, 0.06); f.hop(GIRL, t, end + ROUND + 1.2, 0.05); f.sway(GIRL, turned); f.sway(GRANDPA, turned);
  },
};
/** Which side one looks at, -1 the child's left to 1 its right, on the words of step 7. */
export function looking(sec, step, t) { const { at } = step, [a, b, c] = [at.right1, at.left, at.right2].map((v) => sec(v)), hold = Math.min(b - 0.3, a + 1.25), left = Math.min(c - 0.3, b + 1.35); return after(t, a - 0.3, 0.42) * (1 - after(t, hold, 0.4)) - after(t, b - 0.32, 0.45) * (1 - after(t, left, 0.4)) + after(t, c - 0.32, 0.45) * (1 - after(t, c + 1.1, 0.45)); }
/** The same, small and quick, from second `s`: right, left, right. */
export const quick = (t, s) => { const k = (t - s + 0.12) / QUICK, on = (n) => smooth((k - n) / 0.45) * (1 - smooth((k - n - 0.72) / 0.45)); return on(0) - on(1) + on(2); };

/** After the question the children do only what was right. `s`: seconds since the right card. */
const RIGHT_ONE = {
  stop(f, s) { const e = during(s, 0.3, 3.0, 0.35); f.halt(GIRL, LEFT, e); f.halt(GRANDPA, LEFT, e); for (const w of [0, 1]) f.looks[w].push(['child', e]); f.laugh(GIRL, e); },
  go(f, s) { const e = during(s, 0.08, 1.66, 0.48); /* done before they set off for the crossing */ f.wave(GIRL, LEFT, s, e); f.hop(GIRL, s, 0.3, 0.07); f.hop(GIRL, s, 0.85, 0.06); f.thumb(GRANDPA, LEFT, e); for (const w of [0, 1]) f.looks[w].push(['child', e]); f.laugh(GIRL, e); },
  zebra(f, s) { const e = during(s, 0.3, 3.0, 0.4), to = [-1.2, LOW, -3.1 - 3.6 * clamp01((s - 0.5) / 1.8)]; f.point(GIRL, LEFT, to, e); f.point(GRANDPA, LEFT, [-1.2, LOW, -3.6], 0.9 * e, 0.8); f.looks[GIRL].push([to, during(s, 0.4, 1.6, 0.3)], ['child', after(s, 1.6, 0.3)]); f.laugh(GIRL, e); },
  hands(f, s) { const e = after(s, 0.2, 0.5); for (const w of [0, 1]) f.looks[w].push(['other', during(s, 0.1, 1.1, 0.3)], ['child', after(s, 1.1, 0.3)]); f.laugh(GIRL, e); f.laugh(GRANDPA, e); f.hop(GIRL, s, 0.62, 0.05); },
};

/** What a touch does, by who is touched: first answer, second answer. Each lasts `long` seconds. While they hold hands only the free hand answers: hers waves, his knocks with the stick or lifts it. */
export const ANSWERS = {
  girl: [
    { long: 2.0, play(f, t, e) { f.greet(GIRL, LEFT, t, e); f.looks[GIRL].push(['child', e]); f.laugh(GIRL, e); } },
    { long: 1.9, play(f, t, e) { for (const i of [0, 1]) if (i === LEFT || f.joined < 0.5) f.hurrah(GIRL, i, t, e); f.hop(GIRL, t, 0.32, 0.08); f.hop(GIRL, t, 0.92, 0.06); f.looks[GIRL].push(['child', e]); f.laugh(GIRL, e); } },
  ],
  grandpa: [
    { long: 2.2, play(f, t, e) { const who = f.both[GRANDPA]; f.knocks(t, e); palmTo(who, LEFT, 0.05, who.torso * 0.66, who.front * 1.02, [-1, 0.42, 0.04], [0, 0, -1], { much: e, along: 0.5, hold: 'flat' }); who.head.rotation.x += 0.2 * smooth(e) * (0.5 - 0.5 * Math.cos(t * 3)); f.looks[GRANDPA].push(['child', e]); } },
    { long: 2.2, play(f, t, e) { f.cheer(e); f.thumb(GRANDPA, LEFT, e); f.looks[GRANDPA].push(['child', e]); f.laugh(GRANDPA, e); f.shake(GRANDPA, t, e); } },
  ],
};

/** All that the two do at second `t` of a step, touches included. `touches`: [{ who, nth, l }], l the seconds since the touch. */
export function play(f, step, t) {
  // While she waits she holds on to the straps of her bag; what an act does with a hand is laid over that. His free hand lies on her shoulder.
  const { act } = step, still = 1 - f.gone[GRANDPA].much, near = ['light', 'stop', 'ready', 'go', 'zebra'].includes(act); if (act === 'helmet') return; if (act !== 'hello') { f.strap(LEFT, 1); f.strap(RIGHT, 1); if (near) f.late.push(() => f.shoulder(still)); }
  (ACTS[act] ?? ACTS.hello)(f, step, t); const s0 = t - (f.world.won?.(f.i) ?? Infinity); if (s0 > 0) RIGHT_ONE[act]?.(f, s0);
  for (const { who, nth, l: s } of f.world.touches ?? []) { const a = ANSWERS[who]?.[nth % 2]; if (!a) continue; const e = during(s, 0, a.long, 0.36); if (e > 0) f.late.push(() => a.play(f, s, e)); }
}
export { look };
