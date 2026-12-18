/**
 * The children of the village ground in the action words lesson, and what
 * they do on each step: a boy runs down the lane, a girl jumps, a boy walks
 * by, four children clap, a girl waves, a boy eats a banana, a boy sleeps on
 * the rope cot, and a girl reads on the platform under the tree. The duck that
 * swims and the crow that flies are animals with their own parts in the
 * lesson (app/src/behaviours/perform.js); here the children only watch them.
 *
 * The ground itself (app/stages/gaonmaidan.json) is a place. This is what
 * goes on in it, so the child is not shown the word "run": they are shown a
 * boy their own size running, three steps away, as the voice says it.
 *
 * As in mannerslife.js, nothing here remembers anything: each frame every
 * figure is asked "it is second 3 of the step called `run`, where are you and
 * what are you doing?", and the answer is a sum. So a paused lesson holds
 * still, a step gone back to starts again, and thirty headsets agree. Each
 * step is one page; between two pages the view blinks (see `turned`).
 *
 * Where everyone stands is `actionPlan` in action-plan.js; `acts` is what they
 * do on each step, written into the place by tools/build/actionwords.js. Also
 * drawn here, because they belong to the scenes: the stone platform round the
 * old tree, the pillow on the cot, the banana and the book.
 */

import { ACTS, actionPlan } from './action-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { clap, gaitOf, hop, lookAt, sit, stand, walk, wave } from './people-moves.js';
import { AT, graspAt, still, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));

/** How long the dark of a turned page lasts, in milliseconds. */
const PAGE = 230;
/** How fast people walk and run, in metres a second. */
const PACE = { walk: 0.8, run: 2.4 };

const a = new THREE.Vector3();
const lying = new THREE.Quaternion();

/** A thing made of plain colours, as one mesh. */
function thing(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

/**
 * A banana, held at its stalk and pointing up: a curved yellow body with a
 * green-brown stalk and a dark tip. Its origin is the stalk, so shrinking it
 * along its length takes bites off the tip.
 */
function banana() {
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0.05, 0.14, 0), new THREE.Vector3(0.015, 0.26, 0));
  const body = new THREE.TubeGeometry(curve, 16, 0.024, 10, false);
  // Thinner at both ends, as a banana is.
  const at = body.getAttribute('position');
  for (let i = 0; i < at.count; i += 1) {
    const ring = Math.floor(i / 11) / 16;
    const fat = 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, 0.12 + ring * 0.88));
    const centre = curve.getPoint(ring);
    at.setXYZ(i, centre.x + (at.getX(i) - centre.x) * fat, at.getY(i), centre.z + (at.getZ(i) - centre.z) * fat);
  }
  body.computeVertexNormals();
  return thing([
    { geometry: body, matrix: place(0, 0, 0), color: '#f1cf34' },
    { geometry: new THREE.CylinderGeometry(0.007, 0.009, 0.035, 6), matrix: place(0, 0.012, 0), color: '#6d7a2c' },
    { geometry: new THREE.SphereGeometry(0.011, 6, 5), matrix: place(0.015, 0.262, 0), color: '#3b2a1a' },
  ]);
}

/**
 * An open picture book, its spine running away from the reader: two covers
 * and two blocks of pages in a shallow V, and one page that turns over.
 * Laid flat in its own space (pages up, spine along z); tilted up to the
 * reader where it is put.
 */
