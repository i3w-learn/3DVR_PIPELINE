// The animals on four legs of "Animals of the hot desert and the cold snow" (yatra-shapes.js runs this): camel, desert fox, polar bear, yak,
// snow leopard, mountain goat.
//
// All six come out of one recipe: skull, muzzle, ears, eyes, trunk, neck, legs and tail are numbers (yatra-panje-ank.js, yatra-khur-ank.js), so that each is
// known by its outline alone. What only one of them has (a hump, horns, a beard, a skirt of hair) its record adds by itself (`extra`), and how it is coloured too (`paint`).
import { Clay, ball, clamp01, drop, leaf, mix, slab, smooth, tone } from './yatra-clay.js';
import { SIDES, colours, cross, dot, eyeMarks, eyeOf, flip, headFrame, len, lidHole, line, near, quick, r4, unit, waves, write } from './yatra-head.js';
import { PANJE } from './yatra-panje-ank.js';
import { KHUR } from './yatra-khur-ank.js';

const ALL = { ...KHUR, ...PANJE };

function legs(c, B, t, g) {
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s), [S, E2, W, F] = [B.arm, B.elbow, B.knee, B.hoofF].map(f), [T, K, A, G] = [B.thigh, B.stifle, B.hock, B.hoofH].map(f), u = t.paw;
    const paw = t.hoof ? ([x, y, z], bone) => { // two hooves with a cleft, and two small claws behind
      const thin = t.shin[1]; void y; c.add(drop([x, y, z], [x, 0.062 * u, z + 0.034 * u], thin, thin * 1.02), bone, 0.014 * u, { reach: 0.012 }).add(ball([x, t.claw, z - 0.028 * u], [0.028 * u, 0.018 * u, 0.018 * u]), bone, 0.014 * u, { reach: 0.01 }); c.lump(0.006 * u); for (const q of [-1, 1]) c.add(drop([x + q * 0.0215 * u, 0.032 * u, z + 0.026 * u], [x + q * 0.0195 * u, 0.020 * u, z + 0.070 * u], 0.0285 * u, 0.0215 * u), bone, 0.002, { reach: 0.006, tag: 'hoof' });
    } : t.pad ? ([x, y, z], bone) => { // a camel's: broad and soft as a cushion, two toes with a nail each
      c.add(drop([x, y, z], [x, 0.060 * u, z + 0.030 * u], t.shin[1] * 1.02, 0.056 * u), bone, 0.03 * u, { reach: 0.012 }).add(ball([x, 0.030 * u, z + 0.030 * u], [0.104 * u, 0.034 * u, 0.104 * u]), bone, 0.035 * u, { reach: 0.012 }); for (const q of [-1, 1]) c.add(ball([x + q * 0.056 * u, 0.031 * u, z + 0.090 * u], [0.050 * u, 0.033 * u, 0.064 * u], [0, q * 0.32, 0]), bone, 0.012 * u, { reach: 0.01, tag: 'toe' }); c.lump(0.004 * u); for (const q of [-1, 1]) c.add(ball([x + q * 0.070 * u, 0.034 * u, z + 0.146 * u], [0.019 * u, 0.018 * u, 0.017 * u]), bone, 0.002 * u, { reach: 0.008, tag: 'nail' });
    } : ([x, y, z], bone) => { c.add(ball([x, 0.0175 * u, z + 0.016 * u], [0.0225 * u, 0.0185 * u, 0.0290 * u]), bone, 0.012 * u, { reach: 0.010 }); void y; c.lump(0.007 * u); for (const [q, a] of [[-1.5, 0.026], [-0.5, 0.036], [0.5, 0.036], [1.5, 0.026]]) c.add(ball([x + q * 0.0125 * u, 0.0135 * u, z + a * u], [0.0082 * u, 0.0125 * u, 0.0135 * u]), bone, 0.0025 * u, { reach: 0.006, tag: 'toe' }); };
    c.bone(`arm${n}`, 'chest', S).bone(`fore${n}`, `arm${n}`, E2).bone(`shinF${n}`, `fore${n}`, W).bone(`hoofF${n}`, `shinF${n}`, F);
    c.lump(0.05 * g).add(drop(S, E2, ...t.arm), { [`arm${n}`]: 0.75, chest: 0.25 }, 0.03 * g).add(drop(E2, W, ...t.fore), `fore${n}`, 0.03 * g).add(ball(W, t.knee), { [`fore${n}`]: 0.5, [`shinF${n}`]: 0.5 }, 0.015 * g).add(drop(W, F, ...t.shin), `shinF${n}`, 0.015 * g); paw(F, `hoofF${n}`);
    c.bone(`thigh${n}`, 'hips', T).bone(`shank${n}`, `thigh${n}`, K).bone(`shinH${n}`, `shank${n}`, A).bone(`hoofH${n}`, `shinH${n}`, G);
    c.lump(0.05 * g).add(drop(T, K, ...t.thigh), { [`thigh${n}`]: 0.8, hips: 0.2 }, 0.03 * g).add(ball([T[0], mix(T[1], K[1], 0.45), mix(T[2], K[2], 0.25) - 0.02 * g], t.ham, [0.15, 0, 0]), { [`thigh${n}`]: 0.7, hips: 0.3 }, 0.04 * g).add(drop(K, A, ...t.gaskin), `shank${n}`, 0.03 * g).add(ball(A, t.hock), { [`shank${n}`]: 0.5, [`shinH${n}`]: 0.5 }, 0.015 * g).add(drop(A, G, ...t.cannon), `shinH${n}`, 0.015 * g); paw(G, `hoofH${n}`);
  }
}

