/**
 * What stands on the worktop: the basket of woven cane with its checked cloth, a
 * brass pot, and a clay jar whose lid can hop.
 *
 * The basket is really woven: flat splints that go round, over one stake and
 * under the next, a twisted rim, and a bed of folded cloth inside.
 */
import { finished, prints, turned } from './finish-kit.js';
import { net } from './jadu-face.js';
import { place } from './terrain.js';
import { clamp01, mix, smooth, some, TAU } from './sawan-stuff.js';
import { TOP } from './chauka-place.js';
import { brassStuff } from './chauka-gloss.js';

prints({
  chaukaCheck: (u, v) => { const bar = (x) => smooth((0.25 - Math.abs(((x * 2) % 1) - 0.5)) / 0.02), a = bar(u), b = bar(v), weave = 0.93 + 0.07 * Math.sin(u * 402) * Math.sin(v * 402), k = (a + b) / 2, edge = 0.06; return [mix(0.97, 0.76, k) * weave, mix(0.93, 0.17, k) * weave, mix(0.84, 0.15, k) * weave, 1 - edge * 0]; },
});
/** Where the basket is, its half width and half depth at the rim, how high the rim is, and how high the bed inside. */
export const BASKET = { x: -0.5, z: -2.12, w: 0.8, d: 0.47, high: 0.34, bed: 0.15 };
export const POT = { x: 1.18, z: -2.84 }, JAR = { x: 1.88, z: -2.74, lid: 0.485 };

/** The basket's side at angle `f` (0 is the front) and height `k` (0 the foot, 1 the rim), `off` outwards. */
const side = (f, k, off = 0) => { const swell = 0.76 + 0.24 * Math.sin(Math.min(1, k * 1.02) * Math.PI * 0.5) ** 0.85, e = 2.35, c = Math.cos(f), s = Math.sin(f), r = (Math.abs(s / (BASKET.w * swell + off)) ** e + Math.abs(c / (BASKET.d * swell + off)) ** e) ** (-1 / e); return [s * r, k * BASKET.high, c * r]; };
/** The cloth over the rim: where its lower edge hangs, by angle. */
const hang = (f) => 0.6 - 0.27 * Math.exp(-(((f - 0.62) / 0.33) ** 2)) + 0.05 * Math.sin(f * 7);

