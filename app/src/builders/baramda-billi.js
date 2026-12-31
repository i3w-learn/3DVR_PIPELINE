/**
 * THE CAT of "Top, middle, bottom; before, after, between" (baramda.js): ginger with a white breast, a will of her own, and one wish: the top.
 *
 * Her shape is her own (tools/build/baramda-cat.js), her bones, fur and gaits are those of the farm yard's animals (baramda-janwar.js). Here: what she does in
 * this lesson, each a pose for a moment. `leapUp` is one true leap: she crouches and measures, springs with both hind legs, goes up steeply until all of her is
 * above the board, tucks her legs in, comes down on her fore paws, draws the hind ones after, and gives in her knees.
 * All places in a pose are the set's metres; the paws are told in her own. Registers nothing.
 */
import { Janwar } from './baramda-janwar.js';
import { as, sit, standing, turning } from './baramda-chaal.js';
import { SHELF } from './baramda-taak.js';
import { V, blend, clamp01, mix, smooth } from './baramda-stuff.js';

const WALL = -0.42;
export const BIG = 1.50, TOP = SHELF.top, FLOOR = [0.55, 0, 0.14], SEAT = [0.0, TOP, -0.148], /* where she lies: along the board, her head to the right, her shoulder at the front edge */ BED = [-0.065, TOP, -0.082], LIES = 1.02;
/** Through all `keys` [second, value] in one flow, without a halt at any of them. */
export function flow(t, keys) {
  const n = keys.length; if (t <= keys[0][0]) return keys[0][1]; if (t >= keys[n - 1][0]) return keys[n - 1][1]; let i = 0; while (t >= keys[i + 1][0]) i += 1;
  const at = (k) => keys[Math.max(0, Math.min(n - 1, k))], [t0, a] = at(i), [t1, b] = at(i + 1), [tp, p] = at(i - 1), [tn, q] = at(i + 2), h = t1 - t0, s = (t - t0) / h, s2 = s * s, s3 = s2 * s, one = (P, A, B, N) => { if (Array.isArray(A)) return A.map((v, k) => one(P[k], v, B[k], N[k])); if (typeof A !== 'number') return s < 0.5 ? A : B; const m0 = i === 0 ? 0 : (B - P) / (t1 - tp), m1 = i + 2 >= n ? 0 : (N - A) / (tn - t0); return (2 * s3 - 3 * s2 + 1) * A + (s3 - 2 * s2 + s) * h * m0 + (3 * s2 - 2 * s3) * B + (s3 - s2) * h * m1; };
  if (a && typeof a === 'object' && !Array.isArray(a)) return Object.fromEntries(Object.keys(a).map((k) => [k, one(p[k], a[k], b[k], q[k])])); return one(p, a, b, q);
}
const DIR = [SEAT[0] - FLOOR[0], SEAT[2] - FLOOR[2]], YAW = Math.atan2(DIR[0], DIR[1]);

