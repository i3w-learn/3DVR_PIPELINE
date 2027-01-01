/**
 * The low bench with the tray in "Tens and ones" (baans.js): on the child's left the blue half for TENS, on the right the yellow half for ONES, felt that takes
 * the light softly, a wooden rim, and over the back of each half a board for its figure. The tray leans towards the child, so that sticks and the ends of a
 * bundle are seen. `on(u, v, w)` says where a place of the tray is: `u` metres to the right of the middle, `v` up the slope from the front edge, `w` over the felt.
 * Registers nothing.
 */
import { Dher, SKIN } from './baans-khaal.js';
import { clamp01, mix, quiet, smooth } from './baans-stuff.js';

export const TRAY = { front: [0.345, -0.74], lean: 0.505, deep: 0.53, half: 0.63 }, BLUE = '#2c5ea8', GOLD = '#80500f', INK = { tens: '#2358a6', ones: '#b86a08' };
const S = Math.sin(TRAY.lean), C = Math.cos(TRAY.lean);
/** A place on the tray, in metres of the veranda. */
export const on = (u, v, w = 0) => [u, TRAY.front[0] + v * S + w * C, TRAY.front[1] - v * C + w * S];
export const UP = [0, C, S], DOWN = [0, -S, C];
/** How a thing is turned that lies on the felt with its length down the slope, turned by `a` on the felt. */
export const lying = (a = 0, roll = 0) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), TRAY.lean).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll));
/** The two boards: their middle, how wide, how high. */
export const BOARD = { tens: [-0.51, 0.925, -1.262], ones: [0.51, 0.925, -1.262], wide: 0.285, high: 0.31 };

