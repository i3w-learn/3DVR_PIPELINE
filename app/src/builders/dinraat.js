/**
 * Day and night on one little green hill ("दिन और रात").
 *
 * The page itself is the thing taught: the whole sky round the child is one
 * soft colour, and that colour changes as the day goes: peach before the
 * sun, gold and pale blue in the morning, bright blue at noon, orange and
 * rose in the evening, deep blue at night, and peach again. Nothing else is
 * behind the hill.
 *
 * In front of the child is one low round hill, like a toy: a little house
 * with a teal door and one window, a round tree, a white cock on a post, a
 * few flowers, and a girl who lives in the house. The lesson
 * (tools/build/daynight.js) is her day, a step a line:
 *
 *   hello     the sky is day on the left and night on the right
 *   morning   the sun comes up sleepy from behind the hill, the cock crows,
 *             the birds fly up, she comes out and stretches
 *   sun       the sun comes close, big and smiling, its rays turning; its
 *             light pours down and the flowers open
 *   day       bright blue, two white clouds; her friend comes with a ball
 *   play      the two of them throw the ball
 *   evening   the sun goes down red behind the hill, the birds fly home to
 *             the tree, her friend goes home and she walks to her door
 *   night     deep blue; the window lights up
 *   moon      the moon comes up where the sun did, big, with a kind face
 *   stars     the stars come out one by one and twinkle; one falls
 *   sleep     the house comes close and its front goes down like a doll's
 *             house: she is in bed, asleep; the lamp goes out
 *   again     the moon goes down, the sky warms, the sun comes up, the cock
 *             crows and she comes out and waves
 *
 * The sun and the moon go over on the same path, rising on the child's left.
 * The land's own light goes with them (the stage's `#sun` and `#sun-sky`,
 * and how much the sky lights things), and is put back when the lesson ends.
 *
 * ## The same on every headset, and still when paused
 *
 * All of it is a plain sum of which step the class is on and how many
 * seconds into it (lesson-seconds.js): thirty headsets see the sun come up
 * at the same moment, and the teacher's Pause holds it where it is.
 *
 * Everything here is drawn from simple shapes; nothing is downloaded.
 */

import { block, box, drum, painted } from './habithome.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 once `takes` seconds have gone by after it, and smooth between. */
const ease = (t, from, takes) => smooth((t - from) / takes);
/** 1 between `from` and `to`, coming and going over `soft` seconds. */
const during = (t, from, to, soft = 0.4) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** A thing popping up: from nothing to its size, a little past it and back. */
const popUp = (t) => (t <= 0 ? 0 : smooth(t / 0.45) * (1 + 0.12 * Math.sin(clamp01(t / 0.7) * Math.PI)));
/** The same angle as `to`, written the way round that is nearest to `from`. */
const turned = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

/* -------------------------------------------------------------- colours -- */

const GRASS = '#86d45c', GRASS_DEEP = '#6cc04a', EARTH = '#d99a63', STONE = '#f4e2b8';
const CREAM = '#fff0cf', ROOF = '#e2523a', ROOF_DEEP = '#bf3f2c', DADO = '#f2b58c', TEAL = '#2f9a98', TEAL_DEEP = '#22807f';
const WHITE = '#fffaf0', WOOD = '#d9a866', WOOD_DARK = '#b98a55', POT = '#cf7448', PLINTH = '#79c653';
const TRUNK = '#a87548', LEAF = '#62b35c', LEAF_LIGHT = '#7cc66c', LEAF_DEEP = '#4d9c52', FRUIT = '#ef4b4b';
const INK = '#2b1d16', MOUTH = '#a8323d', CHEEK = '#f29a8e', HAIR = '#2e211c';
const COMB = '#e2364c', BEAK = '#f6b21c';

/** The two children. */
const GIRL = { skin: '#d9a070', frock: '#ef5873', trim: '#ffd23f', sleeve: '#ef5873', shoe: '#3f7fc0', ribbon: '#ffd23f', bunches: true };
const BOY = { skin: '#c98a5c', shirt: '#ffc533', shorts: '#3f7fc0', trim: '#ffffff', sleeve: '#ffc533', shoe: '#e2364c' };

/**
 * How the sky and the light are at each time of day. `top` and `low` are the
 * sky overhead and at the edge of the world; `key` is the colour of the light
 * that throws shadows, `power` how strong it is and `from` where it comes
 * from; `fill` and `floor` are the soft light from above and from below, and
 * `soft` how strong; `air` is how much the sky itself lights things.
 */
const LOOKS = {
  predawn: { top: '#46509f', low: '#f3a892', key: '#c3c8ff', power: 0.75, fill: '#9aa0e0', floor: '#676ca6', soft: 0.9, air: 0.16, from: [-6, 8, 7], cloud: '#d9c4dc' },
  dawn: { top: '#f5a5b6', low: '#ffd9a6', key: '#ffc9a0', power: 1.0, fill: '#ffdcd2', floor: '#dcc496', soft: 0.85, air: 0.36, from: [-7, 7, 7], cloud: '#ffe1d6' },
  morning: { top: '#8ed2f4', low: '#ffeab2', key: '#ffe6ba', power: 1.3, fill: '#fff5e0', floor: '#d9e8ac', soft: 0.85, air: 0.5, from: [-7, 8, 7], cloud: '#ffffff' },
  sunny: { top: '#62bcf4', low: '#ffefc0', key: '#fff0c8', power: 1.55, fill: '#fff8e6', floor: '#dcecae', soft: 0.8, air: 0.55, from: [-6, 9, 7], cloud: '#ffffff' },
  day: { top: '#3ea6ee', low: '#93d3f8', key: '#fff3e0', power: 1.4, fill: '#f2f8ff', floor: '#d6ecb8', soft: 0.78, air: 0.55, from: [-2.5, 10, 7], cloud: '#ffffff' },
  evening: { top: '#f4858f', low: '#ffb866', key: '#ffac6c', power: 1.2, fill: '#ffd2b2', floor: '#dba272', soft: 0.78, air: 0.4, from: [6.5, 6.5, 7], cloud: '#ffc3b0' },
  dusk: { top: '#5a4a9e', low: '#ec8a80', key: '#dca4c4', power: 0.85, fill: '#ac94dc', floor: '#74648e', soft: 0.82, air: 0.2, from: [5, 7.5, 7], cloud: '#c9a0c8' },
  night: { top: '#1c2569', low: '#33419c', key: '#c9d6ff', power: 0.95, fill: '#aebcf2', floor: '#5a66a6', soft: 0.85, air: 0.14, from: [-5, 9, 7], cloud: '#8f9be0' },
  moonlit: { top: '#212c7a', low: '#3b4aac', key: '#e6ecff', power: 1.25, fill: '#b8c4f6', floor: '#5f6cae', soft: 0.9, air: 0.16, from: [-5, 9, 7], cloud: '#8f9be0' },
};
for (const look of Object.values(LOOKS)) for (const key of ['top', 'low', 'key', 'fill', 'floor', 'cloud']) look[key] = new THREE.Color(look[key]);

/* ------------------------------------------------------------- measures -- */

/** The hill: half its width and half its depth, how high its middle is over its foot, and how high its foot is. */
const HILL = { rx: 3.4, rz: 1.5, high: 0.56, foot: 0.1 };
/** How high the grass is at a place on the hill. */
const hillY = (x, z) => HILL.foot + HILL.high * Math.sqrt(Math.max(0, 1 - (x / HILL.rx) ** 2 - (z / HILL.rz) ** 2));

/** The house: half its width and depth, how high its walls and roof are, how thick a wall is. */
const HOUSE = { hx: 0.85, hz: 0.5, wall: 1.25, roof: 0.6, ridge: 0.6, thick: 0.06 };
const DOOR = { x0: -0.62, x1: -0.12, h: 1.0 };
const PANE = { x0: 0.12, x1: 0.62, y0: 0.45, y1: 0.95 };
/** Where the house stands, how it is turned and how big it is: at home, and when it comes close to show who sleeps in it. */
const HOME = { x: 1.7, z: -0.3, yaw: -0.3, size: 1 };
const SHOWN = { x: -0.6, z: 0.35, yaw: 0.14, size: 1.25 };
/** A place given in the house's own metres (across, out from its middle), in the hill's. */
const byHouse = (lx, lz) => [
  HOME.x + lx * Math.cos(HOME.yaw) + lz * Math.sin(HOME.yaw),
  HOME.z - lx * Math.sin(HOME.yaw) + lz * Math.cos(HOME.yaw),
];

const TREE = { x: 3.2, z: 0.1 };
const POST = { x: -2.6, z: 0.75, high: 0.62 };

/** Where the children stand: playing, the friend, where he comes from, by her door at night, in her doorway and inside it. */
const SPOT = {
  play: [-0.55, 1.0], friend: [-1.5, 1.0], far: [-2.4, -0.95], night: [0.9, 0.92], wake: [0.6, 0.98],
  step: byHouse(-0.37, 0.95), inside: byHouse(-0.37, 0.05), left: [-0.45, 1.0], right: [0.45, 1.0],
};

/**
 * The picture the teacher sees is 1280 dots by 720, its middle level with
 * the child's eyes, and a thing a metre big a metre away is 437 dots. Where
 * the sun, the moon, the stars and the clouds are is written in those dots,
 * and how far off each is in metres: that is how it was drawn.
 */
const VIEW = { cx: 640, cy: 360, f: 437 };
const FAR = { sun: 5.7, moon: 5.7, star: 5.95, cloud: 5.2, bird: 4.6 };

/** The path the sun and the moon go over on: `u` is 0 where they rise, 1 where they set. */
const ARC = { cx: 515, cy: 530, ax: 150, ay: 425 };
const arc = (u) => [ARC.cx - ARC.ax * Math.cos(Math.PI * u), ARC.cy - ARC.ay * Math.sin(Math.PI * u)];
/** Where the sun and the moon come close and big, and where the moon rests after. */
const HERO = [410, 208];
const RESTS = 0.3;
/** Where the moon watches from while she sleeps: over the roof of the house that has come close. */
const WATCH = [300, 70];
/** How many dots across the sun and the moon are, when they are not close. */
const SUN = 84, MOON = 120;
/** Each star: where it is, and how big (metres from its middle to a point). The first five are on the night side of the title. */
const STARS = [
  [690, 42, 0.2], [1182, 122, 0.25], [1238, 214, 0.2], [694, 236, 0.17], [1215, 300, 0.16],
  [190, 92, 0.27], [522, 168, 0.22], [258, 262, 0.2], [420, 66, 0.24], [600, 84, 0.18],
  [128, 208, 0.18], [455, 282, 0.24], [606, 240, 0.2], [352, 338, 0.17], [62, 262, 0.2], [566, 336, 0.16],
];
/** The order they come out in. */
const COMES = [5, 8, 1, 6, 11, 0, 10, 12, 2, 7, 9, 14, 3, 13, 15, 4];

/* -------------------------------------------------------------- drawing -- */

const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.05], across = 18, down = 12) =>
  ({ geometry: new THREE.SphereGeometry(r, across, down), matrix: place(x, y, z, turn), color, shade });

