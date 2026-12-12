/**
 * The land under the balloon: open country seen from thirty metres up.
 *
 *   landbelow    grass to the horizon, patchy as real grass is
 *   fieldsbelow  a quilt of crop fields with earth paths between them
 *   ribbonbelow  a river or a road winding across the land
 *   grovebelow   trees dotted over the land, each with its shadow
 *   ridgebelow   a line of far hills in the haze, round the whole horizon
 *   wickerlining woven cane over the walls and floor of the balloon's basket
 *
 * The balloon demo (app/stages/sky.json) has a drawn land under it: flat
 * colours, a toy. This one is for the balloon ride lesson
 * (app/stages/balloonsky.json) and is made of the photographed grass, earth
 * and road the other lands stand on, real water and real trees, lit by a low
 * sun, so a house on it throws a long dark shadow.
 *
 * Everything here lies flat at one height and is looked at from far off, and
 * that is the one hard thing about it. Two flat sheets a few centimetres
 * apart cannot be told apart a hundred metres away by the graphics card,
 * which then flickers between them (a field that crawls with grass, a river
 * with stripes of mud). So nothing here is laid OVER anything. The land is
 * painted first; then each flat layer is painted straight on top of it in a
 * fixed order (`LAYER`), with no question asked about which is nearer; and
 * only then is everything that stands up (houses, the basket, the letters)
 * drawn in the usual way, in front of the land wherever it is nearer.
 *
 * None of it throws a shadow (it is the ground) and all of it takes one.
 */

import { seeded } from './random.js';

const loader = new THREE.TextureLoader();
const TEXTURES = 'assets/textures/';

/** The order the flat layers are painted in, first to last. All before anything that stands up (0). */
const LAYER = { land: -30, earth: -28, crop: -27, verge: -26, road: -25, line: -24, bank: -23, water: -22, shade: -21 };

/** A photographed surface, repeated. */
function tiled(file, srgb = true) {
  const texture = loader.load(TEXTURES + file);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 16;
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Make a material one of the flat layers: painted over the land, whatever the depth says. */
function painted(material) {
  material.depthTest = false;
  material.depthWrite = false;
  return material;
}

/** A flat sheet as part of the ground: it takes shadows and throws none. */
function sheet(geometry, material, layer) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = layer;
  mesh.userData.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}

function takeDown(el, names) {
  for (const name of names) {
    const made = el.getObject3D(name);
    if (!made) continue;
    made.traverse((part) => {
      part.geometry?.dispose();
      for (const material of [].concat(part.material ?? [])) {
        for (const key of ['map', 'normalMap']) material[key]?.dispose();
        material.dispose();
      }
    });
    el.removeObject3D(name);
  }
}

/** Smooth noise from 0 to 1, the same on every device. */
function noise(seed) {
  const hash = (x, z) => {
    const s = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  return (x, z) => {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = x - ix, fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  };
}

/* --------------------------------------------------------------------- land */

AFRAME.registerComponent('landbelow', {
  schema: {
    /** How far the land reaches from under the balloon, in metres. */
    radius: { type: 'number', default: 1500 },
    /** How many metres one tile of the grass picture covers. */
    tile: { type: 'number', default: 11 },
    /** How much of the sky's light the grass takes; less makes shadows on it darker. */
    sky: { type: 'number', default: 1 },
    /** A colour the grass is dyed with. */
    tint: { type: 'color', default: '#ffffff' },
    seed: { type: 'number', default: 4 },
  },

  init() {
    const { radius, tile, sky, tint, seed } = this.data;

    // Squares of 50 m, each corner dyed a little differently: lush here, dry
    // there. One green from here to the horizon is a painted floor.
    const CELLS = Math.round((radius * 2) / 50);
    const geometry = new THREE.PlaneGeometry(radius * 2, radius * 2, CELLS, CELLS);
    geometry.rotateX(-Math.PI / 2);
    const lush = new THREE.Color('#bfd9a0'), dry = new THREE.Color('#fff3b8'), deep = new THREE.Color('#8fb27c');
    const dye = new THREE.Color(tint);
    const wide = noise(seed), fine = noise(seed + 9);
    const spots = geometry.attributes.position;
    const colours = new Float32Array(spots.count * 3);
    const mixed = new THREE.Color();
    for (let i = 0; i < spots.count; i += 1) {
      const x = spots.getX(i), z = spots.getZ(i);
      const a = wide(x / 230, z / 230), b = fine(x / 110, z / 110);
      mixed.copy(lush).lerp(dry, Math.min(1, Math.max(0, a * 1.5 - 0.35))).lerp(deep, b * 0.6).multiply(dye);
      colours.set([mixed.r, mixed.g, mixed.b], i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));

    const grass = tiled('grass_color.jpg');
    grass.repeat.set((radius * 2) / tile, (radius * 2) / tile);
    const material = new THREE.MeshStandardMaterial({
      map: grass, vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: sky,
    });
    // The same picture is laid a second time, bigger and turned, and the two
    // are mixed by a slow noise: without it the tiles show as a grid from up here.
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          float landNoise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
            float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
            float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
            float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
            return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
          }`)
        .replace('#include <map_fragment>', `
          #ifdef USE_MAP
            vec2 uvB = mat2(0.5, -0.866, 0.866, 0.5) * vMapUv * 0.37 + 0.37;
            float blend = smoothstep(0.3, 0.7, landNoise(vMapUv * 0.21));
            diffuseColor *= mix(texture2D(map, vMapUv), texture2D(map, uvB), blend);
          #endif`);
    };

    this.el.setObject3D('land', sheet(geometry, material, LAYER.land));
  },

  remove() { takeDown(this.el, ['land']); },
});

