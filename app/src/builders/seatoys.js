/**
 * The water animals of the "water animals" lesson (tools/build/wateranimals.js)
 * and the small sea they live in, all made to order in the soft colours of a
 * picture book.
 *
 *   seapage     the one colour of the water all round, paler overhead, and a
 *               few soft shafts of light coming down through it
 *   seamound    a low mound of sand close in front of the child: three bright
 *               corals, sea-weed that sways, a shell, a thread of bubbles
 *   seatoy      one of ten animals: fish, turtle, dolphin, whale, octopus,
 *               crab, starfish, seahorse, shark, jellyfish. Round and kind,
 *               with big eyes that blink; tails that beat as they swim, arms
 *               that can be counted, a jaw that opens, a bell that squeezes
 *   seathought  a round thought beside an animal with the thing it looks
 *               like in it: a star, a little horse, an umbrella
 *
 * The library's sea animals are ten downloads by ten hands: a clownfish as
 * good as a photograph beside an octopus the colour of mud, a grey shark
 * with its teeth bared and a whale that is nearly black. On a plain page they
 * looked harsh, and none could do the one thing its sentence says. These are
 * one family, and each can.
 *
 * Every animal faces +z; `size` is how long it is in metres (the octopus,
 * the seahorse and the jellyfish: how tall; the crab and the starfish: how
 * wide). Where it goes is the lesson's business (behaviours/perform.js);
 * what its own body does is told here, in seconds of its step, so every
 * headset sees the same and the teacher's Pause stops it (lesson-seconds.js).
 */

import { skyDome } from './drawn.js';
import { lessonSeconds, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';
import { MOUND, OCTO, keyed, openAt, sandY, squeeze } from './sea-plan.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const HALF = Math.PI / 2;
const TURN = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

const sphere = (w = 14, h = 10) => new THREE.SphereGeometry(1, w, h);
const halfSphere = (w = 18, h = 8) => new THREE.SphereGeometry(1, w, h, 0, TURN, 0, HALF);

/** A ball pulled into any egg shape: where its middle is, and half of how wide, tall and long it is. */
function ell(parts, x, y, z, sx, sy, sz, color, o = {}) {
  parts.push({
    geometry: o.dome ? halfSphere(o.w, o.h) : sphere(o.w, o.h),
    matrix: place(x, y, z, { sx, sy, sz, rx: o.rx ?? 0, ry: o.ry ?? 0, rz: o.rz ?? 0 }),
    color, shade: o.shade ?? [0.82, 1.06], lumpy: o.lumpy,
  });
}

/** A round pipe from one point to another, wider at one end than the other. */
function pipe(from, to, rFrom, rTo, color, sides = 12) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const axis = b.clone().sub(a);
  const length = axis.length();
  const matrix = new THREE.Matrix4().compose(
    a.clone().add(b).multiplyScalar(0.5),
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize()),
    new THREE.Vector3(1, 1, 1)
  );
  return { geometry: new THREE.CylinderGeometry(rTo, rFrom, length, sides), matrix, color, shade: [0.88, 1.04] };
}

/** A soft limb through the given points: a pipe between each two, a ball at each. `r` is how thick it is at each point. */
function limb(parts, points, r, color, sides = 10) {
  const thick = (i) => (Array.isArray(r) ? r[i] : r);
  for (let i = 0; i + 1 < points.length; i += 1) parts.push(pipe(points[i], points[i + 1], thick(i), thick(i + 1), color, sides));
  points.forEach((p, i) => ell(parts, ...p, thick(i), thick(i), thick(i), color, { w: sides, h: 8, shade: [0.88, 1.04] }));
}

/** A flat round spot lying on a surface: where, which way the surface faces, how wide and how thick. */
function stud(parts, at, normal, r, thick, color) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...normal).normalize());
  parts.push({ geometry: sphere(10, 6), matrix: new THREE.Matrix4().compose(new THREE.Vector3(...at), q, new THREE.Vector3(r, thick, r)), color, shade: [1, 1] });
}

/** A spot on an egg shape (`D` is half its width, height and length; `c` its middle) in the direction `n`. */
function spotOn(parts, c, D, n, r, color, thick = 0.012) {
  const v = new THREE.Vector3(...n).normalize();
  stud(parts, [c[0] + v.x * D[0], c[1] + v.y * D[1], c[2] + v.z * D[2]], [v.x / D[0], v.y / D[1], v.z / D[2]], r, thick, color);
}

/** Half of how wide an egg shape is at height `y` and place `z` along it; 0 where it is not. */
function sideOf(c, D, y, z) {
  const k = 1 - ((y - c[1]) / D[1]) ** 2 - ((z - c[2]) / D[2]) ** 2;
  return k <= 0 ? 0 : D[0] * Math.sqrt(k);
}

/** A thin line through the given points: a smile, a gill. */
function line(parts, points, r, color) {
  for (let i = 0; i + 1 < points.length; i += 1) parts.push({ ...rod(points[i], points[i + 1], r, color, 5), shade: [1, 1] });
  for (const p of points) ell(parts, ...p, r, r, r, color, { w: 6, h: 4, shade: [1, 1] });
}

/** A smile drawn on both sides of an egg-shaped head: `yz` are [y, z] places along it, on the side of the egg. */
function sideSmiles(parts, c, D, yz, r = 0.009, color = '#5a2a22') {
  for (const s of [-1, 1]) line(parts, yz.map(([y, z]) => [c[0] + s * (sideOf(c, D, y, z) + r * 0.3), y, z]), r, color);
}

/** A smile on the front of a face: its lowest point, the front of the face, how wide and how deep the curve is. */
function smile(parts, x, y, z, wide, deep, r = 0.01, color = '#5a2a22', bulge = 0) {
  const points = [];
  for (let i = 0; i <= 8; i += 1) {
    const u = i / 8 * 2 - 1;
    points.push([x + u * wide, y + deep * u * u, z - bulge * u * u]);
  }
  line(parts, points, r, color);
}

/**
 * An eye: white, with a big dark middle and a spark of light in it. Drawn
 * about y = 0: the eyes are one piece that is squashed flat for a moment to
 * blink, and is then set at the height of the eyes.
 */
function eye(parts, x, z, r, look) {
  const d = new THREE.Vector3(...(look ?? [Math.sign(x) * 0.5, 0.05, 0.86])).normalize();
  ell(parts, x, 0, z, r, r, r, '#ffffff', { shade: [0.94, 1] });
  ell(parts, x + d.x * r * 0.6, d.y * r * 0.6, z + d.z * r * 0.6, r * 0.58, r * 0.58, r * 0.58, '#1d1713', { w: 10, h: 8, shade: [1, 1] });
  ell(parts, x + d.x * r * 1.02 + r * 0.16, d.y * r + r * 0.3, z + d.z * r * 1.02 + r * 0.12, r * 0.2, r * 0.2, r * 0.2, '#ffffff', { w: 6, h: 4, shade: [1, 1] });
}

/** A band of colour round an egg shape: `dz` along it from its middle, and `wide` across. */
function bandOn(parts, c, R, dz, wide, color) {
  const k = (z) => Math.sqrt(Math.max(0.02, 1 - (z / R[2]) ** 2)) * 1.02;
  parts.push({
    geometry: new THREE.CylinderGeometry(k(dz + wide / 2), k(dz - wide / 2), 1, 24, 1, true).rotateX(HALF),
    matrix: place(c[0], c[1], c[2] + dz, { sx: R[0], sy: R[1], sz: wide }),
    color, shade: [0.86, 1.06],
  });
}

/**
 * A soft arm that hangs from where it is fixed, in three parts, each fixed
 * to the end of the one before: it can swing, and curl. `long` and `thick`
 * are each part's length and how thick it is where it begins.
 */
function hanging(name, at, long, thick, color, under = null) {
  const pieces = [];
  long.forEach((length, k) => {
    const parts = [];
    const r0 = thick[k], r1 = thick[k + 1] ?? thick[k] * 0.55;
    parts.push(pipe([0, 0, 0], [0, -length, 0], r0, r1, color, 10));
    ell(parts, 0, 0, 0, r0, r0, r0, color, { w: 10, h: 8 });
    if (k === long.length - 1) ell(parts, 0, -length, 0, r1, r1, r1, color, { w: 10, h: 8 });
    // Pale round suckers down its front.
    if (under) for (let i = 0; i < 2; i += 1) ell(parts, 0, -length * (0.3 + i * 0.45), r0 * 0.72, r0 * 0.42, r0 * 0.42, r0 * 0.3, under, { w: 8, h: 6, shade: [1, 1] });
    pieces.push({ name: `${name}${'abc'[k]}`, at: k ? [0, -long[k - 1], 0] : at, parts, parent: k ? `${name}${'abc'[k - 1]}` : null });
  });
  return pieces;
}

/* ------------------------------------------------------------ the ten -- */

/** A fish's coats: its body, the bands round it, its fins. */
const COATS = {
  orange: ['#ff7f1a', '#ffffff', '#ffb02e'],
  yellow: ['#ffd02a', '#ff8f1f', '#ffe680'],
  blue: ['#3f9bea', '#ffe14d', '#7cc4ff'],
  pink: ['#ff7fae', '#ffffff', '#ffb3cf'],
};
const BLUSH = '#ff9aa8';

function fish(coat = 'orange') {
  const [main, band, fin] = COATS[coat] ?? COATS.orange;
  const body = [], eyes = [], tail = [];
  const R = [0.15, 0.27, 0.4], c = [0, 0, 0.06];
  ell(body, ...c, ...R, main, { w: 24, h: 16, shade: [0.84, 1.08] });
  bandOn(body, c, R, 0.12, 0.075, band);
  bandOn(body, c, R, -0.17, 0.07, band);
  // A fin along its back and one under it.
  ell(body, 0, 0.27, -0.04, 0.016, 0.105, 0.2, fin, { rx: 0.22, w: 14, h: 8 });
  ell(body, 0, -0.26, -0.07, 0.014, 0.075, 0.11, fin, { w: 12, h: 8 });
  // A little round mouth, and a smile up each cheek from it.
  ell(body, 0, -0.05, 0.452, 0.034, 0.026, 0.02, '#b8362c', { w: 10, h: 8, shade: [1, 1] });
  sideSmiles(body, c, R, [[-0.055, 0.44], [-0.075, 0.41], [-0.08, 0.375], [-0.07, 0.345], [-0.05, 0.325]], 0.008);
  for (const s of [-1, 1]) {
    eye(eyes, s * 0.112, 0.27, 0.078, [s, 0.08, 0.42]);
    stud(body, [s * (sideOf(c, R, -0.05, 0.25) + 0.002), -0.05, 0.25], [s, -0.1, 0.25], 0.038, 0.008, BLUSH);
  }
  // Its tail, on a hinge: a short stock and two lobes.
  ell(tail, 0, 0, -0.02, 0.05, 0.1, 0.08, main, { w: 12, h: 8 });
  ell(tail, 0, 0.1, -0.15, 0.014, 0.15, 0.1, fin, { rx: -0.62, w: 14, h: 8 });
  ell(tail, 0, -0.1, -0.15, 0.014, 0.15, 0.1, fin, { rx: 0.62, w: 14, h: 8 });
  const side = (s) => { const p = []; ell(p, s * 0.07, -0.03, -0.05, 0.075, 0.012, 0.058, fin, { ry: s * 0.5, rz: -s * 0.35, w: 12, h: 6 }); return p; };
  return {
    long: 1, body, eyes, eyeY: 0.075, mouth: [0, -0.04, 0.5],
    pieces: [
      { name: 'tail', at: [0, 0, -0.3], parts: tail },
      { name: 'finL', at: [-0.14, -0.08, 0.13], parts: side(-1) },
      { name: 'finR', at: [0.14, -0.08, 0.13], parts: side(1) },
    ],
  };
}

