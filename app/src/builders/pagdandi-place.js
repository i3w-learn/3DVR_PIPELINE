/**
 * The place of "The Hare and the Tortoise" (pagdandi.js) as one, and its hours: a clear morning
 * after rain, a bright day, a golden evening. It puts together the ground (-land), what grows (-green), what
 * stands along the path (-things) and sky and hills (-far), and turns sun, sky and haze together, slowly.
 */
import { picture, softDot, softShadow, sprites } from './finish-kit.js';
import { DRAWN, Probe } from './manghar-probe.js';
import { forgetNoise } from './manghar-sky.js';
import { forgetRipples, forgetRock } from './panghat-land.js';
import { glint } from './panghat-place.js';
import { U } from './panghat-stuff.js';
import { Far, Flutter } from './pagdandi-far.js';
import { Green, SHADES } from './pagdandi-green.js';
import { BRIDGE, Land, WATER, land } from './pagdandi-land.js';
import { Things } from './pagdandi-things.js';
import { V, clamp01, mix, smooth, some } from './pagdandi-stuff.js';

const HOURS = [
  { high: 0.3, round: -1.75, from: [-5.4, 4.1, 3.3], sun: '#ffdca4', power: 4.5, sky: '#b9cdf2', ground: '#b9a878', fill: 0.84, env: 0.38, air: '#cfdcc9', blue: '#8fb6e6', cover: 0.68, dark: 0.02, glow: 0.12, thick: 0.34, mist: 0.1, rim: '#fff0cf', edge: 1.7, dew: 1, low: 0 },
  { high: 0.55, round: -1.9, from: [-4.4, 5.0, 3.5], sun: '#ffe8c2', power: 4.3, sky: '#bdd0f4', ground: '#b9ac7c', fill: 0.86, env: 0.4, air: '#d3dfcd', blue: '#93bae8', cover: 0.67, dark: 0.03, glow: 0, thick: 0.34, mist: 0.05, rim: '#fff3dc', edge: 1.4, dew: 0.15, low: 0 },
  { high: 0.08, round: -1.35, from: [-5.6, 3.1, 3.5], sun: '#ffb060', power: 5.0, sky: '#d2bfd0', ground: '#d6a261', fill: 0.92, env: 0.36, air: '#ffce92', blue: '#b0a8d2', cover: 0.62, dark: 0.05, glow: 0.8, thick: 0.6, mist: 0.3, rim: '#ffbe74', edge: 2.3, dew: 0, low: 1 },
].map((h) => ({ ...h, ...Object.fromEntries(['sun', 'sky', 'ground', 'air', 'blue', 'rim'].map((k) => [k, new THREE.Color(h[k])])) }));
const NOW = Object.fromEntries(Object.entries(HOURS[0]).map(([k, v]) => [k, v.isColor ? v.clone() : Array.isArray(v) ? [...v] : v]));

