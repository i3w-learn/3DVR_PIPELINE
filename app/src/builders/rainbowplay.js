/**
 * The rainbow lesson's own play (tools/build/rainbow.js writes the lesson and
 * its place, app/stages/indradhanush.json).
 *
 *   rainbowplay   one plain page whose colour is the weather, and on it one
 *                 low round green stand close to the child, with one child
 *                 on it who lives through a shower: the cloud, the rain on a
 *                 bright umbrella, the sun coming out, and then the rainbow,
 *                 big, right over the child's head.
 *
 * The lesson is twelve sentences, and each is seen as it is said:
 *
 *    1  hello     the sun is out; the child waves, then thinks of a bow (a
 *                 small one in a white bubble) as the voice says "rainbow";
 *                 the umbrella stands furled in the grass; a cloud looks in
 *    2  rain      the grey cloud with a kind face slides over the sun, the
 *                 page goes soft grey-blue, the umbrella goes up, drops bounce
 *                 off it, and a puddle fills
 *    3  sun       the cloud slides away and there is the sun behind it, which
 *                 comes in big; the page clears, the rain thins to a last
 *                 sparkle, the umbrella comes down and is stood in the grass
 *    4  rainbow   the sun goes back to its corner and the bow draws itself
 *                 from one foot to the other, right over the child, who jumps
 *                 and points
 *    5-11         one colour a step, from the outside in: that band alone is
 *                 its full colour and swells, the other six go pale, and one
 *                 thing of that colour pops up beside the child (an apple, an
 *                 orange, a banana, a leaf, a ball, jamuns, a brinjal: नारंगी,
 *                 जामुनी and बैंगनी are named after exactly those)
 *   12  seven     the bands swell one after another, red to violet, the seven
 *                 things come back in a row in that order, and the child claps
 *
 * Each step's name is solid letters (the lesson's own objects) and, under
 * them, its Hindi on a white card that this play writes.
 *
 * The bow is the star, so it is exact: seven solid bands of one flat colour
 * each, unlit, with crisp edges, red outermost and violet innermost. Its feet
 * come down behind the stand. Nothing here is a ring, an arrow or a hoop.
 *
 * Everything is a sum of "second t of step n" (lesson-seconds.js): a paused
 * lesson holds still, and every headset draws the same thing.
 */

import { RAINBOW } from './rainbow-plan.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const DEG = Math.PI / 180;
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
/** One swell and back: 0, up to 1 at the middle of `over` seconds from `from`, 0 again. */
const bump = (t, from, over) => { const k = (t - from) / over; return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI) ** 2; };
/** `count` little jumps, one after another, from second `from`. */
const jumps = (t, from, count, each = 0.46) => (t > from && t < from + count * each ? Math.abs(Math.sin(((t - from) / each) * Math.PI)) : 0);

/* ----------------------------------------------------------- the picture -- */

/**
 * The flat view a teacher has is 1280 by 720 with its horizon at 360, and a
 * thing one metre tall one metre off is this many pixels tall in it. What is
 * far (the bow, the sun) is placed by where it is to be SEEN, so the numbers
 * below are the picture's own.
 */
const FOCAL = 437;

/** The page, by the weather. */
const PAGE = { sun: '#cfe7f9', rain: '#b9c8dc', bow: '#e3f2fd' };

/** The stand: half its width, half its depth, and how tall its side is. */
const STAND = { rx: 2.6, rz: 1.1, high: 0.45 };
const GRASS = '#a8dd80', GRASS_DEEP = '#93d16c', SIDE = '#77bd5e', LIP = '#c6eca4', LEAF = '#4fa348';

/** Where the child stands on it, how tall they are, and where the things they are shown stand. */
const CHILD = { x: -0.1, z: 0.65, tall: 1.0, back: 0.28 };
const SHOWN = { x: 0.41, z: 0.66, size: 0.46 };
/** The row of all seven at the end: how far apart, how big, how far forward its middle and how far back its ends. */
const ROW = { gap: 0.35, size: 0.27, z: 0.94, bend: 0.2 };
const PUDDLE = { x: 1.25, z: 0.3, rx: 0.5, rz: 0.23 };
const FLOWER = { x: 2.12, z: 0.25 };
/** The umbrella: its shaft, its canopy, and where it stands furled in the grass. */
const UMBRELLA = { long: 0.54, wide: 0.46, dome: 0.25, x: -0.7, z: 0.04 };
const PINK = '#ff4f8b', PINK_DEEP = '#e0306e', CREAM = '#fff4ea';

/**
 * The bow, as it is seen: the top of its red band, how wide its outside is
 * from its middle, how thick one band is (all in pixels of the flat view),
 * how far off it stands, and how far below its own middle its feet go on
 * (they end behind the stand).
 */
const BOW = { top: 122, out: 324, band: 25.5, away: 7, foot: 14 * DEG, parts: 168 };
/** How much of the page's colour a band takes when it is not the one named, and how much the named one swells. */
const PALE = 0.66, SWELL = 0.17;

/** The cloud and the sun, as they are seen: across, down, and how far off. */
const CLOUD = { x: 656, y: 136, away: 3.0, size: 0.78, half: 212, under: 60 };
const SUN = { x: 1012, y: 110, away: 9, disc: 50, near: [900, 164], big: 1.62 };

/** The rain: how many drops, how fast they fall, how high they start, and the patch they fall on. */
const RAIN = { drops: 110, speed: 2.3, back: -0.85, front: 0.95 };

/* -------------------------------------------------------------- drawing -- */

const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.05], across = 18, down = 12) =>
  ({ geometry: new THREE.SphereGeometry(r, across, down), matrix: place(x, y, z, turn), color, shade });
const drum = (top, foot, h, x, y, z, color, turn = {}, sides = 16) =>
  ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides), matrix: place(x, y, z, turn), color });

/** Parts as one thing of matte colour, in the land's light. */
function made(parts, casts = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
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
  for (const [gx, gz, r] of [[-1.85, -0.2, 0.42], [-0.7, 0.75, 0.36], [0.55, -0.55, 0.4], [1.7, -0.25, 0.34], [0.2, 0.3, 0.3], [-1.1, -0.6, 0.3], [2.0, 0.35, 0.22]]) {
    top.push(drum(1, 1, 0.006, gx, 0.009, gz, GRASS_DEEP, { sx: r, sz: r * 0.46 }, 22));
  }
  group.add(laid(top));
  const shade = shadows(new THREE.CircleGeometry(1, 72));
  shade.rotation.x = -Math.PI / 2;
  shade.scale.set(rx - 0.03, rz - 0.03, 1);
  shade.position.y = 0.04;
  group.add(shade);
  // A few tufts of grass at the back edge and the ends, small and low.
  const tufts = [];
  for (const [tx, tz] of [[-2.2, -0.3], [-2.05, 0.45], [2.15, -0.25], [2.25, 0.3], [-0.95, -0.95], [1.05, -0.92], [0.1, -1.0], [-1.85, 0.78], [1.9, 0.72]]) {
    for (const [dx, lean] of [[-0.035, 0.3], [0, 0], [0.035, -0.3]]) tufts.push(rod([tx + dx, 0.01, tz], [tx + dx * 2.2 - lean * 0.02, 0.1 + (dx ? 0 : 0.035), tz], 0.011, LEAF, 5));
  }
  group.add(made(tufts, false));
  return group;
}

