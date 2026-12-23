/**
 * The plant of the "parts of a plant" lesson (tools/build/plantparts.js), and
 * what is shown round it.
 *
 *   earthslice  a bed of earth cut open towards the child: clean brown earth,
 *               a lip of turf along its top edge and grass standing on it
 *   handplant   ONE plant, made by hand: pale roots in the earth, a smooth
 *               green stem, six broad leaves that face the child, a yellow
 *               flower of five round petals with two small ones under it, and
 *               one red fruit. It also grows from a seed, lights the part
 *               that is named, carries water up, and opens the fruit.
 *   plantsun    a sun, with long soft rays that reach to where it is told
 *   aircurls    the air: soft white curls that drift
 *   pourcan     a watering can that tips and pours
 *
 * ## Why the plant is made here and not downloaded
 *
 * The lesson had a real tomato plant (a model). Its leaves were thin, dark
 * and curled, most of them edge-on to the child; its flowers were a few
 * centimetres across. The step that says "these are the leaves" showed the
 * weakest leaves a child will ever be shown. A plant drawn for a child is
 * drawn the way a picture book draws one: every part big, plain and turned to
 * face them. Made here, each part is also a thing of its own, so it can be
 * lit, grown and moved by itself, which the lesson needs.
 *
 * ## Why nothing is drawn round the part
 *
 * A red ring and an arrow on a plant are a marked exam paper. The part that
 * is named is shown by light instead: it grows a little bigger and brighter,
 * and every other part goes pale, as if a thin sheet of the page lay over it.
 *
 * ## What is seen to happen
 *
 * "It grows in the soil": the plant comes up out of a seed on the first step.
 * "They drink water": blue drops go in at the root tips and up to the stem.
 * "Carries water to the top": the drops go up the stem and out to the leaves.
 * "The flower turns into a fruit": one small flower drops its petals and a
 * little green fruit swells in its place and reddens (and stays, after).
 * "Inside the fruit are the seeds": the fruit is shown cut open, bigger,
 * beside itself, with its seeds.
 *
 * Everything is worked out from the seconds into the step (lesson-seconds.js):
 * the same on every headset, and still on Pause. `acts` says what the plant
 * does on each step, in step order (the lesson's tool writes it):
 * grow | roots | stem | leaves | flower | fruit | needs | whole.
 *
 * All of it is drawn here and downloads nothing.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Out past its place and back, as a thing that pops up does. */
const pop = (k) => { const c = clamp01(k); return c < 1 ? 1 - Math.pow(1 - c, 3) * Math.cos(c * 7) : 1; };
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const mix = (a, b, k) => a + (b - a) * k;

/** A matt skin that takes its colours from the corners of what it covers. */
const skin = (roughness = 0.85) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0, side: THREE.DoubleSide });

/** No part of this throws or takes a shadow: thin leaves shadowing one another are blotches, not shade. */
const quiet = (object) => {
  object.traverse((one) => { one.userData.castShadow = false; one.userData.receiveShadow = false; one.castShadow = false; one.receiveShadow = false; });
  return object;
};

/**
 * Several pieces as one geometry. A piece that names a `color` is painted
 * that colour all over, a little darker at its foot and lighter at its head
 * if it gives a `shade`; a piece that does not has its own colours already.
 */
function join(pieces) {
  const ready = [];
  let total = 0;
  for (const { geometry, matrix, color, shade } of pieces) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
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

/** A line of points as a smooth curve. */
const curveOf = (points) => new THREE.CatmullRomCurve3(points.map((q) => V(...q)), false, 'centripetal');

/**
 * A round rod along a curve, as thick at each place as `radius` says (it is
 * asked with 0 at the start of the curve and 1 at its end).
 */
function rodAlong(curve, radius, { sides = 8, steps = 20 } = {}) {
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
    one.traverse?.((part) => { part.geometry?.dispose(); part.material?.dispose?.(); });
    el.removeObject3D(name);
  }
}

/* ------------------------------------------------------------- the earth -- */

