/**
 * The weather of the rainbow lesson: rain from a grey sky, the sun coming
 * out, and the rainbow, one colour at a time.
 *
 * None of these is a thing one downloads. A rainbow is light, rain is ten
 * thousand moving drops and a cloud is mist, and a scanned model of any of
 * them is a lump. So they are drawn here, each as one small batch:
 *
 * - `rainbowband` one band of the bow, or all seven. A step shows the bands
 *   it wants; a band paints itself across the sky when it is shown.
 * - `stormcloud`  a bank of cloud made of soft round puffs.
 * - `rainfall`    falling rain, and where each drop lands: in rainfall.js.
 * - `sunglow`     the sun as the eye sees it: a white disc in a warm glow.
 * - `overcast`    not a thing but a state. While it is shown the sun's light is
 *   turned down and the sky goes grey, so the meadow under the rain cloud is
 *   dull and nothing throws a shadow; when the step that shows it ends, the
 *   light comes back and the shadows with it. That is the lesson's "then the
 *   sun came out", shown on the grass rather than told.
 *
 * A step shows and hides a thing in one frame, and weather does not do that:
 * a cloud that is there one frame and gone the next is a slide, not a sky. So
 * the cloud, the rain and the grey watch whether their entity is being shown,
 * and come and go over a second or so: when the entity is hidden what is left
 * of them is handed to the scene, to finish there.
 *
 * The child is seated at the origin and does not walk, and everything here is
 * far off. So a puff is turned to face the child's seat once, when it is
 * built, and a whole cloud bank is one drawing instruction instead of one for
 * each puff.
 */

import { seeded } from './random.js';
import { RAINBOW } from './rainbow-plan.js';

/** Where the child's eyes are. */
const EYE = new THREE.Vector3(0, 1.25, 0);
const UP = new THREE.Vector3(0, 1, 0);

