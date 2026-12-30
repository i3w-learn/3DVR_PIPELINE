/**
 * What the queen of the pond does (jalrani.js), second by second: her ways through
 * the water, her face, her fins and her crown. How she is made is in jalrani-fish.js.
 *
 * A WAY is a list of [second, x, y, z, yaw]; between them she swims in one curve, and
 * where two follow each other at one place she stands in the water. How fast she goes
 * says how hard her tail beats; how she turns bends her; she never slides.
 *
 * Every second comes from the plan (the words of the song, the clips of each language).
 */
import { B } from './jalrani-fish.js';
import { LEVEL, after, blend, clamp, clamp01, during, mix, smooth } from './jalrani-stuff.js';

const PI = Math.PI;
/** How large she is. */
export const SIZE = 1.3;
/** Where she likes to be: before the steps, beside the children's feet, her head to them and her eyes on the child. */
export const HOME = [-0.42, 0.79, -1.5, 0.92];
/** Close before the child, large, when she is what is taught. */
export const NEAR = [-0.33, 0.9, -1.3, 0.62];
/** Behind the lotus stems. */
const HID = [-1.72, 0.78, -1.98, 1.05], COWER = [-0.72, 0.56, -2.04, 0.5], FAR = [-3.3, 0.74, -3.2, 1.35];
/** At the children's feet; in the water before the girl; in her two hands; under the boy's finger; and in the evening. The ring in which she dances: x, z, how wide. */
export const FEET = [0.42, 0.82, -1.42, 0.8], LOW = [1.17, 0.84, -1.44, -1.0], HELD = [1.17, LEVEL + 0.18, -1.52, -1.0], KISS = [-0.02, 0.885, -1.42, 1.18], BYE = [-0.32, 0.88, -1.34, 0.55], RING = [-0.52, -1.74, 0.5];
/** Out of the water here, and in again there: seconds in the air, and how high the middle of her goes. */
export const LEAP = { from: [-0.66, -1.64], to: [0.2, -1.48], long: 0.94, high: 0.255 };

/** A curve through all places of a way, laid out as a table: 40 a second. */
const RATE = 40;
function laid(keys, length) {
  const n = keys.length, still = (a, b) => !a || !b || Math.hypot(a[1] - b[1], a[2] - b[2], a[3] - b[3]) < 0.012, slope = keys.map((k, i) => { const a = keys[i - 1], b = keys[i + 1]; return [1, 2, 3, 4].map((c) => (!a || !b || (c < 4 && (still(a, k) || still(k, b))) || (c === 4 && (Math.abs(a[4] - k[4]) < 0.01 || Math.abs(b[4] - k[4]) < 0.01)) ? 0 : (b[c] - a[c]) / (b[0] - a[0]))); });
  const out = []; let i = 0, gone = 0; for (let q = 0; q <= Math.ceil((length + 2) * RATE); q += 1) { const t = q / RATE; while (i < n - 2 && t >= keys[i + 1][0]) i += 1; const a = keys[i], b = keys[i + 1] ?? a, h = Math.max(1e-6, b[0] - a[0]), k = clamp01((t - a[0]) / h), k2 = k * k, k3 = k2 * k, p = [1, 2, 3, 4].map((c, j) => a[c] * (2 * k3 - 3 * k2 + 1) + slope[i][j] * h * (k3 - 2 * k2 + k) + b[c] * (-2 * k3 + 3 * k2) + (slope[i + 1]?.[j] ?? 0) * h * (k3 - k2)); const had = out[q - 1]; if (had) gone += Math.hypot(p[0] - had[0], p[1] - had[1], p[2] - had[2]); out.push([...p, gone]); } return out;
}

