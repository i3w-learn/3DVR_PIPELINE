/**
 * What answers a touch in "चंदा मामा दूर के". In every step the child can touch what the line
 * is about, and it answers at once with a small act of its own; touched again it does something
 * else. Nobody has to: nothing waits for a touch, no voice stops for it, and it leaves nothing
 * behind. Where the pointer rests there is a soft breath of light, no ring and no arrow.
 *
 *   he himself  winks and twirls his moustache  ·  laughs from the belly, and sparks fly off him
 *   Munna       hops and laughs; when he sulks he peeps  ·  is tickled; when he sulks: no, no!
 *   his sister  hops, and her plaits fly  ·  is tickled
 *   the kitten  stretches  ·  shakes its head
 *   a lamp      its flame dances  ·  it leaps up and throws sparks
 *   the pan     sizzles, the puas jump  ·  one turns over in the air
 *   the plate   the puas hop  ·  they run once round
 *   a new cup   hops and turns  ·  rocks and glitters
 *   the red cup its pua peeps out  ·  it glitters
 *   the pieces  jump  ·  glitter
 *   the neem    the wind goes through it and leaves fall  ·  fireflies come out
 *   a star      falls a little way and climbs back  ·  flares up
 *
 * Here is only what is touched, where, and since when; each thing does its answer itself
 * (`answer` in angna-late.js and angna-kids-late.js, `felt` in angna-things.js and angna-cups.js).
 */
import { TAU, clamp01, during, some } from './angna-stuff.js';

/** Everything that can be touched. */
export const THINGS = ['mama', 'munna', 'didi', 'kitten', 'lamp', 'niche', 'pan', 'plate', 'redcup', 'pieces', 'cup0', 'cup1', 'cup2', 'star0', 'star1', 'star2', 'star3', 'star4', 'star5', 'neem'];
/** An answer is over after so many seconds, and so long the thing itself does not listen again; all others do. */
export const LONG = 2.6, REST = 0.35;

export class Touches {
  /** `game`: makes the places that a pointer can meet (`target`) and lends its soft light. */
  constructor(game) {
    this.game = game; this.list = []; this.i = -1; this.t = 0; this.at = {}; this.warm = {};
    this.hits = THINGS.map((name) => { const over = new Set(); this.warm[name] = 0; return { name, over, box: game.target(() => this.open(name), over, () => this.touch(name), 1, 1, ['touch', name]) }; });
  }
  open(name) { return Boolean(this.at[name]) && this.t > 0.2 && this.t - (this.list.findLast((p) => p.name === name)?.at ?? -9) > REST; }
  touch(name) { this.list.push({ name, at: this.t, n: this.list.filter((p) => p.name === name).length + 1 }); if (this.list.length > 40) this.list.shift(); }
  /** Called first in every frame: a new step, or a step begun again, knows of no touch. */
  see(i, t) { if (i !== this.i || t < this.t - 0.4) this.list = []; this.i = i; this.t = t; }
  /** How `name` was touched last in step `i`: { s: seconds since then, n: the how manieth touch, odd: whether it is the first answer }; or null. */
  felt(name, i, t) { if (i !== this.i) return null; const p = this.list.filter((q) => q.name === name && t >= q.at).at(-1); return p && t - p.at < LONG ? { s: t - p.at, n: p.n, odd: p.n % 2 === 1 } : null; }
  /** `at`: { name: [x, y, z, wide, high] } in the room: what is there to be touched now. */
  show(at, dt, clock) {
    this.at = at; const { halo } = this.game; for (const { name, over, box } of this.hits) {
      const p = at[name]; if (p && box.object3D) { box.object3D.position.set(p[0], p[1], p[2]); box.object3D.rotation.y = Math.atan2(-p[0], 0.22 - p[2]); box.object3D.scale.set(p[3], p[4], 1); }
      this.warm[name] += ((p && over.size ? 1 : 0) - this.warm[name]) * Math.min(1, dt * 8); const w = this.warm[name]; if (p && w > 0.02) halo.add(p[0], p[1], p[2] - (p[5] ?? 0.12), p[3] * 2.1, p[4] * 1.75, '#ffd58a', (0.5 + 0.14 * Math.sin(clock * 3.2)) * w * (p[5] < 0 ? 0.3 : 1), 0);
    }
  }
  remove() { for (const h of this.hits) h.box.remove(); }
}

/** Sparks that fly off a place and are gone: `s` seconds after the touch. */
export function sparks(into, s, [x, y, z], { many = 12, far = 0.5, up = 0.25, size = 0.07, long = 1.1, color = '#ffe9b0', seed = 0 } = {}) {
  if (s < 0 || s > long) return; const k = s / long, out = 1 - (1 - k) ** 2.2; for (let i = 0; i < many; i += 1) { const a = (i / many) * TAU + some(i + seed, 811), r = far * (0.55 + 0.6 * some(i + seed, 812)) * out; into.add(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8 + up * out - 0.32 * k * k, z + 0.06, size * (1 - k * 0.6), size * (1 - k * 0.6), color, clamp01(1.4 * (1 - k)), a); }
}
/** Two little hops, the second lower. */
export const hops = (s, high = 0.08, long = 0.42) => (s < 0 || s > long * 2 ? 0 : high * (s < long ? 1 : 0.55) * Math.abs(Math.sin((Math.PI * s) / long)));
/** How far an answer is on: quickly there, softly gone. */
export const on = (f, long = 1.8, soft = 0.2) => (f ? during(f.s, 0.01, long, soft) : 0);
