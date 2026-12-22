/**
 * The wind at the salt pans, in the air-around-us lesson, and what it does
 * on each step. Air cannot be seen; what it does can. So everything here is
 * something the wind moves, moving, all the time, to the right (+x):
 *
 *   the wind sock on its pole, limp until the gust comes and then full;
 *   a kite a boy flies, on a string from his hand, its tail streaming;
 *   a pinwheel a girl holds up, spinning;
 *   the clothes on a washing line, blowing out and flapping;
 *   leaves blown off a neem, tumbling across in front of the child;
 *   three windmills on the far shore, their blades turning;
 *   a balloon the girl blows up, puff by puff, bigger and bigger;
 *   the two children breathing in, arms up, and out, a puff of breath.
 *
 * The sailing boat on the creek is a model and moves on its own path (it is
 * the lesson's, tools/build/airaround.js). The salt pans, the bunds, the
 * heaps of salt, the poles and the windmills' towers are drawn here too,
 * once, as one still mesh, because they belong with the things that move.
 *
 * As in commlife.js, nothing here remembers anything: each frame everything
 * is asked "it is second 3 of the step called `kite`, where are you?", and
 * the answer is a sum. So a paused lesson holds still, a step gone back to
 * starts again, and thirty headsets agree. Each step is one page, and
 * between two pages the view blinks (see `turned`).
 *
 * Where everything stands is `airPlan` in air-plan.js; `acts` is what happens
 * on each step, written into the place by tools/build/airaround.js.
 */

