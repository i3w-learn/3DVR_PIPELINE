/**
 * The people of the home safety lesson, and what they do on each step: a boy
 * of the child's own size, his mummy and his teddy (in a little yellow
 * helmet), in one warm corner of a home.
 *
 * Nothing is ever covered by a sign. Each danger is shown by what it is and
 * by what people do. The thing itself is big and in front, and it warns in
 * its own way: the iron gives off waves of heat, the plug point flashes, a
 * blade glints, and a warm light swells behind it. The boy comes in with his
 * hands behind his back and they stay there: a small child copies what is
 * seen, so no hand of his ever goes towards a danger. He stops well short,
 * looks, takes a step back and shakes his head: "no, not for me", to the
 * child. Then the grown-up does what a grown-up does, and that is the safe
 * way; and when it is done, the two of them smile. The teddy watches from
 * its little shelf, rocks from side to side at each danger and bobs when the
 * thing is done safely:
 *
 *   hello     the two wave; the teddy sits between them
 *   iron      mummy irons; heat rises; he keeps back, hands behind him
 *   socket    near the wall: one small flash at the plug point; he leaves
 *             it and goes back to his teddy on its stool
 *   knife     mummy takes the knife by its handle, slices a tomato with her
 *             head down to it, and lays the knife down on the board
 *   scissors  mummy puts the scissors away, in the pot on the high shelf
 *   medicine  not the sweet: mummy pours one small spoonful and holds it to
 *             his lips; he opens his mouth, and then he smiles
 *   balcony   the teddy wobbles on a chair by the railing; mummy pulls the
 *             chair away; the boy looks out with both feet on the floor
 *   wet       he comes running, stops, and goes round the shining floor in
 *             tiny slow steps, arms out, eyes on the floor
 *   bye       the teddy in his arms, her hand on his head, and she waves
 *
 * The things themselves (the board and iron, the knife, the scissors, the
 * bottle, the chair, the teddy, the mop and bucket) are models in the
 * lesson, each shown on its own step and moved from here when a hand has
 * hold of it. Everything else is drawn here: the window and its curtains,
 * the plant, the ceiling, the floor's boards, the low table and the blue
 * cloth on it, the tomato, the shelves, the sweet and the spoon, the plug
 * point and the wall it is on, the railing and the town below it, the wet
 * floor, the smiles, and the lights that say WHY: hot, electric, sharp, not
 * a sweet, high up, slippery.
 *
 * As in mannerslife.js, nothing here remembers anything: each frame every
 * figure is asked "it is second 3 of the step called `knife`, where are you
 * and what are you doing?", and the answer is a sum. So a paused lesson holds
 * still, a step gone back to starts again, and thirty headsets agree.
 *
 * Where everything stands is `safetyPlan` in safety-plan.js; `acts` is what
 * happens on each step, written into the place by tools/build/homesafety.js.
 */

import { block, box, drum, painted } from './habithome.js';
import { ACTS, safetyPlan } from './safety-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { clap, gaitOf, lookAt, stand, walk, wave } from './people-moves.js';
import { AT, grasp, graspAt, plant, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
const mix = (a, b, k) => a + (b - a) * k;
const rad = (deg) => (deg * Math.PI) / 180;
const TAU = Math.PI * 2;

/** The floor of the room is a hair above the ground (room.js): the people stand on it. */
const FLOOR = 0.01;
/** How long the dark of a turned page lasts, in milliseconds. */
const PAGE = 230;
/** How fast people walk, in metres a second; the boy runs in, and tiptoes round the wet floor. */
const PACE = { walk: 0.85, run: 2.1, careful: 0.3 };
/** Where the child's eyes are, for people to look at and things to face. */
const CHILD = new THREE.Vector3(0, 0.95, 0.2);
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
const ax = new THREE.Vector3(), ay = new THREE.Vector3(), az = new THREE.Vector3();
const basis = new THREE.Matrix4();

const WOOD = '#e3bb84', WOOD_MID = '#cf9d63', WOOD_DARK = '#b98a55', STEEL = '#dfe5ea';
/** The colour of a warning: warm, between orange and red. */
const WARN = '#ff6a1a';

/* ------------------------------------------------------------- things -- */

/** A mesh of one colour that throws no shadow. */
function plain(geometry, color, more = {}) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...more }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A mesh that gives its own light and is not shaded. */
function lit(geometry, color, more = {}) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false, ...more }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** Parts as one thing of matte colour. */
function made(parts, { casts = true, takes = true } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = takes;
  return mesh;
}

const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.05]) => ({ geometry: new THREE.SphereGeometry(r, 18, 12), matrix: place(x, y, z, turn), color, shade });

let glowMap = null, dayMap = null, townMap = null;

