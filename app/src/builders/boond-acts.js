/**
 * THE STORY of "Save water" (boond.js): what Gudiya, her small brother Chhotu, their Nani, the puppy and the drop do in each step, second by second,
 * and what the water does meanwhile. `Kahani.at(i, t, lang)` is a pure sum of the time.
 *
 * Places are metres in the yard (boond-ghar.js). Each step has a corner of its own (`VIEWS`): between two of them the eye shuts for a moment. Registers nothing.
 */
import { Chaal } from './boond-chaal.js';
import { FRONT, HAATH, lay } from './boond-haath.js';
import { HANDS } from './boond-tan.js';
import { NAL, STAND } from './boond-ghar.js';
import { BALTI, GILAS, HANDI, TUB } from './boond-nal.js';
import { V } from './boond-karigar.js';
import { TAU, after, blend, clamp01, drift, during, mix, smooth, some, track } from './boond-stuff.js';

/** How high the stone is on which the small one stands to bath the puppy. */
const STEP = 0.13;
export const WHO = ['gudiya', 'chhotu', 'nani', 'mistri'];
const HALF = { gudiya: 0.055, chhotu: 0.056, nani: 0.075, mistri: 0.085 }, FOOT = { gudiya: 0.158, chhotu: 0.142, nani: 0.18, mistri: 0.21 }, C = 'child', to = (who) => ({ who });
/**
 * Where the child stands: [x, z, turn] in the yard. `flat`: on a flat screen, which has the spoken line over its lower part: nearer, with the eye `y` at that
 * height; `worn`: in a headset, where nothing comes nearer than a metre and the eye is the child's own.
 */
export const VIEWS = [
  { flat: [0.42, 0.80, -1.12, 0], worn: [0.46, -0.86, 0] },
  { flat: [0.32, 0.82, -2.03, 0], worn: [0.34, -1.35, 0] },
  { flat: [-2.36, 1.0, -1.90, 0], worn: [-2.38, -1.8, 0] },
  { flat: [2.24, 0.80, -0.46, 0], worn: [2.2, -0.2, 0] },
  { flat: [2.36, 0.80, -0.44, 0], worn: [2.3, -0.2, 0] },
  { flat: [2.56, 0.76, -1.66, 0], worn: [2.56, -1.35, 0] },
  { flat: [0.46, 0.66, -1.62, 0], worn: [0.46, -1.35, 0] },
  { flat: [0.62, 0.75, -1.87, 0], worn: [0.52, -1.35, 0] },
  { flat: [-0.05, 0.62, -1.02, 0], worn: [-0.05, -0.8, 0] },
  { flat: [-0.98, 0.64, -1.46, 0], worn: [-1.0, -1.3, 0] },
  { flat: [0.44, 0.80, -0.66, 0], worn: [0.3, -0.5, 0] },
];
/** How golden the light is in each step: from noon to evening. */
const GOLD = [0.10, 0.14, 0.18, 0.22, 0.27, 0.32, 0.40, 0.46, 0.52, 0.64, 1.0];
/** Where each one stands at the beginning of a step: [x, z, turn]. */
const STAND_AT = {
  gudiya: [[-0.16, -2.32, 0.35], [0.08, -2.62, 1.0], [-3.17, -2.98, 0.9], [1.52, -1.56, 0.8], [2.2, -1.72, 0], [2.10, -2.52, 1.25], [0.10, -2.58, 1.1], [1.62, -2.86, -0.6], [-1.06, -2.46, 1.12], [-1.0, -2.36, 0.1], [0.10, -1.92, 0.12]],
  chhotu: [[1.06, -2.22, -0.4], [1.34, -2.98, -0.45], [-1.52, -2.98, -0.95], [2.0, -1.73, 0.15], [1.66, -1.66, 0.75], [3.16, -2.58, -0.5], [1.26, -2.64, -0.35], [1.02, -2.58, -0.4], [-0.22, -2.62, -0.05], [-1.92, -2.44, 0.35], [0.90, -1.98, -0.25]],
  nani: [[-0.66, -2.72, 0.3], [-0.66, -3.1, 0.35], [-2.19, -3.38, 0], [2.88, -1.86, -0.5], [2.86, -1.98, -0.12], [1.5, -2.8, 0.4], [-0.60, -2.95, 0.5], [-0.62, -3.0, 0.5], [-0.2, -2.6, 0.2], [0.02, -2.72, -0.3], [1.78, -2.62, -0.4]],
  mistri: Array.from({ length: 11 }, () => [-0.26, -2.62, 1.28]),
};
export const eyesTo = (t, keys) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 0; i < keys.length - 1; i += 1) if (t < keys[i + 1][0]) return { mixed: [keys[i][1], keys[i + 1][1], smooth((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))] }; return keys.at(-1)[1]; };
/** A thing with its foot at `foot`, its own up along `up`, turned by `turn` round it. */
export const stood = (foot, up = [0, 1, 0], turn = 0) => { const u = V(...up).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), u).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), turn)); return new THREE.Matrix4().compose(V(...foot), q, V(1, 1, 1)); };
/** A hand round something upright and round: `mid` on its axis, `r` its half width; the hand comes from its own side. */
const clasp = (p, i, mid, r, { up = [0, 1, 0], fore = 0.75, hand = HANDS.hold, side = 1, elbow } = {}) => { const s = (i ? -1 : 1) * side, L = p.wayToRoom([s, 0, -0.35]), F = p.wayToRoom([-s * 0.25, 0, 1]), n = V(...L).addScaledVector(V(...up), -V(...L).dot(V(...up))).normalize(), a = V(...F).multiplyScalar(fore).addScaledVector(V(...up), 0.25); return lay(p, [0, 1, 2].map((q) => mid[q] + n.getComponent(q) * r), n.toArray(), a.toArray(), { hand, reach: 0.52, gap: 0.004, elbow: elbow ?? p.chestWay(s * 0.7, -1, -0.15) }); };