import { ACTS, airPlan } from './air-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { lookAt, stand, wave } from './people-moves.js';
import { AT, graspAt, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
const lerp = (a, b, k) => a + (b - a) * k;
/** A number from 0 to 1 that is always the same for the same `i`. */
const rand = (i) => { const n = Math.sin(i * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
/** How long the dark of a turned page lasts, in milliseconds. */
const PAGE = 230;
const PUFFS = 6;

const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const dummy = new THREE.Object3D();

/** A plain material of one colour, both sides drawn (cloth and paper have two). */
const cloth = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, ...more });

/** A mesh that throws a shadow and is not shaded by itself. */
function shaded(geometry, material, shadow = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* ----------------------------------------------------------- the place -- */

/**
 * Everything still: the salt pans (water and white crust between earth
 * bunds), the heaps of salt, the wind sock's pole, the washing line's poles
 * and rope, and the windmills' towers. One mesh in the flat material, and
 * one shiny one for the water in the pans.
 */
function stillParts(plan) {
  const parts = [];
  const water = [];
  const { pans, heaps, sock, line, mills } = plan;
  const colW = (pans.right - pans.left) / pans.cols;
  const rowD = (pans.near - pans.far) / pans.rows;
  for (let col = 0; col < pans.cols; col += 1) {
    for (let row = 0; row < pans.rows; row += 1) {
      const x = pans.left + colW * (col + 0.5);
      const z = pans.near - rowD * (row + 0.5);
      const w = colW - pans.bund, d = rowD - pans.bund;
      // Some beds still water; the rest dried to a white crust of salt, a little pink.
      if ((col + row) % 2 === 0) water.push({ x, z, w, d });
      else parts.push({ geometry: new THREE.BoxGeometry(w, 0.02, d), matrix: place(x, 0.012, z), color: (col + row) % 4 === 1 ? '#efeeea' : '#f1e6e4' });
    }
  }
  // The bunds: low earth walls round every bed.
  const bund = '#8f7a5c';
  for (let col = 0; col <= pans.cols; col += 1) {
    const x = pans.left + colW * col;
    parts.push({ geometry: new THREE.BoxGeometry(pans.bund, 0.14, pans.near - pans.far + pans.bund), matrix: place(x, 0.07, (pans.near + pans.far) / 2), color: bund });
  }
  for (let row = 0; row <= pans.rows; row += 1) {
    const z = pans.near - rowD * row;
    parts.push({ geometry: new THREE.BoxGeometry(pans.right - pans.left + pans.bund, 0.14, pans.bund), matrix: place((pans.left + pans.right) / 2, 0.07, z), color: bund });
  }
  // Heaps of salt, raked up.
  for (const heap of heaps) {
    parts.push({ geometry: new THREE.ConeGeometry(heap.r, heap.h, 18, 2), matrix: place(heap.x, heap.h / 2 + 0.14, heap.z), color: '#f4f3ef', shade: [0.78, 1], lumpy: 0.08 });
  }
  // The wind sock's pole: a steel pipe, with a ring at the top the sock turns on.
  parts.push(rod([sock.x, 0, sock.z], [sock.x, sock.pole + 0.15, sock.z], 0.035, '#9aa1a6', 8));
  parts.push({ geometry: new THREE.TorusGeometry(sock.mouth * 0.55, 0.015, 6, 14), matrix: place(sock.x, sock.pole, sock.z, { rx: Math.PI / 2 }), color: '#5c6266' });
  // The washing line: two bamboo poles and the rope between them.
  for (const end of [line.from, line.to]) parts.push(rod([end.x, 0, end.z], [end.x, line.high + 0.12, end.z], 0.03, '#b89a5e', 6));
  const sag = 0.1;
  for (let i = 0; i < 6; i += 1) {
    const u0 = i / 6, u1 = (i + 1) / 6;
    const y = (u) => line.high - sag * 4 * u * (1 - u);
    parts.push(rod(
      [lerp(line.from.x, line.to.x, u0), y(u0), lerp(line.from.z, line.to.z, u0)],
      [lerp(line.from.x, line.to.x, u1), y(u1), lerp(line.from.z, line.to.z, u1)],
      0.008, '#e8e2d2', 4,
    ));
  }
  // The windmills' towers, white, tapering, each with the box at the top that the blades turn on.
  for (const mill of mills) {
    parts.push({ geometry: new THREE.CylinderGeometry(0.7, 1.4, mill.hub, 12), matrix: place(mill.x, mill.hub / 2, mill.z), color: '#eef0f1', shade: [0.85, 1] });
    parts.push({ geometry: new THREE.BoxGeometry(1.4, 1.5, 3.6), matrix: place(mill.x, mill.hub + 0.5, mill.z + 0.6, { ry: -0.55 }), color: '#e8eaec' });
  }

  const still = new THREE.Mesh(mergeParts(parts), flatMaterial());
  still.userData.castShadow = true;
  still.userData.receiveShadow = true;

  const pools = new THREE.Group();
  const shine = new THREE.MeshStandardMaterial({ color: '#9ebfc6', roughness: 0.12, metalness: 0.1 });
  for (const one of water) {
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(one.w, one.d), shine);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(one.x, 0.02, one.z);
    pool.userData.castShadow = false;
    pool.userData.receiveShadow = true;
    pools.add(pool);
  }
  return { still, pools };
}

/* -------------------------------------------------------------- things -- */

/** A kite: a diamond in four colours on two sticks, with a tail of little bows. Its face is its own +z. */
function kite(wide) {
  const h = wide * 1.3, top = h * 0.58, low = -h * 0.42, cross = h * 0.12;
  const corner = { t: [0, top], r: [wide / 2, cross], b: [0, low], l: [-wide / 2, cross] };
  const tri = (p, q, colour) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, cross, 0, ...p, 0, ...q, 0], 3));
    g.computeVertexNormals();
    return { geometry: g, color: colour };
  };
  const face = mergeParts([
    tri(corner.l, corner.t, '#e0245e'),
    tri(corner.t, corner.r, '#ffc61a'),
    tri(corner.r, corner.b, '#e0245e'),
    tri(corner.b, corner.l, '#ffc61a'),
    { geometry: new THREE.BoxGeometry(0.018, top - low, 0.018), matrix: place(0, (top + low) / 2, 0.012), color: '#8a5a2b' },
    { geometry: new THREE.BoxGeometry(wide, 0.018, 0.018), matrix: place(0, cross, 0.012), color: '#8a5a2b' },
  ]);
  const body = shaded(face, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }));
  const group = new THREE.Group();
  group.add(body);
  // The tail: bows on a thread, each one its own mesh so the tail can wave.
  const bows = [];
  const bowColours = ['#2f7fe0', '#2fb35a', '#ff7a1a', '#7a3fb0', '#2f7fe0', '#2fb35a'];
  for (let i = 0; i < 6; i += 1) {
    const g = new THREE.BufferGeometry();
    const s = 0.09;
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -s, s * 0.6, 0, -s, -s * 0.6, 0, 0, 0, 0, s, -s * 0.6, 0, s, s * 0.6, 0], 3));
    g.computeVertexNormals();
    const bow = shaded(g, cloth(bowColours[i]));
    bows.push(bow);
    group.add(bow);
  }
  return { group, bows, low };
}