function turtle() {
  const body = [], head = [], eyes = [];
  const shell = '#3fa84f', plate = '#2c8a44', light = '#8edb6a', skin = '#a5e07a', belly = '#f6e7a6';
  const D = [0.3, 0.2, 0.35], c = [0, 0, -0.05];
  ell(body, ...c, ...D, shell, { dome: true, w: 26, h: 12, shade: [0.84, 1.1] });
  ell(body, c[0], c[1], c[2], D[0] * 1.08, 0.04, D[2] * 1.07, light, { w: 24, h: 6 });
  ell(body, c[0], c[1] - 0.03, c[2], D[0] * 0.9, 0.075, D[2] * 0.9, belly, { w: 20, h: 8 });
  // The plates of its shell: one in the middle, a ring of six round it, each with a paler heart.
  const plates = [[0, 1, 0, 0.1]];
  for (let i = 0; i < 6; i += 1) plates.push([Math.sin((i / 6) * TURN) * 0.78, 0.62, Math.cos((i / 6) * TURN) * 0.78, 0.085]);
  for (const [nx, ny, nz, r] of plates) {
    spotOn(body, c, D, [nx, ny, nz], r, plate, 0.014);
    spotOn(body, c, D, [nx, ny, nz], r * 0.55, mix(plate, light, 0.55), 0.02);
  }
  ell(body, 0, -0.01, -0.42, 0.03, 0.025, 0.06, skin, { w: 8, h: 6 });
  // Its head on a short neck, drawn from where the neck leaves the shell.
  head.push(pipe([0, 0, -0.04], [0, 0.03, 0.1], 0.06, 0.065, skin, 10));
  const H = [0.1, 0.095, 0.115], hc = [0, 0.045, 0.19];
  ell(head, ...hc, ...H, skin, { w: 18, h: 14, shade: [0.88, 1.08] });
  sideSmiles(head, hc, H, [[0.0, 0.295], [-0.015, 0.27], [-0.02, 0.24], [-0.012, 0.215], [0.002, 0.2]], 0.007);
  const headEyes = [];
  for (const s of [-1, 1]) {
    eye(headEyes, s * 0.078, 0.215, 0.052, [s, 0.1, 0.45]);
    stud(head, [s * (sideOf(hc, H, 0.015, 0.2) + 0.002), 0.015, 0.2], [s, -0.2, 0.2], 0.026, 0.006, BLUSH);
  }
  const flipper = (s, long, wide, back) => {
    const p = [];
    ell(p, s * long * 0.5, 0, -back, long * 0.56, 0.022, wide, skin, { ry: s * 0.45, w: 14, h: 6 });
    for (const [u, r] of [[0.35, 0.02], [0.6, 0.024], [0.82, 0.018]]) stud(p, [s * long * u, 0.022, -back * (0.4 + u)], [0, 1, 0], r, 0.004, mix(skin, plate, 0.45));
    return p;
  };
  return {
    long: 1, body, eyes, eyeY: 0, mouth: [0, 0.06, 0.5],
    sparks: [[0.12, 0.26, 0.1], [-0.16, 0.24, -0.02], [0.02, 0.3, -0.2], [0.2, 0.2, -0.22], [-0.1, 0.27, 0.16], [-0.22, 0.18, -0.26]],
    pieces: [
      { name: 'head', at: [0, 0.0, 0.27], parts: head, eyes: headEyes, eyeY: 0.075 },
      { name: 'ffL', at: [-0.24, -0.01, 0.16], parts: flipper(-1, 0.34, 0.085, 0.07) },
      { name: 'ffR', at: [0.24, -0.01, 0.16], parts: flipper(1, 0.34, 0.085, 0.07) },
      { name: 'hfL', at: [-0.22, -0.01, -0.3], parts: flipper(-1, 0.2, 0.07, 0.07) },
      { name: 'hfR', at: [0.22, -0.01, -0.3], parts: flipper(1, 0.2, 0.07, 0.07) },
    ],
  };
}

function dolphin() {
  const body = [], eyes = [], tail = [];
  const blue = '#5aa5ea', deep = '#3f86d0', pale = '#f1f9ff';
  const R = [0.125, 0.135, 0.34], c = [0, 0.012, 0.03];
  // Its pale belly is the same shape a little lower: it shows below, and the blue above.
  ell(body, c[0], c[1] - 0.03, c[2] + 0.01, R[0] * 0.94, R[1] * 0.9, R[2] * 0.97, pale, { w: 22, h: 14, shade: [0.9, 1.04] });
  ell(body, ...c, ...R, blue, { w: 24, h: 16, shade: [0.92, 1.08] });
  // Only the upper half is blue: cut the blue egg off by hiding its lower part inside a paler one.
  ell(body, c[0], c[1] - 0.1, c[2] + 0.02, R[0] * 0.78, R[1] * 0.5, R[2] * 0.9, pale, { w: 22, h: 12, shade: [0.92, 1.04] });
  // Its round forehead, and its beak: blue above, pale under.
  const H = [0.1, 0.1, 0.12], hc = [0, 0.03, 0.3];
  ell(body, ...hc, ...H, blue, { w: 18, h: 14, shade: [0.92, 1.08] });
  body.push(pipe([0, -0.012, 0.36], [0, -0.022, 0.52], 0.052, 0.03, blue, 12));
  ell(body, 0, -0.022, 0.52, 0.03, 0.03, 0.03, blue, { w: 10, h: 8 });
  body.push(pipe([0, -0.036, 0.34], [0, -0.042, 0.505], 0.046, 0.025, pale, 12));
  for (const s of [-1, 1]) {
    line(body, [[s * 0.032, -0.031, 0.52], [s * 0.048, -0.033, 0.45], [s * 0.066, -0.03, 0.38], [s * 0.084, -0.018, 0.335], [s * 0.094, 0.0, 0.305]], 0.007, '#2d4f7a');
    eye(eyes, s * 0.088, 0.31, 0.046, [s, 0.1, 0.35]);
    stud(body, [s * 0.108, -0.012, 0.25], [s, -0.2, 0.2], 0.026, 0.006, BLUSH);
    // A fin low on each side.
    ell(body, s * 0.13, -0.11, 0.12, 0.022, 0.035, 0.1, deep, { rz: s * 0.9, rx: 0.5, w: 12, h: 8 });
  }
  // The fin on its back, swept back.
  ell(body, 0, 0.165, -0.03, 0.018, 0.1, 0.07, deep, { rx: 0.62, w: 12, h: 8 });
  // Its tail: a stock that tapers, and two flat flukes. On a hinge: a dolphin's tail beats up and down.
  tail.push(pipe([0, 0, 0.03], [0, 0, -0.21], 0.085, 0.03, blue, 12));
  for (const s of [-1, 1]) ell(tail, s * 0.085, 0, -0.245, 0.1, 0.014, 0.055, deep, { ry: -s * 0.55, w: 14, h: 6 });
  return {
    long: 1.04, body, eyes, eyeY: 0.05, mouth: [0, 0.14, 0.28], nose: [0, -0.012, 0.54],
    pieces: [{ name: 'tail', at: [0, 0.012, -0.24], parts: tail }],
  };
}

function whale() {
  const body = [], eyes = [], tail = [];
  const blue = '#3f7fe0', deep = '#2f66c0', pale = '#e6f3ff', groove = '#b5d3f2';
  const R = [0.15, 0.155, 0.37], c = [0, 0, 0.1];
  ell(body, ...c, ...R, blue, { w: 28, h: 18, shade: [0.9, 1.08] });
  // Its pale underside, and the long grooves along it.
  ell(body, c[0], c[1] - 0.06, c[2] + 0.02, R[0] * 1.0, R[1] * 0.72, R[2] * 0.96, pale, { w: 26, h: 14, shade: [0.9, 1.04] });
  const U = [R[0] * 1.0, R[1] * 0.72, R[2] * 0.96], uc = [c[0], c[1] - 0.06, c[2] + 0.02];
  for (const s of [-1, 1]) {
    for (const y of [-0.075, -0.1, -0.125]) {
      const points = [];
      for (let i = 0; i <= 6; i += 1) { const z = 0.1 + i * 0.055; points.push([s * (sideOf(uc, U, y, z) + 0.002), y, z]); }
      line(body, points, 0.004, groove);
    }
    // A long smile from its chin to under its eye.
    const smileAt = [[-0.035, 0.455], [-0.05, 0.42], [-0.058, 0.38], [-0.058, 0.34], [-0.05, 0.3], [-0.036, 0.27], [-0.018, 0.25]];
    line(body, smileAt.map(([y, z]) => [s * (Math.max(sideOf(c, R, y, z), sideOf(uc, U, y, z)) + 0.003), y, z]), 0.006, '#1f3f78');
    eye(eyes, s * 0.128, 0.3, 0.036, [s, 0.1, 0.3]);
    stud(body, [s * (sideOf(c, R, -0.012, 0.235) + 0.002), -0.012, 0.235], [s, -0.2, 0.1], 0.022, 0.005, BLUSH);
  }
  ell(body, 0, 0.14, -0.1, 0.014, 0.03, 0.05, deep, { rx: 0.5, w: 10, h: 6 });
  // Its tail.
  tail.push(pipe([0, 0, 0.06], [0, 0.01, -0.2], 0.1, 0.03, blue, 14));
  for (const s of [-1, 1]) ell(tail, s * 0.1, 0.01, -0.235, 0.115, 0.014, 0.058, deep, { ry: -s * 0.5, w: 14, h: 6 });
  const flipper = (s) => { const p = []; ell(p, s * 0.085, -0.03, -0.03, 0.105, 0.014, 0.045, deep, { ry: s * 0.6, rz: -s * 0.5, w: 12, h: 6 }); return p; };
  return {
    long: 1, body, eyes, eyeY: 0.02, mouth: [0, 0.16, 0.06],
    pieces: [
      { name: 'tail', at: [0, 0.0, -0.26], parts: tail },
      { name: 'finL', at: [-0.13, -0.08, 0.2], parts: flipper(-1) },
      { name: 'finR', at: [0.13, -0.08, 0.2], parts: flipper(1) },
    ],
  };
}

