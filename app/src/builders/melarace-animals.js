/**
 * The five who run the race at the fair (melarace.js): a brown horse, a camel
 * with a bright cloth on his hump, a grey donkey with long ears, a goat with
 * horns and a beard, and a white duck. Soft toys made by one hand
 * (melarace-clay.js), with big kind eyes and a smile, and each with what a
 * child knows it by. And how they move: `moveRacer`.
 *
 * Every one looks along +z and stands on y = 0. `tall` is how high it is in
 * its own measures, `nose` how far its nose is ahead of its middle.
 * Registers nothing.
 */

import { eyeStuff, eyes, giveEyes, giveMouth, inkOf, openMouth, orb, piece, roll, sculpt, stand, toyStuff } from './melarace-clay.js';

const FORWARD = [0, 0, -1];

/* --------------------------------------------------------------- pieces -- */

/** The bones and the clay of four legs: [how far to the side, how high, how far forward] for each pair. */
function fourLegs({ front, hind, leg, paw, coat, foot = coat, sock = coat, thigh = 1.4 }) {
  const bones = { body: [null, [0, hind[1], hind[2]]], chest: ['body', [0, front[1], front[2] - 0.06]] };
  const lumps = [];
  for (const [end, parent, [x, y, z], fat] of [['F', 'chest', front, 1.12], ['H', 'body', hind, thigh]]) {
    const knee = y * 0.52;
    for (const [side, s] of [['L', 1], ['R', -1]]) {
      bones[`leg${end}${side}`] = [parent, [x * s, y, z]];
      bones[`shin${end}${side}`] = [`leg${end}${side}`, [x * s, knee, z]];
    }
    lumps.push(
      { m: true, bone: `leg${end}*`, a: [x, y, z], b: [x, knee, z], r0: leg[0] * fat, r1: leg[1], c: coat, k: 0.07 },
      { m: true, bone: `shin${end}*`, a: [x, knee, z], b: [x, paw[1] * 1.1, z], r0: leg[1], r1: leg[2], c: sock, k: 0.05 },
      { m: true, bone: `shin${end}*`, o: [x, paw[1], z + paw[3]], r: [paw[0], paw[1], paw[2]], c: foot, k: 0.02 },
    );
  }
  return { bones, lumps };
}
function chain(key, parent, points, radii, color, k = 0.04) {
  const bones = {}, lumps = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    bones[`${key}${i + 1}`] = [i ? `${key}${i}` : parent, points[i]];
    lumps.push({ bone: `${key}${i + 1}`, a: points[i], b: points[i + 1], r0: radii[i], r1: radii[i + 1], c: color, k });
  }
  return { bones, lumps };
}
function ears(pet, at, parts) {
  pet.ears = [1, -1].map((s) => {
    const { at: on } = pet.touch([at[0] * s, at[1], at[2]], [-at[3] * s, -at[4], 0]);
    const ear = new THREE.Group();
    ear.position.copy(on);
    ear.add(piece(parts(s)));
    pet.fasten('head', ear);
    ear.userData.side = s;
    return ear;
  });
}
/** A leaf-shaped ear: `h` half its length, `w` half its width, leaning out by `tilt`. */
const leafEar = (color, inner, w, h, tilt, tip = null) => (s) => [
  orb(s * Math.sin(tilt) * h * 0.8, Math.cos(tilt) * h * 0.8, 0, w, h, w * 0.5, color, { rz: -s * tilt }, [0.9, 1.04], 12),
  orb(s * Math.sin(tilt) * h * 0.8, Math.cos(tilt) * h * 0.78, w * 0.26, w * 0.62, h * 0.74, w * 0.34, inner, { rz: -s * tilt }, [1, 1], 10),
  ...(tip ? [orb(s * Math.sin(tilt) * h * 1.5, Math.cos(tilt) * h * 1.5, 0, w * 0.6, h * 0.32, w * 0.46, tip, { rz: -s * tilt }, [1, 1], 10)] : []),
];
const nostrils = (pet, x, y, z, color) => { for (const s of [1, -1]) { const { at } = pet.touch([s * x, y, z], FORWARD); pet.fasten('head', piece([orb(at.x, at.y, at.z, 0.014, 0.018, 0.009, color, {}, [1, 1], 8)], eyeStuff(), false)); } };
/** A smile that runs round a long muzzle from one cheek to the other. */
const longSmile = (pet, { side, up, y, z, r = 0.0085, color = '#5a2c1c', open }) => giveMouth(pet, 'head',
  [[0.3, y + up, z - side], [0.3, y + up * 0.3, z - side * 0.35], [0.055, y, 1.6], [0, y - 0.004, 1.6], [-0.055, y, 1.6], [-0.3, y + up * 0.3, z - side * 0.35], [-0.3, y + up, z - side]],
  (p) => (Math.abs(p[0]) > 0.2 ? [-Math.sign(p[0]), 0, 0] : FORWARD), r, { open, drop: 0.55, color });
