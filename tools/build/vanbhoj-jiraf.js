#!/usr/bin/env node
// Knead the giraffe of "Describing words" and write it down as numbers:
//   node tools/build/vanbhoj-jiraf.js     writes app/assets/textures/vanbhoj_jiraf.bin
//
// The shape is our own, made here out of round pieces (tools/build/vanbhoj-clay.js, after the horse and the camel of "First, second,
// third: the race"); no model of anybody else is in it. It looks along +z, its left side is +x, it stands on y = 0. It is made 3.2 m
// high to the tips of its horns; in the park it stands larger (app/src/builders/vanbhoj-jiraf.js). Its neck has four joints, so that
// it can bow down to a child in one soft bend. The brown patches are laid on there, in the light, or their edges would be as coarse as the net.
import { Clay, ball, clamp01, drop, leaf, mix, smooth, tone, slab } from './vanbhoj-clay.js';
import { SIDES, colours, cross, dot, eyeMarks, eyeOf, flip, headFrame, len, lidHole, line, near, quick, r4, unit, waves, write } from './vanbhoj-head.js';

const B = {
  g: 1.12, hips: [0, 1.66, -0.42], waist: [0, 1.70, -0.10], chest: [0, 1.74, 0.20], neck: [[0, 1.88, 0.44], [0, 2.19, 0.635], [0, 2.49, 0.775], [0, 2.78, 0.885]], head: [0, 3.02, 0.965], down: 0.52, k: 1.14,
  arm: [0.132, 1.60, 0.40], elbow: [0.138, 1.27, 0.275], knee: [0.114, 0.705, 0.315], hoofF: [0.112, 0.140, 0.300], thigh: [0.118, 1.58, -0.44], stifle: [0.150, 1.23, -0.305], hock: [0.114, 0.775, -0.565], hoofH: [0.115, 0.145, -0.530],
  tail: [[0, 1.73, -0.655], [0, 1.66, -0.705], [0, 1.55, -0.725], [0, 1.43, -0.728], [0, 1.31, -0.725], [0, 1.19, -0.722], [0, 1.00, -0.715]], tailR: [0.030, 0.021, 0.016, 0.0135, 0.0125, 0.020, 0.008],
  limb: { arm: [0.105, 0.074], fore: [0.066, 0.042], knee: 0.054, shin: [0.0335, 0.0305], ball: 0.0400, past: [0.0360, 0.0385], thigh: [0.155, 0.108], gaskin: [0.084, 0.044], hock: [0.037, 0.055, 0.048], cannon: [0.0340, 0.0315], u: 1.16 },
};
const D = {
  corner: 0.290, lip: -0.046, tip: 0.440, bridge: [[0, 0.020, 0.06], [0, -0.006, 0.350], 0.080, 0.045], jaw: [[0, -0.082, 0.11], [0, -0.074, 0.335], 0.052, 0.030],
  skull: [[0, 0.010, 0.012, [0.086, 0.086, 0.108]], [0, 0.058, 0.090, [0.052, 0.040, 0.070], 0.05]], muzzle: [0, -0.018, 0.384, [0.046, 0.042, 0.054]], nose: [0, -0.002, 0.408, [0.038, 0.031, 0.034]], chin: [0, -0.078, 0.366, [0.035, 0.026, 0.036]],
  cheek: [0.045, -0.052, 0.082, [0.038, 0.076, 0.098]], nostril: [[0.022, 0.016, 0.422], [0.040, 0.010, 0.396], 0.0070, 0.0055], wing: [0.030, -0.016, 0.402, [0.025, 0.026, 0.034]],
  eye: { at: [0.0690, 0.034, 0.122], out: [0.80, 0.28, 0.53], ball: 0.0440, half: 0.0405, high: 0.0290, low: 0.0265 },
  ear: [[0.070, 0.040, -0.046, 0.017, 0.018], [0.112, 0.058, -0.066, 0.031, 0.016], [0.162, 0.074, -0.086, 0.036, 0.012], [0.208, 0.080, -0.102, 0.024, 0.009], [0.238, 0.078, -0.110, 0.006, 0.007]],
  horn: [[0.036, 0.070, -0.012], [0.044, 0.128, -0.034], [0.049, 0.176, -0.050]],
};
const HUES = { back: '#e3c184', side: '#ecd09a', warm: '#f0dcb0', belly: '#f6e9cc', white: '#fbf2de', dark: '#6b3a1a', face: '#d2a263', black: '#3a251a', hoof: '#5c4837', deep: '#6e2a28', lip: '#6a4632', ear: '#e6b99c', rim: '#3a2316', mane: '#a4602c' };