/** The same parts, moved together. */
const moved = (parts, matrix) => parts.map((part) => ({ ...part, matrix: matrix.clone().multiply(part.matrix) }));

/** Parts as one thing of matte colour, lit by the day. */
function made(parts, { casts = true } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** Parts as one thing that the day's light does not touch: its colours are as given, times the material's own. */
function glowing(parts, material) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const unlit = (more = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, ...more });

/** A flat picture that faces forwards: `w` by `h`, and what is painted on it. */
function card(w, h, map, more = {}) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false, ...more }),
  );
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A flat sheet of one colour that is not shaded. */
function sheet(w, h, color, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false }));
  mesh.position.set(x, y, z);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A roof of four slopes over a floor `w` by `d`, `h` high, with a ridge `ridge` long. Its eaves are at height 0. */
function hipRoof(w, d, h, ridge) {
  const A = [-w / 2, 0, -d / 2], B = [w / 2, 0, -d / 2], C = [w / 2, 0, d / 2], D = [-w / 2, 0, d / 2];
  const E = [-ridge / 2, h, 0], F = [ridge / 2, h, 0];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([D, C, F, D, F, E, B, A, E, B, E, F, C, B, F, A, D, E, A, B, C, A, C, D].flat(), 3));
  geometry.computeVertexNormals();
  return geometry;
}

/* ------------------------------------------------------------ paintings -- */

const dot = (c, x, y, rx, ry = rx) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };

/** A soft round light: white in the middle, nothing at the edge. */
function glowPaint() {
  return painted(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}

/** The sun's face: asleep (two shut eyes, a small smile) or awake (open eyes, a wide smile). */
function sunPaint(awake) {
  return painted(512, 512, (c) => {
    const g = c.createRadialGradient(256, 226, 30, 256, 256, 252);
    g.addColorStop(0, '#fff4a8');
    g.addColorStop(0.62, '#ffd94c');
    g.addColorStop(1, '#ffb52e');
    c.fillStyle = g;
    dot(c, 256, 256, 252);
    c.fillStyle = 'rgba(255,120,84,0.5)';
    dot(c, 136, 308, 46, 32);
    dot(c, 376, 308, 46, 32);
    c.strokeStyle = '#7a4310';
    c.fillStyle = '#5c310a';
    c.lineCap = 'round';
    c.lineWidth = 15;
    for (const x of [172, 340]) {
      if (awake) {
        dot(c, x, 226, 25, 29);
        c.fillStyle = '#ffffff';
        dot(c, x + 9, 215, 9);
        c.fillStyle = '#5c310a';
      } else {
        c.beginPath();
        c.arc(x, 216, 30, Math.PI * 0.12, Math.PI * 0.88);
        c.stroke();
      }
    }
    c.beginPath();
    if (awake) c.arc(256, 270, 92, Math.PI * 0.16, Math.PI * 0.84);
    else c.arc(256, 296, 44, Math.PI * 0.2, Math.PI * 0.8);
    c.stroke();
  });
}

/** The sun's rays: twelve round petals, a long one and a short one in turn. The disc is 132 dots from the middle to its edge. */
function raysPaint() {
  return painted(512, 512, (c) => {
    c.translate(256, 256);
    c.fillStyle = '#ffb92f';
    c.strokeStyle = '#ffb92f';
    c.lineJoin = 'round';
    c.lineWidth = 18;
    for (let i = 0; i < 12; i += 1) {
      const tip = i % 2 ? 202 : 236;
      c.save();
      c.rotate((i / 12) * TAU);
      c.beginPath();
      c.moveTo(-17, -152);
      c.lineTo(0, -tip);
      c.lineTo(17, -152);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
  });
}

/** The sun's light coming down: five soft beams from the top middle, fading as they go. */
function beamsPaint() {
  return painted(512, 512, (c) => {
    c.translate(256, 0);
    for (const a of [-0.52, -0.26, 0, 0.26, 0.52]) {
      c.save();
      c.rotate(a);
      const g = c.createLinearGradient(0, 30, 0, 500);
      g.addColorStop(0, 'rgba(255,226,120,0.95)');
      g.addColorStop(0.55, 'rgba(255,232,140,0.5)');
      g.addColorStop(1, 'rgba(255,238,160,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-9, 30);
      c.lineTo(-44, 506);
      c.lineTo(44, 506);
      c.lineTo(9, 30);
      c.closePath();
      c.fill();
      c.restore();
    }
  });
}

/** The moon: a thick crescent, cream, with a shut eye, a small smile and a pink cheek. */
function moonPaint() {
  return painted(512, 512, (c) => {
    const g = c.createRadialGradient(190, 220, 20, 256, 256, 250);
    g.addColorStop(0, '#fffdf0');
    g.addColorStop(0.7, '#fff3c2');
    g.addColorStop(1, '#ffe394');
    c.fillStyle = g;
    dot(c, 256, 256, 240);
    // The bite out of it: what is left is thick on the left, with a horn above and a horn below.
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = '#000';
    dot(c, 414, 214, 192);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(255,140,130,0.55)';
    dot(c, 96, 286, 28, 20);
    c.strokeStyle = '#8a6420';
    c.lineCap = 'round';
    c.lineWidth = 12;
    c.beginPath();
    c.arc(138, 226, 25, Math.PI * 0.12, Math.PI * 0.88);
    c.stroke();
    c.beginPath();
    c.arc(150, 296, 32, Math.PI * 0.14, Math.PI * 0.74);
    c.stroke();
  });
}

/** A "z" that a sleeper breathes out. */
function zPaint() {
  return painted(128, 128, (c) => {
    c.font = 'bold 118px Helvetica, Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = 12;
    c.strokeStyle = '#4a59b8';
    c.fillStyle = '#fff6c9';
    c.strokeText('z', 64, 58);
    c.fillText('z', 64, 58);
  });
}

/** The tail a falling star leaves: bright at its head (the right), nothing at its end. */
function tailPaint() {
  return painted(256, 32, (c) => {
    const g = c.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, 'rgba(255,246,180,0)');
    g.addColorStop(1, 'rgba(255,246,180,0.95)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 16);
    c.lineTo(256, 2);
    c.lineTo(256, 30);
    c.closePath();
    c.fill();
  });
}

/* ------------------------------------------------------------------ sky -- */

/** The sky all round: its colours are set as the day goes (`paintSky`). */
function skyMesh(radius) {
  const geometry = new THREE.SphereGeometry(radius, 96, 32);
  const position = geometry.getAttribute('position');
  const up = new Float32Array(position.count), right = new Float32Array(position.count);
  for (let i = 0; i < position.count; i += 1) {
    up[i] = Math.min(1, Math.max(0, position.getY(i) / radius) * 2.1);
    right[i] = smooth(0.5 + position.getX(i) / (radius * 0.07));
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(position.count * 3), 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  mesh.userData = { up, right, castShadow: false, receiveShadow: false };
  return mesh;
}

/** Colour the sky: `a` all round, or `a` on the left and `b` on the right when `split` is 1. */
function paintSky(mesh, a, b, split) {
  const colour = mesh.geometry.getAttribute('color');
  const { up, right } = mesh.userData;
  for (let i = 0; i < colour.count; i += 1) {
    const k = up[i], w = right[i] * split;
    colour.setXYZ(
      i,
      lerp(lerp(a.low.r, a.top.r, k), lerp(b.low.r, b.top.r, k), w),
      lerp(lerp(a.low.g, a.top.g, k), lerp(b.low.g, b.top.g, k), w),
      lerp(lerp(a.low.b, a.top.b, k), lerp(b.low.b, b.top.b, k), w),
    );
  }
  colour.needsUpdate = true;
}

/** A star of five points, a metre from its middle to a point. */
function starShape() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 ? 0.52 : 1, a = (i / 10) * TAU + Math.PI / 2;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

/** A white cloud, about two metres long. */
function cloudParts() {
  return [
    ball(0.36, -0.62, 0, 0, '#ffffff', { sy: 0.8 }, [0.9, 1], 16, 10),
    ball(0.5, -0.16, 0.14, 0, '#ffffff', { sy: 0.82 }, [0.9, 1], 18, 12),
    ball(0.42, 0.4, 0.06, 0, '#ffffff', { sy: 0.8 }, [0.9, 1], 16, 10),
    ball(0.3, 0.8, -0.04, 0, '#ffffff', { sy: 0.78 }, [0.9, 1], 14, 10),
    ball(0.34, 0.1, -0.1, 0.1, '#ffffff', { sx: 2.4, sy: 0.5 }, [0.9, 1], 16, 8),
  ];
}

/* ----------------------------------------------------------------- hill -- */

function hillGroup() {
  const { rx, rz, high, foot } = HILL;
  const group = new THREE.Group();
  const dome = new THREE.SphereGeometry(1, 72, 18, 0, TAU, 0, Math.PI / 2);
  const hill = new THREE.Mesh(mergeParts([
    { geometry: dome, matrix: place(0, foot, 0, { sx: rx, sy: high, sz: rz }), color: GRASS, shade: [0.9, 1.04] },
    { ...drum(1, 1, foot + 0.02, 0, foot / 2 - 0.01, 0, EARTH, { sx: rx + 0.02, sz: rz + 0.02 }, 72), shade: [0.84, 1] },
  ]), flatMaterial());
  hill.userData.castShadow = false;
  group.add(hill);

  const flat = [];
  // Deeper green, low and round, here and there in the grass.
  for (const [x, z, r] of [[-2.3, 0.55, 0.42], [-1.0, -0.5, 0.5], [0.55, 0.55, 0.4], [2.45, 0.35, 0.36], [-0.2, 1.2, 0.3], [1.6, 1.05, 0.3], [-2.0, -0.6, 0.34]]) {
    flat.push(ball(1, x, hillY(x, z) - 0.05, z, GRASS_DEEP, { sx: r, sy: 0.062, sz: r * 0.55 }, [1, 1], 16, 8));
  }
  // Stepping stones from her door to where the children play.
  for (const [x, z, turn] of [[0.87, 0.66, 0.3], [0.6, 0.78, -0.2], [0.3, 0.88, 0.4], [0.0, 0.95, 0], [-0.28, 0.99, -0.3]]) {
    flat.push(ball(1, x, hillY(x, z) - 0.014, z, STONE, { sx: 0.15, sy: 0.03, sz: 0.1, ry: turn }, [1, 1], 14, 8));
  }
  const ground = made(flat, { casts: false });
  group.add(ground);
  return group;
}

/** The flowers in the grass: where each is, and its colour. */
const FLOWERS = [
  [-2.1, 1.12, '#ff7d6b'], [-1.02, 1.26, '#ffd23f'], [0.18, 1.32, '#ff8fb0'], [0.98, 1.24, '#ffffff'],
  [1.92, 1.02, '#ffd23f'], [2.55, 0.6, '#ff7d6b'], [-2.95, 0.3, '#ffffff'], [-1.6, 1.3, '#ff8fb0'],
];

function flowerHead(color) {
  const parts = [];
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * TAU + 0.3;
    parts.push(ball(0.036, Math.cos(a) * 0.046, Math.sin(a) * 0.046, 0, color, { sz: 0.42 }, [0.92, 1.04], 10, 8));
  }
  parts.push(ball(0.028, 0, 0, 0.014, '#ffb300', { sz: 0.6 }, [1, 1], 10, 8));
  const head = made(moved(parts, place(0, 0, 0, { rx: -0.5 })), { casts: false });
  return head;
}

/* ---------------------------------------------------------------- house -- */

function houseGroup(roomPaint) {
  const { hx, hz, wall, thick } = HOUSE;
  const group = new THREE.Group();
  const z = hz - thick / 2, floor = 0.02, top = wall + floor;

  group.add(made([
    box(2 * hx + 0.12, 0.36, 2 * hz + 0.12, 0, -0.16, 0, PLINTH),
    box(2 * hx, thick, 2 * hz, 0, -0.012, 0, WOOD),
    box(2 * hx, wall, thick, 0, wall / 2 + floor, -z, CREAM),
    box(thick, wall, 2 * hz, -(hx - thick / 2), wall / 2 + floor, 0, CREAM),
    box(thick, wall, 2 * hz, hx - thick / 2, wall / 2 + floor, 0, CREAM),
  ]));
  group.add(made([
    { geometry: hipRoof(2 * hx + 0.36, 2 * hz + 0.36, HOUSE.roof, HOUSE.ridge), matrix: place(0, top, 0), color: ROOF, shade: [0.82, 1.05], flat: true },
    box(2 * hx + 0.16, 0.05, 2 * hz + 0.16, 0, top - 0.02, 0, WHITE),
    box(0.2, 0.44, 0.2, 0.46, top + 0.38, -0.1, CREAM),
    box(0.27, 0.06, 0.27, 0.46, top + 0.62, -0.1, ROOF_DEEP),
  ]));

  // What is inside: lit by her lamp, not by the day, so it is warm at night and blue when the lamp is out.
  const inner = hx - thick, back = -z + thick / 2 + 0.004;
  const room = glowing([
    box(2 * inner, wall, 0.008, 0, wall / 2 + floor, back, '#ffe3ba'),
    box(0.008, wall, 2 * hz - thick, -inner, wall / 2 + floor, 0, '#ffd6a4'),
    box(0.008, wall, 2 * hz - thick, inner, wall / 2 + floor, 0, '#ffd6a4'),
    box(2 * inner, 0.008, 2 * hz - thick, 0, floor + 0.002, 0, '#eebf86'),
    box(2 * inner, 0.008, 2 * hz - thick, 0, top - 0.03, 0, '#fff0d6'),
    { ...drum(1, 1, 0.008, 0.22, floor + 0.008, 0.2, '#ee8a70', { sx: 0.42, sz: 0.2 }, 24) },
    { ...drum(1, 1, 0.008, 0.22, floor + 0.012, 0.2, '#ffd38a', { sx: 0.3, sz: 0.13 }, 24) },
    // A picture on the wall: a yellow sun on blue.
    box(0.36, 0.3, 0.02, 0.36, 0.92, back + 0.012, WOOD_DARK),
    box(0.3, 0.24, 0.02, 0.36, 0.92, back + 0.018, '#7cc8f4'),
    ball(0.07, 0.36, 0.91, back + 0.022, '#ffd23f', { sz: 0.2 }, [1, 1], 14, 10),
    // Her bed, along the back wall.
    block(-0.74, 0.42, 0.1, 0.27, -0.4, 0.08, WOOD),
    block(-0.78, -0.72, floor, 0.66, -0.42, 0.1, WOOD_DARK),
    block(0.4, 0.46, floor, 0.44, -0.42, 0.1, WOOD_DARK),
    block(-0.72, 0.4, 0.27, 0.36, -0.39, 0.07, '#fff8ec'),
    ball(1, -0.5, 0.4, -0.16, '#dcefff', { sx: 0.19, sy: 0.06, sz: 0.17 }, [0.92, 1.03], 16, 10),
    // A little table for the lamp.
    { ...drum(0.1, 0.1, 0.03, 0.62, 0.34, -0.18, WOOD, {}, 16) },
    { ...drum(0.03, 0.04, 0.32, 0.62, 0.18, -0.18, WOOD_DARK, {}, 10) },
    { ...drum(0.02, 0.045, 0.12, 0.62, 0.41, -0.18, '#ffffff', {}, 10) },
  ], roomPaint);
  group.add(room);

  // She, asleep: her head on the pillow, turned to the child, and the rest of her under a striped quilt.
  const head = moved(headParts(GIRL, true), place(-0.5, 0.52, -0.13, { rx: -0.2, rz: 0.42 }));
  const sleeper = glowing([
    ...head,
    ball(1, -0.02, 0.37, -0.15, '#f0604c', { sx: 0.42, sy: 0.125, sz: 0.235 }, [0.9, 1.04], 20, 12),
    ball(1, -0.33, 0.375, -0.15, '#fff8ec', { sx: 0.05, sy: 0.118, sz: 0.232 }, [0.95, 1.03], 10, 12),
    ball(1, -0.14, 0.372, -0.15, '#ffd23f', { sx: 0.035, sy: 0.131, sz: 0.243 }, [0.92, 1.03], 10, 12),
    ball(1, 0.06, 0.372, -0.15, '#ffd23f', { sx: 0.035, sy: 0.133, sz: 0.246 }, [0.92, 1.03], 10, 12),
    ball(1, 0.25, 0.372, -0.15, '#ffd23f', { sx: 0.035, sy: 0.118, sz: 0.22 }, [0.92, 1.03], 10, 12),
  ], roomPaint);
  group.add(sleeper);

  // The lamp's shade is its own thing: it goes out.
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.11, 0.14, 16), new THREE.MeshBasicMaterial({ color: '#fff2a0', toneMapped: false, fog: false }));
  lamp.position.set(0.62, 0.53, -0.18);
  lamp.userData.castShadow = false;
  group.add(lamp);

  // The front: it goes down into the hill, with its door and its window, to show the room.
  const front = new THREE.Group();
  const F0 = z - thick / 2, F1 = z + thick / 2, D = DOOR, P = PANE;
  const mid = (P.x0 + P.x1) / 2, half = (P.y0 + P.y1) / 2;
  front.add(made([
    block(-hx, D.x0, floor, top, F0, F1, CREAM),
    block(D.x1, P.x0, floor, top, F0, F1, CREAM),
    block(P.x1, hx, floor, top, F0, F1, CREAM),
    block(D.x0, D.x1, D.h + floor, top, F0, F1, CREAM),
    block(P.x0, P.x1, floor, P.y0, F0, F1, CREAM),
    block(P.x0, P.x1, P.y1, top, F0, F1, CREAM),
    block(-hx, D.x0 - 0.04, floor, 0.22, F1, F1 + 0.012, DADO),
    block(D.x1 + 0.04, hx, floor, 0.22, F1, F1 + 0.012, DADO),
    // The window's frame and its bars.
    block(P.x0 - 0.05, P.x1 + 0.05, P.y1, P.y1 + 0.05, F1 - 0.01, F1 + 0.03, WHITE),
    block(P.x0 - 0.08, P.x1 + 0.08, P.y0 - 0.05, P.y0, F1 - 0.01, F1 + 0.06, WHITE),
    block(P.x0 - 0.05, P.x0, P.y0, P.y1, F1 - 0.01, F1 + 0.03, WHITE),
    block(P.x1, P.x1 + 0.05, P.y0, P.y1, F1 - 0.01, F1 + 0.03, WHITE),
    block(mid - 0.014, mid + 0.014, P.y0, P.y1, F1 - 0.01, F1 + 0.02, WHITE),
    block(P.x0, P.x1, half - 0.014, half + 0.014, F1 - 0.01, F1 + 0.02, WHITE),
    // A box of flowers under it.
    block(P.x0 - 0.02, P.x1 + 0.02, P.y0 - 0.2, P.y0 - 0.06, F1, F1 + 0.13, POT),
    ball(0.05, P.x0 + 0.08, P.y0 - 0.02, F1 + 0.08, '#ff7d6b', {}, [0.9, 1.05], 10, 8),
    ball(0.05, mid, P.y0 - 0.0, F1 + 0.08, '#ffd23f', {}, [0.9, 1.05], 10, 8),
    ball(0.05, P.x1 - 0.08, P.y0 - 0.02, F1 + 0.08, '#ff8fb0', {}, [0.9, 1.05], 10, 8),
    ball(0.06, P.x0 + 0.17, P.y0 - 0.05, F1 + 0.07, LEAF, {}, [0.85, 1.05], 10, 8),
    ball(0.06, P.x1 - 0.17, P.y0 - 0.05, F1 + 0.07, LEAF, {}, [0.85, 1.05], 10, 8),
    // The door's frame.
    block(D.x0 - 0.045, D.x0, floor, D.h + floor + 0.045, F1 - 0.01, F1 + 0.02, WHITE),
    block(D.x1, D.x1 + 0.045, floor, D.h + floor + 0.045, F1 - 0.01, F1 + 0.02, WHITE),
    block(D.x0, D.x1, D.h + floor, D.h + floor + 0.045, F1 - 0.01, F1 + 0.02, WHITE),
    block(D.x0 - 0.1, D.x1 + 0.1, -0.02, floor + 0.01, F1, F1 + 0.16, STONE),
  ]));
  const pane = sheet(P.x1 - P.x0, P.y1 - P.y0, '#bfe6ff', mid, half, z);
  front.add(pane);
  const wide = D.x1 - D.x0;
  const hinge = new THREE.Group();
  hinge.position.set(D.x0, floor, F1 - 0.01);
  hinge.add(made([
    box(wide - 0.01, D.h, 0.04, wide / 2, D.h / 2, 0, TEAL),
    box(wide - 0.14, D.h * 0.34, 0.012, wide / 2, D.h * 0.72, 0.022, TEAL_DEEP),
    box(wide - 0.14, D.h * 0.34, 0.012, wide / 2, D.h * 0.27, 0.022, TEAL_DEEP),
    ball(0.03, wide - 0.08, D.h * 0.5, 0.035, '#ffd23f', {}, [0.9, 1.05], 10, 8),
  ]));
  front.add(hinge);
  // The light of the window on the wall round it.
  const shine = card(1.5, 1.5, null, { blending: THREE.AdditiveBlending, color: '#ffc95a', opacity: 0 });
  shine.position.set(mid, half, F1 + 0.075);
  front.add(shine);
  group.add(front);

  // Her breath as she sleeps: three "z", one after the other.
  const zs = [0, 1, 2].map(() => {
    const z1 = card(0.2, 0.2, null, { opacity: 0 });
    group.add(z1);
    return z1;
  });

  return { group, front, hinge, pane, shine, sleeper, lamp, zs };
}

/* ----------------------------------------------------------------- tree -- */

function treeGroup() {
  const lumpy = (part) => ({ ...part, lumpy: 0.08 });
  const mesh = made([
    { ...drum(0.07, 0.115, 1.3, 0, 0.4, 0, TRUNK, {}, 10), shade: [0.85, 1.05] },
    lumpy(ball(0.56, 0, 1.42, 0, LEAF, { sy: 0.94 }, [0.78, 1.08], 22, 16)),
    lumpy(ball(0.38, -0.38, 1.16, 0.05, LEAF_DEEP, {}, [0.8, 1.06], 18, 12)),
    lumpy(ball(0.36, 0.4, 1.2, 0.04, LEAF_DEEP, {}, [0.8, 1.06], 18, 12)),
    lumpy(ball(0.34, 0.08, 1.76, 0, LEAF_LIGHT, {}, [0.82, 1.08], 18, 12)),
    ball(0.05, -0.26, 1.3, 0.5, FRUIT, {}, [0.9, 1.05], 10, 8),
    ball(0.05, 0.2, 1.58, 0.45, FRUIT, {}, [0.9, 1.05], 10, 8),
    ball(0.05, 0.36, 1.16, 0.4, FRUIT, {}, [0.9, 1.05], 10, 8),
    ball(0.05, -0.04, 1.04, 0.5, FRUIT, {}, [0.9, 1.05], 10, 8),
    ball(0.05, -0.46, 1.08, 0.38, FRUIT, {}, [0.9, 1.05], 10, 8),
  ]);
  return mesh;
}
/** Where on the tree each bird sits, in the tree's own metres. */
const PERCH = [[-0.26, 2.0, 0.22], [0.16, 2.14, 0.12], [0.5, 1.6, 0.2]];

/* ------------------------------------------------------- cock and birds -- */

/** The cock: he looks along +x. His head and neck turn about the top of his breast. */
function makeCock() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(made([
    ball(0.13, 0, 0.2, 0, '#fff8ea', { sx: 1.3, sz: 0.85 }, [0.84, 1.04], 16, 12),
    ball(1, -0.02, 0.21, 0.105, '#f2e2c4', { sx: 0.1, sy: 0.07, sz: 0.02 }, [0.9, 1.03], 12, 8),
    ball(1, -0.02, 0.21, -0.105, '#f2e2c4', { sx: 0.1, sy: 0.07, sz: 0.02 }, [0.9, 1.03], 12, 8),
    // His tail: three long feathers, up and back.
    ball(1, -0.2, 0.33, 0, TEAL, { sx: 0.15, sy: 0.04, sz: 0.03, rz: -0.9 }, [0.9, 1.05], 12, 8),
    ball(1, -0.24, 0.27, 0, '#f39a3c', { sx: 0.15, sy: 0.04, sz: 0.03, rz: -0.5 }, [0.9, 1.05], 12, 8),
    ball(1, -0.25, 0.2, 0, COMB, { sx: 0.14, sy: 0.04, sz: 0.03, rz: -0.12 }, [0.9, 1.05], 12, 8),
    rod([0.02, 0.1, 0.04], [0.02, 0, 0.04], 0.012, BEAK, 6),
    rod([0.02, 0.1, -0.04], [0.02, 0, -0.04], 0.012, BEAK, 6),
    ball(1, 0.04, 0.008, 0.04, BEAK, { sx: 0.04, sy: 0.01, sz: 0.022 }, [1, 1], 8, 6),
    ball(1, 0.04, 0.008, -0.04, BEAK, { sx: 0.04, sy: 0.01, sz: 0.022 }, [1, 1], 8, 6),
  ]));
  const head = new THREE.Group();
  head.position.set(0.1, 0.26, 0);
  head.add(made([
    rod([0, -0.02, 0], [0.045, 0.13, 0], 0.052, '#fff8ea', 10),
    ball(0.066, 0.06, 0.17, 0, '#fff8ea', {}, [0.88, 1.04], 14, 10),
    ball(0.028, 0.03, 0.238, 0, COMB, {}, [0.95, 1.05], 10, 8),
    ball(0.032, 0.066, 0.25, 0, COMB, {}, [0.95, 1.05], 10, 8),
    ball(0.026, 0.1, 0.236, 0, COMB, {}, [0.95, 1.05], 10, 8),
    ball(0.026, 0.1, 0.108, 0, COMB, { sy: 1.4 }, [0.95, 1.05], 10, 8),
    ball(0.013, 0.092, 0.188, 0.05, INK, {}, [1, 1], 8, 6),
    ball(0.013, 0.092, 0.188, -0.05, INK, {}, [1, 1], 8, 6),
    { geometry: new THREE.ConeGeometry(0.024, 0.075, 8), matrix: place(0.15, 0.172, 0, { rz: -Math.PI / 2 + 0.22 }), color: BEAK },
    { geometry: new THREE.ConeGeometry(0.02, 0.06, 8), matrix: place(0.142, 0.15, 0, { rz: -Math.PI / 2 - 0.3 }), color: BEAK },
  ]));
  body.add(head);
  return { root, body, head };
}

