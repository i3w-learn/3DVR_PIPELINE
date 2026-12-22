/**
 * The children's tooth clinic of the our-teeth lesson, and what happens in it
 * on each step:
 *
 *   hello    the girl and the dentist wave; the friendly tooth on the counter bobs and smiles
 *   milk     the dentist shows the big model of the teeth: a milk tooth wobbles, falls out, and a new one grows in its place
 *   front    the front teeth of the model light up and bite; the girl bites an apple, and the bite is gone from it
 *   back     the back teeth light up and grind; the girl chews
 *   brush    the girl brushes her teeth at the basin, in front of the mirror, with froth at her mouth
 *   updown   the dentist brushes the big model with a big brush: up and down, then round and round
 *   rinse    the girl drinks from her cup, swishes, and spits into the basin
 *   sweets   sweets on the plate: the friendly tooth frowns, shivers, and brown spots come on it
 *   fruit    fruit on the plate: the spots go, it smiles, it shines and hops
 *   dentist  the girl sits in the dentist's chair under the lamp; the dentist looks in her mouth with a little mirror
 *   bye      everybody waves, and the friendly tooth hops
 *
 * The sweets and the fruit are models, and the lesson's own (they are shown
 * on their steps by tools/build/ourteeth.js), and so are the toys, the plant
 * and the trees in the garden; everything else is drawn here.
 *
 * The room is made to be a place a child likes to be in: sunny yellow walls
 * with a sea-green band and stars, painted over a photograph of real plaster
 * so they are walls and not sheets of colour; cream and green floor tiles; a
 * window onto the garden with orange curtains; posters; an orange dentist's
 * chair with its lamp, tray and rinsing bowl; cupboards with orange and blue
 * doors; balloons, a sofa, a blue door. The walls and the ceiling throw no
 * shadow, so the sun comes in over the wall behind the child and every chair,
 * cupboard and person throws a dark one on the tiles.
 *
 * The child is walked to what each step is about (`stand` in the lesson,
 * `stands` in the plan); what happens on a step waits for the walk (`walks`),
 * as the voice does.
 *
 * As in airlife.js, nothing here remembers anything: each frame everything is
 * asked "it is second 3 of the step called `rinse`, where are you?", and the
 * answer is a sum. So a paused lesson holds still, a step gone back to starts
 * again, and thirty headsets agree. Each step is one page, and between two
 * pages the view blinks (see `turned`).
 *
 * Where everything stands is `teethPlan` in teeth-plan.js; `acts` is what
 * happens on each step, written into the place by tools/build/ourteeth.js.
 */

import { ACTS, teethPlan } from './teeth-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { lookAt, stand, wave } from './people-moves.js';
import { AT, graspAt, plant, still, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
const lerp = (a, b, k) => a + (b - a) * k;
/** How long the dark of a turned page lasts, in milliseconds. */
const PAGE = 230;
/** Where on a person their mouth is, as parts of their height from the joint of the head. */
const MOUTH = { up: 0.056, out: 0.082 };
const DROPS = 22;

const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
const ahead = new THREE.Vector3(), side = new THREE.Vector3(), over = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const dummy = new THREE.Object3D();
const WHITE = new THREE.Color('#ffffff'), GOLD = new THREE.Color('#ffc23a');

const box = (w, h, d, x, y, z, color, more = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, more), color });
const ball = (r, x, y, z, color, sx = 1, sy = 1, sz = 1) => ({ geometry: new THREE.SphereGeometry(r, 12, 9), matrix: place(x, y, z, { sx, sy, sz }), color });

/** One mesh of merged parts, in the shared flat material. */
function thing(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A mesh in a material of its own. */
function shaded(geometry, material, shadow = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* ----------------------------------------------------------- the place -- */

const TAU = Math.PI * 2;
/** Dots of canvas to a metre of wall or floor. */
const DOTS = 150;
const tinted = (color, rough = 0.6, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

/** A photograph of a real surface (app/assets/textures), fetched once. */
const photos = {};
function photo(file) {
  photos[file] ??= new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = `assets/textures/${file}`;
  });
  return photos[file];
}

/**
 * A painted surface, `wide` by `high` metres: `paint` draws the colours, and
 * the photograph of real plaster (or of a cement floor) is laid over them, so
 * a wall is a painted WALL, with the marks of the trowel in it, and not a
 * sheet of colour. `each` is how many metres one copy of the photograph covers.
 */
function paintedTexture(wide, high, paint, file = 'plaster_color.jpg', each = 2.4, much = 0.72) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(wide * DOTS); canvas.height = Math.round(high * DOTS);
  const c = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  paint(c, canvas.width, canvas.height);
  photo(file).then((image) => {
    if (!image) return;
    const size = each * DOTS;
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.globalAlpha = much;
    for (let x = 0; x < canvas.width; x += size) for (let y = 0; y < canvas.height; y += size) c.drawImage(image, x, y, size, size);
    // The photograph is a pale grey; twice over would dull the paint, so lift it back a little.
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'soft-light';
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(0, 0, canvas.width, canvas.height);
    c.restore();
    texture.needsUpdate = true;
  });
  return texture;
}

/** A flat sheet that takes shadows and throws none. */
function sheet(geometry, material) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = true;
  return mesh;
}

/** A box with its edges rounded off: `w` across, `h` up, `d` front to back. */
function soft(w, h, d, r, material) {
  const shape = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  shape.absarc(x, y, r, 0, Math.PI / 2); shape.absarc(-x, y, r, Math.PI / 2, Math.PI);
  shape.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); shape.absarc(x, -y, r, Math.PI * 1.5, TAU);
  const bevel = Math.min(r, d / 4);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: d - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 5 });
  geometry.translate(0, 0, -(d - 2 * bevel) / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** Wood: a warm brown with the grain of a plank drawn along it. */
let grain = null;
function wood(tint = '#ffffff') {
  if (!grain) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const c = canvas.getContext('2d');
    c.fillStyle = '#c69256'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i += 1) {
      const y = (i * 97) % 256;
      c.strokeStyle = i % 3 === 0 ? 'rgba(90,52,20,0.32)' : 'rgba(240,200,150,0.25)';
      c.lineWidth = 1 + (i % 4);
      c.beginPath(); c.moveTo(0, y);
      for (let x = 0; x <= 256; x += 32) c.lineTo(x, y + 5 * Math.sin((x + i * 31) / 41));
      c.stroke();
    }
    grain = new THREE.CanvasTexture(canvas);
    grain.colorSpace = THREE.SRGBColorSpace;
    grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  }
  return new THREE.MeshStandardMaterial({ map: grain, color: tint, roughness: 0.55 });
}

/** The colours of the room. */
const PAINT = { wall: '#ffd033', dado: '#12a594', star: '#5fd6c6', floorA: '#fff0d2', floorB: '#a9e4d8', joint: '#b9ae99', trim: '#fffaf0' };
const DADO = 1.05;

/** A wall's paint: sunny yellow above, sea green below with a white line along its top and a row of pale stars. */
function wallPaint(c, w, h) {
  const dado = DADO * DOTS;
  c.fillStyle = PAINT.wall; c.fillRect(0, 0, w, h);
  c.fillStyle = PAINT.dado; c.fillRect(0, h - dado, w, dado);
  c.fillStyle = PAINT.star;
  for (let x = 40, i = 0; x < w; x += 96, i += 1) {
    const y = h - dado * (i % 2 ? 0.36 : 0.66), r = i % 2 ? 15 : 20;
    c.beginPath();
    for (let k = 0; k < 10; k += 1) { const q = (k * TAU) / 10 - Math.PI / 2, rr = k % 2 ? r * 0.45 : r; c[k ? 'lineTo' : 'moveTo'](x + Math.cos(q) * rr, y + Math.sin(q) * rr); }
    c.fill();
  }
}

