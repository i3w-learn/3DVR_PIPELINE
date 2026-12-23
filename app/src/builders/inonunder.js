/**
 * The page of "in, on, under" (tools/build/inonunder.js): a low round stand
 * on a plain page, a toy table and a clear tub on it, three balls, and a
 * puppy who puts each ball in its place as the voice says where it is.
 *
 *   inonstand   the low stand, with a pale round of light behind it
 *   inontable   the table: a thick round-cornered top on four white legs, and
 *               nothing between them, so the space under it is plainly a space
 *   inontub     the tub: clear sides you can see a ball through, a solid rim
 *   inonball    a ball. It rolls, hops, and flattens a little as it lands
 *   inonpup     the puppy: the greedy dog's young cousin (greedydog.js, on
 *               its own branch), rounder, with a bigger head and shorter
 *               legs. He trots, sits, stands up on his hind legs, bows,
 *               lies down, bats with a paw, and carries a ball in his mouth
 *   inonword    the place word in solid letters with its Hindi, which pops
 *               up at its place and hops when it is said again
 *   inonglow    soft light on the place itself: the table's top, the space
 *               under it, or the inside of the tub
 *
 * Everything runs on the lesson's clock, so every headset sees the same thing
 * and Pause holds a ball in the air. That clock is first turned into the
 * play's own seconds (inonunder-plan.js), because the four languages say "on"
 * at four different moments and the ball must be there at each.
 *
 * A thing's part is written as text: `way` is a list of places as JSON
 * ([{ t, at, yaw, roll, pitch, size, arc, squash }]), and everything else is
 * "second value, second value, …", eased between and held after the last.
 */

import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { DEG, PUP, bodyPose, onBody, playAt } from './inonunder-plan.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const HALF = Math.PI / 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const ball = (r, across = 18, down = 14) => new THREE.SphereGeometry(r, across, down);

/* ------------------------------------------------------------ the clock -- */

/** The language the class is hearing: the folder of the clip that is playing, or the page's own. */
function heardIn() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

/** Seconds into this step of the play. */
const playSeconds = () => playAt(stepNumber(), heardIn(), stepSeconds());

/* ------------------------------------------------------- parts and ways -- */

/** "second value, …" as [[second, value], …]. */
const keys = (text) => String(text ?? '').split(',').map((one) => one.trim().split(/\s+/).map(Number))
  .filter((one) => one.length === 2 && one.every(Number.isFinite));

function valueAt(list, t, rest = 0) {
  if (!list.length) return rest;
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i += 1) {
    if (t < list[i][0]) {
      const [t0, a] = list[i - 1], [t1, b] = list[i];
      return a + (b - a) * smooth((t - t0) / (t1 - t0));
    }
  }
  return list[list.length - 1][1];
}

const CHANNELS = ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'size', 'squash'];
const RESTS = { yaw: 0, pitch: 0, roll: 0, size: 1, squash: 1 };

/**
 * A way as numbers. Between two places it goes by a smooth curve that never
 * passes either (the same rule as `exact` in behaviours/perform.js).
 */
function readWay(text) {
  const way = JSON.parse(text);
  const times = way.map((p) => p.t);
  const read = { times, arcs: way.map((p) => p.arc ?? 0) };
  for (const name of CHANNELS) {
    const k = 'xyz'.indexOf(name);
    let held = RESTS[name];
    const v = way.map((p) => { held = k >= 0 && name.length === 1 ? p.at[k] : p[name] ?? held; return held; });
    const slope = v.map((_, i) => {
      if (i === 0 || i === v.length - 1 || way[i].stop) return 0;
      const a = times[i] - times[i - 1], b = times[i + 1] - times[i];
      const came = (v[i] - v[i - 1]) / a, goes = (v[i + 1] - v[i]) / b;
      if (came * goes <= 0) return 0;
      const mid = (came * b + goes * a) / (a + b), most = 3 * Math.min(Math.abs(came), Math.abs(goes));
      return Math.sign(mid) * Math.min(Math.abs(mid), most);
    });
    read[name] = { v, slope };
  }
  return read;
}

function along(read, t, out) {
  const { times, arcs } = read, last = times.length - 1;
  let i = 0;
  while (i < last - 1 && t >= times[i + 1]) i += 1;
  const long = last ? times[i + 1] - times[i] : 1;
  const u = last ? clamp01((t - times[i]) / long) : 0, u2 = u * u, u3 = u2 * u;
  for (const name of CHANNELS) {
    const { v, slope } = read[name];
    out[name] = last
      ? (2 * u3 - 3 * u2 + 1) * v[i] + (u3 - 2 * u2 + u) * long * slope[i] + (3 * u2 - 2 * u3) * v[i + 1] + (u3 - u2) * long * slope[i + 1]
      : v[0];
  }
  out.air = arcs[i] * 4 * u * (1 - u);
  out.y += out.air;
  return out;
}

