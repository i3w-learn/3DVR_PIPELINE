/**
 * The village house of the rhyme "Rain Rain Go Away"
 * (tools/build/rhymerainrain.js), and little Johnny in it.
 *
 *   rainhouse    the front of a Konkan village house, seen across its red
 *                earth yard: lime-washed walls with a band of red oxide at
 *                the foot, a wide low window with its blue shutters open, an
 *                open door, and a roof of clay tiles running down to deep
 *                eaves. Behind the window and the door is the dim room
 *                (walls, floor, ceiling), so it reads as a house and not a
 *                painted front. One mesh, drawn here: nothing downloaded has
 *                a window a boy can stand at.
 *   johnnylife   little Johnny, line by line:
 *                hello    he waves from the window;
 *                rainy    hands on the sill, he looks up at the rain;
 *                someday  chin in his hands, sad: not today;
 *                wantsplay he holds up his ball: he wants to play;
 *                goaway   he waves the rain away (and it goes: the lesson
 *                         stops the rain on this line);
 *                sunout   he runs out of the door into the yard and jumps
 *                         into the puddle with his ball (the splash is the
 *                         lesson's);
 *                together, bye  out in the yard with his ball; he waves.
 *
 * As in treelife.js nothing here remembers anything: each frame asks "second
 * 3 of the step called `sun`: where is Johnny?", so a paused lesson holds
 * still and thirty headsets agree.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, hop, lookAt, stand, walk, wave } from './people-moves.js';
import { AT, graspAt, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));

/** The house's sizes, in metres, in its own space: its front wall along x at z = 0, the room behind it (−z). */
export const HOUSE = {
  wide: 9.6, high: 2.75, deep: 3.6,
  // A low window with no bars across it, a little taller than Johnny and near the middle of the house: with a
  // narrow barred one a metre and more up the wall, only the top of his head showed over the sill, behind iron.
  window: { x: -1.45, sill: 0.56, top: 2.02, wide: 1.8 },
  door: { x: 2.2, wide: 1.0, high: 2.1 },
  eave: 0.95, ridge: 4.3,
};

const box = (w, h, d, x, y, z, color, shade = [0.9, 1.04]) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x + 0, y, z), color, shade, _w: w });

