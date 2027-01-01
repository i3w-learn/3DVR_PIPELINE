/**
 * Skins that are laid new in every frame (vanraj.js): the bodies of the lion and of the mouse are nets round a small skeleton,
 * so no joint is ever pulled. Here are the nets, soft ways through places, and the joint between two others.
 */
import { mix, smooth } from './vanraj-form.js';
import { clamp, shape } from './vanraj-stuff.js';

/** A soft way through places at `u` from 0 to 1. */
export const through = (list, u, out) => { const n = list.length - 1, q = clamp(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(q)), t = q - i, a = list[Math.max(0, i - 1)], b = list[i], c = list[i + 1], d = list[Math.min(n, i + 2)], t2 = t * t, t3 = t2 * t; for (const k of ['x', 'y', 'z']) out[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3); return out; };
/** Widths along a way: [where, ...numbers]. */
export const table = (list, u) => { for (let i = 1; i < list.length; i += 1) if (u <= list[i][0]) { const a = list[i - 1], b = list[i], k = smooth((u - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, n) => mix(v, b[n + 1], k)); } return list.at(-1).slice(1); };

/** Nets that are laid new in every frame, in one geometry. */
export class Skin {
  constructor() { this.count = 0; this.index = []; this.uv = []; this.color = []; this.nets = []; }
  /** `hue(t, u)`: colour at ring `t` and column `u`; `tiles`: how often the picture of the fur lies round and along. */
  net(rows, cols, hue, tiles, uv = null) {
    const [round, along] = tiles ?? [1, 1];
    const at = this.count, w = cols + 1; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { this.uv.push(...(uv ? uv(i * w + j) : [(j / cols) * round, -(i / rows) * along])); this.color.push(...hue(i / rows, j / cols, i * w + j)); if (i < rows && j < cols) { const a = at + i * w + j, b = a + w; this.index.push(a, b, b + 1, a, b + 1, a + 1); } }
    this.count += (rows + 1) * w; const net = { at, rows, cols, w }; this.nets.push(net); return net;
  }
  build() { const n = this.count * 3; this.P = new Float32Array(n); this.N = new Float32Array(n); this.F = new Float32Array(n); this.g = shape(this.P, this.N, this.index, { uv: [this.uv, 2], color: [this.color, 3], flow: [this.F, 3] }); for (const a of ['position', 'normal', 'flow']) this.g.getAttribute(a).setUsage(THREE.DynamicDrawUsage); return this.g; }
  put({ at, w }, i, j, x, y, z) { const k = (at + i * w + j) * 3; this.P[k] = x; this.P[k + 1] = y; this.P[k + 2] = z; }
  /** How the net leans and which way its hairs lie, from its neighbours. */
  lean({ at, rows, cols, w }) {
    const { P, N, F } = this; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) {
      const k = (at + i * w + j) * 3, a = (at + Math.max(0, i - 1) * w + j) * 3, b = (at + Math.min(rows, i + 1) * w + j) * 3, c = (at + i * w + (j === 0 ? cols - 1 : j - 1)) * 3, d = (at + i * w + (j === cols ? 1 : j + 1)) * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[c], vy = P[d + 1] - P[c + 1], vz = P[d + 2] - P[c + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z), m = Math.hypot(ux, uy, uz) || 1; if (l > 1e-9) { x /= l; y /= l; z /= l; } else { x = 0; y = 1; z = 0; } N[k] = x; N[k + 1] = y; N[k + 2] = z; F[k] = ux / m; F[k + 1] = uy / m; F[k + 2] = uz / m;
    }
  }
  done() { for (const a of ['position', 'normal', 'flow']) this.g.getAttribute(a).needsUpdate = true; }
}
/** The middle joint between `a` and `c`, on the side of `pole`. */
export function bend(b, la, lc, pole) { const to = b.c.clone().sub(b.a), far = Math.max(1e-4, to.length()), d = clamp(far, Math.abs(la - lc) + 0.02, la + lc - 0.004), k = (la * la - lc * lc + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - k * k)); to.normalize(); pole.addScaledVector(to, -pole.dot(to)).normalize(); b.b.copy(b.a).addScaledVector(to, k * (far / d)).addScaledVector(pole, h); }
