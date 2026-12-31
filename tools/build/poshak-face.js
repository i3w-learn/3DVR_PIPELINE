#!/usr/bin/env node
/**
 * The faces of "Our clothes" (the two children share one net; mother has her own, longer one), worked out from numbers (no model and no photograph of anybody).
 *
 *   node tools/build/poshak-face.js        writes app/assets/textures/poshak_face.bin
 *
 * Her skin is one net: rings of corners round each eye and round the mouth, so that lids and lips can close all the way, and between them corners
 * that lie close where the shape is small (the nose) and far apart where it is smooth. On the same net lie the lashes, the ears and the milk teeth.
 * What her face can do is worked out here for every corner (`targets`: how far it moves); app/src/builders/poshak-chehra.js only mixes them.
 * The shape itself is in poshak-form.js.
 */
import { writeLists } from './poshak-file.js';
import { EYE, LIDS, LIPS, MOUTH, O, REST, SHEET, TAU, add, angles, clamp, clamp01, cross, dot, eyeRing, front, grown, len, lidded, mix, mouthRing, moved, onSheet, outward, ramp, settle, slope, smooth, sub, unit } from './poshak-form.js';

const face = (more) => ({ ...REST, ...more, mouth: { ...REST.mouth, ...more.mouth } });
/** Each thing her face can do, alone. `half`: the way of a lid over the round ball, half way down. */
export const DOES = {
  shut: { lid: 'calm' }, glad: { lid: 'glad' }, wide: { wide: 1 },
  smile: { cheek: 0.75, mouth: { w: 0.232, cy: 0.058, up: -0.014, lo: -0.014, hu: 0.9, hl: 0.94 } },
  laugh: { cheek: 1, jaw: 0.085, mouth: { w: 0.255, cy: 0.075, up: 0.038, lo: -0.158, pu: 1.1, pl: 0.8, hu: 0.74, hl: 0.86 } },
  oh: { oh: 1, jaw: 0.06, cheek: -0.15, mouth: { w: 0.112, cy: -0.004, up: 0.047, lo: -0.09, pu: 0.75, pl: 0.8, hu: 0.92, hl: 0.92, pout: 0.024 } },
  soft: { jaw: 0.016, mouth: { w: 0.172, up: 0.006, lo: -0.03 } },
  browUp: { brow: 1 }, browIn: { browIn: 1 },
  cold: { cheek: -0.1, mouth: { w: 0.15, cy: -0.012, up: 0.008, lo: -0.022, hu: 0.96, hl: 0.96 } },
};
const state = (name, half = false) => face({ ...DOES[name], half });

/* --------------------------------------------------------------- corners -- */

const verts = [], tris = [];
const put = (v) => { verts.push(v); return verts.length - 1; }, tri = (a, b, c) => { if (a !== b && b !== c && a !== c) tris.push(a, b, c); };
const EN = 30, MN = 36;
const LIPZ = {};
/** Where a corner lies while her face does `S`; `f` is the solid of that face. */
function place(v, S, f) {
  if (v.of === 'skin') { const m = moved(v.p, S), q = [v.p[0] + m[0], v.p[1] + m[1], v.p[2] + m[2]]; return S === REST ? v.p : settle(f, q); }
  if (v.of === 'eye') {
    const q = eyeRing(v.r, v.t, S), k = v.r / (LIDS - 1), far = smooth(k), m = moved([q.x, q.y, 0.7], S), x = q.x + m[0] * far, y = q.y + m[1] * far, [ex, ey, ez] = EYE.at, e = q.open ** 0.7, z0 = v.r < 2 ? 0 : front(f, x, y);
    if (v.r < 2) { const R = EYE.ball + (v.r ? EYE.lid * (0.35 + 0.65 * e) : 0.0015), a = R * R - (x - ex) ** 2 - (y - ey) ** 2, z = ez + Math.sqrt(Math.max(0.002, a)); return [v.side * x, y, z + (v.r && q.upper ? 0.004 * q.shut : 0)]; }
    let d = 0; if (q.upper) { const fold = e * (1 - 0.86 * q.shut); d = [0, 0, 0, -0.001, -0.007, -0.024, 0.004, 0.003, 0, 0, 0][v.r] * fold; } else d = [0, 0, 0.001, 0.003, -0.003, -0.004, 0, 0, 0, 0, 0][v.r] * e * (1 + (S.lid === 'glad' ? 1.4 * (S.half ? 0.5 : 1) : 0));
    return [v.side * x, y, z0 + d];
  }
  if (v.of === 'mouth') {
    const q = mouthRing(v.r, v.t, S), far = v.r > 6 ? smooth(q.skin) : 0, m = moved([q.x, q.y, 0.7], { ...S, mouth: REST.mouth }), x = q.x + m[0] * far, y = q.y + m[1] * far * (q.upper ? 1 : far) , e = (1 - Math.abs(q.s) ** 2.6) ** 0.6, z0 = front(f, x, y), out = S.mouth.pout * (1 - 0.6 * Math.abs(q.s)) * (1 - far);
    const d = v.r > 6 ? [0.004, 0.0015, 0, 0, 0, 0][v.r - 7] * e : [-0.32, -0.2, -0.05, -0.014 * e, 0.024 * e, 0.032 * e, 0.012 * e][v.r] * (v.r > 3 && !q.upper ? 1.2 : 1);
    return [x, y, z0 + d + out - (v.r > 3 ? 0 : 0) - 0.012 * (1 - e) * (v.r < 7 ? 1 : 0)];
  }
  return v.where(S, f);
}

