/**
 * People that move.
 *
 * The figures in people.js were statues: one mesh, baked in one pose. A yard
 * of statues is a photograph of a school, and a child who has walked into a
 * school that morning knows the difference at once. So a figure can now be
 * given a skeleton.
 *
 * ## One mesh, thirteen bones
 *
 * The figure is still drawn as it always was, as a list of simple parts, and
 * still merged into one mesh: a moving child costs one instruction to the
 * graphics chip, the same as a still one. What is new is that every part
 * says which bone carries it (the shin, the left forearm, the head), and the
 * chip moves each part with its bone. A part belongs wholly to one bone: a
 * toy's joints are balls and sockets, not skin, and a ball sits in every
 * knee and elbow so a bent limb stays closed.
 *
 * ## A pose is thirty numbers
 *
 * How far the hips have sunk, how far the chest has turned, how much each
 * knee is bent. Nothing more. A walk, a wave and a sit are each a small sum
 * that fills those numbers in from the time (see people-moves.js), and going
 * from one to the other is sliding thirty numbers. Nothing is stored between
 * frames, so a figure is in the same pose at the same moment on every
 * headset in the room.
 *
 * ## Feet are put down, not swung
 *
 * A leg swung by its angles skates: the foot goes where the sums send it and
 * the ground has no say. Here it is the other way round. A move says where
 * on the ground the ankle is (`plant`) and the knee and the hip are worked
 * out to reach it. A foot that is down stays exactly where it was put.
 */

import { flatMaterial, mergeParts } from './terrain.js';

/** The bones, hips first: every bone comes after the one it hangs from. */
export const BONES = ['hips', 'chest', 'head', 'armR', 'foreR', 'armL', 'foreL', 'thighR', 'shinR', 'footR', 'thighL', 'shinL', 'footL'];

/** Which bone each bone hangs from. The hips hang from nothing. */
export const HANGS_FROM = {
  chest: 'hips', head: 'chest',
  armR: 'chest', foreR: 'armR', armL: 'chest', foreL: 'armL',
  thighR: 'hips', shinR: 'thighR', footR: 'shinR',
  thighL: 'hips', shinL: 'thighL', footL: 'shinL',
};

/**
 * Where each number of a pose lives.
 *
 *   hips     x y z: how far they are from where they rest, in metres;
 *            lean (forwards), turn (to the figure's +x side), tilt
 *   chest    lean, turn, tilt, measured from the hips
 *   head     nod (down), turn, tilt, measured from the chest
 *   an arm   swing (forwards), out (away from the body), twist (the elbow
 *            turned to fold across the chest), elbow (bent)
 *   a leg    lift (the thigh forwards), out, twist, knee (bent), foot (toes down)
 *
 * All angles in radians. `R` is the figure's +x side, as in people.js.
 */
export const AT = {
  x: 0, y: 1, z: 2, lean: 3, turn: 4, tilt: 5,
  chest: 6, head: 9,
  armR: 12, armL: 16,
  legR: 20, legL: 25,
};

/** How many numbers a pose is. */
export const POSE = 30;

export const newPose = () => new Float32Array(POSE);

/**
 * Give a drawn figure its skeleton.
 *
 * @param {{groups: object, joints: object, size: object}} drawn  `figure({ rig: true })` from people.js
 * @returns {object} the figure: `mesh` to put in the scene, and what the moves need
 */
