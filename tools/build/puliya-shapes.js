// Knead the animals of "The Greedy Dog" and write them down as numbers:
//   node tools/build/puliya-shapes.js [dog|bone|bird|frog|snail]     writes app/src/builders/puliya-<name>-shape.js
//
// Every shape is our own, made here out of round pieces (tools/build/puliya-clay.js); no model of anybody else is in it.
// An animal looks along +z and its left side is +x. Measures are metres in the animal's own size: he is half a metre high at the shoulder.
// What the numbers are, corner by corner: place (3 x 16 bit in its box), direction, colour, own (hair, depth, wet, does the
// hair lie down a leg), lie of the hair, four bones and their shares; then the triangles. app/src/builders/puliya-body.js reads them.
import fs from 'node:fs/promises';
import { Clay, ball, clamp01, drop, hex, leaf, mix, smooth, tone } from './puliya-clay.js';

const only = process.argv.slice(2), OUT = new URL('../../app/src/builders/', import.meta.url), SIDES = [['L', 1], ['R', -1]], flip = (p, s) => [p[0] * s, ...p.slice(1)];
async function write(name, title, made) {
  const { data, ...rest } = made, text = `/** ${title}: its shape as numbers. WRITTEN BY tools/build/puliya-shapes.js: change the shape there, not here. Registers nothing. */\nexport const ${name.toUpperCase()} = ${JSON.stringify(rest)};\n${name.toUpperCase()}.data = '${data}';\n`; await fs.writeFile(new URL(`puliya-${name}-shape.js`, OUT), text); console.log(name, made.corners, 'corners', made.faces, 'triangles', Math.round(text.length / 1024), 'KB');
}
/** Where a look along `-dir` from outside meets the skin; an eye of radius `r` is set there, so deep that `out` of it stands out. */
function eyeAt(clay, near, dir, r, out) { const l = Math.hypot(...dir), d = dir.map((v) => v / l); let t = 0.3; for (let i = 0; i < 90; i += 1) { const p = near.map((v, c) => v + d[c] * t), e = clay.field(...p); if (e < 0.0005) break; t -= e * 0.7; } return near.map((v, c) => v + d[c] * (t - r * (1 - out))); }
/** A soft way through points of a leaf. */
const line = (l, n = 4) => { const out = []; for (let i = 0; i < l.length - 1; i += 1) for (let q = 0; q < n; q += 1) { const t = q / n, p0 = l[Math.max(0, i - 1)], p1 = l[i], p2 = l[i + 1], p3 = l[Math.min(l.length - 1, i + 2)]; out.push(p1.map((v, k) => 0.5 * (2 * v + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * v + 4 * p2[k] - p3[k]) * t * t + (3 * v - p0[k] - 3 * p2[k] + p3[k]) * t ** 3))); } out.push(l.at(-1)); return out; };

/* ----------------------------------------------------------------- the dog -- */

/** The mouth: how high its line runs, from the front of the lips (z 0.47) back to its corner, where it turns up a little. In front it goes up under the nose and hangs in a soft lip on each side of it, as with any dog. It is short: a line that ran over the cheeks would look sewn. */
const CORNER = 0.389, lips = (z, x = 0) => smooth((z - 0.426) / 0.016) * (0.0026 * Math.exp(-((x / 0.0105) ** 2)) - 0.0022 * Math.exp(-(((Math.abs(x) - 0.023) / 0.012) ** 2))) + 0.6015 + 0.031 * clamp01((0.425 - z) / (0.425 - CORNER)) ** 1.6 + 0.12 * Math.max(0, z - 0.435);

