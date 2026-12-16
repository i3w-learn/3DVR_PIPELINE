/**
 * The river (app/stages/river.json): a wide, slow lowland river that the child
 * crosses in a boat, with a village on the far bank.
 *
 *   riverwater   the water itself
 *   riverbanks   the ground: both banks, the bed of the river and a sand bar
 *   riverside    everything small that grows or lies about, drawn in batches:
 *                grass, reeds, lily pads and their flowers, stones
 *   ghat         the stone steps down to the water, and the seat round the banyan
 *   riverboat    the wooden boat, with its oars taken out
 *   afloat       put on a thing that floats or stands in the water, so the
 *                yellow ring that points at it lies on the water
 *
 * Where everything is comes from river-plan.js, so the ground, the water and
 * what stands on them cannot disagree. What lives here is how each LOOKS.
 *
 * ## Why the water is written by hand
 *
 * The pond the other lands share (`waterbody` in realwater.js) is a glossy
 * sheet with one hard edge, and that is right for a pond seen from a bank.
 * Here the child sits a metre over the water with nothing else in most of the
 * view, and three things have to be true that a standard material cannot do:
 *
 *  - **It mirrors the sky, more the further you look.** Straight down you see
 *    into the water; out across it you see only sky. That change, from green
 *    under the boat to silver at the far bank, is what makes water look wet.
 *  - **It has no edge.** It thins to nothing over the sand, so the bank shows
 *    through the last hand's depth. A hard line round a river is what made
 *    the old one look like a carpet laid on a lawn.
 *  - **It moves.** Three sets of ripples slide over one another downstream.
 *
 * None of it is a second picture of the world drawn upside down: a headset
 * cannot afford to draw the scene twice. The sky it mirrors is the sky
 * photograph, looked up directly; the dark of the far trees in the water is
 * worked out from how far away the bank is.
 */
import { seeded } from './random.js';
import {
  RIVER, BOAT, SHEET, strips, shoreGLSL, groundHeight, intoWater, nearShore, farShore, shoalRise, riverPlan,
} from './river-plan.js';

const loader = new THREE.TextureLoader();
const TEXTURES = 'assets/textures/';

/* ---------------------------------------------------------------- water -- */

/** How many rings can be spreading on the water at once (two fish coming out and going in, two ducks, and the boatman's pole). */
const RINGS = 7;

/** How many long dark shapes lie on the water: under each boat and under the bridge. */
const SHADES = 4;

/**
 * Ripples, as a picture the graphics chip can read slopes from.
 *
 * Twenty-odd plain waves of whole-number lengths added together, so the
 * picture joins itself edge to edge and can be laid over the whole river.
 * Red is how steeply the water leans along x, green along z.
 */
