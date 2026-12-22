/**
 * The boatman, who poles the boat across.
 *
 * He is the old man of realturbanman. As he comes he is a statue leaning on
 * a stick; here he is given bones (river-skin.js), a long bamboo pole in
 * place of the stick, and something to do with it.
 *
 * ## What he does
 *
 * He stands on the board across the bow, turned to the water. The pole's
 * foot goes down to the river bed ahead of the bow and STAYS THERE, in the
 * land, while the boat slides past it: that is what poling a boat is. His
 * fist is on the pole, so as its foot falls behind, his arm and his back go
 * with it. Then the foot comes up off the bed, is swung forward, and goes
 * down again.
 *
 * ## What keeps him in time
 *
 * Not a clock: the boat. Where he is in a stroke is how far the boat has
 * come, divided into strokes (`PUNT.strokes` to a crossing). So he pushes
 * slowly as the boat eases off, quicker at its full pace, and not at all when
 * it is still; and since every headset has the boat in the same place, every
 * headset has his arm in the same place.
 *
 * When the boat is still he stands with the pole planted beside the bow and
 * his hand on it, which is also how each stroke begins and how the crossing
 * ends. If the boat is stopped part way through a stroke (the teacher goes
 * back a step), he is eased to that same stance as the boat loses its pace.
 *
 * ## How his arm finds the pole
 *
 * For every moment of a stroke the pole is a known line: from its foot on
 * the bed through where his hand is. The fist has to hold that line, and a
 * fist that holds a pole can still be turned about it, so of all the ways it
 * could be turned the one is taken that bends the wrist least. The elbow
 * then falls where the two arm bones put it. That is worked out once, for
 * sixty moments of a stroke, when he arrives; after that he is read off the
 * list, which costs a headset nothing.
 */

import { RIVER, RIDE, PUNT, strokeLength } from './river-plan.js';
import { skin, BODY, BONES } from './river-skin.js';

const { Vector3, Quaternion, Matrix4 } = THREE;

const V = (a) => new Vector3(a[0], a[1], a[2]);
const DEG = Math.PI / 180;
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const bone = Object.fromEntries(BONES.map((name, i) => [name, i]));

/** Which of the water's rings is the pole's (see RINGS in riverland.js: the fish have four and the ducks two). */
const RING = 6;

/** Moments of one stroke that are worked out; between them he is eased from one to the next. */
const MOMENTS = 60;

/**
 * One stroke, as a few moments of it: when (0 to 1 of the push, then 1 to 2
 * of bringing the pole forward), about where his fist is (metres, in his own
 * space: his left is +x, in front of him is +z), and how his body is held:
 * leaning forward, and turned to his left (degrees).
 */
const STROKE = [
  // when   fist x, y, z          lean  turn
  [0.00,    -0.05, 1.13, 0.38,    2,    11],
  [0.50,    -0.15, 1.10, 0.38,    8,    2],
  [1.00,    -0.23, 1.06, 0.40,    15,   -9],
  [1.50,    -0.13, 1.20, 0.38,    4,    4],
];

/** Which way his elbow goes as the arm folds, in his own space: down and out to his right. */
const ELBOW = [-0.6, -0.75, -0.1];

/** How far his head is turned to his right, to the child, from the way his feet point (degrees). */
const LOOK = 34;

/** His arm as it was modelled: how long its two bones are, which way they lie, and how the fist holds. */
function limb() {
  const shoulder = V(BODY.shoulder), elbow = V(BODY.elbow), wrist = V(BODY.wrist);
  return {
    shoulder,
    across: V(BODY.across).normalize(),
    held: V(BODY.grip).sub(wrist),
    upper: elbow.clone().sub(shoulder).normalize(),
    fore: wrist.clone().sub(elbow).normalize(),
    upperLong: elbow.distanceTo(shoulder),
    foreLong: wrist.distanceTo(elbow),
    out: V(ELBOW).normalize(),
  };
}