/** A soft round light, bright in the middle and gone at the edge. */
const glowPicture = () => (glowMap ??= painted(128, 128, (c) => {
  const soft = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  soft.addColorStop(0, 'rgba(255,255,255,1)'); soft.addColorStop(0.3, 'rgba(255,255,255,0.6)');
  soft.addColorStop(0.65, 'rgba(255,255,255,0.16)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = soft; c.fillRect(0, 0, 128, 128);
}));

/**
 * The warm light that swells behind a danger: a flat round of it, laid over
 * what is behind it in its own colour, so on a cream wall it is orange and
 * not white. It is flat, not a sprite that turns to the eye: it lies on a
 * wall or a board, and a turned sprite would cut into them.
 */
function halo(color = WARN) {
  const mesh = lit(new THREE.PlaneGeometry(1, 1), color, { map: glowPicture(), transparent: true, opacity: 0, depthWrite: false });
  mesh.visible = false;
  return mesh;
}

/**
 * A wall like the room's own, right across it and nearer: for the step that
 * is about a thing low on a wall. Its face is at z = 0 here; the band along
 * its foot stands a centimetre out, as the room's does.
 */
function wallOf({ width, height, wall, dado }) {
  const mesh = made([
    box(width, height, 0.1, 0, height / 2, -0.06, wall),
    box(width, 1.0, 0.1, 0, 0.5, -0.05, dado),
    box(width, 0.035, 0.03, 0, 1.012, 0.004, '#eec98f'),
    box(width, 0.1, 0.03, 0, 0.05, 0.008, '#c79a63'),
  ], { casts: false });
  mesh.visible = false;
  return mesh;
}

const cloud = (c, x, y, k) => {
  c.fillStyle = '#ffffff';
  for (const [dx, dy, r] of [[-24, 6, 16], [0, -4, 24], [26, 6, 17]]) { c.beginPath(); c.arc(x + dx * k, y + dy * k, r * k, 0, 7); c.fill(); }
  c.fillRect(x - 24 * k, y + 6 * k, 50 * k, 16 * k);
};

/** What is seen out of the window: sky, a cloud, a hill and one tree. */
const dayView = () => (dayMap ??= painted(256, 256, (c) => {
  const sky = c.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#8fcdf5'); sky.addColorStop(1, '#e6f6ff');
  c.fillStyle = sky; c.fillRect(0, 0, 256, 256);
  c.fillStyle = '#fff1b8'; c.beginPath(); c.arc(206, 50, 24, 0, 7); c.fill();
  cloud(c, 78, 66, 1);
  c.fillStyle = '#a5d982'; c.beginPath(); c.ellipse(120, 270, 210, 78, 0, 0, 7); c.fill();
  c.fillStyle = '#8a5a34'; c.fillRect(160, 150, 14, 62);
  c.fillStyle = '#4fae4a';
  for (const [x, y, r] of [[167, 128, 38], [140, 148, 26], [194, 148, 26]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  c.fillStyle = '#70c460'; c.beginPath(); c.arc(156, 116, 16, 0, 7); c.fill();
}));

/**
 * What is seen from the balcony: the sky, and far below it the town. The
 * line where the land meets the sky is `horizon` of the way up the picture
 * (from the bottom), as high as the child's own eyes, so every roof and
 * every tree is BELOW them: that is what high up looks like. The name hangs
 * in the middle of the sky, so the clouds keep to its two sides.
 */
const townView = (horizon) => (townMap ??= painted(2048, 1024, (c) => {
  c.scale(2, 2);
  const W = 1024, H = 512, line = H * (1 - horizon);
  const sky = c.createLinearGradient(0, 0, 0, line);
  sky.addColorStop(0, '#7fc4f3'); sky.addColorStop(1, '#e4f5ff');
  c.fillStyle = sky; c.fillRect(0, 0, W, line + 2);
  c.fillStyle = '#fff3c0'; c.beginPath(); c.arc(880, 96, 34, 0, 7); c.fill();
  cloud(c, 150, 120, 1.5); cloud(c, 300, 230, 1.0); cloud(c, 800, 215, 1.25);
  // Far hills on the line, then the land below, greener and nearer the lower it is.
  c.fillStyle = '#bfe0c2';
  for (const [x, r] of [[120, 150], [420, 190], [760, 170], [1000, 130]]) { c.beginPath(); c.ellipse(x, line + 6, r, 30, 0, Math.PI, 0); c.fill(); }
  const land = c.createLinearGradient(0, line, 0, H);
  land.addColorStop(0, '#c9e6b4'); land.addColorStop(1, '#8fc878');
  c.fillStyle = land; c.fillRect(0, line + 4, W, H - line);
  // A road winding away, and one small car on it.
  c.strokeStyle = '#e9e2d2'; c.lineWidth = 20; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-10, H - 50); c.bezierCurveTo(260, H - 120, 480, H - 30, 700, H - 105); c.bezierCurveTo(820, H - 140, 930, H - 110, 1040, H - 150); c.stroke();
  c.fillStyle = '#e2452f'; c.fillRect(560, H - 100, 30, 14); c.fillStyle = '#fbe9c9'; c.fillRect(566, H - 106, 16, 8);
  // Houses seen from above their roofs, small because they are far below.
  const house = (x, y, k, roof) => {
    c.fillStyle = '#fbeedd'; c.fillRect(x - 20 * k, y, 40 * k, 20 * k);
    c.fillStyle = roof; c.beginPath(); c.moveTo(x - 26 * k, y + 1); c.lineTo(x, y - 18 * k); c.lineTo(x + 26 * k, y + 1); c.fill();
    c.fillStyle = '#8a5a34'; c.fillRect(x - 4 * k, y + 8 * k, 8 * k, 12 * k);
  };
  house(90, line + 34, 0.7, '#e07a4f'); house(215, line + 22, 0.55, '#d8573f'); house(402, line + 40, 0.8, '#e9a04a');
  house(640, line + 26, 0.6, '#d8573f'); house(770, line + 46, 0.85, '#e07a4f'); house(940, line + 28, 0.6, '#e9a04a');
  // Round tree tops, bigger towards the bottom: the nearest are right under the balcony.
  const tree = (x, y, r) => {
    c.fillStyle = '#4fa24c'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = '#6cc060'; c.beginPath(); c.arc(x - r * 0.25, y - r * 0.3, r * 0.55, 0, 7); c.fill();
  };
  for (const [x, y, r] of [[150, line + 64, 17], [305, line + 78, 20], [520, line + 62, 16], [860, line + 80, 20], [700, line + 92, 15], [40, line + 96, 22], [985, line + 100, 22]]) tree(x, y, r);
  // The nearest tree tops stand right under the balcony: their crowns reach no higher than the rail.
  for (const [x, y, r] of [[70, H - 62, 50], [250, H - 48, 58], [470, H - 66, 46], [640, H - 44, 60], [830, H - 60, 52], [990, H - 50, 46]]) tree(x, y, r);
  // Two birds on the wing, no higher than the child's own eyes.
  c.strokeStyle = '#4a5560'; c.lineWidth = 2.6; c.lineCap = 'round';
  for (const [x, y, k] of [[352, line - 26, 1], [392, line - 12, 0.75], [700, line - 34, 0.9]]) {
    c.beginPath(); c.moveTo(x - 11 * k, y - 3 * k); c.quadraticCurveTo(x - 5 * k, y - 9 * k, x, y); c.quadraticCurveTo(x + 5 * k, y - 9 * k, x + 11 * k, y - 3 * k); c.stroke();
  }
}));

/** A flat picture that is not shaded: a view out of a window. */
function picture(map, w, h, x, y, z) {
  const mesh = lit(new THREE.PlaneGeometry(w, h), '#ffffff', { map });
  mesh.position.set(x, y, z);
  return mesh;
}

/** The window on the back wall (the wall's face is z = 0 here): the view, a white frame with a cross, and a sill. */
function windowOn({ x, y, wide: w, high: h }) {
  const group = new THREE.Group();
  const t = 0.055, color = '#ffffff';
  group.add(picture(dayView(), w, h, x, y, 0.014));
  group.add(made([
    box(w + 2 * t, t, 0.07, x, y + h / 2 + t / 2, 0.045, color), box(w + 2 * t, t, 0.07, x, y - h / 2 - t / 2, 0.045, color),
    box(t, h, 0.07, x - w / 2 - t / 2, y, 0.045, color), box(t, h, 0.07, x + w / 2 + t / 2, y, 0.045, color),
    box(0.035, h, 0.05, x, y, 0.04, color), box(w, 0.035, 0.05, x, y, 0.04, color),
    box(w + 0.26, 0.04, 0.13, x, y - h / 2 - t - 0.02, 0.07, color),
  ], { casts: false }));
  return group;
}

/** Two curtains, drawn back to the window's sides, on a wooden rod (the wall's face is z = 0 here). */
function curtainsOf({ x, y, wide: w, high: h }) {
  const CLOTH = '#f2a03d', FOLD = '#e58a26', top = y + h / 2 + 0.16, long = h + 0.42;
  const parts = [drum(0.016, 0.016, w + 0.62, x, top + 0.02, 0.1, '#9c6b43', { rz: Math.PI / 2 }, 10)];
  for (const side of [-1, 1]) {
    parts.push(ball(0.032, x + side * (w / 2 + 0.31), top + 0.02, 0.1, '#9c6b43'));
    // Each curtain is four folds of cloth, gathered in at a tie two thirds of the way down.
    for (let i = 0; i < 4; i += 1) {
      const at = x + side * (w / 2 + 0.2 - i * 0.075);
      parts.push(box(0.085, long, 0.05, at, top - long / 2, 0.085 + (i % 2) * 0.016, i % 2 ? FOLD : CLOTH));
    }
    parts.push(box(0.34, 0.05, 0.075, x + side * (w / 2 + 0.09), top - long * 0.64, 0.1, '#fff3c4'));
  }
  return made(parts, { casts: false });
}

/** The plant in the far corner: a clay pot, and long leaves fanning up and out of it. */
function plantOf() {
  const parts = [
    drum(0.2, 0.15, 0.32, 0, 0.16, 0, '#cf6b3c', {}, 20), drum(0.215, 0.215, 0.05, 0, 0.32, 0, '#b9592f', {}, 20), drum(0.18, 0.18, 0.02, 0, 0.345, 0, '#6b4a2f', {}, 16),
  ];
  // Each leaf: which way it leans, how far over, and how long it is.
  const leaves = [[0.2, 0.12, 0.74], [1.3, 0.55, 0.6], [-1.1, 0.5, 0.62], [2.5, 0.7, 0.5], [-2.4, 0.72, 0.5], [3.4, 0.4, 0.56], [0.7, 0.95, 0.42], [-0.3, 1.0, 0.4], [4.4, 1.05, 0.38]];
  for (const [i, [turn, over, long]] of leaves.entries()) {
    const matrix = new THREE.Matrix4().makeTranslation(0, 0.34, 0)
      .multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeRotationX(over))
      .multiply(new THREE.Matrix4().makeTranslation(0, long / 2, 0)).multiply(new THREE.Matrix4().makeScale(0.42, 1, 0.1));
    parts.push({ geometry: new THREE.SphereGeometry(long / 2, 12, 8), matrix, color: i % 2 ? '#62b356' : '#4a9a48', shade: [0.82, 1.08] });
  }
  return made(parts);
}

/** The floor's boards: thin dark lines running away from the child, and the skirting board along the foot of the back wall. */
function boardsOf({ width, depth, back }) {
  const parts = [box(width - 0.3, 0.09, 0.02, 0, 0.045, back + 0.02, '#c08f58')];
  for (let x = -width / 2 + 0.31; x < width / 2 - 0.2; x += 0.31) parts.push(box(0.012, 0.004, depth - 0.3, x, 0.003, back + (depth - 0.3) / 2 + 0.02, '#c4925c'));
  const mesh = made(parts, { casts: false });
  mesh.position.y = FLOOR;
  return mesh;
}

/** The room's ceiling: one light warm colour that is not shaded, a hair under the shell's own, which comes out grey. */
function ceilingOf({ width, depth, height, back, ceiling }) {
  const mesh = lit(new THREE.PlaneGeometry(width - 0.16, depth - 0.16), ceiling);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(0, height - 0.004, back + (depth - 0.16) / 2);
  return mesh;
}

/** The low table: a pale top on four legs. */
function tableOf({ x, z, wide, deep, top }) {
  const x0 = x - wide / 2, x1 = x + wide / 2, z0 = z - deep / 2, z1 = z + deep / 2;
  const parts = [block(x0, x1, top - 0.05, top, z0, z1, WOOD), block(x0 + 0.06, x1 - 0.06, top - 0.13, top - 0.05, z0 + 0.05, z1 - 0.05, WOOD_MID)];
  for (const lx of [x0 + 0.09, x1 - 0.09]) for (const lz of [z0 + 0.08, z1 - 0.08]) parts.push(box(0.075, top - 0.13, 0.075, lx, (top - 0.13) / 2, lz, WOOD_DARK));
  const mesh = made(parts);
  mesh.visible = false;
  return mesh;
}

/**
 * The blue cloth the knife and the scissors lie on, and the rest that tips
 * it up to the child. Its near edge is the hinge (0 0 0 here) and flat it
 * lies along -z; `userData.tip(lean)` tips it up by so many radians, the
 * rest standing under it, and folded right down the rest is gone and it is
 * a cloth lying on the table.
 */
function clothOf({ wide, long, thick }) {
  const group = new THREE.Group();
  const BLUE = '#3d7fd9', HEM = '#2c63b5';
  const hem = 0.028, up = thick / 2;
  const flap = made([
    box(wide, thick, long, 0, up, -long / 2, BLUE),
    box(wide, thick + 0.004, hem, 0, up, -hem / 2, HEM), box(wide, thick + 0.004, hem, 0, up, -long + hem / 2, HEM),
    box(hem, thick + 0.004, long, -wide / 2 + hem / 2, up, -long / 2, HEM), box(hem, thick + 0.004, long, wide / 2 - hem / 2, up, -long / 2, HEM),
  ], { casts: false });
  const rest = made([box(wide * 0.5, 1, 0.05, 0, 0.5, 0, WOOD_MID)], { casts: false });
  group.add(flap, rest);
  group.userData.tip = (lean) => {
    flap.rotation.x = lean;
    // The rest stands under the cloth three quarters of the way up it.
    const high = 0.75 * long * Math.sin(lean) - 0.012;
    rest.visible = high > 0.03;
    rest.scale.y = Math.max(0.001, high);
    rest.position.z = -0.75 * long * Math.cos(lean) - 0.03;
  };
  group.visible = false;
  return group;
}

/** The tomato on its own chopping board, `wide` by `deep`: whole, and (once it is cut) in two halves that show their insides. */
function tomatoOf({ r, wide, deep }) {
  const whole = new THREE.Group(), halves = new THREE.Group();
  const RED = '#e3412b', LEAF = '#4f9f3f';
  const leaves = [];
  for (let i = 0; i < 5; i += 1) { const turn = (i / 5) * TAU; leaves.push(box(r * 0.62, 0.012, r * 0.2, Math.cos(turn) * r * 0.3, r * 1.72, Math.sin(turn) * r * 0.3, LEAF, { ry: -turn })); }
  whole.add(made([ball(r, 0, r * 0.88, 0, RED, { sy: 0.88 }), ...leaves, drum(0.008, 0.01, 0.04, 0, r * 1.76, 0, LEAF, {}, 8)]));
  for (const s of [-1, 1]) {
    const half = new THREE.Group();
    const round = plain(new THREE.SphereGeometry(r, 18, 12, 0, Math.PI), RED, { roughness: 0.5 });
    round.rotation.y = Math.PI;
    round.userData.castShadow = true;
    const cut = lit(new THREE.CircleGeometry(r * 0.99, 28), '#f47f63');
    cut.position.z = 0.001;
    const heart = lit(new THREE.CircleGeometry(r * 0.72, 24), '#fbb49c');
    heart.position.z = 0.002;
    half.add(round, cut, heart);
    for (let i = 0; i < 6; i += 1) {
      const turn = (i / 6) * TAU, seed = lit(new THREE.CircleGeometry(r * 0.09, 10), '#fff0b8');
      seed.position.set(Math.cos(turn) * r * 0.42, Math.sin(turn) * r * 0.42, 0.003);
      seed.scale.set(0.7, 1.3, 1); seed.rotation.z = turn + Math.PI / 2;
      half.add(seed);
    }
    half.userData.side = s;
    halves.add(half);
  }
  const group = new THREE.Group();
  group.add(made([box(wide, 0.022, deep, 0, 0.011, 0, '#d9a868'), drum(0.016, 0.016, 0.024, wide / 2 - 0.04, 0.012, -deep / 2 + 0.04, WOOD_DARK, {}, 12)]), whole, halves);
  group.userData = { whole, halves };
  group.visible = false;
  return group;
}

/** The shelf high on the wall (the wall's face is z = 0 here): a plank on two brackets. */
function shelfOf({ x, y, wide, deep }) {
  const mesh = made([
    box(wide, 0.035, deep, x, y - 0.0175, deep / 2, WOOD),
    box(0.035, 0.16, deep * 0.8, x - wide / 2 + 0.12, y - 0.115, deep * 0.4, WOOD_DARK),
    box(0.035, 0.16, deep * 0.8, x + wide / 2 - 0.12, y - 0.115, deep * 0.4, WOOD_DARK),
    // The pot the scissors live in: open at the top, so it is a ring of wall and a floor.
    drum(0.11, 0.095, 0.03, x, y + 0.015, 0.12, '#2f8fb8', {}, 20),
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => box(0.072, 0.22, 0.014, x + Math.sin((i / 10) * TAU) * 0.106, y + 0.14, 0.12 + Math.cos((i / 10) * TAU) * 0.106, i % 2 ? '#3aa3cf' : '#2f8fb8', { ry: (i / 10) * TAU })),
  ]);
  mesh.visible = false;
  return mesh;
}

/** One wrapped sweet, many times life size: a bright body and the two twists of its paper. */
function sweetOf(grow) {
  const PINK = '#ec3f8f', GOLD = '#ffd23f';
  const mesh = made([
    ball(0.075, 0, 0.078, 0, PINK, { sx: 1.55 }),
    drum(0.079, 0.079, 0.05, 0, 0.078, 0, GOLD, { rz: Math.PI / 2 }, 20),
    drum(0.07, 0.012, 0.11, -0.165, 0.078, 0, GOLD, { rz: Math.PI / 2 }, 14),
    drum(0.012, 0.07, 0.11, 0.165, 0.078, 0, GOLD, { rz: Math.PI / 2 }, 14),
  ]);
  mesh.scale.setScalar(grow);
  mesh.visible = false;
  return mesh;
}

/** The spoon, held by the end of its handle (0 0 0), its bowl out along -x; `blob` is the medicine in it. */
function spoonOf() {
  const group = new THREE.Group();
  group.add(made([
    box(0.2, 0.012, 0.026, -0.08, 0, 0, STEEL),
    ball(0.05, -0.215, -0.004, 0, STEEL, { sx: 1.25, sy: 0.3, sz: 0.9 }),
  ], { casts: false }));
  const blob = lit(new THREE.SphereGeometry(0.036, 14, 10), '#e8457d');
  blob.scale.set(1.15, 0.42, 0.85);
  blob.position.set(-0.215, 0.012, 0);
  group.add(blob);
  group.userData.blob = blob;
  group.visible = false;
  return group;
}

