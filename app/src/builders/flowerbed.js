/**
 * The flower bed of the "names of flowers" lesson (tools/build/flowers.js),
 * and what grows in it.
 *
 *   baghbed      a low bed of earth that curves round the child: brown soil
 *                along its middle, soft grass along its edges, a lip of turf
 *                over its side, and a small round pond set into it
 *   baghflower   ONE flower plant, made by hand: a rose, a sunflower, a
 *                marigold, a lotus, a hibiscus or a jasmine. It waits in the
 *                bed as a small plant in bud; on its own step its stem rises,
 *                its leaves unfold and its bud opens petal by petal; after,
 *                it stays, a little paler, while the next one is named
 *   baghsun      the sun the sunflower turns its face to: round, with a friendly face
 *   baghgarland  a garland of marigolds that is strung flower by flower
 *   baghflag     a small flag of India on a stick: the lotus is its flower
 *   baghflier    a butterfly that goes from flower to flower
 *
 * ## Why the flowers are made here and not downloaded
 *
 * The lesson had six real flowers (models) in six pots, each a few
 * centimetres of petals at the far end of a platform: the jasmine was a green
 * bush, the hibiscus a dark knot, and nothing happened to any of them. A
 * flower drawn for a child is drawn the way a picture book draws one: its
 * face turned to the child, its petals plain and few enough to see, the thing
 * that tells it from the others made large (the rose's layers and thorns, the
 * sunflower's brown middle and gold rays, the marigold's ruffled ball, the
 * lotus on its water, the hibiscus's long red tongue, the jasmine's white
 * stars). Made here, each petal is also a thing of its own on a hinge, so the
 * bud can open in front of the child.
 *
 * ## Why nothing is drawn round the flower
 *
 * The flower that is being named is shown by light: it is a little bigger and
 * in full colour, and every other plant goes pale, as if a thin sheet of the
 * page lay over it.
 *
 * Everything is worked out from the seconds into the step (lesson-seconds.js):
 * the same on every headset, and still on Pause.
 *
 * All of it is drawn here and downloads nothing.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Out past its place and back, as a thing that pops up does. */
const pop = (k) => { const c = clamp01(k); return c < 1 ? 1 - Math.pow(1 - c, 3) * Math.cos(c * 7) : 1; };
/** Up and down again, once. */
const bump = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k));
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const mix = (a, b, k) => a + (b - a) * k;
const rad = (deg) => (deg * Math.PI) / 180;
const numbers = (text) => String(text ?? '').split(/[\s,]+/).filter(Boolean).map(Number).filter(Number.isFinite);

/** A matt skin that takes its colours from the corners of what it covers. */
const skin = (roughness = 0.85) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0, side: THREE.DoubleSide });

/** No part of this throws or takes a shadow: thin petals shadowing one another are blotches, not shade. */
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

/** A soft round light: white in its middle, fading to nothing at its edge. One picture, shared. */
let dot = null;
function softDot() {
  if (dot) return dot;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const c = canvas.getContext('2d');
  const fade = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, 'rgba(255,255,255,1)');
  fade.addColorStop(0.4, 'rgba(255,255,255,0.6)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = fade;
  c.fillRect(0, 0, 64, 64);
  dot = new THREE.CanvasTexture(canvas);
  return dot;
}
const glow = (color) => new THREE.MeshBasicMaterial({ map: softDot(), color, transparent: true, opacity: 0, depthWrite: false });

/* ------------------------------------------------------------- the bed -- */

AFRAME.registerComponent('baghbed', {
  schema: {
    /** The bed is part of a ring round its own place (where the child is): how far off its middle line is, in metres. */
    radius: { type: 'number', default: 2.1 },
    /** How far round it goes to each side of straight ahead, in degrees; its ends are round. */
    half: { type: 'number', default: 36 },
    /** Metres from its near edge to its far edge, and up to its top. */
    wide: { type: 'number', default: 0.72 },
    high: { type: 'number', default: 0.5 },
    seed: { type: 'number', default: 5 },
    earth: { type: 'color', default: '#96592e' },
    soil: { type: 'color', default: '#7d4a25' },
    grass: { type: 'color', default: '#6fc54a' },
    /** Where a plant stands, in degrees round: the soil is darker there, as watered soil is. */
    places: { type: 'string', default: '' },
    /** The pond: degrees round, metres nearer the child than the middle line, and its radius. None: no pond. */
    pond: { type: 'string', default: '' },
  },

  init() {
    const { radius: R, wide: w, high: h, seed } = this.data;
    const random = seeded(seed);
    const A = rad(this.data.half), cap = (w / 2) / R;
    const earth = new THREE.Color(this.data.earth), soil = new THREE.Color(this.data.soil), grass = new THREE.Color(this.data.grass);
    const places = numbers(this.data.places).map(rad);
    const pond = numbers(this.data.pond);
    const hasPond = pond.length === 3;
    const pondAt = hasPond ? rad(pond[0]) : 0, pondNear = hasPond ? pond[1] : 0, pondR = hasPond ? pond[2] : 0;

    /** Half the bed's width where it is `a` round: all of it along the bed, and less and less round its two ends. */
    const half = (a) => { const over = Math.abs(a) - A; return over <= 0 ? w / 2 : Math.sqrt(Math.max(0, (w / 2) ** 2 - (R * over) ** 2)); };
    /** The near edge swells towards the child where the pond is, to hold it. */
    const swell = (a) => (hasPond ? Math.max(0, pondNear + pondR - w / 2 + 0.1) * Math.exp(-((((a - pondAt) * R) / (pondR * 1.25)) ** 2)) : 0);
    const inner = (a) => R - half(a) - swell(a) * (half(a) / (w / 2));
    const outer = (a) => R + half(a);
    const round = (u) => mix(-A - cap, A + cap, u);
    const put = (p, a, r, y) => p.set(r * Math.sin(a), y, -r * Math.cos(a));
    const cloud = (x, y) => 0.5 * Math.sin(x * 3.1 + seed) * Math.cos(y * 4.3 + seed * 1.7) + 0.5 * Math.sin(x * 7.7 + y * 5.9 + 2 * seed);

    const pieces = [];

    // The top: soil along the middle, grass along both edges and round the ends, the line between them soft and wavy.
    const far = grass.clone().multiplyScalar(0.86), damp = soil.clone().multiplyScalar(0.72);
    pieces.push({
      geometry: sheet(170, 16,
        (u, v, p) => { const a = round(u); put(p, a, mix(inner(a), outer(a), v), h + 0.02 * Math.sin(Math.PI * v)); },
        (u, v, c) => {
          const a = round(u), near = inner(a), away = outer(a), r = mix(near, away, v);
          const middle = (near + away) / 2, d = Math.abs(r - middle) / Math.max(1e-6, (away - near) / 2);
          const wave = 0.07 * Math.sin(a * 47 + seed) + 0.04 * Math.sin(a * 113 + 1);
          const grassy = Math.max(smooth((d - 0.52 - wave) / 0.18), smooth((Math.abs(a) - A + cap * 0.15) / (cap * 0.6)));
          let watered = 0;
          for (const at of places) watered = Math.max(watered, Math.exp(-((Math.hypot((a - at) * R, r - R) / 0.13) ** 2)));
          c.copy(soil).multiplyScalar(1 + 0.07 * cloud(a * R, r)).lerp(damp, watered * 0.8);
          c.lerp(v > 0.5 ? far : grass, grassy);
          c.multiplyScalar(1 + 0.04 * Math.sin(u * 211 + v * 9));
        }),
    });

    // Its side, all the way round: dark under the turf, warm brown below, with soft lighter and darker clouds in it and no stones.
    const humus = earth.clone().multiplyScalar(0.5), low = earth.clone().multiplyScalar(1.08);
    const side = (edge, out) => sheet(170, 6,
      (u, v, p) => { const a = round(u); put(p, a, edge(a) + out * 0.035 * v, h * (1 - v)); },
      (u, v, c) => {
        const under = v * h, a = round(u);
        c.copy(humus).lerp(earth, smooth(under / 0.16)).lerp(low, smooth((under - 0.2) / 0.4) * 0.6);
        c.multiplyScalar((1 + 0.06 * cloud(a * R * 1.3, under)) * (out > 0 ? 0.8 : 1));
      });
    pieces.push({ geometry: side(inner, -1) }, { geometry: side(outer, 1) });

    // The lip of turf that hangs over the near side: scalloped, as a cloth edge is.
    const lipDark = grass.clone().multiplyScalar(0.78);
    pieces.push({
      geometry: sheet(340, 3,
        (u, v, p) => {
          const a = round(u), along = a * R;
          const hang = (0.04 + 0.04 * Math.abs(Math.sin(along * 14 + seed)) + 0.018 * Math.abs(Math.sin(along * 37))) * Math.min(1, half(a) / (w * 0.2));
          put(p, a, inner(a) - 0.012 - 0.012 * Math.sin(v * Math.PI), h + 0.014 - v * hang);
        },
        (u, v, c) => c.copy(grass).lerp(lipDark, v * 0.9)),
    });

    // Grass standing along both edges and round the ends.
    const greens = [grass.clone().multiplyScalar(1.1), grass.clone(), grass.clone().multiplyScalar(0.85)];
    const blade = (a, r, tall, lean) => {
      const wideAt = 0.02 + random() * 0.012;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-wideAt / 2, 0, 0, wideAt / 2, 0, 0, lean * tall, tall, 0], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.4, 0.9, 0, 0.4, 0.9, 0, 0.4, 0.9], 3));
      const c = greens[Math.floor(random() * 3)], tip = c.clone().multiplyScalar(1.15);
      g.setAttribute('color', new THREE.Float32BufferAttribute([c.r, c.g, c.b, c.r, c.g, c.b, tip.r, tip.g, tip.b], 3));
      pieces.push({ geometry: g, matrix: move(r * Math.sin(a), h + 0.012, -r * Math.cos(a), { ry: -a }) });
    };
    for (let i = 0; i < 230; i += 1) { const a = round(random()); blade(a, inner(a) + random() * 0.05, 0.05 + random() * 0.07, (random() - 0.5) * 0.7); }
    for (let i = 0; i < 130; i += 1) { const a = round(random()); blade(a, outer(a) - random() * 0.09, 0.05 + random() * 0.08, (random() - 0.5) * 0.7); }

    const group = new THREE.Group();

    if (hasPond) {
      const at = V(0, 0, 0);
      put(at, pondAt, R - pondNear, h + 0.03);
      const here = (x, y, z, more) => move(at.x + x, at.y + y, at.z + z, more);
      // The sand the pond lies in, and smooth stones round its rim.
      pieces.push({
        geometry: sheet(48, 2,
          (u, v, p) => { const a = u * Math.PI * 2, r = pondR - 0.02 + v * 0.11; p.set(r * Math.cos(a), -0.008, r * Math.sin(a)); },
          (u, v, c) => c.set('#e3cfa4').multiplyScalar(1 - 0.12 * v)),
        matrix: here(0, 0, 0),
      });
      const stones = ['#efe6d2', '#dccbab', '#cdb994', '#e6d8bb', '#c4b192'];
      const count = 23;
      for (let k = 0; k < count; k += 1) {
        const a = (k / count) * Math.PI * 2 + 0.1 * (random() - 0.5), big = 0.036 + random() * 0.018, r = pondR + 0.03 + 0.012 * (random() - 0.5);
        pieces.push({
          geometry: new THREE.SphereGeometry(big, 10, 8),
          matrix: here(r * Math.cos(a), 0.006, r * Math.sin(a), { sx: 1.15, sy: 0.58, sz: 1, ry: random() * 3 }),
          color: stones[k % stones.length], shade: [0.82, 1.08],
        });
      }
      // The water: paler in the middle, with two soft glints on it.
      const deep = new THREE.Color('#2b9bd6'), pale = new THREE.Color('#86d2f4');
      const water = [{
        geometry: sheet(56, 6,
          (u, v, p) => { const a = u * Math.PI * 2; p.set(v * pondR * Math.cos(a), 0, v * pondR * Math.sin(a)); },
          (u, v, c) => c.copy(pale).lerp(deep, Math.pow(v, 1.6))),
      }];
      for (const [r, from, to] of [[0.62, 3.5, 4.3], [0.8, 3.75, 4.2]]) {
        water.push({
          geometry: sheet(10, 1,
            (u, v, p) => { const a = mix(from, to, u), rr = pondR * (r + (v - 0.5) * 0.05 * Math.sin(Math.PI * u)); p.set(rr * Math.cos(a), 0.003, rr * Math.sin(a)); },
            (u, v, c) => c.set('#f2fbff')),
        });
      }
      const pool = new THREE.Mesh(join(water), skin(0.3));
      pool.position.copy(at);
      group.add(pool);
    }

    group.add(new THREE.Mesh(join(pieces), skin(1)));
    this.el.setObject3D('mesh', quiet(group));
  },

  remove() { clear(this.el, ['mesh']); },
});