/** The puddle: pale water with a paler middle, and three rings that widen on it while it rains. */
function puddleGroup() {
  const group = new THREE.Group();
  group.position.set(PUDDLE.x, 0.014, PUDDLE.z);
  const water = new THREE.Group();
  water.add(laid([
    drum(1, 1, 0.004, 0, 0, 0, '#9cc9ee', { sx: PUDDLE.rx + 0.03, sz: PUDDLE.rz + 0.022 }, 44),
    drum(1, 1, 0.004, 0, 0.003, 0, '#c4e1f8', { sx: PUDDLE.rx, sz: PUDDLE.rz }, 44),
    drum(1, 1, 0.004, -0.08, 0.006, -0.03, '#e2f1fd', { sx: PUDDLE.rx * 0.55, sz: PUDDLE.rz * 0.42 }, 32),
  ]));
  const rings = [0, 1, 2].map(() => {
    const ring = flat(new THREE.RingGeometry(0.86, 1, 44), '#ffffff', { transparent: true, opacity: 0, depthWrite: false });
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.012;
    water.add(ring);
    return ring;
  });
  group.add(water);
  return { group, water, rings };
}

/** One daisy, tall enough to see: it bows under the rain and lifts its head to the sun. */
function flowerGroup() {
  const group = new THREE.Group();
  group.position.set(FLOWER.x, 0, FLOWER.z);
  group.add(made([
    rod([0, 0, 0], [0.01, 0.27, 0], 0.013, LEAF, 6),
    { geometry: new THREE.SphereGeometry(0.075, 12, 8), matrix: place(-0.07, 0.1, 0.01, { sy: 0.3, sz: 0.5, rz: -0.6 }), color: '#5cb352' },
    { geometry: new THREE.SphereGeometry(0.07, 12, 8), matrix: place(0.075, 0.15, 0.01, { sy: 0.3, sz: 0.5, rz: 0.6 }), color: '#5cb352' },
  ], false));
  const head = new THREE.Group();
  head.position.set(0.01, 0.27, 0);
  const petals = [];
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    petals.push({ geometry: new THREE.SphereGeometry(0.05, 10, 8), matrix: place(Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0.012, { rz: a, sy: 0.55, sz: 0.3, sx: 1.25 }), color: '#ffffff', shade: [1, 1] });
  }
  petals.push({ geometry: new THREE.SphereGeometry(0.045, 12, 8), matrix: place(0, 0, 0.03, { sz: 0.55 }), color: '#ffc93c', shade: [1, 1] });
  const bloom = made(petals, false);
  bloom.rotation.x = -0.3;
  head.add(bloom);
  group.add(head);
  return { group, head };
}

/* ---------------------------------------------------------------- child -- */

const INK = '#3a2414';

/**
 * A face's pieces, each its own mesh so it can be shown or hidden: open eyes
 * whose dark middles look where the play says, eyes shut in a laugh, and
 * three mouths. `r` is the head's radius; the pieces sit on its front.
 */
function face(r) {
  const f = {};
  const wide = r * 0.34, y = -r * 0.04;
  const on = (x, h) => Math.sqrt(Math.max(0.01, 1 - (x / r) ** 2 - (h / r) ** 2)) * r;
  const z = on(wide, y);
  const arc = (s) => ({ geometry: new THREE.TorusGeometry(r * 0.13, r * 0.036, 6, 16, Math.PI), matrix: place(s * wide, y - r * 0.05, z + r * 0.03), color: INK });
  f.open = new THREE.Group();
  f.open.add(made([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.2, 16, 12), matrix: place(s * wide, y, z - r * 0.07, { sz: 0.6 }), color: '#ffffff', shade: [1, 1] })), false));
  f.middles = made([-1, 1].flatMap((s) => [
    { geometry: new THREE.SphereGeometry(r * 0.125, 14, 10), matrix: place(s * wide * 0.97, y - r * 0.015, z + r * 0.03, { sz: 0.6 }), color: '#1c1410', shade: [1, 1] },
    { geometry: new THREE.SphereGeometry(r * 0.044, 8, 6), matrix: place(s * wide * 0.97 + r * 0.045, y + r * 0.045, z + r * 0.09), color: '#ffffff', shade: [1, 1] },
  ]), false);
  f.open.add(f.middles);
  f.reach = r * 0.075;
  f.happy = made([-1, 1].map((s) => arc(s)), false);
  const m = on(0, y - r * 0.4) + r * 0.03;
  f.smile = made([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.036, 6, 20, Math.PI), matrix: place(0, y - r * 0.34, m, { rz: Math.PI }), color: '#8a2a1e' }], false);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(r * 0.26, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.32, m), color: '#5a1612' },
    { geometry: new THREE.CircleGeometry(r * 0.14, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.48, m + r * 0.012, { sy: 0.55 }), color: '#f0707c' },
  ], false);
  f.oh = made([{ geometry: new THREE.CircleGeometry(r * 0.12, 18), matrix: place(0, y - r * 0.44, m, { sy: 1.15 }), color: '#5a1612' }], false);
  const cx = wide * 1.75, cy = y - r * 0.3;
  f.cheeks = made([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.11, 12, 8), matrix: place(s * cx, cy, on(cx, cy) - r * 0.02, { sz: 0.4 }), color: '#ef9a86', shade: [1, 1] })), false);
  return f;
}

/**
 * The child: a round head with a big kind face, a cream raincoat, pink boots.
 * Built, not fetched, so it is all one hand with the stand and the things.
 * One metre tall before `CHILD.tall`; its group's place is the ground under
 * its feet. `arms` are its two shoulders: [0] on the child's left as the
 * class sees it (the umbrella's), [1] on the right.
 */
