/**
 * Who does what in each step of "Blends" (kaanch.js), as a pure sum of the seconds: the letters, the boy, the old glassblower, the thing.
 *
 * Every blend has the same bones, and the boy's hands do what the letters do: he points to the first and the second as each is named, his two palms glide together as the two letters
 * melt, and at the word he sees the thing and is glad. Registers nothing.
 */
import { times } from './kaanch-akshar.js';
import { AT } from './kaanch-ghar.js';
import { HAATH } from './kaanch-haath.js';
import { HANDS } from './kaanch-tan.js';
import { after, clamp01, during, mix, smooth } from './kaanch-log.js';

const face = (more = {}) => ({ smile: 0.6, laugh: 0, oh: 0, kiss: 0, soft: 0, glad: 0, shut: 0, wide: 0, browUp: 0, browIn: 0, puff: 0, ...more });
const person = (x, y, z, yaw) => ({ x, y, z, yaw, lean: 0, bow: 0, twist: 0, tilt: 0, side: 0, swivel: 0, sink: 0, turn: 0, nod: 0, roll: 0, arms: [[], []], face: face(), gaze: 'child', follow: 0.75 });
const looks = (t, keys) => { let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i += 1; const k = smooth((t - keys[i][0]) / 0.32); return i && k < 1 ? { mixed: [keys[i - 1][1], keys[i][1], k] } : keys[i][1]; };
const L = AT.letters, A0 = [-0.6, L.y + 0.62, L.z + 0.1], B0 = [0.55, L.y + 0.62, L.z + 0.1], MID = [0, L.y + 0.6, L.z + 0.1], WORD = [0, AT.beam.y + 0.2, AT.beam.z], THING = [0, 1.0, AT.thing.z];

export class Kahani {
  constructor(plan, akshar) { this.plan = plan; this.akshar = akshar; this.cache = new Map(); }
  /** The seconds of step `i` (0 the greeting) in one language. */
  when(i, lang) { const key = `${i}|${lang}`; if (!this.cache.has(key)) { const T = this.plan.times[lang] ?? this.plan.times.en, long = this.plan.long[i]; this.cache.set(key, i === 0 ? times([0.45, 0.95, T.hello.together + 0.5, T.hello.blend, 99, 99], long) : i === 10 ? T.bye : times(T.pairs[i - 1], long)); } return this.cache.get(key); }
  at(i, t, lang, clock, P) { return i === 0 ? this.hello(t, lang, clock, P) : i === 10 ? this.bye(t, lang, clock, P) : this.blend(i, t, lang, clock, P); }
  /** In a headset both stand a little nearer to the middle, so that nobody has to turn far. */
  base() { const [a, b] = [AT.crate, AT.nani].map((q) => (this.worn ? q.worn : [q.x, q.z])); return { munna: person(a[0], AT.crate.y, a[1], 0.62), nani: person(b[0], 0, b[1], -0.60), glass: null, thing: null, shine: null }; }
  /** Both palms before the chest, `apart` 1 wide to 0 together: what the letters do, his hands do too. */
  palms(p, i, apart) { const s = i ? -1 : 1, { up, fore, hand } = p.info, l = up + fore; return { at: [s * (0.10 * hand + 0.52 * l * apart), p.info.arms[i].shoulder[1] - 0.30 * l, 0.62 * l], along: [-s * 0.06, 0.9, 0.35], palm: [-s, 0.02, 0.10 * apart], elbow: [s, -0.8, -0.1], hand: HANDS.flat }; }
  to(p, i, where, hand, far = 0.93) { return { ...HAATH.show(p, i, p.toOwn(where), far), own: true, hand, ...(hand === HANDS.point ? { palm: [i ? 0.5 : -0.5, -0.8, 0.1] } : {}) }; }
  cheer(p, i, t) { const S = p.info.arms[i].shoulder, l = p.info.up + p.info.fore, s = i ? -1 : 1; return { at: [S[0] + s * ((i ? 0.34 : 0.30) + 0.05 * Math.sin(t * 16 + i)) * l, S[1] + 0.68 * l, S[2] + 0.26 * l], along: [s * 0.35, 0.9, 0.15], palm: [-s * 0.25, 0, 1], elbow: [s, -0.35, 0], hand: HANDS.open, lift: 0.035 * l }; }