/* ------------------------------------------------- what flowers are made of -- */

const GREEN = { stem: '#46a83a', leaf: '#5cbd45', edge: '#35912c', vein: '#c4ec98', stalk: '#55b241' };

/**
 * One leaf, lying along +x from its stalk at 0 0 0, its face to +z. `fat`
 * says where it is widest (small: near the stalk, as a heart-shaped leaf is),
 * `teeth` how deeply its edge is cut, `veins` how many side veins it has.
 */
function leafGeometry(long, wide, { light = GREEN.leaf, dark = GREEN.edge, vein = GREEN.vein, fat = 0.72, teeth = 0, veins = 4, stalk = 0.05 } = {}) {
  const outline = (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, fat)), 0.85) * (1 - teeth * (0.5 + 0.5 * Math.cos(u * Math.PI * 22)));
  // Folded a little along its middle (the two halves rise towards the child) and its tip bending away.
  const lift = (u, y) => 0.32 * Math.abs(y) - 0.1 * long * u * u + 0.008 * Math.sin(u * 9.4) * (Math.abs(y) / (wide / 2));
  const lightC = new THREE.Color(light), darkC = new THREE.Color(dark);
  const pieces = [];
  pieces.push({
    geometry: sheet(22, 8,
      (u, v, p) => { const y = (v * 2 - 1) * (wide / 2) * outline(u); p.set(stalk + u * long, y, lift(u, y)); },
      (u, v, c) => { const k = Math.abs(v * 2 - 1); c.copy(lightC).lerp(darkC, Math.pow(k, 1.6) * 0.75).multiplyScalar((v < 0.5 ? 0.9 : 1.02) * (0.96 + 0.1 * u)); }),
  });
  // The rib down its middle, and the veins to each side.
  const veinC = new THREE.Color(vein);
  const strip = (from, to, thick) => sheet(6, 1,
    (u, v, p) => {
      const along = mix(from[0], to[0], u), y = mix(from[1], to[1], u) * (wide / 2) * outline(mix(from[0], to[0], u));
      const t = thick * (1 - 0.7 * u);
      const dx = (to[0] - from[0]) * long, dy = (to[1] - from[1]) * (wide / 2);
      const len = Math.hypot(dx, dy) || 1;
      const off = (v - 0.5) * t;
      p.set(stalk + along * long + (-dy / len) * off, y + (dx / len) * off, lift(along, y) + 0.004);
    },
    (u, v, c) => c.copy(veinC));
  pieces.push({ geometry: strip([0, 0], [0.95, 0], Math.max(0.006, wide * 0.07)) });
  for (let i = 0; i < veins; i += 1) {
    const k = 0.14 + (0.5 * i) / Math.max(1, veins - 1);
    for (const s of [-1, 1]) pieces.push({ geometry: strip([k, 0], [k + 0.2, s * 0.78], Math.max(0.004, wide * 0.035)) });
  }
  if (stalk > 0.01) pieces.push({ geometry: rodAlong(curveOf([[0, 0, 0], [stalk * 0.5, 0, 0.004], [stalk + 0.02, 0, 0]]), Math.max(0.005, wide * 0.045), { sides: 6, steps: 3 }), color: dark });
  return join(pieces);
}

/** Where a petal is widest and how it ends: each takes 0 at the foot to 1 at the tip and gives the share of its width there. */
const SHAPE = {
  /** A rose's: widest above the middle, a round top. */
  round: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 1.35)), 0.5),
  /** A sunflower's ray: widest low down, a long point. */
  point: (u) => 2.6 * Math.sqrt(u) * (1 - u),
  /** A lotus's: widest in the middle, a soft point. */
  lotus: (u) => (Math.pow(u, 0.6) * Math.pow(1 - u, 0.85)) / 0.374,
  /** A marigold's: a short wide frill. */
  frill: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 1.7)), 0.42),
  /** A jasmine's: a narrow oval. */
  oval: (u) => Math.pow(4 * u * (1 - u), 0.6),
  /** A hibiscus's: as wide as it is long. */
  broad: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 1.5)), 0.45),
};

/**
 * One petal: its foot at 0 0 0, its tip along +y, its face to +z. `cup` is
 * how far its two edges come forward, `curl` how far its tip bends forward
 * (or back, if less than nothing), `ruffle` how wavy its edge is.
 * `paint(edge, along, colour)` paints it: `edge` 0 down its middle to 1 at
 * either edge, `along` 0 at the foot to 1 at the tip.
 */
function petalGeometry(long, wide, { across = 6, along = 8, shape = SHAPE.round, cup = 0.3, curl = 0, ruffle = 0, waves = 5, paint }) {
  return sheet(across, along,
    (a, l, p) => {
      const sideways = a * 2 - 1, half = (wide / 2) * shape(Math.min(l, 0.985));
      p.set(sideways * half, l * long,
        cup * sideways * sideways * half + curl * long * l * l * l + ruffle * long * Math.sin(sideways * Math.PI * waves * 0.5 + 1) * l * l);
    },
    (a, l, c) => paint(Math.abs(a * 2 - 1), l, c));
}

const HELD = { m: new THREE.Matrix4(), n: new THREE.Matrix4(), c: new THREE.Color(), v: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3() };

/** Put petal `i` of `mesh` on its hinge: `turn` round the flower's axis, `r0` out from it and `z0` along it, lying back `lie` (0 flat, a quarter turn straight up the axis). */
function setPetal(mesh, i, turn, r0, z0, lie, size, roll = 0) {
  const { m, n } = HELD;
  m.makeRotationZ(turn);
  m.multiply(n.makeTranslation(0, r0, z0));
  m.multiply(n.makeRotationX(lie));
  if (roll) m.multiply(n.makeRotationY(roll));
  m.multiply(n.makeScale(size, size, size));
  mesh.setMatrixAt(i, m);
}

/**
 * A flower head: rings of petals round its own axis (+z), every petal on a
 * hinge at its foot. Shut, the petals stand along the axis together, as in a
 * bud; open, each lies back as far as its ring does. `sets` is the petals by
 * shape: each set is drawn in one go however many petals it has. A ring is
 * `{ n, r0, z0, tilt, shut, turn, size, small, from, span, tint }`: how many,
 * where their feet are, how far they lie back open and shut (radians up from
 * flat), where the first one is round the axis, how big they are open and
 * (as a share of that) in the bud, and the part of the opening they open in.
 */