async function dog() {
  /** Whatever lies under the line of the mouth goes with the jaw; its corners go with the lips, so that he can smile and be sad. */
  const under = (x, y, z) => { const k = y < lips(z, x) ? smooth((z - 0.36) / 0.034) : 0; const near = clamp01((Math.abs(x) - 0.012) / 0.02) * (1 - smooth((Math.hypot(z - 0.394, (y - lips(0.394)) * 1.15) - 0.007) / 0.03)); return { head: (1 - k) * (1 - near), jaw: k * (1 - near), [x > 0 ? 'lipL' : 'lipR']: near }; };
  const c = new Clay(); c.bone('hips', null, [0, 0.44, -0.2]).bone('waist', 'hips', [0, 0.435, -0.06]).bone('chest', 'waist', [0, 0.43, 0.07]).bone('neck', 'chest', [0, 0.465, 0.185]).bone('head', 'neck', [0, 0.605, 0.28]).bone('jaw', 'head', [0, 0.625, 0.342]).bone('nose', 'head', [0, 0.638, 0.459]);
  ['tail1', 'tail2', 'tail3', 'tail4', 'tail5'].forEach((n, i) => c.bone(n, i ? `tail${i}` : 'hips', [0, 0.474 + 0.0335 * i, -0.3 - 0.056 * i]));
  // Trunk: a deep chest, a waist drawn up, a narrow croup.
  c.lump(0).add(ball([0, 0.366, 0.112], [0.097, 0.138, 0.156]), 'chest').add(ball([0, 0.392, 0.208], [0.073, 0.094, 0.074]), 'chest', 0.06).add(ball([0, 0.462, 0.09], [0.058, 0.048, 0.1]), 'chest', 0.05)
    .add(drop([0, 0.4, 0.02], [0, 0.428, -0.19], 0.088, 0.068), (x, y, z) => { const k = smooth((z + 0.13) / 0.15); return { waist: mix(0.35, 0.6, k), [k > 0.5 ? 'chest' : 'hips']: mix(0.65, 0.4, k) }; }, 0.07).add(ball([0, 0.43, -0.235], [0.076, 0.078, 0.09]), 'hips', 0.06)
    .add(drop([0, 0.43, 0.165], [0, 0.595, 0.275], 0.096, 0.071), (x, y, z) => { const k = clamp01(((y - 0.43) * 0.165 + (z - 0.165) * 0.11) / 0.0393); return { chest: 1 - smooth(k * 2.2), neck: smooth(k * 2.2) }; }, 0.07);
  // Head: a round young skull, a clear stop, a muzzle not too long, soft lips.
  c.add(ball([0, 0.662, 0.303], [0.086, 0.078, 0.092]), 'head', 0.05).add(ball([0, 0.697, 0.336], [0.066, 0.053, 0.061]), 'head', 0.05).add(drop([0, 0.6285, 0.366], [0, 0.6225, 0.433], 0.0505, 0.0375), under, 0.03);
  for (const [, s] of SIDES) c.add(ball(flip([0.0215, 0.6155, 0.431], s), [0.0245, 0.022, 0.033]), under, 0.02, { reach: 0.012 }).add(ball(flip([0.052, 0.632, 0.325], s), [0.046, 0.047, 0.056]), under, 0.05);
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s); c.bone(`browI${n}`, 'head', f([0.022, 0.712, 0.388])).bone(`browO${n}`, 'head', f([0.06, 0.708, 0.362])).bone(`lip${n}`, 'head', f([0.042, 0.619, 0.398])).bone(`ear${n}1`, 'head', f([0.055, 0.722, 0.28])).bone(`ear${n}2`, `ear${n}1`, f(s > 0 ? [0.086, 0.796, 0.285] : [0.08, 0.8, 0.276]));
    c.add(ball(f([0.026, 0.71, 0.379]), [0.021, 0.013, 0.017]), `browI${n}`, 0.03, { reach: 0.018 }).add(ball(f([0.056, 0.71, 0.358]), [0.018, 0.012, 0.018]), `browO${n}`, 0.03, { reach: 0.018 }).add(ball(f([0.039, 0.622, 0.392]), 0.013), `lip${n}`, 0.03, { reach: 0.022 });
    c.add(ball(f([0.062, 0.372, 0.135]), [0.042, 0.088, 0.066], [-0.25, 0, 0]), { chest: 0.6, [`arm${n}`]: 0.4 }, 0.05).add(ball(f([0.057, 0.375, -0.2]), [0.048, 0.105, 0.088], [0.35, 0, 0]), { hips: 0.28, [`thigh${n}`]: 0.72 }, 0.05);
  }
  for (const [n, s] of SIDES) { // Ears: one stands, the other's tip falls forward.
    const f = (p) => flip(p, s), E = s < 0 ? [[0.046, 0.7, 0.29, 0.034, 0.02], [0.061, 0.745, 0.284, 0.046, 0.0145], [0.076, 0.79, 0.279, 0.043, 0.0115], [0.088, 0.832, 0.276, 0.028, 0.009], [0.095, 0.864, 0.275, 0.007, 0.006]] : [[0.046, 0.7, 0.29, 0.034, 0.02], [0.065, 0.745, 0.284, 0.046, 0.0145], [0.081, 0.782, 0.286, 0.048, 0.012], [0.09, 0.796, 0.299, 0.047, 0.0115], [0.0985, 0.783, 0.31, 0.039, 0.01], [0.103, 0.757, 0.313, 0.025, 0.009], [0.106, 0.73, 0.313, 0.009, 0.0065]], side = f([1, 0.14, -0.3]);
    c.lump(0.026).add(leaf(line(E).map(f), side), (x, y, z) => { const k = s > 0 ? smooth((z - 0.279 + Math.max(0, y - 0.775) * 0.5) / 0.028) * smooth((y - 0.735) / 0.03) : smooth((y - 0.775) / 0.05); return { [`ear${n}1`]: 1 - k, [`ear${n}2`]: k }; }, 0.012, { reach: 0.03 });
    c.cut(leaf(line((s < 0 ? E : E.slice(0, 3).map((e, i) => (i < 2 ? e : [e[0] - 0.007, e[1] - 0.016, e[2], e[3] * 0.8, e[4]]))).map(([x, y, z, w, t], i, l) => [x + 0.004, y + (i ? 0 : 0.024) - (i === l.length - 1 && s < 0 ? 0.012 : 0), z + 0.0125 * (i ? 1 : 0.8), w * (i ? 0.72 : 0.5), t * 0.9])).map(f), side), 0.008, { tag: 'ear' });
  }
  for (const [n, s] of SIDES) { // Fore leg: shoulder, elbow, wrist, and a round young paw.
    const f = (p) => flip(p, s), S = f([0.066, 0.372, 0.165]), E = f([0.074, 0.262, 0.092]), W = f([0.07, 0.118, 0.12]), B = f([0.071, 0.036, 0.14]);
    c.bone(`arm${n}`, 'chest', S).bone(`fore${n}`, `arm${n}`, E).bone(`paw${n}`, `fore${n}`, W).bone(`toe${n}`, `paw${n}`, f([0.071, 0.026, 0.158]));
    c.lump(0.03).add(drop(S, E, 0.049, 0.039), `arm${n}`, 0.03).add(drop(E, W, 0.0365, 0.0245), `fore${n}`, 0.025).add(ball(f([0.07, 0.116, 0.119]), 0.0258), { [`fore${n}`]: 0.5, [`paw${n}`]: 0.5 }, 0.02).add(drop(W, B, 0.0243, 0.026), `paw${n}`, 0.02).add(ball(f([0.071, 0.0275, 0.148]), [0.0335, 0.0268, 0.036]), `paw${n}`, 0.02);
    for (const [a, b, z] of [[-0.02, -0.0245, 0.184], [-0.0072, -0.0085, 0.194], [0.0072, 0.0085, 0.194], [0.02, 0.0245, 0.184]]) c.add(drop(f([0.071 + a, 0.025, 0.156]), f([0.071 + b, 0.0165, z]), 0.0165, 0.0135), `toe${n}`, 0.006);
    // Hind leg: thigh, knee, the heel high above the ground.
    const H = f([0.056, 0.42, -0.215]), K = f([0.077, 0.272, -0.138]), A = f([0.067, 0.142, -0.303]), D = f([0.069, 0.036, -0.272]);
    c.bone(`thigh${n}`, 'hips', H).bone(`shank${n}`, `thigh${n}`, K).bone(`foot${n}`, `shank${n}`, A).bone(`step${n}`, `foot${n}`, f([0.069, 0.026, -0.258]));
    c.lump(0.035).add(drop(H, K, 0.069, 0.05), `thigh${n}`, 0.04).add(drop(K, A, 0.044, 0.0225), `shank${n}`, 0.03).add(ball(f([0.067, 0.147, -0.308]), [0.017, 0.022, 0.02]), { [`shank${n}`]: 0.5, [`foot${n}`]: 0.5 }, 0.02).add(drop(A, D, 0.0213, 0.0238), `foot${n}`, 0.02).add(ball(f([0.069, 0.0265, -0.262]), [0.0315, 0.0255, 0.036]), `foot${n}`, 0.02);
    for (const [a, b, z] of [[-0.019, -0.023, -0.227], [-0.0068, -0.008, -0.217], [0.0068, 0.008, -0.217], [0.019, 0.023, -0.227]]) c.add(drop(f([0.069 + a, 0.024, -0.254]), f([0.069 + b, 0.016, z]), 0.0158, 0.013), `step${n}`, 0.006);
  }
  // Tail, straight here; he curls it himself. Full in the middle.
  { const T = (k) => [0, 0.474 + 0.0335 * k, -0.3 - 0.056 * k], r = [0.026, 0.0265, 0.0285, 0.0275, 0.021, 0.008]; c.lump(0.03); for (let i = 0; i < 5; i += 1) c.add(drop(T(i), T(i + 1), r[i], r[i + 1]), `tail${i + 1}`, 0.02); }
  // Lower jaw, and the mouth between: a cut that turns up at its end.
  c.lump(0.008).add(drop([0, 0.59, 0.35], [0, 0.588, 0.42], 0.0305, 0.0215), 'jaw', 0.02, { reach: 0.01 }).add(ball([0, 0.5895, 0.435], [0.0195, 0.0155, 0.018]), 'jaw', 0.02, { reach: 0.01 });
  const mouth = (x, y, z) => Math.max(Math.abs(y - lips(z, x)) - 0.003 * Math.sqrt(clamp01((z - CORNER) / 0.02)), CORNER - z, Math.abs(x) - 0.06);
  // Under the nose: the nose itself, wet and round, is a thing of its own (Dog.mouth).
  c.lump(0.004).add(ball([0, 0.6395, 0.4635], [0.0205, 0.0135, 0.0125]), 'nose', 0.01, { reach: 0.008, tag: 'nose' });
  const eyes = SIDES.map(([, s]) => eyeAt(c, [0.0375 * s, 0.674, 0.325], [0.46 * s, 0.07, 0.88], 0.0275, 0.34)); c.cut(mouth, 0.003, { all: true, tag: 'mouth' }).cut(drop([0, 0.626, 0.479], [0, 0.6155, 0.4755], 0.001), 0.003, { all: true });
  for (const e of eyes) c.cut(ball(e, 0.0268), 0.007, { all: true, tag: 'eye' });
  const plain = (p) => { const was = c.cuts, own = c.groups.map((g) => g.cuts); c.cuts = []; for (const g of c.groups) g.cuts = []; const d = c.field(...p); c.cuts = was; c.groups.forEach((g, i) => { g.cuts = own[i]; }); return d; };
  const C = Object.fromEntries(Object.entries({ back: '#7c4a20', side: '#b67c40', warm: '#cc9452', cream: '#f3e4c8', white: '#fdf7ea', ear: '#6e4120', dark: '#4a2c17', black: '#15100f', lip: '#2a1a16', fold: '#a57a5c', pink: '#d99a86', deep: '#4a1716', tongue: '#d9706a' }).map(([k, v]) => [k, hex(v)]));
  const look = ([x, y, z], n, w, deep) => {
    const has = (re) => Object.entries(w).reduce((s, [k, v]) => s + (re.test(k) ? v : 0), 0), head = has(/^(head|jaw|lip|brow|nose|ear)/), ear = has(/^ear/), arm = has(/^(arm|fore|paw|toe)/), hind = has(/^(thigh|shank|foot|step)/), tail = has(/^tail/), nose = has(/^nose/), a = Math.abs(x), s = x < 0 ? -1 : 1, inside = plain([x, y, z]);
    // In the mouth: dark, the tongue on the lower jaw is a thing of its own.
    if (head > 0.5 && z > CORNER - 0.004 && z < 0.47 && Math.abs(y - lips(z, x)) < 0.012 && inside < -0.0032) return { color: tone(tone(C.lip, C.fold, smooth((CORNER + 0.034 - z) / 0.026)), C.deep, smooth((-inside - 0.003) / 0.006) * smooth((z - CORNER - 0.004) / 0.02)), hair: 0, deep: mix(0.5, 1, clamp01((inside + 0.03) / 0.028)), one: 0.6, two: 0, comb: [0, 0, -1] };
    if (nose > 0.55 && z > 0.4545) return { color: C.black, hair: 0, deep: mix(0.35, 1, smooth((deep - 0.2) / 0.5)), one: 1, two: 0, comb: [0, -1, 0] };
    // Sand brown, darker along the back, warm on the flanks, pale below.
    const up = n[1], wave = 0.012 * Math.sin(z * 34 + 2) + 0.009 * Math.sin(z * 71 + x * 30); let col = tone(C.side, C.back, smooth((up - 0.15) / 0.75) * 0.95), hair = 0.55, comb = [0, -0.35, -1], two = 0; col = tone(col, C.warm, 0.7 * smooth((-up + 0.35) / 0.6));
    // The white breast runs from the throat down between the fore legs; the belly is cream.
    const breast = smooth((z - 0.165 - 0.35 * a + wave) / 0.03) * smooth((0.052 + wave - a) / 0.022) * smooth((0.6 - y) / 0.03) * smooth((n[2] * 0.826 - n[1] * 0.563 + 0.05) / 0.3); if (head < 0.5) { col = tone(col, C.white, breast); col = tone(col, C.cream, smooth((-up - 0.35 + wave * 6) / 0.3) * (1 - breast)); hair = mix(hair, 0.85, breast); comb = breast > 0.4 ? [0, -1, 0] : comb; }
    if (arm > 0.35) { two = smooth((arm - 0.35) / 0.4); comb = [0, -1, -0.15]; hair = mix(hair, 0.34, two); const sock = smooth((0.135 + wave + 0.01 * Math.sin(Math.atan2(z - 0.12, x - 0.07 * s) * 2) - y) / 0.018); col = tone(col, C.white, sock); hair = mix(hair, 0.2, smooth((0.06 - y) / 0.03)); }
    if (hind > 0.35) { two = smooth((hind - 0.35) / 0.4); comb = [0, -1, -0.3]; hair = mix(hair, 0.4, two); const sock = smooth((0.118 + wave - y) / 0.018); col = tone(col, C.white, sock); hair = mix(hair, 0.2, smooth((0.06 - y) / 0.03)); if (z < -0.27 && y > 0.18) { col = tone(col, C.cream, 0.28 * smooth((-z - 0.27) / 0.03)); hair = mix(hair, 0.75, smooth((y - 0.18) / 0.06)); } }
    // Claws, and the lines between the toes.
    if (y < 0.022 && ((z > 0.19 && arm > 0.5) || (z > -0.219 && z < -0.18 && hind > 0.5))) col = tone(col, C.lip, 0.75 * smooth((0.02 - y) / 0.006));
    if (tail > 0.4) { const k = clamp01((-z - 0.3) / 0.28); hair = mix(0.7, 1, smooth(k * 2)); comb = [0, 0.5, -0.86]; col = tone(tone(C.side, C.back, smooth((up + 0.5) / 1)), C.cream, smooth((k - 0.66 + wave * 3) / 0.1)); col = tone(col, C.white, smooth((k - 0.8) / 0.1)); }
    if (head > 0.5 && ear < 0.5) {
      const muzzle = smooth((z - 0.378) / 0.035), top = smooth((y - 0.69) / 0.04), cheek = smooth((0.05 - Math.hypot(a - 0.058, y - 0.628, (z - 0.355) * 0.8)) / 0.03); hair = mix(0.42, 0.1, muzzle); comb = z > 0.395 ? [0.25 * s, 0.1, -1] : [0.5 * s, 0.35, -1]; two = 0;
      col = tone(C.side, C.back, 0.75 * top * smooth((0.37 - z) / 0.06)); col = tone(col, C.warm, 0.6 * smooth((z - 0.33) / 0.05));
      // White: the muzzle, a blaze that runs up between the eyes, the chin and the throat.
      const blaze = smooth((0.0105 + 0.034 * smooth((z - 0.388) / 0.035) + wave * 0.4 - 0.1 * Math.max(0, y - 0.7) - a) / 0.007) * smooth((z - 0.335) / 0.03) * smooth((0.755 - y) / 0.03), low = smooth((0.655 + wave * 0.5 - y - 0.55 * Math.max(0, 0.4 - z)) / 0.02) * smooth((z - 0.3) / 0.04); col = tone(col, C.white, Math.max(blaze, low * 0.96)); col = tone(col, C.cream, 0.5 * cheek * (1 - blaze)); hair = mix(hair, 0.6, cheek * (1 - muzzle));
      if (y < 0.6 && z < 0.37) { col = tone(col, C.white, smooth((0.05 - a) / 0.02)); hair = 0.7; comb = [0, -1, -0.3]; }
      // Two darker strokes over the eyes: his brows.
      const spot = Math.exp(-(((a - 0.042) / 0.017) ** 2) - (((y - 0.7175 - 0.05 * (0.042 - a)) / 0.0075) ** 2)) * smooth((z - 0.33) / 0.02); col = tone(col, C.back, 0.8 * spot); hair = Math.max(hair, 0.6 * spot);
      // Dark lids and lips.
      const e = eyes[s > 0 ? 0 : 1], r = Math.hypot(x - e[0], y - e[1], z - e[2]); col = tone(col, C.back, 0.75 * smooth((0.0312 - r) / 0.003)); hair = mix(hair, 0.05, smooth((0.036 - r) / 0.006));
      if (z > CORNER) { const d = Math.abs(y - lips(z)); col = tone(col, C.lip, 0.9 * smooth((0.0048 - d) / 0.0022)); hair = mix(hair, 0.02, smooth((0.007 - d) / 0.003)); }
      if (z > 0.442) hair = Math.min(hair, 0.06);
    }
    if (ear >= 0.5) { const hollow = inside < -0.0022; comb = [0.2 * s, 0.9, 0.05]; if (hollow) { col = tone(C.pink, C.cream, 0.35 * smooth((0.04 - deep) / 0.04)); hair = 0.12; } else { col = tone(C.back, C.ear, smooth((y - 0.735) / 0.05)); hair = 0.2; } two = 1; }
    if (head > 0.5 && ear < 0.5) deep = mix(0.55, 1, deep); return { color: col, hair, deep: mix(0.62, 1, smooth(deep * 1.05)), one: 0, two, comb };
  };
  /** His build: legs three and a half centimetres shorter, the neck a fifth: a young dog, not a fawn. */
  const NECK = [0.14, 0.095], settle = ([x, y, z]) => { const k = clamp01(((y - 0.465) * NECK[0] + (z - 0.185) * NECK[1]) / 0.0286); return [x, y - 0.036 * smooth((y - 0.045) / 0.21) - 0.2 * NECK[0] * k, z - 0.2 * NECK[1] * k]; };
  const made = await c.bake({ settle, box: [[-0.15, -0.004, -0.62], [0.15, 0.9, 0.5]], h: 0.004, tris: Number(process.env.TRIS ?? 5600), look, soft: 6, weigh: [0.1, 0.3, 0.05], torn: (...l) => { const side = l.map(([x, y, z]) => (z > 0.432 ? y - lips(z, x) : 0)); return Math.max(...side) > 0.0002 && Math.min(...side) < -0.0002; }, near: (x, y, z) => [[0, 0.65, 0.4], mix(1, 2.3, smooth((z - 0.22) / 0.12) * smooth((y - 0.55) / 0.06))] });
  const moved = (p) => settle(p).map((v, i) => Math.round((v - p[i]) * 1e4) / 1e4); made.marks = { eyes: eyes.map((e) => settle(e).map((v) => Math.round(v * 1e4) / 1e4)), eye: 0.0275, /* how far head and neckband lie from where they were kneaded */ head: moved([0, 0.66, 0.35]), band: moved([0, 0.522, 0.222]), corner: CORNER, lip: lips(0.45) }; await write('dog', 'The young village dog of "The Greedy Dog" (puliya.js)', made);
}

