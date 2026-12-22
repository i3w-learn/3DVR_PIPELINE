/**
 * The little red hen's wheat, from grain to bread.
 *
 * The story (tools/build/storyhen.js) is a chain of jobs a child must SEE
 * done: the grains go into the ground, the water comes, the wheat comes up
 * and grows tall and golden, it is cut, it is ground into flour at the
 * chakki, and the flour becomes bread on the chulha. Each of those is drawn
 * here, and each runs on the lesson's clock (lesson-seconds.js), so every
 * headset sees the same shoot come up at the same moment, and Pause holds it.
 * Nothing here remembers anything from frame to frame.
 *
 * - `henplot`     the hen's little field: dug earth in rows, the grains she
 *                 plants, the water that runs in along a channel, and the
 *                 wheat that grows, ripens and is cut, row by row.
 * - `chakki`      the hand mill: two round stones, the top one turned by its
 *                 peg, a heap of grain on top going down and flour round the
 *                 foot coming up.
 * - `chulha`      a mud stove with its fire, an iron tawa on it and a roti on
 *                 the tawa that cooks, browns and puffs up.
 * - `rotiplate`   a brass plate with a stack of rotis; one goes at each second
 *                 in `gone`, and one comes at each second in `come`.
 * - `roti`        one roti, for the lesson to move with `perform`.
 * - `grainscatter` a few wheat grains spilt on the ground, as she finds them;
 *                 at each second in `gone` a few are picked up.
 */

import { stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';

const list = (text) => String(text ?? '').split(',').map((s) => s.trim()).filter(Boolean).map(Number).filter(Number.isFinite);
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;

function dispose(object) {
  object?.traverse((node) => {
    if (!node.isMesh) return;
    node.geometry.dispose();
    for (const m of [].concat(node.material)) { m.map?.dispose(); m.dispose(); }
  });
}

function canvasTexture(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'), size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/* ------------------------------------------------------ shared pieces -- */

let wheatCard = null;
/** Stalks and bearded ears, painted white-ish so the material colour can turn them from green to gold. */
function wheatTexture() {
  if (wheatCard) return wheatCard;
  wheatCard = canvasTexture(256, (g, S) => {
    g.clearRect(0, 0, S, S);
    const random = seeded(41);
    g.lineCap = 'round';
    for (let i = 0; i < 16; i += 1) {
      const foot = S * (0.2 + random() * 0.6);
      const lean = (random() - 0.5) * S * 0.25;
      const tip = foot + lean;
      const earTop = S * (0.03 + random() * 0.08);
      const earLong = S * (0.2 + random() * 0.06);
      const tone = 200 + Math.floor(random() * 55);
      g.strokeStyle = `rgb(${tone},${tone},${tone - 30})`;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(foot, S);
      g.quadraticCurveTo(foot + lean * 0.3, S * 0.55, tip, earTop + earLong);
      g.stroke();
      // A leaf.
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(foot + lean * 0.1, S * 0.8);
      g.quadraticCurveTo(foot + (random() - 0.5) * 60, S * 0.6, foot + (random() - 0.5) * 90, S * 0.5);
      g.stroke();
      // The ear: grains up the top of the stalk, and the whiskers.
      for (let k = 0; k < 9; k += 1) {
        const y = earTop + (k / 9) * earLong;
        g.fillStyle = `rgb(${tone + 10 > 255 ? 255 : tone + 10},${tone},${tone - 50})`;
        g.beginPath();
        g.ellipse(tip - 3, y, 3, 5, -0.4, 0, Math.PI * 2);
        g.ellipse(tip + 3, y + 2, 3, 5, 0.4, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = `rgba(${tone},${tone},${tone - 40},0.8)`;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(tip, y);
        g.lineTo(tip + (k % 2 ? 9 : -9), y - 12);
        g.stroke();
      }
    }
  });
  return wheatCard;
}

/** One clump of wheat: three crossed cards, 1 m tall, standing on its foot. */
function clumpGeometry() {
  const parts = [];
  for (let i = 0; i < 3; i += 1) {
    const card = new THREE.PlaneGeometry(0.34, 1);
    card.translate(0, 0.5, 0);
    card.rotateY((i / 3) * Math.PI);
    parts.push(card);
  }
  const merged = new THREE.BufferGeometry();
  const pos = [], uv = [], index = [];
  let base = 0;
  for (const p of parts) {
    pos.push(...p.attributes.position.array);
    uv.push(...p.attributes.uv.array);
    index.push(...Array.from(p.index.array, (n) => n + base));
    base += p.attributes.position.count;
    p.dispose();
  }
  merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  merged.setIndex(index);
  merged.computeVertexNormals();
  // Light it as if it faced up, so a card seen edge-on is not black.
  const n = merged.attributes.normal;
  for (let i = 0; i < n.count; i += 1) n.setXYZ(i, 0, 1, 0);
  return merged;
}

/** A grain of wheat: a small golden oval. */
const grainGeometry = () => { const g = new THREE.SphereGeometry(0.012, 6, 4); g.scale(1, 0.7, 1.7); return g; };
const grainMaterial = () => new THREE.MeshStandardMaterial({ color: '#c8913c', roughness: 0.7 });

let soilMaps = null;
/**
 * Dug earth: the photographed sand, dyed the brown of tilled soil, as the
 * vegetable farm's rows are (croprows.js). Sand has the fine grain and small
 * ripples of dug earth; a painted texture read as wood grain from the child's seat.
 */
function soilTextures() {
  if (soilMaps) return soilMaps;
  const loader = new THREE.TextureLoader();
  const map = (name, srgb) => {
    const t = loader.load(`assets/textures/sand_${name}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(0.6, 0.6);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  soilMaps = { map: map('color', true), normalMap: map('normal'), roughnessMap: map('rough') };
  return soilMaps;
}
const earth = (color) => new THREE.MeshStandardMaterial({ ...soilTextures(), color, roughness: 1, metalness: 0 });

/* ------------------------------------------------------------ the plot -- */

AFRAME.registerComponent('henplot', {
  schema: {
    width: { type: 'number', default: 1.3 },
    depth: { type: 'number', default: 1.0 },
    rows: { type: 'int', default: 4 },
    per: { type: 'int', default: 9 },
    /** Seconds at which a grain is dropped into each row (one a row, in order). */
    sow: { type: 'string', default: '' },
    /** Grains already in the ground when the step begins. */
    sown: { type: 'boolean', default: false },
    /** Is the earth wet when the step begins; and when the water runs in ("from,to"). */
    wet: { type: 'boolean', default: false },
    water: { type: 'string', default: '' },
    /** The channel the water comes along: how long it is, out to the left of the plot.*/
    channel: { type: 'number', default: 1.4 },
    /** The wheat's height: "t0,t1,h0,h1" in seconds and metres (0: nothing yet). */
    grow: { type: 'string', default: '0,1,0,0' },
    /** The height at which the wheat is ripe and golden. */
    ripe: { type: 'number', default: 0.7 },
    /** Seconds at which each row is cut (one a row, front row first). */
    cut: { type: 'string', default: '' },
    /** All rows cut already when the step begins: stubble and sheaves. */
    reaped: { type: 'boolean', default: false },
    seed: { type: 'int', default: 5 },
  },

  init() {
    const d = this.data;
    this.sow = list(d.sow);
    this.water = list(d.water);
    this.growAt = list(d.grow);
    this.cutAt = list(d.cut);
    const random = seeded(d.seed);
    const group = new THREE.Group();

    // The dug earth, a little raised, with its rows as low ridges.
    this.dry = new THREE.Color('#8a5f3c');
    this.wetColour = new THREE.Color('#4a3020');
    this.soil = earth('#8a5f3c');
    const bed = new THREE.Mesh(new THREE.BoxGeometry(d.width, 0.05, d.depth), this.soil);
    bed.position.y = 0.025;
    bed.receiveShadow = true;
    group.add(bed);
    this.rowZ = [];
    for (let r = 0; r < d.rows; r += 1) {
      const z = d.depth / 2 - ((r + 0.5) / d.rows) * d.depth; // front row first
      this.rowZ.push(z);
      const ridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, d.width - 0.2, 4, 10), this.soil);
      ridge.rotation.z = Math.PI / 2;
      ridge.scale.set(0.55, 1, 1);
      ridge.position.set(0, 0.05, z);
      ridge.receiveShadow = true;
      ridge.castShadow = true;
      group.add(ridge);
    }
    // A low mud bund round the plot, to hold the water: the same earth, dry and pale.
    const bund = earth('#cdb594');
    // A rounded ridge of earth along one side: a lying capsule, flattened.
    const ridgeOf = (long, x, z, along) => {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, long, 4, 10), bund);
      b.rotation.set(along ? 0 : Math.PI / 2, 0, along ? Math.PI / 2 : 0);
      b.scale.set(along ? 0.6 : 1, 1, along ? 1 : 0.6);
      b.position.set(x, 0.035, z);
      b.castShadow = b.receiveShadow = true;
      group.add(b);
      return b;
    };
    const left = -d.width / 2 - 0.05;
    ridgeOf(d.width + 0.06, 0, d.depth / 2 + 0.05, true);
    ridgeOf(d.width + 0.06, 0, -d.depth / 2 - 0.05, true);
    ridgeOf(d.depth, d.width / 2 + 0.05, 0, false);
    // The left side has a gap in the middle where the channel comes in.
    const half = d.depth / 2 - 0.12;
    ridgeOf(half, left, d.depth / 2 - half / 2, false);
    ridgeOf(half, left, -d.depth / 2 + half / 2, false);

    // The channel, coming in from the left, full of water up to the clod that dams it at the plot.
    this.gateX = left;
    const from = left - d.channel;
    const ditch = new THREE.Mesh(new THREE.BoxGeometry(d.channel, 0.02, 0.16), earth('#5a3c26'));
    ditch.position.set(from + d.channel / 2, 0.005, 0);
    ditch.receiveShadow = true;
    group.add(ditch);
    for (const side of [-1, 1]) ridgeOf(d.channel, from + d.channel / 2, side * 0.13, true).scale.set(0.45, 1, 0.7);
    const waterMaterial = () => new THREE.MeshStandardMaterial({ color: '#6aa6c4', roughness: 0.05, metalness: 0.35, transparent: true, opacity: 0.92 });
    const channelWater = new THREE.Mesh(new THREE.PlaneGeometry(d.channel - 0.1, 0.15), waterMaterial());
    channelWater.rotation.x = -Math.PI / 2;
    channelWater.position.set(from + d.channel / 2 - 0.05, 0.03, 0);
    group.add(channelWater);
    // The run of water through the gap, once the clod is gone.
    this.flow = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.15), waterMaterial());
    this.flow.rotation.x = -Math.PI / 2;
    group.add(this.flow);
    // The clod that dams the channel at the plot until the hen pecks it away.
    this.clod = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), bund);
    this.clod.scale.set(0.8, 0.75, 1.1);
    this.clod.position.set(left, 0.05, 0);
    this.clod.castShadow = true;
    group.add(this.clod);
    // The water spreading across the plot from the left: a wet shine over the earth.
    this.sheen = new THREE.Mesh(
      new THREE.PlaneGeometry(1, d.depth - 0.06),
      new THREE.MeshStandardMaterial({ color: '#5a7f92', roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0, depthWrite: false }),
    );
    this.sheen.rotation.x = -Math.PI / 2;
    this.sheen.position.y = 0.075;
    group.add(this.sheen);

    // The grains being sown: one above each row, dropping in.
    const gGeo = grainGeometry();
    const gMat = grainMaterial();
    this.seeds = this.rowZ.map((z) => {
      const handful = new THREE.Group();
      for (let i = 0; i < 6; i += 1) {
        const grain = new THREE.Mesh(gGeo, gMat);
        grain.position.set((random() - 0.5) * 0.08, 0, (random() - 0.5) * 0.05);
        grain.rotation.y = random() * Math.PI;
        handful.add(grain);
      }
      handful.position.set(0, 0.1, z);
      handful.visible = false;
      group.add(handful);
      return handful;
    });

    // The wheat: one clump at each place along each row, all one draw.
    const count = d.rows * d.per;
    this.wheatMat = new THREE.MeshStandardMaterial({ map: wheatTexture(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, color: '#6fae3c' });
    this.wheat = new THREE.InstancedMesh(clumpGeometry(), this.wheatMat, count);
    this.wheat.castShadow = true;
    this.wheat.frustumCulled = false;
    this.spots = [];
    for (let r = 0; r < d.rows; r += 1) {
      for (let i = 0; i < d.per; i += 1) {
        const x = -d.width / 2 + 0.08 + ((i + 0.5) / d.per) * (d.width - 0.16) + (random() - 0.5) * 0.04;
        this.spots.push({ r, x, z: this.rowZ[r] + (random() - 0.5) * 0.04, turn: random() * Math.PI, tall: 0.85 + random() * 0.3, lean: (random() - 0.5) * 0.1, fall: (random() - 0.5) * 0.6 });
      }
    }
    group.add(this.wheat);

    // Sheaves: the cut wheat tied in bundles, stood up behind the plot, one a row.
    this.sheaves = this.rowZ.map((z, r) => {
      const sheaf = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.5, 10, 1, true), new THREE.MeshStandardMaterial({ map: wheatTexture(), color: '#e0b552', alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9 }));
      sheaf.position.set(-d.width / 2 + 0.3 + r * 0.26, 0.25, -d.depth / 2 - 0.32 - (r % 2) * 0.12); // stood behind the plot
      sheaf.rotation.z = 0.08 * (r % 2 ? 1 : -1);
      sheaf.castShadow = true;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 6, 16), new THREE.MeshStandardMaterial({ color: '#7a5a2a' }));
      band.rotation.x = Math.PI / 2;
      sheaf.add(band);
      group.add(sheaf);
      return sheaf;
    });

    this.matrix = new THREE.Matrix4();
    this.q = new THREE.Quaternion();
    this.e = new THREE.Euler();
    this.v = new THREE.Vector3();
    this.s = new THREE.Vector3();
    this.gold = new THREE.Color('#e1b04a');
    this.green = new THREE.Color('#6fae3c');
    this.el.setObject3D('mesh', group);
    this.tick();
  },

  tick() {
    if (!this.wheat) return;
    const d = this.data;
    const t = stepSeconds();

    // Grains: each handful shows just before its second and sinks into the ridge.
    this.seeds.forEach((handful, r) => {
      const at = this.sow[r];
      if (at === undefined) { handful.visible = false; return; }
      const k = (t - at + 0.4) / 1.2;
      handful.visible = k > 0 && k < 1;
      handful.position.y = mix(0.16, 0.04, smooth(k));
    });

    // Water: through the gap, then across the plot from the left, and the earth goes dark.
    const [w0, w1] = this.water;
    const span = w0 === undefined ? 1 : Math.max(0.5, w1 - w0);
    const runK = d.wet ? 1 : w0 === undefined ? 0 : smooth((t - w0) / (span * 0.25));
    const spreadK = d.wet ? 1 : w0 === undefined ? 0 : smooth((t - w0 - span * 0.15) / (span * 0.75));
    const flowing = w0 !== undefined && t > w0 && t < w1 + 1;
    this.clod.visible = !d.wet && !(w0 !== undefined && t > w0 - 0.15);
    this.flow.visible = runK > 0.01;
    this.flow.scale.set(Math.max(0.001, 0.22 * runK), 1, 1);
    this.flow.position.set(this.gateX - 0.08 + 0.11 * runK, 0.04, 0);
    const across = Math.max(0.001, (d.width - 0.06) * spreadK);
    this.sheen.scale.set(across, 1, 1);
    this.sheen.position.x = -d.width / 2 + 0.03 + across / 2;
    // A thin shine where the water's front is running, over earth that goes dark and wet behind it.
    this.sheen.material.opacity = flowing ? 0.55 * (1 - spreadK * 0.6) : 0;
    this.sheen.visible = flowing && spreadK > 0.001;
    this.soil.roughness = mix(1, 0.45, spreadK);
    this.soil.color.copy(this.dry).lerp(this.wetColour, spreadK);

    // The wheat's height now.
    const [g0 = 0, g1 = 1, h0 = 0, h1 = 0] = this.growAt;
    const height = mix(h0, h1, smooth((t - g0) / Math.max(0.01, g1 - g0)));
    const ripeK = smooth((height - d.ripe * 0.45) / (d.ripe * 0.55));
    this.wheatMat.color.copy(this.green).lerp(this.gold, ripeK);

    this.spots.forEach((spot, i) => {
      let h = height * spot.tall;
      let lie = 0;
      if (d.reaped) h = 0;
      const cutAt = this.cutAt[spot.r];
      let gone = false;
      if (cutAt !== undefined && t >= cutAt) {
        const k = (t - cutAt) / 0.9;
        lie = smooth(k * 1.5) * 1.35;
        if (k > 1) gone = true;
      }
      if (h < 0.005 || gone) {
        // Stubble: a stump of the cut stalks, or nothing at all before it came up.
        const stub = (d.reaped || gone) ? 0.06 : 0;
        h = stub;
        lie = 0;
      }
      // Standing, it leans a little; cut, it falls over away from the child.
      this.e.set(lie ? -lie : spot.lean, lie ? spot.fall : spot.turn, lie ? 0 : spot.lean * 0.5, 'YXZ');
      this.q.setFromEuler(this.e);
      this.s.set(Math.max(0.2, Math.min(1, h * 3)), Math.max(0.0001, h), Math.max(0.2, Math.min(1, h * 3)));
      this.v.set(spot.x, 0.07, spot.z);
      this.matrix.compose(this.v, this.q, this.s);
      this.wheat.setMatrixAt(i, this.matrix);
    });
    this.wheat.instanceMatrix.needsUpdate = true;

    // Sheaves: those of rows already cut, each arriving just after its row falls.
    this.sheaves.forEach((sheaf, r) => {
      const at = this.cutAt[r];
      let k = d.reaped ? 1 : 0;
      if (at !== undefined) k = Math.max(k, smooth((t - at - 0.6) / 0.5));
      sheaf.visible = k > 0.01;
      sheaf.scale.setScalar(Math.max(0.01, k));
    });
  },

  remove() {
    dispose(this.el.getObject3D('mesh'));
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------ the chakki -- */

let stoneMap = null;
function stoneTexture() {
  if (stoneMap) return stoneMap;
  stoneMap = canvasTexture(256, (g, S) => {
    g.fillStyle = '#7d776e';
    g.fillRect(0, 0, S, S);
    const random = seeded(3);
    for (let i = 0; i < 3000; i += 1) {
      const v = 80 + Math.floor(random() * 90);
      g.fillStyle = `rgba(${v},${v - 4},${v - 10},${0.3 + random() * 0.5})`;
      g.fillRect(random() * S, random() * S, 1 + random() * 3, 1 + random() * 3);
    }
  });
  return stoneMap;
}

AFRAME.registerComponent('chakki', {
  schema: {
    /** When the top stone turns, "from,to" in seconds, and how many times round. */
    turn: { type: 'string', default: '' },
    turns: { type: 'number', default: 3 },
    /** Which way it starts, in degrees (the peg's angle round from the child's side). */
    start: { type: 'number', default: 0 },
    /** How much grain is on top, and how much flour round the foot, at the start and the end of the turning (0 to 1). */
    grain: { type: 'string', default: '0,0' },
    flour: { type: 'string', default: '0,0' },
  },

  init() {
    const d = this.data;
    this.turnAt = list(d.turn);
    this.grainAt = list(d.grain);
    this.flourAt = list(d.flour);
    const group = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ map: stoneTexture(), roughness: 0.95 });
    // The flour catches on a round cloth under the mill.
    const cloth = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40), new THREE.MeshStandardMaterial({ color: '#b5462f', roughness: 1 }));
    cloth.rotation.x = -Math.PI / 2;
    cloth.position.y = 0.004;
    cloth.receiveShadow = true;
    group.add(cloth);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.1, 40), stone);
    lower.position.y = 0.05;
    lower.castShadow = lower.receiveShadow = true;
    group.add(lower);
    this.top = new THREE.Group();
    this.top.position.y = 0.1;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.09, 40), stone);
    upper.position.y = 0.045;
    upper.castShadow = upper.receiveShadow = true;
    this.top.add(upper);
    // The hole in the middle where the grain goes in.
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.045, 20), new THREE.MeshStandardMaterial({ color: '#2a2622' }));
    hole.rotation.x = -Math.PI / 2;
    hole.position.y = 0.0905;
    this.top.add(hole);
    // The wooden peg, near the edge, that the hand (here, the hen) pushes round.
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.22, 10), new THREE.MeshStandardMaterial({ color: '#6b4524', roughness: 0.8 }));
    peg.position.set(0, 0.2, 0.2);
    peg.castShadow = true;
    this.top.add(peg);
    group.add(this.top);

    // The grain on top: a low golden heap by the hole.
    this.heap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c8913c', roughness: 0.9 }));
    this.heap.position.y = 0.19;
    this.heap.castShadow = true;
    group.add(this.heap);
    // The flour: a soft white ring round the foot of the mill.
    this.flour = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.07, 10, 40), new THREE.MeshStandardMaterial({ color: '#f4efe4', roughness: 1 }));
    this.flour.rotation.x = Math.PI / 2;
    this.flour.castShadow = this.flour.receiveShadow = true;
    group.add(this.flour);
    // A puff of flour dust at the lip while it turns.
    this.dust = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.035, 8, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
    this.dust.rotation.x = Math.PI / 2;
    this.dust.position.y = 0.1;
    group.add(this.dust);
    this.el.setObject3D('mesh', group);
    this.tick();
  },

  tick() {
    if (!this.top) return;
    const d = this.data;
    const t = stepSeconds();
    const [t0, t1] = this.turnAt;
    const k = t0 === undefined ? 0 : clamp01((t - t0) / Math.max(0.1, t1 - t0));
    this.top.rotation.y = (d.start * Math.PI) / 180 + k * d.turns * Math.PI * 2;
    const [g0 = 0, g1 = g0] = this.grainAt;
    const [f0 = 0, f1 = f0] = this.flourAt;
    const g = mix(g0, g1, k);
    const f = mix(f0, f1, k);
    this.heap.visible = g > 0.02;
    this.heap.scale.set(0.4 + g * 0.6, Math.max(0.01, g), 0.4 + g * 0.6);
    this.flour.visible = f > 0.02;
    this.flour.scale.set(1, 1, Math.max(0.05, f));
    this.flour.position.y = 0.0;
    const turning = k > 0 && k < 1;
    this.dust.material.opacity = turning ? 0.35 + Math.sin(t * 9) * 0.1 : 0;
    this.dust.visible = turning;
  },

  remove() {
    dispose(this.el.getObject3D('mesh'));
    this.el.removeObject3D('mesh');
  },
});

/* --------------------------------------------------- the roti, and the chulha -- */

let rotiMap = null;
/** A cooked roti: pale wheat with brown spots where the tawa caught it. */
function rotiTexture() {
  if (rotiMap) return rotiMap;
  rotiMap = canvasTexture(256, (g, S) => {
    g.fillStyle = '#e6c58c';
    g.fillRect(0, 0, S, S);
    const random = seeded(8);
    for (let i = 0; i < 60; i += 1) {
      const r = 3 + random() * 10;
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
      grad.addColorStop(0, 'rgba(120,64,20,0.85)');
      grad.addColorStop(1, 'rgba(160,96,40,0)');
      g.save();
      g.translate(random() * S, random() * S);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  });
  return rotiMap;
}

/** A roti: a thin round, a little domed, `r` across the middle. */
function rotiMesh(r = 0.1) {
  const geometry = new THREE.SphereGeometry(r, 28, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  geometry.scale(1, 0.12, 1);
  const material = new THREE.MeshStandardMaterial({ map: rotiTexture(), color: '#ffffff', roughness: 0.85 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

let mudMap = null;
function mudTexture() {
  if (mudMap) return mudMap;
  mudMap = canvasTexture(256, (g, S) => {
    g.fillStyle = '#a77852';
    g.fillRect(0, 0, S, S);
    const random = seeded(12);
    for (let i = 0; i < 1600; i += 1) {
      const v = Math.floor(random() * 50);
      g.fillStyle = `rgba(${130 + v},${90 + v},${60 + v * 0.6},${0.2 + random() * 0.35})`;
      g.fillRect(random() * S, random() * S, 2 + random() * 6, 1 + random() * 3);
    }
    // Soot round the mouth.
    const grad = g.createRadialGradient(S / 2, S * 0.75, 4, S / 2, S * 0.75, S * 0.35);
    grad.addColorStop(0, 'rgba(30,20,14,0.8)');
    grad.addColorStop(1, 'rgba(30,20,14,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
  });
  return mudMap;
}

AFRAME.registerComponent('chulha', {
  schema: {
    /** When the roti on the tawa cooks: "from,to" (it appears raw at `from`, browns and puffs by `to`). */
    bake: { type: 'string', default: '' },
    /** A cooked roti on the tawa from the start. */
    cooked: { type: 'boolean', default: false },
    /** The fire is lit. */
    fire: { type: 'boolean', default: true },
  },

  init() {
    const d = this.data;
    this.bakeAt = list(d.bake);
    const group = new THREE.Group();
    const mud = new THREE.MeshStandardMaterial({ map: mudTexture(), roughness: 1 });
    // A U of mud, open to the child, about knee high.
    const wall = (w, h, dd, x, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), mud);
      m.position.set(x, h / 2, z);
      m.castShadow = m.receiveShadow = true;
      group.add(m);
    };
    wall(0.1, 0.26, 0.4, -0.17, 0);
    wall(0.1, 0.26, 0.4, 0.17, 0);
    wall(0.44, 0.26, 0.1, 0, -0.18);
    // Wood in the mouth, and the fire.
    const wood = new THREE.MeshStandardMaterial({ color: '#3a2414', roughness: 1 });
    for (let i = 0; i < 3; i += 1) {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.5, 6), wood);
      stick.rotation.x = Math.PI / 2 - 0.12;
      stick.rotation.z = (i - 1) * 0.25;
      stick.position.set((i - 1) * 0.06, 0.03, 0.12);
      stick.castShadow = true;
      group.add(stick);
    }
    this.flames = [];
    const flameColours = ['#ffb21f', '#ff7a1a', '#ffd35a'];
    for (let i = 0; i < 5; i += 1) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.04 + (i % 2) * 0.015, 0.16, 8), new THREE.MeshBasicMaterial({ color: flameColours[i % 3], transparent: true, opacity: 0.9, depthWrite: false }));
      f.position.set((i - 2) * 0.045, 0.09, 0.02 + (i % 2) * 0.04);
      group.add(f);
      this.flames.push(f);
    }
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.35, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(0, 0.006, 0.05);
    group.add(glow);
    this.glow = glow;
    // The tawa: a shallow iron dish on the walls.
    const tawa = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.02, 32), new THREE.MeshStandardMaterial({ color: '#2b2b2d', roughness: 0.5, metalness: 0.6 }));
    tawa.position.y = 0.27;
    tawa.castShadow = tawa.receiveShadow = true;
    group.add(tawa);
    // The roti on it.
    this.roti = rotiMesh(0.13);
    this.roti.position.y = 0.282;
    group.add(this.roti);
    this.raw = new THREE.Color('#fbf3e0');
    this.done = new THREE.Color('#ffffff');
    this.el.setObject3D('mesh', group);
    this.tick();
  },

  tick() {
    if (!this.roti) return;
    const d = this.data;
    const t = stepSeconds();
    this.flames.forEach((f, i) => {
      f.visible = d.fire;
      const s = 0.8 + 0.3 * Math.sin(t * (7 + i) + i * 2);
      f.scale.set(1, s, 1);
      f.position.y = 0.06 + s * 0.06;
    });
    this.glow.visible = d.fire;
    const [b0, b1] = this.bakeAt;
    if (d.cooked) { this.roti.visible = true; this.roti.scale.set(1, 1.6, 1); this.roti.material.map = rotiTexture(); return; }
    if (b0 === undefined) { this.roti.visible = false; return; }
    this.roti.visible = t >= b0;
    const k = smooth((t - b0) / Math.max(0.1, b1 - b0));
    // Raw dough is pale and flat; cooked it is spotted brown and puffs up in the middle.
    this.roti.material.color.copy(this.raw).lerp(this.done, k);
    this.roti.material.map = k > 0.35 ? rotiTexture() : null;
    this.roti.material.needsUpdate = true;
    const puff = k > 0.6 ? 1 + smooth((k - 0.6) / 0.4) * 2.2 : 1;
    this.roti.scale.set(1, puff, 1);
  },

  remove() {
    dispose(this.el.getObject3D('mesh'));
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('rotiplate', {
  schema: {
    /** Rotis on the plate when the step begins. */
    count: { type: 'int', default: 4 },
    /** Seconds at which one is taken off the top. */
    gone: { type: 'string', default: '' },
    /** Seconds at which one more is put on. */
    come: { type: 'string', default: '' },
  },

  init() {
    const d = this.data;
    this.goneAt = list(d.gone);
    this.comeAt = list(d.come);
    const group = new THREE.Group();
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.15, 0.03, 40),
      new THREE.MeshStandardMaterial({ color: '#c99a3b', roughness: 0.3, metalness: 0.8 }),
    );
    plate.position.y = 0.015;
    plate.castShadow = plate.receiveShadow = true;
    group.add(plate);
    this.rotis = [];
    for (let i = 0; i < d.count + this.comeAt.length; i += 1) {
      const r = rotiMesh(0.13);
      r.position.y = 0.032 + i * 0.012;
      r.rotation.y = i * 1.3;
      group.add(r);
      this.rotis.push(r);
    }
    this.el.setObject3D('mesh', group);
    this.tick();
  },

  tick() {
    if (!this.rotis) return;
    const t = stepSeconds();
    const n = this.data.count + this.comeAt.filter((at) => t >= at).length - this.goneAt.filter((at) => t >= at).length;
    this.rotis.forEach((r, i) => { r.visible = i < n; });
  },

  remove() {
    dispose(this.el.getObject3D('mesh'));
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('roti', {
  schema: { r: { type: 'number', default: 0.1 } },
  init() { this.el.setObject3D('mesh', rotiMesh(this.data.r)); },
  remove() { dispose(this.el.getObject3D('mesh')); this.el.removeObject3D('mesh'); },
});

/* ------------------------------------------------------ spilt grains -- */

AFRAME.registerComponent('grainscatter', {
  schema: {
    count: { type: 'int', default: 30 },
    spread: { type: 'number', default: 0.2 },
    /** Seconds at which some are picked up: each takes an equal share. */
    gone: { type: 'string', default: '' },
    seed: { type: 'int', default: 2 },
  },

  init() {
    const d = this.data;
    this.goneAt = list(d.gone);
    const random = seeded(d.seed);
    const geometry = grainGeometry();
    const material = grainMaterial();
    this.grains = new THREE.InstancedMesh(geometry, material, d.count);
    this.grains.castShadow = true;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < d.count; i += 1) {
      const a = random() * Math.PI * 2;
      const r = Math.sqrt(random()) * d.spread;
      q.setFromEuler(new THREE.Euler(0, random() * Math.PI, 0));
      m.compose(new THREE.Vector3(Math.cos(a) * r, 0.008, Math.sin(a) * r), q, new THREE.Vector3(1.6, 1.6, 1.6));
      this.grains.setMatrixAt(i, m);
    }
    this.el.setObject3D('mesh', this.grains);
    this.tick();
  },

  tick() {
    if (!this.grains) return;
    const t = stepSeconds();
    const share = this.data.count / Math.max(1, this.goneAt.length);
    const taken = this.goneAt.filter((at) => t >= at).length;
    this.grains.count = Math.max(0, Math.round(this.data.count - taken * share));
  },

  remove() {
    dispose(this.el.getObject3D('mesh'));
    this.el.removeObject3D('mesh');
  },
});
