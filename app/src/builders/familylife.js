/**
 * The family at home, and the things that move because of them.
 *
 * Step 1, "This is a home. This is where we live.": the mother is cooking and
 * looks round; the girl is on the mat with her drawing and waves; the boy
 * comes in from the yard and waves too. Everybody who lives here is looking
 * at the child who has just come in.
 *
 * Step 2, "The stove, the cupboard, the mats, all in one room.": each is
 * shown as it is named. The flames leap up under the pot and it boils; the
 * boy swings the cupboard open on all the family's things; the girl gives the
 * rolled-up mat a push and it runs out across the floor. Then they all look
 * up and wave. The voice names them at the same moments in all four
 * languages (`named` in rooms-plan.js).
 *
 * Every frame asks only "it is second 1.4 of step 2, where is the mat?"
 * (lesson-seconds.js), so it is the same on every headset and it all stands
 * still when the teacher pauses. At second 0 of each step everybody is
 * already in their place.
 *
 * Who the people are, and how a body stands or sits, are the school's
 * (schoollife.js, people-moves.js).
 */

import { CUPBOARD_COLOUR, matSkin } from './familyhome.js';
import { chromeMaterial, drum, painted, pot } from './habithome.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, sit, stand, usher, walk, wave } from './people-moves.js';
import { between, strike } from './people-rig.js';
import { during, gazeAt, handOf, putOn, reachTo, smooth } from './roomfolk.js';
import { familyPlan } from './rooms-plan.js';
import { fetchModels, person } from './schoollife.js';
import { along, route } from './school-plan.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const FLAMES = 18, PUFFS = 22;
const a = new THREE.Vector3(), b = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
/** What a flame turns to when it leaps. */
const GOLD = new THREE.Color('#ffb02e');
const one = new THREE.Object3D();
const spot = [0, 0, 0, 0, 0];

const box = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });
const made = (parts, material = flatMaterial(), casts = true) => {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = casts;
  return mesh;
};

