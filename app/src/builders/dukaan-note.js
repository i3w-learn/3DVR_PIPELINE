/**
 * The four notes of "Our money" (dukaan.js), as thin paper.
 *
 * The pictures are the lesson's own (realnote10, 20, 50, 100: tools/build/rupees.js), at the sharpness they have, true in size to each other, and always seen
 * bent, lit and moving. Paper cannot be stretched, it can only be bent about a line: so every shape here is worked out as a line of bends across the note
 * (`dir`: which way that line runs), every corner is as far from the next along the paper as when it lies flat, and one corner may lift in the draught by a
 * bend of its own. From behind the print only shines through; with the sun behind it the paper glows a little.
 * Registers nothing.
 */
import { MORNING } from './dukaan-dhoop.js';
import { soilMap } from './dukaan-dhatu.js';
import { inSun } from './dukaan-dhoop.js';
import { TAU, clamp01, mix, patch, shady, smooth } from './dukaan-stuff.js';

export const NOTES = [10, 20, 50, 100];
/** Width and height in metres. */
export const PAPER = { 10: [0.123, 0.063], 20: [0.129, 0.063], 50: [0.135, 0.066], 100: [0.142, 0.066] };
/** The glow round the felt when the colour is named: left, right. */
export const HUES = { 10: ['#b0662a', '#b0662a'], 20: ['#5fae2e', '#f0cf1c'], 50: ['#2f93ff', '#2f93ff'], 100: ['#9a5be0', '#9a5be0'] };
const TINT = { 50: [0.58, 0.80, 1.3] }, NX = 60, NY = 10, M = 96;

function paper(map, tint) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.74, metalness: 0, envMapIntensity: 0.62, side: THREE.DoubleSide }); if (tint) m.color.setRGB(...tint);
  m.onBeforeCompile = (s) => {
    s.uniforms.soil = { value: soilMap() };
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nuniform sampler2D soil;'],
      ['#include <map_fragment>', 'vec4 print = texture2D(map, vMapUv); if (!gl_FrontFacing) { print = texture2D(map, vMapUv, 3.6); print.rgb = mix(print.rgb, vec3(0.80, 0.76, 0.66), 0.42); } diffuseColor *= print; { vec4 y = texture2D(soil, vMapUv * vec2(7.0, 3.4)); diffuseColor.rgb = max(mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15))), diffuseColor.rgb, 1.22), vec3(0.0)); diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.18)) * (0.68 + 0.07 * y.g); }'],
      ['#include <opaque_fragment>', `{ /* light that comes through from behind */ vec3 L = directionalLights[0].direction; float n = dot(normal, L); outgoingLight += diffuseColor.rgb * directionalLights[0].color * RECIPROCAL_PI * clamp(-n, 0.0, 1.0) * 0.42; }
#include <opaque_fragment>`]]);
  }; m.customProgramCacheKey = () => 'dukaan-note'; void MORNING; return inSun(m);
}

