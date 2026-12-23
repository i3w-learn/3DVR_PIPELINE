/**
 * The insects of the "insects and small creatures" lesson
 * (tools/build/insects.js), and the few things each one needs to do what the
 * voice says about it, all made to order in the soft colours of a picture
 * book.
 *
 *   toybug       one of ten insects: ant, bee, butterfly, ladybird, dragonfly,
 *                grasshopper, housefly, mosquito, cockroach, beetle. Round,
 *                with big kind eyes that blink; legs that step as it walks,
 *                wings that beat, a grasshopper's legs that kick, a beetle's
 *                horn that lights up
 *   softdaisy    a daisy as tall as a tree: smooth white petals, a warm middle
 *   bugmound     the slice of garden they live on: a thin edge of earth, turf
 *                on top, a little pond with lily pads at one end
 *   bendblade    a blade of grass that bends when something lands on it
 *   honeycomb    a golden comb on a twig, honey dripping into a pot
 *   rubbishheap  a little heap of rubbish: peel, paper, an apple core
 *   sweetplate   a plate of laddoos on a stool
 *   meshdome     a mesh cover that keeps flies off food; bigger and white, a
 *                mosquito net
 *   forearm      a child's bare forearm lying on the grass, and the pink bump
 *                a mosquito leaves on it
 *   bugbit       what an ant carries: a crumb, a sugar cube, a bit of leaf;
 *                a biscuit
 *   floortile    a patch of kitchen floor
 *   bigleaf      a broad leaf lying on the ground
 *
 * The library's insects are ten downloads by ten hands: a black ant with no
 * face, a fly that reads as a wasp, a grasshopper with stiff legs, a
 * cockroach and a beetle of the same glossy brown. Beside a simple flower
 * they looked harsh, most of them could not move, and none could do the one
 * thing its sentence says. These are one family, and each can.
 *
 * Every insect faces +z and stands on the entity's own place; `size` is how
 * long it is in metres (for the butterfly, how wide across its open wings).
 * Where it goes is the lesson's business (behaviours/perform.js); what its
 * own body does is told here, in seconds of its step, so every headset sees
 * the same and the teacher's Pause stops it (lesson-seconds.js).
 */

import { BLADE_PARTS, keyed, keyedAt, partLean } from './bug-plan.js';
import { lessonSeconds, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const HALF = Math.PI / 2;
const TURN = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
const mix = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

const sphere = (w = 14, h = 10) => new THREE.SphereGeometry(1, w, h);
const halfSphere = (w = 18, h = 8) => new THREE.SphereGeometry(1, w, h, 0, TURN, 0, HALF);

/** A ball pulled into any egg shape: where its middle is, and half of how wide, tall and long it is. */
function ell(parts, x, y, z, sx, sy, sz, color, o = {}) {
  parts.push({
    geometry: o.dome ? halfSphere(o.w, o.h) : sphere(o.w, o.h),
    matrix: place(x, y, z, { sx, sy, sz, rx: o.rx ?? 0, ry: o.ry ?? 0, rz: o.rz ?? 0 }),
    color, shade: o.shade ?? [0.8, 1.06], lumpy: o.lumpy,
  });
}

/** A thin limb through the given points, with a small ball at each joint and at its end. */
function stick(parts, points, r, color, joints = true) {
  for (let i = 0; i + 1 < points.length; i += 1) parts.push(rod(points[i], points[i + 1], r, color, 6));
  if (joints) for (let i = 1; i < points.length; i += 1) ell(parts, ...points[i], r * 1.25, r * 1.25, r * 1.25, color, { w: 8, h: 6 });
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
  return { geometry: new THREE.CylinderGeometry(rTo, rFrom, length, sides), matrix, color, shade: [0.86, 1.04] };
}

/** A flat round spot lying on a surface: where, which way the surface faces, how wide and how thick. */
function stud(parts, at, normal, r, thick, color) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...normal).normalize());
  parts.push({ geometry: sphere(10, 6), matrix: new THREE.Matrix4().compose(new THREE.Vector3(...at), q, new THREE.Vector3(r, thick, r)), color });
}

/** A spot on an egg shape (`D` is half its width, height and length; `c` its middle) in the direction `n`. */
function spotOn(parts, c, D, n, r, color, thick = 0.012) {
  const v = new THREE.Vector3(...n).normalize();
  stud(parts, [c[0] + v.x * D[0], c[1] + v.y * D[1], c[2] + v.z * D[2]], [v.x / D[0], v.y / D[1], v.z / D[2]], r, thick, color);
}

/**
 * An eye: white, with a big dark middle and a spark of light in it. Drawn
 * about y = 0: the eyes are one piece that is squashed flat for a moment to
 * blink, and is then set at the height of the eyes.
 */
function eye(parts, x, z, r, o = {}) {
  const d = new THREE.Vector3(o.look?.[0] ?? Math.sign(x) * 0.5, o.look?.[1] ?? 0.05, o.look?.[2] ?? 0.86).normalize();
  ell(parts, x, 0, z, r, r, r, '#ffffff', { shade: [0.94, 1] });
  ell(parts, x + d.x * r * 0.6, d.y * r * 0.6, z + d.z * r * 0.6, r * 0.56, r * 0.56, r * 0.56, '#1d1713', { w: 10, h: 8, shade: [1, 1] });
  ell(parts, x + d.x * r * 1.0 + r * 0.2, d.y * r + r * 0.3, z + d.z * r * 1.02, r * 0.2, r * 0.2, r * 0.2, '#ffffff', { w: 6, h: 4, shade: [1, 1] });
}

/** A smile on the front of a face: `y` is its lowest point, `z` the front of the face. */
function smile(parts, y, z, R, color = '#3a2418', tube = 0.008, arc = 1.7) {
  parts.push({ geometry: new THREE.TorusGeometry(R, tube, 5, 12, arc), matrix: place(0, y + R, z, { rz: -HALF - arc / 2 }), color });
}

/**
 * Six legs (or four), in the two threes an insect walks on: the front and
 * back of one side with the middle of the other. Each leg is
 * [hip z, hip x, hip y, knee x, knee y, knee z, foot x, foot z].
 */
function walkingLegs(A, B, legs, r, color) {
  legs.forEach(([hz, hx, hy, kx, ky, kz, fx, fz], i) => {
    for (const side of [-1, 1]) {
      const into = (i % 2 === 0) === (side < 0) ? A : B;
      stick(into, [[side * hx, hy, hz], [side * kx, ky, kz], [side * fx, 0.012, fz]], r, color);
    }
  });
}

/**
 * A band of colour round an egg shape (`c` its middle, `R` half its width,
 * height and length): `dz` along it from its middle, and `wide` across. A
 * bee's stripes.
 */
function bandOn(parts, c, R, dz, wide, color) {
  const k = (z) => Math.sqrt(Math.max(0.02, 1 - (z / R[2]) ** 2)) * 1.025;
  parts.push({
    geometry: new THREE.CylinderGeometry(k(dz + wide / 2), k(dz - wide / 2), 1, 22, 1, true).rotateX(HALF),
    matrix: place(c[0], c[1], c[2] + dz, { sx: R[0], sy: R[1], sz: wide }),
    color, shade: [0.82, 1.06],
  });
}

/**
 * A see-through wing, lying flat from its hinge towards +x: how long, how
 * wide, and a dark mark near its tip if it has one. It has a fine dark edge
 * and veins: glass with no edge is not seen against a pale sky.
 */
function clearWing(length, chord, { back = 0, tint = '#f6fbff', spot = null } = {}) {
  const parts = [];
  const edge = '#5f87ad';
  const at = (a) => [length / 2 + (Math.cos(a) * length) / 2, 0.003, -back + (Math.sin(a) * chord) / 2];
  ell(parts, length / 2, 0, -back, length / 2, 0.004, chord / 2, tint, { w: 16, h: 4, shade: [1, 1] });
  for (let i = 0; i < 18; i += 1) parts.push(rod(at((i / 18) * TURN), at(((i + 1) / 18) * TURN), 0.0065, edge, 4));
  parts.push(rod([0.01, 0.003, -back], [length * 0.96, 0.003, -back], 0.005, edge, 4));
  for (const k of [0.35, 0.62]) {
    parts.push(rod([length * k * 0.7, 0.003, -back], [length * (k + 0.22), 0.003, -back + chord * 0.36], 0.004, edge, 4));
    parts.push(rod([length * k * 0.7, 0.003, -back], [length * (k + 0.22), 0.003, -back - chord * 0.36], 0.004, edge, 4));
  }
  if (spot) ell(parts, length * 0.86, 0.001, chord * 0.22 - back, length * 0.05, 0.008, chord * 0.16, spot, { w: 8, h: 4, shade: [1, 1] });
  return parts;
}

/** A flat coloured plate of a butterfly's wing. */
const plate = (parts, cx, cz, rx, rz, ry, color, thick) => ell(parts, cx, 0, cz, rx, thick, rz, color, { ry, w: 18, h: 4, shade: [1, 1] });

/* ------------------------------------------------------------ the ten -- */

function ant() {
  const body = [], eyes = [], A = [], B = [];
  const brown = '#c96d2c', dark = '#a5531d', leg = '#7d3c17';
  ell(body, 0, 0.26, -0.27, 0.175, 0.165, 0.235, dark, { w: 18, h: 12, shade: [0.8, 1.1] });
  ell(body, 0, 0.3, -0.27, 0.15, 0.13, 0.16, brown, { w: 14, h: 8 });
  ell(body, 0, 0.24, -0.03, 0.05, 0.05, 0.06, brown);
  ell(body, 0, 0.26, 0.09, 0.105, 0.105, 0.15, brown, { w: 16, h: 12 });
  ell(body, 0, 0.32, 0.34, 0.16, 0.15, 0.15, brown, { w: 18, h: 14, shade: [0.86, 1.1] });
  for (const s of [-1, 1]) {
    ell(body, s * 0.05, 0.24, 0.48, 0.022, 0.022, 0.05, leg, { ry: -s * 0.4, w: 8, h: 6 });
    stick(body, [[s * 0.07, 0.44, 0.4], [s * 0.13, 0.58, 0.5], [s * 0.17, 0.54, 0.67]], 0.012, leg);
    eye(eyes, s * 0.1, 0.425, 0.07);
  }
  smile(body, 0.25, 0.492, 0.05);
  walkingLegs(A, B, [
    [0.16, 0.07, 0.23, 0.2, 0.28, 0.27, 0.26, 0.38],
    [0.08, 0.08, 0.23, 0.23, 0.3, 0.05, 0.3, 0.02],
    [0.0, 0.07, 0.23, 0.21, 0.31, -0.17, 0.28, -0.33],
  ], 0.018, leg);
  return { body, eyes, eyeY: 0.36, legsA: A, legsB: B, swing: 0.2, tall: 0.6, carryAt: [0, 0.46, 0.3] };
}

