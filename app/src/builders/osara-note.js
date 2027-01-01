/**
 * The ten ten-rupee notes of "Skip counting" (osara.js), as thin paper. (note.)
 *
 * The picture is the lesson's own (assets/models/realnote10.glb, made by tools/build/rupees.js), whole and unchanged. Paper cannot be stretched, only bent about a line: each note is worked out
 * as a line of bends across it, so every corner is as far from the next along the paper as when it lies flat; one corner may lift. Registers nothing.
 */
import { TAU, patch, shady } from './osara-stuff.js';

const NX = 26, NY = 5, M = 52; export const NOTE = [0.123, 0.063];
class Note {
  constructor(on) { this.group = new THREE.Group(); this.group.visible = false; on.add(this.group); const g = this.g = new THREE.PlaneGeometry(1, 1, NX, NY); for (const n of ['position', 'normal']) g.getAttribute(n).setUsage(THREE.DynamicDrawUsage); this.X = new Float32Array(M + 1); this.Z = new Float32Array(M + 1); this.A = new Float32Array(M + 1); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), NOTE[0]); }
  wear(stuff) { const uv = this.g.getAttribute('uv'); for (let i = 0; i < uv.count; i += 1) uv.setY(i, 1 - uv.getY(i)); this.mesh = shady(new THREE.Mesh(this.g, stuff), true, true); this.group.add(this.mesh); }
  /** `dir`: the way across which it bends (0: along its width); `arch`: bend of the whole, in radians; `wave`: [how strong, how many, where]; `corner`: how far each corner lifts (upper left, upper right, lower left, lower right). */
  bend({ dir = 0, arch = 0, wave = [0, 1, 0], corner = [0, 0, 0, 0] } = {}) {
    const key = [dir, arch, ...wave, ...corner].map((v) => v.toFixed(3)).join(); if (key === this.key) return; this.key = key; const [w, h] = NOTE, { X, Z, A } = this, c = Math.cos(dir), s = Math.sin(dir), half = (Math.abs(c) * w + Math.abs(s) * h) / 2, ds = (2 * half) / M, at = this.g.getAttribute('position'), kappa = (q) => arch / (2 * half) + wave[0] * Math.cos(TAU * (wave[1] * (q / (2 * half)) - wave[2])) * (Math.PI * wave[1]) / half;
    A[M / 2] = X[M / 2] = Z[M / 2] = 0; for (const d of [1, -1]) for (let i = M / 2; d > 0 ? i < M : i > 0; i += d) { const k = kappa(-half + (i + d * 0.5) * ds), a0 = A[i], a1 = a0 + d * k * ds, am = (a0 + a1) / 2; A[i + d] = a1; X[i + d] = X[i] + d * Math.cos(am) * ds; Z[i + d] = Z[i] + d * Math.sin(am) * ds; } const read = (l, x) => { const i = Math.min(M - 1, Math.max(0, Math.floor(x))); return l[i] + (l[i + 1] - l[i]) * (x - i); };
    for (let j = 0, n = 0; j <= NY; j += 1) for (let i = 0; i <= NX; i += 1, n += 1) { const u = (i / NX - 0.5) * w, v = (0.5 - j / NY) * h, q = u * c + v * s, t = -u * s + v * c, x = (q + half) / ds, a = read(A, x), px = read(X, x); let ox = px * c - t * s, oy = px * s + t * c, oz = read(Z, x); const lift = corner[(v < 0 ? 2 : 0) + (u > 0 ? 1 : 0)]; if (lift) { const sx = Math.sign(u) || 1, sy = Math.sign(v) || 1, e = (Math.abs(u) - w / 2) * 0.62 + (Math.abs(v) - h / 2) * 0.78 + h * 0.62; if (e > 0) { const r = (h * 0.62) / Math.abs(lift), b = e / r, dx = r * Math.sin(b) - e, dz = r * (1 - Math.cos(b)) * Math.sign(lift); ox += dx * 0.62 * sx - dz * Math.sin(a); oy += dx * 0.78 * sy; oz += dz * Math.cos(a); } } at.setXYZ(n, ox, oy, oz); } at.needsUpdate = true; this.g.computeVertexNormals();
  }
  put(at, q, size, how) { this.group.visible = !!this.mesh && size > 0.01; if (!this.group.visible) return; this.group.position.set(...at); this.group.quaternion.copy(q); this.group.scale.setScalar(size); this.bend(how); }
}
export class Notes {
  constructor(on, scene) {
    this.all = Array.from({ length: 10 }, () => new Note(on)); const loader = new THREE.GLTFLoader(), draco = scene.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    loader.loadAsync('assets/models/realnote10.glb').then(({ scene: s }) => { let map = null; s.traverse((o) => { if (o.isMesh) { map = o.material.map ?? map; o.geometry.dispose(); } }); if (this.gone) return; map.anisotropy = 16; const m = this.stuff = new THREE.MeshStandardMaterial({ map, roughness: 0.74, envMapIntensity: 0.6, side: THREE.DoubleSide }); m.onBeforeCompile = (p) => { p.fragmentShader = patch(p.fragmentShader, [['#include <map_fragment>', 'vec4 print = texture2D(map, vMapUv); if (!gl_FrontFacing) { print = texture2D(map, vMapUv, 3.6); print.rgb = mix(print.rgb, vec3(0.80, 0.76, 0.66), 0.42); } diffuseColor *= print; diffuseColor.rgb *= 0.86;'], ['#include <opaque_fragment>', '{ float n = dot(normal, directionalLights[0].direction); outgoingLight += diffuseColor.rgb * directionalLights[0].color * RECIPROCAL_PI * clamp(-n, 0.0, 1.0) * 0.42; }\n#include <opaque_fragment>']]); }; m.customProgramCacheKey = () => 'osara-note'; for (const n of this.all) n.wear(m); this.done = true; }).catch((e) => { this.done = true; console.error('[osara] no notes', e); });
  }
  hide() { for (const n of this.all) n.group.visible = false; }
  remove() { this.gone = true; for (const n of this.all) n.g.dispose(); this.stuff?.map?.dispose(); this.stuff?.dispose(); }
}
