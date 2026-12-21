/**
 * The land and the water seen from the fort on the hill, for the
 * land-and-water-forms lesson (app/stages/burjnazara.json).
 *
 *   formsland     the whole land to the horizon: the rock under the fort, the
 *                 plain with its fields and its village, the wooded hills, the
 *                 desert's dunes, the beach and the island, the snow mountains
 *                 far ahead, and every tree that stands on it
 *   formswater    the sea out to the horizon, the lake, and the river that
 *                 comes down from the mountains and across the plain to the sea
 *   formsbastion  the stone bastion the child stands on: its roof, an iron
 *                 railing along the front, a battlement behind, a flag
 *
 * The shape of everything is in landforms-plan.js, which the lesson's tool
 * reads too, so a camel stands on a dune and not inside it.
 *
 * ## Why it looks like land and not like a drawing of it
 *
 * The ground is photographs of ground. Each point of the land knows how much
 * it is grass, sand and rock (the rest is earth), and the four photographs are
 * mixed by that, each laid twice: once small, for the grain close by, and once
 * big, so that a kilometre off the land still has light and dark in it and
 * never shows the same square over and over. The colour of a place (golden
 * for the dunes, pale for the beach, dry green for the plain) is worked out
 * for each point and only tints the photographs.
 *
 * The fields are drawn for every dot of the screen, not for every point of the
 * land: which field a place is in, which crop grows in it (yellow mustard,
 * green wheat, dark paddy, brown ploughed earth, pale stubble), its rows, and
 * the footpath round it. So their edges are sharp from any distance.
 *
 * The mountains are real models of snow mountains, stood beyond the foothills.
 *
 * The trees are pictures of real trees. A wood wants a thousand trees and a
 * headset cannot draw a thousand models, so each kind of tree is drawn ONCE,
 * when the place opens, into a small picture, and that picture is stood up a
 * thousand times, each turned to face the fort. The child never leaves the
 * fort, so a flat tree is never seen from the side. Each throws a shadow.
 *
 * The water is coloured by how deep it is: clear and green over the sand at
 * the shore, deep blue further out, and white where the waves lap the beach.
 * It mirrors the sky.
 *
 * ## Lit up as it is named
 *
 * When a step names a form ("This is a desert"), that form brightens a little
 * and breathes, and only that form. Which form is named on which step is
 * `acts`, written into the place by tools/build/landforms.js in step order.
 *
 * ## Shadows
 *
 * The sun's own shadows reach only the bastion (a few metres round the child);
 * a hill's shadow on the plain is a hundred metres long. So the land works out
 * its own: every point looks along the line to the sun, and if a hill or a
 * dune is in the way it is drawn dark.
 */

import {
  ACTS, HILLS, ISLAND, LAKE, LAKE_LEVEL, MEADOW, MOUNTAINS, RIVER, RIVER_ALONG, RIVER_LEVEL, RIVER_LINE, ROCK_WIDE, SEA_LEVEL, VILLAGE,
  coastX, fbm, height, lakeDistance, noise, riverDistance, shape, smooth,
} from './landforms-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';

const TEXTURES = 'assets/textures/';
const MODELS = 'assets/models/';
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
      part.userData.picture?.dispose();
      for (const material of [].concat(part.material ?? [])) {
        for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
        material.dispose();
      }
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
  return smooth(0.3, 1.4, t) * (0.6 + 0.4 * Math.sin(t * 2.6));
}

const GLOW = new THREE.Color('#ffd27a');
const C = (hex) => new THREE.Color(hex);

/** A loader for the place's models, with the scene's own unpacker. */
function modelLoader(el) {
  const gltf = new THREE.GLTFLoader();
  const draco = el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
  if (draco) gltf.setDRACOLoader(draco);
  return (model) => new Promise((resolve, reject) => gltf.load(`${MODELS}${model}.glb`, (loaded) => resolve(loaded.scene), undefined, reject));
}

/* ---------------------------------------------------------------- land -- */

/** Rings out from the child: close together near, further apart far, as the eye sees them; still close out to the mountains' feet, so the trees there stand on the land and not under it. */
function rings() {
  const out = [];
  for (let r = 2; r < 2600;) {
    out.push(r);
    r += Math.max(1.8, r * (r < 650 ? 0.04 : r < 1400 ? 0.048 : 0.11));
  }
  out.push(2600);
  return out;
}

/** Angles round the child, 0 straight ahead: closer together in front, where the lesson is, than behind. */
function angles(count) {
  return Array.from({ length: count }, (_, i) => {
    const u = (i / count) * 2 - 1;
    return Math.PI * (u - (0.42 / Math.PI) * Math.sin(Math.PI * u));
  });
}

/** What a place's ground looks like on average, before its photograph gives it grain. */
const LOOK = {
  meadow: C('#8a9650'),
  meadowDry: C('#ab9f62'),
  hill: C('#6a8a3c'),
  hillDry: C('#93934e'),
  wood: C('#3f5c2a'),
  rock: C('#8d877a'),
  rockDark: C('#69635a'),
  crag: C('#a08a6c'),
  sand: C('#d48a3c'),
  sandLight: C('#e6ab5c'),
  beach: C('#e2cc98'),
  wet: C('#b9a57a'),
  seabed: C('#7d9c86'),
  island: C('#6a943e'),
  bank: C('#cdb98c'),
  scrub: C('#b39a62'),
  farBlue: C('#55705c'),
};

/** Where crops are grown: the plain in front of the fort, out to the foothills. 0 to 1. */
function farmed(x, z, form) {
  const r = Math.hypot(x, z);
  return form.plain * smooth(ROCK_WIDE + 14, ROCK_WIDE + 34, r) * smooth(760, 600, r) * smooth(60, 0, z)
    * smooth(24, 44, x - coastX(z)) * smooth(RIVER.width * 1.2, RIVER.width * 1.9, riverDistance(x, z)) * smooth(1.25, 1.6, lakeDistance(x, z));
}

