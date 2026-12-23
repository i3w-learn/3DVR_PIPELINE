/**
 * The table of the healthy food game, and what happens at it.
 *
 *   foodtable   the set: a table of light wood, a low wooden bench across the
 *               back of it for the three things of a question to stand on, a
 *               steel thali leaning on the bench with rice, sabzi and roti in
 *               it, a soft light on the wall behind, and the girl who eats
 *               what is on the thali
 *   fooddrawn   a thing to eat or drink that is drawn here and not
 *               downloaded: a glass of milk, a carrot with all its leaves, a
 *               tomato, a katori of dal, a packet of chips, a bottle of cola
 *
 * The game was played on a blue box in a blue room, then at a table with a
 * long white plate and a pale boy with a red quiff. This is a table at home in
 * India. Everything on it is warm (cream, wood, steel, the colours of the
 * food) and there is nothing else in the room, so the child looks at the food.
 *
 * ## The story the set tells
 *
 * "Healthy food makes us strong" was said and never seen. So there is a girl.
 * On the first step she stands behind a thali full of healthy food, waves
 * hello, and shows how strong she is: both arms up, fists by her head, the
 * muscles of her arms swelling as she squeezes, and a twinkle by each fist.
 * Then the thali holds only rice, sabzi and roti, and each right answer of
 * the game puts two more good things on it (tools/build/healthyfood.js moves
 * them). When they land she comes up from behind the bench, laughing, and
 * claps; after the last two she shows her arms once more.
 *
 * ## What says "this one"
 *
 * No tick and no ring. A healthy thing gets a soft golden light behind it, a
 * happy hop, and a place on the thali. The thing that is not healthy gets no
 * cross and no telling off: it goes pale, shrinks, and slips away behind the
 * bench (`treats` names those things; this pales them at `dimAt`).
 *
 * ## A child's own touch
 *
 * The answer is shown to the whole class at one moment. A child who touches a
 * healthy thing before that does not have to wait: in their own headset it
 * glows, hops, and flies to the thali there and then, and the other healthy
 * thing rocks from side to side to say "me too". Touched too, it follows.
 * When the class's moment comes, the two are simply already there. A touch on
 * the thing that is not healthy only makes it shake a little.
 *
 * Every frame asks only "which step, and how many seconds into it"
 * (lesson-seconds.js), so every headset shows the same moment and the
 * teacher's Pause holds it still.
 */

import { painted, pot } from './habithome.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 from `from` to `to`, coming and going over `soft` seconds. */
const during = (t, from, to, soft = 0.4) => smooth(Math.min((t - from) / soft, (to - t) / soft));
const mix = (a, b, k) => a + (b - a) * k;

/* ------------------------------------------------------------- colours -- */

const WOOD = { top: '#ab773b', edge: '#a26f36', under: '#8f6030', leg: '#895a2c', bench: '#9c6a33' };
const STEEL = { floor: '#e2e8ee', wall: '#a9b6c2', lip: '#ffffff', line: '#bcc8d2', under: '#8d9aa6' };
const MILK = { milk: '#ffffff', top: '#fff6df', glass: '#bfe0f2', rim: '#d5ecf7' };
const CARROT = { root: '#f47a14', line: '#d2600c', stem: '#6fb648', leaf: ['#3f9c3f', '#58b548', '#2f8a3a'] };
const MAT = { cloth: '#1f8563', line: '#eaf7ee' };
const TOMATO = { red: '#e02a1c', leaf: '#3c9a3a', stalk: '#5c8a30' };
const DAL = { dal: '#eba51a', light: '#f6c443', seed: '#7a4a1c', leaf: '#3f9c3f', red: '#d8301e' };
const SABZI = { green: '#62ad3c', pea: '#86c94a', orange: '#f08a1e', potato: '#f6e19a' };
const CHIPS = { bag: '#d3181d', dark: '#a01015', sun: '#ffc20a', chip: '#f4ae1c', chipDark: '#dd8c10', line: '#e09612' };
const COLA = { drink: '#4a1e0e', light: '#8a4a2a', glass: '#dfeae6', red: '#e1261c', white: '#ffffff', fizz: '#f3dcc4' };
const GIRL = { skin: '#c98a5a', shade: '#b47549', hair: '#2b1a12', frock: '#12a59b', frockDark: '#0d8c84', ribbon: '#f0522a', white: '#ffffff', ink: '#3a1c10', mouth: '#6b1a14', tongue: '#f0707c', cheek: '#df8566', bindi: '#b0102a', gold: '#ffc93c' };

/* ------------------------------------------------------------- drawing -- */

/** Smooth and a little shiny, like a glazed plate or a toy: colour in the vertices. Its own, so nothing else is changed by it. */
let glaze = null;
const glazed = () => (glaze ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, side: THREE.DoubleSide }));

/** Steel: the sky of the room is seen in it, softly. */
let metal = null;
const steel = () => (metal ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.72, side: THREE.DoubleSide }));

/** Parts as one thing. */
function made(parts, material, { casts = true, takes = true } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = takes;
  return mesh;
}

/** A rectangle with round corners, `w` by `h`, its middle at nought. */
function roundRect(w, h, r) {
  const shape = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/** The same "random" number every time, from 0 to 1. */
const whim = (a, b = 0) => {
  const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return n - Math.floor(n);
};

/** A ball, pulled and placed. */
const ball = (r, x, y, z, color, turn = {}, wide = 16, high = 12) => ({ geometry: new THREE.SphereGeometry(r, wide, high), matrix: place(x, y, z, turn), color });

let woodMap = null, glowMap = null, starMap = null;

/** Light wood: boards that run away from the child, each a little its own colour, with a soft grain. */
const woodPicture = () => (woodMap ??= painted(1024, 1024, (c) => {
  c.fillStyle = WOOD.top; c.fillRect(0, 0, 1024, 1024);
  const boards = 7, wide = 1024 / boards;
  for (let i = 0; i < boards; i += 1) {
    const light = whim(i, 3) - 0.5;
    c.fillStyle = light > 0 ? `rgba(255,236,196,${0.34 * light})` : `rgba(150,96,44,${-0.26 * light})`;
    c.fillRect(i * wide, 0, wide, 1024);
  }
  // The grain: long faint lines that wander a little.
  for (let i = 0; i < 230; i += 1) {
    const x = whim(i, 7) * 1024, sway = (whim(i, 11) - 0.5) * 26;
    c.strokeStyle = `rgba(140,86,36,${0.06 + 0.1 * whim(i, 13)})`;
    c.lineWidth = 0.8 + 2.2 * whim(i, 17);
    c.beginPath(); c.moveTo(x, -10);
    c.bezierCurveTo(x + sway, 340, x - sway, 680, x + sway * 0.4, 1034);
    c.stroke();
  }
  // Where one board meets the next.
  c.strokeStyle = 'rgba(120,72,28,0.42)'; c.lineWidth = 2.5;
  for (let i = 1; i < boards; i += 1) { c.beginPath(); c.moveTo(i * wide, 0); c.lineTo(i * wide, 1024); c.stroke(); }
}));

/** A soft round light, bright in the middle and gone at the edge, with no step in it that the eye could find. */
const glowPicture = () => (glowMap ??= painted(256, 256, (c) => {
  const soft = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (let i = 0; i <= 24; i += 1) soft.addColorStop(i / 24, `rgba(255,255,255,${(((1 + Math.cos((Math.PI * i) / 24)) / 2) ** 1.5).toFixed(4)})`);
  c.fillStyle = soft; c.fillRect(0, 0, 256, 256);
}));

/** A small star with four points, for the twinkle beside a strong arm. */
const starPicture = () => (starMap ??= painted(64, 64, (c) => {
  c.fillStyle = '#ffffff';
  c.beginPath();
  for (let k = 0; k < 8; k += 1) { const turn = (k / 8) * TAU, far = k % 2 ? 7 : 30; c.lineTo(32 + Math.cos(turn) * far, 32 + Math.sin(turn) * far); }
  c.fill();
}));

/* ---------------------------------------------------------------- table -- */

/** A slab of boards with a round edge all the way round: `wide` by `deep`, its top at `top`, its middle at `mid` (z). */
function slab(wide, deep, top, mid, thick, corner) {
  const round = 0.03;
  const geometry = new THREE.ExtrudeGeometry(roundRect(wide - 2 * round, deep - 2 * round, corner), {
    depth: thick - 2 * round, bevelEnabled: true, bevelThickness: round, bevelSize: round, bevelSegments: 6, curveSegments: 12,
  });
  // Drawn lying on its back, and turned so that its face is the top.
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, top - thick + round, mid);
  const boards = woodPicture().clone();
  boards.needsUpdate = true;
  boards.repeat.set(1 / wide, 1 / deep);
  boards.offset.set(0.5, 0.5);
  const face = new THREE.MeshStandardMaterial({ map: boards, roughness: 0.78, metalness: 0 });
  const edge = new THREE.MeshStandardMaterial({ color: WOOD.edge, roughness: 0.8, metalness: 0 });
  const mesh = new THREE.Mesh(geometry, [face, edge]);
  mesh.userData.castShadow = true;
  return mesh;
}

