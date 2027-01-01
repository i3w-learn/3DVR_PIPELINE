#!/usr/bin/env node
/**
 * Kneads the kitten of "Safe at home": silver grey above with soft darker bands, white below, a great round head, large round eyes that lie low, short thick legs.
 *   node tools/build/hifazat-billi.js     writes app/assets/textures/hifazat_billi.bin (app/src/builders/hifazat-billi.js brings it to life)
 *
 * The way of kneading is that of the animals of "Animals and their babies" (mamta-clay.js, mamta-head.js, mamta-paws.js); the kitten's own numbers and colours are here.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

import { TEXTURES_DIR } from '../lib/paths.js';
import { Clay, ball, clamp01, drop, leaf, mix, packed, slab, smooth, tone } from './mamta-clay.js';
import { SIDES, colours, cross, dot, eyeMarks, eyeOf, flip, headFrame, len, lidHole, line, near, quick, r4, unit, waves } from './mamta-head.js';

const KIT = {
  hips: [0, 0.090, -0.050], waist: [0, 0.090, -0.014], chest: [0, 0.089, 0.022], neck1: [0, 0.101, 0.046], neck2: [0, 0.116, 0.058], head: [0, 0.140, 0.066], down: 0.06, headSize: 0.285,
  arm: [0.0205, 0.072, 0.036], elbow: [0.022, 0.052, 0.022], knee: [0.019, 0.026, 0.029], hoofF: [0.019, 0.0105, 0.031], thigh: [0.020, 0.082, -0.048], stifle: [0.027, 0.056, -0.028], hock: [0.020, 0.030, -0.063], hoofH: [0.020, 0.0105, -0.055],
  tail: [[0, 0.102, -0.072], [0, 0.112, -0.086], [0, 0.126, -0.096], [0, 0.142, -0.101], [0, 0.158, -0.102], [0, 0.173, -0.099], [0, 0.187, -0.093]],
};
/** The numbers of the face, in lengths of the head: skull, muzzle, nose, mouth, eyes, ears [across, up, ahead, half width, half thickness]. */
const FACE = {
  skull: [0.034, 0.022, [0.172, 0.152, 0.146]], brow: [0.066, 0.078, [0.118, 0.070, 0.066]], muzzle: [[-0.036, 0.080, 0.070], [-0.056, 0.122, 0.042]], end: [-0.058, 0.128, [0.036, 0.028, 0.026]], pad: [0.021, -0.062, 0.137, [0.027, 0.024, 0.024]], nose: [-0.045, 0.156, [0.0165, 0.0120, 0.0110]], cheek: [0.104, -0.036, 0.046, [0.070, 0.074, 0.070]], jaw: [[-0.088, 0.056, 0.040], [-0.088, 0.110, 0.024]], chin: [-0.092, 0.119, [0.020, 0.015, 0.017]], corner: 0.106, lip: -0.080, rise: 0, mid: 0.0060, up: 0.0075, wide: 0.027,
  eye: { at: [0.071, 0.000, 0.1130], out: [0.30, 0.03, 0.95], ball: 0.0535, half: 0.0445, high: 0.0425, low: 0.0425, round: 0.5 }, ear: { line: [[0.100, 0.104, 0.000, 0.064, 0.018], [0.120, 0.150, 0.002, 0.060, 0.0125], [0.137, 0.198, 0.006, 0.042, 0.0100], [0.148, 0.234, 0.012, 0.020, 0.0085], [0.152, 0.250, 0.016, 0.006, 0.0070]], wide: [0.86, 0, -0.50], cut: 9 },
};
const LEGS = { arm: [0.0136, 0.0116], fore: [0.0112, 0.0098], knee: 0.0098, shin: [0.0093, 0.0091], thigh: [0.0182, 0.0148], ham: [0.0128, 0.020, 0.0165], gaskin: [0.0124, 0.0096], hock: [0.0088, 0.0100, 0.0094], cannon: [0.0088, 0.0087], paw: 0.50 };
const write = async (made, marks) => { const file = path.join(TEXTURES_DIR, 'hifazat_billi.bin'), out = (made.head.marks = marks, packed(made)); await fs.writeFile(file, out); console.log(`hifazat_billi.bin: ${made.head.corners} corners, ${made.head.faces} triangles, ${made.head.low} far, ${(out.length / 1024).toFixed(0)} KB`); };