function octopus() {
  const head = [], headEyes = [];
  const purple = '#b46cf2', deep = '#9450d8', pale = '#f3d8ff';
  const D = [0.27, 0.31, 0.24], c = [0, 0.3, 0];
  ell(head, ...c, ...D, purple, { w: 26, h: 18, shade: [0.86, 1.1] });
  for (const [nx, ny, nz, r] of [[0.5, 0.8, 0.3, 0.04], [-0.42, 0.85, 0.3, 0.032], [0.1, 0.95, 0.3, 0.026], [-0.72, 0.55, 0.42, 0.024], [0.78, 0.45, 0.44, 0.026]]) spotOn(head, c, D, [nx, ny, nz], r, pale, 0.008);
  // Its skirt, where the arms begin.
  ell(head, 0, 0.03, 0, 0.26, 0.07, 0.2, deep, { w: 22, h: 8 });
  smile(head, 0, 0.115, 0.232, 0.07, 0.035, 0.009, '#4a1f66', 0.012);
  for (const s of [-1, 1]) {
    eye(headEyes, s * 0.1, 0.2, 0.082);
    stud(head, [s * 0.165, 0.15, 0.185], [s * 0.6, -0.1, 0.8], 0.036, 0.008, BLUSH);
  }
  const pieces = [{ name: 'head', at: [0, 0, 0], parts: head, eyes: headEyes, eyeY: 0.25 }];
  // Eight arms, side by side in a fan that faces the child, so that all eight can be counted.
  OCTO.roots.forEach((x, i) => {
    pieces.push(...hanging(`arm${i}`, [x, 0.03, i % 2 ? -0.04 : 0.05], OCTO.parts, [0.05, 0.042, 0.032, 0.02], i % 2 ? deep : purple, pale));
  });
  return { long: 1.12, body: [], eyes: null, eyeY: 0, mouth: [0, 0.66, 0], pieces };
}

function crab() {
  const body = [], eyes = [], A = [], B = [];
  const red = '#f2553a', deep = '#d93c27', pale = '#ffd9b4';
  const D = [0.27, 0.15, 0.19], c = [0, 0.2, 0];
  ell(body, c[0], c[1] - 0.03, c[2] + 0.01, D[0] * 0.9, D[1] * 0.75, D[2] * 0.92, pale, { w: 20, h: 12 });
  ell(body, ...c, ...D, red, { dome: true, w: 26, h: 12, shade: [0.86, 1.1] });
  ell(body, c[0], c[1], c[2], D[0], 0.045, D[2], red, { w: 24, h: 8 });
  for (const [nx, ny, nz, r] of [[0.45, 0.8, 0.2, 0.03], [-0.5, 0.75, 0.25, 0.026], [0.05, 0.95, -0.1, 0.03]]) spotOn(body, c, D, [nx, ny, nz], r, mix(red, '#ffffff', 0.35), 0.008);
  smile(body, 0, 0.135, 0.186, 0.075, 0.035, 0.01, '#6e1d14', 0.018);
  for (const s of [-1, 1]) {
    // Eyes on stalks.
    body.push(pipe([s * 0.09, 0.3, 0.1], [s * 0.105, 0.41, 0.13], 0.022, 0.02, red, 8));
    eye(eyes, s * 0.105, 0.14, 0.066);
    stud(body, [s * 0.17, 0.165, 0.145], [s * 0.5, -0.1, 0.8], 0.03, 0.007, BLUSH);
  }
  // Three walking legs a side, in two threes that step in turn.
  // Seen from in front they fan out: each foot is set down further out than the one before it, each knee a little lower.
  [[0.09, 0], [-0.01, 1], [-0.11, 0]].forEach(([z, turn], i) => {
    for (const s of [-1, 1]) {
      const into = (turn === 0) === (s < 0) ? A : B;
      limb(into, [[s * 0.21, 0.16, z], [s * (0.33 + i * 0.055), 0.285 - i * 0.04, z - i * 0.01], [s * (0.39 + i * 0.09), 0.016, z - 0.01 - i * 0.03]], [0.036, 0.031, 0.018], deep, 8);
    }
  });
  // A big claw on each side, held up: an arm, a round hand, a finger that stays and a finger that snaps.
  const claw = (s) => {
    const p = [];
    limb(p, [[0, 0, 0], [s * 0.1, 0.06, 0.07]], [0.036, 0.034], deep, 8);
    ell(p, s * 0.155, 0.11, 0.1, 0.075, 0.066, 0.06, red, { w: 14, h: 10 });
    ell(p, s * 0.175, 0.185, 0.1, 0.028, 0.06, 0.03, red, { rz: s * 0.5, w: 10, h: 8 });
    return p;
  };
  const finger = (s) => { const p = []; ell(p, 0, 0.065, 0, 0.026, 0.07, 0.028, mix(red, '#ffffff', 0.18), { w: 10, h: 8 }); return p; };
  return {
    long: 1.14, body, eyes, eyeY: 0.43, legsA: A, legsB: B, mouth: [0, 0.2, 0.25],
    pieces: [
      { name: 'clawL', at: [-0.25, 0.22, 0.09], parts: claw(-1) },
      { name: 'clawR', at: [0.25, 0.22, 0.09], parts: claw(1) },
      { name: 'pinchL', at: [-0.12, 0.13, 0.1], parts: finger(-1), parent: 'clawL' },
      { name: 'pinchR', at: [0.12, 0.13, 0.1], parts: finger(1), parent: 'clawR' },
    ],
  };
}

/** The five arms of a star, as the angles they point at (degrees from the child's right, anticlockwise): one straight up. */
const STAR_ARMS = [90, 18, -54, -126, 162];

function starfish() {
  const body = [], eyes = [], wave = [];
  const main = '#ff7a55', deep = '#f25a3c', dot = '#ffd9bd';
  const arm = (into, a, from = 0) => {
    const dir = [Math.cos(a * DEG), Math.sin(a * DEG)];
    const at = (u) => [dir[0] * (u - from), dir[1] * (u - from)];
    // An arm: three egg shapes, each narrower than the last, so that it tapers to a round tip.
    for (const [u, long, wide, thick] of [[0.16, 0.18, 0.135, 0.08], [0.24, 0.16, 0.118, 0.073], [0.31, 0.14, 0.098, 0.065], [0.38, 0.11, 0.078, 0.056], [0.44, 0.07, 0.058, 0.047]]) {
      const [x, y] = at(u);
      ell(into, x, y, 0, long, wide, thick, main, { rz: a * DEG, w: 16, h: 10, shade: [0.9, 1.06] });
    }
    for (const [u, r] of [[0.2, 0.024], [0.3, 0.02], [0.39, 0.016], [0.455, 0.012]]) {
      const [x, y] = at(u);
      ell(into, x, y, 0.06 - u * 0.03, r, r, r * 0.6, dot, { w: 8, h: 6, shade: [1, 1] });
    }
  };
  ell(body, 0, 0, 0, 0.19, 0.19, 0.085, main, { w: 20, h: 12, shade: [0.9, 1.06] });
  STAR_ARMS.forEach((a, i) => { if (i !== 1) arm(body, a); });
  // The arm it waves with, drawn from its own shoulder.
  arm(wave, STAR_ARMS[1], 0.1);
  smile(body, 0, -0.075, 0.082, 0.06, 0.03, 0.009, '#7a2415', 0.006);
  for (const s of [-1, 1]) {
    eye(eyes, s * 0.07, 0.062, 0.056, [s * 0.25, 0.05, 0.95]);
    stud(body, [s * 0.125, -0.035, 0.07], [s * 0.3, 0, 1], 0.028, 0.006, BLUSH);
  }
  return {
    long: 1, body, eyes, eyeY: 0.035, mouth: [0, 0.1, 0.1],
    sparks: [[0, 0.56, 0.05], [0.56, 0.2, 0.05], [0.36, -0.46, 0.05], [-0.36, -0.46, 0.05], [-0.56, 0.2, 0.05]],
    pieces: [{ name: 'wave', at: [Math.cos(STAR_ARMS[1] * DEG) * 0.1, Math.sin(STAR_ARMS[1] * DEG) * 0.1, 0], parts: wave }],
  };
}