/** A small white bird: it looks along +x, and its wings turn about its back. */
function makeBird() {
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  root.add(tilt);
  tilt.add(made([
    ball(0.07, 0, 0, 0, '#ffffff', { sx: 1.5 }, [0.86, 1.03], 14, 10),
    ball(0.05, 0.1, 0.03, 0, '#ffffff', {}, [0.9, 1.03], 12, 10),
    ball(1, -0.14, 0.01, 0, '#e6ecf8', { sx: 0.08, sy: 0.016, sz: 0.05 }, [1, 1], 10, 6),
    ball(0.011, 0.128, 0.046, 0.036, INK, {}, [1, 1], 8, 6),
    ball(0.011, 0.128, 0.046, -0.036, INK, {}, [1, 1], 8, 6),
    { geometry: new THREE.ConeGeometry(0.018, 0.06, 8), matrix: place(0.168, 0.022, 0, { rz: -Math.PI / 2 }), color: '#f39a3c' },
  ], { casts: false }));
  const wing = (side) => {
    const group = new THREE.Group();
    group.position.set(0, 0.03, side * 0.04);
    group.add(made([
      ball(1, 0, 0, side * 0.14, '#f4f7ff', { sx: 0.085, sy: 0.012, sz: 0.15 }, [1, 1], 12, 6),
      ball(1, -0.02, 0, side * 0.24, '#c9d4ee', { sx: 0.05, sy: 0.011, sz: 0.06 }, [1, 1], 10, 6),
    ], { casts: false }));
    tilt.add(group);
    return group;
  };
  return { root, tilt, wings: [wing(-1), wing(1)] };
}

/* ------------------------------------------------------------- children -- */

/** A child's head, its middle at 0: round, with hair, two eyes (open, or shut in sleep), pink cheeks and a smile. */
function headParts(kid, shut = false) {
  const parts = [
    ball(0.165, 0, 0, 0, kid.skin, {}, [0.9, 1.04], 24, 18),
    { geometry: new THREE.SphereGeometry(0.174, 24, 12, 0, TAU, 0, 1.25), matrix: place(0, 0.004, -0.008, { rx: -0.42 }), color: HAIR, shade: [0.9, 1.25] },
    ball(0.027, -0.1, -0.04, 0.125, CHEEK, { sy: 0.8, sz: 0.35 }, [1, 1], 10, 8),
    ball(0.027, 0.1, -0.04, 0.125, CHEEK, { sy: 0.8, sz: 0.35 }, [1, 1], 10, 8),
    { geometry: new THREE.TorusGeometry(0.046, 0.008, 6, 16, Math.PI * 0.72), matrix: place(0, -0.026, 0.153, { rx: 0.18, rz: Math.PI * 1.14 }), color: MOUTH },
  ];
  for (const side of [-1, 1]) {
    if (shut) {
      parts.push({ geometry: new THREE.TorusGeometry(0.027, 0.0065, 6, 12, Math.PI * 0.8), matrix: place(side * 0.06, 0.03, 0.153, { rz: Math.PI * 1.1 }), color: INK });
    } else {
      parts.push(ball(0.023, side * 0.06, 0.014, 0.149, INK, { sz: 0.5 }, [1, 1], 12, 10));
      parts.push(ball(0.0075, side * 0.06 + 0.009, 0.024, 0.16, '#ffffff', {}, [1, 1], 8, 6));
    }
    if (kid.bunches) {
      parts.push(ball(0.072, side * 0.19, 0.075, -0.03, HAIR, {}, [0.9, 1.25], 14, 10));
      parts.push(ball(0.026, side * 0.152, 0.118, 0.012, kid.ribbon, {}, [0.95, 1.05], 10, 8));
    } else {
      parts.push(ball(0.03, side * 0.162, -0.008, 0, kid.skin, {}, [0.92, 1.03], 10, 8));
    }
  }
  if (!kid.bunches) parts.push(ball(0.045, 0.03, 0.166, 0.06, HAIR, { sx: 1.5, sy: 0.55 }, [0.9, 1.25], 12, 8));
  return parts;
}

/** A child a metre tall, from round shapes: the head, each arm and each leg turn about their own joints. */
function makeKid(kid) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const torso = kid.frock
    ? [
      { ...drum(0.092, 0.205, 0.37, 0, 0.475, 0, kid.frock, {}, 22), shade: [0.84, 1.04] },
      drum(0.21, 0.21, 0.03, 0, 0.3, 0, kid.trim, {}, 22),
    ]
    : [
      { ...drum(0.105, 0.126, 0.25, 0, 0.535, 0, kid.shirt, {}, 20), shade: [0.88, 1.04] },
      { ...drum(0.13, 0.122, 0.15, 0, 0.355, 0, kid.shorts, {}, 20), shade: [0.88, 1.02] },
    ];
  torso.push(ball(0.1, 0, 0.655, 0, kid.trim, { sy: 0.3 }, [1, 1], 14, 8));
  body.add(made(torso));

  const head = new THREE.Group();
  head.position.set(0, 0.66, 0);
  head.add(made(moved(headParts(kid), place(0, 0.16, 0))));
  body.add(head);

  const arm = (side) => {
    const group = new THREE.Group();
    group.position.set(side * 0.118, 0.625, 0);
    group.add(made([
      rod([0, 0, 0], [0, -0.1, 0], 0.043, kid.sleeve, 8),
      rod([0, -0.08, 0], [0, -0.255, 0], 0.032, kid.skin, 8),
      ball(0.045, 0, -0.275, 0, kid.skin, {}, [0.95, 1.02], 10, 8),
    ]));
    body.add(group);
    return group;
  };
  const leg = (side) => {
    const group = new THREE.Group();
    group.position.set(side * 0.068, 0.33, 0);
    group.add(made([
      rod([0, 0, 0], [0, -0.285, 0], 0.04, kid.skin, 8),
      ball(0.056, 0, -0.295, 0.022, kid.shoe, { sy: 0.62, sz: 1.45 }, [0.9, 1.05], 10, 8),
    ]));
    root.add(group);
    return group;
  };
  return { root, body, head, armL: arm(-1), armR: arm(1), legL: leg(-1), legR: leg(1) };
}

/* ------------------------------------------------------------ the story -- */

const STEPS = ['hello', 'morning', 'sun', 'day', 'play', 'evening', 'night', 'moon', 'stars', 'sleep', 'again'];