function bloomOf(sets, material) {
  const group = new THREE.Group();
  const made = sets.map((set) => {
    const count = set.rings.reduce((n, ring) => n + ring.n, 0);
    const mesh = new THREE.InstancedMesh(set.geometry, material, count);
    mesh.frustumCulled = false;
    let i = 0;
    for (const ring of set.rings) {
      for (let k = 0; k < ring.n; k += 1, i += 1) mesh.setColorAt(i, HELD.c.set(ring.tint ? ring.tint[k % ring.tint.length] : '#ffffff'));
    }
    mesh.instanceColor.needsUpdate = true;
    group.add(mesh);
    return { mesh, rings: set.rings };
  });
  /** `open` 0 a bud to 1 open; `t` the seconds, for the little breath of the petals; `breath` how big that is. */
  const pose = (open, t = 0, breath = 0) => {
    for (const { mesh, rings } of made) {
      let i = 0;
      for (const ring of rings) {
        const { n, r0 = 0, z0 = 0, tilt = 0.3, shut = 1.45, turn = 0, size = 1, small = 0.5, from = 0, span = 0.5, roll = 0 } = ring;
        for (let k = 0; k < n; k += 1, i += 1) {
          // Petal after petal: each starts a little after the one before it.
          const o = smooth((open - from - Math.max(0, 1 - from - span) * (k / n)) / span);
          const lie = mix(shut, tilt, o) + breath * Math.sin(t * 1.7 + k * 2.1 + r0 * 90);
          setPetal(mesh, i, turn + (k / n) * Math.PI * 2, r0 * mix(0.45, 1, o), z0 * mix(0.6, 1, o), lie, size * mix(small, 1, o), roll * (1 - o));
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  return { group, pose };
}

/** A stem: a rod through `points` (the first at the ground), from `radius[0]` thick at the foot to `radius[1]` at the top. */
function stemOf(points, radius, color, material, { sides = 10, steps = 28 } = {}) {
  const curve = curveOf(points);
  const mesh = new THREE.Mesh(join([{ geometry: rodAlong(curve, (u) => mix(radius[0], radius[1], u), { sides, steps }), color, shade: [0.9, 1.08] }]), material);
  const top = points[points.length - 1][1];
  /** Where the stem is, `high` up it. */
  const at = (high) => { const q = curve.getPoint(clamp01(high / top)); return V(q.x, high, q.z); };
  return { mesh, top, at };
}

/** Leaves on hinges up a stem. Each is `{ side, at, up }` (which side, how high, how far it points up in degrees) and whatever `geometryOf` needs. */
function leavesOn(group, stem, list, geometryOf, material) {
  return list.map((leaf, i) => {
    const hinge = new THREE.Group();
    const home = stem.at(leaf.at);
    const lean = rad(leaf.side > 0 ? leaf.up : 180 - leaf.up);
    const blade = new THREE.Mesh(geometryOf(leaf), material);
    // Its tip a little towards the child, and each turned a little on its own rib, no two alike.
    blade.rotation.set((i % 2 ? -1 : 1) * 0.14, -0.2, 0);
    blade.position.x = 0.012;
    hinge.add(blade);
    hinge.rotation.z = lean;
    group.add(hinge);
    return { hinge, home, lean, share: leaf.at / stem.top, i };
  });
}

/** The leaves as the stem is `up` (a share of its height): each opens as the stem passes it, and they move a little. */
function poseLeaves(leaves, up, g, t) {
  for (const leaf of leaves) {
    const open = pop((up - (0.08 + 0.8 * leaf.share)) / 0.22);
    leaf.hinge.position.set(leaf.home.x, leaf.home.y * up, leaf.home.z);
    leaf.hinge.scale.setScalar(Math.max(0.001, open * mix(0.62, 1, g)));
    leaf.hinge.rotation.z = leaf.lean + 0.022 * Math.sin(t * 1.3 + leaf.i * 1.7);
  }
}

/** A side stalk off a stem, on a hinge where it leaves it: from `at` up the stem to the place `to`. */
function branchOf(group, stem, at, to, radius, color, material) {
  const hinge = new THREE.Group();
  const home = stem.at(at);
  const rel = V(...to).sub(home);
  hinge.add(new THREE.Mesh(join([{
    geometry: rodAlong(curveOf([[0, 0, 0], [rel.x * 0.55, rel.y * 0.35, rel.z * 0.5], [rel.x * 0.95, rel.y * 0.8, rel.z * 0.9], [rel.x, rel.y, rel.z]]), radius, { sides: 7, steps: 10 }),
    color,
  }]), material));
  group.add(hinge);
  return { hinge, home, rel };
}

/** How small a plant is while it waits in bud, as a share of its full height. */
const WAITING = 0.5;

/* ------------------------------------------------------------- the rose -- */

function roseOf(mat) {
  const group = new THREE.Group();
  const green = mat(0.8), red = mat(0.5);
  const TOP = 0.76;
  const stem = stemOf([[0, -0.02, 0], [0.02, 0.24, 0], [-0.018, 0.5, 0], [0, TOP, 0.01]], [0.021, 0.014], '#3f9238', green);
  group.add(stem.mesh);

  // Its thorns: one to each side in turn, up the stem.
  const THORNS = [0.11, 0.2, 0.29, 0.38, 0.47, 0.56, 0.64];
  const thorns = new THREE.InstancedMesh(
    join([{ geometry: new THREE.ConeGeometry(0.017, 0.074, 7), matrix: move(0, 0.037, 0), color: '#d2603f', shade: [0.7, 1.3] }]), green, THORNS.length);
  thorns.frustumCulled = false;
  for (let i = 0; i < THORNS.length; i += 1) thorns.setColorAt(i, HELD.c.set('#ffffff'));
  group.add(thorns);
  // The soft light that touches each thorn as the voice comes to it.
  const lights = new THREE.InstancedMesh(new THREE.CircleGeometry(0.085, 24), glow('#ffe98a'), THORNS.length);
  lights.material.opacity = 0.95;
  lights.frustumCulled = false;
  lights.renderOrder = 4;
  group.add(lights);

  // Its leaves: three leaflets to a leaf, their edges toothed.
  const leaflet = (l, w) => leafGeometry(l, w, { light: '#48a845', dark: '#2b7e33', vein: '#b9e6a0', teeth: 0.13, veins: 3, stalk: 0.012 });
  const leaf = ({ long }) => join([
    { geometry: rodAlong(curveOf([[0, 0, 0], [long * 0.25, 0, 0.004], [long * 0.5, 0, 0]]), 0.007, { sides: 6, steps: 4 }), color: '#3f9238' },
    { geometry: leaflet(long * 0.54, long * 0.34), matrix: move(long * 0.46, 0, 0) },
    { geometry: leaflet(long * 0.44, long * 0.28), matrix: move(long * 0.26, 0, 0.003, { rz: 0.95 }) },
    { geometry: leaflet(long * 0.44, long * 0.28), matrix: move(long * 0.26, 0, 0.003, { rz: -0.95 }) },
  ]);
  const leaves = leavesOn(group, stem, [
    { side: -1, at: 0.09, long: 0.24, up: 22 }, { side: 1, at: 0.13, long: 0.26, up: 26 },
    { side: -1, at: 0.33, long: 0.31, up: 30 }, { side: 1, at: 0.47, long: 0.29, up: 34 },
  ], leaf, green);

  // The flower: layer inside layer of round petals, deep red, each with a paler rim so that the layers can be told apart.
  const deep = new THREE.Color('#7d0719'), body = new THREE.Color('#c20f28'), rim = new THREE.Color('#ef4a63');
  const paint = (edge, along, c) => {
    c.copy(deep).lerp(body, smooth(along * 1.7));
    c.lerp(rim, Math.max(smooth((along - 0.84) / 0.16) * 0.8, smooth((edge - 0.78) / 0.22) * 0.5 * smooth(along * 2.2)));
  };
  const petal = (long, wide, curl) => petalGeometry(long, wide, { across: 8, along: 9, shape: SHAPE.round, cup: 0.42, curl, paint });
  const sepal = petalGeometry(0.12, 0.05, { across: 4, along: 5, shape: SHAPE.point, cup: 0.3, paint: (edge, along, c) => c.set('#3f9238').multiplyScalar(0.9 + 0.25 * along) });
  const head = new THREE.Group();
  head.rotation.order = 'YXZ';
  const greenBloom = bloomOf([{ geometry: sepal, rings: [{ n: 5, r0: 0.012, z0: -0.012, tilt: -0.35, shut: 1.32, turn: 0.3, small: 0.75, from: 0, span: 0.35 }] }], green);
  const bloom = bloomOf([
    { geometry: petal(0.2, 0.215, -0.22), rings: [{ n: 5, r0: 0.016, z0: 0, tilt: 0.4, shut: 1.46, turn: 0, small: 0.5, from: 0.08, span: 0.38 }] },
    { geometry: petal(0.17, 0.18, -0.12), rings: [{ n: 5, r0: 0.013, z0: 0.012, tilt: 0.8, shut: 1.48, turn: 0.63, small: 0.52, from: 0.3, span: 0.36 }] },
    { geometry: petal(0.135, 0.14, -0.05), rings: [{ n: 4, r0: 0.01, z0: 0.02, tilt: 1.1, shut: 1.5, turn: 0.3, small: 0.55, from: 0.5, span: 0.34 }] },
    { geometry: petal(0.105, 0.105, 0), rings: [{ n: 3, r0: 0.006, z0: 0.024, tilt: 1.36, shut: 1.52, turn: 1.1, small: 0.6, from: 0.66, span: 0.3, roll: 0.3 }] },
  ], red);
  // The green cup under it.
  head.add(new THREE.Mesh(join([{ geometry: new THREE.SphereGeometry(0.03, 12, 8), matrix: move(0, 0, -0.02, { sz: 1.2 }), color: '#3f9238' }]), green));
  head.add(greenBloom.group, bloom.group);
  group.add(head);

  return {
    group,
    pose({ g, open, t, lit, fact, peek }) {
      const up = mix(WAITING, 1, g);
      stem.mesh.scale.set(mix(0.6, 1, g), up, mix(0.6, 1, g));
      poseLeaves(leaves, up, g, t);
      // The thorns come out as the stem passes them; when the voice comes to them they swell, one after another.
      for (const [i, high] of THORNS.entries()) {
        const s = i % 2 ? 1 : -1, at = stem.at(high);
        const out = smooth((up - 0.15 - 0.8 * (high / TOP)) / 0.15) * (0.8 + 0.6 * lit * pop((fact - 0.14 * i) / 0.5));
        HELD.m.compose(HELD.v.set(at.x + s * 0.012, high * up, 0.004), HELD.q.setFromEuler(HELD.e.set(0, 0, -s * 1.05)), HELD.s.setScalar(Math.max(0.001, out)));
        thorns.setMatrixAt(i, HELD.m);
        // The light: on each thorn as it swells, and gone again.
        const touched = lit * bump((fact - 0.14 * i) / 1.15);
        thorns.setColorAt(i, HELD.c.setRGB(1 + 0.55 * touched, 1 + 0.5 * touched, 1 + 0.25 * touched));
        HELD.m.compose(HELD.v.set(at.x + s * 0.05, high * up + 0.022, 0.03), HELD.q.identity(), HELD.s.setScalar(Math.max(0.001, touched)));
        lights.setMatrixAt(i, HELD.m);
      }
      thorns.instanceMatrix.needsUpdate = true;
      thorns.instanceColor.needsUpdate = true;
      lights.instanceMatrix.needsUpdate = true;
      const top = stem.at(TOP);
      head.position.set(top.x, TOP * up, top.z + 0.02);
      // A bud stands up; the open flower looks at the child.
      head.rotation.set(mix(-1.3, -0.2, smooth(open * 1.5)), 0.06 * Math.sin(t * 0.8), 0.05 * Math.sin(t * 0.7));
      head.scale.setScalar(mix(0.72, 1, smooth(g * 1.2)) * (1 + 0.5 * peek) * (1 + 0.1 * bump((open - 0.86) / 0.14)));
      greenBloom.pose(Math.max(open, peek * 0.9), t, 0);
      bloom.pose(Math.max(open, peek * 0.42), t, 0.012 * lit);
    },
    /** Where its scent leaves it. */
    nose: [0, TOP + 0.18, 0.1],
  };
}

/* -------------------------------------------------------- the sunflower -- */

function sunflowerOf(mat) {
  const group = new THREE.Group();
  const green = mat(0.8), gold = mat(0.85), brown = mat(0.9);
  const TOP = 1.1;
  const stem = stemOf([[0, -0.02, 0], [0.02, 0.3, 0], [-0.02, 0.7, 0], [0, TOP - 0.1, 0.01], [0, TOP, 0.03]], [0.032, 0.024], '#5aad3c', green, { sides: 12, steps: 34 });
  group.add(stem.mesh);

  // Broad leaves, widest near the stalk, as a heart is.
  const leaves = leavesOn(group, stem, [
    { side: 1, at: 0.1, long: 0.25, wide: 0.19, up: 24 }, { side: -1, at: 0.16, long: 0.27, wide: 0.2, up: 20 },
    { side: 1, at: 0.42, long: 0.36, wide: 0.27, up: 18 }, { side: -1, at: 0.58, long: 0.35, wide: 0.26, up: 22 },
    { side: 1, at: 0.76, long: 0.28, wide: 0.21, up: 28 },
  ], ({ long, wide }) => leafGeometry(long, wide, { light: '#68bf45', dark: '#3f9a30', vein: '#cdf0a2', fat: 0.5, teeth: 0.05, veins: 4, stalk: 0.07 }), green);

  // The head: a brown middle full of seeds, two rings of golden rays, and green behind.
  const head = new THREE.Group();
  head.rotation.order = 'YXZ';
  const DISC = 0.135;
  const rimBrown = new THREE.Color('#4a2a10'), midBrown = new THREE.Color('#7a4a1b'), heart = new THREE.Color('#9a6a24');
  const disc = new THREE.Mesh(sheet(48, 10,
    (u, v, p) => { const a = u * Math.PI * 2, r = v * DISC; p.set(r * Math.cos(a), r * Math.sin(a), 0.03 * (1 - v * v) + 0.012); },
    (u, v, c) => {
      c.copy(heart).lerp(midBrown, smooth(v * 2.6)).lerp(rimBrown, smooth((v - 0.55) / 0.4));
      // The seeds, in their whorls.
      c.multiplyScalar(1 + 0.16 * Math.sin(u * Math.PI * 2 * 13 + v * 21) * Math.sin(u * Math.PI * 2 * 21 - v * 34));
    }), brown);
  const amber = new THREE.Color('#ee8700'), yellow = new THREE.Color('#ffc400'), tip = new THREE.Color('#ffd42e');
  const ray = (long, wide) => petalGeometry(long, wide, {
    across: 4, along: 7, shape: SHAPE.point, cup: 0.5, curl: -0.08,
    paint: (edge, along, c) => c.copy(amber).lerp(yellow, smooth(along * 2.4)).lerp(tip, smooth((along - 0.6) / 0.4) * 0.7).multiplyScalar(1 - 0.1 * (1 - edge) * (1 - along)),
  });
  const rays = bloomOf([
    // In bud they lean in over the middle and hide it: a pointed yellow bud in its green cup. Open, they lie flat all round it.
    { geometry: ray(0.215, 0.088), rings: [{ n: 17, r0: 0.108, z0: -0.004, tilt: 0.02, shut: 2.2, turn: Math.PI / 17, small: 0.6, from: 0, span: 0.45, tint: ['#ffffff', '#fff2d0'] }] },
    { geometry: ray(0.19, 0.078), rings: [{ n: 17, r0: 0.114, z0: 0.008, tilt: 0.16, shut: 2.05, turn: 0, small: 0.6, from: 0.25, span: 0.45, tint: ['#ffffff', '#fff6dc'] }] },
  ], gold);
  const bract = petalGeometry(0.1, 0.06, { across: 4, along: 5, shape: SHAPE.point, cup: 0.3, paint: (edge, along, c) => c.set('#4f9f35').multiplyScalar(0.9 + 0.25 * along) });
  const bracts = bloomOf([{ geometry: bract, rings: [{ n: 13, r0: 0.098, z0: -0.022, tilt: -0.1, shut: 1.3, turn: 0.2, small: 0.9, from: 0, span: 0.3 }] }], green);
  const behind = new THREE.Mesh(join([{ geometry: new THREE.SphereGeometry(DISC * 1.02, 20, 10), matrix: move(0, 0, -0.03, { sz: 0.42 }), color: '#4f9f35', shade: [0.92, 1.05] }]), green);
  head.add(behind, bracts.group, rays.group, disc);
  group.add(head);

  return {
    group,
    pose({ g, open, t, lit, peek, toSun }) {
      const up = mix(WAITING, 1, g);
      stem.mesh.scale.set(mix(0.55, 1, g), up, mix(0.55, 1, g));
      poseLeaves(leaves, up, g, t);
      const top = stem.at(TOP);
      head.position.set(top.x, TOP * up, top.z + 0.03);
      // A bud looks up. As its stem rises it turns its face to the child, and it opens facing them; later it turns to where the sun is.
      const faced = smooth(Math.max(g * 1.5, open * 4));
      const yaw = toSun ? toSun.yaw : 0, pitch = toSun ? toSun.pitch : -0.06;
      head.rotation.set(mix(-0.95, pitch, faced), yaw * faced + 0.03 * Math.sin(t * 0.7), 0.04 * Math.sin(t * 0.6));
      head.scale.setScalar(mix(0.55, 1, smooth(g * 1.1)) * (1 + 0.5 * peek) * (1 + 0.08 * bump((open - 0.86) / 0.14)));
      bracts.pose(Math.max(open, peek * 0.7), t, 0);
      rays.pose(Math.max(open, peek * 0.4), t, 0.02 * lit);
      disc.scale.setScalar(mix(0.3, 1, smooth(Math.max(open, peek * 0.4) * 2)));
      // In bud the green behind is a small cup, and the yellow of the closed rays stands out of it.
      behind.scale.setScalar(mix(0.56, 1, smooth(Math.max(open, peek * 0.4) * 2)));
    },
    /** Where the middle of its head is, grown, for the turning to the sun. */
    face: [0, TOP, 0.06],
  };
}

/* --------------------------------------------------------- the marigold -- */

/** A marigold's head: ring inside ring of short frilled petals, each ring standing up more than the one outside it, so the whole is a ruffled ball. */
function marigoldHead(material, green) {
  const paint = (edge, along, c) => c.setScalar(mix(0.66, 1.06, smooth(along * 1.3)) * (1 - 0.14 * Math.exp(-edge * edge * 30) * (1 - along)) * (1 - 0.1 * smooth((edge - 0.75) / 0.25)));
  const frill = petalGeometry(1, 0.86, { across: 6, along: 5, shape: SHAPE.frill, cup: 0.34, ruffle: 0.07, waves: 5, paint });
  const deep = ['#f26400', '#f57200', '#ee5c00'], warm = ['#fa8900', '#ff9500', '#f77f00'], bright = ['#ffa800', '#ffb41a'];
  const bloom = bloomOf([{
    geometry: frill,
    rings: [
      { n: 14, r0: 0.046, z0: 0, size: 0.108, tilt: 0.08, shut: 1.5, turn: 0, small: 0.4, from: 0, span: 0.34, tint: deep },
      { n: 13, r0: 0.036, z0: 0.014, size: 0.098, tilt: 0.4, shut: 1.5, turn: 0.2, small: 0.4, from: 0.14, span: 0.34, tint: deep },
      { n: 11, r0: 0.027, z0: 0.026, size: 0.088, tilt: 0.7, shut: 1.5, turn: 0.5, small: 0.42, from: 0.28, span: 0.34, tint: warm },
      { n: 9, r0: 0.018, z0: 0.036, size: 0.074, tilt: 0.98, shut: 1.5, turn: 0.1, small: 0.45, from: 0.42, span: 0.32, tint: warm },
      { n: 6, r0: 0.01, z0: 0.044, size: 0.058, tilt: 1.24, shut: 1.5, turn: 0.7, small: 0.5, from: 0.54, span: 0.3, tint: bright },
      { n: 3, r0: 0.004, z0: 0.048, size: 0.044, tilt: 1.44, shut: 1.52, turn: 0.3, small: 0.55, from: 0.64, span: 0.28, tint: bright },
    ],
  }], material);
  const head = new THREE.Group();
  head.rotation.order = 'YXZ';
  // The green cup the petals stand in.
  head.add(new THREE.Mesh(join([{ geometry: new THREE.CylinderGeometry(0.052, 0.026, 0.075, 12), matrix: move(0, 0, -0.03, { rx: Math.PI / 2 }), color: '#4c9c3c', shade: [0.9, 1.1] }]), green));
  head.add(bloom.group);
  return { head, bloom };
}

/** A marigold's leaf: a rib with narrow toothed leaflets down both sides, as a feather has. */
function featherLeaf(long) {
  const colours = { light: '#58b548', dark: '#37923a', vein: '#bfe8a0', veins: 0, stalk: 0.004, teeth: 0.2 };
  const pieces = [{ geometry: rodAlong(curveOf([[0, 0, 0], [long * 0.5, 0, 0.008], [long, 0, 0]]), 0.006, { sides: 5, steps: 6 }), color: '#4c9c3c' }];
  for (let k = 0; k < 5; k += 1) {
    const x = long * (0.2 + 0.16 * k), l = long * (0.34 - 0.04 * k);
    for (const s of [-1, 1]) pieces.push({ geometry: leafGeometry(l, l * 0.36, colours), matrix: move(x, 0, 0.004, { rz: s * 1.0 }) });
  }
  pieces.push({ geometry: leafGeometry(long * 0.22, long * 0.09, colours), matrix: move(long * 0.94, 0, 0.002) });
  return join(pieces);
}

function marigoldOf(mat) {
  const group = new THREE.Group();
  const green = mat(0.8), orange = mat(0.75);
  const TOP = 0.78;
  const stem = stemOf([[0, -0.02, 0], [0.012, 0.24, 0], [-0.01, 0.52, 0], [0, TOP, 0.02]], [0.023, 0.015], '#4c9c3c', green);
  group.add(stem.mesh);
  const leaves = leavesOn(group, stem, [
    { side: -1, at: 0.07, long: 0.24, up: 18 }, { side: 1, at: 0.11, long: 0.25, up: 22 },
    { side: -1, at: 0.26, long: 0.29, up: 26 }, { side: 1, at: 0.33, long: 0.28, up: 24 },
    { side: -1, at: 0.5, long: 0.2, up: 40 }, { side: 1, at: 0.56, long: 0.18, up: 44 },
  ], ({ long }) => featherLeaf(long), green);

  // Three heads: the big one on top and one on a stalk to each side.
  const main = marigoldHead(orange, green);
  group.add(main.head);
  const sides = [
    { at: 0.42, to: [-0.18, 0.6, 0.04], size: 0.74, from: 0.3 },
    { at: 0.48, to: [0.19, 0.66, 0.03], size: 0.7, from: 0.42 },
  ].map((one) => {
    const branch = branchOf(group, stem, one.at, one.to, 0.011, '#4c9c3c', green);
    const made = marigoldHead(orange, green);
    made.head.position.copy(branch.rel);
    branch.hinge.add(made.head);
    return { ...one, ...branch, ...made };
  });

  return {
    group,
    pose({ g, open, t, lit, peek }) {
      const up = mix(WAITING, 1, g);
      stem.mesh.scale.set(mix(0.6, 1, g), up, mix(0.6, 1, g));
      poseLeaves(leaves, up, g, t);
      const top = stem.at(TOP);
      main.head.position.set(top.x, TOP * up, top.z + 0.02);
      main.head.rotation.set(mix(-1.3, -0.34, smooth(open * 1.5)), 0.05 * Math.sin(t * 0.9), 0.05 * Math.sin(t * 0.7));
      main.head.scale.setScalar(mix(0.74, 1, smooth(g * 1.2)) * (1 + 0.35 * peek) * (1 + 0.1 * bump((open - 0.86) / 0.14)));
      main.bloom.pose(Math.max(open, peek * 0.34), t, 0.015 * lit);
      for (const [i, one] of sides.entries()) {
        // A side head comes out after the stem has risen, and opens a little after the big one.
        const out = pop((g - one.from) / 0.5);
        one.hinge.position.set(one.home.x, one.home.y * up, 0);
        one.hinge.scale.setScalar(Math.max(0.001, out));
        const mine = clamp01((open - 0.18 * (i + 1)) / (1 - 0.18 * (i + 1)));
        one.head.rotation.set(mix(-1.3, -0.34, smooth(mine * 1.5)), (i ? 1 : -1) * 0.28, 0.05 * Math.sin(t * 0.8 + i));
        one.head.scale.setScalar(one.size * (1 + 0.1 * bump((mine - 0.86) / 0.14)));
        one.bloom.pose(mine, t, 0.015 * lit);
      }
    },
  };
}

/* ------------------------------------------------------------ the lotus -- */

/** A lotus leaf lying flat (its face up, +y): round, with one notch, its rim turned up a little, veins from its middle. */
function padGeometry(r) {
  const light = new THREE.Color('#4cab46'), dark = new THREE.Color('#2c8636'), vein = new THREE.Color('#93d37c');
  const NOTCH = 0.2;
  return sheet(48, 5,
    (u, v, p) => { const a = NOTCH + u * (Math.PI * 2 - 2 * NOTCH), rr = v * r * (1 + 0.03 * Math.sin(a * 9)); p.set(rr * Math.cos(a), 0.035 * r * v * v * v * 3, rr * Math.sin(a)); },
    (u, v, c) => {
      const a = u * (Math.PI * 2 - 2 * NOTCH);
      c.copy(dark).lerp(light, smooth(v * 1.4)).lerp(dark, smooth((v - 0.8) / 0.2) * 0.5);
      c.lerp(vein, 0.45 * Math.pow(Math.abs(Math.cos(a * 5.5)), 24) * smooth(v * 3));
    });
}

function lotusOf(mat) {
  const group = new THREE.Group();
  const green = mat(0.75), pink = mat(0.55), yellow = mat(0.7);
  /** How far up out of the water its flower stands: a lotus holds its flower high, over its leaves. */
  const TOP = 0.86;
  /** How many times the size it was first drawn at its flower is. */
  const HEAD = 1.1;

  // The leaves on the water…
  const pads = [
    { at: [-0.16, 0.07], r: 0.1, turn: 0.5 }, { at: [0.16, 0.04], r: 0.09, turn: 2.6 }, { at: [0.01, 0.19], r: 0.075, turn: 4.4 },
  ].map((one) => {
    const mesh = new THREE.Mesh(padGeometry(one.r), green);
    mesh.position.set(one.at[0], 0.006, one.at[1]);
    mesh.rotation.y = one.turn;
    group.add(mesh);
    return { mesh, ...one };
  });
  // …and two that stand up out of it on stalks, as a lotus's do: one to each side of the flower and behind it, and lower than it.
  const raised = [
    { at: [-0.2, -0.1], high: 0.47, r: 0.2, tip: [0.95, 0.4], from: 0.3 },
    { at: [0.21, -0.12], high: 0.34, r: 0.165, tip: [1.0, -0.5], from: 0.45 },
  ].map((one) => {
    const part = new THREE.Group();
    const stalk = new THREE.Mesh(join([{ geometry: rodAlong(curveOf([[0, 0, 0], [-0.012, one.high * 0.5, 0], [0, one.high, 0.01]]), 0.012, { sides: 7, steps: 10 }), color: '#4c9c3c' }]), green);
    const leaf = new THREE.Mesh(padGeometry(one.r), green);
    leaf.position.set(0, one.high, 0.01);
    // Tipped to show the child its face.
    leaf.rotation.set(one.tip[0], one.tip[1], 0);
    part.add(stalk, leaf);
    part.position.set(one.at[0], 0, one.at[1]);
    group.add(part);
    return { part, ...one };
  });

  // The stalk the flower stands on.
  const stem = stemOf([[0, -0.02, 0], [0.014, TOP * 0.35, 0], [-0.01, TOP * 0.7, 0], [0, TOP, 0]], [0.027, 0.021], '#5aa646', green, { sides: 10, steps: 16 });
  group.add(stem.mesh);
  // A second bud on a stalk of its own, that stays shut: pink, pointed, darker at its tip.
  const second = new THREE.Group();
  {
    const high = 0.6;
    const pieces = [{ geometry: rodAlong(curveOf([[0, 0, 0], [0.014, high * 0.5, 0], [0, high, 0]]), 0.013, { sides: 7, steps: 10 }), color: '#5aa646' }];
    const bud = new THREE.SphereGeometry(1, 16, 12);
    {
      const q = bud.getAttribute('position'), colours = new Float32Array(q.count * 3), low = new THREE.Color('#f9c6dc'), tipB = new THREE.Color('#e4488c');
      for (let i = 0; i < q.count; i += 1) {
        const k = (q.getY(i) + 1) / 2;
        // A drop: round low down, drawn to a point at the top.
        const wideAt = 0.05 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + 0.92 * (1 - k))), 0.75) * (0.55 + 0.45 * (1 - k));
        const a = Math.atan2(q.getZ(i), q.getX(i));
        q.setXYZ(i, wideAt * Math.cos(a), high + 0.16 * k, wideAt * Math.sin(a));
        HELD.c.copy(low).lerp(tipB, smooth((k - 0.35) / 0.65));
        colours.set([HELD.c.r, HELD.c.g, HELD.c.b], i * 3);
      }
      bud.setAttribute('color', new THREE.BufferAttribute(colours, 3));
      bud.computeVertexNormals();
    }
    second.add(new THREE.Mesh(join(pieces), green), new THREE.Mesh(bud, pink));
    second.position.set(0.15, 0, -0.17);
    group.add(second);
  }

  // The flower: three rings of pointed petals, white at the foot and pink at the tip, round a yellow middle.
  const white = new THREE.Color('#fff2f7'), rose = new THREE.Color('#f79cc4'), tipC = new THREE.Color('#e4488c');
  const paint = (edge, along, c) => c.copy(white).lerp(rose, smooth((along - 0.12) / 0.5)).lerp(tipC, smooth((along - 0.62) / 0.38) * 0.9)
    .multiplyScalar(1 - 0.07 * Math.pow(Math.abs(Math.sin(edge * 7)), 6) * along);
  const petal = (long, wide) => petalGeometry(long, wide, { across: 6, along: 9, shape: SHAPE.lotus, cup: 0.6, curl: 0.1, paint });
  const head = new THREE.Group();
  const bloom = bloomOf([
    { geometry: petal(0.25, 0.115), rings: [{ n: 9, r0: 0.03, z0: 0, tilt: 0.2, shut: 1.44, turn: 0, small: 0.6, from: 0.05, span: 0.36 }] },
    { geometry: petal(0.23, 0.108), rings: [{ n: 9, r0: 0.028, z0: 0.012, tilt: 0.72, shut: 1.46, turn: Math.PI / 9, small: 0.62, from: 0.3, span: 0.36 }] },
    { geometry: petal(0.2, 0.095), rings: [{ n: 7, r0: 0.024, z0: 0.022, tilt: 1.16, shut: 1.5, turn: 0.2, small: 0.66, from: 0.55, span: 0.36 }] },
  ], pink);
  // Its middle: the yellow seed head, flat on top, in a ring of gold threads.
  const middlePieces = [
    { geometry: new THREE.CylinderGeometry(0.046, 0.026, 0.06, 16), matrix: move(0, 0, 0.05, { rx: Math.PI / 2 }), color: '#f1c232', shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.046, 16), matrix: move(0, 0, 0.0805), color: '#f7d85a' },
  ];
  for (let i = 0; i < 7; i += 1) { const a = (i / 7) * Math.PI * 2; middlePieces.push({ geometry: new THREE.CircleGeometry(0.007, 8), matrix: move(0.027 * Math.cos(a), 0.027 * Math.sin(a), 0.0815), color: '#b98a12' }); }
  middlePieces.push({ geometry: new THREE.CircleGeometry(0.007, 8), matrix: move(0, 0, 0.0815), color: '#b98a12' });
  for (let i = 0; i < 20; i += 1) {
    const a = (i / 20) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    middlePieces.push({ geometry: rodAlong(new THREE.LineCurve3(V(0.03 * c, 0.03 * s, 0.02), V(0.066 * c, 0.066 * s, 0.075)), 0.0035, { sides: 4, steps: 1 }), color: '#ffcf33' });
    middlePieces.push({ geometry: new THREE.SphereGeometry(0.0065, 6, 5), matrix: move(0.068 * c, 0.068 * s, 0.078), color: '#ffb000' });
  }
  const middle = new THREE.Mesh(join(middlePieces), yellow);
  head.add(bloom.group, middle);
  group.add(head);

  // The warm light that comes round it when the voice says whose flower it is.
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.52, 40), glow('#ffe9a0'));
  group.add(halo);

  // The rings that spread on the water round the stalk.
  const RINGS = 3;
  const ripples = Array.from({ length: RINGS }, () => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.004;
    group.add(ring);
    return ring;
  });

  return {
    group,
    pose({ g, open, t, lit, peek, mine, fact, fact2 }) {
      // "It is our national flower": it stands a little higher still, and a warm light comes round it.
      const pride = lit * smooth(fact2 / 1.2);
      const up = mix(0.42, 1, g) * (1 + 0.07 * pride);
      stem.mesh.scale.set(mix(0.62, 1, g), up, mix(0.62, 1, g));
      head.position.set(0, TOP * up + 0.02, 0);
      // It looks up, tipped to the child so that its middle shows: it stands as high as their eyes.
      const shown = Math.max(open, peek * 0.42);
      head.rotation.set(-Math.PI / 2 + mix(0.3, 0.95, smooth(open)), 0, 0.04 * Math.sin(t * 0.7));
      head.scale.setScalar(HEAD * mix(0.8, 1, smooth(g * 1.2)) * (1 + 0.5 * peek) * (1 + 0.08 * bump((open - 0.86) / 0.14)) * (1 + 0.04 * pride));
      bloom.pose(shown, t, 0.012 * lit);
      middle.scale.setScalar(Math.max(0.001, smooth((shown - 0.45) / 0.4)));
      halo.position.set(0, TOP * up + 0.1, -0.18);
      second.scale.setScalar(Math.max(0.001, pop((g - 0.55) / 0.6)));
      second.rotation.z = -0.05 + 0.03 * Math.sin(t * 0.8 + 1);
      halo.material.opacity = 0.85 * pride * (0.88 + 0.12 * Math.sin(t * 2.2));
      halo.visible = pride > 0.01;
      // The leaves on the water rock a little; the standing ones come up with the flower.
      for (const [i, pad] of pads.entries()) {
        pad.mesh.scale.setScalar(mix(i === 2 ? 0.001 : 0.7, 1, pop((g - 0.1 * i) / 0.6)));
        pad.mesh.rotation.z = 0.03 * Math.sin(t * 1.1 + i * 2);
        pad.mesh.position.y = 0.006 + 0.003 * Math.sin(t * 1.4 + i);
      }
      for (const [i, one] of raised.entries()) {
        one.part.scale.setScalar(Math.max(0.001, pop((g - one.from) / 0.6)));
        one.part.rotation.z = 0.04 * Math.sin(t * 0.9 + i * 2.3);
      }
      // Rings on the water: quick ones as the bud comes up and as the voice says "water", slow faint ones the rest of the time.
      const strong = mine ? Math.max(1 - smooth((t - 2.2) / 1), smooth((fact + 0.3) / 0.6) * (1 - smooth((fact - 2.8) / 1))) : 0;
      for (const [i, ring] of ripples.entries()) {
        const k = (t / mix(3.4, 1.7, strong) + i / RINGS) % 1;
        ring.scale.setScalar(mix(0.04, 0.26, k));
        ring.material.opacity = Math.sin(Math.PI * k) * mix(0.28, 0.85, strong);
      }
    },
  };
}

