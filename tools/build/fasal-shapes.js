// Knead the three friends of "The Little Red Hen" and write them down as numbers:
//   node tools/build/fasal-shapes.js [cat|dog|duck]     writes app/src/builders/fasal-<name>-shape.js
//
// Every shape is our own, made here out of round pieces (tools/build/fasal-clay.js); no model of anybody else is in it.
// An animal looks along +z and its left side is +x; its feet are at 0. Measures are metres of the farm yard, where the hen is one
// and a half metres high. They are kneaded standing at ease; how they lie, sit and run is in app/src/builders/fasal-chaupaya.js.
// What the numbers are, corner by corner: place (3 x 16 bit in its box), direction, colour, own (hair, depth, wet, does the
// hair lie down a leg), lie of the hair, four bones and their shares; then the triangles. app/src/builders/fasal-dhancha.js reads them.
import fs from 'node:fs/promises';
import { Clay, ball, clamp01, drop, hex, leaf, mix, smooth, tone } from './fasal-clay.js';

const only = process.argv.slice(2), OUT = new URL('../../app/src/builders/', import.meta.url), SIDES = [['L', 1], ['R', -1]], flip = (p, s) => [p[0] * s, ...p.slice(1)], round = (l) => l.map((v) => Math.round(v * 1e4) / 1e4);
async function write(name, title, made) {
  const { data, off, ...rest } = made, text = `/** ${title}: its shape as numbers. WRITTEN BY tools/build/fasal-shapes.js: change the shape there, not here. Registers nothing. */\nexport const ${name.toUpperCase()} = ${JSON.stringify(rest)};\n${name.toUpperCase()}.data = '${data}';\n`; void off; await fs.writeFile(new URL(`fasal-${name}-shape.js`, OUT), text); console.log(name, made.corners, 'corners', made.faces, 'faces', Math.round(text.length / 1024), 'KB');
}
/** Where a look along `-dir` from outside meets the skin; an eye of radius `r` is set there, so deep that `out` of it stands out. */
function eyeAt(clay, near, dir, r, out) { const l = Math.hypot(...dir), d = dir.map((v) => v / l); let t = 0.5; for (let i = 0; i < 120; i += 1) { const p = near.map((v, c) => v + d[c] * t), e = clay.field(...p); if (e < 0.0005) break; t -= e * 0.7; } return near.map((v, c) => v + d[c] * (t - r * (1 - out))); }
/** A soft way through points of a leaf. */
const line = (l, n = 4) => { const out = []; for (let i = 0; i < l.length - 1; i += 1) for (let q = 0; q < n; q += 1) { const t = q / n, p0 = l[Math.max(0, i - 1)], p1 = l[i], p2 = l[i + 1], p3 = l[Math.min(l.length - 1, i + 2)]; out.push(p1.map((v, k) => 0.5 * (2 * v + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * v + 4 * p2[k] - p3[k]) * t * t + (3 * v - p0[k] - 3 * p2[k] + p3[k]) * t ** 3))); } out.push(l.at(-1)); return out; };
const paint = (list) => Object.fromEntries(Object.entries(list).map(([k, v]) => [k, hex(v)]));
/** The share of the bones whose name fits. */
const share = (w) => (re) => Object.entries(w).reduce((s, [k, v]) => s + (re.test(k) ? v : 0), 0);
/** What the skin would be without anything cut away. */
const whole = (c) => (p) => { const was = c.cuts, own = c.groups.map((g) => g.cuts); c.cuts = []; for (const g of c.groups) g.cuts = []; const d = c.field(...p); c.cuts = was; c.groups.forEach((g, i) => { g.cuts = own[i]; }); return d; };

/**
 * Four legs. `fore`, `hind`: { from, mid, end, ball, r: [four radii], paw: [half width, height, length] }, all for the left side.
 * Each has four bones: arm, fore, paw, toe; and thigh, shank, foot, step.
 */
function legs(c, { fore, hind }) {
  for (const [n, s] of SIDES) for (const [names, base, q, back] of [[['arm', 'fore', 'paw', 'toe'], 'chest', fore, 0], [['thigh', 'shank', 'foot', 'step'], 'hips', hind, 1]]) {
    const f = (p) => flip(p, s), [a, b, d, e] = names.map((v) => `${v}${n}`), { from, mid, end, ball: sole, r, paw } = q, toeAt = [sole[0], sole[1] * 0.75, sole[2] + paw[2] * 0.3];
    c.bone(a, base, f(from)).bone(b, a, f(mid)).bone(d, b, f(end)).bone(e, d, f(toeAt));
    c.lump(0.04).add(drop(f(from), f(mid), r[0], r[1]), a, 0.04).add(drop(f(mid), f(end), r[1] * 0.96, r[2]), b, 0.035).add(ball(f(end), r[2] * 1.06), { [b]: 0.5, [d]: 0.5 }, 0.03).add(drop(f(end), f(sole), r[2], r[3]), d, 0.03).add(ball(f([sole[0], paw[1] * 0.9, sole[2] + paw[2] * 0.12]), [paw[0], paw[1] * 0.92, paw[2] * 0.72]), d, 0.03); void back;
    for (const [x0, x1, z] of [[-0.62, -0.7, 0.66], [-0.22, -0.25, 0.92], [0.22, 0.25, 0.92], [0.62, 0.7, 0.66]]) c.add(drop(f([sole[0] + x0 * paw[0], paw[1] * 0.8, sole[2] + paw[2] * 0.1]), f([sole[0] + x1 * paw[0], paw[1] * 0.6, sole[2] + paw[2] * z]), paw[1] * 0.56, paw[1] * 0.5), e, 0.01);
  }
}
/** A tail of six bones straight back from `at`; `r`: its radius at each joint. */
function tailOf(c, at, step, r) { const T = (k) => [0, at[1] + step[1] * k, at[2] + step[2] * k]; for (let i = 0; i < 6; i += 1) c.bone(`tail${i + 1}`, i ? `tail${i}` : 'hips', T(i)); c.lump(0.04); for (let i = 0; i < 6; i += 1) c.add(drop(T(i), T(i + 1), r[i], r[i + 1]), `tail${i + 1}`, 0.03); }