/** One note. */
class Note {
  constructor(on, value) {
    this.value = value; const [w, h] = PAPER[value]; this.w = w; this.h = h; this.group = new THREE.Group(); this.group.visible = false; on.add(this.group); const g = this.g = new THREE.PlaneGeometry(1, 1, NX, NY); g.getAttribute('position').setUsage(THREE.DynamicDrawUsage); g.getAttribute('normal').setUsage(THREE.DynamicDrawUsage); this.X = new Float32Array(M + 1); this.Z = new Float32Array(M + 1); this.A = new Float32Array(M + 1); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), w);
  }
  wear(map) { map.anisotropy = 16; const uv = this.g.getAttribute('uv'); for (let i = 0; i < uv.count; i += 1) uv.setY(i, 1 - uv.getY(i)); this.stuff = paper(map, TINT[this.value]); this.mesh = shady(new THREE.Mesh(this.g, this.stuff)); this.mesh.frustumCulled = false; this.group.add(this.mesh); }
  /**
   * Bends it. `dir`: the way across which it bends, 0 along its width, a quarter turn along its height; `arch`: bend of the whole (turns of the paper from end to end, in
   * radians); `wave`: [how strong, how many over the note, where it is]; `roll`: how much of it (0 to 1, from its right end) is rolled up; `corner`: how far each corner lifts
   * (upper left, upper right, lower left, lower right; radians of bend).
   */
  bend({ dir = 0, arch = 0, wave = [0, 1, 0], roll = 0, corner = [0, 0, 0, 0] } = {}) {
    const { w, h, X, Z, A } = this, c = Math.cos(dir), s = Math.sin(dir), half = (Math.abs(c) * w + Math.abs(s) * h) / 2, ds = (2 * half) / M, from = half - roll * 2 * half, tube = h * 0.19, at = this.g.getAttribute('position');
    const kappa = (q) => { let k = arch / (2 * half) + wave[0] * Math.cos(TAU * (wave[1] * (q / (2 * half)) - wave[2])) * (Math.PI * wave[1]) / half; if (roll > 0 && q > from) { const l = q - from; k = mix(k, 1 / (tube + 0.012 * l), clamp01(l / (h * 0.12))); } return k; };
    A[M / 2] = X[M / 2] = Z[M / 2] = 0; for (const d of [1, -1]) for (let i = M / 2; d > 0 ? i < M : i > 0; i += d) { const q = -half + (i + d * 0.5) * ds, k = kappa(q), a0 = A[i], a1 = a0 + d * k * ds, am = (a0 + a1) / 2; A[i + d] = a1; X[i + d] = X[i] + d * Math.cos(am) * ds; Z[i + d] = Z[i] + d * Math.sin(am) * ds; }
    const read = (l, x) => { const i = Math.min(M - 1, Math.max(0, Math.floor(x))); return l[i] + (l[i + 1] - l[i]) * (x - i); };
    for (let j = 0, n = 0; j <= NY; j += 1) for (let i = 0; i <= NX; i += 1, n += 1) {
      const u = (i / NX - 0.5) * w, v = (0.5 - j / NY) * h, q = u * c + v * s, t = -u * s + v * c, x = (q + half) / ds, a = read(A, x), px = read(X, x), pz = read(Z, x); let ox = px * c - t * s, oy = px * s + t * c, oz = pz;
      const lift = corner[(v < 0 ? 2 : 0) + (u > 0 ? 1 : 0)]; if (lift) { const sx = Math.sign(u) || 1, sy = Math.sign(v) || 1, e = (Math.abs(u) - w / 2) * 0.62 + (Math.abs(v) - h / 2) * 0.78 + h * 0.52; if (e > 0) { const r = (h * 0.52) / Math.abs(lift), b = e / r, dx = r * Math.sin(b) - e, dz = r * (1 - Math.cos(b)) * Math.sign(lift), tx = 0.62 * sx, ty = 0.78 * sy, tq = tx * c + ty * s, tt = -tx * s + ty * c, ca = Math.cos(a), sa = Math.sin(a); /* along the paper, and out of it, where it is bent already */ ox += dx * (tq * ca * c - tt * s) - dz * sa * c; oy += dx * (tq * ca * s + tt * c) - dz * sa * s; oz += dx * tq * sa + dz * ca; } }
      at.setXYZ(n, ox, oy, oz);
    } at.needsUpdate = true; this.g.computeVertexNormals();
  }
  /** `at`: its middle; `q`: its turn; `size`: how many times its own size. */
  put({ at, q }, size, how) { this.group.visible = size > 1e-3 && !!this.mesh; if (!this.group.visible) return; this.group.position.set(...at); this.group.quaternion.copy(q); this.group.scale.setScalar(size); this.bend(how); }
}
export class Notes {
  constructor(on, scene) {
    this.all = Object.fromEntries(NOTES.map((n) => [n, new Note(on, n)])); const loader = new THREE.GLTFLoader(), draco = scene.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    this.ready = Promise.all(NOTES.map((n) => loader.loadAsync(`assets/models/realnote${n}.glb`).then(({ scene: s }) => { let map = null; s.traverse((o) => { if (o.isMesh) { map = o.material.map ?? map; o.geometry.dispose(); } }); if (!this.gone) this.all[n].wear(map); }))).then(() => { this.done = true; }).catch((e) => console.error('[dukaan] no notes', e));
  }
  get stuffs() { return Object.values(this.all).map((n) => n.stuff).filter(Boolean); }
  hide() { for (const n of Object.values(this.all)) n.group.visible = false; }
  remove() { this.gone = true; for (const n of Object.values(this.all)) { n.g.dispose(); n.stuff?.map?.dispose(); n.stuff?.dispose(); } }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z), turn = (a, b) => new THREE.Quaternion().setFromAxisAngle(a, b), X1 = V(1, 0, 0), Y1 = V(0, 1, 0), Z1 = V(0, 0, 1);
/** Standing on its long edge at `p`, looking at the child: turned by `yaw`, leaning back by `lean`, tipped by `tip`. */
export function onEdge(p, note, size, { yaw = 0, lean = 0, tip = 0, up = 0 } = {}) { const h = (PAPER[note][1] * size) / 2, q = turn(Y1, yaw).multiply(turn(X1, -lean)).multiply(turn(Z1, tip)), u = V(0, h, 0).applyQuaternion(turn(Y1, yaw).multiply(turn(X1, -lean))); return { at: [p[0] + u.x, p[1] + u.y + up, p[2] + u.z], q }; }
export const turned = (yaw = 0, pitch = 0, roll = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));
void smooth;