const blush = (pet, p, r) => { for (const s of [1, -1]) { const { at, face } = pet.touch([p[0] * s, p[1], p[2]], [-s, 0, -0.35]); const m = piece([orb(0, 0, 0, r, r * 0.8, r * 0.2, '#ff9c8a', {}, [1, 1], 10)], undefined, false); m.position.copy(at); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), face); pet.fasten('head', m); } };

/* ---------------------------------------------------------- the animals -- */

const MAKE = {
  horse() {
    const coat = '#b5622b', hair = '#4a2413', white = '#fff4e2';
    const set = fourLegs({ front: [0.11, 0.48, 0.2], hind: [0.115, 0.48, -0.25], leg: [0.088, 0.062, 0.055], paw: [0.07, 0.055, 0.08, 0.012], coat, sock: white, foot: '#3a2018', thigh: 1.5 });
    const tail = chain('tail', 'body', [[0, 0.7, -0.4], [0, 0.66, -0.53], [0, 0.46, -0.6], [0, 0.26, -0.58]], [0.05, 0.068, 0.078, 0.03], hair, 0.04);
    const pet = sculpt({
      name: 'horse', melt: 0.08,
      bones: { ...set.bones, neck: ['chest', [0, 0.66, 0.22]], head: ['neck', [0, 0.95, 0.38]], ...tail.bones },
      lumps: [
        { bone: 'body', a: [0, 0.58, -0.22], b: [0, 0.58, 0], r0: 0.19, r1: 0.185, c: coat },
        { bone: 'chest', a: [0, 0.58, 0], b: [0, 0.6, 0.18], r0: 0.185, r1: 0.19, c: coat },
        { bone: 'neck', a: [0, 0.66, 0.21], b: [0, 0.96, 0.37], r0: 0.155, r1: 0.12, c: coat },
        { bone: 'head', o: [0, 1.01, 0.43], r: [0.158, 0.155, 0.165], c: coat, k: 0.06 },
        { bone: 'head', a: [0, 0.98, 0.52], b: [0, 0.89, 0.71], r0: 0.115, r1: 0.105, c: coat, k: 0.05 },
        ...set.lumps, ...tail.lumps,
      ],
      paints: [
        { o: [0, 0.84, 0.8], r: [0.16, 0.115, 0.13], c: '#e9b48a', soft: 0.12 },
        { o: [0, 1.03, 0.62], r: [0.042, 0.14, 0.14], c: white, soft: 0.1 },
      ],
    });
    giveEyes(pet, 'head', [0.34, 1.045, 0.76], [-1, 0, -0.95], 0.054, { iris: '#3a2012' });
    ears(pet, [0.085, 1.4, 0.38, 0.15, 1], leafEar(coat, '#f3c0a0', 0.042, 0.082, 0.25));
    nostrils(pet, 0.045, 0.92, 1.3, '#6b3a24');
    longSmile(pet, { side: 0.09, up: 0.066, y: 0.85, z: 0.75, open: [0.062, 0.05, 0.022] });
    blush(pet, [0.4, 0.955, 0.6], 0.032);
    // A thick mane, locks of it falling to one side, and a forelock.
    const locks = [];
    for (let j = 0; j < 7; j += 1) {
      const k = j / 6, z0 = -0.16 + 0.3 * k, y0 = 0.98 + 0.32 * k;
      const { at, face } = pet.touch([0, y0, z0], [0, -0.55, 0.84]);
      locks.push(orb(0.0, at.y + face.y * 0.02, at.z + face.z * 0.02, 0.06, 0.082, 0.062, hair, { rx: Math.atan2(face.z, face.y) }, [0.95, 1.1], 10));
      for (const s of [1, -1]) locks.push(orb(s * 0.075, at.y - 0.05, at.z + 0.012, 0.042, 0.095, 0.052, hair, { rz: s * 0.35 }, [0.9, 1.1], 10));
    }
    pet.fasten('neck', piece(locks));
    pet.fasten('head', piece([orb(0, 1.165, 0.42, 0.07, 0.05, 0.09, hair, {}, [0.95, 1.1], 12), orb(0.012, 1.15, 0.53, 0.05, 0.036, 0.075, hair, { rx: 0.7 }, [0.95, 1.1], 12)]));
    pet.legs = 4; pet.swing = 0.62; pet.stride = 1.15;
    return Object.assign(pet, { tall: 1.26, nose: 0.82 });
  },

  camel() {
    const coat = '#e0a75f', dark = '#8a5a2e', red = '#e2305c', gold = '#ffd23f', blue = '#1d79c9';
    const set = fourLegs({ front: [0.11, 0.62, 0.23], hind: [0.115, 0.62, -0.27], leg: [0.085, 0.066, 0.056], paw: [0.08, 0.045, 0.095, 0.02], coat, foot: '#c78a48', thigh: 1.5 });
    const N = [[0, 0.72, 0.32], [0, 0.72, 0.52], [0, 0.9, 0.66], [0, 1.12, 0.69]];
    const neck = chain('neck', 'chest', N, [0.14, 0.112, 0.094, 0.09], coat, 0.07);
    const tail = chain('tail', 'body', [[0, 0.8, -0.44], [0, 0.66, -0.52], [0, 0.5, -0.54]], [0.03, 0.024, 0.022], coat, 0.03);
    tail.lumps.push({ bone: 'tail2', o: [0, 0.45, -0.54], r: [0.042, 0.08, 0.042], c: dark, k: 0.02 });
    const pet = sculpt({
      name: 'camel', melt: 0.09, cell: 0.037,
      bones: { ...set.bones, ...neck.bones, head: ['neck3', N[3]], ...tail.bones },
      lumps: [
        { bone: 'body', a: [0, 0.74, -0.25], b: [0, 0.74, 0], r0: 0.185, r1: 0.205, c: coat },
        { bone: 'chest', a: [0, 0.74, 0], b: [0, 0.73, 0.24], r0: 0.205, r1: 0.18, c: coat },
        { bone: 'body', o: [0, 0.96, -0.03], r: [0.125, 0.23, 0.18], c: coat, k: 0.12 },
        { bone: 'head', o: [0, 1.2, 0.73], r: [0.135, 0.128, 0.148], c: coat, k: 0.05 },
        { bone: 'head', a: [0, 1.18, 0.82], b: [0, 1.13, 0.97], r0: 0.1, r1: 0.09, c: coat, k: 0.05 },
        ...set.lumps, ...neck.lumps, ...tail.lumps,
      ],
      paints: [
        { o: [0, 1.11, 1.04], r: [0.13, 0.1, 0.1], c: '#f7d9a8', soft: 0.2 },
      ],
      pattern: {
        late: true,
        code: `
          // The saddle cloth: a square of cloth hung over the hump, with a band, a zigzag and a fringe.
          float ahead = abs(rest.z + .03);
          float on = step(ahead, .235) * step(.62, rest.y) * step(rest.y, 1.13);
          float hem = max(max(smoothstep(.19, .2, ahead), 1. - smoothstep(.665, .675, rest.y)), smoothstep(1.09, 1.1, rest.y));
          float zig = step(abs(rest.y - .77 - .024 * (abs(fract(rest.z * 10.) - .5) * 4. - 1.)), .015);
          float band = step(abs(rest.y - .9), .026);
          vec3 fabric = mix(${inkOf(red)}, ${inkOf(blue)}, band);
          fabric = mix(fabric, ${inkOf(gold)}, max(hem, zig));
          coat = mix(coat, fabric, on);
        `,
      },
    });
    giveEyes(pet, 'head', [0.34, 1.235, 0.98], [-1, 0, -0.85], 0.047, { iris: '#3a2012' });
    nostrils(pet, 0.036, 1.165, 1.5, '#8a5a34');
    longSmile(pet, { side: 0.09, up: 0.06, y: 1.095, z: 1.01, open: [0.056, 0.044, 0.02] });
    blush(pet, [0.4, 1.15, 0.87], 0.028);
    ears(pet, [0.085, 1.6, 0.68, 0.25, 1], leafEar(coat, '#f7c9a0', 0.034, 0.052, 0.5));
    // A tuft on his head, pom-poms along the cloth, a bright collar with a bell.
    pet.fasten('head', piece([orb(0, 1.325, 0.72, 0.062, 0.036, 0.075, dark, {}, [0.95, 1.1], 10)]));
    const poms = [];
    for (const s of [1, -1]) for (let i = 0; i < 6; i += 1) {
      const { at } = pet.touch([s * 0.5, 0.615, -0.24 + i * 0.084], [-s, 0, 0]);
      poms.push(orb(at.x + s * 0.008, at.y - 0.012, at.z, 0.026, 0.03, 0.026, i % 2 ? gold : blue, {}, [0.95, 1.03], 8));
    }
    pet.fasten('body', piece(poms));
    const collar = new THREE.TorusGeometry(0.118, 0.021, 7, 20);
    pet.fasten('neck2', piece([{ geometry: collar, matrix: new THREE.Matrix4().makeRotationX(-0.91).setPosition(0, 0.81, 0.59), color: red }, orb(0, 0.745, 0.69, 0.034, 0.038, 0.034, gold, {}, [0.9, 1.1], 10)]));
    pet.legs = 4; pet.swing = 0.5; pet.stride = 1.4;
    return Object.assign(pet, { tall: 1.37, nose: 1.06 });
  },

  donkey() {
    const coat = '#8d929f', dark = '#4b4e59', pale = '#f6efe4';
    const set = fourLegs({ front: [0.1, 0.42, 0.17], hind: [0.105, 0.42, -0.22], leg: [0.08, 0.06, 0.053], paw: [0.066, 0.052, 0.074, 0.01], coat, foot: dark, thigh: 1.45 });
    const tail = chain('tail', 'body', [[0, 0.62, -0.37], [0, 0.52, -0.46], [0, 0.38, -0.49]], [0.03, 0.023, 0.02], coat, 0.03);
    tail.lumps.push({ bone: 'tail2', o: [0, 0.32, -0.49], r: [0.046, 0.09, 0.046], c: dark, k: 0.02 });
    const pet = sculpt({
      name: 'donkey', melt: 0.08, cell: 0.033,
      bones: { ...set.bones, neck: ['chest', [0, 0.6, 0.18]], head: ['neck', [0, 0.83, 0.31]], ...tail.bones },
      lumps: [
        { bone: 'body', a: [0, 0.52, -0.2], b: [0, 0.52, 0], r0: 0.18, r1: 0.18, c: coat },
        { bone: 'chest', a: [0, 0.52, 0], b: [0, 0.54, 0.15], r0: 0.18, r1: 0.178, c: coat },
        { bone: 'neck', a: [0, 0.6, 0.17], b: [0, 0.84, 0.3], r0: 0.14, r1: 0.115, c: coat },
        { bone: 'head', o: [0, 0.89, 0.36], r: [0.168, 0.158, 0.17], c: coat, k: 0.06 },
        { bone: 'head', a: [0, 0.86, 0.45], b: [0, 0.77, 0.62], r0: 0.12, r1: 0.11, c: coat, k: 0.05 },
        ...set.lumps, ...tail.lumps,
      ],
      paints: [
        { o: [0, 0.72, 0.68], r: [0.18, 0.14, 0.145], c: pale, soft: 0.06 },
        { o: [0.13, 0.925, 0.5], r: [0.1, 0.09, 0.1], c: '#c9ccd4', soft: 0.2 },
      ],
      pattern: { late: true, code: `
        // The dark line down his back and the bar across his shoulders.
        float line = smoothstep(.024, .016, side.x) * step(.62, rest.y) * step(rest.z, .16);
        float bar = smoothstep(.026, .018, abs(rest.z - .11)) * smoothstep(.46, .5, rest.y) * step(rest.y, .74);
        coat = mix(coat, ${inkOf(dark)}, max(line, bar));` },
    });
    giveEyes(pet, 'head', [0.34, 0.925, 0.7], [-1, 0, -0.95], 0.055, { iris: '#3a2012' });
    // His long ears.
    ears(pet, [0.085, 1.3, 0.32, 0.12, 1], leafEar(coat, '#f5c3b8', 0.052, 0.165, 0.27, dark));
    nostrils(pet, 0.046, 0.795, 1.3, '#6d6a72');
    longSmile(pet, { side: 0.09, up: 0.066, y: 0.725, z: 0.665, open: [0.064, 0.052, 0.022] });
    blush(pet, [0.4, 0.835, 0.5], 0.032);
    const brush = [];
    for (let j = 0; j < 6; j += 1) {
      const k = j / 5, { at, face } = pet.touch([0, 0.86 + 0.3 * k, -0.14 + 0.26 * k], [0, -0.55, 0.84]);
      brush.push(orb(0, at.y + face.y * 0.03, at.z + face.z * 0.03, 0.034, 0.066, 0.044, dark, { rx: Math.atan2(face.z, face.y) }, [0.95, 1.1], 10));
    }
    pet.fasten('neck', piece(brush));
    pet.fasten('head', piece([orb(0, 1.05, 0.36, 0.045, 0.05, 0.07, dark, {}, [0.95, 1.1], 10)]));
    pet.legs = 4; pet.swing = 0.6; pet.stride = 1.05;
    return Object.assign(pet, { tall: 1.27, nose: 0.74 });
  },

  goat() {
    const coat = '#fff7ea', brown = '#a65a2a', horn = '#8b7762';
    const set = fourLegs({ front: [0.095, 0.4, 0.15], hind: [0.1, 0.4, -0.2], leg: [0.074, 0.052, 0.045], paw: [0.056, 0.05, 0.066, 0.01], coat, sock: brown, foot: '#4a3024', thigh: 1.45 });
    const pet = sculpt({
      name: 'goat', melt: 0.075, cell: 0.032,
      bones: { ...set.bones, neck: ['chest', [0, 0.56, 0.17]], head: ['neck', [0, 0.8, 0.28]], tail1: ['body', [0, 0.62, -0.33]] },
      lumps: [
        { bone: 'body', a: [0, 0.5, -0.18], b: [0, 0.49, 0], r0: 0.172, r1: 0.18, c: coat },
        { bone: 'chest', a: [0, 0.49, 0], b: [0, 0.51, 0.13], r0: 0.18, r1: 0.168, c: coat },
        { bone: 'neck', a: [0, 0.56, 0.15], b: [0, 0.8, 0.27], r0: 0.13, r1: 0.1, c: coat },
        { bone: 'head', o: [0, 0.86, 0.32], r: [0.148, 0.142, 0.152], c: coat, k: 0.05 },
        { bone: 'head', a: [0, 0.83, 0.4], b: [0, 0.765, 0.53], r0: 0.098, r1: 0.08, c: coat, k: 0.05 },
        // A short tail that stands up.
        { bone: 'tail1', a: [0, 0.62, -0.33], b: [0, 0.76, -0.4], r0: 0.045, r1: 0.032, c: brown, k: 0.03 },
        // Her beard.
        { bone: 'head', a: [0, 0.7, 0.5], b: [0, 0.57, 0.52], r0: 0.045, r1: 0.012, c: '#d9a676', k: 0.02 },
        ...set.lumps,
      ],
      paints: [
        { o: [0.2, 0.56, -0.14], r: [0.16, 0.13, 0.13], c: brown, soft: 0.05 },
        { o: [0.2, 0.6, 0.13], r: [0.12, 0.09, 0.075], c: brown, soft: 0.05 },
        { o: [0.13, 0.9, 0.4], r: [0.085, 0.12, 0.15], c: brown, soft: 0.05 },
        { o: [0, 0.76, 0.6], r: [0.075, 0.05, 0.06], c: '#f6c3ae', soft: 0.2 },
      ],
    });
    giveEyes(pet, 'head', [0.34, 0.89, 0.66], [-1, 0, -0.95], 0.05, { iris: '#c98a24', pupil: 0.72 });
    ears(pet, [0.4, 0.93, 0.29, 1, 0], leafEar(brown, '#f6c3ae', 0.044, 0.1, 1.85));
    nostrils(pet, 0.03, 0.785, 1.3, '#9c5a48');
    longSmile(pet, { side: 0.075, up: 0.055, y: 0.733, z: 0.56, r: 0.0075, open: [0.05, 0.042, 0.019] });
    // Two horns that sweep up and back.
    for (const s of [1, -1]) pet.fasten('head', piece(roll([[s * 0.05, 0.98, 0.32], [s * 0.075, 1.09, 0.3], [s * 0.105, 1.18, 0.23], [s * 0.13, 1.21, 0.13]], 0.034, 0.012, horn, [0.8, 1.15], 8)));
    pet.legs = 4; pet.swing = 0.62; pet.stride = 0.9;
    return Object.assign(pet, { tall: 1.22, nose: 0.64 });
  },

  duck() {
    const coat = '#fffaf0', bill = '#ffa21a', wing = '#efe2c8';
    const at = 0.13, fat = 1.16;
    const pet = sculpt({
      name: 'duck', melt: 0.06, cell: 0.033,
      bones: {
        body: [null, [0, at, 0]], head: ['body', [0, 0.46, 0.07]], tail1: ['body', [0, 0.3, -0.2]],
        wingL: ['body', [0.22, 0.44, 0]], wingR: ['body', [-0.22, 0.44, 0]], legHL: ['body', [0.1, 0.2, 0]], legHR: ['body', [-0.1, 0.2, 0]],
      },
      lumps: [
        { bone: 'body', o: [0, at + 0.17, -0.04], r: [0.215 * fat, 0.2, 0.29], c: coat, k: 0.08 },
        { bone: 'body', o: [0, at + 0.21, 0.08], r: [0.185 * fat, 0.19, 0.18 * fat], c: coat, k: 0.08 },
        { m: true, bone: 'wing*', o: [0.215 * fat, at + 0.2, -0.05], r: [0.052, 0.13, 0.2], c: wing, k: 0.025, rx: -0.25, rz: 0.1 },
        { m: true, bone: 'legH*', a: [0.1, 0.17, 0], b: [0.1, 0.04, 0.02], r0: 0.036, r1: 0.03, c: bill, k: 0.02 },
        { m: true, bone: 'legH*', o: [0.108, 0.022, 0.09], r: [0.088, 0.022, 0.115], c: bill, k: 0.02 },
        { bone: 'tail1', a: [0, 0.32, -0.26], b: [0, 0.45, -0.42], r0: 0.1, r1: 0.026, c: coat, k: 0.06 },
        { bone: 'head', a: [0, 0.42, 0.08], b: [0, 0.68, 0.1], r0: 0.125, r1: 0.105, c: coat, k: 0.08 },
        { bone: 'head', o: [0, 0.8, 0.12], r: [0.19, 0.18, 0.185], c: coat, k: 0.05 },
        { bone: 'head', a: [0, 0.95, 0.1], b: [0.02, 1.04, 0.04], r0: 0.034, r1: 0.014, c: coat, k: 0.03 },
      ],
    });
    giveEyes(pet, 'head', [0.34, 0.845, 0.42], [-1, 0, -0.95], 0.048);
    blush(pet, [0.4, 0.755, 0.2], 0.03);
    pet.fasten('head', piece([orb(0, 0.762, 0.385, 0.112, 0.032, 0.135, bill, { rx: 0.1 }, [0.92, 1.08], 16), orb(0, 0.788, 0.305, 0.08, 0.05, 0.065, bill, {}, [0.95, 1.05], 12)]));
    const jaw = new THREE.Group();
    jaw.position.set(0, 0.742, 0.27);
    const low = piece([orb(0, 0.735, 0.365, 0.094, 0.022, 0.108, '#ee8412', { rx: 0.1 }, [0.95, 1.05], 14), orb(0, 0.752, 0.345, 0.06, 0.014, 0.08, '#ff8f9a', {}, [1, 1], 10)], undefined, false);
    low.position.set(0, -0.742, -0.27);
    jaw.add(low);
    pet.fasten('head', jaw);
    pet.jaw = jaw;
    pet.legs = 2; pet.swing = 0.62; pet.stride = 0.6;
    return Object.assign(pet, { tall: 1.05, nose: 0.52 });
  },
};

