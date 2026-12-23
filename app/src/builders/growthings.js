/**
 * The things of the "how a plant grows" lesson (tools/build/germination.js):
 * the bed of soil, the plant that can stand at any moment of its growing, the
 * seed, the child, the watering can and the sun. Nothing here knows the
 * lesson: growshow.js plays it with them.
 *
 *   growbed   (registered) a low pale stand with one block of earth on it, cut
 *             open towards the child: turf at both ends, bare soil in the
 *             middle where a seed can be sown
 *
 * The lesson before this one, the parts of a plant (plantshow.js), shows the
 * same earth, the same turf, the same leaf and the same yellow flower, so that
 * the two are one book. Their drawing (`join`, `sheet`, `leafGeometry`,
 * `bloomGeometry`) is copied from there, and the child from the festival
 * lesson's children: each lesson keeps its own copy, so that changing one
 * never changes the other.
 *
 * ## How the plant grows
 *
 * There is ONE plant and it is never swapped for a bigger one. Its stem is a
 * rod laid along a line that is worked out afresh each frame from how long it
 * is and how far its tip is bent over, so the same rod is the hook that pushes
 * through the soil and the tall stem of the grown plant. Its roots are all
 * drawn once, and a number says how much of each has grown: past that, the
 * root has no thickness. So any moment of its life can be asked for, and a
 * paused lesson, a step gone back to and thirty headsets all agree.
 *
 * All of it is drawn here and downloads nothing.
 */

import { seeded } from './random.js';

export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
export const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
export const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, eased over `soft` seconds at each end. */
export const during = (t, from, to, soft = 0.35) => Math.min(smooth((t - from) / soft), smooth((to - t) / soft));
/** Up and down again, once. */
export const bell = (t, from, to) => (t <= from || t >= to ? 0 : Math.sin((Math.PI * (t - from)) / (to - from)));
/** Something that pops up: 0, a little over 1, then 1. */
export const pop = (t, at, long = 0.45) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.22 * Math.sin(Math.PI * u)); };
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);

/** A matt skin that takes its colours from the corners of what it covers. */
export const skin = (roughness = 0.88) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0, side: THREE.DoubleSide });
/** A flat one, of its own light: faces, cards, the sun. */
export const flatSkin = (more = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false, ...more });

/** Nothing here throws or takes a shadow: on a plain page a shadow is a patch a child cannot name. */
export const quiet = (object) => {
  object.traverse((one) => { one.userData.castShadow = false; one.userData.receiveShadow = false; one.castShadow = false; one.receiveShadow = false; });
  return object;
};

/**
 * Several pieces as one geometry. A piece that names a `color` is painted
 * that colour all over, a little darker at its foot and lighter at its head
 * if it gives a `shade`; a piece that does not has its own colours already.
 */
export function join(pieces) {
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

export const move = (x, y, z, { rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s } = {}) => new THREE.Matrix4().compose(
  V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));

/**
 * A sheet: `nu` by `nv` squares, each corner put where `where(u, v, point)`
 * says (u and v from 0 to 1) and painted what `paint(u, v, colour)` says.
 */