const box = (w, h, d, x, y, z, color) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z), color, shade: [0.86, 1] });

/**
 * The table: a slab with a round edge all the way round, its boards showing
 * on top; a rail under it and four legs. `near` and `far` are where its
 * front and back edges are, `wide` how far it goes across.
 */
function table({ top, near, far, wide }) {
  const deep = near - far, mid = (near + far) / 2, thick = 0.075;
  const group = new THREE.Group();
  group.add(slab(wide, deep, top, mid, thick, 0.16));
  const in1 = 0.2, rail = 0.11, under = top - thick;
  const parts = [
    box(wide - 2 * in1, rail, 0.04, 0, under - rail / 2, near - in1, WOOD.under), box(wide - 2 * in1, rail, 0.04, 0, under - rail / 2, far + in1, WOOD.under),
    box(0.04, rail, deep - 2 * in1, -wide / 2 + in1, under - rail / 2, mid, WOOD.under), box(0.04, rail, deep - 2 * in1, wide / 2 - in1, under - rail / 2, mid, WOOD.under),
  ];
  for (const sx of [-1, 1]) for (const z of [near - in1, far + in1]) parts.push(box(0.1, under, 0.1, sx * (wide / 2 - in1), under / 2, z, WOOD.leg));
  group.add(made(parts, flatMaterial()));
  return group;
}

/**
 * The bench across the back of the table: a board on a block, `high` over
 * the table, from `front` (z) to the table's back edge, `across` wide. The
 * three things of a question stand on it, over the thali and not behind it.
 */
function bench({ top, far }, [front, high, across]) {
  const deep = front - far, mid = (front + far) / 2, thick = 0.07;
  const group = new THREE.Group();
  group.add(slab(across, deep, top + high, mid, thick, 0.1));
  group.add(made([box(across - 0.16, high - thick, deep - 0.12, 0, top + (high - thick) / 2, mid, WOOD.bench)], flatMaterial()));
  return group;
}

/**
 * The mat the thali is on: a green cloth with a pale line round it, lying on
 * the table from `near` to `far` (z) and `across` wide. The steel of the
 * thali, the white of the milk and the yellow of the banana all show on it;
 * on the bare wood they were pale things on a pale thing.
 */
function mat(top, [near, far, across]) {
  const deep = near - far, mid = (near + far) / 2;
  const cloth = (w, d, lift, color) => {
    const geometry = new THREE.ShapeGeometry(roundRect(w, d, 0.05), 8);
    return { geometry, matrix: place(0, top + lift, mid, { rx: -Math.PI / 2 }), color };
  };
  const mesh = made([cloth(across, deep, 0.004, MAT.cloth), cloth(across - 0.09, deep - 0.09, 0.0052, MAT.line), cloth(across - 0.12, deep - 0.12, 0.0064, MAT.cloth)], flatMaterial(), { casts: false });
  return mesh;
}

/* ---------------------------------------------------------------- thali -- */

/** A steel katori, `r` to its lip, with what is in it: the parts of the bowl (steel) and of the food (glazed). */
function katori(r, x, y, z, food) {
  const k = (pairs) => pairs.map(([a, b]) => [a * r, b * r]);
  const bowl = [
    pot(k([[0, 0], [0.56, 0], [0.64, 0.05], [0.98, 0.6], [1, 0.66]]), x, y, z, STEEL.wall, {}, 28),
    pot(k([[1, 0.66], [0.95, 0.66], [0.93, 0.6]]), x, y, z, STEEL.lip, {}, 28),
  ];
  const inside = { geometry: new THREE.SphereGeometry(0.93 * r, 24, 8, 0, TAU, 0, Math.PI / 2), matrix: place(x, y + 0.5 * r, z, { sy: 0.2 }), color: food.color, shade: [0.94, 1.04], lumpy: food.lumpy ?? 0 };
  return { bowl, food: [inside, ...food.bits(r, x, y + 0.5 * r, z)] };
}

/** Golden dal: a ring of lighter dal round its edge, cumin seeds in it, three leaves of coriander and a red chilli. */
const dalFood = {
  color: DAL.dal,
  bits: (r, x, y, z) => [
    { geometry: new THREE.TorusGeometry(0.8 * r, 0.07 * r, 6, 28), matrix: place(x, y + 0.03 * r, z, { rx: Math.PI / 2, sz: 0.4 }), color: DAL.light },
    ...Array.from({ length: 9 }, (unused, i) => {
      const far = (0.2 + 0.5 * whim(i, 83)) * r, round = whim(i, 89) * TAU;
      return ball(0.035 * r, x + Math.cos(round) * far, y + (0.19 - 0.12 * (far / r) ** 2) * r, z + Math.sin(round) * far, DAL.seed, { sx: 1.8, sy: 0.6, ry: round * 3 }, 6, 4);
    }),
    ...[[0.1, -0.12, 0.5], [0.3, 0.12, -0.4], [-0.02, 0.2, 1.3]].map(([dx, dz, turn]) => ball(0.17 * r, x + dx * r, y + 0.19 * r, z + dz * r, DAL.leaf, { sy: 0.25, sz: 0.6, ry: turn }, 10, 6)),
    ball(0.075 * r, x - 0.36 * r, y + 0.17 * r, z - 0.12 * r, DAL.red, { sy: 0.5, sx: 3, ry: 0.6 }, 10, 6),
  ],
};

/** Sabzi: green, with peas, and little blocks of carrot and potato in it. */
const sabziFood = {
  color: SABZI.green, lumpy: 0.1,
  bits: (r, x, y, z) => {
    const bits = [];
    for (let i = 0; i < 16; i += 1) {
      const far = Math.sqrt(whim(i, 31)) * 0.72 * r, round = whim(i, 37) * TAU;
      const px = x + Math.cos(round) * far, pz = z + Math.sin(round) * far, py = y + (0.2 - 0.12 * (far / r) ** 2) * r;
      if (i % 3 === 0) bits.push(ball(0.085 * r, px, py, pz, SABZI.pea, {}, 8, 6));
      else bits.push({ geometry: new THREE.BoxGeometry(0.15 * r, 0.11 * r, 0.14 * r), matrix: place(px, py, pz, { ry: whim(i, 41) * 3, rz: (whim(i, 43) - 0.5) * 0.6 }), color: i % 3 === 1 ? SABZI.orange : SABZI.potato });
    }
    return bits;
  },
};

/**
 * The thali: a round steel plate with a rim, `r` across from its middle,
 * and the meal that is always on it: a heap of rice, a katori of sabzi and
 * two rotis. Drawn lying flat, its middle at nought; the set leans it.
 * The places are the thali's own: x to the child's right, z towards them.
 */
