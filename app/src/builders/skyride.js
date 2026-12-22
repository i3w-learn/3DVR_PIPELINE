/**
 * The ride up into the night sky, for "Twinkle Twinkle Little Star".
 *
 *   cloudride   everything the child flies over, and the flying itself: the
 *               village roof they start on, the soft cloud that slides in
 *               under them and carries them up, the thin layer of cloud they
 *               rise through, and above it the sea of moonlit clouds that
 *               drifts by under them for the rest of the lesson.
 *
 * It is the land of app/stages/badalsair.json. The star, the moon and the
 * words are the lesson's own (rhymestar.js); they ask this file where the
 * ride has got to (`skyRide`).
 *
 * ## The child never moves
 *
 * A headset puts the camera where the head is, and anything else that moved
 * it would fight that. So the child and their cloud stay where they are and
 * the WORLD is moved: the roof sinks away under them, and later the cloud sea
 * slides by. To the eye it is the same thing.
 *
 * ## Gentle enough for a three-year-old
 *
 *  - **Never a turn, never a tilt.** The world only slides: straight down for
 *    the rise, and in one steady line for the flight. The horizon stays level.
 *  - **Slow, with no corner in it.** The rise takes eight seconds, gets up to
 *    about 1.6 metres a second over nearly two, and eases off over the last
 *    two and a half. The flight is slower still (`speed`, 1.2 metres a second),
 *    and the nearest thing that moves is the cloud sea, metres below.
 *  - **A steady thing to look at.** The child's own cloud, the star and the
 *    words stay still round them the whole way, bobbing a centimetre or two.
 *  - **Nothing rushes at them.** No cloud comes through the child or across
 *    the words: the clouds on their line pass under their feet, the tall ones
 *    stay off to one side.
 *
 * ## One clock, and it never starts again
 *
 * The rise belongs to step 1 and is a sum of that step's clock: the same on
 * every headset, held by Pause, and played again from the roof if the step is.
 * On every later step the child is simply up in the sky. A jump from the one
 * to the other (the teacher skipping a step, or going back to the first) is
 * not shown: the view goes dark for a moment, as it does for any jump.
 *
 * The drift of the clouds is NOT the step's clock: it counts on from where it
 * was when a step changes, so nothing in the sky starts again or jumps. It
 * stops with Pause.
 *
 * ## Why the clouds are solid
 *
 * A soft cloud is usually many see-through pictures, one over another, and a
 * phone-class headset pays for every layer of every pixel. Here the cloud sea
 * is ONE sheet whose bumps are worked out on the graphics chip, and the heaps
 * on it are solid lumpy shapes, one batch for each kind: each pixel is painted once.
 * They look soft because of how they are shaded (pale on top, deep blue in
 * the folds, a silver edge towards the moon, gold where the star is near),
 * because each heap melts into the sheet where it meets it, and because the
 * far ones fade into the mist along the horizon.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

/* ------------------------------------------------------------------ the ride */

/**
 * The rise, in step 1: from second `from` to second `to` the world sinks
 * `high` metres. `up` and `down` are the seconds it takes to get up to its
 * pace and to ease off it.
 */
const RISE = { from: 1.7, to: 9.8, up: 1.8, down: 2.6, high: 9.4 };
/** Its steady pace, metres a second: what makes the sums above come out. */
const PACE = RISE.high / (RISE.to - RISE.from - (RISE.up + RISE.down) / 2);

/** The thin layer of cloud on the way: it thickens between these heights, hides everything, and clears again. */
const MIST = { from: 3.3, full: 5.4, till: 7.2, gone: 9.15 };
/** The roof is taken away, and the cloud sea put there, inside the mist. */
const SWAP = 6.2;

/** How many metres the child has risen, and how fast they are rising, `s` seconds into step 1. */
function risen(s, out) {
  const t = Math.min(Math.max(s - RISE.from, 0), RISE.to - RISE.from);
  const whole = RISE.to - RISE.from, steady = whole - RISE.up - RISE.down;
  if (t < RISE.up) {
    out.high = PACE * (t / 2 - (RISE.up / TAU) * Math.sin((Math.PI * t) / RISE.up));
    out.pace = (PACE * (1 - Math.cos((Math.PI * t) / RISE.up))) / 2;
  } else if (t < RISE.up + steady) {
    out.high = PACE * (RISE.up / 2 + (t - RISE.up));
    out.pace = PACE;
  } else {
    const d = t - RISE.up - steady;
    out.high = PACE * (RISE.up / 2 + steady + d / 2 + (RISE.down / TAU) * Math.sin((Math.PI * d) / RISE.down));
    out.pace = t >= whole ? 0 : (PACE * (1 + Math.cos((Math.PI * d) / RISE.down))) / 2;
  }
  return out;
}

/**
 * Where the ride has got to. One of these for the page; `cloudride` keeps it,
 * and the star and the night read it.
 *
 *   high    metres risen from the roof (0 to RISE.high)
 *   sky     0 on the roof, 1 up above the clouds, eased
 *   mist    0 to 1: how thick the cloud they are rising through is
 *   flying  0 to 1: how far the flight along has got going
 *   time    seconds the ride has been running (it stops with Pause, and never starts again)
 *   flow    metres the clouds have drifted by
 *   wind    how the air goes past the child, metres a second: down as they rise, back as they fly
 *   star    where the singing star is, and `glow` how bright, `gem` 1 while it is the diamond
 */
const ride = {
  high: RISE.high, sky: 1, mist: 0, flying: 1, time: 0, flow: 0,
  wind: new THREE.Vector3(), star: new THREE.Vector3(0, 3, -5), glow: 0, gem: 0,
};
export function skyRide() { return ride; }

/* ------------------------------------------------------------------ pictures */

/** A colour as it is to be SEEN, for a shader that writes its numbers straight to the screen. */
const shown = (hex) => new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace);

/** A soft shred of cloud: a few blurred puffs in a row. */
function shredPicture(seed) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const random = seeded(seed);
  for (let i = 0; i < 22; i += 1) {
    const along = (random() + random()) / 2;
    const x = 256 * (0.14 + 0.72 * along), y = 64 + (random() - 0.5) * 34 * (1 - Math.abs(along - 0.5) * 1.6);
    const r = 20 + random() * 26;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.34)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.13)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  return picture;
}

