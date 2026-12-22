/**
 * The village house of the rhyme "Rain Rain Go Away"
 * (tools/build/rhymerainrain.js), and little Johnny on its verandah.
 *
 *   rainhouse    a Konkan village house seen from its red earth yard, from
 *                two steps away: a verandah along its whole front, the floor
 *                of red oxide a step above the yard, wooden posts and low
 *                sitting walls at its edge, and behind it the lime-washed
 *                wall with a band of red oxide at the foot, the wide door
 *                open on the dim room and a window with blue shutters either
 *                side. One long roof of clay tiles comes down from the ridge
 *                right over the verandah to a LOW eave, as such roofs do.
 *                While it rains the water runs off that eave in a row of
 *                drips that land in the yard: a curtain between the boy and
 *                the child (`rains`: the last step it rains on; the eave
 *                drips dry at the start of the next).
 *                One mesh, drawn here.
 *
 *                Why a low eave: the boy has to be near to be seen (he is
 *                under three metres from the child), so his roof is near
 *                too, and a roof that near hides the sky the rhyme's words
 *                hang in unless it is low. This eave is as high in the view
 *                as the old house's was from twice as far.
 *
 *   johnnylife   little Johnny, line by line. He is kept in by the rain: he
 *                stands at the edge of the verandah, dry under the eave, the
 *                drips coming down just in front of him, his ball at his feet.
 *                hello    he waves to the child;
 *                rainy    he looks up at the rain and holds a hand out to it;
 *                someday  cheek on his hand, a sigh: not today;
 *                wantsplay he holds up his ball: he wants to play;
 *                goaway   he shoos the rain away with both hands (and it
 *                         goes: the lesson stops the rain on this line), then
 *                         holds a hand out: no more drops;
 *                sunout   a jump for joy, then down into the yard he runs,
 *                         round it, and into the puddle with his ball (the
 *                         splash is the lesson's);
 *                together, bye  out in the yard with his ball; he waves.
 *
 * As in treelife.js nothing here remembers anything: each frame asks "second
 * 3 of the step called `sun`: where is Johnny?", so a paused lesson holds
 * still and thirty headsets agree.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, hop, lookAt, stand, walk, wave } from './people-moves.js';
import { AT, graspAt, strike } from './people-rig.js';
import { noShadow } from './rainbow.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));

/**
 * The house's sizes, in metres, in its own space: the front edge of the verandah along x at z = 0, the yard before
 * it (+z), the verandah and then the room behind it (−z).
 */
export const HOUSE = {
  wide: 8.4,
  /** The verandah: how high its floor is above the yard, and how deep it is, from its edge back to the house wall. */
  porch: { floor: 0.2, deep: 1.9 },
  /** The room behind the wall. */
  deep: 3.2,
  /** The door, in the middle: Johnny stands before it, so the dim room is what is behind his yellow shirt. Heights from the floor. */
  door: { x: 0, wide: 1.5, high: 2.05 },
  windows: [-2.7, 2.7],
  window: { sill: 0.95, top: 1.95, wide: 1.0 },
  /** The roof's edge: how far out past the verandah, and how high. Low, see above. */
  eave: { out: 0.3, high: 2.06 },
  /** Metres the roof climbs for each metre back, and where its ridge is. */
  pitch: 0.45,
  ridge: -3.2,
  /** The posts along the verandah's edge; the way out is between the middle two. */
  posts: [-4.05, -2.6, -1.05, 1.05, 2.6, 4.05],
};

/** How high the top of the roof is, `z` back. */
const roofAt = (z) => {
  const top = HOUSE.eave.high + HOUSE.pitch * (HOUSE.eave.out - HOUSE.ridge);
  return z >= HOUSE.ridge ? HOUSE.eave.high + HOUSE.pitch * (HOUSE.eave.out - z) : top - HOUSE.pitch * (HOUSE.ridge - z);
};

const box = (w, h, d, x, y, z, color, shade = [0.9, 1.04]) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x + 0, y, z), color, shade, _w: w });

