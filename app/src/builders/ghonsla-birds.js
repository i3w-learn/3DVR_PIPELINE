/**
 * The players of "Birds and their nests" (app/src/builders/ghonsla.js): seven
 * toy birds and their chicks, all cut from one pattern, and the one child who
 * goes with them. Every bird is a round body, a round head with big kind eyes
 * and a small smile at the corner of its beak; what makes it a sparrow or an
 * eagle is its colours, its beak, its tail and one or two marks.
 *
 *   makeBird(kind, size)   a bird; `bird.pose({...})` puts it in a place and
 *                          an attitude, all at once, from nothing remembered
 *   course(start, moves)   where a bird is at second `t`: it stands, flies to
 *                          the next place at its moment, and stands there
 *   makeChild(size)        the child, with `rest`, `arm`, `walk` and `look`
 *
 * Registers nothing; ghonsla.js imports it. A bird's own place is the ground
 * under its feet and it faces +z; it is drawn one unit tall and then sized.
 */

import { flatMaterial, mergeParts, place } from './terrain.js';

export const DEG = Math.PI / 180;
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before `from`, 1 after `to`, eased between. */
export const ramp = (t, from, to) => smooth((t - from) / Math.max(1e-6, to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
export const during = (t, from, to, soft = 0.2) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** One small hill of `long` seconds, starting at `at`. */
export const bump = (t, at, long = 0.4) => { const u = (t - at) / long; return u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; };
/** Something that pops: 0, a little over 1, then 1. */
export const pop = (t, at, long = 0.35) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.22 * Math.sin(Math.PI * u)); };
export const mix = (a, b, k) => a + (b - a) * k;

export const ball = (r = 1, across = 18, down = 12) => new THREE.SphereGeometry(r, across, down);

/** One mesh of plain colours. */
export function solid(parts, { cast = true, take = false } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = cast;
  mesh.userData.receiveShadow = take;
  return mesh;
}

/** A tapering limb through `points`: a branch, a hooked beak. `r0` thick at its start, `r1` at its end. */
export function limb(points, r0, r1, color, { along = 12, sides = 8, shade } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geometry = new THREE.TubeGeometry(curve, along, 1, sides);
  const position = geometry.getAttribute('position');
  const middle = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= along; i += 1) {
    curve.getPointAt(i / along, middle);
    const r = mix(r0, r1, i / along);
    for (let j = 0; j <= sides; j += 1) {
      const n = i * (sides + 1) + j;
      v.fromBufferAttribute(position, n).sub(middle).multiplyScalar(r).add(middle);
      position.setXYZ(n, v.x, v.y, v.z);
    }
  }
  geometry.computeVertexNormals();
  return { geometry, color, shade };
}

const UP = new THREE.Vector3(0, 1, 0);
/** A direction from the middle of a head: `az` to its side, `el` up, in degrees. */
const dir = (az, el) => new THREE.Vector3(Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), Math.cos(az * DEG) * Math.cos(el * DEG));
/** A matrix that lays a flat thing on a ball of radius `r` about `c`, facing outwards along `n`, its own up kept up. */
function on(c, n, r, sx, sy, sz, turn = 0) {
  const x = new THREE.Vector3().crossVectors(UP, n).normalize();
  const y = new THREE.Vector3().crossVectors(n, x);
  const m = new THREE.Matrix4().makeBasis(x, y, n);
  if (turn) m.multiply(new THREE.Matrix4().makeRotationZ(turn));
  m.scale(new THREE.Vector3(sx, sy, sz));
  m.setPosition(c[0] + n.x * r, c[1] + n.y * r, c[2] + n.z * r);
  return m;
}

/* ================================================================== birds */

const BODY = [0, 0.42, -0.02];
const HEAD = [0, 0.76, 0.13];
const HEADR = 0.235;
const NECK = [0, 0.6, 0.05];
const HIP = [0, 0.3, -0.02];

/**
 * What makes each bird itself. `beak` is [long, fat, colour]; `tail` is [long,
 * tilt up in degrees, width of a feather, how far it fans].
 */
