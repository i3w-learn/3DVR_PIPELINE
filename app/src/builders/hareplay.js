/**
 * "The Hare and the Tortoise" as a toy play on one plain page
 * (tools/build/storyharetortoise.js). The race is ALWAYS seen from the side:
 * the track runs straight across the picture, START on the child's left and
 * FINISH on the right, so at every moment it is plain who is ahead.
 *
 *   racestand   the set: a pale oval of light, a long low oval stand of grass,
 *               one straight strip of track with two lanes, a small mound with
 *               one round tree beside the middle of it
 *   racestory   the players and what they do: the hare, the tortoise, three
 *               friends (a squirrel, a bird, a little deer), the start post,
 *               the finish posts with their ribbon, dust, leaf, z z z, the
 *               winner's block, the medal, petals; and when each word is shown
 *
 * ONE play, not ten: hare and tortoise are the same two from the first step to
 * the last. What they do is written as a score (`Score`): a list of changes, a
 * step at a time, each beginning from wherever the one before it ended. So
 * nothing can jump between steps, and Next and Back land on the right moment.
 *
 * The four voices say the same line at different moments. The builder hands in
 * the second of every spoken word for each language (`times`), the score is
 * written once for each, and the one that is playing is used.
 *
 * Everything is a pure sum of the step's own clock (lesson-seconds.js): every
 * headset shows the same moment, and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
const ball = (r, across = 16, down = 12) => new THREE.SphereGeometry(r, across, down);
const quiet = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; return o; };
/** A lump: a ball squeezed to `r` (three half-widths) at `at`. */
const lump = (r, at, color, shade = [0.84, 1.05], turn = {}, across = 16, down = 12) => ({
  geometry: ball(1, across, down), matrix: place(...at, { sx: r[0], sy: r[1], sz: r[2], ...turn }), color, shade,
});
/** A round limb from one point to another. */
function limb(from, to, r0, r1, color, shade = [0.86, 1.04]) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const way = b.clone().sub(a), long = way.length();
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize());
  const matrix = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), turn, new THREE.Vector3(1, 1, 1));
  return [
    { geometry: new THREE.CylinderGeometry(r1, r0, long, 12, 1, true), matrix, color, shade },
    { geometry: ball(r0, 12, 8), matrix: place(...from), color, shade },
    { geometry: ball(r1, 12, 8), matrix: place(...to), color, shade },
  ];
}
/** A thin round line through some points: a smile, a shut eye. */
const line = (points, r, color) => ({
  geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 14, r, 6), color,
});
const solid = (parts, shadow = true) => {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  if (!shadow) mesh.userData.castShadow = false;
  return mesh;
};
/** A joint: a group at a place, with a mesh in it. */
const joint = (at, parts, shadow = true) => {
  const g = new THREE.Group();
  g.position.set(...at);
  if (parts) g.add(solid(parts, shadow));
  return g;
};

/* ------------------------------------------------- where everything is -- */

/** In metres, from the child's feet. */
const TOP = 0.44;                       // the top of the stand
const STAND = { z: -2.55, half: 3.42, front: 0.86, back: 1.7 };
const TRACK = { half: 3.16, near: -2.2, far: -3.02 };
/** Both lines lie well inside the lens of a headset, with room for the whole tortoise before the one and past the other. */
const START = -1.72;
const FINISH = 1.42;
/** The two lanes: the tortoise's on the child's side, the hare's behind it. */
const TLANE = -2.44;
const HLANE = -2.8;
/** The high bank, well above the tortoise's back, where the hare sleeps; the tree beside it; the low bank of the watchers, past the finish. */
const MOUND = { x: -0.12, z: -3.48, rx: 0.98, rz: 0.44, high: 1.03 };
const TREE = { x: 1.2, z: -3.66 };
const BANK = { x: 2.99, z: -3.64, rx: 0.7, rz: 0.29, high: 0.84 };   // high enough that the friends stand clear above the tortoise at the line
/** How big the two are when they talk, close to the child, and when they race on the track. */
const TALK = { h: 1.07, t: 1.12, z: -1.95, hx: 0.9, tx: -1.3 };
const RACE = { h: 1.07, t: 1.14 };
/** From the middle of the tortoise to the tip of his nose, on the track. */
const NOSE = 0.655 * RACE.t;
const T_START = START - NOSE;
/** His head goes over the ribbon; it breaks across his chest. */
const T_BREAK = FINISH - 0.44 * RACE.t;
const H_START = START - 0.2;
/** A step or two: how far the tortoise has come when the hare is far ahead. */
const FEW = 0.4;
/** The middle of the sleeping hare: where the tortoise draws level with him. */
const NAP = { hip: -0.48, z: -3.36, middle: -0.12, s: RACE.h * 1.5 };   // (asleep he is drawn half as big again: he is what the line is about)
const T_OVER = 1.94;
const BLOCK = { x: 0.5, z: -2.05, high: 0.17 };


/* ----------------------------------------------------------- the stand -- */

AFRAME.registerComponent('racestand', {
  init() {
    const root = new THREE.Group();

    // The light behind: one pale oval.
    const light = quiet(new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshBasicMaterial({ color: '#fffaf0', fog: false, toneMapped: false })));
    light.scale.set(5.0, 3.55, 1);
    light.position.set(0, 1.25, -4.6);
    root.add(light);

    // The stand: an oval slab of grass on a wooden edge.
    const oval = (grow, thick, bevel) => {
      const shape = new THREE.Shape();
      for (let i = 0; i <= 96; i += 1) {
        const a = (i / 96) * TAU, c = Math.cos(a), s = Math.sin(a);
        // A little squarer than an oval, so the ends of the track lie well inside.
        // It is wider at the back, so the low bank stands well on it.
        const p = 0.7, deep = s > 0 ? 1 + 0.3 * s ** p : 1, x = Math.sign(c) * Math.abs(c) ** p * (STAND.half * deep + grow), y = Math.sign(s) * Math.abs(s) ** p * ((s > 0 ? STAND.back : STAND.front) + grow);
        if (i) shape.lineTo(x, y); else shape.moveTo(x, y);
      }
      const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4 });
      g.rotateX(-HALF);
      return g;
    };
    const slab = [
      { geometry: oval(-0.05, 0.07, 0.035), matrix: place(0, TOP - 0.105, STAND.z), color: '#74c04c' },
      { geometry: oval(-0.03, TOP - 0.13, 0), matrix: place(0, 0, STAND.z), color: '#d99f5c', shade: [0.86, 1.02] },
    ];
    root.add(solid(slab, false));

    // The track: one straight strip, two lanes, a pale line down the middle and along each side.
    const strip = [];
    const bar = (z0, z1, x0, x1, high, color) => strip.push({ geometry: new THREE.BoxGeometry(x1 - x0, 0.012, z0 - z1), matrix: place((x0 + x1) / 2, TOP + high, (z0 + z1) / 2), color });
    bar(TRACK.near, TRACK.far, -TRACK.half, TRACK.half, 0, '#e07a48');
    bar(TRACK.near, TRACK.near - 0.035, -TRACK.half, TRACK.half, 0.003, '#fff6e6');
    bar(TRACK.far + 0.035, TRACK.far, -TRACK.half, TRACK.half, 0.003, '#fff6e6');
    for (let x = -TRACK.half + 0.08; x < TRACK.half - 0.1; x += 0.26) bar(-2.63, -2.655, x, x + 0.15, 0.003, '#fff6e6');
    root.add(solid(strip, false));

    // The mound and the one round tree.
    const wood = '#a8703f', leaf = '#55ad45';
    // A bank is a dome with a broad flat top.
    const bank = (b, color) => {
      const g = new THREE.SphereGeometry(1, 48, 20, 0, TAU, 0, HALF), at = g.getAttribute('position');
      for (let i = 0; i < at.count; i += 1) {
        const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)].map((v) => Math.sign(v) * Math.abs(v) ** 0.8);
        const flat = Math.abs(x) ** 5 + Math.abs(y) ** 5 + Math.abs(z) ** 5, k = 1 / Math.max(flat ** 0.2, 0.001);
        const soft = 0.45 * k + 0.55;
        at.setXYZ(i, x * soft, Math.min(1, y * soft), z * soft);
      }
      g.computeVertexNormals();
      return { geometry: g, matrix: place(b.x, TOP - 0.01, b.z, { sx: b.rx, sy: b.high, sz: b.rz }), color, shade: [0.9, 1.04] };
    };
    root.add(solid([
      bank(MOUND, '#97d160'), bank(BANK, '#97d160'),
      { geometry: new THREE.CylinderGeometry(0.06, 0.1, 1.5, 14), matrix: place(TREE.x, TOP + 0.75, TREE.z), color: wood, shade: [0.84, 1.04] },
      ...limb([TREE.x, TOP + 1.3, TREE.z], [TREE.x - 0.2, TOP + 1.55, TREE.z], 0.035, 0.028, wood),
      ...limb([TREE.x, TOP + 1.3, TREE.z], [TREE.x + 0.2, TOP + 1.53, TREE.z], 0.035, 0.028, wood),
      lump([0.42, 0.35, 0.3], [TREE.x, TOP + 1.74, TREE.z], leaf, [0.8, 1.1], {}, 26, 18),
      lump([0.25, 0.22, 0.24], [TREE.x - 0.3, TOP + 1.6, TREE.z + 0.03], leaf, [0.8, 1.06], {}, 20, 14),
      lump([0.25, 0.22, 0.24], [TREE.x + 0.31, TOP + 1.61, TREE.z + 0.03], leaf, [0.8, 1.06], {}, 20, 14),
    ]));

    // A few small flowers along the front edge, where nobody walks.
    const buds = [];
    const colours = ['#ffffff', '#ffd24a', '#ff9db5'];
    [-2.75, -2.4, 2.4, 2.75].forEach((x, i) => {
      const z = -2.02;
      buds.push({ geometry: new THREE.CylinderGeometry(0.008, 0.008, 0.09, 6), matrix: place(x, TOP + 0.045, z), color: '#5da64a' });
      for (let k = 0; k < 5; k += 1) { const a = (k / 5) * TAU; buds.push(lump([0.02, 0.02, 0.012], [x + 0.024 * Math.cos(a), TOP + 0.1 + 0.024 * Math.sin(a), z], colours[i % 3], [1, 1], {}, 8, 6)); }
      buds.push(lump([0.014, 0.014, 0.014], [x, TOP + 0.1, z + 0.008], '#f2a11f', [1, 1], {}, 8, 6));
    });
    root.add(solid(buds, false));
    this.el.setObject3D('mesh', root);
  },
  remove() { this.el.removeObject3D('mesh'); },
});