/* rings round the eyes and round the mouth */
const eyeAt = [1, -1].map((side) => Array.from({ length: LIDS }, (_, r) => Array.from({ length: EN }, (_, j) => put({ of: 'eye', side, r, t: (j / EN) * TAU }))));
eyeAt.forEach((rings, w) => { for (let r = 0; r < LIDS - 1; r += 1) for (let j = 0; j < EN; j += 1) { const a = rings[r][j], b = rings[r][(j + 1) % EN], c = rings[r + 1][j], d = rings[r + 1][(j + 1) % EN]; if (w === 0) { tri(a, c, b); tri(b, c, d); } else { tri(a, b, c); tri(b, d, c); } } });
const mouthAt = Array.from({ length: LIPS }, (_, r) => Array.from({ length: MN }, (_, j) => put({ of: 'mouth', r, t: (j / MN) * TAU })));
for (let r = 0; r < LIPS - 1; r += 1) for (let j = 0; j < MN; j += 1) { const a = mouthAt[r][j], b = mouthAt[r][(j + 1) % MN], c = mouthAt[r + 1][j], d = mouthAt[r + 1][(j + 1) % MN]; tri(a, c, b); tri(b, c, d); }
for (let j = 1; j < MN - 1; j += 1) tri(mouthAt[0][0], mouthAt[0][j], mouthAt[0][j + 1]);

