/**
 * The pebbles on their way: from the heap on the old wall, in his beak over the mouth of the pot,
 * down through the air, plop, through the water to the bottom. And with each one the water rises.
 *
 * In step 7 three go in at the spoken words; in step 8 six, on each "plop" and each "up". Every
 * pebble the child touches is another one: he takes it as soon as his beak is free. What is left
 * in step 8 goes in by itself, so that at its end the water always stands at the top. One list of
 * jobs says all of it (`jobs`): which pebble, when he takes it, when he lets go, when it meets the
 * water. It is worked out from the step's second, the spoken words and the touches, nothing else.
 *
 * Registers nothing.
 */
import { HEAP, LOW, PEBBLES, TOP, heightOf } from './dopahar-pot.js';
import { SEAT, V, clamp01, mix, smooth, some, wave } from './dopahar-stuff.js';

/** In which order they are taken, the topmost first. The last one is the squirrel's: it lies beside it, and it brings it (`OWN`). */
export const ORDER = [13, 11, 9, 10, 8, 5, 6, 3, 1, 4, 2, 0, 7, 12], OWN = 12;
/** Where he lets go: over the mouth of the pot. */
export const MOUTH = V(2.4, 1.27, -2.18);
const GRAVITY = 7.5, SINK = 0.85;
/** How long a pebble falls from his beak to water that stands `y` high in the pot. */
const falls = (y) => Math.sqrt((2 * Math.max(0.05, MOUTH.y - SEAT.pot[1] - y)) / GRAVITY);
/** So many the child may throw in step 7; the rest is for step 8. */
const GUESTS = 4;

