/**
 * The lower half of grandmother's saree, once as she stands and once as she sits: the same net in two shapes (used by vanbhoj-body.js, "Describing words").
 *
 * Bones alone make a smooth sack of cloth over bent knees. So the seated shape is a solid of its own: hips on the seat, two thighs that go forward, cloth that
 * breaks over the knees and falls straight down in folds to the ankles; the feet stand free on the rug. Each corner of the net knows where it lies there
 * (`sit`), how it looks (`turned`) and how far it goes with the hips (`with`). app/src/builders/vanbhoj-tan.js goes from one shape to the other while she sits down.
 *
 * All in metres in her own space: the ankles stand at z 0, the middle of the hips lies at `SEAT`.
 */
import { clamp01, cross, egg, len, limb, melt, mix, ramp, sub, unit } from './vanbhoj-form.js';

/** The middle of her hips when she sits. The same numbers stand in vanbhoj.js (`stage`). */
export const SEAT = [0, 0.53, -0.42];
const KNEE = [0.088, 0.428, -0.052], HEM = 0.078;
/** An upright box with round corners: half as wide as `w`, half as deep as `d`. */
const post = (x, z, w, d, r) => { const a = Math.abs(x) - w + r, b = Math.abs(z) - d + r; return len(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
const solid = (x, y, z) => {
  const a = Math.abs(x), hips = melt(egg(x, y, z, [0, 0.54, -0.425], [0.164, 0.13, 0.124]), Math.max(egg(x, 0, z, [0, 0, -0.42], [0.136, 1, 0.108]), 0.54 - y, y - 0.8), 0.05), thigh = limb(a, y, z, [0.078, 0.53, -0.42], KNEE, 0.092, 0.079), low = clamp01((0.42 - y) / (0.42 - HEM));
  const fall = Math.max(post(x, z - mix(-0.056, -0.046, low), mix(0.162, 0.182, low), mix(0.08, 0.092, low), 0.062), y - 0.41, -y); return melt(melt(hips, thigh, 0.055), fall, 0.045);
};
/** The cuts through the seated cloth, from the waist to the hem: the middle, and the way to its outer side (over the lap, before the shins). */
function cuts(many) {
  const l = [{ o: [0.6625, -0.405], f: 0, w: 1 }], P = [0.632, -0.283], K = [0.335, -0.145], turn = (k) => (k * Math.PI) / 180; for (const [k, w] of [[14, 1], [48, 0.8], [90, 0.45]]) l.push({ o: [P[0] - 0.12 * Math.sin(turn(k)), P[1] - 0.12 * Math.cos(turn(k))], f: turn(k), w });
  for (let i = 1; i <= many; i += 1) l.push({ o: [mix(0.512, 0.465, i / many), mix(P[1], K[1], i / many)], f: turn(90), w: 0.45 * (1 - i / many) }); for (const k of [74, 58, 43, 29, 15, 0]) l.push({ o: [K[0] + 0.1 * Math.sin(turn(k)), K[1] + 0.1 * Math.cos(turn(k))], f: turn(k), w: 0 });
  for (let i = 1; i <= many + 3; i += 1) l.push({ o: [mix(K[0], HEM, i / (many + 3)), -0.045], f: 0, w: 0 }); return l;
}
/** From `o` along `d` to the skin of the solid `f`. */
const reach = (f, o, d, far = 0.4) => { let a = 0, b = far; for (let i = 0; i < 30; i += 1) { const m = (a + b) / 2; if (f(o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m) < 0) a = m; else b = m; } return (a + b) / 2; };

/** `f`: the cloth as she stands (vanbhoj-body.js), from `top` to `low`. The pleats before her are the columns of the net, so that they stay sharp. */
export function lapNet(f, top, low, k, { sides = 21, many = 4 } = {}) {
  const front = []; for (let q = -3; q <= 4; q += 1) { front.push([q, 0]); if (q < 4) front.push([q + 0.72, 1]); } const rows = cuts(many), at = [], sit = [], turned = [], goes = [], list = [], n = front.length + sides, lies = rows.map(({ o, f: a }) => { const F = [0, Math.sin(a), Math.cos(a)], O = [0, o[0], o[1]], r = reach(solid, O, F); return [O[1] + F[1] * r, O[2] + F[2] * r]; }); let way = 0; const long = lies.map((p, i) => (way += i ? len(p[0] - lies[i - 1][0], p[1] - lies[i - 1][1]) : 0));
  rows.forEach(({ o, f: a, w }, i) => {
    const part = long[i] / way, y = mix(top, low, part), F = [0, Math.sin(a), Math.cos(a)], O = [0, o[0], o[1]], down = ramp(1.0 * k, 0.55 * k, y), deep = mix(0.002, 0.0135, ramp(0.12, 0.8, part)), wave = mix(0.001, 0.014, ramp(0.35, 1, part)), hem = i === rows.length - 1;
    for (let j = 0; j < n; j += 1) {
      let rest, p; if (j < front.length) { const [q, up] = front[j], x = (q * 0.0205 - 0.012) / mix(1.25, 0.86, down), X = ((q * 0.0205 - 0.012) / 0.86) * 1.28; rest = [x, y, reach(f, [x, y, 0], [0, 0, 1])]; const r = reach(solid, [X, O[1], O[2]], F), g = r + deep * (up - 0.35) * (1 - 0.6 * ramp(0.07, 0.11, Math.abs(X))); p = [X, O[1] + F[1] * g, O[2] + F[2] * g]; }
      else { const u = (j - front.length + 1) / (sides + 1), b = mix(0.62, Math.PI * 2 - 0.62, u), c = mix(0.88, Math.PI * 2 - 0.88, u), r = reach(f, [0, y, 0], [Math.sin(b), 0, Math.cos(b)]); rest = [Math.sin(b) * r, y, Math.cos(b) * r]; const d = [Math.sin(c), F[1] * Math.cos(c), F[2] * Math.cos(c)], g = reach(solid, O, d) + wave * Math.sin(c * 7 + 0.9 * Math.sin(c * 2)); p = [d[0] * g, O[1] + d[1] * g, O[2] + d[2] * g]; }
      if (hem) p[1] += 0.004 * Math.sin(j * 1.9); at.push(rest); sit.push(p); goes.push(w);
    }
  });
  const m = sit.map(() => [0, 0, 0]); for (let i = 0; i < rows.length - 1; i += 1) for (let j = 0; j < n; j += 1) { const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n; list.push(a, c, b, b, c, d); for (const [p, q, r] of [[a, c, b], [b, c, d]]) { const e = cross(sub(sit[q], sit[p]), sub(sit[r], sit[p])); for (const v of [p, q, r]) for (let x = 0; x < 3; x += 1) m[v][x] += e[x]; } }
  for (const e of m) turned.push(unit(e)); return { at, list, sit, turned, with: goes };
}
