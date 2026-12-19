/**
 * The children's tooth clinic of the our-teeth lesson, and what happens in it
 * on each step:
 *
 *   hello    the girl and the dentist wave; the friendly tooth on the counter bobs and smiles
 *   milk     the dentist shows the big model of the teeth: a milk tooth wobbles, falls out, and a new one grows in its place
 *   front    the front teeth of the model light up and bite; the girl bites an apple, and the bite is gone from it
 *   back     the back teeth light up and grind; the girl chews
 *   brush    the girl brushes her teeth at the basin, in front of the mirror, with froth at her mouth
 *   updown   the dentist brushes the big model with a big brush: up and down, then round and round
 *   rinse    the girl drinks from her cup, swishes, and spits into the basin
 *   sweets   sweets on the plate: the friendly tooth frowns, shivers, and brown spots come on it
 *   fruit    fruit on the plate: the spots go, it smiles, it shines and hops
 *   dentist  the girl sits in the dentist's chair under the lamp; the dentist looks in her mouth with a little mirror
 *   bye      everybody waves, and the friendly tooth hops
 *
 * The sweets and the fruit are models, and the lesson's own (they are shown
 * on their steps by tools/build/ourteeth.js); everything else is drawn here.
 *
 * As in airlife.js, nothing here remembers anything: each frame everything is
 * asked "it is second 3 of the step called `rinse`, where are you?", and the
 * answer is a sum. So a paused lesson holds still, a step gone back to starts
 * again, and thirty headsets agree. Each step is one page, and between two
 * pages the view blinks (see `turned`).
 *
 * Where everything stands is `teethPlan` in teeth-plan.js; `acts` is what
 * happens on each step, written into the place by tools/build/ourteeth.js.
 */

import { ACTS, teethPlan } from './teeth-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { lookAt, stand, wave } from './people-moves.js';
import { AT, graspAt, plant, still, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
const lerp = (a, b, k) => a + (b - a) * k;
/** How long the dark of a turned page lasts, in milliseconds. */
const PAGE = 230;
/** Where on a person their mouth is, as parts of their height from the joint of the head. */
const MOUTH = { up: 0.056, out: 0.082 };
const DROPS = 22;

const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
const ahead = new THREE.Vector3(), side = new THREE.Vector3(), over = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const dummy = new THREE.Object3D();
const WHITE = new THREE.Color('#ffffff'), GOLD = new THREE.Color('#ffc23a');

const box = (w, h, d, x, y, z, color, more = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, more), color });
const ball = (r, x, y, z, color, sx = 1, sy = 1, sz = 1) => ({ geometry: new THREE.SphereGeometry(r, 12, 9), matrix: place(x, y, z, { sx, sy, sz }), color });