function seahorse() {
  const body = [], head = [], headEyes = [], fin = [];
  const main = '#ffb52e', ridge = '#ff8f2a', pale = '#fff0a8';
  // Its back, from the neck down to the tip of its curled tail: [y, z, how thick]. Many small balls, so it is ridged like the real one.
  const spine = [
    [0.27, -0.005, 0.07], [0.2, 0.02, 0.085], [0.12, 0.04, 0.105], [0.04, 0.035, 0.105], [-0.04, 0.015, 0.094], [-0.12, -0.012, 0.08],
    [-0.19, -0.03, 0.068], [-0.26, -0.03, 0.058], [-0.32, -0.012, 0.05], [-0.37, 0.025, 0.044], [-0.4, 0.075, 0.039], [-0.405, 0.13, 0.034],
    [-0.38, 0.175, 0.03], [-0.335, 0.19, 0.027], [-0.295, 0.17, 0.024], [-0.285, 0.13, 0.021], [-0.305, 0.105, 0.018],
  ];
  spine.forEach(([y, z, r], i) => {
    ell(body, 0, y, z, r * 0.92, r, r, i % 2 ? main : mix(main, ridge, 0.45), { w: 14, h: 10, shade: [0.88, 1.06] });
    if (i + 1 < spine.length) body.push(pipe([0, y, z], [0, spine[i + 1][0], spine[i + 1][1]], r * 0.8, spine[i + 1][2] * 0.8, main, 10));
  });
  // A pale front, on its chest and belly.
  for (const [y, z, r] of [[0.19, 0.075, 0.05], [0.115, 0.105, 0.062], [0.04, 0.1, 0.062], [-0.035, 0.075, 0.052]]) ell(body, 0, y, z, r * 0.8, r, r * 0.55, pale, { w: 10, h: 8, shade: [0.96, 1.04] });
  // Its head, like a little horse's: a long nose, a crest, and it nods. Drawn from the top of its neck.
  const H = [0.074, 0.084, 0.098], hc = [0, 0.07, 0.05];
  ell(head, ...hc, ...H, main, { w: 18, h: 14, shade: [0.9, 1.08] });
  head.push(pipe([0, 0.05, 0.11], [0, 0.02, 0.27], 0.04, 0.03, main, 12));
  ell(head, 0, 0.02, 0.275, 0.036, 0.036, 0.022, ridge, { w: 12, h: 8 });
  for (const [y, z, r] of [[0.155, 0.02, 0.03], [0.16, -0.025, 0.026], [0.145, -0.065, 0.022]]) ell(head, 0, y, z, r * 0.7, r, r, ridge, { w: 8, h: 6 });
  head.push(pipe([0, -0.02, -0.01], [0, 0.03, 0.02], 0.066, 0.07, main, 10));
  for (const s of [-1, 1]) {
    eye(headEyes, s * 0.06, 0.085, 0.045, [s, 0.08, 0.3]);
    line(head, [[s * 0.043, 0.02, 0.2], [s * 0.05, 0.012, 0.17], [s * 0.058, 0.014, 0.14], [s * 0.066, 0.026, 0.12]], 0.006, '#7a4a10');
    stud(head, [s * 0.074, 0.04, 0.07], [s, -0.1, 0.1], 0.02, 0.005, BLUSH);
    // A little fin behind each cheek.
    ell(head, s * 0.07, 0.045, -0.02, 0.012, 0.04, 0.035, ridge, { ry: s * 0.6, w: 8, h: 6 });
  }
  // The fin on its back, which never stops fluttering.
  ell(fin, 0, 0, -0.055, 0.008, 0.085, 0.06, ridge, { w: 12, h: 8 });
  for (const y of [-0.05, 0, 0.05]) line(fin, [[0.009, y * 0.6, -0.01], [0.009, y, -0.105]], 0.004, pale);
  return {
    long: 1, body, eyes: null, eyeY: 0, mouth: [0, 0.31, 0.3],
    pieces: [
      { name: 'head', at: [0, 0.29, -0.005], parts: head, eyes: headEyes, eyeY: 0.085 },
      { name: 'fin', at: [0, 0.06, -0.06], parts: fin },
    ],
  };
}

/**
 * Places along a row of teeth, seen from above: a U, down one side of the
 * jaw from the back, round its front and back up the other side. `wide` is
 * half of how wide the jaw is, `back` and `front` where the row begins and
 * how far forward its front tooth is.
 */
function toothRow(n, wide, back, front) {
  const straight = Math.max(0, front - wide - back), bend = (Math.PI * wide) / 2;
  const whole = 2 * (straight + bend);
  const out = [];
  for (let i = 0; i < n; i += 1) {
    let s = ((i + 0.5) / n) * whole, side = -1;
    if (s > whole / 2) { s = whole - s; side = 1; }
    if (s <= straight) out.push([side * wide, back + s]);
    else { const a = (s - straight) / wide; out.push([side * wide * Math.cos(a), back + straight + wide * Math.sin(a)]); }
  }
  return out;
}

function shark() {
  const body = [], eyes = [], tail = [], jaw = [];
  const blue = '#6a9fe0', deep = '#4f80c4', pale = '#f6fbff', gum = '#ef6f86';
  const tooth = (into, x, y, z, up, tall) => into.push({
    geometry: new THREE.ConeGeometry(0.017, tall, 6), matrix: place(x, y + (up * tall) / 2, z, { rz: up > 0 ? 0 : Math.PI }), color: '#ffffff', shade: [1, 1],
  });
  // Its body stops short of its mouth: the mouth is a real gap between its nose and its jaw.
  const R = [0.125, 0.135, 0.31], c = [0, 0.01, -0.03];
  ell(body, c[0], c[1] - 0.068, c[2], R[0] * 0.97, R[1] * 0.64, R[2] * 0.92, pale, { w: 22, h: 12, shade: [0.92, 1.04] });
  ell(body, ...c, ...R, blue, { w: 24, h: 16, shade: [0.9, 1.08] });
  // Its pointed nose, with the roof of its mouth under it and a row of white teeth round that.
  const N = [0.1, 0.072, 0.2], nc = [0, 0.058, 0.3];
  ell(body, ...nc, ...N, blue, { w: 20, h: 14, shade: [0.9, 1.08] });
  ell(body, 0, -0.006, 0.33, 0.07, 0.014, 0.13, gum, { w: 14, h: 6, shade: [1, 1] });
  for (const [x, z] of toothRow(13, 0.066, 0.24, 0.462)) tooth(body, x, -0.008, z, -1, 0.046);
  for (const s of [-1, 1]) {
    eye(eyes, s * 0.088, 0.27, 0.052, [s, 0.12, 0.42]);
    stud(body, [s * (sideOf(c, R, 0.0, 0.17) + 0.002), 0.0, 0.17], [s, -0.2, 0.2], 0.024, 0.006, BLUSH);
    for (const z of [0.07, 0.035, 0.0]) line(body, [[s * (sideOf(c, R, 0.055, z) + 0.002), 0.055, z], [s * (sideOf(c, R, -0.02, z - 0.012) + 0.002), -0.02, z - 0.012]], 0.004, deep);
    ell(body, s * 0.13, -0.1, 0.02, 0.02, 0.035, 0.1, deep, { rz: s * 0.95, rx: 0.5, w: 12, h: 8 });
  }
  // The tall fin on its back.
  ell(body, 0, 0.19, -0.05, 0.016, 0.12, 0.075, deep, { rx: 0.6, w: 12, h: 8 });
  ell(body, 0, 0.1, -0.26, 0.01, 0.04, 0.03, deep, { rx: 0.6, w: 8, h: 6 });
  // Its lower jaw, on a hinge at the back of its mouth: pale outside, pink within, with its own row of teeth.
  ell(jaw, 0, -0.03, 0.115, 0.076, 0.036, 0.13, pale, { w: 16, h: 8, shade: [0.94, 1.02] });
  ell(jaw, 0, -0.006, 0.115, 0.06, 0.012, 0.108, gum, { w: 14, h: 6, shade: [1, 1] });
  for (const [x, z] of toothRow(11, 0.056, 0.04, 0.232)) tooth(jaw, x, -0.006, z, 1, 0.04);
  // Its tail: a tall lobe and a short one.
  tail.push(pipe([0, 0, 0.04], [0, 0.005, -0.14], 0.075, 0.03, blue, 12));
  ell(tail, 0, 0.11, -0.2, 0.012, 0.16, 0.055, deep, { rx: -0.6, w: 12, h: 8 });
  ell(tail, 0, -0.065, -0.185, 0.012, 0.1, 0.045, deep, { rx: 0.7, w: 12, h: 8 });
  return {
    long: 1, body, eyes, eyeY: 0.075, mouth: [0, -0.06, 0.46],
    sparks: [[0.13, -0.05, 0.5], [-0.13, -0.05, 0.5], [0.1, -0.2, 0.5], [-0.1, -0.2, 0.5]], sparkColor: '#ffffff',
    pieces: [
      { name: 'jaw', at: [0, -0.03, 0.2], parts: jaw },
      { name: 'tail', at: [0, 0.01, -0.3], parts: tail },
    ],
  };
}

function jellyfish() {
  const bell = [], bellEyes = [];
  const pink = '#ff94c8', deep = '#f562a8', pale = '#ffd9ec', frill = '#c79bff';
  const D = [0.3, 0.26, 0.3], c = [0, 0, 0];
  ell(bell, ...c, ...D, pink, { dome: true, w: 28, h: 12, shade: [0.9, 1.1] });
  ell(bell, 0, 0, 0, D[0] * 1.03, 0.04, D[2] * 1.03, pale, { w: 26, h: 6 });
  // A scalloped edge: a ring of small pale balls.
  for (let i = 0; i < 14; i += 1) { const a = ((i + 0.5) / 14) * TURN; ell(bell, Math.cos(a) * D[0], -0.02, Math.sin(a) * D[2], 0.05, 0.032, 0.05, pale, { w: 8, h: 6 }); }
  for (const [nx, ny, nz, r] of [[0.3, 0.88, 0.2, 0.04], [-0.4, 0.8, 0.3, 0.032], [0.7, 0.55, 0.3, 0.026], [-0.72, 0.5, 0.35, 0.024], [0, 0.95, -0.2, 0.03]]) spotOn(bell, c, D, [nx, ny, nz], r, pale, 0.008);
  smile(bell, 0, 0.05, 0.298, 0.055, 0.028, 0.008, '#8a2a5a', 0.012);
  for (const s of [-1, 1]) {
    eye(bellEyes, s * 0.085, 0.262, 0.056, [s * 0.2, 0, 0.98]);
    stud(bell, [s * 0.155, 0.06, 0.252], [s * 0.6, 0.2, 0.8], 0.028, 0.006, '#ff6fa8');
  }
  const pieces = [{ name: 'bell', at: [0, 0, 0], parts: bell, eyes: bellEyes, eyeY: 0.118 }];
  // Three thick frilly arms from its middle, and six thin threads from its edge.
  [[-0.08, 0.02], [0.08, 0.03], [0, -0.07]].forEach(([x, z], i) => pieces.push(...hanging(`frill${i}`, [x, -0.01, z], [0.15, 0.14, 0.12], [0.055, 0.048, 0.038, 0.026], i === 2 ? deep : frill)));
  for (let i = 0; i < 6; i += 1) {
    const a = ((i + 0.5) / 6) * TURN;
    pieces.push(...hanging(`thread${i}`, [Math.cos(a) * 0.22, -0.01, Math.sin(a) * 0.2], [0.22, 0.2, 0.18], [0.018, 0.015, 0.012, 0.008], i % 2 ? pink : deep));
  }
  return { long: 0.92, body: [], eyes: null, eyeY: 0, mouth: [0, 0.3, 0], pieces };
}

const KINDS = { fish, turtle, dolphin, whale, octopus, crab, starfish, seahorse, shark, jellyfish };