export class Kahani {
  constructor(plan, P) {
    this.plan = plan; this.P = P; this.long = plan.steps.map((s) => s.length); this.starts = this.long.reduce((l, s) => [...l, l.at(-1) + s], [0]);
    const W = { gudiya: { 1: [{ from: 2.35, to: 3.0, at: [0.06, -2.64, 1.35] }], 6: [] } }; this.ways = {}; for (const who of WHO) this.ways[who] = plan.steps.map((_, i) => new Chaal(STAND_AT[who][i], W[who]?.[i] ?? [], { half: HALF[who], foot: FOOT[who], high: FOOT[who] * 0.3 }));
  }
  /** The second at which the child did it itself in this step (boond-chhuo.js writes it down), or nothing. */
  mine(i, name) { const m = this.did; return m && m.i === i ? m[name] ?? null : null; }
  /** Somebody stands still at `spot`. */
  stay(who, spot) { return new Chaal(spot, [], { half: HALF[who], foot: FOOT[who], high: 0 }).at(0); }
  /** Somebody stands `h` higher, on a step of stone. */
  raise(a, h) { a.sink -= h; a.way = { ...a.way, feet: a.way.feet.map((f) => ({ ...f, y: f.y + h })) }; }
  /** Foam in heaps on the water of the tub, round its middle. */
  heaps(out, k, [x, y, z]) { for (const [a, b, r, own] of [[0.17, 0.10, 0.085, 5], [-0.16, 0.09, 0.095, 9], [-0.03, 0.17, 0.08, 15], [0.19, -0.08, 0.07, 21]]) for (let q = 0; q < 15; q += 1) { const w = TAU * some(q, own), u = some(q, own + 1), d = Math.sqrt(some(q, own + 2)), s = (0.0145 + 0.024 * some(q, own + 3) * (1 - 0.5 * d)) * k; out.foam.push([x + a + Math.cos(w) * r * d, y + r * 0.75 * (1 - d * d) * u * k, z + b + Math.sin(w) * r * d, s]); } }
  when(i, name, lang) { const v = this.plan.steps[i]?.at?.[name]; return typeof v === 'object' ? v[lang] ?? v.en : v ?? 0; }

  at(i, t, lang) {
    const all = {}, L = this.long[i], N = this.when(i, 'name', lang), T = this.starts[i] + t; this.now = { i, t };
    for (const who of WHO) { const own = who.length + who.charCodeAt(1); all[who] = { who, here: who !== 'mistri', near: who === 'gudiya', way: this.ways[who][i].at(t), sink: 0, lean: 0, side: 0, swivel: 0, twist: 0, bow: 0, tilt: 0, turn: 0, nod: 0, roll: 0.03 * drift(T * 0.7, own), gaze: C, follow: 0.78, stoop: 0.7, face: { smile: 0.7, laugh: 0, glad: 0, wide: 0, oh: 0, soft: 0, kiss: 0, browUp: 0.1 + 0.08 * drift(T * 0.6, own + 3), browIn: 0, puff: 0, shut: 0 }, arms: [[], []] }; }
    const water = { open: 0, handle: 0, part: [0, 1], floor: 0.02, bucket: null, over: 0, pool: null, gauge: this.tank(i, t, lang), shine: 0 }, out = { i, t, N, all, water, gold: GOLD[i], view: VIEWS[i], drop: null, glass: null, lota: null, mug: null, handi: null, tub: null, pup: null, splashes: [], drops: [], pour: null, foam: [], bubbles: [], steam: 0 };
    this[`s${i + 1}`]?.(t, all, out, N, lang, L); for (const who of WHO) { const F = all[who].face, old = who === 'nani'; if (old) F.smile = Math.max(F.smile, 1.5); F.laugh = Math.max(F.laugh, (who === 'gudiya' ? 0.2 : old ? 0.26 : 0.15) * (1 - Math.min(1, F.oh + F.kiss + F.puff))); } return out;
  }
  /** How much water the house has: it falls while water runs away, and stays when somebody saves it. */
  tank(i, t, lang) { const fell = track(t, i === 6 ? [[this.when(6, 'full', lang) - 1.0, 0], [this.when(6, 'name', lang) + 1.0, 1]] : [[0, 0], [1, 0]]); return i < 6 ? 0.88 : i === 6 ? mix(0.88, 0.54, fell) : i === 7 ? mix(0.54, 0.42, smooth(clamp01(t / this.when(7, 'waste', lang)))) : i === 8 ? mix(0.42, 0.20, smooth(clamp01(t / (this.when(8, 'name', lang) - 0.6)))) : i === 9 ? 0.20 : mix(0.20, 1, smooth((t - this.when(10, 'name', lang) + 0.2) / 2.6)); }