/* ----------------------------------------------------------------- the cat -- */

/** The house cat of the cot: a marmalade tabby, round, soft and well fed. */
async function cat() {
  const c = new Clay(), LIP = 0.604, lipAt = (x) => LIP - 0.012 * Math.sin(Math.PI * clamp01(Math.abs(x) / 0.062)) + 0.012 * smooth((Math.abs(x) - 0.03) / 0.03);
  /** Whatever lies under the line of the mouth goes with the jaw. */
  const under = (x, y, z) => { const k = y < lipAt(x) ? smooth((z - 0.53) / 0.05) : 0; return { head: 1 - k, jaw: k }; };
  c.bone('hips', null, [0, 0.42, -0.27]).bone('waist', 'hips', [0, 0.42, -0.08]).bone('chest', 'waist', [0, 0.42, 0.12]).bone('belly', 'waist', [0, 0.3, -0.06]).bone('neck', 'chest', [0, 0.5, 0.28]).bone('head', 'neck', [0, 0.6, 0.38]).bone('jaw', 'head', [0, 0.612, 0.52]);
  const trunk = (x, y, z) => { const k = smooth((z + 0.26) / 0.18), q = smooth((z + 0.02) / 0.18); return { hips: 1 - k, waist: k * (1 - q), chest: k * q }; };
  c.lump(0).add(ball([0, 0.375, 0.17], [0.155, 0.17, 0.2]), 'chest').add(ball([0, 0.375, -0.05], [0.172, 0.165, 0.25]), trunk, 0.1).add(ball([0, 0.375, -0.28], [0.168, 0.175, 0.18]), 'hips', 0.1).add(ball([0, 0.285, -0.05], [0.158, 0.115, 0.22]), 'belly', 0.1, { reach: 0.05 })
    .add(drop([0, 0.45, 0.22], [0, 0.6, 0.38], 0.135, 0.12), (x, y, z) => { const k = clamp01((y - 0.45 + (z - 0.22)) / 0.31); return { chest: 1 - smooth(k * 2), neck: smooth(k * 2) }; }, 0.1);
  // A round head: full cheeks, a short soft nose, two round pads for the whiskers, a small chin.
  c.add(ball([0, 0.665, 0.43], [0.185, 0.16, 0.16]), 'head', 0.06).add(ball([0, 0.735, 0.425], [0.148, 0.1, 0.13]), 'head', 0.08);
  for (const [, s] of SIDES) c.add(ball(flip([0.112, 0.625, 0.455], s), [0.092, 0.085, 0.095]), 'head', 0.07);
  c.add(drop([0, 0.7, 0.54], [0, 0.648, 0.606], 0.05, 0.03), 'head', 0.05).add(ball([0, 0.622, 0.565], [0.075, 0.05, 0.055]), under, 0.05).add(ball([0, 0.578, 0.572], [0.046, 0.03, 0.04]), 'jaw', 0.03, { reach: 0.012 });
  for (const [, s] of SIDES) c.add(ball(flip([0.036, 0.622, 0.596], s), [0.043, 0.034, 0.034]), under, 0.018, { reach: 0.012 });
  c.lump(0.012).add(ball([0, 0.652, 0.628], [0.021, 0.0135, 0.014]), 'head', 0.01, { reach: 0.008, tag: 'nose' }).add(ball([0, 0.6435, 0.627], [0.012, 0.011, 0.011]), 'head', 0.01, { reach: 0.008, tag: 'nose' });
  // Broad ears, wide apart, open to the front, their tips round.
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s), E = [[0.088, 0.765, 0.4, 0.094, 0.036], [0.116, 0.825, 0.404, 0.086, 0.024], [0.138, 0.876, 0.402, 0.062, 0.018], [0.15, 0.902, 0.4, 0.036, 0.014]], side = f([0.94, -0.18, -0.3]); c.bone(`ear${n}`, 'head', f([0.1, 0.785, 0.4]));
    c.lump(0.04).add(leaf(line(E).map(f), side), `ear${n}`, 0.02, { reach: 0.03 }); c.cut(leaf(line(E.map(([x, y, z, w, t], i) => [x + 0.006, y + (i ? 0.002 : 0.034) - (i === 3 ? 0.02 : 0), z + 0.021, w * (i ? 0.7 : 0.5), t * 0.95])).map(f), side), 0.012, { tag: 'ear' });
  }
  legs(c, { fore: { from: [0.095, 0.37, 0.2], mid: [0.108, 0.235, 0.115], end: [0.098, 0.095, 0.175], ball: [0.098, 0.036, 0.2], r: [0.074, 0.055, 0.042, 0.042], paw: [0.054, 0.042, 0.075] }, hind: { from: [0.095, 0.39, -0.29], mid: [0.128, 0.245, -0.17], end: [0.112, 0.115, -0.345], ball: [0.112, 0.036, -0.3], r: [0.12, 0.08, 0.038, 0.038], paw: [0.05, 0.04, 0.08] } });
  tailOf(c, [0, 0.46, -0.42], [0, 0.012, -0.1], [0.05, 0.05, 0.05, 0.05, 0.048, 0.042, 0.022]);
  const R = 0.052, eyes = SIDES.map(([, s]) => eyeAt(c, [0.08 * s, 0.682, 0.44], [0.3 * s, 0.04, 0.95], R, 0.3));
  c.cut((x, y, z) => Math.max(Math.abs(y - lipAt(x)) - 0.0042, 0.548 - z, Math.abs(x) - 0.058), 0.004, { all: true }).cut(drop([0, 0.64, 0.642], [0, 0.606, 0.634], 0.003), 0.006, { all: true }); for (const e of eyes) c.cut(ball(e, R * 0.97), 0.012, { all: true });
  const plain = whole(c), C = paint({ base: '#e2a354', warm: '#efbb74', back: '#cf8a3c', cream: '#fbeed6', white: '#fffaf0', pink: '#e79a90', nose: '#d9776e', line: '#6b3218', inner: '#7a2f2a' });
  const look = ([x, y, z], n, w, deep) => {
    const has = share(w), head = has(/^(head|jaw|ear)/), ear = has(/^ear/), arm = has(/^(arm|fore|paw|toe)/), hind = has(/^(thigh|shank|foot|step)/), tail = has(/^tail/), a = Math.abs(x), s = x < 0 ? -1 : 1, up = n[1], inside = plain([x, y, z]), wave = Math.sin(y * 23 + 1.3) + 0.6 * Math.sin(y * 41 + z * 9);
    if (head > 0.5 && z > 0.55 && a < 0.06 && Math.abs(y - lipAt(x)) < 0.02 && inside < -0.005) return { color: tone(C.line, C.inner, smooth((-inside - 0.005) / 0.01)), hair: 0, deep: 0.8, one: 0.4, two: 0, comb: [0, 0, -1] };
    if (z > 0.624 && a < 0.026 && y > 0.634 && y < 0.67 && head > 0.5) return { color: tone(C.nose, C.pink, smooth((up + 0.2) / 0.8)), hair: 0, deep: 1, one: 0.75, two: 0, comb: [0, -1, 0] };
    let col = tone(C.base, C.back, smooth((up - 0.1) / 0.8)), hair = 0.62, comb = [0, -0.25, -1], two = 0; col = tone(col, C.warm, 0.8 * smooth((-up + 0.3) / 0.6));
    if (head < 0.5 && tail < 0.4) {
      // Cream below. (Her ribbons are drawn by the coat itself: fasal-chaupaya.js.)
      col = tone(col, C.cream, smooth((-up - 0.25) / 0.35)); const bib = smooth((z - 0.27 + 0.02 * wave - a * 0.35) / 0.05) * smooth((0.58 - y) / 0.05); col = tone(col, C.cream, bib); hair = mix(hair, 0.95, Math.max(bib, smooth((-up - 0.2) / 0.4))); if (bib > 0.4) comb = [0, -1, 0.1];
    }
    if (arm > 0.35 || hind > 0.35) { const k = Math.max(arm, hind); two = smooth((k - 0.35) / 0.35); comb = [0, -1, -0.15]; hair = mix(hair, 0.42, two); col = tone(col, tone(C.base, C.warm, 0.4), 0.94 * two); const sock = smooth((0.09 + 0.008 * wave - y) / 0.022); col = tone(col, C.white, sock); hair = mix(hair, 0.3, smooth((0.07 - y) / 0.03)); }
    if (tail > 0.4) { comb = [0, 0.1, -1]; hair = 0.85; const k = clamp01((-z - 0.42) / 0.62); void k; col = tone(C.warm, C.back, smooth((up + 0.4) / 1)); }
    if (head > 0.5 && ear < 0.5) {
      comb = z > 0.5 ? [0.55 * s, 0.2, -0.8] : [0.5 * s, 0.1, -1]; hair = mix(0.38, 0.12, smooth((z - 0.56) / 0.04)); const cheek = smooth((a - 0.11) / 0.05) * smooth((0.7 - y) / 0.05); hair = mix(hair, 0.95, cheek); if (cheek > 0.4) comb = [0.75 * s, -0.55, -0.35];
      col = tone(C.base, C.back, 0.5 * smooth((y - 0.74) / 0.08)); col = tone(col, C.warm, 0.7 * smooth((z - 0.5) / 0.05) * smooth((0.72 - y) / 0.05));
      const e = eyes[s > 0 ? 0 : 1], r = Math.hypot(x - e[0], y - e[1], z - e[2]); col = tone(col, C.cream, 0.8 * smooth((0.075 - r) / 0.012)); col = tone(col, C.line, 0.85 * smooth((R + 0.0075 - r) / 0.005)); hair = mix(hair, 0.03, smooth((R + 0.016 - r) / 0.01));
      const muzzle = smooth((0.079 - Math.hypot(a - 0.022, (y - 0.612) * 1.1, (z - 0.6) * 0.7)) / 0.016); col = tone(col, C.white, muzzle); if (y < 0.6) { const k = smooth((0.602 - y) / 0.02) * smooth((z - 0.4) / 0.06); col = tone(col, C.white, k); if (z < 0.56) { hair = mix(hair, 0.9, k); comb = [0, -1, 0.1]; } }
      if (z > 0.575) { const d = Math.abs(y - lipAt(x)); if (a < 0.064) { col = tone(col, C.line, 0.85 * smooth((0.0068 - d) / 0.003)); hair = mix(hair, 0.02, smooth((0.012 - d) / 0.005)); } if (a < 0.008 && y > 0.6 && y < 0.642) col = tone(col, C.line, 0.7 * smooth((0.0052 - a) / 0.003)); for (const [px, py] of [[0.034, 0.63], [0.05, 0.62], [0.036, 0.612]]) col = tone(col, C.line, 0.5 * smooth((0.0046 - Math.hypot(a - px, y - py)) / 0.002)); }
    }
    if (ear >= 0.5) { comb = [0.2 * s, 1, 0]; two = 1; if (inside < -0.004) { col = tone(C.pink, C.cream, 0.45 * smooth((0.8 - y) / 0.05) + 0.15); hair = 0.12; } else { col = tone(C.base, C.back, 0.6); hair = 0.16; } }
    return { color: col, hair, deep: mix(0.66, 1, smooth(deep * 1.05)), one: 0, two, comb };
  };
  const made = await c.bake({ box: [[-0.24, -0.006, -1.06], [0.24, 0.985, 0.68]], h: 0.0068, tris: Number(process.env.TRIS ?? 2700), look, soft: 6, weigh: [0.14, 0.24, 0.05], near: (x, y, z) => [[0, 0.65, 0.5], mix(1, 2.2, smooth((z - 0.36) / 0.12) * smooth((y - 0.52) / 0.06))] });
  made.marks = { eyes: eyes.map(round), eye: R, nose: [0, 0.65, 0.64], pad: [0.05, 0.618, 0.62] }; await write('cat', 'The tabby cat of "The Little Red Hen" (fasal.js)', made);
}

