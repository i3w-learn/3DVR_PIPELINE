/**
 * The three boats of "Top, middle, bottom; before, after, between" (baramda.js): small painted wooden boats with one square sail each, alike in everything but
 * their colour and their number: 4, 5, 6. The number stands large on the sail and once more on the bow. Built out of numbers; the figures are the
 * outlines of the letters all lessons use (letter3d.js), filled flat. Registers nothing.
 */
import { loadOutlines } from './letter3d.js';
import { Dher, mesh, stuff } from './baramda-dher.js';
import { TAU, clamp01, joined, mix, quiet, shape, smooth, solid } from './baramda-stuff.js';
import { WATER, mirrored } from './baramda-paani.js';

/** Where they lie: the middle one, how far apart, each turned so that the child sees all three hulls at the same angle (`TURN`; the eye is about `EYE` from the middle one). */
export const ROW = { x: -4.86, z: -2.55, gap: 1.72 }, NUMBERS = [4, 5, 6];
const EYE = [0.25, 2.60], AWAY = [0, 1, 2].map((i) => Math.atan2(EYE[0] - (i - 1) * ROW.gap, EYE[1])), TURN = AWAY.map((a) => a - 1.24);
const PAINT = [['#c93a26', '#8f2418'], ['#e79a1c', '#b56a12'], ['#7b3f8f', '#532863']], CREAM = '#f3e2c0';
const LONG = 0.72, BEAM = 0.27, beam = (s) => BEAM * (1 - Math.abs(s) ** 2.5) ** 0.78, sheer = (s) => 0.235 + (s > 0 ? 0.25 : 0.15) * Math.abs(s) ** 2.6, keel = (s) => -0.10 + 0.24 * Math.abs(s) ** 3.6;
/** A place on the side of the boat: `s` from stern to bow, `v` from keel to rim, `side` 1 or -1; `out`: that much outside it. */
const hull = (s, v, side, out = 0) => { const b = beam(s) + out, q = v ** 0.62; return [side * (b * (0.10 + 0.90 * Math.sin(q * Math.PI / 2)) * (1 - 0.10 * (1 - v))), mix(keel(s), sheer(s), v ** 1.25) - out * (1 - v), s * LONG]; };

/** A figure, flat on cloth or wood: `ground` null leaves the ground open. */
function figure(font, text, { W = 512, H = 512, cap = 0.74, ink, ground = null, rim = null, paint = null }) {
  const canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); canvas.width = W; canvas.height = H; const c = canvas.getContext('2d'); if (ground) { c.fillStyle = ground; c.fillRect(0, 0, W, H); } paint?.(c, W, H);
  const glyph = font.glyphs[text], s = (cap * H) / 0.714 / font.unitsPerEm, path = new Path2D(), x0 = W / 2 - (glyph.advance * s) / 2, y0 = H / 2 + (cap * H) / 2, X = (v) => x0 + v * s, Y = (v) => y0 + v * s; for (const k of glyph.commands) { if (k[0] === 'M') path.moveTo(X(k[1]), Y(k[2])); else if (k[0] === 'L') path.lineTo(X(k[1]), Y(k[2])); else if (k[0] === 'Q') path.quadraticCurveTo(X(k[1]), Y(k[2]), X(k[3]), Y(k[4])); else if (k[0] === 'C') path.bezierCurveTo(X(k[1]), Y(k[2]), X(k[3]), Y(k[4]), X(k[5]), Y(k[6])); else path.closePath(); }
  c.lineJoin = 'round'; if (rim) { c.strokeStyle = rim; c.lineWidth = 0.085 * H; c.stroke(path); } c.fillStyle = c.strokeStyle = ink; c.lineWidth = 0.028 * H; c.stroke(path); c.fill(path); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map;
}
/** Cloth with the sun behind it and in it; `lit`: the light that comes when it is counted. */
const cloth = (map) => { const u = { lit: { value: 0 } }, m = joined(Object.assign(new THREE.MeshStandardMaterial({ map, roughness: 0.9, envMapIntensity: 0.5, side: THREE.DoubleSide }), { onBeforeCompile: (s) => { s.uniforms.lit = u.lit; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float lit;').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * (0.10 + vec3(0.62, 0.47, 0.22) * lit);\n#include <opaque_fragment>'); } }), 'sail'); m.userData.u = u; return m; };