/** Each kind's shapes are made once and worn by every one of that kind: the lesson has a fish for each part a fish plays. */
const made = new Map();
function shapesOf(kind, coat) {
  const key = `${kind}/${coat}`;
  if (made.has(key)) return made.get(key);
  const make = KINDS[kind];
  if (!make) throw new Error(`seatoy: no animal called ${kind}`);
  const raw = make(coat || undefined);
  const merged = (parts) => (parts?.length ? mergeParts(parts) : null);
  const out = {
    ...raw,
    body: merged(raw.body), eyes: merged(raw.eyes), legsA: merged(raw.legsA), legsB: merged(raw.legsB),
    pieces: raw.pieces.map((piece) => ({ ...piece, geometry: merged(piece.parts), eyeGeometry: merged(piece.eyes) })),
  };
  made.set(key, out);
  return out;
}

/** What eyes are made of: wet, so they take a little shine. One for all. */
let wet = null, air = null;
const spark = {};
const eyeStuff = () => (wet ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0 }));
const sparkStuff = (color = '#fff3a0') => (spark[color] ??= new THREE.MeshBasicMaterial({ color, toneMapped: false }));
/** What a bubble is made of: bright, and a little see-through. */
const airStuff = () => (air ??= new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: new THREE.Color('#bfefff'), emissiveIntensity: 0.55, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.62, depthWrite: false }));

/** A four-pointed twinkle. */
function twinkle(color) {
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(1), sparkStuff(color));
  star.scale.setScalar(0.0001);
  Object.assign(star.userData, { castShadow: false, receiveShadow: false });
  return star;
}

/** A beach ball: six gores, red, white, yellow, white, blue, white. */
let ballShape = null;
function ballGeometry() {
  if (ballShape) return ballShape;
  const parts = [];
  ['#ff5a4d', '#ffffff', '#ffd23f', '#ffffff', '#3fa0f0', '#ffffff'].forEach((color, i) => {
    parts.push({ geometry: new THREE.SphereGeometry(1, 6, 12, (i / 6) * TURN, TURN / 6), matrix: place(0, 0, 0, { rz: 0.5, rx: 0.3 }), color, shade: [0.86, 1.06] });
  });
  ballShape = mergeParts(parts);
  return ballShape;
}

/**
 * How each animal's own body moves. `r` is its moving pieces by name, `c`
 * what time it is: `t` seconds of its step, `now` seconds of the lesson,
 * `beat` how far its tail has beaten (it beats faster the faster it swims).
 */
const MOVES = {
  fish(r, c) {
    r.tail.rotation.y = Math.sin(c.beat) * 0.5;
    r.inner.rotation.y += Math.sin(c.beat) * -0.07;
    r.finL.rotation.y = -0.2 - Math.sin(c.beat * 0.5 + 1) * 0.35;
    r.finR.rotation.y = 0.2 + Math.sin(c.beat * 0.5 + 1) * 0.35;
  },
  turtle(r, c) {
    const tuck = openAt(c.tucks, c.t, 0.35, 0.35);
    const out = 1 - tuck * 0.9;
    const stroke = Math.sin(c.beat * 0.5);
    r.ffL.rotation.z = 0.12 + stroke * 0.5; r.ffR.rotation.z = -0.12 - stroke * 0.5;
    r.ffL.rotation.y = stroke * 0.25; r.ffR.rotation.y = -stroke * 0.25;
    r.hfL.rotation.z = -stroke * 0.3; r.hfR.rotation.z = stroke * 0.3;
    for (const piece of [r.ffL, r.ffR, r.hfL, r.hfR]) piece.scale.setScalar(out);
    // Its head goes back into its shell, and its eyes still peep out.
    r.head.scale.setScalar(1 - tuck * 0.2);
    r.head.position.z = c.homes.head[2] - tuck * 0.12;
    r.head.rotation.x = Math.sin(c.now * 1.3) * 0.08 - 0.05;
    r.head.rotation.y = Math.sin(c.now * 0.7) * 0.12;
  },
  dolphin(r, c) {
    r.tail.rotation.x = Math.sin(c.beat * 0.8) * 0.42;
    r.inner.rotation.x += Math.sin(c.beat * 0.8 + 1.2) * 0.04;
  },
  whale(r, c) {
    r.tail.rotation.x = Math.sin(c.beat * 0.45) * 0.26;
    r.finL.rotation.z = 0.1 + Math.sin(c.beat * 0.45 + 1) * 0.22;
    r.finR.rotation.z = -0.1 - Math.sin(c.beat * 0.45 + 1) * 0.22;
  },
  octopus(r, c) {
    const done = c.counts.length && c.t > c.counts[c.counts.length - 1][0] + 0.7;
    r.head.scale.set(1 + Math.sin(c.now * 2) * 0.02, 1 - Math.sin(c.now * 2) * 0.025, 1);
    for (let i = 0; i < 8; i += 1) {
      const side = Math.sign(OCTO.leans[i]);
      // Counted: it swings out and its tip curls, with a little bounce as it is named, and stays out.
      const at = c.counts[i]?.[0];
      const u = at === undefined ? -1 : c.t - at;
      const lifted = u < 0 ? 0 : smooth(u / 0.22);
      const bounce = u < 0 ? 0 : Math.exp(-u * 4) * Math.sin(u * 16) * 0.4;
      const sway = Math.sin(c.now * 1.5 + i * 0.9) * (done ? 0.11 : 0.05);
      r[`arm${i}a`].rotation.z = (OCTO.leans[i] + side * OCTO.lift * (lifted + bounce)) * DEG + sway;
      r[`arm${i}b`].rotation.z = side * OCTO.curl[1] * DEG + sway * 0.9 + side * bounce * 0.2;
      r[`arm${i}c`].rotation.z = side * OCTO.curl[2] * DEG + sway * 1.4 + side * bounce * 0.3;
      r[`arm${i}a`].scale.setScalar(1 + Math.max(0, bounce) * 0.25);
    }
  },
  crab(r, c) {
    const g = c.walk;
    if (r.legsA) { r.legsA.rotation.z = Math.sin(g) * 0.09; r.legsA.position.y = Math.max(0, Math.cos(g)) * 0.025; }
    if (r.legsB) { r.legsB.rotation.z = -Math.sin(g) * 0.09; r.legsB.position.y = Math.max(0, -Math.cos(g)) * 0.025; }
    r.inner.position.y = Math.abs(Math.sin(g)) * 0.012;
    r.inner.rotation.z = Math.sin(g) * 0.03;
    const wave = openAt(c.waves, c.t, 0.25, 0.25);
    const snap = 0.5 + 0.5 * Math.sin(c.now * 9);
    r.clawL.rotation.z = Math.sin(c.now * 2.1) * 0.08 + wave * Math.sin(c.t * 8) * 0.3;
    r.clawR.rotation.z = -Math.sin(c.now * 2.1 + 1) * 0.08;
    r.pinchL.rotation.z = -0.15 - snap * 0.55;
    r.pinchR.rotation.z = 0.15 + (1 - snap) * 0.55;
  },
  starfish(r, c) {
    const wave = openAt(c.waves, c.t, 0.25, 0.25);
    r.wave.rotation.z = wave * (0.15 + Math.sin(c.t * 9) * 0.32);
    const glad = openAt(c.shine ? [[c.shine[0], c.shine[1] - c.shine[0]]] : [], c.t, 0.3, 0.4);
    r.inner.scale.setScalar(1 + glad * (0.05 + 0.03 * Math.sin(c.t * 6)));
  },
  seahorse(r, c) {
    r.fin.rotation.y = Math.sin(c.now * 26) * 0.55;
    const nod = openAt(c.waves, c.t, 0.2, 0.2);
    r.head.rotation.x = Math.sin(c.now * 1.6) * 0.05 + nod * (0.12 + Math.sin(c.t * 7) * 0.14);
    r.inner.rotation.x += Math.sin(c.now * 1.6 + 0.6) * 0.04;
  },
  shark(r, c) {
    r.tail.rotation.y = Math.sin(c.beat * 0.8) * 0.42;
    r.inner.rotation.y += Math.sin(c.beat * 0.8) * -0.05;
    r.jaw.rotation.x = -0.08 + openAt(c.bites, c.t, 0.4, 0.4) * 0.72;
  },
  jellyfish(r, c) {
    const p = squeeze(c.now, c.late);
    r.bell.scale.set(1 - p * 0.17, 1 + p * 0.16, 1 - p * 0.17);
    r.inner.position.y = (p - 0.4) * 0.05;
    for (let i = 0; i < 3; i += 1) {
      const sway = Math.sin(c.now * 1.4 + i * 2.1) * 0.12;
      r[`frill${i}a`].rotation.z = sway - p * 0.1 * (i === 0 ? -1 : i === 1 ? 1 : 0);
      r[`frill${i}b`].rotation.z = sway * 1.2;
      r[`frill${i}c`].rotation.z = sway * 1.5;
      r[`frill${i}a`].rotation.x = Math.cos(c.now * 1.1 + i) * 0.08;
    }
    for (let i = 0; i < 6; i += 1) {
      const a = ((i + 0.5) / 6) * TURN;
      const sway = Math.sin(c.now * 1.2 + i * 1.3) * 0.13;
      // Squeezed, its threads are drawn in under it; released, they trail out.
      const inward = (0.35 - p * 0.5) * 0.4;
      r[`thread${i}a`].rotation.z = Math.cos(a) * inward + sway;
      r[`thread${i}a`].rotation.x = -Math.sin(a) * inward + sway * 0.4;
      r[`thread${i}b`].rotation.z = sway * 1.3;
      r[`thread${i}c`].rotation.z = sway * 1.7;
    }
  },
};

