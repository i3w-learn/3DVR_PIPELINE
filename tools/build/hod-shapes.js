#!/usr/bin/env node
// Knead the five racers of "First, second, third: the race" and write them down as numbers:
//   node tools/build/hod-shapes.js [ghoda|oont|gadha|bakri|battakh]     writes app/assets/textures/hod_<name>.bin
//
// Every shape is our own, made here out of round pieces (tools/build/hod-clay.js, after the farm animals of "Animals and
// their babies"); no model of anybody else is in it. An animal looks along +z, its left side is +x, it stands on y = 0.
// Measures are metres and true to each other: the horse is 1.38 m high at the withers, the camel 2.1 m at the hump, the donkey 0.98 m,
// the goat 0.66 m, the duck 0.50 m to the top of her head.
// app/src/builders/hod-body.js reads the files.
import { Clay, ball, clamp01, drop, leaf, mix, smooth, tone, slab } from './hod-clay.js';
import { SIDES, colours, dot, eyeMarks, eyeOf, flip, headFrame, len, lidHole, line, near, quick, r4, unit, cross, waves, write } from './hod-head.js';
import { battakh } from './hod-duck.js';

const only = process.argv.slice(2);

/* ---------------------------------------------------------- the bones -- */

const GHODA = {
  own: 'ghoda', g: 1, hips: [0, 1.14, -0.52], waist: [0, 1.12, -0.17], chest: [0, 1.10, 0.18], neck1: [0, 1.20, 0.50], neck2: [0, 1.46, 0.75], head: [0, 1.695, 0.895], down: 0.74, k: 1.14,
  arm: [0.145, 0.97, 0.47], elbow: [0.150, 0.735, 0.31], knee: [0.120, 0.415, 0.350], hoofF: [0.116, 0.140, 0.340], thigh: [0.130, 1.06, -0.52], stifle: [0.165, 0.765, -0.375], hock: [0.122, 0.515, -0.715], hoofH: [0.122, 0.145, -0.680],
  tail: [[0, 1.27, -0.79], [0, 1.23, -0.87], [0, 1.15, -0.91], [0, 1.06, -0.925]], tailR: [0.040, 0.034, 0.028, 0.016],
  limb: { arm: [0.112, 0.090], fore: [0.080, 0.049], knee: 0.050, shin: [0.0330, 0.0305], ball: 0.0385, past: [0.0310, 0.0335], thigh: [0.185, 0.138], gaskin: [0.108, 0.049], hock: [0.037, 0.058, 0.050], cannon: [0.0345, 0.0315], u: 1.06 },
};
const GADHA = {
  own: 'gadha', g: 0.74, hips: [0, 0.825, -0.39], waist: [0, 0.81, -0.13], chest: [0, 0.80, 0.13], neck1: [0, 0.855, 0.34], neck2: [0, 1.00, 0.53], head: [0, 1.135, 0.655], down: 0.68, k: 1.00,
  arm: [0.108, 0.70, 0.33], elbow: [0.112, 0.530, 0.225], knee: [0.092, 0.305, 0.255], hoofF: [0.090, 0.108, 0.250], thigh: [0.100, 0.77, -0.38], stifle: [0.124, 0.555, -0.275], hock: [0.092, 0.375, -0.515], hoofH: [0.092, 0.110, -0.490],
  tail: [[0, 0.905, -0.575], [0, 0.865, -0.625], [0, 0.78, -0.648], [0, 0.68, -0.655], [0, 0.58, -0.655], [0, 0.47, -0.650], [0, 0.35, -0.645]], tailR: [0.026, 0.020, 0.0165, 0.0150, 0.0165, 0.032, 0.010],
  limb: { arm: [0.076, 0.058], fore: [0.053, 0.034], knee: 0.036, shin: [0.0245, 0.0232], ball: 0.0290, past: [0.0250, 0.0265], thigh: [0.132, 0.096], gaskin: [0.076, 0.036], hock: [0.027, 0.042, 0.036], cannon: [0.0258, 0.0240], u: 0.78 },
};
const OONT = {
  own: 'oont', g: 1.12, hips: [0, 1.46, -0.47], waist: [0, 1.46, -0.12], chest: [0, 1.44, 0.22], neck1: [0, 1.37, 0.60], neck2: [0, 1.44, 0.98], head: [0, 1.985, 1.17], down: 0.40, k: 1.08,
  arm: [0.150, 1.33, 0.46], elbow: [0.155, 1.050, 0.32], knee: [0.128, 0.575, 0.350], hoofF: [0.126, 0.125, 0.335], thigh: [0.130, 1.42, -0.50], stifle: [0.165, 1.055, -0.36], hock: [0.126, 0.660, -0.640], hoofH: [0.128, 0.130, -0.610],
  tail: [[0, 1.50, -0.74], [0, 1.44, -0.80], [0, 1.34, -0.83], [0, 1.24, -0.84], [0, 1.14, -0.84], [0, 1.04, -0.835], [0, 0.92, -0.83]], tailR: [0.032, 0.024, 0.020, 0.018, 0.018, 0.030, 0.010],
  limb: { arm: [0.112, 0.082], fore: [0.074, 0.046], knee: 0.058, shin: [0.0365, 0.0330], ball: 0.0420, past: [0.0400, 0.0420], thigh: [0.168, 0.122], gaskin: [0.096, 0.047], hock: [0.040, 0.058, 0.052], cannon: [0.0365, 0.0335], u: 1.15 },
};
const BAKRI = {
  own: 'bakri', g: 0.50, hips: [0, 0.535, -0.27], waist: [0, 0.53, -0.085], chest: [0, 0.525, 0.095], neck1: [0, 0.565, 0.235], neck2: [0, 0.685, 0.330], head: [0, 0.805, 0.390], down: 0.56, k: 0.60,
  arm: [0.082, 0.445, 0.215], elbow: [0.086, 0.340, 0.150], knee: [0.072, 0.200, 0.180], hoofF: [0.071, 0.070, 0.176], thigh: [0.074, 0.490, -0.265], stifle: [0.094, 0.360, -0.195], hock: [0.072, 0.245, -0.350], hoofH: [0.073, 0.073, -0.332],
  tail: [[0, 0.615, -0.395], [0, 0.655, -0.430], [0, 0.700, -0.450], [0, 0.745, -0.452]], tailR: [0.026, 0.028, 0.026, 0.010],
  limb: { arm: [0.054, 0.041], fore: [0.037, 0.0230], knee: 0.0240, shin: [0.0172, 0.0162], ball: 0.0205, past: [0.0175, 0.0180], thigh: [0.082, 0.056], gaskin: [0.045, 0.0230], hock: [0.0195, 0.029, 0.025], cannon: [0.0180, 0.0168], u: 0.52 },
};

