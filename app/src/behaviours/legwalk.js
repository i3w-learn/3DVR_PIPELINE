/**
 * A walk for a four-legged animal whose pack came without one.
 *
 * The Apatosaurus scan has a full skeleton and a single "animation" that
 * moves nothing. Sliding it across the grass would be worse than leaving it
 * still, and swinging its legs to a rhythm is still sliding: a foot that is
 * on the ground has to stay where it was put, and a swung leg does not know
 * where that is.
 *
 * So this works from the feet up. Each foot has a place on the ground. While
 * the body moves over it the foot does not move at all: the leg is bent to
 * reach it, whatever the body does. When the body has gone far enough that
 * the foot is left behind, the foot is picked up, carried forward to where it
 * will next be needed, and put down again. One foot at a time, back-left,
 * front-left, back-right, front-right: the walk of every heavy animal, three
 * feet always on the ground.
 *
 * Nothing here runs to a clock. A step is taken because the body went
 * somewhere, forward or round, so the feet are right at any speed, in a
 * turn on the spot, and when it starts and stops. The body is held as high
 * as the legs allow, so it sinks when they are spread and rises over a leg
 * that stands straight, which is where the weight in the walk comes from.
 *
 * The bones are named in the lesson because this rig's names are hexadecimal
 * and nobody should have to read them twice.
 */

/**
 * three.js renames nodes as it loads a glTF: spaces become underscores and
 * anything that is not a word character or a dash is dropped, so a bone the
 * file calls "Eye.R_010" is "EyeR_010" in the scene. A lesson names bones as
 * the file does; this looks them up the way the loader left them.
 */
function findBone(root, name) {
  const asIs = name.trim();
  if (!asIs) return null;
  return (
    root.getObjectByName(asIs) ??
    root.getObjectByName(asIs.replace(/\s/g, '_').replace(/[^\w-]/g, '')) ??
    null
  );
}

/** The order the feet are lifted in. Legs are listed front-left, front-right, back-left, back-right. */
const SEQUENCE = [2, 0, 3, 1];
/** The share of a stride each foot spends on the ground. Four feet at 0.8 leaves one in the air at most. */
const GROUNDED = 0.8;
/** How straight a leg that is carrying weight gets: a little short of locked, as a real knee is. */
const STRAIGHT = 0.992;
/** How straight a leg can be made at all. Past this the foot cannot be reached and leaves its mark. */
const LOCKED = 0.9995;
/**
 * The most the body turns over a planted foot, in radians, before that foot is
 * picked up. More, and in a turn on the spot one front foot is set down on
 * top of the other.
 */
const TWIST = 0.5;
/** The most steps a foot takes in a second, when nothing is forcing it. */
const QUICKEST = 1.5;
/**
 * How far the body may be made to crouch by one planted foot, as a share of
 * the leg, before that foot is picked up out of turn.
 */
const STRAINED = 0.07;

const X_AXIS = new THREE.Vector3(1, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);
const clamp = THREE.MathUtils.clamp;

/** How high a foot is, through its step: up quickly, down firmly. 0 at both ends, 1 in the middle. */
function arc(s) {
  const wave = Math.sin(Math.PI * s);
  return 0.5 * wave * (1 + wave);
}

/** How a foot is tipped through its step, in radians: toes trailing as it leaves, lifted as it lands. */
function tip(s) {
  const wave = Math.sin(Math.PI * s);
  return 0.8 * wave * wave * (1 - 1.7 * s);
}

