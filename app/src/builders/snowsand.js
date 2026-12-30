/**
 * The two lands of "Animals of the desert and the snow", and the nine animals
 * that live in them.
 *
 *   snowsand   a plain page, one ribbon of ground along the bottom of it, a
 *              kind sun, and nine toy animals that each do what is said of them
 *
 * Made for app/stages/desertsnow.json (tools/build/desertsnow.js). There is
 * nothing in the world but this: a page of one colour all round, and in front
 * of the child a ribbon of ground with the animal of the moment standing on
 * it, about as tall as the child.
 *
 * ## Two lands, and nothing of one in the other
 *
 * The DESERT is a warm sand-yellow page, a big hot sun, a smooth golden dune
 * with one cactus and one flat rock. The SNOW is a cold pale-blue page, a
 * small pale sun in a woolly cap, falling snow, a white snow bank with one
 * block of ice, a strip of blue water and one grey crag. Each animal is made
 * for one land and is only ever put in that one:
 *
 *   desert   camel, desert fox, lizard, snake
 *   snow     polar bear, penguin, yak, snow leopard, mountain goat
 *
 * The change from one land to the other is seen: the sand slides away to the
 * left and the snow slides in behind it, like one long belt, and the page
 * cools as it goes.
 *
 * ## One step, one thing seen
 *
 *    1  the sun comes up hot over the dune; four faces look over it
 *    2  the camel walks a long slow way across, past a dry bowl, and does not stop
 *    3  the fox sleeps in the shade of the rock; night comes; it wakes and trots out
 *    4  the lizard dashes over the hot sand in quick bursts, lifting its feet
 *    5  the snake curls up in the cool shade in front of the rock, and smiles
 *    6  the sand slides out, the snow slides in, the sun shivers; five faces look out
 *    7  the polar bear's thick fur fluffs up; snow lands on it; it is warm
 *    8  the penguin flaps and cannot fly; it dives in and swims fast
 *    9  the yak stands on the slope in the falling snow, its long hair swaying
 *   10  the snow leopard leaps up the crag and sits high on top
 *   11  the mountain goat climbs the crag in three sure hops
 *   12  the page is cut in two: the desert and its four, the snow and its five
 *
 * Everything is a sum of the lesson's clock (lesson-seconds.js): the same on
 * every headset, still while the teacher has the lesson paused, and the same
 * each time a step is come back to.
 *
 * The animals are built here from balls, tubes and cones, all in one manner:
 * round, matte, big-eyed and smiling. None is a model from the library; a
 * photograph-like camel beside a toy fox would be two kinds of picture.
 */

import { painted } from './habithome.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 between `from` and `to`, eased in and out over `soft` seconds. */
const during = (t, from, to, soft = 0.35) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Grows from nothing to 1 with a little spring: something arriving. */
const pop = (t) => (t <= 0 ? 0 : smooth(t / 0.45) * (1 + 0.12 * Math.sin(clamp01(t / 0.8) * Math.PI)));
/** One hop: 0 on the ground at both ends, 1 at the top. */
const arcOf = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI));
/** The same number from 0 to 1 for the same whole number, every time. */
const chance = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* ------------------------------------------------------------- measures -- */

/** The top of the ribbon where the animals walk, its front edge, its back edge, and how far it runs to each side. */
const TOP = 0.3, FRONT = -1.95, BACK = -5.3, HALF = 8;
/** The child's eyes. */
const EYE = [0, 1.25, 0];
/** How far a land slides to be gone. */
const AWAY = 2 * HALF;

const bell = (u) => Math.exp(-u * u);
/** The drift of snow that rises to the crag: the yak's slope. */
const drift = (x, z) => 0.35 * smooth((x + 0.45) / 1.2) * smooth((-2.2 - z) / 0.3) * (1 - smooth((x - 3.2) / 0.7));

/** How high each land stands above TOP at a place, and its colours. */
const LANDS = {
  sand: {
    high: (x, z) => (0.3 + 0.17 * Math.sin(0.8 * x + 0.6) + 0.07 * Math.sin(1.9 * x + 2.0)) * bell((z + 4.0) / 0.3) * (1 - 0.92 * bell((x - 1.7) / 1.25))
      + (0.62 + 0.2 * Math.sin(0.55 * x + 2.4) + 0.08 * Math.sin(1.3 * x)) * bell((z + 4.74) / 0.33),
    lane: '#f1b03c', near: '#e2932a', far: '#eeae48', side: '#cf8824',
  },
  snow: {
    high: (x, z) => (0.28 + 0.14 * Math.sin(0.7 * x + 2.2) + 0.06 * Math.sin(1.6 * x + 0.4)) * bell((z + 4.0) / 0.32)
      + (0.6 + 0.2 * Math.sin(0.5 * x + 0.3) + 0.07 * Math.sin(1.2 * x + 1.0)) * bell((z + 4.74) / 0.35)
      + drift(x, z),
    lane: '#f6faff', near: '#a5c8ea', far: '#c6dcf3', side: '#a9cdec',
  },
};
const groundAt = (land, x, z) => TOP + LANDS[land].high(x, z);

/** The page: warm for the desert, cold for the snow, dark for the desert's night. */
const PAGE = { warm: '#ffe6aa', cold: '#cde6f9', night: '#27306e' };

/** The crag: three steps up, each a flat top to stand on (across, how high above TOP, how wide). */
const CRAG = { z: -3.05, steps: [[1.25, 0.62, 0.4], [1.8, 0.92, 0.42], [2.42, 1.2, 0.6]] };
/** The flat rock of the desert, and the middle of the shade under it. */
const ROCK = { x: 1.7, z: -3.78, top: 1.05, shade: [1.42, -3.69] };
/** Where the snake curls up in its own step, in front of the rock and nearer the middle, and how much bigger it is there. */
const NEST = { x: 0.72, z: -2.9, size: 1.6 };
/** Where the snake lies stretched out in the last picture. */
const WAVY = [-1.05, -3.25];
/** The strip of water in the snow. */
const POOL = { x: -1.7, z: -2.5, rx: 1.0, rz: 0.5 };

/* -------------------------------------------------------------- drawing -- */

const ball = (r, x, y, z, color, turn = {}, shade = [0.84, 1.04], across = 18, down = 12) =>
  ({ geometry: new THREE.SphereGeometry(r, across, down), matrix: place(x, y, z, turn), color, shade });
const tube = (top, foot, h, x, y, z, color, turn = {}, sides = 14, shade = [0.84, 1.03]) =>
  ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides), matrix: place(x, y, z, turn), color, shade });
const cone = (r, h, x, y, z, color, turn = {}, sides = 12, shade = [0.88, 1.04]) =>
  ({ geometry: new THREE.ConeGeometry(r, h, sides), matrix: place(x, y, z, turn), color, shade });
/** A piece of a ring, flat on to +z, opening by `spin`: a smile is `SMILE`. */
const arc = (r, thick, sweep, x, y, z, color, turn = {}) =>
  ({ geometry: new THREE.TorusGeometry(r, thick, 6, 16, sweep), matrix: place(x, y, z, { ...turn, rz: (turn.rz ?? 0) + (Math.PI - sweep) / 2 }), color });
const SMILE = Math.PI;
/** A stone: a ball of flat faces, a little out of true. */
const stone = (r, x, y, z, color, turn = {}, lumpy = 0.16, shade = [0.76, 1.05]) =>
  ({ geometry: new THREE.IcosahedronGeometry(r, 1), matrix: place(x, y, z, turn), color, flat: true, lumpy, shade });
const limb = (from, to, r, color, sides = 10) => ({ ...rod(from, to, r, color, sides), shade: [0.86, 1.03] });

/** Parts as one thing. `from` is the place its own middle is to be: a joint it turns about. */
function made(parts, stuff, { casts = true, takes = false, from = null } = {}) {
  const geometry = mergeParts(parts);
  if (from) geometry.translate(-from[0], -from[1], -from[2]);
  const mesh = new THREE.Mesh(geometry, stuff);
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = takes;
  return mesh;
}

/** A matte stuff that takes the light: one for each land, so a land can be dimmed by itself. */
const matte = () => {
  const stuff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  // Nothing is drawn below the foot of the ribbon (y = 0): an animal that comes up out of the ground, or sits in the
  // water, would show its feet hanging in the air under the front edge.
  stuff.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vStandsAt;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvStandsAt = (modelMatrix * vec4(transformed, 1.0)).y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vStandsAt;')
      .replace('#include <clipping_planes_fragment>', 'if (vStandsAt < -0.001) discard;\n#include <clipping_planes_fragment>');
  };
  stuff.customProgramCacheKey = () => 'snowsand-above-ground';
  return stuff;
};
/** A stuff that is its own colour whatever the light: the sun, the moon. */
const glowing = (color = '#ffffff') => new THREE.MeshBasicMaterial({ vertexColors: true, color, toneMapped: false, fog: false });

/** A flat picture that faces forwards, soft at its edge. */
function sprite(w, h, map, opacity = 1) {
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false, toneMapped: false, fog: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const haloPicture = (inner, mid, outer) => painted(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(0.45, mid); g.addColorStop(1, outer);
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
});

/* --------------------------------------------------------------- ground -- */

/** One half of a land's ribbon, from `x0` to `x1`: a front wall, the flat lane, and two soft ridges behind. */
function ribbon(land, x0, x1, stuff) {
  const { high, lane, near, far, side } = LANDS[land];
  const dx = 0.125, cols = Math.round((x1 - x0) / dx) + 1;
  const rows = [[FRONT, 0, 0], [FRONT, TOP - 0.08, 0], [FRONT - 0.03, TOP - 0.02, 0.5], [FRONT - 0.1, TOP, 1]];
  for (let z = FRONT - 0.2; z > BACK + 0.001; z -= 0.1) rows.push([z, null, 1]);
  rows.push([BACK, 0, 0]);
  const position = [], colour = [], index = [];
  const cLane = new THREE.Color(lane), cNear = new THREE.Color(near), cFar = new THREE.Color(far), cSide = new THREE.Color(side), c = new THREE.Color();
  for (let i = 0; i < cols; i += 1) {
    const x = x0 + i * dx;
    for (const [z, y, top] of rows) {
      position.push(x, y ?? TOP + high(x, z), z);
      c.copy(cLane).lerp(cNear, clamp01(bell((z + 4.0) / 0.42) * 1.1)).lerp(cFar, clamp01(bell((z + 4.74) / 0.42) * 1.15));
      c.lerp(cSide, 1 - top);
      colour.push(c.r, c.g, c.b);
    }
  }
  const n = rows.length;
  for (let i = 0; i < cols - 1; i += 1) for (let j = 0; j < n - 1; j += 1) {
    const a = i * n + j, b = a + n;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, stuff);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = true;
  return mesh;
}

/** The cactus: one tall green column with two arms and a pink flower. */
function cactusParts(x, z) {
  const y = groundAt('sand', x, z) - 0.03, green = '#62b35f', deep = '#4c9a50';
  const parts = [
    tube(0.17, 0.19, 1.15, x, y + 0.575, z, green, {}, 16, [0.78, 1.03]),
    ball(0.17, x, y + 1.15, z, green, {}, [0.95, 1.06], 16, 10),
    limb([x - 0.17, y + 0.5, z], [x - 0.43, y + 0.5, z], 0.095, green, 12), ball(0.097, x - 0.43, y + 0.5, z, green, {}, [0.9, 1.02], 12, 8),
    limb([x - 0.43, y + 0.5, z], [x - 0.43, y + 0.88, z], 0.095, green, 12), ball(0.095, x - 0.43, y + 0.88, z, green, {}, [0.95, 1.06], 12, 8),
    limb([x + 0.17, y + 0.72, z], [x + 0.4, y + 0.72, z], 0.085, green, 12), ball(0.087, x + 0.4, y + 0.72, z, green, {}, [0.9, 1.02], 12, 8),
    limb([x + 0.4, y + 0.72, z], [x + 0.4, y + 1.02, z], 0.085, green, 12), ball(0.085, x + 0.4, y + 1.02, z, green, {}, [0.95, 1.06], 12, 8),
    ball(0.07, x, y + 1.33, z, '#ff7fa3', { sy: 0.7 }, [0.92, 1.05], 12, 8), ball(0.03, x, y + 1.37, z, '#ffd75e', {}, [1, 1], 8, 6),
  ];
  // Soft ribs down the column.
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU + 0.3;
    parts.push(tube(0.022, 0.022, 1.02, x + Math.sin(a) * 0.168, y + 0.6, z + Math.cos(a) * 0.168, deep, {}, 6, [0.9, 1.02]));
  }
  return parts;
}

/** The flat rock: a wide slab on three stones, with a cool hollow of shade under it. */
function rockParts() {
  const { x, z } = ROCK, warm = '#b8835c', deep = '#a06f4c', dusk = '#5f5068';
  return [
    stone(1, x, TOP + 0.9, z, warm, { sx: 1.12, sy: 0.15, sz: 0.6, ry: 0.2 }, 0.12, [0.72, 1.06]),
    stone(0.5, x + 0.8, TOP + 0.3, z + 0.02, deep, { sz: 1.2 }, 0.18),
    stone(0.44, x - 0.62, TOP + 0.3, z - 0.42, deep, {}, 0.18),
    stone(0.5, x + 0.1, TOP + 0.3, z - 0.5, dusk, { sx: 1.5 }, 0.16, [0.7, 0.95]),
    stone(0.27, x - 0.98, TOP + 0.17, z - 0.1, deep, {}, 0.18),
  ];
}

/** The dry bowl: red clay, pale and cracked inside, nothing in it. */
function bowlParts() {
  const clay = '#c9683c', dry = '#f0d2ac', crack = '#a87850';
  const parts = [
    { geometry: new THREE.LatheGeometry([[0.13, 0], [0.2, 0.015], [0.245, 0.04], [0.255, 0.062], [0.238, 0.062], [0.22, 0.04], [0.16, 0.024], [0, 0.02]].map(([r, h]) => new THREE.Vector2(r, h)), 32), matrix: place(0, 0, 0), color: clay, shade: [0.8, 1.05] },
    tube(0.2, 0.2, 0.006, 0, 0.03, 0, dry, {}, 24, [1, 1]),
  ];
  for (const [a, b] of [[[-0.13, -0.05], [0.02, 0.03]], [[0.02, 0.03], [0.14, -0.03]], [[0.02, 0.03], [-0.01, 0.15]], [[-0.06, -0.01], [-0.1, 0.08]]]) parts.push(rod([a[0], 0.036, a[1]], [b[0], 0.036, b[1]], 0.006, crack, 4));
  return parts;
}

/** The block of ice, with snow on top. */
function iceParts(x, z) {
  const y = groundAt('snow', x, z) - 0.02;
  return [
    { geometry: new THREE.BoxGeometry(0.85, 0.75, 0.7), matrix: place(x, y + 0.375, z, { ry: 0.5 }), color: '#6fbdea', shade: [0.8, 1.12] },
    { geometry: new THREE.BoxGeometry(0.5, 0.42, 0.45), matrix: place(x + 0.62, y + 0.21, z + 0.22, { ry: -0.3 }), color: '#8bcbf0', shade: [0.8, 1.12] },
    ball(0.5, x, y + 0.77, z, '#ffffff', { sy: 0.16, sz: 0.85, ry: 0.5 }, [0.93, 1.02], 16, 8),
    ball(0.3, x + 0.62, y + 0.43, z + 0.22, '#ffffff', { sy: 0.16, ry: -0.3 }, [0.93, 1.02], 14, 8),
  ];
}