function bee() {
  const body = [], eyes = [], dust = [];
  const yellow = '#ffc21f', brown = '#5a3214', fuzz = '#f7a81a', leg = '#4a2a12';
  const R = [0.19, 0.19, 0.29], c = [0, 0.33, -0.2];
  ell(body, ...c, ...R, yellow, { w: 20, h: 14, shade: [0.84, 1.08] });
  for (const dz of [-0.175, -0.04, 0.095]) bandOn(body, c, R, dz, 0.07, brown);
  ell(body, 0, c[1] - 0.01, c[2] - 0.3, 0.03, 0.03, 0.05, brown, { w: 8, h: 6 });
  ell(body, 0, 0.35, 0.12, 0.165, 0.165, 0.16, fuzz, { w: 18, h: 14, lumpy: 0.07 });
  ell(body, 0, 0.34, 0.33, 0.135, 0.13, 0.115, brown, { w: 18, h: 14, shade: [0.9, 1.2] });
  for (const s of [-1, 1]) {
    stick(body, [[s * 0.05, 0.44, 0.38], [s * 0.1, 0.56, 0.46]], 0.012, leg, false);
    ell(body, s * 0.1, 0.57, 0.47, 0.022, 0.022, 0.022, leg, { w: 8, h: 6 });
    eye(eyes, s * 0.085, 0.405, 0.068);
    [[0.2, 0.1], [0.1, -0.02], [-0.02, -0.14]].forEach(([hz, fz]) => stick(body, [[s * 0.1, 0.24, hz], [s * 0.15, 0.13, fz + 0.02], [s * 0.13, 0.04, fz]], 0.014, leg));
    // Yellow flower dust on its back and middle legs: what it carries home to make honey of.
    for (const [x, y, z, r] of [[0.145, 0.085, -0.13, 0.06], [0.155, 0.09, -0.01, 0.048]]) ell(dust, s * x, y, z, r, r, r, '#ffe01f', { w: 8, h: 6, lumpy: 0.2, shade: [0.95, 1.1] });
  }
  smile(body, 0.275, 0.448, 0.045, '#f6d9a8');
  const fore = clearWing(0.46, 0.19, { back: 0.02 });
  return {
    body, eyes, eyeY: 0.36, dust, tall: 0.6,
    wings: [
      { hinge: [0.07, 0.48, 0.12], parts: fore, clear: true },
      { hinge: [0.07, 0.47, 0.06], parts: clearWing(0.32, 0.14, { back: 0.02 }), clear: true, turn: 24 },
    ],
    wing: { restSweep: 62, flySweep: 22, restFlap: 8, mid: 42, amp: 28 },
  };
}

function butterfly() {
  const body = [], eyes = [];
  const dark = '#4a3226', rim = '#3a2a22';
  ell(body, 0, 0.06, -0.12, 0.028, 0.028, 0.15, dark);
  ell(body, 0, 0.065, 0.045, 0.04, 0.04, 0.07, dark);
  ell(body, 0, 0.07, 0.14, 0.044, 0.044, 0.044, dark, { shade: [0.9, 1.25] });
  for (const s of [-1, 1]) {
    stick(body, [[s * 0.015, 0.1, 0.16], [s * 0.07, 0.17, 0.3]], 0.006, dark, false);
    ell(body, s * 0.075, 0.175, 0.31, 0.014, 0.014, 0.014, dark, { w: 6, h: 4 });
    eye(eyes, s * 0.03, 0.165, 0.024);
  }
  // One side's wings, flat: a big front one in oranges and a round back one in pinks, each with a blue eye-spot.
  const w = [];
  plate(w, 0.25, 0.1, 0.265, 0.185, -0.32, rim, 0.004);
  plate(w, 0.245, 0.1, 0.228, 0.152, -0.32, '#ff8a1c', 0.0065);
  plate(w, 0.19, 0.085, 0.14, 0.1, -0.32, '#ffc530', 0.0085);
  plate(w, 0.385, 0.165, 0.045, 0.045, 0, '#2f9bff', 0.0105);
  plate(w, 0.385, 0.165, 0.018, 0.018, 0, '#ffffff', 0.012);
  plate(w, 0.3, 0.215, 0.022, 0.022, 0, '#ffffff', 0.0105);
  plate(w, 0.19, -0.14, 0.205, 0.17, 0.45, rim, 0.004);
  plate(w, 0.185, -0.14, 0.172, 0.138, 0.45, '#ff5c9d', 0.0065);
  plate(w, 0.15, -0.115, 0.1, 0.08, 0.45, '#ffa9cb', 0.0085);
  plate(w, 0.27, -0.2, 0.04, 0.04, 0, '#7a5cff', 0.0105);
  plate(w, 0.27, -0.2, 0.016, 0.016, 0, '#fff27a', 0.012);
  return {
    body, eyes, eyeY: 0.085, tall: 0.5,
    wings: [{ hinge: [0.02, 0.075, 0.03], parts: w, clear: false }],
    wing: { restSweep: 0, flySweep: 0, restFlap: 24, mid: 27, amp: 35 },
  };
}

function ladybird() {
  const body = [], eyes = [], A = [], B = [];
  const red = '#e52a1f', black = '#262020';
  const D = [0.36, 0.34, 0.4], c = [0, 0.1, -0.08];
  ell(body, ...c, ...D, red, { dome: true, w: 26, h: 12, shade: [0.84, 1.1] });
  ell(body, ...c, D[0] * 0.98, 0.05, D[2] * 0.98, black, { w: 20, h: 6 });
  ell(body, ...c, 0.012, D[1] * 1.012, D[2] * 1.012, black, { dome: true, w: 8, h: 12 });
  for (const s of [-1, 1]) {
    for (const [nx, ny, nz, r] of [[0.62, 0.62, 0.45, 0.07], [0.78, 0.5, -0.25, 0.085], [0.45, 0.68, -0.78, 0.06], [0.34, 0.92, 0.02, 0.055]]) spotOn(body, c, D, [s * nx, ny, nz], r, black);
    ell(body, s * 0.15, 0.27, 0.375, 0.06, 0.05, 0.035, '#ffffff', { w: 10, h: 8 });
    eye(eyes, s * 0.07, 0.492, 0.046);
    stick(body, [[s * 0.05, 0.22, 0.48], [s * 0.12, 0.31, 0.58]], 0.01, black);
  }
  spotOn(body, c, D, [0, 0.72, 0.7], 0.06, black);
  ell(body, 0, 0.19, 0.3, 0.25, 0.17, 0.13, black, { w: 18, h: 12, shade: [0.9, 1.3] });
  ell(body, 0, 0.15, 0.42, 0.12, 0.1, 0.09, black, { w: 16, h: 12, shade: [0.9, 1.3] });
  smile(body, 0.09, 0.513, 0.035, '#ffffff');
  walkingLegs(A, B, [
    [0.22, 0.2, 0.1, 0.34, 0.16, 0.3, 0.42, 0.36],
    [0.0, 0.22, 0.1, 0.4, 0.16, 0.0, 0.47, 0.0],
    [-0.22, 0.2, 0.1, 0.36, 0.16, -0.3, 0.43, -0.38],
  ], 0.018, black);
  // Its wings are folded away under its red back, and come out only to fly.
  return {
    body, eyes, eyeY: 0.19, legsA: A, legsB: B, swing: 0.17, tall: 0.46,
    wings: [{ hinge: [0.12, 0.4, -0.04], parts: clearWing(0.6, 0.24, { back: 0.05 }), clear: true, shy: true }],
    wing: { restSweep: 70, flySweep: 18, restFlap: 4, mid: 20, amp: 28 },
  };
}

function dragonfly() {
  const body = [], eyes = [];
  const teal = '#25b7c9', blue = '#2d83dc', dark = '#1c4e7a';
  ell(body, 0, 0.2, 0.44, 0.085, 0.08, 0.07, teal, { w: 16, h: 12 });
  ell(body, 0, 0.21, 0.29, 0.085, 0.1, 0.13, teal, { w: 16, h: 12 });
  ell(body, 0, 0.275, 0.27, 0.05, 0.03, 0.09, dark, { w: 10, h: 6 });
  [[0.14, blue], [0.03, teal], [-0.08, blue], [-0.19, teal], [-0.3, blue], [-0.4, teal]].forEach(([z, colour], i) => {
    const r = 0.037 - i * 0.002;
    ell(body, 0, 0.2, z, r, r, 0.062, colour, { w: 10, h: 8 });
  });
  ell(body, 0, 0.2, -0.47, 0.02, 0.02, 0.04, dark, { w: 8, h: 6 });
  for (const s of [-1, 1]) {
    eye(eyes, s * 0.06, 0.47, 0.064);
    for (const hz of [0.36, 0.3, 0.24]) stick(body, [[s * 0.05, 0.14, hz], [s * 0.1, 0.07, hz + 0.05], [s * 0.07, 0.01, hz + 0.1]], 0.008, dark, false);
  }
  smile(body, 0.135, 0.512, 0.035, dark);
  return {
    body, eyes, eyeY: 0.225, tall: 0.36,
    wings: [
      { hinge: [0.06, 0.29, 0.33], parts: clearWing(0.5, 0.1, { spot: dark }), clear: true, turn: -9 },
      { hinge: [0.06, 0.285, 0.23], parts: clearWing(0.46, 0.115, { spot: dark }), clear: true, turn: 11 },
    ],
    wing: { restSweep: 0, flySweep: 0, restFlap: 2, mid: 4, amp: 11 },
  };
}

