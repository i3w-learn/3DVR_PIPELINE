/**
 * The flowers of the milkweed in "How a butterfly grows" (madar.js): one branch with six buds, which reaches into the picture at the upper right. Each right answer
 * of the game opens one: five thick waxy petals, pale with violet tips, and a small crown in the middle, as the aak has them. Registers nothing.
 */
import { Heap, V, mix, patch, pipe, quiet, sheet, smooth } from './madar-stuff.js';

export const MANY = 6; const FLAT = [2.22, 2.33, -1.98], LENS = [1.50, 2.24, -1.98], TAU = Math.PI * 2;
/** Where each flower sits on the branch (from the place of the branch), and which way it looks. */
const SEATS = [[-0.30, -0.10, 0.03], [-0.10, -0.20, 0.06], [0.12, -0.17, 0.04], [-0.22, 0.10, 0.02], [0.0, 0.03, 0.09], [0.20, 0.06, 0.03]];
export class Phool {
  constructor(on) {
    this.group = new THREE.Group(); on.add(this.group); const h = new Heap(); h.add(pipe([[1.2, 0.36, -0.10, 0.030], [0.62, 0.22, -0.06, 0.026], [0.32, 0.08, -0.04, 0.022], [0.10, -0.02, -0.03, 0.016]], 9, true), 0); for (const [x, y, z] of SEATS) h.add(pipe([[0.14, 0.0, -0.03, 0.012], [mix(0.14, x, 0.6), y * 0.4, -0.02, 0.009], [x, y, z - 0.015, 0.010]], 7), 0);
    const stem = this.stem = new THREE.MeshStandardMaterial({ color: '#6f8a4a', roughness: 0.8, envMapIntensity: 0.5 }); this.branch = h.mesh(stem, { casts: false }); this.branch.frustumCulled = false; this.group.add(this.branch);
    // One petal: its foot at 0, it goes out along +y, its face looks along +z; thick, a little hollow, its tip bent back.
    const petal = sheet(8, 7, (u, v) => { const s = v * 2 - 1, w = 0.040 * Math.sin(Math.PI * Math.min(1, 0.14 + 0.86 * u)) ** 0.75 * (1 - 0.35 * u); return [s * w, u * 0.092, 0.010 * (1 - s * s) + 0.010 * Math.sin(u * 3) - 0.020 * u * u]; }), m = this.stuff = new THREE.MeshStandardMaterial({ roughness: 0.48, side: THREE.DoubleSide, envMapIntensity: 0.6 }); m.onBeforeCompile = (s) => { s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec2 vU;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvU = uv;']]).replace('#include <common>', '#include <common>\n#ifndef USE_UV\n#endif'); s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying vec2 vU;'], ['#include <color_fragment>', 'diffuseColor.rgb = mix(vec3(0.66, 0.60, 0.66), vec3(0.36, 0.17, 0.46), smoothstep(0.25, 0.95, vU.x)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.44, 0.50, 0.26), 0.7 * (1.0 - smoothstep(0.0, 0.22, vU.x)));']]); }; m.customProgramCacheKey = () => 'madar-phool'; this.petals = quiet(new THREE.InstancedMesh(petal, m, MANY * 5)); this.petals.frustumCulled = false; this.petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(this.petals);
    const c = new Heap(); for (let i = 0; i < 5; i += 1) { const a = (i / 5) * TAU; c.add(new THREE.SphereGeometry(0.0115, 8, 6).scale(0.8, 0.8, 1.7), 0, { m: new THREE.Matrix4().makeTranslation(Math.cos(a) * 0.017, Math.sin(a) * 0.017, 0.016) }); } c.add(new THREE.SphereGeometry(0.014, 10, 7).scale(1, 1, 0.7), 0, { m: new THREE.Matrix4().makeTranslation(0, 0, 0.032) }); const one = c.mesh(null), g = one.geometry; this.crownOn = new THREE.MeshStandardMaterial({ color: '#8a5aa6', roughness: 0.45, envMapIntensity: 0.6 }); this.crowns = quiet(new THREE.InstancedMesh(g, this.crownOn, MANY)); this.crowns.frustumCulled = false; this.group.add(this.crowns);
  }
  /** Where flower `n` is, in the room. */
  at(n, lens, out = V()) { const F = lens ? LENS : FLAT, s = SEATS[n % MANY]; return out.set(F[0] + s[0], F[1] + s[1], F[2] + s[2]); }
  /** `open`: for each flower how far it is open, 0 a bud, 1 open. */
  show(open, clock, lens) {
    this.group.position.set(...(lens ? LENS : FLAT)); this.group.rotation.z = 0.012 * Math.sin(clock * 1.1); const M = new THREE.Matrix4(), B = new THREE.Matrix4(), R = new THREE.Matrix4(), E = new THREE.Euler(); let n = 0;
    SEATS.forEach(([x, y, z], i) => { const k = open[i] ?? 0, s = mix(0.62, 1.22, smooth(k)); B.makeRotationFromEuler(E.set(-y * 1.6, x * 1.2 - 0.25, i * 0.7 + 0.04 * Math.sin(clock * 1.3 + i))).setPosition(x, y, z).scale(V(s, s, s)); for (let p = 0; p < 5; p += 1) { M.copy(B).multiply(R.makeRotationZ((p / 5) * TAU)).multiply(R.makeTranslation(0, 0.010, 0)).multiply(R.makeRotationX(mix(1.42, 0.16, smooth(k)))); this.petals.setMatrixAt(n, M); n += 1; } const q = mix(0.05, 1, smooth(k * 1.5 - 0.4)); this.crowns.setMatrixAt(i, M.copy(B).scale(V(q, q, q))); }); this.petals.instanceMatrix.needsUpdate = true; this.crowns.instanceMatrix.needsUpdate = true;
  }
  remove() { for (const m of [this.branch, this.petals, this.crowns]) { m.geometry.dispose(); m.dispose?.(); } for (const m of [this.stem, this.stuff, this.crownOn]) m.dispose(); this.group.removeFromParent(); }
}
