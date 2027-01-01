/**
 * Makes the hard things of "Safe on the road": the bodies of the vehicles, the traffic light, a driver.
 * Everything is put into one net, so a whole auto-rickshaw with its wheels, lamps and driver is one draw call.
 *
 * Every corner carries `part`: [kind, a, b, c].
 *   0 painted sheet metal (the vehicle's own colours, windows and lines are worked out in its shader)
 *   1 anything else, in the colour of its corners   2 a wheel that turns round (a, b)
 *   3 a brake lamp   4 a head lamp   5 bare metal   6 a turn lamp   7 a head that can turn round the upright line at (a, c)
 */
import { TAU, V, clamp01, shape } from './sadak-stuff.js';

const C = new THREE.Color(), N3 = new THREE.Matrix3();
export class Forge {
  at = []; normal = []; color = []; part = []; index = [];
  /** A net of (n + 1) x (m + 1) corners; `ring`: its rows are closed. `of(i, j)` gives [x, y, z] or a point. */
  net(n, m, of, { color = '#ffffff', part = [1, 0, 0, 0], ring = false, matrix = null, flip = false, shade = null } = {}) {
    const P = [], first = this.at.length / 3, p = V(), w = m + 1; for (let i = 0; i <= n; i += 1) for (let j = 0; j <= m; j += 1) { const q = of(i, j); if (Array.isArray(q)) p.set(...q); else p.copy(q); if (matrix) p.applyMatrix4(matrix); P.push(p.clone()); }
    const N = P.map(() => V()), I = [], a = V(), b = V();
    // Something round looks outward by itself: away from the middle of each of its rings.
    if (ring) { let out = 0; const mid = V(), c = V(); for (let i = 0; i < n; i += 1) { mid.set(0, 0, 0); for (let j = 0; j < m; j += 1) mid.add(P[i * w + j]).add(P[(i + 1) * w + j]); mid.divideScalar(2 * m); for (let j = 0; j < m; j += 1) { const s = i * w + j; a.subVectors(P[s + 1], P[s]); b.subVectors(P[s + w], P[s]); c.crossVectors(a, b); out += c.dot(a.subVectors(P[s], mid)); a.subVectors(P[s + w + 1], P[s + w]); b.subVectors(P[s + w + 1], P[s + 1]); c.crossVectors(a, b); out += c.dot(a.subVectors(P[s + w], mid)); } } flip = out < 0; } for (let i = 0; i < n; i += 1) for (let j = 0; j < m; j += 1) { const s = i * w + j; for (const t of [[s, s + 1, s + w], [s + 1, s + w + 1, s + w]]) { const f = flip ? [t[0], t[2], t[1]] : t; a.subVectors(P[f[1]], P[f[0]]); b.subVectors(P[f[2]], P[f[0]]); a.cross(b); if (a.lengthSq() < 1e-16) continue; for (const k of f) N[k].add(a); I.push(...f); } }
    if (ring) for (let i = 0; i <= n; i += 1) { const x = N[i * w], y = N[i * w + m]; x.add(y); y.copy(x); }
    C.set(color); P.forEach((q, k) => { this.at.push(q.x, q.y, q.z); const l = N[k].normalize(); this.normal.push(l.x, l.y, l.z); const s = shade ? shade(q, l) : 1; this.color.push(C.r * s, C.g * s, C.b * s); this.part.push(...part); }); for (const k of I) this.index.push(first + k); return this;
  }
  /** A ready-made geometry. */
  add(g, { color = '#ffffff', part = [1, 0, 0, 0], matrix = new THREE.Matrix4(), shade = null } = {}) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), first = this.at.length / 3, q = V(); N3.getNormalMatrix(matrix); C.set(color); for (let i = 0; i < p.count; i += 1) { q.fromBufferAttribute(p, i).applyMatrix4(matrix); const s = shade ? shade(q) : 1; this.at.push(q.x, q.y, q.z); q.fromBufferAttribute(n, i).applyMatrix3(N3).normalize(); this.normal.push(q.x, q.y, q.z); this.color.push(C.r * s, C.g * s, C.b * s); this.part.push(...part); }
    const idx = g.index; for (let i = 0; i < (idx ? idx.count : p.count); i += 1) this.index.push(first + (idx ? idx.getX(i) : i)); g.dispose(); return this;
  }
  /** A box with rounded edges whose middle is at x, y, z. */
  block(x, y, z, w, h, d, r, how = {}, steps = 2) {
    const n = steps * 4 + 4, ring = []; for (let k = 0; k < 4; k += 1) for (let s = 0; s <= steps; s += 1) { const a = (k + s / (steps || 1)) * (Math.PI / 2); ring.push([(k === 0 || k === 3 ? 1 : -1) * (w / 2 - r) + Math.cos(a) * r, (k < 2 ? 1 : -1) * (h / 2 - r) + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); } ring.push(ring[0]);
    const rows = [[-d / 2, -1], ...Array.from({ length: steps + 1 }, (_, s) => { const a = (s / (steps || 1)) * (Math.PI / 2); return [-d / 2 + r - Math.cos(a) * r, Math.sin(a) - 1]; }), ...Array.from({ length: steps + 1 }, (_, s) => { const a = (1 - s / (steps || 1)) * (Math.PI / 2); return [d / 2 - r + Math.cos(a) * r, Math.sin(a) - 1]; }), [d / 2, -1]], last = rows.length - 1;
    const base = how.matrix ? how.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)) : new THREE.Matrix4().makeTranslation(x, y, z);
    return this.net(last, n, (i, j) => { const [px, py, cx, cy] = ring[Math.min(j, ring.length - 1)], [pz, inn] = rows[i]; if (i === 0 || i === last) return [0, 0, pz]; return [px + cx * r * inn, py + cy * r * inn, pz]; }, { ...how, matrix: base, ring: true });
  }
  /** Something turned on a lathe: [[radius, along] …] round the axis `dir` that goes through `at`. */
  lathe(at, dir, profile, across = 14, how = {}) { const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...dir).normalize()), m = new THREE.Matrix4().compose(V(...at), q, V(1, 1, 1)); if (how.matrix) m.premultiply(how.matrix); return this.net(profile.length - 1, across, (i, j) => { const a = (j / across) * TAU; return [Math.sin(a) * profile[i][0], profile[i][1], Math.cos(a) * profile[i][0]]; }, { ...how, matrix: m, ring: true, flip: true }); }
  /** A bar along some points; `r` a number or a function of 0 to 1. */
  bar(points, r, how = {}, across = 7, steps = null) {
    const line = new THREE.CatmullRomCurve3(points.map((p) => V(...p)), false, 'centripetal'), n = steps ?? (points.length - 1) * 5, T = V(), S = V(), U3 = V(), P = V(), was = V(0.31, 0.2, 0.93); return this.net(n, across, (i, j) => { const k = i / n, a = (j / across) * TAU, w = typeof r === 'number' ? r : r(k); line.getPoint(k, P); line.getTangent(k, T); if (j === 0) { S.crossVectors(T, was).normalize(); U3.crossVectors(S, T).normalize(); was.copy(U3); } return P.clone().addScaledVector(S, Math.cos(a) * w).addScaledVector(U3, Math.sin(a) * w); }, { ...how, ring: true, flip: true });
  }
  /** A ball, stretched. */
  ball(x, y, z, rx, ry = rx, rz = rx, how = {}, n = 8, m = 12) { return this.net(n, m, (i, j) => { const v = (i / n) * Math.PI, a = (j / m) * TAU, s = Math.sin(v); return [x + Math.sin(a) * s * rx, y + Math.cos(v) * ry, z + Math.cos(a) * s * rz]; }, { ...how, ring: true }); }
  /**
   * The shell of a vehicle: cross sections along x, each [x, low, high, half width, corner] (corner: 2 round, 6 nearly square);
   * above `belt` it draws in by the share `lean`.
   */
  shell(rows, { across = 28, belt = 9, lean = 0, top = 1, corner = 4.5, part = [0, 0, 0, 0] } = {}) {
    { const shut = ([x, low, high, , n]) => [x, (low + high) / 2 - 0.001, (low + high) / 2 + 0.001, 0.001, n ?? corner]; rows = [shut(rows[0]), ...rows, shut(rows.at(-1))]; } // both ends are closed
    return this.net(rows.length - 1, across, (i, j) => { const [x, low, high, wide, n = corner] = rows[i], a = (j / across) * TAU + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), y = (low + high) / 2 + Math.sign(s) * Math.abs(s) ** (2 / n) * (high - low) / 2, w = wide * (1 - lean * clamp01((y - belt) / Math.max(0.01, top - belt)) ** 1.2); return [x, y, Math.sign(c) * Math.abs(c) ** (2 / n) * w]; }, { part, ring: true, flip: true });
  }
  done() { return shape(this.at, this.normal, this.index, { color: [this.color, 3], part: [this.part, 4] }); }
}
