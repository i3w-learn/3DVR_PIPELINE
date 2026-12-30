/**
 * The road safety lesson, alive: five small pieces of a street that stand
 * on a plain page one at a time, and what happens on them.
 *
 *   the street    one lane from right to left, a brick footpath on each side
 *   the crossing  a short road that runs away from the child, with a zebra
 *                 crossing over it and a car waiting behind its stop line
 *   the lookout   the kerb close up, the two on it face to face with the
 *                 child, the zebra crossing in front of their feet
 *   the podium    a round stand for the traffic light by itself
 *   the kerb      the edge of a road close up, the footpath behind it
 *
 * and on them the traffic light (with two eyes over its lamps: shut at red,
 * one peeping at yellow, wide open at green), the red car and the yellow
 * taxi that stop at red and go at green, each with a smiling driver at its
 * pale windows, and the mother and her daughter, who look right and left
 * and cross hand in hand; and the mother again, who puts her helmet on
 * before she rides her scooter.
 *
 * What happens in each step is written in road-plan.js (`STEPS`), and this
 * only plays it. Every frame asks "it is second 2.3 of step 5: where is the
 * car, what does the light show?" (lesson-seconds.js), so thirty headsets
 * see the same car stop at the same moment, the teacher's Pause holds the
 * road still, and a step opened while paused shows its first moment.
 *
 * The street, the light and the scooter are built here, not fetched: the
 * lamps have to change colour when the lesson says, a ripple has to run
 * over the bars of the crossing, the scooter has to be one clean red with
 * grips where her hands can hold them and wheels that turn, and nothing may
 * stand here that is not the lesson. The two cars are models the transport
 * lessons use (the car painted red), their dark glass made pale so the
 * driver is seen; the people are the school's (schoollife.js) and walk the
 * school's walk (people-moves.js).
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, lookAt, stand, walk, wave } from './people-moves.js';
import { AT, between, graspAt, plant, still, strike } from './people-rig.js';
import { gazeAt, reachTo, smooth } from './roomfolk.js';
import { fetchModels, person } from './schoollife.js';
import { along, route } from './school-plan.js';
import {
  ACROSS, BASE, BRAKE, CROSS, EYES, FOLK, HELMET, KERBSIDE, LAMPS, LIGHT, LIGHT_AT, LOOKOUT, PODIUM, PULL, ROAD_Y, SPEED, STEPS, VEHICLES, WALKER,
  lampUp, lightAt, litSince, waitAt,
} from './road-plan.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

/** What the street is made of. */
const COLOURS = {
  road: '#7d858e',
  paint: '#f6f4ec',
  kerb: '#efe7d6',
  slab: '#c07f55',
  grass: '#8ccb6c',
  grassSide: '#79b45c',
  stand: '#f3e3c7',
  standSide: '#e7a583',
};

/** How big a lamp is, and how far open the light's two eyes are at each colour (the child's left, then right). */
const LAMP_R = 0.15;
const EYE_OPEN = { red: [0.1, 0.1], yellow: [0.1, 0.72], green: [1, 1], none: [1, 1] };

const LIT = { red: '#ff3324', yellow: '#ffbf00', green: '#19cf57' };
const DARK = { red: '#5c2622', yellow: '#5c4a1e', green: '#1f4d30' };
const GLOW = { red: 0.95, yellow: 0.9, green: 0.8 };

/**
 * The scooter, in its own metres (nose along +z, the ground at 0): the top
 * of the seat and where she sits on it, the floorboard her feet rest on,
 * and the grips. It is built round her: her arms are short, so the grips
 * are near, over her knees.
 */
const SCOOTER = { seat: { y: 0.8, z: -0.2 }, foot: { y: 0.3, z: 0.1 }, grip: { x: 0.26, y: 1.06, z: 0.1 }, rear: -0.52, front: 0.62 };

const spot = [0, 0, 0, 0, 0];
const v = new THREE.Vector3();
const TAU = Math.PI * 2;

/** 1 inside a stretch of time and 0 outside it, with soft ends. */
const during = (t, from, to, soft = 0.4) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** A single rise and fall over 0 to 1. */
const bump = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI));
/** From one facing to another, the short way round. */
const turned = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/** A box of one colour, by its middle. */
const box = (w, h, d, x, y, z, color) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z), color });

/** A soft round glow: for a lit lamp, and for the hands that hold. */
function glowPicture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  const soft = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  soft.addColorStop(0, 'rgba(255,255,255,0.95)');
  soft.addColorStop(0.3, 'rgba(255,255,255,0.55)');
  soft.addColorStop(0.65, 'rgba(255,255,255,0.16)');
  soft.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = soft;
  c.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Warm paving squares, a metre and a fifth of them to a picture. */
function pavingPicture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  c.fillStyle = '#f1dcc0';
  c.fillRect(0, 0, 256, 256);
  const tiles = ['#cf7647', '#c4693b', '#d98558', '#cb7142'];
  for (let i = 0; i < 4; i += 1) {
    for (let j = 0; j < 4; j += 1) {
      c.fillStyle = tiles[(i * 3 + j * 5 + ((i + j) % 2)) % tiles.length];
      c.fillRect(i * 64 + 3, j * 64 + 3, 58, 58);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** A box with rounded corners, standing on y = 0, its middle at z = 0. */
function roundedBox(w, h, r, deep) {
  const s = new THREE.Shape();
  const x = -w / 2;
  s.moveTo(x + r, 0);
  s.lineTo(x + w - r, 0);
  s.quadraticCurveTo(x + w, 0, x + w, r);
  s.lineTo(x + w, h - r);
  s.quadraticCurveTo(x + w, h, x + w - r, h);
  s.lineTo(x + r, h);
  s.quadraticCurveTo(x, h, x, h - r);
  s.lineTo(x, r);
  s.quadraticCurveTo(x, 0, x + r, 0);
  const geometry = new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2, curveSegments: 10 });
  geometry.translate(0, 0, -deep / 2);
  return geometry;
}

/** How far a vehicle is from where it waits, `t` seconds into a step. Positive is still to come; negative is gone on. */
function behind(item, t) {
  if (item.arrive !== undefined) {
    const brakeFor = SPEED / BRAKE;
    const begins = item.arrive - brakeFor;
    if (t >= item.arrive) return 0;
    if (t >= begins) return 0.5 * BRAKE * (item.arrive - t) ** 2;
    return 0.5 * BRAKE * brakeFor ** 2 + SPEED * (begins - t);
  }
  if (item.go !== undefined) {
    const gone = t - item.go;
    if (gone <= 0) return 0;
    const upTo = SPEED / PULL;
    return -(gone < upTo ? 0.5 * PULL * gone * gone : 0.5 * PULL * upTo * upTo + SPEED * (gone - upTo));
  }
  return 0;
}

/** Light lying on a road: full across its middle, soft at its edge. */
function poolPicture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  const soft = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  soft.addColorStop(0, 'rgba(255,255,255,1)');
  soft.addColorStop(0.4, 'rgba(255,255,255,0.85)');
  soft.addColorStop(0.75, 'rgba(255,255,255,0.3)');
  soft.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = soft;
  c.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Several shapes as one, each put in its place: [shape, where]. For things of one colour that shine a little, as paint does. */
function fused(parts) {
  const made = parts.map(([geometry, matrix]) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (g !== geometry) geometry.dispose();
    if (matrix) g.applyMatrix4(matrix);
    return g;
  });
  const total = made.reduce((sum, g) => sum + g.getAttribute('position').count, 0);
  const position = new Float32Array(total * 3), normal = new Float32Array(total * 3);
  let offset = 0;
  for (const g of made) {
    position.set(g.getAttribute('position').array, offset);
    normal.set(g.getAttribute('normal').array, offset);
    offset += g.getAttribute('position').count * 3;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  out.computeBoundingSphere();
  return out;
}