AFRAME.registerComponent('seatoy', {
  schema: {
    kind: { type: 'string', default: 'fish' },
    /** How long it is, in metres (octopus, seahorse, jellyfish: how tall; crab, starfish: how wide). */
    size: { type: 'number', default: 1 },
    /** A fish's colours: orange, yellow, blue, pink. */
    coat: { type: 'string', default: '' },
    /** Bubbles from its mouth: "2.4:5 6:4" lets five go from 2.4 seconds and four from 6. */
    puffs: { type: 'string', default: '' },
    /** How far across (metres a second) its bubbles drift as they rise. */
    drift: { type: 'number', default: 0 },
    /** A turtle draws its head and flippers into its shell: "3.4:1.3" does so at 3.4 seconds, for 1.3. */
    tucks: { type: 'string', default: '' },
    /** Twinkles round what the voice is speaking of (a turtle's shell, a shark's teeth, a starfish): "2.8:4.8" from 2.8 seconds to 4.8. */
    shine: { type: 'string', default: '' },
    /** An octopus's arms are counted: the second at which each of the eight swings out, "2.2 2.6 3 …". */
    counts: { type: 'string', default: '' },
    /** A crab waves its claw, a starfish its arm, a seahorse nods: "0.4:1.2" at 0.4 seconds, for 1.2. */
    waves: { type: 'string', default: '' },
    /** A shark opens its mouth: "2.3:2.8" at 2.3 seconds, for 2.8. */
    bites: { type: 'string', default: '' },
    /** A dolphin has a ball on its nose, and tosses it: "2 2.9 3.8" at each of those seconds. `spins` turns it round itself: "5.6:1.2". */
    ball: { type: 'boolean', default: false },
    tosses: { type: 'string', default: '' },
    /** How high the ball goes, in the dolphin's own lengths. */
    toss: { type: 'number', default: 0.2 },
    spins: { type: 'string', default: '' },
    /** How many of its own lengths a crab covers with one turn of its legs. */
    stride: { type: 'number', default: 0.22 },
    /** How fast its tail beats when it is still, and how much faster for each of its own lengths it swims in a second. */
    idle: { type: 'number', default: 5 },
    gain: { type: 'number', default: 9 },
    /** A jellyfish's beat begins this many seconds on; each one blinks in its own time. */
    late: { type: 'number', default: 0 },
    seed: { type: 'int', default: 1 },
  },

  init() {
    const d = this.data;
    const s = shapesOf(d.kind, d.coat);
    this.shapes = s;
    const root = new THREE.Group();
    const inner = new THREE.Group();
    root.add(inner);
    const rig = { inner };
    this.blinks = [];

    if (s.body) inner.add(new THREE.Mesh(s.body, flatMaterial()));
    if (s.eyes) {
      const eyes = new THREE.Mesh(s.eyes, eyeStuff());
      eyes.position.y = s.eyeY;
      inner.add(eyes);
      this.blinks.push(eyes);
    }
    for (const key of ['legsA', 'legsB']) {
      if (!s[key]) continue;
      rig[key] = new THREE.Mesh(s[key], flatMaterial());
      inner.add(rig[key]);
    }
    for (const piece of s.pieces) {
      const group = new THREE.Group();
      group.position.set(...piece.at);
      if (piece.geometry) group.add(new THREE.Mesh(piece.geometry, flatMaterial()));
      if (piece.eyeGeometry) {
        const eyes = new THREE.Mesh(piece.eyeGeometry, eyeStuff());
        eyes.position.y = piece.eyeY;
        group.add(eyes);
        this.blinks.push(eyes);
      }
      (piece.parent ? rig[piece.parent] : inner).add(group);
      rig[piece.name] = group;
    }
    this.rig = rig;
    this.homes = Object.fromEntries(s.pieces.map((piece) => [piece.name, piece.at]));

    // Twinkles round the thing the voice speaks of: light points at it, and nothing else does.
    this.shine = keyed(d.shine)[0] ?? null;
    this.stars = [];
    if (this.shine && s.sparks) {
      for (const at of s.sparks) {
        const star = twinkle(s.sparkColor);
        star.position.set(...at);
        inner.add(star);
        this.stars.push(star);
      }
    }

    // A dolphin's ball, on the tip of its nose.
    if (d.ball && s.nose) {
      this.ball = new THREE.Mesh(ballGeometry(), flatMaterial());
      this.ballSize = 0.095;
      this.ball.scale.setScalar(this.ballSize);
      inner.add(this.ball);
    }

    // Bubbles: they leave its mouth and rise through the water by themselves, so they are not part of it.
    this.puffs = [];
    for (const [at, count = 4] of keyed(d.puffs)) for (let i = 0; i < count; i += 1) this.puffs.push({ born: at + i * 0.13, from: null, mesh: null, k: this.puffs.length });
    this.air = new THREE.Group();
    for (const puff of this.puffs) {
      puff.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), airStuff());
      puff.mesh.visible = false;
      Object.assign(puff.mesh.userData, { castShadow: false, receiveShadow: false });
      this.air.add(puff.mesh);
    }

    this.scale = d.size / s.long;
    root.scale.setScalar(this.scale);
    this.el.setObject3D('mesh', root);

    this.times = {
      tucks: keyed(d.tucks), counts: keyed(d.counts), waves: keyed(d.waves), bites: keyed(d.bites),
      tosses: keyed(d.tosses), spins: keyed(d.spins), shine: this.shine, late: d.late, homes: this.homes,
    };
    this.every = 3.1 + ((d.seed * 7) % 6) * 0.43;
    this.late = (d.seed * 1.37) % this.every;
    this.beat = d.seed * 1.7;
    this.walk = 0;
    this.was = null;
    this.last = null;
    this.here = new THREE.Vector3();
    this.up = new THREE.Vector3();
    this.turn = new THREE.Quaternion();
  },

  tick() {
    const o = this.el.object3D;
    if (!o.visible) {
      this.was = null;
      if (this.air.parent) this.air.visible = false;
      return;
    }
    const s = this.shapes, d = this.data, r = this.rig;
    const t = stepSeconds();
    const now = lessonSeconds();
    const dt = this.last === null ? 0 : Math.max(0, Math.min(0.1, now - this.last));
    this.last = now;

    // A blink, in its own time.
    const shut = (now + this.late) % this.every < 0.13 ? 0.12 : 1;
    for (const eyes of this.blinks) eyes.scale.y = shut;

    // How far it has gone since the last look: its tail beats faster the faster it swims, a crab's legs step by the ground it covers.
    this.here.copy(o.position);
    let gone = 0, across = 0;
    if (this.was) {
      gone = this.here.distanceTo(this.was);
      across = this.here.x - this.was.x;
      if (gone > 0.6) gone = across = 0;
    }
    this.was = (this.was ?? new THREE.Vector3()).copy(this.here);
    const lengths = gone / Math.max(0.05, d.size);
    this.beat += dt * d.idle + lengths * d.gain;
    this.walk += (across / (d.stride * d.size)) * TURN;

    r.inner.rotation.set(0, 0, 0);
    r.inner.position.set(0, 0, 0);
    MOVES[d.kind]?.(r, { t, now, beat: this.beat, walk: this.walk, ...this.times });

    // A dolphin turns round itself, with the ball still on its nose.
    if (this.times.spins.length) {
      for (const [at, long] of this.times.spins) {
        const u = (t - at) / long;
        if (u > 0 && u < 1) r.inner.rotation.z = smooth(u) * TURN;
      }
    }
    if (this.ball) {
      let high = 0;
      for (const [at] of this.times.tosses) {
        const u = (t - at) / 0.85;
        if (u > 0 && u < 1) high = Math.max(high, 4 * u * (1 - u) * d.toss);
      }
      // Straight up, whichever way the dolphin is tipped.
      o.getWorldQuaternion(this.turn);
      this.up.set(0, 1, 0).applyQuaternion(this.turn.invert()).applyEuler(new THREE.Euler(-r.inner.rotation.x, 0, -r.inner.rotation.z));
      this.ball.position.set(...s.nose).addScaledVector(this.up, high + this.ballSize * 0.9);
      this.ball.position.z += this.ballSize * 0.35;
      this.ball.rotation.x = t * 2.2;
      this.ball.rotation.z = Math.sin(now * 1.3) * 0.4;
    }

    // Twinkles.
    if (this.stars.length) {
      const [from, to] = this.shine;
      const lit = Math.max(0, Math.min(smooth((t - from) / 0.4), 1 - smooth((t - to) / 0.5)));
      this.stars.forEach((star, i) => {
        // A glint is the same few centimetres on a whale as on a fish.
        const size = (lit * Math.max(0, Math.sin(t * 4.6 + i * 1.9)) * (0.02 + (i % 3) * 0.008)) / this.scale;
        star.scale.setScalar(Math.max(0.0001, size));
        star.rotation.y = t * 2 + i;
      });
    }

    // Bubbles.
    if (this.puffs.length) {
      if (!this.air.parent && o.parent) o.parent.add(this.air);
      this.air.visible = true;
      for (const puff of this.puffs) {
        const age = t - puff.born;
        if (age < 0 || age > 2.6) { puff.mesh.visible = false; puff.from = null; continue; }
        if (!puff.from) {
          puff.from = new THREE.Vector3(...s.mouth);
          r.inner.localToWorld(puff.from);
          o.parent.worldToLocal(puff.from);
        }
        const size = (0.028 + (puff.k % 3) * 0.012) * Math.min(1, 0.4 + age * 1.5) * Math.max(0.3, d.size * 0.6);
        puff.mesh.visible = true;
        puff.mesh.scale.setScalar(size * (age > 2.2 ? 1 - (age - 2.2) / 0.4 : 1));
        puff.mesh.position.set(puff.from.x + Math.sin(age * 5 + puff.k * 2.1) * 0.035 + age * d.drift, puff.from.y + age * (0.5 + (puff.k % 4) * 0.06), puff.from.z);
      }
    }
  },

  highlightAnchor() { return { radius: this.data.size * 0.6, thickness: 0.02, opacity: 0 }; },

  // Its shapes are every such animal's, and are kept; only what is its own goes.
  remove() {
    this.air.parent?.remove(this.air);
    for (const puff of this.puffs) puff.mesh.geometry.dispose();
    for (const star of this.stars) star.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------ the thoughts -- */

/** A five-pointed star, flat, with a little thickness. */
function starParts(color, light) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = HALF + (i / 10) * TURN, r = i % 2 ? 0.2 : 0.5;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 4 });
  geometry.translate(0, 0, -0.05);
  const parts = [{ geometry, color, shade: [0.92, 1.08] }];
  ell(parts, -0.07, 0.1, 0.085, 0.07, 0.05, 0.012, light, { w: 10, h: 6, shade: [1, 1] });
  return parts;
}

