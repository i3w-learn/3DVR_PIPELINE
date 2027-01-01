/**
 * HOW THE BIRDS LIVE in "Birds and their nests" (tinka.js): a bird sits still, then its head jerks to another side; it blinks, breathes, tips its tail for balance; it bends its legs before
 * it leaves, brakes with spread wings and tail before it lands, and folds the wings only when it stands. All of it is a sum of a second and of a list of places (`trip`).
 *
 *   trip(t, stops)   where a bird is and how it holds itself, out of `stops`: [{ from, to, at, yaw, pose(u) }]; between two stops it hops (near and quick) or flies
 *   Panchhi          one bird in the place, with the tip of its beak (`bill`) for what it carries
 *
 * Registers nothing.
 */
import { kindOf } from './tinka-chidiya.js';
import { KINDS } from './tinka-jaati.js';
import { TAU, clamp, clamp01, during, mix, smooth, some } from './tinka-stuff.js';
import { turned, wingbeat } from './tinka-udaan.js';

/** The jerks of a head: it looks somewhere, stays, and is at once somewhere else. `rate`: how often a second, `wide`: how far. */
export function glance(t, own = 0, rate = 1.25, wide = 0.75) {
  const q = t * rate + own * 3.7, k = Math.floor(q), at = (n) => { const stay = some(n, own + 5) < 0.3 ? n - 1 : n; return [(some(stay, own + 1) - 0.5) * 2 * wide, (some(stay, own + 2) - 0.55) * 0.42, (some(stay, own + 3) - 0.5) * 0.5]; }, a = at(k - 1), b = at(k), e = smooth((q - k) / (0.085 * rate)), [turn, nod, tilt] = a.map((v, i) => mix(v, b[i], e)); return { turn, nod, tilt };
}
/** The lids: shut for a tenth of a second, every two seconds or so. */
export const blinks = (t, own = 0) => { const q = t / 1.9 + own * 0.37, k = Math.floor(q), d = (q - k - 0.2 - 0.6 * some(k, own + 9)) * 1.9; return Math.max(0, 1 - Math.abs(d) / 0.075); };
/** What it does when it does nothing. */
export function idle(t, own = 0, more = {}) {
  const g = glance(t, own, more.rate, more.wide), flick = Math.floor(t / 1.7 + own), f = (t / 1.7 + own - flick) * 1.7 - 0.5 * some(flick, own + 4), dip = f > 0 && f < 0.36 ? Math.sin((f / 0.36) * TAU) * Math.exp(-f * 4) : 0; return { ...g, blink: blinks(t, own), up: -0.105 + 0.005 * Math.sin(t * 5.2 + own), chest: 0.012 * Math.sin(t * 5.2 + own), ruffle: 0.05 + 0.03 * Math.sin(t * 5.2 + own), tail: { up: 0.05 + 0.22 * dip, fan: 0.12 + 0.12 * Math.abs(dip), side: 0.05 * Math.sin(t * 0.9 + own) }, L: { open: 0.012 * Math.max(0, dip) }, R: { open: 0.012 * Math.max(0, dip) } };
}
/** One way to stand laid over another. */
export function over(a, b, k = 1) { if (k <= 0 || !b) return a; const o = { ...a }; for (const [n, v] of Object.entries(b)) { if (v && typeof v === 'object' && !Array.isArray(v)) o[n] = over(a[n] ?? {}, v, k); else if (Array.isArray(v)) o[n] = v.map((e, i) => mix(a[n]?.[i] ?? e, e, k)); else o[n] = mix(a[n] ?? (n === 'up' ? -0.105 : 0), v, k); } return o; }

const sum = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
/** How it bends before it leaves (`left` seconds are left), and how it takes up the weight when it has come (`come` seconds ago). */
function spring(p, left, come, flew) { const k = left < 0.18 ? smooth((0.18 - left) / 0.14) : 0, c = come < 0.45 ? Math.exp(-come * 9) * Math.cos(come * 11) : 0, fold = flew && come < 0.34 ? 1 - smooth(come / 0.30) : 0; let o = p; if (k > 0) o = over(o, { up: -0.175, pitch: 0.30, turn: 0, nod: -0.1, tilt: 0 }, k); if (c) o = { ...o, up: (o.up ?? -0.105) - 0.05 * c, pitch: (o.pitch ?? 0) + 0.12 * c, tail: { ...o.tail, up: (o.tail?.up ?? 0) + 0.25 * c, fan: (o.tail?.fan ?? 0.12) + 0.5 * Math.max(0, c) } }; if (fold > 0) { const w = { open: 0.86 * fold ** 1.5, flap: 0.55 * fold, spread: 1, sweep: 0.2 * fold }; o = { ...o, L: w, R: w }; } return o; }

