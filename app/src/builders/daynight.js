/**
 * A whole day over the land, from first light to night and back to morning.
 *
 *   skytime    the hour of the day, while a step shows it: the sun comes up
 *              on the child's left, climbs, crosses in front of them and goes
 *              down on their right; the sky goes pink, blue, orange, dark; the
 *              moon and the stars come out. The land's own sun light goes
 *              with it, so the shadows on the roof swing round as the sun
 *              moves and fade at dusk.
 *   kiteline   the string from a child's hand up to a kite that is flying.
 *   quilt      a folded-back village quilt (razai) and a pillow on a cot,
 *              over a child who is lying down to sleep.
 *   sleepz     "Z z z" rising from a sleeper's head, as a picture book draws it.
 *
 * ## The hour is a sum of the step's seconds
 *
 * Each step that shows a `skytime` says which hour the sky is at when the
 * step begins (`from`), which it comes to (`to`) and how many seconds it takes
 * (`over`). So the sunrise of the "morning" step is the same on every headset,
 * stops when the teacher pauses and goes on when she lets it go
 * (lesson-seconds.js). The next step's `from` is this one's `to`, so the sky
 * goes on from where it was; a step that skips back simply starts at its own
 * hour.
 *
 * Only one `skytime` is shown at a time, and the sky is one thing in the
 * scene, shared by all of them: whichever is shown says what hour it is. When
 * the lesson is taken down the land's lights are put back as they were.
 *
 * It is dusk-blue at night and not black, as in `nightfall`: a child of three
 * is sitting inside it, and the roof, the moon and the words must all be plain
 * to see.
 */

import { paintMoon } from './nightfall.js';
import { seeded } from './random.js';
import { lessonSeconds, stepSeconds } from './lesson-seconds.js';

const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const ramp = (a, b, x) => smooth((x - a) / (b - a));

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/* ------------------------------------------------------------- the day plan */

/** Sunrise and sunset, in hours, and how the sun goes across the sky between them. */
const RISE = 6.2;
const SET = 18.2;
/** How high it climbs at noon, and how far round to each side it rises and sets (degrees). */
const NOON_HIGH = 56;
const SWING = 38;

/** Where the sun is at hour `h`: degrees up from the horizon, and round from straight ahead (left is minus). */
export function sunAt(h) {
  const day = ((h % 24) + 24) % 24;
  const share = (day - RISE) / (SET - RISE);
  return { up: NOON_HIGH * Math.sin(Math.PI * share), round: -SWING + 2 * SWING * share };
}

/** A direction from the child's seat, from degrees up and degrees round (0 is straight ahead, −z). */
function direction(up, round, out = new THREE.Vector3()) {
  return out.set(Math.sin(round * DEG) * Math.cos(up * DEG), Math.sin(up * DEG), -Math.cos(round * DEG) * Math.cos(up * DEG));
}

/** The moon hangs here all night: in front and a little to the right, high enough to clear the roofs. */
const MOON = { up: 30, round: 16 };

/**
 * The look of the sky through the day. Each key is an hour; between two keys
 * every number is eased and every colour mixed. `veil` is how much of the
 * photographed sky is painted over; `top` and `low` are the paint overhead
 * and at the horizon; `glow` is the warm light round the sun.
 */