function limbs(c) {
  const { g, limb: t } = B, { u } = t;
  const foot = ([x, y, z], bone) => { void y; c.add(drop([x, y, z], [x, 0.062 * u, z + 0.034 * u], ...t.past), bone, 0.014 * u, { reach: 0.012 }); c.lump(0.006 * u); for (const q of [-1, 1]) c.add(drop([x + q * 0.0235 * u, 0.038 * u, z + 0.022 * u], [x + q * 0.0210 * u, 0.022 * u, z + 0.082 * u], 0.0360 * u, 0.0245 * u), bone, 0.002, { reach: 0.006, tag: 'hoof' }); };
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s), [S, E, W, F] = [B.arm, B.elbow, B.knee, B.hoofF].map(f), [T, K, A, G] = [B.thigh, B.stifle, B.hock, B.hoofH].map(f), at = (p, x, y, z) => [p[0] + x, p[1] + y * g, p[2] + z * g];
    c.bone(`arm${n}`, 'chest', S).bone(`fore${n}`, `arm${n}`, E).bone(`shinF${n}`, `fore${n}`, W).bone(`hoofF${n}`, `shinF${n}`, F);
    c.lump(0.09 * g).add(drop(S, E, ...t.arm), { [`arm${n}`]: 0.75, chest: 0.25 }, 0.06 * g).add(drop(at(E, 0, -0.01, 0.02), W, ...t.fore), `fore${n}`, 0.06 * g)
      .add(ball(at(W, 0, 0, 0.008), [t.knee * 0.92, t.knee * 1.32, t.knee]), { [`fore${n}`]: 0.5, [`shinF${n}`]: 0.5 }, 0.03 * g).add(drop(W, F, ...t.shin), `shinF${n}`, 0.03 * g).add(drop(at(W, 0, -0.05, -0.022), at(F, 0, 0.02, -0.020), t.shin[1] * 0.72), `shinF${n}`, 0.018 * g)
      .add(ball(at(F, 0, 0, -0.004), [t.ball * 0.95, t.ball * 1.08, t.ball * 1.08]), { [`shinF${n}`]: 0.5, [`hoofF${n}`]: 0.5 }, 0.02 * g); foot(F, `hoofF${n}`);
    c.bone(`thigh${n}`, 'hips', T).bone(`shank${n}`, `thigh${n}`, K).bone(`shinH${n}`, `shank${n}`, A).bone(`hoofH${n}`, `shinH${n}`, G);
    c.lump(0.10 * g).add(drop(at(T, 0, -0.03, -0.02), K, ...t.thigh), { [`thigh${n}`]: 0.8, hips: 0.2 }, 0.06 * g)
      .add(ball(at(T, -0.006 * s, -0.13, -0.085), [t.thigh[1] * 0.84, 0.23 * g, 0.125 * g], [0.10, 0, 0]), { [`thigh${n}`]: 0.7, hips: 0.3 }, 0.08 * g).add(drop(K, A, ...t.gaskin), `shank${n}`, 0.06 * g)
      .add(drop(at(K, 0, -0.10, -0.06), at(A, 0, 0.03, -0.035), t.gaskin[1], t.hock[0] * 0.55), `shank${n}`, 0.03 * g)
      .add(ball(at(A, 0, 0.006, -0.008), t.hock), { [`shank${n}`]: 0.5, [`shinH${n}`]: 0.5 }, 0.03 * g).add(drop(at(A, 0, 0, 0.004), G, ...t.cannon), `shinH${n}`, 0.03 * g)
      .add(ball(at(G, 0, 0, -0.004), [t.ball * 0.95, t.ball * 1.08, t.ball * 1.08]), { [`shinH${n}`]: 0.5, [`hoofH${n}`]: 0.5 }, 0.02 * g); foot(G, `hoofH${n}`);
  }
}