/**
 * A smooth round through the stroke's moments: any of their numbers, at any
 * point of the stroke (0 to 1, and round again).
 */
function round(keys) {
  const count = keys.length;
  const when = keys.map((k) => k[0]);
  const span = (i) => ((when[(i + 1) % count] - when[i]) + (i === count - 1 ? 1 : 0));
  return (at, column) => {
    const u = at - Math.floor(at);
    let i = count - 1;
    for (let k = 0; k < count; k += 1) if (u >= when[k]) i = k;
    const next = (i + 1) % count, before = (i + count - 1) % count, after = (next + 1) % count;
    const long = span(i), t = (u - when[i] + (u < when[i] ? 1 : 0)) / long;
    const p0 = keys[i][column], p1 = keys[next][column];
    // How fast it is changing at each end: the slope between its neighbours.
    const m0 = ((p1 - keys[before][column]) / (long + span(before))) * long;
    const m1 = ((keys[after][column] - p0) / (long + span(next))) * long;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * m1;
  };
}

/**
 * Where his arm's three bones go so that his fist holds the pole.
 *
 * @param arm      the arm as modelled (see `limb`)
 * @param chest    how the chest is turned
 * @param shoulder where the shoulder is now
 * @param hold     the point on the pole's middle line the fist holds
 * @param along    which way the pole runs (a unit, pointing up it)
 * @param before   how the fist was turned a moment ago, so it does not flip between two ways that are as good
 */
function reach(arm, chest, shoulder, hold, along, before) {
  const out = arm.out.clone().applyQuaternion(chest);
  const upperWas = arm.upper.clone().applyQuaternion(chest);
  const most = arm.upperLong + arm.foreLong - 0.004, least = Math.abs(arm.upperLong - arm.foreLong) + 0.03;
  const lie = new Quaternion(), roll = new Quaternion(), hand = new Quaternion();
  const wrist = new Vector3(), span = new Vector3(), toward = new Vector3(), side = new Vector3(), elbow = new Vector3();
  const foreNow = new Vector3(), upperNow = new Vector3(), wish = new Vector3(), axis = new Vector3();
  const upperTurn = new Quaternion(), foreTurn = new Quaternion(), rel = new Quaternion();

  const attempt = (way, angle) => {
    axis.copy(along).multiplyScalar(way);
    lie.setFromUnitVectors(arm.across, axis);
    hand.copy(roll.setFromAxisAngle(along, angle)).multiply(lie);
    wrist.copy(arm.held).applyQuaternion(hand).negate().add(hold);
    span.copy(wrist).sub(shoulder);
    const far = span.length();
    let strain = 0;
    if (far > most) strain += (far - most) ** 2 * 1200;
    if (far < least) strain += (least - far) ** 2 * 1200;
    const r = Math.min(most, Math.max(least, far));
    toward.copy(span).normalize();
    const cos = (arm.upperLong ** 2 + r * r - arm.foreLong ** 2) / (2 * arm.upperLong * r);
    const sin = Math.sqrt(Math.max(0, 1 - cos * cos));
    side.copy(out).addScaledVector(toward, -out.dot(toward));
    if (side.lengthSq() < 1e-6) side.set(0, -1, 0).addScaledVector(toward, toward.y);
    side.normalize();
    elbow.copy(shoulder).addScaledVector(toward, arm.upperLong * cos).addScaledVector(side, arm.upperLong * sin);
    upperNow.copy(elbow).sub(shoulder).normalize();
    foreNow.copy(wrist).sub(elbow).normalize();
    // The wrist: the forearm comes into the fist as it was modelled, or as near as can be.
    wish.copy(arm.fore).applyQuaternion(hand);
    const bend = wish.angleTo(foreNow);
    strain += bend * bend;
    upperTurn.setFromUnitVectors(upperWas, upperNow).multiply(chest);
    wish.copy(arm.fore).applyQuaternion(upperTurn);
    foreTurn.setFromUnitVectors(wish, foreNow).multiply(upperTurn);
    // And the forearm is not wrung: the fist is turned about it as little as may be.
    rel.copy(foreTurn).invert().premultiply(hand);
    let twist = 2 * Math.atan2(rel.x * foreNow.x + rel.y * foreNow.y + rel.z * foreNow.z, rel.w);
    if (twist > Math.PI) twist -= 2 * Math.PI;
    if (twist < -Math.PI) twist += 2 * Math.PI;
    strain += 0.15 * twist * twist;
    if (before) strain += 0.4 * hand.angleTo(before) ** 2;
    return { strain, twist, bend };
  };

  let best = { strain: Infinity, way: 1, angle: 0 };
  for (const way of [1, -1]) {
    for (let n = 0; n < 36; n += 1) {
      const angle = (n / 36) * Math.PI * 2;
      const { strain } = attempt(way, angle);
      if (strain < best.strain) best = { strain, way, angle };
    }
  }
  // Nearer than ten degrees.
  for (const step of [4, 1.5, 0.5]) {
    for (const d of [-step, step]) {
      const angle = best.angle + d * DEG;
      const { strain } = attempt(best.way, angle);
      if (strain < best.strain) best = { strain, way: best.way, angle };
    }
  }

  const { twist, bend } = attempt(best.way, best.angle);
  // Half the turn of the fist is taken up along the forearm, as a real forearm does.
  foreTurn.premultiply(new Quaternion().setFromAxisAngle(foreNow, twist * 0.5));
  return {
    bend, twist,
    upper: { at: shoulder.clone(), turn: upperTurn.clone() },
    fore: { at: elbow.clone(), turn: foreTurn.clone() },
    hand: { at: wrist.clone(), turn: hand.clone() },
  };
}

