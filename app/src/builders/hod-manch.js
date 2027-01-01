/**
 * THE WOODEN STAND of five steps on which all five stand at the end of "First, second, third: the race" (hod.js), the first the highest, each step with its figure on a board that
 * turns round while something is asked; and the ribbons that are tied to the gate, one for each right answer. (manch: stage.) Registers nothing.
 */
import { loadOutlines } from './letter3d.js';
import { solidWord } from './bhedbaada-words.js';
import { INKS } from './hod-cheez.js';
import { GATE } from './hod-daud.js';
import { Heap, TAU, V, mix, mix3, quiet, rgb, smooth, soften, some } from './hod-stuff.js';

/** The steps from left to right, first to fifth: middle across and ahead, how high, how wide, how deep. The small ones stand nearer, so that they are seen as well. */
export const STEPS = [[-0.95, -6.15, 0.64, 1.72, 1.7], [0.86, -6.10, 0.50, 1.74, 1.7], [2.30, -5.20, 0.42, 1.26, 1.5], [3.30, -4.40, 0.37, 0.98, 1.2], [4.42, -4.08, 0.33, 0.90, 0.95]];
/** The same in a headset: close together, so that all five are seen at once. */
export const NEAR_STEPS = [[0.05, -4.85, 0.58, 0.84, 1.6], [0.91, -4.95, 0.44, 0.84, 1.6], [1.70, -4.40, 0.39, 0.74, 1.4], [2.40, -3.95, 0.36, 0.66, 1.1], [2.92, -3.46, 0.34, 0.60, 0.62]];
/** Who answers which question ties a ribbon of whose colour: first, third, fifth, second, fourth. */
const KNOTS = [0, 2, 4, 1, 3];
const stuff = (more = {}) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, envMapIntensity: 0.4, ...more }); m.onBeforeCompile = (s) => soften(s); m.customProgramCacheKey = () => 'hod-things'; return m; };

export class Manch {
  constructor(set, STEPS_ = STEPS) {
    this.group = new THREE.Group(); this.group.visible = false; set.add(this.group); const h = new Heap(), wood = [rgb('#7c5230'), rgb('#b98a56')], box = (x0, x1, y0, y1, z0, z1, hue) => { h.flat([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], hue); h.flat([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], hue.map((v) => v * 1.06)); h.flat([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], hue); h.flat([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], hue); };
    STEPS_.forEach(([x, z, y, w, d], k) => { /* boards of the front, each of its own brown; a plank on top that stands over; a rim in the colour of its place */ const n = Math.max(1, Math.round(y / 0.2)); for (let i = 0; i < n; i += 1) box(x - w / 2, x + w / 2, i / n * y, (i + 0.94) / n * y - 0.02, z - d / 2, z + d / 2, mix3(wood[0], wood[1], 0.25 + 0.6 * some(i * 5 + k, 611))); for (let i = 0; i < 4; i += 1) box(x - w / 2 - 0.03, x + w / 2 + 0.03, y - 0.045, y, z - d / 2 + i / 4 * d + 0.006, z - d / 2 + (i + 1) / 4 * d + (i === 3 ? 0.04 : -0.006), mix3(wood[0], wood[1], 0.55 + 0.45 * some(i * 3 + k, 612))); box(x - w / 2 - 0.035, x + w / 2 + 0.035, y - 0.085, y - 0.04, z + d / 2, z + d / 2 + 0.045, rgb(INKS[k])); });
    this.wood = quiet(new THREE.Mesh(h.done(), stuff()), true, true); this.group.add(this.wood); this.boards = []; this.done = false; loadOutlines().then((font) => { if (this.gone) return; STEPS_.forEach(([x, z, y, , d], k) => {
      const r = Math.min(0.24, y * 0.47), p = new Heap(), ink = rgb(INKS[k]), cream = rgb('#f3e4c2'), disc = (q, zz, n, hue) => p.sheet(28, 1, (u, v) => [Math.cos(u * TAU) * q * v, Math.sin(u * TAU) * q * v, zz], hue, undefined, n < 0); disc(r, 0.012, 1, ink); disc(r * 0.86, 0.018, 1, cream); disc(r, -0.012, -1, ink); disc(r * 0.86, -0.018, -1, cream); for (let i = 0; i < 5; i += 1) { const a = i / 5 * TAU + Math.PI / 2, q = (t, s) => [Math.cos(t) * r * s, Math.sin(t) * r * s, -0.024]; p.flat([[0, 0, -0.024], q(a - TAU / 10, 0.26), q(a, 0.62), q(a + TAU / 10, 0.26)], [0, 0, -1], ink); } p.sheet(28, 1, (u, v) => [Math.cos(u * TAU) * r, Math.sin(u * TAU) * r, mix(-0.012, 0.012, v)], ink);
      const g = new THREE.Group(), fig = solidWord(font, String(k + 1), INKS[k], r * 1.22); fig.children[0].visible = false; fig.scale.z = 0.10; fig.position.set(0, -r * 0.61, 0.018); g.add(quiet(new THREE.Mesh(p.done(), stuff()), true, false), fig); g.position.set(x, y * 0.47, z + d / 2 + 0.075); this.group.add(g); this.boards.push(g);
    }); this.done = true; });
  }
  /** `turned(k)`: 0 the figure is seen, 1 the star on its back; `kick(k)`: a little swing. */
  show(on, turned, kick) { this.group.visible = on; if (on) this.boards.forEach((g, k) => { g.rotation.set(0, Math.PI * turned(k) + kick(k), 0); }); }
  remove() { this.gone = true; this.group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.group.removeFromParent(); }
}

