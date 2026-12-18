/**
 * The girl of the pets lesson, and the things she handles, on each step: in
 * the sandy yard of a house by the backwaters she waves hello, puts down her
 * dog's food bowl, pours fresh water for the cat, sweeps in front of the
 * kennel, walks the dog on its lead, strokes it softly, and takes it to the
 * vet; the fish bowl on its stool is here too.
 *
 *   hello   she waves at the child, her dog beside her
 *   dog … fish   (the animals alone: their parts are written in the lesson)
 *   food    she carries the bowl over, bends and puts it down; the dog eats
 *   water   she pours from the bucket and the steel bowl fills; the cat drinks
 *   clean   she sweeps the dirt from in front of the kennel with the mop
 *   walk    she walks across the yard with the dog on its lead
 *   gentle  she bends over the dog and strokes its back, slowly
 *   vet     she watches the dog go up to the vet
 *   bye     she waves; every pet is there, the fish in its bowl
 *
 * The animals are the lesson's own objects, each with a part to play
 * (perform.js), written by tools/build/petscare.js. What is made here is
 * what has to move with her: the girl herself, the lead between her hand and
 * the walking dog's collar, the two bowls and the water rising in one, the
 * pour, the dirt that goes as the mop passes, and the fish bowl. The bucket
 * and the mop are the lesson's own objects, taken in her hand from here.
 *
 * As in safetylife.js, nothing here remembers anything: each frame the girl
 * is asked "it is second 3 of the step called `food`, where are you and what
 * are you doing?", and the answer is a sum. So a paused lesson holds still,
 * a step gone back to starts again, and thirty headsets agree.
 *
 * Where everything stands is `petPlan` in petcare-plan.js.
 */

import { ACTS, petPlan } from './petcare-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, lookAt, stand, walk, wave } from './people-moves.js';
import { AT, graspAt, plant, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));

/** How long the dark of a turned page lasts, in milliseconds. */
const PAGE = 230;
/** How fast she walks, in metres a second. */
const PACE = 0.85;
/** Where the child's eyes are. */
const CHILD = new THREE.Vector3(0, 1.15, 0.2);
const UP = new THREE.Vector3(0, 1, 0);
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();

/* ------------------------------------------------------------- things -- */

function mesh(geometry, color, more = {}, shadow = true) {
  const made = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...more }));
  made.userData.castShadow = shadow;
  made.userData.receiveShadow = false;
  return made;
}

