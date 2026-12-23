/**
 * The life of the school: who is walking up to the door, who is on the
 * swing, who is kicking a ball, the sparrows, the teacher, and at the end
 * the song the whole class gets up for.
 *
 * The building (anganwadi.js) is a place. This is the morning in it. A yard
 * with nobody in it is a photograph of a school, and the child being shown
 * round has been in a real one: they know it is full of other children.
 *
 * ## Nothing here remembers anything
 *
 * Every frame, each child is asked one question: "it is second 31 of the
 * lesson, where are you and what are you doing?" The answer is a sum (how
 * far along their path, which foot is down, is the ball on its way) and
 * never "what I was doing last frame, a bit further on". So thirty headsets
 * that agree on the second agree on the whole yard, and a teacher who goes
 * back a step finds everybody back where they were. The plan of who goes
 * where is school-plan.js; how a body walks or sits is people-moves.js.
 *
 * ## Who the people are
 *
 * Three models made from real people (people-model.js): a boy, a girl and
 * a woman in a saree. Every boy is the one boy and every girl the one girl,
 * each at their own height, in their own skin, most in the school's white
 * and navy and a few in their own clothes. If a model cannot be fetched,
 * that person is drawn instead (people-real.js), so a school is never empty.
 *
 * ## What it costs
 *
 * A child is one mesh of about 5,800 triangles and the teacher one of
 * 7,900, moved by their bones on the graphics chip: one drawing instruction
 * each, eleven people in all, and one picture each for boys, girls and the
 * teacher. The seven sparrows are one instruction for the bodies and one
 * for the wings. Nothing is made while it runs; every number is written
 * into something that was made when the people arrived.
 *
 * `schoollife` is the yard and the class, and goes in the place's own file.
 * `schoolteacher` is the teacher alone, so a lesson can ring her and name her.
 */

import { lessonSeconds } from './lesson-seconds.js';
import { clap, gaitOf, hop, kick, lookAt, namaste, reach, ride, sit, stand, usher, walk, wave } from './people-moves.js';
import { loadPerson, modelled, unmodel } from './people-model.js';
import { between, rigged, strike, unrig } from './people-rig.js';
import { realFigure } from './people-real.js';
import { along, BALL, beat, CHILDREN, CIRCLE, DOOR_Z, greeting, GREET, ROOM, setsOff, SPARROWS, SWING, TEACHER, walked } from './school-plan.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
/** Skin, from wheat to deep brown: a class is never all one colour. */
const SKINS = ['#b9825a', '#a87048', '#c08e66', '#9a6642', '#b07a52'];
/** The same for a model, whose skin is in its picture: how much of its light is kept. */
const TONES = [1, 0.84, 0.94, 0.76, 0.88];
/** The model each kind of person is made from. */
const MODELS = { boy: 'realschoolboy', girl: 'realschoolgirl', woman: 'realdidi' };
/** What the school wears: a white shirt, and navy below. */
const UNIFORM = { top: '#f2f1ec', bottom: '#27335c' };

/**
 * Fetch the models for these kinds of people. One that cannot be fetched is
 * left out, and `person` draws that kind instead.
 */
export function fetchModels(sceneEl, kinds) {
  const models = {};
  return Promise.all(kinds.map((kind) => loadPerson(sceneEl, MODELS[kind]).then(
    (model) => { models[kind] = model; },
    (error) => console.warn(`[school] No model for a ${kind} (${error?.message ?? error}); drawing one instead.`)
  ))).then(() => models);
}
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, and `soft` seconds of rise and fall at its ends. */
const during = (t, from, to, soft = 0.5) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
/** Quick at first and slowing to a stop: a ball rolling over grass. */
const slowing = (k) => 1 - (1 - clamp01(k)) ** 2;

const spot = [0, 0, 0, 0, 0];
const eye = new THREE.Vector3();

/**
 * Somebody to move, with their bones: from the model of their kind, or
 * drawn if there is none. `tone` is which skin of the five; `own` is
 * clothes of their own for a model (`{}` for what it came in) in place of
 * the uniform; `wear` and `skin` are what a drawn one has. Shadows only out
 * of doors.
 */
export function person(models, { kind, height, tone = 0, own, wear, skin }, outdoors) {
  const model = models[kind];
  const made = model
    ? modelled(model, { height, wear: { ...(own ?? UNIFORM), skin: TONES[tone % TONES.length] } })
    : rigged(realFigure({ kind, height, wear, skin: skin ?? SKINS[tone % SKINS.length] }));
  made.drawn = !model;
  made.free = () => (model ? unmodel(made) : unrig(made));
  made.mesh.userData.castShadow = outdoors;
  // A figure this small shading itself is stripes across its own face.
  made.mesh.userData.receiveShadow = false;
  return made;
}

