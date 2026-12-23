/**
 * The counting garden of "गिनती 1 से 20" (tools/build/ginti.js): flowers that
 * come up and open one by one as the class counts them.
 *
 *   phoolterrace  the terrace the flowers grow on and the stand the number
 *                 is on, of baked earth as a flowerpot is: four long steps
 *                 one behind and above the other, a wall behind the top
 *                 step, and only a lip of grass along each top edge
 *   countblooms   the twenty flowers, five to a step and a kind to a step,
 *                 and what happens to them: on each step of the lesson one
 *                 more pushes up out of the grass and opens. For "Hello
 *                 kids!" it shows the four kinds instead, big, and the scent
 *                 of one; at the end every flower sways, petals fall and
 *                 butterflies go up
 *   nameplate     the cream plate on the stand, on which the number's Hindi
 *                 name is written: one letter size and one line for all
 *
 * ## Why they are made here and not downloaded
 *
 * A flower that is counted has to be a flower at a glance, the same as its
 * four neighbours, and it has to OPEN: the lesson is "the flowers bloom one
 * by one". A model of a rose is a small dark knot at three metres and does
 * not move. These are drawn the way a picture book draws a flower: a round
 * head of plain petals turned to face the child, on a short stem with two
 * leaves. Each petal is hinged at the middle of the flower, so a bud is the
 * same flower with its petals folded shut.
 *
 * ## One more each time
 *
 * `counts` says how many flowers are open at the end of each step of the
 * lesson, in step order. The flowers that were open before a step began
 * stand there from its first moment; the new one comes up as the voice
 * comes to its number (`sprout`, `open`, in seconds into the step), swells a
 * little with a warm light behind it, and settles. Nothing is pointed at
 * with a ring or an arrow: the newest flower is the one that moves and the
 * one in the light. A butterfly never sits on the flower that is being
 * counted: at ten and at twenty it comes to the number.
 *
 * Everything is worked out from the step and the seconds into it
 * (lesson-seconds.js): the same on every headset, still on Pause, and right
 * if the teacher goes back a step.
 *
 * All of it is drawn here and downloads nothing but the app's own Hindi face.
 */

import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { BED, BED_BACK, BED_WIDE, FLOWER, FLOWERS, KINDS, STAND, flowerAt, tierFront, tierTop } from './phool-plan.js';
import { seeded } from './random.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Out past its place and back, as a thing that pops open does. */
const pop = (k) => { const c = clamp01(k); return c < 1 ? 1 - Math.pow(1 - c, 3) * Math.cos(c * 7.5) : 1; };
const mix = (a, b, k) => a + (b - a) * k;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);

/** Where the child's eyes are: a flower's face is turned part of the way towards them. */
const EYE_HEIGHT = 1.25;

/** A matt skin that takes its colours from the corners of what it covers. */
const skin = (roughness = 0.9) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0, side: THREE.DoubleSide });

/** Nothing here throws or takes a shadow: thin petals shadowing one another are blotches, not shade. */
const quiet = (object) => {
  object.traverse((one) => { one.castShadow = false; one.receiveShadow = false; one.userData.castShadow = false; one.userData.receiveShadow = false; });
  return object;
};

const move = (x, y, z, { rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s } = {}) => new THREE.Matrix4().compose(
  V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));

/**
 * A sheet: `nu` by `nv` squares, each corner put where `where(u, v, point)`
 * says (u and v from 0 to 1) and painted what `paint(u, v, colour)` says.
 */
