/**
 * Rain that lands.
 *
 * The first rain here was nine hundred white lines that slid down the sky and
 * went out through the floor. It said "rain" from the eyebrows up, and below
 * that nothing happened at all: no drop ever hit anything. But the landing is
 * the part of rain a child knows best. It is what they hold a hand out for.
 *
 * So every drop near the child has an end as well as a beginning. It falls
 * to one spot, it gets there at one moment, and there and then it breaks:
 *
 *  - **On the ground**, a crown: a little wall of water stands up and opens,
 *    a few beads are thrown out of it and fall back, and a wet ring spreads.
 *  - **On water**, the crown, then the spike that jumps up after it, and
 *    rings that go on widening over the surface for a second and more.
 *  - **On an umbrella or a platform** (`roofs`), it breaks on top of that and
 *    nothing comes through. What lands on an umbrella runs to its rim and
 *    drips off it, and those drips land too.
 *
 * The land answers. The ground goes dark and takes a dull shine as it gets
 * wet, puddles and ponds that are rain-fed fill up (rain-now.js, and
 * `rainfed` in realwater.js), and when the rain has gone it all dries.
 *
 * ## How it is drawn
 *
 * Two batches, whatever the number of drops: one of drops and one of
 * splashes. A drop is four corners and eight numbers (where it will land and
 * when, how far it falls and how fast), and the graphics chip works out where
 * it is from the time. Only when a drop lands is anything done here: it is
 * given its next landing, and a splash is written down for the old one. So
 * the splash is at the place and the moment the drop arrives because both are
 * read from the same eight numbers, not because two timers were made to agree.
 *
 * A far-off drop is a pale streak, as before: nobody can see where it lands.
 *
 * It stops while the teacher has the lesson paused, with the voice. (A rain
 * step begun while paused still gets as far as raining before it holds, or
 * the picture the teacher is talking over would be a grey sky and no rain.)
 */

import { hung, noShadow, seconds, showing, towards } from './rainbow.js';
import { joinRain, leaveRain, letItRain, rainNow } from './rain-now.js';
import { seeded } from './random.js';
import { pondEdge } from './realwater.js';
import { stepSeconds } from './lesson-seconds.js';

/** Where the child sits. */
const SEAT = { x: 0, z: 0 };

/** What a drop can come down on. */
const GROUND = 0, WATER = 1, ROOF = 2;

/** How many splashes can be going on at once. A ring on water is the longest, a second and a half. */
const SPLASHES = 480;

/** Metres a second, every second: what a drip that lets go of a rim falls by. */
const PULL = 9.8;

/* -------------------------------------------------------------------- drops */

const DROP_VERTEX = /* glsl */ `
  /** Where it lands (x y z), and when. */
  attribute vec4 aTo;
  /** How far it falls; metres a second (less than nothing: it lets go of a rim and falls faster and faster); half its width (less than nothing: a far-off streak); its length. */
  attribute vec4 aHow;
  uniform float uTime;
  uniform float uSlant;
  varying vec2 vAt;
  varying float vLong;
  varying float vNear;
  /** Nothing at the height a drop comes from, all of it a metre lower: it is not seen to appear. */
  varying float vCome;

  void main() {
    float left = aTo.w - uTime;
    float drip = step(aHow.y, 0.0);
    float high = left * aHow.y;
    float drawn = 1.0;
    bool gone = left < 0.0 || high > aHow.x;
    if (drip > 0.5) {
      float since = sqrt(2.0 * aHow.x / ${PULL.toFixed(1)}) - left;
      high = aHow.x - ${(PULL / 2).toFixed(2)} * max(since, 0.0) * max(since, 0.0);
      // It hangs from the rim and fattens before it lets go.
      drawn = since < 0.0 ? 0.3 + 0.25 * (since + 0.6) / 0.6 : clamp(0.55 + since * 1.6, 0.0, 1.0);
      gone = left < 0.0 || since < -0.6;
    }
    if (gone) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }

    vec3 lean = vec3(-uSlant * (1.0 - drip), 1.0, 0.0);
    vec3 foot = (modelMatrix * vec4(aTo.xyz, 1.0)).xyz + lean * high;
    vec3 up = normalize(lean);
    vec3 side = normalize(cross(up, cameraPosition - foot));
    float wide = abs(aHow.z);
    float tall = aHow.w * drawn;
    vNear = step(0.0, aHow.z);
    vCome = drip > 0.5 ? 1.0 : smoothstep(0.0, 1.2, aHow.x - high);
    vLong = tall / wide;
    vAt = vec2(position.x, position.y * vLong);
    gl_Position = projectionMatrix * viewMatrix * vec4(foot + side * position.x * wide + up * position.y * tall, 1.0);
  }`;