/**
 * The colour of the land at x z, `h` metres over the plain, and what its
 * ground is made of: `made` is filled with how much is grass, sand, rock and
 * field (what is left over is earth).
 */
function groundAt(x, z, h, form, slope, out, made) {
  const r = Math.hypot(x, z);
  const patch = 0.5 + 0.5 * fbm(x / 80, z / 80, 7);
  let grass = 0.25 + 0.3 * patch, sand = 0, rock = 0;

  // The plain: meadow, greener in some places and drier in others.
  out.copy(LOOK.meadow).lerp(LOOK.meadowDry, patch);
  const field = farmed(x, z, form);

  // The river's and the lake's sandy banks.
  const bank = Math.max(1 - smooth(RIVER.width * 0.85, RIVER.width * 1.5, riverDistance(x, z)), 1 - smooth(1.02, 1.36, lakeDistance(x, z)));
  if (bank > 0) { out.lerp(LOOK.bank, bank); sand = Math.max(sand, bank); }

  // Hills: grass, darker where the woods are, rock where they are steep.
  if (form.hill > 0) {
    const k = smooth(0, 0.3, form.hill);
    const green = new THREE.Color().copy(LOOK.hill).lerp(LOOK.hillDry, 0.5 + 0.5 * fbm(x / 34, z / 34, 13));
    green.lerp(LOOK.wood, 0.5 * smooth(-0.55, -0.05, fbm(x / 75, z / 75, 61, 2)));
    const bare = smooth(0.2, 0.42, slope + 0.1 * fbm(x / 12, z / 12, 15));
    green.lerp(LOOK.rock, bare * 0.85);
    out.lerp(green, k);
    grass += (0.85 - grass) * k * (1 - bare);
    rock = Math.max(rock, k * bare);
  }

  // The mountains' feet: dark woods, grey rock on the ridges.
  if (form.foot > 0) {
    const m = new THREE.Color().copy(LOOK.wood).lerp(LOOK.hill, 0.25 + 0.25 * fbm(x / 70, z / 70, 17));
    const bare = smooth(0.2, 0.42, slope) * 0.7 + 0.75 * smooth(95, 150, h + 20 * fbm(x / 60, z / 60, 27));
    m.lerp(LOOK.rock, Math.min(1, bare)).lerp(LOOK.rockDark, 0.3 * (0.5 + 0.5 * noise(x / 45, z / 45, 19)));
    out.lerp(m, form.foot);
    grass += (0.8 - grass) * form.foot * (1 - Math.min(1, bare));
    rock = Math.max(rock, form.foot * Math.min(1, bare));
  }

  // Far blue hills round the land side of the horizon.
  if (r > 1400 && h > 8) out.lerp(LOOK.farBlue, smooth(8, 40, h) * 0.8 * (1 - form.desert));

  // The desert: golden sand, paler on the crests; a strip of dry scrub where it meets the green land.
  if (form.desert > 0) {
    const gold = new THREE.Color().copy(LOOK.sand).lerp(LOOK.sandLight, 0.5 + 0.5 * fbm(x / 55, z / 55, 44));
    out.lerp(LOOK.scrub, smooth(0, 0.5, form.desert)).lerp(gold, smooth(0.25, 0.8, form.desert));
    sand = Math.max(sand, smooth(0.15, 0.7, form.desert));
    grass *= 1 - smooth(0, 0.5, form.desert);
    rock *= 1 - form.desert;
  }

  // The beach and the sea bed.
  if (h < 2.4 && (form.sea > 0 || form.island > 0 || x - coastX(z) < 34)) {
    const shore = new THREE.Color().copy(LOOK.beach).lerp(LOOK.wet, smooth(0.3, -1.3, h)).lerp(LOOK.seabed, smooth(-1.8, -4.5, h));
    const k = smooth(2.4, 0.9, h);
    out.lerp(shore, k);
    sand = Math.max(sand, k);
    grass *= 1 - k;
  }
  // The island: green on top.
  if (form.island > 0 && h > 2.2) {
    const k = smooth(2.2, 4.6, h) * form.island;
    out.lerp(LOOK.island, k);
    grass += (0.9 - grass) * k;
  }

  // The rock the fort stands on.
  if (form.rock > 0) {
    const k = form.rock * smooth(3, 9, h);
    const stone = new THREE.Color().copy(LOOK.crag).lerp(LOOK.rock, 0.5 + 0.5 * noise(x / 5, z / 5, 23));
    out.lerp(stone, k);
    rock = Math.max(rock, k);
    grass *= 1 - k;
  }

  const whole = Math.max(1, grass + sand + rock);
  made.set(grass / whole, sand / whole, rock / whole, field);
  return out;
}