/** A toy horse seen from its side, its nose to the child's right. About half a metre long. */
function horseParts() {
  const p = [];
  const coat = '#c9824a', dark = '#5e3520', pale = '#fff1d8', red = '#e8483c';
  ell(p, 0, 0.0, 0, 0.26, 0.15, 0.1, coat, { w: 18, h: 12 });
  for (const [x, lean] of [[-0.18, -0.03], [-0.1, 0.02], [0.1, -0.02], [0.18, 0.03]]) {
    p.push(pipe([x, -0.08, x < 0 === (Math.abs(x) > 0.15) ? 0.04 : -0.04], [x + lean, -0.33, 0], 0.04, 0.032, coat, 8));
    ell(p, x + lean, -0.345, 0, 0.042, 0.028, 0.042, dark, { w: 8, h: 6 });
  }
  // Its neck and head.
  p.push(pipe([0.17, 0.06, 0], [0.3, 0.3, 0], 0.085, 0.065, coat, 10));
  ell(p, 0.33, 0.33, 0, 0.085, 0.075, 0.07, coat, { w: 14, h: 10 });
  p.push(pipe([0.35, 0.32, 0], [0.47, 0.25, 0], 0.062, 0.048, coat, 10));
  ell(p, 0.475, 0.247, 0, 0.05, 0.048, 0.05, pale, { w: 10, h: 8 });
  for (const s of [-1, 1]) {
    ell(p, 0.3, 0.42, s * 0.04, 0.022, 0.045, 0.02, coat, { rz: 0.2, w: 8, h: 6 });
    ell(p, 0.36, 0.35, s * 0.066, 0.02, 0.024, 0.012, '#1d1713', { w: 8, h: 6, shade: [1, 1] });
    ell(p, 0.366, 0.358, s * 0.074, 0.007, 0.007, 0.005, '#ffffff', { w: 6, h: 4, shade: [1, 1] });
  }
  // A dark mane down its neck and a tail; a red saddle.
  for (const [x, y, r] of [[0.27, 0.4, 0.04], [0.235, 0.33, 0.045], [0.2, 0.26, 0.045], [0.165, 0.19, 0.04]]) ell(p, x, y, 0, r, r, r * 0.7, dark, { w: 8, h: 6 });
  p.push(pipe([-0.25, 0.04, 0], [-0.36, -0.14, 0], 0.035, 0.05, dark, 8));
  ell(p, -0.36, -0.15, 0, 0.05, 0.06, 0.045, dark, { w: 8, h: 6 });
  ell(p, -0.02, 0.1, 0, 0.11, 0.07, 0.108, red, { w: 12, h: 8 });
  return p;
}

/** An umbrella's canopy (drawn open, about its top) and its stick with a crook. */
function umbrellaParts() {
  const canopy = [], stick = [];
  const pink = '#ff7fb6', pale = '#ffd9ec', wood = '#8a5a34';
  for (let i = 0; i < 8; i += 1) {
    canopy.push({ geometry: new THREE.SphereGeometry(1, 3, 8, (i / 8) * TURN, TURN / 8, 0, HALF * 0.9), matrix: place(0, -0.2, 0, { sx: 0.36, sy: 0.22, sz: 0.36 }), color: i % 2 ? pink : pale, shade: [0.9, 1.06] });
    const a = ((i + 0.5) / 8) * TURN;
    ell(canopy, Math.cos(a) * 0.335, -0.185, Math.sin(a) * 0.335, 0.03, 0.03, 0.03, i % 2 ? pink : pale, { w: 8, h: 6 });
  }
  ell(canopy, 0, 0.03, 0, 0.022, 0.035, 0.022, wood, { w: 8, h: 6 });
  stick.push(pipe([0, 0, 0], [0, -0.52, 0], 0.014, 0.014, wood, 8));
  for (let i = 0; i < 6; i += 1) {
    const a = Math.PI + (i / 6) * Math.PI, b = Math.PI + ((i + 1) / 6) * Math.PI;
    stick.push(pipe([0.05 + Math.cos(a) * 0.05, -0.52 + Math.sin(a) * 0.05, 0], [0.05 + Math.cos(b) * 0.05, -0.52 + Math.sin(b) * 0.05, 0], 0.016, 0.016, '#e8483c', 8));
  }
  return { canopy, stick };
}

let cloud = null, cloudEdge = null;
const cloudStuff = () => (cloud ??= new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.93, depthWrite: false, toneMapped: false, fog: false }));
const cloudEdgeStuff = () => (cloudEdge ??= new THREE.MeshBasicMaterial({ color: '#8fd2e6', transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, fog: false }));

AFRAME.registerComponent('seathought', {
  schema: {
    /** What is in it: star, horse, umbrella. */
    kind: { type: 'string', default: 'star' },
    /** How wide the thought is, in metres. */
    size: { type: 'number', default: 0.9 },
    /** The second it pops up, and the second it goes again (never, if less than 0). */
    from: { type: 'number', default: 2 },
    till: { type: 'number', default: -1 },
    /** Which side its two little bubbles trail off to, towards the animal thinking it: -1 left, 1 right. */
    side: { type: 'number', default: -1 },
  },

  init() {
    const { kind, size, side } = this.data;
    const root = new THREE.Group();
    const disc = (r, x, y, z = 0) => {
      const g = new THREE.Group();
      const edge = new THREE.Mesh(new THREE.CircleGeometry(r * 1.07, 40), cloudEdgeStuff());
      edge.position.z = -0.004;
      const face = new THREE.Mesh(new THREE.CircleGeometry(r, 40), cloudStuff());
      for (const m of [edge, face]) Object.assign(m.userData, { castShadow: false, receiveShadow: false });
      edge.renderOrder = 1; face.renderOrder = 2;
      g.add(edge, face);
      g.position.set(x, y, z);
      return g;
    };
    root.add(disc(0.5, 0, 0));
    this.dots = [disc(0.1, side * 0.5, -0.42), disc(0.055, side * 0.68, -0.58)];
    root.add(...this.dots);

    const inside = new THREE.Group();
    inside.position.z = 0.09;
    if (kind === 'star') {
      this.thing = new THREE.Mesh(mergeParts(starParts('#ffc928', '#fff3b0')), flatMaterial());
      this.thing.scale.setScalar(0.72);
      this.stars = [[0.34, 0.3], [-0.36, 0.22], [0.3, -0.3], [-0.26, -0.34]].map(([x, y]) => { const s = twinkle(); s.position.set(x, y, 0.02); inside.add(s); return s; });
    } else if (kind === 'horse') {
      this.thing = new THREE.Mesh(mergeParts(horseParts()), flatMaterial());
      this.thing.scale.setScalar(0.82);
      this.thing.position.set(-0.04, 0.0, 0);
    } else {
      const { canopy, stick } = umbrellaParts();
      this.thing = new THREE.Group();
      this.canopy = new THREE.Mesh(mergeParts(canopy), flatMaterial());
      this.thing.add(this.canopy, new THREE.Mesh(mergeParts(stick), flatMaterial()));
      this.thing.position.set(0, 0.3, 0);
      this.thing.rotation.z = -0.12;
      this.thing.scale.setScalar(0.95);
    }
    this.thing.traverse((m) => Object.assign(m.userData, { castShadow: false, receiveShadow: false }));
    inside.add(this.thing);
    root.add(inside);
    this.inside = inside;
    root.scale.setScalar(size);
    this.root = root;
    this.el.setObject3D('mesh', root);
  },

  tick() {
    const o = this.el.object3D;
    if (!o.visible) return;
    const { kind, from, till, size } = this.data;
    const t = stepSeconds(), now = lessonSeconds();
    const u = (t - from) / 0.45;
    // It pops up a little too big and settles; and goes the same way.
    let k = u <= 0 ? 0 : u >= 1 ? 1 : 1 + 0.18 * Math.sin(u * Math.PI) * (1 - u) + (smooth(u) - 1);
    if (till >= 0) k *= 1 - smooth((t - till) / 0.35);
    this.root.scale.setScalar(Math.max(0.0001, k * size));
    this.dots.forEach((dot, i) => dot.scale.setScalar(Math.max(0.0001, smooth((t - from + 0.25 - i * 0.12) / 0.25))));
    if (kind === 'star') {
      this.thing.rotation.z = Math.sin(now * 1.6) * 0.14;
      this.thing.scale.setScalar(0.72 * (1 + 0.06 * Math.sin(now * 4)));
      this.stars.forEach((s, i) => { s.scale.setScalar(Math.max(0.0001, Math.max(0, Math.sin(now * 4.2 + i * 1.7)) * 0.05)); s.rotation.y = now * 2 + i; });
    } else if (kind === 'horse') {
      // It trots on the spot: up and down, and a nod.
      this.thing.position.y = Math.abs(Math.sin(now * 5)) * 0.05 - 0.02;
      this.thing.rotation.z = Math.sin(now * 5) * 0.06;
    } else {
      // The umbrella opens and shuts as the jellyfish beside it does.
      const open = 1 - squeeze(now) * 0.72;
      this.canopy.scale.set(0.3 + open * 0.7, 1.25 - open * 0.25, 0.3 + open * 0.7);
    }
  },

  highlightAnchor() { return { radius: this.data.size * 0.5, thickness: 0.02, opacity: 0 }; },

  remove() { this.el.removeObject3D('mesh'); },
});

/* ---------------------------------------------------------- the page -- */

/** A shaft of light: white, fading to nothing at its sides and towards its foot. One picture for all of them. */
let shaft = null;
function shaftPicture() {
  if (shaft) return shaft;
  const W = 64, H = 128;
  const data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const across = Math.sin((x / (W - 1)) * Math.PI) ** 2;
      const down = (y / (H - 1)) ** 1.3;
      const o = (y * W + x) * 4;
      data[o] = data[o + 1] = data[o + 2] = 255;
      data[o + 3] = Math.round(255 * across * down);
    }
  }
  shaft = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  shaft.magFilter = shaft.minFilter = THREE.LinearFilter;
  shaft.needsUpdate = true;
  return shaft;
}

AFRAME.registerComponent('seapage', {
  schema: {
    /** The colour of the water all round, and the paler colour it is overhead. */
    color: { type: 'color', default: '#74cfe4' },
    top: { type: 'color', default: '#c8f3f7' },
    radius: { type: 'number', default: 60 },
    /** How many shafts of light come down, and how strong they are. */
    rays: { type: 'int', default: 5 },
    strength: { type: 'number', default: 0.3 },
  },

  init() {
    const { color, top, radius, rays, strength } = this.data;
    this.group = new THREE.Group();
    this.wall = skyDome({ top, low: color, radius, reach: 1.35 });
    this.group.add(this.wall);
    // Shafts of light from the child's upper left, far behind everything: wide, soft, and slow.
    this.shafts = [];
    const random = seeded(12);
    for (let i = 0; i < rays; i += 1) {
      const wide = 2.2 + random() * 2.4, tall = 15;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(wide, tall),
        new THREE.MeshBasicMaterial({ map: shaftPicture(), transparent: true, opacity: strength, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }),
      );
      mesh.position.set(-9 + i * 4.4 + random() * 1.5, 6.6, -13 - random() * 3);
      mesh.rotation.z = -0.3 - random() * 0.08;
      mesh.renderOrder = -5;
      Object.assign(mesh.userData, { castShadow: false, receiveShadow: false });
      this.group.add(mesh);
      this.shafts.push({ mesh, k: 0.6 + random() * 0.4, late: random() * 9 });
    }
    this.el.setObject3D('seapage', this.group);
  },

  /** "Eyes on me" blacks the sky out; this water has to go dark with it. */
  tick() {
    if (!this.wall) return;
    const shown = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    this.group.visible = shown;
    if (!shown) return;
    const now = lessonSeconds();
    for (const { mesh, k, late } of this.shafts) mesh.material.opacity = this.data.strength * k * (0.75 + 0.25 * Math.sin(now * 0.5 + late));
  },

  remove() {
    for (const { mesh } of this.shafts) { mesh.geometry.dispose(); mesh.material.dispose(); }
    this.el.removeObject3D('seapage');
  },
});

