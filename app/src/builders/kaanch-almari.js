/**
 * The rack of nine in the last step of "Blends" (kaanch.js): three rows of three on the bench, in each place one blend and its thing. The one that is named lights up and its thing comes
 * forward and moves; at "Well done!" all shine. `places`: where each stands. Registers nothing.
 */
import { softDot, sprites } from './finish-kit.js';
import { Dher } from './kaanch-dher.js';
import { AT } from './kaanch-ghar.js';
import { FRAME } from './kaanch-cheez.js';
import { PAIR } from './kaanch-tasveer.js';
import { clamp01, during, mix, quiet, shady, smooth, spots } from './kaanch-log.js';
import { hold, swing } from './kaanch-chhuo.js';

const BACK = -1.90, DEEP = 0.20, WIDE = 2.66, EDGE = 0.045, ROW = 0.600, CELL = (WIDE - EDGE) / 3, CAP = 0.275, FULL = 0.46, Y = AT.bench.y;
/** A tall thing may be a little larger than its square, a broad one a little smaller. */
const SIZE = { block: 1.10, crab: 0.96, flag: 1.10, grapes: 1.14, plate: 0.96, frog: 0.96, snake: 0.94, stone: 0.94, train: 0.92 };
export class Almari {
  constructor(on, stuffs, photos, pairs) {
        const g = this.group = new THREE.Group(); on.add(g); g.visible = false; this.photos = photos; this.pairs = pairs; const wood = new Dher(), z = BACK + DEEP / 2, c = '#b58a60'; for (let r = 0; r <= 3; r += 1) wood.box([WIDE, EDGE, DEEP + (r ? 0 : 0.02)], [0, Y + EDGE / 2 + r * ROW, z], c, { edge: 0.008, long: 0 }); for (let k = 0; k <= 3; k += 1) wood.box([EDGE, ROW * 3 - EDGE, DEEP - 0.01], [-WIDE / 2 + EDGE / 2 + k * CELL, Y + EDGE + (ROW * 3 - EDGE) / 2, z], c, { edge: 0.006, long: 1 }); wood.box([WIDE + 0.06, 0.05, DEEP + 0.05], [0, Y + ROW * 3 + EDGE + 0.022, z], c, { edge: 0.014, long: 0 }); g.add(shady(wood.mesh(stuffs.wood, true), true, true));
    wood.box([WIDE - 0.01, ROW * 3, 0.012], [0, Y + EDGE + ROW * 1.5 - 0.02, BACK - 0.010], '#3a3f48', { edge: 0 }).p.length; g.children[0].geometry.dispose(); g.children[0].geometry = wood.mesh(stuffs.wood, true).geometry;
    this.places = pairs.map((_, i) => [-CELL + (i % 3) * CELL, Y + EDGE + (2 - Math.floor(i / 3)) * ROW, BACK + 0.02]); const panel = new Dher(); for (const [x, y] of this.places) panel.net(1, 1, (u, v) => ({ p: [x + (u - 0.5) * (CELL - EDGE + 0.01), y + v * (ROW - EDGE), BACK], n: [0, 0, 1], c: '#ffffff' })); this.panel = shady(panel.mesh(stuffs.plain, false), false, true); g.add(this.panel); this.tint = this.panel.geometry.attributes.color; this.each = this.tint.count / 9;
    this.dot = softDot(64); this.air = spots(sprites(20, this.dot, { order: 3, glow: 0.5 })); g.add(this.air.mesh); this.touch = [];
  }
  /** Two sheets with the pictures, once they have been taken. */
  hang() { if (this.things) return; this.things = this.photos.board(9, true); this.blends = this.photos.board(9, false); this.group.add(this.things, this.blends); }
  /** `t`, the seconds `T` of the nine words and of "well done". Gives what of it is real now: { thing, place }. */
  show(t, T, clock) {
    const on = t !== null && Boolean(this.things); this.group.visible = on; if (!on) return null; let j = -1; while (j < 8 && t >= T[j + 1] - 0.10) j += 1; const all = during(t, T[9] - 0.1, 99, 0.35), things = [], blends = []; let real = null; this.air.begin();
    this.places.forEach(([x, y, z], i) => {
      const end = i < 8 ? T[i + 1] - 0.06 : T[9] - 0.05, k = during(t, T[i] - 0.08, Math.max(end, T[i] + 0.5), 0.14, 0.22), th = this.touch[i], tap = th ? hold(th.t, 0.1, 0.9, 0.5) : 0, said = t > T[i] ? 1 : 0, wave = all * (0.5 + 0.5 * Math.sin(clock * 3.4 - i * 0.7)), lit = Math.max(k, tap, 0.45 * all + 0.4 * wave), base = said ? [0.085, 0.105, 0.125] : [0.040, 0.066, 0.100], c = [0.42, 0.22, 0.065].map((v, q) => mix(base[q], v, lit)); for (let q = 0; q < this.each; q += 1) this.tint.setXYZ(i * this.each + q, ...c);
      const hop = 0.045 * Math.abs(Math.sin(clock * 5 + i)) * all + (th && !th.n ? 0.07 * Math.max(0, Math.sin(Math.PI * clamp01(th.t / 0.36))) : 0), roll = th?.n ? 0.16 * swing(th.t, 1.4, 1.5) : 0, name = this.photos.things[i], size = FULL * (SIZE[name] ?? 1) * (1 + 0.10 * k), low = (FRAME[name][2] / 2 - FRAME[name][1]) / FRAME[name][2], pop = smooth(k), wide = PAIR * CAP; void low;
      const thing = { i, x: x + 0.212, y: y + 0.278 + hop, z: z + 0.07, size, roll, light: 0.80 + 0.35 * lit }, pair = { i: 9 + i, x: x - 0.205, y: y + 0.262 + hop, z: z + 0.06 + 0.05 * pop, size: wide * (1 + 0.10 * k), light: 0.82 + 0.55 * lit };
      if (i === j && k > 0.02 && !tap) { const grow = 1 + 0.02 * pop; real = { thing: { id: name, q: 6 + t - T[i], act: 99, croak: 99, horn: 99, still: true, touch: { n: name === 'crab' ? 1 : 0, t: Math.max(0, t - T[i] + 0.02) } }, place: { at: [thing.x, thing.y + 0.01 * pop, z + 0.10 + 0.04 * pop], size: thing.size * grow } }; } else things.push(thing); blends.push(pair);
      if (lit > 0.03) this.air.add([x, y + 0.27, z + 0.01], [CELL * 1.15, ROW * 1.15], [1, 0.62, 0.20, 0.30 * lit]);
    }); this.tint.needsUpdate = true; this.air.end(); this.things.lay(things); this.blends.lay(blends); return real;
  }
  remove() { this.group.traverse((m) => { m.geometry?.dispose(); }); this.things?.material.dispose(); this.blends?.material.dispose(); this.air.mesh.material.dispose(); this.dot.dispose(); this.group.removeFromParent(); void quiet; }
}