/** Is this entity, and everything it hangs from, being shown? */
export function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** Nothing here throws or takes a shadow: all of it is light or mist. */
export function noShadow(mesh) {
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

export const smooth = (t) => t * t * (3 - 2 * t);
export const seconds = (dt) => Math.min(dt, 100) / 1000;
/** Move `now` towards `want` (0 or 1) by `step`. */
export const towards = (now, want, step) => (want > now ? Math.min(want, now + step) : Math.max(want, now - step));

/**
 * Something drawn for an entity that may outlast being shown by it: the last
 * of the rain, a cloud that is still clearing. While the entity is shown the
 * thing is part of it, as a thing should be. When the entity is hidden the
 * thing is handed to the scene, at the same spot, so that it is not cut off
 * in one frame; and handed back the next time.
 */
export function hung(el, object) {
  el.object3D.updateWorldMatrix(true, false);
  const home = el.object3D.getWorldPosition(new THREE.Vector3());
  el.object3D.add(object);
  object.visible = false;
  return {
    /** Where it belongs in the world. */
    home,
    /** Is the entity shown now, and is there any of the thing left to draw? */
    show(on, any) {
      const keeper = on ? el.object3D : el.sceneEl.object3D;
      if (object.parent !== keeper) keeper.attach(object);
      object.visible = any;
    },
    takeDown() {
      object.parent?.remove(object);
      object.traverse((part) => {
        part.geometry?.dispose();
        part.material?.dispose();
      });
    },
  };
}

/**
 * Weather that comes and goes: `fade` goes from 0 to 1 while the entity is
 * shown and back when it is not, and the mesh is drawn for as long as there
 * is any of it left.
 */
const drifting = {
  hang(mesh) {
    this.mesh = mesh;
    this.fade = 0;
    this.hung = hung(this.el, new THREE.Group().add(mesh));
  },

  /** Returns how much of it there is, eased; 0 means there is nothing to move or draw. */
  comeAndGo(dt, over) {
    const on = showing(this.el);
    this.fade = towards(this.fade, on ? 1 : 0, seconds(dt) / Math.max(0.01, over));
    this.hung.show(on, this.fade > 0);
    return smooth(this.fade);
  },

  takeDown() {
    this.hung?.takeDown();
    this.hung = null;
    this.mesh = null;
  },
};

/* ------------------------------------------------------------------ rainbow */

/**
 * One band of the rainbow, or all seven (`band: -1`).
 *
 * A flat half ring, standing up and facing the child, with no light on it:
 * a rainbow is not lit by the sun, it *is* the sun's light. Each band is one
 * plain colour so that seven can be counted, and the bow fades out towards
 * its feet, as a real one does where the rain thins.
 *
 * When a step shows it, it paints itself across the sky from the left foot to
 * the right (`sweep` seconds), which is the moment the lesson is for.
 */
AFRAME.registerComponent('rainbowband', {
  schema: {
    /** Which band, counted from the top: 0 is red, 6 is violet. -1 is the whole bow. */
    band: { type: 'int', default: -1 },
    /** Metres from the middle of the foot line to the outer edge of the red band. */
    radius: { type: 'number', default: 40 },
    /** Metres across one band. */
    width: { type: 'number', default: 1.75 },
    opacity: { type: 'number', default: 0.9 },
    /** Seconds it takes to paint itself across the sky when shown. 0: it is simply there. */
    sweep: { type: 'number', default: 1.6 },
  },

  init() {
    this.painted = 1;
    this.onShown = () => { if (this.data.sweep > 0) { this.painted = 0; this.paint(); } };
    this.el.addEventListener('shown', this.onShown);

    const { band, radius, width, opacity } = this.data;
    const bands = band < 0 ? RAINBOW.map((_, i) => i) : [band];
    const SEGMENTS = 96;
    /** The share of the half ring, at each foot, over which the bow fades in. */
    const FEET = 0.14;
    /** The share of a band's width over which the bow's two outside edges go soft. */
    const SOFT = 0.3;

    // Rings of points across the bow, from the outside in: for each band its
    // outer and inner edge, and one more outside the first and inside the
    // last, where the colour fades to nothing.
    const rings = [];
    bands.forEach((i, n) => {
      const colour = new THREE.Color(RAINBOW[i].sky);
      const outer = radius - i * width;
      if (n === 0) rings.push({ r: outer + width * SOFT, colour, alpha: 0 });
      rings.push({ r: outer, colour, alpha: 1 }, { r: outer - width, colour, alpha: 1 });
      if (n === bands.length - 1) rings.push({ r: outer - width - width * SOFT, colour, alpha: 0 });
    });

    const positions = [], colours = [], index = [];
    for (let s = 0; s <= SEGMENTS; s += 1) {
      const t = s / SEGMENTS;
      const angle = Math.PI * (1 - t); // from the left foot over the top to the right
      const fade = smooth(Math.min(1, Math.min(t, 1 - t) / FEET));
      for (const ring of rings) {
        positions.push(Math.cos(angle) * ring.r, Math.sin(angle) * ring.r, 0);
        colours.push(ring.colour.r, ring.colour.g, ring.colour.b, ring.alpha * fade);
      }
    }
    // Segment by segment, so that drawing the first part of the list draws the
    // left part of the bow: that is how it paints itself across. (Between one
    // band's inner ring and the next band's outer ring there is no width, and
    // so nothing is drawn: the colours meet on a line and do not blend.)
    const across = rings.length;
    for (let s = 0; s < SEGMENTS; s += 1) {
      for (let k = 0; k < across - 1; k += 1) {
        const a = s * across + k, b = a + 1, c = a + across, d = c + 1;
        index.push(a, c, b, b, c, d);
      }
    }
    this.perSegment = (across - 1) * 6;
    this.segments = SEGMENTS;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 4));
    geometry.setIndex(index);

    const material = new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, opacity, side: THREE.DoubleSide,
      depthWrite: false, fog: false, toneMapped: false,
    });
    const mesh = noShadow(new THREE.Mesh(geometry, material));
    // One band shown bright lies over the faint whole bow: draw it after.
    mesh.renderOrder = band < 0 ? 2 : 3;
    this.el.setObject3D('mesh', mesh);
  },

  paint() {
    const mesh = this.el.getObject3D('mesh');
    if (!mesh) return;
    // Ease out: quick off the ground, slow to land.
    const eased = 1 - (1 - this.painted) ** 2;
    mesh.geometry.setDrawRange(0, Math.round(eased * this.segments) * this.perSegment);
  },

  tick(time, dt) {
    if (this.painted >= 1 || !showing(this.el)) return;
    this.painted = Math.min(1, this.painted + seconds(dt) / this.data.sweep);
    this.paint();
  },

  remove() {
    this.el.removeEventListener('shown', this.onShown);
    const mesh = this.el.getObject3D('mesh');
    mesh?.geometry.dispose();
    mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* -------------------------------------------------------------------- cloud */

/** One soft round puff, white in the middle and nothing at the rim. Drawn once. */
let puff = null;

function puffTexture() {
  if (puff) return puff;
  const SIZE = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const soft = ctx.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2);
  soft.addColorStop(0, 'rgba(255,255,255,1)');
  soft.addColorStop(0.4, 'rgba(255,255,255,0.86)');
  soft.addColorStop(0.72, 'rgba(255,255,255,0.32)');
  soft.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = soft;
  ctx.fillRect(0, 0, SIZE, SIZE);
  puff = new THREE.CanvasTexture(canvas);
  puff.colorSpace = THREE.SRGBColorSpace;
  return puff;
}