/* the rest of the skin: corners as far apart as the shape allows, the same on both sides */
const f0 = lidded(REST), rings = [...eyeAt.map((r) => r[LIDS - 1]), mouthAt[LIPS - 1]].map((l) => l.map((i) => ({ i, a: angles(place(verts[i], REST, f0)) })));
const within = (l, X, Y) => { let on = false; for (let i = 0, j = l.length - 1; i < l.length; j = i, i += 1) { const [a, b] = l[i].a, [c, d] = l[j].a; if (b > Y !== d > Y && X < ((c - a) * (Y - b)) / (d - b) + a) on = !on; } return on; };
const toDir = (X, Y) => { const a = len(X, Y) || 1e-9, t = (a * Math.PI) / 180; return [(X / a) * Math.sin(t), (Y / a) * Math.sin(t), Math.cos(t)]; };
const apart = (X, Y) => { const a = len(X, Y), d = toDir(X, Y), p = outward(f0, d), x = Math.abs(p[0]), y = p[1]; let s = mix(6.0, 8.6, ramp(30, 80, a)); if (a > 92) s = mix(8.6, 15, ramp(92, 122, a)); if (p[2] > 0.4) { const nose = Math.max(ramp(0.24, 0.16, x) * ramp(-0.46, -0.42, y) * ramp(-0.08, -0.16, y)); s = mix(s, 2.5, nose); const low = ramp(0.16, 0.13, x) * ramp(-0.43, -0.4, y) * ramp(-0.27, -0.31, y); s = mix(s, 1.75, low); const bridge = ramp(0.2, 0.12, x) * ramp(-0.12, -0.06, y) * ramp(0.24, 0.1, y); s = mix(s, 4.2, bridge); } return { s, p }; };
let seed = 7; const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const spots = rings.flat().map((q) => ({ X: q.a[0], Y: q.a[1], i: q.i, ring: true })), near = (X, Y, s) => { for (const q of spots) if (Math.abs(q.X - X) < s && Math.abs(q.Y - Y) < s && len(q.X - X, q.Y - Y) < s) return true; return false; }, LIMIT = 128;
// A corner too near to a ring's edge would break that edge out of the net, and a triangle would then lie across the open eye or mouth.
const presses = (l, X, Y) => l.some((q, j) => { const [a, b] = q.a, [c, d] = l[(j + 1) % l.length].a; return (X - a) * (X - c) + (Y - b) * (Y - d) < 0.12 * ((c - a) ** 2 + (d - b) ** 2); });
const free = (X, Y) => !rings.some((l) => within(l, X, Y) || presses(l, X, Y));
{ let Y = -LIMIT; while (Y < LIMIT) { const { s, p } = apart(0, Y); if (free(0, Y) && !near(0, Y, s * 0.72)) spots.push({ X: 0, Y, p: [0, p[1], p[2]] }); Y += s * 0.5; } }
for (let a = 0; a < 22; a += 1) { const t = ((a + 0.5) / 22) * Math.PI - Math.PI / 2, X = LIMIT * Math.cos(t), Y = LIMIT * Math.sin(t); if (!near(X, Y, 10)) for (const m of [1, -1]) spots.push({ X: X * m, Y, p: outward(f0, toDir(X * m, Y)) }); }
// The best of many throws each time: even, but not in rows.
for (let round = 0, miss = 0; miss < 5200; round += 1) { const r = LIMIT * Math.sqrt(random()) ** (round % 3 ? 1 : 2), t = random() * Math.PI - Math.PI / 2, X = r * Math.cos(t), Y = r * Math.sin(t); const { s, p } = apart(X, Y); if (X < s * 0.42 || !free(X, Y) || near(X, Y, s * 0.86)) { miss += 1; continue; } miss = 0; spots.push({ X, Y, p }); spots.push({ X: -X, Y, p: [-p[0], p[1], p[2]] }); }
for (const q of spots) if (q.i === undefined) q.i = put({ of: 'skin', p: q.p });
/** The net between all these corners (Delaunay). */
{
  const P = spots.map((q, k) => [q.X + 1e-5 * Math.sin(k * 12.9), q.Y + 1e-5 * Math.sin(k * 78.2)]), n = P.length; P.push([-2000, -2000], [2000, -2000], [0, 3000]);
  const round = (a, b, c) => { const [ax, ay] = P[a], [bx, by] = P[b], [cx, cy] = P[c], d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)), A = ax * ax + ay * ay, B = bx * bx + by * by, C = cx * cx + cy * cy, x = (A * (by - cy) + B * (cy - ay) + C * (ay - by)) / d, y = (A * (cx - bx) + B * (ax - cx) + C * (bx - ax)) / d; return { t: [a, b, c], x, y, r: (ax - x) ** 2 + (ay - y) ** 2 }; };
  let T = [round(n, n + 1, n + 2)]; for (let i = 0; i < n; i += 1) { const [x, y] = P[i], edges = new Map(), keep = []; for (const q of T) if ((x - q.x) ** 2 + (y - q.y) ** 2 < q.r) for (let k = 0; k < 3; k += 1) { const a = q.t[k], b = q.t[(k + 1) % 3], key = a < b ? a * 100003 + b : b * 100003 + a; edges.set(key, edges.has(key) ? null : [a, b]); } else keep.push(q); for (const e of edges.values()) if (e) keep.push(round(e[0], e[1], i)); T = keep; }
  const ringOf = (k) => rings.findIndex((l) => l.some((q) => q.i === spots[k].i)), on = spots.map((_, k) => (spots[k].ring ? ringOf(k) : -1)); let used = 0;
  for (const { t: [a, b, c] } of T) { if (a >= n || b >= n || c >= n) continue; const mx = (P[a][0] + P[b][0] + P[c][0]) / 3, my = (P[a][1] + P[b][1] + P[c][1]) / 3; if (on[a] >= 0 && on[a] === on[b] && on[b] === on[c] && within(rings[on[a]], mx, my)) continue; const s = (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); used += 1; if (s > 0) tri(spots[a].i, spots[b].i, spots[c].i); else tri(spots[a].i, spots[c].i, spots[b].i); }
  const across = T.filter(({ t }) => t.every((k) => k < n) && !(on[t[0]] >= 0 && on[t[0]] === on[t[1]] && on[t[1]] === on[t[2]]) && [[0.34, 0.33, 0.33], [0.7, 0.15, 0.15], [0.15, 0.7, 0.15], [0.15, 0.15, 0.7]].some((w) => rings.some((l) => within(l, w[0] * P[t[0]][0] + w[1] * P[t[1]][0] + w[2] * P[t[2]][0], w[0] * P[t[0]][1] + w[1] * P[t[1]][1] + w[2] * P[t[2]][1])))).length; if (across) throw new Error(`${across} skin triangles lie across an eye or the mouth`);
  console.log(`skin: ${spots.length} corners between the rings, ${used} triangles there`);
}
const SKIN = verts.length;