/** Waves of heat over the hot iron: three wavy lines that rise and fade, one after another. */
function heatOf() {
  const group = new THREE.Group();
  const points = [];
  for (let i = 0; i <= 24; i += 1) { const k = i / 24; points.push(new THREE.Vector3(0.03 * Math.sin(k * TAU * 1.5), k * 0.3, 0)); }
  const curve = new THREE.CatmullRomCurve3(points);
  for (let i = 0; i < 3; i += 1) group.add(lit(new THREE.TubeGeometry(curve, 28, 0.013, 6), '#ff5a1f', { transparent: true, opacity: 0, depthWrite: false }));
  group.visible = false;
  return group;
}

/**
 * The flash at the plug point: one small soft light, white in the middle
 * and yellow round it, one unit across. It is there for half a second and
 * then the plug point is clear again. It says why: there is electricity
 * in it.
 */
function flashOf() {
  const group = new THREE.Group();
  const soft = (size, color, z) => {
    const mesh = lit(new THREE.PlaneGeometry(size, size), color, { map: glowPicture(), transparent: true, depthWrite: false });
    mesh.position.z = z;
    group.add(mesh);
    return mesh;
  };
  soft(1, '#ffd54a', 0); soft(0.62, '#fff3b0', 0.002); soft(0.34, '#ffffff', 0.004);
  group.visible = false;
  return group;
}

/**
 * A mouth to lay over a face that cannot move, one unit wide: a smile (its
 * corners up, a line of teeth in it), and an open mouth. Bent a little, as
 * a face is round. `userData.show(smile, open)` chooses, each 0 to 1.
 */
function mouthOf(lip) {
  const group = new THREE.Group();
  // A band between two curves across the mouth: `top` and `foot` are how high each is, `u` going from -1 at one corner to 1 at the other.
  const band = (top, foot, reach, color, out) => {
    const n = 18, at = [], index = [];
    for (let i = 0; i <= n; i += 1) {
      const u = ((i / n) * 2 - 1) * reach, x = u * 0.5, z = -0.12 * u * u + out;
      at.push(x, top(u), z, x, foot(u), z);
      if (i < n) { const k = i * 2; index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    geometry.setIndex(index);
    return lit(geometry, color, { side: THREE.DoubleSide, transparent: true });
  };
  const line = (u) => 0.15 * u * u - 0.02;
  const smile = new THREE.Group();
  smile.add(
    band((u) => line(u) + 0.045, (u) => line(u) - 0.045 - 0.18 * (1 - u * u), 1, lip, 0),
    band((u) => line(u) - 0.02, (u) => line(u) - 0.028 - 0.065 * (1 - u * u), 0.72, '#f6e6d4', 0.004),
  );
  const open = new THREE.Group();
  const round = lit(new THREE.CircleGeometry(0.5, 24), lip, { transparent: true });
  round.scale.set(0.66, 0.6, 1);
  const dark = lit(new THREE.CircleGeometry(0.5, 24), '#4a1414', { transparent: true });
  dark.scale.set(0.5, 0.44, 1); dark.position.z = 0.004;
  open.add(round, dark);
  open.position.y = -0.1;
  group.add(smile, open);
  group.userData.show = (smiling, opened) => {
    open.visible = opened > 0.02;
    smile.visible = !open.visible && smiling > 0.02;
    open.scale.set(0.7 + 0.3 * opened, opened, 1);
    smile.scale.set(0.8 + 0.2 * smiling, 0.4 + 0.6 * smiling, 1);
    for (const mesh of smile.children) mesh.material.opacity = Math.min(1, smiling * 1.6);
  };
  group.visible = false;
  return group;
}

/**
 * The plug point on the wall: a white plate, many times life size, with the
 * three round holes of a socket on its left and a switch on its right. A
 * child knows it by the three holes; a row of white switches on a white
 * plate, which is what stood here before, said nothing.
 */
function plugPoint() {
  const group = new THREE.Group();
  const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); group.add(mesh); return mesh; };
  add(plain(new THREE.BoxGeometry(0.7, 0.46, 0.02), '#78909c', { roughness: 0.6 }), 0, 0, 0);
  add(plain(new THREE.BoxGeometry(0.64, 0.4, 0.03), '#ffffff', { roughness: 0.35 }), 0, 0, 0.012);
  // The socket: one hole above, two below, and a ring round the three.
  add(plain(new THREE.RingGeometry(0.135, 0.15, 40), '#b0bec5'), -0.14, 0, 0.029);
  const hole = (r, x, y) => add(plain(new THREE.CircleGeometry(r, 24), '#1f2a30'), -0.14 + x, y, 0.03);
  hole(0.034, 0, 0.065); hole(0.027, -0.06, -0.045); hole(0.027, 0.06, -0.045);
  // The switch beside it, with its little red mark.
  add(plain(new THREE.BoxGeometry(0.14, 0.24, 0.02), '#cfd8dc', { roughness: 0.5 }), 0.17, 0, 0.03);
  add(plain(new THREE.BoxGeometry(0.1, 0.19, 0.03), '#f5f7f8', { roughness: 0.4 }), 0.17, 0, 0.04);
  add(plain(new THREE.BoxGeometry(0.05, 0.025, 0.01), '#e0201b'), 0.17, 0.06, 0.058);
  group.visible = false;
  return group;
}

/** The glint on a blade: a white star of four long points, that grows and goes. It says why: it is sharp. */
function glint() {
  const group = new THREE.Group();
  const white = { emissive: '#ffffff', emissiveIntensity: 1.2, roughness: 0.3 };
  for (const [long, turn] of [[1, 0], [1, Math.PI / 2], [0.5, Math.PI / 4], [0.5, -Math.PI / 4]]) {
    const point = plain(new THREE.BoxGeometry(long, 0.07 * (long < 1 ? 0.8 : 1), 0.01), '#ffffff', white);
    point.rotation.z = turn;
    group.add(point);
  }
  group.visible = false;
  return group;
}

/**
 * The balcony's railing: a low kerb, upright bars and a rail along the top,
 * `long` metres from end to end. The town shows between the bars, far below.
 */
function railing({ long, high, kerb, thick }) {
  const parts = [box(long, kerb, thick, 0, kerb / 2, 0, '#f3e2c4'), box(long, 0.07, thick * 0.85, 0, high, 0, '#9c6b43')];
  const bars = Math.round(long / 0.2);
  for (let i = 0; i <= bars; i += 1) parts.push(box(0.035, high - kerb, 0.035, -long / 2 + (i / bars) * long, kerb + (high - kerb) / 2, 0, '#b58257'));
  const mesh = made(parts, { casts: false });
  mesh.visible = false;
  return mesh;
}

/** The wet patch of floor: pale blue with a deeper rim, bright streaks of shine across it that slide to and fro, and five twinkles. */
function puddle(wide, deep) {
  const group = new THREE.Group();
  const blob = (k, push, flat = 1) => {
    const shape = new THREE.Shape();
    // A pool is never round: a circle pushed in and out.
    for (let i = 0; i <= 48; i += 1) {
      const turn = (i / 48) * TAU;
      const r = 1 + 0.08 * Math.sin(turn * 3 + 0.7 + push) + 0.05 * Math.sin(turn * 5 + 2.1);
      const x = Math.cos(turn) * r * k * wide / 2, y = Math.sin(turn) * r * k * flat * deep / 2;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    return new THREE.ShapeGeometry(shape, 48);
  };
  const lay = (mesh, x, y, z) => { mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, FLOOR + y, z); group.add(mesh); return mesh; };
  lay(lit(blob(1, 0), '#6fbdf0', { transparent: true, opacity: 0.95, depthWrite: false }), 0, 0.005, 0);
  lay(lit(blob(0.93, 0), '#aee0ff', { transparent: true, opacity: 0.97, depthWrite: false }), 0, 0.007, 0);
  group.userData.shines = [
    lay(lit(blob(0.5, 1.3, 0.5), '#ffffff', { transparent: true, opacity: 0.92, depthWrite: false }), -wide * 0.14, 0.009, -deep * 0.1),
    lay(lit(blob(0.22, 2.6, 0.32), '#ffffff', { transparent: true, opacity: 0.9, depthWrite: false }), wide * 0.24, 0.009, deep * 0.14),
    lay(lit(blob(0.13, 0.4, 0.3), '#ffffff', { transparent: true, opacity: 0.9, depthWrite: false }), -wide * 0.3, 0.009, deep * 0.2),
  ];
  group.userData.twinkles = [0, 1, 2, 3, 4].map(() => { const one = glint(); group.add(one); return one; });
  group.visible = false;
  return group;
}

/** A little three-legged stool, `top` high: where the teddy sits. */
function stoolOf(top) {
  const parts = [drum(0.2, 0.2, 0.045, 0, top - 0.0225, 0, WOOD, {}, 24), drum(0.17, 0.17, 0.03, 0, top - 0.06, 0, WOOD_MID, {}, 24)];
  for (let i = 0; i < 3; i += 1) { const turn = (i / 3) * TAU + 0.5; parts.push(drum(0.022, 0.028, top - 0.07, Math.sin(turn) * 0.14, (top - 0.07) / 2, Math.cos(turn) * 0.14, WOOD_DARK, {}, 8)); }
  const mesh = made(parts);
  mesh.visible = false;
  return mesh;
}

/** The teddy's helmet: a yellow dome with a little brim, one unit across. */
function helmetOf() {
  const group = new THREE.Group();
  const dome = plain(new THREE.SphereGeometry(0.5, 20, 10, 0, TAU, 0, Math.PI / 2), '#ffcf1a', { roughness: 0.35 });
  const brim = plain(new THREE.CylinderGeometry(0.56, 0.56, 0.05, 24), '#f2b705', { roughness: 0.4 });
  const ridge = plain(new THREE.BoxGeometry(0.1, 0.07, 0.9), '#f2b705', { roughness: 0.4 });
  ridge.position.y = 0.47;
  group.add(dome, brim, ridge);
  group.visible = false;
  return group;
}

