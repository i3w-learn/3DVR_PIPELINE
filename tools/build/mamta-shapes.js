#!/usr/bin/env node
// Knead the mothers and their babies of "Animals and their babies" and write them down as numbers:
//   node tools/build/mamta-shapes.js [gai|bachhda|bhed|memna|kutta|pilla|billi|billota|murgi|chuza]     writes app/assets/textures/mamta_<name>.bin
//
// Every shape is our own, made here out of round pieces (tools/build/mamta-clay.js); no model of anybody else is in it.
// An animal looks along +z and its left side is +x; it stands on y = 0. Measures are metres, true to life: the cow is 1.27 m
// high at the withers, her calf of a few weeks 0.76 m, the ewe 0.68 m, her lamb 0.40 m. The two of a kind come out of one recipe (`cattle`, `woolly`) with
// different numbers, so that every child sees whose baby is whose, and no baby is only a small mother.
// app/src/builders/mamta-body.js reads the files.
import { Clay, ball, clamp01, drop, leaf, mix, smooth, tone, slab } from './mamta-clay.js';
import { SIDES, colours, dot, eyeMarks, eyeOf, flip, headFrame, len, lidHole, line, near, quick, r4, unit, cross, waves, write } from './mamta-head.js';
import { PAWS } from './mamta-paws.js';
import { BIRDS } from './mamta-birds.js';

const only = process.argv.slice(2);

/* ------------------------------------------------------- cow and calf -- */

/** An Indian village cow, honey brown, with a small hump, a soft dewlap and half-moon horns; her calf, all legs and ears. */
const COW = {
  hips: [0, 1.06, -0.52], waist: [0, 1.06, -0.18], chest: [0, 1.04, 0.16], neck1: [0, 1.08, 0.52], neck2: [0, 1.22, 0.77], head: [0, 1.325, 0.975], down: 0.70, headSize: 1.1,
  arm: [0.165, 0.86, 0.44], elbow: [0.17, 0.66, 0.31], knee: [0.148, 0.375, 0.375], hoofF: [0.146, 0.11, 0.37], thigh: [0.145, 0.98, -0.5], stifle: [0.20, 0.675, -0.37], hock: [0.142, 0.455, -0.715], hoofH: [0.145, 0.12, -0.69],
  tail: [[0, 1.135, -0.80], [0, 1.02, -0.875], [0, 0.88, -0.90], [0, 0.735, -0.905], [0, 0.59, -0.90], [0, 0.45, -0.89], [0, 0.29, -0.88]],
};
const CALF = {
  hips: [0, 0.65, -0.27], waist: [0, 0.65, -0.09], chest: [0, 0.645, 0.09], neck1: [0, 0.68, 0.28], neck2: [0, 0.79, 0.41], head: [0, 0.90, 0.525], down: 0.62, headSize: 0.66,
  arm: [0.088, 0.54, 0.235], elbow: [0.09, 0.425, 0.165], knee: [0.08, 0.25, 0.20], hoofF: [0.078, 0.078, 0.197], thigh: [0.078, 0.62, -0.26], stifle: [0.102, 0.455, -0.175], hock: [0.078, 0.32, -0.40], hoofH: [0.08, 0.084, -0.375],
  tail: [[0, 0.70, -0.425], [0, 0.63, -0.465], [0, 0.555, -0.48], [0, 0.48, -0.484], [0, 0.405, -0.482], [0, 0.33, -0.478], [0, 0.245, -0.474]],
};

/** The four legs. `t`: how thick each part is; `g`: how softly they melt into the body; `u`: how large a hoof is; `claw`: how high the two small claws sit. */
function limbs(c, B, t, g, u, claw) {
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s), [S, E2, W, F] = [B.arm, B.elbow, B.knee, B.hoofF].map(f), [T, K, A, G] = [B.thigh, B.stifle, B.hock, B.hoofH].map(f), hoof = (at, bone, turn) => { const [x, y, z] = at; void y; c.add(drop(at, [x, 0.062 * u, z + 0.034 * u], t.past, t.past * 1.02), bone, 0.014 * u, { reach: 0.012 }).add(ball([x, claw, z - 0.028 * u], [0.028 * u, 0.018 * u, 0.018 * u]), bone, 0.014 * u, { reach: 0.01 }); c.lump(0.006 * u); for (const q of [-1, 1]) c.add(drop([x + q * 0.0215 * u, 0.032 * u, z + 0.026 * u], [x + q * 0.0195 * u, 0.020 * u, z + 0.070 * u], 0.0285 * u, 0.0215 * u), bone, 0.002, { reach: 0.006, tag: 'hoof' }); void turn; };
    c.bone(`arm${n}`, 'chest', S).bone(`fore${n}`, `arm${n}`, E2).bone(`shinF${n}`, `fore${n}`, W).bone(`hoofF${n}`, `shinF${n}`, F);
    c.lump(0.09 * g).add(drop(S, E2, ...t.arm), { [`arm${n}`]: 0.75, chest: 0.25 }, 0.06 * g).add(drop([E2[0], E2[1] - 0.01, E2[2] + 0.02 * g], W, ...t.fore), `fore${n}`, 0.06 * g).add(ball([W[0], W[1], W[2] + 0.006 * g], [t.knee * 0.95, t.knee * 1.15, t.knee]), { [`fore${n}`]: 0.5, [`shinF${n}`]: 0.5 }, 0.03 * g).add(drop(W, F, ...t.shin), `shinF${n}`, 0.03 * g).add(ball(F, [t.ball_, t.ball_ * 1.05, t.ball_ * 1.04]), { [`shinF${n}`]: 0.5, [`hoofF${n}`]: 0.5 }, 0.02 * g); hoof(F, `hoofF${n}`);
    c.bone(`thigh${n}`, 'hips', T).bone(`shank${n}`, `thigh${n}`, K).bone(`shinH${n}`, `shank${n}`, A).bone(`hoofH${n}`, `shinH${n}`, G);
    c.lump(0.10 * g).add(drop([T[0], T[1] - 0.03 * g, T[2] - 0.03 * g], K, ...t.thigh), { [`thigh${n}`]: 0.8, hips: 0.2 }, 0.06 * g).add(ball([T[0], T[1] - 0.15 * g, T[2] - 0.105 * g], [t.thigh[1] * 0.86, 0.235 * g, 0.145 * g], [0.10, 0, 0]), { [`thigh${n}`]: 0.7, hips: 0.3 }, 0.08 * g).add(drop(K, A, ...t.gaskin), `shank${n}`, 0.06 * g).add(ball([A[0], A[1] + 0.004, A[2] - 0.006 * g], t.hock), { [`shank${n}`]: 0.5, [`shinH${n}`]: 0.5 }, 0.03 * g).add(drop([A[0], A[1], A[2] + 0.004 * g], G, ...t.cannon), `shinH${n}`, 0.03 * g).add(ball(G, [t.ball_, t.ball_ * 1.05, t.ball_ * 1.04]), { [`shinH${n}`]: 0.5, [`hoofH${n}`]: 0.5 }, 0.02 * g); hoof(G, `hoofH${n}`);
  }
}

/** The loose fold under the neck lies in waves, more so towards its free edge. */
const folds = (leafy) => (x, y, z) => { const free = clamp01((z * 0.75 - y * 0.66 + 0.16) / 0.14); return leafy(x + 0.021 * free * Math.sin(y * 17 + z * 7 + 0.8) + 0.008 * free * Math.sin(y * 39 - z * 13), y, z) * 0.82; };

