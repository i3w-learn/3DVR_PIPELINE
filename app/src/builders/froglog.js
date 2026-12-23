/**
 * The pond of the "taking away with frogs" lesson (tools/build/takeaway.js):
 * five frogs on a log over a little pond, made to order in the colours of a
 * picture book so that the frogs are the brightest, friendliest things there.
 *
 *   toyfrog    a round green frog with a pale belly, big white eyes that look
 *              at the child and blink, a wide smile, and a throat that swells
 *              when it is counted or croaks
 *   frogpool   a little raised pond with a turf rim, clear turquoise water,
 *              and a grassy mound at each end with reeds on it, for a log to
 *              lie across
 *   poollog    the log: brown bark, pale cut ends with a ring, a knot
 *   lilypad    a lily pad on the water, with a pink lotus on it if asked
 *   padcount   a count: a white number on a round disc shaped like a lily pad
 *
 * The library's frog is a dark tree frog whose face is a black hole at three
 * metres, and its pond a landscape with trees and a hut that outshine it. A
 * child counting frogs must find five frogs first, and everything else after.
 *
 * Every one of these is a single mesh with its colours painted in (the frog
 * has its eyes and throat besides, which move). None has a picture on it.
 * Each stands on the entity's own place and faces +z.
 */

import { loadOutlines } from './letter3d.js';
import { lessonSeconds, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const HALF = Math.PI / 2;
const TURN = Math.PI * 2;

function clear(el, names) {
  for (const name of names) {
    const one = el.getObject3D(name);
    if (!one) continue;
    one.traverse?.((part) => { part.geometry?.dispose(); if (part.material && part.material !== flatMaterial()) part.material.dispose?.(); });
    el.removeObject3D(name);
  }
}

const ball = (r, across = 16, down = 12) => new THREE.SphereGeometry(r, across, down);
const mix = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

/* -------------------------------------------------------------------- frog */

/** How wide the frog is in its own units, toe to toe: `size` is this in metres. */
const FROG_WIDE = 0.92;
/** How high its eyes are, in the same units: they are drawn flat about this height to blink. */
const EYE_Y = 0.668;

/**
 * The frog's shapes: its body with everything on it that does not move, its
 * eyes, and its throat. Every frog of the same colours is the same shape, so
 * each is made once and all of them wear it: a lesson has a frog for every
 * part a frog plays, and forty frogs' worth of triangles would be forty times
 * what five frogs need.
 */
const shapes = new Map();
function frogShapes(green, belly, toes) {
  const key = `${green} ${belly} ${toes}`;
  if (shapes.has(key)) return shapes.get(key);
  const dark = mix(green, '#1f5a1c', 0.45);
  const parts = [];

  // The body, and the pale belly that shows in front.
  parts.push({ geometry: ball(0.31, 22, 16), matrix: place(0, 0.27, -0.02, { sy: 0.86, sz: 0.95 }), color: green, shade: [0.74, 1.05] });
  parts.push({ geometry: ball(0.25, 20, 14), matrix: place(0, 0.225, 0.115, { sx: 0.9, sy: 0.86, sz: 0.64 }), color: belly, shade: [0.88, 1.03] });
  // The head: wide and low, green on top with a pale chin.
  parts.push({ geometry: ball(0.29, 26, 18), matrix: place(0, 0.47, 0.03, { sx: 1.12, sy: 0.7, sz: 0.98 }), color: green, shade: [0.88, 1.08] });
  parts.push({ geometry: ball(0.262, 22, 14), matrix: place(0, 0.41, 0.07, { sx: 1.0, sy: 0.46, sz: 0.9 }), color: belly, shade: [0.92, 1.04] });
  // Its smile: a curve that lies on the face and turns up into the cheeks.
  {
    const R = 0.26, lean = 0.77, span = 1.9;
    parts.push({
      geometry: new THREE.TorusGeometry(R, 0.0115, 6, 22, span),
      matrix: place(0, 0.432 + R * Math.cos(lean), 0.316 - R * Math.sin(lean), { rx: -lean, rz: -HALF - span / 2 }),
      color: '#2c5a22',
    });
  }
  for (const side of [-1, 1]) {
    // A bump for each eye, on top of the head.
    parts.push({ geometry: ball(0.128, 16, 12), matrix: place(side * 0.168, 0.652, 0.055), color: green, shade: [0.9, 1.08] });
    // A rosy cheek and a nostril.
    parts.push({ geometry: ball(0.05, 12, 8), matrix: place(side * 0.262, 0.44, 0.196, { ry: side * 0.75, sy: 0.62, sz: 0.3 }), color: '#ff9aa6' });
    parts.push({ geometry: ball(0.011, 8, 6), matrix: place(side * 0.045, 0.548, 0.293), color: dark });
    // An arm down to a hand with three round fingers.
    parts.push({ geometry: ball(0.068, 12, 10), matrix: place(side * 0.215, 0.15, 0.2, { rz: side * 0.16, sy: 2.1 }), color: green, shade: [0.8, 1.04] });
    parts.push({ geometry: ball(0.082, 12, 8), matrix: place(side * 0.232, 0.03, 0.285, { sx: 1.1, sy: 0.36, sz: 1.15 }), color: green, shade: [0.86, 1.02] });
    for (const [dx, dz] of [[-0.06, 0.06], [0, 0.092], [0.06, 0.06]]) {
      parts.push({ geometry: ball(0.034, 8, 6), matrix: place(side * 0.232 + dx, 0.032, 0.285 + dz, { sy: 0.8 }), color: toes, shade: [0.9, 1.04] });
    }
    // A folded back leg, and its long foot turned out.
    parts.push({ geometry: ball(0.17, 16, 12), matrix: place(side * 0.33, 0.165, -0.06, { sx: 0.62, sy: 0.78, sz: 1.05 }), color: green, shade: [0.7, 1.0] });
    parts.push({ geometry: ball(0.1, 12, 8), matrix: place(side * 0.365, 0.03, 0.11, { ry: side * 0.3, sx: 0.72, sy: 0.3, sz: 1.45 }), color: green, shade: [0.84, 1.0] });
    for (const [dx, dz] of [[-0.045, 0.125], [0.008, 0.155], [0.058, 0.12]]) {
      parts.push({ geometry: ball(0.034, 8, 6), matrix: place(side * (0.385 + dx), 0.032, 0.12 + dz, { sy: 0.8 }), color: toes, shade: [0.9, 1.04] });
    }
  }
  // Darker spots on its back, for whoever looks from above or behind.
  for (const [x, y, z, r] of [[0.1, 0.5, -0.2, 0.06], [-0.13, 0.46, -0.22, 0.05], [0.0, 0.36, -0.3, 0.055], [-0.08, 0.61, -0.14, 0.04], [0.16, 0.34, -0.25, 0.04]]) {
    parts.push({ geometry: ball(r, 8, 6), matrix: place(x, y, z, { sz: 0.45 }), color: dark });
  }

  // The eyes: white, with a big dark middle that looks at the child and a spark of light in it.
  const eyes = [];
  for (const side of [-1, 1]) {
    eyes.push({ geometry: ball(0.103, 18, 14), matrix: place(side * 0.168, 0, 0.115), color: '#ffffff', shade: [0.93, 1.0] });
    eyes.push({ geometry: ball(0.06, 14, 10), matrix: place(side * 0.158, 0.002, 0.178, { sz: 0.82 }), color: '#1b1612' });
    eyes.push({ geometry: ball(0.021, 8, 6), matrix: place(side * 0.158 + 0.026, 0.03, 0.224), color: '#ffffff' });
    eyes.push({ geometry: ball(0.01, 6, 4), matrix: place(side * 0.158 - 0.02, -0.018, 0.226), color: '#ffffff' });
  }

  const made = {
    body: mergeParts(parts),
    eyes: mergeParts(eyes),
    throat: mergeParts([{ geometry: ball(0.088, 16, 12), matrix: place(0, 0, 0), color: belly, shade: [0.92, 1.05] }]),
  };
  shapes.set(key, made);
  return made;
}

/** What the eyes are made of, smoother than the skin: an eye is wet, and takes a little shine. One for all frogs. */
let wet = null;
const eyeStuff = () => (wet ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0 }));

