/**
 * The quilt of "Day and night" (jheel.js): patches of indigo, mustard, rose and oat, stitched together from old cloth. By day it
 * lies folded in three at the foot of the bed; at night it is drawn up over the two, lies on what is under it, and goes up and
 * down with their breath. One net whose places are reckoned each frame from where the two are. Registers nothing.
 */
import { FLOOR } from './jheel-place.js';
import { BED, MAT } from './jheel-home.js';
import { clamp01, lumps, mix, numbers, smooth, some } from './jheel-stuff.js';

const DOWN = 21, ACROSS = 20, WIDE = 1.4, FOLD = { z: BED.foot - 0.17, deep: 0.3, wide: 0.84, high: 0.05 };
function patches() {
  const HUE = [[0.10, 0.22, 0.40], [0.80, 0.50, 0.13], [0.66, 0.16, 0.22], [0.86, 0.77, 0.60], [0.13, 0.40, 0.42], [0.85, 0.42, 0.42]], N = 7;
  return numbers(512, 512, (u, v) => { const x = u * N, y = v * N, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, edge = Math.min(a, b, 1 - a, 1 - b), kind = Math.floor(some(i + j * 9, 151) * 6), c0 = HUE[(i * 2 + j * 3 + kind) % 6], c1 = HUE[(i * 2 + j * 3 + kind + 2) % 6], q = some(i + j * 9, 152); let c = c0;
    if (q < 0.34) { if (Math.abs(a - 0.5) + Math.abs(b - 0.5) < 0.3) c = c1; } else if (q < 0.6) { if (a + b < 1) c = c1; } else if (q < 0.8 && Math.floor(a * 5) % 2) c = c1; if (u < 0.022 || u > 0.978 || v < 0.022 || v > 0.978) c = HUE[2];
    const stitch = Math.abs(edge - 0.07) < 0.014 && Math.sin((edge === a || edge === 1 - a ? b : a) * 60) > -0.1 ? 1 : 0, seam = 1 - 0.35 * Math.exp(-edge * 40), thread = 0.93 + 0.1 * (some(Math.floor(u * 256) + 300 * Math.floor(v * 256), 153) - 0.5); return [...c.map((k) => mix(k * seam * thread, 0.95, stitch * 0.7)), 1]; }, { srgb: true });
}
export class Quilt {
  constructor(set) {
    const n = (DOWN + 1) * (ACROSS + 1), uv = [], index = []; for (let i = 0; i <= DOWN; i += 1) for (let j = 0; j <= ACROSS; j += 1) { uv.push(j / ACROSS, 1 - i / DOWN); if (i < DOWN && j < ACROSS) { const a = i * (ACROSS + 1) + j, b = a + ACROSS + 1; index.push(a, b, a + 1, b, b + 1, a + 1); } }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); this.map = patches(); this.m = new THREE.MeshStandardMaterial({ map: this.map, roughness: 0.94, metalness: 0, side: THREE.DoubleSide }); this.m.fog = false; this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.userData = { castShadow: false, receiveShadow: true }; set.add(this.mesh);
  }
  /**
   * `up`: 0 folded, 1 over them; `bodies`: of each { line: [[x, y, z, wide], …] from the breast down to the feet } in the numbers of the
   * set; `top`: how far up the first edge lies (0: at the hips, 1: at the breast).
   */
  show(up, bodies, top, clock) {
    if (up === this.was && up === 0) return; this.was = up; const P = this.g.getAttribute('position'), e = smooth(up), zTop = Math.min(...bodies.map(({ line }) => mix(line[1][2], line[0][2], top))), zEnd = BED.foot + 0.3; let at = 0;
    /* How high the one under it is at a place. */ const over = (x, z) => { const bed = FLOOR + MAT * (1 - smooth((Math.abs(x - BED.x) - BED.wide / 2 + 0.05) / 0.09)) * (1 - smooth((z - BED.foot + 0.04) / 0.09)); let y = bed; for (const { line } of bodies) { let q = 0; while (q < line.length - 2 && z > line[q + 1][2]) q += 1; const a = line[q], b = line[q + 1], k = clamp01((z - a[2]) / (b[2] - a[2])), h = mix(a[1], b[1], k), w = mix(a[3], b[3], k), d = (x - mix(a[0], b[0], k)) / w, end = 1 - smooth((z - line.at(-1)[2]) / 0.1), p = Math.sqrt(Math.max(0, 1 - d * d)) ** 0.8 * end, r = bed + (h - bed) * p; y = Math.max(y, r) + 0.5 * Math.max(0, 0.03 - Math.abs(y - r)); } return y; };
    for (let i = 0; i <= DOWN; i += 1) for (let j = 0; j <= ACROSS; j += 1, at += 1) {
      const v = i / DOWN, u = j / ACROSS, s = v * 3, layer = Math.min(2, Math.floor(s)), f = s - layer, back = layer % 2 ? 1 - f : f, turn = Math.sin(Math.PI * f), fx = BED.x + (u - 0.5) * FOLD.wide, fz = FOLD.z + (back - 0.5) * FOLD.deep, fy = FLOOR + MAT + 0.008 + (2 - layer) * FOLD.high + 0.012 * turn + FOLD.high * (1 - smooth(Math.min(f, 1 - f) * 7)) * (layer === 0 && f < 0.5 ? -0.4 : layer === 2 && f > 0.5 ? 0.2 : f > 0.5 ? -0.5 : 0.5) - 0.01 * Math.abs(u - 0.5) * 2;
      if (e <= 0) { P.setXYZ(at, fx, fy, fz); continue; } const x = BED.x + (u - 0.5) * WIDE, z = mix(zTop, zEnd, v), fold = 0.016 * Math.sin(u * 21 + 2.4 * v + 3 * lumps(u * 4, v * 3, 155)) * smooth(v * 5) + 0.02 * (lumps(u * 9, v * 8, 156) - 0.5), y = over(x, z) + 0.022 + Math.max(0, fold) + (v < 0.05 ? 0.02 : 0), hang = smooth((Math.abs(u - 0.5) - 0.42) / 0.08);
      P.setXYZ(at, mix(fx, x, e), mix(fy, y - 0.012 * hang, e) + 0.16 * Math.sin(Math.PI * e) * (1 - v) ** 1.5, mix(fz, z, e));
    }
    void clock; P.needsUpdate = true; this.g.computeVertexNormals();
  }
  remove() { this.g.dispose(); this.m.dispose(); this.map.dispose(); this.mesh.removeFromParent(); }
}