export function sheet(nu, nv, where, paint) {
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

export function clear(el, names) {
  for (const name of names) {
    const one = el.getObject3D(name);
    if (!one) continue;
    one.traverse?.((part) => { part.geometry?.dispose(); part.material?.map?.dispose(); part.material?.dispose?.(); });
    el.removeObject3D(name);
  }
}

const solid = (parts, material = skin()) => new THREE.Mesh(join(parts), material);

/** A round spot, soft at its rim. */
export function spotPicture(inner = 1, middle = 0.5) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, `rgba(255,255,255,${inner})`);
  g.addColorStop(0.5, `rgba(255,255,255,${middle})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/* --------------------------------------------------------------- the bed -- */

AFRAME.registerComponent('growbed', {
  schema: {
    /** Metres across, from its foot to the ground line, and back from the cut. */
    wide: { type: 'number', default: 3 },
    high: { type: 'number', default: 1.12 },
    deep: { type: 'number', default: 0.7 },
    /** The bare soil where the seed is sown: from here to here, right of the middle. */
    from: { type: 'number', default: -0.75 },
    to: { type: 'number', default: 0.05 },
    earth: { type: 'color', default: '#96592e' },
    grass: { type: 'color', default: '#6fc54a' },
    /** The stand under it: how high it is, and its colour. */
    stand: { type: 'number', default: 0.33 },
    cream: { type: 'color', default: '#fff3dc' },
    seed: { type: 'number', default: 4 },
  },

  init() {
    const { wide: w, high: h, deep: d, from, to, stand, seed } = this.data;
    const random = seeded(seed);
    const earth = new THREE.Color(this.data.earth), grass = new THREE.Color(this.data.grass);
    const pieces = [];
    /** How grassy the top is here: 1 turf, 0 bare. */
    const turf = (x) => 1 - Math.min(smooth((x - from + 0.1) / 0.12), smooth((to + 0.1 - x) / 0.12));

    // The cut: dark at the top, warm brown below, with soft clouds in it and no stones, as in the lesson before.
    const humus = earth.clone().multiplyScalar(0.55), low = earth.clone().multiplyScalar(1.08);
    const cloud = (x, y) => 0.5 * Math.sin(x * 3.1 + seed) * Math.cos(y * 4.3 + seed * 1.7) + 0.5 * Math.sin(x * 7.7 + y * 5.9 + 2 * seed);
    pieces.push({
      geometry: sheet(80, 30,
        (u, v, p) => p.set((u - 0.5) * w, v * h, 0),
        (u, v, c) => {
          const under = (1 - v) * h;
          c.copy(humus).lerp(earth, smooth(under / 0.2)).lerp(low, smooth((under - 0.3) / 0.6) * 0.6);
          c.multiplyScalar(1 + 0.06 * cloud((u - 0.5) * w, v * h));
        }),
    });
    const side = `#${earth.clone().multiplyScalar(0.72).getHexString()}`;
    for (const s of [-1, 1]) pieces.push({ geometry: new THREE.PlaneGeometry(d, h), matrix: move(s * w / 2, h / 2, -d / 2, { ry: s * Math.PI / 2 }), color: side, shade: [0.9, 1] });
    // The top, and the lip that hangs over the cut: turf at the two ends, crumbly soil between them.
    const top = new THREE.Color(), bare = earth.clone().multiplyScalar(0.8);
    pieces.push({
      geometry: sheet(60, 4,
        (u, v, p) => p.set((u - 0.5) * (w + 0.06), h + 0.01, 0.06 - v * (d + 0.06)),
        (u, v, c) => c.copy(bare).lerp(grass, turf((u - 0.5) * w))),
    });
    pieces.push({
      geometry: sheet(260, 3,
        (u, v, p) => {
          const x = (u - 0.5) * (w + 0.06), g = turf(x);
          const hang = mix(0.022 + 0.012 * Math.sin(x * 41) + 0.008 * Math.sin(x * 97), 0.05 + 0.045 * Math.abs(Math.sin(x * 14 + seed)) + 0.02 * Math.abs(Math.sin(x * 37)), g);
          p.set(x, h + 0.012 - v * hang, mix(0.012, 0.075, g) + 0.012 * Math.sin(v * Math.PI));
        },
        (u, v, c) => { const g = turf((u - 0.5) * w); c.copy(bare).lerp(top.copy(grass).multiplyScalar(1 - 0.2 * v), g); }),
    });
    // Grass standing on the turf.
    const greens = [grass.clone().multiplyScalar(1.1), grass.clone(), grass.clone().multiplyScalar(0.85)];
    for (let i = 0; i < 330; i += 1) {
      const x = (random() - 0.5) * w, z = i % 2 ? 0.07 - random() * 0.05 : -0.04 - random() * (d - 0.1);
      if (turf(x) < 0.9) continue;
      const tall = 0.045 + random() * 0.06, half = 0.011 + random() * 0.006, lean = (random() - 0.5) * 0.7;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-half, 0, 0, half, 0, 0, lean * tall, tall, 0], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.4, 0.9, 0, 0.4, 0.9, 0, 0.4, 0.9], 3));
      const c = greens[Math.floor(random() * 3)], tip = c.clone().multiplyScalar(1.15);
      g.setAttribute('color', new THREE.Float32BufferAttribute([c.r, c.g, c.b, c.r, c.g, c.b, tip.r, tip.g, tip.b], 3));
      pieces.push({ geometry: g, matrix: move(x, h + 0.01, z) });
    }
    const block = solid(pieces, skin(1));
    block.position.y = stand;

    // The stand: a low slab with round corners.
    const W = w / 2 + 0.12, front = 0.13, back = -d - 0.12, r = 0.16;
    const plan = new THREE.Shape();
    plan.moveTo(-W + r, back); plan.lineTo(W - r, back); plan.absarc(W - r, back + r, r, -Math.PI / 2, 0, false);
    plan.lineTo(W, front - r); plan.absarc(W - r, front - r, r, 0, Math.PI / 2, false);
    plan.lineTo(-W + r, front); plan.absarc(-W + r, front - r, r, Math.PI / 2, Math.PI, false);
    plan.lineTo(-W, back + r); plan.absarc(-W + r, back + r, r, Math.PI, Math.PI * 1.5, false);
    const slab = solid([{ geometry: new THREE.ExtrudeGeometry(plan, { depth: stand, bevelEnabled: false, curveSegments: 8 }), matrix: move(0, stand, 0, { rx: Math.PI / 2 }), color: this.data.cream }], skin(1));
    const group = new THREE.Group();
    group.add(block, slab);
    this.el.setObject3D('mesh', quiet(group));
  },

  remove() { clear(this.el, ['mesh']); },
});

/* ------------------------------------------------------------- the plant -- */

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
function bloomGeometry(R, middle = 0.25) {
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
  // The middle: an orange button, wide enough to carry a small face.
  pieces.push({ geometry: new THREE.SphereGeometry(middle * R, 22, 14), matrix: move(0, 0, 0.05 * R, { sz: 0.55 }), color: '#f08a12', shade: [0.92, 1.06] });
  // The green cup it sits in, behind.
  pieces.push({ geometry: new THREE.ConeGeometry(0.2 * R, 0.26 * R, 10), matrix: move(0, 0, -0.1 * R, { rx: Math.PI / 2 }), color: GREEN.stalk });
  return join(pieces);
}

/**
 * The plant's own measures, in metres, from the ground line over the seed:
 * +x is the child's right, +y up.
 */
