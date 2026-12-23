/**
 * The animals of "States of India" (rajyayatra.js): camels, a lion and a
 * lioness, a tiger and a one-horned rhinoceros, all soft toys made by one hand
 * (rajyayatra-clay.js) with bright eyes and a small smile. And how they move:
 * the walk, the swim, lying down, the head that turns.
 *
 * Every one looks along +z and stands on y = 0; `tall` is how high it is in its
 * own measures. Registers nothing.
 */

import { drawLine, eyeStuff, eyes, giveEyes, giveMouth, inkOf, openMouth, orb, piece, roll, sculpt, stand } from './rajyayatra-clay.js';
import { place } from './terrain.js';

const PI = Math.PI;

/**
 * The bones and the legs that all four-footed ones share.
 *   hip   [how far to the side, how high, how far forward] of the front legs, and of the hind legs
 *   leg   thickness at the top, the knee and the ankle
 *   paw   [wide, high, long, how far forward]
 */
function fourLegs({ front, hind, leg, paw, coat, foot = coat, thigh = 1.35, k = 0.07 }) {
  const bones = { body: [null, [0, hind[1], hind[2]]], chest: ['body', [0, front[1], front[2] - 0.06]] };
  const lumps = [];
  for (const [end, parent, [x, y, z], fat] of [['F', 'chest', front, 1.12], ['H', 'body', hind, thigh]]) {
    for (const [side, s] of [['L', 1], ['R', -1]]) {
      bones[`leg${end}${side}`] = [parent, [x * s, y, z]];
      bones[`shin${end}${side}`] = [`leg${end}${side}`, [x * s, y * 0.52, z]];
    }
    const knee = y * 0.52;
    lumps.push(
      { m: true, bone: `leg${end}*`, a: [x, y, z], b: [x, knee, z], r0: leg[0] * fat, r1: leg[1], c: coat, k },
      { m: true, bone: `shin${end}*`, a: [x, knee, z], b: [x, paw[1] * 1.1, z], r0: leg[1], r1: leg[2], c: coat, k: 0.05 },
      { m: true, bone: `shin${end}*`, o: [x, paw[1], z + paw[3]], r: [paw[0], paw[1], paw[2]], c: foot, k: 0.03 },
    );
  }
  return { bones, lumps };
}
/** A chain of bones through `points`, named key1, key2 ...; and the clay round them. */
function chain(key, parent, points, radii, color, k = 0.04) {
  const bones = {}, lumps = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    bones[`${key}${i + 1}`] = [i ? `${key}${i}` : parent, points[i]];
    lumps.push({ bone: `${key}${i + 1}`, a: points[i], b: points[i + 1], r0: radii[i], r1: radii[i + 1], c: Array.isArray(color) ? color[i] : color, k });
  }
  return { bones, lumps };
}

/** A pair of ears that can turn: `parts(s)` are made about the place where the ear joins. */
function ears(pet, bone, at, parts) {
  pet.ears = [1, -1].map((s) => {
    const { at: on } = pet.touch([at[0] * s, at[1], at[2]], [-at[3] * s, -at[4], -(at[5] ?? 0)]);
    const ear = new THREE.Group();
    ear.position.copy(on);
    ear.add(piece(parts(s)));
    pet.fasten(bone, ear);
    ear.userData.home = ear.rotation.clone();
    ear.userData.side = s;
    return ear;
  });
}
const roundEar = (color, inner, r, tilt = 0.35) => (s) => [
  orb(s * r * 0.2, r * 0.45, 0, r, r, r * 0.42, color, { rz: -s * tilt }),
  orb(s * r * 0.2, r * 0.42, r * 0.24, r * 0.66, r * 0.66, r * 0.25, inner, { rz: -s * tilt }, [1, 1]),
];
/** A leaf-shaped ear: `h` long, `w` wide, leaning out by `tilt`. */
const leafEar = (color, inner, w, h, tilt, tip = null) => (s) => [
  orb(s * Math.sin(tilt) * h * 0.8, Math.cos(tilt) * h * 0.8, 0, w, h, w * 0.42, color, { rz: -s * tilt }),
  orb(s * Math.sin(tilt) * h * 0.8, Math.cos(tilt) * h * 0.78, w * 0.22, w * 0.62, h * 0.72, w * 0.3, inner, { rz: -s * tilt }, [1, 1]),
  ...(tip ? [orb(s * Math.sin(tilt) * h * 1.52, Math.cos(tilt) * h * 1.52, 0, w * 0.45, h * 0.3, w * 0.36, tip, { rz: -s * tilt })] : []),
];
const nose = (pet, bone, p, way, r, color = '#2b1a16') => {
  const { at } = pet.touch(p, way);
  pet.fasten(bone, piece([
    orb(at.x, at.y, at.z, r[0], r[1], r[2], color, {}, [0.85, 1.1], 16),
    orb(at.x - r[0] * 0.3, at.y + r[1] * 0.5, at.z + r[2] * 0.72, r[0] * 0.24, r[1] * 0.2, r[2] * 0.2, '#ffffff', {}, [1, 1], 8),
  ], eyeStuff(), false));
};
const FORWARD = [0, 0, -1];

