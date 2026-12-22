/**
 * What makes each sound in the "Sounds around me" lesson, and makes it in
 * time with the sound: the door bell's button lights as it rings, the cooker
 * whistles a jet of steam, the phone shakes on the table with its screen lit,
 * rain falls on the tin roof of the shed and splashes, the temple bell swings,
 * the clock's red hand jumps with each tick, the door jolts at each knock,
 * and the two children clap. Rings of sound go out from whatever is making
 * the noise, so the child can find it. The car and the train are lesson
 * objects that drive themselves (behaviours/perform.js); the rings follow
 * them here.
 *
 * The place (app/stages/awaazghar.json) is the paved verandah of a house by a
 * street. This draws what has to move: the stove, the shrine and its bell, the
 * verandah posts and the clock, the table and the phone, the front wall with
 * its door, the shed with its tin roof and the rain, and the two children.
 *
 * As in commlife.js, nothing here remembers anything: each frame asks "it is
 * second 3 of the step called `listen:cooker`, what is happening?", and the
 * answer is a sum. So a paused lesson holds still, a step gone back to starts
 * again, and thirty headsets agree.
 *
 * Where everything stands, which sound each step plays and when, is
 * sound-plan.js; `acts` is written into the place by tools/build/soundsaround.js.
 *
 * Also `soundsource`: nothing to see. A lesson object needs a body to carry
 * its `sound` and the second it is made (`perform.calls`), and this is it.
 */

