// Knead the animals of "The Hare and the Tortoise" and write them down as numbers:
//   node tools/build/pagdandi-shapes.js [hare|tortoise|snail]     writes app/src/builders/pagdandi-<name>-shape.js
//
// Every shape is our own, made here out of round pieces (tools/build/pagdandi-clay.js); no model of anybody else is in it.
// An animal looks along +z and its left side is +x. Measures are metres in the animal's own size.
// What the numbers are, corner by corner: place (3 x 16 bit in its box), direction, colour, own (hair, depth, two more),
// lie of the hair, four bones and their shares; then the triangles. app/src/builders/pagdandi-body.js reads them.
import fs from 'node:fs/promises';
import { MeshoptSimplifier } from 'meshoptimizer';
import { Clay, ball, clamp01, drop, hex, leaf, mix, smooth, tone } from './pagdandi-clay.js';

const only = process.argv.slice(2), OUT = new URL('../../app/src/builders/', import.meta.url);
export const SIDES = [['L', 1], ['R', -1]], flip = (p, s) => [p[0] * s, ...p.slice(1)];
export async function write(name, title, made) {
  const { data, ...rest } = made, text = `/** ${title}: its shape as numbers. WRITTEN BY tools/build/pagdandi-shapes.js: change the shape there, not here. Registers nothing. */\nexport const ${name.toUpperCase()} = ${JSON.stringify(rest)};\n${name.toUpperCase()}.data = '${data}';\n`; await fs.writeFile(new URL(`pagdandi-${name}-shape.js`, OUT), text); console.log(name, made.corners, 'corners', made.faces, 'triangles', Math.round(text.length / 1024), 'KB');
}
/** A net with a picture (`more`: two numbers for each corner) or with colours (three), thinned to `tris` triangles and packed: places as 16 bit, ten thousandths of a metre. */
async function packed(at, more, wide, idx, tris) {
  await MeshoptSimplifier.ready; const P = Float32Array.from(at), T = Float32Array.from(more), [thin] = tris ? MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(idx), P, 3, T, wide, Array(wide).fill(0.05), null, tris * 3, 1, ['RegularizeLight']) : [idx], keep = new Map(), out = []; for (const i of thin) if (!keep.has(i)) { keep.set(i, keep.size); out.push(i); }
  const a = Int16Array.from(out.flatMap((i) => [0, 1, 2].map((c) => Math.round(P[i * 3 + c] * 1e4)))), b = Uint16Array.from(out.flatMap((i) => Array.from({ length: wide }, (_, c) => Math.round(clamp01(T[i * wide + c]) * 65535)))), c = Uint16Array.from(thin, (i) => keep.get(i)); return { corners: out.length, faces: c.length / 3, wide, data: Buffer.concat([a, b, c].map((l) => Buffer.from(l.buffer))).toString('base64') };
}
/** Where a look along `-dir` from outside meets the skin; an eye of radius `r` is set there, so deep that `out` of it stands out. */
export function eyeAt(clay, near, dir, r, out) { const l = Math.hypot(...dir), d = dir.map((v) => v / l); let t = 0.3; for (let i = 0; i < 90; i += 1) { const p = near.map((v, c) => v + d[c] * t), e = clay.field(...p); if (e < 0.0005) break; t -= e * 0.7; } return near.map((v, c) => v + d[c] * (t - r * (1 - out))); }

/* ---------------------------------------------------------------- the hare -- */

