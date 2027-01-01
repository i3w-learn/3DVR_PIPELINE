/**
 * What Hathi Raja does in each step (gajraj.js): where he goes, what he looks at, what his trunk, his ears and his face
 * do. `Raja.pose(i, t, clock)` gives the numbers for gajraj-chaal.js. He goes by the beat of the song: a fore foot on
 * every big drum, the bells of a hind foot between; the trunk swings over two beats, and its tip comes last.
 */
import { REST, SIZE, between, feet, gait, landed, shaped, TRUNK } from './gajraj-chaal.js';
import { LEADS } from './gajraj-kids.js';
import { LONG } from './gajraj-chhua.js';
import { ALL, BYE, ON, SIT, bumps, sits } from './gajraj-katha.js';
import { Mehman } from './gajraj-mehman.js';
import { along, after, clamp, clamp01, during, mix, nudge, smooth, speed } from './gajraj-stuff.js';

const PI = Math.PI;
/** When he sits down his feet stay where they stand, and his hips go back so far, in metres. */
const BACK = 0.68;
/** While the three cards stand he carries his trunk rolled up a little, so that it never hangs before a card; before his own chest, away from the boy (`side`); in step 3, where she asks what he swings, he goes on swinging it. `up` as in TRUNK. */
const CLEAR = { march: { up: [0, 0.02, 0.22, 0.34, 0.24], side: [-0.05, -0.05, -0.04, -0.02, 0] }, swing: { up: [0, 0.12, 0.34, 0.42, 0.26], swings: 0.62 }, eat: { up: [0, 0.02, 0.32, 0.46, 0.26], side: [-0.07, -0.07, -0.05, -0.02, 0] }, creak: { up: [0, 0.04, 0.10, 0.14, 0.12] } };
/** A foot that was touched comes down so many seconds later. */
const STAMP = 0.5;
/** Where he stops at the end of each act. */
/** Half-way up or down the trunk is rolled in, as an elephant lifts it: stretched, its tip would sweep past the child's face. */
const rolled = (l) => { const k = 4 * l * (1 - l); return [-0.14 * k, -0.12 * k, 0.16 * k, 0.60 * k, 0.70 * k]; };
export const STOPS = { hello: [-0.42, -3.62, 0.30], march: [-0.15, -3.56, 0.55], swing: [0, -3.52, 0.06], home: [-0.10, -3.56, 0.62], eat: [0.18, -3.55, 0.80], sit: [0.42, -3.464, -1.20], sings: [0.50, -3.20, -0.62] };
/** His ways, in beats of the step. */
export const WAYS = {
  hello: along([[-2, -1.98, -5.62, 1.02], [2, -1.50, -5.24, 0.86], [6, -1.08, -4.76, 0.66], [10, -0.76, -4.26, 0.48], [14, -0.52, -3.82, 0.36], [17, ...STOPS.hello]]),
  march: along([[0, ...STOPS.hello], [2.2, -0.36, -3.60, 0.38], [5, -0.24, -3.60, 0.50], [8, -0.18, -3.58, 0.54], [11.5, ...STOPS.march]]),
  swing: along([[0, ...STOPS.march], [2.4, -0.05, -3.57, 0.24], [4.8, ...STOPS.swing]]),
  home: along([[0, ...STOPS.swing], [5.6, ...STOPS.swing], [8.5, -0.02, -3.52, 0.28], [12.5, ...STOPS.home]]),
  eat: along([[0, ...STOPS.home], [3.6, ...STOPS.eat]]),
  sit: along([[0, ...STOPS.eat], [SIT.turns, ...STOPS.eat], [SIT.turned, ...STOPS.sit]]),
  creak: along([[0, ...STOPS.sit], [1, ...STOPS.sit]]),
  together: along([[ALL.stands - 1.6, ...STOPS.sit], [4.4, ...STOPS.sings], [ALL.turns, ...STOPS.sings], [39.6, ...STOPS.sit], [68.8, ...STOPS.sit], [72.2, ...STOPS.sings], [ALL.turns + 64, ...STOPS.sings], [103.6, ...STOPS.sit]]),
  bye: along([[(BYE.stands - 0.9) / 0.44, ...STOPS.sit], [(BYE.stands + 0.6) / 0.44, ...STOPS.sings], [BYE.goes / 0.44, ...STOPS.sings], [(BYE.goes + 1.6) / 0.44, 0.32, -3.72, -1.60], [(BYE.goes + 3.2) / 0.44, 0.06, -4.36, -2.05], [(BYE.goes + 5.4) / 0.44, 0.02, -4.46, -1.90], [(BYE.goes + 7.0) / 0.44, -0.60, -5.45, -2.55], [(BYE.goes + 9.0) / 0.44, -1.9, -7.0, -2.25]]),
  stay: along([[0, ...STOPS.home], [1, ...STOPS.home]]),
};
/** The eyes shut for a moment now and then, never both the same way as a doll's. */
const blinks = (c) => { let k = 0; for (const [every, at] of [[4.3, 1.1], [6.7, 4.9]]) k = Math.max(k, nudge(((c % every) + every) % every, at, 0.34)); return k; };
/** The ears fan slowly, twice, and rest. */
const fan = (c, own = 0) => { const s = (((c + own) % 3.9) + 3.9) % 3.9; return 0.10 + 0.05 * Math.sin(c * 0.8 + own) + 0.40 * nudge(s, 0.2, 1.05) + 0.30 * nudge(s, 1.15, 1.1); };
/** The five bends of the trunk, each a little later than the one above it. */
const follow = (of, t, lag = 0.06) => { const l = [0, 1, 2, 3, 4].map((i) => of(t - lag * i)); return { up: l.map((o, i) => o.up[i]), side: l.map((o, i) => o.side[i]) }; };

