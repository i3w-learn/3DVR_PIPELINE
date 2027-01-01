/**
 * The skin of a head in "Our teeth" as a net of corners, and all that its face can do (no model and no photograph of anybody).
 *
 * Rings of corners lie round each eye and round the mouth, so that lids and lips close all the way; between them corners lie close where the shape is
 * small (the nose) and far apart where it is smooth. On the same net lie lashes, ears, teeth and tongue. What the face can do is worked out for every
 * corner (`targets`: how far it moves); app/src/builders/muskaan-chehra.js only mixes them. Each head is made more than once: `NEAR` for the one who is named,
 * `FAR` for those who sit beside, `SMALL` for those who stand behind the sofa; all wear the same painted sheet. Used by muskaan-make.js.
 */
import { gum, placed, row, sizes, toJaw, tooth } from './muskaan-daant.js';
import { surface, thin } from './muskaan-net.js';
import { LIDS, LIPS, O, TAU, add, angles, clamp, clamp01, cross, dice, dot, front, len, lerp3, mix, onSheet, outward, ramp, settle, slope, smooth, sub, unit } from './muskaan-form.js';

export const NEAR = { eye: 24, lids: [0, 1, 2, 3, 5, 6, 7, 8, 10], mouth: 28, lips: [0, 1, 2, 3, 4, 6, 8, 10, 12], gap: 1.55, ear: 14, rho: [0, 0.3, 0.56, 0.8, 1], back: [0.92, 0.6], lash: 6, tongue: [6, 4], fine: 1 };
export const FAR = { eye: 16, lids: [0, 1, 3, 5, 7, 10], mouth: 20, lips: [1, 3, 4, 6, 8, 12], gap: 2.05, ear: 10, rho: [0, 0.45, 0.78, 1], back: [0.7], lash: 3, tongue: [5, 3], fine: 0 };
/** For those who stand behind the sofa, more than two metres away: a face as large as a thumb. */
export const SMALL = { eye: 12, lids: [0, 2, 5, 10], mouth: 14, lips: [1, 3, 5, 7, 12], gap: 3.1, ear: 7, rho: [0, 0.6, 1], back: [0.7], lash: 2, tongue: [4, 2], fine: 0 };

/** Each thing a face can do, alone. */
export const doesOf = (M, plump) => ({
  shut: { lid: 'calm' }, glad: { lid: 'glad' }, wide: { wide: 1 },
  smile: { cheek: 0.75, mouth: { w: M.w * 1.29, cy: M.cy + 0.042, up: -0.014, lo: -0.014, hu: 0.9, hl: 0.94 } },
  laugh: { cheek: 1, jaw: 0.082, mouth: { w: M.w * 1.4, cy: M.cy + 0.050, up: 0.022, lo: -0.145, pu: 1.1, pl: 0.8, hu: 0.76, hl: 0.86 } },
  /* "open wide": the jaw goes far down, the lips stay soft round the two rows; and a smile that shows the upper row */
  aa: { jaw: 0.17, cheek: 0.35, mouth: { w: M.w * 1.2, cy: M.cy + 0.01, up: 0.064, lo: -0.235, pu: 0.85, pl: 0.8, hu: 0.8, hl: 0.86 } },
  beam: { cheek: 0.95, jaw: 0.008, mouth: { w: M.w * 1.42, cy: M.cy + 0.050, up: 0.022, lo: -0.058, pu: 1.1, pl: 0.85, hu: 0.78, hl: 0.88 } },
  oh: { oh: 1, jaw: 0.055, cheek: -0.15, mouth: { w: M.w * 0.62, cy: -0.004, up: 0.044, lo: -0.085, pu: 0.75, pl: 0.8, hu: 0.92, hl: 0.92, pout: 0.024 } },
  soft: { jaw: 0.016, mouth: { w: M.w * 0.96, up: 0.006, lo: -0.03 } },
  kiss: { oh: 1, cheek: 0.1, mouth: { w: M.w * 0.44, cy: 0.0, up: 0.0, lo: -0.004, hu: 1.02, hl: 0.92, pout: 0.05 } },
  browUp: { brow: 1 }, browIn: { browIn: 1 }, puff: { puff: plump },
  frown: { cheek: -0.2, browIn: 0.4, mouth: { w: M.w * 0.92, cy: M.cy - 0.062, up: -0.006, lo: -0.008, hu: 1.02, hl: 1.05 } },
  /* one upper milk tooth is out (only for a child) */ gap: { gap: 1 },
});
/** The four corners of the sheet carry plain colours: which one, and where in it (0 to 1). */
export const PATCH = { hair: [0.012, 0.012], ear: [0.888, 0.012], tooth: [0.012, 0.888], red: [0.888, 0.888] };
const patch = (name, u, v) => [PATCH[name][0] + 0.1 * clamp01(u), PATCH[name][1] + 0.1 * clamp01(v)];