/** The land's heights every 10 metres, over the part of it that can throw a shadow anyone sees. */
function heightMap() {
  const CELL = 10, X0 = -700, Z0 = -1200, NX = 201, NZ = 150;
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

/** The land's own colour: four photographs of ground mixed, the fields drawn in, the hills' shadows laid over. */
const LAND_VERTEX_HEAD = `
attribute vec4 made;
attribute vec4 formA;
attribute float lit;
varying vec4 vMade;
varying vec2 vLand;
varying float vLit;
varying float vPicked;
uniform vec4 uPickA;`;
const LAND_VERTEX_BODY = `
vMade = made;
vLand = position.xz;
vLit = lit;
vPicked = dot(formA, uPickA);`;
const LAND_FRAGMENT_HEAD = `
varying vec4 vMade;
varying vec2 vLand;
varying float vLit;
varying float vPicked;
uniform sampler2D tGrass;
uniform sampler2D tEarth;
uniform sampler2D tSand;
uniform sampler2D tRock;
uniform vec3 uCrop[6];
uniform vec3 uGlow;
float landHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`;
const LAND_FRAGMENT_BODY = `
{
  vec2 p = vLand;
  // Each ground twice: small for its grain, big so the far land is not flat. Each over its own average, so it only gives light and dark.
  vec3 earth = (texture2D(tEarth, p * 0.151).rgb * 0.55 + texture2D(tEarth, p * 0.0173).rgb * 0.45) / vec3(0.318, 0.293, 0.100);
  vec3 grass = (texture2D(tGrass, p * 0.173).rgb * 0.5 + texture2D(tGrass, p * 0.0231).rgb * 0.5) / vec3(0.120, 0.154, 0.031);
  vec3 sand = (texture2D(tSand, p * 0.117).rgb * 0.5 + texture2D(tSand, p * 0.0137).rgb * 0.5) / vec3(0.283, 0.238, 0.196);
  vec3 rock = (texture2D(tRock, p * 0.061).rgb * 0.5 + texture2D(tRock, p * 0.0097).rgb * 0.5) / vec3(0.167, 0.118, 0.048);
  // Their colour is the land's own; only a little of the photograph's is kept.
  earth = mix(vec3(dot(earth, vec3(0.333))), earth, 0.35);
  grass = mix(vec3(dot(grass, vec3(0.333))), grass, 0.3);
  sand = mix(vec3(dot(sand, vec3(0.333))), sand, 0.1);
  rock = mix(vec3(dot(rock, vec3(0.333))), rock, 0.3);
  float wEarth = max(0.0, 1.0 - vMade.x - vMade.y - vMade.z);
  vec3 grain = earth * wEarth + grass * vMade.x + sand * vMade.y + rock * vMade.z;
  grain = clamp(mix(vec3(1.0), grain, 1.15), 0.35, 1.9);
  vec3 ground = diffuseColor.rgb * grain;

  if (vMade.w > 0.004) {
    // The fields: laid a little askew, each row of them shifted along like bricks in a wall.
    vec2 q = vec2(p.x * 0.94 + p.y * 0.34, -p.x * 0.34 + p.y * 0.94);
    float row = floor(q.y / 46.0);
    vec2 cell = vec2((q.x + landHash(vec2(row, 3.0)) * 64.0) / 64.0, q.y / 46.0);
    vec2 id = floor(cell);
    vec2 f = fract(cell);
    float crop = landHash(id);
    float other = landHash(id + 31.7);
    vec3 grown = crop < 0.24 ? uCrop[0] : crop < 0.46 ? uCrop[1] : crop < 0.62 ? uCrop[2] : crop < 0.84 ? uCrop[3] : uCrop[4];
    grown *= 0.88 + 0.24 * other;
    // Its rows, along the field or across it; too far off to tell apart, they are left out.
    float phase = (other < 0.5 ? q.x : q.y) * (crop >= 0.46 && crop < 0.62 ? 1.75 : 2.6);
    float rows = sin(phase) * (1.0 - smoothstep(0.9, 2.4, fwidth(phase)));
    grown *= 1.0 + 0.2 * rows;
    grown *= mix(vec3(1.0), (crop >= 0.46 && crop < 0.62) ? earth : grass, 0.7);
    // The footpath round it.
    vec2 edge = min(f, 1.0 - f) * vec2(64.0, 46.0);
    float path = 1.0 - smoothstep(0.8, 2.0 + 0.004 * length(p), min(edge.x, edge.y));
    grown = mix(grown, uCrop[5] * earth, path);
    ground = mix(ground, grown, vMade.w);
  }
  diffuseColor.rgb = ground * vLit * 0.6;
}`;

AFRAME.registerComponent('formsland', {
  schema: {
    /** Where the sun is, as a direction from the land: the same as the place's sun. */
    sun: { type: 'vec3', default: { x: 16, y: 12, z: 9 } },
    acts: { type: 'array', default: ACTS },
    seed: { type: 'number', default: 8 },
  },

  init() {
    this.sun = new THREE.Vector3(this.data.sun.x, this.data.sun.y, this.data.sun.z).normalize();
    this.peaks = [];
    this.build();
    this.plant().catch((problem) => console.warn('formsland: could not plant the land', problem));
  },

  build() {
    const R = rings(), A = angles(216);
    const nr = R.length, na = A.length;
    const count = nr * na;
    const position = new Float32Array(count * 3);
    const colour = new Float32Array(count * 3);
    const made = new Float32Array(count * 4);
    const formA = new Float32Array(count * 4);
    const lit = new Float32Array(count);
    const sun = this.sun;
    const c = new THREE.Color();
    const mix = new THREE.Vector4();

    // First the heights, so slopes and shadows can be read off them.
    const forms = new Array(count);
    for (let i = 0; i < nr; i += 1) {
      for (let j = 0; j < na; j += 1) {
        const k = i * na + j;
        const x = Math.sin(A[j]) * R[i], z = -Math.cos(A[j]) * R[i];
        const form = shape(x, z);
        forms[k] = form;
        position.set([x, height(x, z), z], k * 3);
        formA.set([smooth(0, 0.3, form.hill), form.plain, form.desert, form.island], k * 4);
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

    // Then the colours, and the shadow of whatever hill or dune stands between the point and the sun.
    // The sun's line is looked along on a coarse map of the heights, read once: working the
    // land's shape out afresh at every point of every line would take a headset seconds.
    const heights = heightMap();
    for (let k = 0; k < count; k += 1) {
      const x = position[k * 3], h = position[k * 3 + 1], z = position[k * 3 + 2];
      groundAt(x, z, h, forms[k], 1 - normal.getY(k), c, mix);
      colour.set([c.r, c.g, c.b], k * 3);
      made.set([mix.x, mix.y, mix.z, mix.w], k * 4);
      let shade = 1;
      if (Math.hypot(x, z) < 1150 && h > -1.2) {
        for (let along = 7; along < 420; along *= 1.14) {
          const y = h + sun.y * along;
          if (y > 110) break;
          if (heights.at(x + sun.x * along, z + sun.z * along) > y + 0.6) { shade = 0.62; break; }
        }
      }
      // Every slope a little brighter facing the sun and darker turned from it than the light alone
      // makes it; most of all on the dunes, whose whole shape is their bright side and their dark one.
      const facing = smooth(0.3, 0.92, normal.getX(k) * sun.x + normal.getY(k) * sun.y + normal.getZ(k) * sun.z);
      const strong = forms[k].desert;
      lit[k] = shade * ((0.86 + 0.2 * facing) * (1 - strong) + (0.6 + 0.52 * facing) * strong);
    }
    // A shadow's edge is as sharp as the land's points are close: soften it once, so it has no saw teeth.
    const soft = new Float32Array(count);
    for (let i = 0; i < nr; i += 1) {
      for (let j = 0; j < na; j += 1) {
        const k = i * na + j;
        const inward = Math.max(0, i - 1) * na + j, outward = Math.min(nr - 1, i + 1) * na + j;
        soft[k] = (lit[k] * 2 + lit[i * na + ((j + 1) % na)] + lit[i * na + ((j + na - 1) % na)] + lit[inward] + lit[outward]) / 6;
      }
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    geometry.setAttribute('made', new THREE.BufferAttribute(made, 4));
    geometry.setAttribute('formA', new THREE.BufferAttribute(formA, 4));
    geometry.setAttribute('lit', new THREE.BufferAttribute(soft, 1));

    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    this.uniforms = {
      uPickA: { value: new THREE.Vector4() },
      uGlow: { value: GLOW },
      tGrass: { value: tiled('grass_color.jpg') },
      tEarth: { value: tiled('earth_color.jpg') },
      tSand: { value: tiled('sand_color.jpg') },
      tRock: { value: tiled('rockmoss_color.jpg') },
      // Mustard in flower, young wheat, ploughed earth, paddy, stubble; and the footpath between fields.
      uCrop: { value: ['#d9b92c', '#86a83c', '#8f6a48', '#5c8f38', '#c2a964', '#c9b48a'].map(C) },
    };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>${LAND_VERTEX_HEAD}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>${LAND_VERTEX_BODY}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>${LAND_FRAGMENT_HEAD}`)
        .replace('#include <color_fragment>', `#include <color_fragment>${LAND_FRAGMENT_BODY}`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlow * vPicked * 0.2;');
    };
    this.landMaterial = material;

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
        mesh.receiveShadow = false;
        mesh.userData.castShadow = false;
        land.add(mesh);
      }
    }
    geometry.setIndex(null);
    this.el.setObject3D('land', land);
  },

  /**
   * Everything that stands on the land: the mountains and the village (real
   * models), and the trees (a picture of each real tree, stood up many times).
   */
  async plant() {
    const load = modelLoader(this.el);
    const standing = new THREE.Group();
    this.el.setObject3D('standing', standing);
    const alive = () => Boolean(this.el.parentNode) && this.el.getObject3D('standing') === standing;

    // The mountains.
    const mountains = Promise.all([...new Set(MOUNTAINS.map((each) => each.model))].map(async (model) => {
      const made = await load(model);
      if (!alive()) return;
      const stands = MOUNTAINS.filter((each) => each.model === model).map((each) => new THREE.Matrix4().compose(
        new THREE.Vector3(each.x, each.base, each.z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (each.turn * Math.PI) / 180),
        new THREE.Vector3(each.wide, each.high, each.wide),
      ));
      const { cut } = MOUNTAINS.find((each) => each.model === model);
      for (const copies of copiesOf(made, stands)) {
        copies.material = copies.material.clone();
        copies.material.emissive = GLOW.clone();
        copies.material.emissiveIntensity = 0;
        copies.material.emissiveMap = null;
        // Its flat skirt of snow is left out: nothing lower than `cut` is drawn (the land rises under it instead).
        const uniforms = { uPart: { value: copies.userData.part }, uCut: { value: cut } };
        copies.material.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, uniforms);
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nuniform mat4 uPart;\nvarying vec3 vOwn;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = (uPart * vec4(position, 1.0)).xyz;');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform float uCut;\nvarying vec3 vOwn;')
            // The edge it is cut along wanders up and down, as a snow line does.
            .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vOwn.y < uCut + 1.6 * sin(vOwn.x * 0.31 + vOwn.z * 0.17) + 1.1 * sin(vOwn.x * 0.83 - vOwn.z * 0.59) + 0.6 * sin(vOwn.z * 1.9 + vOwn.x * 1.3)) discard;');
        };
        this.peaks.push(copies.material);
        standing.add(copies);
      }
    }));

    // The village: a few houses among the fields.
    const houses = Promise.all([...new Set(VILLAGE.houses.map(([model]) => model))].map(async (model) => {
      const made = await load(model);
      if (!alive()) return;
      const stands = VILLAGE.houses.filter(([name]) => name === model).map(([, x, z, turn]) => new THREE.Matrix4().compose(
        new THREE.Vector3(x, height(x, z) - 0.1, z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (turn * Math.PI) / 180),
        new THREE.Vector3(HOUSE_SIZE, HOUSE_SIZE, HOUSE_SIZE),
      ));
      for (const copies of copiesOf(made, stands)) standing.add(copies);
    }));

    // The trees: one picture of each kind, then all of them stood up in one batch.
    const kinds = Object.keys(TREES);
    const trees = Promise.all(kinds.map(load)).then((models) => {
      if (!alive()) return;
      const pictures = picturesOf(this.el.sceneEl.renderer, models, kinds.map((kind) => TREES[kind]));
      const list = treeSpots(seeded(this.data.seed), kinds);
      standing.add(treeShadows(list, this.sun));
      standing.add(flatTrees(pictures, list));
    });

    await Promise.all([mountains, houses, trees]);
  },

  tick() {
    if (!this.uniforms) return;
    const act = named(this.data.acts);
    const glow = glowNow();
    this.uniforms.uPickA.value.set(act === 'hill' ? glow : 0, act === 'plain' ? glow : 0, act === 'desert' ? glow : 0, act === 'island' ? glow : 0);
    for (const material of this.peaks) material.emissiveIntensity = act === 'mountain' ? glow * 0.16 : 0;
  },

  remove() {
    takeDown(this.el, ['land', 'standing']);
    for (const key of ['tGrass', 'tEarth', 'tSand', 'tRock']) this.uniforms?.[key].value.dispose();
  },
});

