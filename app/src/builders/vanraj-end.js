/**
 * What the lion does in the second half of "The Lion and the Mouse" (vanraj.js): the net, the roar, the help, the three ropes, free, friends, be kind.
 * As in vanraj-acts.js everything is a sum of the second of the step. He is puzzled and worried in the net, never hurt and never wild.
 */
import { FACE } from './vanraj-head.js';
import { PAW } from './vanraj-lion-form.js';
import { EYE, JOY, LION, SLEEPS, WARM, blink, breathAt, gaze, go, talk } from './vanraj-acts.js';
import { LIE, SIT, STAND, STRETCH } from './vanraj-poses.js';
import { ROCK, land } from './vanraj-place.js';
import { MAT } from './vanraj-run.js';
import { TAU, after, blend, clamp01, during, mix, smooth, track, way } from './vanraj-stuff.js';

const F = PAW.under * PAW.fore, H = PAW.under * PAW.hind, face = (...parts) => Object.assign({}, FACE, ...parts), copy = (p) => ({ ...p, turn: [...p.turn] });
/** Where he lies in the net, where he stands when he is out of it, where he thanks, where he rests in the evening. */
export const NETTED = [0.4, -2.52, -0.5], OUTSIDE = [0.26, -2.26, -0.82], THANKS = [0.5, -2.65, -0.62], EVENING = [0.52, -2.6, 0.5];
/** Under the net: low, his head a little drawn in. */
export const CAUGHT_POSE = { ...LIE, chest: [0, 0.45, 0.2], head: [0, 1.0, 0.54], turn: [0.02, 0, 0], fl: [0.27, F, 0.92, 0.05, 0, 0], fr: [-0.25, F, 0.88, -0.05, 0, 0] };
/** How he lies while the net comes down: what vanraj-net.js reckons with. */
export const LIES = { at: NETTED.slice(0, 2), yaw: NETTED[2], pose: CAUGHT_POSE };
/** The second at which the net begins to fall; it is on him on the word. */
export const falling = (T) => T.net - 0.42;
/** He begins to come out. */
export const leaving = (T) => T.out - 0.25;
const PUZZLED = { ...FACE, browIn: 0.35, browOut: 0.95, corner: 0.05, open: 1.12, small: 0.35 }, WORRIED = { ...FACE, browIn: 0.95, browOut: -0.1, corner: -0.28, open: 1.1, small: 0.5 }, HOPES = { ...FACE, browIn: 0.85, browOut: 0.35, corner: 0.3, cheek: 0.2, open: 1.12, small: 0.45 };