import { ACTS, CALL, SOUNDS, soundPlan, trainNose } from './sound-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { clap, lookAt, stand, wave } from './people-moves.js';
import { AT, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
/** How long the dark of a turned page lasts, in milliseconds. */
const PAGE = 230;
const LONG = Object.fromEntries(SOUNDS.map(({ id, long }) => [id, long]));

/** When the phone rings, in seconds into its sound: two rings with a gap (phonering.mp3). */
const RINGS = [[0, 1.25], [2.5, 3.75]];
/** When the door bell chimes: twice, a second apart (doorbell.mp3). */
const CHIMES = [0, 1.1];
/** When the knocks fall: three, a pause, three more (doorknock.mp3). */
const KNOCKS = [0, 0.42, 0.84, 2.0, 2.42, 2.84];
/** How often the clock ticks (clocktick.mp3). */
const TICK = 0.75;

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const disc = (r, h, n = 24) => new THREE.CylinderGeometry(r, r, h, n);

/** A thing made of plain colours, as one mesh, casting a shadow. */
function thing(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = true;
  return mesh;
}

/* ---------------------------------------------------- what stands still -- */

/** The counter of the open kitchen and the stove on it; the verandah posts and their beam; the small table; the front wall and the door's posts; the shed's posts. */
function fixtures(plan) {
  const { counter, posts, table, wall, door, shed, shrine } = plan;
  const parts = [];
  const add = (geometry, matrix, color) => parts.push({ geometry, matrix, color });

  // The counter: a slab of grey stone on a white-washed base, and a steel stove with two black burners.
  const c = counter;
  const rot = (x, z) => [c.x + x * Math.cos(c.turn) + z * Math.sin(c.turn), c.z - x * Math.sin(c.turn) + z * Math.cos(c.turn)];
  let [x, z] = rot(0, 0);
  add(box(c.long, c.top - 0.06, c.deep), place(x, (c.top - 0.06) / 2, z, { ry: c.turn }), '#e9e2d4');
  add(box(c.long + 0.06, 0.06, c.deep + 0.05), place(x, c.top - 0.03, z, { ry: c.turn }), '#6f6a66');
  [x, z] = rot(0.12, 0);
  add(box(0.66, 0.07, 0.38), place(x, c.top + 0.035, z, { ry: c.turn }), '#b8bcc0');
  for (const side of [-0.16, 0.16]) {
    [x, z] = rot(0.12 + side, 0);
    add(disc(0.075, 0.02), place(x, c.top + 0.08, z), '#1e1e1e');
  }
  // The shelf under the counter, with steel pots on it.
  for (const [px, r, h] of [[-0.42, 0.11, 0.16], [-0.12, 0.09, 0.13], [0.3, 0.12, 0.12]]) {
    [x, z] = rot(px, 0.12);
    add(disc(r, h, 18), place(x, 0.3 + h / 2, z), '#c9ccd0');
  }

  // The little shrine: a white plinth, a niche with a saffron cloth and a lamp, a small roof, and the bracket the bell hangs from.
  const s = shrine;
  const srot = (dx, dz) => [s.x + dx * Math.cos(s.turn) + dz * Math.sin(s.turn), s.z - dx * Math.sin(s.turn) + dz * Math.cos(s.turn)];
  [x, z] = srot(0, 0);
  add(box(0.9, s.plinth, 0.6), place(x, s.plinth / 2, z, { ry: s.turn }), '#f1ece2');
  add(box(0.8, 0.85, 0.52), place(x, s.plinth + 0.425, z, { ry: s.turn }), '#f6f1e6');
  [x, z] = srot(0, 0.2);
  add(box(0.56, 0.6, 0.14), place(x, s.plinth + 0.4, z, { ry: s.turn }), '#7a2a12');
  [x, z] = srot(0, 0.24);
  add(box(0.3, 0.36, 0.08), place(x, s.plinth + 0.3, z, { ry: s.turn }), '#f08a1c');
  add(disc(0.045, 0.03, 12), place(x, s.plinth + 0.13, z + 0.02), '#b5651d');
  [x, z] = srot(0, 0);
  add(new THREE.ConeGeometry(0.62, 0.42, 4), place(x, s.plinth + 1.06, z, { ry: s.turn + Math.PI / 4 }), '#c8492c');
  add(box(0.06, 0.06, 0.06), place(x, s.plinth + 1.3, z), '#e0a526');

  // The verandah posts and the beam across them.
  for (const side of [-1, 1]) add(box(0.2, posts.high, 0.2), place(side * posts.x, posts.high / 2, posts.z), '#d9c7a8');
  add(box(posts.x * 2 + 0.4, 0.22, 0.26), place(0, posts.high + 0.11, posts.z), '#8a5a33');

  // The table: a wooden top on four legs.
  add(box(0.62, 0.04, 0.48), place(table.x, table.top - 0.02, table.z), '#8b5a2b');
  for (const [lx, lz] of [[-0.27, -0.2], [0.27, -0.2], [-0.27, 0.2], [0.27, 0.2]]) add(box(0.04, table.top - 0.04, 0.04), place(table.x + lx, (table.top - 0.04) / 2, table.z + lz), '#6b4320');

  // The front wall, waist high and white-washed, with a coping on top, and a gap for the door.
  const gapL = door.x - door.wide / 2 - door.post, gapR = door.x + door.wide / 2 + door.post;
  for (const [from, to] of [[wall.from, gapL], [gapR, wall.to]]) {
    const long = to - from, mid = (from + to) / 2;
    add(box(long, wall.high, 0.24), place(mid, wall.high / 2, wall.z), '#ece5d6');
    add(box(long + 0.04, 0.07, 0.3), place(mid, wall.high + 0.035, wall.z), '#b9a98d');
  }
  // The door's two posts and the lintel over it.
  for (const side of [-1, 1]) add(box(door.post, door.top, door.post), place(door.x + side * (door.wide / 2 + door.post / 2), door.top / 2, door.z), '#e2d6bf');
  add(box(door.wide + door.post * 2 + 0.1, 0.18, door.post + 0.06), place(door.x, door.top + 0.09, door.z), '#c9b48e');

  // The shed's four posts and the bicycle-high bench under it.
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const h = sz < 0 ? shed.high : shed.low;
    add(box(0.09, h, 0.09), place(shed.x + sx * (shed.wide / 2 - 0.08), h / 2, shed.z + sz * (shed.deep / 2 - 0.08)), '#5d4632');
  }
  add(box(1.4, 0.06, 0.4), place(shed.x, 0.45, shed.z - 0.4), '#8b5a2b');
  for (const lx of [-0.62, 0.62]) add(box(0.06, 0.42, 0.36), place(shed.x + lx, 0.21, shed.z - 0.4), '#6b4320');

  return thing(parts);
}