/** Put a thing where its way says. */
function follow(object, now) {
  object.position.set(now.x, now.y, now.z);
  object.rotation.set(now.pitch * DEG, now.yaw * DEG, now.roll * DEG, 'YXZ');
  object.visible = now.size > 0.01;
  const wide = now.size / Math.sqrt(now.squash);
  object.scale.set(wide, now.size * now.squash, wide);
}

/** A round limb from one point to another. */
function limb(from, to, r0, r1, color, shade) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const way = b.clone().sub(a), long = way.length();
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize());
  const matrix = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), turn, new THREE.Vector3(1, 1, 1));
  return [
    { geometry: new THREE.CylinderGeometry(r1, r0, long, 14, 1, true), matrix, color, shade },
    { geometry: ball(r0, 14, 10), matrix: place(...from), color, shade },
    { geometry: ball(r1, 14, 10), matrix: place(...to), color, shade },
  ];
}

const noShadow = (mesh) => { mesh.userData.castShadow = false; mesh.castShadow = false; return mesh; };

/** Free what a builder made for itself. */
function letGo(el) {
  el.getObject3D('mesh')?.traverse((o) => { if (o.isMesh && !o.userData.shared) o.geometry.dispose(); });
  el.removeObject3D('mesh');
}

/** A soft patch of light, white in the middle and nothing at the edge, drawn once. */
let softly = null;
function softTexture() {
  if (softly) return softly;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.8, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  softly = new THREE.CanvasTexture(canvas);
  softly.colorSpace = THREE.SRGBColorSpace;
  return softly;
}

/** The same, square: even nearly to the edge, for a space with straight sides. */
let squarely = null;
function boxTexture() {
  if (squarely) return squarely;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(128, 128);
  for (let i = 0; i < 128 * 128; i += 1) {
    const x = Math.min(i % 128, 127 - (i % 128)) / 26, up = Math.floor(i / 128);
    image.data.set([255, 255, 255, 255 * smooth(x) * (0.45 + 0.55 * smooth(up / 100))], i * 4);
  }
  ctx.putImageData(image, 0, 0);
  squarely = new THREE.CanvasTexture(canvas);
  squarely.colorSpace = THREE.SRGBColorSpace;
  return squarely;
}

/* ------------------------------------------------------------ the stand -- */

AFRAME.registerComponent('inonstand', {
  schema: {
    /** Half of how wide it is, half of how deep, and how high. */
    wide: { type: 'number', default: 1.7 },
    deep: { type: 'number', default: 0.8 },
    height: { type: 'number', default: 0.4 },
    top: { type: 'color', default: '#ffd9a3' },
    side: { type: 'color', default: '#f5bd72' },
    /** The round of light: how big, how high its middle is, and how far behind the stand's middle. */
    round: { type: 'number', default: 1.9 },
    roundY: { type: 'number', default: 1.4 },
    roundZ: { type: 'number', default: -1.4 },
    light: { type: 'color', default: '#ffffff' },
  },

  init() {
    const { wide, deep, height: h, top, side, round, roundY, roundZ, light } = this.data;
    const lip = 0.05;
    // Its outline, turned round: a straight side with a soft edge at the top.
    const edge = [[1, 0], [1, h - lip]];
    for (let i = 1; i <= 6; i += 1) edge.push([1 - lip * (1 - Math.cos((i / 6) * HALF)) * 0.8, h - lip + lip * Math.sin((i / 6) * HALF)]);
    const skirt = new THREE.LatheGeometry(edge.map(([r, y]) => new THREE.Vector2(r, y)), 72);
    const lid = new THREE.CircleGeometry(1 - lip * 0.8, 72);
    lid.rotateX(-HALF);
    const squash = { sx: wide, sz: deep };
    const group = new THREE.Group();
    const stand = new THREE.Mesh(mergeParts([
      { geometry: skirt, matrix: place(0, 0, 0, squash), color: side, shade: [0.86, 1.06] },
      { geometry: lid, matrix: place(0, h, 0, squash), color: top },
    ]), flatMaterial());
    noShadow(stand);
    const back = noShadow(new THREE.Mesh(new THREE.CircleGeometry(round, 96), new THREE.MeshBasicMaterial({ color: light, toneMapped: false })));
    back.position.set(0, roundY, roundZ);
    back.receiveShadow = false;
    back.userData.receiveShadow = false;
    group.add(stand, back);
    this.el.setObject3D('mesh', group);
  },
  remove() { letGo(this.el); },
});

