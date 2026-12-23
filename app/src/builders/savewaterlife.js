/**
 * The life of the save-water lesson, and the few things it happens among: a
 * girl holds her hands under a running tap; she fills a glass and drinks; her
 * mother pours water from a lota into the glass pot on the stove; the girl,
 * up to her chest in a tub of foam, pours a mug of water over her head; her
 * mother scrubs a shirt in the wash tub and holds it up, dripping; the girl
 * waters a flower that hangs its head, and it stands up; the tap is left
 * running and the bucket spills over, and she runs to close it; the tap
 * drips, drop by fat drop, and her mother tightens it with a spanner; a pipe
 * left running pours water out over the floor while a flower wilts, her
 * mother shuts it, and the girl waters the flower from a bucket with a mug
 * instead; peel goes into the green dustbin and paper into the blue one; and
 * the two of them wave.
 *
 * The lesson is taught on a plain page of one colour (app/src/builders/
 * studio.js). On it is a low round stand, like a small stage, and each step
 * shows ONE scene on the stand, close to the child: the washing place with
 * its tap, the kitchen counter and its stove, the bath, the wash tub and its
 * line of washing, pots with flowers, the dustbins. All of them are built
 * here, a scene each, and only the scene a step needs is shown (`NEEDS` in
 * savewater-plan.js). Everything here is measured from the top of the stand.
 *
 * A round blue drop of water with a face goes through the lesson with the
 * child: it hops into the glass, the pot, the bath and the flower pot, jumps
 * up and down while water is being wasted, and is hugged at the end.
 *
 * As in mannerslife.js, nothing here remembers anything: each frame the
 * whole place is asked "it is second 3 of the step called `close`, where is
 * everything?", and the answer is a sum. So a paused lesson holds still, a
 * step gone back to starts again, and thirty headsets agree. Between two
 * steps the view blinks dark (see `turned`), and the scene is changed in the
 * dark.
 *
 * Water is drops, many of them: a stream is a chain of short drops sliding
 * down the line a real stream takes (`Stream`), so a tap falls straight, a
 * lota pours in an arc and a pipe gushes out across the floor, all from one
 * sum. Where water lands it throws pale drops up (`Splash`), and a blue pool
 * spreads under it (`puddle`). All of it is drawn thicker than life: on a
 * page this plain, water of its true size is a thread.
 *
 * Where everything stands is `waterPlan` in savewater-plan.js; `acts` is
 * what happens on each step, written into the place by tools/build/savewater.js.
 */

import { ACTS, MODELS, NEEDS, STAND, waterPlan } from './savewater-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { clap, gaitOf, lookAt, sit, stand, walk, wave } from './people-moves.js';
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
const CROWN = 0.2;

const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
const ahead = new THREE.Vector3(), side = new THREE.Vector3(), over = new THREE.Vector3();
const q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
const one = new THREE.Object3D();

const box = (w, h, dz, x, y, z, color, turned = {}) => ({ geometry: new THREE.BoxGeometry(w, h, dz), matrix: place(x, y, z, turned), color });
const tube = (top, foot, h, x, y, z, color, sides = 20, open = false, turned = {}) => ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides, 1, open), matrix: place(x, y, z, turned), color });
const ball = (r, x, y, z, color, sx = 1, sy = 1, sz = 1) => ({ geometry: new THREE.SphereGeometry(r, 14, 10), matrix: place(x, y, z, { sx, sy, sz }), color });

/** The same number for the same count every time, from 0 to 1. */
const whim = (i, k = 1) => { const n = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return n - Math.floor(n); };

const WHITE = '#ffffff';
const BRASS = '#e2b34c';
let steelMaterial = null;
const steel = () => (steelMaterial ??= new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.62, roughness: 0.34, side: THREE.DoubleSide }));
let waterMaterial = null;
const water = () => (waterMaterial ??= new THREE.MeshStandardMaterial({
  // A deep bright blue, lit from inside and not shiny: under this sun a paler blue, or one that mirrored the sky, came out nearly white on the pale page.
  color: '#0a5fd8', emissive: '#0a4fd6', emissiveIntensity: 0.55, transparent: true, opacity: 0.97, roughness: 0.6, metalness: 0, depthWrite: false,
}));
let stillMaterial = null;
/** Water standing in a glass or in the glass pot: the same blue, but solid, so that the far wall of the glass is hidden behind it and does not pale it. */
const still = () => (stillMaterial ??= new THREE.MeshStandardMaterial({ color: '#0a5fd8', emissive: '#0a4fd6', emissiveIntensity: 0.55, roughness: 0.6, metalness: 0 }));
let sprayMaterial = null;
/** What water throws up where it lands: pale, nearly white, so a splash is a sparkle on the blue. */
const spray = () => (sprayMaterial ??= new THREE.MeshStandardMaterial({ color: '#9fd4ff', emissive: '#3f9df0', emissiveIntensity: 0.55, roughness: 0.4, metalness: 0 }));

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
    this.mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(radius, radius * 0.93, 1, 9, 1), water(), count);
    this.mesh.frustumCulled = false;
    this.mesh.userData.castShadow = false;
    this.mesh.userData.receiveShadow = false;
    this.mesh.renderOrder = 3;
    this.mesh.visible = false;
    // A pale line down the near side of it: the light on running water.
    this.glint = new THREE.InstancedMesh(new THREE.CylinderGeometry(radius * 0.15, radius * 0.13, 1, 5, 1), spray(), count);
    this.glint.frustumCulled = false;
    this.glint.userData.castShadow = false;
    this.glint.userData.receiveShadow = false;
    this.glint.renderOrder = 4;
    this.mesh.add(this.glint);
    this.radius = radius;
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
      // It swells and thins a little as it runs, so it is seen to move.
      const thick = flow * (spread ? 0.8 : 1 + 0.07 * Math.sin(i * 0.9 - t * 12));
      one.scale.set(thick, step * (spread ? 1.2 : 3.2), thick);
      one.updateMatrix();
      mesh.setMatrixAt(i, one.matrix);
      if (spread) one.scale.setScalar(0);
      else one.position.set(one.position.x - this.radius * 0.4 * thick, one.position.y, one.position.z + this.radius * 0.86 * thick);
      one.updateMatrix();
      this.glint.setMatrixAt(i, one.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    this.glint.instanceMatrix.needsUpdate = true;
    // Where it lands.
    return this.end.set(from.x + vel.x * T, toY, from.z + vel.z * T);
  }
}

/** Drops thrown up where water lands, and falling back. */
class Splash {
  constructor(count, radius, pale = true) {
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(radius, 8, 6), pale ? spray() : water(), count);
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

  /** One splash, `life` of the way through (0 to 1): a ring of drops thrown up and out, and falling back. */
  once(at, life, wide = 0.2, high = 0.16) {
    const mesh = this.mesh, n = mesh.count;
    mesh.visible = life > 0 && life < 1;
    if (!mesh.visible) return;
    for (let i = 0; i < n; i += 1) {
      const round = i * 2.399, far = 0.45 + 0.55 * ((i * 7) % 5) / 4;
      one.position.set(at.x + Math.cos(round) * wide * far * life, at.y + high * far * 4 * life * (1 - life), at.z + Math.sin(round) * wide * far * life);
      one.scale.setScalar(1.15 - 0.7 * life);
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

/** Spilt water lying on a floor: a round patch that grows. */
function puddle(color) {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(1, 36),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.3, transparent: true, opacity: 0.9, roughness: 0.45, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}
/* ------------------------------------------------- things to hold -- */

/** A thing turned like a pot, from its outline (`radius, height` from the bottom up). */
const lathe = (outline, x, y, z, color, turn = {}, sides = 28) => ({ geometry: new THREE.LatheGeometry(outline.map(([r, h]) => new THREE.Vector2(r, h)), sides), matrix: place(x, y, z, turn), color });
/** A long round thing lying any way: a leaf, a petal, a flap of peel. */
const pod = (sx, sy, sz, x, y, z, color, turn = {}) => ({ geometry: new THREE.SphereGeometry(1, 12, 8), matrix: place(x, y, z, { ...turn, sx, sy, sz }), color });

/** A drinking glass, its foot at 0 0 0: clear, so the water in it is seen from the side. Half as big again as a real one. */
const GLASS = { r: 0.094, foot: 0.086, high: 0.27, grip: 0.11 };
let clearMaterial = null;
const clear = () => (clearMaterial ??= new THREE.MeshStandardMaterial({ color: '#d7efff', transparent: true, opacity: 0.3, roughness: 0.15, metalness: 0, side: THREE.DoubleSide, depthWrite: false }));
let paneMaterial = null;
/** The glass of the cooking pot: much fainter than the drinking glass, which is seen by its rim and foot; under this sun a stronger one paled the water behind it. */
const pane = () => (paneMaterial ??= new THREE.MeshStandardMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.13, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, depthWrite: false }));
function tumbler() {
  const glass = made([
    tube(GLASS.r, GLASS.foot, GLASS.high, 0, GLASS.high / 2, 0, WHITE, 24, true),
    tube(GLASS.foot, GLASS.foot, 0.012, 0, 0.006, 0, WHITE, 24),
    { geometry: new THREE.TorusGeometry(GLASS.r, 0.006, 6, 26), matrix: place(0, GLASS.high, 0, { rx: Math.PI / 2 }), color: WHITE },
  ], { material: clear(), casts: false });
  glass.renderOrder = 4;
  // The water in it: a blue column as tall as the glass is full, right out to the wall of the glass, so the glass does not pale it.
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(GLASS.r * 1.015, GLASS.foot * 1.015, 1, 24).translate(0, 0.5, 0), still());
  fill.position.y = 0.014;
  fill.renderOrder = 2;
  fill.visible = false;
  fill.userData.castShadow = false;
  fill.userData.receiveShadow = false;
  glass.add(fill);
  glass.userData.fill = fill;
  return glass;
}

/** A brass lota, its foot at 0 0 0: a round belly, a narrow neck and a lip. */
const LOTA = { lip: 0.3, mouth: 0.07, hold: 0.13 };
function lota() {
  return made([
    pod(0.128, 0.116, 0.128, 0, 0.13, 0, BRASS),
    tube(0.068, 0.076, 0.09, 0, 0.255, 0, BRASS, 22, true),
    { geometry: new THREE.TorusGeometry(0.072, 0.012, 8, 24), matrix: place(0, LOTA.lip, 0, { rx: Math.PI / 2 }), color: '#f0c765' },
    tube(0.076, 0.084, 0.018, 0, 0.009, 0, '#c9973a'),
  ], { material: steel() });
}

/** A plastic mug, its foot at 0 0 0, the handle on -x so the lip it pours from is +x. */
const MUG = { r: 0.09, high: 0.17, color: '#e8432a' };
function mug() {
  return made([
    tube(MUG.r, MUG.r * 0.88, MUG.high, 0, MUG.high / 2, 0, MUG.color, 22, true),
    tube(MUG.r * 0.88, MUG.r * 0.88, 0.008, 0, 0.004, 0, '#c2331f', 22),
    { geometry: new THREE.TorusGeometry(MUG.r, 0.008, 6, 24), matrix: place(0, MUG.high, 0, { rx: Math.PI / 2 }), color: '#f2664d' },
    { geometry: new THREE.TorusGeometry(0.046, 0.012, 8, 14, Math.PI), matrix: place(-MUG.r, MUG.high * 0.52, 0, { rz: Math.PI / 2 }), color: MUG.color },
  ]);
}

/** A plastic bucket, its foot at 0 0 0, with a wire handle lying down. */
function bucketMesh(plan, color) {
  const { high, top, foot } = plan;
  return made([
    tube(top, foot, high, 0, high / 2, 0, color, 28, true),
    tube(foot, foot, 0.012, 0, 0.006, 0, color, 28),
    { geometry: new THREE.TorusGeometry(top, 0.016, 8, 30), matrix: place(0, high, 0, { rx: Math.PI / 2 }), color: '#f2664d' },
    { geometry: new THREE.TorusGeometry(top * 0.98, 0.007, 6, 22, Math.PI), matrix: place(0, high, 0, { rx: -Math.PI / 2 + 0.3 }), color: '#8f979c' },
  ]);
}

/** A watering can, held at 0 0 0 by the top of its handle; the spout runs out along +x and ends in a rose. */
const CAN = { rose: [0.43, -0.03, 0] };
function wateringCan() {
  const BODY = '#0f9d63', TRIM = '#0a7a4b';
  return made([
    tube(0.12, 0.126, 0.24, 0, -0.225, 0, BODY, 24),
    tube(0.086, 0.1, 0.03, 0, -0.092, 0, TRIM, 24),
    { geometry: new THREE.TorusGeometry(0.105, 0.017, 8, 18, Math.PI), matrix: place(-0.015, -0.1, 0, {}), color: TRIM },
    rod([0.1, -0.29, 0], [0.4, -0.045, 0], 0.021, BODY, 10),
    tube(0.058, 0.03, 0.05, CAN.rose[0], CAN.rose[1], 0, '#ffd23a', 16, false, { rz: Math.PI / 2 + 0.7 }),
  ]);
}

