/**
 * Finer work on the two people of "Safe on the road" than their kit gives them: the old
 * man's thin white hair, brushed back in many soft locks and standing out a little over his ears, and
 * the kurta drawn in under his jacket so that no thread of it comes through.
 */
import { finished, prints } from './finish-kit.js';
import { net, skinAlong, skinAt } from './jadu-face.js';
import { TAU, mix, smooth, some } from './sadak-stuff.js';

/** A lock of hair over the skull through some places [x, y, z, how far over the skin]: `wide` and `thick` as parts of the head, running out to a point. */
export function lock(f, R, line, wide, thick, color, { steps = 5, sides = 5, end = 0.06, shade = [0.86, 1.12] } = {}) {
  const N = new THREE.Vector3(), S = new THREE.Vector3(), curve = new THREE.CatmullRomCurve3(line.map(([x, y, z, up]) => { const l = Math.hypot(x, y, z); return new THREE.Vector3(...skinAlong(f, x / l, y / l, z / l, true)).multiplyScalar(1 + up); })), frames = [];
  for (let i = 0; i <= steps; i += 1) { const t = i / steps, p = curve.getPoint(t), d = curve.getTangent(t); N.copy(p).normalize(); S.crossVectors(d, N).normalize(); N.crossVectors(S, d).normalize(); frames.push({ p, n: N.clone(), s: S.clone(), w: t < 0.3 ? mix(0.45, 1, smooth(t / 0.3)) : mix(1, end, smooth((t - 0.3) / 0.7)) }); }
  return { geometry: net(steps, sides, (i, j) => { const { p, n, s, w } = frames[i], a = (j / sides) * TAU, c = Math.cos(a) * wide * w, h = Math.sin(a) * thick * Math.sqrt(w); return [(p.x + s.x * c + n.x * h) * R, (p.y + s.y * c + n.y * h) * R, (p.z + s.z * c + n.z * h) * R]; }, { ring: true, spread: [wide * R * 4, curve.getLength() * R] }), color, shade, kind: 'hair' };
}

/** A thin lock: a strand of hair with three sides, bright at its tip; many of them lie over one another like roof thatch, so no edge is seen. */
const fine = (f, R, line, wide, thick, color, how = {}) => lock(f, R, line, wide, thick, color, { steps: 4, sides: 3, end: 0.04, shade: [0.78, 1.16], ...how });

/**
 * White hair, brushed back from a high forehead, full over the ears and down to the nape: under it lies one thin shell of the same
 * white, so that no skin shines through, and all its edges are hidden by locks that run out over them.
 */