const KINDS = {
  sparrow: {
    back: '#b07a4c', belly: '#f3e6d2', head: '#a5714a', cap: '#a7a5a2', wing: '#8d5836', tip: '#5e3a26', bar: '#fff3df',
    beak: [0.15, 0.085, '#51453f'], tail: [0.32, -8, 0.05, 0.16], leg: '#d08c6a',
    marks: [['cheek', '#f7efe2'], ['bib', '#43342e']],
  },
  crow: {
    back: '#33364a', belly: '#3d4056', head: '#2e3144', wing: '#292b3b', tip: '#1f2130', neck: '#a3a7b6',
    beak: [0.25, 0.085, '#77758a'], tail: [0.34, -14, 0.065, 0.2], leg: '#5c5a68', marks: [],
  },
  weaver: {
    back: '#b98a4c', belly: '#fff0b8', head: '#ffcf2b', wing: '#9a6b36', tip: '#6d4824', bar: '#ffe9ad', neck: '#ffcf2b',
    beak: [0.16, 0.085, '#5b4a3e'], tail: [0.25, -12, 0.05, 0.16], leg: '#d9966e',
    marks: [['mask', '#6b4327']],
  },
  woodpecker: {
    back: '#e9a93a', belly: '#fff7ea', head: '#fffaf0', wing: '#e39a2c', tip: '#2f2b33', bar: '#fff3d2', crest: '#e8352c',
    beak: [0.34, 0.075, '#66646c'], tail: [0.36, -34, 0.05, 0.1], leg: '#8a8790',
    marks: [['stripe', '#33303a'], ['spots', '#4a4650']],
  },
  tailorbird: {
    back: '#86a83c', belly: '#fffbe9', head: '#93b047', cap: '#d56a2c', wing: '#6f9330', tip: '#577524',
    beak: [0.27, 0.05, '#7d5f52'], tail: [0.42, 58, 0.036, 0.09], leg: '#e0a184', marks: [['cheek', '#fdf6df']],
  },
  pigeon: {
    back: '#a5b6cc', belly: '#b7c4d6', head: '#7f94b4', wing: '#a9b9ce', tip: '#66789a', bar: '#46536e', neck: '#56a596',
    beak: [0.13, 0.065, '#6d6470'], tail: [0.32, -10, 0.07, 0.2], leg: '#e8707a', ring: '#ffc27a',
    marks: [['cere', '#ffffff'], ['sheen', '#9a7fc0']],
  },
  eagle: {
    back: '#80502d', belly: '#99683d', head: '#c98f4c', wing: '#6e4224', tip: '#4d2d18', bar: '#b98046', neck: '#b57b40',
    beak: [0.16, 0.085, '#ffb420'], hook: true, tail: [0.36, -12, 0.085, 0.26], leg: '#ffc02e', trousers: '#8c5a34', marks: [],
  },
  chick: {
    back: '#ffdb72', belly: '#fff0b6', head: '#ffdf7e', wing: '#f8c84e', tip: '#f3bb3d', tuft: '#ffd35a',
    beak: [0.16, 0.12, '#ff9226'], tail: [0.08, 10, 0.04, 0.12], leg: '#ff9a2e', marks: [],
  },
};

