/**
 * Water that looks like water, and a far tree line that looks like trees.
 *
 * - `waterbody` is a pond, a puddle, a lake or the sea: one sheet of water
 *   with a wet bank round it.
 * - `treeline` is the far forest: one real tree, thinned for distance, drawn
 *   many times in a single batch. Solid from every side — see its own note.
 *
 * ## What makes the sheet water
 *
 * The first `waterbody` was a glossy teal disc with a brown ring round it: a
 * plate lying on a lawn. The river (riverland.js) showed what was missing,
 * and this is the same water, made to fit any pond:
 *
 *  - **It mirrors the sky, more the further you look.** Straight down you
 *    see into the water; out across it you see the clouds. The sky it
 *    mirrors is the land's own sky photograph, looked up directly — the
 *    scene is never drawn a second time, which a headset cannot afford.
 *  - **It has no outline.** It thins to nothing over the last hand's depth,
 *    and the shore is not a ruled curve: it wanders in and out a little.
 *  - **The bank is wet earth that fades into the grass**, not a ring: dark
 *    by the water, gone a stride away.
 *  - **The far bank lies dark in it**, and the sun glints off it.
 *  - **It moves**: three sets of ripples drift over one another. The sea
 *    also swells, and that is worked out on the graphics chip — the old sea
 *    moved ten thousand points by hand, every frame.
 *
 * Everything is arithmetic from fixed seeds, so every headset draws the same
 * pond.
 */

import { seeded } from './random.js';
import { rainNow } from './rain-now.js';

/* ---------------------------------------------------------------- water -- */

/**
 * Ripples, as a picture the graphics chip can read slopes from: red is how
 * steeply the water leans one way, green the other. Plain waves of
 * whole-number lengths added together, so the picture joins itself edge to
 * edge and can be laid over any water. Drawn once and shared.
 */
let rippled = null;

function ripples() {
  if (rippled) return rippled;

  const SIZE = 256;
  const TAU = Math.PI * 2;
  const random = seeded(71);
  const waves = [];
  while (waves.length < 24) {
    const long = 1 + Math.floor(random() ** 1.6 * 15);
    const lean = random() * TAU;
    const kx = Math.round(long * Math.sin(lean)), kz = Math.round(long * Math.cos(lean));
    if (!kx && !kz) continue;
    waves.push([kx, kz, 1 / Math.hypot(kx, kz) ** 0.85, random() * TAU]);
  }

  const slopes = new Float32Array(SIZE * SIZE * 2);
  let steepest = 0;
  for (let j = 0; j < SIZE; j += 1) {
    for (let i = 0; i < SIZE; i += 1) {
      let sx = 0, sz = 0;
      for (const [kx, kz, high, phase] of waves) {
        const c = Math.cos(TAU * ((kx * i) / SIZE + (kz * j) / SIZE) + phase) * high;
        sx += c * kx;
        sz += c * kz;
      }
      slopes[(j * SIZE + i) * 2] = sx;
      slopes[(j * SIZE + i) * 2 + 1] = sz;
      steepest = Math.max(steepest, Math.abs(sx), Math.abs(sz));
    }
  }

  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let n = 0; n < SIZE * SIZE; n += 1) {
    data[n * 4] = 127.5 + (slopes[n * 2] / steepest) * 127.5;
    data[n * 4 + 1] = 127.5 + (slopes[n * 2 + 1] / steepest) * 127.5;
    data[n * 4 + 2] = 255;
    data[n * 4 + 3] = 255;
  }

  rippled = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
  rippled.wrapS = rippled.wrapT = THREE.RepeatWrapping;
  rippled.magFilter = THREE.LinearFilter;
  rippled.minFilter = THREE.LinearMipmapLinearFilter;
  rippled.generateMipmaps = true;
  rippled.anisotropy = 4;
  rippled.needsUpdate = true;
  return rippled;
}

/**
 * The sky's photograph, made small, and the colour of its horizon.
 *
 * Water mirrors a blurred sky: its ripples smear every cloud. So a copy an
 * eighth the size is all it needs. One copy serves every pond in the land.
 */
let borrowed = null;