/* ----------------------------------------------------- lashes, ears, teeth -- */

/** The four corners of the sheet carry plain colours: which one, and where in it (0 to 1). */
const PATCH = { hair: [0.012, 0.012], ear: [0.888, 0.012], tooth: [0.012, 0.888], red: [0.888, 0.888] }, patch = (name, u, v) => [PATCH[name][0] + 0.1 * clamp01(u), PATCH[name][1] + 0.1 * clamp01(v)];
const f1 = {}, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const onEdge = (side, s, S, f) => { const v = { of: 'eye', side: 1, r: 1, t: Math.acos(clamp(Math.sign(s) * Math.abs(s) ** (1 / 0.94), -1, 1)) }; void side; return place(v, S, f); };
const lashFrom = tris.length;
for (const side of [1, -1]) {
  const many = 5; for (let i = 0; i < many; i += 1) {
    const s = mix(0.12, 0.985, i / (many - 1)), long = 0.022 + 0.056 * smooth((s - 0.05) / 0.75), wide = 0.0115 + 0.004 * smooth(s);
    const at = (S, f, k, q) => { const p = onEdge(side, s, S, f), c = sub(p, EYE.at), n = unit(c), shut = S.lid === 'open' ? 0 : S.half ? 0.5 : 1, up = [0, 1, 0], sway = 0.95 * s ** 1.5 + 0.1, glad = S.lid === 'glad' ? 1 : 0;
      const d0 = unit([n[0] + sway * 0.5, mix(0.02, -0.5 + 0.2 * glad, shut), n[2] + 0.25 + 0.3 * shut]), d1 = unit([n[0] * 0.55 + sway, mix(0.95, -1.0 + 0.5 * glad, shut), mix(0.42, 0.62, shut)]); void up; const l = long * (1 - 0.18 * shut);
      const m = add(p, d0, l * 0.46), e = add(m, d1, l * 0.62), base = q === 0 ? add(p, n, -0.004) : q === 1 ? m : e, w = wide * [1, 0.6, 0][q], t = unit(cross(d0, n)), b = unit(cross(q === 0 ? d0 : d1, [0, 0, 1])); void t; const r = add(base, b, w * k); return [side * r[0], r[1], r[2]]; };
    const c = [[0, -1], [0, 1], [1, -1], [1, 1], [2, 0]].map(([q, k]) => put({ of: 'lash', side, uv: patch('hair', 0.5, q / 2), look: [0.2, 0, 0], where: (S, f) => at(S, f, k, q) }));
    const face3 = (a, b, d) => { if (side > 0) tri(a, b, d); else tri(a, d, b); }; face3(c[0], c[1], c[2]); face3(c[1], c[3], c[2]); face3(c[2], c[3], c[4]);
  }
}
const lashTo = tris.length;
/** An ear: a shell on a slanted plate; `b` runs from the cheek to the back, `a` up, `h` out of the plate. */
export const EAR = { at: [0.8, -0.075, -0.1], up: unit([0.03, 0.985, -0.19]), tall: 0.262, wide: 0.158 };
{ const n = unit([0.8, -0.02, 0.6]); EAR.back = unit(cross(n, EAR.up).map((v) => v)); EAR.out = n; if (EAR.back[2] > 0) EAR.back = EAR.back.map((v) => -v); }
for (const side of [1, -1]) {
  const N = 16, RHO = [0, 0.3, 0.5, 0.66, 0.8, 0.92, 1], BACK = [0.94, 0.55];
  const point = (rho, a, back) => {
    const c = Math.cos(a), s = Math.sin(a), low = ramp(-0.15, -1, s), w = EAR.wide * (1 - 0.3 * low) * (1 + 0.06 * s), rim = rho * w * c * (c < 0 ? 0.92 : 1), up = rho * EAR.tall * s * (s < 0 ? 0.96 : 1) + 0.02 * low * rho * c, b = 0.125 + rim - 0.028 * low * rho - 0.05 * ramp(-0.35, -0.95, c) * ramp(0.4, 1, rho);
    const g = (x, m, q) => Math.exp(-(((x - m) / q) ** 2)), behind = ramp(-0.95, 0.1, c), roll = Math.max(behind, ramp(0.1, 0.7, s)) * (1 - low * 0.85);
    // The rolled rim, the ridge inside it, the bowl, and the little flap before the bowl.
    const cx = b - 0.105, cy = up + 0.045, bowl = Math.exp(-((cx / 0.062) ** 2) - ((cy / 0.098) ** 2));
    let h = 0.036 * roll * g(rho, 0.93, 0.085) + 0.024 * behind * (1 - 0.7 * low) * g(rho, 0.6, 0.1) - 0.058 * bowl + 0.026 * low * g(rho, 0.55, 0.5) - 0.012 * g(rho, 0.76, 0.06) * roll + 0.02 * Math.exp(-(((b - 0.035) / 0.03) ** 2) - (((up + 0.045) / 0.06) ** 2)); h += 0.9 * (b - 0.02) ** 2 * 0.5; const into = ramp(-0.25, -0.8, c) * ramp(0.55, 1, rho);
    if (back) h = h * 0 + 0.45 * (b - 0.02) ** 2 - 0.03 * (1 - rho * 0.6) - 0.012 + (rho > 0.9 ? 0.03 * roll * 0.6 : 0);
    let p = [0, 1, 2].map((i) => EAR.at[i] + EAR.back[i] * b + EAR.up[i] * up + EAR.out[i] * h); if (into > 0) { const on = settle(f0, p, 14), n = slope(f0, on); p = mix3(p, add(on, n, back ? -0.03 : -0.014), into); } return { p, bowl, h, roll, low };
  };
  const g = [...RHO.map((rho) => ({ rho })), ...BACK.map((rho) => ({ rho, back: true }))].map(({ rho, back }) => Array.from({ length: N }, (_, j) => { const a = (j / N) * TAU, q = point(rho, a, back), dark = clamp01(1 - 0.62 * q.bowl - 0.2 * Math.exp(-(((rho - 0.76) / 0.07) ** 2)) * q.roll - (back ? 0.35 : 0));
    return put({ of: 'ear', side, uv: patch('ear', 0.5 + 0.48 * rho * Math.cos(a), 0.5 + 0.48 * rho * Math.sin(a)), look: [dark, back ? 0.8 : 1 - 0.6 * q.bowl, 0.05], where: (S) => { const p = q.p, k = S.ear ?? 0; if (!k) return [side * p[0], p[1], p[2]]; const o = EAR.at, r = sub(p, o), c = Math.cos(0.3 * k), s = Math.sin(0.3 * k); /* turned about its own front edge */ return [side * (o[0] + r[0] * c - r[2] * s), p[1] + 0.02 * k * ramp(0, 0.2, len(r[0], r[2])), o[2] + r[2] * c + r[0] * s]; } }); }));
  for (let r = 0; r < g.length - 1; r += 1) for (let j = 0; j < N; j += 1) { const a = g[r][j], b = g[r][(j + 1) % N], c = g[r + 1][j], d = g[r + 1][(j + 1) % N]; if (side > 0) { tri(a, c, b); tri(b, c, d); } else { tri(a, b, c); tri(b, d, c); } }
}
/** Eight small milk teeth above, close together, with round lower corners. */
{
  const f = f0, zl = front(f, 0, MOUTH.y) - 0.045, W = [0.056, 0.051, 0.05, 0.056], line = (x) => [0.225 * Math.sin(x / 0.225), zl - 0.16 * (1 - Math.cos(x / 0.225))]; let from = 0.0;
  for (let i = 0; i < 4; i += 1) { const a = from + 0.0003, b = from + W[i] - 0.0003; from += W[i]; for (const m of [1, -1]) {
    const C = 3, Rr = 2, g = Array.from({ length: Rr + 1 }, (_, r) => Array.from({ length: C + 1 }, (_, c) => { const u = c / C, v = r / Rr, e = Math.abs(u * 2 - 1), s = mix(a, b, u), [x, z] = line(s), low = MOUTH.y - 0.006 + 0.034 * (s / 0.213) ** 2, y = mix(MOUTH.y + 0.075, low + 0.008 * e ** 3, v), round = 0.012 * (1 - e ** 2.4) * (1 - 0.35 * (v * 2 - 1) ** 2); return put({ of: 'tooth', uv: patch('tooth', 0.5, 1 - v), look: [mix(0.55, 1, v) * (1 - 0.62 * (s / 0.213) ** 2), 0, 0.8 * (1 - 0.7 * (s / 0.213) ** 2)], where: (S) => [m * x, y + 0.075 * (S.oh ?? 0), z + round - 0.03 * (S.oh ?? 0)] }); }));
    for (let r = 0; r < Rr; r += 1) for (let c = 0; c < C; c += 1) { const A = g[r][c], B = g[r][c + 1], D = g[r + 1][c], E = g[r + 1][c + 1]; if (m > 0) { tri(A, D, B); tri(B, D, E); } else { tri(A, B, D); tri(B, E, D); } }
  } }
}
void f1;