/** A steel pet bowl, wide and low, open at the top. */
function steelBowl(radius) {
  const r = radius;
  const profile = [
    [0, 0.004], [r * 0.7, 0.004], [r * 0.78, 0.012], [r, 0.07], [r * 1.04, 0.075], [r * 0.97, 0.072], [r * 0.76, 0.02], [0, 0.02],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return mesh(new THREE.LatheGeometry(profile, 40), '#c9ced3', { metalness: 0.85, roughness: 0.22 });
}

/** The food bowl: a steel bowl heaped with brown biscuits. */
function foodBowl() {
  const group = new THREE.Group();
  group.add(steelBowl(0.15));
  const biscuit = new THREE.SphereGeometry(0.02, 8, 6);
  const brown = ['#7a4a22', '#8d5a2b', '#6b3d1a'];
  for (let i = 0; i < 34; i += 1) {
    const k = i / 34, turn = i * 2.4, out = Math.sqrt(k) * 0.11;
    const one = mesh(biscuit, brown[i % 3], { roughness: 0.9 }, false);
    one.position.set(Math.cos(turn) * out, 0.035 + (1 - k) * 0.03, Math.sin(turn) * out);
    group.add(one);
  }
  group.visible = false;
  return group;
}

/** The water bowl: a steel bowl, and the water in it, which rises. */
function waterBowl(radius) {
  const group = new THREE.Group();
  group.add(steelBowl(radius));
  const water = mesh(new THREE.CircleGeometry(radius * 0.95, 36), '#5d9fc4', { transparent: true, opacity: 0.72, roughness: 0.05, metalness: 0.3, depthWrite: false }, false);
  water.rotation.x = -Math.PI / 2;
  group.add(water);
  group.userData.water = water;
  group.visible = false;
  return group;
}

/** The fish bowl on a round wooden stool: a glass globe, open at the top, with water and pebbles. */
function fishBowl(r, stool) {
  const group = new THREE.Group();
  const seat = mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.05, 28), '#8a5a33', { roughness: 0.7 });
  seat.position.y = stool - 0.025;
  const leg = mesh(new THREE.CylinderGeometry(0.05, 0.07, stool - 0.05, 16), '#7a4c2a', { roughness: 0.7 });
  leg.position.y = (stool - 0.05) / 2;
  const foot = mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.03, 28), '#7a4c2a', { roughness: 0.7 });
  foot.position.y = 0.015;
  const mid = stool + r * 0.96;
  const glass = mesh(new THREE.SphereGeometry(r, 40, 28, 0, Math.PI * 2, Math.PI * 0.2, Math.PI * 0.8), '#e6f4f8', {
    transparent: true, opacity: 0.22, roughness: 0.02, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false,
  }, false);
  glass.position.y = mid;
  const rim = mesh(new THREE.TorusGeometry(r * Math.sin(Math.PI * 0.2), 0.006, 8, 40), '#f2fbff', { transparent: true, opacity: 0.6 }, false);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = mid + r * Math.cos(Math.PI * 0.2);
  const level = Math.PI * 0.32;
  const water = mesh(new THREE.SphereGeometry(r * 0.97, 36, 24, 0, Math.PI * 2, level, Math.PI - level), '#7cc2dc', {
    transparent: true, opacity: 0.3, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false,
  }, false);
  water.position.y = mid;
  const top = mesh(new THREE.CircleGeometry(r * 0.97 * Math.sin(level), 36), '#9fd4e6', { transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false }, false);
  top.rotation.x = -Math.PI / 2;
  top.position.y = mid + r * 0.97 * Math.cos(level);
  group.add(seat, leg, foot, glass, rim, water, top);
  const stone = new THREE.SphereGeometry(0.022, 8, 6);
  const colours = ['#e8e2d4', '#c9b79c', '#8fa3a8', '#d98c5f'];
  for (let i = 0; i < 16; i += 1) {
    const turn = i * 2.4, out = (i % 5) * 0.025;
    const one = mesh(stone, colours[i % 4], { roughness: 0.8 }, false);
    one.position.set(Math.cos(turn) * out, stool + 0.03 + (i % 3) * 0.008, Math.sin(turn) * out);
    one.scale.set(1, 0.6, 1);
    group.add(one);
  }
  group.visible = false;
  return group;
}

/** A thin rod, one metre long along y and centred, to be stretched between two points. */
function rod(radius, color, more = {}) {
  const made = mesh(new THREE.CylinderGeometry(radius, radius, 1, 8), color, more, false);
  made.visible = false;
  return made;
}

/** Stretch a rod from one point to another. */
function stretch(rodMesh, from, to) {
  rodMesh.visible = true;
  c.subVectors(to, from);
  const long = c.length();
  rodMesh.position.copy(from).addScaledVector(c, 0.5);
  rodMesh.scale.set(1, long, 1);
  rodMesh.quaternion.setFromUnitVectors(UP, c.normalize());
}

/** Bits of dirt and dry leaves on the sand, in a strip: each sits at its place until swept. */
function dirt({ wide, deep }) {
  const group = new THREE.Group();
  const leaf = new THREE.CircleGeometry(0.06, 6);
  const crumb = new THREE.SphereGeometry(0.032, 6, 4);
  const colours = ['#7a5a2e', '#a07a3c', '#5e4422', '#b58a45'];
  for (let i = 0; i < 24; i += 1) {
    const one = i % 2 ? mesh(crumb, colours[i % 4], { roughness: 1 }, false) : mesh(leaf, colours[i % 4], { roughness: 1, side: THREE.DoubleSide }, false);
    if (!(i % 2)) one.rotation.x = -Math.PI / 2;
    const k = (i + 0.5) / 24;
    one.position.set(-wide / 2 + k * wide, 0.012, (((i * 7) % 5) / 4 - 0.5) * deep);
    one.rotation.z = i * 1.3;
    one.userData.x = one.position.x;
    group.add(one);
  }
  group.visible = false;
  return group;
}