export const LIFE = {
  /** Where the middle of the seed lies, and where the stem leaves it. */
  seed: -0.36, foot: -0.28,
  /** How long the stem is, from the seed: just under the soil, just out of it, a seedling, a grown plant. */
  under: 0.37, out: 0.53, seedling: 0.69, grown: 1.15,
  /** How much of the tip is bent over, in metres of stem, and how far, in radians. */
  hook: 0.2, bend: 2.75,
  /** The pairs of leaves that come after the first two: how far up the stem, which side, how long, how wide, how far up they point in degrees. */
  leaves: [
    [0.82, -1, 0.35, 0.195, 16], [0.845, 1, 0.36, 0.195, 16],
    [0.945, -1, 0.32, 0.18, 25], [0.97, 1, 0.32, 0.18, 25],
    [1.045, -1, 0.24, 0.14, 37], [1.065, 1, 0.24, 0.14, 39],
  ],
  flower: 0.17,
  /** The main root goes from inside the seed to here. */
  deep: -1.0,
  /** Side roots: how far down the main root (0 to 1), which side, how long. */
  roots: [
    [0.03, -1, 0.36], [0.06, 1, 0.33], [0.2, -1, 0.42], [0.24, 1, 0.38], [0.36, -1, 0.38], [0.4, 1, 0.36],
    [0.52, -1, 0.3], [0.56, 1, 0.29], [0.68, -1, 0.21], [0.72, 1, 0.2], [0.84, -1, 0.12], [0.87, 1, 0.11],
  ],
};

/**
 * Roots drawn once, that grow by one number: every corner knows the middle of
 * the root it stands round, how thick the root is there, and when that place
 * is reached. Until then it lies on the middle and there is nothing to see.
 */
function rootSkin(uniform) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGrown = uniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aRoot;\nuniform float uGrown;')
      // aRoot: thickness; place along the root, 0 to 1; when it is born; how long it takes.
      .replace('#include <begin_vertex>', `
        float reached = clamp((uGrown - aRoot.z) / aRoot.w, 0.0, 1.0) * 1.22;
        float body = clamp((reached - aRoot.y) / 0.22, 0.0, 1.0);
        vec3 transformed = position + normal * aRoot.x * sqrt(body) * step(0.0001, reached);`);
  };
  material.customProgramCacheKey = () => 'growroots';
  return material;
}