/* ----------------------------------------------------------------- the dog -- */

/** The brown dog under the tree: a big soft fellow with folded ears and loose lips. */
async function dog() {
  const c = new Clay(), CORNER = 0.582, lipAt = (z, x = 0.03) => 0.667 + 0.022 * clamp01((0.645 - z) / 0.063) ** 1.6 - 0.014 * Math.sin(Math.PI * clamp01(Math.abs(x) / 0.06)) * smooth((z - 0.6) / 0.05);
  const under = (x, y, z) => { const k = y < lipAt(z, x) ? smooth((z - 0.5) / 0.06) : 0; return { head: 1 - k, jaw: k }; };
  c.bone('hips', null, [0, 0.5, -0.33]).bone('waist', 'hips', [0, 0.5, -0.1]).bone('chest', 'waist', [0, 0.5, 0.14]).bone('belly', 'waist', [0, 0.36, -0.06]).bone('neck', 'chest', [0, 0.58, 0.3]).bone('head', 'neck', [0, 0.72, 0.42]).bone('jaw', 'head', [0, 0.69, 0.52]);
  const trunk = (x, y, z) => { const k = smooth((z + 0.3) / 0.2), q = smooth((z + 0.02) / 0.2); return { hips: 1 - k, waist: k * (1 - q), chest: k * q }; };
  c.lump(0).add(ball([0, 0.455, 0.19], [0.172, 0.21, 0.23]), 'chest').add(ball([0, 0.47, -0.06], [0.168, 0.17, 0.27]), trunk, 0.1).add(ball([0, 0.48, -0.33], [0.158, 0.17, 0.18]), 'hips', 0.1).add(ball([0, 0.38, -0.05], [0.145, 0.1, 0.22]), 'belly', 0.1, { reach: 0.05 })
    .add(drop([0, 0.54, 0.25], [0, 0.71, 0.41], 0.155, 0.128), (x, y, z) => { const k = clamp01((y - 0.54 + (z - 0.25)) / 0.33); return { chest: 1 - smooth(k * 2), neck: smooth(k * 2) }; }, 0.1);
  // Head: a broad round skull, a soft step to a round, full muzzle, lips that hang a little.
  c.add(ball([0, 0.775, 0.45], [0.168, 0.145, 0.165]), 'head', 0.06).add(ball([0, 0.85, 0.455], [0.125, 0.082, 0.115]), 'head', 0.08).add(drop([0, 0.732, 0.55], [0, 0.718, 0.655], 0.092, 0.062), under, 0.06);
  for (const [, s] of SIDES) c.add(ball(flip([0.04, 0.692, 0.648], s), [0.05, 0.048, 0.062]), under, 0.035, { reach: 0.016 }).add(ball(flip([0.092, 0.71, 0.5], s), [0.085, 0.085, 0.09]), 'head', 0.07).add(ball(flip([0.05, 0.835, 0.575], s), [0.036, 0.02, 0.028]), 'head', 0.05);
  c.lump(0.016).add(drop([0, 0.648, 0.53], [0, 0.65, 0.635], 0.054, 0.036), 'jaw', 0.03, { reach: 0.014 });
  c.lump(0.01).add(ball([0, 0.751, 0.71], [0.037, 0.027, 0.028]), 'head', 0.01, { reach: 0.01, tag: 'nose' }).add(ball([0, 0.734, 0.712], [0.022, 0.019, 0.021]), 'head', 0.016, { reach: 0.01, tag: 'nose' });
  // Ears that fold over and hang beside his cheeks.
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s), E = [[0.105, 0.852, 0.41, 0.05, 0.03], [0.158, 0.862, 0.42, 0.068, 0.024], [0.196, 0.83, 0.436, 0.084, 0.019], [0.214, 0.77, 0.458, 0.09, 0.0165], [0.212, 0.7, 0.47, 0.072, 0.015], [0.205, 0.65, 0.476, 0.036, 0.013]]; c.bone(`ear${n}`, 'head', f([0.12, 0.865, 0.42])).bone(`tip${n}`, `ear${n}`, f([0.206, 0.8, 0.45]));
    c.lump(0.035).add(leaf(line(E).map(f), f([-0.12, 0.12, 1])), (x, y) => { const k = smooth((0.84 - y) / 0.1); return { [`ear${n}`]: 1 - k, [`tip${n}`]: k }; }, 0.02, { reach: 0.03 });
  }
  legs(c, { fore: { from: [0.112, 0.45, 0.235], mid: [0.125, 0.29, 0.13], end: [0.115, 0.115, 0.2], ball: [0.115, 0.043, 0.23], r: [0.088, 0.066, 0.05, 0.05], paw: [0.066, 0.05, 0.092] }, hind: { from: [0.1, 0.47, -0.35], mid: [0.14, 0.295, -0.2], end: [0.122, 0.14, -0.415], ball: [0.122, 0.043, -0.36], r: [0.13, 0.086, 0.044, 0.045], paw: [0.061, 0.048, 0.095] } });
  tailOf(c, [0, 0.55, -0.48], [0, 0.03, -0.085], [0.052, 0.05, 0.05, 0.05, 0.046, 0.036, 0.016]);
  const R = 0.05, eyes = SIDES.map(([, s]) => eyeAt(c, [0.08 * s, 0.792, 0.45], [0.34 * s, 0.05, 0.94], R, 0.3));
  c.cut((x, y, z) => Math.max(Math.abs(y - lipAt(z, x)) - 0.0045 * Math.sqrt(clamp01((z - CORNER) / 0.03)), CORNER - z, Math.abs(x) - 0.11), 0.005, { all: true }).cut(drop([0, 0.722, 0.732], [0, 0.672, 0.708], 0.003), 0.007, { all: true }); for (const e of eyes) c.cut(ball(e, R * 0.97), 0.012, { all: true });
  for (const [, s] of SIDES) c.cut(drop(flip([0.017, 0.748, 0.738], s), flip([0.034, 0.74, 0.725], s), 0.0078, 0.0042), 0.004, { all: true });
  const plain = whole(c), C = paint({ base: '#97633a', warm: '#b57e4a', back: '#7a4a29', ear: '#643a20', cream: '#f2dfc0', white: '#fcf4e4', black: '#191210', lip: '#3a2119', inner: '#6e2a26', pink: '#c98a7a' });
  const look = ([x, y, z], n, w, deep) => {
    const has = share(w), head = has(/^(head|jaw|ear|tip)/), ear = has(/^(ear|tip)/), arm = has(/^(arm|fore|paw|toe)/), hind = has(/^(thigh|shank|foot|step)/), tail = has(/^tail/), a = Math.abs(x), s = x < 0 ? -1 : 1, up = n[1], inside = plain([x, y, z]), wave = Math.sin(y * 19 + 1.3 + x * 8) + 0.6 * Math.sin(z * 31 + x * 12);
    if (head > 0.5 && ear < 0.5 && z > CORNER - 0.01 && Math.abs(y - lipAt(z, x)) < 0.024 && inside < -0.0055) return { color: tone(C.lip, C.inner, smooth((-inside - 0.005) / 0.01)), hair: 0, deep: 0.8, one: 0.5, two: 0, comb: [0, 0, -1] };
    if (z > 0.688 && head > 0.5 && ((a / 0.039) ** 2 + ((y - 0.753) / 0.029) ** 2 < 1 || (y > 0.716 && y < 0.75 && a < 0.012 + 0.5 * (y - 0.716)))) return { color: C.black, hair: 0, deep: mix(0.35, 1, smooth((deep - 0.2) / 0.5)), one: 1, two: 0, comb: [0, -1, 0] };
    let col = tone(C.base, C.back, smooth((up - 0.05) / 0.8)), hair = 0.6, comb = [0, -0.3, -1], two = 0; col = tone(col, C.warm, 0.75 * smooth((-up + 0.3) / 0.6));
    if (head < 0.5 && tail < 0.4) { const bib = smooth((z - 0.31 + 0.012 * wave - a * 0.5) / 0.05) * smooth((0.72 - y) / 0.06) * smooth((0.115 + 0.01 * wave - a) / 0.03); col = tone(col, C.cream, smooth((-up - 0.35) / 0.35)); col = tone(col, C.white, bib); hair = mix(hair, 1, Math.max(bib, 0.8 * smooth((-up - 0.2) / 0.4))); if (bib > 0.4) comb = [0, -1, 0.1]; }
    if (arm > 0.35 || hind > 0.35) { two = smooth((Math.max(arm, hind) - 0.35) / 0.35); comb = [0, -1, -0.2]; hair = mix(hair, 0.42, two); /* also behind and inside: folded under him that is what one sees */ col = tone(col, tone(C.base, C.warm, 0.4), 0.94 * two * (1 - smooth((arm - hind) / 0.2))); const sock = smooth((0.125 + 0.01 * wave - y) / 0.025); col = tone(col, C.cream, sock); hair = mix(hair, 0.28, smooth((0.08 - y) / 0.03)); }
    if (tail > 0.4) { const k = clamp01((-z - 0.48) / 0.52); hair = mix(0.7, 1, smooth(k * 2)); comb = [0, 0.3, -0.95]; col = tone(tone(C.warm, C.back, smooth((up + 0.4) / 1)), C.cream, smooth((k - 0.72 + 0.02 * wave) / 0.1)); }
    if (head > 0.5 && ear < 0.5) {
      const muzzle = smooth((z - 0.575) / 0.03); comb = z > 0.6 ? [0.3 * s, 0.15, -1] : [0.5 * s, 0.25, -1]; hair = mix(0.45, 0.14, muzzle); col = tone(C.base, C.back, 0.4 * smooth((y - 0.84) / 0.05)); col = tone(col, C.warm, 0.5 * smooth((z - 0.5) / 0.05));
      // Cream: the muzzle, a soft blaze between the eyes, chin and throat; two warm spots for brows.
      const blaze = smooth((0.022 + 0.05 * smooth((z - 0.585) / 0.05) + 0.004 * wave - a) / 0.014) * smooth((z - 0.53) / 0.03) * smooth((0.86 - y) / 0.03), low = smooth((0.722 + 0.006 * wave - y - 0.45 * Math.max(0, 0.6 - z)) / 0.03) * smooth((z - 0.46) / 0.06); col = tone(col, C.cream, Math.max(blaze, low)); if (y < 0.665 && z < 0.56) { hair = 0.9; comb = [0, -1, 0]; }
      const spot = Math.exp(-(((a - 0.056) / 0.022) ** 2) - (((y - 0.852) / 0.012) ** 2)) * smooth((z - 0.52) / 0.03); col = tone(col, C.cream, 0.85 * spot);
      const e = eyes[s > 0 ? 0 : 1], r = Math.hypot(x - e[0], y - e[1], z - e[2]); col = tone(col, C.lip, 0.85 * smooth((R + 0.0068 - r) / 0.005)); hair = mix(hair, 0.03, smooth((R + 0.015 - r) / 0.01));
      if (z > CORNER) { const d = Math.abs(y - lipAt(z, x)); col = tone(col, C.lip, 0.8 * smooth((0.0058 - d) / 0.003) * smooth((z - CORNER) / 0.02)); hair = mix(hair, 0.02, smooth((0.012 - d) / 0.005)); if (z > 0.69 && a < 0.008) col = tone(col, C.lip, 0.75 * smooth((0.0054 - a) / 0.003)); if (z > 0.6) for (const [pz, py] of [[0.665, 0.706], [0.64, 0.712], [0.652, 0.692]]) col = tone(col, C.lip, 0.4 * smooth((0.0044 - Math.hypot(z - pz, y - py)) / 0.002)); }
    }
    if (ear >= 0.5) { two = 1; comb = [0, -1, 0]; hair = 0.35; col = tone(C.back, C.ear, smooth((0.84 - y) / 0.06)); if (n[0] * s < -0.3 && y < 0.8) { col = tone(C.pink, C.ear, 0.45); hair = 0.12; } }
    return { color: col, hair, deep: mix(0.66, 1, smooth(deep * 1.05)), one: 0, two, comb };
  };
  const made = await c.bake({ box: [[-0.27, -0.006, -1.06], [0.27, 0.985, 0.77]], h: 0.0072, tris: Number(process.env.TRIS ?? 2700), look, soft: 6, weigh: [0.14, 0.24, 0.05], near: (x, y, z) => [[0, 0.74, 0.55], mix(1, 2.2, smooth((z - 0.4) / 0.12) * smooth((y - 0.6) / 0.06))] });
  made.marks = { eyes: eyes.map(round), eye: R, nose: [0, 0.747, 0.735] }; await write('dog', 'The brown dog of "The Little Red Hen" (fasal.js)', made);
}

