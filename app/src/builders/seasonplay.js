/**
 * The seasons lesson's own cast (tools/build/seasons.js writes the lesson).
 *
 *   seasonchild  ONE boy who lives through the three seasons on one spot. He
 *                is the school's boy (people-model.js), moved by its thirteen
 *                bones, so what he does is the verb of each sentence:
 *
 *                  hello     waves at the child
 *                  list      points at the three season cards, one after another
 *                  summer    a sun cap on, licks a big ice cream, wipes his brow, sweats
 *                  monsoon   looks up at the cloud, holds his palms out to the rain, jumps for joy
 *                  umbrella  holds an open umbrella over his head, points at the puddle
 *                  winter    a woollen sweater, scarf and cap: huddles up and
 *                            shivers, then holds both hands out to the fire
 *                  last      points at the cards again, then waves goodbye
 *
 *                What he wears and holds is drawn here and hung on his bones
 *                (a cap on the head bone, sleeves on the arm bones) or put in
 *                his hand each frame (the ice cream, the umbrella), so nothing
 *                floats beside him.
 *   seasoncard   one of the three cards of the list: a board in the season's
 *                colour with its one big sign (a sun, an umbrella, a woolly cap).
 *   seasonmood   the colour of the light, and the mist, for each step: warm
 *                and yellow in summer, fresh under the rain, cool and misty in
 *                winter. ONE of them serves the whole lesson: it knows where
 *                the land's own light was and always eases from where it is to
 *                where the step wants it, so nothing is left tinted.
 *   seasonmound  a low grassy rise he stands on, wearing the meadow's own
 *                grass, so he can stand near the child and still be seen
 *                down to his shoes.
 *
 * Everything is a sum of the step's own seconds (lesson-seconds.js): a paused
 * lesson holds still and every headset agrees.
 */

import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { hop, lookAt, stand, wave } from './people-moves.js';
import { AT, grasp, graspAt, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 between two seconds, 0 outside them, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.4) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Grown from nothing with a little bounce: 0 before `from`, 1 after `from + over`. */
const popped = (t, from, over = 0.45) => {
  const k = clamp01((t - from) / over);
  return k <= 0 ? 0 : 1 + 0.18 * Math.sin(k * Math.PI) * (1 - k) - (1 - k) ** 3;
};
const DEG = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);

const built = (parts, cast = true) => {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = cast;
  mesh.userData.receiveShadow = false;
  mesh.castShadow = cast;
  return mesh;
};
const ball = (r, x, y, z, color, more = {}) => ({ geometry: new THREE.SphereGeometry(r, 16, 12), matrix: place(x, y, z, more), color });

/* ------------------------------------------------------------- the boy -- */

/** What he has on: a yellow shirt and blue jeans all year, and a red woollen sweater in winter. */
const WEAR = {
  plain: { top: '#f7b928', bottom: '#2f5fb5' },
  winter: { top: '#d9342b', bottom: '#2b3358' },
};

const eye = new THREE.Vector3();
const spot = new THREE.Vector3();
const way = new THREE.Vector3();
const near = new THREE.Vector3();
const turn = new THREE.Quaternion();