/**
 * How high the ground is, `z` far up the school's way in: the yard, then
 * the step up to the veranda, then the floor of the room with its mat.
 */
function groundAt(z) {
  if (z < DOOR_Z) return ROOM.floor + 0.02;
  return ROOM.floor * smooth((DOOR_Z + ROOM.veranda + 0.65 - z) / 0.45);
}

/** Stand a figure at a place on the land, facing a way. `z` is where that is up the school's way in, if not `z` itself. */
function put(made, x, z, facing, at = z) {
  made.mesh.position.set(x, groundAt(at), z);
  made.mesh.rotation.y = facing;
}

/** Turn a figure's head to a place on the land (`much` of the way). */
function glance(made, toX, toZ, much = 1, up = 0) {
  const { x, z } = made.mesh.position, facing = made.mesh.rotation.y;
  const dx = toX - x, dz = toZ - z;
  lookAt(made.pose, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), up, much);
}

/** Where the child wearing the headset is, on the land. */
function whereTheChildIs(el) {
  el.sceneEl.camera.getWorldPosition(eye);
  return el.object3D.worldToLocal(eye);
}

/** The second a walking child reaches their place on the mat. */
const arrives = (child) => setsOff(child) + child.path.length / child.pace + (child.greets ? 2.4 : 0);

/* ----------------------------------------------------------------- yard -- */

/** A ball in three colours, so that it can be seen to roll. */
function ballMesh() {
  const geometry = new THREE.IcosahedronGeometry(BALL.r, 2);
  const at = geometry.getAttribute('position');
  const colour = new Float32Array(at.count * 3);
  const paints = ['#e8473f', '#f5d43c', '#3f8fd6', '#ffffff'].map((c) => new THREE.Color(c));
  for (let i = 0; i < at.count; i += 3) {
    // Each small face takes the colour of the slice of the ball its middle is in.
    const x = at.getX(i) + at.getX(i + 1) + at.getX(i + 2), z = at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2);
    const paint = paints[Math.floor(((Math.atan2(z, x) + Math.PI) / TAU) * 8) % 4];
    for (let k = 0; k < 3; k += 1) colour.set([paint.r, paint.g, paint.b], (i + k) * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const mesh = new THREE.Mesh(geometry, flatMaterial());
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** One sparrow, beak along +z, about as long as a child's hand. */
function sparrowParts() {
  const ball = (r, x, y, z, color, o) => ({ geometry: new THREE.IcosahedronGeometry(r, 1), matrix: place(x, y, z, o), color, shade: [0.8, 1.08] });
  return [
    ball(1, 0, 0.055, 0, '#8a6444', { sx: 0.042, sy: 0.04, sz: 0.066 }),
    ball(1, 0, 0.04, 0.012, '#d9cdb8', { sx: 0.036, sy: 0.03, sz: 0.05 }),
    ball(0.03, 0, 0.092, 0.05, '#7a4f33'),
    ball(0.014, 0, 0.086, 0.07, '#e9e2d2', { sx: 1.6 }),
    { geometry: new THREE.ConeGeometry(0.009, 0.024, 4), matrix: place(0, 0.09, 0.085, { rx: Math.PI / 2 }), color: '#3a2c24' },
    { geometry: new THREE.BoxGeometry(0.03, 0.006, 0.07), matrix: place(0, 0.066, -0.085, { rx: -0.3 }), color: '#6b4a30' },
    // Wings, folded along the back.
    ball(1, 0.034, 0.06, -0.008, '#6b4a30', { sx: 0.012, sy: 0.026, sz: 0.05 }),
    ball(1, -0.034, 0.06, -0.008, '#6b4a30', { sx: 0.012, sy: 0.026, sz: 0.05 }),
  ];
}

/** A wing spread to fly: a flat blade out along +x from the shoulder. */
function wingParts() {
  return [{ geometry: new THREE.BoxGeometry(0.1, 0.006, 0.055), matrix: place(0.05, 0, 0), color: '#6b4a30' }];
}

/**
 * The song, to look at: notes that rise from the class, and marigold petals
 * that come down over it. Flat and bright, three drawing instructions in
 * all, and every one of them a sum of the lesson's seconds.
 */
const NOTES = 5, PETALS = 60;
const PAINTS = ['#e8473f', '#f59b23', '#2f8fd6', '#3fa35a', '#d9487a', '#7b5cc4'].map((c) => new THREE.Color(c));
const PETAL_PAINTS = ['#f59b23', '#ffc531', '#f2762b', '#ffd95e', '#ef5a7c'].map((c) => new THREE.Color(c));
function noteMaterial(pair) {
  const size = 128, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  c.fillStyle = c.strokeStyle = '#ffffff';
  c.lineWidth = 9;
  c.lineCap = 'round';
  const head = (x, y) => { c.beginPath(); c.ellipse(x, y, 17, 12.5, -0.4, 0, TAU); c.fill(); };
  const stem = (x, y, top) => { c.beginPath(); c.moveTo(x + 14, y - 3); c.lineTo(x + 14, top); c.stroke(); };
  if (pair) {
    head(30, 98); stem(30, 98, 28); head(84, 88); stem(84, 88, 18);
    c.lineWidth = 15; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(40, 30); c.lineTo(102, 20); c.stroke();
  } else {
    head(48, 98); stem(48, 98, 20);
    c.lineWidth = 11;
    c.beginPath(); c.moveTo(62, 22); c.quadraticCurveTo(98, 34, 88, 66); c.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false });
}
function songMeshes() {
  const flock = (geometry, material, count, paints) => {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    for (let i = 0; i < count; i += 1) mesh.setColorAt(i, paints[i % paints.length]);
    mesh.frustumCulled = false;
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    mesh.visible = false;
    return mesh;
  };
  const card = new THREE.PlaneGeometry(0.5, 0.5);
  return [
    flock(card, noteMaterial(false), NOTES, PAINTS),
    flock(card, noteMaterial(true), NOTES, PAINTS.slice(2).concat(PAINTS.slice(0, 2))),
    flock(new THREE.CircleGeometry(0.066, 6), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), PETALS, PETAL_PAINTS),
  ];
}
/** A number from 0 to 1 that is always the same for the same `n`. */
const chance = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };

