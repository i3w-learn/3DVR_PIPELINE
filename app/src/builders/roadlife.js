/**
 * The town crossing of the road safety lesson, alive: the traffic light,
 * the white paint on the road, the vehicles that stop at red and go at
 * green, the woman on the scooter in her helmet, and the mother and her
 * daughter who look right and left and cross hand in hand.
 *
 * What happens in each step is written in road-plan.js (`STEPS`), and this
 * only plays it. Every frame asks "it is second 2.3 of step 5: where is the
 * car, what does the light show?" (lesson-seconds.js), so thirty headsets
 * see the same car stop at the same moment, the teacher's Pause holds the
 * road still, and a step opened while paused shows its first moment: the
 * traffic already on its way in.
 *
 * The light is built here, not fetched: its lamps have to change colour
 * when the lesson says, and a downloaded one is a picture of one lit lamp.
 * The vehicles are the same real models the transport lessons use, fetched
 * once and copied; the people are the school's (schoollife.js) and walk
 * the school's walk (people-moves.js).
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, stand, walk, wave } from './people-moves.js';
import { AT, between, graspAt, plant, still, strike } from './people-rig.js';
import { gazeAt, reachTo, smooth } from './roomfolk.js';
import { fetchModels, person } from './schoollife.js';
import { along, route } from './school-plan.js';
import { BRAKE, CROSSING, FOLK, LANES, LIGHT, PULL, RIDER, ROAD, SPEED, STEPS, VEHICLES, lightAt, waitAt } from './road-plan.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const LAMPS = { red: '#ff0000', yellow: '#ffb000', green: '#16e050' };
/** How bright each lit lamp is: red saturates to orange if it is pushed as hard as the others. */
const GLOW = { red: 0.85, yellow: 1.6, green: 1.9 };
const DARK = { red: '#3a1512', yellow: '#3a2e10', green: '#10301a' };

/**
 * The scooter, in its own metres (nose along +z): the top of the seat, the
 * floorboard the feet rest on, and the grips. Measured off the model.
 */
const SCOOTER = { seat: { y: 0.8, z: -0.22 }, foot: { y: 0.3, z: 0.2 }, grip: { x: 0.29, y: 1.0, z: 0.42 } };

/** Which way each model's nose points, as a turn from +z (radians). */
const NOSE = { realscooter: 0 };

const spot = [0, 0, 0, 0, 0];
const v = new THREE.Vector3();

/** One white box of road paint. */
const paint = (w, d, x, z) => ({ geometry: new THREE.BoxGeometry(w, 0.006, d), matrix: place(x, 0.03, z), color: '#eeece4' });

/** A soft round glow, for a lit lamp. */
function glowPicture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d');
  const soft = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  soft.addColorStop(0, 'rgba(255,255,255,0.95)');
  soft.addColorStop(0.35, 'rgba(255,255,255,0.4)');
  soft.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = soft;
  c.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** How far a vehicle is from where it waits, `t` seconds into a step. Positive is behind the line. */
function behind(item, t) {
  if (item.arrive !== undefined) {
    // At town speed, then braking evenly to a stop at the line.
    const brakeFor = SPEED / BRAKE;
    const begins = item.arrive - brakeFor;
    if (t >= item.arrive) return 0;
    if (t >= begins) return 0.5 * BRAKE * (item.arrive - t) ** 2;
    return 0.5 * BRAKE * brakeFor ** 2 + SPEED * (begins - t);
  }
  if (item.go !== undefined) {
    // Pulling away: faster and faster up to town speed, then steady.
    const gone = t - item.go;
    if (gone <= 0) return 0;
    const upTo = SPEED / PULL;
    return -(gone < upTo ? 0.5 * PULL * gone * gone : 0.5 * PULL * upTo * upTo + SPEED * (gone - upTo));
  }
  return 0;
}

