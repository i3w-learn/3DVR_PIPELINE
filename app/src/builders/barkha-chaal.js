/**
 * How the children of "Sunny day and rainy day" (barkha.js) go from place to place (after "My family", kutumb-chaal.js): every foot comes down on its own spot of the floor and stays there until it is
 * lifted for the next step; the body goes between the two. Also for a turn on the spot.
 *
 * A way is { from: second, to: second, at: [x, z, turn], via: [[x, z], …], n: how many steps, high: how high a foot is lifted, bounce }.
 * `Chaal.at(t)` gives, for second `t`: { x, y, z, yaw, feet: [left, right] of { x, y, z, yaw, pitch }, much (0 stands, 1 walks), swing (-1 to 1, which leg is before) }.
 * Registers nothing.
 */
import { clamp, clamp01, mix, smooth } from './barkha-jan.js';
import { ground } from './barkha-dharti.js';
import { HOME, into } from './barkha-ghar.js';

/** The floor: the lane and the yard, and the raised floor of the veranda with its low step before it. */
export const floorAt = (z, x = 9) => { const g = ground(x, z), [X, Z] = into(x, z), inX = smooth((X - HOME.x0 + 0.04) / 0.08) * smooth((HOME.x1 + 0.04 - X) / 0.08), on = inX * smooth((HOME.edge + 0.03 - Z) / 0.06), step = smooth((X - HOME.step[0] + 0.03) / 0.06) * smooth((HOME.step[1] + 0.03 - X) / 0.06) * smooth((HOME.edge + HOME.step[2] + 0.03 - Z) / 0.06); return Math.max(g, HOME.floor * on, HOME.step[3] * step); };
const turned = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export class Chaal {
  /** `start`: [x, z, turn]; `half`: how far a foot stands from the middle; `foot`: how long it is. */
  constructor(start, ways, { half = 0.08, foot = 0.2, high = 0.07 } = {}) {
    this.half = half; this.foot = foot; this.high = high; this.start = start; let pose = start; this.ways = ways.map((w) => { const line = new THREE.CatmullRomCurve3([[pose[0], pose[1]], ...(w.via ?? []), [w.at[0], w.at[1]]].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), far = line.getLength(), first = pose; pose = w.at; const turn = Math.abs(w.spin ?? Math.atan2(Math.sin(w.at[2] - first[2]), Math.cos(w.at[2] - first[2]))), n = w.n ?? Math.max(2, Math.round(far / (foot * 2.1)), Math.ceil(turn / 0.8)); return { ...w, first, line, far, n }; }); this.end = pose;
  }
  /** Where the body is after the part `q` of a way, and how it is turned there. */
  #spot(w, q) {
    if (w.far < 0.02) return [mix(w.first[0], w.at[0], q), mix(w.first[1], w.at[1], q), w.spin ? w.first[2] + w.spin * q : turned(w.first[2], w.at[2], q)]; const k = clamp01(q), p = w.line.getPointAt(k), g = w.line.getTangentAt(k), way = w.back ? Math.atan2(-g.x, -g.z) : Math.atan2(g.x, g.z), a = Math.min(0.5, 0.34 / w.far), in1 = smooth(k / a), out = smooth((1 - k) / (w.settle ?? a)); let yaw = turned(w.first[2], way, in1); yaw = turned(w.at[2], yaw, out); if (w.side !== undefined) yaw = turned(turned(w.first[2], w.side, in1), w.at[2], 1 - out); /* nobody turns round for one small step aside */ const go = smooth((w.far - 0.3) / 0.35); if (go < 1) yaw = turned(turned(w.first[2], w.at[2], smooth(k)), yaw, go); return [p.x, p.z, yaw];
  }
  #foot(w, j, i) { const [x, z, yaw] = this.#spot(w, clamp(j / w.n, 0, 1)), s = i ? -1 : 1, wide = this.half * (j <= 0 || j >= w.n ? 1 : 0.72); return { x: x + Math.cos(yaw) * s * wide, z: z - Math.sin(yaw) * s * wide, yaw: yaw + s * 0.14 }; }
  at(t) {
    let w = null; for (const one of this.ways) { if (t < one.from) break; w = one; }
    const still = (p) => { const [x, z, yaw] = p; return { x, z, yaw, y: floorAt(z, x), much: 0, swing: 0, air: 0, feet: [0, 1].map((i) => { const s = i ? -1 : 1, fx = x + Math.cos(yaw) * s * this.half, fz = z - Math.sin(yaw) * s * this.half; return { x: fx, z: fz, y: floorAt(fz, fx), yaw: yaw + s * 0.14, pitch: 0 }; }) }; };
    if (!w) return still(this.start); if (t >= w.to) return still(w.at); const N = w.n, k = (t - w.from) / (w.to - w.from), ease = w.run ? 0.12 : 0.2, g0 = k < ease ? (k * k) / (2 * ease) : k > 1 - ease ? 1 - ease - (1 - k) ** 2 / (2 * ease) : k - ease / 2, p = ((N + 1) * g0) / (1 - ease);
    const b = p < 1 ? (p * p) / 2 : p > N ? N - (N + 1 - p) ** 2 / 2 : p - 0.5, [x, z, yaw] = this.#spot(w, b / N), high = w.high ?? this.high, lead = w.lead ?? (Math.sin(Math.atan2(w.at[0] - w.first[0], w.at[1] - w.first[1]) - w.first[2]) >= 0 ? 0 : 1);
    const feet = [0, 1].map((i) => { const odd = i === lead ? 1 : 0, j = odd ? 2 * Math.floor((p - 1) / 2) + 1 : 2 * Math.floor(p / 2), next = Math.min(j + 2, N + 1), a = this.#foot(w, j, i), c = this.#foot(w, next, i), s = clamp01((p - (next - 0.92)) / 0.92), g = smooth(s) * 0.7 + s * 0.3, f = { x: mix(a.x, c.x, g), z: mix(a.z, c.z, g), yaw: w.spin ? mix(a.yaw, c.yaw, g) : turned(a.yaw, c.yaw, g), pitch: 0, y: 0 }, much = Math.min(1, Math.hypot(c.x - a.x, c.z - a.z) / (this.foot * 1.5)); f.y = mix(floorAt(a.z, a.x), floorAt(c.z, c.x), smooth(s * 1.4)) + high * (0.35 + 0.65 * much) * clamp01((Math.hypot(c.x - a.x, c.z - a.z) + 0.1 * Math.abs(c.yaw - a.yaw)) / 0.03) * Math.sin(Math.PI * s) ** 1.2; f.pitch = much * (0.55 * Math.sin(Math.PI * clamp01(s / 0.62)) * (s < 0.62 ? 1 : 0) - 0.3 * Math.sin(Math.PI * clamp01((s - 0.55) / 0.45))); return f; });
    /* how far the left foot is before the right one, in steps */ const ahead = (f) => (f.x - x) * Math.sin(yaw) + (f.z - z) * Math.cos(yaw), swing = clamp((ahead(feet[0]) - ahead(feet[1])) / (this.foot * 3.6), -1, 1);
    const much = Math.min(1, w.far / 0.3) * smooth(p / 0.9) * smooth((N + 1 - p) / 0.9), hop = w.run ? 0.045 * Math.abs(Math.sin(Math.PI * (p - 0.5))) * much : 0; return { x, z, yaw, y: mix(floorAt(z, x), (feet[0].y > feet[1].y ? floorAt(feet[1].z, feet[1].x) : floorAt(feet[0].z, feet[0].x)), 0.5), much, swing, air: hop, feet, beat: p };
  }
}