/** A bow of ribbon with two long ends, white silk that takes the colour of a place. The knot is 0. */
export class Gaanth {
  constructor(set) {
    const h = new Heap(), w = [1, 1, 1], d = [0.72, 0.72, 0.72]; for (const s of [-1, 1]) { h.sheet(10, 3, (u, v) => { const a = u * TAU, q = 0.5 - 0.5 * Math.cos(a); return [s * (0.02 + 0.21 * q), 0.075 * Math.sin(a) * (0.4 + 0.6 * q) + 0.045 * q, (v - 0.5) * 0.085 * (0.45 + 0.7 * q) + 0.03]; }, (u, v) => mix3(d, w, 0.4 + 0.6 * Math.sin(u * Math.PI) * (1 - 0.3 * v)), undefined, s < 0); h.sheet(3, 7, (u, v) => [s * (0.015 + 0.10 * v) + (u - 0.5) * 0.085, -0.02 - 0.42 * v - (Math.abs(u - 0.5) < 0.2 && v > 0.99 ? -0.04 : 0), 0.03 + 0.022 * Math.sin(v * 6 + s)], (u, v) => mix3(d, w, 0.5 + 0.5 * Math.sin(v * 6 + s) ** 2)); } h.sheet(8, 4, (u, v) => { const a = u * TAU, b = v * Math.PI; return [Math.cos(a) * Math.sin(b) * 0.038, Math.cos(b) * 0.038, Math.sin(a) * Math.sin(b) * 0.034 + 0.04]; }, w);
    this.mesh = quiet(new THREE.InstancedMesh(h.done(), stuff({ roughness: 0.5 }), 5), true, false); this.mesh.frustumCulled = false; const c = new THREE.Color(); KNOTS.forEach((k, n) => this.mesh.setColorAt(n, c.set(INKS[k]).multiplyScalar(1.15))); set.add(this.mesh); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler();
  }
  /** Where ribbon `n` is tied: on the beam of the gate, from far to near. */
  static at(n) { const k = [0.90, 0.72, 0.56, 0.42, 0.30][n]; return [GATE.x + 0.06, GATE.high - 0.05, mix(GATE.near, GATE.far, k)]; }
  /** `there(n)`: null, or { k 0 to 1 how far it has come, from: where it comes from (a place of the set) }. */
  show(clock, there, kick) { let any = false; for (let n = 0; n < 5; n += 1) { const o = there(n), to = Gaanth.at(n); let s = 0, p = to; if (o) { any = true; const e = smooth(o.k); p = to.map((v, a) => mix(o.from?.[a] ?? v, v, e) + (a === 1 ? 0.35 * Math.sin(Math.PI * e) : 0)); s = Math.min(1, o.k * 6) * (1 + 0.22 * Math.sin(Math.PI * Math.min(1, Math.max(0, (o.k - 0.85) / 0.15)))); } this.mesh.setMatrixAt(n, this.M.compose(V(...p), this.Q.setFromEuler(this.E.set(0, 0.55 + (o && o.k < 1 ? 5 * (1 - o.k) : 0), 0.05 * Math.sin(clock * 1.9 + n) + kick)), V(1, 1, 1).multiplyScalar(Math.max(1e-4, 1.15 * s)))); } this.mesh.visible = any; this.mesh.instanceMatrix.needsUpdate = true; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); this.mesh.removeFromParent(); }
}