/**
 * A bank of cloud: a heap of soft puffs, dark and flat underneath and paler
 * on top, which is what a rain cloud is to look at from the ground.
 *
 * The puffs are flat discs turned to the child's seat, all in one batch and
 * sorted from the farthest to the nearest so that each lies over the ones
 * behind it.
 */
AFRAME.registerComponent('stormcloud', {
  schema: {
    width: { type: 'number', default: 30 },
    depth: { type: 'number', default: 10 },
    height: { type: 'number', default: 5 },
    puffs: { type: 'int', default: 60 },
    /** Metres across a puff in the middle of the bank; they are smaller at its ends. */
    size: { type: 'number', default: 9 },
    top: { type: 'color', default: '#b3bcc6' },
    base: { type: 'color', default: '#59616b' },
    opacity: { type: 'number', default: 0.96 },
    /** Metres of slow side-to-side drift. */
    drift: { type: 'number', default: 0 },
    /** Seconds it takes to gather, and to clear. */
    gather: { type: 'number', default: 1.4 },
    seed: { type: 'int', default: 1 },
  },

  ...drifting,

  init() {
    this.mesh = null;
    this.time = 0;
  },

  /** Built on the first frame, when the entity knows where in the world it stands. */
  build() {
    const { width, depth, height, puffs, size, opacity, seed } = this.data;
    const random = seeded(seed);
    const top = new THREE.Color(this.data.top), base = new THREE.Color(this.data.base);

    this.el.object3D.updateWorldMatrix(true, false);
    const home = this.el.object3D.getWorldPosition(new THREE.Vector3());

    const list = [];
    for (let i = 0; i < puffs; i += 1) {
      // Thick in the middle, thin at the ends, and most of it low: a flat base.
      const along = (random() + random() + random()) / 3 - 0.5;
      const up = random() ** 1.7;
      const edge = 1 - Math.abs(along) * 1.5;
      const at = new THREE.Vector3(along * width, up * height * Math.max(0.35, edge), (random() - 0.5) * depth);
      const across = size * (0.55 + 0.6 * random()) * Math.max(0.45, edge);
      const shade = base.clone().lerp(top, Math.min(1, Math.max(0, up * 1.15 + (random() - 0.5) * 0.18)));
      list.push({ at, across, shade, far: at.clone().add(home).distanceTo(EYE) });
    }
    list.sort((a, b) => b.far - a.far);

    const positions = [], colours = [], uvs = [], index = [];
    const toEye = new THREE.Vector3(), right = new THREE.Vector3(), upward = new THREE.Vector3();
    list.forEach((p, n) => {
      toEye.copy(EYE).sub(p.at).sub(home).normalize();
      right.crossVectors(UP, toEye).normalize();
      upward.crossVectors(toEye, right).normalize();
      const half = p.across / 2;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        positions.push(
          p.at.x + right.x * sx * half + upward.x * sy * half * 0.72,
          p.at.y + right.y * sx * half + upward.y * sy * half * 0.72,
          p.at.z + right.z * sx * half + upward.z * sy * half * 0.72,
        );
        // The underside of each puff a little darker than its top.
        const lit = sy > 0 ? 1.06 : 0.9;
        colours.push(Math.min(1, p.shade.r * lit), Math.min(1, p.shade.g * lit), Math.min(1, p.shade.b * lit));
        uvs.push((sx + 1) / 2, (sy + 1) / 2);
      }
      const a = n * 4;
      index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    });

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(index);

    const material = new THREE.MeshBasicMaterial({
      map: puffTexture(), vertexColors: true, transparent: true, opacity,
      depthWrite: false, side: THREE.DoubleSide, fog: false,
    });
    const mesh = noShadow(new THREE.Mesh(geometry, material));
    mesh.renderOrder = 4;
    this.hang(mesh);
  },

  tick(time, dt) {
    if (!this.mesh) this.build();
    const there = this.comeAndGo(dt, this.data.gather);
    if (!there) return;
    this.mesh.material.opacity = this.data.opacity * there;
    if (this.data.drift) {
      this.time += seconds(dt);
      this.mesh.position.x = Math.sin(this.time / 9) * this.data.drift;
    }
  },

  remove() { this.takeDown(); },
});