const made = new Map();
/** The shapes of one kind of bird: made once, used by every bird of that kind. */
function shapesOf(kind) {
  if (made.has(kind)) return made.get(kind);
  const k = KINDS[kind];
  const h = (p) => [p[0] - NECK[0], p[1] - NECK[1], p[2] - NECK[2]];
  const hip = (y) => y - HIP[1], fwd = (z) => z - HIP[2];
  const headAt = h(HEAD);

  /* the body, from the hip */
  const body = [
    { geometry: ball(1, 26, 18), matrix: place(0, hip(BODY[1]), fwd(BODY[2]), { rx: -0.42, sx: 0.265, sy: 0.265, sz: 0.335 }), color: k.back, shade: [0.82, 1.12] },
    { geometry: ball(1, 22, 16), matrix: place(0, hip(0.4), fwd(0.055), { rx: -0.5, sx: 0.232, sy: 0.23, sz: 0.27 }), color: k.belly, shade: [0.86, 1.05] },
    { geometry: ball(1, 20, 14), matrix: place(0, hip(0.6), fwd(0.05), { rx: 0.5, sx: 0.215, sy: 0.185, sz: 0.205 }), color: k.neck ?? k.back, shade: [0.9, 1.08] },
  ];
  const [tailLong, tailUp, tailWide, tailFan] = k.tail;
  for (let i = -2; i <= 2; i += 1) {
    const turn = i * tailFan;
    const rump = [i * 0.03, 0.36, -0.27];
    const out = [Math.sin(turn) * -1, Math.sin(tailUp * DEG), -Math.cos(turn) * Math.cos(tailUp * DEG)];
    const long = tailLong * (1 - Math.abs(i) * 0.07);
    body.push({
      geometry: ball(1, 12, 8),
      matrix: place(rump[0] + out[0] * long * 0.5, hip(rump[1] + out[1] * long * 0.62 - Math.abs(i) * 0.008), fwd(rump[2] + out[2] * long * 0.62), { ry: turn, rx: tailUp * DEG, sx: tailWide, sy: 0.022, sz: long * 0.62 }),
      color: i % 2 ? k.wing : k.tip, shade: [0.9, 1.1],
    });
  }
  const has = Object.fromEntries(k.marks);
  if (has.bib) body.push({ geometry: ball(1, 16, 12), matrix: place(0, hip(0.52), fwd(0.225), { rx: -0.35, sx: 0.12, sy: 0.14, sz: 0.08 }), color: has.bib });
  if (has.sheen) for (const s of [-1, 1]) body.push({ geometry: ball(1, 14, 10), matrix: place(s * 0.12, hip(0.52), fwd(0.14), { rz: s * 0.5, sx: 0.1, sy: 0.07, sz: 0.1 }), color: has.sheen, shade: [0.9, 1.1] });
  if (has.spots) {
    for (const [x, y, z] of [[-0.09, 0.42, 0.29], [0.09, 0.42, 0.29], [0, 0.35, 0.31], [-0.14, 0.33, 0.245], [0.14, 0.33, 0.245], [0, 0.49, 0.275], [-0.06, 0.27, 0.27], [0.06, 0.27, 0.27]]) {
      body.push({ geometry: ball(1, 8, 6), matrix: place(x, hip(y), fwd(z), { sx: 0.021, sy: 0.032, sz: 0.025 }), color: has.spots });
    }
  }
  if (k.trousers) for (const s of [-1, 1]) body.push({ geometry: ball(1, 14, 10), matrix: place(s * 0.105, hip(0.2), fwd(0.02), { sx: 0.092, sy: 0.13, sz: 0.1 }), color: k.trousers, shade: [0.8, 1.1] });

  /* the head, from the neck */
  const [beakLong, beakFat, beakColour] = k.beak;
  const front = headAt[2] + HEADR * 0.86, beakY = headAt[1] - 0.03;
  const head = [
    { geometry: ball(HEADR, 28, 20), matrix: place(...headAt, { sz: 0.97 }), color: k.head, shade: [0.9, 1.08] },
  ];
  if (k.hook) {
    head.push({ ...limb([[0, beakY + 0.015, front - 0.05], [0, beakY + 0.03, front + beakLong * 0.55], [0, beakY + 0.0, front + beakLong * 0.98], [0, beakY - 0.065, front + beakLong * 1.08]], beakFat, 0.014, beakColour, { along: 14, sides: 12 }) });
    head.push({ geometry: ball(1, 14, 10), matrix: place(0, beakY + 0.01, front - 0.01, { sx: 0.108, sy: 0.09, sz: 0.07 }), color: '#ffcf5a' });
  } else {
    head.push({ geometry: new THREE.ConeGeometry(beakFat, beakLong, 16), matrix: place(0, beakY + 0.012, front + beakLong / 2 - 0.02, { rx: 90 * DEG + 0.06, sz: 0.72 }), color: beakColour, shade: [1.05, 0.95] });
  }
  if (k.cap) head.push({ geometry: new THREE.SphereGeometry(HEADR * 1.03, 26, 10, 0, Math.PI * 2, 0, 1.08), matrix: place(...headAt, { rx: -0.1, sz: 0.97 }), color: k.cap, shade: [0.95, 1.08] });
  if (k.crest) {
    head.push({ geometry: new THREE.SphereGeometry(HEADR * 1.05, 26, 12, 0, Math.PI * 2, 0, 1.12), matrix: place(...headAt, { rx: -0.32, sz: 0.97 }), color: k.crest, shade: [0.92, 1.1] });
    for (const [y, z, tilt, long] of [[0.2, -0.09, -0.75, 0.17], [0.13, -0.17, -1.2, 0.16], [0.235, 0.0, -0.35, 0.13]]) {
      head.push({ geometry: new THREE.ConeGeometry(0.066, long * 1.4, 12), matrix: place(0, headAt[1] + y + 0.02, headAt[2] + z - 0.02, { rx: tilt, sx: 0.75 }), color: k.crest, shade: [0.95, 1.12] });
    }
  }
  if (k.tuft) for (const [x, tilt] of [[-0.03, 0.5], [0.0, 0], [0.03, -0.5]]) head.push({ geometry: new THREE.ConeGeometry(0.022, 0.13, 8), matrix: place(x * 1.6, headAt[1] + HEADR + 0.03, headAt[2] - 0.02, { rz: tilt }), color: k.tuft });
  for (const s of [-1, 1]) {
    if (has.cheek) head.push({ geometry: ball(1, 14, 10), matrix: on(headAt, dir(s * 62, -14), HEADR * 0.93, 0.105, 0.075, 0.03), color: has.cheek });
    if (has.mask) head.push({ geometry: ball(1, 16, 10), matrix: on(headAt, dir(s * 48, -4), HEADR * 0.9, 0.14, 0.105, 0.036), color: has.mask });
    if (has.stripe) {
      head.push({ geometry: ball(1, 16, 8), matrix: on(headAt, dir(s * 84, 9), HEADR * 0.94, 0.13, 0.03, 0.03), color: has.stripe });
    }
    if (has.cere) head.push({ geometry: ball(1, 10, 8), matrix: place(s * 0.026, beakY + 0.052, front + 0.012, { sx: 0.03, sy: 0.028, sz: 0.036 }), color: has.cere });
    // A soft pink cheek, and the smile: a small curve at the corner of the beak.
    head.push({ geometry: ball(1, 12, 8), matrix: on(headAt, dir(s * 58, -20), HEADR * 0.975, 0.036, 0.026, 0.014), color: kind === 'crow' ? '#8a6a86' : '#f7a08f' });
    head.push({ geometry: new THREE.TorusGeometry(0.045, 0.0085, 6, 12, Math.PI * 0.62), matrix: on(headAt, dir(s * 27, -15), HEADR * 1.0, 1, 1, 0.8, Math.PI + 0.6 - s * 0.25), color: kind === 'crow' ? '#c9cbd6' : '#5a3a30' });
  }
  if (has.mask) head.push({ geometry: ball(1, 16, 10), matrix: on(headAt, dir(0, -24), HEADR * 0.86, 0.13, 0.08, 0.05), color: has.mask });

  /* the bottom of the beak, from its hinge */
  const jaw = [{ geometry: new THREE.ConeGeometry(beakFat * 0.84, beakLong * (k.hook ? 0.68 : 0.86), 14), matrix: place(0, -0.02, beakLong * 0.4, { rx: 90 * DEG, sz: 0.42 }), color: new THREE.Color(beakColour).multiplyScalar(0.8) }];
  const gape = [{ geometry: ball(1, 12, 8), matrix: place(0, 0.004, beakLong * 0.3, { sx: beakFat * 0.72, sy: 0.014, sz: beakLong * 0.42 }), color: '#f2626e' }];

  /* the eyes: a pale round, a big dark middle, two sparks of light; and the same eyes shut, smiling */
  const open = [], shut = [];
  for (const s of [-1, 1]) {
    const n = dir(s * 39, 13);
    open.push({ geometry: ball(1, 18, 12), matrix: on(headAt, n, HEADR * 0.95, 0.072, 0.079, 0.03), color: k.ring ?? '#ffffff' });
    open.push({ geometry: ball(1, 18, 12), matrix: on(headAt, dir(s * 37.5, 12.5), HEADR * 0.98, 0.055, 0.063, 0.03), color: '#1b1418' });
    open.push({ geometry: ball(1, 10, 8), matrix: on(headAt, dir(s * 37.5 + 5, 18.5), HEADR * 1.085, 0.02, 0.022, 0.012), color: '#ffffff' });
    open.push({ geometry: ball(1, 8, 6), matrix: on(headAt, dir(s * 37.5 - 5, 6), HEADR * 1.085, 0.009, 0.01, 0.008), color: '#ffffff' });
    shut.push({ geometry: new THREE.TorusGeometry(0.052, 0.0125, 6, 16, Math.PI), matrix: on(headAt, dir(s * 38, 9), HEADR * 1.0, 1, 0.8, 1), color: kind === 'crow' ? '#e9eaf2' : '#2a1c1c' });
  }

  /* a wing folded along the side (from the shoulder), and the same wing open */
  const folded = [
    { geometry: ball(1, 18, 12), matrix: place(0, -0.1, -0.09, { rx: -0.42, sx: 0.05, sy: 0.15, sz: 0.24 }), color: k.wing, shade: [0.84, 1.14] },
    { geometry: ball(1, 12, 8), matrix: place(-0.004, -0.23, -0.3, { rx: -0.5, sx: 0.034, sy: 0.05, sz: 0.17 }), color: k.tip, shade: [0.9, 1.1] },
    { geometry: ball(1, 12, 8), matrix: place(-0.002, -0.17, -0.31, { rx: -0.44, sx: 0.034, sy: 0.042, sz: 0.16 }), color: k.wing, shade: [0.9, 1.1] },
  ];
  if (k.bar) {
    folded.push({ geometry: ball(1, 12, 8), matrix: place(0.02, -0.135, -0.15, { rx: 0.75, sx: 0.036, sy: 0.022, sz: 0.1 }), color: k.bar });
    if (kind === 'pigeon') folded.push({ geometry: ball(1, 12, 8), matrix: place(0.014, -0.17, -0.23, { rx: 0.75, sx: 0.036, sy: 0.02, sz: 0.09 }), color: k.bar });
  }
  const spread = [
    { geometry: ball(1, 16, 10), matrix: place(0.2, 0.006, 0.0, { ry: -0.05, sx: 0.23, sy: 0.034, sz: 0.12 }), color: k.wing, shade: [0.95, 1.1] },
    { geometry: ball(1, 12, 8), matrix: place(0.05, 0, -0.03, { sx: 0.1, sy: 0.045, sz: 0.13 }), color: k.back },
  ];
  for (let i = 0; i < 7; i += 1) {
    const a = (12 + i * 12.5) * DEG, long = 0.27 - i * 0.008, x0 = 0.31 - i * 0.045, z0 = -0.03;
    spread.push({ geometry: ball(1, 10, 6), matrix: place(x0 + Math.cos(a) * long * 0.55, -0.004 * i, z0 - Math.sin(a) * long * 0.55, { ry: a, sx: long * 0.58, sy: 0.015, sz: 0.05 }), color: i % 2 ? k.wing : k.tip });
  }
  if (k.bar) spread.push({ geometry: ball(1, 12, 6), matrix: place(0.23, 0.014, -0.07, { ry: 0.3, sx: 0.19, sy: 0.024, sz: 0.026 }), color: k.bar });

  /* two legs, from the hip */
  const legs = [];
  const thick = kind === 'eagle' ? 0.03 : 0.02;
  for (const s of [-1, 1]) {
    const x = s * 0.095;
    legs.push({ geometry: new THREE.CylinderGeometry(thick, thick * 0.85, 0.22, 8), matrix: place(x, 0.12 - HIP[1], 0.02), color: k.leg });
    for (const [ry, long] of [[0, 0.12], [0.6, 0.1], [-0.6, 0.1], [Math.PI, 0.07]]) {
      legs.push({ geometry: ball(1, 8, 6), matrix: place(x + Math.sin(ry) * long * 0.5, 0.018 - HIP[1], 0.02 + Math.cos(ry) * long * 0.5, { ry, sx: thick, sy: thick * 0.9, sz: long * 0.62 }), color: k.leg });
    }
  }

  const shapes = {};
  for (const [name, parts] of Object.entries({ body, head, jaw, gape, open, shut, folded, spread, legs })) {
    shapes[name] = mergeParts(parts);
    shapes[name].userData.kept = true;
  }
  shapes.hinge = [0, beakY - 0.004, front - 0.03];
  shapes.tip = [0, beakY - 0.005, front + beakLong * (k.hook ? 0.8 : 0.86)];
  made.set(kind, shapes);
  return shapes;
}

