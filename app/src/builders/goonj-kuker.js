/**
 * The pressure cooker with its weight, and the gas stove under it, of "Sounds around me" (goonj.js): the shapes of "Things in our kitchen" (rasoighar-bartan.js), copied.
 * The parts that move are fields of the thing. Metres. (kuker: cooker.) Registers nothing.
 */
import { BLACK, BRASS, CAST, GLOSS, MIRROR, PLAIN, SHEET, STEEL, block, casts, dim, mesh, of, rod, set, sheet, spun } from './goonj-dhatu.js';
import { TAU, clamp01, mix, smooth } from './goonj-stuff.js';

const RED = of('#b3301f', 0.35, 0, GLOSS), WHITE = of('#eee9dc', 0.4, 0, GLOSS), HOLE = of('#0a0908', 0.9, 0, PLAIN);
const thing = (name) => { const g = new THREE.Group(); g.name = `goonj-${name}`; return g; };
/** A soft line of points: each [r, y, open]. */
const curve = (pts, n, own) => { const c = new THREE.CatmullRomCurve3(pts.map(([r, y, s = 1]) => new THREE.Vector3(r, y, s)), false, 'centripetal'); return Array.from({ length: n + 1 }, (_, i) => { const p = c.getPoint(i / n); return own ? [Math.max(0.0008, p.x), p.y, clamp01(p.z), own] : [Math.max(0.0008, p.x), p.y, clamp01(p.z)]; }); };

/* ------------------------------------------------------------------ the gas stove -- */
/** `big`: how much wider its burners are than those of a small stove. */
export const STOVE = { wide: 0.62, deep: 0.34, top: 0.083, rest: 0.119, big: 1.18, burners: [-0.165, 0.085], at: -0.012, knobs: [[0.266, -0.078], [0.266, 0.060]] };
export function makeStove(stuff) {
  const g = thing('stove'), P = [], { wide: w, deep: d, top, rest, burners, at } = STOVE, near = (x, z) => Math.min(...burners.map((b) => Math.hypot(x - b, z - at)));
  // The body: a steel tray with a rolled edge, a lower front with the knobs.
  P.push(set(dim(block(w, 0.05, d, 0.014, SHEET), (x, y) => 0.35 + 0.65 * clamp01((y + 0.03) / 0.03)), { at: [0, top - 0.029, 0] }));
  P.push(sheet(12, 24, (u, v) => { const x = mix(-w / 2 + 0.012, w / 2 - 0.012, v), z = mix(-d / 2 + 0.012, d / 2 - 0.012, u), r = near(x, z) / STOVE.big, e = Math.min(x + w / 2, w / 2 - x, z + d / 2, d / 2 - z) - 0.012; return [x, top - 0.0035 + 0.0035 * smooth(1 - e / 0.012) - 0.003 * smooth((0.1 - r) / 0.012), z, 0.55 + 0.45 * smooth((r - 0.03) / 0.09)]; }, STEEL, { flip: true, lay: (u, v, p) => [p[0], p[2]] }));
  P.push(set(block(w * 0.93, 0.036, 0.012, 0.005, of('#16181b', 0.12, 0, GLOSS)), { at: [0, top - 0.03, d / 2] })); for (const x of [-1, 1]) for (const z of [-1, 1]) P.push(set(spun([[0.012, 0, 0.3], [0.014, 0.004, 0.4], [0.013, 0.03, 0.3]], of('#151515', 0.8), { round: 12 }), { at: [x * (w / 2 - 0.045), 0, z * (d / 2 - 0.04)] }));
  for (const b of burners) {
    const N = [];
    // Bowl, brass burner with its holes, the black rest with five arms.
    N.push(spun([[0.072, top - 0.004, 0.55], [0.076, top + 0.001, 0.8], [0.081, top + 0.0025, 1], [0.086, top + 0.001, 0.9], [0.089, top - 0.003, 0.7]], MIRROR, { round: 36 })); N.push(spun([[0.02, top - 0.004, 0.3], [0.036, top - 0.002, 0.35], [0.037, top + 0.004, 0.5], [0.029, top + 0.006, 0.5], [0.029, top + 0.006, 0.5], [0.031, top + 0.011, 0.7]], CAST, { round: 22 }));
    N.push(spun([[0.031, top + 0.0105, 0.6], [0.0335, top + 0.012, 0.8], [0.0335, top + 0.019, 0.95], [0.0315, top + 0.0215, 1], [0.022, top + 0.0225, 1], [0.0205, top + 0.0205, 0.8], [0.011, top + 0.0205, 0.8], [0.009, top + 0.0235, 1], [0.001, top + 0.0245, 1]], BRASS, { round: 26 }));
    for (let i = 0; i < 26; i += 1) { const a = (i / 26) * TAU; N.push(set(block(0.0026, 0.004, 0.0016, 0, HOLE), { at: [Math.sin(a) * 0.0334, top + 0.0155, Math.cos(a) * 0.0334], turn: [0, a, 0] })); }
    N.push(spun([[0.079, top + 0.013, 0.6], [0.084, top + 0.0135, 0.8], [0.0855, top + 0.017, 1], [0.083, top + 0.0195, 1], [0.079, top + 0.0195, 0.9], [0.0775, top + 0.0165, 0.6], [0.079, top + 0.013, 0.6]], CAST, { round: 32 }));
    for (let i = 0; i < 5; i += 1) { const a = (i / 5) * TAU + 0.3; N.push(set(rod([[0, top + 0.001, 0.088], [0, top + 0.016, 0.086], [0, rest - 0.012, 0.089], [0, rest - 0.0035, 0.083], [0, rest - 0.0035, 0.066], [0, rest - 0.0045, 0.044]], (k) => 0.0038 - 0.0008 * k, CAST, { round: 5, steps: 8, tension: 0.3 }), { turn: [0, a, 0] })); }
    P.push(set(N, { at: [b, 0, at], size: [STOVE.big, 1, STOVE.big] }));
  }
  const body = mesh(stuff, P); g.add(body);
  // Knobs: black, with a grip and a white mark, on the right end of its top, where nobody has to reach over a flame.
  const K = [spun([[0.0215, 0, 0.5], [0.022, 0.003, 0.9], [0.021, 0.005, 0.9], [0.021, 0.005, 0.8], [0.0185, 0.007, 0.9], [0.0175, 0.017, 1], [0.0155, 0.0195, 1], [0.001, 0.02, 1]], BLACK, { round: 20 }), set(block(0.0085, 0.013, 0.036, 0.004, BLACK, { grain: 2 }), { at: [0, 0.0235, 0] }), set(block(0.0022, 0.0015, 0.012, 0.0006, WHITE, { grain: 2 }), { at: [0, 0.0302, 0.0095] }), spun([[0.0215, 0, 0.6], [0.0245, 0.0005, 0.9], [0.0245, 0.002, 1], [0.0215, 0.0025, 1]], MIRROR, { round: 20 })];
  g.knobs = STOVE.knobs.map(([x, z]) => { const m = mesh(stuff, K); m.position.set(x, top - 0.0025, z); m.scale.setScalar(1.12); g.add(m); return m; }); g.body = body; casts(g, set(block(w - 0.01, 0.045, d - 0.01, 0, SHEET), { at: [0, top - 0.03, 0] }), burners.map((b) => set(spun([[0.094, top + 0.014], [0.098, top + 0.018]], CAST, { round: 16 }), { at: [b, 0, at] })), STOVE.knobs.map(([x, z]) => set(block(0.03, 0.026, 0.03, 0, BLACK), { at: [x, top + 0.013, z] }))); return g;
}