  /** The drop hovers: `keys` of [second, [x, y, z], half its width]. */
  floats(t, keys, T, more = {}) { const at = track(t, keys.map(([s, p, r]) => [s, [...p, r]])), k = clamp01(at[3] / 0.05); return { at: [at[0] + 0.010 * k * Math.sin(T * 0.9), at[1] + 0.016 * k * Math.sin(T * 1.7), at[2]], r: at[3], to: C, face: smooth((at[3] - 0.02) / 0.03), blink: ((q) => (q < 0.16 ? Math.sin((q / 0.16) * Math.PI) : 0))(T % 3.7), ...more }; }

  /** 1  One drop comes out of the tap; all look; it hangs before them and the sky is in it. */
  s1(t, all, out, N, lang) {
    const { gudiya: g, chhotu: c, nani: n } = all, T = this.starts[0] + t, P = this.P, see = this.when(0, 'see', lang), [mx, my, mz] = NAL.mouth, go = Math.min(0.85, N - 0.7), up = N + 0.15, D = [0.46, 0.88, -2.02], fall = Math.max(0, t - go), swell = smooth(t / Math.max(0.3, go)), y = t < go ? my - 0.004 - 0.010 * swell : Math.max(0.5, my - 0.014 - 1.6 * fall * fall), at0 = [mx, y, mz];
    out.drop = t < go + 0.25 ? { at: at0, r: 0.0065 + 0.0085 * swell, to: C, face: 0 } : this.floats(t, [[go + 0.25, [mx, my - 0.114, mz], 0.015], [up, D, 0.195], [see, D, 0.195], [see + 1.4, [0.46, 0.92, -2.02], 0.195], [99, [0.46, 0.92, -2.02], 0.195]], T, { wob: Math.exp(-Math.max(0, t - up) * 1.8) * smooth((t - up + 0.4) / 0.4), glad: t > see + 0.9 && t < see + 1.7 ? 1 : 0, laugh: during(t, see + 0.2, see + 2.6, 0.3), roll: 0.07 * Math.sin(T * 1.3) });
    if (t > 0.9 + go) { /* now and then another one gathers and falls, quietly */ }
    const drop = out.drop.at, look = [[0, drop], [see - 0.2, drop], [see + 0.4, C], [see + 2.0, C], [see + 2.6, drop], [99, drop]]; g.gaze = eyesTo(t, look); c.gaze = eyesTo(t - 0.15, look); n.gaze = eyesTo(t - 0.3, look); const wow = during(t, go + 0.2, N + 1.1, 0.25, 0.5), joy = after(t, N + 0.9, 0.5);
    g.face.oh = 0.55 * wow; g.face.browUp = 0.2 + 0.7 * wow; g.face.laugh = 0.65 * joy; c.face.oh = 0.75 * wow; c.face.browUp = 0.2 + 0.8 * wow; c.face.laugh = 0.8 * joy; n.face.laugh = 0.55 * joy; c.face.glad = during(t, see + 1.0, see + 1.7, 0.12);
    for (const i of [0, 1]) { g.arms[i].push([after(t, N - 0.2, 0.7) * (1 - after(t, see + 0.1, 0.5)), () => this.under(P.gudiya, i, [0.05, 0.62, -2.10])]); } g.arms[0].push([after(t, see + 0.1, 0.5), () => HAATH.show(P.gudiya, 0, P.gudiya.toOwn(drop), 0.86)]); g.arms[1].push([after(t, see + 0.1, 0.5), HAATH.near(P.gudiya, 1)]); g.bow = 0.10 * wow; g.sink = 0.012 * joy * (0.5 - 0.5 * Math.cos(t * 6)); const clap = after(t, N + 1.0, 0.4) * (1 - after(t, see + 1.6, 0.5)); for (const i of [0, 1]) { c.arms[i].push([wow, HAATH.up(P.chhotu, i)].map((v, k) => (k ? v : v * 0.35)), [clap, HAATH.clap(P.chhotu, i, t)]); n.arms[i].push([1, HAATH.fold(P.nani, i)]); } c.arms[1].push([after(t, see + 1.8, 0.5), () => HAATH.show(P.chhotu, 1, P.chhotu.toOwn(drop), 0.86)]); n.arms[1].push([during(t, see - 0.1, see + 2.6, 0.5), HAATH.heart(P.nani, 1)]); c.sink = 0.02 * clap * (0.5 - 0.5 * Math.cos(t * 12)); n.bow = 0.06;
  }
  /** Both palms under something, like a bowl. */
  under(p, i, mid) { const s = i ? -1 : 1, L = p.wayToRoom([s, 0, 0]), F = p.wayToRoom([-s * 0.35, 0.12, 1]); return { room: true, at: [0, 1, 2].map((q) => mid[q] + L[q] * 0.05 - F[q] * 0.075), along: F, palm: p.wayToRoom([-s * 0.35, 1, 0.1]), elbow: p.chestWay(s * 0.7, -1, -0.2), hand: HANDS.cup }; }