async function cattle(name, B, young) {
  const c = new Clay(), g = young ? 0.6 : 1, HF = headFrame(B.head, B.down, B.headSize), H = HF.at, k = B.headSize;
  c.bone('hips', null, B.hips).bone('waist', 'hips', B.waist).bone('chest', 'waist', B.chest).bone('neck1', 'chest', B.neck1).bone('neck2', 'neck1', B.neck2).bone('head', 'neck2', B.head).bone('jaw', 'head', H(0, -0.05, 0.075)).bone('horn', 'head', H(0, 0.09, 0)).bone('nose', 'head', H(0, 0, 0.42)).bone('dewlap', 'neck1', young ? [0, 0.62, 0.36] : [0, 0.95, 0.72]).bone('belly', 'waist', [0, B.waist[1] - 0.3 * g, B.waist[2]]).bone('udder', 'hips', [0, B.hips[1] - 0.36 * g, B.hips[2] + 0.1 * g]);
  B.tail.slice(0, 6).forEach((p, i) => c.bone(`tail${i + 1}`, i ? `tail${i}` : 'hips', p));
  const spine = (x, y, z) => { const a = smooth((z - B.hips[2] - 0.02 * g) / (0.3 * g)), b = smooth((z - B.waist[2] - 0.02 * g) / (0.3 * g)); return { hips: 1 - a, waist: a * (1 - b), chest: b }; };
  if (!young) {
    // The trunk: a long deep barrel with a straight back, hip bones that show a little, a soft hump over the shoulders.
    c.lump(0).add(ball([0, 0.885, 0.20], [0.262, 0.372, 0.43]), spine).add(ball([0, 0.835, -0.15], [0.312, 0.350, 0.46]), spine, 0.14).add(drop([0, 1.085, 0.2], [0, 1.095, -0.52], 0.15, 0.145), spine, 0.12)
      .add(ball([0, 0.975, -0.55], [0.228, 0.265, 0.275]), 'hips', 0.12).add(ball([0, 1.225, 0.330], [0.105, 0.200, 0.230], [-0.25, 0, 0]), 'chest', 0.13).add(ball([0, 1.325, 0.285], [0.074, 0.095, 0.125], [-0.2, 0, 0]), 'chest', 0.10).add(ball([0, 0.70, 0.52], [0.145, 0.19, 0.20]), 'chest', 0.12).add(ball([0, 1.09, -0.72], [0.085, 0.09, 0.1]), 'hips', 0.09);
    for (const [, s] of SIDES) c.add(ball(flip([0.175, 1.115, -0.40], s), [0.062, 0.06, 0.085]), 'hips', 0.09).add(ball(flip([0.085, 1.04, -0.775], s), [0.05, 0.055, 0.05]), 'hips', 0.08).add(ball(flip([0.165, 0.94, 0.43], s), [0.095, 0.29, 0.165], [-0.2, 0, 0]), 'chest', 0.12);
    // The neck, narrow and deep, and the loose fold under it from the throat to between the fore legs.
    const nape = (x, y, z) => { const q = clamp01((z - 0.46 + (y - 1.15) * 0.35) / 0.52); return { chest: 1 - smooth(q * 3), neck1: smooth(q * 3) * (1 - smooth((q - 0.36) / 0.36)), neck2: smooth((q - 0.36) / 0.36) }; };
    c.add(drop([0, 1.12, 0.42], [0, 1.300, 0.925], 0.150, 0.110), nape, 0.11).add(drop([0, 0.93, 0.52], [0, 1.175, 0.935], 0.195, 0.120), nape, 0.12);
    c.lump(0.05).add(folds(slab(line([[0, 1.095, 0.99, 0.060, 0.026], [0, 0.965, 0.905, 0.125, 0.021], [0, 0.80, 0.83, 0.160, 0.021], [0, 0.645, 0.745, 0.170, 0.022], [0, 0.525, 0.610, 0.135, 0.025], [0, 0.495, 0.43, 0.080, 0.030]]), [0, -0.66, 0.75], 0.0125)), (x, y, z) => { const q = smooth((0.92 - (z - 0.6) * 0.9 - (y - 0.7)) / 0.5), low = 0.85; return { dewlap: low * (0.4 + 0.6 * smooth((y - 0.6) / 0.2)), chest: (1 - low * (0.4 + 0.6 * smooth((y - 0.6) / 0.2))) * q, neck1: (1 - low * (0.4 + 0.6 * smooth((y - 0.6) / 0.2))) * (1 - q) }; }, 0.02);
    c.lump(0.05).add(ball([0, 0.615, -0.40], [0.125, 0.105, 0.155]), 'udder').add(drop([0, 0.63, -0.25], [0, 0.66, -0.08], 0.05, 0.03), { udder: 0.4, waist: 0.6 }, 0.08); for (const [, s] of SIDES) for (const z of [-0.335, -0.455]) c.add(drop(flip([0.055, 0.55, z], s), flip([0.06, 0.482, z + 0.004], s), 0.019, 0.0125), 'udder', 0.022);
  } else {
    // A calf is a narrow little body, drawn up at the belly, on very long legs.
    c.lump(0).add(ball([0, 0.585, 0.095], [0.122, 0.165, 0.21]), spine).add(ball([0, 0.60, -0.10], [0.115, 0.135, 0.235]), spine, 0.09).add(drop([0, 0.665, 0.1], [0, 0.675, -0.27], 0.075, 0.075), spine, 0.07)
      .add(ball([0, 0.63, -0.285], [0.108, 0.13, 0.135]), 'hips', 0.08).add(ball([0, 0.735, 0.185], [0.045, 0.045, 0.085]), 'chest', 0.07).add(ball([0, 0.51, 0.275], [0.068, 0.085, 0.09]), 'chest', 0.07).add(ball([0, 0.685, -0.375], [0.045, 0.045, 0.05]), 'hips', 0.05);
    for (const [, s] of SIDES) c.add(ball(flip([0.088, 0.70, -0.2], s), [0.03, 0.028, 0.042]), 'hips', 0.05).add(ball(flip([0.088, 0.59, 0.225], s), [0.05, 0.145, 0.085], [-0.2, 0, 0]), 'chest', 0.07);
    const nape = (x, y, z) => { const q = clamp01((z - 0.245 + (y - 0.70) * 0.35) / 0.27); return { chest: 1 - smooth(q * 3), neck1: smooth(q * 3) * (1 - smooth((q - 0.36) / 0.36)), neck2: smooth((q - 0.36) / 0.36) }; };
    c.add(drop([0, 0.695, 0.225], [0, 0.862, 0.49], 0.071, 0.057), nape, 0.07).add(drop([0, 0.60, 0.275], [0, 0.80, 0.505], 0.078, 0.057), nape, 0.07);
    c.lump(0.03).add(slab(line([[0, 0.745, 0.525, 0.02, 0.016], [0, 0.645, 0.46, 0.03, 0.014], [0, 0.54, 0.39, 0.032, 0.015], [0, 0.455, 0.30, 0.022, 0.018]]), [0, -0.7, 0.7]), { dewlap: 0.6, chest: 0.4 }, 0.02);
  }
  // The head. `lips`: the line of the mouth, `corner`: where it ends.
  const corner = young ? 0.285 : 0.27, lips = (a) => -0.054 + 0.026 * clamp01((0.375 - a) / (0.375 - corner)) ** 1.7 + 0.10 * Math.max(0, a - 0.405);
  const under = (x, y, z) => { const [, b, a] = HF.from(x, y, z), q = a > corner - 0.12 && b < lips(a) ? smooth((a - 0.05) / 0.10) : 0, side = clamp01((Math.abs(x) / k - 0.015) / 0.03) * (1 - smooth((len(a - corner - 0.012, (b - lips(corner)) * 1.1) - 0.012) / 0.05)); return { head: (1 - q) * (1 - side), jaw: q * (1 - side), [x > 0 ? 'lipL' : 'lipR']: side }; };
  const short = young ? 0.86 : 1, L = (a) => (a > 0.14 ? 0.14 + (a - 0.14) * short : a), P = (x, b, a) => H(x, b, L(a)), eggs = (x, b, a, r) => ball(P(x, b, a), r.map((v) => v * k), HF.turn);
  const lipsAt = (a) => lips(0.14 + (a - 0.14) / short); // the mouth on a shorter face
  const underS = (x, y, z) => { const [X, b, a] = HF.from(x, y, z), a2 = a > 0.14 ? 0.14 + (a - 0.14) / short : a; void X; return under(...H(x / k, b, a2)); }; void lipsAt;
  c.lump(0.05 * k).add(eggs(0, young ? 0.018 : 0.004, 0.05, young ? [0.112, 0.105, 0.112] : [0.106, 0.092, 0.105]), 'head').add(drop(P(0, 0.022, 0.07), P(0, 0.002, 0.33), 0.092 * k, 0.066 * k), 'head', 0.06 * k).add(eggs(0, young ? 0.056 : 0.034, 0.115, young ? [0.088, 0.055, 0.075] : [0.082, 0.052, 0.08]), 'head', 0.05 * k)
    .add(eggs(0, -0.010, 0.388, [0.086, 0.066, 0.056]), underS, 0.045 * k).add(eggs(0, 0.010, 0.412, [0.072, 0.045, 0.040]), 'nose', 0.03 * k, { reach: 0.03 * k });
  for (const [n, s] of SIDES) { c.bone(`lip${n}`, 'head', H(0.062 * s, lips(corner), L(corner + 0.012))).bone(`brow${n}`, 'head', H(0.078 * s, 0.078, 0.14));
    c.add(eggs(0.056 * s, -0.052, 0.105, [0.05, 0.088, 0.10]), underS, 0.05 * k).add(eggs(0.077 * s, 0.050, 0.115, [0.040, 0.034, 0.055]), { head: 0.5, [`brow${n}`]: 0.5 }, 0.035 * k, { reach: 0.03 * k }).add(eggs(0.040 * s, -0.036, 0.372, [0.042, 0.033, 0.052]), underS, 0.03 * k, { reach: 0.015 * k }); }
  // The lower jaw.
  c.lump(0.012 * k).add(drop(P(0, -0.095, 0.11), P(0, -0.082, 0.34), 0.054 * k, 0.034 * k), underS, 0.03 * k, { reach: 0.014 * k }).add(eggs(0, -0.081, 0.375, [0.046, 0.028, 0.036]), 'jaw', 0.03 * k, { reach: 0.012 * k });
  // Round each eye the skin swells to two soft lids.
  const e = eyeOf(H(0.079, 0.026, 0.142), HF.dir(0.76, 0.50, 0.42), k, young ? { ball: 0.0475, half: 0.0425, high: 0.031, low: 0.0285 } : { ball: 0.040, half: 0.0365, high: 0.0255, low: 0.0235 });
  const inEye = (s) => (x, y, z) => { const p = [x * s - e.at[0], y - e.at[1], z - e.at[2]]; return [dot(p, e.right), dot(p, e.up), dot(p, e.out)]; }, rb = e.ball;
  for (const [n, s] of SIDES) { const f = inEye(s), lid = ball([0, 0.001, -0.10 * rb], [rb * 1.42, rb * 1.20, rb * 1.20]), brow = ball([0, rb * 0.98, rb * 0.34], [rb * 1.25, rb * 0.27, rb * 0.50]); c.add((x, y, z) => { const [l, u, o] = f(x, y, z); return lid(l, u, o); }, 'head', 0.02 * k, { reach: 0.01 }).add((x, y, z) => { const [l, u, o] = f(x, y, z); return brow(l, u + (0.55 * l * l) / rb, o); }, { head: 0.35, [`brow${n}`]: 0.65 }, 0.014 * k, { reach: 0.012 }); }
  // Ears: long leaves that stand out to the sides, a little back, hollow in front.
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s), up = young ? 0.012 : 0, E = [[0.080, 0.022, -0.004, 0.030, 0.022], [0.126, 0.030, -0.016, 0.050, 0.0155], [0.184, 0.024 + up, -0.024, 0.068, 0.0125], [0.243, 0.002 + up, -0.024, 0.062, 0.0105], [0.296, -0.030 + up, -0.018, 0.036, 0.009], [0.326, -0.052 + up, -0.012, 0.007, 0.007]].map(([x, b, a, w, t]) => [...f(H(x, b, a)), w * k * (young ? 1.12 : 1), t * k]), side = [0.22 * s, 0.86, -0.46], Sd = unit(side);
    c.bone(`ear${n}1`, 'head', f(H(0.088, 0.024, -0.012))).bone(`ear${n}2`, `ear${n}1`, f(H(0.19, 0.034, -0.030)));
    const fore = unit(cross(Sd, unit([E[3][0] - E[1][0], E[3][1] - E[1][1], E[3][2] - E[1][2]]))), F = fore[2] < 0 ? fore.map((v) => -v) : fore;
    c.lump(0.028 * k).add(slab(line(E), Sd, 0.0062), (x, y, z) => { const q = smooth((Math.abs(x) / k - 0.15) / 0.09); void y; void z; return { [`ear${n}1`]: 1 - q, [`ear${n}2`]: q }; }, 0.012, { reach: 0.03 * k, tag: 'ear' });
    c.cut(leaf(line(E.map(([x, y, z, w, t], i) => { const d = (0.0105 + (i ? 0 : -0.004)) * k; return [x + F[0] * d, y + F[1] * d, z + F[2] * d, w * (i ? 0.74 : 0.55), t * 0.92]; })), Sd), 0.007 * k, { tag: 'ear' });
    if (!young) { // Horns: out, up, and in again at the tips, like a half moon.
      const N = [[0.062, 0.085, -0.004, 0.0285], [0.105, 0.110, -0.012, 0.0268], [0.140, 0.150, -0.012, 0.0235], [0.155, 0.198, 0.000, 0.0185], [0.147, 0.246, 0.020, 0.0125], [0.122, 0.286, 0.042, 0.0055]].map(([x, b, a, r]) => [...f(H(x, b, a)), r, 0]), l = line(N, 3); c.lump(0.012); for (let i = 0; i < l.length - 1; i += 1) c.add(drop(l[i].slice(0, 3), l[i + 1].slice(0, 3), l[i][3], l[i + 1][3]), 'horn', 0.004, { reach: 0.004, tag: 'horn' });
      c.lump(0.02).add(eggs(0.058 * s, 0.078, -0.002, [0.044, 0.036, 0.040]), 'head', 0.02, { reach: 0.02 });
    } else c.lump(0.018).add(eggs(0.052 * s, 0.098, 0.018, [0.021, 0.024, 0.021]), 'head', 0.02, { reach: 0.02 });
  }
  // Flesh all round the eye, a little thicker than the ball, or the ball would come through the skin.
  for (const [, s] of SIDES) c.lump(0.022 * k).add(ball([e.at[0] * s, e.at[1], e.at[2]], e.ball * 1.10), 'head', 0.02, { reach: 0.02 });
  c.lump(0.05 * k).add(eggs(0, young ? 0.095 : 0.090, 0.005, [0.058, 0.036, 0.046]), 'head', 0.03);
  // Legs: strong above, dry and slim below, with knees, hocks and cloven hooves.
  const t = young ? { arm: [0.052, 0.036], fore: [0.034, 0.0245], knee: 0.0265, shin: [0.0185, 0.0185], ball_: 0.0225, past: 0.0185, thigh: [0.078, 0.052], gaskin: [0.045, 0.0245], hock: [0.022, 0.032, 0.028], cannon: [0.0205, 0.019] } : { arm: [0.112, 0.085], fore: [0.078, 0.049], knee: 0.0515, shin: [0.036, 0.0345], ball_: 0.0425, past: 0.036, thigh: [0.165, 0.118], gaskin: [0.102, 0.050], hock: [0.040, 0.060, 0.051], cannon: [0.0375, 0.034] };
  limbs(c, B, t, g, young ? 0.55 : 1, young ? 0.042 : 0.080);
  // The tail: a thin cord with a full tuft at its end.
  { const T = B.tail, r = [0.030, 0.0215, 0.0175, 0.0155, 0.0155, 0.026, 0.010].map((v) => v * (young ? 0.62 : 1)); c.lump(0.05 * g); for (let i = 0; i < 6; i += 1) c.add(drop(T[i], T[i + 1], r[i], r[i + 1]), `tail${i + 1}`, 0.012, { tag: 'tail' }); c.add(ball([T[5][0], (T[5][1] + T[6][1]) / 2 + 0.02 * g, T[5][2]], [0.031 * g, 0.085 * g, 0.031 * g]), 'tail6', 0.02, { tag: 'tail' }); }
  // What is cut away: the mouth, the nostrils, the openings of the eyes, the ground.
  const full = (p) => { const own = c.groups.map((q) => q.cuts), was = c.cuts; c.cuts = []; c.groups.forEach((q) => { q.cuts = []; }); const d = c.field(...p); c.cuts = was; c.groups.forEach((q, i) => { q.cuts = own[i]; }); return d; };
  const back = (a) => (a > 0.14 ? 0.14 + (a - 0.14) / short : a), mouth = (x, y, z) => { const [X, b, a1] = HF.from(x, y, z), a = back(a1); return Math.max(Math.abs(b - lips(a)) - 0.0034 * Math.sqrt(clamp01((a - corner) / 0.12)) - 0.0003, corner - a, Math.abs(X) - 0.12, a - 0.5) * k; };
  c.cut(mouth, 0.003, { all: true, tag: 'mouth' }).cut(drop(P(0, 0.002, 0.462), P(0, -0.052, 0.438), 0.0022 * k), 0.007 * k, { all: true });
  for (const [, s] of SIDES) c.cut(drop(P(0.034 * s, 0.010, 0.452), P(0.056 * s, 0.022, 0.424), 0.0115 * k, 0.0062 * k), 0.007 * k, { all: true, tag: 'nostril' }).cut(lidHole(e, s), 0.006 * k, { all: true, tag: 'eye' });
  c.cut((x, y) => y - 0.0005, 0.004 * g, { all: true });
  // Its colours: a warm honey brown, dark along the back, on the face and at the knees; cream round the eyes and the nose, under the belly and inside the legs; a white star.
  const C = colours(young ? { back: '#73482f', side: '#96664a', warm: '#aa7c5c', cream: '#f0dcc0', white: '#fbf5e8', dark: '#553423', face: '#8a5b40', black: '#43332f', hoof: '#54443a', horn: '#cbb79a', pink: '#e2a48e', deep: '#6e2a28', lip: '#4a332b', tuft: '#66402a', ear: '#e5b39a' } : { back: '#7a583b', side: '#a57c54', warm: '#bd9870', cream: '#eadcc3', white: '#f7f0e2', dark: '#473126', face: '#76543a', black: '#33282a', hoof: '#3c302a', horn: '#b9a689', pink: '#d99a86', deep: '#6a2626', lip: '#38261f', tuft: '#3a2418', ear: '#d9a088' });
  const look = (p, n, w, deep) => {
    const [x, y, z] = p, has = (re) => Object.entries(w).reduce((s, [q, v]) => s + (re.test(q) ? v : 0), 0), s = x < 0 ? -1 : 1, a = Math.abs(x), wave = waves(x / g, y / g, z / g), head = has(/^(head|jaw|lip|brow|nose|ear|horn)/), ear = has(/^ear/), horn = has(/^horn/), foreleg = has(/^(arm|fore|shinF|hoofF)/), hind = has(/^(thigh|shank|shinH|hoofH)/), tail = has(/^tail/), neck = has(/^neck|dewlap/), udder = has(/^udder/), up = n[1];
    let col = tone(C.side, C.back, 0.85 * smooth((up - 0.05 + 0.22 * wave) / 0.8)), hair = young ? 0.72 : 0.5, comb = [0, -0.55, -1], two = 0, wet = 0, gape = [9, 0];
    col = tone(col, C.warm, 0.8 * smooth((-up + 0.30 + 0.25 * wave) / 0.6)); col = tone(col, C.cream, smooth((-up - 0.28 + 0.2 * wave) / 0.42) * (1 - 0.6 * neck) * (1 - smooth((hind - 0.12) / 0.3)));
    if (!young) { col = tone(col, C.dark, 0.42 * near([a, y, z], [0.18, 0.95, 0.46], 0.30) * (0.7 + 0.5 * wave)); col = tone(col, C.dark, 0.36 * has(/^neck/) * smooth((up + 0.35) / 0.9)); }
    { const q = smooth((has(/^dewlap/) - 0.15) / 0.35); if (q > 0) col = tone(col, tone(C.warm, C.cream, 0.55 + 0.25 * wave), 0.9 * q); } if (has(/^dewlap/) > 0.4) { comb = [0, -1, -0.2]; hair = young ? 0.6 : 0.38; }
    if (neck > 0.3) comb = [0, -0.75, -0.7];
    if (udder > 0.35) { const q = smooth((udder - 0.35) / 0.3); col = tone(col, C.pink, q); hair = mix(hair, 0.06, q); }
    const limb = Math.max(foreleg, hind); if (limb > 0.35 && head < 0.3) {
      const high = foreleg > hind ? B.elbow[1] : B.stifle[1], kneeY = foreleg > hind ? B.knee[1] : B.hock[1], inner = smooth((-n[0] * s - 0.1) / 0.5); two = smooth((limb - 0.4) / 0.3) * smooth((high + 0.06 * g - y) / (0.12 * g)); comb = [0, -1, two > 0.5 ? -0.12 : -0.5]; hair = mix(hair, young ? 0.42 : 0.24, two);
      col = tone(col, C.dark, (young ? 0.45 : 0.66) * two * (1 - inner) * smooth((kneeY + 0.12 * g - y) / (0.14 * g)) * (0.85 + 0.3 * wave)); col = tone(col, C.cream, 0.85 * inner * two); col = tone(col, C.cream, 0.7 * smooth((0.155 * g - y + 0.012 * wave) / (0.02 * g)) * smooth((y - 0.055 * g) / (0.02 * g)));
      const nail = smooth((0.052 * g - y) / (0.006 * g)); col = tone(col, tone(C.hoof, C.black, 0.5 * smooth((0.02 * g - y) / (0.02 * g))), nail); hair = mix(hair, 0, smooth((0.060 * g - y) / (0.008 * g))); wet = 0.35 * nail;
    }
    if (tail > 0.4) { const q = smooth((B.tail[4][1] + 0.03 * g - y) / (0.10 * g)); col = tone(tone(C.side, C.back, 0.5), C.tuft, q); hair = mix(0.35, 2.2, q) * 0.45; comb = [0, -1, 0.05]; two = 1; }
    if (head > 0.45) {
      const [X, b, a0] = HF.from(...p), A = back(a0), ax = Math.abs(X), inside = full(p) / k;
      two = 0; comb = HF.dir(0.35 * s * smooth(ax / 0.05), 0.02, -1); hair = young ? 0.5 : 0.32;
      col = tone(C.side, C.face, (young ? 0.5 : 0.85) * smooth((A - 0.10) / 0.12) * smooth((n[1] * HF.U[1] + n[2] * HF.U[2] + 0.45 + 0.3 * wave) / 0.6)); col = tone(col, C.warm, 0.55 * smooth((-b - 0.03) / 0.05));
      col = tone(col, C.cream, 0.7 * smooth((-b - 0.085) / 0.03) * smooth((0.30 - A) / 0.06));
      // The cream ring before the dark wet nose, and the cream round the eyes.
      const ring = smooth((A - 0.318 - 0.012 * wave) / 0.020), pad = smooth((A - 0.412 - 0.55 * Math.max(0, -b - 0.004) - 0.45 * Math.max(0, ax - 0.052) + 0.10 * Math.max(0, 0.03 - ax) + 0.0025 * wave) / 0.010); col = tone(col, C.cream, 0.95 * ring * (1 - pad)); hair = mix(hair, 0.16, ring);
      const [l, u, o] = inEye(s)(...p), er = len(l / 1.25, u) / rb; if (o > -rb) col = tone(col, C.cream, 0.50 * smooth((1.95 - er - 0.15 * wave) / 0.75));
      // The star on the brow, where the hair turns round itself.
      const star = len(X * 1.0, (A - 0.10) * 0.72); if (b > 0) { col = tone(col, C.white, smooth((0.043 + 0.010 * Math.sin(Math.atan2(X, A - 0.10) * 5 + 1) - star) / 0.010)); col = tone(col, C.white, 0.9 * smooth((0.011 - ax + 0.003 * wave) / 0.006) * smooth((0.21 - A) / 0.05) * smooth((A - 0.09) / 0.02)); }
      if (b > 0.045 && A < 0.06) { const q = smooth((b - 0.045) / 0.035) * smooth((0.075 - ax) / 0.03); hair = mix(hair, young ? 0.95 : 0.8, q); comb = HF.dir(0.5 * s * smooth(ax / 0.03), 0.1, 1); col = tone(col, C.back, 0.35 * q); }
      if (pad > 0.2 && b > lips(A) - 0.002) { col = tone(col, C.black, pad); hair *= 1 - pad; wet = pad; }
      const chin = b < lips(A) ? smooth((A - 0.33) / 0.03) : 0; if (chin > 0) { col = tone(col, C.cream, 0.8 * chin); hair = mix(hair, 0.14, chin); }
      // Lids: a dark rim, no hair on it.
      if (o > -0.2 * rb) { const rim = smooth((1.09 - er) / 0.10); if (len(l / e.half, u / (u > 0 ? e.high : e.low)) < 1.32) { const q = smooth((1.27 - len(l / e.half, u / (u > 0 ? e.high : e.low))) / 0.10); col = tone(col, C.lip, 0.92 * q); hair = mix(hair, 0.02, q); wet = 0.5 * q; } void rim; hair = mix(hair, Math.min(hair, 0.12), smooth((1.45 - er) / 0.2)); }
      gape = [b - lips(A), clamp01((A - corner + 0.002) / 0.030)];
      if (A > corner - 0.004 && A < 0.46) { const d = Math.abs(b - lips(A));  if (inside < -0.0045 && d < 0.02) return { color: tone(C.lip, C.deep, smooth((-inside - 0.0045) / 0.01)), hair: 0, deep: mix(0.45, 1, clamp01((inside + 0.05) / 0.045)), one: 0.6, two: 0, comb: [0, 0, -1], gape }; col = tone(col, C.lip, 0.8 * smooth((0.0070 - d) / 0.0035)); hair = mix(hair, 0.02, smooth((0.012 - d) / 0.005)); }
      if (near([ax, b, A], [0.045, 0.016, 0.438], 0.02) > 0.3 && inside < -0.0025) { col = tone(col, C.black, 0.9); wet = 0.7; hair = 0; }
      if (ear > 0.5) { const hollow = inside < -0.0025; comb = [0.9 * s, 0.1, 0.05]; two = 0; col = tone(C.side, C.dark, 0.5 * smooth((ax - 0.22) / 0.08)); hair = young ? 0.55 : 0.4; if (hollow) { const q = smooth((-inside - 0.0025) / 0.004); col = tone(col, tone(C.ear, C.cream, 0.45 * smooth((0.5 - Math.abs(wave)) / 0.5)), q); hair = mix(hair, 0.5, q); } }
      if (horn > 0.5) { const q = smooth((b - 0.17) / 0.10); return { color: tone(tone(C.horn, C.dark, 0.35 * smooth((0.115 - b) / 0.02)), C.black, 0.92 * q), hair: 0, deep: mix(0.8, 1, deep), one: 0.55, two: 0, comb: [0, 1, 0] }; }
    }
    return { color: col.map((v) => v * (1 + 0.05 * wave)), hair: Math.min(1, hair), deep: mix(0.5, 1, smooth(deep * 1.05)), one: wet, two, comb, gape };
  };
  const box = young ? [[-0.24, -0.004, -0.53], [0.24, 1.10, 0.86]] : [[-0.38, -0.004, -0.97], [0.38, 1.72, 1.45]], mid = H(0, 0, 0.2), tip = H(0, 0, L(0.43)), eyeC = e.at;
  const made = await c.bake({ box, h: quick || (young ? 0.0045 : 0.0065), tris: Number(process.env.TRIS ?? (young ? 4200 : 5000)), far: young ? 1100 : 1300, look, soft: 7, big: young ? 1.6 : 2.6, weigh: [0.16, 0.22, 0.05], near: (x, y, z) => { const d = len(x, y - mid[1], z - mid[2]) / k, q = len(Math.abs(x) - eyeC[0], y - eyeC[1], z - eyeC[2]) / k; const m = len(x, y - tip[1], z - tip[2]) / k; return [mid, mix(1, 2.0, smooth((0.42 - d) / 0.14)) * mix(1, 1.9, smooth((0.11 - q) / 0.05)) * mix(1, 1.5, smooth((0.12 - m) / 0.05))]; } });
  await write(name, made, { young, eye: eyeMarks(e), corner: H(0, lips(corner), L(corner)).map(r4), lip: H(0, lips(0.4), L(0.4)).map(r4), nose: H(0, 0.0, L(0.455)).map(r4), brow: H(0, 0.09, 0.11).map(r4), down: B.down, headSize: k, short, tall: B.chest[1], hoof: { front: B.hoofF, hind: B.hoofH } });
}

