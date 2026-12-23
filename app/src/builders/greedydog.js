/**
 * The page of The Greedy Dog (tools/build/storydog.js): a little wooden bridge
 * over a slice of bright water, a green bank at each end, and a toy dog who
 * finds a bone, carries it over the bridge, and sees "another dog with
 * another bone" in the water.
 *
 * Everything is made to order, in the colours of a picture book, and seen
 * from the side like a slice cut out of the world: the child looks straight
 * at the bridge, with the dog above the water line and his picture in the
 * water below it.
 *
 *   toydog       the dog: a round golden dog with floppy brown ears, a cream
 *                muzzle and a red collar. He walks (his legs keep pace with
 *                the ground), puts his nose down, turns his head, opens his
 *                mouth, pricks or droops his ears, carries or hangs his tail
 *                and wags it, and holds a bone across his jaws. With `mirror`
 *                his picture is in the water under him: the same dog, upside
 *                down, blue and wavering, doing all he does.
 *   toybone      the bone when it is not in his mouth: lying in the grass,
 *                falling, sinking. With `mirror` it has its picture too.
 *   dogwater     the slice of water: bright blue, clear, with a top the child
 *                can see and a water line that ripples. At second `splash`
 *                drops fly up and rings run out along the line, and every
 *                picture in the water breaks up and settles again.
 *   dogbridge    the bridge: a low arch of planks on two beams, with a
 *                handrail on its far side. Its picture is in the water too.
 *   dogbank      a bank: a slice of earth with turf on top, round at its
 *                outer end, with a few tufts of grass and small flowers.
 *   dogkennel    the dog's own house, on the far bank: where he is going.
 *   thinkbubble  what he thinks: a white cloud with two bones in it.
 *
 * ## The picture in the water
 *
 * It is the real thing drawn a second time, turned over in the water's
 * surface (and a little shorter, as a picture in water is), so it moves as he
 * moves by itself. It is drawn only under the water line and only between
 * the banks, wavers from side to side with the ripples, and fades as it goes
 * deep. `dogwater` says where the water is and how hard it is stirred; all
 * the pictures in it read that.
 *
 * Everything runs on the lesson's clock (lesson-seconds.js): every headset
 * sees the bone fall at the same moment, and Pause holds the splash in the
 * air. Nothing here remembers anything from frame to frame.
 */

import { lessonSeconds, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const DEG = Math.PI / 180;
const HALF = Math.PI / 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const ball = (r, across = 16, down = 12) => new THREE.SphereGeometry(r, across, down);
const mix = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

/** "second value, second value, …" as [[second, value], …], in order of time. */
function keys(text) {
  return String(text ?? '').split(',').map((one) => one.trim().split(/\s+/).map(Number))
    .filter((one) => one.length >= 2 && one.every(Number.isFinite)).sort((a, b) => a[0] - b[0]);
}

/** The value at second `t`: held before the first and after the last, eased between two. `rest` if there are none. */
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

/** A round limb from one point to another, thicker at one end if asked: a tube with a ball at each end. */
function limb(from, to, r0, r1, color, shade) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const way = b.clone().sub(a);
  const long = way.length();
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize());
  const matrix = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), turn, new THREE.Vector3(1, 1, 1));
  return [
    { geometry: new THREE.CylinderGeometry(r1, r0, long, 14, 1, true), matrix, color, shade },
    { geometry: ball(r0, 14, 10), matrix: place(...from), color, shade },
    { geometry: ball(r1, 14, 10), matrix: place(...to), color, shade },
  ];
}

function clear(el, names) {
  for (const name of names) {
    const one = el.getObject3D(name);
    if (!one) continue;
    el.removeObject3D(name);
  }
}

/* ---------------------------------------------- the picture in the water -- */

/**
 * Where the water is and how it is moving, for everything that has a picture
 * in it. Written by the `dogwater` that is on show; read by every picture.
 * The numbers are in the world's own metres.
 */
const WATER = {
  time: { value: 0 },
  /** How far a picture wavers from side to side, in metres. */
  amp: { value: 0.005 },
  /** The height of the water's top, and of its bed. */
  level: { value: 1 },
  floor: { value: 0 },
  /** The water lies between these two (x): a picture stops at the banks. */
  x0: { value: -99 },
  x1: { value: 99 },
  /** How tall a picture in the water is beside the real thing. */
  squash: 0.63,
  /** The colour the water gives a picture. */
  tint: new THREE.Color('#3f9fe0'),
};

/**
 * What a picture in the water is drawn with: the thing's own colours washed
 * with blue, wavering from side to side, cut off at the water line and at the
 * banks, fading as it goes deep. `strength` (0–1) is set by whoever owns it.
 */
