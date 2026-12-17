/**
 * The life of the home in the good habits lesson: a girl, and what she does
 * on each step. She waves hello, brushes her teeth at the basin, washes her
 * hands under the tap, has her bath and dries herself, combs her hair, eats
 * a fruit and a carrot at the table, drinks her milk, and says namaste to
 * her mother.
 *
 * The two rooms (habithome.js) are places. This is the morning in them. The
 * child watching is not shown a toothbrush: they are shown somebody their
 * own age brushing her teeth, three steps away, in a room they are sitting in.
 *
 * ## Nothing here remembers anything
 *
 * Every frame the girl is asked one question: "it is second 3 of the step
 * called `wash`, where are your hands?" The answer is a sum, never "where
 * they were last frame, a bit further on". So thirty headsets that agree on
 * the second agree on the room, the teacher's Pause holds her as she is, and
 * the water in the air with her (lesson-seconds.js is the only clock here).
 *
 * She does not walk from the basin to the table between steps. A step that
 * began with her on her way would, paused at its start or stepped back to,
 * show the wrong picture. Each step is one page of a picture book: she is
 * where the page wants her from its first moment. (On the bath step the page
 * itself has two halves, because its sentence does: "we take a bath every
 * day", and she is under the shower; "and dry ourselves with a towel", and
 * she comes out and does.)
 *
 * ## Which step is which
 *
 * `acts` is what she does on each step of the lesson, in step order. It is
 * written into the place's file by the tool that writes the lesson
 * (tools/build/goodhabits.js), so the two cannot disagree. Four of the acts
 * are done in the washroom, which stands a long way from the other room: she
 * and all she holds are moved there with the child who is watching, in the
 * moment the view is dark (see `ROOM` and `tick`).
 *
 * ## The girl in the mirror
 *
 * The mirror over the basin is a hole in the wall (see habithome.js). Behind
 * it stands a second girl, made from the same model: every frame she is put
 * in the same pose and then turned inside out about the wall, and what she
 * holds with her. Through the frame that is a reflection.
 *
 * ## What it costs
 *
 * The girl and her twin are one mesh of about 5,900 triangles each, her
 * mother one of 7,900 (and only on the last step). What they hold, the
 * water, the lather and the bubbles are a dozen small meshes of a few
 * hundred triangles between them, and at most seven are shown at once.
 * Nothing is made while it runs.
 *
 * Who the people are, and what happens if a model cannot be fetched, is as
 * in schoollife.js: they are drawn instead, and do everything the same.
 */