function borrowSky(scene) {
  const sky = scene.background;
  if (!sky?.isTexture || !sky.image?.width) return null;
  if (borrowed?.of === sky) return borrowed;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(sky.image, 0, 0, 512, 256);

  borrowed?.texture.dispose();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  // The picture's top row is the top of the sky; three.js reads it the other way up.
  texture.flipY = true;

  // The sky just over the horizon, all the way round.
  const row = ctx.getImageData(0, 118, 512, 6).data;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < row.length; i += 4) { r += row[i]; g += row[i + 1]; b += row[i + 2]; }
  const n = row.length / 4;
  const haze = new THREE.Color().setRGB(r / n / 255, g / n / 255, b / n / 255, THREE.SRGBColorSpace);

  borrowed = { of: sky, texture, haze };
  return borrowed;
}

/**
 * Where the shore is. The same sum in two languages: here for the bank,
 * which is built once, and below for the water, which asks at every dot.
 *
 * A pond's shore is an ellipse that wanders in and out by `wander` (a share
 * of its size); a strip's two edges wander by that many metres.
 */
/** How far a pond's shore wanders, as a share of its size. */
const POND_WANDER = 0.05;

/**
 * How far out a pond's shore is in the direction `angle` (radians, from the
 * pond's long axis), as a share of its size: what grows on the bank
 * (pondlife.js) asks this, so reeds stand where the water stops.
 */
export function pondEdge(angle) {
  return 1 + POND_WANDER * pondWander(angle);
}

const pondWander = (angle) => 0.5 * Math.sin(3 * angle + 1.7) + 0.3 * Math.sin(5 * angle + 4.2) + 0.2 * Math.sin(8 * angle + 0.6);
const stripWander = (x) => 0.6 * Math.sin(x * 0.137 + 1.1) + 0.4 * Math.sin(x * 0.345 + 4.0);

const SHORE = /* glsl */ `
  uniform vec2 uHalf;
  uniform float uWander;
  /** How far a pond has drawn in from its full shore, as a share of its size: 0 is full, 1 is gone (rain-now.js). */
  uniform float uDry;

  // Metres into the water from its edge; less than nothing on the bank.
  float into(vec2 p) {
    #ifdef POND
      vec2 q = p / uHalf;
      float r = max(length(q), 0.0001);
      float angle = atan(q.y, q.x);
      float edge = 1.0 + uWander * (0.5 * sin(3.0 * angle + 1.7) + 0.3 * sin(5.0 * angle + 4.2) + 0.2 * sin(8.0 * angle + 0.6));
      edge *= 1.0 - uDry;
      // How fast r grows in a metre here: that turns a share of the pond into metres.
      float quick = length(q / uHalf) / r;
      return (edge - r) / max(quick, 0.0001);
    #else
      float edge = uHalf.y + uWander * (0.6 * sin(p.x * 0.137 + 1.1) + 0.4 * sin(p.x * 0.345 + 4.0));
      return edge - abs(p.y);
    #endif
  }

  // Metres across the water from p, going the way of dir, to its edge.
  float toEdge(vec2 p, vec2 dir) {
    #ifdef POND
      vec2 q = p / uHalf;
      vec2 d = dir / uHalf;
      float a = dot(d, d);
      float b = dot(q, d);
      float c = dot(q, q) - 1.0;
      return max((-b + sqrt(max(b * b - a * c, 0.0))) / max(a, 0.000001), 0.0);
    #else
      return max(dir.y > 0.0 ? uHalf.y - p.y : uHalf.y + p.y, 0.0) / max(abs(dir.y), 0.12);
    #endif
  }`;

/** The sea's swell: how high the water stands at a place, and how it leans there. */
const SWELL = /* glsl */ `
  uniform float uSwell;
  uniform float uTime;

  vec3 swell(vec2 p) {
    float a = p.x / 6.5 + p.y / 22.0 + uTime * 0.85;
    float b = p.y / 4.2 - p.x / 15.0 - uTime * 1.25;
    float c = (p.x + p.y) / 2.6 + uTime * 1.9;
    float high = sin(a) + 0.6 * sin(b) + 0.35 * sin(c);
    float alongX = cos(a) / 6.5 - 0.6 * cos(b) / 15.0 + 0.35 * cos(c) / 2.6;
    float alongZ = cos(a) / 22.0 + 0.6 * cos(b) / 4.2 + 0.35 * cos(c) / 2.6;
    return uSwell * vec3(alongX, high, alongZ);
  }`;