AFRAME.registerComponent('toyfrog', {
  schema: {
    /** How wide the frog is, in metres, sitting. It is 0.85 times as tall. */
    size: { type: 'number', default: 0.7 },
    green: { type: 'color', default: '#62c63a' },
    belly: { type: 'color', default: '#f7f3a6' },
    toes: { type: 'color', default: '#b5e56a' },
    /**
     * Seconds of its step at which its throat swells and it blinks: when it is
     * counted, when it croaks. Any number of them, with spaces between.
     */
    puff: { type: 'string', default: '' },
    /** Each frog blinks in its own time. */
    seed: { type: 'int', default: 1 },
  },

  init() {
    const { size, green, belly, toes, puff, seed } = this.data;
    const made = frogShapes(green, belly, toes);

    const group = new THREE.Group();
    group.add(new THREE.Mesh(made.body, flatMaterial()));
    // The eyes are one piece that is drawn flat for a moment to blink; the green bump behind is the lid.
    this.eyes = new THREE.Mesh(made.eyes, eyeStuff());
    this.eyes.position.y = EYE_Y;
    group.add(this.eyes);
    // The throat: a pale bubble under the chin that swells when it croaks.
    this.throat = new THREE.Mesh(made.throat, flatMaterial());
    this.throat.position.set(0, 0.345, 0.172);
    group.add(this.throat);

    group.scale.setScalar(size / FROG_WIDE);
    this.el.setObject3D('mesh', group);

    this.puffs = puff.trim() ? puff.trim().split(/\s+/).map(Number) : [];
    this.every = 3.3 + ((seed * 7) % 6) * 0.41;
    this.late = (seed * 1.37) % this.every;
  },

  tick() {
    if (!this.eyes || !this.el.object3D.visible) return;
    const now = lessonSeconds();
    const step = stepSeconds();

    // How far through a croak it is: none, 0; at its fullest, 1.
    let swell = 0;
    let wink = false;
    for (const at of this.puffs) {
      const u = (step - at) / 0.62;
      if (u > 0 && u < 1) swell = Math.max(swell, Math.sin(u * Math.PI));
      if (step - at > 0.02 && step - at < 0.16) wink = true;
    }
    const idle = 1 + 0.05 * Math.sin(now * 4.2 + this.late);
    const s = idle + swell * 1.15;
    this.throat.scale.set(s * (1 + swell * 0.18), s, s);
    this.throat.position.z = 0.172 + swell * 0.07;

    // A blink in its own time, and one as it is counted.
    const part = (now + this.late) % this.every;
    const shut = wink || part < 0.13;
    this.eyes.scale.y = shut ? 0.1 : 1;
  },

  highlightAnchor() { return { radius: this.data.size * 0.62, thickness: 0.02, opacity: 0 }; },

  // Its shapes are every frog's, and are kept.
  remove() { this.el.removeObject3D('mesh'); },
});