function thali(r, { rice, sabzi, roti }) {
  const group = new THREE.Group();
  const k = (pairs) => pairs.map(([a, b]) => [a * r, b * r]);
  const steelParts = [
    pot(k([[0, 0.012], [0.82, 0.012]]), 0, 0, 0, STEEL.floor, {}, 64),
    ...[0.3, 0.6, 0.78].map((at) => pot(k([[at, 0.0125], [at + 0.012, 0.0125]]), 0, 0, 0, STEEL.line, {}, 64)),
    pot(k([[0.82, 0.012], [0.86, 0.02], [0.955, 0.1]]), 0, 0, 0, STEEL.wall, {}, 64),
    pot(k([[0.955, 0.1], [1, 0.108], [1, 0.094]]), 0, 0, 0, STEEL.lip, {}, 64),
    pot(k([[1, 0.094], [0.95, 0.08], [0.84, 0], [0, 0]]), 0, 0, 0, STEEL.under, {}, 64),
  ];
  const food = [];
  const floor = 0.012 * r;

  // Rice: a white heap.
  food.push({ geometry: new THREE.SphereGeometry(rice[2], 22, 10, 0, TAU, 0, Math.PI / 2), matrix: place(rice[0], floor, rice[1], { sy: 0.66 }), color: '#fffaea', shade: [0.8, 1.04], lumpy: 0.1 });
  // Two leaves of coriander on the top of it, so that it is a heap of rice and not a white stone.
  for (const [dx, turn] of [[-0.018, 0.5], [0.02, -0.7]]) food.push(ball(rice[2] * 0.2, rice[0] + dx, floor + rice[2] * 0.66, rice[1] + 0.01, DAL.leaf, { sy: 0.3, sz: 0.55, ry: turn }, 8, 6));
  // Sabzi in its katori.
  const bowl = katori(sabzi[2], sabzi[0], floor, sabzi[1], sabziFood);
  steelParts.push(...bowl.bowl);
  food.push(...bowl.food);
  // Two rotis, one on the other, with the brown spots of the tawa.
  const [rx, rz, rr] = roti;
  food.push(
    { geometry: new THREE.CylinderGeometry(rr, rr, 0.012, 30), matrix: place(rx + rr * 0.16, floor + 0.006, rz - rr * 0.12), color: '#d9a35c' },
    { geometry: new THREE.CylinderGeometry(rr, rr, 0.012, 30), matrix: place(rx, floor + 0.018, rz), color: '#ecc07a' },
  );
  for (let i = 0; i < 9; i += 1) {
    const far = Math.sqrt(whim(i, 53)) * 0.78 * rr, round = whim(i, 59) * TAU;
    food.push(ball(rr * (0.09 + 0.07 * whim(i, 61)), rx + Math.cos(round) * far, floor + 0.0245, rz + Math.sin(round) * far, i % 2 ? '#b97a36' : '#c98d48', { sy: 0.08 }, 8, 5));
  }
  group.add(made(steelParts, steel()), made(food, glazed()));
  return group;
}

/** A soft light on the wall: laid over it in its own colour, so it warms the wall and hides nothing. */
function glow([x, y, z, size, strength], color = '#fffdf2') {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowPicture(), color, transparent: true, opacity: strength, depthWrite: false, fog: false, toneMapped: false }));
  sprite.position.set(x, y, z);
  // Twice as wide as it is tall: a round light there looked like a pillar.
  sprite.scale.set(size * 2, size, 1);
  sprite.userData.castShadow = false;
  return sprite;
}

/** The golden light that comes up behind a healthy thing: not there until `tick` says so. */
function halo() {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowPicture(), color: '#ffc21a', transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  sprite.userData.castShadow = false;
  sprite.visible = false;
  return sprite;
}

/** A twinkle: a small star that is there only while `tick` says so. */
function twinkle(color) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: starPicture(), color, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  sprite.userData.castShadow = false;
  sprite.visible = false;
  sprite.renderOrder = 5;
  return sprite;
}

/* ----------------------------------------------------------------- girl -- */

/**
 * The girl: made here, of simple shapes, so that she smiles. A big round
 * head with two plaits and red ribbons, bright eyes, a wide open smile, a
 * bindi; a sea-green frock with a white collar; two arms with a shoulder and
 * an elbow each, and bangles. She is seen from the chest up over the bench,
 * and drawn as big as the food is big.
 *
 * `r` is how big her head is from its middle (metres); everything else is
 * measured from that. Her feet would be at nought.
 */