/** A pinwheel on its stick: four bent paper blades round a pin. The wheel turns about its own z. */
function pinwheel() {
  const R = 0.22;
  const colours = ['#e8473f', '#f5c02c', '#2f7fe0', '#2fb35a'];
  const wheel = new THREE.Group();
  colours.forEach((colour, i) => {
    const g = new THREE.BufferGeometry();
    // One blade: from the middle out to a corner, folded so it catches the wind.
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0, 0, R, 0, 0, R * 0.95, R * 0.95, 0.06,
      0, 0, 0, R * 0.95, R * 0.95, 0.06, R * 0.15, R * 0.55, 0.02,
    ], 3));
    g.computeVertexNormals();
    const blade = shaded(g, cloth(colour, { roughness: 0.7 }));
    blade.rotation.z = (i * Math.PI) / 2;
    wheel.add(blade);
  });
  const pin = shaded(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshStandardMaterial({ color: '#f2f2f2', roughness: 0.4 }));
  pin.position.z = 0.04;
  wheel.add(pin);
  const stick = shaded(new THREE.CylinderGeometry(0.009, 0.009, 0.55, 6), new THREE.MeshStandardMaterial({ color: '#2a8a4a', roughness: 0.6 }));
  stick.position.y = -0.27;
  const group = new THREE.Group();
  wheel.position.y = 0.01;
  group.add(stick, wheel);
  return { group, wheel };
}

/** The wind sock: five rings, red and white by turns, each hung from the end of the one before. */
function windsock(sock) {
  const rings = [];
  const root = new THREE.Group();
  const long = sock.long / 5;
  let parent = root;
  for (let i = 0; i < 5; i += 1) {
    const r0 = sock.mouth * (1 - i * 0.11), r1 = sock.mouth * (1 - (i + 1) * 0.11);
    const g = new THREE.CylinderGeometry(r1, r0, long, 16, 1, true);
    g.rotateZ(-Math.PI / 2); // along +x, the wide end at the pole
    g.translate(long / 2, 0, 0);
    const ring = shaded(g, cloth(i % 2 ? '#f4f1ea' : '#e8501e'));
    const joint = new THREE.Group();
    joint.add(ring);
    if (i > 0) joint.position.x = long;
    parent.add(joint);
    rings.push({ joint, ring });
    parent = joint;
  }
  root.position.set(sock.x, sock.pole, sock.z);
  return { root, rings };
}

/** A piece of cloth on the line: a grid of points that the wind pushes out to the right. */
function clothPiece(w, h, colour, cols = 6, rows = 9) {
  const g = new THREE.PlaneGeometry(w, h, cols, rows);
  const mesh = shaded(g, cloth(colour));
  mesh.frustumCulled = false;
  return { mesh, w, h, cols, rows };
}

/** A leaf: a pointed oval, green or turning yellow. */
function leafGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.07);
  shape.quadraticCurveTo(0.045, 0, 0, 0.07);
  shape.quadraticCurveTo(-0.045, 0, 0, -0.07);
  return new THREE.ShapeGeometry(shape, 4);
}