export function silver(who) {
  const { R, spec } = who, f = who.face.f, parts = [], tones = ['#eef0f4', '#dfe3ea', '#f7f7f8', '#cfd5de', '#e7eaef'], F = (line, w, h, i, how) => parts.push(fine(f, R, line, w, h, tones[i % 5], how));
  // The shell: from the top down to the ears and the nape, and free before them.
  parts.push({ geometry: net(7, 18, (i, j) => { const a = (j / 18) * TAU, front = Math.cos(a), low = mix(-0.5, 0.93, smooth((front + 0.32) / 0.62)), y = mix(1, low, i / 7), q = Math.sqrt(Math.max(0, 1 - y * y)); return skinAlong(f, Math.sin(a) * q, y, front * q, true).map((v) => v * R * 1.026); }, { ring: true, spread: [R * 2, R] }), color: '#d8dde5', shade: [0.86, 1.04], kind: 'hair' });
  // Over the top, in three rows from the forehead to the crown, each lock with its own small wave.
  for (let row = 0; row < 3; row += 1) { const n = [21, 14, 11][row]; for (let i = 0; i < n; i += 1) { const k = (i / (n - 1)) * 2 - 1, o = some(i + 40 * row, 31) - 0.5, q = some(i + 40 * row, 37) - 0.5, x = (0.7 - 0.06 * row) * k + 0.03 * o, z = 0.60 - 0.2 * k * k - 0.42 * row + 0.05 * q * (row ? 1 : 1.6), y = (v, w) => Math.sqrt(Math.max(0.04, 1 - v * v - w * w)); F([[x, y(x, z), z, row ? 0.05 : 0.006], [x + 0.05 * o, y(x, z - 0.16), z - 0.16, 0.085 + 0.035 * q], [x * 0.98 + 0.07 * q, y(x, z - 0.46), z - 0.46, 0.075], [x * 0.94 + 0.05 * o, y(x * 0.94, z - 0.74), z - 0.74, 0.03]], (row ? 0.075 : 0.062) + 0.02 * q, 0.026, i + row, { end: 0.05 }); } }
  // The sides: swept back over the ears in layers, the ends standing off a little, light as down.
  for (const s of [-1, 1]) for (let i = 0; i < 21; i += 1) { const row = i % 7, late = Math.floor(i / 7), o = some(i + 30 * (s + 1), 33) - 0.5, q = some(i + 30 * (s + 1), 34) - 0.5, y = 0.66 - 0.115 * row, z0 = 0.50 - 0.05 * row - 0.25 * late + 0.09 * q; F([[s * 0.76, y + 0.1, z0, late ? 0.045 : 0.006], [s * 0.9, y + 0.05 + 0.05 * o, z0 - 0.15, 0.082 + 0.02 * late], [s * 0.95, y - 0.03, z0 - 0.33, 0.115 + 0.05 * o], [s * 0.86, y - 0.1 + 0.08 * q, z0 - 0.56, 0.12 + 0.07 * q]], 0.07, 0.03, i, { end: 0.03 }); }
  // A sideburn before each ear, and the nape.
  for (const s of [-1, 1]) for (let i = 0; i < 7; i += 1) { const o = some(i, 41 + s) - 0.5; F([[s * 0.87, 0.42 - 0.03 * i, 0.40 - 0.055 * i, 0.012], [s * 0.94, 0.18 + 0.04 * o, 0.32 - 0.05 * i, 0.055], [s * 0.965, -0.09 - 0.12 * o, 0.23 - 0.035 * i, 0.028]], 0.046, 0.02, i, { steps: 3 }); }
  for (let i = 0; i < 26; i += 1) { const row = i % 2, a = Math.PI + ((i % 13) / 6 - 1 + 0.07 * row) * 1.2, o = some(i, 35) - 0.5, q = some(i, 36) - 0.5, y = 0.32 - 0.36 * row; F([[Math.sin(a) * 0.9, y, Math.cos(a) * 0.9, 0.03], [Math.sin(a + 0.05 * o), y - 0.2, Math.cos(a + 0.05 * o), 0.085], [Math.sin(a + 0.1 * o) * 0.94, y - 0.42, Math.cos(a + 0.1 * o) * 0.94, 0.07], [Math.sin(a + 0.14 * q) * 0.82, y - 0.62 + 0.08 * o, Math.cos(a + 0.14 * q) * 0.82, 0.045 + 0.05 * q]], 0.088, 0.03, i, { end: 0.03 }); }
  const m = finished(parts, { casts: false }); m.material = who.skinOf.meshes[0].material; who.skull.add(m); return m;
}

/**
 * A moustache of real hair: two sides, each of many locks that start under the nose and sweep out and down over the lip, their ends free.
 * Each side hangs on its own small joint and goes with its corner of the mouth (`follow`). The brows likewise: bushy and white, on the joints of the kit.
 */