export class Raja {
  constructor(plan) { this.plan = plan; }
  way(step) { return WAYS[step.act] ?? WAYS.stay; }
  beat(step, t) { return (t - step.beat0) / step.beat; }
  /** How far he marches on the spot. */
  tramp(s, b) { return s.act === 'march' ? 0.75 * during(b, -0.4, 11.4, 1.2) : s.act === 'together' ? 0.75 * (during(b, 4, 12.4, 1.2) + during(b, 68, 76.4, 1.2)) : 0; }
  /** Everything about him at second `t` of step `i`. `eyes`: { child, girl, boy, … } places of the set he may look at. */
  pose(i, t, clock, eyes) {
    const s = this.plan.steps[i], way = this.way(s), b = this.beat(s, t), tramp = this.tramp(s, b), seated = sits(s.act, b), going = clamp01(speed(way, b) / 0.22), k = Math.max(going, tramp) * (1 - 0.85 * clamp01(seated)), g = gait(b, k), late = gait(b - 0.55, k), rest = 1 - k, w = (b / 4) * PI * 2;
    const act = (this[s.act] ?? this.stay).call(this, s, t, b, eyes), trunk = follow((u) => act.trunk(u), t, act.lag ?? 0.06), p = { ...REST, ...way(b) }, back = BACK * clamp01(seated / ON), h = act.head ?? [0, 0, 0], shut = Math.max(blinks(clock) * (act.calm ?? 1), act.shut ?? 0);
    const C = CLEAR[s.act], asks = this.asks?.(s) ?? Infinity, won = this.won?.(s) ?? Infinity, stand = C && t > asks - 0.3 ? after(t, asks - 0.3, 0.9) * (1 - after(t, s.act === 'eat' ? won - 0.1 : won + 0.9, 0.9)) * (1 - (act.hold?.[3] ?? 0)) : 0;
    if (stand > 0) { trunk.up = trunk.up.map((v, n) => v + stand * C.up[n]); if (C.side) trunk.side = trunk.side.map((v, n) => v + stand * C.side[n]); if (C.swings) trunk.side = trunk.side.map((v, n) => v + stand * C.swings * [0.052, 0.058, 0.060, 0.056, 0.060][n] * Math.sin((b * PI) / 2 - n * 0.28)); }
    p.x -= Math.sin(p.turn) * back; p.z -= Math.cos(p.turn) * back;
    // Standing he shifts his weight in the time of the song.
    const idle = Math.sin(w) * rest, f = [0, 1.9].map((o) => fan(clock, o) + (act.ears ?? 0)), f2 = [0, 1.9].map((o) => fan(clock - 0.14, o) + (act.ears ?? 0));
    Object.assign(p, {
      sit: seated, feet: feet(way, b, tramp), down: g.down + (act.down ?? 0), roll: g.roll + 0.012 * idle + (act.roll ?? 0), pitch: g.pitch + (act.pitch ?? 0), sway: g.sway + 0.022 * idle + (act.sway ?? 0), twist: g.twist + 0.010 * idle, breath: clock * 1.55,
      head: [g.nod + 0.020 * Math.sin(w * 2 + 0.7) * rest + h[0], h[1] - 0.02 * idle, g.shake * 0.8 - 0.03 * idle + h[2]], up: trunk.up, side: trunk.side.map((v, n) => v + k * 0.085 * (0.5 + 0.2 * n) * Math.sin(w - 0.9 - n * 0.45) + rest * 0.03 * Math.sin(w - n * 0.5)), finger: act.finger ?? 0.15 + 0.15 * Math.sin(clock * 2.3),
      ears: f, ears2: f2, tail: [0.30 * Math.sin(clock * 1.7) + 0.16 * Math.sin(clock * 2.9 + 1) + 0.2 * k * Math.sin(w), 0.10 + 0.05 * Math.sin(clock * 1.1)], flap: [-late.roll * 2.4 - 0.05 * k * Math.sin(w - 0.9), 0.05 * k * Math.sin(w * 2 - 1.4)], bell: [0.10 * k * Math.sin(w * 2 - 1.0), -late.roll * 3 - 0.10 * k * Math.sin(w - 1.1)], crown: 0.02 * k * Math.sin(w * 2 - 1.5) + (act.crown ?? 0),
      jaw: act.jaw ?? 0, smile: act.smile ?? 0.7, joy: act.joy ?? 0.15, wide: act.wide ?? 0.15, brow: act.brow ?? [0.1, 0.1], lids: [shut, shut], look: act.look ?? eyes.child, eyes: [0, 0], hold: act.hold ?? [0, 0.6, 0, 0], high: act.high ?? 0,
    }); if (s.act === 'together' && b > 113 && b < 121) this.chord(p, b); const B = bumps(s.act, b); if (B > 0) { p.flap = p.flap.map((v, n) => v + (n ? 0 : 0.14) * B * Math.sin(t * 17)); p.bell = [p.bell[0] + 0.4 * B * Math.sin(t * 15), p.bell[1]]; } if (this.chhua) this.answer(p, i, t, eyes); return p;
  }
  /**
   * What he does when a child touches him: always a glad look at the child, and the part that was touched answers.
   * Trunk: it reaches out to the child, open and shut; again: it goes up and he trumpets. Ear: it flaps; again: he shakes
   * his whole head. Face: he shuts his eyes and leans to the hand; again: he nods and winks. Bell: it swings; again: he
   * rocks so that every bell goes. Foot: he stamps; again: one foot and the other. Back: he sways and his tail goes round;
   * again: a small bounce, so that the cloth flies.
   */
  answer(p, i, t, eyes) {
    const C = this.chhua, all = (name, act) => { for (const q of C.of(name, i, t)) { const e = q.k * during(q.a, 0, LONG[name], 0.32); act(q.a, q.odd, e, q.k, q); p.look = p.look.map((v, k) => mix(v, eyes.child[k], e)); p.joy = Math.min(1, p.joy + 0.4 * e); p.smile = mix(p.smile, 1, e); } }, own = [...p.head]; p.head = own; p.ears = [...p.ears]; p.ears2 = [...p.ears2]; p.bell = [...p.bell]; p.flap = [...p.flap]; p.tail = [...p.tail]; p.lids = [...p.lids]; p.brow = [...p.brow]; const still = [...own];
    // While the story holds his trunk somewhere, or high up, only its finger, his head and his ears answer.
    const now = Math.max(clamp01((p.hold[3] - 0.08) / 0.7), p.high ?? 0); if (i === C.i) { C.held = Math.max(clamp01((p.hold[3] - 0.08) / 0.3), p.high ?? 0); C.sings = ['sit', 'together', 'bye'].includes(this.plan.steps[i].act); } all('trunk', (a, odd, e1, k1, q) => {
      const held = Math.max(now, q.held);
      const e = e1 * held, own1 = k1 * (1 - held); if (e > 0) { own[0] += 0.10 * Math.sin(a * 7) * e * (1 - (p.high ?? 0)); own[2] += 0.07 * Math.sin(a * 7) * e * (p.high ?? 0); p.finger = mix(p.finger, 0.5 + 0.5 * Math.sin(a * 11), e); p.ears = p.ears.map((v) => v + 0.35 * e); } if (own1 <= 0) return;
      const way = Math.atan2(eyes.child[0] - p.x - Math.sin(p.turn) * 1.52, eyes.child[2] - p.z - Math.cos(p.turn) * 1.52) - p.turn, turned = Math.atan2(Math.sin(way), Math.cos(way)), aims = clamp(turned, -1.05, 1.05), off = smooth((Math.abs(turned) - 0.85) / 0.35), aside = clamp01((0.60 - Math.abs(p.turn)) / 0.3);
      // Where he turns round, in the song and at the goodbye, a lifted trunk would hide his own eye, a child or the line that is sung: there he reaches out each time.
      if (odd || q.sings) { const r = [p.x + Math.sin(p.turn) * 1.335 * SIZE, 1.55 * SIZE, p.z + Math.cos(p.turn) * 1.335 * SIZE], dx = eyes.child[0] - r[0], dz = eyes.child[2] - r[2], far = Math.hypot(dx, dz) || 1, go = mix(clamp(far - 1.17, 0.5, 1.30), 0.55, off), k = own1 * during(a, 0, 2.6, 0.6), side = p.turn + aims + 0.17 * Math.sin(a * 5.0) * k; const was = p.hold[3] * (1 - k), to = [r[0] + Math.sin(side) * go, 1.13 + 0.05 * Math.sin(a * 5), r[2] + Math.cos(side) * go]; if (k > 0) p.hold = [...to.map((v, n) => (v * k + p.hold[n] * was) / (k + was)), k + was]; p.finger = mix(p.finger, 0.5 + 0.5 * Math.sin(a * 9), k); own[0] -= 0.05 * k; own[1] = mix(own[1], clamp(aims, -0.42, 0.42), 0.7 * k); if (a > 1.3) p.up = p.up.map((v, n) => v + 0.6 * own1 * rolled(during(a, 0, 2.6, 0.6))[n]); return; }
      const m = during(a, 0, 2.6, 0.72), l = own1 * m, hail = shaped([['hail', 1]]); p.up = p.up.map((v, n) => mix(v, hail[n] - [0.12, 0.05, 0.01, 0, 0][n], l) + rolled(m)[n] * own1 + 0.5 * m * rolled(own1)[n]); p.side = p.side.map((v, n) => mix(v, [0.13, 0.14, 0.08, -0.03, -0.12][n] + aside * [-0.13, 0.13, 0.08, 0.16, 0][n] + 0.05 * n * 0.25 * Math.sin(a * 6), l * l)); own[0] -= 0.18 * l; own[1] = mix(own[1], clamp(aims, -0.42, 0.42), 0.8 * l); p.jaw = Math.max(p.jaw, own1 * 0.62 * during(a, 0.45, 2.2, 0.25)); p.ears = p.ears.map((v) => v + 0.45 * l); p.ears2 = p.ears2.map((v) => v + 0.45 * own1 * during(a - 0.1, 0, 2.5, 0.5));
    });
    for (const [n, name] of ['earL', 'earR'].entries()) all(name, (a, odd, e, own1) => { const f = (u) => (u < 0 ? 0 : own1 * 0.85 * Math.sin(u * 8.4) ** 2 * during(u, 0, 1.5, 0.16)); for (const k of odd ? [n] : [0, 1]) { p.ears[k] += f(a); p.ears2[k] += f(a - 0.10); } if (odd) own[2] += (n ? 1 : -1) * 0.10 * e; else { own[1] += 0.17 * Math.sin(a * 12) * e; own[2] += 0.05 * Math.sin(a * 12 + 1) * e; p.bell[1] += 0.45 * Math.sin(a * 12 - 1) * e; p.crown += 0.07 * Math.sin(a * 12 - 0.8) * e; } });
    all('face', (a, odd, e, own1) => { if (odd) { const s = own1 * during(a, 0.2, 1.7, 0.3); p.lids = p.lids.map((v) => Math.max(v, s)); own[0] += 0.13 * e; own[2] += 0.12 * Math.sin(a * 2.4) * e; p.ears = p.ears.map((v) => v + 0.2 * e); } else { own[0] += 0.12 * Math.sin(a * 9) * e; p.lids[1] = Math.max(p.lids[1], own1 * during(a, 0.45, 1.0, 0.12)); p.brow[0] += 0.7 * e; } });
    all('bell', (a, odd, e) => { const s = Math.exp(-a * 1.1) * clamp01(a * 9) * e; p.bell[1] += 0.95 * Math.sin(a * 9.5) * s; p.bell[0] += 0.25 * Math.sin(a * 7.1) * s; if (odd) { own[0] += 0.06 * e; own[1] += 0.05 * Math.sin(a * 4) * e; } else { p.sway += 0.045 * Math.sin(a * 8) * e; p.roll -= 0.03 * Math.sin(a * 8) * e; p.flap[0] += 0.16 * Math.sin(a * 8 - 0.9) * e; p.crown += 0.06 * Math.sin(a * 8 - 0.6) * e; } });
    for (const [n, name] of ['footL', 'footR'].entries()) all(name, (a, odd, e, own1) => { p.feet = p.feet.map((f) => [...f]); for (const [k, from] of odd ? [[n, 0]] : [[n, 0], [1 - n, 0.55]]) { const u = a - from, f = p.feet[k]; if (u <= 0) continue; f[2] += own1 * 0.21 * (u < 0.34 ? Math.sin((u / 0.34) * PI / 2) : u < STAMP ? Math.cos(((u - 0.34) / (STAMP - 0.34)) * PI / 2) : 0); f[3] += own1 * 0.35 * nudge(u, 0, STAMP); if (u > STAMP) { const w = Math.exp(-(u - STAMP) * 4) * clamp01((u - STAMP) * 11) * e; f[4] = Math.max(f[4], w); p.down += 0.020 * w; own[0] += 0.05 * w; p.bell[0] += 0.3 * Math.sin((u - STAMP) * 12) * w; } } });
    all('back', (a, odd, e) => { if (odd) { p.sway += 0.055 * Math.sin(a * 5.6) * e; p.roll -= 0.03 * Math.sin(a * 5.6) * e; p.flap[0] += 0.20 * Math.sin(a * 5.6 - 0.8) * e; p.tail[0] += 0.85 * Math.sin(a * 6.4) * e; } else { const h = Math.abs(Math.sin(a * 5.2)) * e; p.down += 0.045 * h; p.flap[0] += 0.22 * Math.sin(a * 10.4 - 1) * e; p.tail[1] += 0.55 * e; p.tail[0] += 0.5 * Math.sin(a * 10) * e; own[0] -= 0.05 * h; } });
    // With the trunk up a nod would carry it to the child's face; with the girl in it she would be shaken.
    p.head = own.map((v, n) => mix(v, still[n], (n ? 0.75 : 0.9) * (p.high ?? 0)));
  }
  /** Where a foot comes down because it was touched: like `falls`. */
  stamps(i, t, eyes, feetAt) { const out = []; if (this.chhua) for (const [n, name] of ['footL', 'footR'].entries()) for (const q of this.chhua.of(name, i, t, true)) for (const [k, from] of q.odd ? [[n, 0]] : [[n, 0], [1 - n, 0.55]]) if (q.a > from + STAMP && q.until > from + STAMP) out.push({ i: k, at: q.at + from + STAMP, land: q.n + k * 3 + 50, x: feetAt[k][0], z: feetAt[k][1], go: 1, fore: true }); return out; }
  /** Mixed out of the last step going on. */
  flow(i, t, clock, eyes, from, over = 1.25) { const now = this.pose(i, t, clock, eyes); return from && t < over ? between(this.pose(from.i, from.t + t, clock, eyes), now, smooth(t / over)) : now; }
  /** The feet that have come down in this step up to now: for dust, prints and trembling. Each with its second. */
  falls(i, t, since = 4) { const s = this.plan.steps[i], b = this.beat(s, t), way = this.way(s); return landed(way, b, Math.max(-6, b - since), (n) => this.tramp(s, n)).map((f) => ({ ...f, at: s.beat0 + f.land * s.beat })); }
  /** How the ground trembles at a second: his nearness counts. */
  shakes(i, t) { const s = this.plan.steps[i]; let k = 0; for (const f of this.falls(i, t, 3)) if (f.fore) { const age = t - f.at, near = 1 / (0.55 + 0.16 * Math.hypot(f.x + 0.4, f.z + 1.9)); k += f.go * near * Math.exp(-age * 4.2) * clamp01(age * 14); } if (s.act === 'hello') for (const [at, much] of [[0.25, 0.55], [1.10, 0.7]]) { const age = t - at; if (age > 0) k += much * Math.exp(-age * 4.2) * clamp01(age * 14); } return Math.min(1, k + bumps(s.act, this.beat(s, t))); }
  /** The head goes a little toward a place, no more than a slow great head would. */
  toward(way, b, to, much, most = 0.42) { const p = way(b), x = p.x + Math.sin(p.turn) * 1.1, z = p.z + Math.cos(p.turn) * 1.1; let a = Math.atan2(to[0] - x, to[2] - z) - p.turn; a = Math.atan2(Math.sin(a), Math.cos(a)); return clamp(a, -most, most) * much; }