export class Royal {
  constructor(plan) { this.plan = plan; this.tables = new Map(); this.lang = 'hi'; }
  sec(v) { return typeof v === 'number' ? v : v?.[this.lang] ?? v?.en ?? 0; }
  /** When the game of step `n` (1 is the first) is won: `royal.won` is set by the play. After that second she thanks for it. */
  prize(step) { return this.won?.(step.number - 1) ?? Infinity; }
  /** The great moments of a step, for all who have to do with them. */
  marks(step) {
    const K = step.lines?.[0]?.words.map((w) => w[0]) ?? [], W = step.number > 1 && step.number < 7 ? this.prize(step) : Infinity;
    if (step.act === 'hello') { const n = this.sec(step.at.name); return { name: n, greets: n + 2.3, feet: n + 4.5, back: n + 6.9 }; }
    if (step.act === 'queen') return { crown: K[3] ?? 2.14, fish: K[0], proud: 4.7, near: W + 0.3, W };
    if (step.act === 'water') return { word: K[2], up: 5.15, again: W + 1.75, W };
    if (step.act === 'fear') return { hand: K[0], near: K[1], fear: K[2], sorry: 4.5, comes: 6.1, W };
    if (step.act === 'out') return { word: K[0], lift: K[1] - 0.05, pale: K[2], back: K[2] + 1.0, well: K[2] + 2.1, round: 5.3, W };
    if (step.act === 'home') { const h = this.sec(step.at.home); return { stay: this.sec(step.at.stay), life: this.sec(step.at.life), kiss: h - 0.12, ring: h + 0.1, W }; }
    if (step.act === 'bye') { const b = this.sec(step.at.bye); return { bye: b, leap: Math.max(b + 3.3, this.sec(step.yours) + 0.6) }; }
    return {};
  }
  /** The leaps of a step: when she leaves the water, and where. */
  leaps(step) {
    const m = this.marks(step); if (step.act === 'water') return [m.up, ...(m.again < Infinity ? [m.again] : [])].map((u) => ({ u, ...LEAP })); if (step.act === 'bye') return [{ u: m.leap, ...LEAP, from: [-0.98, -1.95], to: [-0.14, -1.9], long: 1.0, high: 0.36 }];
    if (step.act === 'together') return [...step.lines.filter((l) => l.act === 'water').map((l) => l.key - 0.3), step.at.chord - 0.05].map((u) => ({ u, ...LEAP })); return [];
  }
  keys(step) {
    const m = this.marks(step), H = HOME, at = (t, p, o = 0) => [t, p[0], p[1], p[2], p[3] + o], leap = (l, back = l.u + l.long, o = 0) => [[l.u - 1.15, l.from[0] - 0.14, 0.78, l.from[1] + 0.04, -0.6 + o], [l.u - 0.6, l.from[0] - 0.56, 0.78, l.from[1] - 0.16, 0.6 + o], [l.u - 0.2, l.from[0] - 0.22, 0.84, l.from[1] - 0.06, PI / 2 + o], [l.u, l.from[0], LEVEL - 0.02, l.from[1], PI / 2 + o], [back, l.to[0], LEVEL - 0.02, l.to[1], PI / 2 + o], [back + 0.32, l.to[0] + 0.04, 0.7, l.to[1] + 0.02, 1.25 + o], [back + 1.05, -0.06, 0.83, -1.42, 0.0 + o], at(back + 1.9, H, o)];
    // Once about herself, so that all of her is seen; `o`: how often she has gone round before.
    const round = (t, o = 0, near = 0) => [[t + 0.9, 0.02, 0.8, -1.55, 1.7 + o], [t + 1.7, -0.3 + near * 0.12, 0.82, -1.86, 3.6 + o], [t + 2.5, -0.98 + near * 0.46, 0.79, -1.78, 5.0 + o], [t + 3.3, -1.02 + near * 0.42, 0.77, -1.45, 6.6 + o], at(t + 4.2, H, o + 2 * PI)];
    if (step.act === 'hello') return [at(0, FAR), at(m.name - 0.75, FAR), [m.name + 0.5, -1.95, 0.72, -2.35, 1.2], [m.name + 1.3, -1.05, 0.76, -1.7, 1.25], at(m.name + 2.1, H), at(m.feet, H), [m.feet + 0.9, 0.12, 0.86, -1.46, 1.15], [m.feet + 1.9, 0.12, 0.86, -1.46, 1.15], [m.back + 0.6, -0.35, 0.74, -1.36, 0.5], at(m.back + 1.5, H), at(99, H)];
    if (step.act === 'queen') { const l = [at(0, H), at(0.1, H), [1.25, ...NEAR], [m.proud - 0.1, ...NEAR], ...round(m.proud)]; if (m.W < Infinity) l.push(at(m.near, H, 2 * PI), [m.near + 1.1, -0.3, 0.88, -1.2, 0.5 + 2 * PI], [m.near + 3.3, -0.3, 0.88, -1.2, 0.5 + 2 * PI]); else l.push(at(99, H, 2 * PI)); return l; }
    if (step.act === 'water') { const [a, b] = this.leaps(step), l = [at(0, H), at(0.1, H), [m.word - 0.7, ...NEAR], [m.up - 1.95, ...NEAR], ...leap(a)]; if (b) l.push(at(m.W + 0.05, H), ...leap(b)); l.push(at(99, H)); return l; }
    if (step.act === 'fear') { const f = m.fear, N = [-0.22, 0.84, -1.5, 1.2], l = [at(0, H), at(0.2, H), at(m.near + 0.3, N), at(f - 0.02, N), [f + 0.16, -0.36, 0.8, -1.52, 0.5], [f + 0.5, -1.1, 0.78, -1.66, -0.9], [f + 0.92, -1.9, 0.74, -2.0, -0.35], at(f + 1.4, HID), at(m.comes - 0.7, HID), [m.comes + 0.7, -1.34, 0.62, -2.2, 1.3], at(m.comes + 1.9, COWER)]; if (m.W < Infinity) l.push(at(m.W + 0.7, COWER), [m.W + 1.7, -0.2, 0.76, -1.78, 1.1], [m.W + 2.7, ...FEET], [m.W + 4.6, ...FEET]); else l.push(at(99, COWER)); return l; }
    if (step.act === 'out') { const l = [at(0, FEET), at(0.1, FEET), [m.lift - 0.12, ...LOW], [m.lift + 0.85, ...HELD], [m.back, ...HELD], [m.back + 0.5, ...LOW], [m.well + 0.55, 1.02, 0.86, -1.42, -0.5], [m.round, 1.02, 0.86, -1.42, -0.5], [m.round + 0.9, 0.35, 0.84, -1.52, -1.35], [m.round + 1.8, -0.6, 0.83, -1.5, -1.2], [m.round + 2.6, -0.98, 0.79, -1.62, 0.3], at(m.round + 3.5, H)]; if (m.W < Infinity) l.push(at(m.W + 0.15, H), ...round(m.W + 0.15).slice(0, 4), at(m.W + 4.3, H, 2 * PI)); else l.push(at(99, H)); return l; }
    if (step.act === 'home') { const l = [at(0, H), at(0.15, H), [1.2, -1.05, 0.74, -1.62, -0.5], [m.life - 0.35, -0.72, 0.78, -1.5, 0.9], [m.kiss - 0.75, -0.3, 0.8, -1.46, 1.15], [m.kiss, ...KISS], [m.kiss + 0.65, ...KISS], [m.kiss + 1.5, -0.3, 0.84, -1.4, 0.55]]; if (m.W < Infinity) l.push([m.W + 0.2, -0.3, 0.84, -1.4, 0.55], ...round(m.W + 0.2, 0, 1)); else l.push([99, -0.3, 0.84, -1.4, 0.55]); return l; }
    if (step.act === 'together') {
      const L = step.lines, D = step.at.music[1], [a, b, c] = this.leaps(step), f = L[2].key, g = L[6].key, two = 2 * PI, ring = [], many = 40, o = 2 * two; for (let k = 1; k < many; k += 1) { const s = k / many, b = s * (D[1] - D[0] - 1.1) / step.beat, half = (D[1] - D[0] - 1.1) / step.beat / 2, turn = (from) => smooth((b - from) / 3.1), free = 1 - Math.sin(PI * turn(half - 3.4)) - Math.sin(PI * turn(2 * half - 3.6)); ring.push([mix(D[0] + 0.5, D[1] - 0.6, s), RING[0] + 0.1 + 0.34 * Math.sin(b * PI / 4), 0.81 + 0.04 * Math.abs(Math.sin(b * PI / 2)), RING[1] + 0.2 - 0.14 * Math.cos(b * PI / 4), 0.32 + 0.42 * Math.sin(b * PI / 4 + 0.5) * free + two * (turn(half - 3.4) + turn(2 * half - 3.6))]); }
      const dart = (q, e) => [[q - 0.75, -0.24, 0.84, -1.5, 1.2 + e], [q - 0.02, -0.24, 0.84, -1.5, 1.2 + e], [q + 0.16, -0.36, 0.8, -1.52, 0.5 + e], [q + 0.5, -1.1, 0.7, -1.8, -0.9 + e], [q + 0.92, -1.84, 0.74, -1.96, -0.35 + e], at(q + 1.35, HID, e)], out = (q, e) => [[q + 0.85, -1.1, 0.78, -1.66, 1.2 + e], [q + 1.65, NEAR[0] + 0.05, 0.9, -1.34, 0.42 + e], [q + 3.0, NEAR[0] + 0.05, 0.9, -1.34, 0.42 + e]];
      return [at(0, H), at(step.at.first - 0.1, H), [step.at.first + 0.8, -0.1, 0.74, -1.44, 0.4], [L[0].from, -0.55, 0.86, -1.42, 0.2], [L[0].from + 0.8, ...NEAR], [L[0].to - 0.2, ...NEAR], ...leap(a, undefined, 0).slice(0, 7), ...dart(f, 0), at(L[3].from - 0.1, HID), ...out(L[3].from, 0), ...ring,
        [L[4].from - 0.15, NEAR[0] + 0.16, 0.84, -1.42, NEAR[3] + o], [L[4].to - 0.2, NEAR[0] + 0.16, 0.84, -1.42, NEAR[3] + o], ...leap(b, undefined, o).slice(0, 7), ...dart(g, o), at(L[7].from - 0.1, HID, o), ...out(L[7].from, o).slice(0, 2), [c.u - 1.45, NEAR[0] + 0.05, 0.9, -1.34, 0.42 + o], ...leap(c, undefined, o), at(99, H, o)];
    }
    if (step.act === 'bye') { const [l] = this.leaps(step); return [at(0, H), at(0.1, H), [1.2, ...BYE], [l.u - 1.65, ...BYE], ...leap(l)]; }
    return [at(0, H), at(99, H)];
  }
  way(i, t) { const step = this.plan.steps[i], W = this.prize(step), key = `${i} ${this.lang} ${W < 1e3 ? W.toFixed(3) : ''}`; let table = this.tables.get(key); if (!table) { table = laid(this.keys(step), step.length); if (this.tables.size > 60) this.tables.clear(); this.tables.set(key, table); } const q = clamp(t * RATE, 0, table.length - 1.001), n = Math.floor(q), k = q - n; return table[n].map((v, c) => mix(v, table[n + 1][c], k)); }

