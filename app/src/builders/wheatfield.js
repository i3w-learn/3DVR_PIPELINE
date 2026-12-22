/**
 * A field of ripe wheat, drawn as one batch.
 *
 * The states lesson says "the fields of Punjab grow lots of wheat"
 * (tools/build/states.js), and a field is thousands of stalks: no model of
 * one clump, stood a few times, looks like it. This draws the whole field at
 * once, the way `grassfield` draws a meadow: each clump is three crossed
 * cards with wheat painted on them (straw, and a bearded ear at the top of
 * each stalk), about twelve triangles, and all the clumps are one draw call.
 *
 * The clumps stand in rows running away from the child, a little out of
 * line, as a sown field does. The origin is the middle of the field, on the
 * ground.
 *
 * Params:
 *   width   metres across (default 14)
 *   depth   metres from the near edge to the far one (default 8)
 *   gap     metres between rows, and between clumps in a row (default 0.4)
 *   height  of the wheat, in metres (default 0.95); each clump varies a little
 *   seed    which field
 */
import { seeded } from './random.js';

let wheatTexture = null;

/** Stalks and ears on a transparent card, painted once and shared. */
function wheat() {
  if (wheatTexture) return wheatTexture;
  const SIZE = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const random = seeded(29);
  ctx.clearRect(0, 0, SIZE, SIZE);
  ctx.lineCap = 'round';
  for (let i = 0; i < 30; i += 1) {
    const foot = SIZE * (0.05 + random() * 0.9);
    const lean = (random() - 0.5) * SIZE * 0.2;
    const earFoot = SIZE * (0.3 + random() * 0.14);
    const earLong = SIZE * (0.19 + random() * 0.07);
    const tipX = foot + lean;
    const tone = 0.82 + random() * 0.18;
    const straw = `rgb(${Math.floor(214 * tone)}, ${Math.floor(170 * tone)}, ${Math.floor(74 * tone)})`;
    const dark = `rgb(${Math.floor(172 * tone)}, ${Math.floor(130 * tone)}, ${Math.floor(52 * tone)})`;
    const gold = `rgb(${Math.floor(238 * tone)}, ${Math.floor(186 * tone)}, ${Math.floor(62 * tone)})`;

    // The stalk: darker at the root, where the others shade it.
    const shade = ctx.createLinearGradient(0, SIZE, 0, earFoot);
    shade.addColorStop(0, dark);
    shade.addColorStop(0.55, straw);
    shade.addColorStop(1, straw);
    ctx.strokeStyle = shade;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(foot, SIZE);
    ctx.quadraticCurveTo(foot + lean * 0.3, SIZE * 0.6, tipX, earFoot);
    ctx.stroke();

    // A long leaf or two, low down.
    ctx.lineWidth = 2;
    for (let leaf = 0; leaf < 2; leaf += 1) {
      const from = SIZE * (0.6 + random() * 0.25);
      const out = (random() - 0.5) * SIZE * 0.22;
      ctx.beginPath();
      ctx.moveTo(foot + lean * 0.25, from);
      ctx.quadraticCurveTo(foot + out * 0.6, from - SIZE * 0.1, foot + out, from - SIZE * 0.05);
      ctx.stroke();
    }

    // The ear: two rows of grains up the top of the stalk, and the beard.
    const slope = lean * 0.4 / SIZE;
    ctx.fillStyle = gold;
    for (let grain = 0; grain < 9; grain += 1) {
      const up = grain / 9;
      const y = earFoot - earLong * up;
      const x = tipX + slope * earLong * up;
      const fat = 4.6 * (1 - up * 0.45);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(x + side * fat * 0.62, y, fat * 0.6, earLong / 13, side * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = gold;
    ctx.lineWidth = 0.9;
    for (let awn = 0; awn < 9; awn += 1) {
      const up = awn / 9;
      const y = earFoot - earLong * up;
      const x = tipX + slope * earLong * up;
      const side = awn % 2 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + side * (5 + random() * 7), y - earLong * (0.32 + random() * 0.22));
      ctx.stroke();
    }
  }
  wheatTexture = new THREE.CanvasTexture(canvas);
  wheatTexture.colorSpace = THREE.SRGBColorSpace;
  return wheatTexture;
}

/** Three cards crossed at 60°, standing on the ground, 1 m tall and wide. */
function clump() {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < 3; i += 1) {
    const card = new THREE.PlaneGeometry(1, 1);
    card.translate(0, 0.5, 0);
    card.rotateY((i * Math.PI) / 3);
    const offset = positions.length / 3;
    positions.push(...card.getAttribute('position').array);
    // Every card is lit as if it faced the sky: wheat seen edge on is as bright as wheat seen flat.
    for (let v = 0; v < card.getAttribute('position').count; v += 1) normals.push(0, 1, 0);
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

AFRAME.registerComponent('wheatfield', {
  schema: {
    width: { type: 'number', default: 14 },
    depth: { type: 'number', default: 8 },
    gap: { type: 'number', default: 0.4 },
    height: { type: 'number', default: 0.95 },
    seed: { type: 'number', default: 3 },
  },

  init() {
    const { width, depth, gap, height, seed } = this.data;
    const random = seeded(seed);
    const across = Math.max(1, Math.round(width / gap));
    const along = Math.max(1, Math.round(depth / gap));

    const geometry = clump();
    const material = new THREE.MeshStandardMaterial({
      map: wheat(),
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 1,
      metalness: 0,
    });
    const field = new THREE.InstancedMesh(geometry, material, across * along);
    const at = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const spot = new THREE.Matrix4();
    const tint = new THREE.Color();
    let n = 0;
    for (let row = 0; row < across; row += 1) {
      for (let step = 0; step < along; step += 1) {
        const tall = height * (0.86 + random() * 0.28);
        at.set(
          -width / 2 + (row + 0.5) * (width / across) + (random() - 0.5) * gap * 0.3,
          0,
          -depth / 2 + (step + 0.5) * (depth / along) + (random() - 0.5) * gap * 0.5,
        );
        turn.setFromAxisAngle(up, random() * Math.PI);
        size.set(tall * 0.75, tall, tall * 0.75);
        field.setMatrixAt(n, spot.compose(at, turn, size));
        // Ripe wheat is not one colour: some of it is paler, some a deeper gold.
        field.setColorAt(n, tint.setHSL(0.115 + random() * 0.025, 0.5 + random() * 0.3, 0.78 + random() * 0.2));
        n += 1;
      }
    }
    field.instanceMatrix.needsUpdate = true;
    if (field.instanceColor) field.instanceColor.needsUpdate = true;
    field.computeBoundingSphere();
    field.castShadow = false;
    field.receiveShadow = true;
    this.el.setObject3D('mesh', field);
  },

  remove() {
    const field = this.el.getObject3D('mesh');
    if (!field) return;
    field.geometry.dispose();
    field.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
