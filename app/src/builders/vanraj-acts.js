/**
 * What the lion does in each step of "The Lion and the Mouse" (vanraj.js). Everything is a sum of the second of the step; the
 * seconds of the spoken words come with the plan (tools/build/lion-times.json) in the language the class hears.
 *
 * An act the line names is seen with its doer: he winds up (0.3 s), it happens on the word, it has an effect, then somebody answers to it.
 */
import { FACE } from './vanraj-head.js';
import { PAW } from './vanraj-lion-form.js';
import { ROCK } from './vanraj-place.js';
import { LIE, SIT, SLEEP, STRETCH } from './vanraj-poses.js';
import { TAU, after, blend, clamp, clamp01, during, mix, ramp, smooth, some, track } from './vanraj-stuff.js';

/** Where the child's eyes are. */
export const EYE = [0, 1.26, 0.22];
/** Where he lies in the steps: [x, z, which way he looks]. */
export const AT = { hello: [0.38, -2.5, -0.84], sleep: [0.15, -2.45, -0.95], mouse: [0.36, -2.5, -0.42], sit: [0.42, -2.56, -0.98] };
/** The place on the rock where the mouse is caught. */
export const CAUGHT = [-0.42, ROCK.top, -1.72];
const F = PAW.under * PAW.fore, shut = { open: 0, arc: -1 };
export const JOY = { open: 0, arc: 1, cheek: 1, corner: 1, browIn: 0.6, browOut: 0.55 }, WARM = { ...FACE, corner: 1, cheek: 0.6, browIn: 0.62, browOut: 0.42, small: -0.3, open: 1 }, /* cross, and funny to look at: brows down, nose wrinkled, mouth pressed shut */ CROSS = { ...FACE, cross: 0.55, browIn: -0.95, browOut: 0.7, corner: 0.0, pad: 0.2, snarl: 1, small: 0.25, open: 1.1, cheek: 0.1 }, /* still a little sulky */ SULKY = { ...FACE, cross: 0.28, browIn: -0.5, browOut: 0.35, corner: -0.1, snarl: 0.25, puff: 0.25, open: 1.05 };

/** From one pose into another: the paws go one after the other, and each is lifted on its way. */
export function go(a, b, k, lift = 0.1) {
  const out = blend(a, b, smooth(k)); for (const [n, name] of ['hr', 'fr', 'hl', 'fl'].entries()) { const q = smooth(clamp01(k * 1.55 - n * 0.18)), far = Math.min(1, Math.hypot(a[name][0] - b[name][0], a[name][2] - b[name][2]) / 0.3); out[name] = blend(a[name], b[name], q); out[name][1] += lift * far * Math.sin(Math.PI * q); } return out;
}
/** He turns his head to a place in the room (at most half a right angle, the eyes do the rest). `s`: his state; `k`: how much. */
export function gaze(s, to, k = 1, most = 0.58) {
  const { at: [x, z], yaw, pose } = s, [hx, hy, hz] = pose.head, c = Math.cos(yaw), n = Math.sin(yaw), wx = x + hx * c + hz * n, wz = z - hx * n + hz * c, dx = to[0] - wx, dy = to[1] - (ROCK.top + hy + 0.05), dz = to[2] - wz, lx = dx * c - dz * n, lz = dx * n + dz * c, a = Math.atan2(lx, lz), e = Math.atan2(dy, Math.hypot(lx, lz)), t = clamp(a, -most, most), up = clamp(e, -0.6, 0.45);
  pose.turn = [mix(pose.turn[0], -up * 0.8, k), mix(pose.turn[1], t, k), pose.turn[2]]; pose.face = { ...pose.face, look: [mix(pose.face.look?.[0] ?? 0, clamp((a - t) / 0.46, -1, 1), k), mix(pose.face.look?.[1] ?? 0, clamp((e - up * 0.8) / 0.4, -1, 1), k)] }; return s;
}
/** A blink now and then; never when the eyes are already shut. */
export const blink = (clock, own = 0) => { const q = (clock + own) % 3.7, d = (clock + own) % 11.3; return Math.max(1 - Math.abs(q - 0.11) / 0.11, 1 - Math.abs(d - 0.42) / 0.11, 0); };
/** The mouth of someone who speaks from `a` to `b`. */
export const talk = (t, a, b, fast = 1) => during(t, a - 0.05, b + 0.08, 0.12) * (0.25 + 0.75 * Math.abs(Math.sin(t * 8.3 * fast)) * (0.6 + 0.4 * Math.sin(t * 3.1 * fast + 1)));
/** Breathing: slow, and deep in sleep. */
export const SLEEPS = 3.4;
export const breathAt = (clock, long = 3.0) => Math.sin((clock / long) * TAU);
const face = (...parts) => Object.assign({}, FACE, ...parts), copy = (p) => ({ ...p, turn: [...p.turn] });