/** The crag: three grey rocks, each higher than the last, with snow on top of each. */
function cragParts() {
  const tones = ['#7a879c', '#8a96aa', '#6c798f'], deep = '#5e6b81', parts = [];
  CRAG.steps.forEach(([x, top, r], i) => {
    const h = top + 0.4;
    parts.push(stone(1, x, TOP + top - h / 2, CRAG.z, tones[i], { sx: r * 1.12, sy: h / 2, sz: r * 1.2, ry: 0.5 + i * 1.3 }, 0.1, [0.66, 1.06]));
    parts.push(ball(r * 0.86, x, TOP + top - 0.045, CRAG.z, '#ffffff', { sy: 0.13, sz: 1.1 }, [0.94, 1.02], 16, 8));
  });
  parts.push(
    stone(0.6, 3.05, TOP + 0.3, CRAG.z - 0.1, deep, { sy: 1.2 }, 0.18),
    ball(0.36, 3.05, TOP + 0.98, CRAG.z - 0.1, '#ffffff', { sy: 0.16 }, [0.94, 1.02], 12, 8),
  );
  return parts;
}

/** The strip of water: blue, lighter in the middle, an edge of ice round it. */
function poolMesh() {
  const map = painted(512, 128, (c) => {
    c.clearRect(0, 0, 512, 128);
    c.fillStyle = '#eaf6ff'; c.beginPath(); c.ellipse(256, 64, 254, 62, 0, 0, 7); c.fill();
    const g = c.createRadialGradient(256, 64, 10, 256, 64, 250);
    g.addColorStop(0, '#6cc6f2'); g.addColorStop(1, '#2f95d8');
    c.fillStyle = g; c.beginPath(); c.ellipse(256, 64, 240, 51, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 5; c.lineCap = 'round';
    for (const [x, y, w] of [[150, 46, 70], [330, 84, 90], [270, 40, 40]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 7, x + w, y); c.stroke(); }
  });
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(POOL.rx * 2.1, POOL.rz * 2.5), new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false, fog: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(POOL.x, TOP + 0.012, POOL.z);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* ---------------------------------------------------------------- faces -- */

/**
 * Eyes for a head: open (white, a dark middle, a spark), shut and glad (an
 * arc bent up) and asleep (an arc bent down). `eye` is where one is (the
 * other is across from it), how big, and how far round the side it is turned.
 * `bead` is a dark bead with no white, for a white face.
 */
function addEyes(a, stuff, eye, bead = false) {
  const open = [], glad = [], asleep = [], dark = eye.dark ?? '#2a1d1a';
  for (const s of [1, -1]) {
    const nx = s * Math.sin(eye.turn), nz = Math.cos(eye.turn), r = eye.r;
    const ex = s * eye.x, ey = eye.y, ez = eye.z, out = bead ? 0 : 0.3;
    if (!bead) open.push(ball(r, ex, ey, ez, '#ffffff', { ry: s * eye.turn, sz: 0.5 }, [0.96, 1], 16, 12));
    open.push(ball(r * (bead ? 1 : 0.66), ex + nx * r * out, ey - (bead ? 0 : r * 0.04), ez + nz * r * out, dark, { ry: s * eye.turn, sz: 0.55 }, [1, 1], 14, 10));
    open.push(ball(r * 0.25, ex + nx * r * (out + 0.42) + r * 0.2, ey + r * 0.3, ez + nz * r * (out + 0.42), '#ffffff', {}, [1, 1], 8, 6));
    const lid = (spin) => arc(r * 0.62, r * 0.14, 2.3, ex + nx * r * 0.42, ey + (spin ? r * 0.3 : -r * 0.25), ez + nz * r * 0.42, dark, { ry: s * eye.turn, rz: spin });
    glad.push(lid(0)); asleep.push(lid(Math.PI));
  }
  a.eyes = made(open, stuff, { casts: false });
  a.glad = made(glad, stuff, { casts: false });
  a.asleep = made(asleep, stuff, { casts: false });
  a.head.add(a.eyes, a.glad, a.asleep);
}
/** Open, glad or asleep. */
function eyesOf(a, how) {
  a.eyes.visible = how === 'open'; a.glad.visible = how === 'glad'; a.asleep.visible = how === 'asleep';
}
const blinks = (now, seed) => (now + seed * 1.7) % 3.6 < 0.13;

function addEars(a, stuff, at, parts) {
  a.ears = [1, -1].map((s) => {
    const ear = new THREE.Group();
    ear.position.set(s * at[0], at[1], at[2]);
    ear.add(made(parts(s), stuff, { casts: false }));
    ear.userData.side = s;
    a.head.add(ear);
    return ear;
  });
}

/* ------------------------------------------------------ four-legged rig -- */

/**
 * A four-legged animal: nose to +z, feet on y = 0. `q.hip` is how high its
 * middle is; the torso, neck and tail are given where they are on the
 * standing animal, the leg hanging from its own top, the head about its own
 * middle.
 */
function quad(stuff, q) {
  const a = { kind: 'quad', q };
  a.root = new THREE.Group();
  a.lift = new THREE.Group();
  a.body = new THREE.Group();
  a.body.position.y = q.hip;
  a.root.add(a.lift); a.lift.add(a.body);
  a.torso = made(q.torso, stuff, { from: [0, q.hip, 0] });
  a.body.add(a.torso);
  const leg = mergeParts(q.leg.parts);
  a.legs = q.leg.at.map(([x, z]) => {
    const mesh = new THREE.Mesh(leg, stuff);
    mesh.userData.receiveShadow = false;
    mesh.userData.home = [x, q.leg.top - q.hip, z];
    mesh.position.set(...mesh.userData.home);
    a.body.add(mesh);
    return mesh;
  });
  a.neck = new THREE.Group();
  a.neck.position.set(0, q.neck[0] - q.hip, q.neck[1]);
  if (q.neckParts) a.neck.add(made(q.neckParts, stuff, { from: [0, q.neck[0], q.neck[1]] }));
  a.head = new THREE.Group();
  a.head.rotation.order = 'YXZ';
  a.head.userData.home = [0, q.headAt[0] - q.neck[0], q.headAt[1] - q.neck[1]];
  a.head.position.set(...a.head.userData.home);
  a.head.add(made(q.head, stuff));
  a.neck.add(a.head); a.body.add(a.neck);
  addEyes(a, stuff, q.eye, q.bead);
  if (q.ears) addEars(a, stuff, q.ears.at, q.ears.parts);
  a.tail = new THREE.Group();
  a.tail.position.set(0, q.tail.at[0] - q.hip, q.tail.at[1]);
  a.tail.add(made(q.tail.parts, stuff));
  a.body.add(a.tail);
  return a;
}

/** Stand it as it was made, eyes open (or blinking). */
function rest(a, now, seed) {
  a.root.visible = false;
  a.root.scale.setScalar(a.size ?? 1);
  a.root.rotation.set(0, 0, 0);
  if (a.lift) { a.lift.position.set(0, 0, 0); a.lift.rotation.set(0, 0, 0); a.lift.scale.set(1, 1, 1); }
  if (a.body) { a.body.rotation.set(0, 0, 0); a.body.scale.set(1, 1, 1); }
  if (a.kind === 'quad') {
    a.body.position.y = a.q.hip;
    for (const leg of a.legs) { leg.rotation.set(0, 0, 0); leg.scale.set(1, 1, 1); leg.position.set(...leg.userData.home); }
    a.neck.rotation.set(0, 0, 0);
    a.tail.rotation.set(0, 0, 0);
    a.head.position.set(...a.head.userData.home);
  }
  if (a.head) a.head.rotation.set(0, 0, 0);
  if (a.ears) for (const ear of a.ears) ear.rotation.set(0, 0, 0);
  if (a.tails) for (const joint of a.tails) joint.rotation.set(0, 0, 0);
  if (a.wings) for (const wing of a.wings) wing.rotation.set(0, 0, 0);
  if (a.feet) for (const foot of a.feet) foot.position.z = 0.08;
  if (a.skirts) for (const panel of a.skirts) panel.rotation.set(0, 0, 0);
  if (a.eyes) eyesOf(a, blinks(now, seed) ? 'glad' : 'open');
}

/** Legs stepping: `phase` goes round once a stride. `pace` moves the two legs of a side together, as a camel does. */
function stride(a, phase, reach = 0.45, bob = 0.02, pace = false) {
  const [fl, fr, bl, br] = a.legs, s = Math.sin(phase) * reach;
  fl.rotation.x = s; fr.rotation.x = -s;
  bl.rotation.x = pace ? s : -s; br.rotation.x = pace ? -s : s;
  a.lift.position.y += Math.abs(Math.cos(phase)) * bob;
  a.lift.rotation.z = Math.sin(phase) * (pace ? 0.035 : 0.015);
  a.head.rotation.x += Math.sin(phase * 2) * 0.03;
  a.tail.rotation.y = Math.sin(phase) * 0.25;
}

/** Put it at a place on the ground, facing `heading` (0 is at the child, a quarter turn is to the right). */
function put(a, x, y, z, heading = 0) {
  a.root.visible = true;
  a.root.position.set(x, y, z);
  a.root.rotation.y = heading;
}
/** Which way its head turns to look at the child, when it faces `heading`. */
const childSide = (heading) => -Math.sin(heading);

/* ---------------------------------------------------------------- camel -- */

function makeCamel(stuff) {
  const skin = '#c98a41', deep = '#a96f31', light = '#ebc083', hoof = '#6c4426', dark = '#3a2a22';
  const head = [
    ball(0.15, 0, 0, 0, skin, { sx: 0.92, sy: 0.88, sz: 1.08 }, [0.86, 1.04], 20, 14),
    ball(0.115, 0, -0.055, 0.15, light, { sx: 0.95, sy: 0.78, sz: 1.3 }, [0.88, 1.03], 18, 12),
    ball(0.012, 0.036, -0.02, 0.292, dark, {}, [1, 1], 6, 4), ball(0.012, -0.036, -0.02, 0.292, dark, {}, [1, 1], 6, 4),
    arc(0.07, 0.009, 1.9, 0, -0.058, 0.262, dark, { rz: SMILE, rx: 0.25 }),
    ball(0.065, 0, 0.13, -0.03, deep, { sy: 0.8 }, [0.95, 1.05], 10, 8),
    ball(0.03, 0.125, -0.03, 0.09, '#f2a58c', { sx: 0.35 }, [1, 1], 8, 6), ball(0.03, -0.125, -0.03, 0.09, '#f2a58c', { sx: 0.35 }, [1, 1], 8, 6),
  ];
  // Long lashes over each eye.
  for (const s of [1, -1]) for (const k of [-1, 0, 1]) head.push(rod([s * 0.125, 0.075, 0.075 + k * 0.022], [s * 0.165, 0.1, 0.085 + k * 0.035], 0.006, dark, 4));
  const a = quad(stuff, {
    hip: 1.02,
    torso: [
      ball(1, 0, 1.02, 0, skin, { sx: 0.29, sy: 0.3, sz: 0.56 }, [0.78, 1.04], 24, 16),
      ball(0.3, 0, 1.0, 0.33, skin, {}, [0.8, 1.03]),
      ball(0.28, 0, 1.04, -0.32, skin, {}, [0.8, 1.03]),
      ball(0.27, 0, 1.37, -0.05, skin, { sx: 0.92, sy: 1.08, sz: 1.2 }, [0.9, 1.07], 20, 14),
      ball(0.1, 0, 1.64, -0.05, deep, { sy: 0.55, sz: 1.2 }, [0.95, 1.05], 10, 8),
    ],
    leg: {
      top: 1.0, at: [[0.17, 0.36], [-0.17, 0.36], [0.17, -0.38], [-0.17, -0.38]],
      parts: [
        ball(0.09, 0, 0, 0, skin, {}, [0.9, 1.02], 12, 8),
        tube(0.062, 0.078, 0.5, 0, -0.25, 0, skin, {}, 12),
        ball(0.07, 0, -0.5, 0, deep, {}, [0.92, 1.02], 12, 8),
        tube(0.046, 0.058, 0.44, 0, -0.72, 0, skin, {}, 12),
        ball(0.1, 0, -0.95, 0.025, hoof, { sy: 0.5, sz: 1.15 }, [0.9, 1.05], 12, 8),
      ],
    },
    neck: [1.1, 0.44],
    neckParts: [
      limb([0, 1.08, 0.42], [0, 1.16, 0.72], 0.115, skin, 12), ball(0.112, 0, 1.16, 0.72, skin, {}, [0.88, 1.03], 12, 8),
      limb([0, 1.16, 0.72], [0, 1.4, 0.87], 0.1, skin, 12), ball(0.1, 0, 1.4, 0.87, skin, {}, [0.88, 1.03], 12, 8),
      limb([0, 1.4, 0.87], [0, 1.62, 0.87], 0.092, skin, 12),
    ],
    headAt: [1.66, 0.9],
    head,
    eye: { r: 0.05, x: 0.105, y: 0.035, z: 0.07, turn: 0.95 },
    ears: { at: [0.12, 0.1, -0.07], parts: (s) => [ball(0.05, s * 0.03, 0.03, 0, skin, { sx: 0.7, sy: 1.2, sz: 0.5 }, [0.9, 1.04], 10, 8)] },
    tail: { at: [1.1, -0.55], parts: [rod([0, 0, 0], [0, -0.42, -0.07], 0.02, deep, 6), ball(0.05, 0, -0.46, -0.08, hoof, { sy: 1.5 }, [0.9, 1.05], 8, 6)] },
  });
  a.size = 0.95;
  return a;
}

/* ------------------------------------------------------------------ fox -- */

function makeFox(stuff) {
  const fur = '#eaa24f', white = '#fff4de', pink = '#f29f8d', dark = '#33241f', tip = '#4f342a';
  const a = quad(stuff, {
    hip: 0.4,
    torso: [
      ball(1, 0, 0.4, 0, fur, { sx: 0.17, sy: 0.17, sz: 0.33 }, [0.8, 1.04], 20, 14),
      ball(0.135, 0, 0.36, 0.2, white, { sz: 1.1 }, [0.88, 1.02], 14, 10),
    ],
    leg: {
      top: 0.36, at: [[0.1, 0.2], [-0.1, 0.2], [0.1, -0.22], [-0.1, -0.22]],
      parts: [
        ball(0.06, 0, 0, 0, fur, {}, [0.9, 1.02], 10, 8),
        tube(0.04, 0.046, 0.3, 0, -0.16, 0, fur, {}, 10),
        ball(0.058, 0, -0.325, 0.015, white, { sy: 0.6, sz: 1.2 }, [0.9, 1.03], 10, 8),
      ],
    },
    neck: [0.5, 0.24],
    neckParts: [limb([0, 0.46, 0.24], [0, 0.62, 0.32], 0.1, fur, 12)],
    headAt: [0.66, 0.34],
    head: [
      ball(0.2, 0, 0, 0, fur, { sx: 1.08, sy: 0.92, sz: 0.95 }, [0.86, 1.04], 22, 16),
      ball(0.1, 0.12, -0.075, 0.07, white, { sx: 1.1, sy: 0.8 }, [0.9, 1.02], 12, 8), ball(0.1, -0.12, -0.075, 0.07, white, { sx: 1.1, sy: 0.8 }, [0.9, 1.02], 12, 8),
      ball(0.075, 0, -0.06, 0.2, white, { sx: 0.9, sy: 0.72, sz: 1.5 }, [0.9, 1.02], 14, 10),
      ball(0.032, 0, -0.04, 0.308, dark, { sy: 0.8 }, [1, 1], 10, 8),
      arc(0.028, 0.007, 2.4, 0.028, -0.08, 0.288, dark, { rz: SMILE }), arc(0.028, 0.007, 2.4, -0.028, -0.08, 0.288, dark, { rz: SMILE }),
      ball(0.035, 0.15, -0.04, 0.11, pink, { ry: 0.9, sz: 0.35 }, [1, 1], 8, 6), ball(0.035, -0.15, -0.04, 0.11, pink, { ry: -0.9, sz: 0.35 }, [1, 1], 8, 6),
    ],
    eye: { r: 0.058, x: 0.09, y: 0.03, z: 0.152, turn: 0.42 },
    ears: {
      at: [0.13, 0.11, -0.02],
      parts: (s) => [
        { geometry: new THREE.ConeGeometry(0.15, 0.44, 14), matrix: place(s * 0.07, 0.2, 0, { sz: 0.34, rz: -s * 0.42 }), color: fur, shade: [0.86, 1.04] },
        { geometry: new THREE.ConeGeometry(0.105, 0.33, 12), matrix: place(s * 0.065, 0.175, 0.036, { sz: 0.2, rz: -s * 0.42 }), color: pink, shade: [0.92, 1.03] },
      ],
    },
    tail: { at: [0.42, -0.3], parts: [ball(0.135, 0, 0.04, -0.22, fur, { sx: 0.85, sy: 0.85, sz: 2.0, rx: 0.25 }, [0.84, 1.04], 14, 10), ball(0.095, 0, 0.11, -0.45, tip, { sz: 1.3, rx: 0.25 }, [0.9, 1.05], 10, 8)] },
  });
  a.size = 1.38;
  return a;
}

/* ----------------------------------------------------------- polar bear -- */

function makeBear(stuff) {
  const fur = '#fffaf0', nose = '#2b2526', pink = '#f8b6bf', inner = '#e9d3cc';
  const a = quad(stuff, {
    hip: 0.84,
    torso: [
      ball(1, 0, 0.84, 0, fur, { sx: 0.43, sy: 0.44, sz: 0.66 }, [0.76, 1.02], 26, 18),
      ball(0.42, 0, 0.9, 0.3, fur, {}, [0.8, 1.02], 18, 12),
      ball(0.41, 0, 0.82, -0.32, fur, {}, [0.8, 1.02], 18, 12),
    ],
    leg: {
      top: 0.62, at: [[0.24, 0.36], [-0.24, 0.36], [0.24, -0.38], [-0.24, -0.38]],
      parts: [
        ball(0.19, 0, 0, 0, fur, {}, [0.86, 1.02], 14, 10),
        tube(0.15, 0.165, 0.5, 0, -0.27, 0, fur, {}, 14, [0.8, 1.0]),
        ball(0.185, 0, -0.53, 0.04, fur, { sy: 0.5, sz: 1.15 }, [0.82, 1.0], 14, 10),
      ],
    },
    neck: [1.0, 0.5],
    neckParts: [limb([0, 0.95, 0.46], [0, 1.1, 0.7], 0.27, fur, 14)],
    headAt: [1.12, 0.74],
    head: [
      ball(0.3, 0, 0, 0, fur, { sy: 0.92, sz: 0.95 }, [0.84, 1.03], 24, 18),
      ball(0.15, 0, -0.07, 0.23, fur, { sy: 0.8, sz: 1.1 }, [0.9, 1.04], 16, 12),
      ball(0.055, 0, -0.03, 0.385, nose, { sy: 0.75 }, [0.9, 1.2], 12, 8),
      arc(0.05, 0.009, 2.2, 0.045, -0.115, 0.36, '#5a4a48', { rz: SMILE, ry: 0.3 }), arc(0.05, 0.009, 2.2, -0.045, -0.115, 0.36, '#5a4a48', { rz: SMILE, ry: -0.3 }),
      ball(0.055, 0.2, -0.07, 0.19, pink, { ry: 0.8, sz: 0.3 }, [1, 1], 10, 8), ball(0.055, -0.2, -0.07, 0.19, pink, { ry: -0.8, sz: 0.3 }, [1, 1], 10, 8),
    ],
    eye: { r: 0.042, x: 0.118, y: 0.07, z: 0.262, turn: 0.4 },
    bead: true,
    ears: { at: [0.2, 0.22, -0.02], parts: (s) => [ball(0.095, 0, 0.03, 0, fur, { sz: 0.6 }, [0.86, 1.03], 12, 8), ball(0.06, 0, 0.03, 0.035, inner, { sz: 0.4 }, [0.95, 1.02], 10, 8)] },
    tail: { at: [0.92, -0.64], parts: [ball(0.1, 0, 0, 0, fur, {}, [0.86, 1.02], 10, 8)] },
  });
  // Thick fur: soft round locks all over it, lying inside its coat until it fluffs up, when they stand out all round.
  const tufts = [];
  for (let i = 0; i < 120; i += 1) {
    const up = 1 - (i / 119) * 1.5, round = i * 2.399963;
    const ring = Math.sqrt(Math.max(0, 1 - up * up));
    const nx = Math.cos(round) * ring, ny = up, nz = Math.sin(round) * ring;
    const at = new THREE.Vector3(nx * 0.43, ny * 0.44, nz * 0.66), out = new THREE.Vector3(nx / 0.43, ny / 0.44, nz / 0.66).normalize();
    const r = 0.1 + 0.03 * chance(i + 3);
    const matrix = new THREE.Matrix4().compose(at.multiplyScalar(0.92), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), out), new THREE.Vector3(r, r * 0.62, r));
    tufts.push({ geometry: new THREE.SphereGeometry(1, 10, 7), matrix, color: fur, shade: [0.88, 1.03] });
  }
  a.fluff = made(tufts, stuff, { casts: false });
  a.body.add(a.fluff);
  const ruff = [];
  for (let i = 0; i < 16; i += 1) {
    const round = (i / 16) * TAU, back = i % 2 ? -0.03 : -0.11;
    const out = new THREE.Vector3(Math.cos(round), Math.sin(round), back * 2).normalize();
    const matrix = new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(round) * 0.25, Math.sin(round) * 0.23, back), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), out), new THREE.Vector3(0.085, 0.06, 0.085));
    ruff.push({ geometry: new THREE.SphereGeometry(1, 10, 7), matrix, color: fur, shade: [0.88, 1.03] });
  }
  a.ruff = made(ruff, stuff, { casts: false });
  a.head.add(a.ruff);
  // Snow that has landed on it: put on a flake at a time.
  const flakes = [];
  for (let i = 0; i < 16; i += 1) {
    const z = -0.55 + (i * 0.618 % 1) * 1.1, x = (chance(i + 40) - 0.5) * 0.5;
    const y = 0.44 * Math.sqrt(Math.max(0.05, 1 - (x / 0.43) ** 2 - (z / 0.66) ** 2)) + 0.07;
    flakes.push(ball(0.05 + 0.02 * chance(i + 9), x, y, z, '#d9eefc', { sy: 0.55 }, [0.95, 1.05], 8, 6));
  }
  a.landed = made(flakes, stuff, { casts: false });
  a.landed.userData.each = 240;
  a.body.add(a.landed);
  return a;
}

