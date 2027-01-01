// The birds of "Animals and their babies" (mamta-shapes.js runs this): the red-brown village hen and her one yellow chick.
//
// Both stand on two legs with three toes ahead and one behind; the joint that seems to be a knee and bends backwards is a heel. The
// hen's feathers are laid over this skin when the lesson starts (app/src/builders/mamta-pankh.js): here she only gets the
// colour each of them takes. The chick wears down, which is short hair as the others have. The hen is 0.42 m high, her chick 0.11 m.
import { ball, Clay, clamp01, drop, mix, slab, smooth, tone } from './mamta-clay.js';
import { SIDES, colours, eyeMarks, eyeOf, flip, headFrame, len, lidHole, line, quick, r4, waves, write } from './mamta-head.js';

const HEN = {
  hips: [0, 0.235, -0.055], waist: [0, 0.235, -0.005], chest: [0, 0.230, 0.050], neck1: [0, 0.272, 0.088], neck2: [0, 0.322, 0.110], head: [0, 0.366, 0.122], down: 0.04, headSize: 0.092,
  thigh: [0.036, 0.205, -0.004], stifle: [0.046, 0.150, 0.034], hock: [0.042, 0.098, -0.018], hoofH: [0.042, 0.010, 0.000], tail: [[0, 0.268, -0.110], [0, 0.298, -0.150]],
  wing: [[0.064, 0.262, 0.062, 0.026, 0.011], [0.079, 0.248, 0.018, 0.043, 0.013], [0.081, 0.240, -0.042, 0.043, 0.012], [0.071, 0.240, -0.100, 0.027, 0.009], [0.058, 0.246, -0.142, 0.010, 0.006]], wrist: [0.080, 0.244, -0.020], shoulder: [0.056, 0.268, 0.056],
};
const CHICK = {
  hips: [0, 0.053, -0.014], waist: [0, 0.053, 0.000], chest: [0, 0.054, 0.012], neck1: [0, 0.066, 0.017], neck2: [0, 0.074, 0.020], head: [0, 0.085, 0.023], down: 0.02, headSize: 0.049,
  thigh: [0.0130, 0.0400, -0.002], stifle: [0.0165, 0.0310, 0.0090], hock: [0.0150, 0.0225, -0.0070], hoofH: [0.0150, 0.0035, -0.0010], tail: [[0, 0.056, -0.030], [0, 0.061, -0.040]],
  wing: [[0.0270, 0.0610, 0.0110, 0.0080, 0.0042], [0.0325, 0.0535, -0.0040, 0.0120, 0.0046], [0.0310, 0.0480, -0.0160, 0.0075, 0.0038], [0.0275, 0.0450, -0.0235, 0.0030, 0.0028]], wrist: [0.0330, 0.0520, -0.0100], shoulder: [0.0250, 0.0620, 0.0110],
};