/** When he blows the air out of his full cheeks: once on "angry", and once more where the language leaves him time. */
export const huffs = (T) => { const one = T.angry + 0.62, two = one + 1.6; return two < T.caught - 1.25 ? [one, two] : [one]; };
/** How full his cheeks are, and how hard he huffs. */
const cheeks = (t, T) => { let full = 0, huff = 0; for (const h of huffs(T)) { full = Math.max(full, after(t, h - 0.92, 0.35) * (1 - after(t, h - 0.02, 0.12))); huff = Math.max(huff, during(t, h - 0.02, h + 0.5, 0.12)); } return [full, huff]; };
/** How high the paw with the mouse is: 0 on the rock, 1 before his face. */
export const raised = (act, t, T) => (act === 'angry' ? after(t, T.caught + 0.5, 0.8) : act === 'please' ? 1 : act === 'laugh' ? 1 - after(t, T.go - 0.5, 0.55) : 0);
/** The laugh: loud on the word "laughed", then softer and softer into the question. [loud, soft, the shake of it from 0 to 1] */
export const laughs = (t, T) => { const a = T.laughed - 0.12, b = Math.max(T.how - 0.05, a + 1.0), c = T.but - 0.1, loud = during(t, a, b + 0.25, 0.22), soft = during(t, a, c, 0.3) * (1 - 0.35 * after(t, b, c - b)); return [loud, soft, (0.5 + 0.5 * Math.sin((t - a) * mix(13.5, 15.5, loud) - 1.2)) * Math.max(loud, 0.5 * soft)]; };