function rootGeometry() {
  const position = [], normal = [], colour = [], root = [], index = [];
  const pale = new THREE.Color('#fbf3dc'), deep = new THREE.Color('#eadbb4'), c = new THREE.Color();
  const add = (points, thick, thin, birth, long, sides = 7, steps = 16) => {
    const curve = curveOf(points), frames = curve.computeFrenetFrames(steps, false), base = position.length / 3;
    for (let i = 0; i <= steps; i += 1) {
      const u = i / steps, q = curve.getPointAt(u), N = frames.normals[i], B = frames.binormals[i];
      for (let j = 0; j <= sides; j += 1) {
        const a = (j / sides) * Math.PI * 2, n = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
        position.push(q.x, q.y, q.z); normal.push(n.x, n.y, n.z);
        c.copy(deep).lerp(pale, 0.5 + 0.5 * n.y); colour.push(c.r, c.g, c.b);
        root.push(mix(thick, thin, Math.pow(u, 0.8)), u, birth, long);
      }
    }
    for (let i = 0; i < steps; i += 1) for (let j = 0; j < sides; j += 1) {
      const a = base + i * (sides + 1) + j, b = a + 1, d = a + sides + 1, e = d + 1;
      index.push(a, b, d, b, e, d);
    }
    return curve;
  };
  const random = seeded(7), high = LIFE.foot + 0.03, tall = high - LIFE.deep;
  const main = add([[0, high, 0], [0.014, high - tall * 0.33, 0], [-0.014, high - tall * 0.67, 0], [0.012, LIFE.deep, 0]], 0.042, 0.009, 0, 1, 10, 30);
  for (const [at, s, long] of LIFE.roots) {
    const q = main.getPointAt(at), birth = at < 0.3 ? 0.84 - at * 0.4 : Math.min(0.9, at + 0.14);
    const side = add([
      [q.x, q.y, 0], [q.x + s * 0.3 * long, q.y - 0.1 * long, 0.004],
      [q.x + s * 0.66 * long, q.y - 0.26 * long - 0.02 * random(), 0.004], [q.x + s * 0.95 * long, q.y - 0.54 * long, 0],
    ], 0.0165, 0.0045, birth, 1 - birth);
    for (const k of [0.36, 0.68]) {
      const p = side.getPointAt(k), reach = 0.05 + 0.05 * random(), late = birth + (1 - birth) * k * 0.8;
      add([[p.x, p.y, 0], [p.x + s * 0.016, p.y - reach * 0.6, 0], [p.x + s * 0.03 * (random() - 0.2), p.y - reach, 0]], 0.0062, 0.002, late, 1 - late, 5, 5);
    }
  }
  // The tiny hairs of a young root: short, straight out, all down the main root.
  for (let i = 0; i < 26; i += 1) {
    const at = 0.3 + 0.62 * (i / 26), s = i % 2 ? 1 : -1, q = main.getPointAt(at), reach = 0.012 + 0.02 * random();
    add([[q.x, q.y, 0.004], [q.x + s * (0.02 + reach * 0.5), q.y - 0.014, 0.004], [q.x + s * (0.02 + reach), q.y - 0.034, 0.004]], 0.004, 0.0015, at + 0.02, 0.1, 5, 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  g.setAttribute('aRoot', new THREE.Float32BufferAttribute(root, 4));
  g.setIndex(index);
  return g;
}

/** What every plant is made of, made once: the big plant, its pale picture and the four small ones share it. */
let stock = null;
const stocked = () => (stock ??= {
  roots: rootGeometry(),
  first: leafGeometry(0.29, 0.19),
  leaves: LIFE.leaves.map(([, , long, wide]) => leafGeometry(long, wide)),
  flower: bloomGeometry(LIFE.flower, 0.4),
  bud: join([
    { geometry: new THREE.SphereGeometry(0.05, 16, 12), matrix: move(0, 0.045, 0, { sx: 0.82, sy: 1.25, sz: 0.8 }), color: GREEN.stem, shade: [0.95, 1.2] },
    { geometry: new THREE.ConeGeometry(0.027, 0.06, 12), matrix: move(0, 0.115, 0), color: '#ffd21c' },
  ]),
});

const RINGS = 40, SIDES = 10;

export class Plant {
  constructor({ page = '#cfe6f7', earth = '#96592e', roots = true } = {}) {
    const made = stocked();
    this.page = new THREE.Color(page);
    this.group = new THREE.Group();
    this.green = skin(0.85); this.gold = skin(0.85);
    this.grown = { value: 0 };
    if (roots) {
      this.roots = new THREE.Mesh(made.roots, rootSkin(this.grown));
      this.roots.frustumCulled = false;
      this.group.add(this.roots);
    }
    // The stem: a rod whose corners are put in place afresh whenever it changes.
    const g = new THREE.BufferGeometry(), count = (RINGS + 1) * (SIDES + 1), index = [];
    for (const name of ['position', 'normal', 'color']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    for (let i = 0; i < RINGS; i += 1) for (let j = 0; j < SIDES; j += 1) {
      const a = i * (SIDES + 1) + j, b = a + 1, d = a + SIDES + 1, e = d + 1;
      index.push(a, d, b, b, d, e);
    }
    g.setIndex(index);
    this.stem = new THREE.Mesh(g, this.green);
    this.stem.frustumCulled = false;
    this.group.add(this.stem);
    this.line = Array.from({ length: RINGS + 1 }, () => ({ x: 0, y: 0, way: 0 }));

    const leaf = (geometry, side, at, up, first) => {
      const hinge = new THREE.Group(), blade = new THREE.Mesh(geometry, this.green);
      blade.rotation.set(side * 0.12, -0.18, 0);
      blade.position.set(0.012, 0, first ? 0.012 : 0.004 + 0.004 * side);
      hinge.add(blade);
      this.group.add(hinge);
      return { hinge, side, at, up: THREE.MathUtils.degToRad(up), first };
    };
    this.leaves = [leaf(made.first, -1, 0, 16, true), leaf(made.first, 1, 0, 16, true)];
    LIFE.leaves.forEach(([at, side, , , up], i) => this.leaves.push(leaf(made.leaves[i], side, at, up, false)));

    this.bud = new THREE.Mesh(made.bud, this.gold);
    this.flower = new THREE.Group();
    this.flower.add(new THREE.Mesh(made.flower, this.gold));
    if (roots) {
      // The face the seed had looks out of the flower now.
      const face = tinyFace(LIFE.flower * 0.42, { ink: '#6b2f08', cheek: '#ff7d45' });
      face.look('happy', 'smile');
      face.group.position.z = LIFE.flower * 0.285;
      this.flower.add(face.group);
    }
    this.group.add(this.bud, this.flower);
    this.dark = new THREE.Color('#f7f1cd'); this.young = new THREE.Color('#9ed65c'); this.old = new THREE.Color(GREEN.stem); this.light = new THREE.Color(); this.tint = new THREE.Color();
  }

  /** The place on the stem `s` metres from the seed, and the way it runs there. */
  at(s) {
    const k = clamp01(s / Math.max(1e-4, this.long)) * RINGS, i = Math.min(RINGS - 1, Math.floor(k)), f = k - i, a = this.line[i], b = this.line[i + 1];
    return { x: mix(a.x, b.x, f), y: mix(a.y, b.y, f), way: mix(a.way, b.way, f) };
  }

  /**
   * One moment of its life.
   *   root   how much of the roots there is, 0 to 1      long   metres of stem, from the seed
   *   bend   how far the tip is bent over, in radians    open   [left, right] first leaves, 0 shut to 1 open
   *   bloom  the flower, 0 to 1                          sway   a little lean of the whole, in radians
   *   pale   0 its own colours to 1 the colour of the page   lit   how much the leaves shine in the sun
   */
  set({ root = 0, long = 0, bend = 0, open = [0, 0], bloom = 0, sway = 0, pale = 0, lit = 0, flap = 0 }) {
    this.grown.value = root;
    this.long = long;
    const big = ramp(long, LIFE.seedling, LIFE.grown);
    const shown = long > 0.01;
    this.stem.visible = shown;
    // The line it runs along: straight up, a little wavy, and over at the tip.
    const hook = Math.min(LIFE.hook, long), step = long / RINGS;
    let x = 0, y = LIFE.foot;
    for (let i = 0; i <= RINGS; i += 1) {
      const s = i * step, over = hook > 0 ? clamp01((s - (long - hook)) / hook) : 0;
      const way = bend * over + 0.05 * Math.sin(s * 7) + sway * clamp01((s + LIFE.foot) * 2);
      Object.assign(this.line[i], { x, y, way });
      x += Math.sin(way) * step; y += Math.cos(way) * step;
    }
    const p = this.stem.geometry.getAttribute('position'), n = this.stem.geometry.getAttribute('normal'), c = this.stem.geometry.getAttribute('color');
    this.light.copy(this.young).lerp(this.old, 0.25 + 0.75 * big);
    const thick = 0.026 + 0.008 * big;
    for (let i = 0; i <= RINGS; i += 1) {
      const { x: cx, y: cy, way } = this.line[i], u = i / RINGS;
      const r = thick * (1 - 0.42 * u * (0.4 + 0.6 * big)) * Math.min(1, long / 0.1);
      this.tint.copy(this.dark).lerp(this.light, smooth((cy + 0.12) / 0.2)).multiplyScalar(0.96 + 0.1 * u);
      for (let j = 0; j <= SIDES; j += 1) {
        const a = (j / SIDES) * Math.PI * 2, out = Math.cos(a), nz = Math.sin(a), nx = Math.cos(way) * out, ny = -Math.sin(way) * out, k = i * (SIDES + 1) + j;
        p.setXYZ(k, cx + nx * r, cy + ny * r, nz * r);
        n.setXYZ(k, nx, ny, nz);
        c.setXYZ(k, this.tint.r, this.tint.g, this.tint.b);
      }
    }
    p.needsUpdate = n.needsUpdate = c.needsUpdate = true;

    for (const [i, one] of this.leaves.entries()) {
      // The first two ride on the tip until the stem goes on without them; the others are born at the tip as it passes.
      const s = one.first ? Math.min(long, LIFE.seedling) - 0.005 : Math.min(one.at, long);
      const q = this.at(s);
      const born = one.first ? smooth((long - 0.1) / 0.25) : ramp(long, one.at - 0.02, one.at + 0.13);
      const k = one.first ? open[one.side < 0 ? 0 : 1] : born;
      one.hinge.visible = born > 0.02;
      one.hinge.position.set(q.x, q.y, 0);
      // Shut, a leaf points the way the stem does; open, it lies out to its side.
      const shut = Math.PI / 2 - q.way - one.side * 0.05, wide = one.side > 0 ? one.up : Math.PI - one.up;
      const droop = one.first ? -one.side * 0.16 * big : 0;
      one.hinge.rotation.z = mix(shut, wide - q.way * 0.4 + droop, k) + one.side * flap;
      const size = one.first ? mix(0.34, 1, k) * born : mix(0.2, 1, born);
      one.hinge.scale.set(size, size * mix(0.62, 1, k), size);
    }
    const tip = this.at(long);
    const bud = ramp(long, 1.0, LIFE.grown) * (1 - smooth(bloom * 1.6));
    this.bud.visible = bud > 0.01;
    this.bud.position.set(tip.x, tip.y - 0.01, 0.01); this.bud.scale.setScalar(Math.max(0.001, bud)); this.bud.rotation.z = -tip.way;
    this.flower.visible = bloom > 0.01;
    this.flower.position.set(tip.x, tip.y + 0.03, 0.05);
    this.flower.rotation.set(0.12, 0, -tip.way + 0.6 * (1 - Math.min(1, bloom)));
    this.flower.scale.setScalar(Math.max(0.001, bloom));

    for (const one of [this.green, this.gold]) {
      one.color.setScalar((1 - pale) * (1 + (one === this.green ? lit : 0.6 * lit)));
      one.emissive.copy(this.page).multiplyScalar(pale);
    }
  }
}

/* --------------------------------------------------------------- faces -- */

const INK = '#4a2a16';

/** A small round-cheeked face, `w` metres across its eyes, its middle at 0 0 0, looking to +z. */
export function tinyFace(w, { ink = INK, cheek = '#f0866e' } = {}) {
  const group = new THREE.Group(), material = flatSkin({ side: THREE.DoubleSide });
  const arc = (r, thick, x, y, rz, long = Math.PI) => ({ geometry: new THREE.TorusGeometry(r, thick, 6, 16, long), matrix: move(x, y, 0.002, { rz, sz: 0.4 }), color: ink });
  const e = w / 2;
  const f = {
    asleep: solid([-1, 1].map((s) => arc(w * 0.13, w * 0.032, s * e * 0.82, w * 0.09, Math.PI)), material),
    happy: solid([-1, 1].map((s) => arc(w * 0.13, w * 0.034, s * e * 0.82, w * 0.0, 0)), material),
    awake: solid([-1, 1].flatMap((s) => [
      { geometry: new THREE.CircleGeometry(w * 0.125, 20), matrix: move(s * e * 0.82, w * 0.04, 0.002, { sy: 1.2 }), color: ink },
      { geometry: new THREE.CircleGeometry(w * 0.045, 12), matrix: move(s * e * 0.82 + w * 0.04, w * 0.09, 0.004), color: '#ffffff' },
    ]), material),
    smile: solid([arc(w * 0.15, w * 0.032, 0, -w * 0.1, Math.PI)], material),
    laugh: solid([
      { geometry: new THREE.CircleGeometry(w * 0.19, 20, Math.PI, Math.PI), matrix: move(0, -w * 0.09, 0.002), color: '#7a1f16' },
      { geometry: new THREE.CircleGeometry(w * 0.1, 14, Math.PI, Math.PI), matrix: move(0, -w * 0.185, 0.004, { sy: 0.6 }), color: '#ff8c8c' },
    ], material),
    sip: solid([{ geometry: new THREE.CircleGeometry(w * 0.085, 16), matrix: move(0, -w * 0.17, 0.002, { sy: 1.15 }), color: '#7a1f16' }], material),
  };
  group.add(...Object.values(f), solid([-1, 1].map((s) => ({ geometry: new THREE.CircleGeometry(w * 0.105, 16), matrix: move(s * e * 1.42, -w * 0.1, 0.001, { sy: 0.75 }), color: cheek })), material));
  return {
    group,
    look(eyes, mouth) {
      for (const one of ['asleep', 'happy', 'awake']) f[one].visible = one === eyes;
      for (const one of ['smile', 'laugh', 'sip']) f[one].visible = one === mouth;
    },
  };
}

/* ---------------------------------------------------------------- seed -- */

/** The seed: a fat bean with a face, 0.3 m long, its middle at 0 0 0. `split` opens its coat at the foot. */
export function makeSeed() {
  const group = new THREE.Group();
  const bean = (a, b, c, color, shade) => {
    const g = new THREE.SphereGeometry(1, 34, 24), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i += 1) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // Its two ends bend down, and its foot is hollowed, as a bean's is.
      p.setXYZ(i, x * a, y * b * (y < 0 ? 1 - 0.2 * (1 - x * x) : 1) - 0.1 * a * x * x + 0.04 * a, z * c);
    }
    g.computeVertexNormals();
    return { geometry: g, color, shade };
  };
  const coat = solid([
    bean(0.15, 0.106, 0.075, '#e09a52', [0.74, 1.14]),
    { geometry: new THREE.SphereGeometry(0.028, 12, 8), matrix: move(-0.074, 0.066, 0.05, { sx: 1.5, sy: 0.7, sz: 0.3, rz: 0.42 }), color: '#ffe3b8' },
  ], skin(0.6));
  // The crack the root comes out by: the pale inside of the bean, between two torn edges.
  const tear = (points, z, color) => {
    const shape = new THREE.Shape(); points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y))); shape.closePath();
    return { geometry: new THREE.ShapeGeometry(shape), matrix: move(0, 0, z), color };
  };
  const crack = solid([
    tear([[-0.05, -0.088], [-0.03, -0.05], [-0.012, -0.066], [0.006, -0.036], [0.022, -0.062], [0.04, -0.046], [0.055, -0.088]], 0.002, '#8a5326'),
    tear([[-0.036, -0.09], [-0.026, -0.064], [-0.011, -0.078], [0.006, -0.052], [0.021, -0.074], [0.035, -0.063], [0.042, -0.09]], 0.004, '#fff6da'),
  ], flatSkin());
  crack.position.z = 0.066;
  const face = tinyFace(0.115);
  face.group.position.set(0, 0.022, 0.0765);
  group.add(coat, crack, face.group);
  return { group, face, coat, split(k) { crack.visible = k > 0.01; crack.scale.set(Math.max(0.001, k), Math.max(0.001, k), 1); crack.position.y = -0.086 * (1 - k) * 1; } };
}