/** How many times its own size a village house is drawn, so it can be seen from the fort. */
const HOUSE_SIZE = 1.5;

/** A model drawn in several places at once: one batch for each of its parts. */
function copiesOf(model, stands) {
  model.updateMatrixWorld(true);
  const out = [];
  const placed = new THREE.Matrix4();
  model.traverse((part) => {
    if (!part.isMesh) return;
    const copies = new THREE.InstancedMesh(part.geometry, part.material, stands.length);
    stands.forEach((spot, i) => copies.setMatrixAt(i, placed.multiplyMatrices(spot, part.matrixWorld)));
    copies.instanceMatrix.needsUpdate = true;
    copies.castShadow = false;
    copies.receiveShadow = false;
    copies.userData.castShadow = false;
    copies.computeBoundingSphere();
    copies.userData.part = part.matrixWorld.clone();
    out.push(copies);
  });
  return out;
}

/* --------------------------------------------------------------- trees -- */

/**
 * Each kind of tree: how tall it stands, from and to, in metres, and the
 * colour its picture is cleared to (its own leaf colour, so its edges do not
 * go dark).
 */
const TREES = {
  realoakfull: { tall: [7, 11], behind: '#34521f' },
  realneem: { tall: [6.5, 9.5], behind: '#2f4a22' },
  realpalm: { tall: [9, 13], behind: '#3f5c26' },
};