/** The tin roof of the shed: corrugated, sloping down to the front, with a darker gutter along its front edge. */
function tinRoof(shed) {
  const long = Math.hypot(shed.deep + 0.3, shed.high - shed.low);
  const g = new THREE.PlaneGeometry(shed.wide + 0.3, long, 48, 1);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i += 1) p.setZ(i, 0.022 * Math.sin(p.getX(i) * 40));
  g.computeVertexNormals();
  const roof = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#8d989f', metalness: 0.55, roughness: 0.42, side: THREE.DoubleSide }));
  roof.rotation.x = -Math.PI / 2 + Math.atan2(shed.high - shed.low, shed.deep + 0.3);
  roof.position.set(shed.x, (shed.high + shed.low) / 2 + 0.04, shed.z);
  roof.userData.castShadow = true;
  roof.userData.receiveShadow = true;
  return roof;
}

/** The door: a wooden panel with two sunk panels and a ring knocker; hinged on its left. Its own origin is the hinge, at the foot. */
function doorLeaf(door) {
  const w = door.wide - 0.04, h = door.high;
  const leaf = thing([
    { geometry: box(w, h, 0.06), matrix: place(w / 2, h / 2, 0), color: '#7b4524' },
    { geometry: box(w * 0.72, h * 0.34, 0.02), matrix: place(w / 2, h * 0.72, 0.035), color: '#64361b' },
    { geometry: box(w * 0.72, h * 0.34, 0.02), matrix: place(w / 2, h * 0.29, 0.035), color: '#64361b' },
    { geometry: new THREE.TorusGeometry(0.05, 0.01, 8, 18), matrix: place(w * 0.82, h * 0.52, 0.05), color: '#caa03a' },
    { geometry: disc(0.02, 0.03, 10), matrix: place(w * 0.82, h * 0.56, 0.04, { rx: Math.PI / 2 }), color: '#caa03a' },
  ]);
  const hinge = new THREE.Group();
  hinge.position.set(door.x - door.wide / 2 + 0.02, 0.02, door.z);
  hinge.add(leaf);
  return { hinge, leaf };
}

/** The door bell's button on the right post: a white plate and a round button that glows when pressed. */
function bellButton(button) {
  const plate = thing([{ geometry: box(0.1, 0.14, 0.02), matrix: place(0, 0, 0), color: '#f4f1ea' }], false);
  const glow = new THREE.MeshStandardMaterial({ color: '#f5c542', emissive: '#ffb000', emissiveIntensity: 0 });
  const knob = new THREE.Mesh(disc(0.03, 0.02, 16), glow);
  knob.rotation.x = Math.PI / 2;
  knob.position.z = 0.015;
  plate.add(knob);
  plate.position.set(button.x, button.y, button.z);
  return { plate, glow };
}

/** The clock on the beam: a white face in a dark rim, twelve marks, the hour and minute hands and a red second hand. */
function wallClock(clock) {
  const group = new THREE.Group();
  group.position.set(clock.x, clock.y, clock.z);
  const parts = [
    { geometry: disc(clock.r + 0.025, 0.05, 40), matrix: place(0, 0, 0, { rx: Math.PI / 2 }), color: '#3b2a1e' },
    { geometry: disc(clock.r, 0.052, 40), matrix: place(0, 0, 0.002, { rx: Math.PI / 2 }), color: '#fbf8f0' },
  ];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2, big = i % 3 === 0;
    parts.push({ geometry: box(big ? 0.022 : 0.012, big ? 0.05 : 0.03, 0.01), matrix: place(Math.sin(a) * clock.r * 0.84, Math.cos(a) * clock.r * 0.84, 0.03, { rz: -a }), color: '#222' });
  }
  // A little hook up to the beam.
  parts.push({ geometry: box(0.02, 0.1, 0.02), matrix: place(0, clock.r + 0.06, -0.01), color: '#3b2a1e' });
  group.add(thing(parts));
  const hand = (long, wide, colour, z) => {
    const mesh = thing([{ geometry: box(wide, long, 0.008), matrix: place(0, long / 2 - 0.02, 0), color: colour }], false);
    mesh.position.z = z;
    group.add(mesh);
    return mesh;
  };
  const hour = hand(clock.r * 0.55, 0.026, '#1d1d1d', 0.034);
  const minute = hand(clock.r * 0.8, 0.018, '#1d1d1d', 0.04);
  const second = hand(clock.r * 0.88, 0.008, '#d62828', 0.046);
  hour.rotation.z = -(4.25 / 12) * Math.PI * 2;
  minute.rotation.z = -(3 / 12) * Math.PI * 2;
  group.add(thing([{ geometry: disc(0.018, 0.02, 12), matrix: place(0, 0, 0.05, { rx: Math.PI / 2 }), color: '#d62828' }], false));
  return { group, second };
}