export class Billi {
  constructor(set) { this.group = new THREE.Group(); this.group.scale.setScalar(BIG); set.add(this.group); this.cat = new Janwar(this.group, 'billi'); this.ready = this.cat.ready; this.yaw = YAW; }
  get built() { return Boolean(this.cat.built); }
  get home() { return this.cat.home; }
  shown(on) { this.group.visible = on; }
  /** At rest: a cat that is content. Her lids are a little heavy, the corners of her mouth are up. */
  rest(more = {}) { return as(this.cat.STAND, { smile: 0.75, wag: 0.7, breath: 1, ...more, eyes: { lid: 0.03, happy: 0.12, soft: 0.34, ...more.eyes } }); }
  sits(p, k = 1) { return sit(p, this.home, k, 0.112, 0.80); }
  /** The leap, `t` seconds after she springs (before that she crouches); `slow`: how much longer it takes than a cat's. */
  leapUp(p, t, slow = 1.3) {
    const T = t / slow, h = this.home, feet = (fy, fz, hy, hz, ff = 0, ft = 0, hf = 0, ht = 0) => h.map(([x, , z], i) => (i < 2 ? [x * 0.9, fy, z + fz, ff, ft] : [x, hy, z + hz, hf, ht])), N = (n) => n / BIG, U = N(Math.hypot(...DIR)), H = N(TOP), UP = TOP / 0.94;
    const K = [
      [-0.62, { y: 0, u: 0, hip: [0, 0], pitch: 0, arch: 0, neck: [0, 0], head: [0, -0.40, 0], feet: feet(0, 0, 0, 0), tail: [1.6, 0], squash: 0 }],
      [-0.26, { y: 0, u: 0, hip: [-0.070, -0.022], pitch: 0.03, arch: 0.16, neck: [0, -0.28], head: [0, -0.62, 0], feet: feet(0, 0, 0, 0.030), tail: [1.7, 0], squash: 0.2 }],
      [-0.05, { y: 0, u: 0, hip: [-0.088, -0.036], pitch: -0.02, arch: 0.20, neck: [0, -0.30], head: [0, -0.66, 0], feet: feet(0, 0, 0, 0.030), tail: [1.6, 0], squash: 0.35 }],
      [0.07, { y: 0, u: 0.02, hip: [0.012, 0.030], pitch: -0.95, arch: 0.02, neck: [0, -0.45], head: [0, -0.66, 0], feet: feet(0.235, 0.050, 0, 0.012, 0.9, 0.7, 0, 0.55), tail: [0.6, 0], squash: -0.2 }],
      [0.15, { y: 0.115 * UP, u: 0.09, hip: [0.040, 0.020], pitch: -1.10, arch: -0.10, neck: [0, -0.42], head: [0, -0.55, 0], feet: feet(0.395, 0.045, -0.010, -0.030, 0.3, 0.6, 0.2, 1.2), tail: [-0.3, 0], squash: -0.3 }],
      [0.26, { y: 0.405 * UP, u: 0.27, hip: [0.030, 0.010], pitch: -0.98, arch: -0.05, neck: [0, -0.25], head: [0, -0.20, 0], feet: feet(0.365, 0.085, 0.030, -0.050, 0.5, 0.6, 0.6, 1.2), tail: [-0.3, 0], squash: -0.1 }],
      [0.37, { y: 0.640 * UP, u: 0.55, hip: [0.020, 0], pitch: -0.62, arch: 0.10, neck: [0, 0], head: [0, 0.12, 0], feet: feet(0.200, 0.115, 0.100, -0.010, 0.4, 0.3, 0.7, 0.9), tail: [0.5, 0], squash: 0 }],
      [0.47, { y: H + 0.035, u: 0.84, hip: [0.030, -0.012], pitch: -0.16, arch: 0.18, neck: [0, 0.16], head: [0, 0.22, 0], feet: feet(0.050, 0.090, 0.110, 0.030, 0.1, -0.1, 0.6, 0.7), tail: [1.1, 0], squash: 0 }],
      [0.545, { y: H, u: 1, hip: [0.030, -0.030], pitch: 0.17, arch: 0.22, neck: [0, 0.10], head: [0, 0.12, 0], feet: feet(0, 0.035, 0.085, 0.040, 0, 0, 0.5, 0.5), tail: [1.3, 0], squash: 0 }],
      [0.65, { y: H, u: 1, hip: [-0.045, -0.006], pitch: 0.06, arch: 0.16, neck: [0, 0.05], head: [0, 0.02, 0], feet: feet(0, 0.035, 0, 0.020), tail: [1.0, 0], squash: 0.45 }],
      [0.92, { y: H, u: 1, hip: [0, 0], pitch: 0, arch: 0, neck: [0, 0], head: [0, 0, 0], feet: feet(0, 0.0, 0, 0), tail: [1.5, 0], squash: 0 }],
    ], k = flow(T, K), l = Math.hypot(...DIR) || 1, far = k.u * U * BIG, wiggle = Math.sin(t * 19) * smooth((T + 0.42) / 0.10) * (1 - smooth((T + 0.10) / 0.08)); void l;
    k.feet = k.feet.map((f) => [f[0] / 0.9 * 0.95, Math.max(f[1], k.y > 0.01 ? -0.02 : 0), f[2], f[3], f[4]]); /* before she springs her croup wriggles, as every cat's does */
    return as(p, { x: FLOOR[0] + Math.sin(YAW) * far, z: FLOOR[2] + Math.cos(YAW) * far, y: k.y * BIG, yaw: YAW, hip: k.hip, pitch: k.pitch, arch: k.arch, side: 0.09 * wiggle, roll: 0.05 * wiggle, neck: k.neck, head: k.head, feet: k.feet, tail: [k.tail[0], 0.5 * wiggle], wag: 0.4, squash: k.squash, earL: [0.05, 0.25, 0], earR: [0.05, 0.25, 0], eyes: { lid: 0, wide: 0.5, happy: 0 } });
  }
  /** On the board she turns round to the child (`k` 0 to 1) with her tail up. */
  turns(p, k, from = YAW, to = 0.10) { return turning(as(p, { tail: [mix(1.5, 1.7, k), 0.1] }), this.home, k, from, to, 3, 0.028); }
  /** She looks at a place (in the set): head and neck go there, softly, and the eyes the rest. `much` 0 to 1. */
  looks(p, at, much = 1) {
    const h = this.cat.body.at.head, c = Math.cos(p.yaw), s = Math.sin(p.yaw), d = [at[0] - p.x, (at[1] - p.y) / 1 - h[1] * BIG * (p.pitch < -0.3 ? 1.12 : 1), at[2] - p.z], z = d[0] * s + d[2] * c - h[2] * BIG * 0.4, x = d[0] * c - d[2] * s, yaw = Math.atan2(x, Math.max(z, 0.02)), up = Math.atan2(d[1], Math.hypot(x, z)), Y = Math.max(-1.25, Math.min(1.25, yaw)) * much, U = Math.max(-0.75, Math.min(0.75, up)) * much;
    return { ...as(p, { neck: [p.neck[0] + 0.40 * Y, p.neck[1] - 0.25 * U], head: [p.head[0] + 0.80 * Y, p.head[1] - 0.80 * U, p.head[2]] }), look: at };
  }
  /** Shows a pose. `spot` in the room is worked out from `look` in the set. */
  show(p, clock, far = 0) {
    if (!this.built) return; const g = this.group; g.position.set(0, 0, 0); g.updateMatrixWorld(true); let spot = null; if (p.look) { const v = (this.v ??= V()).set(...p.look); g.parent.localToWorld(v); spot = this.cat.space.worldToLocal(v).toArray(); }
    this.now = p; this.cat.show({ ...p, x: p.x / BIG, y: p.y / BIG, z: p.z / BIG, spot }, { clock, far }); g.updateMatrixWorld(true); const rests = p.y < 0.004 || Math.abs(p.y - TOP) < 0.004; if (rests) this.cat.tailLies(); g.updateMatrixWorld(true); this.cat.tailClears((WALL + 0.06) / BIG, rests && !p.hang ? p.y / BIG : undefined); if (p.hang) this.cat.tailHangs(-0.352 / BIG, (TOP + 0.045) / BIG, p.hang, clock);
  }
  /** A place of a bone (given as it is at rest), in the set. */
  spot(name, at) { return this.cat.spot(name, at).multiplyScalar(BIG); }
  glow(k) { if (this.built) this.cat.glow(k); }
  remove() { this.cat.remove(); this.group.removeFromParent(); }
}
export { as, blend, clamp01, mix, standing, turning };