export const LION = {
  hello(t, T, clock) {
    // He is friendly from the first picture: open eyes, a nod, and only then for a moment the happy arcs.
    const h = T.hello, nod = during(t, h - 0.25, h + 1.0, 0.4), wink = during(t, h + 0.3, h + 0.95, 0.11), proud = during(t, T.lion - 0.15, T.lion + 1.5, 0.35), up = during(t, T.story - 0.1, T.lion - 0.1, 0.4), shake = during(t, T.lion - 0.05, T.lion + 0.75, 0.2), s = { at: AT.hello.slice(0, 2), yaw: AT.hello[2], pose: copy(LIE) }, p = s.pose;
    p.chest = [0, LIE.chest[1] - 0.05 * nod + 0.03 * proud, LIE.chest[2] + 0.03 * nod]; p.head = [0, LIE.head[1] - 0.13 * nod + 0.06 * proud, LIE.head[2] + 0.08 * nod]; p.fl = [0.27, F, 0.92, 0.05, 0, 0]; p.fr = [-0.27, F, 0.86, -0.05, 0, 0]; p.face = blend(face(WARM), face(JOY), wink); p.breath = breathAt(clock); p.wag = 0.05 + 0.03 * proud;
    gaze(s, EYE, 1); p.turn[0] += 0.2 * nod - 0.06 * proud; p.turn[1] += 0.2 * shake * Math.sin((t - T.lion) * 19); p.turn[2] += 0.1 * shake * Math.sin((t - T.lion) * 19 + 1); p.face.look = [p.face.look[0], p.face.look[1] + 0.3 * nod]; /* he looks up to the one in his mane */ p.face.look = blend(p.face.look, [0.1, 1], up); p.face.browIn = mix(p.face.browIn, 0.9, up); p.face.browOut = mix(p.face.browOut, 0.8, up); return s;
  },
  sleep(t, T, clock) {
    // He never turns away: he gets up behind and stretches his forelegs like a cat, yawns, kneads the warm rock, sinks down; his chin comes on his paws on the word.
    const falls = T.sleep - 0.45, up = clamp01((t - 0.1) / 0.95), down = clamp01((t - falls) / 0.75), paw = clamp01((t - falls - 0.5) / 0.75), s = { at: AT.sleep.slice(0, 2), yaw: AT.sleep[2] }, ends = Math.min(2.3, falls - 0.35), yawn = during(t, 0.45, ends, 0.4), kneads = during(t, Math.min(1.35, falls - 1.05), falls + 0.1, 0.3), lies = { ...copy(SLEEP), fl: [0.34, F, 1.02, -0.2, 0, 0], curl: 0 };
    let p = up < 1 ? go(copy(LIE), copy(STRETCH), up, 0.06) : copy(STRETCH); for (const n of ['fl', 'fr']) p[n] = [...p[n]]; { const a = (t - falls) * 7.2, l = Math.max(0, Math.sin(a)) * kneads, r = Math.max(0, -Math.sin(a)) * kneads; p.fl[1] += 0.085 * l; p.fl[4] = 0.35 * l; p.fr[1] += 0.085 * r; p.fr[4] = 0.35 * r; p.chest = [p.chest[0] + 0.03 * (r - l), p.chest[1] + 0.015 * Math.max(l, r), p.chest[2]]; p.hip = [p.hip[0] + 0.035 * Math.sin(a) * kneads, p.hip[1], p.hip[2]]; }
    /* the yawn begins low and rises with his chin */ p.head = [p.head[0], p.head[1] + 0.2 * yawn, p.head[2] - 0.05 * yawn]; p.turn = [p.turn[0] - 0.36 * yawn, p.turn[1] + 0.34 * after(t, 0.1, 0.7), 0.06 * Math.sin(t * 2.4) * yawn];
    if (down > 0) p = go(p, lies, down ** 1.4, 0.06); if (paw > 0) { p = blend(p, copy(SLEEP), smooth(paw)); p.fl[1] += 0.1 * Math.sin(Math.PI * smooth(paw)); }
    // He drops the last bit, and the weight goes through him once.
    const thud = t > falls + 0.72 ? Math.exp(-(t - falls - 0.72) * 5) * Math.sin((t - falls - 0.72) * 20) : 0; p.chest[1] += 0.022 * thud; p.head[1] += 0.035 * thud; p.hip[1] -= 0.015 * thud;
    const deep = after(t, falls + 0.6, 0.8), shuts = after(t, falls - 0.1, 0.35); p.breath = mix(breathAt(clock) + 1.4 * yawn, 1.7 * breathAt(clock, SLEEPS), deep); p.head[1] += 0.012 * deep * breathAt(clock, SLEEPS); p.wag = 0.05 * (1 - deep) + 0.012 * deep;
    p.face = blend(blend(face(WARM), face(JOY, { arc: -0.7, jaw: 1, browIn: 0.75, browOut: 0.3, corner: 0.05, cheek: 0.55, snarl: 0.5, tongue: 0.5, flat: 0.45 }), yawn), face(shut, { corner: 0.45, browIn: 0.2, flat: 0.4 }), shuts); /* the eyes go shut quickly, never half */ p.face.open = 1 - Math.max(during(t, 0.6, ends - 0.1, 0.14), after(t, falls + 0.05, 0.3)); s.pose = p; return s;
  },
  play(t, T, clock) { const s = { at: AT.sleep.slice(0, 2), yaw: AT.sleep[2], pose: copy(SLEEP) }, p = s.pose, b = breathAt(clock, SLEEPS); p.breath = 1.7 * b; p.head = [SLEEP.head[0], SLEEP.head[1] + 0.012 * b, SLEEP.head[2]]; p.face = face(shut, { corner: 0.45, browIn: 0.2, flat: 0.4 }); return s; },
  angry(t, T, clock) {
    const w = T.woke, hit = T.caught, up = clamp01((t - w - 0.45) / 0.8), lift = clamp01((t - Math.max(w + 1.3, hit - 1.0)) / 0.5), fall = clamp01((t - hit + 0.2) / 0.2), s = (([x, z, yaw]) => ({ at: [x, z], yaw }))(blend(blend(AT.sleep, AT.sit, smooth(up)), AT.mouse, clamp01((t - hit + 0.45) / 0.45) ** 1.4)), sits = { ...copy(SIT), breath: 0 };
    let p = go(copy(SLEEP), sits, up, 0.12); if (lift > 0) p = blend(p, { ...copy(SIT), chest: [0.03, 0.86, 0.02], head: [0.05, 1.5, 0.3], fr: [-0.46, 0.76, 0.66, 0, -0.75, -0.1] }, smooth(lift)); if (fall > 0) { /* the paw is there on the word; the heavy body sinks after it */ const strikes = blend(p, copy(HOLD), fall ** 1.6); p = blend(p, copy(HOLD), smooth((t - hit + 0.2) / 0.62)); p.fr = strikes.fr; p.curlR = strikes.curlR; } const high = raised('angry', t, T); if (high > 0) p = blend(p, copy(PALM), high);
    const wild = after(t, T.angry - 0.3, 0.25), start = during(t, w + 0.3, T.angry - 0.1, 0.2), [full, huff] = cheeks(t, T), after2 = after(t, hit + 0.4, 0.6), thud = t > hit ? Math.exp(-(t - hit) * 6) * Math.sin((t - hit) * 24) : 0; p.head[1] += 0.03 * thud; p.chest[1] += 0.02 * thud;
    // One ear, one eye, the other eye; then he is up, cross and blown up like a cat: full cheeks, wrinkled nose, the mane on end, and "hff!"
    const one = after(t, w - 0.28, 0.16), other = after(t, w + 0.22, 0.14); p.face = blend(blend(face({ browIn: 0.5, browOut: 0.7, open: 1.2, small: 0.6, corner: -0.1 }), face(CROSS, { puff: Math.max(full * 1.35, 0.35 * (1 - huff)), jaw: 0.24 * huff, corner: mix(0.1, -0.25, Math.max(huff, 0.6 * (1 - full))) }), wild), face(SULKY), after2); p.face.open = [p.face.open * other, p.face.open * one]; p.face.arc = one > 0.99 ? 0 : [-1 * (1 - other), -1 * (1 - one)]; p.face.turn = [0.5 * start, 0.9 * during(t, w - 0.55, w + 0.1, 0.1) * Math.sin(t * 34)]; p.face.flat = 0.5 * wild * (1 - after2); p.blow = -0.55 * after(t, T.angry - 0.25, 0.3) * (1 - after(t, hit + 0.2, 0.6)) * (1 - 0.8 * huff) + 0.2 * huff; p.breath = 1.6 * full * (1 - after2) - 0.8 * huff; p.wag = 0.05 + 0.12 * wild * (1 - after2);
    p.head[1] += 0.045 * full - 0.05 * huff; p.head[2] += 0.07 * huff; p.turn[2] += 0.025 * full * Math.sin(t * 38); s.pose = p; const mouse = [CAUGHT[0] - 0.1 * high, CAUGHT[1] + 0.15 + 0.35 * high, CAUGHT[2] - 0.1 * high], look = after(t, w - 0.1, 0.3), kid = during(t, T.angry - 0.3, Math.max(T.angry + 1.15, Math.min(hit - 1.2, T.angry + 2.6)), 0.25) * (1 - lift); gaze(s, blend(mouse, EYE, kid), smooth(up) * look, mix(0.58, 0.3, after(t, hit - 0.3, 0.4)));
    /* cross, but with his chin off his chest */ { const chin = (1 - after2) * smooth(up * 1.4); p.turn[0] -= 0.22 * chin; p.face.look = [p.face.look[0], p.face.look[1] - 0.22 * chin]; p.head[1] += 0.05 * chin; p.head[2] += 0.07 * chin; } if (up < 1) p.face.look = blend(p.face.look, [0.2, -0.7], (1 - smooth(up)) * look); p.turn[2] = mix(p.turn[2], 0.08 * after2, smooth(up)); return s;
  },
  please(t, T, clock) {
    const s = { at: AT.mouse.slice(0, 2), yaw: AT.mouse[2], pose: copy(PALM) }, p = s.pose, soft = after(t, T.please + 0.35, 1.1), more = after(t, T.one, 0.9), end = after(t, T.end + 0.2, 0.7); p.fr = [...p.fr]; p.breath = breathAt(clock); p.face = blend(blend(face(SULKY), face({ browIn: 0.6, browOut: 0.3, corner: 0.1, open: 1.1 }), soft), face({ browIn: 0.35, browOut: 0.85, corner: 0.6, cheek: 0.35, open: 1.08 }), more); p.face.turn = [-0.3 * soft, 0.2]; p.head = [p.head[0], p.head[1] - 0.05 * soft, p.head[2] + 0.02 * soft]; p.fr[1] += 0.03 * soft + 0.008 * breathAt(clock);
    gaze(s, blend([CAUGHT[0] - 0.1, CAUGHT[1] + 0.5, CAUGHT[2] - 0.1], EYE, end), 1, 0.3); p.turn[2] += 0.08 + 0.1 * soft - 0.24 * more * (1 - end); p.face.open *= 1 - blink(clock, 1.3); return s;
  },
  laugh(t, T, clock) {
    const [loud, soft, ha] = laughs(t, T), fun = Math.max(loud, smooth(soft * 3)), low = 1 - raised('laugh', t, T), turns = after(t, T.go + 0.75, 0.5), rest = after(t, T.go + 1.7, 0.9), asks = during(t, T.how - 0.1, T.howEnd + 0.3, 0.3), s = { at: AT.mouse.slice(0, 2), yaw: AT.mouse[2] };
    let p = blend(copy(PALM), copy(LOW), low); p.fr = [...p.fr]; if (turns > 0) { p = blend(p, copy(OPEN), turns); p.fr[1] += 0.12 * Math.sin(Math.PI * turns); } p = blend(p, copy(LIE), rest); s.pose = p;
    /* from the belly: it swells, his back and the paw with the mouse shake with it, and the mane too */ p.breath = breathAt(clock) + 2.2 * ha; p.hip = [p.hip[0], p.hip[1] + 0.03 * ha, p.hip[2]]; p.chest = [p.chest[0], p.chest[1] + 0.045 * ha + 0.03 * loud, p.chest[2]]; p.fr[1] += 0.045 * ha * (1 - low); p.head = [p.head[0], p.head[1] + 0.13 * loud + 0.05 * soft + 0.05 * ha, p.head[2] - 0.07 * loud];
    p.face = blend(face({ browIn: 0.4, browOut: 0.8, corner: 0.7, cheek: 0.4 }), face(JOY, { corner: 1.1, cheek: 1 }), fun); p.face = blend(p.face, face(WARM), after(t, T.but - 0.05, 0.4)); /* his eyes are open or shut, never half */ p.face.open = 1 - after(t, T.laughed - 0.2, 0.14) * (1 - after(t, T.but - 0.1, 0.16)); p.face.jaw = Math.max(loud * (0.55 + 0.35 * ha), soft * 0.2, 0.45 * talk(t, T.how, T.howEnd, 0.8)); p.face.tongue = 0.3 * loud;
    const mouse = [CAUGHT[0] - 0.1 * (1 - low), CAUGHT[1] + 0.2 + 0.3 * (1 - low), CAUGHT[2] - 0.1]; /* he throws his head round to us in half a second and turns back as calmly */ gaze(s, mouse, 1, 0.32); gaze(s, EYE, Math.max(0.9 * during(t, T.laughed - 0.2, T.but + 0.3, 0.55), after(t, T.go + 1.4, 0.9)), 0.32); p.turn[0] -= 0.17 * loud + 0.1 * soft + 0.05 * ha; p.turn[2] += 0.09 * Math.sin((t - T.laughed) * 7.4) * Math.max(loud, 0.6 * soft) + 0.08 * asks * Math.sin(t * 2.2); p.turn[1] += 0.05 * Math.sin((t - T.laughed) * 15.5) * loud; p.blow = 0.07 * ha; p.face.open *= p.face.open > 0.9 ? 1 - blink(clock, 2.1) : 1; return s;
  },
};
/** Caught: his right paw stands on its edge behind the mouse, and the toes close round him no higher than his belly. */
export const HOLD = { ...LIE, hip: [0.04, 0.34, -0.8], chest: [0, 0.5, 0.22], head: [0.02, 0.95, 0.56], turn: [0.2, 0, 0], fr: [-0.45, 0.13, 0.89, -0.66, 0.05, 1.42], curlR: 1.3, fl: [0.4, F, 0.5, 0.15, 0, 0], elbow: [0.5, -0.4, -0.6], elbowR: [0.5, -0.4, -0.6] };
/** The mouse sits in his open hand: the elbow rests on the rock before his chest, the forearm goes out to his side, seen in its whole length, bends at the wrist, and the toes stand up beside the mouse, who sits on its pads. */
export const PALM = { ...HOLD, fr: [-0.62, 0.24, 0.86, -0.5, -0.25, 2.45], curlR: 0.7, elbowR: [-0.4, -0.9, 0.13] };
/** The open hand lies on the rock; and then it is a paw again. */
export const LOW = { ...PALM, fr: [-0.62, 0.115, 0.9, -0.5, -0.05, 2.7], curlR: 0.3 }, OPEN = { ...HOLD, fr: [-0.52, F, 0.86, -0.35, 0, 0], curlR: 0 };
/** The steps that are still to be told: he lies there and looks at us. */
LION.calm = (t, T, clock) => { const s = { at: AT.hello.slice(0, 2), yaw: AT.hello[2], pose: copy(LIE) }; s.pose.face = face(WARM); s.pose.breath = breathAt(clock); gaze(s, EYE, 1); s.pose.face.open *= 1 - blink(clock); return s; };
export { some, ramp, track };