/* ------------------------------------------------------------ the table -- */

/** A flat board with round corners, `h` thick, standing on y = 0. */
function board(w, d, h, r) {
  const x = w / 2, z = d / 2, soft = 0.014;
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -z); shape.lineTo(x - r, -z); shape.absarc(x - r, -z + r, r, -HALF, 0);
  shape.lineTo(x, z - r); shape.absarc(x - r, z - r, r, 0, HALF);
  shape.lineTo(-x + r, z); shape.absarc(-x + r, z - r, r, HALF, Math.PI);
  shape.lineTo(-x, -z + r); shape.absarc(-x + r, -z + r, r, Math.PI, Math.PI * 1.5);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: h - soft * 2, bevelEnabled: true, bevelThickness: soft, bevelSize: soft, bevelOffset: -soft, bevelSegments: 4, curveSegments: 10 });
  geometry.rotateX(-HALF);
  geometry.translate(0, soft, 0);
  return geometry;
}

AFRAME.registerComponent('inontable', {
  schema: {
    wide: { type: 'number', default: 1.06 },
    deep: { type: 'number', default: 0.52 },
    height: { type: 'number', default: 0.68 },
    thick: { type: 'number', default: 0.06 },
    top: { type: 'color', default: '#4fb286' },
    leg: { type: 'color', default: '#fffaf0' },
  },
  init() {
    const { wide, deep, height: h, thick, top, leg } = this.data;
    const parts = [{ geometry: board(wide, deep, thick, 0.09), matrix: place(0, h - thick, 0), color: top, shade: [0.84, 1.06] }];
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const x = sx * (wide / 2 - 0.07), z = sz * (deep / 2 - 0.07);
        parts.push({ geometry: new THREE.CylinderGeometry(0.036, 0.028, h - thick, 18), matrix: place(x, (h - thick) / 2, z), color: leg, shade: [0.86, 1.02] });
        parts.push({ geometry: new THREE.CylinderGeometry(0.034, 0.036, 0.045, 18), matrix: place(x, 0.0225, z), color: top });
      }
    }
    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), flatMaterial()));
  },
  remove() { letGo(this.el); },
});

/* -------------------------------------------------------------- the tub -- */

AFRAME.registerComponent('inontub', {
  schema: {
    /** How wide it is at the top (to its middle), and how high. It is a little narrower at its foot. */
    radius: { type: 'number', default: 0.34 },
    height: { type: 'number', default: 0.36 },
    color: { type: 'color', default: '#9b7fe0' },
  },
  init() {
    const { radius: r, height: h, color } = this.data;
    const foot = r * 0.84;
    const group = new THREE.Group();
    const side = () => new THREE.LatheGeometry([[foot, 0.03], [foot + (r - foot) * 0.5, h * 0.5], [r, h - 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 56);
    const rim = new THREE.TorusGeometry(r, 0.026, 14, 64);
    rim.rotateX(HALF);
    const base = new THREE.CylinderGeometry(foot + 0.012, foot + 0.02, 0.045, 56);
    const handles = [-1, 1].map((k) => ({ geometry: new THREE.TorusGeometry(0.06, 0.018, 10, 20, Math.PI), matrix: place(k * (r + 0.01), h - 0.02, 0, { rz: -k * HALF, ry: 0 }), color }));
    const solid = new THREE.Mesh(mergeParts([
      { geometry: rim, matrix: place(0, h - 0.02, 0), color, shade: [0.94, 1.08] },
      { geometry: base, matrix: place(0, 0.0225, 0), color, shade: [0.84, 1.0] },
      ...handles,
    ]), flatMaterial());
    // Clear sides: the far one is seen from inside, a good deal of colour; the near one is a thin tint, so what is in it is plain to see.
    const stuff = (which, opacity) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity, side: which, roughness: 0.35, metalness: 0, depthWrite: false });
    const far = noShadow(new THREE.Mesh(side(), stuff(THREE.BackSide, 0.5)));
    const near = noShadow(new THREE.Mesh(side(), stuff(THREE.FrontSide, 0.07)));
    far.renderOrder = 1;
    near.renderOrder = 5;
    group.add(solid, far, near);
    this.el.setObject3D('mesh', group);
  },
  remove() { letGo(this.el); },
});

