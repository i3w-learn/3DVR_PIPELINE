/**
 * The small moments in "This and that" (kinara.js; masti: fun): what a child does for a second or two when a thing has been counted. Each is a sum of the seconds since it began and is nothing at its
 * beginning and at its end, so that it can be laid over whatever the child is doing. All arms are told in the child's own space. Registers nothing.
 */
import { HANDS } from './kinara-tan.js';
import { arc, blend, clamp01, during, smooth } from './kinara-stuff.js';

const TWO = [[-0.04, 0.55, 0.6, 0.4], [0.13, -0.03, 0.03, 0.02], [-0.13, -0.03, 0.03, 0.02], [0, 1.2, 1.35, 0.8], [0, 1.2, 1.3, 0.8]];
const GLAD = { laugh: 0.95, smile: 0.45, glad: 0.10, browUp: 0.32, wide: 0.2 }, SMILE = { smile: 1.1, glad: 0.02, browUp: 0.32, wide: 0.45 }, OH = { smile: 0.4, oh: 0.45, browUp: 0.75, wide: 0.8 }, SHY = { smile: 1.15, glad: 0.55, browUp: 0.15 };
/** How long each lasts, and what it is: (s: seconds, h: sizes of the child, p: the child) => { up, side, roll, yaw, pitch, arms(i, sign), feel, head }. `up`, `side` in metres. */
const both = (fn) => [1, -1].map((s, i) => fn(s, i));
const FUN = {
  /** Clapping in twos: clap-clap, a rest, clap-clap. */
  claptwo: [2.2, (s, h) => { const b = (s % 0.95) / 0.95, w = b < 0.62 ? 0.5 + 0.5 * Math.cos((b / 0.31) * Math.PI * 2) : 1; return { up: 0.008 * (1 - w), feel: GLAD, arms: both((e) => ({ at: [e * (0.024 + 0.07 * w), h.chest, 0.150], along: [e * -0.06, 0.86, 0.5], palm: [-e, 0, 0.02], elbow: [e * 0.9, -0.7, -0.2], hand: HANDS.flat })) }; }],
  clap: [1.9, (s, h) => ({ up: 0.014 * Math.abs(Math.sin(s * 6.5)), feel: GLAD, arms: both((e) => ({ at: [e * (0.024 + 0.05 * (0.5 + 0.5 * Math.cos(s * 13))), h.chest, 0.150], along: [e * -0.06, 0.86, 0.5], palm: [-e, 0, 0.02], elbow: [e * 0.9, -0.7, -0.2], hand: HANDS.flat })) })],
  /** Out of the shoe: hopping on one leg, the arms wide for balance. */
  hop: [2.1, (s, h) => { const b = (s * 2.1) % 1; return { up: 0.040 * arc(b), roll: 0.085 + 0.05 * Math.sin(s * 8), lift: 1, feel: GLAD, arms: both((e) => ({ at: [e * (h.hx + 0.20), h.chest + 0.02 + 0.05 * e * Math.sin(s * 8), 0.05], along: [e, 0.12, 0.1], palm: [0, -1, 0.1], elbow: [e * 0.2, -1, -0.2], hand: HANDS.open })) }; }],
  /** Once round. */
  twirl: [1.35, (s, h) => ({ yaw: Math.PI * 2 * smooth(clamp01((s - 0.12) / 1.05)), up: 0.018 * arc(clamp01((s - 0.12) / 1.05)), feel: GLAD, eyes: 0, arms: both((e) => ({ at: [e * (h.hx + 0.17), h.hip + 0.12, 0.03], along: [e * 0.8, -0.45, 0.1], palm: [0, -1, 0.2], elbow: [e * 0.5, -0.4, -0.7], hand: HANDS.flat })) })],
  /** Two fingers: this is two. */
  two: [2.0, (s, h) => ({ feel: SMILE, tilt: 0.05 * Math.sin(s * 5), arms: [null, { at: [-(h.hx + 0.115), h.chest + 0.140 + 0.012 * Math.sin(s * 8), 0.130], along: [-0.06, 1, 0.02], palm: [0, 0, 1], elbow: [-0.8, -0.8, -0.1], hand: TWO }] })],
  /** Both hands up with all ten fingers: this is ten. */
  ten: [2.2, (s, h) => ({ up: 0.010 * Math.abs(Math.sin(s * 6)), feel: GLAD, arms: both((e) => ({ at: [e * (h.hx + 0.120), h.chest + 0.130, 0.130], along: [e * (0.10 + 0.05 * Math.sin(s * 9)), 1, 0.02], palm: [0, 0, 1], elbow: [e * 0.8, -0.8, -0.1], hand: HANDS.open })) })],
  wave: [1.9, (s, h) => { const a = 0.34 * Math.sin(s * 8); return { feel: SMILE, arms: [null, { at: [-(h.hx + 0.150 + 0.03 * a), h.chest + 0.155, 0.115], along: [-0.10 + a, 1, 0.06], palm: [0, 0, 1], elbow: [-0.8, -0.7, -0.1], hand: HANDS.open }] }; }],
  namaste: [2.0, (s, h) => ({ pitch: 0.16 * during(s, 0.45, 1.5, 0.35), feel: SHY, arms: both((e) => ({ at: [e * 0.020, h.chest - 0.02, 0.135], along: [e * -0.04, 1, 0.12], palm: [-e, 0, 0], elbow: [e, -0.35, -0.1], hand: HANDS.flat })) })],
  /** Laughing behind a hand. */
  giggle: [2.0, (s, h, p) => ({ up: 0.007 * Math.abs(Math.sin(s * 11)), pitch: 0.06, feel: { ...GLAD, glad: 0.6 }, arms: [null, (() => { const m = p.onHead(0.02, -0.46, 1.02).toArray(); return { at: [m[0] - 0.078, m[1] - 0.078, m[2] + 0.012], along: [0.72, 0.66, -0.05], palm: [0.05, 0.1, -1], elbow: [-0.9, -0.8, 0.1], hand: HANDS.flat }; })()] })],
  /** Both hands at the cheeks for joy. */
  cheeks: [1.9, (s, h, p) => ({ tilt: 0.10 * Math.sin(s * 4), feel: OH, arms: both((e) => { const m = p.onHead(e * 0.62, -0.30, 0.42).toArray(); return { at: [m[0] + e * 0.014, m[1] - 0.088, m[2] + 0.018], along: [e * 0.06, 1, -0.10], palm: [-e, 0.05, -0.25], elbow: [e * 0.6, -1, 0.2], hand: HANDS.flat }; }) })],
  cheer: [1.8, (s, h) => { const b = (s * 1.9) % 1; return { up: 0.030 * arc(b), feel: GLAD, arms: both((e) => ({ at: [e * (h.hx + 0.115), h.chest + 0.195, 0.075], along: [e * (0.30 + 0.08 * Math.sin(s * 9)), 1, 0.05], palm: [0, 0, 1], elbow: [e, -0.4, -0.1], hand: HANDS.open })) }; }],
  /** A finger at the nose (in the fives it is wet: a dot stays). */
  nose: [1.7, (s, h, p) => { const k = during(s, 0.35, 1.05, 0.25), m = p.onHead(0, 0.08, 0.96).toArray(), d = [0.42, 0.62, -0.66], l = 0.66 * h.hand; return { feel: k > 0.4 ? OH : SMILE, arms: [null, { at: [m[0] - d[0] * l - 0.01, m[1] - d[1] * l, m[2] - d[2] * l + 0.012 + 0.05 * (1 - k)], along: d, palm: [0.75, -0.55, -0.1], elbow: [-0.9, -0.7, 0.1], hand: HANDS.point }] }; }],
  /** Blowing on a wet palm, or after a note that wants to fly. */
  blow: [1.9, (s, h, p) => { const m = p.onHead(0, -0.56, 1.18).toArray(); return { pitch: 0.05, feel: { oh: 0.7, kiss: 0.4, browUp: 0.3, wide: 0.2, smile: 0.2 }, arms: both((e) => ({ at: [e * 0.050, m[1] - 0.095, m[2] - 0.035], along: [e * -0.12, 0.62, 0.62], palm: [e * -0.15, 0.6, -0.7], elbow: [e * 0.9, -0.8, 0], hand: HANDS.cup })) }; }],
  /** Tickling the one beside: `to` is worked out by who asks. */
  hips: [1.8, (s, h) => ({ roll: 0.07 * Math.sin(s * 5.5), side: 0.012 * Math.sin(s * 5.5), feel: SMILE, arms: both((e) => ({ at: [e * (h.hx + 0.075), h.hip + 0.075, 0.035], along: [-e * 0.7, -0.45, 0.35], palm: [-e * 0.6, 0.1, -0.7], elbow: [e, 0.1, -0.3], hand: HANDS.flat })) })],
};
export const NAMES = Object.keys(FUN), LONG = Object.fromEntries(Object.entries(FUN).map(([n, [l]]) => [n, l]));
/**
 * Lay moment `name` over what `o` says of child `p`, begun `s` seconds ago; `keep`: the arms it has in the meantime, in the room; `most`: it ends then at the latest. `which`: only that arm takes part
 * (0 left, 1 right); `mirror`: with the other hand. Gives how far it is on, 0 to 1.
 */
