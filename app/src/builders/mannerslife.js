/**
 * The people of the town bus stand in the magic words lesson, and what they
 * do on each step: two children wave hello; a girl says namaste to the
 * shopkeeper; at the counter she asks for a sweet, please, and takes it with
 * a thank you; a running boy bumps into her and says sorry; he comes from
 * the bus shelter and asks two children chatting in his way to excuse him, and they
 * step aside; four children wait their turn at the door of the bus; and all of
 * them wave goodbye.
 *
 * The bus stand itself (app/stages/busadda.json) is a place. This is what goes
 * on in it, so the child is not shown the word "sorry": they are shown a boy
 * their own size saying it, three steps away.
 *
 * As in habitlife.js, nothing here remembers anything: each frame every
 * figure is asked "it is second 3 of the step called `sorry`, where are you
 * and what are you doing?", and the answer is a sum. So a paused lesson holds
 * still, a step gone back to starts again, and thirty headsets agree.
 * Each step is one page: the people are where it wants them from its first
 * moment, and between two pages the view blinks (see `turned`).
 *
 * Where everyone stands is `mannersPlan` in manners-plan.js; `acts` is what
 * they do on each step, written into the place by tools/build/magicwords.js.
 *
 * The people are the models schoollife.js uses (a boy, a girl, a woman), five
 * of them, about 6,000 triangles each, and only those a page needs are shown.
 * If a model cannot be fetched that person is drawn instead.
 */

import { ACTS, mannersPlan } from './manners-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, lookAt, stand, walk, wave } from './people-moves.js';
import { AT, graspAt, plant, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));

/** A namaste, as the four numbers of an arm (see habitlife.js, where they were found). */
const PALMS = { child: [0.7, 0, 0.8, 1.9], aunty: [0.4, 0, 0.7, 2] };
/** How long the dark of a turned page lasts, in milliseconds. */
const PAGE = 230;
/** How fast people walk and run, in metres a second. */
const PACE = { walk: 0.85, run: 2.1 };

const a = new THREE.Vector3(), b = new THREE.Vector3();

/** A small thing made of plain colours, as one mesh. */
function thing(parts) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

/** A lollipop, held at the foot of its stick, pointing up: a white stick and a round sweet in two colours. */
function lollipop() {
  const parts = [{ geometry: new THREE.CylinderGeometry(0.005, 0.005, 0.15, 6), matrix: place(0, 0.075, 0), color: '#f4f1ea' }];
  // The sweet: a flat round in rings of red and yellow, face on to whoever it is held out to.
  for (let i = 0; i < 4; i += 1) {
    parts.push({
      geometry: new THREE.CylinderGeometry(0.05 - i * 0.012, 0.05 - i * 0.012, 0.022 + i * 0.002, 20),
      matrix: place(0, 0.19, 0, { rx: Math.PI / 2 }),
      color: i % 2 ? '#f7d33c' : '#e2342d',
    });
  }
  return thing(parts);
}