/* ------------------------------------------------------------------ yak -- */

function makeYak(stuff) {
  const hair = '#4a342a', deep = '#38261f', warm = '#644636', pale = '#f4e8da', horn = '#efe2c4', nose = '#6a4a44', dark = '#231917';
  const head = [
    ball(0.26, 0, 0, 0, hair, { sx: 0.95, sz: 0.9 }, [0.84, 1.05], 22, 16),
    ball(0.165, 0, -0.12, 0.19, pale, { sx: 1.05, sy: 0.8 }, [0.88, 1.03], 16, 12),
    ball(0.022, 0.06, -0.09, 0.34, nose, {}, [1, 1], 8, 6), ball(0.022, -0.06, -0.09, 0.34, nose, {}, [1, 1], 8, 6),
    arc(0.075, 0.01, 2.0, 0, -0.13, 0.338, nose, { rz: SMILE, rx: 0.2 }),
    ball(0.045, 0.2, -0.07, 0.15, '#f2a3a0', { ry: 0.9, sz: 0.3 }, [1, 1], 8, 6), ball(0.045, -0.2, -0.07, 0.15, '#f2a3a0', { ry: -0.9, sz: 0.3 }, [1, 1], 8, 6),
  ];
  // A shaggy fringe over its brow.
  for (let i = -2; i <= 2; i += 1) head.push(ball(0.07, i * 0.075, 0.17 - Math.abs(i) * 0.02, 0.17 - Math.abs(i) * 0.02, i % 2 ? warm : deep, { sy: 1.5, rx: 0.5 }, [0.86, 1.05], 10, 8));
  for (const s of [1, -1]) {
    head.push(limb([s * 0.17, 0.14, -0.02], [s * 0.36, 0.2, -0.02], 0.05, horn, 10), ball(0.05, s * 0.36, 0.2, -0.02, horn, {}, [0.9, 1.03], 10, 8));
    head.push(limb([s * 0.36, 0.2, -0.02], [s * 0.45, 0.37, 0], 0.04, horn, 10), ball(0.04, s * 0.45, 0.37, 0, horn, {}, [0.9, 1.03], 10, 8));
    head.push({ geometry: new THREE.ConeGeometry(0.04, 0.2, 10), matrix: place(s * 0.425, 0.47, 0.01, { rz: s * 0.45 }), color: horn, shade: [0.9, 1.04] });
  }
  const a = quad(stuff, {
    hip: 0.82,
    torso: [
      ball(1, 0, 0.82, 0, hair, { sx: 0.4, sy: 0.4, sz: 0.64 }, [0.8, 1.05], 24, 16),
      ball(0.35, 0, 1.06, 0.26, hair, { sz: 1.15 }, [0.9, 1.07], 18, 12),
      ball(0.36, 0, 0.84, -0.34, hair, {}, [0.82, 1.05], 16, 12),
    ],
    leg: {
      top: 0.5, at: [[0.22, 0.36], [-0.22, 0.36], [0.22, -0.4], [-0.22, -0.4]],
      parts: [
        tube(0.1, 0.1, 0.42, 0, -0.21, 0, hair, {}, 12),
        tube(0.115, 0.12, 0.09, 0, -0.455, 0, dark, {}, 12, [0.9, 1.1]),
      ],
    },
    neck: [0.92, 0.5],
    neckParts: [limb([0, 0.9, 0.42], [0, 0.9, 0.74], 0.27, hair, 14)],
    headAt: [0.9, 0.82],
    head,
    eye: { r: 0.056, x: 0.125, y: 0.045, z: 0.19, turn: 0.5 },
    ears: { at: [0.26, 0.02, -0.04], parts: (s) => [ball(0.085, s * 0.05, -0.02, 0, warm, { sx: 1.3, sy: 0.6, sz: 0.5, rz: -s * 0.4 }, [0.86, 1.04], 10, 8)] },
    tail: { at: [0.98, -0.62], parts: [ball(0.1, 0, -0.3, -0.05, deep, { sy: 3.2, sx: 0.9 }, [0.84, 1.05], 12, 10)] },
  });
  // Its long hair: curtains down each side and over its chest, each hung from its top so it can sway.
  const strand = (x, y, z, i, long = 0.37) => ball(0.07, x, y - long, z, [hair, warm, deep][i % 3], { sx: 0.62, sy: long / 0.07, sz: 0.85 }, [0.78, 1.06], 10, 8);
  a.skirts = [];
  for (const s of [1, -1]) for (const [z0, z1] of [[0.02, 0.6], [-0.6, -0.02]]) {
    const panel = new THREE.Group();
    panel.position.set(s * 0.345, 0.98 - 0.82, 0);
    const strands = [];
    for (let i = 0; i < 6; i += 1) {
      const z = lerp(z0, z1, (i + 0.5) / 6), bulge = Math.sqrt(Math.max(0, 1 - (z / 0.66) ** 2));
      strands.push(strand(s * (0.03 * bulge - 0.03), 0, z, i + (s > 0 ? 0 : 1), 0.34 + 0.05 * chance(i * 7 + z0 * 10)));
    }
    panel.add(made(strands, stuff));
    panel.userData.side = s;
    panel.userData.seed = z0 * 3 + s;
    a.body.add(panel);
    a.skirts.push(panel);
  }
  const chest = new THREE.Group();
  chest.position.set(0, 0.86 - 0.82, 0.56);
  chest.add(made([-2, -1, 0, 1, 2].map((i) => strand(i * 0.1, 0, 0.02 - Math.abs(i) * 0.035, i + 2, 0.3)), stuff));
  chest.userData.side = 0;
  chest.userData.seed = 5;
  a.body.add(chest);
  a.skirts.push(chest);
  // Snow that has landed on its back.
  const flakes = [];
  for (let i = 0; i < 16; i += 1) {
    const z = -0.5 + (i * 0.618 % 1) * 1.05, x = (chance(i + 60) - 0.5) * 0.44;
    const y = Math.max(0.4 * Math.sqrt(Math.max(0.05, 1 - (x / 0.4) ** 2 - (z / 0.64) ** 2)), z > -0.1 ? 0.24 + 0.33 * Math.sqrt(Math.max(0, 1 - (x / 0.35) ** 2 - ((z - 0.26) / 0.4) ** 2)) : 0) + 0.02;
    flakes.push(ball(0.05 + 0.02 * chance(i + 3), x, y, z, '#ffffff', { sy: 0.55 }, [0.95, 1.03], 8, 6));
  }
  a.landed = made(flakes, stuff, { casts: false });
  a.landed.userData.each = 240;
  a.body.add(a.landed);
  return a;
}

/* --------------------------------------------------------- snow leopard -- */