const KEYS = [
  { h: 0, veil: 0.96, top: '#0b1640', low: '#2f4382', glow: '#ffb070', glowing: 0, stars: 1, moon: 1 },
  { h: 4.9, veil: 0.96, top: '#0b1640', low: '#2f4382', glow: '#ffb070', glowing: 0, stars: 1, moon: 1 },
  { h: 5.6, veil: 0.92, top: '#1a2b66', low: '#c98a86', glow: '#ff9a6a', glowing: 0.45, stars: 0.55, moon: 0.35 },
  { h: 6.4, veil: 0.6, top: '#4a6fb5', low: '#ffb27a', glow: '#ffb060', glowing: 0.95, stars: 0, moon: 0 },
  { h: 7.6, veil: 0.2, top: '#7ea6dc', low: '#ffe3b8', glow: '#fff0c0', glowing: 0.4, stars: 0, moon: 0 },
  { h: 9, veil: 0, top: '#7ea6dc', low: '#dfeaf2', glow: '#fff6dc', glowing: 0.18, stars: 0, moon: 0 },
  { h: 16, veil: 0, top: '#7ea6dc', low: '#dfeaf2', glow: '#fff6dc', glowing: 0.18, stars: 0, moon: 0 },
  { h: 17.2, veil: 0.22, top: '#8aaedc', low: '#ffd59c', glow: '#ffc070', glowing: 0.5, stars: 0, moon: 0 },
  { h: 18, veil: 0.62, top: '#44609e', low: '#ff8a4a', glow: '#ff7a3a', glowing: 1, stars: 0, moon: 0 },
  { h: 18.8, veil: 0.86, top: '#22346f', low: '#c0607a', glow: '#ff6a4a', glowing: 0.5, stars: 0.35, moon: 0.4 },
  { h: 20, veil: 0.96, top: '#0b1640', low: '#2f4382', glow: '#ffb070', glowing: 0, stars: 1, moon: 1 },
  { h: 24, veil: 0.96, top: '#0b1640', low: '#2f4382', glow: '#ffb070', glowing: 0, stars: 1, moon: 1 },
];
const COLOURS = ['top', 'low', 'glow'];
const NUMBERS = ['veil', 'glowing', 'stars', 'moon'];
const keyed = KEYS.map((key) => ({ ...key, ...Object.fromEntries(COLOURS.map((c) => [c, new THREE.Color(key[c])])) }));

/** The sky's look at hour `h`, written into `out`. */
function lookAt(h, out) {
  const day = ((h % 24) + 24) % 24;
  let i = 0;
  while (i < keyed.length - 2 && day >= keyed[i + 1].h) i += 1;
  const a = keyed[i], b = keyed[i + 1];
  const k = smooth((day - a.h) / (b.h - a.h));
  for (const n of NUMBERS) out[n] = a[n] + (b[n] - a[n]) * k;
  for (const c of COLOURS) (out[c] ??= new THREE.Color()).copy(a[c]).lerp(b[c], k);
  return out;
}

/* ------------------------------------------------------------------ pictures */

/** The sun: a white-hot disc in a soft warm glow. Painted once; tinted by its material. */
let sunPicture = null;
function paintSun() {
  if (sunPicture) return sunPicture;
  const SIZE = 256, mid = SIZE / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.15, 'rgba(255,255,250,1)');
  glow.addColorStop(0.19, 'rgba(255,240,200,0.75)');
  glow.addColorStop(0.35, 'rgba(255,220,160,0.28)');
  glow.addColorStop(0.65, 'rgba(255,200,140,0.07)');
  glow.addColorStop(1, 'rgba(255,200,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SIZE, SIZE);
  sunPicture = new THREE.CanvasTexture(canvas);
  sunPicture.colorSpace = THREE.SRGBColorSpace;
  return sunPicture;
}

