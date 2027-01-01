/**
 * The clay lamps of "Anusvar and Chandrabindu" (munder.js): the one on the stone post in which the pearl lives, those on the bench at the foot of the wall that the child lights, and
 * a few round the roof. (diye: lamps.) The clay is one drawing of the wall's own stuff; the flames are one more. Registers nothing.
 */
import { Chunai, FLAKED, PLAIN, PLASTER, of } from './munder-raaj.js';
import { TAU, U, quiet, some } from './munder-stuff.js';

/** The lamp of the marks: the middle of its bowl. */
export const HOME = [-1.12, 0.66, -2.62];
/** The five that are lit one after the other; and those that always burn: [x, y, z, size]. */
export const ROW = [0, 1, 2, 3, 4].map((i) => [-0.95 + i * 0.55, 0.13, -2.96, 1]);
const ALWAYS = [[-1.86, 0.13, -2.98, 1.05], [2.16, 0.13, -2.98, 1.05], [-3.3, 0, -2.95, 1.2], [4.25, 0, -2.6, 1.2], [-2.4, 0, 1.9, 1.2], [1.6, 0, 3.2, 1.2]];
function diya(b, [x, y, z, k]) { const clay = of('#a4502b', FLAKED, 0.88, { m: 0.25 }), oil = of('#5a3312', PLAIN, 0.75); b.spun(x, y, z, [[0.045, 0], [0.055, 0.008], [0.085, 0.03], [0.108, 0.058], [0.112, 0.066], [0.104, 0.068], [0.082, 0.045], [0.0, 0.034]].map(([r, h]) => [r * k, h * k]), clay, { n: 20 }); b.spun(x, y, z, [[0.092, 0.052], [0.0, 0.0525]].map(([r, h]) => [r * k, h * k]), oil, { n: 16 }); b.spun(x, y, z, [[0.007, 0.04], [0.006, 0.082], [0, 0.086]].map(([r, h]) => [r * k, h * k]), of('#2a1a10', PLAIN, 1), { n: 6 }); }
export class Diye {
  constructor(on, stuff) {
    const b = new Chunai(), [x, y, z] = HOME, s = of('#d9b27a', PLASTER, 0.88, { m: 0.7 }), clay = of('#a4502b', FLAKED, 0.86, { m: 0.3 }); b.spun(x, 0, z, [[0.17, 0], [0.17, 0.05], [0.13, 0.08], [0.085, 0.12], [0.075, 0.3], [0.085, 0.44], [0.075, 0.47], [0.12, 0.53], [0.16, 0.57], [0.165, 0.6], [0.15, 0.61], [0, 0.61]].map(([r, h]) => [r, (h / 0.61) * (y - 0.055)]), s, { n: 24 }); b.shade(x, 0, z, 0.2, y, 0.2);
    /* the bowl of the marks is wider: a nest */ b.spun(x, y - 0.055, z, [[0.06, 0], [0.085, 0.01], [0.135, 0.05], [0.16, 0.09], [0.165, 0.1], [0.152, 0.102], [0.12, 0.06], [0.07, 0.032], [0, 0.028]], clay, { n: 28 }); for (const d of [...ROW, ...ALWAYS]) diya(b, d); this.mesh = b.mesh(stuff, 'munder-diye'); on.add(this.mesh);
    const all = this.all = [...ROW, ...ALWAYS], g = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1); g.index = base.index; g.setAttribute('position', base.getAttribute('position')); const at = new Float32Array(all.length * 4); all.forEach(([px, py, pz, k], i) => at.set([px, py + 0.083 * k, pz, k], i * 4)); g.setAttribute('spot', new THREE.InstancedBufferAttribute(at, 4)); this.on = new THREE.InstancedBufferAttribute(new Float32Array(all.length), 1); g.setAttribute('lit', this.on); g.instanceCount = all.length; this.base = base;
    this.flames = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { beat: U.beat, gust: (this.gust = { value: 0 }) }, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 spot; attribute float lit; varying vec2 vP; varying float vK; varying float vS; void main() { vP = position.xy * 2.0; vK = lit; vS = spot.x * 7.0 + spot.z * 3.0; vec4 c = modelViewMatrix * vec4(spot.xyz + vec3(0.0, 0.035 * spot.w, 0.0), 1.0); c.xy += position.xy * vec2(0.26, 0.26) * spot.w; gl_Position = projectionMatrix * c; if (lit < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }',
      fragmentShader: 'precision highp float; varying vec2 vP; varying float vK, vS; uniform float beat, gust; void main() { vec2 p = vP; p.y += 0.02; float sway = 0.05 * sin(beat * 5.3 + vS) + 0.03 * sin(beat * 11.7 + vS * 2.0); float h = (p.y + 0.22) / (0.62 + 0.06 * sin(beat * 8.1 + vS)); p.x -= (sway * (1.0 + 2.0 * abs(gust)) - 0.42 * gust * (0.8 + 0.2 * sin(beat * 13.0 + vS))) * max(0.0, h); float w = 0.13 * sqrt(max(0.0, h)) * pow(max(0.0, 1.0 - h), 0.8) * 2.1; float d = abs(p.x) / max(w, 0.001), in0 = h > 0.0 && h < 1.0 ? 1.0 - smoothstep(0.55, 1.0, d) : 0.0; vec3 c = mix(vec3(0.95, 0.42, 0.08), vec3(0.98, 0.80, 0.42), smoothstep(1.0, 0.2, d) * smoothstep(1.0, 0.35, h)); float halo = 0.34 * exp(-dot(vP, vP) * 5.5) * (1.0 - smoothstep(0.75, 1.0, length(vP))); gl_FragColor = vec4((c * in0 + vec3(1.0, 0.55, 0.2) * halo * (1.0 - in0)) * vK, in0 * vK); }' }))); this.flames.frustumCulled = false; this.flames.renderOrder = 4; on.add(this.flames);
  }
  /** `lit`: how much each of the five burns. */
  show(lit) { this.all.forEach((_, i) => this.on.setX(i, i < 5 ? lit[i] ?? 0 : 1)); this.on.needsUpdate = true; }
  /** The lamps that light the stone: [x, y, z, how strong]. */
  lights(lit) { const mid = lit.reduce((a, b) => a + b, 0); return [[-1.86, 0.34, -2.8, 0.20], [2.16, 0.34, -2.8, 0.20], [0.15, 0.36, -2.75, 0.07 * mid], [-3.3, 0.3, -2.75, 0.2], [4.2, 0.3, -2.5, 0.2]]; }
  remove() { this.mesh.geometry.dispose(); this.flames.geometry.dispose(); this.flames.material.dispose(); this.base.dispose(); }
}
void TAU; void some;
