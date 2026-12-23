/**
 * A bank of earth cut open, and one plant to grow in it.
 *
 * "A carrot grows under the ground" is a sentence about something nobody can
 * see: the carrot is under the ground. A picture book answers it by cutting
 * the ground open, and so does this. `soilcut` is a low grass bank whose near
 * side has been sliced off straight, so the child looks at the earth inside
 * it: dark under the grass, browner below, with small stones and the grass's
 * fine roots. The top edge of that cut is the ground line. A real carrot is
 * then set into the cut below the line, and its leaves (`cropplant`) stand on
 * the grass above it.
 *
 * Both are drawn here and download nothing.
 *
 *   soilcut     the bank. It stands with the middle of its cut face on its
 *               own origin, the cut facing +z (the child), the bank behind.
 *     wide      metres of flat top, left to right (default 4.4)
 *     high      metres from the lane up to the ground line (default 1)
 *     deep      metres of flat top, front to back (default 1.5)
 *     slope     metres the grass takes to run down to the lane at the sides and the back (default 1)
 *     seed      picks the small differences (default 5)
 *     crumbs    false leaves out the clods scattered over the lane in front of the heap: on a
 *               plain page, with no grass to lie on, they are litter (default true)
 *
 *   cropplant   one painted plant on crossed cards, its foot on its origin.
 *     crop      carrottop | radishtop | beettop | tomatoplant | cornplant | brinjalplant
 *     tall      metres (default 1)
 *     wide      metres; 0 takes the crop's own shape (default 0)
 *
 * The plants are leaves only: the tomato plant has no tomatoes on it and the
 * maize no cob. The lesson hangs the real, photographed vegetable on the
 * plant, because that is the thing being named.
 */
import { seeded } from './random.js';

const loader = new THREE.TextureLoader();

/* ------------------------------------------------------------- the bank -- */

/** Metres one copy of the grass picture covers: the same as on the farm's ground. */
const GRASS_TILE = 3.7;
/** The grass lies this far over the lane where the two meet, so they never fight in the depth test. */
const LIFT = 0.012;