/** `rate`: strokes a second in the air; `own`: a number of its own. Gives { at, yaw, roll, pose, air: 0 to 1 how much it flies, n: at which stop, u: seconds there }. */
export function trip(t, stops, { rate = 7, own = 0, life = {} } = {}) {
  let i = 0; while (i < stops.length - 1 && t >= stops[i + 1].from) i += 1; const s = stops[i], next = stops[i + 1];
  if (!next || t < s.to) { const u = t - s.from, flew = i > 0 && (stops[i].from - stops[i - 1].to) > 0.32; let p = idle(t, own, { ...life, ...s.life }); if (s.pose) p = s.pose(u, p) ?? p; return { at: [...s.at], yaw: s.yaw, roll: 0, pose: spring(p, next ? s.to - t : 9, i > 0 ? u : 9, flew), air: 0, n: i, u }; }
  const T = next.from - s.to, k = clamp01((t - s.to) / T), a = s.at, b = next.at, D = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), p = idle(t, own, life);
  if (T <= 0.32) { /* a hop */ const h = 4 * k * (1 - k), w = { open: 0.22 * h, flap: 0.3 * h + 0.2, spread: 0.6 }; const at = sum(a, b, k); at[1] += h * Math.min(0.09, 0.03 + 0.22 * D); return { at, yaw: turned(s.yaw, next.yaw, smooth(k)), roll: 0, air: 0, n: i, u: 0, pose: over({ ...p, turn: 0, tilt: 0 }, { up: -0.075, pitch: 0.12, tuck: 0.42 * h, L: w, R: w, tail: { up: -0.2 * h, fan: 0.35 * h + 0.12, side: 0 } }) }; }
  const e = (q) => { const c = clamp01(q); return mix(c, c * c * (3 - 2 * c), 0.8); }, bow = next.bow ?? Math.min(0.30, 0.10 + 0.10 * D), P = (q) => { const o = sum(a, b, e(q)), f = Math.sin(Math.PI * clamp01(q)); o[1] += bow * f * (0.6 + 0.4 * (1 - q)) - 0.05 * Math.sin(TAU * clamp01(q)) * Math.min(1, D); return o; }, p0 = P(k), p1 = P(k + 0.03), p2 = P(k - 0.03), way = Math.atan2(p1[0] - p2[0], p1[2] - p2[2]), flat = Math.hypot(b[0] - a[0], b[2] - a[2]) > 0.1, head = flat ? way : s.yaw;
  const yaw = k < 0.5 ? turned(s.yaw, head, smooth(k / 0.24)) : turned(head, next.yaw, smooth((k - 0.66) / 0.32)), brake = smooth((k - 0.70) / 0.24), go = 1 - smooth(k / 0.12), beat = (t - s.to) * rate + 0.05, w = wingbeat(beat, 1 - 0.25 * brake, Math.max(brake, 0.5 * go)), open = smooth((t - s.to) / 0.07), wing = (v) => ({ ...v, open: v.open * open }); p0[1] += w.bob * 0.5 * (1 - brake);
  return { at: p0, yaw, roll: clamp(-Math.atan2(Math.sin(next.yaw - s.yaw), Math.cos(next.yaw - s.yaw)) * 0.12, -0.35, 0.35) * Math.sin(Math.PI * k), air: 1, n: i, u: 0, pose: { up: -0.08, pitch: w.pitch * (1 - 0.6 * go), L: wing(w.L), R: wing(w.R), tail: w.tail, tuck: w.tuck * (1 - go), ruffle: w.ruffle, nod: 0.05, turn: 0, tilt: 0, blink: 0, beak: 0 } };
}
/** The working in of a fibre: the head goes in and trembles, comes out, goes in again. `u` seconds. */
export function weaves(u, deep = 1) { const f = (u * 1.35) % 1, k = smooth(f / 0.2) * (1 - smooth((f - 0.62) / 0.25)), shake = k * Math.sin(u * TAU * 7.5); return { pitch: 0.34 * deep + 0.16 * k * deep, nod: 0.30 * deep + 0.30 * k * deep, turn: 0.10 * shake + 0.22 * Math.sin(Math.floor(u * 1.35) * 2.1), tilt: 0.12 * shake, long: 0.012 * k, up: -0.125 - 0.02 * k, tail: { up: 0.14 * k + 0.03 * shake, fan: 0.2, side: 0.05 * shake }, ruffle: 0.12, grip: 0.7 }; }
/** It calls: the beak opens so often, the throat goes with it. `list`: the seconds of the calls, `long` how long each lasts. */
export function calls(t, list, long = 0.16) { let k = 0; for (const a of list) k = Math.max(k, during(t, a, a + long, 0.04, 0.06)); return k; }