AFRAME.registerComponent('roadlife', {
  schema: {},

  init() {
    const root = (this.root = new THREE.Group());
    this.marks(root);
    this.head = this.light(root);
    this.el.setObject3D('life', root);

    this.models = {};
    this.pool = {};
    this.shown = [];
    this.step = 0;
    this.fetchVehicles();
    fetchModels(this.el.sceneEl, ['woman', 'girl']).then((people) => {
      if (this.left) return;
      this.mother = person(people, { kind: 'woman', height: FOLK.mother, own: {}, wear: { top: '#2f6fb3', bottom: '#d9a520' }, skin: '#a87048' }, true);
      this.girl = person(people, { kind: 'girl', height: FOLK.girl, tone: 1, wear: { frock: '#f2f1ec' } }, true);
      this.rider = person(people, { kind: 'woman', height: RIDER.height, tone: 3, own: {}, wear: { top: '#7a3f9e', bottom: '#2c2c3a' }, skin: '#8a5a3a' }, true);
      this.gaits = { mother: gaitOf(this.mother, { bounce: 0.1 }), girl: gaitOf(this.girl, { bounce: 0.6 }) };
      this.helmet(this.rider);
      root.add(this.mother.mesh, this.girl.mesh);
      this.mother.mesh.visible = this.girl.mesh.visible = false;
      this.step = 0;
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    for (const figure of [this.mother, this.girl, this.rider]) figure?.free();
    this.root.traverse((object) => {
      if (object.isMesh && !object.isSkinnedMesh && object.userData.ownGeometry) object.geometry.dispose();
    });
    this.el.removeObject3D('life');
  },

  /** The paint on the road: the stripes of the crossing and a stop line across each lane. */
  marks(root) {
    const parts = [];
    const { x, wide, stripe, gap } = CROSSING;
    for (let z = ROAD.near - 0.35; z > ROAD.far + 0.3; z -= stripe + gap) parts.push(paint(wide, stripe, x, z - stripe / 2));
    const half = ROAD.wide / 2;
    for (const lane of Object.values(LANES)) {
      const middle = lane.z;
      parts.push(paint(0.3, half - 0.25, lane.stop + 0.15 * -lane.dir, middle));
    }
    const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
    mesh.userData.castShadow = false;
    mesh.userData.ownGeometry = true;
    root.add(mesh);
  },

  /**
   * The traffic light: a grey pole on the far footpath, and two heads at
   * the top, one turned to the child and the road's near lane, one to the
   * far lane coming from the left. Three lamps each, under little hoods.
   */
  light(root) {
    const k = LIGHT.size;
    const group = new THREE.Group();
    group.position.set(LIGHT.x, 0, LIGHT.z);
    const top = 2.35 * k;
    const pole = new THREE.Mesh(mergeParts([
      rod([0, 0, 0], [0, top + 0.95 * k, 0], 0.07 * k, '#4b5054', 10),
      { geometry: new THREE.CylinderGeometry(0.14 * k, 0.17 * k, 0.12, 14), matrix: place(0, 0.06, 0), color: '#5d6266' },
    ]), flatMaterial());
    pole.userData.ownGeometry = true;
    group.add(pole);

    this.glow = glowPicture();
    const lamps = [];
    const headAt = (turn, out) => {
      const head = new THREE.Group();
      head.position.set(Math.sin(turn) * out, top, Math.cos(turn) * out);
      head.rotation.y = turn;
      // The box, a white rim round its face, and the hoods over each lamp.
      const box = [
        { geometry: new THREE.BoxGeometry(0.4 * k, 1.05 * k, 0.26 * k), matrix: place(0, 0.5 * k, 0), color: '#1d2022' },
        { geometry: new THREE.BoxGeometry(0.5 * k, 1.17 * k, 0.03 * k), matrix: place(0, 0.5 * k, -0.12 * k), color: '#e8e8e2' },
        { geometry: new THREE.BoxGeometry(0.46 * k, 1.12 * k, 0.03 * k), matrix: place(0, 0.5 * k, -0.105 * k), color: '#1d2022' },
      ];
      ['red', 'yellow', 'green'].forEach((name, i) => {
        const y = (0.84 - i * 0.33) * k;
        const hood = new THREE.CylinderGeometry(0.16 * k, 0.16 * k, 0.2 * k, 16, 1, true, -Math.PI / 2, Math.PI * 1.15);
        hood.rotateX(Math.PI / 2);
        box.push({ geometry: hood, matrix: place(0, y + 0.005, 0.22 * k), color: '#15181a' });
      });
      const body = new THREE.Mesh(mergeParts(box), flatMaterial());
      body.userData.ownGeometry = true;
      head.add(body);
      ['red', 'yellow', 'green'].forEach((name, i) => {
        const y = (0.84 - i * 0.33) * k;
        const material = new THREE.MeshStandardMaterial({ color: DARK[name], roughness: 0.35, metalness: 0, emissive: LAMPS[name], emissiveIntensity: 0 });
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.125 * k, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.45), material);
        lamp.position.set(0, y, 0.13 * k);
        lamp.userData.castShadow = false;
        lamp.userData.ownGeometry = true;
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: LAMPS[name], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        halo.scale.setScalar(0.7 * k);
        halo.position.set(0, y, 0.2 * k);
        head.add(lamp, halo);
        lamps.push({ name, material, halo });
      });
      group.add(head);
    };
    // To the child (and the near lane), and to the far lane coming from the left.
    headAt(0, 0.16 * k);
    headAt(-Math.PI / 2, 0.16 * k);
    root.add(group);
    return lamps;
  },

  /** A helmet on the rider's head, red, with a dark visor: a figure's head has a bone to carry it. */
  helmet(figure) {
    const { h } = figure.size;
    still(figure.pose);
    strike(figure);
    figure.mesh.updateWorldMatrix(true, true);
    const bone = figure.bones.head;
    const r = h * 0.083;
    const shell = new THREE.Mesh(new THREE.SphereGeometry(r, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.7), new THREE.MeshStandardMaterial({ color: RIDER.helmet, roughness: 0.28, metalness: 0.1 }));
    const visor = new THREE.Mesh(new THREE.SphereGeometry(r * 1.025, 22, 14, -Math.PI * 0.32, Math.PI * 0.64, Math.PI * 0.34, Math.PI * 0.3), new THREE.MeshStandardMaterial({ color: '#15191d', roughness: 0.12, metalness: 0.3 }));
    // The sphere's own front is +z only after this turn: its seam lies at the back.
    visor.rotation.y = Math.PI / 2;
    visor.rotation.order = 'YXZ';
    const helmet = new THREE.Group();
    helmet.add(shell, visor);
    // Where the middle of the head is on a person standing, as the head bone sees it.
    v.set(0, h * 0.925, h * 0.012);
    figure.mesh.localToWorld(v);
    bone.worldToLocal(v);
    helmet.position.copy(v);
    helmet.scale.set(1, 1.04, 1.1);
    bone.add(helmet);
    this.helmetMesh = helmet;
  },

  /** The vehicle models, fetched once each. */
  fetchVehicles() {
    const loader = new THREE.GLTFLoader();
    const draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) loader.setDRACOLoader(draco);
    for (const [kind, { model }] of Object.entries(VEHICLES)) {
      loader.load(`assets/models/${model}.glb`, (gltf) => {
        if (this.left) return;
        this.models[kind] = gltf.scene;
        this.step = 0;
      }, undefined, (error) => console.warn(`[roadlife] no ${model}: ${error?.message ?? error}`));
    }
  },

  /** A copy of a vehicle, from those not already on the road this step. */
  take(kind, used) {
    const list = (this.pool[kind] ??= []);
    let made = list.find((group) => !used.has(group));
    if (!made && this.models[kind]) {
      made = new THREE.Group();
      made.add(this.models[kind].clone(true));
      list.push(made);
      this.root.add(made);
      this.fresh = true;
    }
    if (made) used.add(made);
    return made;
  },

  /** The step has changed: put on the road what this step has. */
  cast(n) {
    const plan = STEPS[n - 1] ?? { traffic: [] };
    const used = new Set();
    this.fresh = false;
    for (const group of Object.values(this.pool).flat()) group.visible = false;
    this.shown = plan.traffic.map((item) => {
      const made = this.take(item.kind, used);
      if (!made) return null;
      made.visible = true;
      return { item, made, seed: Math.random() * 6 };
    }).filter(Boolean);
    if (this.rider) {
      this.rider.mesh.removeFromParent();
      const scooter = this.shown.find((s) => s.item.kind === 'scooter');
      if (scooter) scooter.made.add(this.rider.mesh);
    }
    if (this.fresh || this.rider) this.el.setObject3D('life', this.root);
    this.plan = plan;
  },

  tick() {
    const n = stepNumber(), t = stepSeconds();
    const ready = Object.keys(this.models).length === Object.keys(VEHICLES).length;
    if (n !== this.step && ready) { this.step = n; this.cast(n); }
    this.lamps(n, t);
    for (const one of this.shown) this.drive(one, t);
    if (this.mother) this.folk(n, t);
  },

  lamps(n, t) {
    const on = lightAt(n, t);
    for (const lamp of this.head) {
      const lit = lamp.name === on;
      lamp.material.emissiveIntensity = lit ? GLOW[lamp.name] : 0;
      lamp.material.color.set(lit ? (lamp.name === 'red' ? '#c00000' : LAMPS[lamp.name]) : DARK[lamp.name]);
      lamp.halo.visible = lit;
    }
  },

  /** Where a vehicle is now, and the rider on it. */
  drive({ item, made, seed }, t) {
    const lane = LANES[item.lane];
    const { long } = VEHICLES[item.kind];
    let x;
    if (item.flow !== undefined) {
      const span = 130;
      x = -lane.dir * span / 2 + lane.dir * (((item.flow + SPEED * t) % span + span) % span);
    } else {
      const ahead = this.shown.filter((s) => s.item.lane === item.lane && s.item.flow === undefined && (s.item.queue ?? 0) < (item.queue ?? 0));
      const lengths = [...ahead.sort((a, b) => a.item.queue - b.item.queue).map((s) => VEHICLES[s.item.kind].long), long];
      x = waitAt(item.lane, lengths) - lane.dir * behind(item, t);
    }
    const parked = item.flow === undefined && behind(item, t) === 0;
    made.position.set(x, parked ? 0.004 + 0.003 * Math.sin(t * 46 + seed * 9) : 0, lane.z);
    made.rotation.y = lane.dir * Math.PI / 2 + (NOSE[VEHICLES[item.kind].model] ?? 0);
    made.visible = Math.abs(x) < 70;
    if (item.kind === 'scooter' && this.rider) this.ride(t, parked);
  },

  /** The woman on the scooter: on the seat, feet on the floorboard, hands on the grips, looking ahead. */
  ride(t, waiting) {
    const f = this.rider, p = f.pose;
    still(p);
    const { hipY, hipWide, ankle } = f.size;
    f.mesh.position.set(0, 0, SCOOTER.seat.z);
    f.mesh.rotation.y = 0;
    p[AT.y] = SCOOTER.seat.y + 0.08 - hipY;
    p[AT.lean] = 0.1;
    p[AT.chest] = 0.05;
    for (let s = 1; s >= -1; s -= 2) {
      plant(f, p, s, s * hipWide * 1.5, SCOOTER.foot.y + ankle, SCOOTER.foot.z - SCOOTER.seat.z);
      graspAt(f, p, s, s * SCOOTER.grip.x, SCOOTER.grip.y, SCOOTER.grip.z - SCOOTER.seat.z);
    }
    // Waiting at the light, she looks up at it now and then.
    if (waiting) p[AT.head] -= 0.12 * smooth(Math.sin(t * 0.7) * 2);
    strike(f);
  },

  /** The mother and her daughter. */
  folk(n, t) {
    const plan = this.plan?.folk;
    const m = this.mother, g = this.girl;
    m.mesh.visible = g.mesh.visible = Boolean(plan);
    if (!plan) return;

    // Where the middle of the pair is, which way they face, and how far they have walked.
    let gone = 0, walking = 0, settled = 1;
    if (plan.walk) {
      if (this.walkFor !== plan) { this.walkFor = plan; this.path = route(plan.walk); }
      gone = Math.max(0, Math.min(this.path.length, (t - plan.from) * FOLK.pace));
      along(this.path, gone, spot);
      const left = this.path.length - gone;
      walking = gone > 0 ? smooth(left / 0.35) : 0;
      settled = 1 - walking;
    } else {
      spot[0] = plan.stand.x; spot[1] = plan.stand.z; spot[2] = plan.stand.facing;
    }
    const [cx, cz, facing] = spot;
    // The figure's right, as the land sees it.
    const rx = -Math.cos(facing), rz = Math.sin(facing);
    const half = FOLK.apart / 2;
    const fx = Math.sin(facing), fz = Math.cos(facing);
    // The hands meet between them, a little in front.
    const hx = cx + fx * 0.08, hz = cz + fz * 0.08;

    const each = (f, side, gait, seed, holdWith, waveWith) => {
      const p = f.pose;
      f.mesh.position.set(cx + rx * half * side, 0, cz + rz * half * side);
      f.mesh.rotation.y = facing;
      if (walking > 0) {
        walk(f, p, gone, gait, t, seed);
        if (settled > 0) between(p, p, stand(f, f.spare[0], t, seed), settled);
      } else stand(f, p, t, seed);
      reachTo(f, holdWith, hx, f === g ? 0.6 : 0.64, hz, 1);
      if (plan.wave !== undefined) wave(f, p, t + seed, smooth((t - plan.wave) / 0.6), waveWith);
      if (plan.look) {
        const [a, b, c, d] = plan.look;
        const right = smooth((t - a) / 0.35) * (1 - smooth((t - b) / 0.35)) + smooth((t - c) / 0.35) * (1 - smooth((t - d) / 0.35));
        const leftward = smooth((t - b) / 0.35) * (1 - smooth((t - c) / 0.35));
        const eye = f.size.h * 0.9;
        if (right > 0) gazeAt(f, f.mesh.position.x + rx * 6 + fx * 1.5, eye, f.mesh.position.z + rz * 6 + fz * 1.5, right);
        if (leftward > 0) gazeAt(f, f.mesh.position.x - rx * 6 + fx * 1.5, eye, f.mesh.position.z - rz * 6 + fz * 1.5, leftward);
      } else if (!walking && plan.wave !== undefined) {
        gazeAt(f, 0, 1.15, 0, 1);
      }
      strike(f);
    };
    // The mother on the right holds with her left hand (+x side), the girl on her left with her right.
    each(m, 1, this.gaits.mother, 1.3, 1, -1);
    each(g, -1, this.gaits.girl, 4.1, -1, 1);
  },
});
