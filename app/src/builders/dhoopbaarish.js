/**
 * The sunny-day and rainy-day lesson's own play (tools/build/sunnyrainy.js
 * writes the lesson and its place, app/stages/dhoopbaarish.json).
 *
 *   dhoopbaarish  one plain page whose colour is the weather, one low round
 *                 grassy stand close to the class, and one child who lives
 *                 through one day on it: sun, cloud, rain, rainbow.
 *   mendhakawaz   nothing to see: it carries the frog's own noise, which the
 *                 lesson has always played on step 10.
 *
 * Every line is acted at its word (`WHEN`, a small table: the four languages
 * say the same thing at different moments):
 *
 *    1  hello     the child walks in and waves; the sun peeps in on the right
 *                 at "a sunny day", a small rain cloud on the left at "a rainy day"
 *    2  sunny     the sun rises, its rays spread; the child shades their eyes
 *    3  cap       the cap comes out from behind the back and goes on
 *    4  clothes   three wet things on a line dry in the sun's beams
 *    5  clouds    two dark clouds slide over the sun and the page goes grey
 *    6  rain      drip, drop, splash
 *    7  umbrella  it springs open and the rain runs off its rim
 *    8  raincoat  the yellow coat, its hood and boots go on
 *    9  boat      a paper boat is set on the puddle and sails across
 *   10  frog      three hops, the last into the puddle; its throat puffs
 *   11  rainbow   the rain stops, the clouds part, the bow grows
 *   12  both      the cap for the sun, the umbrella for the rain, a jump
 *
 * Everything is a sum of "second t of step n" (lesson-seconds.js), so a paused
 * lesson holds still and every headset draws the same thing. A step starts
 * from the pose the step before it ended in, so the day has no jumps.
 *
 * The child, sun, cloud and bow follow rainbowplay.js in their style; the frog
 * is after froglog.js. They are copied, so neither lesson can change the other.
 */

import { loadOutlines } from './letter3d.js';
import { RAINBOW } from './rainbow-plan.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { mergeParts, place, rod } from './terrain.js';

const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
const frac = (k) => k - Math.floor(k);
/** 0 before `from`, 1 after `from + over`, soft at both ends. */
const ramp = (t, from, over) => smooth((t - from) / over);
/** 1 between two seconds, 0 outside them, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.4) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Grown from nothing with a little bounce. */
const popped = (t, from, over = 0.5) => {
  const k = clamp01((t - from) / over);
  return k <= 0 ? 0 : 1 + 0.2 * Math.sin(k * Math.PI) * (1 - k) - (1 - k) ** 3;
};
/** One swell and back over `over` seconds from `from`. */
const bump = (t, from, over) => { const k = (t - from) / over; return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI) ** 2; };
/** `count` little jumps, one after another, from second `from`. */
const jumps = (t, from, count, each = 0.5) => (t > from && t < from + count * each ? Math.abs(Math.sin(((t - from) / each) * Math.PI)) : 0);
const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/* ---------------------------------------------------------------- words -- */

/** When each thing is said, in seconds from the start of its step, read off the clips: [English, Hindi, Marathi, Odia]. */
const WHEN = {
  sunnyDay: [2.3, 1.85, 2.15, 2.55], rainyDay: [3.45, 3.15, 3.5, 3.6],
  sun: [0.75, 0.8, 1.05, 1.0], sunny: [2.6, 3.1, 3.0, 2.8],
  wear: [1.5, 1.05, 1.2, 1.05], cap: [2.2, 1.15, 1.35, 1.15],
  dries: [0.75, 1.75, 1.75, 1.7], clothes: [1.4, 1.3, 1.25, 1.25],
  oh: [0.25, 0.25, 0.2, 0.25], clouds: [1.05, 0.9, 0.8, 0.65],
  raining: [0.5, 0.5, 0.45, 0.5], drip: [2.0, 1.8, 1.95, 1.72], drop: [2.68, 2.2, 2.8, 2.2], splash: [3.3, 2.65, 3.7, 2.75],
  open: [1.35, 1.75, 1.6, 1.7], umbrella: [1.65, 1.35, 1.1, 1.3],
  coat: [0.75, 0.62, 0.62, 0.78], raincoat: [1.15, 0.55, 0.5, 0.75],
  boat: [1.1, 1.65, 1.8, 1.4], sail: [2.0, 2.25, 2.55, 2.15],
  frog: [0.4, 0.75, 0.75, 0.7], hop: [0.8, 0.85, 0.75, 0.7], each: [0.5, 0.47, 0.45, 0.44], croak: [2.42, 2.3, 2.12, 2.05], croaks: [3.05, 3.12, 3.0, 2.85],
  stops: [0.7, 0.5, 0.55, 0.55], out: [1.5, 1.75, 1.75, 1.65], bow: [3.3, 4.05, 4.05, 3.7],
  first: [0.3, 0.25, 0.25, 0.3], second: [1.2, 1.4, 1.4, 1.2], both: [2.75, 3.2, 2.65, 2.45],
};
const TONGUES = ['en', 'hi', 'mr', 'or'];
/** This language's own times. */
const timesFor = (lang) => {
  const i = Math.max(0, TONGUES.indexOf(lang));
  return Object.fromEntries(Object.entries(WHEN).map(([key, all]) => [key, all[i]]));
};
/** The two moments the frog's own noise is heard on step 10: as it comes in, and later (tools/build/sunnyrainy.js). */
const NOISE = [0.6, 5.6];

/* ----------------------------------------------------------- the picture -- */

/** Pixels, in the teacher's flat view (1280 by 720, horizon at 360), of a thing a metre tall a metre off. */
const FOCAL = 437;

/** The page, by the weather. */
const PAGE = { hello: '#9ddcfc', sunny: '#a8e4ff', cloudy: '#a9bfd6', rain: '#98aec8' };

/** The stand: half its width, half its depth, how tall its side is. */
const STAND = { rx: 2.6, rz: 1.12, high: 0.45 };
const GRASS = '#9fdc74', GRASS_DEEP = '#8bd061', SIDE = '#74bd58', LIP = '#c4eda0', LEAF = '#4fa348';

/** The child: where they stand and how tall. */
const CHILD = { x: -0.42, z: 0.5, tall: 1.42 };
const PUDDLE = { x: 0.76, z: 0.7, rx: 0.82, rz: 0.27 };
/** Where the last big drop, the boat and the frog meet the water. */
const SPLASH = { x: 0.72, z: 0.74 };
const BOAT = { long: 0.62, from: [0.2, 0.74], to: [1.26, 0.66] };
/** The frog: how wide, and the places it sits between its hops (the last is in the puddle). */
const FROG = { wide: 0.78, spots: [[2.1, -0.15], [1.66, -0.4], [1.08, -0.2], [0.56, 0.74]] };
/** Where the open umbrella rests on the grass while the raincoat is on. */
const REST = { umbrella: [-1.0, 0.13, 0.02] };
const UMBRELLA = { long: 1.12, wide: 0.7, dome: 0.36 };

/** Far things, as they are seen: across, down, and how far off. */
const SUN = { home: [1012, 128], big: [968, 168], low: [1000, 545], peep: [1010, 118], gone: [1390, -70], away: 9, disc: 57, more: 1.42 };
const CLOUD = { away: 6, over: [596, 72], hide: [1006, 124], small: [268, 104], size: 1.12 };
/** The bow: its middle, its outside, one band, all in pixels; how far off; how far its feet go on below the middle. */
const BOW = { x: 622, y: 424, out: 332, band: 21, away: 8, foot: 14 * DEG, parts: 150 };
/** A name: the middle of its foot, how far off, how tall its capitals are and its Hindi card, in pixels. */
// The sign stood at 218, the little cloud of the first step at 196 and the peeping sun at 1090: all
// three at the very edge of the flat screen. The lens of a headset is narrower than the screen, so
// there the words read "MBRELLA" and "AINCOAT" and the cloud and the sun of step 1 were cut in half.
// A little nearer the middle they are whole in both; the cloud over the child gave the longer words
// (UMBRELLA, RAINCOAT) the room by moving 34 across, from 562.
const SIGN = { x: 262, y: 112, away: 4, tall: 45, card: 64, gap: 12, row: 60 };

const RAIN = { drops: 84, speed: 2.5 };

/* -------------------------------------------------------------- drawing -- */

const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.05], across = 16, down = 11) =>
  ({ geometry: new THREE.SphereGeometry(r, across, down), matrix: place(x, y, z, turn), color, shade });
const drum = (top, foot, h, x, y, z, color, turn = {}, sides = 16) =>
  ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides), matrix: place(x, y, z, turn), color });
const lathe = (outline, color, shade = [0.84, 1.04]) =>
  ({ geometry: new THREE.LatheGeometry(outline.map(([r, h]) => new THREE.Vector2(r, h)), 28), matrix: place(0, 0, 0), color, shade });

/** Parts as one thing of matte colour, in the land's light. One material for all, not tone mapped: a yellow coat stays yellow. */
let matte = null;
function made(parts, casts = true) {
  matte ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(mergeParts(parts), matte);
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** Parts as one unlit thing, its colours exactly as given. Each has its own material, so it can be dimmed or lit. */
function laid(parts) {
  const mesh = new THREE.Mesh(mergeParts(parts), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, side: THREE.DoubleSide }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** One flat colour that can be changed. */
function flat(geometry, color, more = {}) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false, side: THREE.DoubleSide, ...more }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.frustumCulled = false;
  return mesh;
}

/** Many of one small shape. */
function many(geometry, color, count) {
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false }), count);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.frustumCulled = false;
  return mesh;
}

/** A number scrambled the same way every time: 0 to 1. */
function chance(seed) {
  let k = seed;
  return () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; };
}

/* ---------------------------------------------------------------- stand -- */

function standGroup() {
  const { rx, rz, high } = STAND;
  const group = new THREE.Group();
  const side = laid([
    { ...drum(1, 1.02, high, 0, -high / 2 - 0.03, 0, SIDE, { sx: rx, sz: rz }, 72), shade: [0.8, 1] },
    drum(1, 1, 0.05, 0, -0.025, 0, LIP, { sx: rx + 0.045, sz: rz + 0.045 }, 72),
  ]);
  const top = [drum(1, 1, 0.012, 0, 0.001, 0, GRASS, { sx: rx - 0.03, sz: rz - 0.03 }, 72)];
  for (const [gx, gz, r] of [[-1.85, -0.2, 0.42], [-1.5, 0.6, 0.3], [0.4, -0.6, 0.4], [1.9, -0.25, 0.34], [-0.5, -0.55, 0.3], [2.05, 0.3, 0.22]]) {
    top.push(drum(1, 1, 0.006, gx, 0.009, gz, GRASS_DEEP, { sx: r, sz: r * 0.46 }, 22));
  }
  const grass = laid(top);
  const shade = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.ShadowMaterial({ color: '#2f6a35', opacity: 0.3, fog: false, depthWrite: false }));
  shade.userData.castShadow = false;
  shade.userData.receiveShadow = true;
  shade.rotation.x = -Math.PI / 2;
  shade.scale.set(rx - 0.03, rz - 0.03, 1);
  shade.position.y = 0.012;
  const tufts = [];
  for (const [tx, tz] of [[-2.25, -0.25], [-2.05, 0.5], [2.2, -0.2], [2.3, 0.28], [-1.15, -0.93], [1.05, -0.95], [-0.1, -1.03]]) {
    for (const [dx, lean] of [[-0.035, 0.3], [0, 0], [0.035, -0.3]]) tufts.push(rod([tx + dx, 0.01, tz], [tx + dx * 2.2 - lean * 0.02, 0.1 + (dx ? 0 : 0.035), tz], 0.011, LEAF, 5));
  }
  const blades = laid(tufts);
  group.add(side, grass, shade, blades);
  return { group, shade, green: [side.material, grass.material, blades.material] };
}

function puddleGroup() {
  const group = new THREE.Group();
  group.position.set(PUDDLE.x, 0.016, PUDDLE.z);
  const pool = laid([
    drum(1, 1, 0.004, 0, 0, 0, '#5fa9e0', { sx: PUDDLE.rx + 0.03, sz: PUDDLE.rz + 0.02 }, 48),
    drum(1, 1, 0.004, 0, 0.003, 0, '#8fcaf3', { sx: PUDDLE.rx, sz: PUDDLE.rz }, 48),
    drum(1, 1, 0.004, -0.1, 0.006, -0.05, '#b5dffa', { sx: PUDDLE.rx * 0.6, sz: PUDDLE.rz * 0.42 }, 32),
  ]);
  group.add(pool);
  return group;
}

