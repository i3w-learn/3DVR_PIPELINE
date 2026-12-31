/**
 * The ring of "How a butterfly grows" (madar.js): a wreath of milkweed leaves which all point the same way round, and on it the four ages, each alive on its own
 * leaf: egg, caterpillar, pupa, butterfly, and on to the egg again. A light runs along the leaves and never stops at the last one. The child can turn the ring.
 *
 * It only holds the leaves and says where each of the four has its place (`stands`); the four themselves are the ones of the play. All in the room's metres.
 * Registers nothing.
 */
import { V, clamp01, mix, quiet, smooth } from './madar-stuff.js';
import { small } from './madar-patta.js';

export const RING = { at: [0.89, 1.45, -1.95], r: 0.68, lens: [0.76, 1.36, -1.95] };
const BETWEEN = 3, MANY = 4 * BETWEEN, TAU = Math.PI * 2;
/** The angle of place `i` (0 egg at the top, 1 caterpillar at the right, 2 pupa below, 3 butterfly at the left), when the ring is turned by `turn` (in whole turns, clockwise). */
const angle = (i, turn) => Math.PI / 2 - ((i / 4) + turn) * TAU;

export class Chakra {
  constructor(on, stuff) {
    this.group = new THREE.Group(); on.add(this.group); const g = this.g = small(); this.leaves = quiet(new THREE.InstancedMesh(g, stuff, MANY + 4)); this.leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.leaves.frustumCulled = false; this.group.add(this.leaves); this.group.visible = false; this.spots = Array.from({ length: 4 }, () => V()); this.lights = [];
  }
  /** `k`: how far it is there; `turn`: how far it is turned; `run`: where the light is (in whole turns, clockwise from the egg), `strong` how bright; `lit`: four numbers. */
  show({ k = 0, turn = 0, run = 0, strong = 0, lit = [0, 0, 0, 0] }, clock, lens) {
    this.group.visible = k > 0.01; this.lights = []; if (!this.group.visible) return; const [cx, cy, cz] = lens ? RING.lens : RING.at, R = RING.r * mix(0.5, 1, k), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V(), S = V(); let n = 0;
    for (let i = 0; i < 4; i += 1) for (let j = 0; j < BETWEEN; j += 1) { // the leaves on the way from one to the next
      const q = i / 4 + ((j - (BETWEEN - 1) / 2) * 0.27 + 0.5) / 4, a = Math.PI / 2 - (q + turn) * TAU, far = ((((run - q) % 1) + 1) % 1), glow = strong * Math.exp(-((Math.min(far, 1 - far) * (far < 0.5 ? 9 : 26)) ** 2)), s = 0.150 * k * (1 + 0.22 * glow); P.set(cx + Math.cos(a) * R, cy + Math.sin(a) * R, cz); E.set(-0.18 + 0.05 * Math.sin(clock * 1.3 + n), 0.16 * Math.sin(clock * 0.9 + n * 1.7), a - Math.PI / 2, 'ZYX'); M.compose(P, Q.setFromEuler(E), S.setScalar(s)); this.leaves.setMatrixAt(n, M); n += 1; if (glow > 0.03) this.lights.push([P.x, P.y, P.z + 0.06, 0.34, 0.62 * glow]); }
    for (let i = 0; i < 4; i += 1) { const a = angle(i, turn), up = 1 + 0.13 * smooth(lit[i]); P.set(cx + Math.cos(a) * R, cy + Math.sin(a) * R, cz); this.spots[i].copy(P); const hang = i === 2; E.set(hang ? 0.55 : -1.02, 0.02 * Math.sin(clock + i), hang ? Math.PI + 0.12 : -0.10, 'YXZ'); P.y += hang ? 0.185 : i === 3 ? -0.115 : i === 0 ? -0.17 : -0.095; M.compose(P, Q.setFromEuler(E), S.setScalar(0.28 * k * up)); this.leaves.setMatrixAt(n, M); n += 1; if (lit[i] > 0.02) this.lights.push([this.spots[i].x, this.spots[i].y, cz - 0.12, 0.80, 0.55 * clamp01(lit[i])]); }
    this.leaves.count = n; this.leaves.instanceMatrix.needsUpdate = true;
  }
  remove() { this.g.dispose(); this.leaves.dispose(); this.group.removeFromParent(); }
}