const DROP_FRAGMENT = /* glsl */ `
  uniform vec3 uColour;
  uniform float uOpacity;
  varying vec2 vAt;
  varying float vLong;
  varying float vNear;
  varying float vCome;

  void main() {
    vec3 colour = uColour;
    float there;
    if (vNear > 0.5) {
      // A drop: a round head, half its width in radius, and a tail that runs to a point.
      float v = vAt.y;
      float wide = v < 1.0 ? sqrt(max(0.0, 1.0 - (1.0 - v) * (1.0 - v))) : pow(max(0.0, 1.0 - (v - 1.0) / max(vLong - 1.0, 0.1)), 1.35);
      float across = abs(vAt.x) / max(wide, 0.001);
      if (across > 1.0) discard;
      // Glass: clear in the middle, darker at the rim, bright underneath, and one white glint.
      colour = mix(vec3(0.8, 0.91, 0.98), vec3(0.26, 0.44, 0.62), smoothstep(0.35, 1.0, across));
      colour += vec3(0.22) * smoothstep(1.0, 0.2, v) * (1.0 - across);
      float glint = 1.0 - smoothstep(0.1, 0.34, length(vec2(vAt.x + 0.3, (v - 1.35) * 0.7)));
      colour = mix(colour, vec3(1.0), glint);
      there = (1.0 - smoothstep(0.86, 1.0, across)) * mix(0.92, 0.1, smoothstep(1.0, vLong * 0.9, v));
    } else {
      // Far off: bright at the bottom, nothing at the top.
      there = uOpacity * (1.0 - vAt.y / vLong) * (1.0 - smoothstep(0.5, 1.0, abs(vAt.x)) * 0.5);
    }
    gl_FragColor = vec4(colour, there * vCome);
    #include <colorspace_fragment>
  }`;

/* ----------------------------------------------------------------- splashes */