function makeLeopard(stuff) {
  const fur = '#d3cfc6', white = '#f6f3ec', spot = '#3f3d46', pink = '#e7959a', dark = '#2f2a2c';
  const torso = [
    ball(1, 0, 0.62, 0, fur, { sx: 0.21, sy: 0.22, sz: 0.46 }, [0.8, 1.04], 22, 16),
    ball(0.2, 0, 0.6, 0.27, white, { sy: 1.0 }, [0.86, 1.02], 14, 10),
    ball(0.19, 0.12, 0.56, -0.28, fur, { sy: 1.15 }, [0.82, 1.03], 14, 10), ball(0.19, -0.12, 0.56, -0.28, fur, { sy: 1.15 }, [0.82, 1.03], 14, 10),
  ];
  // Dark spots over its back and sides.
  for (let i = 0; i < 44; i += 1) {
    const up = 0.95 - (i / 43) * 1.4, round = i * 2.399963, ring = Math.sqrt(Math.max(0, 1 - up * up));
    torso.push(ball(0.034 + 0.012 * chance(i), Math.cos(round) * ring * 0.21 * 0.99, 0.62 + up * 0.22 * 0.99, Math.sin(round) * ring * 0.46 * 0.99, spot, {}, [1, 1], 8, 6));
  }
  const head = [
    ball(0.21, 0, 0, 0, fur, { sx: 1.06, sy: 0.92, sz: 0.95 }, [0.86, 1.04], 22, 16),
    ball(0.085, 0.05, -0.07, 0.15, white, { sy: 0.8 }, [0.92, 1.02], 12, 8), ball(0.085, -0.05, -0.07, 0.15, white, { sy: 0.8 }, [0.92, 1.02], 12, 8),
    ball(0.032, 0, -0.03, 0.222, pink, { sy: 0.75 }, [1, 1], 10, 8),
    arc(0.032, 0.007, 2.3, 0.032, -0.07, 0.228, dark, { rz: SMILE }), arc(0.032, 0.007, 2.3, -0.032, -0.07, 0.228, dark, { rz: SMILE }),
    ball(0.04, 0.165, -0.045, 0.1, '#f5b5b5', { ry: 0.95, sz: 0.3 }, [1, 1], 8, 6), ball(0.04, -0.165, -0.045, 0.1, '#f5b5b5', { ry: -0.95, sz: 0.3 }, [1, 1], 8, 6),
  ];
  for (const [x, y, z] of [[0, 0.17, 0.09], [0.08, 0.16, 0.06], [-0.08, 0.16, 0.06], [0.04, 0.19, 0], [-0.04, 0.19, 0], [0.13, 0.12, -0.04], [-0.13, 0.12, -0.04], [0, 0.185, -0.08]]) head.push(ball(0.024, x, y, z, spot, {}, [1, 1], 6, 4));
  const a = quad(stuff, {
    hip: 0.62,
    torso,
    leg: {
      top: 0.46, at: [[0.13, 0.28], [-0.13, 0.28], [0.13, -0.3], [-0.13, -0.3]],
      parts: [
        ball(0.085, 0, 0, 0, fur, {}, [0.9, 1.02], 10, 8),
        tube(0.062, 0.07, 0.38, 0, -0.2, 0, fur, {}, 12),
        ball(0.085, 0, -0.415, 0.03, white, { sy: 0.55, sz: 1.25 }, [0.88, 1.02], 12, 8),
        ball(0.022, 0.012, -0.08, 0.064, spot, {}, [1, 1], 6, 4), ball(0.02, -0.03, -0.19, 0.058, spot, {}, [1, 1], 6, 4), ball(0.02, 0.03, -0.27, 0.058, spot, {}, [1, 1], 6, 4),
        ball(0.02, 0.06, -0.14, 0.02, spot, {}, [1, 1], 6, 4), ball(0.02, -0.062, -0.1, 0.01, spot, {}, [1, 1], 6, 4),
      ],
    },
    neck: [0.74, 0.36],
    neckParts: [limb([0, 0.68, 0.33], [0, 0.86, 0.46], 0.15, fur, 12)],
    headAt: [0.9, 0.5],
    head,
    eye: { r: 0.056, x: 0.09, y: 0.035, z: 0.165, turn: 0.42 },
    ears: { at: [0.15, 0.16, -0.02], parts: (s) => [ball(0.075, 0, 0.02, 0, fur, { sz: 0.5 }, [0.88, 1.03], 10, 8), ball(0.045, 0, 0.02, 0.03, pink, { sz: 0.35 }, [1, 1], 8, 6)] },
    tail: { at: [0.66, -0.44], parts: [ball(0.075, 0, 0, -0.03, fur, {}, [0.86, 1.03], 10, 8)] },
  });
  // A long thick tail in three lengths, ringed dark, so it can curl.
  let on = a.tail;
  a.tails = [];
  for (let i = 0; i < 3; i += 1) {
    const joint = new THREE.Group();
    joint.position.set(0, 0, i ? -0.3 : -0.04);
    const r = 0.078 - i * 0.008;
    joint.add(made([
      tube(r, r, 0.3, 0, 0, -0.15, fur, { rx: Math.PI / 2 }, 12, [1, 1]),
      tube(r * 1.03, r * 1.03, 0.05, 0, 0, -0.1, spot, { rx: Math.PI / 2 }, 12, [1, 1]),
      tube(r * 1.03, r * 1.03, 0.05, 0, 0, -0.22, spot, { rx: Math.PI / 2 }, 12, [1, 1]),
      ball(r, 0, 0, -0.3, i === 2 ? spot : fur, {}, [0.95, 1.03], 10, 8),
    ], stuff));
    on.add(joint);
    a.tails.push(joint);
    on = joint;
  }
  a.size = 1.12;
  return a;
}

/* -------------------------------------------------------- mountain goat -- */

function makeGoat(stuff) {
  const wool = '#f4e6cb', deep = '#dfcba8', horn = '#3f3d45', hoof = '#3a3436', nose = '#5a4644', pink = '#f3aeb0';
  const torso = [
    ball(1, 0, 0.66, 0, wool, { sx: 0.25, sy: 0.27, sz: 0.44 }, [0.78, 1.03], 22, 16),
    ball(0.26, 0, 0.74, 0.2, wool, {}, [0.84, 1.03], 14, 10),
  ];
  // A shaggy coat: tufts hanging along its sides and under its chest.
  for (let i = 0; i < 16; i += 1) {
    const s = i % 2 ? 1 : -1, z = -0.36 + (Math.floor(i / 2) / 7) * 0.74;
    torso.push(ball(0.085, s * 0.2 * Math.sqrt(Math.max(0.1, 1 - (z / 0.46) ** 2)), 0.5, z, i % 4 < 2 ? wool : deep, { sy: 1.7 }, [0.8, 1.03], 10, 8));
  }
  const head = [
    ball(0.17, 0, 0, 0, wool, { sx: 0.92 }, [0.86, 1.03], 20, 14),
    ball(0.1, 0, -0.08, 0.14, wool, { sx: 0.88, sy: 0.8, sz: 1.3 }, [0.88, 1.03], 14, 10),
    ball(0.028, 0, -0.055, 0.262, nose, { sy: 0.7, sx: 1.3 }, [1, 1], 8, 6),
    arc(0.045, 0.007, 2.0, 0, -0.085, 0.238, nose, { rz: SMILE, rx: 0.3 }),
    cone(0.05, 0.2, 0, -0.24, 0.13, wool, { rx: Math.PI, rz: 0 }, 10, [0.84, 1.02]),
    ball(0.035, 0.135, -0.05, 0.09, pink, { ry: 0.9, sz: 0.3 }, [1, 1], 8, 6), ball(0.035, -0.135, -0.05, 0.09, pink, { ry: -0.9, sz: 0.3 }, [1, 1], 8, 6),
  ];
  for (const s of [1, -1]) {
    head.push(limb([s * 0.06, 0.13, -0.02], [s * 0.075, 0.27, -0.06], 0.032, horn, 8), ball(0.032, s * 0.075, 0.27, -0.06, horn, {}, [0.9, 1.1], 8, 6));
    head.push({ geometry: new THREE.ConeGeometry(0.032, 0.16, 8), matrix: place(s * 0.082, 0.33, -0.115, { rx: -0.85 }), color: horn, shade: [0.9, 1.1] });
  }
  const a = quad(stuff, {
    hip: 0.66,
    torso,
    leg: {
      top: 0.5, at: [[0.14, 0.26], [-0.14, 0.26], [0.14, -0.28], [-0.14, -0.28]],
      parts: [
        ball(0.1, 0, 0, 0, wool, { sy: 1.3 }, [0.86, 1.02], 10, 8),
        tube(0.05, 0.058, 0.4, 0, -0.22, 0, wool, {}, 10),
        tube(0.062, 0.066, 0.08, 0, -0.46, 0.005, hoof, {}, 10, [0.9, 1.1]),
      ],
    },
    neck: [0.82, 0.34],
    neckParts: [limb([0, 0.74, 0.3], [0, 0.96, 0.46], 0.15, wool, 12)],
    headAt: [1.0, 0.48],
    head,
    eye: { r: 0.046, x: 0.076, y: 0.04, z: 0.13, turn: 0.5 },
    ears: { at: [0.16, 0.05, -0.04], parts: (s) => [ball(0.07, s * 0.04, 0, 0, wool, { sx: 1.4, sy: 0.55, sz: 0.5, rz: -s * 0.25 }, [0.86, 1.03], 10, 8), ball(0.04, s * 0.05, 0, 0.025, pink, { sx: 1.3, sy: 0.5, sz: 0.3, rz: -s * 0.25 }, [1, 1], 8, 6)] },
    tail: { at: [0.82, -0.43], parts: [ball(0.06, 0, 0.04, -0.03, wool, { sy: 1.5, rx: -0.5 }, [0.86, 1.03], 10, 8)] },
  });
  a.size = 1.12;
  return a;
}

/* --------------------------------------------------------------- lizard -- */

function makeLizard(stuff) {
  const sand = '#8b8530', band = '#54401e', belly = '#f0e6b4', toe = '#6a6424', dark = '#2c2a22', pink = '#f2a58c';
  const a = { kind: 'lizard' };
  a.root = new THREE.Group();
  a.lift = new THREE.Group();
  a.body = new THREE.Group();
  a.body.position.y = 0.16;
  a.root.add(a.lift); a.lift.add(a.body);
  // A long narrow body, olive green so it stands out on the sand, with darker bands across its back.
  const W = 0.128, H = 0.105, L = 0.42;
  const torso = [
    ball(1, 0, 0, 0, sand, { sx: W, sy: H, sz: L }, [0.82, 1.05], 20, 14),
    ball(1, 0, -0.03, 0, belly, { sx: W * 0.9, sy: H * 0.78, sz: L * 0.95 }, [0.95, 1.0], 16, 10),
  ];
  for (const z of [-0.3, -0.18, -0.06, 0.06, 0.18, 0.3]) {
    const k = Math.sqrt(1 - (z / L) ** 2);
    torso.push(ball(1, 0, 0.014, z, band, { sx: W * k * 1.035, sy: H * k * 1.035, sz: 0.03 }, [0.9, 1.05], 14, 8));
  }
  a.body.add(made(torso, stuff));
  // A narrow head with a short blunt snout, a small eye at each side, and a small smile along each side of its snout.
  a.head = new THREE.Group();
  a.head.rotation.order = 'YXZ';
  a.head.position.set(0, 0.03, 0.46);
  const head = [
    ball(0.1, 0, 0.004, 0.03, sand, { sx: 1.0, sy: 0.78, sz: 1.2 }, [0.84, 1.05], 18, 12),
        ball(0.078, 0, -0.004, 0.115, sand, { sy: 0.66 }, [0.84, 1.05], 16, 10),
    ball(0.085, 0, -0.03, 0.05, belly, { sx: 0.85, sy: 0.5, sz: 1.3 }, [0.95, 1.0], 12, 8),
    ball(1, 0, 0.01, -0.02, band, { sx: 0.083, sy: 0.062, sz: 0.02 }, [0.9, 1.05], 12, 8),
  ];
  for (const s of [1, -1]) {
    head.push(
      rod([s * 0.006, -0.012, 0.194], [s * 0.05, -0.014, 0.176], 0.0055, dark, 4),
      rod([s * 0.05, -0.014, 0.176], [s * 0.078, -0.012, 0.13], 0.0055, dark, 4),
      rod([s * 0.078, -0.012, 0.13], [s * 0.092, 0.01, 0.092], 0.0055, dark, 4),
      ball(0.006, s * 0.022, 0.02, 0.184, dark, {}, [1, 1], 6, 4),
      ball(0.02, s * 0.096, -0.014, 0.05, pink, { sx: 0.3 }, [1, 1], 8, 6),
    );
  }
  a.head.add(made(head, stuff));
  a.head.scale.setScalar(1.3);
  a.body.add(a.head);
  addEyes(a, stuff, { r: 0.04, x: 0.078, y: 0.036, z: 0.07, turn: 1.0 });
  // A long tapering tail, longer than its body, banded, in four lengths so it can bend.
  let on = a.body;
  a.tails = [];
  for (let i = 0; i < 4; i += 1) {
    const joint = new THREE.Group();
    joint.position.set(0, i ? 0 : -0.012, i ? -0.26 : -0.28);
    const r0 = 0.086 - i * 0.021, r1 = r0 - (i === 3 ? 0.015 : 0.021), mid = (r0 + r1) / 2;
    joint.add(made([
      tube(r0, r1, 0.26, 0, 0, -0.13, sand, { rx: Math.PI / 2 }, 12, [1, 1]),
      tube(mid * 1.1, mid * 1.02, 0.05, 0, 0, -0.13, band, { rx: Math.PI / 2 }, 12, [1, 1]),
      ball(r1, 0, 0, -0.26, sand, {}, [0.95, 1.03], 10, 8),
    ], stuff));
    on.add(joint);
    a.tails.push(joint);
    on = joint;
  }
  // Four short legs splayed out to the sides, each with a flat foot.
  a.legs = [[1, 0.25], [-1, 0.25], [1, -0.2], [-1, -0.2]].map(([s, z]) => {
    const leg = new THREE.Group();
    leg.position.set(s * 0.1, -0.015, z);
    leg.rotation.order = 'YZX';
    leg.add(made([
      limb([0, 0, 0], [s * 0.14, 0.03, 0.015], 0.044, sand, 8), ball(0.048, s * 0.14, 0.03, 0.015, sand, {}, [0.9, 1.03], 8, 6),
      limb([s * 0.14, 0.03, 0.015], [s * 0.18, -0.108, 0.04], 0.036, sand, 8),
      ball(0.058, s * 0.188, -0.122, 0.065, toe, { sy: 0.36, sz: 1.35 }, [0.9, 1.05], 10, 8),
    ], stuff));
    leg.userData.side = s;
    a.body.add(leg);
    return leg;
  });
  a.size = 1.45;
  return a;
}

/** The lizard on its feet: `run` is how hard it is running (legs paddling, body weaving), `hot` how high it lifts its feet in turn. */
function poseLizard(a, now, run, hot) {
  const beat = now * 26, slow = now * 5.2;
  a.body.rotation.y = Math.sin(beat * 0.5) * 0.16 * run;
  a.head.rotation.y = -Math.sin(beat * 0.5) * 0.12 * run;
  a.tails.forEach((joint, i) => { joint.rotation.y = Math.sin(beat * 0.5 - 0.9 * (i + 1)) * 0.4 * run + Math.sin(now * 2.2 - i) * 0.12 * (1 - run); joint.rotation.x = i === 0 ? -0.22 : i === 1 ? 0.02 : 0.1; });
  a.legs.forEach((leg, i) => {
    const s = leg.userData.side, pair = i === 0 || i === 3 ? 0 : Math.PI;
    leg.rotation.y = Math.sin(beat + pair) * 0.75 * run;
    const up = Math.max(0, Math.sin(slow + pair)) * hot + Math.max(0, Math.cos(beat + pair)) * 0.3 * run;
    leg.rotation.z = s * up * 0.75;
  });
  a.lift.position.y = Math.abs(Math.sin(slow)) * 0.035 * hot + 0.02 * run;
  a.lift.rotation.z = Math.sin(slow) * 0.07 * hot;
}

/* ---------------------------------------------------------------- snake -- */

const SNAKE = { rings: 60, sides: 12, long: 3.1, thick: 0.118 };