/* ------------------------------------------------------------ the faces -- */

/** An eye: white, a big dark middle, a spark of light; and the two lines it becomes when it is shut (asleep) or glad. */
function eye([x, y, z], side, size, skin) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = side * 0.3;
  const open = solid([
    lump([0.05 * size, 0.064 * size, 0.026 * size], [0, 0, 0], '#ffffff', [0.95, 1]),
    lump([0.034 * size, 0.047 * size, 0.02 * size], [-side * 0.006 * size, -0.002, 0.013 * size], '#2a1d1a', [1, 1]),
    lump([0.013 * size, 0.016 * size, 0.01 * size], [side * 0.008 * size, 0.02 * size, 0.029 * size], '#ffffff', [1, 1], {}, 8, 6),
  ], false);
  const w = 0.044 * size, d = 0.024 * size, front = 0.022 * size;
  const asleep = solid([line([[-w, 0.006, front * 0.6], [-w / 2, -d * 0.8, front], [0, -d, front * 1.15], [w / 2, -d * 0.8, front], [w, 0.006, front * 0.6]], 0.0085 * size, '#2a1d1a')], false);
  const glad = solid([line([[-w, -d * 0.6, front * 0.6], [-w / 2, d * 0.7, front], [0, d, front * 1.15], [w / 2, d * 0.7, front], [w, -d * 0.6, front * 0.6]], 0.0085 * size, '#2a1d1a')], false);
  const brow = solid(limb([-0.03 * size, 0, 0], [0.03 * size, 0, 0], 0.008 * size, 0.008 * size, skin), false);
  brow.position.set(0, 0.08 * size, -0.002 * size);
  g.add(open, asleep, glad, brow);
  return { g, open, asleep, glad, brow, side };
}

/** A mouth: a smiling line, and an open mouth with a tongue that grows out of it. */
function mouth([x, y, z], wide, ink) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const smile = solid([line([[-wide, wide * 0.36, -wide * 0.42], [-wide * 0.55, 0, -wide * 0.1], [0, -wide * 0.14, 0], [wide * 0.55, 0, -wide * 0.1], [wide, wide * 0.36, -wide * 0.42]], wide * 0.11, ink)], false);
  const open = solid([
    { geometry: new THREE.SphereGeometry(1, 20, 10, 0, TAU, HALF, HALF), matrix: place(0, 0, -wide * 0.34, { sx: wide * 0.92, sy: wide * 1.15, sz: wide * 0.5 }), color: '#7d2430' },
    { geometry: new THREE.CircleGeometry(1, 20), matrix: place(0, 0, -wide * 0.34, { rx: -HALF, sx: wide * 0.92, sy: wide * 0.5 }), color: '#7d2430' },
    lump([wide * 0.5, wide * 0.34, wide * 0.3], [0, -wide * 0.68, -wide * 0.1], '#f4808f', [1, 1]),
  ], false);
  g.add(smile, open);
  return { g, smile, open };
}

/** Eyes and mouth as they are now. shut, glad, open: 0 to 1; wide: 1 is at rest; brow: -1 worried, 1 raised. */
function face(who, { shut = 0, glad = 0, open = 0, wide = 1, brow = 0, blink = 0 }) {
  for (const e of who.eyes) {
    const closed = shut > 0.5, happy = glad > 0.5 && !closed;
    e.open.visible = !closed && !happy;
    e.open.scale.set(wide, wide * Math.max(0.08, 1 - Math.max(blink, shut * 1.4)), 1);
    e.asleep.visible = closed;
    e.glad.visible = happy;
    e.brow.position.y = who.browY + 0.016 * brow * who.browSize;
    e.brow.rotation.z = e.side * (brow < 0 ? 0.42 * brow : 0.1) + e.side * -0.08;
  }
  who.mouth.open.visible = open > 0.06;
  who.mouth.open.scale.set(mix(0.75, 1, clamp01(open)), Math.max(0.01, open), 1);
  who.mouth.smile.visible = true;
}

/* ------------------------------------------------------ a standing toy -- */

/**
 * A toy animal who stands on two legs and runs on four: the hare, the squirrel
 * and the little deer are all made here, so they are one family. In its own
 * units it stands about 0.88 to the top of its head.
 */
function standingToy(look) {
  const { coat, cream, inner, nose, ink = '#4a3030', brow, big = 1 } = look;
  const root = new THREE.Group();
  const hip = joint([0, 0.2, 0]);
  const torso = joint([0, 0, 0], [
    lump([0.145, 0.195, 0.13], [0, 0.15, 0], coat, [0.84, 1.03], {}, 20, 14),
    lump([0.1, 0.14, 0.06], [0, 0.14, 0.086], cream, [0.92, 1.02]),
    ...(look.torso ?? []),
  ]);
  const arm = (side) => {
    const g = joint([side * 0.115, 0.265, 0.02], [
      ...limb([0, 0, 0], [side * 0.012, -0.175, 0.01], 0.042, 0.034, coat),
      lump([0.043, 0.045, 0.045], [side * 0.013, -0.19, 0.012], look.paw ?? cream),
    ]);
    return g;
  };
  const leg = (side) => joint([side * 0.078, 0, 0], [
    lump([0.07, 0.1, 0.095], [0, -0.025, -0.005], coat),
    lump([0.05, 0.034, look.foot ?? 0.105], [0, -0.166, 0.045], look.paw ?? cream, [0.88, 1.03]),
    ...limb([0, -0.06, -0.01], [0, -0.15, -0.01], 0.045, 0.038, coat),
  ]);
  const legs = [leg(-1), leg(1)], arms = [arm(-1), arm(1)];

  const neck = joint([0, 0.325, 0]);
  const head = [
    lump([0.19 * big, 0.175 * big, 0.165 * big], [0, 0.16, 0], coat, [0.88, 1.05], {}, 24, 18),
    lump([0.1, 0.07, 0.075], [0, 0.1, 0.12], cream, [0.92, 1.03], {}, 18, 12),
    lump([0.024, 0.019, 0.018], [0, 0.135, 0.194], nose, [0.95, 1.1], {}, 12, 8),
    ...[-1, 1].map((s) => lump([0.032, 0.024, 0.012], [s * 0.136, 0.118, 0.112], '#ff9fa6', [1, 1], { ry: s * 0.75 }, 12, 8)),
    ...(look.head ?? []),
  ];
  neck.add(solid(head));
  const eyes = [-1, 1].map((s) => eye([s * 0.079, 0.195, 0.146], s, 1, brow));
  const lips = mouth([0, 0.083, 0.194], 0.05, ink);
  neck.add(...eyes.map((e) => e.g), lips.g);
  const ears = look.ears ? look.ears(neck) : [];
  const tail = joint(look.tailAt ?? [0, 0.04, -0.13], look.tail);
  torso.add(neck, ...arms, tail);
  hip.add(torso, ...legs);
  root.add(hip);
  return { root, hip, torso, neck, arms, legs, tail, ears, eyes, mouth: lips, browY: 0.08, browSize: 0.6, inner };
}

const GREY = '#a3a9c4', PALE = '#fbf6ee';
/** The hare: long ears that bend, strong back legs, two small front teeth, a red scarf. */
function hare() {
  const h = standingToy({
    coat: GREY, cream: PALE, nose: '#ef7f93', brow: '#6f7698', foot: 0.125,
    tail: [lump([0.06, 0.06, 0.055], [0, 0, 0], '#ffffff')],
    head: [-1, 1].map((s) => ({ geometry: new THREE.BoxGeometry(0.017, 0.026, 0.008), matrix: place(s * 0.0095, 0.066, 0.186, { rx: 0.25 }), color: '#ffffff' })),
    torso: [
      { geometry: new THREE.TorusGeometry(0.083, 0.032, 10, 24), matrix: place(0, 0.312, 0.004, { rx: HALF, sy: 0.95 }), color: '#e8453c', shade: [0.86, 1.05] },
    ],
    ears: (neck) => [-1, 1].map((s) => {
      const base = joint([s * 0.075, 0.305, -0.01], [
        lump([0.046, 0.13, 0.03], [0, 0.1, 0], GREY, [0.92, 1.04]), lump([0.027, 0.1, 0.016], [0, 0.105, 0.02], '#f7b3bd', [0.95, 1.03]),
      ]);
      const tip = joint([0, 0.19, 0], [
        lump([0.044, 0.125, 0.028], [0, 0.07, 0], GREY, [0.96, 1.06]), lump([0.025, 0.095, 0.016], [0, 0.06, 0.019], '#f7b3bd', [0.97, 1.05]),
      ]);
      base.add(tip);
      neck.add(base);
      return { base, tip, side: s };
    }),
  });
  h.scarf = joint([0.05, 0.3, -0.07], [
    lump([0.034, 0.085, 0.014], [0.02, -0.07, -0.02], '#e8453c', [0.86, 1.05], { rz: 0.3 }),
    lump([0.032, 0.075, 0.014], [-0.03, -0.06, -0.025], '#d63a33', [0.86, 1.05], { rz: -0.25 }),
  ]);
  h.torso.add(h.scarf);
  return h;
}

