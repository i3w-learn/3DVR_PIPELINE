/**
 * Water going round: off a pond, up into the sky, into a cloud, and down again.
 *
 * Four pictures (a sun, some steam, a cloud, some rain) are four things. The
 * lesson is that they are ONE thing, the same water, and what a child has to
 * see for that is each one turning into the next. So they are drawn by one
 * builder, and each begins where the one before it is:
 *
 *   sun     light falls from the sun onto the pond and glitters there; after a
 *           few seconds the first wisps lift off the warm water
 *   vapour  they climb, all the way up, with beads of water in them one can
 *           follow with a finger
 *   cloud   where they come together a cloud begins, small, and grows puff by
 *           puff out of what goes on arriving
 *   rain    that cloud swells and goes grey from below. (The rain itself is
 *           `rainfall`, which is told to wait until it has.)
 *   round   all of it at once: vapour off the left of the pond, the cloud white
 *           on that side and grey on the other, where it is raining, and drops
 *           going round and round the whole ring
 *
 * `acts` says which of these each step of the lesson is, in step order, as
 * it does for the girl of the good habits lesson (habitlife.js). Everything is
 * worked out from the step and the seconds into it, so a lesson that is
 * stepped back, or opened in the middle, finds its way to the right picture;
 * and it stands still with the voice while the teacher has it paused.
 *
 * Nobody can see vapour. These wisps are the sign for it that every picture
 * book uses, and the beads in them are the same blue-white as the raindrops on
 * purpose: they say that what goes up is what comes down.
 *
 * Three batches, whatever is going on: the wisps and beads, the cloud, the
 * light. The entity stands at the middle of the pond, at the water.
 */

import { noShadow, seconds, smooth, towards } from './rainbow.js';
import { seeded } from './random.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';

const clamp = (value) => Math.min(1, Math.max(0, value));

/* ----------------------------------------------------------------- pictures */

/**
 * Four soft shapes in one picture, drawn once: two wisps on the top row, two
 * heaps of cloud on the bottom row. Every puff of both batches is one of them.
 */
let shapes = null;

