/**
 * A field of one crop: a bed of dug soil, raised into ridges, with a plant
 * every pace along each ridge.
 *
 * A farm is told from a lawn by its rows. Straight ridges of brown soil
 * running away from the eye, each with the same plant again and again, are
 * what say "things are grown here", and lines that run away to a point are
 * also the strongest thing there is for showing depth, which a headset is for.
 *
 * Hundreds of plants placed one by one would each be a model and a drawing
 * instruction. Here a whole field is five at most: the soil (bed and ridges as one
 * mesh), the plants (crossed cards with a painted plant, as the grass field
 * draws its clumps), a soft dark patch under each plant so it stands on the
 * ridge and not over it, grass along the edge of the bed so that it lies in
 * the meadow and not on it, and, for cabbages, the round head in the middle.
 * The plants are painted here and not downloaded: no bytes, no licence.
 *
 * The rows run along the field's own z. Turn the field with `rotation`.
 *
 * Params:
 *   crop     cabbage | leafy | tomato | corn (default cabbage)
 *   rows     how many ridges (default 6)
 *   length   metres each ridge runs (default 14)
 *   gap      metres from one ridge to the next (default 1.3)
 *   plants   plants along one ridge (default 14)
 *   seed     picks the small differences (default 3)
 */
import { seeded } from './random.js';

const SIZE = 256;
const painted = new Map();

/** What differs from crop to crop: how tall, how wide for its height, and the picture. */
const CROPS = {
  cabbage: { tall: 0.46, wide: 1.7, paint: paintCabbage, head: true },
  leafy: { tall: 0.42, wide: 1.25, paint: paintLeafy },
  tomato: { tall: 1.05, wide: 0.85, paint: paintTomato },
  corn: { tall: 2.2, wide: 0.55, paint: paintCorn },
};