  /** 2  The glass is filled at the tap, she drinks, and her lips are wet. */
  s2(t, all, out, N) {
    const { gudiya: g, chhotu: c, nani: n } = all, T = this.starts[1] + t, P = this.P, p = P.gudiya, lift = after(t, 2.45, 0.75), sip = during(t, 3.25, 5.3, 0.35, 0.45), down = after(t, 5.35, 0.7), w = out.water, h = GILAS.high; w.handle = 1 - after(t, 1.95, 0.4); w.open = 0.55 * (1 - after(t, 1.95, 0.35)); const fill = t < 2.3 ? 0.10 + 0.78 * clamp01((t + 0.1) / 2.2) : mix(0.88, 0.30, smooth((t - 3.45) / 1.75)), tapAt = [NAL.mouth[0], NAL.mouth[1] - h - 0.024, NAL.mouth[2]], tip = sip * mix(0.75, 1.25, smooth((t - 3.5) / 1.6)); w.floor = tapAt[1] + 0.012 + (h - 0.016) * fill;
    const hold = () => { /* the glass before her chest; at her lips; and how it is tipped */ const near = p.toRoom(p.onChest(0, 0.60, FRONT.gudiya + 0.15)), M = p.face.head.mouth, lip = p.toRoom(p.onHead(0, M.y - 0.04, 0.955)), F = V(...p.wayToRoom([0, 0, 1])), up = V(0, Math.cos(tip), 0).addScaledVector(F, -Math.sin(tip)), toLip = V(...p.wayToRoom([0, 0, -1])).multiplyScalar(Math.cos(tip)).add(V(0, -Math.sin(tip) * 1, 0)), mouth = V(...lip).addScaledVector(up, -h + 0.006).addScaledVector(toLip, -GILAS.r * 0.96), a = V(...tapAt).lerp(V(...near), lift).lerp(mouth, after(t, 2.95, 0.45) * (1 - down)); return { foot: a.toArray(), up: up.toArray() }; };
    out.glass = { fill, matrix: () => { const { foot, up } = hold(); return stood(foot, up); } }; const grip = (i) => () => { const { foot, up } = hold(); return clasp(p, i, [0, 1, 2].map((q) => foot[q] + up[q] * 0.07), GILAS.r - 0.002, { up, hand: HANDS.hold }); }; g.arms[0].push([1, grip(0)]); g.arms[1].push([after(t, 2.35, 0.6), grip(1)]);
    g.nod = -0.30 * sip + 0.05; g.follow = 0.8 - 0.75 * sip; g.gaze = eyesTo(t, [[0, NAL.mouth], [1.9, [0.5, 0.74, -2.65]], [2.6, C], [3.2, C], [3.5, [0.3, 1.5, -1.0]], [5.2, [0.3, 1.5, -1.0]], [5.6, C]]); g.face.smile = mix(0.8, 0.1, sip); g.face.kiss = 0.45 * sip; g.face.soft = 0.6 * sip; g.face.laugh = 0.75 * during(t, 5.75, 99, 0.35); g.face.oh = 0.6 * during(t, 5.35, 5.85, 0.15); g.face.glad = during(t, 6.2, 6.75, 0.12); g.wet = after(t, 3.6, 0.4); g.bow = 0.32 * (1 - lift);
    c.gaze = eyesTo(t, [[0, NAL.mouth], [2.4, to('gudiya')], [6.0, C]]); c.face.oh = 0.25 * during(t, 3.4, 5.2, 0.4); c.face.laugh = 0.6 * after(t, 5.7, 0.4); for (const i of [0, 1]) { c.arms[i].push([1, HAATH.fold(P.chhotu, i)]); n.arms[i].push([1, HAATH.fold(P.nani, i)]); } c.arms[1].push([during(t, 0.5, 2.6, 0.4), () => HAATH.show(P.chhotu, 1, P.chhotu.toOwn([0.5, 0.75, -2.65]), 0.8)]); n.here = false; c.here = false;
    out.drop = this.floats(t, [[0, [0.60, 1.09, -2.58], 0.062], [99, [0.60, 1.09, -2.58], 0.062]], T, { to: t > 0.5 && t < 5.4 ? [0.4, 0.8, -2.6] : C, glad: t > 5.6 && t < 6.6 ? 1 : 0, laugh: during(t, 5.6, 7.4, 0.3) }); if (w.open > 0.05) out.splashes.push({ at: [NAL.mouth[0], w.floor + 0.002, NAL.mouth[2]], much: 0.35, wide: 0.025, high: 0.035, size: 0.0026, many: 12 }); void N;
  }

