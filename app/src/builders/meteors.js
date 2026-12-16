/**
 * Shooting stars.
 *
 * One now and then, high in the sky: a small bright head and a thin tail that
 * fades behind it, gone in about a second. Nothing a child has to look at —
 * something they catch at the edge of their eye and turn to, which is what a
 * real one is.
 *
 * ## Every headset sees the same one
 *
 * A child who sees a shooting star says so, out loud, and the rest of the
 * class looks up. If each headset rolled its own dice they would look up at
 * nothing. So nothing here is rolled while the lesson runs: time is cut into
 * equal windows, counted from the start of the lesson (see lesson-seconds.js),
 * and window number 6 always holds the same meteor — the same start, the same
 * direction, the same length — because all of it is worked out from the number
 * 6 and nothing else. Every headset on the same step is in the same window.
 *
 * One window, one meteor, and it is over before the window ends: there are
 * never two in the sky at once.
 *
 * ## Where they are allowed
 *
 * High, and mostly ahead and to the right, for two reasons.
 *
 * A meteor must never cross a planet. They are drawn far out on the sky, so a
 * planet would cover one rather than be covered — but a streak that vanishes
 * behind Jupiter and comes out the other side is wrong all the same. The
 * planets of this land never rise above about 25 degrees when you look ahead
 * (the biggest close-up, Jupiter, tops out there; Mars drifting past in the
 * overview comes close). Thirty degrees up and higher is always empty.
 *
 * And in a close-up the far-off Sun hangs up on the left, so the left side
 * only gets the few that pass well above it.
 *
 * Behind the child nothing falls at all: in the overview the big planets swing
 * over their shoulder there.
 *
 * ## What it costs
 *
 * One flat strip, drawn only while a meteor is in the sky — about one second
 * in nine. No pictures to download; the glow is worked out per pixel on a
 * strip a few pixels wide.
 */

import { lessonSeconds, scramble } from './lesson-seconds.js';
import { seeded } from './random.js';
import { pixelsPerRadian } from './view-scale.js';

const RAD = Math.PI / 180;

/** Ahead and to the right, where most of them fall. Degrees: right of straight ahead, and up. */
const MAIN = { azimuth: [12, 78], elevation: [33, 52], floor: 30 };
/** The rest of the front sky, the left included: only high up, clear of the far-off Sun. */
const HIGH = { azimuth: [-100, 12], elevation: [48, 62], floor: 45 };

const UP = new THREE.Vector3(0, 1, 0);
const start = new THREE.Vector3();
const heading = new THREE.Vector3();
const right = new THREE.Vector3();
const up = new THREE.Vector3();
const head = new THREE.Vector3();
const tail = new THREE.Vector3();
const along = new THREE.Vector3();
const across = new THREE.Vector3();
const outward = new THREE.Vector3();
const middle = new THREE.Vector3();

/** A point on the meteor's path, `angle` radians along it from where it began. */
function onPath(angle, target) {
  return target.copy(start).multiplyScalar(Math.cos(angle)).addScaledVector(heading, Math.sin(angle));
}