/* --------------------------------------------------------- the hibiscus -- */

/** One hibiscus flower: five broad red petals round a dark eye, and the long tongue that stands out of its middle. */
function hibiscusHead(material, green, yellow) {
  const eye = new THREE.Color('#240106'), body = new THREE.Color('#6c020c'), rim = new THREE.Color('#930a15');
  const paint = (edge, along, c) => {
    c.copy(eye).lerp(body, smooth((along - 0.1) / 0.32)).lerp(rim, smooth((along - 0.7) / 0.3) * 0.7);
    // Fine dark veins that run out from the eye.
    c.multiplyScalar(1 - 0.1 * Math.pow(Math.abs(Math.sin(edge * 9)), 5) * smooth(along * 1.5) * (1 - 0.5 * along));
  };
  const petal = petalGeometry(0.215, 0.23, { across: 8, along: 9, shape: SHAPE.broad, cup: 0.22, curl: -0.34, ruffle: 0.035, waves: 6, paint });
  const bloom = bloomOf([{ geometry: petal, rings: [{ n: 5, r0: 0.012, z0: 0, tilt: 0.42, shut: 1.46, turn: 0.31, small: 0.5, from: 0, span: 0.7, roll: 0.5 }] }], material);
  const sepal = petalGeometry(0.075, 0.04, { across: 4, along: 4, shape: SHAPE.point, cup: 0.3, paint: (edge, along, c) => c.set('#3d9440').multiplyScalar(0.9 + 0.25 * along) });
  const cup = bloomOf([{ geometry: sepal, rings: [{ n: 5, r0: 0.014, z0: -0.016, tilt: 0.25, shut: 1.3, turn: 0, small: 0.9, from: 0, span: 0.4 }] }], green);
  // The tongue: a red column that stands up and out of the flower, yellow dots of pollen round its end, and five red tips.
  const column = curveOf([[0, 0, 0.01], [0, 0.03, 0.07], [0, 0.09, 0.125], [0, 0.155, 0.16]]);
  const pieces = [{ geometry: rodAlong(column, (u) => 0.012 - 0.004 * u, { sides: 8, steps: 12 }), color: '#d42a33' }];
  const random = seeded(11);
  for (let i = 0; i < 18; i += 1) {
    const at = column.getPoint(0.6 + 0.34 * (i / 18)), a = i * 2.4, out = 0.02 + 0.008 * random();
    pieces.push({ geometry: new THREE.SphereGeometry(0.0095, 7, 6), matrix: move(at.x + out * Math.cos(a), at.y + out * 0.5 * Math.sin(a), at.z + out * 0.8 * Math.sin(a)), color: '#ffd23a' });
  }
  {
    const end = column.getPoint(1);
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      pieces.push({ geometry: new THREE.SphereGeometry(0.0105, 7, 6), matrix: move(end.x + 0.02 * Math.cos(a), end.y + 0.012 + 0.008 * Math.sin(a), end.z + 0.016 * Math.sin(a)), color: '#8e0613' });
    }
  }
  const tongue = new THREE.Mesh(join(pieces), yellow);
  const head = new THREE.Group();
  head.rotation.order = 'YXZ';
  head.add(new THREE.Mesh(join([{ geometry: new THREE.ConeGeometry(0.028, 0.07, 10), matrix: move(0, 0, -0.03, { rx: -Math.PI / 2 }), color: '#3d9440' }]), green));
  head.add(cup.group, bloom.group, tongue);
  return { head, bloom, cup, tongue };
}

