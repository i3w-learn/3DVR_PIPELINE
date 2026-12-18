/**
 * The people of the home safety lesson, and what they do on each step: a boy
 * of the child's own size and his mummy, in the living room of a town flat.
 *
 * Each danger is shown the same way, so a small child learns the shape of it:
 * the boy goes up to the thing, his hand goes out, and a big red "no" sign
 * springs up over it; he pulls his hand back, steps back, and shakes his head
 * at the child. Where it is right, his mummy then does what a grown-up does:
 * she irons, she takes the knife, the scissors or the medicine in her hand.
 * The last but one step is the safe way itself, so it gets a green tick: the
 * floor is wet, and he walks round it slowly.
 *
 *   hello     both wave at the child
 *   iron      mummy irons; steam rises; the boy reaches for the iron
 *   socket    the boy bends to the switchboard, a finger out
 *   knife     … the knife on the low table; mummy comes and takes it
 *   scissors  … the scissors; mummy takes them
 *   medicine  … the bottle of medicine; mummy takes it
 *   balcony   he puts a foot on the stool by the balcony wall
 *   wet       he walks slowly round the wet floor (a tick)
 *   bye       both wave (a tick)
 *
 * The things themselves (the board and iron, the switchboard, the knife, the
 * scissors, the bottle, the stool, the sign and mop) are models in the
 * lesson, each shown on its own step. What is made here is what has to move
 * with the lesson's clock: the two people, the red sign and the tick, the
 * steam from the iron and the shine of the wet floor.
 *
 * As in mannerslife.js, nothing here remembers anything: each frame every
 * figure is asked "it is second 3 of the step called `knife`, where are you
 * and what are you doing?", and the answer is a sum. So a paused lesson holds
 * still, a step gone back to starts again, and thirty headsets agree.
 *
 * Where everything stands is `safetyPlan` in safety-plan.js; `acts` is what
 * happens on each step, written into the place by tools/build/homesafety.js.
 */

import { ACTS, safetyPlan } from './safety-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, lookAt, stand, walk, wave } from './people-moves.js';
import { AT, graspAt, plant, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));

/** The room's floor is a little above the ground (safehome.json): the people stand on it. */
const FLOOR = 0.09;
/** How long the dark of a turned page lasts, in milliseconds. */
const PAGE = 230;
/** How fast people walk, in metres a second; the boy goes slowly on the wet floor. */
const PACE = { walk: 0.85, careful: 0.42 };
/** Where the child's eyes are, for the signs to face. */
const CHILD = new THREE.Vector3(0, 1.15, 0.2);
const a = new THREE.Vector3();

/* ------------------------------------------------------------- things -- */

/** A mesh that throws no shadow and is drawn over what is behind it the ordinary way. */
function plain(geometry, color, more = {}) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...more }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/**
 * The red "no" sign: a white disc a little see-through, so the thing is
 * still seen under it, a thick red ring and a red bar across from top left
 * to bottom right. One metre across; scaled to the plan's size.
 */
function noSign() {
  const group = new THREE.Group();
  const disc = plain(new THREE.CircleGeometry(0.5, 48), '#ffffff', { transparent: true, opacity: 0.35, depthWrite: false });
  const ring = plain(new THREE.TorusGeometry(0.44, 0.075, 12, 48), '#e0201b', { emissive: '#7a0a08', emissiveIntensity: 0.35 });
  const bar = plain(new THREE.BoxGeometry(0.9, 0.13, 0.04), '#e0201b', { emissive: '#7a0a08', emissiveIntensity: 0.35 });
  bar.rotation.z = -Math.PI / 4;
  ring.position.z = 0.01; bar.position.z = 0.02;
  group.add(disc, ring, bar);
  group.visible = false;
  return group;
}

/** The green tick: a green ring and a tick in it, on a white disc. */
function tickSign() {
  const group = new THREE.Group();
  const green = { emissive: '#0a4a14', emissiveIntensity: 0.35 };
  const disc = plain(new THREE.CircleGeometry(0.5, 48), '#ffffff', { transparent: true, opacity: 0.6, depthWrite: false });
  const ring = plain(new THREE.TorusGeometry(0.44, 0.07, 12, 48), '#1e9e3a', green);
  const short = plain(new THREE.BoxGeometry(0.3, 0.12, 0.04), '#1e9e3a', green);
  short.position.set(-0.14, -0.05, 0.02); short.rotation.z = -Math.PI / 4;
  const long = plain(new THREE.BoxGeometry(0.58, 0.12, 0.04), '#1e9e3a', green);
  long.position.set(0.1, 0.06, 0.02); long.rotation.z = Math.PI / 3.6;
  ring.position.z = 0.01;
  group.add(disc, ring, short, long);
  group.visible = false;
  return group;
}