function basket() {
  const parts = [], stakes = 38, rows = 11, tones = ['#c9985a', '#b98548', '#d3a769', '#bf8d52', '#a87439'];
  // Its back is never seen: the weave goes round its front. Behind it a dark lining, so that one does not look through to the table.
  parts.push({ geometry: net(3, 30, (i, j) => side(mix(-1.72, 1.72, j / 30), 0.03 + (i / 3) * 0.72, -0.009), { spread: [2.6, 0.3] }), color: '#4a2f1a', kind: 'cloth', shade: [0.7, 1] });
  const half = 24; for (let i = -12; i <= 12; i += 1) { const f = (i / stakes) * TAU, w = 0.0105; parts.push({ geometry: net(6, 2, (r, c) => { const k = r / 6, u = c - 1, p = side(f + (u * w) / 0.62, k * 0.98 + 0.005, 0.004 * Math.cos(k * rows * Math.PI + Math.abs(i % 2) * Math.PI) + (u ? -0.0015 : 0.0015)); return p; }, { spread: [0.02, 0.34] }), color: tones[((i + 40) * 3) % 5], kind: 'wood', shade: [0.62, 0.95] }); }
  for (let j = 0; j < rows; j += 1) { const k0 = (j + 0.5) / rows * 0.95 + 0.01, cols = stakes * 2; parts.push({ geometry: net(2, half * 2, (r, q) => { const c = q - half, f = (c / cols) * TAU, u = r - 1, over = Math.cos((c / 2) * Math.PI + (j % 2) * Math.PI); return side(f, k0 - (u * 0.44) / rows, 0.0068 * over + 0.0035 * (1 - u * u) + 0.0025 * some(j, 4)); }, { spread: [2.6, 0.03] }), color: tones[(j * 2 + 1) % 5], kind: 'wood', shade: [mix(0.72, 0.9, j / rows), mix(0.86, 1.08, j / rows)], cross: true }); }
  // The rim: two thick strands twisted round each other; a smaller one at the foot.
  const rope = (k, r, twist, off, color, n, m) => { for (const s of [0, Math.PI]) parts.push({ geometry: net(n, m, (i, j) => { const f = (i / n) * TAU, a = f * twist + s, b = (j / m) * TAU, p = side(f, k, off + Math.cos(a) * r * 0.62), q = r * 0.86; const o = Math.hypot(p[0], p[2]); return [p[0] + (p[0] / o) * Math.cos(b) * q, p[1] + Math.sin(a) * r * 0.62 + Math.sin(b) * q, p[2] + (p[2] / o) * Math.cos(b) * q]; }, { spread: [0.1, 4] }), color: s ? color : tones[2], kind: 'wood', shade: [0.86, 1.08] }); }; rope(1.0, 0.019, 27, 0.004, tones[1], 126, 4); rope(0.03, 0.011, 21, 0.006, tones[4], 74, 3);
  return parts;
}
/** The bed inside, soft and hollowed; and one end of the cloth that hangs out over the rim. */
function bedding() {
  const check = (geometry, shade = [0.86, 1.03], w = 0.17) => ({ geometry, color: '#fff', kind: 'cloth', shade, print: { of: 'chaukaCheck', w, h: w } }), { high, bed } = BASKET;
  const inside = net(9, 42, (i, j) => { const k = i / 9, f = (j / 42) * TAU, [x, , z] = side(f, 0.93, -0.018), r = Math.min(1, k * 1.12), up = k > 0.89 ? (k - 0.89) / 0.11 : 0, y = bed + 0.05 * r ** 4 + up * (high - bed - 0.062) + 0.014 * Math.sin(x * r * 14 + 1) * Math.cos(z * r * 11) + 0.008 * Math.sin(f * 11 + r * 6) * r; return [x * r, y, z * r]; }, { ring: true, spread: [2.2, 0.9] });
  const over = net(16, 40, (i, j) => { const u = j / 40, f = mix(-0.12, 1.3, u), t = i / 16, low = hang(f), way = t * (0.34 + (1 - low) * 1.0); let k, off; if (way < 0.17) { k = 0.8 + way * 1.2; off = -0.028; } else if (way < 0.34) { const a = ((way - 0.17) / 0.17) * Math.PI; k = 1.005 + 0.105 * Math.sin(a); off = -0.03 * Math.cos(a) + 0.006; } else { k = 1.0 - (way - 0.34); off = 0.032; } const fall = clamp01((way - 0.3) / 0.35), fold = 0.012 * Math.sin(f * 17 + 0.8 * Math.sin(t * 4)) * fall + 0.006 * Math.sin(f * 31 + 2) * fall; return side(f + 0.03 * fall * Math.sin(f * 9), k, off + fold + 0.006 * fall); }, { spread: [1.0, 0.42] });
  return { inside: check(inside, [0.6, 0.98]), over: check(over, [0.88, 1.04]) };
}
/** Seen by the sun alone: it closes the basket, so that no light comes through its floor. */
const core = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.8, BASKET.bed, 18).scale(BASKET.w * 0.88, 1, BASKET.d * 0.88).translate(0, BASKET.bed / 2, 0), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.userData = { castShadow: true, receiveShadow: false }; return m; };
/** The wall of the basket, for the sun alone: the weave itself would be drawn a second time for its shadow. */
const wall = () => { const m = new THREE.Mesh(net(3, 28, (i, j) => side((j / 28) * TAU, i / 3, 0.004), { ring: true }), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); m.userData = { castShadow: true, receiveShadow: false }; return m; };
const potLine = [[0.0005, 0.415], [0.112, 0.418], [0.17, 0.428], [0.176, 0.418], [0.165, 0.405], [0.118, 0.382], [0.107, 0.36], [0.118, 0.335], [0.19, 0.285], [0.236, 0.2], [0.222, 0.105], [0.15, 0.028], [0.105, 0.012], [0.108, 0.0], [0.0005, 0.0]];