let feather = null, wet = null;
const featherStuff = () => (feather ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, side: THREE.DoubleSide }));
const eyeStuff = () => (wet ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0 }));

const REST = {
  x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, scale: 1,
  bow: 0,          // the body tipped forward on its legs, degrees
  nod: 0, turn: 0, tip: 0, // the head: down, to its left, tilted to one side; degrees
  stretch: 0,      // the head put forward on its neck, in bird heights
  jaw: 0,          // the beak open, 0 to 1
  fly: 0,          // 1: wings out and beating, legs tucked
  wings: 0,        // held half open and still, 0 to 1
  flutter: 0,      // small quick beats of half-open wings
  sit: 0,          // 1: down on its belly, legs away
  cling: 0,        // 1: legs forward, holding on to what is in front of it
  happy: 0,        // over a half: eyes shut, smiling
  hop: 0,          // off the ground, in bird heights
};

/** One bird, `size` metres tall. Add `bird.root` to a group and call `bird.pose` on every tick. */
export function makeBird(kind, size, seed = 1) {
  const shapes = shapesOf(kind);
  const part = (name, stuff = featherStuff()) => {
    const mesh = new THREE.Mesh(shapes[name], stuff);
    mesh.userData.kept = true;
    mesh.userData.receiveShadow = false;
    return mesh;
  };
  const root = new THREE.Group(), lean = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group(), jaw = new THREE.Group();
  root.add(lean);
  const legs = part('legs');
  legs.position.set(...HIP);
  lean.add(legs);
  torso.position.set(...HIP);
  lean.add(torso);
  torso.add(part('body'));
  const wings = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.235, 0.6 - HIP[1], 0.0 - HIP[2]);
    const shut = part('folded'), open = part('spread');
    shut.scale.x = s;
    shoulder.add(shut);
    const arm = new THREE.Group();
    arm.position.set(-s * 0.07, 0, 0);
    arm.rotation.order = 'ZYX';
    arm.add(open);
    shoulder.add(arm);
    torso.add(shoulder);
    return { s, shut, arm, open };
  });
  head.rotation.order = 'YXZ';
  head.add(part('head'));
  const eyes = part('open', eyeStuff()), smile = part('shut', eyeStuff());
  eyes.userData.castShadow = false; smile.userData.castShadow = false;
  head.add(eyes, smile);
  jaw.position.set(...shapes.hinge);
  const gape = part('gape'), under = part('jaw');
  jaw.add(under, gape);
  head.add(jaw);
  const beak = new THREE.Group();
  beak.position.set(...shapes.tip);
  head.add(beak);
  torso.add(head);

  const bird = {
    root, beak, kind, size, held: {},
    /** Give it something it can hold in its beak; `hold(name)` shows that one and hides the rest. */
    give(name, object) { object.visible = false; beak.add(object); bird.held[name] = object; return object; },
    hold(name = null) { for (const [n, o] of Object.entries(bird.held)) o.visible = n === name; },
    pose(now, how) {
      const p = { ...REST, ...how };
      root.visible = p.scale > 0.001;
      root.position.set(p.x, p.y + p.hop * size, p.z);
      root.rotation.set(0, p.yaw * DEG, 0);
      // It squashes a little as it leaves the ground and as it lands.
      const s = size * p.scale;
      root.scale.set(s, s, s);
      const breath = Math.sin(now * 2.3 + seed * 1.9);
      // In flight its back leans to the child, so both wings are seen and not one edge.
      const side = -Math.sin(p.yaw * DEG) * p.fly * 0.42;
      lean.rotation.set(p.pitch * DEG - p.fly * 0.12, 0, p.roll * DEG - side);
      lean.position.y = -p.sit * 0.13;
      torso.rotation.x = p.bow * DEG + p.fly * 0.42;
      torso.scale.set(1 + breath * 0.008 + p.sit * 0.05, 1 + breath * 0.01 - p.sit * 0.04, 1);
      legs.rotation.x = p.fly * 1.35 - p.cling * 1.15;
      legs.scale.setScalar(Math.max(0.001, 1 - p.fly * 0.4 - p.sit));
      legs.visible = p.sit < 0.8;
      const beat = Math.sin(now * Math.PI * 2 * 3.4 + seed), quick = Math.sin(now * Math.PI * 2 * 6.5 + seed);
      const out = Math.max(p.fly, p.wings, p.flutter * 0.75);
      for (const { s: w, shut, arm, open } of wings) {
        shut.visible = out < 0.28;
        arm.visible = out >= 0.28;
        const k = clamp01((out - 0.1) / 0.9);
        open.scale.set(w * mix(0.55, 1, k), mix(0.8, 1.1, k), mix(0.8, 1.1, k));
        const lift = p.fly * (0.2 + beat * 0.78) + (1 - p.fly) * (p.wings * 0.62 + p.flutter * (0.35 + quick * 0.35));
        arm.rotation.set(p.wings * (1 - p.fly) * -0.75, w * (1 - k) * 0.7, w * lift);
      }
      head.position.set(NECK[0] - HIP[0], NECK[1] - HIP[1] + p.stretch * 0.05, NECK[2] - HIP[2] + p.stretch);
      const alive = (1 - p.fly) * 1;
      head.rotation.set(
        (p.nod - p.fly * 24 - p.bow * 0.25 + alive * Math.sin(now * 1.3 + seed) * 2) * DEG,
        (p.turn + alive * Math.sin(now * 0.8 + seed * 2.1) * 5) * DEG,
        (p.tip + alive * Math.sin(now * 0.6 + seed * 3.3) * 3) * DEG,
      );
      // What it carries hangs with its near end down and forward, so it never lies across the face.
      const q = Math.max(-1, Math.min(1, (p.yaw + p.turn) / 40));
      beak.rotation.set(0, q * 0.5, q * 0.85);
      jaw.rotation.x = p.jaw * (kind === 'chick' ? 52 : 34) * DEG;
      gape.visible = p.jaw > 0.12;
      const every = 3.4 + (seed % 5) * 0.31, blink = (now + seed * 1.7) % every < 0.12;
      const closed = p.happy > 0.5 || blink;
      eyes.visible = !closed;
      smile.visible = closed;
    },
  };
  return bird;
}