/** A thin ripple that can be laid anywhere. */
function ripple(color = '#ffffff') {
  const ring = flat(new THREE.RingGeometry(0.88, 1, 40), color, { transparent: true, opacity: 0, depthWrite: false });
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 2;
  return ring;
}

/* ---------------------------------------------------------------- child -- */

const INK = '#3a2414', SKIN = '#d9a070', SKIN_DEEP = '#c58957', HAIR = '#2a1a14';
const TEE = '#ff6a55', SHORTS = '#3257b0', SHOE = '#ffffff', SOLE = '#e0433a';
const COAT = '#ffcb0a', COAT_DEEP = '#ee9f00', CAP = '#1c6be0', CAP_DEEP = '#124a9e';
/** The child in their own metres, one tall: hip height, half a leg, shoulders, half an arm, the head's radius. */
const BODY = { hip: 0.275, leg: 0.12, out: 0.125, up: 0.285, arm: 0.15, head: 0.19 };

/** A face's pieces, each its own mesh so it can be shown or hidden. `r` is the head's radius. */
function face(r) {
  const f = {};
  const wide = r * 0.34, y = -r * 0.04;
  const on = (x, h) => Math.sqrt(Math.max(0.01, 1 - (x / r) ** 2 - (h / r) ** 2)) * r;
  const z = on(wide, y);
  f.open = new THREE.Group();
  f.open.add(made([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.2, 16, 12), matrix: place(s * wide, y, z - r * 0.07, { sz: 0.6 }), color: '#ffffff', shade: [1, 1] })), false));
  f.middles = made([-1, 1].flatMap((s) => [
    { geometry: new THREE.SphereGeometry(r * 0.125, 14, 10), matrix: place(s * wide * 0.97, y - r * 0.015, z + r * 0.03, { sz: 0.6 }), color: '#1c1410', shade: [1, 1] },
    { geometry: new THREE.SphereGeometry(r * 0.044, 8, 6), matrix: place(s * wide * 0.97 + r * 0.045, y + r * 0.045, z + r * 0.09), color: '#ffffff', shade: [1, 1] },
  ]), false);
  f.open.add(f.middles);
  f.reach = r * 0.075;
  f.happy = made([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(r * 0.13, r * 0.036, 6, 16, Math.PI), matrix: place(s * wide, y - r * 0.05, z + r * 0.03), color: INK })), false);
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

/** The cap. Its place is the middle of the head it sits on. */
function makeCap() {
  const R = BODY.head;
  const group = new THREE.Group();
  const peak = new THREE.SphereGeometry(1, 22, 10, 0, Math.PI, 0, Math.PI);
  group.add(made([
    { geometry: new THREE.SphereGeometry(R * 1.13, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), matrix: place(0, 0, 0, { rx: -0.16 }), color: CAP, shade: [0.88, 1.08] },
    // The peak: a flat half round reaching out over the brow.
    { geometry: peak, matrix: place(0, R * 0.43, R * 0.8, { rx: -0.1, sx: R * 0.86, sy: R * 0.09, sz: R * 0.95 }), color: '#ff4b3a', shade: [0.86, 1.04] },
    ball(R * 0.12, 0, R * 1.12, -R * 0.18, '#ff4b3a', { sy: 0.6 }, [1, 1], 10, 8),
    { geometry: new THREE.TorusGeometry(R * 1.09, R * 0.05, 6, 32), matrix: place(0, R * 0.3, R * 0.05, { rx: Math.PI / 2 - 0.16 }), color: CAP_DEEP },
  ]));
  return group;
}

function makeChild() {
  const group = new THREE.Group(), hips = new THREE.Group();
  group.add(hips);
  const { leg: L, out, up, arm: A, head: R } = BODY;

  // Legs: a thigh and a shin with a knee between, a shoe that stays flat, and a boot over it.
  const legs = [-1, 1].map((s) => {
    const thigh = new THREE.Group(), shin = new THREE.Group(), foot = new THREE.Group();
    thigh.position.set(s * 0.072, 0, 0);
    thigh.add(made([
      { geometry: new THREE.CapsuleGeometry(0.043, L, 3, 12), matrix: place(0, -L / 2, 0), color: SKIN_DEEP },
      drum(0.066, 0.07, L * 0.86, 0, -L * 0.36, 0, SHORTS),
    ]));
    shin.position.y = -L;
    shin.add(made([{ geometry: new THREE.CapsuleGeometry(0.04, L, 3, 12), matrix: place(0, -L / 2, 0), color: SKIN_DEEP }]));
    foot.position.y = -L;
    const shoe = made([ball(0.062, 0, 0, 0.03, SHOE, { sy: 0.66, sz: 1.45 }, [0.88, 1.02]), ball(0.064, 0, -0.024, 0.03, SOLE, { sy: 0.24, sz: 1.46 }, [1, 1]), drum(0.047, 0.05, 0.03, 0, 0.034, 0, '#ffffff')]);
    const boot = made([ball(0.075, 0, 0.004, 0.032, COAT_DEEP, { sy: 0.74, sz: 1.42 }, [0.84, 1.05]), drum(0.066, 0.061, 0.125, 0, 0.075, 0, COAT_DEEP), { geometry: new THREE.TorusGeometry(0.064, 0.012, 6, 18), matrix: place(0, 0.138, 0, { rx: Math.PI / 2 }), color: '#fff2b0' }]);
    foot.add(shoe, boot);
    shin.add(foot);
    thigh.add(shin);
    hips.add(thigh);
    return { thigh, shin, foot, shoe, boot };
  });

  // The tee and the shorts.
  const tee = [[0.001, 0], [0.142, 0], [0.147, 0.02], [0.14, 0.12], [0.125, 0.22], [0.1, 0.3], [0.06, 0.345], [0.001, 0.35]];
  hips.add(made([
    lathe([[0.001, -0.05], [0.12, -0.045], [0.138, 0], [0.138, 0.03], [0.001, 0.03]], SHORTS),
    lathe(tee, TEE),
    lathe([[0.1435, 0.09], [0.1455, 0.095], [0.139, 0.15], [0.136, 0.155]], '#fff3e2', [1, 1]),
    { geometry: new THREE.TorusGeometry(0.066, 0.016, 8, 22), matrix: place(0, 0.338, 0, { rx: Math.PI / 2 }), color: '#fff3e2' },
  ]));

  // The raincoat: over all that, and drawn down over the head when it is put on.
  const coat = new THREE.Group();
  coat.add(made([
    lathe([[0.001, -0.09], [0.205, -0.09], [0.22, -0.078], [0.212, -0.03], [0.186, 0.08], [0.158, 0.2], [0.125, 0.29], [0.08, 0.35]], COAT, [0.86, 1.04]),
    { geometry: new THREE.TorusGeometry(0.082, 0.016, 8, 26), matrix: place(0, 0.348, 0, { rx: Math.PI / 2 }), color: COAT_DEEP },
    { geometry: new THREE.TorusGeometry(0.213, 0.013, 6, 36), matrix: place(0, -0.08, 0, { rx: Math.PI / 2 }), color: COAT_DEEP },
    rod([0, -0.08, 0.214], [0, 0.29, 0.127], 0.008, COAT_DEEP, 6),
    ...[[0.0, 0.207], [0.09, 0.187], [0.18, 0.166], [0.26, 0.142]].map(([h, z]) => ball(0.017, 0.028, h, z, '#ffffff', {}, [1, 1], 10, 8)),
  ]));
  hips.add(coat);

  // The head turns at the neck.
  const head = new THREE.Group();
  head.position.set(0, 0.345, 0);
  const mid = 0.175;
  head.add(made([
    ball(R, 0, mid, 0, SKIN, {}, [0.9, 1.05], 32, 24),
    ball(0.042, -R * 0.97, mid - 0.015, 0, SKIN_DEEP, { sx: 0.6 }, [1, 1], 10, 8),
    ball(0.042, R * 0.97, mid - 0.015, 0, SKIN_DEEP, { sx: 0.6 }, [1, 1], 10, 8),
    { geometry: new THREE.SphereGeometry(R * 1.045, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.47), matrix: place(0, mid, 0, { rx: -0.5 }), color: HAIR, shade: [0.9, 1.5] },
    ball(0.016, 0, mid - R * 0.2, R * 0.985, SKIN_DEEP, {}, [1, 1], 8, 6),
  ]));
  // The fringe is its own piece: it is tucked away under a cap.
  const fringe = made([
    ball(0.062, -0.085, mid + R * 0.7, R * 0.6, HAIR, { sy: 0.6, sz: 0.7, rz: 0.4 }, [0.9, 1.4], 12, 8),
    ball(0.068, 0.0, mid + R * 0.78, R * 0.58, HAIR, { sy: 0.58, sz: 0.7, rz: 0.12 }, [0.9, 1.4], 12, 8),
    ball(0.062, 0.09, mid + R * 0.72, R * 0.58, HAIR, { sy: 0.6, sz: 0.7, rz: -0.3 }, [0.9, 1.4], 12, 8),
  ]);
  head.add(fringe);
  const looks = new THREE.Group();
  looks.position.set(0, mid, 0);
  const f = face(R);
  for (const piece of [f.open, f.happy, f.smile, f.laugh, f.oh, f.cheeks]) looks.add(piece);
  // The shade a peak throws over the brow and the tops of the eyes.
  f.shade = flat(new THREE.SphereGeometry(R * 1.012, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.39), '#8a4a20', { transparent: true, opacity: 0.3, depthWrite: false });
  f.shade.rotation.x = 0.2;
  looks.add(f.shade);
  head.add(looks);
  hips.add(head);

  // The hood: a round shell open at the face, that folds back behind the neck.
  const hood = new THREE.Group();
  hood.position.set(0, 0.345, -0.02);
  const shell = new THREE.SphereGeometry(R * 1.27, 30, 16, 0, Math.PI * 2, Math.PI * 0.31, Math.PI * 0.69);
  shell.rotateX(Math.PI / 2);
  hood.add(made([
    { geometry: shell, matrix: place(0, mid + 0.006, 0.02, { rx: -0.1 }), color: COAT, shade: [0.86, 1.06] },
    { geometry: new THREE.TorusGeometry(R * 1.05, 0.015, 8, 36), matrix: place(0, mid + 0.02, 0.02 + R * 0.71, { rx: -0.1 }), color: COAT_DEEP },
  ]));
  hips.add(hood);

  // Arms: a shoulder and an elbow, and a hand that goes where it is told.
  const arms = [-1, 1].map((s) => {
    const upper = new THREE.Group(), fore = new THREE.Group(), hand = new THREE.Group();
    const bone = (r, color) => ({ geometry: new THREE.CapsuleGeometry(r, A, 3, 12), matrix: place(0, -A / 2, 0), color, shade: [0.92, 1.03] });
    const short = made([drum(0.046, 0.058, 0.09, 0, -0.04, 0, TEE), ball(0.047, 0, 0, 0, TEE)]);
    upper.add(made([bone(0.037, SKIN)]), short);
    fore.add(made([bone(0.036, SKIN)]));
    const sleeves = [made([bone(0.053, COAT)]), made([bone(0.05, COAT), { geometry: new THREE.TorusGeometry(0.049, 0.011, 6, 16), matrix: place(0, -A * 0.86, 0, { rx: Math.PI / 2 }), color: COAT_DEEP }])];
    upper.add(sleeves[0]); fore.add(sleeves[1]);
    hand.add(made([ball(0.05, 0, 0, 0, SKIN, {}, [0.94, 1.04], 14, 10)]));
    const thumb = made([{ geometry: new THREE.CapsuleGeometry(0.019, 0.05, 3, 10), matrix: place(0, 0.062, 0.008), color: SKIN, shade: [1, 1] }]);
    hand.add(thumb);
    hips.add(upper, fore, hand);
    return { s, upper, fore, hand, thumb, short, sleeves, shoulder: new THREE.Vector3(s * out, up, 0) };
  });

  // Rain that lands on the coat rolls down it in beads.
  const beads = many(new THREE.SphereGeometry(1, 8, 6), '#4aa3f0', 14);
  hips.add(beads);

  group.scale.setScalar(CHILD.tall);
  return { group, hips, legs, head, fringe, looks, face: f, arms, coat, hood, beads };
}

const axis = new THREE.Vector3(), pole = new THREE.Vector3(), elbow = new THREE.Vector3(), goal = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);