import { roomPlan, washPlan } from './habit-plan.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, lookAt, stand, walk, wave } from './people-moves.js';
import { AT, graspAt, plant, still, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

/** Where on her the things she does happen, each as a part of her height from the joint of her head. */
const MOUTH = { up: 0.056, out: 0.082 };
const CROWN = 0.092;

/** What is done in the washroom. Everything else is done in the other room. */
const IN_THE_WASHROOM = new Set(['brush', 'wash', 'dry', 'comb']);

/**
 * A namaste, as the four numbers of an arm (swing, out, twist, elbow: see
 * people-rig.js). Found by trying every arm there is for the one that brings
 * the palms together in front of the chin with the forearm pointing up: the
 * two have arms of different proportions, and neither can simply be told
 * where the hand goes, because then the forearm lies flat.
 */
const PALMS = { child: [0.7, 0, 0.8, 1.9], mother: [0.4, 0, 0.7, 2] };

/** Where in its room each act is done. Between two acts in two places the page is turned (see `tick`). */
const PLACE = { hello: 'rug', brush: 'basin', wash: 'basin', comb: 'basin', dry: 'bath', fruit: 'table', milk: 'table', greet: 'door' };
/** How long the dark of a turned page lasts before the new one is there, in milliseconds: as long as the view takes to go dark. */
const PAGE = 230;

/**
 * The bath step, in seconds from its start, set by its sentence: "We take a
 * bath every day", then "and dry ourselves with a towel". The shower stops
 * and she reaches for the towel; she comes round the low wall with it; and
 * from then on she is on the mat, drying herself.
 */
const BATH = { reach: 1.75, out: 2.05, there: 3.5 };
/** The table step: when the banana is bitten ("we eat fruit") and when the carrot is ("and vegetables"). */
const BITE = { banana: 1.1, carrot: 2.6, round: 4.8 };
/** The milk step: how long one drink is, and how long until the next. */
const DRINK = { long: 3.1, round: 5.4 };

const UP = new THREE.Vector3(0, 1, 0);
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
const ahead = new THREE.Vector3(), side = new THREE.Vector3(), over = new THREE.Vector3();
const basis = new THREE.Matrix4();
const drop = new THREE.Object3D();

const box = (w, h, dz, x, y, z, color, turned = {}) => ({ geometry: new THREE.BoxGeometry(w, h, dz), matrix: place(x, y, z, turned), color });
const ball = (r, x, y, z, color, sx = 1, sy = 1, sz = 1) => ({ geometry: new THREE.SphereGeometry(r, 12, 9), matrix: place(x, y, z, { sx, sy, sz }), color });

/** A small thing she holds, or that lies about the room: plain colours, one mesh. */
function thing(parts, casts = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

/* -------------------------------------------------------- what she holds -- */

/** A toothbrush, held at 0 0 0 and pointing up: a chunky handle and white bristles on one face of its head. */
const toothbrush = (color) => [
  box(0.017, 0.118, 0.014, 0, 0.026, 0, color),
  box(0.013, 0.03, 0.011, 0, 0.098, 0, color),
  box(0.02, 0.038, 0.012, 0, 0.13, 0, color),
  box(0.018, 0.034, 0.016, 0, 0.13, 0.013, '#ffffff'),
];

/** A comb, held by the middle of its back: the back runs along x and the teeth point down. */
function comb(color) {
  const parts = [box(0.16, 0.016, 0.009, 0, 0, 0, color)];
  for (let i = 0; i < 12; i += 1) parts.push(box(0.007, 0.044, 0.006, -0.0715 + i * 0.013, -0.029, 0, color));
  return parts;
}

/** A bar of soap, and the lather it makes: a clump of white froth. */
const soap = () => [ball(0.04, 0, 0, 0, '#f48fb5', 1, 0.42, 0.66)];
const lather = () => [
  ball(0.03, 0, 0.012, 0, '#ffffff'), ball(0.025, 0.036, 0.004, 0.016, '#ffffff'), ball(0.026, -0.034, 0.006, -0.014, '#ffffff'),
  ball(0.022, 0.01, 0.03, -0.028, '#ffffff'), ball(0.021, -0.016, 0.028, 0.03, '#ffffff'), ball(0.019, 0.046, 0.02, -0.02, '#f3fbff'),
  ball(0.018, -0.048, 0.018, 0.016, '#f3fbff'), ball(0.02, 0.002, -0.006, 0.044, '#ffffff'), ball(0.017, 0.03, -0.01, -0.04, '#ffffff'),
  ball(0.016, -0.03, -0.008, 0.04, '#f3fbff'),
];
/** The suds of a bath, from her neck down: froth lying on her shoulders and her chest. `0 0 0` is the bottom of her neck, and she faces +z. */
const suds = () => {
  const parts = [];
  for (let i = 0; i < 26; i += 1) {
    const round = i * 2.399, far = 0.35 + 0.65 * ((i * 0.618) % 1), k = (i * 0.381) % 1;
    parts.push(ball(0.026 + 0.014 * k, Math.cos(round) * 0.15 * far, -0.02 - 0.075 * far * k - 0.02 * Math.abs(Math.cos(round)), 0.015 + Math.sin(round) * 0.085 * far, i % 4 ? '#ffffff' : '#f0faff'));
  }
  return parts;
};
/** Toothpaste froth at the mouth. */
const froth = () => [ball(0.012, 0, 0, 0, '#ffffff'), ball(0.009, 0.014, -0.006, -0.004, '#ffffff'), ball(0.008, -0.013, -0.008, -0.003, '#ffffff')];

/**
 * A towel held to her face: cloth that goes round her cheeks and hangs down
 * in folds to her middle, with two white stripes near its foot. Made for a
 * mouth at 0 0 0 that looks along +z; `h` is how tall she is.
 */
function drape(h, color) {
  const round = 0.09 * h, tall = 0.2 * h, reach = 1.2;
  const strip = (v0, v1, colour) => {
    const geometry = new THREE.PlaneGeometry(1, 1, 22, Math.max(1, Math.round((v1 - v0) * 12)));
    const at = geometry.getAttribute('position');
    for (let i = 0; i < at.count; i += 1) {
      // `u` runs round her face from cheek to cheek, `v` from the top of the cloth to its foot.
      const u = at.getX(i) * 2, v = v0 + (0.5 - at.getY(i)) * (v1 - v0);
      // It hangs in deeper folds the further down it goes, spreads a little, and its foot is not a ruled line.
      const wide = round * (1 + 0.3 * v), fold = 0.04 * h * v ** 0.8 * Math.sin(u * 7.5 + 0.6);
      const down = v * tall * (1 + 0.07 * Math.sin(u * 5 + 1));
      at.setXYZ(i, Math.sin(u * reach) * wide, 0.026 * h - down, Math.cos(u * reach) * wide - round * 0.55 + fold + 0.02 * h * v);
    }
    geometry.computeVertexNormals();
    return { geometry, color: colour };
  };
  return [strip(0, 0.06, '#ffffff'), strip(0.06, 0.64, color), strip(0.64, 0.74, '#ffffff'), strip(0.74, 0.81, color), strip(0.81, 0.89, '#ffffff'), strip(0.89, 1, color)];
}

/** The same towel folded over the low wall of the shower, `thick` across: the top of the wall is at 0 0 0 and runs along x. */
const hung = (color, thick) => {
  const near = thick / 2 + 0.026;
  return [
    box(0.32, 0.44, 0.016, 0, -0.21, near, color),
    box(0.32, 0.3, 0.016, 0, -0.14, -near, color),
    box(0.32, 0.018, near * 2 + 0.016, 0, 0.009, 0, color),
    box(0.324, 0.034, 0.019, 0, -0.36, near, '#ffffff'),
    box(0.324, 0.018, 0.019, 0, -0.315, near, '#ffffff'),
  ];
};

/**
 * A banana, half peeled, held in the fist at 0 0 0 and pointing up: the
 * part still in its skin, the bare fruit above it, and three strips of skin
 * folded back down round the hand. Its tip is a piece of its own
 * (`bananaTip`), because the first bite takes it.
 */
function banana() {
  const SKIN = '#ffd21f', FRUIT = '#fff3c8';
  const parts = [
    { geometry: new THREE.CylinderGeometry(0.019, 0.015, 0.09, 10), matrix: place(0, -0.012, 0), color: SKIN },
    { geometry: new THREE.CylinderGeometry(0.0148, 0.017, 0.042, 10), matrix: place(0, 0.054, 0), color: FRUIT },
    // Where it has been bitten: two round dents' worth of paler fruit.
    ball(0.0105, 0.005, 0.073, 0, '#fffaf0', 1, 0.6, 1), ball(0.009, -0.006, 0.071, 0.004, '#fffaf0', 1, 0.5, 1),
    ball(0.012, 0, -0.06, 0, '#6a4a2c', 1, 0.7, 1),
  ];
  for (let i = 0; i < 3; i += 1) {
    const round = (i * TAU) / 3 + 0.5, out = [Math.cos(round), Math.sin(round)];
    const from = new THREE.Vector3(out[0] * 0.017, 0.034, out[1] * 0.017);
    const to = new THREE.Vector3(out[0] * 0.07, -0.014, out[1] * 0.07);
    const along = to.clone().sub(from);
    const matrix = new THREE.Matrix4().compose(
      from.clone().add(to).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(UP, along.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, -round)),
      new THREE.Vector3(1, 1, 1)
    );
    parts.push({ geometry: new THREE.BoxGeometry(0.006, along.length(), 0.026), matrix, color: SKIN });
  }
  return parts;
}
const bananaTip = () => [
  { geometry: new THREE.CylinderGeometry(0.0132, 0.0148, 0.04, 10), matrix: place(0, 0.095, 0), color: '#fff3c8' },
  ball(0.0132, 0, 0.115, 0, '#fff3c8'),
];

/** A carrot, held near its leafy end at 0 0 0 and pointing up; its tip is what the first bite takes. */
function carrot() {
  const ORANGE = '#ff7a1a';
  const parts = [
    { geometry: new THREE.CylinderGeometry(0.0125, 0.02, 0.1, 12), matrix: place(0, 0.02, 0), color: ORANGE },
    ball(0.02, 0, -0.03, 0, ORANGE, 1, 0.5, 1),
    ball(0.0115, 0, 0.071, 0, '#ffb066', 1, 0.35, 1),
  ];
  for (const y of [-0.012, 0.012, 0.036]) parts.push({ geometry: new THREE.CylinderGeometry(0.0168 - (y + 0.012) * 0.07, 0.0172 - (y + 0.012) * 0.07, 0.003, 12), matrix: place(0, y, 0), color: '#e0620a' });
  for (let i = 0; i < 7; i += 1) {
    const round = i * 2.4;
    parts.push(rod([0, -0.036, 0], [Math.cos(round) * 0.03, -0.1 - (i % 3) * 0.012, Math.sin(round) * 0.03], 0.0045, i % 2 ? '#3f9a4b' : '#5fb553', 5));
  }
  return parts;
}
const carrotTip = () => [{ geometry: new THREE.ConeGeometry(0.0125, 0.05, 12), matrix: place(0, 0.095, 0), color: '#ff7a1a' }];

/** A glass, held at its middle, and the milk in it: the milk is a column of its own so that it can go down as she drinks. */
const GLASS = 0.13;
let clear = null;
function glassOfMilk() {
  clear ??= new THREE.MeshStandardMaterial({ color: '#dff1fa', transparent: true, opacity: 0.34, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const group = new THREE.Group();
  const milk = new THREE.Mesh(mergeParts([{ geometry: new THREE.CylinderGeometry(0.0375, 0.0315, 1, 20), matrix: place(0, 0.5, 0), color: '#fffdf6' }]), flatMaterial());
  milk.position.y = -GLASS / 2 + 0.006;
  const shell = new THREE.Mesh(new THREE.LatheGeometry([[0.0005, -GLASS / 2], [0.033, -GLASS / 2], [0.04, GLASS / 2], [0.0385, GLASS / 2]].map(([r, y]) => new THREE.Vector2(r, y)), 20), clear);
  milk.userData.receiveShadow = shell.userData.receiveShadow = shell.userData.castShadow = false;
  shell.renderOrder = 3;
  group.add(milk, shell);
  group.userData.milk = milk;
  group.visible = false;
  return group;
}
/** How full it is: 1 is nearly to the brim. */
const fill = (group, level) => { group.userData.milk.scale.y = Math.max(0.001, GLASS * 0.86 * level); };
/** What milk leaves on a lip. */
const moustache = () => [-2, -1, 0, 1, 2].map((i) => ball(0.0075, i * 0.0062, 0.0012 * (1 - Math.abs(i)), 0.0085 - 0.0021 * i * i, '#ffffff', 1.15, 0.5 - 0.06 * Math.abs(i), 0.7));

/* ---------------------------------------------------------------- water -- */

/** Falling water: blue, with pale streaks in it that can be slid down the stream. */
function streaks() {
  const canvas = document.createElement('canvas');
  canvas.width = 64; canvas.height = 256;
  const c2 = canvas.getContext('2d');
  c2.fillStyle = 'rgba(104,186,238,0.9)'; c2.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 22; i += 1) {
    const n = Math.sin(i * 12.9898) * 43758.5453, m = Math.sin(i * 78.233) * 43758.5453;
    const x = (n - Math.floor(n)) * 64, y = (m - Math.floor(m)) * 256, long = 50 + (i % 5) * 22;
    // Each streak fades in and out along its length, and the picture joins on to itself top to bottom.
    for (const at of [y, y - 256]) {
      const fade = c2.createLinearGradient(0, at, 0, at + long);
      const tone = i % 3 ? '255,255,255' : '52,140,214';
      fade.addColorStop(0, `rgba(${tone},0)`); fade.addColorStop(0.5, `rgba(${tone},0.9)`); fade.addColorStop(1, `rgba(${tone},0)`);
      c2.fillStyle = fade;
      c2.fillRect(x, at, 5, long);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

const still3 = (mesh) => {
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
};

AFRAME.registerComponent('habitlife', {
  schema: {
    /** What she does on each step of the lesson, in step order (see the methods of that name below). */
    acts: { type: 'string', default: 'hello brush wash dry comb fruit milk greet' },
    towel: { type: 'color', default: '#f28a2e' },
    brush: { type: 'color', default: '#17a34a' },
    comb: { type: 'color', default: '#ffc21a' },
  },

  init() {
    this.washroom = washPlan();
    this.home = roomPlan();
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.undo = new THREE.Matrix4();
    /** The act on show, and how far into it she was: see `tick`. */
    this.shown = null;
    this.reached = 0;
    this.since = 0;
    /** The page being turned, and when that began; and whether the child is being taken to the other room. */
    this.turning = null;
    this.taken = false;

    const { room, counter, bowl, tap, things, towel, shower } = this.washroom;
    const { table, people } = this.home;
    // Everybody and everything that moves hangs from here, and this stands in whichever room the act is in.
    const root = new THREE.Group();
    // Behind the mirror: everything in here is turned inside out about the wall the mirror hangs on.
    const mirror = new THREE.Group();
    mirror.position.x = 2 * room.left;
    mirror.scale.x = -1;
    mirror.visible = false;
    root.add(mirror);
    this.root = root;
    this.mirror = mirror;
    this.wayOut();

    /* What she holds: one of each for her, and one more of those the mirror can see. */
    const h = people.child;
    this.held = {
      brush: thing(toothbrush(this.data.brush)),
      froth: thing(froth(), false),
      comb: thing(comb(this.data.comb)),
      towel: thing(drape(h, this.data.towel)),
      soap: thing(soap()),
      lather: thing(lather(), false),
      suds: thing(suds(), false),
      banana: thing(banana()),
      bananaTip: thing(bananaTip()),
      carrot: thing(carrot()),
      carrotTip: thing(carrotTip()),
      glass: glassOfMilk(),
      moustache: thing(moustache(), false),
    };
    root.add(...Object.values(this.held));
    this.twins = {};
    for (const name of ['brush', 'froth', 'comb', 'towel']) {
      this.twins[name] = still3(new THREE.Mesh(this.held[name].geometry, this.held[name].material));
      mirror.add(this.twins[name]);
    }

    /* The same things, where they are kept when she is not using them. */
    const put = (made, x, y, z, turned = {}) => {
      made.position.set(x, y, z);
      made.rotation.set(turned.rx ?? 0, turned.ry ?? 0, turned.rz ?? 0);
      root.add(made);
      return made;
    };
    this.kept = {
      brush: put(thing(toothbrush(this.data.brush)), things.cup[0] + 0.012, counter.top + 0.04, things.cup[1] + 0.008, { rz: -0.22, rx: 0.12 }),
      soap: put(thing(soap()), things.dish[0], counter.top + 0.03, things.dish[1], { ry: Math.PI / 2 }),
      comb: put(thing(comb(this.data.comb)), things.comb[0], counter.top + 0.006, things.comb[1], { rx: Math.PI / 2, ry: 0, rz: Math.PI / 2 - 0.3 }),
      towel: put(thing(hung(this.data.towel, shower.wall.thick)), towel.x, room.floor + towel.y, towel.z),
      glass: put(glassOfMilk(), table.glass[0], table.top + GLASS / 2, table.glass[1]),
    };
    fill(this.kept.glass, 1);

    /* Water: the stream from the tap, what lies in the bowl, the rain of the shower, the drops thrown up where it lands, and soap bubbles. */
    const [mx, my, mz] = tap.mouth;
    this.flow = streaks();
    const fall = my - bowl.floor - 0.012;
    const stream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.017, fall, 12, 1, true),
      new THREE.MeshBasicMaterial({ map: this.flow, transparent: true, opacity: 0.94, depthWrite: false, side: THREE.DoubleSide })
    );
    this.flow.repeat.set(1, fall / 0.3);
    stream.position.set(mx, my - fall / 2, mz);
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(0.108, 22),
      new THREE.MeshBasicMaterial({ color: '#7cc6ee', transparent: true, opacity: 0.7, depthWrite: false })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(bowl.x, bowl.floor + 0.03, bowl.z);
    const many = (geometry, material, count) => {
      const mesh = new THREE.InstancedMesh(geometry, material, count);
      mesh.frustumCulled = false;
      return mesh;
    };
    const rain = many(new THREE.CylinderGeometry(0.003, 0.0042, 0.15, 5), new THREE.MeshBasicMaterial({ color: '#a5dcf7', transparent: true, opacity: 0.85, depthWrite: false }), 84);
    const drops = many(new THREE.SphereGeometry(0.009, 6, 5), new THREE.MeshBasicMaterial({ color: '#8fd0f5', transparent: true, opacity: 0.95, depthWrite: false }), 24);
    const bubbles = many(
      new THREE.SphereGeometry(0.026, 12, 9),
      new THREE.MeshStandardMaterial({ color: '#9fd4ff', emissive: '#3a78b0', emissiveIntensity: 0.25, transparent: true, opacity: 0.72, roughness: 0.04, metalness: 0.3, depthWrite: false }),
      14
    );
    this.water = { stream, pool, rain, drops, bubbles };
    for (const mesh of Object.values(this.water)) { still3(mesh).renderOrder = 3; root.add(mesh); }

    this.el.setObject3D('life', root);

    fetchModels(this.el.sceneEl, ['girl', 'woman']).then((models) => {
      if (this.left) return;
      // In her own clothes, as at home; `wear` and `skin` are for when she has to be drawn.
      const girl = { kind: 'girl', height: people.child, own: {}, wear: { top: '#f2c84b', bottom: '#2f9a7a' }, skin: '#b9825a' };
      this.child = person(models, girl, true);
      this.twin = person(models, girl, false);
      this.mother = person(models, { kind: 'woman', height: people.mother, own: {}, wear: { top: '#e2567c', bottom: '#6a3fa0' }, skin: '#a87048' }, true);
      this.gait = gaitOf(this.child, { bounce: 0.35 });
      root.add(this.child.mesh, this.mother.mesh);
      mirror.add(this.twin.mesh);
      // Said again, so the shadows are set on those who have just arrived.
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    for (const made of [this.child, this.twin, this.mother]) made?.free();
    this.root.traverse((object) => {
      if (!object.isMesh || object.isSkinnedMesh) return;
      object.geometry.dispose();
      if (object.material !== flatMaterial()) object.material.dispose();
    });
    this.flow.dispose();
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ helpers -- */

  /** How high the floor is at a place: the rug and the bath mat are each a finger thick. */
  floorAt(x, z) {
    if (this.washing) {
      const { room, mat } = this.washroom;
      return room.floor + (Math.abs(x - mat.x) < mat.wide / 2 && Math.abs(z - mat.z) < mat.deep / 2 ? mat.thick : 0);
    }
    const { room, rug } = this.home;
    return room.floor + (Math.abs(x - rug.x) < rug.across && Math.abs(z - rug.z) < rug.deep ? rug.thick : 0);
  },

  /** Stand somebody on one of the plan's spots. */
  stood(made, spot) {
    made.mesh.position.set(spot.x, this.floorAt(spot.x, spot.z), spot.z);
    made.mesh.rotation.y = spot.facing;
  },

  /**
   * The way from under the shower, round the end of the low wall, to the bath
   * mat: where it is at every part of its length, worked out once so that
   * she can walk it at one pace.
   */
  wayOut() {
    const { bathe, round, dry } = this.washroom.spots;
    const bend = (k, axis) => (1 - k) ** 2 * bathe[axis] + 2 * k * (1 - k) * round[axis] + k * k * dry[axis];
    this.way = [{ x: bathe.x, z: bathe.z, gone: 0 }];
    for (let i = 1; i <= 40; i += 1) {
      const last = this.way[i - 1], x = bend(i / 40, 'x'), z = bend(i / 40, 'z');
      this.way.push({ x, z, gone: last.gone + Math.hypot(x - last.x, z - last.z) });
    }
  },

  /** Lean a standing body forward from the hips, and put its feet back under it. */
  lean(made, p, much) {
    const { h, hipWide, ankle } = made.size;
    p[AT.lean] = much;
    p[AT.z] -= much * h * 0.09;
    plant(made, p, 1, hipWide * 1.08, ankle, 0);
    plant(made, p, -1, -hipWide * 1.08, ankle, 0);
  },

  /** Put a hand at a place in the room. */
  reach(made, p, s, x, y, z, much = 1) {
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(made, p, s, dx * Math.cos(facing) - dz * Math.sin(facing), y - at.y, dx * Math.sin(facing) + dz * Math.cos(facing), much);
  },

  /** Turn a head to a place in the room. */
  gaze(made, p, x, y, z, much = 1) {
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + made.size.h * 0.9 + p[AT.y]), much);
  },

  /** Put her in her pose, and work out where that leaves her bones. */
  pose(made) {
    strike(made);
    made.mesh.updateWorldMatrix(true, true);
  },

  /** A place given in a bone's own space, as a place in the room. */
  point(bone, x, y, z, out) {
    return out.set(x, y, z).applyMatrix4(bone.matrixWorld).applyMatrix4(this.undo);
  },

  /** The same for a direction. */
  facing(bone, x, y, z, out) {
    return out.set(x, y, z).transformDirection(bone.matrixWorld).transformDirection(this.undo);
  },

  /** Where the middle of a hand is, in the room. */
  hand(made, s, out) {
    const k = made.size.foreArm;
    return this.point(made.bones[s > 0 ? 'foreR' : 'foreL'], s * made.hang[0] * k, made.hang[1] * k, made.hang[2] * k, out);
  },

  /** Her mouth, the top of her head, and the three ways her head faces (`ahead`, `side`, `over`). */
  face(made) {
    const head = made.bones.head, h = made.size.h;
    this.facing(head, 0, 0, 1, ahead);
    this.facing(head, 1, 0, 0, side);
    this.facing(head, 0, 1, 0, over);
    this.mouth = this.point(head, 0, MOUTH.up * h, MOUTH.out * h, this.mouth ?? new THREE.Vector3());
    this.crown = this.point(head, 0, CROWN * h, 0, this.crown ?? new THREE.Vector3());
  },

  /** Show a thing she holds, at a place and turned so its own `x y z` lie along these three ways. */
  hold(name, at, x, y, z) {
    const mesh = this.held[name];
    mesh.visible = true;
    mesh.position.copy(at);
    if (x) mesh.quaternion.setFromRotationMatrix(basis.makeBasis(x, y, z));
    return mesh;
  },

  /** Set out many of one thing: `each(i, drop)` puts `drop` where the one numbered `i` is, or answers false if there is none just now. */
  scatter(name, each) {
    const mesh = this.water[name];
    mesh.visible = true;
    for (let i = 0; i < mesh.count; i += 1) {
      drop.rotation.set(0, 0, 0);
      drop.scale.setScalar(1);
      if (each(i, drop) === false) drop.scale.setScalar(0);
      drop.updateMatrix();
      mesh.setMatrixAt(i, drop.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  },

  /** Sitting on the cushion on the chair behind the table, facing the child watching, her feet off the floor. */
  sat(t) {
    const made = this.child, p = made.pose, { seat } = this.home.table;
    const back = 0.035;
    made.mesh.position.set(seat.x - Math.sin(seat.facing) * back, seat.top - 0.006, seat.z - Math.cos(seat.facing) * back);
    made.mesh.rotation.y = seat.facing;

    still(p);
    p[AT.y] = (made.size.seat ?? made.size.h * 0.108) * 0.92 - made.size.hipY;
    p[AT.lean] = 0.02;
    p[AT.chest] = 0.05 + 0.012 * Math.sin(t * 1.9);
    p[AT.tilt] = 0.012 * Math.sin(t * 0.8);
    for (const leg of [AT.legR, AT.legL]) {
      p[leg] = 1.4; p[leg + 1] = 0.05; p[leg + 3] = 1.36 + 0.1 * Math.sin(t * 1.3 + leg); p[leg + 4] = 0.02;
    }
    return p;
  },

  /* ---------------------------------------------------------- the steps -- */

  /** "Hello kids!": in the middle of the room, waving. */
  hello(t) {
    const made = this.child, p = made.pose;
    this.stood(made, this.home.spots.hello);
    stand(made, p, t, 0.7);
    wave(made, p, t, 1, 1);
    this.gaze(made, p, this.home.seats.middle.x, 1, 0, 0.9);
    this.pose(made);
  },

  /** At the bowl: one hand on the counter, the other going to her mouth. Shared by brushing and combing. */
  atBowl(t, bent) {
    const made = this.child, p = made.pose, { counter, room, spots } = this.washroom;
    this.stood(made, spots.wash);
    stand(made, p, t, 0.7);
    this.lean(made, p, bent);
    this.reach(made, p, -1, room.left + counter.deep - 0.03, counter.top + 0.03, spots.wash.z - 0.17);
    return p;
  },

  /** Brushing her teeth: the brush goes in and out and round, there is froth at her mouth, and she looks round at the child now and then. */
  brush(t) {
    const made = this.child, p = this.atBowl(t, 0.05);
    // Into the mirror, and every so often round to whoever is watching.
    const round = smooth((Math.sin(t * 0.9 - 1.2) - 0.35) / 0.4);
    p[AT.head] = 0.04;
    p[AT.head + 1] = -0.18 + 0.85 * round;
    this.pose(made);
    this.face(made);

    const scrub = Math.sin(t * 17), circle = Math.cos(t * 17);
    a.copy(this.mouth).addScaledVector(ahead, 0.12 + 0.016 * scrub).addScaledVector(side, 0.055).addScaledVector(over, -0.04 + 0.012 * circle);
    this.reach(made, p, 1, a.x, a.y, a.z);
    this.pose(made);

    this.hand(made, 1, a);
    // From her fist to her teeth.
    b.copy(this.mouth).addScaledVector(ahead, 0.012).sub(a).normalize();
    this.hold('brush', a).quaternion.setFromUnitVectors(UP, b);
    this.held.brush.scale.setScalar(1.25);
    this.hold('froth', c.copy(this.mouth).addScaledVector(ahead, 0.008).addScaledVector(over, -0.012)).scale.setScalar(1.6 + 0.3 * Math.sin(t * 5));
  },

  /** Washing her hands: bent over the bowl, rubbing them with soap under the running tap. */
  wash(t, into) {
    const made = this.child, p = made.pose, { bowl, tap, spots } = this.washroom;
    this.stood(made, spots.scrub);
    stand(made, p, t, 0.7);
    this.lean(made, p, 0.38);
    p[AT.chest] += 0.12;
    this.gaze(made, p, bowl.x, bowl.rim, bowl.z, 0.9);

    const rub = Math.sin(t * 9.5), roll = Math.cos(t * 9.5);
    const x = tap.mouth[0] + 0.012, y = bowl.rim + 0.03;
    for (let s = 1; s >= -1; s -= 2) this.reach(made, p, s, x + s * 0.024 * rub, y + s * 0.01 * roll, bowl.z + s * 0.034);
    this.pose(made);

    this.hand(made, 1, a);
    this.hand(made, -1, b);
    c.addVectors(a, b).multiplyScalar(0.5);
    this.hold('soap', c).rotation.set(0.3 * rub, 0.4, 0.2 * roll);
    // More lather the longer she rubs.
    this.hold('lather', d.copy(c).setY(c.y + 0.022)).scale.setScalar(0.8 + 0.5 * smooth(into / 4));
    this.held.lather.rotation.y = t * 1.7;

    this.water.stream.visible = this.water.pool.visible = true;
    this.flow.offset.y = (t * 1.8) % 1;
    // Drops jump off her hands where the water lands on them, and fall.
    this.scatter('drops', (i, one) => {
      const life = (t * 1.9 + i * 0.381) % 1, round = i * 2.399;
      one.position.set(c.x + Math.cos(round) * 0.1 * life, c.y + 0.03 + 0.1 * life - 0.24 * life * life, c.z + Math.sin(round) * 0.1 * life);
      one.scale.setScalar(1 - 0.6 * life);
    });
    // Soap bubbles drift up from the lather, grow, and are gone.
    this.scatter('bubbles', (i, one) => {
      const life = (t * 0.42 + i * 0.37) % 1, round = i * 2.399 + 0.8;
      one.position.set(c.x + 0.05 + Math.cos(round) * (0.03 + 0.1 * life), c.y + 0.05 + 0.4 * life, c.z + Math.sin(round) * (0.03 + 0.12 * life) + 0.03 * Math.sin(t * 1.3 + i));
      one.scale.setScalar((0.55 + 0.75 * life + 0.25 * (i % 3)) * smooth((1 - life) / 0.08));
    });
  },

  /** The bath step: under the shower, out round the low wall with her towel, and then drying herself on the mat. */
  dry(t, into) {
    if (into < BATH.out) this.bathe(t, into);
    else if (into < BATH.there) this.comeOut(t, (into - BATH.out) / (BATH.there - BATH.out));
    else this.towelling(t, into - BATH.there);
  },

  /** Under the shower behind the low wall: water on her head, both hands rubbing lather into her hair, bubbles going up. */
  bathe(t, into) {
    const made = this.child, p = made.pose, { spots, shower, towel, room } = this.washroom;
    this.stood(made, spots.bathe);
    stand(made, p, t, 0.7);
    const done = smooth((into - BATH.reach) / (BATH.out - BATH.reach - 0.05));
    p[AT.head] = 0.1 * (1 - done);
    p[AT.head + 1] = 0.12 * Math.sin(t * 2.3) * (1 - done);
    p[AT.head + 2] = 0.08 * Math.sin(t * 3.1) * (1 - done);
    this.pose(made);
    this.face(made);

    const rub = Math.sin(t * 8.5), roll = Math.cos(t * 8.5);
    for (let s = 1; s >= -1; s -= 2) {
      a.copy(this.crown).addScaledVector(side, s * (0.088 + 0.012 * rub)).addScaledVector(over, 0.012 + s * 0.022 * roll).addScaledVector(ahead, 0.02 + s * 0.026 * rub);
      // At the end both hands go over the wall to the towel.
      b.set(towel.x - s * 0.09, room.floor + towel.y + 0.02, towel.z - 0.02);
      a.lerp(b, done);
      this.reach(made, p, s, a.x, a.y, a.z);
    }
    this.pose(made);

    // The water takes the lather with it as the shower ends.
    const left = 1 - smooth((into - BATH.reach + 0.5) / 0.45);
    if (left > 0.02) {
      this.hold('lather', c.copy(this.crown).addScaledVector(over, 0.088).addScaledVector(ahead, 0.012)).scale.setScalar(1.75 * left);
      this.held.lather.rotation.y = 0.4 * rub;
      this.hold('suds', c.copy(this.crown).addScaledVector(UP, -0.135)).scale.setScalar(left);
      this.held.suds.rotation.y = made.mesh.rotation.y;
    }

    // The rain of the shower: what falls on her stops at her head, the rest goes to the floor. Nothing new falls once the tap is off.
    const top = room.floor + shower.head - 0.05, pace = 3.1;
    this.scatter('rain', (i, one) => {
      const round = i * 2.399, out = 0.1 * Math.sqrt((i + 0.5) / 84);
      const on = out < 0.072;
      const long = top - (on ? this.crown.y + 0.1 : room.floor), takes = long / pace;
      const part = (into / takes + i * 0.618) % 1;
      if (into - part * takes > BATH.reach) return false;
      const wide = 1 + 0.35 * part * (on ? 0.5 : 1);
      one.position.set(shower.x + Math.cos(round) * out * wide, top - part * long, shower.z + Math.sin(round) * out * wide);
      return true;
    });
    // It bursts on the top of her head and flies off all round.
    this.scatter('drops', (i, one) => {
      const life = (t * 2.1 + i * 0.381) % 1, round = i * 2.399;
      if (into > BATH.reach + 0.1) return false;
      const far = 0.05 + (0.13 + 0.05 * (i % 3)) * life;
      one.position.set(this.crown.x + Math.cos(round) * far, this.crown.y + 0.1 + 0.2 * life - 0.42 * life * life, this.crown.z + Math.sin(round) * far);
      one.scale.setScalar(1.2 - 0.7 * life);
      return true;
    });
    this.scatter('bubbles', (i, one) => {
      const life = (t * 0.36 + i * 0.37) % 1, round = i * 2.399 + 0.8;
      one.position.set(this.crown.x + Math.cos(round) * (0.14 + 0.16 * life) + 0.03 * Math.sin(t * 1.3 + i), this.crown.y - 0.06 + 0.75 * life, this.crown.z + 0.08 + Math.sin(round) * (0.1 + 0.1 * life));
      one.scale.setScalar((0.7 + 0.9 * life + 0.35 * (i % 3)) * smooth((1 - life) / 0.08));
    });
  },

  /** Walking out of the shower to the mat, the towel held up in front of her. `part` is how far through the walk she is, 0 to 1. */
  comeOut(t, part) {
    const made = this.child, p = made.pose, { spots } = this.washroom, way = this.way;
    // Up to her pace quickly, and easing off at the end.
    const ease = 0.16, gone = part < ease ? (part * part) / (2 * ease) : part > 1 - ease ? 1 - ease - ((1 - part) ** 2) / (2 * ease) : part - ease / 2;
    const metres = (gone / (1 - ease)) * way[way.length - 1].gone;
    let i = 1;
    while (i < way.length - 1 && way[i].gone < metres) i += 1;
    const from = way[i - 1], to = way[i], k = clamp01((metres - from.gone) / (to.gone - from.gone));
    const x = from.x + (to.x - from.x) * k, z = from.z + (to.z - from.z) * k;
    let heading = Math.atan2(to.x - from.x, to.z - from.z);
    // She turns into the walk as she sets off, and round to the child at the end of it.
    heading += (spots.bathe.facing - heading) * (1 - smooth(part / 0.2));
    heading += (spots.dry.facing - heading) * smooth((part - 0.72) / 0.28);
    made.mesh.position.set(x, this.floorAt(x, z), z);
    made.mesh.rotation.y = heading;
    walk(made, p, metres, this.gait, t, 0.7);
    this.towelUp(made, p, 0, 0, 0);
  },

  /** On the mat, the towel in both hands, patting her face dry; now and then she lowers it and her face is seen. */
  towelling(t, since) {
    const made = this.child, p = made.pose;
    this.stood(made, this.washroom.spots.dry);
    stand(made, p, t, 0.7);
    const beat = since % 4.6;
    const down = beat < 2.6 ? 0 : beat < 3 ? smooth((beat - 2.6) / 0.4) : beat < 4.2 ? 1 : 1 - smooth((beat - 4.2) / 0.4);
    const up = Math.min(1 - down, since < 0.4 ? smooth(since / 0.4) : 1);
    const rub = Math.sin(t * 7) * up, roll = Math.cos(t * 7) * up;
    p[AT.head] = 0.08 * up;
    p[AT.head + 1] = 0.06 * rub;
    this.towelUp(made, p, up, rub, roll);
  },

  /** The towel in both her hands: at her face (`up` 1) or held in front of her chest (0), and moved about by `rub` and `roll`. */
  towelUp(made, p, up, rub, roll) {
    const h = made.size.h;
    this.pose(made);
    this.face(made);
    // It hangs straight down whichever way her head is tipped.
    a.set(side.x, 0, side.z).normalize();
    b.crossVectors(a, UP);
    c.copy(this.mouth).addScaledVector(UP, 0.028 * h * up - 0.12 * h * (1 - up) + 0.012 * roll).addScaledVector(b, 0.035 * h * (1 - up)).addScaledVector(a, 0.012 * rub);
    for (let s = 1; s >= -1; s -= 2) {
      d.copy(c).addScaledVector(a, s * 0.08 * h).addScaledVector(b, 0.012).addScaledVector(UP, -0.025 * h + s * 0.01 * roll);
      this.reach(made, p, s, d.x, d.y, d.z);
    }
    this.pose(made);
    this.hold('towel', c, a, UP, b);
  },

  /** Combing her hair at the mirror: long strokes down the side of her head, the comb lifted away on its way back up. */
  comb(t) {
    const made = this.child, p = this.atBowl(t, 0.03);
    p[AT.head] = 0.03;
    p[AT.head + 1] = -0.15;
    p[AT.head + 2] = 0.06;
    this.pose(made);
    this.face(made);

    const beat = (t % 1.9) / 1.9;
    const down = beat < 0.72 ? smooth(beat / 0.72) : 1 - smooth((beat - 0.72) / 0.28);
    const away = beat < 0.72 ? 0 : Math.sin(((beat - 0.72) / 0.28) * Math.PI);
    a.copy(this.crown).addScaledVector(side, 0.118 + 0.045 * away).addScaledVector(over, 0.075 - 0.19 * down).addScaledVector(ahead, -0.035 - 0.025 * down);
    this.reach(made, p, 1, a.x, a.y, a.z);
    this.pose(made);

    this.hand(made, 1, a);
    // Its back along the side of her head, its teeth in towards her hair and a little down.
    b.copy(side).multiplyScalar(0.72).addScaledVector(over, 0.69).normalize();
    c.crossVectors(ahead, b).normalize();
    this.hold('comb', d.copy(a).addScaledVector(side, -0.03), ahead, b, c).scale.setScalar(1.4);
  },

  /** "We eat fruit and vegetables": a banana in one hand and a carrot in the other, a bite of the one and then of the other. */
  fruit(t, into) {
    const made = this.child, p = this.sat(t), { table } = this.home, seat = table.seat;
    const fx = Math.sin(seat.facing), fz = Math.cos(seat.facing);
    const beat = into % BITE.round;
    /** At her mouth from `from` until `to`, half a second on the way there and back. */
    const up = (from, to) => smooth((beat - from + 0.5) / 0.5) * (1 - smooth((beat - to) / 0.5));
    const fruit = Math.max(up(0, BITE.banana + 0.35), smooth((beat - BITE.round + 0.5) / 0.5)), green = up(BITE.carrot - 0.55, BITE.carrot + 0.4);
    const busy = Math.max(fruit, green);
    p[AT.head] = 0.07 * busy + (1 - busy) * 0.03 * Math.sin(t * 9);
    p[AT.head + 1] = 0.1 * fruit - 0.1 * green;
    this.pose(made);
    this.face(made);

    for (const [s, name, tip, much, bitten] of [[1, 'banana', 'bananaTip', fruit, BITE.banana], [-1, 'carrot', 'carrotTip', green, BITE.carrot]]) {
      // Where the fist is: under her mouth, the food reaching up to it; or resting over the table in front of her.
      a.copy(this.mouth).addScaledVector(ahead, 0.06).addScaledVector(over, -0.095).addScaledVector(side, s * 0.022);
      b.set(seat.x + fx * 0.25 + s * fz * 0.14, table.top + 0.09, seat.z + fz * 0.25 - s * fx * 0.14);
      c.lerpVectors(b, a, much);
      this.reach(made, p, s, c.x, c.y, c.z);
      this.pose(made);
      this.hand(made, s, a);
      // Its tip to her mouth as she bites; up and a little out while she chews.
      b.copy(UP).addScaledVector(side, s * 0.3).normalize();
      c.copy(this.mouth).sub(a).normalize().lerp(b, 1 - much).normalize();
      this.hold(name, a).quaternion.setFromUnitVectors(UP, c);
      this.held[name].scale.setScalar(1.35);
      if (into < bitten) {
        this.hold(tip, a).quaternion.copy(this.held[name].quaternion);
        this.held[tip].scale.setScalar(1.35);
      }
    }
  },

  /** Her milk: the glass in both hands, tipped up at her mouth for a long drink, and set down for a breath. The milk goes down, and leaves her a white lip. */
  milk(t, into) {
    const made = this.child, p = this.sat(t), { table } = this.home, seat = table.seat;
    const fx = Math.sin(seat.facing), fz = Math.cos(seat.facing);

    const beat = into % DRINK.round, drinks = Math.floor(into / DRINK.round), long = DRINK.long;
    const up = beat < long ? 1 : beat < long + 0.6 ? 1 - smooth((beat - long) / 0.6) : beat < 4.8 ? 0 : smooth((beat - 4.8) / 0.6);
    fill(this.held.glass, Math.max(0.12, 1 - 0.5 * (drinks + clamp01(beat / long))));
    // The longer she drinks, the further the glass tips.
    const tip = up * (0.62 + 0.5 * smooth(beat / long) * (beat < long + 0.6 ? 1 : 0));
    p[AT.head] = -0.16 * tip;
    this.pose(made);
    this.face(made);

    // The glass, from its foot to its brim: upright on the way, tipped back to her face as she drinks.
    b.copy(over).multiplyScalar(Math.cos(tip)).addScaledVector(ahead, -Math.sin(tip)).normalize();
    a.copy(this.mouth).addScaledVector(ahead, 0.02).addScaledVector(over, -0.012).addScaledVector(b, -GLASS * 0.47);
    c.set(seat.x + fx * 0.27, table.top + GLASS / 2 + 0.04, seat.z + fz * 0.27);
    d.lerpVectors(c, a, up);
    for (let s = 1; s >= -1; s -= 2) this.reach(made, p, s, d.x + side.x * s * 0.046, d.y - 0.008, d.z + side.z * s * 0.046);
    this.pose(made);

    this.hand(made, 1, a);
    this.hand(made, -1, c);
    a.add(c).multiplyScalar(0.5).setY(a.y + 0.008);
    c.crossVectors(b, ahead).normalize();
    d.crossVectors(c, b).normalize();
    this.hold('glass', a, c, b, d);

    if (into < long) return;
    a.copy(this.mouth).addScaledVector(over, 0.017).addScaledVector(ahead, 0.021);
    this.hold('moustache', a, side, over, ahead).scale.setScalar(1.25);
  },

  /** Namaste: she and her mother, face to face, palms together, each with a small bow. */
  greet(t) {
    const { spots } = this.home;
    const both = [[this.child, spots.greet, 0.7, 0], [this.mother, spots.mother, 2.2, 1.1]];
    for (const [made, spot, seed, late] of both) {
      const p = made.pose;
      this.stood(made, spot);
      stand(made, p, t, seed);
      const bow = 0.5 - 0.5 * Math.cos(t * 1.5 - late);
      this.lean(made, p, 0.03 + 0.11 * bow);
      // Palms together under the chin, the fingers up and the elbows out: a namaste, not a clap.
      const [swing, out, twist, elbow] = made === this.mother ? PALMS.mother : PALMS.child;
      for (const arm of [AT.armR, AT.armL]) { p[arm] = swing; p[arm + 1] = out; p[arm + 2] = twist; p[arm + 3] = elbow; }
      // Between bows the girl looks up at her mother, and her mother down at her.
      p[AT.head] = 0.2 * bow + (made === this.child ? -0.16 : 0.2) * (1 - bow);
      p[AT.head + 1] = 0;
      strike(made);
    }
  },

  /**
   * A step has asked for `act`: is the last one still to be shown?
   *
   * Nobody vanishes while they can be seen. When the next act is in the other
   * room, the view is already going dark to take the child there (travel.js),
   * and she goes on with what she was doing until they have arrived. When it
   * is in another place in the same room, from the basin to the shower, the
   * page is turned here: a blink of the same dark, and she is there.
   */
  stillOn(act) {
    if (!this.shown || act === this.shown) return false;
    const here = this.el.parentNode?.components?.travel?.here;
    if (here && IN_THE_WASHROOM.has(act) !== here.x < this.washroom.at.x / 2) {
      this.taken = true;
      return true;
    }
    if (this.taken || PLACE[act] === PLACE[this.shown]) {
      this.taken = false;
      return false;
    }
    const fade = document.querySelector('[view-fade]')?.components?.['view-fade'];
    if (!fade) return false;
    this.turning ??= performance.now();
    if (performance.now() - this.turning < PAGE) {
      fade.to(1);
      return true;
    }
    this.turning = null;
    fade.to(0);
    return false;
  },

  tick() {
    if (!this.child) return;
    const t = lessonSeconds();
    let into = stepSeconds();
    let act = this.acts[Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1))] ?? 'hello';

    if (this.stillOn(act)) {
      act = this.shown;
      into = this.reached + (performance.now() - this.since) / 1000;
    } else {
      this.shown = act;
      this.reached = into;
      this.since = performance.now();
    }
    const washing = this.washing = IN_THE_WASHROOM.has(act);
    const { at } = this.washroom;
    this.root.position.set(washing ? at.x : 0, 0, washing ? at.z : 0);
    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();

    // Nothing in her hands and no water, until the step says otherwise.
    for (const mesh of Object.values(this.held)) mesh.visible = false;
    for (const mesh of Object.values(this.water)) mesh.visible = false;
    this.mother.mesh.visible = act === 'greet';

    this[act](t, into);

    // What she is holding is not also where it is kept; and what is kept in one room is not in the other.
    for (const [name, mesh] of Object.entries(this.kept)) mesh.visible = !this.held[name].visible && washing === (name !== 'glass');

    // The girl in the mirror does as she does.
    this.mirror.visible = washing;
    if (!washing) return;
    const twin = this.twin;
    twin.mesh.position.copy(this.child.mesh.position);
    twin.mesh.rotation.y = this.child.mesh.rotation.y;
    twin.pose.set(this.child.pose);
    strike(twin);
    for (const name of Object.keys(this.twins)) {
      const from = this.held[name], to = this.twins[name];
      to.visible = from.visible;
      to.position.copy(from.position);
      to.quaternion.copy(from.quaternion);
      to.scale.copy(from.scale);
    }
  },
});
