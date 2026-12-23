/**
 * The ten animals of "Wild animals" (wildplay.js), all made by one hand: soft
 * toys of smooth clay (wildplay-clay.js) with bright eyes and a small smile,
 * and each with what a child knows it by. A big brown mane; black stripes on
 * orange; a trunk and great ears; a neck as long as the rest of him; round
 * ears and a heavy body; black on white with an upright mane; antlers and
 * white spots; a pale face and a curling tail; a white-tipped brush; a horn
 * on the nose.
 *
 * Every one looks along +z and stands on y = 0. `tall` is how high it is in
 * its own measures; `LEGS` tells the walk (wildplay-pose.js) how long a leg is.
 * Registers nothing.
 */

import { drawLine, eyeStuff, giveEyes, giveMouth, inkOf, orb, piece, roll, sculpt, toyStuff } from './wildplay-clay.js';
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
    name, melt: 0.07,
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
        float mine = 1. - (rest.z + 1.05) / 1.7, lit = exp(-pow((mine - uShow) / .042, 2.));
        float headed = smoothstep(.34, .4, rest.z) * smoothstep(.6, .66, rest.y);
        float tailed = step(rest.z, -.455);
        // Down his side: thick along his back, thin and pointed as they run down. Shorter ones stand between.
        float along = rest.z * 7.0 + .3 * sin(rest.y * 13. + side.x * 5.) + .1 * sin(rest.y * 34.);
        float wave = abs(fract(along) - .5) * 2.;
        float ends = mix(.33, .47, fract(floor(along) * .5) * 2.);
        float thick = (.46 + .16 * lit) * smoothstep(ends, .7, rest.y);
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
        coat = mix(coat, vec3(1., .9, .42), stripe * lit);
        glow += stripe * lit * vec3(.55, .5, .22);
        glow += stripe * uFlash * vec3(.9, .5, .05);
      `,
    },
  });
  ears(pet, 'head', [0.15, 1.05, 0.4, 0.25, 1], roundEar('#f07a1c', '#fff3e2', 0.068));
  return Object.assign(pet, { tall: 1.06 });
}

/* -------------------------------------------------------------- elephant -- */

function elephant() {
  const coat = '#93a3b4', dark = '#7f90a3';
  const set = fourLegs({ front: [0.155, 0.42, 0.17], hind: [0.155, 0.42, -0.25], leg: [0.115, 0.108, 0.105], paw: [0.118, 0.05, 0.12, 0.006], coat, thigh: 1.2 });
  const trunk = chain('trunk', 'head', [[0, 0.72, 0.53], [0, 0.6, 0.63], [0, 0.48, 0.665], [0, 0.365, 0.675], [0, 0.26, 0.68], [0, 0.17, 0.7]], [0.098, 0.08, 0.066, 0.056, 0.048, 0.044], coat, 0.05);
  const tail = chain('tail', 'body', [[0, 0.6, -0.44], [0, 0.5, -0.52], [0, 0.38, -0.55]], [0.028, 0.02, 0.017], coat, 0.03);
  tail.lumps.push({ bone: 'tail2', o: [0, 0.35, -0.555], r: [0.032, 0.055, 0.032], c: '#4a5562', k: 0.02 });
  const pet = sculpt({
    name: 'elephant', melt: 0.09, cell: 0.023,
    bones: { ...set.bones, neck: ['chest', [0, 0.68, 0.22]], head: ['neck', [0, 0.76, 0.32]], ...trunk.bones, ...tail.bones },
    lumps: [
      { bone: 'body', a: [0, 0.6, -0.2], b: [0, 0.62, -0.02], r0: 0.25, r1: 0.262, c: coat },
      { bone: 'chest', a: [0, 0.62, -0.02], b: [0, 0.61, 0.14], r0: 0.262, r1: 0.24, c: coat },
      { bone: 'neck', a: [0, 0.68, 0.2], b: [0, 0.76, 0.33], r0: 0.2, r1: 0.19, c: coat },
      { bone: 'head', o: [0, 0.8, 0.41], r: [0.205, 0.2, 0.185], c: coat },
      { m: true, bone: 'head', o: [0.075, 0.9, 0.42], r: [0.12, 0.1, 0.12], c: coat, k: 0.07 },
      { m: true, bone: 'head', o: [0.09, 0.66, 0.5], r: [0.075, 0.07, 0.08], c: coat, k: 0.06 },
      { bone: 'head', o: [0, 0.6, 0.5], r: [0.065, 0.045, 0.075], c: coat, k: 0.03 },
      ...set.lumps, ...trunk.lumps, ...tail.lumps,
    ],
    paints: [{ o: [0.155, 0.02, 0.24], r: [0.0, 0.0, 0.0].map(() => 0.001), c: coat }],
    pattern: {
      code: `
        // Soft creases round his trunk, and pale nails.
        float t = smoothstep(.55, .62, rest.z) * smoothstep(.66, .6, rest.y);
        coat *= 1. - .13 * t * smoothstep(.55, .95, sin(rest.y * 150. - rest.z * 40.));
        float foot = min(length(vec2(side.x - .155, (rest.z - .29) * 1.)), 9.);
        float nail = 0.;
        for (int i = -1; i <= 1; i++) { nail = max(nail, 1. - smoothstep(.85, 1., length(vec2((side.x - .155 - float(i) * .062) / .027, (rest.y - .035) / .03)))); }
        nail *= max(step(.24, rest.z), step(-.18, rest.z) * step(rest.z, -.1));
        coat = mix(coat, ${inkOf('#f3ead8')}, nail);
      `,
    },
  });
  giveEyes(pet, 'head', [0.155, 0.8, 0.95], [-0.12, 0, -1], 0.046, { iris: '#4a2c18' });
  // The smile runs back from beside the trunk, on both cheeks.
  for (const s of [1, -1]) drawLine(pet, 'head', [[s * 0.35, 0.625, 0.56], [s * 0.35, 0.622, 0.52], [s * 0.35, 0.645, 0.475]], [-s, 0, 0], 0.008, '#4c5a69');
  for (const s of [1, -1]) pet.fasten('head', piece(roll([[s * 0.1, 0.63, 0.55], [s * 0.118, 0.57, 0.65], [s * 0.115, 0.56, 0.74], [s * 0.1, 0.59, 0.8]], 0.032, 0.012, '#fff8e6')));
  // Ears like two great leaves, each on its own hinge at the side of his head.
  const flap = (w, h) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.16 * h);
    shape.bezierCurveTo(0.2 * w, 0.62 * h, 0.85 * w, 0.6 * h, 1.0 * w, 0.2 * h);
    shape.bezierCurveTo(1.12 * w, -0.2 * h, 0.75 * w, -0.72 * h, 0.42 * w, -0.72 * h);
    shape.bezierCurveTo(0.2 * w, -0.7 * h, 0.08 * w, -0.4 * h, 0, -0.2 * h);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 4, curveSegments: 14 });
  };
  pet.ears = [1, -1].map((s) => {
    const ear = new THREE.Group();
    ear.position.set(s * 0.17, 0.82, 0.35);
    const outer = flap(0.3, 0.3), inner = flap(0.23, 0.22);
    ear.add(piece([
      { geometry: outer, matrix: place(0, 0, -0.012, { sx: s }), color: dark, shade: [0.95, 1.06] },
      { geometry: inner, matrix: place(s * 0.03, -0.008, 0.012, { sx: s }), color: '#e8aeb4', shade: [0.95, 1.04] },
    ]));
    ear.rotation.y = s * 0.6;
    ear.userData.home = ear.rotation.clone();
    ear.userData.side = s;
    return pet.fasten('head', ear);
  });
  pet.legs = { y: 0.42, front: 0.17, hind: -0.25 };
  return Object.assign(pet, { tall: 1.01 });
}

/* --------------------------------------------------------------- giraffe -- */

function giraffe() {
  const coat = '#ffd873', brown = '#b8651f';
  const set = fourLegs({ front: [0.1, 0.62, 0.17], hind: [0.1, 0.6, -0.2], leg: [0.075, 0.055, 0.046], paw: [0.06, 0.05, 0.068, 0.012], coat, foot: '#7a4a24', thigh: 1.35, k: 0.06 });
  const N = [[0, 0.76, 0.2], [0, 0.96, 0.28], [0, 1.16, 0.34], [0, 1.36, 0.385], [0, 1.52, 0.415]];
  const neck = chain('neck', 'chest', N, [0.135, 0.098, 0.08, 0.072, 0.075], coat, 0.06);
  const tail = chain('tail', 'body', [[0, 0.74, -0.33], [0, 0.62, -0.4], [0, 0.48, -0.42]], [0.026, 0.018, 0.016], coat, 0.03);
  tail.lumps.push({ bone: 'tail2', o: [0, 0.43, -0.42], r: [0.035, 0.075, 0.035], c: '#6d3c18', k: 0.02 });
  const pet = sculpt({
    name: 'giraffe', melt: 0.07, cell: 0.022,
    bones: { ...set.bones, ...neck.bones, head: ['neck4', N[4]], ...tail.bones },
    lumps: [
      { bone: 'body', a: [0, 0.69, -0.18], b: [0, 0.71, 0], r0: 0.155, r1: 0.16, c: coat },
      { bone: 'chest', a: [0, 0.71, 0], b: [0, 0.73, 0.14], r0: 0.16, r1: 0.168, c: coat },
      { bone: 'head', o: [0, 1.585, 0.45], r: [0.125, 0.112, 0.13], c: coat, k: 0.05 },
      { bone: 'head', a: [0, 1.565, 0.52], b: [0, 1.52, 0.67], r0: 0.09, r1: 0.076, c: coat, k: 0.05 },
      { bone: 'head', o: [0, 1.485, 0.65], r: [0.062, 0.042, 0.075], c: coat, k: 0.03 },
      ...set.lumps, ...neck.lumps, ...tail.lumps,
    ],
    paints: [
      { o: [0, 1.5, 0.71], r: [0.13, 0.095, 0.12], c: '#ffefcf', soft: 0.12 },
      { o: [0, 0.54, -0.02], r: [0.12, 0.06, 0.3], c: '#fff0cf', soft: 0.25 },
    ],
    pattern: {
      late: true,
      code: `
        // Brown patches with pale lines between them, big on his body and smaller up his neck; none on his face or lower legs.
        vec3 q = rest * mix(9.6, 12.5, smoothstep(.85, 1.25, rest.y));
        q.x *= .8;
        vec2 near = wpCells(q + 3.7);
        float patch_ = smoothstep(.09, .15, near.y - near.x) * smoothstep(.78, .7, near.x);
        patch_ *= smoothstep(.27, .36, rest.y) * (1. - smoothstep(1.47, 1.52, rest.y + (rest.z - .42) * .6));
        patch_ *= 1. - smoothstep(-.32, -.37, rest.z);
        coat = mix(coat, ${inkOf(brown)}, patch_);
      `,
    },
  });
  giveEyes(pet, 'head', [0.32, 1.61, 0.72], [-1, 0, -0.85], 0.042, { iris: '#4a2814' });
  ears(pet, 'head', [0.35, 1.64, 0.4, 1, 0.1], (s) => [
    orb(s * 0.075, 0.018, 0, 0.09, 0.042, 0.022, coat, { rz: s * 0.25 }),
    orb(s * 0.078, 0.016, 0.012, 0.06, 0.026, 0.016, '#f7b9a0', { rz: s * 0.25 }, [1, 1]),
  ]);
  // Two little horns with round brown tops.
  for (const s of [1, -1]) pet.fasten('head', piece([
    ...roll([[s * 0.045, 1.66, 0.42], [s * 0.056, 1.785, 0.395]], 0.021, 0.018, coat),
    orb(s * 0.057, 1.8, 0.392, 0.032, 0.034, 0.032, '#7a451c'),
  ]));
  for (const s of [1, -1]) nose(pet, 'head', [s * 0.036, 1.55, 0.95], FORWARD, [0.011, 0.014, 0.008], '#6d4322');
  giveMouth(pet, 'head', [[0.3, 1.52, 0.6], [0.3, 1.495, 0.67], [0.05, 1.485, 0.95], [0, 1.48, 0.95], [-0.05, 1.485, 0.95], [-0.3, 1.495, 0.67], [-0.3, 1.52, 0.6]], (p) => (Math.abs(p[0]) > 0.2 ? [-Math.sign(p[0]), 0, 0] : FORWARD), 0.007, { open: [0.05, 0.036, 0.04], drop: 0.5 });
  // The short mane down the back of his neck.
  pet.mane = [];
  for (let i = 0; i < 4; i += 1) {
    const [a, b] = [N[i], N[i + 1]], r = [0.135, 0.098, 0.08, 0.072, 0.075];
    const tufts = [];
    for (let j = 0; j < 4; j += 1) { const k = (j + 0.5) / 4, back = r[i] + (r[i + 1] - r[i]) * k; tufts.push(orb(0, a[1] + (b[1] - a[1]) * k + 0.012, a[2] + (b[2] - a[2]) * k - back * 0.97, 0.018, 0.036, 0.03, '#a4581c', { rx: 0.3 }, [0.9, 1.05], 8)); }
    pet.fasten(`neck${i + 1}`, piece(tufts));
  }
  pet.legs = { y: 0.6, front: 0.17, hind: -0.2 };
  return Object.assign(pet, { tall: 1.83 });
}

/* ------------------------------------------------------------------ bear -- */

function bear() {
  const coat = '#8f5528';
  const set = fourLegs({ front: [0.15, 0.4, 0.19], hind: [0.15, 0.37, -0.25], leg: [0.115, 0.1, 0.09], paw: [0.105, 0.056, 0.13, 0.035], coat, thigh: 1.35, k: 0.09 });
  const pet = sculpt({
    name: 'bear', melt: 0.09, cell: 0.022,
    bones: { ...set.bones, neck: ['chest', [0, 0.6, 0.24]], head: ['neck', [0, 0.7, 0.36]], tail1: ['body', [0, 0.55, -0.46]] },
    lumps: [
      { bone: 'body', a: [0, 0.5, -0.24], b: [0, 0.52, -0.02], r0: 0.232, r1: 0.23, c: coat },
      { bone: 'chest', a: [0, 0.52, -0.02], b: [0, 0.55, 0.17], r0: 0.23, r1: 0.232, c: coat },
      { bone: 'neck', a: [0, 0.6, 0.24], b: [0, 0.7, 0.36], r0: 0.18, r1: 0.17, c: coat },
      { bone: 'head', o: [0, 0.76, 0.43], r: [0.205, 0.185, 0.175], c: coat },
      { m: true, bone: 'head', o: [0.095, 0.69, 0.48], r: [0.095, 0.085, 0.09], c: coat, k: 0.06 },
      { bone: 'head', a: [0, 0.715, 0.54], b: [0, 0.695, 0.63], r0: 0.095, r1: 0.075, c: coat, k: 0.045 },
      { bone: 'tail1', o: [0, 0.56, -0.48], r: [0.05, 0.045, 0.05], c: coat, k: 0.03 },
      ...set.lumps,
    ],
    paints: [
      { o: [0, 0.69, 0.66], r: [0.118, 0.1, 0.13], c: '#e3b57c', soft: 0.07 },
      // His pale belly: seen when he stands up.
      { o: [0, 0.3, -0.03], r: [0.112, 0.13, 0.24], c: '#e3b57c', soft: 0.1 },
      { o: [0.15, 0.0, 0.225], r: [0.08, 0.022, 0.09], c: '#e3b57c', soft: 0.2 },
    ],
  });
  giveEyes(pet, 'head', [0.082, 0.8, 0.9], FORWARD, 0.038, { iris: '#3a1e0e', white: 0.9 });
  nose(pet, 'head', [0, 0.735, 0.95], FORWARD, [0.048, 0.034, 0.028], '#2a1710');
  giveMouth(pet, 'head', [[0.072, 0.68, 0.95], [0.045, 0.654, 0.95], [0.018, 0.654, 0.95], [0, 0.676, 0.95], [-0.018, 0.654, 0.95], [-0.045, 0.654, 0.95], [-0.072, 0.68, 0.95]], FORWARD, 0.0075, { open: [0.052, 0.046, 0.032], drop: 0.5 });
  for (const s of [1, -1]) drawLine(pet, 'head', [[s * 0.05, 0.88, 0.9], [s * 0.083, 0.877, 0.9], [s * 0.114, 0.852, 0.9]], FORWARD, 0.008, '#55300f');
  ears(pet, 'head', [0.16, 1.05, 0.4, 0.2, 1], roundEar(coat, '#e3b57c', 0.07));
  pet.legs = { y: 0.385, front: 0.19, hind: -0.25 };
  return Object.assign(pet, { tall: 1.04 });
}

/* ----------------------------------------------------------- zebra, deer -- */

function zebra() {
  const coat = '#ffffff', black = '#1f1c22';
  const set = fourLegs({ front: [0.105, 0.52, 0.2], hind: [0.105, 0.52, -0.25], leg: [0.082, 0.06, 0.05], paw: [0.06, 0.048, 0.07, 0.012], coat, foot: black, thigh: 1.5, k: 0.07 });
  const tail = chain('tail', 'body', [[0, 0.68, -0.4], [0, 0.57, -0.49], [0, 0.44, -0.52]], [0.028, 0.022, 0.02], coat, 0.03);
  tail.lumps.push({ bone: 'tail2', o: [0, 0.37, -0.525], r: [0.042, 0.1, 0.042], c: black, k: 0.02 });
  const pet = sculpt({
    name: 'zebra', melt: 0.08, cell: 0.021,
    bones: { ...set.bones, neck: ['chest', [0, 0.68, 0.24]], head: ['neck', [0, 0.92, 0.38]], ...tail.bones },
    lumps: [
      { bone: 'body', a: [0, 0.6, -0.23], b: [0, 0.6, -0.02], r0: 0.182, r1: 0.18, c: coat },
      { bone: 'chest', a: [0, 0.6, -0.02], b: [0, 0.615, 0.18], r0: 0.18, r1: 0.182, c: coat },
      { bone: 'neck', a: [0, 0.68, 0.22], b: [0, 0.92, 0.37], r0: 0.145, r1: 0.112, c: coat },
      { bone: 'head', o: [0, 0.955, 0.42], r: [0.138, 0.13, 0.15], c: coat, k: 0.06 },
      { bone: 'head', a: [0, 0.94, 0.5], b: [0, 0.85, 0.67], r0: 0.105, r1: 0.088, c: coat, k: 0.05 },
      ...set.lumps, ...tail.lumps,
    ],
    paints: [
      { o: [0, 0.82, 0.73], r: [0.14, 0.1, 0.12], c: '#3a343c', soft: 0.08 },
      { o: [0.105, 0.02, 0.0], r: [0.2, 0.075, 0.6], c: black, soft: 0.05 },
    ],
    pattern: {
      late: true,
      code: `
        // Round his body like hoops, thinning to nothing at his belly.
        float along = rest.z * 8.6 + .28 * sin(rest.y * 9. + 1.);
        float thick = .52 * smoothstep(.41, .5, rest.y);
        float stripe = smoothstep(thick + .06, thick - .06, abs(fract(along) - .5) * 2.) * step(.03, thick);
        float chest = smoothstep(.255, .275, rest.z);
        stripe = mix(stripe, smoothstep(.54, .42, abs(fract(rest.y * 11.5 + .2) - .5) * 2.) * smoothstep(.42, .46, rest.y), chest);
        // Across his neck, and across his face: each the way he is made there. Where two ways meet they fork.
        float neck = smoothstep(.0, .012, (rest.y - .72) + (rest.z - .16) * 1.15) * smoothstep(.06, .08, rest.z);
        float up = (rest.y * .84 + rest.z * .54) * 10.4;
        stripe = mix(stripe, smoothstep(.56, .44, abs(fract(up) - .5) * 2.), neck);
        float face = smoothstep(.0, .01, (rest.z - .43) * .9 - (rest.y - .95) * .42) * smoothstep(.74, .75, rest.y);
        float down = (rest.z * .88 - rest.y * .47) * 14.;
        stripe = mix(stripe, smoothstep(.56, .44, abs(fract(down) - .5) * 2.), face);
        // Round and round his legs.
        float ringed = rest.y * 13.5 + .1 * sin(rest.z * 30.);
        float legThick = .5 * smoothstep(.46, .38, rest.y);
        stripe = max(stripe, smoothstep(legThick + .06, legThick - .06, abs(fract(ringed) - .5) * 2.) * step(.03, legThick));
        stripe *= smoothstep(-.44, -.42, rest.z);
        coat = mix(coat, ${inkOf(black)}, stripe);
        float mine = 1. - (rest.z + .5) / 1.25;
        glow += stripe * exp(-pow((mine - uShow) / .05, 2.)) * vec3(1.0, .42, .0);
        float white = (1. - stripe);
        float two = white * exp(-pow((mine - uShowTwo) / .055, 2.));
        coat = mix(coat, vec3(1., .82, .2), two);
        glow += two * vec3(.3, .16, .0);
      `,
    },
  });
  giveEyes(pet, 'head', [0.32, 0.985, 0.72], [-1, 0, -0.95], 0.043, { iris: '#3a2012' });
  ears(pet, 'head', [0.09, 1.3, 0.36, 0.2, 1], leafEar('#f4f1f4', '#4a4148', 0.04, 0.075, 0.28, black));
  for (const s of [1, -1]) nose(pet, 'head', [s * 0.04, 0.875, 0.95], FORWARD, [0.012, 0.015, 0.008], '#120e12');
  giveMouth(pet, 'head', [[0.3, 0.845, 0.63], [0.3, 0.815, 0.68], [0.05, 0.8, 0.95], [0, 0.796, 0.95], [-0.05, 0.8, 0.95], [-0.3, 0.815, 0.68], [-0.3, 0.845, 0.63]], (p) => (Math.abs(p[0]) > 0.2 ? [-Math.sign(p[0]), 0, 0] : FORWARD), 0.0075, { color: '#e9dfe4', open: [0.05, 0.036, 0.035], drop: 0.5 });
  // The short brush of a mane standing straight up from between his ears down to his shoulders, black and white by turns.
  const brush = (bone, from, to, count, shift) => {
    const tufts = [];
    for (let j = 0; j < count; j += 1) {
      const k = (j + 0.5) / count, p = from.map((v, i) => v + (to[i] - v) * k);
      const { at, face } = pet.touch([0, p[1], p[2]], [0, -0.55, 0.84].map((v) => v));
      tufts.push(orb(0, at.y + face.y * 0.03, at.z + face.z * 0.03, 0.026, 0.062, 0.032, (j + shift) % 2 ? '#ffffff' : black, { rx: Math.atan2(face.z, face.y) }, [0.95, 1.03], 10));
    }
    pet.fasten(bone, piece(tufts));
  };
  brush('neck', [0, 0.9, -0.12], [0, 1.3, 0.12], 8, 0);
  pet.fasten('head', piece([0, 1, 2, 3].map((j) => { const { at, face } = pet.touch([0, 1.4, 0.36 + j * 0.034], [0, -1, 0]); return orb(0, at.y + 0.028, at.z, 0.026, 0.056, 0.026, j % 2 ? '#ffffff' : black, { rx: Math.atan2(face.z, face.y) * 0.8 }, [0.95, 1.03], 10); })));
  pet.legs = { y: 0.52, front: 0.2, hind: -0.25 };
  return Object.assign(pet, { tall: 1.2 });
}

function deer() {
  const coat = '#c98544', pale = '#fff6e6';
  const set = fourLegs({ front: [0.085, 0.52, 0.17], hind: [0.088, 0.52, -0.22], leg: [0.068, 0.046, 0.036], paw: [0.046, 0.044, 0.056, 0.012], coat, foot: '#4a2c1a', thigh: 1.55, k: 0.06 });
  const pet = sculpt({
    name: 'deer', melt: 0.07, cell: 0.02,
    bones: { ...set.bones, neck: ['chest', [0, 0.66, 0.2]], head: ['neck', [0, 0.92, 0.33]], tail1: ['body', [0, 0.68, -0.35]] },
    lumps: [
      { bone: 'body', a: [0, 0.6, -0.2], b: [0, 0.595, 0], r0: 0.142, r1: 0.136, c: coat },
      { bone: 'chest', a: [0, 0.595, 0], b: [0, 0.61, 0.15], r0: 0.136, r1: 0.15, c: coat },
      { bone: 'neck', a: [0, 0.66, 0.18], b: [0, 0.92, 0.325], r0: 0.108, r1: 0.078, c: coat },
      { bone: 'head', o: [0, 0.965, 0.375], r: [0.122, 0.115, 0.13], c: coat, k: 0.05 },
      { bone: 'head', a: [0, 0.945, 0.45], b: [0, 0.89, 0.58], r0: 0.078, r1: 0.052, c: coat, k: 0.05 },
      { bone: 'tail1', o: [0, 0.68, -0.39], r: [0.045, 0.075, 0.045], rx: 0.6, c: coat, k: 0.03 },
      ...set.lumps,
    ],
    paints: [
      { o: [0, 0.47, -0.03], r: [0.12, 0.08, 0.36], c: pale, soft: 0.16 },
      { o: [0, 0.76, 0.36], r: [0.06, 0.17, 0.1], c: pale, soft: 0.14 },
      { o: [0, 0.6, -0.42], r: [0.07, 0.1, 0.07], c: pale, soft: 0.1 },
      { o: [0, 0.868, 0.57], r: [0.09, 0.045, 0.12], c: pale, soft: 0.1 },
      { o: [0.075, 1.02, 0.47], r: [0.04, 0.02, 0.05], c: pale, soft: 0.2 },
    ],
    pattern: {
      code: `
        // White spots in loose rows over his back and sides.
        vec2 near = wpCells(rest * vec3(12., 15., 14.) + 5.2);
        float spot = 1. - smoothstep(.25, .31, near.x);
        spot *= smoothstep(.5, .54, rest.y) * smoothstep(.27, .22, rest.z + (rest.y - .6) * .3) * smoothstep(-.36, -.32, rest.z);
        coat = mix(coat, ${inkOf('#ffffff')}, spot);
      `,
    },
  });
  giveEyes(pet, 'head', [0.32, 0.985, 0.67], [-1, 0, -0.95], 0.042, { iris: '#3a1f10' });
  nose(pet, 'head', [0, 0.905, 0.9], FORWARD, [0.032, 0.025, 0.02], '#2a1712');
  giveMouth(pet, 'head', [[0.3, 0.89, 0.55], [0.3, 0.868, 0.585], [0.03, 0.862, 0.95], [0, 0.86, 0.95], [-0.03, 0.862, 0.95], [-0.3, 0.868, 0.585], [-0.3, 0.89, 0.55]], (p) => (Math.abs(p[0]) > 0.2 ? [-Math.sign(p[0]), 0, 0] : FORWARD), 0.006, { open: [0.034, 0.028, 0.026], drop: 0.5 });
  ears(pet, 'head', [0.3, 1.02, 0.34, 1, 0.4], leafEar(coat, '#ffdcc8', 0.042, 0.078, 1.05));
  // Antlers: a beam that sweeps back and up, with three points on each.
  const horn = '#8a5c34', end = '#c39a68';
  for (const s of [1, -1]) pet.fasten('head', piece([
    ...roll([[s * 0.045, 1.06, 0.36], [s * 0.09, 1.16, 0.31], [s * 0.15, 1.27, 0.29], [s * 0.15, 1.4, 0.33]], 0.021, 0.011, horn),
    ...roll([[s * 0.075, 1.13, 0.325], [s * 0.085, 1.185, 0.39], [s * 0.08, 1.24, 0.415]], 0.015, 0.009, horn),
    ...roll([[s * 0.135, 1.24, 0.292], [s * 0.2, 1.31, 0.3], [s * 0.225, 1.38, 0.32]], 0.014, 0.009, horn),
    orb(s * 0.15, 1.4, 0.33, 0.014, 0.02, 0.014, end), orb(s * 0.08, 1.24, 0.415, 0.012, 0.018, 0.012, end), orb(s * 0.225, 1.38, 0.32, 0.012, 0.018, 0.012, end),
  ]));
  pet.legs = { y: 0.52, front: 0.17, hind: -0.22 };
  return Object.assign(pet, { tall: 1.42 });
}

/* ------------------------------------------------------------------- fox -- */

function fox() {
  const coat = '#f0642a', white = '#fffaf2', dark = '#3a221c';
  const set = fourLegs({ front: [0.085, 0.36, 0.17], hind: [0.09, 0.36, -0.2], leg: [0.07, 0.05, 0.043], paw: [0.056, 0.036, 0.072, 0.02], coat, thigh: 1.45, k: 0.06 });
  const tail = chain('tail', 'body', [[0, 0.46, -0.3], [0, 0.47, -0.42], [0, 0.48, -0.55], [0, 0.49, -0.69], [0, 0.5, -0.83]], [0.045, 0.085, 0.118, 0.11, 0.04], coat, 0.05);
  const pet = sculpt({
    name: 'fox', melt: 0.06, cell: 0.019,
    bones: { ...set.bones, neck: ['chest', [0, 0.48, 0.2]], head: ['neck', [0, 0.62, 0.3]], ...tail.bones },
    lumps: [
      { bone: 'body', a: [0, 0.42, -0.19], b: [0, 0.415, 0], r0: 0.132, r1: 0.124, c: coat },
      { bone: 'chest', a: [0, 0.415, 0], b: [0, 0.43, 0.15], r0: 0.124, r1: 0.138, c: coat },
      { bone: 'neck', a: [0, 0.48, 0.18], b: [0, 0.62, 0.29], r0: 0.112, r1: 0.1, c: coat },
      { bone: 'head', o: [0, 0.675, 0.35], r: [0.172, 0.142, 0.14], c: coat },
      { m: true, bone: 'head', o: [0.115, 0.635, 0.37], r: [0.085, 0.062, 0.075], c: coat, k: 0.05 },
      { bone: 'head', a: [0, 0.66, 0.43], b: [0, 0.625, 0.585], r0: 0.076, r1: 0.032, c: coat, k: 0.055 },
      ...set.lumps, ...tail.lumps,
    ],
    paints: [
      { o: [0.105, 0.61, 0.46], r: [0.115, 0.062, 0.17], c: white, soft: 0.05 },
      { o: [0, 0.595, 0.5], r: [0.06, 0.036, 0.15], c: white, soft: 0.08 },
      { o: [0, 0.44, 0.32], r: [0.1, 0.15, 0.1], c: white, soft: 0.07 },
      { o: [0, 0.29, -0.02], r: [0.08, 0.05, 0.26], c: white, soft: 0.2 },
      { o: [0.09, 0.04, 0], r: [0.12, 0.145, 0.5], c: dark, soft: 0.08 },
      { o: [0, 0.5, -0.87], r: [0.24, 0.24, 0.21], c: white, soft: 0.04 },
    ],
  });
  giveEyes(pet, 'head', [0.075, 0.69, 0.9], FORWARD, 0.035, { iris: '#6b3510', white: 0.9 });
  nose(pet, 'head', [0, 0.632, 0.95], FORWARD, [0.027, 0.022, 0.02], '#1e1412');
  giveMouth(pet, 'head', [[0.05, 0.606, 0.9], [0.032, 0.594, 0.9], [0, 0.6, 0.95], [-0.032, 0.594, 0.9], [-0.05, 0.606, 0.9]], FORWARD, 0.006, { open: [0.03, 0.03, 0.03], drop: 0.5 });
  // Tall pointed ears, dark behind.
  const point = (w, h, d, color, z, dy = 0) => {
    const shape = new THREE.Shape();
    shape.moveTo(-w, dy); shape.quadraticCurveTo(-w * 0.75, h * 0.62, 0, h); shape.quadraticCurveTo(w * 0.75, h * 0.62, w, dy); shape.quadraticCurveTo(0, dy - w * 0.4, -w, dy);
    const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3, curveSegments: 8 });
    g.translate(0, 0, z);
    return { geometry: g, color, shade: [0.96, 1.04] };
  };
  pet.ears = [1, -1].map((s) => {
    const ear = new THREE.Group();
    ear.position.set(s * 0.1, 0.775, 0.33);
    ear.rotation.set(-0.12, s * 0.25, -s * 0.22);
    ear.add(piece([point(0.064, 0.17, 0.02, coat, -0.012), point(0.04, 0.12, 0.008, '#ffe9dc', 0.016), orb(0, 0.163, 0, 0.018, 0.03, 0.02, dark, {}, [1, 1], 8)]));
    ear.userData.home = ear.rotation.clone();
    ear.userData.side = s;
    return pet.fasten('head', ear);
  });
  // His tail folds close over his side: its own shadow on itself only makes specks.
  pet.skin.userData.receiveShadow = false;
  pet.legs = { y: 0.36, front: 0.17, hind: -0.2 };
  return Object.assign(pet, { tall: 0.96 });
}

/* ----------------------------------------------------------------- rhino -- */

function rhino() {
  const coat = '#8e9298', dark = '#75797f';
  const set = fourLegs({ front: [0.15, 0.4, 0.2], hind: [0.15, 0.4, -0.27], leg: [0.112, 0.096, 0.088], paw: [0.1, 0.048, 0.106, 0.008], coat, thigh: 1.35, k: 0.08 });
  const tail = chain('tail', 'body', [[0, 0.6, -0.48], [0, 0.48, -0.54], [0, 0.36, -0.55]], [0.026, 0.018, 0.016], coat, 0.03);
  tail.lumps.push({ bone: 'tail2', o: [0, 0.33, -0.55], r: [0.026, 0.045, 0.026], c: '#4c4f55', k: 0.02 });
  const pet = sculpt({
    name: 'rhino', melt: 0.08, cell: 0.022,
    bones: { ...set.bones, neck: ['chest', [0, 0.6, 0.27]], head: ['neck', [0, 0.62, 0.42]], ...tail.bones },
    lumps: [
      { bone: 'body', a: [0, 0.545, -0.25], b: [0, 0.54, -0.02], r0: 0.228, r1: 0.225, c: coat },
      { bone: 'chest', a: [0, 0.54, -0.02], b: [0, 0.565, 0.19], r0: 0.225, r1: 0.225, c: coat },
      { bone: 'chest', o: [0, 0.7, 0.16], r: [0.13, 0.1, 0.15], c: coat, k: 0.1 },
      { bone: 'neck', a: [0, 0.6, 0.27], b: [0, 0.62, 0.44], r0: 0.19, r1: 0.155, c: coat },
      { bone: 'head', a: [0, 0.63, 0.47], b: [0, 0.56, 0.64], r0: 0.17, r1: 0.128, c: coat, k: 0.06 },
      { bone: 'head', o: [0, 0.525, 0.71], r: [0.122, 0.112, 0.11], c: coat, k: 0.05 },
      { bone: 'head', o: [0, 0.62, 0.7], r: [0.078, 0.05, 0.075], c: coat, k: 0.05 },
      ...set.lumps, ...tail.lumps,
    ],
    pattern: {
      code: `
        // The folds of his thick skin: behind the shoulder, before the hip, round the neck; and pale toes.
        float line = 1. - smoothstep(.006, .016, abs(rest.z - .075 - .05 * sin((rest.y - .3) * 6.)));
        line = max(line, 1. - smoothstep(.006, .016, abs(rest.z + .16 + .06 * sin((rest.y - .2) * 5.))));
        line *= smoothstep(.3, .38, rest.y);
        float neck = (1. - smoothstep(.006, .015, abs(rest.z - .355 + .1 * (rest.y - .55)))) * smoothstep(.36, .42, rest.y);
        coat = mix(coat, ${inkOf('#666a71')}, max(line, neck) * .8);
        float nail = 0.;
        for (int i = -1; i <= 1; i++) { nail = max(nail, 1. - smoothstep(.85, 1., length(vec2((side.x - .15 - float(i) * .056) / .024, (rest.y - .032) / .028)))); }
        nail *= max(step(.25, rest.z), step(-.2, rest.z) * step(rest.z, -.12));
        coat = mix(coat, ${inkOf('#efe6d6')}, nail);
      `,
    },
  });
  giveEyes(pet, 'head', [0.4, 0.69, 0.75], [-1, 0, -0.7], 0.04, { iris: '#4a2c18' });
  for (const s of [1, -1]) nose(pet, 'head', [s * 0.05, 0.545, 1.2], FORWARD, [0.016, 0.013, 0.008], '#4a4d53');
  giveMouth(pet, 'head', [[0.4, 0.53, 0.64], [0.4, 0.485, 0.7], [0.06, 0.462, 1.2], [0, 0.456, 1.2], [-0.06, 0.462, 1.2], [-0.4, 0.485, 0.7], [-0.4, 0.53, 0.64]], (p) => (Math.abs(p[0]) > 0.2 ? [-Math.sign(p[0]), 0, 0] : FORWARD), 0.0085, { color: '#4a4d53', open: [0.06, 0.036, 0.035], drop: 0.5 });
  ears(pet, 'head', [0.1, 1.1, 0.46, 0.1, 1], leafEar(coat, '#e9b7b0', 0.046, 0.072, 0.35));
  // The horn: one, thick at its foot, bending back to a rounded point.
  const horn = new THREE.Group();
  const stuff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0, emissive: new THREE.Color('#ffd76a'), emissiveIntensity: 0 });
  horn.add(piece([
    ...roll([[0, 0.62, 0.715], [0, 0.71, 0.76], [0, 0.795, 0.778], [0, 0.87, 0.76]], 0.07, 0.016, '#d79b4c', [0.82, 1.06], 16),
    orb(0, 0.64, 0.722, 0.078, 0.03, 0.08, '#a87a40', { rx: 0.4 }, [0.95, 1.02], 18),
  ], stuff));
  pet.fasten('head', horn);
  pet.horn = stuff;
  pet.hornTip = new THREE.Object3D();
  pet.hornTip.position.set(0, 0.83, 0.785);
  pet.fasten('head', pet.hornTip);
  pet.legs = { y: 0.4, front: 0.2, hind: -0.27 };
  return Object.assign(pet, { tall: 0.92 });
}

/* ---------------------------------------------------------------- monkey -- */

/** He goes on two feet, his long arms swinging; the bones of his arms have the names of front legs. */
function monkey() {
  const coat = '#8a5630', pale = '#ffdcb0';
  const arm = [0.13, 0.62, 0.02];
  const T = [[0, 0.36, -0.08], [0, 0.32, -0.2], [0, 0.33, -0.33], [0, 0.42, -0.45], [0, 0.56, -0.49], [0, 0.69, -0.44], [0, 0.73, -0.33], [0, 0.65, -0.26]];
  const tail = chain('tail', 'body', T, [0.034, 0.03, 0.028, 0.027, 0.026, 0.026, 0.026, 0.026], coat, 0.025);
  const bones = { body: [null, [0, 0.34, 0]], chest: ['body', [0, 0.46, 0]], neck: ['chest', [0, 0.66, 0.01]], head: ['neck', [0, 0.7, 0.015]] };
  for (const [side, s] of [['L', 1], ['R', -1]]) {
    bones[`legF${side}`] = ['chest', [arm[0] * s, arm[1], arm[2]]];
    bones[`shinF${side}`] = [`legF${side}`, [0.2 * s, 0.45, 0.03]];
    bones[`legH${side}`] = ['body', [0.075 * s, 0.32, 0]];
    bones[`shinH${side}`] = [`legH${side}`, [0.085 * s, 0.18, 0.012]];
  }
  const pet = sculpt({
    name: 'monkey', melt: 0.05, cell: 0.018,
    bones: { ...bones, ...tail.bones },
    lumps: [
      { bone: 'body', a: [0, 0.36, 0], b: [0, 0.46, 0], r0: 0.128, r1: 0.13, c: coat },
      { bone: 'chest', a: [0, 0.46, 0], b: [0, 0.6, 0], r0: 0.13, r1: 0.105, c: coat },
      { bone: 'neck', a: [0, 0.64, 0], b: [0, 0.7, 0.01], r0: 0.075, r1: 0.08, c: coat },
      { bone: 'head', o: [0, 0.84, 0.03], r: [0.185, 0.168, 0.16], c: coat },
      { bone: 'head', o: [0, 0.775, 0.13], r: [0.115, 0.078, 0.09], c: coat, k: 0.05 },
      { m: true, bone: 'legF*', a: arm, b: [0.2, 0.45, 0.03], r0: 0.056, r1: 0.044, c: coat, k: 0.05 },
      { m: true, bone: 'shinF*', a: [0.2, 0.45, 0.03], b: [0.225, 0.29, 0.06], r0: 0.044, r1: 0.038, c: coat, k: 0.03 },
      { m: true, bone: 'shinF*', o: [0.228, 0.25, 0.066], r: [0.045, 0.052, 0.045], c: pale, k: 0.02 },
      { m: true, bone: 'legH*', a: [0.075, 0.32, 0], b: [0.085, 0.18, 0.012], r0: 0.068, r1: 0.052, c: coat, k: 0.05 },
      { m: true, bone: 'shinH*', a: [0.085, 0.18, 0.012], b: [0.088, 0.06, 0], r0: 0.052, r1: 0.044, c: coat, k: 0.03 },
      { m: true, bone: 'shinH*', o: [0.09, 0.037, 0.034], r: [0.054, 0.037, 0.085], c: pale, k: 0.02 },
      ...tail.lumps,
    ],
    paints: [
      // The pale face: a heart, two rounds for the eyes and a wide round for the mouth.
      { o: [0.065, 0.865, 0.18], r: [0.083, 0.083, 0.13], c: pale, soft: 0.05 },
      { o: [0, 0.775, 0.2], r: [0.128, 0.086, 0.16], c: pale, soft: 0.05 },
      { o: [0, 0.45, 0.13], r: [0.092, 0.13, 0.09], c: pale, soft: 0.08 },
    ],
  });
  giveEyes(pet, 'head', [0.06, 0.868, 0.7], FORWARD, 0.036, { iris: '#4a2814', white: 0.88 });
  for (const s of [1, -1]) nose(pet, 'head', [s * 0.013, 0.812, 0.8], FORWARD, [0.007, 0.006, 0.005], '#7a4a2a');
  giveMouth(pet, 'head', [[0.075, 0.782, 0.8], [0.045, 0.757, 0.8], [0, 0.748, 0.8], [-0.045, 0.757, 0.8], [-0.075, 0.782, 0.8]], FORWARD, 0.007, { color: '#7a3a22', open: [0.055, 0.04, 0.03], drop: 0.35 });
  ears(pet, 'head', [0.4, 0.86, 0.03, 1, 0], (s) => [
    orb(s * 0.03, 0, 0, 0.068, 0.076, 0.03, coat), orb(s * 0.034, -0.002, 0.018, 0.045, 0.052, 0.02, '#ffc79a', {}, [1, 1]),
  ]);
  // A tuft of hair on top.
  pet.fasten('head', piece([[-0.03, 0.99, 0.4], [0, 1.005, 0], [0.03, 0.99, -0.4]].map(([x, y, a]) => orb(x, y, 0.05, 0.018, 0.045, 0.018, '#774824', { rz: a }, [0.95, 1.05], 8))));
  pet.legs = { y: 0.32, front: 0, hind: 0, two: true };
  return Object.assign(pet, { tall: 1.03 });
}

const MAKERS = { lion, tiger, elephant, giraffe, bear, zebra, deer, monkey, fox, rhino };
export const NAMES = Object.keys(MAKERS);
const made = new Map();
/** One of the ten, made the first time it is asked for. */
export function animal(name) {
  if (!made.has(name)) made.set(name, MAKERS[name]());
  return made.get(name);
}
/** Is it made already? Making one takes a moment, so wildplay.js makes them ahead, one at a time. */
export const isMade = (name) => made.has(name);
export { toyStuff };
