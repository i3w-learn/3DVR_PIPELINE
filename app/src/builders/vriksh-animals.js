/**
 * The small animals of "Trees around us" (vrikshmela.js): a pair of sparrows
 * and their chicks for the peepal's nest, the nest itself, twig by twig, and a
 * calf that rests in the banyan's shade. Soft toys with big kind eyes, like
 * the girl.
 *
 *   makeBird(kind, size)   a sparrow or a chick; `bird.pose({...})` puts it in
 *                          a place and an attitude, all at once. It is made in
 *                          the way the birds of the nests lesson are.
 *   makeNest()             a round nest that `build(k)` lays twig by twig
 *   makeCalf()             a calf that walks, and lies down
 *
 * Registers nothing. A bird's own place is the ground under its feet and it
 * faces +z; it is drawn one unit tall and then sized.
 */

import { flatMaterial, mergeParts, place, rod } from './terrain.js';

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

/** A tapering limb through `points`: a neck, a tail. `r0` thick at its start, `r1` at its end. */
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
 * The two kinds needed here. `beak` is [long, fat, colour]; `tail` is [long,
 * tilt up in degrees, width of a feather, how far it fans].
 */
const KINDS = {
  sparrow: {
    back: '#b07a4c', belly: '#f3e6d2', head: '#a5714a', cap: '#a7a5a2', wing: '#8d5836', tip: '#5e3a26', bar: '#fff3df',
    beak: [0.15, 0.085, '#51453f'], tail: [0.32, -8, 0.05, 0.16], leg: '#d08c6a',
    marks: [['cheek', '#f7efe2'], ['bib', '#43342e']],
  },
  chick: {
    back: '#ffdb72', belly: '#fff0b6', head: '#ffdf7e', wing: '#f8c84e', tip: '#f3bb3d', tuft: '#ffd35a',
    beak: [0.17, 0.125, '#ff9a2e'], tail: [0.08, 10, 0.04, 0.12], leg: '#ff9a2e', marks: [],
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
    { geometry: ball(1, 20, 14), matrix: place(0, hip(0.6), fwd(0.05), { rx: 0.5, sx: 0.2, sy: 0.17, sz: 0.19 }), color: k.neck ?? k.back, shade: [0.9, 1.08] },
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
  if (has.bib) body.push({ geometry: ball(1, 16, 12), matrix: place(0, hip(0.565), fwd(0.185), { rx: -0.25, sx: 0.1, sy: 0.125, sz: 0.075 }), color: has.bib });

  /* the head, from the neck */
  const [beakLong, beakFat, beakColour] = k.beak;
  const front = headAt[2] + HEADR * 0.86, beakY = headAt[1] - 0.03;
  const head = [
    { geometry: ball(HEADR, 28, 20), matrix: place(...headAt, { sz: 0.97 }), color: k.head, shade: [0.9, 1.08] },
  ];
  head.push({ geometry: new THREE.ConeGeometry(beakFat, beakLong, 16), matrix: place(0, beakY + 0.012, front + beakLong / 2 - 0.02, { rx: 90 * DEG + 0.06, sz: 0.72 }), color: beakColour, shade: [1.05, 0.95] });
  if (k.cap) head.push({ geometry: new THREE.SphereGeometry(HEADR * 1.03, 26, 10, 0, Math.PI * 2, 0, 1.08), matrix: place(...headAt, { rx: -0.1, sz: 0.97 }), color: k.cap, shade: [0.95, 1.08] });
  if (k.tuft) for (const [x, tilt] of [[-0.03, 0.5], [0.0, 0], [0.03, -0.5]]) head.push({ geometry: new THREE.ConeGeometry(0.022, 0.13, 8), matrix: place(x * 1.6, headAt[1] + HEADR + 0.03, headAt[2] - 0.02, { rz: tilt }), color: k.tuft });
  for (const s of [-1, 1]) {
    if (has.cheek) head.push({ geometry: ball(1, 14, 10), matrix: on(headAt, dir(s * 62, -14), HEADR * 0.93, 0.105, 0.075, 0.03), color: has.cheek });
    // A soft pink cheek, and the smile: a small curve at the corner of the beak.
    head.push({ geometry: ball(1, 12, 8), matrix: on(headAt, dir(s * 58, -20), HEADR * 0.975, 0.036, 0.026, 0.014), color: '#f7a08f' });
    head.push({ geometry: new THREE.TorusGeometry(0.045, 0.0085, 6, 12, Math.PI * 0.62), matrix: on(headAt, dir(s * 27, -15), HEADR * 1.0, 1, 1, 0.8, Math.PI + 0.6 - s * 0.25), color: '#5a3a30' });
  }

  /* the bottom of the beak, from its hinge */
  const jaw = [{ geometry: new THREE.ConeGeometry(beakFat * 0.84, beakLong * 0.86, 14), matrix: place(0, -0.02, beakLong * 0.4, { rx: 90 * DEG, sz: 0.42 }), color: new THREE.Color(beakColour).multiplyScalar(0.8) }];
  const gape = [{ geometry: ball(1, 12, 8), matrix: place(0, 0.006, 0.02, { sx: beakFat * 0.72, sy: 0.012, sz: beakLong * 0.42 }), color: '#f2626e' }];

  /* the eyes: a pale round, a big dark middle, two sparks of light; and the same eyes shut, smiling */
  const open = [], shut = [];
  for (const s of [-1, 1]) {
    const n = dir(s * 39, 13);
    open.push({ geometry: ball(1, 18, 12), matrix: on(headAt, n, HEADR * 0.95, 0.072, 0.079, 0.03), color: '#ffffff' });
    open.push({ geometry: ball(1, 18, 12), matrix: on(headAt, dir(s * 37.5, 12.5), HEADR * 0.98, 0.055, 0.063, 0.03), color: '#1b1418' });
    open.push({ geometry: ball(1, 10, 8), matrix: on(headAt, dir(s * 37.5 + 5, 18.5), HEADR * 1.085, 0.02, 0.022, 0.012), color: '#ffffff' });
    open.push({ geometry: ball(1, 8, 6), matrix: on(headAt, dir(s * 37.5 - 5, 6), HEADR * 1.085, 0.009, 0.01, 0.008), color: '#ffffff' });
    shut.push({ geometry: new THREE.TorusGeometry(0.052, 0.0125, 6, 16, Math.PI), matrix: on(headAt, dir(s * 38, 9), HEADR * 1.0, 1, 0.8, 1), color: '#2a1c1c' });
  }

  /* a wing folded along the side (from the shoulder), and the same wing open */
  const folded = [
    { geometry: ball(1, 18, 12), matrix: place(0, -0.1, -0.09, { rx: -0.42, sx: 0.05, sy: 0.15, sz: 0.24 }), color: k.wing, shade: [0.84, 1.14] },
    { geometry: ball(1, 12, 8), matrix: place(-0.004, -0.23, -0.3, { rx: -0.5, sx: 0.034, sy: 0.05, sz: 0.17 }), color: k.tip, shade: [0.9, 1.1] },
    { geometry: ball(1, 12, 8), matrix: place(-0.002, -0.17, -0.31, { rx: -0.44, sx: 0.034, sy: 0.042, sz: 0.16 }), color: k.wing, shade: [0.9, 1.1] },
  ];
  if (k.bar) {
    folded.push({ geometry: ball(1, 12, 8), matrix: place(0.02, -0.135, -0.15, { rx: 0.75, sx: 0.036, sy: 0.022, sz: 0.1 }), color: k.bar });
  }
  const spread = [
    { geometry: ball(1, 16, 10), matrix: place(0.2, 0.006, 0.0, { ry: -0.05, sx: 0.23, sy: 0.034, sz: 0.12 }), color: k.wing, shade: [0.95, 1.1] },
    { geometry: ball(1, 12, 8), matrix: place(0.05, 0, -0.03, { sx: 0.1, sy: 0.045, sz: 0.13 }), color: k.back },
  ];
  for (let i = 0; i < 7; i += 1) {
    const a = (12 + i * 12.5) * DEG, long = 0.32 - i * 0.012, x0 = 0.31 - i * 0.045, z0 = -0.03;
    spread.push({ geometry: ball(1, 10, 6), matrix: place(x0 + Math.cos(a) * long * 0.55, -0.004 * i, z0 - Math.sin(a) * long * 0.55, { ry: a, sx: long * 0.58, sy: 0.015, sz: 0.05 }), color: i % 2 ? k.wing : k.tip });
  }
  if (k.bar) spread.push({ geometry: ball(1, 12, 6), matrix: place(0.23, 0.014, -0.07, { ry: 0.3, sx: 0.19, sy: 0.024, sz: 0.026 }), color: k.bar });

  /* two legs, from the hip */
  const legs = [];
  const thick = 0.02;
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
  shapes.tip = [0, beakY - 0.005, front + beakLong * 0.86];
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
        open.scale.set(w * mix(0.55, 1.12, k), mix(0.8, 1.1, k), mix(0.8, 1.1, k));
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
      jaw.rotation.x = p.jaw * 34 * DEG;
      gape.visible = p.jaw > 0.12;
      const every = 3.4 + (seed % 5) * 0.31, blink = (now + seed * 1.7) % every < 0.12;
      const closed = p.happy > 0.5 || blink;
      eyes.visible = !closed;
      smile.visible = closed;
    },
  };
  return bird;
}