/* ----------------------------------------------------------- lion, tiger -- */

/** The big cats are one shape. */
function bigCat(name, { coat, pale, tip, pattern, paints = [] }) {
  const set = fourLegs({ front: [0.125, 0.42, 0.2], hind: [0.13, 0.42, -0.3], leg: [0.1, 0.078, 0.07], paw: [0.088, 0.052, 0.112, 0.034], coat, thigh: 1.4 });
  const tail = chain('tail', 'body', [[0, 0.52, -0.42], [0, 0.55, -0.56], [0, 0.55, -0.7], [0, 0.55, -0.84], [0, 0.55, -0.97]], [0.04, 0.034, 0.032, 0.032, 0.034], coat, 0.03);
  if (tip) tail.lumps.push({ bone: 'tail4', o: [0, 0.55, -1.0], r: [0.062, 0.062, 0.1], c: tip, k: 0.03 });
  const pet = sculpt({
    name, melt: 0.07, cell: 0.028,
    bones: { ...set.bones, neck: ['chest', [0, 0.56, 0.24]], head: ['neck', [0, 0.7, 0.34]], ...tail.bones },
    lumps: [
      { bone: 'body', a: [0, 0.475, -0.27], b: [0, 0.475, -0.05], r0: 0.18, r1: 0.172, c: coat },
      { bone: 'chest', a: [0, 0.475, -0.05], b: [0, 0.5, 0.2], r0: 0.172, r1: 0.195, c: coat },
      { bone: 'neck', a: [0, 0.56, 0.24], b: [0, 0.72, 0.34], r0: 0.16, r1: 0.15, c: coat },
      { bone: 'head', o: [0, 0.79, 0.4], r: [0.21, 0.192, 0.185], c: coat },
      { m: true, bone: 'head', o: [0.105, 0.725, 0.47], r: [0.09, 0.08, 0.09], c: coat, k: 0.05 },
      { bone: 'head', a: [0, 0.8, 0.5], b: [0, 0.755, 0.6], r0: 0.07, r1: 0.048, c: coat, k: 0.05 },
      { m: true, bone: 'head', o: [0.045, 0.71, 0.585], r: [0.066, 0.052, 0.062], c: coat, k: 0.035 },
      { bone: 'head', o: [0, 0.655, 0.55], r: [0.06, 0.042, 0.055], c: coat, k: 0.03 },
      ...set.lumps, ...tail.lumps,
    ],
    paints: [
      { o: [0.045, 0.695, 0.6], r: [0.085, 0.062, 0.1], c: pale },
      { o: [0, 0.64, 0.56], r: [0.075, 0.055, 0.09], c: pale },
      { o: [0, 0.3, 0], r: [0.13, 0.075, 0.42], c: pale, soft: 0.25 },
      ...paints,
    ],
    pattern,
  });
  giveEyes(pet, 'head', [0.092, 0.825, 0.75], [0, 0, -1], 0.046, { iris: '#8a4a12' });
  nose(pet, 'head', [0, 0.762, 0.8], FORWARD, [0.042, 0.028, 0.024], '#7a3426');
  giveMouth(pet, 'head', [[0.1, 0.712, 0.8], [0.075, 0.69, 0.8], [0.038, 0.684, 0.8], [0, 0.708, 0.8], [-0.038, 0.684, 0.8], [-0.075, 0.69, 0.8], [-0.1, 0.712, 0.8]], FORWARD, 0.0075, { open: [0.068, 0.07, 0.045], drop: 0.55 });
  // Brows set high and round: a friendly king.
  for (const s of [1, -1]) drawLine(pet, 'head', [[s * 0.058, 0.918, 0.8], [s * 0.095, 0.916, 0.8], [s * 0.128, 0.89, 0.8]], FORWARD, 0.008, '#5a3014');
  pet.legs = { y: 0.42, front: 0.2, hind: -0.3 };
  return pet;
}

