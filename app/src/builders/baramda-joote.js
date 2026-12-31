/**
 * What is tidied up in "Top, middle, bottom; before, after, between" (baramda.js): a pair of rubber chappals, white above, blue below, with a blue strap like a
 * Y; and a pair of red canvas shoes with white soles, a white cap over the toes and laces tied in a bow. Each shoe looks along +z and stands on y = 0; metres.
 * Registers nothing.
 */
import { Dher, mesh } from './baramda-dher.js';
import { TAU, clamp01, mix, smooth } from './baramda-stuff.js';

export const LONG = 0.262;
/** Half the width of a sole at `q` (-1 the heel, 1 the toes) towards one side; `s` 1: the side of the great toe. */
const WIDE = [[-1, 0.030], [-0.78, 0.0345], [-0.45, 0.0335], [-0.1, 0.0315], [0.2, 0.0375], [0.45, 0.0440], [0.68, 0.0450], [0.86, 0.0400], [1, 0.032]], at = (q) => { for (let i = 0; i < WIDE.length - 1; i += 1) { const [a, u] = WIDE[i], [b, v] = WIDE[i + 1]; if (q <= b) return mix(u, v, smooth((q - a) / (b - a))); } return WIDE.at(-1)[1]; };
/** The outline of a sole as `n` places round it, `k` how large (1 all of it); `s`: 1 a left shoe, -1 a right one. */
export function outline(n, k = 1, s = 1, wide = 1) { return Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, z = -Math.cos(a), side = Math.sin(a) >= 0 ? 1 : -1, end = Math.sqrt(Math.max(0, 1 - Math.abs(z) ** 5)), w = at(z) * end * wide * (1 + 0.08 * side * -s * smooth((z + 0.1) / 0.8)); return [side * w * k - s * 0.010 * smooth((z - 0.1) / 0.9) * k + s * 0.004, z * (LONG / 2) * (1 - (1 - k) * 0.42)]; }); }
const ring = (n, y, k, s, wide = 1, up = 0) => outline(n, k, s, wide).map(([x, z]) => [x, y + up * smooth((z / (LONG / 2) - 0.45) / 0.55) ** 2, z]);