AFRAME.registerComponent('petcarelife', {
  schema: {
    /** What happens on each step, in step order (the methods of that name below). */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    this.plan = petPlan();
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.shown = null;
    this.turning = null;
    this.reached = 0;
    this.since = 0;
    this.homes = {};

    const root = new THREE.Group();
    this.root = root;
    this.undo = new THREE.Matrix4();

    const { bowl, waterBowl: wb, dirt: d } = this.plan;
    this.foodMesh = foodBowl();
    this.waterMesh = waterBowl(wb.radius);
    this.fishMesh = fishBowl(bowl.radius, bowl.stool);
    this.dirtMesh = dirt(d);
    this.dirtMesh.position.set(d.x, 0, d.z);
    this.lead = rod(0.007, '#c0392b', { roughness: 0.6 });
    this.pour = rod(0.014, '#7fbfe0', { transparent: true, opacity: 0.7, roughness: 0.05, depthWrite: false });
    root.add(this.foodMesh, this.waterMesh, this.fishMesh, this.dirtMesh, this.lead, this.pour);
    this.el.setObject3D('life', root);

    fetchModels(this.el.sceneEl, ['girl']).then((models) => {
      if (this.left) return;
      this.girl = person(models, { kind: 'girl', height: this.plan.girl, tone: 2, own: { top: '#f2c230', bottom: '#2a7a8c' }, wear: { top: '#f2c230', bottom: '#2a7a8c' } }, true);
      this.gait = gaitOf(this.girl, { bounce: 0.35 });
      root.add(this.girl.mesh);
      // Said again, so the shadows are set on her now she has arrived.
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    this.girl?.free();
    this.root.traverse((object) => {
      if (!object.isMesh || object.isSkinnedMesh) return;
      object.geometry.dispose();
      object.material.dispose();
    });
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ helpers -- */

  /** Show her, standing at a place and facing a way. */
  at(x, z, facing) {
    const made = this.girl;
    made.mesh.visible = true;
    made.mesh.position.set(x, 0, z);
    made.mesh.rotation.y = facing;
    return made;
  },

  idle(t) { stand(this.girl, this.girl.pose, t, 2.1); },

  /** Walking from one place to another from second `from`: answers how far along she is (0 to 1). */
  going(t, from, start, end, pace = PACE) {
    const long = Math.hypot(end.x - start.x, end.z - start.z);
    const gone = Math.max(0, Math.min(long, (t - from) * pace));
    const k = long ? gone / long : 1;
    const made = this.at(start.x + (end.x - start.x) * k, start.z + (end.z - start.z) * k, Math.atan2(end.x - start.x, end.z - start.z));
    if (k > 0 && k < 1) walk(made, made.pose, gone, this.gait, t, 3);
    else stand(made, made.pose, t, 2.1);
    return k;
  },

  /** Turn her head to a place in the yard: `y` is how high. */
  gaze(x, y, z, much = 1) {
    const made = this.girl, p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + made.size.h * 0.9 + p[AT.y]), much);
  },

  atChild(much = 1) { this.gaze(CHILD.x, CHILD.y, CHILD.z, much); },

  /** Put a hand (`s` 1 or -1) at a place in the yard. */
  reach(s, x, y, z, much = 1) {
    const made = this.girl, p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(made, p, s, dx * Math.cos(facing) - dz * Math.sin(facing), y - at.y, dx * Math.sin(facing) + dz * Math.cos(facing), much);
  },

  /** Lean from the hips, the feet where they are; `sink` bends the knees. */
  lean(much, sink = 0) {
    const made = this.girl, p = made.pose, { h, hipWide, ankle } = made.size;
    p[AT.lean] += much;
    p[AT.z] -= much * h * 0.09;
    p[AT.y] -= sink * h;
    plant(made, p, 1, hipWide * 1.08, ankle, 0);
    plant(made, p, -1, -hipWide * 1.08, ankle, 0);
  },

  pose() {
    strike(this.girl);
    this.girl.mesh.updateWorldMatrix(true, true);
  },

  /** Where the middle of her hand is, in the yard. */
  hand(s, out) {
    const made = this.girl, k = made.size.foreArm;
    return out.set(s * made.hang[0] * k, made.hang[1] * k, made.hang[2] * k)
      .applyMatrix4(made.bones[s > 0 ? 'foreR' : 'foreL'].matrixWorld).applyMatrix4(this.undo);
  },

  /** A place in front of her: `ahead` metres before her, `across` to her +x side, `y` up. */
  infront(ahead, across, y) {
    const { position, rotation } = this.girl.mesh, f = rotation.y;
    return { x: position.x + Math.sin(f) * ahead + Math.cos(f) * across, y, z: position.z + Math.cos(f) * ahead - Math.sin(f) * across };
  },

  /** A lesson object (by its id), from the lesson's own element: where it is in the yard, or null. */
  objectAt(id, out) {
    const o = document.getElementById(id)?.object3D;
    if (!o || !o.visible) return null;
    o.getWorldPosition(out);
    out.applyMatrix4(this.undo);
    return o;
  },

  /**
   * One of the lesson's own things (by id) moved to a place in the yard and
   * turned by a quaternion, or (with no place) put back where the lesson
   * stood it. It is the lesson's own bucket that she picks up, not a second.
   */
  carry(id, place, turn) {
    const el = document.getElementById(id);
    if (!el?.object3D) return;
    const o = el.object3D;
    this.homes[id] ??= { at: o.position.clone(), turn: o.quaternion.clone() };
    if (!place || !o.parent) { o.position.copy(this.homes[id].at); o.quaternion.copy(this.homes[id].turn); return; }
    a.set(place.x, place.y, place.z);
    this.root.localToWorld(a);
    o.parent.worldToLocal(a);
    o.position.copy(a);
    if (turn) o.quaternion.copy(turn);
  },

  /** The fish bowl, at the place this step wants it. */
  bowlAt(where) {
    this.fishMesh.visible = true;
    this.fishMesh.position.set(where.x, 0, where.z);
  },

  /* ------------------------------------------------------- the pages -- */

  /** "Hello kids!": she waves at the child, her dog beside her. */
  hello(t) {
    const { hello } = this.plan.spots;
    this.at(hello.x, hello.z, hello.facing); this.idle(t);
    wave(this.girl, this.girl.pose, t, during(t, 0.4, 99), 1); this.atChild();
    this.pose();
  },

  // The animals alone: the girl stays out of these pages.
  dog() {}, cat() {}, rabbit() {}, parrot() {},

  /** "This is a fish.": the bowl on its stool, the fish going round in it (the lesson's). */
  fish() { this.bowlAt(this.plan.bowl.fish); },

  /** "Give your pet food every day.": she carries the bowl over, bends, puts it down, and watches the dog eat. */
  food(t) {
    const { spots, foodBowl: spot } = this.plan;
    const here = spots.food;
    const k = this.going(t, 0.3, here.from, here);
    const PUT = 3.6; // the second the bowl is on the sand
    this.foodMesh.visible = true;
    if (k < 1) {
      const held = this.infront(0.3, 0, 0.68);
      this.foodMesh.position.set(held.x, held.y, held.z);
      this.reach(1, held.x - 0.12, held.y + 0.03, held.z, 1);
      this.reach(-1, held.x + 0.12, held.y + 0.03, held.z, 1);
      this.gaze(held.x, held.y, held.z, 0.4);
      this.pose();
      return;
    }
    this.at(here.x, here.z, here.facing); this.idle(t);
    const arrive = 0.3 + Math.hypot(here.x - here.from.x, here.z - here.from.z) / PACE;
    const down = smooth((t - arrive) / (PUT - arrive));
    const bend = during(t, arrive, PUT + 0.6, 0.6);
    this.lean(0.55 * bend, 0.14 * bend);
    const held = this.infront(0.3, 0, 0.68);
    const x = held.x + (spot.x - held.x) * down, y = held.y * (1 - down), z = held.z + (spot.z - held.z) * down;
    this.foodMesh.position.set(x, y, z);
    const hands = 1 - smooth((t - PUT) / 0.5);
    this.reach(1, x - 0.12, y + 0.03, z, hands);
    this.reach(-1, x + 0.12, y + 0.03, z, hands);
    if (t < PUT + 0.6) this.gaze(x, y, z);
    else this.gaze(spot.x, 0.3, spot.z, 0.8);
    this.pose();
  },

  /** "Give your pet fresh, clean water.": she tips the bucket, the steel bowl fills; the cat comes and drinks. */
  water(t) {
    const { spots, waterBowl: wb } = this.plan;
    const here = spots.water;
    this.at(here.x, here.z, here.facing); this.idle(t);
    this.waterMesh.visible = true;
    this.waterMesh.position.set(wb.x, 0, wb.z);
    const FROM = 1.0, TO = 4.2;
    const tip = during(t, FROM, TO, 0.6);
    const level = 0.012 + 0.05 * smooth((t - FROM - 0.3) / (TO - FROM));
    this.waterMesh.userData.water.position.y = level;
    this.lean(0.3 * tip, 0.08 * tip);
    // The bucket in both hands, out over the bowl, tipped towards it.
    const over = { x: wb.x + (here.x - wb.x) * 0.42, z: wb.z + (here.z - wb.z) * 0.42 };
    const rest = this.infront(0.28, 0, 0.5);
    const place = { x: rest.x + (over.x - rest.x) * tip, y: 0.5 + 0.05 * tip, z: rest.z + (over.z - rest.z) * tip };
    const towards = Math.atan2(wb.x - here.x, wb.z - here.z);
    const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(towards), 0, -Math.sin(towards)), 1.1 * tip);
    this.carry('bucket', place, turn);
    this.reach(1, place.x, place.y + 0.3, place.z, 1);
    this.reach(-1, place.x + Math.sin(towards) * 0.12, place.y + 0.12, place.z + Math.cos(towards) * 0.12, 1);
    this.gaze(wb.x, 0.1, wb.z, 0.9);
    this.pose();
    // The water falling from the lip into the bowl, while it is tipped right over.
    if (tip > 0.75) {
      b.set(place.x + Math.sin(towards) * 0.16, place.y + 0.2, place.z + Math.cos(towards) * 0.16);
      stretch(this.pour, b, a.set(wb.x, level, wb.z));
    }
  },

  /** "Keep your pet's home clean.": she sweeps in front of the kennel; the dirt goes as the mop passes it. */
  clean(t) {
    const { spots, dirt: d } = this.plan;
    const here = spots.clean;
    this.at(here.x, here.z, here.facing); this.idle(t);
    this.dirtMesh.visible = true;
    // To and fro across the strip, starting at its near end and working along.
    const SWEEP = { from: 0.8, to: 7.5 };
    const on = during(t, SWEEP.from, SWEEP.to, 0.5);
    const along = clamp01((t - SWEEP.from) / (SWEEP.to - SWEEP.from));
    const front = d.x + d.wide / 2 - along * (d.wide + 0.3);
    const head = { x: front + 0.16 * Math.sin((t - SWEEP.from) * 3.4) * on, z: d.z + 0.04 };
    for (const bit of this.dirtMesh.children) {
      const gone = clamp01((d.x + bit.userData.x - front) / 0.25);
      bit.visible = gone < 1;
      bit.scale.setScalar(1 - gone * 0.6);
      bit.position.x = bit.userData.x - gone * 0.3;
    }
    // The mop stands on its head and leans its stick to her hands.
    const toward = { x: here.x - head.x, z: here.z - head.z };
    const flat = Math.hypot(toward.x, toward.z);
    const stick = new THREE.Vector3((toward.x / flat) * 0.55, 0.95, (toward.z / flat) * 0.55).normalize();
    const turn = new THREE.Quaternion().setFromUnitVectors(UP, stick);
    this.carry('mop', { x: head.x, y: 0, z: head.z }, turn);
    this.lean(0.22, 0.04);
    this.reach(1, head.x + stick.x * 1.0, stick.y * 1.0, head.z + stick.z * 1.0, 1);
    this.reach(-1, head.x + stick.x * 0.7, stick.y * 0.7, head.z + stick.z * 0.7, 1);
    this.gaze(head.x, 0, head.z, 0.9);
    this.pose();
  },

  /** "Take your dog for a walk every day.": across the yard, the dog beside her on its red lead. */
  walk(t) {
    const { spots, walk: w } = this.plan;
    this.going(t, w.from, spots.walk.from, spots.walk.to, w.pace);
    this.gaze(this.girl.mesh.position.x + 1, 0.5, this.girl.mesh.position.z + 0.6, 0.5);
    // The hand on the dog's side lower and out a little, holding the lead.
    const dog = this.objectAt('walkDog', b);
    if (dog) this.reach(1, this.girl.mesh.position.x + 0.05, 0.62, this.girl.mesh.position.z + 0.22, 0.8);
    this.pose();
    if (!dog) return;
    const f = dog.rotation.y;
    b.x += Math.sin(f) * 0.38; b.z += Math.cos(f) * 0.38; b.y = 0.6;
    const right = this.hand(1, c.set(0, 0, 0)).clone();
    stretch(this.lead, right, b);
  },

  /** "Be gentle. Pat your pet softly.": she bends over the dog and strokes its back, slowly. */
  gentle(t) {
    const { spots, gentleDog: g } = this.plan;
    const here = spots.gentle;
    this.at(here.x, here.z, here.facing); this.idle(t);
    const on = during(t, 0.6, 99, 0.6);
    this.lean(0.3 * on, 0.06 * on);
    const stroke = 0.5 - 0.5 * Math.cos((t - 0.6) * 2.2);
    this.reach(-1, g.x - 0.42 + stroke * 0.4, 0.68 - 0.02 * Math.sin((t - 0.6) * 4.4), g.z + 0.04, on);
    if (t < 4.5) this.gaze(g.x, 0.7, g.z);
    else this.atChild(smooth((t - 4.5) / 0.6));
    this.pose();
  },

  /** "When a pet is sick, we take it to the vet.": she watches the dog go up to the vet. */
  vet(t) {
    const { spots, vet } = this.plan;
    const here = spots.vet;
    this.at(here.x, here.z, here.facing); this.idle(t);
    this.gaze(vet.dog.x, 0.5, vet.dog.z, 0.8);
    this.pose();
  },

  /** "Love your pets!": she waves; every pet is there, the fish in its bowl. */
  bye(t) {
    const { bye } = this.plan.spots;
    this.at(bye.x, bye.z, bye.facing); this.idle(t);
    wave(this.girl, this.girl.pose, t, during(t, 0.3, 99), 1); this.atChild();
    this.pose();
    this.bowlAt(this.plan.bowl.bye);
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
    if (!this.girl) return;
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
    this.girl.mesh.visible = false;
    for (const thing of [this.foodMesh, this.waterMesh, this.fishMesh, this.dirtMesh, this.lead, this.pour]) thing.visible = false;
    for (const id of Object.keys(this.homes)) this.carry(id, null);

    this[act](into);
  },
});