AFRAME.registerComponent('safetylife', {
  schema: {
    /** What happens on each step, in step order (the methods of that name below). */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    this.plan = safetyPlan();
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.shown = null;
    this.turning = null;
    this.reached = 0;
    this.since = 0;

    const root = new THREE.Group();
    this.root = root;
    this.undo = new THREE.Matrix4();
    this.homes = {};

    const { room, window, table, board, tomato, shelf, socket, balcony, wet } = this.plan;
    // What is always there: the ceiling and the floor's boards; and on the back wall the window, the teddy's shelf and the plant, which go when the wall does.
    this.window = new THREE.Group();
    const pot = plantOf();
    pot.position.set(this.plan.plant.x, FLOOR, this.plan.plant.z - room.back);
    const { sill } = this.plan;
    const perch = made([
      box(sill.wide, 0.03, sill.deep, sill.x, sill.y - 0.015, sill.deep / 2, WOOD),
      box(0.03, 0.13, sill.deep * 0.8, sill.x - sill.wide / 2 + 0.09, sill.y - 0.095, sill.deep * 0.4, WOOD_DARK),
      box(0.03, 0.13, sill.deep * 0.8, sill.x + sill.wide / 2 - 0.09, sill.y - 0.095, sill.deep * 0.4, WOOD_DARK),
    ]);
    this.window.add(windowOn(window), curtainsOf(window), pot, perch);
    this.window.position.z = room.back;
    root.add(ceilingOf(room), boardsOf(room), this.window);

    // What comes and goes with the steps.
    this.table = tableOf(table);
    this.cloth = clothOf(board);
    this.cloth.position.set(board.x, table.top + 0.002, board.foot);
    this.tomato = tomatoOf(tomato);
    this.tomato.position.set(tomato.x, table.top, tomato.z);
    this.shelf = shelfOf(shelf);
    this.shelf.position.z = room.back;
    this.sweet = sweetOf(this.plan.sweet.scale);
    this.spoon = spoonOf();
    this.drop = lit(new THREE.SphereGeometry(0.022, 10, 8), '#e8457d');
    this.heat = heatOf();
    this.flash = flashOf();
    this.glint = glint();
    const { faces } = this.plan;
    this.mouths = { boy: mouthOf(faces.boy.lip), mummy: mouthOf(faces.mummy.lip) };
    this.nearWall = wallOf(room);
    this.nearWall.position.set(0, FLOOR, socket.z);
    const { stool } = this.plan.spots.socket;
    this.stool = stoolOf(stool.top);
    this.stool.position.set(stool.x, FLOOR, stool.z);
    this.plug = plugPoint();
    this.plug.position.set(socket.x, socket.y, socket.z + 0.026);
    this.plug.scale.setScalar(socket.wide / 0.7);
    this.rail = railing(balcony.rail);
    this.rail.position.set(0, FLOOR, balcony.rail.z);
    this.town = picture(townView(balcony.horizon / room.height), room.width - 0.16, room.height, 0, room.height / 2, room.back + 0.03);
    this.pool = puddle(wet.wide, wet.deep);
    this.pool.position.set(wet.x, 0, wet.z);
    this.helmet = helmetOf();
    this.halo = halo();
    /** Everything a step may show: all put away at the start of each frame. */
    this.sets = [this.nearWall, this.stool, this.table, this.cloth, this.tomato, this.shelf, this.sweet, this.spoon, this.drop, this.heat, this.flash, this.glint, this.plug, this.rail, this.town, this.pool, this.helmet, this.halo, this.mouths.boy, this.mouths.mummy];
    root.add(...this.sets);
    this.el.setObject3D('life', root);

    const { people } = this.plan;
    fetchModels(this.el.sceneEl, ['boy', 'woman']).then((models) => {
      if (this.left) return;
      this.people = {
        boy: person(models, { kind: 'boy', height: people.boy, tone: 1, own: { top: '#1f9a8a', bottom: '#2f3e66' }, wear: { top: '#1f9a8a', bottom: '#2f3e66' } }, true),
        mummy: person(models, { kind: 'woman', height: people.mummy, tone: 3, own: {}, wear: { top: '#c2185b', bottom: '#6a3fa0' } }, true),
      };
      this.gaits = {};
      for (const [who, one] of Object.entries(this.people)) {
        this.gaits[who] = gaitOf(one, { bounce: who === 'mummy' ? 0 : 0.4 });
        root.add(one.mesh);
      }
      this.careful = gaitOf(this.people.boy, { stride: this.people.boy.size.hipY * 0.4, bounce: 0.08 });
      this.running = gaitOf(this.people.boy, { stride: this.people.boy.size.hipY * 1.7, bounce: 1 });
      // Said again, so the shadows are set on those who have just arrived.
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    for (const one of Object.values(this.people ?? {})) one.free();
    this.root.traverse((object) => {
      if (object.isSkinnedMesh || !(object.isMesh || object.isSprite)) return;
      object.geometry?.dispose();
      object.material.dispose();
    });
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ helpers -- */

  /** Show this person, standing at a place and facing a way. */
  at(who, x, z, facing) {
    const one = this.people[who];
    one.mesh.visible = true;
    one.mesh.position.set(x, FLOOR, z);
    one.mesh.rotation.y = facing;
    return one;
  },

  /** Standing at ease, with a seed of their own so no two breathe as one. */
  idle(who, t) {
    const one = this.people[who];
    return stand(one, one.pose, t, who.length * 0.7);
  },

  /**
   * Walking from one place to another, starting at second `from` at `pace`:
   * where they are now, facing the way they go, legs going. Answers how far
   * along they are (0 to 1); once there they stand.
   */
  going(who, t, from, start, end, pace = PACE.walk, gait = this.gaits[who]) {
    const long = Math.hypot(end.x - start.x, end.z - start.z);
    const gone = Math.max(0, Math.min(long, (t - from) * pace));
    const k = long ? gone / long : 1;
    const one = this.at(who, start.x + (end.x - start.x) * k, start.z + (end.z - start.z) * k, Math.atan2(end.x - start.x, end.z - start.z));
    if (k > 0 && k < 1) walk(one, one.pose, gone, gait, t, who.length);
    else stand(one, one.pose, t, who.length * 0.7);
    return k;
  },

  /** Which way to face, standing at one place, to look at another. */
  towards(from, to) { return Math.atan2(to.x - from.x, to.z - from.z); },

  /** The hand on the side of the body that the child sees: 1 or -1. */
  near(who) { return Math.sin(this.people[who].mesh.rotation.y) > 0 ? -1 : 1; },

  /** The hand on the side of the body nearer a place. */
  sideOf(who, to) {
    const { position, rotation } = this.people[who].mesh;
    return (to.x - position.x) * Math.cos(rotation.y) - (to.z - position.z) * Math.sin(rotation.y) >= 0 ? 1 : -1;
  },

  /** Turn a head to a place in the room: `y` is how high. */
  gaze(who, x, y, z, much = 1) {
    const one = this.people[who], p = one.pose;
    const at = one.mesh.position, facing = one.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + one.size.h * 0.9 + p[AT.y]), much);
  },

  /** Look at the child watching. */
  atChild(who, much = 1) { this.gaze(who, CHILD.x, CHILD.y, CHILD.z, much); },

  /** Look at another of the people: at their face. */
  atFace(who, other, much = 1) {
    const one = this.people[other];
    this.gaze(who, one.mesh.position.x, one.size.h * 0.9, one.mesh.position.z, much);
  },

  /** Put a hand at a place in the room. */
  reach(who, s, x, y, z, much = 1) {
    const one = this.people[who], p = one.pose;
    const at = one.mesh.position, facing = one.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(one, p, s, dx * Math.cos(facing) - dz * Math.sin(facing), y - at.y, dx * Math.sin(facing) + dz * Math.cos(facing), much);
  },

  /** A hand at a place measured from the middle of the chest: `x` to that hand's own side, `y` above the feet, `z` in front. */
  hold(who, s, x, y, z, much = 1, elbow = 0.6) {
    const one = this.people[who];
    grasp(one, one.pose, s, s * x, y - one.rest[1] - one.chestUp, z, much, elbow);
  },

  /** Both hands behind the back: "I am not touching". */
  behind(who, much) {
    if (much <= 0) return;
    const { h } = this.people[who].size;
    for (let s = 1; s >= -1; s -= 2) this.hold(who, s, h * 0.035, h * 0.5, -h * 0.085, much, 0.9);
  },

  /** A hand held up flat towards somebody: "stop". */
  palm(who, to, much) {
    if (much <= 0) return;
    const one = this.people[who], at = one.mesh.position;
    const dx = to.x - at.x, dz = to.z - at.z, far = Math.hypot(dx, dz) || 1;
    const long = (one.size.upperArm + one.size.foreArm) * 0.8;
    this.reach(who, this.sideOf(who, to), at.x + (dx / far) * long, at.y + one.size.shoulderY * 1.0, at.z + (dz / far) * long, much);
  },

  /** Both arms out to the sides, for balance. */
  balance(who, t, much) {
    if (much <= 0) return;
    const { h, shoulderY } = this.people[who].size;
    for (let s = 1; s >= -1; s -= 2) this.hold(who, s, h * 0.34, shoulderY - h * (0.03 + 0.025 * Math.sin(t * 3.1 + s)), h * 0.03, much, 0.2);
  },

  /** Lean from the hips (back, if less than nought), the feet staying where they are; `sink` bends the knees. */
  lean(who, much, sink = 0) {
    const one = this.people[who], p = one.pose, { h, hipWide, ankle } = one.size;
    p[AT.lean] += much;
    p[AT.z] -= much * h * 0.09;
    p[AT.y] -= sink * h;
    plant(one, p, 1, hipWide * 1.08, ankle, 0);
    plant(one, p, -1, -hipWide * 1.08, ankle, 0);
  },

  /** The head shaken from side to side: "no, no". */
  shake(who, t, from, to) {
    const p = this.people[who].pose;
    p[AT.head + 1] += 0.32 * Math.sin((t - from) * 10) * during(t, from, to, 0.25);
  },

  /** A nod, as yes. */
  nod(who, t, from, to) {
    const p = this.people[who].pose;
    p[AT.head] += 0.16 * Math.max(0, Math.sin((t - from) * 6)) * during(t, from, to, 0.3);
  },

  /** Put a figure in its pose, and work out where that leaves its bones. */
  pose(who) {
    const one = this.people[who];
    strike(one);
    one.mesh.updateWorldMatrix(true, true);
  },

  /** Where the middle of a hand is, in the room (after `pose`). */
  hand(who, s, out) {
    const one = this.people[who], k = one.size.foreArm;
    return out.set(s * one.hang[0] * k, one.hang[1] * k, one.hang[2] * k)
      .applyMatrix4(one.bones[s > 0 ? 'foreR' : 'foreL'].matrixWorld).applyMatrix4(this.undo);
  },

  /**
   * A place on somebody's head, in the room (after `pose`): `up` above the
   * joint of the head and `out` in front of it, as parts of their height.
   * The way the face looks is left in `az`, its own right in `ax` and its
   * own up in `ay`.
   */
  onHead(who, up, out, to) {
    const one = this.people[who], head = one.bones.head, h = one.size.h;
    ax.set(1, 0, 0).transformDirection(head.matrixWorld).transformDirection(this.undo);
    ay.set(0, 1, 0).transformDirection(head.matrixWorld).transformDirection(this.undo);
    az.set(0, 0, 1).transformDirection(head.matrixWorld).transformDirection(this.undo);
    return to.set(0, up * h, out * h).applyMatrix4(head.matrixWorld).applyMatrix4(this.undo);
  },

  /** Where somebody's lips are, in the room (after `pose`). */
  lips(who, to) {
    const { up, out } = this.plan.faces[who];
    return this.onHead(who, up, out, to);
  },

  /**
   * Lay a mouth over somebody's face (after `pose`): a smile (0 to 1), or
   * an open mouth (0 to 1). Their own faces cannot move; with neither, the
   * face is left as it is.
   */
  mouth(who, smile = 0, open = 0) {
    if (smile <= 0.02 && open <= 0.02) return;
    const mesh = this.mouths[who], { wide } = this.plan.faces[who];
    this.lips(who, mesh.position).addScaledVector(az, 0.006);
    mesh.quaternion.setFromRotationMatrix(basis.makeBasis(ax, ay, az));
    mesh.scale.setScalar(wide * this.people[who].size.h);
    mesh.userData.show(clamp01(smile), clamp01(open));
    mesh.visible = true;
  },

  /**
   * Stand a thing of the lesson's (by its id) at a place in the room, turned
   * (`rx` null leaves it as the lesson turned it) and `grow` times its size.
   * The lesson's own object is moved, so it is the knife on the board that
   * she picks up, not a second one. Every frame begins with each back home.
   */
  put(id, x, y, z, rx = null, ry = 0, rz = 0, grow = 1) {
    const o = document.getElementById(id)?.object3D;
    if (!o?.parent) return false;
    this.homes[id] ??= { at: o.position.clone(), turn: o.rotation.clone(), size: o.scale.clone() };
    a.set(x, y, z);
    this.root.localToWorld(a);
    o.parent.worldToLocal(a);
    o.position.copy(a);
    if (rx !== null) o.rotation.set(rx, ry, rz);
    if (grow !== 1) o.scale.copy(this.homes[id].size).multiplyScalar(grow);
    return true;
  },

  /** The warm light behind a danger, swelling and sinking: `size` across, `strength` 0 to 1, leant back by `back` radians (for the board). */
  warn(t, x, y, z, size, strength = 1, back = 0) {
    if (strength <= 0) return;
    const beat = 0.5 + 0.5 * Math.sin(t * 4.4);
    this.halo.visible = true;
    this.halo.position.set(x, y, z);
    this.halo.rotation.set(-back, 0, 0);
    this.halo.scale.setScalar(size * (0.9 + 0.16 * beat));
    this.halo.material.opacity = strength * (0.5 + 0.32 * beat);
  },

  /** A twinkle on a blade or on water: a white star that grows and goes. */
  twinkle(star, t, x, y, z, size, rate = 2.4, phase = 0) {
    const k = Math.max(0, Math.sin(t * rate + phase));
    if (k < 0.05) { star.visible = false; return; }
    star.visible = true;
    star.position.set(x, y, z);
    star.scale.setScalar(size * k * k);
    star.lookAt(CHILD);
    star.rotateZ(t * 0.8 + phase);
  },

  /** The teddy, standing at a place: `rock` tips him to one side about his feet, `grow` makes him bigger. His helmet goes with him. */
  teddy(x, y, z, { turn = 0, rock = 0, grow = 1 } = {}) {
    const { scale, tall } = this.plan.teddy;
    if (!this.put('teddy', x, y, z, 0, turn, rock, grow)) return;
    const high = tall * scale * grow * 0.8, wide = 0.15 * scale * grow;
    this.helmet.visible = true;
    this.helmet.position.set(x - Math.sin(rock) * high, y + Math.cos(rock) * high, z);
    this.helmet.rotation.set(0, turn, rock);
    this.helmet.scale.setScalar(wide);
  },

  /** The teddy on its little shelf, watching: it rocks from side to side for "no, no" (`no`, 0 to 1), and bobs when a thing is done the safe way (`yes`). */
  watching(t, no = 0, yes = 0) {
    const { sill, teddy } = this.plan;
    this.teddy(sill.x, sill.y + 0.035 * yes * Math.abs(Math.sin(t * 7)), sill.z, { turn: 0.3, rock: 0.24 * no * Math.sin(t * 9) + 0.03 * Math.sin(t * 2.3), grow: sill.teddy / teddy.scale });
  },

  /**
   * The boy by a danger. He comes in with his hands behind his back, and
   * there they stay: a small child copies what is seen. He stops well
   * short of it and leans a little to look; at `stop` he straightens, takes
   * a step back and shakes his head at the child: "no, not for me". After
   * that he watches (`watch`, if given). Answers the second he got there.
   */
  keepsBack(t, spot, thing, stop, { watch = null, look = 0.13 } = {}) {
    const facing = spot.facing ?? this.towards(spot, thing);
    const there = spot.from ? 0.15 + Math.hypot(spot.x - spot.from.x, spot.z - spot.from.z) / PACE.walk : 0;
    if (t < there) {
      this.going('boy', t, 0.15, spot.from, spot);
      this.behind('boy', 1);
      this.gaze('boy', thing.x, thing.y, thing.z, 0.7);
      this.pose('boy');
      return there;
    }
    const back = (spot.back ?? 0.2) * smooth((t - stop - 0.1) / 0.7);
    this.at('boy', spot.x - Math.sin(facing) * back, spot.z - Math.cos(facing) * back, facing);
    this.idle('boy', t);
    this.lean('boy', look * during(t, there, stop + 0.1, 0.4));
    this.behind('boy', 1);
    if (t < stop + 0.4) this.gaze('boy', thing.x, thing.y, thing.z);
    else if (t < stop + 2.5 || !watch) this.atChild('boy', smooth((t - stop - 0.4) / 0.4));
    else this.gaze('boy', watch.x, watch.y, watch.z);
    this.shake('boy', t, stop + 0.6, stop + 2.2);
    this.pose('boy');
    return there;
  },

  /* ------------------------------------------------------- the pages -- */

  /** "Hello kids!": the boy and his mummy wave at the child; the teddy sits between them, bobbing. */
  hello(t) {
    const { boy, mummy } = this.plan.spots.hello;
    this.at('boy', boy.x, boy.z, boy.facing); this.idle('boy', t);
    wave(this.people.boy, this.people.boy.pose, t, during(t, 0.4, 99), -1); this.atChild('boy');
    this.at('mummy', mummy.x, mummy.z, mummy.facing); this.idle('mummy', t + 1.3);
    wave(this.people.mummy, this.people.mummy.pose, t + 0.5, during(t, 0.9, 99), 1); this.atChild('mummy');
    this.pose('boy'); this.pose('mummy');
    this.mouth('boy', during(t, 0.3, 99, 0.5)); this.mouth('mummy', during(t, 0.6, 99, 0.5));
    const { x, z } = this.plan.teddy;
    this.teddy(x, FLOOR + 0.035 * Math.abs(Math.sin(t * 3.2)), z, { rock: 0.1 * Math.sin(t * 3.2) });
  },

  /** "Mummy is ironing. The iron is very hot! Never touch a hot iron.": she irons; heat rises; he keeps back, hands behind him, and she nods to him. */
  iron(t) {
    const { ironing, spots } = this.plan;
    const STOP = 3.1;
    const it = ironing.iron;
    const iron = { x: ironing.x + it.dx, y: FLOOR + it.base, z: ironing.z + it.dz, long: it.long * it.grow, tall: it.tall * it.grow };
    this.keepsBack(t, spots.iron.boy, { x: iron.x - iron.long / 2, y: iron.y + iron.tall * 0.5, z: iron.z + 0.05 }, STOP, { watch: { x: iron.x, y: iron.y + iron.tall, z: iron.z } });
    this.mouth('boy', during(t, STOP + 2.6, 99, 0.5));
    const { mummy } = spots.iron;
    const one = this.people.mummy, boy = this.people.boy.mesh.position;
    this.at('mummy', mummy.x, mummy.z, mummy.facing); this.idle('mummy', t);
    // The iron goes to and fro along the board under her hand; it stands still while she looks up at him, and at the end.
    const well = during(t, STOP + 0.5, STOP + 2.3, 0.4), last = during(t, STOP + 4.6, 99, 0.4);
    const to = it.slide * Math.sin(t * 2.2) * (1 - Math.max(well, last));
    this.ironAt(it.grow, to);
    this.lean('mummy', 0.1);
    this.reach('mummy', -1, iron.x + to, iron.y + iron.tall - 0.03, iron.z, 1);
    this.gaze('mummy', iron.x, iron.y + iron.tall / 2, iron.z);
    // He has kept back: she looks up at him and nods; at the end she looks at the child.
    if (well > 0) { this.gaze('mummy', boy.x, 1.0, boy.z, well); this.nod('mummy', t, STOP + 0.9, STOP + 2.2); }
    if (last > 0) { this.atChild('mummy', last); this.nod('mummy', t, STOP + 5.0, STOP + 6.2); }
    this.pose('mummy');
    this.mouth('mummy', Math.max(well, last));
    // Waves of heat over the iron, and a warm light behind it: it is hot.
    const hot = 0.75 + 0.25 * during(t, STOP - 1.4, STOP + 1.2, 0.5);
    this.warn(t, iron.x + to, iron.y + iron.tall * 0.45, iron.z - 0.1, 1.15, hot);
    this.heat.visible = true;
    this.heat.children.forEach((line, i) => {
      const age = (t * 0.55 + i / 3) % 1;
      line.position.set(iron.x + to + (i - 1) * 0.17, iron.y + iron.tall * 0.95 + age * 0.22, iron.z + 0.02);
      line.material.opacity = Math.sin(Math.PI * age) * 0.95;
    });
    this.watching(t, during(t, STOP - 0.9, STOP + 1.7, 0.3), during(t, STOP + 3.6, 99, 0.4));
  },

  /**
   * The iron is a part of the ironing board's model. Once the model is in, it
   * is found there and made `grow` times its size where it stands, its foot
   * kept on the board; and it is stood `dx` metres along the board from its
   * place, so that it goes to and fro under her hand.
   */
  ironAt(grow, dx) {
    const el = document.getElementById('ironboard');
    if (this.ironPart?.el !== el || !this.ironPart.node.parent) {
      this.ironPart = null;
      let node = null;
      el?.object3D?.traverse((o) => { if (!node && /^Cube\W?001/.test(o.name)) node = o; });
      if (!node) return;
      // From the frame the iron is placed in, up to the board's own: there y is up and x runs along the board.
      const frame = new THREE.Matrix4();
      for (let o = node.parent; o && o !== el.object3D; o = o.parent) { o.updateMatrix(); frame.premultiply(o.matrix); }
      const back = frame.clone().invert();
      const home = node.userData.ironHome ??= { at: node.position.clone(), size: node.scale.clone() };
      node.position.copy(home.at); node.scale.copy(home.size);
      const box = new THREE.Box3();
      node.traverse((mesh) => {
        if (!mesh.isMesh) return;
        const to = new THREE.Matrix4();
        for (let o = mesh; o !== node.parent; o = o.parent) { o.updateMatrix(); to.premultiply(o.matrix); }
        mesh.geometry.computeBoundingBox();
        box.union(mesh.geometry.boundingBox.clone().applyMatrix4(to.premultiply(frame)));
      });
      if (box.isEmpty()) return;
      const foot = new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2).applyMatrix4(back);
      const along = new THREE.Vector3(1, 0, 0).applyMatrix4(back).sub(new THREE.Vector3().applyMatrix4(back));
      node.scale.copy(home.size).multiplyScalar(grow);
      this.ironPart = { el, node, at: foot.clone().addScaledVector(home.at.clone().sub(foot), grow), along };
    }
    const { node, at, along } = this.ironPart;
    node.position.copy(at).addScaledVector(along, dx);
  },

  /** "This is a plug socket. Never put your fingers in a plug socket!": near the wall; one small flash; the teddy says no; he leaves it and goes back to his teddy. */
  socket(t) {
    const { socket, spots } = this.plan;
    const STOP = 2.5, GO = 4.9;
    this.nearWall.visible = true;
    this.stool.visible = true;
    this.window.visible = false;
    this.plug.visible = true;
    const k = socket.wide / 0.7;
    const holes = { x: socket.x - 0.14 * k, y: socket.y, z: socket.z + 0.07 };
    // The warm light on the wall round the plug point.
    this.warn(t, socket.x, socket.y, socket.z + 0.014, 1.35, 0.6 + 0.4 * during(t, STOP - 1.2, STOP + 1.0, 0.4));
    // One small soft flash at the top hole, half a second long: then the three holes are clear to see again.
    const flash = during(t, STOP - 0.45, STOP + 0.1, 0.09);
    if (flash > 0) {
      this.flash.visible = true;
      this.flash.position.set(holes.x, holes.y + 0.065 * k, socket.z + 0.026 + 0.05 * k);
      this.flash.scale.setScalar(0.27 * flash * (0.88 + 0.12 * Math.sin(t * 40)));
    }
    const { boy, stool } = spots.socket;
    const child = this.people.boy;
    const small = stool.teddy / this.plan.teddy.scale, tall = this.plan.teddy.tall * stool.teddy;
    const seat = { x: stool.x, y: FLOOR + stool.top, z: stool.z };
    const hug = { x: stool.x + 0.4, z: stool.z - 0.02 };
    const facing = this.towards(boy, holes);
    const from = { x: boy.x - Math.sin(facing) * boy.back, z: boy.z - Math.cos(facing) * boy.back };
    const there = GO + Math.hypot(hug.x - from.x, hug.z - from.z) / PACE.walk;
    const given = smooth((t - there - 0.1) / 0.7);
    let ted = seat;
    if (t < GO) {
      this.keepsBack(t, boy, { x: holes.x, y: holes.y + 0.03, z: holes.z }, STOP, { look: 0.07 });
    } else {
      // Away from the plug point he goes, to his teddy, and picks it up and holds it to him, rocking it.
      const far = this.going('boy', t, GO, from, hug);
      const rock = Math.sin((t - there) * 2.6) * given;
      if (far >= 1) {
        this.at('boy', hug.x, hug.z, mix(this.towards(from, hug), 0.18, smooth((t - there - 0.5) / 0.6)) + 0.1 * rock);
        this.idle('boy', t);
        this.lean('boy', 0.3 * during(t, there - 0.1, there + 0.75, 0.3));
        if (t > there + 0.9) { this.atChild('boy'); child.pose[AT.head + 2] += 0.1 * rock; } else this.gaze('boy', seat.x, seat.y + tall * 0.6, seat.z);
      } else this.behind('boy', 1);
      const mine = { x: hug.x + 0.03, y: FLOOR + child.size.h * 0.42, z: hug.z + child.size.h * 0.14 };
      ted = { x: mix(seat.x, mine.x, given), y: mix(seat.y, mine.y, given) + 0.06 * Math.sin(Math.PI * given) + 0.012 * given * Math.abs(rock), z: mix(seat.z, mine.z, given) };
      if (far >= 1) for (let s = 1; s >= -1; s -= 2) this.reach('boy', s, ted.x + s * 0.11 * Math.cos(child.mesh.rotation.y), ted.y + tall * 0.42, ted.z + 0.01, smooth((t - there) / 0.5));
      this.pose('boy');
      this.mouth('boy', smooth((t - there - 0.3) / 0.6));
    }
    // The teddy on its stool: it rocks from side to side at the flash ("no, no"), and is hugged at the end.
    const no = during(t, STOP - 0.4, STOP + 2.0, 0.3);
    this.teddy(ted.x, ted.y + 0.025 * no * Math.abs(Math.sin(t * 9)), ted.z, { turn: 0.35 * (1 - given), rock: 0.2 * no * Math.sin(t * 9) + 0.04 * Math.sin(t * 2.6), grow: small });
  },

  /** The table brought near, the blue cloth tipped up on it with the blade lying on it, a warm light on the wall behind, and a twinkle on the blade. Once the blade is `taken` the cloth is `folded` down flat on the table. */
  onCloth(t, id, stop, taken, folded) {
    const { board, blade, table, room } = this.plan;
    const { face, out } = board;
    this.table.visible = true;
    this.table.position.z = table.near;
    this.cloth.visible = true;
    this.cloth.userData.tip(rad(board.tilt) * (1 - folded));
    if (taken >= 1) return;
    // The light is on the wall, behind the people: it rises over the top of the cloth and is laid over nobody.
    this.warn(t, face.x, 1.06, room.back + 0.4, 2.2, (1 - taken) * (0.62 + 0.38 * during(t, stop - 1.6, stop + 1.0, 0.4)));
    // The blade lies along the cloth, its handle to mummy's side, and twinkles: it is sharp.
    const long = blade[id].long;
    if (taken <= 0) this.twinkle(this.glint, t - 0.4, face.x - long * 0.24, face.y + 0.03 + out.y * 0.07, face.z + out.z * 0.07, 0.42);
  },

  /** Mummy behind the table before she takes the thing: she watches him keep back, and nods to him. */
  byTable(t, spot, stop, until) {
    const boy = this.people.boy.mesh.position;
    this.at('mummy', spot.x, spot.z, spot.facing); this.idle('mummy', t);
    this.gaze('mummy', boy.x, 1.0, boy.z, 0.85);
    this.nod('mummy', t, stop + 0.5, until);
    this.pose('mummy');
    this.mouth('mummy', during(t, stop + 0.4, until + 0.2, 0.3));
  },

  /** "A knife is very sharp. Knives are only for grown-ups.": he keeps back; mummy takes it by the handle, slices a tomato with her head down to it, and lays the knife down on the board. */
  knife(t) {
    const { board, blade, tomato, table, spots } = this.plan;
    const STOP = 2.6, TAKE = 3.8, CUT = 6.9, DOWN = 7.4;
    const { face, out } = board;
    const lean = rad(board.tilt);
    const taken = smooth((t - TAKE - 0.55) / 0.4);
    const small = mix(1, blade.knife.held, smooth((t - TAKE - 0.6) / 0.7));
    const long = blade.knife.long * small;
    const lies = { x: face.x, y: face.y + out.y * 0.03, z: face.z + out.z * 0.03 };
    const grip = { x: lies.x + blade.knife.long * 0.36, y: lies.y + 0.01, z: lies.z + 0.03 };
    // Once she has it, one step along the table to the tomato, and the cloth folds down behind her hand.
    const over = smooth((t - TAKE - 1.0) / 0.9);
    this.onCloth(t, 'knife', STOP, taken, over);
    this.tomato.visible = true;
    const { whole, halves } = this.tomato.userData;
    const fallen = smooth((t - CUT) / 0.6);
    whole.visible = t < CUT; halves.visible = t >= CUT;
    for (const half of halves.children) {
      const s = half.userData.side;
      half.position.set(s * (0.006 + 0.105 * fallen), 0.022 + tomato.r * (1 - 0.14 * fallen), 0.03 * fallen);
      half.rotation.set(-0.55 * fallen, s * (Math.PI / 2) * (1 - fallen), 0);
    }
    const top = { x: tomato.x, y: table.top + 0.022 + tomato.r * 1.76, z: tomato.z };
    this.keepsBack(t, spots.knife.boy, { x: lies.x - 0.2, y: lies.y, z: lies.z }, STOP, { watch: top });
    this.mouth('boy', during(t, CUT + 0.3, 99, 0.5));
    this.watching(t, during(t, STOP - 0.9, STOP + 1.7, 0.3), during(t, CUT + 0.4, 99, 0.4));
    const { mummy } = spots.knife;
    const one = this.people.mummy;
    if (t < TAKE) { this.byTable(t, mummy, STOP, TAKE - 0.2); return; }
    // Down to the handle and up with the knife; to the tomato; three slow strokes, her head down to it, and the last goes through; then the knife is laid down on the board, and only then does she look up.
    const laid = smooth((t - DOWN) / 0.6), free = smooth((t - DOWN - 0.65) / 0.5);
    this.at('mummy', mummy.x + mummy.aside * over, mummy.z, mummy.facing + 0.35 * Math.sin(Math.PI * over));
    if (over > 0 && over < 1) { walk(one, one.pose, 30 + mummy.aside * over, this.gaits.mummy, t, 5); one.pose[AT.lean] += 0.3; } else {
      this.idle('mummy', t);
      const bow = during(t, TAKE, 99, 0.5) * (1 - 0.8 * free);
      this.lean('mummy', 0.6 * bow, 0.05 * bow);
    }
    const SAW = 2.1;
    const stroke = t < CUT - SAW || t > CUT ? 0 : 0.5 - 0.5 * Math.cos((t - (CUT - SAW)) * (TAU / 0.7));
    const done = smooth((t - CUT + 0.1) / 0.4);
    const lay = { x: tomato.x + 0.03, y: table.top + 0.022 + 0.014, z: tomato.z - 0.1 };
    const cutting = { x: top.x + long * 0.45, y: mix(top.y + 0.05 - 0.06 * stroke, table.top + 0.07, done), z: top.z + 0.015 };
    const hand = {
      x: mix(mix(grip.x, cutting.x, over), lay.x + long * 0.3, laid),
      y: mix(mix(grip.y, cutting.y, over) + 0.05 * Math.sin(Math.PI * over), lay.y + 0.02, laid),
      z: mix(mix(grip.z, cutting.z, over), lay.z, laid),
    };
    this.reach('mummy', -1, hand.x, hand.y, hand.z, smooth((t - TAKE) / 0.6) * (1 - free));
    if (free < 0.5) this.gaze('mummy', mix(grip.x, top.x, over), mix(grip.y, table.top, over), top.z);
    else { this.atChild('mummy'); this.nod('mummy', t, DOWN + 1.2, DOWN + 2.2); }
    this.pose('mummy');
    this.mouth('mummy', free);
    if (taken <= 0) return;
    // Held low by its handle, its edge down and its point turned a little away, towards the wall; laid down, it lies flat with its edge to the wall.
    this.hand('mummy', -1, a);
    const dip = (0.3 * smooth((t - TAKE - 0.7) / 0.5) * (1 - over) + 0.12 * stroke) * (1 - laid);
    const yaw = -Math.PI / 2 - 0.4 * over * (1 - 0.4 * laid);
    const along = long * 0.3;
    const held = { x: a.x + along * Math.sin(yaw) * Math.cos(dip), y: a.y - 0.015 - along * Math.sin(dip), z: a.z + 0.025 + along * Math.cos(yaw) * Math.cos(dip) };
    const from = taken < 1 ? lies : held, to = taken < 1 ? held : lay, k = taken < 1 ? taken : laid;
    this.put('knife', mix(from.x, to.x, k), mix(from.y, to.y, k), mix(from.z, to.z, k), dip, yaw, mix(mix(-lean, -Math.PI / 2, over), -Math.PI, laid), small);
  },

  /** "Scissors are sharp too. Never play with scissors.": he keeps back; mummy puts them away, in the pot on the high shelf. */
  scissors(t) {
    const { board, blade, shelf, room, spots } = this.plan;
    const STOP = 2.6, TAKE = 3.8;
    const { face, out } = board;
    const lean = rad(board.tilt);
    const taken = smooth((t - TAKE - 0.55) / 0.4);
    const small = mix(1, blade.scissors.held, smooth((t - TAKE - 0.6) / 0.7));
    const long = blade.scissors.long * small;
    const lies = { x: face.x, y: face.y + out.y * 0.03, z: face.z + out.z * 0.03 };
    const grip = { x: lies.x + blade.scissors.long * 0.32, y: lies.y + 0.01, z: lies.z + 0.03 };
    this.onCloth(t, 'scissors', STOP, taken, smooth((t - TAKE - 1.0) / 0.9));
    this.shelf.visible = true;
    const { mummy, shelf: by } = spots.scissors;
    // In the pot they stand on their points, the handles out of the top.
    const rest = { x: shelf.x, y: shelf.y + 0.035 + long / 2, z: room.back + 0.12 };
    const BRISK = 1.0;
    const walkAt = TAKE + 1.15, there = walkAt + Math.hypot(by.x - mummy.x, by.z - mummy.z) / BRISK, up = there + 0.85;
    this.keepsBack(t, spots.scissors.boy, { x: lies.x - 0.2, y: lies.y, z: lies.z }, STOP, { watch: { x: shelf.x, y: shelf.y + 0.2, z: room.back } });
    this.mouth('boy', during(t, up + 0.2, 99, 0.5));
    this.watching(t, during(t, STOP - 0.9, STOP + 1.7, 0.3), during(t, up + 0.2, 99, 0.4));
    if (t < TAKE) { this.byTable(t, mummy, STOP, TAKE - 0.2); return; }
    // From lying on the cloth the points swing down, the handles staying in her hand: scissors are carried points down.
    const down = smooth((t - TAKE - 0.85) / 0.5);
    const turned = smooth((t - up - 0.35) / 0.7);
    let s = -1;
    if (t < walkAt) {
      this.at('mummy', mummy.x, mummy.z, mummy.facing); this.idle('mummy', t);
      const bow = during(t, TAKE, walkAt + 0.3, 0.45);
      this.lean('mummy', 0.6 * bow, 0.05 * bow);
      this.reach('mummy', -1, grip.x, grip.y + 0.16 * down, grip.z, smooth((t - TAKE) / 0.6));
      this.gaze('mummy', grip.x, grip.y, grip.z);
    } else if (t < there) {
      this.going('mummy', t, walkAt, mummy, by, BRISK);
      // Carried at her side, the points down.
      this.hold('mummy', -1, 0.2, this.people.mummy.size.h * 0.6, this.people.mummy.size.h * 0.12, 1, 0.3);
    } else {
      // Facing the wall: up they go, into the pot; then she turns to the child.
      this.at('mummy', by.x, by.z, mix(Math.PI, Math.PI * 2 - 0.3, turned)); this.idle('mummy', t);
      s = this.sideOf('mummy', rest);
      this.reach('mummy', s, rest.x, rest.y + long * 0.32, rest.z + 0.05, during(t, there - 0.1, up + 0.4, 0.55));
      if (turned < 0.5) this.gaze('mummy', rest.x, rest.y, rest.z);
      else { this.atChild('mummy'); this.nod('mummy', t, up + 1.0, up + 2.2); }
    }
    this.pose('mummy');
    this.mouth('mummy', smooth((turned - 0.6) / 0.4));
    if (taken <= 0) return;
    const swing = (Math.PI / 2) * down;
    this.hand('mummy', s, a);
    // Her hand has the handles; the middle of the scissors is a third of their length along from there.
    const held = { x: a.x - long * 0.32 * Math.cos(swing), y: a.y - 0.012 - long * 0.32 * Math.sin(swing), z: a.z + 0.03 };
    const put = smooth((t - up + 0.3) / 0.3);
    const from = taken < 1 ? lies : held, to = taken < 1 ? held : rest, k = taken < 1 ? taken : put;
    this.put('scissors', mix(from.x, to.x, k), mix(from.y, to.y, k), mix(from.z, to.z, k), -swing, Math.PI / 2, mix(lean, Math.PI / 2, down), small);
  },

  /** "Medicine is not a sweet. Take medicine only from Mummy or Papa.": he leaves both alone; mummy pours one small spoonful and holds it to his lips; he opens his mouth, and then he smiles. */
  medicine(t) {
    const { bottle, sweet, table, spots } = this.plan;
    const STOP = 2.6, TAKE = 3.6, POUR = 5.0, GIVE = 6.5;
    this.table.visible = true;
    this.sweet.visible = true;
    // The sweet hops as it is named: it is not the same thing at all.
    const named = during(t, 1.6, 3.0, 0.2);
    this.sweet.position.set(sweet.x, sweet.y + named * Math.abs(Math.sin((t - 1.6) * 5.2)) * 0.07, sweet.z);
    this.sweet.rotation.z = 0.12 * Math.sin(t * 5.2) * named;
    const taken = smooth((t - TAKE - 0.55) / 0.4);
    const small = mix(1, bottle.held, smooth((t - TAKE - 0.6) / 0.7));
    const tall = bottle.tall * small;
    const mid = { x: bottle.x, y: bottle.y + bottle.tall / 2, z: bottle.z };
    // The warm light behind the bottle while it stands there: medicine is to be careful with.
    this.warn(t, mid.x, mid.y, mid.z - 0.14, 1.0, (1 - taken) * (0.5 + 0.5 * during(t, 0.3, 1.8, 0.4) + 0.4 * during(t, STOP - 1.2, STOP + 1, 0.3)));

    const { boy, mummy } = spots.medicine;
    const child = this.people.boy, one = this.people.mummy;
    const { h, shoulderY } = one.size;
    // Where he stands to be given it: beside mummy, a quarter turned to her and three quarters to the child, so his face is seen.
    const by = { x: mummy.x - 0.5, z: mummy.z - 0.02 };
    const facing = this.towards(boy, { x: 0.1, z: table.z });
    const from = { x: boy.x - Math.sin(facing) * boy.back, z: boy.z - Math.cos(facing) * boy.back };
    const COME = GIVE - 1.3;
    const there = COME + Math.hypot(by.x - from.x, by.z - from.z) / PACE.walk;
    // The spoon is at his lips from `AT_LIPS`, and he has had it by `HAD`.
    const AT_LIPS = GIVE + 0.9, HAD = GIVE + 1.5;
    const give = smooth((t - GIVE) / 0.8);
    // First the spoon comes down to the height of his lips, still by mummy and turned away from him; only then does it turn and go along to them. Back, it goes the same way: away from him, and then up.
    const down = smooth((t - GIVE) / 0.45) * (1 - smooth((t - HAD - 0.5) / 0.5));
    const along = smooth((t - GIVE - 0.4) / 0.5) * (1 - smooth((t - HAD - 0.1) / 0.45));
    const happy = smooth((t - HAD - 0.25) / 0.5);
    // His lips, once he is there (until then, about where they will be).
    const mouth = b.set(by.x + 0.05, FLOOR + child.size.h * 0.8, by.z + 0.1);
    az.set(0.5, 0, 0.87);
    if (t < COME) {
      // He looks from the one to the other, and steps back: neither is his to take.
      const got = this.keepsBack(t, { ...boy, facing }, mid, STOP, { watch: mid });
      if (t > got + 0.2 && t < STOP - 0.3) { this.gaze('boy', sweet.x, sweet.y + 0.1, sweet.z); this.pose('boy'); }
    } else {
      // Round to mummy he comes, hands still behind him, and opens his mouth to the spoon she holds to his lips.
      const far = this.going('boy', t, COME, from, by);
      if (far >= 1) {
        this.at('boy', by.x, by.z, mix(this.towards(from, by), 0.5, smooth((t - there) / 0.4)));
        this.idle('boy', t);
        if (happy > 0.4) { this.atChild('boy', smooth((happy - 0.4) / 0.4)); this.nod('boy', t, HAD + 0.9, HAD + 1.9); }
      }
      this.behind('boy', 1);
      this.pose('boy');
      if (far >= 1) {
        this.lips('boy', mouth);
        this.mouth('boy', happy, during(t, AT_LIPS - 0.45, HAD + 0.1, 0.2));
      }
    }
    // The spoon stops a finger short of his lips: `bowl` is where its bowl is then, and it comes to him from mummy's side, never from above.
    const bowl = c.copy(mouth).addScaledVector(az, 0.045); bowl.y -= 0.012;

    // Mummy: a nod to him; then the bottle in one hand and the spoon in the other, one spoonful poured, and held to his lips.
    this.at('mummy', mummy.x, mummy.z, mix(mummy.facing, -0.5, along)); this.idle('mummy', t);
    this.atFace('mummy', 'boy', 0.8);
    const lying = { x: bottle.x - 0.3, y: table.top + 0.014, z: bottle.z + 0.07 };
    // The spoon is nine tenths of life size on the table and under the bottle, and half that at his lips.
    const size = mix(0.9, 0.5, give), reach = 0.215 * size;
    let swing = 0, tip = 0;
    this.spoon.position.set(lying.x, lying.y, lying.z);
    if (t < TAKE) {
      this.nod('mummy', t, STOP + 0.5, TAKE - 0.1);
      this.pose('mummy');
      this.mouth('mummy', during(t, STOP + 0.4, TAKE + 0.1, 0.3));
    } else {
      this.lean('mummy', 0.3 * during(t, TAKE, TAKE + 1.3, 0.45));
      const up = smooth((t - TAKE - 0.8) / 0.6);
      const pouring = during(t, POUR - 0.2, GIVE - 0.2, 0.4);
      // The bottle hand: down to the bottle, up, tipped over the spoon, and down by her side.
      const lifted = { x: mummy.x + 0.1, y: FLOOR + shoulderY * 0.98, z: mummy.z + h * 0.25 };
      const rested = { x: mummy.x + 0.3, y: FLOOR + h * 0.56, z: mummy.z + h * 0.14 };
      const away = smooth((t - GIVE + 0.1) / 0.6);
      const bx = mix(mix(mid.x, lifted.x, up), rested.x, away), byy = mix(mix(mid.y, lifted.y, up), rested.y, away), bz = mix(mix(mid.z, lifted.z, up), rested.z, away);
      this.reach('mummy', 1, bx, byy, bz, smooth((t - TAKE) / 0.6));
      // The spoon hand: up beside it, the bowl under the bottle's mouth; then down to the height of his lips and along to them, and back.
      const under = { x: lifted.x - 0.36, y: lifted.y - 0.16, z: lifted.z };
      const side = Math.hypot(mummy.x - bowl.x, mummy.z + 0.12 - bowl.z) || 1;
      const out = { x: bowl.x + ((mummy.x - bowl.x) / side) * reach, y: bowl.y - 0.02, z: bowl.z + ((mummy.z + 0.12 - bowl.z) / side) * reach };
      const sx = mix(mix(lying.x, under.x, up), out.x, along), sy = mix(mix(lying.y, under.y, up), out.y, down), sz = mix(mix(lying.z, under.z, up), out.z, along);
      this.reach('mummy', -1, sx, sy, sz, smooth((t - TAKE) / 0.6));
      if (t < POUR - 0.3) this.gaze('mummy', mid.x, mid.y, mid.z);
      else if (t < GIVE) this.gaze('mummy', under.x + 0.2, under.y, under.z);
      else if (happy < 0.5) this.atFace('mummy', 'boy');
      else { this.atChild('mummy'); this.nod('mummy', t, HAD + 1.0, HAD + 1.9); }
      this.pose('mummy');
      this.mouth('mummy', happy);
      if (taken > 0) {
        // The bottle, held by its middle, tips over towards the spoon.
        this.hand('mummy', 1, a);
        tip = 1.72 * pouring;
        const cx = mix(mid.x, a.x, taken), cy = mix(mid.y, a.y + 0.01, taken), cz = mix(mid.z, a.z + 0.03, taken);
        this.put('syrup', cx + Math.sin(tip) * tall / 2, cy - Math.cos(tip) * tall / 2, cz, 0, -0.35, tip, small);
        const lip = { x: cx - Math.sin(tip) * tall / 2, y: cy + Math.cos(tip) * tall / 2, z: cz };
        this.hand('mummy', -1, a);
        // The spoon: the bowl is turned in under the bottle to be filled, and out towards him to be given.
        swing = Math.PI * up * (1 - along);
        this.spoon.position.set(mix(lying.x, a.x, taken), mix(lying.y, a.y + 0.012, taken), mix(lying.z, a.z + 0.03, taken));
        // A drop from the bottle's mouth into the spoon.
        const fall = (t - POUR - 0.2) / 0.4;
        if (fall > 0 && fall < 1) {
          this.drop.visible = true;
          this.drop.position.set(lip.x, mix(lip.y, this.spoon.position.y + 0.02, fall * fall), lip.z);
        }
      }
    }
    this.spoon.visible = true;
    this.spoon.scale.setScalar(size);
    this.spoon.rotation.set(0, swing, 0);
    if (along > 0) {
      // Held out to him it points at his lips, and it is the bowl that is put in its place: it cannot go past them.
      a.copy(bowl).sub(this.spoon.position);
      const far = a.length() || 1;
      this.spoon.rotation.set(0, mix(Math.PI, Math.atan2(a.z, -a.x), along), -Math.asin(a.y / far) * along);
      a.multiplyScalar(-reach / far).add(bowl);
      this.spoon.position.lerp(a, along * along);
    }
    // The medicine is in the spoon from when it is poured until he has had it.
    this.spoon.userData.blob.visible = t > POUR + 0.55 && t < HAD;
    this.watching(t, during(t, STOP - 0.9, STOP + 1.5, 0.3), during(t, HAD + 0.3, 99, 0.4));
  },

  /** "Never climb on the balcony wall. You can fall down!": the teddy wobbles on the chair; mummy pulls it away; the boy looks out with his feet on the floor. */
  balcony(t) {
    const { balcony, spots } = this.plan;
    const { chair, rail } = balcony;
    const COME = 1.2, PULL = 3.7, DONE = 5.3, LOOK = 5.0;
    this.window.visible = false;
    this.town.visible = true;
    this.rail.visible = true;
    // The chair by the railing, and where it is pulled to.
    const k = smooth((t - PULL) / (DONE - PULL));
    const at = { x: mix(chair.x, chair.away.x, k), z: mix(chair.z, chair.away.z, k) };
    this.put('chair', at.x, FLOOR, at.z);
    // The teddy up on it by the rail: he rocks more and more, until the chair is taken away.
    const wild = smooth(t / 3.0) * (1 - smooth((t - PULL + 0.2) / 0.9));
    const rock = (0.08 + 0.2 * wild) * Math.sin(t * 5.4) * (0.25 + 0.75 * wild) + 0.05 * Math.sin(t * 2.2);
    const grow = balcony.teddy.scale / this.plan.teddy.scale;
    this.teddy(at.x, FLOOR + chair.seat + 0.03 * wild * Math.abs(Math.sin(t * 5.4)), at.z + 0.02, { rock, grow, turn: 0.15 });
    this.warn(t, chair.x, rail.high + 0.12, rail.z + 0.08, 1.5, 0.9 * (1 - k) * smooth(t / 1.0));

    // The boy: his hands go up to his face; once the chair is away he walks to the railing and holds it, both feet down.
    const { boy, mummy } = spots.balcony;
    const child = this.people.boy, one = this.people.mummy;
    let glad = 0;
    if (t < LOOK) {
      this.at('boy', boy.x, boy.z, this.towards(boy, chair) - 0.35); this.idle('boy', t);
      const oh = during(t, 0.8, PULL + 0.5, 0.4);
      for (let s = 1; s >= -1; s -= 2) this.hold('boy', s, child.size.h * 0.06, child.size.shoulderY + child.size.h * 0.04, child.size.h * 0.13, oh, 0.9);
      this.gaze('boy', at.x, chair.seat + 0.6, at.z);
    } else {
      const by = boy.rail;
      const far = this.going('boy', t, LOOK, boy, by);
      if (far >= 1) {
        const since = t - LOOK - Math.hypot(by.x - boy.x, by.z - boy.z) / PACE.walk;
        this.at('boy', by.x, by.z, mix(this.towards(boy, by), Math.PI, smooth(since / 0.5))); this.idle('boy', t);
        const on = smooth((since - 0.2) / 0.6);
        for (let s = 1; s >= -1; s -= 2) this.reach('boy', s, by.x - s * 0.17, FLOOR + rail.high + 0.02, rail.z + 0.08, on);
        // He looks out, then round at the child.
        if (since > 1.5) child.pose[AT.head + 1] += 1.15 * smooth((since - 1.5) / 0.5);
        glad = smooth((since - 1.6) / 0.5);
      }
    }
    this.pose('boy');
    this.mouth('boy', glad);

    // Mummy: in from the right, both hands on the chair, and back she steps with it.
    const moved = { x: at.x - chair.x, z: at.z - chair.z };
    const stood = { x: mummy.x + moved.x, z: mummy.z + moved.z };
    if (t < PULL) {
      const far = this.going('mummy', t, COME, mummy.from, mummy);
      if (far >= 1) { this.at('mummy', mummy.x, mummy.z, this.towards(mummy, chair)); this.idle('mummy', t); }
    } else if (t < DONE) {
      this.at('mummy', stood.x, stood.z, this.towards(mummy, chair));
      walk(one, one.pose, 50 - Math.hypot(moved.x, moved.z), this.gaits.mummy, t, 5);
    } else {
      this.at('mummy', stood.x, stood.z, mix(this.towards(mummy, chair), -0.5, smooth((t - DONE - 0.3) / 0.6))); this.idle('mummy', t);
    }
    const hands = during(t, PULL - 0.75, DONE + 0.3, 0.4);
    if (hands > 0) {
      this.lean('mummy', 0.14 * hands);
      for (let s = 1; s >= -1; s -= 2) this.reach('mummy', s, at.x + 0.27, FLOOR + 0.78, at.z + s * 0.15, hands);
    }
    if (t < DONE + 0.6) this.gaze('mummy', at.x, chair.seat + 0.6, at.z);
    else { this.atFace('mummy', 'boy'); this.nod('mummy', t, DONE + 1.2, DONE + 2.8); }
    this.pose('mummy');
    this.mouth('mummy', smooth((t - DONE - 0.6) / 0.5));
  },

  /** "The floor is wet. Walk slowly, do not run!": he comes running, stops short, and goes round the shining floor in tiny slow steps, arms out, eyes on the floor. */
  wet(t) {
    const { spots, wet } = this.plan;
    const { boy, mummy } = spots.wet;
    const child = this.people.boy, one = this.people.mummy;
    const path = boy.path;
    const STOP = Math.hypot(path[0].x - boy.run.x, path[0].z - boy.run.z) / PACE.run, START = STOP + 1.2;
    // The wet floor: its shine slides slowly to and fro, and it twinkles.
    this.pool.visible = true;
    this.pool.userData.shines.forEach((shine, i) => {
      shine.userData.x ??= shine.position.x;
      shine.position.x = shine.userData.x + 0.09 * Math.sin(t * 0.9 + i * 2);
      shine.material.opacity = 0.78 + 0.18 * Math.sin(t * 2.3 + i * 1.7);
    });
    this.pool.userData.twinkles.forEach((star, i) => {
      const [dx, dz] = [[-0.95, 0.1], [-0.35, -0.16], [0.2, 0.14], [0.75, -0.08], [1.05, 0.12]][i];
      this.twinkle(star, t, wet.x + dx, FLOOR + 0.07, wet.z + dz, 0.3, 2.1, i * 1.9);
    });
    const ended = START + this.round / PACE.careful;
    let glad = 0;
    if (t < STOP) {
      // Running in.
      this.going('boy', t, 0, boy.run, path[0], PACE.run, this.running);
    } else {
      // Along the path in tiny slow steps, round the front of the wet floor.
      let left = Math.max(0, (t - START) * PACE.careful);
      let i = 0;
      while (i < path.length - 2) {
        const long = Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z);
        if (left <= long) break;
        left -= long; i += 1;
      }
      const from = path[i], to = path[i + 1];
      const k = Math.min(1, left / Math.hypot(to.x - from.x, to.z - from.z));
      const done = t >= ended;
      // He goes along it sideways on to the child, a quarter turned to them, so his face and both arms are seen.
      const turn = this.towards(from, to), shown = mix(turn, turn > 0 ? Math.min(turn, 0.95) : turn, smooth((t - START) / 0.6));
      this.at('boy', mix(from.x, to.x, k), mix(from.z, to.z, k), done ? mix(shown, 0.2, smooth((t - ended) / 0.5)) : shown);
      const ahead = { x: child.mesh.position.x + Math.sin(turn) * 0.4, z: child.mesh.position.z + Math.cos(turn) * 0.4 };
      if (t < START) {
        // Stopped short, back on his heels, arms out, looking at the wet floor.
        this.idle('boy', t);
        this.lean('boy', -0.14 * during(t, STOP, START + 0.2, 0.3));
        this.balance('boy', t, during(t, STOP, 99, 0.3));
        this.gaze('boy', wet.x - 0.9, 0, wet.z + 0.2);
      } else if (!done) {
        walk(child, child.pose, (t - START) * PACE.careful, this.careful, t, 3);
        this.balance('boy', t, 1);
        // Eyes on the floor just ahead of his feet.
        this.gaze('boy', ahead.x, 0.02, ahead.z + 0.12);
      } else {
        this.idle('boy', t);
        this.balance('boy', t, 1 - smooth((t - ended) / 0.5));
        this.atChild('boy');
        glad = smooth((t - ended) / 0.5);
      }
    }
    this.pose('boy');
    this.mouth('boy', glad);
    // Mummy by her mop and bucket: her hand up as he runs in; then she watches him go carefully and nods, and claps when he is round.
    this.at('mummy', mummy.x, mummy.z, mummy.facing); this.idle('mummy', t);
    this.atFace('mummy', 'boy');
    this.palm('mummy', child.mesh.position, during(t, 0.1, START + 0.1, 0.3));
    this.nod('mummy', t, START + 1.2, START + 2.6);
    this.nod('mummy', t, START + 5.0, START + 6.4);
    clap(one, one.pose, t, during(t, ended + 0.1, 99, 0.4));
    this.pose('mummy');
    this.mouth('mummy', during(t, START + 0.9, 99, 0.5));
    // Her mop stands in its bucket.
    this.put('mop', wet.bucket.x + 0.03, FLOOR + 0.05, wet.bucket.z, 0, 0, -0.13);
    this.watching(t, during(t, 0.1, START, 0.3), during(t, START + 1.0, 99, 0.4));
  },

  /** "Be careful, and stay safe at home!": the teddy is in his arms, mummy's hand rests on his head, and she waves. */
  bye(t) {
    const { boy, mummy } = this.plan.spots.bye;
    const child = this.people.boy, one = this.people.mummy;
    const { stool } = this.plan.spots.socket;
    const small = stool.teddy / this.plan.teddy.scale, tall = this.plan.teddy.tall * stool.teddy;
    // The boy rocks his teddy from side to side, and lifts it a little to the child: "bye!".
    const rock = Math.sin(t * 2.4), lift = 0.05 * during(t, 2.2, 99, 0.5) * (0.5 + 0.5 * Math.sin(t * 4.2));
    this.at('boy', boy.x, boy.z, boy.facing + 0.09 * rock); this.idle('boy', t);
    const ted = { x: boy.x + 0.02, y: FLOOR + child.size.h * 0.42 + lift, z: boy.z + child.size.h * 0.14 };
    for (let s = 1; s >= -1; s -= 2) this.reach('boy', s, ted.x + s * 0.11, ted.y + tall * 0.42, ted.z + 0.01, 1);
    this.atChild('boy');
    child.pose[AT.head + 2] += 0.08 * rock;
    this.nod('boy', t, 3.4, 4.6);
    this.pose('boy');
    this.mouth('boy', during(t, 0.2, 99, 0.4));
    this.teddy(ted.x, ted.y, ted.z, { turn: 0.06, rock: 0.07 * rock, grow: small });
    // Mummy close beside him: one hand resting on his head, the other waving.
    this.at('mummy', mummy.x, mummy.z, mummy.facing); this.idle('mummy', t + 1.3);
    this.onHead('boy', 0.225, 0.01, a);
    const pat = 0.012 * Math.max(0, Math.sin(t * 3.1));
    this.reach('mummy', -1, a.x + 0.07, a.y - 0.02 + pat, a.z - 0.02, 1);
    wave(one, one.pose, t + 0.5, 0.85 * during(t, 1.2, 99), 1);
    this.atChild('mummy');
    one.pose[AT.head + 2] -= 0.07;
    this.pose('mummy');
    this.mouth('mummy', during(t, 0.4, 99, 0.4));
  },

  /* ------------------------------------------------------------ frames -- */

  /** A new page: blink the view dark for a moment, and keep showing the old one until it is dark. */
  turned(act) {
    const fade = document.querySelector('[view-fade]')?.components?.['view-fade'];
    if (!this.shown || act === this.shown) {
      // Gone back to the page that was showing before the turn was done (a
      // lesson paused mid-turn, then sent back): open the view again.
      if (this.turning !== null) { this.turning = null; fade?.to(0); }
      return true;
    }
    if (!fade) return true;
    this.turning ??= performance.now();
    if (performance.now() - this.turning < PAGE) { fade.to(1); return false; }
    this.turning = null;
    fade.to(0);
    return true;
  },

  tick() {
    if (!this.people) return;
    let into = stepSeconds();
    let act = this.acts[Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1))] ?? 'hello';
    if (!this.turned(act)) {
      act = this.shown;
      into = this.reached + (performance.now() - this.since) / 1000;
    } else if (act !== this.shown || into < this.reached) {
      this.shown = act;
    }
    this.reached = into;
    this.since = performance.now();

    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();
    for (const one of Object.values(this.people)) one.mesh.visible = false;
    for (const set of this.sets) set.visible = false;
    this.window.visible = true;
    this.table.position.z = 0;
    // Each thing of the lesson's that was moved goes back where the lesson stood it.
    for (const [id, home] of Object.entries(this.homes)) {
      const o = document.getElementById(id)?.object3D;
      if (!o) continue;
      o.position.copy(home.at); o.rotation.copy(home.turn); o.scale.copy(home.size);
    }
    /** How long the way round the wet floor is. */
    this.round ??= this.plan.spots.wet.boy.path.reduce((sum, p, i, all) => (i ? sum + Math.hypot(p.x - all[i - 1].x, p.z - all[i - 1].z) : 0), 0);

    this[act](into);
  },
});