function ripples(size = 256) {
  const random = seeded(71);
  const waves = [];
  while (waves.length < 26) {
    const long = 1 + Math.floor(random() ** 1.6 * 15);
    const lean = (random() - 0.5) * 2.4;
    const kx = Math.round(long * Math.sin(lean)), kz = Math.round(long * Math.cos(lean));
    if (!kx && !kz) continue;
    waves.push([kx, kz, 1 / Math.hypot(kx, kz) ** 0.85, random() * Math.PI * 2]);
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  const TAU = Math.PI * 2;
  let steepest = 0;
  const slopes = new Float32Array(size * size * 2);
  for (let j = 0; j < size; j += 1) {
    for (let i = 0; i < size; i += 1) {
      let sx = 0, sz = 0;
      for (const [kx, kz, high, phase] of waves) {
        const c = Math.cos(TAU * ((kx * i) / size + (kz * j) / size) + phase) * high;
        sx += c * kx;
        sz += c * kz;
      }
      slopes[(j * size + i) * 2] = sx;
      slopes[(j * size + i) * 2 + 1] = sz;
      steepest = Math.max(steepest, Math.abs(sx), Math.abs(sz));
    }
  }
  for (let n = 0; n < size * size; n += 1) {
    image.data[n * 4] = 127.5 + (slopes[n * 2] / steepest) * 127.5;
    image.data[n * 4 + 1] = 127.5 + (slopes[n * 2 + 1] / steepest) * 127.5;
    image.data[n * 4 + 2] = 255;
    image.data[n * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

const WATER_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  varying vec2 vLand;
  varying vec2 vShore;
  ${shoreGLSL()}
  void main() {
    vLand = position.xz;
    vec2 shores = riverShores(position.x);
    // Metres into the water from the near edge, and from the far one.
    vShore = vec2(shores.x - position.z, position.z - shores.y);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const WATER_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform sampler2D uRipples;
  uniform sampler2D uSky;
  uniform float uTurn;
  uniform vec3 uSun;
  uniform vec3 uSparkle;
  uniform vec3 uSunColour;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uHaze;
  uniform vec3 uBank;
  uniform vec4 uRings[${RINGS}];
  uniform vec4 uShade[${SHADES}];
  uniform vec2 uShadeSize[${SHADES}];
  varying vec3 vWorld;
  varying vec2 vLand;
  varying vec2 vShore;
  ${shoreGLSL()}

  // The sky photograph, in the direction a ray leaves the water.
  vec3 sky(vec3 d) {
    float u = (atan(d.z, d.x) + uTurn) * 0.15915494 + 0.5;
    float v = asin(clamp(d.y, 0.0, 1.0)) * 0.31830989 + 0.5;
    return texture2D(uSky, vec2(u, v)).rgb;
  }

  // How far p is from the line a to b.
  float fromLine(vec2 p, vec2 a, vec2 b) {
    vec2 ab = b - a;
    float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
    return length(p - a - ab * t);
  }

  void main() {
    float into = min(vShore.x, vShore.y);
    float depth = riverDepth(into, vLand);
    if (depth <= 0.0) discard;

    // Inside the child's own boat there is no river: the first dark shape is its hull.
    float hull = fromLine(vLand, uShade[0].xy, uShade[0].zw) - uShadeSize[0].x;
    if (hull < -0.3) discard;

    vec3 toEye = cameraPosition - vWorld;
    float far = length(toEye);
    vec3 V = toEye / far;

    // Three sets of ripples, each drifting downstream at its own pace and a
    // little across, so the pattern never comes round the same way twice.
    // Each is longer along the river than across it, as ripples on a slow
    // river are: seen from a boat they lie in streaks, side to side.
    vec2 lean = (texture2D(uRipples, vLand * vec2(0.047, 0.105) - uTime * vec2(0.0141, 0.0034)).xy - 0.5) * vec2(0.3, 0.62);
    lean += (texture2D(uRipples, vLand.yx * vec2(0.37, 0.16) - uTime * vec2(0.021, 0.058)).yx - 0.5) * vec2(0.34, 0.74);
    vec2 fine = (texture2D(uRipples, vLand * vec2(0.62, 1.38) - uTime * vec2(0.155, -0.11)).xy - 0.5) * vec2(0.5, 1.0);
    lean += fine * 0.5;
    // Far off the ripples are too small to see one by one, and drawn at full
    // height they would only boil. Stiller, too, in the shallows.
    float calm = (1.0 - 0.72 * smoothstep(14.0, 120.0, far)) * (0.3 + 0.7 * smoothstep(0.0, 0.6, depth));
    lean *= 0.3 * calm;

    // Rings spreading from where something touched the water.
    for (int i = 0; i < ${RINGS}; i += 1) {
      vec4 ring = uRings[i];
      if (ring.w <= 0.0) continue;
      vec2 out2 = vLand - ring.xy;
      float away = length(out2);
      float x = away - ring.z * 0.62;
      float there = exp(-x * x * 2.4) * ring.w * smoothstep(0.0, 0.25, ring.z) * (1.0 - smoothstep(2.6, 5.0, ring.z));
      lean += (out2 / max(away, 0.001)) * cos(x * 10.5) * there * 0.42;
    }

    vec3 N = normalize(vec3(-lean.x, 1.0, -lean.y));
    // How much it mirrors is judged from the water lying nearly flat. Judged
    // from every ripple, the river breaks into bright and dark blotches.
    float facing = max(dot(normalize(vec3(-lean.x * 0.35, 1.0, -lean.y * 0.35)), V), 0.0);
    // Water mirrors little when you look straight down into it and nearly
    // everything when you look along it.
    float mirror = 0.02 + 0.98 * pow(1.0 - facing, 5.0);

    vec3 R = reflect(-V, N);
    R.y = abs(R.y);
    // A little above where the ray truly goes: the haze on the horizon is
    // white, and a river that mirrored only that would be the colour of milk.
    vec3 above = sky(normalize(vec3(R.x, R.y + 0.16, R.z)));

    // What a ray off the water meets before it meets the sky: the bank it is
    // heading for, and the trees on it. Nearer the bank they stand higher in
    // the water, as they do.
    float flat2 = max(length(R.xz), 0.001);
    float rise = R.y / flat2;
    float run = (R.z < 0.0 ? vShore.y / max(-R.z / flat2, 0.12) : vShore.x / max(R.z / flat2, 0.12));
    float skyline = max(11.0 / (run + 16.0), 1.4 / (run + 1.5));
    float banked = 1.0 - smoothstep(skyline * 0.55, skyline * 1.3, rise);
    above = mix(above, mix(uBank, uHaze, clamp(run / 170.0, 0.0, 0.8)), banked * 0.8);

    // The dark of a hull or a bridge lying on the water beside it.
    float shade = 0.0;
    for (int i = 0; i < ${SHADES}; i += 1) {
      float d = fromLine(vLand, uShade[i].xy, uShade[i].zw) - uShadeSize[i].x;
      shade = max(shade, uShadeSize[i].y * (1.0 - smoothstep(-0.25, 0.75, d)));
    }

    // The body of the water: sandy where it is shallow, green-brown where it
    // is deep, as a river carrying silt is.
    vec3 body = mix(uShallow, uDeep, 1.0 - exp(-depth * 1.7));
    body *= 1.0 - 0.55 * shade;
    above = mix(above, uBank * 0.5, shade * 0.8);

    // The sun on the water: one bright patch where the water mirrors it
    // squarely, and a scatter of sparks from the steep sides of the small
    // ripples, which reach much further.
    float lit = pow(max(dot(R, uSun), 0.0), 900.0) * 5.0;
    // The sparks are looked for a little lower than the sun truly is. From a
    // seat in a boat the water that mirrors a high sun squarely is hidden
    // under the boat's own side; the glitter a child sees on a river is out
    // on the water, towards the sun, and this puts it there.
    vec3 steep = normalize(vec3(-(lean.x * 1.6 + fine.x * 0.5 * calm), 1.0, -(lean.y * 1.6 + fine.y * 0.5 * calm)));
    float spark = max(dot(reflect(-V, steep), uSparkle), 0.0);
    lit += smoothstep(0.9985, 0.9997, spark) * 1.0 * (1.0 - smoothstep(50.0, 120.0, far));
    vec3 glint = uSunColour * lit * (1.0 - shade);

    vec3 colour = mix(body, above, mirror) + glint;

    // See the sand through the last hand of water, and nothing at all at the
    // very edge: the river has no outline.
    float solid = mix(1.0 - exp(-depth * 4.2), 1.0, mirror);
    solid *= smoothstep(0.0, 0.035, depth);
    solid = min(1.0, solid + lit);

    // And far away it is the colour of the haze, like everything else.
    colour = mix(colour, uHaze, smoothstep(110.0, 380.0, far) * 0.9);

    gl_FragColor = vec4(colour, solid);
    #include <colorspace_fragment>
  }`;

AFRAME.registerComponent('riverwater', {
  schema: {
    /** Deep water, and water over sand. */
    deep: { type: 'color', default: '#3f5a3e' },
    shallow: { type: 'color', default: '#8f8156' },
    /** The dark of the banks, mirrored. */
    bank: { type: 'color', default: '#2f3a22' },
    /**
     * Where the bridge runs ("x z x z", near end then far end) and how high
     * its deck is, so its shadow can be laid on the water. Empty for none.
     */
    bridge: { type: 'string', default: '' },
    bridgeDeck: { type: 'number', default: 1.3 },
    bridgeWide: { type: 'number', default: 1.0 },
    /** A boat lying at the far side: "x z x z", stem to stern. */
    moored: { type: 'string', default: '' },
  },

  init() {
    const xs = strips(SHEET.waterReach);
    const position = [], index = [];
    for (const x of xs) position.push(x, 0, -170, x, 0, 130);
    for (let i = 0; i < xs.length - 1; i += 1) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setIndex(index);
    geometry.computeBoundingSphere();

    this.ripples = ripples();
    // Until the sky's photograph has arrived the water mirrors plain grey.
    this.plain = new THREE.DataTexture(new Uint8Array([200, 204, 212, 255]), 1, 1);
    this.plain.colorSpace = THREE.SRGBColorSpace;
    this.plain.needsUpdate = true;
    this.sky = null;
    this.skyOf = null;

    const { deep, shallow, bank } = this.data;
    this.uniforms = {
      uTime: { value: 0 },
      uRipples: { value: this.ripples },
      uSky: { value: this.plain },
      uTurn: { value: 0 },
      uSun: { value: new THREE.Vector3(0, 1, 0) },
      uSparkle: { value: new THREE.Vector3(0, 1, 0) },
      uSunColour: { value: new THREE.Color('#fff4dc') },
      uDeep: { value: new THREE.Color(deep) },
      uShallow: { value: new THREE.Color(shallow) },
      uBank: { value: new THREE.Color(bank) },
      uHaze: { value: new THREE.Color('#c6c8d3') },
      uRings: { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, 0, 0)) },
      uShade: { value: Array.from({ length: SHADES }, () => new THREE.Vector4(0, 9999, 0, 9999)) },
      uShadeSize: { value: Array.from({ length: SHADES }, () => new THREE.Vector2(0, 0)) },
    };
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: WATER_VERTEX,
      fragmentShader: WATER_FRAGMENT,
      transparent: true,
      depthWrite: false,
      // The sky behind is drawn as it was photographed, with no tone curve
      // laid over it. The water mirrors that sky, so it must not have one
      // either, or the river is a different colour from the sky it shows.
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(geometry, this.material);
    mesh.position.y = RIVER.level;
    // Before anything else see-through, so a dragonfly's wing or the shadow
    // under a duck is drawn over the water and not lost behind it.
    mesh.renderOrder = -2;
    mesh.frustumCulled = false;
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    this.el.setObject3D('mesh', mesh);

    this.clock = 0;
    this.sunAt = new THREE.Vector3();
    this.lay();
  },

  /** The dark shapes that do not move: the bridge, its shadow, and the boat at the far side. */
  lay() {
    const { uShade, uShadeSize } = this.uniforms;
    const four = (text) => text.trim().split(/\s+/).map(Number);
    // 0 is the child's own boat, placed every frame in `tick`.
    uShadeSize.value[0].set(BOAT.halfWide, 0.85);
    const bridge = four(this.data.bridge);
    if (bridge.length === 4 && bridge.every(Number.isFinite)) {
      uShade.value[1].set(...bridge);
      uShadeSize.value[1].set(this.data.bridgeWide, 0.5);
      this.bridge = bridge;
    }
    const moored = four(this.data.moored);
    if (moored.length === 4 && moored.every(Number.isFinite)) {
      uShade.value[3].set(...moored);
      uShadeSize.value[3].set(BOAT.halfWide, 0.8);
    }
  },

  /**
   * Start a ring spreading, or keep one going: `age` is seconds since the
   * water was touched. The living things of the river call this every frame
   * (see riverlife.js), so a ring is where the lesson's clock says it is.
   */
  ring(slot, x, z, age, strength = 1) {
    const ring = this.uniforms.uRings.value[slot];
    if (!ring) return;
    if (age < 0 || age > 5) ring.set(0, 0, 0, 0);
    else ring.set(x, z, age, strength);
  },

  /**
   * The sky's photograph, made small.
   *
   * Water mirrors a blurred sky: its ripples smear every cloud. So a copy an
   * eighth the size is all it needs, and the full photograph need not be
   * sent to the graphics chip a second time.
   */
  borrowSky() {
    const scene = this.el.sceneEl.object3D;
    const sky = scene.background;
    this.uniforms.uTurn.value = scene.backgroundRotation?.y ?? 0;
    if (!sky?.isTexture || !sky.image?.width || sky === this.skyOf) return;
    this.skyOf = sky;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(sky.image, 0, 0, 512, 256);
    this.sky?.dispose();
    this.sky = new THREE.CanvasTexture(canvas);
    this.sky.colorSpace = THREE.SRGBColorSpace;
    this.sky.wrapS = THREE.RepeatWrapping;
    this.sky.generateMipmaps = false;
    this.sky.minFilter = THREE.LinearFilter;
    // The picture's top row is the top of the sky; three.js reads it the other way up.
    this.sky.flipY = true;
    this.uniforms.uSky.value = this.sky;

    // The haze far water fades to is the sky just over the horizon, all the way round.
    const row = ctx.getImageData(0, 118, 512, 6).data;
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < row.length; i += 4) { r += row[i]; g += row[i + 1]; b += row[i + 2]; }
    const n = row.length / 4;
    this.uniforms.uHaze.value.setRGB(r / n / 255, g / n / 255, b / n / 255, THREE.SRGBColorSpace);
  },

  tick(_, delta) {
    this.clock += Math.min(delta, 100) / 1000;
    this.uniforms.uTime.value = this.clock;
    this.borrowSky();

    // Towards the sun: the same sun that lights the land.
    const sun = document.querySelector('#sun');
    if (sun) this.uniforms.uSun.value.copy(this.sunAt.copy(sun.object3D.position).normalize());
    const towards = this.uniforms.uSun.value;
    // Where the sparks are looked for: the sun's own side of the sky, a third of the way up it.
    const flat = Math.hypot(towards.x, towards.z) || 1;
    this.uniforms.uSparkle.value.set((towards.x / flat) * 0.93, 0.37, (towards.z / flat) * 0.93);

    // The child's boat goes where the child goes.
    const here = this.el.parentNode?.components?.travel?.here;
    const x = here?.x ?? 0, z = (here?.z ?? 0) + BOAT.middle;
    this.uniforms.uShade.value[0].set(x, z - BOAT.halfLong + BOAT.halfWide, x, z + BOAT.halfLong - BOAT.halfWide);

    // The bridge's shadow lies beside it, away from the sun, as far as its deck is high.
    if (this.bridge && towards.y > 0.05) {
      const throwBy = (this.data.bridgeDeck - RIVER.level) / towards.y;
      const [ax, az, bx, bz] = this.bridge;
      this.uniforms.uShade.value[2].set(ax - towards.x * throwBy, az - towards.z * throwBy, bx - towards.x * throwBy, bz - towards.z * throwBy);
      this.uniforms.uShadeSize.value[2].set(this.data.bridgeWide * 0.9, 0.42);
    }
  },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    mesh?.geometry.dispose();
    this.material.dispose();
    this.ripples.dispose();
    this.plain.dispose();
    this.sky?.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* --------------------------------------------------------------- ground -- */

/** How much of each kind of ground is at x, z: sand, bare earth, and the shade of whatever stands there. */
function groundMix(x, z, plan) {
  const into = intoWater(x, z);
  let sand = into > 0 ? 1 : 1 - Math.min(1, Math.max(0, (-into - 0.9) / 2.6));
  if (shoalRise(x, z) > 0.4) sand = 1;
  let worn = 0;
  for (const [wx, wz, wide] of plan.worn) worn = Math.max(worn, Math.exp(-(((x - wx) ** 2 + (z - wz) ** 2) / (wide * wide * 0.45))));
  let shade = 0;
  for (const [sx, sz, wide, dark] of plan.shade) shade = Math.max(shade, dark * Math.exp(-(((x - sx) ** 2 + (z - sz) ** 2) / (wide * wide * 0.3))));
  return [sand, worn, shade];
}

/** The ground as one sheet: far bank, river bed, near bank, and the sand bar laid over the bed. */
function groundGeometry(plan) {
  const xs = strips(SHEET.reach);
  const position = [], normal = [], uv = [], mix = [], index = [];
  const TILE = 2.4;

  const corner = (x, z, shoal) => {
    const y = groundHeight(x, z, { shoal });
    // Which way the ground faces, from the land's own shape and not from the
    // sheet's corners: a slope lit by its true lean shows no facets.
    const e = 0.25;
    const dx = groundHeight(x + e, z, { shoal }) - groundHeight(x - e, z, { shoal });
    const dz = groundHeight(x, z + e, { shoal }) - groundHeight(x, z - e, { shoal });
    const n = new THREE.Vector3(-dx, 2 * e, -dz).normalize();
    position.push(x, y, z);
    normal.push(n.x, n.y, n.z);
    uv.push(x / TILE, z / TILE);
    const [sand, worn, shade] = groundMix(x, z, plan);
    // Where the river has cut the bank the earth shows: nothing grows on a face that steep.
    const steep = Math.min(1, Math.max(0, (1 - n.y - 0.035) / 0.07));
    mix.push(sand, Math.max(worn, steep * 0.9), shade);
  };

  // Rows run along the river and follow its edges, so the water's edge is
  // always a row of corners and never cuts across a square.
  const rows = [
    ...[...SHEET.upFar].reverse().map((d) => (x) => farShore(x) - d),
    ...SHEET.down.map((s) => (x) => farShore(x) + s),
    (x) => (farShore(x) + nearShore(x)) / 2,
    ...[...SHEET.down].reverse().map((s) => (x) => nearShore(x) - s),
    ...SHEET.upNear.map((d) => (x) => nearShore(x) + d),
  ];
  for (const row of rows) for (const x of xs) corner(x, row(x), false);
  const wide = xs.length;
  for (let j = 0; j < rows.length - 1; j += 1) {
    for (let i = 0; i < wide - 1; i += 1) {
      const a = j * wide + i, b = a + 1, c = a + wide, d = c + 1;
      index.push(a, c, b, b, c, d);
    }
  }

  // The sand bar: a round of ground of its own, laid where it stands.
  const start = position.length / 3;
  const [cx, cz] = RIVER.shoal[0];
  const mx = (cx + RIVER.shoal[1][0]) / 2 - 0.4, mz = (cz + RIVER.shoal[1][1]) / 2;
  const SPOKES = SHEET.spokes, HOOPS = SHEET.hoops;
  corner(mx, mz, true);
  for (let h = 1; h <= HOOPS; h += 1) {
    for (let s = 0; s < SPOKES; s += 1) {
      const a = (s / SPOKES) * Math.PI * 2, r = h / HOOPS;
      corner(mx + Math.cos(a) * r * 9.2, mz + Math.sin(a) * r * 3.9, true);
    }
  }
  for (let s = 0; s < SPOKES; s += 1) index.push(start, start + 1 + ((s + 1) % SPOKES), start + 1 + s);
  for (let h = 0; h < HOOPS - 1; h += 1) {
    for (let s = 0; s < SPOKES; s += 1) {
      const a = start + 1 + h * SPOKES + s, b = start + 1 + h * SPOKES + ((s + 1) % SPOKES);
      index.push(a, b, a + SPOKES, b, b + SPOKES, a + SPOKES);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('aMix', new THREE.Float32BufferAttribute(mix, 3));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return geometry;
}

AFRAME.registerComponent('riverbanks', {
  schema: {
    /** The far, pale line of country that closes the view all round. */
    hills: { type: 'color', default: '#a9b4bd' },
  },

  init() {
    const plan = riverPlan();
    const renderer = this.el.sceneEl.renderer;
    const sharp = Math.min(8, renderer?.capabilities.getMaxAnisotropy() ?? 1);
    this.textures = [];
    const picture = (name, colour) => {
      const texture = loader.load(TEXTURES + name);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      if (colour) texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = sharp;
      this.textures.push(texture);
      return texture;
    };
    const earth = picture('earth_color.jpg', true);
    const sand = picture('sand_color.jpg', true);

    this.material = new THREE.MeshStandardMaterial({
      map: picture('grass_color.jpg', true),
      normalMap: picture('earth_normal.jpg', false),
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 1,
      metalness: 0,
    });
    // Three kinds of ground on one sheet: meadow, bare earth where feet have
    // worn it, and sand by the water. Which is where comes from the plan, as
    // three numbers at every corner; a slow unevenness is laid over them here
    // so no edge between two kinds is a ruled line.
    this.material.onBeforeCompile = (shader) => {
      shader.uniforms.tEarth = { value: earth };
      shader.uniforms.tSand = { value: sand };
      shader.uniforms.uLevel = { value: RIVER.level };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aMix;\nvarying vec3 vMix;\nvarying vec3 vLand;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMix = aMix;\nvLand = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', /* glsl */ `#include <common>
          uniform sampler2D tEarth;
          uniform sampler2D tSand;
          uniform float uLevel;
          varying vec3 vMix;
          varying vec3 vLand;
          float gnoise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
            float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
            float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
            float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
            return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
          }`)
        .replace('#include <map_fragment>', /* glsl */ `
          // The same pictures looked up twice, the second time turned and
          // at another size, so no square of ground repeats (see pbr-ground).
          vec2 uvA = vMapUv;
          vec2 uvB = mat2(0.5, -0.866, 0.866, 0.5) * vMapUv * 0.37 + 0.37;
          float slow = gnoise(vLand.xz * 0.09);
          float patchy = gnoise(vLand.xz * 0.31 + 7.3) * 0.65 + gnoise(vLand.xz * 1.3 + 2.1) * 0.35;

          vec3 lawn = mix(texture2D(map, uvA).rgb, texture2D(map, uvB).rgb, smoothstep(0.3, 0.7, slow));
          vec3 earth = texture2D(tEarth, uvB * 1.9).rgb;
          vec3 sand = texture2D(tSand, uvA * 0.45).rgb;

          // A meadow nobody mows: rough ground with grass through it, greener
          // in some places and drier in others, and mottled close to, as
          // ground is where grass grows in tussocks.
          vec3 ground = mix(earth * vec3(0.44, 0.52, 0.36), lawn * vec3(0.72, 0.78, 0.5), 0.35 + 0.45 * smoothstep(0.3, 0.75, patchy));
          ground *= mix(vec3(1.18, 1.08, 0.78), vec3(0.78, 0.94, 0.8), smoothstep(0.25, 0.8, slow));
          ground *= 0.8 + 0.4 * gnoise(vLand.xz * 3.1 + 11.0);

          float worn = smoothstep(0.42, 0.72, vMix.y + (patchy - 0.5) * 0.5);
          vec3 dirt = mix(earth, sand, 0.6) * vec3(0.98, 0.84, 0.66);
          float sandy = smoothstep(0.3, 0.72, vMix.x + (patchy - 0.5) * 0.55);
          vec3 colour = mix(mix(ground, dirt, worn * 0.85), sand * vec3(1.0, 0.93, 0.78), sandy);

          // Wet where the river laps it, and under the water: darker, and shining a little.
          float riverWet = 1.0 - smoothstep(uLevel + 0.015, uLevel + 0.2 + 0.08 * patchy, vLand.y);
          colour *= mix(1.0, 0.56, riverWet);
          colour *= 1.0 - vMix.z * (0.75 + 0.5 * patchy);
          diffuseColor.rgb *= colour;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.55, riverWet * 0.8);');
    };

    const ground = new THREE.Mesh(groundGeometry(plan), this.material);
    ground.userData.castShadow = false;
    ground.frustumCulled = false;

    // Beyond the last of the ground, a pale line of far country: low, uneven,
    // the colour of the haze. Without it the land would end in a ruled edge
    // against the sky.
    const random = seeded(19);
    const AROUND = SHEET.hills, AWAY = 235;
    const tops = [];
    let tall = 9;
    for (let i = 0; i < AROUND; i += 1) {
      tall = Math.min(13, Math.max(8, tall + (random() - 0.5) * 1.2));
      tops.push(tall + 3 * Math.sin((i / AROUND) * Math.PI * 6 + 1) ** 2);
    }
    const at = [], faces = [];
    for (let i = 0; i <= AROUND; i += 1) {
      const a = (i / AROUND) * Math.PI * 2;
      const x = Math.sin(a) * AWAY, z = -12 - Math.cos(a) * AWAY;
      at.push(x, -3, z, x, tops[i % AROUND], z);
      if (i) { const p = i * 2; faces.push(p - 2, p, p - 1, p - 1, p, p + 1); }
    }
    const far = new THREE.BufferGeometry();
    far.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    far.setIndex(faces);
    this.hills = new THREE.Mesh(far, new THREE.MeshBasicMaterial({ color: this.data.hills, fog: false, toneMapped: false, side: THREE.DoubleSide }));
    this.hills.userData.castShadow = false;
    this.hills.userData.receiveShadow = false;
    this.hills.frustumCulled = false;

    // In front of the hills, the far woods: one dark uneven band round the
    // edge of the ground, behind the last real tree. It takes the haze like
    // everything else, so it stands pale and blue behind the village.
    const edge = [];
    for (let x = -148; x <= 148; x += SHEET.woodStep) edge.push([x, farShore(x) - 96]);
    for (let z = farShore(148) - 96; z <= nearShore(148) + 61; z += SHEET.woodStep) edge.push([148, z]);
    for (let x = 148; x >= -148; x -= SHEET.woodStep) edge.push([x, nearShore(x) + 61]);
    for (let z = nearShore(-148) + 61; z >= farShore(-148) - 96; z -= SHEET.woodStep) edge.push([-148, z]);
    const band = [], tint = [], bandFaces = [];
    const low = new THREE.Color('#26331f'), high = new THREE.Color('#3f5230');
    edge.forEach(([x, z], i) => {
      // Crowns, not a wall: rounded tops of different heights, shoulder to shoulder.
      const crown = 1.6 * Math.sin(i * 0.19) + 1.1 * Math.sin(i * 0.47 + 1) + 0.7 * Math.sin(i * 1.13 + 2) + random() * 0.5;
      const foot = intoWater(x, z) > 0 ? RIVER.level : groundHeight(x, z);
      band.push(x, foot - 1, z, x, foot + 9.5 + crown, z);
      tint.push(low.r, low.g, low.b, high.r, high.g, high.b);
      const p = i * 2, q = ((i + 1) % edge.length) * 2;
      bandFaces.push(p, q, p + 1, p + 1, q, q + 1);
    });
    const wood = new THREE.BufferGeometry();
    wood.setAttribute('position', new THREE.Float32BufferAttribute(band, 3));
    wood.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    wood.setIndex(bandFaces);
    const woods = new THREE.Mesh(wood, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    woods.userData.castShadow = false;
    woods.userData.receiveShadow = false;
    woods.frustumCulled = false;

    const group = new THREE.Group();
    group.add(ground, woods, this.hills);
    this.el.setObject3D('mesh', group);
  },

  remove() {
    const group = this.el.getObject3D('mesh');
    group?.traverse((part) => { if (part.isMesh) { part.geometry.dispose(); part.material.dispose(); } });
    for (const texture of this.textures) texture.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------ what grows there -- */

/** Paint on a small canvas and hand back a picture the graphics chip can use. */
function painted(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** A tuft of meadow grass: olive and straw, darker at the root. */
function tuftPicture() {
  return painted(128, 128, (ctx, W, H) => {
    const random = seeded(11);
    for (let i = 0; i < 90; i += 1) {
      const x0 = W * (0.1 + random() * 0.8);
      const lean = (random() - 0.5) * W * 0.6;
      const top = H * (0.04 + random() * 0.45);
      const w = 1.6 + random() * 2.6;
      const g = 112 + Math.floor(random() * 52), r = g - 24 + Math.floor(random() * 34), b = 34 + Math.floor(random() * 22);
      const shade = ctx.createLinearGradient(0, H, 0, top);
      shade.addColorStop(0, `rgb(${Math.floor(r * 0.42)},${Math.floor(g * 0.45)},${Math.floor(b * 0.5)})`);
      shade.addColorStop(0.55, `rgb(${r},${g},${b})`);
      shade.addColorStop(1, `rgb(${Math.min(255, r + 46)},${Math.min(255, g + 34)},${b + 24})`);
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(x0 - w, H);
      ctx.quadraticCurveTo(x0 + lean * 0.4, H * 0.55, x0 + lean, top);
      ctx.quadraticCurveTo(x0 + lean * 0.4 + w * 0.6, H * 0.55, x0 + w, H);
      ctx.fill();
    }
  });
}

/** A stand of reeds: tall straight stems, a few bent blades, and the brown heads that make a reed a reed. */
function reedPicture() {
  return painted(128, 256, (ctx, W, H) => {
    const random = seeded(23);
    for (let i = 0; i < 34; i += 1) {
      const x0 = W * (0.12 + random() * 0.76);
      const lean = (random() - 0.5) * W * 0.34;
      const top = H * (0.03 + random() * 0.3);
      const w = 1.4 + random() * 1.8;
      const g = 100 + Math.floor(random() * 36), r = g - 26 + Math.floor(random() * 34), b = 38 + Math.floor(random() * 18);
      const shade = ctx.createLinearGradient(0, H, 0, top);
      shade.addColorStop(0, `rgb(${Math.floor(r * 0.4)},${Math.floor(g * 0.42)},${Math.floor(b * 0.5)})`);
      shade.addColorStop(0.4, `rgb(${r},${g},${b})`);
      shade.addColorStop(1, `rgb(${Math.min(255, r + 40)},${Math.min(255, g + 26)},${b + 18})`);
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(x0 - w, H);
      ctx.quadraticCurveTo(x0 + lean * 0.3, H * 0.5, x0 + lean, top);
      ctx.quadraticCurveTo(x0 + lean * 0.3 + w, H * 0.5, x0 + w, H);
      ctx.fill();
      if (i % 4 === 0) {
        // The head: a brown cigar a little below the tip of a straight stem.
        ctx.fillStyle = `rgb(${88 + Math.floor(random() * 20)},${56 + Math.floor(random() * 12)},30)`;
        ctx.beginPath();
        ctx.ellipse(x0 + lean * 0.86, top + H * 0.1, 3.1, H * 0.062, lean / H, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

/** Kans grass: a fountain of long blades with white plumes over them, taller than a child. */
function kansPicture() {
  return painted(128, 256, (ctx, W, H) => {
    const random = seeded(31);
    for (let i = 0; i < 70; i += 1) {
      const x0 = W * (0.3 + random() * 0.4);
      const lean = (random() - 0.5) * W * 0.95;
      const top = H * (0.3 + random() * 0.4);
      const w = 1.2 + random() * 1.6;
      const g = 118 + Math.floor(random() * 44), r = g - 20 + Math.floor(random() * 36), b = 44 + Math.floor(random() * 24);
      const shade = ctx.createLinearGradient(0, H, 0, top);
      shade.addColorStop(0, `rgb(${Math.floor(r * 0.4)},${Math.floor(g * 0.42)},${Math.floor(b * 0.5)})`);
      shade.addColorStop(0.5, `rgb(${r},${g},${b})`);
      shade.addColorStop(1, `rgb(${Math.min(255, r + 50)},${Math.min(255, g + 36)},${b + 30})`);
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(x0 - w, H);
      ctx.quadraticCurveTo(x0 + lean * 0.25, H * 0.6, x0 + lean, top);
      ctx.quadraticCurveTo(x0 + lean * 0.25 + w, H * 0.6, x0 + w, H);
      ctx.fill();
    }
    // The plumes: soft, cream-white, each on a thin stalk that stands clear of the blades.
    for (let i = 0; i < 9; i += 1) {
      const x0 = W * (0.36 + random() * 0.28);
      const lean = (random() - 0.5) * W * 0.6;
      const top = H * (0.03 + random() * 0.14);
      ctx.strokeStyle = 'rgb(150,150,96)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x0, H);
      ctx.quadraticCurveTo(x0 + lean * 0.3, H * 0.5, x0 + lean, top + H * 0.14);
      ctx.stroke();
      const plume = ctx.createLinearGradient(0, top, 0, top + H * 0.2);
      plume.addColorStop(0, 'rgba(232,226,204,1)');
      plume.addColorStop(1, 'rgba(190,182,150,1)');
      ctx.fillStyle = plume;
      ctx.beginPath();
      ctx.ellipse(x0 + lean * 1.04, top + H * 0.09, 2.3 + random() * 1.2, H * 0.085, (lean / H) * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** A bush: a round mass of small leaves, dark inside and lit on top. */
function shrubPicture() {
  return painted(128, 128, (ctx, W, H) => {
    const random = seeded(47);
    for (let i = 0; i < 520; i += 1) {
      // Thrown into a dome: wide at the foot, round over the top.
      const a = random() * Math.PI, r = Math.sqrt(random());
      const x = W * 0.5 + Math.cos(a) * r * W * 0.46, y = H * 0.98 - Math.sin(a) * r * H * 0.9;
      const lit = 1 - y / H;
      const g = 58 + Math.floor(lit * 78 + random() * 34), red = Math.floor(g * (0.52 + random() * 0.22)), b = Math.floor(g * 0.3);
      ctx.fillStyle = `rgb(${red},${g},${b})`;
      ctx.beginPath();
      ctx.ellipse(x, y, 3 + random() * 3.5, 1.8 + random() * 2, random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** A lily pad from above: a round leaf with a slit, veins running out from the stalk. */
function padPicture() {
  return painted(128, 128, (ctx, W) => {
    const c = W / 2;
    const leaf = ctx.createRadialGradient(c, c, 4, c, c, c);
    leaf.addColorStop(0, '#6f8a3c');
    leaf.addColorStop(0.7, '#4c6c2b');
    leaf.addColorStop(1, '#34501f');
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, c - 3, 0.16, Math.PI * 2 - 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(170,190,110,0.4)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 13; i += 1) {
      const a = 0.3 + (i / 12) * (Math.PI * 2 - 0.6);
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.lineTo(c + Math.cos(a) * (c - 6), c + Math.sin(a) * (c - 6));
      ctx.stroke();
    }
  });
}

/** Cards crossed on one stalk, a metre tall and wide, all facing the sky so they take the ground's light. */
function crossed(cards) {
  const position = [], uv = [], normal = [], index = [];
  for (let i = 0; i < cards; i += 1) {
    const a = (i * Math.PI) / cards, cx = Math.cos(a) * 0.5, cz = Math.sin(a) * 0.5;
    const at = position.length / 3;
    position.push(-cx, 0, -cz, cx, 0, cz, -cx, 1, -cz, cx, 1, cz);
    uv.push(0, 0, 1, 0, 0, 1, 1, 1);
    // Lit like the ground it grows from. A card lit by its own face goes
    // black whenever it happens to stand edge-on to the sun.
    normal.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    index.push(at, at + 1, at + 2, at + 2, at + 1, at + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  return geometry;
}

/** One shape drawn in many places: where, how big, which way round, what colour. */
function many(geometry, material, spots) {
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  const at = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const whole = new THREE.Matrix4();
  spots.forEach(({ x, y, z, wide, tall, turned, colour }, i) => {
    at.set(x, y, z);
    turn.setFromAxisAngle(up, turned);
    size.set(wide, tall, wide);
    mesh.setMatrixAt(i, whole.compose(at, turn, size));
    if (colour) mesh.setColorAt(i, colour);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.userData.castShadow = false;
  return mesh;
}

/** Several lumps of geometry made one, each with its own colour and its own place. */
function lumped(parts) {
  const position = [], normal = [], colour = [];
  for (const { geometry, matrix, color } of parts) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (matrix) g.applyMatrix4(matrix);
    // A round thing keeps the lean it came with; a flat thing made of bare corners is given one.
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const p = g.getAttribute('position'), n = g.getAttribute('normal');
    const tint = g.getAttribute('color');
    for (let i = 0; i < p.count; i += 1) {
      position.push(p.getX(i), p.getY(i), p.getZ(i));
      normal.push(n.getX(i), n.getY(i), n.getZ(i));
      if (tint) colour.push(tint.getX(i), tint.getY(i), tint.getZ(i));
      else colour.push(color.r, color.g, color.b);
    }
    if (g !== geometry) g.dispose();
    geometry.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  out.computeBoundingSphere();
  return out;
}

/** A stone: a ball pushed out of round, the same stone for the same seed. Smooth, not faceted. */
function stone(random, detail = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position');
  const push = [random() * 9, random() * 9, random() * 9];
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + 0.2 * Math.sin(x * 2.3 + push[0]) * Math.cos(z * 2.1 + push[1]) + 0.12 * Math.sin(y * 3.7 + push[2]);
    p.setXYZ(i, x * k, y * k * 0.62, z * k);
  }
  // Corners that sit in the same place must still be one corner, or the
  // stone is lit as twenty flat faces.
  const merged = weld(g);
  g.dispose();
  return merged;
}

/** Give corners that share a place one shared lean, so a ball is lit as a ball. */
function weld(geometry) {
  const p = geometry.getAttribute('position');
  const seen = new Map();
  const position = [], index = [];
  for (let i = 0; i < p.count; i += 1) {
    const key = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    if (!seen.has(key)) { seen.set(key, position.length / 3); position.push(p.getX(i), p.getY(i), p.getZ(i)); }
    index.push(seen.get(key));
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  out.setIndex(index);
  out.computeVertexNormals();
  const smooth = out.toNonIndexed();
  out.dispose();
  return smooth;
}

/** A lotus: two rings of pink petals cupped round a yellow heart, standing a little off the water. */
function lotus(x, y, z, size, turned) {
  const parts = [];
  const petal = (ring, i, count) => {
    const g = new THREE.BufferGeometry();
    // A petal is a pointed leaf, folded a little along its middle.
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0, 0, -0.16, 0.05, 0.42, 0, 0, 0.5,
      0, 0, 0, 0, 0, 0.5, 0.16, 0.05, 0.42,
      -0.16, 0.05, 0.42, 0, 0.02, 0.95, 0, 0, 0.5,
      0, 0, 0.5, 0, 0.02, 0.95, 0.16, 0.05, 0.42,
    ], 3));
    const pale = new THREE.Color(ring ? '#f7c9da' : '#f2a3c2'), deep = new THREE.Color(ring ? '#f08fb6' : '#e0689c');
    const tint = [];
    for (let v = 0; v < 12; v += 1) { const c = [2, 7, 10].includes(v) ? pale : v % 3 === 0 && v < 6 ? deep : pale.clone().lerp(deep, 0.4); tint.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    const lift = ring ? 1.05 : 0.55;
    const matrix = new THREE.Matrix4().makeRotationY(turned + (i / count) * Math.PI * 2 + ring * 0.4)
      .multiply(new THREE.Matrix4().makeRotationX(-lift));
    matrix.premultiply(new THREE.Matrix4().makeScale(size, size, size)).setPosition(x, y, z);
    parts.push({ geometry: g, matrix });
  };
  for (let i = 0; i < 8; i += 1) petal(0, i, 8);
  for (let i = 0; i < 6; i += 1) petal(1, i, 6);
  parts.push({
    geometry: new THREE.SphereGeometry(0.13 * size, 6, 4),
    matrix: new THREE.Matrix4().makeTranslation(x, y + 0.09 * size, z),
    color: new THREE.Color('#e9c23c'),
  });
  return parts;
}

AFRAME.registerComponent('riverside', {
  schema: {
    /** How tall the meadow's tufts stand, and the reeds. */
    grass: { type: 'number', default: 0.5 },
    reeds: { type: 'number', default: 1.7 },
  },

  init() {
    const plan = riverPlan();
    const random = seeded(404);
    const group = new THREE.Group();
    this.owned = [];
    const keep = (thing) => { this.owned.push(thing); return thing; };

    // Grass: one batch for each bank, so the bank behind the child's back is skipped.
    const tuft = keep(new THREE.MeshStandardMaterial({ map: keep(tuftPicture()), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, metalness: 0 }));
    const twoCards = keep(crossed(2));
    for (const list of [plan.tufts.far, plan.tufts.near]) {
      group.add(many(twoCards, tuft, list.map(([x, z, size, turned]) => ({
        x, y: groundHeight(x, z) - 0.03, z, turned,
        wide: this.data.grass * size * 1.5, tall: this.data.grass * size * 1.15,
        colour: new THREE.Color().setHSL(0.15 + random() * 0.08, 0.24 + random() * 0.2, 0.36 + random() * 0.2),
      }))));
    }

    // Kans grass in clumps, and bushes: each one batch.
    const threeCardsTall = keep(crossed(3));
    const kans = keep(new THREE.MeshStandardMaterial({ map: keep(kansPicture()), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1, metalness: 0 }));
    group.add(many(threeCardsTall, kans, plan.kans.map(([x, z, size, turned]) => ({
      x, y: groundHeight(x, z) - 0.05, z, turned, wide: 1.5 * size, tall: 2.3 * size,
      colour: new THREE.Color().setHSL(0.14 + random() * 0.05, 0.14 + random() * 0.14, 0.5 + random() * 0.16),
    }))));
    const shrub = keep(new THREE.MeshStandardMaterial({ map: keep(shrubPicture()), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, metalness: 0 }));
    group.add(many(threeCardsTall, shrub, plan.shrubs.map(([x, z, size, turned]) => ({
      x, y: groundHeight(x, z) - 0.08, z, turned, wide: 1.9 * size, tall: 1.25 * size,
      colour: new THREE.Color().setHSL(0.2 + random() * 0.09, 0.3 + random() * 0.2, 0.3 + random() * 0.2),
    }))));

    // Reeds: standing in the shallows and on the wet sand, and round the sand bar.
    const reed = keep(new THREE.MeshStandardMaterial({ map: keep(reedPicture()), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, metalness: 0 }));
    const threeCards = keep(crossed(3));
    const [bar, spit] = RIVER.shoal;
    const onBar = [];
    for (let i = 0; i < 26; i += 1) {
      const [cx, cz, long, wide] = i % 3 ? bar : spit;
      const a = random() * Math.PI * 2, r = 0.25 + random() * 0.55;
      // Thick at the upstream end of the bar, open at the other, where the egrets stand.
      const x = cx + Math.cos(a) * long * r * 0.8 + (i % 3 ? 1.6 : -0.3), z = cz + Math.sin(a) * wide * r * 0.7 - 0.2;
      if (groundHeight(x, z) < RIVER.level - 0.25) continue;
      onBar.push([x, z, 0.75 + random() * 0.5, random() * Math.PI]);
    }
    group.add(many(threeCards, reed, [...plan.reeds, ...onBar].map(([x, z, size, turned]) => ({
      x, y: Math.max(groundHeight(x, z), RIVER.level - 0.45) - 0.05, z, turned,
      wide: this.data.reeds * size * 0.5, tall: this.data.reeds * size,
      colour: new THREE.Color().setHSL(0.15 + random() * 0.07, 0.2 + random() * 0.15, 0.44 + random() * 0.16),
    }))));

    // Lily pads, lying on the water.
    const pad = keep(new THREE.MeshStandardMaterial({ map: keep(padPicture()), alphaTest: 0.5, roughness: 0.7, metalness: 0, side: THREE.DoubleSide }));
    const leaf = keep(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2));
    group.add(many(leaf, pad, plan.pads.map(([x, z, size, turned], i) => ({
      x, y: RIVER.level + 0.006 + (i % 5) * 0.0015, z, turned, wide: size, tall: 1,
      // Each a little yellower or bluer than the next, and none of them bright.
      colour: new THREE.Color().setHSL(0.19 + random() * 0.08, 0.22 + random() * 0.16, 0.4 + random() * 0.16),
    }))));

    // Stones along the lip of each bank and on the sand bar, and the lotus
    // flowers among the pads: all one lump.
    const parts = [];
    const stones = [
      [-2.6, nearShore(-2.6) - 0.4, 0.42], [-3.3, nearShore(-3.3) + 0.2, 0.26], [3.1, nearShore(3.1) - 0.2, 0.34], [3.9, nearShore(3.9) + 0.5, 0.5],
      [-11, nearShore(-11) + 0.2, 0.55], [9.3, nearShore(9.3) - 0.5, 0.3], [15, nearShore(15) + 0.3, 0.6],
      [-4.6, farShore(-4.6) + 0.3, 0.5], [-5.6, farShore(-5.6) - 0.3, 0.32], [10.8, farShore(10.8) + 0.4, 0.55], [11.7, farShore(11.7) - 0.2, 0.3],
      [16.5, farShore(16.5) + 0.2, 0.62], [-13, farShore(-13) + 0.5, 0.4], [-20, farShore(-20) + 0.2, 0.7], [24, farShore(24) + 0.3, 0.5],
      [bar[0] + 3.4, bar[1] + 0.5, 0.36], [bar[0] + 2.6, bar[1] - 0.6, 0.22], [spit[0] - 1.4, spit[1] + 0.3, 0.3], [bar[0] - 0.5, bar[1] + 1.1, 0.2],
      // And two that break the water out in the stream, where the current parts round them.
      [-6.4, -8.2, 0.55], [-7.3, -8.9, 0.3],
    ];
    for (const [x, z, size] of stones) {
      const grey = 0.33 + random() * 0.14;
      parts.push({
        geometry: stone(random),
        matrix: new THREE.Matrix4().compose(
          new THREE.Vector3(x, Math.max(groundHeight(x, z), RIVER.level - 0.2) + size * 0.12, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * 0.3, random() * 6.3, random() * 0.3)),
          new THREE.Vector3(size, size * (0.7 + random() * 0.4), size * (0.8 + random() * 0.4))
        ),
        color: new THREE.Color().setRGB(grey * 1.05, grey, grey * 0.88, THREE.SRGBColorSpace),
      });
    }
    const flowers = [3, 11, 19, 34, 41, 52, 60, 77].map((i) => plan.pads[i]).filter(Boolean);
    flowers.forEach(([x, z, size], i) => parts.push(...lotus(x + size * 0.9, RIVER.level + 0.03, z + size * 0.5, 0.13 + (i % 3) * 0.022, i * 1.3)));
    const lump = new THREE.Mesh(keep(lumped(parts)), keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide })));
    group.add(lump);

    this.el.setObject3D('mesh', group);
  },

  remove() {
    for (const thing of this.owned) thing.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- ghat -- */

/** A box of stone with the paving picture laid over it at one size, whatever the box's own size. */
function slab(x0, x1, y0, y1, z0, z1, parts, tone = 1) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  parts.push({ geometry: g, tone });
}

AFRAME.registerComponent('ghat', {
  schema: {
    stone: { type: 'color', default: '#b9a48a' },
  },

  init() {
    const { ghat, banyan, level } = RIVER;
    const parts = [];

    // The landing at the head of the steps, and the steps down into the water.
    slab(ghat.x0 - 0.5, ghat.x1 + 0.5, ghat.top - 1.6, ghat.top + 0.02, ghat.front - 2.4, ghat.front, parts);
    for (let i = 0; i < ghat.steps; i += 1) {
      const top = ghat.top - (i + 1) * ghat.rise;
      slab(ghat.x0, ghat.x1, top - 1.2, top, ghat.front + i * ghat.tread - 0.02, ghat.front + (i + 1) * ghat.tread, parts, i % 2 ? 0.94 : 1);
    }
    // A low wall down each side of the steps: it is what a ghat has, and it
    // hides where the steps' ends meet the bank.
    for (const x of [ghat.x0 - 0.5, ghat.x1]) {
      for (let i = 0; i < 4; i += 1) {
        const from = ghat.front + (i * ghat.steps * ghat.tread) / 4, to = ghat.front + ((i + 1) * ghat.steps * ghat.tread) / 4;
        const top = ghat.top + 0.5 - (i + 1) * ((ghat.steps * ghat.rise) / 4) * 0.92;
        slab(x, x + 0.5, level - 1.3, top, from - 0.02, to, parts, 0.9);
      }
    }
    // Two posts at the water to tie a boat to.
    for (const x of [ghat.x0 + 2.2, ghat.x1 - 1.4]) {
      const post = new THREE.CylinderGeometry(0.07, 0.09, 1.5, 7);
      post.translate(x, level + 0.35, ghat.front + ghat.steps * ghat.tread + 0.25);
      parts.push({ geometry: post, tone: 0.42, wood: true });
    }
    // The seat round the banyan: a round of stone, knee high.
    const seat = new THREE.CylinderGeometry(banyan.seat, banyan.seat + 0.12, 0.62, 22);
    const under = groundHeight(banyan.x, banyan.z);
    seat.translate(banyan.x, under + 0.2, banyan.z);
    parts.push({ geometry: seat, tone: 0.97 });

    // One lump. The paving picture is laid by where each corner is in the
    // land, not by the box it belongs to, so a long step and a short post
    // show stones of the same size.
    const position = [], normal = [], uv = [], colour = [];
    const base = new THREE.Color(this.data.stone);
    for (const { geometry, tone, wood } of parts) {
      const g = geometry.toNonIndexed();
      const p = g.getAttribute('position'), n = g.getAttribute('normal');
      for (let i = 0; i < p.count; i += 1) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        position.push(x, y, z);
        normal.push(n.getX(i), n.getY(i), n.getZ(i));
        const up = Math.abs(n.getY(i)) > 0.5, side = Math.abs(n.getX(i)) > 0.5;
        uv.push((side ? z : x) / 1.7, (up ? z : y) / 1.7);
        // Green and dark where the river wets it.
        const wet = 1 - Math.min(1, Math.max(0, (y - level - 0.02) / 0.3));
        const k = tone * (1 - 0.42 * wet);
        if (wood) colour.push(0.2 * k, 0.13 * k, 0.07 * k);
        else colour.push(base.r * k * (1 - 0.1 * wet), base.g * k, base.b * k * (1 - 0.18 * wet));
      }
      g.dispose();
      geometry.dispose();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));

    this.textures = ['paving_color.jpg', 'paving_normal.jpg'].map((name, i) => {
      const texture = loader.load(TEXTURES + name);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      if (!i) texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      return texture;
    });
    this.material = new THREE.MeshStandardMaterial({
      map: this.textures[0], normalMap: this.textures[1], vertexColors: true, roughness: 0.9, metalness: 0,
    });
    this.el.setObject3D('mesh', new THREE.Mesh(geometry, this.material));
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.material.dispose();
    for (const texture of this.textures) texture.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------- the boat -- */

/**
 * The wooden boat, as it is used on this river.
 *
 * The model is a rowing boat, and it comes with its oars set in their locks:
 * blades in the water, handles crossed high over the middle bench. That is
 * where the child sits, and from there two grey spars as thick as an arm ran
 * up past either cheek. This boat is not rowed. It is poled across by the man
 * in its bow (builders/riverman.js), so the oars are taken out.
 *
 * The oars are found by what they are, not by a list of corners: each is a
 * piece of the model joined to nothing else, and the only pieces that reach
 * out past the side of the hull.
 */
AFRAME.registerComponent('riverboat', {
  init() {
    this.onLoad = () => this.fit();
    this.el.addEventListener('model-loaded', this.onLoad);
    this.el.setAttribute('gltf-model', 'assets/models/realboat.glb');
  },

  fit() {
    const boat = this.el.getObject3D('mesh');
    if (!boat) return;
    boat.updateWorldMatrix(true, true);
    const toBoat = new THREE.Matrix4().copy(this.el.object3D.matrixWorld).invert();
    /** Anything this far out from the keel is not hull (in the model's own metres; the hull is 0.85 at its widest). */
    const OUTSIDE = 1.25;

    boat.traverse((mesh) => {
      if (!mesh.isMesh || !mesh.geometry.index) return;
      const p = mesh.geometry.getAttribute('position'), index = mesh.geometry.index.array;
      const within = new THREE.Matrix4().multiplyMatrices(toBoat, mesh.matrixWorld);
      // Corners in the same place are one corner, whatever the model's seams say.
      const corner = new Map(), piece = [], of = new Int32Array(p.count), reach = new Float32Array(p.count);
      const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i += 1) {
        v.fromBufferAttribute(p, i).applyMatrix4(within);
        const key = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
        if (!corner.has(key)) { corner.set(key, piece.length); piece.push(piece.length); }
        of[i] = corner.get(key);
        reach[i] = Math.abs(v.x);
      }
      const whole = (a) => { while (piece[a] !== a) { piece[a] = piece[piece[a]]; a = piece[a]; } return a; };
      for (let t = 0; t < index.length; t += 3) {
        const a = whole(of[index[t]]);
        piece[whole(of[index[t + 1]])] = a;
        piece[whole(of[index[t + 2]])] = a;
      }
      const oars = new Set();
      for (let i = 0; i < p.count; i += 1) if (reach[i] > OUTSIDE) oars.add(whole(of[i]));
      if (!oars.size) return;
      const kept = [];
      for (let t = 0; t < index.length; t += 3) if (!oars.has(whole(of[index[t]]))) kept.push(index[t], index[t + 1], index[t + 2]);
      mesh.geometry.setIndex(kept);
    });
  },

  remove() {
    this.el.removeEventListener('model-loaded', this.onLoad);
    this.el.removeAttribute('gltf-model');
  },
});

/* --------------------------------------------------------------- afloat -- */

/**
 * A thing on the water: a boat at its mooring, a bridge standing in the river.
 *
 * Two jobs. The yellow ring that points at a thing lies under it, at its
 * feet; a boat's feet are its keel, a hand under the water, and a bridge's
 * are its piles on the river bed. So this says where the ring goes instead:
 * on the water, at `ring` ("x z" from the thing's own place, in the land's
 * metres), `radius` across.
 *
 * And a boat tied up is never quite still: `rock` is how many degrees it
 * rolls. It rolls by the lesson's clock, so it is the same roll on every
 * headset.
 */
AFRAME.registerComponent('afloat', {
  schema: {
    ring: { type: 'vec2', default: { x: 0, y: 0 } },
    radius: { type: 'number', default: 2.4 },
    rock: { type: 'number', default: 0 },
  },

  init() {
    this.mark = new THREE.Object3D();
    // Hung on the land, not on the thing: the thing may be turned, scaled and rolling.
    this.el.parentNode.object3D.add(this.mark);
    this.clock = 0;
    this.rest = null;
    this.onStep = (event) => { this.clock = event.detail.at; };
    this.el.parentNode.addEventListener('lesson-step', this.onStep);
  },

  highlightAnchor() {
    const scale = this.el.object3D.scale.x || 1;
    return { object3D: this.mark, radius: this.data.radius / scale, thickness: 0.012 };
  },

  tick(_, delta) {
    const thing = this.el.object3D;
    this.mark.position.set(thing.position.x + this.data.ring.x, RIVER.level + 0.03, thing.position.z + this.data.ring.y);
    if (!this.data.rock) return;
    this.clock += Math.min(delta, 100) / 1000;
    this.rest ??= { z: thing.rotation.z, y: thing.position.y };
    thing.rotation.z = this.rest.z + THREE.MathUtils.degToRad(this.data.rock) * Math.sin(this.clock * 0.9);
    thing.position.y = this.rest.y + 0.012 * Math.sin(this.clock * 0.62 + 1);
  },

  remove() {
    this.el.parentNode?.removeEventListener('lesson-step', this.onStep);
    this.mark.removeFromParent();
  },
});

export { painted, many, lumped, weld };