const FACE = '900 $px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif';
/** Figures 0 to 9 in one row, plain cream, and a word. Plain colours only (Safari). */
function signs(list, { S: big = 200, wide = 150, tall = 220, color = '#f7eeda', edge = null } = {}) { const c = document.createElement('canvas'); c.width = wide * list.length; c.height = tall; const g = c.getContext('2d'); g.font = FACE.replace('$', big); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; list.forEach((t, i) => { const x = (i + 0.5) * wide, y = tall / 2 + big * 0.36; if (edge) { g.strokeStyle = edge; g.lineWidth = big * 0.16; g.strokeText(t, x, y); } g.fillStyle = color; g.fillText(t, x, y); }); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m; }
/** A number of one or two figures that can be set, grown and coloured. */
export class Ank {
  constructor(parent, map, { order = 6, color = '#ffffff', depth = true, cell = 150 } = {}) { this.group = new THREE.Group(); parent.add(this.group); this.parts = [0, 1].map(() => { const g = new THREE.PlaneGeometry(cell > 150 ? 1.15 : 0.75, cell > 150 ? 1.25 : 1.1), m = quiet(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, depthTest: depth, fog: false, toneMapped: false }))); m.renderOrder = order; this.group.add(m); return { m, uv: g.getAttribute('uv') }; }); this.now = [-1, -1]; }
  /** `n`: 0 to 99, or null for nothing; `tall`: how high a figure is in metres. */
  set(n, tall, k = 1, pop = 1) { this.group.visible = n !== null && n !== undefined && k > 0.01; if (!this.group.visible) return; const two = n > 9; if (two) tall *= 0.86; const d = two ? [Math.floor(n / 10), n % 10] : [n, -1]; this.parts.forEach(({ m, uv }, i) => { m.visible = d[i] >= 0; if (!m.visible) return; if (this.now[i] !== d[i]) { this.now[i] = d[i]; const a = d[i] / 10, b = (d[i] + 1) / 10; uv.setX(0, a); uv.setX(1, b); uv.setX(2, a); uv.setX(3, b); uv.needsUpdate = true; } m.scale.setScalar((tall / 0.72) * pop); m.position.x = two ? (i ? 0.3 : -0.3) * (tall / 0.72) * pop : 0; m.material.opacity = k; }); }
  remove() { for (const { m } of this.parts) { m.geometry.dispose(); m.material.dispose(); } }
}
export class Thaal {
  constructor(root, stuff) {
    const d = new Dher(), felt = new Dher(), { half: H, deep: D } = TRAY, wood = '#c6beb8', dark = '#a89e96', m4 = new THREE.Matrix4(); this.dispose = []; const slope = () => { for (const q of [d, felt]) q.m.makeRotationX(TRAY.lean).setPosition(0, TRAY.front[0], TRAY.front[1]); }, bar = (c, s, col = wood, r = 0.007) => d.block(c, s, SKIN.wood, col, { r, size: 0.7 });
    /* the tray: felt, a rim that is low in front, a rail between the halves (z of the slope runs down to the child) */ slope(); const y = 0; for (const [a, b, c] of [[-H, -0.008, BLUE], [0.008, H, GOLD]]) { const q = [[a, y, 0], [b, y, 0], [b, y, -D], [a, y, -D]]; felt.flat(q, SKIN.felt, c, { size: 0.3, dark: [1.24, 1.24, 1.16, 1.16] }); }
    bar([0, -0.004, -D / 2], [0.017, 0.022, D]); bar([0, -0.012, 0.013], [H * 2 + 0.052, 0.034, 0.027]); bar([0, 0.004, -D - 0.013], [H * 2 + 0.052, 0.058, 0.026]); for (const s of [-1, 1]) bar([s * (H + 0.013), 0.002, -D / 2], [0.026, 0.05, D + 0.05]); d.block([0, -0.028, -D / 2], [H * 2, 0.03, D], SKIN.wood, dark, { r: 0.004 });
    /* the bench: legs and rails of bamboo, tied where they meet */ d.to(); const F = TRAY.front, back = [F[0] + D * S, F[1] - D * C], foot = (x, z, h) => d.cane([x, 0, z], [x * 0.985, h, z], 0.021, '#e6d6b8', { gap: 0.26 }); for (const s of [-1, 1]) { foot(s * 0.55, F[1] - 0.05, F[0] - 0.03); foot(s * 0.55, back[1] + 0.05, back[0] - 0.05); d.cane([s * 0.555, 0.16, F[1] + 0.02], [s * 0.555, 0.16, back[1] - 0.02], 0.016, '#d8c4a0'); } d.cane([-0.66, 0.2, F[1] - 0.052], [0.66, 0.2, F[1] - 0.052], 0.017, '#e2d0ae'); d.cane([-0.66, 0.24, back[1] + 0.052], [0.66, 0.24, back[1] + 0.052], 0.017, '#e2d0ae'); d.block([0, F[0] - 0.075, F[1] - 0.012], [H * 2 + 0.03, 0.1, 0.02], SKIN.wood, '#b6aea8', { r: 0.004 });
    /* the boards on their canes, behind the back rim */ for (const [k, c] of [['tens', BLUE], ['ones', GOLD]]) { const [x, h, z] = BOARD[k], w = BOARD.wide, t = BOARD.high, s = Math.sign(x), px = x + s * (w / 2 - 0.02); d.cane([px, 0.05, z - 0.014], [px, h + t / 2 + 0.05, z - 0.014], 0.0135, '#e2d0ae', { gap: 0.3 }); d.cane([x - s * w * 0.42, h - t / 2 + 0.0, z - 0.014], [px + s * 0.03, h - t / 2 + 0.0, z - 0.014], 0.0105, '#e2d0ae', { gap: 0.2 }); d.block([x, h, z], [w, t, 0.016], SKIN.felt, k === 'tens' ? '#2b5796' : '#9a5c0e', { r: 0.004, size: 0.4 }); const f = 0.017, e = 0.013; for (const q of [-1, 1]) { d.block([x, h + q * (t / 2 - 0.002), z + 0.005], [w + 0.022, f, 0.024], SKIN.wood, wood, { r: 0.005 }); d.block([x + q * (w / 2 - 0.002), h, z + 0.005], [e, t, 0.024], SKIN.wood, wood, { r: 0.005 }); } }
    void m4; this.mesh = d.mesh(stuff); root.add(this.mesh); this.dispose.push(this.mesh.geometry); /* nobody's shadow falls on what is counted: under each stick lies a soft dark of its own */ this.felt = quiet(felt.mesh(stuff, false, false)); root.add(this.felt); this.dispose.push(this.felt.geometry);
    this.map = signs([...'0123456789']); this.edged = signs([...'0123456789'], { color: '#f7eeda', edge: '#f7eeda', wide: 230, tall: 250 }); this.dispose.push(this.edged); this.names = signs(['TENS', 'ONES'], { S: 120, wide: 400, tall: 150 }); this.dispose.push(this.map, this.names); this.ank = {}; this.tags = {}; for (const [i, k] of ['tens', 'ones'].entries()) { const [x, h, z] = BOARD[k], a = this.ank[k] = new Ank(root, this.map); a.group.position.set(x, h - 0.036, z + 0.0105); const g = new THREE.PlaneGeometry(0.235, 0.235 * 150 / 400), uv = g.getAttribute('uv'); for (let q = 0; q < 4; q += 1) uv.setX(q, (uv.getX(q) + i) / 2); const m = quiet(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: this.names, transparent: true, depthWrite: false, fog: false, toneMapped: false }))); m.position.set(x, h + 0.108, z + 0.0105); m.renderOrder = 6; root.add(m); this.tags[k] = m; this.dispose.push(g, m.material); }
    this.run = new Ank(root, this.map, { color: '#4a2404' }); /* the small number that runs along the sticks */ const glow = this.glow = ['tens', 'ones'].map((k, i) => { const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = quiet(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: i ? '#ffe49a' : '#8fc2ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))); m.scale.set(H - 0.01, 1, D); m.position.set(...on(i ? H / 2 : -H / 2, D / 2, 0.0012)); m.rotation.x = TRAY.lean; root.add(m); this.dispose.push(g, m.material); return m; }); void glow;
  }
  /** `f`: { tens, ones: a number or null, pops: { tens, ones } seconds since it changed, lit: { tens, ones }, run: { n, u, k } }. */
  show(f) {
    const pop = (q) => (q === undefined || q > 0.5 ? 1 : 1 + 0.32 * Math.sin(Math.PI * clamp01(q / 0.42)) * (1 - 0.5 * clamp01(q / 0.42))); for (const k of ['tens', 'ones']) { this.ank[k].set(f[k], 0.172, 1, pop(f.pops?.[k])); const t = f.lit?.[k] ?? 0; this.tags[k].scale.setScalar(1 + 0.12 * t); }
    const r = f.run; this.run.set(r ? r.n : null, 0.052, r?.k ?? 0, pop(r?.t)); if (r) { this.run.group.position.set(...on(r.u, 0.034 + 0.02 * Math.sin(Math.PI * smooth((r.t ?? 1) / 0.2)), 0.004)); this.run.group.rotation.x = TRAY.lean - Math.PI / 2; } this.glow[0].material.opacity = 0.12 * (f.lit?.tens ?? 0); this.glow[1].material.opacity = 0.045 * (f.lit?.ones ?? 0); for (const g of this.glow) g.visible = g.material.opacity > 0.004;
  }
  remove() { for (const a of [...Object.values(this.ank), this.run]) a.remove(); for (const d of this.dispose) d.dispose(); }
}
