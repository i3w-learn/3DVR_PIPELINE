/**
 * "Rain, Rain, Go Away" as a little play (tools/build/rhymerainrain.js writes
 * the lesson and its place, app/stages/barsaat.json).
 *
 *   baarishnatak   one plain page whose colour is the weather, and on it one
 *                  low round green stand close to the child, with two shallow
 *                  puddles, a big umbrella planted in the grass, and three
 *                  players: little JOHNNY with his ball, a big cheeky RAIN
 *                  CLOUD, and a smiling SUN.
 *
 * The rhyme is acted a word at a time. The builder gives, for every language
 * and every step, a list of ACTS and the second each begins (`acts`), because
 * the four voices say the words at different moments:
 *
 *   hello  feel                         a wave; a hand out to feel the rain
 *   rain   away                         looks up at the cloud; shoos it with one hand, twice
 *   again  day                          beckons kindly; points far off to the side
 *   johnny play  sigh  down             pats his chest; lifts the ball and bounces it once; sighs; puts it down
 *   call   shoo  watch                  hands round the mouth; shoos with both arms; the cloud nods and goes
 *   dry    sun  runout  toss  jump      no more drops; the sun; out he runs; the ball flies up; splash!
 *   back   cheer  bounce  byecloud  byeus  easy
 *
 * An act is a pure sum of "second k of the act" and gives a whole pose; the
 * play glides from the pose before into it. So the same act plays on its own
 * line and again when the whole rhyme is said, a paused lesson holds still,
 * and every headset draws the same thing (lesson-seconds.js).
 *
 * The rain is a few dozen drops. No lightning and no thunder: the cloud teases
 * and never frightens. The rhyme's lines are written up here in solid letters,
 * the key word in its own colour, with the key word's Hindi on a card.
 *
 * The page, the sun and the card are drawn as in the rainbow lesson's play;
 * the letters as in the twinkle lesson's.
 */

import { RAINBOW } from './rainbow-plan.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { mergeParts, place, rod } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
const frac = (k) => k - Math.floor(k);
/** 1 between two seconds, 0 outside them, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.4) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Grown from nothing with a little bounce: 0 before `from`, 1 after `from + over`. */
const popped = (t, from, over = 0.5) => {
  const k = clamp01((t - from) / over);
  return k <= 0 ? 0 : 1 + 0.2 * Math.sin(k * Math.PI) * (1 - k) - (1 - k) ** 3;
};
/** `count` little jumps, one after another, from second `start`. */
const jumps = (t, start, count, each = 0.46) => (t > start && t < start + count * each ? Math.abs(Math.sin(((t - start) / each) * Math.PI)) : 0);

/* ----------------------------------------------------------- the picture -- */

/**
 * The flat view a teacher has is 1280 by 720 with its horizon at 360, and a
 * thing one metre tall one metre off is this many pixels tall in it. What
 * hangs in the air (the cloud, the sun, the words) is placed by where it is to
 * be SEEN, so many of the numbers below are the picture's own.
 */
const FOCAL = 437;

/** The page, by the weather: a soft rain blue-grey, and a bright warm sky. */
const PAGE = { rain: '#b4c4da', sun: '#a6defb' };

/** The stand: half its width, half its depth, how tall its side is. */
const STAND = { rx: 2.6, rz: 1.12, high: 0.45 };
const GRASS = '#9fd873', GRASS_DEEP = '#8bcb62', SIDE = '#6fb556', LIP = '#c0e99d', LEAF = '#4fa348';

/** Johnny: how tall, where he keeps dry, where he plays in the open, and the puddle he jumps in. */
const TALL = 1.3;
const DRY = { x: -0.4, z: 0.62 }, OPEN = { x: 0.25, z: 0.6 };
const PUDDLES = [{ x: 0.95, z: 0.66, rx: 0.56, rz: 0.24 }, { x: 1.7, z: -0.06, rx: 0.38, rz: 0.16 }];
const SPLASH = { x: 0.95, z: 0.64 };
/** The ball's half width, in Johnny's own metres (he is one tall there). */
const BALL = 0.118;

/** The umbrella: where its pole goes in, the middle of its rim, how wide, how high its dome, and how far it is tipped to the class. */
const SHADE = { foot: [-1.22, 0, 0.02], rim: [-0.7, 1.62, 0.2], wide: 0.76, dome: 0.29, tip: 0.3, lean: -0.05 };

/** The cloud as it is seen: over the grass; drifting; and small in the far corner. Across, down, and size. */
const CLOUD = { home: [752, 120, 1], drift: [850, 110, 0.9], corner: [1104, 98, 0.42], away: 3.2, size: 0.735, half: 185, under: 52 };
/** The sun, as it is seen. */
const SUN = { x: 892, y: 104, away: 7, disc: 53 };
/** The small bow at the end, as it is seen: its middle, its outside, one band. */
const BOW = { x: 862, y: 540, out: 208, band: 13, away: 6, parts: 90 };

/** The rain: how many drops, how fast, the patch they fall on, and how far the wind takes them to the left. */
const RAIN = { drops: 84, speed: 2.2, back: -0.7, front: 1.0, wind: 0.13 };

/**
 * The words: where their middle is seen, how far off, how tall a capital is, a row's height; and the Hindi card under them.
 * The middle stood at 246: on the flat screen that is fine, but in the lens of a headset (narrower
 * than the screen) the first letter of "Little Johnny" and of "Come again" was cut off. 300 keeps
 * every line whole there, and still clear of the cloud.
 */
const WORDS = { x: 300, top: 34, away: 3, tall: 0.245, row: 0.345, card: 0.31, cardTop: 131 };



/* -------------------------------------------------------------- drawing -- */

const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.05], across = 18, down = 12) =>
  ({ geometry: new THREE.SphereGeometry(r, across, down), matrix: place(x, y, z, turn), color, shade });
const drum = (top, foot, h, x, y, z, color, turn = {}, sides = 16) =>
  ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides), matrix: place(x, y, z, turn), color });

/** The one matte stuff everything solid here is made of. Not tone mapped: a bright shirt stays bright. */
let matte = null;
const toy = () => { matte ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, toneMapped: false }); return matte; };

/** Parts as one thing of matte colour, in the land's light. */
function made(parts, casts = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), toy());
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** Parts as one thing that is not lit: its colours are exactly as they are given. */
let plain = null;
function laid(parts) {
  plain ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(mergeParts(parts), plain);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** One flat colour that can be changed: a band of the bow, a drop, a ring on the water. */
function flat(geometry, color, more = {}) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false, side: THREE.DoubleSide, ...more }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.frustumCulled = false;
  return mesh;
}