function pictureStuff(wash = 0.2) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: WATER.time, uAmp: WATER.amp, uLevel: WATER.level, uFloor: WATER.floor, uX0: WATER.x0, uX1: WATER.x1,
      uTint: { value: WATER.tint }, uWash: { value: wash }, uStrength: { value: 1 },
    },
    vertexColors: true,
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime, uAmp, uLevel;
      varying vec3 vInk;
      varying vec3 vAt;
      void main() {
        vInk = color;
        vec4 at = modelMatrix * vec4(position, 1.0);
        float deep = clamp((uLevel - at.y) * 6.0, 0.0, 1.0);
        at.x += (sin(at.y * 19.0 + uTime * 2.4) * 0.65 + sin(at.y * 41.0 - uTime * 3.7) * 0.35) * uAmp * deep;
        vAt = at.xyz;
        gl_Position = projectionMatrix * viewMatrix * at;
      }`,
    fragmentShader: `
      uniform float uLevel, uFloor, uX0, uX1, uWash, uStrength;
      uniform vec3 uTint;
      varying vec3 vInk;
      varying vec3 vAt;
      void main() {
        if (vAt.y > uLevel || vAt.x < uX0 || vAt.x > uX1) discard;
        float seen = uStrength * smoothstep(uFloor + 0.02, uFloor + 0.14, vAt.y);
        if (seen < 0.02) discard;
        gl_FragColor = vec4(mix(vInk, uTint, uWash), seen);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

const turned = new THREE.Matrix4();
const back = new THREE.Matrix4();

/**
 * Turn `holder` (a child of `owner`) into the owner's picture in the water:
 * whatever is put in it is drawn where the water's surface would show it.
 */
function reflect(owner, holder) {
  owner.updateWorldMatrix(true, false);
  const level = WATER.level.value, k = WATER.squash;
  turned.makeScale(1, -k, 1).setPosition(0, level * (1 + k), 0);
  holder.matrix.copy(back.copy(owner.matrixWorld).invert()).multiply(turned).multiply(owner.matrixWorld);
  holder.matrixWorldNeedsUpdate = true;
}

/** A holder for a picture in the water: it is placed by `reflect`, takes no shadow and throws none. */
function pictureHolder() {
  const holder = new THREE.Group();
  holder.matrixAutoUpdate = false;
  return holder;
}

function noShadow(mesh) {
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

/* -------------------------------------------------------------- the bone -- */

/** How long the bone is, in its own units. */
const BONE_LONG = 0.56;

let boneShape = null;
/** The bone: a shaft with two round knobs at each end. It lies along x. */
function boneGeometry() {
  if (boneShape) return boneShape;
  const white = '#fffdf6';
  const parts = [];
  const half = BONE_LONG / 2 - 0.055;
  parts.push({ geometry: new THREE.CylinderGeometry(0.04, 0.04, half * 2, 14, 1, true), matrix: place(0, 0, 0, { rz: HALF }), color: white, shade: [0.84, 1.04] });
  for (const end of [-1, 1]) {
    for (const lobe of [-1, 1]) {
      parts.push({ geometry: ball(0.068, 16, 12), matrix: place(end * half, lobe * 0.047, 0), color: white, shade: [0.86, 1.05] });
    }
  }
  boneShape = mergeParts(parts);
  return boneShape;
}

AFRAME.registerComponent('toybone', {
  schema: {
    /** How long it is, in metres. */
    size: { type: 'number', default: 0.42 },
    /** Its picture is in the water under it. */
    mirror: { type: 'boolean', default: false },
  },

  init() {
    const scale = this.data.size / BONE_LONG;
    const group = new THREE.Group();
    const bone = new THREE.Mesh(boneGeometry(), flatMaterial());
    bone.scale.setScalar(scale);
    group.add(bone);
    if (this.data.mirror) {
      this.stuff = pictureStuff(0.3);
      this.holder = pictureHolder();
      const picture = noShadow(new THREE.Mesh(boneGeometry(), this.stuff));
      picture.scale.setScalar(scale);
      picture.renderOrder = 2;
      picture.frustumCulled = false;
      this.holder.add(picture);
      group.add(this.holder);
    }
    this.el.setObject3D('mesh', group);
  },

  tick() {
    if (!this.holder || !this.el.object3D.visible) return;
    reflect(this.el.object3D, this.holder);
  },

  remove() {
    this.stuff?.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* --------------------------------------------------------------- the dog -- */

/** How tall the dog stands, in his own units, to the top of his head. `size` is this in metres. */
const DOG_TALL = 1.2;
/** How high his legs are hung, and how far apart front and back. */
const HIP = 0.46;
const FRONT_Z = 0.25;
const HIND_Z = -0.27;
/** Where his head turns on his neck, and where his tail joins. */
const NECK = [0, 0.86, 0.4];
const RUMP = [0, 0.67, -0.43];
/** His eyes, from where his head turns: one each side. */
const EYE = [0.117, 0.16, 0.218];
/** How high his brows are, from the same place. */
const BROW = 0.238;

const shapes = new Map();
/** The dog's shapes, made once for each set of colours and worn by every dog of them. */
function dogShapes(coat, cream, ear, collar) {
  const key = `${coat} ${cream} ${ear} ${collar}`;
  if (shapes.has(key)) return shapes.get(key);
  const lit = [0.8, 1.06];

  // His body: a long barrel, a deep chest and a round rump, a pale bib and belly, a short strong neck and a red collar.
  const torso = [];
  torso.push({ geometry: ball(0.2, 22, 16), matrix: place(0, 0.56, -0.02, { sx: 0.96, sz: 1.86 }), color: coat, shade: lit });
  torso.push({ geometry: ball(0.218, 22, 16), matrix: place(0, 0.578, 0.21), color: coat, shade: lit });
  torso.push({ geometry: ball(0.205, 20, 14), matrix: place(0, 0.568, -0.26), color: coat, shade: lit });
  torso.push({ geometry: ball(0.165, 18, 12), matrix: place(0, 0.535, 0.335, { sx: 0.86, sy: 1.12, sz: 0.62 }), color: cream, shade: [0.9, 1.04] });
  torso.push({ geometry: ball(0.16, 18, 12), matrix: place(0, 0.435, 0.02, { sx: 0.78, sy: 0.5, sz: 1.9 }), color: cream, shade: [0.86, 1.0] });
  torso.push(...limb([0, 0.66, 0.29], [0, 0.875, 0.405], 0.135, 0.122, coat, lit));
  torso.push({ geometry: new THREE.TorusGeometry(0.127, 0.03, 10, 28), matrix: place(0, 0.79, 0.36, { rx: -1.05 }), color: collar });
  torso.push({ geometry: ball(0.036, 12, 8), matrix: place(0, 0.72, 0.475, { sz: 0.6 }), color: '#ffd23f' });

  // A front leg and a back leg, each hung from its top: a round thigh, a straight leg, a pale paw turned forward.
  const leg = (thigh) => {
    const parts = [];
    parts.push({ geometry: ball(thigh, 16, 12), matrix: place(0, -0.02, 0, { sx: 0.82, sy: 1.15 }), color: coat, shade: lit });
    parts.push({ geometry: new THREE.CylinderGeometry(0.08, 0.068, 0.36, 14, 1, true), matrix: place(0, -0.2, 0), color: coat, shade: [0.84, 1.02] });
    parts.push({ geometry: ball(0.088, 16, 10), matrix: place(0, -0.405, 0.035, { sy: 0.62, sz: 1.32 }), color: cream, shade: [0.88, 1.03] });
    return mergeParts(parts);
  };

  // His tail in two pieces, pointing straight back: the root, and the end with its pale tip.
  const tail1 = mergeParts(limb([0, 0, 0], [0, 0, -0.2], 0.052, 0.042, coat, lit));
  const tail2 = mergeParts([
    ...limb([0, 0, 0], [0, 0, -0.17], 0.042, 0.03, coat, lit),
    { geometry: ball(0.047, 12, 10), matrix: place(0, 0, -0.2, { sz: 1.3 }), color: cream, shade: [0.9, 1.04] },
  ]);

  // His head, from where it turns on his neck: a round skull, a pale muzzle, a black nose, the inside of his mouth.
  const head = [];
  head.push({ geometry: ball(0.215, 26, 18), matrix: place(0, 0.11, 0.05, { sy: 0.96 }), color: coat, shade: [0.86, 1.07] });
  head.push({ geometry: ball(0.13, 22, 16), matrix: place(0, 0.066, 0.25, { sx: 0.98, sy: 0.6, sz: 1.36 }), color: cream, shade: [0.9, 1.05] });
  head.push({ geometry: ball(0.052, 14, 10), matrix: place(0, 0.092, 0.42, { sx: 1.12, sy: 0.84, sz: 0.9 }), color: '#2b1d17' });
  head.push({ geometry: ball(0.013, 8, 6), matrix: place(0.016, 0.116, 0.452), color: '#ffffff' });
  head.push({ geometry: ball(0.088, 14, 10), matrix: place(0, 0.004, 0.2, { sx: 0.9, sy: 0.5, sz: 1.4 }), color: '#8a2a36' });
  // The patch over his right eye.
  head.push({ geometry: ball(0.098, 16, 12), matrix: place(-0.118, 0.175, 0.19, { sx: 0.42, sy: 1.08 }), color: ear, shade: [0.92, 1.05] });

  // An eye: white, a big dark middle looking a little out to its side, and a spark of light.
  const eye = (side) => mergeParts([
    { geometry: ball(0.056, 18, 14), matrix: place(0, 0, 0), color: '#ffffff', shade: [0.93, 1.0] },
    { geometry: ball(0.036, 14, 10), matrix: place(side * 0.016, 0.004, 0.03), color: '#1b1612' },
    { geometry: ball(0.013, 8, 6), matrix: place(side * 0.03, 0.022, 0.056), color: '#ffffff' },
  ]);
  const brow = mergeParts(limb([-0.04, 0, 0], [0.04, 0, 0], 0.014, 0.014, mix(ear, '#3a2214', 0.4)));

  // An ear, hung from the top of his head: long, soft and brown.
  const earShape = (side) => mergeParts([
    { geometry: ball(0.1, 16, 12), matrix: place(side * 0.03, -0.15, 0, { sx: 0.4, sy: 1.6, sz: 0.98 }), color: ear, shade: [0.8, 1.05] },
  ]);

  // His lower jaw, from its hinge, with his tongue lying in it.
  const jaw = mergeParts([
    { geometry: ball(0.1, 18, 12), matrix: place(0, -0.04, 0.16, { sx: 0.9, sy: 0.42, sz: 1.45 }), color: mix(cream, '#e9c9a4', 0.5), shade: [0.88, 1.02] },
    { geometry: ball(0.062, 14, 10), matrix: place(0, -0.006, 0.19, { sx: 0.95, sy: 0.3, sz: 1.5 }), color: '#f58a9b' },
  ]);

  const made = {
    torso: mergeParts(torso), front: leg(0.098), hind: leg(0.128), tail1, tail2, head: mergeParts(head),
    eyes: { '-1': eye(-1), 1: eye(1) }, brow, ears: { '-1': earShape(-1), 1: earShape(1) }, jaw,
  };
  shapes.set(key, made);
  return made;
}

/** What his eyes are made of: wet, with a little shine. One for all dogs. */
let wet = null;
const eyeStuff = () => (wet ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0 }));

/**
 * One dog put together from the shapes, with a joint wherever he bends. Made
 * twice for a dog that has a picture in the water: once of what he is made
 * of (`stuff`, `shiny` for his eyes), once of what a picture is made of.
 */
function dogRig(made, stuff, shiny) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const meshes = [];
  const part = (geometry, parent, material = stuff) => {
    const mesh = new THREE.Mesh(geometry, material);
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  };
  const joint = (parent, x, y, z) => { const group = new THREE.Group(); group.position.set(x, y, z); parent.add(group); return group; };

  part(made.torso, body);
  // Legs: front left, front right, back left, back right.
  const legs = [[0.115, FRONT_Z, made.front], [-0.115, FRONT_Z, made.front], [0.122, HIND_Z, made.hind], [-0.122, HIND_Z, made.hind]].map(([x, z, shape]) => {
    const leg = joint(body, x, HIP, z);
    part(shape, leg);
    return leg;
  });
  const tail = joint(body, ...RUMP);
  tail.rotation.order = 'YXZ';
  part(made.tail1, tail);
  const tail2 = joint(tail, 0, 0, -0.2);
  tail2.rotation.order = 'YXZ';
  part(made.tail2, tail2);

  const head = joint(body, ...NECK);
  head.rotation.order = 'YXZ';
  part(made.head, head);
  const eyes = [1, -1].map((side) => {
    const eye = part(made.eyes[side], head, shiny);
    eye.position.set(side * EYE[0], EYE[1], EYE[2]);
    return eye;
  });
  const brows = [1, -1].map((side) => {
    const brow = part(made.brow, head);
    brow.position.set(side * 0.118, BROW, 0.172);
    brow.rotation.y = side * 0.5;
    return brow;
  });
  const ears = [1, -1].map((side) => {
    const ear = joint(head, side * 0.168, 0.265, 0.0);
    part(made.ears[side], ear);
    return ear;
  });
  const jaw = joint(head, 0, 0.0, 0.08);
  part(made.jaw, jaw);
  // The bone lies across his jaws, near the front of his mouth.
  const bone = joint(head, 0, -0.015, 0.33);
  part(boneGeometry(), bone);

  return { root, body, legs, tail, tail2, head, eyes, brows, ears, jaw, bone, meshes };
}

/** How the dog is standing at this moment: every joint's angle, from what his part says. */
function poseDog(rig, s, bone) {
  // A bow: his chest goes down between his front legs, which shorten; his hips stay where they are.
  const bow = s.bow * 0.27;
  const drop = (FRONT_Z - HIND_Z) * Math.sin(bow);
  rig.body.rotation.x = bow;
  rig.body.position.set(0, HIP - (HIP * Math.cos(bow) - HIND_Z * Math.sin(bow)) + s.bob, HIND_Z - (HIP * Math.sin(bow) + HIND_Z * Math.cos(bow)));
  rig.legs.forEach((leg, i) => {
    const front = i < 2;
    leg.rotation.x = s.swing[i] - bow;
    leg.scale.y = (front ? 1 - drop / HIP : 1) * (1 - s.lift[i]) * (1 + s.bob / HIP);
  });

  rig.head.rotation.set(s.nod * DEG, s.look * DEG, s.tilt * DEG);
  rig.jaw.rotation.x = s.jaw * DEG;
  rig.eyes.forEach((eye) => { eye.scale.set(s.eyes, s.eyes * (s.shut ? 0.12 : 1), s.eyes); eye.rotation.x = s.gaze * DEG; });
  rig.brows.forEach((brow, i) => {
    const side = i ? -1 : 1;
    brow.rotation.z = -side * s.brow * 0.5;
    brow.position.y = BROW + Math.abs(s.brow) * 0.012 + (s.eyes - 1) * 0.05;
  });
  rig.ears.forEach((ear, i) => {
    const side = i ? -1 : 1;
    const up = Math.max(0, s.ears), down = Math.max(0, -s.ears);
    ear.rotation.z = side * (0.17 + 0.8 * up - 0.13 * down + s.flap);
    ear.rotation.x = -0.32 * down + 0.12 * up;
  });

  rig.tail.rotation.set(s.tail * DEG, s.wag * 0.55 * Math.sin(s.beat), 0);
  rig.tail2.rotation.set(s.tail * DEG * 0.4, s.wag * 0.45 * Math.sin(s.beat - 0.9), 0);

  rig.bone.visible = bone > 0.02;
  rig.bone.scale.setScalar(Math.max(0.001, bone));
  rig.bone.rotation.set(0, s.skew * DEG, 0.1);
}

AFRAME.registerComponent('toydog', {
  schema: {
    /** How tall he stands, to the top of his head, in metres. */
    size: { type: 'number', default: 1 },
    coat: { type: 'color', default: '#e8993c' },
    cream: { type: 'color', default: '#ffddb0' },
    ear: { type: 'color', default: '#8a5230' },
    collar: { type: 'color', default: '#e2463c' },

    /*
     * His part: each is "second value, second value, …" of the step, eased
     * from one to the next and held after the last.
     */
    /** How hard he is walking (0: standing, 1: a walk). His legs go by how far he has gone, `stride` metres to a step. */
    walk: { type: 'string', default: '' },
    stride: { type: 'number', default: 0.62 },
    /** Degrees his nose is down (up is negative), his head is turned to his own left, and cocked to one side. */
    nod: { type: 'string', default: '' },
    look: { type: 'string', default: '' },
    tilt: { type: 'string', default: '' },
    /** Degrees his mouth is open. */
    jaw: { type: 'string', default: '' },
    /** His ears: 1 pricked, 0 as they hang, -1 drooping. */
    ears: { type: 'string', default: '' },
    /** Degrees his tail is carried over the level, and how hard it wags (0–1). */
    tail: { type: 'string', default: '' },
    wag: { type: 'string', default: '' },
    /** His brows: 1 eager, 0 easy, -1 sad. How wide his eyes are (1: as they are), and degrees they look down. */
    brow: { type: 'string', default: '' },
    eyes: { type: 'string', default: '' },
    gaze: { type: 'string', default: '' },
    /** How far he bows his chest to the ground (0–1). */
    bow: { type: 'string', default: '' },
    /** The bone in his mouth: 1 when he has it, 0 when he has not. And degrees it is askew in his jaws. */
    hold: { type: 'string', default: '' },
    skew: { type: 'number', default: 0 },

    /** He has a picture in the water under him (`dogwater` says where the water is). */
    mirror: { type: 'boolean', default: false },
    /** How strongly the picture shows (0–1), and how big the bone in ITS mouth is beside his own. */
    seen: { type: 'string', default: '' },
    otherBone: { type: 'string', default: '' },
    /** Each dog blinks in his own time. */
    seed: { type: 'int', default: 1 },
  },

  init() {
    const d = this.data;
    const made = dogShapes(d.coat, d.cream, d.ear, d.collar);
    const scale = d.size / DOG_TALL;
    const group = new THREE.Group();

    this.rig = dogRig(made, flatMaterial(), eyeStuff());
    this.rig.root.scale.setScalar(scale);
    group.add(this.rig.root);

    if (d.mirror) {
      this.stuff = pictureStuff();
      this.other = dogRig(made, this.stuff, this.stuff);
      this.other.root.scale.setScalar(scale);
      for (const mesh of this.other.meshes) { noShadow(mesh); mesh.renderOrder = 2; mesh.frustumCulled = false; }
      this.holder = pictureHolder();
      this.holder.add(this.other.root);
      group.add(this.holder);
    }
    this.el.setObject3D('mesh', group);

    this.parts = {};
    for (const name of ['walk', 'nod', 'look', 'tilt', 'jaw', 'ears', 'tail', 'wag', 'brow', 'eyes', 'gaze', 'bow', 'hold', 'seen', 'otherBone']) this.parts[name] = keys(d[name]);
    this.every = 3.4 + ((d.seed * 7) % 6) * 0.37;
    this.late = (d.seed * 1.37) % this.every;
    this.state = { swing: [0, 0, 0, 0], lift: [0, 0, 0, 0] };
    this.where = new THREE.Vector3();
    this.tick();
  },

  tick() {
    if (!this.rig || !this.el.object3D.visible) return;
    const t = stepSeconds();
    const now = lessonSeconds();
    const p = this.parts;
    const s = this.state;

    // His legs go by the ground he has covered: two at a time, corner to corner, as a dog trots.
    const walk = valueAt(p.walk, t);
    const here = this.el.object3D.position;
    const phase = ((here.x + here.z) / this.data.stride) * Math.PI * 2;
    [0, Math.PI, Math.PI, 0].forEach((off, i) => {
      s.swing[i] = 0.5 * walk * Math.sin(phase + off);
      s.lift[i] = 0.1 * walk * Math.max(0, Math.cos(phase + off));
    });
    s.bob = 0.014 * walk * Math.abs(Math.sin(phase)) + 0.004 * Math.sin(now * 2.3 + this.late);
    s.flap = 0.07 * walk * Math.sin(phase * 2);

    s.bow = valueAt(p.bow, t);
    s.nod = valueAt(p.nod, t) + 1.2 * Math.sin(now * 1.9 + this.late) + 3 * walk * Math.sin(phase * 2);
    s.look = valueAt(p.look, t);
    s.tilt = valueAt(p.tilt, t);
    s.jaw = valueAt(p.jaw, t);
    s.ears = valueAt(p.ears, t);
    s.tail = valueAt(p.tail, t, 24);
    s.wag = valueAt(p.wag, t, 0.12);
    s.beat = now * 13;
    s.brow = valueAt(p.brow, t);
    s.eyes = valueAt(p.eyes, t, 1);
    s.gaze = valueAt(p.gaze, t);
    s.skew = this.data.skew;
    s.shut = (now + this.late) % this.every < 0.13;
    const hold = valueAt(p.hold, t);

    poseDog(this.rig, s, hold);
    if (this.other) {
      // His picture is there only while some of him is over the water.
      const seen = valueAt(p.seen, t, 1);
      const x = this.el.object3D.getWorldPosition(this.where).x, reach = this.data.size * 0.8;
      this.holder.visible = seen > 0.01 && x + reach > WATER.x0.value && x - reach < WATER.x1.value;
      this.stuff.uniforms.uStrength.value = seen;
      poseDog(this.other, s, hold * valueAt(p.otherBone, t, 1));
      reflect(this.el.object3D, this.holder);
    }
  },

  highlightAnchor() { return { radius: this.data.size * 0.6, thickness: 0.02, opacity: 0 }; },

  // His shapes are every dog's, and are kept.
  remove() {
    this.stuff?.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------- the water -- */

const ACROSS = 72;
const DROPS = 40;

AFRAME.registerComponent('dogwater', {
  schema: {
    /** Half of how wide the water is (x), and where its front and its back are (z), from its own place. */
    wide: { type: 'number', default: 1.25 },
    front: { type: 'number', default: 0.5 },
    back: { type: 'number', default: -0.5 },
    /** From the ground to the top of the water. */
    height: { type: 'number', default: 1 },
    /**
     * The second of the step something falls into it (-99: nothing does), and
     * where along it (x). Before the step began is a number below 0: the water
     * is still settling as the step opens.
     */
    splash: { type: 'number', default: -99 },
    splashX: { type: 'number', default: 0 },
    splashZ: { type: 'number', default: 0.2 },
    /** How tall a picture in this water is beside the real thing. */
    squash: { type: 'number', default: 0.63 },
    /** Seconds for the rings to die down to a third. */
    calm: { type: 'number', default: 1.5 },
    seed: { type: 'int', default: 4 },
  },

  init() {
    const { wide, front, back, height: h, seed } = this.data;
    const random = seeded(seed);
    const group = new THREE.Group();

    // What is behind and under the water: a wall of blue, deeper lower down, a bed of sand, and a few shafts of light.
    const solid = [];
    {
      const wall = new THREE.PlaneGeometry(wide * 2, h, 1, 8);
      solid.push({ geometry: wall, matrix: place(0, h / 2, back), color: '#55bdf0', shade: [0.62, 1.12] });
      for (const side of [-1, 1]) {
        // A finger's width in from the bank: two faces in one place flicker.
        solid.push({ geometry: new THREE.PlaneGeometry(front - back, h, 1, 8), matrix: place(side * (wide - 0.012), h / 2, (front + back) / 2, { ry: -side * HALF }), color: '#4fb4ea', shade: [0.6, 1.08] });
      }
      const floor = new THREE.PlaneGeometry(wide * 2, front - back);
      floor.rotateX(-HALF);
      solid.push({ geometry: floor, matrix: place(0, 0.004, (front + back) / 2), color: '#3492d6' });
    }
    const walls = noShadow(new THREE.Mesh(mergeParts(solid), new THREE.MeshBasicMaterial({ vertexColors: true })));
    group.add(walls);

    // The water itself: clear, a pale sheet in front and a paler one on top, and a white line where the two meet.
    const sheet = (rows, color, opacity) => {
      const geometry = new THREE.BufferGeometry();
      const position = new Float32Array((ACROSS + 1) * rows * 3);
      const index = [];
      for (let r = 0; r + 1 < rows; r += 1) {
        for (let i = 0; i < ACROSS; i += 1) {
          const a = r * (ACROSS + 1) + i, b = a + 1, c = a + ACROSS + 1, e = c + 1;
          index.push(a, c, b, b, c, e);
        }
      }
      geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
      geometry.setIndex(index);
      const mesh = noShadow(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide })));
      mesh.frustumCulled = false;
      group.add(mesh);
      return mesh;
    };
    this.glass = sheet(2, '#9fe3fb', 0.12);
    this.glass.renderOrder = 3;
    this.top = sheet(2, '#e4f8ff', 0.5);
    this.top.renderOrder = 4;
    this.line = sheet(2, '#ffffff', 0.92);
    this.line.renderOrder = 5;

    // The drops of a splash.
    const dropStuff = new THREE.MeshBasicMaterial({ color: '#f4fdff' });
    const drop = ball(0.042, 10, 8);
    this.drops = [];
    for (let i = 0; i < DROPS; i += 1) {
      const angle = -HALF + (random() - 0.5) * 2.3;
      const speed = 1.9 + random() * 2.2;
      const mesh = noShadow(new THREE.Mesh(drop, dropStuff));
      mesh.visible = false;
      mesh.scale.setScalar(0.6 + random() * 0.9);
      group.add(mesh);
      this.drops.push({ mesh, vx: Math.cos(angle) * speed * 0.55, vy: -Math.sin(angle) * speed, vz: (random() - 0.35) * 0.5, late: random() * 0.09, big: mesh.scale.x });
    }

    this.el.setObject3D('mesh', group);
    this.at = new THREE.Vector3();
    this.tick();
  },

  /** How high the water stands over its own level at `x`, `since` seconds after the splash. */
  wave(x, now, since) {
    let y = 0.006 * Math.sin(x * 4.1 + now * 1.4) + 0.004 * Math.sin(x * 9.3 - now * 2.1);
    if (since > 0) {
      const { splashX, calm } = this.data;
      const far = Math.abs(x - splashX);
      const reached = smooth((since * 1.15 + 0.12 - far) / 0.22);
      y += 0.062 * Math.exp(-since / calm) * Math.exp(-far * 0.45) * reached * Math.sin(far * 12 - since * 10.5);
    }
    return y;
  },

  tick() {
    if (!this.glass || !this.el.object3D.visible) return;
    const { wide, front, back, height: h, splash, splashX, splashZ, calm } = this.data;
    const t = stepSeconds();
    const now = lessonSeconds();
    const since = splash > -90 ? t - splash : -1;

    // Say where the water is, and how hard it is stirred, for every picture in it.
    this.el.object3D.getWorldPosition(this.at);
    WATER.time.value = now;
    WATER.squash = this.data.squash;
    WATER.level.value = this.at.y + h;
    WATER.floor.value = this.at.y;
    WATER.x0.value = this.at.x - wide;
    WATER.x1.value = this.at.x + wide;
    WATER.amp.value = 0.006 + (since > 0 ? 0.085 * Math.exp(-since / (calm * 1.15)) * smooth(since / 0.25) : 0);

    const glass = this.glass.geometry.attributes.position;
    const top = this.top.geometry.attributes.position;
    const line = this.line.geometry.attributes.position;
    for (let i = 0; i <= ACROSS; i += 1) {
      const x = -wide + (2 * wide * i) / ACROSS;
      const y = h + this.wave(x, now, since);
      glass.setXYZ(i, x, 0, front);
      glass.setXYZ(ACROSS + 1 + i, x, y, front);
      top.setXYZ(i, x, y, front);
      top.setXYZ(ACROSS + 1 + i, x, y, back);
      line.setXYZ(i, x, y - 0.016, front + 0.002);
      line.setXYZ(ACROSS + 1 + i, x, y + 0.006, front + 0.002);
    }
    glass.needsUpdate = true;
    top.needsUpdate = true;
    line.needsUpdate = true;

    for (const d of this.drops) {
      const age = since - d.late;
      const y = age > 0 ? d.vy * age - 4.9 * age * age : -1;
      d.mesh.visible = age > 0 && y > -0.02;
      if (!d.mesh.visible) continue;
      d.mesh.position.set(splashX + d.vx * age, h + y, splashZ + d.vz * age);
      d.mesh.scale.setScalar(d.big * (1 - 0.35 * clamp01(age / 0.9)));
    }
  },

  remove() {
    clear(this.el, ['mesh']);
  },
});

/* ------------------------------------------------------------ the bridge -- */

AFRAME.registerComponent('dogbridge', {
  schema: {
    /** Half of how long it is (x), how wide (z), how high its ends stand and how much higher its middle. */
    half: { type: 'number', default: 1.5 },
    width: { type: 'number', default: 0.7 },
    ends: { type: 'number', default: 1.1 },
    rise: { type: 'number', default: 0.1 },
    /** How high the handrail on its far side stands over it (0: none). */
    rail: { type: 'number', default: 0.42 },
    seed: { type: 'int', default: 7 },
  },

  init() {
    const { half, width, ends, rise, rail, seed } = this.data;
    const random = seeded(seed);
    const top = (x) => ends + rise * (1 - (x / half) ** 2);
    const lean = (x) => Math.atan((-2 * rise * x) / (half * half));
    const deck = [];
    const rest = [];

    // The planks, across the way, one beside the next along the arch: each a hair its own colour.
    const PLANK = 0.15;
    const count = Math.round((half * 2) / PLANK);
    const each = (half * 2) / count;
    const woods = ['#c98f55', '#bd8249', '#d39a5f', '#c2874e'];
    for (let i = 0; i < count; i += 1) {
      const x = -half + (i + 0.5) * each;
      deck.push({
        geometry: new THREE.BoxGeometry(each - 0.014, 0.04, width + (random() - 0.5) * 0.03),
        matrix: place(x, top(x) - 0.02, 0, { rz: lean(x) }),
        color: woods[Math.floor(random() * woods.length)], shade: [0.82, 1.05],
      });
    }
    // The two beams they lie on, a little darker, front and back.
    const PIECES = 18;
    for (const side of [-1, 1]) {
      for (let i = 0; i < PIECES; i += 1) {
        const x = -half + ((i + 0.5) * half * 2) / PIECES;
        deck.push({
          geometry: new THREE.BoxGeometry((half * 2) / PIECES + 0.012, 0.055, 0.06),
          matrix: place(x, top(x) - 0.04 - 0.0275, side * (width / 2 - 0.045), { rz: lean(x) }),
          color: '#9a6336', shade: [0.8, 1.04],
        });
      }
    }
    // The handrail, on the far side only: the dog walks in front of it.
    if (rail > 0) {
      const POSTS = 5;
      for (let i = 0; i < POSTS; i += 1) {
        const x = -half + 0.12 + (i * (half * 2 - 0.24)) / (POSTS - 1);
        rest.push({ geometry: new THREE.CylinderGeometry(0.034, 0.04, rail + 0.06, 10), matrix: place(x, top(x) + rail / 2 - 0.03, -width / 2 + 0.05), color: '#9a6336', shade: [0.84, 1.06] });
        rest.push({ geometry: ball(0.05, 10, 8), matrix: place(x, top(x) + rail + 0.01, -width / 2 + 0.05), color: '#b4783f', shade: [0.9, 1.06] });
      }
      for (let i = 0; i < PIECES; i += 1) {
        const x0 = -half + 0.12 + (i * (half * 2 - 0.24)) / PIECES, x1 = -half + 0.12 + ((i + 1) * (half * 2 - 0.24)) / PIECES;
        rest.push(...limb([x0, top(x0) + rail * 0.72, -width / 2 + 0.05], [x1, top(x1) + rail * 0.72, -width / 2 + 0.05], 0.022, 0.022, '#b4783f', [0.9, 1.05]));
      }
    }

    const group = new THREE.Group();
    const planks = mergeParts(deck);
    group.add(new THREE.Mesh(planks, flatMaterial()));
    if (rest.length) group.add(new THREE.Mesh(mergeParts(rest), flatMaterial()));

    // Its picture in the water: the planks and beams only.
    this.stuff = pictureStuff(0.45);
    this.stuff.uniforms.uStrength.value = 0.5;
    this.holder = pictureHolder();
    const picture = noShadow(new THREE.Mesh(planks, this.stuff));
    picture.renderOrder = 1;
    picture.frustumCulled = false;
    this.holder.add(picture);
    group.add(this.holder);

    this.el.setObject3D('mesh', group);
  },

  tick() {
    if (!this.holder || !this.el.object3D.visible) return;
    reflect(this.el.object3D, this.holder);
  },

  remove() {
    this.stuff?.dispose();
    clear(this.el, ['mesh']);
  },
});

/* -------------------------------------------------------------- the bank -- */

AFRAME.registerComponent('dogbank', {
  schema: {
    /** Where its inner end is (by the water) and its outer end (x), where its front and back are (z), and how high it stands. */
    inner: { type: 'number', default: -1.25 },
    outer: { type: 'number', default: -3.4 },
    front: { type: 'number', default: 0.5 },
    back: { type: 'number', default: -0.5 },
    height: { type: 'number', default: 1.08 },
    /** A tuft of tall grass on it, at this x (0: none): something lies hidden in it. */
    tuft: { type: 'number', default: 0 },
    grass: { type: 'color', default: '#7cc655' },
    earth: { type: 'color', default: '#c58b54' },
    seed: { type: 'int', default: 3 },
  },

  init() {
    const { inner, outer, front, back, height: h, tuft, grass, earth, seed } = this.data;
    const random = seeded(seed);
    const way = Math.sign(outer - inner);
    const long = Math.abs(outer - inner);
    const round = Math.min(0.55, long * 0.4);
    const parts = [];

    // A slice of the bank, drawn from the side and pushed back: flat on top, round at its outer end.
    // `k` is how far along it from the water; the outline goes up the inner end, along the top, and down round the outer end.
    const X = (k) => inner + way * k;
    const round_ = (shape, top, rx, ry, from, to) => {
      for (let i = 1; i <= 14; i += 1) {
        const a = from + ((to - from) * i) / 14;
        shape.lineTo(X(long - round + rx * Math.cos(a)), top - round + ry * Math.sin(a));
      }
    };
    const pushed = (shape, deep, z) => {
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false });
      geometry.translate(0, 0, z);
      return geometry;
    };
    {
      const top = h - 0.05;
      const shape = new THREE.Shape();
      shape.moveTo(X(0), 0);
      shape.lineTo(X(0), top);
      shape.lineTo(X(long - round), top);
      round_(shape, top, round, round, HALF, 0);
      shape.lineTo(X(long), 0);
      shape.closePath();
      parts.push({ geometry: pushed(shape, front - back, back), color: earth, shade: [0.78, 1.05] });
    }
    // The turf: a thick green crust over the top and down the round end, a little wider than the earth all round.
    {
      const thick = 0.13, grow = 0.035;
      const shape = new THREE.Shape();
      shape.moveTo(X(0), h);
      shape.lineTo(X(long - round), h);
      round_(shape, h, round + grow, round, HALF, 0);
      shape.lineTo(X(long + grow), 0);
      shape.lineTo(X(long - 0.085), 0);
      shape.lineTo(X(long - 0.085), h - round);
      round_(shape, h, round - 0.085, round - thick, 0, HALF);
      shape.lineTo(X(0), h - thick);
      shape.closePath();
      parts.push({ geometry: pushed(shape, front - back + 0.07, back - 0.035), color: grass, shade: [0.84, 1.08] });
    }
    // The turf hangs over the earth in round drips along the front.
    const edge = X;
    for (let k = 0.1; k < long - round; k += 0.2 + random() * 0.1) {
      parts.push({ geometry: ball(0.085 + random() * 0.03, 12, 8), matrix: place(edge(k), h - 0.14, front + 0.01, { sy: 0.8 + random() * 0.5, sz: 0.35 }), color: grass, shade: [0.82, 1.02] });
    }
    // Stones in the earth.
    for (let i = 0; i < 6; i += 1) {
      const k = 0.2 + random() * (long - round - 0.3);
      parts.push({ geometry: ball(0.05 + random() * 0.04, 10, 8), matrix: place(edge(k), 0.18 + random() * (h - 0.5), front, { sy: 0.7, sz: 0.3 }), color: mix(earth, '#fff1d6', 0.35 + random() * 0.2) });
    }
    // Small tufts along the back, and a few flowers: none where the dog walks.
    const blade = (x, z, tall, turn, color) => parts.push({ geometry: new THREE.ConeGeometry(0.028, tall, 5), matrix: place(x, h + tall / 2 - 0.02, z, { rz: turn, rx: (random() - 0.5) * 0.3 }), color, shade: [0.8, 1.1] });
    const greens = [mix(grass, '#2f8f3a', 0.35), mix(grass, '#d8f27a', 0.3), grass];
    for (let k = 0.3; k < long - round * 0.6; k += 0.42 + random() * 0.2) {
      for (let j = 0; j < 4; j += 1) blade(edge(k) + (j - 1.5) * 0.045, back + 0.1 + random() * 0.05, 0.13 + random() * 0.1, (j - 1.5) * 0.22, greens[j % 3]);
    }
    const blooms = ['#ffffff', '#ffd23f', '#ff8fb0'];
    for (let i = 0; i < 5; i += 1) {
      const k = 0.25 + random() * (long - round - 0.4);
      const x = edge(k), z = back + 0.07 + random() * 0.08;
      const tall = 0.1 + random() * 0.06;
      parts.push({ geometry: new THREE.CylinderGeometry(0.008, 0.008, tall, 5), matrix: place(x, h + tall / 2, z), color: greens[0] });
      parts.push({ geometry: ball(0.034, 10, 8), matrix: place(x, h + tall, z, { sy: 0.7 }), color: blooms[i % 3] });
      parts.push({ geometry: ball(0.015, 8, 6), matrix: place(x, h + tall + 0.012, z + 0.012), color: '#f4a21c' });
    }
    // The tall tuft: a thick bunch of long blades that something can lie in.
    if (tuft !== 0) {
      for (let j = 0; j < 16; j += 1) {
        const spread = (j / 15 - 0.5);
        const tall = 0.26 + random() * 0.2 - Math.abs(spread) * 0.16;
        const z = (front + back) / 2 - 0.1 + (random() - 0.5) * 0.26;
        blade(tuft + spread * 0.36, z, tall, -spread * 0.9 + (random() - 0.5) * 0.2, greens[j % 3]);
      }
    }

    clear(this.el, ['mesh']);
    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), flatMaterial()));
  },

  remove() { clear(this.el, ['mesh']); },
});