/* ----------------------------------------------------------- the legs -- */

/** One foot, by kind: a horse's single hoof, the two claws of a goat, the broad soft sole of a camel. */
function foot(c, B, F, bone) {
  const { u, past, ball: r } = B.limb, [x, y, z] = F;
  if (B.own === 'bakri') {
    c.add(drop(F, [x, 0.062 * u, z + 0.034 * u], ...past), bone, 0.014 * u, { reach: 0.012 }); c.lump(0.006 * u);
    for (const q of [-1, 1]) c.add(drop([x + q * 0.0215 * u, 0.034 * u, z + 0.024 * u], [x + q * 0.0195 * u, 0.020 * u, z + 0.072 * u], 0.0300 * u, 0.0215 * u), bone, 0.002, { reach: 0.006, tag: 'hoof' });
  } else if (B.own === 'oont') {
    c.add(drop(F, [x, 0.052, z + 0.036], past[0], past[1] * 1.1), bone, 0.02, { reach: 0.014 });
    c.add(ball([x, 0.026, z + 0.055], [0.078, 0.030, 0.098]), bone, 0.05, { reach: 0.014 });
    for (const q of [-1, 1]) c.add(ball([x + q * 0.032, 0.026, z + 0.128], [0.034, 0.026, 0.040]), bone, 0.022, { reach: 0.012, tag: 'hoof' });
  } else {
    // The pastern slopes forward; the hoof is a cone, wider below, its front in one line with it.
    c.add(drop(F, [x, 0.074 * u, z + 0.040 * u], ...past), bone, 0.02 * u, { reach: 0.014 });
    c.lump(0.005 * u); const top = [x, 0.066 * u, z + 0.040 * u], low = [x, -0.004 * u, z + 0.062 * u], cone = drop(top, low, 0.0365 * u, 0.0560 * u); c.add((X, Y, Z) => Math.max(cone(X, Y, Z), Y - 0.074 * u + 0.45 * (Z - top[2] - 0.02 * u)), bone, 0.004, { reach: 0.008, tag: 'hoof' });
  }
  void r; void y;
}
/** The four legs. */
function limbs(c, B) {
  const { g, limb: t } = B, h = B.own === 'oont' ? 0.9 : 1;
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s), [S, E, W, F] = [B.arm, B.elbow, B.knee, B.hoofF].map(f), [T, K, A, G] = [B.thigh, B.stifle, B.hock, B.hoofH].map(f), at = (p, x, y, z) => [p[0] + x, p[1] + y * g, p[2] + z * g];
    c.bone(`arm${n}`, 'chest', S).bone(`fore${n}`, `arm${n}`, E).bone(`shinF${n}`, `fore${n}`, W).bone(`hoofF${n}`, `shinF${n}`, F);
    c.lump(0.09 * g).add(drop(S, E, ...t.arm), { [`arm${n}`]: 0.75, chest: 0.25 }, 0.06 * g).add(drop(at(E, 0, -0.01, 0.02), W, ...t.fore), `fore${n}`, 0.06 * g)
      .add(ball(at(W, 0, 0, 0.006), [t.knee * 0.92, t.knee * 1.22, t.knee]), { [`fore${n}`]: 0.5, [`shinF${n}`]: 0.5 }, 0.03 * g).add(drop(W, F, ...t.shin), `shinF${n}`, 0.03 * g)
      .add(drop(at(W, 0, -0.05, -0.022), at(F, 0, 0.02, -0.020), t.shin[1] * 0.72), `shinF${n}`, 0.018 * g) // the tendon behind the shin
      .add(ball(at(F, 0, 0, -0.004), [t.ball * 0.95, t.ball * 1.08, t.ball * 1.08]), { [`shinF${n}`]: 0.5, [`hoofF${n}`]: 0.5 }, 0.02 * g); foot(c, B, F, `hoofF${n}`);
    c.bone(`thigh${n}`, 'hips', T).bone(`shank${n}`, `thigh${n}`, K).bone(`shinH${n}`, `shank${n}`, A).bone(`hoofH${n}`, `shinH${n}`, G);
    c.lump(0.10 * g).add(drop(at(T, 0, -0.03, -0.03), K, ...t.thigh), { [`thigh${n}`]: 0.8, hips: 0.2 }, 0.06 * g)
      .add(ball(at(T, -0.006 * s, -0.15, -0.115), [t.thigh[1] * 0.84, 0.245 * g * h, 0.145 * g], [0.10, 0, 0]), { [`thigh${n}`]: 0.7, hips: 0.3 }, 0.08 * g).add(drop(K, A, ...t.gaskin), `shank${n}`, 0.06 * g)
      .add(drop(at(K, 0, -0.10, -0.06), at(A, 0, 0.03, -0.035), t.gaskin[1] * 1.0, t.hock[0] * 0.55), `shank${n}`, 0.03 * g) // the string above the hock
      .add(ball(at(A, 0, 0.006, -0.008), t.hock), { [`shank${n}`]: 0.5, [`shinH${n}`]: 0.5 }, 0.03 * g).add(drop(at(A, 0, 0, 0.004), G, ...t.cannon), `shinH${n}`, 0.03 * g)
      .add(ball(at(G, 0, 0, -0.004), [t.ball * 0.95, t.ball * 1.08, t.ball * 1.08]), { [`shinH${n}`]: 0.5, [`hoofH${n}`]: 0.5 }, 0.02 * g); foot(c, B, G, `hoofH${n}`);
  }
}

/* ------------------------------------------------------ trunk and neck -- */