/** A sheet on which only the shadows that fall on it are seen. */
function shadows(geometry, strength = 0.24) {
  const mesh = new THREE.Mesh(geometry, new THREE.ShadowMaterial({ color: '#3f6a3a', opacity: strength, fog: false, depthWrite: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = true;
  return mesh;
}

/** A soft pointed shape, its foot `wide` either side of the middle and its tip `long` up: a ray, a petal. */
function petal(long, wide) {
  const s = new THREE.Shape();
  s.moveTo(-wide, 0);
  s.quadraticCurveTo(-wide * 0.95, long * 0.62, 0, long);
  s.quadraticCurveTo(wide * 0.95, long * 0.62, wide, 0);
  s.closePath();
  return new THREE.ShapeGeometry(s, 8);
}

/** A star of four points, one across: a sparkle. */
function sparkGeometry() {
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4, r = i % 2 ? 0.14 : 0.5;
    s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  s.closePath();
  return new THREE.ShapeGeometry(s, 1);
}

/** A number scrambled the same way every time: 0 to 1. */
function chance(seed) {
  let k = seed;
  return () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; };
}

/* ---------------------------------------------------------------- stand -- */

/** The low round stand and what grows on it. Its place is the middle of its top. */
function standGroup() {
  const { rx, rz, high } = STAND;
  const group = new THREE.Group();
  group.add(made([
    { ...drum(1, 1.02, high, 0, -high / 2 - 0.03, 0, SIDE, { sx: rx, sz: rz }, 72), shade: [0.8, 1] },
    drum(1, 1, 0.05, 0, -0.025, 0, LIP, { sx: rx + 0.045, sz: rz + 0.045 }, 72),
  ]));
  const top = [drum(1, 1, 0.012, 0, 0.001, 0, GRASS, { sx: rx - 0.03, sz: rz - 0.03 }, 72)];
  for (const [gx, gz, r] of [[-1.9, -0.2, 0.42], [-0.72, 0.62, 0.52], [0.35, -0.5, 0.42], [2.05, 0.3, 0.26], [-1.1, -0.6, 0.3], [0.1, 0.92, 0.24]]) {
    top.push(drum(1, 1, 0.006, gx, 0.009, gz, GRASS_DEEP, { sx: r, sz: r * 0.42 }, 24));
  }
  group.add(laid(top));
  const shade = shadows(new THREE.CircleGeometry(1, 72));
  shade.rotation.x = -Math.PI / 2;
  shade.scale.set(rx - 0.03, rz - 0.03, 1);
  shade.position.y = 0.032;
  group.add(shade);
  const tufts = [];
  for (const [tx, tz] of [[-2.25, -0.3], [-2.1, 0.45], [2.2, -0.25], [2.3, 0.26], [-0.6, -0.98], [0.8, -0.96], [-1.7, 0.72], [1.75, 0.7], [0.25, 0.1]]) {
    for (const dx of [-0.035, 0, 0.035]) tufts.push(rod([tx + dx, 0.01, tz], [tx + dx * 2.2, 0.1 + (dx ? 0 : 0.035), tz], 0.011, LEAF, 5));
  }
  group.add(made(tufts, false));
  return group;
}

/** A puddle: pale water with a paler middle, and rings that widen where drops land. */
function puddleGroup({ x, z, rx, rz }) {
  const group = new THREE.Group();
  group.position.set(x, 0.036, z);
  group.add(laid([
    drum(1, 1, 0.004, 0, 0, 0, '#7fb7e6', { sx: rx + 0.03, sz: rz + 0.022 }, 44),
    drum(1, 1, 0.004, 0, 0.003, 0, '#b3d9f7', { sx: rx, sz: rz }, 44),
    drum(1, 1, 0.004, -0.08, 0.006, -0.03, '#d8edfd', { sx: rx * 0.55, sz: rz * 0.42 }, 32),
  ]));
  const rings = [[-0.45, 0.1], [0.4, -0.3], [0.05, 0.42], [-0.1, -0.45]].map(([u, v], i) => {
    const ring = flat(new THREE.RingGeometry(0.8, 1, 36), '#ffffff', { transparent: true, opacity: 0, depthWrite: false });
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(u * rx, 0.012 + i * 0.001, v * rz);
    ring.userData.wide = [rx * 0.42, rz * 0.42];
    ring.renderOrder = 2;
    group.add(ring);
    return ring;
  });
  return { group, rings };
}

/** The big umbrella, planted in the grass: red and cream, its pole well to the side so it is behind nobody's head. */
function umbrellaGroup() {
  const RED = '#f4503f', RED_DEEP = '#c9352a', CREAM = '#fff4e2';
  const { foot, rim, wide: R, dome, tip, lean } = SHADE;
  const group = new THREE.Group();
  const canopy = new THREE.Group();
  canopy.position.set(...rim);
  canopy.rotation.set(tip, 0, lean);
  const panels = [];
  // The dome is a shallow cap, eight panels of two colours, with a bead at each rib's end.
  for (let i = 0; i < 8; i += 1) {
    panels.push({ geometry: new THREE.SphereGeometry(R, 8, 10, (i * Math.PI) / 4, Math.PI / 4, 0, Math.PI / 2), matrix: place(0, 0, 0, { sy: dome / R }), color: i % 2 ? CREAM : RED, shade: [0.84, 1.04] });
    const a = (i * Math.PI) / 4;
    panels.push(ball(0.026, Math.sin(a) * R, 0, Math.cos(a) * R, RED_DEEP, {}, [1, 1], 8, 6));
  }
  panels.push(ball(0.04, 0, dome + 0.03, 0, RED_DEEP, {}, [1, 1], 12, 8));
  canopy.add(made(panels));
  group.add(canopy);
  const under = new THREE.Vector3(0, dome - 0.02, 0).applyEuler(canopy.rotation).add(canopy.position);
  group.add(made([
    rod(foot, [under.x, under.y, under.z], 0.024, '#f7efe0', 12),
    ball(0.1, foot[0], 0.0, foot[2], SIDE, { sy: 0.5 }, [1, 1.05], 16, 10),
  ]));
  return group;
}

/* --------------------------------------------------------------- Johnny -- */

const INK = '#3a2414';
const SKIN = '#dc9f6c', SKIN_DEEP = '#c98a58', HAIR = '#2b1a13', SHIRT = '#ffc21f', SHIRT_DEEP = '#f29d0c', SHORTS = '#2f6fd6', SHOE = '#ef4a3c';

/** The pieces of his face, each its own mesh, to be shown or hidden; `r` is the head's radius. */
function face(r) {
  const f = {};
  const wide = r * 0.35, y = -r * 0.02;
  const on = (x, h) => Math.sqrt(Math.max(0.01, 1 - (x / r) ** 2 - (h / r) ** 2)) * r;
  const z = on(wide, y);
  f.open = new THREE.Group();
  f.open.add(made([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.215, 18, 12), matrix: place(s * wide, y, z - r * 0.07, { sz: 0.6 }), color: '#ffffff', shade: [1, 1] })), false));
  f.middles = made([-1, 1].flatMap((s) => [
    { geometry: new THREE.SphereGeometry(r * 0.135, 14, 10), matrix: place(s * wide * 0.97, y - r * 0.015, z + r * 0.03, { sz: 0.6 }), color: '#1c1410', shade: [1, 1] },
    { geometry: new THREE.SphereGeometry(r * 0.047, 8, 6), matrix: place(s * wide * 0.97 + r * 0.045, y + r * 0.05, z + r * 0.095), color: '#ffffff', shade: [1, 1] },
  ]), false);
  f.open.add(f.middles);
  f.reach = r * 0.075;
  f.happy = made([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(r * 0.14, r * 0.04, 6, 16, Math.PI), matrix: place(s * wide, y - r * 0.05, z + r * 0.04), color: INK })), false);
  // The brows, each on its own pivot: they say as much as the mouth.
  f.brows = [-1, 1].map((s) => {
    const brow = new THREE.Group();
    brow.position.set(s * wide, y + r * 0.33, on(wide, y + r * 0.33) + r * 0.03);
    brow.add(made([{ geometry: new THREE.CapsuleGeometry(r * 0.036, r * 0.2, 4, 8), matrix: place(0, 0, 0, { rz: Math.PI / 2 }), color: HAIR }], false));
    brow.userData.y = brow.position.y;
    return brow;
  });
  const m = on(0, y - r * 0.42) + r * 0.03;
  const line = (radius, tube, turn, h, across = 0, sweep = Math.PI) => made([{ geometry: new THREE.TorusGeometry(r * radius, r * tube, 6, 20, sweep), matrix: place(across, y - r * h, m, { rz: turn }), color: '#8a2a1e' }], false);
  const oval = (radius, tall, h, tongue) => made([
    { geometry: new THREE.CircleGeometry(r * radius, 24), matrix: place(0, y - r * h, m + r * 0.01, { sy: tall }), color: '#5a1612' },
    ...(tongue ? [{ geometry: new THREE.CircleGeometry(r * radius * 0.62, 16), matrix: place(0, y - r * (h + radius * 0.45), m + r * 0.022, { sy: tall * 0.55 }), color: '#f0707c' }] : []),
  ], false);
  f.mouths = {
    smile: line(0.2, 0.036, Math.PI, 0.36),
    glum: line(0.15, 0.036, 0.35, 0.56, 0, Math.PI - 0.7),
    laugh: made([
      { geometry: new THREE.CircleGeometry(r * 0.29, 24, Math.PI, Math.PI), matrix: place(0, y - r * 0.31, m), color: '#5a1612' },
      { geometry: new THREE.CircleGeometry(r * 0.155, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.49, m + r * 0.012, { sy: 0.55 }), color: '#f0707c' },
    ], false),
    oh: oval(0.11, 1.15, 0.48),
    puff: oval(0.075, 0.9, 0.5),
    call: oval(0.2, 1.15, 0.5, true),
  };
  const cx = wide * 1.75, cy = y - r * 0.3;
  f.cheeks = made([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.115, 12, 8), matrix: place(s * cx, cy, on(cx, cy) - r * 0.02, { sz: 0.4 }), color: '#f09a84', shade: [1, 1] })), false);
  return f;
}

/** Bone lengths of an arm and of a leg. */
const ARM = [0.145, 0.15], LEG = 0.125;

