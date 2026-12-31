/**
 * What answers to a touch in "Patterns" (rangoli.js). Every thing has two answers, one after the other; the answer goes by its
 * own time and never stops the voice or the row. A thing of the row that is touched hops, and all that are like it hop too: that is how
 * one hears a pattern with the fingers. What a touch is and how it is remembered: phulwari-touch.js. Registers nothing.
 */
import { Touch, hold, swing } from './phulwari-touch.js';
import { PLACES } from './rangoli-chauki.js';
import { BASKETS, POWDER } from './rangoli-deepak.js';
import { cheer, wave } from './rangoli-chaal.js';
import { TAU, clamp01, during, smooth } from './rangoli-stuff.js';

export class Chhuo extends Touch {
  constructor(el, play) {
    super(el); this.play = play; const { set } = play, at = (out, p) => set.localToWorld(out.set(...p)); PLACES.forEach((_, n) => this.add(`p${n}`, 0.21, (out) => { const p = play.shown?.[n]; return p ? at(out, [p.at[0], p.at[1] + p.up, p.at[2]]) : false; }));
    this.add('girl', 0.27, (out) => { play.girl.headIn(out); return set.localToWorld(out); }); this.add('boy', 0.25, (out) => { play.boy.headIn(out); return set.localToWorld(out); }); this.add('bird', 0.15, (out) => { const p = play.birdAt; return p ? at(out, [p[0], p[1] + 0.12, p[2]]) : false; });
    this.add('left', 0.26, (out) => at(out, [BASKETS[0][0], 0.3, BASKETS[0][2]])); this.add('right', 0.17, (out) => at(out, [BASKETS[1][0], BASKETS[1][1] + 0.1, BASKETS[1][2]])); this.add('lamps', 0.6, (out) => at(out, [-5.0, 2.75, -4.1])); this.add('arches', 0.95, (out) => at(out, [0, 3.5, -7.2])); this.add('powder', 0.6, (out) => at(out, [POWDER[0], 0.1, POWDER[2]]));
  }
  /** What a touch adds to thing `n` of the row: { up, spin, glow }. */
  thing(n, row) { const kind = row[n]?.kind; let up = 0, spin = 0, glow = 0; row.forEach((p, m) => { if (!p || p.kind !== kind) return; const late = 0.12 * Math.abs(m - n); this.of(`p${m}`, (q, t) => { const u = t - late; if (u <= 0) return; if (q === 0) { const k = u / 0.42; up += k < 1 ? 0.11 * 4 * k * (1 - k) : k < 1.6 ? 0.03 * 4 * ((k - 1) / 0.6) * (1 - (k - 1) / 0.6) : 0; } else { spin += TAU * smooth(u / 0.9); up += 0.05 * Math.sin(Math.PI * clamp01(u / 0.9)); } glow = Math.max(glow, 0.7 * hold(u, 0.08, 0.3, 0.7)); }); }); glow = Math.max(glow, 0.32 * this.warm(`p${n}`)); return { up, spin: spin % TAU, glow }; }
  /** What a touch adds to the two children. */
  people(s) { for (const [name, g, D] of [['girl', s.girl, s.G], ['boy', s.boy, s.B]]) { this.of(name, (q, t) => { const k = hold(t, 0.25, 1.7, 0.5); if (q === 0) { D.arms(name === 'girl' ? [null, wave(1, t)] : [wave(0, t), null], k); D.more('smile', k); D.more('laugh', 0.45 * k); D.look(this.play.kids, k); } else { D.arms(cheer(t), k); D.more('laugh', k); D.more('glad', during(t, 0.2, 0.75, 0.12)); g.hop = Math.max(g.hop ?? 0, 0.5 * Math.abs(Math.sin(t * 8)) * k * (t < 1.18 ? 1 : 0)); } }); D.more('smile', 0.7 + 0.3 * this.warm(name)); } }
  /** The rest: { bird: how glad, lamps(i, n), run: light along the arches, spin of the floor picture, jump of the flowers left and right }. */
  others() { const o = { bird: 0, fly: 0, lamps: 0.25 * this.warm('lamps'), run: null, powder: 0.25 * this.warm('powder'), left: 0, right: 0, lampAt: null }; this.of('bird', (q, t) => { if (q === 0) o.bird = Math.max(o.bird, t); else o.fly = Math.max(o.fly, hold(t, 0.3, 1.6, 0.6)); }); this.of('lamps', (q, t) => { if (q === 0) o.lampAt = t * 7; else o.lamps = Math.max(o.lamps, hold(t, 0.15, 1.6, 0.8)); }); this.of('arches', (q, t) => { o.run = q === 0 ? -5.4 + t * 4.5 : 5.4 - t * 4.5; }); this.of('powder', (q, t) => { o.powder = Math.max(o.powder, hold(t, 0.12, 0.9, 0.8)); if (q) o.turn = TAU * smooth(t / 1.6); }); for (const e of ['left', 'right']) this.of(e, (q, t) => { o[e] = q === 0 ? 0.10 * Math.abs(swing(t, 1.4, 1.6)) : 0.16 * Math.abs(swing(t, 2.2, 1.8)); }); return o; }
}