const TRUNK = {
  /** Deep chest, level back, round croup, a tucked belly; a strong arched neck. */
  ghoda(c, spine, nape) {
    c.lump(0).add(ball([0, 1.035, 0.17], [0.215, 0.325, 0.42]), spine).add(ball([0, 1.045, -0.17], [0.235, 0.272, 0.44]), spine, 0.14).add(drop([0, 1.225, 0.22], [0, 1.205, -0.50], 0.125, 0.140), spine, 0.12)
      .add(ball([0, 1.130, -0.545], [0.212, 0.248, 0.285]), 'hips', 0.12).add(ball([0, 1.275, 0.285], [0.070, 0.105, 0.200], [-0.10, 0, 0]), 'chest', 0.12).add(ball([0, 0.985, 0.515], [0.150, 0.195, 0.165]), 'chest', 0.12).add(ball([0, 1.215, -0.735], [0.085, 0.10, 0.10]), 'hips', 0.09);
    for (const [, s] of SIDES) c.add(ball(flip([0.085, 1.09, -0.745], s), [0.088, 0.17, 0.11]), 'hips', 0.09).add(ball(flip([0.130, 1.035, 0.42], s), [0.090, 0.285, 0.160], [-0.24, 0, 0]), 'chest', 0.12).add(ball(flip([0.082, 0.945, 0.585], s), [0.078, 0.105, 0.09]), 'chest', 0.08);
    c.add(drop([0, 1.235, 0.40], [0, 1.655, 0.845], 0.142, 0.082), nape, 0.12).add(drop([0, 1.060, 0.500], [0, 1.560, 0.905], 0.168, 0.078), nape, 0.12).add(ball([0, 1.505, 0.640], [0.056, 0.165, 0.080], [0.80, 0, 0]), nape, 0.10);
  },
  gadha(c, spine, nape) {
    c.lump(0).add(ball([0, 0.745, 0.115], [0.166, 0.240, 0.300]), spine).add(ball([0, 0.725, -0.13], [0.192, 0.232, 0.310]), spine, 0.10).add(drop([0, 0.880, 0.15], [0, 0.885, -0.38], 0.095, 0.100), spine, 0.09)
      .add(ball([0, 0.815, -0.405], [0.158, 0.186, 0.205]), 'hips', 0.09).add(ball([0, 0.910, 0.20], [0.052, 0.072, 0.13]), 'chest', 0.09).add(ball([0, 0.710, 0.365], [0.108, 0.140, 0.120]), 'chest', 0.09).add(ball([0, 0.88, -0.535], [0.062, 0.07, 0.07]), 'hips', 0.07);
    for (const [, s] of SIDES) c.add(ball(flip([0.062, 0.785, -0.545], s), [0.064, 0.125, 0.08]), 'hips', 0.07).add(ball(flip([0.098, 0.755, 0.300], s), [0.066, 0.205, 0.115], [-0.22, 0, 0]), 'chest', 0.09);
    c.add(drop([0, 0.890, 0.285], [0, 1.100, 0.610], 0.105, 0.072), nape, 0.09).add(drop([0, 0.755, 0.355], [0, 1.030, 0.665], 0.120, 0.068), nape, 0.09).add(ball([0, 1.030, 0.440], [0.040, 0.115, 0.055], [0.95, 0, 0]), nape, 0.07);
  },
  /** One hump, a waist drawn up high behind the ribs, a pad under the breast, and the long neck that hangs down and rises again. */
  oont(c, spine, nape) {
    c.lump(0).add(ball([0, 1.375, 0.20], [0.232, 0.340, 0.42]), spine).add(ball([0, 1.440, -0.16], [0.238, 0.262, 0.42]), spine, 0.14).add(drop([0, 1.560, 0.26], [0, 1.545, -0.46], 0.135, 0.125), spine, 0.12)
      .add(ball([0, 1.440, -0.505], [0.192, 0.225, 0.250]), 'hips', 0.13).add(ball([0, 1.755, -0.070], [0.128, 0.270, 0.265], [-0.10, 0, 0]), { waist: 0.8, chest: 0.2 }, 0.20).add(ball([0, 1.945, -0.095], [0.070, 0.115, 0.115]), { waist: 0.9, chest: 0.1 }, 0.13)
      .add(ball([0, 1.255, 0.555], [0.135, 0.165, 0.165]), 'chest', 0.12).add(ball([0, 1.060, 0.300], [0.095, 0.048, 0.110]), 'chest', 0.06).add(ball([0, 1.475, -0.70], [0.066, 0.08, 0.07]), 'hips', 0.08);
    for (const [, s] of SIDES) c.add(ball(flip([0.132, 1.375, 0.44], s), [0.088, 0.270, 0.150], [-0.16, 0, 0]), 'chest', 0.12).add(ball(flip([0.070, 1.36, -0.64], s), [0.070, 0.16, 0.10]), 'hips', 0.08);
    const way = line([[0, 1.420, 0.46, 0.175], [0, 1.310, 0.700, 0.138], [0, 1.330, 0.915, 0.112], [0, 1.480, 1.065, 0.096], [0, 1.700, 1.125, 0.084], [0, 1.910, 1.150, 0.076]], 3); for (let i = 0; i < way.length - 1; i += 1) c.add(drop(way[i].slice(0, 3), way[i + 1].slice(0, 3), way[i][3], way[i + 1][3]), nape, 0.10);
  },
  bakri(c, spine, nape) {
    c.lump(0).add(ball([0, 0.485, 0.090], [0.108, 0.150, 0.195]), spine).add(ball([0, 0.470, -0.095], [0.130, 0.148, 0.205]), spine, 0.07).add(drop([0, 0.578, 0.12], [0, 0.578, -0.26], 0.058, 0.064), spine, 0.06)
      .add(ball([0, 0.525, -0.285], [0.100, 0.118, 0.130]), 'hips', 0.06).add(ball([0, 0.605, 0.130], [0.034, 0.040, 0.085]), 'chest', 0.06).add(ball([0, 0.460, 0.245], [0.070, 0.092, 0.080]), 'chest', 0.06).add(ball([0, 0.580, -0.365], [0.042, 0.045, 0.048]), 'hips', 0.05);
    for (const [, s] of SIDES) c.add(ball(flip([0.042, 0.50, -0.375], s), [0.044, 0.080, 0.050]), 'hips', 0.05).add(ball(flip([0.066, 0.490, 0.195], s), [0.044, 0.132, 0.074], [-0.2, 0, 0]), 'chest', 0.06);
    c.add(drop([0, 0.580, 0.190], [0, 0.775, 0.365], 0.070, 0.050), nape, 0.06).add(drop([0, 0.495, 0.235], [0, 0.730, 0.400], 0.078, 0.048), nape, 0.06);
  },
};

/* ------------------------------------------------------------ the head -- */