/** The earth inside the bank, painted in metres: `wide` across, `high` down from the grass (y = 0) to the lane. */
function paintEarth(ctx, wide, high, random) {
  const earth = ctx.createLinearGradient(0, 0, 0, high);
  earth.addColorStop(0, '#33210f');
  earth.addColorStop(0.14, '#553519');
  earth.addColorStop(0.5, '#774a25');
  earth.addColorStop(1, '#8a5a30');
  ctx.fillStyle = earth;
  ctx.fillRect(0, 0, wide, high);

  // Clods: soft darker and lighter lumps, so the cut is earth and not a painted wall.
  for (let i = 0; i < 1100; i += 1) {
    const dark = random() < 0.55;
    ctx.fillStyle = `rgba(${dark ? '34, 20, 8' : '176, 124, 72'}, ${0.07 + random() * 0.13})`;
    ctx.beginPath();
    ctx.ellipse(random() * wide, random() * high, 0.015 + random() * 0.05, 0.01 + random() * 0.03, random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grains.
  for (let i = 0; i < 12000; i += 1) {
    const dark = random() < 0.5;
    ctx.fillStyle = `rgba(${dark ? '28, 16, 6' : '204, 158, 104'}, ${0.2 + random() * 0.3})`;
    const r = 0.0015 + random() * 0.0045;
    ctx.beginPath();
    ctx.arc(random() * wide, random() * high, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Small stones, none in the dark earth just under the grass.
  for (let i = 0; i < 54; i += 1) {
    const x = random() * wide, y = high * (0.2 + random() * 0.78);
    const r = 0.012 + random() * 0.028;
    const stone = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    const grey = 150 + Math.floor(random() * 50);
    stone.addColorStop(0, `rgb(${grey + 30}, ${grey + 22}, ${grey + 6})`);
    stone.addColorStop(1, `rgb(${grey - 60}, ${grey - 70}, ${grey - 84})`);
    ctx.fillStyle = stone;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.6 + random() * 0.3), random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // The grass's own roots, hanging a little way into the dark earth.
  ctx.lineCap = 'round';
  for (let i = 0; i < 420; i += 1) {
    const x = random() * wide;
    const long = 0.04 + random() * 0.17;
    ctx.strokeStyle = `rgba(214, 190, 142, ${0.35 + random() * 0.4})`;
    ctx.lineWidth = 0.0025 + random() * 0.003;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + (random() - 0.5) * 0.08, long * 0.5, x + (random() - 0.5) * 0.1, long);
    ctx.stroke();
  }
  // The turf: a dark green mat at the very top, ragged underneath.
  for (let x = 0; x < wide; x += 0.012) {
    ctx.fillStyle = `rgb(${34 + Math.floor(random() * 24)}, ${66 + Math.floor(random() * 34)}, ${20 + Math.floor(random() * 12)})`;
    ctx.fillRect(x, 0, 0.014, 0.022 + random() * 0.03);
  }
}

/** Clods of earth rolled out from the foot of the cut, painted in metres: many against the heap (y = 0) and few further towards the child. */
function paintCrumbs(ctx, wide, reach, random) {
  for (let i = 0; i < 620; i += 1) {
    const out = random() ** 1.8 * reach;
    const r = (0.014 + random() * 0.045) * (1 - (out / reach) * 0.5);
    const brown = 62 + Math.floor(random() * 46);
    ctx.fillStyle = `rgb(${brown + 34}, ${Math.floor(brown * 0.84)}, ${Math.floor(brown * 0.46)})`;
    ctx.beginPath();
    ctx.ellipse(random() * wide, out, r, r * (0.55 + random() * 0.4), random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A picture painted in metres on a canvas of `px` pixels across. */
function paintedInMetres(wide, tall, px, paint, seed) {
  const canvas = document.createElement('canvas');
  canvas.width = px;
  canvas.height = Math.max(64, Math.round((px * tall) / wide / 64) * 64);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(canvas.width / wide, canvas.height / tall);
  paint(ctx, wide, tall, seeded(seed));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function geometryOf(positions, uvs, indices) {
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  out.setIndex(indices);
  out.computeVertexNormals();
  return out;
}

AFRAME.registerComponent('soilcut', {
  schema: {
    wide: { type: 'number', default: 4.4 },
    high: { type: 'number', default: 1 },
    deep: { type: 'number', default: 1.5 },
    slope: { type: 'number', default: 1 },
    seed: { type: 'number', default: 5 },
    crumbs: { type: 'boolean', default: true },
  },

  init() {
    const { wide, high, deep, slope, seed } = this.data;
    const random = seeded(seed);
    const bank = new THREE.Group();
    const half = wide / 2 + slope;
    const back = deep + slope;

    // How high the grass stands at a spot: `high` over the flat top, running
    // smoothly down to the lane over `slope` metres at the sides and the back.
    // The front (z = 0) is the cut, and does not run down at all.
    const fall = (d) => {
      const t = Math.min(1, Math.max(0, d / slope));
      return 1 - t * t * (3 - 2 * t);
    };
    const height = (x, z) => {
      const body = fall(Math.abs(x) - wide / 2) * fall(-z - deep);
      // Never quite level: a bank is earth, not a box.
      const lump = 0.03 * Math.sin(x * 2.7 + seed) * Math.cos(z * 2.1 + seed * 0.7) + 0.018 * Math.sin(x * 7.3 + 1);
      return LIFT + body * (high - LIFT + lump);
    };

    // The grass: the top and the slopes, as one sheet.
    const NX = 44, NZ = 14;
    {
      const positions = [], uvs = [], indices = [];
      for (let j = 0; j <= NZ; j += 1) {
        const z = -back + (back * j) / NZ;
        for (let i = 0; i <= NX; i += 1) {
          const x = -half + (2 * half * i) / NX;
          positions.push(x, height(x, z), z);
          uvs.push(x / GRASS_TILE, z / GRASS_TILE);
        }
      }
      for (let j = 0; j < NZ; j += 1) {
        for (let i = 0; i < NX; i += 1) {
          const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
      const map = (name, srgb) => {
        const t = loader.load(`assets/textures/grass_${name}.jpg`);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 16;
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      const grass = new THREE.Mesh(
        geometryOf(positions, uvs, indices),
        new THREE.MeshStandardMaterial({ map: map('color', true), normalMap: map('normal'), roughness: 1, metalness: 0 })
      );
      grass.receiveShadow = true;
      bank.add(grass);
    }

    // The cut: the earth inside the bank, from the lane up to the grass. The
    // picture is hung from the grass downwards, so the dark earth and the
    // turf follow the ground line where the bank runs down at either end.
    {
      const positions = [], uvs = [], indices = [];
      for (let i = 0; i <= NX; i += 1) {
        const x = -half + (2 * half * i) / NX;
        const top = height(x, 0);
        const u = (x + half) / (2 * half);
        positions.push(x, 0, 0, x, top, 0);
        uvs.push(u, 1 - top / high, u, 1);
      }
      for (let i = 0; i < NX; i += 1) {
        const a = i * 2, c = a + 1, b = a + 2, d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
      const earth = new THREE.Mesh(
        geometryOf(positions, uvs, indices),
        new THREE.MeshStandardMaterial({ map: paintedInMetres(2 * half, high, 2048, paintEarth, seed + 1), roughness: 1, metalness: 0 })
      );
      earth.receiveShadow = true;
      bank.add(earth);

      // Loose earth heaped along the foot of the cut, as it lies where a
      // spade has been: the cut then meets the lane in a slope, not in a
      // ruled line. The same earth, and one more sheet of the same picture.
      const heap = { positions: [], uvs: [], indices: [] };
      for (let i = 0; i <= NX; i += 1) {
        const x = -half + (2 * half * i) / NX;
        // No heap where the bank itself has run down to nothing.
        const body = Math.min(1, (height(x, 0) / high) * 2.5);
        const tall = body * (0.11 + 0.07 * Math.sin(x * 5.1 + seed) ** 2 + random() * 0.05);
        const out = body * (0.34 + 0.16 * Math.sin(x * 3.3 + seed * 2) ** 2 + random() * 0.1);
        const u = (x + half) / (2 * half);
        heap.positions.push(x, LIFT + tall, 0.004, x, LIFT, out);
        heap.uvs.push(u, 0.52, u, 0.18);
      }
      for (let i = 0; i < NX; i += 1) {
        const a = i * 2, c = a + 1, b = a + 2, d = a + 3;
        heap.indices.push(a, c, b, b, c, d);
      }
      const loose = new THREE.Mesh(geometryOf(heap.positions, heap.uvs, heap.indices), earth.material);
      loose.receiveShadow = true;
      loose.userData.castShadow = false;
      bank.add(loose);
    }

    // Clods rolled out past the heap.
    if (this.data.crumbs) {
      const REACH = 1;
      const crumbs = new THREE.Mesh(
        new THREE.PlaneGeometry(2 * half, REACH),
        new THREE.MeshStandardMaterial({ map: paintedInMetres(2 * half, REACH, 2048, paintCrumbs, seed + 2), alphaTest: 0.5, roughness: 1, metalness: 0 })
      );
      // The picture's top edge lies along the heap.
      crumbs.rotation.x = -Math.PI / 2;
      crumbs.position.set(0, LIFT + 0.004, 0.22 + REACH / 2);
      crumbs.receiveShadow = true;
      crumbs.userData.castShadow = false;
      bank.add(crumbs);
    }

    // Grass standing along the ground line and hanging a little over the cut:
    // it is what says "this edge is the ground" before any word does.
    {
      const spots = [];
      for (let x = -half + 0.2; x < half - 0.2; x += 0.13 + random() * 0.1) {
        spots.push({ x, tall: 0.1 + random() * 0.12, spin: random() * Math.PI, back: 0.03 + random() * 0.1 });
      }
      const tufts = new THREE.InstancedMesh(
        crossedCards(3, false),
        new THREE.MeshStandardMaterial({ map: picture('tuft'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, metalness: 0 }),
        spots.length
      );
      const at = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), upright = new THREE.Vector3(0, 1, 0);
      spots.forEach((spot, i) => {
        turn.setFromAxisAngle(upright, spot.spin);
        at.set(spot.x, height(spot.x, -spot.back) - 0.015, -spot.back);
        size.set(spot.tall * 2.4, spot.tall, spot.tall * 2.4);
        tufts.setMatrixAt(i, new THREE.Matrix4().compose(at, turn, size));
      });
      tufts.instanceMatrix.needsUpdate = true;
      tufts.computeBoundingSphere();
      tufts.userData.castShadow = false;
      tufts.userData.receiveShadow = false;
      bank.add(tufts);
    }

    this.el.setObject3D('mesh', bank);
  },

  remove() {
    const bank = this.el.getObject3D('mesh');
    if (!bank) return;
    bank.traverse((part) => {
      if (!part.isMesh) return;
      part.geometry.dispose();
      part.material.normalMap?.dispose();
      // The tuft's picture is shared with other banks, so it stays.
      if (!part.isInstancedMesh) part.material.map?.dispose();
      part.material.dispose();
    });
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------ the plants -- */

const SIZE = 256;
const painted = new Map();

/** A leaf as one closed shape from the foot `long` up to the tip, `broad` at its widest; drawn pointing up from 0 0. */
function leafShape(ctx, long, broad, belly = 0.45) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-broad, -long * belly * 0.6, -broad, -long * (belly + 0.3), 0, -long);
  ctx.bezierCurveTo(broad, -long * (belly + 0.3), broad, -long * belly * 0.6, 0, 0);
  ctx.closePath();
}

/** Feathery leaves fanned out from one crown: thin stems with a leaflet every little way. */
function paintCarrotTop(ctx, random) {
  for (let i = 0; i < 30; i += 1) {
    const x0 = SIZE / 2 + (random() - 0.5) * 12;
    const lean = (random() - 0.5) * SIZE * 0.9;
    const top = SIZE * (0.04 + random() * 0.34);
    const g = 110 + Math.floor(random() * 58);
    const r = 40 + Math.floor(random() * 40);
    const b = 24 + Math.floor(random() * 24);
    const mid = { x: x0 + lean * 0.25, y: SIZE * 0.6 };
    ctx.strokeStyle = `rgb(${Math.floor(r * 0.8)}, ${Math.floor(g * 0.78)}, ${b})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x0, SIZE);
    ctx.quadraticCurveTo(mid.x, mid.y, x0 + lean, top);
    ctx.stroke();
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    for (let t = 0.28; t <= 1.001; t += 0.06) {
      const u = 1 - t;
      const px = u * u * x0 + 2 * u * t * mid.x + t * t * (x0 + lean);
      const py = u * u * SIZE + 2 * u * t * mid.y + t * t * top;
      const reach = 9 * (1 - Math.abs(t - 0.6));
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(px + side * reach * 0.8, py - 2, reach, 3.6, side * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

/** Long rough leaves with a pale rib and lobes down the stalk, as a radish has. */
function paintRadishTop(ctx, random) {
  const leaves = 9;
  const order = Array.from({ length: leaves }, (_, i) => i).sort((a, b) => Math.abs(b - 4) - Math.abs(a - 4));
  for (const i of order) {
    const lean = THREE.MathUtils.degToRad(-58 + (116 * i) / (leaves - 1) + (random() - 0.5) * 10);
    const long = SIZE * (0.8 + random() * 0.16) * (1 - 0.16 * Math.abs(i - 4) / 4);
    const g = 120 + Math.floor(random() * 40);
    ctx.save();
    ctx.translate(SIZE / 2 + (i - 4) * 1.5, SIZE);
    ctx.rotate(lean);
    const shade = ctx.createLinearGradient(0, 0, 0, -long);
    shade.addColorStop(0, `rgb(34, ${g - 44}, 30)`);
    shade.addColorStop(1, `rgb(86, ${g + 26}, 52)`);
    ctx.fillStyle = shade;
    // Lobes down the stalk, small near the root and growing towards the blade.
    for (let k = 0; k < 4; k += 1) {
      const up = long * (0.2 + k * 0.1);
      const lobe = long * (0.045 + k * 0.014);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * lobe, -up, lobe, lobe * 0.62, side * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // The blade.
    ctx.save();
    ctx.translate(0, -long * 0.52);
    leafShape(ctx, long * 0.48, long * 0.2, 0.5);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(206, 232, 170, 0.9)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -long * 0.93);
    ctx.stroke();
    ctx.restore();
  }
}

/** Dark oval leaves on long red stalks, red in the rib too, as a beetroot has. */
function paintBeetTop(ctx, random) {
  const leaves = 9;
  const order = Array.from({ length: leaves }, (_, i) => i).sort((a, b) => Math.abs(b - 4) - Math.abs(a - 4));
  for (const i of order) {
    const lean = THREE.MathUtils.degToRad(-52 + (104 * i) / (leaves - 1) + (random() - 0.5) * 10);
    const long = SIZE * (0.78 + random() * 0.18) * (1 - 0.14 * Math.abs(i - 4) / 4);
    const g = 96 + Math.floor(random() * 36);
    ctx.save();
    ctx.translate(SIZE / 2 + (i - 4) * 1.5, SIZE);
    ctx.rotate(lean);
    ctx.strokeStyle = 'rgb(168, 22, 62)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -long * 0.5);
    ctx.stroke();
    ctx.translate(0, -long * 0.42);
    const shade = ctx.createLinearGradient(0, 0, 0, -long * 0.58);
    shade.addColorStop(0, `rgb(22, ${g - 30}, 34)`);
    shade.addColorStop(1, `rgb(58, ${g + 34}, 50)`);
    ctx.fillStyle = shade;
    leafShape(ctx, long * 0.58, long * 0.25, 0.42);
    ctx.fill();
    ctx.strokeStyle = 'rgba(196, 40, 84, 0.95)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -long * 0.52);
    ctx.stroke();
    ctx.lineWidth = 1.3;
    for (let k = 1; k <= 4; k += 1) {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -long * 0.1 * k);
        ctx.lineTo(side * long * 0.14, -long * (0.1 * k + 0.09));
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

/** A bush tied to a stick: dark cut leaves and a few yellow flowers, and no tomatoes (the lesson hangs real ones on it). */
function paintTomatoPlant(ctx, random) {
  ctx.fillStyle = 'rgb(138, 104, 62)';
  ctx.fillRect(SIZE / 2 - 3, SIZE * 0.03, 6, SIZE * 0.97);
  ctx.strokeStyle = 'rgb(70, 116, 44)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k += 1) {
      const y0 = SIZE * (0.92 - k * 0.2);
      ctx.beginPath();
      ctx.moveTo(SIZE / 2 + side * 3, y0);
      ctx.quadraticCurveTo(SIZE / 2 + side * SIZE * 0.2, y0 - SIZE * 0.1, SIZE / 2 + side * SIZE * (0.3 + random() * 0.08), y0 - SIZE * (0.2 + random() * 0.08));
      ctx.stroke();
    }
  }
  const inBush = () => {
    const angle = random() * Math.PI * 2;
    const far = Math.sqrt(random());
    return { x: SIZE / 2 + Math.cos(angle) * far * 108, y: SIZE * 0.5 + Math.sin(angle) * far * 118 };
  };
  for (let i = 0; i < 250; i += 1) {
    const { x, y } = inBush();
    if (y > SIZE - 14) continue;
    const g = 88 + Math.floor(random() * 66);
    ctx.fillStyle = `rgb(${Math.floor(g * 0.42)}, ${g}, ${Math.floor(g * 0.3)})`;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(random() * Math.PI * 2);
    leafShape(ctx, 26, 8, 0.4);
    ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 7; i += 1) {
    const { x, y } = inBush();
    if (y > SIZE - 30) continue;
    ctx.fillStyle = 'rgb(246, 214, 60)';
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 4.5, y + Math.sin(a) * 4.5, 4, 2.2, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** A stalk with long leaves arching off it either side and a tassel on top, and no cob (the lesson hangs a real one on it). */
function paintCornPlant(ctx, random) {
  const cx = SIZE / 2;
  for (let i = 0; i < 11; i += 1) {
    const side = i % 2 ? 1 : -1;
    const y0 = SIZE * (0.93 - i * 0.07);
    const reach = SIZE * (0.3 + random() * 0.17);
    const rise = SIZE * (0.1 + random() * 0.08);
    const droop = SIZE * (0.02 + random() * 0.1);
    const g = 116 + Math.floor(random() * 58);
    ctx.fillStyle = `rgb(${Math.floor(g * 0.5)}, ${g}, ${Math.floor(g * 0.32)})`;
    ctx.beginPath();
    ctx.moveTo(cx, y0);
    ctx.quadraticCurveTo(cx + side * reach * 0.55, y0 - rise * 1.5, cx + side * reach, y0 - rise + droop);
    ctx.quadraticCurveTo(cx + side * reach * 0.5, y0 - rise * 0.72, cx, y0 + 15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(206, 232, 150, 0.6)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, y0 + 6);
    ctx.quadraticCurveTo(cx + side * reach * 0.52, y0 - rise * 1.1, cx + side * reach * 0.96, y0 - rise + droop);
    ctx.stroke();
  }
  const stalk = ctx.createLinearGradient(0, SIZE, 0, 0);
  stalk.addColorStop(0, 'rgb(98, 132, 52)');
  stalk.addColorStop(1, 'rgb(154, 188, 86)');
  ctx.fillStyle = stalk;
  ctx.fillRect(cx - 5, SIZE * 0.12, 10, SIZE * 0.88);
  ctx.strokeStyle = 'rgb(214, 190, 118)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 11; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx, SIZE * 0.14);
    ctx.lineTo(cx + (random() - 0.5) * SIZE * 0.24, SIZE * (0.01 + random() * 0.05));
    ctx.stroke();
  }
}

/** A sturdy bush with big soft leaves and a few purple flowers, as a brinjal plant is, and no brinjals (the lesson hangs real ones on it). */
function paintBrinjalPlant(ctx, random) {
  const cx = SIZE / 2;
  ctx.strokeStyle = 'rgb(86, 70, 80)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(cx, SIZE);
  ctx.lineTo(cx, SIZE * 0.3);
  ctx.stroke();
  const ends = [];
  for (let k = 0; k < 8; k += 1) {
    const side = k % 2 ? 1 : -1;
    const y0 = SIZE * (0.9 - k * 0.075);
    const end = { x: cx + side * SIZE * (0.2 + random() * 0.2), y: y0 - SIZE * (0.1 + random() * 0.16) };
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx, y0);
    ctx.quadraticCurveTo(cx + side * SIZE * 0.12, y0 - SIZE * 0.02, end.x, end.y);
    ctx.stroke();
    ends.push(end, { x: (cx + end.x) / 2, y: (y0 + end.y) / 2 - 8 });
  }
  ends.push({ x: cx, y: SIZE * 0.24 }, { x: cx - 26, y: SIZE * 0.3 }, { x: cx + 26, y: SIZE * 0.3 });
  for (const end of ends) {
    for (let n = 0; n < 3; n += 1) {
      const g = 88 + Math.floor(random() * 44);
      const long = 46 + random() * 24;
      ctx.save();
      ctx.translate(end.x + (random() - 0.5) * 30, end.y + (random() - 0.5) * 26 + 14);
      ctx.rotate((random() - 0.5) * 2.6);
      const shade = ctx.createLinearGradient(0, 0, 0, -long);
      shade.addColorStop(0, `rgb(${Math.floor(g * 0.4)}, ${g - 30}, ${Math.floor(g * 0.42)})`);
      shade.addColorStop(1, `rgb(${Math.floor(g * 0.62)}, ${g + 22}, ${Math.floor(g * 0.56)})`);
      ctx.fillStyle = shade;
      leafShape(ctx, long, long * 0.42, 0.4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(196, 214, 176, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -long * 0.9);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.strokeStyle = 'rgb(86, 70, 80)';
  for (let i = 0; i < 5; i += 1) {
    const end = ends[Math.floor(random() * ends.length)];
    const x = end.x + (random() - 0.5) * 30, y = end.y + (random() - 0.5) * 24;
    ctx.fillStyle = 'rgb(168, 112, 214)';
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 6, 3.4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgb(250, 208, 50)';
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A tuft of grass, for the ground line: olive and straw, like the clumps in the meadow. */
function paintTuft(ctx, random) {
  for (let i = 0; i < 80; i += 1) {
    const x0 = SIZE * (0.08 + random() * 0.84);
    const lean = (random() - 0.5) * SIZE * 0.5;
    const top = SIZE * (0.04 + random() * 0.4);
    const w = 3 + random() * 4;
    const g = 104 + Math.floor(random() * 52);
    const r = g - 30 + Math.floor(random() * 28);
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

/** What differs from plant to plant: how wide it is for its height, and its picture. */
const PLANTS = {
  carrottop: { wide: 1.15, paint: paintCarrotTop },
  radishtop: { wide: 1.1, paint: paintRadishTop },
  beettop: { wide: 1.05, paint: paintBeetTop },
  tomatoplant: { wide: 0.9, paint: paintTomatoPlant },
  cornplant: { wide: 0.7, paint: paintCornPlant },
  brinjalplant: { wide: 0.95, paint: paintBrinjalPlant },
};

/** A plant's picture on a clear card, painted once and shared by every plant of its kind. */
function picture(crop) {
  if (painted.has(crop)) return painted.get(crop);
  // Painted at four times the size it is measured in: one plant is looked at from four metres, not a field of them from twenty.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE * 4;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, SIZE * 4, SIZE * 4);
  ctx.scale(4, 4);
  (crop === 'tuft' ? paintTuft : PLANTS[crop].paint)(ctx, seeded(23));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  painted.set(crop, texture);
  return texture;
}

/**
 * `count` cards crossed evenly about the upright, standing on the ground, one
 * metre tall and wide.
 *
 * With `skyward`, every card is lit as if it faced the sky. A plant's leaves
 * face every way, and the sun finds as many of them on one side as the other;
 * cards lit by the way they happen to face come out one bright and one dark,
 * and the plant is seen to be two boards.
 */
function crossedCards(count, skyward) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < count; i += 1) {
    const card = new THREE.PlaneGeometry(1, 1);
    card.translate(0, 0.5, 0);
    card.rotateY((i * Math.PI) / count);
    const offset = positions.length / 3;
    positions.push(...card.getAttribute('position').array);
    if (skyward) for (let v = 0; v < 4; v += 1) normals.push(0, 1, 0);
    else normals.push(...card.getAttribute('normal').array);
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

AFRAME.registerComponent('cropplant', {
  schema: {
    crop: { type: 'string', default: 'carrottop' },
    tall: { type: 'number', default: 1 },
    wide: { type: 'number', default: 0 },
  },

  init() {
    const crop = this.data.crop in PLANTS ? this.data.crop : 'carrottop';
    const wide = this.data.wide || this.data.tall * PLANTS[crop].wide;
    // Two cards: one facing the child, and one edge on to them. The lesson
    // hangs the real vegetable in front of the plant, and a third card would
    // come forward across it. The card that is edge on to the child is side
    // on to the sun, and throws the plant's shadow.
    const plant = new THREE.Mesh(
      crossedCards(2, true),
      new THREE.MeshStandardMaterial({ map: picture(crop), alphaTest: 0.5, side: THREE.FrontSide, shadowSide: THREE.DoubleSide, roughness: 1, metalness: 0 })
    );
    // Seen from both sides, and lit the same from both: a second copy of the cards, facing the other way.
    const backs = plant.geometry.clone();
    const index = backs.getIndex().array;
    for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
    const behind = new THREE.Mesh(backs, plant.material);
    behind.userData.castShadow = false;
    behind.userData.receiveShadow = false;
    plant.add(behind);
    plant.scale.set(wide, this.data.tall, wide);
    // Flat cards that take shadow shade themselves in stripes, so they only throw it.
    plant.userData.receiveShadow = false;
    this.el.setObject3D('mesh', plant);
  },

  /** No ring: a hoop round a plant's foot would lie on the grass of the bank, edge on to the child. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: 0.001, thickness: 0.01, opacity: 0 };
  },

  remove() {
    const plant = this.el.getObject3D('mesh');
    if (!plant) return;
    plant.traverse((part) => part.isMesh && part.geometry.dispose());
    // The picture is shared between plants, so it stays.
    plant.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