  /** 3  Nani pours water over the rice; the pot far inside steams already. */
  s3(t, all, out) {
    const { gudiya: g, chhotu: c, nani: n } = all, T = this.starts[2] + t, P = this.P, p = P.nani, [hx, hy, hz] = HANDI.at, on = 0.55, off = 4.6, pour = during(t, on, off, 0.35, 0.5), tip = mix(0.55, 1.62, smooth((t - on) / (off - on))) * during(t, on - 0.35, off + 0.15, 0.5, 0.5), fill = clamp01(0.86 * smooth((t - on - 0.15) / (off - on))); n.near = true; g.near = false; const w = out.water;
    /* the pot is tipped about its lip, which stays over the rice */ const lip = [hx + 0.045, hy + 0.27 + 0.05 * (1 - pour), hz + 0.01], hold = () => { const a = tip, up = V(-Math.sin(a), Math.cos(a), 0), lipWay = V(-Math.cos(a), -Math.sin(a), 0), rest = after(t, off + 0.3, 0.8), foot = V(...lip).addScaledVector(up, -0.118).addScaledVector(lipWay, -0.045); foot.x += 0.10 * rest; foot.y -= 0.10 * rest; return { foot, up }; }; const m = () => { const { foot, up } = hold(), z = V(-up.y, up.x, 0), x = V().crossVectors(up, z); return new THREE.Matrix4().makeBasis(x, up, z).setPosition(foot); }; out.lota = { matrix: m, fill: mix(0.9, 0.12, smooth((t - on) / (off - on))) };
    n.arms[1].push([1, () => { const { foot, up } = hold(), mid = foot.clone().addScaledVector(up, 0.055); return lay(p, [mid.x + 0.058 * up.y, mid.y - 0.058 * up.x, mid.z], [up.y, -up.x, 0], [-0.15 * up.y, 0.2, 0.95], { hand: HANDS.hold, reach: 0.5, gap: 0.004, elbow: p.chestWay(-0.6, -1, -0.2) }); }]); n.arms[0].push([1, () => lay(p, [hx + HANDI.r + 0.03, hy + 0.078, hz - 0.03], [0.35, 1, 0], [-0.75, 0, 0.5], { hand: HANDS.soft, reach: 0.7, gap: 0.004 })]);
    n.bow = 0.16; n.gaze = eyesTo(t, [[0, [hx, hy, hz]], [off + 0.2, [hx, hy, hz]], [off + 0.8, C]]); n.face.laugh = mix(0.25, 0.7, after(t, off + 0.6, 0.5)); const flow = pour; if (flow > 0.02) { const top = hy + 0.022 + 0.058 * fill; out.pour = { from: () => { const l = V(0, 0.1185, 0.043).applyMatrix4(m()); return [l.x - 0.004, l.y, l.z]; }, floor: Math.max(top, hy + 0.03), open: 0.75 * flow, out: [-0.10, 0, 0] }; const s = [hx + 0.045 - 0.028, top, hz + 0.01]; out.splashes.push({ at: s, much: 0.8 * flow, wide: 0.05, high: 0.05, size: 0.0034, many: 16 }); out.handi = { fill, strike: 0.8 * flow, spot: [s[0] - hx, s[2] - hz] }; } else out.handi = { fill, rings: [[0.02, 0.01, Math.max(0, t - off)]] };
    out.steam = 1; g.gaze = eyesTo(t, [[0, [hx, hy + 0.15, hz]], [5.0, [hx, hy + 0.15, hz]], [5.6, C]]); c.gaze = eyesTo(t, [[0, [hx, hy + 0.15, hz]], [4.6, [hx, hy + 0.15, hz]], [5.2, C]]); g.face.laugh = 0.35 + 0.35 * after(t, 5.4, 0.4); c.face.laugh = 0.4; c.face.oh = 0.4 * during(t, 0.7, 2.6, 0.4); for (const i of [0, 1]) { g.arms[i].push([1, HAATH.fold(P.gudiya, i)]); c.arms[i].push([1, HAATH.fold(P.chhotu, i)]); } g.arms[0].push([during(t, 1.0, 3.6, 0.5), () => HAATH.show(P.gudiya, 0, P.gudiya.toOwn([hx - 0.1, hy + 0.2, hz]), 0.8)]); c.arms[1].push([after(t, 5.1, 0.5), HAATH.thumb(P.chhotu, 1)]);
    out.drop = this.floats(t, [[0, [-2.84, 1.12, -2.80], 0.085], [99, [-2.84, 1.12, -2.80], 0.085]], T, { to: t < 4.8 ? [hx, hy, hz] : C, laugh: during(t, 4.9, 7, 0.3), glad: t > 5.3 && t < 6.1 ? 1 : 0 }); void w;
  }