const child = () => ({ x: 0, z: 0, yaw: 0, seen: 0, stride: 0, going: 0, hop: 0, lean: 0, armL: [0, 0.12], armR: [0, 0.12], head: [0, 0] });
const body = () => ({ x: 0, y: 0, size: 0, glow: 1 });
const moment = {
  a: { top: new THREE.Color(), low: new THREE.Color() }, b: { top: new THREE.Color(), low: new THREE.Color() },
  light: { key: new THREE.Color(), fill: new THREE.Color(), floor: new THREE.Color(), cloud: new THREE.Color(), from: [0, 0, 0] },
  sun: body(), moon: body(), girl: child(), boy: child(), ball: { x: 0, y: 0, z: 0, seen: 0 },
  star: new Float32Array(STARS.length), cloud: [0, 0], bird: [0, 0, 0],
};

/** The sky and the light: `from` one look, `k` of the way `to` another. Written into `into` (the left, or the whole) and the light. */
function looks(s, from, to = from, k = 0) {
  const A = LOOKS[from], B = LOOKS[to];
  s.a.top.copy(A.top).lerp(B.top, k);
  s.a.low.copy(A.low).lerp(B.low, k);
  s.light.key.copy(A.key).lerp(B.key, k);
  s.light.fill.copy(A.fill).lerp(B.fill, k);
  s.light.floor.copy(A.floor).lerp(B.floor, k);
  s.light.cloud.copy(A.cloud).lerp(B.cloud, k);
  s.light.power = lerp(A.power, B.power, k);
  s.light.soft = lerp(A.soft, B.soft, k);
  s.light.air = lerp(A.air, B.air, k);
  for (let i = 0; i < 3; i += 1) s.light.from[i] = lerp(A.from[i], B.from[i], k);
}

function fresh(s) {
  s.split = 0;
  for (const one of [s.sun, s.moon]) { one.x = 0; one.y = 0; one.size = 0; one.glow = 1; }
  s.awake = 1; s.red = 0; s.beams = 0;
  for (const kid of [s.girl, s.boy]) {
    kid.seen = 0; kid.stride = 0; kid.going = 0; kid.hop = 0; kid.lean = 0; kid.yaw = 0;
    kid.armL[0] = 0; kid.armL[1] = 0.12; kid.armR[0] = 0; kid.armR[1] = 0.12; kid.head[0] = 0; kid.head[1] = 0;
  }
  s.ball.seen = 0;
  s.star.fill(0);
  s.fall = -1;
  s.cloud[0] = 0; s.cloud[1] = 0; s.drift = 0;
  s.bird.fill(-1);
  s.crow = 0; s.doze = 0; s.calls = -1;
  s.door = 0; s.lamp = 0; s.open = 0; s.near = 0; s.room = 1; s.asleep = false; s.zzz = 0;
  s.bloom = 0; s.bloomAt = null; s.flies = 0; s.home = false;
  return s;
}

/** Bring the light `k` of the way to a look's own. */
function lightTo(s, look, k) {
  const L = LOOKS[look], l = s.light;
  l.key.lerp(L.key, k); l.fill.lerp(L.fill, k); l.floor.lerp(L.floor, k); l.cloud.lerp(L.cloud, k);
  l.power = lerp(l.power, L.power, k); l.soft = lerp(l.soft, L.soft, k); l.air = lerp(l.air, L.air, k);
  for (let i = 0; i < 3; i += 1) l.from[i] = lerp(l.from[i], L.from[i], k);
}

/** Put a sky thing at a place of the picture, this many dots across. */
const put = (one, [x, y], size) => { one.x = x; one.y = y; one.size = size; };
const between = ([x0, y0], [x1, y1], k) => [lerp(x0, x1, k), lerp(y0, y1, k)];

/** Stand a child at a place. */
function stands(kid, [x, z], yaw = 0) { kid.x = x; kid.z = z; kid.yaw = yaw; kid.seen = 1; }

/** Walk a child from one place to another, starting at `t0` and taking `takes`: turned the way it goes, and facing `then` once there. */
function walks(kid, from, to, t, t0, takes, was = 0, then = 0) {
  const p = clamp01((t - t0) / takes), e = smooth(p);
  const dx = to[0] - from[0], dz = to[1] - from[1];
  kid.x = from[0] + dx * e;
  kid.z = from[1] + dz * e;
  const heading = Math.atan2(dx, dz);
  kid.yaw = p < 0.5 ? turned(was, heading, smooth(p / 0.14)) : turned(then, heading, smooth((1 - p) / 0.14));
  kid.stride = e * Math.hypot(dx, dz) * (TAU / 0.62);
  kid.going = p > 0 && p < 1 ? Math.sqrt(Math.sin(p * Math.PI)) : 0;
  kid.seen = 1;
}

/** Both arms up and out, in joy. */
function cheers(kid, k, now = 0) {
  kid.armL[1] = lerp(kid.armL[1], 2.5 + 0.12 * Math.sin(now * 9), k);
  kid.armR[1] = lerp(kid.armR[1], 2.5 - 0.12 * Math.sin(now * 9), k);
}
/** One arm up, waving: `side` is -1 for the arm on the child's left as we see it. */
function waves(kid, side, k, t) {
  const arm = side < 0 ? kid.armL : kid.armR;
  arm[1] = lerp(arm[1], 2.45 + 0.32 * Math.sin(t * 9), k);
}

/** Where the ball is when a child holds it: low, at the chest, or high over the head. `k` is 0 low, 1 high. */
function held(kid, k) {
  const out = lerp(0.24, 0.16, k), up = lerp(0.5, 1.13, k);
  return [kid.x + Math.sin(kid.yaw) * out, hillY(kid.x, kid.z) + up + kid.hop, kid.z + Math.cos(kid.yaw) * out];
}
/** A child's arms as they hold the ball: `k` is 0 low, 1 high. */
function holds(kid, k, much = 1) {
  for (const arm of [kid.armL, kid.armR]) {
    arm[0] = lerp(arm[0], lerp(-1.05, -2.62, k), much);
    arm[1] = lerp(arm[1], lerp(-0.22, 0.42, k), much);
  }
}

/** The stars that are out: each from the moment it comes, in its turn. */
function starsOut(s, since, gap = 0.25) {
  COMES.forEach((which, n) => { s.star[which] = popUp(since - n * gap); });
}

/** The night as it is once the moon is up: used by every step after the moon's. */
function nightly(s) {
  looks(s, 'moonlit');
  s.lamp = 1;
  s.flies = 1;
  s.doze = 1;
  s.bird.fill(0);
  s.bloom = 0.45;
}