/* ---------------------------------------------------- every face, worked out -- */

const many = verts.length, normalOf = (at) => { const n = new Float64Array(many * 3); for (let i = 0; i < tris.length; i += 3) { const [a, b, c] = [tris[i], tris[i + 1], tris[i + 2]], u = [0, 1, 2].map((q) => at[b * 3 + q] - at[a * 3 + q]), v = [0, 1, 2].map((q) => at[c * 3 + q] - at[a * 3 + q]), m = cross(u, v); for (const k of [a, b, c]) for (let q = 0; q < 3; q += 1) n[k * 3 + q] += m[q]; } return n; };
function whole(S) {
  const f = lidded(S), at = new Float64Array(many * 3), done = new Map(); verts.forEach((v, i) => { let p; if (v.of === 'skin' && v.p[0] < 0) { p = done.get(`${-v.p[0]},${v.p[1]},${v.p[2]}`); if (p) p = [-p[0], p[1], p[2]]; } p ??= place(v, S, f); if (v.of === 'skin' && v.p[0] > 0) done.set(`${v.p[0]},${v.p[1]},${v.p[2]}`, p); at.set(p, i * 3); });
  const n = normalOf(at), out = new Float64Array(many * 3); verts.forEach((v, i) => { const p = [at[i * 3], at[i * 3 + 1], at[i * 3 + 2]]; let m = unit([n[i * 3], n[i * 3 + 1], n[i * 3 + 2]]); const k = v.of === 'skin' ? 1 : v.of === 'eye' ? ramp(7, 10, v.r) : v.of === 'mouth' ? ramp(8, 12, v.r) : 0; if (k > 0) { const s = slope(f, p); m = unit(m.map((q, j) => mix(q, s[j], k))); }
    if (v.of === 'lash') m = unit([p[0] - Math.sign(p[0]) * EYE.at[0], 0.5, 0.7]); if (v.of === 'eye' && v.r === 0) { const q = eyeRing(0, v.t, S); m = unit([0, q.upper ? -0.7 : 0.75, 0.66]); } out.set(m, i * 3); }); return { at, n: out };
}
const rest = whole(REST), targets = [];
const turnedOut = (() => { let bad = 0; for (let i = 0; i < tris.length; i += 3) { const [a, b, c] = [tris[i], tris[i + 1], tris[i + 2]]; if (verts[a].of !== 'skin') continue; const g = (k) => [rest.at[k * 3], rest.at[k * 3 + 1], rest.at[k * 3 + 2]], m = cross(sub(g(b), g(a)), sub(g(c), g(a))); if (dot(m, sub(g(a), O)) < 0) bad += 1; } return bad; })(); if (turnedOut) console.log(`${turnedOut} skin triangles look inwards`);
const keep = (name, to, way = null) => { const list = []; for (let i = 0; i < many; i += 1) { const d = [0, 1, 2].map((q) => to.at[i * 3 + q] - (way ? way.at[i * 3 + q] : rest.at[i * 3 + q])), m = [0, 1, 2].map((q) => to.n[i * 3 + q] - (way ? way.n[i * 3 + q] : rest.n[i * 3 + q])); if (len(...d) > 0.0004 || len(...m) > 0.02) list.push([i, d, m]); } targets.push({ name, list }); };
for (const name of Object.keys(DOES)) { const end = whole(state(name)); keep(name, end); if (DOES[name].lid) { const half = whole(state(name, true)); keep(`${name}Half`, half, { at: rest.at.map((v, i) => (v + end.at[i]) / 2), n: rest.n.map((v, i) => (v + end.n[i]) / 2) }); } }

