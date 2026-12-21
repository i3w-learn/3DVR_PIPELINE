/**
 * The land and the water seen from the fort on the hill, for the
 * land-and-water-forms lesson (app/stages/burjnazara.json).
 *
 *   formsland     the whole land to the horizon, in one mesh: the rock under
 *                 the fort, the plain with its fields, the hills, the
 *                 mountains with snow on their tops, the desert's dunes, the
 *                 beach and the island; with the trees that stand on it
 *   formswater    the sea out to the horizon, the lake, and the river that
 *                 comes down from the mountains and across the plain to the sea
 *   formsbastion  the stone bastion the child stands on: its roof, an iron
 *                 railing along the front, a battlement behind
 *
 * The shape of everything is in landforms-plan.js, which the lesson's tool
 * reads too, so a camel stands on a dune and not inside it.
 *
 * ## Lit up as it is named
 *
 * When a step names a form ("This is a desert"), that form glows: a warm light
 * breathes over it, and only over it. Every point of the land knows how much
 * it is of each land form (a weight from 0 to 1, from the plan), and the water
 * knows which of the sea and the ocean each part of it is (near the shore or
 * far out). Which form is named on which step is `acts`, written into the
 * place by tools/build/landforms.js in step order.
 *
 * ## Shadows
 *
 * The sun's own shadows reach only the bastion (a few metres round the child);
 * a hill's shadow on the plain is a kilometre long. So the land works out its
 * own: every point looks along the line to the sun, and if a hill or a
 * mountain is in the way it is drawn dark. The low sun from the right lays the
 * hills' shadows across the plain and each mountain's on its neighbour.
 */

import {
  ACTS, ISLAND, LAKE, LAKE_LEVEL, RIVER, RIVER_LINE, SEA_LEVEL, SNOW_LINE,
  coastX, fbm, height, noise, riverDistance, shape, smooth,
} from './landforms-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';

const TEXTURES = 'assets/textures/';
const loader = new THREE.TextureLoader();