/** Puffs of steam over the hot iron: soft white balls that rise, grow and fade. */
function steam() {
  const group = new THREE.Group();
  for (let i = 0; i < 7; i += 1) {
    const puff = plain(new THREE.SphereGeometry(0.035, 12, 8), '#ffffff', { transparent: true, opacity: 0.5, depthWrite: false, roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.6 });
    group.add(puff);
  }
  group.visible = false;
  return group;
}

/** The wet patch of floor: a flat pool, dark and shiny, with a soft edge of lighter water. */
function puddle(wide, deep) {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  // A pool is never round: a blob made of a circle pushed in and out.
  for (let i = 0; i <= 40; i += 1) {
    const a = (i / 40) * Math.PI * 2;
    const r = 1 + 0.12 * Math.sin(a * 3 + 0.7) + 0.07 * Math.sin(a * 5 + 2.1);
    const x = Math.cos(a) * r * wide / 2, y = Math.sin(a) * r * deep / 2;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  const water = plain(new THREE.ShapeGeometry(shape, 40), '#3f6f93', { transparent: true, opacity: 0.62, roughness: 0.03, metalness: 0.55, depthWrite: false });
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.095;
  water.userData.receiveShadow = true;
  group.add(water);
  group.visible = false;
  return group;
}

AFRAME.registerComponent('safetylife', {
  schema: {
    /** What happens on each step, in step order (the methods of that name below). */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    this.plan = safetyPlan();
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.shown = null;
    this.turning = null;
    this.reached = 0;
    this.since = 0;

    const root = new THREE.Group();
    this.root = root;
    this.undo = new THREE.Matrix4();

    this.homes = {};
    this.signs = { no: noSign(), ok: tickSign() };
    this.steam = steam();
    const { wet } = this.plan;
    this.pool = puddle(wet.wide, wet.deep);
    this.pool.position.set(wet.x, 0, wet.z);
    root.add(this.signs.no, this.signs.ok, this.steam, this.pool);
    this.el.setObject3D('life', root);

    const { people } = this.plan;
    fetchModels(this.el.sceneEl, ['boy', 'woman']).then((models) => {
      if (this.left) return;
      this.people = {
        boy: person(models, { kind: 'boy', height: people.boy, tone: 1, own: { top: '#e8590c', bottom: '#2f3e66' }, wear: { top: '#e8590c', bottom: '#2f3e66' } }, true),
        mummy: person(models, { kind: 'woman', height: people.mummy, tone: 3, own: {}, wear: { top: '#c2185b', bottom: '#6a3fa0' } }, true),
      };
      this.gaits = {};
      for (const [who, made] of Object.entries(this.people)) {
        this.gaits[who] = gaitOf(made, { bounce: who === 'mummy' ? 0 : 0.4 });
        root.add(made.mesh);
      }
      this.careful = gaitOf(this.people.boy, { stride: this.people.boy.size.hipY * 0.8, bounce: 0.1 });
      // Said again, so the shadows are set on those who have just arrived.
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    for (const made of Object.values(this.people ?? {})) made.free();
    this.root.traverse((object) => {
      if (!object.isMesh || object.isSkinnedMesh) return;
      object.geometry.dispose();
      object.material.dispose();
    });
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ helpers -- */

  /** Show this person, standing at a place and facing a way. */
  at(who, x, z, facing) {
    const made = this.people[who];
    made.mesh.visible = true;
    made.mesh.position.set(x, FLOOR, z);
    made.mesh.rotation.y = facing;
    return made;
  },

  /** Standing at ease, with a seed of their own so no two breathe as one. */
  idle(who, t) {
    const made = this.people[who];
    return stand(made, made.pose, t, who.length * 0.7);
  },

  /**
   * Walking from one place to another, starting at second `from` at `pace`:
   * where they are now, facing the way they go, legs going. Answers how far
   * along they are (0 to 1); once there they stand.
   */
  going(who, t, from, start, end, pace = PACE.walk, gait = this.gaits[who]) {
    const long = Math.hypot(end.x - start.x, end.z - start.z);
    const gone = Math.max(0, Math.min(long, (t - from) * pace));
    const k = long ? gone / long : 1;
    const made = this.at(who, start.x + (end.x - start.x) * k, start.z + (end.z - start.z) * k, Math.atan2(end.x - start.x, end.z - start.z));
    if (k > 0 && k < 1) walk(made, made.pose, gone, gait, t, who.length);
    else stand(made, made.pose, t, who.length * 0.7);
    return k;
  },

  /** Turn a head to a place in the room: `y` is how high. */
  gaze(who, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + made.size.h * 0.9 + p[AT.y]), much);
  },

  /** Look at the child watching. */
  atChild(who, much = 1) { this.gaze(who, CHILD.x, CHILD.y, CHILD.z, much); },

  /** Put a hand at a place in the room. */
  reach(who, s, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(made, p, s, dx * Math.cos(facing) - dz * Math.sin(facing), y - at.y, dx * Math.sin(facing) + dz * Math.cos(facing), much);
  },

  /** Lean from the hips (back, if less than nought), the feet staying where they are; `sink` bends the knees. */
  lean(who, much, sink = 0) {
    const made = this.people[who], p = made.pose, { h, hipWide, ankle } = made.size;
    p[AT.lean] += much;
    p[AT.z] -= much * h * 0.09;
    p[AT.y] -= sink * h;
    plant(made, p, 1, hipWide * 1.08, ankle, 0);
    plant(made, p, -1, -hipWide * 1.08, ankle, 0);
  },

  /** The head shaken from side to side: "no, no". */
  shake(who, t, from, to) {
    const p = this.people[who].pose;
    p[AT.head + 1] += 0.32 * Math.sin((t - from) * 10) * during(t, from, to, 0.25);
  },

  /** A nod, as yes. */
  nod(who, t, from, to) {
    const p = this.people[who].pose;
    p[AT.head] += 0.16 * Math.max(0, Math.sin((t - from) * 6)) * during(t, from, to, 0.3);
  },

  /** Put a figure in its pose, and work out where that leaves its bones. */
  pose(who) {
    const made = this.people[who];
    strike(made);
    made.mesh.updateWorldMatrix(true, true);
  },

  /** A sign over a place: it springs up at its second, then breathes a little, always face on to the child. */
  mark(kind, spot, t) {
    const sign = this.signs[kind];
    const k = (t - spot.at) / 0.45;
    if (k <= 0) return;
    // Gone again once a grown-up has it in hand.
    const gone = spot.until ? smooth((t - spot.until) / 0.35) : 0;
    if (gone >= 1) return;
    // Springs up past its size and settles back.
    const grow = k >= 1 ? 1 : smooth(k) * (1 + 0.25 * Math.sin(k * Math.PI));
    const breathe = 1 + 0.05 * Math.sin((t - spot.at) * 4.2) * clamp01(k - 1);
    sign.visible = true;
    sign.position.set(spot.x, spot.y, spot.z);
    sign.scale.setScalar(spot.r * 2 * grow * breathe * (1 - gone));
    sign.lookAt(CHILD);
  },

  /**
   * The one way every danger goes: the boy walks up, his hand goes out to the
   * thing, the red sign springs up, he pulls back, steps back, and shakes his
   * head at the child. `bend` leans him down to a low thing; `hand` is where
   * his hand goes. Answers the second he is back and shaking his head.
   */
  danger(t, spot, mark, hand, bend = 0, sink = 0) {
    const stop = mark.at;
    const k = this.going('boy', t, 0.3, spot.from, spot);
    if (k < 1) { this.gaze('boy', hand.x, hand.y, hand.z, 0.7); this.pose('boy'); return; }
    // Then a step back once the sign is up.
    const back = (spot.back ?? 0.3) * smooth((t - stop - 0.5) / 0.7);
    this.at('boy', spot.x - Math.sin(spot.facing) * back, spot.z - Math.cos(spot.facing) * back, spot.facing);
    this.idle('boy', t);
    const out = during(t, stop - 1.2, stop + 0.35, 0.5);
    if (bend) this.lean('boy', bend * out, sink * out);
    this.reach('boy', 1, hand.x, hand.y, hand.z, out);
    // Looks at the thing, then at the child, shaking his head.
    if (t < stop + 1.1) this.gaze('boy', hand.x, hand.y, hand.z);
    else this.atChild('boy', smooth((t - stop - 1.1) / 0.5));
    this.shake('boy', t, stop + 1.5, stop + 3.3);
    this.pose('boy');
    return stop + 1.5;
  },

  /** Where the middle of a hand is, in the room. */
  hand(who, s, out) {
    const made = this.people[who], k = made.size.foreArm;
    return out.set(s * made.hang[0] * k, made.hang[1] * k, made.hang[2] * k)
      .applyMatrix4(made.bones[s > 0 ? 'foreR' : 'foreL'].matrixWorld).applyMatrix4(this.undo);
  },

  /** A place in front of a person: `ahead` metres before them, `across` to their +x side, `y` up. */
  infront(who, ahead, across, y) {
    const { position, rotation } = this.people[who].mesh, f = rotation.y;
    return { x: position.x + Math.sin(f) * ahead + Math.cos(f) * across, y, z: position.z + Math.cos(f) * ahead - Math.sin(f) * across };
  },

  /**
   * A thing of the lesson's (by its id) held in a hand from now on, or put
   * back where the lesson stood it. The lesson's own object is moved, so it is
   * the knife on the table that she picks up, not a second one.
   */
  carry(id, who, s, held) {
    const el = document.getElementById(id);
    if (!el?.object3D) return;
    const o = el.object3D;
    this.homes[id] ??= { at: o.position.clone(), turn: o.rotation.clone() };
    if (!held || !o.parent) { o.position.copy(this.homes[id].at); o.rotation.copy(this.homes[id].turn); return; }
    // Held up on end, its long side upright, so the child sees all of it.
    o.rotation.set(-Math.PI / 2, 0, 0);
    this.hand(who, s, a);
    this.root.localToWorld(a);
    o.parent.worldToLocal(a);
    o.position.copy(a);
    o.position.y -= 0.03;
  },

  /**
   * Mummy comes in, and takes the thing on the table in her left hand, and
   * holds it up, away from him: a grown-up's job. `at` is when she sets off.
   */
  takes(t, spot, thing, at, id) {
    if (t < at) { this.at('mummy', spot.from.x, spot.from.z, spot.facing); this.idle('mummy', t); this.atChild('mummy', 0.4); this.pose('mummy'); this.carry(id, 'mummy', -1, false); return; }
    const k = this.going('mummy', t, at, spot.from, spot);
    const took = at + 2.7;
    if (k >= 1) {
      this.at('mummy', spot.x, spot.z, spot.facing); this.idle('mummy', t);
      const bend = during(t, at + 1.5, took + 0.5, 0.5);
      this.lean('mummy', 0.22 * bend);
      // Out to the thing, then up to in front of her, and held there.
      const up = smooth((t - took) / 0.9);
      const hold = this.infront('mummy', 0.3, -0.12, 1.0);
      const to = { x: thing.x + (hold.x - thing.x) * up, y: thing.y + 0.03 + (hold.y - thing.y) * up, z: thing.z + (hold.z - thing.z) * up };
      this.reach('mummy', -1, to.x, to.y, to.z, smooth((t - at - 1.4) / 0.7));
      if (t < took + 0.9) this.gaze('mummy', thing.x, thing.y, thing.z);
      else { this.atChild('mummy'); this.nod('mummy', t, took + 1.2, took + 2.8); }
    }
    this.pose('mummy');
    this.carry(id, 'mummy', -1, k >= 1 && t >= took);
  },

  /* ------------------------------------------------------- the pages -- */

  /** "Hello kids!": the boy and his mummy, side by side, waving at the child. */
  hello(t) {
    const { boy, mummy } = this.plan.spots.hello;
    this.at('boy', boy.x, boy.z, boy.facing); this.idle('boy', t);
    wave(this.people.boy, this.people.boy.pose, t, during(t, 0.4, 99), 1); this.atChild('boy');
    this.at('mummy', mummy.x, mummy.z, mummy.facing); this.idle('mummy', t + 1.3);
    wave(this.people.mummy, this.people.mummy.pose, t + 0.5, during(t, 0.9, 99), -1); this.atChild('mummy');
    this.pose('boy'); this.pose('mummy');
  },

  /** "Mummy is ironing. The iron is very hot! Never touch a hot iron.": she irons; steam; he reaches; no. */
  iron(t) {
    const { board, spots, marks } = this.plan;
    const iron = { x: board.x + board.iron.dx, y: board.top + 0.08, z: board.z + board.iron.dz };
    // Mummy, behind the board, her right hand on the iron, pushing it to and fro.
    const { mummy } = spots.iron;
    this.at('mummy', mummy.x, mummy.z, mummy.facing); this.idle('mummy', t);
    const to = 0.09 * Math.sin(t * 2.2);
    this.lean('mummy', 0.1);
    this.reach('mummy', -1, iron.x + to, iron.y + 0.06, iron.z, 1);
    this.gaze('mummy', iron.x, iron.y, iron.z, t < marks.iron.at + 0.4 ? 1 : 0);
    if (t >= marks.iron.at + 0.4) this.gaze('mummy', this.people.boy.mesh.position.x, 1.0, this.people.boy.mesh.position.z);
    this.pose('mummy');
    // The steam from the iron.
    this.puffs(t, iron.x + to, iron.y + 0.05, iron.z);
    this.danger(t, spots.iron.boy, marks.iron, { x: iron.x - 0.08, y: iron.y + 0.03, z: iron.z + 0.08 }, 0.1);
    this.mark('no', marks.iron, t);
  },

  /** Steam: each puff rises from the iron in turn, growing and fading. */
  puffs(t, x, y, z) {
    this.steam.visible = true;
    this.steam.children.forEach((puff, i) => {
      const age = (t * 0.7 + i / this.steam.children.length) % 1;
      puff.position.set(x + 0.05 * Math.sin(i * 2.3 + age * 3), y + age * 0.4, z + 0.03 * Math.cos(i * 1.7));
      puff.scale.setScalar(0.6 + age * 1.3);
      puff.material.opacity = 0.45 * (1 - age) * smooth(age * 6);
    });
  },

  /** "Never put your fingers in a plug socket.": he bends to the switchboard, finger out; no. */
  socket(t) {
    const { socket, spots, marks } = this.plan;
    this.danger(t, spots.socket.boy, marks.socket, { x: socket.x + 0.04, y: socket.y + 0.02, z: socket.z }, 0.45, 0.12);
    this.mark('no', marks.socket, t);
    const { mummy } = spots.socket;
    this.at('mummy', mummy.x, mummy.z, mummy.facing); this.idle('mummy', t);
    this.gaze('mummy', this.people.boy.mesh.position.x, 0.8, this.people.boy.mesh.position.z);
    this.nod('mummy', t, marks.socket.at + 2.6, marks.socket.at + 4.2);
    this.pose('mummy');
  },

  /** A thing on the low table that is for grown-ups only: he reaches, no; mummy takes it. */
  onTable(t, act) {
    const { table, spots, marks } = this.plan;
    const thing = { x: table.x, y: table.top + 0.03, z: table.z };
    this.danger(t, spots[act].boy, marks[act], { x: thing.x - 0.1, y: thing.y + 0.03, z: thing.z + 0.05 }, 0.25);
    this.mark('no', marks[act], t);
    this.takes(t, spots[act].mummy, thing, marks[act].at + 0.9, { knife: 'knife', scissors: 'scissors', medicine: 'syrup' }[act]);
  },

  knife(t) { this.onTable(t, 'knife'); },
  scissors(t) { this.onTable(t, 'scissors'); },
  medicine(t) { this.onTable(t, 'medicine'); },

  /** "Never climb on the balcony wall.": he walks out, puts a foot up on the stool, a hand on the wall; no; down and back. */
  balcony(t) {
    const { stool, spots, marks } = this.plan;
    const spot = spots.balcony.boy;
    const stop = marks.balcony.at;
    const k = this.going('boy', t, 0.3, spot.from, spot);
    if (k >= 1) {
      const back = spot.back * smooth((t - stop - 0.6) / 0.8);
      this.at('boy', spot.x - Math.sin(spot.facing) * back, spot.z - Math.cos(spot.facing) * back, spot.facing);
      this.idle('boy', t);
      const up = during(t, stop - 1.3, stop + 0.4, 0.5);
      const p = this.people.boy.pose;
      // Both hands on the seat of the chair, leaning on it, and one knee up onto it: climbing.
      this.lean('boy', 0.32 * up);
      p[AT.y] += 0.03 * up;
      p[AT.legR] += 1.25 * up; p[AT.legR + 3] += 1.7 * up; p[AT.legR + 4] += 0.4 * up;
      this.reach('boy', 1, stool.x - 0.12, 0.62, spot.z - 0.16, up);
      this.reach('boy', -1, stool.x - 0.12, 0.62, spot.z + 0.16, up);
      if (t < stop + 1.2) this.gaze('boy', stool.wall + 1, 1.4, spot.z);
      else this.atChild('boy', smooth((t - stop - 1.2) / 0.5));
      this.shake('boy', t, stop + 1.6, stop + 3.4);
    } else this.gaze('boy', stool.x, 0.4, stool.z, 0.6);
    this.pose('boy');
    this.mark('no', marks.balcony, t);
    const { mummy } = spots.balcony;
    this.at('mummy', mummy.x, mummy.z, mummy.facing); this.idle('mummy', t);
    this.gaze('mummy', this.people.boy.mesh.position.x, 1.0, this.people.boy.mesh.position.z);
    this.pose('mummy');
  },

  /** "The floor is wet. Walk slowly!": the pool shines; he walks slowly round it; a tick. */
  wet(t) {
    const { spots, marks } = this.plan;
    this.pool.visible = true;
    // Along the path at a careful pace, legs going, round the front of the pool.
    const path = spots.wet.boy.path;
    let left = Math.max(0, (t - 0.4) * PACE.careful);
    let i = 0;
    while (i < path.length - 2) {
      const long = Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z);
      if (left <= long) break;
      left -= long; i += 1;
    }
    const a = path[i], b = path[i + 1];
    const long = Math.hypot(b.x - a.x, b.z - a.z);
    const k = Math.min(1, left / long);
    const done = i === path.length - 2 && k >= 1;
    const made = this.at('boy', a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, Math.atan2(b.x - a.x, b.z - a.z));
    if (!done) {
      walk(made, made.pose, (t - 0.4) * PACE.careful, this.careful, t, 3);
      // Arms a little out, for balance, and eyes on the floor.
      this.gaze('boy', made.mesh.position.x + Math.sin(made.mesh.rotation.y) * 0.6, 0.1, made.mesh.position.z + Math.cos(made.mesh.rotation.y) * 0.6, 0.8);
    } else {
      this.idle('boy', t);
      this.atChild('boy');
    }
    this.pose('boy');
    // Mummy by her mop, watching him go.
    const { mummy } = spots.wet;
    this.at('mummy', mummy.x, mummy.z, mummy.facing); this.idle('mummy', t);
    this.gaze('mummy', made.mesh.position.x, 1.0, made.mesh.position.z);
    this.nod('mummy', t, 5.5, 7.5);
    this.pose('mummy');
    this.mark('ok', marks.wet, t);
  },

  /** "Be careful, and stay safe at home!": both wave, under a green tick. */
  bye(t) {
    const { boy, mummy } = this.plan.spots.bye;
    this.at('boy', boy.x, boy.z, boy.facing); this.idle('boy', t);
    wave(this.people.boy, this.people.boy.pose, t, during(t, 0.3, 99), 1); this.atChild('boy');
    this.at('mummy', mummy.x, mummy.z, mummy.facing); this.idle('mummy', t + 1.3);
    wave(this.people.mummy, this.people.mummy.pose, t + 0.5, during(t, 0.6, 99), -1); this.atChild('mummy');
    this.pose('boy'); this.pose('mummy');
    this.mark('ok', this.plan.marks.bye, t);
  },

  /* ------------------------------------------------------------ frames -- */

  /** A new page: blink the view dark for a moment, and keep showing the old one until it is dark. */
  turned(act) {
    const fade = document.querySelector('[view-fade]')?.components?.['view-fade'];
    if (!this.shown || act === this.shown) {
      // Gone back to the page that was showing before the turn was done (a
      // lesson paused mid-turn, then sent back): open the view again.
      if (this.turning !== null) { this.turning = null; fade?.to(0); }
      return true;
    }
    if (!fade) return true;
    this.turning ??= performance.now();
    if (performance.now() - this.turning < PAGE) { fade.to(1); return false; }
    this.turning = null;
    fade.to(0);
    return true;
  },

  tick() {
    if (!this.people) return;
    let into = stepSeconds();
    let act = this.acts[Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1))] ?? 'hello';
    if (!this.turned(act)) {
      act = this.shown;
      into = this.reached + (performance.now() - this.since) / 1000;
    } else if (act !== this.shown || into < this.reached) {
      this.shown = act;
    }
    this.reached = into;
    this.since = performance.now();

    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();
    for (const made of Object.values(this.people)) made.mesh.visible = false;
    this.signs.no.visible = false;
    this.signs.ok.visible = false;
    this.steam.visible = false;
    this.pool.visible = false;
    for (const id of Object.keys(this.homes)) this.carry(id, 'mummy', -1, false);

    this[act](into);
  },
});