AFRAME.registerComponent('seasonchild', {
  schema: {
    /** What he does on each step, in step order. */
    acts: { type: 'string', default: 'hello' },
    height: { type: 'number', default: 1.3 },
    /** Degrees he is turned: 0 looks along +z, at a child sat in the middle. */
    face: { type: 'number', default: 0 },
    /** JSON, in the land's own metres: { cards: [[x, y, z] x 3], fire: [x, y, z], puddle: [x, y, z], aside: metres he stands to the side while the cards are up }. */
    plan: { type: 'string', default: '{}' },
  },

  init() {
    this.plan = JSON.parse(this.data.plan || '{}');
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    this.root = new THREE.Group();
    this.undo = new THREE.Matrix4();
    this.top = new THREE.Color(WEAR.plain.top);
    this.bottom = new THREE.Color(WEAR.plain.bottom);
    this.el.setObject3D('life', this.root);

    fetchModels(this.el.sceneEl, ['boy']).then((models) => {
      if (this.left) return;
      const made = person(models, { kind: 'boy', height: this.data.height, tone: 0, own: WEAR.plain, wear: WEAR.plain }, true);
      this.made = made;
      this.root.add(made.mesh);
      this.dress(made);
      // Said again, so the shadows are set on him and on what he has.
      this.el.setObject3D('life', this.root);
    });
  },

  remove() {
    this.left = true;
    for (const mesh of this.things ?? []) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    this.made?.free();
    this.el.removeObject3D('life');
  },

  /** Everything he wears or holds, made once and shown when its season comes. */
  dress(made) {
    const h = made.size.h, { bones } = made;
    made.mesh.updateMatrixWorld(true);
    const rest = (bone) => made.mesh.worldToLocal(new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld));
    const neck = rest(bones.head), chest = rest(bones.chest);
    // The middle of his skull, as the head bone sees it.
    const R = 0.098 * h;
    const skull = [0, h - R * 1.04 - neck.y, 0.032 * h];
    this.skull = skull;
    this.R = R;

    // A sun cap: a crown that covers his hair, a button, and a long peak over his eyes.
    const crown = new THREE.SphereGeometry(R * 1.13, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    this.sunCap = built([
      { geometry: crown, matrix: place(skull[0], skull[1] + R * 0.14, skull[2] - R * 0.04, { sy: 0.9 }), color: '#2f86d9' },
      ball(R * 0.13, skull[0], skull[1] + R * 1.16, skull[2] - R * 0.04, '#ffffff'),
      { geometry: new THREE.SphereGeometry(R, 18, 8), matrix: place(skull[0], skull[1] + R * 0.17, skull[2] + R * 1.12, { rx: 0.14, sx: 0.95, sy: 0.07, sz: 0.78 }), color: '#1f5fa8' },
    ]);
    bones.head.add(this.sunCap);

    // A woolly cap pulled down to his brow and over his ears: red, a cream fold, and a bobble.
    const wool = new THREE.SphereGeometry(R * 1.27, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
    this.woolCap = built([
      { geometry: wool, matrix: place(skull[0], skull[1] + R * 0.2, skull[2] - R * 0.06, { sy: 0.98 }), color: '#e23d3d' },
      { geometry: new THREE.TorusGeometry(R * 1.24, R * 0.2, 10, 28), matrix: place(skull[0], skull[1] + R * 0.2, skull[2] - R * 0.06, { rx: Math.PI / 2 }), color: '#fff3d6' },
      ball(R * 0.34, skull[0], skull[1] + R * 1.62, skull[2] - R * 0.06, '#fff3d6'),
    ]);
    bones.head.add(this.woolCap);

    // A scarf wound round his neck, with two ends hanging down his front.
    const nk = [neck.x - chest.x, neck.y - chest.y, neck.z - chest.z];
    const tail = (x, long, color) => ({ geometry: new THREE.BoxGeometry(0.05 * h, long, 0.018 * h), matrix: place(x, nk[1] - long / 2, nk[2] + 0.075 * h, { rx: -0.12 }), color });
    this.scarf = built([
      { geometry: new THREE.TorusGeometry(0.052 * h, 0.03 * h, 10, 22), matrix: place(0, nk[1] + 0.005 * h, nk[2] + 0.008 * h, { rx: Math.PI / 2, sz: 1.15 }), color: '#ffc928' },
      tail(-0.03 * h, 0.17 * h, '#ffc928'),
      tail(0.035 * h, 0.12 * h, '#f2a700'),
    ]);
    bones.chest.add(this.scarf);

    // The sweater's long sleeves, one piece on each bone of each arm.
    this.sleeves = [];
    for (const s of [1, -1]) {
      const S = s > 0 ? 'R' : 'L';
      const elbow = bones[`fore${S}`].position.toArray();
      const wrist = [s * made.hang[0], made.hang[1], made.hang[2]].map((v) => v * made.size.foreArm * 0.86);
      const upper = built([rod([0, 0, 0], elbow, 0.04 * h, WEAR.winter.top, 10), ball(0.043 * h, 0, 0, 0, WEAR.winter.top)]);
      const lower = built([
        rod([0, 0, 0], wrist, 0.035 * h, WEAR.winter.top, 10), ball(0.04 * h, 0, 0, 0, WEAR.winter.top),
        { geometry: new THREE.TorusGeometry(0.034 * h, 0.012 * h, 6, 14), matrix: new THREE.Matrix4().compose(new THREE.Vector3(...wrist), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...wrist).normalize()), new THREE.Vector3(1, 1, 1)), color: '#fff3d6' },
      ]);
      bones[`arm${S}`].add(upper);
      bones[`fore${S}`].add(lower);
      this.sleeves.push(upper, lower);
    }

    // An ice cream, twice the size of a real one: a cone, two scoops and a cherry. Held by the cone.
    this.iceCream = built([
      { geometry: new THREE.ConeGeometry(0.036 * h, 0.12 * h, 14), matrix: place(0, 0.004 * h, 0, { rx: Math.PI }), color: '#d99a3d' },
      ball(0.047 * h, 0, 0.088 * h, 0, '#ff5fa0'),
      ball(0.038 * h, 0, 0.143 * h, 0, '#fff2cf'),
    ]);

    // An umbrella, held by its handle: eight gores, red and yellow.
    const rim = 0.34 * h, rise = 0.13 * h, long = 0.6 * h;
    const Rc = (rim * rim + rise * rise) / (2 * rise), open = Math.asin(rim / Rc);
    const gores = [];
    for (let i = 0; i < 8; i += 1) {
      gores.push({ geometry: new THREE.SphereGeometry(Rc, 4, 6, (i * Math.PI) / 4, Math.PI / 4, 0, open), matrix: place(0, long - Rc, 0), color: i % 2 ? '#ffd23f' : '#e8372f' });
    }
    this.canopy = built([...gores, ball(0.014 * h, 0, long + 0.008 * h, 0, '#ffd23f')]);
    this.pole = built([
      rod([0, -0.1 * h, 0], [0, long, 0], 0.008 * h, '#9aa2ad', 8),
      { geometry: new THREE.TorusGeometry(0.03 * h, 0.011 * h, 8, 14, Math.PI), matrix: place(0.03 * h, -0.1 * h, 0, { rz: Math.PI }), color: '#e8372f' },
    ]);
    this.umbrella = new THREE.Group().add(this.pole, this.canopy);
    this.umbrellaLong = long;

    // Drops of sweat.
    this.sweat = [0, 1, 2].map(() => built([
      ball(0.02 * h, 0, 0, 0, '#5cc8ff', { sy: 1.2 }),
      { geometry: new THREE.ConeGeometry(0.0165 * h, 0.045 * h, 10), matrix: place(0, 0.031 * h, 0), color: '#5cc8ff' },
    ], false));

    made.mesh.add(this.iceCream, this.umbrella, ...this.sweat);
    this.things = [this.sunCap, this.woolCap, this.scarf, ...this.sleeves, this.iceCream, this.pole, this.canopy, ...this.sweat];
    for (const mesh of this.things) mesh.visible = false;
  },

  /** Where the child's eyes are, as this lesson's land sees them. */
  child() {
    const camera = this.el.sceneEl.camera;
    if (!camera) return eye.set(0, 1.25, 2);
    camera.getWorldPosition(eye);
    return eye.applyMatrix4(this.undo);
  },

  /** A place of the plan (the land's own metres), as this entity sees it. */
  here(place) {
    return place ? near.set(place[0], place[1], place[2]).applyMatrix4(this.undo).toArray() : null;
  },

  /** A place (as this entity sees it), as the boy sees it: across, up from his feet, ahead. */
  seen(x, y, z) {
    const at = this.made.mesh.position, f = this.made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    return spot.set(dx * Math.cos(f) - dz * Math.sin(f), y - at.y, dx * Math.sin(f) + dz * Math.cos(f));
  },

  gaze(x, y, z, much = 1) {
    const made = this.made, p = made.pose;
    const to = this.seen(x, y, z);
    lookAt(p, to.x, to.z, to.y - (made.size.h * 0.9 + p[AT.y]), much);
  },

  reach(s, x, y, z, much = 1) {
    const to = this.seen(x, y, z);
    graspAt(this.made, this.made.pose, s, to.x, to.y, to.z, much);
  },

  /** Where a hand is now, as his own mesh sees it. */
  hand(s) {
    const made = this.made;
    const fore = made.bones[s > 0 ? 'foreR' : 'foreL'];
    spot.set(s * made.hang[0], made.hang[1], made.hang[2]).multiplyScalar(made.size.foreArm);
    return made.mesh.worldToLocal(fore.localToWorld(spot));
  },

  /** Point at the three cards in turn: the first from `from`, the next every `every` seconds. */
  pointAtCards(t, from, every, until) {
    const cards = this.plan.cards ?? [];
    if (!cards.length) return;
    const k = Math.max(0, Math.min(cards.length - 1, (t - from) / every));
    const i = Math.min(cards.length - 2, Math.floor(k)), part = smooth((k - i) * 2.2 - 0.6);
    const a = this.here(cards[Math.max(0, i)]), b = this.here(cards[Math.min(cards.length - 1, i + 1)]);
    const x = a[0] + (b[0] - a[0]) * part, y = a[1] + (b[1] - a[1]) * part, z = a[2] + (b[2] - a[2]) * part;
    const much = during(t, from - 0.3, until, 0.5);
    this.reach(1, x, y, z, much);
    this.gaze(x, y + 0.3, z, much);
    this.made.pose[AT.chest + 1] += 0.22 * much;
  },

  tick() {
    const made = this.made;
    if (!made) return;
    const t = stepSeconds();
    const act = this.acts[Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1))] ?? 'hello';
    const h = made.size.h, p = made.pose;
    const shoulder = made.size.shoulderY - made.rest[1] - made.chestUp;

    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();
    // While the cards are up he stands a little aside, to leave them the middle.
    made.mesh.position.set(act === 'list' || act === 'last' ? this.plan.aside ?? 0 : 0, 0, 0);
    let face = this.data.face;
    for (const mesh of this.things) mesh.visible = false;
    const kid = this.child();
    stand(made, p, t, 0.4);

    switch (act) {
      case 'list':
        face += 16;
        made.mesh.rotation.set(0, face * DEG, 0);
        this.gaze(kid.x, kid.y, kid.z, 0.7);
        this.pointAtCards(t, 0.6, 1.0, 6.4);
        break;

      case 'last': {
        face += 16;
        made.mesh.rotation.set(0, face * DEG, 0);
        this.gaze(kid.x, kid.y, kid.z, 0.8);
        this.pointAtCards(t, 0.6, 1.0, 4.0);
        wave(made, p, t, during(t, 4.5, 99, 0.5), -1);
        break;
      }

      case 'summer': {
        made.mesh.rotation.set(0, face * DEG, 0);
        this.sunCap.visible = true;
        this.gaze(kid.x, kid.y, kid.z, 0.7);
        // The ice cream is held out where it can be seen, and brought in to his mouth for a lick, again and again.
        const lick = smooth(Math.sin(t * 2.5 - 1.2) * 1.6);
        const up = during(t, 0.4, 99, 0.6);
        grasp(made, p, 1, h * (0.17 - 0.13 * lick), shoulder - h * (0.07 + 0.09 * lick), h * (0.17 + 0.02 * lick), up, 0.9);
        p[AT.head + 1] += 0.22 * up * (1 - lick);
        p[AT.head] += 0.1 * up * lick;
        // "It is very hot": his other hand fans his face.
        const fan = during(t, 4.2, 99, 0.5);
        grasp(made, p, -1, -h * (0.1 + 0.035 * Math.sin(t * 13)), shoulder + h * 0.07, h * 0.15, fan, 1.2);
        break;
      }

      case 'monsoon': {
        made.mesh.rotation.set(0, face * DEG, 0);
        // Up at the cloud, then both palms out to the rain, then a jump for joy, twice.
        const jump = t - 5.3, every = 1.35;
        const cycle = jump < 0 || jump > every * 2 ? -1 : (jump % every) / 0.95;
        if (cycle >= 0 && cycle < 1) {
          hop(made, p, cycle, t, 0.4);
          const air = cycle > 0.25 && cycle < 0.75 ? Math.sin(((cycle - 0.25) / 0.5) * Math.PI) : 0;
          made.mesh.position.y = 0.16 * air;
          this.gaze(kid.x, kid.y, kid.z, 0.8);
        } else {
          const palms = during(t, 1.5, 99, 0.6) * (jump > 0 && jump < every * 2 ? 0 : 1);
          for (const s of [1, -1]) grasp(made, p, s, s * h * 0.17, shoulder - h * (0.15 + 0.015 * Math.sin(t * 2.2 + s)), h * 0.17, palms, 0.9);
          const look = during(t, 0.3, 4.6, 0.6);
          lookAt(p, 0.2, 1, 1.3, look);
          if (!look) this.gaze(kid.x, kid.y, kid.z, 0.8);
        }
        break;
      }

      case 'umbrella': {
        made.mesh.rotation.set(0, face * DEG, 0);
        this.gaze(kid.x, kid.y, kid.z, 0.7);
        // The handle in his fist, in front of his shoulder.
        grasp(made, p, -1, -h * 0.07, shoulder - h * 0.12, h * 0.13, 1, 0.5);
        // "Puddles fill up on the ground": his other hand shows the puddle, and he looks at it.
        const puddle = this.here(this.plan.puddle);
        if (puddle) {
          const show = during(t, 4.4, 8.2, 0.6);
          this.reach(1, puddle[0], puddle[1], puddle[2], show);
          this.gaze(puddle[0], puddle[1], puddle[2], show);
        }
        break;
      }

      case 'winter': {
        // Huddled up and shivering, then round to the fire with both hands out to it.
        const warm = smooth((t - 3.6) / 0.9);
        face += 18 + 30 * warm;
        made.mesh.rotation.set(0, face * DEG, 0);
        for (const mesh of [this.woolCap, this.scarf, ...this.sleeves]) mesh.visible = true;
        const cold = 1 - warm;
        const shake = Math.sin(t * 41) * cold;
        p[AT.x] += 0.004 * h * shake;
        p[AT.chest] += 0.1 * cold;
        p[AT.head + 2] += 0.03 * shake;
        // Both fists tucked up under his chin, elbows in.
        for (const s of [1, -1]) grasp(made, p, s, s * h * 0.035, shoulder + h * (0.005 + 0.005 * shake * s), h * 0.105, cold, 0.2);
        this.gaze(kid.x, kid.y, kid.z, 0.7 * cold);
        const fire = this.here(this.plan.fire);
        if (fire && warm) {
          p[AT.lean] += 0.1 * warm;
          for (const s of [1, -1]) {
            const rub = 0.03 * Math.sin(t * 3.1 + s);
            const to = this.seen(fire[0], fire[1], fire[2]);
            // Side by side over the flames, palms to the warmth.
            graspAt(made, p, s, to.x + s * 0.1 * h, to.y + 0.5 + rub, to.z, warm);
          }
          this.gaze(fire[0], fire[1] + 0.5, fire[2], warm * (0.6 + 0.4 * during(t, 4.2, 7.6, 0.8)));
          if (t > 7.6) this.gaze(kid.x, kid.y, kid.z, 0.55 * smooth((t - 7.6) / 0.8));
        }
        break;
      }

      default:
        made.mesh.rotation.set(0, face * DEG, 0);
        this.gaze(kid.x, kid.y, kid.z);
        wave(made, p, t, during(t, 0.5, 5.4, 0.5), 1);
    }

    strike(made);
    made.mesh.updateWorldMatrix(true, true);
    this.wear(act === 'winter' ? WEAR.winter : WEAR.plain);

    if (act === 'summer') {
      // The ice cream stands up out of his fist, tipped a little towards his mouth.
      this.iceCream.visible = true;
      this.iceCream.position.copy(this.hand(1));
      this.iceCream.position.y += 0.03 * h;
      this.iceCream.rotation.set(-0.25, 0, 0.1);
      this.iceCream.scale.setScalar(Math.max(0.001, popped(t, 0.15)));
      // Sweat: a drop comes out on his brow, runs down his cheek and falls.
      const R = this.R;
      this.sweat.forEach((drop, i) => {
        const since = t - 1.4 - i * 0.6;
        const part = ((since % 1.8) + 1.8) % 1.8 / 1.8;
        drop.visible = since > 0;
        const side = i === 1 ? -1 : 1;
        const run = Math.min(1, part / 0.6), fall = Math.max(0, (part - 0.6) / 0.4);
        spot.set(this.skull[0] + side * R * (0.5 + 0.3 * run), this.skull[1] + R * (0.3 - 0.75 * run), this.skull[2] + R * (0.98 - 0.12 * run));
        drop.position.copy(made.mesh.worldToLocal(made.bones.head.localToWorld(spot)));
        drop.position.y -= 0.3 * h * fall * fall;
        drop.scale.setScalar(Math.max(0.001, Math.min(1, part * 8) * (1 - fall * 0.4)));
      });
    }

    if (act === 'umbrella') {
      // The pole runs from his fist to a point over the middle of his head, so the canopy is over him and not beside him.
      this.pole.visible = this.canopy.visible = true;
      const grip = this.hand(-1);
      this.umbrella.position.copy(grip);
      way.set(0.0, 1.2 * h, 0.17 * h).sub(grip);
      const long = way.length();
      this.umbrella.quaternion.copy(turn.setFromUnitVectors(UP, way.normalize()));
      this.umbrella.scale.setScalar(long / this.umbrellaLong);
      // It opens with a little bounce.
      const open = popped(t, 0.25, 0.6);
      this.canopy.scale.set(0.12 + 0.88 * open, 1, 0.12 + 0.88 * open);
    }
  },

  /** Put these colours on his clothes (they are numbers in the program that draws him). */
  wear({ top, bottom }) {
    if (this.wearing === top) return;
    const uniforms = this.el.sceneEl.renderer.properties.get(this.made.mesh.material)?.uniforms;
    if (!uniforms?.wearTop) return;
    uniforms.wearTop.value.set(top);
    uniforms.wearBottom.value.set(bottom);
    this.wearing = top;
  },
});

