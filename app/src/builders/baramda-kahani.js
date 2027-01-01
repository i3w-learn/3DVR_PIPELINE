/**
 * THE STORY of "Top, middle, bottom; before, after, between" (baramda.js): what the cat, the boy, the two pairs, the boards and the boats do in each step, second by
 * second. Every act hangs on the moment when its word is spoken in the language that is heard (tools/build/topmiddle-times.json).
 *
 * `tell(i, t, lang)` is a plain sum of step and second: it remembers nothing. What is taught is written only here, and once: which thing is on which board
 * (`HOME`), and which boat is the answer (`ANSWER`); tools/check/topmiddle.js asks this file. Registers nothing.
 */
import { BED, BIG, FLOOR, LIES, SEAT, TOP } from './baramda-billi.js';
import { calm } from './baramda-bachcha.js';
import { HANDS } from './baramda-tan.js';
import { as, loaf, standing } from './baramda-chaal.js';
import { HAATH } from './baramda-haath.js';
import { after, blend, clamp01, during, mix, smooth, track } from './baramda-jan.js';
import { Chaal } from './baramda-kadam.js';
import { ROW } from './baramda-naav.js';
import { INDEX } from './baramda-shabd.js';
import { BOARDS, onBoard } from './baramda-taak.js';

export const ACTS = ['hello', 'top', 'middle', 'bottom', 'all', 'boats', 'before', 'after', 'between', 'bye'];
/** Which board each lives on (0 the top one), and which boat (0 to 2, from the left) answers each question. */
export const HOME = { cat: 0, chappals: 1, shoes: 2 }, ANSWER = { before: 0, after: 2, between: 1 };
/** Steps that begin somewhere else: the place changes behind a pale soft veil, and nothing is mixed out of the step before. */
export const CUT = { 5: true, 9: true }, BLINK = 0.08;
/** How large the shoes are, how far each stands from the middle of the pair, and how both are turned aside, so that their length and their straps are seen. */
export const SIZE = 1.26, HALF = 0.073, TOE = -0.44;
const child = 'child', Q = () => new THREE.Quaternion(), turnOf = (x, y, z = 0) => Q().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
/** Where he stands: beside the shelf; at its right side, his face to us; stepped back; nearer again while the child is asked; at the shoes; on the jetty by the boats; at the end. */
const A = [1.41, 0.0, -0.34], AT = [0.58, -0.075, -0.46], BY = [0.92, 0.02, -0.36], NEAR = [0.70, 0.02, -0.26], PICK = [1.48, -0.27, 0.72], J = [ROW.x + 2.97, ROW.z + 0.28, -0.42], END = [0.80, 0.02, -0.55];
/** How far down he goes for the middle board, for the bottom one and to the floor; how he leans then. */
export const BEND = { sink: [0.03, 0.315, 0.28], lean: [0.02, 0.30, 0.30], bow: [0.02, 0.08, 0.20] }, SPOTS = { AT, PICK };
/** The shoes wait here until he takes them: on the far side of him, clear of the cat. */
export const WAIT = { at: [1.68, 0.002, -0.08], yaw: 0 };
/** Where two fingers take a pair, in its own space. */
const LOOP = { chappals: [0, 0.050, 0.012], shoes: [0, 0.052, -0.052] }, FINGERS = 0.098;
const WAYS = [[], [{ from: 6.7, to: 8.6, at: AT, via: [[0.92, 0.20]], n: 5 }], [{ from: 'w+1.2', to: 'w+2.2', at: BY, n: 4, back: true }, { from: 5.0, to: 5.85, at: PICK, n: 3 }, { from: 7.2, to: 8.7, at: AT, via: [[0.92, 0.18]], n: 5 }], [{ from: 'w+1.4', to: 'w+2.4', at: BY, n: 4, back: true }], [{ from: 6.7, to: 7.9, at: NEAR, n: 4 }], [], [], [], [], []];
const FROM = [A, A, AT, AT, BY, J, J, J, J, END];

export class Kahani {
  constructor(plan, boy, cat) { this.plan = plan; this.boy = boy; this.cat = cat; this.ways = {}; }
  times(i, lang) { const T = this.plan.steps[i].times; return T[lang] ?? T.en; }
  way(i, lang) { const k = `${lang}${i}`; return (this.ways[k] ??= new Chaal(FROM[i], WAYS[i].map((w) => { const sec = (v) => (typeof v === 'number' ? v : this.times(i, lang).word[0] + Number(v.slice(1))); return { ...w, from: sec(w.from), to: sec(w.to) }; }), { half: 0.068, foot: 0.185, high: 0.05 })); }