const TURNS = {
  /** The title: day on the left, with the sun; night on the right, with the moon and five stars. The two children wave. */
  hello(s, t) {
    looks(s, 'day');
    s.b.top.copy(LOOKS.night.top);
    s.b.low.copy(LOOKS.night.low);
    s.split = 1;
    put(s.sun, [500, 150], 124 * popUp(t - 0.2));
    put(s.moon, [780, 150], 140 * popUp(t - 0.5));
    for (let i = 0; i < 5; i += 1) s.star[i] = popUp(t - 0.9 - i * 0.18);
    stands(s.girl, SPOT.left);
    stands(s.boy, SPOT.right);
    waves(s.girl, -1, during(t, 1.0, 6.4), t);
    waves(s.boy, 1, during(t, 1.3, 6.6), t + 0.4);
    s.lamp = 1;
    s.bloom = 1;
  },

  /** Morning: the sun comes up, the cock crows, the birds fly up, and she comes out and stretches. */
  morning(s, t) {
    const dawn = ease(t, 0.5, 2.6), gold = ease(t, 3.0, 3.2);
    if (gold > 0) looks(s, 'dawn', 'morning', gold);
    else looks(s, 'predawn', 'dawn', dawn);
    // The title goes: its two skies become the one sky before the sun.
    const title = 1 - ease(t, 0, 0.7);
    if (title > 0) {
      s.split = 1;
      s.b.top.copy(LOOKS.night.top).lerp(s.a.top, 1 - title);
      s.b.low.copy(LOOKS.night.low).lerp(s.a.low, 1 - title);
      s.a.top.lerp(LOOKS.day.top, title);
      s.a.low.lerp(LOOKS.day.low, title);
      lightTo(s, 'day', title);
      put(s.moon, [780, 150], 140 * title);
      for (let i = 0; i < 5; i += 1) s.star[i] = title;
      stands(s.boy, SPOT.right);
      s.boy.seen = title;
    }
    if (t < 0.6) put(s.sun, [500, 150], 124 * title);
    else put(s.sun, arc(lerp(-0.07, 0.2, ease(t, 0.6, 3.7))), SUN);
    s.awake = t > 4.5 ? 1 : 0;
    s.lamp = 1 - ease(t, 2.4, 0.8);
    s.bloom = 0.45;
    s.calls = 4.0;
    s.crow = during(t, 3.9, 6.9, 0.3);
    for (let i = 0; i < 3; i += 1) s.bird[i] = t < 4.3 + i * 0.3 ? 0 : (t - 4.3 - i * 0.3) / 3.0;
    s.door = ease(t, 3.5, 0.45) - ease(t, 6.2, 0.6);
    const g = s.girl;
    if (t < 0.5) { stands(g, SPOT.left); g.seen = title; }
    else if (t < 3.9) g.seen = 0;
    else if (t < 4.7) walks(g, SPOT.inside, SPOT.step, t, 3.9, 0.8);
    else walks(g, SPOT.step, SPOT.play, t, 4.7, 2.1, 0, -0.25);
    // She stretches: both arms up, leaning back, her face to the sky.
    const stretch = during(t, 7.0, 8.7, 0.45);
    cheers(g, stretch);
    g.lean = -0.1 * stretch;
    g.head[1] = -0.28 * stretch;
    g.head[0] = -0.3 * ease(t, 6.8, 0.6);
  },

  /** The sun: it comes close, awake and smiling; its light pours down and the flowers open. */
  sun(s, t) {
    looks(s, 'morning', 'sunny', ease(t, 0.3, 2.2));
    const close = ease(t, 0.2, 1.6);
    put(s.sun, between(arc(0.2), HERO, close), lerp(SUN, 200, close));
    s.sun.glow = 1 + 0.5 * close + 0.12 * Math.sin(t * 2.4) * close;
    s.beams = ease(t, 1.9, 1.1);
    s.bloom = 0.45 + 0.55 * ease(t, 2.4, 2.6);
    s.bloomAt = t - 2.4;
    const g = s.girl;
    stands(g, SPOT.play, -0.25);
    g.head[0] = -0.3;
    const glad = during(t, 2.6, 6.7, 0.5);
    cheers(g, glad, t);
    g.head[1] = -0.2 * glad;
    g.hop = 0.1 * Math.abs(Math.sin((t - 4.2) * Math.PI / 0.5)) * during(t, 4.2, 6.2, 0.2);
  },

  /** Day: bright blue, two white clouds, and her friend comes over the hill with a ball. */
  day(s, t) {
    looks(s, 'sunny', 'day', ease(t, 0.1, 1.8));
    const back = ease(t, 0.1, 1.5);
    put(s.sun, between(HERO, arc(0.42), back), lerp(200, SUN, back));
    s.sun.glow = 1.5 - 0.5 * back;
    s.beams = 1 - ease(t, 0, 0.7);
    s.bloom = 1;
    s.cloud[0] = popUp(t - 1.5);
    s.cloud[1] = popUp(t - 2.3);
    s.drift = t;
    const g = s.girl, b = s.boy;
    stands(g, SPOT.play, lerp(-0.25, -0.55, ease(t, 2.2, 0.6)));
    g.head[0] = -0.3;
    waves(g, -1, during(t, 2.6, 5.4), t);
    walks(b, SPOT.far, SPOT.friend, t, 2.0, 3.3, 0.9, 0.55);
    b.seen = ease(t, 1.9, 0.4);
    const high = during(t, 5.6, 7.1, 0.4);
    holds(b, high);
    b.hop = 0.09 * Math.abs(Math.sin((t - 5.7) * Math.PI / 0.45)) * during(t, 5.7, 7.05, 0.2);
    [s.ball.x, s.ball.y, s.ball.z] = held(b, high);
    s.ball.seen = b.seen;
  },

  /** We play: the two of them throw the ball to each other, and cheer. */
  play(s, t) {
    looks(s, 'day');
    put(s.sun, arc(lerp(0.42, 0.5, ease(t, 0, 8.5))), SUN);
    s.bloom = 1;
    s.cloud[0] = 1; s.cloud[1] = 1;
    s.drift = 7.5 + t;
    const g = s.girl, b = s.boy;
    stands(g, SPOT.play, -0.55);
    stands(b, SPOT.friend, 0.55);
    // Four throws: he to her, she to him, and again. Between two throws the one who caught it holds it high.
    const THROWS = [0.8, 2.2, 3.6, 5.0], FLIES = 1.05;
    let has = b, k = 1, flying = null;
    THROWS.forEach((at, i) => {
      if (t < at) return;
      const from = i % 2 ? g : b, to = i % 2 ? b : g;
      if (t < at + FLIES) flying = [from, to, (t - at) / FLIES];
      has = to;
    });
    const cheer = during(t, 6.5, 8.2, 0.3);
    const jump = 0.12 * Math.abs(Math.sin((t - 6.5) * Math.PI / 0.44)) * cheer;
    g.hop = jump; b.hop = jump;
    if (flying) {
      const [from, to, p] = flying;
      const A = held(from, 1), B = held(to, 1);
      s.ball.x = lerp(A[0], B[0], p);
      s.ball.z = lerp(A[2], B[2], p);
      s.ball.y = lerp(A[1], B[1], p) + 0.3 * Math.sin(p * Math.PI);
      holds(from, 1, 1 - smooth(p / 0.5));
      holds(to, 1, smooth((p - 0.35) / 0.5));
    } else {
      k = 1 - ease(t, 8.1, 0.38);
      holds(has, k);
      [s.ball.x, s.ball.y, s.ball.z] = held(has, k);
      const other = has === g ? b : g;
      cheers(other, cheer, t);
    }
    s.ball.seen = 1;
    s.ball.spin = t * 5;
  },

  /** Evening: the sun goes down red behind the hill, the birds fly home, her friend goes home and she walks to her door. */
  evening(s, t) {
    const warm = ease(t, 0.2, 3.0), late = ease(t, 6.4, 3.1);
    if (late > 0) looks(s, 'evening', 'dusk', late);
    else looks(s, 'day', 'evening', warm);
    const down = ease(t, 0.3, 7.4);
    put(s.sun, arc(lerp(0.5, 1.07, down)), lerp(SUN, 122, ease(t, 1.5, 5)));
    s.red = ease(t, 1.2, 4.6);
    s.awake = t > 5.2 ? 0 : 1;
    s.sun.glow = 1 + 0.5 * s.red;
    s.bloom = 1 - 0.55 * ease(t, 6.2, 2.6);
    const gone = 1 - ease(t, 4.6, 2.6);
    s.cloud[0] = gone; s.cloud[1] = gone;
    s.drift = 16 + t * 2.2;
    for (let i = 0; i < 3; i += 1) s.bird[i] = t < 2.2 + i * 0.4 ? -1 : Math.max(0, 1 - (t - 2.2 - i * 0.4) / 3.4);
    s.home = true;
    const g = s.girl, b = s.boy;
    // He waves, and goes home over the hill with his ball.
    if (t < 2.2) stands(b, SPOT.friend, 0.55);
    else walks(b, SPOT.friend, SPOT.far, t, 2.2, 3.3, 0.55, -0.9);
    b.seen = 1 - ease(t, 5.2, 0.4);
    holds(b, 0);
    waves(b, 1, during(t, 0.5, 2.1), t);
    [s.ball.x, s.ball.y, s.ball.z] = held(b, 0);
    s.ball.seen = b.seen;
    // She waves to him, walks to her door, and waves the sun goodbye.
    if (t < 2.7) stands(g, SPOT.play, -0.55);
    else walks(g, SPOT.play, SPOT.night, t, 2.7, 3.2, -0.55, -0.2);
    waves(g, -1, during(t, 0.7, 2.4) + during(t, 6.3, 8.6), t);
    g.head[0] = -0.45 * ease(t, 6.0, 0.5);
  },

  /** Night: the sky is dark and deep blue, and the window lights up. */
  night(s, t) {
    looks(s, 'dusk', 'night', ease(t, 0, 1.7));
    s.lamp = ease(t, 2.4, 0.5);
    s.flies = ease(t, 3.4, 1.8);
    s.doze = ease(t, 0.8, 1.2);
    s.bird.fill(0);
    s.bloom = 0.45;
    const g = s.girl;
    stands(g, SPOT.night, -0.2);
    // She looks up at the dark sky, this way and that.
    const up = during(t, 0.6, 6.9, 0.6);
    g.head[0] = lerp(-0.45, 0.55 * Math.sin((t - 0.6) * 1.15), up);
    g.head[1] = -0.3 * up;
  },

  /** The moon: it comes up where the sun did, close and big, and shines. */
  moon(s, t) {
    const shine = ease(t, 2.7, 1.3);
    looks(s, 'night', 'moonlit', shine);
    s.lamp = 1; s.flies = 1; s.doze = 1; s.bloom = 0.45;
    s.bird.fill(0);
    const up = ease(t, 0.2, 1.9), close = ease(t, 1.5, 1.4);
    put(s.moon, between(arc(lerp(-0.07, 0.26, up)), HERO, close), lerp(MOON, 236, close));
    s.moon.glow = 1 + 0.7 * shine + 0.14 * Math.sin(t * 2.2) * shine;
    const g = s.girl;
    stands(g, SPOT.night, -0.2);
    // She points up at it.
    const points = during(t, 2.3, 6.6, 0.5);
    g.armL[1] = lerp(g.armL[1], 2.12, points);
    g.armL[0] = -0.3 * points;
    g.head[0] = -0.62 * points;
    g.head[1] = -0.3 * points;
  },

  /** The stars: they come out one by one and twinkle, and one falls. */
  stars(s, t) {
    nightly(s);
    const back = ease(t, 0, 1.3);
    put(s.moon, between(HERO, arc(RESTS), back), lerp(236, MOON, back));
    s.moon.glow = 1.7 - 0.5 * back;
    starsOut(s, t - 0.8);
    s.fall = (t - 5.3) / 1.2;
    const g = s.girl;
    stands(g, SPOT.night, -0.2);
    const up = during(t, 0.4, 7.2, 0.5);
    g.head[1] = -0.32 * up;
    g.head[0] = -0.45 * Math.sin((t - 0.4) * 0.9) * up;
    // She claps as they come, and points at the one that falls.
    const claps = during(t, 2.6, 4.8, 0.35);
    for (const arm of [g.armL, g.armR]) {
      arm[0] = lerp(arm[0], -1.25, claps);
      arm[1] = lerp(arm[1], -0.1 - 0.32 * Math.abs(Math.sin(t * 8.5)), claps);
    }
    const points = during(t, 5.3, 7.1, 0.35);
    g.armL[1] = lerp(g.armL[1], 2.2, points);
    g.armL[0] = lerp(g.armL[0], -0.3, points);
  },

  /** We sleep: she goes in, the house comes close and its front goes down; she is in bed, and the lamp goes out. */
  sleep(s, t) {
    nightly(s);
    // The moon goes up over the roof, to watch.
    put(s.moon, between(arc(RESTS), WATCH, ease(t, 0.9, 1.3)), MOON);
    s.moon.glow = 1.2;
    starsOut(s, 99);
    s.door = during(t, 0, 1.15, 0.25);
    const g = s.girl;
    if (t < 0.55) walks(g, SPOT.night, SPOT.step, t, 0.05, 0.5, -0.2, 0);
    else if (t < 1.0) walks(g, SPOT.step, SPOT.inside, t, 0.55, 0.45);
    else g.seen = 0;
    s.asleep = t > 0.95;
    s.near = ease(t, 0.95, 1.3);
    s.open = ease(t, 1.5, 1.0);
    s.zzz = ease(t, 2.9, 0.6);
    s.room = 1 - ease(t, 4.7, 1.5);
    s.lamp = s.room;
    s.flies = 1 - 0.6 * s.near;
  },

  /** Morning again: the moon goes down, the sky warms, the sun comes up, the cock crows, and she comes out and waves. */
  again(s, t) {
    const grey = ease(t, 1.3, 1.7), dawn = ease(t, 3.0, 1.6), gold = ease(t, 4.6, 2.8);
    if (gold > 0) looks(s, 'dawn', 'morning', gold);
    else if (dawn > 0) looks(s, 'predawn', 'dawn', dawn);
    else looks(s, 'moonlit', 'predawn', grey);
    s.room = 0;
    s.open = 1 - ease(t, 0.1, 0.9);
    s.near = 1 - ease(t, 0.5, 1.3);
    s.asleep = t < 1.0;
    put(s.moon, between(WATCH, arc(lerp(RESTS, 1.08, ease(t, 0.2, 3.0))), ease(t, 0.1, 1.0)), MOON);
    COMES.forEach((which, n) => { s.star[which] = 1 - ease(t, 0.5 + n * 0.12, 0.4); });
    put(s.sun, arc(lerp(-0.07, 0.2, ease(t, 3.2, 3.3))), SUN);
    s.awake = t > 6.3 ? 1 : 0;
    s.flies = 0.4 * (1 - ease(t, 1.2, 1.5));
    s.doze = 1 - ease(t, 3.6, 1.0);
    s.calls = 5.4;
    s.crow = during(t, 5.3, 8.3, 0.3);
    for (let i = 0; i < 3; i += 1) s.bird[i] = t < 5.9 + i * 0.3 ? 0 : (t - 5.9 - i * 0.3) / 3.0;
    s.bloom = 0.45 + 0.55 * ease(t, 6.4, 1.8);
    s.bloomAt = t - 6.4;
    s.door = ease(t, 6.2, 0.4) - ease(t, 8.6, 0.6);
    const g = s.girl;
    if (t < 6.5) g.seen = 0;
    else if (t < 7.2) walks(g, SPOT.inside, SPOT.step, t, 6.5, 0.7);
    else walks(g, SPOT.step, SPOT.wake, t, 7.2, 1.0, 0, 0);
    const glad = during(t, 8.4, 10.6, 0.35);
    cheers(g, glad, t);
    g.hop = 0.1 * Math.abs(Math.sin((t - 8.6) * Math.PI / 0.48)) * during(t, 8.6, 10.4, 0.2);
  },
};

/* ------------------------------------------------------------ component -- */