AFRAME.registerComponent('earthslice', {
  schema: {
    /** Metres across, up to the ground line, and back from the cut. */
    wide: { type: 'number', default: 3 },
    high: { type: 'number', default: 0.9 },
    deep: { type: 'number', default: 0.9 },
    seed: { type: 'number', default: 4 },
    /** How far the lip of turf stands out in front of the cut, in metres. */
    lip: { type: 'number', default: 0.1 },
    earth: { type: 'color', default: '#96592e' },
    grass: { type: 'color', default: '#6fc54a' },
  },

  init() {
    const { wide: w, high: h, deep: d, seed } = this.data;
    const random = seeded(seed);
    const earth = new THREE.Color(this.data.earth), grass = new THREE.Color(this.data.grass);
    const pieces = [];
    const LIP = this.data.lip;

    // The cut: dark under the turf, warm brown below, with soft lighter and darker clouds in it and no stones.
    const humus = earth.clone().multiplyScalar(0.5), low = earth.clone().multiplyScalar(1.08);
    const cloud = (x, y) => 0.5 * Math.sin(x * 3.1 + seed) * Math.cos(y * 4.3 + seed * 1.7) + 0.5 * Math.sin(x * 7.7 + y * 5.9 + 2 * seed);
    pieces.push({
      geometry: sheet(72, 28,
        (u, v, p) => p.set((u - 0.5) * w, v * h, 0),
        (u, v, c) => {
          const under = (1 - v) * h;
          c.copy(humus).lerp(earth, smooth(under / 0.2)).lerp(low, smooth((under - 0.3) / 0.6) * 0.6);
          c.multiplyScalar(1 + 0.06 * cloud((u - 0.5) * w, v * h));
        }),
    });
    // Its two ends and its back, a little darker.
    const side = earth.clone().multiplyScalar(0.72);
    for (const s of [-1, 1]) {
      pieces.push({ geometry: new THREE.PlaneGeometry(d, h), matrix: move(s * w / 2, h / 2, -d / 2, { ry: s * Math.PI / 2 }), color: `#${side.getHexString()}`, shade: [0.9, 1] });
    }
    // The grass on top.
    const far = grass.clone().multiplyScalar(0.82);
    pieces.push({
      geometry: sheet(24, 6,
        (u, v, p) => p.set((u - 0.5) * (w + 0.06), h + 0.012, LIP - v * (d + LIP)),
        (u, v, c) => c.copy(grass).lerp(far, v).multiplyScalar(1 + 0.05 * Math.sin(u * 31 + v * 9))),
    });
    // The lip of turf that hangs over the cut: scalloped, as a cloth edge is. It stands out in front of the cut
    // by `LIP`, so a root in the earth comes out from under it and a stem on the grass stands behind its edge.
    const lipDark = grass.clone().multiplyScalar(0.78);
    pieces.push({
      geometry: sheet(220, 3,
        (u, v, p) => {
          const x = (u - 0.5) * (w + 0.06);
          const hang = 0.05 + 0.045 * Math.abs(Math.sin(x * 14 + seed)) + 0.02 * Math.abs(Math.sin(x * 37));
          p.set(x, h + 0.012 - v * hang, LIP + 0.012 * Math.sin(v * Math.PI));
        },
        (u, v, c) => c.copy(grass).lerp(lipDark, v * 0.9)),
    });
    // Grass standing along the edge and on the top.
    const greens = [grass.clone().multiplyScalar(1.1), grass.clone(), grass.clone().multiplyScalar(0.85)];
    const blade = (x, z, tall, lean) => {
      const wideAt = 0.02 + random() * 0.012;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-wideAt / 2, 0, 0, wideAt / 2, 0, 0, lean * tall, tall, 0], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.4, 0.9, 0, 0.4, 0.9, 0, 0.4, 0.9], 3));
      const c = greens[Math.floor(random() * 3)], tip = c.clone().multiplyScalar(1.15);
      g.setAttribute('color', new THREE.Float32BufferAttribute([c.r, c.g, c.b, c.r, c.g, c.b, tip.r, tip.g, tip.b], 3));
      pieces.push({ geometry: g, matrix: move(x, h + 0.01, z) });
    };
    for (let i = 0; i < 150; i += 1) blade((random() - 0.5) * w, LIP - random() * 0.06, 0.05 + random() * 0.07, (random() - 0.5) * 0.7);
    for (let i = 0; i < 110; i += 1) blade((random() - 0.5) * w, -0.08 - random() * (d - 0.12), 0.05 + random() * 0.08, (random() - 0.5) * 0.7);

    const mesh = new THREE.Mesh(join(pieces), skin(1));
    this.el.setObject3D('mesh', quiet(mesh));
  },

  remove() { clear(this.el, ['mesh']); },
});

/* ------------------------------------------------------------- the plant -- */

/**
 * The plant as it is laid out, in its own units: the foot of the stem is at
 * 0 0 0 on the ground line, +x is the child's right, +z is towards the child.
 * `size` (on the component) is how many metres one unit is.
 */
const PLAN = {
  /** How high the stem goes: the middle of the big flower is there. */
  top: 1.42,
  /** Each leaf: which side (-1 the child's left), how high it leaves the stem, how long and wide it is, and how far it points up, in degrees. */
  leaves: [
    { side: -1, at: 0.18, long: 0.46, wide: 0.25, up: 11 },
    { side: -1, at: 0.47, long: 0.47, wide: 0.25, up: 16 },
    { side: 1, at: 0.72, long: 0.52, wide: 0.27, up: 16 },
    { side: -1, at: 0.76, long: 0.46, wide: 0.24, up: 21 },
    { side: 1, at: 1.0, long: 0.4, wide: 0.22, up: 24 },
    { side: -1, at: 1.02, long: 0.36, wide: 0.2, up: 27 },
  ],
  /** The big flower's radius, and the two small ones: where each leaves the stem, where its middle is, and its radius. */
  flower: 0.21,
  small: [
    { at: 1.16, to: [-0.34, 1.28, 0.05], radius: 0.085 },
    { at: 1.2, to: [0.34, 1.29, 0.05], radius: 0.09 },
  ],
  /** The fruit: where its stalk leaves the stem, where it hangs from, and its radius. */
  fruit: { at: 0.56, hang: [0.27, 0.53, 0.08], radius: 0.15 },
  /** The fruit cut open, shown much bigger beside it, so that its seeds can be seen from the seat: where its middle is, and its radius. */
  half: { to: [0.8, 0.5, 0.1], radius: 0.3 },
  /** The roots: how deep the main one goes, and each side root: how deep it leaves the main root, which side, how long. */
  deep: 0.62,
  roots: [
    [0.05, -1, 0.42], [0.07, 1, 0.4], [0.17, -1, 0.44], [0.19, 1, 0.46],
    [0.3, -1, 0.36], [0.31, 1, 0.38], [0.42, -1, 0.25], [0.43, 1, 0.27], [0.53, -1, 0.15], [0.54, 1, 0.14],
  ],
};

/** On the fruit's step: the second the fruit is shown cut open, as the voice comes to what is inside it. */
const OPEN = 1.9;

/** How far under the ground line the seed lies, in the plant's units: below the lip of turf, where it can be seen. */
const SEED = -0.24;

const GREEN = { stem: '#46a83a', leaf: '#5cbd45', edge: '#35912c', vein: '#c4ec98', stalk: '#55b241' };

