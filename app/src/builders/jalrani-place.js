/**
 * The pond of "मछली जल की रानी है" as one place, and its hours: it puts together
 * earth and stone (jalrani-ghat.js), what grows (-green), the water (-water) and the
 * sky, and turns sun, sky and water together, slowly.
 *
 * HOURS. A clear morning, a bright day, a golden evening: `show` is given how far the
 * day has gone, 0 to 2.
 */
import { dome, forgetNoise } from './manghar-sky.js';
import { DRAWN, Probe } from './manghar-probe.js';
import { forgetRipples } from './panghat-land.js';
import { Ghat } from './jalrani-ghat.js';
import { Green } from './jalrani-green.js';
import { Water } from './jalrani-water.js';
import { LEVEL, U, V, clamp01, lightNet, mix } from './jalrani-stuff.js';

/** `high`, `round`: where the sun stands in the sky; `from`: from where its light falls (a little more from our side, so that faces are in it). */
const HOURS = [
  { high: 0.34, round: -1.2, from: [-4.4, 5.0, 3.9], sun: '#ffdca6', power: 4.0, sky: '#bcd2f6', ground: '#a9b88c', fill: 0.95, env: 0.4, air: '#f3dcae', cover: 0.62, dark: 0.03, glow: 0.35, rim: '#ffe6bc', edge: 0.8, beams: 1.0, deep: [0.008, 0.11, 0.125], lit: [0.2, 0.55, 0.49], bloom: 0 },
  { high: 0.6, round: -1.2, from: [-3.7, 6.0, 3.6], sun: '#fff0d2', power: 3.9, sky: '#c0d8fa', ground: '#a9b88c', fill: 1.0, env: 0.44, air: '#e3ecea', cover: 0.62, dark: 0.02, glow: 0, rim: '#fff4dc', edge: 0.7, beams: 1.15, deep: [0.008, 0.12, 0.14], lit: [0.21, 0.6, 0.55], bloom: 0 },
  { high: 0.05, round: -0.62, from: [-5.2, 3.4, 3.8], sun: '#ffae62', power: 4.2, sky: '#b4a8d8', ground: '#c09a64', fill: 0.92, env: 0.4, air: '#ffc27e', cover: 0.5, dark: 0.05, glow: 1.25, rim: '#ffbe74', edge: 1.4, beams: 0.85, deep: [0.014, 0.09, 0.12], lit: [0.3, 0.48, 0.38], bloom: 1.5 },
].map((h) => ({ ...h, ...Object.fromEntries(['sun', 'sky', 'ground', 'air', 'rim'].map((k) => [k, new THREE.Color(h[k])])), deep: new THREE.Color(...h.deep), lit: new THREE.Color(...h.lit) }));
const NOW = Object.fromEntries(Object.entries(HOURS[0]).map(([k, v]) => [k, v.isColor ? v.clone() : Array.isArray(v) ? [...v] : v]));

/** The mirror of the water. Each of its five sides is drawn in a frame of its own, and only with what stands on that side: the water plants never. */
const MIRROR = { 0: ['steps', 'trees', 'land'], 1: ['land', 'trees', 'flowers', 'others'], 2: ['trees'], 4: ['steps', 'land'], 5: ['land', 'trees', 'house', 'flowers'] };
class Mirror extends Probe {
  constructor(at, flat, all) { super(at, flat); this.all = all; }
  /** A side every second frame, and in that frame the shadows stay as they were in the last: so no frame is heavier than the others. */
  tick(state, water, seconds, set, scene, renderer, lit) {
    if (this.held) { renderer.shadowMap.autoUpdate = true; this.held = null; if (this.side >= 0) return; } const n = this.drawn; super.tick(state, water, seconds, set, scene, renderer, lit); if (this.drawn > n && !this.jump) { renderer.shadowMap.autoUpdate = false; this.held = renderer; }
  }
  remove() { if (this.held) this.held.shadowMap.autoUpdate = true; super.remove(); }
  draw(cube, side, ...how) { const gone = Object.entries(this.all).filter(([n, o]) => o.visible && !MIRROR[side].includes(n)).map(([, o]) => o); for (const o of gone) o.visible = false; super.draw(cube, side, ...how); for (const o of gone) o.visible = true; }
}