/* ------------------------------------------------------------ the cards -- */

/** A board with round corners, standing up, `w` by `h`, its foot at `y`. */
function board(w, h, y, r, deep, z = 0) {
  const shape = new THREE.Shape();
  const x0 = -w / 2, x1 = w / 2, y0 = 0, y1 = h;
  shape.moveTo(x0 + r, y0);
  shape.lineTo(x1 - r, y0); shape.quadraticCurveTo(x1, y0, x1, y0 + r);
  shape.lineTo(x1, y1 - r); shape.quadraticCurveTo(x1, y1, x1 - r, y1);
  shape.lineTo(x0 + r, y1); shape.quadraticCurveTo(x0, y1, x0, y1 - r);
  shape.lineTo(x0, y0 + r); shape.quadraticCurveTo(x0, y0, x0 + r, y0);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false, curveSegments: 6 });
  return { geometry, matrix: place(0, y, z) };
}
const shade = (color, by) => `#${new THREE.Color(color).lerp(new THREE.Color(by > 0 ? '#ffffff' : '#000000'), Math.abs(by)).getHexString()}`;

/** The sign of each season, about `r` across, its middle at 0 0, a little proud of the board. */
const SIGNS = {
  summer(r) {
    const parts = [ball(r * 0.56, 0, 0, 0, '#ffb300', { sz: 0.3 }), ball(r * 0.4, 0, 0, r * 0.1, '#ffd23f', { sz: 0.3 })];
    return { still: parts, turning: Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return { geometry: new THREE.ConeGeometry(r * 0.1, r * 0.3, 4), matrix: place(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, 0, { rz: a - Math.PI / 2, sz: 0.35 }), color: '#ff9800' };
    }) };
  },
  monsoon(r) {
    const parts = [];
    for (let i = 0; i < 6; i += 1) {
      parts.push({ geometry: new THREE.SphereGeometry(r * 0.86, 4, 8, (i * Math.PI) / 6, Math.PI / 6, 0, Math.PI / 2), matrix: place(0, r * 0.02, 0, { rx: Math.PI / 2, ry: 0, sz: 0.62 }), color: i % 2 ? '#ffd23f' : '#e8372f' });
    }
    parts.push(rod([0, r * 0.05, 0], [0, -r * 0.78, 0], r * 0.035, '#7b5a3a', 8));
    parts.push({ geometry: new THREE.TorusGeometry(r * 0.11, r * 0.04, 8, 12, Math.PI), matrix: place(r * 0.11, -r * 0.78, 0, { rz: Math.PI }), color: '#7b5a3a' });
    const drops = [[-0.78, -0.3], [-0.45, -0.72], [0.52, -0.42], [0.8, -0.82], [-0.86, -0.92]].flatMap(([x, y]) => [
      ball(r * 0.075, x * r, y * r, 0, '#1c6fd0', { sz: 0.5 }),
      { geometry: new THREE.ConeGeometry(r * 0.06, r * 0.16, 8), matrix: place(x * r, y * r + r * 0.11, 0, { sz: 0.5 }), color: '#1c6fd0' },
    ]);
    return { still: [...parts, ...drops], turning: [] };
  },
  winter(r) {
    const dome = new THREE.SphereGeometry(r * 0.74, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    return { still: [
      { geometry: dome, matrix: place(0, -r * 0.42, 0, { sy: 1.12, sz: 0.5 }), color: '#e23d3d' },
      { geometry: new THREE.CylinderGeometry(r * 0.8, r * 0.8, r * 0.3, 20), matrix: place(0, -r * 0.5, 0, { sz: 0.55 }), color: '#fff3d6' },
      ball(r * 0.26, 0, r * 0.55, 0, '#fff3d6', { sz: 0.7 }),
    ], turning: [] };
  },
};