function grasshopper() {
  const body = [], eyes = [], A = [], B = [];
  const green = '#86d42a', pale = '#eaf7a2', dark = '#3f9422', leg = '#5fb022';
  ell(body, 0, 0.275, -0.2, 0.108, 0.105, 0.3, green, { w: 16, h: 12 });
  ell(body, 0, 0.215, -0.18, 0.088, 0.06, 0.28, pale, { w: 14, h: 10 });
  ell(body, 0, 0.365, -0.2, 0.072, 0.035, 0.3, dark, { w: 12, h: 8 });
  ell(body, 0, 0.305, 0.13, 0.122, 0.13, 0.14, green, { w: 16, h: 12 });
  ell(body, 0, 0.325, 0.32, 0.108, 0.145, 0.112, green, { w: 16, h: 14, shade: [0.84, 1.1] });
  ell(body, 0, 0.235, 0.35, 0.078, 0.062, 0.076, pale, { w: 12, h: 8 });
  for (const s of [-1, 1]) {
    stick(body, [[s * 0.035, 0.43, 0.35], [s * 0.1, 0.58, 0.22], [s * 0.16, 0.6, -0.08]], 0.008, dark, false);
    eye(eyes, s * 0.088, 0.392, 0.066);
  }
  smile(body, 0.215, 0.426, 0.04, dark);
  walkingLegs(A, B, [
    [0.2, 0.07, 0.24, 0.2, 0.3, 0.32, 0.24, 0.42],
    [0.08, 0.07, 0.24, 0.22, 0.32, 0.1, 0.27, 0.08],
  ], 0.014, leg);
  // The two big back legs it jumps with: a fat thigh from the hip, and a thin shin from the knee, each drawn towards -z.
  const Lf = 0.36, Lt = 0.56;
  const femur = [], tibia = [];
  ell(femur, 0, 0, -Lf * 0.46, 0.04, 0.06, Lf * 0.52, green, { w: 12, h: 10 });
  ell(femur, 0, 0.012, -Lf * 0.4, 0.043, 0.025, Lf * 0.36, dark, { w: 10, h: 6 });
  ell(femur, 0, 0, -Lf, 0.03, 0.03, 0.03, leg, { w: 8, h: 6 });
  tibia.push(rod([0, 0, 0], [0, 0, -Lt], 0.014, leg, 6));
  ell(tibia, 0, 0.012, -Lt - 0.02, 0.02, 0.016, 0.05, dark, { w: 8, h: 6 });
  return {
    body, eyes, eyeY: 0.37, legsA: A, legsB: B, swing: 0.16, tall: 0.62,
    hind: { hip: [0.12, 0.27, -0.02], Lf, femur, tibia, fold: [55, -155], out: [-28, -14] },
  };
}

function housefly() {
  const body = [], eyes = [], A = [], B = [];
  const grey = '#8f98a1', dark = '#4f5761', belly = '#c9c2ab', leg = '#3d4248';
  const R = [0.17, 0.15, 0.22], c = [0, 0.3, -0.2];
  ell(body, ...c, ...R, belly, { w: 18, h: 12 });
  for (const dz of [-0.12, 0.0]) bandOn(body, c, R, dz, 0.05, dark);
  ell(body, 0, 0.32, 0.08, 0.18, 0.17, 0.18, grey, { w: 18, h: 14 });
  for (const s of [-1, 1]) {
    ell(body, s * 0.065, 0.468, 0.08, 0.022, 0.022, 0.13, dark, { w: 8, h: 6 });
    // Big red eyes, each with a spark of light: what says "fly" before anything else does.
    ell(eyes, s * 0.1, 0, 0.345, 0.098, 0.108, 0.088, '#e0281f', { w: 16, h: 12, shade: [0.82, 1.08] });
    ell(eyes, s * 0.125, 0.045, 0.42, 0.024, 0.024, 0.018, '#ffffff', { w: 6, h: 4, shade: [1, 1] });
    stick(body, [[s * 0.03, 0.36, 0.4], [s * 0.04, 0.33, 0.45]], 0.01, leg, false);
  }
  ell(body, 0, 0.31, 0.3, 0.15, 0.14, 0.11, grey, { w: 18, h: 14 });
  smile(body, 0.225, 0.412, 0.04, leg);
  walkingLegs(A, B, [
    [0.18, 0.08, 0.2, 0.19, 0.22, 0.27, 0.23, 0.35],
    [0.08, 0.09, 0.2, 0.22, 0.23, 0.07, 0.27, 0.05],
    [-0.02, 0.08, 0.2, 0.2, 0.23, -0.13, 0.25, -0.25],
  ], 0.015, leg);
  return {
    body, eyes, eyeY: 0.33, legsA: A, legsB: B, swing: 0.14, tall: 0.5,
    wings: [{ hinge: [0.09, 0.46, 0.12], parts: clearWing(0.52, 0.21, { back: 0.03 }), clear: true }],
    wing: { restSweep: 58, flySweep: 22, restFlap: 6, mid: 42, amp: 28 },
  };
}

function mosquito() {
  const body = [], eyes = [], A = [], B = [];
  const col = '#7c6a8f', pale = '#efe7d6', dark = '#473a55';
  const R = [0.058, 0.058, 0.27], c = [0, 0.39, -0.2];
  ell(body, 0, 0.44, 0.12, 0.085, 0.095, 0.12, col, { w: 14, h: 10 });
  ell(body, ...c, ...R, col, { w: 12, h: 8 });
  for (const dz of [-0.17, -0.07, 0.03, 0.13]) bandOn(body, c, R, dz, 0.04, pale);
  ell(body, 0, 0.43, 0.275, 0.072, 0.072, 0.062, dark, { w: 12, h: 10, shade: [0.9, 1.3] });
  // Its long thin beak, down and forward: what it bites with.
  body.push(pipe([0, 0.41, 0.32], [0, 0.27, 0.6], 0.013, 0.006, dark, 6));
  for (const s of [-1, 1]) {
    stick(body, [[s * 0.02, 0.48, 0.31], [s * 0.09, 0.57, 0.42]], 0.007, dark, false);
    ell(body, s * 0.095, 0.575, 0.43, 0.022, 0.014, 0.032, dark, { w: 6, h: 4 });
    eye(eyes, s * 0.05, 0.31, 0.046);
  }
  walkingLegs(A, B, [
    [0.17, 0.05, 0.38, 0.2, 0.5, 0.3, 0.28, 0.44],
    [0.12, 0.05, 0.38, 0.25, 0.52, 0.1, 0.34, 0.08],
    [0.07, 0.05, 0.38, 0.21, 0.55, -0.18, 0.31, -0.4],
  ], 0.011, dark);
  return {
    body, eyes, eyeY: 0.455, legsA: A, legsB: B, swing: 0.1, tall: 0.62,
    wings: [{ hinge: [0.04, 0.52, 0.14], parts: clearWing(0.46, 0.1), clear: true }],
    wing: { restSweep: 66, flySweep: 24, restFlap: 6, mid: 40, amp: 26 },
  };
}

function cockroach() {
  const body = [], eyes = [], A = [], B = [];
  const amber = '#b9601c', light = '#de8c34', dark = '#7a3a10', leg = '#6b3410';
  // Low, wide and oval: its two shining wing covers lapped over its back, and a pale shield over its head.
  ell(body, 0, 0.17, -0.1, 0.22, 0.11, 0.41, dark, { w: 20, h: 10 });
  for (const s of [-1, 1]) {
    ell(body, s * 0.085, 0.215, -0.14, 0.135, 0.08, 0.35, amber, { w: 14, h: 8, ry: s * 0.06, shade: [0.84, 1.12] });
    stick(body, [[s * 0.04, 0.2, 0.45], [s * 0.2, 0.36, 0.7], [s * 0.38, 0.32, 0.98]], 0.008, leg, false);
    ell(body, s * 0.07, 0.13, -0.52, 0.014, 0.014, 0.06, leg, { w: 6, h: 4, ry: s * 0.3 });
    eye(eyes, s * 0.062, 0.47, 0.044);
  }
  ell(body, 0, 0.205, 0.25, 0.2, 0.1, 0.155, light, { w: 18, h: 10 });
  ell(body, 0, 0.24, 0.24, 0.1, 0.06, 0.08, amber, { w: 12, h: 8 });
  ell(body, 0, 0.15, 0.41, 0.1, 0.09, 0.08, dark, { w: 14, h: 10, shade: [0.9, 1.2] });
  smile(body, 0.09, 0.492, 0.03, '#ffffff', 0.007);
  walkingLegs(A, B, [
    [0.24, 0.12, 0.13, 0.26, 0.19, 0.33, 0.33, 0.42],
    [0.06, 0.14, 0.13, 0.3, 0.19, 0.02, 0.39, -0.05],
    [-0.1, 0.13, 0.13, 0.28, 0.2, -0.28, 0.35, -0.44],
  ], 0.019, leg);
  return { body, eyes, eyeY: 0.17, legsA: A, legsB: B, swing: 0.22, tall: 0.4 };
}

