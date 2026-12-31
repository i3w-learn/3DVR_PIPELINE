/**
 * FROM WHERE THE CHILD SEES each step of "Top, middle, bottom; before, after, between" (baramda.js). The eye never moves: the whole place comes to it.
 *
 * On a flat screen it glides slowly as a step begins, nearer to the board that is meant; before the questions at the shelf the shelf goes a little aside for the cards. In a headset the floor stays where the feet are and nothing ever
 * slides. Where the place is quite another (from the shelf to the boats, and to both at the end) it changes behind a
 * veil of pale lake light (`Veil`) that is there for a fifth of a second and gone before the first word: never dark. Registers nothing.
 */
import { BLINK, CUT } from './baramda-kahani.js';
import { ROW } from './baramda-naav.js';
import { mix, quiet, smooth } from './baramda-stuff.js';

export const EYE = 1.12;
/** For each step: moments [second, where in the place the eye is then: across, up, ahead]; it glides there GLIDE seconds long. */
const FLAT = [
  [[0, 0.34, 0.58, 1.36]],
  [[0, 0.30, 0.60, 1.34], [3.4, 0.24, 0.62, 1.26]],
  [[0, 0.14, 0.53, 1.14], [2.4, 0.28, 0.50, 1.12]],
  [[0, 0.12, 0.50, 1.14], [2.8, 0.17, 0.49, 1.15]],
  [[0, 0.07, 0.49, 1.13], [6.0, -0.37, 0.49, 1.13]],
  [[0, ROW.x + 0.30, 0.40, ROW.z + 2.52]],
  [[0, ROW.x + 0.12, 0.425, ROW.z + 2.54]],
  [[0, ROW.x + 0.38, 0.425, ROW.z + 2.50]],
  [[0, ROW.x + 0.28, 0.425, ROW.z + 2.46]],
  [[0, -1.66, 0.84, 2.10]],
];
/** The same in a headset: [across, ahead]. Nothing comes nearer than a metre. */
const SHELF = [0.13, 1.57], SEA = [ROW.x + 0.40, ROW.z + 3.18], LENS = [SHELF, SHELF, SHELF, SHELF, SHELF, SEA, SEA, SEA, SEA, [-1.66, 2.90]];
const GLIDE = 2.2;

/** How thick the veil is in second `t` of step `i`: a plain sum, so that it can never stay. */
export const veil = (i, t) => (!CUT[i] || t > 0.2 ? 0 : t < BLINK ? smooth(t / (BLINK * 0.9)) : 1 - smooth((t - BLINK) / 0.12));
/** The veil itself lies over the whole picture of each eye, in the colour of the haze on the lake. */
export class Veil {
  constructor(root) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.k = { value: 0 }; this.mesh = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { k: this.k }, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(0.60, 0.74, 0.74, k); }' }))); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9999; this.mesh.visible = false; root.add(this.mesh); }
  show(k) { this.k.value = k; this.mesh.visible = k > 0.004; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.removeFromParent(); }
}

export class Nazar {
  constructor() { this.shown = -1; }
  /** Which step's place is seen in second `t` of step `i`: in the first moment of a blink still the old one. */
  static of(i, t) { return CUT[i] && t < BLINK ? i - 1 : i; }
  flat(i, t) { const keys = FLAT[i]; let now = CUT[i] || !i ? keys[0].slice(1) : FLAT[i - 1].at(-1).slice(1); for (const key of keys) { const k = smooth((t - key[0]) / GLIDE); now = now.map((v, c) => mix(v, key[c + 1], k)); } return now; }
  /** Where the set stands. */
  at(i, t, lens, dark) {
    void dark; if (this.held) return this.held; const n = Nazar.of(i, t);
    if (lens) { const [x, z] = LENS[n]; return [-x, 0, -z]; } const [x, y, z] = this.flat(n, n === i ? t : 99); return [-x, EYE - y, -z];
  }
  remove() { this.gone = true; }
}