  /** `game`: for each round of this step from when it is asked and when it was won (baramda-khel.js), or none. */
  tell(i, t, lang, game = null) {
    const T = this.times(i, lang), boy = calm(1, t, this.way(i, lang).at(t)), out = { boy, T, lit: [0, 0, 0], words: PLACELESS(), boats: [0, 1, 2].map(() => ({ ahead: 0, rock: 0, lit: 0 })), seen: i >= 5, rings: [], cat: null, chappals: null, shoes: null, game, where: { chappals: i < 2 ? 'hand' : 'shelf', shoes: i < 3 ? 'floor' : 'shelf' }, /* how firmly each hangs in his hand: then it goes where the hand really is */ held: { chappals: i < 2 ? 1 : 0, shoes: 0 } }; out.shelf = i < 5 || i === 9;
    this[ACTS[i]](t, out, T, boy); if (game) this.plays(t, out, boy, game, i); return out;
  }
  /** While a card is to be chosen the answer is not lit and not written: he wonders and looks at the child; when it is found it lights again, and he laughs. */
  plays(t, out, s, game, i) {
    const asked = Math.max(...game.map((g) => during2(t, g.from, g.won))), last = game.at(-1), over = last.won < Infinity ? after(t, last.won, 0.4) : 0, joy = Math.max(...game.map((g) => during(t, g.won + 0.1, g.won + 2.3, 0.35))), no = Math.max(...game.map((g) => during(t, g.wrong + 0.1, g.wrong + 1.3, 0.25))), away = after(t, game[0].from, 0.4) * (1 - over);
    if (i === 4) { [0, 1, 2].forEach((n) => { const r = [0, null, 1][n], g = r === null ? null : game[r], mine = g ? after(t, g.won, 0.35) : 0, back = after(t, last.won + 3.35, 0.4); out.lit[n] = out.lit[n] * (1 - away) + 0.30 * away * mine + 0.70 * (g ? during(t, g.won, g.won + 2.2, 0.3) : 0); out.words[n].gone = Math.min(after(t, game[0].from, 0.35), 1 - back); }); const g = game[1]; out.shoes = this.both(this.onShelf('shoes'), [0, 1].map((n) => 0.030 * (hop(t, g.won + 0.2 + 0.12 * n) + hop(t, this.shoesAt + 0.05 + 0.12 * n)))); out.cat.eyes = { ...out.cat.eyes, happy: Math.max(out.cat.eyes.happy, 0.8 * during(t, game[0].won + 0.1, game[0].won + 2, 0.3)) }; }
    else { const g = game[0], w = g.won < Infinity ? after(t, g.won, 0.4) : 0; out.boats.forEach((b) => { b.lit *= 1 - away; b.ahead *= 1 - away; }); const n = ANSWER[ACTS[i]], b = out.boats[n]; b.rock += swingAt(t, g.won + 0.1, 0.6); if (w) { b.lit = Math.max(b.lit, w); b.ahead = Math.max(b.ahead, (n === 1 ? 0.21 : 0.30) * w); } const word = out.words[INDEX[ACTS[i]]]; word.gone = after(t, g.from, 0.35) * (1 - after(t, g.won + 3.35, 0.35)); word.beat = Math.max(word.beat, during(t, g.won + 3.5, g.won + 4.3, 0.2)); if (w) out.rings.push([ROW.x + (n - 1) * ROW.gap, ROW.z + 0.3, t - g.won - 0.1, 1.0]); }
    s.gaze = { mixed: [s.gaze, child, Math.max(asked, joy) * 0.9] }; s.face.browUp += 0.5 * asked * (1 - no); s.roll += 0.07 * asked * Math.sin((t - game[0].from) * 0.9) + 0.09 * no * Math.sin(t * 7); s.face.laugh = Math.max(s.face.laugh * (1 - asked), 0.85 * joy); s.face.smile = 0.9; s.nod = (s.nod ?? 0) - 0.05 * joy * Math.sin(t * 8);
    s.arms[0].push([joy, () => HAATH.come(this.boy(), 0, t)]);
  }
  /* ---- the pairs ---- */
  /* A pair is told as one thing: { at: its middle, turn, gap: how far each shoe is from the middle }. */
  /** On its board. */
  onShelf(kind) { const b = HOME[kind]; return { at: onBoard(b, 0, 0.003, 0.170), turn: turnOf(BOARDS[b].lean, 0), gap: HALF }; }
  /** In his right hand while he stands or goes: it hangs at his side; at the shelf he holds it out before him (`ready`), clear of the boards. */
  inHand(kind, w, t) { const c = Math.cos(w.yaw), z = Math.sin(w.yaw), near = 1 - smooth((Math.hypot(w.x - AT[0], w.z - AT[1]) - 0.02) / 0.42), x = -mix(0.165, kind === 'shoes' ? -0.02 : 0.150, near), fore = mix(0.13, 0.355, near); return { at: [w.x + c * x + z * fore, mix(0.335, 0.52, near) - (w.low ?? 0) + 0.006 * Math.sin(t * 2.1) + (w.air ?? 0), w.z - z * x + c * fore], turn: turnOf(0, w.yaw * (1 - near)).multiply(turnOf(mix(0.42, 0.30, near), 0)), gap: 0.057, near }; }
  /** Where they wait on the floor. */
  onFloor() { return { at: WAIT.at, turn: turnOf(0, WAIT.yaw), gap: 0.068 }; }
  /** From one place to another in an arc; `via`: a place that draws the way to itself. */
  over(a, b, k, via = null) { const e = smooth(k), c = via ?? a.at.map((v, q) => (v + b.at[q]) / 2), u = 1 - e; return { at: a.at.map((v, q) => u * u * v + 2 * u * e * c[q] + e * e * b.at[q]), turn: a.turn.clone().slerp(b.turn, smooth((k - 0.35) / 0.6)), gap: mix(a.gap, b.gap, smooth((k - 0.7) / 0.3)) }; }
  /** Where each of the two shoes is; `hop`: how far one of them is off the ground; `sway`: how one rocks. */
  both(p, hop = [0, 0], sway = [0, 0]) { return [1, -1].map((s, n) => { const v = new THREE.Vector3(s * p.gap, hop[n], 0).applyQuaternion(p.turn); return { at: p.at.map((q, c) => q + v.getComponent(c)), turn: p.turn.clone().multiply(turnOf(-0.10 * Math.abs(sway[n]), TOE + 0.55 * sway[n], 0.30 * sway[n])) }; }); }
  /** The arm for a pair that is held: the fingers at its straps (or its heels), the wrist where it must be for that. `side` 0: the hand hangs over it; 1: it comes from the right, level. */
  hand(kind, pair, w, side = 0, fall = 0.34) { const c = Math.cos(w.yaw), z = Math.sin(w.yaw), near = pair.near ?? 1, d = new THREE.Vector3(mix(0.34 * near * z - 0.02 * c, -0.93, side), mix(-1, -fall, side), mix(0.34 * near * c + 0.02 * z, 0.02, side)).normalize(), l = LOOP[kind], f = new THREE.Vector3(l[0] + 0.040 * side, l[1] * SIZE, l[2] * SIZE).applyQuaternion(pair.turn), palm = new THREE.Vector3(mix(c, 0, side), mix(0, -1, side), mix(-z, 0.10, side)); return Object.assign(() => ({ room: true, at: [0, 1, 2].map((q) => pair.at[q] + f.getComponent(q) - d.getComponent(q) * FINGERS), along: d.toArray(), palm: palm.toArray(), hand: HANDS.grasp, elbow: [-0.75, -0.75, -0.25] }), { holds: kind }); }
  /** He puts a pair on its board, from the right side of the shelf: his face stays beside it, only his hand and his forearm come over the board. `from`: when he begins; `down`: when it lies. */
  puts(kind, t, from, down, w, s, { deep = 0 } = {}) {
    const low = during(t, from - 0.1, down + 0.85, 0.55), D = (q) => BEND[q][deep]; w.low = 0; s.sink += D('sink') * low; s.lean += D('lean') * low; s.bow += D('bow') * low; const to = this.onShelf(kind), k = clamp01((t - from) / Math.max(0.3, down - from)), pair = this.over(this.inHand(kind, w, t), to, k, deep ? [0.12, 0.20, 0.17] : [0.10, 0.66, 0.02]), side = smooth((k - 0.10) / 0.75), away = after(t, down + 0.12, 0.45); pair.near = 1;
    /* the hand lets go, goes back out the way it came, level over the board, and only then comes down */ const out = { ...to, at: [to.at[0] + 0.30 * after(t, down + 0.10, 0.40), to.at[1] + 0.05 * away, to.at[2] + 0.02 * away], near: 1 }; s.arms = [[[deep ? low : 0, () => this.knee(0)]], [[1 - after(t, down + 0.42, 0.40), this.hand(kind, t > down ? out : pair, w, side, deep ? 0.42 : 0.30)]]]; return this.both(pair);
  }
  knee(i) { const h = this.boy().info, s = i ? -1 : 1; return { own: true, at: [s * (h.hx + 0.070), h.knee - 0.075, 0.190], along: [-s * 0.10, -0.45, 1], palm: [0, -1, -0.2], elbow: [s, -0.1, -0.6], hand: HANDS.flat }; }
  /* ---- the cat ---- */
  /** A place in the set, in the cat's own space (for a paw). */
  own(p, [x, y, z]) { const dx = (x - p.x) / BIG, dz = (z - p.z) / BIG, c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [dx * c - dz * s, (y - p.y) / BIG, dx * s + dz * c]; }
  /** On the top she sits and looks; `lie`: she turns along the board and lies down, one fore paw under her chin and one hanging over the edge, her tail down at the end of it. `paw`: that paw goes to the chappal below. */
  onTop(t, { sit = 1, lie = 0, look = child, paw = 0, sleep = 0, purr = 0.3, sly = 0 } = {}) {
    const { cat } = this; if (!cat.built) return null; const go = smooth(lie / 0.5); let p = cat.rest({ x: mix(SEAT[0], BED[0], go), y: SEAT[1], z: mix(SEAT[2], BED[2], go) }); p = cat.turns(p, clamp01(lie / 0.5), 0.10, LIES); p.tail = [mix(1.1, 0.4, go), 0]; if (sit > 0) p = cat.sits(p, sit); const down = clamp01((lie - 0.42) / 0.58); if (down > 0) p = loaf(p, cat.home, down, 0.112, 0.42);
    if (down > 0) { p.feet = p.feet.map((f) => [...f]); const d = smooth((down - 0.5) / 0.5), to = this.own(p, [mix(0.040, 0.072, paw), TOP - mix(0.085, 0.158, paw), mix(0.045, -0.012, paw) + 0.05 * Math.sin(Math.PI * d)]), f = p.feet[1]; [0, 1, 2].forEach((q) => { f[q] = mix(f[q], to[q], d); }); f[4] = mix(f[4], mix(0.95, 0.25, paw), d); p.hang = down; p.neck = [-0.30 * down, p.neck[1] + 0.02 * down]; p.roll -= 0.16 * paw * d; }
    p.wag = 0.8; p.smile = 1; p.eyes = { ...p.eyes, wide: 0.55 * sly, happy: 0.30 * purr, lid: Math.max(p.eyes.lid * (1 - sly), 0.92 * sleep) }; if (sleep > 0) { p.neck = [mix(p.neck[0], 0.05, sleep), p.neck[1] + 0.66 * sleep]; p.head = [0.10 * sleep, p.head[1] + 0.12 * sleep, 0.14 * sleep]; p.look = null; return p; } p.lookTo = look; return p;
  }