function legs(c, B, t, g) {
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s), [S, E2, W, F] = [B.arm, B.elbow, B.knee, B.hoofF].map(f), [T, K, A, G] = [B.thigh, B.stifle, B.hock, B.hoofH].map(f), u = t.paw;
    const paw = ([x, y, z], bone) => { c.add(ball([x, 0.0175 * u, z + 0.016 * u], [0.0225 * u, 0.0185 * u, 0.0290 * u]), bone, 0.012 * u, { reach: 0.010 }); void y; c.lump(0.007 * u); for (const [q, a] of [[-1.5, 0.026], [-0.5, 0.036], [0.5, 0.036], [1.5, 0.026]]) c.add(ball([x + q * 0.0125 * u, 0.0135 * u, z + a * u], [0.0082 * u, 0.0125 * u, 0.0135 * u]), bone, 0.0025 * u, { reach: 0.006, tag: 'toe' }); };
    c.bone(`arm${n}`, 'chest', S).bone(`fore${n}`, `arm${n}`, E2).bone(`shinF${n}`, `fore${n}`, W).bone(`hoofF${n}`, `shinF${n}`, F);
    c.lump(0.05 * g).add(drop(S, E2, ...t.arm), { [`arm${n}`]: 0.75, chest: 0.25 }, 0.03 * g).add(drop(E2, W, ...t.fore), `fore${n}`, 0.03 * g).add(ball(W, t.knee), { [`fore${n}`]: 0.5, [`shinF${n}`]: 0.5 }, 0.015 * g).add(drop(W, F, ...t.shin), `shinF${n}`, 0.015 * g); paw(F, `hoofF${n}`);
    c.bone(`thigh${n}`, 'hips', T).bone(`shank${n}`, `thigh${n}`, K).bone(`shinH${n}`, `shank${n}`, A).bone(`hoofH${n}`, `shinH${n}`, G);
    c.lump(0.05 * g).add(drop(T, K, ...t.thigh), { [`thigh${n}`]: 0.8, hips: 0.2 }, 0.03 * g).add(ball([T[0], mix(T[1], K[1], 0.45), mix(T[2], K[2], 0.25) - 0.02 * g], t.ham, [0.15, 0, 0]), { [`thigh${n}`]: 0.7, hips: 0.3 }, 0.04 * g).add(drop(K, A, ...t.gaskin), `shank${n}`, 0.03 * g).add(ball(A, t.hock), { [`shank${n}`]: 0.5, [`shinH${n}`]: 0.5 }, 0.015 * g).add(drop(A, G, ...t.cannon), `shinH${n}`, 0.015 * g); paw(G, `hoofH${n}`);
  }
}