function sheet(nu, nv, where, paint) {
  const positions = [], colours = [], indices = [];
  const p = new THREE.Vector3(), c = new THREE.Color();
  for (let j = 0; j <= nv; j += 1) {
    for (let i = 0; i <= nu; i += 1) {
      where(i / nu, j / nv, p);
      paint(i / nu, j / nv, c);
      positions.push(p.x, p.y, p.z);
      colours.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < nv; j += 1) {
    for (let i = 0; i < nu; i += 1) {
      const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1;
      indices.push(a, b, d, b, e, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/**
 * Several pieces as one geometry. A piece that names a `color` is painted
 * that colour all over, darker at its foot and lighter at its head if it
 * gives a `shade`; a piece that does not has its own colours already.
 */
function join(pieces) {
  const ready = [];
  let total = 0;
  for (const { geometry, matrix, color, shade } of pieces) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const p = g.getAttribute('position');
    if (color !== undefined) {
      const c = new THREE.Color(color);
      const out = new Float32Array(p.count * 3);
      g.computeBoundingBox();
      const low = g.boundingBox.min.y, span = Math.max(1e-6, g.boundingBox.max.y - low);
      const [dark, light] = shade ?? [1, 1];
      for (let i = 0; i < p.count; i += 1) {
        const k = dark + (light - dark) * ((p.getY(i) - low) / span);
        out.set([c.r * k, c.g * k, c.b * k], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(out, 3));
    }
    if (matrix) g.applyMatrix4(matrix);
    ready.push(g);
    total += p.count;
  }
  const position = new Float32Array(total * 3), normal = new Float32Array(total * 3), colour = new Float32Array(total * 3);
  let offset = 0;
  for (const g of ready) {
    position.set(g.getAttribute('position').array, offset * 3);
    normal.set(g.getAttribute('normal').array, offset * 3);
    colour.set(g.getAttribute('color').array, offset * 3);
    offset += g.getAttribute('position').count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  out.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  out.computeBoundingSphere();
  return out;
}

/** A round rod along a curve, as thick at each place as `radius` says (0 at the curve's start, 1 at its end). */
function rodAlong(curve, radius, { sides = 6, steps = 10 } = {}) {
  const frames = curve.computeFrenetFrames(steps, false);
  const positions = [], normals = [], indices = [];
  for (let i = 0; i <= steps; i += 1) {
    const u = i / steps, c = curve.getPointAt(u), r = typeof radius === 'function' ? radius(u) : radius;
    const N = frames.normals[i], B = frames.binormals[i];
    for (let j = 0; j <= sides; j += 1) {
      const a = (j / sides) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const nx = N.x * ca + B.x * sa, ny = N.y * ca + B.y * sa, nz = N.z * ca + B.z * sa;
      positions.push(c.x + r * nx, c.y + r * ny, c.z + r * nz);
      normals.push(nx, ny, nz);
    }
  }
  for (let i = 0; i < steps; i += 1) {
    for (let j = 0; j < sides; j += 1) {
      const a = i * (sides + 1) + j, b = a + 1, d = a + sides + 1, e = d + 1;
      indices.push(a, b, d, b, e, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setIndex(indices);
  return g;
}

function clear(el, names) {
  for (const name of names) {
    const one = el.getObject3D(name);
    if (!one) continue;
    one.traverse?.((part) => { part.geometry?.dispose(); part.material?.map?.dispose?.(); part.material?.dispose?.(); });
    el.removeObject3D(name);
  }
}

/* ----------------------------------------------------------- the terrace -- */

const GRASS = { main: '#45a528', dark: '#2f8a1a', light: '#62c23c' };
/** Baked earth, as a flowerpot is: the face of a step, its foot in shade, its rim, and the line of shade under the rim. */
const EARTH = { face: '#9c4f30', foot: '#7a391f', rim: '#b8683f', line: '#632813' };

/**
 * The grass along the top of one block: a strip on top, a scalloped lip that
 * hangs a little over the front, and short blades standing along the edge.
 * `x` is the block's middle, `wide` its width, `top` its height, `front` its
 * front face and `deep` how far back its top goes.
 */
function turfPieces({ x, wide, top, front, deep, random, blades = 80, turn = 0 }) {
  const pieces = [];
  const main = new THREE.Color(GRASS.main), dark = new THREE.Color(GRASS.dark), light = new THREE.Color(GRASS.light);
  const LIP = 0.034;
  // The grass on top.
  pieces.push({
    geometry: sheet(20, 3,
      (u, v, p) => p.set(x + (u - 0.5) * wide, top + 0.014, front + LIP - v * (deep + LIP - 0.004)),
      (u, v, c) => c.copy(main).lerp(dark, v * 0.5).multiplyScalar(1 + 0.05 * Math.sin(u * 37 + turn))),
  });
  // The lip that hangs over the front, scalloped as a cloth edge is.
  const scallops = Math.max(24, Math.round(wide * 70));
  pieces.push({
    geometry: sheet(scallops, 3,
      (u, v, p) => {
        const along = (u - 0.5) * wide;
        const hang = 0.03 + 0.03 * Math.abs(Math.sin(along * 14 + turn * 1.9)) + 0.012 * Math.abs(Math.sin(along * 41 + turn));
        p.set(x + along, top + 0.014 - v * hang, front + LIP + 0.01 * Math.sin(v * Math.PI));
      },
      (u, v, c) => c.copy(light).lerp(main, v * 0.9)),
  });
  // Short grass standing along the edge.
  const greens = [light, main, dark];
  for (let i = 0; i < blades; i += 1) {
    const bx = x + (random() - 0.5) * wide, bz = front + LIP - random() * Math.min(deep, 0.1);
    const tall = 0.025 + random() * 0.04, lean = (random() - 0.5) * 0.6, half = 0.008 + random() * 0.006;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-half, 0, 0, half, 0, 0, lean * tall, tall, 0], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.4, 0.9, 0, 0.4, 0.9, 0, 0.4, 0.9], 3));
    const c = greens[Math.floor(random() * 3)], tip = c.clone().multiplyScalar(1.12);
    g.setAttribute('color', new THREE.Float32BufferAttribute([c.r, c.g, c.b, c.r, c.g, c.b, tip.r, tip.g, tip.b], 3));
    pieces.push({ geometry: g, matrix: move(bx, top + 0.012, bz) });
  }
  return pieces;
}

/**
 * One block of baked earth, standing on the floor: its body, the face the
 * child sees between `foot` and `top` (in shade at its foot, in the light at
 * its top), a rim along its top edge as a flowerpot has, and the line of
 * shade under the rim.
 */
function earthPieces({ x, wide, top, foot, front, deep }) {
  const face = new THREE.Color(EARTH.face), low = new THREE.Color(EARTH.foot);
  const RIM = 0.085;
  return [
    { geometry: new THREE.BoxGeometry(wide, top, deep), matrix: move(x, top / 2, front - deep / 2), color: EARTH.face, shade: [0.9, 1] },
    {
      geometry: sheet(12, 6,
        (u, v, p) => p.set(x + (u - 0.5) * wide, foot + v * (top - foot), front + 0.002),
        (u, v, c) => c.copy(low).lerp(face, smooth(v * 1.5)).multiplyScalar(1 + 0.025 * Math.sin(u * 31 + v * 9 + top * 7))),
    },
    { geometry: new THREE.BoxGeometry(wide + 0.03, RIM, 0.03), matrix: move(x, top - RIM / 2, front + 0.012), color: EARTH.rim, shade: [0.94, 1.05] },
    { geometry: new THREE.BoxGeometry(wide + 0.004, 0.014, 0.012), matrix: move(x, top - RIM - 0.007, front + 0.004), color: EARTH.line },
  ];
}

/**
 * The terrace and the number's stand, as one thing of baked earth: four long
 * steps one behind and above the other, a wall behind the top step so that
 * every row of flowers has the same earth behind it, and at the right a
 * block the number stands on. Only the edge of each top is grass: the
 * flowers are the colour here, and the earth is what they are seen against.
 */
AFRAME.registerComponent('phoolterrace', {
  schema: {
    seed: { type: 'number', default: 7 },
  },

  init() {
    const random = seeded(this.data.seed);
    const pieces = [];
    // The four steps, and the wall behind the last (row BED.tiers).
    for (let row = 0; row <= BED.tiers; row += 1) {
      const top = tierTop(row), front = tierFront(row);
      pieces.push(...earthPieces({ x: BED.x, wide: BED_WIDE, top, foot: row ? tierTop(row - 1) : 0, front, deep: front - BED_BACK }));
      pieces.push(...turfPieces({ x: BED.x, wide: BED_WIDE + 0.05, top, front, deep: row === BED.tiers ? BED.back : BED.step, random, turn: row }));
    }
    // The stand the number is on.
    pieces.push(...earthPieces({ x: STAND.x, wide: STAND.wide, top: STAND.tall, foot: 0, front: BED.front, deep: STAND.deep }));
    pieces.push(...turfPieces({ x: STAND.x, wide: STAND.wide + 0.04, top: STAND.tall, front: BED.front, deep: STAND.deep, random, blades: 30, turn: 9 }));
    const mesh = new THREE.Mesh(join(pieces), skin(0.95));
    this.el.setObject3D('mesh', quiet(mesh));
  },

  remove() { clear(this.el, ['mesh']); },
});

/* -------------------------------------------------------------- a flower -- */

const GREEN = { stem: '#3f9f34', leaf: '#4fb03b', vein: '#2f8526' };

/** How wide a petal is at each place along it (0 at its foot, 1 at its tip), as a share of its widest. */
const PROFILE = {
  round: (v) => Math.pow(Math.sin(Math.PI * (0.14 + 0.86 * v)), 0.62),
  daisy: (v) => Math.pow(Math.sin(Math.PI * (0.1 + 0.9 * v)), 0.5),
  star: (v) => Math.pow(Math.sin(Math.PI * (0.16 + 0.84 * Math.pow(v, 0.8))), 1.25),
};

/**
 * One petal: lying in the flower's face, pointing up (+y) from its hinge at
 * 0 0 0, a little cupped. `foot` and `long` are shares of the flower's radius.
 */
function petalGeometry({ profile, foot, long, wide, cup = 0.1 }, kind, radius, bright = 1) {
  const deep = new THREE.Color(kind.deep), main = new THREE.Color(kind.petal), tip = new THREE.Color(kind.tip);
  const width = PROFILE[profile];
  return sheet(6, 7,
    (u, v, p) => {
      const x = (u - 0.5) * wide * width(v) * radius;
      p.set(x, (foot + v * long) * radius, (cup * long * v * v) * radius + (0.9 * x * x) / (wide * radius));
    },
    (u, v, c) => {
      c.copy(deep).lerp(main, smooth(v * 1.7)).lerp(tip, smooth((v - 0.6) / 0.4) * 0.4);
      c.multiplyScalar(bright * (1 - 0.1 * Math.pow(Math.abs(2 * u - 1), 2)));
    });
}

/**
 * The petals of one kind of flower: each ring's petal shape, and where each
 * petal is (its angle round the face, which ring it is in).
 */
function petalsOf(kind, radius) {
  const rings = {
    round: [{ n: kind.petals, profile: 'round', foot: 0.1, long: 0.9, wide: 0.82, cup: 0.1 }],
    daisy: [{ n: kind.petals, profile: 'daisy', foot: 0.14, long: 0.86, wide: 0.5, cup: 0.08 }],
    star: [{ n: kind.petals, profile: 'star', foot: 0.08, long: 0.92, wide: 0.78, cup: 0.12 }],
    pompom: [
      { n: kind.petals, profile: 'round', foot: 0.22, long: 0.78, wide: 0.46, cup: 0.06 },
      { n: 9, profile: 'round', foot: 0.1, long: 0.62, wide: 0.42, cup: 0.2, lift: 0.07, turn: 0.5, bright: 1.1 },
    ],
  }[kind.shape];
  const petals = [];
  rings.forEach((ring, r) => {
    const geometry = petalGeometry(ring, kind, radius, ring.bright ?? 1);
    for (let j = 0; j < ring.n; j += 1) {
      petals.push({ geometry, angle: ((j + (ring.turn ?? 0)) / ring.n) * Math.PI * 2, lift: (ring.lift ?? 0) * radius, ring: r });
    }
  });
  return petals;
}

/** The middle of a flower: a low dome. */
function centreGeometry(kind, radius) {
  const share = kind.shape === 'pompom' ? 0.2 : kind.shape === 'daisy' ? 0.3 : 0.26;
  const g = new THREE.SphereGeometry(share * radius, 14, 8);
  g.applyMatrix4(move(0, 0, 0.05 * radius, { sz: 0.5 }));
  return { geometry: g, color: kind.centre, shade: [0.86, 1.08] };
}

/** How far the middle of a stem leans to one side: the same for every flower, opening or open. */
const BEND = 0.012;

/** The stem and its two leaves, standing at 0 0 0. `bend` is how far its middle leans to one side. */
function stemPieces(bend = BEND) {
  const H = FLOWER.stem;
  const curve = new THREE.CatmullRomCurve3([V(0, 0, 0), V(bend, H * 0.5, 0), V(0, H, 0.02)], false, 'centripetal');
  const pieces = [{ geometry: rodAlong(curve, (u) => mix(0.016, 0.011, u)), color: GREEN.stem, shade: [0.85, 1.05] }];
  const leaf = new THREE.Color(GREEN.leaf), vein = new THREE.Color(GREEN.vein);
  const LONG = 0.15, WIDE = 0.085;
  for (const side of [-1, 1]) {
    const g = sheet(4, 6,
      (u, v, p) => {
        const w = WIDE * Math.pow(Math.sin(Math.PI * (0.06 + 0.94 * v)), 0.75);
        p.set(v * LONG, (u - 0.5) * w, 0.012 * Math.sin(v * Math.PI) - 0.25 * Math.pow((u - 0.5) * w, 2) / WIDE);
      },
      (u, v, c) => c.copy(leaf).lerp(vein, Math.pow(1 - Math.abs(2 * u - 1), 6) * 0.55).multiplyScalar(0.92 + 0.16 * v));
    const at = side < 0 ? 0.3 : 0.44;
    pieces.push({ geometry: g, matrix: move(bend * at * 1.6 * (1 - at), H * at, 0.012, { rz: side < 0 ? Math.PI - 0.62 : 0.62 }) });
  }
  return pieces;
}

/** How far a flower on step `row` tips its face up (or down) to look at the child. */
function tiltOf(row) {
  const { y, z } = flowerAt(row * BED.per);
  const up = Math.atan2(EYE_HEIGHT - (y + FLOWER.stem), -z + 0.2);
  // Part of the way: a face turned right at the child from below is seen from under its chin.
  return -up * 0.55;
}

/** Where a flower's head is on its stem, in the flower's own frame. */
const HEAD_AT = V(0, FLOWER.stem, 0.03);

/** A whole flower, open, as one piece: for a flower that has finished opening. */
function openFlowerGeometry(kind, row, roll) {
  const R = FLOWER.head;
  const head = move(HEAD_AT.x, HEAD_AT.y, HEAD_AT.z, { rx: tiltOf(row) }).multiply(move(0, 0, 0, { rz: roll }));
  const pieces = stemPieces();
  for (const petal of petalsOf(kind, R)) {
    pieces.push({ geometry: petal.geometry, matrix: head.clone().multiply(move(0, 0, petal.lift, { rz: petal.angle })) });
  }
  const centre = centreGeometry(kind, R);
  pieces.push({ ...centre, matrix: head.clone() });
  return join(pieces);
}

/**
 * A flower that can open: its stem is one piece and each petal is its own,
 * hinged at the middle of the head. One of these is enough for each kind:
 * only the newest flower is ever opening.
 */
function buildRig(kind, row, paint) {
  const R = FLOWER.head;
  const rig = new THREE.Group();
  const stem = new THREE.Mesh(join(stemPieces()), paint);
  rig.add(stem);
  const head = new THREE.Group();
  head.position.copy(HEAD_AT);
  rig.add(head);
  const centre = centreGeometry(kind, R);
  head.add(new THREE.Mesh(join([centre]), paint));
  const hinges = [];
  const shared = new Map();
  for (const petal of petalsOf(kind, R)) {
    if (!shared.has(petal.geometry)) shared.set(petal.geometry, join([{ geometry: petal.geometry }]));
    const turn = new THREE.Group();
    turn.rotation.z = petal.angle;
    turn.position.z = petal.lift;
    const mesh = new THREE.Mesh(shared.get(petal.geometry), paint);
    turn.add(mesh);
    head.add(turn);
    hinges.push({ mesh, ring: petal.ring });
  }
  rig.userData = { stem, head, hinges, tilt: tiltOf(row) };
  rig.visible = false;
  return quiet(rig);
}

/**
 * How a flower that is opening looks `t` seconds after it began to come up.
 * `opens` is when its petals let go; `roll` is how far its head is turned
 * about its own middle.
 */
function poseRig(rig, t, opens, roll = 0) {
  const { stem, head, hinges, tilt } = rig.userData;
  const up = smooth(t / Math.max(0.2, opens - 0.08));
  const o = (t - opens) / 0.5;
  const open = pop(o);
  stem.scale.set(mix(0.5, 1, up), Math.max(0.001, up), mix(0.5, 1, up));
  head.position.set(HEAD_AT.x, HEAD_AT.y * up, HEAD_AT.z);
  // A bud looks up at the sky; opening, the flower turns its face to the child.
  head.rotation.x = mix(-1.15, tilt, smooth(o * 1.15));
  head.rotation.z = roll;
  head.scale.setScalar(mix(0.42, 1, open) * mix(0.35, 1, up));
  for (const hinge of hinges) hinge.mesh.rotation.x = mix(hinge.ring ? 1.42 : 1.3, 0, open);
  // Open, it shivers once.
  const after = t - opens - 0.42;
  const shiver = after > 0 ? Math.sin(after * 11) * Math.exp(-after * 4.2) * 0.07 : 0;
  return 1 + shiver;
}

/* ------------------------------------------------------------- a visitor -- */

/**
 * A butterfly, seen as a picture book shows one: its wings spread flat
 * towards the child, its head up. `span` is how wide it is from wing tip to
 * wing tip.
 */
function buildButterfly(colour, rim, span = 0.3) {
  const main = new THREE.Color(colour), dark = new THREE.Color(rim), pale = new THREE.Color('#fff3b8');
  const s = span / 0.27;
  // One lobe of a wing: an oval about `cx cy`, turned by `turn`; yellow by the body, its colour further out, a dark edge.
  const lobe = (cx, cy, rx, ry, turn) => {
    const ct = Math.cos(turn), st = Math.sin(turn);
    return sheet(18, 5,
      (u, v, p) => {
        const x = rx * v * Math.cos(u * Math.PI * 2), y = ry * v * Math.sin(u * Math.PI * 2);
        p.set((cx + x * ct - y * st) * s, (cy + x * st + y * ct) * s, 0);
      },
      (u, v, c) => {
        const x = rx * v * Math.cos(u * Math.PI * 2), y = ry * v * Math.sin(u * Math.PI * 2);
        const far = Math.hypot(cx + x * ct - y * st, cy + x * st + y * ct) / 0.13;
        c.copy(pale).lerp(main, smooth(far * 1.5));
        if (v > 0.84) c.lerp(dark, 0.9);
      });
  };
  const wing = join([{ geometry: lobe(0.066, 0.046, 0.07, 0.046, 0.62) }, { geometry: lobe(0.05, -0.04, 0.05, 0.036, -0.55) }]);
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const group = new THREE.Group();
  const right = new THREE.Mesh(wing, paint), left = new THREE.Mesh(wing, paint);
  left.scale.x = -1;
  const ink = new THREE.MeshBasicMaterial({ color: '#3a2a22' });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.009 * s, 0.085 * s, 3, 8), ink);
  group.add(right, left, body);
  // Its two feelers.
  for (const side of [-1, 1]) {
    const feeler = new THREE.Mesh(new THREE.CylinderGeometry(0.0022 * s, 0.0022 * s, 0.05 * s, 4), ink);
    feeler.position.set(side * 0.012 * s, 0.07 * s, 0);
    feeler.rotation.z = -side * 0.42;
    group.add(feeler);
  }
  group.userData = { right, left };
  group.visible = false;
  return quiet(group);
}

/** Its wings at `beat` (0 shut towards the child, 1 flat open). */
function flap(butterfly, beat) {
  const fold = mix(1.25, 0.12, beat);
  butterfly.userData.right.rotation.y = -fold;
  butterfly.userData.left.rotation.y = fold;
}

/** A soft round patch, for a light or a scent: full in the middle, nothing at its edge. */
function softTexture(stops) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d');
  const fade = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, colour] of stops) fade.addColorStop(at, colour);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A soft round light, for behind the newest flower. */
function buildGlow() {
  const map = softTexture([[0, 'rgba(255, 238, 150, 0.95)'], [0.4, 'rgba(255, 228, 120, 0.55)'], [1, 'rgba(255, 224, 110, 0)']]);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0 }));
  glow.visible = false;
  glow.renderOrder = -1;
  return quiet(glow);
}