/* ------------------------------------------------------------ his house -- */

AFRAME.registerComponent('dogkennel', {
  schema: {
    /** How wide its front is, in metres; the rest follows. */
    size: { type: 'number', default: 0.9 },
    wall: { type: 'color', default: '#ffe2ad' },
    roof: { type: 'color', default: '#dd4b3e' },
  },

  init() {
    const { size, wall, roof } = this.data;
    const w = 0.5, tall = 0.62, deep = 0.42, peak = 0.4;
    const parts = [];
    // The house: its front has a gable, so the walls and the gable are one shape pushed back.
    const face = new THREE.Shape();
    face.moveTo(-w, 0); face.lineTo(w, 0); face.lineTo(w, tall); face.lineTo(0, tall + peak); face.lineTo(-w, tall); face.closePath();
    const house = new THREE.ExtrudeGeometry(face, { depth: deep * 2, bevelEnabled: false });
    house.translate(0, 0, -deep);
    parts.push({ geometry: house, color: wall, shade: [0.86, 1.05] });
    // The roof: two red boards that stand out past the walls.
    const slope = Math.atan2(peak, w), board = Math.hypot(w, peak) + 0.12;
    for (const side of [-1, 1]) {
      parts.push({
        geometry: new THREE.BoxGeometry(board, 0.06, deep * 2 + 0.2),
        matrix: place(side * (w / 2 + 0.035), tall + peak / 2 + 0.035, 0, { rz: -side * slope }),
        color: roof, shade: [0.9, 1.06],
      });
    }
    parts.push({ geometry: new THREE.CylinderGeometry(0.045, 0.045, deep * 2 + 0.22, 10), matrix: place(0, tall + peak + 0.045, 0, { rx: HALF }), color: mix(roof, '#7a1f18', 0.3) });
    // The door: a dark round-topped way in, with a pale edge.
    const door = (r, z, color) => {
      const shape = new THREE.Shape();
      shape.moveTo(-r, 0); shape.lineTo(-r, 0.3); shape.absarc(0, 0.3, r, Math.PI, 0, true); shape.lineTo(r, 0); shape.closePath();
      const geometry = new THREE.ShapeGeometry(shape, 14);
      geometry.translate(0, 0, z);
      parts.push({ geometry, color });
    };
    door(0.27, deep + 0.004, mix(wall, '#a8703a', 0.45));
    door(0.23, deep + 0.008, '#4a2c1c');
    // A bone painted over the door.
    parts.push({ geometry: boneGeometry().clone(), matrix: place(0, tall + 0.13, deep + 0.02, { sx: 0.5, sy: 0.5, sz: 0.12 }), color: '#fff7e4' });

    const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
    mesh.scale.setScalar(size / (w * 2));
    clear(this.el, ['mesh']);
    this.el.setObject3D('mesh', mesh);
  },

  remove() { clear(this.el, ['mesh']); },
});