/** Where every tree stands: a list of [x, height of the ground, z, how tall, which kind, how dark]. */
function treeSpots(random, kinds) {
  const spots = [];
  const put = (model, x, z, grow = 1, dark = 1) => {
    const [low, high] = TREES[model].tall;
    spots.push([x, height(x, z), z, (low + random() * (high - low)) * grow, kinds.indexOf(model), dark]);
  };
  const dry = (x, z) => riverDistance(x, z) > RIVER.width * 1.15 && lakeDistance(x, z) > 1.22 && x - coastX(z) > 26 && Math.hypot(x, z) > ROCK_WIDE + 12;
  const nearHouse = (x, z) => VILLAGE.houses.some(([, hx, hz]) => Math.hypot(x - hx, z - hz) < 9);
  /** `count` tries inside a box; a tree stands where `chance` lets it: it answers [which kind, how likely, how much bigger, how dark]. */
  const scatter = (count, [x0, x1, z0, z1], chance) => {
    for (let i = 0; i < count; i += 1) {
      const x = x0 + random() * (x1 - x0), z = z0 + random() * (z1 - z0);
      const pick = random(), kind = random();
      if (!dry(x, z)) continue;
      const model = chance(x, z, shape(x, z), kind);
      if (model && pick < model[1]) put(model[0], x, z, model[2], model[3]);
    }
  };

  // The hills: woods, thick in some places and open grass in others.
  for (const [hx, hz, , wide] of HILLS) {
    scatter(Math.round(wide * wide * 0.26), [hx - wide, hx + wide, hz - wide, hz + wide], (x, z, form, kind) => {
      if (form.hill < 0.03 || form.desert > 0.2) return null;
      if (Math.hypot(x - MEADOW.x, z - MEADOW.z) < MEADOW.radius) return null; // the goats' meadow
      const wood = smooth(-0.55, -0.05, fbm(x / 75, z / 75, 61, 2));
      return [kind < 0.8 ? 'realoakfull' : 'realneem', 0.1 + 0.6 * wood, 0.8, 1.22];
    });
  }
  // The mountains' feet: dark conifer woods. A kilometre off, so each is drawn bigger than life, or it is a dot.
  scatter(2800, [-560, 980, -1300, -740], (x, z, form, kind) => {
    if (form.foot < 0.2 || form.desert > 0.1) return null;
    return [kind < 0.8 ? 'realoakfull' : 'realneem', 0.25 + 0.7 * smooth(-0.3, 0.2, fbm(x / 90, z / 90, 63)), 1.9, 0.95];
  });
  // The plain: trees along the footpaths between fields, in small clumps, and thick along the river and round the lake.
  scatter(1900, [-330, 300, -780, -70], (x, z, form, kind) => {
    if (form.plain < 0.7) return null;
    const river = 1 - smooth(RIVER.width * 1.2, RIVER.width * 2.6, riverDistance(x, z));
    const lake = 1 - smooth(1.25, 1.75, lakeDistance(x, z));
    const clump = smooth(0.4, 0.58, fbm(x / 38, z / 38, 67));
    return [kind < 0.55 ? 'realneem' : 'realoakfull', Math.max(0.03, river * 0.6, lake * 0.5, clump * 0.5)];
  });
  // Round the village, shade trees.
  for (let i = 0; i < 18; i += 1) {
    const a = random() * Math.PI * 2, d = 14 + random() * 26;
    const x = VILLAGE.x + Math.cos(a) * d, z = VILLAGE.z + Math.sin(a) * d * 0.7;
    if (dry(x, z) && !nearHouse(x, z)) put(i % 3 ? 'realneem' : 'realoakfull', x, z);
  }
  // Palms: along the beach, and all over the island.
  for (let z = -90; z > -760; z -= 12 + random() * 22) {
    const x = coastX(z) + 17 + random() * 12;
    if (riverDistance(x, z) > RIVER.width * 1.6) put('realpalm', x, z);
  }
  for (let i = 0; i < 34; i += 1) {
    const a = random() * Math.PI * 2, d = ISLAND.radius * Math.sqrt(random()) * 0.74;
    const x = ISLAND.x + Math.cos(a) * d, z = ISLAND.z + Math.sin(a) * d;
    if (height(x, z) > 2.2 && Math.hypot(x - ISLAND.x + 8, z - ISLAND.z - 6) > 9) put('realpalm', x, z, 1.15);
  }
  return spots;
}

/** How many dots wide and tall each tree's picture is. */
const PICTURE = 256;