/* ------------------------------------------------------------- the ball -- */

/** A ball of radius 1 about its middle: one colour, and one white band to see it roll by. */
function ballShape(color) {
  const band = new THREE.SphereGeometry(1.004, 40, 4, 0, Math.PI * 2, HALF - 0.13, 0.26);
  return mergeParts([
    { geometry: new THREE.SphereGeometry(1, 36, 26), color, shade: [0.8, 1.08] },
    { geometry: band, matrix: place(0, 0, 0, { rz: 0.55, rx: 0.5 }), color: '#fffaf0', shade: [0.95, 1.02] },
  ]);
}
let ballStuff = null;
const shinyBall = () => (ballStuff ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 }));

AFRAME.registerComponent('inonball', {
  schema: {
    radius: { type: 'number', default: 0.13 },
    color: { type: 'color', default: '#e53935' },
    /** Where its middle is. */
    way: { type: 'string', default: '' },
  },
  init() {
    this.outer = new THREE.Group();
    this.inner = new THREE.Mesh(ballShape(this.data.color), shinyBall());
    this.inner.scale.setScalar(this.data.radius);
    this.outer.add(this.inner);
    this.el.setObject3D('mesh', this.outer);
    this.read = readWay(this.data.way);
    this.now = {};
    this.tick();
  },
  tick() {
    if (!this.read || !this.el.object3D.visible) return;
    const now = along(this.read, playSeconds(), this.now);
    // The ball turns as it rolls, but it is always flattened straight down.
    const r = this.data.radius, wide = now.size / Math.sqrt(now.squash);
    this.outer.visible = now.size > 0.01;
    this.outer.position.set(now.x, now.y - r * now.size * (1 - now.squash), now.z);
    this.outer.scale.set(wide, now.size * now.squash, wide);
    this.inner.rotation.set(now.pitch * DEG, now.yaw * DEG, now.roll * DEG, 'ZXY');
  },
  remove() { letGo(this.el); },
});

/* ------------------------------------------------------------ the puppy -- */

/** His eyes and brows, from where his head turns. */
const EYE = [0.105, 0.135, 0.212];
const BROW = 0.232;