function beetle() {
  const body = [], eyes = [], A = [], B = [], horn = [];
  const shell = '#4b4490', light = '#6a63b8', dark = '#2a2650', leg = '#262240', hornColour = '#8d84dc';
  const D = [0.27, 0.3, 0.36], c = [0, 0.12, -0.12];
  ell(body, ...c, ...D, shell, { dome: true, w: 22, h: 12, shade: [0.8, 1.12] });
  ell(body, ...c, D[0] * 0.98, 0.07, D[2] * 0.98, dark, { w: 18, h: 6 });
  ell(body, ...c, 0.01, D[1] * 1.012, D[2] * 1.012, dark, { dome: true, w: 8, h: 12 });
  for (const s of [-1, 1]) {
    spotOn(body, c, D, [s * 0.5, 0.78, 0.3], 0.06, light, 0.008);
    spotOn(body, c, D, [s * 0.62, 0.7, -0.2], 0.035, light, 0.008);
    eye(eyes, s * 0.075, 0.48, 0.05);
    stick(body, [[s * 0.07, 0.14, 0.48], [s * 0.15, 0.13, 0.56]], 0.01, leg, false);
    ell(body, s * 0.16, 0.13, 0.57, 0.026, 0.018, 0.018, leg, { w: 6, h: 4 });
  }
  ell(body, 0, 0.17, 0.25, 0.22, 0.2, 0.15, light, { w: 18, h: 12 });
  ell(body, 0, 0.14, 0.42, 0.11, 0.1, 0.09, shell, { w: 16, h: 12 });
  smile(body, 0.08, 0.513, 0.035, '#ffffff');
  walkingLegs(A, B, [
    [0.26, 0.14, 0.12, 0.28, 0.18, 0.35, 0.36, 0.42],
    [0.02, 0.16, 0.12, 0.33, 0.18, -0.02, 0.42, -0.06],
    [-0.2, 0.15, 0.12, 0.31, 0.18, -0.35, 0.38, -0.46],
  ], 0.024, leg);
  // The horn, from its foot on the head: stout, up and forward, with a little fork at its tip.
  const H = [[0, 0, 0], [0, 0.1, 0.1], [0, 0.2, 0.17], [0, 0.28, 0.2]];
  const thick = [0.082, 0.064, 0.047, 0.034];
  for (let i = 0; i + 1 < H.length; i += 1) horn.push(pipe(H[i], H[i + 1], thick[i], thick[i + 1], hornColour, 12));
  for (let i = 0; i < H.length; i += 1) ell(horn, ...H[i], thick[i], thick[i], thick[i], hornColour, { w: 12, h: 8 });
  for (const s of [-1, 1]) {
    horn.push(pipe(H[3], [s * 0.07, 0.36, 0.17], 0.03, 0.018, hornColour, 8));
    ell(horn, s * 0.07, 0.36, 0.17, 0.02, 0.02, 0.02, hornColour, { w: 8, h: 6 });
  }
  return { body, eyes, eyeY: 0.175, legsA: A, legsB: B, swing: 0.15, tall: 0.62, horn: { at: [0, 0.19, 0.47], parts: horn } };
}

const KINDS = { ant, bee, butterfly, ladybird, dragonfly, grasshopper, housefly, mosquito, cockroach, beetle };

/**
 * Each kind's shapes are made once and worn by every one of that kind: the
 * lesson has an ant for each part an ant plays.
 */
const made = new Map();
function shapesOf(kind) {
  if (made.has(kind)) return made.get(kind);
  const make = KINDS[kind];
  if (!make) throw new Error(`toybug: no insect called ${kind}`);
  const raw = make();
  const merged = (parts) => (parts?.length ? mergeParts(parts) : null);
  const out = {
    ...raw,
    body: merged(raw.body), eyes: merged(raw.eyes), legsA: merged(raw.legsA), legsB: merged(raw.legsB), dust: merged(raw.dust),
    wings: (raw.wings ?? []).map((wing) => ({ ...wing, geometry: mergeParts(wing.parts) })),
    horn: raw.horn ? { ...raw.horn, geometry: mergeParts(raw.horn.parts) } : null,
    hind: raw.hind ? { ...raw.hind, femur: mergeParts(raw.hind.femur), tibia: mergeParts(raw.hind.tibia) } : null,
  };
  made.set(kind, out);
  return out;
}

/** What eyes are made of: wet, so they take a little shine. What clear wings are made of. One of each for all. */
let wet = null, glassy = null, spark = null;
const eyeStuff = () => (wet ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0 }));
const wingStuff = () => (glassy ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0, transparent: true, opacity: 0.74, side: THREE.DoubleSide, depthWrite: false }));
const sparkStuff = () => (spark ??= new THREE.MeshBasicMaterial({ color: '#ffd84a' }));

AFRAME.registerComponent('toybug', {
  schema: {
    kind: { type: 'string', default: 'ant' },
    /** How long it is, in metres; a butterfly, how wide across its open wings. */
    size: { type: 'number', default: 1 },
    /**
     * Its wings: "0:9 3.8:0 5:9" beats them nine times a second from the
     * start, folds them at 3.8 seconds and beats them again from 5. A
     * butterfly opens and shuts its wings once for each beat.
     */
    beats: { type: 'string', default: '' },
    /** How many of its own lengths it covers with one turn of its legs as it walks; 0 keeps them still. */
    stride: { type: 'number', default: 0.5 },
    /** A grasshopper's jumps: "2.7:1.1" kicks its back legs out at 2.7 seconds and folds them again 1.1 seconds later. */
    kicks: { type: 'string', default: '' },
    /** A beetle's horn: "3.6:5.6" lights it and grows it from 3.6 seconds to 5.6, the rest of the beetle dimmed. */
    shine: { type: 'string', default: '' },
    /** A bee's flower dust: the second it has it on its legs. */
    dust: { type: 'number', default: -1 },
    /** What it carries over its head (see `bugbit`): crumb, sugar, leaf. And how tall that is, in its own lengths. */
    carry: { type: 'string', default: '' },
    carrySize: { type: 'number', default: 0.36 },
    /** Turned this many degrees about its own up, inside whatever way the lesson holds it: a butterfly on a wall, not pinned square. */
    tilt: { type: 'number', default: 0 },
    /** Each one blinks in its own time. */
    seed: { type: 'int', default: 1 },
  },

  init() {
    const d = this.data;
    const s = shapesOf(d.kind);
    this.shapes = s;
    const root = new THREE.Group();
    const inner = new THREE.Group();
    inner.rotation.y = d.tilt * DEG;
    root.add(inner);

    this.shine = keyed(d.shine)[0] ?? null;
    // A beetle that dims has its own paint to dim; every other insect wears the one paint.
    this.paint = this.shine ? flatMaterial().clone() : flatMaterial();
    inner.add(new THREE.Mesh(s.body, this.paint));
    if (s.eyes) {
      this.eyes = new THREE.Mesh(s.eyes, eyeStuff());
      this.eyes.position.y = s.eyeY;
      inner.add(this.eyes);
    }
    this.legs = [s.legsA, s.legsB].filter(Boolean).map((geometry) => {
      const mesh = new THREE.Mesh(geometry, this.paint);
      inner.add(mesh);
      return mesh;
    });

    // Wings: each side's hang from a hinge; the left ones are the right ones in a mirror.
    this.wings = [];
    for (const wing of s.wings) {
      for (const side of [1, -1]) {
        const hinge = new THREE.Group();
        hinge.position.set(side * wing.hinge[0], wing.hinge[1], wing.hinge[2]);
        hinge.scale.x = side;
        const pivot = new THREE.Group();
        pivot.rotation.order = 'ZYX';
        const blade = new THREE.Mesh(wing.geometry, wing.clear ? wingStuff() : flatMaterial());
        // A wing of glass throws no shadow: a grey bar under a bee is not a wing.
        if (wing.clear) Object.assign(blade.userData, { castShadow: false, receiveShadow: false });
        pivot.add(blade);
        hinge.add(pivot);
        inner.add(hinge);
        this.wings.push({ pivot, turn: wing.turn ?? 0, shy: Boolean(wing.shy) });
      }
    }
    this.beats = keyed(d.beats);

    if (d.carry) {
      const make = BITS[d.carry];
      if (!make) throw new Error(`toybug: nothing to carry called ${d.carry}`);
      const parts = [];
      make(parts);
      this.load = new THREE.Mesh(mergeParts(parts), flatMaterial());
      this.load.position.set(...(s.carryAt ?? [0, s.tall * 0.8, 0.3]));
      this.load.scale.setScalar(d.carrySize);
      this.loadAt = this.load.position.y;
      inner.add(this.load);
    }

    if (s.dust) {
      this.dust = new THREE.Mesh(s.dust, flatMaterial());
      this.dust.visible = false;
      inner.add(this.dust);
    }

    if (s.hind) {
      this.hind = [];
      for (const side of [1, -1]) {
        const hip = new THREE.Group();
        hip.position.set(side * s.hind.hip[0], s.hind.hip[1], s.hind.hip[2]);
        hip.add(new THREE.Mesh(s.hind.femur, flatMaterial()));
        const knee = new THREE.Group();
        knee.position.set(0, 0, -s.hind.Lf);
        knee.add(new THREE.Mesh(s.hind.tibia, flatMaterial()));
        hip.add(knee);
        inner.add(hip);
        this.hind.push({ hip, knee });
      }
      this.kicks = keyed(d.kicks);
    }

    if (s.horn) {
      this.horn = new THREE.Group();
      this.horn.position.set(...s.horn.at);
      this.hornPaint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, emissive: new THREE.Color('#ffb400'), emissiveIntensity: 0 });
      this.horn.add(new THREE.Mesh(s.horn.geometry, this.hornPaint));
      inner.add(this.horn);
      // Little gold stars round the horn while it is lit: light points at it, and nothing else does.
      this.stars = [];
      if (this.shine) {
        for (const [x, y, z] of [[0.19, 0.34, 0.14], [-0.18, 0.26, 0.22], [0.12, 0.48, 0.06], [-0.13, 0.46, 0.18], [0.22, 0.16, 0.28], [-0.02, 0.54, 0.22]]) {
          const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), sparkStuff());
          star.position.set(s.horn.at[0] + x, s.horn.at[1] + y, s.horn.at[2] + z);
          star.scale.setScalar(0.0001);
          Object.assign(star.userData, { castShadow: false, receiveShadow: false });
          inner.add(star);
          this.stars.push(star);
        }
      }
    }

    root.scale.setScalar(d.size);
    this.el.setObject3D('mesh', root);

    this.every = 3.1 + ((d.seed * 7) % 6) * 0.43;
    this.late = (d.seed * 1.37) % this.every;
    this.turned = 0;
    this.was = null;
    this.here = new THREE.Vector3();
  },

  /** How far through its beats a wing is at second `t`, how fast it is beating, and how long since that changed. */
  beatAt(t) {
    const k = this.beats;
    let phase = 0, hz = 0, was = 0, since = t;
    for (let i = 0; i < k.length; i += 1) {
      const [at, f] = k[i];
      if (t < at) break;
      phase += f * (Math.min(t, k[i + 1]?.[0] ?? Infinity) - at);
      was = i ? k[i - 1][1] : f;
      hz = f;
      since = t - at;
    }
    return { phase, hz, was, since };
  },

  tick() {
    const o = this.el.object3D;
    if (!o.visible) { this.was = null; return; }
    const s = this.shapes;
    const t = stepSeconds();
    const now = lessonSeconds();

    // A blink, in its own time.
    if (this.eyes) this.eyes.scale.y = (now + this.late) % this.every < 0.13 ? 0.12 : 1;

    // Its legs step by the ground it covers: fast when it runs, still when it stands, and not at all in the air.
    if (this.legs.length && this.data.stride > 0) {
      this.here.copy(o.position);
      if (this.was) {
        const gone = Math.hypot(this.here.x - this.was.x, this.here.z - this.was.z);
        const up = Math.abs(this.here.y - this.was.y);
        if (gone < 0.5 && up < gone * 0.6 + 0.002) this.turned += (gone / (this.data.stride * this.data.size)) * TURN;
      }
      this.was = (this.was ?? new THREE.Vector3()).copy(this.here);
      const a = Math.sin(this.turned) * (s.swing ?? 0.15);
      this.legs[0].rotation.y = a;
      this.legs[0].position.y = Math.max(0, Math.cos(this.turned)) * 0.02;
      if (this.legs[1]) {
        this.legs[1].rotation.y = -a;
        this.legs[1].position.y = Math.max(0, -Math.cos(this.turned)) * 0.02;
      }
      // What it carries rides up and down with its steps, and rocks a little: it is heavy.
      if (this.load) {
        this.load.position.y = this.loadAt + Math.abs(Math.sin(this.turned)) * 0.02;
        this.load.rotation.z = Math.sin(this.turned) * 0.07;
      }
    }

    // Its wings: beating as it flies, folded as it sits.
    if (this.wings.length) {
      const { phase, hz, was, since } = this.beatAt(t);
      const flying = hz > 0 ? (was > 0 ? 1 : smooth(since / 0.25)) : (was > 0 ? 1 - smooth(since / 0.3) : 0);
      const w = s.wing;
      const flap = lerp(w.restFlap, w.mid + w.amp * Math.sin(TURN * phase), flying);
      const sweep = lerp(w.restSweep, w.flySweep, flying);
      for (const wing of this.wings) {
        wing.pivot.rotation.set(0, (sweep + wing.turn) * DEG, flap * DEG);
        if (wing.shy) wing.pivot.visible = flying > 0.03;
      }
    }

    // Flower dust on a bee's legs, from the moment it has been at the flower.
    if (this.dust) {
      const k = this.data.dust < 0 ? 0 : smooth((t - this.data.dust) / 0.35);
      this.dust.visible = k > 0;
      this.dust.scale.setScalar(Math.max(0.0001, k));
    }

    // A grasshopper's back legs: folded as it sits, kicked straight out as it jumps.
    if (this.hind) {
      let out = 0;
      for (const [at, long] of this.kicks) {
        const u = t - at;
        if (u > 0 && u < long) out = Math.max(out, Math.min(smooth(u / 0.1), 1 - smooth((u - long + 0.28) / 0.28)));
      }
      const { fold, out: kicked } = s.hind;
      for (const { hip, knee } of this.hind) {
        hip.rotation.x = lerp(fold[0], kicked[0], out) * DEG;
        knee.rotation.x = lerp(fold[1], kicked[1], out) * DEG;
      }
    }

    // A beetle's horn: it grows a little and glows while it is spoken of, and the rest of the beetle goes dim.
    if (this.horn && this.shine) {
      const [from, to] = this.shine;
      const lit = Math.min(smooth((t - from) / 0.4), 1 - smooth((t - to) / 0.5));
      const k = Math.max(0, lit);
      this.horn.scale.setScalar(1 + k * (0.15 + 0.04 * Math.sin(t * 5)));
      // Gold: its own colour goes down as the light in it comes up.
      this.hornPaint.emissiveIntensity = k * (0.82 + 0.14 * Math.sin(t * 5));
      this.hornPaint.color.setScalar(1 - k * 0.88);
      this.paint.color.setScalar(1 - k * 0.45);
      this.stars.forEach((star, i) => {
        const size = k * Math.max(0, Math.sin(t * 4.2 + i * 1.7)) * (0.8 + (i % 3) * 0.3);
        star.scale.setScalar(Math.max(0.0001, size));
        star.rotation.y = t * 2 + i;
      });
    }
  },

  highlightAnchor() { return { radius: this.data.size * 0.6, thickness: 0.02, opacity: 0 }; },

  // Its shapes are every such insect's, and are kept; only what is its own goes.
  remove() {
    if (this.shine) this.paint.dispose();
    this.load?.geometry.dispose();
    this.hornPaint?.dispose();
    this.stars?.forEach((star) => star.geometry.dispose());
    this.el.removeObject3D('mesh');
  },
});