/** A path over the ground, measured along itself: `at(s, out)` gives the place `s` metres along it. */
function track(points) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z, y = 0]) => new THREE.Vector3(x, y, z)), false, 'centripetal');
  const spaced = curve.getSpacedPoints(360), long = curve.getLength();
  return {
    long,
    at(s, out) {
      const k = clamp01(s / long) * 360, i = Math.min(359, Math.floor(k)), f = k - i;
      out.copy(spaced[i]).lerp(spaced[i + 1], f);
      // Before its beginning it runs straight on backwards.
      if (s < 0) out.addScaledVector(spaced[0].clone().sub(spaced[1]).normalize(), -s);
      return out;
    },
  };
}
/** A path that comes to a place, goes round it `turns` times, and ends coming out towards the child. */
function coilTrack(lead, cx, cz, r, turns, out = 0.3, reach = 0.42, rise = 0.3) {
  const points = [...lead];
  const steps = Math.round(turns * 12);
  for (let i = 0; i <= steps; i += 1) {
    const k = i / steps, a = Math.PI / 2 - k * turns * TAU, rr = r * (1 - 0.3 * k);
    points.push([cx + Math.cos(a) * rr, cz + Math.sin(a) * rr, 0.14 * k]);
  }
  const a = Math.PI / 2 - turns * TAU, rr = r * 0.7;
  const ex = cx + Math.cos(a) * rr, ez = cz + Math.sin(a) * rr;
  points.push([ex + Math.sin(a) * out * 0.67 - 0.02, ez - Math.cos(a) * out * 0.67 + 0.05, rise * 0.8], [ex + Math.sin(a) * out - 0.07, ez - Math.cos(a) * out + reach, rise]);
  return track(points);
}

function makeSnake(stuff) {
  const { rings, sides } = SNAKE;
  const a = { kind: 'snake' };
  a.root = new THREE.Group();
  const count = rings * sides + 1;
  const shape = new THREE.BufferGeometry();
  a.position = new Float32Array(count * 3); a.normal = new Float32Array(count * 3);
  const colour = new Float32Array(count * 3);
  const base = new THREE.Color('#86c440'), band = new THREE.Color('#3f8a2f'), belly = new THREE.Color('#f1eeb0'), c = new THREE.Color();
  a.radius = [];
  for (let i = 0; i < rings; i += 1) {
    const u = i / (rings - 1);
    a.radius.push(SNAKE.thick * (0.8 + 0.2 * smooth(u / 0.12)) * (1 - smooth((u - 0.55) / 0.45) * 0.86));
    for (let j = 0; j < sides; j += 1) {
      const low = Math.sin((j / sides) * TAU) < -0.45;
      c.copy(low ? belly : i % 6 < 2 ? band : base).multiplyScalar(low ? 0.96 : 1).toArray(colour, (i * sides + j) * 3);
    }
  }
  base.toArray(colour, (count - 1) * 3);
  const index = [];
  for (let i = 0; i < rings - 1; i += 1) for (let j = 0; j < sides; j += 1) {
    const p = i * sides + j, q = i * sides + ((j + 1) % sides);
    index.push(p, p + sides, q, q, p + sides, q + sides);
  }
  for (let j = 0; j < sides; j += 1) index.push((rings - 1) * sides + j, count - 1, (rings - 1) * sides + ((j + 1) % sides));
  shape.setAttribute('position', new THREE.BufferAttribute(a.position, 3));
  shape.setAttribute('normal', new THREE.BufferAttribute(a.normal, 3));
  shape.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  shape.setIndex(index);
  a.tube = new THREE.Mesh(shape, stuff);
  a.tube.frustumCulled = false;
  a.tube.userData.receiveShadow = false;
  a.root.add(a.tube);
  a.head = new THREE.Group();
  a.head.rotation.order = 'YXZ';
  const dark = '#2c2a22';
  // Its smile lies on the skin, round the front of its snout and up at each end.
  const lip = (k) => { const x = 0.092 * k, y = -0.022 + 0.03 * k * k; return [x, y, 0.08 + 0.192 * Math.sqrt(1 - (x / 0.119) ** 2 - (y / 0.08) ** 2)]; };
  a.head.add(made([
    ...Array.from({ length: 8 }, (_, i) => rod(lip(i / 4 - 1), lip((i + 1) / 4 - 1), 0.0065, dark, 5)),
    ball(0.13, 0, 0, 0.08, '#86c440', { sx: 0.9, sy: 0.6, sz: 1.45 }, [0.84, 1.05], 22, 16),
    ball(0.115, 0, -0.028, 0.09, '#f1eeb0', { sx: 0.9, sy: 0.45, sz: 1.42 }, [0.95, 1.0], 14, 10),
    ball(1, 0, 0.012, -0.03, '#3f8a2f', { sx: 0.1, sy: 0.066, sz: 0.022 }, [0.9, 1.05], 12, 8),
    ball(0.007, 0.024, 0.03, 0.256, dark, {}, [1, 1], 6, 4), ball(0.007, -0.024, 0.03, 0.256, dark, {}, [1, 1], 6, 4),
    ball(0.026, 0.108, -0.008, 0.1, '#f7a58c', { sx: 0.3 }, [1, 1], 8, 6), ball(0.026, -0.108, -0.008, 0.1, '#f7a58c', { sx: 0.3 }, [1, 1], 8, 6),
  ], stuff));
  // Its little forked tongue, which flicks out and in.
  a.tongue = made([
    rod([0, 0, 0], [0, 0, 0.1], 0.007, '#e5484d', 5),
    rod([0, 0, 0.1], [0.03, 0, 0.145], 0.006, '#e5484d', 5), rod([0, 0, 0.1], [-0.03, 0, 0.145], 0.006, '#e5484d', 5),
  ], stuff, { casts: false });
  a.tongue.position.set(0, -0.014, 0.255);
  a.head.add(a.tongue);
  a.head.scale.setScalar(1.35);
  a.root.add(a.head);
  addEyes(a, stuff, { r: 0.042, x: 0.082, y: 0.04, z: 0.13, turn: 0.85 });
  a.points = Array.from({ length: rings }, () => new THREE.Vector3());
  return a;
}

const sT = new THREE.Vector3(), sB = new THREE.Vector3(), sN = new THREE.Vector3(), sUp = new THREE.Vector3(0, 1, 0), sAt = new THREE.Vector3();
/** Lay the snake along a path with its head `s` metres along it: it weaves as it goes (`weave`), and holds its head up by `raise`. */
function poseSnake(a, path, s, ground, weave, raise, now) {
  const { rings, sides, long } = SNAKE;
  for (let i = 0; i < rings; i += 1) {
    const u = i / (rings - 1), si = s - 0.12 - u * long;
    path.at(si, sAt);
    // The wave lies still on the ground and the snake goes along it, as a real one does.
    path.at(si + 0.05, sT).sub(sAt).setY(0).normalize();
    const w = Math.sin(si * 4.6) * weave * smooth(u / 0.1) * clamp01((path.long - 3.9 - si) / 0.8 + (weave > 0.5 ? 1 : 0));
    const up = raise * (1 - smooth(u / 0.16)) + Math.max(0, sAt.y);
    a.points[i].set(sAt.x - sT.z * w, ground + a.radius[i] * 0.92 + up, sAt.z + sT.x * w);
  }
  for (let i = 0; i < rings; i += 1) {
    const p = a.points[i], r = a.radius[i];
    sT.copy(a.points[Math.max(0, i - 1)]).sub(a.points[Math.min(rings - 1, i + 1)]).normalize();
    sB.crossVectors(sUp, sT).normalize();
    sN.crossVectors(sT, sB);
    for (let j = 0; j < sides; j += 1) {
      const ang = (j / sides) * TAU, cs = Math.cos(ang), sn = Math.sin(ang), k = (i * sides + j) * 3;
      const nx = sB.x * cs + sN.x * sn, ny = sB.y * cs + sN.y * sn, nz = sB.z * cs + sN.z * sn;
      a.normal[k] = nx; a.normal[k + 1] = ny; a.normal[k + 2] = nz;
      a.position[k] = p.x + nx * r; a.position[k + 1] = p.y + ny * r; a.position[k + 2] = p.z + nz * r;
    }
  }
  const last = a.points[rings - 1], k = rings * sides * 3;
  sT.copy(last).sub(a.points[rings - 2]).normalize();
  a.position[k] = last.x + sT.x * 0.05; a.position[k + 1] = last.y + sT.y * 0.05; a.position[k + 2] = last.z + sT.z * 0.05;
  a.normal[k] = sT.x; a.normal[k + 1] = sT.y; a.normal[k + 2] = sT.z;
  a.tube.geometry.attributes.position.needsUpdate = true;
  a.tube.geometry.attributes.normal.needsUpdate = true;
  // Its head, on the front of it, looking where it goes and a little at the child.
  sT.copy(a.points[0]).sub(a.points[2]).normalize();
  a.head.position.copy(a.points[0]).addScaledVector(sT, 0.03);
  a.head.rotation.set(-Math.asin(clamp01(sT.y)) * 0.35, Math.atan2(sT.x, sT.z) + Math.sin(now * 1.3) * 0.12, 0);
  const flick = (now % 1.7) < 0.45 ? Math.sin(((now % 1.7) / 0.45) * Math.PI) : 0;
  a.tongue.visible = flick > 0.05;
  a.tongue.scale.z = Math.max(0.05, flick);
  a.root.visible = true;
}

/* -------------------------------------------------------------- penguin -- */

function makePenguin(stuff) {
  const black = '#2b3245', white = '#ffffff', orange = '#ff9a2e', pink = '#f8a9b4', gold = '#ffd75e';
  const a = { kind: 'penguin' };
  a.root = new THREE.Group();
  a.lift = new THREE.Group();
  a.body = new THREE.Group();
  a.body.position.y = 0.45;
  a.root.add(a.lift); a.lift.add(a.body);
  a.body.add(made([
    ball(1, 0, 0, 0, black, { sx: 0.3, sy: 0.42, sz: 0.28 }, [0.84, 1.08], 24, 18),
    ball(1, 0, -0.03, 0.055, white, { sx: 0.245, sy: 0.36, sz: 0.25 }, [0.88, 1.02], 22, 16),
    ball(0.12, 0.17, 0.27, 0.1, gold, { sx: 0.5, sy: 1.0, sz: 0.9, ry: 0.5 }, [0.95, 1.03], 10, 8), ball(0.12, -0.17, 0.27, 0.1, gold, { sx: 0.5, sy: 1.0, sz: 0.9, ry: -0.5 }, [0.95, 1.03], 10, 8),
    cone(0.07, 0.16, 0, -0.34, -0.2, black, { rx: -2.0 }, 8),
  ], stuff));
  a.head = new THREE.Group();
  a.head.rotation.order = 'YXZ';
  a.head.position.set(0, 0.45, 0.02);
  a.head.add(made([
    ball(0.21, 0, 0, 0, black, {}, [0.86, 1.08], 22, 16),
    ball(0.105, 0.075, -0.01, 0.125, white, { sy: 1.1, sz: 0.75 }, [0.95, 1.02], 12, 8), ball(0.105, -0.075, -0.01, 0.125, white, { sy: 1.1, sz: 0.75 }, [0.95, 1.02], 12, 8),
    cone(0.058, 0.15, 0, -0.045, 0.245, orange, { rx: Math.PI / 2, sy: 1, sx: 1.15, sz: 0.8 }, 10),
    ball(0.035, 0.15, -0.07, 0.12, pink, { ry: 0.9, sz: 0.3 }, [1, 1], 8, 6), ball(0.035, -0.15, -0.07, 0.12, pink, { ry: -0.9, sz: 0.3 }, [1, 1], 8, 6),
  ], stuff));
  a.body.add(a.head);
  addEyes(a, stuff, { r: 0.05, x: 0.082, y: 0.035, z: 0.175, turn: 0.4 });
  a.wings = [1, -1].map((s) => {
    const wing = new THREE.Group();
    wing.position.set(s * 0.27, 0.2, 0);
    wing.add(made([ball(0.2, s * 0.02, -0.19, 0, black, { sx: 0.2, sy: 1.05, sz: 0.5 }, [0.86, 1.06], 12, 10)], stuff));
    wing.userData.side = s;
    a.body.add(wing);
    return wing;
  });
  a.feet = [1, -1].map((s) => {
    const foot = made([ball(0.1, 0, 0, 0.03, orange, { sx: 0.85, sy: 0.3, sz: 1.3 }, [0.9, 1.05], 10, 8)], stuff);
    foot.position.set(s * 0.12, -0.42, 0.08);
    a.body.add(foot);
    return foot;
  });
  a.size = 1.2;
  return a;
}

/* ------------------------------------------------------------------ sun -- */

/** The sun: a round kind face, rays that turn, and for the cold a woolly cap and a muffler. */
function makeSun() {
  const sun = { group: new THREE.Group() };
  sun.halo = sprite(4.4, 4.4, haloPicture('rgba(255,244,190,0.95)', 'rgba(255,238,170,0.45)', 'rgba(255,238,170,0)'));
  sun.halo.position.z = -0.3;
  sun.discStuff = glowing('#ffcb2e');
  sun.rayStuff = glowing('#ffab1c');
  sun.disc = new THREE.Mesh(mergeParts([ball(0.7, 0, 0, 0, '#ffffff', { sz: 0.3 }, [0.9, 1.0], 36, 24)]), sun.discStuff);
  const rays = [];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU, long = i % 2 ? 0.26 : 0.4, at = 0.86 + long / 2;
    rays.push({ geometry: new THREE.ConeGeometry(0.12, long, 3), matrix: place(Math.cos(a) * at, Math.sin(a) * at, -0.02, { rz: a - Math.PI / 2, sz: 0.3 }), color: '#ffffff' });
  }
  sun.rays = new THREE.Mesh(mergeParts(rays), sun.rayStuff);
  const ink = glowing();
  const dark = '#5a3312', cheek = '#ff9466';
  const eyes = (parts) => { for (const s of [1, -1]) parts.push(ball(0.07, s * 0.24, 0.1, 0.19, dark, { sy: 1.2, sz: 0.3 }, [1, 1], 14, 10), ball(0.022, s * 0.24 + 0.022, 0.135, 0.212, '#ffffff', {}, [1, 1], 8, 6)); };
  const cheeks = (parts) => { for (const s of [1, -1]) parts.push(ball(0.105, s * 0.41, -0.1, 0.165, cheek, { sz: 0.2 }, [1, 1], 14, 10)); };
  const glad = []; eyes(glad); cheeks(glad);
  glad.push(arc(0.2, 0.026, 2.0, 0, -0.04, 0.205, dark, { rz: SMILE }));
  sun.glad = new THREE.Mesh(mergeParts(glad), ink);
  // Shivering: eyes squeezed shut and a mouth that chatters.
  const cold = []; cheeks(cold);
  for (const s of [1, -1]) cold.push(rod([s * 0.31, 0.16, 0.2], [s * 0.19, 0.1, 0.2], 0.02, dark, 6), rod([s * 0.19, 0.1, 0.2], [s * 0.31, 0.04, 0.2], 0.02, dark, 6));
  for (let i = 0; i < 4; i += 1) cold.push(rod([-0.16 + i * 0.08, i % 2 ? -0.2 : -0.14, 0.205], [-0.08 + i * 0.08, i % 2 ? -0.14 : -0.2, 0.205], 0.02, dark, 6));
  sun.cold = new THREE.Mesh(mergeParts(cold), ink);
  // Its winter things.
  const red = '#e9564f', blue = '#3f8fe0', white = '#ffffff';
  sun.woollies = new THREE.Mesh(mergeParts([
    { geometry: new THREE.SphereGeometry(0.63, 24, 10, 0, TAU, 0, Math.PI / 2), matrix: place(0, 0.3, 0, { sy: 0.75, sz: 0.42 }), color: red, shade: [0.9, 1.05] },
    { geometry: new THREE.TorusGeometry(0.62, 0.075, 8, 28), matrix: place(0, 0.31, 0, { rx: Math.PI / 2, sy: 0.42 }), color: white },
    ball(0.13, 0, 0.86, 0, white, {}, [0.92, 1.02], 12, 8),
    { geometry: new THREE.TorusGeometry(0.6, 0.085, 8, 28, Math.PI), matrix: place(0, -0.36, 0.02, { rz: Math.PI, sy: 0.72, sz: 1.3 }), color: blue },
    { geometry: new THREE.BoxGeometry(0.2, 0.36, 0.07), matrix: place(0.36, -0.86, 0.16, { rz: 0.12 }), color: blue, shade: [0.9, 1.05] },
    { geometry: new THREE.BoxGeometry(0.21, 0.06, 0.075), matrix: place(0.375, -0.96, 0.16, { rz: 0.12 }), color: white },
  ]), ink);
  for (const mesh of [sun.disc, sun.rays, sun.glad, sun.cold, sun.woollies]) { mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; }
  sun.group.add(sun.halo, sun.rays, sun.disc, sun.glad, sun.cold, sun.woollies);
  return sun;
}