  /* 1: the boy comes from the wet stage with his chappals; the shelf is bare; its three boards are named from the top down; she looks up at the top one. */
  hello(t, out, T, s) {
    const [a, b, c] = T.word, w = s.way, { cat } = this; [a, b, c].forEach((at, n) => { out.lit[n] = during(t, at - 0.12, n < 2 ? [b, c][n] + 0.05 : c + 0.95, 0.22) + 0.85 * during(t, c + 1.0, 60, 0.5); out.words[n] = { from: at - 0.12, beat: during(t, at - 0.1, at + 0.55, 0.2) }; });
    const hi = during(t, 0.05, 2.1, 0.35), up = during(t, a - 0.45, c + 1.0, 0.4), to = [0.1, mix(mix(TOP, 0.52, after(t, b - 0.15, 0.3)), 0.2, after(t, c - 0.15, 0.3)), -0.1], glad = during(t, c + 0.9, c + 2.3, 0.4);
    s.gaze = { mixed: [child, to, up] }; s.face.laugh = 0.7 * hi + 0.6 * glad; s.face.smile = 0.85; s.face.browUp += 0.3 * up; s.roll += 0.05 * hi * Math.sin(t * 5); s.tilt = -0.04 * up;
    const pair = this.inHand('chappals', w, t); out.chappals = this.both(pair); s.arms = [[[hi, () => HAATH.wave(this.boy(), 0, t)]], [[1, this.hand('chappals', pair, w)]]]; out.shoes = this.both(this.onFloor());
    if (cat.built) { let p = cat.rest({ x: FLOOR[0], y: 0, z: FLOOR[2] }); const rise = after(t, T.end + 0.35, 0.7), go = clamp01((t - T.end - 0.7) / 1.05); p = cat.turns(p, go, -0.30, cat.yaw); if (rise < 1) p = cat.sits(p, 1 - rise); p.lookTo = { mixed: [{ mixed: [child, [0.0, TOP + 0.1, -0.15], during(t, a - 0.2, a + 1.2, 0.35)] }, [0.0, TOP + 0.1, -0.15], after(t, T.end + 0.1, 0.4)] }; p.wag = 0.9; out.cat = p; }
  }
  /* 2: she crouches, springs, lands on the top, turns round to us and sits: hers. He is astonished, and laughs. */
  top(t, out, T, s) {
    const { cat } = this, j = T.go, [a, b] = T.word, land = j + 0.72, w = s.way; out.lit[0] = 0.55 * during(t, a - 0.15, 60, 0.3) + 0.45 * (during(t, a - 0.12, a + 0.9, 0.2) + during(t, b - 0.12, b + 1.0, 0.2)); out.words[0] = { from: a - 0.12, beat: during(t, a - 0.1, a + 0.5, 0.2) + during(t, b - 0.1, b + 0.6, 0.2) };
    if (cat.built) { let p = cat.rest(); if (t < j + 1.12) p = cat.leapUp(p, t - j); else { const k = clamp01((t - j - 1.12) / 0.95), sat = after(t, j + 1.95, 0.75); p = cat.leapUp(p, 9); p = cat.turns({ ...p, tail: [mix(1.5, 1.2, k), 0] }, k); p.eyes = cat.rest().eyes; if (sat > 0) p = blend2(p, this.onTop(t, { purr: during(t, b, 60, 0.5) }), sat); p.lookTo = child; p.lookMuch = after(t, j + 1.5, 0.6); } out.cat = p; }
    const oh = during(t, j + 0.05, land + 0.75, 0.2), joy = after(t, land + 0.6, 0.45), at = [mix(FLOOR[0], 0, after(t, j, 0.6)), mix(0.3, 1.2, after(t, j, 0.5)), 0]; s.gaze = { mixed: [at, child, during(t, a + 0.7, 5.2, 0.4)] }; s.face.oh = 0.75 * oh; s.face.wide = 0.6 * oh; s.face.browUp += 0.7 * oh; s.face.laugh = 0.85 * joy * (1 - after(t, Math.max(land + 2.4, b + 1.2), 0.5)); s.face.smile = 0.85; s.lean = -0.05 * oh; s.tilt = 0.05 * joy * Math.sin(t * 4) * (1 - after(t, 5, 0.4));
    const pair = this.inHand('chappals', w, t); out.chappals = this.both(pair); s.arms = [[], [[1, this.hand('chappals', pair, w)]]]; out.shoes = this.both(this.onFloor());
  }
  /* 3: the chappals go on the middle board; from above she fishes for them with a paw, and he wags his finger, laughing. Then he fetches the shoes. */
  middle(t, out, T, s) {
    const [a, b] = T.word, w = s.way, down = Math.max(0.85, Math.min(a, T.go + 0.25)), put = down; out.chappals = this.puts('chappals', t, Math.min(0.10, down - 0.8), down, w, s); const named = Math.max(a - 0.1, down - 0.1); out.lit[1] = 0.55 * during(t, named, 60, 0.3) + 0.45 * (during(t, named, a + 1.0, 0.2) + during(t, b - 0.12, b + 1.0, 0.2)); out.words[1] = { from: named, beat: during(t, a - 0.1, a + 0.5, 0.2) + during(t, b - 0.1, b + 0.6, 0.2) };
    /* once she reaches down and taps a chappal: it rocks and lies again as it lay; then she has done nothing at all */
    const tap = put + 1.35, lower = after(t, tap - 0.45, 0.42) * (1 - after(t, tap + 0.06, 0.40)), sly = during(t, tap + 0.35, tap + 2.3, 0.3), rock = t < tap ? 0 : Math.sin((t - tap) * 12) * Math.exp(-(t - tap) * 2.4) * (1 - smooth((t - tap - 1.6) / 0.5)); if (rock) out.chappals = this.both(this.onShelf('chappals'), [0, 0], [rock, 0]);
    out.cat = this.onTop(t, { sit: 1 - after(t, 0.15, 0.45), lie: after(t, 0.35, 1.45), paw: lower, sly, look: { mixed: [child, { mixed: [[0.09, 0.56, 0.0], [0.62, 1.25, 0.9], sly * (1 - after(t, tap + 1.2, 0.4))] }, during(t, 0.7, tap + 1.4, 0.35)] }, purr: after(t, 5, 0.6) });
    out.where.chappals = t < down ? 'hand' : 'shelf'; out.held.chappals = 1 - after(t, down - 0.45, 0.35); if (t > 5.7) out.where.shoes = 'hand'; const see = after(t, put + 0.8, 0.4), no = during(t, put + 2.1, put + 3.9, 0.35), us = during(t, b - 0.1, b + 1.4, 0.4); s.gaze = { mixed: [{ mixed: [[0.05, 0.58, -0.05], [0.12, 0.95, -0.05], see * (1 - after(t, put + 3.6, 0.4))] }, child, Math.max(us * 0.95, after(t, put + 3.4, 0.4) * (1 - after(t, 5.8, 0.4)))] }; s.face.smile = 0.85; s.face.laugh = 0.8 * during(t, tap + 0.5, tap + 2.9, 0.3); s.face.oh = 0.45 * during(t, tap - 0.05, tap + 0.45, 0.15); s.face.browUp += 0.5 * during(t, tap - 0.05, tap + 1.2, 0.2); s.arms[1].push([no, () => { const h = HAATH.wave(this.boy(), 1, 0); return { ...h, at: [h.at[0] - 0.05, h.at[1] - 0.12, h.at[2] + 0.02], along: [-0.36 * Math.sin(t * 8.5), 1, 0.12], palm: [0, -0.05, 1], hand: this.finger }; }]);
    this.fetch(t, out, s, 5.9, 6.5);
  }
  /** Down to the shoes on the floor, and up with one in each hand. */
  fetch(t, out, s, down, take) {
    const w = s.way, k = during(t, down - 0.25, take + 0.75, 0.6), lift = after(t, take + 0.05, 0.75); out.held.shoes = lift; s.sink += BEND.sink[2] * k; s.lean += BEND.lean[2] * k; s.bow += BEND.bow[2] * k; const pair = this.over(this.onFloor(), this.inHand('shoes', w, t), lift), g = after(t, down, take - down); pair.near = mix(0.2, this.inHand('shoes', w, t).near, lift); out.shoes = this.both(pair); s.arms[1].push([g, this.hand('shoes', pair, w)]); s.arms[0].push([k, () => this.knee(0)]); s.gaze = { mixed: [s.gaze, WAIT.at, during(t, down - 0.4, take + 0.3, 0.35)] };
  }
  /* 4: the shoes go on the bottom board: he goes down on his heels for it. */
  bottom(t, out, T, s) {
    const [a, b] = T.word, w = s.way, down = Math.max(0.95, Math.min(a, T.go + 0.4)), put = down; out.shoes = this.puts('shoes', t, 0.02, down, w, s, { deep: 1 }); out.chappals = this.both(this.onShelf('chappals')); const named = Math.max(a - 0.1, down - 0.1); out.lit[2] = 0.55 * during(t, named, 60, 0.3) + 0.45 * (during(t, named, a + 1.0, 0.2) + during(t, b - 0.12, b + 1.0, 0.2)); out.words[2] = { from: named, beat: during(t, a - 0.1, a + 0.5, 0.2) + during(t, b - 0.1, b + 0.6, 0.2) };
    if (t < down + 0.15) out.where.shoes = 'hand'; out.held.shoes = 1 - after(t, down - 0.45, 0.35); out.cat = this.onTop(t, { sit: 0, lie: 1, look: { mixed: [child, [0.3, 0.3, 0.2], during(t, 0.2, put + 1.2, 0.5)] }, purr: after(t, put + 1.5, 0.6) }); const joy = after(t, put + 1.6, 0.45); s.gaze = { mixed: [[0.05, 0.2, 0], child, joy] }; s.face.smile = 0.9; s.face.laugh = 0.8 * joy * (1 - after(t, Math.max(put + 3.6, b + 1.2), 0.5)); const proud = during(t, put + 2.2, 7.4, 0.45); s.arms[1].push([proud, () => HAATH.show(this.boy(), 1, this.boy().toOwn([0.1, 0.30, -0.1]))]); s.tilt = 0.04 * proud;
  }
  /* 5: each of the three is named with its board; all three words stand there together. */
  all(t, out, T, s) {
    const { thing, word } = T; this.shoesAt = thing[2]; const ends = [thing[1] - 0.05, thing[2] - 0.05, word[2] + 1.6]; word.forEach((at, n) => { out.lit[n] = 0.30 * after(t, thing[n] - 0.1, 0.25) + 0.70 * during(t, thing[n] - 0.1, ends[n], 0.25); out.words[n] = { from: n ? -1 : -1, beat: during(t, at - 0.1, at + 0.6, 0.2) }; }); out.chappals = this.both(this.onShelf('chappals'), [0, 1].map((n) => 0.030 * hop(t, thing[1] + 0.05 + 0.12 * n))); out.shoes = this.both(this.onShelf('shoes'), [0, 1].map((n) => 0.030 * hop(t, thing[2] + 0.05 + 0.12 * n)));
    const mine = during(t, thing[0] - 0.1, thing[1], 0.3); out.cat = this.onTop(t, { sit: 0, lie: 1, look: { mixed: [child, [0.05, 0.5, 0.05], during(t, thing[1], ends[2] - 0.6, 0.4)] }, purr: Math.max(mine, after(t, 7, 0.6)), sly: 0.4 * mine });
    const y = mix(mix(TOP + 0.08, 0.55, after(t, thing[1] - 0.2, 0.4)), 0.22, after(t, thing[2] - 0.2, 0.4)), on = during(t, thing[0] - 0.35, ends[2], 0.4), joy = after(t, ends[2] - 0.2, 0.5); s.gaze = { mixed: [child, [0.05, y, -0.1], on * 0.9] }; s.arms[1].push([on, () => HAATH.show(this.boy(), 1, this.boy().toOwn([0.15, y, -0.1]))]); s.face.smile = 0.9; s.face.laugh = 0.75 * joy * (1 - after(t, ends[2] + 1.5, 0.5)); s.face.browUp += 0.25 * on;
  }
  /* ---- by the water ---- */
  /** All that is the same in steps 6 to 9: the shelf goes on standing as it was. */
  sea(t, out) { out.chappals = this.both(this.onShelf('chappals')); out.shoes = this.both(this.onShelf('shoes')); out.cat = this.onTop(t, { sit: 0, lie: 1, look: child, purr: 1 }); }
  points(s, k, x, y = 0.55) { s.arms[1].push([k, () => HAATH.show(this.boy(), 1, this.boy().toOwn([x, y, ROW.z]))]); }
  /* 6: three boats; he counts them from the left to the right, and the light runs along. */
  boats(t, out, T, s) {
    this.sea(t, out); const c = T.count, X = (n) => ROW.x + (n - 1) * ROW.gap, hi = during(t, 0.4, c[0] - 0.6, 0.4), on = during(t, c[0] - 0.55, c[2] + 0.9, 0.35), x = mix(mix(X(0), X(1), after(t, c[1] - 0.25, 0.3)), X(2), after(t, c[2] - 0.25, 0.3)), all = after(t, c[2] + 1.2, 0.5); c.forEach((at, n) => { out.boats[n] = { lit: during(t, at - 0.1, (c[n + 1] ?? at + 1.0) + 0.05, 0.18) + 0.35 * all, rock: swingAt(t, at, 0.5), ahead: 0.16 * during(t, at - 0.1, at + 0.75, 0.3) }; out.rings.push([X(n), ROW.z + 0.1, t - at, 0.9]); });
    s.gaze = { mixed: [child, [x, 0.5, ROW.z], Math.max(on, 0.0)] }; this.points(s, on, x); s.arms[0].push([hi, () => HAATH.come(this.boy(), 0, t)]); s.face.smile = 0.9; s.face.laugh = 0.55 * hi + 0.7 * all * (1 - after(t, c[2] + 2.8, 0.5)); s.face.browUp += 0.3 * on;
  }
  asks(t, out, T, s, which) {
    this.sea(t, out); const n = ANSWER[which], a = T.ans[0], X = (q) => ROW.x + (q - 1) * ROW.gap, back = after(t, Math.max(...T.word) + 1.3, 0.8), won = after(t, a - 0.1, 0.35), wonder = during(t, 0.2, a - 0.25, 0.35); for (const [num, at] of T.ref) { const b = out.boats[num - 4], end = at < a ? a - 0.1 : at + 1.1; b.lit = Math.max(b.lit, 0.55 * during(t, at - 0.1, end, 0.25)); b.rock += swingAt(t, at, 0.25); } const b = out.boats[n]; b.lit = Math.max(b.lit, won * (0.75 + 0.25 * during(t, a - 0.1, a + 1.2, 0.2))); b.ahead = (n === 1 ? 0.21 : 0.30) /* (the middle one has a boat on each side) */ * won * (1 - 0.35 * back); b.rock += swingAt(t, a, 0.6); out.rings.push([X(n), ROW.z + 0.3, t - a, 1.0], [X(n), ROW.z + 0.3, t - a - 0.6, 0.6]);
    out.words[INDEX[which]] = { from: a - 0.05, beat: T.word.slice(1).reduce((k, at) => k + during(t, at - 0.1, at + 0.7, 0.2), 0) + during(t, a, a + 0.5, 0.2) * 0.6 }; s.gaze = { mixed: [{ mixed: [[ROW.x, 0.5, ROW.z], child, during(t, 0.9, a - 0.3, 0.4) * 0.8] }, { mixed: [[X(n), 0.5, ROW.z], child, after(t, a + 1.9, 0.5)] }, won] }; this.points(s, during(t, a - 0.2, a + 2.4, 0.35), X(n)); s.face.browUp += 0.6 * wonder; s.face.oh = 0.15 * wonder; s.face.smile = 0.8; s.face.laugh = 0.8 * during(t, a, a + 1.6, 0.35); s.roll += 0.08 * wonder;
  }
  before(t, out, T, s) { this.asks(t, out, T, s, 'before'); }
  after(t, out, T, s) { this.asks(t, out, T, s, 'after'); }
  between(t, out, T, s) { this.asks(t, out, T, s, 'between'); }
  /* 10: shelf and boats together; each lights with its word; she is asleep on the top. */
  bye(t, out, T, s) {
    this.sea(t, out); const nap = after(t, T.done, 1.0); T.shelf.forEach((at, n) => { out.lit[n] = 0.3 * after(t, at, 0.3) + 0.7 * during(t, at - 0.1, at + 0.75, 0.2); out.words[n] = { from: at - 0.1, beat: during(t, at - 0.1, at + 0.5, 0.2) }; }); ['before', 'after', 'between'].forEach((k, q) => { const n = ANSWER[k], at = T.sea[q]; out.words[INDEX[k]] = { from: at - 0.1, beat: during(t, at - 0.1, at + 0.5, 0.2) }; out.boats[n] = { lit: 0.3 * after(t, at, 0.3) + 0.7 * during(t, at - 0.1, at + 0.75, 0.2), rock: swingAt(t, at, 0.4), ahead: 0.1 * during(t, at, at + 0.8, 0.3) }; }); out.cat = this.onTop(t, { sit: 0, lie: 1, sleep: nap, purr: 1 }); const bye = during(t, 0.2, 2.2, 0.35) + during(t, T.done, 60, 0.4); s.arms[1].push([bye, () => HAATH.wave(this.boy(), 1, t)]); s.face.smile = 0.9; s.face.laugh = 0.75 * (during(t, 0.2, 1.5, 0.35) + during(t, T.done, T.done + 1.5, 0.35)); s.gaze = child;
  }
}
const during2 = (t, from, till) => after(t, from, 0.4) * (till < Infinity ? 1 - after(t, till, 0.3) : 1);
const PLACELESS = () => [null, null, null, null, null, null];
const hop = (t, at) => { const k = clamp01((t - at) / 0.42); return 4 * k * (1 - k); }, swingAt = (t, at, much) => (t < at ? 0 : much * Math.sin((t - at) * 4.4) * Math.exp(-(t - at) * 1.1));
/** Two poses of the cat, `k` from the one to the other. */
export function blend2(a, b, k) { if (k <= 0) return a; if (k >= 1) return b; const m = (p, q) => (typeof p === 'number' && typeof q === 'number' ? mix(p, q, k) : Array.isArray(p) && Array.isArray(q) ? p.map((v, i) => m(v, q[i])) : p && q && typeof p === 'object' && typeof q === 'object' ? Object.fromEntries(Object.keys(p).map((n) => [n, m(p[n], q[n])])) : k < 0.5 ? p : q), out = m(a, b); out.yaw = a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * k; out.lookTo = b.lookTo ?? a.lookTo; return out; }
void as; void standing; void track; void blend; void BIG;