function makeChild() {
  const SKIN = '#d79b6a', SKIN_DEEP = '#c58957', HAIR = '#2a1a14', COAT = '#fff3da';
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const low = [];
  for (const s of [-1, 1]) {
    low.push({ geometry: new THREE.CylinderGeometry(0.042, 0.042, 0.17, 12), matrix: place(s * 0.075, 0.2, 0), color: SKIN_DEEP });
    low.push({ geometry: new THREE.CylinderGeometry(0.06, 0.056, 0.12, 14), matrix: place(s * 0.075, 0.1, 0), color: PINK, shade: [0.86, 1.05] });
    low.push({ geometry: new THREE.SphereGeometry(0.066, 14, 10), matrix: place(s * 0.075, 0.046, 0.034, { sy: 0.7, sz: 1.5 }), color: PINK, shade: [0.82, 1.05] });
  }
  // The raincoat: wide at its hem, narrow at the neck.
  const coat = [[0.001, 0.25], [0.19, 0.25], [0.205, 0.265], [0.2, 0.3], [0.172, 0.42], [0.135, 0.535], [0.105, 0.59], [0.07, 0.625], [0.001, 0.635]].map(([r, h]) => new THREE.Vector2(r, h));
  low.push({ geometry: new THREE.LatheGeometry(coat, 32), matrix: place(0, 0, 0), color: COAT, shade: [0.84, 1.04] });
  low.push({ geometry: new THREE.TorusGeometry(0.2, 0.017, 8, 36), matrix: place(0, 0.272, 0, { rx: Math.PI / 2 }), color: PINK });
  low.push({ geometry: new THREE.TorusGeometry(0.074, 0.022, 8, 24), matrix: place(0, 0.615, 0, { rx: Math.PI / 2 }), color: PINK });
  for (const [h, out] of [[0.36, 0.188], [0.45, 0.165], [0.535, 0.137]]) low.push(ball(0.018, 0, h, out, PINK, {}, [1, 1], 10, 8));
  body.add(made(low));

  // The head turns at the neck.
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0);
  const R = 0.19, up = 0.175;
  const hair = new THREE.SphereGeometry(R * 1.045, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.47);
  head.add(made([
    ball(R, 0, up, 0, SKIN, {}, [0.9, 1.05], 32, 24),
    ball(0.042, -R * 0.97, up - 0.015, 0, SKIN_DEEP, { sx: 0.6 }, [1, 1], 10, 8),
    ball(0.042, R * 0.97, up - 0.015, 0, SKIN_DEEP, { sx: 0.6 }, [1, 1], 10, 8),
    { geometry: hair, matrix: place(0, up, 0, { rx: -0.5 }), color: HAIR, shade: [0.9, 1.5] },
    // A fringe over the brow, and a bunch at each side tied in pink.
    ball(0.062, -0.08, up + R * 0.72, R * 0.6, HAIR, { sy: 0.62, sz: 0.7, rz: 0.35 }, [0.9, 1.4], 12, 8),
    ball(0.066, 0.012, up + R * 0.78, R * 0.6, HAIR, { sy: 0.6, sz: 0.7 }, [0.9, 1.4], 12, 8),
    ball(0.062, 0.1, up + R * 0.7, R * 0.58, HAIR, { sy: 0.62, sz: 0.7, rz: -0.4 }, [0.9, 1.4], 12, 8),
    ball(0.06, -R * 1.03, up + R * 0.52, -0.03, HAIR, {}, [0.9, 1.5], 14, 10),
    ball(0.06, R * 1.03, up + R * 0.52, -0.03, HAIR, {}, [0.9, 1.5], 14, 10),
    ball(0.026, -R * 0.86, up + R * 0.47, 0, PINK, {}, [1, 1], 10, 8),
    ball(0.026, R * 0.86, up + R * 0.47, 0, PINK, {}, [1, 1], 10, 8),
    // A small nose.
    ball(0.016, 0, up - R * 0.2, R * 0.985, SKIN_DEEP, {}, [1, 1], 8, 6),
  ]));
  const looks = new THREE.Group();
  looks.position.set(0, up, 0);
  const f = face(R);
  for (const piece of [f.open, f.happy, f.smile, f.laugh, f.oh, f.cheeks]) looks.add(piece);
  head.add(looks);
  body.add(head);

  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.128, 0.553, 0);
    shoulder.add(made([
      { geometry: new THREE.CapsuleGeometry(0.044, 0.15, 4, 12), matrix: place(0, -0.105, 0), color: COAT, shade: [0.88, 1.03] },
      { geometry: new THREE.TorusGeometry(0.044, 0.012, 6, 16), matrix: place(0, -0.2, 0, { rx: Math.PI / 2 }), color: PINK },
      ball(0.048, 0, -0.25, 0, SKIN, {}, [0.94, 1.04], 14, 10),
    ]));
    const hand = new THREE.Object3D();
    hand.position.set(0, -0.25, 0);
    shoulder.add(hand);
    shoulder.userData.hand = hand;
    shoulder.userData.side = s;
    body.add(shoulder);
    return shoulder;
  });

  group.scale.setScalar(CHILD.tall);
  return { group, body, head, face: f, arms };
}

/* ------------------------------------------------------------- umbrella -- */

/** The umbrella. Its place is the grip; the shaft goes up from it to the top of the canopy, which opens and furls. */
function makeUmbrella() {
  const { long: L, wide: R, dome } = UMBRELLA;
  const group = new THREE.Group();
  group.add(made([
    rod([0, -0.07, 0], [0, L + 0.035, 0], 0.011, '#f6efe4', 8),
    { geometry: new THREE.TorusGeometry(0.04, 0.017, 8, 16, Math.PI), matrix: place(0.04, -0.07, 0, { rz: Math.PI }), color: PINK_DEEP },
    ball(0.02, 0.08, -0.07, 0, PINK_DEEP, {}, [1, 1], 10, 8),
    ball(0.022, 0, L + 0.045, 0, PINK_DEEP, {}, [1, 1], 10, 8),
  ]));
  const canopy = new THREE.Group();
  canopy.position.y = L;
  const panels = [];
  for (let i = 0; i < 8; i += 1) {
    const geometry = new THREE.SphereGeometry(R, 6, 10, (i * Math.PI) / 4, Math.PI / 4, 0, Math.PI / 2);
    geometry.translate(0, -R, 0);
    panels.push({ geometry, matrix: place(0, 0, 0, { sy: dome / R }), color: i % 2 ? CREAM : PINK, shade: [0.84, 1.06] });
    const a = (i * Math.PI) / 4;
    panels.push(ball(0.02, Math.sin(a) * R, -dome, Math.cos(a) * R, PINK_DEEP, {}, [1, 1], 8, 6));
  }
  canopy.add(made(panels));
  group.add(canopy);
  return { group, canopy };
}

/* ---------------------------------------------------------------- cloud -- */

/** The rain cloud: soft grey, round, with a kind sleepy-happy face. Its place is its middle. */
function cloudGroup() {
  const group = new THREE.Group();
  const GREY = '#b3bcd2', LINE = '#55608a';
  const puffs = [
    [-1.6, -0.14, 0.42, 0], [-0.98, -0.08, 0.56, 0.04], [-0.28, -0.04, 0.66, 0.1], [0.5, -0.05, 0.64, 0.1], [1.16, -0.09, 0.54, 0.04], [1.7, -0.15, 0.4, 0],
    [-0.78, 0.3, 0.5, 0], [0.02, 0.44, 0.6, 0.02], [0.8, 0.3, 0.5, 0],
  ];
  group.add(laid(puffs.map(([x, y, r, z]) => ball(r, x, y, z, GREY, { sz: 0.6 }, [0.86, 1.09], 28, 18))));
  // The face, on the front of the big middle puffs.
  const front = 0.5;
  const arc = (x, y, r, turn, tube = 0.026) => ({ geometry: new THREE.TorusGeometry(r, tube, 6, 18, Math.PI), matrix: place(x, y, front, { rz: turn }), color: LINE, shade: [1, 1] });
  group.add(laid([
    arc(-0.3, 0.03, 0.09, 0), arc(0.36, 0.03, 0.09, 0),
    arc(0.03, -0.16, 0.13, Math.PI, 0.024),
    { geometry: new THREE.CircleGeometry(0.085, 18), matrix: place(-0.55, -0.14, front - 0.02), color: '#e7a9bf', shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.085, 18), matrix: place(0.61, -0.14, front - 0.02), color: '#e7a9bf', shade: [1, 1] },
  ]));
  return group;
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

/* ------------------------------------------------------------------ bow -- */

/** One band's sheet: `BOW.parts` pieces from the left foot over the top to the right foot, to be filled by `bend`. */
function bandGeometry() {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BOW.parts * 18), 3));
  return geometry;
}

/** Fill a band's sheet between two radii. */
function bend(geometry, inner, outer) {
  const at = geometry.getAttribute('position'), n = BOW.parts;
  const from = Math.PI + BOW.foot, sweep = -(Math.PI + 2 * BOW.foot);
  let c0 = Math.cos(from), s0 = Math.sin(from);
  for (let i = 0; i < n; i += 1) {
    const a = from + (sweep * (i + 1)) / n, c1 = Math.cos(a), s1 = Math.sin(a), k = i * 6;
    at.setXYZ(k, c0 * inner, s0 * inner, 0); at.setXYZ(k + 1, c0 * outer, s0 * outer, 0); at.setXYZ(k + 2, c1 * outer, s1 * outer, 0);
    at.setXYZ(k + 3, c0 * inner, s0 * inner, 0); at.setXYZ(k + 4, c1 * outer, s1 * outer, 0); at.setXYZ(k + 5, c1 * inner, s1 * inner, 0);
    c0 = c1; s0 = s1;
  }
  at.needsUpdate = true;
}

/* ---------------------------------------------------------------- dream -- */

/**
 * What the child thinks of at the hello: a small bow in a white bubble, with
 * two dots leading up to it from the head. Where its middle is seen and how
 * far off it is; the rest is in the flat view's pixels.
 */