/** A twinkling star as a child draws one: a bright point with four soft rays. */
let starPicture = null;
function paintStar() {
  if (starPicture) return starPicture;
  const SIZE = 128, mid = SIZE / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const core = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid * 0.5);
  core.addColorStop(0, 'rgba(255,255,255,1)');
  core.addColorStop(0.25, 'rgba(255,250,225,0.85)');
  core.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.globalCompositeOperation = 'lighter';
  for (const [w, h] of [[mid * 0.07, mid * 0.95], [mid * 0.95, mid * 0.07]]) {
    const ray = ctx.createRadialGradient(mid, mid, 0, mid, mid, Math.max(w, h));
    ray.addColorStop(0, 'rgba(255,252,235,0.9)');
    ray.addColorStop(1, 'rgba(255,252,235,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.ellipse(mid, mid, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  starPicture = new THREE.CanvasTexture(canvas);
  starPicture.colorSpace = THREE.SRGBColorSpace;
  return starPicture;
}

/* ---------------------------------------------------------------- the sky */

const VEIL_VERTEX = `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const VEIL_FRAGMENT = `
  uniform vec3 uTop, uLow, uGlow, uSun;
  uniform float uVeil, uGlowing;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float up = clamp(d.y, 0.0, 1.0);
    vec3 paint = mix(uLow, uTop, pow(clamp(up * 1.7, 0.0, 1.0), 0.65));
    float near = max(dot(d, uSun), 0.0);
    // A wide warm wash low round the sun, and a tighter bright one close to it.
    float wash = pow(near, 4.0) * (1.0 - up * 0.6);
    float close = pow(near, 40.0);
    vec3 colour = paint + uGlow * uGlowing * (wash * 0.55 + close * 0.6);
    float alpha = clamp(uVeil + uGlowing * (wash * 0.45 + close * 0.5) * (1.0 - uVeil), 0.0, 1.0);
    gl_FragColor = vec4(colour, alpha);
  }