/** How many drips hang along the eave, and what pulls them down (metres a second, every second). */
const DRIPS = 74;
const PULL = 9.8;

const dripAt = new THREE.Matrix4();
const dripSize = new THREE.Vector3();
const dripPlace = new THREE.Vector3();
const NO_TURN = new THREE.Quaternion();
const LAID = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));

AFRAME.registerComponent('rainhouse', {
  schema: {
    wall: { type: 'color', default: '#ecdcae' },
    band: { type: 'color', default: '#9c3b26' },
    trim: { type: 'color', default: '#2f6fa3' },
    tile: { type: 'color', default: '#a8502e' },
    /** The last step of the lesson it rains on: the eave drips till then, and drips dry in the first seconds of the next. 0: it never drips. */
    rains: { type: 'int', default: 0 },
  },

  init() {
    const { wall, band, trim, tile } = this.data;
    const { wide, porch, deep, door, windows, window: win, eave, ridge } = HOUSE;
    const parts = [];
    const t = 0.24; // the wall's thickness
    const half = wide / 2;
    const floor = porch.floor;
    const wz = -porch.deep; // the face of the house wall
    const fz = wz - t / 2; // its middle
    const wood = '#5e3f24';
    const oxide = '#8f3a28';

    // The floor: red oxide under the verandah and the room, with a kerb of stone along the verandah's edge.
    parts.push(box(wide + 0.3, floor, porch.deep + deep + t, 0, floor / 2 - 0.004, -(porch.deep + deep + t) / 2 - 0.08, oxide, [0.8, 1]));
    parts.push(box(wide + 0.36, floor, 0.16, 0, floor / 2, -0.07, '#9a9184', [0.8, 1.02]));

    // The house wall, as pieces round the door and the two windows.
    const top = roofAt(wz) - 0.06;
    const piece = (x0, x1, y0, y1, color = wall) => parts.push(box(x1 - x0, y1 - y0, t, (x0 + x1) / 2, (y0 + y1) / 2, fz, color));
    const holes = [
      ...windows.map((x) => ({ x0: x - win.wide / 2, x1: x + win.wide / 2, y0: floor + win.sill, y1: floor + win.top })),
      { x0: door.x - door.wide / 2, x1: door.x + door.wide / 2, y0: floor, y1: floor + door.high },
    ].sort((p, q) => p.x0 - q.x0);
    let x = -half;
    for (const hole of holes) {
      piece(x, hole.x0, floor, top);
      if (hole.y0 > floor) piece(hole.x0, hole.x1, floor, hole.y0);
      piece(hole.x0, hole.x1, hole.y1, top);
      x = hole.x1;
    }
    piece(x, half, floor, top);
    // The band of red oxide at the foot, standing a hair proud of the wall (not across the door).
    const bandHigh = 0.5;
    const dl = door.x - door.wide / 2, dr = door.x + door.wide / 2;
    for (const [x0, x1] of [[-half, dl], [dr, half]]) parts.push(box(x1 - x0, bandHigh, 0.02, (x0 + x1) / 2, floor + bandHigh / 2, wz + 0.012, band, [0.85, 1]));

    // The windows: a frame, a sill, and the two shutters swung open against the wall.
    const fw = 0.07;
    const tall = win.top - win.sill, mid = floor + (win.top + win.sill) / 2;
    for (const wx of windows) {
      parts.push(box(win.wide + fw * 2, fw, 0.1, wx, floor + win.top + fw / 2, wz + 0.02, trim));
      parts.push(box(win.wide + fw * 2 + 0.1, 0.06, 0.3, wx, floor + win.sill - 0.03, wz + 0.02, '#d8c99c'));
      for (const s of [-1, 1]) parts.push(box(fw, tall, 0.1, wx + s * (win.wide / 2 + fw / 2), mid, wz + 0.02, trim));
      // The dim room is seen through it.
      parts.push(box(win.wide, tall, 0.02, wx, mid, wz - t - 0.02, '#4a4238', [0.8, 1]));
      for (const s of [-1, 1]) {
        const hinge = wx + s * (win.wide / 2 + fw);
        const sw = win.wide / 2;
        parts.push({ geometry: new THREE.BoxGeometry(sw, tall, 0.04), matrix: place(hinge + s * sw / 2, mid, wz + 0.06), color: trim, shade: [0.85, 1.05] });
        // Two panels picked out on each shutter.
        for (const k of [0.3, 0.7]) parts.push({ geometry: new THREE.BoxGeometry(sw * 0.7, tall * 0.32, 0.012), matrix: place(hinge + s * sw / 2, floor + win.sill + tall * k, wz + 0.085), color: '#4a86b8' });
      }
    }

    // The door: its frame, and its two leaves swung right open, flat against the wall.
    const doorWood = '#6b4a2b';
    parts.push(box(door.wide + fw * 2, fw + 0.02, 0.12, door.x, floor + door.high + fw / 2, wz + 0.03, doorWood));
    for (const s of [-1, 1]) {
      parts.push(box(fw, door.high, 0.12, door.x + s * (door.wide / 2 + fw / 2), floor + door.high / 2, wz + 0.03, doorWood));
      const leaf = door.wide / 2;
      const lx = door.x + s * (door.wide / 2 + fw + leaf / 2);
      parts.push(box(leaf, door.high - 0.02, 0.05, lx, floor + door.high / 2, wz + 0.05, '#7a5532', [0.85, 1.05]));
      for (const k of [0.27, 0.73]) parts.push(box(leaf * 0.7, door.high * 0.36, 0.014, lx, floor + door.high * k, wz + 0.08, '#8a6238', [0.9, 1.05]));
    }
    // The threshold, of stone.
    parts.push(box(door.wide + 0.2, 0.05, 0.4, door.x, floor + 0.02, wz - 0.06, '#8f8678', [0.85, 1]));

    // The room behind: dark and bare (Johnny's yellow shirt and his face are to stand out against it; a shelf of pots
    // on its back wall sat on his head), with a ceiling of planks.
    const room = '#544b40';
    const back = -(porch.deep + deep);
    const roomHigh = Math.min(roofAt(back) - 0.08, 2.9);
    parts.push(box(wide, roomHigh, t, 0, roomHigh / 2, back, room, [0.6, 0.9]));
    parts.push(box(wide, 0.06, deep, 0, roomHigh - 0.03, wz - deep / 2, '#4f3f2c', [0.7, 0.9]));
    // The side walls of the house, up into the roof.
    for (const s of [-1, 1]) {
      const shape = new THREE.Shape();
      shape.moveTo(wz, 0);
      shape.lineTo(wz, roofAt(wz) - 0.04);
      shape.lineTo(ridge, roofAt(ridge) - 0.04);
      shape.lineTo(back, roofAt(back) - 0.04);
      shape.lineTo(back, 0);
      shape.closePath();
      parts.push({ geometry: new THREE.ShapeGeometry(shape), matrix: place(s * (half - 0.01), 0, 0, { ry: -Math.PI / 2 }), color: wall, shade: [0.85, 1] });
    }

    // The verandah's edge: posts of wood on stone feet, a beam along their heads, and between them low walls to sit on
    // (none across the middle: that is the way out).
    const pz = -0.16;
    const beam = roofAt(pz) - 0.1;
    for (const px of HOUSE.posts) {
      parts.push(rod([px, floor, pz], [px, beam, pz], 0.065, wood, 8));
      parts.push(box(0.2, 0.16, 0.2, px, floor + 0.08, pz, '#9a9184', [0.85, 1]));
      parts.push(box(0.2, 0.07, 0.2, px, beam - 0.03, pz, wood));
    }
    parts.push(box(wide + 0.5, 0.11, 0.1, 0, beam + 0.02, pz, wood, [0.9, 1]));
    const seat = 0.4;
    const laterite = '#a5492f';
    for (const s of [-1, 1]) {
      const x0 = s * HOUSE.posts[3], x1 = s * (half + 0.02);
      parts.push(box(Math.abs(x1 - x0), seat, 0.26, (x0 + x1) / 2, floor + seat / 2, pz, laterite, [0.8, 1]));
      parts.push(box(Math.abs(x1 - x0) + 0.04, 0.05, 0.32, (x0 + x1) / 2, floor + seat + 0.025, pz, '#d8c99c', [0.9, 1.05]));
      // And along the verandah's ends.
      parts.push(box(0.26, seat, porch.deep - 0.3, s * (half - 0.11), floor + seat / 2, -porch.deep / 2 - 0.15, laterite, [0.8, 1]));
      parts.push(box(0.32, 0.05, porch.deep - 0.3, s * (half - 0.11), floor + seat + 0.025, -porch.deep / 2 - 0.15, '#d8c99c', [0.9, 1.05]));
    }
    // A wooden bench under one window and a clay water pot on its stand under the other.
    const bx = windows[1], bz = wz + 0.32;
    parts.push(box(1.3, 0.05, 0.36, bx, floor + 0.42, bz, '#7a5532', [0.9, 1.05]));
    for (const sx of [-0.56, 0.56]) parts.push(box(0.07, 0.4, 0.32, bx + sx, floor + 0.2, bz, wood));
    parts.push(box(1.3, 0.3, 0.04, bx, floor + 0.72, wz + 0.12, '#7a5532', [0.9, 1.05]));
    const potX = windows[0];
    parts.push({ geometry: new THREE.CylinderGeometry(0.2, 0.24, 0.3, 10), matrix: place(potX, floor + 0.15, bz), color: wood });
    parts.push({ geometry: new THREE.SphereGeometry(0.27, 14, 10), matrix: place(potX, floor + 0.52, bz, { sy: 0.86 }), color: '#a9603c', shade: [0.75, 1.05] });
    parts.push({ geometry: new THREE.CylinderGeometry(0.12, 0.1, 0.1, 12), matrix: place(potX, floor + 0.78, bz), color: '#9c5534' });

    // The roof: two slopes of clay tiles from the ridge, the front one right over the verandah to the low eave,
    // ribbed with rows of tiles.
    const backEdge = back - 0.5;
    const slopes = [
      { from: [ridge, roofAt(ridge)], to: [eave.out, eave.high] },
      { from: [ridge, roofAt(ridge)], to: [backEdge, roofAt(backEdge)] },
    ];
    const roofWide = wide + 0.9;
    for (const { from, to } of slopes) {
      const dz = to[0] - from[0], dy = to[1] - from[1];
      const long = Math.hypot(dz, dy);
      const tilt = Math.atan2(dy, dz);
      const midZ = (from[0] + to[0]) / 2, midY = (from[1] + to[1]) / 2;
      parts.push({ geometry: new THREE.BoxGeometry(roofWide, 0.06, long), matrix: place(0, midY, midZ, { rx: -tilt }), color: tile, shade: [0.8, 1.05] });
      // Ribs: a half-round row of tiles every 0.25 m, down the slope.
      const ribs = Math.floor((roofWide - 0.2) / 0.25);
      for (let i = 0; i <= ribs; i += 1) {
        const rx = -(roofWide - 0.2) / 2 + i * 0.25;
        const shadeTone = i % 3 === 0 ? '#9a4528' : i % 3 === 1 ? '#b0583a' : '#a44e30';
        parts.push({ ...rod([rx, from[1] + 0.035, from[0]], [rx, to[1] + 0.035, to[0]], 0.05, shadeTone, 5), shade: [0.75, 1.05] });
      }
      // The eave's edge: a wooden fascia board.
      if (to[0] > 0) parts.push(box(roofWide, 0.13, 0.05, 0, to[1] - 0.035, to[0] + 0.02, wood));
    }
    // The ridge, capped.
    parts.push({ ...rod([-roofWide / 2, roofAt(ridge) + 0.06, ridge], [roofWide / 2, roofAt(ridge) + 0.06, ridge], 0.09, '#8e3f24', 8) });

    const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
    mesh.material.side = THREE.DoubleSide;
    mesh.userData.castShadow = true;
    mesh.userData.receiveShadow = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);

    if (this.data.rains > 0) this.hangDrips(roofWide);
  },

  /**
   * The water that runs off the eave: a row of drips, each of which lets go, falls faster and faster and lands in
   * the yard with a ring. Where each one is comes from the step's own seconds, so it holds while the lesson is held.
   */
  hangDrips(roofWide) {
    const water = new THREE.MeshBasicMaterial({ color: '#eaf5fd', transparent: true, opacity: 0.9, depthWrite: false });
    this.drops = noShadow(new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 6, 5), water, DRIPS));
    this.rings = noShadow(new THREE.InstancedMesh(new THREE.RingGeometry(0.78, 1, 18), water.clone(), DRIPS));
    this.rings.material.opacity = 0.5;
    this.rings.material.side = THREE.DoubleSide;
    for (const mesh of [this.drops, this.rings]) { mesh.frustumCulled = false; mesh.visible = false; }
    // Each drip's own place along the eave, how often it lets go, and when.
    let seed = 7;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    // Two to each valley between the rows of tiles, one letting go as the other is half way down.
    const streams = DRIPS / 2;
    this.drips = [];
    for (let i = 0; i < streams; i += 1) {
      const stream = {
        x: -roofWide / 2 + 0.1 + ((i + 0.3 + 0.4 * random()) / streams) * (roofWide - 0.2),
        every: 0.74 + 0.3 * random(), from: random() * 2, lasts: 0.2 + 0.8 * random(), size: 0.85 + 0.4 * random(),
      };
      this.drips.push(stream, { ...stream, from: stream.from + stream.every / 2 });
    }
    const group = new THREE.Group();
    group.add(this.drops, this.rings);
    this.el.setObject3D('drips', group);
  },

  tick() {
    if (!this.drips) return;
    const { rains } = this.data;
    const step = stepNumber(), t = stepSeconds();
    // All of them while it rains; fewer and fewer in the first seconds after; then none.
    const going = step <= rains ? 1 : step === rains + 1 ? 1 - t / 4.2 : 0;
    this.drops.visible = this.rings.visible = going > 0;
    if (going <= 0) return;
    const high = HOUSE.eave.high - 0.1, z = HOUSE.eave.out + 0.04;
    const fall = Math.sqrt((2 * (high - 0.03)) / PULL);
    this.drips.forEach((drip, i) => {
      const since = (t + drip.from) % drip.every;
      const falling = drip.lasts <= going && since < fall;
      // A falling drop is drawn out longer the faster it goes.
      const long = 2.4 + since * 14;
      dripPlace.set(drip.x, high - (PULL / 2) * since * since + 0.011 * long, z);
      dripSize.set(drip.size, drip.size * long, drip.size).multiplyScalar(falling ? 1 : 0);
      this.drops.setMatrixAt(i, dripAt.compose(dripPlace, NO_TURN, dripSize));
      // Its ring on the ground, widening for a third of a second.
      const landed = since - fall;
      const wide = drip.lasts <= going && landed > 0 && landed < 0.34 ? 0.03 + landed * 0.42 : 0;
      dripPlace.set(drip.x, 0.045, z);
      dripSize.set(wide, wide, wide);
      this.rings.setMatrixAt(i, dripAt.compose(dripPlace, LAID, dripSize));
    });
    this.drops.instanceMatrix.needsUpdate = true;
    this.rings.instanceMatrix.needsUpdate = true;
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
    if (this.drips) {
      for (const mesh of [this.drops, this.rings]) { mesh.geometry.dispose(); mesh.material.dispose(); }
      this.el.removeObject3D('drips');
    }
  },
});