function squirrel() {
  const coat = '#dd7d3c';
  const curl = [[0, 0, 0, 0.055], [0, 0.07, -0.07, 0.075], [0, 0.18, -0.12, 0.092], [0, 0.3, -0.12, 0.1], [0, 0.4, -0.07, 0.09], [0, 0.44, 0.0, 0.066]];
  return standingToy({
    coat, cream: '#fff0d8', nose: '#5a3527', brow: '#9c5423', foot: 0.085,
    tail: curl.map(([x, y, z, r], i) => lump([r * 0.8, r, r], [x, y, z], i > 3 ? '#f0a062' : coat, [0.86, 1.06])),
    ears: (neck) => [-1, 1].map((s) => {
      const base = joint([s * 0.11, 0.3, 0], [lump([0.04, 0.062, 0.026], [0, 0.03, 0], coat), lump([0.022, 0.04, 0.014], [0, 0.028, 0.018], '#ffd9b5', [1, 1]), { geometry: new THREE.ConeGeometry(0.018, 0.06, 8), matrix: place(0, 0.1, 0), color: '#b8602a' }]);
      base.rotation.z = -s * 0.2; neck.add(base);
      return { base, side: s };
    }),
  });
}

function littleDeer() {
  const coat = '#d9a26b';
  const spots = [[-0.09, 0.25, -0.09], [0.09, 0.25, -0.09], [-0.12, 0.17, -0.05], [0.12, 0.17, -0.05], [-0.1, 0.09, -0.08], [0.1, 0.09, -0.08], [0, 0.27, -0.1], [0, 0.15, -0.13]];
  return standingToy({
    coat, cream: '#fff3df', nose: '#4b2f25', brow: '#94643a', paw: '#6b4430', foot: 0.06,
    tail: [lump([0.035, 0.05, 0.04], [0, 0, 0], '#fff3df')],
    torso: spots.map((p) => lump([0.017, 0.017, 0.017], p, '#fff8ea', [1, 1], {}, 8, 6)),
    head: [
      ...[-1, 0, 1].map((s) => lump([0.016, 0.016, 0.012], [s * 0.05, 0.29 + (s ? 0 : 0.016), 0.098 - (s ? 0 : 0.012)], '#fff8ea', [1, 1], {}, 8, 6)),
      ...[-1, 1].flatMap((s) => [...limb([s * 0.06, 0.31, -0.01], [s * 0.085, 0.42, -0.02], 0.016, 0.013, '#9b6b41'), ...limb([s * 0.075, 0.37, -0.015], [s * 0.115, 0.4, 0.0], 0.012, 0.01, '#9b6b41')]),
    ],
    ears: (neck) => [-1, 1].map((s) => {
      const base = joint([s * 0.155, 0.25, -0.02], [lump([0.09, 0.042, 0.026], [s * 0.065, 0.012, 0], coat), lump([0.06, 0.025, 0.014], [s * 0.065, 0.01, 0.018], '#ffd9c0', [1, 1])]);
      base.rotation.z = s * 0.25; neck.add(base);
      return { base, side: s };
    }),
  });
}

/** Put a standing toy into a pose. */
function pose(toy, p) {
  const { root, hip, torso, neck, arms, legs } = toy;
  root.position.set(p.x, p.y, p.z);
  root.rotation.y = p.yaw * DEG;
  root.scale.setScalar(p.s);
  const run = p.run ?? 0, lie = p.lie ?? 0;
  // Running: down on four feet, the back legs and the front ones by turns.
  const beat = p.beat ?? 0;
  const gallop = run * Math.sin(beat);
  hip.position.y = mix(0.2, 0.115, lie) + run * 0.05 * Math.max(0, Math.cos(beat)) + (p.bob ?? 0);
  hip.rotation.x = -78 * DEG * lie;
  const pitch = run * (70 + 8 * Math.cos(beat)) + (p.lean ?? 0);
  torso.rotation.x = pitch * DEG;
  torso.rotation.z = (p.roll ?? 0) * DEG;
  neck.rotation.set(-run * 66 * DEG + (p.nod ?? 0) * DEG, (p.look ?? 0) * DEG, (p.tilt ?? 0) * DEG);
  neck.position.y = 0.325;
  arms.forEach((a, i) => {
    const s = i ? 1 : -1;
    const up = i ? p.aR : p.aL, out = i ? p.oR : p.oL;   // (R is at +x: his left, the child's right when he faces them)
    a.rotation.set(-(up ?? 0) * DEG - run * (70 * DEG + gallop * 0.95), 0, s * (out ?? 8) * DEG * (1 - run));
  });
  legs.forEach((l, i) => {
    const s = i ? 1 : -1;
    const hang = lie * (i ? -0.42 : 0.12);
    l.rotation.set(run * (gallop * 1.05 + s * 0.12) + hang - (p.lean ?? 0) * 0 + (i ? (p.kick ?? 0) : -(p.kick ?? 0)) * DEG, 0, 0);
  });
}

/* --------------------------------------------------------- the tortoise -- */

/** The tortoise: a round shell of raised plates, four short legs, a tail, a long kind face. He faces +z. */
function tortoise() {
  const skin = '#8fc76a', dark = '#6ea84e', shell = '#96603a', plate = '#c98d4e';
  const root = new THREE.Group();
  const body = new THREE.Group();
  const R = [0.3, 0.33, 0.37], MID = 0.2;
  const parts = [
    { geometry: new THREE.SphereGeometry(1, 30, 14, 0, TAU, 0, HALF * 1.04), matrix: place(0, MID, 0, { sx: R[0], sy: R[1], sz: R[2] }), color: shell, shade: [0.84, 1.05] },
    { geometry: new THREE.TorusGeometry(1, 0.11, 10, 40), matrix: place(0, MID, 0, { rx: HALF, sx: R[0] + 0.005, sy: R[2] + 0.005, sz: 0.34 }), color: '#e0b070', shade: [0.88, 1.04] },
    lump([0.27, 0.075, 0.335], [0, MID - 0.02, 0], '#f3dfae', [0.86, 1]),
  ];
  // The plates: one on top, six round it, ten round the edge, each a six-sided tile lying on the shell.
  const tile = (around, down, size) => {
    const n = new THREE.Vector3(Math.sin(down) * Math.sin(around), Math.cos(down), Math.sin(down) * Math.cos(around));
    const at = new THREE.Vector3(n.x * R[0], n.y * R[1], n.z * R[2]);
    const way = new THREE.Vector3(n.x / R[0], n.y / R[1], n.z / R[2]).normalize();
    const m = new THREE.Matrix4().compose(at.clone().add(new THREE.Vector3(0, MID, 0)).addScaledVector(way, -0.004), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way), new THREE.Vector3(1, 1, 1));
    parts.push({ geometry: new THREE.CylinderGeometry(size * 0.8, size, 0.034, 6), matrix: m, color: plate, shade: [0.94, 1.08] });
  };
  tile(0, 0, 0.1);
  for (let i = 0; i < 6; i += 1) tile((i / 6) * TAU + 0.52, 0.72, 0.095);
  for (let i = 0; i < 10; i += 1) tile((i / 10) * TAU + 0.3, 1.24, 0.068);
  body.add(solid(parts));

  const leg = (x, z) => {
    const g = joint([x, 0.19, z], [
      ...limb([0, 0, 0], [0, -0.115, 0], 0.074, 0.066, skin),
      lump([0.078, 0.05, 0.088], [0, -0.142, 0.014], dark, [0.92, 1.12]),
      ...[-1, 0, 1].map((k) => lump([0.013, 0.013, 0.013], [k * 0.034, -0.16, 0.092 - Math.abs(k) * 0.008], '#fff3da', [1, 1], {}, 8, 6)),
    ]);
    return g;
  };
  const legs = [leg(-0.2, 0.22), leg(0.2, 0.22), leg(-0.2, -0.22), leg(0.2, -0.22)];
  const tail = joint([0, 0.19, -0.35], [{ geometry: new THREE.ConeGeometry(0.036, 0.12, 10), matrix: place(0, 0, -0.04, { rx: -HALF - 0.3 }), color: skin, shade: [0.9, 1.04] }]);

  // His neck reaches out and up; his head turns at the end of it.
  const neck = joint([0, 0.235, 0.27], [...limb([0, 0, 0], [0, 0.125, 0.165], 0.078, 0.068, skin)]);
  const head = joint([0, 0.15, 0.19], [
    lump([0.142, 0.135, 0.15], [0, 0.05, 0.03], skin, [0.9, 1.06], {}, 24, 18),
    lump([0.108, 0.075, 0.085], [0, 0.0, 0.115], '#a9d884', [0.94, 1.04], {}, 18, 12),
    ...[-1, 1].map((s) => lump([0.007, 0.007, 0.006], [s * 0.022, 0.032, 0.196], '#4c7a36', [1, 1], {}, 8, 6)),
    ...[-1, 1].map((s) => lump([0.027, 0.02, 0.011], [s * 0.112, 0.008, 0.118], '#ff9d92', [1, 1], { ry: s * 0.75 }, 12, 8)),
  ]);
  const eyes = [-1, 1].map((s) => eye([s * 0.067, 0.088, 0.147], s, 0.92, dark));
  const lips = mouth([0, -0.018, 0.199], 0.058, '#3f5a2c');
  head.add(...eyes.map((e) => e.g), lips.g);
  neck.add(head);

  // The medal: a red ribbon round his neck and a gold disc.
  const medal = joint([0, 0.062, 0.082], [
    { geometry: new THREE.TorusGeometry(0.082, 0.016, 8, 28), matrix: place(0, 0, 0, { rx: -0.65 }), color: '#e8453c' },
    { geometry: new THREE.CylinderGeometry(0.064, 0.064, 0.018, 26), matrix: place(0, -0.118, 0.082, { rx: HALF - 0.12 }), color: '#f2a200', shade: [0.96, 1.05] },
    { geometry: new THREE.CylinderGeometry(0.042, 0.042, 0.024, 26), matrix: place(0, -0.118, 0.084, { rx: HALF - 0.12 }), color: '#ffcf3d', shade: [1, 1] },
  ]);
  neck.add(medal);
  body.add(...legs, tail, neck);
  root.add(body);
  return { root, body, legs, tail, neck, head, medal, eyes, mouth: lips, browY: 0.072, browSize: 0.5 };
}