let shapes = null;
function pupShapes({ coat, cream, ear, collar }) {
  if (shapes) return shapes;
  const lit = [0.82, 1.06];
  const torso = [
    { geometry: ball(0.2, 24, 18), matrix: place(0, 0.5, 0, { sz: 1.45 }), color: coat, shade: lit },
    { geometry: ball(0.2, 22, 16), matrix: place(0, 0.51, 0.15), color: coat, shade: lit },
    { geometry: ball(0.205, 22, 16), matrix: place(0, 0.495, -0.17), color: coat, shade: lit },
    { geometry: ball(0.155, 20, 14), matrix: place(0, 0.475, 0.255, { sx: 0.88, sy: 1.12, sz: 0.62 }), color: cream, shade: [0.92, 1.04] },
    { geometry: ball(0.155, 18, 12), matrix: place(0, 0.375, 0.02, { sx: 0.8, sy: 0.5, sz: 1.6 }), color: cream, shade: [0.88, 1.0] },
    ...limb([0, 0.57, 0.19], [0, 0.755, 0.285], 0.135, 0.125, coat, lit),
    { geometry: new THREE.TorusGeometry(0.133, 0.028, 12, 30), matrix: place(0, 0.68, 0.247, { rx: -1.05 }), color: collar },
    { geometry: ball(0.036, 12, 8), matrix: place(0, 0.6, 0.372, { sz: 0.6 }), color: '#fff3d0' },
  ];
  const leg = (thigh) => mergeParts([
    { geometry: ball(thigh, 16, 12), matrix: place(0, -0.02, 0, { sx: 0.82, sy: 1.1 }), color: coat, shade: lit },
    { geometry: new THREE.CylinderGeometry(0.084, 0.076, 0.26, 16, 1, true), matrix: place(0, -0.18, 0), color: coat, shade: [0.86, 1.02] },
    { geometry: ball(0.096, 18, 12), matrix: place(0, -0.32, 0.03, { sy: 0.62, sz: 1.25 }), color: cream, shade: [0.9, 1.03] },
  ]);
  const head = [
    { geometry: ball(0.22, 28, 20), matrix: place(0, 0.105, 0.04, { sy: 0.95, sx: 1.04 }), color: coat, shade: [0.88, 1.07] },
    { geometry: ball(0.075, 16, 12), matrix: place(0, 0.19, 0.19, { sx: 0.5, sy: 1.2, sz: 0.7 }), color: cream },
    { geometry: ball(0.132, 24, 16), matrix: place(0, 0.035, 0.225, { sx: 1.05, sy: 0.62, sz: 1.12 }), color: cream, shade: [0.92, 1.05] },
    { geometry: ball(0.048, 16, 12), matrix: place(0, 0.07, 0.365, { sx: 1.2, sy: 0.84, sz: 0.8 }), color: '#2b1d17' },
    { geometry: ball(0.012, 8, 6), matrix: place(0.016, 0.094, 0.394), color: '#ffffff' },
    { geometry: ball(0.09, 14, 10), matrix: place(0, -0.018, 0.18, { sx: 0.95, sy: 0.5, sz: 1.3 }), color: '#8a2a36' },
    ...[-1, 1].map((k) => ({ geometry: ball(0.04, 12, 8), matrix: place(k * 0.165, 0.045, 0.165, { sz: 0.55, sy: 0.8 }), color: '#f5a48c' })),
  ];
  const eye = (side) => mergeParts([
    { geometry: ball(0.056, 20, 14), matrix: place(0, 0, 0, { sy: 1.12 }), color: '#ffffff', shade: [0.95, 1.0] },
    { geometry: ball(0.041, 16, 12), matrix: place(side * -0.002, 0, 0.026, { sy: 1.1 }), color: '#1b1612' },
    { geometry: ball(0.014, 8, 6), matrix: place(side * 0.008 + 0.01, 0.022, 0.06), color: '#ffffff' },
  ]);
  const tail1 = mergeParts(limb([0, 0, 0], [0, 0, -0.16], 0.05, 0.042, coat, lit));
  const tail2 = mergeParts([
    ...limb([0, 0, 0], [0, 0, -0.12], 0.042, 0.032, coat, lit),
    { geometry: ball(0.048, 12, 10), matrix: place(0, 0, -0.15, { sz: 1.25 }), color: cream, shade: [0.92, 1.04] },
  ]);
  const flap = (side) => mergeParts([{ geometry: ball(0.1, 18, 14), matrix: place(side * 0.03, -0.125, 0, { sx: 0.42, sy: 1.45, sz: 0.98 }), color: ear, shade: [0.84, 1.06] }]);
  const jaw = mergeParts([
    { geometry: ball(0.1, 18, 12), matrix: place(0, -0.04, 0.13, { sx: 0.92, sy: 0.4, sz: 1.3 }), color: cream, shade: [0.86, 1.0] },
    { geometry: ball(0.066, 14, 10), matrix: place(0, -0.008, 0.165, { sx: 0.95, sy: 0.3, sz: 1.45 }), color: '#f58a9b' },
  ]);
  shapes = {
    torso: mergeParts(torso), front: leg(0.095), hind: leg(0.125), head: mergeParts(head), tail1, tail2, jaw,
    eyes: { '-1': eye(-1), 1: eye(1) }, ears: { '-1': flap(-1), 1: flap(1) },
    brow: mergeParts(limb([-0.028, 0, 0], [0.028, 0, 0], 0.011, 0.011, '#7a4526')),
  };
  return shapes;
}

let wet = null;
const eyeStuff = () => (wet ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0 }));

const PARTS = ['walk', 'nod', 'look', 'tilt', 'jaw', 'ears', 'tail', 'wag', 'brow', 'eyes', 'bow', 'sit', 'lie', 'rear', 'paws', 'paw', 'hold'];
const partSchema = Object.fromEntries(PARTS.map((name) => [name, { type: 'string', default: '' }]));