const WATER_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  varying vec2 vAt;
  ${SHORE}
  ${SWELL}
  void main() {
    vAt = position.xz;
    vec3 lifted = position;
    // No swell at the water's edge, growing over the first few metres out;
    // and the whole sea stands higher by the depth of its deepest trough, so
    // that a trough never dips under the sand and shows it as a brown bar.
    float out2 = smoothstep(0.0, 8.0, into(vAt));
    lifted.y += out2 * (swell(vAt).y + uSwell * 1.95);
    vec4 world = modelMatrix * vec4(lifted, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const WATER_FRAGMENT = /* glsl */ `
  uniform sampler2D uRipples;
  uniform sampler2D uSky;
  uniform float uTurn;
  uniform vec3 uSun;
  uniform vec3 uSparkle;
  uniform vec3 uSunColour;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uBank;
  uniform vec3 uFogColour;
  uniform vec2 uFog;
  /** x: metres a ripple picture covers, as a share of the usual; y: how tall the ripples are. */
  uniform vec2 uRipple;
  uniform vec2 uDrift;
  /** x: metres of depth for each metre in from the shore; y: the deepest it gets. */
  uniform vec2 uBed;
  /** x: how tall the land round it stands (its trees, its hills); y: how far behind the shore; z: how much of the bank is mirrored. */
  uniform vec3 uRound;
  /** x: how far above its true line a mirrored ray looks into the sky; y: the most the water ever mirrors. */
  uniform vec2 uMirror;
  /** 1 by day. Less at night or under cloud: the sky photograph it mirrors is a bright one (nightfall.js). */
  uniform float uDim;
  varying vec3 vWorld;
  varying vec2 vAt;
  ${SHORE}
  ${SWELL}

  // The sky photograph, in the direction a ray leaves the water.
  vec3 sky(vec3 d) {
    float u = (atan(d.z, d.x) + uTurn) * 0.15915494 + 0.5;
    float v = asin(clamp(d.y, 0.0, 1.0)) * 0.31830989 + 0.5;
    return texture2D(uSky, vec2(u, v)).rgb;
  }

  void main() {
    float depth = min(into(vAt) * uBed.x, uBed.y);
    if (depth <= 0.0) discard;

    vec3 toEye = cameraPosition - vWorld;
    float far = length(toEye);
    vec3 V = toEye / far;

    // Three sets of ripples, each drifting at its own pace and a little
    // across the others, so the pattern never comes round the same way twice.
    vec2 at = vAt / uRipple.x;
    vec2 drift = uDrift * uTime;
    vec2 lean = (texture2D(uRipples, (at - drift) * 0.135).xy - 0.5) * 0.5;
    lean += (texture2D(uRipples, (at.yx - drift.yx * 1.6) * 0.31 + vec2(0.0, uTime * 0.011)).yx - 0.5) * 0.6;
    vec2 fine = texture2D(uRipples, (at - drift * 2.2) * 1.07 + uTime * vec2(0.02, -0.031)).xy - 0.5;
    lean += fine * 0.45;
    // Far off the ripples are too small to see one by one, and drawn at full
    // height they would only boil. Stiller, too, in the shallows.
    float calm = (1.0 - 0.72 * smoothstep(14.0, 120.0, far)) * (0.3 + 0.7 * smoothstep(0.0, 0.5, depth));
    lean *= uRipple.y * calm;
    lean += swell(vAt).xz * smoothstep(0.0, 8.0, into(vAt)) * (1.0 - 0.6 * smoothstep(40.0, 140.0, far));

    vec3 N = normalize(vec3(-lean.x, 1.0, -lean.y));
    // How much it mirrors is judged from the water lying nearly flat. Judged
    // from every ripple, the water breaks into bright and dark blotches.
    float facing = max(dot(normalize(vec3(-lean.x * 0.35, 1.0, -lean.y * 0.35)), V), 0.0);
    // Water mirrors little when you look straight down into it and nearly
    // everything when you look along it.
    float mirror = min(0.02 + 0.98 * pow(1.0 - facing, 5.0), uMirror.y);

    vec3 R = reflect(-V, N);
    R.y = abs(R.y);
    // A little above where the ray truly goes: the haze on the horizon is
    // white, and water that mirrored only that would be the colour of milk.
    vec3 above = sky(normalize(vec3(R.x, R.y + uMirror.x, R.z)));

    // What a ray off the water meets before it meets the sky: the bank it is
    // heading for, and the trees behind it. Nearer the bank they stand higher
    // in the water, as they do.
    float level = max(length(R.xz), 0.001);
    float rise = R.y / level;
    float run = toEdge(vAt, R.xz / level);
    float skyline = max(uRound.x / (run + uRound.y), 0.32 / (run + 0.3));
    float banked = (1.0 - smoothstep(skyline * 0.55, skyline * 1.3, rise)) * uRound.z;
    above = mix(above, mix(uBank, uFogColour, clamp(run / 170.0, 0.0, 0.8)), banked * 0.82);

    // The body of the water: the colour of its bed where it is shallow, its
    // own colour where it is deep.
    vec3 body = mix(uShallow, uDeep, 1.0 - exp(-depth * 2.2));

    // The sun on the water: one bright patch where the water mirrors it
    // squarely, and a few sparks from the steep sides of the small ripples.
    // The sparks are soft and few on purpose: sharp ones crawl in a headset.
    float lit = pow(max(dot(R, uSun), 0.0), 420.0) * 2.6;
    vec3 steep = normalize(vec3(-(lean.x * 1.6 + fine.x * 0.4 * calm * uRipple.y), 1.0, -(lean.y * 1.6 + fine.y * 0.4 * calm * uRipple.y)));
    float spark = max(dot(reflect(-V, steep), uSparkle), 0.0);
    lit += smoothstep(0.996, 0.9995, spark) * 0.55 * (1.0 - smoothstep(30.0, 80.0, far));

    vec3 colour = mix(body, above, mirror) + uSunColour * lit;

    // No outline: the bank shows through the last hand of water.
    float solid = smoothstep(0.0, 0.05, depth);

    // And far away it is the colour of the haze, like the land beside it.
    colour = mix(colour, uFogColour, smoothstep(uFog.x, uFog.y, far));

    gl_FragColor = vec4(colour * uDim, solid);
    #include <colorspace_fragment>
  }`;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

AFRAME.registerComponent('waterbody', {
  schema: {
    /** `pond` is an ellipse; `river` is a long strip across the view (the sea is one). */
    shape: { type: 'string', default: 'pond', oneOf: ['pond', 'river'] },
    radius: { type: 'number', default: 7.5 },
    stretch: { type: 'number', default: 1.7 },
    length: { type: 'number', default: 160 },
    width: { type: 'number', default: 9 },
    /** The colour of deep water. */
    color: { type: 'color', default: '#24545c' },
    /** Metres a second the ripples drift. A pond breathes; a river goes somewhere. */
    flow: { type: 'number', default: 0.05 },
    /** The wet earth of the bank, which is also what shows through the shallows. */
    mud: { type: 'color', default: '#5f5138' },
    /**
     * Metres the surface rises and falls. A river is flat; the sea is not, and
     * a flat sea in a headset is a sheet of glass. Only a river strip swells.
     */
    swell: { type: 'number', default: 0 },
    /** Metres of wet bank round the water, fading into the ground. 0 leaves it to the size of the water. */
    rim: { type: 'number', default: 0 },
    /**
     * How high the land round it stands, in metres, a stone's throw behind
     * the shore: its hills and trees, whose dark lies in the far half of the
     * water. The sea has none.
     */
    trees: { type: 'number', default: 3 },
    /**
     * Metres of a pond, in from its near shore, that only rain fills. In a lesson that
     * brings rain the water stands that far back until it has rained, with
     * its wet bed showing, and comes up as it rains. As much as the radius
     * or more and it is a puddle: dry ground until then. In a lesson with
     * no rain it is simply full.
     */
    rainfed: { type: 'number', default: 0 },
  },

  init() {
    const { shape, radius, stretch, length, width, color, mud, swell, flow } = this.data;
    const strip = shape === 'river';
    const sea = strip && swell > 0;

    // Half its size each way, and how far its shore wanders.
    const half = strip ? [length / 2, width / 2] : [radius * stretch, radius];
    const wander = strip ? clamp(width * 0.012, 0, 1.3) : POND_WANDER;
    const rim = this.data.rim || (strip ? clamp(width * 0.045, 0.3, 5) : clamp(radius * 0.11, 0.1, 0.9));
    // A puddle's ripples are a puddle's size.
    const size = strip ? clamp(width / 14, 0.5, 1.6) : clamp(radius / 7.5, 0.14, 1.6);

    this.bank(strip, half, wander, rim, new THREE.Color(mud));

    let sheet;
    if (strip) {
      // The swell is worked out on the graphics chip, but it still needs corners to lift.
      sheet = new THREE.PlaneGeometry(length, width + wander * 2 + 0.2, swell ? 64 : 1, swell ? 32 : 1);
      sheet.rotateX(-Math.PI / 2);
    } else {
      // A puddle is a few hand-widths on the screen and needs half the corners a pond does.
      sheet = new THREE.CircleGeometry(1, radius < 1.5 ? 24 : 48);
      sheet.rotateX(-Math.PI / 2);
      sheet.scale(half[0] * (1.02 + wander), 1, half[1] * (1.02 + wander));
    }

    const deep = new THREE.Color(color);
    const bed = new THREE.Color(mud);
    this.plain = new THREE.DataTexture(new Uint8Array([200, 204, 212, 255]), 1, 1);
    this.plain.colorSpace = THREE.SRGBColorSpace;
    this.plain.needsUpdate = true;

    this.uniforms = {
      uTime: { value: 0 },
      uRipples: { value: ripples() },
      // Until the sky's photograph has arrived the water mirrors plain grey.
      uSky: { value: this.plain },
      uTurn: { value: 0 },
      uSun: { value: new THREE.Vector3(0, 1, 0) },
      uSparkle: { value: new THREE.Vector3(0, 1, 0) },
      uSunColour: { value: new THREE.Color('#fff4dc') },
      uDeep: { value: deep },
      // The bed seen through a hand of water: the bank's own earth, a little of the water's colour in it.
      uShallow: { value: bed.clone().lerp(deep, 0.22) },
      uBank: { value: new THREE.Color(sea ? '#8a8f7a' : '#2f3a22') },
      uFogColour: { value: new THREE.Color('#c6c8d3') },
      uFog: { value: new THREE.Vector2(400, 900) },
      uHalf: { value: new THREE.Vector2(...half) },
      uWander: { value: wander },
      uRipple: { value: new THREE.Vector2(size, sea ? 0.3 : 0.26) },
      uDrift: { value: strip ? new THREE.Vector2(flow / size, 0) : new THREE.Vector2((flow * 0.6) / size, flow / size) },
      // A beach shelves gently; a pond is knee deep a stride from the bank.
      uBed: { value: new THREE.Vector2(sea ? 0.1 : 0.42, sea ? 2.5 : clamp(radius * 0.25, 0.08, 1.4)) },
      // A puddle the rain leaves has no bank to speak of: it mirrors the sky.
      uRound: { value: new THREE.Vector3(sea ? 0 : this.data.trees, 24, sea ? 0 : this.data.rainfed >= radius ? 0.3 : 1) },
      // The sea is seen from far off and low, where it would mirror only the
      // white of the horizon: it looks higher into the blue, and keeps a
      // quarter of its own colour.
      uMirror: { value: new THREE.Vector2(sea ? 0.34 : 0.16, sea ? 0.74 : 0.93) },
      uSwell: { value: swell },
      uDim: { value: 1 },
      uDry: { value: 0 },
    };
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      defines: strip ? {} : { POND: 1 },
      vertexShader: WATER_VERTEX,
      fragmentShader: WATER_FRAGMENT,
      transparent: true,
      depthWrite: false,
      // The sky behind is drawn as it was photographed, with no tone curve
      // laid over it. The water mirrors that sky, so it must not have one
      // either, or the pond is a different colour from the sky it shows.
      toneMapped: false,
    });

    const water = new THREE.Mesh(sheet, this.material);
    water.position.y = 0.075;
    // Before anything else see-through, so the ring that points at a duck
    // and the dark under a lily are drawn over the water and not lost behind it.
    water.renderOrder = -2;
    water.userData.castShadow = false;
    water.userData.receiveShadow = false;
    this.el.setObject3D('water', water);

    this.clock = 0;
    this.sunAt = new THREE.Vector3();
    this.skyOf = null;
  },

  /**
   * The bank: wet earth, dark beside the water and gone a stride away.
   *
   * A band that follows the shore, see-through at its outer edge. It runs a
   * little way in under the water too, so the shallows have a bed.
   */
  bank(strip, half, wander, rim, mud) {
    // Across the band, from under the water out to the grass: how far from
    // the shore (in rims), how much of it is there, and how dark it is.
    // Where the water draws back until it rains, the bed that shows goes in as far as that and a little more.
    const { rainfed } = this.data;
    const under = rainfed > 0 ? Math.max(1.3, (rainfed + 0.4) / (rim * 0.4)) : 1.3;
    const ACROSS = [[-under, 1, 0.74], [0, 0.9, 0.8], [0.4, 0.55, 0.9], [1, 0, 1]];
    // The wet margin is wide in one place and narrow in the next: a band of
    // one width all the way round is a ring, however soft its edge.
    const pondRim = (angle) => 0.72 + 0.42 * Math.sin(4 * angle + 2.1) * Math.sin(1.5 * angle + 0.4);
    const stripRim = (x) => 0.8 + 0.3 * Math.sin(x * 0.21 + 0.7);
    const position = [], colour = [], index = [];
    const put = (x, z, [, there, shade], patch = 1) => {
      position.push(x, 0, z);
      colour.push(mud.r * shade, mud.g * shade, mud.b * shade, there * patch);
    };
    // Bare in one place and grassed over in the next.
    const pondPatch = (angle) => 0.62 + 0.38 * Math.sin(7 * angle + 1) * Math.sin(3 * angle + 2.5);
    const stitch = (rows) => {
      const wide = ACROSS.length;
      for (let i = 0; i < rows - 1; i += 1) {
        for (let k = 0; k < wide - 1; k += 1) {
          const a = i * wide + k, b = a + wide;
          index.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
    };

    if (strip) {
      // Both edges, each its own band.
      const STEPS = Math.max(2, Math.round((half[0] * 2) / 3));
      for (const side of [1, -1]) {
        const first = position.length / 3;
        for (let i = 0; i <= STEPS; i += 1) {
          const x = -half[0] + (i / STEPS) * half[0] * 2;
          const edge = half[1] + wander * stripWander(x);
          const wide = rim * stripRim(x + side * 40);
          for (const across of ACROSS) put(x, side * (edge + across[0] * wide), across);
        }
        const from = index.length;
        stitch(STEPS + 1);
        for (let n = from; n < index.length; n += 1) index[n] += first;
        // Seen from above both must face up: the far band is wound the other way.
        if (side < 0) for (let n = from; n < index.length; n += 3) [index[n + 1], index[n + 2]] = [index[n + 2], index[n + 1]];
      }
    } else {
      const STEPS = half[1] < 1.5 ? 36 : 72;
      for (let i = 0; i <= STEPS; i += 1) {
        const angle = (i / STEPS) * Math.PI * 2;
        const edge = 1 + wander * pondWander(angle);
        // A metre here, as a share of the pond: the same turn the water makes.
        const q = [Math.cos(angle) * edge, Math.sin(angle) * edge];
        const quick = Math.hypot(q[0] / half[0], q[1] / half[1]) / edge;
        for (const across of ACROSS) {
          const r = Math.max(0, edge + across[0] * rim * pondRim(angle) * quick);
          put(Math.cos(angle) * r * half[0], Math.sin(angle) * r * half[1], across, across[0] < 0 ? 1 : pondPatch(angle));
        }
      }
      stitch(STEPS + 1);
      // Wound to face up.
      for (let n = 0; n < index.length; n += 3) [index[n + 1], index[n + 2]] = [index[n + 2], index[n + 1]];
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 4));
    geometry.setIndex(index);
    geometry.computeVertexNormals();

    const bank = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color: '#ffffff', vertexColors: true, roughness: 0.82, metalness: 0,
      transparent: true, depthWrite: false,
    }));
    bank.position.y = 0.035;
    bank.renderOrder = -3;
    bank.userData.castShadow = false;
    this.el.setObject3D('bank', bank);
  },

  tick(_, delta) {
    if (!this.uniforms) return;
    this.clock += Math.min(delta, 100) / 1000;
    this.uniforms.uTime.value = this.clock;

    const { rainfed, radius } = this.data;
    if (rainfed > 0) {
      const low = rainNow.low;
      this.uniforms.uDry.value = Math.min(1, (rainfed * low) / radius);
      // A puddle that has not filled yet leaves no mark on the ground at all.
      if (rainfed >= radius) this.el.getObject3D('bank').material.opacity = 1 - low * low * low;
    }

    const scene = this.el.sceneEl.object3D;
    const sky = borrowSky(scene);
    if (sky && sky.of !== this.skyOf) {
      this.skyOf = sky.of;
      this.uniforms.uSky.value = sky.texture;
      if (!scene.fog) this.uniforms.uFogColour.value.copy(sky.haze);
    }
    this.uniforms.uTurn.value = scene.backgroundRotation?.y ?? 0;
    if (scene.fog?.isFog) {
      this.uniforms.uFogColour.value.copy(scene.fog.color);
      this.uniforms.uFog.value.set(scene.fog.near, scene.fog.far);
    }

    // Towards the sun: the same sun that lights the land.
    const sun = this.sun ?? (this.sun = document.querySelector('#sun'));
    if (sun) this.uniforms.uSun.value.copy(this.sunAt.copy(sun.object3D.position).normalize());
    const towards = this.uniforms.uSun.value;
    // Where the sparks are looked for: the sun's own side of the sky, a third of the way up it.
    const level = Math.hypot(towards.x, towards.z) || 1;
    this.uniforms.uSparkle.value.set((towards.x / level) * 0.93, 0.37, (towards.z / level) * 0.93);
  },

  remove() {
    for (const name of ['bank', 'water']) {
      const mesh = this.el.getObject3D(name);
      mesh?.geometry.dispose();
      mesh?.material.dispose();
      this.el.removeObject3D(name);
    }
    this.plain?.dispose();
  },
});