async function hare() {
  const c = new Clay(); c.bone('hips', null, [0, 0.48, -0.03]).bone('waist', 'hips', [0, 0.6, -0.02]).bone('chest', 'waist', [0, 0.72, -0.01]).bone('neck', 'chest', [0, 0.86, -0.01]).bone('head', 'neck', [0, 0.965, 0]).bone('jaw', 'head', [0, 0.97, 0.035]).bone('tail', 'hips', [0, 0.49, -0.14]);
  c.lump(0).add(ball([0, 0.775, 0.004], [0.136, 0.15, 0.122]), 'chest').add(drop([0, 0.73, -0.01], [0, 0.57, -0.02], 0.12, 0.118), { waist: 0.7, chest: 0.3 }, 0.06).add(ball([0, 0.56, 0.004], [0.124, 0.128, 0.114]), { waist: 0.55, hips: 0.45 }, 0.06).add(ball([0, 0.48, -0.05], [0.142, 0.124, 0.138]), 'hips', 0.06).add(drop([0, 0.84, -0.008], [0, 0.98, 0], 0.104, 0.1), 'neck', 0.07).add(ball([0, 0.885, 0.026], [0.116, 0.084, 0.1]), { neck: 0.5, chest: 0.5 }, 0.06).add(ball([0, 0.5, -0.19], [0.058, 0.064, 0.058]), 'tail', 0.03);
  // The head: a long soft face, full cheeks, two pads for the whiskers.
  c.add(ball([0, 1.065, 0.005], [0.148, 0.134, 0.147]), 'head', 0.05).add(ball([0, 1.11, 0.05], [0.1, 0.082, 0.09]), 'head', 0.06).add(drop([0, 1.085, 0.1], [0, 1.032, 0.205], 0.066, 0.036), 'head', 0.06).add(ball([0, 0.99, 0.15], [0.07, 0.05, 0.085]), 'head', 0.05);
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s); c.bone(`lip${n}`, 'head', f([0.066, 0.966, 0.125])).bone(`ear${n}1`, 'head', f([0.055, 1.165, -0.02])).bone(`ear${n}2`, `ear${n}1`, f([0.082, 1.33, -0.033])).bone(`ear${n}3`, `ear${n}2`, f([0.103, 1.49, -0.04]));
    c.add(ball(f([0.08, 0.998, 0.062]), [0.092, 0.084, 0.094]), 'head', 0.05).add(ball(f([0.033, 0.984, 0.2]), [0.044, 0.036, 0.042]), 'head', 0.03, { reach: 0.014 }).add(ball(f([0.066, 0.972, 0.128]), 0.022), `lip${n}`, 0.03, { reach: 0.03 });
    c.add(ball(f([0.105, 0.8, 0]), 0.066), { chest: 0.7, [`arm${n}`]: 0.3 }, 0.05);
  }
  for (const [n, s] of SIDES) { // Ears: long spoons that open to the front.
    const f = (p) => flip(p, s), E = [[0.05, 1.15, -0.018, 0.03, 0.024], [0.066, 1.23, -0.028, 0.046, 0.022], [0.082, 1.33, -0.034, 0.062, 0.019], [0.096, 1.44, -0.038, 0.062, 0.016], [0.108, 1.54, -0.04, 0.046, 0.013], [0.115, 1.6, -0.038, 0.024, 0.009], [0.117, 1.632, -0.036, 0.007, 0.006]], side = f([1, 0, -0.32]);
    const line = (l) => { const out = []; for (let i = 0; i < l.length - 1; i += 1) for (let q = 0; q < 4; q += 1) { const t = q / 4, p0 = l[Math.max(0, i - 1)], p1 = l[i], p2 = l[i + 1], p3 = l[Math.min(l.length - 1, i + 2)]; out.push(p1.map((v, k) => 0.5 * (2 * v + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * v + 4 * p2[k] - p3[k]) * t * t + (3 * v - p0[k] - 3 * p2[k] + p3[k]) * t ** 3))); } out.push(l.at(-1)); return out; };
    c.lump(0.03).add(leaf(line(E).map(f), side), (x, y) => { const a = smooth((y - 1.27) / 0.12), b = smooth((y - 1.43) / 0.12); return { [`ear${n}1`]: 1 - a, [`ear${n}2`]: a * (1 - b), [`ear${n}3`]: b }; }, 0.012, { reach: 0.05 });
    c.cut(leaf(line(E.slice(0, 6).map(([x, y, z, w, t], i) => [x + 0.0055, y + (i ? 0 : 0.035), z + 0.0175, w * (i ? 0.74 : 0.5), t * 0.95])).map(f), side), 0.012, { tag: 'ear' });
    // Arms, held out so that they touch nothing: small hands with three fingers and a thumb in front. Then long hind legs, longer feet.
    const S = [0.112, 0.805, 0.005], K = [0.236, 0.692, -0.03], H = [0.362, 0.566, 0.035], d = H.map((v, i) => v - K[i]), dl = Math.hypot(...d), u = d.map((v) => v / dl), across = (() => { const q = [-u[2] * u[0], -u[2] * u[1], 1 - u[2] * u[2]], l = Math.hypot(...q); return q.map((v) => v / l); })(), up = [u[1] * across[2] - u[2] * across[1], u[2] * across[0] - u[0] * across[2], u[0] * across[1] - u[1] * across[0]], at = (a, b, q = 0) => f(H.map((v, i) => v + u[i] * a + across[i] * b + up[i] * q));
    c.bone(`arm${n}`, 'chest', f(S)).bone(`fore${n}`, `arm${n}`, f(K)).bone(`paw${n}`, `fore${n}`, f(H));
    c.lump(0.035).add(drop(f(S), f(K), 0.052, 0.038), `arm${n}`, 0.03).add(drop(f(K), f(H), 0.038, 0.0265), `fore${n}`, 0.03).add(drop(at(0.022, -0.009), at(0.05, -0.012), 0.022, 0.0215), `paw${n}`, 0.02).add(drop(at(0.022, 0.009), at(0.05, 0.012), 0.022, 0.0215), `paw${n}`, 0.02);
    for (const [v, w, l] of [[-0.024, -0.031, 0.088], [0, 0, 0.098], [0.024, 0.029, 0.09]]) c.add(drop(at(0.055, v), at(l, w, 0.004), 0.0145, 0.0118), `paw${n}`, 0.007); c.add(drop(at(0.016, 0.022), at(0.044, 0.047, 0.006), 0.0135, 0.0108), `paw${n}`, 0.012);
    c.bone(`haunch${n}`, 'hips', f([0.1, 0.465, -0.02])).bone(`thigh${n}`, 'hips', f([0.1, 0.465, -0.02])).bone(`shank${n}`, `thigh${n}`, f([0.142, 0.305, 0.11])).bone(`foot${n}`, `shank${n}`, f([0.13, 0.075, -0.085])).bone(`toes${n}`, `foot${n}`, f([0.138, 0.03, 0.1]));
    c.lump(0.045).add(ball(f([0.11, 0.452, -0.022]), [0.104, 0.158, 0.166]), `haunch${n}`, 0.05).add(drop(f([0.13, 0.35, 0.066]), f([0.142, 0.305, 0.104]), 0.064, 0.057), `thigh${n}`, 0.02).add(drop(f([0.142, 0.305, 0.105]), f([0.13, 0.085, -0.08]), 0.052, 0.029), `shank${n}`, 0.035).add(drop(f([0.13, 0.05, -0.085]), f([0.137, 0.036, 0.1]), 0.034, 0.033), `foot${n}`, 0.03);
    for (const [x, q, z] of [[0.118, 0.11, 0.19], [0.138, 0.14, 0.205], [0.158, 0.169, 0.188]]) c.add(drop(f([x, 0.03, 0.1]), f([q, 0.022, z]), 0.024, 0.018), `toes${n}`, 0.012);
  }
  // The lower jaw, and the mouth between: a cut that smiles.
  c.lump(0.012).add(ball([0, 0.94, 0.112], [0.062, 0.032, 0.086]), 'jaw', 0.02, { reach: 0.012 }).add(ball([0, 0.942, 0.176], [0.042, 0.026, 0.036]), 'jaw', 0.03, { reach: 0.012 });
  const lips = (x) => 0.957 + 4.2 * x * x, mouth = (x, y, z) => Math.max(Math.abs(y - lips(x)) - 0.0052 * Math.sqrt(clamp01(1 - (x / 0.079) ** 2)) - 0.0004, Math.abs(x) - 0.079, 0.055 - z);
  const eyes = SIDES.map(([, s]) => eyeAt(c, [0.045 * s, 1.062, 0.03], [0.565 * s, 0.06, 0.823], 0.055, 0.3)); c.cut(mouth, 0.004, { all: true, tag: 'mouth' }).cut(drop([0, 1.018, 0.253], [0, 0.968, 0.247], 0.0035), 0.008, { all: true }); for (const e of eyes) c.cut(ball(e, 0.0535), 0.012, { all: true, tag: 'eye' });
  const whole = c.cuts.splice(0), plain = (p) => { const was = c.cuts; c.cuts = []; const d = c.field(...p); c.cuts = was; return d; }; c.cuts = whole;
  const C = Object.fromEntries(Object.entries({ back: '#83592b', side: '#a5703a', gold: '#b57f42', cream: '#f0e0c2', white: '#fbf4e6', ear: '#8d6334', black: '#1b1310', pink: '#d8937f', deep: '#5a1a18', tongue: '#d9706a', nape: '#7a5229', foot: '#bd8b50' }).map(([k, v]) => [k, hex(v)]));
  const look = ([x, y, z], n, w, deep) => {
    const has = (re) => Object.entries(w).reduce((s, [k, v]) => s + (re.test(k) ? v : 0), 0), head = has(/^(head|jaw|lip)/), ear = has(/^ear/), leg = has(/^(haunch|thigh|shank|foot|toes)/), foot = has(/^(foot|toes)/), arm = has(/^(arm|fore|paw)/), paw = has(/^paw/), tail = has(/^tail/), a = Math.abs(x), inside = plain([x, y, z]);
    if (z > 0.06 && y > 0.9 && y < 1.0 && inside < -0.0045 && Math.abs(y - lips(x)) < 0.02) { const low = n[1] > 0.2; return { color: low ? tone(C.deep, C.tongue, smooth((0.046 - a) / 0.014)) : C.deep, hair: 0, deep: mix(0.55, 1, clamp01((inside + 0.05) / 0.045)), one: 1, comb: [0, 0, -1] }; }
    let col = tone(C.side, C.back, smooth((-n[2] + 0.15) / 0.9)), hair = 0.86, comb = [0, -1, -0.12];
    // White below: throat, breast and belly; the breast itself warm.
    const front = smooth((n[2] - 0.35) / 0.4) * smooth((mix(0.08, 0.122, smooth((y - 0.56) / 0.14)) - a) / 0.04) * (1 - arm); col = tone(col, C.cream, front * (y < 0.7 || y > 0.86 ? 1 : 0.72)); if (y > 0.68 && y < 0.9) hair = mix(hair, 1, front);
    if (leg > 0.02) { let l = tone(tone(C.gold, C.side, smooth((a - 0.09) / 0.07)), C.back, 0.4 * smooth((-n[2] - 0.1) / 0.8)); l = tone(l, C.cream, smooth((0.066 - a) / 0.026) * smooth((n[2] + 0.2) / 0.5)); l = tone(l, C.foot, foot); l = tone(l, C.cream, foot * smooth((z - 0.09) / 0.08)); col = tone(col, l, clamp01(leg * 1.3)); hair = mix(hair, mix(0.74, 0.18, smooth((0.32 - y) / 0.22)), leg); if (foot > 0.5) comb = [0, 0.1, 1]; }
    if (arm > 0.02) { let l = tone(C.gold, C.side, 0.6 * smooth((-n[2] + 0.1) / 0.9)); l = tone(l, C.foot, smooth((a - 0.24) / 0.1)); l = tone(l, C.cream, paw * 0.75); col = tone(col, l, clamp01(arm * 1.3)); hair = mix(hair, mix(0.46, 0.06, smooth((0.6 - y) / 0.15)), arm); }
    if (tail > 0.05) { col = tone(col, n[1] > 0.1 || n[2] < -0.75 ? tone(C.white, C.black, smooth((n[1] - 0.1) / 0.5)) : C.white, clamp01(tail * 1.6)); hair = mix(hair, 1, tail); comb = [0, 0.4, -1]; }
    if (head > 0.02) {
      let h = tone(C.gold, C.back, smooth((n[1] * 0.6 - n[2] * 0.7 + 0.05) / 0.8)); h = tone(h, C.side, 0.5 * smooth((y - 1.08) / 0.06) * smooth(n[2])); h = tone(h, C.nape, 0.7 * smooth((-z - 0.03) / 0.07));
      const e = Math.min(...eyes.map((q) => Math.hypot(x - q[0], y - q[1], z - q[2]))); h = tone(h, C.cream, 0.8 * smooth((0.079 - e) / 0.02)); h = tone(h, C.nape, 0.8 * smooth((0.0605 - e) / 0.004));
      h = tone(h, C.cream, smooth((1.0 - y - 0.16 * (a - 0.03)) / 0.03) * smooth((z - 0.02) / 0.06)); h = tone(h, C.white, smooth((0.962 - y) / 0.02) * smooth((z - 0.03) / 0.05)); h = tone(h, C.cream, 0.7 * smooth((z - 0.185) / 0.03) * smooth((1.02 - y) / 0.02)); h = tone(h, C.pink, 0.8 * smooth((0.034 - Math.hypot(x, (y - 1.026) * 1.2, z - 0.243)) / 0.012));
      col = tone(col, h, clamp01(head * 1.3)); hair = mix(hair, mix(0.62, 0.1, smooth((z - 0.05) / 0.11)) * mix(0.25, 1, smooth((e - 0.057) / 0.03)), head); if (Math.abs(y - lips(x)) < 0.02 && z > 0.06) hair *= 0.4; comb = [x * 0.6, 0.15 - 0.5 * smooth((1.02 - y) / 0.05), -1].map((v, i) => mix([0, -1, -0.1][i], v, smooth(head * 1.2)));
    }
    if (ear > 0.02) { const k = clamp01((y - 1.17) / 0.46), inner = inside < 0.02 && c.groups.some((g) => g.cuts.some((q) => q.tag === 'ear' && q.shape(x, y, z) < 0.0035)) ? smooth((n[2] - 0.1) / 0.35) : 0; let l = tone(tone(C.ear, C.gold, 0.35 * smooth(n[2])), C.black, smooth((k - 0.76) / 0.1)); l = tone(l, tone(C.pink, C.cream, 0.25 + 0.5 * smooth((k - 0.55) / 0.3)), inner * (1 - 0.8 * smooth((k - 0.8) / 0.12))); col = tone(col, l, clamp01(ear * 1.4)); hair = mix(hair, mix(0.2, 0.05, inner), ear); comb = [0, 1, 0]; }
    // He stretches, sits and curls up: a deep shadow made for one pose would be a dark spot in all the others.
    return { color: col, hair, deep: mix(mix(0.86, 0.35, clamp01(head * 1.2 + ear)), 1, deep), one: 0, two: clamp01(head * 1.2), comb };
  };
  const made = await c.bake({ box: [[-0.5, -0.02, -0.29], [0.5, 1.67, 0.31]], h: 0.0062, tris: 4000, look, soft: 9 }); made.marks = { eyes: eyes.map((e) => e.map((v) => Math.round(v * 1e4) / 1e4)), eye: 0.055, nose: [0, 1.0285, 0.2415], teeth: [0, 0.9535, 0.2265] }; await write('hare', 'The hare', made);
}