const c = new Clay(), { g, k } = B, HF = headFrame(B.head, B.down, k), H = HF.at, C = colours(HUES);
c.bone('hips', null, B.hips).bone('waist', 'hips', B.waist).bone('chest', 'waist', B.chest); B.neck.forEach((p, i) => c.bone(`neck${i + 1}`, i ? `neck${i}` : 'chest', p)); c.bone('head', 'neck4', B.head).bone('jaw', 'head', H(0, -0.05, 0.075)).bone('nose', 'head', H(0, 0, D.tip - 0.02));
B.tail.slice(0, -1).forEach((p, i) => c.bone(`tail${i + 1}`, i ? `tail${i}` : 'hips', p));
const spine = (x, y, z) => { const a = smooth((z - B.hips[2] - 0.02) / 0.34), b = smooth((z - B.waist[2] - 0.02) / 0.32); return { hips: 1 - a, waist: a * (1 - b), chest: b }; };
// Along the neck: how far from the chest (0) to the head (5), measured along the line of its joints.
const J = [B.chest.map((v, i) => mix(v, B.neck[0][i], 0.55)), ...B.neck, B.head], along = (y, z) => { let best = 9, at = 0; for (let i = 0; i < 5; i += 1) { const [a, b] = [J[i], J[i + 1]], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp01(((y - a[1]) * dy + (z - a[2]) * dz) / (dy * dy + dz * dz)), d = Math.hypot(y - a[1] - dy * t, z - a[2] - dz * t); if (d < best) { best = d; at = i + t; } } return at; };
const nape = (x, y, z) => { const q = along(y, z), o = {}; let left = 1; ['chest', 'neck1', 'neck2', 'neck3', 'neck4'].forEach((n, i) => { const go = i < 4 ? smooth((q - i - 0.5) / 1.0) : 0; o[n] = left * (1 - go); left *= go; }); return o; };
// The trunk: short, high at the withers, the back falling away behind; a deep chest.
c.lump(0).add(ball([0, 1.605, 0.18], [0.205, 0.330, 0.330]), spine).add(ball([0, 1.590, -0.14], [0.222, 0.262, 0.360]), spine, 0.14).add(drop([0, 1.830, 0.24], [0, 1.690, -0.45], 0.120, 0.118), spine, 0.12).add(ball([0, 1.600, -0.440], [0.190, 0.226, 0.235]), 'hips', 0.12)
  .add(ball([0, 1.910, 0.285], [0.062, 0.105, 0.170], [-0.35, 0, 0]), 'chest', 0.12).add(ball([0, 1.590, 0.430], [0.130, 0.190, 0.140]), 'chest', 0.12).add(ball([0, 1.700, -0.610], [0.066, 0.08, 0.075]), 'hips', 0.08);
for (const [, s] of SIDES) c.add(ball(flip([0.072, 1.56, -0.60], s), [0.074, 0.155, 0.095]), 'hips', 0.08).add(ball(flip([0.120, 1.620, 0.385], s), [0.084, 0.285, 0.145], [-0.20, 0, 0]), 'chest', 0.12);
{ const way = line([[0, 1.690, 0.340, 0.180], [0, 1.920, 0.500, 0.142], [0, 2.200, 0.655, 0.112], [0, 2.490, 0.785, 0.094], [0, 2.770, 0.885, 0.081], [0, 2.965, 0.940, 0.074]], 3); for (let i = 0; i < way.length - 1; i += 1) c.add(drop(way[i].slice(0, 3), way[i + 1].slice(0, 3), way[i][3], way[i + 1][3]), nape, 0.10); }