export function whiskers(who) {
  const { R, face } = who, { f } = face, m = f.mouthY, made = [], tones = ['#f3f4f6', '#e2e6ec', '#ffffff', '#d3d9e1'], skin = who.skinOf.meshes[0].material, hang = (on, parts) => { const g = finished(parts, { casts: false }); g.material = skin; on.add(g); made.push(g); return g; };
  who.whiskers = [-1, 1].map((s) => {
    const joint = new THREE.Group(), at = [s * 0.05, m + 0.18], z0 = skinAt(f, at[0], at[1]); joint.position.set(at[0] * R, at[1] * R, z0 * R); joint.userData = { home: joint.position.clone(), s }; who.skull.add(joint); const parts = [];
    for (let i = 0; i < 23; i += 1) {
      const row = i % 3, k = i / 22, o = some(i, 51 + s) - 0.5, q = some(i, 57 + s) - 0.5, x0 = -0.012 + 0.15 * k, y0 = m + 0.232 - 0.02 * row - 0.03 * k, long = 0.07 + 0.19 * k, down = 0.215 - 0.075 * k, over = 0.062 - 0.014 * row, P = [[x0, y0, 0.004], [x0 + long * 0.3, y0 - down * 0.24 + 0.012 * o, over], [x0 + long * 0.74, y0 - down * 0.66 + 0.02 * o, over * 0.95], [x0 + long * (1.08 + 0.25 * q), y0 - down * (0.98 + 0.3 * o) + 0.03 * k, 0.018 + 0.012 * q]];
      const curve = new THREE.CatmullRomCurve3(P.map(([x, y, up]) => new THREE.Vector3(s * x - at[0], y - at[1], skinAt(f, s * x, y) + up - z0))), w = 0.026 + 0.004 * q, T = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(0, 0, 1);
      parts.push({ geometry: net(4, 4, (a, b) => { const t = a / 4, p = curve.getPoint(t), c = (b / 4) * TAU, wide = w * (t < 0.3 ? mix(0.55, 1, t / 0.3) : mix(1, 0.08, smooth((t - 0.3) / 0.7))); curve.getTangent(t, T); S.crossVectors(T, N).normalize(); return [(p.x + S.x * Math.cos(c) * wide) * R, (p.y + S.y * Math.cos(c) * wide) * R, (p.z + Math.sin(c) * wide * 0.62) * R]; }, { ring: true, spread: [0.02, 0.05] }), color: tones[i % 4], shade: [0.8, 1.12], kind: 'hair' });
    }
    hang(joint, parts); return joint;
  });
  face.brows.forEach((joint, n) => {
    const s = n ? 1 : -1, bx = s * (f.eyeX + 0.01), by = f.browY + f.eyeY, z0 = skinAt(f, bx, by), parts = []; for (let i = 0; i < 13; i += 1) {
      const k = i / 12, o = some(i, 61 + s) - 0.5, q = some(i, 67 + s) - 0.5, x0 = mix(-0.17, 0.15, k), y = (x) => 0.05 * (1 - ((x + 0.03) / 0.2) ** 2) - 0.03 - 0.06 * Math.max(0, x), long = 0.115 + 0.03 * q, x1 = x0 + long, P = [[x0, y(x0) - 0.022 + 0.03 * (i % 3) * 0.5, 0.004], [mix(x0, x1, 0.5), y(x0) + 0.012 + 0.02 * o, 0.05], [x1, y(x1) + 0.006 + 0.03 * o, 0.034 + 0.02 * q]];
      const curve = new THREE.CatmullRomCurve3(P.map(([x, yy, up]) => new THREE.Vector3(s * x, yy, skinAt(f, bx + s * x, by + yy) - z0 + up))), T = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(0, 0, 1);
      parts.push({ geometry: net(3, 3, (a, b) => { const t = a / 3, p = curve.getPoint(t), c = (b / 3) * TAU, wide = 0.021 * (t < 0.34 ? 0.8 : mix(1, 0.1, smooth((t - 0.34) / 0.66))); curve.getTangent(t, T); S.crossVectors(T, N).normalize(); return [(p.x + S.x * Math.cos(c) * wide) * R, (p.y + S.y * Math.cos(c) * wide) * R, (p.z + Math.sin(c) * wide * 0.7) * R]; }, { ring: true, spread: [0.02, 0.04] }), color: tones[i % 4], shade: [0.82, 1.1], kind: 'hair' });
    } hang(joint, parts);
  });
  return made;
}
/** Once a frame, when the face is as it is: each side of the moustache goes with its corner of the mouth, and lifts in a smile. */
export function follow(who) {
  const { now, f } = who.face; if (!now) return; const { R } = who; for (const j of who.whiskers) { const { home, s } = j.userData; j.position.set(home.x + s * 0.25 * now.out * R, home.y + (0.26 * now.up + 0.3 * Math.max(0, now.top + 0.05)) * R, home.z + 0.01 * now.jaw * R); j.rotation.set(-0.12 * now.jaw, 0, s * (0.42 * now.up - 0.15 * now.top)); } void f;
}