/* --------------------------------------------------------------- child -- */

/** A face's pieces, each its own mesh so it can be shown or hidden. `r` is the head's half-width. */
function face(r) {
  const f = {};
  const wide = r * 0.37, y = -r * 0.06, z = r * 0.88;
  const arc = (s, turn, lift = 0) => ({
    geometry: new THREE.TorusGeometry(r * 0.125, r * 0.032, 6, 14, Math.PI),
    matrix: move(s * wide, y + lift, z + r * 0.035, { rz: turn }),
    color: INK,
  });
  f.open = new THREE.Group();
  f.open.add(solid([-1, 1].map((s) => (
    { geometry: new THREE.SphereGeometry(r * 0.2, 16, 12), matrix: move(s * wide, y, z - r * 0.09, { sz: 0.55 }), color: '#ffffff' }
  ))));
  f.open.userData.middles = solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.SphereGeometry(r * 0.125, 14, 10), matrix: move(s * wide * 0.96, y - r * 0.015, z + r * 0.015, { sz: 0.55 }), color: '#22140e' },
    { geometry: new THREE.SphereGeometry(r * 0.042, 8, 6), matrix: move(s * wide * 0.96 + r * 0.045, y + r * 0.04, z + r * 0.075), color: '#ffffff' },
  ]));
  f.open.add(f.open.userData.middles);
  f.open.userData.reach = r * 0.065;
  // Laughing eyes: two arcs, like little hills. A blink: two short lines.
  f.happy = solid([-1, 1].map((s) => arc(s, 0, -r * 0.05)));
  f.shut = solid([-1, 1].map((s) => ({ geometry: new THREE.BoxGeometry(r * 0.26, r * 0.045, r * 0.03), matrix: move(s * wide, y - r * 0.02, z + r * 0.035), color: INK })));
  f.smile = solid([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.034, 6, 20, Math.PI), matrix: move(0, y - r * 0.3, z + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }]);
  f.laugh = solid([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: move(0, y - r * 0.3, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: move(0, y - r * 0.45, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ]);
  f.oh = solid([{ geometry: new THREE.CircleGeometry(r * 0.11, 18), matrix: move(0, y - r * 0.42, z + r * 0.02, { sy: 1.15 }), color: '#6a1814' }]);
  f.cheeks = solid([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.12, 12, 8), matrix: move(s * wide * 1.72, y - r * 0.27, z - r * 0.17, { sz: 0.4 }), color: '#f2907e' })));
  return f;
}