export function masti(o, p, name, s, { keep, most = 9, hand = null, face = true, mirror = false } = {}) {
  const f = FUN[name]; if (!f || !p?.done) return 0; const long = Math.min(f[0], most); if (s <= 0 || s >= long || long < 0.7) return 0; const k = during(s, 0, long, 0.26, 0.30), m = f[1](s, p.info, p), flip = (v) => [-v[0], v[1], v[2]]; if (mirror) m.arms = [m.arms[1], m.arms[0]].map((a) => a && { ...a, at: flip(a.at), along: flip(a.along), palm: flip(a.palm), elbow: flip(a.elbow) }); const H = o.hips ??= {}, at = H.at ?? [0, 0, 0]; H.at = [at[0] + (m.side ?? 0) * k, at[1] + (m.up ?? 0) * k, at[2]]; H.roll = (H.roll ?? 0) + (m.roll ?? 0) * k; o.back = { ...o.back, pitch: (o.back?.pitch ?? 0) + (m.pitch ?? 0) * k }; o.tilt = (o.tilt ?? 0) + (m.tilt ?? 0) * k; if (m.yaw) { o.stand = [...o.stand]; o.stand[3] += m.yaw; o.eyes = 0; } if (m.feel && face) o.feel = blend(o.feel, m.feel, k);
  p.stands(...o.stand); const room = (a) => ({ at: p.toRoom(a.at), along: p.wayToRoom(a.along), palm: p.wayToRoom(a.palm), elbow: p.wayToRoom(a.elbow), hand: a.hand, lift: a.lift ?? 0 }), had = keep ?? o.arms ?? []; o.arms = [0, 1].map((i) => { let a = m.arms[i]; const was = typeof had[i] === 'function' ? had[i]() : had[i]; if (hand !== null && hand !== i) a = null; if (!a) return was; return was ? blend(was, room(a), k) : room(a); }); if (m.lift && o.legs) { const L = o.legs[1]; o.legs = [o.legs[0], { ...L, at: [L.at[0] * 0.8, L.at[1] + 0.12 * k, L.at[2] - 0.10 * k], toe: { ...L.toe, pitch: 0.7 * k } }]; } return k;
}
