/**
 * Station Road alive: the girl who walks the road with the child, what
 * happens at each place, and the few things the road needs that no model
 * has.
 *
 * At each stop of the "places around us" lesson (tools/build/places.js),
 * as the voice says what the place is for:
 *   hello     the girl waves at the child;
 *   hospital  an ambulance comes down the road, its lamp flashing, and stops
 *             at the hospital; the girl watches it come;
 *   police    she waves to the policeman at the gate;
 *   post      she puts a letter in the red post box;
 *   bank      a woman walks up the steps and in at the bank's door;
 *   school    two children in uniform go in at the school gate;
 *   temple    the girl joins her hands at the temple steps;
 *   park      she goes in at the park gate and has a swing;
 *   station   a train comes in along the platform and stops; she waves;
 *   bye       she waves goodbye.
 *
 * Between stops she walks on to the next place while the child does, so she
 * is there when they arrive. What a step shows starts when the child has
 * arrived (the land has stopped sliding), not when the step began, because
 * the voice waits for that too (lesson-sync.js).
 *
 * Drawn here because nothing downloaded has them: the platform, the red
 * cross sign, the station's name board, the letter, the swing, and the
 * flashing lamp on the ambulance.
 *
 * As in treelife.js, nothing here remembers anything from frame to frame:
 * every frame asks "second 3 after arriving at the bank: where is
 * everyone?", so a paused lesson holds still and thirty headsets agree.
 *
 * Where everything stands is places-plan.js; `acts` is what happens on each
 * step, in step order.
 */

import { ACTS, AMBULANCE, BANKER, CROSS, LINE, PARK, PLATFORM, POLICEMAN, POSTBOX, PUPILS, STOPS, TRAIN, facingOf, outFrom } from './places-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, lookAt, sit, stand, walk, wave } from './people-moves.js';
import { AT, graspAt, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));

/** How fast the girl walks on to the next place, in metres a second: a little quicker than the child, so she is there first. */
const PACE = 2.0;
/** How tall the people are, in metres. */
const TALL = { girl: 1.12, pupil: 1.1, woman: 1.55 };

/** Which way each model's nose points, as a turn from +z (radians): the ambulance and the train. */
const NOSE = { realambulance: 0, realeleloco: 0, reallhbcoach: 0 };

const a = new THREE.Vector3();

/** A thing made of plain colours, as one mesh. */
function thing(parts, { shadow = true, visible = false } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = !shadow;
  mesh.visible = visible;
  return mesh;
}

/** How far a vehicle is from where it stops, `t` seconds after the child arrives: at its speed, then braking evenly to a stop at `arrive`. */
function behind(t, { arrive, speed, brake }) {
  const brakeFor = speed / brake;
  const begins = arrive - brakeFor;
  if (t >= arrive) return 0;
  if (t >= begins) return 0.5 * brake * (arrive - t) ** 2;
  return 0.5 * brake * brakeFor ** 2 + speed * (begins - t);
}