function hibiscusOf(mat) {
  const group = new THREE.Group();
  const green = mat(0.55), red = mat(0.9), yellow = mat(0.7);
  const TOP = 0.84;
  const stem = stemOf([[0, -0.02, 0], [0.02, 0.25, 0], [0, 0.5, 0], [-0.05, TOP, 0.01]], [0.024, 0.014], '#5f8f3c', green);
  group.add(stem.mesh);
  // Dark shining leaves with toothed edges.
  const leaves = leavesOn(group, stem, [
    { side: 1, at: 0.09, long: 0.2, wide: 0.13, up: 20 }, { side: -1, at: 0.13, long: 0.21, wide: 0.14, up: 24 },
    { side: -1, at: 0.34, long: 0.25, wide: 0.16, up: 18 }, { side: 1, at: 0.26, long: 0.24, wide: 0.16, up: 8 },
    { side: -1, at: 0.56, long: 0.22, wide: 0.14, up: 30 }, { side: 1, at: 0.7, long: 0.18, wide: 0.12, up: 50 },
  ], ({ long, wide }) => leafGeometry(long, wide, { light: '#3aa54a', dark: '#1f7a37', vein: '#9bdc8f', fat: 0.62, teeth: 0.1, veins: 4, stalk: 0.03 }), green);

  const main = hibiscusHead(red, green, yellow);
  group.add(main.head);
  // A second flower up to the right, and a bud to the left that stays shut.
  const others = [
    { at: 0.56, to: [0.25, 0.9, 0.04], size: 0.66, from: 0.3, opens: true, yaw: 0.3 },
    { at: 0.66, to: [-0.2, 0.95, 0.0], size: 0.62, from: 0.5, opens: false, yaw: 0 },
  ].map((one) => {
    const branch = branchOf(group, stem, one.at, one.to, 0.011, '#5f8f3c', green);
    const made = hibiscusHead(red, green, yellow);
    made.head.position.copy(branch.rel);
    branch.hinge.add(made.head);
    return { ...one, ...branch, ...made };
  });

  const poseHead = (one, open, t, size, yaw, beat) => {
    one.head.rotation.set(mix(-1.3, -0.16, smooth(open * 1.5)), yaw + 0.05 * Math.sin(t * 0.8), 0.04 * Math.sin(t * 0.7));
    one.head.scale.setScalar(size * (1 + 0.1 * bump((open - 0.86) / 0.14)) * (1 + 0.06 * beat));
    one.bloom.pose(open, t, 0.012);
    one.cup.pose(open, t, 0);
    one.tongue.scale.setScalar(Math.max(0.001, smooth((open - 0.3) / 0.5)));
  };

  return {
    group,
    pose({ g, open, t, lit, peek, fact }) {
      const up = mix(WAITING, 1, g);
      stem.mesh.scale.set(mix(0.6, 1, g), up, mix(0.6, 1, g));
      poseLeaves(leaves, up, g, t);
      const top = stem.at(TOP);
      main.head.position.set(top.x, TOP * up, top.z + 0.03);
      // "It is deep red": the flower swells a little as that is said, twice, as a heart beats.
      const beat = lit * (bump(fact / 0.7) + bump((fact - 0.8) / 0.7));
      poseHead(main, Math.max(open, peek * 0.3), t, mix(0.72, 1, smooth(g * 1.2)) * (1 + 0.4 * peek), -0.1, beat);
      for (const one of others) {
        one.hinge.position.set(one.home.x, one.home.y * up, 0);
        one.hinge.scale.setScalar(Math.max(0.001, pop((g - one.from) / 0.5)));
        // The second flower opens after the first has.
        poseHead(one, one.opens ? smooth((open - 0.55) / 0.45) : 0.02, t, one.size, one.yaw, 0);
      }
    },
    /** The skin whose red is deepened as the voice says so. */
    red,
  };
}