/* ---------------------------------------------------------- the daisy -- */

AFRAME.registerComponent('softdaisy', {
  schema: {
    /** How high the middle of the flower is, and how wide the flower is across its petals. */
    tall: { type: 'number', default: 1.9 },
    head: { type: 'number', default: 0.95 },
    /** How far the stem leans towards +z on its way up, in metres, and how far the flower's face is tipped down (up, if less than 0) from looking straight along +z. */
    reach: { type: 'number', default: 0.35 },
    nod: { type: 'number', default: 8 },
    petals: { type: 'int', default: 15 },
    /** Its petals, the ring of petals behind them, and its middle. */
    petal: { type: 'color', default: '#ffffff' },
    under: { type: 'color', default: '#e6edf9' },
    centre: { type: 'color', default: '#ffb01c' },
  },

  init() {
    const { tall, head, reach, nod, petals, petal, under, centre } = this.data;
    const stemColour = '#4a9840', leaf = '#4fa650';
    const stem = [];
    const up = (u) => [0, tall * u, reach * u * u];
    const thick = Math.max(0.03, head * 0.045);
    for (let i = 0; i < 8; i += 1) stem.push(pipe(up(i / 8), up((i + 1) / 8), thick * (1 - i * 0.04), thick * (1 - (i + 1) * 0.04), stemColour, 8));
    // Two leaves, each a long pointed shape standing out and up from the stem.
    const long = Math.min(tall * 0.5, head * 0.62);
    for (const [u, side] of [[0.3, 1], [0.52, -1]]) {
      const [, y, z] = up(u);
      ell(stem, side * long * 0.5, y + long * 0.2, z, long * 0.54, long * 0.16, 0.022, leaf, { rz: side * 0.42, w: 14, h: 8, shade: [0.9, 1.06] });
      stem.push(rod([0, y, z], [side * long * 0.95, y + long * 0.4, z + 0.012], 0.008, stemColour, 5));
    }

    // The flower, drawn facing +z about its own middle: two rings of smooth petals round a warm middle.
    const flower = [];
    const R = head / 2;
    for (let ring = 0; ring < 2; ring += 1) {
      for (let i = 0; i < petals; i += 1) {
        const a = ((i + ring * 0.5) / petals) * TURN;
        const reachOut = R * (ring ? 0.8 : 0.74), mid = R * 0.24 + reachOut / 2;
        flower.push({
          geometry: sphere(12, 8),
          matrix: place(Math.cos(a) * mid, Math.sin(a) * mid, ring ? -0.02 : 0.012, { rz: a, sx: reachOut / 2, sy: R * 0.135, sz: 0.016 }),
          color: ring ? under : petal, shade: [1, 1],
        });
      }
    }
    ell(flower, 0, 0, 0.02, R * 0.34, R * 0.34, R * 0.17, centre, { w: 20, h: 12, shade: [1, 1] });
    ell(flower, 0, 0, 0.035, R * 0.22, R * 0.22, R * 0.15, mix(centre, '#fff1a0', 0.45), { w: 16, h: 10, shade: [1, 1] });
    ell(flower, 0, 0, -0.05, R * 0.3, R * 0.3, 0.05, stemColour, { w: 12, h: 6 });

    this.group = new THREE.Group();
    this.group.add(new THREE.Mesh(mergeParts(stem), flatMaterial()));
    const face = new THREE.Mesh(mergeParts(flower), flatMaterial());
    face.position.set(...up(1));
    face.rotation.x = nod * DEG;
    this.group.add(face);
    this.el.setObject3D('mesh', this.group);
  },

  tick() {
    // It sways a little, from its foot, as a tall flower does.
    this.group.rotation.z = 0.018 * Math.sin(lessonSeconds() * 0.9);
  },

  remove() {
    this.group.traverse((part) => part.geometry?.dispose());
    this.el.removeObject3D('mesh');
  },
});

/* ---------------------------------------------------------- the mound -- */