/** The brass bell: a cup with a lip and a clapper, on a chain from the bracket. Its own origin is where the chain hangs from. */
function templeBell(bell) {
  const pivot = new THREE.Group();
  pivot.position.set(bell.x, bell.y, bell.z);
  const brass = '#c79a2e';
  const body = thing([
    { geometry: box(0.012, bell.drop - 0.08, 0.012), matrix: place(0, -(bell.drop - 0.08) / 2, 0), color: '#6d5a2a' },
    { geometry: disc(0.03, 0.04, 14), matrix: place(0, -bell.drop + 0.06, 0), color: brass },
    { geometry: new THREE.CylinderGeometry(0.045, 0.11, 0.17, 26, 1, true), matrix: place(0, -bell.drop - 0.04, 0), color: brass },
    { geometry: new THREE.TorusGeometry(0.11, 0.012, 8, 26), matrix: place(0, -bell.drop - 0.125, 0, { rx: Math.PI / 2 }), color: '#a87d1f' },
    { geometry: new THREE.SphereGeometry(0.03, 12, 8), matrix: place(0, -bell.drop - 0.1, 0), color: '#8a6a22' },
  ]);
  pivot.add(body);
  return { pivot, body };
}

/** The bracket the bell hangs from, out from the shrine's roof. */
function bellBracket(bell, shrine) {
  const sx = shrine.x, sz = shrine.z, top = shrine.plinth + 0.95;
  const dx = bell.x - sx, dz = bell.z - sz, long = Math.hypot(dx, dz);
  return thing([
    { geometry: box(0.04, 0.04, long), matrix: place(sx + dx / 2, bell.y + 0.02, sz + dz / 2, { ry: Math.atan2(dx, dz) }), color: '#3a2c20' },
    { geometry: box(0.04, bell.y - top + 0.04, 0.04), matrix: place(sx + dx * 0.15, (bell.y + top) / 2, sz + dz * 0.15), color: '#3a2c20' },
  ]);
}

/** The mobile phone, lying on the table: a dark slab with a screen that lights up when it rings. */
function mobile(phone) {
  const group = new THREE.Group();
  group.position.set(phone.x, phone.y + 0.008, phone.z);
  group.scale.setScalar(1.6);
  group.add(thing([{ geometry: box(0.075, 0.012, 0.15), matrix: place(0, 0.006, 0), color: '#22252b' }]));
  const lit = new THREE.MeshStandardMaterial({ color: '#2b3340', emissive: '#59b0ff', emissiveIntensity: 0 });
  const screen = new THREE.Mesh(box(0.064, 0.002, 0.128), lit);
  screen.position.y = 0.0125;
  group.add(screen);
  return { group, lit };
}

/* ---------------------------------------------------------- what moves -- */

/** Puffs of steam out of the cooker's whistle: soft white balls going up, growing and fading. */
function steamPuffs(n) {
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false, roughness: 1 });
  return Array.from({ length: n }, () => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), material);
    puff.userData.castShadow = false;
    puff.visible = false;
    return puff;
  });
}

/** Rings going out from a sound: flat bands, turned to face the child. */
function soundRings(n) {
  return Array.from({ length: n }, () => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), new THREE.MeshBasicMaterial({ color: '#fff4c2', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    ring.userData.castShadow = false;
    ring.visible = false;
    return ring;
  });
}