/* ------------------------------------------------------------- the bird -- */

function bird() {
  const blue = '#4b9fe0', deep = '#2f7fc4';
  const root = new THREE.Group();
  const body = joint([0, 0.1, 0], [
    lump([0.095, 0.095, 0.115], [0, 0, 0], blue, [0.86, 1.06]),
    lump([0.07, 0.07, 0.06], [0, -0.012, 0.065], '#ffe9a8', [0.95, 1.03]),
    lump([0.035, 0.014, 0.075], [0, 0.0, -0.145], deep, [1, 1], { rx: 0.35 }),
    ...[-1, 1].map((s) => ({ geometry: new THREE.CylinderGeometry(0.007, 0.007, 0.05, 6), matrix: place(s * 0.032, -0.09, 0.01), color: '#f0932b' })),
    ...[-1, 1].map((s) => lump([0.018, 0.007, 0.028], [s * 0.032, -0.113, 0.02], '#f0932b', [1, 1], {}, 8, 6)),
  ]);
  const head = joint([0, 0.1, 0.045], [
    lump([0.085, 0.08, 0.08], [0, 0.03, 0], blue, [0.9, 1.06], {}, 18, 14),
    { geometry: new THREE.ConeGeometry(0.02, 0.05, 10), matrix: place(0, 0.018, 0.092, { rx: HALF }), color: '#f7a72c' },
    ...[-1, 0, 1].map((k) => ({ geometry: new THREE.ConeGeometry(0.011, 0.05, 6), matrix: place(k * 0.014, 0.12, -0.01, { rz: -k * 0.4 }), color: deep })),
  ]);
  const eyes = [-1, 1].map((s) => eye([s * 0.04, 0.045, 0.066], s, 0.52, deep));
  head.add(...eyes.map((e) => e.g));
  const wings = [-1, 1].map((s) => joint([s * 0.082, 0.03, 0], [lump([0.018, 0.08, 0.075], [s * 0.012, -0.055, -0.02], deep, [0.9, 1.1])]));
  const leaf = joint([0, 0.012, 0.135], [lump([0.06, 0.03, 0.008], [0.02, -0.012, 0], '#5fb14a', [1, 1])]);
  head.add(leaf);
  body.add(head, ...wings);
  root.add(body);
  return { root, body, head, wings, eyes, leaf };
}

/* ------------------------------------------------------------- the score -- */

/**
 * What every part of the play is doing, second by second. `to(name, from,
 * until, value)` says a thing changes to a value between two moments of the
 * step being written; it starts from whatever it was, in this step or the one
 * before. `get` reads it back.
 */
class Score {
  constructor(lengths, rest) {
    this.lengths = lengths;
    this.rest = rest;
    this.parts = lengths.map(() => ({}));
    this.opens = lengths.map(() => ({}));
    this.dust = lengths.map(() => []);
    this.n = 0;
  }
  step(n) {
    const before = this.n;
    this.n = n;
    this.opens[n] = Object.fromEntries(Object.keys(this.rest).map((k) => [k, n === 0 ? this.rest[k] : this.get(before, k, this.lengths[before])]));
  }
  get(n, name, t) {
    const list = this.parts[n][name];
    let v = this.opens[n][name] ?? this.rest[name];
    if (!list) return v;
    for (const one of list) {
      if (t < one[0]) break;
      const k = one[1] > one[0] ? clamp01((t - one[0]) / (one[1] - one[0])) : 1;
      v = one[2] + (one[3] - one[2]) * one[4](k);
    }
    return v;
  }
  to(name, from, until, value, ease = smooth) {
    if (!(name in this.rest)) throw new Error(`no such part: ${name}`);
    const list = (this.parts[this.n][name] ??= []);
    if (list.length && from < list[list.length - 1][0]) throw new Error(`${name} is written out of order in step ${this.n + 1}, second ${from}`);
    list.push([from, until, this.get(this.n, name, from), value, ease]);
    return this;
  }
  /** Several parts of one player at once. */
  all(who, from, until, values, ease) { for (const [k, v] of Object.entries(values)) this.to(`${who}.${k}`, from, until, v, ease); return this; }
  /** A hop: up and down again on `y`. */
  hop(who, from, long, high) {
    const y = this.get(this.n, `${who}.y`, from);
    this.to(`${who}.y`, from, from + long / 2, y + high, (k) => 1 - (1 - k) * (1 - k));
    this.to(`${who}.y`, from + long / 2, from + long, y, (k) => k * k);
    return this;
  }
}
const even = (k) => k;
const off = (k) => 1 - (1 - k) * (1 - k);
const away = (k) => k * k;

const REST = {
  // The hare. x y z, turned, size; run (0 standing, 1 on four feet), lie (on his back), lean (forward), roll;
  // look nod tilt: his head; ears (1 up, 0 easy, -1 back or low), point (one ear held out); arms: up and out;
  // shut glad open wide brow: his face; wave; laugh; spin: his feet going round on the spot.
  'h.x': 2.6, 'h.y': TOP, 'h.z': -2.5, 'h.yaw': -90, 'h.s': TALK.h, 'h.run': 0, 'h.lie': 0, 'h.lean': 0, 'h.roll': 0,
  'h.look': 0, 'h.nod': 0, 'h.tilt': 0, 'h.ears': 1, 'h.point': 0, 'h.aL': 0, 'h.aR': 0, 'h.oL': 10, 'h.oR': 10,
  'h.shut': 0, 'h.glad': 0, 'h.open': 0, 'h.wide': 1, 'h.brow': 0.2, 'h.wave': 0, 'h.laugh': 0, 'h.talk': 0, 'h.reach': 0,
  // The tortoise. paw: how high his near front foot is; reach: his neck.
  't.x': -2.15, 't.y': TOP, 't.z': -2.2, 't.yaw': 62, 't.s': TALK.t, 't.look': -28, 't.nod': 0, 't.tilt': 0, 't.paw': 0, 't.wave': 0,
  't.shut': 0, 't.glad': 0, 't.open': 0, 't.wide': 1, 't.brow': 0, 't.talk': 0, 't.lid': 0, 't.reach': 0,
  // The friends.
  's.x': 2.74, 's.y': TOP + BANK.high - 0.02, 's.z': BANK.z + 0.02, 's.yaw': -28, 's.s': 0, 's.cheer': 0, 's.look': 0,
  'd.x': 3.32, 'd.y': TOP + BANK.high - 0.02, 'd.z': BANK.z + 0.02, 'd.yaw': -32, 'd.s': 0, 'd.cheer': 0, 'd.look': 0,
  'b.x': 3.0, 'b.y': 2.3, 'b.z': -3.3, 'b.yaw': -60, 'b.s': 0, 'b.fly': 1, 'b.wing': 0, 'b.cheer': 0,
  // Things: the posts, the ribbon (0 whole, 1 hanging), the leaf (0 in the beak, 1 on the grass), z z z, the block, the medal, petals (their seconds).
  start: 0, finish: 0, ribbon: 0, leaf: 0, leafOn: 0, zzz: 0, block: 0, medal: 0, petals: 0, petalOn: 0,
};