`;

/**
 * The one sky of the scene. Built by the first `skytime` and taken down with
 * the last; every `skytime` shown tells it the hour.
 */
class Sky {
  constructor(sceneEl) {
    this.sceneEl = sceneEl;
    this.users = 0;
    this.was = null;
    this.look = {};
    this.hour = null;
    this.group = new THREE.Group();

    this.veil = new THREE.Mesh(
      new THREE.SphereGeometry(380, 40, 24),
      new THREE.ShaderMaterial({
        vertexShader: VEIL_VERTEX, fragmentShader: VEIL_FRAGMENT,
        uniforms: {
          uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
          uSun: { value: new THREE.Vector3(0, 1, 0) }, uVeil: { value: 0 }, uGlowing: { value: 0 },
        },
        side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
      }),
    );

    // The stars: many faint points, and a few big ones that twinkle when they are named.
    const random = seeded(21);
    const COUNT = 700;
    const places = new Float32Array(COUNT * 3);
    this.starBright = new Float32Array(COUNT);
    this.starBeat = new Float32Array(COUNT * 2);
    for (let i = 0; i < COUNT; i += 1) {
      const round = random() * Math.PI * 2, h = 0.08 + random() ** 0.85 * 0.92;
      const out = Math.sqrt(1 - h * h) * 360;
      places.set([Math.cos(round) * out, h * 360, Math.sin(round) * out], i * 3);
      this.starBright[i] = 0.35 + random() ** 3 * 0.65;
      this.starBeat[i * 2] = 0.6 + random() * 2.2;
      this.starBeat[i * 2 + 1] = random() * 6.3;
    }
    const field = new THREE.BufferGeometry();
    field.setAttribute('position', new THREE.BufferAttribute(places, 3));
    field.setAttribute('color', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
    this.stars = new THREE.Points(field, new THREE.PointsMaterial({
      size: 2.4, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false,
    }));

    // The big ones are spread over the part of the sky in front of the child, above the roofs.
    this.sparkles = [];
    for (let i = 0; i < 26; i += 1) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: paintStar(), transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending,
      }));
      const dir = direction(14 + random() * 46, -75 + random() * 150);
      // Not on top of the moon.
      const moonDir = direction(MOON.up, MOON.round);
      if (dir.angleTo(moonDir) < 0.2) dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.35);
      sprite.position.copy(dir).multiplyScalar(320);
      sprite.userData.size = 4.5 + random() * 5;
      sprite.userData.beat = [1.1 + random() * 1.6, random() * 6.3];
      this.sparkles.push(sprite);
    }

    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: paintMoon(), transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
    direction(MOON.up, MOON.round, this.moon.position).multiplyScalar(300);
    this.moonSize = (13 * 512) / 184;

    this.sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: paintSun(), transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
    // The disc is the middle 30% of the picture: about 5 degrees across, a sun a child can find.
    this.sunSize = (330 * Math.tan(2.6 * DEG) * 2) / 0.3;

    [this.veil, this.stars, ...this.sparkles, this.moon, this.sun].forEach((one, i) => {
      one.renderOrder = -12 + Math.min(i, 4);
      one.frustumCulled = false;
      one.userData.castShadow = false;
      this.group.add(one);
    });
    this.group.visible = false;
    sceneEl.object3D.add(this.group);

    this.sunDir = new THREE.Vector3();
    this.moonDir = direction(MOON.up, MOON.round);
    this.lightDir = new THREE.Vector3();
    this.moonlight = new THREE.Color('#a9c4ff');
    this.dawnlight = new THREE.Color('#ff9a55');
    this.noonlight = new THREE.Color('#fff8e8');
    this.nightHaze = new THREE.Color('#243466');
    this.colour = new THREE.Color();
  }

  sunEl() { return document.querySelector('#sun'); }
  fillEl() { return document.querySelector('#sun-sky'); }

  /** Remember the land's own lights, the first time the sky changes them. */
  remember() {
    if (this.was) return;
    const scene = this.sceneEl.object3D;
    const sunEl = this.sunEl(), sun = sunEl?.getObject3D('light'), fill = this.fillEl()?.getObject3D('light');
    this.was = {
      place: sunEl?.object3D.position.clone(),
      sun: sun?.intensity ?? 0, colour: sun?.color.clone(),
      fill: fill?.intensity ?? 0,
      light: scene.environmentIntensity ?? 1,
      fog: scene.fog?.color.clone() ?? null,
    };
  }

  restore() {
    if (!this.was) return;
    const { was } = this;
    const scene = this.sceneEl.object3D;
    const sunEl = this.sunEl(), sun = sunEl?.getObject3D('light'), fill = this.fillEl()?.getObject3D('light');
    if (sunEl && was.place) sunEl.object3D.position.copy(was.place);
    if (sun) { sun.intensity = was.sun; sun.color.copy(was.colour); }
    if (fill) fill.intensity = was.fill;
    scene.environmentIntensity = was.light;
    if (scene.fog && was.fog) scene.fog.color.copy(was.fog);
    this.was = null;
    this.hour = null;
    this.group.visible = false;
  }

  /** Set the whole sky, and the land's light, to hour `h`. `boost` brings the moon or the stars forward. */
  show(h, boost) {
    this.remember();
    this.hour = h;
    const { was, look } = this;
    const scene = this.sceneEl.object3D;
    lookAt(h, look);

    const { up, round } = sunAt(h);
    direction(up, round, this.sunDir);

    // The sky.
    const u = this.veil.material.uniforms;
    u.uTop.value.copy(look.top);
    u.uLow.value.copy(look.low);
    u.uGlow.value.copy(look.glow);
    u.uSun.value.copy(this.sunDir);
    u.uVeil.value = look.veil;
    u.uGlowing.value = look.glowing * ramp(-8, 2, up);
    this.group.visible = true;

    // The sun: gone under the roofs on the far side when it is down.
    this.sun.position.copy(this.sunDir).multiplyScalar(330);
    this.sun.material.opacity = ramp(-2.5, 1.5, up);
    this.sun.material.color.copy(this.dawnlight).lerp(this.noonlight, ramp(3, 22, up));
    this.sun.scale.setScalar(this.sunSize * (1 + 0.25 * (1 - ramp(2, 20, up))));

    // The moon and the stars.
    const night = look.veil;
    const t = lessonSeconds();
    this.moon.material.opacity = look.moon;
    this.moon.scale.setScalar(this.moonSize * (1 + 0.3 * boost.moon));
    this.stars.material.opacity = look.stars;
    this.stars.material.size = 2.4 + boost.stars * 1.4;
    const tint = this.stars.geometry.getAttribute('color');
    for (let i = 0; i < tint.count; i += 1) {
      const beat = this.starBeat[i * 2], phase = this.starBeat[i * 2 + 1];
      const flicker = 1 - (0.25 + 0.45 * boost.stars) * (0.5 + 0.5 * Math.sin(t * beat * 2.4 + phase));
      const b = this.starBright[i] * flicker;
      tint.setXYZ(i, b, b, b * 0.97);
    }
    tint.needsUpdate = true;
    for (const s of this.sparkles) {
      const [beat, phase] = s.userData.beat;
      const twinkle = 0.55 + 0.45 * Math.sin(t * beat * 2 + phase);
      s.material.opacity = look.stars * boost.stars * (0.35 + 0.65 * twinkle);
      s.scale.setScalar(s.userData.size * (0.75 + 0.35 * twinkle));
    }

    // The land's light: the sun's, turning orange low down and fading below
    // the roofs, then the moon's, pale blue.
    const sunEl = this.sunEl(), sun = sunEl?.getObject3D('light'), fill = this.fillEl()?.getObject3D('light');
    const daylight = ramp(-4, 3, up);
    if (sunEl && was.place) {
      this.lightDir.copy(this.moonDir).lerp(this.sunDir, daylight).normalize();
      // Never quite flat: a sun on the horizon lights only the tops of walls.
      if (this.lightDir.y < 0.12) { this.lightDir.y = 0.12; this.lightDir.normalize(); }
      sunEl.object3D.position.copy(this.lightDir).multiplyScalar(was.place.length());
    }
    if (sun) {
      const sunStrength = was.sun * (0.25 + 0.75 * ramp(0, 18, up)) * daylight;
      const moonStrength = was.sun * 0.6 * (1 - daylight) * look.moon;
      sun.intensity = sunStrength + moonStrength;
      this.colour.copy(this.dawnlight).lerp(was.colour, ramp(4, 24, up));
      sun.color.copy(this.moonlight).lerp(this.colour, daylight);
    }
    const dim = 1 - night * 0.58;
    if (fill) fill.intensity = was.fill * dim;
    scene.environmentIntensity = was.light * dim;
    if (scene.fog && was.fog) scene.fog.color.copy(was.fog).lerp(look.low, look.veil * 0.5).lerp(this.nightHaze, night * 0.6);

    // The teacher's "eyes on me" turns the whole view black: no sky then.
    if (scene.background?.isColor) this.group.visible = false;
  }

  dispose() {
    this.restore();
    this.group.parent?.remove(this.group);
    this.veil.geometry.dispose();
    this.veil.material.dispose();
    this.stars.geometry.dispose();
    for (const one of [this.stars, this.moon, this.sun, ...this.sparkles]) one.material.dispose();
  }
}

/** The scene's sky, made when the first `skytime` needs it. */
const skies = new Map();
function skyOf(sceneEl) {
  if (!skies.has(sceneEl)) skies.set(sceneEl, new Sky(sceneEl));
  return skies.get(sceneEl);
}

AFRAME.registerComponent('skytime', {
  schema: {
    /** The hour when the step begins, and the hour it comes to. 0–24, or past 24 for the next morning. */
    from: { type: 'number', default: 12 },
    to: { type: 'number', default: 12 },
    /** Seconds the sky takes to get there, after waiting `wait`. */
    over: { type: 'number', default: 5 },
    wait: { type: 'number', default: 0.5 },
    /** 0 to 1: bring the moon (bigger) or the stars (twinkling, with big bright ones) forward. */
    moon: { type: 'number', default: 0 },
    stars: { type: 'number', default: 0 },
  },

  init() {
    this.sky = skyOf(this.el.sceneEl);
    this.sky.users += 1;
    this.boost = { moon: 0, stars: 0 };
  },

  tick() {
    if (!showing(this.el)) return;
    const { from, to, over, wait } = this.data;
    const k = smooth((stepSeconds() - wait) / Math.max(0.01, over));
    // The moon and the stars come forward only once the night has come.
    const settle = smooth((stepSeconds() - wait) / 1.5);
    this.boost.moon = this.data.moon * settle;
    this.boost.stars = this.data.stars * settle;
    this.sky.show(from + (to - from) * k, this.boost);
  },

  remove() {
    this.sky.users -= 1;
    if (this.sky.users > 0) return;
    this.sky.dispose();
    skies.delete(this.el.sceneEl);
  },
});

/* ---------------------------------------------------------------- kiteline */

/**
 * A kite's string: from the hand that holds it, up in a long soft curve to the
 * kite, wherever the kite has blown to this moment. The kite is its own lesson
 * object (it flies by `perform`); this only finds it by id.
 */
AFRAME.registerComponent('kiteline', {
  schema: {
    kite: { type: 'string', default: '' },
    /** How far the middle of the string hangs below a straight line, as a share of its length. */
    sag: { type: 'number', default: 0.08 },
    color: { type: 'color', default: '#f4f0e6' },
  },

  init() {
    const POINTS = 32;
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(POINTS * 3), 3));
    this.line = new THREE.Line(this.geometry, new THREE.LineBasicMaterial({ color: this.data.color }));
    this.line.frustumCulled = false;
    this.line.userData.castShadow = false;
    this.el.setObject3D('mesh', this.line);
    this.to = new THREE.Vector3();
  },

  tick() {
    if (!showing(this.el)) return;
    const kite = document.getElementById(this.data.kite);
    if (!kite) return;
    kite.object3D.getWorldPosition(this.to);
    this.el.object3D.worldToLocal(this.to);
    const place = this.geometry.getAttribute('position');
    const n = place.count;
    const long = this.to.length();
    for (let i = 0; i < n; i += 1) {
      const k = i / (n - 1);
      const droop = Math.sin(Math.PI * k) * long * this.data.sag;
      place.setXYZ(i, this.to.x * k, this.to.y * k - droop, this.to.z * k);
    }
    place.needsUpdate = true;
  },

  remove() {
    this.geometry.dispose();
    this.line.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------- quilt */

/** A village razai: deep red, with a border and rows of little printed flowers. */
function quiltPicture() {
  const W = 512, H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b8323a';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.strokeStyle = '#2f6b4f';
  ctx.lineWidth = 6;
  ctx.strokeRect(34, 34, W - 68, H - 68);
  const random = seeded(7);
  for (let y = 70; y < H - 50; y += 52) {
    for (let x = 70 + ((y / 52) % 2) * 26; x < W - 50; x += 52) {
      ctx.fillStyle = '#f6d77a';
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2 + random() * 0.2;
        ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 5, 3.4, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#2f6b4f';
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * The quilt over a sleeping child, and the pillow under their head. Laid out
 * along the entity's own x (head at +x), on the cot's webbing at the
 * entity's height. The child's body is a soft rise under the quilt; the head
 * and shoulders are the model's own, out on the pillow.
 */
AFRAME.registerComponent('quilt', {
  schema: {
    length: { type: 'number', default: 1.05 },
    width: { type: 'number', default: 0.78 },
    /** How high the body raises the quilt, and where along it the body lies. */
    rise: { type: 'number', default: 0.13 },
    pillow: { type: 'number', default: 0.62 },
  },

  init() {
    const { length: L, width: W, rise, pillow } = this.data;
    const group = new THREE.Group();

    // A sheet of cloth, bent over the body: highest along the middle, falling
    // to the cot at the sides and over the edges, with a few soft folds.
    const SX = 48, SZ = 28;
    const geometry = new THREE.PlaneGeometry(L, W * 1.3, SX, SZ);
    geometry.rotateX(-Math.PI / 2);
    const place = geometry.getAttribute('position');
    for (let i = 0; i < place.count; i += 1) {
      const x = place.getX(i), z = place.getZ(i);
      const along = x / L + 0.5; // 0 at the feet, 1 at the shoulders
      const across = Math.abs(z) / (W * 0.65);
      // The body: a long hump, a little lower at the feet.
      const body = Math.exp(-((z / (W * 0.3)) ** 4)) * rise * (0.75 + 0.25 * along);
      // Past the cot's edge the quilt hangs down.
      const over = Math.max(0, across - 0.77) / 0.23;
      const folds = Math.sin(x * 23 + z * 4) * 0.008 + Math.sin(z * 31) * 0.005;
      place.setY(i, 0.035 + body + folds - over * over * 0.16);
      place.setZ(i, z * (1 - over * 0.22));
    }
    geometry.computeVertexNormals();
    const cloth = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: quiltPicture(), roughness: 0.92, side: THREE.DoubleSide }));
    cloth.castShadow = true;
    cloth.receiveShadow = true;
    group.add(cloth);

    // The turned-back top edge, a roll of the quilt's white lining under the chin.
    const fold = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.022, W * 0.95, 6, 12),
      new THREE.MeshStandardMaterial({ color: '#e8c35a', roughness: 0.9 }),
    );
    fold.rotation.x = Math.PI / 2;
    fold.position.set(L / 2 - 0.015, 0.03 + rise * 0.62, 0);
    fold.castShadow = true;
    group.add(fold);

    // The pillow: a soft white bolster, a little squashed.
    const bolster = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 24, 16),
      new THREE.MeshStandardMaterial({ color: '#f6f1e4', roughness: 0.85 }),
    );
    bolster.scale.set(0.3, 0.075, pillow);
    bolster.position.set(L / 2 + 0.12, 0.04, 0);
    bolster.castShadow = true;
    bolster.receiveShadow = true;
    group.add(bolster);

    this.el.setObject3D('mesh', group);
    this.group = group;
  },

  remove() {
    this.group.traverse((part) => {
      part.geometry?.dispose();
      part.material?.map?.dispose();
      part.material?.dispose();
    });
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------ sleepz */

function zPicture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 104px "Noto Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#1d2a5c';
  ctx.strokeText('Z', 64, 68);
  ctx.fillStyle = '#fff6c8';
  ctx.fillText('Z', 64, 68);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** "Z z z": three letters that float up from a sleeper's head, grow and fade, one after another. */
AFRAME.registerComponent('sleepz', {
  schema: {
    size: { type: 'number', default: 0.22 },
    rise: { type: 'number', default: 0.9 },
    every: { type: 'number', default: 3.6 },
  },

  init() {
    this.map = zPicture();
    this.letters = [0, 1, 2].map(() => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.map, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
      sprite.userData.castShadow = false;
      sprite.renderOrder = 5;
      return sprite;
    });
    const group = new THREE.Group();
    group.add(...this.letters);
    this.el.setObject3D('mesh', group);
    this.group = group;
  },

  tick() {
    if (!showing(this.el)) return;
    const { size, rise, every } = this.data;
    const t = stepSeconds();
    this.letters.forEach((sprite, i) => {
      const k = (((t / every) + i / 3) % 1 + 1) % 1;
      sprite.position.set(Math.sin(k * Math.PI * 2) * 0.08 + k * 0.25, k * rise, 0);
      sprite.scale.setScalar(size * (0.5 + k * 0.9));
      sprite.material.opacity = Math.min(1, k * 6) * (1 - smooth((k - 0.65) / 0.35));
    });
  },

  remove() {
    for (const sprite of this.letters) sprite.material.dispose();
    this.map.dispose();
    this.el.removeObject3D('mesh');
  },
});