function lioness() {
  const pet = bigCat('lioness', { coat: '#eeb45a', pale: '#fff0cd', tip: '#7a3c14' });
  ears(pet, 'head', [0.15, 1.05, 0.4, 0.25, 1], roundEar('#e2a347', '#ffd9a0', 0.07));
  return Object.assign(pet, { tall: 1.06 });
}

function lion() {
  const pet = bigCat('lion', { coat: '#f2ac35', pale: '#ffe6b4', tip: '#7a3c14' });
  ears(pet, 'head', [0.2, 1.05, 0.42, 0.5, 1], roundEar('#e0982a', '#ffd9a0', 0.062));
  // His mane: three rings of thick locks behind his face, brown and darker brown.
  const locks = [];
  const mid = [0, 0.775, 0.33];
  for (const [count, far, deep, long, wide, colours, off] of [
    [13, 0.27, -0.09, 0.135, 0.078, ['#6d3310', '#7a3c14'], 0.24],
    [13, 0.25, 0.0, 0.12, 0.074, ['#8a4818', '#7f4015'], 0],
    [15, 0.205, 0.075, 0.085, 0.056, ['#a65c20', '#97511c'], 0.2],
  ]) {
    for (let i = 0; i < count; i += 1) {
      const a = ((i + off) / count) * PI * 2, low = Math.max(0, -Math.cos(a));
      const r = far * (1 + 0.1 * low);
      locks.push(orb(mid[0] + Math.sin(a) * r, mid[1] + Math.cos(a) * r, mid[2] + deep - low * 0.02, wide, long * (1 + 0.4 * low), wide * 1.1, colours[i % 2], { rz: -a, }, [0.82, 1.08], 12));
    }
  }
  pet.mane = new THREE.Group();
  const lay = piece(locks);
  lay.position.set(-mid[0], -mid[1], -mid[2]);
  pet.mane.position.set(...mid);
  pet.mane.add(lay);
  pet.fasten('head', pet.mane);
  pet.crownAt = [0, 1.02, 0.36];
  return Object.assign(pet, { tall: 1.13 });
}

function tiger() {
  // How far along he is (0 at his nose, 1 at the tail's tip) says when a stripe lights up.
  const pet = bigCat('tiger', {
    coat: '#f58220', pale: '#fffaf0',
    paints: [
      { o: [0.135, 0.735, 0.52], r: [0.075, 0.075, 0.13], c: '#fffaf0' },
      { o: [0.092, 0.895, 0.56], r: [0.05, 0.03, 0.09], c: '#fffaf0' },
      { o: [0, 0.4, 0.42], r: [0.12, 0.16, 0.12], c: '#fffaf0', soft: 0.15 },
    ],
    pattern: {
      code: `
        float headed = smoothstep(.34, .4, rest.z) * smoothstep(.6, .66, rest.y);
        float tailed = step(rest.z, -.455);
        // Down his side: thick along his back, thin and pointed as they run down. Shorter ones stand between.
        float along = rest.z * 7.0 + .3 * sin(rest.y * 13. + side.x * 5.) + .1 * sin(rest.y * 34.);
        float wave = abs(fract(along) - .5) * 2.;
        float ends = mix(.33, .47, fract(floor(along) * .5) * 2.);
        float thick = .46 * smoothstep(ends, .7, rest.y);
        float stripe = smoothstep(thick + .06, thick - .06, wave) * step(.03, thick);
        // Round his legs, open at the front; round his tail.
        float round_ = rest.y * 11. + .28 * sin(rest.x * 36. + rest.z * 14.);
        float legThick = .34 * smoothstep(.1, .15, rest.y) * smoothstep(.36, .27, rest.y) * smoothstep(.09, .15, side.x);
        stripe = max(stripe, smoothstep(legThick + .06, legThick - .06, abs(fract(round_) - .5) * 2.) * step(.03, legThick));
        float ring = smoothstep(.5, .4, abs(fract(rest.z * 10.) - .5) * 2.);
        stripe = mix(stripe, max(ring, smoothstep(-.96, -.98, rest.z)), tailed);
        stripe *= 1. - headed;
        // On his head: three bars over the brow, two on each cheek.
        float bars = 0.;
        float top = smoothstep(.885, .91, rest.y) * smoothstep(.62, .56, rest.z);
        bars = max(bars, top * smoothstep(.36, .5, abs(fract(rest.z * 15.) - .5) * 1.0 + .12 ) * smoothstep(.15, .11, side.x));
        float cheek = smoothstep(.13, .16, side.x) * smoothstep(.55, .5, rest.z) * smoothstep(.3, .33, rest.z) * smoothstep(.86, .84, rest.y) * smoothstep(.64, .66, rest.y);
        bars = max(bars, cheek * smoothstep(.1, .22, sin((rest.y + (side.x - .15) * .35) * 78.)));
        stripe = max(stripe, headed * bars);
        coat = mix(coat, ${inkOf('#241812')}, stripe);
        float mine = 1. - (rest.z + 1.05) / 1.7;
        float lit = exp(-pow((mine - uShow) / .075, 2.));
        glow += stripe * lit * vec3(1.0, .62, .08);
        glow += stripe * uFlash * vec3(.9, .5, .05);
      `,
    },
  });
  ears(pet, 'head', [0.15, 1.05, 0.4, 0.25, 1], roundEar('#f07a1c', '#fff3e2', 0.068));
  return Object.assign(pet, { tall: 1.06 });
}