/* ------------------------------------------------------ ewe and lamb -- */

/** A cream ewe of the village flock, small beside the cow, with a slim curved face and ears that hang; her lamb, white and curly, on stiff thin legs. */
const EWE = {
  hips: [0, 0.505, -0.31], waist: [0, 0.505, -0.09], chest: [0, 0.495, 0.12], neck1: [0, 0.525, 0.265], neck2: [0, 0.590, 0.345], head: [0, 0.655, 0.415], down: 0.56, headSize: 0.58,
  arm: [0.105, 0.395, 0.235], elbow: [0.110, 0.305, 0.175], knee: [0.092, 0.180, 0.205], hoofF: [0.090, 0.064, 0.203], thigh: [0.090, 0.465, -0.31], stifle: [0.120, 0.325, -0.235], hock: [0.090, 0.220, -0.395], hoofH: [0.092, 0.066, -0.378],
  tail: [[0, 0.545, -0.515], [0, 0.510, -0.550], [0, 0.465, -0.565], [0, 0.42, -0.570], [0, 0.375, -0.570], [0, 0.33, -0.565], [0, 0.285, -0.560]],
};
const LAMB = {
  hips: [0, 0.335, -0.135], waist: [0, 0.335, -0.045], chest: [0, 0.33, 0.045], neck1: [0, 0.35, 0.125], neck2: [0, 0.41, 0.18], head: [0, 0.475, 0.225], down: 0.50, headSize: 0.41,
  arm: [0.048, 0.275, 0.11], elbow: [0.05, 0.21, 0.078], knee: [0.042, 0.125, 0.098], hoofF: [0.041, 0.040, 0.096], thigh: [0.042, 0.315, -0.13], stifle: [0.056, 0.225, -0.088], hock: [0.042, 0.155, -0.19], hoofH: [0.043, 0.042, -0.178],
  tail: [[0, 0.36, -0.205], [0, 0.335, -0.23], [0, 0.305, -0.24], [0, 0.275, -0.243], [0, 0.245, -0.243], [0, 0.215, -0.24], [0, 0.185, -0.237]],
};