/** One leaf, lying along +x from its stalk at 0 0 0, its face to +z. */
function leafGeometry(long, wide) {
  const stalk = 0.06;
  const outline = (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.85);
  // Folded a little along its middle (the two halves rise towards the child) and its tip bending away.
  const lift = (u, y) => 0.32 * Math.abs(y) - 0.1 * long * u * u + 0.008 * Math.sin(u * 9.4) * (Math.abs(y) / (wide / 2));
  const light = new THREE.Color(GREEN.leaf), dark = new THREE.Color(GREEN.edge);
  const pieces = [];
  pieces.push({
    geometry: sheet(18, 10,
      (u, v, p) => { const y = (v * 2 - 1) * (wide / 2) * outline(u); p.set(stalk + u * long, y, lift(u, y)); },
      (u, v, c) => { const k = Math.abs(v * 2 - 1); c.copy(light).lerp(dark, Math.pow(k, 1.6) * 0.75).multiplyScalar((v < 0.5 ? 0.9 : 1.02) * (0.96 + 0.1 * u)); }),
  });
  // The rib down its middle, and four veins to each side.
  const vein = new THREE.Color(GREEN.vein);
  const strip = (from, to, thick) => sheet(6, 1,
    (u, v, p) => {
      const along = mix(from[0], to[0], u), y = mix(from[1], to[1], u) * (wide / 2) * outline(mix(from[0], to[0], u));
      const t = thick * (1 - 0.7 * u);
      // Across the strip: at right angles to the way it runs, near enough.
      const dx = (to[0] - from[0]) * long, dy = (to[1] - from[1]) * (wide / 2);
      const len = Math.hypot(dx, dy) || 1;
      const off = (v - 0.5) * t;
      p.set(stalk + along * long + (-dy / len) * off, y + (dx / len) * off, lift(along, y) + 0.004);
    },
    (u, v, c) => c.copy(vein));
  pieces.push({ geometry: strip([0, 0], [0.95, 0], 0.016) });
  for (const k of [0.14, 0.3, 0.46, 0.62]) {
    for (const s of [-1, 1]) pieces.push({ geometry: strip([k, 0], [k + 0.2, s * 0.78], 0.008) });
  }
  pieces.push({ geometry: rodAlong(curveOf([[0, 0, 0], [stalk * 0.5, 0, 0.004], [stalk + 0.02, 0, 0]]), 0.011, { sides: 6, steps: 3 }), color: GREEN.stalk });
  return join(pieces);
}

/** A flower of five round petals, its face to +z, its middle at 0 0 0. */
function bloomGeometry(R) {
  const outer = new THREE.Color('#ffd21c'), inner = new THREE.Color('#ff9d0e');
  const pieces = [];
  for (let i = 0; i < 5; i += 1) {
    const turn = (i / 5) * Math.PI * 2;
    pieces.push({
      geometry: sheet(10, 8,
        (u, v, p) => {
          const half = 0.43 * R * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, u * 1.001), 1.5)), 0.55);
          const x = (v * 2 - 1) * half;
          // Cupped: the tip and the two edges come towards the child.
          p.set(x, 0.06 * R + u * 0.94 * R, 0.16 * R * u * u + 0.5 * x * x / R);
        },
        (u, v, c) => c.copy(inner).lerp(outer, smooth(u * 1.5)).multiplyScalar(0.94 + 0.08 * Math.abs(v * 2 - 1))),
      // Each petal lies a hair in front of the one before, so where two overlap neither flickers.
      matrix: move(0, 0, 0.004 * R * (i % 2 ? 3 : 1), { rz: turn }),
    });
  }
  // The middle: an orange button with a ring of pale dots.
  pieces.push({ geometry: new THREE.SphereGeometry(0.25 * R, 18, 12), matrix: move(0, 0, 0.05 * R, { sz: 0.55 }), color: '#f08a12', shade: [0.92, 1.06] });
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    pieces.push({ geometry: new THREE.SphereGeometry(0.04 * R, 8, 6), matrix: move(0.16 * R * Math.cos(a), 0.16 * R * Math.sin(a), 0.16 * R), color: '#ffe89a' });
  }
  pieces.push({ geometry: new THREE.SphereGeometry(0.05 * R, 8, 6), matrix: move(0, 0, 0.19 * R), color: '#ffe89a' });
  // The green cup it sits in, behind.
  pieces.push({ geometry: new THREE.ConeGeometry(0.2 * R, 0.26 * R, 10), matrix: move(0, 0, -0.1 * R, { rx: Math.PI / 2 }), color: GREEN.stalk });
  return join(pieces);
}

/** A tomato hanging from 0 0 0, its green star on top. */
function tomatoGeometry(r, { red = '#e3211b', star = true } = {}) {
  const body = new THREE.SphereGeometry(r, 28, 20);
  const p = body.getAttribute('position');
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const round = Math.hypot(x, z) / r, phi = Math.atan2(z, x);
    // Five gentle lobes, flatter than a ball, with a dimple where the stalk goes in.
    const lobe = 1 + 0.035 * Math.cos(5 * phi) * round;
    const dimple = y > 0 ? 1 - 0.16 * Math.pow(1 - round, 3) : 1;
    p.setXYZ(i, x * lobe, y * 0.88 * dimple, z * lobe);
  }
  body.computeVertexNormals();
  const pieces = [{ geometry: body, matrix: move(0, -r * 0.86, 0), color: red, shade: [0.86, 1.08] }];
  // The shine on it: a small pale patch up and to the left, as a painter puts one.
  pieces.push({ geometry: new THREE.SphereGeometry(r * 0.2, 10, 8), matrix: move(-r * 0.4, -r * 0.52, r * 0.72, { sx: 1.25, sy: 0.75, sz: 0.25, rz: 0.6 }), color: '#ffd2c4' });
  if (star) {
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      pieces.push({
        geometry: sheet(4, 2,
          (u, v, q) => { const half = 0.2 * r * (1 - u) + 0.01 * r; q.set((v * 2 - 1) * half, -0.16 * r * u * u, u * 0.62 * r); },
          (u, v, c) => c.set(GREEN.edge).multiplyScalar(1 + 0.2 * u)),
        matrix: move(0, -r * 0.085, 0, { ry: a }),
      });
    }
    pieces.push({ geometry: new THREE.CylinderGeometry(0.035 * r * 2, 0.045 * r * 2, 0.16 * r, 8), matrix: move(0, -r * 0.03, 0), color: GREEN.edge });
  }
  return join(pieces);
}