AFRAME.registerComponent('inonpup', {
  /*
   * walk   how hard he is trotting (0–1): his legs keep pace with the ground
   * nod, look, tilt   degrees his nose is down, his head turned to his left, cocked
   * jaw    degrees his mouth is open
   * ears   1 pricked, 0 hanging, -1 drooping
   * tail, wag   degrees his tail is carried up; how hard it wags (0–1)
   * brow, eyes  brows up (1) or worried (-1); how wide his eyes are (0: shut, smiling)
   * bow, sit, lie, rear   chest down; sitting; lying; up on his hind legs
   * paws   degrees both front legs reach forward; paw: the front leg nearer the child
   * hold   the ball is in his mouth (0–1)
   */
  schema: {
    size: { type: 'number', default: 0.58 },
    coat: { type: 'color', default: '#eda34a' },
    cream: { type: 'color', default: '#fff0d6' },
    ear: { type: 'color', default: '#9a5c34' },
    collar: { type: 'color', default: '#2f9e8f' },
    ballColor: { type: 'color', default: '#e53935' },
    ballRadius: { type: 'number', default: 0.13 },
    stride: { type: 'number', default: 0.34 },
    way: { type: 'string', default: '' },
    ...partSchema,
  },

  init() {
    const d = this.data;
    const made = pupShapes(d);
    const outer = new THREE.Group(), root = new THREE.Group(), body = new THREE.Group();
    const scale = d.size / PUP.tall;
    root.scale.setScalar(scale);
    outer.add(root);
    root.add(body);
    const part = (geometry, parent, material = flatMaterial()) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData.shared = true;
      parent.add(mesh);
      return mesh;
    };
    const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.order = 'YXZ'; parent.add(g); return g; };
    part(made.torso, body);
    this.legs = [[0.112, PUP.front, 'front'], [-0.112, PUP.front, 'front'], [0.12, PUP.hind, 'hind'], [-0.12, PUP.hind, 'hind']].map(([x, z, shape]) => {
      const leg = joint(body, x, PUP.hip, z);
      part(made[shape], leg);
      return leg;
    });
    this.tail = joint(body, 0, 0.6, -0.32);
    part(made.tail1, this.tail);
    this.tail2 = joint(this.tail, 0, 0, -0.16);
    part(made.tail2, this.tail2);
    this.head = joint(body, ...PUP.neck);
    this.head.scale.setScalar(PUP.head);
    part(made.head, this.head);
    this.eyes = [1, -1].map((k) => { const eye = part(made.eyes[k], this.head, eyeStuff()); eye.position.set(k * EYE[0], EYE[1], EYE[2]); return eye; });
    this.brows = [1, -1].map((k) => { const brow = part(made.brow, this.head); brow.position.set(k * 0.102, BROW, 0.176); brow.rotation.y = k * 0.5; return brow; });
    this.ears = [1, -1].map((k) => { const ear = joint(this.head, k * 0.175, 0.24, 0); part(made.ears[k], ear); return ear; });
    this.jaw = joint(this.head, 0, -0.012, 0.06);
    part(made.jaw, this.jaw);
    // The ball in his mouth, where `mouthAt` says it is.
    this.held = new THREE.Mesh(ballShape(d.ballColor), shinyBall());
    this.held.scale.setScalar(d.ballRadius / (scale * PUP.head));
    this.held.position.set(0, PUP.mouth.y, PUP.mouth.z + d.ballRadius / (scale * PUP.head));
    this.head.add(this.held);
    this.root = root;
    this.body = body;
    this.el.setObject3D('mesh', outer);
    this.outer = outer;

    this.read = readWay(d.way);
    this.parts = Object.fromEntries(PARTS.map((name) => [name, keys(d[name])]));
    this.now = {};
    // How far he has gone along the ground, thirty times a second: his legs go by it.
    this.far = [0];
    const p = {}, end = this.read.times[this.read.times.length - 1];
    let was = null;
    for (let t = 0; t <= Math.min(end, 30); t += 1 / 30) {
      along(this.read, t, p);
      if (was) this.far.push(this.far[this.far.length - 1] + Math.hypot(p.x - was[0], p.z - was[1]) + Math.abs(p.yaw - was[2]) * DEG * 0.12);
      was = [p.x, p.z, p.yaw];
    }
    this.tick();
  },

  tick() {
    if (!this.read || !this.el.object3D.visible) return;
    const t = playSeconds(), now = lessonSeconds();
    const v = (name, rest) => valueAt(this.parts[name], t, rest);
    follow(this.outer, along(this.read, t, this.now));

    const at = clamp01((t * 30) / Math.max(1, this.far.length - 1)) * (this.far.length - 1), k = Math.floor(at);
    const gone = this.far[k] + ((this.far[k + 1] ?? this.far[k]) - this.far[k]) * (at - k);
    const beat = (gone / this.data.stride) * Math.PI * 2, walk = v('walk');
    const rear = v('rear'), sit = v('sit'), lie = v('lie');
    const pose = bodyPose({ bow: v('bow'), sit, lie, rear });
    const [, oy, oz] = onBody(pose, [0, 0, 0]);
    const bob = 0.02 * walk * Math.abs(Math.sin(beat));
    this.body.rotation.x = pose.tip;
    this.body.position.set(0, oy + bob, oz);

    // In the air his legs fly out, front ones forward and back ones back.
    const air = clamp01(this.now.air / 0.12) * (1 - rear);
    const paws = v('paws'), paw = v('paw');
    [0, Math.PI, Math.PI, 0].forEach((off, i) => {
      const leg = this.legs[i], front = i < 2;
      let world = 0.62 * walk * Math.sin(beat + off) * (1 - air) + air * (front ? -0.75 : 0.65);
      if (front) world -= paws * DEG + (i === 1 ? paw * DEG : 0);
      const stand = front ? THREE.MathUtils.lerp(pose.shoulderY / PUP.hip, 1, Math.max(rear, i === 1 ? clamp01(paw / 30) : 0)) : pose.hipY / PUP.hip;
      leg.rotation.x = world - pose.tip;
      leg.scale.y = Math.max(0.2, stand + bob / PUP.hip) * (1 - 0.14 * walk * Math.max(0, Math.cos(beat + off)));
      // Sitting, his hind feet come forward; lying, all four are tucked under him.
      if (!front) leg.position.z = PUP.hind + 0.06 * sit;
    });

    // His head does not tip with his body: it is held against it.
    this.head.rotation.set((v('nod') + 1.2 * Math.sin(now * 1.9)) * DEG - pose.tip, v('look') * DEG, v('tilt') * DEG);
    this.jaw.rotation.x = v('jaw') * DEG;
    const wide = v('eyes', 1), shut = now % 3.7 < 0.12 ? 0.1 : 1;
    this.eyes.forEach((eye) => eye.scale.set(1, Math.max(0.1, wide * shut), 1));
    const brow = v('brow');
    this.brows.forEach((one, i) => {
      one.rotation.z = (i ? 1 : -1) * (brow < 0 ? -0.45 * brow * -1 : 0.22);
      one.position.y = BROW + Math.max(0, brow) * 0.022;
    });
    const ears = v('ears'), flop = 0.12 * walk * Math.sin(beat * 2) + air * 0.55;
    this.ears.forEach((ear, i) => { ear.rotation.z = (i ? -1 : 1) * (0.2 + 0.75 * Math.max(0, ears) + 0.12 * Math.min(0, ears) + flop); });
    const wag = v('wag', 0.3), lift = v('tail', 40) * DEG;
    this.tail.rotation.set(lift - pose.tip * 0.6, wag * 0.65 * Math.sin(now * 14), 0);
    this.tail2.rotation.set(lift * 0.5, wag * 0.5 * Math.sin(now * 14 - 0.9), 0);
    this.held.visible = v('hold') > 0.5;
  },

  remove() { this.el.removeObject3D('mesh'); },
});