/** A spanner, its jaw at 0 0 0 and its handle up +y. */
function spanner() {
  return made([
    box(0.042, 0.34, 0.012, 0, 0.19, 0, '#c2c8cd'),
    { geometry: new THREE.TorusGeometry(0.038, 0.015, 6, 14, Math.PI * 1.4), matrix: place(0, 0, 0, { rz: -Math.PI * 0.2 }), color: '#cfd4d8' },
  ], { material: steel() });
}

/** The parts of a child's shirt, hung by its shoulders at `x y z`: a body, two short sleeves, and a trim of another colour. `k` is how big. */
const SHIRT = { wide: 0.4, long: 0.48 };
function shirtParts(color, trim, x = 0, y = 0, z = 0, k = 1) {
  const w = SHIRT.wide * k, l = SHIRT.long * k;
  return [
    box(w, l, 0.024, x, y - l / 2 - 0.02 * k, z, color),
    box(0.2 * k, 0.15 * k, 0.022, x - 0.27 * k, y - 0.11 * k, z, color, { rz: 0.6 }),
    box(0.2 * k, 0.15 * k, 0.022, x + 0.27 * k, y - 0.11 * k, z, color, { rz: -0.6 }),
    box(0.034 * k, 0.158 * k, 0.028, x - 0.352 * k, y - 0.166 * k, z, trim, { rz: 0.6 }),
    box(0.034 * k, 0.158 * k, 0.028, x + 0.352 * k, y - 0.166 * k, z, trim, { rz: -0.6 }),
    box(w + 0.004, 0.04 * k, 0.028, x, y - l, z, trim),
    tube(0.07 * k, 0.07 * k, 0.028, x, y - 0.025 * k, z, trim, 16, false, { rx: Math.PI / 2 }),
    tube(0.016 * k, 0.016 * k, 0.032, x, y - 0.19 * k, z, trim, 10, false, { rx: Math.PI / 2 }),
    tube(0.016 * k, 0.016 * k, 0.032, x, y - 0.3 * k, z, trim, 10, false, { rx: Math.PI / 2 }),
  ];
}
/** How big the shirt she washes is, of that. */
const WASHED = 0.86;

/** A banana skin, held by its stalk: four yellow flaps hanging out and down. Three times the size of a real one, so it is seen. */
function peel() {
  const parts = [tube(0.018, 0.026, 0.08, 0, 0.02, 0, '#7a5a1e', 8)];
  for (let i = 0; i < 4; i += 1) {
    const r = (i / 4) * TAU + 0.5;
    // Turned to face out from the stalk, then tipped so that its top is at the stalk and its end hangs out.
    const matrix = new THREE.Matrix4().makeRotationY(Math.PI / 2 - r).multiply(new THREE.Matrix4().makeRotationX(-0.42)).scale(new THREE.Vector3(0.055, 0.17, 0.016)).setPosition(Math.cos(r) * 0.075, -0.15, Math.sin(r) * 0.075);
    parts.push({ geometry: new THREE.SphereGeometry(1, 12, 8), matrix, color: i % 2 ? '#f4a900' : '#ffc61a' });
  }
  return made(parts);
}

/** A crumpled ball of paper, as big as her two fists. */
function paperBall() {
  return made([{ geometry: new THREE.IcosahedronGeometry(0.105, 1), matrix: place(0, 0, 0), color: '#f4f8ff', lumpy: 0.42, flat: true }]);
}

/**
 * A flower in its pot, the foot of the pot at 0 0 0 and the flower's face to
 * +z. The stem is three pieces, each bent on the one below, so the flower can
 * hang its head and stand up again: `set(droop)` is 1 for wilted and 0 for
 * standing; `way` is the side it hangs to.
 */
function flower(color, way = 1) {
  const group = new THREE.Group();
  const still = (parts) => made(parts, { shown: true });
  group.add(still([
    lathe([[0.0005, 0], [0.125, 0], [0.18, 0.25], [0.196, 0.25], [0.196, 0.31], [0.165, 0.31], [0.16, 0.27], [0.0005, 0.27]], 0, 0, 0, '#cf5f2c'),
    tube(0.2, 0.196, 0.035, 0, 0.292, 0, '#e0703a', 28, true),
    tube(0.16, 0.16, 0.012, 0, 0.275, 0, '#6b4226', 24),
  ]));
  const LEAF = '#1f9d3f', STEM = '#1b8a36';
  const joint = (parent, y) => { const g = new THREE.Group(); g.position.y = y; parent.add(g); return g; };
  const low = joint(group, 0.27), mid = joint(low, 0.17), top = joint(mid, 0.17), head = joint(top, 0.17);
  for (const piece of [low, mid, top]) piece.add(still([tube(0.017, 0.02, 0.19, 0, 0.085, 0, STEM, 10)]));
  const leaves = [-1, 1].map((s) => {
    const leaf = joint(low, 0.1);
    leaf.add(still([pod(0.12, 0.045, 0.014, s * 0.12, 0.04, 0, LEAF, { rz: s * 0.45 })]));
    return leaf;
  });
  const petals = [];
  for (let i = 0; i < 9; i += 1) {
    const r = (i / 9) * TAU;
    petals.push(pod(0.052, 0.088, 0.022, Math.cos(r) * 0.105, Math.sin(r) * 0.105, 0, color, { rz: r - Math.PI / 2 }));
  }
  petals.push(pod(0.07, 0.07, 0.04, 0, 0, 0.012, '#ffc400'), pod(0.03, 0.03, 0.03, 0, 0, -0.03, LEAF));
  head.add(still(petals));
  const set = (droop, sway = 0) => {
    low.rotation.z = -way * 0.3 * droop + sway * 0.5;
    mid.rotation.z = -way * 0.95 * droop + sway;
    top.rotation.z = -way * 1.05 * droop + sway;
    head.rotation.z = -way * 0.5 * droop;
    leaves[0].rotation.z = -1.0 * droop;
    leaves[1].rotation.z = 1.0 * droop;
  };
  set(0);
  return { group, set };
}

/**
 * The drop of water that goes through the lesson with the child: round, blue
 * and smiling, its foot at 0 0 0 and its face to +z. `mouth` is turned over
 * for a worried face.
 */
function buddy() {
  const R = 0.115;
  const group = new THREE.Group();
  const outline = [[0.0005, 0]];
  for (let i = 1; i <= 12; i += 1) { const r = -Math.PI / 2 + (i / 12) * (Math.PI / 2 + 0.72); outline.push([R * Math.cos(r), R + R * Math.sin(r)]); }
  outline.push([R * 0.36, R * 2.18], [0.0005, R * 2.62]);
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(outline.map(([r, h]) => new THREE.Vector2(r, h)), 30),
    new THREE.MeshStandardMaterial({ color: '#1279ee', emissive: '#0a4fd6', emissiveIntensity: 0.4, roughness: 0.25, metalness: 0 })
  );
  body.userData.castShadow = true;
  body.userData.receiveShadow = false;
  const paint = (color) => new THREE.MeshBasicMaterial({ color });
  const dot = (r, x, y, z, color, sx = 1, sy = 1, sz = 1) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), paint(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    return mesh;
  };
  const eyes = [-1, 1].map((s) => {
    const eye = new THREE.Group();
    eye.position.set(s * 0.046, R * 1.2, R * 0.85);
    eye.add(dot(0.036, 0, 0, 0, '#ffffff', 1, 1.12, 0.5), dot(0.021, s * -0.004, -0.003, 0.012, '#14213d', 1, 1.1, 0.5), dot(0.007, 0.007, 0.01, 0.022, '#ffffff'));
    return eye;
  });
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 16, Math.PI), paint('#14213d'));
  mouth.position.set(0, R * 0.74, R * 0.93);
  mouth.rotation.z = Math.PI;
  mouth.userData.castShadow = false;
  group.add(
    body, ...eyes, mouth,
    dot(0.02, -0.078, R * 0.82, R * 0.62, '#ff9fb5', 1, 0.7, 0.4), dot(0.02, 0.078, R * 0.82, R * 0.62, '#ff9fb5', 1, 0.7, 0.4),
    dot(0.022, -0.05, R * 1.72, R * 0.5, '#e8f7ff', 0.8, 1.3, 0.5)
  );
  group.visible = false;
  return { group, eyes, mouth, R };
}

/* ----------------------------------------------------- the place -- */

const CORAL = '#ee6f41', CREAM = '#ffeec9', TEAL = '#12a594';

/** The stand everything is on: a low round table of cream, with a coral side. Its top is 0 high; shadows fall on it. */
function standOf() {
  const { high, x, z, rx, rz } = STAND;
  const mesh = made([
    { ...tube(1, 1, high - 0.04, x, -high / 2 - 0.02, z, CORAL, 72, false, { sx: rx, sz: rz }), shade: [0.86, 1.02] },
    tube(1, 1, 0.04, x, -0.02, z, '#fff7e3', 72, false, { sx: rx + 0.035, sz: rz + 0.035 }),
  ], { shown: true });
  mesh.userData.receiveShadow = true;
  return mesh;
}

/** The washing place: a floor of pale green-blue tiles a hand high with a kerb along the back, and the pillar the tap stands out of. */
function washingPlace(plan) {
  const { wash, post } = plan;
  const parts = [];
  const ww = wash.x1 - wash.x0, wd = wash.z1 - wash.z0, wx = (wash.x0 + wash.x1) / 2, wz = (wash.z0 + wash.z1) / 2;
  parts.push(box(ww, wash.top, wd, wx, wash.top / 2, wz, '#bfe9ea'));
  for (let x = wash.x0 + 0.26; x < wash.x1 - 0.05; x += 0.26) parts.push(box(0.012, 0.004, wd - 0.02, x, wash.top + 0.001, wz, WHITE));
  for (let z = wash.z0 + 0.26; z < wash.z1 - 0.05; z += 0.26) parts.push(box(ww - 0.02, 0.004, 0.012, wx, wash.top + 0.001, z, WHITE));
  parts.push(box(ww, 0.07, 0.07, wx, wash.top + 0.035, wash.z0 + 0.035, TEAL));
  // The pillar: cream, with a coral foot and a coral cap, and a row of three bright tiles on its face.
  const py = wash.top, deep = post.wide * 0.9;
  parts.push(box(post.wide, post.high, deep, post.x, py + post.high / 2, post.z, CREAM));
  parts.push(box(post.wide + 0.07, 0.09, deep + 0.07, post.x, py + 0.045, post.z, CORAL));
  parts.push(box(post.wide + 0.08, 0.07, deep + 0.08, post.x, py + post.high + 0.035, post.z, CORAL));
  for (let i = -1; i <= 1; i += 1) parts.push(box(0.064, 0.064, 0.012, post.x + i * 0.076, py + post.high * 0.5, post.z + deep / 2 + 0.004, i ? TEAL : '#ffd23a'));
  return made(parts, { shown: true });
}

/** The tap and its pipe, of brass: out of the pillar along +x and bent down to the mouth. */
function tapOf(plan) {
  const { tap, post } = plan;
  const [mx, my, mz] = tap.mouth;
  const [nx, ny] = tap.neck;
  const out = post.x + post.wide / 2;
  return made([
    tube(0.052, 0.052, 0.022, out + 0.008, ny, mz, '#c9973a', 18, false, { rz: Math.PI / 2 }),
    rod([out, ny, mz], [mx - 0.035, ny, mz], 0.034, BRASS, 14),
    pod(0.04, 0.04, 0.04, mx - 0.03, ny, mz, BRASS),
    rod([mx - 0.03, ny, mz], [mx, my + 0.012, mz], 0.032, BRASS, 14),
    tube(0.03, 0.04, 0.036, mx, my + 0.014, mz, '#c9973a', 14),
    tube(0.03, 0.038, 0.08, nx, ny + 0.05, mz, BRASS, 14),
  ], { material: steel(), shown: true });
}

/** The handle on top of the tap: a red wheel, that turns. */
function knob() {
  const RED = '#e9462e';
  return made([
    { geometry: new THREE.TorusGeometry(0.064, 0.015, 8, 22), matrix: place(0, 0.022, 0, { rx: Math.PI / 2 }), color: RED },
    box(0.124, 0.016, 0.024, 0, 0.022, 0, RED),
    box(0.024, 0.016, 0.124, 0, 0.022, 0, RED),
    tube(0.018, 0.022, 0.03, 0, 0.006, 0, '#b3352a', 10),
  ], { shown: true });
}