/** The fruit cut through, its cut face to +z, its middle at 0 0 0: skin, flesh, three rooms of seeds. */
function halfGeometry(r) {
  const pieces = [];
  const shell = new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  pieces.push({ geometry: shell, matrix: move(0, 0, 0, { rx: -Math.PI / 2, sy: 0.9, sz: 0.6 }), color: '#d81f1a' });
  const disc = (radius, z, color, sy = 0.9) => pieces.push({ geometry: new THREE.CircleGeometry(radius, 40), matrix: move(0, 0, z, { sy }), color });
  disc(r, 0.001, '#d81f1a');
  disc(r * 0.9, 0.004, '#ff7458');
  disc(r * 0.2, 0.007, '#ffd9c8');
  for (let k = 0; k < 3; k += 1) {
    const a = Math.PI / 2 + (k / 3) * Math.PI * 2;
    const cx = 0.5 * r * Math.cos(a), cy = 0.45 * r * Math.sin(a);
    // A room of seeds: a soft pale bean, lying across the way out from the middle.
    pieces.push({ geometry: new THREE.CircleGeometry(r * 0.3, 28), matrix: move(cx, cy, 0.007, { rz: a + Math.PI / 2, sx: 1.25, sy: 0.72 }), color: '#ffab5e' });
    // Its seeds: three cream drops, big enough to be counted from the seat.
    for (const off of [-1, 0, 1]) {
      const sxAt = cx + off * 0.22 * r * Math.cos(a + Math.PI / 2), syAt = cy + off * 0.22 * r * Math.sin(a + Math.PI / 2) * 0.9;
      pieces.push({ geometry: new THREE.SphereGeometry(r * 0.085, 10, 8), matrix: move(sxAt, syAt, 0.012, { rz: a - Math.PI / 2, sx: 0.8, sy: 1.3, sz: 0.4 }), color: '#fffbe2' });
    }
  }
  // The spokes of white between the rooms.
  for (let k = 0; k < 3; k += 1) {
    const a = Math.PI / 2 + ((k + 0.5) / 3) * Math.PI * 2;
    pieces.push({ geometry: new THREE.PlaneGeometry(r * 0.72, r * 0.07), matrix: move(0.38 * r * Math.cos(a), 0.34 * r * Math.sin(a), 0.006, { rz: Math.atan2(0.9 * Math.sin(a), Math.cos(a)) }), color: '#ffd9c8' });
  }
  return join(pieces);
}