/** The rain over the shed: a grey cloud, falling streaks, and splashes where they hit the tin. */
function rainOver(shed) {
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#6f7a86', transparent: true, opacity: 0, depthWrite: false, roughness: 1 });
  const cloud = new THREE.Group();
  for (const [x, y, z, r] of [[-0.9, 0, 0, 0.6], [0, 0.15, 0.1, 0.8], [0.9, 0, -0.1, 0.6], [0.4, -0.1, 0.5, 0.55], [-0.4, -0.05, -0.5, 0.55]]) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), cloudMat);
    ball.position.set(x, y, z);
    ball.scale.y = 0.62;
    ball.userData.castShadow = false;
    cloud.add(ball);
  }
  cloud.position.set(shed.x, shed.high + 1.0, shed.z);
  cloud.scale.setScalar(0.62);
  const N = 140;
  const drops = new THREE.InstancedMesh(new THREE.BoxGeometry(0.008, 0.2, 0.008), new THREE.MeshBasicMaterial({ color: '#cfe4f5', transparent: true, opacity: 0.85, depthWrite: false }), N);
  const splashes = new THREE.InstancedMesh(new THREE.RingGeometry(0.6, 1, 14), new THREE.MeshBasicMaterial({ color: '#e8f3fb', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }), N);
  drops.userData.castShadow = false;
  splashes.userData.castShadow = false;
  drops.frustumCulled = false;
  splashes.frustumCulled = false;
  // Where each drop falls, the same every time: across the roof and a little beyond its front edge, where the drips come off.
  const seeds = Array.from({ length: N }, (_, i) => {
    const r = (k) => { const v = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    return { x: (r(1) - 0.5) * (shed.wide + 0.2), z: (r(2) - 0.5) * (shed.deep + 0.2), phase: r(3), drip: i % 7 === 0 };
  });
  return { cloud, cloudMat, drops, splashes, seeds };
}

/* ---------------------------------------------------------- component -- */

AFRAME.registerComponent('soundsource', { schema: {} });