  blend(i, t, lang, clock, P) {
    const s = this.base(), K = this.when(i, lang), word = this.plan.words[i - 1], { munna: m, nani: b } = s; s.K = K;
    s.ring = t > K.b1 && t < K.b1 + 1 ? { q: t - K.b1, big: true } : null;
    s.glass = this.akshar.plan(word, t, K); s.thing = { id: this.plan.things[i - 1], q: t - (K.w1 - 0.06), act: Math.max(1.0, K.w2 - K.w1 + 0.55), croak: 6.6 - K.w1 + 0.06, horn: 6.4 - K.w1 + 0.06, part: { wide: [...word.slice(0, 2)].map((c) => this.akshar.of.head.letters[c].wide) } };
    s.burst = t - (K.w1 - 0.06); s.shine = this.glow(word, s.glass);
    m.gaze = looks(t, [[0, 'child'], [K.l1 - 0.22, A0], [K.l2 - 0.15, B0], [K.b1 - 0.2, MID], [K.b2 + 0.1, 'child'], [K.w1 - 0.05, THING], [K.w1 + 1.6, 'child'], [K.w2 + 2.4, THING], [K.free + 0.8, WORD], [K.alone + 0.8, 'child']]); b.gaze = looks(t, [[0, 'child'], [K.l1, MID], [K.b1 + 0.4, { who: 'munna' }], [K.w1 - 0.02, THING], [K.w1 + 1.5, 'child'], [K.w2 + 2.0, { who: 'munna' }], [K.free + 1.2, 'child']]);
    const say = Math.max(...[K.l1, K.l2].map((a) => during(t, a - 0.03, a + 0.32, 0.1))), hum = Math.max(...[K.b1, K.b2].map((a) => during(t, a - 0.03, a + 0.42, 0.12))), wow = during(t, K.w1 - 0.02, K.w1 + 0.7, 0.14, 0.3), joy = during(t, K.w1 + 0.45, K.w1 + 2.2, 0.3), late = i in this.plan.rounds ? 0 : during(t, K.alone + 0.4, 99, 0.3);
    const p1 = during(t, K.l1 - 0.28, K.l2 - 0.02, 0.22, 0.25), p2 = during(t, K.l2 - 0.2, K.l2 + 0.42, 0.22, 0.25), hands = during(t, K.go - 0.12, K.up + 0.25, 0.25, 0.35), apart = 1 - smooth((t - K.go) / (K.b1 - K.go)); m.arms[0].push([p1, () => this.to(P.munna, 0, [A0[0], A0[1] + 0.1, A0[2]], HANDS.point, 0.9)], [p2, () => this.to(P.munna, 0, [B0[0], B0[1] + 0.15, B0[2]], HANDS.point, 0.95)]); for (const q of [0, 1]) m.arms[q].push([hands, () => this.palms(P.munna, q, apart)], [joy, q ? HAATH.clap(P.munna, q, t) : HAATH.clap(P.munna, q, t)], [late, this.cheer(P.munna, q, t)]);
    m.face = face({ smile: 0.9, oh: Math.max(0.55 * say, 0.75 * wow), kiss: 0.35 * hum, browUp: 0.5 * wow + 0.2 * say + 0.25 * hum, wide: 0.4 * wow, laugh: 0.85 * Math.max(joy * (1 - wow), late), glad: 0.7 * Math.max(during(t, K.w1 + 0.9, K.w1 + 1.7, 0.2), 0.8 * late) }); m.nod = 0.06 * Math.max(say, hum); m.hopY = 0.06 * Math.max(0, Math.sin(Math.PI * clamp01((t - K.w1 - 0.5) / 0.4))); m.sink = 0.03 * during(t, K.w1 + 0.36, K.w1 + 0.52, 0.08); m.side = 0.02 * Math.sin(clock * 0.9); m.tilt = 0.02 * Math.sin(clock * 0.9 + 0.6);
    const show = during(t, K.w1 - 0.1, K.w1 + 1.5, 0.3, 0.4), nod = Math.max(hum, 0.6 * say); b.arms[0].push([1, HAATH.fold(P.nani, 0)]); b.arms[1].push([1, HAATH.fold(P.nani, 1)], [show, () => this.to(P.nani, 1, [THING[0] + 0.5, THING[1] + 0.15, THING[2]], HANDS.flat, 0.86)], [during(t, K.b2 - 0.1, K.w1 - 0.1, 0.25), HAATH.heart(P.nani, 1)]); b.face = face({ smile: 0.95, soft: 0.2, kiss: 0.3 * hum, laugh: 0.65 * Math.max(during(t, K.w1 + 0.7, K.w1 + 2.0, 0.3), late), glad: 0.5 * during(t, K.w1 + 0.9, K.w1 + 1.6, 0.2), browUp: 0.25 * wow }); b.nod = 0.06 * nod; b.tilt = 0.012 * Math.sin(clock * 0.8 + 2); b.bow = 0.05 * show; return s;
  }
  glow(word, g) { const lit = g ? Math.max(...g.parts.filter((p) => !p.clear).map((p) => p.glow)) : 0; return { pair: word.slice(0, 2), k: 0.5 * lit * (g?.big ?? 0) + 0.10, at: g?.mid ?? MID }; }

