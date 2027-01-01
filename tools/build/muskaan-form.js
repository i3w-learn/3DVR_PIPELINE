/**
 * The shape of a head in "Our teeth" (app/src/builders/muskaan*.js), as numbers: one way to build a head, eight people.
 *
 * One unit is about half the width of a head. The middle (0, 0, 0) lies between the eyes, a little behind them; +x is to THEIR left, y up, z out of the
 * face. `headForm(P)` takes what is this person's own (muskaan-people.js) and gives: `solid(S)`, the distance to the skin while the face does `S`;
 * `eyeRing` and `mouthRing`, where the skin round an eye and round the mouth lies in rings; the brow, the line where the hair begins, the painted sheet.
 * muskaan-heads.js makes the nets, muskaan-skin.js paints them, muskaan-hair.js lays the hair on them: all ask here, so that they fit.
 */
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); }, ramp = (a, b, x) => smooth((x - a) / (b - a));
export const len = Math.hypot, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a) => { const l = len(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const lerp3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const hash = (x, y, z) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Soft clouds, 0 to 1. */
export const noise = (x, y, z = 0) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = smooth(x - i), b = smooth(y - j), c = smooth(z - k), v = (p, q, r) => hash(i + p, j + q, k + r), f = (r) => mix(mix(v(0, 0, r), v(1, 0, r), a), mix(v(0, 1, r), v(1, 1, r), a), b); return mix(f(0), f(1), c); };
/** The same throw of the dice each time. */
export const dice = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

/** Two solids melt into one over `k`; `cut` takes the second out of the first. */
export const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, cut = (a, b, k) => -melt(-a, b, k);
export const egg = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = Math.sqrt(a * a + b * b + d * d), k1 = Math.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2); return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1; };
export const limb = (x, y, z, a, b, ra, rb) => { const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp01((px * vx + py * vy + pz * vz) / (vx * vx + vy * vy + vz * vz)); return Math.sqrt((px - vx * t) ** 2 + (py - vy * t) ** 2 + (pz - vz * t) ** 2) - (ra + (rb - ra) * t); };
/** An egg with flatter sides: `n` 2 is an egg, more is nearer to a pillow. */
export const pillow = (x, y, z, c, r, n) => { const a = Math.abs(x - c[0]) / r[0] + 1e-6, b = Math.abs(y - c[1]) / r[1] + 1e-6, d = Math.abs(z - c[2]) / r[2] + 1e-6, s = a ** n + b ** n + d ** n, f = s ** (1 / n), g = s ** (1 / n - 1), q = Math.sqrt((g * a ** (n - 1) / r[0]) ** 2 + (g * b ** (n - 1) / r[1]) ** 2 + (g * d ** (n - 1) / r[2]) ** 2); return (f - 1) / Math.max(q, 1e-6); };
export const slope = (f, [x, y, z], e = 0.0025) => unit([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]);
/** The skin at a place seen from before (`from`: where to begin to look). */
export const front = (f, x, y, from = 1.35) => { let z = from; for (let i = 0; i < 180; i += 1) { const d = f(x, y, z); if (d < 0.0004) break; z -= Math.max(0.0004, d * 0.7); if (z < -0.6) break; } return z; };
export const O = [0, -0.05, -0.05];
/** The skin along a line out of the middle of the head. */
export const outward = (f, d, o = O, far = 2.4) => { let a = far; for (let i = 0; i < 240; i += 1) { const q = f(o[0] + d[0] * a, o[1] + d[1] * a, o[2] + d[2] * a); if (q < 0.0004) break; a -= Math.max(0.0004, q * 0.7); } return add(o, d, a); };
/** Put a place that is near the skin onto it. */
export const settle = (f, p, many = 7) => { let q = p; for (let i = 0; i < many; i += 1) { const d = f(...q); if (Math.abs(d) < 0.0002) break; q = add(q, slope(f, q), -d * 0.95); } return q; };