/** Put a hand at a place (the child's own metres, from the hips) and bend the elbow to suit. */
function reach(arm, to, flare = 0) {
  const { shoulder: from, upper, fore, hand } = arm, A = BODY.arm;
  goal.set(...to);
  axis.copy(goal).sub(from);
  const far = Math.max(0.05, axis.length());
  axis.divideScalar(far);
  // A flat hand at the brow keeps its elbow well out, clear of the face.
  const bent = Math.max(0.15 * flare, Math.sqrt(Math.max(0, A * A - (Math.min(far, 2 * A) / 2) ** 2)));
  pole.set(arm.s * 0.9, -0.55 * (1 - flare), -0.35);
  pole.addScaledVector(axis, -pole.dot(axis)).normalize();
  elbow.copy(from).addScaledVector(axis, far / 2).addScaledVector(pole, bent);
  for (const [bone, start, end] of [[upper, from, elbow], [fore, elbow, goal]]) {
    axis.copy(end).sub(start);
    const long = axis.length();
    bone.position.copy(start);
    bone.quaternion.setFromUnitVectors(DOWN, axis.divideScalar(long || 1));
    bone.scale.set(1, long / A, 1);
  }
  hand.position.copy(goal);
  hand.scale.set(1 + 0.75 * flare, 1 - 0.5 * flare, 1 + 0.15 * flare);
  hand.rotation.z = arm.s * -0.12 * flare;
}

/* ------------------------------------------------------------- umbrella -- */

const RED = '#f0322f', CREAM = '#fff4e2', RED_DEEP = '#b81f22';

/** The umbrella. Its place is the grip; the shaft goes up from it to the canopy, which opens and furls. */
function makeUmbrella() {
  const { long: L, wide: R, dome } = UMBRELLA;
  const group = new THREE.Group();
  group.add(made([
    rod([0, -0.1, 0], [0, L + 0.05, 0], 0.014, '#8a5a34', 8),
    { geometry: new THREE.TorusGeometry(0.055, 0.021, 8, 16, Math.PI), matrix: place(0.055, -0.1, 0, { rz: Math.PI }), color: RED_DEEP },
    ball(0.03, 0, L + 0.065, 0, RED_DEEP, {}, [1, 1], 10, 8),
  ]));
  const canopy = new THREE.Group();
  canopy.position.y = L;
  const panels = [];
  for (let i = 0; i < 8; i += 1) {
    const geometry = new THREE.SphereGeometry(R, 6, 10, (i * Math.PI) / 4, Math.PI / 4, 0, Math.PI / 2);
    geometry.translate(0, -R, 0);
    panels.push({ geometry, matrix: place(0, 0, 0, { sy: dome / R }), color: i % 2 ? CREAM : RED, shade: [0.84, 1.06] });
    const a = (i * Math.PI) / 4;
    panels.push(ball(0.026, Math.sin(a) * R, -dome, Math.cos(a) * R, RED_DEEP, {}, [1, 1], 8, 6));
  }
  canopy.add(made(panels));
  group.add(canopy);
  return { group, canopy };
}

/* ------------------------------------------------------- clothes to dry -- */

/** The line: its two posts and rope, and three things on it. Metres on the stand. */
const LINE = { left: 0.09, right: 2.0, z: 0.24, high: 1.42 };
const CLOTHES = [
  { x: 0.47, wide: 0.64, tall: 0.8, color: '#ff4f9a', draw: 'frock' },
  { x: 1.09, wide: 0.62, tall: 0.74, color: '#ffc21a', draw: 'tee' },
  { x: 1.67, wide: 0.5, tall: 0.8, color: '#22b573', draw: 'pants' },
];

/** One thing's shape and trimmings, painted: the sheet it is on can then bend in the wind. */
function clothPicture({ draw, color }) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  const shape = (points) => { c.beginPath(); points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); };
  c.lineJoin = 'round'; c.lineWidth = 12; c.fillStyle = color; c.strokeStyle = color;
  if (draw === 'tee') {
    shape([[78, 12], [178, 12], [246, 70], [214, 118], [190, 98], [190, 244], [66, 244], [66, 98], [42, 118], [10, 70]]); c.fill(); c.stroke();
    c.fillStyle = '#ffffff'; c.fillRect(66, 134, 124, 24); c.fillRect(66, 176, 124, 24);
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.ellipse(128, 4, 34, 26, 0, 0, 7); c.fill();
  } else if (draw === 'frock') {
    shape([[80, 12], [176, 12], [196, 62], [170, 78], [172, 112], [246, 240], [10, 240], [84, 112], [86, 78], [60, 62]]); c.fill(); c.stroke();
    c.fillStyle = '#ffffff';
    c.fillRect(80, 104, 96, 14);
    for (const [x, y] of [[78, 160], [128, 150], [178, 160], [54, 206], [104, 198], [154, 198], [204, 206]]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); }
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.ellipse(128, 4, 28, 24, 0, 0, 7); c.fill();
  } else {
    shape([[50, 12], [206, 12], [234, 244], [146, 244], [128, 112], [110, 244], [22, 244]]); c.fill(); c.stroke();
    c.fillStyle = '#ffffff'; c.fillRect(44, 8, 168, 20);
    c.lineWidth = 6; c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(74, 44); c.lineTo(64, 92); c.moveTo(182, 44); c.lineTo(192, 92); c.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function clothesLine() {
  const group = new THREE.Group();
  const { left, right, z, high } = LINE;
  const posts = [left, right].flatMap((x) => [rod([x, 0, z - 0.02], [x, high + 0.05, z - 0.02], 0.027, '#b77a45', 10), ball(0.043, x, high + 0.07, z - 0.02, '#e0a566', {}, [1, 1], 12, 8)]);
  const dip = (x) => high - 0.035 * Math.sin(((x - left) / (right - left)) * Math.PI);
  const rope = [];
  for (let i = 0; i < 12; i += 1) { const a = lerp(left, right, i / 12), b = lerp(left, right, (i + 1) / 12); rope.push(rod([a, dip(a), z], [b, dip(b), z], 0.0075, '#fff6e0', 6)); }
  group.add(made([...posts, ...rope]));
  const pieces = CLOTHES.map((item, n) => {
    const geometry = new THREE.PlaneGeometry(item.wide, item.tall, 9, 10);
    geometry.translate(0, -item.tall / 2, 0);
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 3).fill(1), 3));
    const mesh = flat(geometry, '#ffffff', { map: clothPicture(item), alphaTest: 0.5, vertexColors: true });
    mesh.position.set(item.x, dip(item.x) + 0.012, z + 0.012);
    mesh.userData.rest = Float32Array.from(geometry.getAttribute('position').array);
    mesh.userData.n = n;
    const pegs = made([-1, 1].map((s) => ({ geometry: new THREE.BoxGeometry(0.026, 0.085, 0.03), matrix: place(item.x + s * item.wide * 0.17, dip(item.x) + 0.012, z + 0.022), color: '#e2453c' })), false);
    group.add(mesh, pegs);
    return mesh;
  });
  const drips = many(new THREE.LatheGeometry(TEAR(), 8), '#2f8fe8', 12);
  group.add(drips);
  return { group, pieces, drips };
}

/* ------------------------------------------------------- sky and weather -- */

/** A tear's outline, its round end down. */
function TEAR() {
  return [[0.001, -1], [0.55, -0.85], [0.9, -0.45], [1, 0], [0.82, 0.55], [0.45, 1.3], [0.14, 2.1], [0.001, 2.45]].map(([r, h]) => new THREE.Vector2(r, h));
}

/** A dark rain cloud with a gentle face. About 4.2 across and 1.7 tall; its place is its middle. */
function cloudGroup() {
  const group = new THREE.Group();
  const GREY = '#7f8ba8', LINE_INK = '#2c3552', front = 0.62;
  const puffs = [
    [-1.6, -0.14, 0.42, 0], [-0.98, -0.08, 0.56, 0.04], [-0.28, -0.04, 0.66, 0.1], [0.5, -0.05, 0.64, 0.1], [1.16, -0.09, 0.54, 0.04], [1.7, -0.15, 0.4, 0],
    [-0.78, 0.3, 0.5, 0], [0.02, 0.44, 0.6, 0.02], [0.8, 0.3, 0.5, 0],
  ];
  const body = laid(puffs.map(([x, y, r, z]) => ball(r, x, y, z, GREY, { sz: 0.6 }, [0.84, 1.16], 24, 16)));
  const eye = (x) => [
    { geometry: new THREE.CircleGeometry(0.085, 20), matrix: place(x, 0.1, front, { sy: 1.2 }), color: LINE_INK, shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.03, 12), matrix: place(x + 0.028, 0.14, front + 0.01), color: '#ffffff', shade: [1, 1] },
  ];
  const looks = laid([
    ...eye(-0.3), ...eye(0.36),
    { geometry: new THREE.TorusGeometry(0.15, 0.028, 6, 18, Math.PI), matrix: place(0.03, -0.08, front, { rz: Math.PI }), color: LINE_INK, shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.09, 18), matrix: place(-0.55, -0.08, front - 0.01), color: '#efa3bb', shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.09, 18), matrix: place(0.61, -0.08, front - 0.01), color: '#efa3bb', shade: [1, 1] },
  ]);
  group.add(body, looks);
  return { group, body };
}

/** A soft pointed ray, its foot `wide` either side of the middle and its tip `long` up. */
function petal(long, wide) {
  const s = new THREE.Shape();
  s.moveTo(-wide, 0);
  s.quadraticCurveTo(-wide * 0.95, long * 0.62, 0, long);
  s.quadraticCurveTo(wide * 0.95, long * 0.62, wide, 0);
  s.closePath();
  return new THREE.ShapeGeometry(s, 8);
}

/** The sun: a round warm smiling face and rays that spread and turn. Its disc is two across. */
function sunGroup() {
  const group = new THREE.Group();
  const rays = [];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    rays.push({ geometry: petal(i % 2 ? 0.4 : 0.6, 0.17), matrix: place(Math.cos(a) * 1.06, Math.sin(a) * 1.06, 0, { rz: a - Math.PI / 2 }), color: '#ffab1f', shade: [1, 1] });
  }
  const turning = laid(rays);
  const INKED = '#9a4a12';
  const dot = (r, x, y, z, color, more = {}) => ({ geometry: new THREE.CircleGeometry(r, r > 0.5 ? 56 : 22), matrix: place(x, y, z, more), color, shade: [1, 1] });
  const disc = laid([
    dot(1, 0, 0, 0.04, '#ffc929'), dot(0.88, 0, 0, 0.06, '#ffdc4a'),
    dot(0.11, -0.32, 0.17, 0.09, INKED, { sy: 1.25 }), dot(0.11, 0.32, 0.17, 0.09, INKED, { sy: 1.25 }),
    dot(0.038, -0.285, 0.22, 0.11, '#fff6d8'), dot(0.038, 0.355, 0.22, 0.11, '#fff6d8'),
    { geometry: new THREE.RingGeometry(0.33, 0.415, 28, 1, Math.PI + 0.36, Math.PI - 0.72), matrix: place(0, -0.02, 0.09), color: INKED, shade: [1, 1] },
    dot(0.16, -0.58, -0.15, 0.08, '#ff9d57'), dot(0.16, 0.58, -0.15, 0.08, '#ff9d57'),
  ]);
  // A soft warm light round it, for when it shines its best.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d'), g = c.createRadialGradient(64, 64, 20, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,240,150,0.95)'); g.addColorStop(0.5, 'rgba(255,240,170,0.4)'); g.addColorStop(1, 'rgba(255,244,190,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  const glow = flat(new THREE.PlaneGeometry(5, 5), '#ffffff', { map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false });
  glow.position.z = -0.05;
  glow.renderOrder = -3;
  group.add(glow, turning, disc);
  return { group, turning, glow };
}