  hello(t, lang, clock, P) {
    const s = this.base(), K = this.when(0, lang), H = (this.plan.times[lang] ?? this.plan.times.en).hello, { munna: m, nani: b } = s; s.K = K; const G = { ...K, l1: 0.5, l2: 1.0, go: H.together - 0.35, b1: H.together + 0.55, b2: H.blend, up: 90, there: 91, w1: 95, w2: 96 }, split = after(t, H.hear + 0.9, 0.6) * (1 - smooth((t - (this.plan.long[0] - 1.9)) / 0.5)), back = t - (this.plan.long[0] - 1.4);
    s.glass = this.akshar.plan('BLOCK', t, G, split > 0.002 || back > 0 ? { apart: split, joined: back } : null); s.ring = t > G.b1 && t < G.b1 + 1 ? { q: t - G.b1, big: true } : back > 0 ? { q: back, big: true } : null; s.shine = this.glow('BLOCK', s.glass); s.burst = -1;
    const wave = during(t, -0.3, 1.5, 0.3), palm = during(t, G.go - 0.15, G.b2 + 0.7, 0.3), ear = during(t, H.hear - 0.1, H.hear + 1.6, 0.35), end = during(t, this.plan.long[0] - 1.3, 99, 0.3); m.gaze = looks(t, [[0, 'child'], [G.go - 0.2, MID], [H.blend + 0.5, 'child'], [H.hear + 1.0, MID], [this.plan.long[0] - 1.2, 'child']]); b.gaze = looks(t, [[0, 'child'], [G.go, MID], [H.blend, { who: 'munna' }], [H.hear, 'child']]);
    m.arms[1].push([wave, HAATH.wave(P.munna, 1, clock)]); for (const q of [0, 1]) m.arms[q].push([palm, () => this.palms(P.munna, q, 1 - smooth((t - G.go) / (G.b1 - G.go)))], [end, this.cheer(P.munna, q, t)]); m.arms[1].push([ear, () => HAATH.touch(P.munna, 1, [-0.98, -0.05, 0.16], [0.12, 0.96, 0.05], [-0.1, 0.05, 1], HANDS.cup, 0.62)]); m.roll = 0.10 * ear; m.face = face({ smile: 0.95, laugh: 0.75 * Math.max(during(t, 0.1, 1.4, 0.25), end), glad: 0.7 * Math.max(during(t, 0.4, 1.1, 0.2), end), browUp: 0.3 * ear }); b.arms[1].push([1, HAATH.fold(P.nani, 1)], [during(t, 0.2, 1.8, 0.4), HAATH.wave(P.nani, 1, clock + 0.3, { wide: 0.5, high: 0.16 })]); b.arms[0].push([1, HAATH.fold(P.nani, 0)]); b.face = face({ smile: 0.95, laugh: 0.5 * Math.max(during(t, 0.5, 1.8, 0.3), end), glad: 0.4 * during(t, 0.8, 1.6, 0.2) }); return s;
  }
  /** The nine on the rack, each at its word; the boy points to it, the old one nods; at "well done" all are glad. `places`: where each stands. */
  bye(t, lang, clock, P) {
    const s = this.base(), T = this.when(10, lang), { munna: m, nani: b } = s; let j = 0; while (j < 8 && t >= T[j + 1] - 0.12) j += 1; s.K = { T }; s.rack = T; s.burst = -1; const spot = (q) => { const p = this.places?.[Math.max(0, q)] ?? THING; return [p[0], p[1] + 0.28, p[2] + 0.1]; }, joy = during(t, T[9] - 0.1, 99, 0.3), move = smooth((t - T[j] + 0.12) / 0.25), from = spot(j - 1), to = spot(j), at = from.map((v, q) => mix(v, to[q], move)); m.gaze = looks(t, [[0, 'child'], [0.15, at], [T[9] - 0.1, 'child']]); b.gaze = looks(t, [[0, 'child'], [T[2], { who: 'munna' }], [T[5], at], [T[9] - 0.1, 'child']]);
    m.arms[0].push([1 - joy, () => this.to(P.munna, 0, at, HANDS.point, 0.92)]); for (const q of [0, 1]) { m.arms[q].push([joy, this.cheer(P.munna, q, t)]); b.arms[q].push([1, HAATH.fold(P.nani, q)], [joy, HAATH.clap(P.nani, q, t)]); } const say = Math.max(...T.slice(0, 9).map((a) => during(t, a - 0.03, a + 0.38, 0.1))); m.face = face({ smile: 0.85, oh: 0.5 * say * (1 - joy), browUp: 0.2 * say, laugh: 0.9 * joy, glad: 0.7 * joy }); b.face = face({ smile: 0.95, laugh: 0.7 * joy, glad: 0.5 * joy }); b.nod = 0.05 * say; m.hopY = 0.06 * joy * Math.abs(Math.sin((t - T[9]) * 5)); return s;
  }
}