export function rigged({ groups, joints, size }) {
  const parts = Object.values(groups).flat();
  // `mergeParts` lays the parts end to end, each as loose triangles, so how
  // many corners each has is known before it runs.
  const counts = parts.map((part) => part.geometry.index?.count ?? part.geometry.getAttribute('position').count);
  const owners = parts.map((part) => Math.max(0, BONES.indexOf(part.bone)));

  const geometry = mergeParts(parts);
  const corners = geometry.getAttribute('position').count;
  const bone = new Uint16Array(corners * 4);
  const hold = new Float32Array(corners * 4);
  let at = 0;
  counts.forEach((count, i) => {
    for (let k = 0; k < count; k += 1, at += 1) {
      bone[at * 4] = owners[i];
      hold[at * 4] = 1;
    }
  });
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bone, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(hold, 4));
  // The chip decides whether a figure is in view from this ball, and the
  // ball was measured standing with arms down: room for an arm held up.
  geometry.boundingSphere.radius *= 1.3;

  const mesh = new THREE.SkinnedMesh(geometry, flatMaterial());
  const bones = {};
  for (const name of BONES) {
    bones[name] = new THREE.Bone();
    bones[name].name = name;
    // A limb is twisted about its own length first, then held out, then
    // swung: the order in which a shoulder really is a shoulder. The trunk
    // and the head are turned last, so a nod is a nod whichever way they face.
    bones[name].rotation.order = ['hips', 'chest', 'head'].includes(name) ? 'YXZ' : 'XZY';
  }
  for (const name of BONES) {
    const parent = HANGS_FROM[name];
    const [x, y, z] = joints[name];
    const [px, py, pz] = parent ? joints[parent] : [0, 0, 0];
    bones[name].position.set(x - px, y - py, z - pz);
    (parent ? bones[parent] : mesh).add(bones[name]);
  }
  mesh.bind(new THREE.Skeleton(BONES.map((name) => bones[name])));

  const between = (a, b) => Math.hypot(joints[a][0] - joints[b][0], joints[a][1] - joints[b][1], joints[a][2] - joints[b][2]);

  return {
    mesh,
    bones,
    rest: joints.hips,
    size: {
      ...size,
      thigh: between('thighR', 'shinR'),
      shin: between('shinR', 'footR'),
      upperArm: between('armR', 'foreR'),
      foreArm: between('foreR', 'handR'),
    },
    /** From the chest's own joint to the +x shoulder, and which way that arm hangs, as drawn. */
    shoulder: joints.armR.map((value, i) => value - joints.chest[i]),
    hang: joints.foreR.map((value, i) => (value - joints.armR[i]) / between('armR', 'foreR')),
    chestUp: joints.chest[1] - joints.hips[1],
    /** The pose it is in, and two more to work in: nothing is made while it moves. */
    pose: newPose(),
    spare: [newPose(), newPose()],
  };
}

/** Free what `rigged` made. The material is shared and stays. */
export function unrig(figure) {
  figure.mesh.removeFromParent();
  figure.mesh.geometry.dispose();
  figure.mesh.skeleton.dispose();
}

/** Put the figure in a pose. */
export function strike(figure, p = figure.pose) {
  const { bones, rest } = figure;
  bones.hips.position.set(rest[0] + p[AT.x], rest[1] + p[AT.y], rest[2] + p[AT.z]);
  bones.hips.rotation.set(p[AT.lean], p[AT.turn], p[AT.tilt]);
  bones.chest.rotation.set(p[AT.chest], p[AT.chest + 1], p[AT.chest + 2]);
  bones.head.rotation.set(p[AT.head], p[AT.head + 1], p[AT.head + 2]);
  for (let s = 1; s >= -1; s -= 2) {
    const a = s > 0 ? AT.armR : AT.armL;
    bones[s > 0 ? 'armR' : 'armL'].rotation.set(-p[a], -s * p[a + 2], s * p[a + 1]);
    bones[s > 0 ? 'foreR' : 'foreL'].rotation.set(-p[a + 3], 0, 0);
    const l = s > 0 ? AT.legR : AT.legL;
    bones[s > 0 ? 'thighR' : 'thighL'].rotation.set(-p[l], s * p[l + 2], s * p[l + 1]);
    bones[s > 0 ? 'shinR' : 'shinL'].rotation.set(p[l + 3], 0, 0);
    bones[s > 0 ? 'footR' : 'footL'].rotation.set(p[l + 4], 0, 0);
  }
}

/** Every number to nought: standing as drawn, arms down. */
export function still(p) {
  p.fill(0);
  return p;
}