/**
 * Every moment of a stroke: where each bone is and how it is turned, and
 * where the pole is. In his own space.
 */
function strokes() {
  const arm = limb();
  const waist = V(BODY.waist), neck = V(BODY.neck);
  const push = PUNT.push, D = strokeLength();
  // The stroke's moments are written as 0..1 of the push and 1..2 of the return: as parts of the whole stroke.
  const keys = STROKE.map(([when, ...rest]) => [when <= 1 ? when * push : push + (when - 1) * (1 - push), ...rest]);
  const path = round(keys);

  const stand = V(PUNT.stand);
  const toHim = new Quaternion().setFromAxisAngle(Y, -PUNT.turn * DEG);
  const bed = RIVER.level - PUNT.deep;

  /** The pole's foot at a point of the stroke, and how far it is off the bed (0 to 1). In his own space. */
  const footAt = (u) => {
    let z = u * D, up = 0;
    if (u > push) {
      // Brought forward: it leaves the bed going the way it was going, and comes back down to it going the same way.
      const v = (u - push) / (1 - push), v2 = v * v, v3 = v2 * v;
      const gone = push * D, pace = D * (1 - push);
      z = (2 * v3 - 3 * v2 + 1) * gone + (v3 - 2 * v2 + v) * pace + (v3 - v2) * pace;
      up = Math.sin(Math.PI * v) ** 2;
    }
    return { foot: new Vector3(PUNT.side, bed + PUNT.lift * up, PUNT.plant + z).sub(stand).applyQuaternion(toHim), up };
  };

  // How far up the pole his fist is: where it is when the pole is put down.
  const grip = new Vector3(path(0, 1), path(0, 2), path(0, 3)).distanceTo(footAt(0).foot);

  const moments = [];
  let was = null;
  // Twice round, so the first moment follows on from the last as every other follows the one before it.
  for (let turn = 0; turn < 2; turn += 1) {
    for (let i = 0; i < MOMENTS; i += 1) {
      const u = i / MOMENTS;
      const chest = new Quaternion().setFromAxisAngle(Y, path(u, 5) * DEG)
        .multiply(new Quaternion().setFromAxisAngle(X, path(u, 4) * DEG));
      const carried = (p) => p.clone().sub(waist).applyQuaternion(chest).add(waist);

      // The pole runs from its foot toward where his fist is wanted; his fist
      // is then put ON it, as far up it as it always is (but for a little it
      // is let slip through his fingers as the pole is lifted).
      const { foot, up } = footAt(u);
      const along = new Vector3(path(u, 1), path(u, 2), path(u, 3)).sub(foot).normalize();
      const hold = foot.clone().addScaledVector(along, grip - PUNT.slip * up);
      const held = reach(arm, chest, carried(arm.shoulder), hold, along, was);
      was = held.hand.turn;

      // His head stays up as his back leans, and is turned to the child whichever way his chest is.
      const head = new Quaternion().setFromAxisAngle(Y, -LOOK * DEG)
        .multiply(new Quaternion().setFromAxisAngle(X, 0.3 * path(u, 4) * DEG));

      const bones = new Array(BONES.length);
      bones[bone.rest] = { at: new Vector3(), turn: new Quaternion() };
      bones[bone.chest] = { at: waist.clone(), turn: chest };
      bones[bone.head] = { at: carried(neck), turn: head };
      bones[bone.upper] = held.upper;
      bones[bone.fore] = held.fore;
      bones[bone.hand] = held.hand;
      moments[i] = { bones, foot, along, hold, bend: held.bend, twist: held.twist };
    }
  }
  return moments;
}