export class Panchhi {
  constructor(set, kind, far = false) { const B = this.kind = kindOf(KINDS[kind], far); this.K = KINDS[kind]; this.bird = new B(); this.air = new THREE.Group(); this.air.rotation.order = 'YXZ'; this.air.add(this.bird.group); set.add(this.air); this.set = set; this.air.visible = false; this.air.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.userData.castShadow = o.userData.receiveShadow = true; } }); const last = this.K.bill.upper.at(-1), low = this.K.bill.lower.at(-1); this.tip = [0, ((last[0] + low[0]) / 2 - 1.055 + 0.004) * this.K.head, (last[1] - 0.012 - 0.175) * this.K.head]; this.M = new THREE.Matrix4(); this.v = new THREE.Vector3(); }
  get triangles() { return this.bird.triangles; }
  /** `b`: what `trip()` gives, or nothing: it is not there. */
  show(b) { this.air.visible = Boolean(b) && b.hidden !== true; this.now = b; if (!this.air.visible) return; this.air.position.set(...b.at); this.air.scale.setScalar(b.size ?? 1); this.air.rotation.set(b.lean ?? 0, b.yaw, b.roll ?? 0); this.bird.pose(this.kind.stand({ grip: 0.55, ...b.pose })); this.air.updateMatrixWorld(true); }
  /** The tip of its beak in the place, `more` metres before it; and which way is across the beak, ahead and up. */
  bill(more = 0) { const h = this.bird.o.head, inv = this.M.copy(this.set.matrixWorld).invert(), p = (x, y, z) => this.v.set(x, y, z).applyMatrix4(h.matrixWorld).applyMatrix4(inv).toArray(), [, y, z] = this.tip, s = more / this.K.size, o = p(0, y, z + s), dir = (q) => { const d = q.map((v, i) => v - o[i]), l = Math.hypot(...d) || 1; return d.map((v) => v / l); }; return { at: o, side: dir(p(0.1, y, z + s)), ahead: dir(p(0, y, z + s + 0.1)), up: dir(p(0, y + 0.1, z + s)) }; }
  /** How far the tip of its beak is from its `at` when it holds itself like this: so a scene can put the tip exactly where it works. Remembered by `key`. */
  reach(key, pose, yaw) { this.known ??= new Map(); if (this.known.has(key)) return this.known.get(key); const { air } = this, was = [air.position.clone(), air.rotation.clone()]; air.position.set(0, 0, 0); air.rotation.set(0, yaw, 0); this.bird.pose(this.kind.stand({ grip: 0.55, ...pose })); air.updateMatrixWorld(true); const inv = this.M.copy(this.set.matrixWorld).invert(), h = this.bird.o.head; const [, y, z] = this.tip, r = this.v.set(0, y, z).applyMatrix4(h.matrixWorld).applyMatrix4(inv).toArray(); air.position.copy(was[0]); air.rotation.copy(was[1]); this.known.set(key, r); return r; }
  remove() { this.bird.remove(); this.air.removeFromParent(); }
}
/** A fibre held in a beak. `cross`: 1 or -1 it lies across, 0 it points along; `off`: where along it the beak holds it, -0.5 to 0.5; `droop`: how far its ends hang, in metres. */
export function held(b, { long = 0.3, cross = 1, off = 0, droop = 0.02, r = 0.003, hue = '#c9a45c', flat = false, seed = 1, tilt = 0 }) {
  const d = b.side.map((v, i) => v * cross + b.ahead[i] * (1 - Math.abs(cross)) + b.up[i] * tilt), l = Math.hypot(...d) || 1, u = d.map((v) => v / l), end = (k) => b.at.map((v, i) => v + u[i] * long * (k - off) - (i === 1 ? droop * Math.abs(k - off) * 2 : 0)), a = end(-0.5), c = end(0.5), m = end(0), q = b.at.map((v, i) => (Math.abs(off) < 0.2 ? v : m[i])); return { a, b: q.map((v, i) => 2 * v - (a[i] + c[i]) / 2), c, r, hue, flat, n: b.up, own: (seed * 0.618) % 1, seed };
}
