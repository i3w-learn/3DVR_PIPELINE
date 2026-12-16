/**
 * Cut stone, for the things that are built here rather than downloaded.
 *
 * A gate made of smooth coloured boxes is a toy gate. What makes a wall read
 * as stone is that it is made of stones: courses of blocks with a joint
 * between them, each block a shade off its neighbours, the face a little
 * uneven. None of that needs a photograph. It is a pattern, and a pattern is
 * arithmetic, so the pictures are worked out here from a seed: the same on
 * every headset, nothing to download, and they tile without a seam.
 *
 * Three small pictures a kind (512 pixels, one tile is 3.6 m of wall):
 *
 *   colour     nearly white, so the stone's own colour comes from the mesh
 *              (in its vertices) and one material serves buff stone, red
 *              stone and trim alike
 *   bumps      the joints, cut in
 *   roughness  matt everywhere, and never shiny enough to glitter
 *
 * `layStone` wraps a mesh in them by its own size in metres, so a course is
 * the same height on a pier, a step and a cornice, and runs round a corner.
 */

import { seeded } from './random.js';

const SIZE = 512;
/** Metres of wall one tile of the pictures covers. */
const TILE = 3.6;

/**
 * How each kind is laid: courses up a tile, blocks along a course, the
 * half-width of a joint in metres, and how much darker the joint is.
 */
const LAYS = {
  /** A wall: blocks 0.9 m long in courses 0.45 m high. */
  ashlar: { courses: 8, blocks: 4, joint: 0.013, dark: 0.4, seed: 37 },
  /** A floor: flags 0.9 m square, each row half a flag along from the last. */
  flags: { courses: 4, blocks: 4, joint: 0.007, dark: 0.3, seed: 59 },
};

const smooth = (t) => t * t * (3 - 2 * t);
const ramp = (a, b, x) => smooth(Math.min(1, Math.max(0, (x - a) / (b - a))));

/** Smooth unevenness that wraps round the tile. `cells` lumps across. */
function lumps(random, cells) {
  const lattice = Array.from({ length: cells * cells }, () => random());
  const at = (x, y) => lattice[(y % cells) * cells + (x % cells)];

  return (u, v) => {
    const gx = u * cells, gy = v * cells;
    const x0 = Math.floor(gx), y0 = Math.floor(gy);
    const fx = smooth(gx - x0), fy = smooth(gy - y0);
    const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
    const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
    return top + (bottom - top) * fy;
  };
}

function pictures(kind) {
  const { courses, blocks, joint, dark, seed } = LAYS[kind];
  const random = seeded(seed);

  const tone = Array.from({ length: courses * blocks }, () => random());
  const warm = Array.from({ length: courses * blocks }, () => random());
  const blotch = lumps(random, 6);
  const grain = lumps(random, 48);

  const height = new Float32Array(SIZE * SIZE);
  const colour = new Uint8Array(SIZE * SIZE * 4);
  const rough = new Uint8Array(SIZE * SIZE * 4);
  const normal = new Uint8Array(SIZE * SIZE * 4);

  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const u = x / SIZE, v = y / SIZE;

      const row = Math.floor(v * courses);
      const along = u * blocks + (row % 2) * 0.5;
      const column = Math.floor(along) % blocks;
      const fu = along - Math.floor(along), fv = v * courses - row;

      // How far this pixel is from the nearest joint, in metres.
      const gap = Math.min(
        Math.min(fu, 1 - fu) * (TILE / blocks),
        Math.min(fv, 1 - fv) * (TILE / courses)
      );
      const groove = 1 - ramp(joint * 0.5, joint * 1.7, gap);

      const block = row * blocks + column;
      const speck = random();
      const face = blotch(u, v) * 0.6 + grain(u, v) * 0.4;

      height[y * SIZE + x] = (1 - groove) + (tone[block] - 0.5) * 0.12 + (face - 0.5) * 0.1;

      // Each block a shade off its neighbours, and a touch warmer or cooler;
      // the joint between them darker, as a shadowed crack is.
      const light = (0.84 + tone[block] * 0.13) * (0.93 + face * 0.1) * (1 - groove * dark) + (speck - 0.5) * 0.035;
      const lean = (warm[block] - 0.5) * 0.06;
      const at = (y * SIZE + x) * 4;
      colour[at] = Math.round(255 * Math.min(1, light * (1 + lean * 0.4)));
      colour[at + 1] = Math.round(255 * Math.min(1, light));
      colour[at + 2] = Math.round(255 * Math.min(1, light * (1 - lean)));
      colour[at + 3] = 255;

      // Roughness is read from green. Never below 0.82: stone is matt, and
      // anything shinier at this distance is a point of glitter.
      rough[at + 1] = Math.round(255 * Math.min(1, 0.84 + face * 0.1 + groove * 0.1));
      rough[at + 3] = 255;
    }
  }

  // The bumps, from the slope of the height. The picture wraps, so the
  // neighbours of an edge pixel are on the far edge.
  const h = (x, y) => height[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const dx = (h(x - 1, y) - h(x + 1, y)) * 1.6;
      const dy = (h(x, y - 1) - h(x, y + 1)) * 1.6;
      const length = Math.hypot(dx, dy, 1);
      const at = (y * SIZE + x) * 4;
      normal[at] = Math.round(((dx / length) * 0.5 + 0.5) * 255);
      normal[at + 1] = Math.round(((dy / length) * 0.5 + 0.5) * 255);
      normal[at + 2] = Math.round(((1 / length) * 0.5 + 0.5) * 255);
      normal[at + 3] = 255;
    }
  }

  const texture = (data, colorSpace) => {
    const t = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    if (colorSpace) t.colorSpace = colorSpace;
    t.needsUpdate = true;
    return t;
  };

  return {
    map: texture(colour, THREE.SRGBColorSpace),
    normalMap: texture(normal),
    roughnessMap: texture(rough),
  };
}

