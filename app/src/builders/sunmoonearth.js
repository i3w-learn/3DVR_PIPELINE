/**
 * The Sun, the Earth and the Moon, close up in space, doing what the voice
 * says (the UKG lesson "Sun, moon and earth", tools/build/sunmoonearth.js).
 *
 *   earthmoon   the Earth, lit from the Sun's side, turning on its axis with
 *               India marked on it; the Moon going round it; and, while the
 *               Sun is being named, its light and heat streaming across to
 *               the Earth (or, for "the Moon shines with the Sun's light",
 *               across to the Moon).
 *   moonphase   one big Moon in the night sky, as it is seen from the Earth,
 *               whose lit part grows or shrinks: full, half, new.
 *
 * Every motion is a sum of the step's own seconds (lesson-seconds.js), so it
 * starts when the step starts, is the same on every headset, and stops when
 * the teacher pauses. Each step has its own instance and says where it starts
 * and where it ends, so a step that follows on from another starts where that
 * one stopped.
 *
 * ## Which way India faces
 *
 * India's place on the Earth is fixed (78° E, 22° N on the map). Where it is
 * turned to is given as an angle seen from above: 90 is facing the child, 180
 * is to the child's left (where the Sun is), 0 to their right. The Earth
 * turns the real way, west to east, which seen from the child's seat carries
 * India from left to right across the front: so going forward the angle goes
 * DOWN. A step that should turn the Earth two whole times gives `to` 720 less
 * than `from`.
 *
 * Each instance carries its own light, from the Sun's side. Three.js skips
 * the lights of a hidden object, so only the shown step lights anything, and
 * the big Moon of the phase steps is lit only by its own.
 */

import { stepSeconds } from './lesson-seconds.js';

const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const PLANETS = 'assets/planets';

/** India on the map: the u of its longitude and the polar angle of its latitude. */
const INDIA = { lon: 78, lat: 22 };

/** Textures are loaded once and shared by every step that shows them. */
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

/** A soft round glow, painted once. */
let glowPicture = null;
function glowTexture() {
  if (glowPicture) return glowPicture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.75)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  glowPicture = new THREE.CanvasTexture(canvas);
  return glowPicture;
}

function glowSprite(color, size, opacity = 1) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, opacity,
    depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  sprite.scale.setScalar(size);
  return sprite;
}

/** A name tag painted on a card: white letters on a dark rounded plate. */
function tag(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const g = canvas.getContext('2d');
  g.fillStyle = 'rgba(20,24,40,0.82)';
  const r = 60;
  g.beginPath();
  g.moveTo(r, 8); g.lineTo(512 - r, 8); g.arc(512 - r, 80, 72, -Math.PI / 2, Math.PI / 2);
  g.lineTo(r, 152); g.arc(r, 80, 72, Math.PI / 2, -Math.PI / 2);
  g.fill();
  g.fillStyle = '#ffd34d';
  g.font = 'bold 92px "Noto Sans", "Noto Sans Devanagari", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 86);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  sprite.scale.set(0.84, 0.26, 1);
  sprite.center.set(0.5, 0);
  return sprite;
}

/** The thin bright band of air round the Earth's edge, seen against space. */
function airShell(radius) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.035, 48, 32),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color('#6fb3ff') } },
      vertexShader: `
        varying vec3 vNormal; varying vec3 vView;
        void main() {
          vec4 world = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vView = normalize(-world.xyz);
          gl_Position = projectionMatrix * world;
        }`,
      fragmentShader: `
        uniform vec3 uColor; varying vec3 vNormal; varying vec3 vView;
        void main() {
          float rim = 1.0 - max(dot(vNormal, vView), 0.0);
          gl_FragColor = vec4(uColor, pow(rim, 3.0) * 0.9);
        }`,
    })
  );
}

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** From where to where over a step: eased, after `wait` seconds. */
function eased(from, to, over, wait, seconds) {
  return from + (to - from) * smooth((seconds - wait) / Math.max(0.01, over));
}