const bird = new THREE.Object3D();
const wing = new THREE.Object3D();
const wingAt = new THREE.Matrix4();
const rollAxis = new THREE.Vector3();
const rolled = new THREE.Quaternion();

/**
 * The leaves of a tree, moved by a light wind: more the higher up they are,
 * and a small quick flutter on top for the leaves themselves. Added to the
 * tree's own way of being drawn, after whatever is already there.
 */
const WIND = { value: 0 };
function sways(material) {
  if (material.userData.schoolWind && material.onBeforeCompile === material.userData.schoolWind) return;
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey?.bind(material);
  const leaf = material.alphaTest > 0 ? 1 : 0;

  material.userData.schoolWind = material.onBeforeCompile = (shader, renderer) => {
    before?.call(material, shader, renderer);
    shader.uniforms.schoolWind = WIND;
    shader.vertexShader = `uniform float schoolWind;\n${shader.vertexShader}`.replace(
      '#include <project_vertex>',
      `{
        vec4 swayAt = modelMatrix * vec4(transformed, 1.0);
        float swayUp = max(0.0, swayAt.y - 1.4);
        vec3 sway = vec3(
          sin(schoolWind * 1.3 + swayAt.y * 0.9 + swayAt.z * 0.7),
          0.0,
          cos(schoolWind * 1.05 + swayAt.x * 0.8)) * 0.022 * swayUp;
        sway += float(${leaf}) * 0.014 * min(swayUp, 1.0) * vec3(
          sin(schoolWind * 4.3 + swayAt.x * 5.1 + swayAt.y * 4.0),
          sin(schoolWind * 3.7 + swayAt.z * 4.6),
          cos(schoolWind * 4.9 + swayAt.z * 5.3 + swayAt.y * 3.1));
        transformed += (inverse(modelMatrix) * vec4(sway, 0.0)).xyz;
      }
      #include <project_vertex>`
    );
  };
  material.customProgramCacheKey = () => `${key?.() ?? ''}|wind${leaf}`;
  material.needsUpdate = true;
}