/* ------------------------------------------------------------ the tortoise -- */

/** The shell: a high dome, `rho` 0 on top to 1 at the rim, `th` round it (0 is the front). Its plates: five along the back, four on each side, a ring at the rim. */
const DOME = { long: 0.43, wide: 0.335, high: 0.315, rim: 0.235 };
const dome = (rho, th) => { const a = rho * Math.PI / 2, f = Math.sin(a) ** 0.92, y = Math.max(0, Math.cos(a)) ** 0.82, s = Math.sin(th), c = Math.cos(th), q = (Math.abs(s) ** 2.4 + Math.abs(c) ** 2.4) ** (-1 / 2.4), out = 1 + 0.07 * smooth((rho - 0.84) / 0.16), lift = 0.02 * smooth((rho - 0.88) / 0.12) + 0.05 * smooth((rho - 0.75) / 0.25) * Math.max(0, c) ** 6 + 0.03 * smooth((rho - 0.8) / 0.2) * Math.max(0, -c) ** 6; return [DOME.wide * s * q * f * out, DOME.rim + DOME.high * y + lift, DOME.long * c * q * f * out]; };
const PLATES = (() => { const l = []; for (const z of [0.76, 0.4, 0.0, -0.41, -0.78]) l.push([Math.abs(z), z > 0 ? 0 : Math.PI]); for (const s of [1, -1]) for (const [r, a] of [[0.66, 0.72], [0.6, 1.3], [0.6, 1.88], [0.68, 2.48]]) l.push([r, a * s]); return l.map(([r, a]) => { const rho = r < 0.03 ? 0.02 : r; return { p: dome(rho * 0.86, a), rays: 8 }; }); })(), RIM = 24, EDGE = 0.84;
/** What the shell is like at a spot: `up` how high its plate stands there (0 in the groove to 1), `far` from the plate's heart (0 to 1), `turn` round it, `who` which plate. */
function plateAt(rho, th) {
  if (rho > EDGE) { const n = ((th / (Math.PI * 2)) * RIM + RIM * 2) % 1, who = 20 + (Math.floor((th / (Math.PI * 2)) * RIM + RIM * 2) % RIM), a = Math.abs(n - 0.5) * 2, b = (rho - EDGE) / (1 - EDGE), side = Math.min((1 - a) * 0.055, b * 0.075); return { up: smooth(side / 0.012), far: Math.hypot((n - 0.5) * 1.6, (1 - b) * 1.05), turn: Math.atan2(n - 0.5, 1 - b), who, peak: 0.35 }; }
  const p = dome(rho, th); let one = 9, two = 9, who = 0, q = null; PLATES.forEach((o, i) => { const d = Math.hypot((p[0] - o.p[0]) * (i < 5 ? 1.12 : 1), (p[1] - o.p[1]) * 0.9, p[2] - o.p[2]) - (i < 5 ? 0.006 : 0); if (d < one) { two = one; one = d; who = i; q = o; } else if (d < two) two = d; });
  const side = Math.min((two - one) * 0.5, (EDGE - rho) * 0.5), dx = p[0] - q.p[0], dz = p[2] - q.p[2], dy = p[1] - q.p[1], turn = who < 5 ? Math.atan2(dx, dz) : Math.atan2(dz, -dy * 1.1 - Math.abs(dx) * 0.4 * Math.sign(dy)); return { up: smooth(side / 0.012), far: clamp01(one / 0.15), turn, who, peak: 1 };
}
async function tortoise() {
  const c = new Clay(); c.bone('body', null, [0, 0.27, 0]).bone('neck1', 'body', [0, 0.27, 0.27]).bone('neck2', 'neck1', [0, 0.335, 0.385]).bone('neck3', 'neck2', [0, 0.43, 0.475]).bone('head', 'neck3', [0, 0.51, 0.545]).bone('jaw', 'head', [0, 0.505, 0.6]).bone('tail', 'body', [0, 0.2, -0.38]);
  c.lump(0).add(ball([0, 0.255, 0], [0.27, 0.07, 0.35]), 'body').add(ball([0, 0.195, 0], [0.255, 0.05, 0.34]), 'body', 0.03).add(ball([0, 0.275, 0.29], [0.125, 0.085, 0.06]), { body: 0.7, neck1: 0.3 }, 0.06).add(drop([0, 0.27, 0.24], [0, 0.335, 0.385], 0.104, 0.088), 'neck1', 0.06).add(drop([0, 0.335, 0.385], [0, 0.43, 0.475], 0.088, 0.079), 'neck2', 0.04).add(drop([0, 0.43, 0.475], [0, 0.51, 0.55], 0.079, 0.076), 'neck3', 0.04).add(drop([0, 0.2, -0.36], [0, 0.115, -0.465], 0.04, 0.012), 'tail', 0.04);
  for (const [y, z, r] of [[0.318, 0.352, 0.099], [0.352, 0.402, 0.091], [0.39, 0.438, 0.087], [0.432, 0.474, 0.083]]) c.add(ball([0, y, z], [r, 0.02, r * 0.86], [-0.72, 0, 0]), y < 0.34 ? 'neck1' : y < 0.42 ? 'neck2' : 'neck3', 0.014);
  // The head: round and wise, a blunt beak that smiles.
  c.add(ball([0, 0.545, 0.605], [0.108, 0.1, 0.12]), 'head', 0.05).add(ball([0, 0.6, 0.6], [0.082, 0.052, 0.09]), 'head', 0.04).add(drop([0, 0.545, 0.665], [0, 0.522, 0.728], 0.07, 0.044), 'head', 0.05); for (const [, s] of SIDES) c.add(ball([0.056 * s, 0.51, 0.63], [0.062, 0.055, 0.075]), 'head', 0.04);
  for (const [n, s] of SIDES) {
    const f = (p) => flip(p, s); c.bone(`arm${n}`, 'body', f([0.185, 0.245, 0.24])).bone(`fore${n}`, `arm${n}`, f([0.285, 0.18, 0.31])).bone(`hand${n}`, `fore${n}`, f([0.275, 0.058, 0.335]));
    c.lump(0.05).add(drop(f([0.17, 0.25, 0.22]), f([0.285, 0.18, 0.31]), 0.088, 0.077), { [`arm${n}`]: 0.85, body: 0.15 }, 0.04).add(drop(f([0.285, 0.18, 0.31]), f([0.275, 0.07, 0.335]), 0.077, 0.068), `fore${n}`, 0.04).add(ball(f([0.276, 0.04, 0.345]), [0.074, 0.044, 0.078]), `hand${n}`, 0.035);
    for (const [x, z] of [[0.226, 0.392], [0.25, 0.412], [0.277, 0.42], [0.304, 0.412], [0.327, 0.39]]) c.add(drop(f([x, 0.03, z - 0.012]), f([x + (x - 0.277) * 0.12, 0.013, z + 0.013]), 0.0155, 0.009), `hand${n}`, 0.006, { tag: 'claw' });
    c.bone(`thigh${n}`, 'body', f([0.17, 0.235, -0.25])).bone(`shank${n}`, `thigh${n}`, f([0.265, 0.17, -0.22])).bone(`foot${n}`, `shank${n}`, f([0.255, 0.055, -0.275]));
    c.lump(0.05).add(drop(f([0.155, 0.24, -0.25]), f([0.265, 0.17, -0.225]), 0.09, 0.08), { [`thigh${n}`]: 0.85, body: 0.15 }, 0.04).add(drop(f([0.265, 0.17, -0.225]), f([0.255, 0.07, -0.27]), 0.078, 0.066), `shank${n}`, 0.04).add(ball(f([0.256, 0.04, -0.26]), [0.07, 0.044, 0.08]), `foot${n}`, 0.035);
    for (const [x, z] of [[0.222, -0.196], [0.245, -0.183], [0.27, -0.183], [0.294, -0.197]]) c.add(drop(f([x, 0.029, z - 0.012]), f([x + (x - 0.258) * 0.12, 0.013, z + 0.011]), 0.0155, 0.009), `foot${n}`, 0.006, { tag: 'claw' });
  }
  c.lump(0.012).add(ball([0, 0.478, 0.655], [0.068, 0.028, 0.08]), 'jaw', 0.02, { reach: 0.012 }).add(ball([0, 0.483, 0.7], [0.04, 0.022, 0.034]), 'jaw', 0.03, { reach: 0.012 });
  // The mouth goes from the tip of the beak far back along the cheek, and up there: he smiles.
  const lips = (z) => 0.4935 + 0.05 * smooth((0.735 - z) / 0.16) ** 1.7, mouth = (x, y, z) => Math.max(Math.abs(y - lips(z)) - 0.0042 * smooth((z - 0.592) / 0.05) - 0.0003, 0.592 - z), whole = c.cuts, eyes = SIDES.map(([, s]) => eyeAt(c, [0.03 * s, 0.565, 0.6], [0.66 * s, 0.1, 0.745], 0.047, 0.42));
  c.cut(mouth, 0.003, { all: true, tag: 'mouth' }); for (const e of eyes) c.cut(ball(e, 0.0458), 0.01, { all: true }); for (const [, s] of SIDES) c.cut(ball([0.014 * s, 0.541, 0.768], 0.0055), 0.004, { all: true });
  const plain = (p) => { const was = c.cuts; c.cuts = []; const d = c.field(...p); c.cuts = was; return d; }; void whole;
  const C = Object.fromEntries(Object.entries({ skin: '#765a33', dark: '#3a2a1a', pale: '#bfa062', face: '#a57f46', horn: '#3d2c1c', deep: '#5a1f1a', tongue: '#d3776b', beak: '#e2c88e', belly: '#c9a65a', ray: '#3b2816', lid: '#b89a62' }).map(([k, v]) => [k, hex(v)])), claws = c.groups.flatMap((g) => g.list.filter((p) => p.tag === 'claw'));
  const look = ([x, y, z], n, w, deep) => {
    const has = (re) => Object.entries(w).reduce((s, [k, v]) => s + (re.test(k) ? v : 0), 0), head = has(/^(head|jaw)/), limb = has(/^(arm|fore|hand|thigh|shank|foot)/), a = Math.abs(x), inside = plain([x, y, z]);
    if (z > 0.6 && head > 0.6 && inside < -0.004 && Math.abs(y - lips(z)) < 0.02) return { color: n[1] > 0.2 ? tone(C.deep, C.tongue, smooth((0.045 - a) / 0.014)) : C.deep, hair: 0, deep: 0.8, one: 1 };
    let col = tone(C.skin, C.pale, 0.35 * smooth(-n[1])), size = 0.18; col = tone(col, C.dark, 0.35 * smooth(n[1] * 0.8 + 0.1)); if (limb > 0.02) { col = tone(col, tone(C.skin, C.pale, 0.5 * smooth((0.16 - y) / 0.12)), limb); size = mix(size, 1, smooth(limb * 1.2) * smooth((0.3 - y) / 0.06)); }
    if (y < 0.21 && a < 0.25 && Math.abs(z) < 0.33 && limb < 0.4) { col = tone(C.belly, C.ray, 0.6 * smooth(Math.sin(Math.atan2(x, z % 0.2) * 7) * 2)); size = 0; }
    if (head > 0.02) { let h = tone(C.face, C.skin, 0.8 * smooth((y - 0.585) / 0.05) + 0.4 * smooth((0.56 - z) / 0.06)); h = tone(h, C.dark, 0.55 * smooth((y - 0.61) / 0.03) * smooth(0.5 + 0.5 * Math.sin(a * 95 + 1.6) * Math.sin(z * 80))); h = tone(h, C.pale, 0.75 * smooth((0.53 - y) / 0.03)); h = tone(h, C.beak, 0.85 * smooth((z - 0.672 + 0.5 * Math.abs(y - 0.505)) / 0.02) * smooth((0.532 - y) / 0.012)); const e = Math.min(...eyes.map((q) => Math.hypot(x - q[0], y - q[1], z - q[2]))); h = tone(h, C.dark, 0.7 * smooth((0.053 - e) / 0.004)); h = tone(h, C.pale, 0.4 * smooth((0.075 - e) / 0.015) * (e > 0.054 ? 1 : 0)); if (Math.hypot(a - 0.014, y - 0.541, z - 0.768) < 0.0085) h = C.horn; col = tone(col, h, smooth(head * 1.2)); size = mix(size, 0.12 + 0.35 * smooth((y - 0.59) / 0.03), head); }
    for (const p of claws) if (p.shape(x, y, z) < 0.002) { col = tone(C.horn, C.pale, 0.35 * smooth((y - 0.01) / 0.03)); size = 0; }
    return { color: col, hair: size, deep: mix(0.25, 1, deep), one: 0, two: head };
  };
  const made = await c.bake({ box: [[-0.4, -0.02, -0.52], [0.4, 0.7, 0.8]], h: 0.0056, tris: 3900, look, soft: 9 }), r4 = (v) => Math.round(v * 1e4) / 1e4; made.marks = { eyes: eyes.map((e) => e.map(r4)), eye: 0.047 };
  // The shell as a net of its own, its plates raised to blunt cones; the picture on it is textures/pagdandi_shell.webp (tools/build/pagdandi-pictures.js).
  const R = 30, A = 72, at = [], uv = [], idx = [], put = (rho, th) => { const p = dome(rho, th), e = 0.004, a = dome(Math.min(1, rho + e), th), b = dome(Math.max(0.0001, rho - e), th), q = dome(rho, th + e), o = dome(rho, th - e), u = a.map((v, i) => v - b[i]), v = q.map((k, i) => k - o[i]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map((k) => k / l); if (n[1] < 0 && rho < 0.8) n = n.map((k) => -k); const s = plateAt(rho, th), h = (0.03 * clamp01(1 - s.far) ** 1.15 * s.peak + 0.007) * s.up; return p.map((k, i) => k + n[i] * h); };
  for (let j = 0; j <= R; j += 1) for (let i = 0; i <= A; i += 1) { const rho = Math.max(0.0005, (j / R) ** 0.9), th = (i / A) * Math.PI * 2; at.push(...put(rho, th)); uv.push(0.5 + 0.49 * rho * Math.sin(th), 0.5 + 0.49 * rho * Math.cos(th)); }
  for (const [k, y, s] of [[1, -0.02, 0.985], [2, -0.026, 0.86]]) for (let i = 0; i <= A; i += 1) { const th = (i / A) * Math.PI * 2, p = put(1, th); at.push(p[0] * s, p[1] + y, p[2] * s); uv.push(0.5 + 0.49 * Math.sin(th), 0.5 + 0.49 * Math.cos(th)); void k; }
  for (let j = 0; j < R + 2; j += 1) for (let i = 0; i < A; i += 1) { const a = j * (A + 1) + i, b = a + A + 1; if (j) idx.push(a, b, a + 1); idx.push(a + 1, b, b + 1); }
  made.shell = await packed(at, uv, 2, idx, 2700); await write('tortoise', 'The tortoise', made);
}
export { DOME, EDGE, PLATES, RIM, dome, plateAt };

/* ---------------------------------------------------------------- the snail -- */

async function snail() {
  const c = new Clay(); c.bone('foot', null, [0, 0.02, 0]).bone('tail', 'foot', [0, 0.02, -0.06]).bone('neck', 'foot', [0, 0.045, 0.1]).bone('head', 'neck', [0, 0.135, 0.165]).bone('jaw', 'head', [0, 0.14, 0.175]);
  c.lump(0).add(drop([0, 0.012, -0.2], [0, 0.03, -0.05], 0.008, 0.036), 'tail').add(drop([0, 0.03, -0.05], [0, 0.036, 0.09], 0.036, 0.042), 'foot', 0.02).add(ball([0, 0.014, -0.01], [0.055, 0.016, 0.14]), 'foot', 0.03).add(drop([0, 0.045, 0.09], [0, 0.135, 0.16], 0.042, 0.04), 'neck', 0.03).add(ball([0, 0.155, 0.178], [0.049, 0.045, 0.05]), 'head', 0.03).add(ball([0, 0.142, 0.205], [0.036, 0.028, 0.03]), 'head', 0.02);
  for (const [n, s] of SIDES) { const f = (p) => flip(p, s); c.bone(`stalk${n}`, 'head', f([0.02, 0.185, 0.18])).bone(`arm${n}`, 'head', f([0.024, 0.145, 0.215])); c.lump(0.012).add(drop(f([0.02, 0.18, 0.18]), f([0.046, 0.262, 0.192]), 0.0125, 0.0105), `stalk${n}`, 0.01, { reach: 0.008 }); c.lump(0.01).add(drop(f([0.026, 0.142, 0.212]), f([0.04, 0.128, 0.256]), 0.0095, 0.0085), `arm${n}`, 0.01, { reach: 0.008 }).add(ball(f([0.041, 0.127, 0.258]), 0.0115), `arm${n}`, 0.008, { reach: 0.008 }); }
  c.lump(0.006).add(ball([0, 0.124, 0.2], [0.03, 0.013, 0.028]), 'jaw', 0.02, { reach: 0.008 }); const lips = (x) => 0.1305 + 7 * x * x; c.cut((x, y, z) => Math.max(Math.abs(y - lips(x)) - 0.0024 * Math.sqrt(clamp01(1 - (x / 0.034) ** 2)), Math.abs(x) - 0.034, 0.188 - z), 0.002, { all: true });
  const C = { skin: hex('#94704a'), dark: hex('#5c4029'), pale: hex('#c29d68'), deep: hex('#7a3328') }, look = ([x, y, z], n, w, deep) => { if (z > 0.19 && Math.abs(y - lips(x)) < 0.006 && Math.abs(x) < 0.034 && Math.abs(n[1]) > 0.55 && z < 0.228) return { color: C.deep, hair: 0, deep: 1, one: 1 }; let col = tone(C.skin, C.dark, 0.7 * smooth(n[1] * 0.6 + 0.2) * (1 - (w.head ?? 0) * 0.7)); col = tone(col, C.pale, smooth((0.03 - y) / 0.02)); col = tone(col, C.pale, 0.5 * (w.head ?? 0) * smooth(n[2])); return { color: col, hair: 0.75 * smooth((0.6 - (w.head ?? 0)) * 2), deep: mix(0.45, 1, deep), one: 0.35 }; };
  const made = await c.bake({ box: [[-0.09, -0.01, -0.22], [0.09, 0.29, 0.28]], h: 0.0034, tris: 1100, look, soft: 7 });
  // Its house: a tube that grows as it winds, three times round.
  const at = [], col = [], idx = [], T = 62, N = 12, turns = 2.7, a1 = hex('#a4501b'), a2 = hex('#36190a'), a3 = hex('#dc9c48'); for (let i = 0; i <= T; i += 1) { const k = i / T, g = Math.exp((k - 1) * 2.4), a = 2.45 + (1 - k) * turns * Math.PI * 2, r = 0.068 * g, R0 = 0.074 * g, side = 0.05 * (1 - g); for (let j = 0; j <= N; j += 1) { const b = (j / N) * Math.PI * 2, rib = 1 + 0.018 * Math.sin(i * 2.6), q = R0 + r * Math.cos(b) * rib; at.push(side * 0.4 + r * Math.sin(b) * 0.86 * rib, 0.158 + Math.sin(a) * -q, -0.03 + Math.cos(a) * -q); const band = Math.sin(b) > 0 ? 1 : 0.7, hue = tone(tone(a3, a1, 0.5 + 0.5 * Math.cos(b)), a2, clamp01(0.75 * smooth((Math.cos(b * 2 + 0.5) - 0.35) / 0.3) * band + 0.92 * smooth((Math.sin(i * 0.92 + 0.9 * Math.sin(b * 2)) - 0.1) / 0.4))); col.push(...hue.map((v) => v * mix(0.62, 1, smooth((Math.cos(b) + 0.95) / 0.7)))); } }
  for (let i = 0; i < T; i += 1) for (let j = 0; j < N; j += 1) { const a = i * (N + 1) + j, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  made.shell = await packed(at, col, 3, idx, 0); made.marks = { eyes: [[0.0475, 0.268, 0.194], [-0.0475, 0.268, 0.194]], eye: 0.0235 }; await write('snail', 'The snail', made);
}

if (process.argv[1]?.endsWith('pagdandi-shapes.js')) for (const [name, make] of Object.entries({ hare, tortoise, snail })) if (!only.length || only.includes(name)) await make();