/* ----------------------------------------------------------------- rhino -- */

function rhino() {
  const coat = '#8e9298', dark = '#75797f';
  const set = fourLegs({ front: [0.15, 0.4, 0.2], hind: [0.15, 0.4, -0.27], leg: [0.112, 0.096, 0.088], paw: [0.1, 0.048, 0.106, 0.008], coat, thigh: 1.35, k: 0.08 });
  const tail = chain('tail', 'body', [[0, 0.6, -0.48], [0, 0.48, -0.54], [0, 0.36, -0.55]], [0.026, 0.018, 0.016], coat, 0.03);
  tail.lumps.push({ bone: 'tail2', o: [0, 0.33, -0.55], r: [0.026, 0.045, 0.026], c: '#4c4f55', k: 0.02 });
  const pet = sculpt({
    name: 'rhino', melt: 0.08, cell: 0.029,
    bones: { ...set.bones, neck: ['chest', [0, 0.6, 0.27]], head: ['neck', [0, 0.62, 0.42]], ...tail.bones },
    lumps: [
      { bone: 'body', a: [0, 0.545, -0.25], b: [0, 0.54, -0.02], r0: 0.228, r1: 0.225, c: coat },
      { bone: 'chest', a: [0, 0.54, -0.02], b: [0, 0.565, 0.19], r0: 0.225, r1: 0.225, c: coat },
      { bone: 'chest', o: [0, 0.7, 0.16], r: [0.13, 0.1, 0.15], c: coat, k: 0.1 },
      { bone: 'neck', a: [0, 0.6, 0.27], b: [0, 0.62, 0.44], r0: 0.19, r1: 0.155, c: coat },
      { bone: 'head', a: [0, 0.625, 0.47], b: [0, 0.545, 0.68], r0: 0.152, r1: 0.112, c: coat, k: 0.06 },
      { bone: 'head', o: [0, 0.525, 0.755], r: [0.108, 0.095, 0.1], c: coat, k: 0.05 },
      { bone: 'head', o: [0, 0.6, 0.745], r: [0.07, 0.045, 0.07], c: coat, k: 0.05 },
      ...set.lumps, ...tail.lumps,
    ],
    pattern: {
      code: `
        // The folds of his thick skin: behind the shoulder, before the hip, round the neck; and pale toes.
        float line = 1. - smoothstep(.011, .02, abs(rest.z - .06 - .05 * sin((rest.y - .3) * 6.)));
        line = max(line, 1. - smoothstep(.011, .02, abs(rest.z + .17 + .06 * sin((rest.y - .2) * 5.))));
        // The hem of the plates over each leg.
        float hem = 1. - smoothstep(.01, .02, abs(rest.y - .36 - .03 * cos((rest.z + .02) * 13.)));
        line = max(line, hem * (1. - smoothstep(-.02, .02, abs(abs(rest.z - .02) - .27) - .13)));
        line *= smoothstep(.3, .38, rest.y);
        float neck = (1. - smoothstep(.006, .015, abs(rest.z - .355 + .1 * (rest.y - .55)))) * smoothstep(.36, .42, rest.y);
        neck = max(neck, (1. - smoothstep(.006, .015, abs(rest.z - .43 + .1 * (rest.y - .55)))) * smoothstep(.4, .46, rest.y));
        coat = mix(coat, ${inkOf('#5c6068')}, max(line, neck) * .8);
        float nail = 0.;
        for (int i = -1; i <= 1; i++) { nail = max(nail, 1. - smoothstep(.85, 1., length(vec2((side.x - .15 - float(i) * .056) / .024, (rest.y - .032) / .028)))); }
        nail *= max(step(.25, rest.z), step(-.2, rest.z) * step(rest.z, -.12));
        coat = mix(coat, ${inkOf('#efe6d6')}, nail);
      `,
    },
  });
  giveEyes(pet, 'head', [0.35, 0.665, 0.61], [-1, 0, -0.42], 0.037, { iris: '#4a2c18' });
  for (const s of [1, -1]) nose(pet, 'head', [s * 0.05, 0.545, 1.2], FORWARD, [0.016, 0.013, 0.008], '#4a4d53');
  giveMouth(pet, 'head', [[0.4, 0.53, 0.68], [0.4, 0.49, 0.74], [0.055, 0.468, 1.2], [0, 0.462, 1.2], [-0.055, 0.468, 1.2], [-0.4, 0.49, 0.74], [-0.4, 0.53, 0.68]], (p) => (Math.abs(p[0]) > 0.2 ? [-Math.sign(p[0]), 0, 0] : FORWARD), 0.0085, { color: '#4a4d53', open: [0.06, 0.036, 0.035], drop: 0.5 });
  ears(pet, 'head', [0.1, 1.1, 0.46, 0.1, 1], leafEar(coat, '#e9b7b0', 0.046, 0.072, 0.35));
  // The horn: one, thick at its foot, bending back to a rounded point.
  const horn = new THREE.Group();
  const stuff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0, toneMapped: false, emissive: new THREE.Color('#ffd76a'), emissiveIntensity: 0 });
  horn.add(piece([
    ...roll([[0, 0.6, 0.76], [0, 0.67, 0.8], [0, 0.74, 0.808], [0, 0.81, 0.785]], 0.07, 0.016, '#fff2d2', [0.86, 1.06], 16),
    orb(0, 0.618, 0.768, 0.078, 0.03, 0.08, '#d9c49a', { rx: 0.4 }, [0.95, 1.02], 18),
  ], stuff));
  pet.fasten('head', horn);
  pet.horn = stuff;
  pet.hornTip = new THREE.Object3D();
  pet.hornTip.position.set(0, 0.8, 0.8);
  pet.fasten('head', pet.hornTip);
  pet.legs = { y: 0.4, front: 0.2, hind: -0.27 };
  return Object.assign(pet, { tall: 0.92 });
}