const { corner } = D, front = D.tip - 0.045, lips = (a) => D.lip + 0.050 * clamp01((front - a) / (front - corner)) ** 1.6 + 0.12 * Math.max(0, a - front - 0.02), P = (p) => H(...p), egg = ([x, b, a, r], s = 1) => ball(H(x * s, b, a), r.map((v) => v * k), HF.turn);
const under = (x, y, z) => { const [, b, a] = HF.from(x, y, z), q = a > corner - 0.12 && b < lips(a) ? smooth((a - 0.05) / 0.10) : 0, side = clamp01((Math.abs(x) / k - 0.012) / 0.028) * (1 - smooth((len(a - corner - 0.012, (b - lips(corner)) * 1.1) - 0.012) / 0.05)); return { head: (1 - q) * (1 - side), jaw: q * (1 - side), [x > 0 ? 'lipL' : 'lipR']: side }; };
c.lump(0.05 * k); D.skull.forEach((e) => c.add(egg(e), 'head', (e[4] ?? 0.04) * k)); c.add(drop(P(D.bridge[0]), P(D.bridge[1]), D.bridge[2] * k, D.bridge[3] * k), 'head', 0.06 * k).add(egg(D.muzzle), under, 0.045 * k).add(egg(D.nose), 'nose', 0.03 * k, { reach: 0.03 * k });
for (const [n, s] of SIDES) {
  c.bone(`lip${n}`, 'head', H(0.05 * s, lips(corner), corner + 0.012)).bone(`brow${n}`, 'head', H(0.076 * s, 0.078, 0.13));
  c.add(egg(D.cheek, s), under, 0.05 * k).add(ball(H(0.073 * s, 0.054, 0.108), [0.036 * k, 0.032 * k, 0.052 * k], HF.turn), { head: 0.5, [`brow${n}`]: 0.5 }, 0.035 * k, { reach: 0.03 * k }).add(egg(D.wing, s), under, 0.03 * k, { reach: 0.015 * k });
}
c.lump(0.012 * k).add(drop(P(D.jaw[0]), P(D.jaw[1]), D.jaw[2] * k, D.jaw[3] * k), under, 0.03 * k, { reach: 0.014 * k }).add(egg(D.chin), 'jaw', 0.03 * k, { reach: 0.012 * k });
const e = eyeOf(P(D.eye.at), HF.dir(...D.eye.out), k, D.eye), rb = e.ball, inEye = (s) => (x, y, z) => { const p = [x * s - e.at[0], y - e.at[1], z - e.at[2]]; return [dot(p, e.right), dot(p, e.up), dot(p, e.out)]; };
for (const [n, s] of SIDES) { const f = inEye(s), lid = ball([0, 0.001, -0.10 * rb], [rb * 1.42, rb * 1.20, rb * 1.20]), brow = ball([0, rb * 0.98, rb * 0.34], [rb * 1.25, rb * 0.27, rb * 0.50]); c.add((x, y, z) => { const [l, u, o] = f(x, y, z); return lid(l, u, o); }, 'head', 0.02 * k, { reach: 0.01 }).add((x, y, z) => { const [l, u, o] = f(x, y, z); return brow(l, u + (0.55 * l * l) / rb, o); }, { head: 0.35, [`brow${n}`]: 0.65 }, 0.014 * k, { reach: 0.012 }); }
for (const [n, s] of SIDES) {
  const E = D.ear.map(([x, b, a, w, t]) => [...H(x * s, b, a), w * k, t * k]), Sd = unit([0.10 * s, 0.86, -0.42]), base = E[0], tip = E.at(-1), L = len(tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]), half = E[2];
  c.bone(`ear${n}1`, 'head', E[0].slice(0, 3)).bone(`ear${n}2`, `ear${n}1`, half.slice(0, 3)); const fore = unit(cross(Sd, unit([E[3][0] - E[1][0], E[3][1] - E[1][1], E[3][2] - E[1][2]]))), F = fore[2] < 0 ? fore.map((v) => -v) : fore;
  c.lump(0.022 * k).add(slab(line(E), Sd, 0.0060 * k), (x, y, z) => { const q = smooth((len(x - base[0], y - base[1], z - base[2]) / L - 0.35) / 0.35); return { [`ear${n}1`]: 1 - q, [`ear${n}2`]: q }; }, 0.012 * k, { reach: 0.03 * k, tag: 'ear' });
  c.cut(leaf(line(E.map(([x, y, z, w, t], i) => { const d = (0.0120 - (i ? 0 : 0.004)) * k; return [x + F[0] * d, y + F[1] * d, z + F[2] * d, w * (i ? 0.72 : 0.5), t * 0.90]; })), Sd), 0.006 * k, { tag: 'ear' });
  // Two short horns, covered with skin, thick and dark at their ends.
  const N = D.horn.map(([x, b, a]) => H(x * s, b, a)); c.lump(0.022 * k).add(drop(N[0], N[1], 0.0250 * k, 0.0175 * k), 'head', 0.01 * k, { reach: 0.006 }).add(drop(N[1], N[2], 0.0175 * k, 0.0205 * k), 'head', 0.01 * k, { reach: 0.006 }).add(ball(N[2], 0.0245 * k), 'head', 0.016 * k, { reach: 0.006 });
}
for (const [, s] of SIDES) c.lump(0.022 * k).add(ball([e.at[0] * s, e.at[1], e.at[2]], rb * 1.10), 'head', 0.02 * k, { reach: 0.02 * k });
limbs(c);
{ const T = B.tail, r = B.tailR, last = T.length - 2; c.lump(0.05 * g); for (let i = 0; i <= last; i += 1) c.add(drop(T[i], T[i + 1], r[i], r[i + 1]), `tail${i + 1}`, 0.012 * g, { tag: 'tail' }); c.add(ball([0, mix(T[5][1], T[6][1], 0.45), T[5][2]], [0.026, 0.085, 0.026]), 'tail6', 0.02, { tag: 'tail' }); }