/* ------------------------------------------------------------- the word -- */

AFRAME.registerComponent('inonword', {
  schema: {
    char: { type: 'string', default: 'ON' },
    height: { type: 'number', default: 0.2 },
    depth: { type: 'number', default: 0.07 },
    color: { type: 'color', default: '#d3202a' },
    hindi: { type: 'string', default: '' },
    /** What the Hindi is written in. */
    pen: { type: 'color', default: '#d3202a' },
    hindiHeight: { type: 'number', default: 0.17 },
    /** Where the Hindi's foot is, from the foot of the word. */
    hindiX: { type: 'number', default: 0 },
    hindiY: { type: 'number', default: -0.18 },
    /** The second it pops up (below 0: it is there from the start), and the seconds it hops and lights because it is being said. */
    from: { type: 'number', default: -1 },
    says: { type: 'string', default: '' },
    /** Metres it is pushed up: "second value, …". */
    lift: { type: 'string', default: '' },
  },
  init() {
    const { char, height, depth, color, hindi, hindiHeight, hindiX, hindiY, pen, says, lift } = this.data;
    const add = (build, params, position) => {
      const el = document.createElement('a-entity');
      el.setAttribute(build, params);
      el.setAttribute('position', position);
      this.el.appendChild(el);
      return el;
    };
    this.word = add('letter3d', { char, height, depth, color, drop: 0, float: false, shadow: false, spacing: 0.07 }, { x: 0, y: 0, z: 0 });
    if (hindi) this.card = add('glyph', { char: hindi, height: hindiHeight, bare: true, ink: pen }, { x: hindiX, y: hindiY, z: 0.02 });
    this.says = String(says).split(',').map(Number).filter(Number.isFinite);
    this.lift = keys(lift);
    this.home = this.el.object3D.position.y;
  },
  tick() {
    if (!this.el.object3D.visible) return;
    const t = playSeconds(), { from } = this.data;
    const since = t - from;
    const grown = from < 0 ? 1 : since <= 0 ? 0 : since < 0.16 ? 1.12 * smooth(since / 0.16) : 1.12 - 0.12 * smooth((since - 0.16) / 0.22);
    let hop = 0, lit = 0;
    for (const s of this.says) {
      const u = (t - s) / 0.5;
      if (u > 0 && u < 1) hop = Math.max(hop, Math.sin(u * Math.PI));
      lit = Math.max(lit, smooth((t - s) / 0.12) * (1 - smooth((t - s - 0.9) / 0.5)));
    }
    const letters = this.word.object3D;
    letters.visible = grown > 0.01;
    letters.scale.setScalar(Math.max(0.001, grown * (1 + 0.1 * hop)));
    letters.position.y = 0.035 * hop;
    if (this.card) {
      this.card.object3D.visible = grown > 0.01;
      this.card.object3D.scale.setScalar(Math.max(0.001, grown));
    }
    const made = this.word.components.letter3d;
    // Its own halo is a pale smear on a pale page: the light on the place does that work.
    if (made?.glow) made.glow.visible = false;
    // Nor does it throw a shadow: the word's shadow fell across the ball it hangs over.
    if (made?.mesh) { made.mesh.castShadow = false; made.mesh.userData.castShadow = false; }
    if (made) made.wantLit = lit > 0.4 || (from >= 0 && since > 0 && since < 1.2);
    this.el.object3D.position.y = this.home + valueAt(this.lift, t, 0);
  },
});