/* --------------------------------------------------------- the mound -- */

/** A coral like a little tree: it forks, and forks again, each twig ending in a round bud. */
function branchCoral(parts, at, tall, color, random) {
  const bud = mix(color, '#ffffff', 0.35);
  const grow = (from, dir, long, thick, depth) => {
    const to = [from[0] + dir[0] * long, from[1] + dir[1] * long, from[2] + dir[2] * long];
    parts.push(pipe(from, to, thick, thick * 0.74, color, 9));
    ell(parts, ...to, thick * 0.78, thick * 0.78, thick * 0.78, color, { w: 9, h: 7 });
    if (depth === 0) { ell(parts, ...to, thick * 1.25, thick * 1.25, thick * 1.25, bud, { w: 10, h: 8 }); return; }
    const n = depth > 1 ? 3 : 2;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TURN + random() * 1.2, out = 0.45 + random() * 0.25;
      const d = [dir[0] * 0.75 + Math.cos(a) * out, dir[1] * 0.75 + 0.45, dir[2] * 0.75 + Math.sin(a) * out * 0.6];
      const l = Math.hypot(...d);
      grow(to, d.map((v) => v / l), long * 0.72, thick * 0.74, depth - 1);
    }
  };
  grow(at, [0, 1, 0], tall * 0.36, tall * 0.075, 3);
}

/** A coral of round pipes standing together, each open at its top. */
function pipeCoral(parts, at, tall, color, random) {
  const lip = mix(color, '#fff2a8', 0.6);
  [[0, 0, 1], [0.16, 0.05, 0.72], [-0.15, 0.07, 0.8], [0.06, -0.14, 0.56], [-0.08, -0.12, 0.44], [0.24, -0.08, 0.4]].forEach(([dx, dz, k]) => {
    const h = tall * k * (0.9 + random() * 0.2), r = tall * 0.11;
    const x = at[0] + dx * tall * 1.5, z = at[2] + dz * tall * 1.5;
    parts.push(pipe([x, at[1] - 0.05, z], [x, at[1] + h, z], r, r * 0.92, color, 12));
    ell(parts, x, at[1] + h, z, r * 1.12, r * 0.4, r * 1.12, lip, { w: 12, h: 6 });
    ell(parts, x, at[1] + h + r * 0.18, z, r * 0.62, r * 0.22, r * 0.62, mix(color, '#000000', 0.35), { w: 10, h: 4, shade: [1, 1] });
  });
}

/** A round coral like a ball of wool, with pale dots. */
function ballCoral(parts, at, r, color, random) {
  const c = [at[0], at[1] + r * 0.55, at[2]];
  ell(parts, ...c, r, r * 0.92, r, color, { w: 20, h: 14, shade: [0.84, 1.1] });
  for (let i = 0; i < 16; i += 1) {
    const a = random() * TURN, up = -0.2 + random() * 1.15;
    const flat = Math.sqrt(Math.max(0, 1 - up * up));
    spotOn(parts, c, [r, r * 0.92, r], [Math.cos(a) * flat, up, Math.sin(a) * flat], r * 0.1, mix(color, '#ffffff', 0.6), 0.012);
  }
}

/** A scallop shell, standing open a little: a fan of ribs. */
function shellParts(parts, at, size, color) {
  const pale = mix(color, '#ffffff', 0.5);
  for (let i = 0; i < 9; i += 1) {
    const a = (-64 + i * 16) * DEG;
    const tip = [at[0] + Math.sin(a) * size, at[1] + Math.cos(a) * size * 0.95, at[2] - 0.03 * size];
    parts.push({ ...pipe([at[0], at[1], at[2]], tip, size * 0.05, size * 0.12, i % 2 ? color : pale, 8), shade: [0.9, 1.06] });
    ell(parts, ...tip, size * 0.12, size * 0.12, size * 0.1, i % 2 ? color : pale, { w: 8, h: 6 });
  }
  ell(parts, at[0], at[1] - size * 0.02, at[2], size * 0.16, size * 0.1, size * 0.1, color, { w: 10, h: 6 });
}

AFRAME.registerComponent('seamound', {
  schema: {
    sand: { type: 'color', default: '#f6e2b3' },
    seed: { type: 'int', default: 5 },
    /** Where its thread of bubbles rises from: across, and back from its middle. */
    bubblesX: { type: 'number', default: 2.1 },
    bubblesZ: { type: 'number', default: 0.5 },
  },

  init() {
    const { sand, seed, bubblesX, bubblesZ } = this.data;
    const random = seeded(seed);
    const root = new THREE.Group();
    const M = { ...MOUND, x: 0, z: 0 };
    const high = (x, z) => sandY(x, z, M);

    // The sand: a round heap, paler on top.
    const RINGS = 22, ROUND = 72;
    const position = [], colour = [], index = [];
    const top = new THREE.Color(mix(sand, '#ffffff', 0.25)), low = new THREE.Color(mix(sand, '#d9a960', 0.45));
    const tint = new THREE.Color();
    for (let i = 0; i <= RINGS; i += 1) {
      const rr = i / RINGS;
      for (let j = 0; j <= ROUND; j += 1) {
        const a = (j / ROUND) * TURN;
        const x = Math.cos(a) * rr * M.wide, z = Math.sin(a) * rr * M.deep;
        position.push(x, high(x, z), z);
        // Soft ripples in the sand, as paler and darker bands that follow its shape.
        const ripple = 0.5 + 0.5 * Math.sin(rr * 26 + Math.sin(a * 3) * 1.2);
        tint.copy(low).lerp(top, clamp01((1 - rr * rr) * 0.85 + ripple * 0.15));
        colour.push(tint.r, tint.g, tint.b);
        if (i < RINGS && j < ROUND) {
          const p = i * (ROUND + 1) + j;
          index.push(p, p + ROUND + 1, p + 1, p + 1, p + ROUND + 1, p + ROUND + 2);
        }
      }
    }
    const heap = new THREE.BufferGeometry();
    heap.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    heap.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
    heap.setIndex(index);
    heap.computeVertexNormals();
    const sandMesh = new THREE.Mesh(heap, flatMaterial());
    // It takes shadows and throws none.
    sandMesh.userData.castShadow = false;
    root.add(sandMesh);

    // What stands on it, all at its two ends: three corals, a shell, a few pale pebbles. Its middle is bare.
    const parts = [];
    const on = (x, z, sink = 0.03) => [x, high(x, z) - sink, z];
    branchCoral(parts, on(-2.5, -0.3), 0.92, '#ff6f9c', random);
    pipeCoral(parts, on(2.3, -0.5), 0.6, '#ff9a3c', random);
    ballCoral(parts, on(-2.18, 0.4, 0.02), 0.2, '#a97ff0', random);
    shellParts(parts, on(1.72, 0.55, -0.02), 0.2, '#ff9fb5');
    for (const [x, z, r] of [[-2.35, 0.7, 0.05], [-1.55, 0.85, 0.035], [2.15, 0.75, 0.045], [1.35, 0.9, 0.03], [2.6, 0.3, 0.04]]) {
      ell(parts, x, high(x, z) + r * 0.3, z, r * 1.3, r * 0.7, r, mix('#ffffff', '#bcd9e6', random()), { w: 8, h: 6 });
    }
    root.add(new THREE.Mesh(mergeParts(parts), flatMaterial()));

    // Sea-weed: ribbons that sway, each of seven leaves that overlap.
    this.weeds = [];
    const weed = (x, z, tall, color) => {
      const joints = [];
      const COUNT = 7;
      let parent = root, at = on(x, z, 0.02);
      for (let k = 0; k < COUNT; k += 1) {
        const joint = new THREE.Group();
        joint.position.set(...at);
        const long = tall / COUNT, wide = 0.07 * (1 - k * 0.09);
        const blade = [];
        ell(blade, 0, long * 0.5, 0, wide, long * 0.8, 0.018, k % 2 ? color : mix(color, '#ffffff', 0.07), { w: 10, h: 8, shade: [0.9, 1.08] });
        joint.add(new THREE.Mesh(mergeParts(blade), flatMaterial()));
        parent.add(joint);
        joints.push(joint);
        parent = joint;
        at = [0, long, 0];
      }
      this.weeds.push({ joints, late: random() * 6, lean: (random() - 0.5) * 0.08 });
    };
    weed(-3.0, 0.05, 1.2, '#2fb872'); weed(-2.82, 0.3, 0.8, '#4fcf86'); weed(-3.12, -0.3, 0.75, '#1fa262');
    weed(2.78, 0.05, 1.0, '#4fcf86'); weed(2.95, -0.25, 0.72, '#2fb872'); weed(2.62, 0.35, 0.55, '#1fa262');

    // A thread of bubbles from the sand.
    this.bubbles = [];
    this.spring = new THREE.Vector3(bubblesX, high(bubblesX, bubblesZ), bubblesZ);
    for (let i = 0; i < 7; i += 1) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), airStuff());
      Object.assign(mesh.userData, { castShadow: false, receiveShadow: false });
      root.add(mesh);
      this.bubbles.push({ mesh, late: i / 7, size: 0.022 + (i % 3) * 0.011 });
    }

    this.el.setObject3D('mesh', root);
  },

  tick() {
    const now = lessonSeconds();
    for (const { joints, late, lean } of this.weeds) {
      const sway = Math.sin(now * 0.9 + late) * 0.05 + lean;
      // Each leaf leans on from the one under it, and the bend runs up the ribbon like a slow wave.
      joints.forEach((joint, k) => { joint.rotation.z = (k ? sway : sway * 0.5) + Math.sin(now * 1.2 + late - k * 0.9) * 0.09; });
    }
    for (const { mesh, late, size } of this.bubbles) {
      const u = (((now * 0.22 + late) % 1) + 1) % 1;
      mesh.position.set(this.spring.x + Math.sin(u * 14 + late * 20) * 0.04, this.spring.y + u * 2.6, this.spring.z);
      mesh.scale.setScalar(size * Math.min(1, u * 6) * (u > 0.9 ? (1 - u) * 10 : 1));
    }
  },

  remove() { this.el.removeObject3D('mesh'); },
});