AFRAME.registerComponent('schoollife', {
  schema: {
    /** Models in the place whose leaves move in the wind, by the name of the file. */
    sways: { type: 'string', default: 'mangotree' },
  },

  init() {
    const add = (name, object) => { this.el.setObject3D(name, object); return object; };

    // The people come when their models have (see `arrive`). Until then, in
    // the first moment of the lesson, the yard is as it is before school.
    this.children = [];
    this.players = [];
    this.swinger = null;
    fetchModels(this.el.sceneEl, ['boy', 'girl']).then((models) => { if (!this.left) this.arrive(models); });

    const [ax, az] = BALL.a, [bx, bz] = BALL.b;
    const span = Math.hypot(bx - ax, bz - az);
    this.pass = { x: (bx - ax) / span, z: (bz - az) / span, far: span - 0.7 };
    this.ball = add('ball', ballMesh());
    this.ball.visible = false;

    // The swing: a frame that stays, and a seat that goes, with a child on it.
    const { x, z, high, rope, wide } = SWING;
    const yard = new THREE.Group();
    yard.position.set(x, 0, z);
    yard.rotation.y = -Math.PI / 2;
    const pipe = (from, to, color = '#2f7d8f') => ({ ...rod(from, to, 0.035, color, 8), shade: [0.85, 1.05] });
    const frame = [pipe([-0.95, high, 0], [0.95, high, 0], '#f2c230')];
    for (const s of [-1, 1]) for (const w of [-1, 1]) frame.push(pipe([s * 0.9, high, 0], [s * 1.02, 0, w * 0.8]));
    yard.add(new THREE.Mesh(mergeParts(frame), flatMaterial()));

    this.seat = new THREE.Group();
    this.seat.position.y = high;
    const hung = [{ geometry: new THREE.BoxGeometry(wide * 2 + 0.1, 0.03, 0.19), matrix: place(0, -rope, 0), color: '#c8323f' }];
    for (const s of [-1, 1]) hung.push(rod([s * wide, 0, 0], [s * wide, -rope, 0], 0.011, '#d9c9a3', 5));
    this.seat.add(new THREE.Mesh(mergeParts(hung), flatMaterial()));
    yard.add(this.seat);
    add('swing', yard);

    // The sparrows: every body one drawing instruction, every wing another.
    this.birds = add('sparrows', new THREE.InstancedMesh(mergeParts(sparrowParts()), flatMaterial(), SPARROWS.length));
    this.wings = add('wings', new THREE.InstancedMesh(mergeParts(wingParts()), flatMaterial(), SPARROWS.length * 2));
    for (const flock of [this.birds, this.wings]) {
      // They are all over the yard: there is no one place to ask "is it in view?" of.
      flock.frustumCulled = false;
      flock.userData.receiveShadow = false;
    }
    this.wings.userData.castShadow = false;

    [this.notes, this.pairs, this.petals] = songMeshes();
    add('notes', this.notes);
    add('pairs', this.pairs);
    add('petals', this.petals);

    this.checked = 0;
    this.looks = 0;
  },

  /** Everybody, once the models are here. */
  arrive(models) {
    const add = (name, object) => { this.el.setObject3D(name, object); return object; };

    // The children who come in at the gate, and the three who were early.
    this.children = CHILDREN.map((child, i) => {
      const made = person(models, { kind: child.kind, height: child.height, wear: child.wear, tone: i }, Boolean(child.path));
      add(`child-${child.name}`, made.mesh);
      // Only a drawn child has a bag on their back, with straps to hold as they walk.
      const hold = Boolean(child.hold && made.drawn);
      return { ...child, hold, made, gait: gaitOf(made, { hold, bounce: 0.45 + (i % 3) * 0.15 }), facing: Math.atan2(CIRCLE.x - child.place[0], CIRCLE.z - child.place[1]) };
    });

    // The two with the ball, in their own clothes. They face each other across it.
    const [ax, az] = BALL.a, [bx, bz] = BALL.b;
    this.players = [
      { made: person(models, { kind: 'boy', height: 1.05, tone: 2, own: { top: '#d9603c', bottom: '#4a4038' }, wear: { shirt: '#d9603c', shorts: '#4a4038' } }, true), x: ax, z: az, facing: Math.atan2(bx - ax, bz - az), seed: 4.1 },
      { made: person(models, { kind: 'girl', height: 1.0, tone: 4, own: { top: '#f0c85a', bottom: '#2f7a5c' }, wear: { pinafore: null, frock: '#3f8f6a', trim: '#f3e2c0', hair: 'plaits', ribbon: '#e8b830' } }, true), x: bx, z: bz, facing: Math.atan2(ax - bx, az - bz), seed: 7.7 },
    ];
    this.players.forEach((player, i) => { add(`player-${i}`, player.made.mesh); put(player.made, player.x, player.z, player.facing); });
    this.ball.visible = true;

    // The one on the swing, in the pink she came in.
    this.swinger = person(models, { kind: 'girl', height: 1.0, tone: 1, own: {}, wear: { pinafore: null, frock: '#d6557f', trim: '#f6efe2', hair: 'bunches', ribbon: '#3f7fc0' } }, true);
    this.swinger.mesh.position.y = -SWING.rope + 0.015;
    this.seat.add(this.swinger.mesh);
    // Said again, so that whoever gives the yard its shadows sees her.
    add('swing', this.el.getObject3D('swing'));
  },

  remove() {
    this.left = true;
    for (const { made } of [...this.children, ...this.players, ...(this.swinger ? [{ made: this.swinger }] : [])]) made.free();
    for (const name of Object.keys(this.el.object3DMap)) {
      this.el.getObject3D(name)?.traverse((object) => object.geometry?.dispose());
      this.el.removeObject3D(name);
    }
  },

  tick(time) {
    const t = lessonSeconds();
    const child = whereTheChildIs(this.el);

    if (this.swinger) {
      for (let i = 0; i < this.children.length; i += 1) this.moveChild(this.children[i], t, child);
      this.playBall(t, child);
      this.swing(t, child);
    }
    this.fly(t);
    this.sing(t);

    // The wind, and (once a second, while the trees may still be arriving)
    // making sure the trees are in it.
    WIND.value = t;
    if (this.data.sways && this.looks < 20 && time - this.checked > 1000) {
      this.checked = time;
      this.looks += 1;
      for (const el of this.el.parentNode.querySelectorAll('[gltf-model]')) {
        if (!String(el.getAttribute('gltf-model')).includes(this.data.sways)) continue;
        el.object3D.traverse((object) => { if (object.isMesh) [].concat(object.material).forEach(sways); });
      }
    }
  },

  /** One child of the class: on the way in, or on the mat. */
  moveChild(one, t, child) {
    const { made, seed } = one;
    const p = made.pose;

    if (!one.path) {
      // The early ones are on the mat from the first moment: the school is
      // close enough to the gate to see in at its door.
      put(made, one.place[0], one.place[1], one.facing);
      sit(made, p, t, seed);
      this.inClass(one, t, child);
      strike(made);
      return;
    }

    const began = setsOff(one);
    made.mesh.visible = t >= began;
    if (t < began) return;

    const gone = walked(one, t);
    along(one.path, gone, spot);
    const sat = t - arrives(one);

    if (sat < 0) {
      put(made, spot[0], spot[1], spot[2]);
      walk(made, p, gone, one.gait, t, seed);
      // Stopping at the door to greet the teacher: feet together, palms together.
      const greets = greeting(one, t);
      if (greets > 0) {
        between(p, p, stand(made, made.spare[0], t, seed), greets);
        namaste(made, p, greets);
        glance(made, GREET[0], GREET[1], greets, 0.5);
      }
      // A look at the child as they go by, and a wave from one of them.
      const near = Math.hypot(child.x - spot[0], child.z - spot[1]);
      const sees = smooth((4.2 - near) / 1.6) * (1 - greets);
      if (sees > 0) {
        glance(made, child.x, child.z, sees, 0.15);
        if (!one.hold) wave(made, p, t + seed, sees * during(near, 1.2, 3.6, 0.6), -1);
      }
    } else {
      // Down onto the mat: turn to face the middle, and sit.
      const down = smooth(sat / 1.1);
      put(made, spot[0], spot[1], spot[2] + Math.atan2(Math.sin(one.facing - spot[2]), Math.cos(one.facing - spot[2])) * down);
      sit(made, p, t, seed);
      if (down < 1) between(p, stand(made, made.spare[0], t, seed), p, down);
      else this.inClass(one, t, child);
    }
    strike(made);
  },

  /** What a child sitting on the mat does as the lesson goes on. */
  inClass(one, t, child) {
    const { made, seed } = one;
    const p = made.pose;
    const b5 = beat(4), b6 = beat(5), b7 = beat(6);

    if (t >= b7) {
      // The song: everybody gets up, one after another, and dances on the
      // spot: a bounce in time, a clap (not quite together), and now and then
      // both arms up with the jump.
      const up = smooth((t - b7 - 0.5 - (seed % 1.2)) / 1.2);
      const cheer = up * smooth(0.5 + 1.4 * Math.sin(t * 0.8 + seed * 2.1));
      if (up > 0) {
        const part = ((t - b7) * 0.92 + seed * 0.31) % 1;
        between(p, p, hop(made, made.spare[0], part, t, seed), up);
      }
      clap(made, p, t + seed * 0.013, during(t, b7 + 0.4, b7 + 600) * (1 - cheer), 2.2);
      if (cheer > 0) for (let s = 1; s >= -1; s -= 2) reach(made, p, t + seed + s, cheer, s);
      p[5] += 0.07 * Math.sin(t * 2.2 * Math.PI * 0.5 + seed);
      glance(made, child.x, child.z, 0.6 * during(t, b7 + 3 + (seed % 3), b7 + 600), 0.4);
    } else if (t >= b6) {
      // The board: they look at it, and two of them know the answer.
      glance(made, 0, DOOR_Z - ROOM.deep + 0.2, during(t, b6 + 0.3, b7, 0.8), 0.9);
      if (one.seat === 152 || one.seat === -124) reach(made, p, t + seed, during(t, b6 + 4.5 + (one.seat > 0 ? 0 : 0.7), b6 + 8.5), one.seat > 0 ? 1 : -1);
    } else if (t >= b5) {
      // Somebody new at the door: a look, and from the nearest ones a wave.
      const seen = during(t, b5 + 5.5 + (seed % 2), b6, 0.7);
      glance(made, child.x, child.z, seen, 0.5);
      if (Math.abs(one.seat) < 100) wave(made, p, t + seed, during(t, b5 + 7 + (seed % 2), b5 + 11.5), one.seat > 0 ? -1 : 1);
    }
  },

  /** Two children and a ball: one kicks, it rolls, the other stops it and kicks it back. */
  playBall(t, child) {
    const { every, roll, r } = BALL;
    const u = ((t % every) + every) % every, half = every / 2;
    // How far from the first child's foot the ball is.
    const out = u < half ? slowing(u / roll) : 1 - slowing((u - half) / roll);
    const far = this.pass.far * out;

    this.ball.position.set(BALL.a[0] + this.pass.x * (0.35 + far), r, BALL.a[1] + this.pass.z * (0.35 + far));
    // It turns as far as it has rolled: a ball that slides is a puck.
    this.ball.quaternion.setFromAxisAngle(rollAxis.set(this.pass.z, 0, -this.pass.x), far / r);
    rolled.setFromAxisAngle(rollAxis.set(0, 0, 1), 0.6);
    this.ball.quaternion.multiply(rolled);

    for (let i = 0; i < this.players.length; i += 1) {
      const player = this.players[i];
      const { made, seed } = player;
      // Each one's own clock: 0 is the moment their foot meets the ball.
      const mine = (u - i * half + every) % every;
      const swing = mine > every - 0.5 ? (mine - every + 0.5) / 1.2 : mine < 0.7 ? (mine + 0.5) / 1.2 : -1;
      const joy = mine > half + roll + 0.3 && mine < half + roll + 1.2 ? (mine - half - roll - 0.3) / 0.9 : -1;

      if (swing >= 0) kick(made, made.pose, swing, t, seed);
      else if (joy >= 0) hop(made, made.pose, joy, t, seed);
      else stand(made, made.pose, t, seed);
      // Eyes on the ball, except for a look at who has come to watch.
      const watched = smooth((5.5 - Math.hypot(child.x - player.x, child.z - player.z)) / 2) * during(mine, 1.6, 3.4, 0.5);
      glance(made, this.ball.position.x, this.ball.position.z, 1 - watched, -0.7);
      if (watched > 0) glance(made, child.x, child.z, watched, 0.2);
      strike(made);
    }
  },

  /** The swing goes as a real one that long would, and the child on it pumps her legs. */
  swing(t) {
    const turn = (t / SWING.every) * TAU;
    this.seat.rotation.x = -SWING.swing * Math.sin(turn);
    ride(this.swinger, this.swinger.pose, Math.cos(turn), SWING.wide, t, 3.3);
    strike(this.swinger);
  },

  /** Notes going up and petals coming down, for as long as the song lasts. */
  sing(t) {
    const into = t - beat(6) - 0.9;
    const on = into > 0;
    this.notes.visible = this.pairs.visible = this.petals.visible = on;
    if (!on) return;

    for (let n = 0; n < NOTES * 2; n += 1) {
      // Each note is 4.6 seconds from a child's head to the flags, and they follow one another.
      const turn = into / 4.6 - n / (NOTES * 2);
      const k = turn - Math.floor(turn), life = turn < 0 ? 0 : Math.sin(k * Math.PI) ** 0.5;
      const round = Math.floor(Math.max(0, turn)) * 7 + n;
      bird.position.set(
        CIRCLE.x + (chance(round + 3) - 0.5) * 4.2 + 0.14 * Math.sin(t * 1.7 + n),
        1.05 + 1.45 * k,
        CIRCLE.z - 0.5 + (chance(round + 11) - 0.5) * 1.6
      );
      bird.rotation.set(0, 0, 0.3 * Math.sin(t * 1.5 + n * 1.3));
      bird.scale.setScalar(Math.max(0.0001, life));
      bird.updateMatrix();
      (n % 2 ? this.pairs : this.notes).setMatrixAt(n >> 1, bird.matrix);
    }
    for (let n = 0; n < PETALS; n += 1) {
      const turn = into / (4.4 + chance(n) * 1.8) - chance(n + 5);
      const k = turn - Math.floor(turn);
      const round = Math.floor(turn) * 13 + n;
      bird.position.set(
        CIRCLE.x + (chance(round + 1) - 0.5) * 5.2 + 0.22 * Math.sin(t * 0.9 + n),
        2.75 - 2.62 * k,
        CIRCLE.z - 0.2 + (chance(round + 9) - 0.5) * 3.4 + 0.15 * Math.cos(t * 0.7 + n)
      );
      bird.rotation.set(t * 1.9 + n, t * 1.3 + n * 2.1, 0.6 * Math.sin(t + n));
      bird.scale.set(1, 0.72, 1);
      // A petal that has not yet begun to fall is not there.
      if (turn < 0) bird.scale.setScalar(0.0001);
      bird.updateMatrix();
      this.petals.setMatrixAt(n, bird.matrix);
    }
    this.notes.instanceMatrix.needsUpdate = this.pairs.instanceMatrix.needsUpdate = this.petals.instanceMatrix.needsUpdate = true;
  },

  /** Sparrows: a while on a perch, hopping and turning and pecking, then off to the next. */
  fly(t) {
    for (let i = 0; i < SPARROWS.length; i += 1) {
      const { perches, rests } = SPARROWS[i];
      const each = rests + 1, clock = (t + i * 2.7) % (each * perches.length);
      const n = Math.floor(clock / each), into = clock - n * each;
      const x = perches[n][0], y = perches[n][1], z = perches[n][2];
      let flap = 0;

      if (into < rests) {
        // A hop about once a second, and a new way to face with each.
        const hops = Math.floor((into + i * 0.37) / 1.15), part = (into + i * 0.37) / 1.15 - hops;
        const whim = Math.sin((hops + n * 7 + i * 13) * 12.9898) * 43758.5453;
        const turn = (whim - Math.floor(whim)) * TAU;
        // On the ground a sparrow pecks; on a wall it only looks about.
        const peck = y < 0.5 && part > 0.45 && part < 0.8 ? Math.sin(((part - 0.45) / 0.35) * Math.PI) : 0;
        bird.position.set(x + Math.cos(turn) * 0.05, y + (part < 0.18 ? Math.sin((part / 0.18) * Math.PI) * 0.035 : 0), z + (y < 0.5 ? Math.sin(turn) * 0.05 : 0));
        bird.rotation.set(peck * 0.9, turn, 0);
      } else {
        // A second in the air, up and over to the next perch.
        const next = perches[(n + 1) % perches.length], nx = next[0], ny = next[1], nz = next[2];
        const k = smooth(into - rests);
        bird.position.set(x + (nx - x) * k, y + (ny - y) * k + Math.sin(k * Math.PI) * 0.45, z + (nz - z) * k);
        bird.rotation.set(-0.25 * Math.cos(k * Math.PI), Math.atan2(nx - x, nz - z), 0);
        flap = 1;
      }
      bird.scale.setScalar(1.25);
      bird.updateMatrix();
      this.birds.setMatrixAt(i, bird.matrix);

      for (let s = -1; s <= 1; s += 2) {
        wing.position.set(s * 0.03, 0.068, 0);
        wing.rotation.set(0, s > 0 ? 0 : Math.PI, s * 0.95 * Math.sin(t * 58 + i));
        // Folded, a wing is part of the body already: this one is put away.
        wing.scale.setScalar(flap ? 1 : 0.0001);
        wing.updateMatrix();
        this.wings.setMatrixAt(i * 2 + (s > 0 ? 0 : 1), wingAt.multiplyMatrices(bird.matrix, wing.matrix));
      }
    }
    this.birds.instanceMatrix.needsUpdate = true;
    this.wings.instanceMatrix.needsUpdate = true;
  },
});