/* ---------------------------------------------------------------- the duck -- */

/** The white duck of the tub: a boat of down, a short curved neck, a round head with the eyes at its sides, a broad orange beak, two curls on the tail. */
async function duck() {
  const c = new Clay(); c.bone('body', null, [0, 0.22, 0]).bone('low', 'body', [0, 0.32, 0.17]).bone('neck', 'low', [0, 0.44, 0.215]).bone('head', 'neck', [0, 0.53, 0.225]).bone('jaw', 'head', [0, 0.53, 0.315]).bone('tail', 'body', [0, 0.3, -0.33]);
  c.lump(0).add(ball([0, 0.22, -0.03], [0.2, 0.165, 0.33]), 'body').add(ball([0, 0.235, 0.15], [0.178, 0.165, 0.17]), 'body', 0.1).add(drop([0, 0.27, -0.22], [0, 0.345, -0.44], 0.12, 0.035), (x, y, z) => { const k = smooth((-z - 0.26) / 0.1); return { body: 1 - k, tail: k }; }, 0.1)
    .add(drop([0, 0.32, 0.18], [0, 0.44, 0.235], 0.118, 0.088), (x, y) => { const k = smooth((y - 0.3) / 0.08); return { body: 1 - k, low: k }; }, 0.12).add(drop([0, 0.44, 0.235], [0, 0.54, 0.225], 0.086, 0.09), (x, y) => { const k = smooth((y - 0.44) / 0.08); return { low: 1 - k, neck: k }; }, 0.06)
    .add(ball([0, 0.582, 0.235], [0.101, 0.1, 0.116]), 'head', 0.05).add(ball([0, 0.556, 0.28], [0.076, 0.066, 0.075]), 'head', 0.05);
  // A broad beak, a little hollow in the middle, that ends in a round spoon; the lower half hides under it.
  c.lump(0.012).add(leaf(line([[0, 0.561, 0.315, 0.046, 0.028], [0, 0.549, 0.366, 0.05, 0.0225], [0, 0.5415, 0.412, 0.059, 0.0185], [0, 0.539, 0.45, 0.057, 0.016], [0, 0.538, 0.472, 0.032, 0.012]]), [1, 0, 0]), 'head', 0.01, { reach: 0.008, tag: 'beak' });
  c.lump(0.003).add(leaf(line([[0, 0.526, 0.31, 0.041, 0.018], [0, 0.522, 0.362, 0.043, 0.0125], [0, 0.52, 0.412, 0.051, 0.01], [0, 0.52, 0.447, 0.034, 0.008]]), [1, 0, 0]), 'jaw', 0.01, { reach: 0.006, tag: 'beak' });
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s); c.bone(`wing${n}`, 'body', f([0.15, 0.34, 0.12])).bone(`tip${n}`, `wing${n}`, f([0.19, 0.31, -0.1]));
    c.lump(0.022).add(leaf(line([[0.135, 0.3, 0.16, 0.05, 0.03], [0.17, 0.285, 0.06, 0.1, 0.032], [0.182, 0.275, -0.07, 0.108, 0.029], [0.162, 0.285, -0.2, 0.086, 0.023], [0.12, 0.312, -0.33, 0.048, 0.016], [0.085, 0.335, -0.43, 0.014, 0.01]]).map(f), f([-0.35, 1, 0])), (x, y, z) => { const k = smooth((-z - 0.02) / 0.12); return { [`wing${n}`]: 1 - k, [`tip${n}`]: k }; }, 0.012, { reach: 0.02 });
    // Short orange legs with a webbed foot.
    const hip = f([0.085, 0.13, -0.02]), heel = f([0.09, 0.02, -0.03]); c.bone(`leg${n}`, 'body', hip).bone(`foot${n}`, `leg${n}`, heel); c.lump(0.01).add(drop(hip, heel, 0.026, 0.0165), `leg${n}`, 0.02, { tag: 'foot' }).add(leaf([[...heel, 0.018, 0.013], [...f([0.092, 0.013, 0.05]), 0.05, 0.009], [...f([0.094, 0.011, 0.09]), 0.062, 0.007]], [1, 0, 0]), `foot${n}`, 0.01, { reach: 0.01, tag: 'foot' });
  }
  c.lump(0.03).add(leaf([[0, 0.335, -0.36, 0.085, 0.026], [0, 0.365, -0.45, 0.075, 0.015], [0, 0.398, -0.53, 0.035, 0.009]], [1, 0, 0]), 'tail', 0.02);
  for (const [x, r] of [[0.02, 0.043], [-0.022, 0.035]]) { c.lump(0.006); const P = (k) => { const a = mix(-0.5, 4.3, k), q = r * mix(1.15, 0.62, k); return [x * (1 + k), 0.418 + r * 0.6 + q * Math.sin(a), -0.425 + r * 0.4 - q * Math.cos(a) * 1.05]; }; for (let i = 0; i < 9; i += 1) c.add(drop(P(i / 9), P((i + 1) / 9), mix(0.0155, 0.007, i / 9), mix(0.0155, 0.007, (i + 1) / 9)), 'tail', 0.006, { reach: 0.006 }); }
  const R = 0.031, eyes = SIDES.map(([, s]) => eyeAt(c, [0.02 * s, 0.598, 0.252], [0.9 * s, 0.1, 0.42], R, 0.34)); for (const e of eyes) c.cut(ball(e, R * 0.97), 0.008, { all: true });
  c.cut((x, y, z) => Math.max(Math.abs(y - 0.5325 + 0.02 * smooth((z - 0.4) / 0.06) * 0 - 0.012 * smooth((0.35 - z) / 0.03)) - 0.0022, 0.322 - z, Math.abs(x) - 0.08), 0.002, { all: true }); for (const [, s] of SIDES) c.cut(ball(flip([0.018, 0.571, 0.385], s), [0.0045, 0.006, 0.01]), 0.002, { all: true });
  const C = paint({ white: '#fffdf6', shade: '#e4e3e6', warm: '#fbf0d8', beak: '#f0901c', tip: '#ffb03c', dark: '#b85a10', line: '#5a3416', leg: '#ea8018' });
  const look = ([x, y, z], n, w, deep) => {
    const has = share(w), wing = has(/^(wing|tip)/), tail = has(/^tail/), foot = has(/^(leg|foot)/), head = has(/^(head|jaw)/), a = Math.abs(x), s = x < 0 ? -1 : 1;
    if (foot > 0.5 && y < 0.115) return { color: tone(C.leg, C.dark, 0.5 * smooth((0.5 - deep) / 0.4) + 0.25 * smooth(Math.sin((a - 0.09) * 180) * 0.8)), hair: 0, deep: mix(0.7, 1, deep), one: 0.35, two: 0, comb: [0, 0, 1] };
    if (head > 0.5 && z > 0.346 - 0.012 * smooth((0.03 - a) / 0.02) * smooth((y - 0.55) / 0.02) - 0.02 * smooth((0.545 - y) / 0.02)) return { color: tone(tone(C.beak, C.tip, smooth((z - 0.4) / 0.06) * smooth((n[1] + 0.2) / 0.8)), C.dark, 0.6 * smooth((0.45 - deep) / 0.3)), hair: 0, deep: mix(0.6, 1, deep), one: 0.55, two: 0, comb: [0, 0, 1] };
    let col = tone(C.white, C.shade, 0.75 * smooth((-n[1] - 0.05) / 0.7)), hair = 0.55, comb = [0, -0.35, -1]; col = tone(col, C.warm, 0.4 * smooth((z - 0.1) / 0.2) * smooth((0.4 - y) / 0.1));
    if (wing > 0.5) { // Long quiet feathers one over the other: only their edges are a little darker.
      const k = clamp01((0.14 - z) / 0.5), v = (y - 0.2) / 0.22, row = v * 5.2 + 1.5 * k, edge = smooth((0.13 - Math.abs(row - Math.round(row))) / 0.1) * smooth((k - 0.34) / 0.1); col = tone(col, C.shade, 0.5 * edge + 0.06 * smooth((n[1] < 0 ? 1 : 0))); hair = mix(0.45, 0.2, smooth((k - 0.3) / 0.2)); comb = [0, -0.12, -1]; }
    if (tail > 0.5) { hair = 0.3; comb = [0, 0.3, -1]; }
    if (head > 0.5) { hair = 0.32; comb = [0.3 * s, -0.2, -1]; const e = eyes[s > 0 ? 0 : 1], r = Math.hypot(x - e[0], y - e[1], z - e[2]); col = tone(col, C.line, 0.8 * smooth((R + 0.0045 - r) / 0.003)); hair = mix(hair, 0.02, smooth((R + 0.01 - r) / 0.006)); } else if (z > 0.05 && wing < 0.5) comb = [0, -1, -0.35];
    return { color: col, hair, deep: mix(0.74, 1, smooth(deep * 1.1)), one: 0, two: z > 0.05 && wing < 0.5 && head < 0.5 ? 1 : 0, comb };
  };
  const made = await c.bake({ box: [[-0.26, -0.004, -0.58], [0.26, 0.7, 0.51]], h: 0.0056, tris: Number(process.env.TRIS ?? 2100), look, soft: 4, weigh: [0.12, 0.2, 0.04], near: (x, y, z) => [[0, 0.56, 0.3], mix(1, 2.0, smooth((y - 0.46) / 0.06) * smooth((z - 0.05) / 0.1))] });
  made.marks = { eyes: eyes.map(round), eye: R }; await write('duck', 'The white duck of "The Little Red Hen" (fasal.js)', made);
}

const ALL = { cat, dog, duck }; for (const [name, make] of Object.entries(ALL)) if (!only.length || only.includes(name)) await make();