AFRAME.registerComponent('handplant', {
  schema: {
    /** Metres for one of the plant's own units: 1.42 of them from the ground line to the middle of the flower. */
    size: { type: 'number', default: 0.84 },
    /** What it does on each step, in step order. */
    acts: { type: 'string', default: 'whole' },
    /** The colour of the page, which a part that is not being talked about goes pale towards; and of the earth, for the roots. */
    page: { type: 'color', default: '#cfe6f7' },
    earth: { type: 'color', default: '#96592e' },
    /** How pale: 0 not at all, 1 gone. */
    pale: { type: 'number', default: 0.42 },
    /** On the `needs` step: the second the water comes, and the second the air does. */
    water: { type: 'number', default: 1.2 },
    air: { type: 'number', default: 3.2 },
    /** On the `leaves` step: the second the sun comes out. */
    sun: { type: 'number', default: 3 },
  },

  init() {
    this.acts = this.data.acts.split(',').map((one) => one.trim());
    const all = new THREE.Group();
    all.scale.setScalar(this.data.size);
    this.all = all;
    const page = new THREE.Color(this.data.page), earth = new THREE.Color(this.data.earth);

    /** Each part: its skin, what it goes pale towards, and how lit and how pale it is now. */
    this.parts = {};
    const part = (name, towards, roughness) => (this.parts[name] = { skin: skin(roughness), towards, lit: 0, pale: 0 });
    part('roots', earth); part('stem', page); part('leaves', page); part('flower', page); part('fruit', page, 0.4); part('young', page, 0.4);
    this.parts.young.skin.vertexColors = false;

    // The stem: a smooth green rod, a touch thicker at the foot.
    this.stemCurve = curveOf([[0, -0.02, 0], [0.012, 0.35, 0], [-0.012, 0.75, 0], [0.01, 1.1, 0], [0, PLAN.top, 0]]);
    this.stem = new THREE.Mesh(join([{ geometry: rodAlong(this.stemCurve, (u) => 0.036 - 0.015 * u, { sides: 12, steps: 36 }), color: GREEN.stem, shade: [0.94, 1.08] }]), this.parts.stem.skin);
    all.add(this.stem);
    /** Where the stem is, `high` up it. */
    const stemAt = (high) => { const q = this.stemCurve.getPoint(clamp01((high + 0.02) / (PLAN.top + 0.02))); return V(q.x, high, 0); };
    this.stemAt = stemAt;

    // The leaves, each on its own hinge where it leaves the stem.
    this.leaves = PLAN.leaves.map((leaf, i) => {
      const hinge = new THREE.Group();
      const home = stemAt(leaf.at);
      const lean = THREE.MathUtils.degToRad(leaf.side > 0 ? leaf.up : 180 - leaf.up);
      const blade = new THREE.Mesh(leafGeometry(leaf.long, leaf.wide), this.parts.leaves.skin);
      // Its tip a little towards the child, and each turned a little on its own rib, no two alike.
      blade.rotation.set((i % 2 ? -1 : 1) * 0.14, -0.2, 0);
      blade.position.x = 0.02;
      hinge.add(blade);
      hinge.rotation.z = lean;
      all.add(hinge);
      return { hinge, home, lean, order: 0, ...leaf };
    });
    // Lowest first, for the order they open in.
    [...this.leaves].sort((a, b) => a.at - b.at).forEach((leaf, i) => { leaf.order = i; });

    // The flowers: the big one on top, tipped to look at the child, and two small ones on stalks under it.
    const flowerSkin = this.parts.flower.skin;
    this.flower = new THREE.Group();
    this.flower.add(new THREE.Mesh(bloomGeometry(PLAN.flower), flowerSkin));
    all.add(this.flower);
    this.small = PLAN.small.map(({ at, to, radius }) => {
      const hinge = new THREE.Group();
      const home = stemAt(at);
      const rel = V(...to).sub(home);
      const stalk = new THREE.Mesh(join([{ geometry: rodAlong(curveOf([[0, 0, 0], [rel.x * 0.5, rel.y * 0.75, rel.z * 0.6], [rel.x, rel.y, rel.z - 0.03]]), 0.011, { sides: 6, steps: 8 }), color: GREEN.stalk }]), this.parts.stem.skin);
      const bloom = new THREE.Mesh(bloomGeometry(radius), flowerSkin);
      bloom.position.copy(rel);
      bloom.rotation.x = 0.2;
      hinge.add(stalk, bloom);
      all.add(hinge);
      return { hinge, home, bloom, rel };
    });
    // The little fruit one small flower turns into: green, then red.
    {
      const one = this.small[1];
      this.young = new THREE.Mesh(tomatoGeometry(0.085, { star: false }), this.parts.young.skin);
      this.young.geometry.deleteAttribute('color');
      this.young.position.copy(one.rel).add(V(0, 0.085, 0));
      one.hinge.add(this.young);
      this.youngGreen = new THREE.Color('#86c440');
      this.youngAmber = new THREE.Color('#f5b62e');
      this.youngRed = new THREE.Color('#e3211b');
    }

    // The fruit: one red tomato hanging on a stalk.
    {
      const { at, hang, radius } = PLAN.fruit;
      const home = stemAt(at);
      this.fruitHome = home;
      const rel = V(...hang).sub(home);
      this.fruit = new THREE.Group();
      const stalk = new THREE.Mesh(join([{ geometry: rodAlong(curveOf([[0, 0, 0], [rel.x * 0.45, rel.y + 0.09, rel.z * 0.6], [rel.x * 0.88, rel.y + 0.07, rel.z], [rel.x, rel.y - 0.01, rel.z]]), 0.012, { sides: 6, steps: 10 }), color: GREEN.stalk }]), this.parts.stem.skin);
      this.tomato = new THREE.Mesh(tomatoGeometry(radius), this.parts.fruit.skin);
      this.tomato.position.copy(rel);
      this.fruit.add(stalk, this.tomato);
      all.add(this.fruit);
      this.fruitMiddle = V(...hang).add(V(0, -radius * 0.86, 0));
    }

    // The fruit cut open, beside it and bigger, and two fine lines from the one to the other.
    {
      const { to, radius } = PLAN.half;
      this.halfSkin = skin(0.6);
      this.half = new THREE.Mesh(halfGeometry(radius), this.halfSkin);
      this.halfTo = V(...to);
      all.add(this.half);
      const r = PLAN.fruit.radius;
      const lines = [1, -1].map((s) => rodAlong(new THREE.LineCurve3(this.fruitMiddle.clone().add(V(0, s * r * 0.84, 0)), this.halfTo.clone().add(V(-radius * 0.35, s * radius * 0.82, -0.02))), 0.004, { sides: 5, steps: 1 }));
      this.zoom = new THREE.Mesh(join(lines.map((geometry) => ({ geometry, color: '#e58b7c' }))), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0 }));
      all.add(this.zoom);
    }

    // The roots: one main root straight down and side roots off it, pale, so they show in the earth.
    {
      const pieces = [];
      this.rootPaths = [];
      const main = curveOf([[0, 0.02, 0], [0.012, -0.2, 0], [-0.012, -0.42, 0], [0.012, -PLAN.deep, 0]]);
      pieces.push({ geometry: rodAlong(main, (u) => 0.034 * Math.pow(1 - u, 0.8) + 0.005, { sides: 10, steps: 22 }) });
      this.rootPaths.push(main);
      const random = seeded(7);
      for (const [under, s, long] of PLAN.roots) {
        const x0 = main.getPoint(under / PLAN.deep).x;
        const side = curveOf([
          [x0, -under, 0], [x0 + s * 0.3 * long, -under - 0.09 * long, 0.004],
          [x0 + s * 0.64 * long, -under - 0.24 * long - 0.02 * random(), 0.004], [x0 + s * 0.93 * long, -under - 0.5 * long, 0],
        ]);
        pieces.push({ geometry: rodAlong(side, (u) => 0.017 * (1 - u) + 0.004, { sides: 8, steps: 16 }) });
        this.rootPaths.push(side);
        // Two hair roots off each.
        for (const k of [0.4, 0.72]) {
          const q = side.getPoint(k), reach = 0.07 + 0.06 * random();
          pieces.push({ geometry: rodAlong(curveOf([[q.x, q.y, 0], [q.x + s * 0.02, q.y - reach * 0.6, 0], [q.x + s * 0.05 * (random() - 0.3), q.y - reach, 0]]), (u) => 0.007 * (1 - u) + 0.002, { sides: 5, steps: 5 }) });
        }
      }
      this.roots = new THREE.Mesh(join(pieces.map((one) => ({ ...one, color: '#f8eed4', shade: [0.9, 1.04] }))), this.parts.roots.skin);
      all.add(this.roots);
    }

    // The seed it grows from.
    this.seed = new THREE.Mesh(join([
      { geometry: new THREE.SphereGeometry(0.07, 16, 12), matrix: move(0, 0, 0, { sx: 0.85, sy: 1.2, sz: 0.6 }), color: '#c98a45', shade: [0.85, 1.1] },
      { geometry: new THREE.SphereGeometry(0.022, 8, 6), matrix: move(-0.018, 0.03, 0.036, { sz: 0.4 }), color: '#f2cf9a' },
    ]), skin(0.7));
    this.seed.position.set(0, SEED, 0.04);
    all.add(this.seed);

    // The drops of water that go up it.
    this.DROPS = 22;
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshStandardMaterial({ color: '#2f93f5', emissive: '#1668c9', emissiveIntensity: 0.5, roughness: 0.25 }), this.DROPS);
    this.drops.frustumCulled = false;
    all.add(this.drops);
    // Up the stem, and off it along a leaf: the way water takes on the stem's step.
    this.stemPaths = [new THREE.CatmullRomCurve3([0, 0.3, 0.6, 0.9, 1.15, PLAN.top - 0.08].map((high) => stemAt(high).add(V(0, 0, 0.045))))];
    for (const leaf of this.leaves) {
      const out = V(Math.cos(leaf.lean), Math.sin(leaf.lean), 0);
      const points = [0, leaf.at * 0.5, leaf.at].map((high) => stemAt(high).add(V(0, 0, 0.045)));
      points.push(leaf.home.clone().add(out.clone().multiplyScalar(0.1)).add(V(0, 0, 0.04)), leaf.home.clone().add(out.clone().multiplyScalar(0.08 + leaf.long * 0.8)).add(V(0, 0, 0.07)));
      this.stemPaths.push(new THREE.CatmullRomCurve3(points));
    }

    this.el.setObject3D('mesh', quiet(all));
    this.matrix = new THREE.Matrix4();
    this.point = new THREE.Vector3();
    this.tick(0, 0);
  },

  tick(time, delta) {
    const index = stepNumber() - 1, t = stepSeconds();
    const act = this.acts[index] ?? 'whole';
    const ease = delta > 0 ? 1 - Math.exp(-Math.min(0.1, delta / 1000) * 7) : 1;
    const growing = act === 'grow';

    // Which part is being named: it is lit, and the others go pale.
    const named = ['roots', 'stem', 'leaves', 'flower', 'fruit'].includes(act) ? act : null;
    for (const [name, one] of Object.entries(this.parts)) {
      const mine = name === named || (name === 'young' && (named === 'fruit' || named === 'flower'));
      one.lit += ((named && mine ? 1 : 0) - one.lit) * ease;
      one.pale += ((named && !mine ? 1 : 0) - one.pale) * ease;
      const k = one.pale * this.data.pale * (name === 'roots' ? 0.75 : 1);
      // On the leaves' step, once the sun is out, they shine in it.
      const sunny = name === 'leaves' && act === 'leaves' ? 0.1 * smooth((t - this.data.sun) / 0.8) * (0.7 + 0.3 * Math.sin(t * 3)) : 0;
      if (name !== 'young') one.skin.color.setScalar((1 - k) * (1 + 0.1 * one.lit + sunny));
      one.skin.emissive.copy(one.towards).multiplyScalar(k);
    }
    const breath = 0.012 * Math.sin(t * 2.4);
    const big = (one, by) => 1 + one.lit * (by + breath);

    // How far it has grown. On its first step it comes up from the seed; on every other it is grown.
    const grown = (from, over) => (growing ? smooth((t - from) / over) : 1);
    const popped = (from, over = 0.6) => (growing ? pop((t - from) / over) : 1);
    const up = grown(0.7, 1.9);

    this.seed.scale.setScalar(growing ? Math.max(0.001, (1 - smooth((t - 1.3) / 0.7)) * (1 + 0.06 * Math.sin(t * 9))) : 0.001);
    this.seed.visible = growing && t < 2.1;

    const rooted = grown(0.45, 1.4);
    // They come out of the seed, which lies a little under the ground line, and the shoot goes up from it.
    this.roots.position.y = SEED * (1 - smooth(rooted * 1.6));
    this.roots.scale.set(Math.max(0.001, rooted) * big(this.parts.roots, 0.06), Math.max(0.001, rooted) * big(this.parts.roots, 0.06), 1);

    const thick = (0.55 + 0.45 * up) * (1 + 0.5 * this.parts.stem.lit + 2 * breath * this.parts.stem.lit);
    this.stem.scale.set(thick, Math.max(0.001, up), thick);

    // The air, on the last step, moves the leaves.
    const windy = act === 'needs' ? smooth((t - this.data.air) / 0.6) : 0;
    for (const [i, leaf] of this.leaves.entries()) {
      const open = growing ? pop((up - (0.1 + 0.72 * leaf.at / PLAN.top)) / 0.2) : 1;
      leaf.hinge.position.set(leaf.home.x, leaf.home.y * up, 0);
      leaf.hinge.scale.setScalar(Math.max(0.001, open * big(this.parts.leaves, 0.1)));
      const sway = (0.018 + 0.11 * windy) * Math.sin(t * (1.3 + 1.9 * windy) + i * 1.7) + 0.05 * windy * leaf.side;
      leaf.hinge.rotation.z = leaf.lean + sway;
    }

    // The flower turns into a fruit: on the flower's step, and it has done so on every step after.
    const flowerStep = this.acts.indexOf('flower');
    const turned = flowerStep < 0 || index < flowerStep ? 0 : index > flowerStep ? 1 : smooth((t - 2.6) / 2.4);
    const bloomed = popped(2.7, 0.7);
    this.flower.position.set(0, PLAN.top * up, 0.03);
    this.flower.rotation.set(0.22, 0, 0.1 * Math.sin(t * 0.7) * (1 - this.parts.flower.lit) + 0.25 * this.parts.flower.lit * Math.sin(t * 1.1));
    this.flower.scale.setScalar(Math.max(0.001, bloomed * big(this.parts.flower, 0.12)));
    for (const [i, one] of this.small.entries()) {
      one.hinge.position.set(one.home.x, one.home.y * up, 0);
      one.hinge.scale.setScalar(Math.max(0.001, popped(2.5 + 0.15 * i, 0.6)));
      const left = i === 1 ? 1 - smooth(turned * 2.2) : 1;
      one.bloom.scale.setScalar(Math.max(0.001, left * big(this.parts.flower, 0.12)));
      one.bloom.visible = left > 0.01;
      one.bloom.rotation.z = 0.2 * Math.sin(t * 0.9 + i * 2) + (1 - left) * 1.4;
    }
    {
      const swell = smooth((turned - 0.25) / 0.6), young = this.parts.young;
      this.young.visible = swell > 0.01;
      this.young.scale.setScalar(Math.max(0.001, swell * (1 + 0.1 * young.lit)));
      const k = young.pale * this.data.pale;
      young.skin.color.copy(this.youngGreen).lerp(this.youngAmber, smooth((turned - 0.5) / 0.25)).lerp(this.youngRed, smooth((turned - 0.72) / 0.28)).multiplyScalar(1 - k);
    }

    // The fruit, and on its own step the fruit cut open beside it.
    this.fruit.position.set(this.fruitHome.x, this.fruitHome.y * up, 0);
    this.fruit.scale.setScalar(Math.max(0.001, popped(3.1, 0.7)));
    this.tomato.scale.setScalar(big(this.parts.fruit, 0.12));
    this.tomato.rotation.z = 0.05 * Math.sin(t * 1.5);
    {
      const out = act === 'fruit' ? smooth((t - OPEN) / 0.7) : 0;
      this.half.visible = out > 0.01;
      this.zoom.visible = out > 0.01;
      this.half.position.copy(this.fruitMiddle).lerp(this.halfTo, out);
      this.half.scale.setScalar(Math.max(0.001, pop((t - OPEN) / 0.9) * out * (1 + 0.02 * Math.sin(t * 2.2))));
      this.half.rotation.z = 0.06 * Math.sin(t * 1.2);
      this.zoom.material.opacity = 0.9 * smooth((t - OPEN - 0.6) / 0.4);
    }

    // The water: in at the root tips and up to the stem; up the stem and out along the leaves.
    let paths = null, from = 0, turn = 2.6, backwards = false;
    if (act === 'roots') { paths = this.rootPaths; from = 3.2; backwards = true; }
    else if (act === 'stem') { paths = this.stemPaths; from = 2.8; turn = 3.2; }
    else if (act === 'needs') { paths = this.rootPaths; from = this.data.water + 1; backwards = true; }
    for (let i = 0; i < this.DROPS; i += 1) {
      let size = 0;
      if (paths && t > from) {
        const path = paths[i % paths.length];
        const lag = ((i * 0.6180339) % 1);
        const along = (t - from) / turn - lag;
        if (along > 0) {
          const s = along % 1;
          path.getPoint(backwards ? 1 - s : s, this.point);
          // Small as it starts and as it arrives, so it is seen to go in and not to stop.
          size = Math.pow(Math.sin(Math.PI * s), 0.5) * (backwards ? 0.9 : 1);
          this.point.z += 0.045;
        }
      }
      this.matrix.makeScale(size || 0.0001, (size || 0.0001) * 1.25, size || 0.0001);
      this.matrix.setPosition(size ? this.point : this.point.set(0, -10, 0));
      this.drops.setMatrixAt(i, this.matrix);
    }
    this.drops.instanceMatrix.needsUpdate = true;
  },

  remove() { clear(this.el, ['mesh']); },
});