AFRAME.registerComponent('seasoncard', {
  schema: {
    kind: { type: 'string', default: 'summer' },
    color: { type: 'color', default: '#ffd666' },
    width: { type: 'number', default: 1.26 },
    height: { type: 'number', default: 1.9 },
    /** How high its foot is off the grass: it stands on two short legs. */
    legs: { type: 'number', default: 0.5 },
    /** Where the middle of its sign is, as a share of the board's height from its foot, and how far across the sign is. */
    signAt: { type: 'number', default: 0.66 },
    sign: { type: 'number', default: 0.8 },
  },

  init() {
    const { kind, color, width: w, height: h, legs } = this.data;
    const r = (this.data.sign * w) / 2;
    const cy = legs + h * this.data.signAt;
    const sign = (SIGNS[kind] ?? SIGNS.summer)(r);
    const lift = (part) => ({ ...part, matrix: place(0, cy, 0.085).multiply(part.matrix) });
    const parts = [
      { ...board(w, h, legs, 0.12, 0.05), color: shade(color, -0.12) },
      { ...board(w - 0.1, h - 0.1, legs + 0.05, 0.09, 0.012, 0.05), color: shade(color, 0.42) },
      ...[-1, 1].map((s) => rod([s * w * 0.3, 0, 0.02], [s * w * 0.3, legs + 0.05, 0.02], 0.03, '#8a6a45', 8)),
      ...sign.still.map(lift),
    ];
    this.root = new THREE.Group().add(built(parts));
    if (sign.turning.length) {
      this.turning = built(sign.turning, false);
      this.turning.position.set(0, cy, 0.085);
      this.root.add(this.turning);
    }
    this.el.setObject3D('mesh', this.root);
  },

  tick() {
    if (this.turning) this.turning.rotation.z = lessonSeconds() * 0.35;
  },

  remove() {
    this.root.traverse((one) => one.geometry?.dispose());
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------- the mood -- */

const MOODS = ['sun', 'sky', 'ground', 'fog'];

AFRAME.registerComponent('seasonmood', {
  schema: {
    /** Which mood each step has, in step order; a name that is not in `moods` is the land as it is. */
    acts: { type: 'string', default: '' },
    /**
     * JSON: { <name>: { sun, sky, ground, fog (colours), fill (how many times the sky's own soft light), near, far (metres of mist) } }.
     * Whatever a mood leaves out stays as the land has it.
     */
    moods: { type: 'string', default: '{}' },
    /** Seconds a change takes. */
    ease: { type: 'number', default: 1.5 },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    this.moods = JSON.parse(this.data.moods || '{}');
    this.base = null;
    this.now = null;
    this.goal = new THREE.Color();
    // It is light, not a thing; but whatever asks where a lesson's things are must get an answer. A speck that is never drawn.
    this.speck = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), new THREE.MeshBasicMaterial({ visible: false }));
    this.el.setObject3D('mesh', this.speck);
  },

  lights() {
    return {
      sun: document.querySelector('#sun')?.getObject3D('light'),
      fill: document.querySelector('#sun-sky')?.getObject3D('light'),
      fog: this.el.sceneEl.object3D.fog,
    };
  },

  /** The land's own light, read once, before anything here has touched it. */
  read() {
    const { sun, fill, fog } = this.lights();
    if (!sun || !fill) return null;
    return {
      sun: sun.color.clone(), sky: fill.color.clone(), ground: fill.groundColor.clone(), fill: fill.intensity,
      fog: fog?.color?.clone() ?? new THREE.Color('#ffffff'), near: fog?.near ?? 0, far: fog?.far ?? 0,
    };
  },

  write(state) {
    const { sun, fill, fog } = this.lights();
    if (!sun || !fill) return;
    sun.color.copy(state.sun);
    fill.color.copy(state.sky);
    fill.groundColor.copy(state.ground);
    fill.intensity = state.fill;
    if (fog?.isFog) { fog.color.copy(state.fog); fog.near = state.near; fog.far = state.far; }
  },

  tick(time, dt) {
    const want = this.moods[this.acts[Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1))]] ?? {};
    const plain = !Object.keys(want).length;
    const fresh = !this.ticked;
    this.ticked = true;
    // In a step that asks for nothing, and with nothing of an earlier step left to undo, the land's light is
    // the land's own: it is read afresh, so a land that set its lights after this was made is not put back wrong.
    if (plain && this.settled !== false) {
      this.base = this.read();
      this.now = null;
      return;
    }
    this.base ??= this.read();
    if (!this.base) return;
    this.now ??= { ...this.base, sun: this.base.sun.clone(), sky: this.base.sky.clone(), ground: this.base.ground.clone(), fog: this.base.fog.clone() };
    this.settled = false;
    // A lesson opened cold on such a step is in its light at once; after that every change is eased.
    const k = fresh ? 1 : Math.min(1, (Math.min(dt, 100) / 1000 / Math.max(0.05, this.data.ease)) * 3);
    let off = 0;
    for (const name of MOODS) {
      this.goal.copy(this.base[name]);
      if (want[name]) this.goal.set(want[name]);
      this.now[name].lerp(this.goal, k);
      off += Math.abs(this.now[name].r - this.goal.r) + Math.abs(this.now[name].g - this.goal.g) + Math.abs(this.now[name].b - this.goal.b);
    }
    const number = (name, to) => {
      const goal = to ?? this.base[name];
      this.now[name] += (goal - this.now[name]) * k;
      off += Math.abs(this.now[name] - goal) / Math.max(1, Math.abs(goal));
    };
    number('fill', want.fill === undefined ? undefined : this.base.fill * want.fill);
    number('near', want.near);
    number('far', want.far);
    // Back in a plain step and as good as there: hand the light back exactly.
    if (plain && off < 0.004) {
      this.write(this.base);
      this.settled = true;
      return;
    }
    this.write(this.now);
  },

  remove() {
    if (this.base) this.write(this.base);
    this.speck.geometry.dispose();
    this.speck.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------ the mound -- */

AFRAME.registerComponent('seasonmound', {
  schema: {
    /** Metres across its flat top (a radius), how far out its skirt runs, and how high it is. */
    top: { type: 'number', default: 1 },
    skirt: { type: 'number', default: 2 },
    height: { type: 'number', default: 0.4 },
  },

  /** The meadow's own grass, so the rise is the same lawn (and gets wet with it). */
  grass() {
    return document.querySelector('#ground')?.getObject3D('mesh')?.material ?? null;
  },

  build() {
    const { top, skirt, height } = this.data;
    const at = this.el.object3D.getWorldPosition(new THREE.Vector3());
    const ground = document.querySelector('#ground');
    const wide = Number(ground?.getAttribute('width')) || 140, deep = Number(ground?.getAttribute('height')) || 140;
    const RINGS = 14, SPOKES = 40;
    const position = [], uv = [], index = [];
    for (let r = 0; r <= RINGS; r += 1) {
      const far = r <= 3 ? (top * r) / 3 : top + ((skirt - top) * (r - 3)) / (RINGS - 3);
      const fall = smooth((far - top) / (skirt - top));
      // The last ring goes under the lawn, so the two meet in a clean line.
      const y = r === RINGS ? -0.04 : height * (1 - fall);
      for (let s = 0; s <= SPOKES; s += 1) {
        const a = (s / SPOKES) * Math.PI * 2;
        const x = Math.cos(a) * far, z = Math.sin(a) * far;
        position.push(x, y, z);
        uv.push((at.x + x + wide / 2) / wide, (deep / 2 - (at.z + z)) / deep);
      }
    }
    for (let r = 0; r < RINGS; r += 1) {
      for (let s = 0; s < SPOKES; s += 1) {
        const a = r * (SPOKES + 1) + s, b = a + SPOKES + 1;
        index.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(index);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    // Every part of it faces straight up, as the lawn does: it is lit exactly as the lawn is, so no dark side gives it away as a lump.
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const mesh = new THREE.Mesh(geometry, this.grass() ?? new THREE.MeshStandardMaterial({ color: '#5d8a3a', roughness: 1 }));
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = true;
    mesh.receiveShadow = true;
    this.mesh = mesh;
    this.el.setObject3D('mesh', mesh);
  },

  tick() {
    if (!this.mesh) this.build();
    const grass = this.grass();
    if (grass && this.mesh.material !== grass) {
      if (!this.borrowed) this.mesh.material.dispose();
      this.mesh.material = grass;
      this.borrowed = true;
    }
  },

  remove() {
    this.mesh?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});
