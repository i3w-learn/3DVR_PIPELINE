/**
 * The star of "Twinkle Twinkle Little Star", and the little world it shines over.
 *
 *   twinklestar   a gold five-pointed star, drawn in code, in a soft glow,
 *                 with small sparkles round it. It flies from `from` to `to`
 *                 over `over` seconds (after `wait`), growing from `size0` to
 *                 `size1`, and twinkles all the while: it brightens and dims,
 *                 swells and shrinks a little, and turns gently. With `gem`
 *                 it turns, as the voice says "like a diamond", into a cut
 *                 diamond that spins and flashes white.
 *   littleworld   the Earth, small, turning slowly, with its clouds: "up above
 *                 the world so high" is the star high over it.
 *
 * ## One step, one star
 *
 * Each step that shows the star has its own `twinklestar`, whose `from` is the
 * last step's `to`. So the star seems to be one star that goes on from where
 * it was, but a step that is played again (or skipped back to) starts its own
 * flight from its own beginning. Its time is the step's clock
 * (lesson-seconds.js): the same on every headset, and Pause holds it still.
 *
 * Drawn, not downloaded: the free star models are Christmas ornaments, with a
 * hook and a flat face, and a twinkling star must glow from inside, which a
 * model's own material will not do.
 */

import { stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** A soft round glow, and a four-pointed glint, painted once each. */
let glowPicture = null;
function glowTexture() {
  if (glowPicture) return glowPicture;
  const size = 256, mid = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  g.addColorStop(0, 'rgba(255,246,200,0.95)');
  g.addColorStop(0.2, 'rgba(255,220,120,0.55)');
  g.addColorStop(0.55, 'rgba(255,200,90,0.14)');
  g.addColorStop(1, 'rgba(255,200,90,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  glowPicture = new THREE.CanvasTexture(canvas);
  glowPicture.colorSpace = THREE.SRGBColorSpace;
  return glowPicture;
}

let glintPicture = null;
function glintTexture() {
  if (glintPicture) return glintPicture;
  const size = 128, mid = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const dot = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid * 0.35);
  dot.addColorStop(0, 'rgba(255,255,255,1)');
  dot.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = dot;
  ctx.fillRect(0, 0, size, size);
  // The four rays a child draws on a sparkle.
  for (const [w, h] of [[size, 6], [6, size]]) {
    const ray = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
    ray.addColorStop(0, 'rgba(255,255,255,0.95)');
    ray.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = ray;
    ctx.fillRect(mid - w / 2, mid - h / 2, w, h);
  }
  glintPicture = new THREE.CanvasTexture(canvas);
  glintPicture.colorSpace = THREE.SRGBColorSpace;
  return glintPicture;
}

/** A five-pointed star, one metre across, standing up, with rounded edges. */
let starShape = null;
function starGeometry() {
  if (starShape) return starShape;
  const shape = new THREE.Shape();
  const outer = 0.5, inner = 0.22;
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 ? inner : outer;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  shape.closePath();
  starShape = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.045, bevelSegments: 3 });
  starShape.center();
  return starShape;
}

/** A brilliant-cut diamond, one metre across: a flat top, a short crown, a long point below. */
let gemShape = null;
function gemGeometry() {
  if (gemShape) return gemShape;
  const points = [
    new THREE.Vector2(0, -0.62),
    new THREE.Vector2(0.5, 0),
    new THREE.Vector2(0.36, 0.2),
    new THREE.Vector2(0, 0.2),
  ];
  gemShape = new THREE.LatheGeometry(points, 10);
  gemShape.computeVertexNormals();
  gemShape.translate(0, 0.21, 0);
  return gemShape;
}

const vec = (v) => new THREE.Vector3(v.x, v.y, v.z);