/* ----------------------------------------------------------------- camel -- */

/** One hump, long legs, a neck like a swan's; the cloth over the hump is a colour of the coat, so it sits on every curve. */
function camel(which) {
  const coat = '#d9a05e', dark = '#8a5a2e', cloth = which ? ['#7b2fa8', '#ffcf3a', '#1fa7a0'] : ['#e2305c', '#ffd23f', '#1d79c9'];
  const set = fourLegs({ front: [0.105, 0.66, 0.24], hind: [0.11, 0.66, -0.27], leg: [0.078, 0.062, 0.05], paw: [0.072, 0.04, 0.09, 0.02], coat, thigh: 1.5, k: 0.07 });
  const N = [[0, 0.76, 0.34], [0, 0.76, 0.54], [0, 0.94, 0.68], [0, 1.17, 0.72]];
  const neck = chain('neck', 'chest', N, [0.13, 0.1, 0.082, 0.075], coat, 0.07);
  const tail = chain('tail', 'body', [[0, 0.82, -0.44], [0, 0.68, -0.52], [0, 0.52, -0.54]], [0.026, 0.02, 0.018], coat, 0.03);
  tail.lumps.push({ bone: 'tail2', o: [0, 0.47, -0.54], r: [0.032, 0.07, 0.032], c: dark, k: 0.02 });
  const pet = sculpt({
    name: `camel${which}`, melt: 0.09, cell: 0.029,
    bones: { ...set.bones, ...neck.bones, head: ['neck3', N[3]], ...tail.bones },
    lumps: [
      { bone: 'body', a: [0, 0.78, -0.25], b: [0, 0.78, 0], r0: 0.18, r1: 0.2, c: coat },
      { bone: 'chest', a: [0, 0.78, 0], b: [0, 0.77, 0.24], r0: 0.2, r1: 0.175, c: coat },
      { bone: 'body', o: [0, 0.98, -0.03], r: [0.12, 0.2, 0.17], c: coat, k: 0.12 },
      { bone: 'head', o: [0, 1.235, 0.76], r: [0.105, 0.1, 0.125], c: coat, k: 0.05 },
      { bone: 'head', a: [0, 1.22, 0.83], b: [0, 1.185, 0.95], r0: 0.08, r1: 0.07, c: coat, k: 0.05 },
      { bone: 'head', o: [0, 1.145, 0.94], r: [0.06, 0.04, 0.065], c: coat, k: 0.03 },
      ...set.lumps, ...neck.lumps, ...tail.lumps,
    ],
    paints: [
      { o: [0, 1.17, 0.99], r: [0.1, 0.08, 0.08], c: '#f3cf9a', soft: 0.2 },
      { o: [0, 1.17, -0.03], r: [0.07, 0.06, 0.09], c: dark, soft: 0.3 },
    ],
    pattern: {
      late: true,
      code: `
        // The saddle cloth: a square of cloth hung over the hump, with a band, a zigzag and a fringe.
        float ahead = abs(rest.z + .03);
        float on = step(ahead, .235) * step(.66, rest.y);
        float hem = max(smoothstep(.195, .2, ahead), 1. - smoothstep(.7, .705, rest.y));
        float zig = step(abs(rest.y - .79 - .022 * (abs(fract(rest.z * 11.) - .5) * 4. - 1.)), .013);
        float band = step(abs(rest.y - .9), .02);
        vec3 fabric = mix(${inkOf(cloth[0])}, ${inkOf(cloth[2])}, band);
        fabric = mix(fabric, ${inkOf(cloth[1])}, max(hem, zig));
        coat = mix(coat, fabric, on);
      `,
    },
  });
  giveEyes(pet, 'head', [0.3, 1.255, 0.83], [-1, 0, -0.45], 0.036, { iris: '#3a2012' });
  for (const s of [1, -1]) nose(pet, 'head', [s * 0.03, 1.21, 1.3], FORWARD, [0.01, 0.012, 0.007], '#6b4524');
  giveMouth(pet, 'head', [[0.3, 1.19, 0.9], [0.3, 1.165, 0.945], [0.04, 1.155, 1.3], [0, 1.15, 1.3], [-0.04, 1.155, 1.3], [-0.3, 1.165, 0.945], [-0.3, 1.19, 0.9]], (p) => (Math.abs(p[0]) > 0.2 ? [-Math.sign(p[0]), 0, 0] : FORWARD), 0.0075, { open: [0.045, 0.035, 0.035], drop: 0.5 });
  ears(pet, 'head', [0.06, 1.5, 0.7, 0.1, 1], leafEar(coat, '#f7c9a0', 0.028, 0.045, 0.45));
  // Pom-poms along the hem of the cloth, and a bright collar.
  const poms = [];
  for (const s of [1, -1]) for (let i = 0; i < 6; i += 1) {
    const { at } = pet.touch([s * 0.5, 0.655, -0.24 + i * 0.084], [-s, 0, 0]);
    poms.push(orb(at.x + s * 0.008, at.y - 0.012, at.z, 0.024, 0.028, 0.024, i % 2 ? cloth[1] : cloth[2], {}, [0.95, 1.03], 8));
  }
  pet.fasten('body', piece(poms));
  pet.fasten('neck2', piece([{ geometry: new THREE.TorusGeometry(0.112, 0.018, 8, 24), matrix: place(0, 0.85, 0.61, { rx: -0.91 }), color: cloth[0] }, orb(0, 0.79, 0.7, 0.026, 0.03, 0.026, '#ffd23f', {}, [0.9, 1.1], 10)]));
  pet.legs = { y: 0.66, front: 0.24, hind: -0.27 };
  return Object.assign(pet, { tall: 1.34 });
}

