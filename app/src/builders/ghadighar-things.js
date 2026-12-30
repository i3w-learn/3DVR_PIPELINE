/**
 * The small things of Hickory Dickory Dock: the brass bowl of golden laddoos on the crown of the clock, and the one that rolls out of
 * it at the stroke of one; its crumbs; grandmother's steel plate and the stool she puts it on; the cane stool the cat sleeps on;
 * the rings of light that run out from the bell, and the dust that jumps.
 *
 * Where the laddoo is, is a sum of the film's clock (`Laddoo.at`): in the bowl, rolling along the crown, in the mouse's hands, falling
 * and bouncing after it, on the rug, and in its hands again, smaller and smaller.
 */
import { as, finished as made, glowStar, picture, softBox, softDot, sprites, turned } from './finish-kit.js';
import { place } from './terrain.js';
import { brassed } from './ghadighar-wood.js';

const TAU = Math.PI * 2, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
const GOLD = '#e9a02c';

/** A laddoo: a ball of small golden grains, no two alike. */
function ball(r, seed = 0, w = 10, h = 7) { const g = new THREE.SphereGeometry(r, w, h), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + 0.035 * Math.sin(x * 9 + seed) * Math.sin(y * 11 + seed * 2) + 0.03 * Math.sin(z * 13 + seed * 3); p.setXYZ(i, x * r * k, y * r * k, z * r * k); } g.computeVertexNormals(); return g; }
const laddoo = (r, x, y, z, seed) => ({ geometry: ball(r, seed), matrix: place(x, y, z, { ry: seed }), color: seed % 2 ? GOLD : '#dd8f22', shade: [0.62, 1.12] });

export const LADDOO = 0.037;
/** The bowl, full: its foot at the origin. */
export function bowl() {
  const g = new THREE.Group(), R = LADDOO; g.add(brassed(made(as('brass', { geometry: turned([[0.104, 0.062], [0.107, 0.06], [0.1, 0.05], [0.084, 0.026], [0.05, 0.01], [0.04, 0.006], [0.046, 0.0], [0.001, 0.0]], { across: 26, rows: 14 }), color: '#c9963e' }, { geometry: turned([[0.001, 0.03], [0.07, 0.034], [0.104, 0.062]], { across: 26, rows: 5 }), color: '#8e6326' }), { casts: false })));
  const at = []; for (let i = 0; i < 5; i += 1) { const a = (i / 5) * TAU + 0.3; at.push(laddoo(R, Math.cos(a) * 0.062, 0.066, Math.sin(a) * 0.062, i)); } at.push(laddoo(R, 0.034, 0.112, -0.022, 6), laddoo(R, -0.034, 0.112, -0.02, 7)); g.add(made(as('sugar', at), { casts: false })); return g;
}
export const single = () => made(as('sugar', { geometry: ball(LADDOO, 2, 16, 11), color: GOLD, shade: [0.62, 1.12] }), { casts: true });

/** A steel plate with warm rotis and three laddoos; its middle at the origin. */
export function lunch() { return made([...as('steel', { geometry: turned([[0.128, 0.016], [0.131, 0.015], [0.126, 0.004], [0.112, 0.0], [0.001, 0.0]], { across: 34, rows: 8 }), color: '#cfd3d8' }, { geometry: turned([[0.001, 0.003], [0.112, 0.003], [0.128, 0.016]], { across: 34, rows: 4 }), color: '#b9bec6' }), ...as('sugar', ...[0, 1, 2].map((i) => ({ geometry: new THREE.CylinderGeometry(0.062, 0.064, 0.006, 22), matrix: place(-0.034 + 0.006 * i, 0.007 + i * 0.006, -0.012 + 0.004 * i, { ry: i }), color: ['#d9ae72', '#e3bd84', '#e9c891'][i], shade: [0.8, 1.05] })), laddoo(0.024, 0.06, 0.026, 0.042, 1), laddoo(0.024, 0.074, 0.026, -0.012, 2), laddoo(0.024, 0.034, 0.026, 0.074, 3))], { casts: false }); }

