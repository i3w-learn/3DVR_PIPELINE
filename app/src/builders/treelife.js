/**
 * The village boy who walks the tree lane with the child, what he does at
 * each tree, and the few things the lane's trees need that no model has.
 *
 * At each stop of the "trees around us" lesson (tools/build/trees.js) the
 * boy shows what that tree gives, as the voice says it:
 *   hello    he waves at the child at the gate end of the lane;
 *   mango    a ripe mango drops from the tree by his feet; he picks it up
 *            and holds it up;
 *   neem     he cleans his teeth with a neem twig, as a village child does;
 *   banyan   he sits on a rope cot in the deep shade under it;
 *   coconut  a coconut drops from the top of the palm with a bump and rolls;
 *            he jumps back, then looks up;
 *   banana   he reaches up to the bunch hanging under the leaves;
 *   peepal   he points up into it, where the parrots fly in (the parrots are
 *            the lesson's own, with their own part to play);
 *   plant    he waters the sapling he has planted, and it grows;
 *   bye      he waves goodbye beside it.
 *
 * Between stops he walks on to the next tree while the child does, so he is
 * there when they arrive. What a step shows starts when the child has
 * arrived (the land has stopped sliding), not when the step began, because
 * the voice waits for that too (lesson-sync.js).
 *
 * And, drawn here because nothing downloaded has them: the banyan's hanging
 * roots, the peepal's round platform with red and yellow threads tied round
 * its trunk, a bunch of bananas with its purple flower, the earth heaped
 * round the sapling and the water that darkens it.
 *
 * As in mannerslife.js, nothing here remembers anything from frame to
 * frame: every frame asks "second 3 after arriving at the neem: where is
 * everyone?", so a paused lesson holds still and thirty headsets agree.
 *
 * Where everything stands is tree-plan.js; `acts` is what he does on each
 * step, in step order.
 */