function girl(r) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const u = r / 0.4;
  const S = { x: 0.43 * u, y: 1.43 * u }, L1 = 0.4 * u, L2 = 0.36 * u, headY = 1.97 * u;

  // Her frock, her neck, her collar and two buttons.
  const frock = (pairs) => pairs.map(([a, b]) => [a * u, b * u]);
  const deep = 0.72;
  body.add(made([
    { ...pot(frock([[0, 0.5], [0.55, 0.5], [0.5, 0.9], [0.45, 1.2], [0.41, 1.38], [0.3, 1.5], [0.15, 1.56], [0, 1.56]]), 0, 0, 0, GIRL.frock, { sz: deep }, 28), shade: [0.8, 1.05] },
    { geometry: new THREE.CylinderGeometry(0.115 * u, 0.125 * u, 0.2 * u, 14), matrix: place(0, 1.62 * u, 0), color: GIRL.shade },
    ...[-1, 1].map((s) => ball(0.15 * u, s * 0.115 * u, 1.53 * u, 0.2 * u, GIRL.white, { sy: 0.42, sz: 0.62, rz: s * 0.5 }, 12, 8)),
    ...[1.34, 1.17].map((y) => ball(0.035 * u, 0, y * u, deep * (0.42 + (1.38 - y) * 0.13) * u + 0.01 * u, GIRL.gold, {}, 8, 6)),
  ], flatMaterial(), { takes: false }));

  // Her head: everything on it turns with it.
  const head = new THREE.Group();
  head.position.set(0, headY, 0);
  body.add(head);
  const tall = 0.96, front = 0.94;
  /** How far forward the skin of her face is at a place on it. */
  const skinAt = (x, y) => front * r * Math.sqrt(Math.max(0, 1 - (x / r) ** 2 - (y / (tall * r)) ** 2));
  const parts = [
    { ...ball(r, 0, 0, 0, GIRL.skin, { sy: tall, sz: front }, 32, 24), shade: [0.9, 1.04] },
    // Her hair: a cap that sits back off her forehead and comes down behind, and a soft fringe.
    { geometry: new THREE.SphereGeometry(1.06 * r, 30, 16, 0, TAU, 0, 1.78), matrix: place(0, 0.02 * r, -0.03 * r, { rx: -0.72 }), color: GIRL.hair, shade: [0.85, 1.25] },
    ...[[-0.42, 0.6, 0.3], [0, 0.68, 0], [0.42, 0.6, -0.3]].map(([x, y, turn]) => ball(0.34 * r, x * r, y * r, skinAt(x * r, y * r) - 0.02 * r, GIRL.hair, { sy: 0.5, sz: 0.42, rz: turn }, 14, 10)),
    ...[-1, 1].map((s) => ball(0.3 * r, s * 0.84 * r, 0.3 * r, 0.22 * r, GIRL.hair, { sx: 0.55, sy: 1.15, sz: 0.9 }, 12, 10)),
    // Her ears, with a small gold ring in each.
    ...[-1, 1].flatMap((s) => [
      ball(0.15 * r, s * 0.97 * r, -0.04 * r, 0.02 * r, GIRL.skin, { sx: 0.5, sz: 0.8 }, 10, 8),
      ball(0.045 * r, s * 1.0 * r, -0.2 * r, 0.06 * r, GIRL.gold, {}, 8, 6),
    ]),
    // Her plaits, tied with red ribbons.
    ...[-1, 1].flatMap((s) => [
      { ...ball(0.25 * r, s * 1.16 * r, -0.42 * r, -0.12 * r, GIRL.hair, { sy: 1.75, sz: 0.9, rz: s * 0.3 }, 14, 12), shade: [0.85, 1.25] },
      ball(0.14 * r, s * 1.02 * r, 0.06 * r, -0.02 * r, GIRL.ribbon, { sx: 1.25, sy: 0.75, sz: 0.7, rz: s * 0.7 }, 10, 8),
      ball(0.14 * r, s * 1.2 * r, 0.02 * r, -0.02 * r, GIRL.ribbon, { sx: 1.25, sy: 0.75, sz: 0.7, rz: -s * 0.5 }, 10, 8),
      ball(0.07 * r, s * 1.1 * r, 0.02 * r, 0.04 * r, '#d23f1c', {}, 8, 6),
    ]),
    // Her nose, her cheeks, her bindi and her brows.
    ball(0.06 * r, 0, -0.1 * r, skinAt(0, -0.1 * r) + 0.01 * r, GIRL.shade, { sx: 1.15, sy: 0.8, sz: 0.8 }, 10, 8),
    ...[-1, 1].map((s) => ball(0.14 * r, s * 0.6 * r, -0.24 * r, skinAt(0.6 * r, -0.24 * r) - 0.02 * r, GIRL.cheek, { sy: 0.72, sz: 0.3 }, 12, 8)),
    ball(0.048 * r, 0, 0.42 * r, skinAt(0, 0.42 * r), GIRL.bindi, { sz: 0.5 }, 10, 8),
    ...[-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.17 * r, 0.024 * r, 5, 12, 1.3), matrix: place(s * 0.36 * r, 0.2 * r, skinAt(0.36 * r, 0.36 * r) + 0.015 * r, { rz: (Math.PI - 1.3) / 2 }), color: GIRL.hair })),
  ];
  head.add(made(parts, flatMaterial(), { takes: false }));

  // Her eyes: open and bright, or shut in a laugh. The dark middles look where she looks.
  const eyeZ = skinAt(0.36 * r, 0.1 * r);
  const open = new THREE.Group();
  open.add(made([-1, 1].map((s) => ball(0.19 * r, s * 0.36 * r, 0.1 * r, eyeZ - 0.035 * r, GIRL.white, { sx: 0.84, sz: 0.45 }, 16, 12)), glazed(), { casts: false, takes: false }));
  const middles = made([-1, 1].flatMap((s) => [
    ball(0.118 * r, s * 0.355 * r, 0.09 * r, eyeZ + 0.03 * r, '#24120a', { sx: 0.86, sz: 0.5 }, 14, 10),
    ball(0.042 * r, s * 0.355 * r + 0.045 * r, 0.14 * r, eyeZ + 0.085 * r, GIRL.white, {}, 8, 6),
  ]), glazed(), { casts: false, takes: false });
  open.add(middles);
  const happy = made([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.135 * r, 0.036 * r, 6, 14, Math.PI), matrix: place(s * 0.36 * r, 0.05 * r, eyeZ + 0.02 * r), color: GIRL.ink })), flatMaterial(), { casts: false, takes: false });
  head.add(open, happy);

  // Her mouth: a wide open smile with her teeth showing, leaning back as her face does below her nose.
  const mouth = new THREE.Group();
  const lean = 0.42, wide = 0.28 * r;
  mouth.position.set(0, -0.3 * r, skinAt(0, -0.3 * r) + 0.03 * r);
  mouth.rotation.x = lean;
  mouth.add(made([
    { geometry: new THREE.CircleGeometry(wide, 24, Math.PI, Math.PI), matrix: place(0, 0, 0), color: GIRL.mouth },
    { geometry: new THREE.CircleGeometry(wide * 0.6, 16, Math.PI, Math.PI), matrix: place(0, -wide * 0.42, 0.004 * r, { sy: 0.62 }), color: GIRL.tongue },
    { geometry: new THREE.PlaneGeometry(wide * 1.62, wide * 0.22), matrix: place(0, -wide * 0.11, 0.006 * r), color: GIRL.white },
    { geometry: new THREE.TorusGeometry(wide, 0.017 * r, 6, 22, Math.PI), matrix: place(0, 0, 0.004 * r, { rz: Math.PI }), color: '#9c4630' },
    { geometry: new THREE.BoxGeometry(wide * 2.06, 0.03 * r, 0.02 * r), matrix: place(0, 0.006 * r, 0), color: '#9c4630' },
  ], flatMaterial(), { casts: false, takes: false }));
  head.add(mouth);

  // Her arms: each a shoulder that turns, and an elbow that turns on the end of it.
  const arms = [1, -1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * S.x, S.y, 0);
    const elbow = new THREE.Group();
    elbow.position.set(0, -L1, 0);
    shoulder.add(made([
      { ...ball(0.17 * u, 0, -0.03 * u, 0, GIRL.frock, { sy: 0.92 }, 14, 10), shade: [0.85, 1.05] },
      rod([0, -0.1 * u, 0], [0, -L1, 0], 0.082 * u, GIRL.skin, 12),
      ball(0.084 * u, 0, -L1, 0, GIRL.skin, {}, 12, 10),
    ], flatMaterial(), { takes: false }));
    // The muscle of her arm: small until she squeezes.
    const muscle = made([ball(0.1 * u, 0, 0, 0, GIRL.skin, {}, 12, 10)], flatMaterial(), { takes: false });
    muscle.position.set(s * 0.035 * u, -0.5 * L1, 0);
    shoulder.add(muscle);
    const hand = new THREE.Group();
    hand.position.set(0, -L2 - 0.05 * u, 0);
    hand.add(made([
      ball(0.112 * u, 0, 0, 0, GIRL.skin, { sy: 1.08, sz: 0.82 }, 14, 10),
      ball(0.05 * u, -s * 0.085 * u, 0.03 * u, 0.03 * u, GIRL.skin, {}, 8, 6),
    ], flatMaterial(), { takes: false }));
    elbow.add(made([
      rod([0, 0, 0], [0, -L2, 0], 0.074 * u, GIRL.skin, 12),
      ...[0.07, 0.115].map((y) => ({ geometry: new THREE.TorusGeometry(0.082 * u, 0.02 * u, 6, 14), matrix: place(0, -L2 + y * u, 0, { rx: Math.PI / 2 }), color: y > 0.1 ? GIRL.gold : GIRL.ribbon })),
    ], flatMaterial(), { takes: false }), hand);
    shoulder.add(elbow);
    body.add(shoulder);
    return { s, shoulder, elbow, muscle, hand };
  });

  const world = new THREE.Vector3();
  return {
    mesh: root,
    /**
     * How she holds herself. Each of these goes from 0 to 1: `waving`,
     * `arms` (up and strong) with `squeeze`, `giving` (hands out over the
     * thali), `clap` with `beat` (how near her hands are, 0 to 1), `glad`
     * (her eyes shut in a laugh).
     */
    pose({ t, waving = 0, arms: strong = 0, squeeze = 0, giving = 0, clap = 0, beat = 0, glad = 0 }) {
      const breath = Math.sin(t * 1.9), sway = Math.sin(t * 0.63);
      body.position.y = 0.006 * u * breath + 0.02 * u * squeeze * strong + 0.07 * u * clap * beat;
      body.rotation.z = 0.014 * sway;
      head.rotation.set(0.2 * giving + 0.06 * clap - 0.05 * strong, 0.07 * Math.sin(t * 0.41) * (1 - strong) * (1 - clap), 0.05 * Math.sin(t * 0.83) + 0.09 * waving);
      // Her eyes: shut in a laugh when she is glad, and a blink now and then.
      const laughing = glad > 0.5;
      const blink = (t % 3.4) > 3.26 ? 0.12 : 1;
      open.visible = !laughing;
      happy.visible = laughing;
      open.scale.y = blink;
      open.position.y = 0.1 * r * (1 - blink);
      middles.position.set(0.02 * r * Math.sin(t * 0.41) * (1 - giving), -0.045 * r * giving, 0);
      mouth.scale.setScalar(1 + 0.16 * glad);

      for (const { s, shoulder, elbow, muscle } of arms) {
        const right = s > 0 ? 1 : 0;
        // At rest: a little out from her sides.
        let out = 0.2 + 0.02 * breath, fore = 0, bend = 0.12, in1 = 0;
        // Waving: one arm up and out, the forearm going to and fro.
        out += right * waving * 2.25;
        bend += right * waving * (0.35 + 0.34 * Math.sin(t * 8.5));
        // Strong: the arm level, the forearm folded up beside her head.
        out += strong * 1.32;
        bend += strong * (1.82 + 0.3 * squeeze);
        // Giving: both arms out in front of her, over the thali.
        fore += giving * 1.3;
        out += giving * 0.22;
        in1 += giving * 0.25;
        // Clapping: both arms out in front of her chest, the forearms folding in until her hands meet.
        fore += clap * 1.62;
        out -= clap * 0.35;
        in1 += clap * (0.2 + 0.4 * beat);
        const quiet = 1 - Math.max(giving, clap);
        shoulder.rotation.set(-fore, 0, s * out);
        elbow.rotation.set(-0.35 * giving, 0, s * (bend * quiet - in1));
        const pump = smooth(strong) * (0.25 + 0.75 * squeeze);
        muscle.scale.set(0.6 + 0.75 * pump, 0.9 + 0.3 * pump, 0.6 + 0.6 * pump);
      }
    },
    /** Where the hand of one arm is (`s` 1 or -1), in the set. */
    fist(s, set, out) {
      root.updateWorldMatrix(true, true);
      arms.find((arm) => arm.s === s).hand.getWorldPosition(world);
      return set.worldToLocal(out.copy(world));
    },
    free() {
      root.removeFromParent();
      root.traverse((object) => { if (object.isMesh) object.geometry.dispose(); });
    },
  };
}

/** How hard the arms are squeezed, `since` seconds after they went up: once every second and a half, and at rest between. */
const squeezed = (since) => (since <= 0 ? 0 : Math.max(0, Math.sin((since * TAU) / 1.5)) ** 2);

/* ------------------------------------------------------------ the foods -- */

/**
 * A glass of milk, `high` metres to its rim: a clear glass with a thick foot,
 * white milk in it nearly to the top, and a line of light down its side. No
 * straw and no band: it was read as a paper cup of cold drink.
 */