/** How hard he pulls at the net: twice from "caught" on. */
export const pulls = (t, T) => { const gap = Math.max(0.8, Math.min(1.15, (T.cannot - T.caught) * 0.8)); let k = 0; for (const a of [T.caught - 0.15, T.caught - 0.15 + gap]) k = Math.max(k, during(t, a, a + 0.75, 0.22)); return k; };
/** The two roars: [breath in, roar]. The first ends before the second begins. */
export const roars = (t, T) => { const gap = T.roar2 - T.roar1; let breath = 0, roar = 0; for (const [r, long] of [[T.roar1, Math.min(1.15, gap - 0.32)], [T.roar2, 1.75]]) { breath = Math.max(breath, during(t, r - 0.55, r + 0.02, 0.2)); roar = Math.max(roar, during(t, r - 0.09, r + long, 0.22) * (long > 1.4 ? 1 : 0.8)); } return [breath, roar]; };
/** Where the mouse stands before the lion's nose, and how he runs there from his door: out of the grass at the tree, onto the rock and along its edge, past the big paws. [second, place] */
export const NOSE = [-0.46, ROCK.top, -1.5];
export const race = (T) => { const a = T.ran - 0.05, b = Math.max(T.there - 0.05, a + 1.1), list = [MAT, [2.02, land(2, -2.6) + 0.01, -2.62], [1.86, ROCK.top - 0.05, -2.2], [1.5, ROCK.top, -1.86], [1.0, ROCK.top, -1.52], [0.5, ROCK.top, -1.33], [0.02, ROCK.top, -1.31], NOSE], far = [0]; for (let i = 1; i < list.length; i += 1) far.push(far[i - 1] + Math.hypot(...list[i].map((v, n) => v - list[i - 1][n]))); return list.map((p, i) => [mix(a, b, far[i] / far.at(-1)), ...p]); };
/** The way he goes in the evening: [x, z, which way], by the second since he begins to rise. */
export const evening = (T) => { const a = T.day + 1.15, end = T.length; return { rise: a, at: (t) => track(t, [[a + 0.35, THANKS], [a + 1.15, [0.26, -2.6, -0.5]], [a + 1.95, [-0.04, -2.55, 0.42]], [a + 2.75, [-0.06, -2.52, 0.9]], [Math.max(a + 4.2, end + 0.3), [0.86, -2.5, 1.0]]]) }; };
/** Going: each paw stays where it stands until it is lifted. `at(t)`: his way; `long`: seconds of a full round of four paws. */
function going(at, t, long = 1.2) {
  const p = copy(STAND), duty = 0.66, [X, Z, yaw] = at(t), c = Math.cos(yaw), n = Math.sin(yaw), foot = (name, k, o) => { const [x, z, a] = at((k - o + duty / 2) * long), [fx, , fz] = STAND[name], ca = Math.cos(a), sa = Math.sin(a); return [x + fx * ca + fz * sa, z - fx * sa + fz * ca, a]; }; let sink = 0;
  for (const [name, o] of [['hl', 0], ['fl', 0.27], ['hr', 0.5], ['fr', 0.77]]) { const q = t / long + o, k = Math.floor(q), f = q - k, now = foot(name, k, o), next = foot(name, k + 1, o), s = clamp01((f - duty) / (1 - duty)), e = smooth(s), wx = mix(now[0], next[0], e) - X, wz = mix(now[1], next[1], e) - Z, far = Math.min(1, Math.hypot(next[0] - now[0], next[1] - now[1]) / 0.2), up = 0.11 * far * Math.sin(Math.PI * s); p[name] = [wx * c - wz * n, (name[0] === 'f' ? F : H) + up, wx * n + wz * c, mix(now[2], next[2], e) - yaw, ...(name[0] === 'f' ? [0.5 * far * Math.sin(Math.PI * s), 0] : [])]; if (name === 'fl') sink = Math.sin((f - 0.1) * TAU) * far; }
  p.chest = [0.02 * sink, STAND.chest[1] + 0.012 * Math.sin((t / long) * TAU * 2), STAND.chest[2]]; p.hip = [-0.02 * sink, STAND.hip[1] + 0.012 * Math.sin((t / long) * TAU * 2 + 2), STAND.hip[2]]; p.head = [0.02 * sink, STAND.head[1] + 0.02 * Math.sin((t / long) * TAU * 2 + 1), STAND.head[2]]; p.wag = 0.12; return p;
}
/** The lion's nose touches the mouse's. */
const BOW = { ...LIE, chest: [0, 0.4, 0.26], head: [0, 0.52, 0.8], turn: [0.16, 0, 0], fl: [0.36, F, 0.86, 0.15, 0, 0], fr: [-0.36, F, 0.82, -0.15, 0, 0] };