export class Place {
  constructor(far, set) {
    this.set = set; this.probe = new Probe(V(), []); const mirror = this.probe.uniforms; this.far = new Far(far, set); this.land = new Land(set, mirror, SHADES); this.green = new Green(set); this.things = new Things(set); this.fly = new Flutter(set, 5); this.probe.flat = this.far.flat;
    for (const o of [...this.far.drawn, ...this.land.drawn, ...this.green.drawn, ...this.things.drawn]) o.traverse((q) => q.layers.enable(DRAWN));
    this.dew = sprites(130, glint(), { order: 5, glow: 1 }); this.motes = sprites(50, softDot(), { order: 4, glow: 1 }); this.soft = sprites(150, picture(128, (x, y) => [1, 1, 1, (1 - smooth(Math.hypot(x, y) / 0.98)) ** 1.4]), { order: 3 }); this.under = sprites(44, softShadow(), { flat: true, order: 1 }); set.add(this.dew.mesh, this.motes.mesh, this.soft.mesh, this.under.mesh);
  }
  /** `day` 0 to 2; `lights`: { sun, fill, rim, scene, renderer, seconds, lit }. */
  show(clock, day, lights, wind = 0.3) {
    const i = day < 1 ? 0 : 1, k = clamp01(day - i), a = HOURS[i], b = HOURS[i + 1]; for (const key of Object.keys(a)) if (a[key].isColor) NOW[key].copy(a[key]).lerp(b[key], k); else if (key === 'from') NOW.from = a.from.map((v, q) => mix(v, b.from[q], k)); else NOW[key] = mix(a[key], b[key], k);
    const h = this.now = NOW; U.beat.value = clock % 1000; U.wind.value = wind; U.sunTo.value.set(...h.from).normalize(); U.sunHue.value.copy(h.sun); U.skyHue.value.copy(h.sky); U.air.value.copy(h.air); U.blue.value.copy(h.blue); U.thick.value = h.thick; U.dew.value = h.dew; U.low.value = h.low;
    const { sun, fill, rim, scene } = lights; if (sun) { sun.parent.position.set(...h.from); sun.color.copy(h.sun); sun.intensity = h.power; } if (fill) { fill.color.copy(h.sky); fill.groundColor.copy(h.ground); fill.intensity = h.fill; } rim.color.copy(h.rim); rim.intensity = h.edge; scene.environmentIntensity = h.env;
    this.far.show(h, clock); this.glitter(h, clock); this.probe.at.set(BRIDGE.x + this.set.position.x, WATER + 0.3 + this.set.position.y, -2.2); this.probe.tick([day * 0.8], 1, Math.min(0.1, lights.seconds), this.set, scene, lights.renderer, lights.lit);
  }
  /** Drops of dew on the blades that lie in view; motes in the low sun. */
  glitter(h, clock) {
    const { dew, motes } = this, ex = -this.set.position.x, ez = 0.22 - this.set.position.z, tips = this.green.tips; dew.begin();
    if (h.dew > 0.02) for (let n = 0, seen = 0; n < 900 && seen < 120; n += 1) { const s = tips[Math.floor(some(n, 41) * tips.length)]; if (Math.abs(s.x - ex) > 3.6) continue; seen += 1; const own = some(n, 42), spark = Math.max(0, Math.sin(clock * (0.9 + 1.6 * own) + own * 40)) ** 7, near = 1 / (0.6 + 0.4 * Math.hypot(s.x - ex, s.z - ez)), w = (0.036 + 0.05 * own * own) * (0.5 + 0.5 * spark) * (0.7 + 0.5 * Math.min(1, near)); dew.add(s.x + (some(n, 43) - 0.5) * s.tall * 0.7, s.y + s.tall * (0.45 + 0.42 * some(n, 44)), s.z + 0.03, w, w, n % 3 ? '#fff4d8' : '#dff0ff', h.dew * (0.1 + 0.9 * spark)); } dew.end();
    motes.begin(); if (h.low > 0.5) for (let n = 0; n < 40; n += 1) { const x = ex - 2.8 + 5.6 * some(n, 51) + 0.25 * Math.sin(clock * 0.3 + n), z = ez - 1.3 - 3.6 * some(n, 52), y = land(x, z) + 0.15 + ((some(n, 53) * 1.9 + clock * 0.025 * (0.5 + some(n, 54))) % 1.9), w = 0.012 + 0.014 * some(n, 55); motes.add(x, y, z, w, w, h.sun, (h.low - 0.4) * (0.5 + 0.5 * Math.sin(clock * 0.9 + n * 2.1)) ** 2); } motes.end();
  }
  remove() { for (const s of [this.dew, this.motes, this.soft, this.under]) { s.mesh.removeFromParent(); s.dispose(); } this.probe.remove(); this.far.remove(); this.land.remove(); this.green.remove(); this.things.remove(); this.fly.mesh.dispose(); forgetNoise(); forgetRock(); forgetRipples(); }
}
