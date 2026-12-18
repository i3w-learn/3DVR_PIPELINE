/**
 * The courtyard of the save-water lesson, and what happens in it on each
 * step: a girl fills a glass at the tap and drinks; her mother pours water
 * from a lota into the pot on the stove; the girl pours mugs of water over
 * her head from a bucket; her mother scrubs, wrings and shakes out a cloth at
 * the wash tub; the girl waters a plant from a can; the tap is left running
 * and the bucket spills over, and she runs to close it; the tap drips, drop
 * by drop, and her mother tightens it with a spanner; a pipe left running
 * pours water into the corner, is stopped, and a plant is watered from a
 * bucket with a mug instead; peel goes into the green dustbin and paper into
 * the blue one; and the two of them wave.
 *
 * The place is built here too: the walls round the courtyard, the washing
 * place with its tap, the kitchen platform and its stove, the tub on its
 * stool, the dustbins. Doors, windows, plants and the clothes line are
 * downloaded models the tool sets against these walls.
 *
 * As in mannerslife.js, nothing here remembers anything: each frame the
 * whole courtyard is asked "it is second 3 of the step called `close`, where
 * is everything?", and the answer is a sum. So a paused lesson holds still,
 * a step gone back to starts again, and thirty headsets agree. Between two
 * steps the view blinks dark (see `turned`).
 *
 * Water is drops, many of them: a stream is a chain of short drops sliding
 * down the line a real stream takes (`Stream`), so a tap falls straight, a
 * lota pours in an arc and a pipe gushes out across the floor, all from one
 * sum. Where water lands it throws drops up (`Splash`), and the floor under
 * it darkens and spreads (`puddle`).
 *
 * Where everything stands is `waterPlan` in savewater-plan.js; `acts` is
 * what happens on each step, written into the place by tools/build/savewater.js.
 */

import { ACTS, waterPlan } from './savewater-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, lookAt, stand, walk, wave } from './people-moves.js';
import { AT, graspAt, plant, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
/** From 0 to 1 between two moments, eased. */
const span = (t, from, to) => smooth((t - from) / (to - from));
const mix = (a, b, k) => a + (b - a) * k;

/** How long the dark of a turned page lasts, in milliseconds. */
const PAGE = 230;
/** How fast people walk, in metres a second. */
const PACE = 0.85;
const G = 9.8;
/** Where on a head the mouth and the crown are, as parts of the body's height from the joint of the head. */
const MOUTH = { up: 0.056, out: 0.082 };
const CROWN = 0.095;

const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
const ahead = new THREE.Vector3(), side = new THREE.Vector3(), over = new THREE.Vector3();
const q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
const one = new THREE.Object3D();

const box = (w, h, dz, x, y, z, color, turned = {}) => ({ geometry: new THREE.BoxGeometry(w, h, dz), matrix: place(x, y, z, turned), color });
const tube = (top, foot, h, x, y, z, color, sides = 20, open = false, turned = {}) => ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides, 1, open), matrix: place(x, y, z, turned), color });
const ball = (r, x, y, z, color, sx = 1, sy = 1, sz = 1) => ({ geometry: new THREE.SphereGeometry(r, 14, 10), matrix: place(x, y, z, { sx, sy, sz }), color });

let steelMaterial = null;
const steel = () => (steelMaterial ??= new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.72, roughness: 0.3, side: THREE.DoubleSide }));
let waterMaterial = null;
const water = () => (waterMaterial ??= new THREE.MeshStandardMaterial({
  color: '#8fd0ff', emissive: '#2f86c8', emissiveIntensity: 0.38, transparent: true, opacity: 0.88, roughness: 0.06, metalness: 0.1, depthWrite: false,
}));

/** Coloured parts as one mesh, hidden until a step shows it. */
function made(parts, { casts = true, material = flatMaterial(), shown = false } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = false;
  mesh.visible = shown;
  return mesh;
}

/** A flat round of water, lying down, radius 1: scaled to the container it is in. */
function surface() {
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 28), water());
  mesh.rotation.x = -Math.PI / 2;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.renderOrder = 2;
  mesh.visible = false;
  return mesh;
}

/**
 * A stream of water: a chain of short drops, each sliding along the path a
 * thrown drop takes. `set` gives where it leaves, how fast and which way,
 * and the height it ends at; `flow` (0 to 1) is how thick it runs, and
 * `spread` fans it out, as the rose of a watering can does.
 */