/* ---------------------------------------------------------- the jasmine -- */

function jasmineOf(mat) {
  const group = new THREE.Group();
  const green = mat(0.7), white = mat(0.6);
  const random = seeded(23);
  /** The bush: how tall it is, and half as wide as it is at its widest. */
  const TALL = 0.84, HALF = 0.27;

  // A few thin stems from one foot.
  const stems = [[[0, -0.02, 0], [-0.02, 0.24, 0], [-0.09, 0.5, 0.02], [-0.12, 0.7, 0.02]], [[0, -0.02, 0], [0.02, 0.3, 0], [0.03, 0.58, 0.02], [0.02, 0.8, 0.02]], [[0, -0.02, 0], [0.06, 0.2, 0], [0.14, 0.42, 0.02], [0.17, 0.62, 0.02]]];
  const wood = new THREE.Mesh(join(stems.map((points) => ({ geometry: rodAlong(curveOf(points), (u) => 0.013 - 0.007 * u, { sides: 6, steps: 12 }), color: '#5a9440', shade: [0.9, 1.1] }))), green);
  group.add(wood);

  /** A place on the front of the bush: `across` -1 to 1, `high` 0 to 1. */
  const onBush = (across, high) => {
    const y = 0.1 + high * (TALL - 0.1);
    const wideHere = HALF * Math.sqrt(Math.max(0.05, 1 - ((y - 0.46) / 0.43) ** 2));
    const x = across * wideHere;
    return V(x, y, 0.05 + 0.13 * Math.sqrt(Math.max(0, 1 - across * across)) * Math.sin(Math.PI * Math.min(1, high + 0.15)));
  };

  // Its leaves: many small dark ones, each pointing out from the middle of the bush.
  const LEAVES = 66;
  const leaf = leafGeometry(0.125, 0.064, { light: '#3fa652', dark: '#1f7c3c', vein: '#9ad891', veins: 2, stalk: 0.012 });
  const leaves = new THREE.InstancedMesh(leaf, green, LEAVES);
  leaves.frustumCulled = false;
  group.add(leaves);
  const leafAt = [];
  for (let i = 0; i < LEAVES; i += 1) {
    const high = (i + 0.5) / LEAVES, across = (((i * 0.6180339) % 1) * 2 - 1) * 0.98;
    const at = onBush(across, high);
    at.z -= 0.05 + 0.04 * random();
    // It points out from the heart of the bush, a little up.
    const turn = Math.atan2(at.y - 0.42 + 0.12, at.x) + (random() - 0.5) * 0.9;
    leafAt.push({ at, turn, size: 0.85 + 0.4 * random(), high, tip: (random() - 0.5) * 0.5 });
  }

  // Its flowers: small white stars with a yellow dot in the middle, each on the front of the bush.
  const star = (() => {
    const pieces = [];
    const petal = () => petalGeometry(0.06, 0.032, {
      across: 4, along: 5, shape: SHAPE.oval, cup: 0.25, curl: 0.12,
      paint: (edge, along, c) => c.set('#ffffff').multiplyScalar(mix(0.9, 1, smooth(along * 2)) * (1 - 0.06 * edge)),
    });
    for (let k = 0; k < 6; k += 1) pieces.push({ geometry: petal(), matrix: move(0, 0, 0.002 * (k % 2), { rz: (k / 6) * Math.PI * 2 }) });
    pieces.push({ geometry: new THREE.SphereGeometry(0.013, 8, 6), matrix: move(0, 0, 0.008, { sz: 0.6 }), color: '#ffd23a' });
    pieces.push({ geometry: new THREE.CylinderGeometry(0.006, 0.004, 0.03, 6), matrix: move(0, 0, -0.016, { rx: Math.PI / 2 }), color: '#cfe8b4' });
    return join(pieces);
  })();
  const STARS = [
    [-0.55, 0.9], [0.1, 0.97], [0.62, 0.82], [-0.82, 0.62], [-0.2, 0.74], [0.35, 0.68], [0.86, 0.56], [-0.5, 0.44],
    [0.05, 0.5], [0.58, 0.4], [-0.84, 0.3], [-0.24, 0.27], [0.3, 0.22], [0.8, 0.26], [-0.55, 0.12], [0.02, 0.06], [0.5, 0.06],
  ];
  const stars = new THREE.InstancedMesh(star, white, STARS.length);
  stars.frustumCulled = false;
  group.add(stars);
  const starAt = STARS.map(([across, high], i) => ({ at: onBush(across * 0.92, high).add(V(0, 0, 0.035)), size: 0.92 + 0.3 * random(), turn: random() * 6, lean: [(-0.25 + 0.5 * random()) - 0.3 * (high - 0.5), across * 0.45], order: i }));
  // The order they open in: from the top of the bush down, near enough.
  [...starAt].sort((a, b) => b.at.y - a.at.y).forEach((one, i) => { one.order = i; });

  // A few buds that have not opened: white, pink at the tip. And the one bud the small plant waits with.
  const bud = () => join([
    { geometry: new THREE.SphereGeometry(0.014, 8, 8), matrix: move(0, 0.03, 0, { sy: 2.1 }), color: '#fff5f7', shade: [1, 0.9] },
    { geometry: new THREE.SphereGeometry(0.008, 6, 5), matrix: move(0, 0.058, 0), color: '#f7b7cd' },
    { geometry: new THREE.CylinderGeometry(0.004, 0.004, 0.03, 5), matrix: move(0, 0, 0), color: '#cfe8b4' },
  ]);
  const BUDS = [[-0.7, 0.8], [0.4, 0.92], [0.92, 0.42], [-0.05, 0.33], [-0.95, 0.46], [0.66, 0.14]];
  const buds = new THREE.InstancedMesh(bud(), white, BUDS.length);
  buds.frustumCulled = false;
  group.add(buds);
  const budAt = BUDS.map(([across, high]) => ({ at: onBush(across * 0.9, high).add(V(0, 0, 0.03)), lean: -across * 0.6 }));
  const waiting = new THREE.Mesh(bud(), white);
  waiting.position.set(0.01, 0.4, 0.12);
  waiting.rotation.x = 0.35;
  group.add(waiting);

  const quaternion = new THREE.Quaternion(), euler = new THREE.Euler(), scale = new THREE.Vector3();

  return {
    group,
    pose({ g, open, t, lit, peek, fact, mine }) {
      const up = mix(0.5, 1, g);
      wood.scale.set(up, up, up);
      for (const [i, one] of leafAt.entries()) {
        // In bud the bush is a few leaves near the ground; the rest come as it grows, from the bottom up.
        const out = pop((up - 0.2 - 0.75 * one.high) / 0.25);
        euler.set(0.1 + one.tip, -0.25, one.turn + 0.03 * Math.sin(t * 1.4 + i));
        HELD.m.compose(HELD.v.copy(one.at).multiplyScalar(up), quaternion.setFromEuler(euler), scale.setScalar(Math.max(0.001, out * one.size * mix(0.75, 1, g))));
        leaves.setMatrixAt(i, HELD.m);
      }
      leaves.instanceMatrix.needsUpdate = true;
      // The flowers open one after another; when the voice says "little white flowers" each swells in its turn.
      for (const [i, one] of starAt.entries()) {
        const first = one.order < 3 ? peek * 0.95 : 0;
        const o = Math.max(pop((open * 1.5 - 0.055 * one.order) / 0.3), first);
        const twinkle = mine ? 0.32 * bump((fact - 0.09 * one.order) / 0.55) : 0;
        euler.set(one.lean[0], one.lean[1], one.turn + (1 - o) * 1.5);
        HELD.m.compose(HELD.v.copy(one.at).multiplyScalar(up), quaternion.setFromEuler(euler), scale.setScalar(Math.max(0.001, o * one.size * (1 + twinkle))));
        stars.setMatrixAt(i, HELD.m);
      }
      stars.instanceMatrix.needsUpdate = true;
      for (const [i, one] of budAt.entries()) {
        euler.set(0.5, 0, one.lean);
        HELD.m.compose(HELD.v.copy(one.at).multiplyScalar(up), quaternion.setFromEuler(euler), scale.setScalar(Math.max(0.001, pop((g - 0.3 - 0.08 * i) / 0.4))));
        buds.setMatrixAt(i, HELD.m);
      }
      // The bud it waits with is gone into the bush once it grows.
      waiting.scale.setScalar(Math.max(0.001, (1 - smooth(g * 3)) * 1.7 * (1 + 0.5 * peek)));
      buds.instanceMatrix.needsUpdate = true;
    },
    nose: [0, TALL + 0.03, 0.12],
  };
}

/** How far the sunflower's face turns to the sun: 0 not at all, 1 all the way. Less than half: its face is still to be seen from where the child is. */
const TURN = 0.42;

const KINDS = { rose: roseOf, sunflower: sunflowerOf, marigold: marigoldOf, lotus: lotusOf, hibiscus: hibiscusOf, jasmine: jasmineOf };

/* ------------------------------------------------------------ the scent -- */

/** The scent of a flower: three thick soft ribbons that curl up from it and fade, over and over. */
function scentOf(edge, core) {
  const group = new THREE.Group();
  const path = curveOf([[0, 0, 0], [0.055, 0.06, 0], [-0.05, 0.14, 0], [0.055, 0.225, 0], [-0.03, 0.305, 0], [0.018, 0.35, 0], [0.05, 0.33, 0], [0.03, 0.3, 0]]);
  const thick = (r) => (u) => r * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, u * 1.1)));
  const curls = [0, 1, 2].map((i) => {
    const one = new THREE.Group();
    const under = new THREE.Mesh(rodAlong(path, thick(0.024), { sides: 8, steps: 48 }), new THREE.MeshBasicMaterial({ color: edge, transparent: true, opacity: 0, depthWrite: false }));
    const over = new THREE.Mesh(rodAlong(path, thick(0.012), { sides: 8, steps: 48 }), new THREE.MeshBasicMaterial({ color: core, transparent: true, opacity: 0, depthWrite: false }));
    over.position.z = 0.014;
    under.renderOrder = 5; over.renderOrder = 6;
    one.add(under, over);
    group.add(one);
    return { one, under, over };
  });
  /** `since` is the seconds since the scent began (less than nothing: there is none). */
  const pose = (since) => {
    for (const [i, { one, under, over }] of curls.entries()) {
      const k = since - i * 0.8;
      const phase = k > 0 ? (k / 2.6) % 1 : 0;
      const seen = k > 0 ? Math.pow(Math.sin(Math.PI * phase), 0.6) : 0;
      // The middle one is the tallest; each rises as it fades.
      one.position.set((i - 1) * 0.17 + 0.02 * Math.sin(since * 1.3 + i * 2), (i === 1 ? 0.06 : 0) + mix(0, 0.26, phase), 0);
      const size = mix(0.8, 1.2, phase);
      one.scale.set((i === 1 ? -1 : 1) * size, size, size);
      under.material.opacity = 0.9 * seen;
      over.material.opacity = seen;
      one.visible = seen > 0.01;
    }
  };
  return { group, pose };
}

/* --------------------------------------------------------- one flower plant -- */