AFRAME.registerComponent('twinklestar', {
  schema: {
    /** Where the flight starts and ends, in the lesson's own metres; and how big the star is at each end (metres across). */
    from: { type: 'vec3', default: { x: 0, y: 3, z: -6 } },
    to: { type: 'vec3', default: { x: 0, y: 3, z: -6 } },
    size0: { type: 'number', default: 1 },
    size1: { type: 'number', default: 1 },
    over: { type: 'number', default: 3 },
    wait: { type: 'number', default: 0.3 },
    /** How hard it twinkles, 0 to 1. */
    twinkle: { type: 'number', default: 0.7 },
    /** Turn into a diamond, starting this many seconds into the step (−1: never). */
    gem: { type: 'number', default: -1 },
    /** Start as the diamond and turn back into the star this many seconds into the step (−1: never). */
    unGem: { type: 'number', default: -1 },
    color: { type: 'color', default: '#ffd23f' },
  },

  init() {
    const root = new THREE.Group();
    this.root = root;

    this.body = new THREE.Mesh(starGeometry(), new THREE.MeshStandardMaterial({
      color: this.data.color, emissive: '#ffb300', emissiveIntensity: 1, roughness: 0.35, metalness: 0.25,
    }));
    this.body.castShadow = false;
    root.add(this.body);

    this.diamond = new THREE.Mesh(gemGeometry(), new THREE.MeshStandardMaterial({
      color: '#eaf6ff', emissive: '#9fd4ff', emissiveIntensity: 0.55, roughness: 0.04, metalness: 0.35, flatShading: true,
      transparent: true, opacity: 0.92,
    }));
    this.diamond.visible = false;
    root.add(this.diamond);

    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    root.add(this.glow);

    // Sparkles: glints that wink on and off round the star, each at its own beat.
    const random = seeded(31);
    this.glints = [];
    for (let i = 0; i < 9; i += 1) {
      const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      const a = random() * Math.PI * 2, r = 0.55 + random() * 0.45;
      glint.userData = { at: new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0.1), beat: 1.6 + random() * 2.2, phase: random() * 6.3, size: 0.12 + random() * 0.14 };
      root.add(glint);
      this.glints.push(glint);
    }

    // Its own light, a little: the roof and the words near it go gold as it comes close.
    this.light = new THREE.PointLight(0xffd27a, 0, 6, 2);
    root.add(this.light);

    root.traverse((o) => { o.userData.castShadow = false; o.castShadow = false; });
    this.el.setObject3D('mesh', root);
    this.place = new THREE.Vector3();
  },

  tick() {
    if (!showing(this.el)) return;
    const d = this.data;
    const s = stepSeconds();
    const k = smooth((s - d.wait) / Math.max(0.01, d.over));

    // Where it is and how big. The element's own position is the lesson's
    // origin, so `from` and `to` are measured from there.
    this.place.copy(vec(d.from)).lerp(vec(d.to), k);
    this.root.position.copy(this.place);
    const size = d.size0 + (d.size1 - d.size0) * k;

    // The twinkle: two slow waves and one quick one, so it never looks like a pulse.
    const tw = d.twinkle * (0.5 * Math.sin(s * 2.1) + 0.3 * Math.sin(s * 5.3 + 1.3) + 0.2 * Math.sin(s * 11.7 + 0.4));
    let gemK = d.gem < 0 ? 0 : smooth((s - d.gem) / 1.2);
    if (d.unGem >= 0) gemK = 1 - smooth((s - d.unGem) / 1.2);

    this.body.visible = gemK < 0.99;
    this.body.scale.setScalar(size * (1 + 0.07 * tw) * (1 - gemK));
    this.body.rotation.set(0, 0.35 * Math.sin(s * 0.7), 0.08 * Math.sin(s * 0.9));
    this.body.material.emissiveIntensity = 0.85 + 0.6 * tw;

    this.diamond.visible = gemK > 0.01;
    this.diamond.scale.setScalar(size * 0.95 * gemK);
    this.diamond.rotation.set(0.25, s * 1.1, 0);

    const glowSize = size * (2.6 + 0.5 * tw) * (1 + 0.3 * gemK);
    this.glow.scale.set(glowSize, glowSize, 1);
    this.glow.material.opacity = 0.75 + 0.25 * tw;
    this.glow.material.color.set(gemK > 0.5 ? '#d8efff' : '#ffffff');

    for (const glint of this.glints) {
      const { at, beat, phase, size: g } = glint.userData;
      const on = Math.max(0, Math.sin(s * beat + phase));
      glint.position.copy(at).multiplyScalar(size * (1 + 0.6 * gemK));
      glint.scale.setScalar(size * g * (0.4 + 1.2 * on) * (1 + gemK));
      glint.material.opacity = (0.25 + 0.75 * on) * Math.min(1, d.twinkle + gemK);
      glint.material.rotation = s * 0.6 + phase;
    }

    this.light.intensity = (1.2 + 0.6 * tw) * Math.min(1.4, size);
  },

  remove() {
    this.el.removeObject3D('mesh');
    this.body.material.dispose();
    this.diamond.material.dispose();
    this.glow.material.dispose();
    for (const glint of this.glints) glint.material.dispose();
  },
});

const PLANETS = 'assets/planets';
const textures = new Map();
function texture(name) {
  if (!textures.has(name)) {
    const t = new THREE.TextureLoader().load(`${PLANETS}/${name}`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    textures.set(name, t);
  }
  return textures.get(name);
}

AFRAME.registerComponent('littleworld', {
  schema: {
    radius: { type: 'number', default: 0.6 },
    /** Seconds for one whole turn. */
    turn: { type: 'number', default: 24 },
    /** Seconds into the step before it grows in. */
    wait: { type: 'number', default: 0 },
  },

  init() {
    const { radius } = this.data;
    const root = new THREE.Group();
    this.root = root;
    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 48, 32),
      new THREE.MeshStandardMaterial({ map: texture('earth.webp'), roughness: 0.85, metalness: 0, emissive: '#1d3a66', emissiveIntensity: 0.35 }),
    );
    this.clouds = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.015, 48, 32),
      new THREE.MeshStandardMaterial({ alphaMap: texture('earth-clouds.webp'), color: 0xffffff, transparent: true, depthWrite: false, roughness: 1 }),
    );
    // A blue rim of air, and a lamp of its own so it reads against the night.
    this.air = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#7fb6ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 }));
    this.air.scale.set(radius * 3.1, radius * 3.1, 1);
    this.lamp = new THREE.PointLight(0xdde8ff, 2.2, radius * 6, 2);
    this.lamp.position.set(-radius * 1.6, radius * 1.4, radius * 2.2);
    root.add(this.air, this.ball, this.clouds, this.lamp);
    root.rotation.z = 0.41; // the Earth's tilt
    root.traverse((o) => { o.userData.castShadow = false; o.castShadow = false; });
    this.el.setObject3D('mesh', root);
  },

  tick() {
    if (!showing(this.el)) return;
    const s = stepSeconds();
    const grow = smooth((s - this.data.wait) / 1.2);
    this.root.scale.setScalar(Math.max(0.001, grow));
    const spin = (s / this.data.turn) * Math.PI * 2;
    this.ball.rotation.y = spin + 1.4; // India towards the child at the start
    this.clouds.rotation.y = spin * 1.15 + 1.4;
  },

  remove() {
    this.el.removeObject3D('mesh');
    for (const m of [this.ball, this.clouds]) { m.geometry.dispose(); m.material.dispose(); }
    this.air.material.dispose();
  },
});