function milkGlass(high) {
  const h = high;
  /** How wide the glass is at each height: narrower at its foot. */
  const wide = (y) => 0.2 + 0.075 * y;
  const full = 0.8, wall = 0.022, foot = 0.07;
  const milk = [[0, foot], [wide(foot) - wall, foot], [wide(full) - wall, full]].map(([a, b]) => [a * h, b * h]);
  const group = new THREE.Group();
  // The milk gives a little light of its own: behind glass, lit only by the room, it was grey.
  const white = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, emissive: '#ffffff', emissiveIntensity: 0.3, side: THREE.DoubleSide });
  group.add(made([
    { ...pot(milk, 0, 0, 0, MILK.milk, {}, 40), shade: [0.95, 1.02] },
    // The top of the milk: seen from a little above.
    { geometry: new THREE.CircleGeometry((wide(full) - wall) * h, 40), matrix: place(0, full * h, 0, { rx: -Math.PI / 2 }), color: MILK.top },
  ], white));

  // The glass itself: seen through, with a thick foot and a rim that are not.
  const shell = [[0, 0], [wide(0) * 0.97, 0], [wide(0), 0.02], [wide(1), 1]].map(([a, b]) => new THREE.Vector2(a * h, b * h));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(shell, 40), new THREE.MeshStandardMaterial({ color: MILK.glass, transparent: true, opacity: 0.24, roughness: 0.12, metalness: 0, depthWrite: false, side: THREE.DoubleSide }));
  glass.userData.castShadow = false;
  glass.userData.receiveShadow = false;
  glass.renderOrder = 2;
  const solid = new THREE.MeshStandardMaterial({ color: MILK.rim, roughness: 0.2, metalness: 0, transparent: true, opacity: 0.8 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(wide(1) * h, 0.016 * h, 8, 44), solid);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = h;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(wide(foot) * h, wide(0) * 0.97 * h, foot * h, 40), solid);
  base.position.y = (foot * h) / 2;
  // The line of light down the side of a glass.
  const shine = new THREE.Mesh(new THREE.LatheGeometry([[wide(0.1) + 0.004, 0.1], [wide(0.92) + 0.004, 0.92]].map(([a, b]) => new THREE.Vector2(a * h, b * h)), 3, 0.62, 0.2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  shine.renderOrder = 3;
  for (const part of [rim, base, shine]) { part.userData.castShadow = false; part.userData.receiveShadow = false; }
  group.add(glass, rim, base, shine);
  return group;
}

/**
 * A carrot, `long` metres from its tip to the end of its leaves: lying on
 * the table at a slant, its fat end held up a little by the leaves under it.
 * It was a carrot standing on its tip, which no carrot does.
 */
function carrot(long) {
  const R = 0.15, parts = [];
  // The root, from its tip (nought) to its shoulder (one).
  const root = [[0, 0], [0.012, 0.012]];
  for (const t of [0.05, 0.1, 0.17, 0.26, 0.36, 0.47, 0.58, 0.69, 0.8, 0.9]) root.push([R * t ** 0.6, t]);
  root.push([R * 0.97, 0.955], [R * 0.78, 0.99], [R * 0.4, 1.005], [0, 1.005]);
  parts.push({ ...pot(root, 0, 0, 0, CARROT.root, {}, 28), shade: [0.88, 1.06] });
  // The small lines across a carrot's skin.
  [0.22, 0.31, 0.4, 0.5, 0.6, 0.7, 0.8, 0.88].forEach((t, i) => {
    const r = R * t ** 0.6 * 1.012;
    parts.push({ geometry: new THREE.LatheGeometry([new THREE.Vector2(r, t - 0.007), new THREE.Vector2(r, t + 0.007)], 10, i * 2.4 + 0.6, 1.1 + 0.9 * whim(i, 5)), matrix: place(0, 0, 0), color: CARROT.line });
  });

  // The leaves: stalks fanning out of the top, with small leaves down both sides of each.
  const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), side = new THREE.Vector3(), flat = new THREE.Vector3(), lean = new THREE.Vector3();
  const at = new THREE.Vector3(), basis = new THREE.Matrix4(), size = new THREE.Vector3();
  const stalks = 11;
  for (let i = 0; i < stalks; i += 1) {
    const out = i === 0 ? 0.04 : 0.2 + 0.34 * whim(i, 1), round = (i / (stalks - 1)) * TAU + whim(i, 2);
    dir.set(Math.sin(out) * Math.cos(round), Math.cos(out), Math.sin(out) * Math.sin(round)).normalize();
    const length = 0.5 + 0.24 * whim(i, 3);
    const foot = [dir.x * 0.02, 0.99, dir.z * 0.02], tip = [dir.x * length, 0.99 + dir.y * length, dir.z * length];
    parts.push(rod(foot, tip, 0.011, CARROT.stem, 5));
    side.crossVectors(dir, Math.abs(dir.y) > 0.98 ? new THREE.Vector3(1, 0, 0) : up).normalize();
    flat.crossVectors(dir, side).normalize();
    const pairs = 6;
    for (let k = 0; k <= pairs; k += 1) {
      const along = 0.3 + (0.7 * k) / pairs, grown = 1 - 0.45 * (k / pairs);
      for (const s of k === pairs ? [0] : [-1, 1]) {
        // A leaf points out from the stalk and on towards its end; the last one straight on.
        lean.copy(dir).multiplyScalar(s ? 0.62 : 1).addScaledVector(side, s * 0.78).normalize();
        at.set(dir.x * length * along, 0.99 + dir.y * length * along, dir.z * length * along).addScaledVector(lean, 0.072 * grown);
        const third = new THREE.Vector3().crossVectors(lean, flat).normalize();
        basis.makeBasis(lean, flat, third);
        basis.scale(size.set(0.092 * grown, 0.013, 0.044 * grown));
        basis.setPosition(at);
        parts.push({ geometry: new THREE.SphereGeometry(1, 7, 5), matrix: basis.clone(), color: CARROT.leaf[(i + k + (s > 0 ? 1 : 0)) % 3], shade: [0.82, 1.1] });
      }
    }
  }

  const geometry = mergeParts(parts);
  // Laid down: its top end to the child's right and a little away from them, and up off the table by the leaves under it.
  geometry.applyMatrix4(place(0, 0, 0, { rz: -(Math.PI / 2 - 0.26), ry: 0 }));
  geometry.applyMatrix4(place(0, 0, 0, { ry: 0.3 }));
  return fitted(geometry, long, glazed());
}

/** A drawn thing stood on nought: its middle over it, its foot on it, `long` metres across. */
function fitted(geometry, long, material, along = 'x') {
  geometry.computeBoundingBox();
  const b = geometry.boundingBox;
  const k = long / (b.max[along] - b.min[along]);
  geometry.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  geometry.scale(k, k, k);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.castShadow = true;
  return mesh;
}

/** A katori of dal, `across` metres from lip to lip. */
function dalBowl(across) {
  const r = across / 2.08;
  const { bowl, food } = katori(r, 0, 0, 0, dalFood);
  const group = new THREE.Group();
  group.add(made(bowl, steel()), made(food, glazed()));
  return group;
}

/**
 * A packet of chips, `high` metres to the top of the chips: a fat red pillow
 * of a bag, pinched shut at the bottom and torn open at the top, with golden
 * chips standing out of it; a yellow sun on its front, and one big chip on
 * the sun. No name on it: it is any packet.
 */