/** A small turned stool, `h` high; and the round seat of cane with a cushion. */
export function stool(h, r) { return made(as('wood', { geometry: turned([[0.001, h], [r - 0.01, h], [r, h - 0.008], [r, h - 0.022], [r - 0.03, h - 0.03], [0.03, h - 0.045], [0.022, h * 0.6], [0.034, h * 0.5], [0.02, h * 0.4], [0.026, 0.1], [0.1, 0.035], [0.11, 0.012], [0.105, 0]], { across: 22, rows: 26 }), color: '#6d3f24', shade: [0.6, 1.1] })); }
export function mooda(h = 0.36, r = 0.27) {
  const cane = []; for (let i = 0; i < 17; i += 1) for (const s of [-1, 1]) { const a = (i / 17) * TAU, b = a + s * 0.62, p = (k) => { const t = mix(a, b, k), q = r * (0.98 - 0.26 * Math.sin(Math.PI * k)); return new THREE.Vector3(Math.cos(t) * q, 0.02 + k * (h - 0.045), Math.sin(t) * q); }; cane.push({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p(0), p(0.33), p(0.66), p(1)]), 4, 0.0085, 3), color: s > 0 ? '#c99b5a' : '#b98646', shade: [0.6, 1.1] }); }
  for (const [y, q] of [[0.018, 1.0], [h * 0.5, 0.75], [h - 0.03, 1.0]]) cane.push({ geometry: new THREE.TorusGeometry(r * q, 0.015, 5, 24).rotateX(Math.PI / 2), matrix: place(0, y, 0), color: '#8a4a2b', shade: [0.7, 1.1] });
  return made([...as('clay', cane), ...as('cloth', { geometry: turned([[0.001, h + 0.028], [r * 0.6, h + 0.03], [r * 0.93, h + 0.016], [r * 1.0, h - 0.006], [r * 0.92, h - 0.03], [0.001, h - 0.03]], { across: 32, rows: 12 }), color: '#2f5d62', shade: [0.75, 1.08] }, ...[0.55, 0.8].map((q) => ({ geometry: new THREE.TorusGeometry(r * q, 0.0045, 4, 40).rotateX(Math.PI / 2), matrix: place(0, h + (q > 0.6 ? 0.024 : 0.029), 0), color: '#e2b04e' })))]);
}

/* ---------------------------------------------------------- the laddoo's way -- */