AFRAME.registerComponent('mannerslife', {
  schema: {
    /** What the people do on each step, in step order (the methods of that name below). */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    this.plan = mannersPlan();
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.shown = null;
    this.turning = null;
    this.reached = 0;
    this.since = 0;

    const root = new THREE.Group();
    this.root = root;
    this.undo = new THREE.Matrix4();

    this.held = { lolly: lollipop() };
    // The front door of the bus, standing open: the dark of the inside, where the glass door was.
    const { door } = this.plan.bus;
    const doorway = new THREE.Mesh(new THREE.PlaneGeometry(door.wide, door.high), new THREE.MeshStandardMaterial({ color: '#23292d', roughness: 1 }));
    doorway.position.set(door.side, door.step + door.high / 2, door.z);
    doorway.rotation.y = Math.PI / 2;
    doorway.userData.castShadow = false;
    doorway.userData.receiveShadow = false;
    root.add(this.held.lolly, doorway);
    this.el.setObject3D('life', root);

    const { people } = this.plan;
    fetchModels(this.el.sceneEl, ['girl', 'boy', 'woman']).then((models) => {
      if (this.left) return;
      const make = (kind, height, tone, own, wear) => person(models, { kind, height, tone, own, wear }, true);
      this.people = {
        girl: make('girl', people.girl, 0, {}, { top: '#f2c84b', bottom: '#2f9a7a' }),
        boy: make('boy', people.boy, 1, { top: '#3f7fd6', bottom: '#4a3a2c' }, { top: '#3f7fd6', bottom: '#4a3a2c' }),
        aunty: make('woman', people.aunty, 3, {}, { top: '#e2567c', bottom: '#6a3fa0' }),
        girl2: make('girl', people.girl2, 4, { top: '#e05a8a', bottom: '#3b4a8f' }, { top: '#e05a8a', bottom: '#3b4a8f' }),
        boy2: make('boy', people.boy2, 2, { top: '#3fa36b', bottom: '#5b4632' }, { top: '#3fa36b', bottom: '#5b4632' }),
      };
      this.gaits = {};
      for (const [who, made] of Object.entries(this.people)) {
        this.gaits[who] = gaitOf(made, { bounce: who === 'aunty' ? 0 : 0.4 });
        root.add(made.mesh);
      }
      this.run = gaitOf(this.people.boy, { stride: this.people.boy.size.hipY * 1.9, bounce: 0.6 });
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
  at(who, x, z, facing) {
    const made = this.people[who];
    made.mesh.visible = true;
    made.mesh.position.set(x, 0.02, z);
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

  /** Turn a head to a place in the lane: `y` is how high. */
  gaze(who, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + made.size.h * 0.9 + p[AT.y]), much);
  },

  /** Look at the child watching. */
  atChild(who, much = 1) { this.gaze(who, 0, 1.15, 0, much); },

  /** Look at another person's face. */
  atFace(who, other, much = 1) {
    const o = this.people[other];
    this.gaze(who, o.mesh.position.x, o.mesh.position.y + o.size.h * 0.9, o.mesh.position.z, much);
  },

  /** Put a hand at a place in the lane. */
  reach(who, s, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(made, p, s, dx * Math.cos(facing) - dz * Math.sin(facing), y - at.y, dx * Math.sin(facing) + dz * Math.cos(facing), much);
  },

  /** Lean from the hips (back, if less than nought), the feet staying where they are. */
  lean(who, much) {
    const made = this.people[who], p = made.pose, { h, hipWide, ankle } = made.size;
    p[AT.lean] += much;
    p[AT.z] -= much * h * 0.09;
    plant(made, p, 1, hipWide * 1.08, ankle, 0);
    plant(made, p, -1, -hipWide * 1.08, ankle, 0);
  },

  /** Palms together under the chin and a bow, `much` of the way. */
  palms(who, much, bow = 0) {
    const made = this.people[who], p = made.pose;
    const [swing, out, twist, elbow] = who === 'aunty' ? PALMS.aunty : PALMS.child;
    const k = smooth(much);
    for (const arm of [AT.armR, AT.armL]) {
      p[arm] += (swing - p[arm]) * k; p[arm + 1] += (out - p[arm + 1]) * k;
      p[arm + 2] += (twist - p[arm + 2]) * k; p[arm + 3] += (elbow - p[arm + 3]) * k;
    }
    if (bow) this.lean(who, 0.14 * bow * k);
    p[AT.head] += 0.18 * bow * k;
  },

  /** Put a figure in its pose, and work out where that leaves its bones. */
  pose(who) {
    const made = this.people[who];
    strike(made);
    made.mesh.updateWorldMatrix(true, true);
  },

  /** Where the middle of a hand is, in the lane. */
  hand(who, s, out) {
    const made = this.people[who], k = made.size.foreArm;
    return out.set(s * made.hang[0] * k, made.hang[1] * k, made.hang[2] * k)
      .applyMatrix4(made.bones[s > 0 ? 'foreR' : 'foreL'].matrixWorld).applyMatrix4(this.undo);
  },

  /** A held thing, at a place, standing up. */
  show(mesh, at) {
    mesh.visible = true;
    mesh.position.copy(at);
    mesh.quaternion.identity();
    return mesh;
  },

  /** A place in front of a person: `ahead` metres before them, `across` to their +x side, `y` up. */
  infront(who, ahead, across, y) {
    const { position, rotation } = this.people[who].mesh, f = rotation.y;
    return { x: position.x + Math.sin(f) * ahead + Math.cos(f) * across, y, z: position.z + Math.cos(f) * ahead - Math.sin(f) * across };
  },

  /** Both hands held out in front of her, a little apart: asking. */
  asking(who, much) {
    const h = this.people[who].size.h;
    for (const s of [1, -1]) {
      const to = this.infront(who, h * 0.24, s * h * 0.07, h * 0.56);
      this.reach(who, s, to.x, to.y, to.z, much);
    }
  },

  /* ------------------------------------------------------- the pages -- */

  /** "Hello kids!": a girl and a boy, side by side, waving at the child. */
  hello(t) {
    const { girl, boy } = this.plan.spots.hello;
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    wave(this.people.girl, this.people.girl.pose, t, 1, 1); this.atChild('girl');
    this.at('boy', boy.x, boy.z, boy.facing); this.idle('boy', t + 1.3);
    wave(this.people.boy, this.people.boy.pose, t + 0.4, during(t, 0.6, 99), -1); this.atChild('boy');
    this.pose('girl'); this.pose('boy');
  },

  /** "When we meet a friend, we wave and say hello!": the boy walks up to her, and they wave. */
  hi(t) {
    const { girl, boy } = this.plan.spots.hi;
    const k = this.going('boy', t, 0.2, boy.from, boy);
    if (k >= 1) {
      this.at('boy', boy.x, boy.z, boy.facing); this.idle('boy', t);
      wave(this.people.boy, this.people.boy.pose, t, during(t, 2.4, 99), -1);
    }
    this.atFace('boy', 'girl', k >= 1 ? 1 : 0.4);
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    wave(this.people.girl, this.people.girl.pose, t + 0.7, during(t, 2.6, 99), -1);
    this.atFace('girl', 'boy');
    this.pose('girl'); this.pose('boy');
  },

  /** "When we meet an elder, we join our hands and say namaste.": the girl and the shopkeeper, bowing. */
  namaste(t) {
    const { girl, aunty } = this.plan.spots.namaste;
    for (const [who, spot, late] of [['girl', girl, 0], ['aunty', aunty, 0.5]]) {
      this.at(who, spot.x, spot.z, spot.facing); this.idle(who, t);
      const bow = 0.5 - 0.5 * Math.cos(Math.max(0, t - 1 - late) * 1.6);
      this.palms(who, during(t, 0.8 + late, 99, 0.5), bow);
      this.atFace(who, who === 'girl' ? 'aunty' : 'girl', 1 - 0.6 * bow);
      this.pose(who);
    }
  },

  /** "…One sweet, please!": at the counter, her hands held out; the shopkeeper nods. */
  please(t) {
    const { girl, aunty } = this.plan.spots.shop;
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    this.asking('girl', during(t, 1.6, 99, 0.5));
    this.atFace('girl', 'aunty');
    this.at('aunty', aunty.x, aunty.z, aunty.facing); this.idle('aunty', t);
    this.atFace('aunty', 'girl');
    this.people.aunty.pose[AT.head] += 0.14 * during(t, 3.2, 4.6, 0.4);
    this.pose('girl'); this.pose('aunty');
  },

  /** "…we say thank you.": the shopkeeper holds a lollipop across; she takes it, holds it to her, and bows. */
  thanks(t) {
    const { girl, aunty } = this.plan.spots.shop;
    const { counter } = this.plan;
    const over = { x: counter.x - 0.12, y: counter.top + 0.28, z: counter.z + 0.05 };
    const taken = 2.1;

    this.at('aunty', aunty.x, aunty.z, aunty.facing); this.idle('aunty', t);
    // Out across the counter, and back once it is taken.
    this.reach('aunty', 1, over.x, over.y, over.z, during(t, 0.4, taken + 0.4, 0.7));
    this.atFace('aunty', 'girl');
    this.people.aunty.pose[AT.head] += 0.12 * during(t, 3.4, 4.8, 0.4);
    this.pose('aunty');

    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    const s = -1;
    const near = this.infront('girl', 0.2, s * 0.06, 0.72);
    if (t < taken) this.reach('girl', s, over.x - 0.05, over.y - 0.02, over.z, during(t, 1.1, 99, 0.6));
    else {
      // From over the counter to in front of her chest.
      const k = smooth((t - taken) / 0.7);
      this.reach('girl', s, over.x - 0.05 + (near.x - over.x + 0.05) * k, over.y - 0.02 + (near.y - over.y + 0.02) * k, over.z + (near.z - over.z) * k);
    }
    const bow = during(t, 3.2, 5.2, 0.5);
    this.lean('girl', 0.12 * bow);
    this.people.girl.pose[AT.head] += 0.2 * bow;
    this.atFace('girl', 'aunty', 1 - bow);
    this.pose('girl');

    this.show(this.held.lolly, this.hand(t < taken ? 'aunty' : 'girl', t < taken ? 1 : s, a)).position.y -= 0.03;
  },

  /** "Oops! When we bump into someone by mistake, we say sorry.": he runs into her; she rocks back; he stops, joins his hands, and bows. */
  sorry(t) {
    const { girl, boy } = this.plan.spots.sorry;
    const bump = 1.25;
    const k = this.going('boy', t, 0, boy.from, boy, PACE.run, this.run);
    const made = this.people.boy;
    if (k > 0 && k < 1) made.pose[AT.lean] += 0.12;
    if (k >= 1) {
      // Bounced back a step's width, then still.
      const back = 0.12 * smooth((t - bump) / 0.35);
      this.at('boy', boy.x - Math.sin(boy.facing) * back, boy.z - Math.cos(boy.facing) * back, boy.facing); this.idle('boy', t);
      this.lean('boy', -0.08 * during(t, bump, bump + 0.8, 0.2));
      const bow = 0.5 - 0.5 * Math.cos(Math.max(0, t - 2.6) * 1.7);
      this.palms('boy', during(t, 2.0, 99, 0.45), bow * during(t, 2.4, 99));
    }
    this.atFace('boy', 'girl');
    this.pose('boy');

    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    const rock = during(t, bump, bump + 0.9, 0.18);
    this.lean('girl', -0.16 * rock);
    this.people.girl.pose[AT.tilt] += 0.1 * rock;
    // Then she looks at him, and nods: it is all right.
    this.atFace('girl', 'boy', smooth((t - bump) / 0.4));
    this.people.girl.pose[AT.head] += 0.18 * Math.max(0, Math.sin(Math.max(0, t - 4.2) * 3)) * during(t, 4.2, 6.2);
    this.pose('girl');
  },

  /** "When we want to pass, we say excuse me.": from the bus shelter into two children chatting; he asks; they step aside; he goes through. */
  excuse(t) {
    const { girl2, boy2, boy } = this.plan.spots.excuse;
    const ask = 2.7, aside = 3.4, through = 4.6;

    // The two of them, talking; then turning to him; then a step aside each.
    for (const [who, spot, other] of [['girl2', girl2, 'boy2'], ['boy2', boy2, 'girl2']]) {
      const moved = smooth((t - aside) / 0.9);
      this.at(who, spot.x + (spot.aside - spot.x) * moved, spot.z, spot.facing); this.idle(who, t);
      if (t > aside && t < aside + 0.9) walk(this.people[who], this.people[who].pose, Math.abs(spot.aside - spot.x) * moved, this.gaits[who], t);
      if (t < ask) {
        this.atFace(who, other);
        // Talking: a hand that comes up and goes round a little.
        if (who === 'girl2') this.reach(who, 1, spot.x + 0.25, 0.75 + 0.04 * Math.sin(t * 4), spot.z + 0.12, 0.7);
      } else this.atFace(who, 'boy');
      this.pose(who);
    }

    // Him: from the bus shelter to just behind them, stops and asks, then on through the gap.
    const wait = { x: boy.x, z: boy.wait };
    if (t < ask) this.going('boy', t, 0, boy.from, wait);
    else if (t < through) {
      this.at('boy', wait.x, wait.z, 0); this.idle('boy', t);
      // A hand up, open, a little: "excuse me".
      this.reach('boy', 1, wait.x + 0.16, 0.85, wait.z + 0.3, during(t, ask, through, 0.4));
    } else this.going('boy', t, through, wait, boy);
    if (t >= ask && t < through) this.atFace('boy', 'girl2');
    if (t > through + 2.2) this.atChild('boy');
    this.pose('boy');
  },

  /**
   * "We stand in a line and wait for our turn.": four at the door of the bus.
   * One at a time the first climbs in, and the rest move up one place; the
   * last is still waiting, patiently, when the step ends.
   */
  turn(t) {
    const { door } = this.plan.bus;
    const { line, z, facing } = this.plan.spots.turn;
    const queue = ['girl2', 'boy2', 'girl', 'boy'];
    const gap = line[1] - line[0];
    /** When each one starts for the door; the line moves up a second and a half after. */
    const goes = (i) => 0.9 + 3.3 * i;

    queue.forEach((who, i) => {
      const made = this.people[who];
      if (t >= goes(i)) {
        // From the head of the line to the door, then up the step and in.
        const atDoor = { x: door.x + 0.2, z };
        const k = this.going(who, t, goes(i), { x: line[0], z }, atDoor);
        if (k >= 1) {
          const up = smooth((t - goes(i) - Math.abs(atDoor.x - line[0]) / 0.85) / 0.9);
          if (up >= 1) return;
          this.at(who, atDoor.x - 0.75 * up, z, facing);
          made.mesh.position.y += door.step * up;
          walk(made, made.pose, 0.75 * up, this.gaits[who], t);
          // A hand on the rail of the door as she climbs.
          this.reach(who, -1, door.x - 0.05, 0.95 + door.step * up, z + 0.28, 0.8);
        }
        this.pose(who);
        return;
      }
      // Waiting: one place nearer for each who has gone in ahead.
      let moved = 0;
      for (let j = 0; j < i; j += 1) moved += smooth((t - goes(j) - 1.5) / 1.1);
      const x = line[i] - gap * moved;
      this.at(who, x, z, facing); this.idle(who, t + i);
      const moving = moved % 1 > 0.001 && moved % 1 < 0.999;
      if (moving) walk(made, made.pose, gap * moved, this.gaits[who], t);
      // Looking at the door, and now and then round at the child.
      if (!moving) this.gaze(who, door.x, 1.0, z, 0.5 + 0.5 * Math.sin(t * 0.6 + i * 1.7));
      this.pose(who);
    });
  },

  /** "…Magic words make everyone happy!": all five in a row, waving. */
  bye(t) {
    this.plan.spots.bye.row.forEach(({ who, x, z }, i) => {
      this.at(who, x, z, -x * 0.12); this.idle(who, t + i);
      wave(this.people[who], this.people[who].pose, t + i * 0.37, during(t, 0.3 + i * 0.25, 99), i % 2 ? -1 : 1);
      this.atChild(who);
      this.pose(who);
    });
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
    this.held.lolly.visible = false;

    this[act](into);
  },
});