/* ------------------------------------------------------------------- fields */

/** What grows in a field: its colour from above. Rows show as stripes. */
const CROPS = ['#7fb536', '#4a8a2c', '#e0bd1f', '#cfa94a', '#8a6844', '#9ac24a', '#5f9c30'];

/** Light and dark bands side by side: the rows of a crop, seen from above. */
function rowsTexture() {
  const SIZE = 64;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = 4;
  const ctx = canvas.getContext('2d');
  const band = ctx.createLinearGradient(0, 0, SIZE, 0);
  band.addColorStop(0, '#ffffff');
  band.addColorStop(0.42, '#ffffff');
  band.addColorStop(0.6, '#b0b0b0');
  band.addColorStop(0.86, '#b0b0b0');
  band.addColorStop(1, '#ffffff');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, SIZE, 4);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 16;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

AFRAME.registerComponent('fieldsbelow', {
  schema: {
    /** The whole quilt, in metres: `width` across the child's view, `depth` away from them. */
    width: { type: 'number', default: 70 },
    depth: { type: 'number', default: 56 },
    cols: { type: 'int', default: 4 },
    rows: { type: 'int', default: 3 },
    /** The earth path between two fields, in metres. */
    path: { type: 'number', default: 1.6 },
    /** Metres from one row of a crop to the next. */
    row: { type: 'number', default: 1.5 },
    earth: { type: 'color', default: '#9b7b52' },
    seed: { type: 'number', default: 7 },
  },

  init() {
    const { width, depth, cols, rows, path, row, earth, seed } = this.data;
    const random = seeded(seed);

    /** Cut a length into `n` unequal parts: where each part starts and ends. */
    const cut = (length, n) => {
      const shares = Array.from({ length: n }, () => 0.75 + random() * 0.6);
      const whole = shares.reduce((sum, s) => sum + s, 0);
      let from = -length / 2;
      return shares.map((s) => {
        const part = [from, from + (s / whole) * length];
        from = part[1];
        return part;
      });
    };

    const positions = [], colours = [], uvs = [], index = [];
    const colour = new THREE.Color();
    let last = -1;
    for (const [x0, x1] of cut(width, cols)) {
      // Each strip is cut into fields on its own, so the paths do not run straight through like a net.
      for (const [z0, z1] of cut(depth, rows)) {
        let crop = Math.floor(random() * CROPS.length);
        if (crop === last) crop = (crop + 1) % CROPS.length;
        last = crop;
        colour.set(CROPS[crop]).multiplyScalar(0.92 + random() * 0.16);
        const along = random() < 0.5;
        const a = positions.length / 3;
        for (const [x, z] of [[x0 + path / 2, z0 + path / 2], [x1 - path / 2, z0 + path / 2], [x0 + path / 2, z1 - path / 2], [x1 - path / 2, z1 - path / 2]]) {
          positions.push(x, 0, z);
          colours.push(colour.r, colour.g, colour.b);
          uvs.push((along ? x : z) / row, (along ? z : x) / row);
        }
        index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const crops = new THREE.BufferGeometry();
    crops.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    crops.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    crops.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    crops.setIndex(index);
    crops.computeVertexNormals();

    const ground = new THREE.PlaneGeometry(width + path, depth + path);
    ground.rotateX(-Math.PI / 2);
    const soil = tiled('sand_color.jpg');
    soil.repeat.set((width + path) / 5, (depth + path) / 5);

    this.el.setObject3D('earth', sheet(ground, painted(new THREE.MeshStandardMaterial({ map: soil, color: earth, roughness: 1 })), LAYER.earth));
    this.el.setObject3D('crops', sheet(crops, painted(new THREE.MeshStandardMaterial({ map: rowsTexture(), vertexColors: true, roughness: 1 })), LAYER.crop));
  },

  remove() { takeDown(this.el, ['earth', 'crops']); },
});

/* ----------------------------------------------------------- river and road */

/**
 * A strip of ground that follows a winding line.
 * `across` is how many times the picture repeats over its width; `tile` is
 * how many metres of its length one picture covers.
 */
function ribbon(line, width, across = 1, tile = 1) {
  const positions = [], uvs = [], index = [];
  let run = 0;
  line.forEach((spot, i) => {
    const before = line[Math.max(0, i - 1)], after = line[Math.min(line.length - 1, i + 1)];
    const dx = after.x - before.x, dz = after.z - before.z;
    const length = Math.hypot(dx, dz) || 1;
    // To the left of the way the line runs.
    const sx = (dz / length) * (width / 2), sz = (-dx / length) * (width / 2);
    if (i) run += Math.hypot(spot.x - line[i - 1].x, spot.z - line[i - 1].z);
    positions.push(spot.x + sx, 0, spot.z + sz, spot.x - sx, 0, spot.z - sz);
    uvs.push(0, run / tile, across, run / tile);
    if (i) {
      const a = (i - 1) * 2;
      index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

AFRAME.registerComponent('ribbonbelow', {
  schema: {
    kind: { type: 'string', default: 'river', oneOf: ['river', 'road'] },
    /** The places it runs through, each "x z" in metres from the entity. */
    points: { type: 'array', default: ['0 0', '0 -100'] },
    width: { type: 'number', default: 14 },
    /** A river: its colour where the sky does not shine in it, and metres a second its ripples drift. */
    color: { type: 'color', default: '#2f7391' },
    flow: { type: 'number', default: 0.5 },
    /** A river: how strongly it mirrors the sky. The land is lit by a dim sky, and water under a dim sky is ink. */
    sky: { type: 'number', default: 3 },
  },

  init() {
    const { kind, points, width, color, sky } = this.data;
    const through = points.map((point) => {
      const [x, z] = String(point).trim().split(/\s+/).map(Number);
      return new THREE.Vector3(x, 0, z);
    });
    const curve = new THREE.CatmullRomCurve3(through, false, 'centripetal');
    // A point every four metres or so: a bend made of fewer is a bend with corners.
    const line = curve.getSpacedPoints(Math.max(8, Math.ceil(curve.getLength() / 4)));

    if (kind === 'road') {
      const tar = tiled('asphalt_color.jpg');
      this.el.setObject3D('verge', sheet(ribbon(line, width + 3.2), painted(new THREE.MeshStandardMaterial({ color: '#a48f6c', roughness: 1 })), LAYER.verge));
      this.el.setObject3D('road', sheet(ribbon(line, width, width / 4, 4), painted(new THREE.MeshStandardMaterial({ map: tar, color: '#9a9a9a', roughness: 0.95 })), LAYER.road));

      // The broken white line: a dash every other four metres.
      const dashes = [];
      for (let i = 0; i + 1 < line.length; i += 2) dashes.push(ribbon([line[i], line[i + 1]], 0.45));
      const marks = new THREE.BufferGeometry();
      const spots = [], index = [];
      dashes.forEach((dash, n) => {
        spots.push(...dash.attributes.position.array);
        index.push(...Array.from(dash.index.array, (v) => v + n * 4));
        dash.dispose();
      });
      marks.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
      marks.setIndex(index);
      marks.computeVertexNormals();
      this.el.setObject3D('line', sheet(marks, painted(new THREE.MeshStandardMaterial({ color: '#f1eee2', roughness: 0.9 })), LAYER.line));
      return;
    }

    // A river: a sandy bank either side, and water that mirrors the sky.
    const sand = tiled('sand_color.jpg');
    this.el.setObject3D('bank', sheet(ribbon(line, width * 1.34, (width * 1.34) / 6, 6), painted(new THREE.MeshStandardMaterial({ map: sand, color: '#d9c79c', roughness: 1 })), LAYER.bank));

    this.ripples = tiled('sand_normal.jpg', false);
    this.el.setObject3D('water', sheet(ribbon(line, width, width / 7, 7), painted(new THREE.MeshStandardMaterial({
      color, roughness: 0.1, metalness: 0.15, normalMap: this.ripples, normalScale: new THREE.Vector2(0.5, 0.5), envMapIntensity: sky,
    })), LAYER.water));
  },

  /** The ripples drift down the river. */
  tick(time, dt) {
    if (this.ripples) this.ripples.offset.y -= (Math.min(dt, 100) / 1000) * (this.data.flow / 7);
  },

  remove() { takeDown(this.el, ['verge', 'road', 'line', 'bank', 'water']); },
});

/* ------------------------------------------------------------------- basket */

/** Woven cane: weavers going over and under upright stakes. One tile, eight stakes wide. */
function weaveTexture() {
  const SIZE = 256, STAKE = 32, ROW = 16;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#4f3219';
  ctx.fillRect(0, 0, SIZE, SIZE);

  // The stakes: upright canes, seen where a weaver goes behind them.
  for (let x = 0; x < SIZE; x += STAKE) {
    const cane = ctx.createLinearGradient(x + 10, 0, x + 22, 0);
    cane.addColorStop(0, '#7a5229');
    cane.addColorStop(0.5, '#c79556');
    cane.addColorStop(1, '#7a5229');
    ctx.fillStyle = cane;
    ctx.fillRect(x + 10, 0, 12, SIZE);
  }
  // The weavers: each row goes in front of every other stake, and the next row in front of the ones between.
  for (let row = 0; row < SIZE / ROW; row += 1) {
    const y = row * ROW;
    const cane = ctx.createLinearGradient(0, y + 1, 0, y + ROW - 1);
    cane.addColorStop(0, '#8f6233');
    cane.addColorStop(0.45, '#e0b477');
    cane.addColorStop(1, '#7d5329');
    for (let x = (row % 2) * STAKE - STAKE * 3; x < SIZE + STAKE; x += STAKE * 2) {
      // In front of the stake at x + 16, from the middle of one gap to the middle of the next.
      ctx.fillStyle = cane;
      ctx.fillRect(x - 12, y + 1, STAKE + 24, ROW - 2);
      // It dips away at both ends, where it goes behind the next stake.
      for (const [from, to] of [[x - 12, x - 2], [x + STAKE + 12, x + STAKE + 2]]) {
        const dip = ctx.createLinearGradient(from, 0, to, 0);
        dip.addColorStop(0, 'rgba(60,36,16,0.75)');
        dip.addColorStop(1, 'rgba(60,36,16,0)');
        ctx.fillStyle = dip;
        ctx.fillRect(Math.min(from, to), y + 1, 10, ROW - 2);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 16;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * The cane a balloon basket is woven of, laid over the plain walls and floor
 * of the `balloon` builder's basket (same `basket`, `rim` and place).
 *
 * The child is told to look down over the edge, and when they do, half of
 * what they see is the inside of the basket. A plain brown wall there is a
 * cardboard box; woven cane is a balloon basket.
 */
AFRAME.registerComponent('wickerlining', {
  schema: {
    /** As the balloon's: how wide the basket is and how high its rim. */
    basket: { type: 'number', default: 1.7 },
    rim: { type: 'number', default: 0.72 },
    /** How many metres one tile of the weave (eight stakes) covers. */
    tile: { type: 'number', default: 0.36 },
  },

  init() {
    const { basket, rim, tile } = this.data;
    // The balloon's walls are 6 cm thick and stand on the lines half a basket out; the cane lies a few millimetres off each face.
    const WALL = 0.06, OFF = 0.004;
    const half = basket / 2;
    const tall = rim - 0.035;
    const positions = [], uvs = [], normals = [], index = [];
    /** A flat panel from corner `a` along `u` and `v`, facing `n`. */
    const panel = (a, u, v, n) => {
      const start = positions.length / 3;
      const lu = Math.hypot(...u), lv = Math.hypot(...v);
      for (const [s, t] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        positions.push(a[0] + u[0] * s + v[0] * t, a[1] + u[1] * s + v[1] * t, a[2] + u[2] * s + v[2] * t);
        uvs.push((lu * s) / tile, (lv * t) / tile);
        normals.push(...n);
      }
      index.push(start, start + 1, start + 2, start + 2, start + 1, start + 3);
    };
    /** One face of a wall: the wall stands `out` ("x z") from the middle, the face is `far` from the middle and looks towards `to`. */
    const face = (out, far, to) => {
      // Along the wall, the way that makes the panel's front the side it looks towards.
      const along = [to[1], 0, -to[0]];
      panel([out[0] * far - along[0] * half, 0, out[1] * far - along[2] * half], [along[0] * basket, 0, along[2] * basket], [0, tall, 0], [to[0], 0, to[1]]);
    };
    for (const out of [[0, -1], [0, 1], [1, 0], [-1, 0]]) {
      face(out, half - WALL / 2 - OFF, [-out[0], -out[1]]); // the inside, which the child sees
      face(out, half + WALL / 2 + OFF, out); // the outside
    }
    panel([-half + WALL, WALL + OFF, half - WALL], [basket - WALL * 2, 0, 0], [0, 0, -(basket - WALL * 2)], [0, 1, 0]);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setIndex(index);

    const cane = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: weaveTexture(), roughness: 0.82, metalness: 0 }));
    cane.userData.castShadow = false;
    this.el.setObject3D('cane', cane);
  },

  remove() { takeDown(this.el, ['cane']); },
});

/* -------------------------------------------------------------------- hills */

/**
 * Far hills: one long soft ridge right round the horizon.
 *
 * A hill a kilometre off is a blue shape with a rounded top and nothing on
 * it, so that is what this is: a wall with a wavy top edge, one flat colour
 * a little paler at the foot, which the land's own haze then fades. Hills
 * built as solid shapes with flat sides read from up here as tents.
 */
AFRAME.registerComponent('ridgebelow', {
  schema: {
    radius: { type: 'number', default: 900 },
    /** The highest summit, in metres over the land. */
    height: { type: 'number', default: 70 },
    color: { type: 'color', default: '#5f7f73' },
    foot: { type: 'color', default: '#7f9a78' },
    seed: { type: 'number', default: 5 },
  },

  init() {
    const { radius, height, color, foot, seed } = this.data;
    const random = seeded(seed);
    // Long swells with shorter ones riding on them; whole numbers of waves, so the ridge meets itself.
    const waves = [2, 3, 5, 8, 13, 21].map((count) => ({ count, phase: random() * Math.PI * 2, size: 1 / Math.sqrt(count) }));
    const most = waves.reduce((sum, wave) => sum + wave.size, 0);

    const STEPS = 360;
    const positions = [], colours = [], index = [];
    const top = new THREE.Color(color), low = new THREE.Color(foot);
    for (let i = 0; i <= STEPS; i += 1) {
      const angle = (i / STEPS) * Math.PI * 2;
      const swell = waves.reduce((sum, wave) => sum + Math.sin(angle * wave.count + wave.phase) * wave.size, 0) / most;
      const tall = height * (0.22 + 0.78 * (0.5 + 0.5 * swell) ** 1.6);
      const x = Math.sin(angle) * radius, z = -Math.cos(angle) * radius;
      positions.push(x, 0, z, x, tall, z);
      colours.push(low.r, low.g, low.b, top.r, top.g, top.b);
      if (i) {
        const a = (i - 1) * 2;
        index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    geometry.setIndex(index);

    const ridge = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    ridge.userData.castShadow = false;
    ridge.userData.receiveShadow = false;
    this.el.setObject3D('ridge', ridge);
  },

  remove() { takeDown(this.el, ['ridge']); },
});

/* -------------------------------------------------------------------- trees */

/** A soft dark patch on white, to be multiplied into the ground: a tree's shadow. */
function shadeTexture(dark) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 128, 128);
  const level = Math.round(255 * (1 - dark));
  const patch = ctx.createRadialGradient(64, 64, 0, 64, 64, 62);
  patch.addColorStop(0, `rgb(${level},${level + 6},${level + 14})`);
  patch.addColorStop(0.62, `rgb(${level},${level + 6},${level + 14})`);
  patch.addColorStop(1, '#ffffff');
  ctx.fillStyle = patch;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

AFRAME.registerComponent('grovebelow', {
  schema: {
    model: { type: 'string', default: 'realmangotreefar' },
    /** Where trees stand: each "x z rx rz count", an oval patch and how many trees are in it. */
    patches: { type: 'array', default: [] },
    /** How tall a tree is, in metres; each varies around it. */
    height: { type: 'number', default: 9 },
    /**
     * The shadow a tree lays on the grass, as metres of shadow for each metre
     * of tree: "x z", pointing away from the sun. The sun's own shadows reach
     * only the middle of the land, so the trees carry theirs with them.
     */
    shade: { type: 'vec2', default: { x: -1.2, y: 1.4 } },
    dark: { type: 'number', default: 0.62 },
    seed: { type: 'number', default: 3 },
  },

  init() {
    const gltf = new THREE.GLTFLoader();
    const draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) gltf.setDRACOLoader(draco);
    gltf.load(`assets/models/${this.data.model}.glb`, (loaded) => {
      // The entity may have been taken down while the model was on its way.
      if (this.el.parentNode) this.plant(loaded.scene);
    });
  },

  plant(tree) {
    const { patches, height, shade, dark, seed } = this.data;
    const random = seeded(seed);

    tree.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(tree).getSize(new THREE.Vector3());
    const tall = box.y || 1;
    const crown = Math.max(box.x, box.z) / tall;

    const stands = [], shades = [];
    const up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion();
    const lie = new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(-shade.y, shade.x));
    const reach = Math.hypot(shade.x, shade.y);
    for (const patch of patches) {
      const [x, z, rx, rz, count] = String(patch).trim().split(/\s+/).map(Number);
      for (let i = 0; i < count; i += 1) {
        const angle = random() * Math.PI * 2, out = Math.sqrt(random());
        const px = x + Math.cos(angle) * out * rx, pz = z + Math.sin(angle) * out * rz;
        const h = height * (0.7 + random() * 0.6);
        const k = h / tall;
        stands.push(new THREE.Matrix4().compose(new THREE.Vector3(px, 0, pz), turn.setFromAxisAngle(up, random() * Math.PI * 2).clone(), new THREE.Vector3(k, k, k)));
        // The shadow starts at the trunk and lies away from the sun, as long as the tree is tall and the sun is low.
        const long = h * reach * 0.95, wide = h * crown * 0.95;
        shades.push(new THREE.Matrix4().compose(
          new THREE.Vector3(px + shade.x * h * 0.5, 0, pz + shade.y * h * 0.5), lie, new THREE.Vector3(long, 1, wide),
        ));
      }
    }
    if (!stands.length) return;

    const grove = new THREE.Group();

    const patchShape = new THREE.PlaneGeometry(1, 1);
    patchShape.rotateX(-Math.PI / 2);
    // Multiplied into the grass that is already painted, and painted before anything that stands up.
    const patchLook = painted(new THREE.MeshBasicMaterial({
      map: shadeTexture(dark), toneMapped: false, fog: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
    }));
    const laid = new THREE.InstancedMesh(patchShape, patchLook, shades.length);
    shades.forEach((spot, i) => laid.setMatrixAt(i, spot));
    laid.instanceMatrix.needsUpdate = true;
    laid.renderOrder = LAYER.shade;
    laid.userData.castShadow = false;
    laid.userData.receiveShadow = false;
    laid.computeBoundingSphere();
    grove.add(laid);

    const placed = new THREE.Matrix4();
    tree.traverse((part) => {
      if (!part.isMesh) return;
      const copies = new THREE.InstancedMesh(part.geometry, part.material, stands.length);
      stands.forEach((spot, i) => copies.setMatrixAt(i, placed.multiplyMatrices(spot, part.matrixWorld)));
      copies.instanceMatrix.needsUpdate = true;
      copies.userData.castShadow = false;
      copies.computeBoundingSphere();
      grove.add(copies);
    });

    this.el.setObject3D('grove', grove);
  },

  remove() {
    const grove = this.el.getObject3D('grove');
    if (!grove) return;
    grove.traverse((part) => {
      if (!part.isMesh) return;
      part.geometry.dispose();
      for (const material of [].concat(part.material)) {
        material.map?.dispose();
        material.dispose();
      }
    });
    this.el.removeObject3D('grove');
  },
});