const MAKERS = { camel: () => camel(0), camel2: () => camel(1), lion, lioness, tiger, rhino };
export const NAMES = Object.keys(MAKERS);
const made = new Map();
/** One of them, made the first time it is asked for. Making one takes a moment: rajyayatra.js makes them ahead, one at a time. */
export function animal(name) {
  if (!made.has(name)) made.set(name, MAKERS[name]());
  return made.get(name);
}
export { eyes, openMouth };

/* ---------------------------------------------------------- how they move -- */

export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
export const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
export const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
export const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));

const TAU = Math.PI * 2;

/** Everything as it stood when it was made, breathing, blinking, looking ahead. */
export function rest(pet, T, seed = 0) {
  stand(pet);
  const b = pet.bones, breath = Math.sin(T * 2.1 + seed);
  b.chest.scale.setScalar(1 + 0.008 * breath);
  eyes(pet, (T + seed * 1.7) % 4.3 > 0.14);
  openMouth(pet, 0);
  if (pet.ears) for (const ear of pet.ears) {
    ear.rotation.copy(ear.userData.home);
    const flick = Math.max(0, Math.sin(T * 1.3 + seed + ear.userData.side)) ** 12;
    ear.rotation.z += -ear.userData.side * 0.22 * flick * Math.sin(T * 18);
  }
  for (let i = 1; b[`tail${i}`]; i += 1) b[`tail${i}`].rotation.y = 0.13 * Math.sin(T * 2.3 + seed - i * 0.6);
}