/** One mesh of merged parts, in the shared flat material. */
function thing(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A mesh in a material of its own. */
function shaded(geometry, material, shadow = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* ----------------------------------------------------------- the place -- */

/**
 * The shell of the room: the tiled floor, three walls, the ceiling, a window
 * and a poster. None of it throws a shadow, so the sun comes in from the open
 * side behind the child and every chair and person throws theirs on the floor.
 */
function shell(plan) {
  const { room } = plan;
  const wide = room.right - room.left, deep = room.near - room.back, mid = (room.left + room.right) / 2, midZ = (room.near + room.back) / 2;
  const parts = [];
  // The floor: pale tiles, with thin grey joints between them.
  parts.push(box(wide, 0.02, deep, mid, 0.0, midZ, '#e9e6df'));
  for (let x = room.left + 0.6; x < room.right; x += 0.6) parts.push(box(0.012, 0.004, deep, x, 0.012, midZ, '#c9c4ba'));
  for (let z = room.back + 0.6; z < room.near; z += 0.6) parts.push(box(wide, 0.004, 0.012, mid, 0.012, z, '#c9c4ba'));
  // The walls: mint above, a deeper band below, and a white skirting.
  const wall = '#dcefe9', dado = '#7fc4b4';
  parts.push(box(wide, room.high, 0.1, mid, room.high / 2, room.back - 0.05, wall));
  parts.push(box(wide, 1.05, 0.02, mid, 0.525, room.back + 0.01, dado));
  for (const s of [-1, 1]) {
    const x = s < 0 ? room.left : room.right;
    parts.push(box(0.1, room.high, deep, x + s * 0.05, room.high / 2, midZ, wall));
    parts.push(box(0.02, 1.05, deep, x - s * 0.01, 0.525, midZ, dado));
  }
  parts.push(box(wide, 0.06, deep, mid, room.high + 0.03, midZ, '#f4f4f0'));
  // A window in the back wall, on the left: a white frame round panes of sky.
  const win = { x: -1.75, y: 1.75, w: 1.3, h: 1.0 };
  parts.push(box(win.w + 0.12, win.h + 0.12, 0.05, win.x, win.y, room.back + 0.02, '#ffffff'));
  parts.push(box(win.w, win.h, 0.03, win.x, win.y, room.back + 0.04, '#a9d4ee'));
  parts.push(box(0.05, win.h, 0.04, win.x, win.y, room.back + 0.06, '#ffffff'));
  parts.push(box(win.w, 0.05, 0.04, win.x, win.y, room.back + 0.06, '#ffffff'));
  // A poster on the back wall, on the right: a smiling tooth on yellow.
  const po = { x: 1.6, y: 1.65, w: 0.8, h: 1.0 };
  parts.push(box(po.w, po.h, 0.02, po.x, po.y, room.back + 0.03, '#ffd43b'));
  parts.push(ball(0.2, po.x, po.y + 0.08, room.back + 0.05, '#ffffff', 1.1, 1, 0.15));
  parts.push(box(0.09, 0.2, 0.03, po.x - 0.1, po.y - 0.14, room.back + 0.05, '#ffffff', { rz: 0.15 }));
  parts.push(box(0.09, 0.2, 0.03, po.x + 0.1, po.y - 0.14, room.back + 0.05, '#ffffff', { rz: -0.15 }));
  parts.push(ball(0.022, po.x - 0.07, po.y + 0.12, room.back + 0.08, '#222222'));
  parts.push(ball(0.022, po.x + 0.07, po.y + 0.12, room.back + 0.08, '#222222'));
  parts.push({ geometry: new THREE.TorusGeometry(0.06, 0.012, 6, 14, Math.PI), matrix: place(po.x, po.y + 0.06, room.back + 0.08, { rz: Math.PI }), color: '#d6332b' });
  // Ceiling lights: two long white panels.
  for (const x of [-1.2, 1.2]) parts.push(box(0.4, 0.03, 1.6, x, room.high - 0.02, -2.5, '#ffffff'));
  const mesh = thing(parts, false);
  mesh.userData.receiveShadow = true;
  return mesh;
}

/** The furniture: the basin counter, the counter on the right with its plate, and the dentist's chair and lamp. One mesh that throws shadows. */
function furniture(plan) {
  const { basin, bench, chair, room, plate } = plan;
  const parts = [];
  // The basin counter, against the left wall: a white cabinet with a grey top and two doors.
  const bx = room.left + basin.deep / 2, bz = (basin.from + basin.to) / 2, bl = basin.to - basin.from;
  parts.push(box(basin.deep, basin.top - 0.04, bl, bx, (basin.top - 0.04) / 2, bz, '#f6f5f2'));
  parts.push(box(basin.deep + 0.04, 0.04, bl + 0.04, bx, basin.top - 0.02, bz, '#9aa3a8'));
  for (const s of [-1, 1]) {
    parts.push(box(0.01, basin.top - 0.16, bl / 2 - 0.04, bx + basin.deep / 2 + 0.005, (basin.top - 0.04) / 2, bz + s * bl / 4, '#e8eef0'));
    parts.push(box(0.02, 0.1, 0.015, bx + basin.deep / 2 + 0.015, basin.top - 0.2, bz + s * 0.06, '#8a9095'));
  }
  // The tap: a steel pipe up from the counter at the wall, and its spout over the bowl.
  const { bowl } = basin;
  parts.push(rod([room.left + 0.08, basin.top, bowl.z], [room.left + 0.08, basin.top + 0.32, bowl.z], 0.016, '#b8c0c4', 8));
  parts.push(rod([room.left + 0.08, basin.top + 0.32, bowl.z], [bowl.x + 0.02, basin.top + 0.3, bowl.z], 0.014, '#b8c0c4', 8));
  // The steel cup she rinses from, when it stands on the counter, is `cup` (it moves).
  // The counter on the right: a wooden top on a white cupboard.
  parts.push(box(bench.wide, bench.top - 0.05, bench.deep, bench.x, (bench.top - 0.05) / 2, bench.z, '#f6f5f2'));
  parts.push(box(bench.wide + 0.04, 0.05, bench.deep + 0.04, bench.x, bench.top - 0.025, bench.z, '#b07a48'));
  for (const s of [-1, 1]) parts.push(box(bench.wide / 2 - 0.05, 0.02, 0.01, bench.x + s * bench.wide / 4, bench.top - 0.14, bench.z + bench.deep / 2 + 0.005, '#8a9095'));
  // The plate the sweets and the fruit are put on.
  parts.push({ geometry: new THREE.CylinderGeometry(plate.r, plate.r * 0.8, 0.025, 24), matrix: place(plate.x, bench.top + 0.013, plate.z), color: '#f2f4f5' });
  // The friendly tooth's little round stand.
  parts.push({ geometry: new THREE.CylinderGeometry(0.16, 0.18, 0.06, 20), matrix: place(plan.tooth.x, bench.top + 0.03, plan.tooth.z), color: '#3d8bd9' });

  // The dentist's chair, built facing +z about its own foot, then turned and put in place.
  const chairParts = [];
  const blue = '#2c8fb0', steel = '#c3cacd';
  chairParts.push({ geometry: new THREE.CylinderGeometry(0.32, 0.36, 0.05, 20), matrix: place(0, 0.025, 0), color: steel });
  chairParts.push({ geometry: new THREE.CylinderGeometry(0.08, 0.1, chair.seat - 0.12, 12), matrix: place(0, (chair.seat - 0.12) / 2 + 0.05, 0), color: steel });
  chairParts.push(box(0.56, 0.12, 0.6, 0, chair.seat - 0.04, 0.02, blue));
  // The back, leaning back, and the head rest at its top.
  chairParts.push(box(0.54, 0.75, 0.12, 0, chair.seat + 0.34, -0.38, blue, { rx: -0.42 }));
  chairParts.push(box(0.3, 0.16, 0.12, 0, chair.seat + 0.78, -0.58, blue, { rx: -0.42 }));
  // The leg rest, going down and forward from the seat.
  chairParts.push(box(0.5, 0.1, 0.62, 0, chair.seat - 0.16, 0.55, blue, { rx: 0.42 }));
  // Arm rests.
  for (const s of [-1, 1]) chairParts.push(box(0.07, 0.06, 0.42, s * 0.32, chair.seat + 0.2, -0.02, '#e9ecee'));
  // The lamp's pole, beside the chair on the right, and its arm reaching over.
  const pole = { x: 0.55, z: -0.5 };
  chairParts.push(rod([pole.x, 0, pole.z], [pole.x, chair.lamp.up + 0.15, pole.z], 0.03, steel, 8));
  chairParts.push(rod([pole.x, chair.lamp.up + 0.15, pole.z], [0.05, chair.lamp.up + 0.05, chair.lamp.out - 0.5], 0.022, steel, 8));
  // The little round tray table for tools, on the left.
  chairParts.push(rod([-0.55, 0, 0.1], [-0.55, 0.9, 0.1], 0.02, steel, 6));
  chairParts.push({ geometry: new THREE.CylinderGeometry(0.2, 0.2, 0.025, 18), matrix: place(-0.55, 0.9, 0.1), color: '#e2e7ea' });
  const turn = new THREE.Matrix4().makeRotationY(chair.facing).premultiply(new THREE.Matrix4().makeTranslation(chair.x, 0, chair.z));
  for (const part of chairParts) {
    part.matrix = part.matrix ? part.matrix.clone().premultiply(turn) : turn.clone();
    parts.push(part);
  }
  return thing(parts, true);
}

/** Where a point given in the chair's own space is, in the room. */
function inChair(chair, x, y, z) {
  const s = Math.sin(chair.facing), k = Math.cos(chair.facing);
  return { x: chair.x + x * k + z * s, y, z: chair.z - x * s + z * k };
}

/* --------------------------------------------------- the model of teeth -- */

/**
 * One jaw of the dentist's big model: ten milk teeth on pink gums, round an
 * arch whose front faces +z. `up` is +1 for the lower jaw (its teeth point
 * up) and -1 for the upper. Each kind of tooth is its own mesh, so that the
 * front teeth or the back teeth can light up; the one at `loose` (a lower
 * front tooth) is a mesh of its own, so that it can wobble and fall out.
 */
function jaw(wide, up, materials, loose = -1) {
  const R = wide / 2, D = R * 0.9;
  const group = new THREE.Group();
  const gums = [];
  const kinds = { front: [], side: [], back: [] };
  let looseMesh = null;
  const where = [];
  for (let i = 0; i < 10; i += 1) {
    const an = lerp(-1.32, 1.32, i / 9);
    const x = R * Math.sin(an), z = D * Math.cos(an) - D * 0.55;
    const kind = i >= 3 && i <= 6 ? 'front' : i === 2 || i === 7 ? 'side' : 'back';
    where.push({ x, z, an, kind });
    gums.push(ball(0.05 * (wide / 0.5), x, -up * 0.012, z, '#e78a9a', kind === 'back' ? 1.35 : 1, 0.75, 1.1));
    gums[gums.length - 1].matrix = place(x, -up * 0.012, z, { ry: an, sx: kind === 'back' ? 1.35 : 1, sy: 0.75, sz: 1.1 });
    const s = wide / 0.5;
    let part;
    if (kind === 'front') part = { geometry: new THREE.BoxGeometry(0.052 * s, 0.075 * s, 0.026 * s, 2, 2, 1), matrix: place(x, up * 0.045 * s, z, { ry: an }) };
    else if (kind === 'side') part = { geometry: new THREE.ConeGeometry(0.028 * s, 0.085 * s, 10), matrix: place(x, up * 0.045 * s, z, { ry: an, rx: up > 0 ? 0 : Math.PI }) };
    else part = { geometry: new THREE.CylinderGeometry(0.036 * s, 0.032 * s, 0.06 * s, 8), matrix: place(x, up * 0.036 * s, z, { ry: an }) };
    if (i === loose) {
      looseMesh = shaded(part.geometry, materials.loose);
      looseMesh.geometry.applyMatrix4(new THREE.Matrix4().makeTranslation(0, up * 0.045 * s, 0));
      looseMesh.position.set(x, 0, z);
      looseMesh.rotation.y = an;
      looseMesh.userData.home = { x, z, an };
      continue;
    }
    kinds[kind].push({ ...part, color: '#ffffff' });
  }
  // The palate or the tongue's floor: a pink plate inside the arch.
  gums.push({ geometry: new THREE.CylinderGeometry(R * 0.78, R * 0.82, 0.03, 20, 1, false, -Math.PI / 2, Math.PI), matrix: place(0, -up * 0.03, -D * 0.4, { sz: 0.95 }), color: '#d9707f' });
  group.add(thing(gums));
  const meshes = {};
  for (const [kind, parts] of Object.entries(kinds)) {
    const geometry = mergeParts(parts);
    meshes[kind] = shaded(geometry, materials[kind]);
    group.add(meshes[kind]);
  }
  if (looseMesh) group.add(looseMesh);
  return { group, meshes, loose: looseMesh, where };
}

/* --------------------------------------------------- the friendly tooth -- */

/** A big smiling tooth, standing on its two roots: its face looks along +z. `tall` is its height. */
function friend(tall) {
  const s = tall / 0.5;
  const group = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#fbfbf7', roughness: 0.28, metalness: 0.02 });
  const body = new THREE.Group();
  group.add(body);
  const crown = shaded(new THREE.SphereGeometry(0.19 * s, 24, 18), white);
  crown.scale.set(0.98, 1.0, 0.8);
  crown.position.y = 0.33 * s;
  const bumps = [-1, 1].map((k) => {
    const bump = shaded(new THREE.SphereGeometry(0.07 * s, 14, 10), white);
    bump.position.set(k * 0.085 * s, 0.47 * s, 0);
    return bump;
  });
  const roots = [-1, 1].map((k) => {
    const root = shaded(new THREE.ConeGeometry(0.07 * s, 0.26 * s, 14), white);
    root.rotation.z = Math.PI + k * 0.18;
    root.position.set(k * 0.09 * s, 0.13 * s, 0);
    return root;
  });
  body.add(crown, ...bumps, ...roots);
  // The face.
  const black = new THREE.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.3 });
  const pink = new THREE.MeshStandardMaterial({ color: '#f59cb0', roughness: 0.7 });
  const red = new THREE.MeshStandardMaterial({ color: '#c92a3a', roughness: 0.5 });
  for (const k of [-1, 1]) {
    const eye = shaded(new THREE.SphereGeometry(0.026 * s, 12, 9), black, false);
    eye.position.set(k * 0.065 * s, 0.35 * s, 0.15 * s);
    eye.scale.set(1, 1.25, 0.6);
    const glint = shaded(new THREE.SphereGeometry(0.008 * s, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), false);
    glint.position.set(k * 0.065 * s + 0.008 * s, 0.362 * s, 0.166 * s);
    const cheek = shaded(new THREE.SphereGeometry(0.028 * s, 12, 8), pink, false);
    cheek.position.set(k * 0.115 * s, 0.29 * s, 0.135 * s);
    cheek.scale.set(1.2, 0.7, 0.4);
    body.add(eye, glint, cheek);
  }
  const smile = shaded(new THREE.TorusGeometry(0.05 * s, 0.011 * s, 8, 18, Math.PI), red, false);
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.29 * s, 0.158 * s);
  const frown = shaded(new THREE.TorusGeometry(0.04 * s, 0.01 * s, 8, 18, Math.PI), red, false);
  frown.position.set(0, 0.235 * s, 0.155 * s);
  body.add(smile, frown);
  // Brown spots of decay, which come with the sweets and go with the fruit.
  const brown = new THREE.MeshStandardMaterial({ color: '#6b4422', roughness: 0.8 });
  const spots = [
    [-0.12, 0.38, 0.1], [0.13, 0.4, 0.08], [0.02, 0.47, 0.06], [-0.15, 0.25, 0.07], [0.15, 0.22, 0.06],
  ].map(([x, y, z]) => {
    const spot = shaded(new THREE.SphereGeometry(0.03 * s, 10, 8), brown, false);
    spot.position.set(x * s, y * s, z * s);
    spot.scale.set(1, 1, 0.35);
    spot.lookAt(spot.position.x * 3, spot.position.y * 1.2, spot.position.z * 3);
    body.add(spot);
    return spot;
  });
  // Sparkles round it when it is clean.
  const shine = new THREE.MeshBasicMaterial({ color: '#fff3a0' });
  const sparkles = [[-0.27, 0.48], [0.27, 0.5], [-0.24, 0.18], [0.26, 0.2], [0, 0.63]].map(([x, y]) => {
    const star = shaded(new THREE.OctahedronGeometry(0.03 * s), shine, false);
    star.position.set(x * s, y * s, 0.05 * s);
    star.scale.set(0.6, 1.4, 0.6);
    group.add(star);
    return star;
  });
  return { group, body, smile, frown, spots, sparkles };
}