/** In sizes of the head: `corner` where the mouth ends, `lip` how high its line lies, `eggs` the skull piece by piece [x, b, a, radii, how softly], ears as leaves [x, b, a, half width, half thickness]. */
const HEAD = {
  ghoda: {
    corner: 0.292, lip: -0.050, tip: 0.432, bridge: [[0, 0.018, 0.07], [0, -0.006, 0.340], 0.080, 0.053], jaw: [[0, -0.096, 0.11], [0, -0.080, 0.330], 0.056, 0.031],
    skull: [[0, 0.004, 0.030, [0.088, 0.092, 0.105]], [0, 0.034, 0.115, [0.074, 0.046, 0.090], 0.05]], muzzle: [0, -0.018, 0.380, [0.054, 0.051, 0.058]], nose: [0, 0.000, 0.404, [0.046, 0.038, 0.036]], chin: [0, -0.082, 0.366, [0.037, 0.028, 0.035]],
    cheek: [0.046, -0.066, 0.082, [0.042, 0.108, 0.112]], nostril: [[0.036, 0.010, 0.420], [0.056, -0.004, 0.392], 0.0150, 0.0110], wing: [0.040, 0.004, 0.398, [0.028, 0.032, 0.038]],
    eye: { at: [0.0745, 0.030, 0.128], out: [0.84, 0.34, 0.42], ball: 0.0400, half: 0.0365, high: 0.0275, low: 0.0250 },
    ear: [[0.046, 0.066, -0.030, 0.020, 0.020], [0.062, 0.106, -0.056, 0.033, 0.017], [0.070, 0.150, -0.084, 0.035, 0.013], [0.064, 0.192, -0.108, 0.026, 0.010], [0.046, 0.226, -0.122, 0.007, 0.007]],
  },
  gadha: {
    corner: 0.292, lip: -0.052, tip: 0.430, bridge: [[0, 0.018, 0.07], [0, -0.002, 0.335], 0.086, 0.060], jaw: [[0, -0.098, 0.11], [0, -0.082, 0.330], 0.060, 0.036],
    skull: [[0, 0.008, 0.030, [0.098, 0.100, 0.110]], [0, 0.044, 0.110, [0.080, 0.050, 0.085], 0.05]], muzzle: [0, -0.016, 0.378, [0.066, 0.062, 0.062]], nose: [0, 0.006, 0.404, [0.056, 0.046, 0.038]], chin: [0, -0.084, 0.362, [0.042, 0.030, 0.037]],
    cheek: [0.050, -0.062, 0.082, [0.046, 0.108, 0.112]], nostril: [[0.034, 0.012, 0.420], [0.054, 0.000, 0.392], 0.0135, 0.0100], wing: [0.036, 0.006, 0.398, [0.028, 0.028, 0.034]],
    eye: { at: [0.0790, 0.032, 0.128], out: [0.80, 0.34, 0.48], ball: 0.0440, half: 0.0405, high: 0.0310, low: 0.0285 },
    ear: [[0.050, 0.066, -0.026, 0.024, 0.023], [0.084, 0.126, -0.066, 0.042, 0.018], [0.112, 0.200, -0.112, 0.046, 0.014], [0.126, 0.272, -0.156, 0.036, 0.011], [0.124, 0.330, -0.190, 0.009, 0.008]],
  },
  oont: {
    corner: 0.262, lip: -0.040, tip: 0.418, bridge: [[0, 0.016, 0.07], [0, -0.002, 0.320], 0.076, 0.050], jaw: [[0, -0.080, 0.10], [0, -0.076, 0.318], 0.053, 0.034],
    skull: [[0, 0.010, 0.010, [0.084, 0.082, 0.110]], [0, 0.048, 0.105, [0.066, 0.036, 0.070], 0.05]], muzzle: [0, -0.012, 0.362, [0.058, 0.050, 0.058]], nose: [0, 0.004, 0.388, [0.050, 0.040, 0.036]], chin: [0, -0.080, 0.352, [0.040, 0.030, 0.040]],
    cheek: [0.044, -0.046, 0.075, [0.036, 0.066, 0.090]], nostril: [[0.020, 0.024, 0.402], [0.036, 0.018, 0.374], 0.0065, 0.0055], wing: [0.030, -0.018, 0.382, [0.032, 0.032, 0.034]],
    eye: { at: [0.0740, 0.034, 0.118], out: [0.80, 0.30, 0.50], ball: 0.0440, half: 0.0400, high: 0.0285, low: 0.0265 },
    ear: [[0.062, 0.058, -0.052, 0.017, 0.018], [0.078, 0.086, -0.072, 0.027, 0.015], [0.088, 0.116, -0.090, 0.028, 0.012], [0.090, 0.142, -0.102, 0.018, 0.009], [0.088, 0.158, -0.108, 0.006, 0.007]],
  },
  bakri: {
    corner: 0.268, lip: -0.042, tip: 0.398, bridge: [[0, 0.022, 0.08], [0, 0.000, 0.315], 0.082, 0.052], jaw: [[0, -0.078, 0.11], [0, -0.066, 0.310], 0.055, 0.032],
    skull: [[0, 0.016, 0.040, [0.102, 0.098, 0.108]], [0, 0.050, 0.200, [0.044, 0.030, 0.10], 0.04]], muzzle: [0, -0.006, 0.350, [0.058, 0.050, 0.050]], nose: [0, 0.008, 0.376, [0.043, 0.034, 0.030]], chin: [0, -0.066, 0.340, [0.034, 0.025, 0.031]],
    cheek: [0.048, -0.045, 0.100, [0.044, 0.070, 0.085]], nostril: [[0.013, 0.000, 0.410], [0.032, 0.016, 0.388], 0.0068, 0.0052], wing: [0.030, -0.022, 0.344, [0.032, 0.028, 0.044]],
    eye: { at: [0.0750, 0.032, 0.128], out: [0.80, 0.36, 0.48], ball: 0.0490, half: 0.0450, high: 0.0345, low: 0.0310 },
    ear: [[0.074, 0.040, -0.014, 0.022, 0.020], [0.118, 0.034, -0.022, 0.042, 0.0160], [0.176, -0.006, -0.020, 0.057, 0.0135], [0.226, -0.080, -0.006, 0.060, 0.0120], [0.250, -0.165, 0.012, 0.042, 0.0100], [0.254, -0.212, 0.022, 0.010, 0.009]],
  },
};

/* --------------------------------------------------------- the colours -- */

const HUES = {
  ghoda: { back: '#70401d', side: '#96582b', warm: '#b27b48', belly: '#b98a5a', white: '#fbf4e6', dark: '#4d2110', face: '#8a4e25', black: '#33231f', hoof: '#5a4a3e', deep: '#6a2626', lip: '#3a221b', ear: '#d99a7c', rim: '#2e1810', mane: '#8a3d15' },
  gadha: { back: '#7d766f', side: '#9b948b', warm: '#b3aba0', belly: '#ece3d3', white: '#f7f0e3', dark: '#4e4641', face: '#8d867e', black: '#3a3331', hoof: '#46403c', deep: '#6a2a28', lip: '#4a3b36', ear: '#dcb6a4', rim: '#352a26', mane: '#3d3531' },
  oont: { back: '#a87642', side: '#c99a62', warm: '#d9b27c', belly: '#ead0a4', white: '#f6e7c8', dark: '#7f522b', face: '#c6965e', black: '#5a3d2a', hoof: '#6b5442', deep: '#6e2a28', lip: '#5f4230', ear: '#dcae8a', rim: '#4a2f1e', mane: '#8a5a2e' },
  bakri: { back: '#f3ead9', side: '#f8f1e3', warm: '#f4e6cc', belly: '#fbf6ec', white: '#fdf8ee', dark: '#6f4526', face: '#9c6b3a', black: '#4a3226', hoof: '#54453a', deep: '#6e2a28', lip: '#5e3a28', ear: '#e6a88c', rim: '#4a2c1c', mane: '#96562a' },
};