/** A round bar from one point to another, as [shape, where] for `fused`. */
function tube(from, to, r, sides = 12) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const way = b.clone().sub(a), long = way.length();
  return [new THREE.CylinderGeometry(r, r, long, sides), new THREE.Matrix4().compose(a.add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()), new THREE.Vector3(1, 1, 1))];
}

const ball = (across = 22, down = 14) => new THREE.SphereGeometry(1, across, down);

/**
 * The scooter: one clean red, no stand, a dark seat, and two wheels that
 * turn (`userData.wheels`). Its nose is along +z, the ground at 0.
 */
function scooterModel() {
  const R = VEHICLES.scooter.wheel, { rear, front, grip, seat } = SCOOTER;
  const group = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: '#e0281d', roughness: 0.28, metalness: 0.05 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2d2a2c', roughness: 0.62, metalness: 0.05 });
  const steel = new THREE.MeshStandardMaterial({ color: '#d5dbe0', roughness: 0.3, metalness: 0.45 });
  const lean = -0.14;

  const body = new THREE.Mesh(fused([
    // The floorboard, and the box under the seat that joins it to the back.
    [new THREE.BoxGeometry(0.36, 0.06, 0.52), place(0, 0.27, 0.08)],
    [roundedBox(0.3, 0.5, 0.07, 0.34), place(0, 0.22, -0.2)],
    // The round back, over the back wheel.
    [ball(), place(0, 0.54, rear + 0.07, { sx: 0.2, sy: 0.22, sz: 0.34 })],
    // The shield in front of her knees, leaning back, and the swell down the front of it.
    [roundedBox(0.44, 0.74, 0.13, 0.04), place(0, 0.25, 0.33, { rx: lean })],
    [ball(), place(0, 0.63, 0.3, { sx: 0.1, sy: 0.3, sz: 0.075, rx: lean })],
    // The stem up to the handlebar, and the cowl the lamp is in.
    tube([0, 0.9, 0.25], [0, 1.05, 0.14], 0.05),
    [ball(), place(0, grip.y, grip.z + 0.03, { sx: 0.15, sy: 0.07, sz: 0.11 })],
    // The mudguard over the front wheel.
    [new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI * 0.56), place(0, R + 0.01, front, { sx: 0.085, sy: 0.27, sz: 0.28 })],
  ]), red);

  const trim = new THREE.Mesh(fused([
    // The seat.
    [roundedBox(0.7, 0.12, 0.055, 0.28), place(0, seat.y - 0.12, -0.34, { ry: Math.PI / 2 })],
    // The two grips, a mat on the floorboard, and a strip under it.
    ...[-1, 1].map((s) => [new THREE.CylinderGeometry(0.025, 0.025, 0.12, 12), place(s * grip.x, grip.y, grip.z, { rz: Math.PI / 2 })]),
    [new THREE.BoxGeometry(0.3, 0.012, 0.4), place(0, 0.306, 0.07)],
    [new THREE.BoxGeometry(0.2, 0.06, 0.62), place(0, 0.22, 0.02)],
  ]), dark);

  const bright = new THREE.Mesh(fused([
    // The handlebar, the two legs of the fork, and the ring round the lamp.
    [new THREE.CylinderGeometry(0.016, 0.016, 0.44, 10), place(0, grip.y, grip.z, { rz: Math.PI / 2 })],
    ...[-1, 1].map((s) => tube([s * 0.075, 0.64, 0.36], [s * 0.075, R, front], 0.018, 8)),
    [new THREE.TorusGeometry(0.062, 0.012, 8, 24), place(0, grip.y, grip.z + 0.14)],
  ]), steel);

  const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.058, 24), new THREE.MeshBasicMaterial({ color: '#fff4c9' }));
  lamp.position.set(0, grip.y, grip.z + 0.146);
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: '#b3201a' }));
  tail.scale.set(1.3, 0.8, 0.5);
  tail.position.set(0, 0.6, rear - 0.255);

  // A wheel: a fat tyre, a pale hub, and five dark bolts so that it is seen to turn.
  const wheel = mergeParts([
    { geometry: new THREE.TorusGeometry(R - 0.068, 0.068, 12, 28).rotateY(Math.PI / 2), color: '#23252b' },
    { geometry: new THREE.CylinderGeometry(R - 0.105, R - 0.105, 0.11, 20).rotateZ(Math.PI / 2), color: '#d9dee2' },
    ...[0, 1, 2, 3, 4].map((i) => ({ geometry: new THREE.CylinderGeometry(0.02, 0.02, 0.125, 8).rotateZ(Math.PI / 2), matrix: place(0, 0.055 * Math.cos((i * TAU) / 5), 0.055 * Math.sin((i * TAU) / 5)), color: '#5c646d' })),
  ]);
  const wheels = [rear, front].map((z) => {
    const one = new THREE.Mesh(wheel, flatMaterial());
    one.position.set(0, R, z);
    return one;
  });

  group.add(body, trim, bright, lamp, tail, ...wheels);
  group.traverse((object) => { if (object.isMesh) object.userData.own = true; });
  group.userData.wheels = wheels;
  return group;
}

/**
 * A driver, to sit behind a windscreen: a round head with dark hair, two
 * eyes, pink cheeks and a smile, on a pair of shoulders. The face looks
 * along +z; the head turns by itself (`head`), `r` is how big it is.
 */
function driverBust(r, shirt) {
  const skin = '#cf9668', hair = '#2a1b14';
  const round = (sx, sy, sz, x, y, z, color, shade) => ({ geometry: ball(14, 10), matrix: place(x, y, z, { sx, sy, sz }), color, shade });
  const face = [
    round(r * 0.9, r, r * 0.9, 0, 0, 0, skin, [0.92, 1.04]),
    // Hair: a bigger ball a little behind and above, so it shows as a rim round the top of the face.
    round(r * 0.97, r * 0.98, r * 0.95, 0, r * 0.17, -r * 0.2, hair, [0.9, 1.1]),
    // The smile: the lower half of a ring.
    { geometry: new THREE.TorusGeometry(r * 0.3, r * 0.055, 5, 12, Math.PI), matrix: place(0, -r * 0.2, r * 0.86, { rz: Math.PI }), color: '#8c2b25' },
  ];
  for (const side of [-1, 1]) {
    face.push(round(r * 0.09, r * 0.13, r * 0.05, side * r * 0.33, r * 0.12, r * 0.84, '#1d1410'));
    face.push(round(r * 0.16, r * 0.12, r * 0.05, side * r * 0.52, -r * 0.2, r * 0.72, '#f08f86'));
  }
  const group = new THREE.Group();
  const head = new THREE.Mesh(mergeParts(face), flatMaterial());
  const body = new THREE.Mesh(mergeParts([
    { geometry: new THREE.CylinderGeometry(r * 0.7, r * 1.3, r * 1.8, 14), matrix: place(0, -r * 1.8, -r * 0.05), color: shirt, shade: [0.85, 1.05] },
  ]), flatMaterial());
  for (const mesh of [head, body]) { mesh.userData.own = true; mesh.userData.castShadow = false; }
  group.add(body, head);
  return { group, head };
}

/** The walking figure on the little lamp: white on nothing, to be lit green. It walks to the right, as the two do. */
function walkerPicture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  c.translate(128, 0);
  c.scale(-1, 1);
  c.strokeStyle = c.fillStyle = '#ffffff';
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  c.arc(66, 20, 13, 0, TAU);
  c.fill();
  const line = (wide, ...points) => {
    c.lineWidth = wide;
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.stroke();
  };
  line(17, 64, 44, 61, 76);
  // The legs in a stride, a foot on each; the arms swinging the other way.
  line(13, 61, 76, 80, 98, 82, 118, 94, 119);
  line(13, 61, 76, 46, 98, 30, 114, 22, 108);
  line(11, 64, 46, 86, 62, 96, 54);
  line(11, 64, 46, 44, 62, 36, 74);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