class Stream {
  constructor(count, radius) {
    this.mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(radius, radius * 0.8, 1, 7, 1), water(), count);
    this.mesh.frustumCulled = false;
    this.mesh.userData.castShadow = false;
    this.mesh.userData.receiveShadow = false;
    this.mesh.renderOrder = 3;
    this.mesh.visible = false;
    this.end = new THREE.Vector3();
    this.across = new THREE.Vector3();
    this.along = new THREE.Vector3();
  }

  /** How long a drop takes from leaving to landing. */
  static fall(fromY, vy, toY) {
    return (vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, fromY - toY))) / G;
  }

  set(from, vel, toY, t, flow = 1, spread = 0) {
    const mesh = this.mesh, n = mesh.count;
    if (flow <= 0.02) { mesh.visible = false; return this.end.copy(from); }
    mesh.visible = true;
    const T = Math.max(0.05, Stream.fall(from.y, vel.y, toY));
    const step = (Math.hypot(vel.x, vel.z, vel.y + G * T * 0.5) * T) / n;
    // Across the stream, for a fan of drops.
    const side = this.across.set(-vel.z, 0, vel.x);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize();
    for (let i = 0; i < n; i += 1) {
      const s = (i / n + t / T) % 1, tau = s * T;
      const fan = spread ? Math.sin(i * 12.9898) * spread * s : 0;
      const fan2 = spread ? Math.cos(i * 4.1414) * spread * s * 0.6 : 0;
      one.position.set(from.x + vel.x * tau + side.x * fan, from.y + vel.y * tau - 0.5 * G * tau * tau + fan2, from.z + vel.z * tau + side.z * fan);
      one.quaternion.setFromUnitVectors(UP, this.along.set(vel.x, vel.y - G * tau, vel.z).normalize());
      const thick = flow * (spread ? 0.8 : 1);
      one.scale.set(thick, step * (spread ? 1.2 : 1.9), thick);
      one.updateMatrix();
      mesh.setMatrixAt(i, one.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    // Where it lands.
    return this.end.set(from.x + vel.x * T, toY, from.z + vel.z * T);
  }
}

/** Drops thrown up where water lands, and falling back. */
class Splash {
  constructor(count, radius) {
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(radius, 6, 5), water(), count);
    this.mesh.frustumCulled = false;
    this.mesh.userData.castShadow = false;
    this.mesh.userData.receiveShadow = false;
    this.mesh.renderOrder = 3;
    this.mesh.visible = false;
  }

  /** Thrown up from `at`, `wide` metres round, `high` up; `much` is how many of them fly. */
  burst(at, t, wide = 0.12, high = 0.12, much = 1, pace = 2.2) {
    const mesh = this.mesh, n = mesh.count;
    mesh.visible = much > 0.02;
    for (let i = 0; i < n; i += 1) {
      const life = (t * pace + i * 0.381) % 1, round = i * 2.399;
      const on = i / n < much;
      one.position.set(at.x + Math.cos(round) * wide * life, at.y + high * 4 * life * (1 - life), at.z + Math.sin(round) * wide * life);
      one.scale.setScalar(on ? 1 - 0.6 * life : 0);
      one.quaternion.identity();
      one.updateMatrix();
      mesh.setMatrixAt(i, one.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  /** Dripping off a body or a cloth: drops falling from round a ring at height `top`, `wide` across, to `bottom`. */
  rain(x, z, top, bottom, t, wide, much = 1, pace = 1.6) {
    const mesh = this.mesh, n = mesh.count;
    mesh.visible = much > 0.02;
    for (let i = 0; i < n; i += 1) {
      const life = (t * pace + i * 0.618) % 1, round = i * 2.399;
      const on = i / n < much;
      const r = wide * (0.5 + 0.5 * ((i * 7) % 5) / 4);
      one.position.set(x + Math.cos(round) * r, top - (top - bottom) * life * life, z + Math.sin(round) * r);
      one.scale.set(on ? 0.8 : 0, on ? 1.8 : 0, on ? 0.8 : 0);
      one.quaternion.identity();
      one.updateMatrix();
      mesh.setMatrixAt(i, one.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Wet floor: a dark, glossy patch that grows. */
function puddle(color) {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(1, 36),
    new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.55, roughness: 0.12, metalness: 0.15, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

/* ------------------------------------------------- things to hold -- */

/** A steel tumbler, its foot at 0 0 0: open at the top. */
const GLASS = { r: 0.048, foot: 0.04, high: 0.14 };
function tumbler() {
  return made([
    tube(GLASS.r, GLASS.foot, GLASS.high, 0, GLASS.high / 2, 0, '#d9dde0', 22, true),
    tube(GLASS.foot, GLASS.foot, 0.004, 0, 0.002, 0, '#c9ced2', 22),
  ], { material: steel() });
}

/** A steel lota, its foot at 0 0 0: a round belly, a narrow neck and a lip. */
const LOTA = { lip: 0.2, mouth: 0.047, hold: 0.085 };
function lota() {
  return made([
    ball(0.085, 0, 0.088, 0, '#d4b06a', 1, 0.9, 1),
    tube(0.045, 0.05, 0.06, 0, 0.17, 0, '#d4b06a', 20, true),
    { geometry: new THREE.TorusGeometry(0.048, 0.008, 8, 22), matrix: place(0, LOTA.lip, 0, { rx: Math.PI / 2 }), color: '#c9a45e' },
    tube(0.05, 0.055, 0.012, 0, 0.006, 0, '#c9a45e'),
  ], { material: steel() });
}

/** A plastic mug, its foot at 0 0 0, the handle on -x so the lip it pours from is +x. */
const MUG = { r: 0.068, high: 0.13 };
function mug() {
  return made([
    tube(MUG.r, MUG.r * 0.9, MUG.high, 0, MUG.high / 2, 0, '#2f7fd8', 20, true),
    tube(MUG.r * 0.9, MUG.r * 0.9, 0.005, 0, 0.003, 0, '#2a70c0'),
    { geometry: new THREE.TorusGeometry(0.034, 0.008, 8, 14, Math.PI), matrix: place(-MUG.r, MUG.high * 0.52, 0, { rz: Math.PI / 2 }), color: '#2f7fd8' },
  ]);
}

/** A plastic bucket, its foot at 0 0 0, with a wire handle lying down. */
function bucketMesh(plan, color) {
  const { high, top, foot } = plan;
  return made([
    tube(top, foot, high, 0, high / 2, 0, color, 24, true),
    tube(foot, foot, 0.01, 0, 0.005, 0, color, 24),
    { geometry: new THREE.TorusGeometry(top, 0.012, 8, 28), matrix: place(0, high, 0, { rx: Math.PI / 2 }), color },
    { geometry: new THREE.TorusGeometry(top * 0.98, 0.004, 6, 20, Math.PI), matrix: place(0, high, 0, { rx: -Math.PI / 2 + 0.25 }), color: '#9aa1a6' },
  ]);
}

/** A watering can, held at 0 0 0 by the top of its handle; the spout runs out along +x and ends in a rose. */
const CAN = { rose: [0.3, -0.02, 0] };
function wateringCan() {
  return made([
    tube(0.085, 0.09, 0.17, 0, -0.16, 0, '#2f9e44', 22),
    tube(0.06, 0.07, 0.02, 0, -0.065, 0, '#2b8a3e', 22),
    { geometry: new THREE.TorusGeometry(0.075, 0.012, 8, 18, Math.PI), matrix: place(-0.01, -0.07, 0, {}), color: '#2b8a3e' },
    rod([0.07, -0.2, 0], [0.28, -0.03, 0], 0.014, '#2f9e44', 10),
    tube(0.038, 0.02, 0.03, CAN.rose[0], CAN.rose[1], 0, '#2b8a3e', 16, false, { rz: Math.PI / 2 + 0.7 }),
  ]);
}

/** A spanner, its jaw at 0 0 0 and its handle up +y. */
function spanner() {
  return made([
    box(0.028, 0.24, 0.008, 0, 0.13, 0, '#b8bec3'),
    { geometry: new THREE.TorusGeometry(0.026, 0.01, 6, 14, Math.PI * 1.4), matrix: place(0, 0, 0, { rz: -Math.PI * 0.2 }), color: '#c4c9cd' },
  ], { material: steel() });
}

/** A cloth to wash, hung from its top edge at 0 0 0: a kurta-coloured piece, a little crumpled. */
function cloth() {
  const geometry = new THREE.PlaneGeometry(0.42, 0.34, 8, 6);
  const at = geometry.getAttribute('position');
  for (let i = 0; i < at.count; i += 1) {
    const x = at.getX(i), y = at.getY(i);
    at.setZ(i, 0.012 * Math.sin(x * 31 + y * 17) + 0.01 * Math.sin(y * 23));
    at.setY(i, y - 0.17);
  }
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: '#e8762b', roughness: 0.95, side: THREE.DoubleSide }));
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

/** A banana skin, held by its stalk: three yellow flaps hanging down. */
function peel() {
  const parts = [tube(0.006, 0.008, 0.03, 0, 0.0, 0, '#6b5a2a', 6)];
  for (let i = 0; i < 3; i += 1) {
    const r = (i / 3) * TAU;
    parts.push({ geometry: new THREE.BoxGeometry(0.03, 0.13, 0.006), matrix: place(Math.cos(r) * 0.02, -0.07, Math.sin(r) * 0.02, { ry: -r, rz: Math.cos(r) * 0.35, rx: Math.sin(r) * 0.35 }), color: '#f2c230' });
  }
  return made(parts);
}

/** A crumpled ball of paper. */
function paperBall() {
  return made([{ geometry: new THREE.IcosahedronGeometry(0.045, 1), matrix: place(0, 0, 0), color: '#f4f1e8', lumpy: 0.45, flat: true }]);
}

/** A big red cross, standing up, for "not like this"; and a green tick for "like this". */
function cross() {
  return made([box(0.09, 0.6, 0.06, 0, 0, 0, '#e03131', { rz: Math.PI / 4 }), box(0.09, 0.6, 0.06, 0, 0, 0, '#e03131', { rz: -Math.PI / 4 })], { casts: false });
}
function tick() {
  return made([box(0.09, 0.22, 0.06, -0.1, -0.05, 0, '#2f9e44', { rz: Math.PI / 4 }), box(0.09, 0.5, 0.06, 0.1, 0.08, 0, '#2f9e44', { rz: -Math.PI / 5 })], { casts: false });
}

/* ----------------------------------------------------- the place -- */

/** The walls of the courtyard, the washing place and its tap post, the kitchen platform, the stool, the bins: one mesh. */
function courtyard(plan) {
  const { yard, wash, post, kitchen, stove, stool, bins } = plan;
  const WALL = '#e9d6ac', DADO = '#a4593b', BAND = '#f6ecd6', CEMENT = '#b7b2a8';
  const parts = [];
  const wall = (x0, x1, z0, z1, high) => {
    const w = Math.abs(x1 - x0), dz = Math.abs(z1 - z0), x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    parts.push(box(w, high, dz, x, high / 2, z, WALL));
    // A dado of red oxide at the foot, a hand proud of the wall, and a cream band at each floor and along the top.
    parts.push(box(w + 0.04, 0.9, dz + 0.04, x, 0.45, z, DADO));
    parts.push(box(w + 0.06, 0.12, dz + 0.06, x, high - 0.06, z, BAND));
    if (high > 4) parts.push(box(w + 0.16, 0.16, dz + 0.16, x, 3.15, z, BAND));
  };
  const T = 0.3;
  wall(yard.left - T, yard.right + T, yard.back - T, yard.back, yard.high);
  wall(yard.right, yard.right + T, yard.back, yard.front + T, yard.high);
  wall(yard.left - T, yard.left, yard.back, yard.front + T, yard.low);
  // Behind the child: a yard wall, with the door to the lane in it (the door is a model).
  wall(yard.left, yard.right, yard.front, yard.front + T, yard.front_high);
  // Over the low wall on the left: the flat roof of that room, a step out from the wall.
  parts.push(box(2.6, 0.14, yard.front - yard.back + 0.6, yard.left - 1.5, yard.low - 0.05, (yard.front + yard.back) / 2, '#cfc3ad'));

  // The washing place: a cement floor a hand high with a lip round three sides, and a drain at the front corner.
  const ww = wash.x1 - wash.x0, wd = wash.z1 - wash.z0, wx = (wash.x0 + wash.x1) / 2, wz = (wash.z0 + wash.z1) / 2;
  parts.push(box(ww, wash.top, wd, wx, wash.top / 2, wz, CEMENT));
  parts.push(box(ww, 0.05, 0.06, wx, wash.top + 0.025, wash.z0 + 0.03, '#a8a398'));
  parts.push(box(0.06, 0.05, wd, wash.x0 + 0.03, wash.top + 0.025, wz, '#a8a398'));
  parts.push(box(0.06, 0.05, wd * 0.55, wash.x1 - 0.03, wash.top + 0.025, wash.z0 + wd * 0.275, '#a8a398'));
  parts.push(tube(0.05, 0.05, 0.006, wash.x1 - 0.14, wash.top + 0.004, wash.z1 - 0.14, '#4a4a48', 14));
  // The brick post of the tap: brick red, with pale lines of mortar every course.
  parts.push(box(post.wide, post.high, post.wide, post.x, wash.top + post.high / 2, post.z, '#a8492f'));
  for (let y = wash.top + 0.075; y < wash.top + post.high; y += 0.075) parts.push(box(post.wide + 0.004, 0.008, post.wide + 0.004, post.x, y, post.z, '#cbb9a5'));
  parts.push(box(post.wide + 0.04, 0.04, post.wide + 0.04, post.x, wash.top + post.high + 0.02, post.z, CEMENT));

  // The kitchen platform: white tiles in front, a black stone top, and a ledge below for pots.
  const kw = kitchen.x1 - kitchen.x0, kd = kitchen.z1 - kitchen.z0, kx = (kitchen.x0 + kitchen.x1) / 2, kz = (kitchen.z0 + kitchen.z1) / 2;
  parts.push(box(kw - 0.06, kitchen.top - 0.04, kd, kx + 0.03, (kitchen.top - 0.04) / 2, kz, '#ece8df'));
  for (let z = kitchen.z0 + 0.2; z < kitchen.z1; z += 0.2) parts.push(box(0.006, kitchen.top - 0.05, 0.006, kitchen.x0 + 0.025, (kitchen.top - 0.04) / 2, z, '#c9c3b6'));
  for (let y = 0.2; y < kitchen.top - 0.04; y += 0.2) parts.push(box(0.006, 0.006, kd, kitchen.x0 + 0.025, y, kz, '#c9c3b6'));
  parts.push(box(kw + 0.04, 0.04, kd + 0.04, kx - 0.01, kitchen.top - 0.02, kz, '#2f2e2c'));
  // Tiles up the wall behind the platform.
  parts.push(box(0.02, 0.6, kd, kitchen.x1 - 0.01, kitchen.top + 0.3, kz, '#f1efe8'));
  // The stove: a steel box with two black burners.
  parts.push(box(0.36, stove.high, 0.62, stove.x, kitchen.top + stove.high / 2, stove.z - 0.08, '#b9bec2'));
  for (const dz of [0, -0.3]) parts.push(tube(0.07, 0.07, 0.02, stove.x, kitchen.top + stove.high + 0.01, stove.z + dz, '#1d1d1d', 18));
  parts.push(box(0.012, 0.045, 0.3, stove.x - 0.18, kitchen.top + 0.045, stove.z - 0.08, '#2a2a2a'));

  // The low wooden stool the tub stands on.
  parts.push(box(0.8, 0.05, 0.6, stool.x, stool.high - 0.025, stool.z, '#7a4b2a'));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(box(0.05, stool.high - 0.05, 0.05, stool.x + sx * 0.35, (stool.high - 0.05) / 2, stool.z + sz * 0.25, '#6b4024'));

  // The two dustbins (their lids are their own, since they open).
  for (const [z, color] of [[bins.green, '#2f9e44'], [bins.blue, '#1c6fd1']]) {
    parts.push(tube(bins.r, bins.r * 0.85, bins.high, bins.x, bins.high / 2, z, color, 22));
    parts.push({ geometry: new THREE.TorusGeometry(bins.r, 0.012, 8, 26), matrix: place(bins.x, bins.high, z, { rx: Math.PI / 2 }), color });
    // A pedal at the foot, towards whoever uses it.
    parts.push(box(0.1, 0.02, 0.07, bins.x - bins.r - 0.03, 0.04, z, '#222222'));
  }
  return made(parts, { shown: true });
}

/** What is steel in the place: the tap and its pipe, and the pot on the stove. */
function steelwork(plan) {
  const { tap, post, wash, pot } = plan;
  const [mx, my, mz] = tap.mouth;
  const parts = [
    // Out of the post along +x, then bent down to the mouth.
    rod([post.x + post.wide / 2 - 0.01, tap.neck[1], mz], [mx - 0.02, tap.neck[1], mz], 0.016, '#cfd4d8', 12),
    rod([mx - 0.02, tap.neck[1], mz], [mx, my + 0.01, mz], 0.015, '#cfd4d8', 12),
    tube(0.014, 0.017, 0.02, mx, my + 0.005, mz, '#c3c8cc', 12),
    tube(0.018, 0.02, 0.04, tap.neck[0], tap.neck[1] + 0.02, mz, '#c3c8cc', 12),
    // The pot on the stove: an open steel patila with a rolled rim.
    tube(pot.r, pot.r * 0.95, pot.high, pot.x, plan.kitchen.top + plan.stove.high + 0.02 + pot.high / 2, pot.z, '#d6dadd', 26, true),
    tube(pot.r * 0.95, pot.r * 0.95, 0.004, pot.x, plan.kitchen.top + plan.stove.high + 0.022, pot.z, '#c8cdd1', 26),
    { geometry: new THREE.TorusGeometry(pot.r, 0.006, 6, 28), matrix: place(pot.x, plan.kitchen.top + plan.stove.high + 0.02 + pot.high, pot.z, { rx: Math.PI / 2 }), color: '#d6dadd' },
  ];
  void wash;
  return made(parts, { material: steel(), shown: true });
}

/** The handle on top of the tap: a cross of four arms, that turns. */
function knob() {
  return made([
    box(0.07, 0.012, 0.014, 0, 0.012, 0, '#e5e8ea'),
    box(0.014, 0.012, 0.07, 0, 0.012, 0, '#e5e8ea'),
    tube(0.01, 0.012, 0.024, 0, 0, 0, '#cfd4d8', 10),
  ], { material: steel(), shown: true });
}

/** A lid for a dustbin, hinged at its back edge (+x), at 0 0 0. */
function lid(plan, color) {
  const r = plan.bins.r;
  return made([
    tube(r + 0.01, r + 0.015, 0.03, -r, 0.015, 0, color, 22),
    tube(0.02, 0.02, 0.016, -r, 0.036, 0, color, 10),
  ], { shown: true });
}

/** A green garden pipe, from the tap's mouth down over the washing place and out to the back corner. */
function hose(plan) {
  const { tap, wash } = plan;
  const [mx, my, mz] = tap.mouth;
  const end = plan.spots.bucket.hoseEnd;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(mx, my + 0.02, mz),
    new THREE.Vector3(mx + 0.01, my - 0.2, mz - 0.03),
    new THREE.Vector3(mx - 0.06, wash.top + 0.03, mz - 0.25),
    new THREE.Vector3(mx - 0.32, wash.top + 0.03, wash.z0 + 0.12),
    new THREE.Vector3(mx - 0.55, wash.top + 0.09, wash.z0 - 0.04),
    new THREE.Vector3(end[0] + 0.45, 0.03, end[1] + 0.1),
    new THREE.Vector3(end[0] + 0.12, 0.03, end[1] + 0.02),
    new THREE.Vector3(end[0], 0.035, end[1]),
  ]);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.016, 8, false), new THREE.MeshStandardMaterial({ color: '#3a9a3a', roughness: 0.55 }));
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  // Which way the water leaves the end.
  const tangent = curve.getTangent(1);
  return { mesh, end: new THREE.Vector3(end[0], 0.035, end[1]), way: new THREE.Vector3(tangent.x, 0, tangent.z).normalize() };
}

/** Little blue and yellow flames under the pot. */
function flames(plan) {
  const geometry = new THREE.ConeGeometry(0.012, 0.045, 6);
  const material = new THREE.MeshBasicMaterial({ color: '#4d8dff', transparent: true, opacity: 0.85, depthWrite: false });
  const mesh = new THREE.InstancedMesh(geometry, material, 12);
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

/** Steam: soft white puffs that rise, grow and fade. */
function steamPuffs() {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.32, depthWrite: false }), 14);
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

/** Soap suds: white bubbles on the water of the tub. */
function sudsMesh() {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, transparent: true, opacity: 0.9 }), 26);
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

