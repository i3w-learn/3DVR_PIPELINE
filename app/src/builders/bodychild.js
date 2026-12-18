/**
 * The child whose body it is, in the lesson on the parts of the body.
 *
 *   bodychild   a boy who shows each part of himself as it is named
 *
 * An arrow at a nose says "this bit". A boy who puts his finger on his own
 * nose says "this bit, and you have one too", and every child in the room does
 * it with him. So he is not a figure to be pointed at: he pats his head, pulls
 * his fingers through his hair, holds his hands behind his ears to listen,
 * sniffs, rubs his tummy, marches, and wiggles his feet. The dark arrow and
 * ring are still there, so nobody can miss which part is meant, and they are
 * fixed to him: when he tips his head, they tip with it.
 *
 * He steps up close for the parts of the face, which are small, and back again
 * for his legs and feet, which are far down. He stands as tall as the child
 * watching, so that when he is close his eyes are level with theirs.
 *
 * `acts` is what he shows on each step of the lesson, in step order; the tool
 * that writes the lesson (tools/build/bodyparts.js) writes it, so the two
 * cannot disagree. What he does is worked out from the seconds into the step
 * (lesson-seconds.js), the same on every headset, and stops on Pause. Only his
 * step closer or further back runs by itself, so that a step opened while
 * paused still has him in the right place.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { clap, gaitOf, lookAt, stand, walk, wave } from './people-moves.js';
import { AT, graspAt, plant, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 between two seconds, 0 outside them, and `soft` seconds of rise and fall inside its ends. */
const during = (t, from, to, soft = 0.35) => smooth(Math.min((t - from) / soft, (to - t) / soft));

/** Where he stands for each act, in metres from the child watching: `near` for a face, `far` for all of him. */
const PLACES = { far: -2.4, mid: -1.6, near: -0.9 };
const WHERE = { body: 'far', head: 'near', hair: 'near', eyes: 'near', ears: 'near', nose: 'near', mouth: 'near', hands: 'mid', tummy: 'mid', legs: 'far', feet: 'far', touch: 'near' };

/**
 * Where his parts are: across (+ is the watching child's right), and up from
 * the ground, as parts of his height. How far out each is, is measured on
 * the model when it arrives. Found by looking at it square on.
 */
const PARTS = {
  head: [0, 0.905], hair: [-0.03, 0.972], eyes: [0, 0.885], nose: [-0.004, 0.864], mouth: [0, 0.832],
  earR: [0.06, 0.865], earL: [-0.06, 0.865], tummy: [0, 0.545], legs: [0, 0.2], feet: [0, 0.035],
};

/** What points at each part: rings [part, half as wide, half as tall] and arrows [part, across, up, coming from (degrees)]. All in parts of his height. */
const MARKS = {
  head: { rings: [['head', 0.092, 0.112]], arrows: [['head', -0.1, 0, 180]] },
  hair: { rings: [], arrows: [['hair', -0.02, 0.018, 125], ['hair', 0.08, 0.018, 55]] },
  eyes: { rings: [['eyes', 0.056, 0.019]], arrows: [['eyes', -0.064, 0, 180]] },
  ears: { rings: [['earL', 0.021, 0.03], ['earR', 0.021, 0.03]], arrows: [['earL', -0.027, 0, 180], ['earR', 0.027, 0, 0]] },
  nose: { rings: [['nose', 0.02, 0.018]], arrows: [['nose', -0.024, -0.006, 200]] },
  mouth: { rings: [['mouth', 0.036, 0.016]], arrows: [['mouth', -0.041, -0.006, 200]] },
  tummy: { rings: [['tummy', 0.085, 0.075]], arrows: [['tummy', -0.095, 0, 180]] },
  legs: { rings: [], arrows: [['legs', -0.115, 0, 180], ['legs', 0.115, 0, 0]] },
  feet: { rings: [], arrows: [['feet', -0.125, 0.02, 160], ['feet', 0.125, 0.02, 20]] },
};
/** Which parts ride on his head, and so move with it. */
const ON_HEAD = new Set(['head', 'hair', 'eyes', 'nose', 'mouth', 'earR', 'earL']);