function tiled(file, srgb = true) {
  const texture = loader.load(TEXTURES + file);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function takeDown(el, names) {
  for (const name of names) {
    const made = el.getObject3D(name);
    if (!made) continue;
    made.traverse((part) => {
      part.geometry?.dispose();
      for (const material of [].concat(part.material ?? [])) material.dispose();
    });
    el.removeObject3D(name);
  }
}

/** Which form the class is looking at now: its name from `acts`, or '' on a step that names none. */
function named(acts) {
  return acts[stepNumber() - 1] ?? '';
}

/** How bright the glow over a named form is: it comes up over a second and breathes. */
function glowNow() {
  const t = stepSeconds();
  return smooth(0.3, 1.4, t) * (0.62 + 0.38 * Math.sin(t * 2.6));
}

const GLOW = new THREE.Color('#ffcf6a');

/* ---------------------------------------------------------------- land -- */

/** Rings out from the child: close together near, further apart far, as the eye sees them. */
function rings() {
  const out = [];
  for (let r = 2; r < 2700;) {
    out.push(r);
    r += Math.max(1.6, r * 0.056);
  }
  out.push(2700);
  return out;
}

/** Angles round the child, 0 straight ahead: closer together in front, where the lesson is, than behind. */
function angles(count) {
  return Array.from({ length: count }, (_, i) => {
    const u = (i / count) * 2 - 1;
    return Math.PI * (u - (0.3 / Math.PI) * Math.sin(Math.PI * u));
  });
}

const C = (hex) => new THREE.Color(hex);
const LOOK = {
  field: ['#6c8a3c', '#a99a45', '#7d6042', '#9a8758', '#7c9646', '#61793a', '#a08c55'].map(C),
  plain: C('#8f8a57'),
  plainDry: C('#a39567'),
  hill: C('#6d7a3c'),
  hillDry: C('#8f8150'),
  rock: C('#7d6c5a'),
  rockDark: C('#5a5048'),
  forest: C('#3f5a2c'),
  snow: C('#f2f5f8'),
  sand: C('#c8955a'),
  sandLight: C('#e0b273'),
  beach: C('#e2cf9e'),
  wet: C('#a89569'),
  seabed: C('#5e7a6c'),
  island: C('#4f7d36'),
  bank: C('#c9b58c'),
  fort: C('#9c7f62'),
};

/** The colour of the land at x z, `h` metres over the plain. */
function colourAt(x, z, h, form, slope, out) {
  const r = Math.hypot(x, z);

  // The plain: a patchwork of fields in front of the fort, dry grass beyond.
  const gx = Math.floor((x * 0.94 + z * 0.34) / 46), gz = Math.floor((-x * 0.34 + z * 0.94) / 31);
  const pick = Math.floor(((Math.sin(gx * 12.99 + gz * 78.23) * 43758.55) % 1 + 1) % 1 * LOOK.field.length);
  const farmed = smooth(900, 600, r) * smooth(70, 100, r);
  out.copy(LOOK.plain).lerp(LOOK.plainDry, 0.5 + 0.5 * fbm(x / 90, z / 90, 7));
  out.lerp(LOOK.field[pick], farmed * 0.65);

  // The river's and the lake's sandy banks.
  const dr = riverDistance(x, z);
  out.lerp(LOOK.bank, 1 - smooth(RIVER.width * 0.9, RIVER.width * 1.6, dr));
  const dl = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  out.lerp(LOOK.bank, 1 - smooth(1.05, 1.45, dl));

  // Hills: dry grass, rock where they are steep.
  if (form.hill > 0) {
    const grass = new THREE.Color().copy(LOOK.hill).lerp(LOOK.hillDry, 0.5 + 0.5 * fbm(x / 35, z / 35, 13));
    grass.lerp(LOOK.rock, smooth(0.45, 0.8, slope));
    out.lerp(grass, smooth(0, 0.35, form.hill));
  }

  // Mountains: forest low down, bare rock above, snow on top.
  if (form.mountain > 0) {
    const m = new THREE.Color().copy(LOOK.rock).lerp(LOOK.rockDark, 0.5 + 0.5 * noise(x / 40, z / 40, 17));
    m.lerp(LOOK.forest, smooth(110, 40, h) * 0.9);
    const snowLine = SNOW_LINE + 45 * fbm(x / 80, z / 80, 19);
    m.lerp(LOOK.snow, smooth(snowLine - 12, snowLine + 18, h) * (1 - 0.55 * smooth(0.75, 0.95, slope)));
    out.lerp(m, form.mountain);
  }

  // Far blue hills round the land side of the horizon.
  if (r > 1400 && h > 8) out.lerp(LOOK.forest, smooth(8, 40, h) * 0.8);

  // The desert: golden sand, paler on the crests.
  if (form.desert > 0) {
    const sand = new THREE.Color().copy(LOOK.sand).lerp(LOOK.sandLight, smooth(4, 10, h));
    out.lerp(sand, form.desert);
  }

  // The beach and the sea bed.
  if (h < 2.2 && (form.sea > 0 || form.island > 0 || x - coastX(z) < 30)) {
    const s = new THREE.Color().copy(LOOK.beach).lerp(LOOK.wet, smooth(0.2, -1.4, h)).lerp(LOOK.seabed, smooth(-1.8, -4, h));
    out.lerp(s, smooth(2.2, 0.8, h));
  }
  // The island: green on top.
  if (form.island > 0 && h > 2.2) out.lerp(LOOK.island, smooth(2.2, 5, h) * form.island);

  // The rock the fort stands on.
  if (form.rock > 0) {
    const stone = new THREE.Color().copy(LOOK.rock).lerp(LOOK.fort, 0.5 + 0.5 * noise(x / 4, z / 4, 23));
    out.lerp(stone, form.rock * smooth(4, 10, h));
  }
  return out;
}

/** The land's heights every 12 metres, over the part of it that can throw a shadow anyone sees. */
function heightMap() {
  const CELL = 12, X0 = -1500, Z0 = -2000, NX = 251, NZ = 230;
  const grid = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j += 1) for (let i = 0; i < NX; i += 1) grid[j * NX + i] = shape(X0 + i * CELL, Z0 + j * CELL).h;
  return {
    at(x, z) {
      const fx = (x - X0) / CELL, fz = (z - Z0) / CELL;
      if (fx < 0 || fz < 0 || fx >= NX - 1 || fz >= NZ - 1) return 0;
      const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
      const a = grid[j * NX + i], b = grid[j * NX + i + 1], c = grid[(j + 1) * NX + i], d = grid[(j + 1) * NX + i + 1];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    },
  };
}