async function bird(name, B, young) {
  const c = new Clay(), g = young ? 0.24 : 1, HF = headFrame(B.head, B.down, B.headSize), H = HF.at, k = B.headSize, eggs = (x, b, a, r) => ball(H(x, b, a), r.map((v) => v * k), HF.turn);
  c.bone('hips', null, B.hips).bone('waist', 'hips', B.waist).bone('chest', 'waist', B.chest).bone('neck1', 'chest', B.neck1).bone('neck2', 'neck1', B.neck2).bone('head', 'neck2', B.head).bone('jaw', 'head', H(0, -0.05, young ? 0.34 : 0.22)).bone('nose', 'head', H(0, 0, 0.4)).bone('tail1', 'hips', B.tail[0]).bone('tail2', 'tail1', B.tail[1]); if (!young) c.bone('comb', 'head', H(0, 0.24, 0.05));
  const spine = (x, y, z) => { const L = B.chest[2] - B.hips[2], a = smooth((z - B.hips[2]) / (L * 0.55)), b = smooth((z - B.waist[2]) / (L * 0.55)); return { hips: 1 - a, waist: a * (1 - b), chest: b }; };
  c.lump(0);
  if (young) c.add(ball([0, 0.0490, -0.003], [0.0325, 0.0310, 0.0370]), spine).add(ball([0, 0.052, 0.014], [0.026, 0.027, 0.024]), 'chest', 0.012).add(drop([0, 0.054, -0.026], [0, 0.0580, -0.0440], 0.0170, 0.0050), { tail1: 0.7, hips: 0.3 }, 0.012);
  else c.add(ball([0, 0.224, 0.026], [0.076, 0.080, 0.100]), spine).add(ball([0, 0.236, -0.052], [0.067, 0.066, 0.092], [0.30, 0, 0]), spine, 0.05).add(ball([0, 0.208, 0.074], [0.058, 0.064, 0.054]), 'chest', 0.04).add(ball([0, 0.190, -0.048], [0.058, 0.052, 0.064]), 'hips', 0.05).add(drop([0, 0.258, -0.090], [0, 0.312, -0.162], 0.043, 0.016), { tail1: 0.75, hips: 0.25 }, 0.04);
  const nape = (x, y, z) => { const q = clamp01((y - B.neck1[1] + 0.03 * g + (z - B.neck1[2]) * 0.4) / (B.head[1] - B.neck1[1] + 0.03 * g)); return { chest: 1 - smooth(q * 3), neck1: smooth(q * 3) * (1 - smooth((q - 0.36) / 0.36)), neck2: smooth((q - 0.36) / 0.36) }; };
  if (young) c.add(drop([0, 0.062, 0.012], [0, 0.082, 0.021], 0.0190, 0.0165), nape, 0.012); else c.add(drop([0, 0.256, 0.066], [0, 0.352, 0.116], 0.053, 0.0235), nape, 0.05);
  // The head: skull, face, a beak of two halves; the hen's comb and wattles.
  const under = (x, y, z) => { const [, b, a] = HF.from(x, y, z), lip = young ? -0.062 : -0.030, q = a > (young ? 0.40 : 0.26) && b < lip ? 1 : 0; return { head: 1 - q, jaw: q }; };
  if (young) c.lump(0.010).add(eggs(0, 0.06, 0.03, [0.480, 0.475, 0.485]), 'head').add(eggs(0, -0.06, 0.20, [0.34, 0.30, 0.30]), 'head', 0.05 * k).lump(0.004 * k).add(drop(H(0, -0.010, 0.46), H(0, -0.070, 0.800), 0.125 * k, 0.026 * k), 'head', 0, { reach: 0.03 * k }).add(drop(H(0, -0.105, 0.44), H(0, -0.120, 0.690), 0.088 * k, 0.024 * k), 'jaw', 0, { reach: 0.03 * k });
  else {
    c.lump(0.008).add(eggs(0, 0.055, 0.03, [0.205, 0.215, 0.250]), 'head').add(eggs(0, 0.010, 0.18, [0.150, 0.160, 0.170]), 'head', 0.08 * k).lump(0.006 * k).add(drop(H(0, 0.030, 0.295), H(0, -0.022, 0.560), 0.090 * k, 0.020 * k), 'head', 0, { reach: 0.03 * k }).add(drop(H(0, -0.062, 0.270), H(0, -0.068, 0.500), 0.062 * k, 0.018 * k), 'jaw', 0, { reach: 0.03 * k });
    c.lump(0.03 * k).add(slab(line([[...H(0, 0.200, 0.300), 0.03 * k, 0.036 * k], [...H(0, 0.265, 0.180), 0.05 * k, 0.040 * k], [...H(0, 0.290, 0.030), 0.055 * k, 0.040 * k], [...H(0, 0.265, -0.110), 0.045 * k, 0.034 * k]]), HF.U, 0.030 * k), 'comb', 0, { reach: 0.03 * k, tag: 'comb' }); for (const [a, b, top, r] of [[0.260, 0.235, 0.060, 0.046], [0.160, 0.285, 0.095, 0.050], [0.045, 0.300, 0.115, 0.052], [-0.070, 0.280, 0.100, 0.048], [-0.160, 0.250, 0.050, 0.040]]) c.add(drop(H(0, b, a), H(0, b + top, a - 0.045), r * 1.10 * k, r * 0.80 * k), 'comb', 0.05 * k, { reach: 0.03 * k, tag: 'comb' });
    for (const [n, s] of SIDES) { c.bone(`wattle${n}`, 'jaw', H(0.055 * s, -0.10, 0.23)); c.lump(0.02 * k).add(eggs(0.062 * s, -0.205, 0.235, [0.036, 0.115, 0.072]), `wattle${n}`, 0, { reach: 0.03 * k, tag: 'wattle' }).lump(0.03 * k).add(eggs(0.176 * s, -0.045, -0.010, [0.030, 0.060, 0.048]), 'head', 0, { reach: 0.03 * k, tag: 'lobe' }); }
  }
  const e = eyeOf(H(...(young ? [0.352, 0.080, 0.285] : [0.140, 0.070, 0.152])), HF.dir(...(young ? [0.80, 0.06, 0.60] : [0.90, 0.10, 0.42])), k, young ? { ball: 0.128, half: 0.118, high: 0.114, low: 0.110 } : { ball: 0.092, half: 0.084, high: 0.080, low: 0.076 });
  for (const [, s] of SIDES) c.lump(0.03 * k).add(ball(flip(e.at.map((v, i) => v - e.out[i] * e.ball * 0.30), s), e.ball * 1.16), 'head', 0, { reach: 0.03 * k });
  // Two wings that lie close, and two legs.
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s), wrist = f(B.wrist), u = young ? 0.30 : 1; c.bone(`wing${n}1`, 'chest', f(B.shoulder)).bone(`wing${n}2`, `wing${n}1`, wrist); c.lump(young ? 0.004 : 0.008).add(slab(line(B.wing.map(f)), [0.18 * s, 1, 0], young ? 0.0024 : 0.006), (x, y, z) => { const q = smooth((B.wrist[2] + 0.02 * g - z) / (0.05 * g)); return { [`wing${n}1`]: 1 - q, [`wing${n}2`]: q }; }, 0, { reach: young ? 0.003 : 0.006, tag: 'wing' });
    const [T, K, A, G] = [B.thigh, B.stifle, B.hock, B.hoofH].map(f), claw = young ? [0.0026, 0.0017] : [0.0062, 0.0040]; c.bone(`thigh${n}`, 'hips', T).bone(`shank${n}`, `thigh${n}`, K).bone(`shinH${n}`, `shank${n}`, A).bone(`hoofH${n}`, `shinH${n}`, G);
    c.lump(0.04 * u).add(drop(T, K, 0.041 * u, 0.027 * u), { [`thigh${n}`]: 0.8, hips: 0.2 }, 0).add(drop(K, A, 0.023 * u, 0.0088 * u), `shank${n}`, 0.02 * u); c.lump(0.006 * u).add(drop(A, G, young ? 0.0026 : 0.0072, young ? 0.0023 : 0.0062), `shinH${n}`, 0, { reach: 0.006 * u }).add(ball(A, young ? 0.0030 : 0.0090), { [`shank${n}`]: 0.4, [`shinH${n}`]: 0.6 }, 0.006 * u, { reach: 0.006 * u });
    const toe = (dx, dz, l) => c.add(drop([G[0], G[1] * 0.75, G[2]], [G[0] + dx * l * u, claw[1] * 0.95, G[2] + dz * l * u], claw[0], claw[1]), `hoofH${n}`, 0.004 * u, { reach: 0.005 * u, tag: 'toe' }); toe(0.42 * s, 0.90, 0.050); toe(0, 1, 0.058); toe(-0.42 * s, 0.90, 0.048); toe(-0.25 * s, -0.96, 0.028);
  }
  const lipB = young ? -0.088 : -0.030, from = young ? 0.45 : 0.27; c.cut((x, y, z) => { const [X, b, a] = HF.from(x, y, z); return Math.max(Math.abs(b - lipB + (young ? 0.06 : 0.02) * (a - from)) - 0.008, from - a, Math.abs(X) - 0.14) * k; }, 0.004 * k, { all: true, tag: 'mouth' }); for (const [, s] of SIDES) c.cut(lidHole(e, s), 0.006 * k, { all: true, tag: 'eye' }).cut(ball(H((young ? 0.080 : 0.066) * s, young ? 0.045 : 0.068, young ? 0.565 : 0.350), 0.016 * k), 0.004 * k, { all: true, tag: 'nostril' }); c.cut((x, y) => y - 0.0003, 0.001 * g, { all: true });

  const C = colours(young ? { body: '#ffd24a', back: '#f3b52e', belly: '#ffea9c', head: '#ffd855', beak: '#f08d2e', leg: '#ee9234', claw: '#a4612a', rim: '#b98a3a', wing: '#f0ae2a' } : { body: '#9a4a22', back: '#7f3718', breast: '#c0713a', belly: '#c98f56', hackle: '#d8862c', hackle2: '#b2571c', head: '#a8521f', tail: '#241a1c', wing: '#8a3f1c', comb: '#d3222a', comb2: '#a3141f', beak: '#e0a448', beak2: '#8a5a2a', leg: '#e2a63c', claw: '#6d5230', lobe: '#f2dfc8', rim: '#7a1d18' });
  const look = (p, n, wt, deep) => {
    const [x, y, z] = p, has = (re) => Object.entries(wt).reduce((q, [b, v]) => q + (re.test(b) ? v : 0), 0), s = x < 0 ? -1 : 1, wave = waves(x / g * 5, y / g * 5, z / g * 5), head = has(/^(head|jaw|nose|comb|wattle)/), neck = has(/^neck/), tail = has(/^tail/), wing = has(/^wing/), bare = has(/^(shinH|hoofH)/), shank = has(/^(thigh|shank)/), up = n[1];
    let col = tone(C.body, C.back, 0.8 * smooth((up + 0.1 + 0.2 * wave) / 0.7)), hair = young ? 0.85 : 0.10, comb = [0, -0.45, -1], one = 0, two = 0;
    if (young) { col = tone(col, C.belly, 0.8 * smooth((-up - 0.05 + 0.2 * wave) / 0.6)); col = tone(col, C.wing, 0.7 * smooth((wing - 0.3) / 0.4)); if (wing > 0.5) { hair = 0.55; comb = [0, -0.3, -1]; } if (tail > 0.4) comb = [0, 0.4, -1]; }
    else { col = tone(col, C.breast, smooth((z - 0.045 + 0.02 * wave) / 0.05) * smooth((0.6 - up) / 0.5)); col = tone(col, C.belly, 0.7 * smooth((-up - 0.35) / 0.4)); col = tone(col, tone(C.hackle2, C.hackle, smooth((y - 0.27) / 0.08)), smooth((neck - 0.25) / 0.35)); col = tone(col, C.wing, smooth((wing - 0.3) / 0.3)); col = tone(col, C.tail, smooth((tail - 0.45) / 0.35)); if (neck > 0.4) comb = [0, -1, -0.35]; }
    if (shank > 0.5 && y < B.stifle[1]) comb = [0, -1, -0.2];
    if (bare > 0.35 && y < B.hock[1] + 0.010 * g) { const q = smooth((bare - 0.35) / 0.25), ring = Math.sin(y / g * 900); col = tone(col, tone(C.leg, C.claw, 0.22 * smooth((ring - 0.2) / 0.5) * (y > 0.012 * g ? 1 : 0.4)), q); const far = Math.max(...[1].map(() => Math.hypot(x - B.hoofH[0] * s, z - B.hoofH[2]))); col = tone(col, C.claw, smooth((far - 0.042 * (young ? 0.30 : 1)) / (0.006 * g))); hair *= 1 - q; one = 0.35 * q; two = 1; }
    if (head > 0.45) {
      const [X, b, a] = HF.from(...p), ax = Math.abs(X), er = len(ax - 0, 0) * 0 + len(Math.abs(x) - e.at[0], y - e.at[1], z - e.at[2]) / e.ball, beak = young ? smooth((0.150 - len(ax, b + 0.045) + 0.10 * (a - 0.5)) / 0.02) * smooth((a - 0.40) / 0.03) : smooth((a - 0.305 + 0.05 * Math.abs(b)) / 0.02);
      col = young ? tone(C.head, C.belly, 0.6 * smooth((-b - 0.02) / 0.3)) : tone(C.head, C.hackle, 0.6 * smooth((0.05 - a) / 0.15)); hair = young ? 0.75 : 0.22; comb = HF.dir(0.3 * s, 0.1, -1);
      if (!young) { const face = smooth((1.95 - er + 0.25 * wave) / 0.35) * (1 - beak); col = tone(col, tone(C.comb, C.lobe, 0.15), 0.9 * face); hair *= 1 - face; const lobe = smooth((0.075 - len((ax - 0.19) * 0.6, b + 0.045, a + 0.010)) / 0.02); col = tone(col, C.lobe, lobe); const red = Math.max(has(/^comb/), has(/^wattle/)); if (red > 0.35) { const q = smooth((red - 0.35) / 0.2); col = tone(col, tone(C.comb, C.comb2, 0.45 * (0.5 + wave)), q); hair *= 1 - q; one = 0.30 * q; } }
      if (beak > 0.02 && !(has(/^(comb|wattle)/) > 0.4)) { col = tone(col, young ? C.beak : tone(C.beak, C.beak2, 0.75 * smooth((b - 0.0 + 0.4 * (0.45 - a)) / 0.06) * smooth((0.50 - a) / 0.12)), beak); hair *= 1 - beak; one = 0.45 * beak; }
      if (er < 1.34) { const q = smooth((1.30 - er) / 0.08); col = tone(col, C.rim, 0.85 * q); hair *= 1 - q; }
    }
    return { color: col.map((v) => v * (1 + 0.05 * wave)), hair, deep: mix(0.5, 1, smooth(deep * 1.05)), one, two, comb };
  };
  const mid = H(0, 0, 0.12), made = await c.bake({ box: young ? [[-0.050, -0.0008, -0.056], [0.050, 0.122, 0.072]] : [[-0.105, -0.0015, -0.200], [0.105, 0.430, 0.190]], h: quick || (young ? 0.00085 : 0.0017), tris: Number(process.env.TRIS ?? (young ? 2800 : 4000)), far: young ? 800 : 1000, look, soft: 4, big: g, weigh: [0.10, 0.36, 0.05], near: (x, y, z) => { const d = len(x, y - mid[1], z - mid[2]) / k, q = len(Math.abs(x) - e.at[0], y - e.at[1], z - e.at[2]) / k; return [mid, mix(1, 1.8, smooth((0.62 - d) / 0.15)) * mix(1, 1.6, smooth((0.16 - q) / 0.06))]; } });
  await write(name, made, { young, bird: true, eye: eyeMarks(e), corner: H(0, lipB, from).map(r4), lip: H(0, lipB, from + 0.16).map(r4), nose: H(0, lipB, young ? 0.72 : 0.56).map(r4), down: B.down, headSize: k, tall: B.chest[1], wing: B.wing, tail: B.tail, hoof: { hind: B.hoofH } });
}
export const BIRDS = { murgi: () => bird('murgi', HEN, false), chuza: () => bird('chuza', CHICK, true) };