/** A tiny star: a bright dot with four short rays. */
function sparkPicture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const dot = ctx.createRadialGradient(32, 32, 0, 32, 32, 13);
  dot.addColorStop(0, 'rgba(255,255,255,1)');
  dot.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = dot;
  ctx.fillRect(0, 0, 64, 64);
  for (const [w, h] of [[64, 3], [3, 64]]) {
    const ray = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    ray.addColorStop(0, 'rgba(255,255,255,0.9)');
    ray.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = ray;
    ctx.fillRect(32 - w / 2, 32 - h / 2, w, h);
  }
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  return picture;
}

/* ------------------------------------------------------------- cloud shading */

/** How high the cloud sea's bumps are at most, in metres: what `seaHeight` gives is 0 to this. */
const SEA_TALL = 4.3;

/**
 * The shape of the cloud sea, for the graphics chip: rounded cells with deep
 * folds between them, as a layer of cloud looks from above, in three sizes
 * (about forty metres, sixteen and six), their rows bent so that they do not
 * run straight. `p` is a place on the sea in metres; `fine` (0 to 1) is how
 * much of the smallest size to add.
 */
const SEA_SHAPE = `
  vec2 turned(vec2 p, float c, float s) { return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
  // A round-topped bump in every cell, with a soft fold (not a sharp crease) where two cells meet.
  float cells(vec2 p) {
    vec2 s = sin(p);
    return sqrt((s.x * s.x + 0.035) * (s.y * s.y + 0.035)) / 1.035;
  }
  float seaHeight(vec2 p, float fine) {
    vec2 a = p + 9.0 * vec2(sin(p.y * 0.021 + 1.3), sin(p.x * 0.017 + 4.1));
    float h = 2.5 * pow(cells(turned(a, 0.94, 0.34) * 0.074), 0.7);
    vec2 b = p + 4.0 * vec2(sin(p.y * 0.05), sin(p.x * 0.043 + 2.0));
    h += 1.3 * pow(cells(turned(b, 0.6, 0.8) * 0.19 + 1.7), 0.7);
    h += fine * 0.5 * cells(turned(p + 1.5 * sin(p.yx * 0.31), 0.17, 0.985) * 0.52 + 0.6);
    return h;
  }
`;

/**
 * The colour of a bit of cloud, for the graphics chip. `n` is the way its
 * surface faces, `tall` (0 to 1) how high up its heap it is, `at` where it is.
 * Deep blue in the folds and underneath, pale blue-white on top, whiter
 * towards the moon with a silver edge, and gold where the star is near.
 */
const CLOUD_LIGHT = `
  uniform vec3 uShade, uMid, uLit, uGold, uHaze, uMistColour, uMoon, uStar;
  uniform float uGlow, uMist, uHazeFrom, uHazeTo;
  vec3 cloudColour(vec3 n, float tall, vec3 at) {
    vec3 eye = normalize(cameraPosition - at);
    // The light of the whole night sky, from above: more of it on what stands tall and faces up.
    float open = smoothstep(0.0, 1.0, 0.55 * tall + 0.45 * (0.5 + 0.5 * n.y));
    vec3 c = mix(uShade, uMid, open);
    // The moon's. It is taken to come from nearly overhead, and wrapped well round each heap: the child looks
    // towards the moon, and by its true light every side they see would be in shadow.
    float moon = clamp(dot(n, normalize(uMoon + vec3(0.0, 1.2, 0.6))) * 0.55 + 0.45, 0.0, 1.0);
    c = mix(c, uLit, moon * moon * (0.12 + 0.6 * tall * tall));
    // A silver edge, warmer towards the moon.
    float edge = pow(1.0 - max(dot(n, eye), 0.0), 2.5);
    c += mix(uLit, uGold, 0.35) * edge * 0.15 * (0.35 + 0.65 * max(dot(n, uMoon), 0.0));
    // And the star's gold on what is near it and faces it.
    vec3 toStar = uStar - at;
    float far2 = dot(toStar, toStar);
    float facing = max(dot(n, toStar * inversesqrt(max(far2, 0.01))), 0.0);
    c += uGold * (0.25 + 0.75 * facing) * uGlow * 0.45 / (1.0 + far2 / 26.0);
    return c;
  }
  /** Far cloud fades into the mist on the horizon; and all of it into the cloud the child rises through. */
  vec3 veiled(vec3 c, vec3 at) {
    float away = length(at - cameraPosition);
    c = mix(c, uHaze, smoothstep(uHazeFrom, uHazeTo, away));
    float veil = uMist * mix(smoothstep(0.0, 5.0, away), 1.0, uMist);
    return mix(c, uMistColour, veil);
  }
`;

const SEA_VERTEX = `
  uniform vec2 uDrift;
  varying vec3 vAt;
  ${SEA_SHAPE}
  void main() {
    vec4 at = modelMatrix * vec4(position, 1.0);
    float away = length(position.xz);
    at.y += seaHeight(at.xz - uDrift, 1.0 - smoothstep(25.0, 80.0, away));
    vAt = at.xyz;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`;
const SEA_FRAGMENT = `
  uniform vec2 uDrift;
  varying vec3 vAt;
  ${SEA_SHAPE}
  ${CLOUD_LIGHT}
  void main() {
    vec2 p = vAt.xz - uDrift;
    float away = length(vAt - cameraPosition);
    float fine = 1.0 - smoothstep(25.0, 80.0, away);
    // The slope is measured over a step that grows with distance, so far cloud does not glitter.
    float e = 0.3 + away * 0.014;
    float h = seaHeight(p, fine);
    vec3 n = normalize(vec3(h - seaHeight(p + vec2(e, 0.0), fine), e, h - seaHeight(p + vec2(0.0, e), fine)));
    gl_FragColor = vec4(veiled(cloudColour(n, h / ${SEA_TALL.toFixed(1)}, vAt), vAt), 1.0);
  }
`;

const PUFF_VERTEX = `
  varying vec3 vAt;
  varying vec3 vFacing;
  void main() {
    mat4 placed = modelMatrix;
    #ifdef USE_INSTANCING
      placed = modelMatrix * instanceMatrix;
    #endif
    vec4 at = placed * vec4(position, 1.0);
    // A squashed ball's surface faces more up and down than a round one's.
    vec3 x = placed[0].xyz, y = placed[1].xyz, z = placed[2].xyz;
    vFacing = x * (normal.x / max(dot(x, x), 1e-8)) + y * (normal.y / max(dot(y, y), 1e-8)) + z * (normal.z / max(dot(z, z), 1e-8));
    vAt = at.xyz;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`;