/** The short way round from one heading to another. */
const turnTo = (a, b, k) => a + ((((b - a) % 360) + 540) % 360 - 180) * k;

/**
 * Where a bird is, second by second. `start` is { at: [x, y, z], yaw }; each
 * move is { t, at, yaw, long, arc, hop, tuck }: at `t` it leaves, `long` seconds
 * later it is at `at`, facing `yaw`. It turns the way it flies on the way.
 */
export function course(start, moves) {
  return (t) => {
    let from = start;
    for (const m of moves) {
      const long = m.long ?? 0.9;
      if (t < m.t) break;
      if (t >= m.t + long) { from = m; continue; }
      const u = (t - m.t) / long, k = smooth(u);
      const [x0, y0, z0] = from.at, [x1, y1, z1] = m.at;
      const far = Math.abs(x1 - x0);
      const heading = m.hop || far < 0.2 ? m.yaw : (x1 > x0 ? 68 : -68);
      const yaw = m.hop ? turnTo(from.yaw, m.yaw, smooth(u)) : u < 0.6 ? turnTo(from.yaw, heading, smooth(u / 0.25)) : turnTo(heading, m.yaw, smooth((u - 0.72) / 0.28));
      const arc = m.arc ?? (m.hop ? 0.12 : 0.2);
      // Into a hole (`tuck`): it comes to the front of it first, folds its wings, and goes in.
      const fly = m.hop ? 0 : smooth(Math.min(u / 0.14, ((m.tuck ? 0.8 : 1) - u) / 0.12));
      const deep = m.tuck ? smooth((u - 0.7) / 0.3) : k;
      return { x: mix(x0, x1, k), y: mix(y0, y1, k) + Math.sin(Math.PI * u) * arc, z: mix(z0, z1, deep), yaw, fly, flutter: m.hop ? Math.sin(Math.PI * u) * 0.8 : 0 };
    }
    return { x: from.at[0], y: from.at[1], z: from.at[2], yaw: from.yaw, fly: 0, flutter: 0 };
  };
}