/** The scent of a flower, as a picture book shows it: soft puffs of its own colour that rise from it and thin away. */
function buildPuffs(colour, count) {
  const map = softTexture([[0, 'rgba(255, 255, 255, 1)'], [0.5, 'rgba(255, 255, 255, 0.55)'], [1, 'rgba(255, 255, 255, 0)']]);
  const puffs = [];
  for (let j = 0; j < count; j += 1) {
    const puff = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, color: colour, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
    puff.visible = false;
    puff.renderOrder = 2;
    puffs.push(quiet(puff));
  }
  return puffs;
}

/** Loose petals of the garden's four colours, for the end: each falls, turning, from above the garden to the floor. */
function buildPetals(count, random, span) {
  const shape = sheet(3, 4,
    (u, v, p) => p.set((u - 0.5) * 0.065 * Math.pow(Math.sin(Math.PI * (0.12 + 0.88 * v)), 0.7), (v - 0.5) * 0.095, 0.014 * Math.sin(v * Math.PI)),
    (u, v, c) => c.setRGB(1, 1, 1));
  const mesh = new THREE.InstancedMesh(shape, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), count);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const loose = [];
  for (let i = 0; i < count; i += 1) {
    const kind = KINDS[i % KINDS.length];
    mesh.setColorAt(i, new THREE.Color(i % 3 ? kind.petal : kind.tip));
    loose.push({
      x: span.left + random() * (span.right - span.left),
      z: span.near - random() * 0.25,
      begins: random() * 3.2,
      speed: 0.42 + random() * 0.3,
      drift: 0.08 + random() * 0.1,
      phase: random() * 6.28,
      spin: (random() - 0.5) * 3,
      size: 0.85 + random() * 0.5,
    });
  }
  mesh.instanceColor.needsUpdate = true;
  mesh.userData = { loose };
  return quiet(mesh);
}