/** Write the whole play for one voice. `W` is the second of each spoken word, by step. */
function write(lengths, W) {
  const S = new Score(lengths, REST);
  const puff = (t, x, z, r = 0.09, y = TOP) => S.dust[S.n].push([t, x, y, z, r]);
  /** Dust all along a run of the hare's between two moments. */
  const trail = (from, until, every = 0.09) => { for (let t = from; t < until; t += every) puff(t, S.get(S.n, 'h.x', t), S.get(S.n, 'h.z', t), 0.1); };
  const talk = (who, from, until) => { S.to(`${who}.talk`, from, from + 0.1, 1); S.to(`${who}.talk`, until, until + 0.1, 0); };
  let w;

  /* 1. Hello: they come in from the two sides and wave. */
  S.step(0); w = W[0];
  S.to('h.x', 0, 1.3, TALK.hx, off); S.to('h.z', 0, 1.3, TALK.z, off);
  for (const t of [0.0, 0.42, 0.84]) S.hop('h', t, 0.4, 0.13);
  S.all('h', 1.15, 1.6, { yaw: -14 }); S.all('h', 1.4, 1.8, { oL: 122, wave: 1, open: 0.6 });
  S.to('t.x', 0, 3.4, TALK.tx, even); S.to('t.z', 0, 3.4, TALK.z, even);
  S.all('t', 3.2, 3.8, { yaw: 48, look: -34 }); S.all('t', 1.0, 1.4, { open: 0.45 });
  S.all('t', 3.6, 4.0, { paw: 1, wave: 1 });
  S.all('h', w.hare - 0.5, w.hare - 0.1, { oL: 10, wave: 0, open: 0.2 });
  S.hop('h', w.hare, 0.45, 0.16);
  S.all('t', w.tort + 0.1, w.tort + 0.4, { nod: 14, glad: 1 }); S.to('t.nod', w.tort + 0.6, w.tort + 1.0, 0); S.to('t.glad', w.tort + 1.5, w.tort + 1.6, 0);
  S.all('h', 6.9, 7.3, { oL: 122, wave: 1, open: 0.6 }); S.all('h', 8.4, 8.8, { oL: 10, wave: 0, open: 0 });
  S.all('t', 8.2, 8.7, { paw: 0, wave: 0, open: 0 });

  /* 2. The hare: he stands forward; runs to the right end and back in a blur; laughs at the tortoise, who only blinks. */
  S.step(1); w = W[1];
  S.all('h', w.hare - 0.45, w.hare + 0.05, { x: 0.5, z: -1.85, yaw: 0 }); S.hop('h', w.hare - 0.4, 0.4, 0.12);
  S.all('h', w.hare + 0.05, w.hare + 0.35, { oL: 48, oR: 48, aL: 24, aR: 24, lean: -7, brow: 0.8, nod: -4 });
  const go = w.run, back = w.laugh - 0.35, far = go + (back - go) * 0.46;
  S.all('h', go - 0.22, go, { yaw: 90, run: 1, oL: 10, oR: 10, aL: 0, aR: 0, lean: 0, nod: 0, ears: -1 });
  S.all('h', go, far, { x: 2.6, z: -2.65 }, away); S.all('h', far, far + 0.14, { yaw: -90 });
  S.all('h', far + 0.05, back, { x: 0.5, z: -1.9 }, off);
  trail(go, back);
  S.all('h', back - 0.05, back + 0.2, { run: 0, yaw: -34, ears: 0.6 });
  S.all('h', w.laugh - 0.1, w.laugh + 0.2, { laugh: 1, glad: 1, open: 1, aL: 62, aR: 62, oL: -34, oR: -34, lean: 9, point: 1, look: -10 });
  S.to('t.look', go - 0.1, go + 0.3, 8); S.to('t.look', back, back + 0.5, -4);
  S.all('h', w.slow - 0.35, w.slow, { laugh: 0, glad: 0, open: 0.3, lean: 12, aL: 0, oL: 10 });
  talk('h', w.slow, w.slowEnd);
  S.all('h', w.slowEnd + 0.1, w.slowEnd + 0.4, { laugh: 1, glad: 1, open: 0.9, aL: 62, oL: -34, lean: 6 });
  S.all('h', 9.3, 9.9, { laugh: 0, glad: 0, open: 0, aL: 0, aR: 0, oL: 10, oR: 10, lean: 0, point: 0, look: 0, ears: 1 });
  // The tortoise turns his eyes to the child and blinks, slowly, twice: he does not mind.
  S.to('t.look', w.slow, w.slow + 0.4, -34);
  for (const t of [w.slowEnd, w.slowEnd + 1.1]) { S.to('t.lid', t, t + 0.22, 1); S.to('t.lid', t + 0.34, t + 0.56, 0); }

  /* 3. The tortoise: three slow steps; "let us have a race!"; the posts pop up; they go to the line. */
  S.step(2); w = W[2];
  S.all('h', 0, 0.8, { x: 0.5, z: -2.1, yaw: -40 });
  S.all('t', 0, 0.5, { yaw: 78, look: -52 });
  w.beats.forEach((t, i) => { S.to('t.x', t, t + 0.55, TALK.tx + 0.17 * (i + 1)); });
  S.to('t.nod', w.race - 0.6, w.race - 0.1, -16); S.to('t.paw', w.race - 0.15, w.race + 0.25, 1);
  S.to('t.look', w.race - 0.6, w.race - 0.1, -30);
  talk('t', w.race, w.raceEnd);
  S.to('start', w.track, w.track + 0.45, 1); S.to('finish', w.track + 0.25, w.track + 0.7, 1);
  S.all('h', w.track - 0.1, w.track + 0.2, { yaw: 40, open: 0.55, look: 10, brow: 1 }); S.hop('h', w.track + 0.2, 0.4, 0.12);
  // To the line: the tortoise round to it; the hare waits for him on the right, then comes up behind in five hops, so neither hides the other; they are a little smaller as they are further off.
  const off3 = w.raceEnd + 0.35, there = lengths[2] - 1.0;
  S.to('t.paw', off3 - 0.2, off3 + 0.2, 0); S.all('t', off3, off3 + 0.8, { yaw: -60, look: 30, nod: 0 });
  S.all('t', off3 + 0.3, there, { x: T_START, z: TLANE, s: RACE.t }, even);
  S.all('t', there - 2.9, there - 1.2, { yaw: 90, look: -46 });
  S.all('h', off3 + 0.3, off3 + 0.7, { yaw: -50, look: 0, open: 0.1 });
  S.hop('h', off3 + 1.5, 0.4, 0.09); S.hop('h', off3 + 1.95, 0.4, 0.09);
  S.to('h.yaw', there - 3.0, there - 2.7, -90);
  S.all('h', there - 2.7, there - 0.1, { x: H_START, z: HLANE, s: RACE.h }, even);
  for (let k = 0; k < 5; k += 1) S.hop('h', there - 2.7 + k * 0.52, 0.5, 0.15);
  S.all('h', there - 0.05, there + 0.4, { yaw: 62, look: -22, open: 0 });
  // The friends come to watch, by the finish; the bird to the start post, when the hare has gone by it.
  S.all('s', w.track + 1.2, w.track + 1.6, { s: 0.74 }); S.hop('s', w.track + 1.3, 0.4, 0.14);
  S.all('d', w.track + 1.5, w.track + 1.9, { s: 0.92 }); S.hop('d', w.track + 1.6, 0.4, 0.12);
  S.to('b.s', there - 2.2, there - 2.0, 1.3);
  S.all('b', there - 2.2, there + 0.2, { x: START, y: TOP + 0.84, z: -3.12, yaw: 40 }); S.to('b.fly', there + 0.1, there + 0.35, 0);

  /* 4. Ready, steady, go: the bird beats once at each; the leaf drops; both set off; the hare is far ahead. */
  S.step(3); w = W[3];
  S.to('leafOn', 0, 0.01, 1);
  w.flaps.forEach((t) => { S.to('b.wing', t - 0.12, t + 0.06, 1); S.to('b.wing', t + 0.08, t + 0.3, 0); });
  S.to('b.wing', w.go - 0.12, w.go + 0.06, 1); S.to('b.wing', w.go + 0.12, w.go + 0.4, 0);
  S.to('leaf', w.go, w.go + 1.5, 1, even);
  S.all('h', w.flaps[1] - 0.15, w.flaps[1] + 0.2, { yaw: 90, run: 0.45, look: -16, ears: 0, brow: 0.8 });
  S.to('t.nod', w.flaps[1] - 0.1, w.flaps[1] + 0.3, 8);
  S.to('t.nod', w.began, w.began + 0.5, 0);
  S.to('t.x', w.began, lengths[3], T_START + FEW, even);
  S.all('h', w.began - 0.1, w.began + 0.15, { run: 1, ears: -1, look: -10 });
  S.to('h.x', w.began, w.ran, -0.95, even);
  S.to('h.x', w.ran, w.far + 0.75, 0.66, smooth);
  trail(w.began, w.far + 0.7, 0.1);
  S.all('h', w.far + 0.7, w.far + 1.1, { run: 0, ears: 1, yaw: 40, look: -18, open: 0.5 });
  S.all('h', w.far + 1.2, w.far + 1.6, { aL: 24, aR: 24, oL: 48, oR: 48, lean: -7, brow: 0.8 });
  // When all is quiet the bird flies over to the finish.
  S.to('b.fly', 7.1, 7.3, 1); S.all('b', 7.2, 9.1, { x: FINISH, y: TOP + 0.66, z: -3.12, yaw: -40 }); S.to('b.fly', 9.0, 9.25, 0);
  S.to('leafOn', 8.6, 9.2, 0);

  /* 5. Far behind; a nap; he lies down under the tree; asleep. The tortoise goes on, step by step. */
  S.step(4); w = W[4];
  const pass = W[5].past, slowly = (NAP.middle - (T_START + FEW)) / (lengths[4] + pass);
  S.to('t.x', 0, lengths[4], T_START + FEW + slowly * lengths[4], even);
  S.to('t.look', 3, 4, -40);
  S.all('h', w.far - 0.4, w.far, { yaw: -52, look: -8, lean: 6, aL: 0, oL: 10, oR: 10, aR: 118, open: 0.15 });
  S.all('h', w.nap - 0.45, w.nap - 0.1, { yaw: -12, look: 0, lean: 0, aL: 62, aR: 62, oL: 58, oR: 58, tilt: 12 });
  talk('h', w.nap - 0.5, w.nap + 0.1);
  S.all('h', w.nap + 0.2, w.nap + 0.55, { aL: 20, aR: 20, oL: 150, oR: 150, open: 1.25, shut: 1, tilt: 0, nod: -14, ears: 0 });
  S.all('h', w.lay - 0.65, w.lay - 0.4, { aL: 0, aR: 0, oL: 10, oR: 10, open: 0, shut: 0.32, nod: 0, yaw: -84 });
  S.to('h.x', w.lay - 0.5, w.lay + 0.2, NAP.hip, even); S.to('h.z', w.lay - 0.3, w.lay + 0.15, NAP.z, even);
  S.to('h.y', w.lay - 0.45, w.lay + 0.05, TOP + MOUND.high + 0.12, off); S.to('h.y', w.lay + 0.05, w.lay + 0.25, TOP + MOUND.high - 0.03, away);
  S.all('h', w.lay + 0.2, w.lay + 1.0, { lie: 1, look: 44, ears: -0.5, aL: 66, aR: 66, oL: -30, oR: -30, tilt: 0, yaw: -78 });
  S.to('h.s', w.lay + 0.1, w.lay + 1.0, NAP.s);
  S.to('h.shut', w.asleep - 0.1, w.asleep + 0.3, 1);
  S.to('zzz', w.asleep + 0.3, w.asleep + 0.9, 1);

  /* 6. He does not stop: past the sleeping hare, and ahead. */
  S.step(5); w = W[5];
  const quick = (T_BREAK - NAP.middle) / (lengths[5] - w.past + W[6].reach);
  S.to('t.x', 0, w.past, NAP.middle, even);
  S.to('t.x', w.past, lengths[5], NAP.middle + quick * (lengths[5] - w.past), even);
  S.to('t.look', w.past - 2.4, w.past - 1.8, -14); S.to('t.nod', w.past - 2.4, w.past - 1.8, -14); S.to('t.nod', w.past - 1.0, w.past - 0.3, 0); S.to('t.look', w.past - 1.0, w.past - 0.3, -48);
  S.to('t.open', w.past + 1.4, w.past + 1.8, 0.45);

  /* 7. On and on, and his chest breaks the ribbon. */
  S.step(6); w = W[6];
  S.to('t.x', 0, w.reach, T_BREAK, even);
  S.to('t.x', w.reach, lengths[6] - 0.2, T_OVER, even);
  S.to('t.look', 0.1, 0.8, -52);
  for (const who of ['s', 'd', 'b']) S.to(`${who}.cheer`, 0.4, 1.0, 0.55);
  S.to('ribbon', w.reach, w.reach + 2.6, 1, even);
  for (const who of ['s', 'd', 'b']) S.to(`${who}.cheer`, w.reach, w.reach + 0.3, 1);
  S.all('t', w.reach + 0.1, w.reach + 0.5, { glad: 1, open: 0.8, nod: -10 }); S.to('t.look', w.reach + 0.2, w.reach + 0.9, -74);
  S.all('t', w.reach + 3.2, w.reach + 3.6, { glad: 0, open: 0.4, nod: 0 });
  for (const who of ['s', 'd', 'b']) S.to(`${who}.cheer`, 10.6, 11.6, 0.2);

  /* 8. The hare wakes, sees, runs as fast as he can: too late. Then all come to the front. */
  S.step(7); w = W[7];
  for (const who of ['s', 'd', 'b']) S.to(`${who}.cheer`, 0, 0.5, 0);
  S.to('zzz', w.woke - 0.05, w.woke + 0.12, 1.7, off); S.to('zzz', w.woke + 0.12, w.woke + 0.17, 0);
  S.all('h', w.woke, w.woke + 0.14, { shut: 0, wide: 1.25, ears: -0.6, brow: 1 });
  S.all('h', w.woke + 0.1, w.woke + 0.5, { lie: 0, run: 0.5, look: -30, aL: 0, aR: 0, oL: 30, oR: 30, open: 0.6 });
  S.to('h.s', w.woke + 0.05, w.woke + 0.45, RACE.h);   // (his own size again before he stands, or his ears reach the word)
  S.to('h.look', w.woke + 0.52, w.ran - 0.15, 62);
  S.to('h.yaw', w.ran - 0.4, w.ran - 0.05, 90); S.to('h.look', w.ran - 0.14, w.ran, 0);
  S.to('h.y', w.ran - 0.35, w.ran - 0.2, TOP + MOUND.high + 0.04, off); S.to('h.y', w.ran - 0.2, w.ran + 0.06, TOP, away);
  S.to('h.z', w.ran - 0.35, w.ran - 0.05, HLANE);
  S.all('h', w.ran - 0.42, w.ran - 0.22, { run: 1, ears: -1 });
  S.all('h', w.ran - 0.1, w.ran + 0.1, { oL: 10, oR: 10, open: 0.3, look: -14 });
  // His feet spin before they bite; then he is off.
  for (let t = w.ran; t < w.ran + 0.5; t += 0.07) puff(t, NAP.hip - 0.2, HLANE, 0.11);
  S.to('h.x', w.ran + 0.4, w.late - 0.25, 0.58, away);
  trail(w.ran + 0.5, w.late + 0.2, 0.07);
  S.all('h', w.late - 0.25, w.late, { run: 0, lean: -20, aL: 70, aR: 70, oL: 26, oR: 26, wide: 1.25, open: 0.9 });
  S.to('h.x', w.late - 0.25, w.late + 0.35, 0.76, off);
  S.all('h', w.late + 0.5, w.late + 0.9, { lean: 6, aL: 0, aR: 0, oL: 8, oR: 8, open: 0.25, ears: -0.7, brow: -0.8, wide: 1.05, yaw: 60, look: 0 });
  S.all('t', w.late, w.late + 0.6, { look: -84, open: 0.5 });
  const go8 = Math.max(w.late + 2.3, 6.4), end8 = lengths[7] - 0.9;
  S.all('t', go8, go8 + 1.0, { yaw: -58, look: 30 });
  S.all('t', go8 + 0.5, end8, { x: BLOCK.x, z: BLOCK.z, s: TALK.t }, even);
  S.all('t', end8 - 0.2, end8 + 0.7, { yaw: -34, look: 14, open: 0.2 });
  S.all('h', go8 + 0.2, go8 + 0.8, { yaw: -70, look: 20, open: 0 });
  S.all('h', go8 + 0.8, end8, { x: -0.62, z: -2.05, s: TALK.h }, even);
  for (let t = go8 + 0.8, n = Math.round((end8 - go8 - 0.8) / 0.62), k = 0; k < n; k += 1) S.hop('h', t + (k * (end8 - go8 - 0.8)) / n, ((end8 - go8 - 0.8) / n) * 0.94, 0.09);
  S.all('h', end8, end8 + 0.5, { yaw: 38, look: 8, lean: 0 });
  // The friends jump down off their bank, and come round to the front.
  for (const [who, t, x, to] of [['s', go8 + 0.5, 2.5, { x: 1.4, z: -2.0, yaw: -26, s: 0.8 }], ['d', go8 + 0.8, 3.1, { x: 2.05, z: -2.5, s: 1.0 }]]) {
    S.to(`${who}.y`, t, t + 0.22, TOP + BANK.high + 0.14, off); S.to(`${who}.y`, t + 0.22, t + 0.55, TOP, away);
    S.all(who, t, t + 0.55, { x, z: -3.1 }, even);
    S.all(who, t + 0.6, end8, to, even);
    for (let k = t + 0.6; k < end8 - 0.4; k += 0.5) S.hop(who, k, 0.46, 0.11);
  }
  S.to('b.fly', go8 + 0.4, go8 + 0.6, 1); S.all('b', go8 + 0.6, end8, { x: -1.75, y: TOP, z: -2.5, yaw: 34 }); S.to('b.fly', end8, end8 + 0.2, 0);

  /* 9. The winner: up on the block with a medal; everyone jumps and claps; petals fall. */
  S.step(8); w = W[8];
  S.to('block', w.won - 0.35, w.won + 0.1, 1); S.to('t.y', w.won - 0.35, w.won + 0.1, TOP + BLOCK.high);
  S.to('medal', w.won + 0.15, w.won + 0.5, 1);
  S.all('t', w.won, w.won + 0.4, { nod: -10, glad: 1, open: 0.7 });
  S.all('h', w.won + 0.2, w.won + 0.8, { brow: 0, ears: 0.2, look: 14 });
  for (const who of ['s', 'd', 'b']) S.to(`${who}.cheer`, w.cheer - 0.35, w.cheer, 1);
  S.to('petalOn', w.cheer - 0.1, w.cheer, 1); S.to('petals', w.cheer - 0.1, w.cheer + 19.9, 20, even);
  S.all('t', w.cheer + 1.6, w.cheer + 2, { paw: 1, wave: 1, glad: 0, nod: 0 });
  for (const who of ['s', 'd', 'b']) S.to(`${who}.cheer`, 8.2, 8.8, 0.15);
  S.all('t', 8.2, 8.7, { paw: 0, wave: 0, open: 0.2 });

  /* 10. Slow and steady; do not show off: ears low, a shy smile, a shake of the foot; friends, and they wave. */
  S.step(9); w = W[9];
  S.to('petalOn', 0, 1.2, 0); for (const who of ['s', 'd', 'b']) S.to(`${who}.cheer`, 0, 0.5, 0);
  S.all('t', w.slow, w.slow + 0.5, { yaw: -26, look: 16, open: 0, nod: 0 });
  S.to('t.lid', w.slow + 0.9, w.slow + 1.15, 1); S.to('t.lid', w.slow + 1.3, w.slow + 1.55, 0);
  S.all('h', w.show - 0.5, w.show - 0.05, { x: -0.24, z: -1.9, yaw: 74, lean: -9, look: -26, ears: -0.8, nod: 14, brow: -0.5 }); S.hop('h', w.show - 0.5, 0.4, 0.08);
  S.all('t', w.show - 0.4, w.show + 0.1, { x: 0.76, yaw: -86, look: 42, paw: 0.8, reach: 1 });
  S.all('h', w.show, w.show + 0.35, { aL: 70, oL: 2, tilt: 8, reach: 1 });
    S.all('h', w.never - 0.1, w.never + 0.25, { ears: 1, nod: 0, tilt: 0, brow: 0.3, open: 0.55, yaw: 12, look: 0, lean: 0, x: -0.46, z: -1.95, reach: 0 });
  S.all('t', w.never - 0.1, w.never + 0.4, { x: BLOCK.x, reach: 0, yaw: -22, look: 12, paw: 1, wave: 1, glad: 0, open: 0.6 });
  S.all('h', w.never + 0.1, w.never + 0.5, { aL: 0, oL: 122, wave: 1 });
  for (const who of ['s', 'd', 'b']) S.to(`${who}.cheer`, w.never + 0.4, w.never + 0.9, 0.6);
  return S;
}