/**
 * The kitchen counter, its long side to the child: white tiles with a coral
 * foot and a dark stone top, a steel stove of two burners on it, and what is
 * to be cooked waiting at its other end: a bowl of rice, tomatoes, a carrot,
 * a brinjal and a bunch of green leaves.
 */
function counter(plan) {
  const { kitchen, stove } = plan;
  const parts = [];
  const kw = kitchen.x1 - kitchen.x0, kd = kitchen.z1 - kitchen.z0, kx = (kitchen.x0 + kitchen.x1) / 2, kz = (kitchen.z0 + kitchen.z1) / 2;
  const body = kitchen.top - 0.05, front = kitchen.z1 - 0.038, top = kitchen.top;
  parts.push(box(kw - 0.08, body, kd - 0.08, kx, body / 2, kz, '#fffaf0'));
  for (let x = kitchen.x0 + 0.26; x < kitchen.x1 - 0.1; x += 0.25) parts.push(box(0.008, body - 0.08, 0.006, x, body / 2 + 0.03, front, '#f0c3ab'));
  for (let y = 0.26; y < body - 0.05; y += 0.2) parts.push(box(kw - 0.09, 0.008, 0.006, kx, y, front, '#f0c3ab'));
  parts.push(box(kw - 0.06, 0.07, kd - 0.06, kx, 0.035, kz, CORAL));
  parts.push(box(kw, 0.05, kd, kx, top - 0.025, kz, '#4b4541'));
  // The stove: a steel box, two black burners, and two red knobs on its front.
  const sx = stove.x - 0.17;
  parts.push(box(0.72, stove.high, 0.38, sx, top + stove.high / 2, stove.z, '#cdd2d6'));
  for (const dx of [0, -0.34]) {
    parts.push(tube(0.125, 0.125, 0.02, stove.x + dx, top + stove.high + 0.01, stove.z, '#26211f', 20));
    parts.push(tube(0.024, 0.024, 0.02, stove.x + dx, top + stove.high / 2, stove.z + 0.196, '#e2351d', 12, false, { rx: Math.PI / 2 }));
  }
  // What is to be cooked: two tomatoes, a carrot, a bunch of green leaves, and a white heap of rice in its bowl.
  const fx = kitchen.x0, fz = kz;
  parts.push(pod(0.085, 0.078, 0.085, fx + 0.11, top + 0.078, fz + 0.1, '#e3241b'), pod(0.076, 0.07, 0.076, fx + 0.2, top + 0.07, fz - 0.07, '#ee3a24'));
  parts.push(tube(0.014, 0.02, 0.024, fx + 0.11, top + 0.16, fz + 0.1, '#1f9d3f', 6), tube(0.014, 0.02, 0.024, fx + 0.2, top + 0.144, fz - 0.07, '#1f9d3f', 6));
  parts.push({ geometry: new THREE.ConeGeometry(0.05, 0.32, 12), matrix: place(fx + 0.36, top + 0.05, fz + 0.2, { rz: Math.PI / 2 }), color: '#ff7a0f' });
  parts.push(pod(0.05, 0.03, 0.03, fx + 0.55, top + 0.055, fz + 0.2, '#1f9d3f', { rz: 0.3 }));
  parts.push({ geometry: new THREE.IcosahedronGeometry(0.11, 1), matrix: place(fx + 0.4, top + 0.2, fz - 0.14, { sy: 0.85 }), color: '#22a046', lumpy: 0.35 });
  parts.push({ ...pod(0.135, 0.1, 0.135, fx + 0.4, top + 0.115, fz + 0.03, '#fffdf4'), shade: [0.9, 1.04] });
  const bowl = made([lathe([[0.0005, 0], [0.075, 0], [0.155, 0.095], [0.16, 0.112], [0.15, 0.112], [0.07, 0.012], [0.0005, 0.012]], fx + 0.4, top, fz + 0.03, '#d9dde0')], { material: steel(), shown: true });
  return [made(parts, { shown: true }), bowl];
}

/** How high the foot of the pot stands: on the grate of the burner, with the flame under it. */
const potFoot = (plan) => plan.kitchen.top + plan.stove.high + 0.06;

/**
 * The pot on the stove: of clear glass, so that the water in it is seen
 * from the side (its top is above a small child's eyes), with a steel foot,
 * rim and ears; it stands on the black grate of the burner.
 */
function potOf(plan) {
  const { pot } = plan;
  const foot = potFoot(plan), stoveTop = plan.kitchen.top + plan.stove.high, leg = foot - stoveTop - 0.012;
  const metal = made([
    tube(pot.r * 0.97, pot.r * 0.97, 0.018, pot.x, foot + 0.009, pot.z, '#cfd4d8', 30),
    { geometry: new THREE.TorusGeometry(pot.r, 0.013, 8, 32), matrix: place(pot.x, foot + pot.high, pot.z, { rx: Math.PI / 2 }), color: '#eef1f3' },
    box(0.06, 0.018, 0.1, pot.x - pot.r - 0.025, foot + pot.high * 0.8, pot.z, '#cfd4d8'),
    box(0.06, 0.018, 0.1, pot.x + pot.r + 0.025, foot + pot.high * 0.8, pot.z, '#cfd4d8'),
  ], { material: steel(), shown: true });
  const grate = [{ geometry: new THREE.TorusGeometry(pot.r * 0.8, 0.012, 6, 28), matrix: place(pot.x, foot - 0.012, pot.z, { rx: Math.PI / 2 }), color: '#26211f' }];
  for (let i = 0; i < 4; i += 1) {
    const r = (i / 4) * TAU + 0.785;
    grate.push(box(0.03, leg, 0.03, pot.x + Math.cos(r) * pot.r * 0.8, stoveTop + leg / 2, pot.z + Math.sin(r) * pot.r * 0.8, '#26211f'));
  }
  const glass = made([tube(pot.r, pot.r * 0.97, pot.high, pot.x, foot + pot.high / 2, pot.z, WHITE, 30, true)], { material: pane(), casts: false, shown: true });
  glass.renderOrder = 4;
  return [metal, made(grate, { shown: true }), glass];
}

/** What cooks in the pot: coins of carrot, peas, and grains of rice. Each is placed anew every frame (`potAt`). */
function stewOf() {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0 }), 18);
  const colors = ['#ff7a0f', '#2fae45', '#fffdf4'], ink = new THREE.Color();
  for (let i = 0; i < mesh.count; i += 1) mesh.setColorAt(i, ink.set(colors[i % 3]));
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

/** A heap of foam, to sit on a head: its foot at 0 0 0. */
function capOf() {
  const mesh = made([
    { ...pod(0.085, 0.05, 0.085, 0, 0.02, 0, WHITE), shade: [0.9, 1.04] }, { ...pod(0.055, 0.045, 0.055, 0.04, 0.055, 0.01, WHITE), shade: [0.9, 1.04] },
    { ...pod(0.05, 0.04, 0.05, -0.04, 0.05, -0.01, WHITE), shade: [0.9, 1.04] }, { ...pod(0.036, 0.034, 0.036, 0.005, 0.09, 0, WHITE), shade: [0.9, 1.04] },
  ], { casts: false });
  return mesh;
}

/**
 * The bath: a long tub, teal outside and white inside, on a dark foot,
 * heaped with white foam (none where the girl's head and shoulders come up
 * through it); and beside it a low stool with her towel.
 */
function bathOf(plan) {
  const { x, z, long, wide, rim, water, girl } = plan.bath;
  const parts = [];
  const turn = { sx: long, sz: wide };
  parts.push(lathe([[0.0005, 0.07], [0.35, 0.07], [0.385, 0.11], [0.405, 0.5], [0.425, 0.535]], x, 0, z, TEAL, turn, 40));
  parts.push(lathe([[0.425, 0.535], [0.44, 0.548], [0.44, rim], [0.41, rim], [0.385, 0.5], [0.37, 0.15], [0.34, 0.11], [0.0005, 0.11]], x, 0, z, WHITE, turn, 40));
  parts.push(tube(0.33, 0.35, 0.075, x, 0.0375, z, '#0c8577', 40, false, turn));
  parts.push(tube(0.39, 0.39, 0.006, x, water, z, '#2f8fef', 40, false, turn));
  // The foam: heaped over the rim, highest round her, thinner towards the ends.
  for (let i = 0; i < 78; i += 1) {
    const round = whim(i) * TAU, far = Math.sqrt(whim(i, 2));
    const fx = x + Math.cos(round) * far * 0.4 * long, fz = z + Math.sin(round) * far * 0.38 * wide;
    const near = Math.max(0, 1 - Math.hypot((fx - girl.x) / 0.5, (fz - girl.z) / 0.45));
    if (Math.hypot(fx - girl.x, (fz - girl.z + 0.02) * 1.2) < 0.2) continue;
    const r = 0.07 + 0.05 * whim(i, 3) + 0.03 * near;
    parts.push({ ...pod(r, r * 0.82, r, fx, rim - 0.03 + 0.09 * near + 0.05 * whim(i, 4), fz, WHITE), shade: [0.9, 1.04] });
  }
  // A little of it over the rim, and down the side.
  const front = z + 0.44 * wide;
  for (const [dx, dy, dz, r] of [[-0.42, 0.0, -0.06, 0.08], [-0.32, -0.06, 0.0, 0.055], [0.3, 0.0, -0.02, 0.065], [-0.38, -0.15, 0.0, 0.04], [0.02, 0.01, 0.0, 0.06]]) parts.push({ ...pod(r, r * 0.8, r, x + dx, rim + dy, front + dz, WHITE), shade: [0.9, 1.04] });
  // The stool, and her towel folded on it.
  const tx = x + 0.44 * long + 0.46, tz = z - 0.05;
  parts.push(tube(0.2, 0.2, 0.045, tx, 0.36, tz, '#c98a4b', 24));
  for (let i = 0; i < 3; i += 1) { const r = (i / 3) * TAU + 0.5; parts.push(rod([tx + Math.cos(r) * 0.17, 0, tz + Math.sin(r) * 0.17], [tx + Math.cos(r) * 0.1, 0.34, tz + Math.sin(r) * 0.1], 0.022, '#a86d36', 8)); }
  parts.push(box(0.3, 0.09, 0.26, tx, 0.428, tz, '#f0503c'), box(0.304, 0.018, 0.264, tx, 0.415, tz, WHITE), box(0.304, 0.018, 0.264, tx, 0.45, tz, WHITE));
  return made(parts, { shown: true });
}

/** Her duck: yellow, with an orange beak. Its foot at 0 0 0, its beak to +z. */
function duckOf() {
  const ink = '#1b1b1b';
  const mesh = made([
    pod(0.087, 0.07, 0.112, 0, 0.063, 0, '#ffd23a'), pod(0.06, 0.06, 0.06, 0, 0.16, 0.07, '#ffd23a'),
    { geometry: new THREE.ConeGeometry(0.028, 0.063, 8), matrix: place(0, 0.15, 0.14, { rx: Math.PI / 2, sx: 1.25, sz: 0.6 }), color: '#f08a24' },
    { geometry: new THREE.ConeGeometry(0.04, 0.07, 8), matrix: place(0, 0.098, -0.105, { rx: -0.9 }), color: '#ffd23a' },
    pod(0.011, 0.011, 0.011, 0.034, 0.182, 0.112, ink), pod(0.011, 0.011, 0.011, -0.034, 0.182, 0.112, ink),
  ], { shown: true });
  return mesh;
}

/** The wash tub: wide and low, teal, with two ears. */
function tubOf(plan) {
  const { tub } = plan;
  return made([
    tube(tub.r, tub.r * 0.8, tub.high, tub.x, tub.high / 2, tub.z, TEAL, 30, true),
    tube(tub.r * 0.8, tub.r * 0.8, 0.012, tub.x, 0.006, tub.z, '#249a8c', 30),
    { geometry: new THREE.TorusGeometry(tub.r, 0.018, 8, 34), matrix: place(tub.x, tub.high, tub.z, { rx: Math.PI / 2 }), color: '#49c9ba' },
  ], { shown: true });
}

/** The low wooden seat she sits on to wash. */
function seatOf(plan) {
  const { x, z, seat } = plan.spots.wash.mother;
  return made([box(0.56, 0.05, 0.42, x, seat - 0.025, z - 0.03, '#c98a4b'), box(0.05, seat - 0.05, 0.36, x - 0.22, (seat - 0.05) / 2, z - 0.03, '#a86d36'), box(0.05, seat - 0.05, 0.36, x + 0.22, (seat - 0.05) / 2, z - 0.03, '#a86d36')], { shown: true });
}