const DREAM = { x: 800, y: 230, away: 2.4, wide: 95, high: 68, bow: 62, band: 6, dots: [[-112, -72, 8], [-84, -53, 12]] };

function dreamGroup() {
  const EDGE = '#b5d2ec';
  const disc = (z, rx, ry, color) => ({ geometry: new THREE.CircleGeometry(1, 40), matrix: place(0, 0, z, { sx: rx, sy: ry }), color, shade: [1, 1] });
  const group = new THREE.Group();
  const dots = DREAM.dots.map(([x, y, r]) => {
    const mesh = laid([disc(0, r + 3, r + 3, EDGE), disc(2, r, r, '#ffffff')]);
    mesh.position.set(x, y, 0);
    group.add(mesh);
    return mesh;
  });
  const bubble = laid([
    disc(0, DREAM.wide + 4, DREAM.high + 4, EDGE),
    disc(2, DREAM.wide, DREAM.high, '#ffffff'),
    ...RAINBOW.map((colour, i) => ({
      geometry: new THREE.RingGeometry(DREAM.bow - (i + 1) * DREAM.band, DREAM.bow - i * DREAM.band, 40, 1, 0, Math.PI),
      matrix: place(0, 2 - DREAM.bow / 2, 4), color: colour.sky, shade: [1, 1],
    })),
  ]);
  group.add(bubble);
  group.visible = false;
  return { group, dots, bubble };
}

/* --------------------------------------------------------------- things -- */

/**
 * One thing of each colour, in the bow's order. Each is about one tall and
 * stands on its own foot, to be sized where it is put. They are things a
 * small child in India knows by sight, and three of the colours are named
 * after theirs: नारंगी the orange, जामुनी the jamun, बैंगनी the brinjal (बैंगन).
 *
 * They are not lit: each is the very colour of its band, a little deeper
 * below and a little lighter above so that it is round. In the land's light
 * a yellow banana came out cream and a green leaf mint.
 */
const ROUND = [0.78, 1.07];
const leafOn = (x, y, z, r, turn) => ({ geometry: new THREE.SphereGeometry(r, 14, 10), matrix: place(x, y, z, { sy: 0.3, sz: 0.55, rz: turn }), color: '#3aa647', shade: [0.9, 1.1] });
const shine = (x, y, z, color) => ball(0.075, x, y, z, color, { sy: 1.5, sz: 0.3, rz: 0.3 }, [1, 1], 10, 8);

const THINGS = [
  // A red apple.
  (c) => [
    ball(0.46, 0, 0.44, 0, c, { sy: 0.94 }, ROUND, 30, 22),
    ball(0.11, 0, 0.845, 0, '#a51c12', { sy: 0.3 }, [1, 1], 12, 8),
    rod([0, 0.8, 0], [0.05, 1.0, 0], 0.026, '#6b4423', 6),
    leafOn(0.19, 0.95, 0, 0.18, 0.5),
    shine(-0.2, 0.6, 0.37, '#ff8076'),
  ],
  // An orange: नारंगी is its colour.
  (c) => [
    ball(0.47, 0, 0.47, 0, c, {}, ROUND, 30, 22),
    { geometry: new THREE.CylinderGeometry(0.07, 0.085, 0.03, 8), matrix: place(0, 0.94, 0), color: '#2f8a3a' },
    leafOn(0.17, 0.99, 0.02, 0.18, 0.4),
    shine(-0.2, 0.64, 0.38, '#ffbd73'),
  ],
  // A yellow banana, curving up.
  (c) => {
    const along = (deg) => new THREE.Vector3(-0.1 + Math.cos(deg * DEG) * 0.6, 0.77 + Math.sin(deg * DEG) * 0.6, 0);
    const curve = new THREE.CatmullRomCurve3([...Array(9)].map((_, i) => along(lerp(-134, 26, i / 8))));
    const rings = 30, round = 12;
    const tube = new THREE.TubeGeometry(curve, rings, 0.16, round, false);
    const at = tube.getAttribute('position');
    // Thick in the middle, drawn in to both ends.
    for (let i = 0; i <= rings; i += 1) {
      const k = i / rings, mid = curve.getPointAt(k), fat = 0.3 + 0.7 * Math.sin(Math.PI * (0.08 + 0.84 * k)) ** 0.6;
      for (let j = 0; j <= round; j += 1) {
        const n = i * (round + 1) + j;
        at.setXYZ(n, mid.x + (at.getX(n) - mid.x) * fat, mid.y + (at.getY(n) - mid.y) * fat, mid.z + (at.getZ(n) - mid.z) * fat);
      }
    }
    tube.computeVertexNormals();
    const foot = along(-137), neck = along(26), top = along(40);
    return [
      { geometry: tube, matrix: place(0, 0, 0), color: c, shade: [0.84, 1.04] },
      ball(0.072, foot.x, foot.y, 0, '#6b4a1c', {}, [1, 1], 10, 8),
      rod([neck.x, neck.y, 0], [top.x * 1.03, top.y * 1.02, 0], 0.05, '#b89b12', 8),
    ];
  },
  // A green leaf.
  (c) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.14);
    s.bezierCurveTo(-0.62, 0.3, -0.5, 0.86, 0, 1.05);
    s.bezierCurveTo(0.5, 0.86, 0.62, 0.3, 0, 0.14);
    const blade = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 18 });
    blade.translate(0, 0, -0.025);
    const VEIN = '#9aeaa6';
    const parts = [
      { geometry: blade, matrix: place(0, 0, 0), color: c, shade: [0.82, 1.06] },
      rod([0, 0, 0.03], [0, 0.97, 0.05], 0.024, VEIN, 6),
    ];
    for (const [h, out] of [[0.34, 0.3], [0.52, 0.31], [0.7, 0.24]]) {
      for (const side of [-1, 1]) parts.push(rod([0, h, 0.052], [side * out, h + out * 0.62, 0.052], 0.013, VEIN, 5));
    }
    return parts;
  },
  // A blue ball, with a white band round it.
  (c) => [
    ball(0.48, 0, 0.48, 0, c, {}, ROUND, 32, 24),
    { geometry: new THREE.SphereGeometry(0.489, 32, 6, 0, Math.PI * 2, Math.PI * 0.43, Math.PI * 0.14), matrix: place(0, 0.48, 0, { rz: 0.42, rx: 0.25 }), color: '#ffffff' },
    shine(-0.2, 0.69, 0.38, '#8fd0ff'),
  ],
  // Three jamuns on a stalk: जामुनी is their colour.
  (c) => {
    const parts = [];
    for (const [x, y, z, lean] of [[-0.25, 0.33, 0.02, 0.28], [0.26, 0.33, 0, -0.3], [0.01, 0.62, -0.06, 0.04]]) {
      parts.push(ball(0.26, x, y, z, c, { sy: 1.24, rz: lean }, [0.74, 1.12], 24, 18));
      parts.push(ball(0.05, x - Math.sin(lean) * 0.2 - 0.09, y + 0.12, z + 0.21, '#8f8cf2', { sy: 1.5, sz: 0.3 }, [1, 1], 8, 6));
      parts.push(rod([x + Math.sin(lean) * 0.3, y + 0.3, z], [0.04, 1.0, -0.02], 0.016, '#6b4423', 5));
    }
    parts.push(leafOn(0.25, 1.0, 0, 0.21, 0.35));
    return parts;
  },
  // A brinjal: बैंगनी is its colour.
  (c) => {
    const outline = new THREE.SplineCurve([[0.001, 0], [0.17, 0.012], [0.29, 0.08], [0.36, 0.21], [0.375, 0.35], [0.34, 0.5], [0.275, 0.64], [0.2, 0.76], [0.15, 0.85], [0.11, 0.91], [0.001, 0.94]]
      .map(([x, y]) => new THREE.Vector2(x, y))).getPoints(30);
    outline.forEach((p) => { p.x = Math.max(0.001, p.x); });
    const CAP = '#3f9a3a';
    const parts = [
      { geometry: new THREE.LatheGeometry(outline, 32), matrix: place(0, 0, 0), color: c, shade: [0.76, 1.1] },
      ball(0.045, -0.2, 0.52, 0.26, '#dcb0ff', { sy: 2.4, sz: 0.35, rz: 0.22 }, [1, 1], 8, 6),
      { geometry: new THREE.SphereGeometry(0.21, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), matrix: place(0, 0.79, 0, { sy: 0.85 }), color: CAP, shade: [0.9, 1.1] },
      { geometry: new THREE.CylinderGeometry(0.035, 0.055, 0.17, 7), matrix: place(0.02, 1.02, 0, { rz: -0.3 }), color: '#2f8030' },
    ];
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      parts.push({ geometry: new THREE.SphereGeometry(0.11, 8, 6), matrix: place(Math.cos(a) * 0.19, 0.79, Math.sin(a) * 0.19, { sy: 0.4, ry: -a }), color: CAP });
    }
    return parts;
  },
];