/* ---------------------------------------------------------------- the bone -- */

/** A great white bone: it lies along x, a little bent; two knobs at each end. */
async function bone() {
  const c = new Clay(); c.bone('bone', null, [0, 0, 0]); c.lump(0.02).add(drop([-0.082, 0.002, 0], [0, -0.003, 0], 0.0165, 0.0125), 'bone').add(drop([0, -0.003, 0], [0.082, 0.002, 0], 0.0125, 0.0165), 'bone', 0.01);
  for (const s of [-1, 1]) c.add(ball([0.099 * s, 0.0205, 0.001], [0.0225, 0.0215, 0.0205], [0, 0, 0.3 * s]), 'bone', 0.012).add(ball([0.101 * s, -0.0165, -0.001], [0.0215, 0.0205, 0.0195], [0, 0, -0.3 * s]), 'bone', 0.012);
  const look = ([x, y, z], n, w, deep) => { const end = smooth((Math.abs(x) - 0.075) / 0.03), v = mix(0.93, 1.02, smooth((n[1] + 0.6) / 1.4)) * mix(0.72, 1, smooth(deep * 1.4 - 0.2)); void z; return { color: tone(hex('#eac98c'), hex('#f6dfae'), end).map((q) => clamp01(q * v)), hair: 0, deep: 1, one: 0, two: 0, comb: [1, 0, 0] }; };
  await write('bone', 'The great white bone of "The Greedy Dog" (puliya.js)', await c.bake({ box: [[-0.13, -0.05, -0.03], [0.13, 0.055, 0.03]], h: 0.0032, tris: 760, look, soft: 1, even: 1 }));
}