function shapePicture() {
  if (shapes) return shapes;
  const CELL = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = CELL * 2;
  const pen = canvas.getContext('2d');
  const random = seeded(23);
  const blob = (x, y, r, strong) => {
    const soft = pen.createRadialGradient(x, y, 0, x, y, r);
    soft.addColorStop(0, `rgba(255,255,255,${strong})`);
    soft.addColorStop(0.5, `rgba(255,255,255,${strong * 0.55})`);
    soft.addColorStop(1, 'rgba(255,255,255,0)');
    pen.fillStyle = soft;
    pen.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (let n = 0; n < 2; n += 1) {
    // A wisp: small blobs strung along a bent line, thin at both ends.
    for (let i = 0; i < 26; i += 1) {
      const t = i / 25;
      const bend = Math.sin(t * Math.PI * (1.5 + n * 0.5) + n) * 20;
      const thick = Math.sin(t * Math.PI);
      blob(n * CELL + 64 + bend + (random() - 0.5) * 14, 20 + t * 88, 14 + thick * 22, 0.07 + thick * 0.15);
    }
    // A heap of cloud: blobs thick in the middle, with lumps round its edge.
    for (let i = 0; i < 34; i += 1) {
      const angle = random() * Math.PI * 2, out = Math.sqrt(random()) * 34;
      blob(n * CELL + 64 + Math.cos(angle) * out, CELL + 64 + Math.sin(angle) * out, 12 + random() * 15, 0.5);
    }
  }
  shapes = new THREE.CanvasTexture(canvas);
  shapes.flipY = false;
  shapes.generateMipmaps = true;
  shapes.minFilter = THREE.LinearMipmapLinearFilter;
  return shapes;
}

/** Turned to whoever looks, and kept upright: `side` and `up` of a card standing at `home`. */
const FACING = /* glsl */ `
  void facing(vec3 home, out vec3 side, out vec3 up) {
    vec3 toEye = normalize(cameraPosition - home);
    side = normalize(cross(vec3(0.0, 1.0, 0.0), toEye));
    up = cross(toEye, side);
  }
  const vec4 NOWHERE = vec4(2.0, 2.0, 2.0, 1.0);`;

/* -------------------------------------------------- the wisps and the beads */

const RISING_VERTEX = /* glsl */ `
  /** Where on the pond it lifts off (x, z), where in its life it starts, a chance number. */
  attribute vec4 aFrom;
  /** 0 a wisp, 1 a bead, 2 a drop going round the ring; how big; which picture. */
  attribute vec3 aKind;
  uniform float uTime;
  /** When the first of them lifted off, and when the last did. */
  uniform vec2 uBetween;
  uniform float uTall;
  /** 0: off the whole pond. 1: off its left half, and the right is left to the rain. */
  uniform float uLeft;
  uniform vec3 uCloud;
  uniform float uGather;
  /** How much of it is left: none, soon after the rain has begun. */
  uniform float uAir;
  uniform float uRing;
  uniform vec4 uRound;
  varying vec2 vAt;
  varying float vKind;
  varying float vThere;
  varying float vFall;
  varying float vPicture;
  ${FACING}

  void main() {
    vKind = aKind.x;
    vPicture = aKind.z;
    vFall = 0.0;
    vAt = position.xy;
    vec3 at;
    float size = aKind.y;

    if (aKind.x < 1.5) {
      float life = 7.5;
      float t = fract(uTime / life + aFrom.z);
      float born = uTime - t * life;
      if (born < uBetween.x || born > uBetween.y) { gl_Position = NOWHERE; return; }
      float x = mix(aFrom.x, -abs(aFrom.x) * 0.78 - 1.2, uLeft);
      // Straight up at first, then drawn together to where the cloud is.
      float drawn = smoothstep(0.2, 1.0, t) * uGather;
      at.x = mix(x, uCloud.x + x * 0.42, drawn);
      at.z = mix(aFrom.y, uCloud.z + aFrom.y * 0.25, drawn);
      at.y = 0.12 + uTall * pow(t, 1.12);
      float sway = t * 8.0 + aFrom.w * 6.28;
      at.x += sin(sway) * 0.55 * smoothstep(0.0, 0.3, t);
      at.z += cos(sway * 0.8) * 0.3 * smoothstep(0.0, 0.3, t);
      vThere = uAir * smoothstep(0.0, 0.14, t) * (1.0 - smoothstep(0.78, 1.0, t));
      if (aKind.x < 0.5) size *= mix(0.6, 1.75, t);
    } else {
      // The ring: up on the left, over through the cloud, down on the right, back through the pond.
      float turn = 3.14159 - 6.28318 * fract(uTime / 11.0 + aFrom.z);
      at = vec3(cos(turn) * uRound.z, uRound.y + sin(turn) * uRound.w, uRound.x);
      // Inside the cloud and under the water it is not seen: it is cloud there, and pond.
      vThere = uRing * smoothstep(0.42, 0.66, abs(cos(turn)));
      vFall = step(0.0, cos(turn));
      size *= uRing;
    }

    if (vThere <= 0.0) { gl_Position = NOWHERE; return; }
    vec3 home = (modelMatrix * vec4(at, 1.0)).xyz;
    vec3 side, up;
    facing(home, side, up);
    if (aKind.x < 0.5) {
      // A wisp leans one way and then the other as it goes: upright, a row of them is a fire.
      float lean = sin(uTime * 0.35 + aFrom.w * 6.28) * 0.9;
      vec3 was = side;
      side = side * cos(lean) + up * sin(lean);
      up = up * cos(lean) - was * sin(lean);
    }
    float high = aKind.x < 0.5 ? 1.2 : 1.0;
    gl_Position = projectionMatrix * viewMatrix * vec4(home + (side * position.x + up * position.y * high) * size, 1.0);
  }`;

const RISING_FRAGMENT = /* glsl */ `
  uniform sampler2D uShapes;
  varying vec2 vAt;
  varying float vKind;
  varying float vThere;
  varying float vFall;
  varying float vPicture;

  void main() {
    vec3 colour;
    float there;
    if (vKind < 0.5) {
      vec2 cell = vAt * 0.49 + 0.5;
      there = texture2D(uShapes, vec2((cell.x + vPicture) * 0.5, (1.0 - cell.y) * 0.5)).a * 0.34;
      colour = vec3(1.0);
    } else {
      // A round bead going up; a drop with a point to it coming down.
      float v = vAt.y + 0.35 * vFall;
      float wide = vFall > 0.5 && v > 0.0 ? pow(max(0.0, 1.0 - v / 1.35), 0.75) : sqrt(max(0.0, 1.0 - min(v * v, 1.0)));
      wide *= mix(1.0, 0.62, vFall);
      float across = abs(vAt.x) / max(wide, 0.001);
      if (across > 1.0 || v < mix(-1.0, -0.62, vFall)) discard;
      float r = vFall > 0.5 ? across : length(vAt);
      colour = mix(mix(vec3(0.62, 0.87, 1.0), vec3(0.2, 0.6, 0.95), vFall), vec3(0.05, 0.33, 0.72), smoothstep(0.4, 1.0, r));
      colour = mix(colour, vec3(1.0), 1.0 - smoothstep(0.12, 0.32, length(vAt - vec2(-0.24, 0.12 - 0.3 * vFall))));
      there = 1.0 - smoothstep(0.86, 1.0, r);
    }
    gl_FragColor = vec4(colour, there * vThere);
    #include <colorspace_fragment>
  }`;

/* ---------------------------------------------------------------- the cloud */

const CLOUD_VERTEX = /* glsl */ `
  /** Where in the cloud it is: -1 to 1 across and deep, 0 to 1 up. And when in the cloud's growing it comes. */
  attribute vec4 aSpot;
  /** How big; which picture; a chance number. */
  attribute vec3 aPuff;
  uniform float uTime;
  uniform vec3 uCloud;
  uniform vec3 uSize;
  uniform float uGrown;
  uniform float uGrey;
  uniform float uRight;
  uniform float uSwell;
  varying vec2 vAt;
  varying float vPicture;
  varying float vThere;
  varying float vHeavy;
  varying float vUp;
  ${FACING}

  void main() {
    float grown = smoothstep(aSpot.w, aSpot.w + 0.3, uGrown * 1.3);
    if (grown <= 0.0) { gl_Position = NOWHERE; return; }
    vAt = position.xy;
    vPicture = aPuff.y;
    vThere = min(1.0, grown * 1.4);
    vHeavy = clamp(uGrey + uRight * smoothstep(-0.45, 0.6, aSpot.x), 0.0, 1.0);
    vUp = aSpot.y;

    // Heavier, it is wider and hangs lower; and it is never quite still.
    vec3 big = uSize * vec3(1.0 + 0.6 * uSwell, 1.0 + 0.25 * uSwell, 1.0 + 0.9 * uSwell);
    vec3 at = uCloud + vec3(aSpot.x * big.x, aSpot.y * big.y - 0.5 * uSwell, aSpot.z * big.z);
    at.x += sin(uTime * 0.22) * 0.35;
    at += vec3(sin(uTime * 0.5 + aPuff.z * 6.3), cos(uTime * 0.4 + aPuff.z * 9.0), 0.0) * 0.07;
    // It comes up from below, out of the vapour that made it.
    at.y -= (1.0 - grown) * 1.1;
    vec3 home = (modelMatrix * vec4(at, 1.0)).xyz;
    vec3 side, up;
    facing(home, side, up);
    float size = aPuff.x * (0.25 + 0.75 * grown) * (1.0 + 0.45 * uSwell);
    gl_Position = projectionMatrix * viewMatrix * vec4(home + (side * position.x + up * position.y * 0.82) * size, 1.0);
  }`;

const CLOUD_FRAGMENT = /* glsl */ `
  uniform sampler2D uShapes;
  varying vec2 vAt;
  varying float vPicture;
  varying float vThere;
  varying float vHeavy;
  varying float vUp;

  void main() {
    vec2 cell = vAt * 0.49 + 0.5;
    float there = texture2D(uShapes, vec2((cell.x + vPicture) * 0.5, 0.5 + (1.0 - cell.y) * 0.5)).a;
    // White on top and blue-grey beneath; heavy, it is slate, and darkest beneath.
    float lit = clamp(vUp * 0.75 + cell.y * 0.5 - 0.02, 0.0, 1.0);
    vec3 light = mix(vec3(0.66, 0.74, 0.83), vec3(1.0), smoothstep(0.05, 0.62, lit));
    vec3 heavy = mix(vec3(0.05, 0.06, 0.082), vec3(0.3, 0.33, 0.385), lit);
    gl_FragColor = vec4(mix(light, heavy, vHeavy), smoothstep(0.02, 0.75, there) * vThere);
    #include <colorspace_fragment>
  }`;

/* ------------------------------------------------- the sunlight on the pond */

const LIGHT_VERTEX = /* glsl */ `
  /** Where on the pond (x, z), a chance number, and 0 for a glint or 1 for a beam. */
  attribute vec4 aSpot;
  attribute float aSize;
  uniform float uTime;
  uniform float uGlow;
  /** The way from the pond to the sun the child sees. */
  uniform vec3 uToSun;
  varying vec2 vAt;
  varying float vBeam;
  varying float vThere;
  ${FACING}

  void main() {
    if (uGlow <= 0.0) { gl_Position = NOWHERE; return; }
    vAt = position.xy;
    vBeam = aSpot.w;
    vec3 home = (modelMatrix * vec4(aSpot.x, 0.06, aSpot.y, 1.0)).xyz;
    vec3 world;
    if (aSpot.w < 0.5) {
      // A glint: it flashes for a moment, and then somewhere else does.
      float beat = sin(uTime * (1.1 + aSpot.z * 1.6) + aSpot.z * 40.0);
      vThere = uGlow * pow(max(beat, 0.0), 7.0);
      vec3 side, up;
      facing(home, side, up);
      world = home + (side * position.x + up * position.y) * aSize * (0.5 + 0.5 * vThere) + vec3(0.0, aSize * 0.25, 0.0);
    } else {
      // A beam, from the water back up towards the sun.
      float along = position.y * 0.5 + 0.5;
      vThere = uGlow * (0.75 + 0.25 * sin(uTime * 0.7 + aSpot.z * 20.0));
      vec3 at = home + uToSun * along * 30.0;
      vec3 side = normalize(cross(uToSun, cameraPosition - at));
      world = at + side * position.x * aSize * mix(1.0, 0.45, along);
    }
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }`;

const LIGHT_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  varying float vBeam;
  varying float vThere;

  void main() {
    float there;
    if (vBeam < 0.5) {
      // A star of four points.
      there = max(0.0, 1.0 - sqrt(abs(vAt.x)) - sqrt(abs(vAt.y))) * 3.0 + max(0.0, 1.0 - length(vAt) * 3.5);
    } else {
      float along = vAt.y * 0.5 + 0.5;
      there = pow(max(0.0, 1.0 - vAt.x * vAt.x), 2.0) * smoothstep(0.0, 0.06, along) * (1.0 - smoothstep(0.35, 1.0, along)) * 0.3;
    }
    gl_FragColor = vec4(vec3(1.0, 0.93, 0.7), min(there, 1.0) * vThere);
    #include <colorspace_fragment>
  }`;

/* ------------------------------------------------------------------------ */

const CARD = new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]);

AFRAME.registerComponent('waterround', {
  schema: {
    /** What each step of the lesson is, in step order: still, sun, vapour, cloud, rain or round. */
    acts: { type: 'string', default: 'still sun vapour cloud rain round' },
    /** The pond: half its size across and half its size deep, in metres. */
    across: { type: 'number', default: 11 },
    deep: { type: 'number', default: 6.5 },
    /** The middle of the flat underside of the cloud, from the middle of the pond; and half its size each way. */
    cloud: { type: 'vec3', default: { x: 0, y: 8.4, z: -3 } },
    cloudSize: { type: 'vec3', default: { x: 6.4, y: 2.7, z: 2.2 } },
    /** Where the sun the lesson shows is, from the middle of the pond. */
    sun: { type: 'vec3', default: { x: -43, y: 32, z: -40 } },
    /** The ring the drops of the last act go round: how far off, how high its middle is, how wide and how tall half of it is. */
    ring: { type: 'vec4', default: { x: -1, y: 4.6, z: 7.4, w: 4.4 } },
    seed: { type: 'int', default: 3 },
  },

  init() {
    this.clock = 0;
    this.step = 0;
    this.into = 0;
    this.lastSeconds = -1;
    this.rising = false;
    /** What is in the air now. Each is drawn towards what the act asks for, so nothing jumps. */
    this.now = { tall: 0, grown: 0, grey: 0, right: 0, swell: 0, glow: 0, left: 0, gather: 0, air: 1, ring: 0 };
    const { acts, across, deep, cloud, cloudSize, sun, ring, seed } = this.data;
    this.acts = acts.trim().split(/\s+/);
    const random = seeded(seed);

    const batch = (count, attributes, vertexShader, fragmentShader, uniforms, more = {}) => {
      const geometry = new THREE.InstancedBufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(CARD, 3));
      geometry.setIndex([0, 1, 2, 2, 1, 3]);
      for (const [name, size, values] of attributes) geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(values), size));
      geometry.instanceCount = count;
      // The corners say nothing about where things are: say once where they can ever be.
      geometry.boundingBox = new THREE.Box3(new THREE.Vector3(-across, 0, -deep), new THREE.Vector3(across, cloud.y + cloudSize.y, deep));
      geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 5, 0), 40);
      return noShadow(new THREE.Mesh(geometry, new THREE.ShaderMaterial({
        uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, ...more,
      })));
    };
    /** A place on the pond, clear of its edge, no thicker in the middle. */
    const onPond = (reach) => {
      const angle = random() * Math.PI * 2, out = Math.sqrt(random()) * reach;
      return [Math.cos(angle) * out * across, Math.sin(angle) * out * deep];
    };
    const time = { value: 0 };
    const under = { value: new THREE.Vector3(cloud.x, cloud.y, cloud.z) };

    // What rises: wisps, the beads in them, and the drops of the ring.
    const from = [], kind = [];
    const WISPS = 96, BEADS = 46, RING = 14;
    for (let i = 0; i < WISPS + BEADS; i += 1) {
      from.push(...onPond(0.74), i < WISPS ? (i + random()) / WISPS : random(), random());
      kind.push(i < WISPS ? 0 : 1, i < WISPS ? 0.75 + random() * 0.5 : 0.07 + random() * 0.05, i % 2);
    }
    for (let i = 0; i < RING; i += 1) { from.push(0, 0, i / RING, random()); kind.push(2, 0.4, 0); }
    this.vapour = {
      uShapes: { value: shapePicture() }, uTime: time, uBetween: { value: new THREE.Vector2(1e9, 1e9) }, uTall: { value: 0 },
      uLeft: { value: 0 }, uCloud: under, uGather: { value: 0 }, uAir: { value: 1 }, uRing: { value: 0 },
      uRound: { value: new THREE.Vector4(ring.x, ring.y, ring.z, ring.w) },
    };
    const rising = batch(WISPS + BEADS + RING, [['aFrom', 4, from], ['aKind', 3, kind]], RISING_VERTEX, RISING_FRAGMENT, this.vapour);
    rising.renderOrder = 4;

    // The cloud: round heads over a flat foot, the far puffs first.
    const puffs = Array.from({ length: 92 }, () => {
      const x = (random() + random()) - 1;
      const dome = Math.sqrt(1 - x * x) * (0.72 + 0.28 * Math.sin(x * 7 + 1.2));
      const y = random() ** 1.25 * dome;
      const z = (random() - 0.5) * 2 * (1 - 0.4 * Math.abs(x));
      // The middle of it, low down, comes first; the edges and the top last.
      const order = clamp(0.62 * Math.abs(x) + 0.38 * y + (random() - 0.5) * 0.12);
      return { x, y, z, order, size: (1.5 + random() * 0.9) * (0.55 + 0.45 * Math.sqrt(1 - x * x)), picture: random() < 0.5 ? 0 : 1, own: random() };
    }).sort((a, b) => a.z - b.z);
    this.heap = {
      uShapes: { value: shapePicture() }, uTime: time, uCloud: under, uSize: { value: new THREE.Vector3(cloudSize.x, cloudSize.y, cloudSize.z) },
      uGrown: { value: 0 }, uGrey: { value: 0 }, uRight: { value: 0 }, uSwell: { value: 0 },
    };
    const heap = batch(puffs.length, [
      ['aSpot', 4, puffs.flatMap((p) => [p.x, p.y, p.z, p.order])],
      ['aPuff', 3, puffs.flatMap((p) => [p.size, p.picture, p.own])],
    ], CLOUD_VERTEX, CLOUD_FRAGMENT, this.heap);
    heap.renderOrder = 3;

    // The sunlight: glints on the water, and beams coming down to it.
    const spots = [], sizes = [];
    for (let i = 0; i < 70; i += 1) { spots.push(...onPond(0.9), random(), 0); sizes.push(0.2 + random() * 0.22); }
    for (let i = 0; i < 6; i += 1) { spots.push((i - 2.7) * across * 0.26, (random() - 0.6) * deep * 0.8, random(), 1); sizes.push(0.75 + random() * 0.7); }
    this.light = { uTime: time, uGlow: { value: 0 }, uToSun: { value: new THREE.Vector3(sun.x, sun.y, sun.z).normalize() } };
    const light = batch(76, [['aSpot', 4, spots], ['aSize', 1, sizes]], LIGHT_VERTEX, LIGHT_FRAGMENT, this.light, { blending: THREE.AdditiveBlending });
    light.renderOrder = 2;

    this.time = time;
    this.el.setObject3D('mesh', new THREE.Group().add(light, heap, rising));
  },

  /** What should be in the air `s` seconds into an act. */
  wanted(act, s) {
    const still = { rising: false, tall: 0.2, grown: 0, grey: 0, right: 0, swell: 0, glow: 0, left: 0, gather: 0, air: 1, ring: 0 };
    if (act === 'sun') return { ...still, glow: clamp(s / 1.5), rising: s > 3, tall: 0.2 };
    if (act === 'vapour') return { ...still, glow: 0.55, rising: true, tall: 1 };
    // It goes on rising for as long as the cloud goes on growing, and gathers to it.
    if (act === 'cloud') return { ...still, glow: 0.25, rising: true, tall: 1, gather: 1, grown: 0.12 + 0.88 * clamp((s - 0.5) / 6) };
    if (act === 'rain') return { ...still, air: 0, tall: 1, gather: 1, grown: 1, grey: clamp((s - 0.2) / 2), swell: clamp(s / 2.6) };
    if (act === 'round') return { ...still, glow: 0.6, rising: true, tall: 1, gather: 1, left: 1, grown: 1, right: 1, swell: 0.4, ring: clamp((s - 1) / 1.5) };
    return still;
  },

  tick(_, delta) {
    const dt = seconds(delta);
    const { now } = this;

    // Has the teacher stopped the lesson? Then its clock is not moving. A
    // step begun while it is stopped still gets as far as its first second.
    const at = stepSeconds();
    if (stepNumber() !== this.step) { this.step = stepNumber(); this.into = 0; }
    const held = at === this.lastSeconds && this.into > 1;
    this.lastSeconds = at;
    if (held) return;
    this.into += dt;
    this.clock += dt;
    this.time.value = this.clock;

    const want = this.wanted(this.acts[this.step - 1] ?? 'still', this.into);
    if (want.rising !== this.rising) {
      this.rising = want.rising;
      if (want.rising) this.vapour.uBetween.value.set(this.clock, 1e9);
      else this.vapour.uBetween.value.y = this.clock;
    }
    const PACE = { air: 0.55, tall: 0.22, grown: 0.5, grey: 0.7, right: 0.6, swell: 0.6, glow: 0.8, left: 0.5, gather: 0.5, ring: 0.8 };
    for (const [name, pace] of Object.entries(PACE)) now[name] = towards(now[name], want[name], dt * pace);

    const { vapour, heap, light } = this;
    vapour.uTall.value = this.data.cloud.y * 1.04 * smooth(now.tall);
    vapour.uLeft.value = smooth(now.left);
    vapour.uGather.value = smooth(now.gather);
    vapour.uAir.value = smooth(now.air);
    vapour.uRing.value = smooth(now.ring);
    heap.uGrown.value = now.grown;
    heap.uGrey.value = smooth(now.grey);
    heap.uRight.value = smooth(now.right);
    heap.uSwell.value = smooth(now.swell);
    light.uGlow.value = smooth(now.glow);
  },

  remove() {
    this.el.getObject3D('mesh')?.traverse((part) => { part.geometry?.dispose(); part.material?.dispose(); });
    this.el.removeObject3D('mesh');
  },
});