/** The face of a kind old man, drawn as soft shades over the skin: folds of smiling from the nose to the mouth, crow's feet, soft bags under the eyes, two lines on the forehead; beside every fold a paler ridge, so that it is a fold and not a stripe. */
{
  const ease = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, bell = (x, y, w, h = w) => Math.exp(-((x / w) ** 2 + (y / h) ** 2)), pink = [0.90, 0.40, 0.31], deep = [0.47, 0.22, 0.12], pale = [1.0, 0.84, 0.66];
  /** How far a dot is from a line through some places, and on which side: [distance, how far along]. */
  const from = (list) => { const c = new THREE.CatmullRomCurve3(list.map(([x, y]) => new THREE.Vector3(x, y, 0))), P = Array.from({ length: 17 }, (_, i) => c.getPoint(i / 16)); return (x, y) => { let best = 9, side = 0, along = 0; for (let i = 0; i < 16; i += 1) { const a = P[i], b = P[i + 1], ex = b.x - a.x, ey = b.y - a.y, k = Math.min(1, Math.max(0, ((x - a.x) * ex + (y - a.y) * ey) / (ex * ex + ey * ey))), dx = x - a.x - ex * k, dy = y - a.y - ey * k, d = Math.hypot(dx, dy); if (d < best) { best = d; side = Math.sign(ex * dy - ey * dx); along = (i + k) / 16; } } return [best, side, along]; }; };
  const FOLDS = [ // the line, how wide, how deep, on which side its pale ridge lies
    [from([[0.135, -0.165], [0.235, -0.225], [0.315, -0.34], [0.345, -0.47], [0.335, -0.575]]), 0.02, 0.62, 1], [from([[0.40, -0.66], [0.43, -0.58], [0.415, -0.50]]), 0.016, 0.22, 1],
    [from([[0.205, -0.165], [0.30, -0.245], [0.42, -0.255], [0.53, -0.185]]), 0.018, 0.40, 1], [from([[0.215, -0.215], [0.31, -0.305], [0.43, -0.32], [0.55, -0.235]]), 0.022, 0.20, 1],
    [from([[0.60, 0.035], [0.67, 0.065], [0.745, 0.12]]), 0.012, 0.42, 1], [from([[0.612, -0.02], [0.69, -0.018], [0.775, 0.012]]), 0.012, 0.44, 1], [from([[0.605, -0.075], [0.675, -0.105], [0.75, -0.115]]), 0.012, 0.36, 1],
    [from([[-0.36, 0.475], [-0.18, 0.515], [0, 0.50], [0.18, 0.515], [0.36, 0.475]]), 0.015, 0.30, 1], [from([[-0.42, 0.585], [-0.2, 0.625], [0, 0.61], [0.2, 0.625], [0.42, 0.585]]), 0.015, 0.22, 1], [from([[0.035, 0.2], [0.05, 0.26], [0.042, 0.33]]), 0.012, 0.26, 1],
  ];
  prints({ sadakGrandpa: (u, v) => {
    const x = (u * 2 - 1) * 0.92, y = (v * 2 - 1) * 0.92, X = Math.abs(x); let c = pink, a = 0; const lay = (color, k) => { if (k <= 0.002) return; const all = a + k * (1 - a); c = c.map((w, i) => w + (color[i] - w) * (k / all)); a = all; };
    lay(pink, 0.3 * bell(X - 0.50, y + 0.24, 0.2, 0.14)); lay(pink, 0.26 * bell(x, y + 0.2, 0.1, 0.08)); // cheeks and the tip of the nose
    lay(deep, 0.2 * bell(X - 0.34, y - 0.13, 0.2, 0.06)); lay(deep, 0.16 * bell(X - 0.16, y + 0.06, 0.05, 0.14)); lay(deep, 0.36 * ease(-0.62, -0.98, y - 0.12 * X * X)); lay(deep, 0.2 * ease(0.62, 0.92, X)); lay(deep, 0.14 * bell(X - 0.6, y + 0.44, 0.13, 0.12)); // form: temples, sockets, under the cheek bones, the chin
    lay(deep, 0.36 * bell(x, y + 0.295, 0.12, 0.03)); lay(deep, 0.6 * bell(X - 0.043, y + 0.272, 0.022, 0.013)); lay(deep, 0.3 * bell(X - 0.115, y + 0.22, 0.016, 0.04)); lay(deep, 0.26 * bell(x, y + 0.655, 0.1, 0.026));
    for (const [line, w, k, r] of FOLDS) { const own = line === FOLDS[7][0] || line === FOLDS[8][0] ? x : X, [d, side, along] = line(own, y), ends = Math.min(1, Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, along))) * 1.7); if (d < w * 5) { lay(deep, k * ends * Math.exp(-((d / w) ** 2))); lay(pale, 0.42 * k * ends * Math.exp(-(((d - w * 1.9) / (w * 1.1)) ** 2)) * (side * r > 0 ? 1 : 0.25)); } }
    lay(pale, 0.16 * bell(X - 0.4, y + 0.215, 0.1, 0.025)); // the soft bags catch a little light
    for (const [px, py, r] of [[0.52, 0.42, 0.016], [-0.58, 0.3, 0.02], [0.62, 0.24, 0.012], [-0.44, 0.56, 0.013]]) lay(deep, 0.2 * bell(x - px, y - py, r)); // a few spots of age
    return [...c, a];
  } });
}
/** His neck: from inside the collar up into the head, so that no gap is ever seen between them. */
export function neck(who, skinColor) {
  const T = who.torso, m = finished([{ geometry: net(6, 12, (i, j) => { const a = (j / 12) * TAU, k = i / 6, r = mix(0.092, 0.074, smooth(k * 1.6)) + 0.006 * Math.max(0, Math.cos(a * 2)) * (1 - k); return [Math.sin(a) * r * 1.04, mix(T - 0.035, T + 0.115, k), Math.cos(a) * r - 0.012 + 0.014 * k]; }, { ring: true, spread: [0.3, 0.15] }), color: skinColor, shade: [0.72, 0.9], kind: 'skin' }], { casts: false }); m.material = who.skinOf.meshes[0].material; who.body.add(m); return m;
}

