/**
 * The hill of "Jack and Jill" as one place, and its hours: it puts together the
 * ground (panghat-land.js), what grows (-green), the well (-well) and all that
 * lies behind (-far), and turns sun, sky, haze and mist together, slowly.
 *
 * HOURS. The first sun, a clear day, a golden evening: `show` is given how far the
 * day has gone, 0 to 2.
 */
import { picture, softDot, sprites } from './finish-kit.js';
import { DRAWN, Probe } from './manghar-probe.js';
import { cloudNoise, forgetNoise } from './manghar-sky.js';
import { Far } from './panghat-far.js';
import { Green } from './panghat-green.js';
import { Land } from './panghat-land.js';
import { LEVEL, Well } from './panghat-well.js';
import { BROOK, HILL, M, TOP, U, V, WATER, WELL, clamp01, land, mix, quiet, smooth, some } from './panghat-stuff.js';

/** `high`, `round`: where the sun stands in the sky; `from`: from where its light falls (a little more from our side, so that faces are in it). */
const HOURS = [
  { high: 0.12, round: -1.5, from: [-6.0, 3.4, 3.0], sun: '#ffbb70', power: 4.4, sky: '#b9c8f4', ground: '#c2b06c', fill: 0.95, env: 0.34, air: '#ffdcaa', blue: '#a4b6de', cover: 0.66, dark: 0.03, glow: 0.8, thick: 0.75, mist: 1, rim: '#ffdfae', edge: 1.7, dew: 1, low: 0.6 },
  { high: 0.42, round: -1.9, from: [-4.8, 5.4, 3.6], sun: '#fff0d4', power: 3.9, sky: '#c0d5fa', ground: '#b7b478', fill: 0.95, env: 0.42, air: '#dfe9ee', blue: '#9dbbe4', cover: 0.66, dark: 0.03, glow: 0, thick: 0.4, mist: 0.12, rim: '#fff3dc', edge: 1.2, dew: 0.15, low: 0 },
  { high: 0.07, round: -1.35, from: [-5.8, 2.9, 3.3], sun: '#ffa552', power: 4.3, sky: '#b3aee0', ground: '#c79a5e', fill: 0.85, env: 0.36, air: '#ffcb8c', blue: '#b2a6cf', cover: 0.62, dark: 0.05, glow: 0.85, thick: 0.8, mist: 0.4, rim: '#ffbe74', edge: 2.3, dew: 0.1, low: 1 },
].map((h) => ({ ...h, ...Object.fromEntries(['sun', 'sky', 'ground', 'air', 'blue', 'rim'].map((k) => [k, new THREE.Color(h[k])])) }));
const NOW = Object.fromEntries(Object.entries(HOURS[0]).map(([k, v]) => [k, v.isColor ? v.clone() : Array.isArray(v) ? [...v] : v]));

/** A point of sun on something wet: a small bright heart, and four rays so fine that they are only felt. */
export const glint = () => picture(96, (x, y) => { const r = Math.hypot(x, y), a = Math.abs(x), b = Math.abs(y), ray = Math.exp(-a * 5 - b * 42) + Math.exp(-b * 5 - a * 42), edge = 1 - smooth((r - 0.7) / 0.28); return [1, 1, 1, clamp01(1.25 * Math.exp(-r * r * 70) + 0.8 * ray + 0.22 * Math.exp(-r * r * 9)) * edge]; });

export class Hill {
  constructor(far, set) {
    this.set = set; this.probe = new Probe(V(0, 0, 0), []); const mirror = this.probe.uniforms;
    this.far = new Far(far, set); this.land = new Land(set, mirror); this.well = new Well(set, mirror); this.green = new Green(set); this.probe.flat = this.far.flat;
    for (const o of [...this.far.drawn, ...this.land.drawn, ...this.well.drawn, ...this.green.drawn]) o.traverse((q) => q.layers.enable(DRAWN));
    this.mist = sprites(34, picture(128, (x, y) => [1, 1, 1, (1 - smooth(Math.hypot(x, y) / 0.98)) ** 1.4]), { order: 2 }); this.dew = sprites(150, glint(), { order: 5, glow: 1 }); this.dust = sprites(60, softDot(), { order: 4, glow: 1 }); set.add(this.mist.mesh, this.dew.mesh, this.dust.mesh); this.c = new THREE.Color();
  }