/** Little Johnny: round head, short hair with a tuft, a bright yellow shirt, blue shorts, red shoes. One metre tall before `TALL`. */
function makeJohnny() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const lathe = (points, color, shade = [0.86, 1.03]) => ({ geometry: new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), 32), matrix: place(0, 0, 0, { sz: 0.86 }), color, shade });
  const chest = new THREE.Group();
  body.add(chest);
  chest.add(made([
    lathe([[0.001, 0.25], [0.12, 0.25], [0.148, 0.275], [0.152, 0.33], [0.148, 0.37], [0.001, 0.375]], SHORTS),
    lathe([[0.001, 0.345], [0.155, 0.345], [0.166, 0.36], [0.164, 0.42], [0.148, 0.51], [0.118, 0.575], [0.07, 0.612], [0.001, 0.62]], SHIRT),
    { geometry: new THREE.TorusGeometry(0.163, 0.011, 8, 36), matrix: place(0, 0.362, 0, { rx: Math.PI / 2, sy: 0.86 }), color: SHIRT_DEEP },
    { geometry: new THREE.TorusGeometry(0.068, 0.019, 8, 24), matrix: place(0, 0.606, 0, { rx: Math.PI / 2 }), color: '#ffffff' },
    ball(0.014, 0, 0.53, 0.126, '#ffffff', {}, [1, 1], 10, 8), ball(0.014, 0, 0.46, 0.142, '#ffffff', {}, [1, 1], 10, 8),
  ]));

  // Legs: a thigh in its shorts, a shin, a shoe; they bend at the hip and the knee.
  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group();
    hip.position.set(s * 0.076, 0.285, 0);
    hip.add(made([
      { geometry: new THREE.CylinderGeometry(0.075, 0.08, 0.12, 16), matrix: place(0, -0.045, 0), color: SHORTS, shade: [0.86, 1] },
      { geometry: new THREE.CapsuleGeometry(0.043, LEG - 0.05, 4, 12), matrix: place(0, -LEG / 2 - 0.01, 0), color: SKIN_DEEP },
    ]));
    const knee = new THREE.Group();
    knee.position.y = -LEG;
    knee.add(made([
      { geometry: new THREE.CapsuleGeometry(0.041, LEG - 0.05, 4, 12), matrix: place(0, -LEG / 2 + 0.01, 0), color: SKIN_DEEP },
      { geometry: new THREE.CylinderGeometry(0.046, 0.044, 0.035, 14), matrix: place(0, -LEG + 0.032, 0), color: '#ffffff' },
      ball(0.06, 0, -LEG + 0.006, 0.026, SHOE, { sy: 0.68, sz: 1.5 }, [0.86, 1.05], 16, 10),
      ball(0.06, 0, -LEG - 0.018, 0.026, '#ffffff', { sy: 0.28, sz: 1.52, sx: 1.02 }, [1, 1], 16, 8),
    ]));
    hip.add(knee);
    body.add(hip);
    return { hip, knee };
  });

  // The head turns at the neck.
  const head = new THREE.Group();
  head.position.set(0, 0.61, 0);
  const R = 0.195, up = 0.178;
  head.add(made([
    ball(R, 0, up, 0, SKIN, {}, [0.92, 1.04], 32, 24),
    ball(0.042, -R * 0.98, up - 0.015, 0, SKIN_DEEP, { sx: 0.6 }, [1, 1], 10, 8),
    ball(0.042, R * 0.98, up - 0.015, 0, SKIN_DEEP, { sx: 0.6 }, [1, 1], 10, 8),
    { geometry: new THREE.SphereGeometry(R * 1.05, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.46), matrix: place(0, up, 0, { rx: -0.5 }), color: HAIR, shade: [0.9, 1.5] },
    ball(0.07, -0.085, up + R * 0.72, R * 0.58, HAIR, { sy: 0.55, sz: 0.7, rz: 0.4 }, [0.9, 1.4], 12, 8),
    ball(0.078, 0.02, up + R * 0.8, R * 0.56, HAIR, { sy: 0.55, sz: 0.7, rz: -0.12 }, [0.9, 1.4], 12, 8),
    ball(0.062, 0.115, up + R * 0.66, R * 0.55, HAIR, { sy: 0.55, sz: 0.7, rz: -0.55 }, [0.9, 1.4], 12, 8),
    // The tuft that will not lie down.
    ball(0.03, 0.02, up + R * 1.1, -0.02, HAIR, { sy: 1.7, rz: -0.5 }, [0.9, 1.4], 10, 8),
    ball(0.026, -0.03, up + R * 1.08, -0.02, HAIR, { sy: 1.5, rz: 0.35 }, [0.9, 1.4], 10, 8),
    ball(0.017, 0, up - R * 0.2, R * 0.985, SKIN_DEEP, {}, [1, 1], 8, 6),
  ]));
  const looks = new THREE.Group();
  looks.position.set(0, up, 0);
  const f = face(R);
  for (const piece of [f.open, f.happy, f.cheeks, ...f.brows, ...Object.values(f.mouths)]) looks.add(piece);
  head.add(looks);
  body.add(head);

  // Arms: an upper part in its sleeve, a fore part and a mitten hand. `bend` below aims them at a place.
  const arms = [-1, 1].map((s) => {
    const upper = new THREE.Group(), fore = new THREE.Group(), hand = new THREE.Group();
    upper.position.set(s * 0.128, 0.552, 0);
    upper.add(made([
      { geometry: new THREE.CapsuleGeometry(0.036, ARM[0] - 0.01, 4, 12), matrix: place(0, -ARM[0] / 2, 0), color: SKIN },
      { geometry: new THREE.CylinderGeometry(0.05, 0.062, 0.1, 16), matrix: place(0, -0.045, 0), color: SHIRT, shade: [0.9, 1.02] },
      ball(0.052, 0, 0, 0, SHIRT, {}, [0.98, 1.02], 16, 10),
    ]));
    fore.add(made([{ geometry: new THREE.CapsuleGeometry(0.034, ARM[1] - 0.03, 4, 12), matrix: place(0, -ARM[1] / 2, 0), color: SKIN }]));
    hand.add(made([
      ball(0.047, 0, -0.022, 0, SKIN, { sy: 1.2, sz: 0.72 }, [1, 1.02], 16, 12),
      ball(0.019, -s * 0.042, -0.006, 0.012, SKIN, { sy: 1.5, rz: -s * 0.6 }, [1, 1.02], 10, 8),
    ]));
    // One finger, for pointing.
    const finger = made([{ geometry: new THREE.CapsuleGeometry(0.0165, 0.06, 4, 10), matrix: place(0, -0.095, 0), color: SKIN }], false);
    finger.visible = false;
    hand.add(finger);
    body.add(upper, fore, hand);
    return { side: s, upper, fore, hand, finger };
  });
  group.scale.setScalar(TALL);
  return { group, body, chest, head, face: f, arms, legs };
}

const DOWN = new THREE.Vector3(0, -1, 0);
const from = new THREE.Vector3(), aim = new THREE.Vector3(), pole = new THREE.Vector3(), elbow = new THREE.Vector3(), way = new THREE.Vector3(), wrist = new THREE.Quaternion(), turn = new THREE.Euler();
/** Bend an arm so its hand is at `to` (in the body's metres), the elbow falling out and down; `roll` turns the hand at the wrist. */
function bend(arm, to, roll, elbowUp = 0) {
  const [a, b] = ARM;
  from.copy(arm.upper.position);
  aim.set(...to).sub(from);
  const far = Math.min(a + b - 0.002, Math.max(0.05, aim.length()));
  aim.normalize();
  const along = (a * a - b * b + far * far) / (2 * far), off = Math.sqrt(Math.max(0, a * a - along * along));
  pole.set(arm.side * 0.8, -0.8 + 1.4 * elbowUp, -0.35);
  pole.addScaledVector(aim, -pole.dot(aim)).normalize();
  elbow.copy(from).addScaledVector(aim, along).addScaledVector(pole, off);
  arm.upper.quaternion.setFromUnitVectors(DOWN, way.copy(elbow).sub(from).normalize());
  arm.fore.position.copy(elbow);
  arm.fore.quaternion.setFromUnitVectors(DOWN, way.copy(from).addScaledVector(aim, far).sub(elbow).normalize());
  arm.hand.position.copy(elbow).addScaledVector(way, b);
  arm.hand.quaternion.copy(arm.fore.quaternion).multiply(wrist.setFromEuler(turn.set(roll[0], 0, roll[1])));
}

/** The ball: four bright colours and a white cap at each end, like a beach ball. */
function ballMesh() {
  const COLOURS = ['#f4503f', '#ffffff', '#2f86ea', '#ffffff', '#35b558', '#ffffff'];
  const parts = COLOURS.map((color, i) => ({ geometry: new THREE.SphereGeometry(1, 8, 20, (i * Math.PI) / 3, Math.PI / 3), matrix: place(0, 0, 0), color, shade: [0.9, 1.02] }));
  for (const s of [-1, 1]) parts.push(ball(0.22, 0, s * 0.84, 0, '#ffd23f', { sy: 0.8 }, [1, 1], 14, 10));
  const mesh = made(parts);
  mesh.scale.setScalar(BALL * TALL);
  return mesh;
}

/* ---------------------------------------------------------------- cloud -- */

/** The rain cloud: big, round, soft grey, with wide teasing eyes, and a wisp at its side it waves with. Its place is its middle. */
function makeCloud() {
  const group = new THREE.Group();
  const LINE = '#46527c';
  const puffs = [
    [-1.6, -0.14, 0.42, 0], [-0.98, -0.08, 0.56, 0.04], [-0.28, -0.04, 0.66, 0.1], [0.5, -0.05, 0.64, 0.1], [1.16, -0.09, 0.54, 0.04], [1.7, -0.15, 0.4, 0],
    [-0.78, 0.32, 0.5, 0], [0.02, 0.46, 0.6, 0.02], [0.8, 0.32, 0.5, 0],
  ];
  const fluff = laid(puffs.map(([x, y, r, z]) => ball(r, x, y, z, '#ffffff', { sz: 0.6 }, [0.8, 1.0], 26, 18)));
  fluff.material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
  group.add(fluff);

  const front = 0.52;
  const looks = new THREE.Group();
  looks.position.set(0.08, 0.06, 0);
  group.add(looks);
  const disc = (x, y, r, color, z = 0, sy = 1) => ({ geometry: new THREE.CircleGeometry(r, 28), matrix: place(x, y, front + z, { sy }), color, shade: [1, 1] });
  const arc = (x, y, r, start, sweep, tube = 0.03) => ({ geometry: new THREE.TorusGeometry(r, tube, 6, 22, sweep), matrix: place(x, y, front, { rz: start }), color: LINE, shade: [1, 1] });
  const eyes = laid([disc(-0.36, 0.08, 0.17, '#ffffff', 0, 1.12), disc(0.36, 0.08, 0.17, '#ffffff', 0, 1.12)]);
  const middles = laid([-0.36, 0.36].flatMap((x) => [disc(x, 0.08, 0.1, '#2b3556', 0.02), disc(x + 0.035, 0.12, 0.034, '#ffffff', 0.04)]));
  const shut = laid([arc(-0.36, 0.04, 0.13, 0, Math.PI), arc(0.36, 0.04, 0.13, 0, Math.PI)]);
  looks.add(eyes, middles, shut, laid([disc(-0.66, -0.16, 0.1, '#f0a9bd', -0.02), disc(0.66, -0.16, 0.1, '#f0a9bd', -0.02)]));
  const brows = [-1, 1].map((s) => {
    const brow = laid([{ geometry: new THREE.CapsuleGeometry(0.028, 0.17, 4, 8), matrix: place(0, 0, 0, { rz: Math.PI / 2 }), color: LINE, shade: [1, 1] }]);
    brow.position.set(s * 0.36, 0.37, front);
    looks.add(brow);
    return brow;
  });
  const mouths = {
    smile: laid([arc(0, -0.12, 0.17, Math.PI, Math.PI)]),
    // One side higher than the other: teasing.
    cheeky: laid([arc(0.03, -0.1, 0.2, Math.PI + 0.45, Math.PI - 0.55, 0.03), disc(0.215, -0.13, 0.036, LINE)]),
    hmm: laid([{ geometry: new THREE.CapsuleGeometry(0.03, 0.15, 4, 8), matrix: place(0.04, -0.2, front, { rz: Math.PI / 2 + 0.2 }), color: LINE, shade: [1, 1] }]),
    oh: laid([disc(0, -0.2, 0.075, LINE, 0, 1.2)]),
    grin: laid([{ geometry: new THREE.CircleGeometry(0.2, 24, Math.PI, Math.PI), matrix: place(0, -0.09, front), color: LINE, shade: [1, 1] }, { geometry: new THREE.CircleGeometry(0.11, 18, Math.PI, Math.PI), matrix: place(0, -0.19, front + 0.01, { sy: 0.6 }), color: '#f28fa2', shade: [1, 1] }]),
  };
  for (const mouth of Object.values(mouths)) looks.add(mouth);

  // The wisp: three puffs in a row, from the cloud's left side.
  const wisp = new THREE.Group();
  wisp.position.set(-1.72, -0.06, 0.12);
  const puff = laid([ball(0.17, -0.12, 0, 0, '#ffffff', { sz: 0.6 }, [0.84, 1], 18, 12), ball(0.15, -0.36, 0.02, 0.02, '#ffffff', { sz: 0.6 }, [0.86, 1], 18, 12), ball(0.21, -0.62, 0.05, 0.04, '#ffffff', { sz: 0.6 }, [0.88, 1], 20, 14)]);
  puff.material = fluff.material;
  wisp.add(puff);
  group.add(wisp);
  return { group, stuff: fluff.material, looks, eyes, middles, shut, brows, mouths, wisp };
}