export class Boats {
  constructor(set) { this.all = []; this.set = set; this.ready = false; loadOutlines().then((font) => { if (this.gone) return; NUMBERS.forEach((n, i) => this.make(font, n, i)); this.ready = true; }); }
  make(font, number, i) {
    const group = new THREE.Group(), body = new THREE.Group(), [hue, deep] = PAINT[i], D = new Dher(), N = 30, M = [0, 0.12, 0.26, 0.42, 0.42, 0.58, 0.72, 0.72, 0.79, 0.79, 0.9, 1]; group.add(body); this.set.add(group);
    // Outside: dark under the water line, its colour, one cream line, its colour.
    for (const side of [1, -1]) { const from = D.size, at = []; M.forEach((v, r) => { for (let k = 0; k <= N; k += 1) { const s = -0.985 + 1.97 * (k / N), p = hull(s, v, side), a = hull(Math.min(0.985, s + 0.01), v, side), b = hull(Math.max(-0.985, s - 0.01), v, side), c = hull(s, Math.min(1, v + 0.01), side), d = hull(s, Math.max(0, v - 0.01), side), A = a.map((w, q) => w - b[q]), B = c.map((w, q) => w - d[q]), n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], l = Math.hypot(...n) || 1, f = n[0] * side < 0 ? -1 : 1; at.push(p); D.P.push(...p); D.N.push(...n.map((w) => (w / l) * f)); const col = new THREE.Color(r < 4 ? deep : r === 7 || r === 8 ? CREAM : hue), t = 0.90 + 0.10 * v; D.C.push(col.r * t, col.g * t, col.b * t); D.T.push(0, 0); } }); for (let r = 0; r < M.length - 1; r += 1) { if (M[r] === M[r + 1]) continue; for (let k = 0; k < N; k += 1) { const a = from + r * (N + 1) + k, b = a + 1, c = a + N + 1, d = c + 1; D.I.push(a, b, c, b, d, c); } } }
    const paint = mesh(D, 'hull');
    // Inside: bare wood, ribs, two seats; the rim, the mast and its yard.
    const W = new Dher(), wood = '#9a6b42'; for (const side of [1, -1]) W.sheet(18, 5, (u, v) => { const p = hull(-0.95 + 1.9 * u, mix(0.10, 0.985, v), side, -0.016); return [p[0], Math.max(p[1], -0.02), p[2]]; }, (u, v) => { const c = new THREE.Color('#7d5535'), k = 0.55 + 0.45 * v; return [c.r * k, c.g * k, c.b * k]; }, (u, v) => [u * 1.5, v * 0.6], side < 0);
    for (const side of [1, -1]) W.band((k) => { const s = -0.985 + 1.97 * k, p = hull(s, 1, side); return [p[0], p[1] + 0.006, p[2]]; }, { rows: 26, cols: 7, wide: 0.017, high: 0.013, out: [0, 1, 0], hue: '#c08a55', uv: 2 });
    for (const [s, y] of [[-0.52, 0.150], [0.50, 0.170]]) W.board([beam(s) * 1.62, 0.022, 0.13], [0, y, s * LONG], '#b98654', { along: 0 }); for (const e of [1, -1]) /* the stems, from the keel up over the rim */ W.band((k) => [0, mix(keel(0.985) - 0.01, sheer(e) + 0.030, k), e * LONG * (0.972 + 0.022 * k ** 3)], { rows: 9, cols: 8, wide: (k) => 0.026 * (k > 0.96 ? 0.6 : 1), high: (k) => 0.022 * (k > 0.96 ? 0.6 : 1), out: [0, 0, e], hue: '#c08a55', uv: 0.5 }); W.board([0.36, 0.02, 0.10], [0, 0.10, 0.02], wood);
    const hold = new Dher(), TALL = 1.30; hold.band((k) => [0, mix(-0.02, TALL + 0.05, k), 0], { rows: 5, cols: 9, wide: (k) => mix(0.020, 0.014, k), high: (k) => mix(0.020, 0.014, k), out: [0, 0, 1], hue: '#a87445', uv: 1.4 }); for (const y of [TALL, TALL - 0.86]) hold.band((k) => [mix(-0.455, 0.455, k), y, 0.022], { rows: 6, cols: 8, wide: (k) => 0.013 - 0.004 * Math.abs(2 * k - 1), high: 0.012, out: [0, 1, 0], hue: '#a87445', uv: 1 }); hold.pot([[0.0001, 0], [0.018, 0.004], [0.024, 0.020], [0.016, 0.038], [0.0001, 0.044]], [0, TALL + 0.05, 0], hue, 12); /* the mast ends in a painted knob */
    const map = figure(font, String(number), { W: 512, H: 512, cap: 0.66, ink: '#4a1f14', ground: '#f4e6c6', paint: (c, w, h) => { c.fillStyle = hue; c.fillRect(0, 0, w, h * 0.075); c.fillRect(0, h * 0.925, w, h * 0.075); c.fillStyle = '#e3cf9f'; for (const y of [0.092, 0.900]) c.fillRect(0, h * y, w, h * 0.010); } }), stuffs = cloth(map), n = 12, P = [], T = [], I = []; this.bulge = 0.085; for (let b = 0; b <= n; b += 1) for (let a = 0; a <= n; a += 1) { const u = a / n, v = b / n, k = Math.sin(Math.PI * u) ** 0.8 * Math.sin(Math.PI * (0.08 + 0.84 * v)); P.push((u - 0.5) * 0.84 * (1 - 0.05 * Math.sin(Math.PI * v)), TALL - 0.85 + 0.84 * v - 0.012 * Math.sin(Math.PI * u) * (1 - v), 0.036 + this.bulge * k); T.push(u, v); if (a < n && b < n) { const q = b * (n + 1) + a; I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } }
    const sail = solid(new THREE.Mesh(shape(P, null, I, { uv: [T, 2] }), stuffs)), rig = new THREE.Group(); rig.add(sail, mesh(hold, 'wood')); rig.rotation.y = -TURN[i] + AWAY[i] * 0.45; rig.position.z = 0.04;
    // The number on the bow, painted on the planks, on the side that looks to the child.
    const small = figure(font, String(number), { W: 256, H: 256, cap: 0.80, ink: '#fbf0d6', rim: deep }), p = [], t = [], ix = [], side = 1, h = 6; for (let b = 0; b <= h; b += 1) for (let a = 0; a <= h; a += 1) { const s = mix(0.60, 0.26, a / h), v = mix(0.40, 1.0, b / h); p.push(...hull(s, v * 0.985, side, 0.003)); t.push(a / h, b / h); if (a < h && b < h) { const q = b * (h + 1) + a; ix.push(q, q + 1, q + h + 1, q + 1, q + h + 2, q + h + 1); } } const bow = quiet(new THREE.Mesh(shape(p, null, ix, { uv: [t, 2] }), joined(new THREE.MeshStandardMaterial({ map: small, transparent: true, roughness: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), 'bow')), true);
    body.add(paint, mesh(W, 'wood'), rig, bow); mirrored(group); this.all.push({ number, group, body, rig, sail, stuffs, maps: [map, small], own: [bow.material] });
  }
  /** Boat `i`: how far it has come `ahead`, how it rocks, how much light is on it. */
  show(i, clock, { ahead = 0, rock = 0, lit = 0, lift = 0 } = {}) {
    const b = this.all[i]; if (!b) return; const own = i * 2.1, x = ROW.x + (i - 1) * ROW.gap; b.group.position.set(x, WATER + 0.011 * Math.sin(clock * (0.92 + 0.13 * i) + own) + lift, ROW.z + ahead); b.group.rotation.set(0, TURN[i] + 0.022 * Math.sin(clock * (0.37 + 0.06 * i) + own), 0); b.body.rotation.set(0.016 * Math.sin(clock * (0.74 + 0.11 * i) + own) + 0.05 * rock, 0, 0.028 * Math.sin(clock * (1.0 + 0.12 * i) + own * 1.3) + 0.10 * rock); b.rig.scale.set(1, 1, 1 + 0.12 * Math.sin(clock * 0.7 + own)); b.stuffs.userData.u.lit.value = lit;
  }
  /** Where its number is, in the set. */
  middle(i) { return [ROW.x + (i - 1) * ROW.gap, WATER + 0.88, ROW.z]; }
  remove() { this.gone = true; for (const b of this.all) { b.group.traverse((o) => o.geometry?.dispose()); b.stuffs.dispose(); b.maps.forEach((m) => m.dispose()); b.own.forEach((m) => m.dispose()); b.group.removeFromParent(); } }
}
void clamp01; void smooth; void stuff;