/** Part of the way from one pose to another, into `out` (which may be either). */
export function between(out, a, b, part) {
  const k = part <= 0 ? 0 : part >= 1 ? 1 : part * part * (3 - 2 * part);
  for (let i = 0; i < POSE; i += 1) out[i] = a[i] + (b[i] - a[i]) * k;
  return out;
}

const clamp = (value, low, high) => (value < low ? low : value > high ? high : value);

const toAnkle = new THREE.Vector3();
const hipsTurn = new THREE.Quaternion();
const hipsAngles = new THREE.Euler(0, 0, 0, 'YXZ');

/**
 * Put a foot down.
 *
 * `x y z` is where the ankle is, measured from the spot on the ground the
 * figure stands on, and `pitch` is how far the toes point down (less than
 * nought: toes up, as a heel lands). The hips must already be where the pose
 * wants them: the leg is bent to reach from there, knee forwards, and the
 * foot is turned back so it lies as asked whatever the leg above it does.
 *
 * Out of reach, the leg goes as straight as it may and the foot comes up
 * short: a move that asks for that has put the hips too high.
 */
export function plant(figure, p, s, x, y, z, pitch = 0) {
  const { rest, size } = figure;

  // From the hip joint to the ankle, as the hips themselves see it.
  toAnkle.set(x - rest[0] - p[AT.x], y - rest[1] - p[AT.y], z - rest[2] - p[AT.z]);
  hipsAngles.set(p[AT.lean], p[AT.turn], p[AT.tilt]);
  toAnkle.applyQuaternion(hipsTurn.setFromEuler(hipsAngles).invert());
  toAnkle.x -= s * size.hipWide;

  const far = Math.max(toAnkle.length(), 1e-6);
  const reach = clamp(far, Math.abs(size.thigh - size.shin) + 1e-3, (size.thigh + size.shin) * 0.9995);
  // The triangle hip, knee, ankle: two sides are bone, the third is `reach`.
  const atKnee = Math.acos(clamp((size.thigh ** 2 + size.shin ** 2 - reach ** 2) / (2 * size.thigh * size.shin), -1, 1));
  const atHip = Math.acos(clamp((size.thigh ** 2 + reach ** 2 - size.shin ** 2) / (2 * size.thigh * reach), -1, 1));
  // How far back of straight down the line to the ankle lies.
  const back = Math.atan2(-toAnkle.z, -toAnkle.y);

  const l = s > 0 ? AT.legR : AT.legL;
  p[l] = atHip - back;
  p[l + 1] = s * Math.asin(clamp(toAnkle.x / far, -1, 1));
  p[l + 2] = 0;
  p[l + 3] = Math.PI - atKnee;
  p[l + 4] = pitch + p[l] - p[l + 3] - p[AT.lean];
}

/**
 * The highest the hips can be and still reach an ankle at `y z` with a leg
 * that is not quite straight (`slack` of its length kept in hand). A walk
 * asks this for the feet that are down and takes the lower answer, and that
 * is where the small rise and fall of a walking body comes from: nobody put
 * it in.
 */
export function hipsOver(figure, y, z, slack = 0.008) {
  const leg = (figure.size.thigh + figure.size.shin) * (1 - slack);
  return y + Math.sqrt(Math.max(0, leg * leg - z * z));
}

const target = new THREE.Vector3();
const pole = new THREE.Vector3();
const upper = new THREE.Vector3();
const lower = new THREE.Vector3();
const across = new THREE.Vector3();
const axis = new THREE.Vector3();
const hang = new THREE.Vector3();
const hangAcross = new THREE.Vector3();
const AHEAD = new THREE.Vector3(0, 0, 1);
const posed = new THREE.Matrix4();
const drawn = new THREE.Matrix4();
const armAngles = new THREE.Euler(0, 0, 0, 'XZY');
const chestTurn = new THREE.Quaternion();
const trunkAngles = new THREE.Euler(0, 0, 0, 'YXZ');