/** The pole: bamboo, a little thicker at its foot, a ring at every joint. Its foot is at 0 and it stands up +y. */
function bamboo() {
  const cane = new THREE.Color('#9c8450'), joint = new THREE.Color('#6a5630'), wet = new THREE.Color('#5d4c2c');
  const SIDES = 7, LENGTHS = 12;
  const position = [], normal = [], color = [], index = [];
  const tint = new THREE.Color();
  const wideAt = (y) => PUNT.thick + (PUNT.thin - PUNT.thick) * (y / PUNT.long);
  const hoop = (y, wide, shade) => {
    for (let s = 0; s < SIDES; s += 1) {
      const a = (s / SIDES) * Math.PI * 2;
      position.push(Math.cos(a) * wide, y, Math.sin(a) * wide);
      normal.push(Math.cos(a), 0, Math.sin(a));
      color.push(shade.r, shade.g, shade.b);
    }
  };
  const band = (base) => {
    for (let s = 0; s < SIDES; s += 1) {
      const a = base + s, b = base + (s + 1) % SIDES;
      index.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
    }
  };
  for (let r = 0; r <= LENGTHS; r += 1) {
    const y = (r / LENGTHS) * PUNT.long;
    // The length that goes under the water is dark with it.
    tint.copy(cane).lerp(wet, 1 - Math.min(1, Math.max(0, (y - (PUNT.deep - 0.1)) / 0.5)));
    hoop(y, wideAt(y), tint);
    if (r < LENGTHS) band(r * SIDES);
  }
  // The joints: a narrow band standing a little proud, every hand and a half.
  for (let y = 0.22; y < PUNT.long - 0.05; y += 0.36) {
    const base = position.length / 3;
    hoop(y - 0.007, wideAt(y) + 0.0028, joint);
    hoop(y + 0.007, wideAt(y) + 0.0028, joint);
    band(base);
  }
  // Its top is closed: the child looks up at it.
  const cap = position.length / 3;
  hoop(PUNT.long, PUNT.thin, cane);
  position.push(0, PUNT.long + 0.004, 0); normal.push(0, 1, 0); color.push(joint.r, joint.g, joint.b);
  for (let s = 0; s < SIDES; s += 1) index.push(cap + s, cap + SIDES, cap + (s + 1) % SIDES);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  return geometry;
}