/* --------------------------------------------------- sun, air and water -- */

AFRAME.registerComponent('plantsun', {
  schema: {
    radius: { type: 'number', default: 0.17 },
    color: { type: 'color', default: '#ffc41f' },
    /** Where its long rays reach to, measured from its own middle, in metres: "x y, x y, …". None: no long rays. */
    reach: { type: 'string', default: '' },
    /** The second of the step its long rays come out at. */
    from: { type: 'number', default: 0 },
  },

  init() {
    const { radius: r, color } = this.data;
    const group = new THREE.Group();
    const face = new THREE.Mesh(join([
      { geometry: new THREE.SphereGeometry(r, 28, 18), matrix: move(0, 0, 0, { sz: 0.35 }), color, shade: [0.96, 1.06] },
    ]), new THREE.MeshBasicMaterial({ vertexColors: true }));
    group.add(face);
    // Short rays all round, turning slowly.
    const pieces = [];
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2, long = (i % 2 ? 0.34 : 0.5) * r;
      const ray = new THREE.Shape();
      ray.moveTo(-0.11 * r, 0); ray.lineTo(0.11 * r, 0); ray.lineTo(0.03 * r, long); ray.absarc(0, long, 0.03 * r, 0, Math.PI, false); ray.closePath();
      pieces.push({ geometry: new THREE.ShapeGeometry(ray, 6), matrix: move(1.2 * r * Math.cos(a), 1.2 * r * Math.sin(a), 0, { rz: a - Math.PI / 2 }), color: '#ffb300' });
    }
    this.crown = new THREE.Mesh(join(pieces), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    group.add(this.crown);
    // Long soft rays to the plant.
    this.beams = [];
    const ends = this.data.reach.split(',').map((one) => one.trim().split(/\s+/).map(Number)).filter((one) => one.length === 2 && one.every(Number.isFinite));
    for (const [x, y] of ends) {
      const long = Math.hypot(x, y), a = Math.atan2(y, x);
      const beam = new THREE.Shape();
      beam.moveTo(1.7 * r, -0.035); beam.lineTo(long, -0.075); beam.lineTo(long, 0.075); beam.lineTo(1.7 * r, 0.035); beam.closePath();
      const mesh = new THREE.Mesh(new THREE.ShapeGeometry(beam), new THREE.MeshBasicMaterial({ color: '#ffe14f', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      mesh.rotation.z = a;
      mesh.position.z = -0.01;
      group.add(mesh);
      this.beams.push(mesh);
    }
    this.el.setObject3D('mesh', quiet(group));
  },

  tick() {
    const t = stepSeconds();
    this.crown.rotation.z = t * 0.25;
    this.crown.scale.setScalar(1 + 0.05 * Math.sin(t * 2.2));
    for (const [i, beam] of this.beams.entries()) {
      beam.material.opacity = 0.8 * smooth((t - this.data.from - 0.15 * i) / 0.7) * (0.75 + 0.25 * Math.sin(t * 2.6 + i * 1.9));
    }
  },

  remove() { clear(this.el, ['mesh']); },
});

AFRAME.registerComponent('aircurls', {
  schema: {
    /** Metres from the tail of a curl to the far side of its curl. */
    size: { type: 'number', default: 0.6 },
    color: { type: 'color', default: '#ffffff' },
    edge: { type: 'color', default: '#69b3e6' },
  },

  init() {
    const { size, color, edge } = this.data;
    const group = new THREE.Group();
    this.curls = [];
    // A curl of wind: a line that comes in from the right, dips, and rolls up at its end.
    const curl = (long, roll, flip) => {
      const points = [];
      for (let i = 0; i <= 10; i += 1) { const u = i / 10; points.push([long * (1 - u), flip * 0.03 * long * Math.sin(u * Math.PI * 2), 0]); }
      for (let i = 1; i <= 16; i += 1) {
        const a = (i / 16) * Math.PI * 1.75, r = roll * (1 - 0.42 * (i / 16));
        points.push([-r * Math.sin(a), flip * (roll - r * Math.cos(a)) - flip * 0.0, 0]);
      }
      return curveOf(points);
    };
    const add = (long, roll, flip, x, y) => {
      const one = new THREE.Group();
      const path = curl(long, roll, flip);
      // A pale blue line under a white one: the white is the air, the blue is what lets it be seen on a pale page.
      one.add(new THREE.Mesh(rodAlong(path, (u) => 0.042 * size * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.15))), { sides: 8, steps: 60 }), new THREE.MeshBasicMaterial({ color: edge })));
      const top = new THREE.Mesh(rodAlong(path, (u) => 0.026 * size * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.15))), { sides: 8, steps: 60 }), new THREE.MeshBasicMaterial({ color }));
      top.position.z = 0.012 * size;
      one.add(top);
      one.position.set(x, y, 0);
      group.add(one);
      this.curls.push({ one, x, y });
    };
    add(size * 0.8, size * 0.15, 1, 0, size * 0.16);
    add(size * 0.62, size * 0.11, -1, size * 0.16, -size * 0.2);
    this.el.setObject3D('mesh', quiet(group));
  },

  tick() {
    const t = stepSeconds();
    for (const [i, { one, x, y }] of this.curls.entries()) {
      one.position.set(x - 0.07 * this.data.size * Math.sin(t * 1.6 + i * 1.3), y + 0.015 * this.data.size * Math.sin(t * 2.3 + i), 0);
    }
  },

  remove() { clear(this.el, ['mesh']); },
});