AFRAME.registerComponent('formsland', {
  schema: {
    /** Where the sun is, as a direction from the land: the same as the place's sun. */
    sun: { type: 'vec3', default: { x: 14, y: 10, z: 9 } },
    acts: { type: 'array', default: ACTS },
    seed: { type: 'number', default: 8 },
  },

  init() {
    this.build();
    this.plant();
  },

  build() {
    const R = rings(), A = angles(224);
    const nr = R.length, na = A.length;
    const count = nr * na;
    const position = new Float32Array(count * 3);
    const colour = new Float32Array(count * 3);
    const formA = new Float32Array(count * 4);
    const formB = new Float32Array(count);
    const uv = new Float32Array(count * 2);
    const sun = new THREE.Vector3(this.data.sun.x, this.data.sun.y, this.data.sun.z).normalize();
    const c = new THREE.Color();

    // First the heights, so slopes and shadows can be read off them.
    const forms = new Array(count);
    for (let i = 0; i < nr; i += 1) {
      for (let j = 0; j < na; j += 1) {
        const k = i * na + j;
        const x = Math.sin(A[j]) * R[i], z = -Math.cos(A[j]) * R[i];
        const form = shape(x, z);
        const h = height(x, z);
        forms[k] = form;
        position.set([x, h, z], k * 3);
        uv.set([x / 9, z / 9], k * 2);
        formA.set([form.mountain, smooth(0, 0.35, form.hill), form.plain, form.desert], k * 4);
        formB[k] = form.island;
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    const index = [];
    for (let i = 0; i < nr - 1; i += 1) {
      for (let j = 0; j < na; j += 1) {
        const a = i * na + j, b = i * na + ((j + 1) % na), d = (i + 1) * na + j, e = (i + 1) * na + ((j + 1) % na);
        index.push(a, b, d, b, e, d);
      }
    }
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const normal = geometry.getAttribute('normal');

    // Then the colours, darkened where a hill or a mountain stands between the point and the sun.
    // The sun's line is looked along on a coarse map of the heights, read once: working the
    // land's shape out afresh at every point of every line would take a headset seconds.
    const heights = heightMap();
    for (let k = 0; k < count; k += 1) {
      const x = position[k * 3], h = position[k * 3 + 1], z = position[k * 3 + 2];
      const slope = 1 - normal.getY(k);
      colourAt(x, z, h, forms[k], slope, c);
      let lit = 1;
      if (Math.hypot(x, z) < 2000) {
        for (let along = 6; along < 1100; along *= 1.12) {
          const y = h + sun.y * along;
          if (y > 470) break;
          if (heights.at(x + sun.x * along, z + sun.z * along) > y + 0.5) { lit = 0.42; break; }
        }
      }
      colour.set([c.r * lit, c.g * lit, c.b * lit], k * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geometry.setAttribute('formA', new THREE.BufferAttribute(formA, 4));
    geometry.setAttribute('formB', new THREE.BufferAttribute(formB, 1));
    geometry.computeBoundingSphere();

    // A photographed ground for the grain of the earth close up: its light and dark only, not its colour.
    const grain = tiled('drymud_color.jpg', false);
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, map: grain });
    this.uniforms = { uPickA: { value: new THREE.Vector4() }, uPickB: { value: 0 }, uGlow: { value: GLOW } };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 formA;\nattribute float formB;\nvarying float vPicked;\nuniform vec4 uPickA;\nuniform float uPickB;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPicked = dot(formA, uPickA) + formB * uPickB;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vPicked;\nuniform vec3 uGlow;')
        // The grain: the picture's brightness round its own middle, so the colour is the land's.
        .replace('#include <map_fragment>', 'vec4 grainTexel = texture2D( map, vMapUv );\nfloat grain = dot(grainTexel.rgb, vec3(0.333));\ndiffuseColor.rgb *= clamp(1.0 + (grain - 0.42) * 1.5, 0.6, 1.4);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlow * vPicked * 0.55;');
    };
    // Cut into slices round the child, each its own mesh with its own bounds, so a
    // headset draws only the slices in front of the eyes, not the land behind.
    const land = new THREE.Group();
    const SLICES = 8, perSlice = na / SLICES;
    // And in bands, near, middle and far, so a slice's bounds are not a ball round the child.
    const bands = [0, R.findIndex((r) => r > 260), R.findIndex((r) => r > 950), nr - 1];
    for (let n = 0; n < SLICES; n += 1) {
      for (let band = 0; band < 3; band += 1) {
        const part = [];
        const box = new THREE.Box3();
        const v = new THREE.Vector3();
        for (let i = bands[band]; i < bands[band + 1]; i += 1) {
          for (let j = n * perSlice; j < (n + 1) * perSlice; j += 1) {
            const a = i * na + j, b = i * na + ((j + 1) % na), d = (i + 1) * na + j, e = (i + 1) * na + ((j + 1) % na);
            part.push(a, b, d, b, e, d);
            for (const k of [a, b, d, e]) box.expandByPoint(v.fromArray(position, k * 3));
          }
        }
        const slice = new THREE.BufferGeometry();
        for (const [key, value] of Object.entries(geometry.attributes)) slice.setAttribute(key, value);
        slice.setIndex(part);
        slice.boundingBox = box;
        slice.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
        const mesh = new THREE.Mesh(slice, material);
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        mesh.userData.castShadow = false;
        mesh.userData.receiveShadow = true;
        land.add(mesh);
      }
    }
    geometry.setIndex(null);
    this.el.setObject3D('land', land);
  },

  /**
   * Trees, each a real model drawn many times in one batch: mango trees on the
   * plain and the hills, palms along the beach and on the island. They stand
   * where the plan says the land is, out of the river, the lake and the sea.
   */
  plant() {
    const random = seeded(this.data.seed);
    const spots = { realmangotreefar: [], realpalm: [] };
    const free = (x, z) => riverDistance(x, z) > RIVER.width * 1.5
      && Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) > 1.5
      && x - coastX(z) > 25 && Math.hypot(x, z) > 85;

    // Mango trees: in clumps on the plain, along the river, and up the hills.
    const clumps = [[-30, -140, 30, 5], [40, -260, 35, 4], [-90, -320, 40, 4], [120, -420, 45, 4], [-60, -480, 50, 3], [10, -560, 50, 3],
      [150, -200, 40, 4], [200, -300, 40, 3], [60, -95, 20, 2]];
    for (const [cx, cz, spread, n] of clumps) {
      for (let i = 0; i < n; i += 1) {
        const a = random() * Math.PI * 2, d = Math.sqrt(random()) * spread;
        const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
        const form = shape(x, z);
        if (!free(x, z) || form.desert > 0.1 || form.mountain > 0.05) continue;
        spots.realmangotreefar.push([x, height(x, z), z, 10 + random() * 4]);
      }
    }
    // Palms on the island, round its top, and a few along the beach.
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + random() * 0.6, d = ISLAND.radius * (0.15 + random() * 0.4);
      const x = ISLAND.x + Math.cos(a) * d, z = ISLAND.z + Math.sin(a) * d;
      spots.realpalm.push([x, height(x, z), z, 13 + random() * 4]);
    }
    for (const z of [-130, -280]) {
      const x = coastX(z) + 14 + random() * 6;
      spots.realpalm.push([x, height(x, z), z, 12 + random() * 3]);
    }

    const gltf = new THREE.GLTFLoader();
    const draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) gltf.setDRACOLoader(draco);
    const grove = new THREE.Group();
    this.el.setObject3D('trees', grove);
    for (const [model, list] of Object.entries(spots)) {
      if (!list.length) continue;
      gltf.load(`assets/models/${model}.glb`, (loaded) => {
        if (!this.el.parentNode) return;
        const tree = loaded.scene;
        tree.updateMatrixWorld(true);
        const tall = new THREE.Box3().setFromObject(tree).getSize(new THREE.Vector3()).y || 1;
        const up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion();
        const stands = list.map(([x, y, z, h], i) => new THREE.Matrix4().compose(
          new THREE.Vector3(x, y - 0.3, z), turn.setFromAxisAngle(up, i * 2.4).clone(), new THREE.Vector3(h / tall, h / tall, h / tall),
        ));
        const placed = new THREE.Matrix4();
        tree.traverse((part) => {
          if (!part.isMesh) return;
          const copies = new THREE.InstancedMesh(part.geometry, part.material, stands.length);
          stands.forEach((spot, i) => copies.setMatrixAt(i, placed.multiplyMatrices(spot, part.matrixWorld)));
          copies.instanceMatrix.needsUpdate = true;
          copies.castShadow = false;
          copies.userData.castShadow = false;
          copies.computeBoundingSphere();
          grove.add(copies);
        });
      });
    }
  },

  tick() {
    if (!this.uniforms) return;
    const act = named(this.data.acts);
    const glow = glowNow();
    const pick = this.uniforms.uPickA.value;
    pick.set(act === 'mountain' ? glow : 0, act === 'hill' ? glow : 0, act === 'plain' ? glow : 0, act === 'desert' ? glow : 0);
    this.uniforms.uPickB.value = act === 'island' ? glow : 0;
  },

  remove() { takeDown(this.el, ['land', 'trees']); },
});