/* ---------------------------------------------------------------------- sun */

/** The sun as it looks in a clear sky: a white-hot disc in a wide warm glow, with a few faint rays. */
let glow = null;

function glowTexture() {
  if (glow) return glow;
  const SIZE = 256, mid = SIZE / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');

  // Faint rays first, so the glow lies over where they meet.
  ctx.translate(mid, mid);
  for (let i = 0; i < 12; i += 1) {
    ctx.rotate(Math.PI / 6);
    const ray = ctx.createLinearGradient(0, 0, mid, 0);
    ray.addColorStop(0, 'rgba(255,236,170,0.34)');
    ray.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(0, -3.2);
    ctx.lineTo(mid * (i % 2 ? 0.78 : 0.98), 0);
    ctx.lineTo(0, 3.2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  const halo = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  halo.addColorStop(0, 'rgba(255,255,255,1)');
  halo.addColorStop(0.19, 'rgba(255,255,244,1)');
  halo.addColorStop(0.23, 'rgba(255,238,150,0.85)');
  halo.addColorStop(0.42, 'rgba(255,214,96,0.32)');
  halo.addColorStop(0.7, 'rgba(255,200,80,0.1)');
  halo.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, SIZE, SIZE);

  glow = new THREE.CanvasTexture(canvas);
  glow.colorSpace = THREE.SRGBColorSpace;
  return glow;
}

/**
 * The sun, as a thing in the sky a step can show and name.
 *
 * `radius` is the disc's, in metres; the glow round it is five times as wide.
 * It comes up gently when shown (`rise` seconds), as the sun does from behind
 * a cloud, and breathes a very little so it is alive.
 */
AFRAME.registerComponent('sunglow', {
  schema: {
    radius: { type: 'number', default: 4 },
    rise: { type: 'number', default: 1.6 },
  },

  init() {
    const material = new THREE.SpriteMaterial({
      map: glowTexture(), transparent: true, depthWrite: false, fog: false, toneMapped: false,
    });
    this.sprite = new THREE.Sprite(material);
    this.sprite.renderOrder = 1;
    this.el.setObject3D('mesh', this.sprite);
    this.risen = 1;
    this.time = 0;
    this.size(1);
    this.onShown = () => { this.risen = 0; this.sprite.material.opacity = 0; };
    this.el.addEventListener('shown', this.onShown);
  },

  /** The disc is the middle fifth of the picture. */
  size(breath) {
    this.sprite.scale.setScalar(((this.data.radius * 2) / 0.21) * breath);
  },

  tick(time, dt) {
    if (!showing(this.el)) return;
    this.time += seconds(dt);
    this.risen = Math.min(1, this.risen + seconds(dt) / Math.max(0.01, this.data.rise));
    this.sprite.material.opacity = smooth(this.risen);
    this.size(1 + Math.sin(this.time * 0.9) * 0.02);
  },

  remove() {
    this.el.removeEventListener('shown', this.onShown);
    this.sprite.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- overcast */

/**
 * A grey sky, for as long as a step shows it.
 *
 * While it is shown it turns the land's sun light down to a glimmer, turns
 * the sky's own light up (under cloud the light comes from the whole sky, not
 * from one side), and draws a grey veil over the sky itself. The meadow goes
 * flat, dull and shadowless under the rain, but not dark. When it is no
 * longer shown it lets the sun back over a second or so, and the shadows come
 * out with it.
 *
 * The land's own lights are left as the land set them: this remembers what
 * they were at the moment it starts to change them, and puts exactly that
 * back when it has finished or is taken away.
 */
AFRAME.registerComponent('overcast', {
  schema: {
    /** What is left of the sun's light, and how many times stronger the sky's own light becomes. */
    sun: { type: 'number', default: 0.05 },
    light: { type: 'number', default: 2.5 },
    /** How bright the ponds and puddles are left, as a share of what they were. */
    water: { type: 'number', default: 0.66 },
    /** The veil over the sky: its colour, and how much of the sky it hides. */
    color: { type: 'color', default: '#8f99a4' },
    veil: { type: 'number', default: 0.82 },
    /** Seconds the change takes, each way. */
    ease: { type: 'number', default: 1.4 },
  },

  ...drifting,

  init() {
    this.was = null;
    // The veil is a great ball round the whole land, seen from inside. Only
    // the sky shows through it: the hills and trees are nearer and hide it.
    const veil = new THREE.Mesh(
      new THREE.SphereGeometry(400, 24, 12),
      new THREE.MeshBasicMaterial({
        color: this.data.color, side: THREE.BackSide, transparent: true, opacity: 0,
        depthWrite: false, fog: false,
      }),
    );
    veil.renderOrder = 0;
    this.hang(noShadow(veil));
  },

  sunLight() {
    return document.querySelector('#sun')?.getObject3D('light');
  },

  /** Put the land's own light back, exactly. */
  restore() {
    if (!this.was) return;
    const sun = this.sunLight();
    if (sun) sun.intensity = this.was.sun;
    this.el.sceneEl.object3D.environmentIntensity = this.was.light;
    for (const water of this.was.waters) {
      water.uDim.value = 1;
      water.uSunColour.value.copy(water.sunColour);
    }
    this.was = null;
  },

  tick(time, dt) {
    if (!this.mesh) return;
    if (this.fade === 0 && !showing(this.el)) return;

    const scene = this.el.sceneEl.object3D;
    const sun = this.sunLight();
    // Remember the land's light at the moment this starts to change it.
    if (!this.was) {
      const waters = [...this.el.sceneEl.querySelectorAll('[waterbody]')]
        .map((el) => el.components.waterbody?.uniforms).filter(Boolean)
        .map(({ uDim, uSunColour }) => ({ uDim, uSunColour, sunColour: uSunColour.value.clone() }));
      this.was = { sun: sun?.intensity ?? 0, light: scene.environmentIntensity ?? 1, waters };
    }

    const grey = this.comeAndGo(dt, this.data.ease);
    if (!grey) { this.restore(); return; }

    const mixed = (share) => 1 + (share - 1) * grey;
    if (sun) sun.intensity = this.was.sun * mixed(this.data.sun);
    scene.environmentIntensity = this.was.light * mixed(this.data.light);
    // A pond mirrors the land's own bright sky: under cloud it is duller, and the sun does not glint off it.
    for (const { uDim, uSunColour, sunColour } of this.was.waters) {
      uDim.value = mixed(this.data.water);
      uSunColour.value.copy(sunColour).multiplyScalar(1 - grey);
    }
    this.mesh.material.opacity = this.data.veil * grey;
    // The teacher's "eyes on me" turns the sky black; the veil must not paint it grey again.
    this.mesh.visible = !scene.background?.isColor;
  },

  remove() {
    this.restore();
    this.takeDown();
  },
});