AFRAME.registerComponent('soundlife', {
  schema: {
    /** What happens on each step, in step order (see ACTS in sound-plan.js). */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    this.plan = soundPlan();
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    this.shown = null;
    this.turning = null;
    this.reached = 0;
    this.since = 0;
    const plan = this.plan;

    const root = new THREE.Group();
    this.root = root;
    this.undo = new THREE.Matrix4();
    root.add(fixtures(plan), tinRoof(plan.shed), bellBracket(plan.bell, plan.shrine));
    this.door = doorLeaf(plan.door);
    this.button = bellButton(plan.button);
    this.clock = wallClock(plan.clock);
    this.bell = templeBell(plan.bell);
    this.phone = mobile(plan.phone);
    this.steam = steamPuffs(14);
    this.rings = soundRings(4);
    this.rain = rainOver(plan.shed);
    root.add(this.door.hinge, this.button.plate, this.clock.group, this.bell.pivot, this.phone.group, ...this.steam, ...this.rings,
      this.rain.cloud, this.rain.drops, this.rain.splashes);
    this.el.setObject3D('life', root);

    const { kids } = plan;
    fetchModels(this.el.sceneEl, ['girl', 'boy']).then((models) => {
      if (this.left) return;
      const make = (kind, height, tone, own) => person(models, { kind, height, tone, own, wear: own }, true);
      this.people = {
        girl: make('girl', kids.girl.height, 0, { top: '#f2c84b', bottom: '#2f9a7a' }),
        boy: make('boy', kids.boy.height, 1, { top: '#e0603a', bottom: '#3b4a6b' }),
      };
      for (const made of Object.values(this.people)) root.add(made.mesh);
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

  /** Where a sound is coming from, in the place, `u` seconds into it. */
  source(id, u, act) {
    const p = this.plan;
    switch (id) {
      case 'doorbell': return [p.button.x, p.button.y, p.button.z + 0.05];
      case 'knock': return [p.door.x, 1.35, p.door.z + 0.1];
      case 'cooker': return [p.cooker.x, p.cooker.y + p.cooker.whistle + 0.1, p.cooker.z];
      case 'phone': return [p.phone.x, p.phone.y + 0.1, p.phone.z];
      case 'rain': return [p.shed.x, p.shed.high + 0.3, p.shed.z];
      case 'horn': return [p.car.stop.x, 1.0, p.car.stop.z];
      case 'bell': return [p.bell.x, p.bell.y - p.bell.drop - 0.05, p.bell.z];
      case 'clock': return [p.clock.x, p.clock.y, p.clock.z + 0.06];
      case 'train': return [trainNose(u), 2.4, p.rail.z];
      case 'clap': return [(p.kids.girl.x + p.kids.boy.x) / 2, 1.0, (p.kids.girl.z + p.kids.boy.z) / 2];
      default: return null;
    }
  },

  /** A child standing at their place, facing the child watching, looking at a place if given one. */
  kid(who, t, look) {
    const made = this.people[who];
    const spot = this.plan.kids[who];
    made.mesh.visible = true;
    made.mesh.position.set(spot.x, 0.02, spot.z);
    made.mesh.rotation.y = -spot.x * 0.12;
    stand(made, made.pose, t, who.length * 0.7);
    const [x, y, z] = look ?? [0, 1.15, 0];
    const facing = made.mesh.rotation.y, dx = x - spot.x, dz = z - spot.z;
    lookAt(made.pose, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (made.size.h * 0.9 + made.pose[AT.y]), 1);
    return made;
  },

  /** The rings going out from where the sound is, for as long as it lasts. */
  ripple(at, u, long) {
    if (!at || u < 0 || u > long + 0.6) return;
    const camera = this.el.sceneEl.camera;
    const q = camera ? camera.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
    const parent = new THREE.Quaternion().setFromRotationMatrix(this.root.matrixWorld).invert();
    this.rings.forEach((ring, i) => {
      const age = (u - i * 0.3) % 1.2;
      const born = u - i * 0.3 - age;
      if (u - i * 0.3 < 0 || born > long) return;
      ring.visible = true;
      ring.position.set(...at);
      ring.quaternion.copy(parent).multiply(q);
      ring.scale.setScalar(0.12 + age * 0.55);
      ring.material.opacity = 0.85 * (1 - age / 1.2);
    });
  },

  /* ------------------------------------------------------- the sounds -- */

  /** Each sound's thing making it, `u` seconds after the sound began (below 0: not yet). */
  make(id, u, t) {
    const p = this.plan;
    if (id === 'doorbell') {
      const pressed = CHIMES.some((c) => u >= c && u < c + 0.45);
      this.button.glow.emissiveIntensity = pressed ? 2.2 : 0;
    } else if (id === 'knock') {
      const jolt = KNOCKS.reduce((sum, k) => sum + (u >= k ? Math.exp(-(u - k) * 22) : 0), 0);
      this.door.leaf.position.z = -0.035 * Math.min(1, jolt);
      this.door.leaf.rotation.y = 0.02 * Math.min(1, jolt);
    } else if (id === 'cooker') {
      const on = during(u, 0, LONG.cooker - 0.2, 0.15);
      const top = [p.cooker.x, p.cooker.y + p.cooker.whistle, p.cooker.z];
      this.steam.forEach((puff, i) => {
        const age = (u - i * 0.13) % 1.8;
        if (u - i * 0.13 < 0 || u - i * 0.13 - age > LONG.cooker - 0.3 || on <= 0) return;
        puff.visible = true;
        puff.position.set(top[0] + Math.sin(i * 2.1) * 0.03 * age, top[1] + 0.05 + age * 0.75, top[2] + Math.cos(i * 1.7) * 0.03 * age);
        puff.scale.setScalar(0.03 + age * 0.09);
        puff.material.opacity = 0.7;
      });
    } else if (id === 'phone') {
      const ringing = RINGS.some(([a, b]) => u >= a && u < b);
      this.phone.lit.emissiveIntensity = ringing || (u > 0 && u < RINGS[1][1]) ? 1.4 : 0;
      if (ringing) {
        this.phone.group.position.x = p.phone.x + 0.006 * Math.sin(u * 90);
        this.phone.group.rotation.y = 0.06 * Math.sin(u * 70);
      }
    } else if (id === 'rain') {
      this.rainfall(u);
    } else if (id === 'bell') {
      const k = during(u, 0, LONG.bell, 0.5);
      this.bell.pivot.rotation.z = 0.42 * k * Math.sin(u * 5.2);
      this.bell.pivot.rotation.x = 0.1 * k * Math.sin(u * 5.2 + 0.6);
    } else if (id === 'clap') {
      // Hands meet twice a second, with the claps in the sound (clapping.mp3).
      for (const who of ['girl', 'boy']) {
        const made = this.people[who];
        clap(made, made.pose, u + 0.25, during(u, -0.2, 3.1, 0.2), 2);
      }
    }
  },

  /** Rain on the shed, `u` seconds into its sound: the cloud darkens in, the streaks fall onto the tin and splash, and drip off the front edge. */
  rainfall(u) {
    const { shed } = this.plan;
    const { cloud, cloudMat, drops, splashes, seeds } = this.rain;
    const heavy = during(u, -0.6, LONG.rain + 0.4, 0.8);
    cloudMat.opacity = 0.92 * heavy;
    cloud.visible = heavy > 0;
    if (heavy <= 0) return;
    drops.visible = splashes.visible = true;
    const m = new THREE.Matrix4(), hide = new THREE.Matrix4().makeScale(0, 0, 0);
    const top = shed.high + 0.9, fall = 7.5;
    seeds.forEach((s, i) => {
      // The roof's height under this drop: high at the back, low at the front; a drip falls past the front edge to the ground.
      const roofY = s.drip ? 0.02 : shed.high - ((s.z + shed.deep / 2) / shed.deep) * (shed.high - shed.low);
      const z = s.drip ? shed.deep / 2 + 0.18 : s.z;
      const from = s.drip ? shed.low : top;
      const time = (from - roofY) / fall;
      const k = ((u * (1 / time) * 0.5 + s.phase) % 1) * time * 2;
      if (k < time && u > 0 && heavy > 0.3) {
        m.makeTranslation(shed.x + s.x, from - k * fall, shed.z + z);
        drops.setMatrixAt(i, m);
      } else drops.setMatrixAt(i, hide);
      const after = k - time;
      if (after >= 0 && after < 0.22 && u > 0) {
        const r = 0.02 + after * 0.35;
        m.compose(new THREE.Vector3(shed.x + s.x, roofY + 0.03, shed.z + z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + (s.drip ? 0 : 0.18), 0, 0)), new THREE.Vector3(r, r, r));
        splashes.setMatrixAt(i, m);
      } else splashes.setMatrixAt(i, hide);
    });
    drops.instanceMatrix.needsUpdate = true;
    splashes.instanceMatrix.needsUpdate = true;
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
    let into = stepSeconds();
    let act = this.acts[Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1))] ?? 'hello';
    // The listen and name pages of one sound are the same place: no blink between them.
    const same = (a, b) => a && b && a.split(':')[1] && a.split(':')[1] === b.split(':')[1];
    if (!same(act, this.shown) && !this.turned(act)) {
      act = this.shown;
      into = this.reached + (performance.now() - this.since) / 1000;
    } else {
      this.shown = act;
    }
    this.reached = into;
    this.since = performance.now();

    this.root.updateWorldMatrix(true, false);
    const [kind, id] = act.split(':');
    const u = id ? into - CALL[kind] : -1;

    // Everything at rest, then the one sound of this page made.
    this.button.glow.emissiveIntensity = 0;
    this.door.leaf.position.z = 0;
    this.door.leaf.rotation.y = 0;
    this.phone.lit.emissiveIntensity = 0;
    this.phone.group.position.x = this.plan.phone.x;
    this.phone.group.rotation.y = 0;
    this.bell.pivot.rotation.set(0, 0, 0);
    for (const mesh of [...this.steam, ...this.rings]) mesh.visible = false;
    this.rain.cloud.visible = this.rain.drops.visible = this.rain.splashes.visible = false;
    // The clock never stops: its red hand jumps with each tick, in step with the ticking when it is heard.
    this.clock.second.rotation.z = -Math.floor((into - (id === 'clock' ? CALL[kind] : 0)) / TICK) * (Math.PI / 30);

    if (this.people) {
      const looking = id && u > -0.3 && u < LONG[id] + 1.2 ? this.source(id, u) : null;
      for (const who of ['girl', 'boy']) this.kid(who, into + who.length, id === 'clap' ? null : looking);
      if (act === 'hello' || act === 'bye') {
        wave(this.people.girl, this.people.girl.pose, into, during(into, 0.3, 99), 1);
        wave(this.people.boy, this.people.boy.pose, into + 0.4, during(into, 0.6, 99), -1);
      }
    }
    if (id) {
      this.make(id, u, into);
      this.ripple(this.source(id, u), u, LONG[id]);
    }
    if (this.people) for (const made of Object.values(this.people)) strike(made);
  },
});