AFRAME.registerComponent('earthmoon', {
  schema: {
    /** Where the Earth and the Sun are, from this entity (which stands at the child's feet). */
    earthAt: { type: 'vec3', default: { x: 1.5, y: 1.15, z: -6.5 } },
    radius: { type: 'number', default: 1.5 },
    sunAt: { type: 'vec3', default: { x: -11, y: 2.4, z: -7 } },

    /** Which way India faces at the start of the step and at its end (see the top of this file), and when. */
    from: { type: 'number', default: 90 },
    to: { type: 'number', default: 90 },
    over: { type: 'number', default: 4 },
    wait: { type: 'number', default: 0.5 },
    /** Show India's pin and its name. */
    india: { type: 'boolean', default: false },
    /** Make India's pin pulse, while it is being named. */
    point: { type: 'boolean', default: false },

    /** How bright the Sun's light on the Earth is at the start and at the end, 0–1. */
    lightFrom: { type: 'number', default: 1 },
    lightTo: { type: 'number', default: 1 },

    /** The Moon: `none`, or going round from `moonFrom` to `moonTo` degrees (0 right, 90 behind, 180 left, 270 in front). */
    moon: { type: 'string', default: 'none' },
    moonFrom: { type: 'number', default: 0 },
    moonTo: { type: 'number', default: 0 },
    moonOver: { type: 'number', default: 8 },
    moonWait: { type: 'number', default: 0.5 },
    /** How far out the Moon goes round, in metres. */
    moonOrbit: { type: 'number', default: 3.2 },

    /** Sparks of light and heat streaming from the Sun: `none`, `earth` or `moon`. */
    stream: { type: 'string', default: 'none' },
    /** The Sun swells and glows brighter, while it is being named. */
    flare: { type: 'boolean', default: false },
  },

  init() {
    const d = this.data;
    const root = new THREE.Group();

    // The Earth: tilt → spin → body, clouds and air.
    this.earth = new THREE.Group();
    this.earth.position.set(d.earthAt.x, d.earthAt.y, d.earthAt.z);
    root.add(this.earth);
    const tilt = new THREE.Group();
    tilt.rotation.z = -16 * DEG;
    this.earth.add(tilt);
    this.spin = new THREE.Group();
    tilt.add(this.spin);

    const body = new THREE.Mesh(
      new THREE.SphereGeometry(d.radius, 64, 40),
      new THREE.MeshStandardMaterial({ map: texture('earth.webp'), roughness: 0.9, metalness: 0 })
    );
    this.spin.add(body);
    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(d.radius * 1.012, 64, 40),
      new THREE.MeshStandardMaterial({ alphaMap: texture('earth-clouds.webp'), color: 0xffffff, transparent: true, depthWrite: false, roughness: 1 })
    );
    this.spin.add(clouds);
    this.earth.add(airShell(d.radius));
    this.body = body;

    // India: a pin standing out of the ground, a glow at its foot, and its name over it.
    const phi = (0.5 + INDIA.lon / 360) * Math.PI * 2;
    const theta = (90 - INDIA.lat) * DEG;
    const out = new THREE.Vector3(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta));
    this.indiaOut = out.clone();
    this.indiaFace = Math.atan2(out.z, out.x) / DEG;
    if (d.india) {
      const pin = new THREE.Group();
      pin.position.copy(out).multiplyScalar(d.radius);
      pin.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), out);
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      stick.position.y = 0.16;
      pin.add(stick);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff7a1a, toneMapped: false }));
      head.position.y = 0.33;
      pin.add(head);
      this.pinGlow = glowSprite(0xff9a3a, 0.5, 0.9);
      this.pinGlow.position.y = 0.02;
      pin.add(this.pinGlow);
      this.spin.add(pin);
      this.pin = pin;

      this.label = tag('INDIA');
      this.label.position.y = 0.42;
      pin.add(this.label);
    }

    // The Sun's light, from its side. Ambient is the stage's; this is the only sun.
    this.light = new THREE.DirectionalLight(0xfff2de, 3.2);
    this.light.position.set(d.sunAt.x, d.sunAt.y, d.sunAt.z);
    this.light.target = new THREE.Object3D();
    this.light.target.position.copy(this.earth.position);
    root.add(this.light);
    root.add(this.light.target);

    // The Moon, going round the Earth in the Earth's own tilted plane, a little open to the child.
    if (d.moon !== 'none') {
      this.moonPlane = new THREE.Group();
      this.moonPlane.rotation.x = 10 * DEG;
      this.moonPlane.rotation.z = -6 * DEG;
      this.earth.add(this.moonPlane);
      this.moonBody = new THREE.Mesh(
        new THREE.SphereGeometry(d.radius * 0.27, 48, 32),
        new THREE.MeshStandardMaterial({ map: texture('moon.webp'), roughness: 1, metalness: 0 })
      );
      this.moonPlane.add(this.moonBody);
    }

    // The Sun's flare: a warm glow that swells over the Sun while it is named.
    if (d.flare) {
      this.flareGlow = glowSprite(0xffd27a, 9, 0);
      this.flareGlow.position.set(d.sunAt.x, d.sunAt.y, d.sunAt.z);
      root.add(this.flareGlow);
    }

    // Light and heat: sparks that fly from the Sun to the Earth (or the Moon), one after another.
    if (d.stream !== 'none') {
      this.sparks = [];
      for (let i = 0; i < 26; i += 1) {
        const warm = i % 3 === 0 ? 0xff7a2a : i % 3 === 1 ? 0xffc04a : 0xfff0b0;
        const spark = glowSprite(warm, 0.42 + (i % 4) * 0.08, 0);
        spark.userData.lane = new THREE.Vector3(((i * 37) % 11) / 11 - 0.5, ((i * 53) % 7) / 7 - 0.5, 0).multiplyScalar(0.9);
        root.add(spark);
        this.sparks.push(spark);
      }
    }

    this.el.setObject3D('mesh', root);
    this.root = root;
  },

  highlightAnchor() {
    return { object3D: this.body, radius: this.data.radius * 1.15, thickness: 0.02, opacity: 0.5, billboard: true };
  },

  tick() {
    if (!this.root || !showing(this.el)) return;
    const d = this.data;
    const s = stepSeconds();

    // India's facing, from `from` to `to`; the Earth's yaw follows from it.
    const face = eased(d.from, d.to, d.over, d.wait, s);
    this.spin.rotation.y = (this.indiaFace - face) * DEG;

    this.light.intensity = 3.2 * eased(d.lightFrom, d.lightTo, 2.6, 0.8, s);

    const camera = this.el.sceneEl.camera;
    if (this.pin) {
      const beat = d.point ? 0.5 + 0.5 * Math.sin(s * 5) : 0.3;
      this.pinGlow.scale.setScalar(0.35 + 0.35 * beat);
      this.pinGlow.material.opacity = 0.55 + 0.45 * beat;
      // The name shows only while India is on the side the child can see.
      if (camera) {
        const world = new THREE.Vector3();
        this.pin.getWorldPosition(world);
        const normal = world.clone().sub(this.earth.getWorldPosition(new THREE.Vector3())).normalize();
        const eye = camera.getWorldPosition(new THREE.Vector3()).sub(world).normalize();
        const facing = normal.dot(eye);
        this.label.material.opacity = clamp01((facing - 0.12) / 0.2);
        this.label.visible = this.label.material.opacity > 0.01;
      }
    }

    if (this.moonBody) {
      const angle = eased(d.moonFrom, d.moonTo, d.moonOver, d.moonWait, s) * DEG;
      const r = d.moonOrbit;
      this.moonBody.position.set(Math.cos(angle) * r, 0, -Math.sin(angle) * r);
      // The same face always turned to the Earth.
      this.moonBody.rotation.y = -angle + Math.PI;
    }

    if (this.flareGlow) {
      const k = smooth((s - 0.6) / 1.6);
      this.flareGlow.material.opacity = k * (0.55 + 0.2 * Math.sin(s * 2.4));
      this.flareGlow.scale.setScalar(9 + k * 3 + Math.sin(s * 2.4) * 0.6);
    }

    if (this.sparks) {
      const from = new THREE.Vector3(d.sunAt.x, d.sunAt.y, d.sunAt.z);
      const to = new THREE.Vector3();
      if (d.stream === 'moon' && this.moonBody) this.moonBody.getWorldPosition(to);
      else this.earth.getWorldPosition(to);
      this.root.worldToLocal(to);
      const start = smooth((s - 1.0) / 1.2);
      this.sparks.forEach((spark, i) => {
        const k = ((s * 0.42 + i / this.sparks.length) % 1 + 1) % 1;
        spark.position.lerpVectors(from, to, k).add(spark.userData.lane);
        // Fade in leaving the Sun, fade out as they reach the Earth.
        spark.material.opacity = start * Math.min(1, k * 6) * Math.min(1, (1 - k) * 5) * 0.95;
      });
    }
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('moonphase', {
  schema: {
    radius: { type: 'number', default: 1.25 },
    /**
     * Where the Sun's light comes from, in degrees round the Moon: 0 from
     * behind the child (all of it lit, a full moon), 90 from the left (half),
     * 180 from behind the Moon (none of it lit, the new moon).
     */
    from: { type: 'number', default: 0 },
    to: { type: 'number', default: 0 },
    over: { type: 'number', default: 4 },
    wait: { type: 'number', default: 1 },
  },

  init() {
    const d = this.data;
    const root = new THREE.Group();
    this.body = new THREE.Mesh(
      new THREE.SphereGeometry(d.radius, 64, 44),
      new THREE.MeshStandardMaterial({ map: texture('moon.webp'), roughness: 1, metalness: 0, emissive: 0x1a2238, emissiveIntensity: 0.35 })
    );
    // The near side, the face everybody knows, turned to the child.
    this.body.rotation.y = -Math.PI / 2;
    root.add(this.body);

    // A faint cool halo, so the new moon is still a shape against the stars.
    this.halo = glowSprite(0xbcd0ff, d.radius * 3.4, 0.16);
    root.add(this.halo);

    this.light = new THREE.DirectionalLight(0xfff6ea, 3.4);
    this.light.target = this.body;
    root.add(this.light);

    this.el.setObject3D('mesh', root);
    this.root = root;
  },

  highlightAnchor() {
    return { object3D: this.body, radius: this.data.radius * 1.2, thickness: 0.02, opacity: 0.5, billboard: true };
  },

  tick() {
    if (!this.root || !showing(this.el)) return;
    const d = this.data;
    const a = eased(d.from, d.to, d.over, d.wait, stepSeconds()) * DEG;
    // From behind the child (+z) round to the left (−x) and on to behind the Moon (−z).
    this.light.position.set(-Math.sin(a) * 10, 1.2, Math.cos(a) * 10);
    this.halo.material.opacity = 0.1 + 0.12 * Math.cos(a / 2);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

/**
 * A small lamp just in front of the name cards.
 *
 * The cards are painted boards, lit like everything else, and out here the
 * only light is the Sun's, from the far left, which grazes a board that faces
 * the child and leaves it dark olive. A lamp that reaches only a metre lights
 * the board and nothing else: the Earth is two metres further off, so its
 * night side stays night.
 */
AFRAME.registerComponent('cardlamp', {
  schema: {
    intensity: { type: 'number', default: 3 },
    reach: { type: 'number', default: 1.1 },
  },
  init() {
    const lamp = new THREE.PointLight(0xfff6e6, this.data.intensity, this.data.reach, 2);
    this.el.setObject3D('mesh', lamp);
  },
  remove() {
    this.el.removeObject3D('mesh');
  },
});