/* ---------------------------------------------------------------- names -- */

/**
 * The card a name's Hindi is on, under its solid English letters: white, with
 * round corners and an edge of the name's own colour (all seven for the
 * rainbow's). The browser's own writing sets the Hindi, so every matra sits
 * where it should; in a headset's own face it would be boxes, so the face is
 * fetched and the cards are drawn once it has come.
 */
const FACE = 'RainbowPlayDevanagari';
let writing = null;
/** Pixels to a metre on a card. */
const DOTS = 230;

function rounded(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}

/** One card, `tall` metres high: `text` in Hindi, its edge in `edge` (a colour, or 'rainbow'). */
function nameCard(text, edge, tall) {
  const font = `${Math.round(tall * 0.56 * DOTS)}px "${FACE}", "Noto Sans Devanagari", sans-serif`;
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const wide = probe.measureText(text).width / DOTS + tall * 0.72;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(wide * DOTS); canvas.height = Math.round(tall * DOTS);
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, rim = Math.round(H * 0.075);
  if (edge === 'rainbow') {
    const all = c.createLinearGradient(0, 0, W, 0);
    RAINBOW.forEach((colour, i) => { all.addColorStop(i / 7, colour.sky); all.addColorStop((i + 1) / 7 - 0.001, colour.sky); });
    c.fillStyle = all;
  } else c.fillStyle = edge;
  rounded(c, 0, 0, W, H, H * 0.24); c.fill();
  c.fillStyle = '#ffffff'; rounded(c, rim, rim, W - 2 * rim, H - 2 * rim, H * 0.24 - rim); c.fill();
  c.font = font; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = '#1f2d3d'; c.strokeStyle = '#1f2d3d'; c.lineWidth = H * 0.014; c.lineJoin = 'round';
  c.strokeText(text, W / 2, H * 0.69);
  c.fillText(text, W / 2, H * 0.69);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false, fog: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* ----------------------------------------------------------------- play -- */

/** How hard it is raining at second `t` of a step: 0 to 1. A second before a step began is the end of the step before. */
function raining(step, t) {
  if (step === 2) return t < 0 ? 0 : smooth((t - 1.2) / 1.1);
  if (step === 3) return t < 0 ? 1 : 1 - smooth((t - 0.1) / 1.5);
  return 0;
}

const hue = new THREE.Color();
const point = new THREE.Vector3();
const still = new THREE.Matrix4();
const NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);