const PUFF_FRAGMENT = `
  uniform vec2 uDrift;
  uniform float uSeaLevel;
  varying vec3 vAt;
  varying vec3 vFacing;
  ${SEA_SHAPE}
  ${CLOUD_LIGHT}
  void main() {
    vec3 n = normalize(vFacing);
    vec3 c = cloudColour(n, 0.4 + 0.6 * (0.5 + 0.5 * n.y), vAt);
    #ifdef ON_THE_SEA
      // Where a heap meets the sea it takes the sea's own colour: no line between them.
      float away = length(vAt - cameraPosition);
      float h = seaHeight(vAt.xz - uDrift, 1.0 - smoothstep(25.0, 80.0, away));
      vec3 sea = cloudColour(vec3(0.0, 1.0, 0.0), h / ${SEA_TALL.toFixed(1)}, vAt);
      c = mix(sea, c, smoothstep(0.0, 2.4, vAt.y - uSeaLevel - h));
      c = veiled(c, vAt);
    #endif
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** The moonlit mist along the horizon: brightest on the line where the cloud sea ends, gone a little way up the sky. */
const BAND_VERTEX = `
  varying float vUp;
  void main() {
    vUp = position.y / length(position.xz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const BAND_FRAGMENT = `
  uniform vec3 uHaze;
  uniform float uSeen;
  varying float vUp;
  void main() {
    float thin = 1.0 - smoothstep(0.0, 0.2, vUp);
    gl_FragColor = vec4(uHaze, uSeen * thin * thin);
  }
`;

/* -------------------------------------------------------------------- shapes */

/**
 * The sheet of the cloud sea: rings round the child, close together near them
 * and wide apart far off. It ends inside the painted sky of `skytime` (a ball
 * 380 m in radius, drawn after it): what is further off than that is painted over.
 */
function seaGeometry() {
  const RINGS = 60, AROUND = 96, NEAR = 1.2, FAR = 372;
  const places = [0, 0, 0];
  for (let i = 0; i < RINGS; i += 1) {
    const r = NEAR * (FAR / NEAR) ** (i / (RINGS - 1));
    for (let k = 0; k < AROUND; k += 1) {
      const a = (k / AROUND) * TAU;
      places.push(Math.cos(a) * r, 0, Math.sin(a) * r);
    }
  }
  const index = [];
  const at = (i, k) => 1 + i * AROUND + (k % AROUND);
  for (let k = 0; k < AROUND; k += 1) {
    index.push(0, at(0, k + 1), at(0, k));
    for (let i = 0; i + 1 < RINGS; i += 1) index.push(at(i, k), at(i, k + 1), at(i + 1, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setIndex(index);
  return geometry;
}

/**
 * Give a round shape (a ball of triangles, one unit across) the form `shape`
 * says: `shape(d, out)` writes into `out` where the surface is in direction
 * `d` from the middle. The way each bit of the surface faces is worked out
 * from the form itself, so the shading is smooth however few triangles there
 * are, and there is no seam anywhere: it is one skin.
 */
function shaped(geometry, shape) {
  const place = geometry.getAttribute('position');
  const facing = new Float32Array(place.count * 3);
  const d = new THREE.Vector3(), a = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3();
  const STEP = 0.02;
  for (let i = 0; i < place.count; i += 1) {
    d.fromBufferAttribute(place, i).normalize();
    shape(d, p0);
    t1.set(0, Math.abs(d.y) > 0.95 ? 0 : 1, Math.abs(d.y) > 0.95 ? 1 : 0).cross(d).normalize();
    t2.crossVectors(d, t1);
    shape(a.copy(d).addScaledVector(t1, STEP).normalize(), p1);
    shape(a.copy(d).addScaledVector(t2, STEP).normalize(), p2);
    // (t1, t2 and d are a right-handed set, so this faces out as long as the form does not fold over itself.)
    a.crossVectors(p1.sub(p0), p2.sub(p0)).normalize();
    place.setXYZ(i, p0.x, p0.y, p0.z);
    facing.set([a.x, a.y, a.z], i * 3);
  }
  geometry.setAttribute('normal', new THREE.BufferAttribute(facing, 3));
  geometry.deleteAttribute('uv');
  geometry.computeBoundingSphere();
  return geometry;
}

/** A soft round bump: 1 in its middle, 0 at its edge (`t` = 1) and beyond, with no step and no corner in it. */
const bump = (t) => (t >= 1 ? 0 : (1 - t * t) ** 1.25);

/**
 * The tallest of the bumps at one place, where each is [height, how far from
 * its middle (0 to 1)]. Where two overlap, the one runs into the other over a
 * soft fold: they do not pile up, and there is no sharp line between them.
 */
function tallest(bumps) {
  let sum = 0;
  for (const [tall, t] of bumps) sum += (tall * bump(t)) ** 4;
  return sum ** 0.25;
}

/**
 * A heap of cloud, as it stands out of the cloud sea: a dome with soft round
 * lumps swelling out of it all round and on top, like a cauliflower. Its top
 * is at 1 and it is about 1 across each way. Only the top half is made: the
 * rest is down in the sea. `lobes` is how many lumps, `out` how far they swell.
 */
function heapGeometry(seed, detail, lobes, out) {
  const random = seeded(seed);
  const all = [];
  for (let i = 0; i < lobes; i += 1) {
    const round = ((i + random() * 0.8) / lobes) * TAU, up = (i % 2 ? 2 + random() * 22 : 32 + random() * 30) * DEG;
    all.push({ dir: new THREE.Vector3(Math.sin(round) * Math.cos(up), Math.sin(up), -Math.cos(round) * Math.cos(up)), tall: out * (0.6 + random() * 0.4), wide: 0.5 + random() * 0.22 });
  }
  all.push({ dir: new THREE.Vector3(0.2 - random() * 0.4, 1, 0.2 - random() * 0.4).normalize(), tall: out * 0.8, wide: 0.6 });
  const far = (d) => 0.78 + tallest(all.map((lobe) => [lobe.tall, Math.acos(Math.min(1, Math.max(-1, d.dot(lobe.dir)))) / lobe.wide]));

  const ball = new THREE.IcosahedronGeometry(1, detail).getAttribute('position').array;
  const kept = [];
  for (let i = 0; i < ball.length; i += 9) if (Math.max(ball[i + 1], ball[i + 4], ball[i + 7]) > -0.1) kept.push(...ball.subarray(i, i + 9));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(kept, 3));
  // Its top is brought to 1 whatever the lumps came to.
  let top = 0;
  const d = new THREE.Vector3();
  for (let i = 0; i < kept.length; i += 3) top = Math.max(top, d.set(kept[i], kept[i + 1], kept[i + 2]).normalize().y * far(d));
  return shaped(geometry, (dir, at) => at.copy(dir).multiplyScalar(far(dir) / top));
}

/**
 * The child's own cloud, one soft skin: a wide cushion with its top at their
 * feet (the entity's own height) and soft rolls of cloud round its edge: low
 * in front, where they look out, higher behind, like the back of a seat.
 * Nearly four metres across.
 */
function ownCloudGeometry() {
  const random = seeded(12);
  const WIDE = 1.9, DEEP = 0.75;
  // The rolls: [x, z, how high it lifts the cushion there, how far it reaches].
  const rolls = [];
  const ROLLS = 9;
  for (let i = 0; i < ROLLS; i += 1) {
    const round = ((i + 0.2 + random() * 0.6) / ROLLS) * TAU;
    // 0 straight ahead of the child, 1 straight behind.
    const behind = 0.5 - 0.5 * Math.cos(round);
    const far = 1.28 + random() * 0.2;
    rolls.push([Math.sin(round) * far, -Math.cos(round) * far, 0.3 + random() * 0.1 + 0.42 * behind, 0.5 + random() * 0.14 + 0.08 * behind]);
  }
  // Smaller ones between them and further in, so the edge is not a ring of beads.
  for (let i = 0; i < 6; i += 1) {
    const round = random() * TAU, far = 0.95 + random() * 0.75;
    rolls.push([Math.sin(round) * far, -Math.cos(round) * far, 0.14 + random() * 0.12, 0.3 + random() * 0.12]);
  }
  return shaped(new THREE.SphereGeometry(1, 84, 52), (d, at) => {
    const round = Math.atan2(d.x, -d.z);
    // Its outline wanders in and out a little.
    const edge = 1 + (0.06 * Math.sin(round * 3 + 1) + 0.04 * Math.sin(round * 5 + 2.3)) * (1 - d.y * d.y);
    at.set(d.x * WIDE * edge, (d.y > 0 ? d.y : d.y * 0.8) * DEEP - DEEP, d.z * WIDE * edge);
    if (d.y > 0) at.y += tallest(rolls.map(([x, z, tall, wide]) => [tall, Math.hypot(at.x - x, at.z - z) / wide])) * smooth(d.y / 0.3);
    at.z -= 0.1;
    return at;
  });
}

/* ------------------------------------------------------------------ the roof */

const MODELS = 'assets/models/';
const TEXTURES = 'assets/textures/';

/**
 * The village roof the child starts on: [model, x, y, z, turned (degrees), scale].
 * The low mud wall all round, a rope cot, clay pots, a lantern; and beyond the
 * wall the houses and palms of the village, which stand on the ground two and
 * a half metres below the roof.
 */
const ROOF_THINGS = [
  ['realmudwall', -2.6, 0, -7, 0, [0.85, 0.55, 1]], ['realmudwall', 2.6, 0, -7, 0, [0.85, 0.55, 1]],
  ['realmudwall', -2.6, 0, 3.6, 180, [0.85, 0.55, 1]], ['realmudwall', 2.6, 0, 3.6, 180, [0.85, 0.55, 1]],
  ['realmudwall', -5.2, 0, -4.35, 90, [0.85, 0.55, 1]], ['realmudwall', -5.2, 0, 0.95, 90, [0.85, 0.55, 1]],
  ['realmudwall', 5.2, 0, -4.35, -90, [0.85, 0.55, 1]], ['realmudwall', 5.2, 0, 0.95, -90, [0.85, 0.55, 1]],
  ['realcharpai', 3.6, 0, -1.4, 82, [1.3, 1.3, 1.3]],
  ['realmatka', -4.3, 0, -6.2, 20, [1, 1, 1]],
  ['reallantern', 4.2, 1.27, -6.75, 0, [0.9, 0.9, 0.9]],
  ['realthatchhouse', -14, -2.4, -22, 20, [1.1, 1.1, 1.1]], ['realmudhouse', 6, -2.5, -24, -10, [1.2, 1.2, 1.2]],
  ['realthatchhouse', 19, -2.4, -17, -40, [1.1, 1.1, 1.1]], ['realmudhouse', -23, -2.5, -6, 80, [1.2, 1.2, 1.2]],
  ['realthatchhouse', 22, -2.4, 5, -100, [1.1, 1.1, 1.1]], ['realmudhouse', -17, -2.5, 16, 160, [1.2, 1.2, 1.2]],
  ['realthatchhouse', 10, -2.4, 20, 190, [1.1, 1.1, 1.1]], ['realthatchhouse', -4, -2.4, -38, 5, [1.3, 1.3, 1.3]],
  ['realpalm', -9, -2, -20, 0, [1, 1, 1]], ['realpalm', 14, -2, -30, 60, [1.1, 1.1, 1.1]],
  ['realpalm', -26, -2, 8, 120, [1, 1, 1]], ['realpalm', 18, -2, 14, 200, [0.95, 0.95, 0.95]],
];
/** The village's ground lies this far below the roof. */
const GROUND = -2.5;

function tiled(file, repeat) {
  const picture = new THREE.TextureLoader().load(TEXTURES + file);
  picture.wrapS = THREE.RepeatWrapping;
  picture.wrapT = THREE.RepeatWrapping;
  picture.repeat.set(repeat, repeat);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 8;
  return picture;
}

/* ----------------------------------------------------------------- cloudride */

/** How long the view takes to go dark, or to come back, when the ride has to jump: milliseconds. */
const DARK = 240;

AFRAME.registerComponent('cloudride', {
  schema: {
    /** Metres a second the cloud sea drifts by, once the flight has got going. */
    speed: { type: 'number', default: 1.2 },
    /** Which way the child flies, in degrees to the right of straight ahead. The clouds go the other way. */
    heading: { type: 'number', default: 40 },
    /** How far below the child's feet the folds of the cloud sea lie, in metres. */
    deep: { type: 'number', default: 9 },
    /** Small lamps in front of the word cards, which the moon alone leaves grey: "x y z, x y z". */
    lamps: { type: 'string', default: '' },
    lampLight: { type: 'number', default: 3.2 },
    lampReach: { type: 'number', default: 1.7 },
    /** Metres the lesson's cards ride up and down, so that nothing in the sky is nailed in place. */
    hover: { type: 'number', default: 0.014 },
    /** 0 to 1: how much the star's gold shows on the clouds. */
    gold: { type: 'number', default: 1 },
  },

  init() {
    const d = this.data;
    this.left = false;
    this.age = 0;
    /** The step and its second at the last frame (−1: there has been none). */
    this.wasStep = -1;
    this.wasSecond = 0;
    /** While the view is dark for a jump: the timer that ends it. `landing`: the dark is over, put the ride where it should be. */
    this.held = null;
    this.landing = false;
    this.cloudHere = 1;
    this.now = { high: 0, pace: 0 };
    this.eye = new THREE.Vector3();
    this.homes = new WeakMap();
    const random = seeded(73);

    // Which way the clouds go by (`along`), and the line across that (`across`: to the child's right and behind).
    const h = d.heading * DEG;
    this.along = new THREE.Vector3(-Math.sin(h), 0, Math.cos(h));
    this.across = new THREE.Vector3(Math.cos(h), 0, Math.sin(h));

    // What every cloud is lit by. One set, shared by every material here.
    this.light = {
      uShade: { value: shown(0x18235c) }, uMid: { value: shown(0x4358a6) }, uLit: { value: shown(0xb4c3f5) },
      uGold: { value: shown(0xffc661) }, uHaze: { value: shown(0x384c90) }, uNight: { value: new THREE.Color('#2f4382') }, uMistColour: { value: shown(0x5b6ba6) },
      uMoon: { value: new THREE.Vector3(Math.sin(16 * DEG) * Math.cos(30 * DEG), Math.sin(30 * DEG), -Math.cos(16 * DEG) * Math.cos(30 * DEG)) },
      uStar: { value: new THREE.Vector3(0, 3, -5) }, uGlow: { value: 0 }, uMist: { value: 0 },
      uHazeFrom: { value: 45 }, uHazeTo: { value: 290 },
      uDrift: { value: new THREE.Vector2() }, uSeaLevel: { value: -d.deep }, uSeen: { value: 1 },
    };
    this.gold = shown(0xffc661);
    this.ice = shown(0xa9d4ff);

    const root = new THREE.Group();
    this.root = root;
    // `world` is all that the child rises over and flies over. It is moved; the child is not.
    this.world = new THREE.Group();
    root.add(this.world);

    this.buildRoof();
    this.buildSea(random);
    this.buildOwnCloud();
    this.buildMist();
    this.buildShreds(random);
    this.buildLittleStars(random);

    // The lamps for the cards.
    for (const text of d.lamps.split(',').map((one) => one.trim()).filter(Boolean)) {
      const [x, y, z] = text.split(/\s+/).map(Number);
      const lamp = new THREE.PointLight(0xfff6e6, d.lampLight, d.lampReach, 2);
      lamp.position.set(x, y, z);
      root.add(lamp);
    }

    root.traverse((o) => { o.userData.castShadow = false; o.castShadow = false; });
    this.el.setObject3D('mesh', root);
  },

  /* The roof and the village, sunk as the child rises. */
  buildRoof() {
    const roof = new THREE.Group();
    this.roof = roof;
    this.world.add(roof);
    this.roofMaterials = [];

    // The mist is put on the roof's own materials: nothing else in the lesson is to fade with it.
    const light = this.light;
    const misty = (material) => {
      if (!material?.isMeshStandardMaterial || material.userData.misty) return material;
      material.userData.misty = true;
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uMist = light.uMist;
        shader.uniforms.uMistColour = light.uMistColour;
        shader.uniforms.uNight = light.uNight;
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uMist;\nuniform vec3 uMistColour;\nuniform vec3 uNight;')
          .replace('#include <dithering_fragment>', `
            float skyrideAway = length(vViewPosition);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, uNight, 0.8 * smoothstep(26.0, 150.0, skyrideAway));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, uMistColour, uMist * mix(smoothstep(0.0, 5.0, skyrideAway), 1.0, uMist));
            #include <dithering_fragment>`);
      };
      material.customProgramCacheKey = () => 'skyride-roof';
      this.roofMaterials.push(material);
      return material;
    };

    // The roof itself: mud plaster, smoothed by hand; the house under it; and the village's earth.
    const plaster = misty(new THREE.MeshStandardMaterial({ map: tiled('plaster_color.jpg', 5), normalMap: tiled('plaster_normal.jpg', 5), color: '#cfa57c', roughness: 0.95, metalness: 0 }));
    plaster.normalMap.colorSpace = THREE.NoColorSpace;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 10.7), plaster);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -1.7);
    const house = new THREE.Mesh(new THREE.BoxGeometry(10.62, -GROUND, 10.82), misty(new THREE.MeshStandardMaterial({ map: tiled('plaster_color.jpg', 3), color: '#a9825c', roughness: 1, metalness: 0 })));
    house.position.set(0, GROUND / 2 - 0.02, -1.7);
    const earth = new THREE.Mesh(new THREE.CircleGeometry(240, 40), misty(new THREE.MeshStandardMaterial({ map: tiled('earth_color.jpg', 70), color: '#b3a38c', roughness: 1, metalness: 0 })));
    earth.rotation.x = -Math.PI / 2;
    earth.position.y = GROUND;
    roof.add(floor, house, earth);
    this.roofBuilt = [floor, house, earth];

    // The lantern's warm glow on the wall.
    const glow = new THREE.PointLight(0xfff6e6, 4, 3.5, 2);
    glow.position.set(4.2, 1.55, -6.5);
    roof.add(glow);

    const loader = new THREE.GLTFLoader();
    const draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) loader.setDRACOLoader(draco);
    const fetched = new Map();
    const fetch = (name) => {
      if (!fetched.has(name)) {
        fetched.set(name, new Promise((resolve) => {
          loader.load(`${MODELS}${name}.glb`, (gltf) => resolve(gltf.scene), undefined, (error) => {
            console.warn(`[cloudride] no ${name}: ${error?.message ?? error}`);
            resolve(null);
          });
        }));
      }
      return fetched.get(name);
    };
    this.roofModels = [];
    this.roofCopies = [];
    const uses = new Map();
    for (const [name, ...where] of ROOF_THINGS) uses.set(name, [...(uses.get(name) ?? []), where]);
    const up = new THREE.Vector3(0, 1, 0);
    for (const [name, places] of uses) {
      fetch(name).then((model) => {
        if (!model || this.left) return;
        this.roofModels.push(model);
        model.updateMatrixWorld(true);
        const meshes = [];
        model.traverse((o) => {
          if (!o.isMesh) return;
          meshes.push(o);
          o.castShadow = false;
          o.userData.castShadow = false;
          o.material = Array.isArray(o.material) ? o.material.map(misty) : misty(o.material);
        });
        const placed = places.map(([x, y, z, turn, scale]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, turn * DEG), new THREE.Vector3(...scale)));
        // A thing made of one piece and stood in several places (the wall, the palms) is drawn once for all of them.
        if (meshes.length === 1 && places.length > 1 && !Array.isArray(meshes[0].material)) {
          const [piece] = meshes;
          const all = new THREE.InstancedMesh(piece.geometry, piece.material, places.length);
          placed.forEach((matrix, i) => all.setMatrixAt(i, matrix.multiply(piece.matrixWorld)));
          all.frustumCulled = false;
          all.userData.castShadow = false;
          roof.add(all);
          this.roofCopies.push(all);
          return;
        }
        for (const matrix of placed) {
          const one = model.clone(true);
          matrix.decompose(one.position, one.quaternion, one.scale);
          roof.add(one);
        }
      });
    }
  },

  /* The cloud sea: one sheet, and the heaps that ride on it. */
  buildSea(random) {
    const d = this.data, light = this.light;
    const sea = new THREE.Group();
    this.sea = sea;
    this.world.add(sea);

    this.sheet = new THREE.Mesh(seaGeometry(), new THREE.ShaderMaterial({
      vertexShader: SEA_VERTEX, fragmentShader: SEA_FRAGMENT, uniforms: light, fog: false,
    }));
    this.sheet.position.y = -d.deep;
    this.sheet.frustumCulled = false;
    sea.add(this.sheet);

    // The mist on the horizon, which the far clouds fade into.
    this.band = new THREE.Mesh(
      new THREE.CylinderGeometry(366, 366, 300, 48, 1, true),
      new THREE.ShaderMaterial({ vertexShader: BAND_VERTEX, fragmentShader: BAND_FRAGMENT, uniforms: light, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false }),
    );
    this.band.position.y = 1.2;
    this.band.renderOrder = -7.2;
    this.band.frustumCulled = false;
    sea.add(this.band);

    /**
     * The heaps. Each keeps to its own line: `q` metres across from the
     * child's line (to their right and behind if more than 0, to their left
     * and in front if less), and it comes down that line from `AHEAD` to
     * `BEHIND` and round again. How high a heap may stand depends on its line:
     *   near the child's own line   it passes under their feet
     *   to the left and in front    low: it crosses behind the star and the words, which hang on dark sky
     *   to the right                as tall as a hill, more so the further off
     * A heap stands on the floor of the sea (`foot`), so only its top shows
     * above the sheet: `wide` is how far it reaches each way, `tall` how far up from the floor.
     */
    this.AHEAD = -250;
    this.BEHIND = 130;
    const span = this.BEHIND - this.AHEAD;
    const foot = -d.deep - 0.4;
    const heaps = (count, geometry, each) => {
      const mesh = new THREE.InstancedMesh(
        geometry,
        new THREE.ShaderMaterial({ vertexShader: PUFF_VERTEX, fragmentShader: PUFF_FRAGMENT, uniforms: light, defines: { ON_THE_SEA: '' }, fog: false }),
        count,
      );
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.userData.heaps = Array.from({ length: count }, (_, i) => {
        const { q, a, top, wide } = each(i);
        return { q, a, foot, tall: top - foot, wide, turn: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), random() * TAU), long: 0.85 + random() * 0.4, breath: random() * TAU };
      });
      sea.add(mesh);
      return mesh;
    };
    // Low heaps, all over the sea: more of them near the child's line than far out to the sides.
    this.low = heaps(34, heapGeometry(5, 6, 8, 0.3), (i) => {
      const side = i % 2 ? 1 : -1, q = side * (1 + ((Math.floor(i / 2) + random() * 0.8) / 17) ** 1.5 * 130);
      return { q, a: this.AHEAD + random() * span, top: -2.8 - random() * 1.3 - (Math.abs(q) < 9 ? 0.15 : 0), wide: 3.6 + random() * 3.4 };
    });
    // Hills, off to the right (and behind, as the child sits): they stand well clear of the child's line.
    this.hills = heaps(9, heapGeometry(8, 10, 11, 0.4), (i) => {
      const top = Math.min(22, 1.5 + i * 2.2 + random() * 4);
      const wide = 7 + top * 0.55 + random() * 4;
      return { q: 22 + wide * 0.9 + i * 11 + random() * 8, a: this.AHEAD + ((i * 0.37 + random() * 0.2) % 1) * span, top, wide };
    });
    // And a few, lower, far off to the left.
    this.farLeft = heaps(3, this.hills.geometry, (i) => ({ q: -150 - random() * 70, a: this.AHEAD + ((i + random()) / 3) * span, top: 1 + random() * 3, wide: 11 + random() * 4 }));
    this.matrix = new THREE.Matrix4();
    this.place = new THREE.Vector3();
    this.size = new THREE.Vector3();
    this.turn = new THREE.Quaternion();
  },

  /* The child's own cloud. It is not part of the world: it stays with them. */
  buildOwnCloud() {
    this.cloud = new THREE.Mesh(
      ownCloudGeometry(),
      new THREE.ShaderMaterial({ vertexShader: PUFF_VERTEX, fragmentShader: PUFF_FRAGMENT, uniforms: this.light, fog: false }),
    );
    this.cloud.frustumCulled = false;
    this.root.add(this.cloud);
  },

  /* The thin layer of cloud on the way up: it hides the sky; the roof and the sea fade into it by themselves. */
  buildMist() {
    this.mist = new THREE.Mesh(
      new THREE.SphereGeometry(46, 24, 12),
      new THREE.MeshBasicMaterial({ color: 0x5b6ba6, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }),
    );
    // After the sky and the moon, before the star and the words: they stay clear in it.
    this.mist.renderOrder = -7;
    this.mist.frustumCulled = false;
    this.mist.visible = false;
    this.root.add(this.mist);
  },

  /* Shreds of cloud: some go down past the child as they rise into the layer, and now and then one goes by in the flight. */
  buildShreds(random) {
    this.shredPictures = [shredPicture(4), shredPicture(11)];
    const shred = (i) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.shredPictures[i % 2], color: '#c2cef8', transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false,
      }));
      sprite.visible = false;
      this.root.add(sprite);
      return sprite;
    };
    // On the way up: each at its own height over the roof, off to one side or far in front (never across the star or the words).
    this.rising = [];
    [[-7.6, -3], [7.9, -4.2], [-5, -11.5], [6.2, -12.5], [-9.2, 1.4], [9.6, 0.6]].forEach(([x, z], i) => {
      const sprite = shred(i);
      sprite.userData = { x, z, high: 3.6 + (i / 5) * 3.6 + random() * 0.5, wide: 4.2 + random() * 2 };
      this.rising.push(sprite);
    });
    // In the flight: one every several seconds, low, on one side or the other.
    this.passing = [];
    for (let i = 0; i < 3; i += 1) {
      const sprite = shred(i + 1);
      sprite.userData = { q: [5.4, -7.2, 9.5][i], y: [-0.5, 0.1, -1.1][i], every: [19, 27, 23][i], from: [3, 11, 17][i], wide: 3.6 + random() * 1.6 };
      this.passing.push(sprite);
    }
  },

  /* Little stars that slide by slowly, at the sides and overhead. */
  buildLittleStars(random) {
    const COUNT = 34;
    this.sparks = [];
    for (let i = 0; i < COUNT; i += 1) {
      const side = i % 2 ? 1 : -1;
      this.sparks.push({ q: side * (7 + random() ** 1.4 * 44), a: random(), y: 1.6 + random() * 15, bright: 0.45 + random() * 0.55, beat: 0.7 + random() * 1.6, phase: random() * TAU });
    }
    const points = new THREE.BufferGeometry();
    points.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
    points.setAttribute('color', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
    this.sparkPicture = sparkPicture();
    this.littleStars = new THREE.Points(points, new THREE.PointsMaterial({
      map: this.sparkPicture, size: 0.55, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    }));
    this.littleStars.frustumCulled = false;
    this.littleStars.visible = false;
    this.root.add(this.littleStars);
  },

  /** Where the ride should be now: a sum of the step and its clock, nothing else. */
  wanted(out) {
    if (stepNumber() > 1) { out.high = RISE.high; out.pace = 0; return out; }
    return risen(stepSeconds(), out);
  },

  tick(_, delta) {
    if (!this.el.object3D.visible) return;
    const d = this.data;
    const frame = Math.min(delta, 50) / 1000;
    const s = stepSeconds(), step = stepNumber();

    // The ride's own clock: it goes on through a change of step, and stands still while the lesson is paused.
    const first = this.wasStep < 0;
    const paused = !first && step === this.wasStep && s === this.wasSecond;
    const another = !first && (step !== this.wasStep || s < this.wasSecond - 0.05);
    this.wasStep = step;
    this.wasSecond = s;
    if (!paused) ride.time += frame;
    this.age += frame;

    // How high.
    const want = this.wanted(this.now);
    const off = want.high - ride.high;
    if (this.held !== null) {
      // The view is going dark: hold what was shown.
    } else if (first || this.landing || this.age < 0.6) {
      // A lesson just opened, or the dark of a jump: the ride is simply where it should be.
      ride.high = want.high;
      this.landing = false;
    } else if (another && Math.abs(off) > 0.5) {
      // A jump (a step skipped while still on the way up, or back to the first step) is made in the dark.
      const fade = document.querySelector('[view-fade]')?.components?.['view-fade'];
      if (fade) {
        this.held = setTimeout(() => { this.held = null; this.landing = true; fade.to(0); }, DARK);
        fade.to(1);
      } else ride.high = want.high;
    } else {
      // A headset that stumbled (one long frame) does not leap to make the time up: it goes a little faster until it is level.
      const most = 2 * frame;
      ride.high += Math.min(Math.max(off, -most), most);
    }
    const pace = this.held === null ? want.pace : 0;

    const high = ride.high;
    ride.sky = smooth(high / RISE.high);
    ride.mist = Math.min(smooth((high - MIST.from) / (MIST.full - MIST.from)), 1 - smooth((high - MIST.till) / (MIST.gone - MIST.till)));
    ride.flying = smooth((high - MIST.till) / (RISE.high - MIST.till));
    if (!paused) ride.flow += d.speed * ride.flying * frame;
    ride.wind.copy(this.along).multiplyScalar(d.speed * ride.flying);
    ride.wind.y = -pace;
    const above = high >= SWAP;
    const left = RISE.high - high;

    // A slow float: the whole sky rides up and down a few centimetres, as it would seen from a cloud that does.
    const float = Math.sin((ride.time * TAU) / 6.5);
    this.world.position.y = left + 0.035 * float * ride.flying;

    // What the clouds are lit by.
    const light = this.light;
    light.uMist.value = ride.mist;
    light.uStar.value.copy(ride.star);
    light.uGlow.value = d.gold * ride.glow;
    light.uGold.value.copy(this.gold).lerp(this.ice, ride.gem);
    light.uDrift.value.set(this.along.x * ride.flow, this.along.z * ride.flow);
    light.uSeaLevel.value = -d.deep + this.world.position.y;

    this.roof.visible = !above;
    this.roof.position.y = -RISE.high;
    this.sea.visible = above;
    if (above) this.placeHeaps();
    this.placeOwnCloud(step, s, float);

    // The mist is round the child's head, wherever that is.
    const camera = this.el.sceneEl.camera;
    this.mist.visible = ride.mist > 0.003;
    if (this.mist.visible) {
      if (camera) this.root.worldToLocal(camera.getWorldPosition(this.eye));
      this.mist.position.copy(this.eye);
      this.mist.material.opacity = ride.mist;
    }

    this.placeShreds(high);
    this.placeLittleStars();
    this.hoverCards();
  },

  placeHeaps() {
    const span = this.BEHIND - this.AHEAD;
    const { along, across, matrix, place, size } = this;
    for (const mesh of [this.low, this.hills, this.farLeft]) {
      mesh.userData.heaps.forEach((heap, i) => {
        const a = this.AHEAD + ((((heap.a - this.AHEAD + ride.flow) % span) + span) % span);
        // It swells out of the sea far ahead and sinks back into it far behind: nothing appears or goes all at once.
        const there = smooth((a - this.AHEAD) / 45) * smooth((this.BEHIND - a) / 45);
        const breath = 1 + 0.02 * Math.sin(ride.time * 0.5 + heap.breath);
        place.copy(across).multiplyScalar(heap.q).addScaledVector(along, a);
        place.y = heap.foot;
        size.set(heap.wide * heap.long * breath, heap.tall * (0.25 + 0.75 * there) * there, heap.wide * breath);
        matrix.compose(place, heap.turn, size);
        mesh.setMatrixAt(i, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  },

  /** The child's cloud: it slides in under them at the start of step 1, and then stays, breathing. */
  placeOwnCloud(step, s, float) {
    // (While the view goes dark for a jump it stays as it was.)
    if (this.held === null) this.cloudHere = step > 1 ? 1 : smooth((s - 0.2) / 1.5);
    const here = this.cloudHere;
    const grown = here >= 1 ? 1 : smooth(here / 0.12) * (0.5 + 0.5 * here);
    const breath = 0.012 * Math.sin(ride.time * 0.7) * ride.sky;
    // From over the wall in front and to the left, down to the child's feet.
    this.cloud.position.set(-5.2 * (1 - here), 3.4 * (1 - here) ** 1.3 + 0.02 * float * ride.sky, -8.6 * (1 - here));
    this.cloud.scale.set(grown * (1 + breath), grown * (1 - breath), grown * (1 + breath));
    this.cloud.visible = grown > 0.002;
  },

  placeShreds(high) {
    // On the way up: each comes down past the child as they reach its height, soft and pale in the thickening cloud.
    for (const sprite of this.rising) {
      const u = sprite.userData;
      const y = u.high - high + 1.2;
      const see = (1 - smooth((Math.abs(y) - 2.2) / 2.6)) * smooth((high - 0.8) / 1.4) * (1 - smooth((high - MIST.till) / 1.2));
      sprite.visible = see > 0.01 && stepNumber() === 1;
      if (!sprite.visible) continue;
      sprite.position.set(u.x, y, u.z);
      sprite.scale.set(u.wide, u.wide * 0.45, 1);
      sprite.material.opacity = 0.55 * see;
    }
    // In the flight: it comes from ahead, goes by a few metres off, and is left behind.
    for (const sprite of this.passing) {
      const u = sprite.userData;
      // It goes by half as fast again as the sea: nearer things do. One pass every `every` seconds.
      const round = u.every * 1.5 * this.data.speed;
      const a = -34 + (((ride.flow * 1.5 + u.from * 1.5 * this.data.speed) % round) + round) % round;
      const see = smooth((a + 34) / 12) * smooth((26 - a) / 12) * ride.flying;
      sprite.visible = see > 0.01;
      if (!sprite.visible) continue;
      sprite.position.copy(this.across).multiplyScalar(u.q).addScaledVector(this.along, a);
      sprite.position.y = u.y + this.world.position.y;
      sprite.scale.set(u.wide, u.wide * 0.42, 1);
      sprite.material.opacity = 0.42 * see;
    }
  },

  placeLittleStars() {
    const on = ride.flying * (1 - ride.mist);
    this.littleStars.visible = on > 0.01;
    if (!this.littleStars.visible) return;
    const place = this.littleStars.geometry.getAttribute('position'), tint = this.littleStars.geometry.getAttribute('color');
    const AHEAD = -75, SPAN = 120;
    this.sparks.forEach((spark, i) => {
      const a = AHEAD + (((spark.a * SPAN + ride.flow * 1.25) % SPAN) + SPAN) % SPAN;
      const x = this.across.x * spark.q + this.along.x * a, z = this.across.z * spark.q + this.along.z * a;
      place.setXYZ(i, x, spark.y, z);
      const lit = on * spark.bright * smooth((a - AHEAD) / 18) * smooth((AHEAD + SPAN - a) / 18) * (0.6 + 0.4 * Math.sin(ride.time * spark.beat + spark.phase));
      tint.setXYZ(i, lit, lit * 0.92, lit * 0.62);
    });
    place.needsUpdate = true;
    tint.needsUpdate = true;
  },

  /**
   * The lesson's cards and words ride up and down a centimetre or two, each
   * row at its own moment: enough that nothing looks nailed to the sky, never
   * enough to trouble reading. (A key word that floats by itself is left to.)
   */
  hoverCards() {
    const much = this.data.hover;
    const stage = this.el.parentNode;
    if (!much || !stage) return;
    for (const el of stage.children) {
      const card = el.hasAttribute('glyph'), word = !card && el.hasAttribute('letter3d');
      if (!card && !word) continue;
      if (word && el.getAttribute('letter3d')?.float !== false) continue;
      const arrive = el.components?.arrive;
      let home = this.homes.get(el);
      if (!home) {
        home = { at: (arrive?.home ?? el.object3D.position).clone(), on: 0 };
        this.homes.set(el, home);
      }
      if (!el.object3D.visible || arrive?.arriving?.()) { home.on = 0; continue; }
      // It comes into its float over a second and a half, so it does not start with a step.
      home.on = Math.min(1, home.on + 1 / 90);
      const lift = much * smooth(home.on) * ride.sky * Math.sin((ride.time * TAU) / 5.4 + home.at.y * 2.3);
      el.object3D.position.y = home.at.y + lift;
    }
  },

  remove() {
    this.left = true;
    clearTimeout(this.held);
    this.el.removeObject3D('mesh');
    for (const mesh of [this.sheet, this.hills, this.farLeft, this.low, this.band, this.cloud, this.mist, this.littleStars, ...this.roofBuilt]) {
      mesh.geometry.dispose();
      mesh.material.map?.dispose();
      mesh.material.normalMap?.dispose();
      mesh.material.dispose();
    }
    for (const sprite of [...this.rising, ...this.passing]) sprite.material.dispose();
    for (const picture of [...this.shredPictures, this.sparkPicture]) picture.dispose();
    for (const copies of this.roofCopies) copies.dispose();
    for (const model of this.roofModels) {
      model.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry.dispose();
        for (const material of [].concat(o.material)) {
          for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap']) material[key]?.dispose();
          material.dispose();
        }
      });
    }
    // Back as it is when no ride is on: up in the sky, nothing moving.
    Object.assign(ride, { high: RISE.high, sky: 1, mist: 0, flying: 1, glow: 0, gem: 0 });
    ride.wind.set(0, 0, 0);
  },
});