/* -------------------------------------------------------------------- pond */

/** A rectangle with round corners, `wide` by `deep` from its middle, as a path to cut a shape or a hole with. */
function rounded(path, wide, deep, corner) {
  const r = Math.min(corner, wide, deep);
  path.moveTo(-wide + r, -deep);
  path.lineTo(wide - r, -deep);
  path.absarc(wide - r, -deep + r, r, -HALF, 0, false);
  path.lineTo(wide, deep - r);
  path.absarc(wide - r, deep - r, r, 0, HALF, false);
  path.lineTo(-wide + r, deep);
  path.absarc(-wide + r, deep - r, r, HALF, Math.PI, false);
  path.lineTo(-wide, -deep + r);
  path.absarc(-wide + r, -deep + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}

/** A flat shape laid on the ground: what was drawn towards +y lies towards -z. */
const laid = (geometry) => geometry.rotateX(-HALF);

AFRAME.registerComponent('frogpool', {
  schema: {
    /** Half of how wide the water is (x), half of how deep (z), and how round its corners are. */
    wide: { type: 'number', default: 2.5 },
    deep: { type: 'number', default: 0.8 },
    corner: { type: 'number', default: 0.55 },
    /** From the ground to the top of the water. */
    height: { type: 'number', default: 0.28 },
    /** The turf round it: how wide, and how far it stands over the water. */
    rim: { type: 'number', default: 0.12 },
    lip: { type: 'number', default: 0.035 },
    /**
     * The mound at each end, for the log's ends to lie on: how far along x its
     * middle is, where along z, how wide and deep it is (half), and how high its top.
     */
    mound: { type: 'number', default: 2.8 },
    moundZ: { type: 'number', default: 0 },
    moundWide: { type: 'number', default: 0.74 },
    moundDeep: { type: 'number', default: 0.6 },
    moundTop: { type: 'number', default: 0.8 },
    /** How many reeds and bulrushes stand on each mound. */
    reeds: { type: 'int', default: 7 },
    rushes: { type: 'int', default: 3 },
    water: { type: 'color', default: '#3cc4cf' },
    grass: { type: 'color', default: '#7cc255' },
    earth: { type: 'color', default: '#c9945d' },
    seed: { type: 'int', default: 5 },
  },

  init() {
    const { wide, deep, corner, height: h, rim, lip, mound, moundZ, moundWide, moundDeep, moundTop, reeds, rushes, water, grass, earth, seed } = this.data;
    const random = seeded(seed);
    const parts = [];

    // The pond's own bank: earth where it is cut, turf on top of it all the way round.
    const outline = (grow) => rounded(new THREE.Shape(), wide + grow, deep + grow, corner + grow);
    parts.push({ geometry: laid(new THREE.ExtrudeGeometry(outline(rim), { depth: h - 0.03, bevelEnabled: false, curveSegments: 10 })), matrix: place(0, 0, 0), color: earth, shade: [0.74, 1.04] });
    {
      const turf = outline(rim + 0.03);
      turf.holes.push(rounded(new THREE.Path(), wide, deep, corner));
      parts.push({ geometry: laid(new THREE.ExtrudeGeometry(turf, { depth: 0.09, bevelEnabled: false, curveSegments: 10 })), matrix: place(0, h + lip - 0.09, 0), color: grass, shade: [0.86, 1.06] });
    }
    // The water, paler in the middle, with a few rings of light on it.
    parts.push({ geometry: laid(new THREE.ShapeGeometry(outline(0), 10)), matrix: place(0, h, 0), color: water });
    parts.push({ geometry: laid(new THREE.ShapeGeometry(rounded(new THREE.Shape(), wide * 0.9, deep * 0.72, corner * 0.8), 10)), matrix: place(0, h + 0.006, 0), color: mix(water, '#ffffff', 0.1) });
    for (let i = 0; i < 9; i += 1) {
      const x = (random() - 0.5) * wide * 1.7, z = -deep * 0.25 - random() * deep * 0.55, r = 0.1 + random() * 0.14;
      const from = random() * TURN;
      const arc = new THREE.TorusGeometry(r, 0.007, 4, 18, 1.2 + random() * 1.6);
      arc.rotateZ(from);
      parts.push({ geometry: laid(arc), matrix: place(x, h + 0.011, z, { sz: 0.55 }), color: mix(water, '#ffffff', 0.6) });
    }

    // A grassy mound at each end, and what grows on it: reeds, and bulrushes with their brown heads.
    for (const side of [-1, 1]) {
      const mx = side * mound;
      parts.push({
        // The top half of a ball only: the floor of the page is not seen, and a whole ball would hang under it.
        geometry: new THREE.SphereGeometry(1, 30, 12, 0, TURN, 0, HALF),
        matrix: place(mx, 0, moundZ, { sx: moundWide, sy: moundTop, sz: moundDeep }),
        color: grass, shade: [0.72, 1.05],
      });
      /** How high the mound's own top is, `dx` and `dz` from its middle. */
      const ground = (dx, dz) => moundTop * Math.sqrt(Math.max(0.05, 1 - (dx / moundWide) ** 2 - (dz / moundDeep) ** 2));
      for (let i = 0; i < reeds; i += 1) {
        const dx = side * (0.12 + random() * moundWide * 0.62), dz = -0.05 - random() * moundDeep * 0.6;
        const tall = 0.42 + random() * 0.42;
        const blade = new THREE.ConeGeometry(0.034, tall, 5);
        blade.translate(0, tall / 2, 0);
        parts.push({
          geometry: blade,
          matrix: place(mx + dx, ground(dx, dz) - 0.04, moundZ + dz, { rz: -side * (0.05 + random() * 0.26), rx: (random() - 0.5) * 0.2, sz: 0.4 }),
          color: i % 2 ? '#5dbb46' : '#83d45e', shade: [0.72, 1.1],
        });
      }
      for (let i = 0; i < rushes; i += 1) {
        const dx = side * (0.2 + (i / Math.max(1, rushes - 1)) * moundWide * 0.5 + random() * 0.05), dz = -0.12 - random() * moundDeep * 0.45;
        const tall = 0.62 + random() * 0.34;
        const lean = -side * (0.03 + random() * 0.12);
        const stem = new THREE.CylinderGeometry(0.011, 0.014, tall, 6);
        stem.translate(0, tall / 2, 0);
        const head = new THREE.CapsuleGeometry(0.034, 0.13, 4, 10);
        head.translate(0, tall - 0.02, 0);
        const tip = new THREE.CylinderGeometry(0.004, 0.008, 0.1, 5);
        tip.translate(0, tall + 0.12, 0);
        const foot = place(mx + dx, ground(dx, dz) - 0.03, moundZ + dz, { rz: lean });
        parts.push({ geometry: stem, matrix: foot, color: '#6aa84a', shade: [0.8, 1.05] });
        parts.push({ geometry: head, matrix: foot, color: '#8a5327', shade: [0.82, 1.12] });
        parts.push({ geometry: tip, matrix: foot, color: '#b98a4c' });
      }
    }

    const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
    mesh.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  highlightAnchor() { return { radius: this.data.wide, thickness: 0.04, opacity: 0 }; },

  remove() { clear(this.el, ['mesh']); },
});

/* --------------------------------------------------------------------- log */

AFRAME.registerComponent('poollog', {
  schema: {
    /** How long it is (along x) and how thick: the entity is at the middle of it. */
    long: { type: 'number', default: 5 },
    radius: { type: 'number', default: 0.15 },
    bark: { type: 'color', default: '#a4673a' },
    wood: { type: 'color', default: '#f0cf96' },
    seed: { type: 'int', default: 3 },
  },

  init() {
    const { long, radius: r, bark, wood, seed } = this.data;
    const random = seeded(seed);
    const parts = [];
    const dark = mix(bark, '#3a2110', 0.45);

    const trunk = new THREE.CylinderGeometry(r, r * 0.94, long, 24, 1, false);
    trunk.rotateZ(HALF);
    parts.push({ geometry: trunk, matrix: place(0, 0, 0), color: bark, shade: [0.62, 1.12] });
    // The cut ends: pale wood with a ring in it.
    for (const side of [-1, 1]) {
      const end = side < 0 ? r : r * 0.94;
      const face = new THREE.CircleGeometry(end * 0.88, 22);
      face.rotateY(side * HALF);
      parts.push({ geometry: face, matrix: place(side * (long / 2 + 0.003), 0, 0), color: wood, shade: [0.9, 1.04] });
      const ring = new THREE.RingGeometry(end * 0.4, end * 0.5, 22);
      ring.rotateY(side * HALF);
      parts.push({ geometry: ring, matrix: place(side * (long / 2 + 0.006), 0, 0), color: mix(wood, bark, 0.55) });
      const edge = new THREE.TorusGeometry(end * 0.93, end * 0.09, 6, 22);
      edge.rotateY(HALF);
      parts.push({ geometry: edge, matrix: place(side * (long / 2 - 0.004), 0, 0), color: dark });
    }
    // Furrows in the bark, along it, on the side that faces the child and on top.
    for (let i = 0; i < 16; i += 1) {
      const round = -0.5 + random() * 2.0; // from below the front, over the top
      const length = 0.35 + random() * 0.7;
      const x = (random() - 0.5) * (long - length - 0.3);
      const furrow = new THREE.BoxGeometry(length, 0.012, 0.012);
      parts.push({ geometry: furrow, matrix: place(x, Math.sin(round) * r * 0.985, Math.cos(round) * r * 0.985, { rx: -round }), color: dark });
    }
    // A knot on the front, off to one side, and a stub of branch at the far end with one leaf.
    {
      const x = long * 0.33;
      const knot = new THREE.TorusGeometry(0.045, 0.014, 6, 14);
      parts.push({ geometry: knot, matrix: place(x, 0.02, r * 0.97, { sy: 1.2 }), color: dark });
      parts.push({ geometry: new THREE.CircleGeometry(0.036, 12), matrix: place(x, 0.02, r * 0.99), color: mix(bark, dark, 0.5) });
      const stub = new THREE.CylinderGeometry(0.028, 0.04, 0.2, 8);
      stub.translate(0, 0.1, 0);
      const foot = place(-long * 0.46, r * 0.8, -r * 0.3, { rz: 0.5, rx: -0.2 });
      parts.push({ geometry: stub, matrix: foot, color: bark, shade: [0.8, 1.1] });
      const leaf = ball(1, 10, 8);
      leaf.scale(0.05, 0.1, 0.012);
      leaf.translate(0, 0.28, 0);
      parts.push({ geometry: leaf, matrix: foot, color: '#58b23c', shade: [0.85, 1.1] });
    }
    // Moss near the two ends, where no frog sits.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i += 1) {
        const x = side * (long * 0.5 - 0.16 - i * 0.14 - random() * 0.05);
        parts.push({ geometry: new THREE.IcosahedronGeometry(1, 2), lumpy: 0.2, matrix: place(x, r * 0.93, (random() - 0.5) * r * 0.6, { sx: 0.08 + random() * 0.04, sy: 0.022, sz: 0.06 }), color: '#7fc356', shade: [0.85, 1.08] });
      }
    }
    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), flatMaterial()));
  },

  highlightAnchor() { return { radius: this.data.long * 0.5, thickness: 0.04, opacity: 0 }; },

  remove() { clear(this.el, ['mesh']); },
});