/* ---------------------------------------------------------- the kingfisher -- */

/** A white-throated kingfisher, as they sit at every stream in India: brown head, white bib, blue back, a great red beak. His feet at 0; he looks along +z. */
async function bird() {
  const c = new Clay(); c.bone('body', null, [0, 0.05, 0]).bone('head', 'body', [0, 0.125, 0.012]).bone('jaw', 'head', [0, 0.138, 0.043]).bone('tail', 'body', [0, 0.05, -0.04]).bone('wingL', 'body', [0.03, 0.105, 0.0]).bone('wingR', 'body', [-0.03, 0.105, 0.0]);
  c.lump(0).add(ball([0, 0.075, 0.002], [0.039, 0.053, 0.04], [0.35, 0, 0]), 'body').add(ball([0, 0.145, 0.018], [0.0355, 0.032, 0.036]), 'head', 0.018).add(ball([0, 0.112, 0.008], [0.031, 0.026, 0.03]), { body: 0.5, head: 0.5 }, 0.02);
  c.lump(0.006).add(drop([0, 0.1415, 0.04], [0, 0.1365, 0.117], 0.0115, 0.0024), 'head', 0.004, { tag: 'beak', reach: 0.006 }).add(drop([0, 0.1345, 0.04], [0, 0.1325, 0.106], 0.0075, 0.0022), 'jaw', 0.002, { reach: 0.004 });
  c.cut((x, y, z) => Math.max(Math.abs(y - 0.1368 + 0.02 * (z - 0.05)) - 0.0006, 0.047 - z), 0.001, { all: true });
  for (const [n, s] of SIDES) c.lump(0.008).add(leaf([[0.032 * s, 0.112, 0.012, 0.014, 0.007], [0.042 * s, 0.09, -0.002, 0.027, 0.0075], [0.036 * s, 0.056, -0.028, 0.022, 0.006], [0.02 * s, 0.026, -0.056, 0.007, 0.004]], [0.12 * s, 0.35, 1]), `wing${n}`, 0.01, { reach: 0.01 });
  c.lump(0.012).add(leaf([[0, 0.05, -0.034, 0.012, 0.008], [0, 0.022, -0.06, 0.013, 0.005], [0, -0.022, -0.082, 0.0125, 0.0035]], [1, 0, 0]), 'tail', 0.01);
  for (const [, s] of SIDES) c.lump(0.004).add(drop([0.013 * s, 0.03, 0.006], [0.014 * s, 0.006, 0.012], 0.0075, 0.0032), 'body', 0.01).add(drop([0.014 * s, 0.004, 0.008], [0.018 * s, 0.002, 0.034], 0.0036, 0.0026), 'body', 0.003).add(drop([0.014 * s, 0.004, 0.012], [0.008 * s, 0.002, 0.033], 0.0034, 0.0025), 'body', 0.003);
  const eyes = SIDES.map(([, s]) => eyeAt(c, [0.018 * s, 0.149, 0.026], [0.88 * s, 0.1, 0.46], 0.0095, 0.35)); for (const e of eyes) c.cut(ball(e, 0.0093), 0.002, { all: true });
  const B = Object.fromEntries(Object.entries({ blue: '#0f86b8', sky: '#36b7d8', deep: '#0b4f86', brown: '#5b2a17', warm: '#7a3b1e', white: '#fbf6ea', red: '#c8321f', dark: '#7e1a12', black: '#1c1412' }).map(([k, v]) => [k, hex(v)]));
  const look = ([x, y, z], n, w, deep) => {
    const has = (re) => Object.entries(w).reduce((s, [k, v]) => s + (re.test(k) ? v : 0), 0), wing = has(/^wing/), tail = has(/^tail/), a = Math.abs(x); let col, hair = 0.6, comb = [0, -0.8, -0.5];
    if (z > 0.0505 && y > 0.12) return { color: tone(B.red, B.dark, smooth((0.137 - y) / 0.008) * 0.6 + 0.25 * smooth((z - 0.08) / 0.03)), hair: 0, deep: 1, one: 0.7, two: 0, comb: [0, 0, 1] };
    if (y < 0.03 && z > -0.02) return { color: B.red, hair: 0, deep: mix(0.7, 1, deep), one: 0.3, two: 0, comb: [0, 0, 1] };
    if (wing > 0.5) { const bar = smooth((0.085 - y - z * 0.5) / 0.012), top = smooth((y - 0.098) / 0.012); col = tone(B.sky, B.blue, 0.6 * bar + 0.25 * Math.sin(y * 420 + z * 300)); col = tone(col, B.warm, top * 0.9); col = tone(col, B.deep, smooth((0.045 - y) / 0.02) * 0.8); hair = 0.3; }
    else if (tail > 0.5) { col = tone(B.blue, B.deep, 0.5 + 0.4 * Math.sin(x * 600)); hair = 0.25; }
    else { const back = smooth((-n[2] - 0.1) / 0.3) * smooth((0.115 - y) / 0.02), bib = smooth((n[2] * 0.8 + 0.32 - a * 9) / 0.25) * smooth((y - 0.062) / 0.012) * smooth((0.137 - y - Math.max(0, a - 0.012) * 0.8) / 0.005); col = tone(B.brown, B.warm, 0.5 + 0.4 * Math.sin(y * 260 + x * 190)); col = tone(col, B.sky, back); col = tone(col, B.white, bib); }
    for (const e of eyes) col = tone(col, B.black, smooth((0.0118 - Math.hypot(x - e[0], y - e[1], z - e[2])) / 0.002)); return { color: col, hair, deep: mix(0.6, 1, deep), one: 0, two: 1, comb };
  };
  const made = await c.bake({ box: [[-0.07, -0.03, -0.1], [0.07, 0.19, 0.125]], h: 0.0026, tris: 1100, look, soft: 3 }); made.marks = { eyes, eye: 0.0095 }; await write('bird', 'The kingfisher of "The Greedy Dog" (puliya.js)', made);
}