/* --------------------------------------------------------------- water -- */

/** A flat ribbon along a line, `width(i)` wide at point i, at height `y(i)`. */
function ribbon(line, width, y) {
  const positions = [], uvs = [], index = [];
  let run = 0;
  line.forEach(([x, z], i) => {
    const [px, pz] = line[Math.max(0, i - 1)], [nx, nz] = line[Math.min(line.length - 1, i + 1)];
    let dx = nx - px, dz = nz - pz;
    const l = Math.hypot(dx, dz) || 1;
    dx /= l; dz /= l;
    if (i) run += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]);
    const w = width(i) / 2;
    positions.push(x - dz * w, y(i), z + dx * w, x + dz * w, y(i), z - dx * w);
    uvs.push(0, run / 8, (w * 2) / 8, run / 8);
    if (i) {
      const a = (i - 1) * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function waterLook(color, ripples, glowing) {
  const material = new THREE.MeshStandardMaterial({
    color, roughness: 0.08, metalness: 0.1, normalMap: ripples, normalScale: new THREE.Vector2(0.45, 0.45), envMapIntensity: 2.2,
    emissive: GLOW, emissiveIntensity: 0,
  });
  if (glowing) {
    // The sea and the ocean are one sheet: the sea near the shore, the ocean far out.
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, glowing);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vOut;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOut = length(position.xz);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vOut;\nuniform float uSea;\nuniform float uOcean;\nuniform vec3 uGlow;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat outer = smoothstep(620.0, 900.0, vOut);\ntotalEmissiveRadiance += uGlow * (uSea * (1.0 - outer) + uOcean * outer) * 0.45;');
    };
  }
  return material;
}