/** Show one face: which eyes, which mouth. */
export function look(who, eyes, mouth) {
  const f = who.face;
  for (const e of ['open', 'happy', 'shut']) f[e].visible = e === eyes;
  for (const m of ['smile', 'laugh', 'oh']) f[m].visible = m === mouth;
}
/** Where open eyes look: -1 is the picture's left, 1 its right; `up` likewise. */
export function gaze(who, side = 0, up = 0) {
  const e = who.face.open;
  e.userData.middles.position.set(side * e.userData.reach, up * e.userData.reach * 0.8, 0);
}

/**
 * The child: a girl made like a soft toy, 1.05 m tall before `size`, in a
 * pink frock, with two bunches and yellow ribbons. Her group's place is the
 * ground under her feet; she faces the class.
 */
export function makeChild(size) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  g.scale.setScalar(size);
  const brown = '#c98a5e', hair = '#2b1a14', cloth = '#f2598a', trim = '#fff0d2';
  body.add(solid([
    ...[-1, 1].flatMap((s) => [
      { geometry: new THREE.CapsuleGeometry(0.043, 0.13, 4, 10), matrix: move(s * 0.062, 0.145, 0), color: brown, shade: [0.86, 1.02] },
      { geometry: new THREE.SphereGeometry(0.062, 14, 10), matrix: move(s * 0.064, 0.04, 0.028, { sy: 0.62, sz: 1.45 }), color: '#5a63d8' },
    ]),
    { geometry: new THREE.CylinderGeometry(0.092, 0.228, 0.31, 28), matrix: move(0, 0.365, 0), color: cloth, shade: [0.82, 1.04] },
    { geometry: new THREE.CylinderGeometry(0.102, 0.092, 0.09, 22), matrix: move(0, 0.553, 0), color: cloth },
    { geometry: new THREE.SphereGeometry(0.104, 18, 10), matrix: move(0, 0.588, 0, { sy: 0.42 }), color: cloth, shade: [0.95, 1.05] },
    { geometry: new THREE.CylinderGeometry(0.222, 0.232, 0.045, 28, 1, true), matrix: move(0, 0.232, 0), color: trim },
    { geometry: new THREE.CylinderGeometry(0.097, 0.097, 0.03, 22, 1, true), matrix: move(0, 0.515, 0), color: trim },
  ]));
  const head = new THREE.Group();
  head.position.set(0, 0.6, 0);
  body.add(head);
  const R = 0.2, hy = 0.185, skull = new THREE.Group();
  skull.position.y = hy;
  head.add(skull);
  const parts = [
    { geometry: new THREE.SphereGeometry(R, 32, 22), matrix: move(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: brown, shade: [0.88, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.042, 12, 8), matrix: move(s * 0.196, -0.015, 0, { sx: 0.6 }), color: brown })),
    { geometry: new THREE.CylinderGeometry(0.05, 0.055, 0.07, 12), matrix: move(0, -hy + 0.01, 0), color: brown, shade: [0.8, 0.9] },
    { geometry: new THREE.SphereGeometry(R * 1.035, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.53), matrix: move(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: hair, shade: [0.9, 1.55] },
  ];
  for (const s of [-1, 1]) {
    parts.push(
      { geometry: new THREE.SphereGeometry(0.075, 14, 10), matrix: move(s * 0.085, 0.115, 0.118, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: hair, shade: [0.95, 1.5] },
      { geometry: new THREE.SphereGeometry(0.082, 16, 12), matrix: move(s * 0.232, 0.085, -0.03, { sy: 1.25, rz: s * 0.42 }), color: hair, shade: [0.85, 1.5] },
      { geometry: new THREE.SphereGeometry(0.036, 10, 8), matrix: move(s * 0.178, 0.132, -0.02, { sx: 0.7 }), color: '#ffc92e' },
      { geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: move(s * 0.17, 0.178, -0.02, { rz: s * 0.5 }), color: '#ffc92e' },
      { geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: move(s * 0.21, 0.165, -0.02, { rz: -s * 0.9 }), color: '#ffc92e' },
    );
  }
  skull.add(solid(parts));
  const f = face(R);
  Object.values(f).forEach((m) => skull.add(m));
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.118, 0.558, 0);
    shoulder.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.046, 0.07, 4, 10), matrix: move(0, -0.05, 0), color: cloth },
      { geometry: new THREE.CapsuleGeometry(0.034, 0.15, 4, 10), matrix: move(0, -0.175, 0), color: brown, shade: [0.92, 1.02] },
      { geometry: new THREE.SphereGeometry(0.047, 12, 10), matrix: move(0, -0.285, 0), color: brown },
    ]));
    body.add(shoulder);
    return shoulder;
  });
  const who = { group: g, body, head, face: f, arms, size };
  look(who, 'open', 'smile');
  return who;
}
const DOWN = V(0, -1, 0), W = V(0, 0, 0), T = new THREE.Matrix4();
/** An arm lifted out to its side by `out` (0 down, 1.57 level, 3 up), the hand brought `forward` towards the class. */
export function armPose(who, i, out, forward = 0) {
  W.set((i ? 1 : -1) * Math.sin(out), -Math.cos(out), forward).normalize();
  who.arms[i].quaternion.setFromUnitVectors(DOWN, W);
}
/** Point an arm at a place (in the space the child stands in); `k` is how far from where it is now to there. */
export function armTo(who, i, x, y, z, k = 1) {
  const arm = who.arms[i];
  who.body.updateMatrix();
  who.group.updateMatrix();
  T.multiplyMatrices(who.group.matrix, who.body.matrix).invert();
  W.set(x, y, z).applyMatrix4(T).sub(arm.position).normalize();
  const to = new THREE.Quaternion().setFromUnitVectors(DOWN, W);
  if (k >= 1) arm.quaternion.copy(to); else arm.quaternion.slerp(to, k);
}
/** Where a hand is, in the space the child stands in. */
export function handAt(who, i, out = new THREE.Vector3()) {
  who.body.updateMatrix(); who.group.updateMatrix(); who.arms[i].updateMatrix();
  return out.set(0, -0.3, 0).applyMatrix4(who.arms[i].matrix).applyMatrix4(who.body.matrix).applyMatrix4(who.group.matrix);
}

