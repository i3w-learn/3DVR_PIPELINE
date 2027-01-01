/**
 * Steam and small lights of "Safe at home" (hifazat.js): the steam of the iron, the soft red warning about a hot thing, the blue flicker in the socket, the
 * green glow of what is safe, the gleam that runs along a blade. All of them are small pictures in two draw calls. Registers nothing.
 */
import { glowStar, picture, softDot, sprites } from './finish-kit.js';
import { TAU, clamp01, smooth, some } from './hifazat-stuff.js';

const lump = (x, y, n) => { const h = (i, j) => some(i * 7 + j * 131, n), i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
/** One puff: a ball of mist with lumps in it, thin at its edge. */
const puff = () => picture(128, (x, y) => { const r = Math.hypot(x, y), n = 0.6 * lump(x * 2.4 + 5, y * 2.4 + 5, 1) + 0.4 * lump(x * 5 + 9, y * 5 + 9, 2), k = (1 - smooth(r / 0.98)) * (0.55 + 0.45 * n); return [1, 1, 1, Math.max(0, k)]; });
export class Bhaap {
  constructor(set) { this.set = set; this.mist = sprites(46, puff(), { order: 4 }); this.light = sprites(40, softDot(96), { order: 5, glow: 0.45 }); this.star = sprites(14, glowStar(128), { order: 6, glow: 1 }); set.add(this.mist.mesh, this.light.mesh, this.star.mesh); for (const s of [this.mist, this.light, this.star]) s.mesh.frustumCulled = false; }
  begin() { this.mist.begin(); this.light.begin(); this.star.begin(); }
  end() { this.mist.end(); this.light.end(); this.star.end(); }
  /**
   * Steam from a moving thing: every puff was born where the thing was then. `place(q)` gives [x, y, z] of the sole at second `q` (or null: no steam then);
   * `t` now, `k` how much, `way` how far the air carries it aside.
   */
  steam(place, t, k = 1, { many = 30, life = 1.9, rise = 0.36, wide = 0.10, way = 0 } = {}) { const gap = life / many, first = Math.floor(t / gap); for (let n = 0; n < many; n += 1) { const i = first - n, born = i * gap, age = (t - born) / life; if (age < 0 || age >= 1) continue; const p = place(born, i); if (!p) continue; const s = some(i, 3), a = some(i, 4) * TAU, up = 1 - (1 - age) ** 1.7, r = 0.035 + 0.07 * age; this.mist.add(p[0] + way * age ** 1.4 + Math.cos(a) * r * 1.3 + 0.03 * Math.sin(age * 5 + i), p[1] + rise * up * (0.75 + 0.5 * s), p[2] + Math.sin(a) * r * 0.6, wide * (0.9 + 2.0 * age), wide * (0.9 + 2.4 * age), '#ffffff', k * 0.80 * smooth(age * 6) * (1 - age) ** 1.25, i * 1.7 + age * (s - 0.5) * 2.4); } }
  glow(x, y, z, wide, hue, k, tall = wide) { if (k > 0.004) this.light.add(x, y, z, wide, tall, hue, Math.min(1, k)); }
  spark(x, y, z, wide, hue, k, turn = 0) { if (k > 0.004) this.star.add(x, y, z, wide, wide, hue, Math.min(1, k), turn); }
  remove() { for (const s of [this.mist, this.light, this.star]) s.dispose(); }
}
