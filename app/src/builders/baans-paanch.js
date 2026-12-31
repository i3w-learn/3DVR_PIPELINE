/**
 * Two things of "Tens and ones" (baans.js) that are made of small sticks: the two baskets beside the tray from which the child builds numbers (left: bundles, right: loose sticks),
 * and the five little trays of the last step, one for each number: bundles on blue, sticks on ochre, the figure over each half. (paanch: five.) Registers nothing.
 */
import { Dher, SKIN } from './baans-khaal.js';
import { TEN } from './baans-teeli.js';
import { Ank, BLUE, GOLD, on } from './baans-thaal.js';
import { clamp01, mix, quiet, shady, smooth, some } from './baans-stuff.js';

/** Where the baskets stand (their floor), and how a thing leans in them: away from the child and outwards. */
export const TOKRI = { tens: [-0.90, 0.27, -0.95], ones: [0.90, 0.27, -0.95] }, LEAN = { tens: [-0.28, 0.55, -0.79], ones: [0.28, 0.55, -0.79] };
const SPLIT = '#e9cf93', RED = '#c3221c';
export class Tokri {
  constructor(root, stuff) {
    this.dispose = []; this.all = {}; for (const k of ['tens', 'ones']) {
      const [x, y, z] = TOKRI[k], s = Math.sign(x), g = new THREE.Group(), d = new Dher(), w = new Dher(); g.position.set(x, y, z); root.add(g);
      /* a low stand of wood that stays, a basket that may shake */ w.block([x, y - 0.012, z], [0.23, 0.022, 0.22], SKIN.wood, '#b9a08a', { r: 0.005 }); for (const a of [-1, 1]) w.block([x + a * 0.085, (y - 0.02) / 2, z], [0.022, y - 0.02, 0.2], SKIN.wood, '#a08872', { r: 0.004 });
      d.basket(0.100, 0.095, '#e8d6b4', { sides: 14, flare: 1.16 }); const way = new THREE.Vector3(...LEAN[k]).normalize(), L = 0.35, stick = (px, py, pz, r, tilt = 0) => { const v = way.clone(); v.x += tilt; v.normalize(); d.rod([[px, py, pz], [px + v.x * L, py + v.y * L, pz + v.z * L]], r, SKIN.bamboo, some(px * 90, py * 70) > 0.5 ? SPLIT : '#dfc07c', { sides: 5 }); };
      const X = new THREE.Vector3(0, 1, 0).cross(way).normalize(), Y = way.clone().cross(X); if (k === 'tens') for (const [a, b] of [[-0.045, 0], [0.045, 0.004], [0, 0.058]]) { const o = X.clone().multiplyScalar(a).addScaledVector(Y, b).add(new THREE.Vector3(-way.x * 0.1, 0.028, 0.055)); for (const t of TEN) { const p = o.clone().addScaledVector(X, t.x * 0.8).addScaledVector(Y, t.y * 0.8); stick(p.x, p.y, p.z, 0.0085); } const m = o.clone().addScaledVector(way, 0.24).addScaledVector(Y, 0.028); d.rod(Array.from({ length: 12 }, (_, i) => { const q = (i / 12) * Math.PI * 2; return m.clone().addScaledVector(X, Math.cos(q) * 0.036).addScaledVector(Y, Math.sin(q) * 0.036).toArray(); }), 0.004, SKIN.felt, RED, { sides: 4, closed: true }); }
      else for (let i = 0; i < 12; i += 1) { const o = X.clone().multiplyScalar((i % 6 - 2.5) * 0.027).addScaledVector(Y, Math.floor(i / 6) * 0.026).add(new THREE.Vector3(-way.x * 0.1, 0.032, 0.05)); stick(o.x, o.y, o.z, 0.0095, (some(i, 3) - 0.5) * 0.12); }
      const mesh = shady(d.mesh(stuff), false), stand = shady(w.mesh(stuff), false); g.add(mesh); root.add(stand); void s; this.dispose.push(mesh.geometry, stand.geometry); this.all[k] = g;
    }
  }
  /** Between the games they stand on the floor behind the stands; `up`: they hop up beside the tray. `shake[k]`: a small tilt; `lift[k]`: how much it hops. */
  show(shake, lift, up = 0) { for (const k of ['tens', 'ones']) { const g = this.all[k], [x, y, z] = TOKRI[k]; g.position.set(x, mix(0.01, y, up) + 0.10 * Math.sin(Math.PI * up) + 0.03 * (lift[k] ?? 0), mix(z - 0.27, z, up)); g.rotation.z = shake[k] ?? 0; } }
  remove() { for (const d of this.dispose) d.dispose(); }
}

