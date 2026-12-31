/**
 * The hair of the little brother in "Day and night" (jheel.js): soft broad locks that lie close to his head and grow round from the crown; none stands off.
 * Registers nothing.
 */
import { finished } from './finish-kit.js';
import { net, skinAlong } from './jadu-face.js';
import { TAU, mix, smooth, some } from './jheel-stuff.js';

/** A lock of hair over the skull through some places [x, y, z, how far over the skin]. */
function lock(f, R, line, wide, thick, color, steps = 5, sides = 5) {
  const N = new THREE.Vector3(), S = new THREE.Vector3(), curve = new THREE.CatmullRomCurve3(line.map(([x, y, z, up]) => { const l = Math.hypot(x, y, z); return new THREE.Vector3(...skinAlong(f, x / l, y / l, z / l, true)).multiplyScalar(1 + up); })), frames = [];
  for (let i = 0; i <= steps; i += 1) { const t = i / steps, p = curve.getPoint(t), d = curve.getTangent(t); N.copy(p).normalize(); S.crossVectors(d, N).normalize(); N.crossVectors(S, d).normalize(); frames.push({ p, n: N.clone(), s: S.clone(), w: t < 0.35 ? mix(0.6, 1, smooth(t / 0.35)) : mix(1, 0.16, smooth((t - 0.35) / 0.65)) }); }
  return { geometry: net(steps, sides, (i, j) => { const { p, n, s, w } = frames[i], a = (j / sides) * TAU, c = Math.cos(a) * wide * w, h = Math.sin(a) * thick * Math.sqrt(w); return [(p.x + s.x * c + n.x * h) * R, (p.y + s.y * c + n.y * h) * R, (p.z + s.z * c + n.z * h) * R]; }, { ring: true, spread: [wide * R * 4, curve.getLength() * R] }), color, shade: [0.82, 1.22], kind: 'hair' };
}
export function thatch(who) {
  const { R, spec } = who, f = who.face.f, parts = [], L = (line, w, h) => parts.push(lock(f, R, line, w, h, spec.locks));
  // Over the forehead, combed a little to one side.
  for (let i = 0; i < 9; i += 1) { const k = i / 4 - 1, x = 0.74 * k, odd = some(i, 171) - 0.5, y = 0.43 + 0.05 * odd - 0.06 * Math.abs(k); L([[x * 0.4 + 0.08, 0.96, -0.02, 0.045], [x * 0.8 + 0.08, 0.84, 0.5, 0.10], [x * 1.0 - 0.02, y + 0.2, 0.8 - 0.25 * Math.abs(k), 0.095], [x * 1.04 - 0.08, y - 0.01, 0.84 - 0.3 * Math.abs(k), 0.04]], 0.17, 0.05); }
  // The sides and the back, over the tops of the ears; and the crown, lying flat.
  for (const s of [-1, 1]) for (let i = 0; i < 5; i += 1) { const a = 0.45 - i * 0.42, o = some(i + 9 * (s + 1), 172) - 0.5; L([[s * 0.35, 0.92, a * 0.5, 0.06], [s * 0.78, 0.62, a * 0.9, 0.12], [s * 0.97, 0.26 + 0.08 * o, a, 0.09], [s * 0.98, 0.02 + 0.08 * o - 0.05 * i, a - 0.06, 0.04]], 0.18, 0.05); }
  for (let i = 0; i < 8; i += 1) { const a = i * 0.785 + 0.3; L([[0.08 * Math.cos(a), 1, -0.25 + 0.08 * Math.sin(a), 0.06], [0.36 * Math.cos(a + 0.25), 0.94, -0.22 + 0.36 * Math.sin(a + 0.25), 0.085], [0.7 * Math.cos(a + 0.55), 0.74, -0.2 + 0.66 * Math.sin(a + 0.55), 0.045]], 0.2, 0.045); }
  const m = finished(parts, { casts: false }); m.material = who.skinOf.meshes[0].material; who.skull.add(m); return m;
}