/* ------------------------------------------------------------------ the pressure cooker -- */
/** How much larger the cooker stands in the kitchen than it is drawn here: the large one, for the whole family. */
export const COOKER = 1.36;
/** Its long handles point to +x. `lid`: lifts off; `weight`: the whistle on top of it. */
export function makeCooker(stuff) {
  const g = thing('cooker'), P = [], L = [], W = [];
  P.push(spun([[0.001, 0.0005, 0.3], [0.074, 0.0005, 0.3], [0.0785, 0.002, 0.4], [0.0795, 0.006, 0.6], [0.0785, 0.0085, 0.6], [0.0785, 0.0085, 0.6], ...curve([[0.0835, 0.0105, 0.7], [0.0925, 0.0175, 0.85], [0.0965, 0.031, 1], [0.0975, 0.055, 1], [0.0972, 0.085, 1], [0.096, 0.104, 0.75]], 8), [0.096, 0.104, 0.6], [0.0985, 0.107, 0.6], [0.1, 0.112, 0.7], [0.0985, 0.1165, 0.8], [0.0945, 0.1165, 0.7], [0.093, 0.11, 0.6], [0.0925, 0.05, 0.35], [0.0885, 0.016, 0.3], [0.076, 0.009, 0.3], [0.001, 0.009, 0.3]], STEEL, { round: 38 }));
  // A line of brighter steel round the belly, and the short grip opposite the handle.
  P.push(spun([[0.0975, 0.0565, 0.7], [0.0987, 0.058, 1], [0.0987, 0.0605, 1], [0.0975, 0.062, 0.8]], MIRROR, { round: 38 }));
  const bake = (x0, x1, y, r, drop) => rod([[x0, y, 0], [mix(x0, x1, 0.25), y + 0.001, 0], [mix(x0, x1, 0.6), y - drop * 0.4, 0], [x1, y - drop, 0]], (k) => r * (0.72 + 0.4 * Math.sin(Math.PI * clamp01(0.14 + 0.74 * k)) - 0.55 * smooth((k - 0.93) / 0.07)), BLACK, { round: 11, steps: 12, flat: 1.3 });
  P.push(set(block(0.03, 0.02, 0.03, 0.004, SHEET), { at: [0.104, 0.084, 0] }), bake(0.112, 0.245, 0.082, 0.0088, 0.003)); P.push(set(block(0.016, 0.016, 0.05, 0.004, SHEET), { at: [-0.1, 0.086, 0] }), rod([[-0.1, 0.086, -0.024], [-0.128, 0.087, -0.03], [-0.137, 0.087, 0], [-0.128, 0.087, 0.03], [-0.1, 0.086, 0.024]], 0.0078, BLACK, { round: 8, steps: 13, flat: 1.1 }));
  g.body = mesh(stuff, P); g.add(g.body);
  L.push(spun([[0.1, 0.1085, 0.4], [0.1035, 0.1085, 0.5], [0.1052, 0.111, 0.8], [0.1052, 0.121, 1], ...curve([[0.1045, 0.126, 1], [0.1015, 0.1305, 1], [0.096, 0.1325, 0.95]], 6), [0.096, 0.1325, 0.8], [0.0925, 0.1315, 0.7], [0.09, 0.133, 0.85], ...curve([[0.087, 0.1365, 1], [0.074, 0.1445, 1], [0.052, 0.151, 1], [0.026, 0.1542, 1], [0.001, 0.155, 1]], 9)], MIRROR, { round: 38 })); L.push(spun([[0.001, 0.1535, 0.3], [0.05, 0.1495, 0.3], [0.09, 0.131, 0.3], [0.1035, 0.1215, 0.3], [0.1035, 0.1085, 0.3]].reverse(), STEEL, { round: 40 }));
  L.push(set(block(0.034, 0.013, 0.03, 0.004, SHEET), { at: [0.102, 0.131, 0], turn: [0, 0, -0.25] }), bake(0.112, 0.252, 0.1235, 0.0092, 0.012), set(block(0.022, 0.005, 0.013, 0.002, RED), { at: [0.145, 0.1375, 0], turn: [0, 0, -0.03] }));
  // The safety valve and the pipe the weight sits on.
  L.push(set(spun([[0.011, 0, 0.5], [0.011, 0.003, 0.9], [0.0075, 0.0045, 0.9], [0.0075, 0.0085, 1], [0.0045, 0.01, 1], [0.001, 0.0103, 1]], BRASS, { round: 18 }), { at: [0.03, 0.1525, 0.036], turn: [0.09, 0, -0.08] })); L.push(spun([[0.013, 0.1535, 0.5], [0.0125, 0.158, 0.9], [0.0075, 0.16, 0.8], [0.005, 0.161, 0.7], [0.0048, 0.174, 0.8], [0.001, 0.1745, 0.9]], STEEL, { round: 20 }));
  g.lid = mesh(stuff, L); g.add(g.lid);
  W.push(spun([[0.006, 0, 0.3], [0.0112, 0, 0.5], [0.0125, 0.0015, 0.9], [0.0125, 0.0125, 1], [0.0112, 0.0145, 0.8], [0.0112, 0.0145, 0.7], [0.0105, 0.0165, 0.7], [0.0112, 0.0185, 0.8], [0.0142, 0.0195, 0.9], [0.0148, 0.022, 1], [0.0148, 0.0345, 1], [0.0132, 0.0375, 1], [0.001, 0.0385, 1]], STEEL, { round: 26 }), spun([[0.0149, 0.0215, 0.9], [0.0156, 0.0225, 1], [0.0156, 0.0335, 1], [0.0143, 0.0372, 1], [0.009, 0.0388, 1], [0.001, 0.0392, 1]], BLACK, { round: 26 }));
  g.weight = mesh(stuff, W); g.weight.position.y = 0.1635; g.lid.add(g.weight); casts(g.weight, spun([[0.011, 0.002], [0.013, 0.036], [0.001, 0.037]], STEEL, { round: 8 })); { const w = g.weight; g.lid.remove(w); casts(g.lid, spun([[0.1, 0.112], [0.1, 0.127], [0.07, 0.143], [0.001, 0.15]], STEEL, { round: 16 }), set(block(0.13, 0.016, 0.02, 0, BLACK), { at: [0.18, 0.12, 0] })); g.lid.add(w); } casts(g.body, spun([[0.001, 0.003], [0.077, 0.003], [0.093, 0.025], [0.094, 0.112]], STEEL, { round: 16 }), set(block(0.13, 0.015, 0.018, 0, BLACK), { at: [0.18, 0.081, 0] }), set(block(0.035, 0.014, 0.05, 0, BLACK), { at: [-0.117, 0.086, 0] })); return g;
}