function book() {
  const group = new THREE.Group();
  const W = 0.15, D = 0.21, V = 0.16;
  const parts = [];
  for (const s of [-1, 1]) {
    parts.push(
      { geometry: new THREE.BoxGeometry(W + 0.012, 0.006, D + 0.016), matrix: place((s * (W + 0.012)) / 2, 0, 0, { rz: s * V }), color: '#c0392b' },
      { geometry: new THREE.BoxGeometry(W, 0.014, D), matrix: place((s * W) / 2, 0.01 + Math.abs(Math.sin(V)) * 0.02, 0, { rz: s * V }), color: '#f7f2e4' },
      // A picture on each page: a sun and a hill, in plain colours.
      { geometry: new THREE.CircleGeometry(0.03, 12), matrix: place(s * W * 0.55, 0.019 + Math.abs(Math.sin(V)) * 0.035, -0.04, { rx: -Math.PI / 2, rz: 0 }).multiply(new THREE.Matrix4().makeRotationY(0)), color: s > 0 ? '#f2a63a' : '#3f8fd6' },
    );
  }
  const covers = thing(parts, false);
  covers.visible = true;
  group.add(covers);
  // The page that turns: a pivot on the spine, the page hanging off it to the right.
  const leaf = thing([{ geometry: new THREE.BoxGeometry(W, 0.003, D - 0.01), matrix: place(W / 2, 0, 0), color: '#fffaf0' }], false);
  const hinge = new THREE.Group();
  hinge.position.y = 0.022;
  hinge.add(leaf);
  group.add(hinge);
  leaf.visible = true;
  group.userData.leaf = leaf;
  group.userData.hinge = hinge;
  group.visible = false;
  return group;
}

/** The round stone platform (chabutra) round the foot of the old tree: a plastered drum with a stone lip. */
function platformMesh({ radius, top }) {
  const mesh = new THREE.Mesh(mergeParts([
    { geometry: new THREE.CylinderGeometry(radius, radius + 0.06, top - 0.06, 36), matrix: place(0, (top - 0.06) / 2, 0), color: '#cdbfa6' },
    { geometry: new THREE.CylinderGeometry(radius + 0.06, radius + 0.06, 0.06, 36), matrix: place(0, top - 0.03, 0), color: '#a8a091' },
    // A band of red-ochre round its foot, as village platforms are painted.
    { geometry: new THREE.CylinderGeometry(radius + 0.065, radius + 0.07, 0.12, 36), matrix: place(0, 0.06, 0), color: '#9a4a2c' },
  ]), flatMaterial());
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = true;
  return mesh;
}