/* ------------------------------------------------------------- the glow -- */

AFRAME.registerComponent('inonglow', {
  schema: {
    /** Which place: `top`, `under` or `tub`, and its size in metres. Its own place is the middle of it, on the ground or the table's top. */
    kind: { type: 'string', default: 'top' },
    wide: { type: 'number', default: 1 },
    deep: { type: 'number', default: 0.5 },
    high: { type: 'number', default: 0.5 },
    color: { type: 'color', default: '#ffd95e' },
    /** How strongly it shines: "second value, …". */
    shine: { type: 'string', default: '' },
  },
  init() {
    const { kind, wide, deep, high, color } = this.data;
    const group = new THREE.Group();
    this.stuff = [];
    // Drawn before anything else that is clear: the Hindi's see-through page would otherwise cut a square out of it.
    const light = (geometry, strength, map = softTexture(), order = -1) => {
      const material = new THREE.MeshBasicMaterial({ color, map, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
      const mesh = noShadow(new THREE.Mesh(geometry, material));
      mesh.userData.receiveShadow = false;
      mesh.renderOrder = order;
      this.stuff.push([material, strength]);
      group.add(mesh);
      return mesh;
    };
    const flat = (w, d) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-HALF); return g; };
    if (kind === 'top') {
      // The board itself, and a soft light standing up off it, behind the ball.
      light(board(wide + 0.006, deep + 0.006, 0.066, 0.09), 0.62, null).position.y = -0.063;
      light(new THREE.PlaneGeometry(wide * 1.35, high * 2), 0.75).position.set(0, 0.0, -deep / 2 - 0.02);
    } else if (kind === 'under') {
      // The far end of the space, wide enough to fill it as the child sees it: from the child's seat the back of the space is off to the side.
      const { x, z } = this.el.object3D.position, back = z - deep / 2, front = z + deep / 2;
      const left = ((x - wide / 2) * back) / front, right = x + wide / 2;
      light(new THREE.PlaneGeometry(right - left, high), 0.7, boxTexture()).position.set((left + right) / 2 - x, high / 2, -deep / 2);
      light(flat(wide, deep * 1.5), 0.95).position.y = 0.006;
    } else {
      light(new THREE.PlaneGeometry(wide * 1.9, high * 2.6), 0.85).position.set(0, high * 0.75, -deep / 2 - 0.05);
      const floor = new THREE.CircleGeometry(wide * 0.42, 40);
      floor.rotateX(-HALF);
      light(floor, 0.35, null).position.y = 0.05;
    }
    this.group = group;
    this.el.setObject3D('mesh', group);
    this.shine = keys(this.data.shine);
    this.tick();
  },
  tick() {
    if (!this.stuff || !this.el.object3D.visible) return;
    const k = valueAt(this.shine, playSeconds(), 0) * (0.93 + 0.07 * Math.sin(lessonSeconds() * 3));
    this.group.visible = k > 0.01;
    for (const [material, strength] of this.stuff) material.opacity = strength * k;
  },
  remove() { for (const [material] of this.stuff ?? []) material.dispose(); letGo(this.el); },
});