/** The small bow of the last step: seven thin bands, red outermost, drawn from the left foot to the right. */
function bowGroup() {
  const group = new THREE.Group();
  group.scale.setScalar(BOW.away / FOCAL);
  const bands = RAINBOW.map((colour, i) => {
    const mesh = flat(new THREE.RingGeometry(BOW.out - (i + 1) * BOW.band, BOW.out - i * BOW.band + 0.4, BOW.parts, 1, Math.PI, -Math.PI), colour.sky);
    group.add(mesh);
    return mesh;
  });
  group.visible = false;
  return { group, bands };
}


/* ------------------------------------------------------------------ sun -- */

/** The sun: a round warm face with soft rays that turn. One across its disc is two; its place is its middle. */
function sunGroup() {
  const group = new THREE.Group();
  const rays = [];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2, long = i % 2 ? 0.34 : 0.56;
    rays.push({ geometry: petal(long, 0.15), matrix: place(Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0, { rz: a - Math.PI / 2 }), color: '#ffb534', shade: [1, 1] });
  }
  const turning = laid(rays);
  const LINE = '#a8551c';
  const disc = laid([
    { geometry: new THREE.CircleGeometry(1, 56), matrix: place(0, 0, 0.04), color: '#ffd23f', shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.86, 56), matrix: place(0, 0, 0.06), color: '#ffe066', shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.1, 20), matrix: place(-0.32, 0.16, 0.09, { sy: 1.2 }), color: LINE, shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.1, 20), matrix: place(0.32, 0.16, 0.09, { sy: 1.2 }), color: LINE, shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.034, 12), matrix: place(-0.285, 0.21, 0.11), color: '#fff6d8', shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.034, 12), matrix: place(0.355, 0.21, 0.11), color: '#fff6d8', shade: [1, 1] },
    { geometry: new THREE.RingGeometry(0.3, 0.375, 28, 1, Math.PI + 0.42, Math.PI - 0.84), matrix: place(0, -0.03, 0.09), color: LINE, shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.15, 20), matrix: place(-0.56, -0.16, 0.08), color: '#ffa860', shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.15, 20), matrix: place(0.56, -0.16, 0.08), color: '#ffa860', shade: [1, 1] },
  ]);
  group.add(turning, disc);
  return { group, turning };
}

/* ---------------------------------------------------------------- words -- */

/** The outlines the letters are cut from: the same file the lessons' solid words use. */
let outlines = null;
const loadLetters = () => (outlines ??= fetch('lib/fonts/letters-3d.json').then((r) => { if (!r.ok) throw new Error(`letters-3d.json: ${r.status}`); return r.json(); }));

/**
 * Every line that is written up: its rows (the key word between stars), the key
 * word's colour and its side's, and the key word in Hindi.
 */
const LINES = {
  title: { rows: ['*Rain Rain*', '*Go Away*'], ink: '#1557d6', side: '#0b2f7a', hindi: 'बारिश, बारिश, जाओ' },
  one: { rows: ['*Rain, rain,*', 'go away,'], ink: '#1557d6', side: '#0b2f7a', hindi: 'बारिश' },
  two: { rows: ['Come again', '*another day.*'], ink: '#7b2fbe', side: '#451a6e', hindi: 'किसी और दिन' },
  three: { rows: ['Little Johnny', 'wants to *play.*'], ink: '#d3191f', side: '#7a0c0c', hindi: 'खेलना' },
  four: { rows: ['Rain, rain,', '*go away!*'], ink: '#00757c', side: '#00464a', hindi: 'चली जाओ' },
  sun: { rows: ['The *sun*', 'is out!'], ink: '#e25a00', side: '#8a3600', hindi: 'धूप' },
  runs: { rows: ['Johnny runs', 'out to *play!*'], ink: '#d3191f', side: '#7a0c0c', hindi: 'खेलना' },
  bye: { rows: ['*Bye-bye,*', 'rain!'], ink: '#1557d6', side: '#0b2f7a', hindi: 'टाटा' },
};
const PLAIN = '#26355c', PLAIN_SIDE = '#0f1a38';

/** One character of the outlines as flat shapes, `pen` along the row, in em. Those the file lacks are made from what it has. */
function shapesOf(font, char, pen) {
  const path = new THREE.ShapePath(), k = 1 / font.unitsPerEm;
  const dot = (x, y, r) => { path.moveTo(x + r, y); for (let i = 1; i <= 16; i += 1) path.lineTo(x + r * Math.cos((-i / 16) * Math.PI * 2), y + r * Math.sin((-i / 16) * Math.PI * 2)); };
  if (char === '.') { dot(pen + 0.13, 0.06, 0.07); return [path.toShapes(false), 0.27]; }
  if (char === '!') {
    dot(pen + 0.14, 0.06, 0.07);
    path.moveTo(pen + 0.07, 0.72); path.lineTo(pen + 0.21, 0.72); path.lineTo(pen + 0.18, 0.21); path.lineTo(pen + 0.1, 0.21); path.lineTo(pen + 0.07, 0.72);
    return [path.toShapes(false), 0.3];
  }
  // A comma is an apostrophe let down to the line.
  const glyph = font.glyphs[char === ',' ? "'" : char];
  if (!glyph) return [[], 0.26];
  const x = (v) => v * k + pen, y = (v) => -v * k - (char === ',' ? 0.58 : 0);
  for (const c of glyph.commands) {
    if (c[0] === 'M') path.moveTo(x(c[1]), y(c[2]));
    else if (c[0] === 'L') path.lineTo(x(c[1]), y(c[2]));
    else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]));
    else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]), x(c[5]), y(c[6]));
  }
  return [path.toShapes(false), glyph.advance * k + 0.03];
}

/** A line in solid letters, its rows one under the other about one middle; its place is the top of its first row. */
function writing(font, { rows, ink, side }) {
  const em = WORDS.tall / 0.714, inks = { named: [], other: [] };
  rows.forEach((row, n) => {
    let pen = 0, named = false;
    const here = [];
    for (const char of row) {
      if (char === '*') { named = !named; continue; }
      const [shapes, wide] = shapesOf(font, char, pen);
      if (shapes.length) here.push([shapes, named ? 'named' : 'other']);
      pen += wide;
    }
    const spot = new THREE.Matrix4().makeScale(em, em, em).multiply(new THREE.Matrix4().makeTranslation(-pen / 2, -0.714 - n * (WORDS.row / em), 0));
    for (const [shapes, which] of here) {
      const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 1, curveSegments: 5 });
      inks[which].push({ geometry, matrix: spot, color: '#ffffff', shade: [1, 1] });
    }
  });
  return Object.entries(inks).filter(([, parts]) => parts.length).map(([which, parts]) => {
    const letters = laid(parts), normal = letters.geometry.getAttribute('normal'), dye = letters.geometry.getAttribute('color');
    const face = new THREE.Color(which === 'named' ? ink : PLAIN), edge = new THREE.Color(which === 'named' ? side : PLAIN_SIDE);
    for (let i = 0; i < normal.count; i += 1) { const c = normal.getZ(i) > 0.5 ? face : edge; dye.setXYZ(i, c.r, c.g, c.b); }
    return letters;
  });
}

/** The Hindi's own writing face: fetched, so that every matra sits where it should on every headset. */
const FACE = 'BaarishDevanagari';
let writingFace = null;
/** Pixels to a metre on a card. */
const DOTS = 230;

function rounded(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}