/* ------------------------------------------------------- what is held -- */

/** A toothbrush, held at 0 0 0 and pointing up its own +y: a handle, and white bristles on one face of its head. `k` is how much bigger than a real one. */
const brushParts = (color, k = 1) => [
  box(0.017 * k, 0.118 * k, 0.014 * k, 0, 0.026 * k, 0, color),
  box(0.013 * k, 0.03 * k, 0.011 * k, 0, 0.098 * k, 0, color),
  box(0.02 * k, 0.038 * k, 0.012 * k, 0, 0.13 * k, 0, color),
  box(0.018 * k, 0.034 * k, 0.016 * k, 0, 0.13 * k, 0.013 * k, '#ffffff'),
];

/** A steel cup, standing on its foot at 0 0 0. */
const cupParts = () => [
  { geometry: new THREE.CylinderGeometry(0.036, 0.03, 0.09, 16, 1, true), matrix: place(0, 0.045, 0), color: '#c6ccd0' },
  { geometry: new THREE.CircleGeometry(0.03, 16), matrix: place(0, 0.002, 0, { rx: -Math.PI / 2 }), color: '#aab1b5' },
];

/** The dentist's little mouth mirror: a steel stick and a round mirror at its tip, along +y. */
const mirrorParts = () => [
  { geometry: new THREE.CylinderGeometry(0.004, 0.004, 0.14, 6), matrix: place(0, 0.07, 0), color: '#b9c0c4' },
  { geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.003, 14), matrix: place(0, 0.145, 0, { rx: 0.8 }), color: '#e9f2f6' },
];