  /** 4  A bath for the puppy: water from the mug, foam, bubbles; and he shakes himself. */
  s4(t, all, out) {
    const { gudiya: g, chhotu: c, nani: n } = all, T = this.starts[3] + t, P = this.P, p = P.chhotu; this.raise(c, STEP);
    /* a towel is ready in her hands */ out.cloth = { a: P.nani.toRoom([-0.17, 0.80, 0.25]), b: P.nani.toRoom([0.17, 0.80, 0.25]), open: 1, sway: 0.5 }; for (const i of [0, 1]) n.arms[i].push([1, () => lay(P.nani, P.nani.toRoom([i ? -0.17 : 0.17, 0.80, 0.25]), [0, 1, -0.7], [0, 0.2, 1], { hand: HANDS.hold, reach: 0.5, gap: 0.008, elbow: P.nani.chestWay(i ? -0.9 : 0.9, -0.7, -0.1) })]);
    const [tx, ty, tz] = TUB.at, back = [tx - 0.02, ty + 0.285, tz - 0.06], shake = 5.3; c.near = true; g.near = false; const pourAt = during(t, 0.35, 3.1, 0.4, 0.4), foam = smooth((t - 1.6) / 2.2), scrub = during(t, 2.0, shake - 0.1, 0.5, 0.3), wetNow = after(t, shake + 0.15, 0.4), hold = () => { const a = mix(0.25, 1.75, smooth((t - 0.2) / 0.6) * (1 - after(t, 2.7, 0.5))), up = V(Math.sin(a) * 0.9, Math.cos(a), Math.sin(a) * 0.35).normalize(), away = after(t, 3.0, 0.6), lip = V(tx - 0.03 - 0.16 * away, ty + 0.49 - 0.05 * away, tz - 0.12), z = V(up.y, -up.x, 0).normalize(), foot = lip.clone().addScaledVector(up, -0.105).addScaledVector(z, -0.052); return { foot, up, z }; }, m = () => { const { foot, up, z } = hold(), x = V().crossVectors(up, z).normalize(), zz = V().crossVectors(x, up); return new THREE.Matrix4().makeBasis(x, up, zz).setPosition(foot); };
    out.mug = { matrix: m, fill: mix(0.9, 0.1, smooth((t - 0.5) / 2.4)) }; if (pourAt > 0.02) { out.pour = { from: () => V(0, 0.106, 0.052).applyMatrix4(m()).toArray(), floor: back[1] - 0.005, open: 0.8 * pourAt, out: [0.22, 0, 0.1] }; out.splashes.push({ at: [back[0] - 0.01, back[1], back[2] - 0.04], much: 0.9 * pourAt, wide: 0.12, high: 0.06, size: 0.0042, many: 24 }); }
    c.arms[1].push([1, () => { const { foot, up, z } = hold(), mid = foot.clone().addScaledVector(up, 0.052).addScaledVector(z, -0.052); return lay(p, mid.toArray(), z.clone().negate().toArray(), [0.1, 0.25, 0.95], { hand: HANDS.hold, reach: 0.5, gap: 0.022, elbow: p.chestWay(-0.8, -0.8, -0.2) }); }]); c.arms[0].push([1, () => lay(p, [back[0] + 0.08 + 0.045 * scrub * Math.sin(t * 9), back[1] + 0.012 + 0.02 * foam, back[2] - 0.05 + 0.03 * scrub * Math.cos(t * 9)], [0.25, 1, -0.3], [0.1, -0.15, 1], { hand: HANDS.cup, reach: 0.72, gap: 0.004, elbow: p.chestWay(0.8, -0.9, 0) })]);
    c.bow = 0.16; c.gaze = eyesTo(t, [[0, back], [shake - 0.2, back], [shake + 0.9, back], [shake + 1.4, C]]); c.face.laugh = mix(0.5, 1, after(t, shake + 0.1, 0.3)); c.face.glad = during(t, shake + 0.05, shake + 0.62, 0.1); c.twist = 0.18 * during(t, shake, shake + 1.0, 0.15, 0.4); g.gaze = eyesTo(t, [[0, back], [shake + 1.0, back], [shake + 1.6, C]]); g.face.laugh = 0.6 + 0.3 * wetNow; g.face.glad = during(t, shake + 0.2, shake + 0.75, 0.1); n.gaze = back; n.face.laugh = 0.5; for (const i of [0, 1]) { g.arms[i].push([1, HAATH.clap(P.gudiya, i, t, 1.5)]); } const guard = during(t, shake - 0.05, shake + 1.1, 0.25, 0.4); for (const i of [0, 1]) g.arms[i].push([guard, HAATH.up(P.gudiya, i)]);
    c.damp = wetNow * 0.8 + 0.25 * pourAt; out.tub = { fill: 0.72, foam: 0.25 + 0.5 * foam, strike: 0.25 * pourAt, spot: [0.1, 0.1], shake: 0.35 }; out.pup = { shake, foam, wet: after(t, 0.6, 0.8), look: t < shake + 1.2 ? 'chhotu' : C, glad: 0.4 + 0.5 * scrub, dodge: pourAt };
    /* foam: heaps on his back and head, a dab on the boy's nose and hair */ const f = foam * (1 - 0.65 * after(t, shake + 0.2, 0.5)); if (f > 0.02) { out.pupFoam = f; this.heaps(out, foam, [tx, ty + 0.155, tz]); } out.boyFoam = foam;
    for (let q = 0; q < 16; q += 1) { const born = 2.0 + q * 0.42, a = t - born, life = 3.2 + 1.4 * some(q, 31); if (a <= 0 || a >= life) continue; const s = some(q, 33) * TAU, r = (0.014 + 0.028 * some(q, 34)) * smooth(a / 0.25) * smooth((life - a) / 0.08); out.bubbles.push([tx + 0.16 * Math.cos(s) + 0.10 * a * (some(q, 35) - 0.5) + 0.02 * Math.sin(a * 2.4 + q), ty + 0.24 + 0.20 * a - 0.012 * a * a, tz + 0.12 + 0.10 * Math.sin(s) + 0.03 * a, r]); }
    const q = t - shake; if (q > 0 && q < 1.5) for (let k = 0; k < 46; k += 1) { const a = q - 0.9 * some(k, 41); if (a < 0 || a > 0.6) continue; const s = some(k, 42) * TAU, v = 0.55 + 0.7 * some(k, 43), up = 0.9 + 0.9 * some(k, 44); out.drops.push([[back[0] + Math.cos(s) * v * a * 0.75, back[1] + 0.04 + up * a - 4.9 * a * a, back[2] + Math.sin(s) * v * a * 0.6], 0.003 + 0.0035 * some(k, 45), [Math.cos(s) * v, up - 9.8 * a, Math.sin(s) * v], 0.35]); }
    out.drop = this.floats(t, [[0, [1.90, 1.24, -1.70], 0.085], [99, [1.90, 1.24, -1.70], 0.085]], T, { to: t < 6.4 ? [tx, ty + 0.3, tz] : C, laugh: during(t, 3.0, 8.4, 0.3), glad: t > shake + 0.1 && t < shake + 1.2 ? 1 : 0, roll: 0.1 * Math.sin(T * 2) });
  }