const materials = new Map();

/**
 * The one material every stone thing of a kind shares.
 *
 * @param {'ashlar'|'flags'} kind  a wall of coursed blocks, or a floor of flags
 */
export function stoneMaterial(kind = 'ashlar') {
  if (!materials.has(kind)) {
    materials.set(kind, new THREE.MeshStandardMaterial({
      ...pictures(kind),
      normalScale: new THREE.Vector2(0.7, 0.7),
      vertexColors: true,
      roughness: 1,
      metalness: 0,
    }));
  }
  return materials.get(kind);
}

/**
 * Wrap a mesh in the stone pictures by its own size, in metres.
 *
 * Each triangle is papered from the side it mostly faces — front, side or
 * top — so courses lie level on every wall and run on round a corner. Decided
 * a triangle at a time, not a corner at a time: on a curved face two corners
 * of one triangle can face different ways, and a triangle papered from two
 * sides at once is a smear.
 *
 * @param {THREE.BufferGeometry} geometry  not indexed (as `mergeParts` makes it)
 */
export function layStone(geometry) {
  const p = geometry.getAttribute('position');
  const n = geometry.getAttribute('normal');
  const uv = new Float32Array(p.count * 2);

  for (let i = 0; i < p.count; i += 3) {
    const ax = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2));
    const ay = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2));
    const az = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));

    for (let k = i; k < i + 3; k += 1) {
      let u, v;
      if (ay >= ax && ay >= az) { u = p.getX(k); v = -p.getZ(k); }
      else if (ax >= az) { u = p.getZ(k); v = p.getY(k); }
      else { u = p.getX(k); v = p.getY(k); }
      uv[k * 2] = u / TILE;
      uv[k * 2 + 1] = v / TILE;
    }
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

/**
 * Make the curved wall of something cut round an arc shade as a curve.
 *
 * A shape pushed out into a solid comes with every face flat, so an arch is
 * thirty flat strips and the light steps from one to the next. The faces that
 * lie round the arc are given the arc's own direction at each corner instead.
 *
 * @param {THREE.BufferGeometry} geometry  not indexed, arc in the x–y plane
 * @param {number} cx  the arc's centre
 * @param {number} cy
 * @param {number[]} radii  the arcs it was cut round, by radius
 */
export function roundOff(geometry, cx, cy, radii) {
  const p = geometry.getAttribute('position');
  const n = geometry.getAttribute('normal');
  const onArc = (k) => {
    const r = Math.hypot(p.getX(k) - cx, p.getY(k) - cy);
    return radii.some((radius) => Math.abs(r - radius) < 0.002);
  };

  for (let i = 0; i < p.count; i += 3) {
    if (Math.abs(n.getZ(i)) > 0.5) continue; // a front or a back face
    if (!onArc(i) || !onArc(i + 1) || !onArc(i + 2)) continue;

    const mx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3 - cx;
    const my = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 - cy;
    const reach = Math.hypot(mx, my) || 1;
    const outward = (n.getX(i) * mx + n.getY(i) * my) / reach;
    if (Math.abs(outward) < 0.97) continue; // a flat end, not the curve

    const sign = Math.sign(outward);
    for (let k = i; k < i + 3; k += 1) {
      const x = p.getX(k) - cx, y = p.getY(k) - cy;
      const r = Math.hypot(x, y) || 1;
      n.setXYZ(k, (sign * x) / r, (sign * y) / r, 0);
    }
  }

  n.needsUpdate = true;
  return geometry;
}