async function kitten() {
  const B = KIT, cat = true, young = true, c = new Clay(), g = 0.24, HF = headFrame(B.head, B.down, B.headSize), H = HF.at, k = B.headSize, F = FACE, eggs = (x, b, a, r) => ball(H(x, b, a), r.map((v) => v * k), HF.turn);
  c.bone('hips', null, B.hips).bone('waist', 'hips', B.waist).bone('chest', 'waist', B.chest).bone('neck1', 'chest', B.neck1).bone('neck2', 'neck1', B.neck2).bone('head', 'neck2', B.head).bone('jaw', 'head', H(0, -0.05, 0.06)).bone('nose', 'head', H(0, 0, F.nose[1]));
  B.tail.slice(0, 6).forEach((p, i) => c.bone(`tail${i + 1}`, i ? `tail${i}` : 'hips', p));
  const long = B.chest[2] - B.hips[2], spine = (x, y, z) => { const a = smooth((z - B.hips[2]) / (long * 0.55)), b = smooth((z - B.waist[2]) / (long * 0.55)); return { hips: 1 - a, waist: a * (1 - b), chest: b }; };
  // The trunk.
  c.lump(0).add(ball([0, 0.083, 0.021], [0.029, 0.031, 0.037]), spine).add(ball([0, 0.078, -0.013], [0.032, 0.032, 0.046]), spine, 0.02).add(ball([0, 0.086, -0.049], [0.027, 0.029, 0.029]), 'hips', 0.018).add(ball([0, 0.080, 0.042], [0.022, 0.025, 0.020]), 'chest', 0.016);
  for (const [, s] of SIDES) c.add(ball(flip([B.arm[0] * 0.92, B.arm[1] + 0.045 * g, B.arm[2] - 0.012 * g], s), [0.030 * g, 0.080 * g, 0.050 * g], [-0.2, 0, 0]), 'chest', 0.045 * g);
  const n0 = B.neck1[2] - 0.03 * g, n1 = B.head[2] - n0, nape = (x, y, z) => { const q = clamp01((z - n0 + (y - B.neck1[1]) * 0.7) / (n1 + (B.head[1] - B.neck1[1]) * 0.7)); return { chest: 1 - smooth(q * 3), neck1: smooth(q * 3) * (1 - smooth((q - 0.36) / 0.36)), neck2: smooth((q - 0.36) / 0.36) }; }, w = [0.0225, 0.0205, 0.0225, 0.020];
  c.add(drop([0, B.neck1[1], B.neck1[2] - 0.025 * g], H(0, 0.0, -0.02), w[0], w[1]), nape, 0.05 * g).add(drop([0, B.neck1[1] - 0.060 * g, B.neck1[2] - 0.010 * g], H(0, -0.045, 0.02), w[2], w[3]), nape, 0.05 * g);
  // The head. `lips`: the line of the mouth.
  const { corner } = F, lips = (a, ax = 0.03) => F.lip + F.rise * clamp01((corner + 0.08 - a) / 0.08) ** 1.6 + (F.up ? F.mid * (1 - smooth(ax / (0.46 * F.wide))) + F.up * smooth((ax - 0.46 * F.wide) / (0.6 * F.wide)) : F.mid * (1 - smooth(ax / 0.030))); // a small one: up under the nose, down and up again on both sides
  const under = (x, y, z) => { const [, b, a] = HF.from(x, y, z), q = a > corner - 0.10 && b < lips(a, Math.abs(x) / k) ? smooth((a - 0.03) / 0.09) * (F.up ? 1 - smooth((Math.abs(x) / k - 0.75 * F.wide) / 0.030) : 1) : 0, side = (F.up ? 0.5 : 1) * clamp01((Math.abs(x) / k - 0.014) / 0.024) * (1 - smooth((len(a - corner - 0.010, (b - lips(corner)) * 1.1) - 0.012) / 0.045)); return { head: (1 - q) * (1 - side), jaw: q * (1 - side), [x > 0 ? 'lipL' : 'lipR']: side }; };
  c.lump(0.05 * k).add(eggs(0, F.skull[0], F.skull[1], F.skull[2]), 'head').add(eggs(0, ...F.brow), 'head', 0.05 * k).add(drop(H(0, ...F.muzzle[0].slice(0, 2)), H(0, ...F.muzzle[1].slice(0, 2)), F.muzzle[0][2] * k, F.muzzle[1][2] * k), 'head', 0.045 * k).add(eggs(0, ...F.end), under, 0.035 * k).add(eggs(0, ...F.nose), 'nose', 0.012 * k, { reach: 0.018 * k });
  for (const [n, s] of SIDES) { c.bone(`lip${n}`, 'head', H(Math.min(0.046, F.wide * 0.95) * s, lips(corner), corner + 0.012)).bone(`brow${n}`, 'head', H(0.062 * s, F.brow[0] + 0.012, F.eye.at[2] - 0.012)); c.add(eggs(F.cheek[0] * s, F.cheek[1], F.cheek[2], F.cheek[3]), under, 0.045 * k).add(eggs(F.pad[0] * s, F.pad[1], F.pad[2], F.pad[3]), under, 0.018 * k, { reach: 0.014 * k }); }
  c.lump(0.012 * k).add(drop(H(0, ...F.jaw[0].slice(0, 2)), H(0, ...F.jaw[1].slice(0, 2)), F.jaw[0][2] * k, F.jaw[1][2] * k), under, 0.03 * k, { reach: 0.014 * k }).add(eggs(0, ...F.chin), 'jaw', 0.025 * k, { reach: 0.012 * k });
  const e = eyeOf(H(...F.eye.at), HF.dir(...F.eye.out), k, F.eye), rb = e.ball, inEye = (s) => (x, y, z) => { const p = [x * s - e.at[0], y - e.at[1], z - e.at[2]]; return [dot(p, e.right), dot(p, e.up), dot(p, e.out)]; };
  for (const [n, s] of SIDES) { const f = inEye(s), lid = F.eye.round ? ball([0, 0, -0.10 * rb], [rb * 1.20, rb * 1.12, rb * 1.06]) : ball([0, 0.001 * k, -0.12 * rb], [rb * 1.36, rb * 1.18, rb * 1.18]), brow = ball([0, rb * 0.98, rb * 0.24], [rb * 1.15, rb * 0.24, rb * 0.46]); c.add((x, y, z) => { const [l, v, o] = f(x, y, z); return lid(l, v, o); }, 'head', 0.022 * k, { reach: 0.01 * k }).add((x, y, z) => { const [l, v, o] = f(x, y, z); return brow(l, v + (0.5 * l * l) / rb, o); }, { head: 0.35, [`brow${n}`]: 0.65 }, 0.016 * k, { reach: 0.012 * k }); c.lump(0.022 * k).add(ball([e.at[0] * s, e.at[1], e.at[2]], rb * 1.10), 'head', 0.02 * k, { reach: 0.02 * k }); }
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s), E = F.ear.line.map(([x, b, a, ww, t]) => [...f(H(x, b, a)), ww * k, t * k]), Sd = unit([F.ear.wide[0] * s, F.ear.wide[1], F.ear.wide[2]]), m = E.length - 1, dirE = unit([E[m - 1][0] - E[1][0], E[m - 1][1] - E[1][1], E[m - 1][2] - E[1][2]]), N = unit(cross(Sd, dirE)), out = F.ear.hang ? N[0] * s < 0 : N[2] < 0, Fn = out ? N.map((v) => -v) : N, p1 = H(...F.ear.line[0].slice(0, 3)), p2 = H(...F.ear.line[2].slice(0, 3)), l2 = len(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]);
    c.bone(`ear${n}1`, 'head', f(p1)).bone(`ear${n}2`, `ear${n}1`, f(H(...F.ear.line[2].slice(0, 3)))); c.lump(0.024 * k).add(slab(line(E), Sd, 0.0075 * k), (x, y, z) => { const q = smooth((len(Math.abs(x) - p1[0], y - p1[1], z - p1[2]) / l2 - 0.65) / 0.6); return { [`ear${n}1`]: 1 - q, [`ear${n}2`]: q }; }, 0.010 * k, { reach: 0.03 * k, tag: 'ear' });
    if (!F.ear.hang) c.cut(leaf(line(E.slice(0, F.ear.cut).map(([x, y, z, ww, t], i) => { const d = (0.0125 - (i ? 0 : 0.004)) * k; return [x + Fn[0] * d, y + Fn[1] * d, z + Fn[2] * d, ww * (i ? (F.ear.cut < 9 && i === 2 ? 0.45 : 0.74) : 0.6), t * 0.95]; })), Sd), 0.006 * k, { tag: 'ear' });
  }
  legs(c, B, LEGS, g);
  { const T = B.tail, r = [0.0104, 0.0088, 0.0082, 0.0078, 0.0072, 0.0060, 0.0036]; c.lump(0.03 * g); for (let i = 0; i < 6; i += 1) c.add(drop(T[i], T[i + 1], r[i], r[i + 1]), `tail${i + 1}`, 0.010 * g, { tag: 'tail' }); }
  const full = (p) => { const own = c.groups.map((q) => q.cuts), was = c.cuts; c.cuts = []; c.groups.forEach((q) => { q.cuts = []; }); const d = c.field(...p); c.cuts = was; c.groups.forEach((q, i) => { q.cuts = own[i]; }); return d; };
  const h = 0.0011, ROW = 0.0032, nz = F.nose; // ROW: how far from the line of the lips their two rows of corners lie
  const rows = { w: ROW * k, of: (x, y, z) => { const [X, b, a] = HF.from(x, y, z), ax = Math.abs(X); return [(b - lips(a, ax)) * k, a > corner - 0.004 && a < 0.5 && ax < F.wide * (F.up ? 1.12 : 1) && Math.abs(b - lips(a, ax)) < 0.05]; } };
  c.cut(drop(H(0, nz[0] - nz[2][1] * 0.6, nz[1] + nz[2][2] * 0.75), H(0, lips(F.end[1], 0), F.end[1] + F.end[2][2] * 0.9), 0.0018 * k), 0.006 * k, { all: true });
  for (const [, s] of SIDES) (cat ? c : c.cut(drop(H(nz[2][0] * 0.42 * s, nz[0] - 0.002, nz[1] + nz[2][2] * 0.95), H(nz[2][0] * 0.95 * s, nz[0] - 0.001, nz[1] + nz[2][2] * 0.35), nz[2][0] * 0.20 * k, nz[2][0] * 0.14 * k), 0.004 * k, { all: true, tag: 'nostril' })).cut(lidHole(e, s, cat ? 1.1 : 0), (cat ? 0.010 : 0.006) * k, { all: true, tag: 'eye' });
  c.cut((x, y) => y - 0.0004, 0.002 * g, { all: true });

  /* the colours */
  const C = colours({ side: '#b9b6b2', back: '#8f8d8c', belly: '#f7f2ea', white: '#fffdf8', stripe: '#68666a', nose: '#eba49b', lip: '#7a5a55', rim: '#4a4148', ear: '#f0bcae', deep: '#7a3230', pad: '#e0a297' });
  const look = (p, n, wt, deep) => {
    const [x, y, z] = p, has = (re) => Object.entries(wt).reduce((q, [b, v]) => q + (re.test(b) ? v : 0), 0), s = x < 0 ? -1 : 1, ax0 = Math.abs(x), wave = waves(x / g * 2.4, y / g * 2.4, z / g * 2.4), head = has(/^(head|jaw|lip|brow|nose|ear)/), ear = has(/^ear/), fore = has(/^(arm|fore|shinF|hoofF)/), hind = has(/^(thigh|shank|shinH|hoofH)/), limb = Math.max(fore, hind), tail = has(/^tail/), neck = has(/^neck/), up = n[1];
    let col = tone(C.side, C.back, 0.9 * smooth((up - 0.10 + 0.25 * wave) / 0.7)), hair = young ? 0.72 : cat ? 0.55 : 0.50, comb = [0, -0.4, -1], two = 0, wet = 0, gape = HF.from(...p)[1] < lips(corner + 0.05, 0.03) ? [-9, 0] : [9, 0]; // (outside the mouth it only says on which side of it one is)
    const low = smooth((-up - 0.30 + 0.25 * wave) / 0.35), breast = smooth((z - (B.chest[2] + 0.045 * g)) / (0.05 * g)) * smooth((n[2] - 0.15 + 0.2 * wave) / 0.4) * (1 - smooth((y - B.neck2[1] - 0.02 * g) / (0.05 * g)));
    if (cat && head < 0.5 && tail < 0.4) { // stripes: hoops round the flanks that break and fork, a dark line along the back
      const h2 = Math.sin((z / g) * (young ? 62 : 54) + 1.4 * Math.sin((y / g) * 9 + z * 20 / g) + 0.8 * wave), st = smooth((h2 - 0.18) / 0.45) * smooth((up + 0.45) / 0.5), line_ = smooth((0.010 * g + 0.004 * g * wave - ax0) / (0.006 * g)) * smooth((up - 0.5) / 0.3); col = tone(col, C.stripe, 0.82 * Math.max(st, line_)); }
    if (neck > 0.3) comb = [0, -0.8, -0.6];
    col = tone(col, C.belly, low * (1 - 0.4 * limb)); col = tone(col, C.white, breast);
    if (limb > 0.35 && head < 0.3) { const high = fore > hind ? B.elbow[1] : B.stifle[1], q = smooth((limb - 0.4) / 0.3) * smooth((high + 0.03 * g - y) / (0.06 * g)), sock = (fore > hind ? 0.42 : 0.30) * high; two = q; comb = [0, -1, -0.1]; hair = mix(hair, young ? 0.5 : 0.32, q);
      if (cat) { const r = Math.sin((y / g) * 105 + 1.2 * Math.sin(z / g * 40) + wave); col = tone(col, C.stripe, 0.75 * q * smooth((r - 0.25) / 0.4) * smooth((n[0] * s + 0.55) / 0.5)); }
      col = tone(col, C.belly, 0.75 * q * smooth((-n[0] * s - 0.05) / 0.5)); col = tone(col, C.white, smooth((sock + 0.012 * g * wave - y) / (0.018 * g)) * smooth((limb - 0.5) / 0.3)); if (y < 0.006 * g + 0.001 && up < -0.4) { col = tone(col, C.pad, 0.9); hair = 0; } }
    if (tail > 0.4) { const i = B.tail.reduce((b, q, j) => { const d = len(y - q[1], z - q[2]); return d < b[1] ? [j, d] : b; }, [0, 9])[0]; hair = cat ? (young ? 0.8 : 0.7) : (young ? 0.8 : 1.0); const a = B.tail[Math.max(0, i - 1)], b = B.tail[Math.min(6, i + 1)]; comb = [0, b[1] - a[1], b[2] - a[2]]; if (cat) { const at = B.tail.slice(1).reduce((q, t2, j) => q + smooth((j + 1 === i ? 1 : j + 1 < i ? 1 : 0)), 0); void at; const run = (B.tail[0][2] - z) + (y - B.tail[0][1]) * (young ? 1 : 0.4); col = tone(col, C.stripe, 0.85 * Math.max(smooth((Math.sin((run / g) * (young ? 74 : 62)) - 0.05) / 0.4), i >= 6 ? 1 : 0)); } else { col = tone(col, C.belly, 0.6 * smooth((-(n[2]) + 0.1) / 0.6) * 0.6); if (i >= 5) col = tone(col, C.white, smooth((i - 4.4) / 1)); } }
    if (head > 0.45) {
      const [X, b, A] = HF.from(...p), ax = Math.abs(X), inside = full(p) / k, [l, v, o] = inEye(s)(...p), er = len(l / 1.2, v) / rb; two = 0; comb = HF.dir(0.4 * s * smooth(ax / 0.05), 0.05, -1); hair = young ? 0.55 : cat ? 0.42 : 0.30;
      const top = smooth((n[1] * HF.U[1] + n[2] * HF.U[2] + 0.20 + 0.3 * wave) / 0.6), front = smooth((A - F.muzzle[0][1]) / 0.06);
      col = tone(C.side, C.back, (cat ? 0.6 : 0.75) * top * (1 - 0.6 * front));
      if (cat) { // the M on the brow, a line from the eye, cheeks with two bands
        const m = Math.sin(ax * (young ? 112 : 122) + 0.9) * smooth((b - 0.055) / 0.02) * smooth((0.15 - A) / 0.05), band = Math.sin((b + 0.45 * ax) * 105 + 0.5) * smooth((ax - 0.085) / 0.02) * smooth((0.11 - A) / 0.04) * smooth((0.055 - b) / 0.03); col = tone(col, C.stripe, 0.85 * smooth((Math.max(m, band) - 0.15) / 0.35)); }
      const mask = cat ? smooth((A - 0.128 - 0.30 * Math.max(0, b + 0.015) + 0.012 * wave) / 0.020) * smooth((0.030 - b) / 0.03) : smooth((A - (young ? 0.165 : 0.205) - 0.5 * Math.max(0, b + 0.01) + 0.014 * wave) / 0.03); col = tone(col, C.white, mask); hair = mix(hair, 0.16, smooth((A - F.end[1] + 0.05) / 0.05));
      col = tone(col, C.white, 0.9 * smooth((-b - 0.055 + 0.01 * wave) / 0.03)); if (!cat) col = tone(col, C.white, 0.95 * smooth(((young ? 0.017 : 0.010) + 0.005 * wave - ax) / 0.008) * smooth((b - 0.01) / 0.02) * smooth((A - (young ? 0.02 : 0.06)) / 0.03)); // a white blaze, she and her puppy
      if (o > -rb) col = tone(col, cat ? C.white : C.belly, (cat ? (v > 0 ? 0.34 : 0.60) : 0.42) * smooth(((cat ? 1.42 : 1.75) - er - 0.15 * wave) / 0.4));
      const pad = 1 - smooth((len(X / (nz[2][0] * 1.05), (b - nz[0]) / (nz[2][1] * 1.12), (A - nz[1] - 0.004) / (nz[2][2] * 1.25)) - 0.92) / 0.14); if (pad > 0.05) { col = tone(col, C.nose, (cat ? 0.25 : 1) * pad); hair *= 1 - pad; wet = (cat ? 0 : 0.95) * pad; } // (a cat's nose is a small thing of its own: mamta-janwar.js)
      if (o > -0.2 * rb) { const m = len(l / e.half, v / (v > 0 ? e.high : e.low)); if (m < 1.30) { const q = smooth(((cat ? 1.17 : F.eye.round ? 1.10 : 1.15) - m) / 0.07); col = tone(col, C.rim, 0.92 * q); hair = mix(hair, 0.02, smooth((1.28 - m) / 0.1)); wet = 0.4 * q; } hair = mix(hair, Math.min(hair, 0.12), smooth((1.45 - er) / 0.2)); }
      gape = [(b - lips(A, ax)) / ROW, clamp01((A - corner + 0.002) / (F.fold ? 0.055 : 0.030)) * (F.up ? 1 - smooth((ax - (cat ? 0.55 : 0.80) * F.wide) / ((cat ? 0.50 : 0.25) * F.wide)) : 1)];
      if (cat || F.fold) col = tone(col, C.lip, 0.30 * Math.exp(-((F.up ? (ax - 0.95 * F.wide) ** 2 : (A - corner - 0.004) ** 2 + (ax < 0.02 ? 1 : 0)) + (b - lips(A, ax)) ** 2) / 0.0085 ** 2) * (A > 0.05 ? 1 : 0));
      if (A > corner - 0.004 && A < 0.45) hair = mix(hair, 0.02, smooth((0.013 - Math.abs(b - lips(A, ax))) / 0.004) * gape[1]); // the line itself is drawn by the light (mamta-body.js)
      if (!cat && near([ax, b, A], [nz[2][0] * 0.68, nz[0], nz[1] + nz[2][2] * 0.7], nz[2][0] * 0.5) > 0.35 && inside < -0.0016) { col = tone(col, C.rim, 0.9); hair = 0; }
      if (ear > 0.5) { const q = F.ear.hang ? 0 : smooth((-inside - 0.003) / 0.005); comb = F.ear.hang ? [0.2 * s, -1, 0.1] : [0.2 * s, 1, 0]; col = tone(cat ? C.side : young ? C.ear : C.side, cat ? C.stripe : C.back, F.ear.hang ? 0.35 + 0.25 * wave : 0.35); col = tone(col, tone(C.ear, C.white, 0.25), q); hair = mix(F.ear.hang ? 0.45 : 0.24, 0.5, q); }
    }
    return { color: col.map((v) => v * (1 + 0.05 * wave)), hair: Math.min(1, hair), deep: mix(0.5, 1, smooth(deep * 1.05)), one: wet, two, comb, gape };
  };
  const box = [[-0.060, -0.001, -0.125], [0.060, 0.235, 0.140]], mid = H(0, 0, 0.10), eyeC = e.at, seam = (x, y, z) => { const [X, b, A] = HF.from(x, y, z), ax = Math.abs(X); return A > corner - 0.02 && ax < F.wide + 0.02 ? 1 - smooth((Math.abs(b - lips(A, ax)) - 0.012) / 0.014) : 0; } /* along the lips the net is finer */, tip = H(0, nz[0] - 0.02, nz[1]);
  const made = await c.bake({ rows, box, h: quick || h, tris: Number(process.env.TRIS ?? 4900), far: 1000, look, soft: 6, big: g * 1.2, weigh: cat ? [0.12, 0.42, 0.05] : [0.14, 0.24, 0.05], near: (x, y, z) => { const d = len(x, y - mid[1], z - mid[2]) / k, q = len(Math.abs(x) - eyeC[0], y - eyeC[1], z - eyeC[2]) / k; return [mid, mix(1, 1.8, smooth((0.32 - d) / 0.10)) * mix(1, F.eye.round ? 2.6 : 1.7, smooth((0.10 - q) / 0.05)) * mix(1, cat ? 2.1 : 2.8, smooth((0.075 - len(x, y - tip[1], z - tip[2]) / k) / 0.03)) * mix(1, 2.2, seam(x, y, z))]; } });
  await write(made, { young, lips: C.lip.map(r4), eye: eyeMarks(e), corner: H(0, lips(corner), corner).map(r4), lip: H(0, lips(F.end[1]), F.end[1]).map(r4), nose: H(0, nz[0], nz[1] + nz[2][2]).map(r4), brow: H(0, 0.09, 0.08).map(r4), pad: F.pad.slice(0, 3).map(r4), whiskers: SIDES.map(([, s]) => H(F.pad[0] * 1.45 * s, F.pad[1] + 0.004, F.pad[2] + 0.010).map(r4)), down: B.down, ...(cat ? { snout: { size: r4(nz[2][0] * k * (young ? 0.94 : 0.90)), ahead: young ? 0.46 : 0.26, turn: r4(B.down), hue: C.nose.map(r4), deep: tone(C.nose, C.rim, 0.75).map(r4) } } : {}), ears: F.ear.hang ? 'hang' : 'up', headSize: k, tall: B.chest[1], hoof: { front: B.hoofF, hind: B.hoofH } });
}
await kitten();