/* --------------------------------------------------------------------- pad */

/** A round leaf with a cut in it, lying flat: `r` across, the cut `gap` radians wide and turned to `turn`. */
function leafDisc(r, turn, gap = 0.62) {
  const disc = new THREE.CircleGeometry(r, 30, turn + gap / 2, TURN - gap);
  return laid(disc);
}

AFRAME.registerComponent('lilypad', {
  schema: {
    radius: { type: 'number', default: 0.27 },
    color: { type: 'color', default: '#3fae63' },
    /** Which way its cut points, in degrees round from +x. */
    turn: { type: 'number', default: 200 },
    /** A lotus on it. */
    flower: { type: 'boolean', default: false },
    petal: { type: 'color', default: '#ff8fbd' },
  },

  init() {
    const { radius: r, color, turn, flower, petal } = this.data;
    const round = (turn * Math.PI) / 180;
    const parts = [];
    parts.push({ geometry: leafDisc(r, round), matrix: place(0, 0.012, 0), color: mix(color, '#12602f', 0.22) });
    parts.push({ geometry: leafDisc(r * 0.9, round, 0.7), matrix: place(0, 0.015, 0), color });
    parts.push({ geometry: leafDisc(r * 0.5, round, 0.9), matrix: place(0, 0.018, 0), color: mix(color, '#d8ffb0', 0.3) });
    // The veins, out from the middle.
    for (let i = 0; i < 7; i += 1) {
      const angle = round + 0.55 + (i / 6) * (TURN - 1.1);
      const vein = new THREE.BoxGeometry(r * 0.78, 0.002, 0.008);
      vein.translate(r * 0.45, 0, 0);
      vein.rotateY(-angle);
      parts.push({ geometry: vein, matrix: place(0, 0.019, 0), color: mix(color, '#d8ffb0', 0.42) });
    }
    if (flower) {
      const size = r / 0.27;
      const ring = (count, tilt, long, wide, colour, from, lift) => {
        for (let i = 0; i < count; i += 1) {
          const one = ball(1, 10, 8);
          one.scale(wide * size, long * size, 0.018 * size);
          one.translate(0, long * size * 0.92, 0);
          one.rotateX(tilt);
          one.rotateY(from + (i / count) * TURN);
          parts.push({ geometry: one, matrix: place(0, 0.02 + lift * size, 0), color: colour, shade: [0.82, 1.1] });
        }
      };
      ring(9, 1.12, 0.1, 0.042, petal, 0, 0);
      ring(7, 0.72, 0.092, 0.04, mix(petal, '#ffffff', 0.25), 0.3, 0.012);
      ring(5, 0.32, 0.08, 0.036, mix(petal, '#ffffff', 0.5), 0.6, 0.02);
      parts.push({ geometry: ball(0.034 * size, 10, 8), matrix: place(0, 0.02 + 0.06 * size, 0), color: '#ffd24a', shade: [0.9, 1.08] });
    }
    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), flatMaterial()));
  },

  highlightAnchor() { return { radius: this.data.radius, thickness: 0.02, opacity: 0 }; },

  remove() { clear(this.el, ['mesh']); },
});