/** A picture to hang on a board: lines of writing, black on yellow, as an Indian station's name board is. */
function boardPicture(lines) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 384;
  const c = canvas.getContext('2d');
  c.fillStyle = '#f2c21b';
  c.fillRect(0, 0, 1024, 384);
  c.strokeStyle = '#1b1b1b'; c.lineWidth = 14;
  c.strokeRect(14, 14, 996, 356);
  c.fillStyle = '#141414';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  lines.forEach((text, i) => {
    c.font = `bold ${i === 0 ? 150 : 120}px "Noto Sans Devanagari", "Kohinoor Devanagari", "Mukta", sans-serif`;
    c.fillText(text, 512, 112 + i * 168);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** The platform: a long raised floor of stone with a yellow line along its edge, and its face to the road. */
function platform() {
  const { front, back, left, right, high } = PLATFORM;
  const wide = right - left, deep = front - back, x = (left + right) / 2, z = (front + back) / 2;
  const parts = [
    { geometry: new THREE.BoxGeometry(wide, high, deep), matrix: place(x, high / 2, z), color: '#a99d8b', shade: [0.82, 1.04] },
    // The top, a little lighter: swept floor.
    { geometry: new THREE.BoxGeometry(wide, 0.02, deep - 0.05), matrix: place(x, high + 0.01, z), color: '#c3b8a6' },
    // The yellow line along both edges, where nobody may stand.
    { geometry: new THREE.BoxGeometry(wide, 0.025, 0.28), matrix: place(x, high + 0.015, back + 0.5), color: '#e8b81e' },
    { geometry: new THREE.BoxGeometry(wide, 0.025, 0.28), matrix: place(x, high + 0.015, front - 0.5), color: '#e8b81e' },
    // A coping of darker stone round its front and back edges.
    { geometry: new THREE.BoxGeometry(wide, 0.1, 0.3), matrix: place(x, high - 0.05, front - 0.1), color: '#8a7f70' },
    { geometry: new THREE.BoxGeometry(wide, 0.1, 0.3), matrix: place(x, high - 0.05, back + 0.1), color: '#8a7f70' },
  ];
  // Steps up to it from the road, in the middle.
  for (let i = 0; i < 4; i += 1) {
    const rise = high * (i + 1) / 4;
    parts.push({ geometry: new THREE.BoxGeometry(4.2, rise, 0.34), matrix: place(STOPS.station.stand[0], rise / 2, front + 0.34 * (4 - i) - 0.17), color: '#b4a894', shade: [0.85, 1.04] });
  }
  return thing(parts, { visible: true });
}

/** The red cross sign on its two posts, at the hospital's forecourt. */
function crossSign() {
  const { x, z, turn } = CROSS;
  const group = new THREE.Group();
  const s = 1.1, up = 2.3;
  const parts = [
    rod([-s * 0.42, 0, 0], [-s * 0.42, up, 0], 0.045, '#8a8f95', 8),
    rod([s * 0.42, 0, 0], [s * 0.42, up, 0], 0.045, '#8a8f95', 8),
    { geometry: new THREE.BoxGeometry(s, s, 0.06), matrix: place(0, up + s * 0.35, 0), color: '#f7f7f4' },
    // The cross, on both faces of the board.
    { geometry: new THREE.BoxGeometry(s * 0.62, s * 0.2, 0.08), matrix: place(0, up + s * 0.35, 0), color: '#d0201f' },
    { geometry: new THREE.BoxGeometry(s * 0.2, s * 0.62, 0.08), matrix: place(0, up + s * 0.35, 0), color: '#d0201f' },
  ];
  const mesh = thing(parts, { visible: true });
  group.add(mesh);
  group.position.set(x, 0, z);
  group.rotation.y = turn;
  return group;
}

/** The station's name board on the platform: two posts and a yellow board, written on both faces. */
function stationBoard() {
  const group = new THREE.Group();
  const w = 2.6, h = 0.98, up = 1.7;
  group.add(thing([
    rod([-w * 0.42, 0, 0], [-w * 0.42, up + h, 0], 0.05, '#1d1d1d', 8),
    rod([w * 0.42, 0, 0], [w * 0.42, up + h, 0], 0.05, '#1d1d1d', 8),
  ], { visible: true }));
  const material = new THREE.MeshStandardMaterial({ map: boardPicture(['स्टेशन', 'STATION']), roughness: 0.8 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), material);
  board.position.set(0, up + h / 2, 0.06);
  board.userData.castShadow = true;
  group.add(board);
  group.position.set(STOPS.station.stand[0] + 6.2, PLATFORM.high, PLATFORM.front - 1.4);
  group.rotation.y = -0.25;
  return group;
}

/** A letter: a white envelope with a red stamp. */
function letter() {
  return thing([
    { geometry: new THREE.BoxGeometry(0.2, 0.12, 0.008), matrix: place(0, 0, 0), color: '#f6f3ea' },
    { geometry: new THREE.BoxGeometry(0.035, 0.04, 0.01), matrix: place(0.07, 0.03, 0.001), color: '#c8202a' },
  ]);
}

/** The swing's frame: two legs each end and a bar across the top, in the park's own turn; and its seat, hung on a pivot. */
function swingFrame() {
  const { x, z, turn, high } = PARK.swing;
  const group = new THREE.Group();
  const half = 0.9, spread = 0.9;
  const parts = [];
  for (const sx of [-1, 1]) {
    parts.push(rod([sx * half, high, 0], [sx * (half + 0.15), 0, -spread], 0.05, '#2f6fb0', 8));
    parts.push(rod([sx * half, high, 0], [sx * (half + 0.15), 0, spread], 0.05, '#2f6fb0', 8));
  }
  parts.push(rod([-half - 0.1, high, 0], [half + 0.1, high, 0], 0.055, '#2f6fb0', 8));
  group.add(thing(parts, { visible: true }));
  // The seat on its two chains, hung from a pivot on the bar so it can swing.
  const pivot = new THREE.Group();
  pivot.position.set(0, high, 0);
  const drop = high - 0.48;
  pivot.add(thing([
    rod([-0.24, 0, 0], [-0.24, -drop, 0], 0.012, '#5f5548', 5),
    rod([0.24, 0, 0], [0.24, -drop, 0], 0.012, '#5f5548', 5),
    { geometry: new THREE.BoxGeometry(0.58, 0.05, 0.26), matrix: place(0, -drop, 0), color: '#d4402f' },
  ], { visible: true }));
  group.add(pivot);
  group.position.set(x, 0, z);
  // The frame stands square to the way the seat swings: the bar across it.
  group.rotation.y = turn;
  return { group, pivot, drop };
}

AFRAME.registerComponent('placeslife', {
  schema: {
    /** What happens on each step, in step order (the methods of that name below). */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.step = -1;
    this.arrived = null;

    const root = new THREE.Group();
    this.root = root;
    this.undo = new THREE.Matrix4();
    root.add(platform(), crossSign(), stationBoard());
    this.swing = swingFrame();
    root.add(this.swing.group);
    this.letter = letter();
    root.add(this.letter);

    // The ambulance's lamp: red and blue, lit by turns while it comes.
    this.lamps = ['#ff2a1a', '#2a6bff'].map((color) => {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.2), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0 }));
      lamp.userData.castShadow = false;
      return lamp;
    });
    this.el.setObject3D('life', root);

    // The vehicles: models, fetched once.
    this.models = {};
    const loader = new THREE.GLTFLoader();
    const draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) loader.setDRACOLoader(draco);
    const fetchOne = (name, model) => loader.load(`assets/models/${model}.glb`, (gltf) => {
      if (this.left) return;
      const holder = new THREE.Group();
      const scene = gltf.scene;
      scene.rotation.y = -NOSE[model];
      scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
      holder.add(scene);
      holder.visible = false;
      root.add(holder);
      this.models[name] = holder;
      if (name === 'ambulance') this.lamps.forEach((lamp, i) => { lamp.position.set(i ? 0.22 : -0.22, 2.55, 0.6); holder.add(lamp); });
    }, undefined, (error) => console.warn(`[placeslife] no ${model}: ${error?.message ?? error}`));
    fetchOne('ambulance', 'realambulance');
    fetchOne('engine', 'realeleloco');
    fetchOne('coach1', 'reallhbcoach');
    fetchOne('coach2', 'reallhbcoach');

    fetchModels(this.el.sceneEl, ['girl', 'boy', 'woman']).then((models) => {
      if (this.left) return;
      this.people = {
        girl: person(models, { kind: 'girl', height: TALL.girl, tone: 2, own: { top: '#e8590c', bottom: '#2a7a8c' }, wear: { top: '#e8590c', bottom: '#2a7a8c' } }, true),
        woman: person(models, { kind: 'woman', height: TALL.woman, tone: 3, own: {}, wear: { top: '#2e7d32', bottom: '#f2c84b' } }, true),
        pupil1: person(models, { kind: 'boy', height: TALL.pupil, tone: 1 }, true),
        pupil2: person(models, { kind: 'girl', height: TALL.pupil, tone: 0 }, true),
      };
      for (const made of Object.values(this.people)) {
        made.gait = gaitOf(made, { bounce: 0.4 });
        made.mesh.rotation.order = 'YXZ';
        root.add(made.mesh);
      }
      // Said again, so the shadows are set on the people who have just arrived.
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    for (const made of Object.values(this.people ?? {})) made.free();
    this.root.traverse((object) => {
      if (!object.isMesh || object.isSkinnedMesh) return;
      object.geometry?.dispose();
      if (object.material && object.material !== flatMaterial()) object.material.dispose?.();
    });
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ helpers -- */

  /** Somebody standing at a place, facing a way (0 is towards where the child started). */
  at(who, x, z, facing, y = 0.02) {
    const made = this.people[who];
    made.mesh.visible = true;
    made.mesh.position.set(x, y, z);
    made.mesh.rotation.set(0, facing, 0);
    return made;
  },

  idle(who, t) { const made = this.people[who]; return stand(made, made.pose, t, 2.1); },

  /** Turn somebody's head to a place on the road: `y` is how high. */
  gaze(who, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + made.size.h * 0.9 + p[AT.y]), much);
  },

  /** Look at the child watching (where they stand for this stop). */
  atChild(who, act, much = 1) {
    const [x, z] = STOPS[act].stand;
    this.gaze(who, x, 1.15, z, much);
  },

  /** Put a hand at a place on the road. */
  reach(who, s, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(made, p, s, dx * Math.cos(facing) - dz * Math.sin(facing), y - at.y, dx * Math.sin(facing) + dz * Math.cos(facing), much);
  },

  /** A place in front of somebody: `ahead` metres before them, `across` to their +x side, `y` up. */
  infront(who, ahead, across, y) {
    const { position, rotation } = this.people[who].mesh, f = rotation.y;
    return { x: position.x + Math.sin(f) * ahead + Math.cos(f) * across, y, z: position.z + Math.cos(f) * ahead - Math.sin(f) * across };
  },

  /** Put somebody in their pose, and work out where that leaves their bones. */
  pose(who) {
    const made = this.people[who];
    strike(made);
    made.mesh.updateWorldMatrix(true, true);
  },

  /** Where the middle of a hand is, on the road. */
  hand(who, s, out) {
    const made = this.people[who], k = made.size.foreArm;
    return out.set(s * made.hang[0] * k, made.hang[1] * k, made.hang[2] * k)
      .applyMatrix4(made.bones[s > 0 ? 'foreR' : 'foreL'].matrixWorld).applyMatrix4(this.undo);
  },

  /**
   * Somebody walking a line of points, `into` seconds after setting off at
   * `pace`: answers how far along they are (0 to 1), and leaves them posed.
   * `rise` lifts them as they go (up a step).
   */
  walkLine(who, points, into, pace = 1.3, rise = null) {
    const made = this.people[who];
    const lengths = [];
    let total = 0;
    for (let i = 1; i < points.length; i += 1) { const l = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]); lengths.push(l); total += l; }
    const gone = Math.min(total, Math.max(0, into) * pace);
    let left = gone, i = 0;
    while (i < lengths.length - 1 && left > lengths[i]) { left -= lengths[i]; i += 1; }
    const [x0, z0] = points[i], [x1, z1] = points[i + 1];
    const k = lengths[i] > 0 ? Math.min(1, left / lengths[i]) : 1;
    const x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k;
    this.at(who, x, z, Math.atan2(x1 - x0, z1 - z0), 0.02 + (rise ? rise(x, z) : 0));
    if (gone < total) walk(made, made.pose, gone, made.gait, into, 3.1);
    else stand(made, made.pose, into, 1.4);
    this.pose(who);
    return total > 0 ? gone / total : 1;
  },

  /** A vehicle model, shown at a place, nose turned to `facing`. */
  show(name, x, y, z, facing = 0) {
    const model = this.models[name];
    if (!model) return null;
    model.visible = true;
    model.position.set(x, y, z);
    model.rotation.set(0, facing, 0);
    return model;
  },

  /** The girl walking from the last stop's spot to this one's: answers whether she is there. */
  walkOn(act, into) {
    const i = ACTS.indexOf(act);
    const to = STOPS[act].girl, from = i > 0 ? STOPS[ACTS[i - 1]].girl : to;
    const long = Math.hypot(to.x - from.x, to.z - from.z);
    const gone = Math.min(long, Math.max(0, into) * PACE);
    if (long < 0.05 || gone >= long) return true;
    const k = gone / long;
    const made = this.at('girl', from.x + (to.x - from.x) * k, from.z + (to.z - from.z) * k, Math.atan2(to.x - from.x, to.z - from.z));
    walk(made, made.pose, gone, made.gait, into, 2.1);
    this.pose('girl');
    return false;
  },

  /** The girl standing at this stop's spot, at ease. */
  place(act, t) {
    const { x, z, facing } = STOPS[act].girl;
    this.at('girl', x, z, facing);
    this.idle('girl', t);
  },

  /** The ambulance where it is `t` seconds after the child arrives at the hospital, its lamp flashing until it has stopped a while. */
  ambulance(t) {
    const back = behind(t, AMBULANCE);
    // It comes down the middle of the road, and draws in to the kerb as it slows.
    const k = smooth(1 - back / 18);
    const model = this.show('ambulance', AMBULANCE.x * k + 0.8 * (1 - k), 0, AMBULANCE.z - back, 0.12 * Math.sin(Math.PI * clamp01((18 - back) / 18)) * (back > 0 ? -1 : 0));
    const flashing = t < AMBULANCE.arrive + 3.5;
    this.lamps.forEach((lamp, i) => { lamp.material.emissiveIntensity = flashing && Math.floor(t * 4) % 2 === i ? 3 : 0.15; });
    return model;
  },

  /** The train where it is `t` seconds after the child arrives at the station: an engine and two coaches, coming in from the right and stopping. */
  train(t) {
    const x = TRAIN.stopX + behind(t, TRAIN);
    const z = LINE.z, y = TRAIN.y;
    const engine = this.models.engine, coach = this.models.coach1;
    if (!engine || !coach) return;
    // Lengths along the line, measured off the models once they are in.
    this.lengths ??= {
      engine: new THREE.Box3().setFromObject(engine.children[0]).getSize(new THREE.Vector3()).z,
      coach: new THREE.Box3().setFromObject(coach.children[0]).getSize(new THREE.Vector3()).z,
    };
    const { engine: le, coach: lc } = this.lengths;
    const gap = 0.6;
    // Running towards -x: the front of the engine is at `x`.
    this.show('engine', x + le / 2, y, z, -Math.PI / 2);
    this.show('coach1', x + le + gap + lc / 2, y, z, -Math.PI / 2);
    this.show('coach2', x + le + gap * 2 + lc * 1.5, y, z, -Math.PI / 2);
  },

  /* ------------------------------------------------------- the stops -- */

  /** "Hello kids!": the girl waves at the child. */
  hello(t) {
    this.place('hello', t);
    wave(this.people.girl, this.people.girl.pose, t, during(t, 0.3, 99), 1);
    this.atChild('girl', 'hello');
    this.pose('girl');
  },

  /** "…Here comes an ambulance!": it comes down the road, lamp flashing, and stops at the hospital; she turns to watch it. */
  hospital(t) {
    this.place('hospital', t);
    this.ambulance(t);
    const back = behind(t, AMBULANCE);
    if (t < 1.4) this.atChild('girl', 'hospital', 0.7);
    else this.gaze('girl', AMBULANCE.x, 1.2, AMBULANCE.z - back, smooth((t - 1.4) / 0.6));
    // She points at it once it has stopped.
    const point = during(t, AMBULANCE.arrive + 0.3, AMBULANCE.arrive + 3.8, 0.5);
    this.reach('girl', 1, AMBULANCE.x + 0.3, 1.2, AMBULANCE.z + 1.2, point * 0.9);
    this.pose('girl');
  },

  /** "…The police keep us safe.": she waves to the policeman at the gate. */
  police(t) {
    this.place('police', t);
    const girl = this.people.girl;
    this.gaze('girl', POLICEMAN.x, 1.6, POLICEMAN.z, 1 - during(t, 5.2, 99, 0.5));
    if (t > 5.2) this.atChild('girl', 'police', smooth((t - 5.2) / 0.6));
    wave(girl, girl.pose, t, during(t, 1.2, 4.6, 0.4), 1);
    this.pose('girl');
  },

  /** "…We post our letters here.": the letter in her hand, up to the slot, and in. */
  post(t) {
    this.place('post', t);
    const slot = { x: POSTBOX.x + Math.sin(POSTBOX.turn) * 0.27, y: POSTBOX.slot, z: POSTBOX.z + Math.cos(POSTBOX.turn) * 0.27 };
    const lift = smooth((t - 1.0) / 1.2);
    const low = this.infront('girl', 0.25, 0.12, 0.62);
    const posted = 3.0;
    this.gaze('girl', slot.x, slot.y, slot.z, t < 4.4 ? 1 : 1 - smooth((t - 4.4) / 0.5));
    if (t > 4.4) this.atChild('girl', 'post', smooth((t - 4.4) / 0.6));
    const reachK = t < posted + 0.4 ? 1 : 1 - smooth((t - posted - 0.4) / 0.6);
    this.reach('girl', 1, low.x + (slot.x - low.x) * lift, low.y + (slot.y - low.y) * lift, low.z + (slot.z - low.z) * lift, reachK);
    this.pose('girl');
    if (t < posted) {
      this.hand('girl', 1, a);
      this.letter.visible = true;
      this.letter.position.copy(a);
      this.letter.rotation.set(0, POSTBOX.turn, 0);
    } else if (t < posted + 0.5) {
      // Into the slot: slides in and is gone.
      const k = (t - posted) / 0.5;
      this.letter.visible = true;
      this.letter.position.set(slot.x - Math.sin(POSTBOX.turn) * 0.2 * k, slot.y, slot.z - Math.cos(POSTBOX.turn) * 0.2 * k);
      this.letter.rotation.set(0, POSTBOX.turn, 0);
    }
  },

  /** "…We keep our money safe in a bank.": a woman walks up to the bank's door and in. */
  bank(t) {
    this.place('bank', t);
    const door = outFrom('bank', 1.6), inside = outFrom('bank', -1.6);
    const steps = outFrom('bank', 0.25);
    const rise = (x, z) => {
      // Up the plinth's step as she reaches the front.
      const [fx, fz] = outFrom('bank', 0);
      const f = facingOf('bank');
      const out = (x - fx) * Math.sin(f) + (z - fz) * Math.cos(f);
      return 0.4 * smooth((0.35 - out) / 0.3);
    };
    const gone = this.walkLine('woman', [BANKER.from, door, steps, inside], t - 0.6, 1.1, rise);
    if (gone >= 0.98) this.people.woman.mesh.visible = false;
    this.gaze('girl', door[0], 1.3, door[1], 1 - during(t, 6.4, 99, 0.5));
    if (t > 6.4) this.atChild('girl', 'bank', smooth((t - 6.4) / 0.6));
    this.pose('girl');
  },

  /** "…Children go to school to learn and play.": two children in uniform go in at the gate; the girl waves to them. */
  school(t) {
    this.place('school', t);
    const [gx, gz] = PUPILS.gate;
    const yard = outFrom('school', 2.2), door = outFrom('school', -1.2);
    const rise = (x, z) => {
      const [fx, fz] = outFrom('school', 0);
      const f = facingOf('school');
      return 0.4 * smooth((0.35 - ((x - fx) * Math.sin(f) + (z - fz) * Math.cos(f))) / 0.3);
    };
    ['pupil1', 'pupil2'].forEach((who, i) => {
      const [fx, fz] = PUPILS.from[i];
      const side = (i ? -0.35 : 0.35);
      const gone = this.walkLine(who, [[fx, fz], [gx, gz + side], [yard[0], yard[1] + side], [door[0], door[1] + side]], t - 0.3 - i * 0.6, 1.15, rise);
      if (gone >= 0.99) this.people[who].mesh.visible = false;
    });
    const girl = this.people.girl;
    this.gaze('girl', gx, 1.0, gz, 1 - during(t, 6.0, 99, 0.5));
    wave(girl, girl.pose, t, during(t, 2.0, 5.0, 0.4), 1);
    this.pose('girl');
  },

  /** "…People go to a temple to pray.": at the steps, she joins her hands and bows her head. */
  temple(t) {
    this.place('temple', t);
    const h = this.people.girl.size.h;
    const join = smooth((t - 1.0) / 0.8);
    for (const s of [1, -1]) {
      const p = this.infront('girl', 0.16, s * 0.015, h * 0.66);
      const low = this.infront('girl', 0.08, s * 0.16, h * 0.45);
      this.reach('girl', s, low.x + (p.x - low.x) * join, low.y + (p.y - low.y) * join, low.z + (p.z - low.z) * join, join);
    }
    // Head bowed a little, then up.
    const [tx, tz] = outFrom('temple', -1.0);
    this.gaze('girl', tx, 1.0 - 0.6 * during(t, 2.0, 4.5, 0.5), tz, 1);
    this.pose('girl');
  },

  /** "…We play on the swing and the slide in the park.": in at the gate, to the swing, and swinging. */
  park(t) {
    const { x, z, turn } = PARK.swing;
    const seat = [x + Math.sin(turn) * 0.75, z + Math.cos(turn) * 0.75];
    const from = [STOPS.park.girl.x, STOPS.park.girl.z];
    const sits = 2.6;
    if (t < sits) {
      this.walkLine('girl', [from, seat], t, 1.5);
      return;
    }
    // On the seat, facing out of the swing; it swings her forward and back.
    const u = t - sits;
    const swingAngle = 0.42 * smooth(u / 2.5) * Math.sin(u * 2.3);
    this.swing.pivot.rotation.x = swingAngle;
    const drop = this.swing.drop;
    const made = this.people.girl;
    made.mesh.visible = true;
    const along = -Math.sin(swingAngle) * drop;
    const down = PARK.swing.high - Math.cos(swingAngle) * drop;
    made.mesh.position.set(x + Math.sin(turn) * along, down + 0.03, z + Math.cos(turn) * along);
    made.mesh.rotation.set(swingAngle * 0.8, turn, 0);
    sit(made, made.pose, t, 1.3);
    // Hands on the chains.
    this.pose('girl');
  },

  /** "…Here comes the train!": it comes in along the platform and stops; she waves to it. */
  station(t) {
    this.place('station', t);
    this.train(t);
    const girl = this.people.girl;
    const x = TRAIN.stopX + behind(t, TRAIN);
    this.gaze('girl', Math.min(40, x + 6), 2.0, LINE.z, smooth((t - 0.8) / 0.6));
    wave(girl, girl.pose, t, during(t, TRAIN.arrive - 2.5, TRAIN.arrive + 2.5, 0.4), 1);
    this.pose('girl');
  },

  /** "…These are the places around us!": she waves goodbye, the train standing behind her. */
  bye(t) {
    this.place('bye', t);
    this.train(99);
    wave(this.people.girl, this.people.girl.pose, t, during(t, 0.3, 99), 1);
    this.atChild('girl', 'bye');
    this.pose('girl');
  },

  /* ------------------------------------------------------------ frames -- */

  tick() {
    if (!this.people) return;
    const into = stepSeconds();
    const index = Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1));
    const act = this.acts[index] ?? 'hello';
    if (index !== this.step || into < (this.since ?? 0)) { this.step = index; this.arrived = null; }
    this.since = into;
    // The step's own time starts when the child has got there (the land has stopped sliding).
    const travel = this.el.sceneEl.querySelector('[travel]')?.components?.travel;
    const walking = Boolean(travel?.way) || Boolean(travel?.dark);
    if (!walking && this.arrived === null) this.arrived = into;

    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();
    for (const made of Object.values(this.people)) made.mesh.visible = false;
    for (const model of Object.values(this.models)) model.visible = false;
    this.letter.visible = false;
    this.swing.pivot.rotation.x = 0;
    this.lamps.forEach((lamp) => { lamp.material.emissiveIntensity = 0; });

    if (this.arrived === null) {
      // Still on the way: the girl walks on ahead, and waits at her place if she gets there first; what is to come is at its start.
      if (this.walkOn(act, into)) { this.place(act, into); this.atChild('girl', act, 0.6); this.pose('girl'); }
      if (act === 'hospital') this.ambulance(0);
      if (act === 'station') this.train(0);
      if (act === 'bye') this.train(99);
      return;
    }
    this[act](into - this.arrived);
  },
});