/** One card, `tall` metres high: `text` in Hindi, its edge in `edge`. */
function nameCard(text, edge, tall) {
  const font = `${Math.round(tall * 0.66 * DOTS)}px "${FACE}", "Noto Sans Devanagari", sans-serif`;
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const wide = probe.measureText(text).width / DOTS + tall * 0.56;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(wide * DOTS); canvas.height = Math.round(tall * DOTS);
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, rim = Math.round(H * 0.075);
  c.fillStyle = edge;
  rounded(c, 0, 0, W, H, H * 0.24); c.fill();
  c.fillStyle = '#ffffff'; rounded(c, rim, rim, W - 2 * rim, H - 2 * rim, H * 0.24 - rim); c.fill();
  c.font = font; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = '#1f2d3d'; c.strokeStyle = '#1f2d3d'; c.lineWidth = H * 0.014; c.lineJoin = 'round';
  c.strokeText(text, W / 2, H * 0.715);
  c.fillText(text, W / 2, H * 0.715);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false, fog: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* ---------------------------------------------------------------- poses -- */

/** The language the class is hearing: from the clip the narrator plays, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

/** Up and down again, once, between two moments. */
const bell = (t, start, end) => (t <= start || t >= end ? 0 : Math.sin((Math.PI * (t - start)) / (end - start)));
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

/** Johnny standing easy at a spot: hands (in his own metres, L is on the class's left), wrists, head, legs. */
const stood = (spot = DRY) => ({
  x: spot.x, y: 0, z: spot.z, yaw: 0, lean: 0, pitch: 0, sag: 0, squash: 0,
  up: 0, side: 0, tilt: 0, brow: 0, point: 0,
  L: [-0.2, 0.325, 0.06], R: [0.2, 0.325, 0.06], lr: [0, 0], rr: [0, 0], le: 0, re: 0,
  run: 0, phase: 0, tuck: 0, ball: [0, 0, 0], roll: 0,
  mouth: 'smile', eyes: 'open',
});

/** A place in Johnny's own metres, in the stand's. */
const rooted = (p, [x, y, z]) => {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  return [p.x + TALL * (x * c + z * s), p.y + TALL * y, p.z + TALL * (z * c - x * s)];
};
/** The ball under his arm; in both hands before him, `h` high; and on the grass by his foot. */
const tucked = (p) => { p.L = [-0.245, 0.39, 0.185]; p.lr = [-0.5, 0]; p.ball = rooted(p, [-0.232, 0.405, 0.055]); return p; };
const inHands = (p, h, out = 0.27) => {
  p.L = [-0.118, h - 0.02, out - 0.04]; p.R = [0.118, h - 0.02, out - 0.04];
  p.le = p.re = 0.25;
  p.ball = rooted(p, [0, h, out]);
  return p;
};
const put = (p) => { p.ball = [DRY.x - 0.36, 0.035 + BALL * TALL, DRY.z + 0.16]; return p; };
/** Looking up at the cloud. */
const atCloud = (p, k = 1) => { p.up = 0.4 * k; p.side = 0.62 * k; return p; };
/** A hand that shoos: `g` 0 drawn in, 1 flung out. */
const SHOO = { in: [0.25, 0.56, 0.2], out: [0.42, 0.72, 0.06] };
const flung = (k, each, count) => (k < 0 || k > each * count ? 0 : Math.sin(Math.PI * frac(k / each)) ** 2);

/** Each act: a whole pose at second `k` of it. `span` is how long it has. */
const ACTS = {
  idle: () => { const p = tucked(stood()); p.brow = -0.2; return p; },
  wait: (k) => { const p = put(stood()); atCloud(p, 0.55 * during(k, 0.4, 60, 0.6)); p.brow = -0.7; p.mouth = 'glum'; return p; },
  hello: (k) => {
    const p = tucked(stood());
    p.R = [0.375 + 0.035 * Math.sin(k * 9), 0.725, 0.05]; p.rr = [0, 0.5 * Math.sin(k * 9)]; p.re = 0.2;
    p.y = 0.05 * jumps(k, 0.3, 3, 0.42);
    p.mouth = 'laugh'; p.brow = 0.6; p.tilt = 0.07 * Math.sin(k * 4.5);
    return p;
  },
  // A hand out past the umbrella, to feel the rain; then up at the cloud.
  feel: (k) => {
    const p = tucked(stood());
    p.R = [0.4, 0.5, 0.12]; p.rr = [-1.2, 0.3]; p.re = -0.1;
    atCloud(p, 0.5 + 0.5 * smooth((k - 0.9) / 0.5));
    p.mouth = k < 1.6 ? 'oh' : 'smile'; p.brow = 0.4;
    return p;
  },
  rain: (k) => {
    const p = tucked(stood());
    atCloud(p); p.lean = -0.03; p.mouth = 'oh'; p.brow = 0.7;
    // The free hand shows us the cloud, well clear of his face.
    p.R = [0.35, 0.745 + 0.015 * Math.sin(k * 6), 0.02]; p.point = 1; p.re = 0.1;
    return p;
  },
  away: (k) => {
    const p = tucked(stood());
    const g = flung(k, 0.56, 2);
    p.R = mix3(SHOO.in, SHOO.out, g); p.rr = [0, lerp(1.0, -0.7, g)]; p.re = 0.25;
    atCloud(p, 0.85); p.lean = -0.07 * g; p.brow = -0.35; p.mouth = 'call';
    if (k > 1.2) p.mouth = 'smile';
    return p;
  },
  // A curled hand that draws in, palm to himself, again and again.
  again: (k) => {
    const p = tucked(stood());
    const g = 0.5 - 0.5 * Math.cos(k * 9.5);
    p.R = mix3([0.36, 0.67, 0.2], [0.27, 0.55, 0.2], g); p.rr = [lerp(0.3, 1.5, g), 0.2]; p.re = 0.1;
    atCloud(p, 0.75); p.mouth = 'laugh'; p.brow = 0.55; p.tilt = -0.08;
    return p;
  },
  // Another day: one finger, far off to the side.
  day: (k) => {
    const p = tucked(stood());
    p.R = [0.42, 0.61 + 0.02 * Math.sin(k * 6), 0.06]; p.point = 1; p.re = 0.1;
    p.side = k < 1.0 ? 0.85 : lerp(0.85, 0.3, smooth((k - 1.0) / 0.4)); p.up = 0.1;
    p.lean = -0.09; p.mouth = 'smile'; p.brow = 0.5;
    return p;
  },
  johnny: (k) => {
    const p = tucked(stood());
    const g = Math.abs(Math.sin(k * 7));
    p.R = [0.035, 0.475, lerp(0.155, 0.215, g)]; p.rr = [-0.2, -0.9]; p.re = 0.1;
    p.mouth = 'laugh'; p.brow = 0.5; p.tilt = 0.08; p.up = 0.03;
    return p;
  },
  // The ball in both hands, up; one bounce on the dry grass; and caught.
  play: (seconds, span) => {
    // When the voice leaves little room (the whole rhyme said through) it is the same act, quicker.
    const p = stood(), k = seconds * Math.max(1, 1.32 / span);
    const lift = 0.03 * bell(k, 0.05, 0.55), out = 0.27;
    inHands(p, 0.47 + lift);
    if (k > 0.55) {
      const j = clamp01((k - 0.55) / 0.75), floor = BALL + 0.03, high = 0.47;
      const h = floor + (high - floor) * (1 - (j < 0.5 ? 1 - (1 - j * 2) ** 2 : 1 - (j * 2 - 1) ** 2));
      const reach = Math.min(high, Math.max(0.4, h + 0.03));
      inHands(p, reach, out);
      // It lands close by his toes: further out it would be under the caption bar.
      p.ball = rooted(p, [0, h, out - 0.08 * bell(j, 0, 1)]);
      p.up = -0.3 * bell(j, 0, 1); p.y = 0.03 * bell(j, 0.6, 1);
    }
    p.mouth = 'laugh'; p.brow = 0.6;
    return p;
  },
  // Out at the wet grass and the puddles; a big breath; and the shoulders go down.
  sigh: (k, span) => {
    const q = clamp01(k / Math.min(span, 1.9));
    const p = inHands(stood(), lerp(0.45, 0.37, smooth((q - 0.45) / 0.4)));
    p.side = 0.6; p.up = lerp(-0.02, -0.28, smooth((q - 0.4) / 0.4));
    p.sag = lerp(-0.6 * bell(q, 0, 0.5), 1, smooth((q - 0.42) / 0.35));
    p.brow = -1; p.mouth = q > 0.42 && q < 0.8 ? 'puff' : 'glum'; p.tilt = -0.09 * smooth((q - 0.4) / 0.4);
    return p;
  },
  // The ball is put down by his foot.
  down: (k) => {
    const p = put(stood());
    p.pitch = 0.22 * bell(k, 0, 0.7); p.L = mix3([-0.26, 0.27, 0.14], [-0.2, 0.325, 0.06], smooth((k - 0.35) / 0.4));
    atCloud(p, 0.6 * smooth((k - 0.6) / 0.4)); p.brow = -0.7; p.mouth = 'glum';
    return p;
  },
  call: (k) => {
    const p = put(stood());
    p.L = [-0.15, 0.69, 0.2]; p.R = [0.19, 0.69, 0.17]; p.lr = [0, 0.35]; p.rr = [0, -0.35]; p.le = p.re = 0.1;
    p.up = 0.2; p.side = 0.12; p.lean = 0.02; p.pitch = -0.06; p.mouth = 'call'; p.brow = 0.7;
    p.y = 0.025 * Math.abs(Math.sin(k * 5));
    return p;
  },
  shoo: (k) => {
    const p = put(stood());
    const g = flung(k, 0.56, 3);
    p.R = mix3([0.23, 0.54, 0.2], [0.41, 0.74, 0.08], g); p.L = mix3([-0.23, 0.54, 0.2], [-0.4, 0.74, 0.1], g);
    p.rr = [0, lerp(1.0, -0.7, g)]; p.lr = [0, lerp(-1.0, 0.7, g)]; p.le = p.re = 0.25;
    atCloud(p, 0.7); p.y = 0.04 * g; p.mouth = 'call'; p.brow = 0.2;
    if (k > 1.68) { p.mouth = 'smile'; p.brow = 0.6; }
    return p;
  },
  // The cloud is going. Can it be? His hands come together in hope.
  watch: (k) => {
    const p = put(stood());
    p.L = [-0.035, 0.5, 0.19]; p.R = [0.035, 0.5, 0.19]; p.lr = [-1.5, 0.5]; p.rr = [-1.5, -0.5];
    atCloud(p); p.side = lerp(0.62, 0.8, smooth(k / 3)); p.mouth = k > 1.0 ? 'laugh' : 'smile'; p.brow = 1;
    p.y = 0.03 * jumps(k, 1.4, 3, 0.4);
    return p;
  },
  // A hand out, palm up: no more drops.
  dry: () => {
    const p = put(stood());
    p.R = [0.4, 0.5, 0.12]; p.rr = [-1.2, 0.3]; p.L = [-0.35, 0.5, 0.12]; p.lr = [-1.2, -0.3];
    p.up = 0.3; p.side = 0.35; p.mouth = 'oh'; p.brow = 1;
    return p;
  },
  sun: (k) => {
    const p = put(stood());
    const w = Math.sin(k * 9);
    p.R = [0.33 + 0.03 * w, 0.79, 0.05]; p.L = [-0.33 + 0.03 * w, 0.79, 0.05]; p.le = p.re = 0.3;
    p.y = 0.07 * jumps(k, 0.1, 6, 0.42); p.up = 0.16; p.side = 0.3; p.mouth = 'laugh'; p.brow = 1;
    return p;
  },
  runout: (k) => ran(k, DRY, OPEN),
  skip: (k) => ran(k, DRY, OPEN),
  back: (k) => ran(k - 0.35, SPLASH, DRY),
  // The ball is thrown down, flies up higher than his head, and comes back to his hands.
  toss: (k) => {
    const p = stood(OPEN), floor = 0.035 + BALL * TALL, held = [0, 0.5, 0.27];
    if (k < 0.45) return Object.assign(inHands(p, lerp(0.42, 0.56, smooth(k / 0.4))), { mouth: 'laugh', brow: 0.7 });
    inHands(p, 0.5);
    const start = rooted(p, [0, 0.56, 0.27]), end = rooted(p, held);
    let y;
    if (k < 0.62) y = lerp(start[1], floor, ((k - 0.45) / 0.17) ** 1.4);
    else {
      const j = clamp01((k - 0.62) / 1.25), top = 1.7;
      // Up fast and slow at the top; it is caught on its way down.
      const u = j * 1.78;
      y = floor + (top - floor) * (1 - (1 - u) ** 2);
      if (j >= 1) y = end[1];
    }
    const flying = during(k, 0.5, 1.75, 0.22);
    // Beside his face, not across it.
    p.ball = [start[0] + 0.27 * during(k, 0.4, 1.98, 0.3), y, start[2] + 0.02]; p.roll = k * 5;
    p.L = mix3(p.L, [-0.26, 0.74, 0.16], flying); p.R = mix3(p.R, [0.34, 0.72, 0.14], flying);
    p.up = 0.5 * during(k, 0.65, 1.75, 0.2); p.mouth = 'laugh'; p.brow = 0.8;
    p.y = 0.06 * bell(k, 0.62, 1.0) + 0.05 * jumps(k, 2.0, 2, 0.36);
    p.eyes = k > 2.0 && k < 2.7 ? 'happy' : 'open';
    return p;
  },
  // One leap into the puddle, and two jumps in it.
  jump: (k) => {
    const [first, second, third] = LANDS;
    const j = clamp01((k - 0.12) / (first - 0.12));
    const p = stood({ x: lerp(OPEN.x, SPLASH.x, j), z: lerp(OPEN.z, SPLASH.z, j) });
    const hop = 0.25 * bell(k, 0.12, first) + 0.17 * bell(k, first + 0.3, second) + 0.22 * bell(k, second + 0.3, third);
    p.y = hop; p.tuck = hop * 3.2; p.yaw = 0.5 * bell(k, 0, first);
    p.squash = LANDS.reduce((sum, at) => sum + bell(k, at - 0.03, at + 0.26), 0) + 0.7 * bell(k, 0, 0.13);
    tucked(p);
    p.R = mix3([0.33, 0.6, 0.1], [0.32, 0.8, 0.05], clamp01(hop * 4)); p.re = 0.3;
    p.mouth = 'laugh'; p.brow = 0.9; p.eyes = LANDS.some((at) => k > at - 0.05 && k < at + 0.45) ? 'happy' : 'open';
    return p;
  },
  // Laughing in the puddle: he shows us the ball, and stamps.
  glad: (k) => {
    const p = tucked(stood(SPLASH));
    p.R = [0.37 + 0.035 * Math.sin(k * 7), 0.73, 0.05]; p.rr = [0, 0.4 * Math.sin(k * 7)]; p.re = 0.25;
    p.y = 0.05 * jumps(k, 0.4, 2, 0.45); p.mouth = 'laugh'; p.brow = 0.6; p.tilt = 0.07 * Math.sin(k * 3.5);
    p.eyes = k < 0.9 ? 'happy' : 'open';
    return p;
  },
  // He pats the ball down and it comes back up, again and again.
  bounce: (k) => {
    const p = stood(OPEN);
    const each = 0.62, j = frac(k / each), floor = BALL + 0.03, high = 0.41;
    const h = floor + (high - floor) * (1 - (j < 0.5 ? 1 - (1 - j * 2) ** 2 : 1 - (j * 2 - 1) ** 2));
    p.ball = rooted(p, [0.2, h, 0.24]); p.roll = k * 2;
    p.R = [0.21, Math.max(0.43, Math.min(0.55, h + BALL + 0.045)), 0.22]; p.rr = [-1.3, 0]; p.re = 0.2;
    p.L = [-0.3, 0.45, 0.05];
    p.y = 0.02 * bell(j, 0.7, 1); p.up = -0.05; p.side = 0.12; p.mouth = 'laugh'; p.brow = 0.6;
    return p;
  },
  byecloud: (k) => {
    const p = tucked(stood(OPEN));
    p.R = [0.35 + 0.07 * Math.sin(k * 8), 0.775, 0.0]; p.rr = [0, 0.5 * Math.sin(k * 8)]; p.re = 0.25;
    p.up = 0.3; p.side = 0.8; p.yaw = 0.25; p.mouth = 'laugh'; p.brow = 0.7;
    return p;
  },
  easy: () => { const p = tucked(stood(OPEN)); p.mouth = 'laugh'; p.brow = 0.4; return p; },
  byeus: (k) => {
    const p = tucked(stood(OPEN));
    p.R = [0.375 + 0.035 * Math.sin(k * 8), 0.725, 0.05]; p.rr = [0, 0.5 * Math.sin(k * 8)]; p.re = 0.2;
    p.y = 0.05 * jumps(k, 0.3, 3, 0.44); p.mouth = 'laugh'; p.brow = 0.6; p.tilt = 0.07 * Math.sin(k * 4);
    return p;
  },
};
/** When his feet come down in the puddle, in seconds of `jump`. */
const LANDS = [0.72, 1.6, 2.6];

/** A run from one place to another, the ball under his arm: he turns, runs, and turns back to us. */
function ran(k, a, b) {
  const over = 1.35, j = smooth(k / over), way = Math.sign(b.x - a.x);
  const p = stood({ x: lerp(a.x, b.x, j), z: lerp(a.z, b.z, j) });
  const going = during(k, 0, over, 0.22);
  p.yaw = way * 1.05 * going; p.run = going; p.phase = k * 15; p.y = 0.05 * going * Math.abs(Math.cos(k * 15));
  p.pitch = 0.14 * going;
  tucked(p);
  p.R = mix3([0.2, 0.34, 0.08], [0.21, 0.46 + 0.03 * Math.cos(k * 15), 0.05 + 0.15 * Math.sin(k * 15)], going);
  p.mouth = 'laugh'; p.brow = 0.8;
  return p;
}

/** Glide from one pose into another. Faces change half way. */
function glide(a, b, k) {
  if (k >= 1 || !a) return b;
  const out = { ...b };
  for (const key of Object.keys(b)) {
    if (typeof b[key] === 'number') out[key] = lerp(a[key], b[key], k);
    else if (Array.isArray(b[key])) out[key] = mix3(a[key], b[key], k);
    else out[key] = k < 0.5 ? a[key] : b[key];
  }
  // The legs' swing is not something to glide: it would spin them.
  out.phase = b.phase || a.phase;
  // A ball that changes place goes over in a little arc.
  out.ball[1] += 0.12 * Math.min(1, Math.hypot(a.ball[0] - b.ball[0], a.ball[1] - b.ball[1])) * Math.sin(Math.PI * k);
  return out;
}

/** What the cloud's face does with each act: its mouth, how it tips, its brows (in, out), and where it looks. */
const CLOUD_LOOKS = {
  feel: { mouth: 'cheeky', brow: 0.4 }, rain: { mouth: 'grin', brow: 0.6 }, away: { mouth: 'cheeky', brow: 0.3, tip: 0.05 },
  again: { mouth: 'smile', brow: 0.5 }, day: { mouth: 'hmm', brow: 0.9, tip: 0.17, look: [0.5, 1] },
  johnny: { mouth: 'smile', brow: 0.3 }, play: { mouth: 'oh', brow: 0.7 }, sigh: { mouth: 'hmm', brow: -0.7, tip: -0.06 }, down: { mouth: 'hmm', brow: -0.7 }, wait: { mouth: 'smile', brow: -0.5 },
  call: { mouth: 'oh', brow: 1 }, shoo: { mouth: 'smile', brow: 0.4 }, back: { mouth: 'cheeky', brow: 0.6 },
};
/** The line that is written up as each act begins. */
const WRITTEN = { feel: 'title', back: 'title', rain: 'one', away: 'one', again: 'two', day: 'two', johnny: 'three', play: 'three', call: 'four', shoo: 'four', sun: 'sun', runout: 'runs', byecloud: 'bye' };

/* ----------------------------------------------------------------- play -- */

const WET = new THREE.Color('#b6c0d4'), FAIR = new THREE.Color('#ffffff');
const still = new THREE.Matrix4(), NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);