AFRAME.registerComponent('baghflower', {
  schema: {
    kind: { type: 'string', default: 'rose' },
    /** How many times its own size it is drawn. */
    size: { type: 'number', default: 1 },
    /** The step it grows and opens on (the first step is 1), and the step on which every flower is in full colour again. */
    step: { type: 'number', default: 2 },
    last: { type: 'number', default: 99 },
    /** On the first step: the second it comes up as a small plant in bud, and the second its bud swells to show its colour. */
    comes: { type: 'number', default: 0 },
    wave: { type: 'number', default: -1 },
    /** The colour of the page, which a plant that is not being named goes pale towards, and how pale: 0 not at all, 1 gone. */
    page: { type: 'color', default: '#cfe6f7' },
    pale: { type: 'number', default: 0.36 },
    /**
     * How big it is drawn, as a share of its size (it is its full size on its own step): on the first step, when the six
     * small plants are the picture; while it waits for its step; once it has been named, when it stands back for the next;
     * and on the last step, when the whole bed is the picture.
     */
    early: { type: 'number', default: 1 },
    wait: { type: 'number', default: 0.85 },
    rest: { type: 'number', default: 0.6 },
    finale: { type: 'number', default: 0.9 },
    /** On its own step: the second the voice comes to what is said about it (its thorns, its water, its colour), and to the second thing said, if there is one. */
    fact: { type: 'number', default: 3 },
    fact2: { type: 'number', default: 99 },
    /** On its own step: the second its scent begins to rise. Less than nothing: it has none to show. */
    scent: { type: 'number', default: -1 },
    scentSize: { type: 'number', default: 1 },
    scentEdge: { type: 'color', default: '#f48fb1' },
    scentCore: { type: 'color', default: '#ffe9f1' },
    /** The sunflower: where the sun ends up, from the foot of the plant in the plant's own directions ("x y z"), how far it rises to get there ("x y"), and the second it comes and how long it takes. */
    sun: { type: 'string', default: '' },
    sunRise: { type: 'string', default: '0 0' },
    sunFrom: { type: 'number', default: 3 },
    sunOver: { type: 'number', default: 3 },
  },

  init() {
    this.skins = [];
    const mat = (roughness) => { const one = skin(roughness); this.skins.push(one); return one; };
    this.plant = (KINDS[this.data.kind] ?? roseOf)(mat);
    this.all = new THREE.Group();
    this.all.add(this.plant.group);
    if (this.data.scent >= 0 && this.plant.nose) {
      this.scent = scentOf(this.data.scentEdge, this.data.scentCore);
      this.scent.group.position.set(...this.plant.nose);
      this.scent.group.scale.setScalar(this.data.scentSize);
      this.all.add(this.scent.group);
    }
    this.page = new THREE.Color(this.data.page);
    this.sunAt = numbers(this.data.sun);
    this.sunRise = numbers(this.data.sunRise);
    this.lit = 0;
    this.pale = 0;
    this.share = 1;
    this.el.setObject3D('mesh', quiet(this.all));
    this.tick(0, 0);
  },

  tick(time, delta) {
    const d = this.data;
    const index = stepNumber(), t = stepSeconds();
    const mine = index === d.step, after = index > d.step, first = index === 1 && !mine && !after, whole = index >= d.last;
    const ease = delta > 0 ? 1 - Math.exp(-Math.min(0.1, delta / 1000) * 6) : 1;

    // The one being named is lit; the others go pale, except on the first step and the last, where the whole bed is the picture.
    this.lit += ((mine ? 1 : 0) - this.lit) * ease;
    this.pale += ((mine || first || whole ? 0 : 1) - this.pale) * ease;
    /** How big it is drawn: its full size while it is named, smaller while it waits and smaller still once it has been named and stands back. */
    this.share += ((whole ? d.finale : mine ? 1 : first ? d.early : after ? d.rest : d.wait) - this.share) * ease;
    const drawn = d.size * this.share;
    const k = this.pale * d.pale;
    for (const one of this.skins) {
      one.color.setScalar((1 - k) * (1 + 0.05 * this.lit));
      one.emissive.copy(this.page).multiplyScalar(k);
    }

    // How far it has grown and opened. Before its step it waits in bud; on its step it grows; after, it is grown.
    const g = after ? 1 : mine ? smooth((t - 0.35) / 1.5) : 0;
    const open = after ? 1 : mine ? clamp01((t - 1.45) / 1.9) : 0;
    const came = first ? pop((t - d.comes) / 0.7) : 1;
    const peek = first && d.wave >= 0 ? bump((t - d.wave) / 1.3) : 0;
    const fact = mine ? t - d.fact : -1, fact2 = mine ? t - d.fact2 : -1;

    // The sunflower: which way its face is turned.
    let toSun = null;
    if (this.sunAt.length === 3 && this.plant.face) {
      const [fx, fy] = this.plant.face;
      const rise = 1 - smooth((t - d.sunFrom) / d.sunOver);
      const sx = (this.sunAt[0] - this.sunRise[0] * rise) / drawn - fx, sy = (this.sunAt[1] - this.sunRise[1] * rise) / drawn - fy;
      const far = Math.hypot(sx, sy) || 1;
      // It has opened facing the child; a little after the sun comes it turns to it, slowly, and then follows it as it climbs.
      // Not all the way: its face is still to be seen from where the child is.
      const turned = this.lit * (mine ? smooth((t - d.sunFrom - 0.5) / 1.7) : 0);
      const nx = (sx / far) * turned * TURN, ny = (sy / far) * turned * TURN, nz = 1 - turned * TURN;
      toSun = { yaw: Math.atan2(nx, nz), pitch: -Math.asin(ny / Math.hypot(nx, ny, nz)) - 0.06 * (1 - turned) };
    }

    this.plant.pose({ g, open, t, lit: this.lit, peek, mine, after, fact, fact2, toSun });
    this.all.scale.setScalar(Math.max(0.001, drawn * came));
    // It nods a little, as a plant in still air does.
    this.all.rotation.z = 0.012 * Math.sin(t * 0.9 + d.step);
    if (this.scent) this.scent.pose(mine ? t - d.scent : -1);
  },

  remove() { clear(this.el, ['mesh']); },
});

/* -------------------------------------------------------------- the sun -- */

AFRAME.registerComponent('baghsun', {
  schema: {
    radius: { type: 'number', default: 0.16 },
    color: { type: 'color', default: '#ffc41f' },
    /** How far it rises to get to its place ("x y", metres), from the second `from`, over `over` seconds. */
    rise: { type: 'string', default: '0 0' },
    from: { type: 'number', default: 0 },
    over: { type: 'number', default: 3 },
    /** Where its long rays reach to, measured from its place ("x y"). None: no long rays. */
    reach: { type: 'string', default: '' },
  },

  init() {
    const { radius: r, color } = this.data;
    const group = new THREE.Group();
    this.body = new THREE.Group();
    group.add(this.body);
    const flat = () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.body.add(new THREE.Mesh(join([{ geometry: new THREE.SphereGeometry(r, 32, 20), matrix: move(0, 0, 0, { sz: 0.3 }), color, shade: [0.95, 1.06] }]), flat()));
    // A friendly face: two warm cheeks and a smile, and two eyes that blink now and then.
    const front = 0.31 * r;
    const face = [{ geometry: new THREE.RingGeometry(0.4 * r, 0.485 * r, 28, 1, Math.PI * 1.2, Math.PI * 0.6), matrix: move(0, 0.06 * r, front), color: '#8a4b0a' }];
    for (const side of [-1, 1]) {
      face.push({ geometry: new THREE.CircleGeometry(0.15 * r, 20), matrix: move(side * 0.58 * r, -0.14 * r, front - 0.002), color: '#ff9a2b' });
      // The round ends of the smile.
      face.push({ geometry: new THREE.CircleGeometry(0.043 * r, 10), matrix: move(side * 0.4425 * r * Math.cos(Math.PI * 0.3), 0.06 * r - 0.4425 * r * Math.sin(Math.PI * 0.3), front), color: '#8a4b0a' });
    }
    this.body.add(new THREE.Mesh(join(face), flat()));
    const eyes = [];
    for (const side of [-1, 1]) eyes.push({ geometry: new THREE.CircleGeometry(0.095 * r, 18), matrix: move(side * 0.33 * r, 0, 0, { sy: 1.3 }), color: '#6b3a08' });
    this.eyes = new THREE.Mesh(join(eyes), flat());
    this.eyes.position.set(0, 0.2 * r, front);
    this.body.add(this.eyes);
    // Short rays all round, turning slowly.
    const pieces = [];
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2, long = (i % 2 ? 0.36 : 0.54) * r;
      const ray = new THREE.Shape();
      ray.moveTo(-0.12 * r, 0); ray.lineTo(0.12 * r, 0); ray.lineTo(0.035 * r, long); ray.absarc(0, long, 0.035 * r, 0, Math.PI, false); ray.closePath();
      pieces.push({ geometry: new THREE.ShapeGeometry(ray, 6), matrix: move(1.2 * r * Math.cos(a), 1.2 * r * Math.sin(a), 0, { rz: a - Math.PI / 2 }), color: '#ffb300' });
    }
    this.crown = new THREE.Mesh(join(pieces), flat());
    this.body.add(this.crown);
    // Long soft rays towards the flower.
    this.rise = numbers(this.data.rise);
    this.reach = numbers(this.data.reach);
    this.beams = [];
    if (this.reach.length === 2) {
      for (const off of [-0.2, 0, 0.2]) {
        const beam = new THREE.Shape();
        beam.moveTo(0, -0.014); beam.lineTo(1, -0.006); beam.lineTo(1, 0.006); beam.lineTo(0, 0.014); beam.closePath();
        const mesh = new THREE.Mesh(new THREE.ShapeGeometry(beam), new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
        mesh.position.z = -0.01;
        this.body.add(mesh);
        this.beams.push({ mesh, off });
      }
    }
    this.el.setObject3D('mesh', quiet(group));
  },

  tick() {
    const t = stepSeconds(), r = this.data.radius;
    const left = 1 - smooth((t - this.data.from) / this.data.over);
    const x = -(this.rise[0] ?? 0) * left, y = -(this.rise[1] ?? 0) * left;
    this.body.position.set(x, y, 0);
    this.crown.rotation.z = t * 0.25;
    this.crown.scale.setScalar(1 + 0.05 * Math.sin(t * 2.2));
    this.eyes.scale.y = t % 3.3 > 3.16 ? 0.15 : 1;
    for (const [i, { mesh, off }] of this.beams.entries()) {
      const dx = this.reach[0] - x, dy = this.reach[1] - y, far = Math.hypot(dx, dy);
      mesh.rotation.z = Math.atan2(dy, dx) + off;
      mesh.position.set(1.95 * r * Math.cos(mesh.rotation.z), 1.95 * r * Math.sin(mesh.rotation.z), -0.01);
      mesh.scale.set(Math.max(0.01, (far - 1.95 * r) * (i === 1 ? 1 : 0.8)), 1, 1);
      mesh.material.opacity = 0.85 * smooth((t - this.data.from - 0.6 - 0.15 * i) / 0.8) * (0.7 + 0.3 * Math.sin(t * 2.6 + i * 1.9));
    }
  },

  remove() { clear(this.el, ['mesh']); },
});

/* ---------------------------------------------------------- the garland -- */