const target = new THREE.Vector3();

AFRAME.registerComponent('bodychild', {
  schema: {
    /** What he shows on each step, in step order, parted by spaces. */
    acts: { type: 'string', default: 'body head hair eyes ears nose mouth hands tummy legs feet touch' },
    /** His height in metres. */
    height: { type: 'number', default: 1.4 },
    /** His clothes. His own shirt is yellow, which a yellow page swallows. */
    top: { type: 'color', default: '#1f6fd6' },
    bottom: { type: 'color', default: '#27335c' },
    /** The colour of the arrows and the rings. */
    mark: { type: 'color', default: '#16163a' },
    /** How far off he stands for the parts of the face, in metres (minus is away). The senses lesson stands him further back, with the things he sees, hears and smells beside him. */
    near: { type: 'number', default: PLACES.near },
  },

  init() {
    this.acts = this.data.acts.trim().split(/\s+/);
    this.root = new THREE.Group();
    this.el.setObject3D('mesh', this.root);
    this.spot = null;
    fetchModels(this.el.sceneEl, ['boy']).then((models) => {
      if (this.left) return;
      const { height, top, bottom } = this.data;
      this.boy = person(models, { kind: 'boy', height, own: { top, bottom } }, true);
      this.root.add(this.boy.mesh);
      this.gait = gaitOf(this.boy, { bounce: 0.4 });
      this.measure();
      this.draw();
    });
  },

  /** Where each part is on him, standing at rest: the front of the skin at that height, and the joint of the head. */
  measure() {
    const { mesh, bones, size } = this.boy;
    const skin = mesh.geometry.getAttribute('position');
    let top = 0;
    for (let i = 0; i < skin.count; i += 1) top = Math.max(top, skin.getY(i));
    const k = size.h / top;
    this.part = {};
    for (const [name, [x, y]] of Object.entries(PARTS)) {
      let front = -1;
      const side = name.startsWith('ear');
      for (let i = 0; i < skin.count; i += 1) {
        const dx = (skin.getX(i) * k) / size.h - x, dy = (skin.getY(i) * k) / size.h - y;
        if (Math.hypot(dx, dy) < 0.022) front = Math.max(front, (skin.getZ(i) * k) / size.h);
      }
      this.part[name] = new THREE.Vector3(x, y, side ? Math.min(front, 0.03) : Math.max(front, 0)).multiplyScalar(size.h);
    }
    strike(this.boy, this.boy.pose.fill(0));
    mesh.updateWorldMatrix(true, true);
    this.neck = mesh.worldToLocal(new THREE.Vector3().setFromMatrixPosition(bones.head.matrixWorld));
  },

  /** The arrows and rings of every act, each fixed to his head or to the ground he stands on. */
  draw() {
    const { h } = this.boy.size;
    this.ink = new THREE.MeshStandardMaterial({ color: this.data.mark, roughness: 0.55 });
    const bar = (r, long) => new THREE.CylinderGeometry(r, r, long, 12);
    this.marks = {};
    const put = (act, part, object, x, y, out) => {
      const at = this.part[part].clone().add(target.set(x * h, y * h, out * h));
      const head = ON_HEAD.has(part);
      if (head) at.sub(this.neck);
      object.position.copy(at);
      object.traverse((one) => { one.userData.castShadow = false; one.userData.receiveShadow = false; });
      (head ? this.boy.bones.head : this.root).add(object);
      (this.marks[act] ??= []).push({ object, loose: !head });
    };
    for (const [act, { rings, arrows }] of Object.entries(MARKS)) {
      // A line as thick for a nose as for a tummy would hide the nose.
      const fine = WHERE[act] === 'near' ? 0.0032 : 0.0065;
      for (const [part, wide, tall] of rings) {
        // An oval of one thickness all the way round: drawn as one, not a round ring squashed.
        const line = new THREE.EllipseCurve(0, 0, wide * h, tall * h).getPoints(60).map((p) => new THREE.Vector3(p.x, p.y, 0));
        put(act, part, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.slice(0, -1), true), 64, fine * h, 8, true), this.ink), 0, 0, 0.014);
      }
      for (const [part, x, y, from] of arrows) {
        const long = WHERE[act] === 'near' ? 0.085 : 0.17, thick = WHERE[act] === 'near' ? 0.0068 : 0.013;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(thick * 2.5 * h, long * 0.42 * h, 16), this.ink);
        const tail = new THREE.Mesh(bar(thick * h, long * 0.6 * h), this.ink);
        tip.position.y = -long * 0.21 * h; tail.position.y = -long * 0.7 * h;
        const arrow = new THREE.Group();
        arrow.add(tip, tail);
        // The tip is at the arrow's own place; it comes from `from`, so it points the other way.
        arrow.rotation.z = THREE.MathUtils.degToRad(from + 90);
        arrow.userData.from = THREE.MathUtils.degToRad(from);
        put(act, part, arrow, x, y, 0.014);
        arrow.userData.home = arrow.position.clone();
      }
    }
  },

  /** A part of him as it is now, from the ground he stands on: his head may be turned or tipped. */
  now(part, x = 0, y = 0, z = 0) {
    const { h } = this.boy.size;
    target.copy(this.part[part]).add({ x: x * h, y: y * h, z: z * h });
    if (!ON_HEAD.has(part)) return target;
    target.sub(this.neck);
    this.boy.bones.head.localToWorld(target);
    return this.boy.mesh.worldToLocal(target);
  },

  /** Put a hand at a part of him, `much` of the way. `s` is which hand: 1 for the one on the watching child's right. */
  touch(s, part, [x, y, z], much) {
    if (much <= 0) return;
    const at = this.now(part, x, y, z);
    graspAt(this.boy, this.boy.pose, s, at.x, at.y, at.z, much);
  },

  /** Set his body and head, so that what is on his head can be found for his hands. */
  settle() {
    strike(this.boy);
    this.boy.mesh.updateWorldMatrix(true, true);
  },

  /* ------------------------------------------------------- what he shows -- */

  /** "Hello kids! This is our body.": he waves, and then his two hands go down him from his head to his knees. */
  body(t, p) {
    const round = t % 8;
    wave(this.boy, p, t, Math.min(round / 0.4 + (t < 1 ? 1 : 0), (2.6 - round) / 0.4));
    const k = during(round, 3, 6.4, 0.5), down = smooth((round - 3.5) / 2.2);
    for (const s of [1, -1]) {
      if (k <= 0) break;
      const { h } = this.boy.size;
      graspAt(this.boy, p, s, s * h * 0.15, h * (0.95 - 0.5 * down), h * 0.12, k);
    }
  },

  /** He pats his head with both hands. */
  head(t, p) {
    const round = t % 5.5, k = during(round, 1.1, 3.9);
    this.settle();
    const pat = 0.022 * Math.abs(Math.sin(round * 5.5));
    for (const s of [1, -1]) this.touch(s, 'head', [s * 0.07, 0.085 + pat, -0.06], k);
  },

  /** His fingers go through his hair, from the front to the back. */
  hair(t, p) {
    const round = t % 5.5, k = during(round, 1.0, 4.3);
    const beat = ((round - 1.2) % 1.5) / 1.5, back = smooth(Math.min(1, beat * 1.5)), lift = beat > 0.66 ? Math.sin((beat - 0.66) / 0.34 * Math.PI) * 0.05 : 0;
    this.settle();
    this.touch(1, 'hair', [0.06 + 0.035 * back, 0.035 - 0.05 * back + lift, 0.01 - 0.13 * back], k);
  },

  /** A hand over his brow, like a sailor's, and he looks one way and the other. */
  eyes(t, p) {
    const round = t % 6.5, k = during(round, 1.5, 5.2);
    p[AT.head + 1] += 0.42 * Math.sin((round - 1.5) * 1.7) * k;
    this.settle();
    this.touch(1, 'eyes', [0.06, 0.045, 0.02], k);
  },

  /** A hand behind each ear, and his head tips to listen. */
  ears(t, p) {
    const round = t % 6, k = during(round, 1.1, 4.9);
    p[AT.head + 2] += 0.13 * Math.sin((round - 1.1) * 2.2) * k;
    this.settle();
    for (const s of [1, -1]) this.touch(s, s > 0 ? 'earR' : 'earL', [s * 0.045, -0.012, -0.035], k);
  },

  /** A finger on his nose; and then a long sniff of something good. */
  nose(t, p) {
    const round = t % 6, k = during(round, 0.9, 2.3, 0.3), sniff = during(round, 2.6, 4.4, 0.45);
    p[AT.head] -= 0.16 * sniff;
    p[AT.chest] -= 0.05 * sniff;
    p[AT.armR + 1] += 0.1 * sniff; p[AT.armL + 1] += 0.1 * sniff;
    this.settle();
    this.touch(1, 'nose', [0.05, -0.038, 0.035], k);
  },

  /** He eats a morsel from his hand, twice; and then talks, with his hands as well. */
  mouth(t, p) {
    const round = t % 6.5, k = during(round, 1.0, 3.6, 0.3), talk = during(round, 3.8, 5.9, 0.35);
    const bite = Math.sin(Math.max(0, round - 1.2) * 4.6) * 0.5 + 0.5;
    p[AT.head] += 0.05 * Math.sin(round * 7) * talk;
    this.settle();
    this.touch(1, 'mouth', [0.05 + 0.03 * (1 - bite), -0.05 - 0.15 * (1 - bite), 0.055 + 0.06 * (1 - bite)], k);
    const { h } = this.boy.size;
    if (talk > 0) for (const s of [1, -1]) graspAt(this.boy, p, s, s * h * (0.17 + 0.03 * Math.sin(round * 6 + s)), h * (0.66 + 0.02 * Math.sin(round * 7)), h * 0.2, talk);
  },

  /** Both hands up and open, turned one way and the other; and then they work: they clap. */
  hands(t, p) {
    const round = t % 7, k = t < 1 ? 1 : during(round, 0, 3.3, 0.35), work = during(round, 3.5, 6.3, 0.3);
    const { h } = this.boy.size;
    for (const s of [1, -1]) graspAt(this.boy, p, s, s * h * (0.235 + 0.022 * Math.sin(round * 6)), h * 0.83, h * 0.12, k);
    if (work > 0) clap(this.boy, p, round, work, 2.2);
  },

  /** He rubs his tummy, round and round. */
  tummy(t, p) {
    const round = t % 6, k = during(round, 0.7, 5.2);
    this.settle();
    for (const s of [1, -1]) this.touch(s, 'tummy', [s * 0.03 + 0.032 * Math.cos(round * 4), 0.03 * Math.sin(round * 4) - (s > 0 ? 0 : 0.035), 0.035], k);
  },

  /** He marches on the spot, knees high. */
  legs(t, p) {
    const { h, hipWide, ankle } = this.boy.size;
    const k = t < 0.5 ? 0.6 : smooth(t - 0.2);
    const beat = t * Math.PI * 1.5;
    p[AT.y] -= 0.006 * h;
    for (const s of [1, -1]) {
      const up = Math.max(0, Math.sin(beat + (s > 0 ? 0 : Math.PI))) * k;
      plant(this.boy, p, s, s * hipWide * 1.08, ankle + up * h * 0.11, up * h * 0.1, up * 0.35);
      const arm = s > 0 ? AT.armR : AT.armL;
      p[arm] = -0.55 * up + 0.35 * Math.max(0, Math.sin(beat + (s > 0 ? Math.PI : 0))) * k;
      p[arm + 3] = 0.5;
    }
  },

  /** One foot out on its heel, its toes tapping, and then the other. */
  feet(t, p) {
    const { h, hipWide, ankle } = this.boy.size;
    const round = t % 6, one = t < 0.4 ? 1 : during(round, -0.5, 2.8, 0.4), two = during(round, 3, 5.8, 0.4);
    p[AT.y] -= 0.012 * h;
    p[AT.head] += 0.34 * Math.max(one, two);
    for (const [s, k] of [[1, one], [-1, two]]) {
      const tap = 0.3 * Math.abs(Math.sin(round * 5)) * k;
      plant(this.boy, p, s, s * hipWide * (1.08 + 0.75 * k), ankle + k * h * 0.012, k * h * 0.15, -(0.22 * k + tap));
    }
  },

  /** "Now touch your own nose! Now touch your ears!": he does it with them. */
  touching(t, p) {
    const round = t % 6, nose = during(round, 0.7, 2.5, 0.3), ears = during(round, 2.9, 5.4, 0.3);
    p[AT.head + 2] += 0.1 * Math.sin(round * 3) * ears;
    this.settle();
    this.touch(1, 'nose', [0.05, -0.038, 0.035], nose);
    for (const s of [1, -1]) this.touch(s, s > 0 ? 'earR' : 'earL', [s * 0.045, -0.012, -0.035], ears);
  },

  tick() {
    if (!this.boy || !this.el.object3D.visible) return;
    const t = stepSeconds(), step = stepNumber();
    const act = this.acts[Math.max(0, Math.min(this.acts.length - 1, step - 1))] ?? 'body';
    const { mesh, pose: p } = this.boy;

    // To where this step wants him, at a walk, from wherever he is.
    const where = WHERE[act] ?? 'far';
    const goal = where === 'near' ? this.data.near : PLACES[where];
    if (this.act !== act) {
      this.act = act;
      this.way = { from: this.spot ?? goal, since: performance.now() };
    }
    const far = goal - this.way.from;
    const long = Math.max(0.001, Math.abs(far) / 1.45);
    const part = this.spot === null ? 1 : smooth((performance.now() - this.way.since) / 1000 / long);
    this.spot = this.way.from + far * part;
    mesh.position.z = this.spot;

    const walking = part < 1 && Math.abs(far) > 0.01;
    if (walking) walk(this.boy, p, far * part, this.gait, t, 0.4);
    else stand(this.boy, p, t, 0.4);
    // He looks at whoever is watching, and holds his head still enough to be pointed at.
    lookAt(p, 0, Math.abs(this.spot), 0.02, 0.85);
    const begun = walking ? 0 : 1;
    if (begun) (act === 'touch' ? this.touching : this[act])?.call(this, t, p);
    strike(this.boy);

    for (const [name, list] of Object.entries(this.marks)) {
      const there = name === act || (act === 'touch' && (name === 'nose' || name === 'ears') && (t % 6 < 2.7) === (name === 'nose'));
      for (const { object, loose } of list) {
        object.visible = there;
        if (!there) continue;
        if (loose) object.position.z = (object.userData.home?.z ?? object.userData.z ?? (object.userData.z = object.position.z)) + this.spot;
        if (!object.userData.home) continue;
        // An arrow gives a little nudge, again and again, at what it points to.
        const nudge = (0.5 - 0.5 * Math.cos(t * 4)) * 0.012 * this.boy.size.h;
        object.position.x = object.userData.home.x + Math.cos(object.userData.from) * nudge;
        object.position.y = object.userData.home.y + Math.sin(object.userData.from) * nudge;
      }
    }
  },

  remove() {
    this.left = true;
    for (const list of Object.values(this.marks ?? {})) for (const { object } of list) { object.traverse((one) => one.geometry?.dispose()); object.removeFromParent(); }
    this.ink?.dispose();
    this.boy?.free();
    this.el.removeObject3D('mesh');
  },
});