/* ----------------------------------------------------------- the flowers -- */

/** Where the butterflies of the last step go up from (flowers, by number) and where each stops, over the garden and the number. */
const RISE_FROM = [5, 11, 2, 18, 9, 14];
const RISE_TO = [[-1.3, 2.45], [-0.86, 2.62], [-0.42, 2.47], [0.02, 2.62], [0.52, 2.44], [1.15, 2.3]];

AFRAME.registerComponent('countblooms', {
  schema: {
    /** How many flowers are open at the end of each step of the lesson, in step order. */
    counts: { type: 'array', default: [] },
    /** How long each step is, in seconds, in step order. */
    lengths: { type: 'array', default: [] },
    /** The steps (1 is the first) on which the open flowers dance and butterflies come to the number. */
    cheers: { type: 'array', default: [] },
    /** Where they sit, five numbers to a butterfly: the step, the place (x y z), and 1 if it comes from the right. */
    perches: { type: 'array', default: [] },
    /** The steps on which the row that has just been filled sways once, from its first flower to its last. */
    rows: { type: 'array', default: [] },
    /** The last step: every flower sways, loose petals fall and the butterflies go up. */
    party: { type: 'array', default: [] },
    /**
     * The steps on which, instead of the counted flowers, the four kinds are shown: one big flower on each step
     * of the terrace, from the lowest up, each opening `introGap` seconds after the one before. At `scent` seconds
     * a butterfly comes to smell the first of them and its scent rises from it.
     */
    intro: { type: 'array', default: [] },
    introFirst: { type: 'number', default: 0.7 },
    introGap: { type: 'number', default: 1.0 },
    introSize: { type: 'number', default: 1.2 },
    scent: { type: 'number', default: 5.4 },
    /** When the new flower begins to come up, and when it opens: seconds into its step. */
    sprout: { type: 'number', default: 0.3 },
    open: { type: 'number', default: 1.08 },
    seed: { type: 'number', default: 11 },
  },

  init() {
    const random = seeded(this.data.seed);
    const root = new THREE.Group();
    this.paint = skin(0.82);
    this.flowers = [];
    this.rigs = KINDS.map((kind, row) => buildRig(kind, row, this.paint));
    for (const rig of this.rigs) root.add(rig);
    for (let i = 0; i < FLOWERS; i += 1) {
      const place = flowerAt(i);
      // No two are quite alike: each has its head turned a little its own way and leans a little its own way.
      const roll = (random() - 0.5) * 0.6, tip = (random() - 0.5) * 0.1;
      const mesh = new THREE.Mesh(openFlowerGeometry(KINDS[place.row], place.row, roll), this.paint);
      mesh.position.set(place.x, place.y, place.z);
      mesh.visible = false;
      root.add(mesh);
      this.flowers.push({ mesh, place, roll, tip, phase: random() * Math.PI * 2 });
    }
    this.glow = buildGlow();
    root.add(this.glow);
    this.puffs = buildPuffs(KINDS[0].mist, 8);
    for (const puff of this.puffs) root.add(puff);
    this.petals = buildPetals(34, random, { left: BED.x - BED_WIDE / 2 - 0.1, right: STAND.x + STAND.wide / 2, near: BED.front + 0.34 });
    root.add(this.petals);
    this.butterflies = [
      buildButterfly('#ff6a00', '#3a2212', 0.34), buildButterfly('#ffc400', '#4a3210', 0.3), buildButterfly('#ff5a9e', '#4a1a30', 0.3),
      buildButterfly('#3d9bff', '#14305c', 0.32), buildButterfly('#9a6cf5', '#2c1a5c', 0.28), buildButterfly('#ff8f1f', '#3a2212', 0.3),
    ];
    for (const one of this.butterflies) root.add(one);
    this.el.setObject3D('mesh', quiet(root));
    this.counts = this.data.counts.map(Number);
    this.lengths = this.data.lengths.map(Number);
    this.cheers = new Set(this.data.cheers.map(Number));
    this.party = new Set(this.data.party.map(Number));
    this.intro = new Set(this.data.intro.map(Number));
    this.rows = new Set(this.data.rows.map(Number));
    // Where the butterflies sit, by step.
    this.perches = new Map();
    const flat = this.data.perches.map(Number);
    for (let i = 0; i + 4 < flat.length; i += 5) {
      const list = this.perches.get(flat[i]) ?? [];
      list.push({ seat: V(flat[i + 1], flat[i + 2], flat[i + 3]), fromRight: flat[i + 4] > 0 });
      this.perches.set(flat[i], list);
    }
    this.dummy = new THREE.Object3D();
  },

  /** A butterfly comes down to `seat`, sits there, and goes: from second `from` to the end of the step. */
  visit(butterfly, seat, t, from, length, fromRight) {
    // It comes from the right or from straight overhead, and goes the same way: never across the flowers.
    const far = fromRight ? V(seat.x + 1.5, seat.y + 0.9, seat.z + 0.15) : V(seat.x + 0.25, seat.y + 1.4, seat.z + 0.15);
    const away = fromRight ? V(seat.x + 1.0, seat.y + 1.3, seat.z + 0.15) : V(seat.x - 0.12, seat.y + 1.45, seat.z + 0.15);
    const landed = from + 1.5, leaves = Math.max(landed + 0.6, length - 1.35);
    if (t < from || t > length + 0.2) { butterfly.visible = false; return; }
    butterfly.visible = true;
    butterfly.scale.setScalar(1);
    const curve = (a, b, k, sag) => {
      const p = a.clone().lerp(b, k);
      const loose = Math.sin(k * Math.PI);
      p.y += loose * sag + 0.05 * Math.sin(k * 17) * loose;
      p.x += 0.06 * Math.sin(k * 11) * loose;
      return p;
    };
    let p, lean, beat;
    if (t < landed) {
      const k = smooth((t - from) / (landed - from));
      p = curve(far, seat, k, fromRight ? -0.25 : -0.06);
      lean = (fromRight ? 0.5 : 0.14) * (1 - k);
      beat = Math.abs(Math.sin(t * 16));
    } else if (t < leaves) {
      p = seat;
      lean = 0;
      beat = 0.5 + 0.5 * Math.sin((t - landed) * 4.2);
    } else {
      const k = smooth((t - leaves) / 1.3);
      p = curve(seat, away, k, fromRight ? 0.2 : 0.05);
      lean = (fromRight ? 0.5 : -0.14) * k;
      beat = Math.abs(Math.sin(t * 16));
    }
    butterfly.position.copy(p);
    butterfly.rotation.z = lean;
    flap(butterfly, beat);
  },

  /** How far flower `i` is into a hop just now (0 none, 1 the top of it), if the garden or its row is dancing. */
  hop(i, n, t, newest) {
    let hop = 0;
    if (this.cheers.has(n)) {
      // A wave runs along the rows, twice.
      for (const pass of [0, 1.25]) {
        const k = (t - 2.0 - pass - i * 0.055) / 0.42;
        if (k > 0 && k < 1) hop = Math.max(hop, Math.sin(k * Math.PI));
      }
    } else if (this.rows.has(n) && Math.floor(i / BED.per) === Math.floor(newest / BED.per)) {
      const k = (t - 2.0 - (i % BED.per) * 0.11) / 0.45;
      if (k > 0 && k < 1) hop = Math.sin(k * Math.PI);
    }
    return hop;
  },

  /** "Hello kids! Flowers bloom on plants. Every flower has its own colour and its own smell." */
  hello(t, clock, length) {
    const d = this.data;
    const S = d.introSize;
    for (const { mesh } of this.flowers) mesh.visible = false;
    // The four kinds, big, one on each step of the terrace, climbing from the left: each opens in its turn.
    let nose = null;
    this.rigs.forEach((rig, row) => {
      const since = t - d.introFirst - row * d.introGap;
      const place = { x: BED.x + (row - 1.5) * BED.pitch, y: tierTop(row), z: tierFront(row) - BED.inset };
      rig.visible = since >= 0;
      rig.position.set(place.x, place.y, place.z);
      const shiver = poseRig(rig, Math.max(0, since), 0.8);
      rig.scale.set(S, S * shiver, S);
      rig.rotation.z = 0.03 * Math.sin(clock * 1.3 + row * 1.7) * smooth(since - 1.6);
      nose ??= place;
    });
    // "…and its own smell": a butterfly comes to the first flower and leans in to it, and its scent rises from it.
    const head = V(nose.x, nose.y + FLOWER.stem * S, nose.z + 0.06);
    const [first] = this.butterflies;
    const comes = d.scent - 1.5;
    if (t >= comes) {
      const hover = V(head.x - FLOWER.head * S * 1.12, head.y + FLOWER.head * S * 0.98, head.z + 0.1);
      const far = V(hover.x - 0.55, hover.y + 0.85, hover.z);
      const k = smooth((t - comes) / 1.3);
      const p = far.lerp(hover, k);
      p.y += (-0.22 + 0.04 * Math.sin(k * 17)) * Math.sin(k * Math.PI);
      const sniff = k >= 1 ? 0.5 - 0.5 * Math.cos((t - comes - 1.3) * 2.3) : 0;
      p.x += 0.055 * sniff;
      p.y -= 0.045 * sniff;
      first.visible = true;
      first.scale.setScalar(1);
      first.position.copy(p);
      first.rotation.z = mix(-0.15, -0.6, k) - 0.14 * sniff;
      flap(first, k < 1 ? Math.abs(Math.sin(t * 16)) : 0.55 + 0.45 * Math.sin((t - comes) * 5));
    }
    const end = 1 - smooth((t - (length - 0.9)) / 0.7);
    this.puffs.forEach((puff, j) => {
      const since = t - d.scent - j * 0.4;
      if (since < 0) return;
      const k = (since % 3.2) / 3.2;
      puff.visible = true;
      puff.position.set(head.x + 0.03 + 0.11 * Math.sin(j * 2.1 + k * 3.2) * k, head.y + 0.1 + k * 0.95, head.z + 0.12);
      const size = 0.2 + 0.46 * k;
      puff.scale.set(size, size, 1);
      puff.material.opacity = Math.pow(Math.sin(Math.PI * k), 0.7) * 0.85 * end;
    });
  },

  /** "Here are many flowers.": loose petals come down and six butterflies go up from the flowers and stay over them. */
  finale(t) {
    const z = BED.front + 0.16;
    this.butterflies.forEach((butterfly, j) => {
      const since = t - 0.5 - j * 0.42;
      if (since < 0) return;
      const from = flowerAt(RISE_FROM[j]);
      const start = V(from.x, from.y + FLOWER.stem + FLOWER.head * 0.4, from.z + 0.14);
      const k = smooth(since / 3.0);
      const p = start.lerp(V(RISE_TO[j][0], RISE_TO[j][1], z), k);
      p.x += 0.16 * Math.sin(since * 2.3 + j * 1.9) * Math.sin(k * Math.PI) + 0.05 * Math.sin(t * 1.3 + j * 2) * k;
      p.y += 0.045 * Math.sin(t * 2.1 + j * 1.3) * k;
      butterfly.visible = true;
      butterfly.scale.setScalar(Math.max(0.001, smooth(since / 0.35)));
      butterfly.position.copy(p);
      butterfly.rotation.z = 0.32 * Math.sin(since * 1.7 + j * 1.3);
      flap(butterfly, Math.abs(Math.sin(t * 15 + j)));
    });
    const { loose } = this.petals.userData;
    const TOP = 3.0, FLOOR = 0.25;
    this.petals.visible = true;
    loose.forEach((one, i) => {
      const since = t - one.begins;
      const way = TOP - FLOOR;
      const fallen = since < 0 ? -1 : (since * one.speed) % way;
      const dummy = this.dummy;
      if (fallen < 0) {
        dummy.position.set(0, -5, 0);
        dummy.scale.setScalar(0.001);
      } else {
        dummy.position.set(one.x + one.drift * Math.sin(since * 1.6 + one.phase), TOP - fallen, one.z);
        dummy.rotation.set(since * one.spin * 0.7 + one.phase, since * one.spin, 0.6 * Math.sin(since * 1.9 + one.phase));
        // It thins away as it comes to the floor.
        dummy.scale.setScalar(one.size * (1 - smooth((fallen - (way - 0.5)) / 0.5)));
      }
      dummy.updateMatrix();
      this.petals.setMatrixAt(i, dummy.matrix);
    });
    this.petals.instanceMatrix.needsUpdate = true;
  },

  tick() {
    if (!this.counts.length) return;
    const n = stepNumber();
    const t = stepSeconds();
    const clock = lessonSeconds();
    const at = Math.min(this.counts.length, Math.max(1, n)) - 1;
    const now = Math.min(FLOWERS, this.counts[at] ?? 0);
    const before = Math.min(now, at > 0 ? this.counts[at - 1] ?? 0 : 0);
    const length = this.lengths[at] || 4.5;
    const single = now - before === 1;
    const newest = now - 1;
    const party = this.party.has(n);

    for (const rig of this.rigs) rig.visible = false;
    for (const butterfly of this.butterflies) butterfly.visible = false;
    for (const puff of this.puffs) puff.visible = false;
    this.glow.visible = false;
    this.petals.visible = false;

    if (this.intro.has(n)) {
      this.hello(t, clock, length);
      return;
    }

    for (let i = 0; i < FLOWERS; i += 1) {
      const { mesh, place, tip, phase } = this.flowers[i];
      const fresh = i >= before && i < now;
      mesh.visible = i < now && !(fresh && single);
      if (!mesh.visible) continue;
      let size = 1, tall = 1, lean = tip + 0.028 * Math.sin(clock * 1.35 + phase);
      if (fresh) {
        // More than one new flower on a step: each comes up in its turn, whole.
        const k = pop((t - this.data.sprout - (i - before) * 0.35) / 0.5);
        size = Math.max(0.001, k);
      }
      // At the end every flower sways, the sway running along its row.
      if (party) lean += 0.09 * Math.sin(t * 2.5 - place.col * 0.6 - place.row * 0.45) * smooth(t / 0.7);
      const hop = this.hop(i, n, t, newest);
      tall += 0.16 * hop;
      lean += (i % 2 ? 1 : -1) * 0.1 * hop;
      mesh.scale.set(size, size * tall, size);
      mesh.rotation.z = lean;
    }

    if (single && now > 0) {
      const { place, roll, tip, phase } = this.flowers[newest];
      const rig = this.rigs[place.row];
      const since = t - this.data.sprout;
      rig.visible = since >= 0;
      rig.position.set(place.x, place.y, place.z);
      const shiver = poseRig(rig, Math.max(0, since), this.data.open - this.data.sprout, roll);
      // Just open, it is a little bigger than the rest, in a warm light; then it is one of them.
      const lit = smooth((t - this.data.open) / 0.3) * (1 - smooth((t - (length - 1.5)) / 1.0));
      const size = 1 + 0.12 * lit;
      let tall = shiver, lean = tip + 0.028 * Math.sin(clock * 1.35 + phase) * smooth((t - this.data.open - 1) / 1);
      const hop = this.hop(newest, n, t, newest);
      tall += 0.16 * hop;
      lean += (newest % 2 ? 1 : -1) * 0.1 * hop;
      rig.scale.set(size, size * tall, size);
      rig.rotation.z = lean;
      if (lit > 0.01) {
        this.glow.visible = true;
        const wide = FLOWER.head * 4.4 * (1 + 0.05 * Math.sin(t * 3.2));
        this.glow.scale.set(wide, wide, 1);
        this.glow.position.set(place.x, place.y + FLOWER.stem * size, place.z - 0.03);
        this.glow.material.opacity = lit * 0.9;
      }
    }

    // Visitors: at ten and at twenty they come to the number, never to the flower that is being counted.
    if (party) this.finale(t);
    else (this.perches.get(n) ?? []).forEach((perch, j) => this.visit(this.butterflies[j], perch.seat, t, 2.1 + j * 0.6, length, perch.fromRight));
  },

  remove() {
    this.paint?.dispose();
    clear(this.el, ['mesh']);
  },
});