/* ---------------------------------------------------------------- the frog -- */

/** A green frog who sits; his feet at 0, looking along +z. */
async function frog() {
  const c = new Clay(); c.bone('body', null, [0, 0.03, -0.01]).bone('head', 'body', [0, 0.05, 0.02]).bone('throat', 'head', [0, 0.034, 0.036]); for (const [n, s] of SIDES) c.bone(`arm${n}`, 'body', [0.026 * s, 0.034, 0.016]).bone(`thigh${n}`, 'body', [0.022 * s, 0.022, -0.036]).bone(`shank${n}`, `thigh${n}`, [0.05 * s, 0.026, 0.0]).bone(`foot${n}`, `shank${n}`, [0.04 * s, 0.006, -0.034]);
  c.lump(0).add(ball([0, 0.034, -0.008], [0.034, 0.026, 0.046], [-0.42, 0, 0]), 'body').add(ball([0, 0.05, 0.03], [0.033, 0.019, 0.026], [0.05, 0, 0]), 'head', 0.018).add(ball([0, 0.036, 0.03], [0.023, 0.012, 0.018]), 'throat', 0.012);
  for (const [n, s] of SIDES) { const f = (p) => flip(p, s); c.add(ball(f([0.0185, 0.066, 0.03]), 0.0115), 'head', 0.007); c.lump(0.006).add(drop(f([0.026, 0.036, 0.014]), f([0.035, 0.018, 0.02]), 0.0095, 0.0065), `arm${n}`, 0.006).add(drop(f([0.035, 0.018, 0.02]), f([0.031, 0.004, 0.035]), 0.0062, 0.0045), `arm${n}`, 0.004); for (const [dx, dz] of [[-0.008, 0.013], [0.001, 0.016], [0.01, 0.012]]) c.add(drop(f([0.031, 0.0035, 0.036]), f([0.031 + dx, 0.003, 0.036 + dz]), 0.0034, 0.0028), `arm${n}`, 0.002);
    c.lump(0.008).add(drop(f([0.02, 0.024, -0.036]), f([0.05, 0.027, 0.002]), 0.0155, 0.0105), `thigh${n}`, 0.006).add(drop(f([0.05, 0.025, 0.002]), f([0.041, 0.009, -0.032]), 0.0095, 0.006), `shank${n}`, 0.004).add(drop(f([0.041, 0.006, -0.033]), f([0.053, 0.004, 0.0]), 0.006, 0.005), `foot${n}`, 0.004); for (const [dx, dz] of [[-0.006, 0.018], [0.004, 0.022], [0.014, 0.017]]) c.add(drop(f([0.053, 0.004, 0.0]), f([0.053 + dx, 0.003, dz]), 0.0042, 0.003), `foot${n}`, 0.002); }
  c.cut((x, y, z) => Math.max(Math.abs(y - 0.0445 - 0.12 * Math.abs(x) - 3 * x * x) - 0.0006, 0.022 - z), 0.0015, { all: true });
  const eyes = SIDES.map(([, s]) => [0.0205 * s, 0.0685, 0.0335]); for (const e of eyes) c.cut(ball(e, 0.0088), 0.0015, { all: true });
  const F = Object.fromEntries(Object.entries({ green: '#5f9a35', dark: '#2f6326', pale: '#eee7b2', lime: '#96bf4c', lip: '#2b3d18' }).map(([k, v]) => [k, hex(v)]));
  const look = ([x, y, z], n, w, deep) => { const a = Math.abs(x), limb = Object.entries(w).reduce((s, [k, v]) => s + (/^(arm|thigh|shank|foot)/.test(k) ? v : 0), 0), spots = Math.sin(x * 210 + 1) * Math.sin(z * 170 + 2) + 0.4 * Math.sin(x * 470 + z * 390); let col = tone(F.green, F.dark, 0.85 * smooth((spots - 0.25) / 0.3) * smooth((n[1] + 0.1) / 0.5)); col = tone(col, F.lime, 0.8 * Math.exp(-((x / 0.0035) ** 2)) * smooth(n[1] / 0.5) * (1 - limb)); col = tone(col, F.pale, smooth((-n[1] + 0.05) / 0.45) * (1 - 0.4 * limb)); if (z > 0.022 && y < 0.062) { col = tone(col, F.pale, smooth((0.0445 + 0.12 * a + 3 * x * x - y) / 0.004) * (1 - limb)); col = tone(col, F.lip, 0.7 * smooth((0.0016 - Math.abs(y - 0.0445 - 0.12 * a - 3 * x * x)) / 0.001)); } return { color: col, hair: 0, deep: mix(0.55, 1, deep), one: 0.72, two: 0, comb: [0, 0, 1] }; };
  const made = await c.bake({ box: [[-0.085, -0.004, -0.07], [0.085, 0.085, 0.07]], h: 0.0024, tris: 960, look, soft: 3 }); made.marks = { eyes, eye: 0.009 }; await write('frog', 'The frog of "The Greedy Dog" (puliya.js)', made);
}