/** The line of washing behind: two poles, a rope that hangs a little, and three clean things pegged to it. */
function lineOf(plan) {
  const { line } = plan;
  const parts = [];
  const sag = (x) => line.high - 0.07 * (1 - ((x - line.x) / line.half) ** 2);
  for (const s of [-1, 1]) {
    parts.push(tube(0.03, 0.035, line.high + 0.06, line.x + s * line.half, (line.high + 0.06) / 2, line.z, '#c98a4b', 10));
    parts.push(pod(0.045, 0.045, 0.045, line.x + s * line.half, line.high + 0.08, line.z, CORAL));
  }
  for (let i = 0; i < 12; i += 1) {
    const x0 = line.x - line.half + (i / 12) * 2 * line.half, x1 = x0 + line.half / 6;
    parts.push(rod([x0, sag(x0), line.z], [x1, sag(x1), line.z], 0.008, '#8a6a4a', 5));
  }
  const peg = (x) => parts.push(box(0.022, 0.06, 0.03, x, sag(x) - 0.005, line.z, '#c98a4b'));
  // A yellow frock, a towel with stripes, and a pair of blue shorts.
  const [ax, bx, cx] = line.hung;
  parts.push(...shirtParts('#ffc928', WHITE, ax, sag(ax) - 0.01, line.z));
  peg(ax - 0.16); peg(ax + 0.16);
  parts.push(box(0.36, 0.5, 0.02, bx, sag(bx) - 0.26, line.z, WHITE));
  for (const dy of [0.1, 0.18, 0.4]) parts.push(box(0.364, 0.035, 0.024, bx, sag(bx) - dy, line.z, '#ff7b6b'));
  peg(bx - 0.13); peg(bx + 0.13);
  parts.push(box(0.36, 0.14, 0.022, cx, sag(cx) - 0.08, line.z, '#3d7be0'), box(0.165, 0.2, 0.022, cx - 0.098, sag(cx) - 0.24, line.z, '#3d7be0'), box(0.165, 0.2, 0.022, cx + 0.098, sag(cx) - 0.24, line.z, '#3d7be0'));
  parts.push(box(0.364, 0.03, 0.026, cx, sag(cx) - 0.025, line.z, WHITE));
  peg(cx - 0.13); peg(cx + 0.13);
  return made(parts, { shown: true });
}

/** The two dustbins (their lids are their own, since they open): the green one has a leaf on it, the blue one a sheet of paper. */
function dustbins(plan) {
  const { bins } = plan;
  const parts = [];
  for (const [x, color, dark] of [[bins.green, '#17933a', '#0f7a2c'], [bins.blue, '#1560d4', '#0f4bab']]) {
    parts.push(tube(bins.r, bins.r * 0.85, bins.high, x, bins.high / 2, bins.z, color, 26));
    parts.push({ geometry: new THREE.TorusGeometry(bins.r, 0.016, 8, 28), matrix: place(x, bins.high, bins.z, { rx: Math.PI / 2 }), color: dark });
    parts.push(tube(bins.r * 0.87, bins.r * 0.87, 0.03, x, 0.015, bins.z, dark, 26));
  }
  const face = bins.z + bins.r * 0.93 + 0.004, mid = bins.high * 0.52;
  parts.push(pod(0.07, 0.1, 0.01, bins.green, mid, face, WHITE, { rz: -0.5 }), box(0.012, 0.2, 0.012, bins.green, mid, face + 0.006, '#17933a', { rz: -0.5 }));
  parts.push(box(0.14, 0.18, 0.012, bins.blue, mid, face, WHITE));
  for (const dy of [-0.045, 0, 0.045]) parts.push(box(0.09, 0.012, 0.014, bins.blue, mid + dy, face + 0.003, '#1560d4'));
  return made(parts, { shown: true });
}

/** A lid for a dustbin, hinged at its +x edge, at 0 0 0: lying shut, it lies along -x. */
function lid(plan, color) {
  const r = plan.bins.r;
  return made([
    tube(r + 0.012, r + 0.02, 0.035, -r, 0.0175, 0, color, 26),
    pod(0.045, 0.03, 0.045, -r, 0.05, 0, color),
  ], { shown: true });
}

/** A green garden pipe, from the tap's mouth down over the washing place, off the front of it and round to where it ends. */
function hose(plan) {
  const { tap, wash } = plan;
  const [mx, my, mz] = tap.mouth;
  const end = plan.spots.bucket.hoseEnd;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(mx, my + 0.02, mz),
    new THREE.Vector3(mx + 0.01, my - 0.34, mz + 0.02),
    new THREE.Vector3(mx + 0.07, wash.top + 0.06, mz + 0.13),
    new THREE.Vector3(mx + 0.12, wash.top + 0.045, wash.z1 - 0.08),
    new THREE.Vector3(mx + 0.07, 0.05, wash.z1 + 0.09),
    new THREE.Vector3(end[0] + 0.2, 0.045, end[1] + 0.012),
    new THREE.Vector3(end[0], 0.07, end[1]),
  ]);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, 0.03, 10, false), new THREE.MeshStandardMaterial({ color: '#35a653', roughness: 0.5 }));
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  // Which way the water leaves the end.
  const tangent = curve.getTangent(1);
  return { mesh, end: new THREE.Vector3(end[0], 0.07, end[1]), way: new THREE.Vector3(tangent.x, 0, tangent.z).normalize() };
}

/** Flames under the pot: a ring of orange tongues. */
function flames() {
  const mesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.026, 0.1, 7), new THREE.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: 0.92, depthWrite: false }), 14);
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

/** Soft white balls, many of one kind: steam that rises, grows and fades; suds on the wash; bubbles going up from foam. */
function puffs(count, radius, opacity, lit = false) {
  const material = lit
    ? new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, transparent: opacity < 1, opacity })
    : new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity, depthWrite: false });
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(radius, 12, 9), material, count);
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

/** A ring spreading on water where a drop fell in. */
function ripple() {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 6, 32), new THREE.MeshBasicMaterial({ color: '#f2fbff', transparent: true, opacity: 0.85, depthWrite: false }));
  mesh.rotation.x = Math.PI / 2;
  mesh.userData.castShadow = false;
  mesh.visible = false;
  return mesh;
}

/** Tip a head back (less than nought) or forward. */
function p_head(p, much) { p[AT.head] += much; }

/** A hop from one place to another between two moments, `high` over the straight way at its top: where the hopper is (into `out`), and how far along. */
function hop(out, t, t0, t1, from, to, high) {
  const k = clamp01((t - t0) / (t1 - t0));
  out.set(mix(from[0], to[0], k), mix(from[1], to[1], k) + high * 4 * k * (1 - k), mix(from[2], to[2], k));
  return k;
}

/** From 0 to 1 between two moments, going a little past and coming back: a thing springing up. */
const spring = (t, from, to) => { const k = span(t, from, to); return k * (1 + 0.22 * Math.sin(k * Math.PI)); };