AFRAME.registerComponent('baarishnatak', {
  schema: {
    /** Where the class's eyes are, in the stand's own metres. */
    eye: { type: 'vec3', default: { x: 0, y: 0.8, z: 2.7 } },
    /** { en: [[[act, second], …] for step 1, … for step 2, …], hi: …, mr: …, or: … } */
    acts: { default: {}, parse: (v) => (typeof v === 'string' ? JSON.parse(v || '{}') : v), stringify: JSON.stringify },
  },

  init() {
    const { eye } = this.data;
    this.seen = (px, py, away) => new THREE.Vector3(eye.x + ((px - 640) / FOCAL) * away, eye.y + ((360 - py) / FOCAL) * away, eye.z - away);
    this.root = new THREE.Group();
    this.pages = { rain: new THREE.Color(PAGE.rain), sun: new THREE.Color(PAGE.sun) };
    this.page = flat(new THREE.SphereGeometry(38, 24, 16), PAGE.rain, { side: THREE.BackSide, depthWrite: false });
    this.page.renderOrder = -9;
    this.root.add(this.page, standGroup(), umbrellaGroup());
    this.puddles = PUDDLES.map((at) => { const p = puddleGroup(at); this.root.add(p.group); return p; });

    this.johnny = makeJohnny();
    this.ball = ballMesh();
    this.cloud = makeCloud();
    this.sun = sunGroup();
    this.sun.group.position.copy(this.seen(SUN.x, SUN.y, SUN.away));
    this.bow = bowGroup();
    this.bow.group.position.copy(this.seen(BOW.x, BOW.y, BOW.away));
    this.root.add(this.johnny.group, this.ball, this.cloud.group, this.sun.group, this.bow.group);

    // The rain: drops, and the two small beads each breaks into. The last beads are the splash's.
    const tear = new THREE.LatheGeometry([[0.001, -1], [0.55, -0.85], [0.9, -0.45], [1, 0], [0.82, 0.55], [0.45, 1.3], [0.14, 2.1], [0.001, 2.45]].map(([r, h]) => new THREE.Vector2(r, h)), 10);
    const many = (geometry, color, count) => {
      const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false }), count);
      mesh.userData.castShadow = mesh.userData.receiveShadow = false;
      mesh.frustumCulled = false;
      this.root.add(mesh);
      return mesh;
    };
    this.drops = many(tear, '#2f86e6', RAIN.drops);
    this.beads = many(new THREE.SphereGeometry(1, 8, 6), '#5aa6f0', RAIN.drops * 2);
    this.spray = many(new THREE.SphereGeometry(1, 8, 6), '#4fa3ee', 34);
    const random = chance(11);
    this.fall = [];
    for (let i = 1; this.fall.length < RAIN.drops; i += 1) {
      // Spread evenly across and in time, so no two fall in file. Each falls from where the cloud's underside is SEEN, so none starts before its face.
      const z = lerp(RAIN.back, RAIN.front, random()), across = frac(i * 0.618034) * 2 - 1, away = eye.z - z;
      const wide = { across, away, z, phase: frac(i * 0.754878), every: 1.25 + random() * 0.3, share: random(), turn: random() * 6.28 };
      const x = eye.x + ((CLOUD.home[0] + across * CLOUD.half - 640) / FOCAL) * away - RAIN.wind * 1.4;
      // None falls between the class and Johnny in his dry place: over his face a drop is a tear.
      if (z > 0.2 && Math.abs((x + 0.08 - eye.x) / away - (DRY.x - eye.x) / (eye.z - DRY.z)) < 0.24) continue;
      if ((x / (STAND.rx - 0.15)) ** 2 + (z / (STAND.rz - 0.08)) ** 2 < 1) this.fall.push(wide);
    }
    // The splash: high at his sides and behind him, low before him, so his face and shirt stay clear.
    this.flung = [...Array(34)].map((_, i) => ({ a: (i / 34) * Math.PI * 2 + random() * 0.3, fast: 0.6 + random() * 0.6, high: (0.45 + random() * 0.5) * (Math.sin((i / 34) * Math.PI * 2) > 0.35 ? 0.45 : 1), size: 0.02 + random() * 0.018 }));

    // Sparkles on the puddles and the wet grass when the sun comes.
    const spark = sparkGeometry();
    this.sparks = [[0.7, 0.12, 0.62, 0.2], [1.25, 0.12, 0.7, 0.17], [1.62, 0.12, -0.04, 0.2], [1.9, 0.12, -0.06, 0.14], [-1.75, 0.12, 0.5, 0.15], [0.1, 0.12, -0.5, 0.15], [2.1, 0.14, 0.3, 0.15]].map(([x, y, z, size]) => {
      const mesh = flat(spark, '#ffffff');
      mesh.position.set(x, y, z);
      mesh.userData.size = size;
      this.root.add(mesh);
      return mesh;
    });

    this.lines = {};
    loadLetters().then((font) => {
      if (this.left) return;
      const { x, top, away } = WORDS;
      const place = this.seen(x, top, away);
      for (const [key, line] of Object.entries(LINES)) {
        const group = new THREE.Group();
        group.position.copy(place);
        group.add(...writing(font, line));
        group.visible = false;
        this.root.add(group);
        this.lines[key] = group;
      }
      writingFace ??= new FontFace(FACE, 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((loaded) => { document.fonts.add(loaded); });
      return writingFace.catch((error) => console.error('[baarishnatak] could not load the Hindi face', error)).then(() => {
        if (this.left) return;
        const lower = ((WORDS.top - WORDS.cardTop) / FOCAL) * away;
        for (const [key, line] of Object.entries(LINES)) {
          const card = nameCard(line.hindi, line.ink, WORDS.card);
          card.position.set(0, lower - WORDS.card / 2, 0.02);
          this.lines[key].add(card);
        }
      });
    }).catch((error) => console.error('[baarishnatak] could not load the letters', error));

    this.el.setObject3D('life', this.root);
  },

  /** The acts of one step in the language that is playing. */
  actsOf(step) {
    const { acts } = this.data;
    return (acts[this.lang] ?? acts.en)?.[step - 1] ?? [];
  },
  /** When an act first begins in a step. The cloud obeys the first call with both arms, so what comes after sends it on its way. */
  when(step, name) {
    return this.actsOf(step).find(([act]) => act === name)?.[1] ?? 99;
  },

  tick() {
    const step = Math.min(8, Math.max(1, stepNumber())), t = stepSeconds(), now = lessonSeconds();
    this.lang = spoken();
    const acts = this.actsOf(step);
    let n = 0;
    while (n + 1 < acts.length && acts[n + 1][1] <= t) n += 1;
    const [act, at] = acts[n] ?? ['idle', 0];
    this.now = { act, k: Math.max(0, t - at), span: (acts[n + 1]?.[1] ?? 99) - at };
    this.weather(step, t, now);
    this.words(step, t, acts, n);
    this.act(step, t, now, acts, n);
    this.sky(step, t, now);
    this.rain(step, t, now);
  },

  /** The words over the stand: the line of the act that is playing, or of the last act that had one. */
  words(step, t, acts, n) {
    let key = null, since = 0;
    for (let i = 0; i <= n; i += 1) {
      const next = step === 7 && acts[i]?.[0] === 'sun' ? null : WRITTEN[acts[i]?.[0]];
      if (next && next !== key) { key = next; since = acts[i][1]; }
    }
    // A line that a whole step is about stands from the step's beginning.
    if (step >= 2 && step <= 5) { key = ['one', 'two', 'three', 'four'][step - 2]; since = 0; }
    for (const [name, group] of Object.entries(this.lines)) {
      group.visible = name === key;
      if (group.visible) group.scale.setScalar(0.7 + 0.3 * popped(t, since, 0.35));
    }
  },

  /** How hard it rains at second `t` of a step, 0 to 1. A second before a step began is the end of the step before. */
  raining(step, t) {
    if (step === 8) return 0;
    if (step === 6) return 0.3 * (1 - smooth((t - 0.1) / 1.2));
    const gone = step === 5 || step === 7 ? this.when(step, 'shoo') : 99;
    let level = step === 7 ? 0.68 * smooth((t - 0.9) / 0.9) : 0.68;
    for (const [act, at] of this.actsOf(step)) if (act === 'rain' || act === 'call') level += 0.32 * smooth(Math.min((t - at + 0.1) / 0.4, (at + 1.9 - t) / 0.7));
    return Math.min(1, level) * lerp(1, step === 5 ? 0.3 : 0, smooth((t - gone - 1.2) / 2.6));
  },

  /** The page's colour, the sun, the puddles and the sparkles. */
  weather(step, t, now) {
    const sunny = this.when(6, 'sun'), gone = this.when(step, 'shoo');
    let fair = 0;
    if (step === 5) fair = 0.22 * smooth((t - gone - 1.4) / 3.2);
    if (step === 6) fair = lerp(0.22, 1, smooth((t - sunny + 0.6) / 3));
    if (step === 7) fair = Math.max(1 - smooth((t - 0.2) / 2.2), smooth((t - gone - 1.6) / 3.4));
    if (step === 8) fair = 1;
    this.fair = fair;
    this.page.material.color.copy(this.pages.rain).lerp(this.pages.sun, fair);
    this.page.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;

    let out = 0;
    if (step === 6) out = popped(t, sunny - 0.25, 0.9);
    if (step === 7) out = Math.max(1 - smooth((t - 0.5) / 0.9), popped(t, gone + 2.6, 0.9));
    if (step === 8) out = 1;
    const { group, turning } = this.sun;
    group.visible = out > 0.01;
    group.scale.setScalar(Math.max(0.01, (SUN.disc / FOCAL) * SUN.away * out * (1 + 0.025 * Math.sin(now * 1.8))));
    group.rotation.z = 0.06 * Math.sin(now * 1.1);
    turning.rotation.z = now * 0.22;

    const wet = this.raining(step, t);
    this.puddles.forEach(({ rings }, p) => rings.forEach((ring, i) => {
      const k = frac(now / 1.3 + i * 0.27 + p * 0.4);
      let size = 0.15 + 0.85 * k, strength = 0.95 * (1 - k) * Math.min(1, wet * 1.4);
      // Where he lands, one ring runs right out to the puddle's edge.
      if (p === 0 && i === 2) {
        const since = this.splashed(step, t);
        if (since < 0.8) { size = 0.4 + 1.6 * (since / 0.8); strength = 1 - since / 0.8; }
      }
      ring.scale.set(ring.userData.wide[0] * size, ring.userData.wide[1] * size, 1);
      ring.material.opacity = strength;
      ring.visible = strength > 0.02;
    }));

    const glad = step === 6 ? smooth((t - sunny - 0.2) / 0.6) : step === 7 ? smooth((t - gone - 3) / 0.6) : step === 8 ? 1 : 0;
    this.sparks.forEach((mesh, i) => {
      const k = glad * Math.max(0, Math.sin(now * 2.4 + i * 1.9)) ** 3;
      mesh.visible = k > 0.03;
      mesh.scale.setScalar(mesh.userData.size * Math.max(0.01, k));
      mesh.rotation.z = 0.4 * Math.sin(now * 1.5 + i);
    });

    // The small bow, at the goodbye.
    const drawn = step === 8 ? smooth((t - 0.3) / 1.6) : 0;
    this.bow.group.visible = drawn > 0;
    this.bow.bands.forEach((mesh) => mesh.geometry.setDrawRange(0, Math.round(BOW.parts * drawn) * 6));
  },

  /** Seconds since his feet last came down in the puddle. */
  splashed(step, t) {
    if (step !== 6) return 99;
    const from = this.when(6, 'jump');
    return LANDS.reduce((least, at) => (t >= from + at ? Math.min(least, t - from - at) : least), 99);
  },

  /** Johnny and his ball. */
  act(step, t, now, acts, n) {
    const { act, k, span } = this.now;
    let before = null;
    if (n > 0) { const [was, at] = acts[n - 1]; before = ACTS[was](t - at, acts[n][1] - at); }
    else if (step > 1) { const last = this.actsOf(step - 1).at(-1); if (last) before = ACTS[last[0]](20 + t, 99); }
    const p = glide(before, ACTS[act](k, span), smooth(k / 0.3));

    const { group, body, chest, head, face: f, arms, legs } = this.johnny;
    const breath = Math.sin(now * 2.1);
    group.position.set(p.x, 0.034 + p.y, p.z);
    group.rotation.set(0, p.yaw, 0);
    group.scale.set(TALL * (1 + 0.07 * p.squash), TALL * (1 - 0.1 * p.squash), TALL * (1 + 0.07 * p.squash));
    body.rotation.set(p.pitch, 0, p.lean + 0.012 * Math.sin(now * 1.1));
    chest.scale.y = 1 + 0.006 * breath - 0.03 * p.sag;
    head.position.y = 0.61 - 0.026 * p.sag + 0.002 * breath;
    head.rotation.set(-p.up, p.side, p.tilt);
    arms.forEach((arm) => { arm.upper.position.y = 0.552 - 0.03 * p.sag; });
    bend(arms[0], p.L, p.lr, p.le); bend(arms[1], p.R, p.rr, p.re);
    arms[1].finger.visible = p.point > 0.5;
    legs.forEach(({ hip, knee }, i) => {
      const swing = Math.sin(p.phase + i * Math.PI) * p.run;
      hip.rotation.x = 0.85 * swing - 0.9 * p.tuck - 0.25 * Math.max(0, p.squash);
      knee.rotation.x = p.run * (0.5 + 0.6 * Math.cos(p.phase + i * Math.PI)) + 1.5 * p.tuck + 0.5 * Math.max(0, p.squash);
    });

    // The face. He blinks now and then.
    const blink = frac(now / 3.7) > 0.967;
    f.open.visible = p.eyes === 'open' && !blink; f.happy.visible = !f.open.visible;
    f.middles.position.set(Math.sign(p.side) * clamp01(Math.abs(p.side) / 0.5) * f.reach, Math.sign(p.up) * clamp01(Math.abs(p.up) / 0.35) * f.reach * 0.75, 0);
    for (const [name, mouth] of Object.entries(f.mouths)) mouth.visible = name === p.mouth;
    f.brows.forEach((brow, i) => {
      const s = i ? 1 : -1;
      brow.position.y = brow.userData.y + 0.018 * Math.max(0, p.brow);
      brow.rotation.z = s * (0.5 * Math.min(0, p.brow) - 0.1);
    });

    this.ball.position.set(...p.ball);
    this.ball.rotation.set(0.35 + p.roll, 0.3, 0.45);
  },

  /** The cloud: where it is, what its face does, and its wisp. */
  sky(step, t, now) {
    const { group, stuff, looks, eyes, middles, shut, brows, mouths, wisp } = this.cloud;
    const { act, k } = this.now;
    const gone = this.when(step, 'shoo');
    let where = CLOUD.home;
    if (step === 5) where = mix3(CLOUD.home, CLOUD.drift, smooth((t - gone - 1.9) / 3.2));
    if (step === 6) where = mix3(CLOUD.drift, CLOUD.corner, smooth((t - 0.1) / 2.2));
    if (step === 7) where = t < gone ? mix3(CLOUD.corner, CLOUD.home, smooth((t - 0.2) / 1.7)) : mix3(CLOUD.home, CLOUD.corner, smooth((t - gone - 1.9) / 3));
    if (step === 8) where = CLOUD.corner;
    this.over = where;
    const small = where[2] < 0.6;
    group.position.copy(this.seen(where[0], where[1] + 4 * Math.sin(now * 1.2), CLOUD.away));
    // As it lets the rain go it swells and shrinks a little.
    group.scale.setScalar(CLOUD.size * where[2] * (1 + 0.012 * Math.sin(now * 2.3)));
    stuff.color.copy(WET).lerp(FAIR, this.fair * 0.9);

    let look = CLOUD_LOOKS[act] ?? { mouth: small || step >= 6 ? 'grin' : 'cheeky', brow: 0.3 };
    let wave = 0, nod = 0;
    if (t > gone) {
      // Shooed with both arms, it nods, waves its wisp, and goes.
      const s = t - gone;
      nod = bell(s, 0.75, 1.15) + bell(s, 1.2, 1.6);
      wave = during(s, 1.6, step === 5 ? 5.4 : 4.6, 0.35);
      if (s > 0.6) look = { mouth: 'grin', brow: 0.6 };
    }
    if (step === 6) wave = Math.max(wave, during(t, -1, 1.6, 0.4) * 0.9);
    if (step === 8) wave = during(t, this.when(8, 'byecloud') - 0.1, 7.2, 0.35);
    const settle = smooth(k / 0.35), tip = (look.tip ?? 0) * settle;
    group.rotation.z = -tip + 0.025 * Math.sin(now * 0.9);
    looks.position.set(0.08, 0.06 - 0.16 * nod, 0);
    const blink = frac(now / 4.3 + 0.4) > 0.965;
    const smiling = (small && step === 8) || blink;
    shut.visible = smiling; eyes.visible = middles.visible = !smiling;
    const [lx, ly] = look.look ?? [-0.75, -0.8];
    middles.position.set(0.055 * lx, 0.06 * ly, 0);
    brows.forEach((brow, i) => { const s = i ? 1 : -1; brow.position.y = 0.36 + 0.05 * Math.max(0, look.brow); brow.rotation.z = s * (look.brow < 0 ? 0.45 * look.brow : -0.14); });
    for (const [name, mouth] of Object.entries(mouths)) mouth.visible = name === look.mouth;
    wisp.visible = wave > 0.02;
    wisp.scale.setScalar(Math.max(0.02, wave * (small ? 1.5 : 1.15)));
    wisp.rotation.z = -0.55 + 0.38 * Math.sin(now * 7);
  },

  /** The rain and the splash. A drop falls from the cloud to the grass, or to the umbrella, and breaks into two beads there. */
  rain(step, t, now) {
    const { drops, beads, spray, fall } = this;
    const eye = this.data.eye;
    const any = step < 6 || (step === 6 && t < 2.4) || step === 7;
    drops.visible = beads.visible = any;
    if (any) {
      const { speed, wind } = RAIN, [cx, cy, size] = this.over;
      const [ux, uy, uz] = SHADE.rim;
      fall.forEach((drop, i) => {
        const top = eye.y + ((360 - cy - CLOUD.under * size) / FOCAL) * drop.away;
        const x0 = eye.x + ((cx + drop.across * CLOUD.half * size - 640) / FOCAL) * drop.away;
        const since = frac(now / drop.every + drop.phase) * drop.every;
        const seen = this.raining(step, t - since) > drop.share;
        // Where it lands if the umbrella is under it: the dome's own height there, tipped as the umbrella is.
        const over = (top - uy) * wind, dx = (x0 - over - ux) / SHADE.wide, dz = (drop.z - uz) / (SHADE.wide * Math.cos(SHADE.tip));
        const off = dx * dx + dz * dz;
        const ground = off < 1 ? uy - dz * SHADE.wide * Math.sin(SHADE.tip) + SHADE.dome * Math.sqrt(1 - off) : 0.03;
        const after = since - (top - ground) / speed;
        if (seen && after < 0) {
          still.makeScale(0.024, 0.03, 0.024);
          still.elements[4] = 0.03 * wind;
          still.setPosition(x0 - wind * speed * since, top - speed * since, drop.z);
          drops.setMatrixAt(i, still);
        } else drops.setMatrixAt(i, NOWHERE);
        for (const s of [0, 1]) {
          if (seen && after >= 0 && after < 0.32) {
            const j = after / 0.32, way = drop.turn + s * Math.PI, r = 0.019 * (1 - j * 0.7);
            still.makeScale(r, r, r).setPosition(x0 - (top - ground) * wind + Math.cos(way) * 0.14 * j, ground + 0.02 + 0.5 * j * (1 - j), drop.z + Math.sin(way) * 0.14 * j);
            beads.setMatrixAt(i * 2 + s, still);
          } else beads.setMatrixAt(i * 2 + s, NOWHERE);
        }
      });
      drops.instanceMatrix.needsUpdate = beads.instanceMatrix.needsUpdate = true;
    }
    const since = this.splashed(step, t);
    spray.visible = since < 0.75;
    if (!spray.visible) return;
    this.flung.forEach((bit, i) => {
      const y = 0.05 + bit.high * 4.6 * since - 5.4 * since * since;
      if (y < 0.03) { spray.setMatrixAt(i, NOWHERE); return; }
      still.makeScale(bit.size, bit.size, bit.size).setPosition(SPLASH.x + Math.cos(bit.a) * (0.16 + bit.fast * since), y, SPLASH.z + 0.05 + Math.sin(bit.a) * (0.1 + bit.fast * 0.6 * since));
      spray.setMatrixAt(i, still);
    });
    spray.instanceMatrix.needsUpdate = true;
  },

  remove() {
    this.left = true;
    this.root.traverse((object) => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      if (object.material !== matte && object.material !== plain) { object.material.map?.dispose?.(); object.material.dispose(); }
    });
    matte?.dispose(); plain?.dispose();
    matte = plain = null;
    this.el.removeObject3D('life');
  },
});