/* ------------------------------------------------------- can and sun -- */

/** A little watering can with a kind face, `h` tall, pouring to the right. Its middle is at 0 0 0. */
export function makeCan(h) {
  const r = h * 0.5, group = new THREE.Group(), color = '#ff8f3a', trim = '#e36d1c';
  const end = V(r + h * 0.62, h * 0.48, 0);
  const spout = curveOf([[r * 0.7, -h * 0.22, 0], [r + h * 0.26, h * 0.02, 0], [end.x, end.y, 0]]), along = spout.getTangent(1);
  const tilt = Math.atan2(along.y, along.x) - Math.PI / 2;
  group.add(solid([
    { geometry: new THREE.CylinderGeometry(r * 0.92, r, h, 30), matrix: move(0, 0, 0), color, shade: [0.9, 1.06] },
    { geometry: new THREE.TorusGeometry(r * 0.92, h * 0.04, 8, 30), matrix: move(0, h / 2, 0, { rx: Math.PI / 2 }), color: trim },
    { geometry: new THREE.TorusGeometry(r, h * 0.035, 8, 30), matrix: move(0, -h / 2 + h * 0.03, 0, { rx: Math.PI / 2 }), color: trim },
    { geometry: rodAlong(spout, (u) => h * (0.095 - 0.03 * u), { sides: 12, steps: 12 }), color, shade: [0.92, 1.05] },
    { geometry: new THREE.CylinderGeometry(h * 0.17, h * 0.07, h * 0.14, 16), matrix: move(end.x + along.x * h * 0.05, end.y + along.y * h * 0.05, 0, { rz: tilt }), color: trim },
    // The handle, over the top: the child holds it there.
    { geometry: new THREE.TorusGeometry(r * 0.78, h * 0.045, 8, 22, Math.PI), matrix: move(0, h * 0.5, 0), color: trim },
  ], skin(0.6)));
  const face = tinyFace(h * 0.5, { cheek: '#ffd0a0' });
  face.group.position.set(0, h * 0.02, r * 1.0);
  face.look('happy', 'smile');
  group.add(face.group);
  return { group, face, rose: end.clone().add(V(along.x * h * 0.14, along.y * h * 0.14, 0)), handle: V(0, h * 0.5 + r * 0.78, 0) };
}

