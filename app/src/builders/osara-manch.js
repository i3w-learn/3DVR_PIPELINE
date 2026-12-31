/**
 * The two slanted stands before the porch in the last step of "Skip counting" (osara.js; manch: stage): the ten pairs lie on the left one, the ten notes on the right one, and a low bench stands
 * between them for two of the children. The cloth of a stand grows bright when it is spoken of. Registers nothing.
 */
import { onSlope, own } from './osara-ghar.js';
import { V, at, beam } from './osara-karigar.js';
import { Pile } from './osara-karigar.js';
import { mix, smooth, some } from './osara-stuff.js';

export const STAND = { top: [0.440, -0.90], low: [-0.215, -1.30] }, SIDE = 1.37, WIDTH = 1.10, BENCH = { z: 0.42, high: 0.15 };
const TILT = Math.atan2(STAND.top[0] - STAND.low[0], STAND.top[1] - STAND.low[1]), LONG = Math.hypot(STAND.top[0] - STAND.low[0], STAND.top[1] - STAND.low[1]), q4 = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), GROUND = -0.28;
/** Shoe m (0 left, 1 right) of pair k; note k, `size` times as large as it is. */
export const shoeThere = (k, m) => { const [y, z] = onSlope(STAND, k < 5 ? 0.27 : 0.74, 0.014); return { at: [-SIDE + ((k % 5) - 2) * 0.205 + (m ? 1 : -1) * 0.0455, y, z], q: q4(TILT, (m ? -1 : 1) * 0.06 + 0.05 * (some(k, 4) - 0.5), 0) }; };
export const noteThere = (k) => { const row = k < 3 ? 0 : k < 7 ? 1 : 2, i = k - [0, 3, 7][row], many = [3, 4, 3][row], [y, z] = onSlope(STAND, 0.19 + 0.31 * row, 0.012); return { at: [SIDE + (i - (many - 1) / 2) * 0.262, y, z], q: q4(TILT - Math.PI / 2, 0, 0.05 * (some(k, 6) - 0.5)), size: 2.0, bend: { dir: 0.5 * (some(k, 7) - 0.5), arch: 0.12 + 0.12 * some(k, 8), corner: [0, 0.3 * some(k, 9), 0, 0] } }; };
export class Manch {
  constructor(on, stuff) {
    const g = this.group = new THREE.Group(); g.visible = false; on.add(g); const P = new Pile({ wood: 0.7 }); this.cloth = [];
    for (const s of [-1, 1]) { const x = s * SIDE, [y, z] = onSlope(STAND, 0.5, -0.005), m = own(new THREE.MeshStandardMaterial({ color: s < 0 ? '#2f6f78' : '#7a2430', roughness: 0.92, envMapIntensity: 0.6 }), 'manch', 'diffuseColor.rgb *= 0.86 + 0.24 * cloud(vHere.xz * 14.0);'), b = new THREE.Mesh(beam(WIDTH, 0.022, LONG, 0.006), m); b.position.set(x, y, z); b.rotation.x = TILT; b.castShadow = b.receiveShadow = b.userData.castShadow = b.userData.receiveShadow = true; g.add(b); this.cloth.push(m);
      for (const u of [-0.012, 1.012]) { const [yy, zz] = onSlope(STAND, u, 0.004); P.add('wood', beam(WIDTH + 0.09, 0.050, 0.034, 0.008), at(x, yy, zz, TILT), '#8f5a32', { along: 'x' }); } for (const e of [-1, 1]) { const [yy, zz] = onSlope(STAND, 0.5, 0.004); P.add('wood', beam(0.034, 0.050, LONG + 0.05, 0.008), at(x + e * (WIDTH / 2 + 0.017), yy, zz, TILT), '#8f5a32', { along: 'z' }); P.add('wood', beam(0.05, STAND.top[0] - GROUND, 0.05, 0.008), at(x + e * (WIDTH / 2 - 0.02), (STAND.top[0] + GROUND) / 2 - 0.03, -STAND.top[1] - 0.05), '#7e4f2e', { along: 'y' }); } }
    P.add('wood', beam(1.12, 0.04, 0.30, 0.008), at(0, GROUND + BENCH.high - 0.02, BENCH.z), '#a8703f', { along: 'x' }); for (const e of [-1, 1]) P.add('wood', beam(0.05, BENCH.high - 0.04, 0.26, 0.008), at(e * 0.48, GROUND + BENCH.high / 2 - 0.02, BENCH.z), '#7e4f2e', { along: 'y' }); P.build(g, stuff); void V;
  }
  /** `lit`: how bright each stand is, 0 to 1. */
  show(on, lit = [0, 0]) { this.group.visible = on; if (!on) return; this.cloth.forEach((m, i) => { const k = smooth(lit[i]); m.emissive.setRGB(mix(0, i ? 0.34 : 0.42, k), mix(0, i ? 0.12 : 0.30, k), mix(0, 0.05, k)); }); }
  remove() { for (const m of this.cloth) m.dispose(); }
}