export class Kankar {
  constructor(acts, touches, pot) { this.acts = acts; this.touches = touches; this.pot = pot; this.kept = 3; }
  /** How many were in the pot when step `i` began. */
  base(i) { const act = this.acts.plan.steps[i].act; return act === 'plop' ? 0 : act === 'up' ? this.kept : i > 7 ? PEBBLES : 0; }
  /** Every pebble of step `i`: { n: the how manieth in the pot, pick, let, plop }, in seconds of the step. `own`: whether touches count (not for a step that is over). */
  jobs(i, own = true) {
    const { acts } = this, step = acts.plan.steps[i], { act } = step; if (act !== 'plop' && act !== 'up') return [];
    const asked = own && this.touches.i === i ? this.touches.list.filter((p) => p.name === 'pebbles').map((p) => p.at).filter((at) => at < step.length - 2.4) : [], key = `${i}|${acts.lang}|${this.kept}|${asked.join()}`; if (this.key === key) return this.list; this.key = key; const list = this.list = [], base = this.base(i); let free = -9;
    // At a spoken word: the plop is on it, or as soon after it as he can. For a touch, or by himself: he bends down first (`pick`).
    const put = (let_, plop, pick) => { list.push({ n: base + list.length, let: let_, plop, pick }); free = let_ + 0.06; }, room = () => base + list.length < PEBBLES, long = () => falls(heightOf(base + list.length)), add = (plop, pick = null) => { if (!room()) return; const at = Math.max(plop, free + (list.length ? 0.32 + long() : 0)); put(at - long(), at, pick ?? at - long() - 0.3); }, take = (pick) => put(pick + 0.36, pick + 0.36 + long(), pick), hand = (at) => Math.max(at + 0.42, free + 0.34);
    if (act === 'plop') { add(acts.at(i, 'plop'), acts.at(i, 'picked') + 0.1); add(acts.at(i, 'second') + 0.3); add(acts.at(i, 'third') + 0.35); for (const [k, at] of asked.entries()) if (k < GUESTS && hand(at) < step.length - 1.7) take(hand(at)); }
    else {
      const said = ['plop1', 'plop2', 'plop3', 'up1', 'up2', 'up3'].map((w) => acts.at(i, w) + (w[0] === 'u' ? 0.05 : 0)); add(Math.max(said[0], 0.42), -9); let q = 0; for (const at of said.slice(1)) { while (q < asked.length && room() && hand(asked[q]) < at - 1.15) { take(hand(asked[q])); q += 1; } add(at); }
      // What is left: each touch takes one at once; without a touch one goes in after a while.
      let rest = acts.at(i, 'up3') + 2.6; while (room()) { const by = Math.max(rest, free + 0.75), mine = q < asked.length ? hand(asked[q]) : Infinity; if (mine <= by) { take(mine); q += 1; rest = mine + 2.0; } else take(by); }
    }
    // At the end of step 7 he holds the next one ready: with it step 8 begins.
    if (act === 'plop' && base + list.length < PEBBLES) { const next = acts.plan.steps[i + 1], first = Math.max(next.at.plop1[acts.lang] ?? next.at.plop1.en, 0.42) - falls(heightOf(list.length)); list.push({ n: list.length, pick: step.length - 0.8, let: step.length + first, plop: step.length + 99, ready: true }); }
    return list;
  }
  /** How high the water stands in step `i` at second `t`. `sip`: how much was drunk. */
  height(i, t, own = true) { const act = this.acts.plan.steps[i].act; if (i < 6) return LOW; if (act !== 'plop' && act !== 'up') return TOP; return heightOf(this.base(i) + this.jobs(i, own).filter((j) => !j.ready).reduce((s, j) => s + smooth((t - j.plop - 0.02) / 0.6), 0)); }
  /** Rings on the water from the last four that fell in. */
  rings(i, t) { return this.jobs(i).filter((j) => t > j.plop && t - j.plop < 3).slice(-4).map((j) => { const [x, z] = this.enters(j.n); return [x / 0.36, z / 0.36, t - j.plop, 1]; }); }
  /** Where a pebble meets the water, from the middle of the pot: a little towards where it will lie. */
  enters(n) { const b = this.pot.berths[n].at; return [mix(MOUTH.x - SEAT.pot[0], b.x - SEAT.pot[0], 0.55), mix(MOUTH.z - SEAT.pot[2], b.z - SEAT.pot[2], 0.55)]; }
  /** Lays every pebble where it is now. `beak`: the tip of his beak in the set; `roll`: 0 to 1, how far the squirrel has brought its own. */
  lay(i, t, beak, roll = 0) {
    const { pot } = this, base = this.base(i), jobs = this.jobs(i), hop = this.touches.i === i ? this.touches.list.filter((p) => p.name === 'pebbles').at(-1) : null, next = jobs.find((j) => t < j.pick), place = new Map(); if (this.acts.plan.steps[i].act === 'plop') this.kept = Math.max(3, jobs.filter((j) => !j.ready).length);
    for (let n = 0; n < base; n += 1) place.set(ORDER[n], pot.berths[n]);
    for (const j of jobs) { const bed = this.bed(ORDER[j.n], roll), berth = pot.berths[j.n]; if (t < j.pick - 0.04) continue; const q = t - j.plop, turn = berth.turn.clone(); let at;
      if (t < j.let) { at = bed.at.clone().lerp(V(beak.x, beak.y - 0.03, beak.z), smooth((t - j.pick + 0.04) / 0.1)).lerp(MOUTH, smooth((t - j.let + 0.1) / 0.1)); turn.set(0.2, bed.turn.y, 0.1); }
      else { const [ex, ez] = this.enters(j.n), X = SEAT.pot[0] + ex, Z = SEAT.pot[2] + ez, top = SEAT.pot[1] + heightOf(j.n), k = clamp01((t - j.let) / (j.plop - j.let)); if (q < 0) { at = V(mix(MOUTH.x, X, k), MOUTH.y - 0.5 * GRAVITY * (t - j.let) ** 2, mix(MOUTH.z, Z, k)); turn.x += (1 - k) * 2.4; turn.z += (1 - k) * 1.3; }
        else { // In the water it slows down, swings from side to side, knocks and lies.
          const s = clamp01(q / SINK), down = 1 - (1 - s) ** 1.7; at = V(mix(X, berth.at.x, smooth(s)) + 0.03 * Math.sin(q * 9 + j.n) * (1 - s), mix(top, berth.at.y, down) + 0.018 * wave((q - SINK) / 0.16), mix(Z, berth.at.z, smooth(s))); turn.x += 0.9 * Math.sin(q * 8) * (1 - s); turn.z += 0.7 * Math.sin(q * 7 + 1) * (1 - s); } }
      place.set(ORDER[j.n], { at, turn, size: bed.size }); }
    pot.lay((p) => { const now = place.get(p); if (now) return now; const bed = this.bed(p, roll); if (hop && t - hop.at < 0.5 && (p === (next ? ORDER[next.n] : -1) || some(p, 77) > 0.62)) { const s = (t - hop.at) / 0.42; return { at: bed.at.clone().add(V(0, 0.05 * wave(s), 0)), turn: new THREE.Euler(bed.turn.x + 0.5 * wave(s), bed.turn.y, bed.turn.z), size: bed.size }; } return p === OWN ? bed : null; });
  }
  /** Where pebble `p` lies before it is taken. */
  bed(p, roll = 0) { const bed = this.pot.beds[p]; if (p !== OWN) return bed; const k = smooth(roll), x = mix(3.9, HEAP[0] + 0.08, k); return { at: V(x, HEAP[1] + 0.042, mix(-2.4, HEAP[2] + 0.03, k)), turn: new THREE.Euler(0.1, 0.4, -(x - 3.9) / 0.056 * 0.9), size: bed.size }; }
  /** The pebble he holds now, or nothing: the job it belongs to. */
  held(i, t) { return this.jobs(i).find((j) => t >= j.pick && t < j.let) ?? null; }
}