/**
 * A picture of each model, side by side in one sheet, each taken once from
 * where the fort sees it (a little from above, the sun on its right): what
 * `flatTrees` stands up in its place.
 */
function picturesOf(renderer, models, looks) {
  const fine = renderer.extensions.has('EXT_color_buffer_half_float') || renderer.extensions.has('EXT_color_buffer_float');
  const target = new THREE.WebGLRenderTarget(PICTURE * models.length, PICTURE, {
    type: fine ? THREE.HalfFloatType : THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
  });
  target.scissorTest = true;
  // Taken without disturbing what the scene is drawing: everything is put back after.
  const was = { target: renderer.getRenderTarget(), xr: renderer.xr.enabled, colour: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha(), shadows: renderer.shadowMap.autoUpdate };
  renderer.xr.enabled = false;
  renderer.shadowMap.autoUpdate = false;
  const across = models.map((model, i) => {
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3()), middle = box.getCenter(new THREE.Vector3());
    const wide = Math.max(size.x, size.z) * 1.04, tall = size.y * 1.02;
    const scene = new THREE.Scene();
    scene.add(model);
    scene.add(new THREE.HemisphereLight('#e6f0fa', '#7d8a4c', 1.5));
    const sun = new THREE.DirectionalLight('#fff3df', 3.2);
    sun.position.set(7, 6, 3);
    scene.add(sun);
    const camera = new THREE.OrthographicCamera(-wide / 2, wide / 2, tall / 2, -tall / 2, 0.1, 200);
    const TILT = 0.14;
    camera.position.set(middle.x, middle.y + Math.sin(TILT) * 60, middle.z + Math.cos(TILT) * 60);
    camera.lookAt(middle);
    target.viewport.set(i * PICTURE, 0, PICTURE, PICTURE);
    target.scissor.set(i * PICTURE, 0, PICTURE, PICTURE);
    renderer.setRenderTarget(target);
    renderer.setClearColor(new THREE.Color(looks[i].behind), 0);
    renderer.clear();
    renderer.render(scene, camera);
    scene.remove(model);
    model.traverse((part) => {
      part.geometry?.dispose();
      for (const material of [].concat(part.material ?? [])) {
        for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
        material.dispose();
      }
    });
    return wide / tall;
  });
  renderer.setRenderTarget(was.target);
  renderer.setClearColor(was.colour, was.alpha);
  renderer.xr.enabled = was.xr;
  renderer.shadowMap.autoUpdate = was.shadows;
  return { target, across };
}

/**
 * Every tree: its kind's picture stood up at its spot, turned to face the
 * fort, a little its own green. Drawn furthest first, so each tree's soft edge
 * lies over the trees behind it; the child never moves, so the order holds.
 */