const full = (p) => { const was = c.cuts, mine = c.groups.map((q) => q.cuts); c.cuts = []; c.groups.forEach((q) => { q.cuts = []; }); const d = c.field(...p); c.cuts = was; c.groups.forEach((q, i) => { q.cuts = mine[i]; }); return d; };
c.cut((x, y, z) => { const [X, b, a] = HF.from(x, y, z); return Math.max(Math.abs(b - lips(a)) - 0.0036 * Math.sqrt(clamp01((a - corner) / 0.11)) - 0.0003, corner - a, Math.abs(X) - 0.12, a - 0.5) * k; }, 0.0025 * k, { all: true, tag: 'mouth' });
for (const [, s] of SIDES) c.cut(drop(H(D.nostril[0][0] * s, D.nostril[0][1], D.nostril[0][2]), H(D.nostril[1][0] * s, D.nostril[1][1], D.nostril[1][2]), D.nostril[2] * k, D.nostril[3] * k), 0.007 * k, { all: true, tag: 'nostril' }).cut(lidHole(e, s), 0.006 * k, { all: true, tag: 'eye' });
c.cut((x, y) => y - 0.0005, 0.004 * g, { all: true });

/* Its coat. `two` says which way the hair is laid; the patches come later, where the coat is as light as `side`. */
const look = (p, n, w, deep) => {
  const [x, y, z] = p, has = (re) => Object.entries(w).reduce((s, [q, v]) => s + (re.test(q) ? v : 0), 0), s = x < 0 ? -1 : 1, a = Math.abs(x), wave = waves(x, y, z), fine = waves(x * 3, y * 3, z * 3), head = has(/^(head|jaw|lip|brow|nose|ear)/), ear = has(/^ear/), foreleg = has(/^(arm|fore|shinF|hoofF)/), hind = has(/^(thigh|shank|shinH|hoofH)/), tail = has(/^tail/), neck = has(/^neck/), up = n[1], q0 = along(y, z);
  let col = tone(C.side, C.back, 0.5 * smooth((up + 0.2 * wave) / 0.8)), hair = 0.26, comb = [0, -0.45, -1], two = 0, wet = 0, gape = [9, 0];
  col = tone(col, C.belly, 0.9 * smooth((-up - 0.35 + 0.2 * wave) / 0.4) * (1 - neck)); if (neck > 0.3) comb = [0, -0.85, -0.45];
  // A short brush of a mane, from the horns down to the withers.
  const crest = smooth((q0 - 0.35) / 0.3) * smooth((0.020 - a + 0.003 * fine) / 0.010) * smooth((-n[2] * 0.75 + up * 0.5 - 0.15) / 0.3) * (1 - smooth(ear * 3)); if (crest > 0 && y > 1.86) { const [, , A0] = HF.from(...p), on = crest * (head > 0.5 ? smooth((-0.02 - A0) / 0.03) : 1); col = tone(col, C.mane, on); hair = mix(hair, 1, on); comb = tone(comb, [0, 0.5, -0.9], on); }
  const limb = Math.max(foreleg, hind); if (limb > 0.35 && head < 0.3) {
    const fore = foreleg > hind, high = fore ? B.elbow[1] : B.stifle[1], inner = smooth((-n[0] * s - 0.1) / 0.5); two = smooth((limb - 0.4) / 0.3) * smooth((high + 0.06 - y) / 0.12); comb = [0, -1, two > 0.5 ? -0.12 : -0.5]; col = tone(col, C.belly, 0.8 * two * smooth((0.72 - y) / 0.25)); col = tone(col, C.belly, 0.6 * inner * two);
    const u = B.limb.u, nail = smooth((0.060 * u - y - 0.10 * (z - (fore ? B.hoofF[2] : B.hoofH[2]) - 0.05)) / 0.007); col = tone(col, tone(C.hoof, C.black, 0.4 * smooth((0.02 - y) / 0.02)), nail); hair = mix(hair, 0, smooth(nail * 2)); wet = 0.35 * nail;
  }
  if (tail > 0.4) { comb = [0, -1, 0.05]; two = 1; const q = smooth((B.tail[4][1] - 0.02 - y) / 0.12); col = tone(C.side, C.black, q); hair = mix(0.3, 1, q); }
  if (head > 0.45) {
    const [X, b, A] = HF.from(...p), ax = Math.abs(X), inside = full(p) / k, brow = smooth((n[1] * HF.U[1] + n[2] * HF.U[2] + 0.35 + 0.3 * wave) / 0.7), [l, u, o] = inEye(s)(...p), er = len(l / 1.2, u) / rb, round = o > -rb ? er : 9; two = 0; comb = HF.dir(0.35 * s * smooth(ax / 0.05), 0.02, -1); hair = 0.22;
    col = tone(C.warm, C.face, 0.55 * brow * smooth((0.34 - A) / 0.1)); col = tone(col, C.belly, 0.6 * smooth((-b - 0.02) / 0.05)); col = tone(col, C.belly, 0.7 * smooth((2.1 - round) / 0.7)); col = tone(col, C.belly, 0.45 * smooth((A - 0.33 + 0.01 * fine) / 0.05)); hair = mix(hair, 0.05, smooth((A - 0.37) / 0.04));
    // A soft brown-grey nose, darkest round the nostrils and along the lip.
    col = tone(col, tone(C.face, C.dark, 0.42), 0.62 * smooth((A - 0.385 + 0.012 * fine - 0.12 * Math.max(0, -b - 0.02)) / 0.045));
    // A brown brow between the horns, a few soft freckles on the cheek.
    col = tone(col, tone(C.face, C.dark, 0.35), 0.6 * smooth((0.045 - ax + 0.006 * fine) / 0.02) * smooth((b - 0.03) / 0.03) * smooth((0.24 - A) / 0.08));
    { const f = smooth((Math.sin(A * 95 + 3 * Math.sin(b * 60)) * Math.sin(b * 90 + 2 * Math.sin(A * 50 + s)) - 0.45) / 0.3) * smooth((A - 0.03) / 0.04) * smooth((0.27 - A) / 0.04) * smooth((round - 1.9) / 0.5) * smooth((0.02 - b) / 0.03) * smooth((b + 0.12) / 0.03); col = tone(col, tone(C.face, C.dark, 0.3), 0.55 * f); }
    if (b > 0.105 - 0.1 * A && ax > 0.012 && A < 0.03 && A > -0.09 && ear < 0.2) { const t = smooth((b - 0.150 + 0.004 * fine) / 0.016); col = tone(C.face, C.black, 0.9 * t); hair = mix(0.3, 0.75, t); comb = [0, 1, -0.2]; }
    if (o > -0.2 * rb) { const m = len(l / e.half, u / (u > 0 ? e.high : e.low)); if (m < 1.32) { const q = smooth((1.27 - m) / 0.10); col = tone(col, C.rim, 0.92 * q); hair = mix(hair, 0.02, q); wet = 0.5 * q; } hair = mix(hair, Math.min(hair, 0.12), smooth((1.45 - er) / 0.2)); }
    gape = [b - lips(A), clamp01((A - corner + 0.002) / 0.030)];
    if (A > corner - 0.004 && A < 0.48) { const d = Math.abs(b - lips(A)); if (inside < -0.0045 && d < 0.02) return { color: tone(C.lip, C.deep, smooth((-inside - 0.0045) / 0.01)), hair: 0, deep: mix(0.45, 1, clamp01((inside + 0.05) / 0.045)), one: 0.6, two: 0, comb: [0, 0, -1], gape }; col = tone(col, C.lip, 0.75 * smooth((0.0070 - d) / 0.0035)); hair = mix(hair, 0.02, smooth((0.012 - d) / 0.005)); }
    { const m = near([ax, b, A], [mix(D.nostril[0][0], D.nostril[1][0], 0.45), mix(D.nostril[0][1], D.nostril[1][1], 0.45), D.nostril[0][2] - 0.010], 0.030), q = smooth((m - 0.25) / 0.45); col = tone(col, tone(C.dark, C.black, 0.6), 0.85 * q); if (inside < -0.0025 && m > 0.3) { wet = 0.4; hair = 0; } }
    if (ear > 0.5) { const hollow = smooth((-inside - 0.0025) / 0.005); comb = [0.9 * s, 0.2, -0.3]; two = 0; col = tone(C.warm, C.face, 0.5); hair = 0.4; col = tone(col, tone(C.ear, C.belly, 0.35), hollow); hair = mix(hair, 0.45, hollow); }
  }
  return { color: col.map((v) => v * (1 + 0.035 * wave)), hair: Math.min(1, hair), deep: mix(0.5, 1, smooth(deep * 1.05)), one: wet, two, comb, gape };
};
const mid = H(0, 0, 0.2), tip = P([0, 0, D.tip]), t0 = Date.now();
const made = await c.bake({ box: [[-0.36, -0.004, -0.86], [0.36, 3.34, 1.52]], h: quick || 0.0084, tris: Number(process.env.TRIS ?? 6200), far: 1700, mid: 3000, look, soft: 7, big: 2.6 * g, weigh: [0.16, 0.22, 0.05], near: (x, y, z) => { const d = len(x, y - mid[1], z - mid[2]) / k, q = len(Math.abs(x) - e.at[0], y - e.at[1], z - e.at[2]) / k, m = len(x, y - tip[1], z - tip[2]) / k; return [mid, mix(1, 2.1, smooth((0.42 - d) / 0.14)) * mix(1, 1.8, smooth((0.11 - q) / 0.05)) * mix(1, 1.4, smooth((0.12 - m) / 0.05))]; } });
await write('jiraf', made, { eye: eyeMarks(e), corner: H(0, lips(corner), corner).map(r4), lip: H(0, lips(front + 0.02), front + 0.02).map(r4), nose: P([0, 0, D.tip]).map(r4), brow: H(0, 0.09, 0.11).map(r4), down: B.down, headSize: k, tall: B.chest[1], ears: 'side', hoof: { front: B.hoofF, hind: B.hoofH }, tail: B.tail, chin: P(D.chin.slice(0, 3)).map(r4), poll: H(0, 0.085, -0.03).map(r4) });
console.log(`  ${((Date.now() - t0) / 1000).toFixed(1)} s`);