/* how deep each corner lies, how thin the flesh is there, how wet it is */
const look = verts.map((v, i) => {
  if (v.look) return v.look; const p = [rest.at[i * 3], rest.at[i * 3 + 1], rest.at[i * 3 + 2]], n = [rest.n[i * 3], rest.n[i * 3 + 1], rest.n[i * 3 + 2]]; let open = 0; for (const [d, w] of [[0.03, 0.3], [0.07, 0.3], [0.14, 0.25], [0.26, 0.15]]) open += w * clamp01(f0(...add(p, n, d)) / d);
  let ao = mix(0.42, 1, smooth(open)), thin = 0.12 * Math.exp(-((p[0] / 0.17) ** 2) - (((p[1] + 0.31) / 0.07) ** 2)) * ramp(0.7, 0.85, p[2]), wet = 0.1 * Math.exp(-((p[0] / 0.1) ** 2) - (((p[1] + 0.24) / 0.1) ** 2));
  // Under the jaw the neck begins.
  ao *= mix(0.22, 1, Math.max(ramp(-0.62, -0.5, p[1]), ramp(0.3, 0.62, len(p[0], (p[2] + 0.24) * 0.8)), ramp(0.6, 1, Math.max(0, n[2]))));
  // Inside the nostrils it is dark, but warm.
  const hole = Math.exp(-(((Math.abs(p[0]) - 0.052) / 0.024) ** 2) - (((p[1] + 0.338) / 0.026) ** 2)) * ramp(0.66, 0.72, p[2]); ao *= 1 - 0.8 * hole; thin *= 1 - hole;
  if (v.of === 'eye') { const q = eyeRing(v.r, v.t, REST); ao = v.r < 2 ? 0.9 : q.upper ? mix(ao, [1, 1, 0.97, 0.94, 0.8, 0.56, 0.86, 1, 1, 1, 1][v.r], 0.85 * q.open ** 0.6) : Math.max(ao, 0.9); wet = v.r === 0 ? 1 : v.r === 1 ? (q.upper ? 0.2 : 0.7) : 0; }
  if (v.of === 'mouth') { ao = v.r < 3 ? [0.1, 0.2, 0.42][v.r] : v.r === 3 ? 0.62 : v.r === 4 ? 0.9 : ao; wet = v.r < 7 ? [0.8, 0.8, 0.8, 0.7, 0.62, 0.5, 0.2][v.r] : 0; }
  return [ao, thin, wet];
});
const layout = lidded(SHEET), uv = verts.map((v, i) => { if (v.uv) return v.uv; if (v.of === 'mouth') { const q = v.r < 3 ? { x: mouthRing(3, v.t, SHEET).x * [0.2, 0.55, 0.85][v.r], y: MOUTH.y + (mouthRing(3, v.t, SHEET).y - MOUTH.y) * [0.2, 0.55, 0.85][v.r] } : mouthRing(v.r, v.t, SHEET); return onSheet([q.x, q.y, front(f0, q.x, q.y)]); } return onSheet([rest.at[i * 3], rest.at[i * 3 + 1], rest.at[i * 3 + 2]]); }); void layout;

