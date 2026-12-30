/**
 * How the two of "Jack and Jill" get from place to place on a hill: every foot is
 * put down on its own spot of the ground or on its own stone, at its own second,
 * and stays there until it is lifted to the next. The body goes between the two.
 *
 * A `Way` is made of parts on the film's own clock:
 *   { from, to, at: {x, z, turn}, via: [[x, z], …] | path: [s0, s1, side], n | on: [0…1 …], times: [seconds…], hop }
 * `n` how many steps; `on` how far along each step comes down; `times` when (so a
 * step can fall on a beat); `hop` how high, with both feet at once. `ring`: { x, z, turns }: round that
 * place, the face to its middle, and back to `at`.
 */
import { PATH, TAU, clamp, clamp01, land, mix, rise, smooth } from './panghat-stuff.js';

const turned = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** A smooth line through knots [t, …values] that never overshoots. */
function through(knots, t) {
  const n = knots.length; if (t <= knots[0][0]) return knots[0].slice(1); if (t >= knots[n - 1][0]) return knots[n - 1].slice(1);
  let i = 0; while (t >= knots[i + 1][0]) i += 1; const h = Math.max(1e-4, knots[i + 1][0] - knots[i][0]), k = (t - knots[i][0]) / h, slope = (j, c) => { if (j <= 0 || j >= n - 1) return 0; const a = (knots[j][c] - knots[j - 1][c]) / Math.max(1e-4, knots[j][0] - knots[j - 1][0]), b = (knots[j + 1][c] - knots[j][c]) / Math.max(1e-4, knots[j + 1][0] - knots[j][0]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const k2 = k * k, k3 = k2 * k; return knots[i].slice(1).map((v, c) => (2 * k3 - 3 * k2 + 1) * v + (k3 - 2 * k2 + k) * h * slope(i, c + 1) + (3 * k2 - 2 * k3) * knots[i + 1][c + 1] + (k3 - k2) * h * slope(i + 1, c + 1));
}

export class Way {
  /** `half`: how far each foot stands from the middle. */
  constructor(half, start, parts) {
    this.half = half; this.parts = []; let pose = { ...start, y: rise(start.x, start.z) }; this.falls = [0, 1].map((i) => [this.spot(pose, i, -99, 0)]); this.start = pose; let last = 1;
    for (const p of parts) {
      if (p.ring) {
        const { x, z, turns } = p.ring, from = pose, a0 = Math.atan2(pose.x - x, pose.z - z), r = Math.hypot(pose.x - x, pose.z - z), end = { ...p.at, y: rise(p.at.x, p.at.z) }, D = p.to - p.from, whole = (c) => { const s = c - p.from, k = clamp01(s / D), a = a0 + TAU * turns * mix(k, smooth(k), 0.55), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, inward = a + Math.PI; return { x: px, z: pz, y: mix(mix(from.y, land(px, pz) + 0.02, smooth(s / 0.4)), end.y, smooth((s - D + 0.4) / 0.4)), turn: turned(turned(from.turn, inward, smooth(s / 0.34)), end.turn, smooth((s - D + 0.34) / 0.34)) }; };
        const n = Math.round(D / 0.1875); for (let j = 1; j < n; j += 1) { const t = p.from + (j / n) * D, i = (j + last) % 2; this.falls[i].push({ ...this.spot(whole(Math.min(p.to, t + 0.1)), i, t, t - 0.19), high: 0.075 }); } for (const i of [0, 1]) this.falls[i].push({ ...this.spot(end, i, p.to + 0.12 * i, p.to - 0.16 + 0.14 * i), high: 0.04 });
        this.parts.push({ ...p, first: pose, end, far: 0, whole }); pose = end; continue;
      }
      const line = p.path ? null : new THREE.CatmullRomCurve3([[pose.x, pose.z], ...(p.via ?? []), [p.at.x, p.at.z]].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), far = p.path ? Math.abs(p.path[1] - p.path[0]) : line.getLength();
      const point = (q) => { if (p.path) { const o = PATH.at(mix(p.path[0], p.path[1], q), p.path[2] ?? 0); return [o.x, o.z]; } const v = far < 0.01 ? line.points[0] : line.getPointAt(clamp01(q)); return [v.x, v.z]; }, course = (q, e = 0.03) => { if (far < 0.05) return p.at?.turn ?? pose.turn; const a = point(Math.max(0, q - e)), b = point(Math.min(1, q + e)); return Math.atan2(b[0] - a[0], b[1] - a[1]); };
      const [ex, ez] = point(1), end = { x: ex, z: ez, turn: p.at?.turn ?? p.turn ?? 0, y: rise(ex, ez) }, first = pose;
      if (p.hop) { for (const i of [0, 1]) this.falls[i].push(this.spot(end, i, p.to, p.from, p.hop)); this.parts.push({ ...p, first, end, far, point, course }); pose = end; continue; }
      const n = p.on?.length ?? p.n ?? Math.max(1, Math.round(far / 0.42)), on = p.on ?? Array.from({ length: n }, (_, j) => (j + 1) / n), times = p.times ?? Array.from({ length: n }, (_, j) => mix(p.from, p.to, (j + 1) / (n + 1))), knots = [[p.from, 0, first.y]]; let before = 0, y0 = first.y;
      // The foot on the side of the way begins; if the last one to come down was that one, the other.
      let foot = p.lead ?? (far < 0.05 ? 1 - last : Math.sin(course(0) - first.turn) >= 0 ? 1 : 0), then = p.from;
      on.forEach((q, j) => { const [x, z] = point(q), way = course(q), s = foot ? 1 : -1, near = j === n - 1 ? 1 : 0.62, turn = j === n - 1 ? end.turn : way, spot = { x: x + Math.cos(turn) * s * half * near, z: z - Math.sin(turn) * s * half * near }; spot.y = rise(spot.x, spot.z); const t = times[j], own = this.falls[foot], free = Math.max(own.at(-1).t, then - 0.12); own.push({ ...spot, t, lift: Math.max(free, t - 0.5), high: 0.07 + 0.05 * Math.min(1, far) }); knots.push([t, (before + q) / 2, mix(y0, spot.y, 0.5)]); before = q; y0 = spot.y; then = t; foot = 1 - foot; });
      this.falls[foot].push({ ...this.spot(end, foot, p.to, Math.max(then - 0.08, p.to - 0.5)), high: 0.06 }); last = foot; knots.push([p.to, 1, end.y]); this.parts.push({ ...p, first, end, far, point, course, knots, beats: [p.from, ...times, p.to] }); pose = end;
    }
  }
  spot(pose, i, t, lift, hop = 0) { const s = i ? 1 : -1, x = pose.x + Math.cos(pose.turn) * s * this.half, z = pose.z - Math.sin(pose.turn) * s * this.half; return { x, z, y: rise(x, z), t, lift, high: 0.05, hop }; }

  /** How far one who goes this way is turned from us. At a bend the turn goes round by the front, never in one jump; whoever goes straight away keeps to one side. */
  shown(part, q, to0) {
    const from = (e) => { const w = part.course(e, 0.14) - to0; return Math.atan2(Math.sin(w), Math.cos(w)); }, s = from(q);
    if (part.path) return Math.sign(s) * Math.min(1.32, Math.abs(s), (1.32 * (Math.PI - Math.abs(s))) / 0.75);
    const e = part.end.turn - to0, keep = Math.sign(Math.atan2(Math.sin(e), Math.cos(e))) || 1; return s * keep < 0 && Math.abs(s) > 1.9 ? 1.32 * keep : clamp(s, -1.32, 1.32);
  }

  /**
   * Second `c` of the film: { x, y, z, turn, feet: [{x, y, z, tip}], much (how much it goes), beat (which step), k (how far in it), hop, air }.
   * `eye`: where the child stands: whoever goes away from it still shows the side of the face.
   */
  at(c, eye) {
    let part = null, pose = this.start; for (const p of this.parts) { if (c < p.from) break; part = p; pose = p.end; } const out = { x: pose.x, y: pose.y, z: pose.z, turn: pose.turn, much: 0, air: 0, hop: 0, k: 0, beat: 0 };
    if (part && c < part.to) {
      const { first, end, from, to } = part;
      if (part.whole) Object.assign(out, part.whole(c));
      else if (part.hop) { const k = clamp01((c - from) / (to - from)); Object.assign(out, { x: mix(first.x, end.x, k), z: mix(first.z, end.z, k), y: mix(first.y, end.y, k) + 4 * part.hop * k * (1 - k), turn: turned(first.turn, end.turn, smooth(k * 1.2)), air: k, hop: part.hop }); }
      else {
        const [q, y] = through(part.knots, c), [x, z] = part.point(clamp01(q)); let j = 0; while (j < part.beats.length - 2 && c >= part.beats[j + 1]) j += 1; const k = clamp01((c - part.beats[j]) / Math.max(0.01, part.beats[j + 1] - part.beats[j]));
        const way = part.course(clamp01(q)), to0 = Math.atan2(eye[0] - x, eye[2] - z), face = to0 + this.shown(part, clamp01(q), to0), a = smooth((c - from) / 0.24), b = smooth((to - c) / 0.3); Object.assign(out, { x, z, y, turn: part.far < 0.05 ? turned(first.turn, end.turn, smooth((c - from) / (to - from))) : turned(end.turn, turned(first.turn, face, a), b), much: part.far < 0.05 ? 0 : Math.min(a, b), k, beat: j, way, fast: part.far / (to - from) });
      }
    }
    out.feet = this.falls.map((list) => { let i = 0; while (i < list.length - 1 && c >= list[i + 1].lift) i += 1; const f = list[i], was = list[Math.max(0, i - 1)]; if (i === 0 || c >= f.t) return { x: f.x, y: f.y, z: f.z, tip: 0, air: 0 }; const k = clamp01((c - f.lift) / Math.max(0.05, f.t - f.lift)), e = f.hop ? k : smooth(k * 1.04); if (f.hop) return { x: mix(was.x, f.x, e), z: mix(was.z, f.z, e), y: mix(was.y, f.y, k) + 4 * f.hop * k * (1 - k) + 0.05 * Math.sin(Math.PI * k), tip: 0.55 * Math.sin(Math.PI * k) * (1 - k), air: 1 };
      // Up first and then forward, so that no toe goes through a stone; the heel comes off first and lands first.
      const up = smooth(Math.min(1, k * 1.7)), down = f.y >= was.y ? up : smooth((k - 0.35) / 0.65); return { x: mix(was.x, f.x, e), z: mix(was.z, f.z, e), y: mix(was.y, f.y, down) + f.high * Math.sin(Math.PI * k ** 0.85), tip: 0.62 * Math.sin(TAU * Math.min(1, k * 1.02)) * (k < 0.5 ? 1 : 0.35), air: 1 }; });
    return out;
  }
}