/** Small still things on one bone (a mane, a blush, nostrils) become one mesh: far fewer things to draw. */
function gather(pet) {
  for (const bone of Object.values(pet.bones)) {
    const still = bone.children.filter((o) => o.isMesh && !o.isSkinnedMesh && o !== pet.mouth?.line);
    if (still.length < 2) continue;
    const lists = { position: [], normal: [], color: [] };
    for (const mesh of still) {
      mesh.updateMatrix();
      const g = mesh.geometry.applyMatrix4(mesh.matrix);
      for (const key of Object.keys(lists)) lists[key].push(g.getAttribute(key).array);
      bone.remove(mesh);
    }
    const g = new THREE.BufferGeometry();
    for (const [key, arrays] of Object.entries(lists)) {
      const all = new Float32Array(arrays.reduce((n, a) => n + a.length, 0));
      let at = 0;
      for (const a of arrays) { all.set(a, at); at += a.length; }
      g.setAttribute(key, new THREE.BufferAttribute(all, 3));
    }
    const mesh = new THREE.Mesh(g, toyStuff());
    mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
    bone.add(mesh);
  }
  return pet;
}
export const makeRacer = (name) => gather(MAKE[name]());

/* --------------------------------------------------------- how they move -- */

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;

/**
 * One moment of a racer. `T` seconds, `seed` so that no two blink together;
 * `gone` metres run in its own measures, `run` 0 standing to 1 at a gallop;
 * `side` its head turned to its own left (radians), `up` its chin; `open` its
 * mouth; `low` crouching at the start line; `cheer` tail and wings going.
 */