function flatTrees({ target, across }, list) {
  const sorted = [...list].sort((a, b) => Math.hypot(b[0], b[2]) - Math.hypot(a[0], a[2]));
  const card = new THREE.PlaneGeometry(1, 1);
  card.translate(0, 0.5, 0);
  const which = new Float32Array(sorted.length);
  const material = new THREE.MeshBasicMaterial({ map: target.texture, transparent: true, depthWrite: false, side: THREE.DoubleSide, alphaTest: 0.04 });
  const kinds = across.length;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float which;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = vec2((which + 0.012 + 0.976 * uv.x) / ${kinds.toFixed(1)}, uv.y);`);
  };
  const trees = new THREE.InstancedMesh(card, material, sorted.length);
  const at = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), placed = new THREE.Matrix4();
  const tint = new THREE.Color();
  sorted.forEach(([x, y, z, tall, kind, dark], i) => {
    at.set(x, y - 0.2 + (Math.hypot(x, z) > 700 ? 2.5 : 0), z);
    turn.setFromAxisAngle(up, Math.atan2(-x, -z));
    // Every other one is the picture the other way round, so a wood is not one tree over and over.
    size.set(tall * across[kind] * (noise(x / 2.3, z / 2.3, 75) > 0 ? 1 : -1), tall, 1);
    trees.setMatrixAt(i, placed.compose(at, turn, size));
    which[i] = kind;
    const shade = (0.74 + 0.3 * (0.5 + 0.5 * noise(x / 9, z / 9, 71))) * dark;
    trees.setColorAt(i, tint.setRGB(shade * (0.98 + 0.1 * noise(x / 3, z / 3, 73)), shade, shade * 0.9));
  });
  card.setAttribute('which', new THREE.InstancedBufferAttribute(which, 1));
  trees.instanceMatrix.needsUpdate = true;
  trees.instanceColor.needsUpdate = true;
  trees.castShadow = false;
  trees.receiveShadow = false;
  trees.userData.castShadow = false;
  trees.frustumCulled = false;
  trees.renderOrder = 3;
  trees.userData.picture = target;
  return trees;
}

/** A soft round dark spot, for the shadow under a tree. */
function shadowSpot() {
  const canvas = document.createElement('canvas');
  canvas.width = 64; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const fade = ctx.createRadialGradient(32, 32, 4, 32, 32, 31);
  fade.addColorStop(0, 'rgba(0,0,0,0.5)');
  fade.addColorStop(0.55, 'rgba(0,0,0,0.38)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

/** Every tree's shadow: a dark spot lying on the ground, stretched away from the sun. */
function treeShadows(list, sun) {
  const card = new THREE.PlaneGeometry(1, 1);
  card.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({ map: shadowSpot(), color: '#1c2a16', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const near = list.filter(([x, , z]) => Math.hypot(x, z) < 560);
  const shadows = new THREE.InstancedMesh(card, material, near.length);
  const away = new THREE.Vector3(-sun.x, 0, -sun.z).normalize();
  const long = Math.min(1.9, Math.hypot(sun.x, sun.z) / sun.y);
  const at = new THREE.Vector3(), turn = new THREE.Quaternion(), lie = new THREE.Quaternion(), size = new THREE.Vector3(), placed = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0), slope = new THREE.Vector3();
  const heading = Math.atan2(away.x, away.z);
  near.forEach(([x, , z, tall], i) => {
    const reach = tall * long * 0.5;
    const cx = x + away.x * reach * 0.8, cz = z + away.z * reach * 0.8;
    const y = height(cx, cz);
    // Laid along the slope of the ground under it.
    slope.set(height(cx - 3, cz) - height(cx + 3, cz), 6, height(cx, cz - 3) - height(cx, cz + 3)).normalize();
    lie.setFromUnitVectors(up, slope);
    turn.setFromAxisAngle(up, heading).premultiply(lie);
    at.set(cx, y + 0.35, cz);
    size.set(tall * 0.62, 1, tall * 0.5 + reach * 1.5);
    shadows.setMatrixAt(i, placed.compose(at, turn, size));
  });
  shadows.instanceMatrix.needsUpdate = true;
  shadows.castShadow = false;
  shadows.receiveShadow = false;
  shadows.userData.castShadow = false;
  shadows.frustumCulled = false;
  shadows.renderOrder = 2;
  return shadows;
}

/* --------------------------------------------------------------- water -- */

/** Ripples for the water to catch the sky with: many small waves crossing, drawn so the picture joins itself at its edges. */
function ripplePicture() {
  const N = 256;
  const canvas = document.createElement('canvas');
  canvas.width = N; canvas.height = N;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(N, N);
  const random = seeded(31);
  const waves = Array.from({ length: 22 }, (_, i) => {
    const kx = Math.round((random() * 2 - 1) * (4 + i)), ky = Math.round((random() * 2 - 1) * (4 + i * 1.2)) || 5;
    return { kx, ky, phase: random() * Math.PI * 2, high: 1 / (1 + 0.07 * (kx * kx + ky * ky)) };
  });
  for (let y = 0; y < N; y += 1) {
    for (let x = 0; x < N; x += 1) {
      let dx = 0, dy = 0;
      for (const { kx, ky, phase, high } of waves) {
        const lean = Math.cos(((kx * x + ky * y) / N) * Math.PI * 2 + phase) * high;
        dx += lean * kx; dy += lean * ky;
      }
      const nx = -dx * 0.3, ny = -dy * 0.3, l = Math.hypot(nx, ny, 1);
      image.data.set([(nx / l * 0.5 + 0.5) * 255, (ny / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255, 255], (y * N + x) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function rippled(canvas, every) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.userData.every = every;
  return texture;
}

/**
 * Water: coloured by how deep it is at each point (`depth`, metres, given for
 * every corner of its shape), clear at its very edge so it has no hard line
 * against the sand, white where waves lap a beach, and a mirror for the sky.
 */
function waterLook({ shallow, deep, clears = 0.4, foam = 0, ripples, strength = 0.4, split = false }) {
  const material = new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.32, metalness: 0, normalMap: ripples, normalScale: new THREE.Vector2(strength, strength), envMapIntensity: 1.5, transparent: true,
  });
  const uniforms = {
    uShallow: { value: C(shallow) }, uDeep: { value: C(deep) }, uClears: { value: clears }, uFoam: { value: foam }, uTime: { value: 0 },
    uLit: { value: 0 }, uLitFar: { value: 0 }, uGlow: { value: GLOW },
  };
  material.userData.uniforms = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float depth;\nvarying float vDepth;\nvarying vec2 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDepth = depth;\nvAt = (modelMatrix * vec4(position, 1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vDepth;\nvarying vec2 vAt;\nuniform vec3 uShallow;\nuniform vec3 uDeep;\nuniform float uClears;\nuniform float uFoam;\nuniform float uTime;\nuniform float uLit;\nuniform float uLitFar;\nuniform vec3 uGlow;')
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  float d = max(vDepth, 0.0);
  diffuseColor.rgb = mix(uShallow, uDeep, 1.0 - exp(-d * uClears));
  diffuseColor.a = smoothstep(0.0, 0.3, d);
  // Waves lapping the beach: white lines that run in to the shore and fade.
  float wobble = sin(vAt.x * 0.071 + vAt.y * 0.043) + 0.6 * sin(vAt.x * 0.19 - vAt.y * 0.13);
  float lap = sin(d * 4.4 + uTime * 1.1 + wobble);
  float white = smoothstep(0.62, 0.96, lap) * (1.0 - smoothstep(0.25, 1.9, d)) + (1.0 - smoothstep(0.05, 0.42, d)) * 0.8;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97), clamp(white, 0.0, 1.0) * uFoam);
}`)
      // Ripples at three sizes laid over each other, each turned a different way, so the same wave is never seen twice.
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace(
        'texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0',
        '( texture2D( normalMap, vNormalMapUv ).xyz + texture2D( normalMap, mat2( 0.8, -0.6, 0.6, 0.8 ) * vNormalMapUv * 0.413 + vec2( 0.31, 0.57 ) ).xyz + texture2D( normalMap, mat2( 0.47, 0.883, -0.883, 0.47 ) * vNormalMapUv * 0.137 + vec2( 0.13, 0.81 ) ).xyz ) * 0.66667 - 1.0',
      ))
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
${split ? 'float outer = smoothstep(560.0, 820.0, length(vAt));\ntotalEmissiveRadiance += uGlow * (uLit * (1.0 - outer) + uLitFar * outer) * 0.1;' : 'totalEmissiveRadiance += uGlow * uLit * 0.12;'}`);
  };
  return material;
}

/** A shape from points and their depths, in rows of the same length. */
function sheet(points, perRow, every) {
  const positions = [], uvs = [], depths = [], index = [];
  points.forEach(([x, y, z, depth]) => {
    positions.push(x, y, z);
    uvs.push(x / every, z / every);
    depths.push(depth);
  });
  const rows = points.length / perRow;
  for (let j = 0; j < rows - 1; j += 1) {
    for (let i = 0; i < perRow - 1; i += 1) {
      const a = j * perRow + i, b = a + 1, c = a + perRow, d = c + 1;
      index.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('depth', new THREE.Float32BufferAttribute(depths, 1));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

AFRAME.registerComponent('formswater', {
  schema: {
    acts: { type: 'array', default: ACTS },
    /** Metres a second the river's ripples run downstream. */
    flow: { type: 'number', default: 1.6 },
  },

  init() {
    const picture = ripplePicture();
    this.waves = rippled(picture, 44);
    this.still = rippled(picture, 26);
    this.running = rippled(picture, 14);
    const water = new THREE.Group();

    // The sea: from just under the beach out to the horizon. Fine near the shore and round the island, where its colour changes; coarse beyond.
    const out = [-7, 0, 5, 11, 18, 26, 35, 46, 58, 72, 88, 106, 126, 150, 178, 210, 250, 310, 400, 560, 900, 1700, 4600];
    const rows = [];
    for (let z = 700; z > -4400;) {
      rows.push(z);
      z -= Math.max(8, Math.abs(z + 300) * 0.08);
    }
    const seaPoints = [];
    for (const z of rows) {
      const edge = coastX(z);
      for (const s of out) {
        const x = edge - s;
        seaPoints.push([x, 0, z, SEA_LEVEL - height(x, z)]);
      }
    }
    // Its own front faces up: the rows run away from the child and the columns to the left.
    this.sea = new THREE.Mesh(sheet(seaPoints, out.length, 44), waterLook({ shallow: '#4fb3a6', deep: '#0f456e', clears: 0.4, foam: 1, ripples: this.waves, strength: 0.028, split: true }));
    this.sea.material.side = THREE.DoubleSide;
    this.sea.position.y = SEA_LEVEL;
    water.add(this.sea);

    // The lake: rings from its middle out to a little past its shore, so its edge is under the bank.
    const lakePoints = [];
    const AROUND = 56;
    for (const k of [0.02, 0.3, 0.55, 0.75, 0.9, 1.0, 1.1, 1.22]) {
      for (let i = 0; i <= AROUND; i += 1) {
        const a = (i / AROUND) * Math.PI * 2;
        const x = LAKE.x + Math.cos(a) * LAKE.rx * k, z = LAKE.z + Math.sin(a) * LAKE.rz * k;
        lakePoints.push([x, 0, z, LAKE_LEVEL - height(x, z)]);
      }
    }
    this.lake = new THREE.Mesh(sheet(lakePoints, AROUND + 1, 26), waterLook({ shallow: '#5fae9c', deep: '#16566e', clears: 0.55, foam: 0.25, ripples: this.still, strength: 0.035 }));
    this.lake.material.side = THREE.DoubleSide;
    this.lake.position.y = LAKE_LEVEL;
    water.add(this.lake);

    // The river: narrow where it comes down from the mountains, full width on the plain,
    // and down to the sea's level where it runs into it.
    const line = RIVER_LINE;
    const length = RIVER_ALONG, ys = RIVER_LEVEL;
    const ACROSS = [-1, -0.72, -0.38, 0, 0.38, 0.72, 1];
    // It ends where it meets the sea, thinning away to nothing over its last metres, so no end of it lies on the sea.
    const mouth = line.findIndex(([x, z]) => x < coastX(z) - 2);
    const last = mouth < 0 ? line.length - 1 : mouth;
    const riverPoints = [];
    line.slice(0, last + 1).forEach(([x, z], i) => {
      const [px, pz] = line[Math.max(0, i - 1)], [nx, nz] = line[Math.min(line.length - 1, i + 1)];
      const l = Math.hypot(nx - px, nz - pz) || 1;
      const sx = -(nz - pz) / l, sz = (nx - px) / l;
      const half = RIVER.width * (0.5 + 0.42 * smooth(0, 260, length[i]));
      for (const k of ACROSS) {
        const ax = x + sx * half * k, az = z + sz * half * k;
        riverPoints.push([ax, ys[i], az, Math.min(3, ys[i] - height(ax, az)) * smooth(length[last], length[last] - 34, length[i])]);
      }
    });
    const riverShape = sheet(riverPoints, ACROSS.length, 14);
    // Its ripples run along it, not across the land: one turn of the picture every 14 metres downstream.
    const riverUv = riverShape.getAttribute('uv');
    line.slice(0, last + 1).forEach((_, i) => ACROSS.forEach((k, n) => riverUv.setXY(i * ACROSS.length + n, (k * RIVER.width) / 14, length[i] / 14)));
    this.river = new THREE.Mesh(riverShape, waterLook({ shallow: '#68b3a0', deep: '#185a7c', clears: 0.6, foam: 0.3, ripples: this.running, strength: 0.09 }));
    this.river.material.side = THREE.DoubleSide;
    water.add(this.river);

    water.traverse((part) => {
      if (!part.isMesh) return;
      part.castShadow = false;
      part.receiveShadow = false;
      part.userData.castShadow = false;
    });
    this.el.setObject3D('water', water);
  },

  tick(time, dt) {
    const step = Math.min(dt || 16, 100) / 1000;
    this.running.offset.y -= step * (this.data.flow / 14);
    this.waves.offset.x += step * 0.011;
    this.waves.offset.y += step * 0.019;
    this.still.offset.x += step * 0.006;
    this.still.offset.y -= step * 0.004;
    const act = named(this.data.acts);
    const glow = glowNow();
    const seconds = time / 1000;
    for (const [mesh, lit, far] of [[this.sea, act === 'sea', act === 'ocean'], [this.lake, act === 'lake', false], [this.river, act === 'river', false]]) {
      const uniforms = mesh.material.userData.uniforms;
      uniforms.uTime.value = seconds;
      uniforms.uLit.value = lit ? glow : 0;
      uniforms.uLitFar.value = far ? glow : 0;
    }
  },

  remove() {
    takeDown(this.el, ['water']);
    this.waves?.dispose();
    this.still?.dispose();
    this.running?.dispose();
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
    const block = new THREE.MeshStandardMaterial({ map: blockStone, normalMap: stoneNormal, color: '#e0bd92', roughness: 0.95 });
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