export class Things {
  constructor(set, warm) {
    const g = this.basket = new THREE.Group(); g.position.set(BASKET.x, TOP, BASKET.z); set.add(g); const { inside, over } = bedding(); this.cloth = finished([over], { casts: false }); g.add(finished(basket(), { casts: false }), finished([inside], { casts: false }), this.cloth); this.lay = this.cloth.geometry.getAttribute('position').array.slice(); this.lifted = 0; g.add(core(), wall());
    // The brass pot: it mirrors the window.
    const line = turned(potLine, { across: 30, rows: 21, folds: 1 }), n = line.getAttribute('position').count; line.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); const p = line.getAttribute('position'), col = line.getAttribute('color'); for (let i = 0; i < n; i += 1) { const r = Math.hypot(p.getX(i), p.getZ(i)), y = p.getY(i), dark = y > 0.4 && r < 0.12 ? 0.12 : mix(0.55, 1, smooth(y / 0.12)) * mix(1, 0.62, Math.exp(-(((y - 0.36) / 0.02) ** 2))); col.setXYZ(i, dark, dark, dark); } this.pot = new THREE.Mesh(line, brassStuff()); this.pot.position.set(POT.x, TOP, POT.z); this.pot.userData = { castShadow: true, receiveShadow: false }; set.add(this.pot);
    // Its lid, a little dome with a knob: it hops when it is touched, and plays the drum in the dance.
    const cap = turned([[0.0005, 0.1], [0.017, 0.096], [0.023, 0.082], [0.013, 0.068], [0.02, 0.058], [0.07, 0.046], [0.128, 0.02], [0.152, 0.006], [0.19, 0.004], [0.192, -0.002], [0.0005, -0.004]], { across: 28, rows: 11, folds: 1 }), white = cap.getAttribute('position').count; cap.setAttribute('color', new THREE.BufferAttribute(new Float32Array(white * 3).fill(1), 3)); this.cover = new THREE.Mesh(cap, this.pot.material); this.cover.userData = { castShadow: true, receiveShadow: false }; this.cover.position.set(0, 0.43, 0); this.pot.add(this.cover);
    // The clay jar and its lid.
    const jar = this.jar = finished([{ geometry: turned([[0.115, 0.47], [0.125, 0.482], [0.137, 0.475], [0.13, 0.455], [0.122, 0.43], [0.15, 0.39], [0.215, 0.31], [0.232, 0.22], [0.21, 0.11], [0.15, 0.02], [0.13, 0.0], [0.0005, 0.0]], { across: 30, rows: 19, folds: 7 }), color: '#b4623a', kind: 'clay', shade: [0.72, 1.04] }, { geometry: turned([[0.236, 0.262], [0.2385, 0.25], [0.2365, 0.238]], { across: 30, rows: 2 }), color: '#e8dcc4', kind: 'clay' }, { geometry: turned([[0.0005, 0.44], [0.118, 0.46]], { across: 24, rows: 2 }), color: '#1c0d08' }]); jar.position.set(JAR.x, TOP, JAR.z); set.add(jar);
    this.lid = finished([{ geometry: turned([[0.0005, 0.076], [0.018, 0.074], [0.024, 0.06], [0.015, 0.046], [0.03, 0.036], [0.1, 0.022], [0.146, 0.006], [0.149, -0.003], [0.14, -0.007], [0.0005, -0.004]], { across: 26, rows: 12 }), color: '#bd6c43', kind: 'clay', shade: [0.8, 1.06] }]); this.lid.position.set(JAR.x, TOP + JAR.lid, JAR.z); set.add(this.lid); this.clay = warm(); jar.material = this.lid.material = this.clay;
  }
  /** `jar`: how far it glows, `pot` the same. */
  glow(jar, pot) { this.clay.emissiveIntensity = 0.28 * jar; this.pot.material.userData.glow.value = pot; }
  /** The hanging end of the cloth, taken up by its corner: `k` 0 to 1. Where the corner is then: `corner`. */
  lift(k) {
    if (Math.abs(k - this.lifted) < 0.002) return; this.lifted = k; const p = this.cloth.geometry.getAttribute('position'), a = this.lay, f = 0.62, [cx, , cz] = side(f, 1, 0.03), nx = Math.sin(f) * 0.8, nz = Math.cos(f), high = BASKET.high; for (let i = 0; i < p.count; i += 1) { const x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2], down = Math.max(0, high - 0.005 - y), out = (x - cx) * nx + (z - cz) * nz; if (down <= 0 || out < -0.06) { p.setXYZ(i, x, y, z); continue; } const near = Math.exp(-(((x - cx) / 0.42) ** 2)), q = k * near * 2.1 * smooth(down / 0.1), c = Math.cos(q), s = Math.sin(q); p.setXYZ(i, x + nx * down * s, high - 0.005 - down * c, z + nz * down * s); } p.needsUpdate = true; this.cloth.geometry.computeVertexNormals();
  }
  corner(k) { const [x, y, z] = side(0.62, 1 - 0.66, 0.05), down = BASKET.high - y, q = k * 2.1; return [BASKET.x + x + 0.46 * down * Math.sin(q), TOP + BASKET.high - down * Math.cos(q), BASKET.z + z + 0.81 * down * Math.sin(q)]; }
  /** `shake`: how the basket trembles [x, turn, how high its foot is lifted]; `lid`: how high it hops and how it tips; `cover`: the same of the brass lid. */
  show({ shake = [0, 0], lid = [0, 0, 0], pot = [0, 0], cover = [0, 0], lift = 0 } = {}) { this.cover.position.y = 0.43 + cover[0]; this.cover.rotation.set(0.6 * cover[1], 0, cover[1]); this.lift(lift); this.basket.position.x = BASKET.x + shake[0]; this.basket.position.y = TOP + (shake[2] ?? 0); this.basket.rotation.z = shake[1]; this.basket.rotation.y = shake[1] * 0.6; this.lid.position.set(JAR.x + lid[2], TOP + JAR.lid + lid[0], JAR.z); this.lid.rotation.set(0, 0, lid[1]); this.pot.rotation.set(0, pot[1], pot[0]); }
  dispose() { this.pot.material.dispose(); this.clay.dispose(); }
}