AFRAME.registerComponent('boatman', {
  init() {
    this.onLoad = () => this.fit();
    this.el.addEventListener('model-loaded', this.onLoad);
    this.el.setAttribute('gltf-model', 'assets/models/realturbanman.glb');

    /** Seconds into the step, for the small things he does standing still: the lesson's clock, the same on every headset. */
    this.clock = 0;
    this.stage = this.el.parentNode;
    this.onStep = (event) => { this.clock = event.detail.at; };
    this.stage.addEventListener('lesson-step', this.onStep);

    this.footNow = new Vector3();
    this.alongNow = new Vector3();
    this.spare = new Quaternion();
    this.nod = new Quaternion();
    this.spot = new Vector3();
  },

  /** The ring that points at him lies round his feet, the size it would be round any standing man. */
  highlightAnchor() {
    return { radius: 0.4, thickness: 0.045 };
  },

  /** Give him his bones and his pole. */
  fit() {
    const model = this.el.getObject3D('mesh');
    if (!model || this.body) return;
    let shell = null;
    model.traverse((o) => { if (o.isMesh && !shell) shell = o; });
    if (!shell) return;

    // The shell as he stands, in metres, whatever the file has it nested in.
    this.el.object3D.updateWorldMatrix(true, true);
    const toHim = new Matrix4().copy(this.el.object3D.matrixWorld).invert().multiply(shell.matrixWorld);
    const geometry = shell.geometry.clone().applyMatrix4(toHim);
    const made = skin({ position: geometry.getAttribute('position').array, index: geometry.index.array });
    geometry.setAttribute('skinIndex', new THREE.BufferAttribute(made.bones, 4));
    geometry.setAttribute('skinWeight', new THREE.BufferAttribute(made.shares, 4));
    geometry.setIndex(made.index);

    // The bones. None hangs from another: each is put where it goes, which is all a skin asks of a bone.
    const joints = [[0, 0, 0], BODY.waist, BODY.neck, BODY.shoulder, BODY.elbow, BODY.wrist];
    this.rig = new THREE.Group();
    this.bones = joints.map((at, i) => {
      const made = new THREE.Bone();
      made.name = BONES[i];
      made.position.fromArray(at);
      this.rig.add(made);
      return made;
    });

    // In place of the stiff shell, under whatever it hung from, undone back to his own space.
    const body = new THREE.SkinnedMesh(geometry, shell.material);
    body.name = 'boatman';
    body.castShadow = shell.castShadow;
    body.receiveShadow = shell.receiveShadow;
    // His arm goes further than the statue's did; what is on screen is asked of the boat he stands in, not of him.
    body.frustumCulled = false;
    const holder = new THREE.Group();
    holder.matrix.copy(new Matrix4().copy(shell.parent.matrixWorld).invert().multiply(this.el.object3D.matrixWorld));
    holder.matrix.decompose(holder.position, holder.quaternion, holder.scale);
    shell.parent.add(holder);
    holder.add(this.rig, body);
    shell.parent.remove(shell);
    shell.geometry.dispose();
    holder.updateWorldMatrix(true, true);
    body.bind(new THREE.Skeleton(this.bones));
    this.body = body;

    // The pole is his, but it is not him: hung beside him in the land and kept
    // with him, so that his name goes over his head and not over its top, and
    // the ring round his feet is the size of a man.
    this.poleMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
    this.pole = new THREE.Mesh(bamboo(), this.poleMaterial);
    this.pole.frustumCulled = false;
    this.held = new THREE.Group();
    this.held.add(this.pole);
    this.el.object3D.parent.add(this.held);

    this.moments = strokes();
    // Where the pole goes into the water as it is put down, from where he stands.
    const { foot, along } = this.moments[0];
    this.entry = foot.clone().addScaledVector(along, (RIVER.level - PUNT.stand[1] - foot.y) / along.y);
    this.el.components.shadowed?.apply();
    this.show(0, 0);
  },

  /**
   * Stand him as he is at `stroke` (0 to 1 of one stroke), `busy` of the way
   * from standing still (0) to poling (1).
   */
  show(stroke, busy) {
    if (!this.moments) return;
    const at = (stroke - Math.floor(stroke)) * MOMENTS;
    const i = Math.floor(at) % MOMENTS, part = at - Math.floor(at);
    const from = this.moments[i], to = this.moments[(i + 1) % MOMENTS], still = this.moments[0];

    for (let k = 0; k < this.bones.length; k += 1) {
      const made = this.bones[k];
      made.position.copy(from.bones[k].at).lerp(to.bones[k].at, part);
      made.quaternion.copy(from.bones[k].turn).slerp(to.bones[k].turn, part);
      if (busy < 1) {
        made.position.lerp(still.bones[k].at, 1 - busy);
        made.quaternion.slerp(still.bones[k].turn, 1 - busy);
      }
    }
    this.footNow.copy(from.foot).lerp(to.foot, part);
    this.alongNow.copy(from.along).lerp(to.along, part);
    if (busy < 1) {
      this.footNow.lerp(still.foot, 1 - busy);
      this.alongNow.lerp(still.along, 1 - busy);
    }
    this.alongNow.normalize();
    this.pole.position.copy(this.footNow);
    this.pole.quaternion.setFromUnitVectors(Y, this.alongNow);
  },

  tick(_, delta) {
    if (!this.moments) return;
    this.clock += Math.min(delta, 100) / 1000;
    const travel = this.stage?.components?.travel;
    const here = travel?.here;
    const gone = here ? Math.hypot(here.x, here.z) : 0;
    const pace = travel?.speed ?? 0;
    // Poling when the boat has some pace; standing when it has none.
    const k = Math.min(1, Math.max(0, pace / (RIDE.pace * 0.45)));
    const busy = k * k * (3 - 2 * k);
    const stroke = gone / strokeLength();
    this.show(stroke, busy);

    // Standing, he looks about him a little: at the child, at the water, back again.
    const t = this.clock;
    const head = this.bones[bone.head];
    this.nod.setFromAxisAngle(Y, (Math.sin(t * 0.37) * 5 + Math.sin(t * 0.21 + 1.3) * 4) * DEG * (1 - 0.6 * busy));
    head.quaternion.multiply(this.nod);
    this.nod.setFromAxisAngle(X, Math.sin(t * 0.29 + 0.6) * 2.2 * DEG);
    head.quaternion.multiply(this.nod);

    // The pole goes where he goes, and is hidden when he is.
    const el = this.el.object3D;
    this.held.position.copy(el.position);
    this.held.quaternion.copy(el.quaternion);
    this.held.scale.copy(el.scale);
    this.held.visible = el.visible;

    // A ring on the water where the pole went in, spreading from that place
    // in the river while the boat goes on. (The boat was part of a stroke
    // back along its way when the pole was last put down.)
    this.water ??= this.el.sceneEl.querySelector('[riverwater]')?.components.riverwater ?? null;
    if (!this.water?.ring || !here) return;
    const part = stroke - Math.floor(stroke);
    const back = gone > 1e-6 ? (part * strokeLength()) / gone : 0;
    this.spot.copy(this.entry).applyQuaternion(el.quaternion).add(el.position);
    this.water.ring(RING, this.spot.x - here.x * back, this.spot.z - here.z * back, busy > 0.05 && el.visible ? (part * strokeLength()) / RIDE.pace : -1, 0.5 * busy);
  },

  remove() {
    this.el.removeEventListener('model-loaded', this.onLoad);
    this.stage?.removeEventListener('lesson-step', this.onStep);
    this.water?.ring?.(RING, 0, 0, -1, 0);
    if (this.held) {
      this.held.parent?.remove(this.held);
      this.pole.geometry.dispose();
      this.poleMaterial.dispose();
    }
    if (this.body) {
      this.body.geometry.dispose();
      this.body.skeleton.dispose();
    }
    this.el.removeAttribute('gltf-model');
  },
});