/* ---------------------------------------------------------- what he thinks -- */

AFRAME.registerComponent('thinkbubble', {
  schema: {
    /** How wide the cloud is, in metres. */
    wide: { type: 'number', default: 0.9 },
    /** The second of the step it comes (it grows out of nothing), and how many bones are in it. */
    from: { type: 'number', default: 0 },
    bones: { type: 'int', default: 2 },
    /** Where the thinker's head is from the middle of the cloud: the small bubbles lead to it. */
    toX: { type: 'number', default: 0.6 },
    toY: { type: 'number', default: -0.5 },
  },

  init() {
    const { wide, bones, toX, toY } = this.data;
    const rim = '#8fb0d6';
    const white = [];
    const edge = [];
    // A cloud: round puffs side by side, each a flat disc, with a blue edge showing round the white.
    const puff = (x, y, r) => {
      white.push({ geometry: new THREE.CircleGeometry(r, 28), matrix: place(x, y, 0.004), color: '#ffffff' });
      edge.push({ geometry: new THREE.CircleGeometry(r + 0.02, 28), matrix: place(x, y, 0), color: rim });
    };
    for (const [x, y, r] of [[-0.3, -0.02, 0.19], [-0.12, 0.1, 0.21], [0.12, 0.12, 0.2], [0.31, 0.0, 0.19], [0.14, -0.11, 0.19], [-0.13, -0.12, 0.19], [0, 0, 0.22]]) puff(x, y, r);
    // Three small bubbles leading down to his head.
    const far = Math.hypot(toX, toY);
    [[0.52, 0.075], [0.7, 0.052], [0.85, 0.034]].forEach(([k, r]) => puff((toX * k * (far - 0.02)) / far, (toY * k * (far - 0.02)) / far, r));

    const cloud = new THREE.Group();
    const flat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const behind = noShadow(new THREE.Mesh(mergeParts(edge), flat));
    const front = noShadow(new THREE.Mesh(mergeParts(white), flat));
    front.renderOrder = 1;
    cloud.add(behind, front);
    // The bones he is thinking of, side by side: white on white, so each has a brown edge drawn round it.
    const edged = new THREE.MeshBasicMaterial({ color: '#8a5a30', side: THREE.BackSide });
    for (let i = 0; i < bones; i += 1) {
      const k = bones > 1 ? i / (bones - 1) - 0.5 : 0;
      const one = new THREE.Group();
      one.position.set(k * 0.4, k * 0.06, 0.06);
      one.rotation.z = (i % 2 ? -1 : 1) * 0.5;
      one.scale.set(0.5, 0.5, 0.2);
      const bone = noShadow(new THREE.Mesh(boneGeometry(), flatMaterial()));
      const line = noShadow(new THREE.Mesh(boneGeometry(), edged));
      line.scale.set(1.07, 1.22, 1.22);
      one.add(line, bone);
      cloud.add(one);
    }
    cloud.scale.setScalar(wide / 0.9);
    this.cloud = cloud;
    this.el.setObject3D('mesh', cloud);
    this.size = wide / 0.9;
    this.tick();
  },

  tick() {
    if (!this.cloud || !this.el.object3D.visible) return;
    const since = stepSeconds() - this.data.from;
    const grown = since <= 0 ? 0 : since < 0.22 ? 1.12 * smooth(since / 0.22) : 1.12 - 0.12 * smooth((since - 0.22) / 0.16);
    this.cloud.visible = grown > 0.001;
    this.cloud.scale.setScalar(Math.max(0.001, grown) * this.size);
    this.cloud.position.y = 0.012 * Math.sin(lessonSeconds() * 1.7);
  },

  remove() { clear(this.el, ['mesh']); },
});