AFRAME.registerComponent('pourcan', {
  schema: {
    /** How tall the can's body is, in metres. */
    size: { type: 'number', default: 0.24 },
    color: { type: 'color', default: '#f4902f' },
    trim: { type: 'color', default: '#d96f16' },
    /** Where the water lands, measured from the can's own place: metres left (it pours to the child's left) and down. */
    left: { type: 'number', default: 0.4 },
    down: { type: 'number', default: 0.4 },
    /** The second of the step it tips at. */
    from: { type: 'number', default: 0 },
  },

  init() {
    const { size: h, color, trim } = this.data;
    const r = h * 0.42;
    this.can = new THREE.Group();
    const pieces = [];
    // The body, a band round it, and the rim.
    pieces.push({ geometry: new THREE.CylinderGeometry(r * 0.94, r, h, 28), matrix: move(0, 0, 0), color, shade: [0.9, 1.06] });
    pieces.push({ geometry: new THREE.CylinderGeometry(r * 1.0, r * 1.02, h * 0.12, 28), matrix: move(0, -h * 0.22, 0), color: trim });
    pieces.push({ geometry: new THREE.TorusGeometry(r * 0.94, h * 0.035, 8, 28), matrix: move(0, h / 2, 0, { rx: Math.PI / 2 }), color: trim });
    // The spout: out of the foot of the body, up and to the left, with a rose on its end.
    this.spoutEnd = V(-r - h * 0.95, h * 0.5, 0);
    const spout = curveOf([[-r * 0.8, -h * 0.25, 0], [-r - h * 0.4, h * 0.05, 0], [this.spoutEnd.x, this.spoutEnd.y, 0]]);
    pieces.push({ geometry: rodAlong(spout, (u) => h * (0.085 - 0.03 * u), { sides: 12, steps: 12 }), color, shade: [0.92, 1.05] });
    const along = spout.getTangent(1);
    const tilt = Math.atan2(along.y, along.x) - Math.PI / 2;
    pieces.push({ geometry: new THREE.CylinderGeometry(h * 0.15, h * 0.06, h * 0.14, 16), matrix: move(this.spoutEnd.x + along.x * h * 0.05, this.spoutEnd.y + along.y * h * 0.05, 0, { rz: tilt }), color: trim });
    // The handle, at the back.
    pieces.push({ geometry: new THREE.TorusGeometry(h * 0.3, h * 0.04, 8, 20, Math.PI * 1.1), matrix: move(r * 0.86, h * 0.02, 0, { rz: -Math.PI * 0.55 }), color: trim });
    this.can.add(new THREE.Mesh(join(pieces), skin(0.6)));
    this.roseAt = this.spoutEnd.clone().add(V(along.x * h * 0.13, along.y * h * 0.13, 0));

    const group = new THREE.Group();
    group.add(this.can);
    // The water: drops that leave the rose and fall in an arc to where they land.
    this.DROPS = 21;
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshStandardMaterial({ color: '#3d9cf5', emissive: '#1b6fd0', emissiveIntensity: 0.5, roughness: 0.25 }), this.DROPS);
    this.drops.frustumCulled = false;
    group.add(this.drops);
    this.el.setObject3D('mesh', quiet(group));
    this.matrix = new THREE.Matrix4();
    this.from = new THREE.Vector3();
    this.point = new THREE.Vector3();
  },

  tick() {
    const t = stepSeconds() - this.data.from;
    // It tips: the spout goes down.
    const tipped = 0.62 * smooth((t - 0.2) / 0.6);
    this.can.rotation.z = tipped + 0.03 * Math.sin(t * 2.1);
    this.from.copy(this.roseAt).applyAxisAngle(new THREE.Vector3(0, 0, 1), this.can.rotation.z);
    const { left, down } = this.data;
    for (let i = 0; i < this.DROPS; i += 1) {
      const lane = (i % 3) - 1, lag = (i * 0.6180339) % 1;
      const along = (t - 0.7) / 0.75 - lag;
      let size = 0;
      if (along > 0) {
        const s = along % 1;
        // An arc: steady sideways, faster and faster down.
        this.point.set(mix(this.from.x, -left + lane * 0.035, s), mix(this.from.y, -down, s * s) + 0.0, lane * 0.03);
        size = 0.6 + 0.4 * Math.sin(Math.PI * s);
      }
      this.matrix.makeScale(size || 0.0001, (size || 0.0001) * 1.3, size || 0.0001);
      this.matrix.setPosition(size ? this.point : this.point.set(0, -10, 0));
      this.drops.setMatrixAt(i, this.matrix);
    }
    this.drops.instanceMatrix.needsUpdate = true;
  },

  remove() { clear(this.el, ['mesh']); },
});
