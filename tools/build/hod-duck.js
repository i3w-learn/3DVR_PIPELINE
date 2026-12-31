// The duck of "First, second, third: the race" (hod-shapes.js runs this): a round white village duck, last in the race and everybody's darling.
//
// She stands on two short legs set far back; the joint that bends backwards is a heel. Webbed feet, a broad soft bill whose line
// ends in a smile, two curls on her tail (laid on in the lesson, hod-janwar.js). Her down is short hair, as the others have; her wings lie close and can
// open and beat. She is 0.50 m high.
import { Clay, ball, clamp01, drop, leaf, mix, slab, smooth, tone } from './hod-clay.js';
import { SIDES, colours, eyeMarks, eyeOf, flip, headFrame, len, lidHole, line, quick, r4, waves, write } from './hod-head.js';

const B = {
  hips: [0, 0.200, -0.070], waist: [0, 0.200, 0.000], chest: [0, 0.205, 0.075], neck1: [0, 0.262, 0.122], neck2: [0, 0.330, 0.138], head: [0, 0.408, 0.146], down: 0.05, k: 0.178,
  thigh: [0.044, 0.165, -0.022], stifle: [0.057, 0.118, 0.016], hock: [0.052, 0.074, -0.034], hoofH: [0.052, 0.013, -0.012], tail: [[0, 0.232, -0.165], [0, 0.262, -0.215]],
  wing: [[0.080, 0.246, 0.098, 0.030, 0.018], [0.108, 0.226, 0.045, 0.054, 0.021], [0.113, 0.214, -0.035, 0.057, 0.020], [0.099, 0.226, -0.120, 0.040, 0.015], [0.074, 0.252, -0.196, 0.012, 0.009]], wrist: [0.103, 0.218, -0.020], shoulder: [0.068, 0.250, 0.088],
};
export async function battakh() {
  const c = new Clay(), HF = headFrame(B.head, B.down, B.k), H = HF.at, { k } = B, egg = (x, b, a, r) => ball(H(x, b, a), r.map((v) => v * k), HF.turn);
  c.bone('hips', null, B.hips).bone('waist', 'hips', B.waist).bone('chest', 'waist', B.chest).bone('neck1', 'chest', B.neck1).bone('neck2', 'neck1', B.neck2).bone('head', 'neck2', B.head).bone('jaw', 'head', H(0, -0.09, 0.24)).bone('nose', 'head', H(0, 0, 0.4)).bone('tail1', 'hips', B.tail[0]).bone('tail2', 'tail1', B.tail[1]);
  const spine = (x, y, z) => { const L = B.chest[2] - B.hips[2], a = smooth((z - B.hips[2]) / (L * 0.55)), b = smooth((z - B.waist[2]) / (L * 0.55)); return { hips: 1 - a, waist: a * (1 - b), chest: b }; };
  c.lump(0).add(ball([0, 0.192, 0.015], [0.103, 0.094, 0.150], [-0.10, 0, 0]), spine).add(ball([0, 0.202, -0.095], [0.082, 0.070, 0.112], [0.22, 0, 0]), spine, 0.06).add(ball([0, 0.200, 0.098], [0.082, 0.088, 0.078]), 'chest', 0.05).add(drop([0, 0.222, -0.150], [0, 0.276, -0.246], 0.044, 0.013), { tail1: 0.75, hips: 0.25 }, 0.05);
  const nape = (x, y, z) => { const q = clamp01((y - B.neck1[1] + 0.035 + (z - B.neck1[2]) * 0.4) / (B.head[1] - B.neck1[1] + 0.035)); return { chest: 1 - smooth(q * 3), neck1: smooth(q * 3) * (1 - smooth((q - 0.36) / 0.36)), neck2: smooth((q - 0.36) / 0.36) }; };
  c.add(drop([0, 0.240, 0.108], [0, 0.385, 0.142], 0.066, 0.0385), nape, 0.05);
  // Head and bill.
  const lipAt = (a) => -0.100 + 0.085 * smooth((0.46 - a) / 0.20), under = (x, y, z) => { const [, b, a] = HF.from(x, y, z), q = a > 0.27 && b < lipAt(a) ? 1 : 0; return { head: 1 - q, jaw: q }; };
  c.lump(0.012).add(egg(0, 0.055, 0.02, [0.315, 0.315, 0.340]), 'head').add(egg(0, -0.030, 0.120, [0.265, 0.235, 0.255]), 'head', 0.06 * k);
  const bill = (list) => leaf(line(list.map(([b, a, w, t]) => [...H(0, b, a), w * k, t * k]), 3), [1, 0, 0]);
  c.lump(0.014 * k).add(bill([[0.030, 0.240, 0.150, 0.165], [-0.005, 0.390, 0.150, 0.110], [-0.040, 0.530, 0.170, 0.072], [-0.040, 0.660, 0.182, 0.056], [-0.026, 0.745, 0.130, 0.040]]), 'head', 0, { reach: 0.03 * k, tag: 'bill' }).add(bill([[-0.120, 0.250, 0.125, 0.085], [-0.150, 0.420, 0.135, 0.050], [-0.135, 0.580, 0.140, 0.038], [-0.112, 0.670, 0.095, 0.028]]), 'jaw', 0, { reach: 0.03 * k, tag: 'bill' });
  const e = eyeOf(H(0.262, 0.098, 0.138), HF.dir(0.90, 0.10, 0.44), k, { ball: 0.094, half: 0.086, high: 0.083, low: 0.080 });
  for (const [, s] of SIDES) c.lump(0.03 * k).add(ball(flip(e.at.map((v, i) => v - e.out[i] * e.ball * 0.30), s), e.ball * 1.16), 'head', 0, { reach: 0.03 * k });
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s); c.bone(`wing${n}1`, 'chest', f(B.shoulder)).bone(`wing${n}2`, `wing${n}1`, f(B.wrist)); c.lump(0.010).add(slab(line(B.wing.map(f)), [0.20 * s, 1, 0], 0.007), (x, y, z) => { const q = smooth((B.wrist[2] + 0.02 - z) / 0.05); return { [`wing${n}1`]: 1 - q, [`wing${n}2`]: q }; }, 0, { reach: 0.007, tag: 'wing' });
    const [T, K, A, G] = [B.thigh, B.stifle, B.hock, B.hoofH].map(f); c.bone(`thigh${n}`, 'hips', T).bone(`shank${n}`, `thigh${n}`, K).bone(`shinH${n}`, `shank${n}`, A).bone(`hoofH${n}`, `shinH${n}`, G);
    c.lump(0.04).add(drop(T, K, 0.046, 0.029), { [`thigh${n}`]: 0.8, hips: 0.2 }, 0).add(drop(K, A, 0.025, 0.0105), `shank${n}`, 0.02); c.lump(0.006).add(drop(A, G, 0.0088, 0.0080), `shinH${n}`, 0, { reach: 0.006 }).add(ball(A, 0.0108), { [`shank${n}`]: 0.4, [`shinH${n}`]: 0.6 }, 0.006, { reach: 0.006 });
    const at = (dx, dy, dz) => [G[0] + dx, dy, G[2] + dz], web = leaf([[...at(0, 0.0075, -0.002), 0.010, 0.0075], [...at(0.004 * s, 0.0052, 0.030), 0.030, 0.0046], [...at(0.006 * s, 0.0044, 0.056), 0.045, 0.0038], [...at(0.006 * s, 0.0040, 0.066), 0.040, 0.0034]], [1, 0, 0]);
    c.add(web, `hoofH${n}`, 0.005, { reach: 0.006, tag: 'web' }); for (const [dx, dz] of [[0.046 * s, 0.062], [0.006 * s, 0.080], [-0.032 * s, 0.066], [-0.010 * s, -0.026]]) c.add(drop([G[0], 0.010, G[2]], at(dx, 0.0050, dz), 0.0066, 0.0044), `hoofH${n}`, 0.004, { reach: 0.006, tag: 'web' });
  }
  c.cut((x, y, z) => { const [X, b, a] = HF.from(x, y, z); return Math.max(Math.abs(b - lipAt(a)) - 0.007, 0.275 - a, Math.abs(X) - 0.22) * k; }, 0.003 * k, { all: true, tag: 'mouth' });
  for (const [, s] of SIDES) c.cut(lidHole(e, s), 0.006 * k, { all: true, tag: 'eye' }).cut(ball(H(0.075 * s, 0.050, 0.415), 0.017 * k), 0.008 * k, { all: true, tag: 'nostril' }); c.cut((x, y) => y - 0.0003, 0.001, { all: true });

  const C = colours({ body: '#fbf7ee', back: '#f3ecdd', belly: '#fffdf8', head: '#fdfaf2', bill: '#f59a26', bill2: '#e07a14', leg: '#f08a1e', claw: '#c9681a', rim: '#8a5a2a', wing: '#f1e9d8', shade: '#bfb099' });
  const look = (p, n, wt, deep) => {
    const [x, y, z] = p, has = (re) => Object.entries(wt).reduce((q, [b, v]) => q + (re.test(b) ? v : 0), 0), s = x < 0 ? -1 : 1, wave = waves(x * 5, y * 5, z * 5), head = has(/^(head|jaw|nose)/), neck = has(/^neck/), tail = has(/^tail/), wing = has(/^wing/), bare = has(/^(shinH|hoofH)/), up = n[1];
    let col = tone(C.body, C.back, 0.6 * smooth((up + 0.1 + 0.2 * wave) / 0.7)), hair = 0.62, comb = [0, -0.45, -1], one = 0, two = 0; col = tone(col, C.belly, 0.8 * smooth((-up - 0.05 + 0.2 * wave) / 0.6));
    if (wing > 0.4) { const u = (B.wing[0][2] - z) / 0.28, v = (y - 0.215) / 0.05, row = Math.floor(v * 2.0 + 3), q = (u * 6 + row * 0.5) % 1, rim = smooth((Math.abs(q - 0.5) - 0.34) / 0.12) * smooth((u - 0.18) / 0.2); col = tone(tone(C.body, C.wing, 0.5), C.shade, 0.10 * rim); hair = 0.30; comb = [0, -0.25, -1]; }
    if (tail > 0.4) comb = [0, 0.4, -1]; if (neck > 0.4) { hair = 0.5; comb = [0, -1, -0.35]; }
    if (bare > 0.35 && y < B.hock[1] + 0.012) { const q = smooth((bare - 0.35) / 0.25), toe = Math.hypot(x - B.hoofH[0] * s, z - B.hoofH[2]); col = tone(col, tone(C.leg, C.claw, 0.35 * smooth((Math.sin(Math.atan2(x - B.hoofH[0] * s, z - B.hoofH[2] + 0.02) * 9) - 0.2) / 0.5) * smooth((toe - 0.02) / 0.02)), q); hair *= 1 - q; one = 0.4 * q; two = 1; }
    let gape = [9, 0];
    if (head > 0.45) {
      const [X, b, a] = HF.from(...p), ax = Math.abs(X), er = len(Math.abs(x) - e.at[0], y - e.at[1], z - e.at[2]) / e.ball, edge = 0.292 + 0.05 * smooth((b + 0.02) / 0.10) - 0.045 * smooth((ax - 0.05) / 0.08), beak = smooth((a - edge) / 0.018) * smooth((0.24 - ax) / 0.02);
      col = tone(C.head, C.belly, 0.6 * smooth((-b - 0.02) / 0.3)); hair = 0.42; comb = HF.dir(0.3 * s, 0.1, -1);
      if (beak > 0.02) { col = tone(col, tone(C.bill, C.bill2, 0.7 * smooth((lipAt(a) + 0.03 - b) / 0.05) + 0.5 * smooth((a - 0.70) / 0.05)), beak); hair *= 1 - beak; one = 0.55 * beak; }
      if (er < 1.34) { const q = smooth((1.24 - er) / 0.10); col = tone(col, C.rim, 0.55 * q); hair *= 1 - smooth((1.34 - er) / 0.12); }
    }
    return { color: col.map((v) => v * (1 + 0.025 * wave)), hair, deep: mix(0.6, 1, smooth(deep * 1.05)), one, two, comb, gape };
  };
  const mid = H(0, 0, 0.12), made = await c.bake({ box: [[-0.150, -0.0015, -0.270], [0.150, 0.505, 0.310]], h: quick || 0.0019, tris: Number(process.env.TRIS ?? 3800), far: 900, mid: 1900, look, soft: 4, big: 1, weigh: [0.10, 0.36, 0.05], near: (x, y, z) => { const d = len(x, y - mid[1], z - mid[2]) / k, q = len(Math.abs(x) - e.at[0], y - e.at[1], z - e.at[2]) / k; return [mid, mix(1, 1.7, smooth((0.70 - d) / 0.15)) * mix(1, 1.7, smooth((0.16 - q) / 0.06))]; } });
  await write('battakh', made, { bird: true, eye: eyeMarks(e), corner: H(0, lipAt(0.30), 0.30).map(r4), lip: H(0, -0.098, 0.60).map(r4), nose: H(0, -0.06, 0.77).map(r4), down: B.down, headSize: k, tall: B.chest[1], tail: B.tail, hoof: { hind: B.hoofH } });
}