AFRAME.registerComponent('bugmound', {
  schema: {
    /** How wide (x) it is, how high its grass is over the floor, and how far back (-z) it runs from its cut face, which is at the entity's own place. */
    wide: { type: 'number', default: 3.6 },
    high: { type: 'number', default: 0.6 },
    deep: { type: 'number', default: 1.5 },
    /** How thick the turf on it is. */
    turf: { type: 'number', default: 0.11 },
    /** The pond on it: its middle (x, and z back from the cut face), and half of how wide and deep it is. No pond if `pondWide` is 0. */
    pondX: { type: 'number', default: 1.05 },
    pondZ: { type: 'number', default: -0.95 },
    pondWide: { type: 'number', default: 0.6 },
    pondDeep: { type: 'number', default: 0.4 },
    soil: { type: 'color', default: '#b87a45' },
    grass: { type: 'color', default: '#7cc24e' },
    water: { type: 'color', default: '#3fb8dc' },
    seed: { type: 'int', default: 4 },
  },

  init() {
    const { wide, high, deep, turf, pondX, pondZ, pondWide, pondDeep, soil, grass, water, seed } = this.data;
    const random = seeded(seed);
    const parts = [];
    const light = mix(grass, '#eaffa8', 0.25), deepGreen = mix(grass, '#2c6b22', 0.4);

    // The earth, cut clean, with a few soft darker streaks and pale pebbles in it; and the turf over it.
    parts.push({ geometry: new THREE.BoxGeometry(wide, high - turf, deep), matrix: place(0, (high - turf) / 2, -deep / 2), color: soil, shade: [0.74, 1.04] });
    for (let i = 0; i < 9; i += 1) {
      ell(parts, (random() - 0.5) * wide * 0.92, (high - turf) * (0.55 + random() * 0.38), 0.002, 0.12 + random() * 0.2, 0.01, 0.006, mix(soil, '#6e4320', 0.3), { w: 10, h: 4, shade: [1, 1] });
    }
    for (let i = 0; i < 7; i += 1) {
      const r = 0.018 + random() * 0.02;
      ell(parts, (random() - 0.5) * wide * 0.9, (high - turf) * (0.6 + random() * 0.32), 0.004, r * 1.3, r, 0.012, mix(soil, '#fff0d0', 0.5), { w: 8, h: 6, shade: [1, 1] });
    }
    parts.push({ geometry: new THREE.BoxGeometry(wide + 0.06, turf, deep + 0.06), matrix: place(0, high - turf / 2, -deep / 2), color: grass, shade: [0.86, 1.02] });
    // A fringe of short grass hanging over the cut: small, close and green, like the edge of a lawn.
    for (let x = -wide / 2 - 0.02; x <= wide / 2 + 0.03; x += 0.062) {
      const hang = turf * (0.5 + random() * 0.55);
      parts.push({
        geometry: new THREE.ConeGeometry(0.036, hang, 5),
        matrix: place(x + (random() - 0.5) * 0.02, high - turf * 0.55 - hang / 2, 0.035, { rz: Math.PI + (random() - 0.5) * 0.3 }),
        color: random() < 0.4 ? light : random() < 0.5 ? deepGreen : grass, shade: [0.9, 1.08],
      });
    }
    // Short blades along the back and at the two ends, none where the insects walk.
    for (let i = 0; i < 40; i += 1) {
      const end = i % 3 === 0;
      const x = end ? (random() < 0.5 ? -1 : 1) * (wide / 2 - random() * 0.22) : (random() - 0.5) * wide;
      const z = end ? -random() * deep : -deep + random() * 0.2;
      if (pondWide && Math.hypot((x - pondX) / (pondWide + 0.12), (z - pondZ) / (pondDeep + 0.12)) < 1) continue;
      const tall = 0.12 + random() * 0.2;
      parts.push({ geometry: new THREE.ConeGeometry(0.028, tall, 5), matrix: place(x, high + tall / 2 - 0.01, z, { rz: (random() - 0.5) * 0.5 }), color: random() < 0.5 ? deepGreen : grass, shade: [0.8, 1.15] });
    }

    if (pondWide) {
      const flat = (geometry) => geometry.rotateX(-HALF);
      parts.push({ geometry: flat(new THREE.CircleGeometry(1, 32)), matrix: place(pondX, high + 0.006, pondZ, { sx: pondWide + 0.07, sz: pondDeep + 0.07 }), color: deepGreen });
      parts.push({ geometry: flat(new THREE.CircleGeometry(1, 32)), matrix: place(pondX, high + 0.012, pondZ, { sx: pondWide, sz: pondDeep }), color: water });
      parts.push({ geometry: flat(new THREE.CircleGeometry(1, 28)), matrix: place(pondX - pondWide * 0.12, high + 0.016, pondZ + pondDeep * 0.1, { sx: pondWide * 0.62, sz: pondDeep * 0.55 }), color: mix(water, '#ffffff', 0.3) });
      // Two lily pads, and a pink lotus on one of them.
      for (const [dx, dz, r, turn] of [[-0.3, 0.42, 0.16, 0.6], [0.4, -0.2, 0.2, 2.4]]) {
        parts.push({ geometry: flat(new THREE.CircleGeometry(r, 18, turn, TURN - 0.7)), matrix: place(pondX + dx * pondWide * 1.4, high + 0.022, pondZ + dz * pondDeep * 1.4), color: '#3f9e3f' });
      }
      const lx = pondX + 0.4 * pondWide * 1.4, lz = pondZ - 0.2 * pondDeep * 1.4;
      for (let ring = 0; ring < 2; ring += 1) {
        const n = ring ? 5 : 8;
        for (let i = 0; i < n; i += 1) {
          const a = ((i + ring * 0.5) / n) * TURN, out = ring ? 0.035 : 0.075, lean = ring ? 0.35 : 0.95;
          parts.push({
            geometry: sphere(8, 6),
            matrix: new THREE.Matrix4().compose(
              new THREE.Vector3(lx + Math.cos(a) * out, high + 0.07 + (ring ? 0.02 : 0), lz - Math.sin(a) * out),
              new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, HALF - lean, 'YZX')),
              new THREE.Vector3(0.075, 0.012, 0.035)
            ),
            color: ring ? '#ffc4dc' : '#ff7fae', shade: [1, 1],
          });
        }
      }
      ell(parts, lx, high + 0.07, lz, 0.025, 0.025, 0.025, '#ffd23f', { w: 8, h: 6 });
    }

    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), flatMaterial()));
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ---------------------------------------------------------- the blade -- */