/**
 * Put a hand somewhere.
 *
 * `x y z` is where, measured from the middle of the chest and in the chest's
 * own directions (+x the figure's +x side, +y up the body, +z in front of
 * it), so "palms together in front of the chest" is the same place whether
 * the figure is standing, walking or sitting on the floor. The shoulder and
 * the elbow are worked out to reach it, the elbow hanging down and a little
 * out, as an elbow does.
 *
 * `much` is how far to go, from the arm the pose already has (0) to the
 * place (1), so a hand can be raised and lowered and not flicked.
 */
export function grasp(figure, p, s, x, y, z, much = 1, elbowOut = 0.55) {
  const { size, shoulder } = figure;
  const a = size.upperArm, b = size.foreArm;

  target.set(x - s * shoulder[0], y - shoulder[1], z - shoulder[2]);
  const far = Math.max(target.length(), 1e-6);
  const reach = clamp(far, Math.abs(a - b) + 1e-3, (a + b) * 0.999);
  target.multiplyScalar(1 / far);

  const bend = Math.PI - Math.acos(clamp((a * a + b * b - reach * reach) / (2 * a * b), -1, 1));
  const lift = Math.acos(clamp((a * a + reach * reach - b * b) / (2 * a * reach), -1, 1));

  // Which side of the line from shoulder to hand the elbow goes: down, out
  // from the body and a little behind.
  pole.set(s * elbowOut, -0.75, -0.3);
  pole.addScaledVector(target, -pole.dot(target));
  if (pole.lengthSq() < 1e-8) pole.set(s, 0, 0);
  pole.normalize();

  upper.copy(target).multiplyScalar(Math.cos(lift)).addScaledVector(pole, Math.sin(lift));
  lower.copy(target).multiplyScalar(reach).addScaledVector(upper, -a).normalize();
  // The way the forearm leaves the line of the upper arm, and the hinge
  // that lets it.
  across.copy(lower).addScaledVector(upper, -lower.dot(upper));
  if (across.lengthSq() < 1e-8) across.copy(AHEAD).addScaledVector(upper, -upper.z);
  across.normalize();
  axis.crossVectors(across, upper);

  hang.set(s * figure.hang[0], figure.hang[1], figure.hang[2]);
  hangAcross.crossVectors(AHEAD, hang).normalize();
  drawn.makeBasis(hangAcross, hang, AHEAD).transpose();
  posed.makeBasis(axis, upper, across).multiply(drawn);
  armAngles.setFromRotationMatrix(posed, 'XZY');

  const i = s > 0 ? AT.armR : AT.armL;
  const k = much <= 0 ? 0 : much >= 1 ? 1 : much * much * (3 - 2 * much);
  p[i] += (-armAngles.x - p[i]) * k;
  p[i + 1] += (s * armAngles.z - p[i + 1]) * k;
  p[i + 2] += (-s * armAngles.y - p[i + 2]) * k;
  p[i + 3] += (bend - p[i + 3]) * k;
}

/**
 * Put a hand on a thing that is not part of the body: the rope of a swing.
 * `x y z` is where, measured from the spot on the ground the figure stands
 * on. The hips and the chest must already be as the pose wants them.
 */
export function graspAt(figure, p, s, x, y, z, much = 1) {
  const { rest } = figure;
  // Into the hips' own directions, up to the chest, into the chest's.
  target.set(x - rest[0] - p[AT.x], y - rest[1] - p[AT.y], z - rest[2] - p[AT.z]);
  trunkAngles.set(p[AT.lean], p[AT.turn], p[AT.tilt]);
  target.applyQuaternion(chestTurn.setFromEuler(trunkAngles).invert());
  target.y -= figure.chestUp;
  trunkAngles.set(p[AT.chest], p[AT.chest + 1], p[AT.chest + 2]);
  target.applyQuaternion(chestTurn.setFromEuler(trunkAngles).invert());
  grasp(figure, p, s, target.x, target.y, target.z, much);
}