AFRAME.registerComponent('rainbowplay', {
  schema: {
    /** Where the child's eyes are, in the stand's own metres: what is far is placed by where it is seen from there. */
    eye: { type: 'vec3', default: { x: 0, y: 0.8, z: 2.7 } },
    /** Each step's name in Hindi, in the order of the steps, and the colour of its card's edge ('rainbow' for all seven). */
    names: { type: 'array', default: [] },
    edges: { type: 'array', default: [] },
    /** The card: where the middle of its top is seen in the flat view (across, down), and how far off it is. And how tall it is, in metres. */
    card: { type: 'vec3', default: { x: 240, y: 152, z: 6 } },
    tall: { type: 'number', default: 0.84 },
  },

  init() {
    const { eye } = this.data;
    /** The place, in the stand's metres, of what is seen at (px, py) of the flat view from `away` metres off. */
    const seen = (px, py, away) => new THREE.Vector3(eye.x + ((px - 640) / FOCAL) * away, eye.y + ((360 - py) / FOCAL) * away, eye.z - away);
    this.root = new THREE.Group();

    // The page: one colour all round, which is the weather's.
    this.pages = Object.fromEntries(Object.entries(PAGE).map(([name, colour]) => [name, new THREE.Color(colour)]));
    this.page = flat(new THREE.SphereGeometry(38, 24, 16), PAGE.sun, { side: THREE.BackSide, depthWrite: false });
    this.page.renderOrder = -9;
    this.root.add(this.page);

    this.root.add(standGroup());
    this.puddle = puddleGroup();
    this.flower = flowerGroup();
    this.root.add(this.puddle.group, this.flower.group);

    this.child = makeChild();
    this.child.group.position.set(CHILD.x, 0, CHILD.z);
    this.umbrella = makeUmbrella();
    this.root.add(this.child.group, this.umbrella.group);

    // The thought of a bow, at the hello.
    this.dream = dreamGroup();
    this.dreamHome = seen(DREAM.x, DREAM.y, DREAM.away);
    this.dream.group.scale.setScalar(DREAM.away / FOCAL);
    this.root.add(this.dream.group);

    // The cloud and the sun.
    this.cloud = cloudGroup();
    this.cloudHome = seen(CLOUD.x, CLOUD.y, CLOUD.away);
    this.sun = sunGroup();
    this.sunHome = seen(SUN.x, SUN.y, SUN.away);
    this.sunNear = seen(SUN.near[0], SUN.near[1], SUN.away);
    this.sunSize = (SUN.disc / FOCAL) * SUN.away;
    this.root.add(this.cloud, this.sun.group);

    // The rain: drops, and the two small beads each one breaks into where it lands.
    const tear = new THREE.LatheGeometry([[0.001, -1], [0.55, -0.85], [0.9, -0.45], [1, 0], [0.82, 0.55], [0.45, 1.3], [0.14, 2.1], [0.001, 2.45]].map(([r, h]) => new THREE.Vector2(r, h)), 10);
    this.drops = new THREE.InstancedMesh(tear, new THREE.MeshBasicMaterial({ color: '#4f9fee', toneMapped: false, fog: false }), RAIN.drops);
    this.beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#7dbcf6', toneMapped: false, fog: false }), RAIN.drops * 2);
    for (const mesh of [this.drops, this.beads]) {
      mesh.userData.castShadow = false;
      mesh.userData.receiveShadow = false;
      mesh.frustumCulled = false;
      mesh.visible = false;
      this.root.add(mesh);
    }
    const random = chance(7);
    this.fall = [];
    while (this.fall.length < RAIN.drops) {
      // Each falls from where the cloud's underside is SEEN, so none starts in front of its face or out beside it.
      const z = lerp(RAIN.back, RAIN.front, random()), away = eye.z - z;
      const x = eye.x + ((CLOUD.x + (random() * 2 - 1) * CLOUD.half - 640) / FOCAL) * away;
      if ((x / (STAND.rx - 0.12)) ** 2 + (z / (STAND.rz - 0.08)) ** 2 > 1) continue;
      const top = eye.y + ((360 - CLOUD.y - CLOUD.under) / FOCAL) * away;
      this.fall.push({ x, z, top, phase: random(), every: 1.3 + random() * 0.3, share: random(), turn: random() * 6.28 });
    }

    // What the rain leaves: a few sparkles.
    const spark = sparkGeometry();
    this.sparks = [[1.18, 0.07, 0.34, 0.2], [2.13, 0.36, 0.3, 0.17], [-0.72, 0.06, 0.9, 0.15], [0.6, 0.06, 0.98, 0.14], [-2.0, 0.07, 0.1, 0.16], [2.05, 0.07, 0.05, 0.16], [1.5, 0.06, 0.22, 0.13], [0.05, 0.06, -0.6, 0.15]].map(([x, y, z, size]) => {
      const mesh = flat(spark, '#ffffff');
      mesh.position.set(x, y, z);
      mesh.userData.size = size;
      mesh.visible = false;
      this.root.add(mesh);
      return mesh;
    });

    // The bow: seven sheets in one upright plane behind the stand.
    const middle = BOW.top + BOW.out;
    this.bow = new THREE.Group();
    this.bow.position.copy(seen(640, middle, BOW.away));
    this.bowUnit = BOW.away / FOCAL; // metres to a pixel, out there
    this.bands = RAINBOW.map((colour, i) => {
      const mesh = flat(bandGeometry(), colour.sky);
      mesh.userData.full = new THREE.Color(colour.sky);
      mesh.userData.swell = -1;
      mesh.userData.index = i;
      this.bow.add(mesh);
      return mesh;
    });
    this.tip = flat(spark, '#ffffff');
    this.tip.visible = false;
    this.bow.add(this.tip);
    // Three small lights that come and go on the band that is being named.
    this.glints = [126, 84, 47].map((deg) => {
      const mesh = flat(spark, '#ffffff');
      mesh.userData.at = deg * DEG;
      mesh.visible = false;
      this.bow.add(mesh);
      return mesh;
    });
    this.root.add(this.bow);

    // One thing of each colour.
    this.things = THINGS.map((parts, i) => {
      const group = new THREE.Group();
      const mesh = laid(parts(RAINBOW[i].sky));
      mesh.userData.castShadow = true;
      group.add(mesh);
      group.visible = false;
      this.root.add(group);
      return group;
    });

    // The cards: one for each step's name, drawn once the writing has come.
    this.cards = [];
    writing ??= new FontFace(FACE, 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((loaded) => { document.fonts.add(loaded); });
    writing.catch((error) => console.error('[rainbowplay] could not load the writing face', error)).then(() => {
      if (this.left) return;
      const { names, edges, card, tall } = this.data;
      const top = seen(card.x, card.y, card.z);
      const drawn = new Map();
      this.cards = names.map((name, i) => {
        if (!drawn.has(name)) {
          const mesh = nameCard(name, edges[i] || '#9fb6cc', tall);
          mesh.position.set(top.x, top.y - tall / 2, top.z);
          mesh.visible = false;
          this.root.add(mesh);
          drawn.set(name, mesh);
        }
        return drawn.get(name);
      });
    });

    this.el.setObject3D('life', this.root);
  },

  tick() {
    const step = Math.min(12, Math.max(1, stepNumber())), t = stepSeconds(), now = lessonSeconds();
    // The name's card comes up with its step.
    this.cards.forEach((mesh) => { mesh.visible = false; });
    const card = this.cards[step - 1];
    if (card) { card.visible = true; card.scale.setScalar(Math.max(0.02, popped(t, 0.1, 0.45))); }
    this.weather(step, t, now);
    this.arch(step, t, now);
    this.shown(step, t, now);
    this.act(step, t, now);
    this.rain(step, t, now);
  },

  /** The page's colour, the cloud, the sun, the puddle, the flower and the sparkles. */
  weather(step, t, now) {
    const { pages, page, cloud, cloudHome, sun, puddle, flower } = this;
    const colour = page.material.color;
    if (step === 1) colour.copy(pages.sun);
    else if (step === 2) colour.copy(pages.sun).lerp(pages.rain, smooth((t - 0.3) / 1.4));
    else if (step === 3) colour.copy(pages.rain).lerp(pages.sun, smooth((t - 0.5) / 2.6));
    else if (step === 4) colour.copy(pages.sun).lerp(pages.bow, smooth(t / 1.6));
    else colour.copy(pages.bow);
    // "Eyes on me" blacks the sky out; this page has to go dark with it.
    page.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;

    // The thought of a bow: two dots and a bubble come up from the head as the voice says "rainbow", and go before the cloud looks in.
    const { dream, dreamHome } = this;
    const thought = step === 1 && t > 2.0 ? 1 - smooth((t - 4.7) / 0.4) : 0;
    dream.group.visible = thought > 0.01;
    if (dream.group.visible) {
      dream.group.position.set(dreamHome.x, dreamHome.y + 0.012 * Math.sin(now * 1.7), dreamHome.z);
      dream.dots.forEach((dot, i) => dot.scale.setScalar(Math.max(0.001, popped(t, 2.0 + 0.15 * i, 0.3) * thought)));
      dream.bubble.scale.setScalar(Math.max(0.001, popped(t, 2.3, 0.45) * thought));
    }

    // The cloud: it looks in at the right at the end of the hello, slides over the sun to stand above the child and rain, and slides away again the way it came.
    let above = 0, along = 0, size = 0;
    if (step === 1) { const k = smooth((t - 4.2) / 1.9); above = 0.3; along = lerp(6.4, 4.65, k); size = k > 0 ? 0.8 : 0; }
    if (step === 2) { const k = smooth(t / 1.5); above = 0.3 * (1 - k); along = 4.65 * (1 - k); size = lerp(0.8, 1, k); }
    if (step === 3) { const k = smooth((t - 0.2) / 2.3); above = 0.5 * k; along = 6.3 * k; size = k < 1 ? lerp(1, 0.72, k) : 0; }
    cloud.visible = size > 0;
    if (cloud.visible) {
      cloud.position.set(cloudHome.x + along, cloudHome.y + above + 0.03 * Math.sin(now * 1.1), cloudHome.z);
      cloud.scale.setScalar(CLOUD.size * size);
    }

    // The sun: out at the start; it goes in as the cloud slides over it; and when the cloud slides off again it is behind it, small, and grows as it comes clear.
    let out = 0;
    if (step === 1) out = 1;
    if (step === 2) out = 1 - smooth((t - 0.52) / 0.36);
    if (step === 3) out = t < 0.95 ? 0 : 0.5 + 0.5 * smooth((t - 1.45) / 0.8) + 0.08 * bump(t, 1.45, 1.2);
    if (step > 3) out = 1;
    // When it is named it comes in from its corner, big; and it goes back as the bow starts.
    const big = step === 3 ? smooth((t - 1.4) / 1.0) : step === 4 ? 1 - smooth(t / 0.7) : 0;
    sun.group.visible = out > 0;
    sun.group.position.lerpVectors(this.sunHome, this.sunNear, big);
    sun.group.scale.setScalar(this.sunSize * out * lerp(1, SUN.big, big) * (1 + 0.02 * Math.sin(now * 1.7)));
    sun.turning.rotation.z = now * 0.22;

    // The puddle fills in the rain and stays.
    const full = step < 2 ? 0 : step === 2 ? smooth((t - 1.9) / 3.2) : 1;
    puddle.group.visible = full > 0.01;
    puddle.water.scale.set(Math.max(0.02, full), 1, Math.max(0.02, full));
    const wet = raining(step, t);
    puddle.rings.forEach((ring, i) => {
      const k = frac(now / 1.5 + i / 3);
      ring.scale.set(PUDDLE.rx * (0.12 + 0.82 * k), PUDDLE.rz * (0.12 + 0.82 * k), 1);
      ring.material.opacity = 0.85 * (1 - k) * wet * full;
      ring.visible = ring.material.opacity > 0.01;
    });

    // The daisy bows under the rain, and nods a little.
    const bowed = step === 2 ? smooth((t - 1.3) / 1.2) : step === 3 ? 1 - smooth((t - 1.0) / 1.6) : 0;
    flower.head.rotation.z = 0.5 * bowed + 0.05 * Math.sin(now * 1.3);
    flower.head.rotation.x = 0.35 * bowed;

    // The last of the rain: sparkles on the wet grass and the water, while the sun comes out.
    this.sparks.forEach((mesh, i) => {
      const from = 1.8 + 0.22 * i;
      const k = step === 3 && t > from && t < 6.2 ? Math.sin(Math.PI * frac((t - from) / 1.05)) ** 2 * during(t, from, 6.2, 0.5) : 0;
      mesh.visible = k > 0.02;
      mesh.scale.setScalar(mesh.userData.size * k);
      mesh.rotation.z = 0.4 * Math.sin(now * 2 + i);
    });
  },

  /** The bow: how much of it is drawn, and each band's colour and thickness. */
  arch(step, t, now) {
    const { bands, bow, tip, bowUnit } = this;
    bow.visible = step >= 4;
    if (!bow.visible) return;
    const drawn = step === 4 ? clamp01((t - 0.4) / 2.5) : 1;
    const eased = 0.65 * drawn + 0.35 * smooth(drawn);
    const named = step - 5; // 0 is red; below 0 or above 6, none is
    const page = this.page.material.color;
    const R = BOW.out * bowUnit, B = BOW.band * bowUnit;
    bands.forEach((mesh, i) => {
      let pale = 0, swell = 0;
      if (named >= 0 && named <= 6) {
        const e = smooth(t / 0.5);
        if (i === named) { pale = named === 0 ? 0 : 1 - e; swell = smooth((t - 0.05) / 0.6) * (1 + 0.1 * Math.sin(now * 3.2)); }
        else if (i === named - 1) { pale = e; swell = 1 - e; }
        else pale = named === 0 ? e : 1;
      }
      if (step === 12) {
        pale = i === 6 ? 0 : 1 - smooth(t / 0.4);
        if (i === 6) swell = 1 - smooth(t / 0.4);
        // Each in turn, red to violet; then all of them breathe together.
        swell += 1.15 * bump(t, 0.55 + 0.3 * i, 0.55) + 0.22 * smooth((t - 3.3) / 0.8) * (0.5 + 0.5 * Math.sin(now * 3 - i * 0.8));
      }
      if (Math.abs(swell - mesh.userData.swell) > 0.002) {
        mesh.userData.swell = swell;
        const more = SWELL * B * swell;
        bend(mesh.geometry, R - (i + 1) * B - more, R - i * B + more);
      }
      mesh.position.z = 0.03 * Math.min(1, swell);
      mesh.geometry.setDrawRange(0, Math.round(BOW.parts * eased) * 6);
      hue.copy(mesh.userData.full).lerp(page, PALE);
      mesh.material.color.copy(mesh.userData.full).lerp(hue, pale);
    });
    this.glints.forEach((mesh, n) => {
      const k = named >= 0 && named <= 6 ? during(t, 0.9, 5.7, 0.4) * Math.sin(Math.PI * frac((t - 0.9 - n * 0.47) / 1.4)) ** 4 : 0;
      mesh.visible = k > 0.02;
      if (!mesh.visible) return;
      const a = mesh.userData.at + (named - 3) * 0.045, mid = R - (named + 0.5) * B;
      mesh.position.set(Math.cos(a) * mid, Math.sin(a) * mid, 0.1);
      mesh.scale.setScalar(B * 1.9 * k);
      mesh.rotation.z = 0.5 * Math.sin(now * 1.3 + n);
    });
    // A sparkle rides the end of the bow while it draws itself.
    tip.visible = drawn > 0 && drawn < 1;
    if (tip.visible) {
      const a = Math.PI + BOW.foot - (Math.PI + 2 * BOW.foot) * (Math.round(BOW.parts * eased) / BOW.parts), mid = R - 3.5 * B;
      tip.position.set(Math.cos(a) * mid, Math.sin(a) * mid, 0.08);
      tip.scale.setScalar(B * 4.6 * (0.8 + 0.2 * Math.sin(now * 14)));
      tip.rotation.z = now * 1.5;
    }
  },

  /** The thing of the colour being named, beside the child; and at the end all seven in a row. */
  shown(step, t, now) {
    this.things.forEach((group, i) => {
      let size = 0, x = SHOWN.x, z = SHOWN.z, lift = 0, turn = 0;
      if (step === 5 + i) {
        size = SHOWN.size * popped(t, 0.75);
        lift = 0.035 * Math.abs(Math.sin((t - 1.25) * 2.6)) * smooth((t - 1.25) / 0.3);
        turn = 0.3 * Math.sin((t - 0.75) * 1.5);
      }
      if (step === 12) {
        const k = (i - 3) / 3;
        size = ROW.size * popped(t, 0.55 + 0.3 * i);
        x = (i - 3) * ROW.gap;
        z = ROW.z - ROW.bend * k * k;
        lift = 0.03 * bump(frac((now - i * 0.18) / 1.6), 0, 0.4) * smooth((t - 3.4) / 0.4);
      }
      group.visible = size > 0.001;
      if (!group.visible) return;
      group.position.set(x, lift, z);
      group.rotation.y = turn;
      group.scale.setScalar(size);
    });
  },

  /** What the child does, and where the umbrella is. */
  act(step, t, now) {
    const { child, umbrella } = this;
    const [left, right] = child.arms;
    // Arms: degrees out from the side, and degrees forward. Head: up and to the side, in radians. Eyes follow the head.
    let leftOut = 8, leftFore = 0, rightOut = 8, rightFore = 0;
    let up = 0, side = 0, hop = 0, mouth = 'smile', eyes = 'open', held = 0, open = 0, lean = 0, back = 0;

    if (step === 1) {
      // A wave; then a look up at the thought of a bow; then at the cloud that looks in.
      const waving = during(t, 0.4, 2.1, 0.4);
      rightOut = lerp(8, 148 + 16 * Math.sin(t * 8), waving);
      hop = 0.04 * jumps(t, 0.5, 2);
      const thinking = during(t, 2.3, 4.7, 0.4), peek = smooth((t - 4.9) / 0.6);
      up = 0.3 * thinking + 0.3 * peek; side = 0.32 * thinking + 0.5 * peek;
      if (waving > 0.5 || thinking > 0.5) mouth = 'laugh';
      if (peek > 0.5) mouth = 'oh';
    }
    if (step === 2) {
      held = smooth((t - 0.2) / 0.85);
      open = smooth((t - 0.85) / 0.5);
      const look = during(t, -0.5, 1.6, 0.5);
      up = lerp(0.3, 0.42, smooth(t / 1.2)) * look; side = lerp(0.5, 0.1, smooth(t / 1.2)) * look;
      if (look > 0.5) mouth = 'oh';
      // A hand out past the umbrella, to feel the rain.
      const feel = during(t, 3.6, 6.3, 0.5);
      rightOut = lerp(8, 80, feel); rightFore = 22 * feel;
      side += 0.35 * feel; up -= 0.12 * feel;
      if (feel > 0.5) { mouth = 'laugh'; eyes = 'happy'; }
    }
    if (step === 3) {
      open = 1 - smooth((t - 2.7) / 0.6);
      held = 1 - smooth((t - 3.4) / 0.9);
      const look = smooth((t - 1.5) / 0.6);
      up = 0.3 * look; side = 0.42 * look;
      if (t > 1.5 && t < 2.7) mouth = 'oh';
      if (t >= 4.7) { mouth = 'laugh'; eyes = t < 6.1 ? 'happy' : 'open'; }
      hop = 0.07 * jumps(t, 4.8, 2);
      const waving = during(t, 4.7, 6.4, 0.4);
      rightOut = lerp(8, 150 + 14 * Math.sin(t * 8), waving);
    }
    if (step === 4) {
      // The head follows the end of the bow across, then they jump and point.
      const k = clamp01((t - 0.4) / 2.5), following = during(t, 0.15, 3.1, 0.35);
      side = lerp(-0.75, 0.75, k) * following;
      up = (0.18 + 0.3 * Math.sin(k * Math.PI)) * following;
      if (following > 0.5) mouth = 'oh';
      const glad = smooth((t - 3.0) / 0.4);
      hop = 0.11 * jumps(t, 3.1, 3);
      rightOut = lerp(8, 152, glad); leftOut = lerp(8, 40 + 20 * jumps(t, 3.1, 3), glad);
      up = lerp(up, 0.3 * during(t, 4.7, 7.3, 0.5), glad);
      if (glad > 0.5) { mouth = 'laugh'; eyes = t < 4.6 ? 'happy' : 'open'; }
    }
    if (step >= 5 && step <= 11) {
      // Look at the thing that has popped up, show it with a hand, then point up at its band.
      const showing = during(t, 0.8, 2.7, 0.4), pointing = during(t, 2.9, 5.8, 0.45);
      side = 0.6 * showing - 0.1 * pointing;
      up = -0.3 * showing + 0.42 * pointing;
      rightOut = lerp(8, 52, showing); rightFore = 30 * showing;
      leftOut = lerp(8, 136, pointing);
      hop = 0.06 * jumps(t, 0.85, 1);
      if (showing > 0.5) mouth = 'laugh';
      if (t > 0.85 && t < 1.4) eyes = 'happy';
    }
    if (step === 12) {
      const look = during(t, 0.3, 2.9, 0.4);
      up = 0.4 * look; side = lerp(-0.35, 0.35, clamp01((t - 0.5) / 2.2)) * look;
      // Clap: both hands forward, meeting and parting.
      const clapping = smooth((t - 3.0) / 0.4);
      const beat = 0.5 + 0.5 * Math.sin(t * 11);
      leftOut = rightOut = lerp(8, lerp(-27, 2, beat), clapping);
      leftFore = rightFore = 74 * clapping;
      // One jump back, to make room for the row.
      back = smooth((t - 0.1) / 0.5);
      hop = 0.08 * jumps(t, 3.3, 3) + 0.12 * bump(t, 0.1, 0.5);
      if (clapping > 0.5) { mouth = 'laugh'; eyes = jumps(t, 3.3, 3) > 0 ? 'happy' : 'open'; }
    }

    // The umbrella's arm goes up with it.
    leftOut = lerp(leftOut, 150, held);
    const leftRaise = 25 * held;

    left.rotation.set(-leftFore * DEG + leftRaise * DEG, 0, -leftOut * DEG);
    right.rotation.set(-rightFore * DEG, 0, rightOut * DEG);
    const breath = 0.006 * Math.sin(now * 2.2);
    child.group.position.z = lerp(CHILD.z, CHILD.back, back);
    child.body.position.y = hop + breath;
    child.body.rotation.z = lean + 0.02 * Math.sin(now * 1.1);
    child.head.rotation.set(-up, side, 0.04 * Math.sin(now * 0.9));
    const f = child.face;
    f.open.visible = eyes === 'open'; f.happy.visible = eyes === 'happy';
    f.smile.visible = mouth === 'smile'; f.laugh.visible = mouth === 'laugh'; f.oh.visible = mouth === 'oh';
    // The head turns most of the way; the eyes go the rest, and come back to the class when it is still.
    f.middles.position.set(clamp01(Math.abs(side) / 0.5) * Math.sign(side) * f.reach, clamp01(Math.abs(up) / 0.4) * Math.sign(up) * f.reach * 0.7, 0);

    // The umbrella: up in the hand, or furled and stood in the grass beside the child, and the swing between.
    const { long: L } = UMBRELLA;
    this.root.updateMatrixWorld(true);
    left.userData.hand.getWorldPosition(point);
    this.root.worldToLocal(point);
    const swing = Math.sin(held * Math.PI);
    umbrella.group.position.set(lerp(UMBRELLA.x, point.x, held) - 0.12 * swing, lerp(L + 0.05, point.y, held) + 0.1 * swing, lerp(UMBRELLA.z, point.z, held));
    umbrella.group.rotation.set(0, 0, lerp(Math.PI - 0.09, -0.25, smooth(held)));
    const spread = lerp(0.13, 1, open);
    umbrella.canopy.scale.set(spread, lerp(1.95, 1, open), spread);
    // Where its top is and how wide it is open: the rain breaks on it.
    this.cover = open > 0.6 && held > 0.9
      ? { x: umbrella.group.position.x + Math.sin(0.25) * L, y: umbrella.group.position.y + Math.cos(0.25) * L, z: umbrella.group.position.z, r: UMBRELLA.wide * spread }
      : null;
  },

  /** The rain: each drop falls from the cloud to the grass, or to the umbrella, and breaks into two beads there. */
  rain(step, t, now) {
    const { drops, beads, fall, cover } = this;
    const any = step === 2 || (step === 3 && t < 3.4);
    drops.visible = beads.visible = any;
    if (!any) return;
    const { speed } = RAIN;
    fall.forEach((drop, i) => {
      const { top } = drop;
      const since = frac(now / drop.every + drop.phase) * drop.every;
      let seen = raining(step, t - since) > drop.share;
      let ground = 0, dx = 0, dz = 0;
      if (cover) {
        const ox = drop.x - cover.x, oz = drop.z - cover.z, off = Math.hypot(ox, oz);
        if (off < cover.r * 0.97) {
          ground = cover.y - UMBRELLA.dome * (1 - Math.sqrt(1 - (off / cover.r) ** 2));
          dx = ox / Math.max(0.05, off); dz = oz / Math.max(0.05, off);
        }
      } else if (Math.hypot(drop.x - CHILD.x, drop.z - CHILD.z) < 0.3) seen = false; // none falls on the child
      const takes = (top - ground) / speed, after = since - takes;
      if (seen && after < 0) {
        still.makeScale(0.026, 0.026, 0.026).setPosition(drop.x, top - speed * since, drop.z);
        drops.setMatrixAt(i, still);
      } else drops.setMatrixAt(i, NOWHERE);
      for (const s of [0, 1]) {
        if (seen && after >= 0 && after < 0.34) {
          const k = after / 0.34, way = drop.turn + s * Math.PI;
          const ax = dx ? dx * 0.9 + Math.cos(way) * 0.35 : Math.cos(way), az = dz ? dz * 0.9 + Math.sin(way) * 0.35 : Math.sin(way);
          const size = 0.017 * (1 - k * 0.7);
          still.makeScale(size, size, size).setPosition(drop.x + ax * 0.13 * k, ground + 0.02 + 0.11 * 4 * k * (1 - k), drop.z + az * 0.13 * k);
          beads.setMatrixAt(i * 2 + s, still);
        } else beads.setMatrixAt(i * 2 + s, NOWHERE);
      }
    });
    drops.instanceMatrix.needsUpdate = true;
    beads.instanceMatrix.needsUpdate = true;
  },

  remove() {
    this.left = true;
    const shared = flatMaterial();
    this.root.traverse((object) => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      if (object.material !== shared && object.material !== plain) { object.material.map?.dispose?.(); object.material.dispose(); }
    });
    plain?.dispose();
    plain = null;
    this.el.removeObject3D('life');
  },
});