const SPLASH_VERTEX = /* glsl */ `
  /** Which part of a splash this corner belongs to (0 ring, 1 crown, 2 bead, 3 spike), and where on it. */
  attribute vec4 aPart;
  /** Where it broke, and when. */
  attribute vec4 aHit;
  /** What it broke on (0 ground, 1 water, 2 a roof); how big; a number of its own from 0 to 1. */
  attribute vec3 aKind;
  uniform float uTime;
  varying vec2 vAt;
  varying float vPart;
  varying float vWater;
  varying float vAge;
  varying float vThere;
  /** The way to the eye, along the ground: a ring's far slope and near slope catch the sky differently. */
  varying vec2 vEye;

  /** A chance number for this splash, the same every frame. */
  float chance(float n) { return fract(sin(n * 91.345 + aKind.z * 47.853) * 4375.85); }

  void main() {
    float since = uTime - aHit.w;
    float water = step(0.5, aKind.x) * (1.0 - step(1.5, aKind.x));
    float big = aKind.y;
    vec3 home = (modelMatrix * vec4(aHit.xyz, 1.0)).xyz;
    vec3 world = home;
    vec3 toEye = cameraPosition - home;
    vec3 right = normalize(vec3(toEye.z, 0.0, -toEye.x));
    vEye = normalize(toEye.xz);
    vPart = aPart.x;
    vWater = water;
    vAt = aPart.yz;
    vThere = 0.0;
    vAge = 0.0;
    bool gone = since < 0.0;

    if (aPart.x < 0.5) {
      // The ring: quick and small on the ground, slow and wide on water.
      float lasts = mix(0.5, 1.5, water);
      float t = since / lasts;
      gone = gone || t > 1.0;
      float wide = big * mix(0.05 + 0.17 * (1.0 - (1.0 - t) * (1.0 - t)), 0.06 + 0.62 * pow(max(t, 0.0), 0.62), water);
      world += vec3(aPart.y * wide, 0.012, aPart.z * wide);
      vAge = t;
      vThere = (1.0 - t) * (1.0 - t * 0.4);
    } else if (aPart.x < 1.5) {
      // The crown: a wall of water that stands up, opens and is gone.
      float lasts = mix(0.24, 0.32, water);
      float t = since / lasts;
      gone = gone || t > 1.0;
      float wide = big * (0.03 + 0.055 * t) * (1.0 + 0.55 * aPart.z * (0.4 + t));
      float tall = big * 0.105 * sin(3.1416 * min(1.0, pow(max(t, 0.0), 0.7)));
      float tooth = mix(1.0, 0.84 + 0.2 * sin(aPart.y * 8.0 + aKind.z * 6.0) + 0.12 * sin(aPart.y * 3.0 + aKind.z * 20.0), aPart.z);
      world += vec3(cos(aPart.y) * wide, aPart.z * tall * tooth, sin(aPart.y) * wide);
      vAge = t;
      vAt = vec2(aPart.y, aPart.z);
      vThere = 1.0 - t * t;
    } else if (aPart.x < 2.5) {
      // A bead thrown out of the crown, up and over and down again. It falls
      // a little slower than it should, or no eye could follow it.
      float n = aPart.w;
      float angle = (n + chance(n)) * 0.8976;
      float out1 = big * (0.22 + 0.34 * chance(n + 7.0));
      float up1 = big * (1.0 + 0.75 * chance(n + 13.0));
      float high = up1 * since - 3.1 * big * since * since;
      gone = gone || high < 0.0;
      float r = big * (0.006 + 0.007 * chance(n + 3.0));
      vec3 at = home + vec3(cos(angle) * out1 * since, high + 0.01, sin(angle) * out1 * since);
      world = at + right * aPart.y * r + vec3(0.0, aPart.z * r * 1.15, 0.0);
      vThere = 1.0;
    } else {
      // Water only: the spike that jumps up where the drop went in, with a bead at its tip.
      float t = (since - 0.16) / 0.56;
      gone = gone || water < 0.5 || t < 0.0 || t > 1.0;
      float tall = big * 0.2 * sin(3.1416 * t) * (0.75 + 0.5 * chance(5.0));
      world += right * aPart.y * big * 0.0135 + vec3(0.0, aPart.z * tall, 0.0);
      vAge = max(tall, 0.001) / (big * 0.0135);
      vThere = 1.0;
    }

    if (gone) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }`;