async function woolly(name, B, young) {
  const c = new Clay(), g = young ? 0.58 : 1, u = young ? 0.31 : 0.52, HF = headFrame(B.head, B.down, B.headSize), H = HF.at, k = B.headSize;
  c.bone('hips', null, B.hips).bone('waist', 'hips', B.waist).bone('chest', 'waist', B.chest).bone('neck1', 'chest', B.neck1).bone('neck2', 'neck1', B.neck2).bone('head', 'neck2', B.head).bone('jaw', 'head', H(0, -0.05, 0.075)).bone('nose', 'head', H(0, 0, 0.40));
  B.tail.slice(0, 6).forEach((p, i) => c.bone(`tail${i + 1}`, i ? `tail${i}` : 'hips', p));
  const spine = (x, y, z) => { const a = smooth((z - B.hips[2] - 0.02 * g) / (0.19 * g)), b = smooth((z - B.waist[2] - 0.02 * g) / (0.19 * g)); return { hips: 1 - a, waist: a * (1 - b), chest: b }; }, at = (x, y, z) => [x * g, B.hips[1] + (y - 0.58) * g, z * g];
  // The trunk under its wool: a round barrel with a level back.
  const w = young ? 0.80 : 1, egg = (x, y, z, r) => ball(at(x, y, z), r.map((v, i) => v * g * (i < 2 ? w : 1)));
  c.lump(0).add(egg(0, 0.535, 0.105, young ? [0.188, 0.205, 0.245] : [0.205, 0.215, 0.250]), spine).add(egg(0, young ? 0.525 : 0.505, -0.12, young ? [0.205, 0.200, 0.255] : [0.232, 0.225, 0.285]), spine, 0.08 * g).add(egg(0, 0.545, -0.315, young ? [0.170, 0.180, 0.185] : [0.198, 0.200, 0.205]), 'hips', 0.08 * g).add(drop(at(0, 0.62, 0.12), at(0, 0.62, -0.30), 0.105 * g * w, 0.105 * g * w), spine, 0.08 * g).add(egg(0, 0.50, 0.30, [0.115, 0.125, 0.10]), 'chest', 0.08 * g);
  const n0 = B.neck1[2] - 0.05 * g, n1 = B.head[2] - n0, nape = (x, y, z) => { const q = clamp01((z - n0 + (y - B.neck1[1]) * 0.35) / (n1 + (B.head[1] - B.neck1[1]) * 0.35)); return { chest: 1 - smooth(q * 3), neck1: smooth(q * 3) * (1 - smooth((q - 0.36) / 0.36)), neck2: smooth((q - 0.36) / 0.36) }; };
  c.add(drop(at(0, 0.625, 0.225), H(0, 0.02, -0.03), (young ? 0.112 : 0.128) * g * w, 0.086 * k * (young ? 1.12 : 1.30)), nape, 0.07 * g).add(drop(at(0, 0.535, 0.275), H(0, -0.05, 0.02), (young ? 0.115 : 0.140) * g * w, 0.080 * k * (young ? 1.1 : 1.35)), nape, 0.07 * g);
  // The head: slim, its profile a soft curve; lips that end in a small cleft nose.
  const corner = 0.275, lips = (a) => -0.043 + 0.026 * clamp01((0.36 - a) / (0.36 - corner)) ** 1.6 + 0.12 * Math.max(0, a - 0.375), short = young ? 0.80 : 1, L = (a) => (a > 0.14 ? 0.14 + (a - 0.14) * short : a), back = (a) => (a > 0.14 ? 0.14 + (a - 0.14) / short : a), P = (x, b, a) => H(x, b, L(a)), eggs = (x, b, a, r) => ball(P(x, b, a), r.map((v) => v * k), HF.turn);
  const under = (x, y, z) => { const [, b, a0] = HF.from(x, y, z), a = back(a0), q = a > corner - 0.12 && b < lips(a) ? smooth((a - 0.05) / 0.10) : 0, side = clamp01((Math.abs(x) / k - 0.012) / 0.024) * (1 - smooth((len(a - corner - 0.012, (b - lips(corner)) * 1.1) - 0.012) / 0.05)); return { head: (1 - q) * (1 - side), jaw: q * (1 - side), [x > 0 ? 'lipL' : 'lipR']: side }; };
  c.lump(0.04 * k).add(eggs(0, young ? 0.022 : 0.012, 0.045, young ? [0.112, 0.108, 0.112] : [0.098, 0.092, 0.105]), 'head').add(drop(P(0, 0.020, 0.09), P(0, 0.004, 0.32), 0.082 * k, 0.050 * k), 'head', 0.05 * k).add(eggs(0, 0.044, 0.20, [0.046, 0.034, 0.10]), 'head', 0.04 * k).add(eggs(0, -0.004, 0.355, [0.058, 0.050, 0.048]), under, 0.04 * k).add(eggs(0, 0.010, 0.382, [0.043, 0.034, 0.030]), 'nose', 0.025 * k, { reach: 0.02 * k });
  for (const [n, s] of SIDES) { c.bone(`lip${n}`, 'head', H(0.044 * s, lips(corner), L(corner + 0.012))).bone(`brow${n}`, 'head', H(0.072 * s, 0.078, 0.13)); c.add(eggs(0.048 * s, -0.045, 0.105, [0.045, 0.070, 0.085]), under, 0.045 * k).add(eggs(0.070 * s, 0.052, 0.11, [0.036, 0.032, 0.050]), { head: 0.5, [`brow${n}`]: 0.5 }, 0.035 * k, { reach: 0.03 * k }).add(eggs(0.030 * s, -0.026, 0.345, [0.032, 0.028, 0.046]), under, 0.03 * k, { reach: 0.015 * k }); }
  c.lump(0.012 * k).add(drop(P(0, -0.080, 0.11), P(0, -0.066, 0.315), 0.046 * k, 0.027 * k), under, 0.03 * k, { reach: 0.014 * k }).add(eggs(0, -0.064, 0.345, [0.034, 0.024, 0.030]), 'jaw', 0.03 * k, { reach: 0.012 * k });
  const e = eyeOf(H(young ? 0.068 : 0.071, 0.030, 0.132), HF.dir(0.80, 0.42, 0.44), k, young ? { ball: 0.052, half: 0.0450, high: 0.0360, low: 0.0320 } : { ball: 0.044, half: 0.0405, high: 0.0285, low: 0.0255 }), rb = e.ball, inEye = (s) => (x, y, z) => { const p = [x * s - e.at[0], y - e.at[1], z - e.at[2]]; return [dot(p, e.right), dot(p, e.up), dot(p, e.out)]; };
  for (const [n, s] of SIDES) { const f = inEye(s), lid = ball([0, 0.001, -0.10 * rb], [rb * 1.42, rb * 1.20, rb * 1.20]), brow = ball([0, rb * 0.98, rb * 0.34], [rb * 1.25, rb * 0.27, rb * 0.50]); c.add((x, y, z) => { const [l, v, o] = f(x, y, z); return lid(l, v, o); }, 'head', 0.02 * k, { reach: 0.01 }).add((x, y, z) => { const [l, v, o] = f(x, y, z); return brow(l, v + (0.55 * l * l) / rb, o); }, { head: 0.35, [`brow${n}`]: 0.65 }, 0.014 * k, { reach: 0.012 }); c.lump(0.022 * k).add(ball([e.at[0] * s, e.at[1], e.at[2]], rb * 1.10), 'head', 0.02 * k, { reach: 0.02 * k }); }
  // Ears that stand out to the sides and droop.
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s), E = [[0.072, 0.044, -0.010, 0.022, 0.020], [0.112, 0.046, -0.020, 0.040, 0.0155], [0.168, 0.026, -0.026, 0.053, 0.0135], [0.226, -0.012, -0.024, 0.046, 0.0120], [0.268, -0.050, -0.016, 0.022, 0.010], [0.284, -0.068, -0.012, 0.008, 0.009]].map(([x, b, a, ww, t]) => [...f(H(x, b, a)), ww * k * (young ? 1.18 : 1.05), t * k]), Sd = unit([0.30 * s, 0.84, -0.46]);
    c.bone(`ear${n}1`, 'head', f(H(0.078, 0.044, -0.012))).bone(`ear${n}2`, `ear${n}1`, f(H(0.16, 0.030, -0.026)));
    const fore = unit(cross(Sd, unit([E[3][0] - E[1][0], E[3][1] - E[1][1], E[3][2] - E[1][2]]))), F = fore[2] < 0 ? fore.map((v) => -v) : fore;
    c.lump(0.022 * k).add(slab(line(E), Sd, young ? 0.0034 : 0.0046), (x) => { const q = smooth((Math.abs(x) / k - 0.13) / 0.08); return { [`ear${n}1`]: 1 - q, [`ear${n}2`]: q }; }, 0.010 * k, { reach: 0.03 * k, tag: 'ear' }).cut(leaf(line(E.map(([x, y, z, ww, t], i) => { const d = (0.0115 - (i ? 0 : 0.004)) * k; return [x + F[0] * d, y + F[1] * d, z + F[2] * d, ww * (i ? 0.72 : 0.5), t * 0.85]; })), Sd), 0.006 * k, { tag: 'ear' });
  }
  limbs(c, B, young ? { arm: [0.032, 0.024], fore: [0.0215, 0.0145], knee: 0.0165, shin: [0.0122, 0.0118], ball_: 0.0145, past: 0.012, thigh: [0.046, 0.034], gaskin: [0.028, 0.0155], hock: [0.0135, 0.020, 0.0175], cannon: [0.0125, 0.012] } : { arm: [0.064, 0.050], fore: [0.044, 0.0275], knee: 0.0285, shin: [0.0215, 0.0205], ball_: 0.0245, past: 0.0208, thigh: [0.092, 0.068], gaskin: [0.052, 0.0285], hock: [0.0235, 0.033, 0.029], cannon: [0.0222, 0.0208] }, 0.55 * g, u, young ? 0.026 : 0.046);
  { const T = B.tail, r = [0.036, 0.034, 0.033, 0.033, 0.032, 0.026, 0.014].map((v) => v * (young ? 0.52 : 1)); c.lump(0.04 * g).add(ball([0, (T[0][1] + T[2][1]) / 2, T[1][2] + 0.040 * g], [0.040, 0.075, 0.052].map((v) => v * g)), 'hips', 0.02 * g); /* wool under the root of the tail: no gap opens when it wags */ for (let i = 0; i < 6; i += 1) c.add(drop(T[i], T[i + 1], r[i], r[i + 1]), `tail${i + 1}`, 0.010 * g, { tag: 'tail' }); }
  const full = (p) => { const own = c.groups.map((q) => q.cuts), was = c.cuts; c.cuts = []; c.groups.forEach((q) => { q.cuts = []; }); const d = c.field(...p); c.cuts = was; c.groups.forEach((q, i) => { q.cuts = own[i]; }); return d; };
  const mouth = (x, y, z) => { const [X, b, a1] = HF.from(x, y, z), a = back(a1); return Math.max(Math.abs(b - lips(a)) - 0.0046 * Math.sqrt(clamp01((a - corner) / 0.10)) - 0.0004, corner - a, Math.abs(X) - 0.12, a - 0.5) * k; };
  c.cut(mouth, 0.002, { all: true, tag: 'mouth' }).cut(drop(P(0, -0.004, 0.418), P(0, -0.044, 0.398), 0.0034 * k), 0.006 * k, { all: true });
  for (const [, s] of SIDES) c.cut(drop(P(0.012 * s, 0.000, 0.416), P(0.032 * s, 0.018, 0.392), 0.0070 * k, 0.0052 * k), 0.006 * k, { all: true, tag: 'nostril' }).cut(lidHole(e, s), 0.006 * k, { all: true, tag: 'eye' });
  c.cut((x, y) => y - 0.0004, 0.002, { all: true });
  const C = colours(young ? { wool: '#f6efe0', shade: '#e6d9c0', face: '#f3e8d6', warm: '#e8d2b4', white: '#fbf6ec', nose: '#c98d80', hoof: '#6b5a4c', deep: '#6e2a28', lip: '#6d4f42', rim: '#8f6a54', ear: '#eeb9a4', leg: '#ecdcc2' } : { wool: '#eee3cc', shade: '#d6c5a4', face: '#c9a880', warm: '#b28a60', white: '#f0e2c8', nose: '#8a6258', hoof: '#463a32', deep: '#6a2626', lip: '#5a4033', rim: '#6b4a38', ear: '#d9a48c', leg: '#b8946a' });
  const look = (p, n, wt, deep) => {
    const [x, y, z] = p, has = (re) => Object.entries(wt).reduce((q, [b, v]) => q + (re.test(b) ? v : 0), 0), s = x < 0 ? -1 : 1, wave = waves(x / g * 1.6, y / g * 1.6, z / g * 1.6), head = has(/^(head|jaw|lip|brow|nose|ear)/), ear = has(/^ear/), limb = has(/^(arm|fore|shin|hoof|thigh|shank)/), tail = has(/^tail/);
    let col = tone(C.wool, C.shade, 0.55 * smooth((-n[1] + 0.25 + 0.3 * wave) / 0.9)), hair = 0, wool = 1, wet = 0, gape = [9, 0], comb = [0, -0.5, -1];
    if (limb > 0.3 && head < 0.3) { const fore = has(/^(arm|fore|shinF|hoofF)/) > has(/^(thigh|shank|shinH|hoofH)/), top = fore ? B.elbow[1] - 0.045 * g : B.stifle[1] - 0.055 * g, q = smooth((top + 0.012 * g * wave - y) / (0.045 * g)) * smooth((limb - 0.3) / 0.25); wool = 1 - q; hair = 0.34 * q; col = tone(col, tone(C.leg, C.white, 0.35 * smooth((-n[0] * s) / 0.6)), q); comb = [0, -1, -0.1]; const nail = smooth((0.052 * u - y) / (0.007 * u)); col = tone(col, C.hoof, nail); hair *= 1 - smooth((0.060 * u - y) / (0.008 * u)); wet = 0.3 * nail; }
    if (tail > 0.4) comb = [0, -1, 0];
    if (head > 0.35) {
      const [X, b, a0] = HF.from(...p), A = back(a0), ax = Math.abs(X), inside = full(p) / k, [l, v, o] = inEye(s)(...p), er = len(l / 1.2, v) / rb;
      // Wool as far as the brow and the cheeks, then a smooth face.
      const edge = Math.max(smooth((A - 0.045 - 0.35 * Math.max(0, b - 0.05) - 0.012 * wave + 0.25 * Math.max(0, 0.02 - b)) / 0.035), o > -rb ? smooth((2.3 - er) / 0.45) : 0) * smooth((head - 0.35) / 0.3); wool = 1 - Math.max(edge, smooth(ear * 2 - 0.3)); hair = (young ? 0.60 : 0.42) * (1 - wool); comb = HF.dir(0.3 * s * smooth(ax / 0.05), 0.02, -1);
      let f = tone(C.face, C.warm, 0.6 * smooth((n[1] * HF.U[1] + n[2] * HF.U[2] - 0.2 + 0.25 * wave) / 0.7)); f = tone(f, C.white, 0.75 * smooth((A - 0.27 - 0.01 * wave) / 0.05)); if (o > -rb) f = tone(f, C.white, 0.55 * smooth((1.95 - er) / 0.7)); f = tone(f, C.white, 0.5 * smooth((-b - 0.03) / 0.05)); col = tone(col, f, 1 - wool); hair = mix(hair, 0.14, smooth((A - 0.30) / 0.05) * (1 - wool));
      const pad = smooth((A - 0.372 - 0.30 * Math.max(0, ax - 0.016) - 0.3 * Math.max(0, b - 0.024)) / 0.014); if (pad > 0.05 && b > lips(A) - 0.002) { col = tone(col, C.nose, pad); hair *= 1 - pad; wet = 0.6 * pad; }
      if (o > -0.2 * rb) { const m = len(l / e.half, v / (v > 0 ? e.high : e.low)); if (m < 1.32) { const q = smooth(((young ? 1.13 : 1.18) - m) / 0.08); col = tone(col, C.rim, 0.9 * q); hair = mix(hair, 0.02, smooth((1.27 - m) / 0.10)); wet = 0.4 * q; } hair = mix(hair, Math.min(hair, 0.12), smooth((1.45 - er) / 0.2)); }
      gape = [b - lips(A), clamp01((A - corner + 0.002) / 0.030)];
      if (A > corner - 0.004 && A < 0.43) { const d = Math.abs(b - lips(A));  if (inside < -0.006 && d < 0.02) return { color: tone(C.lip, C.deep, smooth((-inside - 0.006) / 0.01)), hair: 0, deep: mix(0.45, 1, clamp01((inside + 0.05) / 0.045)), one: 0.6, two: 0, comb: [0, 0, -1], gape }; col = tone(col, C.lip, 0.75 * smooth((0.0085 - d) / 0.0045)); hair = mix(hair, 0.02, smooth((0.013 - d) / 0.005)); }
      if (near([ax, b, A], [0.023, 0.010, 0.404], 0.022) > 0.3 && inside < -0.0025) { col = tone(col, C.rim, 0.85); wet = 0.5; hair = 0; }
      if (ear > 0.5) { const q = smooth((-inside - 0.003) / 0.005); comb = [0.9 * s, -0.3, 0.05]; col = tone(tone(C.face, C.warm, 0.5), C.ear, q); hair = young ? 0.5 : 0.36; wool = 0; }
    }
    return { color: col.map((v) => v * (1 + 0.05 * wave)), hair: Math.min(1, hair), deep: mix(0.5, 1, smooth(deep * 1.05)), one: wet, two: clamp01(wool), comb, gape };
  };
  const box = young ? [[-0.16, -0.003, -0.29], [0.16, 0.60, 0.42]] : [[-0.30, -0.004, -0.66], [0.30, 0.90, 0.72]], mid = H(0, 0, 0.18), eyeC = e.at;
  const made = await c.bake({ box, h: quick || (young ? 0.0031 : 0.0046), tris: Number(process.env.TRIS ?? (young ? 3700 : 4500)), far: young ? 900 : 1100, look, soft: 7, big: young ? 1.1 : 1.8, weigh: [0.14, 0.20, 0.05], near: (x, y, z) => { const d = len(x, y - mid[1], z - mid[2]) / k, q = len(Math.abs(x) - eyeC[0], y - eyeC[1], z - eyeC[2]) / k; return [mid, mix(1, 2.1, smooth((0.36 - d) / 0.12)) * mix(1, 1.8, smooth((0.10 - q) / 0.05))]; } });
  await write(name, made, { young, eye: eyeMarks(e), corner: H(0, lips(corner), L(corner)).map(r4), lip: H(0, lips(0.37), L(0.37)).map(r4), nose: H(0, 0.0, L(0.41)).map(r4), brow: H(0, 0.09, 0.10).map(r4), down: B.down, headSize: k, short, tall: B.chest[1], hoof: { front: B.hoofF, hind: B.hoofH } });
}

const all = { gai: () => cattle('gai', COW, false), bachhda: () => cattle('bachhda', CALF, true), bhed: () => woolly('bhed', EWE, false), memna: () => woolly('memna', LAMB, true), ...PAWS, ...BIRDS };
for (const [name, make] of Object.entries(all)) if (!only.length || only.includes(name)) { const t = Date.now(); await make(); console.log(`  ${((Date.now() - t) / 1000).toFixed(1)} s`); }