/** A round smiling sun, `r` its half-width, with long soft rays to each of `reach` ([x, y] from its middle). */
export function makeSun(r, reach) {
  const group = new THREE.Group();
  const crown = [];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2, long = (i % 2 ? 0.34 : 0.5) * r, ray = new THREE.Shape();
    ray.moveTo(-0.11 * r, 0); ray.lineTo(0.11 * r, 0); ray.lineTo(0.03 * r, long); ray.absarc(0, long, 0.03 * r, 0, Math.PI, false); ray.closePath();
    crown.push({ geometry: new THREE.ShapeGeometry(ray, 6), matrix: move(1.2 * r * Math.cos(a), 1.2 * r * Math.sin(a), 0, { rz: a - Math.PI / 2 }), color: '#ffb300' });
  }
  const rays = solid(crown, flatSkin());
  const disc = solid([{ geometry: new THREE.SphereGeometry(r, 30, 20), matrix: move(0, 0, 0, { sz: 0.35 }), color: '#ffc928', shade: [0.96, 1.05] }], flatSkin());
  const face = tinyFace(r * 0.95, { ink: '#8a4a10', cheek: '#ff9a4d' });
  face.group.position.z = r * 0.37;
  face.look('happy', 'smile');
  group.add(rays, disc, face.group);
  const beams = reach.map(([x, y]) => {
    const long = Math.hypot(x, y), beam = new THREE.Shape();
    beam.moveTo(1.75 * r, -0.03); beam.lineTo(long, -0.075); beam.lineTo(long, 0.075); beam.lineTo(1.75 * r, 0.03); beam.closePath();
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(beam), new THREE.MeshBasicMaterial({ color: '#ffe14f', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    mesh.rotation.z = Math.atan2(y, x);
    mesh.position.z = -0.02;
    group.add(mesh);
    return mesh;
  });
  return { group, rays, beams, face };
}