AFRAME.registerComponent('rainhouse', {
  schema: {
    wall: { type: 'color', default: '#ecdcae' },
    band: { type: 'color', default: '#9c3b26' },
    trim: { type: 'color', default: '#2f6fa3' },
    tile: { type: 'color', default: '#a8502e' },
  },

  init() {
    const { wall, band, trim, tile } = this.data;
    const { wide, high, deep, window: win, door, eave, ridge } = HOUSE;
    const parts = [];
    const t = 0.24; // the wall's thickness
    const half = wide / 2;
    const fz = -t / 2; // the middle of the front wall

    // The front wall, as pieces round the window and the door.
    const wl = win.x - win.wide / 2, wr = win.x + win.wide / 2;
    const dl = door.x - door.wide / 2, dr = door.x + door.wide / 2;
    const piece = (x0, x1, y0, y1, color = wall) => parts.push(box(x1 - x0, y1 - y0, t, (x0 + x1) / 2, (y0 + y1) / 2, fz, color));
    piece(-half, wl, 0, high);
    piece(wl, wr, 0, win.sill);
    piece(wl, wr, win.top, high);
    piece(wr, dl, 0, high);
    piece(dl, dr, door.high, high);
    piece(dr, half, 0, high);
    // The band of red oxide at the foot, standing a hair proud of the wall (not across the door).
    const bandHigh = 0.55;
    for (const [x0, x1] of [[-half, dl], [dr, half]]) parts.push(box(x1 - x0, bandHigh, 0.02, (x0 + x1) / 2, bandHigh / 2, 0.012, band, [0.85, 1]));
    // The window: a frame, a sill, and the two shutters swung open against the wall. No bars: Johnny is what is to be seen in it.
    const fw = 0.07;
    parts.push(box(win.wide + fw * 2, fw, 0.1, win.x, win.top + fw / 2, 0.02, trim));
    parts.push(box(win.wide + fw * 2 + 0.1, 0.06, 0.34, win.x, win.sill - 0.03, -0.01, '#d8c99c'));
    for (const s of [-1, 1]) parts.push(box(fw, win.top - win.sill, 0.1, win.x + s * (win.wide / 2 + fw / 2), (win.top + win.sill) / 2, 0.02, trim));
    for (const s of [-1, 1]) {
      const hinge = win.x + s * (win.wide / 2 + fw);
      const sw = win.wide / 2;
      // Open flat against the wall, beside the window.
      parts.push({ geometry: new THREE.BoxGeometry(sw, win.top - win.sill, 0.04), matrix: place(hinge + s * sw / 2, (win.top + win.sill) / 2, 0.06), color: trim, shade: [0.85, 1.05] });
      // Two panels picked out on each shutter.
      for (const k of [0.3, 0.7]) parts.push({ geometry: new THREE.BoxGeometry(sw * 0.7, (win.top - win.sill) * 0.32, 0.012), matrix: place(hinge + s * sw / 2, win.sill + (win.top - win.sill) * k, 0.085), color: '#4a86b8' });
    }
    // The door: its frame, and the door leaf swung open into the room.
    parts.push(box(door.wide + fw * 2, fw, 0.1, door.x, door.high + fw / 2, 0.02, '#6b4a2b'));
    for (const s of [-1, 1]) parts.push(box(fw, door.high, 0.1, door.x + s * (door.wide / 2 + fw / 2), door.high / 2, 0.02, '#6b4a2b'));
    parts.push({ geometry: new THREE.BoxGeometry(door.wide * 0.95, door.high - 0.02, 0.05), matrix: place(dr - 0.05, door.high / 2, -t - door.wide * 0.45, { ry: Math.PI / 2 }), color: '#7a5532', shade: [0.85, 1.05] });
    // A doorstep of stone.
    parts.push(box(door.wide + 0.5, 0.1, 0.45, door.x, 0.05, 0.2, '#8f8678', [0.85, 1]));

    // The room behind: dark walls (Johnny's yellow shirt and his face are to stand out against them), a floor of red oxide, a ceiling of planks.
    const room = '#6f6656';
    parts.push(box(wide, high, t, 0, high / 2, -deep, room, [0.6, 0.9]));
    for (const s of [-1, 1]) parts.push(box(t, high, deep, s * (half - t / 2), high / 2, -deep / 2, room, [0.6, 0.9]));
    parts.push(box(wide, 0.04, deep, 0, 0.02, -deep / 2, '#7d3524', [0.7, 0.9]));
    parts.push(box(wide, 0.06, deep, 0, high - 0.03, -deep / 2, '#6b5236', [0.7, 0.9]));
    // A shelf with a few pots, seen through the window; a calendar by the door.
    parts.push(box(1.4, 0.05, 0.3, win.x, 1.45, -deep + 0.27, '#6b4a2b'));
    for (let i = 0; i < 3; i += 1) parts.push({ geometry: new THREE.CylinderGeometry(0.08, 0.07, 0.16, 10), matrix: place(win.x - 0.45 + i * 0.45, 1.56, -deep + 0.27), color: i === 1 ? '#c9a24a' : '#b0b6bc' });
    parts.push(box(0.4, 0.55, 0.01, door.x - 0.9, 1.5, -deep + 0.13, '#e9e4d6'));
    parts.push(box(0.36, 0.2, 0.012, door.x - 0.9, 1.65, -deep + 0.135, '#c0392b'));

    // The roof: two slopes of clay tiles from the ridge, out over the eaves, ribbed with rows of tiles.
    const front = eave, back = deep + eave * 0.6;
    const ridgeZ = -deep / 2;
    const slopes = [
      { from: [ridgeZ, ridge], to: [front, high - 0.15] },
      { from: [ridgeZ, ridge], to: [-back, high - 0.15] },
    ];
    for (const { from, to } of slopes) {
      const dz = to[0] - from[0], dy = to[1] - from[1];
      const long = Math.hypot(dz, dy);
      const tilt = Math.atan2(dy, dz);
      const midZ = (from[0] + to[0]) / 2, midY = (from[1] + to[1]) / 2;
      parts.push({ geometry: new THREE.BoxGeometry(wide + 0.8, 0.06, long), matrix: place(0, midY, midZ, { rx: -tilt }), color: tile, shade: [0.8, 1.05] });
      // Ribs: a half-round row of tiles every 0.25 m, down the slope.
      const ribs = Math.floor((wide + 0.6) / 0.25);
      for (let i = 0; i <= ribs; i += 1) {
        const x = -(wide + 0.6) / 2 + i * 0.25;
        const shadeTone = i % 3 === 0 ? '#9a4528' : i % 3 === 1 ? '#b0583a' : '#a44e30';
        parts.push({ ...rod([x, from[1] + 0.035, from[0]], [x, to[1] + 0.035, to[0]], 0.05, shadeTone, 5), shade: [0.75, 1.05] });
      }
      // The eave's edge: a wooden fascia board.
      if (to[0] > 0) parts.push(box(wide + 0.8, 0.14, 0.05, 0, to[1] - 0.04, to[0] + 0.02, '#5e3f24'));
    }
    // The ridge, capped.
    parts.push({ ...rod([-(wide + 0.8) / 2, ridge + 0.06, ridgeZ], [(wide + 0.8) / 2, ridge + 0.06, ridgeZ], 0.09, '#8e3f24', 8) });
    // The gable ends, closing the roof's triangles.
    for (const s of [-1, 1]) {
      const shape = new THREE.Shape();
      shape.moveTo(front - 0.2, high - 0.15);
      shape.lineTo(ridgeZ, ridge);
      shape.lineTo(-back + 0.2, high - 0.15);
      shape.closePath();
      const g = new THREE.ShapeGeometry(shape);
      parts.push({ geometry: g, matrix: place(s * (half - 0.01), 0, 0, { ry: -Math.PI / 2 }), color: wall, shade: [0.85, 1] });
    }
    // Wooden posts holding up the deep eave at the corners.
    for (const x of [-half + 0.2, half - 0.2]) parts.push(rod([x, 0, eave - 0.15], [x, high - 0.15, eave - 0.15], 0.07, '#5e3f24', 8));

    const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
    mesh.material.side = THREE.DoubleSide;
    mesh.userData.castShadow = true;
    mesh.userData.receiveShadow = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* -------------------------------------------------------------- johnny */

/**
 * How fast Johnny runs out to play, in metres a second; how tall he is out in the yard; and how tall at the window.
 * He is drawn bigger at the window than he is: there he is nearly five metres from the child and half hidden by
 * the wall, and at his true size he was a speck in it. He comes down to his own size as he runs out to the yard,
 * getting nearer all the while, so nobody sees him change (the stage's trick of a big figure at the back).
 */
const RUN = 2.3;
const TALL = 1.25;
const AT_WINDOW = 1.6;

const a = new THREE.Vector3();

AFRAME.registerComponent('johnnylife', {
  schema: {
    acts: { type: 'string', default: 'hello rainy someday wantsplay goaway sunout together bye' },
    /** Where the house's front wall stands (its middle at the foot), in the land: "x z". */
    house: { type: 'string', default: '0 -5.4' },
    /** Where he stands in the yard after he has run out, facing the child: "x z", and the puddle he jumps into. */
    yard: { type: 'string', default: '0.7 -2.7' },
    puddle: { type: 'string', default: '0.15 -2.35' },
    /** Seconds into the `sunout` step at which his feet land in the puddle (the lesson's splash is timed to it). */
    lands: { type: 'number', default: 4.4 },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    const xz = (text) => text.trim().split(/\s+/).map(Number);
    const [hx, hz] = xz(this.data.house);
    this.house = { x: hx, z: hz };
    const [yx, yz] = xz(this.data.yard);
    this.yard = { x: yx, z: yz };
    const [px, pz] = xz(this.data.puddle);
    this.puddle = { x: px, z: pz };
    // At the window: right up to it, facing out (towards +z).
    this.window = { x: hx + HOUSE.window.x, z: hz - 0.4 };
    // The way out: across the room behind the wall, out of the door, into the yard.
    const inside = { x: hx + HOUSE.door.x - 0.1, z: hz - 1.1 };
    const step = { x: hx + HOUSE.door.x, z: hz + 0.55 };
    this.way = [this.window, { x: this.window.x + 0.4, z: hz - 1.1 }, inside, step, this.yard];
    this.wayLong = this.way.slice(1).reduce((sum, q, i) => sum + Math.hypot(q.x - this.way[i].x, q.z - this.way[i].z), 0);
    /** How many times his yard size he is drawn this frame. */
    this.grow = 1;
    this.root = new THREE.Group();
    this.undo = new THREE.Matrix4();
    this.el.setObject3D('life', this.root);

    const loader = new THREE.GLTFLoader();
    const draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) loader.setDRACOLoader(draco);
    loader.load('assets/models/realredball.glb', (gltf) => {
      if (this.left) return;
      this.ball = gltf.scene;
      // Measured and set to a child's play ball, about 0.22 m across.
      const size = new THREE.Box3().setFromObject(this.ball).getSize(new THREE.Vector3());
      this.ballSize = 0.22 / Math.max(size.x, size.y, size.z, 0.01);
      this.ball.scale.setScalar(this.ballSize);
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
    made.mesh.scale.setScalar(this.grow);
    return made;
  },

  /** Turn his head to a place in the land. */
  gaze(x, y, z, much = 1) {
    const made = this.boy, p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + (made.size.h * 0.9 + p[AT.y]) * this.grow), much);
  },

  atChild(much = 1) { this.gaze(0, 1.2, 0, much); },

  /** A hand at a place in the land. */
  reach(s, x, y, z, much = 1) {
    const made = this.boy, p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    // (His own metres: a place in the land is that much nearer to a figure drawn bigger.)
    const g = this.grow;
    graspAt(made, p, s, (dx * Math.cos(facing) - dz * Math.sin(facing)) / g, (y - at.y) / g, (dx * Math.sin(facing) + dz * Math.cos(facing)) / g, much);
  },

  pose() { strike(this.boy); this.boy.mesh.updateWorldMatrix(true, true); },

  /** Where the middle of a hand is, in the land. */
  hand(s, out) {
    const made = this.boy, k = made.size.foreArm;
    return out.set(s * made.hang[0] * k, made.hang[1] * k, made.hang[2] * k)
      .applyMatrix4(made.bones[s > 0 ? 'foreR' : 'foreL'].matrixWorld).applyMatrix4(this.undo);
  },

  /** The ball, in his right hand (after `pose`). */
  holdBall(drop = 0.06) {
    if (!this.ball) return;
    this.hand(1, a);
    this.ball.visible = true;
    this.ball.scale.setScalar(this.ballSize * this.grow);
    this.ball.position.set(a.x, a.y - drop * this.grow, a.z);
  },

  /** At the window, at ease. */
  atWindow(t) {
    const { x, z } = this.window;
    this.grow = AT_WINDOW / TALL;
    this.at(x, z, 0);
    stand(this.boy, this.boy.pose, t, 1.3);
  },

  /** Sill: where his hands rest. */
  sill(s) { const { x, z } = this.window; return { x: x + s * 0.22, y: HOUSE.window.sill + 0.04, z: z + 0.34 }; },

  /** In the yard, at ease, facing the child. */
  inYard(t) {
    const { x, z } = this.yard;
    this.at(x, z, Math.atan2(-x, -z));
    stand(this.boy, this.boy.pose, t, 2.3);
  },

  /** Running along his way out, `gone` metres from the window: answers where he is, or null once in the yard. */
  runOut(gone, t) {
    let left = gone;
    for (let i = 0; i < this.way.length - 1; i += 1) {
      const p = this.way[i], q = this.way[i + 1];
      const long = Math.hypot(q.x - p.x, q.z - p.z);
      if (left <= long) {
        const k = left / long;
        this.grow = AT_WINDOW / TALL + (1 - AT_WINDOW / TALL) * smooth(gone / this.wayLong);
        this.at(p.x + (q.x - p.x) * k, p.z + (q.z - p.z) * k, Math.atan2(q.x - p.x, q.z - p.z));
        walk(this.boy, this.boy.pose, gone, this.gait, t, 2.3);
        return true;
      }
      left -= long;
    }
    return false;
  },

  /* ------------------------------------------------------- the lines -- */

  hello(t) {
    this.atWindow(t);
    wave(this.boy, this.boy.pose, t, during(t, 0.5, 99), 1);
    this.atChild();
    this.pose();
  },

  /** "Rain, rain, go away": hands on the sill, he looks up at the rain. */
  rainy(t) {
    this.atWindow(t);
    const on = smooth(t / 0.7);
    for (const s of [1, -1]) { const p = this.sill(s); this.reach(s, p.x, p.y, p.z, on); }
    this.gaze(this.window.x + 0.4, 3.6, this.window.z + 3, smooth((t - 0.3) / 0.8));
    this.pose();
  },

  /** "Come again another day": chin in his hands, elbows on the sill. Not today. */
  someday(t) {
    this.atWindow(t);
    const on = smooth(t / 0.8);
    const { x, z } = this.window;
    const chin = this.boy.size.h * this.grow * 0.84;
    for (const s of [1, -1]) this.reach(s, x + s * 0.07, chin, z + 0.2, on);
    this.boy.pose[AT.lean] += 0.12 * on;
    this.gaze(x + Math.sin(t * 0.4) * 0.8, 1.0, z + 4, 0.8);
    this.pose();
  },

  /** "Little Johnny wants to play": he holds up his ball and looks at it, then at the child. */
  wantsplay(t) {
    this.atWindow(t);
    const { x, z } = this.window;
    const up = smooth((t - 0.4) / 0.8);
    const h = this.boy.size.h * this.grow;
    // The ball held up in the window, out to his side and over his shoulder (held in front of him it hid his face
    // from the yard), going up and down a little as he jiggles it.
    this.reach(1, x + 0.42, h * (0.72 + 0.3 * up) + 0.04 * Math.sin(t * 5) * up, z + 0.3, 1);
    const sill = this.sill(-1);
    this.reach(-1, sill.x, sill.y, sill.z, smooth(t / 0.6));
    if (t < 3.4) this.gaze(x + 0.42, h * 1.02, z + 0.3, up); else this.atChild(smooth((t - 3.4) / 0.6));
    this.pose();
    this.holdBall();
  },

  /** "Rain, rain, go away!": both hands shoo the rain off, and it goes; he looks up as the sun comes. */
  goaway(t) {
    this.atWindow(t);
    const shoo = during(t, 0.3, 3.4, 0.4);
    wave(this.boy, this.boy.pose, t * 1.2, shoo, 1);
    wave(this.boy, this.boy.pose, t * 1.2 + 0.5, shoo, -1);
    if (t < 3.6) this.gaze(this.window.x, 3.2, this.window.z + 3.5, 0.7);
    else this.gaze(this.window.x - 2, 4.5, this.window.z + 4, smooth((t - 3.6) / 0.6));
    this.pose();
  },

  /** The sun is out: away from the window, out of the door, into the yard, and a jump into the puddle. */
  sunout(t) {
    const start = 0.6;
    const ran = Math.max(0, t - start) * RUN;
    if (t < start) {
      this.atWindow(t);
      this.atChild(0.5);
      this.pose();
      return;
    }
    if (this.runOut(ran, t)) {
      this.pose();
      this.holdBall(0.1);
      return;
    }
    // In the yard: a look at the child, then a jump into the puddle beside him, landing at `lands`.
    const { lands } = this.data;
    const jump = 0.9; // seconds the jump takes, take-off to standing
    const k = clamp01((t - (lands - jump * 0.6)) / jump);
    const from = this.yard, to = this.puddle;
    const s = smooth(clamp01((k - 0.2) / 0.55));
    const x = from.x + (to.x - from.x) * s, z = from.z + (to.z - from.z) * s;
    this.at(x, z, Math.atan2(-x, -z));
    if (k > 0 && k < 1) hop(this.boy, this.boy.pose, k, t, 2.3);
    else stand(this.boy, this.boy.pose, t, 2.3);
    if (k >= 1) this.atChild();
    this.pose();
    this.holdBall(0.1);
  },

  /** Out in the yard by the puddle with his ball, happy, bouncing it a little. */
  together(t) {
    const { x, z } = this.puddle;
    this.at(x, z, Math.atan2(-x, -z));
    stand(this.boy, this.boy.pose, t, 2.3);
    this.atChild(0.8);
    this.pose();
    this.holdBall(0.1);
  },

  bye(t) {
    const { x, z } = this.puddle;
    this.at(x, z, Math.atan2(-x, -z));
    stand(this.boy, this.boy.pose, t, 2.3);
    wave(this.boy, this.boy.pose, t, during(t, 0.3, 99), -1);
    this.atChild();
    this.pose();
    this.holdBall(0.1);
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
    this.grow = 1;
    this[act](into);
  },
});