AFRAME.registerComponent('baghgarland', {
  schema: {
    /** Metres across at its widest, and from its knot down to its lowest flower. */
    wide: { type: 'number', default: 0.5 },
    drop: { type: 'number', default: 0.6 },
    count: { type: 'number', default: 17 },
    /** How big each flower on it is, in metres across. */
    flower: { type: 'number', default: 0.105 },
    /** The second of the step the first flower is strung at, and how long after it each next one is. */
    from: { type: 'number', default: 0 },
    each: { type: 'number', default: 0.11 },
  },

  init() {
    const { wide, drop, count, flower } = this.data;
    const group = new THREE.Group();
    /** A place on the garland: 0 at the knot, round by the child's left to 1 at the knot again. It hangs as a string of beads does: narrow at the knot, wide low down. */
    const on = (k) => { const a = k * Math.PI * 2; return V(-(wide / 2) * Math.sin(a) * (0.5 + 0.5 * (1 - Math.cos(a)) / 2 + 0.25 * Math.sin(a / 2)), -(drop / 2) * (1 - Math.cos(a)), 0); };
    const points = [];
    for (let i = 0; i <= 40; i += 1) { const q = on(i / 40); points.push([q.x, q.y, q.z]); }
    const thread = new THREE.Mesh(join([
      { geometry: rodAlong(curveOf(points), 0.006, { sides: 6, steps: 80 }), color: '#fff1c9' },
      // The knot it hangs by, and its two short ends.
      { geometry: new THREE.SphereGeometry(0.018, 10, 8), matrix: move(0, 0.004, 0), color: '#f4d98a' },
      { geometry: rodAlong(curveOf([[0, 0, 0], [-0.03, 0.05, 0], [-0.055, 0.06, 0]]), 0.005, { sides: 5, steps: 6 }), color: '#fff1c9' },
      { geometry: rodAlong(curveOf([[0, 0, 0], [0.03, 0.055, 0], [0.06, 0.05, 0]]), 0.005, { sides: 5, steps: 6 }), color: '#fff1c9' },
    ]), skin(0.9));
    group.add(thread);

    // Each flower on it: a small ruffled ball, orange and yellow in turn.
    const ball = new THREE.SphereGeometry(flower / 2, 30, 20);
    {
      const p = ball.getAttribute('position'), colours = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i += 1) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const round = Math.atan2(y, x), up = Math.asin(clamp01((z / (flower / 2) + 1) / 2) * 2 - 1);
        const frill = Math.sin(round * 7 + up * 4) * Math.cos(up) * 0.5 + 0.5 * Math.sin(round * 5 - up * 5) * Math.cos(up);
        const k = 1 + 0.04 * frill;
        p.setXYZ(i, x * k, y * k, z * k * 0.8);
        colours.set([0.9 + 0.12 * frill, 0.9 + 0.12 * frill, 0.9 + 0.12 * frill], i * 3);
      }
      ball.setAttribute('color', new THREE.BufferAttribute(colours, 3));
      ball.computeVertexNormals();
    }
    this.flowers = new THREE.InstancedMesh(ball, skin(0.8), count);
    this.flowers.frustumCulled = false;
    this.places = [];
    for (let i = 0; i < count; i += 1) {
      this.places.push(on((i + 1) / (count + 1)));
      this.flowers.setColorAt(i, HELD.c.set(i % 2 ? '#ffb81c' : '#f46a00'));
    }
    this.flowers.instanceColor.needsUpdate = true;
    group.add(this.flowers);
    this.swing = group;
    this.el.setObject3D('mesh', quiet(group));
    this.matrix = new THREE.Matrix4();
    this.tick();
  },

  tick() {
    const t = stepSeconds();
    for (const [i, at] of this.places.entries()) {
      const size = Math.max(0.001, pop((t - this.data.from - this.data.each * i) / 0.45));
      this.matrix.makeScale(size, size, size);
      this.matrix.setPosition(at.x, at.y, at.z + 0.01);
      this.flowers.setMatrixAt(i, this.matrix);
    }
    this.flowers.instanceMatrix.needsUpdate = true;
    // It hangs by its knot and swings a very little.
    this.swing.rotation.z = 0.035 * Math.sin(t * 1.5);
  },

  remove() { clear(this.el, ['mesh']); },
});

/* ------------------------------------------------------------- the flag -- */

/**
 * The flag of India, drawn: three equal bands (saffron, white, green), three
 * wide to two tall, and in the middle of the white one the navy wheel of
 * twenty-four spokes, a little less across than the band is tall.
 */
function tricolour() {
  const w = 1200, h = 800, band = h / 3;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  c.fillStyle = '#ff9933'; c.fillRect(0, 0, w, band);
  c.fillStyle = '#ffffff'; c.fillRect(0, band, w, band);
  c.fillStyle = '#138808'; c.fillRect(0, 2 * band, w, band + 1);
  const radius = (band * 0.925) / 2;
  c.translate(w / 2, h / 2);
  c.strokeStyle = '#000080';
  c.fillStyle = '#000080';
  c.lineWidth = 14;
  c.beginPath(); c.arc(0, 0, radius - 7, 0, Math.PI * 2); c.stroke();
  // Each spoke: thin at the hub and at the rim, thickest a third of the way out.
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    c.save();
    c.rotate(a);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(radius * 0.36, -5.5); c.lineTo(radius - 10, 0); c.lineTo(radius * 0.36, 5.5); c.closePath(); c.fill();
    c.restore();
  }
  c.beginPath(); c.arc(0, 0, radius * 0.17, 0, Math.PI * 2); c.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

AFRAME.registerComponent('baghflag', {
  schema: {
    /** How tall the stick is, and how wide the flag (it is two thirds as tall as it is wide). */
    height: { type: 'number', default: 1 },
    wide: { type: 'number', default: 0.36 },
  },

  init() {
    const { height, wide } = this.data;
    const tall = (wide * 2) / 3;
    const group = new THREE.Group();
    group.add(new THREE.Mesh(join([
      { geometry: new THREE.CylinderGeometry(0.011, 0.014, height, 10), matrix: move(0, height / 2, 0), color: '#c79a55', shade: [0.9, 1.08] },
      { geometry: new THREE.SphereGeometry(0.022, 12, 10), matrix: move(0, height + 0.014, 0), color: '#f2c744' },
    ]), skin(0.7)));
    // The cloth is lit by nothing and shaded by nothing, so its three colours are the flag's own; seen from behind it is not drawn, so it is never seen the wrong way round.
    this.cloth = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall, 16, 4), new THREE.MeshBasicMaterial({ map: tricolour(), side: THREE.FrontSide, toneMapped: false }));
    this.cloth.position.set(0.011 + wide / 2, height - tall / 2 - 0.012, 0);
    this.home = Float32Array.from(this.cloth.geometry.getAttribute('position').array);
    group.add(this.cloth);
    this.el.setObject3D('mesh', quiet(group));
  },

  tick() {
    // The cloth moves; the edge on the stick stays where it is.
    const t = stepSeconds(), p = this.cloth.geometry.getAttribute('position'), wide = this.data.wide;
    for (let i = 0; i < p.count; i += 1) {
      const along = (this.home[i * 3] + wide / 2) / wide;
      // It moves towards the child and away, a very little: its three bands stay level and the same height.
      p.setZ(i, 0.014 * along * Math.sin(along * 6 - t * 3.4));
    }
    p.needsUpdate = true;
  },

  remove() {
    this.cloth?.material.map?.dispose();
    clear(this.el, ['mesh']);
  },
});

/* -------------------------------------------------------- the butterfly -- */

AFRAME.registerComponent('baghflier', {
  schema: {
    /** Metres from wing tip to wing tip. */
    size: { type: 'number', default: 0.26 },
    color: { type: 'color', default: '#ff9a1f' },
    inner: { type: 'color', default: '#ffd24a' },
    edge: { type: 'color', default: '#40210f' },
    /** Where it goes, from its own place: "t x y z, t x y z, …" (seconds, metres). It flits from each place to the next and rests where two in a row are the same. */
    path: { type: 'string', default: '0 0 0 0' },
  },

  init() {
    const { size, color, inner, edge } = this.data;
    const u = size / 2;
    // One wing (the child's right), flat in the picture, its hinge along the body.
    const shape = (points, grow = 1, about = [0.22, 0.05]) => {
      const s = new THREE.Shape();
      const q = points.map(([x, y]) => [(about[0] + (x - about[0]) * grow) * u, (about[1] + (y - about[1]) * grow) * u]);
      s.moveTo(q[0][0], q[0][1]);
      for (let i = 1; i + 2 < q.length + 1; i += 3) s.bezierCurveTo(q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], q[(i + 2) % q.length][0], q[(i + 2) % q.length][1]);
      return new THREE.ShapeGeometry(s, 10);
    };
    const fore = [[0.02, 0.04], [0.2, 0.5], [0.75, 0.92], [0.98, 0.7], [1.08, 0.48], [0.7, 0.1], [0.1, 0.0], [0.05, 0.0], [0.03, 0.02]];
    const hind = [[0.02, 0.02], [0.4, 0.14], [0.78, -0.1], [0.66, -0.42], [0.52, -0.7], [0.14, -0.5], [0.04, -0.12], [0.02, -0.06], [0.02, -0.02]];
    const wing = join([
      { geometry: shape(hind), color: edge },
      { geometry: shape(fore), color: edge, matrix: move(0, 0, 0.001) },
      { geometry: shape(hind, 0.78, [0.3, -0.2]), color, matrix: move(0, 0, 0.002) },
      { geometry: shape(fore, 0.78, [0.42, 0.42]), color, matrix: move(0, 0, 0.003) },
      { geometry: shape(fore, 0.4, [0.3, 0.3]), color: inner, matrix: move(0, 0, 0.004) },
      { geometry: shape(hind, 0.36, [0.26, -0.16]), color: inner, matrix: move(0, 0, 0.004) },
      ...[[0.86, 0.72, 0.045], [0.94, 0.58, 0.035], [0.74, 0.8, 0.035], [0.6, -0.4, 0.035]].map(([x, y, r]) => ({ geometry: new THREE.CircleGeometry(r * u, 10), matrix: move(x * u, y * u, 0.005), color: '#fff8e8' })),
    ]);
    const material = skin(0.85);
    this.right = new THREE.Mesh(wing, material);
    this.left = new THREE.Mesh(wing, material);
    this.left.scale.x = -1;
    const body = new THREE.Mesh(join([
      { geometry: new THREE.SphereGeometry(0.07 * u, 10, 8), matrix: move(0, 0.02 * u, 0, { sy: 3.6 }), color: '#3a2415', shade: [0.9, 1.2] },
      { geometry: new THREE.SphereGeometry(0.085 * u, 10, 8), matrix: move(0, 0.33 * u, 0), color: '#3a2415' },
      { geometry: rodAlong(curveOf([[0.02 * u, 0.38 * u, 0], [0.1 * u, 0.56 * u, 0], [0.2 * u, 0.66 * u, 0]]), 0.012 * u, { sides: 5, steps: 6 }), color: '#3a2415' },
      { geometry: rodAlong(curveOf([[-0.02 * u, 0.38 * u, 0], [-0.1 * u, 0.56 * u, 0], [-0.2 * u, 0.66 * u, 0]]), 0.012 * u, { sides: 5, steps: 6 }), color: '#3a2415' },
    ]), material);
    this.fly = new THREE.Group();
    this.fly.add(this.right, this.left, body);
    this.el.setObject3D('mesh', quiet(this.fly));

    this.path = this.data.path.split(',').map((one) => numbers(one)).filter((one) => one.length === 4).map(([t, x, y, z]) => ({ t, at: V(x, y, z) }));
    if (!this.path.length) this.path = [{ t: 0, at: V(0, 0, 0) }];
    this.point = new THREE.Vector3();
    this.before = new THREE.Vector3();
  },

  /** Where it is at second `t`: it flits from each place to the next in a low hop, and is still where two places are the same. */
  where(t, out) {
    const path = this.path;
    if (t <= path[0].t) return out.copy(path[0].at);
    for (let i = 0; i + 1 < path.length; i += 1) {
      const a = path[i], b = path[i + 1];
      if (t > b.t) continue;
      const k = smooth((t - a.t) / Math.max(1e-6, b.t - a.t)), far = a.at.distanceTo(b.at);
      out.copy(a.at).lerp(b.at, k);
      out.y += 0.16 * far * Math.sin(Math.PI * k) + 0.02 * Math.min(1, far * 4) * Math.sin(t * 9);
      return out;
    }
    return out.copy(path[path.length - 1].at);
  },

  tick() {
    const t = stepSeconds();
    this.where(t, this.point);
    this.where(t - 0.08, this.before);
    const vx = (this.point.x - this.before.x) / 0.08, vy = (this.point.y - this.before.y) / 0.08, speed = Math.hypot(vx, vy);
    const going = clamp01(speed / 0.25);
    this.fly.position.copy(this.point);
    // Its head goes the way it flies; at rest it sits upright.
    this.fly.rotation.z = going * Math.max(-1.1, Math.min(1.1, Math.atan2(vy, vx) - Math.PI / 2));
    // Its wings: quick while it flies, slow while it rests.
    const beat = mix(0.35 + 0.3 * Math.sin(t * 3.2), 0.6 + 0.55 * Math.sin(t * 24), going);
    this.right.rotation.y = -beat;
    this.left.rotation.y = beat;
  },

  remove() { clear(this.el, ['mesh']); },
});