/** One band of the bow: `BOW.parts` pieces from the left foot over the top to the right. */
function bandGeometry(inner, outer) {
  const at = [], n = BOW.parts, from = Math.PI + BOW.foot, sweep = -(Math.PI + 2 * BOW.foot);
  for (let i = 0; i < n; i += 1) {
    const a = from + (sweep * i) / n, b = from + (sweep * (i + 1)) / n;
    const p = (angle, r) => [Math.cos(angle) * r, Math.sin(angle) * r, 0];
    at.push(...p(a, inner), ...p(a, outer), ...p(b, outer), ...p(a, inner), ...p(b, outer), ...p(b, inner));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
  return geometry;
}

/* -------------------------------------------------------- boat and frog -- */

/** A folded paper boat, one long. Its place is the middle of its water line. */
function boatMesh() {
  const L = [-0.5, 0.2, 0], R = [0.5, 0.2, 0], F = [0, 0.13, 0.16], B = [0, 0.13, -0.16], k = [-0.27, -0.04, 0.05], K = [0.27, -0.04, 0.05], j = [-0.27, -0.04, -0.05], J = [0.27, -0.04, -0.05];
  const T = [0, 0.5, 0], l = [-0.25, 0.14, 0], r = [0.25, 0.14, 0];
  const sheet = (points, color) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points.flat()), 3));
    geometry.computeVertexNormals();
    return { geometry, matrix: place(0, 0, 0), color, shade: [1, 1] };
  };
  const mesh = laid([
    sheet([L, B, J, L, J, j, B, R, J], '#c3d6ec'),
    sheet([l, [0, 0.1, 0.09], T], '#ffffff'), sheet([[0, 0.1, 0.09], r, T], '#dfeaf7'), sheet([l, r, T], '#cddcee'),
    sheet([L, k, F], '#ffffff'), sheet([k, K, F], '#eef4fb'), sheet([K, R, F], '#d9e6f5'),
    ...[[L, F], [F, R], [l, T], [T, r], [[0, 0.13, 0.095], T], [L, k], [K, R], [k, F], [F, K]].map(([a, b]) => rod(a, b, 0.0055, '#86a6cc', 5)),
  ]);
  mesh.userData.castShadow = true;
  return mesh;
}

/** The frog, sitting, one wide or so and 0.85 tall. Its eyes and throat are apart, to blink and to puff. */
function makeFrog() {
  const GREEN = '#58c832', BELLY = '#f7f3a6', TOES = '#b5e56a', DARK = '#3f9a2a', TURN = Math.PI / 2;
  const group = new THREE.Group(), body = new THREE.Group();
  const parts = [
    ball(0.31, 0, 0.27, -0.02, GREEN, { sy: 0.86, sz: 0.95 }, [0.74, 1.05], 20, 14),
    ball(0.25, 0, 0.225, 0.115, BELLY, { sx: 0.9, sy: 0.86, sz: 0.64 }, [0.88, 1.03], 18, 12),
    ball(0.29, 0, 0.47, 0.03, GREEN, { sx: 1.12, sy: 0.7, sz: 0.98 }, [0.88, 1.08], 24, 16),
    ball(0.262, 0, 0.41, 0.07, BELLY, { sy: 0.46, sz: 0.9 }, [0.92, 1.04], 20, 12),
    { geometry: new THREE.TorusGeometry(0.26, 0.0125, 6, 22, 1.9), matrix: place(0, 0.432 + 0.26 * Math.cos(0.77), 0.318 - 0.26 * Math.sin(0.77), { rx: -0.77, rz: -TURN - 0.95 }), color: '#2c5a22' },
  ];
  for (const s of [-1, 1]) {
    parts.push(
      ball(0.128, s * 0.168, 0.652, 0.055, GREEN, {}, [0.9, 1.08]),
      ball(0.05, s * 0.262, 0.44, 0.196, '#ff9aa6', { ry: s * 0.75, sy: 0.62, sz: 0.3 }, [1, 1], 12, 8),
      ball(0.011, s * 0.045, 0.548, 0.293, DARK, {}, [1, 1], 8, 6),
      ball(0.068, s * 0.215, 0.15, 0.2, GREEN, { rz: s * 0.16, sy: 2.1 }, [0.8, 1.04], 12, 10),
      ball(0.082, s * 0.232, 0.03, 0.285, GREEN, { sx: 1.1, sy: 0.36, sz: 1.15 }, [0.86, 1.02], 12, 8),
      ball(0.17, s * 0.33, 0.165, -0.06, GREEN, { sx: 0.62, sy: 0.78, sz: 1.05 }, [0.7, 1], 14, 10),
      ball(0.1, s * 0.365, 0.03, 0.11, GREEN, { ry: s * 0.3, sx: 0.72, sy: 0.3, sz: 1.45 }, [0.84, 1], 12, 8),
    );
    for (const [dx, dz] of [[-0.06, 0.06], [0, 0.092], [0.06, 0.06]]) parts.push(ball(0.034, s * 0.232 + dx, 0.032, 0.285 + dz, TOES, { sy: 0.8 }, [0.9, 1.04], 8, 6));
    for (const [dx, dz] of [[-0.045, 0.125], [0.008, 0.155], [0.058, 0.12]]) parts.push(ball(0.034, s * (0.385 + dx), 0.032, 0.12 + dz, TOES, { sy: 0.8 }, [0.9, 1.04], 8, 6));
  }
  body.add(made(parts));
  const eyes = made([-1, 1].flatMap((s) => [
    ball(0.103, s * 0.168, 0, 0.115, '#ffffff', {}, [0.95, 1]),
    ball(0.06, s * 0.158, 0.002, 0.178, '#1b1612', { sz: 0.82 }, [1, 1], 14, 10),
    ball(0.021, s * 0.158 + 0.026, 0.03, 0.224, '#ffffff', {}, [1, 1], 8, 6),
  ]), false);
  eyes.position.y = 0.668;
  const throat = made([ball(0.1, 0, 0, 0, '#fffbd0', {}, [0.92, 1.05])], false);
  throat.position.set(0, 0.335, 0.2);
  body.add(eyes, throat);
  group.add(body);
  group.scale.setScalar(FROG.wide / 0.92);
  return { group, body, eyes, throat };
}

/* ---------------------------------------------------------------- names -- */

const FACE = 'DhoopBaarishDevanagari';
let writing = null;
const DOTS = 3; // canvas pixels to one pixel of the flat view

/** The Hindi of a name on a white card with an edge of the name's colour, one unit to a pixel of the flat view. */
function nameCard(text, edge, tall) {
  const font = `${Math.round(tall * 0.58 * DOTS)}px "${FACE}", "Noto Sans Devanagari", sans-serif`;
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const wide = probe.measureText(text).width / DOTS + tall * 0.7;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(wide * DOTS); canvas.height = Math.round(tall * DOTS);
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, rim = Math.round(H * 0.07);
  const round = (inset, r) => { c.beginPath(); c.roundRect(inset, inset, W - 2 * inset, H - 2 * inset, r); c.fill(); };
  if (Array.isArray(edge)) {
    const all = c.createLinearGradient(0, 0, W, 0);
    edge.forEach((colour, i) => { all.addColorStop(i / edge.length, colour); all.addColorStop((i + 1) / edge.length - 0.001, colour); });
    c.fillStyle = all;
  } else c.fillStyle = edge;
  round(0, H * 0.24);
  c.fillStyle = '#ffffff'; round(rim, H * 0.24 - rim);
  c.font = font; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = c.strokeStyle = '#1f2d3d'; c.lineWidth = H * 0.014; c.lineJoin = 'round';
  c.strokeText(text, W / 2, H * 0.685);
  c.fillText(text, W / 2, H * 0.685);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return flat(new THREE.PlaneGeometry(wide, tall), '#ffffff', { map, alphaTest: 0.5 });
}

/** A word in solid letters, `tall` capitals high, standing on 0 with its middle at 0. One colour, or one a letter. */
function solidWord({ glyphs, unitsPerEm }, word, colours, tall) {
  const group = new THREE.Group(), em = tall / 0.714, list = [];
  let pen = 0, low = Infinity, high = -Infinity;
  [...word].forEach((char, n) => {
    const glyph = glyphs[char], path = new THREE.ShapePath();
    const x = (v) => (v + pen) / unitsPerEm, y = (v) => -v / unitsPerEm;
    for (const c of glyph.commands) {
      if (c[0] === 'M') path.moveTo(x(c[1]), y(c[2]));
      else if (c[0] === 'L') path.lineTo(x(c[1]), y(c[2]));
      else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]));
      else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]), x(c[5]), y(c[6]));
    }
    const geometry = new THREE.ExtrudeGeometry(path.toShapes(), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.024, bevelSegments: 2, curveSegments: 10 });
    geometry.computeBoundingBox();
    low = Math.min(low, geometry.boundingBox.min.x); high = Math.max(high, geometry.boundingBox.max.x);
    const colour = colours[n % colours.length];
    const paint = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, fog: false });
    const mesh = new THREE.Mesh(geometry, [paint(colour), paint(`#${new THREE.Color(colour).multiplyScalar(0.42).getHexString()}`)]);
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    list.push(mesh);
    pen += glyph.advance + 0.07 * unitsPerEm;
  });
  for (const mesh of list) { mesh.scale.setScalar(em); mesh.position.x = (-(low + high) / 2) * em; group.add(mesh); }
  return group;
}

/* ----------------------------------------------------------------- play -- */

/** How hard it rains: 0 to 1. A second before a step began is the end of the step before. */
function raining(step, t, T) {
  if (step === 6) return t < 0 ? 0 : 0.3 * ramp(t, T.raining - 0.25, 0.4) + 0.7 * ramp(t, T.raining + 0.4, 1.4);
  if (step === 7 || step === 8) return 1;
  if (step === 9 || step === 10) return 0.62;
  if (step === 11) return t < 0 ? 0.62 : 0.62 * (1 - ramp(t, T.stops - 0.5, 1.2));
  return 0;
}

/** Hands at rest, and the places they go: the child's own metres from the hips; x is the class's left and right. */
const REST_L = [-0.2, 0.02, 0.03], REST_R = [0.2, 0.02, 0.03];
const BROW = [0.125, 0.6, 0.19], ON_HEAD = [-0.13, 0.66, 0.12], BEHIND = [-0.13, 0.06, -0.17];
const HOLD = [0.215, 0.25, 0.12];