/* -------------------------------------------------------------- the name -- */

/** The face Hindi is written in: the app's own, fetched once (a headset has none of its own). */
let devanagari = null;
function devanagariFace() {
  if (devanagari) return devanagari;
  const face = new FontFace('PhoolDevanagari', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)');
  devanagari = face.load()
    .then(() => { document.fonts.add(face); })
    .catch((error) => { console.error('[nameplate] could not load the Devanagari face', error); });
  return devanagari;
}

function roundedPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * The plate a number's Hindi name is written on: cream, with rounded
 * corners, on the front of the number's stand.
 *
 * One plate for the whole lesson, and one line for every name: the same
 * letter size and the same headline (the bar the letters hang from) whatever
 * the word, so that एक, छह and पंद्रह all sit on the plate alike. A word
 * with marks above or below its letters has them above or below that line;
 * the line does not move to make room. The browser shapes the word, so
 * joined letters and vowel signs come out right.
 *
 *   names  the name shown on each step of the lesson, in step order
 *   from   when it comes, in seconds into its step; before that the plate is away
 *   wide, tall   the plate, in metres; em: the letter size
 */
AFRAME.registerComponent('nameplate', {
  schema: {
    names: { type: 'array', default: [] },
    from: { type: 'array', default: [] },
    wide: { type: 'number', default: 0.93 },
    tall: { type: 'number', default: 0.47 },
    em: { type: 'number', default: 0.367 },
    /** Room round the plate for its soft shadow. */
    edge: { type: 'number', default: 0.027 },
    card: { type: 'color', default: '#fff6e4' },
    ink: { type: 'color', default: '#2b2f3a' },
  },

  init() {
    const d = this.data;
    const wide = d.wide + 2 * d.edge, tall = d.tall + 2 * d.edge;
    this.scale = 1024 / wide;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1024;
    this.canvas.height = Math.round(tall * this.scale);
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map: this.texture, transparent: true, toneMapped: false }));
    mesh.visible = false;
    this.el.setObject3D('mesh', quiet(mesh));
    this.names = d.names.map(String);
    this.from = d.from.map(Number);
    this.shown = null;
    this.ready = false;
    devanagariFace().then(() => { this.measure(); this.ready = true; });
  },

  /** Where the line is: found once, from every name, so that it is the same for all of them. */
  measure() {
    const ctx = this.canvas.getContext('2d');
    this.size = this.data.em * this.scale;
    ctx.font = `${this.size}px "PhoolDevanagari", sans-serif`;
    let above = 0, below = 0;
    for (const name of this.names) {
      const m = ctx.measureText(name);
      above = Math.max(above, m.actualBoundingBoxAscent);
      below = Math.max(below, m.actualBoundingBoxDescent);
    }
    const M = this.data.edge * this.scale;
    const room = this.canvas.height - 2 * M;
    this.base = M + (room - above - below) / 2 + above;
  },

  draw(name) {
    const { canvas } = this;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height, M = this.data.edge * this.scale;
    ctx.clearRect(0, 0, W, H);
    // The plate, with a soft shadow under it.
    ctx.save();
    ctx.shadowColor = 'rgba(70, 30, 8, 0.4)';
    ctx.shadowBlur = M * 0.8;
    ctx.shadowOffsetY = M * 0.3;
    roundedPath(ctx, M, M, W - 2 * M, H - 2 * M, M * 1.5);
    ctx.fillStyle = this.data.card;
    ctx.fill();
    ctx.restore();
    // The name: one size and one line for all; only a name too wide for the plate is drawn a little narrower.
    ctx.font = `${this.size}px "PhoolDevanagari", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = this.data.ink;
    ctx.strokeStyle = this.data.ink;
    ctx.lineJoin = 'round';
    ctx.lineWidth = this.size * 0.026;
    const wide = ctx.measureText(name).width, most = (W - 2 * M) * 0.93;
    ctx.save();
    ctx.translate(W / 2, this.base);
    if (wide > most) ctx.scale(most / wide, 1);
    ctx.strokeText(name, 0, 0);
    ctx.fillText(name, 0, 0);
    ctx.restore();
    this.texture.needsUpdate = true;
  },

  tick() {
    const mesh = this.el.getObject3D('mesh');
    if (!mesh || !this.ready) return;
    const at = Math.min(this.names.length, Math.max(1, stepNumber())) - 1;
    const name = this.names[at] ?? '';
    const since = stepSeconds() - (this.from[at] || 0);
    if (!name || since < 0) { mesh.visible = false; return; }
    if (this.shown !== name) { this.draw(name); this.shown = name; }
    mesh.visible = true;
    mesh.scale.setScalar(Math.max(0.001, pop(since / 0.42)));
  },

  remove() {
    this.texture?.dispose();
    clear(this.el, ['mesh']);
  },
});