AFRAME.registerComponent('meteors', {
  schema: {
    /** Seconds in a window. One meteor falls in each. */
    every: { type: 'number', default: 9 },
    /** How late into its window a meteor may start. With `every` at 9 and this at 3, the gap between two is 6 to 12 seconds. */
    late: { type: 'number', default: 3 },
    /** How far out they are drawn, in metres: far enough that leaning does not move them against the stars. */
    radius: { type: 'number', default: 700 },
    /** A different number is a different night's worth of meteors. */
    seed: { type: 'number', default: 7 },
  },

  init() {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(1, 1, 1) },
        uBright: { value: 0 },
        /** How far along the strip the head sits; the rest is room for its glow. */
        uHead: { value: 0.9 },
        /** The strip's length over its width, so the head can be drawn round. */
        uShape: { value: 10 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uBright;
        uniform float uHead;
        uniform float uShape;
        varying vec2 vUv;
        void main() {
          // Along the strip: 0 at the end of the tail, 1 at the head.
          float t = clamp(vUv.x / uHead, 0.0, 1.0);
          // Across it: 0 down the middle, 1 at either edge.
          float v = abs(vUv.y - 0.5) * 2.0;

          // The tail: thin, thinner still towards its end, and fading to
          // nothing there. Soft-edged all the way, so there is no hard line
          // to shimmer as the head turns.
          float width = mix(0.07, 0.24, t);
          float tailLight = exp(-(v * v) / (width * width)) * pow(t, 1.7) * (1.0 - smoothstep(0.985, 1.0, vUv.x / uHead));

          // The head: a small round glow, wider than the tail it leads.
          float ahead = (vUv.x - uHead) * uShape * 2.0;
          float d2 = ahead * ahead + v * v;
          float headLight = exp(-d2 / 0.11) + 0.3 * exp(-d2 / 0.55);

          gl_FragColor = vec4((uColor * tailLight * 0.85 + vec3(headLight)) * uBright, 1.0);
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });

    this.streak = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    this.streak.matrixAutoUpdate = false;
    // It is moved by hand every frame; the box three.js would cull it by is stale.
    this.streak.frustumCulled = false;
    this.streak.visible = false;

    this.window = null;
    this.el.setObject3D('mesh', this.streak);
  },

  /**
   * Everything about the meteor of window `n`, from `n` alone.
   *
   * Called once as each window begins — every nine seconds, not every frame.
   */
  plan(n) {
    const rand = seeded(scramble(n * 7919 + this.data.seed));
    this.window = n;

    this.begins = n * this.data.every + rand() * this.data.late;
    this.life = 0.65 + rand() * 0.55;

    const zone = rand() < 0.75 ? MAIN : HIGH;
    const azimuth = (zone.azimuth[0] + rand() * (zone.azimuth[1] - zone.azimuth[0])) * RAD;
    let elevation = (zone.elevation[0] + rand() * (zone.elevation[1] - zone.elevation[0])) * RAD;

    // Which way it falls: 0 is straight down, and up to 70 degrees off that
    // to either side. Never upwards — a shooting star that climbs is a rocket.
    const lean = (rand() * 2 - 1) * 70 * RAD;

    // One in ten is a big one: brighter, and with further to go.
    const big = rand() < 0.1;
    this.travel = (13 + rand() * 9 + (big ? 5 : 0)) * RAD;
    this.tail = (5 + rand() * 5 + (big ? 3 : 0)) * RAD;
    this.bright = (0.75 + rand() * 0.25) * (big ? 1.3 : 1);

    // Mostly white; a touch of blue-green in some, a touch of gold in others.
    const warm = rand();
    this.streak.material.uniforms.uColor.value.setRGB(
      0.72 + 0.28 * warm, 0.9 + 0.06 * warm, 1.0 - 0.22 * warm
    );

    // Lift the start until the whole fall stays above the floor of its zone.
    for (let attempt = 0; attempt < 4; attempt += 1) {
      start.set(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), -Math.cos(azimuth) * Math.cos(elevation));
      right.crossVectors(start, UP).normalize();
      up.crossVectors(right, start);
      heading.copy(up).multiplyScalar(-Math.cos(lean)).addScaledVector(right, Math.sin(lean));

      const lowest = Math.asin(onPath(this.travel, head).y);
      if (lowest >= zone.floor * RAD) break;
      elevation += zone.floor * RAD - lowest + RAD;
    }

    // Kept on the component: `start` and `heading` above are shared scratch.
    this.from = (this.from ?? new THREE.Vector3()).copy(start);
    this.towards = (this.towards ?? new THREE.Vector3()).copy(heading);
  },

  tick() {
    const now = lessonSeconds();
    const n = Math.floor(now / this.data.every);
    if (n !== this.window) this.plan(n);

    const age = now - this.begins;
    if (age < 0 || age > this.life) {
      this.streak.visible = false;
      return;
    }

    const part = age / this.life;
    start.copy(this.from);
    heading.copy(this.towards);

    // The head runs at a steady pace; the tail starts where the meteor did
    // and is left behind it, up to its full length.
    const headAngle = this.travel * part;
    const tailAngle = Math.max(0, headAngle - this.tail);

    const radius = this.data.radius;
    onPath(headAngle, head).multiplyScalar(radius);
    onPath(tailAngle, tail).multiplyScalar(radius);

    // Never thinner than a few pixels, or on a flat screen it is a line one
    // pixel wide that crawls as it moves.
    const width = Math.max(0.0105, 8 / pixelsPerRadian(this.el.sceneEl)) * radius;

    along.subVectors(head, tail);
    const length = along.length();
    if (length < 1e-3) {
      this.streak.visible = false;
      return;
    }
    along.divideScalar(length);

    // Room past the head for its glow, which is round and wider than the tail.
    const room = width * 0.75;
    const whole = length + room;

    outward.copy(head).normalize();
    across.crossVectors(outward, along).normalize();
    middle.copy(tail).addScaledVector(along, whole / 2);

    this.streak.matrix.makeBasis(along.multiplyScalar(whole), across.multiplyScalar(width), outward).setPosition(middle);
    this.streak.matrixWorldNeedsUpdate = true;

    // Quick to appear, slow to go.
    const fade = Math.min(1, age / 0.07) * (1 - THREE.MathUtils.smoothstep(part, 0.55, 1));
    const uniforms = this.streak.material.uniforms;
    uniforms.uBright.value = this.bright * fade;
    uniforms.uHead.value = length / whole;
    uniforms.uShape.value = whole / width;

    this.streak.visible = true;
  },

  remove() {
    this.streak.geometry.dispose();
    this.streak.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