export function headNet(form, how) {
  const { P, EYE, MOUTH, REST, SHEET, NY, lidded, eyeRing, mouthRing, moved } = form, face = (more) => ({ ...REST, ...more, mouth: { ...REST.mouth, ...more.mouth } }), DOES = doesOf(P.mouth, 1), state = (name, half = false) => face({ ...DOES[name], half });
  const verts = [], tris = [], put = (v) => { verts.push(v); return verts.length - 1; }, tri = (a, b, c) => { if (a !== b && b !== c && a !== c) tris.push(a, b, c); };
  const EN = how.eye, MN = how.mouth, ER = how.lids, MR = how.lips, big = EYE.ball / 0.262;
  /** Where a corner lies while the face does `S`; `f` is the solid of that face. */
  function place(v, S, f) {
    if (v.of === 'skin') { const m = moved(v.p, S), q = [v.p[0] + m[0], v.p[1] + m[1], v.p[2] + m[2]]; return S === REST ? v.p : settle(f, q); }
    if (v.of === 'eye') {
      const q = eyeRing(v.r, v.t, S), far = smooth(v.r / (LIDS - 1)), m = moved([q.x, q.y, 0.7], S), x = q.x + m[0] * far, y = q.y + m[1] * far, [ex, ey, ez] = EYE.at, e = q.open ** 0.7, z0 = v.r < 2 ? 0 : front(f, x, y);
      if (v.r < 2) { const R = EYE.ball + (v.r ? EYE.lid * (0.35 + 0.65 * e) : 0.0015), a = R * R - (x - ex) ** 2 - (y - ey) ** 2, z = ez + Math.sqrt(Math.max(0.002, a)); return [v.side * x, y, z + (v.r && q.upper ? 0.004 * q.shut : 0)]; }
      let d = 0; if (q.upper) { const fold = e * (1 - 0.86 * q.shut) * EYE.fold; d = [0, 0, 0, -0.001, -0.007, -0.024, 0.004, 0.003, 0, 0, 0][v.r] * fold; } else d = [0, 0, 0.001, 0.003, -0.003, -0.004, 0, 0, 0, 0, 0][v.r] * e * (1 + (S.lid === 'glad' ? 1.4 * (S.half ? 0.5 : 1) : 0));
      return [v.side * x, y, z0 + d];
    }
    if (v.of === 'mouth' && v.r < 3) { /* inside: a soft cave behind the lips, wider than they are, so that both rows have room; it goes down with the jaw */
      const c = Math.cos(v.t), n = Math.sin(v.t), up = n >= 0, k0 = P.mouth.w / 0.205, w = [0.17, 0.262, 0.262][v.r] * k0, h = up ? [0.05, 0.10, 0.085][v.r] : [0.05, 0.115, 0.10][v.r], z = [-0.44, -0.33, -0.085][v.r], S0 = S.jaw * (up ? 0 : 1); return [w * c, MOUTH.y + h * n - S0 * 1.0, front(f0, 0, MOUTH.y) + z - 0.05 * c * c * (v.r === 2 ? 1.6 : 0.4)];
    }
    if (v.of === 'mouth') {
      const q = mouthRing(v.r, v.t, S), far = v.r > 6 ? smooth(q.skin) : 0, m = moved([q.x, q.y, 0.7], { ...S, mouth: REST.mouth }), x = q.x + m[0] * far, y = q.y + m[1] * far * (q.upper ? 1 : far), e = (1 - Math.abs(q.s) ** 2.6) ** 0.6, z0 = front(f, x, y), out = S.mouth.pout * (1 - 0.6 * Math.abs(q.s)) * (1 - far), full = q.upper ? P.mouth.upper : P.mouth.lower;
      const d = v.r > 6 ? [0.004, 0.0015, 0, 0, 0, 0][v.r - 7] * e : [-0.32, -0.2, -0.05, -0.014 * e, 0.024 * e * full, 0.032 * e * full, 0.012 * e][v.r] * (v.r > 3 && !q.upper ? 1.2 : 1);
      return [x, y, z0 + d + out - 0.012 * (1 - e) * (v.r < 7 ? 1 : 0)];
    }
    return v.where(S, f);
  }

  /* rings round the eyes and round the mouth */
  const eyeAt = [1, -1].map((side) => ER.map((r) => Array.from({ length: EN }, (_, j) => put({ of: 'eye', side, r, t: (j / EN) * TAU }))));
  eyeAt.forEach((g, w) => { for (let r = 0; r < g.length - 1; r += 1) for (let j = 0; j < EN; j += 1) { const a = g[r][j], b = g[r][(j + 1) % EN], c = g[r + 1][j], d = g[r + 1][(j + 1) % EN]; if (w === 0) { tri(a, c, b); tri(b, c, d); } else { tri(a, b, c); tri(b, d, c); } } });
  const mouthAt = MR.map((r) => Array.from({ length: MN }, (_, j) => put({ of: 'mouth', r, t: (j / MN) * TAU })));
  for (let r = 0; r < MR.length - 1; r += 1) for (let j = 0; j < MN; j += 1) { const a = mouthAt[r][j], b = mouthAt[r][(j + 1) % MN], c = mouthAt[r + 1][j], d = mouthAt[r + 1][(j + 1) % MN]; tri(a, c, b); tri(b, c, d); }
  for (let j = 1; j < MN - 1; j += 1) tri(mouthAt[0][0], mouthAt[0][j], mouthAt[0][j + 1]);

  /* the rest of the skin: corners as far apart as the shape allows, the same on both sides */
  const f0 = lidded(REST), rings = [...eyeAt.map((r) => r.at(-1)), mouthAt.at(-1)].map((l) => l.map((i) => ({ i, a: angles(place(verts[i], REST, f0)) })));
  const within = (l, X, Y) => { let on = false; for (let i = 0, j = l.length - 1; i < l.length; j = i, i += 1) { const [a, b] = l[i].a, [c, d] = l[j].a; if (b > Y !== d > Y && X < ((c - a) * (Y - b)) / (d - b) + a) on = !on; } return on; };
  const toDir = (X, Y) => { const a = len(X, Y) || 1e-9, t = (a * Math.PI) / 180; return [(X / a) * Math.sin(t), (Y / a) * Math.sin(t), Math.cos(t)]; };
  const apart = (X, Y) => {
    const a = len(X, Y), p = outward(f0, toDir(X, Y)), x = Math.abs(p[0]), y = p[1] / NY; let s = mix(4.6, 6.4, ramp(30, 80, a)); if (a > 92) s = mix(6.4, P.tooth ? 9 : 13, ramp(92, 122, a)); if (P.tooth) { if (a < 118) s = Math.min(s, mix(6.4, 4.4, ramp(36, 50, a))); s = mix(s, 14, ramp(125, 165, a)); const foot = ramp(-0.9, -1.15, p[1]); s = mix(s, 3.4, foot); }
    if (p[2] > 0.4 && !P.tooth) { /* the fine net goes with the nose: a longer face has it lower, a broad one is wider */ const Y = y - (P.nose.ball[1] + 0.256), X = x - Math.max(0, P.nose.wing[0] - 0.098), nose = Math.max(ramp(0.26, 0.17, X) * ramp(-0.46, -0.42, Y) * ramp(-0.08, -0.16, Y)); s = mix(s, how.fine ? 1.75 : 2.1, nose); if (how.fine) { const low = ramp(0.17, 0.14, X) * ramp(-0.44, -0.4, Y) * ramp(-0.27, -0.31, Y); s = mix(s, 1.35, low); } const bridge = ramp(0.2, 0.12, x) * ramp(-0.12, -0.06, y) * ramp(0.24, 0.1, y); s = mix(s, 3, bridge); }
    return { s: s * how.gap, p };
  };
  const random = dice(P.seed ?? 7), spots = rings.flat().map((q) => ({ X: q.a[0], Y: q.a[1], i: q.i, ring: true })), near = (X, Y, s) => { for (const q of spots) if (Math.abs(q.X - X) < s && Math.abs(q.Y - Y) < s && len(q.X - X, q.Y - Y) < s) return true; return false; }, LIMIT = P.tooth ? 171 : 128;
  // A corner too near to a ring's edge would break that edge out of the net, and a triangle would then lie across the open eye or mouth.
  const presses = (l, X, Y) => l.some((q, j) => { const [a, b] = q.a, [c, d] = l[(j + 1) % l.length].a; return (X - a) * (X - c) + (Y - b) * (Y - d) < 0.12 * ((c - a) ** 2 + (d - b) ** 2); });
  const free = (X, Y) => !rings.some((l) => within(l, X, Y) || presses(l, X, Y));
  { let Y = -LIMIT; while (Y < LIMIT) { const { s, p } = apart(0, Y); if (free(0, Y) && !near(0, Y, s * 0.72)) spots.push({ X: 0, Y, p: [0, p[1], p[2]] }); Y += s * 0.5; } }
  const around = how.fine ? 28 : 16; for (let a = 0; a < around; a += 1) { const t = ((a + 0.5) / around) * Math.PI - Math.PI / 2, X = LIMIT * Math.cos(t), Y = LIMIT * Math.sin(t); if (!near(X, Y, 6)) for (const m of [1, -1]) spots.push({ X: X * m, Y, p: outward(f0, toDir(X * m, Y)) }); }
  for (let round = 0, miss = 0; miss < 3600; round += 1) { const r = LIMIT * Math.sqrt(random()) ** (round % 3 ? 1 : 2), t = random() * Math.PI - Math.PI / 2, X = r * Math.cos(t), Y = r * Math.sin(t); const { s, p } = apart(X, Y); if (X < s * 0.42 || !free(X, Y) || near(X, Y, s * 0.86)) { miss += 1; continue; } miss = 0; spots.push({ X, Y, p }); spots.push({ X: -X, Y, p: [-p[0], p[1], p[2]] }); }
  for (const q of spots) if (q.i === undefined) q.i = put({ of: 'skin', p: q.p });
  /* the net between all these corners (Delaunay) */
  {
    const D = spots.map((q, k) => [q.X + 1e-5 * Math.sin(k * 12.9), q.Y + 1e-5 * Math.sin(k * 78.2)]), n = D.length; D.push([-2000, -2000], [2000, -2000], [0, 3000]);
    const round = (a, b, c) => { const [ax, ay] = D[a], [bx, by] = D[b], [cx, cy] = D[c], d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)), A = ax * ax + ay * ay, B = bx * bx + by * by, C = cx * cx + cy * cy, x = (A * (by - cy) + B * (cy - ay) + C * (ay - by)) / d, y = (A * (cx - bx) + B * (ax - cx) + C * (bx - ax)) / d; return { t: [a, b, c], x, y, r: (ax - x) ** 2 + (ay - y) ** 2 }; };
    let T = [round(n, n + 1, n + 2)]; for (let i = 0; i < n; i += 1) { const [x, y] = D[i], edges = new Map(), keep = []; for (const q of T) if ((x - q.x) ** 2 + (y - q.y) ** 2 < q.r) for (let k = 0; k < 3; k += 1) { const a = q.t[k], b = q.t[(k + 1) % 3], key = a < b ? a * 100003 + b : b * 100003 + a; edges.set(key, edges.has(key) ? null : [a, b]); } else keep.push(q); for (const e of edges.values()) if (e) keep.push(round(e[0], e[1], i)); T = keep; }
    const ringOf = (k) => rings.findIndex((l) => l.some((q) => q.i === spots[k].i)), on = spots.map((_, k) => (spots[k].ring ? ringOf(k) : -1));
    for (const { t: [a, b, c] } of T) { if (a >= n || b >= n || c >= n) continue; const mx = (D[a][0] + D[b][0] + D[c][0]) / 3, my = (D[a][1] + D[b][1] + D[c][1]) / 3; if (on[a] >= 0 && on[a] === on[b] && on[b] === on[c] && within(rings[on[a]], mx, my)) continue; const s = (D[b][0] - D[a][0]) * (D[c][1] - D[a][1]) - (D[b][1] - D[a][1]) * (D[c][0] - D[a][0]); if (s > 0) tri(spots[a].i, spots[b].i, spots[c].i); else tri(spots[a].i, spots[c].i, spots[b].i); }
    const across = T.filter(({ t }) => t.every((k) => k < n) && !(on[t[0]] >= 0 && on[t[0]] === on[t[1]] && on[t[1]] === on[t[2]]) && [[0.34, 0.33, 0.33], [0.7, 0.15, 0.15], [0.15, 0.7, 0.15], [0.15, 0.15, 0.7]].some((w) => rings.some((l) => within(l, w[0] * D[t[0]][0] + w[1] * D[t[1]][0] + w[2] * D[t[2]][0], w[0] * D[t[0]][1] + w[1] * D[t[1]][1] + w[2] * D[t[2]][1])))).length; if (across) console.warn(`  ${across} skin triangles lie across an eye or the mouth`);
  }
  if (P.tooth) { /* the last small hole behind is shut */ const l = spots.filter((q) => len(q.X, q.Y) > 170.5).sort((a, b) => Math.atan2(a.Y, a.X) - Math.atan2(b.Y, b.X)), m = put({ of: 'skin', p: outward(f0, [0, 0, -1]), uv: onSheet(outward(f0, toDir(0, 170))) }); l.forEach((q, i) => tri(m, l[(i + 1) % l.length].i, q.i)); }
  const SKIN = verts.length;

  /* lashes */
  const onEdge = (s, S, f) => place({ of: 'eye', side: 1, r: 1, t: Math.acos(clamp(Math.sign(s) * Math.abs(s) ** (1 / 0.94), -1, 1)) }, S, f), lashFrom = tris.length, L = P.lash ?? 1;
  for (const side of [1, -1]) for (let i = 0; i < how.lash; i += 1) {
    const s = mix(how.lash > 3 ? 0.12 : 0.4, 0.985, i / (how.lash - 1)), long = (0.02 + 0.043 * smooth((s - 0.05) / 0.75)) * L * big, wide = (0.0092 + 0.003 * smooth(s)) * (how.lash > 3 ? 1 : 1.7);
    const at = (S, f, k, q) => { const p = onEdge(s, S, f), n = unit(sub(p, EYE.at)), shut = S.lid === 'open' ? 0 : S.half ? 0.5 : 1, sway = 0.95 * s ** 1.5 + 0.1, glad = S.lid === 'glad' ? 1 : 0;
      const d0 = unit([n[0] + sway * 0.5, mix(0.02, -0.5 + 0.2 * glad, shut), n[2] + 0.25 + 0.3 * shut]), d1 = unit([n[0] * 0.55 + sway, mix(0.95, -1.0 + 0.5 * glad, shut), mix(0.42, 0.62, shut)]), l = long * (1 - 0.18 * shut);
      const m = add(p, d0, l * 0.46), e = add(m, d1, l * 0.62), base = q === 0 ? add(p, n, -0.004) : q === 1 ? m : e, w = wide * [1, 0.6, 0][q], b = unit(cross(q === 0 ? d0 : d1, [0, 0, 1])), r = add(base, b, w * k); return [side * r[0], r[1], r[2]]; };
    const c = [[0, -1], [0, 1], [1, -1], [1, 1], [2, 0]].map(([q, k]) => put({ of: 'lash', side, uv: patch('hair', 0.5, q / 2), look: [0.2, 0, 0], where: (S, f) => at(S, f, k, q) })), face3 = (a, b, d) => { if (side > 0) tri(a, b, d); else tri(a, d, b); }; face3(c[0], c[1], c[2]); face3(c[1], c[3], c[2]); face3(c[2], c[3], c[4]);
  }
  const lashTo = tris.length;

  /* An ear: a shell on a slanted plate; `b` runs from the cheek to the back, `a` up, `h` out of the plate. */
  const EAR = { at: P.ear.at, up: unit([0.03, 0.985, -0.19]), tall: P.ear.tall, wide: P.ear.wide }; { const n = unit([0.8, -0.02, 0.6]); EAR.back = unit(cross(n, EAR.up)); EAR.out = n; if (EAR.back[2] > 0) EAR.back = EAR.back.map((v) => -v); } const KW = EAR.wide / 0.158, KT = EAR.tall / 0.262;
  for (const side of P.tooth ? [] : [1, -1]) {
    const N = how.ear, point = (rho, a, back) => {
      const c = Math.cos(a), s = Math.sin(a), low = ramp(-0.15, -1, s), w = 0.158 * (1 - 0.3 * low) * (1 + 0.06 * s), rim = rho * w * c * (c < 0 ? 0.92 : 1), up = rho * 0.262 * s * (s < 0 ? 0.96 : 1) + 0.02 * low * rho * c, b = 0.125 + rim - 0.028 * low * rho - 0.05 * ramp(-0.35, -0.95, c) * ramp(0.4, 1, rho);
      const g = (x, m, q) => Math.exp(-(((x - m) / q) ** 2)), behind = ramp(-0.95, 0.1, c), roll = Math.max(behind, ramp(0.1, 0.7, s)) * (1 - low * 0.85), cx = b - 0.105, cy = up + 0.045, bowl = Math.exp(-((cx / 0.062) ** 2) - ((cy / 0.098) ** 2));
      // The rolled rim, the ridge inside it, the bowl, and the little flap before the bowl.
      let h = 0.036 * roll * g(rho, 0.93, 0.085) + 0.024 * behind * (1 - 0.7 * low) * g(rho, 0.6, 0.1) - 0.058 * bowl + 0.026 * low * g(rho, 0.55, 0.5) - 0.012 * g(rho, 0.76, 0.06) * roll + 0.02 * Math.exp(-(((b - 0.035) / 0.03) ** 2) - (((up + 0.045) / 0.06) ** 2)); h += 0.45 * (b - 0.02) ** 2; const into = ramp(-0.25, -0.8, c) * ramp(0.55, 1, rho);
      if (back) h = 0.45 * (b - 0.02) ** 2 - 0.03 * (1 - rho * 0.6) - 0.012 + (rho > 0.9 ? 0.018 * roll : 0);
      let p = [0, 1, 2].map((i) => EAR.at[i] + EAR.back[i] * b * KW + EAR.up[i] * up * KT + EAR.out[i] * h * KW); if (into > 0) { const on = settle(f0, p, 14), n = slope(f0, on); p = lerp3(p, add(on, n, back ? -0.03 : -0.014), into); } return { p, bowl, roll };
    };
    const g = [...how.rho.map((rho) => ({ rho })), ...how.back.map((rho) => ({ rho, back: true }))].map(({ rho, back }) => Array.from({ length: N }, (_, j) => { const a = (j / N) * TAU, q = point(rho, a, back), dark = clamp01(1 - 0.62 * q.bowl - 0.2 * Math.exp(-(((rho - 0.76) / 0.07) ** 2)) * q.roll - (back ? 0.35 : 0));
      return put({ of: 'ear', side, uv: patch('ear', 0.5 + 0.48 * rho * Math.cos(a), 0.5 + 0.48 * rho * Math.sin(a)), look: [dark * 0.9, back ? 0.36 : 0.42 - 0.25 * q.bowl, 0.05], where: () => [side * q.p[0], q.p[1], q.p[2]] }); }));
    for (let r = 0; r < g.length - 1; r += 1) for (let j = 0; j < N; j += 1) { const a = g[r][j], b = g[r][(j + 1) % N], c = g[r + 1][j], d = g[r + 1][(j + 1) % N]; if (side > 0) { tri(a, c, b); tri(b, c, d); } else { tri(a, b, c); tri(b, d, c); } }
  }
  /* Real teeth (muskaan-daant.js): ten above in the skull, ten below in the jaw, each a small solid of its own, in a soft ridge of gum; and the tongue, which goes down with the jaw. */
  {
    const my = MOUTH.y, zl = front(f0, 0, my) - 0.052, k0 = P.mouth.w / 0.205, E = 0.0112 * k0, TALL = 1.2, child = P.child ?? 0, down = (S) => [-1.0 * S.jaw, -0.22 * S.jaw];
    for (const up of P.tooth ? [] : [true, false]) {
      const { teeth } = row(up), edge = up ? my - 0.012 : my - 0.004, neck = up ? edge + 6.1 * E * TALL : edge - 5.4 * E * TALL, lay = ([X, y, z], S, own) => { let Y = up ? neck - y * E * TALL : neck + y * E * TALL, Z = zl - (up ? 0 : 1.6 * E) + z * E, Xx = X * E; if (!up) { const [a, b] = down(S); Y += a; Z += b; } else { const o = 0.03 * (S.oh ?? 0); Y += o * 1.6; Z -= o; } void own; return [Xx, Y, Z]; };
      const body = (at, list, m, uvOf, lookOf, more = null, under = 0) => { const ids = at.map((p) => put({ of: 'tooth', uv: uvOf(p), look: lookOf(p), where: (S, f) => { const q = lay(more ? more(p, S) : p, S); /* never through the skin over it */ if (under) q[2] = Math.min(q[2], front(f, q[0], q[1]) - under); return q; } })), flip = (up ? -1 : 1) * m < 0; for (let i = 0; i < list.length; i += 3) { const [x, y, z] = [list[i], list[i + 1], list[i + 2]].map((k) => ids[k]); if (flip) tri(x, z, y); else tri(x, y, z); } };
      teeth.forEach((t, i) => {
        if (!how.fine && (i > 3 || (!up && i > 2))) return; const mill = t.size[0] === 'mill', many = how.fine ? (mill ? 90 : i < 2 ? 84 : 72) : how === FAR ? (mill ? 24 : 34) : 16;
        for (const m of [1, -1]) {
          const lost = child && up && i === 0 && m === 1, size = lost ? ['new', 7.0, 6.6, 5.4] : t.size[0] === 'tip' ? ['blunt', t.size[1], t.size[2] * 0.93, t.size[3]] : t.size, f = tooth(size, !up), [, W, H, D] = size, n = thin(f, surface(f, [-W / 2 - 1, -0.6, -D / 2 - 1.5], [W / 2 + 1, H + 1.5, D / 2 + 1.5], 0.45), many, 0.25, 0.1, 0.9, false), far = clamp01(-t.at[1] / 26);
          const jaw = (p) => toJaw(t, m, p); body(n.at, [...n.list], m, (p) => patch('tooth', 0.5, clamp01(p[1] / H)), (p) => [mix(0.62, 1, ramp(-0.4, H * 0.5, p[1])) * mix(1, 0.62, far) * (p[2] < -0.5 && i < 3 ? 0.72 : 1), 0.02, 0.9 * (1 - 0.6 * far)], (p, S) => { if (!lost) return jaw(p); const g = S.gap ?? 0, q = [p[0] * (1 - 0.25 * g), p[1] - g * (H + 1.6), p[2] * (1 - 0.3 * g) - 0.9 * g]; return jaw(q); });
        }
      });
      /* the gum: a band from under the lip to the necks, before and behind the row */
      const G = gum(up), n = thin(G, surface(G, [-27, -7.5, -37], [27, 3.5, 7], 1.0), how.fine ? 760 : how === FAR ? 220 : 90, 0.25, 0.15, 3, false); if (how.fine || how === FAR) body(n.at, [...n.list], 1, () => patch('red', 0.4, 0.5), (p) => [mix(0.45, 0.92, ramp(-7, 0, p[1])) * mix(1, 0.6, clamp01(-p[2] / 26)), 0.05, 0.62], null, 0.045);
    }
    void sizes; void placed; const R0 = zl;
    const [N, Q] = how.tongue, g = Array.from({ length: Q + 1 }, (_, r) => Array.from({ length: N + 1 }, (_, j) => { const a = (r / Q) * 1.5, b = (j / N) * Math.PI * 2, x = Math.sin(a) * Math.cos(b), z = Math.sin(a) * Math.sin(b), y = Math.cos(a) - 0.12 * Math.exp(-((x / 0.2) ** 2)); return put({ of: 'tongue', uv: patch('red', 0.5 + 0.4 * x, 0.5 + 0.4 * z), look: [mix(0.62, 0.95, clamp01(z * 0.6 + 0.4)), 0.1, 0.55], where: (S) => [0.142 * k0 * x, my - 0.045 - 0.80 * S.jaw + 0.055 * y - 0.25 * S.jaw * z, R0 - 0.06 - 0.02 * k0 - 0.13 * k0 + 0.135 * k0 * z - 0.2 * S.jaw] }); }));
    for (let r = 0; r < Q; r += 1) for (let j = 0; j < N; j += 1) { const a = g[r][j], b = g[r][j + 1], c = g[r + 1][j], d = g[r + 1][j + 1]; tri(a, b, c); tri(b, d, c); }
  }

  /* every face, worked out */
  const many = verts.length, normalOf = (at) => { const n = new Float64Array(many * 3); for (let i = 0; i < tris.length; i += 3) { const a = tris[i] * 3, b = tris[i + 1] * 3, c = tris[i + 2] * 3, u = [at[b] - at[a], at[b + 1] - at[a + 1], at[b + 2] - at[a + 2]], v = [at[c] - at[a], at[c + 1] - at[a + 1], at[c + 2] - at[a + 2]], m = cross(u, v); for (const k of [a, b, c]) for (let q = 0; q < 3; q += 1) n[k + q] += m[q]; } return n; };
  function whole(S) {
    const f = lidded(S), at = new Float64Array(many * 3), done = new Map(); verts.forEach((v, i) => { let p; if (v.of === 'skin' && v.p[0] < 0) { p = done.get(`${-v.p[0]},${v.p[1]},${v.p[2]}`); if (p) p = [-p[0], p[1], p[2]]; } p ??= place(v, S, f); if (v.of === 'skin' && v.p[0] > 0) done.set(`${v.p[0]},${v.p[1]},${v.p[2]}`, p); at.set(p, i * 3); });
    const n = normalOf(at), out = new Float64Array(many * 3); verts.forEach((v, i) => { const p = [at[i * 3], at[i * 3 + 1], at[i * 3 + 2]]; let m = unit([n[i * 3], n[i * 3 + 1], n[i * 3 + 2]]); const k = v.of === 'skin' ? 1 : v.of === 'eye' ? ramp(7, 10, v.r) : v.of === 'mouth' ? ramp(8, 12, v.r) : 0; if (k > 0) { const s = slope(f, p); m = unit(m.map((q, j) => mix(q, s[j], k))); }
      if (v.of === 'lash') m = unit([p[0] - Math.sign(p[0]) * EYE.at[0], 0.5, 0.7]); if (v.of === 'eye' && v.r === 0) { const q = eyeRing(0, v.t, S); m = unit([0, q.upper ? -0.7 : 0.75, 0.66]); } if (v.of === 'tongue') m = unit([p[0] * 3, 0.8, p[2] - 0.45]); out.set(m, i * 3); }); return { at, n: out };
  }
  const rest = whole(REST), targets = [], differ = (name, to, way = null) => { const list = []; for (let i = 0; i < many; i += 1) { const d = [0, 1, 2].map((q) => to.at[i * 3 + q] - (way ? way.at[i * 3 + q] : rest.at[i * 3 + q])), m = [0, 1, 2].map((q) => to.n[i * 3 + q] - (way ? way.n[i * 3 + q] : rest.n[i * 3 + q])); if (len(...d) > 0.0006 || len(...m) > 0.03) list.push([i, d, m]); } targets.push({ name, list }); };
  for (const name of Object.keys(DOES)) { const end = whole(state(name)); differ(name, end); if (DOES[name].lid) differ(`${name}Half`, whole(state(name, true)), { at: rest.at.map((v, i) => (v + end.at[i]) / 2), n: rest.n.map((v, i) => (v + end.n[i]) / 2) }); }

  /* how deep each corner lies, how thin the flesh is there, how wet it is */
  const nb = P.nose.ball, nh = P.nose.hole, low = P.chin[1], look = verts.map((v, i) => {
    if (v.look) return v.look; const p = [rest.at[i * 3], rest.at[i * 3 + 1], rest.at[i * 3 + 2]], n = [rest.n[i * 3], rest.n[i * 3 + 1], rest.n[i * 3 + 2]]; let open = 0; for (const [d, w] of [[0.03, 0.3], [0.07, 0.3], [0.14, 0.25], [0.26, 0.15]]) open += w * clamp01(f0(...add(p, n, d)) / d);
    let ao = mix(0.42, 1, smooth(open)), thin = 0.12 * Math.exp(-((p[0] / 0.17) ** 2) - (((p[1] - nb[1] + 0.055) / 0.07) ** 2)) * ramp(nb[2] - 0.115, nb[2] + 0.035, p[2]), wet = 0.1 * Math.exp(-((p[0] / 0.1) ** 2) - (((p[1] - nb[1] - 0.016) / 0.1) ** 2)) * ramp(0.5, 0.7, p[2]);
    // Under the jaw the neck begins; inside the nostrils it is dark, but warm.
    if (P.tooth) { thin = 0; wet = 0.42; } else ao *= mix(0.3, 1, Math.max(ramp(low + 0.125, low + 0.245, p[1]), ramp(0.3, 0.62, len(p[0], (p[2] + 0.24) * 0.8)), ramp(0.6, 1, Math.max(0, n[2]))));
    const hole = Math.exp(-(((Math.abs(p[0]) - nh[0] - 0.005) / (nh[3] * 1.1)) ** 2) - (((p[1] - nh[1] - 0.022) / 0.026) ** 2)) * ramp(nh[2] - 0.155, nh[2] - 0.095, p[2]) * (P.tooth ? 0 : 1); ao *= 1 - 0.8 * hole; thin *= 1 - hole;
    if (v.of === 'eye') { const q = eyeRing(v.r, v.t, REST); ao = v.r < 2 ? 0.9 : q.upper ? mix(ao, [1, 1, 0.97, 0.94, 0.8, 0.56, 0.86, 1, 1, 1, 1][v.r], 0.85 * q.open ** 0.6 * EYE.fold) : Math.max(ao, 0.9); wet = v.r === 0 ? 1 : v.r === 1 ? (q.upper ? 0.2 : 0.7) : 0; }
    if (v.of === 'mouth') { ao = v.r < 3 ? [0.42, 0.46, 0.5][v.r] : v.r === 3 ? 0.62 : v.r === 4 ? 0.9 : ao; wet = v.r < 7 ? [0.05, 0.05, 0.1, 0.7, 0.62, 0.5, 0.2][v.r] : 0; }
    return [ao, thin, wet];
  });
  const uv = verts.map((v, i) => { if (v.uv) return v.uv; if (v.of === 'mouth') { const e = mouthRing(3, v.t, SHEET), k = [0.2, 0.55, 0.85][v.r], q = v.r < 3 ? { x: e.x * k, y: MOUTH.y + (e.y - MOUTH.y) * k } : mouthRing(v.r, v.t, SHEET); return onSheet([q.x, q.y, front(f0, q.x, q.y)]); } return onSheet([rest.at[i * 3], rest.at[i * 3 + 1], rest.at[i * 3 + 2]]); });
  void LIPS; void O; void dot;
  return { many, tris, rest, targets, look, uv, skin: SKIN, lash: [lashFrom, lashTo - lashFrom], ear: EAR };
}