AFRAME.registerComponent('actionlife', {
  schema: {
    /** What the people do on each step, in step order (the methods of that name below). */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    this.plan = actionPlan();
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.shown = null;
    this.turning = null;
    this.reached = 0;
    this.since = 0;

    const root = new THREE.Group();
    this.root = root;
    this.undo = new THREE.Matrix4();

    const { platform, cot } = this.plan;
    const stone = platformMesh(platform);
    stone.position.set(platform.x, 0, platform.z);
    // A pillow at the left end of the cot, under the sleeper's head.
    const pillow = new THREE.Mesh(mergeParts([
      { geometry: new THREE.BoxGeometry(0.34, 0.09, 0.42), matrix: place(0, 0.045, 0), color: '#f3efe4' },
    ]), flatMaterial());
    pillow.position.set(cot.x - 0.6, cot.top, cot.z);
    pillow.userData.castShadow = true;
    pillow.userData.receiveShadow = true;

    this.held = { banana: banana(), book: book() };
    root.add(stone, pillow, this.held.banana, this.held.book);
    this.el.setObject3D('life', root);

    // On his back: his head to the left (-x), his face to the sky.
    lying.setFromEuler(new THREE.Euler(-Math.PI / 2, Math.PI / 2, 0, 'YXZ'));

    const { people } = this.plan;
    fetchModels(this.el.sceneEl, ['girl', 'boy']).then((models) => {
      if (this.left) return;
      const make = (kind, height, tone, own) => person(models, { kind, height, tone, own, wear: own }, true);
      this.people = {
        boy: make('boy', people.boy, 1, { top: '#e8473f', bottom: '#2f3a5c' }),
        girl: make('girl', people.girl, 0, { top: '#f2c84b', bottom: '#2f9a7a' }),
        boy2: make('boy', people.boy2, 2, { top: '#3fa36b', bottom: '#5b4632' }),
        girl2: make('girl', people.girl2, 4, { top: '#e05a8a', bottom: '#3b4a8f' }),
      };
      this.gaits = {};
      for (const [who, made] of Object.entries(this.people)) {
        this.gaits[who] = gaitOf(made, { bounce: 0.4 });
        root.add(made.mesh);
      }
      this.runGait = gaitOf(this.people.boy, { stride: this.people.boy.size.hipY * 2.1, bounce: 0.7 });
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
      if (object.material !== flatMaterial()) object.material.dispose();
    });
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ helpers -- */

  /** Show this person, standing at a place and facing a way. */
  at(who, x, z, facing, y = 0.02) {
    const made = this.people[who];
    made.mesh.visible = true;
    made.mesh.position.set(x, y, z);
    made.mesh.rotation.set(0, facing, 0);
    return made;
  },

  /** Standing at ease, with a seed of their own so no two breathe as one. */
  idle(who, t) {
    const made = this.people[who];
    return stand(made, made.pose, t, who.length * 0.7);
  },

  /**
   * Going from one place to another, starting at second `from` at `pace`:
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

  /** Turn a head to a place on the ground: `y` is how high. */
  gaze(who, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + made.size.h * 0.9 + p[AT.y]), much);
  },

  /** Look at the child watching. */
  atChild(who, much = 1) { this.gaze(who, 0, 1.15, 0, much); },

  /** Put a hand at a place on the ground. */
  reach(who, s, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(made, p, s, dx * Math.cos(facing) - dz * Math.sin(facing), y - at.y, dx * Math.sin(facing) + dz * Math.cos(facing), much);
  },

  /** A place in front of a person: `ahead` metres before them, `across` to their +x side, `y` up. */
  infront(who, ahead, across, y) {
    const { position, rotation } = this.people[who].mesh, f = rotation.y;
    return { x: position.x + Math.sin(f) * ahead + Math.cos(f) * across, y, z: position.z + Math.cos(f) * ahead - Math.sin(f) * across };
  },

  /** Put a figure in its pose, and work out where that leaves its bones. */
  pose(who) {
    const made = this.people[who];
    strike(made);
    made.mesh.updateWorldMatrix(true, true);
  },

  /** Where the middle of a hand is, on the ground. */
  hand(who, s, out) {
    const made = this.people[who], k = made.size.foreArm;
    return out.set(s * made.hang[0] * k, made.hang[1] * k, made.hang[2] * k)
      .applyMatrix4(made.bones[s > 0 ? 'foreR' : 'foreL'].matrixWorld).applyMatrix4(this.undo);
  },

  /** Standing, waving at the child. */
  waving(who, x, z, t, late = 0, s = 1) {
    this.at(who, x, z, -x * 0.12); this.idle(who, t + late);
    wave(this.people[who], this.people[who].pose, t + late * 0.37, during(t, 0.3 + late * 0.25, 99), s);
    this.atChild(who);
    this.pose(who);
  },

  /* ------------------------------------------------------- the pages -- */

  /** "Hello kids!": a girl and a boy, side by side, waving at the child. */
  hello(t) {
    const { girl, boy } = this.plan.spots.hello;
    this.waving('girl', girl.x, girl.z, t, 0, 1);
    this.waving('boy', boy.x, boy.z, t, 1.3, -1);
  },

  /** "The boy runs.": down the lane from left to right, round, and back to the middle, where he stops. */
  run(t) {
    const { from, to, back } = this.plan.spots.run.boy;
    const turnAt = 0.3 + Math.abs(to.x - from.x) / PACE.run;
    let k;
    if (t < turnAt + 0.5) {
      k = this.going('boy', t, 0.3, from, to, PACE.run, this.runGait);
      if (k >= 1) this.at('boy', to.x, to.z, Math.PI * 0.5 + Math.PI * 0.5 * smooth((t - turnAt) / 0.5)), this.idle('boy', t);
    } else {
      k = this.going('boy', t, turnAt + 0.5, to, back, PACE.run, this.runGait);
      if (k >= 1) {
        this.at('boy', back.x, back.z, Math.PI * 0.5 * (1 - smooth((t - turnAt - 0.5 - Math.abs(to.x - back.x) / PACE.run) / 0.5)));
        this.idle('boy', t);
        // Out of breath, and pleased with himself.
        this.people.boy.pose[AT.chest] += 0.04 * Math.sin(t * 7);
        this.atChild('boy');
      }
    }
    const made = this.people.boy;
    if (k > 0 && k < 1) { made.pose[AT.lean] += 0.16; made.pose[AT.head] -= 0.1; }
    this.pose('boy');
  },

  /** "The girl jumps.": one jump after another on the spot, arms up. */
  jump(t) {
    const { girl } = this.plan.spots.jump;
    this.at('girl', girl.x, girl.z, girl.facing);
    const start = 0.3, every = 1.05, air = 0.85;
    const into = t - start;
    const part = into < 0 ? 0 : Math.min(1, (into % every) / air);
    if (into < 0 || part >= 1) this.idle('girl', t);
    else hop(this.people.girl, this.people.girl.pose, part, t, 3);
    if (into >= 0 && part < 1) {
      // Higher than a hop for joy: a real jump, both feet off the ground.
      const up = part > 0.25 && part < 0.75 ? Math.sin(((part - 0.25) / 0.5) * Math.PI) : 0;
      this.people.girl.mesh.position.y += 0.16 * up;
    }
    this.atChild('girl', 0.6);
    this.pose('girl');
  },

  /** "The boy walks.": slowly across in front, from right to left, and then a look at the child. */
  walk(t) {
    const { from, to } = this.plan.spots.walk.boy;
    const k = this.going('boy', t, 0.3, from, to, PACE.walk);
    if (k >= 1) {
      const turned = smooth((t - 0.3 - Math.abs(to.x - from.x) / PACE.walk) / 0.6);
      this.at('boy', to.x, to.z, -Math.PI / 2 * (1 - turned)); this.idle('boy', t);
      this.atChild('boy', turned);
    }
    this.pose('boy');
  },

  /** "The children clap.": four in a row, clapping. */
  clap(t) {
    this.plan.spots.clap.row.forEach(({ who, x, z }, i) => {
      this.at(who, x, z, -x * 0.15); this.idle(who, t + i);
      clap(this.people[who], this.people[who].pose, t + i * 0.13, during(t, 0.5 + i * 0.15, 99), 2);
      this.atChild(who, 0.7);
      this.pose(who);
    });
  },

  /** "The girl waves.": at the child, a big wave, one hand and then both. */
  wave(t) {
    const { girl } = this.plan.spots.wave;
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    wave(this.people.girl, this.people.girl.pose, t, during(t, 0.4, 99), 1);
    wave(this.people.girl, this.people.girl.pose, t + 0.3, during(t, 3.2, 99), -1);
    this.atChild('girl');
    this.pose('girl');
  },

  /** "The duck swims.": the duck is the lesson's; the girl stands at the bank and watches it, pointing. */
  swim(t) {
    const { pond } = this.plan;
    this.at('girl', -0.9, -2.2, -1.25); this.idle('girl', t);
    this.reach('girl', -1, pond.x + 1.6, 0.85, pond.z + 1.4, during(t, 1.2, 4.6, 0.5));
    this.gaze('girl', pond.x + 1.2, 0.1, pond.z + 0.6);
    this.pose('girl');
  },

  /** "The bird flies.": the crow is the lesson's; the boy watches it go over, his head following. */
  fly(t) {
    this.at('boy', -0.9, -2.7, 0.5); this.idle('boy', t);
    const k = smooth(t / 5.5);
    this.gaze('boy', 4 - 6.5 * k, 3.2 - 1.5 * k, -5.5 + 1.2 * k);
    this.reach('boy', 1, -0.25, 1.75, -3.6, during(t, 1.4, 3.8, 0.5));
    this.pose('boy');
  },

  /** "The boy eats a banana.": up to his mouth, a bite, chewing, down again; the banana gets shorter. */
  eat(t) {
    const { boy } = this.plan.spots.eat;
    this.at('boy', boy.x, boy.z, boy.facing); this.idle('boy', t);
    const h = this.people.boy.size.h;
    const every = 3.0, start = 0.8;
    const into = t - start;
    const cycle = into < 0 ? 0 : into % every;
    const bites = into < 0 ? 0 : Math.floor(into / every) + (cycle > 0.75 ? 1 : 0);
    // How near his mouth the hand is: up, held, and down.
    const up = into < 0 ? 0 : smooth(cycle / 0.6) * (1 - smooth((cycle - 1.5) / 0.6));
    const low = this.infront('boy', h * 0.2, h * 0.07, h * 0.5);
    const mouth = this.infront('boy', h * 0.13, h * 0.02, h * 0.72);
    this.reach('boy', 1, low.x + (mouth.x - low.x) * up, low.y + (mouth.y - low.y) * up, low.z + (mouth.z - low.z) * up);
    // Chewing: the head nods a little while the hand is down.
    this.people.boy.pose[AT.head] += (0.05 + 0.03 * Math.sin(t * 9)) * during(cycle, 0.8, 2.6, 0.2) * (into > 0 ? 1 : 0);
    this.atChild('boy', 0.5 * (1 - up));
    this.pose('boy');

    const fruit = this.held.banana;
    fruit.visible = true;
    this.hand('boy', 1, fruit.position);
    fruit.position.y -= 0.03;
    fruit.rotation.set(0, this.people.boy.mesh.rotation.y - Math.PI / 2, -0.25 - 0.35 * up);
    const left = Math.max(0.35, 1 - 0.2 * bites);
    fruit.scale.set(1.5, 1.5 * left, 1.5);
  },

  /** "The boy sleeps.": on his back on the rope cot in the shade, breathing slowly; the "Z z z" is the lesson's. */
  sleep(t) {
    const { boy } = this.plan.spots.sleep;
    const { cot } = this.plan;
    const made = this.people.boy;
    made.mesh.visible = true;
    made.mesh.position.set(boy.x, cot.top + 0.11, boy.z);
    made.mesh.quaternion.copy(lying);
    const p = still(made.pose);
    for (const arm of [AT.armR, AT.armL]) { p[arm] = 0.05; p[arm + 1] = 0.12; p[arm + 3] = 0.25; }
    // Slow sleeping breaths, and his face turned a little to the child.
    p[AT.chest] += 0.025 * Math.sin(t * 1.4);
    p[AT.head + 1] = 0.35;
    this.pose('boy');
  },

  /** "The girl reads a book.": cross-legged on the platform, the book on her knees, a page turned now and then. */
  read(t) {
    const { girl } = this.plan.spots.read;
    const { platform } = this.plan;
    this.at('girl', girl.x, girl.z, girl.facing, platform.top);
    const made = this.people.girl, h = made.size.h;
    sit(made, made.pose, t, 2);
    const at = this.infront('girl', h * 0.32, 0, platform.top + h * 0.25);
    for (const s of [1, -1]) {
      const edge = this.infront('girl', h * 0.32, s * h * 0.13, platform.top + h * 0.24);
      this.reach('girl', s, edge.x, edge.y, edge.z);
    }
    this.gaze('girl', at.x, at.y, at.z);
    // Now and then she looks up at the child, then back to her book.
    made.pose[AT.head] -= 0.35 * during(t, 5.2, 6.6, 0.4);
    this.pose('girl');

    const pages = this.held.book;
    pages.visible = true;
    pages.position.set(at.x, at.y, at.z);
    pages.rotation.set(-0.95, girl.facing + Math.PI, 0, 'YXZ');
    pages.scale.setScalar(1.5);
    // A page goes over every four seconds.
    const turn = smooth(((t - 1.5) % 4) / 1.1);
    pages.userData.hinge.rotation.z = t < 1.5 ? 0.16 : 0.16 + (Math.PI - 0.32) * turn;
  },

  /** "…These are action words!": all four in a row, waving. */
  bye(t) {
    this.plan.spots.bye.row.forEach(({ who, x, z }, i) => this.waving(who, x, z, t, i, i % 2 ? -1 : 1));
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
    this.held.banana.visible = false;
    this.held.book.visible = false;

    this[act](into);
  },
});