/* ---------------------------------------------------------- small things -- */

/** One written z, in the ink of the words. */
function zed() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.strokeStyle = '#4a63b8'; ctx.lineWidth = 20; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(32, 30); ctx.lineTo(96, 30); ctx.lineTo(32, 98); ctx.lineTo(96, 98); ctx.stroke();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/** Which language the class hears: the folder of the clip that is playing, or the page's own. */
function spoken(known) {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  return known[lang] ? lang : 'en';
}

const pop = (t, at) => { const u = clamp01((t - at) / 0.4); return u <= 0 ? 0 : smooth(u) * (1 + 0.2 * Math.sin(Math.PI * u)); };
/** A slow blink now and then, each player at their own moments. */
const blinkAt = (T, every, shift) => { const u = (T + shift) % every; return u < 0.16 ? Math.sin((Math.PI * u) / 0.16) : 0; };

/* -------------------------------------------------------------- the play -- */

AFRAME.registerComponent('racestory', {
  schema: {
    /** How long each step is, in seconds. */
    lengths: { type: 'string', default: '[]' },
    /** The second of each spoken word, by language and step: { en: [{…}, …], … }. */
    times: { type: 'string', default: '{}' },
    /** The words written up: for each step, the ids of its letters and its Hindi. They come at `word` in `times`. */
    words: { type: 'string', default: '[]' },
  },

  init() {
    this.lengths = JSON.parse(this.data.lengths);
    this.times = JSON.parse(this.data.times);
    this.words = JSON.parse(this.data.words);
    this.scores = Object.fromEntries(Object.entries(this.times).map(([lang, W]) => [lang, write(this.lengths, W)]));
    const root = new THREE.Group();

    this.hare = hare(); this.tort = tortoise();
    this.squirrel = squirrel(); this.deer = littleDeer(); this.bird = bird();
    root.add(this.hare.root, this.tort.root, this.squirrel.root, this.deer.root, this.bird.root);

    // The start post: one small post with a green flag. The finish: a post on each side of the track, a white line, a ribbon.
    const post = (x, z, high, color) => [
      { geometry: new THREE.CylinderGeometry(0.022, 0.026, high, 12), matrix: place(x, high / 2, z), color: '#fff6e6', shade: [0.88, 1.03] },
      ...[0.22, 0.52, 0.82].map((k) => ({ geometry: new THREE.CylinderGeometry(0.0265, 0.0275, high * 0.13, 12), matrix: place(x, high * k, z), color })),
      lump([0.042, 0.042, 0.042], [x, high + 0.02, z], color),
    ];
    const across = (x) => ({ geometry: new THREE.BoxGeometry(0.05, 0.012, TRACK.near - TRACK.far), matrix: place(x, 0.0045, (TRACK.near + TRACK.far) / 2), color: '#ffffff' });
    this.start = joint([0, TOP, 0], [...post(START, -3.12, 0.8, '#4bab54'), across(START)]);
    const POSTS = [-2.12, -3.12];
    this.finish = joint([0, TOP, 0], [...post(FINISH, POSTS[1], 0.62, '#e8453c'), across(FINISH)]);
    // The near post is light: when the ribbon breaks it tips over with it, so it never stands in front of the winner.
    this.peg = joint([FINISH, 0, POSTS[0]], post(0, 0, 0.3, '#e8453c'));
    this.finish.add(this.peg);
    root.add(this.start, this.finish);
    this.posts = POSTS;
    // The ribbon: two halves, one tied to each post.
    this.halves = POSTS.map(() => {
      const g = new THREE.PlaneGeometry(1, 1, 14, 1);
      const mesh = quiet(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#ffb400', emissive: '#ff9a00', emissiveIntensity: 0.35, roughness: 0.8, side: THREE.DoubleSide })));
      mesh.frustumCulled = false;
      this.finish.add(mesh);
      return mesh;
    });

    // Dust, and the pale lines of a very fast runner.
    this.puffs = Array.from({ length: 22 }, () => { const m = solid([lump([1, 0.8, 1], [0, 0, 0], '#fbe6cd', [0.88, 1.04], {}, 12, 8)], false); quiet(m); root.add(m); return m; });
    const dash = new THREE.BufferGeometry();
    dash.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.5, 0, 0, -0.5, 0, -1, 0, 0], 3));
    this.dashes = [0.17, 0.3, 0.42, 0.55].map((y, i) => {
      const m = quiet(new THREE.Mesh(dash, new THREE.MeshBasicMaterial({ color: '#8f97bb', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })));
      m.userData.y = y; m.userData.k = [0.8, 1.1, 1, 0.7][i];
      root.add(m);
      return m;
    });

    this.leaf = solid([lump([0.075, 0.008, 0.04], [0, 0, 0], '#5fb14a', [1, 1])]);
    root.add(this.leaf);
    const map = zed();
    this.zeds = [0, 1, 2].map(() => { const s = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }))); root.add(s); return s; });

    this.block = joint([BLOCK.x, TOP, BLOCK.z], [
      { geometry: new THREE.CylinderGeometry(0.58, 0.62, BLOCK.high, 40), matrix: place(0, BLOCK.high / 2, 0, { sz: 0.72 }), color: '#e4604c', shade: [0.88, 1.03] },
      { geometry: new THREE.CylinderGeometry(0.595, 0.595, 0.03, 40), matrix: place(0, BLOCK.high - 0.018, 0, { sz: 0.72 }), color: '#ffe9bf' },
    ]);
    root.add(this.block);

    const random = seeded(11), hues = ['#ff9db5', '#ffd24a', '#8fd0ff', '#ffffff', '#c3a2f0', '#9bdc7c'];
    this.petals = Array.from({ length: 34 }, (_, i) => {
      const m = quiet(solid([lump([0.03, 0.006, 0.022], [0, 0, 0], hues[i % hues.length], [1, 1], {}, 10, 6)], false));
      m.userData = { ...m.userData, x: -2 + 4.2 * random(), z: -3.1 + 1.0 * random(), late: random() * 3.2, fall: 0.55 + random() * 0.3, turn: random() * TAU };
      root.add(m);
      return m;
    });

    this.el.setObject3D('mesh', root);
    this.tick();
  },

  tick() {
    if (!this.hare) return;
    for (let o = this.el.object3D; o; o = o.parent) if (!o.visible) return;
    const lang = spoken(this.times), S = this.scores[lang];
    const n = Math.min(Math.max(stepNumber() - 1, 0), this.lengths.length - 1);
    const t = stepSeconds(), T = lessonSeconds();
    const v = (name) => S.get(n, name, t);
    const of = (who, names) => Object.fromEntries(names.map((k) => [k, v(`${who}.${k}`)]));
    const rate = (name) => (S.get(n, name, t + 0.03) - S.get(n, name, t - 0.03)) / 0.06;

    /* The hare. */
    const h = of('h', ['x', 'y', 'z', 'yaw', 's', 'run', 'lie', 'lean', 'roll', 'look', 'nod', 'tilt', 'ears', 'point', 'aL', 'aR', 'oL', 'oR', 'shut', 'glad', 'open', 'wide', 'brow', 'wave', 'laugh', 'talk', 'reach']);
    const speed = Math.hypot(rate('h.x'), rate('h.z'));
    h.beat = t * 21;
    h.bob = h.laugh * 0.018 * Math.abs(Math.sin(t * 13)) + 0.004 * Math.sin(T * 2.4);
    h.lean += h.laugh * 5 * Math.sin(t * 13);
    if (h.reach > 0) h.aL += h.reach * 9 * Math.sin(t * 8);
    if (h.wave > 0) h.oL += h.wave * 16 * Math.sin(t * 9);
    if (h.talk > 0) h.open = Math.max(h.open, h.talk * (0.35 + 0.4 * Math.abs(Math.sin(t * 11))));
    pose(this.hare, h);
    this.hare.arms[0].scale.y = 1 + 0.7 * h.reach;
    const breath = h.lie * 0.05 * Math.sin(T * 2.2);
    this.hare.torso.scale.set(1 + breath, 1, 1 + breath * 1.4);
    // Very fast, he is drawn out long.
    this.hare.root.scale.z = h.s * (1 + 0.16 * h.run * clamp01(speed / 2));
    face(this.hare, { shut: h.shut, glad: h.glad, open: h.open, wide: h.wide, brow: h.brow, blink: blinkAt(T, 3.9, 1.1) });
    for (const e of this.hare.eyes) e.asleep.scale.setScalar(1 + 0.3 * h.lie);   // two plain shut eyes, from far off
    for (const e of this.hare.ears) {
      const low = Math.max(0, -h.ears), easy = 1 - Math.max(0, h.ears);
      const flick = 0.05 * Math.sin(T * 3 + e.side);
      const point = e.side < 0 ? h.point : 0;   // the ear on the tortoise's side
      e.base.rotation.set(-0.12 - 0.5 * easy - (0.75 * h.run + 0.1) * low, 0, -e.side * (0.13 + 0.35 * easy + 0.45 * low * (1 - h.run)) + flick + point * 0.75);
      e.tip.rotation.set(-0.1 * easy - 0.25 * low * h.run, 0, -e.side * (0.06 + 0.8 * low * (1 - h.run)) + point * 0.5);
    }
    this.hare.scarf.rotation.x = 0.25 + h.run * (0.5 + 0.2 * Math.sin(t * 24)) + 0.06 * Math.sin(T * 2);

    /* The tortoise: his feet go by how far he has gone, so they never slide. */
    const k = of('t', ['x', 'y', 'z', 'yaw', 's', 'look', 'nod', 'tilt', 'paw', 'wave', 'shut', 'glad', 'open', 'wide', 'brow', 'talk', 'lid', 'reach']);
    const tr = this.tort;
    const going = clamp01(Math.hypot(rate('t.x'), rate('t.z')) / 0.035), turning = clamp01(Math.abs(rate('t.yaw')) / 60);
    const stride = ((k.x + k.z * 0.5) / 0.2) * TAU;
    tr.root.position.set(k.x, k.y, k.z);
    tr.root.rotation.y = k.yaw * DEG;
    tr.root.scale.setScalar(k.s);
    tr.body.position.y = 0.008 * going * Math.cos(stride * 2);
    tr.body.rotation.z = 0.035 * going * Math.sin(stride);
    const near = k.yaw < 0 ? 1 : 0;   // the front foot on the child's side
    tr.legs.forEach((l, i) => {
      const f = stride + (i === 0 || i === 3 ? 0 : Math.PI);
      let a = 0.42 * going * Math.sin(f) + 0.3 * turning * Math.sin(t * 9 + i * 2);
      l.position.y = 0.19 + 0.035 * going * Math.max(0, Math.cos(f));
      if (i === near) { a = mix(a, -1.35 - 0.12 * k.reach + 0.25 * k.wave * Math.sin(t * 7) - 0.16 * k.reach * Math.sin(t * 8), clamp01(k.paw)); l.position.y += 0.05 * clamp01(k.paw); }
      l.rotation.x = a;
      l.scale.y = i === near ? 1 + 0.6 * k.reach : 1;
      l.rotation.z = i === near ? (near ? 0.3 : -0.3) * clamp01(k.paw) : 0;
    });
    tr.tail.rotation.y = 0.25 * Math.sin(T * 2.6);
    // The turn of his head is shared with his neck.
    tr.neck.rotation.set(k.nod * 0.4 * DEG + 0.03 * going * Math.sin(stride * 2), k.look * 0.35 * DEG, 0);
    tr.head.rotation.set(k.nod * 0.6 * DEG, k.look * 0.65 * DEG, k.tilt * DEG);
    if (k.talk > 0) k.open = Math.max(k.open, k.talk * (0.3 + 0.45 * Math.abs(Math.sin(t * 10))));
    face(tr, { shut: k.shut, glad: k.glad, open: k.open, wide: k.wide, brow: k.brow, blink: Math.max(k.lid, blinkAt(T, 4.7, 2.6)) });
    const medal = v('medal');
    tr.medal.visible = medal > 0.01; tr.medal.scale.setScalar(Math.max(0.01, medal));

    /* The friends: they stand and watch; they jump and clap. */
    [['s', this.squirrel, 0.5, 7.2], ['d', this.deer, 1.7, 6.6]].forEach(([who, toy, shift, pace]) => {
      const p = of(who, ['x', 'y', 'z', 'yaw', 's', 'cheer', 'look']);
      toy.root.visible = p.s > 0.01;
      if (!toy.root.visible) return;
      const c = p.cheer;
      p.y += c * 0.13 * Math.abs(Math.sin(t * pace * 0.75 + shift));
      const clap = Math.sin(t * pace * 1.6 + shift);
      p.aL = p.aR = 82 * clamp01(c * 2); p.oL = p.oR = mix(10, -8 + 22 * clap, clamp01(c * 2));
      p.look = p.look + 6 * Math.sin(T * 0.7 + shift);
      p.bob = 0.004 * Math.sin(T * 2.5 + shift);
      pose(toy, p);
      if (who === 's') toy.tail.rotation.x = 0.08 * Math.sin(T * 2.2);
      face(toy, { glad: c > 0.75 ? 1 : 0, open: c > 0.3 ? 0.75 : 0, brow: 0.3, blink: blinkAt(T, 4.3, shift * 2) });
    });
    const b = of('b', ['x', 'y', 'z', 'yaw', 's', 'fly', 'wing', 'cheer']);
    const br = this.bird;
    br.root.visible = b.s > 0.01;
    if (br.root.visible) {
      const beat = Math.max(b.fly, clamp01(b.cheer * 1.6));
      br.root.position.set(b.x, b.y + 0.05 * b.fly * Math.sin(t * 5) + 0.09 * b.cheer * Math.abs(Math.sin(t * 6)) + 0.03 * b.wing, b.z);
      br.root.rotation.y = b.yaw * DEG;
      br.root.scale.setScalar(b.s);
      const up = mix(b.wing * 2.1, 1.2 + 0.9 * Math.sin(t * 20), beat);
      br.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.15 + up); });
      for (const e of br.eyes) { e.asleep.visible = false; e.glad.visible = b.cheer > 0.75; e.open.visible = !e.glad.visible; e.open.scale.y = Math.max(0.08, 1 - blinkAt(T, 3.3, 0.4)); }
    }

    /* The leaf: in the beak until "go", then it rocks down. */
    const leafOn = v('leafOn'), drop = v('leaf');
    br.leaf.visible = drop <= 0 && (n === 2 || n === 3);
    this.leaf.visible = drop > 0 && leafOn > 0.01 && n === 3;
    if (this.leaf.visible) {
      const swing = Math.sin(drop * 9) * (1 - drop);
      this.leaf.position.set(START + 0.12 + 0.13 * swing, mix(TOP + 1.0, TOP + 0.02, drop), -3.0 + 0.1 * drop);
      this.leaf.rotation.set(0.5 * swing, drop * 3, 0.7 * swing);
      this.leaf.scale.setScalar(1.35 * leafOn);
    }

    /* The posts and the ribbon. */
    const spring = (g, u) => { g.visible = u > 0.01; g.scale.set(1, Math.max(0.01, u * (1 + 0.25 * Math.sin(Math.PI * u))), 1); };
    spring(this.start, v('start')); spring(this.finish, v('finish'));
    this.layRibbon(v('ribbon'), T);

    /* Dust: each puff swells and is gone in half a second. The lines behind a fast runner. */
    const live = S.dust[n].filter(([at]) => t >= at && t < at + 0.6).slice(-this.puffs.length);
    this.puffs.forEach((m, i) => {
      const d = live[i];
      m.visible = Boolean(d);
      if (!d) return;
      const u = (t - d[0]) / 0.6, r = d[4] * Math.sin(Math.PI * Math.min(1, 0.18 + u * 0.82)) * 1.15;
      m.position.set(d[1] + 0.05 * Math.sin(i * 7.3), d[2] + 0.05 + 0.13 * u + 0.03 * Math.sin(i * 4.1), d[3] + 0.05 * Math.sin(i * 3.7));
      m.scale.setScalar(Math.max(0.001, r));
    });
    const way = Math.sign(rate('h.x')) || 1, blur = clamp01((speed - 0.7) / 1.2) * h.run;
    this.dashes.forEach((m) => {
      m.visible = blur > 0.02;
      if (!m.visible) return;
      const long = 0.55 * blur * m.userData.k;
      m.position.set(h.x - way * 0.3, h.y + m.userData.y * h.s, h.z - 0.02);
      m.scale.set(way * long, 0.034, 1);
    });

    /* z z z: three rise in turn from the sleeper's head. */
    const zz = v('zzz');
    this.zeds.forEach((z, i) => {
      z.visible = zz > 0.01;
      if (!z.visible) return;
      const u = (T * 0.3 + i / 3) % 1;
      z.position.set(NAP.hip + 0.04 - 0.3 * u + 0.03 * Math.sin(u * 9), TOP + MOUND.high + 0.46 + 0.42 * u, NAP.z + 0.12);
      const big = zz * (0.11 + 0.11 * u) * smooth(u / 0.12);
      z.scale.set(big, big, 1);
      z.material.opacity = smooth((1 - u) / 0.25);
    });

    const block = v('block');
    this.block.visible = block > 0.01; this.block.scale.set(1, Math.max(0.01, block), 1);
    const on = v('petalOn'), falling = v('petals');
    for (const m of this.petals) {
      const q = m.userData, age = falling - q.late;
      m.visible = on > 0.01 && age > 0;
      if (!m.visible) continue;
      const high = 1.2 - 0.36 * q.z, long = (high - TOP) / q.fall, u = (age % long) / long;
      m.position.set(q.x + 0.12 * Math.sin(age * 2 + q.turn), mix(high, TOP + 0.02, u), q.z);
      m.rotation.set(age * 2.1 + q.turn, age * 1.3, age * 1.7);
      m.scale.setScalar(on * 1.5 * smooth(u / 0.08) * smooth((1 - u) / 0.1));
    }

    /* The step's word comes as it is spoken. */
    const at = this.times[lang][n]?.word ?? 0;
    for (const id of this.words[n] ?? []) {
      const o = document.getElementById(id)?.object3D;
      if (o) o.scale.setScalar(Math.max(0.0001, pop(t, at)));
    }
  },

  /** The ribbon at `u`: 0 stretched from post to post, 1 hanging in two halves that still stir a little. */
  layRibbon(u, T) {
    const [near, far] = this.posts, mid = (near + far) / 2, HIGH = [0.23, 0.37], WIDE = 0.15, slope = (HIGH[1] - HIGH[0]) / 2;
    const tip = away(clamp01((u - 0.04) * 3)) * 84 * DEG;
    this.peg.rotation.z = -tip;
    this.halves.forEach((mesh, i) => {
      const from = i ? far : near, sign = i ? 1 : -1;
      const at = mesh.geometry.getAttribute('position');
      const long = Math.abs(near - far) / 2, count = 14;
      // The near end comes to rest flat on the grass.
      const flat = i ? 0 : smooth((u - 0.12) * 4), half = (WIDE / 2) * (1 - flat);
      const fall = smooth(u * 1.25), out = Math.sin(Math.PI * clamp01(u * 1.1));
      const x0 = i ? 0 : HIGH[0] * Math.sin(tip);
      let y = i ? HIGH[1] : HIGH[0] * Math.cos(tip), z = from, x = 0;
      for (let j = 0; j <= count; j += 1) {
        const s = j / count;
        if (j) {
          // Each piece of it hangs a little steeper than the last; as it falls it is flung forward and waves.
          const a = fall * (HALF * 0.96) * Math.min(1, 0.45 + s * 1.3), piece = (long * mix(1, 0.62, fall)) / count;
          z += sign * Math.cos(a) * piece; y -= Math.sin(a) * piece + (sign * slope * (1 - fall)) / count;
        }
        // Whole, it sags a little in the middle; broken, the two ends fly up and forward before they come down.
        const lift = 0.3 * out * s * s - 0.035 * (1 - fall) * s * (2 - s);
        x = x0 + 0.62 * out * s * s + 0.035 * fall * Math.sin(s * 6 - T * 2.2) * s + 0.02 * out * Math.sin(s * 11 + u * 16);
        at.setXYZ(j, FINISH + x, Math.max(y + lift, 0.02 + half) + half, z - (WIDE / 2) * flat);
        at.setXYZ(count + 1 + j, FINISH + x + 0.02 * fall * s, Math.max(y + lift, 0.02 + half) - half, z + (WIDE / 2) * flat);
      }
      at.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    });
  },

  remove() { this.el.removeObject3D('mesh'); },
});