  /* ------------------------------------------------------------ acts -- */

  /** He comes round the bend, and the tip of his trunk feels what is there; the child sees him before the two do. Near us he lifts his trunk to greet. */
  hello(s, t, b, eyes) {
    const G = s.at.greets, up = during(t, G, G + 3.0, 0.75), peek = after(t, 0.9, 0.6) * (1 - after(t, s.beat0 + 1.9, 1.3)), seen = after(t, s.beat0 + 2.6, 0.7);
    return { trunk: (u) => { const l = during(u, G, G + 3.0, 0.75), q = after(u, 0.9, 0.6) * (1 - after(u, s.beat0 + 1.9, 1.3)), w = Math.sin((u - G - 0.7) * 5.2) * during(u, G + 0.6, G + 2.6, 0.4), c = 0.66 * after(u, s.beat0 + 2.6, 1.6); return { up: shaped([['sniff', q], ['rest', (1 - q) * (1 - l) * (1 - c)], ['curl', (1 - q) * (1 - l) * c], ['hail', l]]).map((v, n) => v + rolled(l)[n] - l * [0.05, 0.08, 0.01, 0, 0][n]), side: [0, 0, 0.05 * w, 0.14 * w, 0.26 * w].map((v, n) => v + l * [0.17, 0.17, 0.16, -0.01, -0.13][n] + q * 0.10 * Math.sin(u * 2.6 - n * 0.5)) }; },
      head: [0.05 - 0.05 * seen - 0.20 * up, this.toward(WAYS.hello, b, eyes.child, 0.75 * seen), 0], jaw: 0.62 * during(t, G + 0.35, G + 2.7, 0.4), joy: 0.15 + 0.55 * up, smile: 0.35 + 0.35 * seen + 0.3 * up, wide: 0.5 * nudge(t, s.beat0 + 2.5, 1.8), brow: [0.1 + 0.7 * nudge(t, s.beat0 + 2.5, 1.8) + 0.4 * up, 0.1 + 0.5 * nudge(t, s.beat0 + 2.6, 1.8) + 0.4 * up], ears: 0.35 * up + 0.25 * peek, high: during(t, G - 0.35, G + 3.1, 0.35), look: eyes.child, finger: 0.2 + 0.6 * peek * Math.sin(t * 5) ** 2 };
  }
  /** He marches past, proud; at "where?" one eye turns to her, and the trunk shows it: there. */
  march(s, t, b, eyes) {
    const ask = s.lines[0].words[2][0], ends = s.lines[0].words[3][1], glad = after(t, ask, 0.5), show = during(t, ends + 0.1, ends + 2.5, 0.6), back = after(t, ends + 2.5, 0.7), nod = during(t, ends + 1.0, ends + 2.6, 0.4) * Math.sin((t - ends - 1.0) * 6.2);
    // It goes up rolled in and close before his own chest, and only high up it swings out to the side: never past the boy's face.
    return { trunk: (u) => { const l = during(u, ends + 0.1, ends + 2.5, 0.6), up = during(u, ends - 0.1, ends + 2.6, 0.75), out = during(u, ends + 0.35, ends + 2.05, 0.6), roll = up * (1 - out), aside = smooth(up * 2.4) * (1 - out), sw = Math.cos((u - s.beat0) / s.beat * PI / 2), c = 0.62 * after((u - s.beat0) / s.beat, 4.4, 1.8), z = after(u, ends + 1.9, 0.5); return { up: shaped([['curl', c * (1 - z)], ['tuck', 0.9 * z], ['rest', (1 - c) * (1 - z)]]).map((v, n) => mix(v, TRUNK.aim[n], up * (0.35 + 0.65 * out)) + roll * [0.06, 0.16, 0.34, 0.40, 0.30][n] - up * out * [0.13, 0.08, 0.02, 0, 0][n]), side: [0.02, 0.04, 0.05, 0.05, 0.05].map((v, n) => v * sw * (1 - l) + out * [0.085, 0.085, 0.05, 0.02, 0][n] - aside * [0.16, 0.16, 0.10, 0.04, 0][n]) }; },
      head: [-0.10 + 0.05 * show + 0.045 * nod, this.toward(WAYS.march, b, eyes.girl, 0.7 * glad * (1 - 0.7 * show) * (1 - back)) + this.toward(WAYS.march, b, eyes.child, 0.9 * back), 0.03 * glad * (1 - show)], smile: 0.75 + 0.2 * show, joy: 0.2 + 0.35 * glad, brow: [0.1, 0.1 + 0.6 * nudge(t, ask, 1.1)], look: back > 0.3 ? eyes.child : glad > 0.5 && show < 0.5 ? eyes.girl : show >= 0.5 && t < ends + 1.3 ? eyes.house : glad > 0.5 ? eyes.girl : eyes.child, ears: 0.15 * glad, finger: 0.1 + 0.7 * show };
  }
  /** The trunk swings wide, left and right, over two beats each way; then one great soft puff. */
  swing(s, t, b, eyes) {
    const P = s.at.puffs, sums = (u) => { const v = (u - s.beat0) / s.beat, e = after(u, s.beat0 + 0.75, 1.3) * (1 - after(u, P - 1.35, 0.8)); return e * Math.sin(v * PI / 2); }, S = sums(t), puff = during(t, P - 0.5, P + 0.75, 0.35), laugh = during(t, P + 0.35, P + 3.0, 0.5);
    return { lag: 0.075, hold: b < 9 ? [eyes.girl[0] + 0.33, eyes.girl[1] - 0.36, eyes.girl[2] + 0.10, 0.94 * during(b, 5.9, 8.2, 0.9)] : [eyes.boy[0] - 0.46, eyes.boy[1] + 0.17, eyes.boy[2] + 0.06, during(t, P - 0.7, P + 0.95, 0.5)], trunk: (u) => { const q = sums(u), l = during(u, P - 0.6, P + 0.9, 0.42), a = after(u, P - 0.12, 0.16) * (1 - after(u, P + 0.4, 0.4)), z = after(u, P, 0.5); return { up: shaped([['hang', (1 - l) * (1 - z)], ['rest', (1 - l) * z * 0.15], ['tuck', (1 - l) * z * 0.85], ['curl', l * (1 + 0.2 * a)]]).map((v, n) => v + 0.02 * q * q * (n < 3 ? 1 : 0.5)), side: [0.062, 0.068, 0.060, 0.052, 0.062].map((v, n) => v * q + l * [0.04, 0.04, 0.03, 0.01, 0][n]) }; },
      sway: 0.045 * S, roll: -0.022 * S, head: [0.02 - 0.05 * Math.abs(S) - 0.10 * laugh + 0.06 * puff, 0.07 * S + 0.02 * this.toward(WAYS.swing, b, eyes.boy, puff), 0.085 * S + 0.03 * Math.sin(t * 11) * laugh], smile: 0.85 + 0.15 * laugh, joy: 0.35 + 0.5 * laugh + 0.2 * puff, jaw: 0.42 * laugh * (0.65 + 0.35 * Math.sin(t * 11) ** 2), brow: [0.25 + 0.3 * laugh, 0.25 + 0.3 * laugh], ears: 0.30 * laugh + 0.12 * Math.abs(S), look: puff > 0.3 ? eyes.boy : eyes.child, finger: 0.2 };
  }
  /** She takes the tip of his trunk, and he lets himself be led; under the marigolds he bows his great head. */
  home(s, t, b, eyes) {
    const T = s.at.takes, led = after(t, T - 0.7, 0.8), bowAt = (v) => during(v, 6.6, 12.6, 2.0), bow = bowAt(b), happy = after(b, 11.5, 2), back = after(b, 13, 1.6);
    return { trunk: (u) => { const l = after(u, T - 0.7, 0.8), v = (u - s.beat0) / s.beat; return { up: shaped([['rest', (1 - l) * 0.45], ['curl', (1 - l) * 0.55], ['led', l]]).map((q, n) => q + 0.03 * bowAt(v) * (n < 3 ? 1 : 0)), side: [0.12, 0.12, 0.06, 0, -0.02].map((q) => q * l * (1 - 0.3 * after(v, 5, 4))) }; },
      head: [0.02 + 0.23 * bow, this.toward(WAYS.home, b, eyes.girl, 0.8 * led * (1 - back)) + this.toward(WAYS.home, b, eyes.child, 0.8 * back), 0.05 * led * (1 - bow)], down: 0.045 * bow, pitch: 0.02 * bow, smile: 0.9, joy: 0.35 + 0.35 * led, brow: [0.3 * led, 0.3 * led], look: t < s.lines[0].words[1][0] - 0.1 ? eyes.child : t < T ? eyes.house : back > 0.3 ? eyes.child : eyes.girl, finger: 0.2 + 0.5 * led, ears: 0.1 * happy, hold: [...LEADS(b), led] };
  }
  stay(s, t, b, eyes) { return { trunk: (u) => ({ up: shaped([['rest', 1]]), side: [0, 0.01, 0.02, 0.02, 0.02].map((v) => v * Math.sin(u * 1.4)) }), head: [0.02, this.toward(WAYS.stay, b, eyes.child, 0.7), 0], smile: 0.85, joy: 0.35, look: eyes.child }; }
}
// What he does as a guest, in steps 5 to 9.
Object.assign(Raja.prototype, Mehman);
void mix;