/** A windmill's blades: three long tapering blades on a hub. They turn about the hub's own z. */
function rotor(blade) {
  const parts = [{ geometry: new THREE.SphereGeometry(0.9, 12, 8), matrix: place(0, 0, 0.6, { sz: 1.4 }), color: '#f1f2f3' }];
  for (let i = 0; i < 3; i += 1) {
    const turn = (i * Math.PI * 2) / 3;
    const g = new THREE.CylinderGeometry(0.12, 0.45, blade, 4);
    g.translate(0, blade / 2 + 0.6, 0);
    g.scale(1, 1, 0.35);
    parts.push({ geometry: g, matrix: place(0, 0, 0.3, { rz: turn }), color: '#f4f5f6', shade: [0.9, 1] });
  }
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* ---------------------------------------------------------- component -- */

AFRAME.registerComponent('airlife', {
  schema: {
    /** What happens on each step, in step order (the methods of that name below). */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    this.plan = airPlan();
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.shown = null;
    this.turning = null;
    this.reached = 0;
    this.since = 0;
    this.gust = 1;

    const root = new THREE.Group();
    this.root = root;
    this.undo = new THREE.Matrix4();
    const plan = this.plan;

    const { still, pools } = stillParts(plan);
    this.still = still;
    this.pools = pools;
    root.add(still, pools);

    // The wind sock.
    this.sock = windsock(plan.sock);
    root.add(this.sock.root);

    // The clothes on the line, from the near pole to the far one.
    const pieces = [
      { u: 0.05, w: 0.62, h: 0.72, colour: '#2f6fd0' }, // a shirt
      { u: 0.27, w: 0.5, h: 1.35, colour: '#d6336c' }, // a dupatta, long
      { u: 0.47, w: 0.58, h: 0.78, colour: '#f5c02c' }, // a towel
      { u: 0.68, w: 0.5, h: 0.74, colour: '#2fa35a' }, // a frock
    ];
    this.cloths = pieces.map((one) => ({ ...one, ...clothPiece(one.w, one.h, one.colour) }));
    for (const piece of this.cloths) root.add(piece.mesh);

    // The leaves, all as one mesh of many copies.
    const leafMaterial = new THREE.MeshStandardMaterial({ vertexColors: false, color: '#ffffff', roughness: 0.8, side: THREE.DoubleSide });
    this.leafMesh = new THREE.InstancedMesh(leafGeometry(), leafMaterial, plan.leaves.count);
    const tint = new THREE.Color();
    for (let i = 0; i < plan.leaves.count; i += 1) {
      tint.set(['#4f9a2e', '#6fae3a', '#c9b23a', '#3f8a2a', '#b58a2a'][i % 5]);
      this.leafMesh.setColorAt(i, tint);
    }
    this.leafMesh.userData.castShadow = true;
    this.leafMesh.userData.receiveShadow = false;
    this.leafMesh.frustumCulled = false;
    root.add(this.leafMesh);

    // The windmills' blades.
    this.rotors = plan.mills.map((mill) => {
      const r = rotor(mill.blade);
      const hub = new THREE.Group();
      hub.position.set(mill.x, mill.hub + 0.5, mill.z + 0.6);
      hub.rotation.y = -0.55;
      hub.add(r);
      root.add(hub);
      return { r, mill };
    });

    // The kite, its string, and the pinwheel.
    this.kiteParts = kite(plan.kite.wide);
    root.add(this.kiteParts.group);
    const stringMaterial = new THREE.MeshStandardMaterial({ color: '#f6f2e6', roughness: 0.9 });
    this.string = [0, 1, 2].map(() => {
      const piece = shaded(new THREE.CylinderGeometry(0.006, 0.006, 1, 4), stringMaterial, false);
      root.add(piece);
      return piece;
    });
    this.pin = pinwheel();
    root.add(this.pin.group);

    // The balloon, and the puffs of breath.
    this.balloonMesh = shaded(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: '#e5262f', roughness: 0.35, metalness: 0.05 }));
    this.knot = shaded(new THREE.ConeGeometry(0.018, 0.035, 8), new THREE.MeshStandardMaterial({ color: '#c71f27', roughness: 0.5 }));
    root.add(this.balloonMesh, this.knot);
    this.puffs = Array.from({ length: PUFFS * 2 }, () => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }));
      puff.userData.castShadow = false;
      puff.userData.receiveShadow = false;
      root.add(puff);
      return puff;
    });

    this.el.setObject3D('life', root);

    const { people } = plan;
    fetchModels(this.el.sceneEl, ['girl', 'boy']).then((models) => {
      if (this.left) return;
      const make = (kind, height, tone, own) => person(models, { kind, height, tone, own, wear: own }, true);
      this.people = {
        girl: make('girl', people.girl, 0, { top: '#f2c84b', bottom: '#2f9a7a' }),
        boy: make('boy', people.boy, 1, { top: '#e8573f', bottom: '#3a4a6c' }),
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

  /** Turn a head to a place: `y` is how high. */
  gaze(who, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + made.size.h * 0.9 + p[AT.y]), much);
  },

  /** Look at the child watching. */
  atChild(who, much = 1) { this.gaze(who, 0, 1.15, 0, much); },

  /** Put a hand at a place. */
  reach(who, s, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(made, p, s, dx * Math.cos(facing) - dz * Math.sin(facing), y - at.y, dx * Math.sin(facing) + dz * Math.cos(facing), much);
  },

  /** Put a figure in its pose, and work out where that leaves its bones. */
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

  /** A place in front of a person: `ahead` metres before them, `across` to their +x side, `y` up from the ground. */
  infront(who, ahead, across, y) {
    const { position, rotation } = this.people[who].mesh, f = rotation.y;
    return { x: position.x + Math.sin(f) * ahead + Math.cos(f) * across, y, z: position.z + Math.cos(f) * ahead - Math.sin(f) * across };
  },

  /** How high a person's mouth is, as they stand now. */
  mouthY(who) {
    const made = this.people[who];
    return made.mesh.position.y + made.size.h * 0.82 + made.pose[AT.y];
  },

  /* ------------------------------------------------ what the wind moves -- */

  /** The wind sock: `fill` 0 hangs limp down the pole, 1 stands straight out with the wind. */
  blowSock(t, fill) {
    const droop = lerp(1.45, 0.12, fill);
    const open = 0.45 + 0.55 * fill;
    this.sock.root.rotation.set(0, 0, -droop);
    this.sock.rings.forEach(({ joint, ring }, i) => {
      if (i > 0) joint.rotation.set(0.07 * fill * Math.sin(t * 7 - i * 0.9), 0.06 * fill * Math.sin(t * 5.3 - i), -(0.05 + 0.08 * (1 - fill)) - 0.06 * fill * Math.sin(t * 6.1 - i * 1.1));
      ring.scale.set(1, open, open);
    });
  },

  /** The clothes on the line, blown out to the right by `gust` and flapping. */
  blowClothes(t, gust) {
    const { line } = this.plan;
    const along = a.set(line.to.x - line.from.x, 0, line.to.z - line.from.z);
    const span = along.length();
    along.normalize();
    const lineY = (u) => line.high - 0.1 * 4 * u * (1 - u);
    for (const piece of this.cloths) {
      const pos = piece.mesh.geometry.getAttribute('position');
      const { cols, rows, w, h } = piece;
      for (let col = 0; col <= cols; col += 1) {
        const u = piece.u + (col / cols) * (w / span);
        const x0 = line.from.x + along.x * span * u, z0 = line.from.z + along.z * span * u;
        let x = x0, y = lineY(u) - 0.02, z = z0;
        const seg = h / rows;
        for (let row = 0; row <= rows; row += 1) {
          if (row > 0) {
            const down = row / rows;
            const lift = gust * (0.55 + 0.35 * down) + gust * 0.22 * Math.sin(t * 6.3 + col * 0.7 + down * 3 + piece.u * 9);
            const angle = Math.min(1.35, Math.max(0.02, lift));
            x += Math.sin(angle) * seg;
            y -= Math.cos(angle) * seg;
            z += 0.025 * gust * Math.sin(t * 7.1 + col * 1.3 + row * 0.8);
          }
          pos.setXYZ(row * (cols + 1) + col, x, y, z);
        }
      }
      pos.needsUpdate = true;
      piece.mesh.geometry.computeVertexNormals();
    }
  },

  /** The leaves: `many` of them (0 to all) blowing across from the neem, tumbling as they go. */
  blowLeaves(t, many) {
    const { leaves, tree } = this.plan;
    const count = Math.round(many * leaves.count);
    for (let i = 0; i < leaves.count; i += 1) {
      if (i >= count) {
        dummy.position.set(0, -50, 0);
        dummy.scale.setScalar(0.0001);
      } else {
        const period = 5.2 + rand(i) * 2.4;
        const u = ((t + rand(i + 50) * period) / period) % 1;
        const start = tree.x + 1.0 + rand(i + 7) * 1.5;
        const x = lerp(start, leaves.to, u) + 0.3 * Math.sin(t * 2 + i);
        const z = lerp(leaves.near, leaves.far, rand(i + 13)) + 0.35 * Math.sin(t * 1.6 + i * 2.1);
        const fromY = lerp(1.6, leaves.high, rand(i + 21));
        const y = Math.max(leaves.low, lerp(fromY, leaves.low + rand(i + 3) * 0.8, u * u) + 0.35 * Math.sin(u * 9 + i));
        dummy.position.set(x, y, z);
        dummy.rotation.set(t * (2 + rand(i + 4) * 3) + i, t * (1.5 + rand(i + 5) * 2), t * (2.5 + rand(i + 6) * 2));
        dummy.scale.setScalar(2.0 * Math.min(1, u * 12, (1 - u) * 12));
      }
      dummy.updateMatrix();
      this.leafMesh.setMatrixAt(i, dummy.matrix);
    }
    this.leafMesh.instanceMatrix.needsUpdate = true;
  },

  /** The windmills' blades, turning `speed` times round a minute. */
  turnMills(t, speed) {
    for (const { r, mill } of this.rotors) r.rotation.z = -((t * speed) / 60 + mill.phase) * Math.PI * 2;
  },

  /**
   * The kite on the boy's string: `up` 0 is in his hand, 1 is up in the sky,
   * dancing in the wind. The string runs from his hand to it.
   */
  flyKite(t, up) {
    const { kite: spot } = this.plan;
    const hand = this.hand('boy', 1, b);
    const k = smooth(up);
    const sky = c.set(
      spot.x + 0.45 * Math.sin(t * 1.3) + 0.2 * Math.sin(t * 2.9),
      spot.y + 0.35 * Math.sin(t * 1.7 + 1) + 0.12 * Math.sin(t * 3.7),
      spot.z + 0.3 * Math.sin(t * 0.9),
    );
    const near = { x: hand.x + 0.35, y: hand.y + 0.25, z: hand.z };
    const g = this.kiteParts.group;
    g.visible = true;
    g.position.set(lerp(near.x, sky.x, k), lerp(near.y, sky.y, k) + Math.sin(k * Math.PI) * 1.2, lerp(near.z, sky.z, k));
    g.rotation.set(-0.35 * k, -0.45, -0.25 * k + 0.18 * k * Math.sin(t * 2.3));
    g.scale.setScalar(lerp(0.55, 1, k));
    // The tail streams out down-wind, waving.
    const { bows, low } = this.kiteParts;
    bows.forEach((bow, i) => {
      const d = (i + 1) * 0.22;
      bow.visible = true;
      bow.position.set(d * 0.55 * k + 0.08 * Math.sin(t * 6 - i * 0.9), low - d * (1 - 0.45 * k), 0.06 * Math.sin(t * 5 - i));
      bow.rotation.set(0, 0, 0.6 * Math.sin(t * 6 - i));
    });
    // The string, from his hand to the kite, sagging a little in the middle.
    g.updateMatrixWorld(true);
    const end = a.set(0, this.kiteParts.low * 0.15, 0).applyMatrix4(g.matrix);
    const points = [0, 1 / 3, 2 / 3, 1].map((u) => new THREE.Vector3(
      lerp(hand.x, end.x, u), lerp(hand.y, end.y, u) - 4 * u * (1 - u) * 0.06 * hand.distanceTo(end) * k, lerp(hand.z, end.z, u),
    ));
    this.string.forEach((piece, i) => {
      const from = points[i], to = points[i + 1];
      piece.visible = true;
      piece.position.copy(from).add(to).multiplyScalar(0.5);
      piece.scale.set(1, from.distanceTo(to), 1);
      piece.quaternion.setFromUnitVectors(UP, c.copy(to).sub(from).normalize());
    });
  },

  /** The pinwheel in the girl's hand, `speed` turns a second. */
  spinPinwheel(t, speed, s = 1) {
    const g = this.pin.group;
    g.visible = true;
    this.hand('girl', s, g.position);
    g.position.y += 0.22;
    g.rotation.set(0, this.people.girl.mesh.rotation.y + 0.5, 0);
    this.pin.wheel.rotation.z = -t * speed * Math.PI * 2;
  },

  /** How hard the wind blows on this page, at this second (1 is a steady breeze). */
  windOf(act, t) {
    if (act === 'wind') return lerp(0.05, 1, smooth((t - 4.9) / 1.2)) + 0.3 * during(t, 5.6, 8.5, 0.8); // "Look" is at 5.1 s in the English voice
    if (act === 'clothes') return 1.15 + 0.25 * Math.sin(t * 1.4);
    if (act === 'leaves') return 1.25;
    return 1 + 0.12 * Math.sin(t * 0.9);
  },

  /* ------------------------------------------------------- the pages -- */

  /** "Hello kids!": the two of them wave, and everything round them blows in the wind. */
  hello(t) {
    const { boy, girl } = this.plan.spots.pair;
    this.at('boy', boy.x, boy.z, boy.facing); this.idle('boy', t);
    wave(this.people.boy, this.people.boy.pose, t, during(t, 0.4, 99), -1); this.atChild('boy');
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t + 1.1);
    wave(this.people.girl, this.people.girl.pose, t + 0.4, during(t, 0.7, 99), 1); this.atChild('girl');
    this.pose('boy'); this.pose('girl');
  },

  /** "We cannot see air, but we can feel it…": still air (the sock hangs limp, the clothes hang down), then, on "Look", the gust comes and fills the wind sock. They look up at it. */
  wind(t) {
    const { boy, girl } = this.plan.spots.pair;
    const { sock } = this.plan;
    for (const [who, spot] of [['boy', boy], ['girl', girl]]) {
      this.at(who, spot.x, spot.z, spot.facing); this.idle(who, t + who.length);
      // They look round at the child while the air is still, and up at the sock as the gust comes ("Look, the wind fills the wind sock!").
      if (t < 4.8) this.atChild(who, 0.8);
      else this.gaze(who, sock.x + 0.6, sock.pole, sock.z, during(t, 4.8, 99, 0.6));
      this.pose(who);
    }
  },

  /** "The wind lifts the kite…": the boy lets it go and it climbs on its string, high over the salt pans. */
  kite(t) {
    const { boy } = this.plan.spots;
    const { kite: spot } = this.plan;
    this.at('boy', boy.x, boy.z, boy.facing); this.idle('boy', t);
    // His string hand up and forward, tugging now and then.
    const tug = 0.06 * Math.max(0, Math.sin(t * 2.2));
    const to = this.infront('boy', 0.32, 0.12, this.people.boy.size.h * (0.78 + 0.12 * smooth((t - 0.6) / 1.5)) - tug);
    this.reach('boy', 1, to.x, to.y, to.z);
    this.gaze('boy', spot.x, spot.y * smooth((t - 0.4) / 3), spot.z, 0.9);
    this.pose('boy');
    this.flyKite(t, (t - 0.5) / 3.2);
  },

  /** "The wind turns the pinwheel…": the girl holds it up; it turns slowly, then the gust spins it fast. */
  pinwheel(t) {
    const { girl } = this.plan.spots;
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    const up = this.infront('girl', 0.25, 0.14, this.people.girl.size.h * 0.86);
    this.reach('girl', 1, up.x, up.y, up.z, during(t, 0.2, 99, 0.6));
    if (t < 4) this.gaze('girl', up.x, up.y + 0.3, up.z, 0.8);
    else this.atChild('girl', during(t, 4, 99, 0.6));
    this.pose('girl');
    // Turns lazily at first, then the wind spins it round and round.
    const spin = 0.6 * t + 2.6 * Math.max(0, t - 1.2) - 1.3 * smooth((t - 1.2) / 1.0);
    this.spinPinwheel(spin, 1);
  },

  /** "The wind flaps the wet clothes…": the clothes alone, blowing hard. */
  clothes() {},

  /** "…The wind blows the leaves": a whirl of leaves off the neem and across. */
  leaves() {},

  /** "…the big windmills": the blades turning faster. */
  windmill() {},

  /** "The wind pushes the sail…": the boat is the lesson's; nothing else moves here but the wind. */
  sailboat() {},

  /** "We blow air into a balloon…": puff by puff, bigger and bigger; then she holds it up and it bobs in the wind. */
  balloon(t) {
    const { blower: girl } = this.plan.spots;
    const made = this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    const blows = 5, from = 0.9, each = 1.15, done = from + blows * each;
    // How big: it grows only while she blows, and stays between breaths.
    let full = 0;
    for (let i = 0; i < blows; i += 1) full += smooth((t - (from + i * each + 0.35)) / (each * 0.6));
    full /= blows;
    const r = lerp(0.035, 0.17, full);
    const mouthY = this.mouthY('girl');
    const held = t > done + 0.4;
    let centre;
    if (!held) {
      // At her lips: the balloon in front of her face, a hand each side of its neck.
      const breath = 0.6 + 0.4 * Math.cos(((t - from) / each) * Math.PI * 2);
      centre = this.infront('girl', 0.08 + r * 0.95, 0, mouthY + r * 0.25);
      for (const s of [1, -1]) {
        const at = this.infront('girl', 0.09, s * 0.04, mouthY - 0.02);
        this.reach('girl', s, at.x, at.y, at.z, during(t, 0.1, done + 0.6, 0.5));
      }
      made.pose[AT.chest] -= 0.05 * breath * during(t, from, done, 0.4);
      made.pose[AT.head] += 0.08;
    } else {
      // Held up high in one hand, leaning with the wind and bobbing.
      const lift = smooth((t - done - 0.4) / 0.9);
      const up = this.infront('girl', 0.18, 0.2, lerp(mouthY - 0.05, made.size.h * 1.05, lift));
      this.reach('girl', 1, up.x, up.y, up.z);
      this.atChild('girl', during(t, done + 0.8, 99, 0.6));
    }
    this.pose('girl');
    if (held) {
      this.hand('girl', 1, a);
      centre = { x: a.x + 0.04 + 0.05 * Math.sin(t * 2.1), y: a.y + r + 0.06 + 0.03 * Math.sin(t * 2.7), z: a.z };
    }
    this.balloonMesh.visible = true;
    this.balloonMesh.position.set(centre.x, centre.y, centre.z);
    this.balloonMesh.scale.set(r, r * 1.12, r);
    this.knot.visible = true;
    const facing = made.mesh.rotation.y;
    if (held) this.knot.position.set(centre.x, centre.y - r * 1.12, centre.z);
    else this.knot.position.set(centre.x - Math.sin(facing) * r, centre.y - r * 0.2, centre.z - Math.cos(facing) * r);
    this.knot.rotation.set(held ? 0 : -Math.PI / 2, facing, 0);
  },

  /** "We breathe air in, and breathe air out…": both breathe in slowly, arms rising, then out, and the breath puffs from their mouths. */
  breathe(t) {
    const { boy, girl } = this.plan.spots.pair;
    const cycle = 5;
    [['boy', boy], ['girl', girl]].forEach(([who, spot], n) => {
      const made = this.at(who, spot.x, spot.z, spot.facing); this.idle(who, t);
      const u = (t % cycle) / cycle;
      // In over the first half (arms up, chest up), out over the second (arms down).
      const k = u < 0.5 ? smooth(u / 0.5) : 1 - smooth((u - 0.5) / 0.5);
      const h = made.size.h;
      for (const s of [1, -1]) {
        const to = this.infront(who, 0.08, s * h * (0.3 + 0.08 * k), h * (0.5 + 0.38 * k));
        this.reach(who, s, to.x, to.y, to.z, 0.95);
      }
      made.pose[AT.chest] -= 0.1 * k;
      made.pose[AT.head] -= 0.12 * k;
      if (t > 7.5) this.atChild(who, during(t, 7.5, 99, 0.6));
      this.pose(who);
      // The breath out: little white puffs from the mouth, drifting off and fading.
      const mouth = this.infront(who, 0.1, 0, this.mouthY(who));
      for (let i = 0; i < PUFFS; i += 1) {
        const puff = this.puffs[n * PUFFS + i];
        const age = (u - 0.5) * cycle - i * 0.28;
        if (u < 0.5 || age < 0 || age > 1.6) continue;
        const along = age / 1.6;
        const out = this.infront(who, 0.1 + along * 0.55, 0, 0);
        puff.visible = true;
        puff.position.set(out.x + along * 0.25, mouth.y + along * 0.08, out.z);
        puff.scale.setScalar(0.025 + along * 0.06);
        puff.material.opacity = 0.55 * (1 - along);
      }
    });
  },

  /** "…Air is everywhere!": the boy flies his kite, the girl holds up her pinwheel, and both wave. */
  bye(t) {
    const { boy, girl } = this.plan.spots;
    this.at('boy', boy.x, boy.z, boy.facing); this.idle('boy', t);
    const to = this.infront('boy', 0.32, 0.12, this.people.boy.size.h * 0.9);
    this.reach('boy', 1, to.x, to.y, to.z);
    wave(this.people.boy, this.people.boy.pose, t, during(t, 0.6, 99), -1);
    this.atChild('boy', 0.8);
    this.pose('boy');
    this.flyKite(t + 20, 1);

    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t + 1);
    const up = this.infront('girl', 0.25, 0.14, this.people.girl.size.h * 0.86);
    this.reach('girl', 1, up.x, up.y, up.z);
    wave(this.people.girl, this.people.girl.pose, t + 0.5, during(t, 0.9, 99), -1);
    this.atChild('girl');
    this.pose('girl');
    this.spinPinwheel(t * 2.2, 1);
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

  tick(time) {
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

    // The wind blows whatever the page: the clothes, the sock, the leaves and
    // the windmills run on the clock of the whole visit, so they never jump.
    const clock = time / 1000;
    const gust = this.windOf(act, into);
    this.blowClothes(clock, act === 'wind' ? gust : Math.max(gust, 0.9));
    this.blowSock(clock, act === 'wind' ? clamp01(gust) : 1);
    this.blowLeaves(clock, act === 'leaves' ? 1 : act === 'bye' || act === 'hello' ? 0.35 : act === 'wind' ? 0.25 * clamp01(gust) : 0.15);
    this.turnMills(clock, act === 'windmill' ? 30 : 17);

    if (!this.people) return;
    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();
    for (const made of Object.values(this.people)) made.mesh.visible = false;
    for (const mesh of [this.kiteParts.group, ...this.string, this.pin.group, this.balloonMesh, this.knot, ...this.puffs]) mesh.visible = false;

    this[act](into);
  },
});