/** `list`: [from when, a place [x, y, z] or a function of the clock, how high it hops on the way, how long the way takes, how large]. */
export class Laddoo {
  constructor(set, list) { this.list = list; this.mesh = single(); set.add(this.mesh); this.crumbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#e0962a', roughness: 0.8 }), 16); this.crumbs.frustumCulled = false; this.crumbs.userData = { castShadow: false, receiveShadow: false }; set.add(this.crumbs); }
  spot(p, clock) { return typeof p === 'function' ? p(clock) : p; }
  /** `from`: where the mouse eats (a place) while `eats` > 0. */
  show(clock, eats, from, floor) {
    const l = this.list; let i = 0; while (i + 1 < l.length && clock >= l[i + 1][0]) i += 1; const [at, to, high = 0, over = 0.5, size = 1] = l[i], b = this.spot(to, clock), m = this.mesh; let x = b, s = size, r = 0;
    if (i && clock < at + over) { const a = this.spot(l[i - 1][1], clock), k = (clock - at) / over, e = high === 'fall' ? k : smooth(k); s = mix(l[i - 1][4] ?? 1, size, e); x = a.map((v, n) => mix(v, b[n], e)); if (high === 'fall') { const drop = 0.72; x[1] = k < drop ? mix(a[1], b[1], (k / drop) ** 2) : b[1] + (k < 0.88 ? 0.16 * Math.sin(((k - drop) / 0.16) * Math.PI) : 0.05 * Math.sin(((k - 0.88) / 0.12) * Math.PI)); } else x[1] += high * 4 * k * (1 - k); }
    r = -(x[0] * 1.3) / LADDOO; m.visible = s > 0.02; m.position.set(...x); m.rotation.set((x[2] / LADDOO) * 0.6, 0.4, r); m.scale.setScalar(Math.max(0.001, s));
    const M = this.M ??= new THREE.Matrix4(); for (let n = 0; n < 16; n += 1) { const long = 0.75 + 0.4 * some(n, 1), k = ((clock + n * 0.23) % (long + 0.3)) / long, on = eats > 0 && k < 1 && some(n, 3) < eats; const v = [from[0] + (some(n, 4) - 0.5) * 0.09 * (0.5 + k), Math.max(floor + 0.004, from[1] - 0.62 * k * k * long), from[2] + 0.03 + 0.05 * some(n, 5) * k]; M.makeScale(...[0, 0, 0].map(() => (on ? 0.0035 + 0.003 * some(n, 6) : 0.00001))); M.setPosition(...v); this.crumbs.setMatrixAt(n, M); } this.crumbs.instanceMatrix.needsUpdate = true; this.crumbs.visible = eats > 0;
  }
  remove() { this.crumbs.geometry.dispose(); this.crumbs.material.dispose(); }
}

/* ------------------------------------------------------------ the stroke -- */

/** What the bell does to the air: rings of light, and dust. And the gold dust of the last touch. */
export class Stroke {
  constructor(set) { const ring = picture(256, (x, y) => { const r = Math.hypot(x, y), d = Math.abs(r - 0.86); return [1, 1, 1, Math.max(0, 1 - d / 0.1) ** 2 * 0.9 + (r < 0.86 ? 0.1 * (r / 0.86) ** 3 : 0)]; }); this.rings = sprites(5, ring, { order: 6, glow: 0.8 }); this.dust = sprites(150, glowStar(), { order: 6, glow: 0.6 }); set.add(this.rings.mesh, this.dust.mesh); }
  /** `struck`: seconds since the bell; `at` the bell; `gold`: seconds since the clock was touched, `bob` where the pendulum's bob is, `won`: how many stars are awake, `stars` where they are. */
  show(clock, struck, at, gold = -1, bob = null, awake = []) {
    const r = this.rings, u = this.dust; r.begin(); u.begin();
    for (let i = 0; i < 4; i += 1) { const k = (struck - i * 0.2) / 1.35; if (k > 0 && k < 1) { const s = 0.24 + 2.5 * (1 - (1 - k) ** 1.7); r.add(at[0], at[1], at[2] + 0.08, s, s, '#ffcb5c', (1 - k) ** 1.3 * (0.95 - 0.16 * i)); } } r.end();
    if (struck > 0 && struck < 1.8) for (let i = 0; i < 46; i += 1) { const life = 0.8 + 0.9 * some(i, 1), k = struck / life; if (k > 1) continue; const x = at[0] + (some(i, 2) - 0.5) * 0.86, up = 0.42 * some(i, 3) * (1 - (1 - k) ** 2) - 0.16 * k * k, s = 0.016 + 0.02 * some(i, 4); u.add(x + 0.12 * (some(i, 5) - 0.5) * k, at[1] - 0.2 + up, at[2] + 0.22 + 0.12 * some(i, 6) * k, s, s, '#ffe2a0', (1 - k) * 0.9, i); }
    if (gold > 0 && gold < 5 && bob) for (let i = 0; i < 90; i += 1) { const born = i * 0.032, k = (gold - born) / (1.3 + 0.8 * some(i, 1)); if (k <= 0 || k >= 1) continue; const s = (0.02 + 0.03 * some(i, 2)) * (1 - 0.4 * k), p = bob(clock - (gold - born)); u.add(p[0] + (some(i, 3) - 0.5) * 0.7 * k, p[1] + (some(i, 4) - 0.35) * 0.8 * k, p[2] + 0.06 + 0.35 * k * some(i, 5), s, s, i % 3 ? '#ffc648' : '#fff0c0', (1 - k) ** 0.8 * (0.7 + 0.3 * Math.sin(clock * 16 + i)), clock + i); }
    awake.forEach(([x, y, z, k], i) => { if (k <= 0) return; const s = (0.13 + 0.03 * Math.sin(clock * 2.6 + i * 1.3)) * k; u.add(x, y, z + 0.03, s, s, '#ffd25e', 0.55 * k, 0.4 * Math.sin(clock * 0.7 + i)); }); u.end();
  }
  remove() { this.rings.dispose(); this.dust.dispose(); }
}
export { softBox, softDot };