async function beast(name) {
  const S = ALL[name], { B, F, cat = false, g } = S, young = false, c = new Clay(), HF = headFrame(B.head, B.down, B.headSize), H = HF.at, k = B.headSize, eggs = (x, b, a, r) => ball(H(x, b, a), r.map((v) => v * k), HF.turn);
  c.bone('hips', null, B.hips).bone('waist', 'hips', B.waist).bone('chest', 'waist', B.chest).bone('neck1', 'chest', B.neck1).bone('neck2', 'neck1', B.neck2).bone('head', 'neck2', B.head).bone('jaw', 'head', H(0, -0.05, 0.06)).bone('nose', 'head', H(0, 0, F.nose[1])); if (S.extra) c.bone('horn', 'head', H(0, 0.09, 0));
  B.tail.slice(0, 6).forEach((p, i) => c.bone(`tail${i + 1}`, i ? `tail${i}` : 'hips', p));
  const long = B.chest[2] - B.hips[2], spine = (x, y, z) => { const a = smooth((z - B.hips[2]) / (long * 0.55)), b = smooth((z - B.waist[2]) / (long * 0.55)); return { hips: 1 - a, waist: a * (1 - b), chest: b }; };
  // The trunk.
  c.lump(0); S.trunk.forEach(([q, r, bone, m, turn], i) => c.add(Array.isArray(r[1]) ? drop(q, r[1], r[0], r[2]) : ball(q, r, turn), bone === 'spine' ? spine : bone, i ? m : 0.04));
  for (const [, s] of SIDES) c.add(ball(flip([B.arm[0] * 0.92, B.arm[1] + 0.045 * g, B.arm[2] - 0.012 * g], s), [0.030 * g, 0.080 * g, 0.050 * g], [-0.2, 0, 0]), 'chest', 0.045 * g);
  if (S.nape) { // a long neck: a chain of [up, ahead, radius] from between the shoulders to the skull
    const N = line(S.nape.map(([y, z, r, thin = 0.8]) => [0, y, z, r, thin]), 3), way = [0]; for (let i = 1; i < N.length; i += 1) way.push(way[i - 1] + len(N[i][1] - N[i - 1][1], N[i][2] - N[i - 1][2]));
    const of = (x, y, z) => { let best = 1e9, q = 0; for (let i = 0; i < N.length - 1; i += 1) { const dy = N[i + 1][1] - N[i][1], dz = N[i + 1][2] - N[i][2], k = clamp01(((y - N[i][1]) * dy + (z - N[i][2]) * dz) / (dy * dy + dz * dz)), d = len(y - N[i][1] - dy * k, z - N[i][2] - dz * k); if (d < best) { best = d; q = (way[i] + (way[i + 1] - way[i]) * k) / way.at(-1); } } return { chest: 1 - smooth(q / 0.36), neck1: smooth(q / 0.36) * (1 - smooth((q - 0.38) / 0.40)), neck2: smooth((q - 0.38) / 0.40) }; };
    for (let i = 0; i < N.length - 1; i += 1) { const w = (N[i][4] + N[i + 1][4]) / 2, d = drop([0, N[i][1], N[i][2]], [0, N[i + 1][1], N[i + 1][2]], N[i][3], N[i + 1][3]); c.add((x, y, z) => d(x / w, y, z) * mix(w, 1, 0.3), of, i ? 0.05 * g : S.napeSoft ?? 0.14 * g); }
  } else {
    const n0 = B.neck1[2] - 0.03 * g, n1 = B.head[2] - n0, nape = (x, y, z) => { const q = clamp01((z - n0 + (y - B.neck1[1]) * 0.7) / (n1 + (B.head[1] - B.neck1[1]) * 0.7)); return { chest: 1 - smooth(q * 3), neck1: smooth(q * 3) * (1 - smooth((q - 0.36) / 0.36)), neck2: smooth((q - 0.36) / 0.36) }; }, w = S.neck;
    c.add(drop([0, B.neck1[1], B.neck1[2] - 0.025 * g], H(0, 0.0, -0.02), w[0], w[1]), nape, 0.05 * g).add(drop([0, B.neck1[1] - 0.060 * g, B.neck1[2] - 0.010 * g], H(0, -0.045, 0.02), w[2], w[3]), nape, 0.05 * g);
  }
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
    if (!F.ear.hang) c.cut(leaf(line(E.slice(0, F.ear.cut).map(([x, y, z, ww, t], i) => { const d = (F.ear.cup ?? 0.0125) * k - (i ? 0 : 0.004) * k; return [x + Fn[0] * d, y + Fn[1] * d, z + Fn[2] * d, ww * (i ? (F.ear.cut < 9 && i === 2 ? 0.45 : 0.74) : 0.6), t * 0.95]; })), Sd), 0.006 * k, { tag: 'ear' });
  }
  S.extra?.(c, { B, F, H, HF, k, g, spine, eggs });
  legs(c, B, S.legs, g);
  { const T = B.tail, r = S.tailR; c.lump(0.03 * g); for (let i = 0; i < 6; i += 1) c.add(drop(T[i], T[i + 1], r[i], r[i + 1]), `tail${i + 1}`, 0.010 * g, { tag: 'tail' }); }
  const full = (p) => { const own = c.groups.map((q) => q.cuts), was = c.cuts; c.cuts = []; c.groups.forEach((q) => { q.cuts = []; }); const d = c.field(...p); c.cuts = was; c.groups.forEach((q, i) => { q.cuts = own[i]; }); return d; };
  const h = S.h, ROW = S.row, nz = F.nose; // ROW: how far from the line of the lips their two rows of corners lie
  const rows = { w: ROW * k, of: (x, y, z) => { const [X, b, a] = HF.from(x, y, z), ax = Math.abs(X); return [(b - lips(a, ax)) * k, a > corner - 0.004 && a < 0.5 && ax < F.wide * (F.up ? 1.12 : 1) && Math.abs(b - lips(a, ax)) < 0.05]; } };
  c.cut(drop(H(0, nz[0] - nz[2][1] * 0.6, nz[1] + nz[2][2] * 0.75), H(0, lips(F.end[1], 0), F.end[1] + F.end[2][2] * 0.9), 0.0018 * k), 0.006 * k, { all: true });
  for (const [, s] of SIDES) (cat ? c : c.cut(drop(H(nz[2][0] * 0.42 * s, nz[0] - 0.002, nz[1] + nz[2][2] * 0.95), H(nz[2][0] * 0.95 * s, nz[0] - 0.001, nz[1] + nz[2][2] * 0.35), nz[2][0] * 0.20 * k, nz[2][0] * 0.14 * k), 0.004 * k, { all: true, tag: 'nostril' })).cut(lidHole(e, s, cat ? 1.1 : 0), (cat ? 0.010 : 0.006) * k, { all: true, tag: 'eye' });
  c.cut((x, y) => y - 0.0004, 0.002 * g, { all: true });

  /* the colours */
  const C = colours(S.hues);
  const look = (p, n, wt, deep) => {
    const [x, y, z] = p, has = (re) => Object.entries(wt).reduce((q, [b, v]) => q + (re.test(b) ? v : 0), 0), s = x < 0 ? -1 : 1, ax0 = Math.abs(x), wave = waves(x / g * 2.4, y / g * 2.4, z / g * 2.4), head = has(/^(head|jaw|lip|brow|nose|ear)/), ear = has(/^ear/), fore = has(/^(arm|fore|shinF|hoofF)/), hind = has(/^(thigh|shank|shinH|hoofH)/), limb = Math.max(fore, hind), tail = has(/^tail/), neck = has(/^neck/), up = n[1], H1 = S.hair;
    let col = tone(C.side, C.back, 0.9 * smooth((up - 0.10 + 0.25 * wave) / 0.7)), hair = H1.body, comb = [0, -0.4, -1], two = 0, wet = 0, gape = HF.from(...p)[1] < lips(corner + 0.05, 0.03) ? [-9, 0] : [9, 0]; // (outside the mouth it only says on which side of it one is)
    const low = smooth((-up - 0.30 + 0.25 * wave) / 0.35), breast = smooth((z - (B.chest[2] + 0.045 * g)) / (0.05 * g)) * smooth((n[2] - 0.15 + 0.2 * wave) / 0.4) * (1 - smooth((y - B.neck2[1] - 0.02 * g) / (0.05 * g)));
    if (neck > 0.3) { comb = [0, -0.8, -0.6]; hair = mix(hair, H1.neck, smooth((neck - 0.3) / 0.4)); }
    col = tone(col, C.belly, low * (1 - 0.4 * limb)); col = tone(col, C.white, breast * (S.breast ?? 1)); hair = mix(hair, H1.belly, low);
    if (limb > 0.35 && head < 0.3) { const high = fore > hind ? B.elbow[1] : B.stifle[1], q = smooth((limb - 0.4) / 0.3) * smooth((high + 0.03 * g - y) / (0.06 * g)); two = q; comb = [0, -1, -0.1]; hair = mix(hair, H1.leg, q);
      col = tone(col, C.belly, (S.inner ?? 0.75) * q * smooth((-n[0] * s - 0.05) / 0.5)); col = tone(col, C.paw, q * smooth((S.sock * high + 0.012 * g * wave - y) / (0.04 * g))); if (S.legs.hoof || S.legs.pad) { const top = (S.legs.hoof ? 0.056 : 0.050) * S.legs.paw, q2 = S.legs.hoof ? smooth((top - y) / (0.006 * g)) : smooth((z - (fore > hind ? B.hoofF[2] : B.hoofH[2]) - 0.126 * S.legs.paw) / (0.006 * g)) * smooth((top - y) / 0.01); col = tone(col, C.hoof, q2); hair *= 1 - q2; wet = 0.3 * q2; } if (y < 0.006 * g + 0.001 && up < -0.4) { col = tone(col, C.pad, 0.9); hair = 0; }
      if (S.claws) { const u = S.legs.paw, zf = z - (fore > hind ? B.hoofF[2] : B.hoofH[2]), claw = smooth((zf - 0.0445 * u) / (0.003 * u)) * smooth((0.017 * u - y) / (0.004 * u)); col = tone(col, C.rim, 0.85 * claw); hair *= 1 - claw; } }
    if (tail > 0.4) { const i = B.tail.reduce((b, q, j) => { const d = len(y - q[1], z - q[2]); return d < b[1] ? [j, d] : b; }, [0, 9])[0]; hair = H1.tail; const a = B.tail[Math.max(0, i - 1)], b = B.tail[Math.min(6, i + 1)]; comb = [0, b[1] - a[1], b[2] - a[2]]; col = tone(col, C.belly, 0.55 * smooth((-up + 0.1) / 0.6)); if (i >= 5) col = tone(col, C.tip, smooth((i - 4.4) / 1)); }
    if (head > 0.45) {
      const [X, b, A] = HF.from(...p), ax = Math.abs(X), inside = full(p) / k, [l, v, o] = inEye(s)(...p), er = len(l / 1.2, v) / rb; two = 0; comb = HF.dir(0.4 * s * smooth(ax / 0.05), 0.05, -1); hair = mix(H1.face, H1.cheek, smooth((0.10 - A) / 0.10) * smooth((ax - 0.05) / 0.05));
      const top = smooth((n[1] * HF.U[1] + n[2] * HF.U[2] + 0.20 + 0.3 * wave) / 0.6), front = smooth((A - F.muzzle[0][1]) / 0.06); col = tone(C.side, C.back, S.crown * top * (1 - 0.6 * front));
      const m0 = S.mask; if (m0) { const mask = smooth((A - m0[0] - m0[1] * Math.max(0, b + 0.01) + 0.012 * wave) / m0[2]) * (m0[3] ? smooth((m0[3] - b) / 0.03) : 1); col = tone(col, C.white, mask); } hair = mix(hair, H1.nose, smooth((A - F.end[1] + 0.05) / 0.05));
      col = tone(col, C.white, 0.92 * smooth((-b - 0.045 + 0.01 * wave) / 0.035));
      if (S.streak) { const q = Math.exp(-(((ax - 0.052 - 0.25 * (0.17 - A)) / 0.012) ** 2)) * smooth((A - 0.13) / 0.02) * smooth((0.205 - A) / 0.03) * smooth((0.02 - b) / 0.02); col = tone(col, C.streak, S.streak * q); }
      if (o > -rb) col = tone(col, C.white, S.brow * smooth((1.75 - er - 0.15 * wave) / 0.4));
      const pad = 1 - smooth((len(X / (nz[2][0] * 1.05), (b - nz[0]) / (nz[2][1] * 1.12), (A - nz[1] - 0.004) / (nz[2][2] * 1.25)) - 0.92) / 0.14); if (pad > 0.05) { col = tone(col, C.nose, (cat ? 0.25 : 1) * pad); hair *= 1 - pad; wet = (cat ? 0 : S.legs.hoof || S.legs.pad ? 0.25 : 0.95) * pad; } // (a cat's nose is a small thing of its own: yatra-janwar.js)
      if (o > -0.2 * rb) { const m = len(l / e.half, v / (v > 0 ? e.high : e.low)); if (m < 1.34) { const q = smooth(((S.rim ?? 1.12) - m) / 0.07); col = tone(col, C.rim, 0.92 * q); hair = mix(hair, 0.02, smooth((1.30 - m) / 0.1)); wet = 0.4 * q; } hair = mix(hair, Math.min(hair, 0.10), smooth((1.55 - er) / 0.25)); }
      gape = [(b - lips(A, ax)) / ROW, clamp01((A - corner + 0.002) / (F.fold ? 0.055 : 0.030)) * (F.up ? 1 - smooth((ax - (cat ? 0.55 : 0.80) * F.wide) / ((cat ? 0.50 : 0.25) * F.wide)) : 1)];
      if (cat || F.fold) col = tone(col, C.lip, 0.30 * Math.exp(-((F.up ? (ax - 0.95 * F.wide) ** 2 : (A - corner - 0.004) ** 2 + (ax < 0.02 ? 1 : 0)) + (b - lips(A, ax)) ** 2) / 0.0085 ** 2) * (A > 0.05 ? 1 : 0));
      if (A > corner - 0.004 && A < 0.45) hair = mix(hair, 0.02, smooth((0.013 - Math.abs(b - lips(A, ax))) / 0.004) * gape[1]); // the line itself is drawn by the light (yatra-body.js)
      if (!cat && near([ax, b, A], [nz[2][0] * 0.68, nz[0], nz[1] + nz[2][2] * 0.7], nz[2][0] * 0.5) > 0.35 && inside < -0.0016) { col = tone(col, C.rim, 0.9); hair = 0; }
      if (ear > 0.5) { const q = smooth((-inside - 0.003) / 0.005), T = F.ear.line.at(-1); comb = [0.2 * s, 1, 0]; col = tone(C.side, C.back, 0.35); if (S.earTip) col = tone(col, C.tip, S.earTip * smooth((b - T[1] + 0.055) / 0.03)); const edge = smooth((0.10 - Math.abs(ax - mix(F.ear.line[0][0], T[0], clamp01((b - 0.08) / (T[1] - 0.08))) + 0.03)) / 0.05); col = tone(col, tone(C.ear, C.white, S.earWhite * (1 - 0.6 * edge)), q); hair = mix(H1.ear, H1.earIn, q); }
    }
    if (S.paint) { const o = S.paint({ x, y, z, n, s, wave, C, col, hair, comb, two, wet, head, ear, fore, hind, limb, tail, neck, has, tone, smooth, mix, HF, B, k, up }); if (o) ({ col = col, hair = hair, comb = comb, two = two, wet = wet } = o); }
    return { color: col.map((v) => v * (1 + 0.05 * wave)), hair: Math.min(1, hair), deep: mix(S.depth ?? 0.5, 1, smooth(deep * 1.05)), one: wet, two, comb, gape };
  };
  const box = [[S.box[0][0], -2.6 * h, S.box[0][2]], S.box[1]], mid = H(0, 0, 0.10), eyeC = e.at, seam = (x, y, z) => { const [X, b, A] = HF.from(x, y, z), ax = Math.abs(X); return A > corner - 0.02 && ax < F.wide + 0.02 ? 1 - smooth((Math.abs(b - lips(A, ax)) - 0.012) / 0.014) : 0; } /* along the lips the net is finer */, tip = H(0, nz[0] - 0.02, nz[1]);
  const made = await c.bake({ rows, box, h: quick || h, tris: Number(process.env.TRIS ?? S.tris), far: S.far, look, soft: 6, big: g * 1.2, weigh: cat ? [0.12, 0.42, 0.05] : [0.14, 0.24, 0.05], near: (x, y, z) => { const d = len(x, y - mid[1], z - mid[2]) / k, q = len(Math.abs(x) - eyeC[0], y - eyeC[1], z - eyeC[2]) / k; return [mid, mix(1, 1.8, smooth((0.32 - d) / 0.10)) * mix(1, F.eye.round ? 2.6 : 1.7, smooth((0.10 - q) / 0.05)) * mix(1, cat ? 2.1 : 2.8, smooth((0.075 - len(x, y - tip[1], z - tip[2]) / k) / 0.03)) * mix(1, 2.2, seam(x, y, z))]; } });
  await write(name, made, { young, lips: C.lip.map(r4), eye: eyeMarks(e), corner: H(0, lips(corner), corner).map(r4), lip: H(0, lips(F.end[1]), F.end[1]).map(r4), nose: H(0, nz[0], nz[1] + nz[2][2]).map(r4), brow: H(0, 0.09, 0.08).map(r4), pad: F.pad.slice(0, 3).map(r4), whiskers: SIDES.map(([, s]) => H(F.pad[0] * 1.45 * s, F.pad[1] + 0.004, F.pad[2] + 0.010).map(r4)), down: B.down, ...(cat ? { snout: { size: r4(nz[2][0] * k * (young ? 0.94 : 0.90)), ahead: young ? 0.46 : 0.26, turn: r4(B.down), hue: C.nose.map(r4), deep: tone(C.nose, C.rim, 0.75).map(r4) } } : {}), ears: F.ear.hang || Math.abs(F.ear.wide[1]) > 0.7 ? 'hang' : 'up', ...(S.horns ? { horns: { ...S.horns, line: S.horns.line.map(([x, b, a, r]) => [...H(x, b, a), r * k].map(r4)) } } : {}), headSize: k, tall: B.chest[1], hoof: { front: B.hoofF, hind: B.hoofH } });
}
export const PAWS = Object.fromEntries(Object.keys(ALL).map((name) => [name, () => beast(name)]));