const W = 0.234, H = 0.335, K = 0.31, LONG = 0.44 * K;
export class Paanch {
  constructor(root, stuff, map, list) {
    this.list = list; this.dispose = []; this.all = list.map((n, i) => {
      const g = new THREE.Group(), d = new Dher(), tens = Math.floor(n / 10), ones = n % 10, t = 0.012; for (const [a, b, c] of [[-W / 2, -0.003, BLUE], [0.003, W / 2, GOLD]]) d.flat([[a, -H / 2, 0], [b, -H / 2, 0], [b, H / 2, 0], [a, H / 2, 0]], SKIN.felt, c, { size: 0.3, dark: [1.1, 1.1, 1.2, 1.2] });
      d.block([0, 0, -0.006], [W, H, 0.01], SKIN.wood, '#a89e96', { r: 0.002 }); for (const s of [-1, 1]) { d.block([s * W / 2, 0, 0.004], [t, H + t, 0.022], SKIN.wood, '#c6beb8', { r: 0.004 }); d.block([0, s * H / 2, 0.004], [W + t, t, 0.022], SKIN.wood, '#c6beb8', { r: 0.004 }); } d.block([0, 0, 0.003], [0.007, H, 0.012], SKIN.wood, '#c6beb8', { r: 0.002 });
      const rod = (x, y, z, r) => { d.rod([[x, y - LONG / 2, z], [x, y + LONG / 2, z]], r, SKIN.bamboo, some(x * 300, z * 500 + i) > 0.5 ? '#f3dda6' : '#e6c987', { sides: 4 }); }, low = -0.080; for (let e = 0; e < tens; e += 1) { const x = -0.0195 - 0.0262 * e; for (const s of TEN) rod(x + s.x * 0.285, low + s.z, 0.003 + s.y * K * 0.9, 0.0036); d.rod([[-1, 0.2], [-0.85, 1], [0.85, 1], [1, 0.2]].map(([a, b]) => [x + a * 0.0125, low - 0.008, 0.002 + b * 0.0235]), 0.0017, SKIN.felt, RED, { sides: 4 }); } for (let e = 0; e < ones; e += 1) rod(0.0135 + 0.0150 * e, low, 0.0055, 0.0045);
      const mesh = shady(d.mesh(stuff), false); g.add(mesh); this.dispose.push(mesh.geometry); const figs = [tens, ones].map((v, k) => { const a = new Ank(g, map, { order: 6 }); a.set(v, 0.122); a.group.position.set((k ? 1 : -1) * 0.049, 0.088, 0.0125); return a; }); g.visible = false; root.add(g); return { g, figs, i };
    });
  }
  /** `k(i)`: how far number `i` has come up. They stand on the felt in one row and lean back a little. */
  show(k) { for (const { g, i } of this.all) { const q = k(i); g.visible = q > 0.01; if (!g.visible) continue; const [x, y, z] = on((i - 2) * 0.258, 0.10, 0.0), s = clamp01(q), pop = s >= 1 ? 1 : 1 + 2.0 * (s - 1) ** 3 + 1.0 * (s - 1) ** 2; g.position.set(x, y + H / 2 + 0.014 - 0.05 * (1 - smooth(s)), z - 0.03); g.position.y += g.userData.hop ?? 0; g.rotation.x = -0.2; g.scale.setScalar(Math.max(0.01, pop)); } }
  where(i) { return this.all[i].g; }
  remove() { for (const { figs } of this.all) for (const f of figs) f.remove(); for (const d of this.dispose) d.dispose(); }
}
void quiet;