AFRAME.registerComponent('legwalk', {
  // The feet are placed against where the body is, so whatever moves the
  // body has to have moved it first.
  after: ['wander'],

  schema: {
    /** The upper bone of each leg, the one that turns at the hip or shoulder: front-left, front-right, back-left, back-right. */
    hips: { type: 'array', default: [] },
    /** The lower bone of each leg, the one that turns at the knee or elbow. Same order. */
    knees: { type: 'array', default: [] },
    /** The foot bone of each leg, at the ankle or wrist. Same order. Left out, it is the knee's first child. */
    feet: { type: 'array', default: [] },
    /** The bone the whole body hangs from. It is what sinks, sways and rolls. */
    root: { type: 'string', default: '' },
    /** Metres of ground covered in one full cycle of the four feet, at the model's own size. 0 takes it from the length of the legs. */
    stride: { type: 'number', default: 0 },
    /** How high a foot is carried, in metres at the model's own size. 0 takes it from the length of the legs. */
    lift: { type: 'number', default: 0 },
    /** How far the body shifts away from the foot that is in the air, in metres at the model's own size. */
    sway: { type: 'number', default: 0.04 },
    /** Seconds between grazes, and how far the head goes down (degrees per neck bone). */
    grazeEvery: { type: 'number', default: 28 },
    grazeDip: { type: 'number', default: 3.4 },
    /**
     * Neck bones from the shoulders to the head, in order. A bone that a leg
     * hangs from is the chest, not the neck, and is left alone: nodding it
     * would pump the front legs up and down over their planted feet.
     */
    neck: { type: 'array', default: [] },
    /** Tail bones from the hips to the tip, in order. */
    tail: { type: 'array', default: [] },
    /** The lower jaw. */
    jaw: { type: 'string', default: '' },
    /** How far the head roams: degrees per neck bone, summed along the neck. */
    neckSway: { type: 'number', default: 1.6 },
    tailSway: { type: 'number', default: 2.2 },
    /** How wide the mouth opens when it chews, in degrees. */
    jawOpen: { type: 'number', default: 6 },
  },

  init() {
    this.bones = null;
    this.legs = null;
    this.reach = 1; // the shortest leg, hip to ankle, at the model's own size
    this.phase = 0; // strides walked so far, in radians: the tail swings to it
    this.blend = 0; // 0 still … 1 walking, eased
    this.turn = 0; // whose turn it is to step, as a place in SEQUENCE
    this.yaw = 0;
    this.yawRate = 0;
    this.pitch = 0;
    this.roll = 0;
    this.lean = 0;
    this.sink = 0;
    this.hurry = 1; // 1 unhurried … 3 the feet are being left behind
    this.wait = 1; // seconds one step spends in the air, at this pace
    this.life = Math.random() * 100; // the slow clock for neck, tail and jaw
    this.side = new THREE.Vector3(1, 0, 0);
    this.ahead = new THREE.Vector3(0, 0, 1);
    this.pairs = [];
    this.bodyAt = new THREE.Vector3();
    this.bodyQ = new THREE.Quaternion();
    this.bodyScale = new THREE.Vector3(1, 1, 1);
    this.toBody = new THREE.Matrix4();
    // Where the body was a frame ago, for the frames that are not frames.
    this.was = new THREE.Matrix4();
    this.wasQ = new THREE.Quaternion();
    this.unseen = true;
    this.m = new THREE.Matrix4();
    // Scratch, so that a frame makes nothing the collector has to clear up.
    this.v1 = new THREE.Vector3();
    this.v2 = new THREE.Vector3();
    this.v3 = new THREE.Vector3();
    this.v4 = new THREE.Vector3();
    this.q = new THREE.Quaternion();
    this.q2 = new THREE.Quaternion();
    this.q3 = new THREE.Quaternion();
    this.pInv = new THREE.Quaternion();
    this.pWorld = new THREE.Quaternion();
    const bind = () => this.bind();
    this.el.addEventListener('model-loaded', bind);
    if (this.el.getObject3D('mesh')) bind();
  },

  bind() {
    const body = this.el.object3D;
    body.updateMatrixWorld(true);
    const find = (name) => findBone(body, name);
    const grab = (names) => names.map((n) => {
      const bone = find(n);
      return bone ? { bone, rest: bone.quaternion.clone() } : null;
    });
    const { hips, knees, feet, neck, tail } = this.data;
    this.bones = {
      root: this.data.root ? find(this.data.root) : null,
      neck: grab(neck),
      tail: grab(tail),
      jaw: this.data.jaw ? grab([this.data.jaw])[0] : null,
    };
    this.legs = this.bindLegs(find);
    if (this.legs) {
      const carriesLeg = (bone) => this.legs.some((leg) => { for (let b = leg.upper; b; b = b.parent) if (b === bone) return true; return false; });
      this.bones.neck = this.bones.neck.map((entry) => (entry && carriesLeg(entry.bone) ? null : entry));
    }

    const bodyQ = body.getWorldQuaternion(new THREE.Quaternion());
    const root = this.bones.root;
    if (root) {
      this.rootAt = root.position.clone();
      this.rootRest = root.quaternion.clone();
      // A length in the body's own space, as the root bone's parent measures
      // it. The rig between the two is turned and scaled, and a centimetre
      // of sink has to be a centimetre.
      this.toRoot = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().copy(root.parent.matrixWorld).invert().multiply(body.matrixWorld));
      this.down = new THREE.Vector3(0, -1, 0).applyMatrix3(this.toRoot);
      // The body's own sideways and lengthways axes, as the root bone sees
      // them, so it nods about its shoulders and rolls about its spine.
      const seen = root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(bodyQ);
      this.sideAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(seen).normalize();
      this.alongAxis = new THREE.Vector3(0, 0, 1).applyQuaternion(seen).normalize();
    }
    this.yaw = this.heading(bodyQ);
    this.yawRate = 0;
    this.pitch = this.roll = this.lean = this.sink = 0;
    this.was.copy(body.matrixWorld);
    this.wasQ.copy(bodyQ);
    this.unseen = false;

    const named = [...hips, ...knees, ...feet, ...neck, ...tail];
    const missing = named.filter((n) => n.trim() && !find(n));
    if (missing.length) console.warn('[legwalk] bones not found:', missing.join(', '));
    else if (!this.legs) console.warn('[legwalk] needs four hips and four knees to walk');
  },

  /**
   * Measure the four legs as the model stands: how long each bone is, which
   * way its knee points, and where its foot rests under the body. All of it
   * in the body's own space, so none of it changes as the animal walks.
   */
  bindLegs(find) {
    const body = this.el.object3D;
    const { hips, knees, feet } = this.data;
    const toBody = new THREE.Matrix4().copy(body.matrixWorld).invert();
    const bodyQ = body.getWorldQuaternion(new THREE.Quaternion());
    const fromWorld = bodyQ.clone().invert();
    const scale = body.getWorldScale(new THREE.Vector3()).x;
    const legs = [];
    for (let i = 0; i < 4; i += 1) {
      const upper = find(hips[i] ?? '');
      const lower = find(knees[i] ?? '');
      const foot = find(feet[i] ?? '') ?? lower?.children.find((child) => child.isBone);
      if (!upper || !lower || !foot) return null;

      const hipW = upper.getWorldPosition(new THREE.Vector3());
      const kneeW = lower.getWorldPosition(new THREE.Vector3());
      const ankleW = foot.getWorldPosition(new THREE.Vector3());
      const thigh = kneeW.clone().sub(hipW);
      const shin = ankleW.clone().sub(kneeW);
      const whole = ankleW.clone().sub(hipW).normalize();
      // Which way the knee points: off the straight line from hip to ankle,
      // as the model stands. A back knee points forward and a front elbow
      // back, and the rig already knows which is which.
      const pole = thigh.clone().addScaledVector(whole, -thigh.dot(whole));
      if (pole.length() < 0.005 * thigh.length()) pole.set(0, 0, 1).applyQuaternion(bodyQ);
      const hip = hipW.clone().applyMatrix4(toBody);
      // The middle of its step. Half way between where the model rests the
      // foot and straight under the hip, so the leg reaches as far forward
      // as it trails behind.
      const home = ankleW.clone().applyMatrix4(toBody);
      home.z += 0.5 * (hip.z - home.z);

      legs.push({
        upper,
        lower,
        foot,
        upperRest: upper.quaternion.clone(),
        lowerRest: lower.quaternion.clone(),
        footRest: foot.quaternion.clone(),
        upperLen: thigh.length() / scale,
        lowerLen: shin.length() / scale,
        // Where each bone points at rest, as its parent sees it.
        upperDir: thigh.clone().normalize().applyQuaternion(upper.parent.getWorldQuaternion(new THREE.Quaternion()).invert()),
        lowerDir: shin.clone().normalize().applyQuaternion(upper.getWorldQuaternion(new THREE.Quaternion()).invert()),
        pole: pole.normalize().applyQuaternion(fromWorld),
        // How the foot sits flat on the ground, as the body sees it.
        footFlat: fromWorld.clone().multiply(foot.getWorldQuaternion(new THREE.Quaternion())),
        hip,
        home,
        side: Math.sign(hip.x) || 1,

        // Where the ankle is now, in the world, and which way the foot faces.
        // While the foot is down neither of these changes.
        at: ankleW.clone(),
        atQ: bodyQ.clone(),
        swing: 0, // 0 on the ground, else how far through its step
        from: new THREE.Vector3(),
        fromQ: new THREE.Quaternion(),
        travel: 1, // ground the body covers while this step is in the air
        need: 0, // how far the foot is from where it would be put down now
        homeW: home.clone().applyMatrix4(body.matrixWorld),
        vel: new THREE.Vector3(), // how its place under the body is moving over the ground
        speed: 0,
        aim: new THREE.Vector3(),
        land: new THREE.Vector3(), // where the step in the air is going to come down
        hipW: new THREE.Vector3(),
        parentQ: new THREE.Quaternion(),
        short: 0, // how far its hip has to come down for the leg to reach its foot
        flat: 0, // the same, were the foot on the ground and not lifted
        soon: 0, // the same again, a step's time from now
        blade: null,
      });
    }

    // What joins the legs to the body is not rigid in a real animal, and the
    // walk needs that. When a front foot lands far ahead the opposite hind
    // foot is far behind, and a stiff trunk can only serve both by sinking
    // and letting the other two legs buckle. So: a leg hung from a bone of
    // its own (a shoulder blade) may slide that bone up and down the ribs,
    // and two legs hung from one bone (a pelvis) may roll it.
    const carries = (bone, leg) => { for (let b = leg.upper; b; b = b.parent) if (b === bone) return true; return false; };
    const rootBone = this.bones.root;
    this.pairs = [];
    for (const leg of legs) {
      const parent = leg.upper.parent;
      if (!parent.isBone || parent === rootBone) continue;
      const others = legs.filter((other) => other !== leg && carries(parent, other));
      if (!others.length) {
        leg.blade = parent;
        leg.bladeAt = parent.position.clone();
        leg.bladeScale = parent.parent.getWorldScale(new THREE.Vector3()).x / scale;
        leg.slide = 0.04 * (leg.upperLen + leg.lowerLen);
      } else if (others.length === 1 && !this.pairs.some((pair) => pair.bone === parent)) {
        const half = Math.abs(leg.hip.x - others[0].hip.x) / 2;
        if (half > 1e-3) this.pairs.push({ bone: parent, rest: parent.quaternion.clone(), a: leg, b: others[0], half, most: half * 0.07 });
      }
    }

    // The shortest leg sets how long a step can be.
    this.reach = Math.min(...legs.map((leg) => leg.upperLen + leg.lowerLen));
    this.midX = legs.reduce((sum, leg) => sum + leg.hip.x, 0) / 4;
    this.midZ = legs.reduce((sum, leg) => sum + leg.hip.z, 0) / 4;
    this.spanX = legs.reduce((sum, leg) => sum + (leg.hip.x - this.midX) ** 2, 0) || 1;
    this.spanZ = legs.reduce((sum, leg) => sum + (leg.hip.z - this.midZ) ** 2, 0) || 1;
    return legs;
  },

  /** Which way a body faces over the ground, in radians. */
  heading(quaternion) {
    this.v1.set(0, 0, 1).applyQuaternion(quaternion);
    return Math.atan2(this.v1.x, this.v1.z);
  },

  /** Put every foot down where it stands. For an animal that was moved, not walked. */
  stand() {
    const body = this.el.object3D;
    for (const leg of this.legs) {
      leg.homeW.copy(leg.home).applyMatrix4(body.matrixWorld);
      leg.at.copy(leg.homeW);
      leg.atQ.copy(this.bodyQ);
      leg.vel.set(0, 0, 0);
      leg.speed = 0;
      leg.swing = 0;
      leg.need = 0;
    }
    this.yawRate = 0;
  },

  /** Has any foot's place under the body gone further than `far` since the last frame? */
  leapt(far) {
    const now = this.el.object3D.matrixWorld;
    for (let i = 0; i < 4; i += 1) {
      const leg = this.legs[i];
      if (this.v1.copy(leg.home).applyMatrix4(now).distanceTo(leg.homeW) > far) return true;
    }
    return false;
  },

  /** Take the feet along with the body, exactly as they stand under it, from where it was to where it is. */
  carryFeet() {
    const body = this.el.object3D;
    const moved = this.m.copy(this.was).invert().premultiply(body.matrixWorld);
    const turned = this.q.copy(this.wasQ).invert().premultiply(this.bodyQ);
    for (const leg of this.legs) {
      leg.at.applyMatrix4(moved);
      leg.from.applyMatrix4(moved);
      leg.land.applyMatrix4(moved);
      leg.atQ.premultiply(turned);
      leg.fromQ.premultiply(turned);
      leg.homeW.copy(leg.home).applyMatrix4(body.matrixWorld);
    }
    this.yaw = this.heading(this.bodyQ);
  },

  /**
   * Rotate a bone about one of the body's axes, on top of its rest pose. Two
   * angles: about the sideways axis (nod) and about the up axis (turn, sway).
   */
  swingBone(entry, degrees, turnDegrees = 0) {
    if (!entry) return;
    const { bone, rest } = entry;
    const parent = bone.parent;
    parent.getWorldQuaternion(this.pWorld);
    this.pInv.copy(this.pWorld).invert();
    this.q.setFromAxisAngle(this.side, THREE.MathUtils.degToRad(degrees));
    if (turnDegrees) {
      this.q2.setFromAxisAngle(UP, THREE.MathUtils.degToRad(turnDegrees));
      this.q.multiply(this.q2);
    }
    // local = parentInv · worldRotation · parentWorld · rest
    bone.quaternion.copy(this.pInv).multiply(this.q).multiply(this.pWorld).multiply(rest);
  },

  tick(_, delta) {
    if (!this.bones || !delta) return;
    const body = this.el.object3D;
    if (!body.visible) {
      this.unseen = true;
      return;
    }
    const seconds = delta / 1000;
    const dt = Math.min(seconds, 0.1);

    // Where the body is this frame. Whatever moves it has already run.
    body.updateWorldMatrix(true, false);
    body.matrixWorld.decompose(this.bodyAt, this.bodyQ, this.bodyScale);
    this.toBody.copy(body.matrixWorld).invert();
    this.side.set(1, 0, 0).applyQuaternion(this.bodyQ);
    this.ahead.set(0, 0, 1).applyQuaternion(this.bodyQ);
    const scale = this.bodyScale.x;

    // Metres of ground to one full cycle of the four feet.
    const stride = (this.data.stride || 0.8 * this.reach) * scale;
    // A body that has gone a good part of a step in a single frame was not
    // walking: the page stalled, or the headset was taken off, or a lesson
    // step put the animal somewhere else. Nobody saw the feet move, so they
    // go with it, as they stood. The same for an animal that was hidden.
    if (this.legs && (this.unseen || this.leapt(0.2 * stride))) this.carryFeet();
    this.unseen = false;
    this.was.copy(body.matrixWorld);
    this.wasQ.copy(this.bodyQ);

    // The feet first: everything else is posed over where they are.
    const pace = this.legs ? this.stepFeet(seconds, dt, scale, stride) : 0;
    // Ease in and out, so a stop is a settle and not a freeze.
    this.blend += ((pace > 0.03 ? 1 : 0) - this.blend) * Math.min(1, dt * 3);
    const b = this.blend;
    if (this.legs) this.poseBody(dt);

    // The slow life of the rest of the animal: a neck that roams, a tail that
    // sways, a mouth that chews now and then. These run whether it walks or
    // stands, because a still animal that breathes is alive and one that
    // does not is a statue.
    this.life += dt;
    const t = this.life;
    const { neckSway, tailSway, jawOpen } = this.data;
    const n = this.bones.neck.length;
    // Grazing: every so often, standing still, the head goes down to the
    // grass and stays a while, chewing. The single most sauropod thing it
    // can do, and the thing a child waits for.
    const { grazeEvery, grazeDip } = this.data;
    const g = Math.max(0, Math.sin((t * Math.PI * 2) / grazeEvery));
    const graze = g * g * (1 - b);
    for (let i = 0; i < n; i += 1) {
      const along = i / Math.max(1, n - 1);
      // Head dips toward the ground and rises, and looks left and right.
      const roam = neckSway * (Math.sin(t * 0.45 + along * 1.2) * 0.9 + Math.sin(t * 0.17) * 0.6);
      const turn = neckSway * 0.8 * Math.sin(t * 0.3 + along * 0.8) * (1 - graze * 0.7);
      // Walking, the neck is held; grazing, it curves down bone by bone.
      const nod = roam * (1 - b * 0.6) + grazeDip * graze * (0.4 + 0.6 * along);
      this.swingBone(this.bones.neck[i], nod, turn);
    }
    const m = this.bones.tail.length;
    for (let i = 0; i < m; i += 1) {
      const along = i / Math.max(1, m - 1);
      const sway = tailSway * (0.5 + 0.5 * along) * Math.sin(t * 1.1 - along * 1.6 + this.phase * 0.5);
      this.swingBone(this.bones.tail[i], 0, sway);
    }
    if (this.bones.jaw) {
      // Chews while the head is down in the grass, and now and then otherwise.
      const chewing = graze > 0.5 || Math.sin(t * 0.35) > 0.6 ? 1 : 0;
      const open = jawOpen * chewing * Math.max(0, Math.sin(t * 2.4));
      this.swingBone(this.bones.jaw, open);
    }

    // The legs last, bent to reach their feet from wherever the body ended up.
    if (this.legs) this.poseLegs(dt, scale);
  },

  /**
   * Move the feet: leave the planted ones where they are, carry the one in
   * the air, and decide whether another should be picked up.
   *
   * @returns {number} how fast the animal is going over the ground, in m/s
   */
  stepFeet(seconds, dt, scale, stride) {
    const { legs } = this;
    const body = this.el.object3D;
    const lift = (this.data.lift || 0.1 * this.reach) * scale;
    const ease = 1 - Math.exp(-dt / 0.2);

    // Each foot has a place under the body. How that place is moving over
    // the ground is what the foot has to keep up with: forward when the body
    // walks, round in an arc when it turns, both at once in a curve.
    let fastest = 0;
    let astray = 0;
    for (let i = 0; i < 4; i += 1) {
      const leg = legs[i];
      this.v1.copy(leg.home).applyMatrix4(body.matrixWorld);
      this.v2.subVectors(this.v1, leg.homeW).divideScalar(seconds);
      this.v2.y = 0;
      leg.homeW.copy(this.v1);
      // Eased, so a body that starts or stops dead still gets feet that
      // gather themselves.
      leg.vel.lerp(this.v2, ease);
      leg.speed = leg.vel.length();
      fastest = Math.max(fastest, leg.speed);
      astray = Math.max(astray, Math.hypot(leg.at.x - leg.homeW.x, leg.at.z - leg.homeW.z));
    }
    // Feet this far from the body were not walked away from. The animal was
    // put somewhere else; stand it there.
    if (astray > 0.8 * stride) {
      this.stand();
      return 0;
    }
    const yaw = this.heading(this.bodyQ);
    let turned = yaw - this.yaw;
    if (turned > Math.PI) turned -= Math.PI * 2;
    if (turned < -Math.PI) turned += Math.PI * 2;
    this.yaw = yaw;
    this.yawRate += (turned / seconds - this.yawRate) * ease;
    this.phase += (fastest / stride) * Math.PI * 2 * dt;

    // A full step for an animal that is going somewhere; shorter ones for one
    // that is barely moving, and for one turning so hard that a full step
    // would wring its ankle.
    const pace = Math.max(fastest, 0.2 * scale);
    let step = GROUNDED * stride;
    const wrung = (Math.abs(this.yawRate) * step) / pace;
    if (wrung > TWIST) step *= TWIST / wrung;
    // A foot is put down half a step ahead of its place, the way its place
    // is going, so that the body passes over it at the middle of the step.
    const lead = (0.5 * step) / pace;
    // The ground the body covers while one foot is in the air, and how long that takes.
    const aloft = (step * (1 - GROUNDED)) / GROUNDED;
    this.wait = Math.max(aloft / pace, 1 / QUICKEST);

    let inTheAir = false;
    for (let i = 0; i < 4; i += 1) {
      const leg = legs[i];
      leg.aim.copy(leg.homeW).addScaledVector(leg.vel, lead);
      if (!leg.swing) {
        leg.need = Math.hypot(leg.at.x - leg.aim.x, leg.at.z - leg.aim.z);
        continue;
      }
      // Carried at the body's own pace, so the feet are no quicker than the
      // animal, and a body that has stopped still lets the foot come down.
      // Never snatched: a foot this size takes two thirds of a second to
      // move, unless the others are being left so far behind that it must hurry.
      const rate = Math.min(pace / leg.travel, QUICKEST * this.hurry);
      const s = Math.min(1, leg.swing + rate * dt);
      // Up first, then across, then straight down: a foot that starts
      // forward before it has left the ground is a foot that slides.
      const across = clamp((s - 0.1) / 0.8, 0, 1);
      const go = across * across * (3 - 2 * across);
      // Aimed at where its place will be when it lands, not where it is now,
      // so the foot meets the ground already standing still. If the body
      // changes its mind the landing spot follows, but not in a snap, and
      // not at all once the foot is on its way down: by then it is committed.
      if (s < 0.75) {
        this.v1.copy(leg.aim).addScaledVector(leg.vel, (1 - s) / rate);
        leg.land.lerp(this.v1, 1 - Math.exp(-dt / 0.25));
      }
      leg.at.lerpVectors(leg.from, leg.land, go);
      leg.at.y = leg.from.y + (leg.homeW.y - leg.from.y) * go + lift * arc(s);
      // It lands facing the way the body will face half a step on.
      this.q.setFromAxisAngle(UP, clamp(this.yawRate * lead, -TWIST / 2, TWIST / 2)).multiply(this.bodyQ);
      leg.atQ.slerpQuaternions(leg.fromQ, this.q, go);
      leg.swing = s < 1 ? s : 0;
      if (leg.swing) inTheAir = true;
      else leg.need = 0;
    }

    // One foot at a time, in order. The next is lifted when it has been left
    // a full step behind — or sooner, if a foot further back in the queue
    // would be left too far by the time its turn came. That is what makes a
    // standing start a few short quick steps and not one long lunge.
    let urgent = 0;
    let first = -1;
    let next = -1;
    let most = -Infinity;
    let pulled = -1;
    let hardest = STRAINED * this.reach * scale;
    for (let k = 0; k < 4; k += 1) {
      const leg = legs[SEQUENCE[(this.turn + k) % 4]];
      urgent = Math.max(urgent, leg.need + (k * aloft * leg.speed) / pace);
      // A foot already where it should be passes its turn.
      if (leg.need < 0.25 * step) continue;
      if (first < 0) first = k;
      // How far the body would have to crouch to keep this foot on the
      // ground through one more step of another foot.
      const strain = leg.soon - (leg.blade ? leg.slide * scale : 0);
      if (strain > hardest) {
        hardest = strain;
        pulled = k;
      }
      // Whose turn it is goes first, unless another foot is much worse off:
      // an animal that changes direction can leave the last foot in the
      // queue stretched out behind it, and that one cannot wait for three
      // others.
      const claim = leg.need - 0.35 * step * k;
      if (claim > most) {
        most = claim;
        next = k;
      }
    }
    // A leg pulled that far goes now, whoever's turn it is, and wastes no
    // time about it: an animal that changes its mind mid-stride can leave one
    // foot where no amount of waiting will make it comfortable.
    if (pulled >= 0) next = pulled;
    this.hurry = clamp(urgent / step - 0.2, 1, 3);
    if (!inTheAir && next >= 0 && (pulled >= 0 || urgent >= step)) {
      const leg = legs[SEQUENCE[(this.turn + next) % 4]];
      leg.from.copy(leg.at);
      leg.fromQ.copy(leg.atQ);
      // A short step takes less time than a long one.
      leg.travel = aloft * (pulled >= 0 ? 0.7 : clamp(leg.need / step, 0.7, 1.25));
      leg.land.copy(leg.aim).addScaledVector(leg.vel, 1 / Math.min(pace / leg.travel, QUICKEST * this.hurry));
      leg.swing = 1e-6;
      leg.need = 0;
      // The queue moves on past the foot that went. One that went out of
      // turn leaves the queue as it was: the foot it overtook is still next.
      if (next === first) this.turn = (this.turn + next + 1) % 4;
    }
    return fastest;
  },

  /**
   * Tip and shift the body over its feet. A leg that is spread wide cannot
   * hold its corner of the body as high as one that stands straight, so the
   * body dips toward the spread legs and leans away from the lifted foot.
   */
  poseBody(dt) {
    const root = this.bones.root;
    if (!root) return;
    let acrossX = 0;
    let acrossZ = 0;
    let lean = 0;
    for (let i = 0; i < 4; i += 1) {
      const leg = this.legs[i];
      this.v1.copy(leg.at).applyMatrix4(this.toBody);
      const dx = this.v1.x - leg.hip.x;
      const dz = this.v1.z - leg.hip.z;
      const reach = STRAIGHT * (leg.upperLen + leg.lowerLen);
      // How far this corner has to come down for the leg to reach its foot.
      // A lifted foot does not count as nearer: lifting a leg must not raise its shoulder.
      const sag = leg.hip.y - leg.home.y - Math.sqrt(Math.max(0.05 * reach * reach, reach * reach - dx * dx - dz * dz));
      acrossX += sag * (leg.hip.x - this.midX);
      acrossZ += sag * (leg.hip.z - this.midZ);
      if (leg.swing) lean -= leg.side * arc(leg.swing);
    }
    const soft = 1 - Math.exp(-dt / 0.15);
    this.pitch += (clamp((0.8 * acrossZ) / this.spanZ, -0.05, 0.05) - this.pitch) * soft;
    this.roll += (clamp((-0.8 * acrossX) / this.spanX, -0.05, 0.05) - this.roll) * soft;
    this.lean += (lean * this.data.sway - this.lean) * (1 - Math.exp(-dt / 0.45));

    root.quaternion.copy(this.rootRest)
      .multiply(this.q.setFromAxisAngle(this.sideAxis, this.pitch))
      .multiply(this.q.setFromAxisAngle(this.alongAxis, this.roll));
    // Sideways now; how far it sinks is settled once the hips are known.
    root.position.copy(this.rootAt).add(this.v1.set(this.lean, 0, 0).applyMatrix3(this.toRoot));
  },

  /**
   * Bend each leg to reach its foot. First the body is lowered just enough
   * that the most stretched leg can still reach, then each leg is solved:
   * two bones of known length between a hip and an ankle make a triangle,
   * and a triangle with three known sides has only one shape.
   */
  poseLegs(dt, scale) {
    const { legs, pairs } = this;
    const root = this.bones.root;

    // The hips where the trunk alone carries them.
    for (let i = 0; i < 4; i += 1) if (legs[i].blade) legs[i].blade.position.copy(legs[i].bladeAt);
    for (let i = 0; i < pairs.length; i += 1) pairs[i].bone.quaternion.copy(pairs[i].rest);
    for (let i = 0; i < 4; i += 1) this.findHip(legs[i], scale);

    // A pelvis rolls toward whichever of its legs is stretched further.
    for (let i = 0; i < pairs.length; i += 1) {
      const pair = pairs[i];
      const most = pair.most * scale;
      const give = clamp(0.4 * (pair.a.flat - pair.b.flat), -most, most);
      pair.bone.parent.getWorldQuaternion(this.pWorld);
      this.pInv.copy(this.pWorld).invert();
      this.q.setFromAxisAngle(this.ahead, (-pair.a.side * give) / (pair.half * scale));
      pair.bone.quaternion.copy(this.pInv).multiply(this.q).multiply(this.pWorld).multiply(pair.rest);
      this.findHip(pair.a, scale);
      this.findHip(pair.b, scale);
    }

    // Then the whole body comes down by whatever the legs are still short of.
    let sink = -Infinity;
    for (let i = 0; i < 4; i += 1) sink = Math.max(sink, legs[i].short - (legs[i].blade ? legs[i].slide * scale : 0));
    if (root) {
      sink = clamp(sink, -0.05 * this.reach * scale, 0.2 * this.reach * scale);
      // Down at once, because a leg cannot stretch; up again a little more
      // slowly, because that much animal does not bounce.
      this.sink = Math.max(sink, this.sink + (sink - this.sink) * (1 - Math.exp(-dt / 0.12)));
      root.position.addScaledVector(this.down, this.sink / scale);
    } else {
      this.sink = 0;
    }

    for (let i = 0; i < 4; i += 1) {
      const leg = legs[i];
      let lower = this.sink;
      if (leg.blade) {
        // A shoulder blade slides down as far as its leg is still short, and
        // rides up, not quite as far, over a planted leg with room to spare.
        const most = leg.slide * scale;
        const short = leg.short - this.sink;
        const room = this.sink - leg.flat;
        const slide = short > 0 ? Math.min(short, most) : room > 0 ? -Math.min(0.6 * room, most) : 0;
        leg.blade.parent.matrixWorld.decompose(this.v1, this.q, this.v2);
        leg.blade.position.add(this.v1.set(0, -slide / (scale * leg.bladeScale), 0).applyQuaternion(this.q.invert()));
        lower += slide;
      }
      leg.hipW.y -= lower;
      this.reachFoot(leg, scale);
    }
  },

  /** Where a leg's hip is in the world, and how far short of its foot the leg is from there. */
  findHip(leg, scale) {
    const parent = leg.upper.parent;
    parent.updateWorldMatrix(true, false);
    leg.hipW.copy(leg.upper.position).applyMatrix4(parent.matrixWorld);
    parent.matrixWorld.decompose(this.v1, leg.parentQ, this.v2);
    const reach = STRAIGHT * (leg.upperLen + leg.lowerLen) * scale;
    const dx = leg.at.x - leg.hipW.x;
    const dz = leg.at.z - leg.hipW.z;
    const drop = Math.sqrt(Math.max(0.05 * reach * reach, reach * reach - dx * dx - dz * dz));
    leg.short = leg.hipW.y - leg.at.y - drop;
    leg.flat = leg.hipW.y - leg.homeW.y - drop;
    // And as it will be if this foot stays down while another takes a step.
    const sx = dx - leg.vel.x * this.wait;
    const sz = dz - leg.vel.z * this.wait;
    leg.soon = leg.hipW.y - leg.homeW.y - Math.sqrt(Math.max(0.05 * reach * reach, reach * reach - sx * sx - sz * sz));
  },

  /** Turn one leg's three bones so that its ankle is at `leg.at` and its foot lies as `leg.atQ` says. */
  reachFoot(leg, scale) {
    const a = leg.upperLen * scale;
    const b = leg.lowerLen * scale;
    const line = this.v1.subVectors(leg.at, leg.hipW);
    const far = line.length() || 1e-6;
    const c = clamp(far, Math.abs(a - b) * 1.02 + 1e-4, (a + b) * LOCKED);
    line.divideScalar(far);

    // The knee lies off the hip-to-ankle line, on the side it points at rest.
    const pole = this.v2.copy(leg.pole).applyQuaternion(this.bodyQ);
    pole.addScaledVector(line, -pole.dot(line));
    if (pole.lengthSq() < 1e-8) pole.crossVectors(this.side, line);
    pole.normalize();
    const cos = clamp((a * a + c * c - b * b) / (2 * a * c), -1, 1);
    const thigh = this.v3.copy(line).multiplyScalar(cos).addScaledVector(pole, Math.sqrt(1 - cos * cos));
    const shin = this.v4.copy(line).multiplyScalar(c).addScaledVector(thigh, -a).normalize();

    // Each bone is turned the shortest way from where it points at rest to
    // where it has to point now. Always from rest, never from last frame, so
    // nothing drifts however long the animal walks.
    this.v2.copy(leg.upperDir).applyQuaternion(leg.parentQ);
    const upperQ = this.q2.setFromUnitVectors(this.v2, thigh).multiply(leg.parentQ).multiply(leg.upperRest);
    leg.upper.quaternion.copy(this.q3.copy(leg.parentQ).invert()).multiply(upperQ);

    this.v2.copy(leg.lowerDir).applyQuaternion(upperQ);
    const lowerQ = this.q.setFromUnitVectors(this.v2, shin).multiply(upperQ).multiply(leg.lowerRest);
    leg.lower.quaternion.copy(this.q3.copy(upperQ).invert()).multiply(lowerQ);

    // The foot is held flat to the ground, facing the way it was put down,
    // whatever the leg above it is doing. In the air it tips.
    const footQ = this.q2.copy(leg.atQ);
    if (leg.swing) footQ.multiply(this.q3.setFromAxisAngle(X_AXIS, tip(leg.swing)));
    footQ.multiply(leg.footFlat);
    leg.foot.quaternion.copy(this.q3.copy(lowerQ).invert()).multiply(footQ);
  },

  remove() {
    if (!this.bones) return;
    for (const entry of [...this.bones.neck, ...this.bones.tail, this.bones.jaw]) if (entry) entry.bone.quaternion.copy(entry.rest);
    if (this.bones.root && this.rootRest) {
      this.bones.root.position.copy(this.rootAt);
      this.bones.root.quaternion.copy(this.rootRest);
    }
    for (const pair of this.pairs) pair.bone.quaternion.copy(pair.rest);
    for (const leg of this.legs ?? []) {
      if (leg.blade) leg.blade.position.copy(leg.bladeAt);
      leg.upper.quaternion.copy(leg.upperRest);
      leg.lower.quaternion.copy(leg.lowerRest);
      leg.foot.quaternion.copy(leg.footRest);
    }
  },
});