const SPLASH_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  varying float vPart;
  varying float vWater;
  varying float vAge;
  varying float vThere;
  varying vec2 vEye;

  /** A soft line at distance at, wide thick. */
  float line(float r, float at, float thick) { return 1.0 - smoothstep(0.0, thick, abs(r - at)); }

  void main() {
    vec3 colour = vec3(0.92, 0.97, 1.0);
    float there = 0.0;

    if (vPart < 0.5) {
      float r = length(vAt);
      if (r > 1.0) discard;
      if (vWater > 0.5) {
        // Two ripples, one inside the other. The slope that leans to the eye
        // is dark and the one that leans away is bright: that is what makes
        // a ring look raised and not painted.
        float lean = dot(vAt / max(r, 0.001), vEye);
        float crest = line(r, 0.86, 0.085) + 0.65 * line(r, 0.52, 0.1) * (1.0 - vAge);
        float trough = line(r, 0.74, 0.085) + 0.5 * line(r, 0.4, 0.09) * (1.0 - vAge);
        float lit = crest * (0.62 - 0.38 * lean);
        float dark = trough * (0.34 + 0.3 * lean);
        there = clamp(max(lit, dark), 0.0, 1.0) * vThere;
        colour = mix(vec3(0.05, 0.13, 0.2), vec3(0.94, 0.98, 1.0), lit / max(lit + dark, 0.001));
      } else {
        // A wet mark that spreads, and the thin sheet of water at its edge.
        float edge = line(r, 0.86, 0.14);
        there = max(edge * 0.75, 0.3 * (1.0 - smoothstep(0.55, 0.95, r))) * vThere;
        colour = mix(vec3(0.1, 0.12, 0.11), vec3(0.9, 0.96, 1.0), edge);
      }
    } else if (vPart < 1.5) {
      // A sheet of water: one sees through it, all but the lip, where it is
      // thick, and the sides, where one looks along it.
      float along = abs(dot(vec2(cos(vAt.x), sin(vAt.x)), vEye));
      float lip = smoothstep(0.72, 1.0, vAt.y);
      there = (0.1 + 0.28 * (1.0 - along) + 0.6 * lip) * vThere;
      colour = mix(vec3(0.62, 0.78, 0.9), vec3(1.0), max(lip, 1.0 - along));
    } else if (vPart < 2.5) {
      float r = length(vAt);
      if (r > 1.0) discard;
      colour = mix(vec3(1.0), vec3(0.36, 0.54, 0.7), smoothstep(0.2, 0.95, length(vAt - vec2(-0.3, 0.35))));
      there = 0.92 * (1.0 - smoothstep(0.82, 1.0, r));
    } else {
      // Wide at the foot, a waist, and the bead.
      float tip = (1.0 - vAt.y) * vAge;
      float wide = tip < 2.0 ? sqrt(max(0.0, 1.0 - (1.0 - tip) * (1.0 - tip))) : 0.34 + 0.6 * pow(1.0 - vAt.y, 3.0);
      float across = abs(vAt.x) / max(wide, 0.001);
      if (across > 1.0) discard;
      colour = mix(vec3(0.95, 0.98, 1.0), vec3(0.4, 0.58, 0.72), smoothstep(0.1, 0.9, across));
      there = mix(0.55, 0.9, vAt.y);
    }
    gl_FragColor = vec4(colour, there);
    #include <colorspace_fragment>
  }`;

/** One splash, as corners that know which part of it they are: a ring, a crown, seven beads and a spike. */
function splashShape() {
  const part = [], index = [];
  const quad = (kind, low, n = 0) => {
    const a = part.length / 4;
    for (const [x, y] of [[-1, low], [1, low], [-1, 1], [1, 1]]) part.push(kind, x, y, n);
    index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  };
  quad(0, -1);
  const SIDES = 24;
  const first = part.length / 4;
  for (let i = 0; i <= SIDES; i += 1) {
    const angle = (i / SIDES) * Math.PI * 2;
    part.push(1, angle, 0, 0, 1, angle, 1, 0);
  }
  for (let i = 0; i < SIDES; i += 1) {
    const a = first + i * 2;
    index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  for (let i = 0; i < 7; i += 1) quad(2, -1, i);
  quad(3, 0);
  return { part, index };
}

/* ---------------------------------------------------------------- the rain */

AFRAME.registerComponent('rainfall', {
  schema: {
    /** The box of air it rains in. The entity stands at the middle of its floor. */
    width: { type: 'number', default: 26 },
    depth: { type: 'number', default: 24 },
    height: { type: 'number', default: 11 },
    /** Far-off streaks, which are only seen to fall. */
    drops: { type: 'int', default: 520 },
    /** Drops that are seen to land: how many, and how far from the child's seat the farthest of them comes down. */
    near: { type: 'int', default: 300 },
    reach: { type: 'number', default: 10 },
    /** Metres a second. Real rain falls at about nine; a drop one is meant to follow with the eye falls slower. */
    speed: { type: 'number', default: 8.5 },
    nearSpeed: { type: 'number', default: 6.2 },
    /** Metres long: a streak, and half as wide again as real for a drop. */
    length: { type: 'number', default: 0.75 },
    /** Metres across a drop near the child: far bigger than life, or it could not be seen. */
    size: { type: 'number', default: 0.034 },
    /** How far the wind carries a drop sideways for each metre it falls. */
    slant: { type: 'number', default: 0.1 },
    /** No drop falls nearer the child's seat than this: one in the face is a white bar across the view. */
    clear: { type: 'number', default: 2 },
    color: { type: 'color', default: '#e4f1fb' },
    opacity: { type: 'number', default: 0.62 },
    /** Seconds from being shown to the first drop letting go: time for the cloud to come. */
    after: { type: 'number', default: 0.6 },
    /** Seconds from the first drop to the rain being as thick as it gets. */
    gather: { type: 'number', default: 1.6 },
    /**
     * What stands in the rain near the child and keeps off what is under it,
     * as words with commas between: `cone x y z r rim` is an umbrella (the
     * top of it, how far it reaches, and how high its rim is);
     * `box x y z w d` is a flat top `y` high. With `#id` after it, it is there
     * only while that thing is shown.
     */
    roofs: { type: 'array', default: [] },
    /** Does the ground get wet? Not under a small shower that falls on a pond. */
    wets: { type: 'boolean', default: true },
    /** Seconds the wet ground takes to dry when the rain has gone. */
    dries: { type: 'number', default: 12 },
    /** Seconds this rain takes to fill the rain-fed water in the land, from empty. 0: it fills nothing. */
    fills: { type: 'number', default: 0 },
    /** Seconds that water takes to dry up again. 0: it stays. */
    drains: { type: 'number', default: 0 },
    seed: { type: 'int', default: 1 },
  },

  init() {
    this.clock = 0;
    this.on = false;
    /** Seconds since it was shown. */
    this.age = 0;
    this.wet = 0;
    this.lastStep = -1;
    this.grounds = [];
    this.waters = [];
    this.random = seeded(this.data.seed);
    this.roofs = this.data.roofs.map((words) => {
      const [kind, ...rest] = words.trim().split(/\s+/);
      const of = rest[5]; // found when it rains: the lesson may place it after this
      const n = rest.slice(0, 5).map(Number);
      return kind === 'cone'
        ? { kind, of, x: n[0], y: n[1], z: n[2], r: n[3], rim: n[4] }
        : { kind, of, x: n[0], y: n[1], z: n[2], w: n[3], d: n[4] };
    });
    if (this.data.fills > 0) joinRain(this);
  },

  /** Built when it first rains: a lesson opens on its first step, and this is never that. */
  build() {
    const { near, color, opacity, slant, width, depth, height } = this.data;
    const { random } = this;

    // Eight drips wait on the rim of each umbrella.
    const rims = this.roofs.filter((roof) => roof.kind === 'cone');
    const DRIPS = 8;
    const count = near + this.data.drops + rims.length * DRIPS;

    this.to = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.how = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.uniforms = {
      uTime: { value: 0 }, uSlant: { value: slant },
      uColour: { value: new THREE.Color(color) }, uOpacity: { value: opacity },
    };
    this.list = Array.from({ length: count }, (_, i) => ({
      i, near: i < near,
      rim: i >= near + this.data.drops ? rims[Math.floor((i - near - this.data.drops) / DRIPS)] : null,
      own: random(), lands: Infinity, on: GROUND, size: 1,
    }));
    for (const drop of this.list) this.park(drop);

    const drops = new THREE.InstancedBufferGeometry();
    drops.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
    drops.setIndex([0, 1, 2, 2, 1, 3]);
    drops.setAttribute('aTo', this.to);
    drops.setAttribute('aHow', this.how);
    drops.instanceCount = count;

    this.hit = new THREE.InstancedBufferAttribute(new Float32Array(SPLASHES * 4).fill(-99), 4).setUsage(THREE.DynamicDrawUsage);
    this.kind = new THREE.InstancedBufferAttribute(new Float32Array(SPLASHES * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.nextSplash = 0;
    const { part, index } = splashShape();
    const splashes = new THREE.InstancedBufferGeometry();
    // three.js wants a `position`, though every corner here is worked out from its part.
    splashes.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((part.length / 4) * 3), 3));
    splashes.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 4));
    splashes.setIndex(index);
    splashes.setAttribute('aHit', this.hit);
    splashes.setAttribute('aKind', this.kind);
    splashes.instanceCount = SPLASHES;

    // The corners say nothing about where things are: say once where they can ever be.
    const all = new THREE.Box3(new THREE.Vector3(-width / 2 - 1, 0, -depth / 2 - 1), new THREE.Vector3(width / 2 + 1, height, depth / 2 + 1));
    for (const geometry of [drops, splashes]) {
      geometry.boundingBox = all.clone();
      geometry.boundingSphere = all.getBoundingSphere(new THREE.Sphere());
    }

    const look = { uniforms: this.uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false };
    const group = new THREE.Group();
    const falling = noShadow(new THREE.Mesh(drops, new THREE.ShaderMaterial({ ...look, vertexShader: DROP_VERTEX, fragmentShader: DROP_FRAGMENT })));
    const breaking = noShadow(new THREE.Mesh(splashes, new THREE.ShaderMaterial({ ...look, vertexShader: SPLASH_VERTEX, fragmentShader: SPLASH_FRAGMENT })));
    falling.renderOrder = 5;
    breaking.renderOrder = 4;
    group.add(breaking, falling);
    this.hung = hung(this.el, group);
    this.home = this.hung.home;
  },

  /** What there is to land on: every sheet of water in the land, and all its ground. */
  look() {
    const scene = this.el.sceneEl;
    this.waters = [...scene.querySelectorAll('[waterbody]')].flatMap((el) => {
      const water = el.components.waterbody?.data;
      if (!water || water.shape !== 'pond') return [];
      el.object3D.updateWorldMatrix(true, false);
      const e = el.object3D.matrixWorld.elements;
      return [{
        el, x: e[12], y: e[13] + 0.075, z: e[14],
        // The pond's own long way and short way, as the world has them.
        ax: e[0], az: e[2], bx: e[8], bz: e[10],
        half: [water.radius * water.stretch, water.radius], rainfed: water.rainfed ?? 0,
      }];
    });

    this.dryOff();
    if (!this.data.wets) return;
    const seen = new Set();
    for (const el of scene.querySelectorAll('[dunes], [path], [pbr-ground]')) {
      el.object3D.traverse((mesh) => {
        const material = mesh.isMesh && mesh.material;
        if (!material || seen.has(material) || material.customProgramCacheKey?.() !== 'ground') return;
        seen.add(material);
        this.grounds.push({ material, colour: material.color.clone(), rough: material.roughness, shine: null });
      });
    }
  },

  /**
   * What a drop aimed at x, z (world) comes down on: how high it is, and
   * whether it is water. A drop leans as it falls, so whether a roof stops it
   * is asked where the drop is when it passes the roof, not where it would
   * have landed.
   */
  under(x, z) {
    const { slant } = this.data;
    let best = null;
    for (const roof of this.roofs) {
      if (!this.up(roof)) continue;
      const level = roof.kind === 'cone' ? (roof.y + roof.rim) / 2 : roof.y;
      const px = x - slant * level;
      if (roof.kind === 'cone') {
        const d = Math.hypot(px - roof.x, z - roof.z) / roof.r;
        // An umbrella is a dome: nearly flat at the top, steep at the rim.
        if (d < 1) best = { x: px, y: roof.rim + (roof.y - roof.rim) * Math.sqrt(1 - d * d), on: ROOF, roof };
      } else if (Math.abs(px - roof.x) < roof.w / 2 && Math.abs(z - roof.z) < roof.d / 2) {
        if (!best || roof.y > best.y) best = { x: px, y: roof.y, on: GROUND };
      }
      if (best) return best;
    }
    for (const water of this.waters) {
      if (!water.el.object3D.visible) continue;
      const dx = x - water.x, dz = z - water.z;
      const u = (dx * water.ax + dz * water.az) / water.half[0];
      const v = (dx * water.bx + dz * water.bz) / water.half[1];
      const r = Math.hypot(u, v);
      // Where the water stops today: in from its full shore by as much as it has dried.
      const edge = pondEdge(Math.atan2(v, u)) * (1 - Math.min(1, (water.rainfed * rainNow.low) / water.half[1]));
      if (r < edge) return { x, y: water.y, on: WATER };
    }
    return { x, y: 0.03, on: GROUND };
  },

  /** Is this roof there now? One that belongs to a thing is there while that thing is shown. */
  up(roof) {
    if (!roof.of) return true;
    roof.el ??= document.querySelector(roof.of);
    return Boolean(roof.el && showing(roof.el));
  },

  /** A drop that is not falling. */
  park(drop) {
    drop.lands = Infinity;
    this.to.setXYZW(drop.i, 0, -50, 0, -1);
    this.how.setXYZW(drop.i, 1, 1, -0.01, 0.1);
  },

  /** Send a drop on its way, to let go no sooner than `when`. */
  send(drop, when) {
    const { random, home } = this;
    const { width, depth, height, speed, nearSpeed, length, size, clear, reach } = this.data;
    const { i } = drop;

    if (drop.rim) {
      // No umbrella up: look again in a moment.
      if (!this.up(drop.rim)) {
        this.park(drop);
        drop.again = when + 0.5;
        return;
      }
      // It gathers on the umbrella's rim, lets go, and falls faster and faster.
      const angle = random() * Math.PI * 2;
      const x = drop.rim.x + Math.cos(angle) * drop.rim.r * 0.98;
      const z = drop.rim.z + Math.sin(angle) * drop.rim.r * 0.98;
      const high = drop.rim.rim - 0.04;
      drop.lands = when + 0.6 + random() * 0.7 + Math.sqrt((2 * high) / PULL);
      drop.on = GROUND;
      drop.size = 0.8;
      drop.at = [x, 0.03, z];
      this.to.setXYZW(i, x - home.x, 0.03 - home.y, z - home.z, drop.lands);
      this.how.setXYZW(i, high, -1, size * 0.42, size * 3.4);
      return;
    }

    const inBox = (x, z) => Math.abs(x - home.x) < width / 2 && Math.abs(z - home.z) < depth / 2;
    let x = 0, z = 0, far = 0;
    for (let tries = 0; tries < 16; tries += 1) {
      if (drop.near && tries < 10) {
        // Round the child, most of them ahead and no thicker far off than close by.
        far = clear + (reach - clear) * random() ** 0.8;
        const ahead = random() < 0.88;
        const angle = (random() - 0.5) * (ahead ? 2.3 : Math.PI * 2);
        x = SEAT.x + Math.sin(angle) * far; z = SEAT.z - Math.cos(angle) * far;
      } else {
        x = home.x + (random() - 0.5) * width; z = home.z + (random() - 0.5) * depth;
        far = Math.hypot(x - SEAT.x, z - SEAT.z);
      }
      if (inBox(x, z) && far >= (drop.near ? clear : clear + 1.5)) break;
    }

    const to = drop.near ? this.under(x, z) : { x, y: 0, on: GROUND };
    // No two fall quite alike, or they would all land on one beat. And a drop
    // that comes down close by is only ever seen for the last few metres.
    const pace = (drop.near ? nearSpeed : speed) * (0.88 + 0.24 * random());
    const high = (drop.near ? Math.min(height, 3.5 + far * 0.75) : height) - to.y;
    drop.lands = when + high / pace;
    drop.on = to.on;
    drop.size = (0.8 + 0.5 * random()) * (1 + Math.max(0, far - 3.5) * 0.085);
    drop.at = [to.x, to.y, z];
    this.to.setXYZW(i, to.x - home.x, to.y - home.y, z - home.z, drop.lands);
    if (drop.near) {
      const wide = (size / 2) * (0.8 + 0.5 * random()) * (1 + Math.max(0, far - 3.5) * 0.06);
      this.how.setXYZW(i, high, pace, wide, wide * (9 + random() * 4));
    } else {
      // A drop far off is drawn a little wider, or it is thinner than a pixel and flickers.
      this.how.setXYZW(i, high, pace, -(0.006 + far * 0.0012), length * (0.7 + random() * 0.6));
    }
  },

  /** A drop has arrived: write its splash down, in the place of the oldest one. */
  splash(drop) {
    const n = this.nextSplash;
    this.nextSplash = (n + 1) % SPLASHES;
    const [x, y, z] = drop.at;
    this.hit.setXYZW(n, x - this.home.x, y - this.home.y, z - this.home.z, drop.lands);
    this.kind.setXYZ(n, drop.on, drop.size * (drop.on === ROOF ? 0.6 : 1), this.random());
    this.hit.needsUpdate = true;
    this.kind.needsUpdate = true;
  },

  /** Darken the ground and give it a dull shine, as much as it is wet. */
  soak() {
    const wet = this.wet * (2 - this.wet);
    for (const ground of this.grounds) {
      const { material, colour, rough } = ground;
      const uShine = this.el.sceneEl.renderer.properties.get(material)?.uniforms?.uShine;
      if (uShine && ground.shine === null) { ground.shine = uShine.value; ground.uShine = uShine; }
      material.color.copy(colour).multiplyScalar(1 - 0.3 * wet);
      material.roughness = rough + (0.5 - rough) * wet;
      if (ground.uShine) ground.uShine.value = ground.shine + (0.34 - ground.shine) * wet;
    }
  },

  /** The ground exactly as the land made it. */
  dryOff() {
    for (const { material, colour, rough, shine, uShine } of this.grounds) {
      material.color.copy(colour);
      material.roughness = rough;
      if (uShine) uShine.value = shine;
    }
    this.grounds = [];
  },

  tick(time, delta) {
    const { after, gather, dries, fills, drains } = this.data;
    const on = showing(this.el);

    // Has the teacher stopped the lesson? Then its clock is not moving.
    const step = stepSeconds();
    const paused = step === this.lastStep;
    this.lastStep = step;
    const starting = on && this.age <= after + gather + 1.8;
    // What the rain does to the land (wetting, filling, drying) waits with the voice;
    const dt = paused && !starting ? 0 : seconds(delta);
    // and so do the drops, but once the step has gone the last of them come down.
    const fall = on ? dt : seconds(delta);
    let changed = false;

    if (on && !this.on) {
      if (!this.hung) this.build();
      this.age = 0;
      this.look();
      // The first few drops, then more and more: how rain begins.
      for (const drop of this.list) {
        if (drop.lands === Infinity) this.send(drop, this.clock + after + gather * drop.own ** 0.7 + (drop.rim ? 1.6 : 0));
      }
      changed = true;
    }
    this.on = on;
    this.age += dt;
    const pouring = on && this.age > after + 1;
    if (fills > 0) letItRain(this, pouring, time, dt, { fills, drains });
    if (!this.hung) return;

    this.clock += fall;
    let falling = false;
    for (const drop of this.list) {
      if (drop.lands === Infinity) {
        if (on && drop.again && drop.again < this.clock) {
          drop.again = 0;
          this.send(drop, this.clock);
          changed = true;
        }
        continue;
      }
      falling = true;
      if (drop.lands > this.clock) continue;
      if (drop.near || drop.rim) this.splash(drop);
      // A long frame must not let the whole rain land twice in one place.
      if (on) this.send(drop, Math.max(drop.lands, this.clock - 0.1) + this.random() * 0.25);
      else this.park(drop);
      changed = true;
    }
    if (falling) this.lastFell = this.clock;
    if (changed) { this.to.needsUpdate = true; this.how.needsUpdate = true; }
    this.uniforms.uTime.value = this.clock;
    // Drawn until the last ring on the water has gone.
    this.hung.show(on, falling || this.clock - (this.lastFell ?? -9) < 1.6);

    const was = this.wet;
    this.wet = towards(this.wet, pouring ? 1 : 0, dt / (pouring ? 5 : Math.max(0.1, dries)));
    if (this.wet || was) this.soak();
  },

  remove() {
    this.dryOff();
    leaveRain(this);
    this.hung?.takeDown();
    this.hung = null;
  },
});