/* --------------------------------------------------------------- the snail -- */

async function snail() {
  const c = new Clay(); c.bone('foot', null, [0, 0, 0]).bone('head', 'foot', [0, 0.012, 0.026]).bone('hornL', 'head', [0.006, 0.026, 0.036]).bone('hornR', 'head', [-0.006, 0.026, 0.036]).bone('shell', 'foot', [0, 0.014, -0.006]);
  c.lump(0).add(drop([0, 0.004, -0.044], [0, 0.007, 0.012], 0.003, 0.0085), 'foot').add(drop([0, 0.008, 0.012], [0, 0.019, 0.034], 0.0085, 0.0082), 'head', 0.01); for (const [n, s] of SIDES) c.add(drop([0.005 * s, 0.022, 0.036], [0.01 * s, 0.042, 0.041], 0.0025, 0.0016), `horn${n}`, 0.004).add(ball([0.01 * s, 0.0435, 0.0415], 0.0029), `horn${n}`, 0.002);
  c.lump(0.002); for (let i = 0; i < 24; i += 1) { const a = i * 0.52, r = 0.0175 * 0.915 ** i, t = 0.0145 * 0.915 ** i; c.add(ball([0.0012 * i * 0.6, 0.029 + Math.sin(a + 3.6) * r, -0.008 + Math.cos(a + 3.6) * r], [t * 1.02, t, t]), 'shell', 0.003).add(ball([-0.0012 * i * 0.6, 0.029 + Math.sin(a + 3.6) * r, -0.008 + Math.cos(a + 3.6) * r], [t * 1.02, t, t]), 'shell', 0.003); }
  const look = ([x, y, z], n, w, deep) => { if ((w.shell ?? 0) > 0.5) { const r = Math.hypot(y - 0.029, z + 0.008), a = Math.atan2(y - 0.029, z + 0.008), band = Math.sin(Math.log(Math.max(r, 0.002)) * 11.7 + a * 1.0); return { color: tone(hex('#e2b06a'), hex('#8c4a24'), smooth((band + 0.1) / 0.7)), hair: 0, deep: mix(0.5, 1, deep), one: 0.55, two: 0, comb: [0, 0, 1] }; } const eye = y > 0.0405; return { color: eye ? hex('#2a1a14') : tone(hex('#d9b48c'), hex('#b98a63'), smooth((n[1] + 0.2) / 0.8)), hair: 0, deep: mix(0.6, 1, deep), one: 0.6, two: 0, comb: [0, 0, 1] }; void x; };
  await write('snail', 'The snail of "The Greedy Dog" (puliya.js)', await c.bake({ box: [[-0.035, -0.003, -0.055], [0.035, 0.066, 0.052]], h: 0.0017, tris: 760, look, soft: 2 }));
}

for (const [name, make] of Object.entries({ dog, bone, bird, frog, snail })) if (!only.length || only.includes(name)) await make();