  /** In the air or not: { k: how far through a leap (0 to 1), l: which }, or nothing. */
  air(step, t) { for (const l of this.leaps(step)) { const k = (t - l.u) / l.long; if (k > 0 && k < 1) return { k, l }; } return null; }

  /** All of her at second `t` of step `i`. `child`: where the child's eyes are, in the set; `clock` runs on through all steps. */
  pose(i, t, clock, child) {
    const step = this.plan.steps[i], m = (this.childAt = child, this.marks(step)), d = 0.05, a = this.way(i, t - d), b = this.way(i, t + d), [x, y0, z, yaw, gone] = this.way(i, t), vx = (b[0] - a[0]) / (2 * d), vy = (b[1] - a[1]) / (2 * d), vz = (b[2] - a[2]) / (2 * d), fast = Math.hypot(vx, vy, vz), turning = (b[3] - a[3]) / (2 * d), go = smooth(fast / 0.7), calm = 1 - go; let y = y0, pitch = clamp(Math.atan2(vy, Math.max(0.35, Math.hypot(vx, vz))), -0.9, 0.9) * go;
    const p = { x: x + 0.012 * Math.sin(clock * 0.83) * calm, y, z, yaw: yaw + 0.05 * Math.sin(clock * 0.61) * calm, phase: clock * 3.3 + gone * 9.5, amp: 0.42 + 0.75 * clamp01(fast / 1.3), turn: clamp(turning * 0.32, -1.3, 1.3), roll: clamp(-turning * 0.07, -0.3, 0.3), arch: 0, open: 0, smile: 0.85, round: 0, lid: 0, low: 0.1, tilt: 0, wide: 0.62, gill: 0.3 + 0.3 * Math.sin(clock * 2.2), left: 0.5 + 0.34 * Math.sin(clock * 2.6) * calm - 0.35 * go, right: 0.5 + 0.34 * Math.sin(clock * 2.6 + 0.9) * calm - 0.35 * go, pale: 0, glit: 1, crown: i > 1 ? 1 : 0, askew: 0, size: SIZE, to: [...child] };
    // She blinks at times that are hers alone.
    { const q = clock * 0.31 + 0.2 * Math.sin(clock * 0.17), f = q - Math.floor(q), n = f * 3.2; p.lid = Math.max(0, 1 - Math.abs(n - 0.08) / 0.075); }
    // Up to the leap and down from it she already flies: the same curve goes on under water.
    for (const l of this.leaps(step)) { const k = (t - l.u) / l.long, e = smooth(Math.min(k + 0.19, 1.19 - k) / 0.12); if (e > 0) { y = mix(y, LEVEL - 0.02 + 4 * l.high * k * (1 - k), e); pitch = mix(pitch, Math.atan2(4 * l.high * (1 - 2 * k), l.to[0] - l.from[0]) * mix(0.8, 0.3, smooth((k - 0.35) / 0.3)), e); } }
    const flies = this.air(step, t);
    if (flies) { const { k } = flies; p.arch = -0.9 * Math.sin(PI * k); p.amp = 1.0; p.left = mix(p.left, 1, Math.sin(PI * k)); p.right = mix(p.right, 1, Math.sin(PI * k)); p.open = 0.55 * Math.sin(PI * k); p.smile = 1; p.lid = 0; p.glit = 1.1; p.yaw += PI / 2 - 0.42 * Math.sin(PI * k) - Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw)); p.roll *= 1 - smooth(Math.min(k, 1 - k) * 8); p.turn *= 1 - smooth(Math.min(k, 1 - k) * 8); }
    else y += 0.014 * Math.sin(clock * 1.7) * calm;
    p.y = y; p.pitch = pitch; this.face(step, m, t, clock, p); this.touched(step, t, p, child); return p;
  }

  /** What her face, her fins and her crown do. */
  face(step, m, t, clock, p) {
    const bows = (from, big = 0.34) => { p.pitch -= big * during(t, from, from + 1.0, 0.42); }, waves = (from, to) => { if (!(t > from && t < to)) return; const e = during(t, from, to, 0.3); p.right = mix(p.right, 0.72 + 0.55 * Math.sin((t - from) * 9.5), e); p.left = mix(p.left, 0.72 + 0.55 * Math.sin((t - from) * 9.5 + 0.7), e * 0.6); p.roll += 0.1 * Math.sin((t - from) * 9.5 - 0.6) * e; }, sings = (notes) => { let k = 0, n = 0; notes?.forEach(([a, b, much], j) => { if (t > a - 0.06 && t < b + 0.08) { const v = much * after(t, a - 0.05, 0.1) * (1 - after(t, b - 0.09, 0.14)); if (v > k) { k = v; n = j; } } }); p.open = Math.max(p.open, 0.78 * k); p.round = Math.max(p.round, k * [0.1, 0.25, 0.7, 0.3][n % 4]); p.y += 0.012 * k; };
    if (step.act === 'hello') {
      bows(m.greets); waves(m.greets + 1.0, m.feet - 0.1); p.open = Math.max(p.open, 0.55 * during(t, m.greets + 0.95, m.greets + 1.5, 0.16), 0.5 * during(t, m.greets + 1.6, m.greets + 2.1, 0.16)); p.wide = mix(p.wide, 0.8, during(t, m.name + 1.2, m.feet, 0.4));
      // She nibbles at their toes; they squeal; she is delighted with herself.
      const n = during(t, m.feet + 0.7, m.feet + 2.1, 0.3); p.open = Math.max(p.open, n * (0.16 + 0.16 * Math.sin(t * 13))); p.round = Math.max(p.round, 0.8 * n); const feet = [0.72, 0.98, -1.72]; p.to = p.to.map((v, c) => mix(v, feet[c], during(t, m.feet + 0.1, m.feet + 1.7, 0.35))); p.low = mix(p.low, 0.3, during(t, m.feet + 1.8, m.back + 2.2, 0.35)); p.open = Math.max(p.open, 0.4 * during(t, m.feet + 2.0, m.back + 1.0, 0.3)); waves(m.back + 1.6, m.back + 3.4);
    }
    if (step.act === 'queen') {
      const c = m.crown, falls = clamp01((t - c + 0.1) / 0.14); sings(step.notes); p.crown = falls <= 0 ? 0 : mix(0.86, 1, falls) - 0.12 * Math.max(0, Math.sin((t - c - 0.04) * 11)) * Math.exp(-(t - c) * 6) * (t > c + 0.04 ? 1 : 0); p.y -= 0.02 * during(t, c + 0.04, c + 0.4, 0.14); p.to = p.to.map((v, n) => mix(v, [p.x + 0.1, LEVEL + 0.5, p.z + 0.35][n], during(t, c - 1.0, c + 0.1, 0.3))); p.wide = mix(p.wide, 0.95, during(t, c - 0.9, c + 1.2, 0.3)); p.lid = Math.max(p.lid * (1 - during(t, 0.2, 4.2, 0.2)), 0);
      const proud = during(t, c + 0.6, m.proud + 4.6, 0.5); p.pitch += 0.1 * proud; p.low = mix(mix(p.low, 0.3, during(t, c + 0.05, c + 1.3, 0.2)), 0.2, proud); p.glit = 1 + 0.9 * proud; waves(c + 0.8, c + 2.3); waves(m.proud + 4.6, m.proud + 6.4);
      // Close to the child: she looks him in the eyes, and sends a kiss.
      const near = m.near + 0.9; p.wide = mix(p.wide, 0.95, during(t, near, near + 3.4, 0.5)); const kiss = during(t, near + 0.5, near + 1.15, 0.2); p.round = Math.max(p.round, kiss); p.open = Math.max(p.open, 0.2 * kiss); p.lid = Math.max(p.lid, kiss * 0.9); waves(near + 1.35, near + 3.4); p.open = Math.max(p.open, 0.45 * during(t, near + 1.35, near + 2.8, 0.3));
    }
    if (step.act === 'water') {
      sings(step.notes); const w = m.word, breath = during(t, w - 0.05, w + 1.5, 0.3); p.gill = mix(p.gill, 0.5 + 0.5 * Math.sin((t - w) * 6.5), breath); p.open = Math.max(p.open, 0.55 * during(t, w - 0.05, w + 0.75, 0.2)); p.round = Math.max(p.round, 0.8 * during(t, w - 0.05, w + 0.75, 0.2)); p.pitch += 0.22 * during(t, w - 0.1, w + 1.3, 0.35); p.y += 0.02 * breath; p.lid = Math.max(p.lid * (1 - during(t, w - 0.6, w + 0.6, 0.2)), 0.85 * during(t, w + 0.75, w + 1.3, 0.18)); p.glit = 1 + 0.8 * breath;
      }
    for (const { u, long } of this.leaps(step)) { p.wide = mix(p.wide, 1, during(t, u - 0.6, u + long + 0.8, 0.3)); p.lid *= 1 - during(t, u - 0.6, u + long + 0.8, 0.2); const merry = during(t, u + long + 0.4, u + long + 3.0, 0.4); p.low = mix(p.low, 0.22, merry * (this.air(step, t) ? 0 : 1)); if (step.act !== 'together' || u > step.at.chord - 1) { p.open = Math.max(p.open, 0.5 * during(t, u + long + 0.7, u + long + 2.4, 0.3)); waves(u + long + 1.9, u + long + 3.9); } }
    if (step.act === 'fear') {
      const f = m.fear, sees = [0.3, 1.05, -1.55], fear = after(t, f - 0.04, 0.1) * (1 - after(t, m.W + 0.6, 1.3)); if (t < f) sings(step.notes); p.to = p.to.map((v, c) => mix(v, sees[c], during(t, m.near - 0.1, f + 0.12, 0.3))); p.wide = mix(p.wide, 1, Math.max(fear, during(t, m.near + 0.5, f, 0.3) * 0.7)); p.smile = mix(p.smile, -0.75, Math.max(fear, 0.6 * during(t, m.near + 0.5, f + 0.1, 0.3))); p.round = Math.max(p.round, 0.75 * during(t, f - 0.02, f + 0.8, 0.12)); p.open = Math.max(p.open, 0.6 * during(t, f - 0.02, f + 0.7, 0.1), fear * 0.17); p.round = Math.max(p.round, fear * 0.72); p.low = mix(p.low, 0, fear); p.tilt = 0.2 * fear; p.lid *= 1 - Math.max(fear, during(t, f - 0.5, f + 0.2, 0.2)); p.left = mix(p.left, 0.06, fear * 0.9); p.right = mix(p.right, 0.06, fear * 0.9);
      // Behind the stems she trembles; now and then she looks at the hand, then at the child.
      const hides = after(t, f + 1.3, 0.3) * (1 - after(t, m.W, 0.5)); p.x += 0.005 * Math.sin(t * 41) * hides * (0.45 + 0.55 * during((t - f) % 3.4, 0, 1.5, 0.4)); p.to = p.to.map((v, c) => mix(v, [0.75, 1.5, -1.7][c], Math.max(during(t, f + 1.8, f + 3.2, 0.3), during(t, m.comes - 1.0, m.comes + 1.0, 0.4)))); p.askew = after(t, f + 0.2, 0.4) * (1 - after(t, m.W + 2.6, 0.6)); waves(m.W + 3.3, m.W + 4.5); if (t > f) p.smile = mix(0.9, -0.62, fear);
    }
    // The game is won: she laughs, and rubs herself on his hand, or waves.
    if (m.W < Infinity && step.act !== 'queen') { const late = step.act === 'fear' ? 1.7 : 0; p.wide = mix(p.wide, 0.9, during(t, m.W, m.W + 2.4, 0.3)); p.open = Math.max(p.open, 0.5 * during(t, m.W + late + 0.1, m.W + late + 1.5, 0.25)); p.glit = 1 + 0.9 * during(t, m.W, m.W + 4, 0.4); if (step.act === 'fear') { p.lid = Math.max(p.lid, 0.75 * during(t, m.W + 2.8, m.W + 3.7, 0.3)); p.to = p.to.map((v, c) => mix(v, [0.8, 1.7, -1.0][c], 0.4 * during(t, m.W + 1.7, m.W + 3.6, 0.4))); } }
    if (step.act === 'out') this.outside(m, t, clock, p, sings, waves, step); if (step.act === 'home') this.athome(m, t, clock, p, waves); if (step.act === 'together') this.dances(step, t, p, sings, waves);
    this.waits(step, t, p, waves);
    if (step.act === 'bye') { waves(m.bye - 0.1, m.leap - 0.9); p.open = Math.max(p.open, 0.5 * during(t, m.bye, m.bye + 0.9, 0.2)); p.wide = mix(p.wide, 0.8, during(t, m.bye - 0.2, m.leap, 0.4)); p.low = mix(p.low, 0.2, during(t, m.bye + 0.9, m.leap - 0.6, 0.5)); p.glit = 1.7; }
  }

  /** When a question is asked she turns to the child who watches, waves a fin and waits; every few seconds again. */
  waits(step, t, p, waves) {
    if (!step.game || step.number < 2 || step.number > 6) return; const from = this.sec(step.yours) + 0.25, W = this.prize(step), q = (t - from) % 6.4; if (t < from || t > W + 0.5) return; let e = during(q, 0, 2.7, 0.55) * (1 - after(t, W, 0.45)); for (const [a, b] of this.busy(step, true)) e *= 1 - during(t, a - 0.4, b + 0.4, 0.4); if (step.act === 'fear') { this.turnsTo(p, this.childAt, 0.75 * after(t, from, 0.8) * (1 - after(t, W, 0.6))); return; } if (e <= 0) return;
    this.turnsTo(p, this.childAt, e * 0.9); p.wide = mix(p.wide, 0.85, e); p.low = mix(p.low, 0.15, e); p.tilt = mix(p.tilt, 0.04, e); const f = 0.72 + 0.5 * Math.sin(q * 9); p.right = mix(p.right, f, e); p.roll += 0.07 * Math.sin(q * 9 - 0.6) * e;
  }
  /** Her face to a place, `e` of the way. */
  turnsTo(p, [x, y, z], e) { const d = Math.atan2(x - p.x, z - p.z) - p.yaw; p.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * e; p.to = p.to.map((v, c) => mix(v, [x, y, z][c], clamp01(e * 1.1))); }
  /** When the story needs all of her: [from, to]. `plain`: without what a won game brings. */
  busy(step, plain) {
    const m = this.marks(step), W = plain || !(m.W < Infinity) ? null : m.W, list = this.leaps(step).filter((l) => !plain || l.u !== m.again).map((l) => [l.u - 1.4, l.u + l.long + 1.7]);
    if (step.act === 'hello') list.push([0, m.name + 2.2], [m.feet - 0.1, m.back + 1.4]); if (step.act === 'queen') { list.push([0, m.crown + 0.5], [m.proud - 0.2, m.proud + 4.3]); if (W) list.push([W, W + 4]); } if (step.act === 'water') list.push([0, m.word + 1.4]); if (step.act === 'fear') { list.push([m.near - 0.3, W ? W + 4.6 : 99]); } if (step.act === 'out') { list.push([0, m.round + 3.5]); if (W) list.push([W, W + 4.4]); } if (step.act === 'home') { list.push([0, 1.3], [m.life - 0.6, m.kiss + 1.5]); if (W) list.push([W, W + 4.4]); }
    if (step.act === 'together') for (const l of step.lines) { if (l.act === 'fear') list.push([l.key - 0.9, l.key + 1.5]); if (l.act === 'out') list.push([l.from - 0.2, l.to]); } if (step.act === 'bye') list.push([0, 1.2]); return list;
  }
  /** Which answer she gives to a touch at second `at`: 'blows', 'spins', or in a great moment only a 'few' bubbles, and the next time she shuts her eyes and 'shines'. */
  answer(step, at, n) { const D = step.act === 'together' ? step.at.music[1] : null, rings = D && at > D[0] - 0.6 && at < D[1] + 0.4, to = n % 2 || rings ? 'spins' : 'blows', long = to === 'spins' ? 1.3 : 2.1; return this.busy(step).some(([a, b]) => at < b && at + long > a) || (rings && n % 2) ? (n % 2 ? 'shines' : 'few') : to; }
  /** Somebody touched her: she turns to the child, looks it in the eyes and blows bubbles; the next time she spins about herself and glitters. */
  touched(step, t, p, child) {
    const q = this.touch?.('queen', t, step); if (!q || q.s > 2.2) return; const { s } = q; if (q.kind === 'few' || q.kind === 'shines') { p.glit = Math.max(p.glit, 1 + during(s, 0, 1.2, 0.2)); if (q.kind === 'shines') p.lid = Math.max(p.lid, 0.9 * during(s, 0.05, 0.75, 0.16)); return; }
    if (q.kind === 'spins') { if (s >= 1.3) return; const k = smooth(s / 1.25), h = Math.sin(PI * k); p.yaw += 2 * PI * k; p.turn += 0.9 * h; p.glit = Math.max(p.glit, 1 + h); p.y += 0.05 * h; p.open = Math.max(p.open, 0.5 * h); p.left = mix(p.left, 1, h); p.right = mix(p.right, 1, h); return; }
    const e = during(s, 0, 2.1, 0.42), blows = during(s, 0.12, 1.45, 0.16); this.turnsTo(p, child, e * 0.96); p.pitch = mix(p.pitch, 0.1, e); p.wide = mix(p.wide, 1, e); p.lid *= 1 - e; p.round = Math.max(p.round, 0.9 * blows); p.open = Math.max(p.open * (1 - blows), 0.3 * blows, 0.45 * during(s, 1.4, 2.1, 0.2)); p.glit = Math.max(p.glit, 1 + 0.6 * e); p.low = mix(p.low, 0.25, during(s, 1.3, 2.1, 0.25)); p.right = mix(p.right, 0.72 + 0.5 * Math.sin(s * 10), during(s, 1.2, 2.1, 0.25));
  }

  /** Two hands lift her out: her colour goes, she has no air. At once she is in the water again; colour and shine flow back. */
  outside(m, t, clock, p, sings, waves, step) {
    const held = after(t, m.lift + 0.3, 0.4) * (1 - after(t, m.back + 0.12, 0.3)), pale = after(t, m.pale - 0.12, 0.45) * (1 - after(t, m.back + 0.45, 1.1)), ill = Math.max(after(t, m.lift + 0.25, 0.4) * (1 - after(t, m.back + 0.5, 0.6)), 0), gasp = during(t, m.pale - 0.1, m.back + 0.3, 0.15); if (t < m.lift + 0.2) sings(step.notes);
    p.pitch *= 1 - 0.85 * during(t, m.lift - 0.3, m.back + 0.9, 0.2); p.pale = pale * 0.52; p.glit = mix(1, 0.15, pale) + 1.3 * during(t, m.back + 0.9, m.well + 1.6, 0.5); p.amp = mix(p.amp, 0.1, held); p.left = mix(p.left, 0.12, held); p.right = mix(p.right, 0.12, held); p.arch = 0.22 * held; p.y += 0.01 * Math.sin(t * 9) * gasp; p.pitch += 0.12 * held; p.roll += 0.05 * Math.sin(t * 5.5) * held;
    p.smile = mix(p.smile, -0.7, ill); p.tilt = Math.max(p.tilt, 0.2 * ill); p.low = mix(p.low, 0.1, ill); p.wide = mix(p.wide, 0.9, ill); p.lid = Math.max(p.lid * (1 - ill), 0.34 * during(t, m.pale + 0.25, m.back + 0.4, 0.3)); p.open = Math.max(p.open, gasp * (0.32 + 0.3 * Math.sin((t - m.pale) * 8.5))); p.round = Math.max(p.round, 0.85 * gasp); p.gill = mix(p.gill, 0.5 + 0.5 * Math.sin(t * 13), gasp); p.to = p.to.map((v, c) => mix(v, [1.7, 1.9, -1.7][c], during(t, m.lift - 0.4, m.lift + 0.7, 0.3) * 0.6));
    // The first deep breath; then she looks up to the girl, and laughs.
    const breath = during(t, m.back + 0.5, m.well + 0.6, 0.3); p.open = Math.max(p.open, 0.5 * breath * (0.5 + 0.5 * Math.sin((t - m.back) * 7))); p.round = Math.max(p.round, 0.6 * breath); p.gill = mix(p.gill, 0.5 + 0.5 * Math.sin(t * 9), breath); p.lid = Math.max(p.lid, 0.8 * during(t, m.back + 0.55, m.back + 1.2, 0.2)); const glad = during(t, m.well, m.round + 0.3, 0.3); p.to = p.to.map((v, c) => mix(v, [1.6, 2.0, -1.7][c], glad)); p.pitch += 0.3 * glad; p.open = Math.max(p.open, 0.55 * during(t, m.well + 0.2, m.round, 0.25)); waves(m.well + 0.1, m.round); waves(m.round + 2.9, m.round + 5.2);
  }
  /** At home: his finger comes to the water, and this time she comes to it by herself. */
  athome(m, t, clock, p, waves) {
    const kiss = during(t, m.kiss - 0.05, m.kiss + 0.62, 0.16), near = during(t, m.kiss - 0.8, m.kiss + 0.9, 0.4); p.pitch += 0.5 * near; p.round = Math.max(p.round, kiss); p.open = Math.max(p.open, 0.22 * kiss); p.lid = Math.max(p.lid, 0.9 * kiss); p.to = p.to.map((v, c) => mix(v, [0.34, LEVEL + 0.1, -1.42][c], near)); p.glit = Math.max(p.glit, 1 + 1.2 * during(t, m.kiss, m.kiss + 3, 0.4)); p.wide = mix(p.wide, 0.9, during(t, m.kiss + 0.7, m.kiss + 3.2, 0.3)); p.open = Math.max(p.open, 0.5 * during(t, m.kiss + 0.8, m.kiss + 2.0, 0.25)); p.low = mix(p.low, 0.25, during(t, m.kiss + 1.0, m.kiss + 3.0, 0.4)); waves(m.kiss + 1.5, m.kiss + 3.8);
  }
  /** The whole song: she sings it, and shows every line. */
  dances(step, t, p, sings, waves) {
    sings(step.notes); const L = step.lines, D = step.at.music[1], beat = (k) => (t - step.at.first) / step.beat + k;
    waves(0.8, step.at.first + 0.2); p.wide = mix(p.wide, 0.8, 0.5); p.y += 0.014 * Math.abs(Math.sin(beat(0) * PI / 2)) * during(t, step.at.first, step.at.chord, 0.4) * (this.air(step, t) ? 0 : 1);
    for (const l of L) {
      if (l.act === 'queen') { const e = during(t, l.key - 0.1, l.to + 0.2, 0.3); p.pitch += 0.12 * e; p.glit = Math.max(p.glit, 1 + 1.1 * e); p.low = mix(p.low, 0.2, e); waves(l.key + 0.35, l.to + 0.2); }
      if (l.act === 'fear') { const f = l.key, e = after(t, f - 0.04, 0.1) * (1 - after(t, f + 1.25, 0.6)); p.to = p.to.map((v, c) => mix(v, [0.3, 1.05, -1.5][c], during(t, f - 0.9, f + 0.12, 0.3))); p.wide = mix(p.wide, 1, e); p.smile = mix(p.smile, -0.45, e); p.open = Math.max(p.open, 0.55 * during(t, f - 0.02, f + 0.6, 0.1)); p.round = Math.max(p.round, 0.7 * during(t, f - 0.02, f + 0.6, 0.12)); p.lid *= 1 - e; }
      // "Take her out"? No, no: she shakes her head, and looks at the child.
      if (l.act === 'out') { const e = during(t, l.from + 1.3, l.to + (l === L[7] ? -1.35 : -0.25), 0.3); p.yaw += 0.34 * Math.sin((t - l.from) * PI / step.beat) * e; p.smile = mix(p.smile, 0.35, e); p.wide = mix(p.wide, 0.85, e); }
    }
    const spins = during(t, D[0] + 0.3, D[1] - 0.3, 0.5); p.open = Math.max(p.open, spins * (0.3 + 0.25 * Math.sin(beat(0) * PI))); p.glit = Math.max(p.glit, 1 + 0.25 * spins); p.left = mix(p.left, 0.6 + 0.45 * Math.sin(beat(0) * PI), spins); p.right = mix(p.right, 0.6 + 0.45 * Math.sin(beat(0.5) * PI), spins);
  }

  /** Mixed out of the step before while a new one begins; `last` is { i, t } or nothing. */
  flow(i, t, clock, child, last, over = 1.25) {
    const to = this.pose(i, t, clock, child); if (!last || t >= over) return to; const from = this.pose(last.i, last.t + t, clock, child); for (const [n, round] of [['yaw', 2 * PI], ['phase', 2 * PI]]) from[n] = to[n] + Math.atan2(Math.sin(from[n] - to[n]), Math.cos(from[n] - to[n])) * (round ? 1 : 1); return blend(from, to, smooth(t / over));
  }
  /** The place over the middle of her head. */
  static over(p) { const f = B * 0.265 * p.size; return [p.x + Math.sin(p.yaw) * f, p.y, p.z + Math.cos(p.yaw) * f]; }
  /** Where her mouth is when she stands like this. */
  static mouth(p) { const f = B * 0.49 * p.size, c = Math.cos(p.pitch ?? 0); return [p.x + Math.sin(p.yaw) * f * c, p.y + Math.sin(p.pitch ?? 0) * f - 0.02, p.z + Math.cos(p.yaw) * f * c]; }
}