/** The posters: each a painter for a sheet 400 dots wide and 500 high. */
const face = (c, x, y, s, glad = true) => {
  c.fillStyle = '#22303c';
  for (const k of [-1, 1]) { c.beginPath(); c.ellipse(x + k * 26 * s, y, 8 * s, 11 * s, 0, 0, TAU); c.fill(); }
  c.fillStyle = '#ff9db0';
  for (const k of [-1, 1]) { c.beginPath(); c.ellipse(x + k * 46 * s, y + 22 * s, 12 * s, 7 * s, 0, 0, TAU); c.fill(); }
  c.strokeStyle = '#d6332b'; c.lineWidth = 6 * s; c.lineCap = 'round';
  c.beginPath(); if (glad) c.arc(x, y + 14 * s, 24 * s, 0.15 * Math.PI, 0.85 * Math.PI); else c.arc(x, y + 44 * s, 20 * s, 1.2 * Math.PI, 1.8 * Math.PI); c.stroke();
};
const toothShape = (c, x, y, s, fill = '#ffffff') => {
  c.fillStyle = fill; c.strokeStyle = '#9fb7c9'; c.lineWidth = 5 * s; c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x - 70 * s, y - 40 * s);
  c.bezierCurveTo(x - 80 * s, y - 110 * s, x - 10 * s, y - 100 * s, x, y - 82 * s);
  c.bezierCurveTo(x + 10 * s, y - 100 * s, x + 80 * s, y - 110 * s, x + 70 * s, y - 40 * s);
  c.bezierCurveTo(x + 66 * s, y + 10 * s, x + 56 * s, y + 90 * s, x + 34 * s, y + 92 * s);
  c.bezierCurveTo(x + 16 * s, y + 92 * s, x + 20 * s, y + 30 * s, x, y + 30 * s);
  c.bezierCurveTo(x - 20 * s, y + 30 * s, x - 16 * s, y + 92 * s, x - 34 * s, y + 92 * s);
  c.bezierCurveTo(x - 56 * s, y + 90 * s, x - 66 * s, y + 10 * s, x - 70 * s, y - 40 * s);
  c.fill(); c.stroke();
};
const brushShape = (c, x, y, long, turn, colour) => {
  c.save(); c.translate(x, y); c.rotate(turn);
  c.fillStyle = colour; c.beginPath(); c.roundRect(-long / 2, -9, long, 18, 9); c.fill();
  c.fillStyle = '#ffffff'; c.strokeStyle = '#9fb7c9'; c.lineWidth = 2;
  c.beginPath(); c.roundRect(long / 2 - 62, -30, 56, 24, 5); c.fill(); c.stroke();
  c.restore();
};
const title = (c, text, y, colour, size = 54) => {
  c.fillStyle = colour; c.font = `bold ${size}px "Comic Sans MS", "Chalkboard SE", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, 200, y);
};
const POSTERS = {
  /** A big glad tooth with its brush. */
  smile(c) {
    c.fillStyle = '#7cc4f5'; c.fillRect(0, 0, 400, 500);
    c.fillStyle = '#a5d8ff'; for (const [x, y, r] of [[60, 70, 34], [330, 110, 26], [70, 420, 28], [340, 400, 36]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    toothShape(c, 200, 240, 1.25); face(c, 200, 200, 1.25);
    brushShape(c, 290, 380, 190, -0.5, '#ff7043');
    title(c, 'SMILE!', 460, '#ffffff', 60);
  },
  /** Morning and night: a sun and a moon, and a brush under each. */
  twice(c) {
    c.fillStyle = '#fff3bf'; c.fillRect(0, 0, 400, 250);
    c.fillStyle = '#364fc7'; c.fillRect(0, 250, 400, 250);
    c.fillStyle = '#ffa94d'; c.beginPath(); c.arc(120, 110, 56, 0, TAU); c.fill();
    c.strokeStyle = '#ffa94d'; c.lineWidth = 12; c.lineCap = 'round';
    for (let i = 0; i < 10; i += 1) { const q = (i * TAU) / 10; c.beginPath(); c.moveTo(120 + Math.cos(q) * 72, 110 + Math.sin(q) * 72); c.lineTo(120 + Math.cos(q) * 96, 110 + Math.sin(q) * 96); c.stroke(); }
    brushShape(c, 290, 150, 170, -0.25, '#20c997');
    c.fillStyle = '#ffe066'; c.beginPath(); c.arc(120, 370, 56, 0, TAU); c.fill();
    c.fillStyle = '#364fc7'; c.beginPath(); c.arc(146, 352, 50, 0, TAU); c.fill();
    c.fillStyle = '#ffe066'; for (const [x, y] of [[220, 300], [330, 290], [270, 350], [360, 380]]) { c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); }
    brushShape(c, 290, 430, 170, -0.25, '#ff8787');
    title(c, '2', 215, '#e8590c', 70);
  },
  /** Good food and bad: an apple and a carrot with a tick, sweets with a cross. */
  food(c) {
    c.fillStyle = '#ebfbee'; c.fillRect(0, 0, 400, 250);
    c.fillStyle = '#fff0f6'; c.fillRect(0, 250, 400, 250);
    c.fillStyle = '#e03131'; c.beginPath(); c.arc(105, 130, 56, 0, TAU); c.fill();
    c.fillStyle = '#2f9e44'; c.beginPath(); c.ellipse(128, 66, 26, 11, -0.6, 0, TAU); c.fill();
    c.fillStyle = '#fd7e14'; c.beginPath(); c.moveTo(190, 80); c.lineTo(250, 70); c.lineTo(230, 200); c.fill();
    c.fillStyle = '#2f9e44'; c.fillRect(206, 46, 10, 34); c.fillRect(224, 40, 10, 36);
    c.strokeStyle = '#2f9e44'; c.lineWidth = 20; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(290, 130); c.lineTo(320, 165); c.lineTo(372, 90); c.stroke();
    c.fillStyle = '#f783ac'; c.beginPath(); c.arc(100, 350, 50, 0, TAU); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 9; c.beginPath(); c.arc(100, 350, 30, 0, TAU * 0.8); c.stroke();
    c.strokeStyle = '#a0522d'; c.lineWidth = 10; c.beginPath(); c.moveTo(100, 400); c.lineTo(100, 470); c.stroke();
    c.fillStyle = '#7950f2'; c.beginPath(); c.roundRect(170, 322, 76, 54, 10); c.fill();
    c.beginPath(); c.moveTo(170, 349); c.lineTo(146, 326); c.lineTo(146, 372); c.fill();
    c.beginPath(); c.moveTo(246, 349); c.lineTo(270, 326); c.lineTo(270, 372); c.fill();
    c.strokeStyle = '#e03131'; c.lineWidth = 20;
    c.beginPath(); c.moveTo(300, 310); c.lineTo(370, 390); c.moveTo(370, 310); c.lineTo(300, 390); c.stroke();
  },
  /** How tall are you: a giraffe beside a ruler. */
  tall(c) {
    c.fillStyle = '#e7f5ff'; c.fillRect(0, 0, 400, 500);
    c.fillStyle = '#ffd43b'; c.fillRect(150, 110, 54, 330);
    c.beginPath(); c.ellipse(190, 90, 62, 40, -0.3, 0, TAU); c.fill();
    c.fillStyle = '#e67700'; for (const [x, y] of [[166, 160], [186, 220], [164, 280], [188, 340], [168, 400]]) { c.beginPath(); c.ellipse(x, y, 13, 16, 0, 0, TAU); c.fill(); }
    c.fillStyle = '#22303c'; c.beginPath(); c.arc(206, 80, 7, 0, TAU); c.fill();
    c.strokeStyle = '#e67700'; c.lineWidth = 8; c.beginPath(); c.moveTo(160, 56); c.lineTo(152, 26); c.moveTo(186, 52); c.lineTo(188, 22); c.stroke();
    c.fillStyle = '#69db7c'; c.fillRect(0, 440, 400, 60);
    c.strokeStyle = '#1c7ed6'; c.lineWidth = 6; c.beginPath(); c.moveTo(300, 30); c.lineTo(300, 440); c.stroke();
    c.lineWidth = 5; for (let i = 0; i <= 10; i += 1) { c.beginPath(); c.moveTo(300, 440 - i * 41); c.lineTo(i % 2 ? 326 : 346, 440 - i * 41); c.stroke(); }
  },
};

/** A poster in a white frame, standing just off a wall. */
function poster(kind, wide, high) {
  const canvas = document.createElement('canvas');
  canvas.width = 400; canvas.height = 500;
  POSTERS[kind](canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const group = new THREE.Group();
  const frame = soft(wide + 0.08, high + 0.08, 0.035, 0.015, tinted(PAINT.trim, 0.5));
  frame.userData.castShadow = false;
  const picture = sheet(new THREE.PlaneGeometry(wide, high), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.75 }));
  picture.position.z = 0.02;
  group.add(frame, picture);
  return group;
}

/** A curtain that hangs in folds: `wide` across, `long` down from its rod at 0. */
function curtain(wide, long, colour) {
  const geometry = new THREE.PlaneGeometry(wide, long, 24, 1);
  const at = geometry.getAttribute('position');
  for (let i = 0; i < at.count; i += 1) at.setZ(i, 0.035 * Math.sin((at.getX(i) / wide) * TAU * 3.5));
  geometry.translate(0, -long / 2, 0);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.95, side: THREE.DoubleSide }));
  mesh.userData.castShadow = false;
  return mesh;
}

/**
 * The shell of the room: a tiled floor, four painted walls with a window in
 * the far one, the ceiling and its lamps, the woodwork along the walls, and
 * the posters. None of it throws a shadow, so the sun comes in over the
 * window wall and every chair and person throws theirs on the floor.
 */
function shell(plan) {
  const { room, window: win } = plan;
  const wide = room.right - room.left, deep = room.near - room.back, mid = (room.left + room.right) / 2, midZ = (room.near + room.back) / 2;
  const group = new THREE.Group();

  // The floor: big tiles, cream and pale sea green, with the grain of real cement in them.
  const tile = 0.6;
  const floor = sheet(new THREE.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({
    map: paintedTexture(wide, deep, (c, w, h) => {
      const side = tile * DOTS;
      for (let i = 0; i * side < w; i += 1) for (let j = 0; j * side < h; j += 1) {
        c.fillStyle = (i + j) % 2 ? PAINT.floorB : PAINT.floorA;
        c.fillRect(i * side, j * side, side, side);
      }
      c.strokeStyle = PAINT.joint; c.lineWidth = 2.5;
      for (let x = 0; x <= w; x += side) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      for (let y = 0; y <= h; y += side) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    }, 'paving_color.jpg', 1.8, 1),
    roughness: 0.5,
  }));
  floor.position.set(mid, 0.012, midZ);
  group.add(floor);

  // The far wall, with the window cut out of it.
  // A wall gives back a little of its own colour whatever the light, so the one the sun never reaches is still yellow and not khaki.
  const wallOf = (span) => { const map = paintedTexture(span, room.high, wallPaint); return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.36, roughness: 0.92 }); };
  const shape = new THREE.Shape([new THREE.Vector2(room.left, 0), new THREE.Vector2(room.right, 0), new THREE.Vector2(room.right, room.high), new THREE.Vector2(room.left, room.high)]);
  shape.holes.push(new THREE.Path([new THREE.Vector2(win.x - win.w / 2, win.low), new THREE.Vector2(win.x - win.w / 2, win.low + win.h), new THREE.Vector2(win.x + win.w / 2, win.low + win.h), new THREE.Vector2(win.x + win.w / 2, win.low)]));
  const far = new THREE.ShapeGeometry(shape), uv = far.getAttribute('uv'), xy = far.getAttribute('position');
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, (xy.getX(i) - room.left) / wide, xy.getY(i) / room.high);
  const back = sheet(far, wallOf(wide));
  back.position.z = room.back;
  group.add(back);
  // The two side walls and the wall behind the child.
  for (const s of [-1, 1]) {
    const wall = sheet(new THREE.PlaneGeometry(deep, room.high), wallOf(deep));
    wall.position.set(s < 0 ? room.left : room.right, room.high / 2, midZ);
    wall.rotation.y = -s * Math.PI / 2;
    group.add(wall);
  }
  const near = sheet(new THREE.PlaneGeometry(wide, room.high), wallOf(wide));
  near.position.set(mid, room.high / 2, room.near);
  near.rotation.y = Math.PI;
  group.add(near);
  // The ceiling.
  // The sun never reaches the ceiling: it is lit by the room, so it gives back most of its own white.
  const lid = paintedTexture(wide, deep, (c, w, h) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); });
  const ceiling = sheet(new THREE.PlaneGeometry(wide, deep).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map: lid, emissiveMap: lid, emissive: '#ffffff', emissiveIntensity: 0.62, roughness: 0.95 }));
  ceiling.position.set(mid, room.high, midZ);
  ceiling.userData.receiveShadow = false;
  group.add(ceiling);

  // The woodwork, all white: a skirting board, a rail along the top of the green, and a cornice under the ceiling.
  const parts = [];
  const runs = [[0.09, 0.03, 0.045], [0.07, 0.045, DADO], [0.1, 0.06, room.high - 0.05]];
  for (const [tall, out, y] of runs) {
    for (const s of [-1, 1]) parts.push(box(out, tall, deep, (s < 0 ? room.left : room.right) - s * out / 2, y, midZ, PAINT.trim));
    parts.push(box(wide, tall, out, mid, y, room.near - out / 2, PAINT.trim));
    // Along the far wall, not across the window.
    if (y > win.low && y < win.low + win.h) {
      parts.push(box(win.x - win.w / 2 - room.left, tall, out, (room.left + win.x - win.w / 2) / 2, y, room.back + out / 2, PAINT.trim));
      parts.push(box(room.right - win.x - win.w / 2, tall, out, (room.right + win.x + win.w / 2) / 2, y, room.back + out / 2, PAINT.trim));
    } else parts.push(box(wide, tall, out, mid, y, room.back + out / 2, PAINT.trim));
  }
  // Round the window: a deep white sill, and the sides and top of the hole in the wall.
  parts.push(box(win.w + 0.24, 0.05, 0.26, win.x, win.low - 0.025, room.back - 0.02, PAINT.trim));
  parts.push(box(win.w + 0.16, 0.08, 0.2, win.x, win.low + win.h + 0.04, room.back - 0.08, PAINT.trim));
  for (const s of [-1, 1]) parts.push(box(0.08, win.h, 0.2, win.x + s * (win.w / 2 + 0.04), win.low + win.h / 2, room.back - 0.08, PAINT.trim));
  // The curtain rod, and a flower pot on the sill.
  parts.push(rod([win.x - win.w / 2 - 0.3, win.low + win.h + 0.2, room.back + 0.1], [win.x + win.w / 2 + 0.3, win.low + win.h + 0.2, room.back + 0.1], 0.016, '#b0793f', 8));
  parts.push({ geometry: new THREE.CylinderGeometry(0.075, 0.055, 0.11, 14), matrix: place(win.x + 0.38, win.low + 0.055, room.back + 0.03), color: '#e8590c' });
  for (const [dx, dy, r, colour] of [[0, 0.17, 0.06, '#f03e7b'], [-0.06, 0.13, 0.045, '#ffd43b'], [0.06, 0.14, 0.05, '#f03e7b'], [0, 0.12, 0.05, '#37b24d']]) parts.push(ball(r, win.x + 0.38 + dx, win.low + dy, room.back + 0.03, colour));
  const trim = thing(parts, false);
  group.add(trim);

  // Two short orange curtains, drawn back to the sides of the window.
  for (const s of [-1, 1]) {
    const drape = curtain(0.42, win.h + 0.3, '#ff922b');
    drape.position.set(win.x + s * (win.w / 2 + 0.06), win.low + win.h + 0.2, room.back + 0.1);
    group.add(drape);
  }

  // The ceiling lamps: two round white ones, lit.
  for (const z of [-3.6, -0.8]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.33, 0.07, 28), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff4d6', emissiveIntensity: 0.9, roughness: 0.5 }));
    lamp.position.set(mid, room.high - 0.035, z);
    lamp.userData.castShadow = false;
    group.add(lamp);
  }

  // Three balloons on strings, tied to a little weight on the floor.
  const { balloons } = plan.toys;
  const strings = [box(0.12, 0.05, 0.12, balloons.x, 0.04, balloons.z, '#ffffff')];
  for (const [dx, dz, y, colour] of [[-0.2, 0.05, 1.62, '#e03131'], [0.04, -0.1, 1.95, '#1c7ed6'], [0.24, 0.08, 1.5, '#ffd43b']]) {
    const balloon = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14).scale(1, 1.18, 1), tinted(colour, 0.22));
    balloon.position.set(balloons.x + dx, y, balloons.z + dz);
    balloon.userData.receiveShadow = false;
    group.add(balloon);
    strings.push({ geometry: new THREE.ConeGeometry(0.025, 0.04, 8), matrix: place(balloons.x + dx, y - 0.215, balloons.z + dz), color: colour });
    strings.push(rod([balloons.x, 0.05, balloons.z], [balloons.x + dx, y - 0.22, balloons.z + dz], 0.004, '#f1f3f5', 4));
  }
  group.add(thing(strings, false));

  // The door, in the wall behind the child: sea blue in a white frame, with a round window and a steel handle.
  // The sun never reaches this side of it, so it gives back some of its own colour, as the walls do.
  const { door } = plan;
  const lit = (color, much = 0.35) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: much, roughness: 0.5 });
  const entry = new THREE.Group();
  entry.position.set(door.x, 0, door.z);
  entry.rotation.y = Math.PI;
  const leaf = soft(door.wide, door.high, 0.05, 0.02, lit('#1098ad'));
  leaf.position.set(0, door.high / 2 + 0.01, 0.03);
  const porthole = new THREE.Mesh(new THREE.CircleGeometry(0.2, 28), lit('#d6f0fb', 0.5));
  porthole.position.set(0, door.high * 0.72, 0.058);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 28), lit('#fffaf0'));
  ring.position.copy(porthole.position);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.26, 10), tinted('#dfe6ea', 0.25, 0.85));
  handle.position.set(door.wide / 2 - 0.12, door.high * 0.5, 0.085);
  const panel = soft(door.wide - 0.3, door.high * 0.34, 0.02, 0.02, lit('#15aabf'));
  panel.position.set(0, door.high * 0.24, 0.058);
  entry.add(leaf, porthole, ring, handle, panel);
  entry.add(thing([
    box(0.09, door.high + 0.09, 0.09, -door.wide / 2 - 0.045, (door.high + 0.09) / 2, 0.02, PAINT.trim),
    box(0.09, door.high + 0.09, 0.09, door.wide / 2 + 0.045, (door.high + 0.09) / 2, 0.02, PAINT.trim),
    box(door.wide + 0.18, 0.09, 0.09, 0, door.high + 0.055, 0.02, PAINT.trim),
  ], false));
  entry.traverse((object) => { if (object.isMesh) object.userData.castShadow = false; });
  group.add(entry);

  // The posters.
  for (const { kind, x, y, z, turn, w, h } of plan.posters) {
    const one = poster(kind, w, h);
    one.position.set(x, y, z);
    one.rotation.y = turn;
    group.add(one);
  }
  return group;
}

/** A cupboard under a counter: a white carcass on a dark plinth, `doors` coloured doors with round knobs on the face at +z, and a wooden top. Built about its own middle, on the floor. */
function cupboard(w, h, d, doors, colour) {
  const group = new THREE.Group();
  group.add(thing([
    box(w - 0.04, 0.08, d - 0.06, 0, 0.04, -0.01, '#5c6670'),
    box(w, h - 0.13, d, 0, 0.08 + (h - 0.13) / 2, 0, '#fffaf2'),
  ]));
  const top = soft(w + 0.06, 0.05, d + 0.06, 0.02, wood('#ffe3b8'));
  top.position.y = h - 0.025;
  group.add(top);
  const each = (w - 0.06) / doors;
  for (let i = 0; i < doors; i += 1) {
    const x = -w / 2 + 0.03 + each * (i + 0.5);
    const door = soft(each - 0.03, h - 0.24, 0.03, 0.02, tinted(colour, 0.5));
    door.position.set(x, 0.1 + (h - 0.24) / 2 + 0.02, d / 2 + 0.008);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), tinted('#ffffff', 0.3));
    knob.position.set(x + (i % 2 ? -1 : 1) * (each / 2 - 0.08), h - 0.3, d / 2 + 0.04);
    knob.userData.castShadow = false;
    group.add(door, knob);
  }
  return group;
}

/**
 * The furniture: the basin's cupboard with its tap and a mug of brushes, the
 * counter on the right with its plate, and the dentist's chair with its lamp
 * arm, its tray of tools and its rinsing bowl. All of it throws shadows.
 */
function furniture(plan) {
  const { basin, bench, chair, room, plate } = plan;
  const group = new THREE.Group();
  const steel = tinted('#dfe6ea', 0.25, 0.85);

  // The basin's cupboard, against the left wall: coral doors, a wooden top.
  const bz = (basin.from + basin.to) / 2, bl = basin.to - basin.from;
  const sink = cupboard(bl, basin.top, basin.deep, 2, '#f4511e');
  sink.position.set(room.left + basin.deep / 2, 0, bz);
  sink.rotation.y = Math.PI / 2;
  group.add(sink);
  // Small white and green tiles on the wall behind it.
  const splash = sheet(new THREE.PlaneGeometry(bl + 0.1, 0.3), new THREE.MeshStandardMaterial({ map: paintedTexture(bl + 0.1, 0.3, (c, w, h) => {
    const side = h / 3;
    for (let i = 0; i * side < w; i += 1) for (let j = 0; j < 3; j += 1) { c.fillStyle = (i + j) % 2 ? '#ffffff' : '#8fded2'; c.fillRect(i * side + 1, j * side + 1, side - 2, side - 2); }
  }), roughness: 0.3 }));
  splash.position.set(room.left + 0.012, basin.top + 0.15, bz);
  splash.rotation.y = Math.PI / 2;
  group.add(splash);
  // The tap: a steel pipe up from the counter at the wall, bending over the bowl.
  const { bowl } = basin;
  const tap = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(room.left + 0.09, basin.top, bowl.z), new THREE.Vector3(room.left + 0.09, basin.top + 0.28, bowl.z),
    new THREE.Vector3(room.left + 0.16, basin.top + 0.36, bowl.z), new THREE.Vector3(bowl.x - 0.02, basin.top + 0.34, bowl.z), new THREE.Vector3(bowl.x + 0.02, basin.top + 0.27, bowl.z),
  ]), 20, 0.017, 8), steel);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), tinted('#1c7ed6', 0.4));
  knob.position.set(room.left + 0.09, basin.top + 0.02, bowl.z + 0.12);
  group.add(tap, knob);
  // A yellow mug with two brushes in it, and a bar of soap.
  const mugAt = { x: room.left + 0.16, z: bowl.z - 0.42 };
  group.add(thing([
    { geometry: new THREE.CylinderGeometry(0.045, 0.04, 0.1, 16), matrix: place(mugAt.x, basin.top + 0.05, mugAt.z), color: '#ffd43b' },
    box(0.014, 0.17, 0.012, mugAt.x - 0.012, basin.top + 0.12, mugAt.z, '#e64980', { rz: 0.22 }),
    box(0.022, 0.035, 0.016, mugAt.x - 0.034, basin.top + 0.21, mugAt.z, '#ffffff', { rz: 0.22 }),
    box(0.014, 0.17, 0.012, mugAt.x + 0.014, basin.top + 0.12, mugAt.z + 0.01, '#1c7ed6', { rz: -0.2 }),
    box(0.022, 0.035, 0.016, mugAt.x + 0.034, basin.top + 0.21, mugAt.z + 0.01, '#ffffff', { rz: -0.2 }),
  ]));
  const soap = soft(0.09, 0.03, 0.06, 0.014, tinted('#ffc9de', 0.4));
  soap.position.set(room.left + 0.16, basin.top + 0.02, bowl.z + 0.4);
  group.add(soap);

  // The counter on the right: blue doors on the side the child sees and on the end, a wooden top.
  const demo = cupboard(bench.wide, bench.top, bench.deep, 3, '#1c7ed6');
  demo.position.set(bench.x, 0, bench.z);
  group.add(demo);
  // The plate the sweets and the fruit are put on, and the friendly tooth's little round stand.
  group.add(thing([
    { geometry: new THREE.CylinderGeometry(plate.r, plate.r * 0.8, 0.025, 28), matrix: place(plate.x, bench.top + 0.013, plate.z), color: '#fdfdfb' },
    { geometry: new THREE.TorusGeometry(plate.r * 0.96, 0.008, 6, 28), matrix: place(plate.x, bench.top + 0.026, plate.z, { rx: Math.PI / 2 }), color: '#ff922b' },
    { geometry: new THREE.CylinderGeometry(0.17, 0.2, 0.06, 24), matrix: place(plan.tooth.x, bench.top + 0.03, plan.tooth.z), color: '#f76707' },
  ]));

  // The dentist's chair, built facing +z about its own foot, then turned and put in place.
  const seat = new THREE.Group();
  seat.position.set(chair.x, 0, chair.z);
  seat.rotation.y = chair.facing;
  group.add(seat);
  const pad = tinted('#f0452a', 0.42), shell = tinted('#fbfbf8', 0.35), dark = tinted('#5c6670', 0.5);
  const put = (mesh, x, y, z, rx = 0) => { mesh.position.set(x, y, z); mesh.rotation.x = rx; seat.add(mesh); return mesh; };
  // Its foot and the lift under the seat.
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.05, 28), shell), 0, 0.025, 0);
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, chair.seat - 0.17, 18), shell), 0, (chair.seat - 0.17) / 2 + 0.05, 0);
  put(soft(0.5, 0.08, 0.56, 0.03, dark), 0, chair.seat - 0.14, 0.02);
  // The cushions: the seat, the back leaning back with a head rest at its top, and the leg rest going down and forward.
  put(soft(0.58, 0.13, 0.5, 0.05, pad), 0, chair.seat - 0.035, -0.04);
  put(soft(0.56, 0.78, 0.13, 0.05, pad), 0, chair.seat + 0.34, -0.31, -0.42);
  put(soft(0.3, 0.2, 0.11, 0.045, pad), 0, chair.seat + 0.79, -0.515, -0.42);
  put(soft(0.5, 0.11, 0.66, 0.045, pad), 0, chair.seat - 0.165, 0.49, 0.42);
  put(soft(0.44, 0.03, 0.2, 0.012, shell), 0, chair.seat - 0.325, 0.83, 0.42);
  // The white shell behind the back, and the arm rests on their stalks.
  put(soft(0.5, 0.7, 0.05, 0.02, shell), 0, chair.seat + 0.31, -0.38, -0.42);
  for (const s of [-1, 1]) {
    put(soft(0.08, 0.055, 0.44, 0.025, shell), s * 0.33, chair.seat + 0.2, -0.02);
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 8), steel), s * 0.33, chair.seat + 0.09, -0.12);
  }
  // The lamp's pole, beside the chair on the right, and its arm in two parts reaching over, with a round joint at each bend.
  const pole = { x: 0.6, z: -0.5 }, elbow = [0.42, chair.lamp.up + 0.32, -0.3], head = [0.05, chair.lamp.up + 0.06, chair.lamp.out - 0.5];
  const tube = (from, to, r, material) => {
    const one = new THREE.Vector3(...from), two = new THREE.Vector3(...to);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, one.distanceTo(two), 10), material);
    mesh.position.copy(one).add(two).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(UP, two.clone().sub(one).normalize());
    seat.add(mesh);
  };
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.04, 20), shell), pole.x, 0.02, pole.z);
  tube([pole.x, 0.02, pole.z], [pole.x, chair.lamp.up, pole.z], 0.028, shell);
  tube([pole.x, chair.lamp.up, pole.z], elbow, 0.022, shell);
  tube(elbow, head, 0.02, shell);
  for (const at of [[pole.x, chair.lamp.up, pole.z], elbow]) put(new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), tinted('#19a89a', 0.4)), ...at);
  // The tray of tools on its stalk, on the left: a mirror, a pick, a little cup.
  tube([-0.58, 0, 0.1], [-0.58, 0.92, 0.1], 0.022, shell);
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.04, 18), shell), -0.58, 0.02, 0.1);
  put(soft(0.42, 0.03, 0.3, 0.012, steel), -0.58, 0.93, 0.1);
  seat.add(thing([
    box(0.012, 0.012, 0.2, -0.68, 0.955, 0.1, '#aab4ba'), box(0.012, 0.012, 0.2, -0.63, 0.955, 0.1, '#aab4ba'),
    { geometry: new THREE.CylinderGeometry(0.03, 0.025, 0.06, 12), matrix: place(-0.47, 0.975, 0.16), color: '#74c0fc' },
    box(0.1, 0.02, 0.07, -0.49, 0.955, 0.03, '#ffffff'),
  ]));
  // The rinsing bowl on its own white stand, behind the tray.
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.8, 16), shell), -0.62, 0.4, -0.42);
  const rim = [];
  for (let i = 0; i <= 6; i += 1) rim.push(new THREE.Vector2(0.06 + 0.08 * Math.sin((i / 6) * Math.PI / 2), 0.07 * (i / 6)));
  put(new THREE.Mesh(new THREE.LatheGeometry(rim, 20), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2, side: THREE.DoubleSide })), -0.62, 0.8, -0.42);
  // The dentist's round stool, on five little feet.
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 20), tinted('#19a89a', 0.45)), 0.95, 0.47, 0.75);
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 8), steel), 0.95, 0.24, 0.75);
  for (let i = 0; i < 5; i += 1) { const q = (i * TAU) / 5; tube([0.95, 0.06, 0.75], [0.95 + Math.cos(q) * 0.2, 0.03, 0.75 + Math.sin(q) * 0.2], 0.014, dark); }
  seat.traverse((object) => { if (object.isMesh && object.userData.receiveShadow === undefined) object.userData.receiveShadow = false; });

  // The sofa the families wait on: sea blue, with two soft cushions, built facing +z and turned to the room.
  const { sofa } = plan;
  const couch = new THREE.Group();
  couch.position.set(sofa.x, 0, sofa.z);
  couch.rotation.y = sofa.facing;
  group.add(couch);
  const cloth = tinted('#1098ad', 0.8), deep = tinted('#0b7285', 0.8);
  const lay = (mesh, x, y, z, rx = 0, rz = 0) => { mesh.position.set(x, y, z); mesh.rotation.set(rx, 0, rz); couch.add(mesh); };
  lay(soft(sofa.wide, 0.22, 0.8, 0.05, deep), 0, 0.23, 0);
  for (const s of [-1, 1]) {
    lay(soft(sofa.wide / 2 - 0.2, 0.15, 0.62, 0.06, cloth), s * (sofa.wide / 4 - 0.09), 0.4, 0.07);
    lay(soft(sofa.wide / 2 - 0.2, 0.5, 0.18, 0.07, cloth), s * (sofa.wide / 4 - 0.09), 0.68, -0.27, -0.16);
    lay(soft(0.2, 0.5, 0.84, 0.08, deep), s * (sofa.wide / 2 - 0.1), 0.4, 0);
  }
  lay(soft(sofa.wide, 0.62, 0.14, 0.05, deep), 0, 0.5, -0.36, -0.1);
  lay(soft(0.36, 0.36, 0.12, 0.05, tinted('#ffd43b', 0.85)), -sofa.wide / 4 - 0.12, 0.64, -0.08, -0.35, 0.2);
  lay(soft(0.34, 0.34, 0.12, 0.05, tinted('#f06595', 0.85)), sofa.wide / 4 + 0.14, 0.63, -0.08, -0.35, -0.25);
  couch.add(thing([-1, 1].flatMap((s) => [-1, 1].map((f) => box(0.07, 0.12, 0.07, s * (sofa.wide / 2 - 0.12), 0.06, f * 0.3, '#8d5a34')))));
  return group;
}

/** Where a point given in the chair's own space is, in the room. */
function inChair(chair, x, y, z) {
  const s = Math.sin(chair.facing), k = Math.cos(chair.facing);
  return { x: chair.x + x * k + z * s, y, z: chair.z - x * s + z * k };
}

/* --------------------------------------------------- the model of teeth -- */

/**
 * One jaw of the dentist's big model: ten milk teeth on pink gums, round an
 * arch whose front faces +z. `up` is +1 for the lower jaw (its teeth point
 * up) and -1 for the upper. Each kind of tooth is its own mesh, so that the
 * front teeth or the back teeth can light up; the one at `loose` (a lower
 * front tooth) is a mesh of its own, so that it can wobble and fall out.
 */
function jaw(wide, up, materials, loose = -1) {
  const R = wide / 2, D = R * 0.9;
  const group = new THREE.Group();
  const gums = [];
  const kinds = { front: [], side: [], back: [] };
  let looseMesh = null;
  const where = [];
  for (let i = 0; i < 10; i += 1) {
    const an = lerp(-1.32, 1.32, i / 9);
    const x = R * Math.sin(an), z = D * Math.cos(an) - D * 0.55;
    const kind = i >= 3 && i <= 6 ? 'front' : i === 2 || i === 7 ? 'side' : 'back';
    where.push({ x, z, an, kind });
    gums.push(ball(0.05 * (wide / 0.5), x, -up * 0.012, z, '#e78a9a', kind === 'back' ? 1.35 : 1, 0.75, 1.1));
    gums[gums.length - 1].matrix = place(x, -up * 0.012, z, { ry: an, sx: kind === 'back' ? 1.35 : 1, sy: 0.75, sz: 1.1 });
    const s = wide / 0.5;
    let part;
    if (kind === 'front') part = { geometry: new THREE.BoxGeometry(0.052 * s, 0.075 * s, 0.026 * s, 2, 2, 1), matrix: place(x, up * 0.045 * s, z, { ry: an }) };
    else if (kind === 'side') part = { geometry: new THREE.ConeGeometry(0.028 * s, 0.085 * s, 10), matrix: place(x, up * 0.045 * s, z, { ry: an, rx: up > 0 ? 0 : Math.PI }) };
    else part = { geometry: new THREE.CylinderGeometry(0.036 * s, 0.032 * s, 0.06 * s, 8), matrix: place(x, up * 0.036 * s, z, { ry: an }) };
    if (i === loose) {
      looseMesh = shaded(part.geometry, materials.loose);
      looseMesh.geometry.applyMatrix4(new THREE.Matrix4().makeTranslation(0, up * 0.045 * s, 0));
      looseMesh.position.set(x, 0, z);
      looseMesh.rotation.y = an;
      looseMesh.userData.home = { x, z, an };
      continue;
    }
    kinds[kind].push({ ...part, color: '#ffffff' });
  }
  // The palate or the tongue's floor: a pink plate inside the arch.
  gums.push({ geometry: new THREE.CylinderGeometry(R * 0.78, R * 0.82, 0.03, 20, 1, false, -Math.PI / 2, Math.PI), matrix: place(0, -up * 0.03, -D * 0.4, { sz: 0.95 }), color: '#d9707f' });
  group.add(thing(gums));
  const meshes = {};
  for (const [kind, parts] of Object.entries(kinds)) {
    const geometry = mergeParts(parts);
    meshes[kind] = shaded(geometry, materials[kind]);
    group.add(meshes[kind]);
  }
  if (looseMesh) group.add(looseMesh);
  return { group, meshes, loose: looseMesh, where };
}

/* --------------------------------------------------- the friendly tooth -- */

/** A big smiling tooth, standing on its two roots: its face looks along +z. `tall` is its height. */
function friend(tall) {
  const s = tall / 0.5;
  const group = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#fbfbf7', roughness: 0.28, metalness: 0.02 });
  const body = new THREE.Group();
  group.add(body);
  const crown = shaded(new THREE.SphereGeometry(0.19 * s, 24, 18), white);
  crown.scale.set(0.98, 1.0, 0.8);
  crown.position.y = 0.33 * s;
  const bumps = [-1, 1].map((k) => {
    const bump = shaded(new THREE.SphereGeometry(0.07 * s, 14, 10), white);
    bump.position.set(k * 0.085 * s, 0.47 * s, 0);
    return bump;
  });
  const roots = [-1, 1].map((k) => {
    const root = shaded(new THREE.ConeGeometry(0.07 * s, 0.26 * s, 14), white);
    root.rotation.z = Math.PI + k * 0.18;
    root.position.set(k * 0.09 * s, 0.13 * s, 0);
    return root;
  });
  body.add(crown, ...bumps, ...roots);
  // The face.
  const black = new THREE.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.3 });
  const pink = new THREE.MeshStandardMaterial({ color: '#f59cb0', roughness: 0.7 });
  const red = new THREE.MeshStandardMaterial({ color: '#c92a3a', roughness: 0.5 });
  for (const k of [-1, 1]) {
    const eye = shaded(new THREE.SphereGeometry(0.026 * s, 12, 9), black, false);
    eye.position.set(k * 0.065 * s, 0.35 * s, 0.15 * s);
    eye.scale.set(1, 1.25, 0.6);
    const glint = shaded(new THREE.SphereGeometry(0.008 * s, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), false);
    glint.position.set(k * 0.065 * s + 0.008 * s, 0.362 * s, 0.166 * s);
    const cheek = shaded(new THREE.SphereGeometry(0.028 * s, 12, 8), pink, false);
    cheek.position.set(k * 0.115 * s, 0.29 * s, 0.135 * s);
    cheek.scale.set(1.2, 0.7, 0.4);
    body.add(eye, glint, cheek);
  }
  const smile = shaded(new THREE.TorusGeometry(0.05 * s, 0.011 * s, 8, 18, Math.PI), red, false);
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.29 * s, 0.158 * s);
  const frown = shaded(new THREE.TorusGeometry(0.04 * s, 0.01 * s, 8, 18, Math.PI), red, false);
  frown.position.set(0, 0.235 * s, 0.155 * s);
  body.add(smile, frown);
  // Brown spots of decay, which come with the sweets and go with the fruit.
  const brown = new THREE.MeshStandardMaterial({ color: '#6b4422', roughness: 0.8 });
  const spots = [
    [-0.12, 0.38, 0.1], [0.13, 0.4, 0.08], [0.02, 0.47, 0.06], [-0.15, 0.25, 0.07], [0.15, 0.22, 0.06],
  ].map(([x, y, z]) => {
    const spot = shaded(new THREE.SphereGeometry(0.03 * s, 10, 8), brown, false);
    spot.position.set(x * s, y * s, z * s);
    spot.scale.set(1, 1, 0.35);
    spot.lookAt(spot.position.x * 3, spot.position.y * 1.2, spot.position.z * 3);
    body.add(spot);
    return spot;
  });
  // Sparkles round it when it is clean.
  const shine = new THREE.MeshBasicMaterial({ color: '#fff3a0' });
  const sparkles = [[-0.27, 0.48], [0.27, 0.5], [-0.24, 0.18], [0.26, 0.2], [0, 0.63]].map(([x, y]) => {
    const star = shaded(new THREE.OctahedronGeometry(0.03 * s), shine, false);
    star.position.set(x * s, y * s, 0.05 * s);
    star.scale.set(0.6, 1.4, 0.6);
    group.add(star);
    return star;
  });
  return { group, body, smile, frown, spots, sparkles };
}

/* ------------------------------------------------------- what is held -- */

/** A toothbrush, held at 0 0 0 and pointing up its own +y: a handle, and white bristles on one face of its head. `k` is how much bigger than a real one. */
const brushParts = (color, k = 1) => [
  box(0.017 * k, 0.118 * k, 0.014 * k, 0, 0.026 * k, 0, color),
  box(0.013 * k, 0.03 * k, 0.011 * k, 0, 0.098 * k, 0, color),
  box(0.02 * k, 0.038 * k, 0.012 * k, 0, 0.13 * k, 0, color),
  box(0.018 * k, 0.034 * k, 0.016 * k, 0, 0.13 * k, 0.013 * k, '#ffffff'),
];

/** A steel cup, standing on its foot at 0 0 0. */
const cupParts = () => [
  { geometry: new THREE.CylinderGeometry(0.036, 0.03, 0.09, 16, 1, true), matrix: place(0, 0.045, 0), color: '#c6ccd0' },
  { geometry: new THREE.CircleGeometry(0.03, 16), matrix: place(0, 0.002, 0, { rx: -Math.PI / 2 }), color: '#aab1b5' },
];

/** The dentist's little mouth mirror: a steel stick and a round mirror at its tip, along +y. */
const mirrorParts = () => [
  { geometry: new THREE.CylinderGeometry(0.004, 0.004, 0.14, 6), matrix: place(0, 0.07, 0), color: '#b9c0c4' },
  { geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.003, 14), matrix: place(0, 0.145, 0, { rx: 0.8 }), color: '#e9f2f6' },
];

/* -------------------------------------------------------- the component -- */

AFRAME.registerComponent('teethlife', {
  schema: {
    /** What happens on each step, in step order (the methods of that name below). */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    this.plan = teethPlan();
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.shown = null;
    this.turning = null;
    this.reached = 0;
    this.since = 0;
    this.undo = new THREE.Matrix4();
    const plan = this.plan;

    const root = new THREE.Group();
    this.root = root;
    root.add(shell(plan), furniture(plan));

    // The basin's white bowl, and the mirror over it.
    const { basin, room } = plan;
    const profile = [];
    for (let i = 0; i <= 8; i += 1) {
      const k = i / 8;
      profile.push(new THREE.Vector2(basin.bowl.r * (0.45 + 0.55 * Math.sin((k * Math.PI) / 2)), basin.bowl.tall * k));
    }
    const bowl = shaded(new THREE.LatheGeometry(profile, 28), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2, side: THREE.DoubleSide }));
    bowl.position.set(basin.bowl.x, basin.top, basin.bowl.z);
    // The mirror: pale blue glass with the white streaks of a shine across it, in an orange frame.
    const high = basin.mirror.high - basin.mirror.low;
    const silver = document.createElement('canvas');
    silver.width = 256; silver.height = 256;
    const pen = silver.getContext('2d');
    const fade = pen.createLinearGradient(0, 0, 256, 256);
    fade.addColorStop(0, '#f1faff'); fade.addColorStop(0.5, '#bfe3f7'); fade.addColorStop(1, '#e3f4fd');
    pen.fillStyle = fade; pen.fillRect(0, 0, 256, 256);
    pen.strokeStyle = 'rgba(255,255,255,0.85)'; pen.lineCap = 'round';
    for (const [x, wide] of [[70, 22], [112, 9]]) { pen.lineWidth = wide; pen.beginPath(); pen.moveTo(x + 60, 30); pen.lineTo(x - 30, 200); pen.stroke(); }
    const shine = new THREE.CanvasTexture(silver);
    shine.colorSpace = THREE.SRGBColorSpace;
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(basin.mirror.wide, high),
      new THREE.MeshStandardMaterial({ map: shine, emissiveMap: shine, emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.12 })
    );
    glass.rotation.y = Math.PI / 2;
    glass.position.set(room.left + 0.045, (basin.mirror.low + basin.mirror.high) / 2, basin.mirror.z);
    glass.userData.castShadow = false;
    const frame = soft(basin.mirror.wide + 0.12, high + 0.12, 0.04, 0.018, tinted('#ff922b', 0.5));
    frame.rotation.y = Math.PI / 2;
    frame.position.set(room.left + 0.022, (basin.mirror.low + basin.mirror.high) / 2, basin.mirror.z);
    frame.userData.castShadow = false;
    root.add(bowl, frame, glass);

    // The lamp over the chair: its head, which glows when it is switched on.
    const { chair } = plan;
    const lampAt = inChair(chair, 0.05, chair.lamp.up, chair.lamp.out - 0.5);
    this.lampMaterial = new THREE.MeshStandardMaterial({ color: '#f2f4f5', emissive: '#fff6c8', emissiveIntensity: 0, roughness: 0.4 });
    // A round sea-green shade with a handle each side, and the white face of the light inside it.
    const lamp = shaded(new THREE.CylinderGeometry(0.08, 0.21, 0.13, 24), tinted('#12a594', 0.4));
    const glow = shaded(new THREE.CircleGeometry(0.19, 24), this.lampMaterial, false);
    glow.rotation.x = Math.PI / 2;
    glow.position.y = -0.068;
    lamp.add(glow);
    for (const s of [-1, 1]) {
      const grip = shaded(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6), tinted('#fbfbf8', 0.4), false);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(s * 0.24, -0.03, 0);
      lamp.add(grip);
    }
    lamp.position.set(lampAt.x, lampAt.y, lampAt.z);
    lamp.rotation.set(0.5, chair.facing, 0);
    root.add(lamp);

    // The big model of the teeth, on the counter on the right.
    const { jaw: J, bench } = plan;
    const tint = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.3, emissive: '#ffb21a', emissiveIntensity: 0 });
    this.toothMaterials = { front: tint('#ffffff'), side: tint('#ffffff'), back: tint('#ffffff'), loose: tint('#ffffff') };
    this.jaw = new THREE.Group();
    this.jaw.position.set(J.x, bench.top + 0.14, J.z);
    // A grey stand the model sits up on, so the child can see into it.
    const stand = thing([{ geometry: new THREE.CylinderGeometry(J.wide * 0.32, J.wide * 0.38, 0.1, 18), matrix: place(J.x, bench.top + 0.05, J.z), color: '#8f9aa1' }]);
    root.add(stand);
    this.jaw.rotation.y = J.facing;
    const pivot = -J.wide * 0.42;
    this.lower = jaw(J.wide, 1, this.toothMaterials, 5);
    this.upperHinge = new THREE.Group();
    this.upperHinge.position.set(0, J.wide * 0.2, pivot);
    this.upper = jaw(J.wide, -1, this.toothMaterials);
    this.upper.group.position.set(0, 0, -pivot);
    this.upperHinge.add(this.upper.group);
    // The hinge at the back that holds the two together.
    const hinge = thing([box(J.wide * 0.6, J.wide * 0.22, 0.03, 0, J.wide * 0.1, pivot - 0.01, '#d9dde0')]);
    this.jaw.add(this.lower.group, this.upperHinge, hinge);
    root.add(this.jaw);
    // A new tooth that grows where the loose one was.
    this.newTooth = shaded(this.lower.loose.geometry.clone(), this.toothMaterials.loose);
    this.lower.group.add(this.newTooth);

    // The friendly tooth.
    const { tooth } = plan;
    this.friend = friend(tooth.tall);
    this.friend.group.position.set(tooth.x, bench.top + 0.06, tooth.z);
    this.friend.group.rotation.y = tooth.facing;
    root.add(this.friend.group);

    // What people hold.
    this.held = {
      brush: thing(brushParts('#1fa35a')),
      bigBrush: thing(brushParts('#2f7fe0', 3.6)),
      froth: thing([ball(0.012, 0, 0, 0, '#ffffff'), ball(0.009, 0.014, -0.006, -0.004, '#ffffff'), ball(0.008, -0.013, -0.008, -0.003, '#ffffff')], false),
      cup: thing(cupParts()),
      mirror: thing(mirrorParts()),
      apple: thing([ball(0.06, 0, 0, 0, '#c8202d', 1, 0.92, 1), { geometry: new THREE.CylinderGeometry(0.004, 0.005, 0.03, 5), matrix: place(0, 0.062, 0, { rz: 0.2 }), color: '#5a3a1a' }, ball(0.016, 0.014, 0.064, 0, '#3f8f2a', 1.4, 0.4, 0.8)]),
      bite: thing([ball(0.034, 0, 0, 0, '#f4ecc8', 1.1, 1, 0.45)], false),
    };
    root.add(...Object.values(this.held));

    // Water she spits into the basin.
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.01, 6, 5), new THREE.MeshBasicMaterial({ color: '#bfe6fa', transparent: true, opacity: 0.9, depthWrite: false }), DROPS);
    this.drops.frustumCulled = false;
    this.drops.userData.castShadow = false;
    root.add(this.drops);

    this.el.setObject3D('life', root);

    const { people } = plan;
    fetchModels(this.el.sceneEl, ['girl', 'woman']).then((models) => {
      if (this.left) return;
      this.people = {
        girl: person(models, { kind: 'girl', height: people.girl, tone: 0, own: { top: '#f2c84b', bottom: '#2f9a7a' }, wear: { top: '#f2c84b', bottom: '#2f9a7a' } }, true),
        // The model of a woman, in her own saree; drawn (if the model cannot be fetched) in white with a blue border.
        dentist: person(models, { kind: 'woman', height: people.dentist, tone: 1, own: {}, wear: { blouse: '#f4f6f6', saree: '#f4f6f6', border: '#3b8fc0' } }, true),
      };
      for (const made of Object.values(this.people)) root.add(made.mesh);
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    for (const made of Object.values(this.people ?? {})) made.free();
    this.root.traverse((object) => {
      if (!object.isMesh || object.isSkinnedMesh) return;
      object.geometry.dispose();
      if (object.material !== flatMaterial()) { object.material.map?.dispose(); object.material.dispose(); }
    });
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ helpers -- */

  /** Show this person, standing at a spot of the plan. */
  at(who, spot) {
    const made = this.people[who];
    made.mesh.visible = true;
    made.mesh.position.set(spot.x, 0.02, spot.z);
    made.mesh.rotation.y = spot.facing;
    return made;
  },

  idle(who, t) {
    const made = this.people[who];
    return stand(made, made.pose, t, who.length * 0.7);
  },

  /** Turn a head to a place: `y` is how high. */
  gaze(who, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + made.size.h * 0.9 + p[AT.y]), much);
  },

  /** Look at the child, where they stand on this step. */
  atChild(who, much = 1) { const [x, z] = this.plan.stands[this.shown] ?? [0, 0]; this.gaze(who, x, this.plan.eye, z, much); },

  /** Put a hand at a place. */
  reach(who, s, x, y, z, much = 1) {
    const made = this.people[who], p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(made, p, s, dx * Math.cos(facing) - dz * Math.sin(facing), y - at.y, dx * Math.sin(facing) + dz * Math.cos(facing), much);
  },

  pose(who) {
    const made = this.people[who];
    strike(made);
    made.mesh.updateWorldMatrix(true, true);
  },

  /** Where the middle of a hand is. */
  hand(who, s, out) {
    const made = this.people[who], k = made.size.foreArm;
    return out.set(s * made.hang[0] * k, made.hang[1] * k, made.hang[2] * k)
      .applyMatrix4(made.bones[s > 0 ? 'foreR' : 'foreL'].matrixWorld).applyMatrix4(this.undo);
  },

  /** Where a person's mouth is, and the three ways their head faces (into `ahead`, `side`, `over`). */
  mouth(who, out) {
    const made = this.people[who], head = made.bones.head, h = made.size.h;
    ahead.set(0, 0, 1).transformDirection(head.matrixWorld).transformDirection(this.undo);
    side.set(1, 0, 0).transformDirection(head.matrixWorld).transformDirection(this.undo);
    over.set(0, 1, 0).transformDirection(head.matrixWorld).transformDirection(this.undo);
    return out.set(0, MOUTH.up * h, MOUTH.out * h).applyMatrix4(head.matrixWorld).applyMatrix4(this.undo);
  },

  /** Show a held thing at a place, its own +y along `dir`. */
  hold(name, at, dir) {
    const mesh = this.held[name];
    mesh.visible = true;
    mesh.position.copy(at);
    if (dir) mesh.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
    else mesh.quaternion.identity();
    return mesh;
  },

  /** A place on the model of the teeth (in its own space), in the room. */
  onJaw(x, y, z, out) {
    this.jaw.updateWorldMatrix(true, false);
    return out.set(x, y, z).applyMatrix4(this.jaw.matrixWorld).applyMatrix4(this.undo);
  },

  /** Light up one kind of the model's teeth, `much` of the way. */
  glow(kind, much) {
    const material = this.toothMaterials[kind];
    material.emissiveIntensity = 0.45 * much;
    material.color.copy(WHITE).lerp(GOLD, much);
  },

  /** Open the model's mouth: 0 shut, 1 wide. `slide` moves the lower jaw from side to side, as back teeth grind. */
  bite(open, slide = 0) {
    this.upperHinge.rotation.x = -0.55 * open;
    this.lower.group.position.x = slide * this.plan.jaw.wide * 0.03;
  },

  /** The friendly tooth: `mood` 1 smiles, -1 frowns; `decay` 0 to 1 is how big its brown spots are; `shine` its sparkles; `hop` how high it jumps. */
  feel(t, { mood = 1, decay = 0, shine = 0, hop = 0, shiver = 0 }) {
    const f = this.friend;
    f.smile.visible = mood >= 0;
    f.frown.visible = mood < 0;
    for (const spot of f.spots) { spot.visible = decay > 0.02; spot.scale.set(decay, decay, decay * 0.35); }
    f.sparkles.forEach((star, i) => {
      const twinkle = shine * clamp01(0.5 + 0.5 * Math.sin(t * 5 + i * 1.7));
      star.visible = twinkle > 0.05;
      star.scale.set(0.6 * twinkle, 1.4 * twinkle, 0.6 * twinkle);
      star.rotation.y = t * 2 + i;
    });
    const jump = hop * Math.abs(Math.sin(t * 4.2));
    f.body.position.set(shiver * 0.012 * Math.sin(t * 40), jump * 0.12, 0);
    f.body.rotation.z = 0.06 * Math.sin(t * 1.6) * (1 - shiver);
  },

  /** The friendly tooth, happy and still. */
  calm(t) { this.feel(t, { mood: 1, shine: 0.25 }); },

  /* ------------------------------------------------------------ the steps -- */

  /** "Hello kids! …": the girl and the dentist wave; the friendly tooth bobs. */
  hello(t) {
    const { girl, dentist } = this.plan.spots.hello;
    this.at('girl', girl); this.idle('girl', t);
    wave(this.people.girl, this.people.girl.pose, t, during(t, 0.4, 99), 1); this.atChild('girl');
    this.pose('girl');
    this.at('dentist', dentist); this.idle('dentist', t + 1);
    wave(this.people.dentist, this.people.dentist.pose, t + 0.4, during(t, 0.9, 99), -1); this.atChild('dentist');
    this.pose('dentist');
    this.feel(t, { mood: 1, hop: 0.4, shine: 0.6 });
  },

  /** "…milk teeth… a milk tooth falls out, and a new one grows…": the dentist points at the model; a lower front tooth wobbles, drops out onto the counter, and a new one rises in its place. */
  milk(t) {
    const spot = this.plan.spots.demo;
    this.at('dentist', spot); this.idle('dentist', t);
    this.onJaw(0, 0.15, this.plan.jaw.wide * 0.35, a);
    this.reach('dentist', 1, a.x, a.y + 0.08, a.z, during(t, 0.6, 99, 0.6) * 0.9);
    this.gaze('dentist', a.x, a.y, a.z, t < 6.5 ? 1 : 0.5);
    if (t > 6.5) this.atChild('dentist', during(t, 6.5, 99, 0.6));
    this.pose('dentist');
    this.at('girl', this.plan.spots.watch); this.idle('girl', t);
    this.gaze('girl', a.x, a.y, a.z);
    this.pose('girl');
    // All the milk teeth glow for a moment, as the voice says "milk teeth".
    const all = during(t, 1.2, 4.2, 0.5);
    for (const kind of ['front', 'side', 'back']) this.glow(kind, all);
    this.bite(0.35);
    // The loose tooth: still, then wobbling, then out and falling to the counter, then a new one growing.
    const L = this.lower.loose, home = L.userData.home;
    const wob = during(t, 3.0, 4.4, 0.3); // timed to the English voice: "falls out" at 4.4 s, "grows in" at 5.7 s
    this.glow('loose', Math.max(all, wob));
    L.visible = true;
    L.position.set(home.x, 0, home.z);
    L.rotation.set(0.25 * wob * Math.sin(t * 14), home.an, 0.2 * wob * Math.sin(t * 11));
    if (t > 4.4) {
      const k = clamp01((t - 4.4) / 0.8);
      L.position.set(home.x + 0.12 * k, 0.12 * Math.sin(k * Math.PI) - 0.04 * k, home.z + 0.16 * k);
      L.rotation.set(k * 2.4, home.an, k * 1.3);
    }
    const grow = smooth((t - 5.6) / 1.6);
    this.newTooth.visible = grow > 0.01;
    this.newTooth.position.set(home.x, 0, home.z);
    this.newTooth.rotation.set(0, home.an, 0);
    this.newTooth.scale.set(1.1, Math.max(0.01, 1.15 * grow), 1.1);
    this.calm(t);
  },

  /** "Our front teeth are sharp. They cut and bite…": the front teeth of the model light up and snap; the girl bites her apple. */
  front(t) {
    this.glow('front', during(t, 0.6, 99, 0.5));
    this.bite(0.45 * (1 - smooth((t - 4.0) / 0.25)) + 0.45 * smooth((t - 5.2) / 0.5));
    this.eatApple(t, 4.6, false);
    this.calm(t);
  },

  /** "Our back teeth are big and flat. They chew and grind…": the back teeth light up and grind; the girl chews. */
  back(t) {
    this.glow('back', during(t, 0.6, 99, 0.5));
    const grind = during(t, 2.2, 99, 0.5);
    this.bite(0.12 + 0.12 * (0.5 + 0.5 * Math.sin(t * 6.5)) * grind, Math.sin(t * 3.25) * grind);
    this.eatApple(t, -1, true);
    this.calm(t);
  },

  /** The girl, near the middle, with an apple: she bites it at `bitesAt` (the bite is gone from then on), or, `chewing`, has bitten it and chews. */
  eatApple(t, bitesAt, chewing) {
    const made = this.at('girl', this.plan.spots.eat); this.idle('girl', t);
    this.atChild('girl', 0.6);
    this.pose('girl');
    this.mouth('girl', c);
    const up = bitesAt > 0 ? during(t, bitesAt - 1.0, bitesAt + 0.7, 0.6) : 0;
    const low = this.infront('girl', 0.2, 0.06, made.size.h * 0.6);
    a.set(low.x, low.y, low.z);
    b.copy(c).addScaledVector(ahead, 0.075).addScaledVector(over, -0.03);
    a.lerp(b, smooth(up));
    this.reach('girl', 1, a.x, a.y - 0.04, a.z);
    if (chewing) made.pose[AT.head] += 0.06 * Math.sin(t * 7) * during(t, 0.5, 99);
    if (up > 0.6 && t > bitesAt - 0.3 && t < bitesAt + 0.2) made.pose[AT.head] += 0.12;
    this.pose('girl');
    this.hand('girl', 1, a);
    a.y += 0.05;
    const apple = this.hold('apple', a);
    // The bite faces her mouth while it is at her mouth, and the child after.
    apple.lookAt(c);
    apple.updateMatrixWorld();
    if (chewing || t > bitesAt) {
      const towards = chewing ? b.set(0, 1.15, 0) : c;
      apple.lookAt(towards);
      this.hold('bite', b.copy(towards).sub(a).normalize().multiplyScalar(0.05).add(a)).lookAt(towards);
    }
    // The dentist watches from the counter.
    this.at('dentist', this.plan.spots.demo); this.idle('dentist', t);
    this.gaze('dentist', made.mesh.position.x, 1.0, made.mesh.position.z, 0.8);
    this.pose('dentist');
  },

  /** A place in front of a person: `ahead` metres before them, `across` to their +x side, `y` up from the ground. */
  infront(who, front, across, y) {
    const { position, rotation } = this.people[who].mesh, f = rotation.y;
    return { x: position.x + Math.sin(f) * front + Math.cos(f) * across, y, z: position.z + Math.cos(f) * front - Math.sin(f) * across };
  },

  /** "We brush our teeth two times a day…": at the basin, brushing, froth at her mouth, looking round at the child now and then. */
  brush(t) {
    const made = this.at('girl', this.plan.spots.basin); this.idle('girl', t);
    const p = made.pose;
    const round = smooth((Math.sin(t * 0.9 - 1.2) - 0.35) / 0.4);
    p[AT.head] = 0.04;
    p[AT.head + 1] = -0.1 + 0.95 * round;
    this.pose('girl');
    this.mouth('girl', c);
    const scrub = Math.sin(t * 17), circle = Math.cos(t * 17);
    a.copy(c).addScaledVector(ahead, 0.12 + 0.016 * scrub).addScaledVector(side, 0.055).addScaledVector(over, -0.04 + 0.012 * circle);
    this.reach('girl', 1, a.x, a.y, a.z);
    this.pose('girl');
    this.hand('girl', 1, a);
    b.copy(c).addScaledVector(ahead, 0.012).sub(a);
    this.hold('brush', a, b).scale.setScalar(1.25);
    this.hold('froth', b.copy(c).addScaledVector(ahead, 0.008).addScaledVector(over, -0.012)).scale.setScalar(1.6 + 0.3 * Math.sin(t * 5));
    this.cupOnCounter();
    this.calm(t);
  },

  /** The cup, standing on the basin counter by the bowl. */
  cupOnCounter() {
    const { basin } = this.plan;
    this.hold('cup', a.set(basin.bowl.x + 0.08, basin.top, basin.bowl.z + 0.32));
  },

  /** "Brush gently, up and down, and round and round": the dentist brushes the big model of teeth with a big brush. */
  updown(t) {
    const spot = this.plan.spots.demo;
    this.at('dentist', spot); this.idle('dentist', t);
    const { wide } = this.plan.jaw;
    this.bite(0.18);
    const circles = t > 2.7; // "round and round" in the English voice
    const k = during(t, 0.6, 99, 0.6);
    const dy = circles ? 0.035 * Math.sin(t * 7) : 0.045 * Math.sin(t * 6.2);
    const dx = circles ? 0.035 * Math.cos(t * 7) : 0;
    this.onJaw(dx * k, wide * 0.22 + dy * k, wide * 0.42 + 0.03, b);
    // The handle comes from the bristles towards her, and a little up.
    const her = this.people.dentist.mesh.position;
    a.set(her.x, 1.05, her.z).sub(b).normalize().multiplyScalar(0.42).add(b);
    this.reach('dentist', 1, a.x, a.y, a.z, k);
    this.gaze('dentist', b.x, b.y, b.z, t < 8 ? 1 : 0.4);
    if (t > 8) this.atChild('dentist', during(t, 8, 99, 0.6));
    this.pose('dentist');
    this.hand('dentist', 1, a);
    const dir = c.copy(b).sub(a);
    const big = this.hold('bigBrush', a, dir);
    // Its bristles to the teeth.
    big.rotateY(Math.PI);
    for (const kind of ['front', 'side', 'back']) this.glow(kind, 0);
    this.at('girl', this.plan.spots.watch); this.idle('girl', t);
    this.gaze('girl', b.x, b.y, b.z);
    this.pose('girl');
    this.calm(t);
  },

  /** "Then we rinse our mouth with clean water": she drinks from her cup, swishes, and spits into the basin. */
  rinse(t) {
    const { basin } = this.plan;
    const made = this.at('girl', this.plan.spots.basin); this.idle('girl', t);
    const p = made.pose;
    const drink = during(t, 0.6, 2.4, 0.6);
    const bend = smooth((t - 3.1) / 0.5) * (1 - smooth((t - 5.9) / 0.6));
    if (bend > 0) {
      const { h, hipWide, ankle } = made.size;
      p[AT.lean] = 0.45 * bend;
      p[AT.z] -= 0.09 * bend * h;
      plant(made, p, 1, hipWide * 1.08, ankle, 0);
      plant(made, p, -1, -hipWide * 1.08, ankle, 0);
    }
    // The swish: cheeks full, the head rocking side to side.
    if (t > 2.4 && t < 3.1) p[AT.head + 2] = 0.16 * Math.sin((t - 2.4) * 11);
    if (t > 6.3) this.atChild('girl', during(t, 6.3, 99, 0.5));
    this.pose('girl');
    this.mouth('girl', c);
    if (drink > 0.01) {
      const atCounter = b.set(basin.bowl.x + 0.08, basin.top + 0.05, basin.bowl.z + 0.32);
      a.copy(c).addScaledVector(ahead, 0.06).addScaledVector(over, -0.05);
      a.lerp(atCounter, 1 - smooth(drink));
      this.reach('girl', 1, a.x, a.y - 0.03, a.z);
      p[AT.head] -= 0.18 * smooth((t - 1.6) / 0.5) * drink;
      this.pose('girl');
      this.hand('girl', 1, a);
      a.y -= 0.035;
      // Upright, then tipped to her lips while she drinks.
      const tip = smooth((t - 1.4) / 0.5) * drink;
      b.copy(UP).lerp(c.clone().sub(a).normalize(), tip * 0.9);
      this.hold('cup', a, b);
    } else {
      this.cupOnCounter();
    }
    // The water she spits: drops from her mouth to the bowl.
    this.mouth('girl', c);
    const mesh = this.drops;
    mesh.visible = true;
    const bowl = basin.bowl, floor = basin.top + 0.02;
    for (let i = 0; i < DROPS; i += 1) {
      const age = t - 3.7 - i * 0.05;
      if (age < 0 || age > 0.55 || t > 5.6) { dummy.scale.setScalar(0); }
      else {
        const k = age / 0.55;
        dummy.position.set(
          lerp(c.x, bowl.x, k) + 0.01 * Math.sin(i * 2.3),
          lerp(c.y - 0.02, floor, k) + 0.08 * Math.sin(k * Math.PI) * 0.3,
          lerp(c.z, bowl.z, k) + 0.01 * Math.cos(i * 1.7),
        );
        dummy.scale.setScalar(0.8 + 0.4 * ((i * 0.37) % 1));
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    this.calm(t);
  },

  /** "Too many sweets… hurt our teeth": the friendly tooth frowns and shivers, and brown spots come on it. */
  sweets(t) {
    const decay = smooth((t - 2.0) / 2.5);
    this.feel(t, { mood: t > 1.6 ? -1 : 1, decay, shiver: during(t, 2.0, 99, 0.6) * 0.8 });
    this.watchFriend(t, true);
  },

  /** "Fruits and vegetables keep our teeth strong…": the spots go, it smiles, shines and hops. */
  fruit(t) {
    const clean = smooth((t - 1.0) / 2.0);
    this.feel(t, { mood: t > 1.4 ? 1 : -1, decay: 1 - clean, shine: smooth((t - 2.5) / 0.8), hop: smooth((t - 3.0) / 0.6) * 0.7 });
    this.watchFriend(t, false);
  },

  /** The girl and the dentist by the counter, watching the friendly tooth; on the sweets the dentist shakes a finger, no. */
  watchFriend(t, no) {
    const { tooth } = this.plan;
    this.at('girl', this.plan.spots.watch); this.idle('girl', t);
    this.gaze('girl', tooth.x, 1.1, tooth.z);
    if (t > 6) this.atChild('girl', during(t, 6, 99, 0.6));
    this.pose('girl');
    this.at('dentist', this.plan.spots.demo); this.idle('dentist', t);
    if (no) {
      const to = this.infront('dentist', 0.32, 0.12 + 0.05 * Math.sin(t * 9), this.people.dentist.size.h * 0.82);
      this.reach('dentist', 1, to.x, to.y, to.z, during(t, 2.5, 99, 0.5));
    }
    this.atChild('dentist', 0.7);
    this.pose('dentist');
  },

  /** "We visit the dentist to check our teeth": the girl sits in the chair under the lamp; the dentist looks in her mouth with a little mirror. */
  dentist(t) {
    const { chair } = this.plan;
    const made = this.people.girl, p = made.pose;
    made.mesh.visible = true;
    const seat = inChair(chair, 0, chair.seat + 0.02, -0.06);
    made.mesh.position.set(seat.x, seat.y, seat.z);
    made.mesh.rotation.y = chair.facing;
    still(p);
    p[AT.y] = (made.size.seat ?? made.size.h * 0.108) * 0.92 - made.size.hipY;
    p[AT.lean] = -0.32;
    p[AT.z] = -0.03;
    p[AT.chest] = 0.02 + 0.012 * Math.sin(t * 1.9);
    // Her legs lie out along the leg rest.
    for (const leg of [AT.legR, AT.legL]) { p[leg] = 1.42; p[leg + 1] = 0.05; p[leg + 3] = 0.34; p[leg + 4] = 0.1; }
    // Hands on the arm rests.
    for (const s of [1, -1]) {
      const rest = inChair(chair, s * 0.3, chair.seat + 0.25, 0.05);
      this.reach('girl', s, rest.x, rest.y, rest.z);
    }
    // Mouth open to the dentist, then a look at the child.
    p[AT.head] = -0.15;
    if (t > 7) this.atChild('girl', during(t, 7, 99, 0.6));
    this.pose('girl');
    this.lampMaterial.emissiveIntensity = 1.2 * during(t, 0.8, 99, 0.4);

    this.at('dentist', this.plan.spots.check); this.idle('dentist', t);
    this.mouth('girl', c);
    const look = during(t, 1.5, 7.0, 0.6);
    this.reach('dentist', 1, c.x + 0.12, c.y + 0.06, c.z + 0.04, look);
    this.gaze('dentist', c.x, c.y, c.z, 1);
    this.dentistLean(look);
    if (t > 7.2) this.atChild('dentist', during(t, 7.2, 99, 0.6));
    this.pose('dentist');
    if (look > 0.1) {
      this.hand('dentist', 1, a);
      b.copy(c).addScaledVector(ahead, 0.03).sub(a);
      this.hold('mirror', a, b);
    }
    this.calm(t);
  },

  /** The dentist bends a little over the chair. */
  dentistLean(much) {
    const p = this.people.dentist.pose;
    p[AT.lean] += 0.25 * much;
  },

  /** "Brush every day, and smile!": everybody waves, and the friendly tooth hops and shines. */
  bye(t) {
    this.hello(t);
    this.feel(t, { mood: 1, hop: 0.8, shine: 1 });
    for (const kind of ['front', 'side', 'back']) this.glow(kind, 0.25 + 0.25 * Math.sin(t * 3));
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

    // The model and the friendly tooth as they are when nothing happens to them.
    for (const kind of ['front', 'side', 'back', 'loose']) this.glow(kind, 0);
    this.bite(0.15);
    const L = this.lower.loose, home = L.userData.home;
    L.visible = true; L.position.set(home.x, 0, home.z); L.rotation.set(0, home.an, 0);
    this.newTooth.visible = false;
    this.lampMaterial.emissiveIntensity = 0;
    for (const mesh of [...Object.values(this.held), this.drops]) mesh.visible = false;
    this.held.brush.scale.setScalar(1);
    this.held.froth.scale.setScalar(1);
    this.cupOnCounter();

    if (!this.people) { this.calm(into); return; }
    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();
    for (const made of Object.values(this.people)) made.mesh.visible = false;
    // The child is walked to this step's place first: what happens waits for them, as the voice does.
    this[act](Math.max(0, into - (this.plan.walks[act] ?? 0)));
  },
});
