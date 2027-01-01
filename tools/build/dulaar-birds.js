// The green budgerigar of "Pets and how we care for them" (dulaar-shapes.js runs this): it sits upright on its perch, a round head with no
// neck to be seen, a yellow face, a small hooked beak under two blue pads, and a long tail that hangs behind the perch.
//
// Here is only its skin and the colour each feather takes; the feathers are laid over it when the lesson starts (app/src/builders/dulaar-pankh.js).
// It is 0.21 m high without the tail: half as large again as a real one, so that a small child sees its face.
import { ball, Clay, clamp01, drop, mix, slab, smooth, tone } from './dulaar-clay.js';
import { SIDES, colours, eyeMarks, eyeOf, flip, headFrame, len, lidHole, line, quick, r4, waves, write } from './dulaar-head.js';

const B = {
  hips: [0, 0.066, -0.030], waist: [0, 0.092, -0.014], chest: [0, 0.120, 0.000], neck1: [0, 0.140, 0.008], neck2: [0, 0.154, 0.013], head: [0, 0.171, 0.017], down: 0.05, headSize: 0.082,
  thigh: [0.019, 0.060, -0.004], stifle: [0.022, 0.040, 0.014], hock: [0.020, 0.022, -0.004], hoofH: [0.020, 0.0058, 0.002], tail: [[0, 0.046, -0.050], [0, 0.014, -0.076]],
  wing: [[0.040, 0.138, 0.012, 0.012, 0.006], [0.0480, 0.120, 0.000, 0.021, 0.008], [0.0485, 0.096, -0.020, 0.024, 0.008], [0.041, 0.068, -0.044, 0.017, 0.006], [0.029, 0.044, -0.064, 0.007, 0.004]], wrist: [0.0490, 0.112, -0.006], shoulder: [0.036, 0.134, 0.008],
};
async function budgie(name) {
  const c = new Clay(), HF = headFrame(B.head, B.down, B.headSize), H = HF.at, k = B.headSize, eggs = (x, b, a, r) => ball(H(x, b, a), r.map((v) => v * k), HF.turn);
  c.bone('hips', null, B.hips).bone('waist', 'hips', B.waist).bone('chest', 'waist', B.chest).bone('neck1', 'chest', B.neck1).bone('neck2', 'neck1', B.neck2).bone('head', 'neck2', B.head).bone('jaw', 'head', H(0, -0.13, 0.30)).bone('nose', 'head', H(0, 0, 0.4)).bone('tail1', 'hips', B.tail[0]).bone('tail2', 'tail1', B.tail[1]);
  const spine = (x, y) => { const q = clamp01((y - B.hips[1]) / (B.chest[1] - B.hips[1])); return { hips: 1 - smooth(q * 2), waist: smooth(q * 2) * (1 - smooth(q * 2 - 1)), chest: smooth(q * 2 - 1) }; };
  c.lump(0).add(ball([0, 0.094, -0.004], [0.0450, 0.0560, 0.0430], [0.30, 0, 0]), spine).add(ball([0, 0.124, 0.006], [0.0400, 0.0360, 0.0370]), 'chest', 0.02).add(drop([0, 0.070, -0.028], [0, 0.030, -0.066], 0.0290, 0.0090), { hips: 0.6, tail1: 0.4 }, 0.02);
  const nape = (x, y) => { const q = clamp01((y - 0.128) / 0.034); return { chest: 1 - smooth(q * 3), neck1: smooth(q * 3) * (1 - smooth((q - 0.36) / 0.36)), neck2: smooth((q - 0.36) / 0.36) }; };
  c.add(drop([0, 0.130, 0.006], [0, 0.166, 0.015], 0.0390, 0.0340), nape, 0.016);
  const under = (x, y, z) => { const [, b, a] = HF.from(x, y, z); return a > 0.40 && b < -0.175 ? { jaw: 1 } : { head: 1 }; };
  c.lump(0.010).add(eggs(0, 0.060, 0.030, [0.440, 0.400, 0.440]), 'head').add(eggs(0, -0.070, 0.190, [0.340, 0.290, 0.270]), 'head', 0.05 * k);
  // The beak: a hook that comes out from under the pads and points down, and a small spoon behind it.
  c.lump(0.004 * k).add(drop(H(0, 0.000, 0.420), H(0, -0.085, 0.545), 0.118 * k, 0.086 * k), 'head', 0, { reach: 0.03 * k }).add(drop(H(0, -0.085, 0.545), H(0, -0.215, 0.540), 0.086 * k, 0.024 * k), 'head', 0.05 * k, { reach: 0.03 * k }).add(drop(H(0, -0.190, 0.400), H(0, -0.225, 0.470), 0.080 * k, 0.048 * k), 'jaw', 0, { reach: 0.03 * k });
  for (const [, s] of SIDES) c.lump(0.010 * k).add(eggs(0.058 * s, 0.085, 0.462, [0.072, 0.052, 0.050]), 'head', 0, { reach: 0.02 * k });
  const e = eyeOf(H(0.292, 0.085, 0.290), HF.dir(0.72, 0.05, 0.69), k, { ball: 0.122, half: 0.104, high: 0.100, low: 0.098, round: 0.5 });
  for (const [, s] of SIDES) c.lump(0.03 * k).add(ball(flip(e.at.map((v, i) => v - e.out[i] * e.ball * 0.30), s), e.ball * 1.16), 'head', 0, { reach: 0.03 * k });
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s); c.bone(`wing${n}1`, 'chest', f(B.shoulder)).bone(`wing${n}2`, `wing${n}1`, f(B.wrist)); c.lump(0.005).add(slab(line(B.wing.map(f)), [0.12 * s, -0.62, 0.78], 0.0036), (x, y) => { const q = smooth((B.wrist[1] + 0.008 - y) / 0.03); return { [`wing${n}1`]: 1 - q, [`wing${n}2`]: q }; }, 0, { reach: 0.004, tag: 'wing' });
    const [T, K, A, G] = [B.thigh, B.stifle, B.hock, B.hoofH].map(f); c.bone(`thigh${n}`, 'hips', T).bone(`shank${n}`, `thigh${n}`, K).bone(`shinH${n}`, `shank${n}`, A).bone(`hoofH${n}`, `shinH${n}`, G);
    c.lump(0.012).add(drop(T, K, 0.0165, 0.0125), { [`thigh${n}`]: 0.8, hips: 0.2 }, 0).add(drop(K, A, 0.0105, 0.0052), `shank${n}`, 0.006); c.lump(0.002).add(drop(A, G, 0.0044, 0.0042), `shinH${n}`, 0, { reach: 0.004 });
    // Two toes ahead and two behind, as every parrot has.
    const toe = (dx, dz, l) => c.add(drop([G[0], G[1] * 0.80, G[2]], [G[0] + dx * l, 0.0028, G[2] + dz * l], 0.0040, 0.0025), `hoofH${n}`, 0.003, { reach: 0.004, tag: 'toe' }); toe(0.34 * s, 0.94, 0.021); toe(-0.28 * s, 0.96, 0.025); toe(0.40 * s, -0.92, 0.018); toe(-0.24 * s, -0.97, 0.016);
  }
  for (const [, s] of SIDES) c.cut(lidHole(e, s), 0.006 * k, { all: true, tag: 'eye' }).cut(ball(H(0.058 * s, 0.092, 0.508), 0.020 * k), 0.008 * k, { all: true, tag: 'nostril' }); c.cut((x, y) => y - 0.0003, 0.0003, { all: true });

  const C = colours({ body: '#4fae2c', breast: '#6cc636', belly: '#8fd04a', face: '#f6c21e', brow: '#fad03a', bar: '#2a2a1c', wing: '#33331f', cheek: '#4f66b8', spot: '#1c1c22', beak: '#d9b45a', beak2: '#b98c3a', pad: '#3f77d8', leg: '#a9a6b8', claw: '#5a5560', rim: '#f0dfae', tail: '#1e5a78' });
  const look = (p, n, wt, deep) => {
    const [x, y, z] = p, has = (re) => Object.entries(wt).reduce((q, [b, v]) => q + (re.test(b) ? v : 0), 0), s = x < 0 ? -1 : 1, wave = waves(x * 9, y * 9, z * 9), wing = has(/^wing/), bare = has(/^(shinH|hoofH)/), tail = has(/^tail/), [X, b, a] = HF.from(...p), ax = Math.abs(X), er = len(Math.abs(x) - e.at[0], y - e.at[1], z - e.at[2]) / e.ball, head = has(/^(head|jaw|nose|neck2)/);
    let col = tone(C.body, C.breast, smooth((n[2] + 0.2) / 0.8)), hair = 0.35, comb = [0, -1, -0.35], one = 0, two = 1; col = tone(col, C.belly, 0.5 * smooth((0.075 - y) / 0.03)); col = tone(col, C.wing, smooth((n[2] * -1 - 0.15) / 0.3) * smooth((y - 0.085) / 0.02)); col = tone(col, C.wing, smooth((wing - 0.3) / 0.3)); col = tone(col, C.tail, 0.6 * smooth((tail - 0.3) / 0.3));
    // The yellow mask ends in a round bib; behind it the head is barred.
    const mask = smooth((b + 0.62 + 0.03 * wave) / 0.05) * smooth((a + 0.06 + 0.55 * Math.max(0, b - 0.1)) / 0.10); col = tone(col, C.bar, smooth((b + 0.66) / 0.08) * smooth((0.08 - a) / 0.1)); col = tone(col, tone(C.face, C.brow, smooth(b / 0.3)), mask * smooth((head + smooth((b + 0.7) / 0.1) - 0.3) / 0.3));
    if (b > -0.7 && a > 0) { const cheek = smooth((0.115 - len((ax - 0.300) * 1.2, (b + 0.330) * 0.9)) / 0.03); col = tone(col, C.cheek, cheek); for (const [q, r] of [[0.075, -0.500], [0.215, -0.455]]) col = tone(col, C.spot, smooth((0.050 - len(ax - q, (b - r) * 0.8)) / 0.015)); }
    if (bare > 0.35 && y < B.hock[1] + 0.004) { const q = smooth((bare - 0.35) / 0.25); col = tone(col, tone(C.leg, C.claw, 0.25 * smooth((Math.sin(y * 2200 + z * 1500) - 0.2) / 0.5)), q); col = tone(col, C.claw, smooth((Math.hypot(x - B.hoofH[0] * s, z - B.hoofH[2]) - 0.0195) / 0.003)); hair *= 1 - q; one = 0.3 * q; }
    if (head > 0.4 && b > -0.35) {
      comb = HF.dir(0.4 * s, -0.25, -1); two = 0; hair = 0.34;
      const beak = smooth((0.150 - ax - 0.10 * Math.max(0, a - 0.5)) / 0.02) * smooth((a - 0.445 + 0.25 * Math.max(0, -b - 0.12)) / 0.025) * smooth((0.052 - b) / 0.02), pad = smooth((1.12 - len((ax - 0.058) / 0.078, (b - 0.085) / 0.058, (a - 0.468) / 0.075)) / 0.12); if (beak > 0.02) { col = tone(col, tone(C.beak, C.beak2, smooth((-b - 0.10) / 0.12)), beak); hair *= 1 - beak; one = 0.55 * beak; } if (pad > 0.02) { col = tone(col, C.pad, pad); hair *= 1 - pad; one = Math.max(one * (1 - pad), 0.25 * pad); }
      if (er < 1.40) { const q = smooth((1.34 - er) / 0.08); col = tone(col, C.rim, 0.75 * q); hair *= 1 - q; }
    }
    return { color: col.map((v) => v * (1 + 0.04 * wave)), hair, deep: mix(0.6, 1, smooth(deep * 1.05)), one, two, comb };
  };
  const mid = H(0, 0, 0.12), made = await c.bake({ box: [[-0.064, -0.0010, -0.086], [0.064, 0.220, 0.074]], h: quick || 0.00115, tris: Number(process.env.TRIS ?? 4200), far: 900, look, soft: 4, big: 0.5, weigh: [0.10, 0.36, 0.05], near: (x, y, z) => { const d = len(x, y - mid[1], z - mid[2]) / k, q = len(Math.abs(x) - e.at[0], y - e.at[1], z - e.at[2]) / k; return [mid, mix(1, 1.8, smooth((0.62 - d) / 0.15)) * mix(1, 1.8, smooth((0.16 - q) / 0.06)) * mix(1, 1.8, smooth((a0(x, y, z) - 0.36) / 0.05))]; } });
  function a0(x, y, z) { return HF.from(x, y, z)[2]; }
  await write(name, made, { bird: true, eye: eyeMarks(e), corner: H(0, -0.19, 0.40).map(r4), lip: H(0, -0.20, 0.47).map(r4), nose: H(0, -0.215, 0.54).map(r4), down: B.down, headSize: k, tall: B.chest[1], wing: B.wing, tail: B.tail, hoof: { hind: B.hoofH } });
}
export const BIRDS = { tota: () => budgie('tota') };