async function hoofed(B) {
  const c = new Clay(), { own, g, k } = B, D = HEAD[own], HF = headFrame(B.head, B.down, k), H = HF.at, C = colours(HUES[own]), goat = own === 'bakri', camel = own === 'oont', horse = own === 'ghoda', ass = own === 'gadha';
  c.bone('hips', null, B.hips).bone('waist', 'hips', B.waist).bone('chest', 'waist', B.chest).bone('neck1', 'chest', B.neck1).bone('neck2', 'neck1', B.neck2).bone('head', 'neck2', B.head).bone('jaw', 'head', H(0, -0.05, 0.075)).bone('nose', 'head', H(0, 0, D.tip - 0.02));
  B.tail.slice(0, -1).forEach((p, i) => c.bone(`tail${i + 1}`, i ? `tail${i}` : 'hips', p));
  const spine = (x, y, z) => { const a = smooth((z - B.hips[2] - 0.02 * g) / (0.32 * g)), b = smooth((z - B.waist[2] - 0.02 * g) / (0.32 * g)); return { hips: 1 - a, waist: a * (1 - b), chest: b }; };
  // Along the neck: how far from the chest (0) to the head (1), measured along the line of its joints.
  const J = [B.chest.map((v, i) => mix(v, B.neck1[i], 0.62)), B.neck1, B.neck2, B.head], along = (y, z) => { let best = 9, at = 0; for (let i = 0; i < 3; i += 1) { const [a, b] = [J[i], J[i + 1]], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp01(((y - a[1]) * dy + (z - a[2]) * dz) / (dy * dy + dz * dz)), d = Math.hypot(y - a[1] - dy * t, z - a[2] - dz * t); if (d < best) { best = d; at = i + t; } } return at; };
  const nape = (x, y, z) => { const q = along(y, z), a = smooth((q - 0.55) / 0.9), b = smooth((q - 1.55) / 0.9); return { chest: 1 - a, neck1: a * (1 - b), neck2: b }; };
  TRUNK[own](c, spine, nape);

  // The head, piece by piece. `lips`: the line of the mouth; it rises a little to its corner: that is the smile.
  const { corner } = D, front = D.tip - 0.045, lips = (a) => D.lip + 0.046 * clamp01((front - a) / (front - corner)) ** 1.6 + 0.12 * Math.max(0, a - front - 0.02), P = (p) => H(...p), egg = ([x, b, a, r], s = 1) => ball(H(x * s, b, a), r.map((v) => v * k), HF.turn);
  const under = (x, y, z) => { const [, b, a] = HF.from(x, y, z), q = a > corner - 0.12 && b < lips(a) ? smooth((a - 0.05) / 0.10) : 0, side = clamp01((Math.abs(x) / k - 0.012) / 0.028) * (1 - smooth((len(a - corner - 0.012, (b - lips(corner)) * 1.1) - 0.012) / 0.05)); return { head: (1 - q) * (1 - side), jaw: q * (1 - side), [x > 0 ? 'lipL' : 'lipR']: side }; };
  c.lump(0.05 * k); D.skull.forEach((e) => c.add(egg(e), 'head', (e[4] ?? 0.04) * k)); c.add(drop(P(D.bridge[0]), P(D.bridge[1]), D.bridge[2] * k, D.bridge[3] * k), 'head', 0.06 * k).add(egg(D.muzzle), under, 0.045 * k).add(egg(D.nose), 'nose', 0.03 * k, { reach: 0.03 * k });
  for (const [n, s] of SIDES) {
    c.bone(`lip${n}`, 'head', H(0.05 * s, lips(corner), corner + 0.012)).bone(`brow${n}`, 'head', H(0.076 * s, 0.078, 0.13));
    c.add(egg(D.cheek, s), under, 0.05 * k).add(ball(H(0.073 * s, 0.052, 0.110), [0.036 * k, 0.032 * k, 0.052 * k], HF.turn), { head: 0.5, [`brow${n}`]: 0.5 }, 0.035 * k, { reach: 0.03 * k }).add(egg(D.wing, s), under, 0.03 * k, { reach: 0.015 * k });
  }
  c.lump(0.012 * k).add(drop(P(D.jaw[0]), P(D.jaw[1]), D.jaw[2] * k, D.jaw[3] * k), under, 0.03 * k, { reach: 0.014 * k }).add(egg(D.chin), 'jaw', 0.03 * k, { reach: 0.012 * k });
  // Round each eye the skin swells to two soft lids; and flesh behind the ball.
  const e = eyeOf(P(D.eye.at), HF.dir(...D.eye.out), k, D.eye), rb = e.ball, inEye = (s) => (x, y, z) => { const p = [x * s - e.at[0], y - e.at[1], z - e.at[2]]; return [dot(p, e.right), dot(p, e.up), dot(p, e.out)]; };
  for (const [n, s] of SIDES) { const f = inEye(s), lid = ball([0, 0.001, -0.10 * rb], [rb * 1.42, rb * 1.20, rb * 1.20]), brow = ball([0, rb * 0.98, rb * 0.34], [rb * 1.25, rb * 0.27, rb * 0.50]); c.add((x, y, z) => { const [l, u, o] = f(x, y, z); return lid(l, u, o); }, 'head', 0.02 * k, { reach: 0.01 }).add((x, y, z) => { const [l, u, o] = f(x, y, z); return brow(l, u + (0.55 * l * l) / rb, o); }, { head: 0.35, [`brow${n}`]: 0.65 }, 0.014 * k, { reach: 0.012 }); }
  // Ears: leaves, hollow in front; a goat's hang.
  for (const [n, s] of SIDES) {
    const E = D.ear.map(([x, b, a, w, t]) => [...H(x * s, b, a), w * k, t * k]), Sd = unit(goat ? [0.30 * s, 0.70, -0.55] : [0.80 * s, 0.05, -0.60]), base = E[0], tip = E.at(-1), L = len(tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]), half = E[2];
    c.bone(`ear${n}1`, 'head', E[0].slice(0, 3)).bone(`ear${n}2`, `ear${n}1`, half.slice(0, 3));
    const fore = unit(cross(Sd, unit([E[3][0] - E[1][0], E[3][1] - E[1][1], E[3][2] - E[1][2]]))), F = fore[2] < 0 ? fore.map((v) => -v) : fore;
    c.lump(0.022 * k).add(slab(line(E), Sd, goat ? 0.0042 : 0.0060 * k), (x, y, z) => { const q = smooth((len(x - base[0], y - base[1], z - base[2]) / L - 0.35) / 0.35); return { [`ear${n}1`]: 1 - q, [`ear${n}2`]: q }; }, 0.012 * k, { reach: 0.03 * k, tag: 'ear' });
    c.cut(leaf(line(E.map(([x, y, z, w, t], i) => { const d = (0.0120 - (i ? 0 : 0.004)) * k; return [x + F[0] * d, y + F[1] * d, z + F[2] * d, w * (i ? 0.72 : 0.5), t * 0.90]; })), Sd), 0.006 * k, { tag: 'ear' });
    if (goat) { // Horns that rise and bend back like a sickle.
      const N = line([[0.040, 0.085, 0.020, 0.0250, 0], [0.050, 0.150, -0.004, 0.0235, 0], [0.064, 0.210, -0.050, 0.0195, 0], [0.080, 0.250, -0.112, 0.0145, 0], [0.094, 0.262, -0.170, 0.0070, 0]].map(([x, b, a, r]) => [...H(x * s, b, a), r * k, 0]), 3); c.lump(0.010 * k); for (let i = 0; i < N.length - 1; i += 1) c.add(drop(N[i].slice(0, 3), N[i + 1].slice(0, 3), N[i][3], N[i + 1][3]), 'head', 0.003, { reach: 0.004, tag: 'horn' });
    }
  }
  for (const [, s] of SIDES) c.lump(0.022 * k).add(ball([e.at[0] * s, e.at[1], e.at[2]], rb * 1.10), 'head', 0.02 * k, { reach: 0.02 * k });
  limbs(c, B);
  { const T = B.tail, r = B.tailR, last = T.length - 2; c.lump(0.05 * g); for (let i = 0; i <= last; i += 1) c.add(drop(T[i], T[i + 1], r[i], r[i + 1]), `tail${i + 1}`, 0.012 * g, { tag: 'tail' }); if (ass || camel) c.add(ball([0, mix(T[5][1], T[6][1], 0.45), T[5][2]], [0.030 * g, 0.080 * g, 0.030 * g]), 'tail6', 0.02, { tag: 'tail' }); }

  // What is cut away: the mouth, the nostrils, the openings of the eyes, the ground.
  const full = (p) => { const was = c.cuts, mine = c.groups.map((q) => q.cuts); c.cuts = []; c.groups.forEach((q) => { q.cuts = []; }); const d = c.field(...p); c.cuts = was; c.groups.forEach((q, i) => { q.cuts = mine[i]; }); return d; };
  c.cut((x, y, z) => { const [X, b, a] = HF.from(x, y, z); return Math.max(Math.abs(b - lips(a)) - 0.0036 * Math.sqrt(clamp01((a - corner) / 0.11)) - 0.0003, corner - a, Math.abs(X) - 0.12, a - 0.5) * k; }, 0.0025 * k, { all: true, tag: 'mouth' });
  for (const [, s] of SIDES) c.cut(drop(H(D.nostril[0][0] * s, D.nostril[0][1], D.nostril[0][2]), H(D.nostril[1][0] * s, D.nostril[1][1], D.nostril[1][2]), D.nostril[2] * k, D.nostril[3] * k), 0.007 * k, { all: true, tag: 'nostril' }).cut(lidHole(e, s), 0.006 * k, { all: true, tag: 'eye' });
  if (camel) c.cut(drop(H(0, 0.002, 0.440), H(0, -0.044, 0.414), 0.0030 * k), 0.009 * k, { all: true }); // the split upper lip
  c.cut((x, y) => y - 0.0005, 0.004 * g, { all: true });

  /* Its coat. */
  const look = (p, n, w, deep) => {
    const [x, y, z] = p, has = (re) => Object.entries(w).reduce((s, [q, v]) => s + (re.test(q) ? v : 0), 0), s = x < 0 ? -1 : 1, a = Math.abs(x), wave = waves(x / g, y / g, z / g), fine = waves(x / g * 3, y / g * 3, z / g * 3), head = has(/^(head|jaw|lip|brow|nose|ear)/), ear = has(/^ear/), foreleg = has(/^(arm|fore|shinF|hoofF)/), hind = has(/^(thigh|shank|shinH|hoofH)/), tail = has(/^tail/), neck = has(/^neck/), up = n[1], q0 = along(y, z);
    let col = tone(C.side, C.back, 0.85 * smooth((up - 0.02 + 0.20 * wave) / 0.8)), hair = { ghoda: 0.30, gadha: 0.62, oont: 0.55, bakri: 0.62 }[own], comb = [0, -0.45, -1], two = 0, wet = 0, gape = [9, 0];
    col = tone(col, C.warm, 0.75 * smooth((-up + 0.30 + 0.25 * wave) / 0.6)); col = tone(col, C.belly, (horse ? 0.55 : 0.95) * smooth((-up - 0.28 + 0.2 * wave) / 0.42) * (1 - 0.6 * neck) * (1 - smooth((hind - 0.12) / 0.3)));
    if (neck > 0.3) comb = camel ? [0, -0.8, -0.5] : [0, -0.75, -0.7];
    if (ass) { // A dark line down the back and one across the shoulders; a short dark mane that stands.
      col = tone(col, C.dark, 0.75 * smooth((0.022 - a + 0.004 * fine) / 0.012) * smooth((up - 0.4) / 0.3) * (1 - head)); col = tone(col, C.dark, 0.70 * smooth((0.018 - Math.abs(z - 0.205 + 0.10 * (0.95 - y)) + 0.004 * fine) / 0.012) * smooth((y - 0.70) / 0.10) * (1 - neck));
    }
    if (ass || horse) { const crest = smooth((q0 - 0.75) / 0.25) * smooth((0.030 * k - a) / (0.012 * k)) * (1 - smooth(ear * 3)) * smooth((ass ? up + 0.1 : up + 0.1) / 0.3); if (crest > 0 && (neck > 0.2 || head > 0.3) && y > B.neck1[1]) { const [, , A0] = HF.from(...p); const on = crest * (head > 0.5 ? smooth((0.07 - A0) / 0.03) : 1); col = tone(col, C.mane, on); if (ass) { hair = mix(hair, 1, on); comb = tone(comb, [0, 0.9, -0.3], on); } } }
    if (camel) { // Darker, longer wool on the hump, under the neck and on the shoulders.
      const hump = smooth((y - 1.70 + 0.03 * wave) / 0.16) * (1 - neck) * (1 - head), throat = neck * smooth((-n[2] * 0.3 - up + 0.05 + 0.25 * wave) / 0.6) + 0; col = tone(col, C.dark, 0.60 * hump); hair = mix(hair, 1, Math.max(hump, throat * 0.95)); col = tone(col, C.dark, 0.50 * throat); if (throat > 0.3) comb = [0, -1, -0.25]; if (hump > 0.3) comb = [0, 0.35, -1];
      const sh = near([a, y, z], [0.18, 1.45, 0.44], 0.20); hair = mix(hair, 0.85, sh); col = tone(col, C.dark, 0.25 * sh);
    }
    if (goat) { // A brown head and neck and a brown saddle patch on white.
      const cape = smooth((q0 - 0.70 + 0.10 * wave + 0.05 * fine) / 0.10) * (neck + head > 0.1 ? 1 : 0), spot = smooth((0.105 - len((z + 0.20) * 0.8, (y - 0.56) * 1.05, (a - 0.09) * 0.4) + 0.020 * wave * (x < 0 ? 1.4 : 1) + 0.012 * fine) / 0.018); col = tone(col, tone(C.face, C.dark, 0.35 * smooth((up - 0.2) / 0.6)), Math.max(cape, spot * (1 - hind * 0.4))); if (neck > 0.4) hair = 0.8;
    }
    const limb = Math.max(foreleg, hind); if (limb > 0.35 && head < 0.3) {
      const fore = foreleg > hind, high = fore ? B.elbow[1] : B.stifle[1], bend = fore ? B.knee[1] : B.hock[1], inner = smooth((-n[0] * s - 0.1) / 0.5), low = fore ? B.hoofF[1] : B.hoofH[1]; two = smooth((limb - 0.4) / 0.3) * smooth((high + 0.06 * g - y) / (0.12 * g)); comb = [0, -1, two > 0.5 ? -0.12 : -0.5]; hair = mix(hair, horse ? 0.20 : 0.34, two);
      if (horse) { const sock = smooth(((fore ? 0.235 : 0.330) + 0.014 * wave + 0.006 * fine - y) / 0.014); col = tone(col, C.dark, 0.28 * two * (1 - inner)); col = tone(col, C.white, sock); hair = mix(hair, 0.55, smooth((0.05 - Math.abs(y - low + 0.02)) / 0.03) * smooth((-n[2] - 0.1) / 0.4)); }
      if (ass) { col = tone(col, C.belly, 0.75 * inner * two); col = tone(col, C.belly, 0.45 * two * smooth((bend + 0.02 - y) / 0.10)); }
      if (camel) { col = tone(col, C.warm, 0.5 * two); const pad = near([a, y, z], fore ? [B.knee[0], B.knee[1], B.knee[2] + 0.05] : [B.stifle[0], B.stifle[1] - 0.02, B.stifle[2] + 0.09], 0.050); col = tone(col, C.dark, 0.45 * pad); hair *= 1 - 0.7 * pad; }
      if (goat) col = tone(col, C.face, 0.85 * two * smooth((bend - 0.01 + 0.012 * wave - y) / 0.02));
      const top = camel ? 0.040 : goat ? 0.052 * B.limb.u : 0.070 * B.limb.u, nail = camel ? smooth((0.030 - y) / 0.012) * 0.6 + 0.9 * near([a, y, z], [fore ? B.hoofF[0] : B.hoofH[0], 0.03, (fore ? B.hoofF[2] : B.hoofH[2]) + 0.165], 0.020) : smooth((top - y - (goat ? 0 : 0.45 * (z - (fore ? B.hoofF[2] : B.hoofH[2]) - 0.05 * B.limb.u))) / (0.006 * B.limb.u)); col = tone(col, tone(C.hoof, C.black, 0.45 * smooth((0.02 * g - y) / (0.02 * g))), nail); hair = mix(hair, 0, smooth(nail * 2)); wet = 0.35 * nail;
    }
    if (tail > 0.4) { hair = 0.5; comb = [0, -1, 0.05]; two = 1; if (ass || camel) { const q = smooth((B.tail[4][1] + 0.04 * g - y) / (0.10 * g)); col = tone(tone(C.side, C.back, 0.5), C.mane, q); hair = mix(0.35, 1, q); } if (horse) col = C.mane; if (goat) { col = tone(C.white, C.face, 0.0); hair = 1; comb = [0, 1, -0.4]; } }
    if (head > 0.45) {
      const [X, b, A] = HF.from(...p), ax = Math.abs(X), inside = full(p) / k, brow = smooth((n[1] * HF.U[1] + n[2] * HF.U[2] + 0.35 + 0.3 * wave) / 0.7), [l, u, o] = inEye(s)(...p), er = len(l / 1.2, u) / rb, round = o > -rb ? er : 9;
      two = 0; comb = HF.dir(0.35 * s * smooth(ax / 0.05), 0.02, -1); hair = { ghoda: 0.22, gadha: 0.45, oont: 0.36, bakri: 0.45 }[own];
      col = tone(goat ? C.face : C.side, goat ? C.dark : C.face, 0.7 * brow); col = tone(col, goat ? C.face : C.warm, 0.55 * smooth((-b - 0.03) / 0.05));
      if (horse) { col = tone(col, C.white, smooth((0.017 + 0.014 * smooth((0.13 - Math.abs(A - 0.10)) / 0.06) - ax + 0.003 * fine) / 0.005) * smooth((b + 0.01) / 0.02) * smooth((A - 0.045) / 0.012) * smooth((0.400 - A) / 0.012)); col = tone(col, tone(C.face, C.black, 0.45), 0.75 * smooth((A - 0.365 + 0.01 * fine) / 0.040) * (1 - smooth((0.020 - ax) / 0.006) * smooth((0.40 - A) / 0.02))); }
      if (ass) { const muzzle = smooth((A - 0.262 + 0.010 * fine) / 0.030); col = tone(col, C.white, 0.95 * muzzle); col = tone(col, C.white, 0.50 * smooth((1.72 - round + 0.10 * fine) / 0.75)); col = tone(col, tone(C.black, C.side, 0.35), 0.80 * smooth((A - 0.398 - 0.35 * Math.max(0, -b - 0.01)) / 0.016)); hair = mix(hair, 0.22, muzzle); }
      if (camel) { col = tone(col, C.belly, 0.60 * smooth((A - 0.25 + 0.01 * fine) / 0.06)); col = tone(col, C.belly, 0.55 * smooth((2.0 - round) / 0.7)); const crown = smooth((b - 0.060) / 0.03) * smooth((0.07 - A) / 0.05); hair = mix(hair, 1, crown); col = tone(col, C.dark, 0.55 * crown); }
      if (goat) { col = tone(col, C.white, 0.95 * smooth((0.018 + 0.010 * smooth((A - 0.1) / 0.2) - Math.abs(ax - 0.030 - 0.10 * Math.max(0, 0.30 - A)) * 1.5 + 0.002 * fine) / 0.006) * smooth((b + 0.02) / 0.03) * smooth((A - 0.09) / 0.02)); col = tone(col, C.white, 0.95 * smooth((A - 0.290 - 0.006 * fine) / 0.018)); const poll = smooth((b - 0.075) / 0.03) * smooth((0.075 - A) / 0.04) * smooth((0.05 - ax) / 0.02); hair = mix(hair, 1, poll); const pad = smooth((A - 0.366 - 0.30 * Math.max(0, ax - 0.016)) / 0.012) * smooth((b - lips(A)) / 0.01); col = tone(col, C.ear, 0.8 * pad); hair *= 1 - pad; wet = 0.5 * pad; }
      if (!goat) hair = mix(hair, 0.06, smooth((A - 0.36) / 0.04));
      const horn = goat && b > 0.105 - 0.2 * Math.max(0, A) && ax > 0.018 && A < 0.06 && ear < 0.2 && inside > -0.002 && b > 0.112; if (horn) { const ring = Math.sin((b * 1.0 - A * 0.8) * 230); return { color: tone(tone([0.55, 0.47, 0.38], [0.27, 0.21, 0.17], smooth((b - 0.13) / 0.12)), [0.2, 0.15, 0.12], 0.22 * smooth((ring - 0.1) / 0.6)), hair: 0, deep: mix(0.8, 1, deep), one: 0.5, two: 0, comb: [0, 1, 0] }; }
      // Lids: a dark rim, no hair on it.
      if (o > -0.2 * rb) { const m = len(l / e.half, u / (u > 0 ? e.high : e.low)); if (m < 1.32) { const q = smooth((1.27 - m) / 0.10); col = tone(col, C.rim, 0.92 * q); hair = mix(hair, 0.02, q); wet = 0.5 * q; } hair = mix(hair, Math.min(hair, 0.12), smooth((1.45 - er) / 0.2)); }
      gape = [b - lips(A), clamp01((A - corner + 0.002) / 0.030)];
      if (A > corner - 0.004 && A < 0.46) { const d = Math.abs(b - lips(A)); if (inside < -0.0045 && d < 0.02) return { color: tone(C.lip, C.deep, smooth((-inside - 0.0045) / 0.01)), hair: 0, deep: mix(0.45, 1, clamp01((inside + 0.05) / 0.045)), one: 0.6, two: 0, comb: [0, 0, -1], gape }; col = tone(col, C.lip, 0.75 * smooth((0.0070 - d) / 0.0035)); hair = mix(hair, 0.02, smooth((0.012 - d) / 0.005)); }
      if (near([ax, b, A], [mix(D.nostril[0][0], D.nostril[1][0], 0.4), mix(D.nostril[0][1], D.nostril[1][1], 0.4), D.nostril[0][2] - 0.008], 0.022) > 0.3 && inside < -0.0025) { col = tone(col, goat ? C.rim : C.black, 0.9); wet = 0.6; hair = 0; }
      if (ear > 0.5) { const hollow = smooth((-inside - 0.0025) / 0.005), far = smooth((len(p[0] - H(D.ear[0][0] * s, 0, 0)[0], p[1] - H(0, D.ear[0][1], D.ear[0][2])[1], p[2] - H(0, D.ear[0][1], D.ear[0][2])[2]) / k / (ass ? 0.34 : 0.2) - 0.62) / 0.25); comb = goat ? [0.6 * s, -0.8, 0.1] : [0.1 * s, 1, -0.3]; two = 0; col = tone(goat ? C.dark : C.side, goat ? C.dark : C.face, 0.5); if (ass || horse) col = tone(col, C.dark, (ass ? 0.85 : 0.5) * far); hair = ass ? 0.6 : 0.4; col = tone(col, tone(C.ear, C.belly, ass ? 0.55 : 0.3), hollow * (1 - 0.4 * far)); hair = mix(hair, 0.45, hollow); }
    }
    return { color: col.map((v) => v * (1 + 0.045 * wave)), hair: Math.min(1, hair), deep: mix(0.5, 1, smooth(deep * 1.05)), one: wet, two, comb, gape };
  };
  const box = { ghoda: [[-0.36, -0.004, -1.00], [0.36, 2.04, 1.42]], gadha: [[-0.27, -0.004, -0.75], [0.27, 1.62, 1.10]], oont: [[-0.36, -0.004, -0.95], [0.36, 2.20, 1.66]], bakri: [[-0.21, -0.003, -0.52], [0.21, 1.02, 0.66]] }[own], mid = H(0, 0, 0.2), tip = P([0, 0, D.tip]);
  const made = await c.bake({ box, h: quick || { ghoda: 0.0072, gadha: 0.0056, oont: 0.0078, bakri: 0.0036 }[own], tris: Number(process.env.TRIS ?? 4600), far: 1200, mid: 2100, look, soft: 7, big: 2.6 * g, weigh: [0.16, 0.26, 0.05], near: (x, y, z) => { const d = len(x, y - mid[1], z - mid[2]) / k, q = len(Math.abs(x) - e.at[0], y - e.at[1], z - e.at[2]) / k, m = len(x, y - tip[1], z - tip[2]) / k; return [mid, mix(1, 1.9, smooth((0.40 - d) / 0.14)) * mix(1, 1.8, smooth((0.11 - q) / 0.05)) * mix(1, 1.4, smooth((0.12 - m) / 0.05))]; } });
  await write(own, made, { eye: eyeMarks(e), corner: H(0, lips(corner), corner).map(r4), lip: H(0, lips(front + 0.02), front + 0.02).map(r4), nose: P([0, 0, D.tip]).map(r4), brow: H(0, 0.09, 0.11).map(r4), down: B.down, headSize: k, tall: B.chest[1], ears: goat ? 'hang' : 'up', hoof: { front: B.hoofF, hind: B.hoofH }, tail: B.tail, chin: P(D.chin.slice(0, 3)).map(r4), poll: H(0, 0.085, -0.03).map(r4) });
}

const all = { ghoda: () => hoofed(GHODA), oont: () => hoofed(OONT), gadha: () => hoofed(GADHA), bakri: () => hoofed(BAKRI), battakh };
for (const [name, make] of Object.entries(all)) if (!only.length || only.includes(name)) { const t = Date.now(); await make(); console.log(`  ${((Date.now() - t) / 1000).toFixed(1)} s`); }