  /** 7  The bucket is full and runs over, the water of the house goes down: she turns the tap. One last drop, and it is quiet. */
  s7(t, all, out, N, lang) {
    const { gudiya: g, chhotu: c, nani: n } = all, T = this.starts[6] + t, P = this.P, p = P.gudiya, full = this.when(6, 'full', lang), w = out.water, turnAt = Math.min(N + 0.25, Math.max(full + 0.1, this.mine(6, 'tap') ?? 99)), shut = smooth((t - turnAt) / 0.85), fill = clamp01(mix(0.30, 1, clamp01((t + 0.2) / (full - 0.45)))), over = after(t, full - 0.35, 0.8) * (1 - after(t, turnAt + 0.7, 1.4)), S0 = BALTI.stone, B = [NAL.mouth[0], S0, NAL.mouth[2] + 0.045]; w.handle = 1 - shut; w.open = 1 - smooth((t - turnAt - 0.1) / 0.8); w.over = over; const top = S0 + BALTI.floor + (BALTI.high - BALTI.floor + 0.004) * fill; w.floor = top; const last = turnAt + 1.35, hit = last + Math.sqrt((2 * (NAL.mouth[1] - top)) / 9.8);
    w.bucket = { at: B, fill, strike: w.open, spot: [0, -0.045], rings: [[0, -0.045, t - hit < 0 ? 9 : t - hit], [0, -0.045, t - hit - 0.12 < 0 ? 9 : t - hit - 0.12]], shake: 0.12 + 0.35 * w.open, mirror: 1, down: -1 }; if (w.open > 0.03) out.splashes.push({ at: [NAL.mouth[0], top + 0.002, NAL.mouth[2]], much: w.open, wide: 0.085, high: 0.085, size: 0.0050, many: 26 }); if (t > turnAt + 0.95 && t < last) out.drops.push([[NAL.mouth[0], NAL.mouth[1] - 0.004 - 0.007 * smooth((t - turnAt - 0.95) / 0.4), NAL.mouth[2]], 0.0082 * smooth((t - turnAt - 0.9) / 0.4), [0, 1, 0], 0.15]); if (t >= last && t < hit) out.drops.push([[NAL.mouth[0], NAL.mouth[1] - 0.011 - 4.9 * (t - last) ** 2, NAL.mouth[2]], 0.0082, [0, 1, 0], 0.25]); out.crown = t > hit ? { at: [NAL.mouth[0], top, NAL.mouth[2]], q: t - hit } : null;
    const run = clamp01((t - full + 0.2) / 3.0); w.pool = [0.5, -2.52 + 0.10 * run, 0.16 + 0.42 * run ** 0.6, run]; w.pool2 = [0.5, -2.02, 0.05 + 0.62 * clamp01(run * 1.4 - 0.4) ** 0.6, clamp01(run * 1.4 - 0.4)]; w.foot = over;
    const close = after(t, N - 0.55, 0.6) * (1 - after(t, turnAt + 1.2, 0.7)), oh = during(t, full - 0.1, N + 0.6, 0.25, 0.5), joy = after(t, last + 0.2, 0.5); g.arms[0].push([close, () => { const [a] = this.nal.ends(1 - shut), e = a[0] < NAL.handle[0] ? a : this.nal.ends(1 - shut)[1]; return lay(p, [mix(e[0], NAL.handle[0], 0.25), NAL.handle[1] + 0.012, mix(e[2], NAL.handle[2], 0.25)], [0, 1, 0.1], [0.9, -0.1, 0.15 - 0.5 * shut], { hand: HANDS.hold, reach: 0.5, gap: -0.008, elbow: [-0.3, -1, 0.4] }); }]); g.arms[1].push([oh * (1 - joy), () => HAATH.show(P.gudiya, 1, P.gudiya.toOwn([0.5, 0.45, -2.5]), 0.8)], [joy, HAATH.thumb(P.gudiya, 1)]); g.arms[0].push([joy, HAATH.near(P.gudiya, 0)]); g.lean = 0.06 * close; g.bow = 0.16 * close; g.gaze = eyesTo(t, [[0, [0.5, 0.45, -2.6]], [full, [0.5, 0.45, -2.6]], [N - 0.5, NAL.handle], [last, [0.5, 0.6, -2.62]], [hit + 0.2, [0.5, 0.45, -2.62]], [hit + 0.8, C]]); g.face.oh = 0.6 * oh * (1 - close); g.face.browUp = 0.15 + 0.7 * oh; g.face.laugh = 0.8 * joy; g.face.smile = 0.7;
    c.gaze = eyesTo(t, [[0, [0.62, 0.52, -1.9]], [full + 0.4, [0.62, 0.48, -1.9]], [N - 0.2, [0.80, 0.85, -2.0]], [N + 0.8, to('gudiya')], [hit + 0.5, C]]); c.face.oh = 0.35 * oh; c.face.browUp = 0.2 + 0.8 * oh; c.face.laugh = 0.8 * joy; c.arms[1].push([during(t, full, N + 0.5, 0.35), () => HAATH.show(P.chhotu, 1, P.chhotu.toOwn([0.83, 0.85, -2.8]), 0.8)]); for (const i of [0, 1]) c.arms[i].push([joy, HAATH.clap(P.chhotu, i, t)]); c.sink = 0.02 * joy * (0.5 - 0.5 * Math.cos(t * 12)); n.here = false; n.gaze = c.gaze; n.face.browUp = 0.2 + 0.5 * oh; n.face.laugh = 0.6 * joy; for (const i of [0, 1]) n.arms[i].push([1, HAATH.fold(P.nani, i)]); n.arms[0].push([during(t, full + 0.3, N + 0.8, 0.4), () => HAATH.show(P.nani, 0, P.nani.toOwn([0.83, 0.85, -2.8]), 0.85)]);
    out.drop = this.floats(t, [[0, [0.62, 1.15, -2.52], 0.072], [99, [0.62, 1.15, -2.52], 0.072]], T, { to: t < hit ? [0.5, 0.45, -2.6] : C, laugh: during(t, hit, 99, 0.3), glad: t > hit + 0.5 && t < hit + 1.6 ? 1 : 0, wob: 0.6 * oh }); void STAND;
  }
}
export { blend };