/* -------------------------------------------------------------- teacher -- */

/**
 * The anganwadi teacher, in her pink saree: at the door to wave to whoever
 * is coming and to say namaste to the child, then in ahead of them to the
 * board, and at the end clapping with the class.
 *
 * Put her where she stands to greet (`GREET` in the plan); she walks from
 * there by herself.
 */
AFRAME.registerComponent('schoolteacher', {
  schema: {
    /** Her skin if she has to be drawn (the model has its own). */
    skin: { type: 'color', default: '#a87048' },
  },

  init() {
    this.made = null;
    this.walkers = CHILDREN.filter((child) => child.path);
    fetchModels(this.el.sceneEl, ['woman']).then((models) => {
      if (this.left) return;
      // From the model she has her own saree and skin; `skin` is for when she has to be drawn.
      const made = person(models, { kind: 'woman', height: TEACHER.height, own: {}, skin: this.data.skin }, true);
      this.el.setObject3D('mesh', made.mesh);
      // A saree lets a short step through and no more.
      this.gait = gaitOf(made, { stride: made.size.hipY * 1.0, bounce: 0.05, sway: 0.7 });
      this.made = made;
    });
  },

  remove() {
    this.left = true;
    this.made?.free();
    this.el.removeObject3D('mesh');
  },

  highlightAnchor() {
    return { radius: 0.55, thickness: 0.05 };
  },

  tick() {
    if (!this.made) return;
    const t = lessonSeconds();
    const made = this.made, p = made.pose;
    const here = this.el.object3D.position;
    const child = whereTheChildIs(this.el).add(here);
    const b1 = beat(0), b4 = beat(3), b5 = beat(4), b6 = beat(5), b7 = beat(6);

    const leaves = b5 + TEACHER.turns;
    const gone = Math.max(0, Math.min(TEACHER.path.length, (t - leaves) * TEACHER.pace));
    const there = t - leaves - TEACHER.path.length / TEACHER.pace;
    along(TEACHER.path, gone, spot);
    const x = spot[0], z = spot[1];

    if (gone <= 0) {
      // At the door, turned towards the child wherever they are in the yard.
      const towards = Math.max(-0.85, Math.min(0.85, Math.atan2(child.x - x, child.z - z)));
      // ...until it is time to go in, when she turns to the door.
      const turning = smooth((t - b5) / TEACHER.turns);
      put(made, x - here.x, z - here.z, towards + (spot[2] - towards) * turning, z);
      stand(made, p, t, 2.2);

      // A wave down the yard as the lesson begins, and one to each child who comes to the door.
      let waves = Math.max(during(t, b1 + 2.5, b1 + 7.5), during(t, b4 + 1.5, b4 + 6.5));
      for (let i = 0; i < this.walkers.length; i += 1) {
        const walker = this.walkers[i];
        if (t < setsOff(walker) || walker.greets) continue;
        along(walker.path, walked(walker, t), spot);
        if (spot[1] > DOOR_Z) waves = Math.max(waves, smooth((4.4 - Math.hypot(spot[0] - x, spot[1] - z)) / 1.2));
      }
      // Namaste, as the child reaches her: held until she shows them in.
      const greets = during(t, b4 + 6, b5 + 0.2, 0.7);
      wave(made, p, t, waves * (1 - greets));
      namaste(made, p, greets);
      usher(made, p, during(t, b5 + 0.2, leaves + 0.4, 0.5), -1);
      glance(made, child.x - here.x, child.z - here.z, 1, child.y - TEACHER.height * 0.86);
    } else if (there < 0) {
      // In at the door and round the mat to the board, a little ahead of the child.
      put(made, x - here.x, z - here.z, spot[2], z);
      walk(made, p, gone, this.gait, t, 2.2);
      const settle = Math.min(during(t, leaves, leaves + 900, 0.5), smooth(-there / 0.5));
      if (settle < 1) between(p, stand(made, made.spare[0], t, 2.2), p, settle);
      // A look back, half way: are they coming?
      glance(made, child.x - here.x, child.z - here.z, 0.8 * during(gone, 3.4, 6.2, 0.8), 0);
    } else {
      // At the board, turned to the class.
      const facing = Math.atan2(CIRCLE.x - x, CIRCLE.z - z);
      const round = smooth(there / 0.9);
      put(made, x - here.x, z - here.z, spot[2] + Math.atan2(Math.sin(facing - spot[2]), Math.cos(facing - spot[2])) * round, z);
      stand(made, p, t, 2.2);
      // "Look": an arm out to the board, and then a clap for the song.
      usher(made, p, during(t, b6 + 1, b7 - 0.5, 0.7), -1);
      clap(made, p, t, during(t, b7 + 0.4, b7 + 600), 2.2);
      const toChild = 0.5 + 0.5 * Math.sin(t * 0.45);
      glance(made, (child.x - here.x) * toChild + (CIRCLE.x - here.x) * (1 - toChild), (child.z - here.z) * toChild + (CIRCLE.z - here.z) * (1 - toChild), 1, -0.3);
    }
    strike(made);
  },
});