/** What the child does at second `t` of a step. All numbers but the mouth and the eyes. */
function poseAt(step, t, T, now) {
  const p = { x: CHILD.x, z: CHILD.z, yaw: 0, hop: 0, crouch: 0, walk: 0, stride: 0, up: 0, side: 0, tilt: 0, lean: 0, flat: 0, L: REST_L, R: REST_R, thumb: 0, mouth: 'smile', eyes: 'open' };
  const wave = [0.27 + 0.05 * Math.sin(t * 8.5), 0.55, 0.06];
  switch (step) {
    case 1: {
      const k = clamp01(t / 1.15);
      p.x = lerp(-1.75, CHILD.x, k * (2 - k) * 0.5 + k * 0.5); p.yaw = 0.95 * (1 - ramp(t, 0.95, 0.35)); p.walk = 1 - ramp(t, 0.95, 0.25); p.stride = t * 9;
      p.L = mix3(REST_L, [-0.17, 0.05, 0.1 * Math.sin(t * 9)], p.walk); p.R = mix3(REST_R, [0.17, 0.05, -0.1 * Math.sin(t * 9)], p.walk);
      const waving = during(t, 0.6, 2.2, 0.35) + during(t, 5.0, 6.4, 0.35);
      p.R = mix3(p.R, wave, waving);
      const right = during(t, T.sunnyDay, T.rainyDay, 0.3), left = during(t, T.rainyDay, 5.0, 0.3);
      p.side = 0.6 * right - 0.6 * left; p.up = 0.35 * (right + left);
      p.R = mix3(p.R, [0.34, 0.5, 0.1], right); p.L = mix3(p.L, [-0.34, 0.5, 0.1], left);
      p.mouth = 'laugh';
      if (t > 5.1 && t < 6.2) p.eyes = 'happy';
      break;
    }
    case 2: {
      const see = ramp(t, T.sun - 0.3, 0.5);
      p.side = 0.5 * see; p.up = 0.05 + 0.3 * ramp(t, T.sun, 1.2) * see; p.yaw = 0.18 * see;
      p.R = mix3(p.R, [0.37, 0.42, 0.12], during(t, T.sun, T.sunny - 0.05, 0.35));
      const shade = ramp(t, T.sunny, 0.45);
      p.R = mix3(p.R, BROW, shade); p.flat = shade;
      p.mouth = t > T.sun && t < T.sun + 1 ? 'oh' : shade > 0.5 ? 'laugh' : 'smile';
      const back = ramp(t, T.sunny + 1.6, 0.7);
      p.side = lerp(p.side, 0.12, back); p.up = lerp(p.up, 0.05, back); p.yaw *= 1 - back;
      break;
    }
    case 3: {
      const a = T.wear - 0.75;
      p.side = 0.12; p.R = mix3(BROW, REST_R, ramp(t, T.wear + 0.35, 0.5)); p.flat = 1 - ramp(t, T.wear + 0.3, 0.3);
      p.L = mix3(REST_L, BEHIND, ramp(t, a, 0.35));
      p.L = mix3(p.L, [-0.36, 0.42, 0.2], ramp(t, a + 0.4, 0.35));
      p.L = mix3(p.L, ON_HEAD, ramp(t, T.wear, 0.45));
      p.L = mix3(p.L, REST_L, ramp(t, T.wear + 0.85, 0.5));
      p.R = mix3(p.R, [0.33, 0.52, 0.1], during(t, T.wear + 1.5, T.wear + 3.1, 0.35));
      p.hop = 0.05 * jumps(t, T.wear + 1.7, 2);
      p.mouth = t > T.wear + 0.4 ? 'laugh' : 'smile';
      if (t > T.wear + 1.6 && t < T.wear + 2.8) p.eyes = 'happy';
      break;
    }
    case 4: {
      const turn = ramp(t, 0.1, 0.5), feel = during(t, T.clothes - 0.35, 5.2, 0.4), glad = during(t, 4.75, 7.6, 0.4);
      p.yaw = 0.45 * turn * (1 - glad); p.side = 0.4 * turn * (1 - glad); p.up = 0.05 * turn;
      p.R = mix3(REST_R, [0.4, 0.31, 0.08], feel * (1 - glad)); p.x += 0.12 * feel * (1 - glad);
      p.R = mix3(p.R, [0.22, 0.27, 0.27], glad);
      p.thumb = glad;
      p.mouth = t > 3.6 ? 'laugh' : 'smile';
      if (glad > 0.6 && t < 6.2) p.eyes = 'happy';
      p.hop = 0.05 * jumps(t, 5.0, 2);
      break;
    }
    case 5: {
      const look = ramp(t, T.oh - 0.15, 0.35), k = ramp(t, T.clouds, 2.6);
      p.up = 0.42 * look; p.side = lerp(-0.6, 0.45, k) * look;
      p.L = mix3(REST_L, [-0.13, 0.27, 0.19], during(t, T.oh, T.clouds + 0.5, 0.3));
      p.L = mix3(p.L, [-0.37, 0.52, 0.1], during(t, T.clouds + 0.5, 4.0, 0.4));
      p.mouth = t > T.oh - 0.1 && t < T.clouds + 2.2 ? 'oh' : 'smile';
      break;
    }
    case 6: {
      const feel = ramp(t, T.raining + 0.1, 0.5);
      p.up = lerp(0.42, 0.26, feel); p.side = lerp(0.45, 0.3, feel);
      p.R = mix3(REST_R, [0.36, 0.3, 0.17], feel);
      const down = during(t, T.drip - 0.25, T.splash + 1.0, 0.3);
      p.up = lerp(p.up, -0.22, down); p.side = lerp(p.side, 0.42, down);
      const glee = ramp(t, T.splash + 0.1, 0.3);
      p.hop = 0.07 * jumps(t, T.splash + 0.3, 3);
      p.L = mix3(REST_L, [-0.33, 0.4, 0.12], glee);
      p.mouth = t > T.raining + 0.4 ? 'laugh' : 'smile';
      if (glee > 0.5 && t < 5.4) p.eyes = 'happy';
      break;
    }
    case 7: {
      p.R = mix3([0.36, 0.3, 0.17], [-BEHIND[0], BEHIND[1], BEHIND[2]], ramp(t, 0.02, 0.3));
      p.R = mix3(p.R, HOLD, ramp(t, 0.35, 0.65));
      p.L = mix3([-0.33, 0.4, 0.12], REST_L, ramp(t, 0, 0.4));
      const look = during(t, T.open - 0.5, T.open + 1.6, 0.35);
      p.up = 0.36 * look; p.side = 0.18 * look;
      const feel = during(t, T.open + 2.0, 6.6, 0.45);
      p.L = mix3(p.L, [-0.38, 0.3, 0.16], feel); p.side -= 0.3 * feel;
      p.hop = 0.06 * jumps(t, T.open + 0.05, 1);
      p.mouth = t > T.open ? 'laugh' : 'smile';
      if (t > T.open + 0.5 && t < T.open + 1.9) p.eyes = 'happy';
      break;
    }
    case 8: {
      // The umbrella goes from one hand to the other and is laid on the grass.
      p.L = mix3([-0.05, 0.26, 0.2], [-0.36, 0.14, 0.05], ramp(t, 0.2, 0.35));
      p.R = mix3(mix3(HOLD, [0.02, 0.26, 0.2], ramp(t, 0, 0.2)), REST_R, ramp(t, 0.2, 0.3));
      const reachUp = during(t, T.coat - 0.2, T.coat + 1.0, 0.3);
      p.L = mix3(p.L, [-0.17, 0.66, 0.05], reachUp); p.R = mix3(p.R, [0.17, 0.66, 0.05], reachUp);
      p.L = mix3(p.L, REST_L, ramp(t, T.coat + 0.7, 0.4));
      const show = during(t, T.coat + 1.9, 6.4, 0.4);
      p.L = mix3(p.L, [-0.34, 0.22, 0.14], show); p.R = mix3(p.R, [0.34, 0.22, 0.14], show);
      p.yaw = 0.5 * Math.sin((t - T.coat - 2) * 1.7) * show;
      p.hop = 0.08 * jumps(t, T.coat + 1.15, 2, 0.4);
      p.mouth = t > T.coat + 0.9 ? 'laugh' : 'smile';
      if (t > T.coat + 2 && t < T.coat + 3.4) p.eyes = 'happy';
      break;
    }
    case 9: {
      const s = T.sail, down = ramp(t, 0.55, s - 0.9);
      p.crouch = 0.85 * down * (1 - ramp(t, s + 1.5, 0.6));
      p.yaw = 0.62 * ramp(t, 0.3, 0.5) * (1 - 0.55 * ramp(t, s + 1.4, 0.6));
      p.side = 0.3 * ramp(t, 0.3, 0.5); p.up = -0.22 * ramp(t, 0.2, 0.5);
      const carry = 1 - ramp(t, s + 0.1, 0.4);
      const held = mix3([0, 0.17, 0.24], [0.02, 0.02, 0.32], down);
      p.L = mix3(REST_L, [held[0] - 0.13, held[1], held[2]], carry * ramp(t, 0, 0.25));
      p.R = mix3(REST_R, [held[0] + 0.13, held[1], held[2]], carry * ramp(t, 0, 0.25));
      const clap = during(t, s + 1.9, 8.6, 0.35), beat = 0.5 + 0.5 * Math.sin(t * 10.5);
      p.L = mix3(p.L, [-0.045 - 0.1 * beat, 0.26, 0.24], clap); p.R = mix3(p.R, [0.045 + 0.1 * beat, 0.26, 0.24], clap);
      p.hop = 0.05 * jumps(t, s + 2.4, 3);
      p.mouth = t > s ? 'laugh' : 'smile';
      if (t > s + 2.3 && t < s + 3.9) p.eyes = 'happy';
      break;
    }
    case 10: {
      const see = ramp(t, 0.15, 0.4), k = ramp(t, T.hop, T.each * 3);
      p.side = lerp(0.75, 0.42, k) * see; p.up = -0.12 * see; p.yaw = 0.3 * see;
      p.L = mix3(REST_L, [-0.12, 0.3, 0.18], during(t, 0.5, T.croak, 0.3)); p.R = mix3(REST_R, [0.12, 0.3, 0.18], during(t, 0.5, T.croak, 0.3));
      // Down like the frog, hands by the feet, and hop as it hopped.
      const frogged = during(t, T.croaks + 0.45, 8.6, 0.5);
      const h1 = jumps(t, 4.3, 2, 0.6), h2 = jumps(t, 6.5, 3, 0.6), up = Math.max(h1, h2);
      p.crouch = frogged * (1 - 0.75 * up);
      p.hop = 0.17 * up;
      const paws = lerp(0.03, 0.36, up);
      p.L = mix3(p.L, [-0.17 - 0.1 * up, paws, 0.25], frogged); p.R = mix3(p.R, [0.17 + 0.1 * up, paws, 0.25], frogged);
      p.side = lerp(p.side, 0.25, frogged); p.yaw = lerp(p.yaw, 0.15, frogged);
      p.mouth = t < 0.9 ? 'oh' : 'laugh';
      if (up > 0.3) p.eyes = 'happy';
      break;
    }
    case 11: {
      const feel = during(t, 0.1, T.out, 0.35);
      p.R = mix3(REST_R, [0.36, 0.34, 0.17], feel); p.up = 0.35 * feel;
      const sun = during(t, T.out, T.bow, 0.3);
      p.side = 0.5 * sun; p.up += 0.34 * sun;
      const k = ramp(t, T.bow, 2.4), bow = during(t, T.bow - 0.05, 7.4, 0.3);
      p.up += 0.4 * bow; p.side += lerp(-0.55, 0.5, k) * bow;
      p.L = mix3(REST_L, [lerp(-0.34, -0.25, k), 0.58, 0.08], during(t, T.bow, 6.9, 0.35));
      p.R = mix3(p.R, [0.33, 0.6, 0.08], during(t, T.bow + 1.2, 6.9, 0.35));
      p.hop = 0.12 * jumps(t, T.bow + 1.5, 3);
      p.mouth = t > T.out ? 'laugh' : 'smile';
      if (t > T.bow + 1.6 && t < T.bow + 2.9) p.eyes = 'happy';
      // A hand to the cap, ready for the last line.
      p.R = mix3(p.R, [0.17, 0.62, 0.1], ramp(t, 7.2, 0.5));
      break;
    }
    default: {
      const sun = during(t, T.first - 0.1, T.second, 0.3), rain = during(t, T.second - 0.1, T.both, 0.3), glad = ramp(t, T.both, 0.3);
      p.R = mix3([0.17, 0.62, 0.1], [0.31, 0.6, 0.1], ramp(t, T.first - 0.05, 0.4));
      p.L = mix3(REST_L, [-0.36, 0.12, 0.08], ramp(t, T.second - 0.8, 0.3)); p.L = mix3(p.L, [-0.36, 0.42, 0.1], ramp(t, T.second - 0.2, 0.45));
      p.side = 0.45 * sun - 0.45 * rain; p.up = 0.2 * (sun + rain);
      p.hop = 0.15 * jumps(t, T.both + 0.05, 4, 0.52);
      p.R = mix3(p.R, [0.31 + 0.045 * Math.sin(t * 8), 0.6, 0.1], glad);
      p.mouth = 'laugh';
      if (t > T.both && t < T.both + 2.1) p.eyes = 'happy';
    }
  }
  p.tilt = 0.03 * Math.sin(now * 0.9);
  return p;
}

/** Between two poses: every number, and every hand. */
function between(a, b, k) {
  const p = { ...b };
  for (const key of ['x', 'z', 'yaw', 'hop', 'crouch', 'walk', 'up', 'side', 'tilt', 'lean', 'flat', 'thumb']) p[key] = lerp(a[key], b[key], k);
  p.L = mix3(a.L, b.L, k); p.R = mix3(a.R, b.R, k);
  return p;
}

const point = new THREE.Vector3(), other = new THREE.Vector3(), hue = new THREE.Color(), still = new THREE.Matrix4(), turnTo = new THREE.Quaternion(), flatTurn = new THREE.Quaternion(), euler = new THREE.Euler();
const NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);