/** A ring spreading on water where a drop fell in. */
function ripple() {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 32), new THREE.MeshBasicMaterial({ color: '#e6f6ff', transparent: true, opacity: 0.8, depthWrite: false }));
  mesh.rotation.x = Math.PI / 2;
  mesh.userData.castShadow = false;
  mesh.visible = false;
  return mesh;
}

AFRAME.registerComponent('savewaterlife', {
  schema: {
    /** What happens on each step, in step order (the methods of that name below). */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    const plan = (this.plan = waterPlan());
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.shown = null;
    this.turning = null;
    this.reached = 0;
    this.since = 0;
    this.undo = new THREE.Matrix4();

    const root = (this.root = new THREE.Group());
    root.add(courtyard(plan), steelwork(plan));

    this.knob = knob();
    this.knob.position.set(...plan.tap.knob);
    const green = lid(plan, '#2b8a3e'), blue = lid(plan, '#1864ab');
    green.position.set(plan.bins.x + plan.bins.r, plan.bins.high, plan.bins.green);
    blue.position.set(plan.bins.x + plan.bins.r, plan.bins.high, plan.bins.blue);
    this.lids = { green, blue };
    root.add(this.knob, green, blue);

    this.things = {
      glass: tumbler(), lota: lota(), mug: mug(), can: wateringCan(), spanner: spanner(), cloth: cloth(),
      peel: peel(), paper: paperBall(), cross: cross(), tick: tick(),
      bucket: bucketMesh(plan.bucket, '#d9432f'), bucket2: bucketMesh(plan.bucket, '#2f6fc4'),
    };
    this.levels = { glass: surface(), pot: surface(), bucket: surface(), bucket2: surface(), tub: surface() };
    this.hose = hose(plan);
    this.streams = { tap: new Stream(46, 0.017), pour: new Stream(54, 0.014), hose: new Stream(60, 0.02) };
    this.splash = new Splash(30, 0.013);
    this.drips = new Splash(26, 0.011);
    this.wet = { wash: puddle('#5a5a55'), floor: puddle('#4a1f16'), soilA: puddle('#2b1a10'), soilB: puddle('#2b1a10') };
    this.flames = flames(plan);
    this.steam = steamPuffs();
    this.suds = sudsMesh();
    this.ring = ripple();
    this.drop = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), water());
    this.drop.userData.castShadow = false;
    root.add(
      ...Object.values(this.things), ...Object.values(this.levels), this.hose.mesh,
      ...Object.values(this.streams).map((s) => s.mesh), this.splash.mesh, this.drips.mesh, ...Object.values(this.wet),
      this.flames, this.steam, this.suds, this.ring, this.drop
    );
    this.el.setObject3D('life', root);

    const { people } = plan;
    fetchModels(this.el.sceneEl, ['girl', 'woman']).then((models) => {
      if (this.left) return;
      this.people = {
        girl: person(models, { kind: 'girl', height: people.girl, tone: 0, own: {}, wear: { top: '#f2c84b', bottom: '#2f9a7a' } }, true),
        mother: person(models, { kind: 'woman', height: people.mother, tone: 3, own: {}, wear: { top: '#e2567c', bottom: '#6a3fa0' } }, true),
      };
      this.gaits = {};
      for (const [who, figure] of Object.entries(this.people)) {
        this.gaits[who] = gaitOf(figure, { bounce: who === 'mother' ? 0 : 0.4 });
        root.add(figure.mesh);
      }
      // Said again, so the shadows are set on those who have just arrived.
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    for (const figure of Object.values(this.people ?? {})) figure.free();
    this.root.traverse((object) => {
      if (!object.isMesh || object.isSkinnedMesh) return;
      object.geometry.dispose();
      if (object.material !== flatMaterial() && object.material !== steel() && object.material !== water()) object.material.dispose();
    });
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ helpers -- */

  /** Show this person, standing at a place (on the floor, or on the washing place) and facing a way. */
  at(who, x, z, facing) {
    const figure = this.people[who], { wash } = this.plan;
    figure.mesh.visible = true;
    const raised = x > wash.x0 && x < wash.x1 && z > wash.z0 && z < wash.z1;
    figure.mesh.position.set(x, raised ? wash.top : 0.01, z);
    figure.mesh.rotation.y = facing;
    return figure;
  },

  idle(who, t) {
    const figure = this.people[who];
    return stand(figure, figure.pose, t, who.length * 0.7);
  },

  /** Walking from one place to another from second `from`: answers how far along (0 to 1); there, they stand facing `end.facing`. */
  going(who, t, from, start, end) {
    const long = Math.hypot(end.x - start.x, end.z - start.z);
    const gone = Math.max(0, Math.min(long, (t - from) * PACE));
    const k = long ? gone / long : 1;
    const heading = Math.atan2(end.x - start.x, end.z - start.z);
    const figure = this.at(who, start.x + (end.x - start.x) * k, start.z + (end.z - start.z) * k, k >= 1 ? end.facing : heading);
    if (k > 0 && k < 1) walk(figure, figure.pose, gone, this.gaits[who], t, who.length);
    else stand(figure, figure.pose, t, who.length * 0.7);
    return k;
  },

  gaze(who, x, y, z, much = 1) {
    const figure = this.people[who], p = figure.pose;
    const at = figure.mesh.position, facing = figure.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + figure.size.h * 0.9 + p[AT.y]), much);
  },

  atChild(who, much = 1) { this.gaze(who, 0, 1.15, 0, much); },

  reach(who, s, x, y, z, much = 1) {
    const figure = this.people[who], p = figure.pose;
    const at = figure.mesh.position, facing = figure.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(figure, p, s, dx * Math.cos(facing) - dz * Math.sin(facing), y - at.y, dx * Math.sin(facing) + dz * Math.cos(facing), much);
  },

  lean(who, much) {
    const figure = this.people[who], p = figure.pose, { h, hipWide, ankle } = figure.size;
    p[AT.lean] += much;
    p[AT.z] -= much * h * 0.09;
    plant(figure, p, 1, hipWide * 1.08, ankle, 0);
    plant(figure, p, -1, -hipWide * 1.08, ankle, 0);
  },

  pose(who) {
    const figure = this.people[who];
    strike(figure);
    figure.mesh.updateWorldMatrix(true, true);
  },

  point(bone, x, y, z, out) { return out.set(x, y, z).applyMatrix4(bone.matrixWorld).applyMatrix4(this.undo); },
  way(bone, x, y, z, out) { return out.set(x, y, z).transformDirection(bone.matrixWorld).transformDirection(this.undo); },

  hand(who, s, out) {
    const figure = this.people[who], k = figure.size.foreArm;
    return this.point(figure.bones[s > 0 ? 'foreR' : 'foreL'], s * figure.hang[0] * k, figure.hang[1] * k, figure.hang[2] * k, out);
  },

  /** The mouth and the crown of a head, and the ways it faces. */
  face(who) {
    const figure = this.people[who], head = figure.bones.head, h = figure.size.h;
    this.way(head, 0, 0, 1, ahead);
    this.way(head, 1, 0, 0, side);
    this.way(head, 0, 1, 0, over);
    this.mouth = this.point(head, 0, MOUTH.up * h, MOUTH.out * h, this.mouth ?? new THREE.Vector3());
    this.crown = this.point(head, 0, CROWN * h, 0.01 * h, this.crown ?? new THREE.Vector3());
  },

  /** A place in front of a person: `ahead` metres before them, `across` to their +x side, `y` up. */
  infront(who, forward, across, y) {
    const { position, rotation } = this.people[who].mesh, f = rotation.y;
    return { x: position.x + Math.sin(f) * forward + Math.cos(f) * across, y, z: position.z + Math.cos(f) * forward - Math.sin(f) * across };
  },

  /** Show a thing at a place, upright, turned `yaw` about the up and then tipped `tip` about its own z. */
  put(name, x, y, z, yaw = 0, tip = 0) {
    const mesh = this.things[name];
    mesh.visible = true;
    mesh.position.set(x, y, z);
    q.setFromAxisAngle(UP, yaw);
    q2.setFromAxisAngle(Z, tip);
    mesh.quaternion.copy(q).multiply(q2);
    return mesh;
  },

  /** Water standing in a container: a round at height `y`, `r` across. */
  level(name, x, y, z, r) {
    const mesh = this.levels[name];
    mesh.visible = true;
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(r);
    return mesh;
  },

  /** A bucket standing at a place, filled `full` of the way. */
  bucketAt(name, x, z, full) {
    const { bucket, wash } = this.plan;
    const raised = x > wash.x0 && x < wash.x1 && z > wash.z0 && z < wash.z1;
    const y = raised ? wash.top : 0;
    this.put(name, x, y, z);
    if (full > 0.02) this.level(name, x, y + 0.012 + (bucket.high - 0.02) * full, z, bucket.foot + (bucket.top - bucket.foot) * full - 0.008);
    return y;
  },

  /** Where the water in a bucket is. */
  surfaceOf(name) { return this.levels[name].position.y; },

  wetAt(name, x, y, z, r, much = 0.55) {
    const mesh = this.wet[name];
    mesh.visible = r > 0.01;
    mesh.position.set(x, y + 0.004, z);
    mesh.scale.setScalar(Math.max(0.01, r));
    mesh.material.opacity = much;
  },

  /** The tap's handle, turned `open` of the way (0 shut, 1 full on). */
  turnTap(open) { this.knob.rotation.y = open * 1.7; },

  /** Water falling from the tap's mouth into whatever is under it, at height `toY`. */
  tapFlow(t, flow, toY) {
    const [mx, my, mz] = this.plan.tap.mouth;
    const end = this.streams.tap.set(a.set(mx, my, mz), b.set(0, -0.15, 0), toY, t, flow);
    if (flow > 0.05) this.splash.burst(end, t, 0.07 * flow, 0.06 * flow, flow);
    return end;
  },

  /** Hand a thing to a hand: where that hand is now. */
  inHand(who, s) { return this.hand(who, s, d); },

  /* ------------------------------------------------- what is kept where -- */

  /** Everything put where it lives, before a step moves what it needs. */
  rest() {
    const { tap, wash, kitchen, jugRest, pot, kitchen: k, stove, tub, stool } = this.plan;
    this.bucketAt('bucket', tap.mouth[0], tap.mouth[2], 0.45);
    this.put('lota', jugRest[0], kitchen.top, jugRest[1]);
    this.put('mug', wash.x0 + 0.2, wash.top, wash.z1 - 0.15, 0.6);
    this.put('can', -2.25, 0.33, -1.95, Math.PI * 0.85);
    this.put('glass', this.plan.post.x + 0.02, wash.top + this.plan.post.high + 0.04, this.plan.post.z);
    this.level('pot', pot.x, k.top + stove.high + 0.022 + pot.high * 0.3, pot.z, pot.r * 0.94);
    this.level('tub', tub.x, stool.high + tub.high * 0.62, tub.z, tub.r * 0.86);
    this.turnTap(0);
    this.lids.green.rotation.z = 0;
    this.lids.blue.rotation.z = 0;
  },

  /* ------------------------------------------------------- the pages -- */

  /** "Hello kids! Water is very precious…": the two of them in the middle of the courtyard, waving. */
  hello(t) {
    const { girl, mother } = this.plan.spots.hello;
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    wave(this.people.girl, this.people.girl.pose, t, during(t, 0.3, 99), 1); this.atChild('girl');
    this.at('mother', mother.x, mother.z, mother.facing); this.idle('mother', t + 1.3);
    wave(this.people.mother, this.people.mother.pose, t + 0.4, during(t, 0.9, 99), -1); this.atChild('mother');
    this.pose('girl'); this.pose('mother');
  },

  /** "We drink water when we are thirsty.": she fills a glass at the tap, shuts it, and drinks it all. */
  drink(t) {
    const { girl } = this.plan.spots.drink;
    const { tap } = this.plan;
    const [mx, my, mz] = tap.mouth;
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    this.lean('girl', 0.12 * during(t, 0.2, 3.6, 0.5));
    this.gaze('girl', mx, 0.6, mz, 1 - span(t, 3.6, 4.2));
    this.pose('girl');
    this.face('girl');

    const under = { x: mx, y: 0.52, z: mz };
    const tip = span(t, 4.1, 5.0) * 0.9 + span(t, 5.0, 6.6) * 0.55;
    const up = span(t, 3.4, 4.2) * (1 - span(t, 6.8, 7.5));
    // The glass: under the tap, then to her lips, tipping up as she drinks.
    c.set(this.mouth.x, this.mouth.y, this.mouth.z).addScaledVector(ahead, 0.035).addScaledVector(over, -0.05);
    const gx = mix(under.x, c.x, up), gy = mix(under.y, c.y, up), gz = mix(under.z, c.z, up);
    const into = span(t, 0.2, 1.0);
    const rest = this.infront('girl', 0.18, 0.14, 0.62);
    this.reach('girl', 1, mix(rest.x, gx, into), mix(rest.y, gy + 0.04, into), mix(rest.z, gz, into));
    // The other hand opens the tap, and shuts it.
    const onTap = during(t, 0.5, 3.4, 0.45);
    this.reach('girl', -1, tap.knob[0] + 0.02, tap.knob[1] + 0.03, tap.knob[2], onTap);
    p_head(this.people.girl.pose, -0.3 * up * span(t, 4.1, 5.2));
    this.pose('girl');

    const at = this.hand('girl', 1, a);
    const yaw = this.people.girl.mesh.rotation.y + Math.PI / 2;
    this.put('glass', at.x, at.y - 0.05, at.z, yaw, tip * up);
    const open = span(t, 1.0, 1.4) * (1 - span(t, 2.9, 3.3));
    this.turnTap(open);
    const full = clamp01((t - 1.3) / 1.7) * (1 - 0.92 * span(t, 4.6, 6.6));
    if (full > 0.03) this.level('glass', at.x, at.y - 0.05 + 0.008 + GLASS.high * 0.85 * full * (1 - 0.6 * tip), at.z, GLASS.r * 0.92);
    this.tapFlow(t, open, at.y - 0.05 + GLASS.high * 0.9 * Math.max(0.1, full));
    this.levels.glass.visible = full > 0.03 && tip < 0.6;
    if (t > 7.4) { this.atChild('girl'); this.pose('girl'); }
  },

  /** "We use water to cook our food.": her mother pours water from the lota into the pot on the stove, and it steams. */
  cook(t) {
    const { mother } = this.plan.spots.cook;
    const { pot, kitchen, stove, jugRest } = this.plan;
    this.at('mother', mother.x, mother.z, mother.facing); this.idle('mother', t);
    this.lean('mother', 0.08);
    this.gaze('mother', pot.x, kitchen.top + 0.2, pot.z, 1 - span(t, 6.0, 6.6));
    if (t > 6.2) this.atChild('mother');
    const potTop = kitchen.top + stove.high + 0.02 + pot.high;
    // From the platform, up beside the pot, tipped over it, and back.
    const lift = span(t, 0.4, 1.3) * (1 - span(t, 5.0, 5.9));
    const hold = { x: mix(jugRest[0] - 0.02, pot.x - 0.17, lift), y: mix(kitchen.top + LOTA.hold, potTop + 0.14, lift), z: mix(jugRest[1], pot.z + 0.12, lift) };
    this.reach('mother', -1, hold.x, hold.y, hold.z, during(t, 0.1, 6.3, 0.4));
    this.pose('mother');
    const tip = 1.55 * span(t, 1.3, 2.0) * (1 - span(t, 4.4, 5.0));
    const toward = Math.atan2(-(pot.z - hold.z), pot.x - hold.x);
    const grip = t > 0.4 && t < 6.0 ? this.hand('mother', -1, a) : a.set(jugRest[0], kitchen.top + LOTA.hold, jugRest[1]);
    // The lota is held round its belly; turning it about there brings the lip over the pot.
    q.setFromAxisAngle(UP, toward);
    q2.setFromAxisAngle(Z, -tip);
    q.multiply(q2);
    const lota = this.things.lota;
    lota.visible = true;
    lota.quaternion.copy(q);
    lota.position.copy(grip).sub(c.set(0, LOTA.hold, 0).applyQuaternion(q));
    const lip = c.set(LOTA.mouth, LOTA.lip, 0).applyQuaternion(q).add(lota.position);
    const pouring = clamp01((tip - 1.0) / 0.4);
    const full = 0.3 + 0.45 * clamp01((t - 1.8) / 2.8);
    const waterY = kitchen.top + stove.high + 0.022 + pot.high * full;
    this.level('pot', pot.x, waterY, pot.z, pot.r * 0.94);
    if (pouring > 0.02) {
      b.set(Math.cos(toward), 0, -Math.sin(toward)).multiplyScalar(0.45);
      const end = this.streams.pour.set(lip, b, waterY, t, pouring);
      this.splash.burst(end, t, 0.06, 0.05, pouring);
    }
    // The flame under the pot, and steam once the water is warming.
    this.flamesOn(t, pot.x, kitchen.top + stove.high + 0.015, pot.z);
    this.steamUp(t, pot.x, potTop, pot.z, span(t, 3.5, 6.0) * 0.8 + 0.2);
    this.pose('mother');
  },

  /** "We use water to take a bath.": on the washing place, mug after mug from the bucket over her head. */
  bathe(t) {
    const { girl, bucket: spot } = this.plan.spots.bathe;
    const { wash } = this.plan;
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    const by = this.bucketAt('bucket', spot[0], spot[1], 0.75 - 0.25 * clamp01(t / 8));
    const water = this.surfaceOf('bucket');
    // Two pours: down to the bucket, up over her head, tip, and back.
    const round = t < 3.9 ? t : t - 3.6;
    const dip = during(round, 0.2, 1.1, 0.35);
    const up = span(round, 1.0, 1.7) * (1 - span(round, 3.1, 3.7));
    this.lean('girl', 0.42 * dip);
    this.pose('girl');
    this.face('girl');
    const head = c.copy(this.crown).addScaledVector(over, 0.12).addScaledVector(side, 0.03).addScaledVector(ahead, 0.02);
    const low = { x: spot[0], y: water + 0.04, z: spot[1] };
    const hx = up > 0 ? mix(low.x, head.x, up) : low.x, hy = up > 0 ? mix(low.y, head.y, up) : mix(by + 0.5, low.y, dip);
    const hz = up > 0 ? mix(low.z, head.z, up) : low.z;
    this.reach('girl', 1, hx, hy, hz, Math.max(dip, up, during(t, 0.1, 7.4, 0.4)));
    // The other hand rubs her hair while the water comes down.
    const rub = during(round, 1.7, 3.2, 0.3);
    this.reach('girl', -1, this.crown.x - side.x * 0.06 + 0.02 * Math.sin(t * 9), this.crown.y - 0.02, this.crown.z - side.z * 0.06, rub);
    this.people.girl.pose[AT.head] += 0.25 * rub;
    this.pose('girl');
    this.face('girl');

    const grip = this.hand('girl', 1, a);
    const tip = 2.0 * span(round, 1.7, 2.1) * (1 - span(round, 3.0, 3.4));
    const yaw = this.people.girl.mesh.rotation.y + Math.PI / 2 + 0.5;
    const cup = this.put('mug', grip.x, grip.y - 0.05, grip.z, yaw, -tip);
    if (round > 1.0 && round < 3.6) {
      const lip = b.set(MUG.r, MUG.high, 0).applyQuaternion(cup.quaternion).add(cup.position);
      const pouring = clamp01((tip - 1.1) / 0.5);
      if (pouring > 0.02) {
        this.streams.pour.set(lip, d.set(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(0.05), this.crown.y + 0.01, t, pouring * 1.4);
        this.splash.burst(this.crown, t, 0.16, 0.08, pouring, 2.6);
        this.drips.rain(this.crown.x, this.crown.z, this.crown.y - 0.15, wash.top + 0.01, t, 0.17, pouring, 1.9);
      }
    }
    this.wetAt('wash', girl.x, wash.top, girl.z, 0.18 + 0.32 * clamp01((t - 1.8) / 4), 0.5);
    if (t > 7.6) { this.atChild('girl'); this.pose('girl'); }
  },

  /** "We use water to wash our clothes.": her mother scrubs a cloth in the tub, lifts it, wrings it out, and shakes it. */
  wash(t) {
    const { mother } = this.plan.spots.wash;
    const { tub, stool } = this.plan;
    this.at('mother', mother.x, mother.z, mother.facing); this.idle('mother', t);
    const waterY = stool.high + tub.high * 0.62;
    const scrub = during(t, 0.2, 3.8, 0.4);
    const lift = span(t, 3.6, 4.5);
    this.lean('mother', 0.5 * scrub + 0.1);
    this.gaze('mother', tub.x, waterY, tub.z, t < 8 ? 1 : 0);
    if (t > 8.2) this.atChild('mother');
    const rub = Math.sin(t * 8.5);
    const wring = during(t, 4.6, 7.2, 0.3);
    for (const s of [1, -1]) {
      const lowX = tub.x + s * (0.1 + 0.05 * rub * s), lowY = waterY + 0.02, lowZ = tub.z + 0.05 * s * rub;
      const highX = tub.x + s * (0.11 - 0.04 * wring), highY = 1.02 + 0.05 * Math.sin(t * 11) * during(t, 7.3, 8.6), highZ = tub.z + 0.12;
      this.reach('mother', s, mix(lowX, highX, lift), mix(lowY, highY, lift), mix(lowZ, highZ, lift), during(t, 0.05, 99, 0.3));
    }
    this.pose('mother');
    const r = this.hand('mother', 1, a), l = this.hand('mother', -1, b);
    const middle = c.addVectors(r, l).multiplyScalar(0.5);
    const piece = this.things.cloth;
    piece.visible = true;
    piece.position.copy(middle);
    if (lift < 0.5) {
      // In the tub: lying in the water, pushed to and fro.
      piece.position.y = waterY + 0.01;
      piece.rotation.set(-Math.PI / 2 + 0.15 * rub, 0.3 * rub, 0);
      piece.scale.set(1, 1, 1);
    } else {
      // Held up by its top: twisted as she wrings, then shaken out.
      piece.rotation.set(0.1, 0.25 * Math.sin(t * 2) * wring + 0.2, 0.0);
      piece.scale.set(1 - 0.65 * wring, 1 + 0.15 * wring, 1);
    }
    this.level('tub', tub.x, waterY, tub.z, tub.r * 0.86);
    // Suds on the water while she scrubs; drips and a trickle while she wrings.
    this.sudsOn(t, tub.x, waterY, tub.z, 0.4 + 0.6 * scrub);
    if (scrub > 0.1) this.splash.burst(d.set(tub.x, waterY, tub.z + 0.05), t, 0.18, 0.07, scrub * 0.6, 2.8);
    if (lift > 0.5) {
      const bottom = middle.y - 0.34 * (1 + 0.15 * wring);
      this.drips.rain(middle.x, middle.z, bottom, waterY, t, 0.06 + 0.1 * (1 - wring), 0.3 + 0.7 * wring, 2.2);
      if (wring > 0.2) this.streams.pour.set(a.set(middle.x, bottom, middle.z), b.set(0, -0.1, 0), waterY, t, wring * 0.9);
      this.rippleAt(t, middle.x, waterY, middle.z, 0.9);
    }
  },

  /** "We give water to the plants.": she waters a pot of flowers from her can; the soil goes dark and the plant nods. */
  plants(t) {
    const { girl } = this.plan.spots.plants;
    const pot = this.plan.plants[0];
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    const up = span(t, 0.3, 1.3) * (1 - span(t, 6.2, 7.0));
    this.lean('girl', 0.1 * up);
    this.gaze('girl', pot.x, pot.high, pot.z, t < 7.2 ? 1 : 0);
    if (t > 7.2) this.atChild('girl');
    const side0 = this.infront('girl', 0.08, 0.2, 0.55);
    const out = { x: pot.x + 0.36, y: pot.high + 0.42, z: pot.z + 0.02 };
    this.reach('girl', 1, mix(side0.x, out.x, up), mix(side0.y, out.y, up), mix(side0.z, out.z, up));
    this.pose('girl');
    const grip = this.hand('girl', 1, a);
    const toward = Math.atan2(-(pot.z - grip.z), pot.x - grip.x);
    const tip = 0.75 * span(t, 1.2, 1.9) * (1 - span(t, 5.6, 6.2));
    const can = this.put('can', grip.x, grip.y, grip.z, toward, -tip);
    const rose = b.set(...CAN.rose).applyQuaternion(can.quaternion).add(can.position);
    const pouring = clamp01((tip - 0.35) / 0.3);
    if (pouring > 0.02) {
      this.streams.pour.set(rose, c.set(Math.cos(toward), 0.1, -Math.sin(toward)).multiplyScalar(0.55), pot.high - 0.02, t, pouring, 0.05);
      this.splash.burst(d.set(pot.x + 0.02, pot.high - 0.02, pot.z), t, 0.08, 0.05, pouring * 0.7, 2.4);
    }
    this.wetAt('soilA', pot.x, pot.high - 0.035, pot.z, 0.13, 0.75 * clamp01((t - 2) / 2.5));
    this.nod('waterPlantA', t, clamp01((t - 2) / 1.5) * (1 - span(t, 6.5, 8)));
  },

  /** "The tap is running and the bucket is full. Close the tap!": it spills over; she hurries to it and shuts it. */
  close(t) {
    const { girl } = this.plan.spots.close;
    const { tap, wash, bucket } = this.plan;
    const k = this.going('girl', t, 0.4, girl.from, girl);
    const there = k >= 1;
    if (there) {
      const turn = during(t, 2.5, 4.0, 0.4);
      this.reach('girl', -1, tap.knob[0] + 0.02, tap.knob[1] + 0.03, tap.knob[2], turn);
      this.gaze('girl', tap.mouth[0], 0.6, tap.mouth[2], 1 - span(t, 4.6, 5.2));
      if (t > 5.0) this.atChild('girl');
    } else this.gaze('girl', tap.mouth[0], 0.6, tap.mouth[2], 0.8);
    this.pose('girl');
    const open = 1 - span(t, 3.0, 3.6);
    this.turnTap(open);
    this.bucketAt('bucket', tap.mouth[0], tap.mouth[2], 0.985);
    const top = wash.top + bucket.high;
    this.tapFlow(t, open, top - 0.01);
    // Over the rim and down its sides, while the tap runs.
    const spill = clamp01(open * 1.3);
    this.drips.rain(tap.mouth[0], tap.mouth[2], top, wash.top + 0.01, t, bucket.top + 0.012, spill, 1.7);
    this.wetAt('wash', tap.mouth[0] + 0.05, wash.top, tap.mouth[2] + 0.08, 0.3 + 0.28 * clamp01(t / 3.2), 0.55);
  },

  /** "Drip, drip, drip!…": one drop at a time into the bucket, until her mother tightens the tap with a spanner. */
  drip(t) {
    const { mother } = this.plan.spots.drip;
    const { tap, post } = this.plan;
    const k = this.going('mother', t, 0.3, mother.from, mother);
    this.bucketAt('bucket', tap.mouth[0], tap.mouth[2], 0.45);
    const waterY = this.surfaceOf('bucket');
    const fixing = during(t, 2.4, 5.0, 0.4);
    if (k >= 1) {
      this.gaze('mother', tap.mouth[0], tap.mouth[1], tap.mouth[2], t < 6.2 ? 1 : 0);
      if (t > 6.3) this.atChild('mother');
      // One hand steadies the tap on its post; the other works the spanner back and forth.
      this.reach('mother', -1, post.x + 0.04, tap.neck[1] + 0.12, post.z - 0.02, fixing);
    } else this.gaze('mother', tap.mouth[0], tap.mouth[1], tap.mouth[2], 0.7);
    const swing = 0.55 * Math.sin((t - 2.6) * 4.2) * during(t, 2.7, 4.6, 0.3);
    const dir = a.set(0, Math.cos(swing + 0.4), Math.sin(swing + 0.4));
    const [nx, ny, nz] = tap.neck;
    const grip = b.set(nx, ny, nz).addScaledVector(dir, 0.2);
    if (k >= 1) this.reach('mother', 1, grip.x, grip.y, grip.z, fixing);
    this.pose('mother');
    if (fixing > 0.05) {
      const tool = this.things.spanner;
      tool.visible = true;
      const hold = this.hand('mother', 1, c);
      const at = d.set(nx, ny, nz).lerp(b.copy(hold).addScaledVector(dir, -0.2), 1 - fixing);
      tool.position.copy(at);
      tool.quaternion.setFromUnitVectors(UP, dir);
    }
    // The drop: it swells at the mouth, lets go, falls, and rings the water. No new one once she has done.
    const PERIOD = 1.15, beat = t % PERIOD, n = Math.floor(t / PERIOD);
    const [mx, my, mz] = tap.mouth;
    const startedAt = n * PERIOD;
    if (startedAt < 4.6) {
      const drop = this.drop;
      if (beat < 0.6) {
        drop.visible = true;
        drop.position.set(mx, my - 0.012 - 0.008 * (beat / 0.6), mz);
        drop.scale.set(0.5 + 0.5 * beat / 0.6, 0.5 + 0.8 * beat / 0.6, 0.5 + 0.5 * beat / 0.6);
      } else {
        const fall = beat - 0.6, y = my - 0.02 - 0.5 * G * fall * fall;
        if (y > waterY) {
          drop.visible = true;
          drop.position.set(mx, y, mz);
          drop.scale.set(0.8, 1.5, 0.8);
        }
      }
    }
    // Rings from the last drop that landed.
    const fallTime = Math.sqrt((2 * Math.max(0.01, my - 0.02 - waterY)) / G);
    const since = beat - 0.6 - fallTime;
    const landed = since >= 0 ? since : since + PERIOD;
    const which = since >= 0 ? n : n - 1;
    if (which >= 0 && which * PERIOD < 4.6) this.rippleAt(landed, mx, waterY + 0.003, mz, 1);
  },

  /** "A pipe wastes water. Use a bucket and a mug.": a pipe gushes into the corner; it is shut off; she waters a plant from a bucket with a mug. */
  bucket(t) {
    const { mother, girl, bucket: spot } = this.plan.spots.bucket;
    const { tap } = this.plan;
    const pot = this.plan.plants[1];
    this.bucketAt('bucket', tap.mouth[0] + 0.25, tap.mouth[2] + 0.42, 0.3);
    // The pipe, and its water running away across the floor.
    this.hose.mesh.visible = true;
    const flow = 1 - span(t, 2.8, 3.3);
    if (flow > 0.02) {
      const end = this.streams.hose.set(this.hose.end, a.copy(this.hose.way).multiplyScalar(1.3).setY(0.35), 0.012, t, flow);
      this.splash.burst(end, t, 0.16, 0.08, flow, 2.6);
    }
    this.wetAt('floor', this.hose.end.x - 0.3, 0, this.hose.end.z - 0.2, 0.35 + 0.5 * clamp01(t / 3), 0.6);
    // A red cross over it while it runs, gone when it stops.
    const crossed = smooth((t - 0.6) / 0.3) * (1 - smooth((t - 3.5) / 0.3));
    if (crossed > 0.01) {
      const x = this.put('cross', this.hose.end.x - 0.2, 0.95, this.hose.end.z, 0.55);
      x.scale.setScalar(crossed);
    }
    // Her mother shuts the tap.
    this.at('mother', mother.x, mother.z, mother.facing); this.idle('mother', t);
    this.reach('mother', -1, tap.knob[0] + 0.02, tap.knob[1] + 0.03, tap.knob[2], during(t, 2.1, 3.8, 0.4));
    this.gaze('mother', tap.mouth[0], 0.6, tap.mouth[2], t < 4 ? 1 : 0.2);
    if (t > 4) this.gaze('mother', girl.x, 0.6, girl.z);
    this.turnTap(1 - span(t, 2.6, 3.1));
    this.pose('mother');

    // The girl: the blue bucket beside her, a mug from it over the plant.
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    this.bucketAt('bucket2', spot[0], spot[1], 0.8);
    const water = this.surfaceOf('bucket2');
    const dip = during(t, 3.6, 4.6, 0.35);
    const up = span(t, 4.5, 5.2) * (1 - span(t, 7.2, 7.8));
    this.lean('girl', 0.4 * dip + 0.1 * up);
    this.gaze('girl', t < 4.6 ? spot[0] : pot.x, 0.3, t < 4.6 ? spot[1] : pot.z, t < 7.8 ? 1 : 0);
    if (t > 7.8) this.atChild('girl');
    this.pose('girl');
    const rest = this.infront('girl', 0.15, 0.17, 0.5);
    const low = { x: spot[0], y: water + 0.03, z: spot[1] };
    const over0 = { x: pot.x + 0.22, y: pot.high + 0.3, z: pot.z - 0.06 };
    const hx = up > 0 ? mix(low.x, over0.x, up) : mix(rest.x, low.x, dip);
    const hy = up > 0 ? mix(low.y, over0.y, up) : mix(rest.y, low.y, dip);
    const hz = up > 0 ? mix(low.z, over0.z, up) : mix(rest.z, low.z, dip);
    this.reach('girl', 1, hx, hy, hz);
    this.pose('girl');
    const grip = this.hand('girl', 1, a);
    const toward = Math.atan2(-(pot.z - grip.z), pot.x - grip.x);
    const tip = 1.9 * span(t, 5.2, 5.8) * (1 - span(t, 6.9, 7.4));
    const cup = this.put('mug', grip.x, grip.y - 0.05, grip.z, toward, -tip);
    const pouring = clamp01((tip - 1.0) / 0.5);
    if (pouring > 0.02) {
      const lip = b.set(MUG.r, MUG.high, 0).applyQuaternion(cup.quaternion).add(cup.position);
      this.streams.pour.set(lip, c.set(Math.cos(toward), 0, -Math.sin(toward)).multiplyScalar(0.25), pot.high - 0.02, t, pouring);
    }
    this.wetAt('soilB', pot.x, pot.high - 0.035, pot.z, 0.13, 0.75 * clamp01((t - 5.6) / 1.5));
    this.nod('waterPlantB', t, clamp01((t - 5.6) / 1) * (1 - span(t, 8, 9)));
    // A green tick over the bucket once she is using it.
    const right = smooth((t - 5.4) / 0.3);
    if (right > 0.01) this.put('tick', spot[0], 1.15, spot[1] + 0.05, 0.55).scale.setScalar(right);
  },

  /** "Keep our home clean. Peels go in the green dustbin, paper in the blue dustbin.": she drops each in its bin. */
  bins(t) {
    const { girl, then } = this.plan.spots.bins;
    const { bins } = this.plan;
    const moved = t > 3.0;
    if (!moved) { this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t); }
    else {
      const k = this.going('girl', t, 3.0, girl, { ...then, facing: girl.facing });
      void k;
    }
    // The green lid opens for the peel, the blue one for the paper.
    const greenOpen = during(t, 1.0, 2.9, 0.35), blueOpen = during(t, 4.3, 6.2, 0.35);
    this.lids.green.rotation.z = 1.25 * greenOpen;
    this.lids.blue.rotation.z = 1.25 * blueOpen;
    const there = this.people.girl.mesh.position;
    const overGreen = { x: bins.x - 0.06, y: bins.high + 0.22, z: bins.green };
    const overBlue = { x: bins.x - 0.06, y: bins.high + 0.22, z: bins.blue };
    // Peel in the hand nearer the child, paper in the other.
    this.reach('girl', -1, overGreen.x, overGreen.y, overGreen.z, during(t, 0.6, 2.4, 0.5));
    this.reach('girl', 1, overBlue.x, overBlue.y, overBlue.z, during(t, 4.1, 5.8, 0.5));
    this.gaze('girl', bins.x, bins.high, t < 3.2 ? bins.green : bins.blue, t < 6.4 ? 1 : 0);
    if (t > 6.4) this.atChild('girl');
    this.pose('girl');
    // Carried, let go, and falling in.
    const drop = (name, s, from, until) => {
      if (t < from) {
        const h = this.hand('girl', s, a);
        this.put(name, h.x, h.y - (name === 'peel' ? 0.0 : 0.04), h.z);
      } else if (t < until) {
        const fall = t - from;
        this.put(name, bins.x, bins.high + 0.18 - 0.5 * G * fall * fall, name === 'peel' ? bins.green : bins.blue);
        if (this.things[name].position.y < bins.high - 0.12) this.things[name].visible = false;
      }
    };
    drop('peel', -1, 1.9, 2.6);
    drop('paper', 1, 5.2, 5.9);
    void there;
  },

  /** "Save water and keep our home clean…": the two of them wave. */
  save(t) {
    const { girl, mother } = this.plan.spots.save;
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    wave(this.people.girl, this.people.girl.pose, t, during(t, 0.3, 99), 1); this.atChild('girl');
    this.at('mother', mother.x, mother.z, mother.facing); this.idle('mother', t + 2);
    wave(this.people.mother, this.people.mother.pose, t + 0.6, during(t, 0.6, 99), -1); this.atChild('mother');
    this.pose('girl'); this.pose('mother');
  },

  /* --------------------------------------------------- small effects -- */

  flamesOn(t, x, y, z) {
    const mesh = this.flames;
    mesh.visible = true;
    for (let i = 0; i < mesh.count; i += 1) {
      const r = (i / mesh.count) * TAU;
      one.position.set(x + Math.cos(r) * 0.055, y + 0.018, z + Math.sin(r) * 0.055);
      const flick = 0.8 + 0.35 * Math.sin(t * 23 + i * 1.7);
      one.scale.set(1, flick, 1);
      one.quaternion.identity();
      one.updateMatrix();
      mesh.setMatrixAt(i, one.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  },

  steamUp(t, x, y, z, much) {
    const mesh = this.steam;
    mesh.visible = much > 0.02;
    for (let i = 0; i < mesh.count; i += 1) {
      const life = (t * 0.45 + i * 0.381) % 1, r = i * 2.399;
      const on = i / mesh.count < much;
      one.position.set(x + Math.cos(r) * 0.05 + 0.04 * Math.sin(t + i), y + 0.55 * life, z + Math.sin(r) * 0.05);
      one.scale.setScalar(on ? (0.6 + 1.8 * life) * smooth((1 - life) / 0.3) : 0);
      one.quaternion.identity();
      one.updateMatrix();
      mesh.setMatrixAt(i, one.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  },

  sudsOn(t, x, y, z, much) {
    const mesh = this.suds, r0 = this.plan.tub.r * 0.75;
    mesh.visible = true;
    for (let i = 0; i < mesh.count; i += 1) {
      const r = Math.sqrt((i + 0.5) / mesh.count) * r0, a0 = i * 2.399 + 0.3 * Math.sin(t + i);
      one.position.set(x + Math.cos(a0) * r, y + 0.005, z + Math.sin(a0) * r);
      one.scale.set(much * (0.7 + 0.5 * ((i * 7) % 4) / 3), much * 0.55, much * (0.7 + 0.5 * ((i * 3) % 4) / 3));
      one.quaternion.identity();
      one.updateMatrix();
      mesh.setMatrixAt(i, one.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  },

  /** A ring on water, `since` seconds after a drop fell in. */
  rippleAt(since, x, y, z, much) {
    const life = since % 0.9 / 0.9;
    const mesh = this.ring;
    mesh.visible = much > 0.02;
    mesh.position.set(x, y + 0.003, z);
    mesh.scale.set(0.015 + 0.1 * life, 0.015 + 0.1 * life, 0.1);
    mesh.material.opacity = 0.85 * (1 - life) * much;
  },

  /** A watered plant nods as the water lands on it. */
  nod(id, t, much) {
    const plantEl = document.getElementById(id);
    if (!plantEl) return;
    plantEl.object3D.rotation.z = 0.05 * Math.sin(t * 5.5) * much;
    plantEl.object3D.rotation.x = 0.03 * Math.sin(t * 4.1) * much;
  },

  /* ------------------------------------------------------------ frames -- */

  /** A new page: blink the view dark for a moment, and keep showing the old one until it is dark. */
  turned(act) {
    const fade = document.querySelector('[view-fade]')?.components?.['view-fade'];
    if (!this.shown || act === this.shown) {
      // Paused in the middle of a turn and sent back: do not leave the view dark.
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
    for (const figure of Object.values(this.people)) figure.mesh.visible = false;
    for (const mesh of Object.values(this.things)) { mesh.visible = false; mesh.scale.setScalar(1); }
    for (const mesh of Object.values(this.levels)) mesh.visible = false;
    for (const s of Object.values(this.streams)) s.mesh.visible = false;
    for (const mesh of [this.splash.mesh, this.drips.mesh, this.flames, this.steam, this.suds, this.ring, this.drop, this.hose.mesh, ...Object.values(this.wet)]) mesh.visible = false;
    for (const id of ['waterPlantA', 'waterPlantB']) this.nod(id, 0, 0);
    this.rest();

    this[act](into);
  },
});

/** Tip a head back (less than nought) or forward. */
function p_head(p, much) { p[AT.head] += much; }
