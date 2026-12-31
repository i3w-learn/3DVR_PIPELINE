/**
 * THE SHOE SHELF of "Top, middle, bottom; before, after, between" (baramda.js): old teak with worn edges and three boards. The top one lies level: the cat's.
 * Its sides are broad boards that stand only at the back: from the right an arm comes in over a board without a post in its way.
 * The two below it lean towards the child and have a lip in front, so that what stands on them is seen from above and from before at once.
 *
 * `BOARDS`: for each, from the top down, where a pair stands on it (`at` its middle), how it leans (`lean`), and how high its word stands. A board that is
 * named glows along its edge and over its face (`show`). Registers nothing.
 */
import { Dher, mesh, stuff } from './baramda-dher.js';
import { V, dots, joined, picture, quiet, smooth } from './baramda-stuff.js';

export const SHELF = { x: 0, half: 0.30, deep: 0.36, back: -0.40, top: 0.78 };
const LEAN = [0, 0.80, 0.46], FRONT = [0.78, 0.450, 0.085], THICK = [0.038, 0.030, 0.030], RUN = [0.40, 0.335, 0.400];
export const BOARDS = FRONT.map((y, i) => { const a = LEAN[i], z0 = SHELF.back + SHELF.deep + [0.02, -0.018, 0.048][i], l = RUN[i], mid = [SHELF.x, y + Math.sin(a) * l / 2, z0 - Math.cos(a) * l / 2]; return { i, lean: a, run: l, front: [SHELF.x, y, z0], mid, /* where a pair stands: a little below the middle, its toes to the lip */ at: i ? [SHELF.x, y + Math.sin(a) * 0.166, z0 - Math.cos(a) * 0.166] : [SHELF.x, y, z0 - 0.17], word: [0.90, 0.565, 0.225][i] }; });
/** A place on board `i`: across, up out of it, and how far from its front edge. */
export const onBoard = (i, x, up, from) => { const b = BOARDS[i], s = Math.sin(b.lean), c = Math.cos(b.lean); return [b.front[0] + x, b.front[1] + s * from + c * up, b.front[2] - c * from + s * up]; };
const TEAK = '#b87844', OLD = '#9c6238';

export class Shelf {
  constructor(set) {
    const g = this.group = new THREE.Group(); set.add(g); const F = new Dher(), { half: X, deep, back, top } = SHELF, mid = back + deep / 2;
    // The sides: broad boards on feet, each with its post in front; the back: upright boards.
    for (const s of [1, -1]) { F.board([0.028, top - 0.065, 0.165], [s * (X - 0.014), (top - 0.065) / 2 + 0.028, back + 0.094], OLD, { along: 1, r: 0.006 }); F.board([0.046, top - 0.030, 0.042], [s * (X - 0.012), (top - 0.030) / 2, back + 0.190], TEAK, { along: 1, r: 0.012, worn: 0.35 }); F.board([0.042, 0.052, deep + 0.05], [s * (X - 0.012), 0.026, mid + 0.022], TEAK, { along: 2, r: 0.014, worn: 0.35 }); /* a slanting stay carries the front of each board */ for (const y of [top - 0.036, FRONT[1] + 0.010]) F.board([0.026, 0.034, 0.200], [s * (X - 0.016), y - 0.072, back + 0.276], TEAK, { along: 2, r: 0.008, turn: [-0.62, 0, 0], worn: 0.3 }); }
    for (let i = 0; i < 5; i += 1) F.board([0.1095, top - 0.09, 0.014], [-X + 0.081 + i * 0.1095, (top - 0.10) / 2 + 0.055, back + 0.010], '#7c4a2a', { along: 1, r: 0.004, worn: 0.12, tone: 0.14 });
    g.add(this.frame = mesh(F, 'wood'));
    // The boards, each its own, so that each can glow by itself.
    this.boards = BOARDS.map(({ i, lean, mid: at, front, run }) => { const D = new Dher(), t = THICK[i], c = Math.cos(lean), s = Math.sin(lean), at2 = (x, up, from) => [x, front[1] + s * from + c * up, front[2] - c * from + s * up]; if (!i) { for (const z of [0, 1]) D.board([X * 2 + 0.085, t, 0.202], [0, top - t / 2, back - 0.004 + 0.103 + z * 0.206], TEAK, { r: 0.012, worn: 0.34 }); } else { for (let q = 0; q < 3; q += 1) { const w = run / 3; D.board([X * 2 - 0.066, t, w - 0.003], at2(0, -t / 2, 0.012 + w * (q + 0.5)), TEAK, { r: 0.007, turn: [lean, 0, 0], worn: 0.26 }); } D.board([X * 2 - 0.045, 0.062, 0.024], at2(0, -0.006, 0.0), '#b87843', { r: 0.010, turn: [lean * 0.35, 0, 0], worn: 0.36 }); }
      const u = { lit: { value: 0 } }, m = joined(Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, map: picture('baramda_wood.webp', { repeat: true }), roughness: 0.55, envMapIntensity: 0.7 }), { onBeforeCompile: (sh) => { sh.uniforms.lit = u.lit; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float lit;').replace('#include <opaque_fragment>', 'outgoingLight += (diffuseColor.rgb * vec3(1.05, 0.78, 0.36) + vec3(0.17, 0.085, 0.012)) * lit;\n#include <opaque_fragment>'); } }), 'board'); m.userData.u = u; const b = mesh(D, m); g.add(b); return { m, b, u }; });
    // The light itself: a soft breath of gold round the front edge of the board that is named.
    const W = 128, H = 64, d = new Uint8Array(W * H * 4); for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const x = Math.abs((i + 0.5) / W * 2 - 1), y = Math.abs((j + 0.5) / H * 2 - 1), k = (1 - smooth((x - 0.72) / 0.28)) * Math.exp(-((y / 0.34) ** 2)) * (1 - smooth((y - 0.6) / 0.4)), o = (j * W + i) * 4; d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = 255 * k; } this.soft = dots(d, W, H, { mips: false });
    this.halo = BOARDS.map(({ front, i }) => { const m = quiet(new THREE.Mesh(new THREE.PlaneGeometry(X * 2 + 0.34, 0.30), new THREE.MeshBasicMaterial({ map: this.soft, color: '#ff9c3a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, opacity: 0 }))); m.position.set(front[0], front[1] - (i ? 0 : 0.02), front[2] + 0.024); m.renderOrder = 6; g.add(m); return m; });
  }
  /** `lit`: how much each of the three glows, from the top down. */
  show(lit) { this.boards.forEach((b, i) => { b.u.lit.value = lit[i] * 0.62; this.halo[i].material.opacity = lit[i] * 0.42; this.halo[i].visible = lit[i] > 0.01; }); }
  remove() { this.group.traverse((o) => o.geometry?.dispose()); this.boards.forEach((b) => b.m.dispose()); this.halo.forEach((h) => h.material.dispose()); this.soft.dispose(); this.group.removeFromParent(); }
}
void V; void stuff;