/** The moon of the desert night: a pale crescent. */
function makeMoon() {
  const R = 0.5, d = 0.22, a0 = 0.75, points = [];
  for (let i = 0; i <= 28; i += 1) { const a = a0 + (i / 28) * (TAU - 2 * a0); points.push(new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R)); }
  const r = Math.hypot(R * Math.cos(a0) - d, R * Math.sin(a0)), b = Math.atan2(R * Math.sin(a0), R * Math.cos(a0) - d);
  for (let i = 0; i <= 28; i += 1) { const a = TAU - b - (i / 28) * (TAU - 2 * b); points.push(new THREE.Vector2(d + Math.cos(a) * r, Math.sin(a) * r)); }
  const group = new THREE.Group();
  const halo = sprite(2.6, 2.6, haloPicture('rgba(255,248,214,0.55)', 'rgba(255,248,214,0.22)', 'rgba(255,248,214,0)'));
  halo.position.z = -0.1;
  const face = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(points), 4), new THREE.MeshBasicMaterial({ color: '#fff2b8', toneMapped: false, fog: false, side: THREE.DoubleSide }));
  face.rotation.z = 0.5;
  face.userData.castShadow = false; face.userData.receiveShadow = false;
  group.add(halo, face);
  return { group, halo, face };
}

const dotPicture = () => painted(64, 64, (c) => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
});
function dots(count, size, color) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ map: dotPicture(), color, size, sizeAttenuation: true, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  points.frustumCulled = false;
  points.userData.castShadow = false; points.userData.receiveShadow = false;
  return points;
}

/** A sleeping "z", drawn once. */
function zPicture() {
  const map = painted(128, 128, (c) => {
    c.clearRect(0, 0, 128, 128);
    c.strokeStyle = '#6a58c9'; c.lineWidth = 18; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(30, 30); c.lineTo(98, 30); c.lineTo(30, 98); c.lineTo(98, 98); c.stroke();
  });
  return map;
}

/* ------------------------------------------------------------ the part -- */