/** The kurta under the sleeveless jacket: drawn in to the body wherever the jacket covers it. */
export function underJacket(who) {
  const top = new THREE.Color(who.spec.top), bone = who.skinOf.skeleton.bones.indexOf(who.body), L = who.leg, T = who.torso;
  for (const { geometry: g } of who.skinOf.meshes) {
    const p = g.getAttribute('position'), c = g.getAttribute('color'), b = g.getAttribute('skinIndex'); for (let i = 0; i < p.count; i += 1) {
      if (b.getX(i) !== bone) continue; const y = p.getY(i) - L, r = c.getX(i); if (y < T * 0.1 || y > T * 1.02 || Math.abs(c.getY(i) / r - top.g / top.r) > 0.05 || Math.abs(c.getZ(i) / r - top.b / top.r) > 0.06) continue;
      const a = Math.abs(Math.atan2(p.getX(i), p.getZ(i) / 0.88)); if (a < 0.42) continue; const k = 1 - 0.1 * smooth((a - 0.42) / 0.12) * smooth((y - T * 0.1) / (T * 0.08)); p.setXYZ(i, p.getX(i) * k, p.getY(i) - 0.012 * smooth((y - T * 0.8) / (T * 0.15)), p.getZ(i) * k);
    } p.needsUpdate = true;
  }
}