/* -------------------------------------------------------------- johnny */

/** How fast Johnny runs out to play, in metres a second, and how tall he is. */
const RUN = 2.2;
const TALL = 1.4;
/** How far back from the verandah's edge he stands: dry, half a metre and more inside the line of drips. */
const INSIDE = 0.3;
/** Seconds a jump takes, crouch to standing again; his feet are down again 0.6 of the way through. */
const JUMP = 0.9;

const a = new THREE.Vector3();
const b = new THREE.Vector3();

AFRAME.registerComponent('johnnylife', {
  schema: {
    acts: { type: 'string', default: 'hello rainy someday wantsplay goaway sunout together bye' },
    /** Where the front edge of the house's verandah is (its middle), in the land: "x z". */
    house: { type: 'string', default: '0 -2.3' },
    /** The places he runs through in the yard, in order, as "x z, x z, …"; from the last he jumps into the puddle. */
    yard: { type: 'string', default: '0.55 -2.0, 1.5 -1.9, 1.8 -1.5, 1.3 -1.25, 0.8 -1.7' },
    puddle: { type: 'string', default: '0.1 -2.0' },
    /** Seconds into the `sunout` step at which his feet land in the puddle (the lesson's splash is timed to it). */
    lands: { type: 'number', default: 5.7 },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    const xz = (text) => { const [x, z] = text.trim().split(/\s+/).map(Number); return { x, z }; };
    this.house = xz(this.data.house);
    this.puddle = xz(this.data.puddle);
    this.floor = HOUSE.porch.floor + 0.02;
    // On the verandah: at its edge, before the open door, facing out (towards +z).
    this.spot = { x: this.house.x + HOUSE.door.x, z: this.house.z - INSIDE };
    // The way out: off the verandah, round the yard and to the puddle's side, as one smooth line.
    const through = [this.spot, ...this.data.yard.split(',').map(xz)];
    this.yard = through[through.length - 1];
    this.way = new THREE.CatmullRomCurve3(through.map(({ x, z }) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    this.wayLong = this.way.getLength();
    /** The second of the `sunout` step he sets off at, to be in the puddle at `lands`. */
    this.setsOff = this.data.lands - JUMP * 0.6 - this.wayLong / RUN;
    this.root = new THREE.Group();
    this.undo = new THREE.Matrix4();
    this.el.setObject3D('life', this.root);

    const loader = new THREE.GLTFLoader();
    const draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) loader.setDRACOLoader(draco);
    loader.load('assets/models/realredball.glb', (gltf) => {
      if (this.left) return;
      this.ball = gltf.scene;
      // Measured and set to a child's play ball, about 0.24 m across.
      const size = new THREE.Box3().setFromObject(this.ball).getSize(new THREE.Vector3());
      this.ball.scale.setScalar(0.24 / Math.max(size.x, size.y, size.z, 0.01));
      this.ball.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
      this.ball.visible = false;
      this.root.add(this.ball);
    }, undefined, (error) => console.warn(`[johnnylife] no ball: ${error?.message ?? error}`));

    fetchModels(this.el.sceneEl, ['boy']).then((models) => {
      if (this.left) return;
      this.boy = person(models, { kind: 'boy', height: TALL, tone: 1, own: { top: '#f2b636', bottom: '#2f5d8c' }, wear: { shirt: '#f2b636', shorts: '#2f5d8c' } }, true);
      this.gait = gaitOf(this.boy, { bounce: 0.6 });
      this.root.add(this.boy.mesh);
      this.el.setObject3D('life', this.root);
    });
  },

  remove() {
    this.left = true;
    this.boy?.free();
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ helpers -- */

  at(x, z, facing, y = 0.02) {
    const made = this.boy;
    made.mesh.visible = true;
    made.mesh.position.set(x, y, z);
    made.mesh.rotation.y = facing;
    return made;
  },

  /** Turn his head to a place in the land. */
  gaze(x, y, z, much = 1) {
    const made = this.boy, p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + made.size.h * 0.9 + p[AT.y]), much);
  },

  atChild(much = 1) { this.gaze(0, 1.2, 0, much); },

  /** A hand at a place measured from where he stands: `x` to his own +x side, `y` up from his feet, `z` before him. */
  hold(s, x, y, z, much = 1) { graspAt(this.boy, this.boy.pose, s, x, y, z, much); },

  pose() { strike(this.boy); this.boy.mesh.updateWorldMatrix(true, true); },

  /** Where the middle of a hand is, in the land. */
  hand(s, out) {
    const made = this.boy, k = made.size.foreArm;
    return out.set(s * made.hang[0] * k, made.hang[1] * k, made.hang[2] * k)
      .applyMatrix4(made.bones[s > 0 ? 'foreR' : 'foreL'].matrixWorld).applyMatrix4(this.undo);
  },

  /** The ball, in his right hand (after `pose`). */
  holdBall(drop = 0.1) {
    if (!this.ball) return;
    this.hand(1, a);
    this.ball.visible = true;
    this.ball.position.set(a.x, a.y - drop, a.z);
  },

  /** The ball, waiting on the verandah floor beside him. */
  ballWaits() {
    if (!this.ball) return;
    this.ball.visible = true;
    this.ball.position.set(this.spot.x - 0.48, this.floor + 0.1, this.spot.z - 0.12);
  },

  /** On the verandah, at ease, facing out. */
  onVerandah(t) {
    const { x, z } = this.spot;
    this.at(x, z, 0, this.floor);
    stand(this.boy, this.boy.pose, t, 1.3);
  },

  /** In the puddle, at ease, facing the child. */
  inPuddle(t) {
    const { x, z } = this.puddle;
    this.at(x, z, Math.atan2(-x, -z));
    stand(this.boy, this.boy.pose, t, 2.3);
  },

  /** A hand held out past his chest, palm up, to feel for drops: `much` of the way. */
  feelRain(s, t, much) {
    const h = this.boy.size.h;
    this.hold(s, s * h * 0.27, h * (0.68 + 0.012 * Math.sin(t * 2.3)), h * 0.27, much);
  },

  /* ------------------------------------------------------- the lines -- */

  hello(t) {
    this.onVerandah(t);
    wave(this.boy, this.boy.pose, t, during(t, 0.5, 99), 1);
    this.atChild();
    this.pose();
    this.ballWaits();
  },

  /** "Rain, rain, go away": he looks up at the rain coming off the roof and holds a hand out to it; then his head sinks. */
  rainy(t) {
    this.onVerandah(t);
    const { x, z } = this.spot;
    const h = this.boy.size.h;
    const out = during(t, 0.9, 4.6, 0.7);
    this.feelRain(1, t, out);
    // A slow shake of the head as the hand comes back: no playing out there.
    const sad = smooth((t - 4.6) / 0.8);
    this.boy.pose[AT.chest] += 0.1 * sad;
    this.gaze(x + 0.5, this.floor + h * 0.9 + 1.5 * (1 - sad) - 0.9 * sad, z + 1.8, smooth((t - 0.2) / 0.8));
    this.boy.pose[AT.head + 1] += 0.3 * sad * Math.sin((t - 4.6) * 3.2);
    this.pose();
    this.ballWaits();
  },

  /** "Come again another day": his cheek on his hand, the other arm across him, a sigh, his eyes on the rain. Not today. */
  someday(t) {
    this.onVerandah(t);
    const { x, z } = this.spot;
    const h = this.boy.size.h;
    const on = smooth(t / 0.9);
    const p = this.boy.pose;
    p[AT.tilt] += 0.05 * on;
    p[AT.chest] += (0.1 + 0.03 * Math.sin(t * 1.1)) * on;
    this.hold(1, h * 0.065, h * 0.775, h * 0.095, on);
    this.hold(-1, h * 0.1, h * 0.6, h * 0.1, on);
    this.gaze(x + Math.sin(t * 0.5) * 0.7, this.floor + h * 0.55, z + 2.4, 0.9 * on);
    p[AT.head + 2] += -0.3 * on;
    this.pose();
    this.ballWaits();
  },

  /** "Little Johnny wants to play": he holds up his ball and looks at it, then at the child. */
  wantsplay(t) {
    this.onVerandah(t);
    const h = this.boy.size.h;
    const up = smooth((t - 0.3) / 0.8);
    // The ball held up, out to his side and over his shoulder (held in front of him it hid his face from the
    // yard), going up and down as he jiggles it. He rises on his toes with it.
    const jig = Math.sin(t * 5) * up;
    this.hold(1, h * 0.3, h * (0.62 + 0.36 * up) + 0.045 * jig, h * 0.2, 1);
    this.hold(-1, -h * 0.2, h * 0.52, h * 0.16, 0.6 * up);
    if (t < 3.2) { this.gaze(this.spot.x + 0.42, this.floor + h * 1.05, this.spot.z + 0.3, up); } else this.atChild(smooth((t - 3.2) / 0.6));
    this.pose();
    this.holdBall(0.06);
  },

  /** "Rain, rain, go away!": both hands shoo the rain off, and it goes; then a hand held out: no more drops, and up he looks at the sun. */
  goaway(t) {
    this.onVerandah(t);
    const { x, z } = this.spot;
    const h = this.boy.size.h;
    const shoo = during(t, 0.3, 3.6, 0.4);
    wave(this.boy, this.boy.pose, t * 1.2, shoo, 1);
    wave(this.boy, this.boy.pose, t * 1.2 + 0.5, shoo, -1);
    this.feelRain(-1, t, during(t, 4.3, 99, 0.6));
    if (t < 3.8) this.gaze(x, this.floor + h + 1.3, z + 2.2, 0.8);
    else this.gaze(x - 2.4, this.floor + h + 1.7, z + 2.6, smooth((t - 3.8) / 0.6));
    this.pose();
    this.ballWaits();
  },

  /** The sun is out: a jump for joy on the verandah, then down into the yard, round it at a run, and a jump into the puddle. */
  sunout(t) {
    const { lands } = this.data;
    const ran = (t - this.setsOff) * RUN;
    if (ran < 0) {
      this.onVerandah(t);
      // Up goes the ball, twice, as he jumps; between the jumps he looks at the child.
      const first = (t - 0.7) / JUMP, second = (t - 2.0) / JUMP;
      const k = first > 0 && first < 1 ? first : second > 0 && second < 1 ? second : -1;
      if (k >= 0) hop(this.boy, this.boy.pose, k, t, 1.3);
      if (t < 0.7) this.gaze(this.spot.x - 2.4, this.floor + this.boy.size.h + 1.7, this.spot.z + 2.6, 1); else this.atChild(smooth((t - 0.7) / 0.4));
      this.pose();
      this.holdBall();
      return;
    }
    if (ran < this.wayLong) {
      const k = ran / this.wayLong;
      this.way.getPointAt(k, a);
      this.way.getTangentAt(k, b);
      // Down off the verandah in his first two strides.
      this.at(a.x, a.z, Math.atan2(b.x, b.z), 0.02 + (this.floor - 0.02) * (1 - smooth(ran / 0.6)));
      walk(this.boy, this.boy.pose, ran, this.gait, t, 2.3);
      this.pose();
      this.holdBall();
      return;
    }
    // At the puddle's side: a jump into it, landing at `lands`; then he stands in it and looks at the child.
    const k = clamp01((t - (lands - JUMP * 0.6)) / JUMP);
    const from = this.yard, to = this.puddle;
    const s = smooth(clamp01((k - 0.2) / 0.55));
    const x = from.x + (to.x - from.x) * s, z = from.z + (to.z - from.z) * s;
    this.at(x, z, Math.atan2(-x, -z));
    if (k > 0 && k < 1) hop(this.boy, this.boy.pose, k, t, 2.3);
    else stand(this.boy, this.boy.pose, t, 2.3);
    if (k >= 1) this.atChild();
    this.pose();
    this.holdBall();
  },

  /** Out in the yard in the puddle with his ball, happy. */
  together(t) {
    this.inPuddle(t);
    this.atChild(0.8);
    this.pose();
    this.holdBall();
  },

  bye(t) {
    this.inPuddle(t);
    wave(this.boy, this.boy.pose, t, during(t, 0.3, 99), -1);
    this.atChild();
    this.pose();
    this.holdBall();
  },

  /* ------------------------------------------------------------ frames -- */

  tick() {
    if (!this.boy) return;
    const into = stepSeconds();
    const index = Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1));
    const act = this.acts[index] ?? 'hello';
    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();
    this.boy.mesh.visible = false;
    if (this.ball) this.ball.visible = false;
    this[act](into);
  },
});