/** One chappal. */
function chappal(s) {
  const D = new Dher(), n = 60, up = 0.010, BLUE = '#1c5cb0', WHITE = '#e9e4d6', LINE = '#4f8fd0'; D.loft([ring(n, 0.000, 0.95, s, 1, up), ring(n, 0.003, 1.0, s, 1, up), ring(n, 0.0140, 1.0, s, 1, up)], [BLUE, BLUE, BLUE]); D.loft([ring(n, 0.0140, 1.0, s, 1, up), ring(n, 0.0190, 1.0, s, 1, up), ring(n, 0.0215, 0.965, s, 1, up), ring(n, 0.0215, 0.86, s, 1, up)], [WHITE, WHITE, WHITE, WHITE]); D.loft([ring(n, 0.0215, 0.86, s, 1, up), ring(n, 0.0205, 0.80, s, 1, up)], [LINE, LINE]); D.loft([ring(n, 0.0205, 0.80, s, 1, up), ring(n, 0.0205, 0.4, s, 1, up), ring(n, 0.0205, 0.02, s, 1, up)], [WHITE, WHITE, WHITE], { cap: true });
  // The strap: from between the first toes over the foot to both sides, a broad soft band.
  const toe = [s * 0.008, 0.026, 0.080]; for (const side of [1, -1]) { const end = [side * 0.0355 + s * 0.002, 0.014, -0.012], mid = [side * 0.036 + s * 0.004, 0.062, 0.022]; D.band((k) => { const a = (1 - k) ** 2, b = 2 * k * (1 - k), c = k * k; return [0, 1, 2].map((q) => a * (toe[q] + (q === 1 ? 0.012 : 0)) + b * mid[q] + c * end[q]); }, { rows: 16, cols: 8, wide: (k) => mix(0.0062, 0.0125, Math.sin(Math.PI * clamp01(0.10 + 0.80 * k))), high: 0.0034, out: (k) => [side * mix(0.25, 1, k), mix(1, 0.35, k), 0.35 * (1 - k)], hue: '#1f6cc6' }); }
  D.band((k) => [toe[0], mix(0.018, 0.041, k), toe[2]], { rows: 3, cols: 8, wide: 0.0052, high: 0.0052, out: [0, 0, 1], hue: '#1f6cc6' }); D.pot([[0.0001, 0.0415], [0.0092, 0.0418], [0.0098, 0.0445], [0.0066, 0.0475], [0.0001, 0.0482]].map(([r, y]) => [r, y]), [toe[0], 0, toe[2] - 0.001], '#1f6cc6', 12); return D;
}
/** One shoe. The upper goes from the sole to the opening for the foot in one round skin. */
function shoe(s) {
  const D = new Dher(), n = 60, up = 0.007, RED = '#b3261f', DEEP = '#7d1813', WHITE = '#f4ecdb', half = LONG / 2; D.loft([ring(n, 0, 0.93, s, 1.04, up), ring(n, 0.004, 1.0, s, 1.06, up), ring(n, 0.016, 1.01, s, 1.06, up)], [WHITE, WHITE, WHITE]); D.loft([ring(n, 0.016, 1.012, s, 1.06, up), ring(n, 0.0205, 1.012, s, 1.06, up)], [RED, RED]); D.loft([ring(n, 0.0205, 1.01, s, 1.06, up), ring(n, 0.027, 0.995, s, 1.05, up), ring(n, 0.0285, 0.955, s, 1.04, up)], [WHITE, WHITE, WHITE]);
  const foot = outline(n, 0.955, s, 1.03), open = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, z = -Math.cos(a), w = Math.sin(a); return [w * 0.0285 * (z > 0.2 ? 1 - 0.32 * smooth((z - 0.2) / 0.8) : 1) + s * 0.002, -0.052 + z * (z > 0 ? 0.060 : 0.058)]; }), high = (i) => { const z = -Math.cos((i / n) * TAU); return z < -0.5 ? mix(0.080, 0.090, smooth((-z - 0.5) / 0.5)) : z < 0.4 ? mix(0.080, 0.071, smooth((z + 0.5) / 0.7)) : mix(0.071, 0.082, smooth((z - 0.4) / 0.6)); };
  /** A place on the upper: `i` round it, `v` from the sole to the opening; `out`: so far outside it. */
  const skin = (i, v, out = 0) => { const j = ((i % n) + n) % n, a = Math.floor(j), k = j - a, F = [0, 1].map((q) => mix(foot[a][q], foot[(a + 1) % n][q], k)), O = [0, 1].map((q) => mix(open[a][q], open[(a + 1) % n][q], k)), hO = mix(high(a), high((a + 1) % n), k), toe = clamp01(-Math.cos((j / n) * TAU)) ** 2, f = v ** mix(1.35, 1.12, toe), g = 1 - (1 - v) ** mix(1.5, 2.3, toe), nose = smooth((F[1] / half - 0.45) / 0.55) ** 2, x = mix(F[0], O[0], f), z = mix(F[1], O[1], f), y = mix(0.0275 + up * nose, hO, g) + 0.012 * toe * Math.sin(Math.PI * v) * (1 - v), l = Math.hypot(x - 0.1 * x, z * 0.2) || 1; return [x + (out * x) / Math.max(l, 0.01) * 0.6, y + out * mix(0.5, 1, v), z + out * nose]; };
  const row = (v, out = 0) => Array.from({ length: n }, (_, i) => skin(i, v, out)), V = [0, 0.08, 0.18, 0.30, 0.44, 0.58, 0.72, 0.86, 1]; D.loft(V.map((v) => row(v)), V.map(() => RED));
  { const lip = row(1), inn = (d, k) => lip.map(([x, y, z]) => [x * k, y - d, -0.052 + (z + 0.052) * k]); D.loft([lip, lip.map(([x, y, z]) => [x * 0.97, y + 0.003, -0.052 + (z + 0.052) * 0.975]), inn(0.001, 0.90)], [DEEP, DEEP, DEEP]); D.loft([inn(0.001, 0.90), inn(0.025, 0.88), inn(0.050, 0.84)], ['#5b2a22', '#4a211b', '#3a1a16'], { cap: true }); }
  // The white cap over the toes, the patch at the heel.
  const patch = (from, to, v0, v1, out, hue, R = 14, C = 5) => D.sheet(R, C, (u, v) => { const i = mix(from, to, u), e = Math.sin(Math.PI * clamp01(u)) ** 0.5; return skin(i, mix(v0, mix(v0 + 0.02, v1, e), v), out * smooth(Math.min(u, 1 - u) * 12 + 0.35) * smooth((1 - v) * 6 + 0.35)); }, new THREE.Color(hue).toArray()); patch(n * 0.355, n * 0.645, 0, 0.40, 0.0035, WHITE, 18, 7); patch(-n * 0.075, n * 0.075, 0, 0.72, 0.0022, WHITE, 8, 6);
  // Laces: across the tongue, then a bow.
  const lace = (line, r = 0.0032, rows = 10) => D.band(line, { rows, cols: 6, wide: r * 1.35, high: r * 0.8, out: [0, 1, 0.2], hue: '#fff6e4' }), mid = n / 2; [0.55, 0.68, 0.81, 0.94].forEach((v, q) => { const w = mix(3.9, 5.4, q / 3); lace((k) => { const i = mix(mid - w, mid + w, k), p = skin(i, v + 0.02 * Math.sin(k * Math.PI), 0.002); return [p[0], p[1] + 0.0035 * Math.sin(Math.PI * k) + 0.001, p[2]]; }); for (const e of [-1, 1]) { const p = skin(mid + e * w, v, 0.0012); D.pot([[0.0001, 0.0022], [0.0036, 0.0020], [0.0044, 0.0006], [0.0044, -0.002]].reverse(), p, '#e9dcc0', 8); } });
  { const o = skin(mid, 0.97, 0.004), c = [o[0], o[1] + 0.004, o[2]]; for (const e of [1, -1]) { lace((k) => { const a = k * TAU, r = 0.5 - 0.5 * Math.cos(a); return [c[0] + e * (0.032 * r + 0.002), c[1] + 0.006 * r + 0.009 * Math.sin(a) * r ** 0.5 - 0.010 * r * r, c[2] + 0.010 * r + 0.010 * Math.sin(a) * r ** 0.5]; }, 0.003, 18); lace((k) => [c[0] + e * (0.004 + 0.024 * k), c[1] - 0.016 * k * k + 0.002, c[2] + 0.034 * k], 0.003, 8); } D.pot([[0.0001, -0.004], [0.0062, -0.002], [0.0068, 0.002], [0.004, 0.0055], [0.0001, 0.006]], c, '#fff6e4', 10); }
  return D;
}
/** Both of a pair in one mesh, side by side, their middles `gap` apart; one a little before the other. */
export class Pair {
  constructor(set, kind) {
    this.kind = kind; this.group = new THREE.Group(); set.add(this.group); this.each = [1, -1].map((s) => { const m = mesh((kind === 'chappals' ? chappal : shoe)(s), kind === 'chappals' ? 'rubber' : 'canvas'); this.group.add(m); return m; }); this.lay();
  }
  /** Side by side: `gap` between the middles, `turn` each a little outwards, `ahead` the one before the other. */
  lay(gap = 0.108, turn = 0.07, ahead = 0.006) { this.each.forEach((m, i) => { const s = i ? -1 : 1; m.position.set(s * gap / 2, 0, s * ahead); m.rotation.set(0, s * turn, 0); }); }
  remove() { for (const m of this.each) m.geometry.dispose(); this.group.removeFromParent(); }
}