AFRAME.registerComponent('roadlife', {
  schema: {},

  init() {
    const root = (this.root = new THREE.Group());
    this.glow = glowPicture();
    this.sets = { across: this.strip(), crossing: this.crossing(), lookout: this.lookout(), podium: this.podium(), kerb: this.kerbside() };
    for (const set of Object.values(this.sets)) root.add(set);
    this.light(root);
    this.handGlow = this.halo('#ffd76a', 0.9);
    this.spark = this.halo('#fff2a8', 0.5);
    root.add(this.handGlow, this.spark);
    this.el.setObject3D('life', root);

    this.models = { scooter: scooterModel() };
    this.pool = {};
    this.shown = [];
    this.step = 0;
    this.routes = new Map();
    this.fetchVehicles();
    fetchModels(this.el.sceneEl, ['woman', 'girl']).then((people) => {
      if (this.left) return;
      this.mother = person(people, { kind: 'woman', height: FOLK.mother, own: {}, wear: { top: '#e84a6f', bottom: '#7b4bb3' }, skin: '#a87048' }, true);
      this.girl = person(people, { kind: 'girl', height: FOLK.girl, tone: 2, own: FOLK.wear.girl }, true);
      // The same mother, once more: for the scooter.
      this.rider = person(people, { kind: 'woman', height: FOLK.mother, own: {}, wear: { top: '#e84a6f', bottom: '#7b4bb3' }, skin: '#a87048' }, true);
      this.smile(this.mother, this.rider);
      this.gaits = { mother: gaitOf(this.mother, { bounce: 0.1 }), girl: gaitOf(this.girl, { bounce: 0.55 }) };
      this.helmet(this.rider);
      for (const figure of [this.mother, this.girl]) {
        root.add(figure.mesh);
        figure.mesh.visible = false;
      }
      this.step = 0;
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    for (const figure of [this.mother, this.girl, this.rider]) figure?.free();
    this.smiling?.dispose();
    this.root.traverse((object) => {
      if (object.isMesh && !object.isSkinnedMesh && object.userData.own) object.geometry.dispose();
    });
    this.glow.dispose();
    this.roadLight?.dispose();
    this.walking?.dispose();
    this.paving?.map?.dispose();
    this.paving?.dispose();
    this.el.removeObject3D('life');
  },

  /**
   * The woman the model was made from was not smiling, and a model has no
   * muscles in its face to smile with. What can be done is done: the points
   * of skin at the two corners of her mouth are moved up and out a little,
   * and the picture of her lips goes with them. It is done to a copy of the
   * skin that is hers alone, so no other lesson's teacher is changed.
   */
  smile(...figures) {
    const [first] = figures;
    if (first.drawn) return;
    const skin = (this.smiling = first.mesh.geometry.clone());
    const at = skin.getAttribute('position');
    const k = first.template.size.h;
    // In parts of her height: where a corner is, how far round it is moved, and how far it goes.
    const pull = (cx, cy, r, dx, dy, dz) => {
      for (let i = 0; i < at.count; i += 1) {
        const x = at.getX(i) / k, y = at.getY(i) / k, z = at.getZ(i) / k;
        if (z < 0.02 || y < 0.865) continue;
        const w = Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r));
        if (w > 0.03) at.setXYZ(i, (x + dx * w) * k, (y + dy * w) * k, (z + dz * w) * k);
      }
    };
    for (const s of [-1, 1]) pull(s * 0.0189 - 0.0013, 0.8967, 0.0086, s * 0.0026, 0.0058, -0.002);
    at.needsUpdate = true;
    // In the model's picture her chin and jaw are nearly black, and looked like a beard: they are drawn lighter.
    const tint = new Float32Array(at.count * 3).fill(1);
    for (let i = 0; i < at.count; i += 1) {
      const x = at.getX(i) / k, y = at.getY(i) / k, z = at.getZ(i) / k;
      const w = z < 0.0 ? 0 : Math.exp(-((x / 0.05) ** 4) - (((y - 0.878) / 0.02) ** 4));
      tint[i * 3] += 1.1 * w; tint[i * 3 + 1] += 1.0 * w; tint[i * 3 + 2] += 0.9 * w;
    }
    skin.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    for (const figure of figures) { figure.mesh.geometry = skin; figure.mesh.material.vertexColors = true; }
  },

  /** One mesh of many coloured boxes. */
  solid(parts, shadow = true) {
    const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
    mesh.userData.own = true;
    mesh.userData.castShadow = shadow;
    return mesh;
  },

  /** A stretch of brick paving lying on a footpath: `w` along x, `d` along z. */
  paved(w, d, x, z) {
    this.paving ??= new THREE.MeshStandardMaterial({ map: pavingPicture(), roughness: 0.95, metalness: 0, emissive: '#ffcf8f', emissiveIntensity: 0 });
    this.paving.emissiveMap = this.paving.map;
    const geometry = new THREE.PlaneGeometry(w, d);
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * (w / 1.2), uv.getY(i) * (d / 1.2));
    geometry.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, this.paving);
    mesh.position.set(x, BASE + 0.004, z);
    mesh.userData.own = true;
    mesh.userData.castShadow = false;
    return mesh;
  },

  /** The street: one lane across the view, a brick footpath on each side of it, a green verge behind. */
  strip() {
    const A = ACROSS, long = A.half * 2;
    const set = new THREE.Group();
    const parts = [
      box(long, BASE, A.front - A.kerb, 0, BASE / 2, (A.front + A.kerb) / 2, COLOURS.slab),
      box(long, ROAD_Y, A.kerb - A.far, 0, ROAD_Y / 2, (A.kerb + A.far) / 2, COLOURS.road),
      box(long, BASE, A.far - A.path, 0, BASE / 2, (A.far + A.path) / 2, COLOURS.slab),
      box(long, BASE, A.path - A.back, 0, BASE / 2, (A.path + A.back) / 2, COLOURS.grassSide),
      box(long, 0.01, A.path - A.back, 0, BASE + 0.005, (A.path + A.back) / 2, COLOURS.grass),
      // The kerb stones, and the white lines along the road's edges.
      box(long, 0.014, 0.17, 0, BASE + 0.007, A.kerb + 0.085, COLOURS.kerb),
      box(long, 0.014, 0.17, 0, BASE + 0.007, A.far - 0.085, COLOURS.kerb),
      box(long, 0.008, 0.08, 0, ROAD_Y + 0.004, A.kerb - 0.17, COLOURS.paint),
      box(long, 0.008, 0.08, 0, ROAD_Y + 0.004, A.far + 0.17, COLOURS.paint),
    ];
    set.add(this.solid(parts, false));
    set.add(this.paved(long, A.front - A.kerb - 0.17, 0, (A.front + A.kerb + 0.17) / 2));
    set.add(this.paved(long, A.far - A.path - 0.17, 0, (A.far + A.path - 0.17) / 2));
    // The line the traffic waits behind: only there when the light is.
    this.stopLine = this.solid([box(0.26, 0.008, A.kerb - A.far - 0.5, A.stop, ROAD_Y + 0.004, A.lane.z, COLOURS.paint)], false);
    set.add(this.stopLine);
    set.visible = false;
    return set;
  },

  /**
   * The crossing: a road that runs away from the child, a brick footpath on
   * each side of it as far back as the stop line and a green verge beyond,
   * the white bars, the stop line behind them, and the little lamp for
   * people on foot.
   */
  crossing() {
    const C = CROSS, deep = C.front - C.back, z = (C.front + C.back) / 2;
    const set = new THREE.Group();
    const side = C.out - C.half;
    const near = C.front - C.verge, far = C.verge - C.back;
    const parts = [box(C.half * 2, ROAD_Y, deep, C.x, ROAD_Y / 2, z, COLOURS.road)];
    for (const s of [-1, 1]) {
      const x = C.x + s * (C.half + side / 2);
      parts.push(
        box(side, BASE, near, x, BASE / 2, C.front - near / 2, COLOURS.slab),
        box(side, BASE, far, x, BASE / 2, C.verge - far / 2, COLOURS.grassSide),
        box(side - 0.17, 0.01, far, x + s * 0.085, BASE + 0.005, C.verge - far / 2, COLOURS.grass),
        box(0.17, 0.014, deep, C.x + s * (C.half + 0.085), BASE + 0.007, z, COLOURS.kerb),
        // The white line along each edge of the road, beyond the crossing.
        box(0.09, 0.008, C.bars.to - 0.25 - C.back, C.x + s * (C.half - 0.2), ROAD_Y + 0.004, (C.bars.to - 0.25 + C.back) / 2, COLOURS.paint),
      );
      set.add(this.paved(side - 0.17, near, x + s * 0.085, C.front - near / 2));
    }
    parts.push(box(C.half * 2 - 0.7, 0.008, 0.24, C.x, ROAD_Y + 0.004, C.stop - 0.12, COLOURS.paint));
    set.add(this.solid(parts, false));

    // The bars, each its own: a ripple runs over them, one after another, when the crossing is named.
    const { from, to, wide, gap, count } = C.bars;
    const first = C.x - ((count - 1) * (wide + gap)) / 2;
    this.bars = [];
    for (let i = 0; i < count; i += 1) {
      const white = new THREE.MeshStandardMaterial({ color: '#fbfaf5', roughness: 0.8, metalness: 0, emissive: '#fff6d8', emissiveIntensity: 0.06 });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(wide, 0.012, from - to), white);
      bar.position.set(first + i * (wide + gap), ROAD_Y + 0.008, (from + to) / 2);
      bar.userData.own = true;
      bar.userData.castShadow = false;
      set.add(bar);
      this.bars.push(bar);
    }
    set.add(this.walker());
    set.visible = false;
    return set;
  },

  /**
   * The little lamp for people on foot: a box on a short foot by the kerb
   * the two set off from, no higher than the girl's chin so that it is never
   * behind a face. A walking figure on it lights green when they may go, and
   * over the figure are two eyes, as the big light has: shut until then.
   */
  walker() {
    const W = WALKER, up = W.top - W.tall - BASE;
    const lamp = new THREE.Group();
    const grey = new THREE.MeshStandardMaterial({ color: '#97a4b1', roughness: 0.55, metalness: 0.1 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, up + 0.05, 14).translate(0, (up + 0.05) / 2, 0), grey);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.05, 22).translate(0, 0.025, 0), grey);
    const board = new THREE.Mesh(roundedBox(W.wide + 0.09, W.tall + 0.09, 0.11, 0.03).translate(0, up - 0.045, -0.075), new THREE.MeshStandardMaterial({ color: '#ffc531', roughness: 0.6, metalness: 0 }));
    const body = new THREE.Mesh(roundedBox(W.wide, W.tall, 0.09, 0.13).translate(0, up, 0), new THREE.MeshStandardMaterial({ color: '#27313d', roughness: 0.5, metalness: 0.05 }));
    this.walking = walkerPicture();
    const size = W.wide * 0.9;
    const figure = (this.walkerFigure = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: this.walking, color: '#5b7567', transparent: true })));
    figure.position.set(0, up + size / 2 + 0.02, 0.088);
    this.walkerGlow = this.halo('#52f08a', W.wide * 1.5);
    this.walkerGlow.position.set(0, up + size / 2 + 0.02, 0.086);
    const white = new THREE.MeshBasicMaterial({ color: '#fbfaf3' });
    const black = new THREE.MeshBasicMaterial({ color: '#1b222b' });
    const r = W.wide * 0.135;
    this.walkerEyes = [-1, 1].map((side) => {
      const eye = new THREE.Group();
      const pupil = new THREE.Mesh(new THREE.CircleGeometry(r * 0.52, 16), black);
      pupil.position.set(0, -r * 0.12, 0.002);
      eye.add(new THREE.Mesh(new THREE.CircleGeometry(r, 22), white), pupil);
      eye.position.set(side * r * 1.45, up + W.tall - r * 1.5, 0.088);
      return eye;
    });
    lamp.add(post, foot, board, body, this.walkerGlow, figure, ...this.walkerEyes);
    lamp.traverse((object) => {
      if (object.isMesh) { object.userData.own = true; object.userData.receiveShadow = false; }
    });
    this.walkerLamp = lamp;
    lamp.position.set(W.x, BASE, W.z);
    lamp.rotation.y = Math.atan2(-W.x, -W.z);
    return lamp;
  },

  /**
   * The kerb close up: the footpath right across the view, the road in
   * front of it, the white bars of the crossing from the kerb toward the
   * child, and a soft light lying on the road at each side, lit
   * when that is the side being looked at.
   */
  lookout() {
    const L = LOOKOUT, long = L.wide * 2;
    const set = new THREE.Group();
    const parts = [
      box(long, ROAD_Y, L.near - L.front, 0, ROAD_Y / 2, (L.near + L.front) / 2, COLOURS.road),
      box(long, BASE, L.front - L.path, 0, BASE / 2, (L.front + L.path) / 2, COLOURS.slab),
      box(long, BASE, L.path - L.verge, 0, BASE / 2, (L.path + L.verge) / 2, COLOURS.grassSide),
      box(long, 0.01, L.path - L.verge, 0, BASE + 0.005, (L.path + L.verge) / 2, COLOURS.grass),
      box(long, 0.014, 0.17, 0, BASE + 0.007, L.front - 0.085, COLOURS.kerb),
    ];
    // The bars of the crossing, from their kerb toward the child.
    const { wide, deep, gap, first, count } = L.bars;
    for (let i = 0; i < count; i += 1) parts.push(box(wide, 0.008, deep, 0, ROAD_Y + 0.004, L.front + first + deep / 2 + i * (deep + gap), '#fbfaf5'));
    set.add(this.solid(parts, false));
    set.add(this.paved(long, L.front - L.path - 0.17, 0, (L.front + L.path - 0.17) / 2));
    set.position.y = L.rise;

    this.roadLight = poolPicture();
    this.sideLights = [-1, 1].map((s) => {
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.roadLight, color: '#ffec80', transparent: true, depthWrite: false, opacity: 0 }));
      pool.scale.set(2.2, 1, 1.5);
      pool.position.set(s * L.lights.x, ROAD_Y + 0.014, L.lights.z);
      pool.userData.own = true;
      pool.userData.castShadow = false;
      pool.userData.receiveShadow = false;
      set.add(pool);
      return pool;
    });
    set.visible = false;
    return set;
  },

  /** The edge of a road close up: the road in front, a kerb, the brick footpath and a green verge behind. */
  kerbside() {
    const K = KERBSIDE, long = K.half * 2;
    const set = new THREE.Group();
    const parts = [
      box(long, ROAD_Y, K.front - K.kerb, 0, ROAD_Y / 2, (K.front + K.kerb) / 2, COLOURS.road),
      box(long, BASE, K.kerb - K.path, 0, BASE / 2, (K.kerb + K.path) / 2, COLOURS.slab),
      box(long, BASE, K.path - K.back, 0, BASE / 2, (K.path + K.back) / 2, COLOURS.grassSide),
      box(long, 0.01, K.path - K.back, 0, BASE + 0.005, (K.path + K.back) / 2, COLOURS.grass),
      box(long, 0.014, 0.17, 0, BASE + 0.007, K.kerb - 0.085, COLOURS.kerb),
      box(long, 0.008, 0.09, 0, ROAD_Y + 0.004, K.kerb + 0.2, COLOURS.paint),
    ];
    set.add(this.solid(parts, false));
    set.add(this.paved(long, K.kerb - K.path - 0.17, 0, (K.kerb + K.path - 0.17) / 2));
    set.visible = false;
    return set;
  },

  /** A round stand, for the light by itself. */
  podium() {
    const set = new THREE.Group();
    const { x, z, r } = PODIUM;
    set.add(this.solid([
      { geometry: new THREE.CylinderGeometry(r, r, BASE, 48), matrix: place(x, BASE / 2, z), color: COLOURS.standSide },
      { geometry: new THREE.CylinderGeometry(r - 0.07, r - 0.07, 0.012, 48), matrix: place(x, BASE + 0.006, z), color: COLOURS.stand },
    ]));
    set.visible = false;
    return set;
  },

  /** A soft round light in the air. */
  halo(color, size) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color, transparent: true, depthWrite: false, opacity: 0 }));
    sprite.scale.setScalar(size);
    sprite.visible = false;
    sprite.userData.own = false;
    return sprite;
  },

  /**
   * The traffic light: a pole, and a rounded box of three big lamps with a
   * yellow board behind it, turned to the child. One light for the whole
   * lesson: each piece of street says where it stands and how tall its pole
   * is (`LIGHT_AT`).
   */
  light(root) {
    const { head: H, wide: W, deep: D } = LIGHT;
    const group = (this.signal = new THREE.Group());
    const grey = new THREE.MeshStandardMaterial({ color: '#97a4b1', roughness: 0.55, metalness: 0.1 });
    this.pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1, 16).translate(0, 0.5, 0), grey);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.09, 24).translate(0, 0.045, 0), grey);
    group.add(this.pole, foot);

    const head = (this.head = new THREE.Group());
    const board = new THREE.Mesh(roundedBox(W + 0.14, H + 0.14, 0.2, 0.04).translate(0, -0.07, -D / 2 - 0.02), new THREE.MeshStandardMaterial({ color: '#ffc531', roughness: 0.6, metalness: 0 }));
    const body = new THREE.Mesh(roundedBox(W, H, 0.15, D), new THREE.MeshStandardMaterial({ color: '#2c3744', roughness: 0.5, metalness: 0.05 }));
    head.add(board, body);

    const r = LAMP_R;
    const hoodSkin = new THREE.MeshStandardMaterial({ color: '#202833', roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
    this.lamps = LAMPS.map((name) => {
      const y = lampUp(name) * H;
      const hood = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.17, 24, 1, true, -Math.PI / 2 - 0.25, Math.PI + 0.5).rotateX(Math.PI / 2), hoodSkin);
      hood.position.set(0, y, D / 2 + 0.085);
      const material = new THREE.MeshStandardMaterial({ color: DARK[name], roughness: 0.3, metalness: 0, emissive: LIT[name], emissiveIntensity: 0 });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 14, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.4), material);
      lamp.position.set(0, y, D / 2 + 0.012);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: LIT[name], transparent: true, depthWrite: false, opacity: 0.75 }));
      halo.scale.setScalar(r * 4.6);
      halo.position.set(0, y, D / 2 + 0.16);
      halo.visible = false;
      head.add(hood, lamp, halo);
      return { name, material, lamp, halo };
    });

    // Its two eyes, over the lamps: shut at red, one peeping at yellow, wide open at green.
    const white = new THREE.MeshBasicMaterial({ color: '#fbfaf3' });
    const black = new THREE.MeshBasicMaterial({ color: '#1b222b' });
    this.eyes = [-1, 1].map((side) => {
      const eye = new THREE.Group();
      const ball = new THREE.Mesh(new THREE.CircleGeometry(0.058, 28), white);
      const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), black);
      pupil.position.set(0, -0.006, 0.002);
      const glint = new THREE.Mesh(new THREE.CircleGeometry(0.009, 10), white);
      glint.position.set(0.011, 0.008, 0.004);
      eye.add(ball, pupil, glint);
      eye.position.set(side * 0.105, EYES * H, D / 2 + 0.021);
      head.add(eye);
      return { eye, pupil, side };
    });
    group.add(head);
    group.traverse((object) => {
      if (object.isMesh) { object.userData.own = true; object.userData.receiveShadow = false; }
    });
    group.visible = false;
    root.add(group);
  },

  /**
   * A helmet for the rider: an open one, so her face is still seen. It
   * hangs from her head bone, so it goes where her head goes;
   * `this.helmetAt` are the places it can be, as that bone sees them: held
   * in front of her (resting on the handlebar), on, and out in front of her
   * face on the way up.
   */
  helmet(figure) {
    const { h } = figure.size;
    still(figure.pose);
    strike(figure);
    figure.mesh.updateWorldMatrix(true, true);
    const bone = figure.bones.head;
    const r = h * 0.094;
    const yellow = new THREE.MeshStandardMaterial({ color: HELMET, roughness: 0.3, metalness: 0.05, side: THREE.DoubleSide });
    const dark = new THREE.MeshStandardMaterial({ color: '#27313d', roughness: 0.5, metalness: 0.1 });
    // The shell: most of a ball, tipped back so its rim is at her brow in front and at her neck behind.
    const shell = new THREE.Group();
    shell.rotation.x = -0.42;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 30, 20, 0, TAU, 0, Math.PI * 0.6), yellow);
    const stripe = new THREE.Mesh(new THREE.SphereGeometry(r * 1.012, 10, 20, Math.PI / 2 - 0.17, 0.34, 0, Math.PI * 0.59), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 }));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.955, r * 0.045, 8, 36).rotateX(Math.PI / 2).translate(0, -r * 0.309, 0), dark);
    shell.add(ball, stripe, rim);
    // A short peak over her eyes, and the strap under her chin.
    const peak = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, r * 0.05, 20, 1, false, -Math.PI / 2, Math.PI).rotateY(Math.PI / 2), dark);
    peak.position.set(0, r * 0.12, r * 0.9);
    peak.rotation.x = 0.22;
    const strap = (this.strap = new THREE.Mesh(new THREE.TorusGeometry(r * 0.72, r * 0.032, 6, 24, Math.PI).rotateZ(Math.PI), dark));
    strap.position.set(0, -r * 0.14, r * 0.1);
    const helmet = new THREE.Group();
    helmet.add(shell, peak, strap);
    // As big as it was made, whatever size the bone it hangs from is drawn at.
    bone.getWorldScale(v);
    helmet.scale.set(1 / v.x, 1 / v.y, 1.06 / v.z);
    const local = (x, y, z) => {
      v.set(x, y, z);
      figure.mesh.localToWorld(v);
      return bone.worldToLocal(v).clone();
    };
    this.helmetAt = { on: local(0, h * 0.928, h * 0.004), held: local(0, h * 0.765, h * 0.19), over: local(0, h * 0.9, h * 0.34), r };
    helmet.position.copy(this.helmetAt.held);
    bone.add(helmet);
    this.helmetMesh = helmet;
  },

  /**
   * The two cars, fetched once each: the body painted, and the dark glass
   * made pale and clear so that the driver is seen. The taxi is a shell with
   * nothing in it: its walls are given an inside, or the eye would go
   * through a window and out through the far door.
   */
  fetchVehicles() {
    const loader = new THREE.GLTFLoader();
    const draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) loader.setDRACOLoader(draco);
    for (const [kind, { model, paint, part, glass }] of Object.entries(VEHICLES)) {
      if (!model) continue;
      loader.load(`assets/models/${model}.glb`, (gltf) => {
        if (this.left) return;
        gltf.scene.traverse((object) => {
          const skin = object.material;
          if (!skin) return;
          const name = skin.name.toLowerCase();
          if (name.includes(glass)) {
            skin.map = null;
            skin.color.set('#cfe8f8');
            skin.transparent = true;
            skin.opacity = 0.3;
            skin.depthWrite = false;
            skin.roughness = 0.08;
            skin.metalness = 0;
            object.renderOrder = 2;
          } else if (name.includes('interior')) {
            // The inside was nearly black, and a window looked into from the side was a black hole.
            skin.map = null;
            skin.color.set('#d3ccc0');
            skin.roughness = 0.9;
          } else if (kind === 'taxi') skin.side = THREE.DoubleSide;
          if (name.includes(part)) {
            skin.color.set(paint);
            skin.roughness = 0.35;
          }
          skin.needsUpdate = true;
        });
        this.models[kind] = gltf.scene;
        this.step = 0;
      }, undefined, (error) => console.warn(`[roadlife] no ${model}: ${error?.message ?? error}`));
    }
  },

  /** A vehicle from those not already on the road this step: a copy of a car that was fetched, with its driver put in; or the scooter that was built. */
  take(kind, used) {
    const list = (this.pool[kind] ??= []);
    let made = list.find((group) => !used.has(group));
    if (!made && this.models[kind]) {
      const { scale = 1, seat, shirt } = VEHICLES[kind];
      made = new THREE.Group();
      const body = kind === 'scooter' ? this.models[kind] : this.models[kind].clone(true);
      body.scale.setScalar(scale);
      made.add(body);
      made.userData.wheels = body.userData.wheels;
      if (seat) {
        const driver = (made.userData.driver = driverBust(seat[3], shirt));
        driver.group.position.set(seat[0], seat[1], seat[2]);
        made.add(driver.group);
      }
      made.rotation.order = 'YXZ';
      list.push(made);
      this.root.add(made);
      this.fresh = true;
    }
    if (made) used.add(made);
    return made;
  },

  /** The step has changed: stand the piece of street this step is on, and what is on it. */
  cast(n) {
    const plan = STEPS[n - 1] ?? { traffic: [] };
    const used = new Set();
    this.fresh = false;
    for (const group of Object.values(this.pool).flat()) group.visible = false;
    for (const [name, set] of Object.entries(this.sets)) set.visible = name === plan.set;
    this.shown = (plan.traffic ?? []).map((item) => {
      const made = this.take(item.kind, used);
      if (!made) return null;
      made.visible = true;
      return { item, made, seed: (item.queue ?? 0) * 2.1 + 0.7 };
    }).filter(Boolean);
    if (this.rider) {
      this.rider.mesh.removeFromParent();
      const scooter = this.shown.find((s) => s.item.kind === 'scooter');
      if (scooter) scooter.made.add(this.rider.mesh);
    }
    // Where the light stands on this piece.
    const where = LIGHT_AT[plan.set];
    this.signal.visible = Boolean(plan.light && where);
    this.stopLine.visible = this.signal.visible;
    // The lamp for people on foot stands here only in the steps it lights in.
    this.walkerLamp.visible = plan.walker !== undefined;
    if (this.signal.visible) {
      const k = where.scale ?? 1;
      this.signal.position.set(where.x, where.ground, where.z);
      this.signal.scale.setScalar(k);
      // Its lamps to the child, wherever it stands.
      this.signal.rotation.y = where.turn ?? Math.atan2(-where.x, -where.z);
      this.pole.scale.y = (where.foot - where.ground) / k + 0.2;
      this.head.position.y = (where.foot - where.ground) / k;
    }
    if (this.fresh || this.rider) this.el.setObject3D('life', this.root);
    this.plan = plan;
  },

  tick() {
    const n = stepNumber(), t = stepSeconds();
    const ready = Object.keys(this.models).length === Object.keys(VEHICLES).length;
    if (n !== this.step && ready) { this.step = n; this.cast(n); }
    if (!this.plan) return;
    this.shine(n, t);
    this.near(t);
    this.street(t);
    for (const one of this.shown) this.drive(one, t);
    if (this.mother) this.folk(this.plan.folk, t);
  },

  /** The whole piece comes near for a small act, and goes back. The words stay where they are. */
  near(t) {
    const { close } = this.plan;
    const k = close ? smooth((t - close.in[0]) / (close.in[1] - close.in[0])) * (1 - smooth((t - close.out[0]) / (close.out[1] - close.out[0]))) : 0;
    const [x, y, z] = close?.by ?? [0, 0, 0];
    this.root.position.set(x * k, y * k, z * k);
  },

  /** The lamps: the one that is lit, and the small jump it gives as it comes on. */
  shine(n, t) {
    const on = lightAt(n, t);
    const since = t - litSince(n, t);
    for (const { name, material, lamp, halo } of this.lamps) {
      const lit = name === on || on === 'all';
      material.emissiveIntensity = lit ? GLOW[name] : 0;
      material.color.set(lit ? LIT[name] : DARK[name]);
      const jump = lit ? 1 + 0.2 * Math.max(0, 1 - since / 0.4) : 1;
      lamp.scale.setScalar(jump);
      halo.visible = lit;
      if (lit) halo.scale.setScalar(LAMP_R * 4.6 * (jump + 0.05 * Math.sin(t * 3.1)));
    }
    // Its eyes: how far open each is at this colour, a blink now and then, and a look of surprise as a lamp comes on.
    const blink = (t + 1.1) % 3.7 < 0.13;
    for (const { eye, side } of this.eyes) {
      const want = EYE_OPEN[on]?.[side < 0 ? 0 : 1] ?? 1;
      const was = EYE_OPEN[this.wasOn]?.[side < 0 ? 0 : 1] ?? 1;
      let open = was + (want - was) * smooth(since / 0.3);
      if (blink && open > 0.5) open = 0.1;
      eye.scale.set(1 + 0.12 * (1 - open), Math.max(0.1, open) * (1 + 0.15 * bump(since / 0.5) * (want > 0.9 ? 1 : 0)), 1);
    }
    if (on !== this.nowOn) { this.wasOn = this.nowOn; this.nowOn = on; }
    // The whole head swells a little at each change.
    this.head.scale.setScalar(on && on !== 'none' ? 1 + 0.035 * bump(since / 0.45) : 1);
  },

  /**
   * The street itself: a ripple over the bars of the crossing, the footpath
   * brightening when it is named, the green walking figure, and the light
   * on the road at the side being looked at.
   */
  street(t) {
    const { bars, paving, walker, folk } = this.plan;
    this.bars.forEach((bar, i) => {
      let k = 0;
      for (const at of bars ?? []) k = Math.max(k, bump((t - at - i * 0.2) / 0.5));
      bar.material.emissiveIntensity = 0.06 + 0.55 * k;
      bar.scale.set(1 + 0.16 * k, 1, 1 + 0.05 * k);
      bar.position.y = ROAD_Y + 0.008 + 0.05 * k;
    });
    if (this.paving) this.paving.emissiveIntensity = paving ? 0.16 * during(t, paving[0], paving[1], 0.6) : 0;

    // The little lamp: dark and asleep until they may go, then green, its eyes open.
    const go = walker !== undefined ? smooth((t - walker) / 0.3) : 0;
    this.walkerFigure.material.color.set(go > 0.5 ? '#4dff8c' : '#5b7567');
    this.walkerFigure.scale.setScalar(1 + 0.14 * bump((t - (walker ?? 0)) / 0.5) * (go > 0 ? 1 : 0));
    this.walkerGlow.visible = go > 0.01;
    this.walkerGlow.material.opacity = 0.3 * go;
    const blink = go > 0.5 && (t + 0.6) % 4.1 < 0.12;
    for (const eye of this.walkerEyes) eye.scale.set(1, blink ? 0.12 : 0.14 + 0.86 * go, 1);

    // Looking one way and the other: the road is lit on that side. Face to face with the child, their first way is the child's right.
    let first = 0, second = 0;
    if (this.plan.set === 'lookout' && folk?.look) {
      const [a, b, c, d] = folk.look;
      first = during(t, a + 0.15, b, 0.35) + during(t, c + 0.15, d, 0.35);
      second = during(t, b + 0.15, c, 0.35);
    }
    const [left, right] = this.sideLights;
    right.material.opacity = 0.9 * (folk?.mirror ? first : second);
    left.material.opacity = 0.9 * (folk?.mirror ? second : first);
  },

  /** Where a vehicle is now, which way its driver looks, and the rider on the scooter. */
  drive({ item, made, seed }, t) {
    const { long } = VEHICLES[item.kind];
    let x = 0, z = 0, yaw = 0, parked = false, nod = 0, rolled = 0, watching = 1;

    if (item.wait) {
      // On the crossing's road: at the stop line, nose to the child; or coming up the road to it.
      const still = item.arrive !== undefined ? behind(item, t) : 0;
      x = CROSS.x;
      z = CROSS.stop - 0.4 - long / 2 - still;
      yaw = 0;
      parked = still === 0;
      rolled = -still;
      if (item.arrive !== undefined) {
        nod = 0.035 * bump((t - item.arrive + 0.45) / 1.0);
        watching = smooth((t - item.arrive + 0.2) / 0.6);
      }
    } else if (item.park !== undefined) {
      // The scooter by the kerb, the footpath on its left as it should be; it rolls a little way to the right and stops.
      const moved = item.roll * smooth((t - item.go) / (item.stop - item.go));
      x = item.park + moved;
      z = KERBSIDE.park;
      yaw = Math.PI / 2;
      parked = moved === 0 || moved === item.roll;
      rolled = moved;
      nod = -0.02 * bump((t - item.go) / 1.1) + 0.02 * bump((t - item.stop + 0.5) / 0.9);
    } else if (item.pass !== undefined) {
      const lane = ACROSS.lane;
      x = lane.dir * SPEED * (t - item.pass);
      z = lane.z;
      yaw = lane.dir * Math.PI / 2;
      rolled = SPEED * t;
      watching = 0;
    } else {
      // In the queue at the light.
      const lane = ACROSS.lane;
      const queue = this.plan.traffic.filter((other) => other.queue !== undefined && other.queue <= item.queue).sort((a, b) => a.queue - b.queue);
      const still = behind(item, t);
      x = waitAt(queue.map((other) => VEHICLES[other.kind].long)) - lane.dir * still;
      z = lane.z;
      yaw = lane.dir * Math.PI / 2;
      parked = still === 0;
      rolled = -still;
      // The nose dips as it stops, and lifts as it pulls away.
      if (item.arrive !== undefined) {
        nod = 0.035 * bump((t - item.arrive + 0.45) / 1.0);
        watching = smooth((t - item.arrive + 0.2) / 0.6);
      }
      if (item.go !== undefined) {
        nod = -0.03 * bump((t - item.go) / 1.1);
        watching = 1 - smooth((t - item.go + 0.5) / 0.5);
      }
    }

    // An engine running: a small shake. Getting ready, it revs.
    let shake = parked ? 0.003 * Math.sin(t * 46 + seed * 9) : 0;
    const ready = this.plan.ready;
    if (parked && ready !== undefined && t > ready) {
      const rev = Math.max(0, Math.sin((t - ready - seed * 0.12) * 4.2));
      shake += 0.007 * rev * Math.sin(t * 60 + seed);
      nod -= 0.022 * rev;
    }
    made.position.set(x, ROAD_Y + 0.004 + shake, z);
    made.rotation.set(nod, yaw, 0);
    made.visible = Math.abs(x) < ACROSS.half - 2;
    for (const wheel of made.userData.wheels ?? []) wheel.rotation.x = rolled / VEHICLES.scooter.wheel;

    // The driver: waiting, he looks out at the child (on the crossing, at the mother as she goes over) and gives a small nod; driving, he looks at the road.
    const driver = made.userData.driver;
    if (driver) {
      const walkers = item.wait && this.plan.folk && this.mother;
      const toX = (walkers ? this.mother.mesh.position.x : 0) - x, toZ = (walkers ? this.mother.mesh.position.z : 0) - z;
      const round = Math.atan2(toX * Math.cos(yaw) - toZ * Math.sin(yaw), toX * Math.sin(yaw) + toZ * Math.cos(yaw));
      driver.head.rotation.y = Math.max(-1.3, Math.min(1.3, round)) * watching;
      driver.head.rotation.x = 0.08 * watching * Math.max(0, Math.sin(t * 2.4 + seed * 3));
    }
    if (item.kind === 'scooter' && this.rider) this.ride(made, t, item.stop);
  },

  /**
   * The mother on the scooter: on the seat, feet on the floorboard. Her
   * helmet rests on the handlebar in front of her; she lifts it on with
   * both hands, the strap clicks, and only then does she take the two grips
   * and roll on; when she has stopped (second `stopped`) she looks at the
   * child again.
   */
  ride(scooter, t, stopped = 99) {
    const f = this.rider, p = f.pose;
    const { lift, on, grips } = this.plan.helmet ?? { lift: -3, on: -2, grips: -1 };
    const { hipY, hipWide, ankle, h } = f.size;
    f.mesh.position.set(0, 0, SCOOTER.seat.z);
    f.mesh.rotation.y = 0;

    // How far up the helmet is (0 held, 1 on), and how much the hands are on the grips.
    const up = smooth((t - lift) / (on - lift));
    const gripped = smooth((t - grips) / 0.6);
    const pleased = Math.max(during(t, grips + 0.2, grips + 1.8, 0.4), smooth((t - stopped + 0.3) / 0.5));
    const sits = (arms) => {
      still(p);
      p[AT.y] = SCOOTER.seat.y + 0.08 - hipY;
      // With her hands on the grips she leans to them a little.
      p[AT.lean] = 0.06 + 0.1 * gripped;
      p[AT.chest] = 0.04;
      for (let s = 1; s >= -1; s -= 2) plant(f, p, s, s * hipWide * 1.5, SCOOTER.foot.y + ankle, SCOOTER.foot.z - SCOOTER.seat.z);
      // She looks down at the helmet in her hands; with it on, at the child, and nods; then at the road.
      p[AT.head] += 0.3 * (1 - smooth((t - lift) / 0.5));
      if (pleased > 0) {
        // The child, as she sees them from the seat: the scooter stands side on, so they are straight out to one side.
        const yaw = scooter.rotation.y;
        const dx = -scooter.position.x, dz = -scooter.position.z;
        lookAt(p, dx * Math.cos(yaw) - dz * Math.sin(yaw), dx * Math.sin(yaw) + dz * Math.cos(yaw), -0.2, pleased);
        p[AT.head] += 0.14 * pleased * Math.max(0, Math.sin((t - grips - 0.6) * 7));
      }
      if (arms) arms();
      strike(f);
    };

    // The helmet hangs from her head bone: up from her hands by a curve out in front, so it goes over her face and not through it.
    const { held, on: worn, over, r } = this.helmetAt;
    this.helmetMesh.position.set(0, 0, 0)
      .addScaledVector(held, (1 - up) ** 2)
      .addScaledVector(over, 2 * up * (1 - up))
      .addScaledVector(worn, up * up);

    // Once to find where the helmet is, as she sits; and again with her hands on its two sides, or on the grips.
    sits();
    f.mesh.updateWorldMatrix(true, true);
    this.helmetMesh.getWorldPosition(v);
    // In metres from the spot she is on: by way of the scooter, which is drawn at its own size.
    scooter.worldToLocal(v);
    const hx = v.x, hy = v.y, hz = v.z - SCOOTER.seat.z;
    sits(() => {
      for (let s = 1; s >= -1; s -= 2) {
        graspAt(f, p, s, hx + s * (r + 0.025), hy - 0.03, hz + 0.02, 1);
        graspAt(f, p, s, s * SCOOTER.grip.x, SCOOTER.grip.y, SCOOTER.grip.z - SCOOTER.seat.z, gripped);
      }
    });

    // The strap clicks shut: a small light under her chin.
    this.strap.visible = t >= on + 0.2;
    const click = bump((t - on - 0.05) / 0.6);
    this.spark.visible = click > 0.01;
    if (this.spark.visible) {
      f.mesh.updateWorldMatrix(true, true);
      this.helmetMesh.getWorldPosition(v);
      this.root.worldToLocal(v);
      this.spark.position.set(v.x + 0.05, v.y - 0.15, v.z + 0.16);
      this.spark.material.opacity = click;
      this.spark.scale.setScalar(0.22 + 0.3 * click);
    }
  },

  /** How high the ground is under a person at `x` on the piece of street that is standing. */
  ground(x) {
    if (this.plan.set === 'lookout') return BASE + LOOKOUT.rise;
    if (this.plan.set !== 'crossing') return BASE;
    const off = Math.abs(x - CROSS.x) - CROSS.half;
    return ROAD_Y + (BASE - ROAD_Y) * smooth((off + 0.1) / 0.2);
  },

  /** A list of points as a path to walk, kept. */
  way(points) {
    let path = this.routes.get(points);
    if (!path) this.routes.set(points, (path = route(points)));
    return path;
  },

  /**
   * Where somebody is `t` seconds into the step, by their plan (`at`, or
   * `walk`, or several `walks` one after another), into `out`:
   * x, z, facing, how much they are walking (0 to 1), how far they have
   * walked, and how much they are waiting (0 to 1). `rest` is the way they
   * face while they wait: before they set off, between two walks, and at
   * the end if the plan does not say which way to turn.
   */
  whereabouts(plan, pace, t, out, rest) {
    out.waiting = 0;
    out.nearing = 0;
    if (plan.at) {
      out.x = plan.at[0]; out.z = plan.at[1]; out.facing = plan.at[2]; out.walking = 0; out.gone = 0;
      return out;
    }
    const legs = plan.walks ?? [plan];
    // The leg they are on: the last one that has begun.
    let index = 0, before = 0;
    for (let i = 1; i < legs.length; i += 1) {
      if (t >= legs[i].from) { before += this.way(legs[i - 1].walk).length; index = i; }
    }
    const leg = legs[index];
    const path = this.way(leg.walk);
    const gone = Math.max(0, Math.min(path.length, (t - leg.from) * pace));
    along(path, gone, spot);
    out.x = spot[0]; out.z = spot[1]; out.facing = spot[2];
    out.walking = gone > 0 && gone < path.length ? smooth(gone / 0.2) * smooth((path.length - gone) / 0.3) : 0;
    out.gone = before + gone;
    // Nearly there, on the last leg, with the child to turn to: 0 to 1 over the last steps.
    out.nearing = index === legs.length - 1 && (plan.then ?? leg.then) !== undefined && gone > 0 ? smooth((1.1 - (path.length - gone)) / 0.8) : 0;

    const there = gone >= path.length;
    const since = t - (leg.from + path.length / pace);
    const then = plan.then ?? leg.then;
    if (there && index === legs.length - 1 && then !== undefined) {
      // There, on the last leg, they turn the way the plan says.
      out.facing = turned(out.facing, then, smooth((since - 0.15) / 0.8));
    } else if (rest !== undefined) {
      if (gone <= 0) out.waiting = smooth((leg.from - t - 0.05) / 0.45);
      else if (there) {
        out.waiting = smooth((since - 0.1) / 0.55);
        const next = legs[index + 1];
        if (next) out.waiting *= smooth((next.from - t - 0.05) / 0.45);
      }
      out.facing = turned(out.facing, rest, out.waiting);
    }
    return out;
  },

  /** The mother and the girl. */
  folk(plan, t) {
    const pair = [['mother', this.mother, 1.3], ['girl', this.girl, 4.1]];
    for (const [, f] of pair) f.mesh.visible = Boolean(plan);
    this.handGlow.visible = false;
    if (!plan) return;

    this.places ??= { mother: {}, girl: {} };
    for (const [name, f, seed] of pair) {
      const at = this.whereabouts(plan[name], FOLK.pace, t, this.places[name], plan.rest ? FOLK.rest : undefined);
      const p = f.pose;
      at.y = this.ground(at.x);
      f.mesh.position.set(at.x, at.y, at.z);
      f.mesh.rotation.y = at.facing;
      if (at.walking > 0) {
        walk(f, p, at.gone, this.gaits[name], t, seed);
        if (at.walking < 1) between(p, p, stand(f, f.spare[0], t, seed), 1 - at.walking);
      } else stand(f, p, t, seed);
    }

    const m = this.places.mother, g = this.places.girl;
    // Their hands meet between them.
    const held = plan.hold === true ? 1 : plan.hold !== undefined ? smooth((t - plan.hold) / 0.8) : 0;
    const part = FOLK.hands.from;
    const hx = m.x + (g.x - m.x) * part, hz = m.z + (g.z - m.z) * part, hy = (m.y + g.y) / 2 + FOLK.hands.up;
    // Which hand each gives: the one on the other's side.
    const sideOf = (f, x, z) => (((x - f.mesh.position.x) * Math.cos(f.mesh.rotation.y) - (z - f.mesh.position.z) * Math.sin(f.mesh.rotation.y)) >= 0 ? 1 : -1);
    const hands = { mother: sideOf(this.mother, g.x, g.z), girl: sideOf(this.girl, m.x, m.z) };

    // Heads one way, the other, and the first way again. More than nought is to their own left.
    let first = 0, second = 0;
    if (plan.look) {
      const [a, b, c, d] = plan.look;
      first = during(t, a, b, 0.3) + during(t, c, d, 0.3);
      second = during(t, b, c, 0.3);
    }
    const way = (plan.mirror ? 1 : -1) * (first - second);
    const waving = plan.wave !== undefined ? smooth((t - plan.wave) / 0.6) : 0;

    for (const [name, f, seed] of pair) {
      const p = f.pose, at = this.places[name];
      // Waiting at a kerb, their faces are a little to the child.
      if (at.waiting > 0) gazeAt(f, 0, 1.25, 0, 0.7 * at.waiting);
      // Seen from the child, somebody walking off to one side shows the back of the head: they look round as they arrive.
      if (at.nearing > 0 && waving === 0) gazeAt(f, 0, 1.25, 0, 0.8 * at.nearing);
      if (way !== 0) {
        // The head alone. A neck turns so far and no further; and never so far that the child sees the back of the head.
        const most = Math.max(0.3, Math.min(1.12, 1.72 - Math.sign(way) * at.facing));
        const much = Math.abs(way);
        p[AT.head + 1] += (Math.sign(way) * most - p[AT.head + 1]) * much;
        p[AT.head] += (0.03 - p[AT.head]) * much;
        p[AT.head + 2] *= 1 - much;
      }
      if (held > 0) reachTo(f, hands[name], hx, hy, hz, held);
      if (waving > 0) {
        wave(f, p, t + seed, waving, -hands[name]);
        // A grown-up's long arm waved from the shoulder alone is a signpost: hers bends at the elbow.
        if (name === 'mother') p[(hands[name] < 0 ? AT.armR : AT.armL) + 3] += 0.75 * waving;
        gazeAt(f, 0, 1.2, 0, waving);
      }
      strike(f);
    }

    // A soft light on the joined hands, when holding them is what is being said.
    if (plan.glow) {
      const k = during(t, plan.glow[0], plan.glow[1], 0.5);
      this.handGlow.visible = k > 0.01;
      this.handGlow.position.set(hx, hy, hz + 0.12);
      this.handGlow.material.opacity = k;
      this.handGlow.scale.setScalar(0.62 + 0.1 * Math.sin(t * 5));
    }
  },
});