/* ================================================================ the nest */

export const TWIGS = 120;
/** A round nest, 1 across, its foot at 0 0 0. `build(k)` lays its twigs one after another: 0 none, 1 all. */
export function makeNest() {
  const group = new THREE.Group();
  const stuff = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0125, 0.0165, 1, 5), stuff, TWIGS);
  mesh.frustumCulled = false;
  mesh.userData.castShadow = true;
  const noise = (i, salt) => { const n = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return n - Math.floor(n); };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), a = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), tint = new THREE.Color();
  const twigs = Array.from({ length: TWIGS }, (_, i) => {
    // From the bottom of the bowl to its rim, each lying along the round and a little across it.
    const k = i / (TWIGS - 1), y = 0.04 + 0.32 * k ** 1.15, r = 0.23 + 0.25 * Math.sin((k * 0.86 + 0.08) * Math.PI * 0.55) + 0.025 * noise(i, 1), turn = i * 2.39996;
    mesh.setColorAt(i, tint.set(['#a9743c', '#8a5a2c', '#c4935a', '#9b6a38'][i % 4]));
    const long = 0.34 + 0.2 * noise(i, 2);
    a.set(Math.cos(turn) * r, y, Math.sin(turn) * r);
    d.set(-Math.sin(turn) + Math.cos(turn) * 0.35 * (noise(i, 3) - 0.5), 0.55 * (noise(i, 4) - 0.5), Math.cos(turn) + Math.sin(turn) * 0.35 * (noise(i, 5) - 0.5)).normalize();
    return { at: a.clone(), turn: new THREE.Quaternion().setFromUnitVectors(UP, d), long };
  });
  // The soft inside, which hides what is behind it.
  const bowl = solid([{ geometry: new THREE.SphereGeometry(0.44, 24, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), matrix: place(0, 0.34, 0, { sy: 0.72 }), color: '#8f6334', shade: [0.8, 1] }]);
  group.add(mesh, bowl);
  return {
    group,
    build(k) {
      const laid = k * TWIGS * 1.04;
      bowl.visible = k > 0.02;
      const b = clamp01(k * 1.25);
      bowl.scale.set(0.55 + 0.42 * b, Math.max(0.05, b), 0.55 + 0.42 * b);
      twigs.forEach((t, i) => {
        const u = clamp01((laid - i) / 4);
        a.copy(t.at); a.y += 0.16 * (1 - u);
        m.compose(a, q.copy(t.turn), u > 0 ? s.set(1, t.long * smooth(u) + 0.0001, 1) : s.set(0.0001, 0.0001, 0.0001));
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
/** One twig to carry in a beak, across it. */
export const makeTwig = (long = 0.5) => solid([rod([-long / 2, 0, 0], [long / 2, 0.02, 0.02], 0.018, '#8a5a2c', 6), rod([long * 0.15, 0, 0], [long * 0.32, 0.09, 0.02], 0.012, '#8a5a2c', 5)]);

/* ================================================================ the calf */

/** A small brown and white calf, facing +x, about 0.62 tall and 0.75 long when it stands. */
export function makeCalf() {
  const group = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  const COAT = '#c98a52', WHITE = '#fff6e8', DARK = '#5b3a26';
  group.add(body);
  body.add(solid([
    { geometry: ball(1, 26, 18), matrix: place(0, 0, 0, { sx: 0.3, sy: 0.165, sz: 0.165 }), color: COAT, shade: [0.84, 1.1] },
    { geometry: ball(1, 18, 12), matrix: place(-0.08, 0.03, 0.045, { sx: 0.12, sy: 0.115, sz: 0.128 }), color: WHITE },
    { geometry: ball(1, 18, 12), matrix: place(0.02, -0.055, 0, { sx: 0.24, sy: 0.12, sz: 0.145 }), color: WHITE, shade: [0.88, 1] },
    limb([[0.2, 0.05, 0], [0.29, 0.14, 0.01], [0.34, 0.22, 0.02]], 0.105, 0.085, COAT),
  ]));
  const tail = new THREE.Group();
  tail.position.set(-0.28, 0.07, 0);
  tail.add(solid([limb([[0, 0, 0], [-0.07, -0.05, 0], [-0.085, -0.2, 0]], 0.02, 0.013, COAT), { geometry: ball(0.034, 10, 8), matrix: place(-0.087, -0.225, 0, { sy: 1.5 }), color: DARK }]));
  body.add(tail);
  // Its head is turned to the child who looks at the picture.
  head.position.set(0.36, 0.26, 0.03);
  body.add(head);
  head.add(solid([
    { geometry: ball(0.118, 26, 18), matrix: place(0, 0, 0, { sy: 1.05 }), color: COAT, shade: [0.9, 1.08] },
    { geometry: ball(1, 18, 12), matrix: place(0, 0.03, 0.048, { sx: 0.045, sy: 0.1, sz: 0.078 }), color: WHITE },
    { geometry: ball(1, 22, 14), matrix: place(0, -0.062, 0.088, { sx: 0.086, sy: 0.062, sz: 0.066 }), color: '#ffd9c4', shade: [0.92, 1.05] },
    ...[-1, 1].flatMap((s) => [
      { geometry: ball(1, 14, 10), matrix: place(s * 0.142, 0.045, -0.01, { rz: s * -0.25, sx: 0.07, sy: 0.034, sz: 0.022 }), color: COAT },
      { geometry: ball(1, 12, 8), matrix: place(s * 0.145, 0.043, 0.006, { rz: s * -0.25, sx: 0.048, sy: 0.02, sz: 0.014 }), color: '#ffc4b0' },
      { geometry: ball(1, 8, 6), matrix: place(s * 0.034, -0.045, 0.15, { sx: 0.01, sy: 0.014, sz: 0.008 }), color: '#a0604c' },
      { geometry: new THREE.ConeGeometry(0.016, 0.04, 8), matrix: place(s * 0.06, 0.128, 0, { rz: -s * 0.35 }), color: '#f1dfc0' },
    ]),
    { geometry: ball(1, 14, 10), matrix: place(0, 0.122, 0.018, { sx: 0.045, sy: 0.03, sz: 0.045 }), color: DARK },
    { geometry: new THREE.TorusGeometry(0.036, 0.0065, 6, 16, Math.PI), matrix: place(0, -0.072, 0.147, { rz: Math.PI, rx: 0.2 }), color: '#8a4a3a' },
  ]));
  const open = solid([-1, 1].flatMap((s) => [
    { geometry: ball(1, 16, 12), matrix: place(s * 0.062, 0.02, 0.092, { sx: 0.026, sy: 0.031, sz: 0.017 }), color: '#23150f' },
    { geometry: ball(1, 8, 6), matrix: place(s * 0.062 + 0.009, 0.032, 0.107, { sx: 0.0085, sy: 0.0085, sz: 0.006 }), color: '#ffffff' },
  ]), { cast: false });
  const shut = solid([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.024, 0.006, 6, 14, Math.PI), matrix: place(s * 0.062, 0.012, 0.108, { ry: s * 0.4 }), color: '#3a2414' })), { cast: false });
  head.add(open, shut);
  const legs = [[0.19, 1], [0.15, -1], [-0.2, 1], [-0.16, -1]].map(([x, s], i) => {
    const hip = new THREE.Group();
    hip.position.set(x, -0.06, s * 0.085);
    hip.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.036, 0.2, 4, 10), matrix: place(0, -0.13, 0), color: COAT, shade: [0.95, 1.02] },
      { geometry: new THREE.CylinderGeometry(0.037, 0.043, 0.05, 12), matrix: place(0, -0.262, 0), color: DARK },
    ]));
    body.add(hip);
    return { hip, i };
  });
  return {
    group, head,
    /** `gone` metres walked, `much` 1 while it walks; `down` 1 when it lies; `happy`: its eyes smile. */
    pose(T, { gone = 0, much = 0, down = 0, happy = false }) {
      const d = smooth(down);
      body.position.y = mix(0.345, 0.15, d) + 0.004 * Math.sin(T * 1.8);
      legs.forEach(({ hip, i }) => {
        hip.rotation.z = Math.sin(gone * 13 + (i % 3 ? Math.PI : 0)) * 0.42 * much + d * (i < 2 ? 1.5 : 1.42);
        hip.position.y = -0.06 - 0.03 * d;
      });
      tail.rotation.z = 0.15 * Math.sin(T * 2.1) - 0.5 * d;
      tail.rotation.x = 0.3 * Math.sin(T * 1.6);
      head.rotation.set(0.05 + 0.04 * Math.sin(T * 1.1), 0.1 * Math.sin(T * 0.7), 0.05 * Math.sin(T * 0.9));
      const closed = happy || (T + 1) % 4.1 < 0.13;
      open.visible = !closed; shut.visible = closed;
    },
  };
}