AFRAME.registerComponent('snowsand', {
  schema: {},

  init() {
    this.root = new THREE.Group();
    this.warm = matte();
    this.cold = matte();

    // The page: two halves, so the last step can cut it down the middle.
    this.page = [-Math.PI / 2, Math.PI / 2].map((from) => {
      const half = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16, from, Math.PI), new THREE.MeshBasicMaterial({ color: PAGE.warm, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
      half.renderOrder = -10;
      half.frustumCulled = false;
      half.userData.castShadow = false; half.userData.receiveShadow = false;
      this.root.add(half);
      return half;
    });

    // The two lands, each in two halves.
    const half = (land, stuff, left, things) => {
      const group = new THREE.Group();
      group.add(ribbon(land, left ? -HALF : 0, left ? 0 : HALF, stuff));
      if (things.length) group.add(made(things, stuff, { takes: true }));
      this.root.add(group);
      return group;
    };
    this.sand = [half('sand', this.warm, true, cactusParts(-2.55, -3.62)), half('sand', this.warm, false, rockParts())];
    this.snow = [half('snow', this.cold, true, iceParts(-2.95, -3.5)), half('snow', this.cold, false, cragParts())];
    this.pool = poolMesh();
    this.snow[0].add(this.pool);
    // The cool shade under the rock.
    this.shade = sprite(1.9, 1.2, haloPicture('rgba(70,74,150,0.6)', 'rgba(70,74,150,0.42)', 'rgba(70,74,150,0)'));
    this.shade.rotation.x = -Math.PI / 2;
    this.shade.position.set(ROCK.shade[0], TOP + 0.012, ROCK.shade[1] + 0.05);
    this.sand[1].add(this.shade);
    this.bowl = made(bowlParts(), this.warm);
    this.bowl.position.set(1.1, TOP, -2.19);
    this.sand[1].add(this.bowl);

    // The sun, the moon and the stars.
    this.sun = makeSun();
    this.root.add(this.sun.group);
    this.moon = makeMoon();
    this.root.add(this.moon.group);
    this.stars = dots(46, 0.16, '#fff6c9');
    const star = this.stars.geometry.attributes.position;
    for (let i = 0; i < star.count; i += 1) star.setXYZ(i, -9 + 18 * chance(i), 1.5 + 5.2 * chance(i + 100), -7 - 1.5 * chance(i + 200));
    this.root.add(this.stars);
    this.flakes = dots(150, 0.085, '#ffffff');
    this.root.add(this.flakes);

    // The fox's sleep.
    const z = zPicture();
    this.zs = [0.2, 0.28].map((size) => { const mesh = sprite(size, size, z, 0); this.root.add(mesh); return mesh; });
    // The bear's warmth.
    this.cosy = sprite(3.6, 3.2, haloPicture('rgba(255,196,120,0.75)', 'rgba(255,205,140,0.4)', 'rgba(255,205,140,0)'), 0);
    this.root.add(this.cosy);
    // Rings on the water, and drops thrown up from it.
    this.ripples = [0, 1, 2].map(() => {
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 5, 28), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
      mesh.rotation.x = Math.PI / 2;
      mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
      this.root.add(mesh);
      return mesh;
    });
    const drops = [];
    for (let i = 0; i < 9; i += 1) { const a = (i / 9) * TAU; drops.push(ball(0.035 + 0.015 * chance(i), Math.cos(a) * 0.16, 0.1 + 0.08 * chance(i + 5), Math.sin(a) * 0.1, '#e8f6ff', { sy: 1.4 }, [0.95, 1.05], 8, 6)); }
    this.splash = made(drops, this.cold, { casts: false });
    this.root.add(this.splash);

    // The animals.
    this.camel = makeCamel(this.warm);
    this.fox = makeFox(this.warm);
    this.lizard = makeLizard(this.warm);
    this.snake = makeSnake(this.warm);
    this.bear = makeBear(this.cold);
    this.penguin = makePenguin(this.cold);
    this.yak = makeYak(this.cold);
    this.leopard = makeLeopard(this.cold);
    this.goat = makeGoat(this.cold);
    this.all = [this.camel, this.fox, this.lizard, this.snake, this.bear, this.penguin, this.yak, this.leopard, this.goat];
    for (const animal of this.all) this.root.add(animal.root);

    // The snake's ways: into the shade of the rock…
    const [sx, sz] = ROCK.shade;
    this.toShade = coilTrack([[-7, -2.45], [-3, -2.45], [-0.8, -2.45], [0.3, -2.6], [0.95, -2.85]], sx, sz, 0.36, 1.75);
    // …the same way for its own step, to a place in front of the rock (drawn NEST.size times as big about that place)…
    this.toNest = coilTrack([[-7, -2.62], [-3, -2.62], [-1.2, -2.62], [-0.3, -2.62], [0.3, -2.62]], NEST.x, NEST.z, 0.34, 1.75);
    // …and stretched out in waves for the last picture, so that all its length is seen.
    const wave = [];
    for (let i = 0; i <= 40; i += 1) {
      const x = WAVY[0] - 2.2 + 3.38 * (i / 40);
      wave.push([x, WAVY[1] + 0.35 * Math.sin((x - WAVY[0]) * 2.7 + 0.6), i > 37 ? (i - 37) * 0.07 : 0]);
    }
    this.wavy = track(wave);

    this.white = new THREE.Color('#ffffff');
    this.tint = new THREE.Color();
    this.el.setObject3D('lands', this.root);
  },

  tick() {
    const step = Math.min(12, Math.max(1, stepNumber())), t = stepSeconds(), now = lessonSeconds();
    this.page[0].visible = this.page[1].visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    this.setOut(step, t, now);
  },

  /** Set everything out as it is `t` seconds into `step`. */
  setOut(step, t, now) {
    const { snake, bear, yak } = this;
    this.all.forEach((animal, i) => rest(animal, now, i));
    snake.root.position.set(0, 0, 0);
    snake.root.scale.setScalar(1);
    bear.fluff.scale.setScalar(0.88); bear.ruff.scale.setScalar(0.7);
    bear.landed.visible = yak.landed.visible = false;

    // The world of this moment.
    const w = {
      sand: [0, 0], snow: [AWAY, AWAY],   // how far each half of each land has slid
      page: [0, 0],                        // each half of the page: 0 warm, 1 cold
      night: 0, hot: 1, sunY: 0, shiver: 0, moon: 0,
      snowing: 0, wind: 0.2, flakesFrom: -6,
      dim: [1, 1],                         // how bright the desert and the snow are
      shade: [ROCK.shade[0], ROCK.shade[1] + 0.05, 1], // the cool shade: where, and how big
      bowl: 0, zs: 0, zAt: [0, 0, 0], cosy: 0, cosyAt: [0, 0, 0],
      ripples: [], splash: null,
    };
    const snowy = () => { w.sand = [-AWAY, -AWAY]; w.snow = [0, 0]; w.page = [1, 1]; w.hot = 0; w.snowing = 1; };

    switch (step) {
      case 1: this.hello(w, t, now); break;
      case 2: this.camelWalks(w, t, now); break;
      case 3: this.foxSleeps(w, t, now); break;
      case 4: this.lizardDashes(w, t, now); break;
      case 5: this.snakeHides(w, t, now); break;
      case 6: this.toTheSnow(w, t, now); break;
      case 7: snowy(); this.bearFluffs(w, t, now); break;
      case 8: snowy(); this.penguinSwims(w, t, now); break;
      case 9: snowy(); this.yakStands(w, t, now); break;
      case 10: snowy(); this.leopardSits(w, t, now); break;
      case 11: snowy(); this.goatClimbs(w, t, now); break;
      default: this.both(w, t, now); break;
    }
    this.world(w, now);
  },

  /* ---- the world ---- */

  world(w, now) {
    // The lands, slid to where they are.
    this.sand.forEach((group, i) => { group.position.x = w.sand[i]; group.visible = Math.abs(w.sand[i]) < AWAY - 0.01; });
    this.snow.forEach((group, i) => { group.position.x = w.snow[i]; group.visible = Math.abs(w.snow[i]) < AWAY - 0.01; });
    // The page.
    this.page.forEach((half, i) => {
      half.material.color.set(PAGE.warm).lerp(this.tint.set(PAGE.cold), w.page[i]).lerp(this.tint.set(PAGE.night), w.night);
      half.material.color.multiplyScalar(lerp(0.9, 1, i === 0 ? w.dim[0] : w.dim[1]));
    });
    // Night is blue on everything in the desert; a land that is waiting its turn is a little dimmer.
    this.warm.color.set('#ffffff').lerp(this.tint.set('#6f7fd0'), w.night * 0.86).multiplyScalar(lerp(0.66, 1, w.dim[0]));
    this.cold.color.set('#f6faff').multiplyScalar(lerp(0.66, 1, w.dim[1]));

    // The sun: hot and big with turning rays, or small and pale in its woollies.
    const { sun, moon } = this;
    const cool = 1 - w.hot, size = lerp(0.93, 0.68, cool) * (1 + 0.025 * Math.sin(now * 2.4) * w.hot);
    sun.group.position.set(-4.35 + Math.sin(now * 31) * 0.035 * w.shiver, 3.3 + w.sunY, -5.7);
    sun.group.lookAt(EYE[0], EYE[1] + 1.2, EYE[2]);
    sun.group.scale.setScalar(size);
    sun.group.visible = w.sunY > -3.4;
    sun.discStuff.color.set('#ffcb2e').lerp(this.tint.set('#fff1bd'), cool);
    sun.rayStuff.color.set('#ffab1c').lerp(this.tint.set('#ffe7a6'), cool);
    sun.rays.rotation.z = now * 0.25;
    sun.rays.scale.setScalar(lerp(1, 0.62, cool) * (1 + 0.05 * Math.sin(now * 2.4) * w.hot));
    sun.rays.visible = cool < 0.98;
    sun.halo.material.opacity = lerp(1, 0.35, cool) * (1 - w.night);
    sun.woollies.visible = cool > 0.5;
    sun.woollies.scale.setScalar(pop((cool - 0.5) * 2 * 0.8));
    sun.cold.visible = w.shiver > 0.3;
    sun.glad.visible = !sun.cold.visible;

    moon.group.visible = w.moon > 0.01;
    moon.group.position.set(3.9, lerp(0.2, 3.35, w.moon), -5.6);
    moon.group.lookAt(EYE[0], EYE[1] + 1.2, EYE[2]);
    this.stars.visible = w.night > 0.02;
    this.stars.material.opacity = w.night * (0.85 + 0.15 * Math.sin(now * 3));

    // Snow falling.
    this.flakes.visible = w.snowing > 0.01;
    if (this.flakes.visible) {
      const at = this.flakes.geometry.attributes.position, wide = 6 - w.flakesFrom;
      for (let i = 0; i < at.count; i += 1) {
        const fall = (chance(i + 7) * 4.6 + now * (0.5 + 0.35 * chance(i + 30)) * (1 + w.wind)) % 4.6;
        const y = 4.8 - fall;
        at.setXYZ(i, w.flakesFrom + ((chance(i) * wide + fall * w.wind * 0.9) % wide) + Math.sin(now * 0.9 + i) * 0.12, y, -2.0 - 3.4 * chance(i + 60));
      }
      at.needsUpdate = true;
      this.flakes.material.opacity = w.snowing * 0.95;
    }

    this.shade.position.set(w.shade[0], TOP + 0.012, w.shade[1]);
    this.shade.scale.setScalar(w.shade[2]);
    this.bowl.visible = w.bowl > 0.01;
    this.bowl.scale.setScalar(Math.max(0.01, w.bowl) * 0.82);

    this.zs.forEach((mesh, i) => {
      const k = (now * 0.42 + i * 0.5) % 1;
      mesh.visible = w.zs > 0.01;
      mesh.position.set(w.zAt[0] + 0.1 + k * 0.34 + i * 0.05, w.zAt[1] + k * 0.62, w.zAt[2]);
      mesh.material.opacity = w.zs * Math.sin(k * Math.PI);
      mesh.scale.setScalar(0.6 + 0.6 * k);
    });

    this.cosy.visible = w.cosy > 0.01;
    this.cosy.position.set(...w.cosyAt);
    this.cosy.material.opacity = w.cosy * (0.9 + 0.1 * Math.sin(now * 2.2));
    this.cosy.scale.setScalar(0.85 + 0.15 * w.cosy + 0.02 * Math.sin(now * 2.2));

    this.ripples.forEach((mesh, i) => {
      const ring = w.ripples[i];
      mesh.visible = Boolean(ring) && ring.age > 0 && ring.age < 1;
      if (!mesh.visible) return;
      mesh.position.set(ring.x, TOP + 0.02, ring.z);
      mesh.scale.set(0.5 + ring.age * 2.2, 0.28 + ring.age * 0.9, 1);
      mesh.material.opacity = (1 - ring.age) * 0.9;
    });
    this.splash.visible = Boolean(w.splash) && w.splash.age > 0 && w.splash.age < 1;
    if (this.splash.visible) {
      const k = w.splash.age;
      this.splash.position.set(w.splash.x, TOP + 0.02 + 0.5 * Math.sin(k * Math.PI) * (1 - k * 0.3), w.splash.z);
      this.splash.scale.set(0.7 + k * 1.6, 1.2 - k * 0.6, 0.7 + k * 1.2);
    }
  },

  /* ---- the desert ---- */

  /** Step 1: the sun comes up hot over the dune, and the four who live here look over it. */
  hello(w, t, now) {
    const { camel, fox, lizard, snake } = this;
    w.sunY = lerp(-3.6, 0, ramp(t, 0.2, 1.9));
    // The camel walks up behind the dune.
    const c = pop(t - 5.6);
    put(camel, -1.75, lerp(-2.4, 0.02, clamp01(c)), -4.4, 1.15);
    camel.root.scale.setScalar(1.35);
    camel.head.rotation.y = -0.6 + Math.sin(now * 1.5) * 0.08;
    camel.head.rotation.z = Math.sin(now * 2.2) * 0.06 * c;
    camel.root.visible = c > 0.01;
    // The fox pops up further along, ears first.
    const f = pop(t - 6.5);
    put(fox, 0.14, lerp(-0.75, 0.42, clamp01(f)), -4.3, -0.05);
    fox.ears.forEach((ear) => { ear.rotation.z = -ear.userData.side * 0.12 * Math.sin(now * 5); });
    fox.root.visible = f > 0.01;
    // The lizard comes up onto the rock.
    const l = ramp(t, 7.3, 8.3);
    put(lizard, lerp(3.3, 1.75, l), TOP + lerp(ROCK.top - 0.45, ROCK.top - 0.02, smooth(l * 2)), ROCK.z + 0.08, -Math.PI / 2 + 0.15);
    lizard.root.scale.setScalar(lizard.size * 0.64 * clamp01(l * 3));
    poseLizard(lizard, now, l < 1 ? 1 : 0, 0);
    lizard.root.visible = l > 0.01;
    // And the snake peeps out from under it.
    const s = ramp(t, 8.1, 9.3);
    if (s > 0.01) poseSnake(snake, this.toShade, this.toShade.long - 0.7 * (1 - s), TOP, 0, 0.26 * s, now);
  },

  /** Step 2: the camel walks a long slow way across, past the dry bowl, and does not stop. */
  camelWalks(w, t, now) {
    const { camel } = this;
    w.bowl = pop(t - 0.15);
    const x = lerp(-2.45, 2.6, t / 9.2);
    put(camel, x, TOP, -2.93, Math.PI / 2 - 0.08);
    stride(camel, x * 4.2, 0.4, 0.025, true);
    // It looks at the child; and as it passes the bowl it looks down into it, finds it dry, and walks on.
    const bowl = during(t, 3.8, 5.7, 0.6);
    camel.head.rotation.y = -0.45 - 0.2 * bowl;
    camel.neck.rotation.x = 0.8 * bowl + Math.sin(x * 6.8) * 0.03;
    camel.head.rotation.x = 0.42 * bowl;
    camel.tail.rotation.z = Math.sin(now * 3) * 0.3;
    camel.ears.forEach((ear) => { ear.rotation.z = Math.sin(now * 2.1) * 0.15; });
  },

  /** Step 3: the fox sleeps in the shade all day; night comes; it wakes, big ears up, and trots out. */
  foxSleeps(w, t, now) {
    const { fox } = this;
    const night = ramp(t, 3.0, 4.5);
    w.night = night;
    w.sunY = -3.8 * ramp(t, 2.8, 4.2);
    w.moon = ramp(t, 3.6, 5.0);
    const wake = ramp(t, 4.7, 5.5), up = ramp(t, 5.3, 5.9), go = ramp(t, 5.9, 7.7), there = ramp(t, 7.7, 8.3);
    const [sx, sz] = ROCK.shade;
    const from = [sx + 0.05, sz + 0.12], to = [-0.49, -2.5];
    const x = lerp(from[0], to[0], go), z = lerp(from[1], to[1], smooth(go * 1.5));
    const heading = lerp(-Math.PI / 2 + 0.5, -Math.PI / 2 + 0.1, up) + 1.1 * there;
    put(fox, x, TOP, z, heading);
    // Curled up: legs tucked under, head down on its paws, tail round to its nose.
    const curl = 1 - up;
    fox.lift.position.y = -0.2 * curl;
    fox.legs.forEach((leg, i) => { leg.scale.y = lerp(1, 0.35, curl); leg.rotation.x = (i < 2 ? -1.1 : 1.1) * curl; });
    fox.neck.rotation.x = 0.75 * (1 - wake);
    fox.head.rotation.y = lerp(0.9, 0.6, wake) * (1 - there) + 0.15 * there;
    fox.head.rotation.z = 0.25 * (1 - wake);
    fox.tail.rotation.y = 2.3 * curl;
    fox.tail.rotation.x = -0.2 * curl;
    fox.body.scale.setScalar(1 + 0.03 * Math.sin(now * 2) * curl);
    // Ears flat while it sleeps; up with a spring as it wakes; a twitch in the night.
    const ears = pop(t - 4.75);
    fox.ears.forEach((ear) => {
      ear.rotation.z = -ear.userData.side * (0.4 * (1 - clamp01(ears)) - 0.12 * (ears - clamp01(ears)) * 8 + 0.1 * Math.sin(now * 6) * there);
      ear.rotation.x = -1.0 * (1 - clamp01(ears));
    });
    eyesOf(fox, wake < 0.5 ? 'asleep' : blinks(now, 2) ? 'glad' : 'open');
    if (go > 0 && go < 1) stride(fox, x * 13, 0.6, 0.04);
    if (there > 0.5) { fox.tail.rotation.y = Math.sin(now * 7) * 0.5; fox.lift.position.y += arcOf((t - 8.0) / 0.4) * 0.05; }
    w.zs = 1 - ramp(t, 3.4, 4.2);
    w.zAt = [sx - 1.4, TOP + 1.0, sz + 0.66];
  },

  /** Step 4: the lizard dashes over the hot sand in quick bursts, and lifts its feet between them. */
  lizardDashes(w, t, now) {
    const { lizard } = this;
    // Where it is, in bursts: [from second, to second, from x, to x].
    const bursts = [[0.25, 1.15, -1.75, 0.1], [2.9, 3.7, 0.1, 1.35], [6.65, 7.5, 1.35, -0.5]];
    let x = -1.75, run = 0, heading = Math.PI / 2;
    for (const [t0, t1, x0, x1] of bursts) {
      if (t >= t0) { x = lerp(x0, x1, smooth((t - t0) / (t1 - t0))); heading = x1 > x0 ? Math.PI / 2 : -Math.PI / 2; }
      run = Math.max(run, during(t, t0, t1, 0.12));
    }
    // Between bursts it turns a little to the child.
    const still = 1 - run;
    const turnBack = ramp(t, 6.2, 6.6);
    heading = t < 6.2 ? Math.PI / 2 - 0.35 * still : lerp(Math.PI / 2, -Math.PI / 2, turnBack) + 0.4 * still * turnBack;
    put(lizard, x, TOP, -2.65, heading);
    poseLizard(lizard, now, run, still);
    lizard.head.rotation.y += childSide(heading) * 0.35 * still;
  },

  /** Step 5: the snake slides over the sand, curls up in the cool shade in front of the rock, and smiles. */
  snakeHides(w, t, now) {
    const path = this.toNest;
    const go = ramp(t, 0.2, 6.2);
    const s = lerp(6.4, path.long, go * (2 - go) * 0.5 + go * 0.5);
    const curled = ramp(t, 4.6, 6.2);
    this.nestle(w, curled, ramp(t, 1.6, 4.2));
    poseSnake(this.snake, path, s, TOP, 0.1, 0.12 + 0.06 * ramp(t, 6.0, 7.0), now);
    this.snake.head.rotation.x += 0.2 * curled;
    this.snake.head.rotation.y -= 0.2 * curled;
    eyesOf(this.snake, blinks(now, 3) || during(t, 7.4, 8.6, 0.2) > 0.5 ? 'glad' : 'open');
  },

  /** The snake in front of the rock: bigger, the cool shade of the rock reaching out to it (`reach`), and settled into the sand as it curls up (`curled`). */
  nestle(w, curled, reach = 1) {
    const { x, z, size } = NEST;
    this.snake.root.scale.setScalar(size);
    this.snake.root.position.set(x * (1 - size), TOP * (1 - size) - 0.09 * curled, z * (1 - size));
    w.shade = [lerp(w.shade[0], x + 0.25, reach), lerp(w.shade[1], z - 0.1, reach), lerp(1, 1.25, reach)];
  },

  /* ---- from one land to the other ---- */

  /** Step 6: the sand slides away and the snow slides in; the sun shivers; the five who live here look out. */
  toTheSnow(w, t, now) {
    const { bear, penguin, yak, leopard, goat, snake } = this;
    const slide = ramp(t, 0.35, 2.7);
    w.sand = [-AWAY * slide, -AWAY * slide];
    w.snow = [AWAY * (1 - slide), AWAY * (1 - slide)];
    w.page = [ramp(t, 0.8, 2.6), ramp(t, 0.8, 2.6)];
    w.hot = 1 - ramp(t, 1.0, 2.8);
    w.snowing = ramp(t, 1.8, 3.2);
    w.shiver = during(t, 3.2, 5.6, 0.25);
    // The snake goes with its sand.
    if (slide < 1) { this.nestle(w, 1); poseSnake(snake, this.toNest, this.toNest.long, TOP, 0, 0.18, now); snake.head.rotation.x += 0.2; snake.head.rotation.y -= 0.2; snake.root.position.x += w.sand[0]; }
    // They come up one by one.
    const b = pop(t - 5.7);
    put(bear, -1.25, lerp(-1.5, -0.05, clamp01(b)), -4.42, 0.3);
    bear.head.rotation.z = Math.sin(now * 2.4) * 0.08;
    bear.root.visible = b > 0.01;
    const p = pop(t - 6.3);
    put(penguin, POOL.x + 0.25, TOP + lerp(-1.2, -0.5, clamp01(p)), POOL.z, 0.1);
    penguin.wings.forEach((wing) => { wing.rotation.z = wing.userData.side * (0.5 + 0.5 * Math.sin(now * 9)) * clamp01(p); });
    penguin.root.visible = p > 0.01;
    if (p > 0.01) w.ripples = [{ x: POOL.x + 0.25, z: POOL.z, age: ((t - 6.3) * 0.7) % 1 }];
    const y = pop(t - 6.9);
    put(yak, 0.1, lerp(-1.4, -0.02, clamp01(y)), -4.42, -0.15);
    this.sway(yak, now, 0.5);
    yak.root.visible = y > 0.01;
    const l = pop(t - 7.5);
    const [lx, ltop] = CRAG.steps[2];
    put(leopard, lx, TOP + ltop + lerp(-1.4, -0.72, clamp01(l)), CRAG.z - 0.8, -0.35);
    leopard.root.visible = l > 0.01;
    const g = pop(t - 8.1);
    const [gx, gtop] = CRAG.steps[0];
    put(goat, gx - 0.05, TOP + gtop + lerp(-1.3, -0.62, clamp01(g)), CRAG.z - 0.75, 0.2);
    goat.head.rotation.z = Math.sin(now * 3) * 0.07;
    goat.root.visible = g > 0.01;
  },

  /* ---- the snow ---- */

  /** A yak's long hair, swaying. */
  sway(yak, now, gust) {
    yak.skirts.forEach((panel) => {
      const s = panel.userData.side, beat = Math.sin(now * 2.1 + panel.userData.seed) * 0.5 + Math.sin(now * 3.4 + panel.userData.seed * 2) * 0.25;
      if (s) { panel.rotation.z = s * 0.06 + (0.1 + 0.16 * beat) * gust; panel.rotation.x = 0.1 * beat * gust; } else panel.rotation.x = -0.05 - (0.12 + 0.14 * beat) * gust;
    });
    yak.tail.rotation.x = 0.15 + 0.2 * Math.sin(now * 2.1) * gust;
    yak.tail.rotation.z = 0.25 * Math.sin(now * 1.7) * gust;
  },

  /** Step 7: the polar bear walks in; its thick fur fluffs up; snow lands on it; it is warm and glad. */
  bearFluffs(w, t, now) {
    const { bear } = this;
    const walk = ramp(t, 0, 2.5), x = lerp(-3.7, -0.3, walk * (2 - walk) * 0.5 + walk * 0.5);
    const turn = ramp(t, 2.3, 3.1);
    const heading = Math.PI / 2 - 0.95 * turn;
    put(bear, x, groundAt('snow', x, -2.95), -2.95, heading);
    if (walk < 1) stride(bear, x * 4.2, 0.4, 0.03);
    bear.head.rotation.y = -0.35 * (1 - turn) - 0.25 * turn;
    // Its fur stands out, all at once and a little too far, and settles thick.
    const fluff = pop((t - 3.3) * 0.8);
    bear.fluff.scale.setScalar(0.88 + 0.3 * fluff);
    bear.ruff.scale.setScalar(0.7 + 0.52 * fluff);
    bear.body.scale.setScalar(1 + 0.05 * fluff + 0.012 * Math.sin(now * 2.2));
    // Snow lands on its back, a flake at a time.
    const landed = Math.floor(clamp01((t - 4.4) / 2.4) * 16);
    bear.landed.visible = landed > 0;
    bear.landed.geometry.setDrawRange(0, landed * bear.landed.userData.each);
    w.snowing = 1; w.wind = 0.25;
    // And it is warm: a glow about it, its eyes shut glad.
    w.cosy = ramp(t, 5.6, 6.8);
    w.cosyAt = [x - 0.1, TOP + 0.95, -3.55];
    const glad = t > 6.2;
    if (glad) eyesOf(bear, 'glad');
    bear.lift.rotation.z += Math.sin(now * 1.8) * 0.03 * w.cosy;
    bear.head.rotation.z = Math.sin(now * 1.8) * 0.08 * w.cosy;
    bear.ears.forEach((ear) => { ear.rotation.z = -ear.userData.side * 0.2 * Math.max(0, Math.sin(now * 5)) * turn; });
  },

  /** Step 8: the penguin flaps its little wings and cannot fly; it dives into the water and swims fast. */
  penguinSwims(w, t, now) {
    const { penguin } = this;
    w.wind = 0.1;
    const stand = [-0.2, -2.5], edge = [-0.5, -2.5];
    const flap = during(t, 0.4, 2.7, 0.25), walk = ramp(t, 3.0, 4.0), dive = ramp(t, 4.0, 4.7);
    const wings = (angle, lift = 0) => penguin.wings.forEach((wing) => { wing.rotation.z = wing.userData.side * angle; wing.rotation.x = lift; });
    if (t < 4.7) {
      const x = lerp(stand[0], edge[0], walk), z = lerp(stand[1], edge[1], walk);
      // Three hard little hops that get it nowhere.
      const hop = flap > 0.5 ? Math.abs(Math.sin((t - 0.5) * 4.2)) : 0;
      put(penguin, x, groundAt('snow', x, z), z, lerp(-0.2, -Math.PI / 2 + 0.2, ramp(t, 2.9, 3.3)));
      penguin.lift.position.y = hop * 0.08 * flap;
      penguin.body.scale.set(1 - 0.05 * hop * flap, 1 + 0.08 * hop * flap, 1 - 0.05 * hop * flap);
      wings(0.15 + flap * (0.9 + 0.7 * Math.sin(now * 24)));
      penguin.head.rotation.x = -0.35 * flap + 0.3 * during(t, 2.6, 3.1, 0.15);
      // Waddling to the edge.
      if (walk > 0 && walk < 1) { penguin.lift.rotation.z = Math.sin(t * 14) * 0.16; penguin.feet.forEach((foot, i) => { foot.position.z = 0.08 + Math.sin(t * 14 + i * Math.PI) * 0.06; }); }
      // The dive: up, over, and in head first.
      if (dive > 0) {
        penguin.root.position.x = lerp(edge[0], POOL.x + 0.45, dive);
        penguin.root.position.z = lerp(edge[1], POOL.z, dive);
        penguin.root.position.y = TOP + Math.sin(dive * Math.PI) * 0.42 - dive * 0.74;
        penguin.body.rotation.x = dive * 2.0;
        wings(0.2, -0.6);
      }
    } else {
      // Swimming: fast lengths of the water on its front, half in and half out, its face up; it turns at each end
      // by coming upright to face the child, and rises a little out of the water on the way across.
      const k = t - 4.7, phase = k * 2.9;
      const way = Math.tanh(-Math.sin(phase) * 2.6), heading = way * (Math.PI / 2 - (way < 0 ? 0.55 : 0));
      const rise = Math.max(0, Math.sin(phase * 2 + Math.PI)) ** 2;
      const pitch = 0.5 + 0.42 * Math.abs(way) - 0.2 * rise;
      const xc = POOL.x + 0.3 * Math.cos(phase);
      const up = ramp(t, 8.0, 8.4);
      const reach = 0.66 * Math.sin(pitch);
      put(penguin,
        lerp(xc - reach * Math.sin(heading), POOL.x + 0.2, up),
        lerp(TOP - 0.12 - 0.66 * Math.cos(pitch) + 0.16 * rise + 0.02 * Math.sin(now * 7), TOP - 0.48, up),
        lerp(POOL.z - reach * Math.cos(heading), POOL.z, up),
        lerp(heading, 0.15, up));
      penguin.body.rotation.x = lerp(pitch, 0, up);
      penguin.head.rotation.x = lerp(-0.75 * Math.abs(way), 0, up);
      penguin.head.rotation.y = lerp(-way * (way < 0 ? 1.1 : 0.7), 0, up);
      wings(lerp(0.7 + 0.5 * Math.sin(now * 18), 1.9 + 0.4 * Math.sin(now * 10), up), lerp(-0.3, 0, up));
      if (up > 0.5 || Math.abs(way) < 0.6) eyesOf(penguin, 'glad');
      w.ripples = [{ x: xc, z: POOL.z, age: (k * 1.3) % 1 }, { x: xc - way * 0.4, z: POOL.z, age: (k * 1.3 + 0.5) % 1 }];
    }
    // The splash as it goes in.
    w.splash = { x: POOL.x + 0.4, z: POOL.z, age: (t - 4.55) / 0.7 };
  },

  /** Step 9: the yak stands on the slope in the falling snow; its long hair sways and keeps it warm. */
  yakStands(w, t, now) {
    const { yak } = this;
    w.wind = 0.45 + 0.35 * Math.sin(now * 0.8);
    const walk = ramp(t, 0, 2.6), x = lerp(-3.6, -0.4, walk * (2 - walk) * 0.5 + walk * 0.5), z = -3.02;
    const turn = ramp(t, 2.4, 3.2);
    const heading = Math.PI / 2 - 0.55 * turn;
    const slope = Math.atan((groundAt('snow', x + 0.3, z) - groundAt('snow', x - 0.3, z)) / 0.6);
    put(yak, x, groundAt('snow', x, z), z, heading);
    // Nose up the hill: it walks up the slope and stops on it.
    yak.body.rotation.x = -slope * 0.9;
    yak.legs.forEach((leg) => { leg.rotation.x = slope * 0.9; });
    if (walk < 1) { const phase = x * 4.6; yak.legs.forEach((leg, i) => { leg.rotation.x += Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.35; }); yak.lift.position.y = Math.abs(Math.cos(phase)) * 0.02; }
    yak.head.rotation.y = -0.45 * turn - 0.2 * (1 - turn) + Math.sin(now * 0.9) * 0.08;
    yak.neck.rotation.x = slope * 0.7;
    this.sway(yak, now, 0.55 + 0.45 * Math.sin(now * 0.8));
    // Snow settles on its back; near the end it gives one shake and is glad.
    const landed = Math.floor(clamp01((t - 2.6) / 4.2) * 16);
    yak.landed.visible = landed > 0;
    yak.landed.geometry.setDrawRange(0, landed * yak.landed.userData.each);
    yak.ears.forEach((ear) => { ear.rotation.z = -ear.userData.side * 0.3 * Math.max(0, Math.sin(now * 4.2)); });
    if (t > 7.2) eyesOf(yak, 'glad');
  },

  /** Step 10: the snow leopard leaps up the crag and sits high on top of it. */
  leopardSits(w, t, now) {
    const { leopard } = this;
    w.wind = 0.3;
    const z = CRAG.z;
    // Up in three bounds: from the drift, by each step, to the top.
    const spots = [[0.3, groundAt('snow', 0.3, z) - TOP], ...CRAG.steps.map(([x, top]) => [x, top])];
    spots[3] = [CRAG.steps[2][0] - 0.1, CRAG.steps[2][1]];
    const leaps = [[0.3, 0.85], [1.05, 1.6], [1.8, 2.4]];
    let x = spots[0][0], y = spots[0][1], air = 0;
    leaps.forEach(([t0, t1], i) => {
      if (t < t0) return;
      const k = smooth((t - t0) / (t1 - t0));
      x = lerp(spots[i][0], spots[i + 1][0], k);
      y = lerp(spots[i][1], spots[i + 1][1], k) + arcOf(k) * 0.3;
      air = arcOf(k);
    });
    const sit = ramp(t, 2.6, 3.5), turn = ramp(t, 2.4, 3.2);
    put(leopard, x, TOP + y, z + 0.02, Math.PI / 2 - 2.42 * turn);
    // In the air it is stretched out; landing, it gathers.
    leopard.legs.forEach((leg, i) => { leg.rotation.x = (i < 2 ? -0.7 : 0.7) * air; });
    leopard.body.rotation.x = -0.2 * air;
    this.sit(leopard, sit);
    leopard.head.rotation.y = 0.3 * turn + Math.sin(now * 0.7) * 0.14 * sit;
    // Its long tail hangs down the rock and curls at the end.
    this.curlTail(leopard, now, sit);
    leopard.ears.forEach((ear) => { ear.rotation.z = -ear.userData.side * 0.25 * Math.max(0, Math.sin(now * 3.3 + ear.userData.side)); });
    if (during(t, 6.6, 7.8, 0.2) > 0.5) eyesOf(leopard, 'glad');
  },

  /** The leopard's long tail: out behind as it leaps, round to its side and curled when it sits. */
  curlTail(a, now, sit) {
    a.tail.rotation.y = -1.3 * sit;
    a.tails.forEach((joint, i) => {
      joint.rotation.y = (0.3 + 0.2 * Math.sin(now * 1.6 - i * 0.8)) * sit + Math.sin(now * 3 - i) * 0.15 * (1 - sit);
      joint.rotation.x = (i === 0 ? 0 : i === 1 ? 0.5 : 0.9) * sit;
    });
  },

  /** Sit a cat down: its back end on the ground, its front legs straight, by `k` (0 standing, 1 sat). */
  sit(a, k) {
    const lean = 0.78 * k;
    a.body.rotation.x += -lean;
    a.lift.position.y += -0.12 * k;
    a.legs.forEach((leg, i) => {
      if (i < 2) { leg.rotation.x += lean; leg.scale.y = 1 + 0.27 * k; leg.position.z = leg.userData.home[2] - 0.05 * k; } else { leg.rotation.x += -0.72 * k; leg.position.y = leg.userData.home[1] + 0.02 * k; }
    });
    a.neck.rotation.x += lean * 0.92;
  },

  /** Step 11: the mountain goat climbs the steep rock in three sure hops. */
  goatClimbs(w, t, now) {
    const { goat } = this;
    w.wind = 0.2;
    const z = CRAG.z + 0.03;
    const spots = [[0.45, groundAt('snow', 0.45, z) - TOP], ...CRAG.steps.map(([x, top]) => [x, top])];
    spots[3] = [CRAG.steps[2][0] - 0.12, CRAG.steps[2][1]];
    const hops = [[1.2, 1.95], [2.9, 3.65], [4.6, 5.35]];
    let x = spots[0][0], y = spots[0][1], air = 0, crouch = 0, land = 0;
    // It walks to the foot of the rock first.
    const come = ramp(t, 0, 1.0);
    x = lerp(-0.9, spots[0][0], come);
    y = groundAt('snow', x, z) - TOP;
    hops.forEach(([t0, t1], i) => {
      crouch = Math.max(crouch, during(t, t0 - 0.32, t0 + 0.04, 0.14));
      land = Math.max(land, during(t, t1 - 0.02, t1 + 0.3, 0.12));
      if (t < t0) return;
      const k = clamp01((t - t0) / (t1 - t0));
      x = lerp(spots[i][0], spots[i + 1][0], smooth(k));
      y = lerp(spots[i][1], spots[i + 1][1], smooth(k)) + arcOf(k) * 0.42;
      air = arcOf(k);
    });
    const top = ramp(t, 5.5, 6.3);
    put(goat, x, TOP + y, z, Math.PI / 2 - 1.2 * top);
    if (come < 1) stride(goat, x * 7, 0.45, 0.02);
    goat.lift.position.y += -0.09 * crouch - 0.06 * land;
    goat.body.scale.y = 1 - 0.08 * crouch - 0.07 * land + 0.05 * air;
    goat.body.rotation.x = -0.32 * air + 0.1 * crouch;
    goat.legs.forEach((leg, i) => { leg.rotation.x += (i < 2 ? -0.75 : 0.6) * air; leg.scale.y = 1 - 0.18 * crouch - 0.12 * land; });
    goat.head.rotation.y = 0.3 * top - 0.25 * (1 - top) + Math.sin(now * 0.9) * 0.1 * top;
    // On top, it lifts its head, pleased with itself.
    const proud = during(t, 6.6, 8.2, 0.3);
    goat.neck.rotation.x += -0.3 * proud;
    goat.tail.rotation.x = -0.4 + 0.5 * Math.sin(now * 12) * top;
    goat.ears.forEach((ear) => { ear.rotation.z = -ear.userData.side * 0.3 * Math.max(0, Math.sin(now * 4.4)); });
    if (proud > 0.5) eyesOf(goat, 'glad');
  },

  /* ---- both together ---- */

  /** Step 12: the page is cut in two. On the left the hot desert and its four; on the right the cold snow and its five. */
  both(w, t, now) {
    const { camel, fox, lizard, snake, bear, penguin, yak, leopard, goat } = this;
    // The left half of the snow slides away, and the left half of the sand slides in.
    w.snow = [-AWAY * ramp(t, 0.1, 0.9), 0];
    w.sand = [-AWAY * (1 - ramp(t, 0.5, 1.4)), AWAY];
    w.page = [1 - ramp(t, 0.5, 1.4), 1];
    w.hot = ramp(t, 0.5, 1.4);
    w.snowing = 1; w.wind = 0.15;
    w.flakesFrom = lerp(-6, 0.25, ramp(t, 0.1, 0.9));
    // Each land is bright while its sentence is said, and both at the end.
    const first = during(t, 1.2, 4.3, 0.4), second = during(t, 4.3, 99, 0.4), end = ramp(t, 7.6, 8.2);
    w.dim = [Math.max(first, end, 1 - ramp(t, 4.3, 4.7)) , Math.max(second, 1 - ramp(t, 1.2, 1.6))];
    const hop = (t0) => arcOf((t - t0) / 0.42) * 0.12;
    const come = (a, t0, size) => { const k = pop(t - t0); a.root.scale.setScalar(Math.max(0.001, k) * size * (a.size ?? 1)); a.root.visible = k > 0.01; };

    // The desert's four.
    put(camel, -1.15, groundAt('sand', -1.15, -4.0) + hop(2.0), -4.0, Math.PI / 2 - 0.75);
    come(camel, 1.3, 0.92);
    camel.head.rotation.y = -0.4 + Math.sin(now * 1.1) * 0.08;
    put(fox, -2.9, TOP + hop(2.3), -2.5, 0.7);
    come(fox, 1.45, 0.6);
    fox.tail.rotation.y = Math.sin(now * 6) * 0.4;
    fox.ears.forEach((ear) => { ear.rotation.z = -ear.userData.side * 0.1 * Math.sin(now * 5); });
    put(lizard, -1.2, TOP + hop(2.6), -2.3, Math.PI / 2 - 0.1);
    come(lizard, 1.6, 0.5);
    poseLizard(lizard, now, 0, first * 0.6);
    const s = pop(t - 1.75);
    if (s > 0.01) {
      const size = Math.max(0.001, s) * 0.64;
      poseSnake(snake, this.wavy, this.wavy.long, TOP, 0, 0.1, now);
      snake.head.rotation.y -= 0.8;
      snake.root.scale.setScalar(size);
      snake.root.position.set(WAVY[0] * (1 - size), TOP * (1 - size), WAVY[1] * (1 - size));
    }

    // The snow's five.
    const [lx, ltop] = CRAG.steps[2], [gx, gtop] = CRAG.steps[0];
    put(leopard, lx - 0.1, TOP + ltop + hop(5.6), CRAG.z + 0.02, -0.85);
    come(leopard, 0.25, 1);
    this.sit(leopard, 1);
    leopard.head.rotation.y = 0.3;
    this.curlTail(leopard, now, 1);
    put(goat, gx - 0.02, TOP + gtop + hop(5.9), CRAG.z + 0.03, -Math.PI / 2 + 0.75);
    come(goat, 0.4, 0.8);
    goat.head.rotation.y = 0.35;
    put(yak, 0.74, TOP + hop(5.0), -2.25, -Math.PI / 2 + 0.6);
    come(yak, 0.55, 0.6);
    this.sway(yak, now, 0.5);
    yak.head.rotation.y = 0.3;
    put(penguin, 1.6, TOP + hop(5.3), -2.2, -0.25);
    come(penguin, 0.7, 0.66);
    penguin.wings.forEach((wing) => { wing.rotation.z = wing.userData.side * (0.2 + 0.5 * second * (0.5 + 0.5 * Math.sin(now * 8))); });
    put(bear, 2.5, TOP + hop(6.2), -2.3, -Math.PI / 2 + 0.75);
    come(bear, 0.85, 0.62);
    bear.head.rotation.y = 0.3;
  },

  remove() {
    this.root.traverse((object) => {
      if (!object.isMesh && !object.isPoints) return;
      object.geometry.dispose();
      object.material.map?.dispose?.();
      object.material.dispose();
    });
    this.el.removeObject3D('lands');
  },
});