/* ------------------------------------------------------------- the file -- */

const bent = (p, n) => { const e = 0.004, J = [0, 1, 2].map((c) => { const a = [...p], b = [...p]; a[c] += e; b[c] -= e; const u = grown(a), v = grown(b); return u.map((q, i) => (q - v[i]) / (2 * e)); }), [X, Y, Z] = J, c0 = cross(Y, Z), c1 = cross(Z, X), c2 = cross(X, Y); return unit([0, 1, 2].map((i) => c0[i] * n[0] + c1[i] * n[1] + c2[i] * n[2])); };
const i16 = (v, s) => clamp(Math.round((v / s) * 32767), -32767, 32767), b8 = (v) => Math.round(255 * clamp01(v)), s8 = (v, s = 1) => clamp(Math.round((v / s) * 127), -127, 127), g3 = (l, i) => [l[i * 3], l[i * 3 + 1], l[i * 3 + 2]];
for (const who of ['child', 'mother']) {
  const old = who === 'mother', B = (p) => (old ? grown(p) : p), arrays = [], keepList = (name, list) => arrays.push([name, list]), at = [], nn = []; for (let i = 0; i < many; i += 1) { const p = g3(rest.at, i), n = g3(rest.n, i); at.push(...B(p)); nn.push(...(old ? bent(p, n) : n)); }
  keepList('at', Int16Array.from(at, (v) => i16(v, 1.6))); keepList('normal', Int8Array.from(nn, (v) => s8(v))); keepList('uv', Uint16Array.from(uv.flat(), (v) => Math.round(65535 * clamp01(v)))); keepList('look', Uint8Array.from(look.flat(), b8)); keepList('index', Uint16Array.from(tris));
  for (const { name, list } of targets) { keepList(`${name}:i`, Uint16Array.from(list, ([i]) => i)); keepList(`${name}:p`, Int16Array.from(list.flatMap(([i, d]) => { if (!old) return d; const half = name.endsWith('Half'), p = g3(rest.at, i); if (half) return d; const q = grown(add(p, d)), o = grown(p); return sub(q, o); }), (v) => i16(v, 0.5))); keepList(`${name}:n`, Int8Array.from(list.flatMap(([, , m]) => m), (v) => s8(v, 2))); }
  const eye = B([EYE.at[0], EYE.at[1], EYE.at[2]]), head = { corners: many, skin: SKIN, triangles: tris.length / 3, targets: targets.map((t) => t.name), lash: [lashFrom, lashTo - lashFrom], eye: { ...EYE, at: [EYE.at[0] * (old ? 0.955 : 1), eye[1], EYE.at[2] + (old ? 0.0 : 0)], tall: old ? 0.9 : 1 }, mouth: { ...MOUTH, y: B([0, MOUTH.y, 0.6])[1], z: front(f0, 0, MOUTH.y) }, ear: EAR };
  const name = old ? 'poshak_ma_face.bin' : 'poshak_face.bin', file = await writeLists(name, head, arrays); console.log(`${name} ${(file.length / 1024).toFixed(0)} KB: ${many} corners, ${tris.length / 3} triangles; ${targets.map((t) => `${t.name} ${t.list.length}`).join(', ')}`);
}