/** The flat sheet the face is painted on: rings round the line straight out of the face, wider in the middle. Gives u and v, 0 to 1. */
const WIDE = 134, bend = (a) => a / (1 + a / 120), FULL = bend(WIDE);
export const angles = (p, o = O) => { const d = unit(sub(p, o)), a = (Math.acos(clamp(d[2], -1, 1)) * 180) / Math.PI, l = len(d[0], d[1]) || 1; return [(a * d[0]) / l, (a * d[1]) / l]; };
export const onSheet = (p) => { const [X, Y] = angles(p), a = len(X, Y) || 1e-9, k = Math.min(bend(a), 0.985 * FULL) / FULL / a; return [0.5 + 0.5 * X * k, 0.5 + 0.5 * Y * k]; };
export const offSheet = (u, v) => { const x = u * 2 - 1, y = v * 2 - 1, r = len(x, y) || 1e-9, b = r * FULL, a = b / (1 - b / 120), t = (a * Math.PI) / 180, s = Math.sin(t) / r; return { angle: a, dir: [x * s, y * s, Math.cos(t)] }; };

/** The child's head: what a person does not say about himself is as here. Each part of the skull is [x, y, z, half width, half height, half depth]. */
export const CHILD = {
  skull: [0, 0.27, -0.19, 0.865, 0.85, 0.95], fore: [0, 0.33, 0.14, 0.74, 0.54, 0.6], face: [0, -0.2, 0.05, 0.755, 0.7, 0.7], square: 2.3, narrow: 0.17,
  cheek: [0.385, -0.36, 0.415, 0.285, 0.29, 0.315], jaw: [0, -0.46, 0.2, 0.61, 0.455, 0.56], chin: [0, -0.745, 0.5, 0.21, 0.135, 0.19], muzzle: [0, -0.55, 0.545, 0.27, 0.2, 0.25],
  hollow: [0.31, 0, 0.98, 0.2, 0.17, 0.2], corner: null, ridge: null, bone: null, folds: [],
  nose: { top: [0, 0, 0.632, 0.066], low: [0, -0.22, 0.775, 0.066], soft: 0.13, ball: [0, -0.256, 0.815, 0.095, 0.085, 0.092], wing: [0.098, -0.282, 0.75, 0.052, 0.048, 0.066], hole: [0.047, -0.36, 0.815, 0.022, 0.014, 0.028] },
  eye: { at: [0.332, 0, 0.52], ball: 0.262, lid: 0.02, out: 0.2, in: 0.196, tilt: 0.026, up: 0.143, down: 0.092, fold: 1 },
  mouth: { y: -0.545, w: 0.18, cy: 0.018, upper: 1, lower: 1, teeth: 1 },
  brow: { from: 0.155, to: 0.545, y: 0.292, arch: 0.078, half: 0.031, fall: 0.012 },
  hair: { high: 0, temple: 0 }, ear: { at: [0.8, -0.075, -0.1], tall: 0.262, wide: 0.158 },
};
const over = (a, b) => { if (b === undefined) return a; if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(b) && !Array.isArray(a)) { const out = { ...a }; for (const n of Object.keys(b)) out[n] = over(a[n], b[n]); return out; } return b; };

export const LIDS = 11, LIPS = 13;
const OPEN_UP = [0, 0, 0.09, 0.19, 0.265, 0.3, 0.345, 0.48, 0.66, 0.83, 1], SHUT_UP = [0, 0, 0.055, 0.26, 0.47, 0.54, 0.6, 0.71, 0.82, 0.92, 1], LOW = [0, 0, 0.09, 0.2, 0.32, 0.45, 0.58, 0.7, 0.81, 0.91, 1];