  /** `day` 0 to 2; `lights`: { sun, fill, rim, scene, renderer, seconds, lit }. */
  show(clock, day, lights, wind = 0.35) {
    const i = day < 1 ? 0 : 1, k = clamp01(day - i), a = HOURS[i], b = HOURS[i + 1]; for (const key of Object.keys(a)) if (a[key].isColor) NOW[key].copy(a[key]).lerp(b[key], k); else if (key === 'from') NOW.from = a.from.map((v, q) => mix(v, b.from[q], k)); else NOW[key] = mix(a[key], b[key], k);
    const h = this.now = NOW; U.beat.value = clock % 1000; U.wind.value = wind; U.sunTo.value.set(...h.from).normalize(); U.sunHue.value.copy(h.sun); U.skyHue.value.copy(h.sky); U.air.value.copy(h.air); U.blue.value.copy(h.blue); U.thick.value = h.thick; U.dew.value = h.dew; U.low.value = h.low;
    const { sun, fill, rim, scene } = lights; if (sun) { sun.parent.position.set(...h.from); sun.color.copy(h.sun); sun.intensity = h.power; } if (fill) { fill.color.copy(h.sky); fill.groundColor.copy(h.ground); fill.intensity = h.fill; } rim.color.copy(h.rim); rim.intensity = h.edge; scene.environmentIntensity = h.env;
    this.far.show(h, clock); this.glitter(h, clock);
    this.probe.at.set(WELL.x + this.set.position.x, LEVEL + 0.3 + this.set.position.y, WELL.z); this.probe.tick([day * 0.8], 1, Math.min(0.1, lights.seconds), this.set, scene, lights.renderer, lights.lit);
  }

  /** Mist in the low places, dew on the grass, dust in the sun. */
  glitter(h, clock) {
    const { mist, dew, dust, c } = this, e = this.eye ??= V(0, 0, 0); e.set(-this.set.position.x, 1.26 - this.set.position.y, 0.22 - this.set.position.z); mist.begin();
    if (h.mist > 0.04) for (let n = 0; n < 30; n += 1) { const near = n < 9, r = near ? 9.5 + 4 * some(n, 1) : 18 + 34 * some(n, 1), a = -1.35 + 2.7 * ((some(n, 2) + clock * 0.0012 * (0.5 + some(n, 3))) % 1), x = Math.sin(a) * r, z = -3 - Math.cos(a) * r; mist.add(x, land(x, z) + (near ? 0.35 : 1.0), z, (near ? 5.5 : 15) * (0.8 + 0.6 * some(n, 5)), (near ? 0.8 : 2.4) * (0.8 + 0.5 * some(n, 6)), c.copy(h.air).lerp(U.blue.value, near ? 0.1 : 0.3), (near ? 0.3 : 0.52) * h.mist * smooth(0.5 - Math.abs(some(n, 2) - 0.5) + 0.6)); } mist.end();
    dew.begin(); const tips = this.green.tips; if (h.dew > 0.02) for (let n = 0; n < 120; n += 1) { const s = tips[Math.floor(some(n, 41) * tips.length)], own = some(n, 42), glint = Math.max(0, Math.sin(clock * (0.9 + 1.6 * own) + own * 40)) ** 7, near = 1 / (0.6 + 0.4 * Math.hypot(s.x - e.x, s.z - e.z)), w = (0.042 + 0.062 * own * own) * (0.5 + 0.5 * glint) * (0.6 + near); dew.add(s.x + (some(n, 43) - 0.5) * s.tall * 0.7, s.y + s.tall * (0.45 + 0.42 * some(n, 44)), s.z + 0.03, w, w, n % 3 ? '#fff4d8' : '#dff0ff', h.dew * (0.12 + 0.88 * glint)); } dew.end();
    dust.begin(); if (h.low > 0.7) for (let n = 0; n < 46; n += 1) { const x = e.x - 2.8 + 5.6 * some(n, 51) + 0.25 * Math.sin(clock * 0.3 + n), z = e.z - 1.3 - 3.6 * some(n, 52), y = land(x, z) + 0.15 + ((some(n, 53) * 1.9 + clock * 0.025 * (0.5 + some(n, 54))) % 1.9), w = 0.012 + 0.014 * some(n, 55); dust.add(x, y, z, w, w, h.sun, 0.5 * (h.low - 0.6) * 2.5 * (0.5 + 0.5 * Math.sin(clock * 0.9 + n * 2.1)) ** 2); } dust.end();
  }

  remove() { for (const s of [this.mist, this.dew, this.dust]) { s.mesh.removeFromParent(); s.dispose(); } this.probe.remove(); this.far.remove(); this.land.remove(); this.green.remove(); forgetNoise(); }
}