/**
 * A far tree line: one real tree, stood up many times.
 *
 * These were photographs on cards once — two triangles a tree. From the
 * child's seat that held; the moment anyone walked, a forest turned edge-on
 * and showed itself to be paper. Everything in a land is solid now.
 *
 * What makes a hundred solid trees affordable is two things. The model is the
 * `…far` copy of a near tree: the same trunk and boughs with most of the leaf
 * cards thinned away (`thin` in its sidecar), about a thousand triangles. And
 * they are drawn *instanced*: the tree is handed to the graphics chip once,
 * with a list of places to put it, so sixty trees cost a handful of drawing
 * instructions rather than sixty.
 *
 * They take no part in the shadow pass. They stand outside the sun's shadow
 * box anyway, and would be submitted to it only to be clipped out.
 */

/** A soft radial darkening, drawn once and shared by every tree ring. */
let shadowTexture = null;
function shadowDisc() {
  if (shadowTexture) return shadowTexture;
  const SIZE = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.5)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIZE, SIZE);
  shadowTexture = new THREE.CanvasTexture(canvas);
  return shadowTexture;
}

AFRAME.registerComponent('treeline', {
  schema: {
    model: { type: 'string', default: 'realmangotreefar' },
    count: { type: 'number', default: 60 },
    inner: { type: 'number', default: 34 },
    outer: { type: 'number', default: 95 },
    /** Degrees of arc the trees fill, centred on `facing`; 360 is all round. */
    arc: { type: 'number', default: 360 },
    facing: { type: 'number', default: 0 },
    height: { type: 'number', default: 10 },
    seed: { type: 'number', default: 1 },
  },

  init() {
    const loader = new THREE.GLTFLoader();
    const draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) loader.setDRACOLoader(draco);

    loader.load(`assets/models/${this.data.model}.glb`, (gltf) => {
      // The entity may have been torn down while the model was on its way.
      if (!this.el.parentNode) return;
      this.plant(gltf.scene);
    });
  },

  plant(tree) {
    const { count, inner, outer, arc, facing, height, seed } = this.data;
    const random = seeded(seed);

    tree.updateMatrixWorld(true);
    const tall = new THREE.Box3().setFromObject(tree).getSize(new THREE.Vector3()).y || 1;

    // Where each tree stands, how tall it is, and which way it is turned —
    // sorted into six wedges round the child. A batch is drawn or skipped as a
    // whole, so one batch all the way round would always be drawn in full,
    // including the half of the forest behind the child's head. In wedges, the
    // ones out of view are skipped, and about half the trees are drawn at once.
    const WEDGES = 6;
    const wedges = Array.from({ length: WEDGES }, () => []);
    const at = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < count; i += 1) {
      const angle = THREE.MathUtils.degToRad(facing + (random() - 0.5) * arc);
      const r = inner + Math.sqrt(random()) * (outer - inner);
      const k = (height * (0.75 + random() * 0.55)) / tall;

      at.set(Math.sin(angle) * r, -0.05, -Math.cos(angle) * r);
      turn.setFromAxisAngle(up, random() * Math.PI * 2);
      size.set(k, k, k);

      const wedge = Math.floor((((angle / (Math.PI * 2)) % 1) + 1) % 1 * WEDGES);
      wedges[wedge].push(new THREE.Matrix4().compose(at, turn, size));
    }

    // One instanced mesh per wedge per part of the tree (bark, leaves).
    const grove = new THREE.Group();

    // A soft dark disc under every tree, one batch per wedge. Without it the
    // whole ring stands a centimetre above the grass; with it, each trunk
    // meets the ground. Same idea as `contact-shadow`, drawn here in bulk.
    const disc = new THREE.CircleGeometry(1, 20);
    disc.rotateX(-Math.PI / 2);
    const shade = new THREE.MeshBasicMaterial({
      map: shadowDisc(), transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false,
    });
    const foot = new THREE.Vector3(), spin = new THREE.Quaternion(), grown = new THREE.Vector3();
    for (const spots of wedges) {
      if (!spots.length) continue;
      const discs = new THREE.InstancedMesh(disc, shade, spots.length);
      spots.forEach((spot, i) => {
        spot.decompose(foot, spin, grown);
        const r = tall * grown.x * 0.22;
        discs.setMatrixAt(i, new THREE.Matrix4().compose(foot.setY(0.02), spin, new THREE.Vector3(r, 1, r)));
      });
      discs.instanceMatrix.needsUpdate = true;
      discs.renderOrder = 1;
      discs.computeBoundingSphere();
      grove.add(discs);
    }
    const placed = new THREE.Matrix4();
    tree.traverse((part) => {
      if (!part.isMesh) return;

      for (const spots of wedges) {
        if (!spots.length) continue;

        const copies = new THREE.InstancedMesh(part.geometry, part.material, spots.length);
        spots.forEach((spot, i) => copies.setMatrixAt(i, placed.multiplyMatrices(spot, part.matrixWorld)));
        copies.instanceMatrix.needsUpdate = true;
        copies.computeBoundingSphere();
        grove.add(copies);
      }
    });

    this.el.setObject3D('mesh', grove);
  },

  remove() {
    this.el.getObject3D('mesh')?.traverse((part) => {
      if (!part.isMesh) return;
      part.geometry.dispose();
      for (const material of [].concat(part.material)) { material.map?.dispose(); material.dispose(); }
    });
    this.el.removeObject3D('mesh');
  },
});