AFRAME.registerComponent('dinraat', {
  schema: {
    /** Where the child's eyes are, in the hill's own metres. */
    eye: { type: 'vec3', default: { x: 0, y: 1.25, z: 3.3 } },
    /** How far off the sky is. */
    radius: { type: 'number', default: 40 },
    /** The lesson object whose `sound` is the cock's crow. */
    voice: { type: 'string', default: '' },
  },

  init() {
    this.root = new THREE.Group();
    this.heaven = new THREE.Group();
    this.root.add(this.heaven);
    this.eye = new THREE.Vector3(this.data.eye.x, this.data.eye.y, this.data.eye.z);
    this.gaze = new THREE.Vector3();

    // The sky. Nothing is under the hill: the page is all there is.
    this.sky = skyMesh(this.data.radius);
    this.heaven.add(this.sky);

    // The sun: its glow, its rays, and its two faces.
    const light = glowPaint();
    this.lightPaint = light;
    const sun = new THREE.Group();
    const sunGlow = card(3.4, 3.4, light, { color: '#fff2b8', opacity: 0.8 });
    sunGlow.position.z = -0.03;
    const rays = card(512 / 264, 512 / 264, raysPaint());
    rays.position.z = -0.015;
    const asleep = card(1, 1, sunPaint(false)), awake = card(1, 1, sunPaint(true));
    sunGlow.renderOrder = -6; rays.renderOrder = -4; asleep.renderOrder = -3; awake.renderOrder = -3;
    sun.add(sunGlow, rays, asleep, awake);
    this.sun = { group: sun, glow: sunGlow, rays, asleep, awake };
    const beams = card(1, 1, beamsPaint(), { opacity: 0 });
    beams.geometry.translate(0, -0.5, 0);
    beams.renderOrder = -5;
    this.beams = beams;

    // The moon, and its glow.
    const moon = new THREE.Group();
    const moonGlow = card(3.0, 3.0, light, { color: '#cfe0ff', opacity: 0.5 });
    moonGlow.position.set(-0.08, 0, -0.03);
    const crescent = card(1, 1, moonPaint());
    moonGlow.renderOrder = -6; crescent.renderOrder = -3;
    moon.add(moonGlow, crescent);
    this.moon = { group: moon, glow: moonGlow };

    // The stars, each with a little light round it; and the one that falls.
    const point = starShape();
    this.starPaint = new THREE.MeshBasicMaterial({ color: '#fff1a0', toneMapped: false, fog: false });
    this.stars = STARS.map(([x, y, r]) => {
      const group = new THREE.Group();
      const halo = card(4.2, 4.2, light, { color: '#fff3b0', opacity: 0.4, blending: THREE.AdditiveBlending });
      halo.position.z = -0.02;
      halo.renderOrder = -8;
      const star = new THREE.Mesh(point, this.starPaint);
      star.userData.castShadow = false;
      group.add(halo, star);
      group.position.copy(this.place(x, y, FAR.star));
      group.userData.size = r;
      this.heaven.add(group);
      return group;
    });
    const falling = new THREE.Group();
    const tail = card(1.5, 0.16, tailPaint());
    tail.position.x = -0.78;
    const head = new THREE.Mesh(point, this.starPaint);
    head.scale.setScalar(0.16);
    head.userData.castShadow = false;
    falling.add(tail, head);
    this.falling = falling;

    // Two clouds.
    this.cloudPaint = unlit();
    this.clouds = [[196, 236, 1.0], [1186, 158, 0.82]].map(([x, y, size]) => {
      const cloud = glowing(cloudParts(), this.cloudPaint);
      cloud.userData.home = [x, y];
      cloud.userData.size = size;
      this.heaven.add(cloud);
      return cloud;
    });
    this.heaven.add(sun, beams, moon, falling);

    // The hill, and what grows on it.
    this.root.add(hillGroup());
    const stems = [];
    this.flowers = FLOWERS.map(([x, z, color]) => {
      const y = hillY(x, z);
      stems.push(rod([x, y - 0.02, z], [x, y + 0.15, z], 0.009, LEAF, 5), ball(1, x + 0.03, y + 0.06, z, LEAF, { sx: 0.04, sy: 0.012, sz: 0.02, rz: 0.5 }, [1, 1], 8, 6));
      const head = flowerHead(color);
      head.position.set(x, y + 0.16, z + 0.005);
      this.root.add(head);
      return head;
    });
    this.root.add(made(stems, { casts: false }));
    const tree = treeGroup();
    tree.position.set(TREE.x, hillY(TREE.x, TREE.z), TREE.z);
    this.root.add(tree);

    // The cock on his post.
    const high = hillY(POST.x, POST.z);
    this.root.add(made([
      { ...drum(0.05, 0.065, POST.high + 0.2, POST.x, high + POST.high / 2 - 0.1, POST.z, WOOD, {}, 10), shade: [0.85, 1.05] },
      drum(0.085, 0.085, 0.035, POST.x, high + POST.high + 0.012, POST.z, WOOD_DARK, {}, 12),
    ]));
    this.cock = makeCock();
    this.cock.root.position.set(POST.x, high + POST.high + 0.03, POST.z);
    this.cock.root.scale.setScalar(1.2);
    this.root.add(this.cock.root);

    // Three birds.
    this.birds = [0, 1, 2].map(() => {
      const bird = makeBird();
      bird.root.scale.setScalar(1.35);
      this.root.add(bird.root);
      return bird;
    });
    this.perches = PERCH.map(([x, y, z]) => new THREE.Vector3(TREE.x + x, hillY(TREE.x, TREE.z) + y, TREE.z + z));
    this.away = [0, 1, 2].map((i) => this.place(1345 + i * 22, 120 + i * 46, FAR.bird));
    this.bend = [0, 1, 2].map((i) => this.place(1150 + i * 14, 236 + i * 24, FAR.bird - 0.4));

    // Her house.
    this.roomPaint = unlit();
    this.house = houseGroup(this.roomPaint);
    this.house.shine.material.map = light;
    this.zPaint = zPaint();
    this.house.zs.forEach((z) => { z.material.map = this.zPaint; });
    this.root.add(this.house.group);

    // The two children and their ball.
    this.girl = makeKid(GIRL);
    this.boy = makeKid(BOY);
    this.ball = made([
      ball(0.11, 0, 0, 0, '#ef4b4b', {}, [0.86, 1.06], 18, 12),
      ball(1, 0, 0, 0, '#ffd23f', { sx: 0.113, sy: 0.03, sz: 0.113 }, [0.95, 1.05], 18, 6),
      ball(1, 0, 0, 0, '#ffffff', { sx: 0.03, sy: 0.113, sz: 0.113 }, [0.95, 1.05], 6, 12),
    ]);
    this.root.add(this.girl.root, this.boy.root, this.ball);

    // Fireflies over the grass at night.
    this.flyPaint = new THREE.MeshBasicMaterial({ color: '#fff6a0', toneMapped: false, fog: false });
    this.flies = [[-2.1, 0.5, 0.95], [-0.95, 0.42, 1.2], [0.25, 0.62, 1.12], [-1.55, 0.86, 0.3], [2.3, 0.5, 0.75], [1.72, 0.36, 1.12], [-2.75, 0.74, 0.3]].map(([x, up, z]) => {
      const group = new THREE.Group();
      const halo = card(0.3, 0.3, light, { color: '#ffe95a', opacity: 0.7, blending: THREE.AdditiveBlending });
      const fly = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), this.flyPaint);
      fly.userData.castShadow = false;
      group.add(halo, fly);
      group.userData.home = [x, hillY(x, z) + up, z];
      this.root.add(group);
      return group;
    });

    this.el.setObject3D('life', this.root);
  },

  /** A place of the picture (dots across, dots down), this many metres from the child's eyes, in the hill's own metres. */
  place(x, y, far, into = new THREE.Vector3()) {
    const { cx, cy, f } = VIEW;
    return into.set(this.eye.x + ((x - cx) * far) / f, this.eye.y - ((y - cy) * far) / f, this.eye.z - far);
  },

  tick() {
    const count = STEPS.length;
    const step = Math.min(count, Math.max(1, stepNumber())), t = stepSeconds(), now = lessonSeconds();
    const s = fresh(moment);
    TURNS[STEPS[step - 1]](s, t);

    // "Eyes on me" blacks the sky out: this sky and all that is in it go with it.
    this.heaven.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    paintSky(this.sky, s.a, s.b, s.split);
    this.shine(s);
    this.heavens(s, t, now);
    this.world(s, t, now);
    this.poseKid(this.girl, s.girl, now, 0);
    this.poseKid(this.boy, s.boy, now, 1.7);
    this.ball.visible = s.ball.seen > 0.01;
    this.ball.position.set(s.ball.x, s.ball.y, s.ball.z);
    this.ball.scale.setScalar(Math.max(0.02, s.ball.seen));
    this.ball.rotation.set(0.3, 0, (s.ball.spin ?? 0));
    this.call(step, t, s.calls);
  },

  /**
   * Turn a flat thing of the sky to be seen. Square to the child's eyes it is
   * round in a headset, but leans in the teacher's flat picture when it is off
   * to one side; square to the picture it is the other way about. So half way.
   */
  face(thing, eye) {
    thing.lookAt(eye);
    thing.quaternion.slerp(SQUARE, 0.5);
  },

  /** The land's own light, as the time of day has it. What it was is kept, to be put back. */
  shine(s) {
    const sunEl = document.querySelector('#sun'), fillEl = document.querySelector('#sun-sky');
    const sun = sunEl?.getObject3D('light'), fill = fillEl?.getObject3D('light');
    const scene = this.el.sceneEl.object3D;
    if (!sun) return;
    this.was ??= {
      place: sunEl.object3D.position.clone(), power: sun.intensity, key: sun.color.clone(),
      soft: fill?.intensity ?? 0, fill: fill?.color.clone(), floor: fill?.groundColor?.clone(), air: scene.environmentIntensity ?? 1,
    };
    const { light } = s, here = this.el.object3D.position;
    sunEl.object3D.position.set(here.x + light.from[0], here.y + light.from[1], here.z + light.from[2]);
    sun.color.copy(light.key);
    sun.intensity = light.power + 0.25 * s.beams;
    if (fill) {
      fill.intensity = light.soft;
      fill.color.copy(light.fill);
      fill.groundColor?.copy(light.floor);
    }
    scene.environmentIntensity = light.air;
    this.set = sun.intensity;
  },

  /** The sun, the moon, the stars and the clouds. */
  heavens(s, t, now) {
    const { sun, moon } = this;
    const eye = this.el.object3D.localToWorld(this.gaze.copy(this.eye));

    sun.group.visible = s.sun.size > 0.5;
    if (sun.group.visible) {
      this.place(s.sun.x, s.sun.y, FAR.sun, sun.group.position);
      sun.group.scale.setScalar((s.sun.size * FAR.sun) / VIEW.f);
      this.face(sun.group, eye);
      sun.rays.rotation.z = now * 0.22;
      sun.awake.visible = s.awake > 0.5;
      sun.asleep.visible = !sun.awake.visible;
      // Going down it is red; its rays draw in a little.
      const face = sun.awake.visible ? sun.awake : sun.asleep;
      face.material.color.setRGB(1, 1 - 0.4 * s.red, 1 - 0.62 * s.red);
      sun.rays.material.color.setRGB(1, 1 - 0.46 * s.red, 1 - 0.62 * s.red);
      sun.rays.scale.setScalar((1 - 0.1 * s.red) * (1 + 0.025 * Math.sin(now * 2.6)));
      sun.glow.scale.setScalar(s.sun.glow);
      sun.glow.material.color.setRGB(1, 0.95 - 0.25 * s.red, 0.72 - 0.4 * s.red);
    }
    const beams = this.beams;
    beams.visible = s.beams > 0.01 && sun.group.visible;
    if (beams.visible) {
      this.place(s.sun.x, s.sun.y, FAR.sun + 0.02, beams.position);
      this.face(beams, eye);
      beams.rotateZ(0.7 + 0.03 * Math.sin(now * 0.9));
      beams.scale.set(6.4, 6.6 * (0.55 + 0.45 * s.beams), 1);
      beams.material.opacity = s.beams * (0.8 + 0.12 * Math.sin(now * 2.1));
    }

    moon.group.visible = s.moon.size > 0.5;
    if (moon.group.visible) {
      this.place(s.moon.x, s.moon.y, FAR.moon, moon.group.position);
      moon.group.scale.setScalar((s.moon.size * FAR.moon) / VIEW.f);
      this.face(moon.group, eye);
      moon.group.rotateZ(0.06 * Math.sin(now * 0.8));
      moon.glow.scale.setScalar(s.moon.glow);
      moon.glow.material.opacity = 0.34 + 0.2 * clamp01(s.moon.glow - 1);
    }

    this.stars.forEach((star, i) => {
      const k = s.star[i];
      star.visible = k > 0.01;
      if (!star.visible) return;
      const wink = 0.5 + 0.5 * Math.sin(now * (2.6 + (i % 5) * 0.5) + i * 1.9);
      star.scale.setScalar(star.userData.size * k * (0.86 + 0.22 * wink));
      this.face(star, eye);
      star.rotateZ(0.2 * Math.sin(now * 1.3 + i));
      star.children[0].material.opacity = 0.22 + 0.34 * wink;
    });

    const falling = this.falling;
    falling.visible = s.fall > 0 && s.fall < 1;
    if (falling.visible) {
      const [x, y] = between([705, 36], [474, 296], s.fall);
      this.place(x, y, FAR.star - 0.1, falling.position);
      this.face(falling, eye);
      // Its tail lies back along the way it came.
      falling.rotateZ(Math.atan2(-(296 - 36), 474 - 705));
      falling.scale.setScalar(Math.sin(s.fall * Math.PI) ** 0.5);
    }

    this.cloudPaint.color.copy(s.light.cloud);
    this.clouds.forEach((cloud, i) => {
      const k = s.cloud[i];
      cloud.visible = k > 0.01;
      if (!cloud.visible) return;
      const [x, y] = cloud.userData.home;
      this.place(x + (i ? -1 : 1) * s.drift * 1.6 + 6 * Math.sin(now * 0.4 + i), y + 4 * Math.sin(now * 0.5 + i * 2), FAR.cloud, cloud.position);
      cloud.scale.setScalar(cloud.userData.size * k);
    });
  },

  /** The house, the flowers, the cock, the birds and the fireflies. */
  world(s, t, now) {
    const { house } = this;
    const k = s.near;
    const x = lerp(HOME.x, SHOWN.x, k), z = lerp(HOME.z, SHOWN.z, k);
    house.group.position.set(x, hillY(x, z) + 0.01, z);
    house.group.rotation.y = lerp(HOME.yaw, SHOWN.yaw, k);
    house.group.scale.setScalar(lerp(HOME.size, SHOWN.size, k));
    house.front.scale.y = Math.max(0.001, 1 - s.open);
    house.front.visible = s.open < 0.995;
    house.hinge.rotation.y = -1.85 * clamp01(s.door);
    // The window: the sky in its glass by day, her lamp at night.
    house.pane.material.color.copy(s.a.top).lerp(WINDOW_DAY, 0.45).lerp(WINDOW_LIT, s.lamp);
    house.shine.material.opacity = 0.5 * s.lamp * (1 - s.open);
    house.shine.visible = house.shine.material.opacity > 0.01;
    // The room: warm while the lamp is lit, blue in the moonlight when it is out. By day it is in shade.
    if (s.open > 0.01) this.roomPaint.color.copy(ROOM_DARK).lerp(ROOM_LIT, s.room);
    else this.roomPaint.color.copy(ROOM_SHADE).lerp(ROOM_LIT, s.lamp);
    house.lamp.material.color.copy(LAMP_OUT).lerp(LAMP_LIT, s.open > 0.01 ? s.room : s.lamp);
    house.sleeper.visible = s.asleep;
    house.sleeper.scale.y = 1 + 0.012 * Math.sin(now * 1.7);
    house.zs.forEach((z1, i) => {
      // Each "z" goes up and to the right from her pillow, growing, and fades; then the next.
      const p = ((now * 0.42 + i / 3) % 1 + 1) % 1;
      z1.visible = s.zzz > 0.01;
      z1.position.set(-0.36 + 0.5 * p, 0.74 + 0.42 * p, 0.02 + 0.1 * p);
      z1.scale.setScalar(0.55 + 0.75 * p);
      z1.material.opacity = s.zzz * Math.sin(p * Math.PI) ** 0.6;
    });

    this.flowers.forEach((head, i) => {
      // They open one after the other when the sun's light reaches them.
      head.scale.setScalar(s.bloomAt === null ? s.bloom : Math.max(0.45, 0.45 + 0.55 * popUp(s.bloomAt - i * 0.22)));
      head.rotation.z = 0.12 * Math.sin(now * 1.1 + i * 1.7);
    });

    // The cock: he crows with his head thrown up, three times; at night his head is tucked down.
    const { cock } = this;
    const crows = s.crow * (0.72 + 0.28 * Math.abs(Math.sin(t * 3.4)));
    cock.head.rotation.z = 0.42 * crows - 0.95 * s.doze + 0.05 * Math.sin(now * 2.3) * (1 - s.doze);
    cock.body.rotation.z = 0.3 * crows;
    cock.root.scale.setScalar(1.2 * (1 + 0.06 * crows));

    this.birds.forEach((bird, i) => {
      const p = s.bird[i];
      bird.root.visible = p >= 0 && p < 1;
      if (!bird.root.visible) return;
      const A = this.perches[i], B = this.bend[i], C = this.away[i];
      const e = smooth(p), q = 1 - e;
      bird.root.position.set(q * q * A.x + 2 * q * e * B.x + e * e * C.x, q * q * A.y + 2 * q * e * B.y + e * e * C.y, q * q * A.z + 2 * q * e * B.z + e * e * C.z);
      const flying = smooth(p / 0.08);
      // On the tree it faces the child, its wings shut; in the air it is seen from a little above, its wings beating.
      const going = s.home ? Math.PI : 0;
      bird.root.rotation.y = lerp(-Math.PI / 2, going, flying);
      bird.tilt.rotation.x = (s.home ? -1 : 1) * 0.95 * flying;
      const beat = Math.sin(now * 15 + i * 2) * 0.85 * flying;
      bird.wings[0].rotation.x = beat - 0.05;
      bird.wings[1].rotation.x = -beat + 0.05;
      bird.wings.forEach((wing) => { wing.scale.setScalar(lerp(0.5, 1, flying)); });
    });

    this.flies.forEach((fly, i) => {
      fly.visible = s.flies > 0.01;
      if (!fly.visible) return;
      const [hx, hy, hz] = fly.userData.home;
      fly.position.set(hx + 0.22 * Math.sin(now * 0.5 + i * 2.1), hy + 0.12 * Math.sin(now * 0.8 + i * 1.3), hz + 0.1 * Math.cos(now * 0.6 + i));
      const glow = 0.5 + 0.5 * Math.sin(now * 2.2 + i * 1.7);
      fly.scale.setScalar(s.flies * (0.55 + 0.6 * glow));
    });
  },

  /** Stand a child as the moment has it. */
  poseKid(kid, k, now, seed) {
    kid.root.visible = k.seen > 0.01;
    if (!kid.root.visible) return;
    const swing = Math.sin(k.stride) * k.going;
    kid.root.position.set(k.x, hillY(k.x, k.z) - 0.012 + k.hop + 0.02 * Math.abs(swing), k.z);
    kid.root.rotation.set(0, k.yaw, 0);
    kid.root.scale.setScalar(Math.max(0.02, k.seen));
    kid.body.rotation.set(k.lean, 0, 0.02 * Math.sin(now * 1.3 + seed));
    kid.legL.rotation.x = 0.62 * swing;
    kid.legR.rotation.x = -0.62 * swing;
    kid.armL.rotation.set(k.armL[0] - 0.5 * swing * clamp01(1 - k.armL[1]), 0, -k.armL[1]);
    kid.armR.rotation.set(k.armR[0] + 0.5 * swing * clamp01(1 - k.armR[1]), 0, k.armR[1]);
    kid.head.rotation.set(k.head[1], k.head[0], 0.05 * Math.sin(now * 0.9 + seed));
  },

  /** The cock's crow, once, at its moment. */
  call(step, t, when) {
    if (step !== this.calledOn) { this.calledOn = step; this.called = false; }
    if (when < 0 || !this.data.voice) return;
    const late = t - when;
    if (late < 0) { this.called = false; return; }
    if (this.called) return;
    this.called = true;
    if (late < 0.4) this.el.emit('performer-calls', { id: this.data.voice });
  },

  remove() {
    // Put the land's light back, if it is still as this left it.
    const sunEl = document.querySelector('#sun'), fillEl = document.querySelector('#sun-sky');
    const sun = sunEl?.getObject3D('light'), fill = fillEl?.getObject3D('light');
    if (this.was && sun && sun.intensity === this.set) {
      sunEl.object3D.position.copy(this.was.place);
      sun.intensity = this.was.power;
      sun.color.copy(this.was.key);
      if (fill) {
        fill.intensity = this.was.soft;
        if (this.was.fill) fill.color.copy(this.was.fill);
        if (this.was.floor) fill.groundColor?.copy(this.was.floor);
      }
      this.el.sceneEl.object3D.environmentIntensity = this.was.air;
    }
    const shared = flatMaterial();
    const maps = new Set();
    this.root.traverse((object) => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      for (const material of [].concat(object.material)) {
        if (material === shared) continue;
        if (material.map) maps.add(material.map);
        material.dispose();
      }
    });
    maps.forEach((map) => map.dispose());
    this.el.removeObject3D('life');
  },
});

const SQUARE = new THREE.Quaternion();
const WINDOW_DAY = new THREE.Color('#dff3ff'), WINDOW_LIT = new THREE.Color('#ffd768');
const ROOM_LIT = new THREE.Color('#ffffff'), ROOM_DARK = new THREE.Color('#97a4ec'), ROOM_SHADE = new THREE.Color('#b88f70');
const LAMP_LIT = new THREE.Color('#fff2a0'), LAMP_OUT = new THREE.Color('#8f96c8');