/* ------------------------------------------------------------------- count */

/** The font's outline of one character as three.js shapes, in em units (see letter3d.js: fonts count y downwards). */
function outlineShapes(glyph, unitsPerEm) {
  const path = new THREE.ShapePath();
  const s = 1 / unitsPerEm;
  for (const c of glyph.commands) {
    switch (c[0]) {
      case 'M': path.moveTo(c[1] * s, -c[2] * s); break;
      case 'L': path.lineTo(c[1] * s, -c[2] * s); break;
      case 'Q': path.quadraticCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s); break;
      case 'C': path.bezierCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s, c[5] * s, -c[6] * s); break;
      case 'Z': path.currentPath?.closePath(); break;
      default: break;
    }
  }
  return path.toShapes(false);
}

AFRAME.registerComponent('padcount', {
  schema: {
    /** The number on it: one digit. */
    char: { type: 'string', default: '1' },
    /** Half of how wide the disc is, in metres. The entity is at its middle. */
    radius: { type: 'number', default: 0.15 },
    color: { type: 'color', default: '#1557d6' },
    ink: { type: 'color', default: '#ffffff' },
  },

  async init() {
    const { char, radius: r, color, ink } = this.data;
    const parts = [];
    // The disc: round, thick as a biscuit, with a lily pad's cut in it up and to the right.
    const cut = 0.5, from = 0.5;
    const leaf = (radius) => {
      const shape = new THREE.Shape();
      shape.moveTo(radius * 0.16 * Math.cos(from + cut / 2), radius * 0.16 * Math.sin(from + cut / 2));
      shape.absarc(0, 0, radius, from + cut, from + TURN, false);
      shape.closePath();
      return shape;
    };
    const thick = r * 0.2;
    // A white edge behind it, so that it shows against a frog, a log or the page alike.
    parts.push({ geometry: new THREE.ExtrudeGeometry(leaf(r * 1.1), { depth: thick * 0.5, bevelEnabled: false, curveSegments: 20 }), matrix: place(0, 0, -thick * 0.5), color: '#ffffff' });
    parts.push({
      geometry: new THREE.ExtrudeGeometry(leaf(r * 0.96), { depth: thick * 0.6, bevelEnabled: true, bevelThickness: thick * 0.4, bevelSize: r * 0.04, bevelSegments: 3, curveSegments: 20 }),
      matrix: place(0, 0, 0), color, shade: [0.84, 1.1],
    });

    const { unitsPerEm, glyphs } = await loadOutlines();
    const glyph = glyphs[char];
    if (glyph) {
      const tall = r * 1.12;
      const em = tall / 0.714;
      const digit = new THREE.ExtrudeGeometry(outlineShapes(glyph, unitsPerEm), { depth: (thick * 0.5) / em, bevelEnabled: false, curveSegments: 8 });
      digit.computeBoundingBox();
      const box = digit.boundingBox;
      digit.translate(-(box.min.x + box.max.x) / 2, -(box.min.y + box.max.y) / 2, 0);
      parts.push({ geometry: digit, matrix: place(-r * 0.03, -r * 0.02, thick * 0.95, { sx: em, sy: em, sz: em }), color: ink });
    } else {
      console.warn(`[padcount] no outline for "${char}"`);
    }
    if (!this.el.parentNode) return;
    // Its own stuff, which glows a little with its own colours: a count has to be the same blue at either end of the log.
    this.stuff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0 });
    this.stuff.emissive = new THREE.Color('#ffffff');
    this.stuff.emissiveIntensity = 0;
    const mesh = new THREE.Mesh(mergeParts(parts), this.stuff);
    this.el.setObject3D('mesh', mesh);
    this.el.emit('model-loaded', { format: 'built', model: mesh }, false);
  },

  highlightAnchor() { return { radius: this.data.radius, thickness: 0.02, opacity: 0 }; },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    mesh?.geometry.dispose();
    this.stuff?.dispose();
    this.el.removeObject3D('mesh');
  },
});