Object.assign(LION, {
  net(t, T, clock) {
    const hit = T.net, b = falling(T), s = { at: NETTED.slice(0, 2), yaw: NETTED[2] }, down = after(t, hit - 0.12, 0.14), up = after(t, b - 0.55, 0.3) * (1 - after(t, hit - 0.05, 0.15)), pull = pulls(t, T), end = after(t, T.cannot, 0.8), thud = t > hit ? Math.exp(-(t - hit) * 5) * Math.sin((t - hit) * 19) : 0, p = blend(copy(LIE), copy(CAUGHT_POSE), down); p.breath = breathAt(clock) + 0.9 * pull;
    // Before: a quiet day, he looks about and smiles. A rustle: his ears turn, he looks up. It is on him, and he does not know what it is.
    p.head = [p.head[0], p.head[1] - 0.09 * during(t, hit - 0.1, hit + 0.45, 0.14) - 0.03 * thud + 0.12 * pull - 0.05 * end, p.head[2] + 0.1 * pull]; p.chest = [p.chest[0], p.chest[1] + 0.12 * pull - 0.02 * thud - 0.02 * end, p.chest[2] + 0.05 * pull]; p.hip = [p.hip[0], p.hip[1] + 0.05 * pull, p.hip[2]]; p.fr = [...p.fr]; const look = during(t, hit + 0.55, T.caught - 0.05, 0.25); p.fr[1] += 0.13 * look * (0.6 + 0.4 * Math.sin(t * 7)); p.fr[4] = -0.2 * look; s.pose = p;
    p.face = blend(blend(face(WARM), face({ browIn: 0.7, browOut: 0.95, open: 1.3, small: 0.7, corner: -0.05, jaw: 0.2 }), Math.max(up, during(t, hit - 0.1, hit + 0.6, 0.12))), face(PUZZLED), after(t, hit + 0.45, 0.4)); p.face = blend(p.face, face({ browIn: 0.3, browOut: 0.6, puff: 0.7, corner: -0.05, open: 0, arc: 0.4, cheek: 0.5, snarl: 0.4 }), pull > 0.35 ? 1 : 0); if (pull > 0 && pull <= 0.35) p.face.puff = 0.9 * pull; p.face = blend(p.face, face(WORRIED), end); p.face.turn = [0.4 * up, 0.5 * up * Math.sin(t * 9)]; p.face.flat = 0.45 * down * (1 - 0.4 * end);
    const paw = [NETTED[0] - 0.55, ROCK.top + 0.1, -1.8], sky = [0.0, 3.0, 0.4], walk = [-1.6 + 0.5 * Math.sin(t * 0.8), 1.5, 0.4]; gaze(s, blend(blend(blend(blend(EYE, walk, during(t, 0.2, b - 0.7, 0.4) * 0.8), sky, up), paw, look), EYE, end), 1, 0.5); p.turn[1] += 0.26 * pull * Math.sin((t - T.caught) * 11); p.turn[2] += 0.13 * during(t, hit + 0.6, T.caught - 0.1, 0.3) + 0.12 * pull * Math.sin((t - T.caught) * 11 + 1) + 0.06 * end; /* no, it does not work */ p.turn[1] += 0.13 * Math.sin((t - T.cannot) * 7) * during(t, T.cannot, T.cannot + 1.1, 0.25); p.wag = 0.05; if (pull < 0.05) p.face.open *= 1 - blink(clock, 0.8); return s;
  },
  roar(t, T, clock) {
    const [breath, roar] = roars(t, T), s = { at: NETTED.slice(0, 2), yaw: NETTED[2], pose: copy(CAUGHT_POSE) }, p = s.pose, hark = after(t, T.roar2 + 1.95, 0.6), shake = roar * Math.sin(t * 47); p.breath = breathAt(clock) + 2.4 * breath - 1.4 * roar; p.head = [0, p.head[1] + 0.06 * breath + 0.13 * roar, p.head[2] - 0.1 * breath + 0.02 * roar]; p.chest = [0, p.chest[1] + 0.05 * breath + 0.04 * roar, p.chest[2]]; p.blow = 0.25 * breath - 0.75 * roar; p.wag = 0.05 + 0.1 * roar;
    // A call for help: brows up in the middle, eyes shut, the mouth wide and round.
    p.face = blend(blend(face(WORRIED), face(HOPES), hark), face({ open: 0, arc: -0.7, browIn: 1, browOut: -0.15, jaw: 1.15, corner: -0.45, cheek: 0.15, snarl: 0.25, tongue: 0.3, pad: 0.35 }), roar); if (roar > 0.02) p.face.open = roar > 0.4 ? 0 : 1; p.face.puff = 0.5 * breath * (1 - roar); p.face.flat = 0.75 * roar; p.face.turn = [0.5 * hark, 0.35 * hark * Math.sin(t * 3)]; const door = [1.9, 0.8, -3.0];
    gaze(s, blend(blend(EYE, [-2.6, 1.9, -0.6], during(t, T.roar1 - 0.6, T.roar2 + 1.95, 0.45)), door, hark * (1 - after(t, T.roar2 + 3.4, 0.6))), 1, 0.55); p.turn[0] -= 0.06 * breath + 0.3 * roar; p.turn[1] += 0.012 * shake + 0.1 * roar * Math.sin(t * 3.1); p.turn[2] += 0.02 * shake; if (roar < 0.05) p.face.open *= 1 - blink(clock, 1.7); return s;
  },
  help(t, T, clock) {
    const s = { at: NETTED.slice(0, 2), yaw: NETTED[2], pose: copy(CAUGHT_POSE) }, p = s.pose, sees = after(t, mix(T.ran, T.there, 0.45), 0.35), near = after(t, T.there - 0.1, 0.7), end = after(t, T.end + 0.35, 0.6); p.breath = breathAt(clock); p.face = blend(face(WORRIED), face(HOPES), sees); p.face = blend(p.face, face(WARM, { browIn: 0.8 }), after(t, T.help + 0.3, 0.6)); p.face.turn = [0.4 * sees, 0]; p.face.flat = 0.3 * (1 - sees);
    p.head = [0, p.head[1] - 0.26 * near + 0.08 * end, p.head[2] + 0.12 * near]; p.chest = [0, p.chest[1] - 0.05 * near, p.chest[2] + 0.03 * near]; gaze(s, blend(blend(EYE, ((q) => [q[0], q[1] + 0.25, q[2]])(way(t, race(T))), sees), EYE, end), 1, 0.55); p.turn[2] += 0.07 * near - 0.05 * end; p.face.open *= 1 - blink(clock, 1.1); return s;
  },
  snip(t, T, clock, cuts = [T.snip1, T.snip2, T.snip3]) {
    // He holds quite still, one hopeful eye on the mouse; at each rope that springs he starts a little and is glad.
    const s = { at: NETTED.slice(0, 2), yaw: NETTED[2], pose: copy(CAUGHT_POSE) }, p = s.pose, hole = after(t, T.hole - 0.1, 0.5), end = after(t, T.end + 0.3, 0.6); let glad = 0, start = 0; for (const c of cuts) { glad = Math.max(glad, during(t, c + 0.05, c + 0.55, 0.12)); start += t > c ? Math.exp(-(t - c) * 7) * Math.sin((t - c) * 26) : 0; } p.breath = breathAt(clock); p.head = [0.02, p.head[1] - 0.2 + 0.022 * start + 0.09 * hole, p.head[2] + 0.1]; p.chest = [0, p.chest[1] - 0.04 + 0.05 * hole, p.chest[2] + 0.02]; p.face = blend(blend(face(HOPES), face(WARM, { browIn: 0.95, browOut: 0.85, open: 1.2 }), Math.max(glad, 0.4)), face(WARM), hole);
    gaze(s, blend([-0.5, ROCK.top + 0.32, -1.7], EYE, Math.max(end, 0.9 * during(t, T.teeth - 0.4, T.teeth + 0.5, 0.25))), 1, 0.5); p.turn[2] += 0.1 - 0.1 * end; p.face.turn = [0.5, 0.25 * start]; p.face.open *= 1 - blink(clock, 2.4); return s;
  },
  free(t, T, clock) {
    const b = leaving(T), k = clamp01((t - b) / 1.25), shake = during(t, T.free - 0.12, T.free + 1.35, 0.25), S = Math.max(T.free + 1.55, b + 2), stretch = during(t, S, S + 1.7, 0.5), joy = Math.max(shake, 0), s = (([x, z, yaw]) => ({ at: [x, z], yaw }))(blend(NETTED, OUTSIDE, smooth(k)));
    let p = go(copy(CAUGHT_POSE), copy(SIT), k, 0.12); if (stretch > 0) { p = go(p, copy(STRETCH), stretch, 0.05); } p.breath = breathAt(clock) + 0.6 * shake; s.pose = p; const push = during(t, b, b + 0.9, 0.3); p.head = [p.head[0], p.head[1] - 0.1 * push, p.head[2] + 0.1 * push];
    // Out of it, and up he sits; he shakes himself so that the mane flies; and he laughs at us.
    p.face = blend(face(WARM, { browIn: 0.8 }), face(JOY, { corner: 1.1, jaw: 0.35 }), joy); p.face.open = joy > 0.4 ? 0 : 1; if (stretch > 0) { p.face = blend(p.face, face(JOY, { jaw: 0.55, tongue: 0.5, corner: 0.6 }), stretch); p.face.open = stretch > 0.4 ? 0 : 1; } p.face.jaw = Math.max(p.face.jaw, 0.3 * talk(t, T.free, T.free + 0.6)); gaze(s, blend([-0.7, ROCK.top + 0.3, -1.4], EYE, after(t, b + 0.6, 0.5)), 1, 0.5); const w = Math.sin((t - T.free) * 17) * shake; p.turn[1] += 0.42 * w; p.turn[2] += 0.2 * Math.sin((t - T.free) * 17 + 1.1) * shake; p.chest = [p.chest[0] + 0.03 * w, p.chest[1], p.chest[2]]; p.blow = 0.12 * w; p.wag = 0.1; if (stretch > 0) p.turn[0] -= 0.2 * stretch; if (joy < 0.05 && stretch < 0.05) p.face.open *= 1 - blink(clock, 0.4); return s;
  },
  friends(t, T, clock) {
    const E = evening(T), up = clamp01((t - E.rise) / 1.0), bow = 1 - after(t, E.rise - 0.35, 0.7), s = { at: THANKS.slice(0, 2), yaw: THANKS[2] }; if (up > 0) { const [x, z, yaw] = E.at(t); s.at = [x, z]; s.yaw = yaw; } let p = blend(copy(LIE), copy(BOW), bow * after(t, -0.4, 0.8)); if (up > 0) p = go(p, going(E.at, t), up, 0.08); p.breath = breathAt(clock); s.pose = p;
    const says = talk(t, T.thank, T.day - 0.35, 0.9), hug = during(t, T.thank + 0.15, E.rise - 0.55, 0.3); p.face = blend(face(WARM), face(JOY, { corner: 1 }), Math.max(hug, 0)); p.face.open = hug > 0.4 ? 0 : 1; p.face.jaw = 0.4 * says; p.turn[2] += 0.1 * hug * Math.sin(t * 2.6) + 0.12 * hug; const happy = during(t, T.friends + 0.3, T.friends + 1.5, 0.25); if (up > 0.6) { p.face = blend(p.face, face(JOY), happy > 0.4 ? 1 : 0); }
    gaze(s, blend([-0.4, ROCK.top + 0.3, -1.45], EYE, after(t, E.rise - 0.5, 0.6)), 1, 0.52); if (bow > 0) p.turn[0] = mix(p.turn[0], 0.12, bow); p.turn[2] += 0.04 * Math.sin(t * 2.2) * up; if (p.face.open > 0.9) p.face.open *= 1 - blink(clock, 1.9); return s;
  },
  kind(t, T, clock) {
    const s = { at: EVENING.slice(0, 2), yaw: EVENING[2], pose: copy(LIE) }, p = s.pose, small = during(t, T.small - 0.1, T.small + 1.9, 0.4), nod = during(t, T.kind - 0.1, T.kind + 0.9, 0.35), wasted = after(t, T.wasted, 0.8); p.breath = mix(breathAt(clock), 1.3 * breathAt(clock, SLEEPS), wasted); p.head = [0, p.head[1] - 0.07 * nod + 0.03 * small - 0.05 * wasted, p.head[2] + 0.03 * nod]; p.face = blend(face(WARM), face(JOY), during(t, T.kind + 0.25, T.kind + 0.95, 0.14) > 0.5 ? 1 : 0); p.face.browIn = mix(p.face.browIn, 0.9, small); p.face.browOut = mix(p.face.browOut, 0.8, small); gaze(s, EYE, 1, 0.5); p.turn[0] += 0.12 * nod - 0.05 * small; p.turn[2] += 0.07 * Math.sin(t * 0.8) * (1 - small); p.face.look = blend(p.face.look, [-0.05, 1], small); p.wag = 0.05; if (p.face.open > 0.9) p.face.open *= 1 - blink(clock, 0.2); return s;
  },
});
/** Before the net has been reckoned: how he moves out of it, `s` seconds after he begins. The times are those of a class that hears English; the way is the same. */
export const leavesNet = (s) => { const T = { out: 0.25, free: 1.9 }; return LION.free(s, T, 0); };