AFRAME.registerComponent('dhoopbaarish', {
  schema: {
    /** Where the class's eyes are, in the stand's own metres: what is far is placed by where it is seen from there. */
    eye: { type: 'vec3', default: { x: 0, y: 0.8, z: 2.7 } },
    /** JSON: for each step, null or { en: [rows], hi, colour } ('rainbow' for one colour a letter), and its length in seconds. */
    names: { type: 'string', default: '[]' },
    long: { type: 'string', default: '[]' },
  },

  init() {
    const { eye } = this.data;
    this.seen = (px, py, away, to = new THREE.Vector3()) => to.set(eye.x + ((px - 640) / FOCAL) * away, eye.y + ((360 - py) / FOCAL) * away, eye.z - away);
    this.long = JSON.parse(this.data.long);
    this.root = new THREE.Group();

    this.pages = Object.fromEntries(Object.entries(PAGE).map(([name, colour]) => [name, new THREE.Color(colour)]));
    this.page = flat(new THREE.SphereGeometry(38, 24, 16), PAGE.hello, { side: THREE.BackSide, depthWrite: false });
    this.page.renderOrder = -9;
    this.stand = standGroup();
    this.puddle = puddleGroup();
    this.root.add(this.page, this.stand.group, this.puddle);

    this.child = makeChild();
    this.cap = makeCap();
    this.umbrella = makeUmbrella();
    this.line = clothesLine();
    this.boat = boatMesh();
    this.frog = makeFrog();
    this.root.add(this.child.group, this.cap, this.umbrella.group, this.line.group, this.boat, this.frog.group);

    this.sun = sunGroup();
    this.clouds = [cloudGroup(), cloudGroup()];
    this.root.add(this.sun.group, ...this.clouds.map((cloud) => cloud.group));

    // The sun's beams, from its face to the clothes: soft, and clear at the far end.
    this.beams = CLOTHES.map((item) => {
      const a = this.seen(SUN.home[0], SUN.home[1], SUN.away - 0.6), b = new THREE.Vector3(item.x, LINE.high - item.tall * 0.5, LINE.z - 0.06);
      const across = 0.24, wide = 0.3, geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([a.x - across, a.y + across, a.z, a.x + across, a.y - across, a.z, b.x + wide, b.y - wide, b.z, b.x - wide, b.y + wide, b.z]), 3));
      geometry.setIndex([0, 1, 2, 0, 2, 3]);
      const beam = flat(geometry, '#fff3a0', { transparent: true, opacity: 0, depthWrite: false });
      beam.renderOrder = -1;
      this.root.add(beam);
      return beam;
    });

    // The bow, behind the stand.
    const unit = BOW.away / FOCAL;
    this.bow = new THREE.Group();
    this.seen(BOW.x, BOW.y, BOW.away, this.bow.position);
    this.bands = RAINBOW.map((colour, i) => {
      const mesh = flat(bandGeometry((BOW.out - (i + 1) * BOW.band) * unit, (BOW.out - i * BOW.band) * unit), colour.sky);
      this.bow.add(mesh);
      return mesh;
    });
    this.root.add(this.bow);

    // The rain: drops, the beads they break into, what runs off the umbrella, and the few under a small cloud.
    const tear = new THREE.LatheGeometry(TEAR(), 8), bead = new THREE.SphereGeometry(1, 8, 6);
    this.drops = many(tear, '#2f8fe8', RAIN.drops);
    this.beads = many(bead, '#4aa3f0', RAIN.drops * 2);
    this.rim = many(tear.clone(), '#2f8fe8', 24);
    this.few = many(tear.clone(), '#2f8fe8', 6);
    this.crown = many(bead.clone(), '#3f9cf0', 3 * 16);
    this.bigs = many(tear.clone(), '#1f86ea', 3);
    this.root.add(this.drops, this.beads, this.rim, this.few, this.crown, this.bigs);
    this.ripples = [0, 1, 2, 3, 4, 5].map((i) => { const ring = ripple(i < 3 ? '#ffffff' : '#e6f5ff'); this.root.add(ring); return ring; });

    const random = chance(11);
    this.fall = [];
    while (this.fall.length < RAIN.drops) {
      // Each falls from where the clouds' underside is SEEN, clear of the name on the left.
      const z = lerp(-0.95, 1.0, random()), away = eye.z - z, px = lerp(425, 1135, random());
      const x = eye.x + ((px - 640) / FOCAL) * away;
      if ((x / (STAND.rx - 0.1)) ** 2 + (z / (STAND.rz - 0.06)) ** 2 > 1) continue;
      const body = Math.hypot(x - CHILD.x, z - CHILD.z);
      // None falls between the class and the child's face.
      if (z > CHILD.z - 0.1 && Math.abs(px - 640 - (CHILD.x / (eye.z - CHILD.z)) * FOCAL) < 82) continue;
      if (body < 0.42 && this.fall.filter((d) => d.body < 0.42).length > 5) continue;
      this.fall.push({ x, z, body, top: eye.y + ((360 - 168) / FOCAL) * away, phase: random(), every: 1.05 + random() * 0.3, share: random(), turn: random() * 6.28 });
    }

    this.names = [];
    writing ??= new FontFace(FACE, 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((loaded) => { document.fonts.add(loaded); });
    Promise.all([loadOutlines(), writing.catch((error) => console.error('[dhoopbaarish] could not load the writing face', error))]).then(([outlines]) => {
      if (this.left) return;
      const unit4 = SIGN.away / FOCAL;
      this.names = JSON.parse(this.data.names).map((name) => {
        if (!name) return null;
        const colours = name.colour === 'rainbow' ? RAINBOW.map((c) => c.sky) : [name.colour];
        const group = new THREE.Group();
        name.en.forEach((row, i) => { const word = solidWord(outlines, row, colours, SIGN.tall); word.position.y = -i * SIGN.row; group.add(word); });
        const card = nameCard(name.hi, name.colour === 'rainbow' ? colours : name.colour, SIGN.card);
        card.position.y = -(name.en.length - 1) * SIGN.row - SIGN.gap - SIGN.card / 2;
        group.add(card);
        this.seen(SIGN.x, SIGN.y, SIGN.away, group.position);
        group.userData.size = unit4;
        group.visible = false;
        this.root.add(group);
        return group;
      });
    });

    this.el.setObject3D('life', this.root);
  },

  tick() {
    const step = Math.min(12, Math.max(1, stepNumber())), t = stepSeconds(), now = lessonSeconds();
    const lang = document.body.dataset.lang ?? 'en';
    if (lang !== this.lang) { this.lang = lang; this.T = timesFor(lang); }
    const { T } = this;
    this.sky(step, t, T, now);
    this.act(step, t, T, now);
    this.hold(step, t, T, now);
    this.drying(step, t, T, now);
    this.afloat(step, t, T, now);
    this.hopper(step, t, T, now);
    this.splashes(step, t, T);
    this.rain(step, t, T, now);
    const word = [0, 0, T.sunny, T.cap, T.clothes, T.clouds + 1.55, T.raining, T.umbrella, T.raincoat, T.boat, T.frog, T.bow, 0][step];
    this.names.forEach((group, i) => {
      if (!group) return;
      const size = i === step - 1 ? popped(t, word - 0.05, 0.45) : 0;
      group.visible = size > 0.001;
      group.scale.setScalar(Math.max(0.0001, size * group.userData.size));
    });
  },

  /** How grey the day is: 0 a bright day, 1 rain. */
  grey(step, t, T) {
    if (step <= 4 || step === 12) return 0;
    if (step === 5) return 0.68 * ramp(t, T.clouds + 0.2, 3.6);
    if (step === 6) return 0.68 + 0.32 * ramp(t, 0.2, 2.5);
    if (step === 11) return 1 - ramp(t, T.out - 0.7, 2.4);
    return 1;
  },

  /** The page, the grass and the shadow; the sun; the clouds; the beams; the bow. */
  sky(step, t, T, now) {
    const { pages, page, stand, sun, clouds } = this;
    const grey = this.grey(step, t, T);
    const bright = step === 1 ? 0 : step === 2 ? ramp(t, T.sun, 1.6) : 1;
    hue.copy(pages.hello).lerp(pages.sunny, bright);
    page.material.color.copy(hue).lerp(pages.cloudy, clamp01(grey / 0.6)).lerp(pages.rain, clamp01((grey - 0.6) / 0.4));
    page.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    stand.green.forEach((material) => material.color.setScalar(1 - 0.13 * grey));
    stand.shade.material.opacity = lerp(lerp(0.2, 0.34, bright), 0.05, grey);

    // The sun.
    let at = SUN.home, size = 1, rays = 1, glow = 0.55, show = true;
    const move = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
    if (step === 1) { at = move(move(SUN.gone, SUN.peep, ramp(t, T.sunnyDay - 0.15, 0.75)), SUN.gone, ramp(t, 5.6, 0.9)); rays = 0.9; }
    if (step === 2) {
      const rise = ramp(t, T.sun - 0.35, 1.35), back = ramp(t, 5.4, 1.0);
      at = move(move(SUN.low, SUN.big, rise), SUN.home, back);
      rays = lerp(0.35, 1.08, ramp(t, T.sun + 0.7, 0.9)); size = lerp(SUN.more, 1, back); glow = lerp(0, 1, ramp(t, T.sun + 0.7, 1)) - 0.45 * back;
      show = t > T.sun - 0.35;
    }
    if (step === 4) { size = 1 + 0.13 * during(t, T.dries - 0.1, 5, 0.5); glow = 0.55 + 0.45 * during(t, T.dries - 0.1, 5, 0.5); }
    if (step === 5) { rays = 1 - 0.75 * ramp(t, T.clouds + 1.7, 0.9); glow *= 1 - ramp(t, T.clouds + 1.2, 1.2); }
    if (step === 11) { rays = lerp(0.3, 1, ramp(t, T.out - 0.2, 0.9)); glow *= 1 - grey; }
    if (step >= 6 && step <= 10) show = false;
    if (step === 11) { size = 1 + 0.16 * bump(t, T.out + 0.2, 1.4); show = t > T.out - 0.9; }
    if (step === 12) { const lit = bump(t, T.first - 0.05, 1.1); size = 1 + 0.24 * lit; glow = 0.55 + 0.45 * lit; }
    sun.group.visible = show;
    this.seen(at[0], at[1], SUN.away, sun.group.position);
    sun.group.scale.setScalar((SUN.disc / FOCAL) * SUN.away * size * (1 + 0.012 * Math.sin(now * 1.7)));
    sun.turning.rotation.z = now * 0.22;
    sun.turning.scale.setScalar(rays);
    sun.glow.material.opacity = clamp01(glow);
    sun.glow.visible = glow > 0.01;

    // The clouds: [0] stands over the child, [1] goes in front of the sun.
    const from = [[-330, 104], [-250, 112]], home = [CLOUD.over, CLOUD.hide];
    clouds.forEach((cloud, i) => {
      let place2 = home[i], big = CLOUD.size * (i ? 1.08 : 0.82), there = step >= 5 && step <= 11, light = 1;
      if (step === 5) place2 = move(from[i], home[i], smooth((t - T.clouds + (i ? 0.3 : 0.15)) / (i ? 2.7 : 1.9)));
      if (step === 11) { const k = ramp(t, T.stops, T.out - T.stops + 1.05); place2 = move(home[i], i ? [1560, 60] : [-330, 60], k); there = k < 1; }
      if (i === 0 && step === 1) { place2 = move(move([-330, 40], CLOUD.small, ramp(t, T.rainyDay - 0.15, 0.75)), [-330, 40], ramp(t, 5.6, 0.9)); big = CLOUD.size * 0.76; there = t > T.rainyDay - 0.2 && t < 6.5; }
      if (i === 0 && step === 12) { place2 = move([-330, 90], CLOUD.small, ramp(t, T.second - 0.75, 0.8)); big = CLOUD.size * (0.8 + 0.13 * bump(t, T.second + 0.05, 1.1)); there = t > T.second - 0.75; light = 1 + 0.16 * bump(t, T.second + 0.05, 1.3); }
      cloud.group.visible = there;
      this.seen(place2[0], place2[1] + 3 * Math.sin(now * 1.1 + i * 2), CLOUD.away - i * 0.4, cloud.group.position);
      cloud.group.scale.setScalar(big);
      cloud.body.material.color.setScalar(light);
    });
    this.nearCloud = clouds[0].group;

    // The beams that dry the clothes.
    this.beams.forEach((beam, i) => {
      const k = step === 4 ? during(t, T.dries - 0.05 + 0.12 * i, 5.2, 0.5) : 0;
      beam.material.opacity = 0.6 * k * (0.9 + 0.1 * Math.sin(now * 3 + i));
      beam.visible = k > 0.01;
    });

    // The bow grows from the left foot to the right.
    const drawn = step === 11 ? smooth((t - T.bow + 0.05) / 2.3) : step === 12 ? 1 : 0;
    this.bow.visible = drawn > 0;
    for (const band of this.bands) band.geometry.setDrawRange(0, Math.round(BOW.parts * drawn) * 6);
  },

  /** The child's body. */
  act(step, t, T, now) {
    const { child } = this;
    let p = poseAt(step, t, T, now);
    // Each step starts from where the last one ended.
    if (step > 1 && t < 0.45) p = between(poseAt(step - 1, (this.long[step - 2] ?? 7.5), T, now), p, smooth(t / 0.45));
    this.pose = p;
    const blink = p.eyes === 'open' && frac(now / 3.7) > 0.965;

    const bend = p.crouch * 68 * DEG;
    child.group.position.set(p.x, p.hop * CHILD.tall, p.z);
    child.group.rotation.y = p.yaw;
    child.hips.position.y = BODY.hip - 2 * BODY.leg * (1 - Math.cos(bend)) + 0.004 * Math.sin(now * 2.2) + 0.012 * p.walk * Math.abs(Math.sin(p.stride));
    child.hips.rotation.x = 0.16 * p.crouch;
    child.legs.forEach((leg, i) => {
      const swing = p.walk * 0.55 * Math.sin(p.stride + i * Math.PI);
      const tuck = 0.5 * clamp01(p.hop / 0.1) * (1 - p.crouch);
      leg.thigh.rotation.x = -bend - child.hips.rotation.x + swing - tuck * 0.5;
      leg.thigh.rotation.z = (i ? 1 : -1) * 0.38 * p.crouch;
      leg.shin.rotation.x = 2 * bend + Math.max(0, swing) * 0.8 + tuck;
      leg.foot.rotation.x = -bend - tuck * 0.3;
    });
    child.head.rotation.set(-p.up - child.hips.rotation.x, p.side, p.tilt);
    reach(child.arms[0], p.L);
    reach(child.arms[1], p.R, p.flat);
    child.arms[0].thumb.visible = false;
    child.arms[1].thumb.visible = p.thumb > 0.3;

    const f = child.face, eyes = blink ? 'happy' : p.eyes;
    f.open.visible = eyes === 'open'; f.happy.visible = eyes === 'happy';
    f.smile.visible = p.mouth === 'smile'; f.laugh.visible = p.mouth === 'laugh'; f.oh.visible = p.mouth === 'oh';
    f.middles.position.set(clamp01(Math.abs(p.side) / 0.5) * Math.sign(p.side) * f.reach, clamp01(Math.abs(p.up) / 0.4) * Math.sign(p.up) * f.reach * 0.7, 0);

    // The raincoat: down over the head, then the hood up, then the boots.
    const on = step < 8 ? 0 : step > 8 ? 1 : ramp(t, T.coat, 0.75);
    child.coat.visible = on > 0;
    // It gathers up a little when the child squats, so that the boots are seen.
    const gather = 1 - 0.32 * p.crouch, full = 1 + 0.12 * Math.sin(on * Math.PI) + 0.1 * p.crouch;
    child.coat.position.y = 0.95 * (1 - on) + 0.35 * (1 - gather);
    child.coat.scale.set(full, gather, full);
    const sleeved = step < 8 ? 0 : step > 8 ? 1 : ramp(t, T.coat + 0.45, 0.3);
    child.arms.forEach((arm) => { arm.short.visible = sleeved < 0.5; });
    child.arms.forEach((arm) => arm.sleeves.forEach((sleeve) => { sleeve.visible = sleeved > 0.02; sleeve.scale.set(1, Math.max(0.05, sleeved), 1); }));
    const hooded = step < 8 ? 0 : step === 8 ? ramp(t, T.coat + 0.85, 0.45) : step === 11 ? 1 - ramp(t, T.out + 0.2, 0.6) : step === 12 ? 0 : 1;
    child.hood.visible = step > 8 || (step === 8 && t > T.coat + 0.6);
    // Down, it lies folded behind the neck; up, it goes with the head.
    child.hood.rotation.set(lerp(-1.75, child.head.rotation.x, hooded), child.head.rotation.y * hooded, child.head.rotation.z * hooded);
    child.hood.scale.set(lerp(0.85, 1, hooded), lerp(0.5, 1, hooded), lerp(0.62, 1, hooded));
    child.hood.position.y = 0.345 - 0.03 * (1 - hooded);
    this.hooded = hooded;
    child.legs.forEach((leg, i) => {
      const k = step < 8 ? 0 : step > 8 ? 1 : popped(t, T.coat + 1.2 + 0.4 * i, 0.3);
      leg.boot.visible = k > 0.02; leg.shoe.visible = !leg.boot.visible;
      leg.boot.scale.setScalar(Math.max(0.02, k));
    });

    // Drops bead on the coat and roll off it.
    const wet = step === 8 ? ramp(t, T.coat + 1.3, 0.5) : step === 9 || step === 10 ? 0.7 : step === 11 ? 0.7 * (1 - ramp(t, T.out, 0.8)) : 0;
    child.beads.visible = wet > 0.01;
    if (child.beads.visible) {
      for (let i = 0; i < 14; i += 1) {
        const k = frac(now / 1.7 + ((i * i * 0.271) % 1)), a = (((i * 0.618) % 1) * 2 - 1) * 1.25, h = lerp(0.3, -0.13, k * k * 0.5 + k * 0.5);
        const r = h > 0.29 ? 0.13 : lerp(0.217, 0.125, clamp01((h + 0.08) / 0.37)) + 0.008;
        const size = 0.0135 * wet * Math.sin(Math.PI * clamp01(k * 1.02)) ** 0.35;
        still.makeScale(size, size * 1.35, size).setPosition(Math.sin(a) * r, h, Math.cos(a) * r);
        child.beads.setMatrixAt(i, still);
      }
      child.beads.instanceMatrix.needsUpdate = true;
    }
    this.root.updateMatrixWorld(true);
  },

  /** A place on the child, in the stand's metres. */
  from(object, x = 0, y = 0, z = 0, to = point) {
    to.set(x, y, z);
    object.localToWorld(to);
    return this.root.worldToLocal(to);
  },

  /** Where the cap and the umbrella are: in a hand, on the head, or on the grass. */
  hold(step, t, T, now) {
    const { child, cap, umbrella } = this;
    const [left, right] = child.arms;

    // The cap: from behind the back to the head, where it stays (the hood goes over it), and lifted off at the end.
    const R = BODY.head, start = T.wear - 0.4;
    cap.visible = step > 3 || (step === 3 && t > start);
    // While the coat is drawn down over the head its peak would stand out through the cloth.
    const drawn = step === 8 ? ramp(t, T.coat, 0.75) : 0;
    if (drawn > 0.2 && drawn < 0.72) cap.visible = false;
    child.face.shade.visible = false;
    const onHead = step < 3 ? 0 : step === 3 ? ramp(t, T.wear + 0.18, 0.3) : step === 12 ? 1 - ramp(t, T.first - 0.05, 0.4) : 1;
    child.fringe.visible = onHead < 0.4;
    if (cap.visible) {
      this.from(child.head, 0, 0.187, 0, other);
      child.head.getWorldQuaternion(turnTo);
      this.root.getWorldQuaternion(flatTurn);
      turnTo.premultiply(flatTurn.invert());
      if (step === 12) { this.from(right.hand, 0.06, 0.0, 0.03); euler.set(-0.1, 0.2, -0.22); } else { this.from(left.hand, 0.06, -R * 0.35, 0.02); euler.set(0, 0, 0); }
      cap.position.copy(point).lerp(other, onHead);
      cap.quaternion.setFromEuler(euler).slerp(turnTo, onHead);
      cap.scale.setScalar(CHILD.tall * (step === 3 ? lerp(0.55, 1, ramp(t, start, 0.35)) : 1));
      const sunlit = 1 - this.grey(step, t, T);
      child.face.shade.visible = onHead > 0.9 && sunlit > 0.05;
      child.face.shade.material.opacity = 0.3 * sunlit;
    }

    // The umbrella: from behind the back, over the head, on the grass, and out at the side at the end.
    umbrella.group.visible = step > 7 || (step === 7 && t > 0.28);
    this.cover = null;
    if (!umbrella.group.visible) return;
    const L = UMBRELLA.long;
    this.from(step === 7 || (step === 8 && t < 0.2) ? right.hand : left.hand, 0, 0, 0.02);
    let open = 1, tiltZ = 0.14, tiltX = 0.16;
    const lieAt = other.set(...REST.umbrella), LIE_Z = 1.12, LIE_X = 0.3;
    umbrella.group.scale.setScalar(1);
    if (step === 7) {
      const lift = ramp(t, 0.35, 0.65);
      umbrella.group.position.copy(point);
      tiltZ = lerp(-0.5, 0.14, lift); tiltX = lerp(-0.7, 0.16, lift);
      open = ramp(t, T.open - 0.08, 0.34) + 0.1 * bump(t, T.open + 0.2, 0.3);
      umbrella.group.scale.setScalar(lerp(0.6, 1, ramp(t, 0.28, 0.5)));
      if (open > 0.6) this.cover = true;
    } else {
      const lie = step === 8 ? ramp(t, 0.2, 0.5) : step === 12 ? 1 - ramp(t, T.second - 0.6, 0.6) : 1;
      umbrella.group.position.copy(point).lerp(lieAt, lie);
      umbrella.group.position.y += 0.15 * Math.sin(lie * Math.PI);
      const upZ = step === 12 ? 0.88 + 0.05 * Math.sin(now * 5) * ramp(t, T.both, 0.4) : 0.14;
      tiltZ = lerp(upZ, LIE_Z, lie); tiltX = lerp(step === 12 ? 0.3 : 0.16, LIE_X, lie);
      const small = lerp(1, 0.8, step === 8 ? lie : 1);
      umbrella.group.scale.setScalar(small);
    }
    umbrella.group.rotation.set(tiltX, 0, tiltZ);
    const spread = lerp(0.12, 1, open);
    umbrella.canopy.scale.set(spread, lerp(1.9, 1, clamp01(open)), spread);
    if (this.cover) {
      umbrella.group.updateMatrix();
      const top = other.set(0, L, 0).applyMatrix4(umbrella.group.matrix);
      this.cover = { x: top.x, y: top.y, z: top.z, r: UMBRELLA.wide * spread };
    }
  },

  /** The clothes line: wet and dark and dripping, then light and dry in the wind. */
  drying(step, t, T, now) {
    const { group, pieces, drips } = this.line;
    const away = step === 4 ? 1 - ramp(t, 0, 0.6) : step === 5 ? ramp(t, T.clouds + 0.2, 1.0) : 1;
    group.visible = away < 1;
    if (!group.visible) return;
    group.position.x = 2.9 * away;
    const dryAt = (n) => (step === 5 ? 1 : ramp(t, T.dries + 0.25 + 0.4 * n, 2.0));
    pieces.forEach((mesh, n) => {
      const dry = dryAt(n), { rest } = mesh.userData;
      mesh.material.color.setRGB(lerp(0.3, 1, dry), lerp(0.34, 1, dry), lerp(0.42, 1, dry));
      const at = mesh.geometry.getAttribute('position'), tint = mesh.geometry.getAttribute('color'), tall = CLOTHES[n].tall;
      for (let i = 0; i < at.count; i += 1) {
        const x = rest[i * 3], y = rest[i * 3 + 1], k = -y / tall;
        const wind = Math.sin(now * 4.2 - k * 3.4 + n * 1.3 + x * 5), lift = dry * k * k;
        const pinch = 1 - (1 - dry) * 0.16 * k;
        at.setXYZ(i, x * pinch + lift * (0.05 * wind - 0.05), y * lerp(1.09, 0.97 - 0.05 * lift, dry), lift * (0.1 + 0.09 * wind) + 0.01 * Math.cos(x * 26) * (1 - dry));
        const shade = 1 - lift * 0.13 * (0.5 - 0.5 * Math.cos(now * 4.2 - k * 3.4 + n * 1.3 + x * 5)) - (1 - dry) * 0.12 * k;
        tint.setXYZ(i, shade, shade, shade);
      }
      at.needsUpdate = tint.needsUpdate = true;
    });
    // Drips: quick at first, slower, then none.
    for (let i = 0; i < 12; i += 1) {
      const n = i % 3, item = CLOTHES[n], dry = dryAt(n), wet = 1 - smooth(dry * 1.4);
      const k = frac(t / (0.75 + 0.05 * i) + i * 0.29), hem = LINE.high - item.tall * 1.09, y = hem * (1 - k * k);
      const size = wet > 0.05 ? 0.024 * Math.sqrt(wet) * clamp01(k * 6) : 0;
      if (size > 0.002 && step === 4) still.makeScale(size, size, size).setPosition(item.x + (Math.floor(i / 3) / 3 - 0.5) * item.wide * 0.62, y + 0.03, LINE.z + 0.03);
      drips.setMatrixAt(i, size > 0.002 && step === 4 ? still : NOWHERE);
    }
    drips.instanceMatrix.needsUpdate = true;
  },

  /** The puddle, and the paper boat. */
  afloat(step, t, T, now) {
    const { puddle, boat } = this;
    const full = step < 6 ? 0 : step === 6 ? 0.55 * ramp(t, T.raining + 0.6, T.splash - T.raining - 0.7) + 0.45 * ramp(t, T.splash, 1.6) : 1;
    puddle.visible = full > 0.02;
    puddle.scale.set(Math.max(0.02, full), 1, Math.max(0.02, full));
    this.full = full;

    boat.visible = step >= 9;
    if (!boat.visible) return;
    const size = BOAT.long * (step === 9 ? popped(t, 0.02, 0.35) : 1);
    boat.scale.setScalar(Math.max(0.001, size));
    const [ax, az] = BOAT.from, [bx, bz] = BOAT.to;
    if (step === 9) {
      // In the two hands, then on the water, then across.
      const set = ramp(t, T.sail - 0.35, 0.35), go = clamp01((t - T.sail - 0.1) / 4.6), k = go * go * (3 - 2 * go);
      const [left, right] = this.child.arms;
      this.from(left.hand, 0, 0, 0, point); this.from(right.hand, 0, 0, 0, other);
      point.add(other).multiplyScalar(0.5);
      point.y += 0.02; point.z += 0.06;
      const moving = Math.sin(go * Math.PI);
      boat.position.set(lerp(point.x, lerp(ax, bx, k), set), lerp(point.y, 0.045, set) + 0.012 * Math.sin(now * 3.1) * set, lerp(point.z, lerp(az, bz, k) + 0.05 * Math.sin(k * 6.28), set));
      boat.rotation.set(0.05 * Math.sin(now * 2.3) * set, lerp(0.25, 0.12 * Math.sin(k * 6), set), (0.05 + 0.05 * moving) * Math.sin(now * 2.9) * set);
    } else {
      // It rocks at the far side of the puddle while the frog has the water; the frog's splash sends a wave under it.
      const wave = step === 10 ? bump(t, T.hop + 3 * T.each + 0.1, 1.2) * Math.sin((t - T.hop) * 14) : 0;
      boat.position.set(bx, 0.045 + 0.012 * Math.sin(now * 3.1) + 0.02 * wave, bz);
      boat.rotation.set(0.05 * Math.sin(now * 2.3), 0, 0.05 * Math.sin(now * 2.9) + 0.12 * wave);
    }
  },

  /** The frog: three hops and into the puddle; it croaks at each croak. */
  hopper(step, t, T, now) {
    const { group, body, eyes, throat } = this.frog;
    group.visible = step >= 10;
    if (!group.visible) return;
    const { spots } = FROG, last = spots[3];
    let x = last[0], z = last[1], y = -0.02, yaw = 0.05, air = 0, press = 0, arrive = 1;
    if (step === 10) {
      arrive = popped(t, 0.02, 0.4);
      const k = (t - T.hop) / T.each, n = Math.floor(k);
      if (k < 0) { [x, z] = spots[0]; yaw = -0.35; press = 0.5 * ramp(t, T.hop - 0.18, 0.16); y = 0; }
      else if (n < 3) {
        const u = clamp01((k - n) / 0.86), [ax, az] = spots[n], [bx, bz] = spots[n + 1];
        x = lerp(ax, bx, u); z = lerp(az, bz, u); y = [0.3, 0.34, 0.46][n] * 4 * u * (1 - u);
        air = Math.sin(u * Math.PI); press = 0.5 * bump(k - n, 0.84, 0.32);
        yaw = lerp(-0.75, -0.55, u);
      } else {
        yaw = lerp(-0.55, 0.05, ramp(t, T.hop + 3 * T.each, 0.35));
        press = 0.6 * bump(t, T.hop + 3 * T.each - 0.05, 0.4);
        const again = jumps(t, 6.5, 3, 0.6);
        y = -0.02 + 0.1 * again; air = 0.6 * again;
      }
    }
    if (step === 12) { const up = jumps(t, T.both + 0.1, 4, 0.52); y += 0.13 * up; air = 0.6 * up; }
    group.position.set(x, y, z);
    group.rotation.set(-0.28 * air, yaw, 0);
    group.scale.setScalar(Math.max(0.001, (FROG.wide / 0.92) * arrive));
    const breath = 0.012 * Math.sin(now * 2.6);
    body.scale.set(1 + 0.1 * press - 0.07 * air + breath * 0.4, 1 - 0.2 * press + 0.16 * air + breath, 1 + 0.1 * press - 0.05 * air);
    let puff = 0;
    if (step === 10) for (const [from, over] of [[T.croak, 0.5], [T.croaks, 0.5], [NOISE[0] - 0.05, 0.45], [NOISE[1], 0.5], [NOISE[1] + 0.55, 0.5]]) puff = Math.max(puff, bump(t, from, over) ** 0.5);
    throat.scale.setScalar(0.5 + 1.35 * puff);
    throat.position.z = 0.2 + 0.09 * puff;
    eyes.scale.y = puff > 0.75 ? 0.75 : frac(now / 4.3) > 0.97 ? 0.12 : 1;
  },

  /** The drip, the drop, the splash; the frog's splash; and the rings they leave. */
  splashes(step, t, T) {
    const { bigs, crown, ripples } = this;
    const events = [];
    if (step === 6) events.push({ at: T.drip, x: 0.16, z: 0.98, big: 0.55, drop: 0.052 }, { at: T.drop, x: 1.45, z: 0.86, big: 0.55, drop: 0.052 }, { at: T.splash, x: SPLASH.x, z: SPLASH.z, big: 1.15, drop: 0.085 });
    if (step === 9) events.push({ at: T.sail, x: BOAT.from[0], z: BOAT.from[1] + 0.06, big: 0.4 });
    if (step === 10) events.push({ at: T.hop + 3 * T.each - 0.05, x: FROG.spots[3][0], z: FROG.spots[3][1] + 0.05, big: 1.45 });
    for (let e = 0; e < 3; e += 1) {
      const event = events[e], since = event ? t - event.at : -9;
      // The big drop itself, falling into its moment.
      const fall = event?.drop ? 0.62 + since : -1;
      if (fall > 0 && since < 0) { const y = 1.3 * (1 - (fall / 0.62) ** 1.6); still.makeScale(event.drop, event.drop, event.drop).setPosition(event.x, y + event.drop, event.z); bigs.setMatrixAt(e, still); } else bigs.setMatrixAt(e, NOWHERE);
      for (let i = 0; i < 16; i += 1) {
        const life = event ? 0.45 + 0.25 * event.big : 1, k = since / life, a = (i / 16) * Math.PI * 2 + (i % 2) * 0.2, out = 0.55 + 0.45 * ((i * 0.618) % 1);
        if (event && k > 0 && k < 1 && (event.big > 0.6 || i % 2)) {
          const size = 0.033 * Math.sqrt(event.big) * (1 - 0.6 * k) * (0.7 + 0.5 * ((i * 0.377) % 1));
          still.makeScale(size, size, size).setPosition(event.x + Math.cos(a) * 0.5 * event.big * out * Math.sqrt(k), 0.02 + 1.45 * event.big * out * k * (1 - k) * 0.95, event.z + Math.sin(a) * 0.2 * event.big * out * Math.sqrt(k));
          crown.setMatrixAt(e * 16 + i, still);
        } else crown.setMatrixAt(e * 16 + i, NOWHERE);
      }
      const ring = ripples[e], k = since / 1.0, there = Boolean(event) && k > 0 && k < 1;
      ring.visible = there;
      if (there) { const r = (0.07 + 0.2 * Math.sqrt(k)) * (0.6 + 0.6 * event.big); ring.position.set(event.x, 0.03, event.z); ring.scale.set(r, r * 0.55, 1); ring.material.opacity = 0.95 * (1 - k); }
    }
    bigs.instanceMatrix.needsUpdate = crown.instanceMatrix.needsUpdate = true;
  },

  /** The rain, what the umbrella sheds, the puddle's rings, and the few drops of a small cloud. */
  rain(step, t, T, now) {
    const { drops, beads, rim, few, fall, cover, child, ripples } = this;
    const any = step >= 6 && step <= 11 && !(step === 11 && t > 3.5);
    drops.visible = beads.visible = any;
    rim.visible = Boolean(cover) && any;
    if (any) {
      const crown = child.hips.position.y * CHILD.tall + child.group.position.y + (this.hooded > 0.5 ? 0.775 : step < 8 ? 0.745 : 0.73) * CHILD.tall;
      fall.forEach((drop, i) => {
        const { top } = drop;
        const since = frac(now / drop.every + drop.phase) * drop.every;
        const seen = raining(step, t - since, T) > drop.share;
        let ground = 0.015, dx = 0, dz = 0;
        const target = cover && (step === 7 && t - since < T.open - 0.3 ? null : cover);
        if (target) {
          const ox = drop.x - target.x, oz = drop.z - target.z, off = Math.hypot(ox, oz);
          if (off < target.r * 0.97) { ground = target.y - UMBRELLA.dome * (1 - Math.sqrt(1 - (off / target.r) ** 2)); dx = ox / Math.max(0.05, off); dz = oz / Math.max(0.05, off); }
        } else {
          const off = Math.hypot(drop.x - this.pose.x, drop.z - this.pose.z);
          if (off < 0.3) { ground = crown - 0.12 * (off / 0.3) ** 2; dx = (drop.x - this.pose.x) / Math.max(0.05, off); }
        }
        const takes = (top - ground) / RAIN.speed, after = since - takes;
        if (seen && after < 0) { still.makeScale(0.021, 0.027, 0.021).setPosition(drop.x, top - RAIN.speed * since, drop.z); drops.setMatrixAt(i, still); } else drops.setMatrixAt(i, NOWHERE);
        for (const s of [0, 1]) {
          if (seen && after >= 0 && after < 0.32) {
            const k = after / 0.32, way = drop.turn + s * Math.PI, ax = dx * 0.9 + Math.cos(way) * (dx ? 0.35 : 1), az = dz * 0.9 + Math.sin(way) * (dx ? 0.35 : 1), size = 0.019 * (1 - k * 0.7);
            still.makeScale(size, size, size).setPosition(drop.x + ax * 0.14 * k, ground + 0.02 + 0.44 * k * (1 - k), drop.z + az * 0.14 * k);
            beads.setMatrixAt(i * 2 + s, still);
          } else beads.setMatrixAt(i * 2 + s, NOWHERE);
        }
      });
      drops.instanceMatrix.needsUpdate = beads.instanceMatrix.needsUpdate = true;
      if (rim.visible) {
        const { group } = this.umbrella, running = ramp(t, T.open + 0.25, 0.4);
        for (let i = 0; i < 24; i += 1) {
          const a = ((i % 8) / 8) * Math.PI * 2, k = frac(now / 0.85 + (i % 8) * 0.3819 + Math.floor(i / 8) / 3);
          point.set(Math.sin(a) * cover.r, UMBRELLA.long - UMBRELLA.dome - 0.03, Math.cos(a) * cover.r).applyMatrix4(group.matrix);
          point.z = Math.min(point.z, 0.98);
          const face = point.z > CHILD.z && Math.abs(point.x * 2.2 / (2.7 - point.z) - CHILD.x) < 0.36;
          const y = point.y * (1 - k ** 1.5), size = face ? 0 : 0.032 * running * clamp01(k * 8 + 0.3);
          if (size > 0.003) still.makeScale(size, size, size).setPosition(point.x, y + 0.03, point.z);
          rim.setMatrixAt(i, size > 0.003 ? still : NOWHERE);
        }
        rim.instanceMatrix.needsUpdate = true;
      }
    }

    // Rings on the puddle while it rains.
    const wet = raining(step, t, T);
    [[-0.42, 0.02], [0.12, -0.1], [0.46, 0.08]].forEach(([x, z], i) => {
      const ring = ripples[3 + i], k = frac(now / 1.3 + i / 3);
      ring.position.set(PUDDLE.x + x * this.full, 0.028, PUDDLE.z + z * this.full);
      ring.scale.set(0.03 + 0.17 * k, (0.03 + 0.17 * k) * 0.5, 1);
      ring.material.opacity = 0.8 * (1 - k) * clamp01(wet * 1.4) * this.full * this.full;
      ring.visible = ring.material.opacity > 0.02;
    });

    // The small cloud of the first and the last step.
    const small = (step === 1 && t > T.rainyDay + 0.2 && t < 6) || (step === 12 && t > T.second);
    few.visible = small;
    if (small) {
      const { position, scale } = this.nearCloud;
      for (let i = 0; i < 6; i += 1) {
        const k = frac(now / 1.15 + i * 0.382), size = 0.085 * Math.sin(Math.PI * clamp01(k)) ** 0.5;
        still.makeScale(size, size, size).setPosition(position.x + (i / 5 - 0.5) * 2.5 * scale.x, position.y - 0.62 * scale.y - 0.95 * k, position.z + 0.3);
        few.setMatrixAt(i, still);
      }
      few.instanceMatrix.needsUpdate = true;
    }
  },

  remove() {
    this.left = true;
    this.root.traverse((object) => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      for (const material of [object.material].flat()) { material.map?.dispose?.(); material.dispose(); }
    });
    matte = null;
    this.el.removeObject3D('life');
  },
});

/** The frog's own noise needs a thing of the lesson to belong to; the frog itself is drawn by the play. */
AFRAME.registerComponent('mendhakawaz', {
  init() { this.el.setObject3D('mesh', new THREE.Group()); },
  remove() { this.el.removeObject3D('mesh'); },
});