export function moveRacer(pet, { T, seed = 0, gone = 0, run = 0, side = 0, up = 0, open = 0, low = 0, cheer = 0 }) {
  stand(pet);
  const b = pet.bones, breath = Math.sin(T * 2.1 + seed), beat = gone / pet.stride;
  (b.chest ?? b.body).scale.setScalar(1 + 0.008 * breath * (1 - run));
  eyes(pet, (T + seed * 1.7) % 4.6 > 0.14);
  openMouth(pet, open);
  for (const ear of pet.ears ?? []) {
    const flick = Math.max(0, Math.sin(T * 1.3 + seed + ear.userData.side)) ** 12;
    ear.rotation.set(-0.45 * run + 0.12 * run * Math.sin(beat * TAU * 2), 0, -ear.userData.side * (0.2 * flick * Math.sin(T * 18) + 0.12 * cheer * Math.sin(T * 9)));
  }
  for (let i = 1; b[`tail${i}`]; i += 1) {
    b[`tail${i}`].rotation.y = (0.13 + 0.25 * cheer) * Math.sin(T * (2.3 + 6 * cheer) + seed - i * 0.6);
    // Running, it flies out behind.
    if (pet.legs === 4 && b.tail2) b[`tail${i}`].rotation.x = (i === 1 ? 0.6 : 0.22) * run + 0.12 * run * Math.sin(beat * TAU - i);
  }
  if (pet.legs === 4) {
    // Hind pair and front pair by turns: a toy's gallop.
    const OFF = { HL: 0, HR: 0.13, FL: 0.46, FR: 0.59 };
    for (const [leg, off] of Object.entries(OFF)) {
      const u = (((beat + off) % 1) + 1) % 1, down = 0.5, wide = pet.swing;
      let hip, knee = 0;
      if (u < down) hip = mix(-wide, wide, u / down);
      else { const v = (u - down) / (1 - down); hip = mix(wide, -wide, smooth(v)); knee = Math.sin(v * Math.PI) * 1.15; }
      b[`leg${leg}`].rotation.x = (hip - knee * 0.4) * run + (leg[0] === 'F' ? -0.22 : 0.16) * low;
      b[`shin${leg}`].rotation.x = knee * run + (leg[0] === 'F' ? 0.1 : 0.12) * low;
    }
    b.body.position.y += run * (0.02 + 0.045 * Math.abs(Math.sin(beat * TAU + 0.4))) - 0.03 * low;
    b.body.rotation.x = run * 0.075 * Math.sin(beat * TAU + 1.2) + 0.06 * low;
  } else {
    // The duck: quick little steps and a waddle, wings out for balance.
    for (const [leg, off] of [['legHL', 0], ['legHR', 0.5]]) b[leg].rotation.x = pet.swing * Math.sin((beat + off) * TAU) * run;
    b.body.position.y += 0.03 * run * Math.abs(Math.sin(beat * TAU)) - 0.03 * low;
    b.body.rotation.set(0.1 * run + 0.08 * low, 0.08 * run * Math.sin(beat * TAU), 0.13 * run * Math.sin(beat * TAU));
    const out = Math.max(run * 0.75, cheer);
    for (const [w, s] of [['wingL', 1], ['wingR', -1]]) b[w].rotation.z = s * (0.04 + out * (0.75 + 0.4 * Math.sin(T * 15)));
    pet.jaw.rotation.x = open * 0.45;
  }
  const necks = ['neck', 'neck1', 'neck2', 'neck3'].map((key) => b[key]).filter(Boolean);
  for (const n of necks) { n.rotation.y += (side * 0.4) / necks.length; n.rotation.x += (-up * 0.35 + (pet.swing < 0.6 ? 0.12 : 0.2) * run + 0.08 * run * Math.sin(beat * TAU + 2) + 0.15 * low) / necks.length; }
  b.head.rotation.y += side * (necks.length ? 0.6 : 1) + 0.05 * Math.sin(T * 0.8 + seed) * (1 - run);
  b.head.rotation.x += -up * 0.65 - 0.12 * run;
  b.head.rotation.z += 0.04 * Math.sin(T * 1.1 + seed * 2) * (1 - run);
}