AFRAME.registerComponent('formswater', {
  schema: {
    acts: { type: 'array', default: ACTS },
    /** Metres a second the river's ripples run downstream. */
    flow: { type: 'number', default: 1.2 },
  },

  init() {
    this.ripples = tiled('sand_normal.jpg', false);
    this.waves = tiled('sand_normal.jpg', false);
    this.seaGlow = { uSea: { value: 0 }, uOcean: { value: 0 }, uGlow: { value: GLOW } };
    const water = new THREE.Group();

    // The sea: from the coast out to the horizon. Its land edge is a few metres in under the beach.
    const rows = [];
    for (let z = 700; z > -4200;) {
      rows.push(z);
      z -= Math.max(4, Math.abs(z) * 0.04);
    }
    const positions = [], uvs = [], index = [];
    rows.forEach((z, i) => {
      const edge = coastX(z) + 6;
      positions.push(-4500, 0, z, edge, 0, z);
      uvs.push(-4500 / 14, z / 14, edge / 14, z / 14);
      if (i) {
        const a = (i - 1) * 2;
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    });
    const seaShape = new THREE.BufferGeometry();
    seaShape.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    seaShape.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    seaShape.setIndex(index);
    seaShape.computeVertexNormals();
    const sea = new THREE.Mesh(seaShape, waterLook('#1f5f7c', this.waves, this.seaGlow));
    sea.position.y = SEA_LEVEL;
    water.add(sea);

    // The lake: an oval a little bigger than its cut, so its edge is under the bank.
    const lakeShape = new THREE.CircleGeometry(1, 64);
    lakeShape.rotateX(-Math.PI / 2);
    lakeShape.scale(LAKE.rx * 1.12, 1, LAKE.rz * 1.12);
    const lakeUv = lakeShape.getAttribute('uv');
    const lakeAt = lakeShape.getAttribute('position');
    for (let i = 0; i < lakeAt.count; i += 1) lakeUv.setXY(i, lakeAt.getX(i) / 8, lakeAt.getZ(i) / 8);
    this.lake = new THREE.Mesh(lakeShape, waterLook('#2d6a73', this.waves));
    this.lake.position.set(LAKE.x, LAKE_LEVEL, LAKE.z);
    water.add(this.lake);

    // The river: narrow where it comes down the mountain, full width on the plain,
    // and down to the sea's level where it runs into it.
    const line = RIVER_LINE;
    const length = [0];
    for (let i = 1; i < line.length; i += 1) length.push(length[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    const total = length[length.length - 1];
    const ys = line.map(([x, z], i) => {
      const above = shape(x, z).h - 0.9;
      const toSea = smooth(total - 40, total, length[i]);
      // Coming down the mountain it runs a little proud of its bed, so the falls are not lost in it.
      return (above > 0 ? above + 1.2 : Math.max(-0.9, above)) * (1 - toSea) + SEA_LEVEL * toSea + 0.05;
    });
    // Smooth the climb down the mountain, so the water never runs uphill.
    for (let i = ys.length - 2; i >= 0; i -= 1) ys[i] = Math.max(ys[i], ys[i + 1]);
    const width = (i) => RIVER.width * 1.9 * (0.35 + 0.65 * smooth(0, 160, length[i]));
    this.river = new THREE.Mesh(ribbon(line, width, (i) => ys[i]), waterLook('#2f6f88', this.ripples));
    water.add(this.river);

    water.traverse((part) => {
      if (!part.isMesh) return;
      part.castShadow = false;
      part.receiveShadow = true;
      part.userData.castShadow = false;
    });
    this.el.setObject3D('water', water);
  },

  tick(time, dt) {
    const step = Math.min(dt || 16, 100) / 1000;
    this.ripples.offset.y -= step * (this.data.flow / 8);
    this.waves.offset.x += step * 0.012;
    this.waves.offset.y += step * 0.02;
    const act = named(this.data.acts);
    const glow = glowNow();
    this.seaGlow.uSea.value = act === 'sea' ? glow : 0;
    this.seaGlow.uOcean.value = act === 'ocean' ? glow : 0;
    this.lake.material.emissiveIntensity = act === 'lake' ? glow * 0.4 : 0;
    this.river.material.emissiveIntensity = act === 'river' ? glow * 0.5 : 0;
  },

  remove() {
    takeDown(this.el, ['water']);
    this.ripples?.dispose();
    this.waves?.dispose();
  },
});

/* ------------------------------------------------------------- bastion -- */

/**
 * The bastion: a round stone tower on the top of the rock, the child on its
 * roof. Its front edge is a step and a half ahead of the child, with a low iron
 * railing along it the child looks over; behind, a battlement of
 * stone. The tower's wall drops to the rock below, which is what the child
 * sees when they look down over the railing.
 */
AFRAME.registerComponent('formsbastion', {
  schema: {
    /** The roof is a circle this wide round a point this far behind the child. */
    radius: { type: 'number', default: 3.6 },
    back: { type: 'number', default: 1.2 },
  },

  init() {
    const { radius, back } = this.data;
    const group = new THREE.Group();
    const stone = tiled('paving_color.jpg');
    stone.repeat.set(1.5, 1.5);
    const stoneNormal = tiled('paving_normal.jpg', false);
    const wallStone = tiled('plaster_color.jpg');
    wallStone.repeat.set(6, 2);

    // The roof.
    const roofShape = new THREE.CircleGeometry(radius, 48);
    roofShape.rotateX(-Math.PI / 2);
    const roof = new THREE.Mesh(roofShape, new THREE.MeshStandardMaterial({ map: stone, normalMap: stoneNormal, color: '#d9b994', roughness: 0.95 }));
    roof.position.set(0, 0.01, back);
    roof.receiveShadow = true;
    roof.userData.castShadow = false;
    group.add(roof);

    // The tower's wall, down into the rock; a rim of stone round the roof's edge.
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius + 0.6, 12, 48, 1, true),
      new THREE.MeshStandardMaterial({ map: wallStone, color: '#b8946c', roughness: 0.95, side: THREE.DoubleSide }),
    );
    wall.position.set(0, -6, back);
    wall.receiveShadow = true;
    wall.castShadow = true;
    group.add(wall);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.09, 6, 64), new THREE.MeshStandardMaterial({ color: '#a2825f', roughness: 0.9 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 0.06, back);
    rim.castShadow = true;
    group.add(rim);

    // The railing along the front: dark iron posts and two rails, on the part of the edge ahead of the child.
    // It is LOW (knee high to a child): the plain, the river and the lake lie 5 to 12 degrees under the
    // horizon, and a rail at waist height drew a black bar right across them, on a screen and in a headset.
    const RAIL = { top: 0.42, mid: 0.21 };
    const iron = new THREE.MeshStandardMaterial({ color: '#2b2b2e', roughness: 0.55, metalness: 0.6 });
    const from = -Math.PI * 0.64, to = Math.PI * 0.64; // angles round the roof's middle, 0 straight ahead
    const edge = (a, r = radius - 0.12) => new THREE.Vector3(Math.sin(a) * r, 0, back - Math.cos(a) * r);
    const postShape = new THREE.CylinderGeometry(0.022, 0.026, 1, 8);
    const posts = Math.round(((to - from) * radius) / 0.55);
    for (let i = 0; i <= posts; i += 1) {
      const p = edge(from + ((to - from) * i) / posts);
      const post = new THREE.Mesh(postShape, iron);
      post.scale.y = RAIL.top;
      post.position.set(p.x, RAIL.top / 2, p.z);
      post.castShadow = true;
      group.add(post);
    }
    for (const y of [RAIL.mid, RAIL.top]) {
      const curve = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => edge(from + ((to - from) * i) / 24).setY(y)));
      const rail = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, y === RAIL.top ? 0.028 : 0.018, 8, false), iron);
      rail.castShadow = true;
      group.add(rail);
    }

    // The battlement behind: a low wall, and stone teeth (merlons) along it.
    const blockStone = tiled('paving_color.jpg');
    const block = new THREE.MeshStandardMaterial({ map: blockStone, normalMap: stoneNormal, color: '#c9976a', roughness: 0.95 });
    const wallFrom = Math.PI * 0.68, wallTo = Math.PI * 1.32;
    const pieces = 9;
    for (let i = 0; i < pieces; i += 1) {
      const a0 = wallFrom + ((wallTo - wallFrom) * i) / pieces, a1 = wallFrom + ((wallTo - wallFrom) * (i + 1)) / pieces;
      const mid = (a0 + a1) / 2;
      const p = edge(mid, radius - 0.25);
      const long = (a1 - a0) * (radius - 0.25) + 0.02;
      const low = new THREE.Mesh(new THREE.BoxGeometry(long, 0.75, 0.42), block);
      low.position.set(p.x, 0.375, p.z);
      low.rotation.y = -mid;
      low.castShadow = true;
      low.receiveShadow = true;
      group.add(low);
      if (i % 2 === 0) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(long, 0.55, 0.42), block);
        tooth.position.set(p.x, 1.02, p.z);
        tooth.rotation.y = -mid;
        tooth.castShadow = true;
        tooth.receiveShadow = true;
        group.add(tooth);
      }
    }
    this.el.setObject3D('bastion', group);
  },

  remove() { takeDown(this.el, ['bastion']); },
});