function chips(high) {
  const h = high, w = 0.72 * h, parts = [];
  const a = 0.47 * w, b = 0.36 * h, c = 0.13 * h, mid = 0.42 * h;
  // The bag: a ball pulled square, so that it is a pillow and not an egg.
  const bag = new THREE.SphereGeometry(1, 28, 20);
  const p = bag.getAttribute('position');
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i), y = p.getY(i);
    p.setXYZ(i, Math.sign(x) * Math.abs(x) ** 0.55, Math.sign(y) * Math.abs(y) ** 0.55, p.getZ(i));
  }
  bag.computeVertexNormals();
  parts.push({ geometry: bag, matrix: place(0, mid, 0, { sx: a, sy: b, sz: c }), color: CHIPS.bag, shade: [0.8, 1.05] });
  /** How far forward the front of the bag is at a place on it. */
  const frontAt = (x, y) => c * Math.sqrt(Math.max(0, 1 - Math.abs(x / a) ** (2 / 0.55) - Math.abs((y - mid) / b) ** (2 / 0.55)));
  // Pinched shut at the bottom, with a saw's edge; and the torn edge of its open top.
  const foot = mid - b - 0.025 * h;
  parts.push({ geometry: new THREE.BoxGeometry(0.86 * w, 0.075 * h, 0.014 * h), matrix: place(0, foot, 0), color: CHIPS.dark });
  for (let i = 0; i < 11; i += 1) parts.push({ geometry: new THREE.BoxGeometry(0.055 * w, 0.055 * w, 0.014 * h), matrix: place((i - 5) * 0.078 * w, foot - 0.038 * h, 0, { rz: Math.PI / 4 }), color: CHIPS.dark });
  const lip = mid + b - 0.015 * h;
  parts.push({ geometry: new THREE.CylinderGeometry(0.43 * w, 0.4 * w, 0.06 * h, 24, 1, true), matrix: place(0, lip, 0, { sz: 0.3 }), color: CHIPS.dark });

  // The chips standing out of the top: each a thin golden round, bent a little, with its ridges.
  const chip = (r, x, y, z, turn, tip, color) => {
    const round = new THREE.SphereGeometry(r, 16, 10);
    const q = round.getAttribute('position');
    // Bent like a saddle, as a chip is.
    for (let i = 0; i < q.count; i += 1) q.setZ(i, q.getZ(i) * 0.09 + (0.22 * (q.getX(i) ** 2 - q.getY(i) ** 2)) / r);
    round.computeVertexNormals();
    parts.push({ geometry: round, matrix: place(x, y, z, { sy: 0.8, rz: turn, rx: tip }), color, shade: [0.86, 1.06] });
    for (const off of [-0.4, 0, 0.4]) parts.push({ geometry: new THREE.BoxGeometry(r * 1.3 * (1 - Math.abs(off) * 0.5), r * 0.07, r * 0.05), matrix: place(x - Math.sin(turn) * off * r * 0.8, y + Math.cos(turn) * off * r * 0.8, z + r * 0.1, { rz: turn, rx: tip }), color: CHIPS.line });
  };
  [[-0.27, 0.01, -0.02, 0.6, CHIPS.chipDark], [0.28, 0.0, -0.02, -0.5, CHIPS.chipDark], [-0.1, 0.085, 0.0, 0.2, CHIPS.chip], [0.13, 0.075, 0.01, -0.25, CHIPS.chip], [0.01, 0.0, 0.03, 0.05, CHIPS.chip]].forEach(([x, y, z, turn, color]) => {
    chip(0.2 * w, x * w, lip + 0.085 * h + y * h, z * h, turn, -0.12, color);
  });

  // The sun on the front, and one big chip on it.
  const sun = 0.3 * w, sy = mid - 0.03 * h, z = frontAt(0, sy) + 0.004 * h;
  parts.push({ geometry: new THREE.CircleGeometry(sun, 36), matrix: place(0, sy, z), color: CHIPS.sun });
  for (let i = 0; i < 12; i += 1) {
    const turn = (i / 12) * TAU;
    parts.push({ geometry: new THREE.CircleGeometry(0.065 * w, 3), matrix: place(Math.cos(turn) * sun * 1.13, sy + Math.sin(turn) * sun * 1.13, z - 0.002 * h, { rz: turn }), color: CHIPS.sun });
  }
  parts.push({ geometry: new THREE.CircleGeometry(0.2 * w, 24), matrix: place(0, sy, z + 0.004 * h, { sy: 0.74, rz: 0.35 }), color: CHIPS.chipDark });
  for (const off of [-0.07, 0, 0.07]) parts.push({ geometry: new THREE.PlaneGeometry(0.26 * w * (1 - Math.abs(off) * 3), 0.022 * w), matrix: place(-Math.sin(0.35) * off * w, sy + Math.cos(0.35) * off * w, z + 0.006 * h, { rz: 0.35 }), color: CHIPS.line });

  const mesh = new THREE.Mesh(mergeParts(parts), glazed());
  // Leaning back a little and turned a little, as a packet stands.
  mesh.rotation.set(-0.08, 0.16, 0);
  mesh.position.set(0, 0.045 * h, 0);
  mesh.userData.castShadow = true;
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}

/**
 * A bottle of cola, `high` metres tall: dark and fizzy, with a red band and
 * a red cap, and no name on it.
 */
function cola(high) {
  const h = high;
  const k = (pairs) => pairs.map(([a, b]) => [a * h, b * h]);
  const shape = [[0, 0], [0.135, 0], [0.158, 0.02], [0.168, 0.08], [0.158, 0.2], [0.14, 0.32], [0.15, 0.42], [0.17, 0.54], [0.168, 0.62], [0.135, 0.7]];
  const neck = [[0.135, 0.7], [0.085, 0.79], [0.06, 0.86], [0.058, 0.925]];
  const parts = [
    { ...pot(k(shape), 0, 0, 0, COLA.drink, {}, 36), shade: [0.85, 1.2] },
    pot(k(neck), 0, 0, 0, COLA.glass, {}, 36),
    // The band round its middle: red, with one white wave of a line.
    pot(k([[0.154, 0.4], [0.174, 0.54], [0.172, 0.6]]), 0, 0, 0, COLA.red, {}, 36),
    pot(k([[0.166, 0.485], [0.174, 0.52]]), 0, 0, 0, COLA.white, {}, 36),
    // The cap, with its ridges.
    { geometry: new THREE.CylinderGeometry(0.072 * h, 0.076 * h, 0.075 * h, 20), matrix: place(0, 0.9625 * h, 0), color: COLA.red },
  ];
  // The fizz: small pale bubbles going up the front of it.
  for (let i = 0; i < 9; i += 1) {
    const y = i < 6 ? 0.08 + 0.05 * i + 0.02 * whim(i, 71) : 0.64 + 0.02 * (i - 6), turn = (whim(i, 73) - 0.5) * 1.5 + 0.2;
    const r = (i < 6 ? [0.165, 0.16, 0.152, 0.146, 0.141, 0.146][i] : 0.155 - 0.012 * (i - 6)) * h;
    parts.push(ball((0.012 + 0.008 * whim(i, 79)) * h, Math.sin(turn) * r, y * h, Math.cos(turn) * r, COLA.fizz, {}, 8, 6));
  }
  const group = new THREE.Group();
  group.add(made(parts, glazed()));
  // The light on the glass of it: a paler stripe down one side.
  const shine = new THREE.Mesh(new THREE.LatheGeometry([[0.171, 0.08], [0.161, 0.2], [0.143, 0.32], [0.153, 0.39]].map(([a, b]) => new THREE.Vector2(a * h, b * h)), 3, 0.55, 0.22), new THREE.MeshBasicMaterial({ color: COLA.light, toneMapped: false, side: THREE.DoubleSide }));
  shine.userData.castShadow = false;
  group.add(shine);
  return group;
}

/**
 * A tomato, `across` metres wide: round and a little flat, with the soft
 * bumps a tomato has round its top, and a green star of leaves and a stalk.
 */
function tomato(across) {
  const r = across / 2;
  const body = new THREE.SphereGeometry(1, 40, 28);
  const p = body.getAttribute('position');
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const round = Math.atan2(z, x), side = Math.sqrt(x * x + z * z);
    // Five soft bumps, most of all near the top; and a dip where the stalk is.
    const bump = 1 + 0.045 * Math.cos(5 * round) * side * (0.5 + 0.5 * Math.max(0, y));
    const dip = y > 0 ? 0.16 * Math.max(0, 1 - side / 0.5) ** 2 : 0;
    p.setXYZ(i, x * bump, y * 0.8 - dip, z * bump);
  }
  body.computeVertexNormals();
  const parts = [{ geometry: body, matrix: place(0, 0.8 * r, 0, { sx: r, sy: r, sz: r }), color: TOMATO.red, shade: [0.84, 1.08] }];
  const top = (0.8 + 0.8 - 0.14) * r;
  for (let i = 0; i < 5; i += 1) {
    const round = (i / 5) * TAU + 0.3;
    parts.push({ ...ball(0.24 * r, Math.cos(round) * 0.2 * r, top + 0.04 * r, Math.sin(round) * 0.2 * r, TOMATO.leaf, { sy: 0.16, sz: 0.36, ry: -round, rz: 0.28 }, 10, 6), shade: [0.85, 1.1] });
  }
  parts.push(rod([0, top, 0], [0.03 * r, top + 0.2 * r, 0.02 * r], 0.035 * r, TOMATO.stalk, 6));
  const mesh = new THREE.Mesh(mergeParts(parts), glazed());
  mesh.userData.castShadow = true;
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}

const DRAWN = { milk: milkGlass, carrot, dal: dalBowl, chips, cola, tomato };