export function headForm(own = {}) {
  const P = over(CHILD, own), EYE = P.eye, at = (l) => [l.slice(0, 3), l.slice(3)], M0 = P.mouth, dropMouth = M0.y - CHILD.mouth.y, big = EYE.ball / 0.262, NY = P.nose.ball[1] / -0.256;
  /** Everything a face can do; what is not said is at rest. */
  const REST = { lid: 'open', half: false, wide: 0, jaw: 0, cheek: 0, puff: 0, brow: 0, browIn: 0, mouth: { w: M0.w, cy: M0.cy, up: -0.006, lo: -0.006, pu: 1, pl: 1, hu: 1, hl: 1, pout: 0 } };
  const [skC, skR] = at(P.skull), [foC, foR] = at(P.fore), [faC, faR] = at(P.face), [hoC, hoR] = at(P.hollow), N = P.nose, ch = P.cheek, jw = P.jaw, cn = P.chin, mz = P.muzzle;
  function solid(S = REST) {
    const J = S.jaw, C = S.cheek, B = S.puff;
    return (X, y, z) => {
      if (P.tooth) { /* the little tooth: a broad crown with four round hills on top, a soft waist, two short feet (its roots); round cheeks, no nose */
        const ax = Math.abs(X), v = clamp01((y + 1.1) / 1.9), w = mix(0.80, 0.98, smooth(v)), hill = 0.17 * (Math.exp(-(((ax - 0.46) / 0.3) ** 2) - (((z - 0.32) / 0.32) ** 2)) + 0.9 * Math.exp(-(((ax - 0.46) / 0.3) ** 2) - (((z + 0.36) / 0.32) ** 2))) * smooth((y - 0.2) / 0.5);
        let d = pillow(ax / w, y - hill, z / mix(0.86, 1, v), [0, -0.14 - 0.12 * J, 0], [0.98, 0.98 + 0.12 * J, 0.80], 2.7) * 0.86; d = melt(d, limb(ax, y, z, [0.46, -0.85 - 0.1 * J, -0.02], [0.44, -1.36 - 0.06 * J, 0.0], 0.33, 0.255), 0.22); d = cut(d, egg(ax, y, z, [0, -1.42, 0], [0.18, 0.34, 0.8]), 0.16);
        d = melt(d, egg(ax, y, z, [0.52 + 0.012 * C, -0.38 + 0.07 * C, 0.56 + 0.02 * C + 0.03 * B], [0.22 + 0.02 * C + 0.04 * B, 0.2 + 0.03 * B, 0.2 + 0.03 * C]), 0.34); return melt(d, egg(ax, y, z, [0, mz[1] - 0.5 * J, 0.58], [0.3, 0.2, 0.2]), 0.2);
      }
      const x = Math.abs(X), nar = 1 - P.narrow * smooth((-0.2 - y) / 0.8);
      // The skull, high and round behind; the forehead.
      let d = melt(egg(x, y, z, skC, skR), egg(x, y, z, foC, foR), 0.2);
      // The face, narrower to the chin.
      d = melt(d, pillow(x / nar, y, z, [faC[0], faC[1] - 0.4 * J, faC[2]], [faR[0], faR[1] + 0.45 * J, faR[2]], P.square) * 0.92, 0.16);
      // A man's brow, and the bone under the eye of a grown-up.
      if (P.ridge) d = melt(d, limb(x, y, z, [0.1, P.ridge[0], P.ridge[1]], [0.44, P.ridge[0] - 0.02, P.ridge[1] - 0.13], P.ridge[2], P.ridge[2] * 0.8), 0.12);
      if (P.bone) d = melt(d, egg(x, y, z, P.bone.slice(0, 3), P.bone.slice(3)), 0.16);
      // Cheeks; in a smile they go up and forward.
      d = melt(d, egg(x, y, z, [ch[0] + 0.012 * C, ch[1] + 0.06 * C, ch[2] + 0.02 * C + 0.03 * B], [ch[3] + 0.012 * C + 0.04 * B, ch[4] + 0.03 * B, ch[5] + 0.02 * C + 0.03 * B]), 0.17);
      // The round of the jaw from cheek to cheek, its corners, and the chin.
      d = melt(d, egg(x, y, z, [jw[0], jw[1] - 0.6 * J, jw[2] - 0.05 * J], jw.slice(3)), 0.16);
      if (P.corner) d = melt(d, egg(x, y, z, [P.corner[0], P.corner[1] - 0.5 * J, P.corner[2]], P.corner.slice(3)), 0.2);
      d = melt(d, egg(x, y, z, [cn[0], cn[1] - J, cn[2] - 0.22 * J], cn.slice(3)), 0.2);
      d = melt(d, egg(x, y, z, [mz[0], mz[1] - 0.45 * J, mz[2]], mz.slice(3)), 0.14);
      // The eyes lie in shallow hollows.
      d = cut(d, egg(x, y, z, hoC, hoR), 0.2);
      // The nose.
      d = melt(d, limb(x, y, z, N.top.slice(0, 3), N.low.slice(0, 3), N.top[3], N.low[3]), N.soft);
      d = melt(d, egg(x, y, z, N.ball.slice(0, 3), N.ball.slice(3)), 0.07);
      d = melt(d, egg(x, y, z, N.wing.slice(0, 3), N.wing.slice(3)), 0.055);
      d = cut(d, egg(x, y, z, N.hole.slice(0, 3), N.hole.slice(3)), 0.06);
      // Soft folds of age: shallow valleys along a line; a laugh makes them deeper.
      for (const f of P.folds) d = cut(d, limb(x, y, z, f.a, f.b, f.r, f.r * 0.6), f.k ?? 0.1);
      return d;
    };
  }
  /** The same with the round of the lids on it. */
  const lidded = (S = REST) => { const d = solid(S), [ex, ey, ez] = EYE.at, R = EYE.ball + EYE.lid; return (x, y, z) => melt(d(x, y, z), len(Math.abs(x) - ex, y - ey, z - ez) - R, 0.09); };

  /* ---------------------------------------------------------- the eyelids -- */
  /** The line of a lid's edge at `s` (1 the outer corner, -1 the inner one), measured from the middle of the eye. */
  function edge(s, upper, S = REST) {
    const w = s > 0 ? EYE.out : EYE.in, e = w * s, base = EYE.tilt * s * (s > 0 ? 1 : 0.9), round = (p, q) => (1 - Math.abs(s) ** p) ** q;
    const openU = base + (EYE.up + 0.024 * big * S.wide) * round(2.35, 0.8), openL = base * 0.75 - (EYE.down + 0.008 * S.wide) * round(2.1, 0.86);
    const calm = base - 0.066 * big * round(2, 0.95), glad = base * 0.7 - 0.012 + 0.066 * big * round(2, 1.05), shutAt = S.lid === 'glad' ? glad : calm;
    let f = upper ? openU : openL; if (S.lid !== 'open') f = S.half ? (f + shutAt) / 2 : shutAt; return [e, f];
  }
  /** Ring `r` (0 the edge that lies on the ball ... 10 the outermost) at turn `t`: where it is, seen from before. */
  function eyeRing(r, t, S = REST) {
    const c = Math.cos(t), s0 = Math.sin(t), upper = s0 >= -1e-9, s = Math.sign(c) * Math.abs(c) ** 0.94, [e, f] = edge(s, upper, S), shut = S.lid === 'open' ? 0 : S.half ? 0.5 : 1;
    const k = upper ? mix(OPEN_UP[r], SHUT_UP[r], shut) : LOW[r], outX = c > 0 ? EYE.out + 0.135 * big : EYE.in + 0.066 * big, E = [outX * c, 0.02 + (upper ? EYE.up + 0.177 * big : EYE.down + 0.133 * big) * s0];
    return { x: EYE.at[0] + mix(e, E[0], k), y: EYE.at[1] + mix(f, E[1], k), s, upper, shut, open: Math.abs(s0) };
  }

  /* ------------------------------------------------------------ the mouth -- */
  const bow = (s) => 0.063 * M0.upper * (1 - Math.abs(s) ** 1.8) ** 0.85 * (1 - 0.2 * Math.exp(-((s / 0.15) ** 2))), below = (s) => 0.076 * M0.lower * (1 - Math.min(1, Math.abs(s) * 1.02) ** 2.3) ** 0.9;
  /** The inner edge of a lip and its outer border at `s` (from -1 to 1), seen from before. */
  function lip(s, upper, M) {
    const a = Math.abs(s), y0 = M0.y + M.cy * a ** 1.7, x = M.w * s, open = upper ? M.up * (1 - a ** 2.2) ** (0.75 * M.pu) : M.lo * (1 - a ** 2) ** (0.62 * M.pl), y = y0 + open;
    return { x, y, border: y + (upper ? bow(s) * M.hu : -below(s) * M.hl) };
  }
  /** Ring `r` of the mouth: 0 to 2 lie inside, 3 is where the lips meet, 6 the border of the red, 12 the outermost. */
  function mouthRing(r, t, S = REST) {
    const c = Math.cos(t), s0 = Math.sin(t), upper = s0 >= -1e-9, s = Math.sign(c) * Math.abs(c) ** 0.92, M = S.mouth, l = lip(s, upper, M), wide = M0.w + 0.195, high = Math.min(0.158, (N.ball[1] - N.ball[4] - M0.y) * 0.88), far = [wide * c, M0.y + (upper ? high : 0.262) * s0 + (upper ? 0 : 0.03 * c * c)];
    if (r <= 3) { const k = [0.5, 1.0, 1.08, 1][r]; return { x: l.x * k, y: r === 3 ? l.y : M0.y + (l.y - M0.y) * k + (upper ? 1 : -1) * [0.0, 0.055, 0.03][r] * Math.sqrt(1 - s * s), s, upper, inside: 3 - r }; }
    const k = [0.32, 0.72, 1][r - 4]; if (r <= 6) return { x: l.x, y: mix(l.y, l.border, k), s, upper, red: k };
    const q = r === 7 ? 0.06 : mix(0.06, 1, ((r - 7) / 5) ** 1.1); return { x: mix(l.x * (1 + 0.02 * (1 - q)), far[0], q), y: mix(l.border, far[1], q), s, upper, skin: q };
  }
  /** The mouth as it lies on the painted sheet: a little open, so that both lips have a place of their own. */
  const SHEET = { ...REST, mouth: { ...REST.mouth, up: 0.05, lo: -0.055 } };
  /** What the rest of the face does: how far a place of the resting skin is moved, before it is laid on the new solid. */
  function moved([X, y, z], S) {
    const x = Math.abs(X), g = (cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2) - (((y - cy) / ry) ** 2)), on = ramp(-0.1, 0.35, z); let dx = 0, dy = 0, dz = 0;
    const jaw = ramp(M0.y + 0.075, M0.y - 0.215, y) * (1 - ramp(0.3, 0.72, x)) * on; dy -= S.jaw * jaw; dz -= 0.22 * S.jaw * jaw;
    const up = g(ch[0] + 0.035, ch[1] + 0.02, 0.24, 0.2) * on; dy += 0.052 * S.cheek * up; dx += 0.012 * S.cheek * up; dz += 0.01 * S.cheek * up;
    const M = S.mouth, side = g(M0.w + 0.09, M0.y + 0.02, 0.14, 0.15) * on; dx += 0.62 * (M.w - M0.w) * side; dy += 0.5 * (M.cy - M0.cy) * side;
    const by = P.brow.y + 0.045; dy += 0.075 * S.brow * g(0.34, by, 0.3, 0.13) * on; dy += 0.07 * S.browIn * g(0.15, by - 0.03, 0.13, 0.12) * on; dx -= 0.012 * S.browIn * g(0.17, by - 0.03, 0.12, 0.1) * on;
    dx += 0.02 * S.puff * up; dz += 0.03 * S.puff * up; return [Math.sign(X) * dx, dy, dz];
  }
  /** The middle line of an eyebrow at `k` (0 the inner end, 1 the outer one), and half its height there. */
  const brow = (k) => ({ x: mix(P.brow.from, P.brow.to, k), y: P.brow.y + P.brow.arch * Math.sin(Math.PI * clamp01(k * 0.86 + 0.06)) - P.brow.fall * k, half: P.brow.half * (1 - 0.72 * ramp(0.45, 1, k)) * (0.75 + 0.25 * ramp(0, 0.2, k)) });
  /** How far a place of the head lies behind the line where the hair begins (degrees; below 0 it is bare skin). `t` is 1 over the nose, 0 at the side, below 0 behind the ear. */
  const FROM = unit([0, -0.3, 1]), LOWER = (t) => (5.6 - P.hair.high) * smooth((t + 0.02) / 0.5) - P.hair.temple * Math.exp(-(((t - 0.62) / 0.16) ** 2));
  const hairEdge = (t) => 65.5 - LOWER(t) + 9 * smooth((0.95 - t) / 0.75) - 1.6 * Math.exp(-(((t - 1) / 0.06) ** 2)) + 7 * smooth((0.08 - t) / 0.2) + 40 * smooth((-0.1 - t) / 0.3) + 0.8 * Math.sin(t * 17);
  const hairline = (p) => { const d = unit(sub(p, O)), a = (Math.acos(clamp(dot(d, FROM), -1, 1)) * 180) / Math.PI, turn = Math.atan2(d[1] + 0.29 * d[2], Math.abs(d[0])), t = clamp(turn / (Math.PI / 2), -1, 1); return a - hairEdge(t); };
  const UP = unit([0, 1, 0.3]);
  /** A way out of the head, told as degrees from the face (`a`) and round it (`t`: 90 up, 0 to their left). */
  const polar = (a, t) => { const A = (a * Math.PI) / 180, T = (t * Math.PI) / 180; return [Math.cos(T) * Math.sin(A), FROM[1] * Math.cos(A) + UP[1] * Math.sin(T) * Math.sin(A), FROM[2] * Math.cos(A) + UP[2] * Math.sin(T) * Math.sin(A)]; };
  return { P, EYE, MOUTH: { y: M0.y, wide: M0.w }, REST, SHEET, NY, dropMouth, solid, lidded, edge, eyeRing, lip, mouthRing, moved, brow, LOWER, hairEdge, hairline, polar, FROM, UP };
}
