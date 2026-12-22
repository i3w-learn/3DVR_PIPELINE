/**
 * Night, for as long as a step shows it.
 *
 *   nightfall   the sun goes down, the moon comes up and the stars come out
 *   fireflies   small warm lights wandering over the reeds
 *
 * "The owl is awake at night" said over an owl in bright sunshine is a
 * sentence with nothing behind it. So for that one step the land goes dark:
 * its sun is turned to the pale blue of moonlight, the sky's own light goes
 * down, the haze far off turns to night, and a dark sky full of stars with a
 * big moon is drawn over the photographed one. When the step is over the day
 * comes back as it was.
 *
 * It is dusk-blue and not black on purpose. A child of three is sitting inside
 * this, and the owl, its name and the shore must all be plain to see.
 *
 * Like `overcast` (rainbow.js) it leaves the land's own lights as the land set
 * them: it remembers them at the moment it starts and puts exactly that back.
 */

import { seeded } from './random.js';
import { lessonSeconds } from './lesson-seconds.js';

const smooth = (t) => t * t * (3 - 2 * t);

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** The moon as it looks from a field: a bright disc with its grey seas, in a wide soft glow. Painted once. */
let moonPicture = null;
export function paintMoon() {
  if (moonPicture) return moonPicture;
  const SIZE = 512, mid = SIZE / 2, R = 92;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const halo = ctx.createRadialGradient(mid, mid, R * 0.9, mid, mid, mid);
  halo.addColorStop(0, 'rgba(226,236,255,0.62)');
  halo.addColorStop(0.16, 'rgba(206,222,255,0.28)');
  halo.addColorStop(0.5, 'rgba(180,204,255,0.08)');
  halo.addColorStop(1, 'rgba(180,204,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.save();
  ctx.beginPath(); ctx.arc(mid, mid, R, 0, Math.PI * 2); ctx.clip();
  const face = ctx.createRadialGradient(mid - 18, mid - 20, 10, mid, mid, R);
  face.addColorStop(0, '#fffef4'); face.addColorStop(0.8, '#f3efdc'); face.addColorStop(1, '#d9d6c8');
  ctx.fillStyle = face;
  ctx.fillRect(0, 0, SIZE, SIZE);
  const random = seeded(12);
  ctx.fillStyle = 'rgba(150,152,160,0.34)';
  for (const [x, y, r] of [[-30, -26, 25], [-2, -38, 17], [24, -22, 20], [38, 4, 14], [-42, 8, 17], [-14, 2, 14], [10, 26, 11]]) {
    ctx.beginPath(); ctx.ellipse(mid + x, mid + y, r, r * 0.82, random() * 3, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 26; i += 1) {
    ctx.fillStyle = `rgba(255,255,255,${0.1 + random() * 0.2})`;
    ctx.beginPath(); ctx.arc(mid + (random() - 0.5) * 160, mid + (random() - 0.5) * 160, 1.5 + random() * 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  moonPicture = new THREE.CanvasTexture(canvas);
  moonPicture.colorSpace = THREE.SRGBColorSpace;
  return moonPicture;
}

AFRAME.registerComponent('nightfall', {
  schema: {
    /** The moonlight: its colour, and how strong it is as a share of the land's own sun. */
    light: { type: 'color', default: '#a9c4ff' },
    sun: { type: 'number', default: 0.72 },
    /** What is left of the light of the sky. */
    sky: { type: 'number', default: 0.42 },
    /** The night sky: overhead, and down at the land's edge. */
    top: { type: 'color', default: '#0b1640' },
    edge: { type: 'color', default: '#3a4f8c' },
    stars: { type: 'int', default: 420 },
    /** Where the moon hangs, in the land's metres, and how wide its disc is. */
    moon: { type: 'vec3', default: { x: 22, y: 24, z: -70 } },
    across: { type: 'number', default: 11 },
    /** Seconds the change takes, each way. */
    ease: { type: 'number', default: 1.3 },
    seed: { type: 'int', default: 4 },
  },

  init() {
    const { top, edge, stars, moon, across, seed } = this.data;
    this.fade = 0;
    this.was = null;
    const group = new THREE.Group();

    // The dark: a great ball round the land, seen from inside, darker overhead.
    const ball = new THREE.SphereGeometry(380, 32, 20);
    const up = ball.getAttribute('position');
    const high = new THREE.Color(top), low = new THREE.Color(edge), mixed = new THREE.Color();
    const tint = new Float32Array(up.count * 3);
    for (let i = 0; i < up.count; i += 1) {
      const h = Math.max(0, up.getY(i) / 380);
      mixed.copy(low).lerp(high, Math.min(1, h * 1.9) ** 0.7).toArray(tint, i * 3);
    }
    ball.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    this.dark = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));

    const random = seeded(seed);
    const places = new Float32Array(stars * 3), bright = new Float32Array(stars * 3);
    for (let i = 0; i < stars; i += 1) {
      const around = random() * Math.PI * 2, h = 0.06 + random() ** 0.8 * 0.94;
      const out = Math.sqrt(1 - h * h) * 360;
      places.set([Math.cos(around) * out, h * 360, Math.sin(around) * out], i * 3);
      const b = 0.35 + random() ** 3 * 0.65;
      bright.set([b, b, b * (0.9 + random() * 0.1)], i * 3);
    }
    const sky = new THREE.BufferGeometry();
    sky.setAttribute('position', new THREE.BufferAttribute(places, 3));
    sky.setAttribute('color', new THREE.BufferAttribute(bright, 3));
    this.stars = new THREE.Points(sky, new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));

    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: paintMoon(), transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
    this.moon.position.set(moon.x, moon.y, moon.z);
    this.moon.scale.setScalar((across * 512) / 184);

    [this.dark, this.stars, this.moon].forEach((one, i) => {
      one.renderOrder = -9 + i;
      one.frustumCulled = false;
      one.userData.castShadow = false;
      group.add(one);
    });
    group.visible = false;
    this.group = group;
    // Hung on the scene, not on its own entity: the night goes as slowly as it came, after its step is over.
    this.el.sceneEl.object3D.add(group);
  },

  sunLight() { return document.querySelector('#sun')?.getObject3D('light'); },

  restore() {
    if (!this.was) return;
    const { was } = this;
    const scene = this.el.sceneEl.object3D;
    const sun = this.sunLight();
    if (sun) { sun.intensity = was.sun; sun.color.copy(was.colour); }
    scene.environmentIntensity = was.light;
    if (scene.fog && was.fog) scene.fog.color.copy(was.fog);
    for (const water of was.waters) water.value = 1;
    this.was = null;
  },

  tick(_, dt) {
    const want = showing(this.el) ? 1 : 0;
    if (!this.fade && !want) return;
    const scene = this.el.sceneEl.object3D;
    const sun = this.sunLight();
    if (!this.was) {
      this.was = {
        sun: sun?.intensity ?? 0, colour: sun?.color.clone(), light: scene.environmentIntensity ?? 1, fog: scene.fog?.color.clone() ?? null,
        // Still water mirrors the photograph of a bright sky: at night it is told to mirror less of it.
        waters: [...document.querySelectorAll('[waterbody]')].map((el) => el.components.waterbody?.uniforms?.uDim).filter(Boolean),
      };
    }
    const step = Math.min(dt, 100) / 1000 / Math.max(0.01, this.data.ease);
    this.fade = want > this.fade ? Math.min(1, this.fade + step) : Math.max(0, this.fade - step);
    const night = smooth(this.fade);
    this.group.visible = night > 0;
    if (!night) { this.restore(); return; }

    const { was, data } = this;
    const mix = (share) => 1 + (share - 1) * night;
    this.moonlight ??= new THREE.Color(data.light);
    this.haze ??= new THREE.Color(data.edge).multiplyScalar(0.8);
    if (sun) { sun.intensity = was.sun * mix(data.sun); sun.color.copy(was.colour).lerp(this.moonlight, night); }
    scene.environmentIntensity = was.light * mix(data.sky);
    if (scene.fog && was.fog) scene.fog.color.copy(was.fog).lerp(this.haze, night);
    for (const water of was.waters) water.value = mix(0.34);
    this.dark.material.opacity = 0.97 * night;
    this.stars.material.opacity = night ** 2;
    this.moon.material.opacity = night;
    // The teacher's "eyes on me" turns the whole view black; no moon then.
    if (scene.background?.isColor) this.group.visible = false;
  },

  remove() {
    this.restore();
    this.group.parent?.remove(this.group);
    for (const one of [this.dark, this.stars]) one.geometry.dispose();
    for (const one of [this.dark, this.stars, this.moon]) one.material.dispose();
  },
});

/* ---------------------------------------------------------------- fireflies */

AFRAME.registerComponent('fireflies', {
  schema: {
    count: { type: 'int', default: 26 },
    /** The box of air they wander in, in metres; the entity stands at the middle of its floor. */
    width: { type: 'number', default: 9 },
    depth: { type: 'number', default: 5 },
    height: { type: 'number', default: 1.8 },
    color: { type: 'color', default: '#ffe27a' },
    size: { type: 'number', default: 0.13 },
    seed: { type: 'int', default: 3 },
  },

  init() {
    const { count, width, depth, height, color, size, seed } = this.data;
    const random = seeded(seed);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, 'rgba(255,255,255,1)'); glow.addColorStop(0.16, 'rgba(255,255,255,0.9)');
    glow.addColorStop(0.4, 'rgba(255,255,255,0.22)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 64, 64);
    this.flies = Array.from({ length: count }, () => ({
      x: (random() - 0.5) * width, y: 0.25 + random() * height, z: (random() - 0.5) * depth, a: random() * 6.3, b: random() * 6.3, slow: 0.5 + random() * 0.6, beat: 2 + random() * 2.4,
    }));
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    this.tint = new THREE.Color(color);
    this.points = new THREE.Points(geometry, new THREE.PointsMaterial({
      map: new THREE.CanvasTexture(canvas), size, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 6;
    this.el.setObject3D('mesh', this.points);
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const t = lessonSeconds();
    const place = this.points.geometry.attributes.position, tint = this.points.geometry.attributes.color;
    this.flies.forEach((f, i) => {
      place.setXYZ(i, f.x + Math.sin(t * 0.5 * f.slow + f.a) * 0.7, f.y + Math.sin(t * 0.8 * f.slow + f.b) * 0.28, f.z + Math.cos(t * 0.43 * f.slow + f.a) * 0.6);
      // Each glows and goes out, in its own time.
      const lit = Math.max(0, Math.sin((t / f.beat) * Math.PI * 2 + f.b)) ** 1.5;
      tint.setXYZ(i, this.tint.r * lit, this.tint.g * lit, this.tint.b * lit);
    });
    place.needsUpdate = true;
    tint.needsUpdate = true;
  },

  remove() {
    this.points.geometry.dispose();
    this.points.material.map.dispose();
    this.points.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