AFRAME.registerComponent('fooddrawn', {
  schema: {
    what: { type: 'string', default: 'milk', oneOf: Object.keys(DRAWN) },
    /** Metres: a glass to its rim, a carrot from its tip to the end of its leaves, a katori or a tomato across, a packet or a bottle from foot to top. */
    size: { type: 'number', default: 0.5 },
  },

  init() {
    this.el.setObject3D('mesh', (DRAWN[this.data.what] ?? milkGlass)(this.data.size));
  },

  remove() {
    const shared = [glazed(), steel(), flatMaterial()];
    this.el.getObject3D('mesh')?.traverse((object) => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      if (!shared.includes(object.material)) object.material.dispose();
    });
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------ set -- */

const hand = new THREE.Vector3();
const turned = new THREE.Euler(0, 0, 0, 'YXZ');
const DEG = Math.PI / 180;

/** How long a touched thing hops and waits where it stands before it flies, and how long the flight is. */
const OWN = { hop: 0.5, wait: 1.1, flies: 0.85, soon: 1.6, settle: 1.2 };

AFRAME.registerComponent('foodtable', {
  schema: {
    /** The table: how high its top is, where its front and back edges are (z), and how wide it is. */
    top: { type: 'number', default: 0.66 },
    near: { type: 'number', default: -1 },
    far: { type: 'number', default: -2.75 },
    wide: { type: 'number', default: 3.7 },
    /** The bench: where its front is (z), how high it is over the table, how wide. */
    bench: { type: 'array', default: [-1.9, 0.4, 3.5] },
    /** The mat under the thali: where its near and far edges are (z) and how wide it is. None if empty. */
    mat: { type: 'array', default: [] },
    /** The thali: where its front edge touches the table (x z), how big it is from its middle, how many degrees it leans back. */
    thali: { type: 'array', default: [0, -1.1, 0.44, 30] },
    /** What is always on the thali, each as x z (the thali's own: right, and towards the child) and how big from its middle. */
    rice: { type: 'array', default: [0, -0.21, 0.11] },
    sabzi: { type: 'array', default: [0.22, -0.13, 0.1] },
    roti: { type: 'array', default: [-0.17, 0.17, 0.13] },
    /** The light on the wall: its middle (x y z), how big and how strong. */
    glow: { type: 'array', default: [] },
    /** The girl: where she stands (x z), how big her head is from its middle, and how far under the floor her feet are (she is seen from the chest up). */
    child: { type: 'array', default: [0, -3.05, 0.46, 0.42] },
    /** The step on which she says hello, the last step (she shows her arms at its end), and the second of a question at which she comes up. */
    hello: { type: 'int', default: 1 },
    cheer: { type: 'int', default: 4 },
    cheerAt: { type: 'number', default: 9.6 },
    /** The seconds of the hello step at which she waves, shows her arms, and holds her hands out over the thali: from, to. */
    waves: { type: 'array', default: [0.15, 1.8] },
    shows: { type: 'array', default: [2.1, 5.0] },
    gives: { type: 'array', default: [5.4, 8.3] },
    /** The things that are not healthy (their ids), the second of their step they go pale, and how much of their colour they keep. */
    treats: { type: 'array', default: [] },
    dimAt: { type: 'number', default: 8.1 },
    dimTo: { type: 'number', default: 0.55 },
    /**
     * The light behind each healthy thing, eight numbers each: its step, its
     * id, where its middle is (x y z), how big, and the seconds of the step
     * at which the answer is shown and at which it leaves for the thali.
     */
    halos: { type: 'array', default: [] },
    /** The second of a question at which the healthy things leave for the thali: a name the child's touch put up is taken down then. */
    leaveAt: { type: 'number', default: 8.5 },
  },

  init() {
    const d = this.data;
    this.root = new THREE.Group();
    if (d.glow.length === 5) this.root.add(glow(d.glow.map(Number)));
    this.root.add(table(d), bench(d, d.bench.map(Number)));
    if (d.mat.length === 3) this.root.add(mat(d.top, d.mat.map(Number)));

    // The thali, leaning back on the bench: its front edge on the table.
    const [tx, tz, tr, lean] = d.thali.map(Number);
    const dish = thali(tr, { rice: d.rice.map(Number), sabzi: d.sabzi.map(Number), roti: d.roti.map(Number) });
    dish.rotation.x = lean * DEG;
    dish.position.set(tx, d.top + tr * Math.sin(lean * DEG) + 0.004, tz - tr * Math.cos(lean * DEG));
    this.root.add(dish);

    this.stars = [twinkle('#ffd23f'), twinkle('#ffd23f'), twinkle('#ff9a3c'), twinkle('#ff9a3c')];
    this.halo = [halo(), halo()];
    this.root.add(...this.stars, ...this.halo);

    const [, , r] = d.child.map(Number);
    this.who = girl(r);
    this.who.mesh.visible = false;
    this.root.add(this.who.mesh);
    this.el.setObject3D('set', this.root);

    /** The lights, by step: [{ id, at, size, shown, flies }]. */
    this.lights = new Map();
    for (let i = 0; i + 7 < d.halos.length; i += 8) {
      const [step, id, x, y, z, size, shown, flies] = d.halos.slice(i, i + 8);
      if (!this.lights.has(Number(step))) this.lights.set(Number(step), []);
      this.lights.get(Number(step)).push({ id, at: [Number(x), Number(y), Number(z)], size: Number(size), shown: Number(shown), flies: Number(flies) });
    }

    /** The paint of each paled thing as it was. */
    this.painted = new WeakMap();
    /** What this child has touched on this step: the healthy things (and when), and the thing that is not (and when). */
    this.picked = new Map();
    this.nope = new Map();
    /** The name cards that belong to a thing this child has touched. */
    this.named = new WeakSet();
    this.at = { step: -1, t: 0 };

    /** The things of the lesson that a touch is listened for on, and what is listening. */
    this.heard = new Map();
    this.waiting = [...d.treats, ...[...this.lights.values()].flat().map((light) => light.id)];
  },

  /**
   * Listen for a touch on each healthy thing and each thing that is not. The
   * touch is told to the thing itself and goes no further up (tap-target.js),
   * so it is listened for there; and a thing may be made after this set is.
   */
  listen() {
    this.waiting = this.waiting.filter((id) => {
      const el = document.getElementById(id);
      if (!el) return true;
      const hear = () => this.touched(el);
      el.addEventListener('click', hear);
      this.heard.set(el, hear);
      return false;
    });
  },

  /** The girl: there on the hello step, and up from behind the bench when a question has been answered. */
  child(step, t) {
    const who = this.who;
    const d = this.data;
    const [x, z, head, sunk = 0] = d.child.map(Number);
    const hello = step === d.hello;
    const up = hello ? 1 : step > d.hello && step <= d.cheer ? smooth((t - d.cheerAt) / 0.6) : 0;
    who.mesh.visible = up > 0.001;
    for (const star of this.stars) star.visible = false;
    if (!who.mesh.visible) return;

    let waving = 0, arms = 0, since = 0, giving = 0, clap = 0, beat = 0, glad = 0;
    if (hello) {
      const [w0, w1] = d.waves.map(Number), [s0, s1] = d.shows.map(Number), [g0, g1] = d.gives.map(Number);
      waving = during(t, w0, w1, 0.35);
      arms = during(t, s0, s1, 0.45); since = t - s0 - 0.45;
      giving = during(t, g0, g1, 0.5);
      glad = arms;
    } else if (step === d.cheer) {
      arms = smooth((t - d.cheerAt - 0.7) / 0.45); since = t - d.cheerAt - 1.15;
      glad = arms;
    } else {
      clap = smooth((t - d.cheerAt - 0.45) / 0.35);
      beat = Math.max(0, Math.sin((t - d.cheerAt - 0.8) * TAU * 2.2)) ** 2;
      glad = clap;
    }
    const squeeze = squeezed(since);
    // She comes up with a little spring.
    this.tall = head / 0.4;
    who.mesh.position.set(x, -sunk - (1 - up) * 1.5 * this.tall + 0.05 * Math.sin(up * Math.PI) * (hello ? 0 : 1), z);
    who.pose({ t, waving, arms, squeeze, giving, clap, beat, glad });

    // A twinkle beside each fist as the arms are squeezed: two stars a side, one a little after the other.
    if (arms <= 0.6) return;
    const size = this.tall * 2.2;
    this.stars.forEach((star, i) => {
      const s = i % 2 ? -1 : 1, late = i > 1 ? 0.22 : 0;
      const shine = (0.4 + 0.6 * squeezed(since - late)) * smooth((arms - 0.6) / 0.4);
      if (shine < 0.02) return;
      who.fist(s, this.el.object3D, hand);
      const out = i > 1 ? 0.2 : 0.09, high = i > 1 ? 0.02 : 0.13;
      star.position.set(hand.x + s * out * size, hand.y + high * size, hand.z + 0.05);
      star.scale.setScalar(size * (i > 1 ? 0.085 : 0.14) * (0.55 + 0.45 * shine));
      star.material.opacity = shine;
      star.visible = true;
    });
  },

  /** The thing that is not healthy goes pale once the answer has been shown: less of its own colour, and more of the wall's. */
  dull(t) {
    const d = this.data;
    const gone = smooth((t - d.dimAt) / 0.7);
    const keep = 1 - (1 - d.dimTo) * gone;
    for (const id of d.treats) {
      const el = document.getElementById(id);
      const model = el?.getObject3D('mesh');
      if (!model || !el.object3D.visible) continue;
      let paints = this.painted.get(model);
      if (!paints) {
        paints = [];
        model.traverse((object) => {
          if (!object.isMesh || !object.material?.color) return;
          // Its own paint, so the same thing shown elsewhere keeps its colour.
          object.material = object.material.clone();
          paints.push({ material: object.material, as: object.material.color.clone() });
        });
        this.painted.set(model, paints);
      }
      for (const { material, as } of paints) {
        material.color.copy(as).multiplyScalar(keep);
        material.emissive?.set('#fff1d6').multiplyScalar(0.55 * gone);
      }
    }
  },

  /** A thing of the lesson was touched. */
  touched(el) {
    const stage = this.el.parentNode;
    const step = stepNumber(), t = stepSeconds();
    if (step === this.data.hello) return;
    let right = [];
    try { right = JSON.parse(stage.dataset.answer || '[]'); } catch (error) { right = []; }
    if (right.includes(el.id)) {
      if (this.picked.has(el.id)) return;
      const light = (this.lights.get(step) ?? []).find((one) => one.id === el.id);
      const path = el.components.perform?.score?.path;
      // Too near the moment the class is shown the answer: that will do it.
      if (!light || !path || t > light.flies - OWN.soon) return;
      const from = path[0], to = path[path.length - 1];
      this.picked.set(el.id, { el, at: t, t0: Math.max(t, OWN.settle), from, to, landed: light.flies + 1.05, done: false, cards: null });
    } else if (this.data.treats.includes(el.id)) {
      this.nope.set(el.id, { el, t0: t });
    }
  },

  /** Give a thing back to its own part, as it was. */
  release(pick) {
    const mesh = pick.el.getObject3D('mesh');
    if (mesh) mesh.rotation.set(0, 0, 0);
    const part = pick.el.components.perform;
    if (part && !part.isPlaying && pick.el.isPlaying) part.play();
    pick.done = true;
  },

  /** What this child's own touches have set going. */
  own(step, t) {
    // A new step, or the step begun again: nothing has been touched.
    if (step !== this.at.step || t < this.at.t - 0.5) {
      for (const pick of this.picked.values()) this.release(pick);
      for (const { el } of this.nope.values()) el.getObject3D('mesh')?.rotation.set(0, 0, 0);
      this.picked.clear();
      this.nope.clear();
    }
    this.at.step = step; this.at.t = t;

    for (const pick of this.picked.values()) {
      if (pick.done) continue;
      const { el, t0, from, to } = pick;
      // The class has caught up: its own part has it on the thali by now.
      if (t >= pick.landed || !el.object3D.visible) { this.release(pick); continue; }
      const part = el.components.perform;
      if (!part) continue;
      if (part.isPlaying) part.pause();
      // Its name has come up (the lesson puts it up at the touch): the cards that are no other thing's are its own.
      if (!pick.cards && t > pick.at + 0.06) {
        pick.cards = [...this.el.parentNode.querySelectorAll('.name-label')].filter((card) => !this.named.has(card));
        for (const card of pick.cards) this.named.add(card);
      }
      const since = t - t0;
      if (since < 0) continue;
      const o = el.object3D;
      // A happy hop where it stands, then off to the thali, getting smaller as it goes.
      const hop = clamp01(since / OWN.hop), fly = smooth((since - OWN.wait) / OWN.flies), air = clamp01((since - OWN.wait) / OWN.flies);
      o.position.set(mix(from.at[0], to.at[0], fly), mix(from.at[1], to.at[1], fly) + 0.14 * 4 * hop * (1 - hop) + 0.45 * 4 * air * (1 - air), mix(from.at[2], to.at[2], fly));
      o.rotation.copy(turned.set(mix(from.pitch ?? 0, to.pitch ?? 0, fly) * DEG, mix(from.yaw ?? 0, to.yaw ?? 0, fly) * DEG, 0, 'YXZ'));
      o.scale.copy(part.whole).multiplyScalar(mix(from.size ?? 1, to.size ?? 1, fly));
      // It is leaving for the thali: its name would be left hanging over the place where it stood.
      if (since > OWN.wait && pick.cards && !pick.unnamed) { pick.unnamed = true; for (const card of pick.cards) card.object3D.visible = false; }
    }

    // The other healthy thing rocks from side to side: "me too".
    if (this.picked.size) {
      const first = Math.min(...[...this.picked.values()].map((pick) => pick.t0));
      for (const light of this.lights.get(step) ?? []) {
        if (this.picked.has(light.id)) continue;
        const mesh = document.getElementById(light.id)?.getObject3D('mesh');
        if (!mesh) continue;
        const beat = (t - first - 0.6) % 1.7;
        mesh.rotation.z = t < light.shown - 0.1 && beat > 0 && beat < 0.7 ? 0.1 * Math.sin((beat / 0.7) * TAU * 2) * Math.sin((beat / 0.7) * Math.PI) : 0;
      }
    }

    // The thing that is not healthy shakes a little, and is still again.
    for (const [id, { el, t0 }] of this.nope) {
      const mesh = el.getObject3D('mesh');
      const since = t - t0;
      if (!mesh || since > 0.7 || since < 0) { mesh?.rotation.set(0, 0, 0); this.nope.delete(id); continue; }
      mesh.rotation.y = 0.26 * Math.sin((since / 0.7) * TAU * 2.5) * (1 - since / 0.7);
    }
  },

  /** The golden light behind each healthy thing: when the class is shown the answer, or as soon as this child touches it. */
  shine(step, t) {
    const lights = this.lights.get(step) ?? [];
    this.halo.forEach((sprite, i) => {
      const light = lights[i];
      if (!light) { sprite.visible = false; return; }
      const pick = this.picked.get(light.id);
      const lit = pick ? during(t, pick.t0, pick.t0 + OWN.wait + 0.3, 0.3) : during(t, light.shown, light.flies + 0.3, 0.3);
      sprite.visible = lit > 0.01;
      if (!sprite.visible) return;
      const breathe = 1 + 0.05 * Math.sin(t * 5);
      sprite.position.set(...light.at);
      sprite.scale.set(light.size * breathe, light.size * breathe, 1);
      sprite.material.opacity = lit;
    });
  },

  /** Take down every name a touch has put up: the things have left for the thali. */
  unname() {
    for (const card of this.el.parentNode?.querySelectorAll('.name-label') ?? []) card.object3D.visible = false;
  },

  tick() {
    const step = stepNumber(), t = stepSeconds();
    if (this.waiting.length) this.listen();
    this.child(step, t);
    this.dull(t);
    this.own(step, t);
    this.shine(step, t);
    // The healthy things are leaving for the thali: a name would be left hanging over the place where one stood.
    if (step !== this.data.hello && t >= this.data.leaveAt) this.unname();
  },

  remove() {
    for (const [el, hear] of this.heard) el.removeEventListener('click', hear);
    for (const pick of this.picked.values()) this.release(pick);
    this.who.free();
    const shared = [flatMaterial(), glazed(), steel()];
    this.root.traverse((object) => {
      if (object.isSprite) { object.material.dispose(); return; }
      if (!object.isMesh) return;
      object.geometry.dispose();
      for (const material of [].concat(object.material)) {
        if (shared.includes(material)) continue;
        if (material.map && material.map !== woodMap) material.map.dispose();
        material.dispose();
      }
    });
    woodMap?.dispose(); glowMap?.dispose(); starMap?.dispose();
    woodMap = glowMap = starMap = null;
    this.el.removeObject3D('set');
  },
});