/* ============================================================== the child */

const DOWN = new THREE.Vector3(0, -1, 0), V = new THREE.Vector3();
const SKIN = '#c98a5e', HAIR = '#2c1c17', INK = '#3a2414';

/** A girl in a coral frock, made like a soft toy, about 1.05 m tall before `size`. */
export function makeChild(size) {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  root.add(body);
  const legs = [-1, 1].map((s) => {
    const leg = new THREE.Group();
    leg.position.set(s * 0.066, 0.27, 0);
    leg.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.043, 0.16, 4, 10), matrix: place(0, -0.12, 0), color: SKIN, shade: [0.9, 1.02] },
      { geometry: ball(0.062, 14, 10), matrix: place(0, -0.23, 0.026, { sy: 0.62, sz: 1.45 }), color: '#7a4fb0' },
    ]));
    root.add(leg);
    return leg;
  });
  body.add(solid([
    { geometry: new THREE.CylinderGeometry(0.092, 0.228, 0.31, 28), matrix: place(0, 0.365, 0), color: '#ff7a5c', shade: [0.86, 1.05] },
    { geometry: new THREE.CylinderGeometry(0.102, 0.092, 0.09, 22), matrix: place(0, 0.553, 0), color: '#ff7a5c' },
    { geometry: ball(0.104, 18, 10), matrix: place(0, 0.588, 0, { sy: 0.42 }), color: '#ff7a5c' },
    { geometry: new THREE.CylinderGeometry(0.222, 0.233, 0.045, 28, 1, true), matrix: place(0, 0.232, 0), color: '#fff0d8' },
    { geometry: new THREE.CylinderGeometry(0.098, 0.098, 0.03, 22, 1, true), matrix: place(0, 0.515, 0), color: '#fff0d8' },
    ...[-1, 0, 1].map((i) => ({ geometry: ball(0.018, 8, 6), matrix: place(i * 0.075, 0.33, 0.185, { sz: 0.6 }), color: '#fff0d8' })),
  ]));
  head.position.set(0, 0.6, 0);
  body.add(head);
  const R = 0.2, skull = new THREE.Group();
  skull.position.y = 0.185;
  head.add(skull);
  const hair = [{ geometry: new THREE.SphereGeometry(R * 1.035, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.53), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: HAIR, shade: [0.9, 1.6] }];
  for (const s of [-1, 1]) {
    hair.push({ geometry: ball(0.075, 14, 10), matrix: place(s * 0.085, 0.115, 0.118, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: HAIR, shade: [0.95, 1.6] });
    hair.push({ geometry: ball(0.082, 16, 12), matrix: place(s * 0.232, 0.085, -0.03, { sy: 1.25, rz: s * 0.42 }), color: HAIR, shade: [0.85, 1.6] });
    hair.push({ geometry: ball(0.038, 10, 8), matrix: place(s * 0.178, 0.132, -0.02, { sx: 0.7 }), color: '#ffc928' });
  }
  const wide = R * 0.37, y = -R * 0.06, z = R * 0.88;
  skull.add(solid([
    { geometry: ball(R, 32, 24), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: SKIN, shade: [0.9, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.042, 12, 8), matrix: place(s * 0.196, -0.015, 0, { sx: 0.6 }), color: SKIN })),
    { geometry: new THREE.CylinderGeometry(0.05, 0.055, 0.07, 12), matrix: place(0, -0.175, 0), color: SKIN },
    ...hair,
    ...[-1, 1].map((s) => ({ geometry: ball(R * 0.12, 12, 8), matrix: place(s * wide * 1.72, y - R * 0.27, z - R * 0.17, { sz: 0.4 }), color: '#ef8b78' })),
    { geometry: new THREE.TorusGeometry(R * 0.2, R * 0.034, 6, 20, Math.PI), matrix: place(0, y - R * 0.3, z + R * 0.02, { rz: Math.PI }), color: '#8a2a1c' },
  ]));
  const open = new THREE.Group();
  open.add(solid([-1, 1].map((s) => ({ geometry: ball(R * 0.2, 16, 12), matrix: place(s * wide, y, z - R * 0.09, { sz: 0.55 }), color: '#ffffff' })), { cast: false }));
  const middles = solid([-1, 1].flatMap((s) => [
    { geometry: ball(R * 0.135, 14, 10), matrix: place(s * wide * 0.96, y - R * 0.015, z + R * 0.015, { sz: 0.55 }), color: '#22140e' },
    { geometry: ball(R * 0.042, 8, 6), matrix: place(s * wide * 0.96 + R * 0.045, y + R * 0.04, z + R * 0.082), color: '#ffffff' },
  ]), { cast: false });
  open.add(middles);
  const shut = solid([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(R * 0.125, R * 0.032, 6, 14, Math.PI), matrix: place(s * wide, y - R * 0.05, z + R * 0.035), color: INK })), { cast: false });
  skull.add(open, shut);

  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.118, 0.558, 0);
    shoulder.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.044, 0.07, 4, 10), matrix: place(0, -0.05, 0), color: '#ff7a5c' },
      { geometry: new THREE.CapsuleGeometry(0.034, 0.15, 4, 10), matrix: place(0, -0.175, 0), color: SKIN, shade: [0.9, 1.02] },
      { geometry: ball(0.047, 12, 10), matrix: place(0, -0.285, 0), color: SKIN },
    ]));
    body.add(shoulder);
    return shoulder;
  });

  const child = {
    root, head,
    /** An arm lifted out to the side by `out` (0 down, 1.57 level, 3 up), its hand `forward` (less than 0: behind the back). */
    arm(i, out, forward = 0) {
      V.set((i ? 1 : -1) * Math.sin(out), -Math.cos(out), forward).normalize();
      arms[i].quaternion.setFromUnitVectors(DOWN, V);
    },
    /** Stand at a place, turned, head turned and tipped; `step` is how far into a stride (0: standing). */
    stand(now, { x, y: ground, z: deep, yaw = 0, turn = 0, nod = 0, stride = 0, happy = false, hop = 0 }) {
      root.position.set(x, ground + hop, deep);
      root.rotation.y = yaw * DEG;
      root.scale.setScalar(size);
      const swing = Math.sin(now * 9) * stride;
      legs[0].rotation.x = swing * 0.6;
      legs[1].rotation.x = -swing * 0.6;
      body.position.y = Math.abs(Math.cos(now * 9)) * 0.022 * stride;
      body.rotation.z = Math.sin(now * 9) * 0.03 * stride + Math.sin(now * 1.4) * 0.008;
      head.rotation.set((nod + Math.sin(now * 1.1) * 1.2) * DEG, turn * DEG, Math.sin(now * 0.9) * 0.03);
      const closed = happy || now % 3.7 < 0.12;
      open.visible = !closed;
      shut.visible = closed;
      child.arm(0, 0.22 , -swing * 0.5);
      child.arm(1, 0.22, swing * 0.5);
    },
  };
  return child;
}