import { ACTS, COT, PLATFORM, STOPS } from './tree-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, lookAt, stand, sit, walk, wave } from './people-moves.js';
import { AT, graspAt, plant, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';
import { seeded } from './random.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
/** Where a thing dropped from `high` is, `t` seconds after letting go: falling, then a bump or two. */
function dropped(t, high, bounce = 0.18) {
  const g = 9.8;
  const fall = Math.sqrt((2 * high) / g);
  if (t < 0) return high;
  if (t < fall) return high - 0.5 * g * t * t;
  // One bounce, then a smaller one.
  const v1 = Math.sqrt(2 * g * bounce), b1 = (2 * v1) / g;
  const u = t - fall;
  if (u < b1) return v1 * u - 0.5 * g * u * u;
  const v2 = v1 * 0.4, b2 = (2 * v2) / g, w = u - b1;
  if (w < b2) return v2 * w - 0.5 * g * w * w;
  return 0;
}

/** How fast the boy walks on to the next tree, in metres a second: a little quicker than the child, so he is there first. */
const PACE = 1.9;
/** How tall he is, in metres. */
const TALL = 1.15;
/** How far he tips the watering can to pour, in radians. */
const TIP = 0.6;

const a = new THREE.Vector3();

/** A thing made of plain colours, as one mesh. */
function thing(parts, { shadow = true, visible = false } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  mesh.visible = visible;
  return mesh;
}

/**
 * The banyan's roots, hanging from its branches. Most are thin and hang in
 * curtains part of the way down, a little crooked, in bunches; a few old ones
 * have reached the ground and grown into pillars of their own.
 */
function banyanRoots(x, z) {
  const random = seeded(17);
  const parts = [];
  /** A root that bends a little as it goes down: three pieces, each leaning its own way. */
  const crooked = (rx, top, rz, foot, thick, color) => {
    let px = rx, py = top, pz = rz;
    const pieces = 3;
    for (let i = 1; i <= pieces; i += 1) {
      const y = top + ((foot - top) * i) / pieces;
      const nx = px + (random() - 0.5) * 0.12, nz = pz + (random() - 0.5) * 0.12;
      const r = thick * (1 + (pieces - i) * 0.12);
      parts.push({ ...rod([px, py, pz], [nx, y, nz], r, color, 5), shade: [0.78, 1.04] });
      px = nx; py = y; pz = nz;
    }
  };
  // The pillars: old roots that reached the ground, thick, near the trunk.
  for (let i = 0; i < 7; i += 1) {
    const turn = (i / 7) * Math.PI * 2 + random() * 0.6;
    const out = 1.8 + random() * 1.6;
    crooked(x + Math.cos(turn) * out, 4.4 + random() * 0.6, z + Math.sin(turn) * out, -0.05, 0.07 + random() * 0.06, '#5f5344');
  }
  // The curtains: bunches of thin roots, hanging from the branches part of the way down.
  for (let b = 0; b < 16; b += 1) {
    const turn = random() * Math.PI * 2;
    const out = 1.6 + random() * 2.8;
    const cx = x + Math.cos(turn) * out, cz = z + Math.sin(turn) * out;
    const top = 4.3 + random() * 0.9;
    const many = 3 + Math.floor(random() * 4);
    for (let i = 0; i < many; i += 1) {
      const rx = cx + (random() - 0.5) * 0.5, rz = cz + (random() - 0.5) * 0.5;
      crooked(rx, top + random() * 0.3, rz, top - 1.0 - random() * 2.2, 0.007 + random() * 0.007, random() < 0.5 ? '#6d5d4a' : '#7a6852');
    }
  }
  return thing(parts, { visible: true });
}

/** The peepal's round platform of plastered brick, and red and yellow threads tied round its trunk. */
function chabutra(x, z, trunk) {
  const { radius, high } = PLATFORM;
  const parts = [
    { geometry: new THREE.CylinderGeometry(radius, radius + 0.06, high, 40), matrix: place(x, high / 2, z), color: '#b9a585', shade: [0.86, 1.04] },
    // A band of red ochre round its foot, as village platforms are painted.
    { geometry: new THREE.CylinderGeometry(radius + 0.065, radius + 0.075, 0.12, 40, 1, true), matrix: place(x, 0.06, z), color: '#a2412a' },
    // Its top, a little lighter: swept every day.
    { geometry: new THREE.CircleGeometry(radius - 0.02, 40), matrix: place(x, high + 0.003, z, { rx: -Math.PI / 2 }), color: '#c4b296' },
  ];
  const colours = ['#c8202a', '#e8b020', '#c8202a', '#e0602a'];
  colours.forEach((color, i) => {
    parts.push({ geometry: new THREE.TorusGeometry(trunk + 0.012 + i * 0.002, 0.011, 5, 24), matrix: place(x, high + 0.62 + i * 0.07, z, { rx: Math.PI / 2 + (i % 2 ? 0.06 : -0.05) }), color });
  });
  // A small clay lamp and a few marigolds on the platform, by the trunk.
  parts.push({ geometry: new THREE.SphereGeometry(0.07, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), matrix: place(x + 0.3, high + 0.07, z + trunk + 0.35, { rx: Math.PI }), color: '#a65a32' });
  for (let i = 0; i < 5; i += 1) parts.push({ geometry: new THREE.IcosahedronGeometry(0.04, 1), matrix: place(x - 0.2 + i * 0.09, high + 0.04, z + trunk + 0.3 + (i % 2) * 0.05), color: i % 2 ? '#f0a020' : '#e86a10' });
  return thing(parts, { visible: true });
}

/**
 * A bunch of bananas, hanging from its stalk under the leaves, with the
 * purple flower at its foot. `x y z` is where the stalk leaves the stem; it
 * arches out towards the child and down.
 */
function bananaBunch(x, y, z) {
  const parts = [];
  const out = [x + 0.18, y + 0.05, z + 0.3], top = [x + 0.32, y - 0.35, z + 0.48];
  parts.push(rod([x, y, z], out, 0.035, '#5f7032', 6), rod(out, top, 0.035, '#5f7032', 6));
  const hands = 7, foot = top[1] - 1.05;
  parts.push(rod(top, [top[0] + 0.03, foot - 0.05, top[2] + 0.04], 0.03, '#5f7032', 6));
  for (let h = 0; h < hands; h += 1) {
    const cy = top[1] - 0.06 - h * 0.13;
    const r = 0.19 - h * 0.012;
    const n = 11 - Math.floor(h / 2);
    for (let i = 0; i < n; i += 1) {
      const turn = (i / n) * Math.PI * 2 + h * 0.4;
      const cx = top[0] + 0.004 * h, cz = top[2] + 0.006 * h;
      const fx = cx + Math.cos(turn) * 0.05, fz = cz + Math.sin(turn) * 0.05;
      // Each banana goes out from the stalk and curls up at its tip.
      const mx = cx + Math.cos(turn) * r * 0.65, mz = cz + Math.sin(turn) * r * 0.65;
      const tx = cx + Math.cos(turn) * r, tz = cz + Math.sin(turn) * r;
      const color = h < 3 ? '#b5b83a' : '#93ab38';
      parts.push({ ...rod([fx, cy, fz], [mx, cy + 0.02, mz], 0.032, color, 6), shade: [0.82, 1.08] });
      parts.push({ ...rod([mx, cy + 0.02, mz], [tx, cy + 0.16, tz], 0.028, color, 6), shade: [0.82, 1.08] });
    }
  }
  // The flower: a dark purple bud on the end of the stalk.
  parts.push({ geometry: new THREE.ConeGeometry(0.1, 0.32, 10), matrix: place(top[0] + 0.03, foot - 0.2, top[2] + 0.04, { rx: Math.PI }), color: '#6b2140' });
  return thing(parts, { visible: true });
}

/** The earth heaped round the sapling, and the dark of the water soaking into it. */
function mound(x, z) {
  const heap = thing([
    { geometry: new THREE.SphereGeometry(0.42, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), matrix: place(x, 0, z, { sy: 0.42 }), color: '#5e4029', shade: [0.78, 1.05] },
    // Lumps of turned earth round its foot.
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => ({ geometry: new THREE.IcosahedronGeometry(0.07 + (i % 3) * 0.02, 0), matrix: place(x + Math.cos(i * 0.9) * 0.48, 0.02, z + Math.sin(i * 0.9) * 0.48, { sy: 0.6 }), color: '#6a4a30' })),
  ], { visible: true });
  // A skin over the heap, dark and a little shiny, that shows as the water soaks in.
  const wet = new THREE.Mesh(new THREE.SphereGeometry(0.426, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2e1d12', roughness: 0.45, transparent: true, opacity: 0, depthWrite: false }));
  wet.position.set(x, 0, z);
  wet.scale.set(1, 0.42, 1);
  wet.userData.castShadow = false;
  wet.userData.receiveShadow = false;
  return { heap, wet };
}

AFRAME.registerComponent('treelife', {
  schema: {
    /** What the boy does on each step, in step order (the methods of that name below). */
    acts: { type: 'string', default: ACTS.join(' ') },
    /** How thick the peepal's trunk is where the threads are tied, in metres from its middle. */
    trunk: { type: 'number', default: 0.2 },
    /** Where the bunch of bananas hangs from: "x y z" in the lane. */
    bunch: { type: 'string', default: '' },
    /** Where the mango and the coconut let go of their trees: "x y z" in the lane, each. */
    mangoFrom: { type: 'string', default: '' },
    coconutFrom: { type: 'string', default: '' },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.step = -1;
    this.arrived = null;

    const root = new THREE.Group();
    this.root = root;
    this.undo = new THREE.Matrix4();
    const xyz = (text, fallback) => (text ? text.trim().split(/\s+/).map(Number) : fallback);

    const [bx, bz] = STOPS.banyan.tree, [px, pz] = STOPS.peepal.tree, [nx, nz] = STOPS.banana.tree;
    root.add(banyanRoots(bx, bz), chabutra(px, pz, this.data.trunk));
    const [kx, ky, kz] = xyz(this.data.bunch, [nx + 0.05, 2.75, nz + 0.1]);
    root.add(bananaBunch(kx, ky, kz));
    this.bunchAt = new THREE.Vector3(kx + 0.32, ky - 0.75, kz + 0.48);
    this.mangoFrom = xyz(this.data.mangoFrom, [STOPS.mango.boy.x - 0.5, 3.6, STOPS.mango.boy.z - 0.6]);
    this.coconutFrom = xyz(this.data.coconutFrom, [STOPS.coconut.tree[0] - 0.6, 8.2, STOPS.coconut.tree[1] + 0.6]);

    const [hx, hz] = STOPS.plant.hole;
    this.soil = mound(hx, hz);
    root.add(this.soil.heap, this.soil.wet);

    // Held things: the neem twig, and the drops of water from the can.
    this.twig = thing([
      rod([0, -0.12, 0], [0, 0.12, 0], 0.011, '#7b5a3a', 6),
      // The chewed end, frayed pale: that is the brush.
      { geometry: new THREE.CylinderGeometry(0.013, 0.011, 0.03, 6), matrix: place(0, 0.125, 0), color: '#d9c7a0' },
    ]);
    const dropMaterial = new THREE.MeshStandardMaterial({ color: '#8cc8ec', emissive: '#1d4f73', roughness: 0.1, transparent: true, opacity: 0.9 });
    this.drops = Array.from({ length: 22 }, () => {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 4), dropMaterial);
      drop.scale.set(1, 1.8, 1);
      drop.visible = false;
      drop.userData.castShadow = false;
      root.add(drop);
      return drop;
    });
    root.add(this.twig);
    this.el.setObject3D('life', root);

    // The real things the boy handles, and the sapling: models, fetched once.
    this.models = {};
    const loader = new THREE.GLTFLoader();
    const draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) loader.setDRACOLoader(draco);
    const fetchOne = (name, model, size) => loader.load(`assets/models/${model}.glb`, (gltf) => {
      if (this.left) return;
      const scene = gltf.scene;
      scene.scale.setScalar(size);
      scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
      scene.visible = false;
      root.add(scene);
      this.models[name] = scene;
    }, undefined, (error) => console.warn(`[treelife] no ${model}: ${error?.message ?? error}`));
    fetchOne('mango', 'realmango', 2.6);
    fetchOne('coconut', 'realcoconut', 2.4);
    fetchOne('can', 'wateringcan', 1.0);
    fetchOne('sapling', 'realsapling', 1.0);

    fetchModels(this.el.sceneEl, ['boy']).then((models) => {
      if (this.left) return;
      this.boy = person(models, { kind: 'boy', height: TALL, tone: 3, own: { top: '#e3a63a', bottom: '#4b3a2b' }, wear: { shirt: '#e3a63a', shorts: '#4b3a2b' } }, true);
      this.gait = gaitOf(this.boy, { bounce: 0.4 });
      root.add(this.boy.mesh);
      // Said again, so the shadows are set on the boy who has just arrived.
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    this.boy?.free();
    this.root.traverse((object) => {
      if (!object.isMesh || object.isSkinnedMesh) return;
      object.geometry?.dispose();
      if (object.material && object.material !== flatMaterial()) object.material.dispose?.();
    });
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ helpers -- */

  /** The boy standing at a place, facing a way (0 is towards where the child started). */
  at(x, z, facing, y = 0.02) {
    const made = this.boy;
    made.mesh.visible = true;
    made.mesh.position.set(x, y, z);
    made.mesh.rotation.y = facing;
    return made;
  },

  idle(t) { return stand(this.boy, this.boy.pose, t, 2.1); },

  /** Turn his head to a place in the lane: `y` is how high. */
  gaze(x, y, z, much = 1) {
    const made = this.boy, p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + made.size.h * 0.9 + p[AT.y]), much);
  },

  /** Look at the child watching (where they stand for this stop). */
  atChild(act, much = 1) {
    const [x, z] = STOPS[act].stand;
    this.gaze(x, 1.15, z, much);
  },

  /** Put a hand at a place in the lane. */
  reach(s, x, y, z, much = 1) {
    const made = this.boy, p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(made, p, s, dx * Math.cos(facing) - dz * Math.sin(facing), y - at.y, dx * Math.sin(facing) + dz * Math.cos(facing), much);
  },

  /** Lean from the hips (back, if less than nought), the feet staying where they are. */
  lean(much) {
    const made = this.boy, p = made.pose, { h, hipWide, ankle } = made.size;
    p[AT.lean] += much;
    p[AT.z] -= much * h * 0.09;
    plant(made, p, 1, hipWide * 1.08, ankle, 0);
    plant(made, p, -1, -hipWide * 1.08, ankle, 0);
  },

  /** A place in front of him: `ahead` metres before him, `across` to his +x side, `y` up. */
  infront(ahead, across, y) {
    const { position, rotation } = this.boy.mesh, f = rotation.y;
    return { x: position.x + Math.sin(f) * ahead + Math.cos(f) * across, y, z: position.z + Math.cos(f) * ahead - Math.sin(f) * across };
  },

  /** Put him in his pose, and work out where that leaves his bones. */
  pose() {
    strike(this.boy);
    this.boy.mesh.updateWorldMatrix(true, true);
  },

  /** Where the middle of a hand is, in the lane. */
  hand(s, out) {
    const made = this.boy, k = made.size.foreArm;
    return out.set(s * made.hang[0] * k, made.hang[1] * k, made.hang[2] * k)
      .applyMatrix4(made.bones[s > 0 ? 'foreR' : 'foreL'].matrixWorld).applyMatrix4(this.undo);
  },

  /** A model, shown at a place. */
  show(name, x, y, z, turn = 0) {
    const model = this.models[name];
    if (!model) return null;
    model.visible = true;
    model.position.set(x, y, z);
    model.rotation.set(0, turn, 0);
    return model;
  },

  /** Walking from the last stop's spot to this one's, `gone` metres along: answers whether he is there. */
  walkOn(act, into) {
    const i = ACTS.indexOf(act);
    const to = STOPS[act].boy, from = i > 0 ? STOPS[ACTS[i - 1]].boy : to;
    const long = Math.hypot(to.x - from.x, to.z - from.z);
    const gone = Math.min(long, Math.max(0, into) * PACE);
    if (long < 0.05 || gone >= long) return true;
    const k = gone / long;
    this.at(from.x + (to.x - from.x) * k, from.z + (to.z - from.z) * k, Math.atan2(to.x - from.x, to.z - from.z));
    walk(this.boy, this.boy.pose, gone, this.gait, into, 2.1);
    this.pose();
    return false;
  },

  /** Standing at this stop's spot, at ease. */
  place(act, t) {
    const { x, z, facing } = STOPS[act].boy;
    this.at(x, z, facing);
    this.idle(t);
  },

  /* ------------------------------------------------------- the stops -- */

  /** "Hello kids!": he waves at the child. */
  hello(t) {
    this.place('hello', t);
    wave(this.boy, this.boy.pose, t, during(t, 0.3, 99), 1);
    this.atChild('hello');
    this.pose();
  },

  /** "…It gives us sweet mangoes.": one drops by his feet; he bends, picks it up, and holds it up to the child. */
  mango(t) {
    this.place('mango', t);
    const [mx, my, mz] = this.mangoFrom;
    const lets = 1.6, ground = 0.035;
    const { x, z } = STOPS.mango.boy;
    const lands = { x: x + 0.38, z: z + 0.32 };
    // Looking up into the tree, then down at the mango, then at the child.
    if (t < lets + 0.9) this.gaze(mx, my, mz, smooth(t / 0.6));
    else if (t < 4.1) this.gaze(lands.x, 0, lands.z);
    else this.atChild('mango');
    const pick = 3.0, up = 4.0;
    const bend = during(t, pick - 0.5, up + 0.2, 0.5);
    this.lean(0.55 * bend);
    if (t < pick) {
      const k = smooth((t - lets) / Math.sqrt((2 * my) / 9.8));
      this.show('mango', mx + (lands.x - mx) * k, ground + dropped(t - lets, my - ground), mz + (lands.z - mz) * k, t * 2);
      this.reach(1, lands.x, 0.15, lands.z, bend);
    } else {
      // In his hand, and up to show the child.
      const k = smooth((t - up) / 0.7);
      const front = this.infront(0.22, 0.12, 0.62 + 0.38 * k);
      this.reach(1, t < up ? lands.x : front.x, t < up ? 0.15 : front.y, t < up ? lands.z : front.z, 1);
      this.pose();
      this.hand(1, a);
      this.show('mango', a.x, a.y + 0.02, a.z, 0.4);
      return;
    }
    this.pose();
  },

  /** "…Its twig cleans our teeth.": a neem twig in his hand, rubbed across his teeth. */
  neem(t) {
    this.place('neem', t);
    this.atChild('neem', 0.7);
    const h = this.boy.size.h;
    const brushing = during(t, 1.0, 99, 0.6);
    const rub = Math.sin(t * 9) * 0.035 * brushing;
    const mouth = this.infront(0.13, rub, h * 0.83);
    const low = this.infront(0.22, 0.12, h * 0.55);
    const k = smooth((t - 0.4) / 0.8);
    this.reach(1, low.x + (mouth.x - low.x) * k, low.y + (mouth.y - low.y) * k, low.z + (mouth.z - low.z) * k, 1);
    this.pose();
    this.hand(1, a);
    this.twig.visible = true;
    this.twig.position.copy(a);
    // Held across the mouth, side-on, as a datun is.
    this.twig.rotation.set(0, this.boy.mesh.rotation.y, Math.PI / 2 - 0.15);
    this.twig.position.x -= Math.cos(this.boy.mesh.rotation.y) * 0.08;
    this.twig.position.z += Math.sin(this.boy.mesh.rotation.y) * 0.08;
  },

  /** "…gives us cool shade.": sitting cross-legged on the rope cot in its shade, swinging gently, looking about. */
  banyan(t) {
    // From beside the cot up on to it: a step across and a hop up, then sitting.
    const on = smooth((t - 0.5) / 0.7);
    const { x, z, facing } = STOPS.banyan.boy;
    const made = this.at(x + (COT.x - x) * on, z + (COT.z - z) * on, facing, 0.02 + (COT.top - 0.02) * on);
    if (on < 0.5) this.idle(t);
    else sit(made, made.pose, t, 1.3);
    this.gaze(STOPS.banyan.tree[0], 6, STOPS.banyan.tree[1], 0.6 * during(t, 1.2, 4.2, 0.6));
    if (t > 4.2) this.atChild('banyan', smooth((t - 4.2) / 0.6));
    this.pose();
  },

  /** "…gives us coconuts.": one drops from the top with a bump and rolls; he jumps back, then looks up. */
  coconut(t) {
    const { x, z, facing } = STOPS.coconut.boy;
    const [cx, cy, cz] = this.coconutFrom;
    const lets = 1.4, fall = Math.sqrt((2 * cy) / 9.8);
    const lands = { x: x + 0.7, z: z - 0.45 };
    const back = 0.35 * smooth((t - lets - fall) / 0.35);
    this.at(x - Math.sin(facing) * back, z - Math.cos(facing) * back, facing);
    this.idle(t);
    const jump = during(t, lets + fall, lets + fall + 0.5, 0.15);
    this.boy.mesh.position.y += 0.06 * jump;
    this.lean(-0.1 * jump);
    if (t < lets + fall + 1.5) this.gaze(lands.x, 0.1, lands.z, 0.9);
    else if (t < 5.2) this.gaze(cx, cy, cz, smooth((t - lets - fall - 1.5) / 0.6));
    else this.atChild('coconut');
    this.pose();
    const k = clamp01((t - lets) / fall);
    const roll = 0.5 * (1 - (1 - clamp01((t - lets - fall) / 1.6)) ** 2);
    this.show('coconut', cx + (lands.x - cx) * k + roll, 0.0 + dropped(t - lets, cy, 0.12), cz + (lands.z - cz) * k, -t * 3 * (t > lets + fall ? 1 : 0.2));
  },

  /** "…It gives us bananas.": he reaches up towards the bunch hanging under the leaves. */
  banana(t) {
    this.place('banana', t);
    const { x: bx, y: by, z: bz } = this.bunchAt;
    this.gaze(bx, by, bz, smooth(t / 0.6) * (1 - during(t, 4.5, 99, 0.6)));
    if (t > 4.5) this.atChild('banana', smooth((t - 4.5) / 0.6));
    this.reach(1, bx + 0.12, Math.min(by, 1.45), bz + 0.2, during(t, 0.9, 4.8, 0.6));
    this.pose();
  },

  /** "…Birds make their nests in it.": he points up into the tree, where the parrots are coming in. */
  peepal(t) {
    this.place('peepal', t);
    const [px, pz] = STOPS.peepal.tree;
    this.gaze(px - 0.5, 3.4, pz + 0.75, smooth(t / 0.6) * (1 - during(t, 5.6, 99, 0.6)));
    if (t > 5.6) this.atChild('peepal', smooth((t - 5.6) / 0.6));
    const up = this.infront(0.25, 0.05, 1.5);
    this.reach(1, up.x + 0.1, up.y, up.z - 0.15, during(t, 0.8, 5.0, 0.5));
    this.pose();
  },

  /** How big the sapling has grown, `t` seconds into the watering (and after). */
  grown(t) { return 0.62 + 0.53 * smooth((t - 2.2) / 5.5); },

  /** "Let us plant a tree and give it water every day.": he tips the can over it; the water runs, the earth darkens, and it grows. */
  plant(t) {
    this.place('plant', t);
    const [hx, hz] = STOPS.plant.hole;
    this.gaze(hx, 0.4, hz, 0.9);
    this.sapling(t);
    const pour = during(t, 1.4, 99, 0.6);
    const lift = smooth((t - 0.3) / 0.9);
    // His right hand holds the can out over the heap; he leans a little to it.
    const over = { x: hx + 0.42, y: 0.62 + 0.1 * lift, z: hz - 0.05 };
    const low = this.infront(0.2, 0.15, 0.48);
    this.reach(1, low.x + (over.x - low.x) * lift, low.y + (over.y - low.y) * lift, low.z + (over.z - low.z) * lift, 1);
    this.lean(0.12 * lift);
    this.pose();
    this.hand(1, a);
    const can = this.show('can', a.x, a.y - 0.24, a.z, this.boy.mesh.rotation.y + Math.PI / 2);
    // Tipped towards the sapling, about the level line square to the way to it.
    const way = new THREE.Vector3(hx - a.x, 0, hz - a.z).normalize();
    if (can) can.rotateOnWorldAxis(new THREE.Vector3(way.z, 0, -way.x), TIP * pour);
    // The water: a stream of drops from the spout down on to the earth, all the time he pours.
    const spout = { x: a.x + way.x * 0.27, y: a.y - 0.1 - 0.08 * pour, z: a.z + way.z * 0.27 };
    const land = { x: hx + way.x * -0.08, y: 0.2, z: hz + way.z * -0.08 };
    this.drops.forEach((drop, i) => {
      if (pour < 0.6) { drop.visible = false; return; }
      const k = ((t * 1.6 + i / this.drops.length) % 1);
      drop.visible = true;
      // Out of the spout a little way, then falling faster and faster.
      drop.position.set(
        spout.x + (land.x - spout.x) * (0.35 * k + 0.65 * k * k) + Math.sin(i * 7.3) * 0.012,
        spout.y + (land.y - spout.y) * k * k,
        spout.z + (land.z - spout.z) * (0.35 * k + 0.65 * k * k) + Math.cos(i * 3.1) * 0.012,
      );
    });
    const soak = smooth((t - 1.9) / 3.5);
    this.soil.wet.material.opacity = 0.6 * soak;
  },

  /** The sapling in its heap of earth, grown as far as `t` has taken it. */
  sapling(t) {
    const [hx, hz] = STOPS.plant.hole;
    const model = this.show('sapling', hx, 0.12, hz, 0.6);
    if (model) model.scale.setScalar(this.grown(t));
  },

  /** "…Let us save trees!": he waves goodbye beside the young tree. */
  bye(t) {
    this.place('bye', t);
    this.sapling(99);
    this.soil.wet.material.opacity = 0.6;
    wave(this.boy, this.boy.pose, t, during(t, 0.3, 99), 1);
    this.atChild('bye');
    this.pose();
  },

  /* ------------------------------------------------------------ frames -- */

  tick() {
    if (!this.boy) return;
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
    this.boy.mesh.visible = false;
    this.twig.visible = false;
    for (const drop of this.drops) drop.visible = false;
    for (const model of Object.values(this.models)) model.visible = false;
    this.soil.wet.material.opacity = 0;

    if (this.arrived === null) {
      // Still on the way: the boy walks on ahead, and waits at his place if he gets there first.
      if (this.walkOn(act, into)) { this.place(act, into); this.atChild(act, 0.6); this.pose(); }
      if (act === 'plant') this.sapling(0);
      if (act === 'bye') this.sapling(99);
      return;
    }
    this[act](into - this.arrived);
  },
});