/* -------------------------------------------------------- the component -- */

AFRAME.registerComponent('teethlife', {
  schema: {
    /** What happens on each step, in step order (the methods of that name below). */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    this.plan = teethPlan();
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.shown = null;
    this.turning = null;
    this.reached = 0;
    this.since = 0;
    this.undo = new THREE.Matrix4();
    const plan = this.plan;

    const root = new THREE.Group();
    this.root = root;
    root.add(shell(plan), furniture(plan));

    // The basin's white bowl, and the mirror over it.
    const { basin, room } = plan;
    const profile = [];
    for (let i = 0; i <= 8; i += 1) {
      const k = i / 8;
      profile.push(new THREE.Vector2(basin.bowl.r * (0.45 + 0.55 * Math.sin((k * Math.PI) / 2)), basin.bowl.tall * k));
    }
    const bowl = shaded(new THREE.LatheGeometry(profile, 28), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2, side: THREE.DoubleSide }));
    bowl.position.set(basin.bowl.x, basin.top, basin.bowl.z);
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(basin.mirror.wide, basin.mirror.high - basin.mirror.low),
      new THREE.MeshStandardMaterial({ color: '#dfe9ee', roughness: 0.06, metalness: 0.95 })
    );
    glass.rotation.y = Math.PI / 2;
    glass.position.set(room.left + 0.03, (basin.mirror.low + basin.mirror.high) / 2, basin.mirror.z);
    glass.userData.castShadow = false;
    const frame = thing([box(0.03, basin.mirror.high - basin.mirror.low + 0.06, basin.mirror.wide + 0.06, room.left + 0.015, (basin.mirror.low + basin.mirror.high) / 2, basin.mirror.z, '#ffffff')], false);
    root.add(bowl, frame, glass);

    // The lamp over the chair: its head, which glows when it is switched on.
    const { chair } = plan;
    const lampAt = inChair(chair, 0.05, chair.lamp.up, chair.lamp.out - 0.5);
    this.lampMaterial = new THREE.MeshStandardMaterial({ color: '#f2f4f5', emissive: '#fff6c8', emissiveIntensity: 0, roughness: 0.4 });
    const lamp = shaded(new THREE.CylinderGeometry(0.06, 0.16, 0.12, 18), this.lampMaterial);
    lamp.position.set(lampAt.x, lampAt.y, lampAt.z);
    lamp.rotation.set(0.5, chair.facing, 0);
    root.add(lamp);

    // The big model of the teeth, on the counter on the right.
    const { jaw: J, bench } = plan;
    const tint = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.3, emissive: '#ffb21a', emissiveIntensity: 0 });
    this.toothMaterials = { front: tint('#ffffff'), side: tint('#ffffff'), back: tint('#ffffff'), loose: tint('#ffffff') };
    this.jaw = new THREE.Group();
    this.jaw.position.set(J.x, bench.top + 0.14, J.z);
    // A grey stand the model sits up on, so the child can see into it.
    const stand = thing([{ geometry: new THREE.CylinderGeometry(J.wide * 0.32, J.wide * 0.38, 0.1, 18), matrix: place(J.x, bench.top + 0.05, J.z), color: '#8f9aa1' }]);
    root.add(stand);
    this.jaw.rotation.y = J.facing;
    const pivot = -J.wide * 0.42;
    this.lower = jaw(J.wide, 1, this.toothMaterials, 5);
    this.upperHinge = new THREE.Group();
    this.upperHinge.position.set(0, J.wide * 0.2, pivot);
    this.upper = jaw(J.wide, -1, this.toothMaterials);
    this.upper.group.position.set(0, 0, -pivot);
    this.upperHinge.add(this.upper.group);
    // The hinge at the back that holds the two together.
    const hinge = thing([box(J.wide * 0.6, J.wide * 0.22, 0.03, 0, J.wide * 0.1, pivot - 0.01, '#d9dde0')]);
    this.jaw.add(this.lower.group, this.upperHinge, hinge);
    root.add(this.jaw);
    // A new tooth that grows where the loose one was.
    this.newTooth = shaded(this.lower.loose.geometry.clone(), this.toothMaterials.loose);
    this.lower.group.add(this.newTooth);

    // The friendly tooth.
    const { tooth } = plan;
    this.friend = friend(tooth.tall);
    this.friend.group.position.set(tooth.x, bench.top + 0.06, tooth.z);
    this.friend.group.rotation.y = tooth.facing;
    root.add(this.friend.group);

    // What people hold.
    this.held = {
      brush: thing(brushParts('#1fa35a')),
      bigBrush: thing(brushParts('#2f7fe0', 3.6)),
      froth: thing([ball(0.012, 0, 0, 0, '#ffffff'), ball(0.009, 0.014, -0.006, -0.004, '#ffffff'), ball(0.008, -0.013, -0.008, -0.003, '#ffffff')], false),
      cup: thing(cupParts()),
      mirror: thing(mirrorParts()),
      apple: thing([ball(0.06, 0, 0, 0, '#c8202d', 1, 0.92, 1), { geometry: new THREE.CylinderGeometry(0.004, 0.005, 0.03, 5), matrix: place(0, 0.062, 0, { rz: 0.2 }), color: '#5a3a1a' }, ball(0.016, 0.014, 0.064, 0, '#3f8f2a', 1.4, 0.4, 0.8)]),
      bite: thing([ball(0.034, 0, 0, 0, '#f4ecc8', 1.1, 1, 0.45)], false),
    };
    root.add(...Object.values(this.held));

    // Water she spits into the basin.
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.01, 6, 5), new THREE.MeshBasicMaterial({ color: '#bfe6fa', transparent: true, opacity: 0.9, depthWrite: false }), DROPS);
    this.drops.frustumCulled = false;
    this.drops.userData.castShadow = false;
    root.add(this.drops);

    this.el.setObject3D('life', root);

    const { people } = plan;
    fetchModels(this.el.sceneEl, ['girl', 'woman']).then((models) => {
      if (this.left) return;
      this.people = {
        girl: person(models, { kind: 'girl', height: people.girl, tone: 0, own: { top: '#f2c84b', bottom: '#2f9a7a' }, wear: { top: '#f2c84b', bottom: '#2f9a7a' } }, true),
        // The model of a woman, in her own saree; drawn (if the model cannot be fetched) in white with a blue border.
        dentist: person(models, { kind: 'woman', height: people.dentist, tone: 1, own: {}, wear: { blouse: '#f4f6f6', saree: '#f4f6f6', border: '#3b8fc0' } }, true),
      };
      for (const made of Object.values(this.people)) root.add(made.mesh);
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

  /** Show this person, standing at a spot of the plan. */
  at(who, spot) {
    const made = this.people[who];
    made.mesh.visible = true;
    made.mesh.position.set(spot.x, 0.02, spot.z);
    made.mesh.rotation.y = spot.facing;
    return made;
  },

  idle(who, t) {
    const made = this.people[who];
    return stand(made, made.pose, t, who.length * 0.7);
  },

  /** Turn a head to a place: `y` is how high. */
  gaze(who, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + made.size.h * 0.9 + p[AT.y]), much);
  },

  atChild(who, much = 1) { this.gaze(who, 0, 1.15, 0, much); },

  /** Put a hand at a place. */
  reach(who, s, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(made, p, s, dx * Math.cos(facing) - dz * Math.sin(facing), y - at.y, dx * Math.sin(facing) + dz * Math.cos(facing), much);
  },

  pose(who) {
    const made = this.people[who];
    strike(made);
    made.mesh.updateWorldMatrix(true, true);
  },

  /** Where the middle of a hand is. */
  hand(who, s, out) {
    const made = this.people[who], k = made.size.foreArm;
    return out.set(s * made.hang[0] * k, made.hang[1] * k, made.hang[2] * k)
      .applyMatrix4(made.bones[s > 0 ? 'foreR' : 'foreL'].matrixWorld).applyMatrix4(this.undo);
  },

  /** Where a person's mouth is, and the three ways their head faces (into `ahead`, `side`, `over`). */
  mouth(who, out) {
    const made = this.people[who], head = made.bones.head, h = made.size.h;
    ahead.set(0, 0, 1).transformDirection(head.matrixWorld).transformDirection(this.undo);
    side.set(1, 0, 0).transformDirection(head.matrixWorld).transformDirection(this.undo);
    over.set(0, 1, 0).transformDirection(head.matrixWorld).transformDirection(this.undo);
    return out.set(0, MOUTH.up * h, MOUTH.out * h).applyMatrix4(head.matrixWorld).applyMatrix4(this.undo);
  },

  /** Show a held thing at a place, its own +y along `dir`. */
  hold(name, at, dir) {
    const mesh = this.held[name];
    mesh.visible = true;
    mesh.position.copy(at);
    if (dir) mesh.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
    else mesh.quaternion.identity();
    return mesh;
  },

  /** A place on the model of the teeth (in its own space), in the room. */
  onJaw(x, y, z, out) {
    this.jaw.updateWorldMatrix(true, false);
    return out.set(x, y, z).applyMatrix4(this.jaw.matrixWorld).applyMatrix4(this.undo);
  },

  /** Light up one kind of the model's teeth, `much` of the way. */
  glow(kind, much) {
    const material = this.toothMaterials[kind];
    material.emissiveIntensity = 0.45 * much;
    material.color.copy(WHITE).lerp(GOLD, much);
  },

  /** Open the model's mouth: 0 shut, 1 wide. `slide` moves the lower jaw from side to side, as back teeth grind. */
  bite(open, slide = 0) {
    this.upperHinge.rotation.x = -0.55 * open;
    this.lower.group.position.x = slide * this.plan.jaw.wide * 0.03;
  },

  /** The friendly tooth: `mood` 1 smiles, -1 frowns; `decay` 0 to 1 is how big its brown spots are; `shine` its sparkles; `hop` how high it jumps. */
  feel(t, { mood = 1, decay = 0, shine = 0, hop = 0, shiver = 0 }) {
    const f = this.friend;
    f.smile.visible = mood >= 0;
    f.frown.visible = mood < 0;
    for (const spot of f.spots) { spot.visible = decay > 0.02; spot.scale.set(decay, decay, decay * 0.35); }
    f.sparkles.forEach((star, i) => {
      const twinkle = shine * clamp01(0.5 + 0.5 * Math.sin(t * 5 + i * 1.7));
      star.visible = twinkle > 0.05;
      star.scale.set(0.6 * twinkle, 1.4 * twinkle, 0.6 * twinkle);
      star.rotation.y = t * 2 + i;
    });
    const jump = hop * Math.abs(Math.sin(t * 4.2));
    f.body.position.set(shiver * 0.012 * Math.sin(t * 40), jump * 0.12, 0);
    f.body.rotation.z = 0.06 * Math.sin(t * 1.6) * (1 - shiver);
  },

  /** The friendly tooth, happy and still. */
  calm(t) { this.feel(t, { mood: 1, shine: 0.25 }); },

  /* ------------------------------------------------------------ the steps -- */

  /** "Hello kids! …": the girl and the dentist wave; the friendly tooth bobs. */
  hello(t) {
    const { girl, dentist } = this.plan.spots.hello;
    this.at('girl', girl); this.idle('girl', t);
    wave(this.people.girl, this.people.girl.pose, t, during(t, 0.4, 99), 1); this.atChild('girl');
    this.pose('girl');
    this.at('dentist', dentist); this.idle('dentist', t + 1);
    wave(this.people.dentist, this.people.dentist.pose, t + 0.4, during(t, 0.9, 99), -1); this.atChild('dentist');
    this.pose('dentist');
    this.feel(t, { mood: 1, hop: 0.4, shine: 0.6 });
  },

  /** "…milk teeth… a milk tooth falls out, and a new one grows…": the dentist points at the model; a lower front tooth wobbles, drops out onto the counter, and a new one rises in its place. */
  milk(t) {
    const spot = this.plan.spots.demo;
    this.at('dentist', spot); this.idle('dentist', t);
    this.onJaw(0, 0.15, this.plan.jaw.wide * 0.35, a);
    this.reach('dentist', 1, a.x, a.y + 0.08, a.z, during(t, 0.6, 99, 0.6) * 0.9);
    this.gaze('dentist', a.x, a.y, a.z, t < 6.5 ? 1 : 0.5);
    if (t > 6.5) this.atChild('dentist', during(t, 6.5, 99, 0.6));
    this.pose('dentist');
    this.at('girl', this.plan.spots.watch); this.idle('girl', t);
    this.gaze('girl', a.x, a.y, a.z);
    this.pose('girl');
    // All the milk teeth glow for a moment, as the voice says "milk teeth".
    const all = during(t, 1.2, 4.2, 0.5);
    for (const kind of ['front', 'side', 'back']) this.glow(kind, all);
    this.bite(0.35);
    // The loose tooth: still, then wobbling, then out and falling to the counter, then a new one growing.
    const L = this.lower.loose, home = L.userData.home;
    const wob = during(t, 3.0, 4.4, 0.3); // timed to the English voice: "falls out" at 4.4 s, "grows in" at 5.7 s
    this.glow('loose', Math.max(all, wob));
    L.visible = true;
    L.position.set(home.x, 0, home.z);
    L.rotation.set(0.25 * wob * Math.sin(t * 14), home.an, 0.2 * wob * Math.sin(t * 11));
    if (t > 4.4) {
      const k = clamp01((t - 4.4) / 0.8);
      L.position.set(home.x + 0.12 * k, 0.12 * Math.sin(k * Math.PI) - 0.04 * k, home.z + 0.16 * k);
      L.rotation.set(k * 2.4, home.an, k * 1.3);
    }
    const grow = smooth((t - 5.6) / 1.6);
    this.newTooth.visible = grow > 0.01;
    this.newTooth.position.set(home.x, 0, home.z);
    this.newTooth.rotation.set(0, home.an, 0);
    this.newTooth.scale.set(1.1, Math.max(0.01, 1.15 * grow), 1.1);
    this.calm(t);
  },

  /** "Our front teeth are sharp. They cut and bite…": the front teeth of the model light up and snap; the girl bites her apple. */
  front(t) {
    this.glow('front', during(t, 0.6, 99, 0.5));
    this.bite(0.45 * (1 - smooth((t - 4.0) / 0.25)) + 0.45 * smooth((t - 5.2) / 0.5));
    this.eatApple(t, 4.6, false);
    this.calm(t);
  },

  /** "Our back teeth are big and flat. They chew and grind…": the back teeth light up and grind; the girl chews. */
  back(t) {
    this.glow('back', during(t, 0.6, 99, 0.5));
    const grind = during(t, 2.2, 99, 0.5);
    this.bite(0.12 + 0.12 * (0.5 + 0.5 * Math.sin(t * 6.5)) * grind, Math.sin(t * 3.25) * grind);
    this.eatApple(t, -1, true);
    this.calm(t);
  },

  /** The girl, near the middle, with an apple: she bites it at `bitesAt` (the bite is gone from then on), or, `chewing`, has bitten it and chews. */
  eatApple(t, bitesAt, chewing) {
    const made = this.at('girl', this.plan.spots.eat); this.idle('girl', t);
    this.atChild('girl', 0.6);
    this.pose('girl');
    this.mouth('girl', c);
    const up = bitesAt > 0 ? during(t, bitesAt - 1.0, bitesAt + 0.7, 0.6) : 0;
    const low = this.infront('girl', 0.2, 0.06, made.size.h * 0.6);
    a.set(low.x, low.y, low.z);
    b.copy(c).addScaledVector(ahead, 0.075).addScaledVector(over, -0.03);
    a.lerp(b, smooth(up));
    this.reach('girl', 1, a.x, a.y - 0.04, a.z);
    if (chewing) made.pose[AT.head] += 0.06 * Math.sin(t * 7) * during(t, 0.5, 99);
    if (up > 0.6 && t > bitesAt - 0.3 && t < bitesAt + 0.2) made.pose[AT.head] += 0.12;
    this.pose('girl');
    this.hand('girl', 1, a);
    a.y += 0.05;
    const apple = this.hold('apple', a);
    // The bite faces her mouth while it is at her mouth, and the child after.
    apple.lookAt(c);
    apple.updateMatrixWorld();
    if (chewing || t > bitesAt) {
      const towards = chewing ? b.set(0, 1.15, 0) : c;
      apple.lookAt(towards);
      this.hold('bite', b.copy(towards).sub(a).normalize().multiplyScalar(0.05).add(a)).lookAt(towards);
    }
    // The dentist watches from the counter.
    this.at('dentist', this.plan.spots.demo); this.idle('dentist', t);
    this.gaze('dentist', made.mesh.position.x, 1.0, made.mesh.position.z, 0.8);
    this.pose('dentist');
  },

  /** A place in front of a person: `ahead` metres before them, `across` to their +x side, `y` up from the ground. */
  infront(who, front, across, y) {
    const { position, rotation } = this.people[who].mesh, f = rotation.y;
    return { x: position.x + Math.sin(f) * front + Math.cos(f) * across, y, z: position.z + Math.cos(f) * front - Math.sin(f) * across };
  },

  /** "We brush our teeth two times a day…": at the basin, brushing, froth at her mouth, looking round at the child now and then. */
  brush(t) {
    const made = this.at('girl', this.plan.spots.basin); this.idle('girl', t);
    const p = made.pose;
    const round = smooth((Math.sin(t * 0.9 - 1.2) - 0.35) / 0.4);
    p[AT.head] = 0.04;
    p[AT.head + 1] = -0.1 + 0.95 * round;
    this.pose('girl');
    this.mouth('girl', c);
    const scrub = Math.sin(t * 17), circle = Math.cos(t * 17);
    a.copy(c).addScaledVector(ahead, 0.12 + 0.016 * scrub).addScaledVector(side, 0.055).addScaledVector(over, -0.04 + 0.012 * circle);
    this.reach('girl', 1, a.x, a.y, a.z);
    this.pose('girl');
    this.hand('girl', 1, a);
    b.copy(c).addScaledVector(ahead, 0.012).sub(a);
    this.hold('brush', a, b).scale.setScalar(1.25);
    this.hold('froth', b.copy(c).addScaledVector(ahead, 0.008).addScaledVector(over, -0.012)).scale.setScalar(1.6 + 0.3 * Math.sin(t * 5));
    this.cupOnCounter();
    this.calm(t);
  },

  /** The cup, standing on the basin counter by the bowl. */
  cupOnCounter() {
    const { basin } = this.plan;
    this.hold('cup', a.set(basin.bowl.x + 0.08, basin.top, basin.bowl.z + 0.32));
  },

  /** "Brush gently, up and down, and round and round": the dentist brushes the big model of teeth with a big brush. */
  updown(t) {
    const spot = this.plan.spots.demo;
    this.at('dentist', spot); this.idle('dentist', t);
    const { wide } = this.plan.jaw;
    this.bite(0.18);
    const circles = t > 2.7; // "round and round" in the English voice
    const k = during(t, 0.6, 99, 0.6);
    const dy = circles ? 0.035 * Math.sin(t * 7) : 0.045 * Math.sin(t * 6.2);
    const dx = circles ? 0.035 * Math.cos(t * 7) : 0;
    this.onJaw(dx * k, wide * 0.22 + dy * k, wide * 0.42 + 0.03, b);
    // The handle comes from the bristles towards her, and a little up.
    const her = this.people.dentist.mesh.position;
    a.set(her.x, 1.05, her.z).sub(b).normalize().multiplyScalar(0.42).add(b);
    this.reach('dentist', 1, a.x, a.y, a.z, k);
    this.gaze('dentist', b.x, b.y, b.z, t < 8 ? 1 : 0.4);
    if (t > 8) this.atChild('dentist', during(t, 8, 99, 0.6));
    this.pose('dentist');
    this.hand('dentist', 1, a);
    const dir = c.copy(b).sub(a);
    const big = this.hold('bigBrush', a, dir);
    // Its bristles to the teeth.
    big.rotateY(Math.PI);
    for (const kind of ['front', 'side', 'back']) this.glow(kind, 0);
    this.at('girl', this.plan.spots.watch); this.idle('girl', t);
    this.gaze('girl', b.x, b.y, b.z);
    this.pose('girl');
    this.calm(t);
  },

  /** "Then we rinse our mouth with clean water": she drinks from her cup, swishes, and spits into the basin. */
  rinse(t) {
    const { basin } = this.plan;
    const made = this.at('girl', this.plan.spots.basin); this.idle('girl', t);
    const p = made.pose;
    const drink = during(t, 0.6, 2.4, 0.6);
    const bend = smooth((t - 3.1) / 0.5) * (1 - smooth((t - 5.9) / 0.6));
    if (bend > 0) {
      const { h, hipWide, ankle } = made.size;
      p[AT.lean] = 0.45 * bend;
      p[AT.z] -= 0.09 * bend * h;
      plant(made, p, 1, hipWide * 1.08, ankle, 0);
      plant(made, p, -1, -hipWide * 1.08, ankle, 0);
    }
    // The swish: cheeks full, the head rocking side to side.
    if (t > 2.4 && t < 3.1) p[AT.head + 2] = 0.16 * Math.sin((t - 2.4) * 11);
    if (t > 6.3) this.atChild('girl', during(t, 6.3, 99, 0.5));
    this.pose('girl');
    this.mouth('girl', c);
    if (drink > 0.01) {
      const atCounter = b.set(basin.bowl.x + 0.08, basin.top + 0.05, basin.bowl.z + 0.32);
      a.copy(c).addScaledVector(ahead, 0.06).addScaledVector(over, -0.05);
      a.lerp(atCounter, 1 - smooth(drink));
      this.reach('girl', 1, a.x, a.y - 0.03, a.z);
      p[AT.head] -= 0.18 * smooth((t - 1.6) / 0.5) * drink;
      this.pose('girl');
      this.hand('girl', 1, a);
      a.y -= 0.035;
      // Upright, then tipped to her lips while she drinks.
      const tip = smooth((t - 1.4) / 0.5) * drink;
      b.copy(UP).lerp(c.clone().sub(a).normalize(), tip * 0.9);
      this.hold('cup', a, b);
    } else {
      this.cupOnCounter();
    }
    // The water she spits: drops from her mouth to the bowl.
    this.mouth('girl', c);
    const mesh = this.drops;
    mesh.visible = true;
    const bowl = basin.bowl, floor = basin.top + 0.02;
    for (let i = 0; i < DROPS; i += 1) {
      const age = t - 3.7 - i * 0.05;
      if (age < 0 || age > 0.55 || t > 5.6) { dummy.scale.setScalar(0); }
      else {
        const k = age / 0.55;
        dummy.position.set(
          lerp(c.x, bowl.x, k) + 0.01 * Math.sin(i * 2.3),
          lerp(c.y - 0.02, floor, k) + 0.08 * Math.sin(k * Math.PI) * 0.3,
          lerp(c.z, bowl.z, k) + 0.01 * Math.cos(i * 1.7),
        );
        dummy.scale.setScalar(0.8 + 0.4 * ((i * 0.37) % 1));
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    this.calm(t);
  },

  /** "Too many sweets… hurt our teeth": the friendly tooth frowns and shivers, and brown spots come on it. */
  sweets(t) {
    const decay = smooth((t - 2.0) / 2.5);
    this.feel(t, { mood: t > 1.6 ? -1 : 1, decay, shiver: during(t, 2.0, 99, 0.6) * 0.8 });
    this.watchFriend(t, true);
  },

  /** "Fruits and vegetables keep our teeth strong…": the spots go, it smiles, shines and hops. */
  fruit(t) {
    const clean = smooth((t - 1.0) / 2.0);
    this.feel(t, { mood: t > 1.4 ? 1 : -1, decay: 1 - clean, shine: smooth((t - 2.5) / 0.8), hop: smooth((t - 3.0) / 0.6) * 0.7 });
    this.watchFriend(t, false);
  },

  /** The girl and the dentist by the counter, watching the friendly tooth; on the sweets the dentist shakes a finger, no. */
  watchFriend(t, no) {
    const { tooth } = this.plan;
    this.at('girl', this.plan.spots.watch); this.idle('girl', t);
    this.gaze('girl', tooth.x, 1.1, tooth.z);
    if (t > 6) this.atChild('girl', during(t, 6, 99, 0.6));
    this.pose('girl');
    this.at('dentist', this.plan.spots.demo); this.idle('dentist', t);
    if (no) {
      const to = this.infront('dentist', 0.32, 0.12 + 0.05 * Math.sin(t * 9), this.people.dentist.size.h * 0.82);
      this.reach('dentist', 1, to.x, to.y, to.z, during(t, 2.5, 99, 0.5));
    }
    this.atChild('dentist', 0.7);
    this.pose('dentist');
  },

  /** "We visit the dentist to check our teeth": the girl sits in the chair under the lamp; the dentist looks in her mouth with a little mirror. */
  dentist(t) {
    const { chair } = this.plan;
    const made = this.people.girl, p = made.pose;
    made.mesh.visible = true;
    const seat = inChair(chair, 0, chair.seat + 0.02, -0.06);
    made.mesh.position.set(seat.x, seat.y, seat.z);
    made.mesh.rotation.y = chair.facing;
    still(p);
    p[AT.y] = (made.size.seat ?? made.size.h * 0.108) * 0.92 - made.size.hipY;
    p[AT.lean] = -0.32;
    p[AT.z] = -0.03;
    p[AT.chest] = 0.02 + 0.012 * Math.sin(t * 1.9);
    for (const leg of [AT.legR, AT.legL]) { p[leg] = 1.25; p[leg + 1] = 0.05; p[leg + 3] = 0.75; p[leg + 4] = 0.1; }
    // Hands on the arm rests.
    for (const s of [1, -1]) {
      const rest = inChair(chair, s * 0.3, chair.seat + 0.25, 0.05);
      this.reach('girl', s, rest.x, rest.y, rest.z);
    }
    // Mouth open to the dentist, then a look at the child.
    p[AT.head] = -0.15;
    if (t > 7) this.atChild('girl', during(t, 7, 99, 0.6));
    this.pose('girl');
    this.lampMaterial.emissiveIntensity = 1.2 * during(t, 0.8, 99, 0.4);

    this.at('dentist', this.plan.spots.check); this.idle('dentist', t);
    this.mouth('girl', c);
    const look = during(t, 1.5, 7.0, 0.6);
    this.reach('dentist', 1, c.x + 0.12, c.y + 0.06, c.z + 0.04, look);
    this.gaze('dentist', c.x, c.y, c.z, 1);
    this.dentistLean(look);
    if (t > 7.2) this.atChild('dentist', during(t, 7.2, 99, 0.6));
    this.pose('dentist');
    if (look > 0.1) {
      this.hand('dentist', 1, a);
      b.copy(c).addScaledVector(ahead, 0.03).sub(a);
      this.hold('mirror', a, b);
    }
    this.calm(t);
  },

  /** The dentist bends a little over the chair. */
  dentistLean(much) {
    const p = this.people.dentist.pose;
    p[AT.lean] += 0.25 * much;
  },

  /** "Brush every day, and smile!": everybody waves, and the friendly tooth hops and shines. */
  bye(t) {
    this.hello(t);
    this.feel(t, { mood: 1, hop: 0.8, shine: 1 });
    for (const kind of ['front', 'side', 'back']) this.glow(kind, 0.25 + 0.25 * Math.sin(t * 3));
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
    if (!this.turned(act)) {
      act = this.shown;
      into = this.reached + (performance.now() - this.since) / 1000;
    } else if (act !== this.shown || into < this.reached) {
      this.shown = act;
    }
    this.reached = into;
    this.since = performance.now();

    // The model and the friendly tooth as they are when nothing happens to them.
    for (const kind of ['front', 'side', 'back', 'loose']) this.glow(kind, 0);
    this.bite(0.15);
    const L = this.lower.loose, home = L.userData.home;
    L.visible = true; L.position.set(home.x, 0, home.z); L.rotation.set(0, home.an, 0);
    this.newTooth.visible = false;
    this.lampMaterial.emissiveIntensity = 0;
    for (const mesh of [...Object.values(this.held), this.drops]) mesh.visible = false;
    this.held.brush.scale.setScalar(1);
    this.held.froth.scale.setScalar(1);
    this.cupOnCounter();

    if (!this.people) { this.calm(into); return; }
    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();
    for (const made of Object.values(this.people)) made.mesh.visible = false;
    this[act](into);
  },
});