export class Pond {
  constructor(far, set) {
    this.set = set; U.net.value = lightNet(); this.sky = dome(); { // Clouds of our own weather: finer at their edges, heaped, and flat below.
      const m = this.sky.mesh.material; m.fragmentShader = m.fragmentShader.replace('float n = far.r * 0.72 + nearer.g * 0.2 + nearer.b * 0.08;', 'vec4 fine = texture2D(map, p * 5.1 + vec2(flow * 0.009, 0.11)), hair = texture2D(map, p * 12.3 + vec2(flow * 0.012, 0.6)); float n = far.r * 0.72 + nearer.g * 0.2 + nearer.b * 0.08 + 0.13 * (fine.r - 0.5) + 0.055 * (hair.r - 0.5);').replace('smoothstep(edge, edge + 0.24, n)', 'smoothstep(edge, edge + 0.15, n)').replace('(n - 0.03 - lean) * mix(5.5, 9.0, glow)', '(n - 0.03 - lean) * mix(5.0, 6.5, glow)');
    } far.add(this.sky.mesh);
    this.ghat = new Ghat(set); this.green = new Green(set); { const { ghat: { land, steps, house }, green: { trees, grass, blades, pads, flowers, others } } = this; this.probe = new Mirror(V(), [this.sky.uniforms.probe], { land, steps, house, trees: trees.root, grass, blades, pads, flowers, others }); } this.water = new Water(set, this.probe.uniforms);
    for (const o of [this.sky.mesh, ...this.ghat.drawn, ...this.green.drawn]) o.traverse((q) => q.layers.enable(DRAWN));
  }

  /** `day` 0 to 2; `lights`: { sun, fill, rim, scene, renderer, seconds, lit }. */
  show(clock, day, lights, { open, weight, young, touch } = {}) {
    const i = day < 1 ? 0 : 1, k = clamp01(day - i), a = HOURS[i], b = HOURS[i + 1]; for (const key of Object.keys(a)) if (a[key].isColor) NOW[key].copy(a[key]).lerp(b[key], k); else if (key === 'from') NOW.from = a.from.map((v, q) => mix(v, b.from[q], k)); else NOW[key] = mix(a[key], b[key], k);
    const h = this.now = NOW, o = this.set.position; U.beat.value = clock % 1000; U.shift.value.copy(o); U.level.value = LEVEL + o.y; U.sunTo.value.set(...h.from).normalize(); U.sunHue.value.copy(h.sun); U.skyHue.value.copy(h.sky); U.air.value.copy(h.air); U.deepHue.value.copy(h.deep); U.litHue.value.copy(h.lit); U.beams.value = h.beams; U.glow.value = h.bloom;
    const { sun, fill, rim, scene } = lights; if (sun) { sun.parent.position.set(...h.from); sun.color.copy(h.sun); sun.intensity = h.power; } if (fill) { fill.color.copy(h.sky); fill.groundColor.copy(h.ground); fill.intensity = h.fill; } rim.color.copy(h.rim); rim.intensity = h.edge; scene.environmentIntensity = h.env;
    const s = this.sky.uniforms, r = h.round, up = h.high; s.sun.value.set(Math.sin(r) * Math.cos(up), Math.sin(up), -Math.cos(r) * Math.cos(up)); s.cover.value = h.cover; s.dark.value = h.dark; s.flow.value = clock; s.air.value.copy(h.air); s.glow.value = h.glow;
    this.green.show(clock, open, weight, young, touch); this.water.show(clock);
    this.probe.at.set(-0.6 + o.x, LEVEL + 0.32 + o.y, -4.6); this.probe.tick([day * 0.8], 1, Math.min(0.1, lights.seconds), this.set, scene, lights.renderer, lights.lit);
  }

  remove() { this.probe.remove(); this.water.remove(); this.ghat.remove(); this.green.remove(); U.net.value?.dispose(); U.net.value = null; forgetRipples(); forgetNoise(); }
}