/** The colour of the girl's skin, for what she wears in the bath. */
const SKIN = '#c8946c';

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

    // Everything is built on the top of the stand, and measured from it.
    const root = (this.root = new THREE.Group());
    root.position.y = STAND.high;
    root.add(standOf());

    this.knob = knob();
    this.knob.position.set(...plan.tap.knob);
    // Each lid is hinged on its outer side, so that open it stands clear of both bins: the green one is the blue one turned about.
    const green = lid(plan, '#0f7a2c'), blue = lid(plan, '#0f4bab');
    green.position.set(plan.bins.green - plan.bins.r, plan.bins.high, plan.bins.z);
    green.rotation.y = Math.PI;
    blue.position.set(plan.bins.blue + plan.bins.r, plan.bins.high, plan.bins.z);
    this.lids = { green, blue };

    // A flower in each pot: the two in the garden, and the one by the washing place.
    this.flowers = { A: flower('#f5317a', -1), B: flower('#f5317a', 1), C: flower('#e8281c', -1) };
    for (const [key, i] of [['A', 0], ['B', 1], ['C', 2]]) this.flowers[key].group.position.set(plan.plants[i].x, 0, plan.plants[i].z);
    this.duck = duckOf();

    // What is built of each scene: shown only on the steps that need it (`NEEDS`).
    const scene = (...meshes) => { const group = new THREE.Group(); group.add(...meshes); root.add(group); return group; };
    this.scenes = {
      tap: scene(washingPlace(plan), tapOf(plan), this.knob),
      kitchen: scene(...counter(plan), ...potOf(plan)),
      bath: scene(bathOf(plan), this.duck),
      tub: scene(tubOf(plan), lineOf(plan), seatOf(plan)),
      garden: scene(this.flowers.A.group, this.flowers.C.group),
      bed: scene(this.flowers.B.group),
      bins: scene(dustbins(plan), green, blue),
    };
    this.on = new Set();

    this.things = {
      glass: tumbler(), lota: lota(), mug: mug(), can: wateringCan(), spanner: spanner(),
      cloth: made(shirtParts('#f5341c', WHITE, 0, 0, 0, WASHED)), peel: peel(), paper: paperBall(),
      bucket: bucketMesh(plan.bucket, '#e2351d'),
    };
    this.levels = { bucket: surface(), tub: surface() };
    // The water in the glass pot, seen from the side: a blue column as tall as the pot is full; and the food in it.
    this.broth = new THREE.Mesh(new THREE.CylinderGeometry(plan.pot.r * 0.93, plan.pot.r * 0.9, 1, 30).translate(0, 0.5, 0), still());
    this.broth.userData.castShadow = false;
    this.broth.userData.receiveShadow = false;
    this.broth.renderOrder = 2;
    this.stew = stewOf();
    this.cap = capOf();
    this.hose = hose(plan);
    // Water is drawn thick: each of these is three times what a real tap, jug or pipe gives.
    this.streams = { tap: new Stream(40, 0.05), pour: new Stream(44, 0.04), hose: new Stream(52, 0.062), over: new Stream(26, 0.036), over2: new Stream(26, 0.036), rose: new Stream(64, 0.021) };
    this.splash = new Splash(26, 0.027);
    this.splash2 = new Splash(20, 0.025);
    this.plop = new Splash(14, 0.03);
    this.drips = new Splash(30, 0.023, false);
    // Spilt water is a bright blue pool; on soil it is the dark of earth made wet.
    this.wet = { wash: puddle('#0f6fe6'), floor: puddle('#0f6fe6'), soilA: puddle('#2b1a10'), soilB: puddle('#2b1a10'), soilC: puddle('#2b1a10') };
    this.flames = flames();
    this.steam = puffs(16, 0.06, 0.62);
    this.suds = puffs(34, 0.055, 1, true);
    this.bubbles = puffs(14, 0.034, 0.7);
    this.ring = ripple();
    // The drop of a dripping tap, as big as a fist: it is the whole of that step.
    this.drop = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), water());
    this.drop.userData.castShadow = false;
    // Water standing proud of a bucket that is too full.
    this.swell = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, TAU, 0, Math.PI / 2), water());
    this.swell.userData.castShadow = false;
    this.swell.renderOrder = 2;
    this.buddy = buddy();
    root.add(
      ...Object.values(this.things), ...Object.values(this.levels), this.hose.mesh,
      ...Object.values(this.streams).map((s) => s.mesh), this.splash.mesh, this.splash2.mesh, this.plop.mesh, this.drips.mesh, ...Object.values(this.wet),
      this.flames, this.steam, this.suds, this.bubbles, this.ring, this.drop, this.swell, this.broth, this.stew, this.cap, this.buddy.group
    );
    this.el.setObject3D('life', root);

    const { people } = plan;
    fetchModels(this.el.sceneEl, ['girl', 'woman']).then((models) => {
      if (this.left) return;
      this.people = {
        girl: person(models, { kind: 'girl', height: people.girl, tone: 0, own: {}, wear: { top: '#f2c84b', bottom: '#2f9a7a' } }, true),
        mother: person(models, { kind: 'woman', height: people.mother, tone: 3, own: {}, wear: { top: '#e2567c', bottom: '#6a3fa0' } }, true),
        // In the bath she wears nothing: what the model has on is drawn in the colour of her skin.
        bather: person(models, { kind: 'girl', height: people.girl * 1.2, tone: 0, own: { top: SKIN, bottom: SKIN }, wear: { frock: SKIN } }, true),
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
    const shared = new Set([flatMaterial(), steel(), water(), still(), spray(), clear(), pane()]);
    this.root.traverse((object) => {
      if (!object.isMesh || object.isSkinnedMesh) return;
      object.geometry.dispose();
      if (!shared.has(object.material)) object.material.dispose();
    });
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ helpers -- */

  /** Show this person, standing at a place (on the stand, on the washing place if that is there, or `y` high) and facing a way. */
  at(who, x, z, facing, y) {
    const figure = this.people[who], { wash } = this.plan;
    figure.mesh.visible = true;
    const raised = this.on.has('tap') && x > wash.x0 && x < wash.x1 && z > wash.z0 && z < wash.z1;
    figure.mesh.position.set(x, y ?? (raised ? wash.top : 0.004), z);
    figure.mesh.rotation.y = facing;
    return figure;
  },

  idle(who, t) {
    const figure = this.people[who];
    return stand(figure, figure.pose, t, who.length * 0.7);
  },

  /**
   * Walking from one place to another from second `from`, by way of `start.by`
   * if there is one: answers how far along (0 to 1); there, they stand
   * facing `end.facing`.
   */
  going(who, t, from, start, end, pace = PACE) {
    const stops = end.by ? [start, end.by, end] : [start, end];
    let long = 0;
    for (let i = 1; i < stops.length; i += 1) long += Math.hypot(stops[i].x - stops[i - 1].x, stops[i].z - stops[i - 1].z);
    const gone = Math.max(0, Math.min(long, (t - from) * pace));
    const k = long ? gone / long : 1;
    // Which stretch of the way they are on, and how far along that.
    let left = gone, i = 1;
    for (; i < stops.length - 1; i += 1) {
      const piece = Math.hypot(stops[i].x - stops[i - 1].x, stops[i].z - stops[i - 1].z);
      if (left <= piece) break;
      left -= piece;
    }
    const p0 = stops[i - 1], p1 = stops[i], piece = Math.hypot(p1.x - p0.x, p1.z - p0.z) || 1;
    const along = Math.min(1, left / piece);
    const heading = Math.atan2(p1.x - p0.x, p1.z - p0.z);
    const figure = this.at(who, p0.x + (p1.x - p0.x) * along, p0.z + (p1.z - p0.z) * along, k >= 1 ? end.facing : heading);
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

  atChild(who, much = 1) { const { x, y, z } = this.plan.child; this.gaze(who, x, y, z, much); },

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

  /** A place in front of a person: `forward` metres before them, `across` to their +x side, `y` up. */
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

  /** The bucket standing at a place, filled `full` of the way. */
  bucketAt(name, x, z, full) {
    const { bucket, wash } = this.plan;
    const raised = this.on.has('tap') && x > wash.x0 && x < wash.x1 && z > wash.z0 && z < wash.z1;
    const y = raised ? wash.top : 0;
    this.put(name, x, y, z);
    if (full > 0.02) this.level(name, x, y + 0.012 + (bucket.high - 0.016) * full, z, bucket.foot + (bucket.top - bucket.foot) * full - 0.008);
    // Nearly full, the water is seen from the side as well: it stands a little proud of the rim.
    if (full > 0.86) {
      this.swell.visible = true;
      this.swell.position.set(x, y + bucket.high - 0.006, z);
      this.swell.scale.set(bucket.top - 0.004, 0.035 * clamp01((full - 0.86) / 0.08), bucket.top - 0.004);
    }
    return y;
  },

  /**
   * The pot on the stove, `full` of the way up with water: the rice and
   * vegetables lie in a heap on its bottom until the water lifts them, and
   * then go slowly round in it, faster as it comes to the `boil`. Gives the
   * height the water stands at.
   */
  potAt(t, full, boil = 0) {
    const { pot } = this.plan;
    const foot = potFoot(this.plan) + 0.018, deep = pot.high * full;
    this.broth.visible = full > 0.02;
    this.broth.position.set(pot.x, foot, pot.z);
    this.broth.scale.y = Math.max(0.001, deep);
    const mesh = this.stew, afloat = clamp01(full / 0.3);
    mesh.visible = true;
    for (let i = 0; i < mesh.count; i += 1) {
      const round = whim(i, 11) * TAU + (0.25 + 0.5 * boil) * t * (0.6 + 0.4 * whim(i, 12)) * afloat;
      // In the water they keep to the glass, where they are seen; dry, they lie all over the bottom.
      const far = pot.r * mix(0.25 + 0.6 * whim(i, 13), 0.9, afloat);
      const y = Math.max(0.03 + 0.035 * whim(i, 14), deep * (0.12 + 0.72 * whim(i, 15)) + 0.012 * boil * Math.sin(t * 6 + i));
      one.position.set(pot.x + Math.cos(round) * far, foot + y, pot.z + Math.sin(round) * far);
      one.rotation.set(whim(i, 16) * 3, round, whim(i, 17) * 3);
      if (i % 3 === 0) one.scale.set(1.2, 0.45, 1.2);
      else if (i % 3 === 1) one.scale.setScalar(0.62);
      else one.scale.set(0.4, 0.4, 0.85);
      one.updateMatrix();
      mesh.setMatrixAt(i, one.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    one.rotation.set(0, 0, 0);
    return foot + deep;
  },

  /** Where the water in a bucket is. */
  surfaceOf(name) { return this.levels[name].position.y; },

  /** Spilt water lying at a place: `rx` across to each side and `rz` to the front and back. */
  wetAt(name, x, y, z, rx, rz = rx, much = 0.85) {
    const mesh = this.wet[name];
    mesh.visible = rx > 0.01;
    mesh.position.set(x, y + 0.005, z);
    mesh.scale.set(Math.max(0.01, rx), Math.max(0.01, rz), 1);
    mesh.material.opacity = much;
  },

  /** The tap's handle, turned `open` of the way (0 shut, 1 full on). */
  turnTap(open) { this.knob.rotation.y = open * 2.4; },

  /** Water falling from the tap's mouth onto whatever is under it, at height `toY`, and the spray it throws up there. */
  tapFlow(t, flow, toY, wide = 0.12, high = 0.1) {
    const [mx, my, mz] = this.plan.tap.mouth;
    const end = this.streams.tap.set(a.set(mx, my, mz), b.set(0, -0.3, 0), toY, t, flow);
    if (flow > 0.05) this.splash.burst(end, t, wide * flow, high * flow, flow);
    return end;
  },

  /**
   * The drop of water, at a place: `mood` is 1 for glad and -1 for worried,
   * `size` 1 for full grown, and `air` (0 to 1) is how far off the ground
   * it is in a hop, which stretches it. It always looks at the child.
   */
  buddyAt(t, x, y, z, { mood = 1, size = 1, air = 0 } = {}) {
    const { group, eyes, mouth, R } = this.buddy, { child } = this.plan;
    group.visible = size > 0.02;
    group.position.set(x, y, z);
    group.rotation.y = Math.atan2(child.x - x, child.z - z);
    const breath = 0.035 * Math.sin(t * 3.1);
    const tall = (1 + breath) * (1 + 0.16 * air);
    group.scale.set(size * (2 - tall) , size * tall, size * (2 - tall));
    // A blink now and then.
    const blink = (t * 0.37 + 0.2) % 1 < 0.035 ? 0.12 : 1;
    for (const eye of eyes) eye.scale.y = blink * (mood < 0 ? 1.12 : 1);
    mouth.rotation.z = mood < 0 ? 0 : Math.PI;
    mouth.position.y = R * (mood < 0 ? 0.56 : 0.74);
    mouth.scale.setScalar(mood < 0 ? 0.7 : 1);
  },

  /** The drop hopping up and down on one spot: gladly, or because it is worried. */
  buddyHops(t, [x, y, z], { mood = 1, every = 1.25, high = 0.13 } = {}) {
    const k = (t % every) / every, up = k < 0.5 ? 4 * (k / 0.5) * (1 - k / 0.5) : 0;
    this.buddyAt(t, x, y + high * up, z, { mood, air: up });
  },

  /**
   * The drop jumping from one place into something (a glass, a pot, the
   * foam, a flower pot) between two moments, growing small as it goes in,
   * and the splash it makes there. Before the jump it waits at `from`,
   * hopping; after it, it is the water and is not seen.
   */
  buddyInto(t, t0, t1, from, to, { high = 0.4, small = 0.4, wide = 0.2 } = {}) {
    if (t < t0) { this.buddyHops(t, from); return; }
    if (t < t1) {
      const k = hop(d, t, t0, t1, from, to, high);
      this.buddyAt(t, d.x, d.y, d.z, { size: mix(1, small, smooth(k)), air: 4 * k * (1 - k) });
      return;
    }
    this.plop.once(d.set(to[0], to[1], to[2]), (t - t1) / 0.55, wide, 0.16);
  },

  /* ------------------------------------------------- what is kept where -- */

  /** Everything in the scenes that are shown put where it lives, before a step moves what it needs. */
  rest() {
    const { tap, wash, kitchen, jugRest, tub } = this.plan;
    if (this.on.has('tap')) {
      this.bucketAt('bucket', tap.mouth[0], tap.mouth[2], 0.45);
      this.put('mug', wash.x0 + 0.2, wash.top, wash.z1 - 0.15, 0.7);
      this.turnTap(0);
    }
    if (this.on.has('kitchen')) {
      this.put('lota', jugRest[0], kitchen.top, jugRest[1]);
      this.potAt(0, 0);
    }
    if (this.on.has('tub')) this.level('tub', tub.x, tub.high * 0.7, tub.z, tub.r * 0.9);
    this.lids.green.rotation.z = 0;
    this.lids.blue.rotation.z = 0;
    for (const each of Object.values(this.flowers)) each.set(0);
  },

  /* ------------------------------------------------------- the pages -- */

  /** "Hello kids! Water is very precious…": the tap runs bright into the bucket, the girl holds her hands under it, and then closes it. */
  hello(t) {
    const { girl, mother } = this.plan.spots.hello;
    const { tap, home } = this.plan;
    const [mx, , mz] = tap.mouth;
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    this.at('mother', mother.x, mother.z, mother.facing); this.idle('mother', t + 1.3);

    // The tap runs into the bucket until she closes it.
    const open = 1 - span(t, 6.3, 6.9);
    this.turnTap(open);
    this.bucketAt('bucket', mx, mz, 0.4 + 0.5 * clamp01(t / 6.9));
    const level = this.surfaceOf('bucket');

    // Her palms under the water; then one hand to the wheel of the tap; then a wave.
    const under = during(t, 0.5, 5.9, 0.5), handsY = 0.58;
    this.lean('girl', 0.12 * under);
    for (const s of [1, -1]) this.reach('girl', s, mx + 0.035, handsY - 0.02, mz + s * 0.055, under);
    this.reach('girl', -1, tap.knob[0] + 0.03, tap.knob[1] + 0.04, tap.knob[2], during(t, 5.7, 7.3, 0.45));
    this.gaze('girl', mx, 0.7, mz);
    this.atChild('girl', span(t, 1.6, 2.2) * (1 - span(t, 5.4, 5.8)) + span(t, 6.9, 7.4));
    wave(this.people.girl, this.people.girl.pose, t, during(t, 7.3, 99, 0.4), 1);

    wave(this.people.mother, this.people.mother.pose, t + 0.4, during(t, 0.7, 4.4, 0.4), -1);
    this.gaze('mother', girl.x, 0.9, girl.z, during(t, 4.6, 7.0, 0.5));
    this.atChild('mother', 1 - during(t, 4.6, 7.0, 0.5));
    this.pose('girl'); this.pose('mother');

    const onHands = under > 0.75 && open > 0.05;
    this.tapFlow(t, open, onHands ? handsY + 0.03 : level, onHands ? 0.2 : 0.12, onHands ? 0.14 : 0.1);
    if (onHands) {
      // Off her hands and on down into the bucket.
      const end = this.streams.pour.set(a.set(mx + 0.02, handsY - 0.05, mz), b.set(0, -0.3, 0), level, t, 0.85 * open);
      this.splash2.burst(end, t, 0.1, 0.07, open);
    }
    this.rippleAt(t, mx, level, mz, open, 0.15);
    this.buddyHops(t, home);
  },

  /** "We drink water when we are thirsty.": she fills a glass at the tap, shuts it, turns to the child and drinks it all. */
  drink(t) {
    const { girl } = this.plan.spots.drink;
    const { tap, home } = this.plan;
    const [mx, , mz] = tap.mouth;
    const turn = span(t, 3.3, 4.2);
    const facing = mix(girl.facing, girl.turned, turn);
    this.at('girl', girl.x, girl.z, facing); this.idle('girl', t);
    this.lean('girl', 0.12 * during(t, 0.2, 3.3, 0.5));
    this.gaze('girl', mx, 0.6, mz, 1 - span(t, 3.4, 4.0));
    const up = span(t, 3.4, 4.3) * (1 - span(t, 6.9, 7.6));
    // How far the glass is tipped: a sip, and then all of it. Her head goes back with it.
    const tilt = (0.5 * span(t, 4.3, 4.9) + 0.6 * span(t, 4.9, 6.6)) * up;
    p_head(this.people.girl.pose, -0.24 * span(t, 4.4, 5.4) * up);
    this.atChild('girl', span(t, 7.2, 7.8));
    this.pose('girl');
    this.face('girl');

    // The glass: brought under the tap, filled, raised to her lips and tipped there, and lowered again.
    const fx = Math.sin(facing), fz = Math.cos(facing);
    // Its own up (y) and its own side towards her (x), as it is tipped back towards her mouth.
    const ux = -fx * Math.sin(tilt), uy = Math.cos(tilt), uz = -fz * Math.sin(tilt);
    const sx = -fx * Math.cos(tilt), sy = -Math.sin(tilt), sz = -fz * Math.cos(tilt);
    const lips = c.copy(this.mouth).addScaledVector(ahead, 0.02);
    const atLips = { x: lips.x - sx * GLASS.r - ux * GLASS.high, y: lips.y - sy * GLASS.r - uy * GLASS.high, z: lips.z - sz * GLASS.r - uz * GLASS.high };
    const under = { x: mx, y: 0.5, z: mz };
    const rest = this.infront('girl', 0.22, 0.15, 0.52);
    const into = span(t, 0.2, 1.0), back = span(t, 6.9, 7.6);
    let gx = mix(rest.x, under.x, into), gy = mix(rest.y, under.y, into), gz = mix(rest.z, under.z, into);
    if (t > 3.3) {
      const low = this.infront('girl', 0.24, 0.12, 0.6);
      const k = t < 6.9 ? up : 0;
      gx = mix(t < 6.9 ? under.x : low.x, atLips.x, t < 6.9 ? k : 1 - back);
      gy = mix(t < 6.9 ? under.y : low.y, atLips.y, t < 6.9 ? k : 1 - back);
      gz = mix(t < 6.9 ? under.z : low.z, atLips.z, t < 6.9 ? k : 1 - back);
    }
    this.reach('girl', 1, gx + ux * GLASS.grip, gy + uy * GLASS.grip, gz + uz * GLASS.grip);
    // The other hand opens the tap, and shuts it.
    this.reach('girl', -1, tap.knob[0] + 0.03, tap.knob[1] + 0.04, tap.knob[2], during(t, 0.5, 3.3, 0.45));
    this.pose('girl');

    this.put('glass', gx, gy, gz, facing + Math.PI / 2, -tilt);
    const open = span(t, 1.0, 1.4) * (1 - span(t, 2.8, 3.2));
    this.turnTap(open);
    const full = clamp01((t - 1.3) / 1.6) * (1 - 0.8 * span(t, 4.5, 6.6));
    const fill = this.things.glass.userData.fill;
    fill.visible = full > 0.03;
    fill.scale.y = Math.max(0.001, GLASS.high * 0.88 * full);
    this.tapFlow(t, open, under.y + 0.02 + GLASS.high * 0.88 * Math.max(0.1, full), 0.1, 0.1);
    // The drop jumps into the glass with the water.
    this.buddyInto(t, 1.25, 1.95, home, [mx, under.y + GLASS.high * 0.5, mz + 0.02], { high: 0.5, small: 0.3, wide: 0.16 });
  },

  /** "We use water to cook our food.": rice and vegetables wait in the glass pot; her mother pours water over them from the lota, it is seen to rise, and it comes to the boil. */
  cook(t) {
    const { mother } = this.plan.spots.cook;
    const { pot, kitchen, stove, jugRest, home } = this.plan;
    this.at('mother', mother.x, mother.z, mother.facing); this.idle('mother', t);
    this.lean('mother', 0.06);
    const potTop = potFoot(this.plan) + pot.high;
    this.gaze('mother', pot.x, potTop, pot.z);
    this.atChild('mother', span(t, 5.6, 6.3));
    // The lota: from the counter, up beside the pot, tipped over it, and back.
    const lift = span(t, 0.4, 1.3) * (1 - span(t, 5.0, 5.9));
    const hold = { x: mix(jugRest[0], pot.x + 0.37, lift), y: mix(kitchen.top + LOTA.hold, potTop + 0.24, lift), z: mix(jugRest[1], pot.z + 0.02, lift) };
    this.reach('mother', -1, hold.x + 0.02, hold.y, hold.z - 0.03, during(t, 0.1, 6.3, 0.4));
    this.pose('mother');
    const tip = 1.5 * span(t, 1.3, 2.0) * (1 - span(t, 4.4, 5.0));
    const toward = Math.atan2(-(pot.z - hold.z), pot.x - hold.x);
    // It is held round its belly; turning it about there brings the lip over the pot.
    q.setFromAxisAngle(UP, toward);
    q2.setFromAxisAngle(Z, -tip);
    q.multiply(q2);
    const lota = this.things.lota;
    lota.visible = true;
    lota.quaternion.copy(q);
    lota.position.set(hold.x, hold.y, hold.z).sub(c.set(0, LOTA.hold, 0).applyQuaternion(q));
    const lip = c.set(LOTA.mouth, LOTA.lip, 0).applyQuaternion(q).add(lota.position);
    const pouring = clamp01((tip - 0.95) / 0.4);
    // The water is seen to rise in the pot; the food lifts off the bottom and goes round in it.
    const boil = span(t, 4.6, 6.2);
    const top = this.potAt(t, 0.82 * clamp01((t - 1.75) / 2.9), boil);
    if (pouring > 0.02) {
      b.set(Math.cos(toward), 0, -Math.sin(toward)).multiplyScalar(0.5);
      this.streams.pour.set(lip, b, top, t, pouring * 1.1);
      this.splash.burst(d.set(pot.x, top + 0.01, pot.z), t, 0.14, 0.09, pouring, 2.4);
    } else if (boil > 0.02) {
      // On the boil: the top of the water jumps.
      this.splash.burst(d.set(pot.x, top, pot.z), t, pot.r * 0.72, 0.045, 0.85 * boil, 3.2);
    }
    // The flame under the pot, and steam once the water is warming.
    this.flamesOn(t, pot.x, kitchen.top + stove.high + 0.012, pot.z, pot.r * 0.6, 0.5);
    this.steamUp(t, pot.x, potTop + 0.04, pot.z, span(t, 3.6, 6.0) * 0.85 + 0.1);
    this.buddyInto(t, 1.6, 2.4, home, [pot.x - 0.04, potTop - 0.03, pot.z + 0.05], { high: 0.42, small: 0.45, wide: 0.13 });
  },

  /** "We use water to take a bath.": in a tub of foam to her chest, foam on her head, pouring mug after mug over it: the water runs down on both sides of her face. */
  bathe(t) {
    const { bath, home } = this.plan;
    const { girl } = bath;
    // She stands in it, up to her chest in the foam (so no knee comes through the side of the tub).
    const figure = this.at('bather', girl.x, girl.z, girl.facing, girl.y);
    stand(figure, figure.pose, t, 2);
    // Two pours: down into the water, up over her head, tipped, and back.
    const r = t < 4.3 ? t - 0.6 : t - 4.3;
    const up = span(r, 0.3, 0.9) * (1 - span(r, 3.2, 3.6));
    // The mug is tipped only as far as it must be: a child's arm does not lift it far over her own head, and the water needs room to fall.
    const tip = 1.25 * span(r, 0.9, 1.3) * (1 - span(r, 2.9, 3.2));
    const pouring = clamp01((tip - 0.8) / 0.35);
    figure.pose[AT.lean] -= 0.04;
    this.atChild('bather');
    p_head(figure.pose, 0.12 * pouring);
    this.pose('bather');
    this.face('bather');
    const foam = bath.rim + 0.04;
    const low = { x: girl.x + 0.36, y: foam + 0.03, z: girl.z + 0.2 };
    const high = c.copy(this.crown).addScaledVector(side, 0.2).addScaledVector(ahead, 0.06);
    high.y += 0.16;
    const hx = mix(low.x, high.x, up), hy = mix(low.y, high.y, up), hz = mix(low.z, high.z, up);
    this.reach('bather', 1, hx, hy, hz, during(t, 0.6, 8.2, 0.4));
    // The other hand waves at first, and then rubs her hair while the water comes down.
    wave(figure, figure.pose, t, during(t, 0.2, 1.6, 0.3), -1);
    this.reach('bather', -1, this.crown.x - side.x * 0.07 + 0.025 * Math.sin(t * 9), this.crown.y - 0.03, this.crown.z - side.z * 0.07 + 0.04, pouring);
    this.pose('bather');
    this.face('bather');

    const grip = this.hand('bather', 1, a);
    const toward = Math.atan2(-(this.crown.z - grip.z), this.crown.x - grip.x);
    const cup = this.put('mug', grip.x, grip.y - 0.07, grip.z, toward, -tip);
    if (pouring > 0.02) {
      const lip = b.set(MUG.r, MUG.high, 0).applyQuaternion(cup.quaternion).add(cup.position);
      this.streams.pour.set(lip, d.set(Math.cos(toward), 0, -Math.sin(toward)).multiplyScalar(0.12), this.crown.y + 0.01, t, pouring * 1.15);
      this.splash.burst(this.crown, t, 0.2, 0.1, pouring, 2.6);
      // Drops off her shoulders, from below her chin, so that none of them falls across her face.
      this.drips.rain(this.crown.x, this.crown.z, this.crown.y - 0.44, foam, t, 0.27, pouring * 0.6, 1.9);
      // And on down off her head on both sides, clear of her face, into the foam.
      for (const [stream, s] of [[this.streams.over, 1], [this.streams.over2, -1]]) {
        a.copy(this.crown).addScaledVector(side, s * 0.1);
        a.y -= 0.04;
        stream.set(a, d.copy(side).multiplyScalar(s > 0 ? 0.46 : -0.34).setY(0.1), foam, t + s * 0.13, pouring * (s > 0 ? 0.85 : 0.7));
      }
    }
    // A heap of foam on her head, which the first mug washes away.
    const washed = span(t, 1.9, 2.8);
    if (washed < 0.98) {
      this.cap.visible = true;
      this.cap.position.copy(this.crown);
      this.cap.position.y -= 0.02 + 0.03 * washed;
      this.cap.scale.setScalar(1 - 0.85 * washed);
    }
    // Her duck on the foam, bubbles going up, and the drop: in with a jump, and up again at the end to look.
    this.duck.position.set(bath.x + 0.5 + 0.02 * Math.sin(t * 0.7), bath.rim + 0.03 + 0.012 * Math.sin(t * 2.1), bath.z + 0.26);
    this.duck.rotation.set(0.07 * Math.sin(t * 1.7), -0.55 + 0.25 * Math.sin(t * 0.6), 0.08 * Math.sin(t * 2.3));
    this.bubblesUp(t, bath.x - 0.05, bath.rim + 0.1, bath.z, 1.1, 0.5, 0.55);
    const dive = [bath.x - 0.44, bath.rim + 0.04, bath.z + 0.26];
    if (t < 5.8) this.buddyInto(t, 0.5, 1.2, home, dive, { high: 0.45, small: 0.7, wide: 0.24 });
    else this.buddyAt(t, dive[0], dive[1] - 0.24 + 0.27 * span(t, 5.8, 6.5) + 0.012 * Math.sin(t * 3), dive[2]);
  },

  /** "We use water to wash our clothes.": her mother, sitting by the tub and turned to the child, scrubs a shirt in the suds, and holds it up beside her by its collar, bright and running with water. */
  wash(t) {
    const { mother } = this.plan.spots.wash;
    const { tub, home } = this.plan;
    const figure = this.at('mother', mother.x, mother.z, mother.facing, mother.seat);
    sit(figure, figure.pose, t, 1);
    const scrub = during(t, 0.2, 3.7, 0.4);
    const lift = span(t, 3.7, 4.6);
    const shake = during(t, 6.9, 8.3, 0.3);
    figure.pose[AT.lean] += 0.34 * scrub * (1 - lift) + 0.06;
    const rub = Math.sin(t * 8.5);
    // Held up in one hand, out to the side: over the tub, and clear of her face.
    const held = { x: mother.x + 0.52, y: mother.seat + 0.76 + 0.03 * Math.sin(t * 12) * shake, z: mother.z + 0.2 };
    const inTub = { x: tub.x - 0.1 + 0.04 * rub, y: tub.high + 0.1, z: tub.z - 0.16 };
    const soft = during(t, 0.05, 99, 0.3);
    this.reach('mother', 1, mix(inTub.x + 0.11, held.x, lift), mix(inTub.y, held.y, lift), mix(inTub.z - 0.04 * rub, held.z, lift), soft);
    // The other hand comes to rest on the rim of the tub.
    this.reach('mother', -1, mix(inTub.x - 0.11, tub.x - 0.3, lift), mix(inTub.y, tub.high + 0.05, lift), mix(inTub.z + 0.04 * rub, tub.z - 0.24, lift), soft);
    this.gaze('mother', tub.x, tub.high, tub.z);
    this.gaze('mother', held.x, held.y - 0.2, held.z, lift);
    this.atChild('mother', span(t, 5.0, 5.7));
    this.pose('mother');
    const high = this.hand('mother', 1, a), low = this.hand('mother', -1, b);
    const piece = this.things.cloth;
    piece.visible = true;
    // In the tub it lies sloped on the suds, its face to the child, pushed to and fro between her hands; lifted, it hangs by its collar from the one.
    const k = span(t, 3.7, 4.3);
    piece.position.set(mix((high.x + low.x) / 2, high.x, k), mix((high.y + low.y) / 2 + 0.08, high.y - 0.01, k), mix((high.z + low.z) / 2 - 0.06, high.z, k));
    piece.rotation.set(mix(-0.95 + 0.1 * rub, 0.06 * Math.sin(t * 12) * shake, k), 0, mix(0.12 * rub, 0.05 * Math.sin(t * 2.2), k));
    piece.scale.setScalar(mix(0.9, 1, k));
    this.sudsOn(t, tub.x, tub.high - 0.03, tub.z, 0.75 + 0.25 * scrub);
    this.bubblesUp(t, tub.x, tub.high + 0.12, tub.z, 0.7, 0.3, 0.5);
    if (scrub > 0.1 && k < 0.5) this.splash.burst(d.set(tub.x, tub.high + 0.06, tub.z + 0.05), t, 0.3, 0.13, scrub * 0.8, 2.8);
    if (k > 0.6) {
      // Water runs out of it and back into the tub: two streams that thin, and fat drops after them.
      const px = piece.position.x, pz = piece.position.z, hem = piece.position.y - SHIRT.long * WASHED, wet = 1 - 0.7 * span(t, 4.6, 8.6);
      this.drips.rain(px, pz, hem, tub.high + 0.04, t, 0.13, 0.4 + 0.6 * wet, 2.0);
      this.streams.pour.set(a.set(px - 0.05, hem, pz), b.set(0, -0.2, 0), tub.high + 0.04, t, 0.9 * (1 - span(t, 5.4, 7.8)));
      this.streams.over.set(a.set(px + 0.1, hem, pz), b.set(0, -0.2, 0), tub.high + 0.04, t + 0.2, 0.7 * (1 - span(t, 4.8, 6.6)));
      this.splash.burst(d.set(px, tub.high + 0.08, pz), t, 0.16, 0.09, wet * 0.7, 2.6);
    }
    this.buddyHops(t, home);
  },

  /** "We give water to the plants.": two flowers hang their heads; she waters one from her can and it stands up, and the drop jumps into the other pot. */
  plants(t) {
    const { girl } = this.plan.spots.plants;
    const { home } = this.plan;
    const [pot, , other] = this.plan.plants;
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    const up = span(t, 0.3, 1.2) * (1 - span(t, 5.8, 6.6));
    this.lean('girl', 0.1 * up);
    this.gaze('girl', pot.x, pot.high + 0.2, pot.z);
    this.atChild('girl', span(t, 5.9, 6.5));
    const low = this.infront('girl', 0.12, -0.2, 0.62);
    const out = { x: pot.x + 0.5, y: pot.high + 0.66, z: pot.z + 0.04 };
    // With the hand on the side of the flowers, so that her arm does not cross her face.
    this.reach('girl', -1, mix(low.x, out.x, up), mix(low.y, out.y, up), mix(low.z, out.z, up));
    this.pose('girl');
    const grip = this.hand('girl', -1, a);
    const toward = Math.atan2(-(pot.z - grip.z), pot.x - grip.x);
    const tip = 0.72 * span(t, 1.1, 1.7) * (1 - span(t, 5.2, 5.8));
    const can = this.put('can', grip.x, grip.y, grip.z, toward, -tip);
    const rose = b.set(...CAN.rose).applyQuaternion(can.quaternion).add(can.position);
    const pouring = clamp01((tip - 0.34) / 0.3);
    if (pouring > 0.02) {
      this.streams.rose.set(rose, c.set(Math.cos(toward), 0.15, -Math.sin(toward)).multiplyScalar(0.5), pot.high - 0.02, t, pouring * 1.6, 0.085);
      this.splash.burst(d.set(pot.x, pot.high, pot.z), t, 0.16, 0.08, pouring * 0.7, 2.4);
    }
    // The flower she waters lifts its head; then the drop jumps into the other pot, and that one does too.
    const first = spring(t, 2.0, 3.8), second = spring(t, 4.5, 6.0);
    this.flowers.A.set(1 - first, 0.03 * Math.sin(t * 5) * pouring);
    this.flowers.C.set(1 - second);
    this.wetAt('soilA', pot.x, pot.high - 0.03, pot.z, 0.15, 0.15, 0.8 * clamp01((t - 1.8) / 2));
    this.wetAt('soilC', other.x, other.high - 0.03, other.z, 0.15, 0.15, 0.8 * clamp01((t - 4.4) / 1));
    this.buddyInto(t, 3.6, 4.4, home, [other.x, other.high + 0.02, other.z + 0.04], { high: 0.5, small: 0.5, wide: 0.2 });
  },

  /** "The tap is running and the bucket is full. Close the tap!": water pours over the rim and across the floor; she runs to it and shuts it. */
  close(t) {
    const { girl } = this.plan.spots.close;
    const { tap, wash, bucket, home } = this.plan;
    const [mx, , mz] = tap.mouth;
    const k = this.going('girl', t, 1.4, girl.from, girl, PACE * 1.75);
    const open = 1 - span(t, 3.5, 4.1);
    if (k >= 1) {
      // She turns to the child when it is shut.
      const done = span(t, 4.7, 5.5);
      this.people.girl.mesh.rotation.y = mix(girl.facing, girl.turned, done);
      this.reach('girl', -1, tap.knob[0] + 0.03, tap.knob[1] + 0.04, tap.knob[2], during(t, 2.7, 4.6, 0.4));
      this.gaze('girl', mx, 0.6, mz);
      this.atChild('girl', done);
      wave(this.people.girl, this.people.girl.pose, t, during(t, 5.6, 99, 0.4), 1);
    } else this.gaze('girl', mx, 0.6, mz, 0.8);
    this.pose('girl');
    this.turnTap(open);
    this.bucketAt('bucket', mx, mz, 1);
    const rim = wash.top + bucket.high;
    // The water stands proud of the rim, the tap's stream beats down into it, and it runs over on every side.
    const spill = clamp01(open * 1.2 + 0.25 * (1 - span(t, 4.1, 4.9)) * (open < 1 ? 1 : 0));
    this.swell.visible = true;
    this.swell.position.set(mx, rim - 0.004, mz);
    this.swell.scale.set(bucket.top + 0.012, 0.03 + 0.03 * open + 0.008 * Math.sin(t * 7), bucket.top + 0.012);
    this.tapFlow(t, open, rim + 0.03, 0.26, 0.16);
    this.streams.over.set(a.set(mx - 0.13, rim, mz + 0.14), b.set(-0.14, 0.12, 0.3), wash.top, t, spill);
    this.streams.over2.set(a.set(mx + 0.14, rim, mz + 0.13), b.set(0.2, 0.1, 0.26), wash.top, t, spill * 0.9);
    this.drips.rain(mx, mz, rim, wash.top + 0.01, t, bucket.top + 0.02, spill, 1.7);
    this.splash2.burst(d.set(mx, wash.top + 0.01, mz + 0.26), t, 0.3, 0.07, spill, 2.6);
    // The pool grows on the tiles, and off the front of them onto the stand.
    const grown = clamp01(t / 3.4);
    this.wetAt('wash', mx + 0.05, wash.top, mz + 0.02, 0.28 + 0.3 * grown, 0.2 + 0.1 * grown);
    this.wetAt('floor', mx + 0.02, 0, wash.z1 + 0.05, 0.2 + 0.38 * grown, 0.05 + 0.09 * grown);
    // The drop is beside itself until the tap is shut.
    this.buddyHops(t, home, open > 0.5 ? { mood: -1, every: 0.5, high: 0.2 } : {});
  },

  /** "Drip, drip, drip!…": fat drops fall into the bucket, each with a splash, until her mother tightens the tap with a spanner. */
  drip(t) {
    const { mother } = this.plan.spots.drip;
    const { tap, post, home } = this.plan;
    const [mx, my, mz] = tap.mouth;
    const k = this.going('mother', t, 0.3, mother.from, mother);
    this.bucketAt('bucket', mx, mz, 0.93);
    const waterY = this.surfaceOf('bucket');
    const fixing = during(t, 2.4, 5.2, 0.4);
    if (k >= 1) {
      const done = span(t, 5.6, 6.4);
      this.people.mother.mesh.rotation.y = mix(mother.facing, mother.turned, done);
      this.gaze('mother', mx, my, mz);
      this.atChild('mother', done);
      // One hand steadies the tap on its pillar; the other works the spanner back and forth.
      this.reach('mother', -1, tap.mouth[0] - 0.02, tap.neck[1] + 0.05, post.z - 0.03, fixing);
    } else this.gaze('mother', mx, my, mz, 0.7);
    const swing = 0.5 * Math.sin((t - 2.6) * 4.2) * during(t, 2.7, 4.8, 0.3);
    const dir = a.set(Math.cos(swing + 0.55), Math.sin(swing + 0.55), 0.12).normalize();
    const [nx, ny, nz] = tap.neck;
    const grip = b.set(nx, ny, nz).addScaledVector(dir, 0.27);
    if (k >= 1) this.reach('mother', 1, grip.x, grip.y, grip.z, fixing);
    this.pose('mother');
    if (fixing > 0.05) {
      const tool = this.things.spanner;
      tool.visible = true;
      const hold = this.hand('mother', 1, c);
      const at = d.set(nx, ny, nz).lerp(b.copy(hold).addScaledVector(dir, -0.27), 1 - fixing);
      tool.position.copy(at);
      tool.quaternion.setFromUnitVectors(UP, dir);
    }
    // The drop: it swells at the mouth, lets go, falls, and lands with a splash and a ring. No new one once she has done.
    const PERIOD = 0.95, SWELL = 0.5, STOP = 4.6;
    const n = Math.floor(t / PERIOD), beat = t - n * PERIOD;
    const from = my - 0.07;
    if (n * PERIOD < STOP) {
      const drop = this.drop;
      if (beat < SWELL) {
        const grown = beat / SWELL;
        drop.visible = true;
        drop.position.set(mx, my - 0.02 - 0.05 * grown, mz);
        drop.scale.set(0.35 + 0.6 * grown, 0.35 + 0.8 * grown, 0.35 + 0.6 * grown);
      } else {
        const fall = beat - SWELL, y = from - 0.5 * G * fall * fall;
        if (y > waterY) {
          drop.visible = true;
          drop.position.set(mx, y, mz);
          drop.scale.set(0.9, 1.3, 0.9);
        }
      }
    }
    // What the last drop to land has made.
    const fallTime = Math.sqrt((2 * Math.max(0.01, from - waterY)) / G);
    const since = beat - SWELL - fallTime;
    const landed = since >= 0 ? since : since + PERIOD;
    const which = since >= 0 ? n : n - 1;
    const dripping = which >= 0 && which * PERIOD < STOP;
    if (dripping) {
      this.rippleAt(landed, mx, waterY, mz, 1, 0.17);
      this.plop.once(d.set(mx, waterY + 0.01, mz), landed / 0.6, 0.24, 0.2);
    }
    // The drop on the floor jumps at each one, and is glad when they stop.
    if (t < STOP + 0.9) this.buddyAt(t, home[0], home[1] + 0.16 * 4 * clamp01(landed / 0.5) * (1 - clamp01(landed / 0.5)) * (dripping ? 1 : 0), home[2], { mood: -1 });
    else this.buddyHops(t, home);
  },

  /**
   * "A pipe wastes water. Use a bucket and a mug.": a pipe left on the tap
   * pours water out over the floor while the flower beside it wilts; her
   * mother comes and shuts the tap; and the girl gives the flower one mug
   * of water from a bucket, and it stands up.
   */
  bucket(t) {
    const { mother, girl, bucket: spot, pool } = this.plan.spots.bucket;
    const { tap, home } = this.plan;
    const pot = this.plan.plants[1];
    const [mx, , mz] = tap.mouth;
    // The pipe, and its water running away across the floor.
    this.hose.mesh.visible = true;
    const flow = 1 - span(t, 2.7, 3.3);
    if (flow > 0.02) {
      const end = this.streams.hose.set(this.hose.end, a.copy(this.hose.way).multiplyScalar(1.5).setY(0.85), 0.012, t, flow);
      this.splash.burst(end, t, 0.3, 0.14, flow, 2.6);
    }
    const grown = clamp01(t / 3.1);
    this.wetAt('floor', pool[0], 0, pool[1], 0.14 + 0.3 * grown, 0.05 + 0.065 * grown);

    // Her mother comes to the tap and shuts it.
    const there = this.going('mother', t, 0.3, mother.from, mother, PACE * 1.1) >= 1;
    if (there) {
      const done = span(t, 3.8, 4.6);
      this.people.mother.mesh.rotation.y = mix(mother.facing, mother.turned, done);
      this.reach('mother', -1, tap.knob[0] + 0.03, tap.knob[1] + 0.04, tap.knob[2], during(t, 2.1, 3.8, 0.4));
      this.gaze('mother', mx, 0.6, mz);
      this.gaze('mother', pot.x, 0.6, pot.z, done);
      this.atChild('mother', span(t, 8.0, 8.6));
    } else this.gaze('mother', mx, 0.7, mz, 0.8);
    this.turnTap(1 - span(t, 2.6, 3.1));
    this.pose('mother');

    // The girl comes with the mug: she fills it at the bucket, turns to the flower, and pours it over.
    this.bucketAt('bucket', spot[0], spot[1], 0.9);
    const level = this.surfaceOf('bucket');
    const here = this.going('girl', t, 1.5, girl.from, girl, PACE * 1.15) >= 1;
    const dip = during(t, 3.1, 4.2, 0.35);
    const round = span(t, 4.1, 4.8), done = span(t, 7.9, 8.6);
    const up = span(t, 4.5, 5.2) * (1 - span(t, 7.3, 7.9));
    const tip = 1.9 * span(t, 5.2, 5.7) * (1 - span(t, 6.9, 7.3));
    if (here) {
      this.people.girl.mesh.rotation.y = mix(mix(girl.facing, girl.turned, round), girl.last, done);
      this.lean('girl', 0.42 * dip + 0.08 * up);
      this.gaze('girl', t < 4.3 ? spot[0] : pot.x, 0.4, t < 4.3 ? spot[1] : pot.z);
      this.atChild('girl', done);
      this.pose('girl');
      const low = { x: spot[0] + 0.03, y: level + 0.06, z: spot[1] - 0.02 };
      const high = { x: pot.x - 0.3, y: pot.high + 0.54, z: pot.z - 0.02 };
      const rest = this.infront('girl', 0.16, 0.17, 0.6);
      const hx = up > 0 ? mix(t < 6 ? low.x : rest.x, high.x, up) : mix(rest.x, low.x, dip);
      const hy = up > 0 ? mix(t < 6 ? low.y : rest.y, high.y, up) : mix(rest.y, low.y, dip);
      const hz = up > 0 ? mix(t < 6 ? low.z : rest.z, high.z, up) : mix(rest.z, low.z, dip);
      this.reach('girl', 1, hx, hy, hz);
    } else {
      const rest = this.infront('girl', 0.16, 0.17, 0.62);
      this.reach('girl', 1, rest.x, rest.y, rest.z, 0.8);
    }
    this.pose('girl');
    const grip = this.hand('girl', 1, a);
    const toward = up > 0.3 ? Math.atan2(-(pot.z - grip.z), pot.x - grip.x) : this.people.girl.mesh.rotation.y - Math.PI / 2;
    const cup = this.put('mug', grip.x, grip.y - 0.07, grip.z, toward, -tip);
    const pouring = clamp01((tip - 1.0) / 0.5);
    if (pouring > 0.02) {
      const lip = b.set(MUG.r, MUG.high, 0).applyQuaternion(cup.quaternion).add(cup.position);
      this.streams.pour.set(lip, c.set(Math.cos(toward), 0, -Math.sin(toward)).multiplyScalar(0.3), pot.high, t, pouring * 1.1);
      this.splash2.burst(d.set(pot.x, pot.high, pot.z), t, 0.15, 0.08, pouring * 0.8, 2.4);
    }
    // The flower: hanging its head beside all that wasted water, and standing up for one mugful.
    this.flowers.B.set(1 - spring(t, 5.7, 7.4), 0.03 * Math.sin(t * 5) * pouring);
    this.wetAt('soilB', pot.x, pot.high - 0.03, pot.z, 0.15, 0.15, 0.8 * clamp01((t - 5.6) / 1.2));
    // The drop stands at the front here, clear of the water the pipe throws out.
    this.buddyHops(t, [0, home[1], -1.5], flow > 0.4 ? { mood: -1, every: 0.5, high: 0.2 } : {});
  },

  /** "Keep our home clean. Peels go in the green dustbin, paper in the blue dustbin.": she stands between the two bins, shows a peel and a ball of paper, and throws each into its own. */
  bins(t) {
    const { girl } = this.plan.spots.bins;
    const { bins, home } = this.plan;
    this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    // The green lid opens for the peel, the blue one for the paper: each swings up and out, away from the other bin.
    const THROWN = { peel: 3.7, paper: 6.3 }, FLIES = 0.5;
    this.lids.green.rotation.z = -1.9 * during(t, 2.9, 4.8, 0.35);
    this.lids.blue.rotation.z = -1.9 * during(t, 5.5, 7.4, 0.35);
    // One in each hand, held up to be seen; then each is swung out towards its own bin and let go.
    const held = (s) => this.infront('girl', 0.26, s * 0.25, 0.9);
    const above = (x) => ({ x: mix(girl.x, x, 0.66), y: bins.high + 0.42, z: bins.z + 0.12 });
    const show = during(t, 0.2, 99, 0.5);
    const peelOut = span(t, 2.9, 3.6), paperOut = span(t, 5.5, 6.2);
    const hp = held(-1), hq = held(1), og = above(bins.green), ob = above(bins.blue);
    this.reach('girl', -1, mix(hp.x, og.x, peelOut), mix(hp.y, og.y, peelOut), mix(hp.z, og.z, peelOut), show * (1 - span(t, 4.3, 5.0)));
    this.reach('girl', 1, mix(hq.x, ob.x, paperOut), mix(hq.y, ob.y, paperOut), mix(hq.z, ob.z, paperOut), show * (1 - span(t, 6.9, 7.6)));
    this.atChild('girl');
    this.gaze('girl', bins.green, bins.high, bins.z + 0.3, during(t, 2.7, 4.6, 0.4));
    this.gaze('girl', bins.blue, bins.high, bins.z + 0.3, during(t, 5.3, 7.2, 0.4));
    this.pose('girl');
    // Carried, thrown, and falling in.
    const thrown = (name, s, from, binX, dy) => {
      const since = t - THROWN[name];
      if (since < 0) {
        const h = this.hand('girl', s, a);
        this.put(name, h.x, h.y + dy, h.z + 0.03);
      } else if (since < FLIES) {
        hop(d, since, 0, FLIES, [from.x, from.y + dy, from.z], [binX, bins.high - 0.14, bins.z], 0.2);
        this.put(name, d.x, d.y, d.z).rotation.z = since * 5 * s;
      }
    };
    thrown('peel', -1, og, bins.green, -0.03);
    thrown('paper', 1, ob, bins.blue, 0.02);
    // The drop is glad of each.
    const cheer = Math.max(during(t, THROWN.peel + 0.4, THROWN.peel + 1.6, 0.1), during(t, THROWN.paper + 0.4, 99, 0.1));
    this.buddyHops(t, home, { every: cheer ? 0.6 : 1.25, high: cheer ? 0.22 : 0.13 });
  },

  /** "Save water and keep our home clean…": the tap is shut over a bucket of bright water; they wave, and the drop jumps into the girl's arms. */
  save(t) {
    const { girl, mother } = this.plan.spots.save;
    const { tap, home } = this.plan;
    const [mx, , mz] = tap.mouth;
    this.bucketAt('bucket', mx, mz, 0.95);
    this.rippleAt(t * 0.6, mx, this.surfaceOf('bucket'), mz, 0.5, 0.14);
    const figure = this.at('girl', girl.x, girl.z, girl.facing); this.idle('girl', t);
    this.at('mother', mother.x, mother.z, mother.facing); this.idle('mother', t + 2);
    wave(figure, figure.pose, t, during(t, 0.3, 2.3, 0.35), 1);
    // The drop: across from its place in one long jump, into her arms.
    const JUMP = 2.5, LANDS = 3.3;
    const arms = this.infront('girl', 0.2, 0, 0.7);
    const hug = span(t, JUMP + 0.3, LANDS);
    for (const s of [1, -1]) {
      const beside = this.infront('girl', 0.21, s * 0.12, 0.77);
      this.reach('girl', s, beside.x, beside.y, beside.z, hug);
    }
    figure.pose[AT.tilt] += 0.05 * Math.sin(t * 2.2) * hug;
    this.gaze('girl', arms.x, arms.y, arms.z, during(t, JUMP, 4.6, 0.4));
    this.atChild('girl', 1 - during(t, JUMP, 4.6, 0.4));
    const woman = this.people.mother;
    wave(woman, woman.pose, t + 0.6, during(t, 0.6, 3.6, 0.4), -1);
    clap(woman, woman.pose, t, during(t, 4.2, 7.4, 0.4), 2);
    this.atChild('mother');
    this.pose('girl'); this.pose('mother');
    if (t < JUMP) this.buddyHops(t, home);
    else {
      const k = hop(d, t, JUMP, LANDS, home, [arms.x, arms.y, arms.z], 0.55);
      const sway = k >= 1 ? 0.012 * Math.sin(t * 2.2) : 0;
      this.buddyAt(t, d.x + sway, d.y, d.z, { air: 4 * k * (1 - k) });
    }
  },

  /* --------------------------------------------------- small effects -- */

  flamesOn(t, x, y, z, round, tall = 1) {
    const mesh = this.flames;
    mesh.visible = true;
    for (let i = 0; i < mesh.count; i += 1) {
      const r = (i / mesh.count) * TAU;
      const flick = (0.75 + 0.4 * Math.sin(t * 23 + i * 1.7)) * tall;
      one.position.set(x + Math.cos(r) * round, y + 0.05 * flick, z + Math.sin(r) * round);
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
      const life = (t * 0.42 + i * 0.381) % 1, r = i * 2.399;
      const on = i / mesh.count < much;
      one.position.set(x + Math.cos(r) * 0.09 + 0.05 * Math.sin(t + i), y + 0.62 * life, z + Math.sin(r) * 0.07);
      one.scale.setScalar(on ? (0.6 + 1.5 * life) * smooth((1 - life) / 0.35) : 0);
      one.quaternion.identity();
      one.updateMatrix();
      mesh.setMatrixAt(i, one.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  },

  /** Suds heaped on the wash tub: highest in the middle, and stirring a little. */
  sudsOn(t, x, y, z, much) {
    const mesh = this.suds, r0 = this.plan.tub.r * 0.86;
    mesh.visible = true;
    for (let i = 0; i < mesh.count; i += 1) {
      const far = Math.sqrt((i + 0.5) / mesh.count), r = far * r0, a0 = i * 2.399 + 0.25 * Math.sin(t * 1.3 + i);
      one.position.set(x + Math.cos(a0) * r, y + 0.1 * (1 - far) * much + 0.012 * Math.sin(t * 2 + i * 1.3), z + Math.sin(a0) * r);
      const size = much * (0.8 + 0.6 * whim(i, 9));
      one.scale.set(size, size * 0.8, size);
      one.quaternion.identity();
      one.updateMatrix();
      mesh.setMatrixAt(i, one.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  },

  /** Bubbles going up from foam: over a patch `wide` by `deep`, as far up as `tall`. */
  bubblesUp(t, x, y, z, wide, deep, tall) {
    const mesh = this.bubbles;
    mesh.visible = true;
    for (let i = 0; i < mesh.count; i += 1) {
      const life = (t * 0.22 + whim(i, 5)) % 1;
      one.position.set(x + (whim(i, 6) - 0.5) * wide + 0.03 * Math.sin(life * 9 + i), y + tall * life, z + (whim(i, 7) - 0.5) * deep);
      one.scale.setScalar((0.55 + 0.75 * whim(i, 8)) * smooth(life / 0.12) * Math.max(0.0001, 1 - smooth((life - 0.8) / 0.2)));
      one.quaternion.identity();
      one.updateMatrix();
      mesh.setMatrixAt(i, one.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  },

  /** A ring on water, `since` seconds after a drop fell in; `wide` is how far it spreads. */
  rippleAt(since, x, y, z, much, wide = 0.1) {
    const life = since % 0.9 / 0.9;
    const mesh = this.ring;
    mesh.visible = much > 0.02;
    mesh.position.set(x, y + 0.004, z);
    mesh.scale.set(0.02 + wide * life, 0.02 + wide * life, 0.12);
    mesh.material.opacity = 0.9 * (1 - life) * much;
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
    for (const mesh of [
      this.splash.mesh, this.splash2.mesh, this.plop.mesh, this.drips.mesh, this.flames, this.steam, this.suds, this.bubbles,
      this.ring, this.drop, this.swell, this.broth, this.stew, this.cap, this.hose.mesh, this.buddy.group, ...Object.values(this.wet),
    ]) mesh.visible = false;
    // Only the scenes this step needs: what is built here, and any models the tool stood in them.
    this.on = new Set(NEEDS[act] ?? []);
    for (const [name, group] of Object.entries(this.scenes)) group.visible = this.on.has(name);
    for (const [name, ids] of Object.entries(MODELS)) {
      for (const id of ids) {
        const model = document.getElementById(id);
        if (model) model.object3D.visible = this.on.has(name);
      }
    }
    this.rest();

    this[act](into);
  },
});
