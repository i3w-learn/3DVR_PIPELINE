/**
 * The hair of the boy in "My toys" (pitara-munna.js): a round, thick shell that grows from the crown and ends in small tufts, thin at its edge, at the hairline: high
 * over the forehead, down before the ears, round them and low at the neck; over it locks of different length, so that it is soft from every side. Registers nothing.
 */
import { finished } from './finish-kit.js';
import { net, skinAlong } from './jadu-face.js';
import { TAU, clamp01, mix, smooth, some } from './pitara-stuff.js';

const CROWN = new THREE.Vector3(0.04, 1, -0.22).normalize(), H = new THREE.Vector3(), D = new THREE.Vector3(), N = new THREE.Vector3(), S = new THREE.Vector3();
/** How low the hair comes at an angle round the head: 0 is ahead, half a round is behind (as the height of a place on a ball). */
function low(a) { const k = Math.abs(a) / Math.PI, go = (p, q) => smooth((k - p) / (q - p)); return 0.60 - 0.04 * go(0, 0.2) - 0.26 * go(0.19, 0.33) - 0.36 * go(0.32, 0.40) + 0.20 * go(0.42, 0.48) - 0.44 * go(0.53, 0.64) - 0.30 * go(0.64, 0.84); }
/** The way from the crown down to the hairline: `t` 0 to 1 (a little more than 1: over its edge). */
function down(a, t, more = 0) { const y = low(a) - more, r = Math.sqrt(Math.max(0, 1 - y * y)); H.set(Math.sin(a) * r, y, Math.cos(a) * r); const w = Math.acos(Math.max(-1, Math.min(1, CROWN.dot(H)))), s = Math.sin(w); return D.copy(CROWN).multiplyScalar(Math.sin((1 - t) * w) / s).addScaledVector(H, Math.sin(t * w) / s).normalize(); }

/** One lock along places [round the head, how far down (0 crown, 1 hairline), how far over the skin]. */
function lock(f, R, line, wide, thick, color, { steps = 5, sides = 6, more = 0 } = {}) {
  const c = new THREE.CatmullRomCurve3(line.map(([a, t, up]) => { const d = down(a, t, more); return new THREE.Vector3(...skinAlong(f, d.x, d.y, d.z, true)).multiplyScalar(1 + up); }), false, 'centripetal'), F = [];
  for (let i = 0; i <= steps; i += 1) { const t = i / steps, p = c.getPoint(t), d = c.getTangent(t); N.copy(p).normalize(); S.crossVectors(d, N).normalize(); N.crossVectors(S, d).normalize(); F.push({ p, n: N.clone(), s: S.clone(), w: t < 0.30 ? mix(0.55, 1, smooth(t / 0.30)) : mix(1, 0.05, clamp01((t - 0.30) / 0.70) ** 1.5) }); }
  return { geometry: net(steps, sides, (i, j) => { const { p, n, s, w } = F[i], a = (j / sides) * TAU, x = Math.cos(a) * wide * w, h = Math.sin(a) * thick * Math.sqrt(w); return [(p.x + s.x * x + n.x * h) * R, (p.y + s.y * x + n.y * h) * R, (p.z + s.z * x + n.z * h) * R]; }, { ring: true, spread: [wide * R * 4, c.getLength() * R] }), color, shade: [0.82, 1.22], kind: 'hair' };
}

export function baal(who) {
  const { R, spec } = who, f = who.face.f, parts = [], cols = 60, rows = 9, tint = (i) => ['#1c110b', '#21150d', '#190f0a'][Math.floor(some(i, 77) * 2.99)], L = (...q) => parts.push(lock(f, R, ...q));
  // The shell: at its edge fifteen tufts, each of four corners.
  parts.push({ geometry: net(rows, cols, (i, j) => { const a = ((j % cols) / cols) * TAU - Math.PI, t = mix(0.02, 1, (i / rows) ** 0.92), n = Math.floor(j / 4), q = Math.abs(((j % 4) / 4) * 2 - 1), tuft = (0.05 + 0.05 * some(n, 74)) * (1 - q) * smooth((t - 0.6) / 0.4), d = down(a, t, tuft), up = 0.004 + 0.092 * Math.sqrt(Math.max(0, 1 - t ** 7)) + 0.010 * Math.sin(a * 9 + 1) * Math.sin(t * 5) * (1 - t ** 4); return skinAlong(f, d.x, d.y, d.z, true).map((v) => v * R * (1 + up)); }, { ring: true, spread: [R * 6, R * 2] }), color: spec.locks, shade: [0.8, 1.3], kind: 'hair' });
  // Over the forehead: nine locks, a little to one side, each with an end of its own.
  for (let i = 0; i < 9; i += 1) { const k = i / 4 - 1, o = some(i, 71) - 0.5, a = k * 0.92, e = 1.10 + 0.10 * o - 0.05 * Math.abs(k); L([[a * 0.7 + 0.16, 0.16, 0.10], [a * 0.86 + 0.10, 0.50, 0.155], [a + 0.04, 0.84, 0.135], [a - 0.06 + 0.14 * o, e, 0.045]], 0.165, 0.055, tint(i), { more: 0.06 }); }
  // At the sides, over the tops of the ears; behind, in two rows, the lower one down to the neck.
  for (const s of [-1, 1]) for (let i = 0; i < 5; i += 1) { const a = s * (1.05 + i * 0.30), o = some(i + 9 * (s + 1), 72) - 0.5; L([[a * 0.94, 0.14, 0.10], [a, 0.46, 0.145], [a + s * 0.03, 0.80, 0.125], [a + s * (0.02 + 0.10 * o), i < 2 ? 1.02 + 0.10 * o : i < 4 ? 1.16 + 0.12 * o : 1.05, 0.035]], 0.165, 0.050, tint(i + 20)); }
  for (let i = 0; i < 8; i += 1) { const a = Math.PI + (i - 3.5) * 0.255, o = some(i, 75) - 0.5; L([[a, 0.40, 0.098], [a + 0.02, 0.62, 0.128], [a + 0.05 * o, 0.86, 0.098], [a + 0.16 * o, 1.05 + 0.05 * o, 0.018]], 0.155, 0.045, tint(i + 40)); }
  for (let i = 0; i < 7; i += 1) { const a = Math.PI + (i - 3) * 0.37, o = some(i, 76) - 0.5; L([[a, 0.10, 0.098], [a + 0.04, 0.30, 0.150], [a + 0.06 * o, 0.52, 0.142], [a + 0.24 * o, 0.74 + 0.08 * o, 0.108]], 0.170, 0.050, tint(i + 60)); }
  // At the crown a few that never lie down.
  for (let i = 0; i < 5; i += 1) { const a = i * 1.26 + 0.5, o = some(i, 73); L([[a - 0.5, 0.04, 0.09], [a - 0.15, 0.15, 0.17 + 0.05 * o], [a + 0.1, 0.30, 0.19 + 0.07 * o]], 0.115, 0.045, tint(i + 80), { steps: 4 }); }
  const m = finished(parts, { casts: false }); m.material = who.skinOf.meshes[0].material; who.skull.add(m); return m;
}