/** One soft round puff of steam. */
const puffPicture = () => painted(64, 64, (c) => {
  const soft = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  soft.addColorStop(0, 'rgba(255,255,255,0.9)'); soft.addColorStop(0.5, 'rgba(255,255,255,0.36)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = soft; c.fillRect(0, 0, 64, 64);
});

/** The page she is drawing on: the family's own house. */
const pagePicture = () => painted(128, 96, (c) => {
  c.fillStyle = '#fffef8'; c.fillRect(0, 0, 128, 96);
  c.fillStyle = '#e8473f'; c.beginPath(); c.moveTo(22, 48); c.lineTo(52, 22); c.lineTo(82, 48); c.fill();
  c.fillStyle = '#f2b632'; c.fillRect(28, 48, 48, 32); c.fillStyle = '#7a4a28'; c.fillRect(46, 58, 13, 22);
  c.fillStyle = '#3f9a4b'; c.beginPath(); c.arc(102, 50, 14, 0, 7); c.fill(); c.fillStyle = '#7a4a28'; c.fillRect(99, 60, 6, 20);
  c.fillStyle = '#f5c93c'; c.beginPath(); c.arc(108, 18, 9, 0, 7); c.fill();
});

AFRAME.registerComponent('familylife', {
  init() {
    this.plan = familyPlan();
    const { room, stove, cupboard, roll, spots } = this.plan;
    const root = new THREE.Group();
    this.root = root;

    /* The pot that is cooking, the flat pan with a chapati on it, and the ladle. */
    const steel = chromeMaterial();
    const cooking = made([
      pot([[0.0005, 0], [0.095, 0], [0.12, 0.02], [0.125, 0.12], [0.138, 0.13], [0.132, 0.134], [0.118, 0.126], [0.112, 0.03], [0.0005, 0.02]], stove.pot.x, stove.top + 0.008, stove.pot.z, '#ffffff', {}, 28),
    ], steel);
    const dal = made([drum(0.114, 0.114, 0.004, stove.pot.x, stove.top + 0.112, stove.pot.z, '#eaa92c', {}, 26),
      ...[[0.05, 0.02], [-0.04, 0.05], [0.01, -0.06], [-0.06, -0.03]].map(([x, z], i) => ({ geometry: new THREE.SphereGeometry(0.012, 8, 6), matrix: place(stove.pot.x + x, stove.top + 0.115, stove.pot.z + z), color: i % 2 ? '#5aa84a' : '#f5c24a' }))], flatMaterial(), false);
    const pan = made([
      drum(0.125, 0.115, 0.014, stove.pan.x, stove.top + 0.013, stove.pan.z, '#2b2f33', {}, 26), rod([stove.pan.x + 0.12, stove.top + 0.016, stove.pan.z - 0.02], [stove.pan.x + 0.3, stove.top + 0.04, stove.pan.z - 0.06], 0.011, '#3a2a20', 7),
      drum(0.094, 0.094, 0.009, stove.pan.x, stove.top + 0.025, stove.pan.z, '#efd6a2', {}, 26),
      ...[[0.03, 0.03], [-0.04, 0.01], [0.01, -0.045], [-0.02, 0.055]].map(([x, z]) => drum(0.014, 0.014, 0.001, stove.pan.x + x, stove.top + 0.03, stove.pan.z + z, '#b9803a', {}, 10)),
    ]);
    this.ladle = made([rod([0, -0.02, 0], [0, 0.3, 0], 0.0075, '#ffffff', 7), { geometry: new THREE.SphereGeometry(0.035, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), matrix: place(0, 0.0, 0.02), color: '#ffffff' }], steel);
    root.add(cooking, dal, pan, this.ladle);

    /* The flames: a ring of blue ones under each, one batch, made taller and shorter. */
    const flame = new THREE.ConeGeometry(0.0105, 0.045, 6).translate(0, 0.0225, 0);
    this.flames = new THREE.InstancedMesh(flame, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }), FLAMES * 2);
    this.flames.userData.castShadow = false;
    this.flames.frustumCulled = false;
    root.add(this.flames);

    /* Steam off the pot. */
    this.puffs = Array.from({ length: PUFFS }, () => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false, opacity: 0 }));
      sprite.userData.castShadow = false;
      sprite.renderOrder = 5;
      root.add(sprite);
      return sprite;
    });
    const puff = puffPicture();
    for (const sprite of this.puffs) sprite.material.map = puff;

    /* The cupboard's two doors, each hung at its own outer edge. */
    const { from, to, front, high } = cupboard, wide = (to - from) / 2;
    const leaf = (s) => {
      const group = new THREE.Group();
      const mid = (s * wide) / 2;
      const door = made([
        box(wide - 0.006, high - room.floor - 0.09, 0.022, mid, (high + room.floor + 0.085) / 2, 0, CUPBOARD_COLOUR),
        box(wide - 0.12, 0.62, 0.008, mid, 1.36, 0.014, '#3aa5b4'), box(wide - 0.12, 0.62, 0.008, mid, 0.56, 0.014, '#3aa5b4'),
        box(0.02, 0.16, 0.03, s * (wide - 0.045), 0.98, 0.025, '#f2c94c'),
      ]);
      group.add(door);
      group.position.set(s > 0 ? from : to, 0, front + 0.012);
      root.add(group);
      return group;
    };
    this.doors = { left: leaf(1), right: leaf(-1), wide };

    /* The mat that unrolls: as much of it as is out, and the roll that is left. */
    const long = roll.to - roll.from;
    const flat = new THREE.PlaneGeometry(long, roll.deep, 48, 1).rotateX(-Math.PI / 2).translate(roll.from + long / 2, room.floor + 0.012, roll.z);
    this.out = new THREE.Mesh(flat, matSkin());
    this.out.userData.castShadow = false;
    const rolled = new THREE.CylinderGeometry(1, 1, roll.deep, 22, 1).rotateX(Math.PI / 2);
    this.rolled = new THREE.Mesh(rolled, matSkin());
    root.add(this.out, this.rolled);

    /* Her drawing, and the crayon in her hand. */
    this.page = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.22).rotateX(-Math.PI / 2 + 0.16), new THREE.MeshStandardMaterial({ map: pagePicture(), roughness: 0.9, side: THREE.DoubleSide }));
    this.page.position.set(spots.girl.x + 0.02, room.floor + 0.05, spots.girl.z + 0.42);
    this.page.userData.castShadow = false;
    this.crayon = made([rod([0, 0, 0], [0, 0.09, 0], 0.008, '#e8473f', 7)]);
    root.add(this.page, this.crayon);
    const loose = made([['#2f7de0', -0.2, 0.36, 0.4], ['#3f9a4b', -0.23, 0.42, -0.3], ['#f2b632', 0.24, 0.4, 1.1]].map(([color, x, z, ry]) => ({ geometry: new THREE.CylinderGeometry(0.008, 0.008, 0.09, 7), matrix: place(spots.girl.x + x, room.floor + 0.021, spots.girl.z + z, { rz: Math.PI / 2, ry }), color })), flatMaterial(), false);
    root.add(loose);

    this.el.setObject3D('life', root);
    this.path = route(spots.yard);

    fetchModels(this.el.sceneEl, ['boy', 'girl', 'woman']).then((models) => {
      if (this.left) return;
      const { people } = this.plan;
      this.mother = person(models, { kind: 'woman', height: people.mother, own: {}, wear: { top: '#e2567c', bottom: '#6a3fa0' }, skin: '#a87048' }, true);
      this.girl = person(models, { kind: 'girl', height: people.girl, tone: 0, own: { top: '#f2a21c', bottom: '#1f7a6c' }, wear: { frock: '#f2a21c' } }, true);
      this.boy = person(models, { kind: 'boy', height: people.boy, tone: 2, own: { top: '#2f7fc9', bottom: '#4a4038' }, wear: { shirt: '#2f7fc9', shorts: '#4a4038' } }, true);
      this.gait = gaitOf(this.boy, { bounce: 0.4 });
      root.add(this.mother.mesh, this.girl.mesh, this.boy.mesh);
      // Said again, so the shadows are set on those who have just arrived.
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    for (const figure of [this.mother, this.girl, this.boy]) figure?.free();
    this.puffs[0].material.map.dispose();
    this.page.material.map.dispose();
    this.root.traverse((object) => {
      if (object.isSprite) object.material.dispose();
      if (!object.isMesh || object.isSkinnedMesh) return;
      object.geometry.dispose();
      if (object.material === this.page.material || object === this.flames) object.material.dispose();
    });
    this.el.removeObject3D('life');
  },

  tick() {
    const second = stepNumber() === 2, t = stepSeconds();
    this.kitchen(second, t);
    this.cupboard(second, t);
    this.mats(second, t);
    if (!this.boy) return;
    this.cook(second, t);
    this.draw(second, t);
    this.comeIn(second, t);
  },

  /** Flames and steam. As the stove is named both leap up, and go back. */
  kitchen(second, t) {
    const { stove, named } = this.plan;
    const big = second ? during(t, named.stove - 0.2, named.stove + 1.6, 0.3) : 0;
    const colour = this.tint ??= new THREE.Color();
    for (let i = 0; i < FLAMES * 2; i += 1) {
      const under = i < FLAMES ? stove.pot : stove.pan, round = (i / FLAMES) * Math.PI * 2;
      const leap = i < FLAMES ? big : big * 0.4;
      const lick = 0.75 + 0.25 * Math.sin(t * 17 + i * 2.1) + 0.15 * Math.sin(t * 29 + i * 5.3);
      const r = 0.058 + 0.05 * leap;
      one.position.set(under.x + Math.cos(round) * r, stove.top - 0.028, under.z + Math.sin(round) * r);
      one.rotation.set(Math.sin(round) * 0.5, 0, -Math.cos(round) * 0.5);
      one.scale.set(1.3 + leap * 1.1, lick * (1.15 + leap * 2.7), 1.3 + leap * 1.1);
      one.updateMatrix();
      this.flames.setMatrixAt(i, one.matrix);
      // Blue, with gold at the tips when they leap.
      this.flames.setColorAt(i, colour.set('#4aa3ff').lerp(GOLD, leap * (0.45 + 0.4 * ((i * 0.618) % 1))));
    }
    this.flames.instanceMatrix.needsUpdate = true;
    this.flames.instanceColor.needsUpdate = true;

    this.puffs.forEach((sprite, i) => {
      const life = (t * 0.42 + i * 0.3819) % 1, sway = Math.sin(t * 1.3 + i * 2.4);
      const there = i < 10 ? 1 : big;
      sprite.position.set(stove.pot.x + 0.05 * sway * (0.3 + life) + 0.05 * Math.sin(i * 7), stove.top + 0.15 + life * (0.62 + 0.25 * big), stove.pot.z + 0.06 * Math.cos(i * 5));
      sprite.scale.setScalar(0.15 + (0.36 + 0.2 * big) * life);
      sprite.material.opacity = 0.85 * there * smooth(life / 0.15) * (1 - life) ** 1.4;
    });
  },

  /** The cupboard: shut, until the boy swings it open as it is named. */
  openness(second, t) {
    const { named } = this.plan;
    return second ? smooth((t - named.cupboard + 0.12) / 0.75) : 0;
  },
  cupboard(second, t) {
    const open = this.openness(second, t);
    // The second door comes away after the first, and swings a little at the end of its way.
    const loose = second ? smooth((t - this.plan.named.cupboard - 0.1) / 0.8) : 0;
    const swing = second ? 0.05 * Math.sin((t - 1.9) * 5) * Math.exp(-(t - 1.9)) * smooth((t - 1.9) / 0.1) : 0;
    this.doors.right.rotation.y = 1.85 * open;
    this.doors.left.rotation.y = -(1.75 * loose + swing);
  },

  /** How much of the rolled mat is out, 0 to 1. */
  mats(second, t) {
    const { roll, room, named } = this.plan;
    const gone = second ? 1 - (1 - Math.max(0, Math.min(1, (t - named.mats) / 1.35))) ** 2.2 : 0;
    const long = roll.to - roll.from, out = 0.05 + 0.95 * gone;
    const pieces = Math.round(48 * out);
    this.out.geometry.setDrawRange(0, pieces * 6);
    // What is left on the roll gets thinner, and at the end there is no roll.
    const r = roll.r * Math.sqrt(Math.max(0.0001, 1 - gone)) + 0.006;
    this.rolled.visible = gone < 0.995;
    this.rolled.position.set(roll.from + (pieces / 48) * long, room.floor + 0.012 + r, roll.z);
    this.rolled.scale.set(r, r, 1);
    this.rolled.rotation.z = -(out * long) / (roll.r * 0.75);
    this.unrolled = gone;
  },

  /** The mother: stirring, and looking round to the child. */
  cook(second, t) {
    const { stove, room, spots, named } = this.plan;
    const m = this.mother, p = m.pose;
    // Stirring slowly round; a taste lifted out when the stove is named.
    const lift = second ? during(t, named.stove + 0.25, named.stove + 1.7, 0.35) : 0;
    const waves = second ? during(t, named.all + 0.3, 7.4) : during(t, -1, 4.4);
    // She stirs with the hand by the wall and waves with the other, turning a little from the stove as she does.
    putOn(m, { ...spots.mother, facing: spots.mother.facing + 0.45 * waves }, room.floor);
    stand(m, p, t, 2.2);
    p[6] += 0.06;
    const round = t * 2.6;
    a.set(stove.pot.x + 0.045 * Math.cos(round) + 0.1, stove.top + 0.33 + 0.16 * lift, stove.pot.z + 0.045 * Math.sin(round) - 0.02);
    reachTo(m, -1, a.x, a.y, a.z);
    if (waves > 0) wave(m, p, t, waves, 1);
    const toPot = second ? Math.max(0, 1 - smooth((t - 2.2) / 0.5)) : during(t, 4.6, 60, 0.5);
    gazeAt(m, 0, 1.15, 0);
    if (toPot > 0) gazeAt(m, stove.pot.x, stove.top, stove.pot.z, toPot);
    strike(m);

    // The ladle goes from her hand down into the pot.
    handOf(m, -1, a);
    b.set(stove.pot.x + 0.04 * Math.cos(round + 0.5), stove.top + 0.075 + 0.17 * lift, stove.pot.z + 0.04 * Math.sin(round + 0.5));
    this.ladle.position.copy(b);
    this.ladle.quaternion.setFromUnitVectors(UP, a.sub(b).normalize());
  },

  /** The girl on the mat: a wave, her drawing, and a push for the rolled-up mat. */
  draw(second, t) {
    const { room, roll, spots, named } = this.plan;
    const g = this.girl, p = g.pose;
    putOn(g, spots.girl, room.floor + 0.012);
    sit(g, p, t, 4.4);
    const push = second ? during(t, named.mats - 0.75, named.mats + 0.55, 0.45) : 0;
    const waves = second ? during(t, named.all + 0.1, 7.4) : during(t, -1, 4.2);
    const draws = (1 - push) * (1 - waves);
    // Leaning over to the roll as she pushes it, or over her page.
    p[3] += 0.1 * push + 0.12 * draws;
    p[5] += -0.2 * push;
    p[7] += 0.5 * push;
    const px = this.page.position.x + 0.06 + 0.035 * Math.sin(t * 5.1), pz = this.page.position.z - 0.03 + 0.03 * Math.cos(t * 3.7);
    reachTo(g, 1, px, room.floor + 0.12, pz, draws);
    reachTo(g, -1, this.page.position.x - 0.14, room.floor + 0.07, this.page.position.z, draws);
    if (push > 0) reachTo(g, 1, Math.min(roll.from + 0.04 + 0.16 * smooth((t - named.mats + 0.1) / 0.4), roll.from + 0.14), room.floor + 0.13, roll.z + 0.06, push);
    if (waves > 0) wave(g, p, t + 1.1, waves, 1);
    // Where she looks: the page, then the mat running away from her, then whoever is watching.
    gazeAt(g, this.page.position.x, room.floor, this.page.position.z, draws);
    const follows = second ? during(t, named.mats - 0.8, named.all + 0.3, 0.3) : 0;
    if (follows > 0) gazeAt(g, this.rolled.position.x, 0.1, roll.z, follows);
    if (waves > 0) gazeAt(g, 0, 1.15, 0, waves);
    strike(g);

    this.crayon.visible = draws > 0.5;
    if (this.crayon.visible) { handOf(g, 1, a); this.crayon.position.set(a.x, a.y - 0.055, a.z + 0.015); this.crayon.rotation.set(-0.35, 0, -0.3); }
  },

  /** The boy: in from the yard and a wave; then at the cupboard, his hand on its door. */
  comeIn(second, t) {
    const { room, spots, named, cupboard } = this.plan;
    const f = this.boy, p = f.pose;
    if (!second) {
      const began = -0.6, pace = 0.78, gone = Math.max(0, Math.min(this.path.length, (t - began) * pace));
      const there = t - began - this.path.length / pace;
      along(this.path, gone, spot);
      const turn = smooth(there / 0.6);
      const facing = spot[2] + Math.atan2(Math.sin(spots.boy.facing - spot[2]), Math.cos(spots.boy.facing - spot[2])) * turn;
      putOn(f, { x: spot[0], z: spot[1], facing }, spot[1] < room.back ? room.floor * 0.6 : room.floor);
      walk(f, p, gone, this.gait, t, 6.1);
      if (there > 0) between(p, p, stand(f, f.spare[0], t, 6.1), smooth(there / 0.4));
      wave(f, p, t + 0.4, during(t, 0.9, 5.2), 1);
      gazeAt(f, 0, 1.15, 0, 0.5 + 0.5 * turn);
      strike(f);
      return;
    }
    const open = this.openness(second, t);
    // He has hold of the door before it is named, and steps back with it as it swings.
    const back = smooth(open);
    putOn(f, { x: spots.opens.x + 0.1 * back, z: spots.opens.z + 0.06 * back, facing: spots.opens.facing + 0.5 * smooth((t - named.all) / 0.5) }, room.floor);
    stand(f, p, t, 6.1);
    const angle = this.doors.right.rotation.y, reach = this.doors.wide - 0.06;
    const hx = cupboard.to - Math.cos(angle) * reach, hz = cupboard.front + 0.05 + Math.sin(angle) * reach;
    const holds = 1 - smooth((t - named.mats) / 0.4);
    if (holds > 0) reachTo(f, -1, hx, 0.98, hz, holds);
    // "See?": an open hand to what is inside.
    const shows = during(t, named.cupboard + 0.5, named.all + 0.1, 0.3);
    if (shows > 0) usher(f, p, shows, 1);
    const waves = during(t, named.all + 0.35, 7.4);
    if (waves > 0) wave(f, p, t, waves, 1);
    gazeAt(f, 0, 1.15, 0, smooth((t - named.cupboard - 0.5) / 0.4));
    const inside = 1 - smooth((t - named.cupboard - 0.5) / 0.4);
    if (inside > 0) gazeAt(f, (cupboard.from + cupboard.to) / 2, 1.1, cupboard.front, inside);
    strike(f);
  },
});