/** Legs in stride: `phase` counts strides, `k` is 0 standing to 1 at full stride. */
export function walk(pet, phase, k, wide = 0.42) {
  if (k <= 0.001) return;
  const b = pet.bones;
  const OFF = pet.legs.two ? { HL: 0, HR: 0.5 } : { HL: 0, FL: 0.22, HR: 0.5, FR: 0.72 };
  for (const [leg, off] of Object.entries(OFF)) {
    const u = (((phase + off) % 1) + 1) % 1, down = 0.58;
    let hip, knee = 0;
    if (u < down) hip = mix(-wide, wide, u / down);
    else { const v = (u - down) / (1 - down); hip = mix(wide, -wide, smooth(v)); knee = Math.sin(v * Math.PI) * 0.95; }
    b[`leg${leg}`].rotation.x += (hip - knee * 0.32) * k;
    b[`shin${leg}`].rotation.x += knee * k;
  }
  if (pet.legs.two) for (const [side, s] of [['L', 1], ['R', -1]]) {
    b[`legF${side}`].rotation.x += 0.75 * s * Math.sin(phase * TAU) * k;
    b[`shinF${side}`].rotation.x -= 0.35 * k;
  }
  b.body.position.y += 0.012 * k * Math.sin(phase * TAU * 2);
  b.body.rotation.z += 0.025 * k * Math.sin(phase * TAU);
  b.head.rotation.x += 0.05 * k * Math.sin(phase * TAU * 2 + 1);
}

/** Turn neck and head: `side` + is its own left, `up` + lifts the chin. A long neck shares it out. */
export function look(pet, side, up = 0) {
  const b = pet.bones, necks = [];
  for (const key of ['neck', 'neck1', 'neck2', 'neck3', 'neck4']) if (b[key]) necks.push(b[key]);
  for (const n of necks) { n.rotation.y += (side * 0.4) / necks.length; n.rotation.x -= (up * 0.35) / necks.length; }
  b.head.rotation.y += side * 0.6;
  b.head.rotation.x -= up * 0.65;
}


/** A big cat lying with its head up: forelegs out in front, hind legs folded. The body comes down by `LIE` of its own measures. */
export const LIE = 0.265;
export function lie(pet) {
  const b = pet.bones;
  b.body.position.y -= LIE;
  for (const s of ['L', 'R']) {
    b[`legF${s}`].rotation.x = -1.5; b[`shinF${s}`].rotation.x = 0.02;
    b[`legH${s}`].rotation.set(-1.32, 0, s === 'L' ? 0.35 : -0.35); b[`shinH${s}`].rotation.x = 0.05;
  }
  b.neck.rotation.x = -0.1;
}

/** Swimming: the legs paddle under the water, the back is level and the chin is up. */
export function swim(pet, T, k) {
  const b = pet.bones;
  for (const [leg, off] of [['FL', 0], ['FR', 0.5], ['HL', 0.5], ['HR', 0]]) {
    const u = (T * 1.5 + off) * TAU;
    b[`leg${leg}`].rotation.x += (-0.35 + 0.55 * Math.sin(u)) * k;
    b[`shin${leg}`].rotation.x += (0.5 + 0.45 * Math.cos(u)) * k;
  }
  b.body.rotation.x += -0.07 * k;
  b.head.rotation.x += -0.1 * k;
}