/** Broad leaves fanned out from the root, blue-green, paler at the tip. */
function paintCabbage(ctx, random) {
  const leaves = 11;
  // Outermost first, so the upright middle leaves lie over them.
  const order = Array.from({ length: leaves }, (_, i) => i).sort((a, b) => Math.abs(b - 5) - Math.abs(a - 5));
  for (const i of order) {
    const lean = THREE.MathUtils.degToRad(-80 + (160 * i) / (leaves - 1) + (random() - 0.5) * 8);
    const long = SIZE * (0.5 + random() * 0.12) * (1 - 0.18 * Math.abs(i - 5) / 5);
    ctx.save();
    ctx.translate(SIZE / 2, SIZE * 0.99);
    ctx.rotate(lean);
    const shade = ctx.createLinearGradient(0, 0, 0, -long);
    shade.addColorStop(0, 'rgb(30, 70, 40)');
    shade.addColorStop(0.6, 'rgb(58, 112, 58)');
    shade.addColorStop(1, 'rgb(104, 152, 82)');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.ellipse(0, -long * 0.56, long * 0.3, long * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(168, 204, 140, 0.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -long * 0.96);
    ctx.stroke();
    ctx.restore();
  }
}

/** Feathery tops, as carrots and coriander have: thin stems with a leaflet every little way. */
function paintLeafy(ctx, random) {
  for (let i = 0; i < 44; i += 1) {
    const x0 = SIZE * 0.5 + (random() - 0.5) * SIZE * 0.14;
    const lean = (random() - 0.5) * SIZE * 0.92;
    const top = SIZE * (0.05 + random() * 0.42);
    const g = 104 + Math.floor(random() * 56);
    const r = 44 + Math.floor(random() * 40);
    const b = 26 + Math.floor(random() * 24);
    const mid = { x: x0 + lean * 0.3, y: SIZE * 0.6 };
    ctx.strokeStyle = `rgb(${Math.floor(r * 0.7)}, ${Math.floor(g * 0.7)}, ${b})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, SIZE);
    ctx.quadraticCurveTo(mid.x, mid.y, x0 + lean, top);
    ctx.stroke();
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    for (let t = 0.3; t <= 1.001; t += 0.07) {
      const u = 1 - t;
      const px = u * u * x0 + 2 * u * t * mid.x + t * t * (x0 + lean);
      const py = u * u * SIZE + 2 * u * t * mid.y + t * t * top;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(px + side * 6, py - 2, 7.5, 3.2, side * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

/** A bush tied to a stick, dark leaves, with red tomatoes in it and one or two still green. */
function paintTomato(ctx, random) {
  ctx.fillStyle = 'rgb(126, 96, 60)';
  ctx.fillRect(SIZE / 2 - 3, SIZE * 0.04, 6, SIZE * 0.96);
  const inBush = () => {
    const angle = random() * Math.PI * 2;
    const far = Math.sqrt(random());
    return { x: SIZE / 2 + Math.cos(angle) * far * 104, y: SIZE * 0.52 + Math.sin(angle) * far * 116, far };
  };
  for (let i = 0; i < 210; i += 1) {
    const { x, y } = inBush();
    if (y > SIZE - 4) continue;
    const g = 84 + Math.floor(random() * 62);
    ctx.fillStyle = `rgb(${Math.floor(g * 0.42)}, ${g}, ${Math.floor(g * 0.3)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 15, 7, random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 10; i += 1) {
    const { x, y } = inBush();
    if (y > SIZE - 16 || y < 30) continue;
    const size = 10 + random() * 5;
    const ripe = i > 1;
    const skin = ctx.createRadialGradient(x - size * 0.3, y - size * 0.3, 1, x, y, size);
    skin.addColorStop(0, ripe ? 'rgb(255, 120, 90)' : 'rgb(200, 220, 120)');
    skin.addColorStop(0.5, ripe ? 'rgb(226, 44, 30)' : 'rgb(140, 176, 70)');
    skin.addColorStop(1, ripe ? 'rgb(150, 20, 14)' : 'rgb(90, 124, 44)');
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A tall stalk with long leaves arching off it either side, a tassel on top and a cob half way up. */
function paintCorn(ctx, random) {
  const cx = SIZE / 2;
  for (let i = 0; i < 10; i += 1) {
    const side = i % 2 ? 1 : -1;
    const y0 = SIZE * (0.9 - i * 0.075);
    const reach = SIZE * (0.3 + random() * 0.16);
    const rise = SIZE * (0.1 + random() * 0.08);
    const droop = SIZE * (0.02 + random() * 0.1);
    const g = 110 + Math.floor(random() * 60);
    ctx.fillStyle = `rgb(${Math.floor(g * 0.5)}, ${g}, ${Math.floor(g * 0.32)})`;
    ctx.beginPath();
    ctx.moveTo(cx, y0);
    ctx.quadraticCurveTo(cx + side * reach * 0.55, y0 - rise * 1.5, cx + side * reach, y0 - rise + droop);
    ctx.quadraticCurveTo(cx + side * reach * 0.5, y0 - rise * 0.75, cx, y0 + 12);
    ctx.closePath();
    ctx.fill();
  }
  const stalk = ctx.createLinearGradient(0, SIZE, 0, 0);
  stalk.addColorStop(0, 'rgb(96, 128, 52)');
  stalk.addColorStop(1, 'rgb(150, 184, 84)');
  ctx.fillStyle = stalk;
  ctx.fillRect(cx - 4, SIZE * 0.1, 8, SIZE * 0.9);
  ctx.strokeStyle = 'rgb(206, 186, 120)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx, SIZE * 0.12);
    ctx.lineTo(cx + (random() - 0.5) * SIZE * 0.2, SIZE * (0.01 + random() * 0.04));
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(cx + 12, SIZE * 0.52);
  ctx.rotate(0.3);
  ctx.fillStyle = 'rgb(134, 170, 70)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgb(236, 200, 70)';
  ctx.beginPath();
  ctx.ellipse(1, -8, 7, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A tuft of grass, for the edge of the bed: olive and straw, like the clumps in the meadow round it. */
function paintTuft(ctx, random) {
  for (let i = 0; i < 90; i += 1) {
    const x0 = SIZE * (0.08 + random() * 0.84);
    const lean = (random() - 0.5) * SIZE * 0.5;
    const top = SIZE * (0.04 + random() * 0.4);
    const w = 3 + random() * 4;
    const g = 100 + Math.floor(random() * 52);
    const r = g - 26 + Math.floor(random() * 28);
    const b = 30 + Math.floor(random() * 20);
    const shade = ctx.createLinearGradient(0, SIZE, 0, top);
    shade.addColorStop(0, `rgb(${Math.floor(r * 0.45)}, ${Math.floor(g * 0.45)}, ${Math.floor(b * 0.5)})`);
    shade.addColorStop(1, `rgb(${r}, ${g}, ${b})`);
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(x0 - w, SIZE);
    ctx.quadraticCurveTo(x0 + lean * 0.4, SIZE * 0.55, x0 + lean, top);
    ctx.quadraticCurveTo(x0 + lean * 0.4 + w * 0.6, SIZE * 0.55, x0 + w, SIZE);
    ctx.closePath();
    ctx.fill();
  }
}

/** The crop's picture on a clear card, painted once and shared by every field of it. */
function picture(crop) {
  if (painted.has(crop)) return painted.get(crop);
  // Painted at twice the size it is measured in, so the nearest plants keep a clean edge.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE * 2;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, SIZE * 2, SIZE * 2);
  ctx.scale(2, 2);
  (crop === 'tuft' ? paintTuft : CROPS[crop].paint)(ctx, seeded(17));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  painted.set(crop, texture);
  return texture;
}

let patch = null;

/** A soft dark round, for under a plant. */
function darkPatch() {
  if (patch) return patch;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0.45)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  patch = new THREE.CanvasTexture(canvas);
  return patch;
}

/** Three cards crossed at 60°, standing on the ground, one metre tall and wide. */
function crossedCards() {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < 3; i += 1) {
    const card = new THREE.PlaneGeometry(1, 1);
    card.translate(0, 0.5, 0);
    card.rotateY((i * Math.PI) / 3);
    const offset = positions.length / 3;
    positions.push(...card.getAttribute('position').array);
    normals.push(...card.getAttribute('normal').array);
    uvs.push(...card.getAttribute('uv').array);
    for (const index of card.getIndex().array) indices.push(index + offset);
    card.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  out.setIndex(indices);
  return out;
}

/** How high a ridge stands over the bed, and how wide it is at its foot. */
const RIDGE = { high: 0.17, wide: 0.86 };
/** The bed lies this far over the ground, so the two never fight in the depth test. */
const LIFT = 0.03;

/** The bed and its ridges as one mesh: a flat sheet of soil with a long low hump for each row. */
function soilGeometry(rows, length, gap, random) {
  const positions = [], uvs = [], indices = [];
  const TILE = 1.7; // metres one copy of the soil picture covers
  const put = (x, y, z) => { positions.push(x, y, z); uvs.push(x / TILE, z / TILE); return positions.length / 3 - 1; };

  const halfWide = ((rows - 1) * gap) / 2 + gap * 0.62;
  const halfLong = length / 2 + 0.7;
  const a = put(-halfWide, 0, -halfLong), b = put(halfWide, 0, -halfLong), c = put(halfWide, 0, halfLong), d = put(-halfWide, 0, halfLong);
  indices.push(a, d, c, a, c, b);

  // Across a ridge: foot, shoulder, top, shoulder, foot.
  const across = [-0.5, -0.27, 0, 0.27, 0.5].map((k) => k * RIDGE.wide);
  const up = [0, 0.78, 1, 0.78, 0].map((k) => k * RIDGE.high);
  const rings = Math.max(2, Math.round(length));
  for (let row = 0; row < rows; row += 1) {
    const x = (row - (rows - 1) / 2) * gap;
    const first = positions.length / 3;
    for (let ring = 0; ring <= rings; ring += 1) {
      const z = -length / 2 + (length * ring) / rings;
      // Tapering to nothing at both ends, and never quite even: soil is dug by hand.
      const end = ring === 0 || ring === rings ? 0.15 : 1;
      const uneven = end * (0.85 + random() * 0.3);
      for (let k = 0; k < across.length; k += 1) put(x + across[k], 0.004 + up[k] * uneven, z);
    }
    for (let ring = 0; ring < rings; ring += 1) {
      for (let k = 0; k < across.length - 1; k += 1) {
        const p = first + ring * across.length + k;
        const q = p + across.length;
        indices.push(p, q, p + 1, p + 1, q, q + 1);
      }
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  out.setAttribute('uv2', new THREE.Float32BufferAttribute(uvs, 2));
  out.setIndex(indices);
  out.computeVertexNormals();
  return out;
}

AFRAME.registerComponent('croprows', {
  schema: {
    crop: { type: 'string', default: 'cabbage' },
    rows: { type: 'number', default: 6 },
    length: { type: 'number', default: 14 },
    gap: { type: 'number', default: 1.3 },
    plants: { type: 'number', default: 14 },
    seed: { type: 'number', default: 3 },
  },

  init() {
    const { rows, length, gap, plants, seed } = this.data;
    const crop = CROPS[this.data.crop] ?? CROPS.cabbage;
    const random = seeded(seed);
    const field = new THREE.Group();

    // The soil: the photographed sand, dyed the brown of dug, watered earth. Sand has the
    // fine grain and the small ripples of tilled soil; the "earth" set is mossy ground, and green.
    const loader = new THREE.TextureLoader();
    const map = (name, srgb) => {
      const t = loader.load(`assets/textures/sand_${name}.jpg`);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 16;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const soil = new THREE.Mesh(
      soilGeometry(rows, length, gap, random),
      new THREE.MeshStandardMaterial({
        map: map('color', true),
        normalMap: map('normal'),
        roughnessMap: map('rough'),
        aoMap: map('ao'),
        color: new THREE.Color('#6e4526'),
        roughness: 1,
        metalness: 0,
      })
    );
    soil.position.y = LIFT;
    soil.receiveShadow = true;
    // The ridges are a hand high: their own shadow would be a few centimetres
    // of dark stripe, and a surface shading itself at that size flickers.
    soil.userData.castShadow = false;
    field.add(soil);

    // Where each plant stands: evenly along its ridge, a little off the mark, no two quite the same size.
    const spots = [];
    const at = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), upright = new THREE.Vector3(0, 1, 0);
    const foot = LIFT + RIDGE.high * 0.92;
    for (let row = 0; row < rows; row += 1) {
      const x = (row - (rows - 1) / 2) * gap;
      for (let i = 0; i < plants; i += 1) {
        const z = -length / 2 + (length * (i + 0.5)) / plants + (random() - 0.5) * 0.18;
        const tall = crop.tall * (0.8 + random() * 0.4);
        spots.push({ x: x + (random() - 0.5) * 0.08, z, tall, spin: random() * Math.PI * 2, light: 0.7 + random() * 0.2 });
      }
    }

    const cards = new THREE.InstancedMesh(
      crossedCards(),
      new THREE.MeshStandardMaterial({ map: picture(this.data.crop in CROPS ? this.data.crop : 'cabbage'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, metalness: 0 }),
      spots.length
    );
    const disc = new THREE.CircleGeometry(1, 14);
    disc.rotateX(-Math.PI / 2);
    const patches = new THREE.InstancedMesh(
      disc,
      new THREE.MeshBasicMaterial({ map: darkPatch(), transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }),
      spots.length
    );
    const heads = crop.head
      ? new THREE.InstancedMesh(
          new THREE.IcosahedronGeometry(0.5, 1),
          new THREE.MeshStandardMaterial({ color: '#5f8d3c', roughness: 0.9, metalness: 0 }),
          spots.length
        )
      : null;

    const tint = new THREE.Color();
    spots.forEach((spot, i) => {
      turn.setFromAxisAngle(upright, spot.spin);
      at.set(spot.x, foot, spot.z);
      size.set(spot.tall * crop.wide, spot.tall, spot.tall * crop.wide);
      cards.setMatrixAt(i, new THREE.Matrix4().compose(at, turn, size));
      cards.setColorAt(i, tint.setScalar(spot.light));

      const round = spot.tall * crop.wide * 0.42;
      at.set(spot.x, foot + 0.012, spot.z);
      size.set(round, 1, round);
      patches.setMatrixAt(i, new THREE.Matrix4().compose(at, turn, size));

      if (heads) {
        const ball = spot.tall * 0.78;
        at.set(spot.x, foot + ball * 0.4, spot.z);
        size.set(ball, ball * 0.84, ball);
        heads.setMatrixAt(i, new THREE.Matrix4().compose(at, turn, size));
        heads.setColorAt(i, tint.setScalar(spot.light));
      }
    });
    for (const batch of [patches, cards, heads]) {
      if (!batch) continue;
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
      batch.computeBoundingSphere();
      field.add(batch);
    }
    if (heads) heads.receiveShadow = true;
    patches.renderOrder = 1;
    // The plants throw the sun's shadow across the soil and the next row (set
    // `castShadow` on the prop). The leaves are flat cards, and a flat card
    // that also takes shadow shades itself in stripes, so they only throw.
    // The painted patch under each plant is already a shadow.
    cards.userData.receiveShadow = false;
    patches.userData.castShadow = false;
    patches.userData.receiveShadow = false;

    // Grass along the edge of the bed. A sheet of soil with a ruled edge lies ON a meadow like
    // a mat; with the meadow's grass standing up along the edge and leaning in, it lies IN it.
    const halfWide = ((rows - 1) * gap) / 2 + gap * 0.62;
    const halfLong = length / 2 + 0.7;
    const edge = [];
    const along = (x0, z0, x1, z1) => {
      const far = Math.hypot(x1 - x0, z1 - z0);
      for (let d = 0; d < far; d += 0.3 + random() * 0.25) {
        const t = d / far;
        edge.push({ x: x0 + (x1 - x0) * t + (random() - 0.5) * 0.3, z: z0 + (z1 - z0) * t + (random() - 0.5) * 0.3, tall: 0.16 + random() * 0.2, spin: random() * Math.PI });
      }
    };
    along(-halfWide, -halfLong, halfWide, -halfLong);
    along(halfWide, -halfLong, halfWide, halfLong);
    along(halfWide, halfLong, -halfWide, halfLong);
    along(-halfWide, halfLong, -halfWide, -halfLong);
    const tufts = new THREE.InstancedMesh(
      crossedCards(),
      new THREE.MeshStandardMaterial({ map: picture('tuft'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, metalness: 0 }),
      edge.length
    );
    tufts.userData.castShadow = false;
    edge.forEach((spot, i) => {
      turn.setFromAxisAngle(upright, spot.spin);
      at.set(spot.x, 0, spot.z);
      size.set(spot.tall * 2.2, spot.tall, spot.tall * 2.2);
      tufts.setMatrixAt(i, new THREE.Matrix4().compose(at, turn, size));
    });
    tufts.instanceMatrix.needsUpdate = true;
    tufts.computeBoundingSphere();
    field.add(tufts);

    this.el.setObject3D('mesh', field);
  },

  remove() {
    const field = this.el.getObject3D('mesh');
    if (!field) return;
    field.traverse((part) => {
      if (!part.isMesh) return;
      part.geometry.dispose();
      // The plant pictures and the dark patch are shared between fields, so they stay.
      for (const name of ['normalMap', 'roughnessMap', 'aoMap']) part.material[name]?.dispose();
      if (part.material.map && !part.isInstancedMesh) part.material.map.dispose();
      part.material.dispose();
    });
    this.el.removeObject3D('mesh');
  },
});