AFRAME.registerComponent('bendblade', {
  schema: {
    /** How long the blade is, and how wide at its foot. Its flat side looks along +z. */
    tall: { type: 'number', default: 1.3 },
    wide: { type: 'number', default: 0.2 },
    color: { type: 'color', default: '#5fb83c' },
    /** How far it is bent towards +x, in degrees, at each second of its step: "0:12 6.2:12 7:72". See bug-plan.js. */
    leans: { type: 'string', default: '0:10' },
  },

  init() {
    const { tall, wide, color } = this.data;
    // A chain of short parts, each folded along a spine and narrower than the
    // one under it, each hinged on the last: bent, it is a curve.
    const part = tall / BLADE_PARTS;
    const widthAt = (k) => (wide / 2) * (1 - k ** 1.6) + 0.004;
    const spine = mix(color, '#eaffa8', 0.3);
    this.joints = [];
    this.root = new THREE.Group();
    let under = this.root;
    for (let i = 0; i < BLADE_PARTS; i += 1) {
      // A hair longer than its share, so no gap opens on the outside of a bend.
      const top = part * 1.06;
      const w0 = widthAt(i / BLADE_PARTS), w1 = widthAt((i + 1) / BLADE_PARTS);
      const position = [];
      for (const side of [-1, 1]) {
        position.push(side * w0, 0, 0, 0, 0, 0.028, side * w1, top, 0);
        position.push(0, 0, 0.028, 0, top, 0.028, side * w1, top, 0);
      }
      const strip = new THREE.BufferGeometry();
      strip.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
      const geometry = mergeParts([
        { geometry: strip, matrix: place(0, 0, 0), color, shade: [1, 1], flat: true },
        rod([0, 0, 0.03], [0, top, 0.03], 0.006, spine, 4),
      ]);
      const joint = new THREE.Group();
      joint.position.y = i ? part : 0;
      joint.add(new THREE.Mesh(geometry, flatMaterial()));
      under.add(joint);
      under = joint;
      this.joints.push(joint);
    }
    this.el.setObject3D('mesh', this.root);
    this.keys = keyed(this.data.leans);
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const lean = keyedAt(this.keys, stepSeconds());
    let below = 0;
    this.joints.forEach((joint, i) => {
      const here = partLean(i, lean);
      joint.rotation.z = -(here - below) * DEG;
      below = here;
    });
  },

  remove() {
    this.root.traverse((part) => part.geometry?.dispose());
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------- what the bee makes -- */

AFRAME.registerComponent('honeycomb', {
  schema: {
    /** The second of its step from which honey drips. */
    from: { type: 'number', default: 0 },
  },

  init() {
    const wood = '#9a6a3c', amber = '#e58f0e', honey = '#ffc61f', leaf = '#74c24a';
    const parts = [];
    // A forked twig stuck in the ground, the comb hanging from its arm, and a pot under the comb.
    parts.push(pipe([0.42, 0, 0], [0.4, 1.12, 0], 0.035, 0.028, wood, 8));
    parts.push(pipe([0.4, 1.06, 0], [-0.3, 1.16, 0], 0.026, 0.018, wood, 8));
    for (const [x, y, rz] of [[-0.28, 1.2, 0.5], [0.12, 1.16, -0.4]]) ell(parts, x, y, 0, 0.11, 0.045, 0.012, leaf, { rz, w: 10, h: 6 });
    parts.push(rod([-0.02, 1.12, 0], [-0.02, 1.03, 0], 0.012, wood, 5));
    const r = 0.092;
    const cell = (x, y, full) => {
      parts.push({ geometry: new THREE.CylinderGeometry(r, r, 0.11, 6).rotateX(HALF), matrix: place(x, y, 0), color: amber, shade: [0.9, 1.06] });
      parts.push({ geometry: new THREE.CylinderGeometry(r * 0.7, r * 0.7, 0.125, 6).rotateX(HALF), matrix: place(x, y, 0), color: full ? honey : '#c26f08', shade: [1, 1] });
    };
    const rows = [[1.0 - r, [-0.5, 0.5]], [1.0 - r * 2.5, [-1, 0, 1]], [1.0 - r * 4, [-1, 0, 1]], [1.0 - r * 5.5, [-0.5, 0.5]], [1.0 - r * 7, [0]]];
    rows.forEach(([y, xs], j) => xs.forEach((k, i) => cell(-0.02 + k * r * 1.76, y, (i + j) % 2 === 0)));
    // The pot: round, with its honey showing at the top.
    ell(parts, -0.02, 0.13, 0, 0.17, 0.13, 0.17, '#d9812b', { w: 18, h: 12 });
    parts.push({ geometry: new THREE.TorusGeometry(0.115, 0.022, 6, 18).rotateX(HALF), matrix: place(-0.02, 0.245, 0), color: '#b96a1f' });
    parts.push({ geometry: new THREE.CylinderGeometry(0.105, 0.105, 0.02, 18), matrix: place(-0.02, 0.245, 0), color: honey, shade: [1, 1] });
    this.group = new THREE.Group();
    this.group.add(new THREE.Mesh(mergeParts(parts), flatMaterial()));

    // The drops of honey that fall from the comb into the pot.
    const drop = [];
    ell(drop, 0, 0, 0, 0.046, 0.056, 0.046, honey, { w: 10, h: 8, shade: [1, 1] });
    drop.push({ geometry: new THREE.ConeGeometry(0.032, 0.085, 8), matrix: place(0, 0.07, 0), color: honey, shade: [1, 1] });
    const shape = mergeParts(drop);
    this.drops = [0, 1].map(() => {
      const mesh = new THREE.Mesh(shape, flatMaterial());
      mesh.visible = false;
      this.group.add(mesh);
      return mesh;
    });
    this.top = 1.0 - r * 8;
    this.el.setObject3D('mesh', this.group);
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const t = stepSeconds() - this.data.from;
    this.drops.forEach((drop, i) => {
      const u = t / 1.2 - i * 0.5;
      drop.visible = u > 0;
      if (u <= 0) return;
      const k = u % 1;
      // It swells under the comb, then lets go and falls.
      const fall = smooth((k - 0.45) / 0.55);
      drop.position.set(-0.02, lerp(this.top, 0.27, fall * fall), 0.02);
      drop.scale.setScalar(Math.max(0.0001, Math.min(1, k / 0.4)));
    });
  },

  remove() {
    this.group.traverse((part) => part.geometry?.dispose());
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------ what the fly should not eat -- */

AFRAME.registerComponent('rubbishheap', {
  schema: { size: { type: 'number', default: 1 } },

  init() {
    const parts = [];
    ell(parts, 0, 0.09, 0, 0.42, 0.13, 0.3, '#7a6a55', { w: 16, h: 8, lumpy: 0.12 });
    ell(parts, -0.12, 0.17, -0.04, 0.24, 0.12, 0.2, '#93826a', { w: 14, h: 8, lumpy: 0.14 });
    // A banana peel, its four strips fallen open.
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * TURN + 0.5;
      parts.push({
        geometry: sphere(10, 6),
        matrix: new THREE.Matrix4().compose(
          new THREE.Vector3(0.14 + Math.cos(a) * 0.11, 0.25, 0.06 - Math.sin(a) * 0.11),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, -0.55, 'YZX')),
          new THREE.Vector3(0.15, 0.018, 0.05)
        ),
        color: i % 2 ? '#f6d443' : '#ecc22c', shade: [1, 1],
      });
    }
    ell(parts, 0.14, 0.33, 0.06, 0.03, 0.035, 0.03, '#7a5a2a', { w: 8, h: 6 });
    // A ball of crumpled paper, an apple core, an empty tin.
    ell(parts, -0.26, 0.3, 0.1, 0.11, 0.1, 0.1, '#f4f0e6', { w: 10, h: 8, lumpy: 0.3 });
    ell(parts, -0.02, 0.31, -0.14, 0.05, 0.09, 0.05, '#f5ebc8', { w: 10, h: 8, rz: 0.4 });
    for (const [dx, dy] of [[-0.035, 0.085], [0.035, -0.085]]) ell(parts, -0.02 + dx, 0.31 + dy, -0.14, 0.075, 0.035, 0.075, '#d8402f', { w: 10, h: 6, rz: 0.4 });
    parts.push(pipe([0.3, 0.1, -0.1], [0.4, 0.26, -0.12], 0.075, 0.075, '#a9b4bd', 12));
    this.group = new THREE.Group();
    this.group.add(new THREE.Mesh(mergeParts(parts), flatMaterial()));

    // The smell of it: three wavy lines that rise. It is what says "dirt" from across a room.
    const smell = [];
    for (const [x, h] of [[-0.18, 0.5], [0.04, 0.58], [0.26, 0.48]]) {
      for (let i = 0; i < 3; i += 1) {
        smell.push({
          geometry: new THREE.TorusGeometry(0.05, 0.011, 5, 10, Math.PI),
          matrix: place(x, h + i * 0.1, 0, { rz: i % 2 ? HALF : -HALF }),
          color: '#7f9a5c',
        });
      }
    }
    this.smell = new THREE.Mesh(mergeParts(smell), flatMaterial());
    Object.assign(this.smell.userData, { castShadow: false, receiveShadow: false });
    this.group.add(this.smell);
    this.group.scale.setScalar(this.data.size);
    this.el.setObject3D('mesh', this.group);
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const now = lessonSeconds();
    this.smell.position.y = 0.03 * Math.sin(now * 2.2);
    this.smell.scale.x = 1 + 0.12 * Math.sin(now * 3.1);
  },

  remove() {
    this.group.traverse((part) => part.geometry?.dispose());
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('sweetplate', {
  schema: { size: { type: 'number', default: 1 } },

  init() {
    const wood = '#d9a066', parts = [];
    // A low stool, a white plate with a blue rim, and laddoos piled on it.
    parts.push({ geometry: new THREE.CylinderGeometry(0.52, 0.52, 0.05, 28), matrix: place(0, 0.3, 0), color: wood, shade: [0.9, 1.04] });
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * TURN + 0.5;
      parts.push(pipe([Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4], [Math.cos(a) * 0.32, 0.28, Math.sin(a) * 0.32], 0.04, 0.035, mix(wood, '#7a4a22', 0.25), 8));
    }
    parts.push({ geometry: new THREE.CylinderGeometry(0.36, 0.27, 0.035, 28), matrix: place(0, 0.343, 0), color: '#ffffff', shade: [0.94, 1] });
    parts.push({ geometry: new THREE.TorusGeometry(0.355, 0.014, 6, 28).rotateX(HALF), matrix: place(0, 0.362, 0), color: '#3d8fe0' });
    const r = 0.105;
    const laddoos = [[-0.13, 0.11], [0.13, 0.11], [-0.13, -0.11], [0.13, -0.11]].map(([x, z]) => [x, 0.36 + r * 0.95, z]);
    laddoos.push([0, 0.36 + r * 2.35, 0]);
    for (const [x, y, z] of laddoos) {
      ell(parts, x, y, z, r, r, r, '#f6a21c', { w: 14, h: 10, lumpy: 0.05, shade: [0.86, 1.1] });
      ell(parts, x + 0.02, y + r * 0.92, z + 0.02, 0.018, 0.012, 0.018, '#e9f0c8', { w: 6, h: 4 });
    }
    const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
    mesh.scale.setScalar(this.data.size);
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('meshdome', {
  schema: {
    /** Half of how wide it is across its foot, and how tall. */
    radius: { type: 'number', default: 0.5 },
    tall: { type: 'number', default: 0.5 },
    color: { type: 'color', default: '#4aa3ea' },
    /** How many hoops go round it and how many ribs over it; how thick its wire is. */
    hoops: { type: 'int', default: 3 },
    ribs: { type: 'int', default: 6 },
    wire: { type: 'number', default: 0.011 },
    /** How much of the mesh between the wires is seen, 0 to 1. */
    veil: { type: 'number', default: 0.16 },
    knob: { type: 'boolean', default: true },
  },

  init() {
    const { radius, tall, color, hoops, ribs, wire, veil, knob } = this.data;
    const parts = [];
    for (let i = 0; i < hoops; i += 1) {
      const u = i / hoops, y = tall * Math.sin(u * HALF), R = radius * Math.cos(u * HALF);
      parts.push({ geometry: new THREE.TorusGeometry(R, i ? wire : wire * 1.9, 6, 30).rotateX(HALF), matrix: place(0, y, 0), color, shade: [1, 1] });
    }
    for (let i = 0; i < ribs; i += 1) {
      parts.push({ geometry: new THREE.TorusGeometry(1, wire / radius, 5, 16, Math.PI), matrix: place(0, 0, 0, { ry: (i / ribs) * Math.PI, sx: radius, sy: tall, sz: radius }), color, shade: [1, 1] });
    }
    if (knob) ell(parts, 0, tall + radius * 0.07, 0, radius * 0.09, radius * 0.09, radius * 0.09, color, { w: 10, h: 8 });
    this.group = new THREE.Group();
    this.group.add(new THREE.Mesh(mergeParts(parts), flatMaterial()));
    this.veil = new THREE.Mesh(halfSphere(24, 10), new THREE.MeshStandardMaterial({ color: mix(color, '#ffffff', 0.75), roughness: 0.9, transparent: true, opacity: veil, depthWrite: false, side: THREE.DoubleSide }));
    this.veil.scale.set(radius * 0.99, tall * 0.99, radius * 0.99);
    Object.assign(this.veil.userData, { castShadow: false, receiveShadow: false });
    this.group.add(this.veil);
    this.el.setObject3D('mesh', this.group);
  },

  remove() {
    this.group.traverse((part) => { part.geometry?.dispose(); if (part === this.veil) part.material.dispose(); });
    this.el.removeObject3D('mesh');
  },
});

/* --------------------------------------------- whom the mosquito bites -- */

AFRAME.registerComponent('forearm', {
  schema: {
    /** From wrist to elbow, in metres, and half of how thick the arm is. The wrist is at the entity's own place; the elbow is towards +x, the hand towards -x. */
    long: { type: 'number', default: 1.5 },
    thick: { type: 'number', default: 0.19 },
    skin: { type: 'color', default: '#eeb083' },
    sleeve: { type: 'color', default: '#ff8a3c' },
    /** How big the hand is drawn for the arm: 1 is a hand that fits it. */
    hand: { type: 'number', default: 1 },
    /** The second a pink bump comes up on it, and how far from the wrist. */
    bump: { type: 'number', default: -1 },
    bumpAt: { type: 'number', default: 0.55 },
  },

  init() {
    const { long, thick: r, skin, sleeve, bumpAt } = this.data;
    const parts = [];
    const shade = [0.86, 1.05];
    const wrist = 0.74, elbow = 1.08;
    parts.push({ ...pipe([0, r, 0], [long, r * 1.1, 0], r * wrist, r * elbow, skin, 18), shade });
    ell(parts, 0, r, 0, r * wrist, r * wrist, r * wrist, skin, { shade });
    ell(parts, long, r * 1.1, 0, r * (elbow + 0.04), r * (elbow + 0.04), r * (elbow + 0.04), skin, { shade });
    // The upper arm goes down behind whatever the forearm lies on, in the short sleeve of a child's shirt.
    parts.push({ ...pipe([long, r * 1.1, 0], [long + 0.12, -0.25, 0], r * elbow, r * 1.12, skin, 14), shade });
    parts.push({ ...pipe([long + 0.11, -0.18, 0], [long + 0.3, -1.3, 0], r * 1.32, r * 1.45, sleeve, 16), shade: [0.84, 1.04] });
    parts.push({ geometry: new THREE.TorusGeometry(r * 1.33, r * 0.1, 6, 18).rotateX(HALF), matrix: place(long + 0.11, -0.18, 0, { rz: -0.16 }), color: mix(sleeve, '#ffffff', 0.35) });
    // The hand, palm down: a broad palm, four round fingers a little apart, and a thumb.
    const h = r * this.data.hand;
    ell(parts, -h * 1.35, h * 0.6, 0, h * 1.45, h * 0.46, h * 1.12, skin, { w: 16, h: 10, shade });
    [[-0.78, 1.05, 0.14], [-0.27, 1.3, 0.04], [0.25, 1.22, -0.05], [0.76, 0.95, -0.16]].forEach(([k, reach, splay]) => {
      const from = [-h * 2.45, h * 0.52, k * h * 1.0], to = [-h * (2.45 + reach), h * 0.36, k * h * 1.0 + splay * h];
      parts.push({ ...pipe(from, to, h * 0.27, h * 0.22, skin, 10), shade });
      ell(parts, ...to, h * 0.22, h * 0.22, h * 0.22, skin, { w: 10, h: 8, shade });
    });
    parts.push({ ...pipe([-h * 1.1, h * 0.5, h * 0.95], [-h * 2.0, h * 0.4, h * 1.75], h * 0.33, h * 0.26, skin, 10), shade });
    ell(parts, -h * 2.0, h * 0.4, h * 1.75, h * 0.26, h * 0.26, h * 0.26, skin, { w: 10, h: 8, shade });
    // A red thread and a bead at the wrist.
    parts.push({ geometry: new THREE.TorusGeometry(r * (wrist + 0.07), r * 0.085, 6, 18).rotateY(HALF), matrix: place(r * 0.3, r, 0), color: '#e0352b' });
    ell(parts, r * 0.3, r * (1 + wrist + 0.12), 0, r * 0.13, r * 0.13, r * 0.13, '#ffd23f', { w: 8, h: 6 });
    this.group = new THREE.Group();
    this.group.add(new THREE.Mesh(mergeParts(parts), flatMaterial()));

    // The bump the bite leaves, and the little start it gives.
    const top = r * (1 + lerp(wrist, elbow, bumpAt / long)) + (r * 0.1 * bumpAt) / long - 0.012;
    const bump = [];
    ell(bump, 0, 0, 0, r * 0.34, r * 0.15, r * 0.34, '#ff8d98', { w: 12, h: 8, shade: [1, 1] });
    ell(bump, 0, r * 0.1, 0, r * 0.14, r * 0.09, r * 0.14, '#ff4a62', { w: 10, h: 6, shade: [1, 1] });
    this.bump = new THREE.Mesh(mergeParts(bump), flatMaterial());
    this.bump.position.set(bumpAt, top, 0);
    this.bump.visible = false;
    this.group.add(this.bump);
    const ouch = [];
    for (const a of [-0.95, -0.32, 0.32, 0.95]) {
      const from = [Math.sin(a) * r * 0.7, Math.cos(a) * r * 0.7, 0], to = [Math.sin(a) * r * 1.5, Math.cos(a) * r * 1.5, 0];
      ouch.push(rod(from, to, 0.02, '#ff4a3a', 5));
    }
    this.ouch = new THREE.Mesh(mergeParts(ouch), new THREE.MeshBasicMaterial({ vertexColors: true }));
    this.ouch.position.set(bumpAt, top, 0);
    this.ouch.visible = false;
    Object.assign(this.ouch.userData, { castShadow: false, receiveShadow: false });
    this.group.add(this.ouch);
    this.el.setObject3D('mesh', this.group);
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const at = this.data.bump;
    const u = at < 0 ? -1 : stepSeconds() - at;
    this.bump.visible = u > 0;
    this.ouch.visible = u > 0 && u < 1;
    if (u <= 0) { this.group.position.y = 0; return; }
    // The bump pops up; the arm starts, and lies still again.
    this.bump.scale.setScalar(Math.max(0.0001, smooth(u / 0.18) * (1 + 0.35 * Math.max(0, 1 - u / 0.5))));
    this.ouch.scale.setScalar(0.8 + u * 0.6);
    this.group.position.y = 0.04 * Math.sin(clamp01(u / 0.45) * Math.PI);
  },

  remove() {
    this.ouch.material.dispose();
    this.group.traverse((part) => part.geometry?.dispose());
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------- small things -- */

/** What an ant carries, or a cockroach is after: each made for a height of 1, standing on y = 0. */
const BITS = {
  crumb: (parts) => {
    ell(parts, 0, 0.5, 0, 0.62, 0.5, 0.5, '#f1c98a', { w: 12, h: 10, lumpy: 0.22, shade: [0.86, 1.08] });
    ell(parts, 0.1, 0.78, 0.05, 0.4, 0.24, 0.34, '#c98c45', { w: 10, h: 6, lumpy: 0.2 });
  },
  sugar: (parts) => {
    parts.push({ geometry: new THREE.BoxGeometry(0.9, 0.9, 0.9), matrix: place(0, 0.5, 0, { ry: 0.5, rz: 0.12 }), color: '#ffffff', shade: [0.9, 1] });
    for (const [x, y, z] of [[0.3, 0.98, 0.2], [-0.25, 0.7, 0.47], [0.2, 0.4, 0.5]]) ell(parts, x, y, z, 0.06, 0.06, 0.06, '#dff1ff', { w: 6, h: 4 });
  },
  leaf: (parts) => {
    ell(parts, 0, 0.5, 0, 0.85, 0.5, 0.05, '#63b83f', { w: 14, h: 8, rz: 0.2, shade: [0.86, 1.1] });
    parts.push(rod([-0.75, 0.34, 0.04], [0.78, 0.66, 0.04], 0.03, '#3f8f2a', 5));
  },
  biscuit: (parts) => {
    parts.push({ geometry: new THREE.CylinderGeometry(1.1, 1.1, 0.3, 20), matrix: place(0, 0.5, 0, { rx: 1.15 }), color: '#e0a85a', shade: [0.92, 1.06] });
    for (const [x, y] of [[0, 0], [0.5, 0.2], [-0.5, 0.2], [0.3, -0.45], [-0.3, -0.45], [0, 0.6]]) ell(parts, x, 0.5 + y * 0.42 + 0.14, 0.14 + y * 0.9 * 0.18, 0.08, 0.05, 0.05, '#a86a2a', { w: 6, h: 4 });
  },
};

AFRAME.registerComponent('bugbit', {
  schema: {
    kind: { type: 'string', default: 'crumb' },
    /** How tall it is, in metres. */
    size: { type: 'number', default: 0.3 },
  },

  init() {
    const make = BITS[this.data.kind];
    if (!make) throw new Error(`bugbit: nothing called ${this.data.kind}`);
    const parts = [];
    make(parts);
    const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
    mesh.scale.setScalar(this.data.size);
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('floortile', {
  schema: {
    /** How many tiles across (x) and back (z), and how wide one is. Its middle is at the entity's own place. */
    cols: { type: 'int', default: 4 },
    rows: { type: 'int', default: 2 },
    size: { type: 'number', default: 0.5 },
    a: { type: 'color', default: '#fff2d2' },
    b: { type: 'color', default: '#5fa8e0' },
  },

  init() {
    const { cols, rows, size, a, b } = this.data;
    const parts = [];
    parts.push({ geometry: new THREE.BoxGeometry(cols * size + 0.05, 0.03, rows * size + 0.05), matrix: place(0, 0.015, 0), color: '#b9b2a2' });
    for (let i = 0; i < cols; i += 1) {
      for (let j = 0; j < rows; j += 1) {
        parts.push({ geometry: new THREE.BoxGeometry(size - 0.025, 0.03, size - 0.025), matrix: place((i - (cols - 1) / 2) * size, 0.03, (j - (rows - 1) / 2) * size), color: (i + j) % 2 ? a : b, shade: [1, 1] });
      }
    }
    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), flatMaterial()));
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('bigleaf', {
  schema: {
    /** How long (x) and how wide (z) it is; its middle is at the entity's own place, and it lies on the ground. */
    long: { type: 'number', default: 2 },
    wide: { type: 'number', default: 0.95 },
    color: { type: 'color', default: '#6cc04a' },
  },

  init() {
    const { long, wide, color } = this.data;
    const parts = [];
    const vein = mix(color, '#f2ffd0', 0.45);
    ell(parts, 0, 0.02, 0, long / 2, 0.018, wide / 2, color, { w: 22, h: 6, shade: [1, 1] });
    ell(parts, long * 0.44, 0.02, 0, long * 0.1, 0.016, wide * 0.16, color, { w: 10, h: 4, shade: [1, 1] });
    parts.push(rod([-long * 0.6, 0.035, 0], [long * 0.5, 0.04, 0], 0.014, vein, 5));
    for (let i = -3; i <= 3; i += 1) {
      if (!i) continue;
      const x = (i / 4) * long * 0.42, reach = (wide / 2) * 0.8 * Math.sqrt(1 - (x / (long / 2)) ** 2);
      for (const side of [-1, 1]) parts.push(rod([x - 0.06, 0.036, 0], [x + 0.1, 0.036, side * reach], 0.008, vein, 4));
    }
    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), flatMaterial()));
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});
