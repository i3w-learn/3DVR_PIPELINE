/**
 * What comes and goes in "Number names 1 to 20" (chhapai.js): marigold petals that sail down, a butterfly that comes in by the window, and the wooden letter Munna holds up. Few and flat, so
 * that they weigh nothing. Registers nothing.
 */
import { WINDOW } from './chhapai-dher.js';
import { AT } from './chhapai-ghar.js';
import { BLOCK, inkOf, maple } from './chhapai-akshar.js';
import { placeOf } from './chhapai-cheez.js';
import { TAU, clamp01, mix, quiet, shady, smooth, some } from './chhapai-log.js';

const PETALS = 34;
const way = (list, k) => { const x = clamp01(k) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(x)), t = x - i, P = (q) => list[Math.max(0, Math.min(list.length - 1, q))], [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; return [0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)); };
/** Where the butterfly is, `q` seconds after it came: in by the window, round Munna's head, down onto a marigold, and out again. */
export function titli(q) { const F = placeOf(14, 1), on = [F[0] + 0.02, F[1] + 0.02, F[2] + 0.14], IN = [[WINDOW.x + 0.05, 2.3, -1.7], [-2.2, 2.15, -1.4], [-1.55, 2.0, -1.3], [-1.35, 2.15, -1.45], [-0.8, 2.05, -1.55], on], OUT = [on, [-0.7, 2.2, -1.5], [-1.5, 2.25, -1.5], [WINDOW.x + 0.02, 2.5, -1.8]]; const rest = q > 2.3 && q < 3.5; return { at: q < 2.4 ? way(IN, smooth(q / 2.4) * 0.5 + (q / 2.4) * 0.5) : way(OUT, smooth((q - 3.4) / 1.6)), rest, on: q > 0 && q < 5 }; }

export class Udan {
  constructor(on, map) {
    this.group = new THREE.Group(); on.add(this.group); const s = new THREE.Shape(); s.moveTo(0, -1); s.bezierCurveTo(0.7, -0.5, 0.75, 0.5, 0.25, 0.95); s.bezierCurveTo(0.1, 0.85, -0.1, 0.85, -0.25, 0.95); s.bezierCurveTo(-0.75, 0.5, -0.7, -0.5, 0, -1); this.leaf = new THREE.ShapeGeometry(s, 3); this.skin = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, side: THREE.DoubleSide }); this.petals = quiet(new THREE.InstancedMesh(this.leaf, this.skin, PETALS), true); this.petals.frustumCulled = false; this.petals.visible = false; const c = new THREE.Color(); for (let i = 0; i < PETALS; i += 1) this.petals.setColorAt(i, c.set(['#f08a10', '#e4600a', '#f6a81e'][i % 3])); this.group.add(this.petals);
    const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.bezierCurveTo(0.25, 0.75, 0.95, 1.05, 1.05, 0.7); wing.bezierCurveTo(1.1, 0.35, 0.75, 0.05, 0.55, 0.0); wing.bezierCurveTo(0.85, -0.1, 0.8, -0.65, 0.5, -0.7); wing.bezierCurveTo(0.25, -0.7, 0.05, -0.3, 0, 0); this.wing = new THREE.ShapeGeometry(wing, 6); this.dark = new THREE.MeshStandardMaterial({ color: '#20160f', roughness: 0.7, side: THREE.DoubleSide }); this.bright = new THREE.MeshStandardMaterial({ color: '#2f86d8', roughness: 0.6, side: THREE.DoubleSide, emissive: '#0c3a6a', emissiveIntensity: 0.6 }); this.fly = new THREE.Group(); this.fly.visible = false; this.wings = [1, -1].map((side) => { const g = new THREE.Group(), a = quiet(new THREE.Mesh(this.wing, this.dark)), b = quiet(new THREE.Mesh(this.wing, this.bright)); a.scale.set(side, 1, 1); b.scale.set(side * 0.80, 0.80, 1); b.position.set(side * 0.09, 0.02, 0.02); const f = b.clone(); f.position.z = -0.02; g.add(a, b, f); this.fly.add(g); return g; }); this.fly.scale.setScalar(0.1); this.group.add(this.fly);
    this.ink = maple(map); this.held = shady(new THREE.Mesh(new THREE.BufferGeometry(), this.ink), false, true); this.held.visible = false; this.group.add(this.held); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.V = new THREE.Vector3(); this.S = new THREE.Vector3();
  }
  /** `petals`: seconds since they were thrown (or null); `titli`: seconds since it came; `held`: { char, n, k, at, yaw } the letter in Munna's hands. */
  show({ petals = null, titli: q = null, held = null }, clock, akshar) {
    this.petals.visible = petals !== null && petals > 0 && petals < 6; if (this.petals.visible) { for (let i = 0; i < PETALS; i += 1) { const q2 = petals - 1.1 * some(i, 5), fall = 0.62 + 0.25 * some(i, 6), y0 = 2.75 + 0.3 * some(i, 7), y = Math.max(AT.crate.y * 0 + 0.02, y0 - fall * Math.max(0, q2)), x = mix(-2.05, -0.95, some(i, 8)) + 0.10 * Math.sin(q2 * 2.2 + i), z = -1.50 + 0.16 * some(i, 9), k = clamp01(q2 * 6) * (1 - smooth((petals - 4.6) / 1.2)); this.M.compose(this.V.set(x, y, z), this.Q.setFromEuler(this.E.set(q2 * (1.6 + some(i, 3)) + i, q2 * 1.3 + i * 2, i)), this.S.setScalar(Math.max(0.0001, 0.026 * k))); this.petals.setMatrixAt(i, this.M); } this.petals.instanceMatrix.needsUpdate = true; }
    const T = q === null ? null : titli(q); this.fly.visible = Boolean(T?.on); if (T?.on) { const b = titli(Math.min(4.98, q + 0.06)).at, dx = b[0] - T.at[0]; this.fly.position.set(...T.at); this.fly.rotation.set(-0.5, 0, T.rest ? 0.15 : Math.max(-0.7, Math.min(0.7, -dx * 9))); const w = T.rest ? 0.35 + 0.35 * Math.sin(q * 5) : 0.35 + 0.85 * Math.abs(Math.sin(q * 15)); this.wings.forEach((g, i) => { g.rotation.y = (i ? 1 : -1) * w; }); }
    this.held.visible = Boolean(held && held.k > 0.02 && akshar.letters?.[held.char]); if (this.held.visible) { const g = akshar.letters[held.char], s = 0.52 * held.k; if (this.held.geometry !== g) this.held.geometry = g; this.held.position.set(held.at[0], held.at[1] - BLOCK * s / 2, held.at[2]); this.held.rotation.set(0, held.yaw, 0.05 * Math.sin(clock * 3)); this.held.scale.setScalar(s); const u = this.ink.userData.u; u.ink.value.set(inkOf(held.n)); u.lit.value = 0.25; }
  }
  remove() { this.leaf.dispose(); this.wing.dispose(); this.petals.dispose(); for (const m of [this.skin, this.dark, this.bright, this.ink]) m.dispose(); this.group.removeFromParent(); }
}
void TAU;
