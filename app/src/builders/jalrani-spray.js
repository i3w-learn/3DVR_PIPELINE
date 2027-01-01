/**
 * Water that flies and air that rises, over and under the pond (jalrani.js): the
 * splash of a leap (as in "Jack and Jill", panghat-pail.js), bubbles from the queen's
 * mouth, the crown of drops before it is gold, and sand that whirls up behind her.
 */
import { picture, softDot, sprites } from './finish-kit.js';
import { Spray } from './panghat-pail.js';
import { LEVEL, RINGS, TAU, U, after, clamp01, mix, smooth, some } from './jalrani-stuff.js';

/** A bubble: a bright rim, clear inside, the window of the sky at its upper left. */
const ball = () => picture(64, (x, y) => { const r = Math.hypot(x, y), rim = Math.exp(-(((r - 0.8) / 0.09) ** 2)), sky = Math.exp(-((x + 0.36) ** 2 + (y - 0.38) ** 2) * 26), low = Math.exp(-((x - 0.34) ** 2 + (y + 0.4) ** 2) * 18); return [1, 1, 1, clamp01((0.62 * rim + 0.95 * sky + 0.35 * low + 0.03) * (1 - smooth((r - 0.88) / 0.1)))]; });

export class PondSpray extends Spray {
  constructor(set) { super(set); this.bubbles = sprites(260, ball(), { order: 4 }); this.sand = sprites(64, softDot(48), { order: 3 }); this.gold = sprites(24, softDot(48), { order: 7, glow: 0.9 }); this.all.push(this.bubbles, this.sand, this.gold); set.add(this.bubbles.mesh, this.sand.mesh, this.gold.mesh); }
  /** `s` seconds since they began to come out of a place: `many` in `long` seconds; `from(second)` says where the place was; `away`: how far they go to both sides, so that her face stays free. */
  rise(s, from, { many = 24, long = 1, own = 1, size = 1, away = 0 } = {}) {
    for (let n = 0; n < many; n += 1) { const born = long * ((n + some(n, own)) / many), a = s - born; if (a < 0) continue; const [x, y, z] = from(born), fast = 0.34 + 0.24 * some(n, own + 1), up = y + fast * a - 0.12 * fast * (1 - Math.exp(-a * 5)), r = (0.009 + 0.02 * some(n, own + 2) ** 2) * size * (0.7 + 0.3 * after(a, 0, 0.3)) * (1 + 0.25 * a); if (up > LEVEL - r * 0.5) continue; const sway = 0.02 * Math.sin(a * 7 + n * 1.9) * Math.min(1, a * 2), out = 0.13 * (some(n, own + 3) - 0.5) * (0.35 + 0.65 * Math.min(1, a * 3)); this.bubbles.add(x + sway + out * 1.6 + away * (n % 2 ? 1 : -1) * (0.75 + 0.5 * some(n, own + 4)) * smooth(a / 0.34), up, z + 0.02 + out * 0.6, r * 2 * (1 + 0.1 * Math.sin(a * 13 + n)), r * 2, '#f2fffb', 0.85 * after(a, 0, 0.08)); }
  }
  /** Water that runs out of two hands: a clear cord with bright beads in it, down to the pond. */
  pour(clock, [x, y, z], much, floor) {
    if (much <= 0.01) return; const deep = y - floor, long = Math.sqrt(deep / 4.9);
    for (let i = 0; i < 9; i += 1) { const v = (i + 0.5) / 9, w = (0.075 - 0.035 * v) * much * (1 + 0.14 * Math.sin(clock * 13 - i * 1.7)); this.sand.add(x + 0.007 * Math.sin(clock * 9 - i), y - deep * v * v, z, w, deep * (0.14 + 0.2 * v), '#bfe6f5', 0.62 * much, 0); }
    for (let i = 0; i < 42; i += 1) { const q = clock / long + some(i, 61), n = Math.floor(q), k = q - n; if (some(i * 7 + n * 13, 62) > much) continue; const out = (some(i + n * 5, 63) - 0.5) * (0.05 + 0.1 * k), big = 0.013 + 0.012 * some(i + n * 3, 64); this.drops.add(x + out, y - deep * k * k, z + 0.012, big, big * (1.3 + 2.4 * k), i % 3 ? '#ffffff' : '#dff3fc', 0.95); }
    for (let i = 0; i < 16; i += 1) { const q = clock * 2.6 + some(i, 71), n = Math.floor(q), s = (q - n) / 2.6, a = some(i + n * 9, 72) * TAU, o = 0.12 + 0.3 * some(i + n * 9, 73), py = floor + (0.7 + 0.6 * some(i + n, 74)) * s - 4.9 * s * s; if (py > floor) this.drops.add(x + Math.cos(a) * o * s * 1.6, py, z + Math.sin(a) * o * s, 0.013, 0.017, '#ffffff', 0.9 * much); }
  }
  /** Sand whirls up from the floor. */
  whirl(s, [x, y, z], own = 1) { if (s < 0 || s > 2.6) return; for (let n = 0; n < 40; n += 1) { const a = some(n, own) * TAU + s * (1.6 - 0.4 * s), r = (0.05 + 0.34 * some(n, own + 1)) * smooth(s / 0.8) + 0.03, up = 0.24 * some(n, own + 2) * smooth(s / 0.7), w = (0.05 + 0.11 * some(n, own + 3)) * (0.7 + 0.9 * smooth(s / 1.4)); this.sand.add(x + Math.cos(a) * r * 1.3, y + 0.03 + up, z + Math.sin(a) * r * 0.6, w, w * 0.8, n % 3 ? '#dcc79a' : '#b99f70', 0.42 * smooth(s / 0.14) * (1 - smooth((s - 0.6) / 1.9)), n); } }
  /** Rings on the water: [when, x, z, how strong] in seconds of the step. */
  touch(t, list) { const live = list.filter(([at]) => t >= at && t - at < 3.3).sort((a, b) => b[0] - a[0]).slice(0, RINGS); U.rings.value.forEach((r, n) => { const l = live[n]; if (l) r.set(l[1], l[2], U.beat.value - (t - l[0]), l[3]); else r.set(0, 0, -99, 0); }); }
  /** The crown while it is still water: clear beads at `places` of the set, `e` how much of it is there, `turn` to gold. */
  crown(places, e, turn, clock) { if (e <= 0) return; const many = places.length; places.forEach(([x, y, z], n) => { const k = smooth(e * 1.3 - (n / many) * 0.3); if (k <= 0) return; const peak = n >= 24 && n % 3 === 2, w = (peak ? 0.04 : n >= 24 ? 0.026 : 0.022) * k, sun = Math.max(0, Math.sin(clock * 4.2 - n * 0.94)) ** 5; this.sand.add(x, y, z, w * 1.05, w * 1.15, turn > 0.4 ? '#ffc94a' : '#5fb2da', 0.75 * (1 - turn * 0.5), 0); this.bubbles.add(x, y, z + 0.004, w * 1.12, w * 1.22, turn > 0.4 ? '#fff0b8' : '#ffffff', 1); this.drops.add(x - w * 0.12, y + w * 0.16, z + 0.008, w * 0.42, w * 0.42, '#ffffff', 0.95); if (n % 2 && !peak) return; const f = (peak ? 0.45 : 0.15) + 0.6 * sun; this.sparks.add(x, y, z + 0.012, 0.1 * k * f, 0.1 * k * f, turn > 0.3 ? '#ffd873' : '#fffbe8', 0.9 * k * (1 - turn * 0.5), n + clock * 0.4); }); }
  /** The ring in which she dances: small sparks and bubbles that go round, with a breath of gold behind them. `much` 0 to 1. */
  circling(clock, [x0, z0, r], y, much) {
    if (much <= 0.01) return; const at = (a, o, up) => [x0 + Math.sin(a) * r * o, y + 0.035 * Math.sin(a * 2) + up, z0 + Math.cos(a) * 0.72 * r * o];
    for (let n = 0; n < 20; n += 1) this.gold.add(...at((n / 20) * TAU + clock * 0.5, 1, 0), 0.34, 0.17, '#ffb84e', 0.2 * much);
    for (let n = 0; n < 76; n += 1) { const lit = Math.max(0, Math.sin(clock * (1.9 + 2.2 * some(n, 207)) + n * 2.1)) ** 2, w = (0.05 + 0.075 * some(n, 208) ** 2) * (0.45 + 0.55 * lit); this.sparks.add(...at(((n + some(n, 201)) / 76) * TAU + clock * 0.55, 0.92 + 0.16 * some(n, 205), 0.09 * (some(n, 206) - 0.5)), w, w, n % 3 ? '#ffd873' : '#fff3c8', much * (0.4 + 0.6 * lit), n + clock * 0.6); }
    for (let n = 0; n < 34; n += 1) { const k = (clock * (0.2 + 0.12 * some(n, 211)) + some(n, 212)) % 1, w = 0.022 + 0.032 * some(n, 213) ** 2, a = ((n + some(n, 214)) / 34) * TAU + clock * 0.4; /* those before her stay low, so that her face is free */ this.bubbles.add(...at(a, 0.95 + 0.14 * some(n, 215), mix(0.3, 0.05, smooth(Math.cos(a) * 1.6 + 0.6)) * k - 0.03), w, w, '#fff6dc', 0.85 * much * Math.sin(Math.PI * k)); }
  }
  /** A soft burst of gold round a place. */
  shine(s, [x, y, z], big = 1) { if (s < 0 || s > 1.5) return; const k = s / 1.5; this.gold.add(x, y, z + 0.02, big * mix(0.25, 1.0, smooth(k * 1.6)), big * mix(0.25, 1.0, smooth(k * 1.6)), '#ffcf60', 0.7 * (1 - k) ** 2); for (let n = 0; n < 16; n += 1) { const a = (n / 16) * TAU + 0.2, r = big * (0.1 + 0.42 * smooth(k * 1.3) * (0.7 + 0.5 * some(n, 3))), f = (1 - k) * (0.5 + 0.5 * Math.sin(s * 19 + n * 2.3)), w = 0.1 * big * (0.6 + some(n, 5)) * f; if (f > 0.05) this.sparks.add(x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.03, w, w, '#ffe08a', f, n); } }
}
